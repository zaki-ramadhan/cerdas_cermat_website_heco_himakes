import { useState, useEffect, useCallback, useRef } from 'react';
import { toast } from 'react-toastify';

import api from '@/api/axios';

export const useProctoring = (isExamActive, onDisqualified, onViolation, initialViolationCount = 0, captureSnapshot = null) => {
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

        const handleStartViolation = async (msg, severity) => {
            // Prevent double counting
            if (violationStartRef.current) return;

            const now = Date.now();
            violationStartRef.current = now;
            
            // Simpan start time ke localStorage untuk anti-refresh cheat
            if (!localStorage.getItem('violation_start_time')) {
                localStorage.setItem('violation_start_time', now);
            }

            triggerViolationUI(msg, true); 
            // FIXED: Send technical codes 'fullscreen_exit' or 'tab_switch' instead of raw messages
            const eventCode = msg === 'Mode Fullscreen wajib aktif!' ? 'fullscreen_exit' : 'tab_switch';
            
            // --- BUKTI VISUAL OTOMATIS ---
            // Ambil snapshot wajah saat pelanggaran terjadi (jika webcam tersedia)
            let evidenceFile = null;
            if (captureSnapshot) {
                try {
                    evidenceFile = await captureSnapshot();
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
            
            // Hapus start time dari localStorage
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

        // Check on mount if there was an ongoing violation (Anti-Refresh Check)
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

    // Absence detection logic with Anti-Refresh
    useEffect(() => {
        // Logic: Jika localStorage ada data, berarti sedang violation.
        // Abaikan isAbsent state lokal React karena bisa reset saat refresh.
        // Gunakan localStorage sebagai 'Single Source of Truth'.
        
        let interval;
        if (isExamActive) {
            interval = setInterval(() => {
                const savedStart = localStorage.getItem('violation_start_time');
                if (savedStart) {
                    const elapsed = Math.floor((Date.now() - parseInt(savedStart)) / 1000);
                    setAbsentSeconds(elapsed);

                    if (elapsed >= 12) {
                        clearInterval(interval);
                        localStorage.removeItem('violation_start_time'); // Cleanup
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

    return {
        isFullScreen,
        violationCount,
        requestFullscreen,
        logEventWithMedia,
        absentSeconds,
        syncAbsentSeconds
    };
};
