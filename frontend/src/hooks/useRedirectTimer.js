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
                        // Gunakan setTimeout untuk memastikan navigasi tidak bertabrakan dengan render cycle
                        setTimeout(() => navigate(targetPath), 0);
                        return 0;
                    }
                    return prev - 1;
                });
            }, 1000);
        }
        return () => {
            if (timer) clearInterval(timer);
        };
    }, [condition, navigate, targetPath]); // Kurangi depedensi seconds untuk mencegah reset tak terduga

    return seconds;
};
