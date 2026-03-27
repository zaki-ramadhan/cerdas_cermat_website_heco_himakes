import { useState, useEffect } from 'react';

export const useExamEvents = ({ exam, navigate }) => {
    const [isOffline, setIsOffline] = useState(!navigator.onLine);
    const [disqualifiedExitTimer, setDisqualifiedExitTimer] = useState(15);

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
        let interval;
        if (exam.isDisqualified && disqualifiedExitTimer > 0) {
            interval = setInterval(() => {
                setDisqualifiedExitTimer(prev => prev - 1);
            }, 1000);
        }
        return () => clearInterval(interval);
    }, [exam.isDisqualified]);

    useEffect(() => {
        if (exam.isDisqualified && disqualifiedExitTimer <= 0) {
            navigate('/exam/finished');
        }
    }, [exam.isDisqualified, disqualifiedExitTimer, navigate]);

    return { isOffline, disqualifiedExitTimer };
};