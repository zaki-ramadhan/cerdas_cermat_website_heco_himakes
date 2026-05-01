import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router';

export const useRedirectTimer = (initialSeconds, targetPath, condition = true) => {
    const [seconds, setSeconds] = useState(initialSeconds);
    const navigate = useNavigate();

    useEffect(() => {
        setSeconds(initialSeconds);
    }, [initialSeconds]);

    useEffect(() => {
        if (!condition) return undefined;

        let timer;
        timer = setInterval(() => {
            setSeconds(prev => {
                if (prev <= 1) {
                    clearInterval(timer);
                    setTimeout(() => navigate(targetPath), 0);
                    return 0;
                }
                return prev - 1;
            });
        }, 1000);
        return () => {
            if (timer) clearInterval(timer);
        };
    }, [condition, navigate, targetPath]);

    return seconds;
};
