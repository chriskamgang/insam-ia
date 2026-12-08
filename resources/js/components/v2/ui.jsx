// Elements communs de la nouvelle charte INSAM-IA (maquettes du 26/11/2026) : blanc / vert.
import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { AppHeader, AppTabs } from './app';
import { tr } from '../../i18n';

export const C = {
    green900: '#0B4D3B',
    green700: '#0C6B4F',
    green500: '#14A06F',
    green300: '#7FD3B0',
    mint: '#E6F6EF',
    mint50: '#F3FBF7',
    mintBorder: '#BFE7D4',
    text: '#14211E',
    body: '#2D3A37',
    muted: '#5C6B67',
    line: '#E3EAE7',
};

export const GRADIENT = `linear-gradient(90deg, ${C.green700} 0%, #129A6B 60%, #2BB886 100%)`;

/** Icone de filiere (Font Awesome) d'apres son nom. */
export function filiereIcon(name = '') {
    const n = name.toLowerCase();
    if (n.includes('agri')) return 'fa-seedling';
    if (n.includes('informatique')) return 'fa-code';
    if (n.includes('electrique') || n.includes('électrique')) return 'fa-bolt';
    if (n.includes('civil')) return 'fa-helmet-safety';
    if (n.includes('mecanique') || n.includes('mécanique')) return 'fa-gear';
    if (n.includes('sante') || n.includes('santé')) return 'fa-heart-pulse';
    if (n.includes('commerce') || n.includes('gestion')) return 'fa-briefcase';
    if (n.includes('art') || n.includes('tourisme')) return 'fa-palette';
    if (n.includes('math')) return 'fa-calculator';
    return 'fa-graduation-cap';
}

/** Carre vert "IA" du logo. */
export function LogoMark({ size = 40 }) {
    return (
        <span style={{
            width: size, height: size, borderRadius: size * 0.26, flexShrink: 0,
            display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
            background: `linear-gradient(145deg, ${C.green500}, ${C.green700})`,
            color: '#fff', fontWeight: 800, fontSize: size * 0.42, letterSpacing: -.5,
            boxShadow: '0 6px 14px rgba(12,107,79,.22)',
        }}>IA</span>
    );
}

export function Brand({ size = 40, tagline = false }) {
    return (
        <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: 10, textDecoration: 'none' }}>
            <LogoMark size={size} />
            <span>
                <span style={{ display: 'block', fontWeight: 800, fontSize: size * 0.5, color: C.green900, letterSpacing: -.3, lineHeight: 1.1 }}>INSAM-IA</span>
                {tagline && <span style={{ display: 'block', fontSize: 12, color: C.body, marginTop: 2 }}>{tr('Apprendre • Réviser • Réussir', 'Learn • Revise • Succeed')}</span>}
            </span>
        </Link>
    );
}

const PUBLIC_LINKS = () => [
    { to: '/', label: tr('Accueil', 'Home'), icon: 'fa-house' },
    { to: '/formations', label: tr('Formations', 'Programmes'), icon: 'fa-graduation-cap' },
    { to: '/bibliotheque', label: tr('Bibliothèque', 'Library'), icon: 'fa-book-open' },
    { to: '/assistant', label: tr('Assistant IA', 'AI Assistant'), icon: 'fa-robot' },
    { to: '/recherche', label: tr('Rechercher', 'Search'), icon: 'fa-magnifying-glass' },
];

// Outils de l'ancien menu, gardes pour les utilisateurs connectes.
const TOOLS = () => [
    { to: '/dashboard', label: tr('Mon espace', 'My space'), icon: 'fa-house-user' },
    { to: '/mes-cours', label: tr('Mes cours', 'My courses'), icon: 'fa-book-open-reader' },
    { to: '/parcours/syllabus', label: tr('Mes syllabus', 'My syllabuses'), icon: 'fa-file-lines' },
    { to: '/evaluations', label: tr('Quiz & Épreuves', 'Quizzes & Papers'), icon: 'fa-clipboard-check' },
    { to: '/sujets', label: tr('Anciens sujets', 'Past papers'), icon: 'fa-file-lines' },
    { to: '/revision', label: tr('Révision IA', 'AI Revision'), icon: 'fa-brain' },
    { to: '/simulation', label: tr("Simulation d'examen", 'Exam simulation'), icon: 'fa-clock' },
    { to: '/predictions', label: tr("Prédictions d'examens", 'Exam predictions'), icon: 'fa-bullseye' },
    { to: '/planification', label: tr('Planification', 'Planning'), icon: 'fa-calendar-days' },
    { to: '/progression', label: tr('Mes résultats', 'My results'), icon: 'fa-chart-simple' },
    { to: '/communaute', label: tr('Forum communautaire', 'Community forum'), icon: 'fa-comments' },
    { to: '/verification', label: tr('Vérification syllabus', 'Syllabus check'), icon: 'fa-clipboard-check' },
    { to: '/profil', label: tr('Mon profil', 'My profile'), icon: 'fa-user' },
];

