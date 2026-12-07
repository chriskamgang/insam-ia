import { createContext, useContext, useState, useEffect } from 'react';
import api from '../api';
import { useLang } from './LangContext';
import { isHndUser } from '../i18n';

const AuthContext = createContext();

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const { lang, switchLang } = useLang();
    // Etudiant HND : interface en anglais (sauf s'il a choisi lui-meme une langue).
    useEffect(() => {
        if (!user || localStorage.getItem('lang_choisie')) return;
        if (isHndUser(user) && lang !== 'en') switchLang('en', true);
    }, [user]);

    useEffect(() => {
        const token = localStorage.getItem('token') || sessionStorage.getItem('token');
        if (token) {
            api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
            api.get('/api/me').then(r => setUser(r.data.user)).catch(() => {
                localStorage.removeItem('token');
                sessionStorage.removeItem('token');
                delete api.defaults.headers.common['Authorization'];
            }).finally(() => setLoading(false));
        } else {
            setLoading(false);
        }
    }, []);

    const login = async (email, password, remember = true) => {
        const { data } = await api.post('/api/login', { email, password });
        localStorage.removeItem('token');
        sessionStorage.removeItem('token');
        (remember ? localStorage : sessionStorage).setItem('token', data.token);
        api.defaults.headers.common['Authorization'] = `Bearer ${data.token}`;
        setUser(data.user);
        return data;
    };

    const register = async (payload) => {
        const { data } = await api.post('/api/register', payload);
        localStorage.setItem('token', data.token);
        sessionStorage.removeItem('token');
        api.defaults.headers.common['Authorization'] = `Bearer ${data.token}`;
        setUser(data.user);
        return data;
    };

    const logout = async () => {
        try { await api.post('/api/logout'); } catch {}
        localStorage.removeItem('token');
        sessionStorage.removeItem('token');
        delete api.defaults.headers.common['Authorization'];
        setUser(null);
    };

    return (
        <AuthContext.Provider value={{ user, loading, login, register, logout, setUser }}>
            {children}
        </AuthContext.Provider>
    );
}

export const useAuth = () => useContext(AuthContext);
