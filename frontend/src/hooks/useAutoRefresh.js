import { useState, useEffect } from 'react';
import { toast } from 'react-toastify';

export const useAutoRefresh = (fetchData, defaultInterval = 15) => {
    const [isAutoRefresh, setIsAutoRefresh] = useState(false);
    const [countdown, setCountdown] = useState(defaultInterval);

    useEffect(() => {
        let interval;
        if (isAutoRefresh) {
            interval = setInterval(() => {
                setCountdown(prev => {
                    if (prev <= 1) {
                        fetchData();
                        return defaultInterval;
                    }
                    return prev - 1;
                });
            }, 1000);
        } else {
            setCountdown(defaultInterval);
        }
        return () => clearInterval(interval);
    }, [isAutoRefresh, fetchData, defaultInterval]);

    const toggleAutoRefresh = () => {
        setIsAutoRefresh(!isAutoRefresh);
    };

    return { isAutoRefresh, countdown, toggleAutoRefresh };
};
