import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import { tr } from '../i18n';

// Nouvelle charte INSAM-IA (maquette du 26/11/2026) : blanc / vert.
const C = {
    green900: '#0B4D3B',
    green700: '#0C6B4F',
    green500: '#14A06F',
    mint: '#E6F6EF',
    mintBorder: '#BFE7D4',
    text: '#1E2A28',
    muted: '#5C6B67',
    field: '#F3F6F5',
};

const Icon = {
    Logo: () => (
        <svg width="50" height="50" viewBox="0 0 48 48" fill="none" aria-hidden="true">
            <path d="M24 9 6 17l18 8 18-8-18-8Z" fill="#fff" />
            <path d="M13 21v6c0 2.5 5 5 11 5s11-2.5 11-5v-6l-11 5-11-5Z" fill="#fff" />
            <path d="M40 17v8" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
            <path d="M10 34c4.5-2 9-2 14 1 5-3 9.5-3 14-1v6c-4.5-2-9-2-14 1-5-3-9.5-3-14-1v-6Z" fill="#fff" opacity=".95" />
            <path d="M24 35v6" stroke={C.green700} strokeWidth="1.5" />
        </svg>
    ),
    User: () => (
        <svg width="26" height="26" viewBox="0 0 24 24" fill={C.green700} aria-hidden="true">
            <circle cx="12" cy="8" r="4.2" />
            <path d="M4 20.5c0-4.1 3.6-6.5 8-6.5s8 2.4 8 6.5c0 .5-.4.9-.9.9H4.9c-.5 0-.9-.4-.9-.9Z" />
        </svg>
    ),
    Mail: () => (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#2D3A37" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <rect x="3" y="5" width="18" height="14" rx="2" />
            <path d="m3.5 6 8.5 7 8.5-7" />
        </svg>
    ),
    Lock: () => (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="#2D3A37" aria-hidden="true">
            <path d="M7 10V7.5a5 5 0 0 1 10 0V10h.5A1.5 1.5 0 0 1 19 11.5v8a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 5 19.5v-8A1.5 1.5 0 0 1 6.5 10H7Zm2 0h6V7.5a3 3 0 0 0-6 0V10Z" />
        </svg>
    ),
    Eye: ({ off }) => (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#2D3A37" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" />
            <circle cx="12" cy="12" r="3" />
            {off && <path d="M3 3l18 18" />}
        </svg>
    ),
    Login: () => (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4" />
            <path d="M9 16l4-4-4-4" />
            <path d="M13 12H3" />
        </svg>
    ),
    Cap: () => (
        <svg width="24" height="24" viewBox="0 0 24 24" fill={C.green700} aria-hidden="true">
            <path d="M12 4 1.5 9 12 14l8.5-4.05V15h1.5V9L12 4Z" />
            <path d="M6 12.6v3.2C6 17.6 8.7 19 12 19s6-1.4 6-3.2v-3.2L12 15.5l-6-2.9Z" />
        </svg>
    ),
    Chevron: () => (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={C.green900} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="m9 6 6 6-6 6" />
        </svg>
    ),
};

