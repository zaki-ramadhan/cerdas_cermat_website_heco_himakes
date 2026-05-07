import { useEffect, useCallback, useRef } from 'react';
import { toast } from 'react-toastify';
import api from '@/api/axios';
import { useExamSession } from './exam/useExamSession';
import { useExamQuestions } from './exam/useExamQuestions';
import { useExamAnswers } from './exam/useExamAnswers';
import { getParticipantCompletedExamRoute } from '@/utils/participantExamRoutes';

export const useExamLogic = ({
    user, navigate, stopRecording, uploadEvidence, downloadRecording,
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
                toast.error(error.response.data.message || "Akses ditolak.");
                if (localStorage.getItem('exam_attempt')) {
                    try {
                        sessionStorage.setItem('exam_resume_required', '1');
                    } catch (e) { /* ignore storage errors */ }
                    navigate('/exam/prep');
                } else {
                    navigate('/');
                }
            } else {
                toast.error("Gagal memuat sesi ujian.");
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
        syncTime
    ]);

    useEffect(() => {
        initExam();
        return () => {
            stopHeartbeat();
            stopRecording();
        };
    }, [initExam, stopHeartbeat, stopRecording]);

    const handleActualDownload = async () => {
        if (session.recordedBlob) await downloadRecording(session.recordedBlob);
        navigate(getParticipantCompletedExamRoute(session.finalExamStatus));
    };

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
        recordedBlob: session.recordedBlob,
        isDownloadModalOpen: session.isDownloadModalOpen,
        finalResultPath: getParticipantCompletedExamRoute(session.finalExamStatus),
        setIsDownloadModalOpen: session.setIsDownloadModalOpen,
        handleOptionSelect: ans.handleOptionSelect,
        handleToggleFlag: () => quest.handleToggleFlag(ans.answers),
        handleAutoSubmit: session.handleAutoSubmit,
        handleForcedSubmit: session.handleForcedSubmit,
        handleDisqualified: session.handleDisqualified,
        handleActualDownload
    };
};