/** En-tete public : logo + menu (burger sur mobile, liens sur grand ecran). */
export function PublicHeader() {
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const handleLogout = async () => { await logout(); navigate('/'); };
    const [open, setOpen] = useState(false);
    const { pathname } = useLocation();
    useEffect(() => setOpen(false), [pathname]);

    return (
        <header className={`v2-header ${user ? 'logged' : ''}`}>
            <style>{`
                .v2-header { position: sticky; top: 0; z-index: 50; background: rgba(255,255,255,.92); backdrop-filter: blur(10px); border-bottom: 1px solid ${C.line}; }
                .v2-header-in { max-width: 1160px; margin: 0 auto; padding: 12px 20px; display: flex; align-items: center; justify-content: space-between; gap: 16px; }
                .v2-links { display: flex; align-items: center; gap: 4px; }
                .v2-links a { padding: 8px 12px; border-radius: 10px; font-size: 14px; font-weight: 600; color: ${C.body}; text-decoration: none; }
                .v2-links a:hover, .v2-links a.on { background: ${C.mint}; color: ${C.green700}; }
                .v2-cta { padding: 10px 18px; border-radius: 12px; background: ${GRADIENT}; color: #fff !important; font-weight: 700; font-size: 14px; text-decoration: none; white-space: nowrap; }
                .v2-burger { display: none; background: none; border: 0; font-size: 24px; color: ${C.text}; cursor: pointer; padding: 6px; }
                .v2-header-in > .v2-cta { margin-left: auto; }
                .v2-drawer { display: none; }
                .v2-tools { position: relative; }
                .v2-tools summary { padding: 8px 12px; border-radius: 10px; font-size: 14px; font-weight: 600; color: ${C.body}; cursor: pointer; list-style: none; }
                .v2-tools summary::-webkit-details-marker { display: none; }
                .v2-tools-menu { position: absolute; top: 38px; right: 0; width: 260px; max-height: 70vh; overflow-y: auto; padding: 8px; background: #fff; border: 1px solid ${C.line}; border-radius: 12px; box-shadow: 0 12px 30px rgba(20,60,50,.14); }
                .v2-tools-menu a { display: block; }
                .v2-header.logged .v2-drawer a { display: flex; align-items: center; gap: 12px; padding: 10px; color: ${C.text}; text-decoration: none; font-weight: 600; border-radius: 10px; font-size: 14px; }
                .v2-header.logged .v2-drawer a:hover { background: ${C.mint}; }
                .v2-header.logged .v2-drawer a i { width: 20px; color: ${C.green700}; }
                @media (max-width: 860px) {
                    .v2-header.logged .v2-burger { display: block; }
                    .v2-tools { display: none; }
                    .v2-links, .v2-header-in > .v2-cta { display: none; }
                    .v2-burger { display: block; margin-left: auto; }
                    .v2-header { background: transparent; border-bottom: 0; position: relative; }
                    .v2-drawer.open { display: block; border-top: 1px solid ${C.line}; padding: 8px 16px 16px; background: #fff; }
                    .v2-drawer a { display: flex; align-items: center; gap: 12px; padding: 12px 8px; color: ${C.text}; text-decoration: none; font-weight: 600; border-radius: 10px; }
                    .v2-drawer a i { width: 20px; color: ${C.green700}; }
                    .v2-drawer .v2-cta { justify-content: center; margin-top: 8px; color: #fff; }
                }
            `}</style>
            <div className="v2-header-in">
                <Brand size={44} tagline />
                <nav className="v2-links">
                    {PUBLIC_LINKS().map(l => (
                        <Link key={l.to} to={l.to} className={pathname === l.to ? 'on' : ''}>{l.label}</Link>
                    ))}
                    {user && <details className="v2-tools">
                        <summary>{tr('Outils', 'Tools')} <i className="fas fa-chevron-down" style={{ fontSize: 10 }} /></summary>
                        <div className="v2-tools-menu">
                            {TOOLS().map(l => <Link key={l.to} to={l.to}>{l.label}</Link>)}
                        </div>
                    </details>}
                </nav>
                {user
                    ? <Link to="/dashboard" className="v2-cta">{tr('Mon espace', 'My space')}</Link>
                    : <Link to="/login" className="v2-cta">{tr('Se connecter', 'Log in')}</Link>}
                <button className="v2-burger" onClick={() => setOpen(o => !o)} aria-label="Menu">
                    <i className={`fas ${open ? 'fa-xmark' : 'fa-bars'}`} />
                </button>
            </div>
            <div className={`v2-drawer ${open ? 'open' : ''}`}>
                {PUBLIC_LINKS().map(l => (
                    <Link key={l.to} to={l.to}><i className={`fas ${l.icon}`} />{l.label}</Link>
                ))}
                {user
                    ? <>
                        <div style={{ margin: '10px 8px 4px', fontSize: 12, fontWeight: 700, color: C.muted, textTransform: 'uppercase', letterSpacing: .6 }}>{tr('Mes outils', 'My tools')}</div>
                        {TOOLS().map(l => (
                            <Link key={l.to} to={l.to}><i className={`fas ${l.icon}`} />{l.label}</Link>
                        ))}
                        <Link to="/confidentialite"><i className="fas fa-shield-halved" />{tr('Confidentialité', 'Privacy')}</Link>
                        <Link to="/conditions"><i className="fas fa-file-contract" />{tr("Conditions d'utilisation", 'Terms of use')}</Link>
                        <a href="#" onClick={e => { e.preventDefault(); handleLogout(); }}><i className="fas fa-right-from-bracket" />{tr('Se déconnecter', 'Log out')}</a>
                    </>
                    : <>
                        <Link to="/login"><i className="fas fa-right-to-bracket" />{tr('Se connecter', 'Log in')}</Link>
                        <Link to="/register" className="v2-cta">{tr('Créer un compte', 'Create an account')}</Link>
                    </>}
            </div>
        </header>
    );
}

