/* eslint-disable no-unused-vars */
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router';
import Webcam from 'react-webcam';
import { toast } from 'react-toastify';
import { useAuth } from '../context/AuthContext';
import api from '../api/axios';
import { cn } from '../utils/utils';
import { Button, Card } from '../components/ui';
import ConfirmModal from '../components/ConfirmModal';
import { Clock, AlertTriangle, Maximize, Flag, Loader2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const ImageWithSkeleton = ({ src, alt, className }) => {
    const [loaded, setLoaded] = useState(false);
    const [error, setError] = useState(false);

    useEffect(() => {
        setLoaded(false);
        setError(false);
    }, [src]);

    return (
        <div className={cn("relative overflow-hidden bg-slate-100 rounded-lg flex items-center justify-center", className)}>
            {!loaded && !error && <div className="absolute inset-0 animate-pulse bg-slate-200 z-10" />}
            {error ? (
                <div className="flex flex-col items-center justify-center p-4 text-slate-400 text-center">
                    <AlertTriangle className="w-8 h-8 mb-2 opacity-20" />
                    <span className="text-xs font-medium italic">Gambar tidak dapat dimuat:</span>
                    <span className="text-xs font-bold uppercase">{alt || 'Konten Soal'}</span>
                </div>
            ) : (
                <img
                    src={src}
                    alt={alt || "Gambar Ujian"}
                    onLoad={() => setLoaded(true)}
                    onError={() => setError(true)}
                    className={cn(
                        "w-full h-full object-contain transition-opacity duration-300",
                        loaded ? "opacity-100" : "opacity-0"
                    )}
                />
            )}
        </div>
    );
};

const ExamMain = () => {
    // --- States ---
    const [questions, setQuestions] = useState([]); 
    const [questionsCache, setQuestionsCache] = useState({}); 
    const [currentIdx, setCurrentIdx] = useState(0);
    const [currentQuestion, setCurrentQuestion] = useState(null); 
    const [answers, setAnswers] = useState({});
    const [flagged, setFlagged] = useState({});
    const [timeLeft, setTimeLeft] = useState(3600);
    const [loading, setLoading] = useState(true);
    const [fetchingQuestion, setFetchingQuestion] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [isFullScreen, setIsFullScreen] = useState(true);
    const [violationCount, setViolationCount] = useState(0);
    const [isDisqualified, setIsDisqualified] = useState(false);
    const [disqualifiedExitTimer, setDisqualifiedExitTimer] = useState(15);
    const [isConfirmOpen, setIsConfirmOpen] = useState(false);
    const [confirmMessage, setConfirmMessage] = useState("");
    const [isDownloadModalOpen, setIsDownloadModalOpen] = useState(false);
    const [downloadUrl, setDownloadUrl] = useState(null);
    const [absentSeconds, setAbsentSeconds] = useState(0);
    const [isWindowFocused, setIsWindowFocused] = useState(true);

    // --- Refs ---
    const webcamRef = useRef(null);
    const saveAnswerDebounceRef = useRef({});
    const mediaRecorderRef = useRef(null);
    const mainRecorderRef = useRef(null); // Ref for full session recording
    const mainChunksRef = useRef([]);     // Chunks for full session
    const timerRef = useRef(null);
    const snapshotIntervalRef = useRef(null);
    const heartbeatIntervalRef = useRef(null);
    const absentTimerRef = useRef(null);
    const notifiedThresholds = useRef(new Set());
    
    const { user } = useAuth();
    const navigate = useNavigate();

    // --- Helpers ---
    const requestFullscreen = useCallback(() => {
        document.documentElement.requestFullscreen()
            .then(() => setIsFullScreen(true))
            .catch(e => console.error(e));
    }, []);

    const stopAllBackgroundActivities = useCallback(() => {
        if (snapshotIntervalRef.current) clearInterval(snapshotIntervalRef.current);
        if (heartbeatIntervalRef.current) clearInterval(heartbeatIntervalRef.current);
        if (timerRef.current) clearInterval(timerRef.current);
        if (absentTimerRef.current) clearInterval(absentTimerRef.current);
    }, []);

    const logEventWithMedia = async (type, severity, details, file = null, mediaType = null) => {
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
    };

    const recordViolationClip = useCallback((eventType, msg) => {
        if (webcamRef.current && webcamRef.current.video && webcamRef.current.video.srcObject) {
            const stream = webcamRef.current.video.srcObject;
            const recorder = new MediaRecorder(stream, { mimeType: "video/webm" });
            const chunks = [];
            recorder.ondataavailable = (e) => { if (e.data.size > 0) chunks.push(e.data); };
            recorder.onstop = async () => {
                const blob = new Blob(chunks, { type: "video/webm" });
                const file = new File([blob], "violation.webm", { type: "video/webm" });
                logEventWithMedia(eventType, 'high', { message: msg }, file, 'video');
            };
            recorder.start();
            setTimeout(() => { if (recorder.state === "recording") recorder.stop(); }, 5000);
        }
    }, []);

    const triggerViolation = useCallback(async (msg, type = 'danger', eventType) => {
        if (isDisqualified || submitting) return; 
        if (type === 'danger') toast.error(msg, { position: "top-center", autoClose: 4000 });
        else toast.warn(msg, { position: "top-center", autoClose: 4000 });

        setViolationCount(prev => {
            const newCount = prev + 1;
            if (newCount >= 5) {
                setIsDisqualified(true);
                api.post('/exam/finish').catch(() => {});
            }
            return newCount;
        });
        recordViolationClip(eventType, msg);
    }, [isDisqualified, submitting, recordViolationClip]);

    const captureSnapshot = useCallback(async () => {
        if (webcamRef.current) {
            const imageSrc = webcamRef.current.getScreenshot();
            if (imageSrc) {
                const fetchRes = await fetch(imageSrc);
                const blob = await fetchRes.blob();
                const file = new File([blob], "snapshot.jpg", { type: "image/jpeg" });
                logEventWithMedia('periodic_snapshot', 'low', { message: 'Auto snapshot' }, file, 'image');
            }
        }
    }, []);

    const stopRecordingAndPrepareDownload = () => {
        setIsDownloadModalOpen(true);
    };

    const handleAutoSubmit = useCallback(async () => {
        if(submitting) return;
        setSubmitting(true);
        stopAllBackgroundActivities(); 
        
        // Stop main recording and prepare download
        if (mainRecorderRef.current && mainRecorderRef.current.state !== "inactive") {
            mainRecorderRef.current.stop();
        }

        // Keluar dari mode fullscreen secara otomatis
        if (document.fullscreenElement) {
            document.exitFullscreen().catch(() => {});
        }

        setIsDownloadModalOpen(true);
        try {
            await api.post('/exam/finish');
        } catch (e) {
            // Jika sudah finish tapi ping background telat, abaikan saja
            if (e.response?.status !== 403) {
                toast.error("Gagal mengakhiri ujian di server.");
            }
            setSubmitting(false);
        }
    }, [submitting, stopAllBackgroundActivities]);

    const handleUserMedia = useCallback((stream) => {
        // Start full session recording
        if (!mainRecorderRef.current) {
            const recorder = new MediaRecorder(stream, { mimeType: "video/webm" });
            mainChunksRef.current = [];
            recorder.ondataavailable = (e) => { if (e.data.size > 0) mainChunksRef.current.push(e.data); };
            recorder.onstop = () => {
                const blob = new Blob(mainChunksRef.current, { type: "video/webm" });
                const url = URL.createObjectURL(blob);
                setDownloadUrl(url);
            };
            recorder.start();
            mainRecorderRef.current = recorder;
        }
    }, []);

    const handleToggleFlag = () => {
        if (!currentQuestion) return;
        if (!answers[currentQuestion.id]) {
            toast.warn("Pilih salah satu jawaban terlebih dahulu sebelum menandai ragu-ragu!", {
                position: "top-center",
                autoClose: 3000
            });
            return;
        }
        setFlagged(prev => ({ ...prev, [currentQuestion.id]: !prev[currentQuestion.id] }));
    };

    const handleManualSubmit = () => {
        const total = questions.length;
        const answeredIds = Object.keys(answers).filter(id => answers[id] !== true); 
        const flaggedCount = Object.values(flagged).filter(Boolean).length;
        const emptyCount = total - answeredIds.length;
        const timeStr = formatTime(timeLeft);

        if (flaggedCount > 0 || emptyCount > 0) {
            const listItems = [];
            if (emptyCount > 0) listItems.push(`${emptyCount} soal belum dijawab`);
            if (flaggedCount > 0) listItems.push(`${flaggedCount} soal masih ditandai ragu-ragu`);

            setConfirmMessage({
                top: `Waktu Anda masih tersisa ${timeStr}. Mohon tinjau kembali pekerjaan Anda:`,
                list: listItems,
                bottom: "Apakah Anda yakin ingin menyelesaikan ujian sekarang? Tindakan ini tidak dapat dibatalkan."
            });
        } else {
            setConfirmMessage({
                top: `Waktu Anda masih tersisa ${timeStr}.`,
                list: ["Semua soal telah terjawab dengan baik."],
                bottom: "Yakin ingin menyelesaikan ujian sekarang?"
            });
        }
        setIsConfirmOpen(true);
    };

    // --- Effects ---
    useEffect(() => {
        const initExam = async () => {
            try {
                const response = await api.get('/exam/questions');
                const loadedQuestions = response.data.questions;
                setQuestions(loadedQuestions);
                
                // Set initial current question (Restore position logic)
                if (loadedQuestions.length > 0) {
                    const savedIdx = parseInt(localStorage.getItem('last_question_idx') || '0', 10);
                    // Validasi agar index tidak out of bound (misal soal berkurang)
                    const validIdx = (savedIdx >= 0 && savedIdx < loadedQuestions.length) ? savedIdx : 0;
                    
                    setCurrentIdx(validIdx);
                    setCurrentQuestion(loadedQuestions[validIdx]);
                }
                
                // Sync jawaban yang sudah ada dari backend
                setAnswers(response.data.answered_data || {});

                const endsAt = new Date(response.data.ends_at).getTime();
                const now = new Date().getTime();
                const diff = Math.floor((endsAt - now) / 1000);
                setTimeLeft(diff > 0 ? diff : 0);

                snapshotIntervalRef.current = setInterval(() => captureSnapshot(), 120000);
                
                heartbeatIntervalRef.current = setInterval(async () => {
                    // Cek status submitting lewat ref atau abaikan jika sedang submit
                    try { 
                        const res = await api.post('/exam/ping');
                        if (res.data.status === 'expired') handleAutoSubmit();
                    } catch (e) {
                        // Jika 403 tapi status di frontend sudah sukses submit, abaikan redirect
                        if (e.response?.status === 403) {
                            // Cek apakah sebenarnya kita memang sudah mau selesai
                            // Jika ya, abaikan saja error background ini
                        }
                    }
                }, 30000);

            } catch (error) {
                if (error.response?.status === 403) {
                     toast.error(error.response.data.message || "Akses ditolak. Sesi tidak ditemukan.");
                     navigate('/');
                } else {
                     toast.error("Gagal memuat soal. Silakan periksa koneksi internet Anda.");
                }
            } finally {
                setLoading(false);
            }
        };
        initExam();
        return () => { 
            if (snapshotIntervalRef.current) clearInterval(snapshotIntervalRef.current); 
            if (heartbeatIntervalRef.current) clearInterval(heartbeatIntervalRef.current);
        };
    }, [navigate, captureSnapshot]); // HAPUS handleAutoSubmit dari sini

    // Navigasi Instan Lokal
    useEffect(() => {
        if (questions.length > 0) {
            setCurrentQuestion(questions[currentIdx]);
            localStorage.setItem('last_question_idx', currentIdx);
        }
    }, [currentIdx, questions]);

    useEffect(() => {
        if (timeLeft > 0 && !loading && !submitting && !isDisqualified) {
            const interval = setInterval(() => {
                setTimeLeft(prev => {
                    const nextTime = prev - 1;
                    const thresholds = [{ time: 900, label: '15 Menit' }, { time: 300, label: '5 Menit' }, { time: 60, label: '1 Menit' }];
                    thresholds.forEach(t => {
                        if (nextTime === t.time && !notifiedThresholds.current.has(t.time)) {
                            toast.warn(`Peringatan: Waktu ujian tersisa ${t.label}!`, { position: "top-center", autoClose: 5000 });
                            notifiedThresholds.current.add(t.time);
                        }
                    });
                    if (nextTime <= 0) { clearInterval(interval); handleAutoSubmit(); return 0; }
                    return nextTime;
                });
            }, 1000);
            return () => clearInterval(interval);
        }
    }, [loading, submitting, isDisqualified, handleAutoSubmit]);

    useEffect(() => {
        const isAbsent = !isFullScreen || !isWindowFocused;
        if (isAbsent && !isDisqualified && !loading && !submitting) {
            absentTimerRef.current = setInterval(() => {
                setAbsentSeconds(prev => {
                    const next = prev + 1;
                    if (next >= 15) {
                        clearInterval(absentTimerRef.current);
                        setIsDisqualified(true);
                        toast.dismiss('absence-warning');
                        api.post('/exam/finish').catch(() => {});
                        return 15;
                    }
                    return next;
                });
            }, 1000);
        } else {
            clearInterval(absentTimerRef.current);
            setAbsentSeconds(0);
            toast.dismiss('absence-warning');
        }
        return () => { clearInterval(absentTimerRef.current); toast.dismiss('absence-warning'); };
    }, [isFullScreen, isWindowFocused, isDisqualified, loading, submitting]);

    useEffect(() => {
        const isAbsent = !isFullScreen || !isWindowFocused;
        if (isAbsent && absentSeconds === 0 && !isDisqualified && !loading && !submitting) {
            toast.error("PERINGATAN! Kembali ke mode ujian (Fullscreen) dalam 15 detik atau Anda akan didiskualifikasi!", {
                toastId: 'absence-warning',
                position: "top-center",
                autoClose: 15000,
            });
        }
    }, [isFullScreen, isWindowFocused, absentSeconds, isDisqualified, loading, submitting]);

    useEffect(() => {
        const handleVisibility = () => {
            if (document.hidden) { triggerViolation('Dilarang berpindah tab!', 'danger', 'tab_switch'); setIsWindowFocused(false); }
            else setIsWindowFocused(true);
        };
        const handleBlur = () => { triggerViolation('Fokus window hilang!', 'warning', 'window_blur'); setIsWindowFocused(false); };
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
    }, [triggerViolation]);

    useEffect(() => {
        let interval;
        if (isDisqualified && disqualifiedExitTimer > 0) {
            interval = setInterval(() => {
                setDisqualifiedExitTimer(prev => {
                    if (prev <= 1) {
                        clearInterval(interval);
                        navigate('/exam/finished');
                        return 0;
                    }
                    return prev - 1;
                });
            }, 1000);
        }
        return () => clearInterval(interval);
    }, [isDisqualified, disqualifiedExitTimer, navigate]);

    // --- Handlers ---
    const handleOptionSelect = (qId, optId) => {
        // 1. Update UI Instant (agar user merasa responsif)
        setAnswers(prev => ({ ...prev, [qId]: optId }));

        // 2. Clear pending timeout untuk soal ini jika ada
        if (saveAnswerDebounceRef.current[qId]) {
            clearTimeout(saveAnswerDebounceRef.current[qId]);
        }

        // 3. Set timeout baru (Debounce 500ms)
        saveAnswerDebounceRef.current[qId] = setTimeout(async () => {
            try {
                await api.post('/exam/submit-answer', { question_id: qId, option_id: optId });
            } catch (e) {
                console.error("Gagal menyimpan jawaban (Background)", e);
                // Silent fail agar tidak mengganggu fokus user, karena akan tersimpan di attempt berikutnya atau retry manual jika kita buat
            } finally {
                delete saveAnswerDebounceRef.current[qId];
            }
        }, 500); 
    };

    const handleSkipDownload = () => { setIsDownloadModalOpen(false); navigate('/exam/finished'); };
    const handleActualDownload = () => {
        if (downloadUrl) {
            const userName = user?.name?.replace(/\s+/g, '_') || 'Peserta';
            const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
            const fileName = `Rekaman_Ujian_${userName}_${timestamp}.webm`;
            
            const a = document.createElement('a');
            a.href = downloadUrl;
            a.download = fileName;
            a.click();
        }
        setIsDownloadModalOpen(false);
        navigate('/exam/finished');
    };

    const formatTime = (seconds) => {
        const h = Math.floor(seconds / 3600);
        const m = Math.floor((seconds % 3600) / 60);
        const s = seconds % 60;
        return `${h}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
    };

    if (loading) {
        return (
            <div className="h-screen flex flex-col items-center justify-center bg-slate-50 gap-4">
                <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1, ease: "linear" }}>
                    <Loader2 className="w-10 h-10 text-blue-600" />
                </motion.div>
                <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.5 }} className="text-slate-500 font-medium animate-pulse">
                    Menyiapkan lembar ujian...
                </motion.p>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-slate-50 flex flex-col font-sans text-slate-800 relative overflow-hidden select-none">
            <ConfirmModal 
                isOpen={isDisqualified} 
                onClose={null} 
                onConfirm={() => navigate('/exam/finished')} 
                title="Peringatan Kecurangan!" 
                message="Sistem mendeteksi aktivitas mencurang mencurigakan yang melampaui batas toleransi. Sesi ujian Anda telah dihentikan otomatis." 
                confirmText="Keluar Halaman" 
                cancelText={null} 
                type="danger" 
                footerNote={`Otomatis keluar dalam ${disqualifiedExitTimer} detik...`}
            />
            <ConfirmModal 
                isOpen={isConfirmOpen} 
                onClose={() => setIsConfirmOpen(false)} 
                onConfirm={() => {
                    setIsConfirmOpen(false); 
                    handleAutoSubmit();      
                }} 
                title="Selesaikan Ujian?" 
                message={confirmMessage} 
                confirmText="Ya, Selesai" 
                cancelText="Cek Lagi" 
                type="warning" 
            />
            <ConfirmModal isOpen={isDownloadModalOpen} onClose={handleSkipDownload} onConfirm={handleActualDownload} title="Simpan Rekaman Ujian?" message="Ujian Anda telah terkirim. Apakah Anda ingin mengunduh rekaman video pengawasan sebagai bukti?" confirmText="Unduh Rekaman" cancelText="Lewati & Selesai" type="info" />

            <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-6 sticky top-0 z-20 shadow-sm">
                <div className="flex items-center gap-4">
                    <img src="/LOGO HIMAKES.PNG" alt="Logo" className="w-8 h-8 object-contain" />
                    <div className="font-bold text-lg tracking-tight text-slate-800">Heco <span className="text-blue-600">by Himakes</span></div>
                </div>
                <div className="flex items-center gap-4">
                    {!isFullScreen && <Button variant="outline" size="sm" onClick={requestFullscreen} className="bg-red-50 text-red-600 border-red-200 hover:bg-red-100 hidden md:flex items-center gap-2 animate-pulse"><Maximize size={14} /> Masuk Fullscreen</Button>}
                    <div className={cn("px-4 py-1.5 rounded-md font-mono font-bold text-lg border bg-white", timeLeft < 300 ? "text-red-600 border-red-200 bg-red-50" : "text-slate-700 border-slate-200")}><Clock className="inline-block w-4 h-4 mr-2 mb-0.5" />{formatTime(timeLeft)}</div>
                </div>
            </header>

            <div className="flex-1 max-w-[1600px] mx-auto w-full p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 relative">
                <div className="lg:col-span-9 flex flex-col h-full">
                    <Card className="flex-1 flex flex-col min-h-[500px] border-slate-200 shadow-sm">
                        <div className="border-b border-slate-100 px-8 py-6 flex justify-between items-center bg-slate-50/50 rounded-t-xl">
                            <span className="text-sm font-semibold text-slate-500 uppercase tracking-wider">{currentQuestion?.category?.name || 'UMUM'}</span>
                            <span className="text-sm font-medium text-slate-400">Soal {currentIdx + 1} / {questions.length}</span>
                        </div>
                        <div className="p-8 flex-1 overflow-y-auto bg-white relative">
                            {fetchingQuestion && (
                                <div className="absolute inset-0 bg-white/60 backdrop-blur-[2px] z-30 flex items-center justify-center">
                                    <div className="flex flex-col items-center gap-3">
                                        <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
                                        <span className="text-xs font-bold text-slate-500 uppercase tracking-widest">Sinkronisasi Soal...</span>
                                    </div>
                                </div>
                            )}
                            {currentQuestion ? (
                                <>
                                    <div className="prose max-w-none mb-8">
                                        <h3 className="text-xl md:text-2xl font-semibold leading-relaxed text-slate-800">{currentQuestion.question_text}</h3>
                                        {currentQuestion.image_url && <ImageWithSkeleton src={currentQuestion.image_url} alt="Soal" className="mt-4 border border-slate-200 h-[300px]" />}
                                    </div>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-5xl">
                                        {currentQuestion.options.map((opt, idx) => {
                                            const isSelected = answers[currentQuestion.id] === opt.id;
                                            return (
                                                <div key={opt.id} onClick={() => handleOptionSelect(currentQuestion.id, opt.id)} className={cn("group relative flex flex-col gap-3 p-4 rounded-xl border cursor-pointer transition-all duration-200", isSelected ? "border-blue-600 bg-blue-50" : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50")}>
                                                    <div className="flex items-center gap-4">
                                                        <div className={cn("w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 transition-colors text-sm font-bold", isSelected ? "border-blue-600 bg-blue-600 text-white" : "border-slate-300 text-slate-400 group-hover:border-slate-400")}>{String.fromCharCode(65 + idx)}</div>
                                                        <span className={cn("text-base", isSelected ? "font-medium text-blue-900" : "text-slate-700")}>{opt.option_text}</span>
                                                    </div>
                                                    {opt.image_url && <ImageWithSkeleton src={opt.image_url} alt={`Opsi ${String.fromCharCode(65 + idx)}`} className="w-full h-40 p-2" />}
                                                </div>
                                            )
                                        })}
                                    </div>
                                </>
                            ) : <div className="text-center text-slate-400 mt-20">Tidak ada soal.</div>}
                        </div>
                        <div className="p-6 border-t border-slate-100 bg-slate-50 rounded-b-xl grid grid-cols-3 items-center">
                            <div className="flex justify-start"><Button className="bg-white border border-slate-300 text-slate-700 hover:bg-slate-50 min-w-[120px]" onClick={() => setCurrentIdx(p => Math.max(0, p - 1))} disabled={currentIdx === 0 || fetchingQuestion}>Sebelumnya</Button></div>
                            <div className="flex justify-center">
                                <Button onClick={handleToggleFlag} disabled={fetchingQuestion} className={cn("font-bold transition-all border min-w-[140px] rounded-lg shadow-sm flex items-center justify-center gap-2", flagged[currentQuestion?.id] ? "bg-amber-400 hover:bg-amber-500 text-white border-amber-400" : "bg-white border-slate-300 text-slate-600 hover:bg-slate-50")}>
                                    <Flag className={cn("w-4 h-4", flagged[currentQuestion?.id] ? "fill-current" : "")} />{flagged[currentQuestion?.id] ? "Hapus Ragu" : "Ragu-Ragu"}
                                </Button>
                            </div>
                            <div className="flex justify-end">{currentIdx === questions.length - 1 ? <Button className="bg-blue-600 hover:bg-blue-700 text-white px-8 font-bold shadow-lg shadow-blue-600/20 min-w-[120px]" onClick={handleManualSubmit} disabled={fetchingQuestion}>Selesai Ujian</Button> : <Button className="bg-slate-800 hover:bg-slate-900 text-white min-w-[120px]" onClick={() => setCurrentIdx(p => Math.min(questions.length - 1, p + 1))} disabled={fetchingQuestion}>Selanjutnya</Button>}</div>
                        </div>
                    </Card>
                </div>
                <div className="lg:col-span-3 flex flex-col gap-6">
                    <Card className="overflow-hidden border-slate-200 shadow-sm">
                        <div className="bg-slate-800 aspect-video relative flex items-center justify-center">
                            <Webcam audio={true} ref={webcamRef} mirrored={true} onUserMedia={handleUserMedia} className="w-full h-full object-cover opacity-90" screenshotFormat="image/jpeg" videoConstraints={{ width: 640, height: 480, facingMode: "user" }} />
                            <div className="absolute top-2 left-2 flex items-center gap-1 bg-red-600/90 text-white text-[10px] px-2 py-0.5 rounded-md uppercase font-bold tracking-wider animate-pulse"><div className="w-1.5 h-1.5 bg-white rounded-full" /> LIVE + AUDIO</div>
                        </div>
                        <div className="p-3 bg-white border-t border-slate-100 flex flex-col items-center gap-0.5">
                            <span className="text-sm font-bold text-slate-700 truncate w-full text-center">{user?.name || 'Peserta'}</span>
                            <div className="flex items-center gap-1.5">
                                <div className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse"></div>
                                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Peserta Aktif</span>
                            </div>
                        </div>
                    </Card>
                    <Card className="flex-1 flex flex-col border-slate-200 shadow-sm">
                        <div className="p-4 border-b border-slate-100 font-bold text-slate-700">Navigasi Soal</div>
                        <div className="p-4 grid grid-cols-5 gap-3 content-start overflow-y-auto max-h-[400px] bg-white">
                            {questions.map((q, idx) => {
                                const isAnswered = answers[q.id] !== undefined;
                                const isFlagged = flagged[q.id];
                                const isCurrent = currentIdx === idx;
                                return (
                                    <button key={q.id} onClick={() => setCurrentIdx(idx)} className={cn("aspect-square rounded-lg text-base font-bold transition-all border relative flex items-center justify-center", isCurrent && "z-10 ring-2 ring-offset-2", isFlagged ? cn("bg-amber-400 text-white border-amber-400 shadow-sm", isCurrent && "ring-amber-400") : isAnswered ? cn("bg-blue-600 text-white border-blue-600 shadow-sm", isCurrent && "ring-blue-600") : isCurrent ? "bg-slate-700 text-white border-slate-700 shadow-sm ring-slate-700" : "bg-white text-slate-400 border-slate-200 hover:bg-slate-50 hover:border-slate-300")}>{idx + 1}</button>
                                )
                            })}
                        </div>
                        <div className="mt-auto p-4 border-t border-slate-100 bg-slate-50 text-xs text-slate-500 space-y-2">
                            <div className="flex items-center gap-2"><div className="w-3 h-3 bg-slate-700 rounded-sm"></div> Posisi Sekarang</div>
                            <div className="flex items-center gap-2"><div className="w-3 h-3 bg-blue-600 rounded-sm"></div> Sudah Dijawab</div>
                            <div className="flex items-center gap-2"><div className="w-3 h-3 bg-amber-400 rounded-sm"></div> Ragu-Ragu</div>
                            <div className="flex items-center gap-2"><div className="w-3 h-3 bg-white border border-slate-200 rounded-sm"></div> Belum Dijawab</div>
                        </div>
                    </Card>
                </div>
            </div>
        </div>
    );
};

export default ExamMain;