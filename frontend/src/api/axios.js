import axios from 'axios';
import { toast } from 'react-toastify';

const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL || 'http://localhost:8000/api',
    headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
    },
});

api.interceptors.request.use((config) => {
    const token = localStorage.getItem('token');
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

let isSessionExpiredDispatched = false;
let lastBackgroundServerErrorAt = 0;

api.interceptors.response.use(
    (response) => {
        if (response.config.url.includes('/login') || response.config.url.includes('/me')) {
            isSessionExpiredDispatched = false;
        }
        return response;
    },
    (error) => {
        const isAuthEndpoint = error.config?.url?.includes('/login') || error.config?.url?.includes('/logout');
        const shouldShowGlobalErrorPage = error.config?.showGlobalErrorPage === true;
        
        if (error.response?.status === 401 && !isAuthEndpoint) {
            if (!isSessionExpiredDispatched) {
                isSessionExpiredDispatched = true;
                const isUrlAdmin = error.config?.url?.includes('/admin/');
                const responseMessage = error.response?.data?.message || '';
                const reason = responseMessage.toLowerCase().includes('perangkat lain')
                    ? 'session_conflict'
                    : 'session_revoked';
                
                window.dispatchEvent(new CustomEvent('session-expired', { 
                    detail: {
                        isAdminRequest: isUrlAdmin,
                        reason,
                        message: responseMessage
                    }
                }));
                
                setTimeout(() => { isSessionExpiredDispatched = false; }, 5000);
            }
        }

        if (error.response?.status === 503) {
            window.dispatchEvent(new CustomEvent('maintenance-mode'));
        }

        if (error.response?.status === 500) {
            if (shouldShowGlobalErrorPage) {
                window.dispatchEvent(new CustomEvent('app-error', { detail: { status: 500 } }));
            } else {
                const now = Date.now();
                if (now - lastBackgroundServerErrorAt > 10000) {
                    lastBackgroundServerErrorAt = now;
                    toast.error('Terjadi gangguan sementara. Data akan dicoba dimuat ulang.', {
                        toastId: 'background-server-error',
                        autoClose: 3500,
                    });
                }
            }
        }

        const requestUrl = error.config?.url || '';
        const isParticipantExamRequest = requestUrl.includes('/exam/');
        const isExamFinishFlow = requestUrl.includes('/exam/finish') || requestUrl.includes('/exam/upload-recording');
        if (
            error.response?.status === 403
            && error.response?.data?.code === 'EXAM_ALREADY_FINISHED'
            && !isExamFinishFlow
            && !isParticipantExamRequest
        ) {
            window.dispatchEvent(new CustomEvent('app-error', { detail: { status: 403 } }));
        }

        return Promise.reject(error);
    }
);

export default api;
