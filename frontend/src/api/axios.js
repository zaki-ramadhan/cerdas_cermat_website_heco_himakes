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

// Add a response interceptor to handle auth errors
api.interceptors.response.use(
    (response) => response,
    (error) => {
        // Abaikan 401 jika terjadi saat login (salah password) atau logout (sudah keluar)
        const isAuthEndpoint = error.config.url.includes('/login') || error.config.url.includes('/logout');
        
        if (error.response?.status === 401 && !isAuthEndpoint) {
            // Dispatch event agar AuthContext bisa menangkap dan menampilkan Modal
            window.dispatchEvent(new CustomEvent('session-expired'));
        }
        return Promise.reject(error);
    }
);

export default api;
