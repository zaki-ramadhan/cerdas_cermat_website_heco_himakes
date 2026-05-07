import { useState, useEffect, useRef } from 'react';
import { toast } from 'react-toastify';

export const EXAM_OFFLINE_GRACE_SECONDS = 45;

export const useExamEvents = ({ exam, isMobileLimitedProctoring = false, logEventWithMedia = null }) => {
    const {
        isSavingAnswer,
        submitting,
        queuedFinishState,
        isExamComplete,
        isDisqualified,
        handleForcedSubmit,
    } = exam;
    const [isOffline, setIsOffline] = useState(!navigator.onLine);
    const [offlineSeconds, setOfflineSeconds] = useState(0);
    const offlineSinceRef = useRef(null);
    const timerRef = useRef(null);
    const lastOfflineDurationRef = useRef(0);
    const graceHandledRef = useRef(false);

    useEffect(() => {
        const handleBeforeUnload = (e) => {
            if (isSavingAnswer || submitting || queuedFinishState) {
                e.preventDefault();
                e.returnValue = '';
            }
        };
        window.addEventListener('beforeunload', handleBeforeUnload);
        return () => window.removeEventListener('beforeunload', handleBeforeUnload);
    }, [isSavingAnswer, submitting, queuedFinishState]);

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

    useEffect(() => {
        if (!isOffline) {
            const lastOfflineDuration = lastOfflineDurationRef.current;
            if (lastOfflineDuration > 0 && !isExamComplete && !isDisqualified) {
                if (isMobileLimitedProctoring && typeof logEventWithMedia === 'function') {
                    logEventWithMedia('mobile_reconnect', 'info', {
                        message: 'Koneksi perangkat mobile kembali tersambung.',
                        offline_seconds: lastOfflineDuration,
                    });
                }

                if (graceHandledRef.current || queuedFinishState?.status === 'forced_submitted') {
                    toast.info('Koneksi kembali. Ujian sedang diselesaikan otomatis oleh sistem.', {
                        toastId: 'exam-offline-restored-autosubmit',
                        autoClose: 3500
                    });
                } else {
                    toast.success('Koneksi kembali. Anda bisa melanjutkan ujian.', {
                        toastId: 'exam-offline-restored',
                        autoClose: 2500
                    });
                }
            }

            offlineSinceRef.current = null;
            setTimeout(() => setOfflineSeconds(0), 0);
            lastOfflineDurationRef.current = 0;
            graceHandledRef.current = false;
            if (timerRef.current) {
                clearInterval(timerRef.current);
                timerRef.current = null;
            }
            return;
        }

        if (!offlineSinceRef.current) offlineSinceRef.current = Date.now();
        const updateOfflineSeconds = () => {
            const since = offlineSinceRef.current || Date.now();
            const next = Math.floor((Date.now() - since) / 1000);
            lastOfflineDurationRef.current = next;
            setOfflineSeconds(next);
        };

        updateOfflineSeconds();

        if (timerRef.current) clearInterval(timerRef.current);
        timerRef.current = setInterval(() => {
            updateOfflineSeconds();
        }, 1000);

        return () => {
            if (timerRef.current) {
                clearInterval(timerRef.current);
                timerRef.current = null;
            }
        };
    }, [isOffline, isExamComplete, isDisqualified, queuedFinishState, isMobileLimitedProctoring, logEventWithMedia]);

    useEffect(() => {
        if (
            !isOffline ||
            graceHandledRef.current ||
            isExamComplete ||
            isDisqualified ||
            submitting ||
            queuedFinishState
        ) {
            return;
        }

        if (offlineSeconds < EXAM_OFFLINE_GRACE_SECONDS) return;

        graceHandledRef.current = true;
        toast.error(`Koneksi terputus lebih dari ${EXAM_OFFLINE_GRACE_SECONDS} detik. Ujian akan diselesaikan otomatis saat koneksi kembali.`, {
            toastId: 'exam-offline-grace-expired',
            autoClose: 5000
        });
        handleForcedSubmit?.({
            reason: 'offline_grace_timeout',
            offlineSeconds
        });
    }, [
        isOffline,
        offlineSeconds,
        isExamComplete,
        isDisqualified,
        submitting,
        queuedFinishState,
        handleForcedSubmit
    ]);

    return {
        isOffline,
        offlineSeconds,
        offlineGraceSeconds: EXAM_OFFLINE_GRACE_SECONDS,
        offlineGraceRemaining: Math.max(0, EXAM_OFFLINE_GRACE_SECONDS - offlineSeconds),
        hasOfflineGraceExpired: offlineSeconds >= EXAM_OFFLINE_GRACE_SECONDS
    };
};
