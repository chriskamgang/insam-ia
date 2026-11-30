import axios from 'axios';

const api = axios.create({
    baseURL: '',
    headers: { 'Accept': 'application/json' },
});

const token = localStorage.getItem('token');
if (token) {
    api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
}

// Points (26/11/2026) : apres une action qui peut rapporter des points (quiz, simulation,
// fiche, cours), on previent ActivityTracker qui verifie le nouveau total.
const POINT_ACTIONS = /(quiz|simulation|revision|fiche|course-progress|chapter|structured)/i;

api.interceptors.response.use(
    r => {
        const m = (r.config?.method || 'get').toLowerCase();
        if (m !== 'get' && POINT_ACTIONS.test(r.config?.url || '') && !/activity\/ping/.test(r.config?.url || '')) {
            window.dispatchEvent(new Event('insam:action'));
        }
        return r;
    },
    err => {
        if (err.response?.status === 401) {
            localStorage.removeItem('token');
            delete api.defaults.headers.common['Authorization'];
            if (window.location.pathname !== '/login' && window.location.pathname !== '/') {
                window.location.href = '/login';
            }
        }
        return Promise.reject(err);
    }
);

export default api;
