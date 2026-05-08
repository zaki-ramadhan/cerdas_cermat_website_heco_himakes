import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router';
import { toast } from 'react-toastify';
import { AnimatePresence, motion } from 'framer-motion';

import api from '@/api/axios';
import PublicLayout from '@/components/PublicLayout';
import { useAuth } from '@/context/AuthContext';

import PreparationStep1 from './exam/preparation/components/PreparationStep1';
import PreparationStep2 from './exam/preparation/components/PreparationStep2';
import PreparationStep3 from './exam/preparation/components/PreparationStep3';
import { useLowLightMonitor } from './exam/hooks/useLowLightMonitor';
import { getAdminProctoringPreference, persistExamSimulationProctoring } from '@/utils/examSimulationMode';

const EXAM_RESUME_NOTICE_KEY = 'exam_resume_notice';
const LAST_VALID_EXAM_CODE_KEY = 'last_valid_exam_code';

const readStoredExamCode = () => {
    try {
        return sessionStorage.getItem(LAST_VALID_EXAM_CODE_KEY) || '';
    } catch (e) {
        return '';
    }
};

const writeStoredExamCode = (value) => {
    try {
        if (!value) {
            sessionStorage.removeItem(LAST_VALID_EXAM_CODE_KEY);
            return;
        }
        sessionStorage.setItem(LAST_VALID_EXAM_CODE_KEY, value);
    } catch (e) { /* ignore storage errors */ }
};

const clearStoredExamRuntime = () => {
    localStorage.removeItem('exam_attempt');
    localStorage.removeItem('exam_session_token');
    localStorage.removeItem('last_question_idx');
    try {
        sessionStorage.removeItem('exam_resume_required');
    } catch (e) { /* ignore storage errors */ }
};

const readResumeNotice = () => {
    try {
        const raw = sessionStorage.getItem(EXAM_RESUME_NOTICE_KEY);
        if (!raw) return null;
        sessionStorage.removeItem(EXAM_RESUME_NOTICE_KEY);
        return JSON.parse(raw);
    } catch (e) {
        sessionStorage.removeItem(EXAM_RESUME_NOTICE_KEY);
        return null;
    }
};

