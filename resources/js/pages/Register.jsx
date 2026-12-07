import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../api';
import toast from 'react-hot-toast';
import { C, GRADIENT, LogoMark } from '../components/v2/ui';
import { tr, isEn } from '../i18n';

// Inscription dans la charte de la page Connexion (pas de maquette dediee).
const getLevels = () => [
    ['BTS1', tr('Niveau 1 – Début BTS', 'Level 1 – BTS start')], ['BTS2', tr('Niveau 2 – BTS', 'Level 2 – BTS')], ['LICENCE', tr('Niveau 3 – Licence', 'Level 3 – Bachelor’s')], ['BTS3', tr('Niveau 3 – BTS 3 (santé)', 'Level 3 – BTS 3 (health)')],
    ['M1', tr('Niveau 4 – Master 1', 'Level 4 – Master’s 1')], ['M2', tr('Niveau 5 – Master 2', 'Level 5 – Master’s 2')], ['HND1', 'HND – Level 1'], ['HND2', 'HND – Level 2'],
];

function Field({ icon, children }) {
    return (
        <div className="rg-field">
            <i className={`fas ${icon}`} />
            {children}
        </div>
    );
}

export default function Register() {
    const { register } = useAuth();
    const navigate = useNavigate();
    const [form, setForm] = useState({
        nom: '', prenom: '', email: '', telephone: '', filiere: '', niveau: '', password: '', password_confirmation: '',
    });
    const [categories, setCategories] = useState([]);
    const [loading, setLoading] = useState(false);
    const [showPassword, setShowPassword] = useState(false);

    useEffect(() => {
        api.get('/api/public/categories').then(r => setCategories(r.data.data || [])).catch(() => {});
    }, []);

    const set = key => e => setForm({ ...form, [key]: e.target.value });

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (form.password !== form.password_confirmation) {
            toast.error(tr('Les mots de passe ne correspondent pas', 'Passwords do not match'));
            return;
        }
        setLoading(true);
        try {
            await register({
                name: `${form.prenom} ${form.nom}`,
                nom: form.nom,
                prenom: form.prenom,
                email: form.email,
                telephone: form.telephone || undefined,
                filiere: form.filiere || undefined,
                niveau: form.niveau || undefined,
                password: form.password,
                password_confirmation: form.password_confirmation,
            });
            toast.success(tr('Compte créé avec succès !', 'Account created successfully!'));
            navigate('/inscription-academique');
        } catch (err) {
            const errors = err.response?.data?.errors;
            if (errors) {
                Object.values(errors).flat().forEach(m => toast.error(m));
            } else {
                toast.error(err.response?.data?.message || tr('Erreur', 'Error'));
            }
        } finally {
            setLoading(false);
        }
    };

    // Specialites regroupees par filiere dans la liste deroulante.
    const groups = categories.reduce((acc, c) => {
        const k = c.filiere_name || tr('Autres', 'Other');
        (acc[k] = acc[k] || []).push(c);
        return acc;
    }, {});

    return (
        <div className="rg-page">
            <style>{`
                .rg-page { min-height: 100vh; display: flex; justify-content: center; background: #fff; font-family: 'Inter', 'Segoe UI', sans-serif; color: ${C.text}; position: relative; overflow: hidden; }
                .rg-page::before { content: ''; position: absolute; inset: 0; pointer-events: none;
                    background: radial-gradient(60% 35% at 100% 0%, ${C.mint} 0%, transparent 70%), radial-gradient(50% 30% at 0% 100%, ${C.mint} 0%, transparent 70%); }
                .rg-wrap { position: relative; width: 100%; max-width: 600px; padding: 28px 22px 24px; }
                .rg-brand { display: flex; align-items: center; gap: 14px; text-decoration: none; }
                .rg-name { font-size: 30px; font-weight: 800; color: ${C.green900}; line-height: 1; }
                .rg-tag { font-size: 13px; color: ${C.body}; margin-top: 5px; }
                .rg-title { font-size: 28px; font-weight: 800; letter-spacing: -.4px; margin: 26px 0 6px; color: #14211E; }
                .rg-title em { font-style: italic; color: ${C.green500}; }
                .rg-sub { font-size: 14px; color: ${C.muted}; margin: 0 0 18px; }
                .rg-card { background: #fff; border-radius: 26px; padding: 22px 20px; box-shadow: 0 12px 40px rgba(20,60,50,.10), 0 1px 3px rgba(20,60,50,.06); }
                .rg-row { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
                .rg-field { position: relative; margin-bottom: 14px; }
                .rg-field > i { position: absolute; left: 18px; top: 50%; transform: translateY(-50%); color: #2D3A37; font-size: 15px; pointer-events: none; }
                .rg-in { width: 100%; box-sizing: border-box; height: 52px; border-radius: 14px; border: 1.5px solid #E2E8E6; background: #F3F6F5;
                    padding: 0 46px 0 48px; font-size: 15px; color: ${C.text}; outline: none; transition: border-color .2s, background .2s; appearance: none; }
                .rg-in::placeholder { color: #6B7774; }
                .rg-in:focus { border-color: ${C.green500}; background: #fff; }
                select.rg-in { cursor: pointer; }
                .rg-eye { position: absolute; right: 8px; top: 50%; transform: translateY(-50%); background: none; border: 0; width: 44px; height: 44px; border-radius: 10px; cursor: pointer; color: #2D3A37; font-size: 16px; }
                .rg-in:focus-visible, .rg-eye:focus-visible, .rg-btn:focus-visible, .rg-login:focus-visible { outline: 3px solid #77C9A8; outline-offset: 2px; }
                .rg-btn { width: 100%; height: 56px; border: 0; border-radius: 16px; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 12px;
                    font-size: 18px; font-weight: 700; color: #fff; background: ${GRADIENT}; box-shadow: 0 10px 22px rgba(12,107,79,.28); margin-top: 6px; }
                .rg-btn:disabled { opacity: .7; cursor: wait; }
                .rg-login { display: flex; align-items: center; gap: 14px; margin-top: 18px; padding: 13px 18px; border-radius: 18px; background: ${C.mint};
                    border: 1.5px solid ${C.mintBorder}; text-decoration: none; color: ${C.text}; font-size: 14px; }
                .rg-login i { color: ${C.green700}; }
                .rg-login span { flex: 1; }
                .rg-login strong { color: ${C.green900}; }
                @media (max-width: 620px) { .rg-wrap { max-width: 500px; padding: 22px 20px calc(24px + env(safe-area-inset-bottom)); } }
                .rg-foot { display: flex; align-items: center; gap: 12px; margin-top: 22px; font-size: 13px; color: #44514E; }
                .rg-foot::before, .rg-foot::after { content: ''; flex: 1; height: 1px; background: #CFD9D5; }
                @media (max-width: 460px) {
                    .rg-wrap { padding: 18px 16px calc(22px + env(safe-area-inset-bottom)); }
                    .rg-brand > span:first-child { width: 52px !important; height: 52px !important; }
                    .rg-name { font-size: 26px; }
                    .rg-tag { font-size: 11.5px; }
                    .rg-title { font-size: 25px; margin-top: 22px; }
                    .rg-card { padding: 18px 15px; border-radius: 22px; }
                    .rg-row { grid-template-columns: 1fr; gap: 0; }
                    .rg-in { height: 50px; font-size: 16px; }
                    .rg-login { gap: 10px; padding: 12px; font-size: 13px; }
                    .rg-login span { min-width: 0; }
                    .rg-foot { font-size: 11px; gap: 8px; }
                }
            `}</style>

            <div className="rg-wrap">
                <Link to="/" className="rg-brand">
                    <LogoMark size={64} />
                    <span style={{ width: 1.5, height: 52, background: '#9CC9B6' }} />
                    <span>
                        <span className="rg-name" style={{ display: 'block' }}>INSAM-IA</span>
                        <span className="rg-tag" style={{ display: 'block' }}>{tr('Apprendre • Réviser • Réussir', 'Learn • Revise • Succeed')}</span>
                    </span>
                </Link>

                <h1 className="rg-title">{tr('Rejoignez-nous', 'Join us')} <em>{tr('gratuitement', 'for free')}</em>{tr(' !', '!')}</h1>
                <p className="rg-sub">{tr('Créez votre compte et accédez à des ressources adaptées à votre parcours.', 'Create your account and access resources suited to your path.')}</p>

                <div className="rg-card">
                    <form onSubmit={handleSubmit}>
                        <div className="rg-row">
                            <Field icon="fa-user"><input className="rg-in" placeholder={tr('Nom', 'Last name')} aria-label={tr('Nom', 'Last name')} value={form.nom} onChange={set('nom')} required autoComplete="family-name" /></Field>
                            <Field icon="fa-user"><input className="rg-in" placeholder={tr('Prénom', 'First name')} aria-label={tr('Prénom', 'First name')} value={form.prenom} onChange={set('prenom')} required autoComplete="given-name" /></Field>
                        </div>
                        <Field icon="fa-envelope"><input className="rg-in" type="email" placeholder={tr('Votre adresse email', 'Your email address')} value={form.email} onChange={set('email')} required autoComplete="email" /></Field>
                        <Field icon="fa-phone"><input className="rg-in" type="tel" placeholder={tr('Téléphone (+237 6XX XXX XXX)', 'Phone (+237 6XX XXX XXX)')} value={form.telephone} onChange={set('telephone')} autoComplete="tel" /></Field>
                        <Field icon="fa-graduation-cap">
                            <select className="rg-in" value={form.filiere} onChange={set('filiere')}>
                                <option value="">{tr('Votre filière / spécialité', 'Your field / speciality')}</option>
                                {Object.entries(groups).map(([fil, list]) => (
                                    <optgroup key={fil} label={fil}>
                                        {list.map(cat => <option key={cat.id} value={cat.name}>{cat.name}</option>)}
                                    </optgroup>
                                ))}
                            </select>
                        </Field>
                        <Field icon="fa-layer-group">
                            <select className="rg-in" value={form.niveau} onChange={set('niveau')}>
                                <option value="">{tr('Votre niveau', 'Your level')}</option>
                                {getLevels().map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                            </select>
                        </Field>
                        <Field icon="fa-lock">
                            <input className="rg-in" type={showPassword ? 'text' : 'password'} placeholder={tr('Mot de passe (min. 6 caractères)', 'Password (min. 6 characters)')} value={form.password} onChange={set('password')} required autoComplete="new-password" />
                            <button type="button" className="rg-eye" onClick={() => setShowPassword(v => !v)} aria-label={showPassword ? tr('Masquer le mot de passe', 'Hide password') : tr('Afficher le mot de passe', 'Show password')}>
                                <i className={`far ${showPassword ? 'fa-eye' : 'fa-eye-slash'}`} />
                            </button>
                        </Field>
                        <Field icon="fa-lock">
                            <input className="rg-in" type={showPassword ? 'text' : 'password'} placeholder={tr('Confirmez le mot de passe', 'Confirm password')} aria-label={tr('Confirmez le mot de passe', 'Confirm password')} value={form.password_confirmation} onChange={set('password_confirmation')} required autoComplete="new-password" />
                        </Field>
                        <button type="submit" className="rg-btn" disabled={loading}>
                            <i className="fas fa-user-plus" /> {loading ? tr('Création…', 'Creating…') : tr('Créer mon compte', 'Create my account')}
                        </button>
                    </form>
                </div>

                <Link to="/login" className="rg-login">
                    <i className="fas fa-right-to-bracket" />
                    <span>{tr('Déjà un compte ?', 'Already have an account?')} <strong>{tr('Se connecter', 'Log in')}</strong></span>
                    <i className="fas fa-chevron-right" style={{ color: C.green900 }} />
                </Link>

                <div className="rg-foot">© {new Date().getFullYear()} INSAM-IA. {tr('Tous droits réservés.', 'All rights reserved.')}</div>
                <div style={{ textAlign: 'center', marginTop: 8, fontSize: 12.5 }}>
                    <Link to="/confidentialite" style={{ color: '#0C6B4F' }}>{tr('Confidentialité', 'Privacy')}</Link>
                    <span style={{ color: '#9AA5A2' }}>{'  •  '}</span>
                    <Link to="/conditions" style={{ color: '#0C6B4F' }}>{tr("Conditions d'utilisation", 'Terms of use')}</Link>
                </div>
            </div>
        </div>
    );
}
