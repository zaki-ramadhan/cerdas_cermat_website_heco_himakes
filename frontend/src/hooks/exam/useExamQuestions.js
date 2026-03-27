import { useState, useEffect, useCallback, useRef } from 'react';
import { toast } from 'react-toastify';
import api from '@/api/axios';

export const useExamQuestions = () => {
    const [questions, setQuestions] = useState([]);
    const [currentIdx, setCurrentIdx] = useState(0);
    const [currentQuestion, setCurrentQuestion] = useState(null);
    const [fetchingQuestion, setFetchingQuestion] = useState(false);
    const [flagged, setFlagged] = useState({});

    const fetchingIds = useRef(new Set());

    useEffect(() => {
        if (questions.length > 0) {
            const q = questions[currentIdx];
            if (q?.is_placeholder && !fetchingIds.current.has(q.id)) {
                const fetchQuestion = async () => {
                    fetchingIds.current.add(q.id);
                    setFetchingQuestion(true);
                    try {
                        const token = localStorage.getItem('exam_session_token');
                        const res = await api.get(`/exam/questions/${q.id}`, { headers: { 'X-Session-Token': token } });
                        setQuestions(prev => {
                            const updated = [...prev];
                            const idx = updated.findIndex(item => item.id === q.id);
                            if (idx !== -1) updated[idx] = res.data;
                            return updated;
                        });
                    } catch (e) {
                        toast.error("Gagal memuat detail soal.");
                    } finally {
                        fetchingIds.current.delete(q.id);
                        setFetchingQuestion(fetchingIds.current.size > 0);
                    }
                };
                fetchQuestion();
            } else if (!q?.is_placeholder) {
                setCurrentQuestion(q);
            }
            localStorage.setItem('last_question_idx', currentIdx);
        }
    }, [currentIdx, questions]);

    const handleToggleFlag = useCallback((answers) => {
        if (!currentQuestion) return;
        if (!answers[currentQuestion.id]) {
            toast.warn("Pilih jawaban terlebih dahulu!", { position: "top-center", autoClose: 3000 });
            return;
        }
        setFlagged(prev => ({ ...prev, [currentQuestion.id]: !prev[currentQuestion.id] }));
    }, [currentQuestion]);

    return {
        questions, setQuestions,
        currentIdx, setCurrentIdx,
        currentQuestion, setCurrentQuestion,
        fetchingQuestion,
        flagged, setFlagged,
        handleToggleFlag
    };
};