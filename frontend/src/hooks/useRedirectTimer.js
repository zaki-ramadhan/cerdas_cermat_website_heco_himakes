import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router';

export const useRedirectTimer = (initialSeconds, targetPath, condition = true) => {
    const [seconds, setSeconds] = useState(initialSeconds);
    const navigate = useNavigate();

    useEffect(() => {
        let timer;
        if (condition && seconds > 0) {
            timer = setInterval(() => {
                setSeconds(prev => {
                    if (prev <= 1) {
                        clearInterval(timer);
                        navigate(targetPath);
                        return 0;
                    }
                    return prev - 1;
                });
            }, 1000);
        }
        return () => clearInterval(timer);
    }, [condition, seconds, navigate, targetPath]);

    return seconds;
};
