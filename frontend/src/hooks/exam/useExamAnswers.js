import { useState, useRef, useCallback } from 'react';
import api from '@/api/axios';

export const useExamAnswers = ({ syncTime }) => {
    const [answers, setAnswers] = useState({});
    const [syncStatus, setSyncStatus] = useState('synced');
    const [isSavingAnswer, setIsSavingAnswer] = useState(false);
    const pendingRequests = useRef({});

    const handleOptionSelect = useCallback(async (questionId, optionId) => {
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
                { signal: controller.signal, headers: { 'X-Session-Token': token } }
            );

            if (res.data.remaining_seconds !== undefined) syncTime(res.data.remaining_seconds);
            if (res.data.session_token) localStorage.setItem('exam_session_token', res.data.session_token);

            if (pendingRequests.current[questionId] === controller) {
                setSyncStatus('synced');
                delete pendingRequests.current[questionId];
            }
        } catch (err) {
            if (err.name !== 'CanceledError' && err.code !== 'ERR_CANCELED') setSyncStatus('error');
        } finally {
            if (pendingRequests.current[questionId] === controller) setIsSavingAnswer(false);
        }
    }, [syncTime]);

    return {
        answers, setAnswers,
        syncStatus, isSavingAnswer,
        handleOptionSelect
    };
};