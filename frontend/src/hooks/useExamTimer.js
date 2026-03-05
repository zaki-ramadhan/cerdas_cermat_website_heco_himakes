import { useState, useEffect, useRef } from 'react';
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
                    
                    const thresholds = [
                        { time: 900, label: '15 Menit' }, 
                        { time: 300, label: '5 Menit' }, 
                        { time: 60, label: '1 Menit' }
                    ];

                    thresholds.forEach(t => {
                        if (nextTime === t.time && !notifiedThresholds.current.has(t.time)) {
            if (t) {
                toast.warn(
                    `Peringatan!\nWaktu ujian tersisa ${t.label}.`, 
                    {
                        toastId: `time-alert-${timeLeft}`,
                        position: "top-center",
                        autoClose: 5000,
                        style: { whiteSpace: 'pre-line' }
                    }
                );
            }
                            notifiedThresholds.current.add(t.time);
                        }
                    });

                    if (nextTime <= 0) {
                        clearInterval(interval);
                        onTimeUp();
                        return 0;
                    }
                    return nextTime;
                });
            }, 1000);
            return () => clearInterval(interval);
        }
    }, [isActive, onTimeUp, timeLeft]);

    const formatTime = (seconds) => {
        const h = Math.floor(seconds / 3600);
        const m = Math.floor((seconds % 3600) / 60);
        const s = seconds % 60;
        return `${h}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
    };

    const syncTime = (seconds) => {
        if (typeof seconds === 'number' && seconds >= 0) {
            setTimeLeft(seconds);
        }
    };

    return { timeLeft, formatTime, syncTime };
};
