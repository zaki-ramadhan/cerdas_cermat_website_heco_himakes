/* eslint-disable no-unused-vars */
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router';
import { 
    Clock, Inbox, Loader2, Check, Maximize, Flag, WifiOff, CloudOff
} from 'lucide-react';
import { toast } from 'react-toastify';
import Webcam from 'react-webcam';
import 'katex/dist/katex.min.css';

import api from '@/api/axios';
import { useAuth } from '@/context/AuthContext';
import { cn, renderMath, sanitizeHtml } from '@/utils/utils';
import { Card, Button } from '@/components/ui';
import { useExamTimer } from '@/hooks/useExamTimer';
import { useProctoring } from '@/hooks/useProctoring';
import { useMediaRecorder } from '@/hooks/useMediaRecorder';
import ConfirmModal from '@/components/ConfirmModal';
import ViolationModal from '@/components/ViolationModal';

// KOMPONEN TERISOLASI UNTUK SOAL (Mencegah Re-render Timer merusak MathJax)
const QuestionRenderer = React.memo(({ htmlContent }) => {
    const containerRef = useRef(null);

    useEffect(() => {
        if (containerRef.current) {
            renderMath(containerRef.current);
        }
    }, [htmlContent]);

    return (
        <div 
            ref={containerRef}
            className="text-xl md:text-2xl font-semibold leading-relaxed text-zinc-800 [&_ul]:list-disc [&_ol]:list-decimal [&_li]:ml-4"
            dangerouslySetInnerHTML={{ __html: sanitizeHtml(htmlContent) }}
        />
    );
}, (prev, next) => prev.htmlContent === next.htmlContent);

// KOMPONEN TERISOLASI UNTUK OPSI JAWABAN
const OptionRenderer = React.memo(({ htmlContent, isSelected }) => {
    const containerRef = useRef(null);

    useEffect(() => {
        if (containerRef.current) {
            renderMath(containerRef.current);
        }
    }, [htmlContent]);

    return (
        <div 
            ref={containerRef}
            className={cn("text-base [&_p]:m-0 [&_ul]:list-disc [&_ol]:list-decimal [&_li]:ml-4", isSelected ? "font-medium text-blue-900" : "text-zinc-700")}
            dangerouslySetInnerHTML={{ __html: sanitizeHtml(htmlContent) }}
        />
    );
});

