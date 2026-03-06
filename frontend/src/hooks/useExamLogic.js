import { useState, useEffect, useRef, useCallback } from 'react';
import { toast } from 'react-toastify';
import api from '@/api/axios';

export const useExamLogic = ({ 
    user, 
    navigate,
    stopRecording,
    uploadEvidence,
    downloadRecording,
    syncTime,
    syncAbsentSeconds,
    isViolationModalOpen,
    absentSeconds
}) => {
    const [questions, setQuestions] = useState([]);
    const [currentIdx, setCurrentIdx] = useState(0);
    const [currentQuestion, setCurrentQuestion] = useState(null);
    const [answers, setAnswers] = useState({});
    const [flagged, setFlagged] = useState({});
    const [initialTime, setInitialTime] = useState(3600);
    const [loading, setLoading] = useState(true);
    const [syncStatus, setSyncStatus] = useState('synced');
    const [fetchingQuestion, setFetchingQuestion] = useState(false);
    const [isSavingAnswer, setIsSavingAnswer] = useState(false);
    const [initialViolationCount, setInitialViolationCount] = useState(0);
    const [isSimulation, setIsSimulation] = useState(false);
    const [isExamComplete, setIsExamComplete] = useState(false);
    const [isDisqualified, setIsDisqualified] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [recordedBlob, setRecordedBlob] = useState(null);
    const [isDownloadModalOpen, setIsDownloadModalOpen] = useState(false);

    const channelRef = useRef(null);
    const heartbeatIntervalRef = useRef(null);
    const pendingRequests = useRef({});
    const toastIdRef = useRef(null);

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
                setTimeout(() => navigate('/'), 2000);
            }
        };

        return () => channelRef.current?.close();
    }, [user, navigate]);

    const handleDisqualified = useCallback(async () => {
        if (isDisqualified) return;

        setIsDisqualified(true);
        setIsExamComplete(true);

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
    }, [isDisqualified, stopRecording, uploadEvidence]);

    const handleAutoSubmit = useCallback(async () => {
        if (submitting || isExamComplete) return;
        setSubmitting(true);

        const toastId = toast.loading("Sedang memproses hasil ujian...");
        if (document.fullscreenElement) document.exitFullscreen().catch(() => {});

        try {
            await api.post('/exam/finish');
            toast.update(toastId, { render: "Ujian berhasil diselesaikan!", type: "success", isLoading: false, autoClose: 2000 });

            setIsExamComplete(true);
            localStorage.removeItem('exam_attempt');

            const blob = await stopRecording();
            setRecordedBlob(blob);
            setIsDownloadModalOpen(true);
        } catch (e) {
            if (e.response?.status !== 403) {
                toast.update(toastId, { render: "Gagal mengakhiri ujian. Silakan coba lagi.", type: "error", isLoading: false, autoClose: 3000 });
            } else {
                toast.dismiss(toastId);
            }
            setSubmitting(false);
            localStorage.removeItem('exam_attempt');
            navigate('/exam/finished');
        }
    }, [submitting, isExamComplete, navigate, stopRecording]);

    const initExam = useCallback(async () => {
        try {
            const response = await api.get('/exam/questions');
            const ids = response.data.question_ids || [];
            
            setQuestions(ids.map(id => ({ id, is_placeholder: true })));
            setAnswers(response.data.answered_data || {});
            setInitialViolationCount(response.data.violation_count || 0);
            setIsSimulation(response.data.is_simulation || false);
            setInitialTime(response.data.remaining_seconds || 3600);

            if (response.data.absent_seconds > 0) syncAbsentSeconds(response.data.absent_seconds);
            if (response.data.remaining_seconds !== undefined) syncTime(response.data.remaining_seconds);
            if (response.data.session_token) localStorage.setItem('exam_session_token', response.data.session_token);

            if (heartbeatIntervalRef.current) clearInterval(heartbeatIntervalRef.current);
            heartbeatIntervalRef.current = setInterval(async () => {
                try {
                    const isViolating = isViolationModalOpen || absentSeconds > 0;
                    const token = localStorage.getItem('exam_session_token');
                    const res = await api.post('/exam/ping', { is_violating: isViolating }, {
                        headers: { 'X-Session-Token': token }
                    });

                    if (res.data.status === 'expired') handleAutoSubmit();
                    if (res.data.remaining_seconds !== undefined) syncTime(res.data.remaining_seconds);
                    if (res.data.absent_seconds !== undefined) syncAbsentSeconds(res.data.absent_seconds);
                } catch (e) {
                    if (e.response?.status === 403) {
                        if (e.response.data.status === 'disqualified') handleDisqualified();
                        if (e.response.data.status === 'session_expired') {
                            toast.error(e.response.data.message);
                            navigate('/');
                        }
                    }
                    if ([401, 404].includes(e.response?.status)) clearInterval(heartbeatIntervalRef.current);
                }
            }, 10000);

        } catch (error) {
            if (error.response?.status === 403) {
                toast.error(error.response.data.message || "Akses ditolak.");
                navigate('/');
            } else {
                toast.error("Gagal memuat sesi ujian.");
            }
        } finally {
            setLoading(false);
        }
    }, [navigate, syncAbsentSeconds, syncTime, isViolationModalOpen, absentSeconds, handleAutoSubmit, handleDisqualified]);

    useEffect(() => {
        initExam();
        return () => {
            if (heartbeatIntervalRef.current) clearInterval(heartbeatIntervalRef.current);
            stopRecording();
        };
    }, [initExam, stopRecording]);

    useEffect(() => {
        if (questions.length > 0) {
            const q = questions[currentIdx];
            if (q?.is_placeholder) {
                const fetchQuestion = async () => {
                    setFetchingQuestion(true);
                    try {
                        const token = localStorage.getItem('exam_session_token');
                        const res = await api.get(`/exam/questions/${q.id}`, {
                            headers: { 'X-Session-Token': token }
                        });
                        setQuestions(prev => {
                            const updated = [...prev];
                            updated[currentIdx] = res.data;
                            return updated;
                        });
                    } catch (e) {
                        toast.error("Gagal memuat detail soal.");
                    } finally {
                        setFetchingQuestion(false);
                    }
                };
                fetchQuestion();
            } else {
                setCurrentQuestion(q);
            }
            localStorage.setItem('last_question_idx', currentIdx);
        }
    }, [currentIdx, questions]);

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

            if (res.data.remaining_seconds !== undefined) syncTime(res.data.remaining_seconds);
            if (res.data.session_token) localStorage.setItem('exam_session_token', res.data.session_token);

            if (pendingRequests.current[questionId] === controller) {
                setSyncStatus('synced');
                delete pendingRequests.current[questionId];
            }
        } catch (err) {
            if (err.name !== 'CanceledError' && err.code !== 'ERR_CANCELED') {
                setSyncStatus('error');
            }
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

    const handleActualDownload = async () => {
        if (recordedBlob) await downloadRecording(recordedBlob);
        navigate('/exam/finished');
    };

    return {
        questions,
        currentIdx,
        setCurrentIdx,
        currentQuestion,
        answers,
        flagged,
        loading,
        syncStatus,
        fetchingQuestion,
        isSavingAnswer,
        initialViolationCount,
        isSimulation,
        initialTime,
        isExamComplete,
        isDisqualified,
        submitting,
        recordedBlob,
        isDownloadModalOpen,
        setIsDownloadModalOpen,
        handleOptionSelect,
        handleToggleFlag,
        handleAutoSubmit,
        handleDisqualified,
        handleActualDownload
    };
};
