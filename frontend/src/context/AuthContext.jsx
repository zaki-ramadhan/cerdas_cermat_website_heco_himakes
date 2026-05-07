/* eslint-disable react-refresh/only-export-components */
import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { toast } from 'react-toastify';
import api from '@/api/axios';
import { clearClientSessionState } from '@/utils/clientSessionState';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const [sessionExpiredState, setSessionExpiredState] = useState(null);
    const isLoggingOut = useRef(false);
    const lastActivityRef = useRef(Date.now());

    const login = async (email, password) => {
        const response = await api.post('/login', { email, password });
        clearClientSessionState();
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
        setSessionExpiredState(null);

        const toastId = toast.loading("Sedang mengeluarkan akun...");

        try {
            await api.post('/logout');
            toast.update(toastId, {
                render: "Berhasil keluar! Sampai jumpa kembali.",
                type: "success",
                isLoading: false,
                autoClose: 2000
            });
        } catch (err) {
            toast.update(toastId, {
                render: "Berhasil keluar dari sistem.",
                type: "info",
                isLoading: false,
                autoClose: 2000
            });
        } finally {
            clearClientSessionState();
            setUser(null);
            setSessionExpiredState(null);
            setTimeout(() => {
                isLoggingOut.current = false;
            }, 3000);
        }
    };

    const forceLogout = () => {
        clearClientSessionState();
        setUser(null);
        setSessionExpiredState(null);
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
            if (error.response?.status === 429) {
                console.warn('Rate limited on /me, keeping current session');
                return;
            }
            if (error.response?.status === 401) {
                localStorage.removeItem('token');
                setUser(null);
            }
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        checkAuth();

        const handleSessionExpired = (e) => {
            if (isLoggingOut.current) return;

            const wasAdmin = user?.role === 'admin' || user?.role === 'super_admin';
            const isAdminRequest = e.detail?.isAdminRequest;
            const reason = e.detail?.reason || 'session_revoked';

            clearClientSessionState();
            setUser(null);

            if (wasAdmin || isAdminRequest) {
                setSessionExpiredState({
                    reason,
                    message: e.detail?.message || null,
                });
            } else {
                const toastMessage = reason === 'session_conflict'
                    ? "Sesi Anda digantikan oleh login lain. Silakan masuk kembali bila diperlukan."
                    : "Sesi Anda telah berakhir. Silakan masuk kembali.";
                toast.warning(toastMessage, {
                    toastId: 'session-expired-toast',
                    autoClose: 5000
                });
                setSessionExpiredState(null);
            }
        };

        const updateActivity = () => {
            lastActivityRef.current = Date.now();
        };

        window.addEventListener('mousedown', updateActivity);
        window.addEventListener('keydown', updateActivity);
        window.addEventListener('scroll', updateActivity);
        window.addEventListener('session-expired', handleSessionExpired);

        const idleInterval = setInterval(() => {
            if (!user || isLoggingOut.current) return;

            const now = Date.now();
            const isAdmin = user.role === 'admin' || user.role === 'super_admin';
            const isExamInProgress = !!localStorage.getItem('exam_attempt');

            if (isExamInProgress) {
                lastActivityRef.current = now;
                return;
            }

            const ADMIN_TIMEOUT = 180 * 60 * 1000;
            const USER_TIMEOUT = 60 * 60 * 1000;
            const currentTimeout = isAdmin ? ADMIN_TIMEOUT : USER_TIMEOUT;

            if (now - lastActivityRef.current > currentTimeout) {
                if (isAdmin) {
                    setSessionExpiredState({
                        reason: 'idle_timeout',
                    });
                } else {
                    toast.warning("Sesi Anda berakhir karena tidak ada aktivitas.", {
                        toastId: 'idle-expired-toast'
                    });
                    forceLogout();
                }
            }
        }, 10000);

        return () => {
            window.removeEventListener('mousedown', updateActivity);
            window.removeEventListener('keydown', updateActivity);
            window.removeEventListener('scroll', updateActivity);
            window.removeEventListener('session-expired', handleSessionExpired);
            clearInterval(idleInterval);
        };
    }, [user?.role]);

    return (
        <AuthContext.Provider value={{
            user,
            login,
            register,
            logout,
            forceLogout,
            loading,
            checkAuth,
            isSessionExpired: !!sessionExpiredState,
            sessionExpiredState
        }}>
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => useContext(AuthContext);
