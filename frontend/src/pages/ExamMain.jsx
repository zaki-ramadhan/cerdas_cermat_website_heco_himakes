/* eslint-disable no-unused-vars */
import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router';
import { Loader2 } from 'lucide-react';

import { useAuth } from '@/context/AuthContext';
import { useExamTimer } from '@/hooks/useExamTimer';
import { useProctoring } from '@/hooks/useProctoring';
import { useMediaRecorder } from '@/hooks/useMediaRecorder';
import { useExamLogic } from '@/hooks/useExamLogic';

import ExamHeader from './exam/components/ExamHeader';
import ExamModals from './exam/components/ExamModals';
import ExamQuestionCard from './exam/components/ExamQuestionCard';
import ExamProctoringCard from './exam/components/ExamProctoringCard';
import ExamNavigation from './exam/components/ExamNavigation';

const ExamMain = () => {
    const { user } = useAuth();
    const navigate = useNavigate();

    const [isOffline, setIsOffline] = useState(!navigator.onLine);
    const [isConfirmOpen, setIsConfirmOpen] = useState(false);
    const [confirmMessage, setConfirmMessage] = useState("");
    const [violationMessage, setViolationMessage] = useState("");
    const [violationCountDisplay, setViolationCountDisplay] = useState(0);
    const [isViolationModalOpen, setIsViolationModalOpen] = useState(false);
    const [disqualifiedExitTimer, setDisqualifiedExitTimer] = useState(15);

    const {
        webcamRef,
        startRecording,
        stopRecording,
        captureSnapshot,
        uploadEvidence,
        downloadRecording
    } = useMediaRecorder(user);

    const { timeLeft, formatTime, syncTime } = useExamTimer(3600, true, () => exam.handleAutoSubmit());

    const { isFullScreen, requestFullscreen, absentSeconds, syncAbsentSeconds } = useProctoring(
        true,
        () => exam.handleDisqualified(),
        (msg, count) => {
            setIsConfirmOpen(false);
            setTimeout(() => {
                setViolationMessage(msg);
                setViolationCountDisplay(count);
                setIsViolationModalOpen(true);
            }, 100);
        },
        0,
        captureSnapshot
    );

    const exam = useExamLogic({
        user,
        navigate,
        stopRecording,
        uploadEvidence,
        downloadRecording,
        syncTime,
        syncAbsentSeconds,
        isViolationModalOpen,
        absentSeconds
    });

    useEffect(() => {
        const handleBeforeUnload = (e) => {
            if (exam.isSavingAnswer || exam.submitting) {
                e.preventDefault();
                e.returnValue = '';
            }
        };
        window.addEventListener('beforeunload', handleBeforeUnload);
        return () => window.removeEventListener('beforeunload', handleBeforeUnload);
    }, [exam.isSavingAnswer, exam.submitting]);

    useEffect(() => {
        const handleKeyDown = (e) => {
            if (exam.loading || exam.submitting || exam.isDisqualified || isConfirmOpen || isViolationModalOpen || exam.isDownloadModalOpen) return;
            const key = e.key.toLowerCase();

            if (key === 'arrowright' || key === 'enter') {
                e.preventDefault();
                if (exam.currentIdx < exam.questions.length - 1) {
                    exam.setCurrentIdx(prev => prev + 1);
                } else if (key === 'enter') {
                    handleManualSubmit();
                }
            } else if (key === 'arrowleft') {
                e.preventDefault();
                if (exam.currentIdx > 0) {
                    exam.setCurrentIdx(prev => prev - 1);
                }
            } else if (key === ' ') {
                e.preventDefault();
                exam.handleToggleFlag();
            } else if (['a', 'b', 'c', 'd'].includes(key) && exam.currentQuestion?.options) {
                const mapKeyToIdx = { 'a': 0, 'b': 1, 'c': 2, 'd': 3 };
                const optIdx = mapKeyToIdx[key];
                if (exam.currentQuestion.options[optIdx]) exam.handleOptionSelect(exam.currentQuestion.id, exam.currentQuestion.options[optIdx].id);
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [exam, isConfirmOpen, isViolationModalOpen]);

    useEffect(() => {
        let interval;
        if (exam.isDisqualified && disqualifiedExitTimer > 0) {
            interval = setInterval(() => {
                setDisqualifiedExitTimer(prev => {
                    if (prev <= 1) { navigate('/exam/finished'); return 0; }
                    return prev - 1;
                });
            }, 1000);
        }
        return () => clearInterval(interval);
    }, [exam.isDisqualified, disqualifiedExitTimer, navigate]);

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

    const handleManualSubmit = () => {
        const total = exam.questions.length;
        const answeredCount = Object.keys(exam.answers).length;
        const flaggedCount = Object.values(exam.flagged).filter(Boolean).length;
        const emptyCount = total - answeredCount;

        setConfirmMessage({
            top: `Waktu Anda masih tersisa ${formatTime(timeLeft)}.`,
            list: [
                emptyCount > 0 ? `${emptyCount} soal belum dijawab` : "Semua soal telah dijawab",
                flaggedCount > 0 ? `${flaggedCount} soal masih ragu-ragu` : null
            ].filter(Boolean),
            bottom: "Yakin ingin menyelesaikan ujian sekarang?"
        });
        setIsConfirmOpen(true);
    };

    if (exam.loading) return (
        <div className="h-screen flex flex-col items-center justify-center bg-slate-50 gap-4">
            <Loader2 className="w-10 h-10 text-blue-600 animate-spin" />
            <p className="text-slate-500 font-medium animate-pulse">Menyiapkan lembar ujian...</p>
        </div>
    );

    return (
        <div className="min-h-screen bg-slate-50 flex flex-col font-sans text-slate-800 relative overflow-hidden select-none">
            {exam.isSimulation && (
                <div className="bg-amber-500 text-white text-[10px] font-black uppercase tracking-[0.2em] py-1 text-center shadow-sm z-[100] animate-pulse">
                    Mode Simulasi Aktif - Data Pengawasan Tidak Direkam
                </div>
            )}
            
            <ExamModals
                isViolationModalOpen={isViolationModalOpen}
                isDisqualified={exam.isDisqualified}
                absentSeconds={absentSeconds}
                violationCountDisplay={violationCountDisplay}
                violationMessage={violationMessage}
                onViolationAcknowledge={exam.isDisqualified ? () => navigate('/exam/finished') : () => { setIsViolationModalOpen(false); requestFullscreen(); }}
                disqualifiedExitTimer={disqualifiedExitTimer}
                isConfirmOpen={isConfirmOpen}
                setIsConfirmOpen={setIsConfirmOpen}
                confirmMessage={confirmMessage}
                onAutoSubmit={exam.handleAutoSubmit}
                isDownloadModalOpen={exam.isDownloadModalOpen}
                onDownloadCancel={() => navigate('/exam/finished')}
                onDownloadConfirm={exam.handleActualDownload}
            />

            <ExamHeader
                syncStatus={exam.syncStatus}
                isOffline={isOffline}
                isFullScreen={isFullScreen}
                requestFullscreen={requestFullscreen}
                timeLeft={timeLeft}
                formatTime={formatTime}
                loading={exam.loading}
            />

            <div className="flex-1 max-w-[1600px] mx-auto w-full p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 relative">
                <div className="lg:col-span-9 flex flex-col h-full">
                    <ExamQuestionCard
                        currentQuestion={exam.currentQuestion}
                        currentIdx={exam.currentIdx}
                        totalQuestions={exam.questions.length}
                        fetchingQuestion={exam.fetchingQuestion}
                        answers={exam.answers}
                        flagged={exam.flagged}
                        isSavingAnswer={exam.isSavingAnswer}
                        onOptionSelect={exam.handleOptionSelect}
                        onToggleFlag={exam.handleToggleFlag}
                        onPrev={() => exam.setCurrentIdx(p => Math.max(0, p - 1))}
                        onNext={() => exam.setCurrentIdx(p => Math.min(exam.questions.length - 1, p + 1))}
                        onFinish={handleManualSubmit}
                    />
                </div>
                <div className="lg:col-span-3 flex flex-col gap-6 h-fit sticky top-24">
                    <ExamProctoringCard
                        webcamRef={webcamRef}
                        startRecording={startRecording}
                        user={user}
                    />
                    <ExamNavigation
                        questions={exam.questions}
                        currentIdx={exam.currentIdx}
                        setCurrentIdx={exam.setCurrentIdx}
                        answers={exam.answers}
                        flagged={exam.flagged}
                    />
                </div>
            </div>
        </div>
    );
};

export default ExamMain;
