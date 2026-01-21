import { useState, useEffect, useCallback, useRef } from 'react';
import { toast } from 'react-toastify';

import api from '@/api/axios';

export const useProctoring = (isExamActive, onDisqualified, onViolation, initialViolationCount = 0) => {
    const [isFullScreen, setIsFullScreen] = useState(true);
    const [violationCount, setViolationCount] = useState(initialViolationCount);
    const [isWindowFocused, setIsWindowFocused] = useState(true);
    const [absentSeconds, setAbsentSeconds] = useState(0);
    const absentTimerRef = useRef(null);
    const violationStartRef = useRef(null); // Track when violation starts

    // Sync violation count if initial count changes (e.g. after fetch)
    useEffect(() => {
        setViolationCount(initialViolationCount);
    }, [initialViolationCount]);

    const logEventWithMedia = useCallback(async (type, severity, details, file = null, mediaType = null, duration = 0) => {
        try {
            const formData = new FormData();
            formData.append('event_type', type);
            formData.append('severity', severity);
            formData.append('details', JSON.stringify(details));
            formData.append('duration', Math.round(duration)); // Send duration
            if (file) {
                formData.append('media', file);
                formData.append('media_type', mediaType);
            }
            await api.post('/exam/log-event', formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });
        } catch (e) { /* silent fail */ }
    }, []);

    const triggerViolationUI = useCallback((msg, countUpdate = true) => {
        if (!isExamActive) return;
        
        if (countUpdate) {
            setViolationCount(prev => {
                const newCount = prev + 1;
                if (newCount >= 3) {
                    onDisqualified();
                } else {
                    onViolation?.(msg, newCount);
                }
                return newCount;
            });
        }
    }, [isExamActive, onDisqualified, onViolation]);

    const requestFullscreen = useCallback(() => {
        document.documentElement.requestFullscreen()
            .then(() => setIsFullScreen(true))
            .catch(e => console.error(e));
    }, []);

    useEffect(() => {
        if (!isExamActive) return;

        const handleVisibility = () => {
            if (document.hidden) { 
                // Prevent double counting if 'blur' already triggered it
                if (violationStartRef.current) return;

                violationStartRef.current = Date.now();
                triggerViolationUI('Dilarang berpindah tab!', true); 
                logEventWithMedia('Meninggalkan Tab', 'high', { message: 'Peserta berpindah ke tab lain' });
                setIsWindowFocused(false); 
            } else {
                if (violationStartRef.current) {
                    const duration = (Date.now() - violationStartRef.current) / 1000;
                    // Only log return if it wasn't already logged by 'focus' handler
                    logEventWithMedia('Kembali ke Tab', 'medium', { message: 'Peserta kembali ke halaman ujian' }, null, null, duration);
                    violationStartRef.current = null;
                }
                setIsWindowFocused(true);
            }
        };

        const handleBlur = () => { 
            // Prevent double counting
            if (violationStartRef.current) return;

            violationStartRef.current = Date.now();
            triggerViolationUI('Fokus window hilang!', true); 
            logEventWithMedia('Window Tidak Fokus', 'warning', { message: 'Aplikasi ujian kehilangan fokus (membuka aplikasi lain)' });
            setIsWindowFocused(false); 
        };

        const handleFocus = () => {
            if (violationStartRef.current) {
                const duration = (Date.now() - violationStartRef.current) / 1000;
                // Only log return if it wasn't already logged by 'visibility' handler
                logEventWithMedia('Window Fokus Kembali', 'low', { message: 'Fokus kembali ke aplikasi ujian' }, null, null, duration);
                violationStartRef.current = null;
            }
            setIsWindowFocused(true);
        };

        const handleFullscreen = () => {
            const isFull = !!document.fullscreenElement;
            setIsFullScreen(isFull);
            if (!isFull) {
                triggerViolationUI('Mode Fullscreen wajib aktif!', true);
                logEventWithMedia('Keluar Fullscreen', 'high', { message: 'Peserta keluar dari mode layar penuh' });
            }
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
    }, [isExamActive, triggerViolationUI, logEventWithMedia]);

    // Absence detection logic (15 seconds out of focus = DQ)
    useEffect(() => {
        const isAbsent = !isFullScreen || !isWindowFocused;
        
        if (isAbsent && isExamActive) {
            absentTimerRef.current = setInterval(() => {
                setAbsentSeconds(prev => {
                    const next = prev + 1;
                    if (next >= 12) { // 12 detik total (2s grace + 10s countdown)
                        clearInterval(absentTimerRef.current);
                        onDisqualified();
                        return 12;
                    }
                    return next;
                });
            }, 1000);
        } else {
            clearInterval(absentTimerRef.current);
            setAbsentSeconds(0);
        }

        return () => {
            if (absentTimerRef.current) clearInterval(absentTimerRef.current);
            absentTimerRef.current = null;
        };
    }, [isFullScreen, isWindowFocused, isExamActive, onDisqualified]);

    return {
        isFullScreen,
        violationCount,
        requestFullscreen,
        logEventWithMedia,
        absentSeconds
    };
};
