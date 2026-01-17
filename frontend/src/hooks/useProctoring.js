import { useState, useEffect, useCallback, useRef } from 'react';
import { toast } from 'react-toastify';

import api from '@/api/axios';

export const useProctoring = (isExamActive, onDisqualified) => {
    const [isFullScreen, setIsFullScreen] = useState(true);
    const [violationCount, setViolationCount] = useState(0);
    const [isWindowFocused, setIsWindowFocused] = useState(true);
    const [absentSeconds, setAbsentSeconds] = useState(0);
    const absentTimerRef = useRef(null);

    const logEventWithMedia = useCallback(async (type, severity, details, file = null, mediaType = null) => {
        try {
            const formData = new FormData();
            formData.append('event_type', type);
            formData.append('severity', severity);
            formData.append('details', JSON.stringify(details));
            if (file) {
                formData.append('media', file);
                formData.append('media_type', mediaType);
            }
            await api.post('/exam/log-event', formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });
        } catch (e) { /* silent fail */ }
    }, []);

    const triggerViolation = useCallback((msg, type = 'danger', eventType) => {
        if (!isExamActive) return;
        
        if (type === 'danger') toast.error(msg, { position: "top-center", autoClose: 4000 });
        else toast.warn(msg, { position: "top-center", autoClose: 4000 });

        setViolationCount(prev => {
            const newCount = prev + 1;
            if (newCount >= 5) {
                onDisqualified();
            }
            return newCount;
        });
        
        // Log event without media for simple violations
        logEventWithMedia(eventType, type === 'danger' ? 'high' : 'medium', { message: msg });
    }, [isExamActive, onDisqualified]);

    const requestFullscreen = useCallback(() => {
        document.documentElement.requestFullscreen()
            .then(() => setIsFullScreen(true))
            .catch(e => console.error(e));
    }, []);

    useEffect(() => {
        if (!isExamActive) return;

        const handleVisibility = () => {
            if (document.hidden) { 
                triggerViolation('Dilarang berpindah tab!', 'danger', 'tab_switch'); 
                setIsWindowFocused(false); 
            } else {
                setIsWindowFocused(true);
            }
        };

        const handleBlur = () => { 
            triggerViolation('Fokus window hilang!', 'warning', 'window_blur'); 
            setIsWindowFocused(false); 
        };

        const handleFocus = () => setIsWindowFocused(true);

        const handleFullscreen = () => {
            const isFull = !!document.fullscreenElement;
            setIsFullScreen(isFull);
            if (!isFull) triggerViolation('Mode Fullscreen wajib aktif!', 'danger', 'fullscreen_exit');
        };

        const preventCopyPaste = (e) => e.preventDefault();

        document.addEventListener('visibilitychange', handleVisibility);
        window.addEventListener('blur', handleBlur);
        window.addEventListener('focus', handleFocus);
        document.addEventListener('fullscreenchange', handleFullscreen);
        document.addEventListener('contextmenu', preventCopyPaste);
        document.addEventListener('copy', preventCopyPaste);
        document.addEventListener('cut', preventCopyPaste);
        document.addEventListener('paste', preventCopyPaste);
        document.addEventListener('selectstart', preventCopyPaste);

        return () => {
            document.removeEventListener('visibilitychange', handleVisibility);
            window.removeEventListener('blur', handleBlur);
            window.removeEventListener('focus', handleFocus);
            document.removeEventListener('fullscreenchange', handleFullscreen);
            document.removeEventListener('contextmenu', preventCopyPaste);
            document.removeEventListener('copy', preventCopyPaste);
            document.removeEventListener('cut', preventCopyPaste);
            document.removeEventListener('paste', preventCopyPaste);
            document.removeEventListener('selectstart', preventCopyPaste);
        };
    }, [isExamActive, triggerViolation]);

    // Absence detection logic (15 seconds out of focus = DQ)
    useEffect(() => {
        const isAbsent = !isFullScreen || !isWindowFocused;
        
        if (isAbsent && isExamActive) {
            absentTimerRef.current = setInterval(() => {
                setAbsentSeconds(prev => {
                    const next = prev + 1;
                    if (next >= 15) {
                        clearInterval(absentTimerRef.current);
                        onDisqualified();
                        toast.dismiss('absence-warning');
                        return 15;
                    }
                    return next;
                });
            }, 1000);

            toast.error("PERINGATAN! Kembali ke mode ujian (Fullscreen) dalam 15 detik atau Anda akan didiskualifikasi!", {
                toastId: 'absence-warning',
                position: "top-center",
                autoClose: 15000,
            });
        } else {
            clearInterval(absentTimerRef.current);
            setAbsentSeconds(0);
            toast.dismiss('absence-warning');
        }

        return () => {
            clearInterval(absentTimerRef.current);
            toast.dismiss('absence-warning');
        };
    }, [isFullScreen, isWindowFocused, isExamActive, onDisqualified]);

    return {
        isFullScreen,
        violationCount,
        requestFullscreen,
        logEventWithMedia
    };
};
