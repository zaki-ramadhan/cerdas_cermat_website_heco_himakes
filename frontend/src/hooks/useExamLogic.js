import { useEffect, useCallback, useRef } from 'react';
import { toast } from 'react-toastify';
import api from '@/api/axios';
import { useExamSession } from './exam/useExamSession';
import { useExamQuestions } from './exam/useExamQuestions';
import { useExamAnswers } from './exam/useExamAnswers';

const EXAM_RESUME_NOTICE_KEY = 'exam_resume_notice';
const LAST_VALID_EXAM_CODE_KEY = 'last_valid_exam_code';

const clearStaleExamSession = () => {
    localStorage.removeItem('exam_attempt');
    localStorage.removeItem('exam_session_token');
    localStorage.removeItem('last_question_idx');
    try {
        sessionStorage.removeItem('exam_resume_required');
    } catch (e) { /* ignore storage errors */ }
};

export const useExamLogic = ({
    user, navigate, stopRecording, uploadEvidence,
    syncTime, syncAbsentSeconds, isViolationModalOpen, getAbsentSeconds
}) => {
    const session = useExamSession({ user, navigate, stopRecording, uploadEvidence, syncTime, syncAbsentSeconds, isViolationModalOpen, getAbsentSeconds });
    const quest = useExamQuestions();
    const ans = useExamAnswers({ syncTime });

    const { setQuestions, setFlagged, setCurrentIdx } = quest;
    const { setAnswers } = ans;

    const {
        loading: isSessionLoading,
        setInitialViolationCount,
        setIsSimulation,
        setInitialTime,
        startHeartbeat,
        stopHeartbeat,
        setLoading,
    } = session;

    const isInitiating = useRef(false);

    const persistResumeNotice = useCallback((message, type = 'error') => {
        try {
            sessionStorage.setItem(EXAM_RESUME_NOTICE_KEY, JSON.stringify({ message, type }));
        } catch (e) { /* ignore storage errors */ }
    }, []);

    const initExam = useCallback(async () => {
        if (!isSessionLoading || isInitiating.current) return;
        isInitiating.current = true;

        localStorage.removeItem('violation_start_time');

        try {
            const token = localStorage.getItem('exam_session_token');
            const response = await api.get('/exam/questions', {
                headers: { 'X-Session-Token': token }
            });
            const ids = response.data.question_ids || [];
            const storedQuestionIndex = Number.parseInt(localStorage.getItem('last_question_idx') || '0', 10);
            const safeQuestionIndex = Number.isFinite(storedQuestionIndex)
                ? Math.min(Math.max(storedQuestionIndex, 0), Math.max(ids.length - 1, 0))
                : 0;

            setQuestions(ids.map(id => ({ id, is_placeholder: true })));
            setCurrentIdx(safeQuestionIndex);
            setAnswers(response.data.answered_data || {});
            if (Array.isArray(response.data.flagged_question_ids)) {
                const flaggedMap = response.data.flagged_question_ids.reduce((acc, qid) => {
                    acc[qid] = true;
                    return acc;
                }, {});
                setFlagged(flaggedMap);
            } else {
                setFlagged({});
            }
            setInitialViolationCount(response.data.violation_count || 0);
            setIsSimulation(response.data.is_simulation || false);
            setInitialTime(response.data.remaining_seconds || 3600);

            if (response.data.absent_seconds > 0) syncAbsentSeconds(response.data.absent_seconds);
            if (response.data.remaining_seconds !== undefined) syncTime(response.data.remaining_seconds);
            if (response.data.session_token) localStorage.setItem('exam_session_token', response.data.session_token);
            if (response.data.device_type) {
                try {
                    const currentAttempt = JSON.parse(localStorage.getItem('exam_attempt') || '{}');
                    localStorage.setItem('exam_attempt', JSON.stringify({
                        ...currentAttempt,
                        device_type: response.data.device_type,
                    }));
                } catch (e) { /* ignore storage errors */ }
            }

            startHeartbeat();
        } catch (error) {
            console.error("Exam initialization failed:", error);
            if (error.response?.status === 403) {
                const serverMessage = error.response.data.message || "Akses ditolak.";
                const fallbackCode = (() => {
                    try {
                        return sessionStorage.getItem(LAST_VALID_EXAM_CODE_KEY) || null;
                    } catch (e) {
                        return null;
                    }
                })();
                const message = fallbackCode
                    ? `${serverMessage} Silakan masuk ulang menggunakan kode ${fallbackCode}.`
                    : `${serverMessage} Silakan masuk ulang ke sesi ujian.`;
                toast.error(message, { autoClose: 5000 });
                if (localStorage.getItem('exam_attempt')) {
                    clearStaleExamSession();
                    persistResumeNotice(message);
                    try {
                        sessionStorage.setItem('exam_resume_required', '1');
                    } catch (e) { /* ignore storage errors */ }
                    navigate('/exam/prep');
                } else {
                    navigate('/');
                }
            } else {
                const message = "Gagal memuat sesi ujian.";
                toast.error(message);
                persistResumeNotice(message);
            }
        } finally {
            setLoading(false);
        }
    }, [
        isSessionLoading,
        navigate,
        setQuestions,
        setCurrentIdx,
        setAnswers,
        setFlagged,
        setInitialViolationCount,
        setIsSimulation,
        setInitialTime,
        startHeartbeat,
        setLoading,
        syncAbsentSeconds,
        syncTime,
        persistResumeNotice
    ]);

    useEffect(() => {
        initExam();
        return () => {
            stopHeartbeat();
            stopRecording();
        };
    }, [initExam, stopHeartbeat, stopRecording]);

    return {
        questions: quest.questions,
        currentIdx: quest.currentIdx,
        setCurrentIdx: quest.setCurrentIdx,
        currentQuestion: quest.currentQuestion,
        answers: ans.answers,
        flagged: quest.flagged,
        loading: session.loading,
        syncStatus: ans.syncStatus,
        fetchingQuestion: quest.fetchingQuestion,
        isSavingAnswer: ans.isSavingAnswer,
        initialViolationCount: session.initialViolationCount,
        isSimulation: session.isSimulation,
        initialTime: session.initialTime,
        isExamComplete: session.isExamComplete,
        isDisqualified: session.isDisqualified,
        submitting: session.submitting,
        queuedFinishState: session.queuedFinishState,
        handleOptionSelect: ans.handleOptionSelect,
        handleToggleFlag: () => quest.handleToggleFlag(ans.answers),
        handleAutoSubmit: session.handleAutoSubmit,
        handleForcedSubmit: session.handleForcedSubmit,
        handleDisqualified: session.handleDisqualified,
    };
};
