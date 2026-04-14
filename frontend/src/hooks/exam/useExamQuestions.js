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

    const handleToggleFlag = useCallback(async (answers) => {
        if (!currentQuestion) return;
        if (!answers[currentQuestion.id]) {
            toast.warn("Pilih jawaban terlebih dahulu!", { position: "top-center", autoClose: 3000 });
            return;
        }

        const next = !flagged[currentQuestion.id];
        setFlagged(prev => ({ ...prev, [currentQuestion.id]: next }));

        try {
            const token = localStorage.getItem('exam_session_token');
            await api.post('/exam/toggle-flag', {
                question_id: currentQuestion.id,
                is_flagged: next
            }, { headers: { 'X-Session-Token': token } });
        } catch (e) {
            // revert local state if server reject
            setFlagged(prev => ({ ...prev, [currentQuestion.id]: !next }));
            toast.error("Gagal menyimpan status ragu-ragu.", { autoClose: 2500 });
        }
    }, [currentQuestion, flagged]);

    return {
        questions, setQuestions,
        currentIdx, setCurrentIdx,
        currentQuestion, setCurrentQuestion,
        fetchingQuestion,
        flagged, setFlagged,
        handleToggleFlag
    };
};
