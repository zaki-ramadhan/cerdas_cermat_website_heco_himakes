import { useState, useEffect, useCallback, useRef } from 'react';
import { toast } from 'react-toastify';

import api from '@/api/axios';

export const useProctoring = (
    isExamActive,
    onDisqualified,
    onViolation,
    initialViolationCount = 0,
    captureSnapshot = null,
    requestVideoEvidence = null,
    options = {}
) => {
    const { requiresFullscreen = true, isMobileLimitedProctoring = false } = options;
    const [isFullScreen, setIsFullScreen] = useState(!requiresFullscreen);
    const [violationCount, setViolationCount] = useState(initialViolationCount);
    const [isWindowFocused, setIsWindowFocused] = useState(true);
    const [absentSeconds, setAbsentSeconds] = useState(0);
    const [isGracePeriod, setIsGracePeriod] = useState(true);
    const absentTimerRef = useRef(null);
    const violationStartRef = useRef(null);
    const activeViolationTypeRef = useRef(null);
    const blurTimerRef = useRef(null);
    const pendingViolationRef = useRef(null);
    const lastLoggedRef = useRef({ type: null, at: 0 });

    const clearPendingViolation = useCallback(() => {
        if (pendingViolationRef.current) {
            clearTimeout(pendingViolationRef.current);
            pendingViolationRef.current = null;
        }
    }, []);

    useEffect(() => {
        if (isExamActive) {
            const timer = setTimeout(() => {
                setIsGracePeriod(false);
            }, 5000);
            return () => clearTimeout(timer);
        }
    }, [isExamActive]);

    useEffect(() => {
        const t = setTimeout(() => {
            setViolationCount(initialViolationCount);
            setAbsentSeconds(0);
        }, 0);
        violationStartRef.current = null;
        localStorage.removeItem('violation_start_time');
        return () => clearTimeout(t);
    }, [initialViolationCount]);

    const getEvidenceContext = useCallback(() => {
        try {
            const stream = globalThis.examScreenStream || null;
            const track = stream?.getVideoTracks?.()?.[0] || null;
            const settings = track?.getSettings?.() || {};

            const displaySurface = settings.displaySurface || null;
            const screenSourceResolution = settings.width && settings.height ? `${settings.width}x${settings.height}` : null;

            return {
                client_time: new Date().toISOString(),
                display_surface: displaySurface,
                screen_source_resolution: screenSourceResolution,
                window_resolution: `${window.innerWidth}x${window.innerHeight}`,
                device_pixel_ratio: window.devicePixelRatio || 1,
                is_fullscreen: !!document.fullscreenElement,
                visibility_state: document.visibilityState || null,
                user_agent: (navigator.userAgent || "").slice(0, 180) || null,
            };
        } catch (e) {
            return { client_time: new Date().toISOString() };
        }
    }, []);

    const describeViolationForEvidence = useCallback((eventType, fallbackMessage) => {
        const labels = {
            tab_switch: 'Peserta berpindah tab browser',
            window_blur: 'Fokus jendela ujian hilang',
            fullscreen_exit: 'Peserta keluar dari mode fullscreen',
            low_light: 'Pencahayaan peserta terlalu redup',
            absent_timeout: 'Peserta terlalu lama meninggalkan halaman ujian',
        };

        return labels[eventType] || fallbackMessage || 'Pelanggaran terdeteksi';
    }, []);

    const logEventWithMedia = useCallback(async (type, severity, details, file = null, mediaType = null, duration = 0) => {
        const now = Date.now();
        if (lastLoggedRef.current.type === type && now - lastLoggedRef.current.at < 1200) return;
        lastLoggedRef.current = { type, at: now };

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
        } catch (e) {
            /* ignore network/logging errors */
        }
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

    const registerManualViolation = useCallback(async (
        eventType,
        msg,
        severity = 'high',
        {
            requestVideo = false,
            countViolation = true,
        } = {}
    ) => {
        if (!isExamActive || isGracePeriod) return false;

        if (countViolation) {
            triggerViolationUI(msg, true);
        }

        const evidenceMessage = describeViolationForEvidence(eventType, msg);

        let evidenceFile = null;
        if (captureSnapshot) {
            try {
                evidenceFile = await captureSnapshot(evidenceMessage);
            } catch (e) {
                console.error("Gagal mengambil bukti visual:", e);
            }
        }

        await logEventWithMedia(
            eventType,
            severity,
            { message: msg, context: getEvidenceContext() },
            evidenceFile,
            'image'
        );

        if (requestVideo && typeof requestVideoEvidence === 'function') {
            setTimeout(() => requestVideoEvidence(eventType), 0);
        }

        return true;
    }, [
        isExamActive,
        isGracePeriod,
        triggerViolationUI,
        describeViolationForEvidence,
        captureSnapshot,
        logEventWithMedia,
        getEvidenceContext,
        requestVideoEvidence,
    ]);

    const requestFullscreen = useCallback(() => {
        if (!requiresFullscreen) {
            setIsFullScreen(true);
            return Promise.resolve();
        }

        document.documentElement.requestFullscreen()
            .then(() => setIsFullScreen(true))
            .catch(e => console.error(e));
    }, [requiresFullscreen]);

    useEffect(() => {
        setIsFullScreen(!requiresFullscreen || !!document.fullscreenElement);
    }, [requiresFullscreen]);

    useEffect(() => {
        if (!isExamActive) return;

        const handleStartViolation = async (
            eventType,
            msg,
            severity,
            {
                trackAbsent = true,
                activationDelayMs = 0,
            } = {}
        ) => {
            if (isGracePeriod) return;
            if (violationStartRef.current) return;

            const activate = async () => {
                pendingViolationRef.current = null;
                if (violationStartRef.current) return;
                if (eventType === 'window_blur' && (document.hidden || document.hasFocus())) return;
                if (eventType === 'fullscreen_exit' && !!document.fullscreenElement) return;

                const now = Date.now();
                violationStartRef.current = now;
                activeViolationTypeRef.current = eventType;

                if (trackAbsent) {
                    if (!localStorage.getItem('violation_start_time')) {
                        localStorage.setItem('violation_start_time', now.toString());
                    }
                } else {
                    localStorage.removeItem('violation_start_time');
                }

                triggerViolationUI(msg, true);

                const evidenceMessage = describeViolationForEvidence(eventType, msg);

                let evidenceFile = null;
                if (captureSnapshot) {
                    try {
                        evidenceFile = await captureSnapshot(evidenceMessage);
                    } catch (e) {
                        console.error("Gagal mengambil bukti visual:", e);
                    }
                }

                logEventWithMedia(eventType, severity, { message: msg, context: getEvidenceContext() }, evidenceFile, 'image');
                if (isMobileLimitedProctoring && ['tab_switch', 'window_blur'].includes(eventType)) {
                    logEventWithMedia('mobile_app_background', 'info', {
                        message: 'Aplikasi ujian mobile berpindah ke background.',
                        source_event: eventType,
                        context: getEvidenceContext(),
                    });
                }
                setIsWindowFocused(false);

                if (typeof requestVideoEvidence === 'function' && ['tab_switch', 'window_blur', 'fullscreen_exit'].includes(eventType)) {
                    setTimeout(() => requestVideoEvidence(eventType), 0);
                }
            };

            clearPendingViolation();
            if (activationDelayMs > 0) {
                pendingViolationRef.current = setTimeout(activate, activationDelayMs);
                return;
            }

            activate();
        };

        const handleEndViolation = () => {
            clearPendingViolation();
            if (violationStartRef.current) {
                const duration = (Date.now() - violationStartRef.current) / 1000;
                const returnEventMap = {
                    tab_switch: 'tab_switch_return',
                    window_blur: 'window_blur_return',
                };
                const activeType = activeViolationTypeRef.current;
                const returnEvent = activeType ? returnEventMap[activeType] : null;
                if (returnEvent) {
                    logEventWithMedia(returnEvent, 'medium', { message: 'Peserta kembali ke halaman ujian', context: getEvidenceContext() }, null, null, duration);
                }
                violationStartRef.current = null;
                activeViolationTypeRef.current = null;
            }

            localStorage.removeItem('violation_start_time');
            setAbsentSeconds(0);
            setIsWindowFocused(true);
        };

        const handleVisibility = () => {
            if (document.hidden) {
                if (blurTimerRef.current) {
                    clearTimeout(blurTimerRef.current);
                    blurTimerRef.current = null;
                }
                handleStartViolation('tab_switch', 'Dilarang berpindah tab!', 'high', { trackAbsent: true });
            } else {
                handleEndViolation();
            }
        };

        const handleBlur = () => {
            if (blurTimerRef.current) clearTimeout(blurTimerRef.current);
            blurTimerRef.current = setTimeout(() => {
                blurTimerRef.current = null;
                if (!document.hidden) {
                    handleStartViolation('window_blur', 'Fokus window hilang!', 'warning', { trackAbsent: true, activationDelayMs: 1200 });
                }
            }, 180);
        };

        const handleFocus = () => {
            handleEndViolation();
        };

        const handleFullscreen = () => {
            if (!requiresFullscreen) return;
            if (!isExamActive) return;
            const isFull = !!document.fullscreenElement;
            setIsFullScreen(isFull);
            if (!isFull) {
                handleStartViolation('fullscreen_exit', 'Mode Fullscreen wajib aktif!', 'high', { trackAbsent: false, activationDelayMs: 1200 });
            } else {
                handleEndViolation();
            }
        };

        const preventCopyPaste = (e) => e.preventDefault();
        const handleOrientationChange = () => {
            if (!isMobileLimitedProctoring) return;

            const orientation = globalThis.screen?.orientation?.type || (window.innerWidth > window.innerHeight ? 'landscape' : 'portrait');
            logEventWithMedia('mobile_orientation_change', 'info', {
                message: 'Orientasi perangkat mobile berubah.',
                orientation,
                context: getEvidenceContext(),
            });
        };

        document.addEventListener('visibilitychange', handleVisibility);
        window.addEventListener('blur', handleBlur);
        window.addEventListener('focus', handleFocus);
        window.addEventListener('orientationchange', handleOrientationChange);
        if (requiresFullscreen) {
            document.addEventListener('fullscreenchange', handleFullscreen);
        }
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
                setTimeout(() => {
                    setIsWindowFocused(false);
                    setAbsentSeconds(elapsed);
                }, 0);
            }
        }

        return () => {
            document.removeEventListener('visibilitychange', handleVisibility);
            window.removeEventListener('blur', handleBlur);
            window.removeEventListener('focus', handleFocus);
            window.removeEventListener('orientationchange', handleOrientationChange);
            if (requiresFullscreen) {
                document.removeEventListener('fullscreenchange', handleFullscreen);
            }
            if (blurTimerRef.current) {
                clearTimeout(blurTimerRef.current);
                blurTimerRef.current = null;
            }
            clearPendingViolation();
            document.removeEventListener('contextmenu', preventCopyPaste);
            document.removeEventListener('copy', preventCopyPaste);
            document.removeEventListener('cut', preventCopyPaste);
            document.removeEventListener('paste', preventCopyPaste);
            document.removeEventListener('selectstart', preventCopyPaste);
        };
    }, [isExamActive, isGracePeriod, triggerViolationUI, logEventWithMedia, captureSnapshot, requestVideoEvidence, getEvidenceContext, describeViolationForEvidence, requiresFullscreen, isMobileLimitedProctoring, clearPendingViolation]);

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
        registerManualViolation,
        absentSeconds,
        syncAbsentSeconds,
        resetAbsentTimer
    };
};