/** Titre de section centre, avec petit trait vert dessous. */
export function SectionTitle({ title, sub }) {
    return (
        <div style={{ textAlign: 'center', marginBottom: 26 }}>
            <h2 style={{ fontSize: 'clamp(26px, 4vw, 34px)', fontWeight: 800, color: C.text, margin: 0, letterSpacing: -.4 }}>{title}</h2>
            <span style={{ display: 'block', width: 46, height: 4, borderRadius: 4, background: C.green700, margin: '10px auto 0' }} />
            {sub && <p style={{ color: C.muted, fontSize: 15, margin: '14px auto 0', maxWidth: 520, lineHeight: 1.5 }}>{sub}</p>}
        </div>
    );
}

/** Pastille ronde vert menthe avec une icone Font Awesome. */
export function IconBubble({ icon, size = 52, color = C.green700 }) {
    return (
        <span style={{
            width: size, height: size, borderRadius: size * 0.3, flexShrink: 0, background: C.mint,
            display: 'inline-flex', alignItems: 'center', justifyContent: 'center', color, fontSize: size * 0.42,
        }}>
            <i className={`fas ${icon}`} />
        </span>
    );
}

/** Initiale / photo de l'utilisateur. */
export function Avatar({ user, size = 40 }) {
    const letter = ((user?.prenom || user?.name || user?.nom || 'U')[0] || 'U').toUpperCase();
    const photo = user?.avatar_url || user?.avatar || user?.photo;
    return photo
        ? <img src={photo} alt="" style={{ width: size, height: size, borderRadius: '50%', objectFit: 'cover', border: `2px solid ${C.mintBorder}` }} />
        : <span style={{ width: size, height: size, borderRadius: '50%', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: C.mint, color: C.green700, fontWeight: 800, fontSize: size * 0.42, border: `2px solid ${C.mintBorder}` }}>{letter}</span>;
}

const TABS = () => [
    { to: '/', label: tr('Accueil', 'Home'), icon: 'fa-house', exact: true },
    { to: '/formations', label: tr('Cours', 'Courses'), icon: 'fa-graduation-cap' },
    { to: '/progression', label: tr('Résultats', 'Results'), icon: 'fa-chart-simple' },
    { to: '/profil', label: tr('Paramètres', 'Settings'), icon: 'fa-gear' },
];

