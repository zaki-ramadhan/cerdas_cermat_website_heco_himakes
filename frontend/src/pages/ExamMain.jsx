import React, { useState, useCallback } from 'react';
import { useNavigate } from 'react-router';
import { Loader2 } from 'lucide-react';
import { toast } from 'react-toastify';

import { useAuth } from '@/context/AuthContext';
import { useExamTimer } from '@/hooks/useExamTimer';
import { useProctoring } from '@/hooks/useProctoring';
import { useMediaRecorder } from '@/hooks/useMediaRecorder';
import { useExamLogic } from '@/hooks/useExamLogic';
import { getCachedMaintenanceNotice } from '@/utils/maintenanceStatus';
import { getExamSimulationMode } from '@/utils/examSimulationMode';

import { useExamKeyboard } from './exam/hooks/useExamKeyboard';
import { useExamEvents } from './exam/hooks/useExamEvents';

import ExamHeader from './exam/components/ExamHeader';
import ExamModals from './exam/components/ExamModals';
import ExamQuestionCard from './exam/components/ExamQuestionCard';
import ExamProctoringCard from './exam/components/ExamProctoringCard';
import ExamNavigation from './exam/components/ExamNavigation';

const EXAM_RESUME_NOTICE_KEY = 'exam_resume_notice';

