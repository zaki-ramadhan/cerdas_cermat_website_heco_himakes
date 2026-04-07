import { useState, useEffect, useCallback, useRef } from 'react';
import { toast } from 'react-toastify';

import api from '@/api/axios';

export const useProctoring = (isExamActive, onDisqualified, onViolation, initialViolationCount = 0, captureSnapshot = null) => {
    const [isFullScreen, setIsFullScreen] = useState(true);
    const [violationCount, setViolationCount] = useState(initialViolationCount);
    const [isWindowFocused, setIsWindowFocused] = useState(true);
    const [absentSeconds, setAbsentSeconds] = useState(0);
    const [isGracePeriod, setIsGracePeriod] = useState(true);
    const absentTimerRef = useRef(null);
    const violationStartRef = useRef(null);

    useEffect(() => {
        if (isExamActive) {
            const timer = setTimeout(() => {
                setIsGracePeriod(false);
            }, 5000);
            return () => clearTimeout(timer);
        }
    }, [isExamActive]);

    useEffect(() => {
        setViolationCount(initialViolationCount);
        setAbsentSeconds(0);
        violationStartRef.current = null;
        localStorage.removeItem('violation_start_time');
    }, [initialViolationCount]);

    const logEventWithMedia = useCallback(async (type, severity, details, file = null, mediaType = null, duration = 0) => {
        if (type === 'tab_switch' || type === 'window_blur' || type === 'fullscreen_exit') {
            const now = Date.now();
            if (window.lastViolationTime && now - window.lastViolationTime < 1500) return;
            window.lastViolationTime = now;
        }

        try {
            const formData = new FormData();
            formData.append('event_type', type);
            formData.append('severity', severity);
            formData.append('details', JSON.stringify(details));
            formData.append('duration', Math.round(duration));
            if (file) {
                formData.append('media', file);
                formData.append('media_type', mediaType);
            }
            await api.post('/exam/log-event', formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });
        } catch (e) {}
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

        const handleStartViolation = async (msg, severity) => {
            if (violationStartRef.current) return;

            const now = Date.now();
            violationStartRef.current = now;

            if (!localStorage.getItem('violation_start_time')) {
                localStorage.setItem('violation_start_time', now.toString());
            }

            triggerViolationUI(msg, true);
            const eventCode = msg === 'Mode Fullscreen wajib aktif!' ? 'fullscreen_exit' : 'tab_switch';

            let evidenceFile = null;
            if (captureSnapshot) {
                try {
                    evidenceFile = await captureSnapshot(msg);
                } catch (e) {
                    console.error("Gagal mengambil bukti visual:", e);
                }
            }

            logEventWithMedia(eventCode, severity, { message: msg }, evidenceFile, 'image');
            setIsWindowFocused(false);
        };

        const handleEndViolation = () => {
            if (violationStartRef.current) {
                const duration = (Date.now() - violationStartRef.current) / 1000;
                logEventWithMedia('tab_switch_return', 'medium', { message: 'Peserta kembali ke halaman ujian' }, null, null, duration);
                violationStartRef.current = null;
            }

            localStorage.removeItem('violation_start_time');
            setAbsentSeconds(0);
            setIsWindowFocused(true);
        };

        const handleVisibility = () => {
            if (document.hidden) {
                handleStartViolation('Dilarang berpindah tab!', 'high');
            } else {
                handleEndViolation();
            }
        };

        const handleBlur = () => {
            handleStartViolation('Fokus window hilang!', 'warning');
        };

        const handleFocus = () => {
            handleEndViolation();
        };

        const handleFullscreen = () => {
            if (!isExamActive) return;
            const isFull = !!document.fullscreenElement;
            setIsFullScreen(isFull);
            if (!isFull) {
                handleStartViolation('Mode Fullscreen wajib aktif!', 'high');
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

        const savedStart = localStorage.getItem('violation_start_time');
        if (savedStart) {
            const elapsed = Math.floor((Date.now() - parseInt(savedStart)) / 1000);
            if (elapsed > 0) {
                violationStartRef.current = parseInt(savedStart);
                setIsWindowFocused(false);
                setAbsentSeconds(elapsed);
            }
        }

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

    useEffect(() => {

        let interval;
        if (isExamActive) {
            interval = setInterval(() => {
                const savedStart = localStorage.getItem('violation_start_time');
                if (savedStart) {
                    const elapsed = Math.floor((Date.now() - parseInt(savedStart)) / 1000);
                    setAbsentSeconds(elapsed);

                    if (elapsed >= 12) {
                        clearInterval(interval);
                        localStorage.removeItem('violation_start_time');
                        onDisqualified();
                    }
                } else {
                    setAbsentSeconds(0);
                }
            }, 1000);
        }

        return () => clearInterval(interval);
    }, [isExamActive, onDisqualified]);

    const syncAbsentSeconds = useCallback((seconds) => {
        if (seconds !== undefined) {
            setAbsentSeconds(seconds);
        }
    }, []);

    const resetAbsentTimer = useCallback(() => {
        setAbsentSeconds(0);
        violationStartRef.current = null;
        localStorage.removeItem('violation_start_time');
    }, []);

    return {
        isFullScreen,
        violationCount,
        requestFullscreen,
        logEventWithMedia,
        absentSeconds,
        syncAbsentSeconds,
        resetAbsentTimer
    };
};
