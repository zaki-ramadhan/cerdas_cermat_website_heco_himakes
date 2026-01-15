import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router';
import Webcam from 'react-webcam';
import { toast } from 'react-toastify'; 
import api from '../api/axios';
import { cn } from '../utils/utils';
import { Button, Card } from '../components/ui';
import ConfirmModal from '../components/ConfirmModal'; 
import { Clock, AlertTriangle, Maximize } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const ExamMain = () => {
    const [questions, setQuestions] = useState([]);
    const [currentIdx, setCurrentIdx] = useState(0);
    const [answers, setAnswers] = useState({});
    const [timeLeft, setTimeLeft] = useState(3600);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [isFullScreen, setIsFullScreen] = useState(true);
    const [violation, setViolation] = useState(null); 
    const [isConfirmOpen, setIsConfirmOpen] = useState(false);
    const [isDownloadModalOpen, setIsDownloadModalOpen] = useState(false);
    const [downloadUrl, setDownloadUrl] = useState(null);

    // --- Recording Refs ---
    const webcamRef = useRef(null);
    const mediaRecorderRef = useRef(null);
    const chunksRef = useRef([]);

    const navigate = useNavigate();
    const timerRef = useRef(null);

    // --- Data Fetching ---
    useEffect(() => {
        const initExam = async () => {
            try {
                const response = await api.get('/exam/questions');
                setQuestions(response.data);
                
                const attempt = JSON.parse(localStorage.getItem('exam_attempt'));
                if (attempt) {
                    const endsAt = new Date(attempt.ends_at).getTime();
                    const now = new Date().getTime();
                    const diff = Math.floor((endsAt - now) / 1000);
                    setTimeLeft(diff > 0 ? diff : 0);
                }
            } catch (error) {
                console.error("Failed init", error);
                if (error.response?.status === 403) {
                     toast.error(error.response.data.message || "Akses ditolak");
                     navigate('/');
                } else {
                     toast.error("Gagal memuat soal. Silakan refresh halaman.");
                }
            } finally {
                setLoading(false);
            }
        };
        initExam();
    }, []);

    // --- Timer Logic ---
    useEffect(() => {
        timerRef.current = setInterval(() => {
            setTimeLeft(prev => {
                if (prev <= 1) {
                    clearInterval(timerRef.current);
                    handleAutoSubmit();
                    return 0;
                }
                return prev - 1;
            });
        }, 1000);
        return () => clearInterval(timerRef.current);
    }, []);

    // --- Recording Logic ---
    const handleUserMedia = useCallback(() => {
        if (webcamRef.current && webcamRef.current.video && webcamRef.current.video.srcObject) {
            const stream = webcamRef.current.video.srcObject;
            try {
                mediaRecorderRef.current = new MediaRecorder(stream, { mimeType: "video/webm" });
                mediaRecorderRef.current.addEventListener("dataavailable", (event) => {
                    if (event.data.size > 0) {
                        chunksRef.current.push(event.data);
                    }
                });
                mediaRecorderRef.current.start();
                // console.log("Recording started...");
            } catch (e) {
                console.error("Recording failed to start", e);
            }
        }
    }, []);

    const stopRecordingAndPrepareDownload = () => {
        if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
            mediaRecorderRef.current.stop();
            mediaRecorderRef.current.onstop = () => {
                const blob = new Blob(chunksRef.current, { type: "video/webm" });
                const url = URL.createObjectURL(blob);
                setDownloadUrl(url);
                setIsDownloadModalOpen(true); // Open the download confirmation modal
            };
        }
    };

    const handleActualDownload = () => {
        if (downloadUrl) {
            const a = document.createElement("a");
            document.body.appendChild(a);
            a.style = "display: none";
            a.href = downloadUrl;
            const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
            a.download = `exam-recording-${timestamp}.webm`;
            a.click();
            URL.revokeObjectURL(downloadUrl);
            setDownloadUrl(null);
            toast.success("Rekaman berhasil disimpan.");
            navigate('/exam/finished');
        }
    };

    const handleSkipDownload = () => {
        if (downloadUrl) {
            URL.revokeObjectURL(downloadUrl);
            setDownloadUrl(null);
        }
        navigate('/exam/finished');
    };

    // --- Proctoring Logic ---
    const triggerViolation = (msg, type = 'danger', eventType) => {
        setViolation({ message: msg, level: type });
        logEvent(eventType, type === 'danger' ? 'high' : 'medium', { message: msg });
        setTimeout(() => setViolation(null), 5000);
    };

    const logEvent = async (type, severity, details) => {
        try {
            await api.post('/exam/log-event', { event_type: type, severity, details });
        } catch (e) { /* silent fail */ }
    };

    useEffect(() => {
        const handleVisibility = () => {
            if (document.hidden) triggerViolation('Dilarang berpindah tab!', 'danger', 'tab_switch');
        };
        const handleBlur = () => {
            triggerViolation('Fokus window hilang!', 'warning', 'window_blur');
        };
        const handleFullscreen = () => {
            const isFull = !!document.fullscreenElement;
            setIsFullScreen(isFull);
            if (!isFull) triggerViolation('Mode Fullscreen wajib aktif!', 'danger', 'fullscreen_exit');
        };

        const preventCopyPaste = (e) => { e.preventDefault(); };

        document.addEventListener('visibilitychange', handleVisibility);
        window.addEventListener('blur', handleBlur);
        document.addEventListener('fullscreenchange', handleFullscreen);
        
        document.addEventListener('contextmenu', preventCopyPaste);
        document.addEventListener('copy', preventCopyPaste);
        document.addEventListener('cut', preventCopyPaste);
        document.addEventListener('paste', preventCopyPaste);
        document.addEventListener('selectstart', preventCopyPaste);

        return () => {
            document.removeEventListener('visibilitychange', handleVisibility);
            window.removeEventListener('blur', handleBlur);
            document.removeEventListener('fullscreenchange', handleFullscreen);
            document.removeEventListener('contextmenu', preventCopyPaste);
            document.removeEventListener('copy', preventCopyPaste);
            document.removeEventListener('cut', preventCopyPaste);
            document.removeEventListener('paste', preventCopyPaste);
            document.removeEventListener('selectstart', preventCopyPaste);
            
            // Safety stop if unmounted
            if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
                mediaRecorderRef.current.stop();
            }
        };
    }, []);

    // --- Handlers ---
    const handleOptionSelect = async (qId, optId) => {
        setAnswers(prev => ({ ...prev, [qId]: optId }));
        try {
            await api.post('/exam/submit-answer', { question_id: qId, option_id: optId });
        } catch (e) { console.error("Save failed", e); }
    };

    const handleAutoSubmit = async () => {
        if(submitting) return;
        setSubmitting(true);
        
        // Stop and prepare (will open modal on stop)
        stopRecordingAndPrepareDownload();

        try { 
            await api.post('/exam/finish'); 
            // Don't navigate here! Wait for download modal choice
        } catch (e) { 
            toast.error("Gagal mengakhiri ujian."); 
            setSubmitting(false); 
        }
    };

    const handleManualSubmit = () => {
        setIsConfirmOpen(true);
    };

    const formatTime = (seconds) => {
        const h = Math.floor(seconds / 3600);
        const m = Math.floor((seconds % 3600) / 60);
        const s = seconds % 60;
        return `${h}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
    };

    const requestFullscreen = () => {
        document.documentElement.requestFullscreen().catch(e => console.error(e));
    };

    if (loading) return <div className="h-screen flex items-center justify-center bg-zinc-50"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-zinc-900"></div></div>;

    const currentQ = questions[currentIdx];

    return (
        <div className="min-h-screen bg-slate-50 flex flex-col font-sans text-slate-900 relative overflow-hidden select-none">
            {/* --- Custom Modal --- */}
            <ConfirmModal 
                isOpen={isConfirmOpen}
                onClose={() => setIsConfirmOpen(false)}
                onConfirm={handleAutoSubmit}
                title="Selesaikan Ujian?"
                message="Pastikan Anda telah memeriksa semua jawaban. Setelah dikumpulkan, Anda tidak dapat mengubah jawaban kembali."
                confirmText="Ya, Selesai"
                cancelText="Cek Lagi"
                type="warning"
            />

            <ConfirmModal 
                isOpen={isDownloadModalOpen}
                onClose={handleSkipDownload}
                onConfirm={handleActualDownload}
                title="Simpan Rekaman Ujian?"
                message="Ujian Anda telah terkirim. Apakah Anda ingin mengunduh rekaman video pengawasan sebagai bukti? (Ukuran file mungkin cukup besar)."
                confirmText="Unduh Rekaman"
                cancelText="Lewati & Selesai"
                type="info"
            />

            {/* --- Violation Toast --- */}
            <AnimatePresence>
                {violation && (
                    <motion.div 
                        initial={{ y: -100, opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        exit={{ y: -100, opacity: 0 }}
                        className={cn(
                            "fixed top-4 left-1/2 -translate-x-1/2 z-50 px-6 py-3 rounded-full shadow-lg font-medium flex items-center gap-2",
                            violation.level === 'danger' ? "bg-red-600 text-white" : "bg-amber-500 text-white"
                        )}
                    >
                        <AlertTriangle size={18} />
                        {violation.message}
                    </motion.div>
                )}
            </AnimatePresence>

            {/* --- Header --- */}
            <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-6 sticky top-0 z-20 shadow-sm">
                <div className="flex items-center gap-4">
                    <img src="/LOGO HIMAKES.PNG" alt="Logo" className="w-8 h-8 object-contain" />
                    <div className="font-bold text-lg tracking-tight text-slate-800">Cerdas Cermat <span className="text-blue-600">HeCo</span></div>
                    {!isFullScreen && (
                        <button onClick={requestFullscreen} className="bg-red-50 text-red-600 px-3 py-1 rounded-full text-xs font-bold animate-pulse flex items-center gap-1 border border-red-100">
                            <Maximize size={12} /> MODE LAYAR PENUH MATI
                        </button>
                    )}
                </div>
                <div className="flex items-center gap-4">
                    <div className={cn("px-4 py-1.5 rounded-md font-mono font-bold text-lg border bg-white", 
                        timeLeft < 300 ? "text-red-600 border-red-200 bg-red-50" : "text-slate-700 border-slate-200"
                    )}>
                        <Clock className="inline-block w-4 h-4 mr-2 mb-0.5" />
                        {formatTime(timeLeft)}
                    </div>
                    <Button 
                        onClick={handleManualSubmit}
                        className="bg-slate-900 hover:bg-slate-800 text-white font-semibold"
                    >
                        Selesai Ujian
                    </Button>
                </div>
            </header>

            {/* --- Main Layout --- */}
            <div className="flex-1 max-w-[1600px] mx-auto w-full p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
                
                {/* Left: Question Area */}
                <div className="lg:col-span-9 flex flex-col h-full">
                    <Card className="flex-1 flex flex-col min-h-[500px] border-slate-200 shadow-sm">
                        <div className="border-b border-slate-100 px-8 py-6 flex justify-between items-center bg-slate-50/50 rounded-t-xl">
                            <span className="text-sm font-semibold text-slate-500 uppercase tracking-wider">
                                {currentQ?.category?.name || 'UMUM'}
                            </span>
                            <span className="text-sm font-medium text-slate-400">
                                Soal {currentIdx + 1} / {questions.length}
                            </span>
                        </div>
                        
                        <div className="p-8 flex-1 overflow-y-auto bg-white">
                            {currentQ ? (
                                <>
                                    <div className="prose max-w-none mb-8">
                                        <h3 className="text-xl md:text-2xl font-semibold leading-relaxed text-slate-800">
                                            {currentQ.question_text}
                                        </h3>
                                        {currentQ.image_url && (
                                            <img src={currentQ.image_url} alt="Soal" className="mt-4 rounded-lg border border-slate-200 max-h-[300px] object-contain" />
                                        )}
                                    </div>

                                    <div className="space-y-3 max-w-3xl">
                                        {currentQ.options.map((opt, idx) => {
                                            const isSelected = answers[currentQ.id] === opt.id;
                                            return (
                                                <div 
                                                    key={opt.id}
                                                    onClick={() => handleOptionSelect(currentQ.id, opt.id)}
                                                    className={cn(
                                                        "group relative flex items-center gap-4 p-4 rounded-xl border cursor-pointer transition-all duration-200",
                                                        isSelected 
                                                            ? "border-blue-600 bg-blue-50" 
                                                            : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50"
                                                    )}
                                                >
                                                    <div className={cn(
                                                        "w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 transition-colors text-sm font-bold",
                                                        isSelected ? "border-blue-600 bg-blue-600 text-white" : "border-slate-300 text-slate-400 group-hover:border-slate-400"
                                                    )}>
                                                        {String.fromCharCode(65 + idx)}
                                                    </div>
                                                    <span className={cn("text-base", isSelected ? "font-medium text-blue-900" : "text-slate-700")}>
                                                        {opt.option_text}
                                                    </span>
                                                </div>
                                            )
                                        })}
                                    </div>
                                </>
                            ) : (
                                <div className="text-center text-slate-400 mt-20">Tidak ada soal.</div>
                            )}
                        </div>

                        <div className="p-6 border-t border-slate-100 bg-slate-50 rounded-b-xl flex justify-between">
                            <Button 
                                className="bg-white border border-slate-300 text-slate-700 hover:bg-slate-50"
                                onClick={() => setCurrentIdx(p => Math.max(0, p - 1))}
                                disabled={currentIdx === 0}
                            >
                                Sebelumnya
                            </Button>
                            <Button 
                                className="bg-blue-600 hover:bg-blue-700 text-white"
                                onClick={() => setCurrentIdx(p => Math.min(questions.length - 1, p + 1))}
                                disabled={currentIdx === questions.length - 1}
                            >
                                Selanjutnya
                            </Button>
                        </div>
                    </Card>
                </div>

                {/* Right: Sidebar & Camera */}
                <div className="lg:col-span-3 flex flex-col gap-6">
                    {/* Camera Feed */}
                    <Card className="overflow-hidden border-slate-200 shadow-sm">
                        <div className="bg-slate-900 aspect-video relative flex items-center justify-center">
                            <Webcam 
                                audio={false} 
                                ref={webcamRef}
                                onUserMedia={handleUserMedia}
                                className="w-full h-full object-cover opacity-90"
                                screenshotFormat="image/jpeg"
                            />
                            <div className="absolute top-2 left-2 flex items-center gap-1 bg-red-600/90 text-white text-[10px] px-2 py-0.5 rounded-md uppercase font-bold tracking-wider animate-pulse">
                                <div className="w-1.5 h-1.5 bg-white rounded-full" /> LIVE
                            </div>
                        </div>
                        <div className="p-3 bg-white text-xs text-center text-slate-500 font-medium border-t border-slate-100">
                            Kamera Pengawas
                        </div>
                    </Card>

                    {/* Navigation Grid */}
                    <Card className="flex-1 flex flex-col border-slate-200 shadow-sm">
                        <div className="p-4 border-b border-slate-100 font-bold text-slate-700">Navigasi Soal</div>
                        <div className="p-4 grid grid-cols-5 gap-2 content-start overflow-y-auto max-h-[400px] bg-white">
                            {questions.map((q, idx) => {
                                const isAnswered = answers[q.id] !== undefined;
                                const isCurrent = currentIdx === idx;
                                return (
                                    <button
                                        key={q.id}
                                        onClick={() => setCurrentIdx(idx)}
                                        className={cn(
                                            "aspect-square rounded-lg text-sm font-medium transition-all border",
                                            isCurrent 
                                                ? "bg-slate-800 text-white border-slate-800" 
                                                : isAnswered 
                                                    ? "bg-blue-100 text-blue-700 border-blue-200" 
                                                    : "bg-white text-slate-500 border-slate-200 hover:bg-slate-50 hover:border-slate-300"
                                        )}
                                    >
                                        {idx + 1}
                                    </button>
                                )
                            })}
                        </div>
                        <div className="mt-auto p-4 border-t border-slate-100 bg-slate-50 text-xs text-slate-500 space-y-2">
                            <div className="flex items-center gap-2"><div className="w-3 h-3 bg-slate-800 rounded-sm"></div> Posisi Sekarang</div>
                            <div className="flex items-center gap-2"><div className="w-3 h-3 bg-blue-100 border border-blue-200 rounded-sm"></div> Sudah Dijawab</div>
                            <div className="flex items-center gap-2"><div className="w-3 h-3 bg-white border border-slate-200 rounded-sm"></div> Belum Dijawab</div>
                        </div>
                    </Card>
                </div>

            </div>
        </div>
    );
};

export default ExamMain;
