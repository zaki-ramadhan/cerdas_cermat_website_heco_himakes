import { useState, useEffect, useRef, useCallback } from 'react';
import { toast } from 'react-toastify';
import api from '@/api/axios';
import { clearExamSimulationProctoring } from '@/utils/examSimulationMode';
import { getParticipantCompletedExamRoute } from '@/utils/participantExamRoutes';

const resolveFinalRecordingReason = (status, explicitReason = null) => {
    if (status === 'cheated') return explicitReason || 'exam_disqualified';
    if (status === 'forced_submitted') return explicitReason || 'exam_forced_submitted';
    return explicitReason || 'exam_completed';
};

const promptResultDownload = () => {
    try {
        sessionStorage.setItem('participant-result-download-prompt', '1');
    } catch (e) { /* ignore storage errors */ }
};

export const useExamSession = ({ user, navigate, stopRecording, uploadEvidence, syncTime, syncAbsentSeconds, isViolationModalOpen, absentSeconds }) => {
    const [initialTime, setInitialTime] = useState(3600);
    const [loading, setLoading] = useState(true);
    const [isSimulation, setIsSimulation] = useState(false);
    const [isExamComplete, setIsExamComplete] = useState(false);
    const [isDisqualified, setIsDisqualified] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [recordedBlob, setRecordedBlob] = useState(null);
    const [isDownloadModalOpen, setIsDownloadModalOpen] = useState(false);
    const [initialViolationCount, setInitialViolationCount] = useState(0);
    const [queuedFinishState, setQueuedFinishState] = useState(null);
    const [finalExamStatus, setFinalExamStatus] = useState(null);

    const heartbeatIntervalRef = useRef(null);
    const channelRef = useRef(null);
    const toastIdRef = useRef(null);
    const endingRef = useRef(false);
    const disqualifyingRef = useRef(false);
    const pendingFinishRef = useRef(null);
    const flushingQueuedFinishRef = useRef(false);

    const stopHeartbeat = useCallback(() => {
        if (heartbeatIntervalRef.current) {
            clearInterval(heartbeatIntervalRef.current);
            heartbeatIntervalRef.current = null;
        }
    }, []);

    const persistExamResult = useCallback((payload = {}) => {
        try {
            localStorage.setItem('exam_result_details', JSON.stringify({
                score: payload.score ?? 0,
                raw_score: payload.raw_score ?? 0,
                penalty_points: payload.penalty_points ?? 0,
                violations_count: payload.violations_count ?? 0,
                status: payload.status || 'submitted',
                message: payload.message || null,
            }));
        } catch (e) { /* ignore storage errors */ }
    }, []);

    const queueFinishSubmission = useCallback((payload) => {
        pendingFinishRef.current = payload;
        setQueuedFinishState({
            status: payload.status || 'submitted',
            reason: payload.reason || null,
            queuedAt: Date.now(),
        });
        endingRef.current = false;
        setSubmitting(false);
        stopHeartbeat();

        const message = payload.status === 'forced_submitted'
            ? 'Koneksi terputus melewati batas aman. Ujian akan diselesaikan otomatis saat koneksi kembali.'
            : 'Koneksi sedang bermasalah. Ujian akan diselesaikan otomatis saat koneksi kembali.';

        toast.warning(message, {
            position: "top-center",
            toastId: "exam-session-queued",
            autoClose: 5000
        });
    }, [stopHeartbeat]);

    useEffect(() => {
        const channelName = `exam_session_${user?.id}`;
        channelRef.current = new BroadcastChannel(channelName);
        channelRef.current.postMessage({ type: 'NEW_TAB_OPENED', timestamp: Date.now() });

        channelRef.current.onmessage = (event) => {
            if (event.data.type === 'NEW_TAB_OPENED') {
                channelRef.current.postMessage({ type: 'EXISTING_TAB_SIGNAL', timestamp: Date.now() });
            } else if (event.data.type === 'EXISTING_TAB_SIGNAL' || event.data.type === 'FORCE_CLOSE') {
                toast.error("Ujian hanya boleh dibuka di satu tab browser!", { position: "top-center", autoClose: false });
                setTimeout(() => navigate('/'), 2000);
            }
        };
        return () => channelRef.current?.close();
    }, [user, navigate]);

    const endExamSession = useCallback(async ({ status = 'submitted', message = 'Ujian Selesai', toastMsg = 'Memproses hasil...', showDownload = true, evidenceBlob = null, reason = null, metadata = null }) => {
        if (endingRef.current || submitting || isExamComplete) return;
        endingRef.current = true;
        setSubmitting(true);
        stopHeartbeat();

        const tid = toast.loading(toastMsg, {
            position: "top-center",
            toastId: toastIdRef.current || "exam-session-ending"
        });
        toastIdRef.current = tid;

        if (document.fullscreenElement) {
            document.exitFullscreen().catch(() => { /* ignore */ });
        }
        if (document.pictureInPictureElement) {
            document.exitPictureInPicture().catch(() => { /* ignore */ });
        }

        if (!navigator.onLine) {
            toast.dismiss(tid);
            queueFinishSubmission({ status, message, toastMsg, showDownload, evidenceBlob, reason, metadata });
            return;
        }

        let blob = evidenceBlob;
        if (!blob) {
            try {
                blob = await stopRecording();
            } catch (e) {
                blob = null;
            }
        }

        let finalRecordingUploaded = false;
        if (blob && blob.size > 0 && !metadata?.final_recording_uploaded) {
            try {
                finalRecordingUploaded = await uploadEvidence?.(blob, resolveFinalRecordingReason(status, reason));
            } catch (e) { /* ignore upload failures */ }
        }

        try {
            const token = localStorage.getItem('exam_session_token');
            const res = await api.post('/exam/finish', { status, reason, metadata }, {
                headers: { 'X-Session-Token': token },
                timeout: 10000
            });

            const finalStatus = res.data.status || (status === 'cheated' ? 'cheated' : status);
            persistExamResult({
                score: res.data.score,
                raw_score: res.data.raw_score,
                penalty_points: res.data.penalty_points,
                violations_count: res.data.violations_count,
                status: finalStatus,
                message: res.data.message || message,
            });

            setIsExamComplete(true);
            setFinalExamStatus(finalStatus);
            setQueuedFinishState(null);
            pendingFinishRef.current = null;
            localStorage.removeItem('exam_attempt');
            clearExamSimulationProctoring();
            promptResultDownload();

            toast.dismiss(tid);

            if (showDownload && blob && blob.size > 0) {
                setRecordedBlob(blob);
                setIsDownloadModalOpen(true);
            } else {
                navigate(getParticipantCompletedExamRoute(finalStatus));
            }
        } catch (e) {
            toast.dismiss(tid);

            const isNetworkIssue = !e.response || e.code === 'ERR_NETWORK' || !navigator.onLine;
            if (isNetworkIssue) {
                queueFinishSubmission({
                    status,
                    message,
                    toastMsg,
                    showDownload,
                    evidenceBlob: blob,
                    reason,
                    metadata: {
                        ...(metadata || {}),
                        final_recording_uploaded: !!finalRecordingUploaded || !!metadata?.final_recording_uploaded,
                    }
                });
                return;
            }

            const resolvedFinalStatus = status === 'cheated' ? 'cheated' : status;

            persistExamResult({
                score: 0,
                raw_score: 0,
                penalty_points: 0,
                violations_count: 0,
                status: resolvedFinalStatus,
                message,
            });

            setFinalExamStatus(resolvedFinalStatus);
            localStorage.removeItem('exam_attempt');
            clearExamSimulationProctoring();
            navigate(getParticipantCompletedExamRoute(resolvedFinalStatus));
        } finally {
            if (!pendingFinishRef.current) {
                endingRef.current = false;
            }
        }
    }, [submitting, isExamComplete, stopHeartbeat, queueFinishSubmission, persistExamResult, navigate, stopRecording, uploadEvidence]);

    const handleDisqualified = useCallback(async () => {
        if (disqualifyingRef.current || endingRef.current || isDisqualified || isExamComplete) return;
        disqualifyingRef.current = true;
        setIsDisqualified(true);
        stopHeartbeat();

        try {
            await api.post('/exam/log-event', {
                event_type: 'absent_timeout',
                severity: 'fatal',
                details: JSON.stringify({ message: 'Peserta terlalu lama meninggalkan halaman ujian (> 12 detik)' })
            });
        } catch (e) { /* ignore */ }

        let blob = null;
        try {
            blob = await stopRecording();
        } catch (e) { /* ignore */ }

        await endExamSession({
            status: 'cheated',
            message: 'Sesi dihentikan karena pelanggaran serius.',
            toastMsg: 'Diskualifikasi terdeteksi...',
            showDownload: true,
            evidenceBlob: blob
        });
    }, [isDisqualified, isExamComplete, stopHeartbeat, stopRecording, endExamSession]);

    const handleAutoSubmit = useCallback(async () => {
        await endExamSession({
            status: 'submitted',
            message: 'Ujian berhasil diselesaikan!',
            toastMsg: 'Menyimpan lembar ujian...',
            showDownload: true
        });
    }, [endExamSession]);

    const handleForcedSubmit = useCallback(async ({ reason = 'forced_submit', offlineSeconds = 0 } = {}) => {
        await endExamSession({
            status: 'forced_submitted',
            message: 'Ujian diselesaikan otomatis oleh sistem.',
            toastMsg: 'Menyiapkan penyelesaian otomatis...',
            showDownload: true,
            reason,
            metadata: {
                offline_seconds: offlineSeconds,
            }
        });
    }, [endExamSession]);

    const handleHeartbeatExpired = useCallback(async (payload = {}) => {
        if (isExamComplete || isDisqualified) return;

        stopHeartbeat();
        setQueuedFinishState(null);
        pendingFinishRef.current = null;
        const resolvedFinalStatus = payload.final_status || 'forced_submitted';
        persistExamResult({
            score: payload.score,
            raw_score: payload.raw_score,
            penalty_points: payload.penalty_points,
            violations_count: payload.violations_count,
            status: resolvedFinalStatus,
            message: 'Waktu ujian habis dan sesi Anda telah diselesaikan otomatis.',
        });
        setIsExamComplete(true);
        setFinalExamStatus(resolvedFinalStatus);
        localStorage.removeItem('exam_attempt');
        clearExamSimulationProctoring();
        promptResultDownload();

        let blob = null;
        try {
            blob = await stopRecording();
        } catch (e) { /* ignore */ }

        if (blob && blob.size > 0) {
            try {
                await uploadEvidence?.(blob, 'exam_expired');
            } catch (e) { /* ignore upload failures */ }
        }

        toast.info('Waktu ujian habis. Sesi Anda telah diselesaikan otomatis.', {
            position: "top-center",
            toastId: 'exam-session-expired',
            autoClose: 4000
        });

        if (blob && blob.size > 0) {
            setRecordedBlob(blob);
            setIsDownloadModalOpen(true);
        } else {
            navigate(getParticipantCompletedExamRoute(resolvedFinalStatus));
        }
    }, [isExamComplete, isDisqualified, stopHeartbeat, persistExamResult, stopRecording, navigate, uploadEvidence]);

    const flushQueuedFinish = useCallback(async () => {
        if (!navigator.onLine || flushingQueuedFinishRef.current) return;

        const pending = pendingFinishRef.current;
        if (!pending || isExamComplete || isDisqualified) return;

        flushingQueuedFinishRef.current = true;
        pendingFinishRef.current = null;
        setQueuedFinishState(null);
        endingRef.current = false;

        try {
            await endExamSession(pending);
        } finally {
            flushingQueuedFinishRef.current = false;
        }
    }, [isExamComplete, isDisqualified, endExamSession]);

    useEffect(() => {
        const handleOnline = () => {
            if (!pendingFinishRef.current) return;

            toast.info('Koneksi kembali. Sistem sedang menyelesaikan ujian Anda.', {
                position: "top-center",
                toastId: 'exam-session-online-recovery',
                autoClose: 3500
            });

            flushQueuedFinish();
        };

        window.addEventListener('online', handleOnline);
        return () => window.removeEventListener('online', handleOnline);
    }, [flushQueuedFinish]);

    const startHeartbeat = useCallback(() => {
        stopHeartbeat();
        heartbeatIntervalRef.current = setInterval(async () => {
            if (!navigator.onLine) return;
            try {
                const isViolating = isViolationModalOpen || absentSeconds > 0;
                const token = localStorage.getItem('exam_session_token');
                const res = await api.post('/exam/ping', { is_violating: isViolating }, { headers: { 'X-Session-Token': token } });

                if (res.data.remaining_seconds !== undefined) syncTime(res.data.remaining_seconds);
                if (res.data.absent_seconds !== undefined) syncAbsentSeconds(res.data.absent_seconds);
            } catch (e) {
                if (e.response?.status === 403) {
                    if (e.response.data.status === 'disqualified') {
                        handleDisqualified();
                    } else if (e.response.data.status === 'expired') {
                        handleHeartbeatExpired(e.response.data);
                    } else {
                        try {
                            sessionStorage.setItem('exam_resume_required', '1');
                        } catch (err) { /* ignore storage errors */ }
                        navigate('/exam/prep');
                    }
                }
                if ([401, 404].includes(e.response?.status)) stopHeartbeat();
            }
        }, 10000);
    }, [stopHeartbeat, isViolationModalOpen, absentSeconds, syncTime, syncAbsentSeconds, handleDisqualified, handleHeartbeatExpired, navigate]);

    return {
        initialTime, setInitialTime,
        loading, setLoading,
        isSimulation, setIsSimulation,
        isExamComplete, setIsExamComplete,
        isDisqualified,
        submitting, setSubmitting,
        recordedBlob, setRecordedBlob,
        isDownloadModalOpen, setIsDownloadModalOpen,
        initialViolationCount, setInitialViolationCount,
        finalExamStatus,
        queuedFinishState,
        handleAutoSubmit,
        handleForcedSubmit,
        handleDisqualified,
        startHeartbeat,
        stopHeartbeat,
        heartbeatIntervalRef
    };
};
