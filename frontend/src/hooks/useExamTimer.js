import { useState, useEffect, useRef, useCallback } from 'react';
import { toast } from 'react-toastify';

export const useExamTimer = (initialTime, isActive, onTimeUp) => {
    const [timeLeft, setTimeLeft] = useState(initialTime);
    const notifiedThresholds = useRef(new Set());

    useEffect(() => {
        notifiedThresholds.current.clear();
    }, [initialTime]);

    useEffect(() => {
        if (!isActive) return undefined;

        const interval = setInterval(() => {
            setTimeLeft((prev) => {
                if (prev <= 0) {
                    clearInterval(interval);
                    return 0;
                }

                const nextTime = prev - 1;
                const thresholds = [
                    { time: 900, label: '15 menit', level: 'info' },
                    { time: 300, label: '5 menit', level: 'warning' },
                    { time: 60, label: '1 menit', level: 'error' }
                ];

                thresholds.forEach((threshold) => {
                    if (nextTime === threshold.time && !notifiedThresholds.current.has(threshold.time) && threshold.time > 0) {
                        const message = `Sisa waktu ujian Anda tinggal ${threshold.label}.`;
                        const options = {
                            toastId: `time-alert-${threshold.time}`,
                            position: "top-center",
                            autoClose: threshold.time <= 60 ? 6000 : 5000,
                        };

                        if (threshold.level === 'error') {
                            toast.error(message, options);
                        } else if (threshold.level === 'warning') {
                            toast.warning(message, options);
                        } else {
                            toast.info(message, options);
                        }

                        notifiedThresholds.current.add(threshold.time);
                    }
                });

                return nextTime <= 0 ? 0 : nextTime;
            });
        }, 1000);

        return () => clearInterval(interval);
    }, [isActive, initialTime]);

    useEffect(() => {
        if (timeLeft <= 0 && isActive) {
            onTimeUp();
        }
    }, [timeLeft, isActive, onTimeUp]);

    const formatTime = useCallback((seconds) => {
        const h = Math.floor(seconds / 3600);
        const m = Math.floor((seconds % 3600) / 60);
        const s = seconds % 60;
        return `${h}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
    }, []);

    const syncTime = useCallback((seconds) => {
        if (typeof seconds === 'number' && seconds >= 0) {
            setTimeLeft(seconds);
        }
    }, []);

    return { timeLeft, formatTime, syncTime };
};
