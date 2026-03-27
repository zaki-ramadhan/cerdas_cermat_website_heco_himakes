import { useState, useEffect, useRef, useCallback } from 'react';
import { toast } from 'react-toastify';

export const useExamTimer = (initialTime, isActive, onTimeUp) => {
    const [timeLeft, setTimeLeft] = useState(initialTime);
    const notifiedThresholds = useRef(new Set());

    useEffect(() => {
        setTimeLeft(initialTime);
    }, [initialTime]);

    useEffect(() => {
        if (timeLeft > 0 && isActive) {
            const interval = setInterval(() => {
                setTimeLeft(prev => {
                    const nextTime = prev - 1;
                    
                    const midTime = Math.floor(initialTime / 2);
                    const warningTime = Math.floor(initialTime * 0.15);

                    const thresholds = [
                        { time: midTime, label: '50% (Setengah Waktu)' }, 
                        { time: warningTime, label: '15% (Waktu Hampir Habis)' }, 
                        { time: 300, label: '5 Menit' }, 
                        { time: 60, label: '1 Menit' }
                    ];

                    thresholds.forEach(t => {
                        if (nextTime === t.time && !notifiedThresholds.current.has(t.time) && t.time > 0) {
                            toast.warn(
                                `Peringatan Waktu!\nSisa waktu ujian Anda tinggal ${t.label}.`, 
                                {
                                    toastId: `time-alert-${t.time}`,
                                    position: "top-center",
                                    autoClose: 5000,
                                    style: { whiteSpace: 'pre-line' }
                                }
                            );
                            notifiedThresholds.current.add(t.time);
                        }
                    });

                    if (nextTime <= 0) {
                        clearInterval(interval);
                        return 0;
                    }
                    return nextTime;
                });
            }, 1000);
            return () => clearInterval(interval);
        }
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
