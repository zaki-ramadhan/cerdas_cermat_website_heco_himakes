/* eslint-disable no-unused-vars */
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router';
import { toast } from 'react-toastify';
import { AnimatePresence, motion } from 'framer-motion';

import api from '@/api/axios';
import PublicLayout from '@/components/PublicLayout';

import PreparationStep1 from './exam/preparation/components/PreparationStep1';
import PreparationStep2 from './exam/preparation/components/PreparationStep2';
import PreparationStep3 from './exam/preparation/components/PreparationStep3';

const ExamPreparation = () => {
    const [step, setStep] = useState(1);
    const [code, setCode] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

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
    const screenStreamRef = useRef(null);
    const navigate = useNavigate();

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
    }, []);

    const requestScreenShare = useCallback(async () => {
        setError('');
        try {
            const stream = await navigator.mediaDevices.getDisplayMedia({ 
                video: { cursor: "always" },
                audio: false 
            });
            
            stream.getVideoTracks()[0].onended = () => {
                setScreenReady(false);
                window.examScreenStream = null;
                toast.error("Berbagi layar dihentikan! Anda wajib berbagi layar untuk ujian.");
            };

            setScreenReady(true);
            window.examScreenStream = stream;
            toast.success("Berbagi layar aktif.");
        } catch (err) {
            console.error(err);
            toast.error("Gagal mengakses layar. Pastikan Anda memberi izin Berbagi Layar.");
            setScreenReady(false);
        }
    }, []);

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
        let interval;
        if (step === 3 && agreed && readTimer > 0) {
            interval = setInterval(() => {
                setReadTimer(prev => prev - 1);
            }, 1000);
        }
        return () => clearInterval(interval);
    }, [step, readTimer, agreed]);

    const handleValidateCode = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);
        const toastId = toast.loading("Memvalidasi kode akses...");

        try {
            const response = await api.post('/exam/validate-code', { code: code.trim() });
            const result = response.data.data;
            
            toast.update(toastId, { render: "Kode valid! Silakan lanjutkan.", type: "success", isLoading: false, autoClose: 2000 });
            
            setExamDetails({ 
                duration: result?.duration || 60, 
                questions_count: result?.questions_count || 0 
            });
            setStep(2);
        } catch (err) {
            const msg = err.response?.data?.message || 'Kode akses tidak valid';
            setError(msg);
            toast.update(toastId, { render: msg, type: "error", isLoading: false, autoClose: 3000 });
        } finally {
            setLoading(false);
        }
    };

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

    const handleStartExam = async () => {
        if (!cameraReady || !micReady || !screenReady || !isOnline || !browserSupported || !agreed) {
            setError("Mohon setujui tata tertib dan pastikan semua perangkat (kamera, mikrofon, layar) siap.");
            return;
        }

        const toastId = toast.loading("Menyiapkan sesi ujian...");

        try {
            if (document.documentElement.requestFullscreen) await document.documentElement.requestFullscreen();
            setLoading(true);
            const deviceType = /Mobi|Android/i.test(navigator.userAgent) ? 'mobile' : 'desktop';
            const isProctoringEnabled = localStorage.getItem('admin_proctoring_enabled') === 'true';
            const isSimulation = !isProctoringEnabled;

            if (isSimulation) {
                localStorage.removeItem('violation_start_time');
            }

            const response = await api.post('/exam/start', { 
                code: code.trim(), 
                device_type: deviceType,
                is_simulation: isSimulation
            });

            localStorage.removeItem('last_question_idx');
            localStorage.setItem('exam_attempt', JSON.stringify(response.data.attempt));
            if (response.data.session_token) {
                localStorage.setItem('exam_session_token', response.data.session_token);
            }

            toast.update(toastId, { render: "Ujian dimulai! Semoga berhasil.", type: "success", isLoading: false, autoClose: 2000 });

            setTimeout(() => navigate('/exam/main'), 500);
        } catch (err) {
            const msg = err.response?.data?.message || 'Gagal memulai ujian';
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
                            loading={loading} 
                            error={error} 
                            onBack={() => navigate('/')} 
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
                            requestMediaAccess={requestMediaAccess}
                            requestScreenShare={requestScreenShare}
                            onNext={() => setStep(3)}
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
                        />
                    </motion.div>
                )}
            </AnimatePresence>
        </PublicLayout>
    );
};

export default ExamPreparation;
