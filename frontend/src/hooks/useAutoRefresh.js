import { useState, useEffect, useRef } from 'react';

export const useAutoRefresh = (fetchData, defaultInterval = 15) => {
    const [isAutoRefresh, setIsAutoRefresh] = useState(false);
    const [countdown, setCountdown] = useState(defaultInterval);
    const fetchDataRef = useRef(fetchData);

    useEffect(() => {
        fetchDataRef.current = fetchData;
    }, [fetchData]);

    useEffect(() => {
        let interval;
        if (isAutoRefresh) {
            interval = setInterval(() => {
                setCountdown(prev => {
                    if (prev <= 1) {
                        fetchDataRef.current();
                        return defaultInterval;
                    }
                    return prev - 1;
                });
            }, 1000);
        } else {
            setCountdown(defaultInterval);
        }
        return () => clearInterval(interval);
    }, [isAutoRefresh, defaultInterval]);

    const toggleAutoRefresh = () => {
        setIsAutoRefresh(prev => !prev);
    };

    return { isAutoRefresh, countdown, toggleAutoRefresh };
};
