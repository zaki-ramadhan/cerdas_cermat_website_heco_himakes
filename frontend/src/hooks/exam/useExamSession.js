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

    const handleDisqualified = useCallback(async () => {
        if (isDisqualified) return;
        setIsDisqualified(true);
        setIsExamComplete(true);
        if (!toastIdRef.current) toastIdRef.current = toast.loading("DISKUALIFIKASI! Mengamankan bukti rekaman...", { autoClose: false });

        const finalize = async () => {
            try {
                await api.post('/exam/finish', { status: 'cheated' });
                localStorage.removeItem('exam_attempt');
                if (toastIdRef.current) toast.update(toastIdRef.current, { render: "Sesi ujian telah dihentikan secara paksa.", type: "error", isLoading: false, autoClose: 3000 });
            } catch (e) { localStorage.removeItem('exam_attempt'); }
        };

        const blob = await stopRecording();
        await uploadEvidence(blob);
        await finalize();
    }, [isDisqualified, stopRecording, uploadEvidence]);

    const handleAutoSubmit = useCallback(async () => {
        if (submitting || isExamComplete) return;
        setSubmitting(true);
        const toastId = toast.loading("Sedang memproses hasil ujian...");
        if (document.fullscreenElement) document.exitFullscreen().catch(() => {});

        try {
            await api.post('/exam/finish');
            toast.update(toastId, { render: "Ujian berhasil diselesaikan!", type: "success", isLoading: false, autoClose: 2000 });
            setIsExamComplete(true);
            localStorage.removeItem('exam_attempt');
            const blob = await stopRecording();
            setRecordedBlob(blob);
            setIsDownloadModalOpen(true);
        } catch (e) {
            setSubmitting(false);
            localStorage.removeItem('exam_attempt');
            navigate('/exam/finished');
        }
    }, [submitting, isExamComplete, navigate, stopRecording]);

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