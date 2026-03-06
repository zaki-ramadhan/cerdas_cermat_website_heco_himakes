/* eslint-disable no-unused-vars */
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router';
import { Loader2 } from 'lucide-react';
import { toast } from 'react-toastify';

import api from '@/api/axios';
import { useAuth } from '@/context/AuthContext';
import { useExamTimer } from '@/hooks/useExamTimer';
import { useProctoring } from '@/hooks/useProctoring';
import { useMediaRecorder } from '@/hooks/useMediaRecorder';

import ExamHeader from './exam/components/ExamHeader';
import ExamModals from './exam/components/ExamModals';
import ExamQuestionCard from './exam/components/ExamQuestionCard';
import ExamProctoringCard from './exam/components/ExamProctoringCard';
import ExamNavigation from './exam/components/ExamNavigation';

const ExamMain = () => {
    const { user } = useAuth();
    const navigate = useNavigate();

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
    const [isSavingAnswer, setIsSavingAnswer] = useState(false);
    const [isDisqualified, setIsDisqualified] = useState(false);
    const [isExamComplete, setIsExamComplete] = useState(false);
    const [disqualifiedExitTimer, setDisqualifiedExitTimer] = useState(15);
    const [isConfirmOpen, setIsConfirmOpen] = useState(false);
    const [confirmMessage, setConfirmMessage] = useState("");
    const [isDownloadModalOpen, setIsDownloadModalOpen] = useState(false);
    const [initialViolationCount, setInitialViolationCount] = useState(0);
    const [isSimulation, setIsSimulation] = useState(false);

    const [isViolationModalOpen, setIsViolationModalOpen] = useState(false);
    const [violationMessage, setViolationMessage] = useState("");
    const [violationCountDisplay, setViolationCountDisplay] = useState(0);
    const [recordedBlob, setRecordedBlob] = useState(null);

    const channelRef = useRef(null);
    const toastIdRef = useRef(null);
    const heartbeatIntervalRef = useRef(null);
    const snapshotIntervalRef = useRef(null);
    const pendingRequests = useRef({});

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

    useEffect(() => {
        const channelName = `exam_session_${user?.id}`;
        channelRef.current = new BroadcastChannel(channelName);

        channelRef.current.postMessage({ type: 'NEW_TAB_OPENED', timestamp: Date.now() });

        channelRef.current.onmessage = (event) => {
            if (event.data.type === 'NEW_TAB_OPENED') {
                channelRef.current.postMessage({ type: 'EXISTING_TAB_SIGNAL', timestamp: Date.now() });
            } else if (event.data.type === 'EXISTING_TAB_SIGNAL' || event.data.type === 'FORCE_CLOSE') {
                toast.error("Ujian hanya boleh dibuka di satu tab browser!", {
                    position: "top-center",
                    autoClose: false,
                    closeOnClick: false,
                    draggable: false
                });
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
                localStorage.removeItem('exam_attempt');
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
            localStorage.removeItem('exam_attempt');

            const blob = await stopRecording();
            setRecordedBlob(blob);
            setIsDownloadModalOpen(true);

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
            localStorage.removeItem('exam_attempt');
            navigate('/exam/finished');
        }
    }, [submitting, isExamComplete, navigate, stopRecording]);

    const fetchQuestionContent = useCallback(async (id, idx) => {
        if (fetchingQuestion) return;
        setFetchingQuestion(true);
        try {
            const token = localStorage.getItem('exam_session_token');
            const res = await api.get(`/exam/questions/${id}`, {
                headers: { 'X-Session-Token': token }
            });
            setQuestions(prev => {
                const updated = [...prev];
                updated[idx] = res.data;
                return updated;
            });
        } catch (e) {
            toast.error("Gagal memuat detail soal.");
        } finally {
            setFetchingQuestion(false);
        }
    }, [fetchingQuestion]);

    const isAdministrativeRole = user?.role === 'admin' || user?.role === 'super_admin';
    const adminProctoringEnabled = localStorage.getItem('admin_proctoring_enabled') === 'true';
    const shouldEnableProctoring = !isAdministrativeRole || (isAdministrativeRole && adminProctoringEnabled);

    const { isFullScreen, requestFullscreen, logEventWithMedia, violationCount, absentSeconds, syncAbsentSeconds } = useProctoring(
        !loading && !submitting && !isDisqualified && !isExamComplete && shouldEnableProctoring,
        handleDisqualified,
        handleViolation,
        initialViolationCount,
        captureSnapshot
    );

    const { timeLeft, formatTime, syncTime } = useExamTimer(
        initialTime,
        !loading && !submitting && !isDisqualified && !isExamComplete,
        handleAutoSubmit
    );

    useEffect(() => {
        let isMounted = true;

        const initExam = async () => {
            try {
                const response = await api.get('/exam/questions');
                if (!isMounted) return;

                const ids = response.data.question_ids || [];
                setQuestions(ids.map(id => ({ id, is_placeholder: true })));

                setAnswers(response.data.answered_data || {});
                setInitialViolationCount(response.data.violation_count || 0);
                setIsSimulation(response.data.is_simulation || false);

                if (response.data.absent_seconds > 0) {
                    syncAbsentSeconds(response.data.absent_seconds);
                }

                if (response.data.remaining_seconds !== undefined) {
                    syncTime(response.data.remaining_seconds);
                }

                if (response.data.session_token) {
                    localStorage.setItem('exam_session_token', response.data.session_token);
                }

                if (heartbeatIntervalRef.current) clearInterval(heartbeatIntervalRef.current);
                heartbeatIntervalRef.current = setInterval(async () => {
                    try {
                        const isViolating = isViolationModalOpen || absentSeconds > 0;
                        const token = localStorage.getItem('exam_session_token');
                        const res = await api.post('/exam/ping', { is_violating: isViolating }, {
                            headers: { 'X-Session-Token': token }
                        });

                        if (res.data.status === 'expired') handleAutoSubmit();

                        if (res.data.remaining_seconds !== undefined) {
                            syncTime(res.data.remaining_seconds);
                        }

                        if (res.data.absent_seconds !== undefined) {
                            syncAbsentSeconds(res.data.absent_seconds);
                        }
                    } catch (e) {
                        if (e.response?.status === 403) {
                            if (e.response.data.status === 'disqualified') handleDisqualified();
                            if (e.response.data.status === 'session_expired') {
                                toast.error(e.response.data.message);
                                navigate('/');
                            }
                        }
                        if ([401, 404].includes(e.response?.status)) {
                            clearInterval(heartbeatIntervalRef.current);
                        }
                    }
                }, 10000);

            } catch (error) {
                if (!isMounted) return;
                if (error.response?.status === 403) {
                     toast.error(error.response.data.message || "Akses ditolak.");
                     navigate('/');
                } else {
                     toast.error("Gagal memuat sesi ujian.");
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
            stopRecording();
        };
    }, []);

    useEffect(() => {
        if (questions.length > 0) {
            const q = questions[currentIdx];
            if (q?.is_placeholder) {
                fetchQuestionContent(q.id, currentIdx);
            } else {
                setCurrentQuestion(q);
            }
            localStorage.setItem('last_question_idx', currentIdx);
        }
    }, [currentIdx, questions, fetchQuestionContent]);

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
        setAnswers(prev => ({ ...prev, [questionId]: optionId }));
        setSyncStatus('saving');
        setIsSavingAnswer(true);

        if (pendingRequests.current[questionId]) {
            pendingRequests.current[questionId].abort();
        }

        const controller = new AbortController();
        pendingRequests.current[questionId] = controller;

        try {
            const token = localStorage.getItem('exam_session_token');
            const res = await api.post('/exam/submit-answer',
                { question_id: questionId, option_id: optionId },
                {
                    signal: controller.signal,
                    headers: { 'X-Session-Token': token }
                }
            );

            if (res.data.remaining_seconds !== undefined) {
                syncTime(res.data.remaining_seconds);
            }

            if (res.data.session_token) {
                localStorage.setItem('exam_session_token', res.data.session_token);
            }

            if (pendingRequests.current[questionId] === controller) {
                setSyncStatus('synced');
                delete pendingRequests.current[questionId];
            }
        } catch (err) {
            if (err.name === 'CanceledError' || err.code === 'ERR_CANCELED') {
                return;
            }
            setSyncStatus('error');
        } finally {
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
            {isSimulation && (
                <div className="bg-amber-500 text-white text-[10px] font-black uppercase tracking-[0.2em] py-1 text-center shadow-sm z-[100] animate-pulse">
                    Mode Simulasi Aktif - Data Pengawasan Tidak Direkam
                </div>
            )}
            <ExamModals
                isViolationModalOpen={isViolationModalOpen}
                isDisqualified={isDisqualified}
                absentSeconds={absentSeconds}
                violationCountDisplay={violationCountDisplay}
                violationMessage={violationMessage}
                onViolationAcknowledge={isDisqualified ? () => navigate('/exam/finished') : () => { setIsViolationModalOpen(false); requestFullscreen(); }}
                disqualifiedExitTimer={disqualifiedExitTimer}
                isConfirmOpen={isConfirmOpen}
                setIsConfirmOpen={setIsConfirmOpen}
                confirmMessage={confirmMessage}
                onAutoSubmit={handleAutoSubmit}
                isDownloadModalOpen={isDownloadModalOpen}
                onDownloadCancel={() => navigate('/exam/finished')}
                onDownloadConfirm={handleActualDownload}
            />

            <ExamHeader
                syncStatus={syncStatus}
                isOffline={isOffline}
                isFullScreen={isFullScreen}
                requestFullscreen={requestFullscreen}
                timeLeft={timeLeft}
                formatTime={formatTime}
                loading={loading}
            />

            <div className="flex-1 max-w-[1600px] mx-auto w-full p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 relative">
                <div className="lg:col-span-9 flex flex-col h-full">
                    <ExamQuestionCard
                        currentQuestion={currentQuestion}
                        currentIdx={currentIdx}
                        totalQuestions={questions.length}
                        fetchingQuestion={fetchingQuestion}
                        answers={answers}
                        flagged={flagged}
                        isSavingAnswer={isSavingAnswer}
                        onOptionSelect={handleOptionSelect}
                        onToggleFlag={handleToggleFlag}
                        onPrev={() => setCurrentIdx(p => Math.max(0, p - 1))}
                        onNext={() => setCurrentIdx(p => Math.min(questions.length - 1, p + 1))}
                        onFinish={handleManualSubmit}
                    />
                </div>
                <div className="lg:col-span-3 flex flex-col gap-6 h-fit sticky top-24">
                    <ExamProctoringCard
                        webcamRef={webcamRef}
                        startRecording={startRecording}
                        user={user}
                    />
                    <ExamNavigation
                        questions={questions}
                        currentIdx={currentIdx}
                        setCurrentIdx={setCurrentIdx}
                        answers={answers}
                        flagged={flagged}
                    />
                </div>
            </div>
        </div>
    );
};

export default ExamMain;
