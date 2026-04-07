import { useState, useEffect, useRef, useCallback } from 'react';
import { toast } from 'react-toastify';
import api from '@/api/axios';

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

    const heartbeatIntervalRef = useRef(null);
    const channelRef = useRef(null);
    const toastIdRef = useRef(null);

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

    const endExamSession = useCallback(async ({ status = 'submitted', message = 'Ujian Selesai', toastMsg = 'Memproses hasil...', showDownload = true, evidenceBlob = null }) => {
        if (submitting || isExamComplete) return;
        setSubmitting(true);

        const tid = toast.loading(toastMsg, { position: "top-center" });
        if (document.fullscreenElement) document.exitFullscreen().catch(() => {});

        try {
            const token = localStorage.getItem('exam_session_token');
            const res = await api.post('/exam/finish', { status }, {
                headers: { 'X-Session-Token': token },
                timeout: 10000
            });

            localStorage.setItem('exam_result_details', JSON.stringify({
                score: res.data.score,
                raw_score: res.data.raw_score,
                penalty_points: res.data.penalty_points,
                violations_count: res.data.violations_count,
                status: status === 'cheated' || res.data.status === 'cheated' ? 'cheated' : 'submitted'
            }));

            setIsExamComplete(true);
            localStorage.removeItem('exam_attempt');

            const blob = evidenceBlob || await stopRecording();
            
            if (blob && (status === 'cheated' || (res.data.violations_count && res.data.violations_count > 0))) {
                uploadEvidence(blob).catch(() => {});
            }

            toast.dismiss(tid);

            if (showDownload && blob && blob.size > 0) {
                setRecordedBlob(blob);
                setIsDownloadModalOpen(true);
            } else {
                navigate('/exam/finished');
            }
        } catch (e) {
            toast.dismiss(tid);
            localStorage.removeItem('exam_attempt');
            navigate('/exam/finished');
        }
    }, [submitting, isExamComplete, navigate, stopRecording, isDownloadModalOpen]);

    const handleDisqualified = useCallback(async () => {
        if (isDisqualified || isExamComplete) return;
        setIsDisqualified(true);
        if (heartbeatIntervalRef.current) clearInterval(heartbeatIntervalRef.current);

        try {
            await api.post('/exam/log-event', {
                event_type: 'absent_timeout',
                severity: 'fatal',
                details: JSON.stringify({ message: 'Peserta terlalu lama meninggalkan halaman ujian (> 12 detik)' })
            });
        } catch (e) {}

        let blob = null;
        try {
            blob = await stopRecording();
            if (blob) await uploadEvidence(blob);
        } catch (e) {}

        await endExamSession({
            status: 'cheated',
            message: 'Sesi dihentikan karena pelanggaran serius.',
            toastMsg: 'Diskualifikasi terdeteksi...',
            showDownload: true,
            evidenceBlob: blob
        });
    }, [isDisqualified, isExamComplete, stopRecording, uploadEvidence, endExamSession]);

    const handleAutoSubmit = useCallback(async () => {
        await endExamSession({
            status: 'submitted',
            message: 'Ujian berhasil diselesaikan!',
            toastMsg: 'Menyimpan lembar ujian...',
            showDownload: true
        });
    }, [endExamSession]);

    const startHeartbeat = useCallback(() => {
        if (heartbeatIntervalRef.current) clearInterval(heartbeatIntervalRef.current);
        heartbeatIntervalRef.current = setInterval(async () => {
            try {
                const isViolating = isViolationModalOpen || absentSeconds > 0;
                const token = localStorage.getItem('exam_session_token');
                const res = await api.post('/exam/ping', { is_violating: isViolating }, { headers: { 'X-Session-Token': token } });

                if (res.data.status === 'expired') handleAutoSubmit();
                if (res.data.remaining_seconds !== undefined) syncTime(res.data.remaining_seconds);
                if (res.data.absent_seconds !== undefined) syncAbsentSeconds(res.data.absent_seconds);
            } catch (e) {
                if (e.response?.status === 403) {
                    if (e.response.data.status === 'disqualified') handleDisqualified();
                    else navigate('/');
                }
                if ([401, 404].includes(e.response?.status)) clearInterval(heartbeatIntervalRef.current);
            }
        }, 10000);
    }, [isViolationModalOpen, absentSeconds, syncTime, syncAbsentSeconds, handleAutoSubmit, handleDisqualified, navigate]);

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
        handleAutoSubmit, handleDisqualified, startHeartbeat, heartbeatIntervalRef
    };
};