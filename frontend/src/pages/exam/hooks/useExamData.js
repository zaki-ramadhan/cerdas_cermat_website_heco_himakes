import { useState, useEffect, useCallback, useRef } from "react";
import { toast } from "react-toastify";
import api from "@/api/axios";

export const useExamData = (navigate) => {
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
    const [isSavingAnswer, setIsSavingAnswer] = useState(false);
    const [initialViolationCount, setInitialViolationCount] = useState(0);
    
    const pendingRequests = useRef({});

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

    const initExam = useCallback(async (syncAbsentSeconds) => {
        try {
            const response = await api.get('/exam/questions');
            const loadedQuestions = response.data.questions;
            setQuestions(loadedQuestions);
            
            if (loadedQuestions.length > 0 && Object.keys(response.data.answered_data || {}).length === 0) {
                toast.success("Lembar ujian berhasil dimuat.");
            }
            
            setAnswers(response.data.answered_data || {});
            setInitialViolationCount(response.data.violation_count || 0);
            
            if (response.data.absent_seconds > 0) {
                syncAbsentSeconds(response.data.absent_seconds);
            }

            const endsAt = new Date(response.data.ends_at).getTime();
            const diff = Math.floor((endsAt - Date.now()) / 1000);
            setInitialTime(diff > 0 ? diff : 0);
            setLoading(false);
            return response.data;
        } catch (error) {
            if (error.response?.status === 403) {
                toast.error(error.response.data.message || "Akses ditolak.");
                navigate('/');
            } else {
                toast.error("Gagal memuat soal.");
            }
            setLoading(false);
            throw error;
        }
    }, [navigate]);

    useEffect(() => {
        if (questions.length > 0) {
            setCurrentQuestion(questions[currentIdx]);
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
            await api.post('/exam/submit-answer', 
                { question_id: questionId, option_id: optionId },
                { signal: controller.signal }
            );
            if (pendingRequests.current[questionId] === controller) {
                setSyncStatus('synced');
                delete pendingRequests.current[questionId];
            }
        } catch (err) {
            if (err.name !== 'CanceledError' && err.code !== 'ERR_CANCELED') {
                setSyncStatus('error');
                console.error("Gagal simpan jawaban", err);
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

    return {
        questions, currentIdx, setCurrentIdx, currentQuestion,
        answers, setAnswers, flagged, handleToggleFlag,
        initialTime, setInitialTime, loading, isOffline,
        syncStatus, fetchingQuestion, isSavingAnswer,
        initialViolationCount, initExam, handleOptionSelect
    };
};