const ExamMain = () => {
    const { user } = useAuth();
    const navigate = useNavigate();

    // States
    const [questions, setQuestions] = useState([]); 
    const [currentIdx, setCurrentIdx] = useState(0);
    const [currentQuestion, setCurrentQuestion] = useState(null); 
    const [answers, setAnswers] = useState({});
    const [flagged, setFlagged] = useState({});
    const [initialTime, setInitialTime] = useState(3600);
    const [loading, setLoading] = useState(true);
    const [isOffline, setIsOffline] = useState(!navigator.onLine);
    const [syncStatus, setSyncStatus] = useState('synced');
    const [fetchingQuestion, setFetchingQuestion] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [isSavingAnswer, setIsSavingAnswer] = useState(false); // State baru untuk Answer Lock
    const [isDisqualified, setIsDisqualified] = useState(false);
    const [isExamComplete, setIsExamComplete] = useState(false);
    const [disqualifiedExitTimer, setDisqualifiedExitTimer] = useState(15);
    const [isConfirmOpen, setIsConfirmOpen] = useState(false);
    const [confirmMessage, setConfirmMessage] = useState("");
    const [isDownloadModalOpen, setIsDownloadModalOpen] = useState(false);
    const [initialViolationCount, setInitialViolationCount] = useState(0);
    
    // Violation Modal States
    const [isViolationModalOpen, setIsViolationModalOpen] = useState(false);
    const [violationMessage, setViolationMessage] = useState("");
    const [violationCountDisplay, setViolationCountDisplay] = useState(0);
    const [recordedBlob, setRecordedBlob] = useState(null); // Store blob to prevent double stop

    // Refs
    const channelRef = useRef(null);
    const toastIdRef = useRef(null);
    const heartbeatIntervalRef = useRef(null);
    const snapshotIntervalRef = useRef(null);
    const pendingRequests = useRef({}); // Store abort controllers for each question

    // Prevent closing tab during critical operations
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

    // MULTI-TAB PROTECTION
    useEffect(() => {
        const channelName = `exam_session_${user?.id}`;
        channelRef.current = new BroadcastChannel(channelName);

        // Kirim sinyal bahwa tab ini baru dibuka
        channelRef.current.postMessage({ type: 'NEW_TAB_OPENED', timestamp: Date.now() });

        channelRef.current.onmessage = (event) => {
            if (event.data.type === 'NEW_TAB_OPENED') {
                // Jika ada tab baru dibuka, beritahu tab tersebut bahwa tab ini sudah ada
                channelRef.current.postMessage({ type: 'EXISTING_TAB_SIGNAL', timestamp: Date.now() });
            } else if (event.data.type === 'EXISTING_TAB_SIGNAL' || event.data.type === 'FORCE_CLOSE') {
                // Jika menerima sinyal bahwa sudah ada tab lain yang aktif, atau paksa tutup
                toast.error("Ujian hanya boleh dibuka di satu tab browser!", {
                    position: "top-center",
                    autoClose: false,
                    closeOnClick: false,
                    draggable: false
                });
                // Alihkan ke beranda untuk mematikan tab ini
                setTimeout(() => {
                    navigate('/');
                }, 2000);
            }
        };

        return () => {
            if (channelRef.current) {
                channelRef.current.close();
            }
        };
    }, [user, navigate]);

    // CUSTOM HOOKS
    const { 
        webcamRef, 
        startRecording, 
        stopRecording, 
        captureSnapshot, 
        uploadEvidence, 
        downloadRecording 
    } = useMediaRecorder(user);

    useEffect(() => {
        return () => {
            if (toastIdRef.current) toast.dismiss(toastIdRef.current);
        };
    }, []);

    // Handlers
    const handleDisqualified = useCallback(async () => {
        if (isDisqualified || submitting || isExamComplete) return;
        
        setIsDisqualified(true);
        setIsExamComplete(true);
        setIsViolationModalOpen(false); 

        if (!toastIdRef.current) {
            toastIdRef.current = toast.loading("DISKUALIFIKASI! Mengamankan bukti rekaman...", { autoClose: false });
        }

        const finalize = async () => {
            try { 
                await api.post('/exam/finish', { status: 'cheated' }); 
                localStorage.removeItem('exam_attempt'); // Release session lock
                if (toastIdRef.current) {
                    toast.update(toastIdRef.current, { render: "Sesi ujian telah dihentikan secara paksa.", type: "error", isLoading: false, autoClose: 3000 });
                }
            } catch (e) { 
                localStorage.removeItem('exam_attempt');
            }
        };

        const blob = await stopRecording();
        await uploadEvidence(blob);
        await finalize();

    }, [isDisqualified, submitting, isExamComplete, stopRecording, uploadEvidence]);

    const handleViolation = useCallback((msg, count) => {
        setIsConfirmOpen(false);
        setIsDownloadModalOpen(false);
        setTimeout(() => {
            setViolationMessage(msg);
            setViolationCountDisplay(count);
            setIsViolationModalOpen(true);
        }, 100);
    }, []);

    const handleAutoSubmit = useCallback(async () => {
        if(submitting || isExamComplete) return;
        setSubmitting(true);
        
        // Beri feedback visual loading agar user tidak bingung
        const toastId = toast.loading("Sedang memproses hasil ujian...");
        
        if (snapshotIntervalRef.current) clearInterval(snapshotIntervalRef.current);
        if (heartbeatIntervalRef.current) clearInterval(heartbeatIntervalRef.current);
        snapshotIntervalRef.current = null;
        heartbeatIntervalRef.current = null;

        if (document.fullscreenElement) document.exitFullscreen().catch(() => {});

        try {
            await api.post('/exam/finish');
            
            toast.update(toastId, { 
                render: "Ujian berhasil diselesaikan!", 
                type: "success", 
                isLoading: false, 
                autoClose: 2000 
            });

            setIsExamComplete(true);
            localStorage.removeItem('exam_attempt'); // Release session lock
            
            const blob = await stopRecording(); // Stop recording safely
            setRecordedBlob(blob); // Save for download
            setIsDownloadModalOpen(true); // Offer download

        } catch (e) {
            if (e.response?.status !== 403) {
                toast.update(toastId, { 
                    render: "Gagal mengakhiri ujian. Silakan coba lagi.", 
                    type: "error", 
                    isLoading: false, 
                    autoClose: 3000 
                });
            } else {
                toast.dismiss(toastId);
            }
            setSubmitting(false);
            localStorage.removeItem('exam_attempt'); // Release session lock even on error
            navigate('/exam/finished');
        } 
    }, [submitting, isExamComplete, navigate, stopRecording]);

    const isAdministrativeRole = user?.role === 'admin' || user?.role === 'super_admin';
    const adminProctoringEnabled = localStorage.getItem('admin_proctoring_enabled') === 'true';
    const shouldEnableProctoring = !isAdministrativeRole || (isAdministrativeRole && adminProctoringEnabled);

    // Hooks Usage
    const { isFullScreen, requestFullscreen, logEventWithMedia, violationCount, absentSeconds, syncAbsentSeconds } = useProctoring(
        !loading && !submitting && !isDisqualified && !isExamComplete && shouldEnableProctoring,
        handleDisqualified,
        handleViolation,
        initialViolationCount,
        captureSnapshot
    );

    const { timeLeft, formatTime } = useExamTimer(
        initialTime,
        !loading && !submitting && !isDisqualified && !isExamComplete,
        handleAutoSubmit
    );

    // Data Initialization
    useEffect(() => {
        let isMounted = true;
        
        const initExam = async () => {
            try {
                const response = await api.get('/exam/questions');
                if (!isMounted) return;

                const loadedQuestions = response.data.questions;
                setQuestions(loadedQuestions);
                
                if (loadedQuestions.length > 0) {
                    const hasAnswers = Object.keys(response.data.answered_data || {}).length > 0;
                    if (!hasAnswers) {
                        toast.success("Lembar ujian berhasil dimuat.");
                    }
                }
                
                setAnswers(response.data.answered_data || {});
                setInitialViolationCount(response.data.violation_count || 0);
                
                // Sinkronisasi timer absen jika sedang melanggar saat refresh
                if (response.data.absent_seconds > 0) {
                    syncAbsentSeconds(response.data.absent_seconds);
                }

                const endsAt = new Date(response.data.ends_at).getTime();
                const diff = Math.floor((endsAt - Date.now()) / 1000);
                setInitialTime(diff > 0 ? diff : 0);

                // 1. SETUP HEARTBEAT (10s) - Updated for security
                if (heartbeatIntervalRef.current) clearInterval(heartbeatIntervalRef.current);
                heartbeatIntervalRef.current = setInterval(async () => {
                    try { 
                        // Cek status violation saat ini (jika modal terbuka atau timer jalan)
                        const isViolating = isViolationModalOpen || absentSeconds > 0;
                        const res = await api.post('/exam/ping', { is_violating: isViolating });
                        
                        if (res.data.status === 'expired') handleAutoSubmit();
                        
                        // SINKRONISASI DARI SERVER (Poin 1: Integritas)
                        if (res.data.absent_seconds !== undefined) {
                            syncAbsentSeconds(res.data.absent_seconds);
                        }
                    } catch (e) { 
                        if (e.response?.status === 403 && e.response.data.status === 'disqualified') {
                            handleDisqualified();
                        }
                        // Stop heartbeat on Unauthorized (401), Forbidden (403), or Not Found/No Session (404)
                        if ([401, 403, 404].includes(e.response?.status)) {
                            clearInterval(heartbeatIntervalRef.current);
                        }
                    }
                }, 10000);

                // 2. SETUP SNAPSHOT (2m)


            } catch (error) {
                if (!isMounted) return;
                if (error.response?.status === 403) {
                     toast.error(error.response.data.message || "Akses ditolak.");
                     navigate('/');
                } else {
                     toast.error("Gagal memuat soal.");
                }
            } finally {
                if (isMounted) setLoading(false);
            }
        };

        initExam();

        return () => { 
            isMounted = false;
            if (heartbeatIntervalRef.current) clearInterval(heartbeatIntervalRef.current); 
            if (snapshotIntervalRef.current) clearInterval(snapshotIntervalRef.current);
            stopRecording(); // Ensure cleanup
        };
    }, []);

    useEffect(() => {
        if (questions.length > 0) {
            setCurrentQuestion(questions[currentIdx]);
            localStorage.setItem('last_question_idx', currentIdx);
        }
    }, [currentIdx, questions]);

    useEffect(() => {
        const handleKeyDown = (e) => {
            if (loading || submitting || isDisqualified || isConfirmOpen || isViolationModalOpen || isDownloadModalOpen) return;
            const key = e.key.toLowerCase();

            if (key === 'arrowright' || key === 'enter') {
                e.preventDefault();
                if (currentIdx < questions.length - 1) {
                    setCurrentIdx(prev => prev + 1);
                } else if (key === 'enter') {
                    handleManualSubmit();
                }
            } else if (key === 'arrowleft') {
                e.preventDefault();
                if (currentIdx > 0) {
                    setCurrentIdx(prev => prev - 1);
                }
            } else if (key === ' ') {
                e.preventDefault();
                handleToggleFlag();
            } else if (['a', 'b', 'c', 'd'].includes(key) && currentQuestion?.options) {
                const mapKeyToIdx = { 'a': 0, 'b': 1, 'c': 2, 'd': 3 };
                const optIdx = mapKeyToIdx[key];
                if (currentQuestion.options[optIdx]) handleOptionSelect(currentQuestion.id, currentQuestion.options[optIdx].id);
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [currentIdx, questions, currentQuestion, loading, submitting, isDisqualified, isConfirmOpen, isViolationModalOpen, isDownloadModalOpen, answers, flagged]);

    useEffect(() => {
        let interval;
        if (isDisqualified && disqualifiedExitTimer > 0) {
            interval = setInterval(() => {
                setDisqualifiedExitTimer(prev => {
                    if (prev <= 1) { navigate('/exam/finished'); return 0; }
                    return prev - 1;
                });
            }, 1000);
        }
        return () => clearInterval(interval);
    }, [isDisqualified, disqualifiedExitTimer, navigate]);

    useEffect(() => {
        const handleOnline = () => setIsOffline(false);
        const handleOffline = () => setIsOffline(true);
        window.addEventListener('online', handleOnline);
        window.addEventListener('offline', handleOffline);
        return () => {
            window.removeEventListener('online', handleOnline);
            window.removeEventListener('offline', handleOffline);
        };
    }, []);

    const handleOptionSelect = async (questionId, optionId) => {
        // 1. Optimistic UI: Update tampilan INSTAN
        setAnswers(prev => ({ ...prev, [questionId]: optionId }));
        setSyncStatus('saving');
        setIsSavingAnswer(true);

        // 2. Batalkan request sebelumnya untuk soal yang sama (jika ada)
        if (pendingRequests.current[questionId]) {
            pendingRequests.current[questionId].abort();
        }

        // 3. Buat controller baru untuk request ini
        const controller = new AbortController();
        pendingRequests.current[questionId] = controller;

        try {
            await api.post('/exam/submit-answer', 
                { question_id: questionId, option_id: optionId },
                { signal: controller.signal }
            );
            
            // Jika request ini sukses dan tidak dibatalkan oleh request baru, update status
            if (pendingRequests.current[questionId] === controller) {
                setSyncStatus('synced');
                delete pendingRequests.current[questionId];
            }
        } catch (err) {
            // Abaikan error jika disebabkan oleh pembatalan manual (user ganti jawaban lagi)
            if (err.name === 'CanceledError' || err.code === 'ERR_CANCELED') {
                return; 
            }
            setSyncStatus('error');
            console.error("Gagal simpan jawaban", err);
        } finally {
             // Hanya matikan loading jika ini adalah request terakhir
             if (pendingRequests.current[questionId] === controller) {
                setIsSavingAnswer(false);
             }
        }
    };

    const handleToggleFlag = () => {
        if (!currentQuestion) return;
        if (!answers[currentQuestion.id]) {
            toast.warn("Pilih jawaban terlebih dahulu!", { position: "top-center", autoClose: 3000 });
            return;
        }
        setFlagged(prev => ({ ...prev, [currentQuestion.id]: !prev[currentQuestion.id] }));
    };

    const handleManualSubmit = () => {
        const total = questions.length;
        const answeredCount = Object.keys(answers).length;
        const flaggedCount = Object.values(flagged).filter(Boolean).length;
        const emptyCount = total - answeredCount;

        setConfirmMessage({
            top: `Waktu Anda masih tersisa ${formatTime(timeLeft)}.`,
            list: [
                emptyCount > 0 ? `${emptyCount} soal belum dijawab` : "Semua soal telah dijawab",
                flaggedCount > 0 ? `${flaggedCount} soal masih ragu-ragu` : null
            ].filter(Boolean),
            bottom: "Yakin ingin menyelesaikan ujian sekarang?"
        });
        setIsConfirmOpen(true);
    };

    const handleActualDownload = async () => {
        if (recordedBlob) {
            await downloadRecording(recordedBlob);
        }
        navigate('/exam/finished');
    };

    if (loading) return (
        <div className="h-screen flex flex-col items-center justify-center bg-slate-50 gap-4">
            <Loader2 className="w-10 h-10 text-blue-600 animate-spin" />
            <p className="text-slate-500 font-medium animate-pulse">Menyiapkan lembar ujian...</p>
        </div>
    );

    return (
        <div className="min-h-screen bg-slate-50 flex flex-col font-sans text-slate-800 relative overflow-hidden select-none">
            <ViolationModal 
                isOpen={isViolationModalOpen || isDisqualified || absentSeconds > 0} 
                violationCount={isDisqualified ? 3 : violationCountDisplay} 
                message={isDisqualified ? "Sesi ujian Anda telah dihentikan otomatis karena pelanggaran serius terhadap tata tertib." : violationMessage} 
                onAcknowledge={isDisqualified ? () => navigate('/exam/finished') : () => { setIsViolationModalOpen(false); requestFullscreen(); }} 
                isDisqualified={isDisqualified}
                redirectTimer={disqualifiedExitTimer}
                absentSeconds={absentSeconds}
            />
            <ConfirmModal 
                isOpen={isConfirmOpen} 
                onClose={() => setIsConfirmOpen(false)} 
                onConfirm={() => { setIsConfirmOpen(false); handleAutoSubmit(); }} 
                title="Selesaikan Ujian?" 
                message={confirmMessage} 
                confirmText="Ya, Selesai" 
                cancelText="Cek Lagi" 
                type="warning" 
            />
            <ConfirmModal 
                isOpen={isDownloadModalOpen} 
                onClose={() => navigate('/exam/finished')} 
                onConfirm={handleActualDownload} 
                title="Simpan Rekaman?" 
                message="Unduh rekaman video sebagai bukti?" 
                confirmText="Unduh" 
                cancelText="Lewati" 
                type="info" 
            />

            <header className="h-16 bg-white border-b border-zinc-100 flex items-center justify-between px-6 sticky top-0 z-20 shadow-sm">
                <div className="flex items-center gap-4">
                    <img src="/LOGO HIMAKES.PNG" alt="Logo" className="w-8 h-8 object-contain" />
                    <div className="font-bold text-lg tracking-tight">Heco <span className="text-blue-600">by Himakes</span></div>
                    <div className="hidden md:flex items-center ml-4 px-3 py-1 bg-zinc-50 rounded-full border border-zinc-100">
                        {syncStatus === 'saving' ? (
                            <div className="flex items-center gap-2 text-blue-600 animate-pulse">
                                <Loader2 size={12} className="animate-spin" />
                                <span className="text-[10px] font-bold uppercase tracking-wider">Menyimpan...</span>
                            </div>
                        ) : syncStatus === 'error' ? (
                            <div className="flex items-center gap-2 text-red-600">
                                <CloudOff size={12} />
                                <span className="text-[10px] font-bold uppercase tracking-wider">Gagal Simpan</span>
                            </div>
                        ) : (
                            <div className="flex items-center gap-2 text-green-600">
                                <Check size={12} />
                                <span className="text-[10px] font-bold uppercase tracking-wider">Tersimpan</span>
                            </div>
                        )}
                    </div>
                </div>
                <div className="flex items-center gap-4">
                    {isOffline && (
                        <div className="flex items-center gap-2 px-3 py-1.5 bg-red-600 text-white rounded-lg animate-bounce shadow-lg">
                            <WifiOff size={14} />
                            <span className="text-xs font-bold uppercase">Koneksi Terputus!</span>
                        </div>
                    )}
                    {!isFullScreen && <Button variant="outline" size="sm" onClick={requestFullscreen} className="bg-red-50 text-red-600 border-red-100 animate-pulse"><Maximize size={14} className="mr-2" /> Fullscreen</Button>}
                    {!loading && <div className={cn("px-4 py-1.5 rounded-md font-mono font-bold text-lg border", timeLeft < 300 ? "text-red-600 border-red-50 bg-red-50" : "text-zinc-700 border-zinc-100 bg-white")}><Clock className="inline-block w-4 h-4 mr-2 mb-0.5" />{formatTime(timeLeft)}</div>}
                </div>
            </header>

            <div className="flex-1 max-w-[1600px] mx-auto w-full p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 relative">
                <div className="lg:col-span-9 flex flex-col h-full">
                    <Card className="flex-1 flex flex-col min-h-[500px] border-zinc-100 shadow-sm">
                        <div className="border-b border-zinc-50 px-8 py-6 flex justify-between items-center bg-zinc-50/30 rounded-t-xl">
                            <span className="text-sm font-semibold text-zinc-500 uppercase">{currentQuestion?.category?.name || 'UMUM'}</span>
                            <span className="text-sm font-medium text-zinc-400">Soal {currentIdx + 1} / {questions.length}</span>
                        </div>
                        <div className="p-8 flex-1 overflow-y-auto bg-white relative">
                            {fetchingQuestion && (
                                <div className="absolute inset-0 bg-white/60 backdrop-blur-[2px] z-30 flex flex-col items-center justify-center gap-3">
                                    <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
                                    <span className="text-xs font-bold text-zinc-500 uppercase tracking-widest">Sinkronisasi...</span>
                                </div>
                            )}
                            {currentQuestion ? (
                                <>
                                    <div className="prose max-w-none mb-8">
                                        <QuestionRenderer htmlContent={currentQuestion.question_text} />
                                    </div>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-5xl">
                                        {currentQuestion.options.map((opt, idx) => {
                                            const isSelected = answers[currentQuestion.id] === opt.id;
                                            return (
                                                <div 
                                                    key={opt.id} 
                                                    onClick={() => handleOptionSelect(currentQuestion.id, opt.id)} 
                                                    className={cn(
                                                        "group p-4 rounded-xl border transition-all cursor-pointer", 
                                                        isSelected ? "border-blue-600 bg-blue-50" : "border-zinc-100 bg-white hover:border-zinc-200 hover:bg-zinc-50"
                                                    )}
                                                >
                                                    <div className="flex items-center gap-4">
                                                        <div className={cn(
                                                            "w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 font-bold", 
                                                            isSelected ? "border-blue-600 bg-blue-600 text-white" : "border-zinc-200 text-zinc-400",
                                                            isSavingAnswer && isSelected && "animate-pulse"
                                                        )}>{String.fromCharCode(65 + idx)}</div>
                                                        <OptionRenderer htmlContent={opt.option_text} isSelected={isSelected} />
                                                    </div>
                                                </div>
                                            )
                                        })}
                                    </div>
                                </>
                            ) : (
                                <div className="h-full flex flex-col items-center justify-center text-zinc-400 gap-3 min-h-[300px]">
                                    <div className="w-16 h-16 bg-zinc-100 rounded-full flex items-center justify-center mb-2">
                                        <Inbox className="w-8 h-8 text-zinc-300" />
                                    </div>
                                    <h3 className="text-lg font-semibold text-zinc-600">Belum Ada Soal</h3>
                                    <p className="text-sm max-w-[250px] text-center text-zinc-500">
                                        Halaman ini masih kosong. Admin mungkin belum mengunggah paket soal untuk sesi ini.
                                    </p>
                                </div>
                            )}
                        </div>
                        <div className="p-6 border-t border-zinc-100 bg-zinc-50/30 rounded-b-xl grid grid-cols-3 items-center">
                            <div className="flex justify-start">
                                <Button variant="secondary" className="min-w-[120px] border-zinc-200 cursor-pointer active:scale-95" onClick={() => setCurrentIdx(p => Math.max(0, p - 1))} disabled={currentIdx === 0}>Sebelumnya</Button>
                            </div>
                            <div className="flex justify-center">
                                <Button variant="secondary" onClick={handleToggleFlag} className={cn("font-bold gap-2 min-w-[140px] shadow-sm cursor-pointer active:scale-95", flagged[currentQuestion?.id] ? "bg-amber-400 enabled:hover:bg-amber-500 text-white border-amber-400" : "bg-white border-zinc-200 text-zinc-600 hover:bg-zinc-50")}>
                                    <Flag className={cn("w-4 h-4", flagged[currentQuestion?.id] ? "fill-current" : "")} />{flagged[currentQuestion?.id] ? "Hapus Ragu" : "Ragu-Ragu"}
                                </Button>
                            </div>
                            <div className="flex justify-end">
                                {currentIdx === questions.length - 1 ? 
                                    <Button variant="blue" className="px-8 min-w-[120px] shadow-lg shadow-blue-600/20 cursor-pointer active:scale-95" onClick={handleManualSubmit}>Selesai Ujian</Button> : 
                                    <Button className="bg-zinc-800 text-white min-w-[120px] shadow-md cursor-pointer active:scale-95" onClick={() => setCurrentIdx(p => Math.min(questions.length - 1, p + 1))}>Selanjutnya</Button>
                                }
                            </div>
                        </div>
                    </Card>
                </div>
                <div className="lg:col-span-3 flex flex-col gap-6 h-fit sticky top-24">
                    <Card className="overflow-hidden border-zinc-100 shadow-sm">
                        <div className="bg-zinc-800 aspect-video relative flex items-center justify-center">
                            <Webcam 
                                audio={true} 
                                ref={webcamRef} 
                                mirrored={true} 
                                onUserMedia={startRecording} 
                                className="w-full h-full object-cover opacity-90" 
                                screenshotFormat="image/jpeg"
                                videoConstraints={{
                                    width: 480,
                                    height: 360,
                                    frameRate: 15,
                                    facingMode: "user"
                                }}
                            />
                            <div className="absolute top-2 left-2 flex items-center gap-1 bg-red-600/90 text-white text-[10px] px-2 py-0.5 rounded-md uppercase font-bold animate-pulse"><div className="w-1.5 h-1.5 bg-white rounded-full" /> AKTIF + AUDIO</div>
                        </div>
                        <div className="p-3 bg-white flex flex-col items-center gap-0.5 border-t border-zinc-50">
                            <span className="text-sm font-normal text-zinc-700 truncate w-full text-center">{user?.name}</span>
                            <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest flex items-center gap-1.5"><div className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse" /> Peserta Aktif</span>
                        </div>
                    </Card>
                    <Card className="flex-1 flex flex-col border-zinc-100 shadow-sm">
                        <div className="p-4 border-b border-zinc-50 font-bold text-zinc-700">Navigasi Soal</div>
                        <div className="p-4 grid grid-cols-5 gap-3 overflow-y-auto max-h-[400px]">
                            {questions.map((q, idx) => (
                                <button key={q.id} onClick={() => setCurrentIdx(idx)} className={cn("aspect-square rounded-lg text-base font-bold transition-all border cursor-pointer active:scale-95", currentIdx === idx ? "ring-2 ring-offset-2 ring-blue-600 bg-blue-600 text-white border-blue-600" : flagged[q.id] ? "bg-amber-400 text-white border-amber-400" : answers[q.id] ? "bg-blue-100 text-blue-600 border-blue-100" : "bg-white text-zinc-400 border-zinc-100 hover:bg-zinc-50")}>{idx + 1}</button>
                            ))}
                        </div>
                        <div className="mt-auto p-4 border-t border-zinc-50 bg-zinc-50/50 text-[10px] text-zinc-500 grid grid-cols-2 gap-2">
                            <div className="flex items-center gap-2"><div className="w-3 h-3 bg-blue-600 rounded-sm"></div> Sekarang</div>
                            <div className="flex items-center gap-2"><div className="w-3 h-3 bg-blue-100 border border-blue-200 rounded-sm"></div> Terjawab</div>
                            <div className="flex items-center gap-2"><div className="w-3 h-3 bg-amber-400 rounded-sm"></div> Ragu-Ragu</div>
                            <div className="flex items-center gap-2"><div className="w-3 h-3 bg-white border border-zinc-200 rounded-sm"></div> Kosong</div>
                        </div>
                    </Card>
                </div>
            </div>
        </div>
    );
};

export default ExamMain;