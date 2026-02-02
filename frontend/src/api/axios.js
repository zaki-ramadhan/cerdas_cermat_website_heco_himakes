import axios from 'axios';

const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL || 'http://localhost:8000/api',
    headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
    },
});

// Add a request interceptor to attach the token
api.interceptors.request.use((config) => {
    const token = localStorage.getItem('token');
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

// Variable to throttle session-expired events
let isSessionExpiredDispatched = false;

// Add a response interceptor to handle auth errors
api.interceptors.response.use(
    (response) => {
        // Reset flag on successful response (optional, but helps if user logs back in)
        if (response.config.url.includes('/login')) isSessionExpiredDispatched = false;
        return response;
    },
    (error) => {
        // Abaikan 401 jika terjadi saat login (salah password) atau logout (sudah keluar)
        const isAuthEndpoint = error.config?.url?.includes('/login') || error.config?.url?.includes('/logout');
        
        if (error.response?.status === 401 && !isAuthEndpoint) {
            if (!isSessionExpiredDispatched) {
                isSessionExpiredDispatched = true;
                
                // SECURITY: Hapus token seketika agar tidak bisa digunakan lagi
                localStorage.removeItem('token');
                
                // Dispatch event agar AuthContext bisa menangkap dan menampilkan Modal
                window.dispatchEvent(new CustomEvent('session-expired'));
                
                // Reset flag after some time if not redirected (failsafe)
                setTimeout(() => { isSessionExpiredDispatched = false; }, 10000);
            }
        }

        // Handle Maintenance Mode (503)
        if (error.response?.status === 503) {
            window.dispatchEvent(new CustomEvent('maintenance-mode'));
        }

        return Promise.reject(error);
    }
);

export default api;