const ExamMain = () => {
    const { user } = useAuth();
    const navigate = useNavigate();

    const [isConfirmOpen, setIsConfirmOpen] = useState(false);
    const [confirmMessage, setConfirmMessage] = useState("");
    const [violationMessage, setViolationMessage] = useState("");
    const [violationCountDisplay, setViolationCountDisplay] = useState(0);
    const [isViolationModalOpen, setIsViolationModalOpen] = useState(false);
    const [storedDeviceType, setStoredDeviceType] = useState(() => {
        try {
            return JSON.parse(localStorage.getItem('exam_attempt') || '{}')?.device_type || 'desktop';
        } catch (e) {
            return 'desktop';
        }
    });
    const isMobileLimitedProctoring = storedDeviceType === 'mobile';

    const persistResumeNotice = React.useCallback((message, type = 'error') => {
        try {
            sessionStorage.setItem(EXAM_RESUME_NOTICE_KEY, JSON.stringify({ message, type }));
        } catch (e) { /* ignore storage errors */ }
    }, []);

    const { webcamRef, setScreenStream, registerWebcamStream, stopRecording, captureSnapshot, recordAndUploadClip, uploadEvidence } = useMediaRecorder(user);

    const examRef = React.useRef(null);
    const syncTimeRef = React.useRef(null);
    const syncAbsentSecondsRef = React.useRef(null);
    const absentSecondsRef = React.useRef(0);
    const screenShareEndHandlerRef = React.useRef(null);

    React.useEffect(() => {
        const screenStream = window.examScreenStream;
        const screenTrack = screenStream?.getVideoTracks?.()?.[0] || null;

        if (screenStream && screenTrack) {
            setScreenStream(screenStream);

            const handleScreenShareEnded = () => {
                const currentExam = examRef.current;
                const isFinalExamState = !currentExam
                    || currentExam.isExamComplete
                    || currentExam.submitting
                    || currentExam.isDisqualified
                    || !!currentExam.queuedFinishState;

                if (isFinalExamState) {
                    return;
                }

                const message = "Berbagi layar berhenti. Aktifkan ulang berbagi layar untuk melanjutkan sesi ujian.";
                persistResumeNotice(message);
                try {
                    sessionStorage.setItem('exam_resume_required', '1');
                } catch (e) { /* ignore storage errors */ }
                toast.error(message, { autoClose: 3500 });
                setTimeout(() => navigate('/exam/prep'), 1200);
            };

            screenShareEndHandlerRef.current = handleScreenShareEnded;
            screenTrack.onended = handleScreenShareEnded;
        } else if (!isMobileLimitedProctoring && !import.meta.env.DEV) {
            const message = "Layar tidak dibagikan. Silakan aktifkan ulang berbagi layar untuk melanjutkan sesi ujian.";
            persistResumeNotice(message);
            try {
                sessionStorage.setItem('exam_resume_required', '1');
            } catch (e) { /* ignore storage errors */ }
            toast.error(message);
            setTimeout(() => navigate('/exam/prep'), 3000);
        }

        return () => {
            if (screenTrack && screenTrack.onended === screenShareEndHandlerRef.current) {
                screenTrack.onended = null;
            }
            screenShareEndHandlerRef.current = null;
        };
    }, [setScreenStream, navigate, isMobileLimitedProctoring, persistResumeNotice]);

    const handleSyncTime = React.useCallback((t) => syncTimeRef.current?.(t), []);
    const handleSyncAbsentSeconds = React.useCallback((s) => syncAbsentSecondsRef.current?.(s), []);

    const exam = useExamLogic({
        user, navigate, stopRecording, uploadEvidence,
        syncTime: handleSyncTime,
        syncAbsentSeconds: handleSyncAbsentSeconds,
        isViolationModalOpen,
        getAbsentSeconds: () => absentSecondsRef.current
    });
    React.useEffect(() => {
        try {
            const latestDeviceType = JSON.parse(localStorage.getItem('exam_attempt') || '{}')?.device_type || 'desktop';
            setStoredDeviceType(latestDeviceType);
        } catch (e) { /* ignore storage errors */ }
    }, [exam.loading]);

    React.useEffect(() => {
        examRef.current = exam;
    }, [exam]);

    React.useEffect(() => {
        if (!exam.isExamComplete && !exam.submitting && !exam.isDisqualified && !exam.queuedFinishState) {
            return;
        }

        const screenTrack = window.examScreenStream?.getVideoTracks?.()?.[0] || null;
        if (screenTrack && screenTrack.onended === screenShareEndHandlerRef.current) {
            screenTrack.onended = null;
        }
    }, [exam.isExamComplete, exam.submitting, exam.isDisqualified, exam.queuedFinishState]);

    const { timeLeft, formatTime, syncTime } = useExamTimer(3600, true, () => examRef.current?.handleAutoSubmit());
    const simulationMode = React.useMemo(() => getExamSimulationMode(exam.isSimulation), [exam.isSimulation]);

    const isProctoringActive = !exam.isExamComplete && !exam.submitting && !exam.isDisqualified && simulationMode.isProctoringEnabled;

    const { isFullScreen, requestFullscreen, absentSeconds, syncAbsentSeconds, logEventWithMedia, registerManualViolation } = useProctoring(
        isProctoringActive,
        () => examRef.current?.handleDisqualified(),
        (msg, count) => {
            setIsConfirmOpen(false);
            setTimeout(() => {
                setViolationMessage(msg);
                setViolationCountDisplay(count);
                setIsViolationModalOpen(true);
            }, 100);
        },
        exam.initialViolationCount,
        captureSnapshot,
        async (eventType) => {
            if (!isProctoringActive || !simulationMode.shouldCaptureEvidence) return;
            await recordAndUploadClip({ reason: eventType });
        },
        { requiresFullscreen: !isMobileLimitedProctoring, isMobileLimitedProctoring }
    );

    React.useEffect(() => {
        absentSecondsRef.current = absentSeconds;
    }, [absentSeconds]);

    React.useEffect(() => {
        syncTimeRef.current = syncTime;
        syncAbsentSecondsRef.current = syncAbsentSeconds;
    }, [syncTime, syncAbsentSeconds]);

    const {
        isOffline,
        offlineSeconds,
        offlineGraceSeconds,
        offlineGraceRemaining,
        hasOfflineGraceExpired
    } = useExamEvents({ exam, isMobileLimitedProctoring, logEventWithMedia });

    const isOfflineLockOpen =
        !exam.isDisqualified &&
        !exam.isExamComplete &&
        (isOffline || !!exam.queuedFinishState);

    const [maintenanceNotice, setMaintenanceNotice] = useState(() => getCachedMaintenanceNotice());

    React.useEffect(() => {
        const handle = (e) => {
            const d = e?.detail || {};
            const isMaint = !!d.is_maintenance;
            const remaining = Number.isFinite(Number(d.remaining_countdown)) ? Number(d.remaining_countdown) : 0;
            const duration = d.maintenance_duration || null;

            if (!isMaint) {
                setMaintenanceNotice({ mode: null, remaining: 0, duration: null });
                return;
            }

            setMaintenanceNotice({
                mode: remaining > 0 ? 'countdown' : 'active',
                remaining,
                duration
            });
        };

        window.addEventListener('system-status', handle);
        return () => window.removeEventListener('system-status', handle);
    }, []);

    React.useEffect(() => {
        if (maintenanceNotice.mode !== 'countdown') return;
        if (maintenanceNotice.remaining <= 0) return;

        const t = setInterval(() => {
            setMaintenanceNotice((prev) => {
                if (prev.mode !== 'countdown') return prev;
                const next = Math.max(0, (prev.remaining || 0) - 1);
                return next === 0 ? { ...prev, mode: 'active', remaining: 0 } : { ...prev, remaining: next };
            });
        }, 1000);

        return () => clearInterval(t);
    }, [maintenanceNotice.mode, maintenanceNotice.remaining]);

    const handleManualSubmit = useCallback(() => {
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
    }, [exam.questions.length, exam.answers, exam.flagged, formatTime, timeLeft]);

    useExamKeyboard({
        exam,
        isConfirmOpen,
        isViolationModalOpen,
        isLowLightLockOpen: false,
        isOfflineLockOpen,
        handleManualSubmit,
        onScreenshotAttempt: !isMobileLimitedProctoring && simulationMode.isProctoringEnabled
            ? () => {
                registerManualViolation?.(
                    'print_screen_attempt',
                    'Percobaan screenshot terdeteksi!',
                    'high',
                    { requestVideo: true }
                );
            }
            : null,
    });

    if (exam.loading) return (
        <div className="h-screen flex flex-col items-center justify-center bg-slate-50 gap-4">
            <Loader2 className="w-10 h-10 text-blue-600 animate-spin" />
            <p className="text-slate-500 font-medium animate-pulse">Menyiapkan lembar ujian...</p>
        </div>
    );

    return (
        <div className="min-h-screen bg-slate-50 flex flex-col font-sans text-slate-800 relative overflow-hidden select-none">
            {simulationMode.bannerMessage && (
                <div className={`${simulationMode.bannerVariant === 'warning' ? 'bg-amber-500' : 'bg-red-500'} text-white text-xs font-semibold py-1 text-center shadow-sm z-[100] animate-pulse`}>
                    {simulationMode.bannerMessage}
                </div>
            )}

            {maintenanceNotice.mode && (
                <div className="bg-amber-500 text-white text-xs font-semibold py-1.5 text-center shadow-sm z-[99]">
                    {maintenanceNotice.mode === 'countdown'
                        ? `Pemeliharaan sistem akan dimulai dalam ${maintenanceNotice.remaining} detik. Ujian ini tetap bisa dilanjutkan, mohon jangan refresh atau keluar agar sesi tetap stabil.`
                        : `Mode pemeliharaan sistem sedang aktif. Sesi yang sedang berjalan tetap dapat dilanjutkan, mohon tetap di halaman ini sampai ujian selesai.`}
                    {maintenanceNotice.duration ? ` (Estimasi: ${maintenanceNotice.duration})` : ""}
                </div>
            )}

            <ExamModals
                isViolationModalOpen={isViolationModalOpen}
                isDisqualified={exam.isDisqualified}
                absentSeconds={absentSeconds}
                violationCountDisplay={violationCountDisplay}
                violationMessage={violationMessage}
                isLowLightLockOpen={false}
                isOfflineLockOpen={isOfflineLockOpen}
                offlineSeconds={offlineSeconds}
                offlineGraceSeconds={offlineGraceSeconds}
                offlineGraceRemaining={offlineGraceRemaining}
                hasOfflineGraceExpired={hasOfflineGraceExpired}
                queuedFinishState={exam.queuedFinishState}
                onViolationAcknowledge={exam.isDisqualified ? () => navigate('/') : () => {
                    setIsViolationModalOpen(false);
                    if (exam.resetAbsentTimer) exam.resetAbsentTimer();
                    if (!isMobileLimitedProctoring) {
                        setTimeout(() => requestFullscreen(), 100);
                    }
                }}
                isConfirmOpen={isConfirmOpen}
                setIsConfirmOpen={setIsConfirmOpen}
                confirmMessage={confirmMessage}
                onAutoSubmit={exam.handleAutoSubmit}
                isDownloadModalOpen={false}
                onDownloadCancel={() => {}}
                onDownloadConfirm={() => {}}
                shouldShowAbsentViolation={simulationMode.shouldEnforceAbsenceRules}
            />

            <ExamHeader
                syncStatus={exam.syncStatus}
                isOffline={isOffline}
                isFullScreen={isFullScreen}
                requestFullscreen={requestFullscreen}
                requiresFullscreen={!isMobileLimitedProctoring}
                timeLeft={timeLeft}
                formatTime={formatTime}
                loading={exam.loading}
            />

            <div className="flex-1 max-w-[1600px] mx-auto w-full p-3 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 relative">
                <div className="lg:col-span-9 min-w-0 flex flex-col h-full">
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
                <div className="lg:col-span-3 flex flex-col gap-4 sm:gap-6 h-fit sticky top-24">
                    <ExamProctoringCard
                        webcamRef={webcamRef}
                        onUserMedia={isProctoringActive ? registerWebcamStream : undefined}
                        onMediaTrackInterrupted={isMobileLimitedProctoring ? (kind) => {
                            const eventType = kind === 'microphone' ? 'mobile_microphone_interrupted' : 'mobile_camera_interrupted';
                            logEventWithMedia(eventType, 'warning', {
                                message: kind === 'microphone'
                                    ? 'Mikrofon perangkat mobile terputus atau dinonaktifkan.'
                                    : 'Kamera perangkat mobile terputus atau dinonaktifkan.',
                            });
                        } : undefined}
                        user={user}
                        simulationMode={simulationMode}
                        isMobileLimitedProctoring={isMobileLimitedProctoring}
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
