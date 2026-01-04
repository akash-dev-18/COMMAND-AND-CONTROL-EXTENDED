import axios from 'axios';

const api = axios.create({
    baseURL: import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000',
    headers: {
        'Content-Type': 'application/json',
    },
});

api.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem('token');
        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        } else {
            console.warn("[API] No token found in localStorage");
        }
        return config;
    },
    (error) => Promise.reject(error)
);

api.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response) {
            console.error(`[API Error] ${error.response.status} ${error.response.config.url}`, error.response.data);
            if (error.response.status === 401) {

                localStorage.removeItem('token');
                window.location.href = '/login';
            }
        } else {
            console.error("[API Error] Network/Server Error", error.message);
        }
        return Promise.reject(error);
    }
);

export default api;
