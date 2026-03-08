import { useState, useEffect } from 'react';
import { toast } from 'react-toastify';
import api from '@/api/axios';

export const useExamQuestions = () => {
    const [questions, setQuestions] = useState([]);
    const [currentIdx, setCurrentIdx] = useState(0);
    const [currentQuestion, setCurrentQuestion] = useState(null);
    const [fetchingQuestion, setFetchingQuestion] = useState(false);
    const [flagged, setFlagged] = useState({});

    useEffect(() => {
        if (questions.length > 0) {
            const q = questions[currentIdx];
            if (q?.is_placeholder) {
                const fetchQuestion = async () => {
                    setFetchingQuestion(true);
                    try {
                        const token = localStorage.getItem('exam_session_token');
                        const res = await api.get(`/exam/questions/${q.id}`, { headers: { 'X-Session-Token': token } });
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

    const handleToggleFlag = (answers) => {
        if (!currentQuestion) return;
        if (!answers[currentQuestion.id]) {
            toast.warn("Pilih jawaban terlebih dahulu!", { position: "top-center", autoClose: 3000 });
            return;
        }
        setFlagged(prev => ({ ...prev, [currentQuestion.id]: !prev[currentQuestion.id] }));
    };

    return {
        questions, setQuestions,
        currentIdx, setCurrentIdx,
        currentQuestion, setCurrentQuestion,
        fetchingQuestion,
        flagged, setFlagged,
        handleToggleFlag
    };
};