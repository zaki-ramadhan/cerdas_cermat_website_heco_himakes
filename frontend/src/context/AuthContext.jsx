import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { toast } from 'react-toastify';

import api from '@/api/axios';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const [isSessionExpired, setIsSessionExpired] = useState(false);
    const isLoggingOut = useRef(false);

    const login = async (email, password) => {
        const response = await api.post('/login', { email, password });
        localStorage.setItem('token', response.data.access_token);
        setUser(response.data.user);
        return response.data;
    };

    const register = async (userData) => {
        const response = await api.post('/register', userData);
        return response.data;
    };

    const logout = async () => {
        isLoggingOut.current = true;
        try {
            await api.post('/logout');
        } catch (err) {
            console.error('Logout error:', err);
        } finally {
            localStorage.removeItem('token');
            setUser(null);
            setIsSessionExpired(false);
            toast.info(<div className="text-left text-sm font-medium">Anda telah keluar dari sistem.</div>);
            setTimeout(() => { isLoggingOut.current = false; }, 500);
        }
    };

    const forceLogout = () => {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        localStorage.removeItem('exam_attempt');
        setUser(null);
        setIsSessionExpired(false);
    };

    const checkAuth = async () => {
        const token = localStorage.getItem('token');
        if (!token) {
            setUser(null);
            setLoading(false);
            return;
        }

        try {
            const response = await api.get('/me');
            setUser(response.data);
        } catch (error) {
            // Jika error 401, event listener di bawah akan menangkapnya.
            // Jangan langsung null-kan user di sini agar UI tidak flicker sebelum modal muncul.
            if (error.response?.status !== 401) {
                localStorage.removeItem('token');
                setUser(null);
            }
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        checkAuth();

        const handleSessionExpired = () => {
            if (isLoggingOut.current) return;
            setIsSessionExpired(true);
        };

        window.addEventListener('session-expired', handleSessionExpired);

        return () => {
            window.removeEventListener('session-expired', handleSessionExpired);
        };
    }, []);

    return (
        <AuthContext.Provider value={{ user, login, register, logout, forceLogout, loading, checkAuth, isSessionExpired }}>
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => useContext(AuthContext);
