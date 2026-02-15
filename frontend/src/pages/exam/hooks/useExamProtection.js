import { useEffect, useRef, useCallback } from "react";
import { useNavigate } from "react-router";
import { toast } from "react-toastify";
import api from "@/api/axios";

export const useExamProtection = (user, isSavingAnswer, submitting, isDisqualified, isExamComplete, handleAutoSubmit, handleDisqualified, syncAbsentSeconds, isViolationModalOpen, absentSeconds) => {
    const navigate = useNavigate();
    const channelRef = useRef(null);
    const heartbeatIntervalRef = useRef(null);

    // Multi-tab Protection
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

        return () => { if (channelRef.current) channelRef.current.close(); };
    }, [user?.id, navigate]);

    // Before Unload
    useEffect(() => {
        const handleBeforeUnload = (e) => {
            if (isSavingAnswer || submitting) {
                e.preventDefault();
                e.returnValue = '';
            }
        };
        window.addEventListener('beforeunload', handleBeforeUnload);
        return () => window.removeEventListener('beforeunload', handleBeforeUnload);
    }, [isSavingAnswer, submitting]);

    // Heartbeat
    const startHeartbeat = useCallback(() => {
        if (heartbeatIntervalRef.current) clearInterval(heartbeatIntervalRef.current);
        heartbeatIntervalRef.current = setInterval(async () => {
            try { 
                const isViolating = isViolationModalOpen || absentSeconds > 0;
                const res = await api.post('/exam/ping', { is_violating: isViolating });
                if (res.data.status === 'expired') handleAutoSubmit();
                if (res.data.absent_seconds !== undefined) syncAbsentSeconds(res.data.absent_seconds);
            } catch (e) { 
                if (e.response?.status === 403 && e.response.data.status === 'disqualified') handleDisqualified();
                if ([401, 403, 404].includes(e.response?.status)) clearInterval(heartbeatIntervalRef.current);
            }
        }, 10000);
    }, [isViolationModalOpen, absentSeconds, handleAutoSubmit, handleDisqualified, syncAbsentSeconds]);

    useEffect(() => {
        return () => { if (heartbeatIntervalRef.current) clearInterval(heartbeatIntervalRef.current); };
    }, []);

    return { startHeartbeat };
};
