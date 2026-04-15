import { useState, useRef, useCallback, useEffect } from 'react';
import { toast } from 'react-toastify';
import api from '@/api/axios';

export const useExamAnswers = ({ syncTime }) => {
    const [answers, setAnswers] = useState({});
    const [syncStatus, setSyncStatus] = useState('synced');
    const [isSavingAnswer, setIsSavingAnswer] = useState(false);
    const pendingRequests = useRef({});
    const retryQueueRef = useRef({});

    const submitAnswer = useCallback(async (questionId, optionId, controller = null) => {
        const token = localStorage.getItem('exam_session_token');
        const res = await api.post('/exam/submit-answer',
            { question_id: questionId, option_id: optionId },
            {
                signal: controller?.signal,
                headers: { 'X-Session-Token': token }
            }
        );

        if (res.data.remaining_seconds !== undefined) syncTime(res.data.remaining_seconds);
        if (res.data.session_token) localStorage.setItem('exam_session_token', res.data.session_token);

        delete retryQueueRef.current[questionId];
        return res;
    }, [syncTime]);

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
            await submitAnswer(questionId, optionId, controller);

            if (pendingRequests.current[questionId] === controller) {
                setSyncStatus('synced');
                delete pendingRequests.current[questionId];
            }
        } catch (err) {
            if (err.name !== 'CanceledError' && err.code !== 'ERR_CANCELED') {
                retryQueueRef.current[questionId] = optionId;
                setSyncStatus('error');
            }
        } finally {
            if (pendingRequests.current[questionId] === controller) setIsSavingAnswer(false);
        }
    }, [submitAnswer]);

    useEffect(() => {
        const handleOnline = async () => {
            const queued = Object.entries(retryQueueRef.current);
            if (queued.length === 0) return;

            setSyncStatus('saving');
            setIsSavingAnswer(true);

            for (const [questionId, optionId] of queued) {
                try {
                    await submitAnswer(Number(questionId), optionId);
                } catch (err) {
                    setSyncStatus('error');
                    setIsSavingAnswer(false);
                    return;
                }
            }

            setSyncStatus('synced');
            setIsSavingAnswer(false);
            toast.success('Jawaban yang sempat tertunda berhasil disinkronkan.', {
                toastId: 'exam-answer-resynced',
                autoClose: 2500
            });
        };

        window.addEventListener('online', handleOnline);
        return () => window.removeEventListener('online', handleOnline);
    }, [submitAnswer]);

    return {
        answers, setAnswers,
        syncStatus, isSavingAnswer,
        handleOptionSelect
    };
};
