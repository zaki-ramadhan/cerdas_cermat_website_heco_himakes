import axios from 'axios';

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

api.interceptors.response.use(
    (response) => {
        if (response.config.url.includes('/login') || response.config.url.includes('/me')) {
            isSessionExpiredDispatched = false;
        }
        return response;
    },
    (error) => {
        const isAuthEndpoint = error.config?.url?.includes('/login') || error.config?.url?.includes('/logout');
        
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
            window.dispatchEvent(new CustomEvent('app-error', { detail: { status: 500 } }));
        }

        if (error.response?.status === 403 && error.response?.data?.code === 'EXAM_ALREADY_FINISHED') {
            window.dispatchEvent(new CustomEvent('app-error', { detail: { status: 403 } }));
        }

        return Promise.reject(error);
    }
);

export default api;