/** Barre d'onglets du bas (mobile uniquement). */
export function BottomNav() {
    const { user } = useAuth();
    const { pathname } = useLocation();
    const isOn = t => (t.exact ? pathname === t.to : pathname.startsWith(t.to));
    return (
        <>
            <style>{`
                .v2-tabs { display: none; }
                @media (max-width: 760px) {
                    .v2-tabs { display: flex; position: fixed; left: 12px; right: 12px; bottom: 10px; z-index: 60; align-items: center;
                        background: #fff; border-radius: 22px; padding: 8px 6px; box-shadow: 0 10px 30px rgba(20,60,50,.15); }
                    .v2-tabs a { flex: 1; display: flex; flex-direction: column; align-items: center; gap: 4px; text-decoration: none;
                        font-size: 11px; font-weight: 600; color: #8A9693; padding: 4px 0; position: relative; }
                    .v2-tabs a i { font-size: 19px; }
                    .v2-tabs a.on { color: ${C.green700}; }
                    .v2-tabs a.on::after { content: ''; position: absolute; bottom: -6px; width: 34px; height: 3px; border-radius: 3px; background: ${C.green700}; }
                    .v2-tabs-space { height: 92px; }
                }
            `}</style>
            <nav className="v2-tabs">
                {TABS().map(t => {
                    const to = t.to === '/' && user ? '/dashboard' : (t.to === '/formations' && user ? '/mes-cours' : t.to);
                    const on = t.to === '/' ? (pathname === '/' || pathname === '/dashboard')
                        : t.to === '/formations' ? (isOn(t) || pathname === '/mes-cours') : isOn(t);
                    return <Link key={t.to} to={to} className={on ? 'on' : ''}><i className={`fas ${t.icon}`} />{t.label}</Link>;
                })}
                <Link to={user ? '/profil' : '/login'} style={{ flex: '0 0 56px' }} aria-label={tr('Mon profil', 'My profile')}><Avatar user={user} size={42} /></Link>
            </nav>
            <div className="v2-tabs-space" />
        </>
    );
}


/** Barre de titre des pages interieures : "‹  Titre  [action]" (maquettes). */
export function PageTop({ title, right = null, back = true }) {
    const navigate = useNavigate();
    return (
        <div style={{ display: 'grid', gridTemplateColumns: '44px 1fr 44px', alignItems: 'center', padding: '14px 0 10px' }}>
            {back
                ? <button onClick={() => (window.history.length > 1 ? navigate(-1) : navigate('/'))} aria-label={tr('Retour', 'Back')}
                    style={{ width: 40, height: 40, borderRadius: '50%', border: 0, background: '#fff', boxShadow: '0 4px 12px rgba(20,60,50,.10)', cursor: 'pointer', color: C.text, fontSize: 16 }}>
                    <i className="fas fa-chevron-left" />
                </button>
                : <span />}
            <h1 style={{ margin: 0, textAlign: 'center', fontSize: 19, fontWeight: 800, color: C.text }}>{title}</h1>
            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>{right}</div>
        </div>
    );
}

/**
 * Coquille commune des pages de la nouvelle charte : fond menthe, en-tete,
 * contenu centre (max 1100 px) et barre d'onglets du bas sur mobile.
 */
export function PageShell({ children, header = true, max = 1100 }) {
    const { user } = useAuth();
    return (
        <div style={{
            minHeight: '100vh', color: C.text, fontFamily: "'Inter', 'Segoe UI', sans-serif",
            background: `radial-gradient(55% 35% at 100% 0%, #D6F1E5 0%, transparent 70%), radial-gradient(40% 30% at 0% 60%, ${C.mint50} 0%, transparent 70%), #F7FBF9`,
        }}>
            {header && (user ? <AppHeader /> : <PublicHeader />)}
            <main style={{ maxWidth: max, margin: '0 auto', padding: '0 18px 30px' }}>{children}</main>
            {user ? <AppTabs /> : <BottomNav />}
        </div>
    );
}

/** Carte blanche arrondie standard. */
export function Card({ children, style, ...rest }) {
    return (
        <div {...rest} style={{ background: '#fff', borderRadius: 22, boxShadow: '0 8px 24px rgba(20,60,50,.07)', border: `1px solid ${C.line}`, ...style }}>
            {children}
        </div>
    );
}

/** Puce de filtre (Tous / Cours / Sujets...). */
export function Chip({ active, children, ...rest }) {
    return (
        <button type="button" {...rest} style={{
            display: 'inline-flex', alignItems: 'center', gap: 8, height: 40, padding: '0 18px', borderRadius: 999, cursor: 'pointer',
            border: 0, fontWeight: 600, fontSize: 14, whiteSpace: 'nowrap',
            background: active ? C.green700 : '#EEF3F1', color: active ? '#fff' : C.body,
        }}>{children}</button>
    );
}

/** Bouton principal vert degrade. */
export function PrimaryButton({ children, style, ...rest }) {
    return (
        <button {...rest} style={{
            display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 10, height: 52, padding: '0 26px', borderRadius: 16,
            border: 0, cursor: 'pointer', color: '#fff', fontWeight: 700, fontSize: 16, background: GRADIENT, boxShadow: '0 10px 22px rgba(12,107,79,.25)', ...style,
        }}>{children}</button>
    );
}
