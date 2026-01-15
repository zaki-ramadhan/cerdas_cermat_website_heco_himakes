import axios from 'axios';

const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL || 'http://localhost:8000/api',
    withCredentials: true,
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
        if (error.response?.status === 401) {
            // Kita tidak melakukan window.location.href di sini karena akan menyebabkan loop.
            // Cukup hapus token, dan biarkan aplikasi merespon perubahan state user menjadi null.
            localStorage.removeItem('token');
            localStorage.removeItem('user');
            localStorage.removeItem('exam_attempt');
        }
        return Promise.reject(error);
    }
);

export default api;