export default function Login() {
    const { login } = useAuth();
    const navigate = useNavigate();
    const [form, setForm] = useState({ email: '', password: '' });
    const [loading, setLoading] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const [rememberMe, setRememberMe] = useState(true);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            await login(form.email, form.password, rememberMe);
            toast.success(tr('Bienvenue !', 'Welcome!'));
            navigate('/dashboard');
        } catch (err) {
            toast.error(err.response?.data?.message || tr('Identifiants incorrects', 'Incorrect credentials'));
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="lg-page">
            <style>{`
                .lg-page {
                    min-height: 100vh; display: flex; justify-content: center;
                    background: #fff; font-family: 'Inter', 'Segoe UI', sans-serif; color: ${C.text};
                    position: relative; overflow: hidden;
                }
                .lg-page::before {
                    content: ''; position: absolute; inset: 0; pointer-events: none;
                    background:
                        radial-gradient(60% 35% at 100% 0%, ${C.mint} 0%, transparent 70%),
                        radial-gradient(50% 30% at 0% 100%, ${C.mint} 0%, transparent 70%);
                }
                .lg-wrap { position: relative; width: 100%; max-width: 440px; padding: 28px 22px 20px; }
                @media (min-width: 761px) {
                    .lg-wrap { max-width: 960px; padding: 38px 30px 28px; display: grid; grid-template-columns: minmax(0, 1fr) minmax(360px, .92fr); column-gap: 42px; align-content: center; }
                    .lg-brand, .lg-foot, .lg-legal { grid-column: 1 / -1; }
                    .lg-hero { grid-column: 1; grid-row: 2 / span 2; align-self: center; min-height: 300px; margin: 12px 0 0; }
                    .lg-hero-text { width: 76%; }
                    .lg-title { font-size: clamp(32px, 4vw, 48px); }
                    .lg-hero-img { width: 64%; height: 300px; }
                    .lg-wave { left: 0; }
                    .lg-card { grid-column: 2; grid-row: 2; align-self: end; }
                    .lg-register { grid-column: 2; grid-row: 3; align-self: start; }
                    .lg-foot { margin-top: 30px; }
                    .lg-corner { width: 180px; height: 135px; }
                }
                .lg-brand { display: flex; align-items: center; gap: 16px; }
                .lg-logo {
                    width: 70px; height: 70px; border-radius: 18px; flex-shrink: 0;
                    display: flex; align-items: center; justify-content: center;
                    background: linear-gradient(145deg, ${C.green500}, ${C.green700});
                    box-shadow: 0 8px 18px rgba(12,107,79,.25);
                }
                .lg-sep { width: 1.5px; height: 56px; background: #9CC9B6; }
                .lg-name { font-size: 34px; font-weight: 800; letter-spacing: -.5px; color: ${C.green900}; line-height: 1; }
                .lg-tag { font-size: 13.5px; color: #2D3A37; margin-top: 6px; }
                .lg-hero { position: relative; display: flex; align-items: flex-start; margin: 22px -22px 0 0; min-height: 190px; }
                .lg-hero-text { position: relative; z-index: 2; width: 58%; }
                .lg-title { font-size: 29px; font-weight: 800; line-height: 1.2; letter-spacing: -.4px; color: #14211E; margin: 18px 0 0; }
                .lg-title em { font-style: italic; color: ${C.green500}; }
                .lg-swoosh { display: block; margin: 2px 0 0 132px; }
                .lg-sub { font-size: 14px; line-height: 1.45; color: #2D3A37; margin-top: 10px; }
                .lg-hero-img {
                    position: absolute; right: 0; top: 4px; width: 52%; height: 200px;
                    background: url('/images/login-hero.jpg') center top / cover no-repeat;
                    -webkit-mask-image: linear-gradient(to right, transparent 0%, #000 28%);
                            mask-image: linear-gradient(to right, transparent 0%, #000 28%);
                }
                .lg-wave { position: absolute; left: -22px; right: 0; bottom: -24px; z-index: 1; pointer-events: none; }
                .lg-card {
                    position: relative; z-index: 3; background: #fff; border-radius: 26px; padding: 22px 20px 22px;
                    box-shadow: 0 12px 40px rgba(20,60,50,.10), 0 1px 3px rgba(20,60,50,.06); margin-top: 6px;
                }
                .lg-card-head { display: flex; align-items: center; gap: 16px; margin-bottom: 18px; }
                .lg-avatar { width: 56px; height: 56px; border-radius: 50%; background: ${C.mint}; display: flex; align-items: center; justify-content: center; }
                .lg-card-title { font-size: 21px; font-weight: 800; color: #14211E; }
                .lg-card-sub { font-size: 14px; color: ${C.muted}; margin-top: 3px; }
                .lg-field { position: relative; margin-bottom: 14px; }
                .lg-field > svg { position: absolute; left: 20px; top: 50%; transform: translateY(-50%); }
                .lg-input {
                    width: 100%; box-sizing: border-box; height: 52px; border-radius: 14px;
                    border: 1.5px solid #E2E8E6; background: ${C.field}; padding: 0 52px 0 58px;
                    font-size: 15px; color: ${C.text}; outline: none; transition: border-color .2s, background .2s;
                }
                .lg-input::placeholder { color: #6B7774; }
                .lg-input:focus { border-color: ${C.green500}; background: #fff; }
                .lg-eye { position: absolute; right: 10px; top: 50%; transform: translateY(-50%); background: none; border: 0; width: 44px; height: 44px; border-radius: 10px; cursor: pointer; display: flex; align-items: center; justify-content: center; }
                .lg-eye:hover { background: ${C.mint}; }
                .lg-row { display: flex; align-items: center; justify-content: space-between; margin: 4px 0 20px; }
                .lg-check { display: flex; align-items: center; gap: 10px; font-size: 14px; cursor: pointer; user-select: none; }
                .lg-check input { width: 20px; height: 20px; accent-color: ${C.green700}; cursor: pointer; margin: 0; }
                .lg-forgot { font-size: 14px; font-weight: 600; color: ${C.green700}; text-decoration: underline; text-underline-offset: 3px; }
                .lg-recovery { max-width: 58%; text-align: right; font-size: 12px; line-height: 1.4; color: ${C.muted}; }
                .lg-btn {
                    width: 100%; height: 56px; border: 0; border-radius: 16px; cursor: pointer;
                    display: flex; align-items: center; justify-content: center; gap: 12px;
                    font-size: 18px; font-weight: 700; color: #fff;
                    background: linear-gradient(90deg, ${C.green700} 0%, #129A6B 60%, #2BB886 100%);
                    box-shadow: 0 10px 22px rgba(12,107,79,.28); transition: transform .15s, opacity .2s;
                }
                .lg-btn:hover { transform: translateY(-1px); }
                .lg-btn:disabled { opacity: .7; cursor: wait; transform: none; }
                .lg-btn:focus-visible, .lg-eye:focus-visible, .lg-register:focus-visible, .lg-input:focus-visible { outline: 3px solid #77C9A8; outline-offset: 2px; }
                .lg-or { display: flex; align-items: center; gap: 12px; margin: 20px 0 14px; font-size: 13px; color: #44514E; }
                .lg-or::before, .lg-or::after { content: ''; flex: 1; height: 1px; background: #D8E0DD; }
                .lg-register {
                    display: flex; align-items: center; gap: 14px; margin-top: 18px; padding: 13px 18px;
                    border-radius: 18px; background: ${C.mint}; border: 1.5px solid ${C.mintBorder};
                    text-decoration: none; color: ${C.text}; font-size: 14px;
                }
                .lg-register strong { color: ${C.green900}; font-weight: 700; }
                .lg-register span { flex: 1; white-space: nowrap; }
                .lg-foot { display: flex; align-items: center; gap: 12px; margin-top: 22px; font-size: 13px; color: #44514E; }
                .lg-foot::before, .lg-foot::after { content: ''; flex: 1; height: 1px; background: #CFD9D5; }
                .lg-corner { position: absolute; right: 0; bottom: 0; pointer-events: none; }
                @media (max-width: 760px) {
                    .lg-page { padding-left: max(0px, env(safe-area-inset-left)); padding-right: max(0px, env(safe-area-inset-right)); }
                    .lg-wrap { max-width: 500px; padding: 22px 20px calc(24px + env(safe-area-inset-bottom)); }
                    .lg-hero { min-height: 168px; margin: 16px -20px 0 0; }
                    .lg-hero-img { height: 176px; }
                    .lg-card { padding: 20px 18px; border-radius: 22px; }
                    .lg-corner { width: 76px; height: 58px; opacity: .55; }
                }
                @media (max-width: 460px) {
                    .lg-wrap { padding: 18px 16px calc(22px + env(safe-area-inset-bottom)); }
                    .lg-logo { width: 56px; height: 56px; border-radius: 15px; }
                    .lg-logo svg { width: 42px; height: 42px; }
                    .lg-sep { height: 46px; }
                    .lg-name { font-size: 27px; }
                    .lg-tag { font-size: 12px; }
                    .lg-hero { min-height: 155px; margin: 12px -16px 0 0; }
                    .lg-hero-text { width: 66%; }
                    .lg-title { font-size: 26px; }
                    .lg-sub { font-size: 13px; }
                    .lg-hero-img { width: 48%; height: 158px; }
                    .lg-card { padding: 18px 15px; margin-top: 2px; }
                    .lg-card-head { gap: 11px; margin-bottom: 14px; }
                    .lg-card-title { font-size: 19px; }
                    .lg-card-sub { font-size: 12.5px; }
                    .lg-input { height: 50px; font-size: 16px; }
                    .lg-row { align-items: flex-start; gap: 12px; flex-wrap: wrap; }
                    .lg-recovery { max-width: 100%; text-align: left; }
                    .lg-register { gap: 10px; padding: 12px; font-size: 13px; }
                    .lg-register span { white-space: normal; }
                    .lg-foot { font-size: 11px; gap: 8px; }
                }
                @media (max-width: 380px) {
                    .lg-name { font-size: 29px; }
                    .lg-title { font-size: 25px; }
                    .lg-swoosh { margin-left: 94px; }
                    .lg-brand { gap: 10px; }
                    .lg-row { margin-bottom: 15px; }
                    .lg-check { font-size: 13px; }
                }
            `}</style>

            <div className="lg-wrap">
                {/* Marque */}
                <div className="lg-brand">
                    <div className="lg-logo"><Icon.Logo /></div>
                    <div className="lg-sep" />
                    <div>
                        <div className="lg-name">INSAM-IA</div>
                        <div className="lg-tag">{tr('Apprendre • Réviser • Réussir', 'Learn • Revise • Succeed')}</div>
                    </div>
                </div>

                {/* Accroche + illustration */}
                <div className="lg-hero">
                    <div className="lg-hero-text">
                        <h1 className="lg-title">{tr('Votre réussite', 'Your success')}<br />{tr('commence', 'starts')} <em>{tr('ici', 'here')}</em>{tr(' !', '!')}</h1>
                        <svg className="lg-swoosh" width="64" height="12" viewBox="0 0 64 12" aria-hidden="true">
                            <path d="M2 9C18 3 40 2 62 5" stroke={C.green700} strokeWidth="3" fill="none" strokeLinecap="round" />
                        </svg>
                        <p className="lg-sub">{tr('Une plateforme intelligente', 'A smart platform')}<br />{tr('pour apprendre autrement.', 'to learn differently.')}</p>
                    </div>
                    <div className="lg-hero-img" role="img" aria-label={tr('Institut INSAM, toque et livres', 'INSAM Institute, graduation cap and books')} />
                    <svg className="lg-wave" viewBox="0 0 440 60" preserveAspectRatio="none" height="60" aria-hidden="true">
                        <path d="M0 58C120 58 220 40 300 22C360 8 410 2 440 0V60H0Z" fill="#fff" />
                        <path d="M150 58C240 52 320 30 440 2" stroke="#1FA97A" strokeWidth="5" fill="none" strokeLinecap="round" />
                        <path d="M190 58C270 50 350 34 440 14" stroke="#7FD3B0" strokeWidth="2" fill="none" opacity=".7" />
                    </svg>
                </div>

                {/* Formulaire */}
                <div className="lg-card">
                    <div className="lg-card-head">
                        <div className="lg-avatar"><Icon.User /></div>
                        <div>
                            <div className="lg-card-title">{tr('Connexion', 'Log in')}</div>
                            <div className="lg-card-sub">{tr('Accédez à votre espace étudiant', 'Access your student space')}</div>
                        </div>
                    </div>

                    <form onSubmit={handleSubmit}>
                        <div className="lg-field">
                            <Icon.Mail />
                            <input
                                className="lg-input"
                                type="email"
                                required
                                aria-label={tr('Adresse e-mail', 'Email address')}
                                autoComplete="email"
                                placeholder={tr('Votre adresse email', 'Your email address')}
                                value={form.email}
                                onChange={e => setForm({ ...form, email: e.target.value })}
                            />
                        </div>

                        <div className="lg-field">
                            <Icon.Lock />
                            <input
                                className="lg-input"
                                type={showPassword ? 'text' : 'password'}
                                required
                                aria-label={tr('Mot de passe', 'Password')}
                                autoComplete="current-password"
                                placeholder={tr('Votre mot de passe', 'Your password')}
                                value={form.password}
                                onChange={e => setForm({ ...form, password: e.target.value })}
                            />
                            <button
                                type="button"
                                className="lg-eye"
                                onClick={() => setShowPassword(v => !v)}
                                aria-label={showPassword ? tr('Masquer le mot de passe', 'Hide password') : tr('Afficher le mot de passe', 'Show password')}
                            >
                                <Icon.Eye off={!showPassword} />
                            </button>
                        </div>

                        <div className="lg-row">
                            <label className="lg-check">
                                <input type="checkbox" checked={rememberMe} onChange={e => setRememberMe(e.target.checked)} />
                                {tr('Se souvenir de moi', 'Remember me')}
                            </label>
                            <span className="lg-recovery">{tr('Besoin de réinitialiser votre mot de passe ? Contactez l’administration INSAM.', 'Need to reset your password? Contact the INSAM administration.')}</span>
                        </div>

                        <button type="submit" className="lg-btn" disabled={loading}>
                            <Icon.Login />
                            {loading ? tr('Connexion…', 'Logging in…') : tr('Se connecter', 'Log in')}
                        </button>
                    </form>

                </div>

                {/* Inscription */}
                <Link to="/register" className="lg-register">
                    <Icon.Cap />
                    <span>{tr('Pas encore de compte ?', 'No account yet?')} <strong>{tr('Créer un compte', 'Create an account')}</strong></span>
                    <Icon.Chevron />
                </Link>

                <div className="lg-foot">© {new Date().getFullYear()} INSAM-IA. {tr('Tous droits réservés.', 'All rights reserved.')}</div>
                <div className="lg-legal" style={{ textAlign: 'center', marginTop: 8, fontSize: 12.5 }}>
                    <Link to="/confidentialite" style={{ color: '#0C6B4F' }}>{tr('Confidentialité', 'Privacy')}</Link>
                    <span style={{ color: '#9AA5A2' }}>{'  •  '}</span>
                    <Link to="/conditions" style={{ color: '#0C6B4F' }}>{tr("Conditions d'utilisation", 'Terms of use')}</Link>
                </div>
            </div>

            <svg className="lg-corner" width="120" height="90" viewBox="0 0 120 90" aria-hidden="true">
                <path d="M120 10C90 40 60 70 0 90H120Z" fill="#1FA97A" opacity=".9" />
                <path d="M120 40C100 60 80 78 40 90H120Z" fill="#0C6B4F" />
            </svg>
        </div>
    );
}
