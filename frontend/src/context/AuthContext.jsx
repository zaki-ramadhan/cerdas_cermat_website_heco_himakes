import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { toast } from 'react-toastify';

import api from '@/api/axios';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const [isSessionExpired, setIsSessionExpired] = useState(false);
    const isLoggingOut = useRef(false);
    const lastActivityRef = useRef(Date.now());

    const login = async (email, password) => {
        const response = await api.post('/login', { email, password });
        localStorage.setItem('token', response.data.access_token);
        setUser(response.data.user);
        lastActivityRef.current = Date.now();
        return response.data;
    };

    const register = async (userData) => {
        const response = await api.post('/register', userData);
        return response.data;
    };

    const logout = async () => {
        if (isLoggingOut.current) return;
        isLoggingOut.current = true;
        
        // Cegah modal muncul saat logout manual
        setIsSessionExpired(false);

        // Gunakan toast loading untuk feedback yang lebih baik
        const toastId = toast.loading("Sedang mengeluarkan akun...");

        try {
            await api.post('/logout');
            
            // Update toast ke sukses jika berhasil
            toast.update(toastId, { 
                render: "Berhasil keluar. Sampai jumpa!", 
                type: "success", 
                isLoading: false,
                autoClose: 2000 
            });
        } catch (err) {
            console.error('Logout error:', err);
            
            // Jika error network, tetap keluarkan di sisi client tapi beri info
            toast.update(toastId, { 
                render: "Anda telah keluar dari sistem.", 
                type: "info", 
                isLoading: false,
                autoClose: 2000 
            });
        } finally {
            localStorage.removeItem('token');
            localStorage.removeItem('exam_attempt');
            setUser(null);
            setIsSessionExpired(false); // Pastikan lagi false setelah semua proses
            
            // Beri sedikit jeda sebelum mengizinkan klik lagi (mencegah double click)
            setTimeout(() => { isLoggingOut.current = false; }, 1000);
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
            const userData = response.data;
            setUser(userData);
            lastActivityRef.current = Date.now();
            return userData;
        } catch (error) {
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
            setUser(null); // Segera kosongkan user state
            setIsSessionExpired(true);
        };

        const updateActivity = () => {
            lastActivityRef.current = Date.now();
        };

        // Sliding Window: Listen for user interactions
        window.addEventListener('mousedown', updateActivity);
        window.addEventListener('keydown', updateActivity);
        window.addEventListener('scroll', updateActivity);
        window.addEventListener('session-expired', handleSessionExpired);

        // Idle Checker: Periodic check
        const idleInterval = setInterval(() => {
            if (!user || isLoggingOut.current) return;

            const now = Date.now();
            const isAdmin = user.role === 'admin' || user.role === 'superadmin';
            const isExamInProgress = !!localStorage.getItem('exam_attempt');
            
            // Exam Lock: Don't logout if exam is in progress
            if (isExamInProgress) {
                lastActivityRef.current = now; // Auto-update activity during exam
                return;
            }

            // Timeouts in milliseconds
            const ADMIN_TIMEOUT = 180 * 60 * 1000; // 3 Hours
            const USER_TIMEOUT = 60 * 60 * 1000;   // 1 Hour
            const currentTimeout = isAdmin ? ADMIN_TIMEOUT : USER_TIMEOUT;

            if (now - lastActivityRef.current > currentTimeout) {
                console.warn("Session idle timeout reached. Forcing logout.");
                setIsSessionExpired(true);
            }
        }, 10000); // Check every 10 seconds

        return () => {
            window.removeEventListener('mousedown', updateActivity);
            window.removeEventListener('keydown', updateActivity);
            window.removeEventListener('scroll', updateActivity);
            window.removeEventListener('session-expired', handleSessionExpired);
            clearInterval(idleInterval);
        };
    }, [user]);

    return (
        <AuthContext.Provider value={{ user, login, register, logout, forceLogout, loading, checkAuth, isSessionExpired }}>
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => useContext(AuthContext);