const ExamPreparation = () => {
    const { user } = useAuth();
    const [step, setStep] = useState(1);
    const [code, setCode] = useState(() => readStoredExamCode());
    const [isBypass, setIsBypass] = useState(false);
    const [resumeMode, setResumeMode] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [disqualifiedInfo, setDisqualifiedInfo] = useState(null);

    const formatCode = (val) => {
        if (!val) return "";
        const cleaned = val.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().substring(0, 8);
        if (cleaned.length > 4) return `${cleaned.slice(0, 4)}-${cleaned.slice(4)}`;
        return cleaned;
    };

    const [examDetails, setExamDetails] = useState({ duration: 0, questions_count: 0 });

    const [cameraReady, setCameraReady] = useState(false);
    const [micReady, setMicReady] = useState(false);
    const [screenReady, setScreenReady] = useState(false);
    const [isOnline, setIsOnline] = useState(navigator.onLine);
    const [browserSupported, setBrowserSupported] = useState(false);
    const [retryKey, setRetryKey] = useState(0);
    const [readTimer, setReadTimer] = useState(5);
    const [agreed, setAgreed] = useState(false);

    const webcamRef = useRef(null);
    const hasAutoResumedRef = useRef(false);
    const navigate = useNavigate();
    const isAdminSimulation = user?.role === 'admin' || user?.role === 'super_admin';
    const simulationProctoringEnabled = isAdminSimulation && getAdminProctoringPreference();
    const isMobileDevice = /Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
    const requiresScreenShare = !isMobileDevice;

    const hasStoredInProgressAttempt = (() => {
        try {
            const raw = localStorage.getItem('exam_attempt');
            if (!raw) return false;
            return JSON.parse(raw)?.status === 'in_progress';
        } catch (e) {
            return false;
        }
    })();

    const hasServerInProgressAttempt = user?.latest_exam_attempt?.status === 'in_progress';
    const shouldAutoResume =
        hasServerInProgressAttempt ||
        hasStoredInProgressAttempt ||
        (sessionStorage.getItem('exam_resume_required') === '1' && (hasServerInProgressAttempt || hasStoredInProgressAttempt));

    const { isLowLight } = useLowLightMonitor({
        enabled: step === 2,
        webcamRef,
        logEventWithMedia: null,
        captureSnapshot: null,
        enableToast: false,
        enableLog: false,
        intervalMs: 2000,
        thresholdLow: 32,
        thresholdOk: 46,
        samplesToTrigger: 5,
        samplesToRecover: 3,
    });

    useEffect(() => {
        const supportsMedia = !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
        const supportsRecorder = typeof MediaRecorder !== 'undefined';
        setBrowserSupported(supportsMedia && supportsRecorder);

        const handleStatusChange = () => setIsOnline(navigator.onLine);
        window.addEventListener('online', handleStatusChange);
        window.addEventListener('offline', handleStatusChange);
        return () => {
            window.removeEventListener('online', handleStatusChange);
            window.removeEventListener('offline', handleStatusChange);
        };
    }, []);

    useEffect(() => {
        const notice = readResumeNotice();
        if (!notice?.message) return;

        setError(notice.message);
        toast[notice.type === 'info' ? 'info' : 'error'](notice.message, {
            toastId: 'exam-resume-notice',
            autoClose: 4000,
        });
    }, []);

    useEffect(() => {
        let interval;
        if (step === 3 && agreed && readTimer > 0) {
            interval = setInterval(() => {
                setReadTimer(prev => prev - 1);
            }, 1000);
        }
        return () => clearInterval(interval);
    }, [step, readTimer, agreed]);

    const handleValidateCode = async (e = null, bypassData = null, options = {}) => {
        if (e && e.preventDefault) e.preventDefault();
        
        const useBypass = bypassData === true || isBypass;
        const shouldResume = options.resume === true;
        setError('');
        setDisqualifiedInfo(null);
        setLoading(true);
        const loadingMsg = shouldResume
            ? "Memulihkan sesi ujian..."
            : useBypass
                ? "Menyiapkan akses admin..."
                : "Memvalidasi kode akses...";
        const toastId = toast.loading(loadingMsg);

        try {
            const response = await api.post('/exam/validate-code', {
                code: shouldResume || useBypass ? '' : code.replace(/-/g, '').trim(),
                is_bypass: useBypass
            });
            const result = response.data.data;

            const successMsg = result?.is_resume
                ? "Sesi ujian ditemukan. Silakan aktifkan ulang perangkat untuk melanjutkan."
                : useBypass
                    ? "Akses admin berhasil! Silakan lanjutkan."
                    : "Kode valid! Silakan lanjutkan.";
            toast.update(toastId, { 
                render: successMsg, 
                type: "success", 
                isLoading: false, 
                autoClose: 2000 
            });

            if (useBypass && result.code) setCode(formatCode(result.code));
            if (result?.code && (!code || result?.is_resume)) setCode(formatCode(result.code));
            if (result?.code) writeStoredExamCode(formatCode(result.code));

            setExamDetails({
                duration: result?.duration || 60,
                questions_count: result?.questions_count || 0
            });
            setResumeMode(!!result?.is_resume);
            setAgreed(!!result?.is_resume);
            setReadTimer(result?.is_resume ? 0 : 5);
            setStep(2);
        } catch (err) {
            const msg = err.response?.data?.message || 'Kode akses tidak valid';
            setError(msg);

            if (err.response?.status === 403 && err.response?.data?.status === 'disqualified') {
                setDisqualifiedInfo({
                    last_disqualified_at: err.response?.data?.last_disqualified_at || null,
                    last_disqualified_at_wib: err.response?.data?.last_disqualified_at_wib || null
                });
            }
            toast.update(toastId, { 
                render: msg, 
                type: "error", 
                isLoading: false, 
                autoClose: 3000 
            });
            if (shouldResume) {
                clearStoredExamRuntime();
                setResumeMode(false);
                const fallbackCode = readStoredExamCode();
                if (fallbackCode) {
                    setCode(fallbackCode);
                }
            }
            setIsBypass(false);
        } finally {
            setLoading(false);
        }
    };

    const handleBypassCode = () => {
        setIsBypass(true);
        handleValidateCode(null, true);
    };

    useEffect(() => {
        if (!shouldAutoResume || hasAutoResumedRef.current) return;
        hasAutoResumedRef.current = true;
        handleValidateCode(null, false, { resume: true });
    }, [shouldAutoResume]);

    const handleUserMedia = useCallback((stream) => {
        setCameraReady(true);
        const audioTracks = stream.getAudioTracks();
        setMicReady(audioTracks.length > 0 && audioTracks[0].enabled);
    }, []);

    const handleUserMediaError = useCallback((err) => {
        let msg = 'Akses kamera atau mikrofon ditolak.';
        if (err?.name === 'NotAllowedError' || err?.name === 'PermissionDeniedError') {
            msg = 'Akses diblokir oleh browser. Silakan klik ikon GEMBOK di address bar dan aktifkan Izin Kamera & Mikrofon.';
        }
        setError(msg);
        toast.error(msg, { autoClose: 7000 });
        setCameraReady(false);
        setMicReady(false);
    }, []);

    const requestMediaAccess = useCallback(async () => {
        setError('');
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
            handleUserMedia(stream);
            setRetryKey(prev => prev + 1);
            toast.success("Akses kamera & mikrofon berhasil.");
        } catch (err) {
            handleUserMediaError(err);
        }
    }, [handleUserMedia, handleUserMediaError]);

    const requestScreenShare = useCallback(async () => {
        setError('');
        if (isMobileDevice) {
            setScreenReady(false);
            return;
        }

        try {
            const stream = await navigator.mediaDevices.getDisplayMedia({
                video: {
                    cursor: "always",
                    displaySurface: "monitor"
                },
                audio: false
            });

            const track = stream.getVideoTracks()[0];
            const settings = track?.getSettings ? track.getSettings() : {};

            if (settings.displaySurface && settings.displaySurface !== 'monitor') {
                stream.getTracks().forEach((t) => t.stop());
                window.examScreenStream = null;
                const msg = "Anda wajib membagikan SELURUH LAYAR (Entire Screen), bukan hanya Tab atau Jendela tertentu.";
                toast.error(msg, { autoClose: 5000 });
                setError(msg);
                setScreenReady(false);
                return;
            }

            track.onended = () => {
                setScreenReady(false);
                window.examScreenStream = null;
                toast.error("Berbagi layar dihentikan! Anda wajib berbagi layar untuk ujian.");
            };

            setScreenReady(true);
            window.examScreenStream = stream;
            toast.success("Berbagi layar aktif.");
        } catch (err) {
            console.error(err);
            const msg = "Gagal mengakses layar. Pastikan Anda memberi izin Berbagi Layar dan pilih 'Seluruh Layar'.";
            toast.error(msg);
            setScreenReady(false);
        }
    }, [isMobileDevice]);

    const handleStartExam = async () => {
        const hasRequiredAccess = cameraReady && micReady && isOnline && browserSupported && agreed && (requiresScreenShare ? screenReady : true);

        if (!hasRequiredAccess) {
            setError(requiresScreenShare
                ? "Mohon setujui tata tertib dan pastikan semua perangkat (kamera, mikrofon, layar) siap."
                : "Mohon setujui tata tertib dan pastikan kamera, mikrofon, serta koneksi internet siap.");
            return;
        }

        const toastId = toast.loading("Menyiapkan sesi ujian...");

        try {
            if (requiresScreenShare && document.documentElement.requestFullscreen) {
                await document.documentElement.requestFullscreen();
            }
            setLoading(true);
            const deviceType = isMobileDevice ? 'mobile' : 'desktop';
            const isSimulation = isAdminSimulation;

            const response = await api.post('/exam/start', {
                code: resumeMode ? '' : code.replace(/-/g, '').trim(),
                device_type: deviceType,
                is_simulation: isSimulation,
                is_bypass: isBypass
            });
            const payload = response.data?.data ?? response.data;

            if (!payload?.attempt || !payload?.session_token) {
                throw new Error('Sesi ujian tidak lengkap. Silakan ulangi proses lanjut ujian.');
            }

            persistExamSimulationProctoring({
                isSimulation,
                isEnabled: simulationProctoringEnabled
            });
            sessionStorage.removeItem('exam_resume_required');
            if (!resumeMode) {
                localStorage.removeItem('last_question_idx');
            }
            localStorage.setItem('exam_attempt', JSON.stringify(payload.attempt));
            localStorage.setItem('exam_session_token', payload.session_token);
            if (code) writeStoredExamCode(formatCode(code));

            toast.update(toastId, {
                render: resumeMode ? "Sesi ujian berhasil dipulihkan." : "Ujian dimulai! Semoga berhasil.",
                type: "success",
                isLoading: false,
                autoClose: 2000
            });

            setTimeout(() => navigate('/exam/main'), 500);
        } catch (err) {
            const msg = err.response?.data?.message || err.message || 'Gagal memulai ujian';
            setError(msg);
            toast.update(toastId, { render: msg, type: "error", isLoading: false, autoClose: 3000 });
            document.exitFullscreen?.();
        } finally {
            setLoading(false);
        }
    };

    return (
        <PublicLayout>
            <AnimatePresence mode="wait">
                {step === 1 && (
                    <motion.div key="step1" initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -5 }} className="w-full flex justify-center">
                        <PreparationStep1
                            code={code}
                            setCode={setCode}
                            onValidate={handleValidateCode}
                            onBypass={handleBypassCode}
                            loading={loading}
                            error={error}
                            disqualifiedInfo={disqualifiedInfo}
                            onBack={() => navigate('/')}
                            user={user}
                        />
                    </motion.div>
                )}

                {step === 2 && (
                    <motion.div key="step2" initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -5 }} className="w-full flex justify-center">
                        <PreparationStep2
                            retryKey={retryKey}
                            webcamRef={webcamRef}
                            handleUserMedia={handleUserMedia}
                            handleUserMediaError={handleUserMediaError}
                            cameraReady={cameraReady}
                            micReady={micReady}
                            screenReady={screenReady}
                            browserSupported={browserSupported}
                            isOnline={isOnline}
                            isLowLight={isLowLight}
                            requestMediaAccess={requestMediaAccess}
                            requestScreenShare={requestScreenShare}
                            onNext={resumeMode ? handleStartExam : () => setStep(3)}
                            isMobileDevice={isMobileDevice}
                            requiresScreenShare={requiresScreenShare}
                            nextLabel={resumeMode ? 'Lanjutkan Ujian' : 'Lanjut'}
                        />
                    </motion.div>
                )}

                {step === 3 && (
                    <motion.div key="step3" initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }} className="w-full flex justify-center">
                        <PreparationStep3
                            examDetails={examDetails}
                            agreed={agreed}
                            setAgreed={setAgreed}
                            readTimer={readTimer}
                            loading={loading}
                            onStart={handleStartExam}
                            isSimulation={isAdminSimulation}
                            simulationProctoringEnabled={simulationProctoringEnabled}
                            isMobileDevice={isMobileDevice}
                        />
                    </motion.div>
                )}
            </AnimatePresence>
        </PublicLayout>
    );
};

export default ExamPreparation;
