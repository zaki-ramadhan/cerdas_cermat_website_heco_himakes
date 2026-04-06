import { useEffect, useCallback, useRef } from 'react';
import { toast } from 'react-toastify';
import api from '@/api/axios';
import { useExamSession } from './exam/useExamSession';
import { useExamQuestions } from './exam/useExamQuestions';
import { useExamAnswers } from './exam/useExamAnswers';

export const useExamLogic = ({
    user, navigate, stopRecording, uploadEvidence, downloadRecording,
    syncTime, syncAbsentSeconds, isViolationModalOpen, absentSeconds
}) => {
    const session = useExamSession({ user, navigate, stopRecording, uploadEvidence, syncTime, syncAbsentSeconds, isViolationModalOpen, absentSeconds });
    const quest = useExamQuestions();
    const ans = useExamAnswers({ syncTime });

    const isInitiating = useRef(false);

    const initExam = useCallback(async () => {
        if (!session.loading || isInitiating.current) return;
        isInitiating.current = true;

        localStorage.removeItem('violation_start_time');

        try {
            const token = localStorage.getItem('exam_session_token');
            const response = await api.get('/exam/questions', {
                headers: { 'X-Session-Token': token }
            });
            const ids = response.data.question_ids || [];

            quest.setQuestions(ids.map(id => ({ id, is_placeholder: true })));
            ans.setAnswers(response.data.answered_data || {});
            session.setInitialViolationCount(response.data.violation_count || 0);
            session.setIsSimulation(response.data.is_simulation || false);
            session.setInitialTime(response.data.remaining_seconds || 3600);

            if (response.data.absent_seconds > 0) syncAbsentSeconds(response.data.absent_seconds);
            if (response.data.remaining_seconds !== undefined) syncTime(response.data.remaining_seconds);
            if (response.data.session_token) localStorage.setItem('exam_session_token', response.data.session_token);

            session.startHeartbeat();
        } catch (error) {
            console.error("Exam initialization failed:", error);
            if (error.response?.status === 403) {
                toast.error(error.response.data.message || "Akses ditolak.");
                navigate('/');
            } else {
                toast.error("Gagal memuat sesi ujian.");
            }
        } finally {
            session.setLoading(false);
        }
    }, [navigate, syncAbsentSeconds, syncTime]);

    useEffect(() => {
        initExam();
        return () => {
            if (session.heartbeatIntervalRef.current) clearInterval(session.heartbeatIntervalRef.current);
            stopRecording();
        };
    }, [initExam, stopRecording]);

    const handleActualDownload = async () => {
        if (session.recordedBlob) await downloadRecording(session.recordedBlob);
        navigate('/exam/finished');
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
        recordedBlob: session.recordedBlob,
        isDownloadModalOpen: session.isDownloadModalOpen,
        setIsDownloadModalOpen: session.setIsDownloadModalOpen,
        handleOptionSelect: ans.handleOptionSelect,
        handleToggleFlag: () => quest.handleToggleFlag(ans.answers),
        handleAutoSubmit: session.handleAutoSubmit,
        handleDisqualified: session.handleDisqualified,
        handleActualDownload
    };
};