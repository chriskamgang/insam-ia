// Coquille des ecrans "etudiant" d'apres les maquettes de Shalom (27/11/2026) :
// en-tete INSAM-IA (cloche + menu), menu lateral, titre de page avec retour, barre d'onglets du bas.
import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { tr, isEn } from '../../i18n';

export const K = {
    green: '#0E7A4F',
    greenDark: '#0B5E3E',
    greenSoft: '#E7F6EE',
    greenLine: '#BFE5D0',
    navy: '#14284B',
    navySoft: '#E8EDF7',
    gold: '#F2B518',
    text: '#13202B',
    muted: '#66727D',
    line: '#E5EAEE',
    bg: '#F6F8FA',
    blue: '#2563EB',
    purple: '#7C3AED',
    orange: '#F59E0B',
    red: '#E5484D',
};

const cycleLabel = (user) => {
    const n = String(user?.niveau || '');
    if (/^BTS/i.test(n)) return 'BTS';
    if (/^HND/i.test(n)) return 'HND';
    if (/^L/i.test(n)) return 'Licence';
    if (/^M/i.test(n)) return 'Master';
    return n || tr('Étudiant', 'Student');
};

export const levelLabel = (user) => (user?.niveau ? levelAccess(user).label : '') + (user?.semestre ? ` • ${tr('Semestre', 'Semester')} ${user.semestre}` : '');

/** "1 et 2", "1, 2, 3 et 4"… */
export const semText = (l) => (l.length > 1 ? `${l.slice(0, -1).join(', ')} ${tr('et', 'and')} ${l[l.length - 1]}` : String(l[0] ?? ''));
const ORD = () => ['', tr('1ère année', '1st year'), tr('2e année', '2nd year'), tr('3e année', '3rd year')];
// Niveaux du cahier des charges (30/11/2026) : Niveau N = semestres 1 a 2N, cumulatif.
// 1 Debut BTS, 2 BTS, 3 Licence (BTS 3 en sante), 4 Master 1, 5 Master 2 (S1 a S9) ; HND : niveaux 1 et 2.
export const levelAccess = (user, max) => {
    const s = String(user?.niveau || '').toUpperCase(), d = Number((s.match(/\d/) || [0])[0]) || 1;
    const hnd = /^HND/.test(s);
    const n = /^L/.test(s) ? 3 : /^M/.test(s) ? 3 + d : Math.min(d, 5);
    const name = hnd ? `HND ${n}` : ({ 1: tr('Début BTS', 'BTS Start'), 2: 'BTS', 3: /^BTS/.test(s) ? 'BTS 3' : tr('Licence', 'Bachelor\'s'), 4: 'Master 1', 5: 'Master 2' })[n];
    const semsOf = (k) => Array.from({ length: k === 5 ? 9 : 2 * k }, (_, i) => i + 1);
    const sems = semsOf(n), top = max || (hnd ? 2 : 5);
    const more = n < top ? semsOf(n + 1).filter(x => !sems.includes(x)) : [];
    return { n, title: `${tr('Niveau', 'Level')} ${n}`, name, label: `${tr('Niveau', 'Level')} ${n} (${name})`, sems, year: ORD()[Math.min(n, 3)] || '',
        next: more.length ? `${more.length > 1 ? tr(`Les semestres ${semText(more)} seront disponibles`, `Semesters ${semText(more)} will be available`) : tr(`Le semestre ${more[0]} sera disponible`, `Semester ${more[0]} will be available`)} ${tr('au Niveau', 'at Level')} ${n + 1}.` : null };
};

/** Carre "IA" du logo (maquettes). */
export function AppLogo({ size = 40 }) {
    return (
        <span style={{
            width: size, height: size, borderRadius: size * 0.24, flexShrink: 0, position: 'relative', overflow: 'hidden',
            display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
            background: `linear-gradient(150deg, #17A065, ${K.greenDark})`, color: '#fff', fontWeight: 800, fontSize: size * 0.4,
            boxShadow: '0 4px 10px rgba(14,122,79,.25)',
        }}>
            <i className="fas fa-graduation-cap" style={{ position: 'absolute', top: size * 0.08, fontSize: size * 0.26, opacity: .95 }} />
            <span style={{ marginTop: size * 0.22 }}>IA</span>
        </span>
    );
}

function Brand() {
    return (
        <Link className="app-brand" to="/dashboard" style={{ display: 'flex', alignItems: 'center', gap: 10, textDecoration: 'none', minWidth: 0 }}>
            <AppLogo size={40} />
            <span>
                <span style={{ display: 'block', fontWeight: 800, fontSize: 19, color: K.text, letterSpacing: -.2, lineHeight: 1.1 }}>INSAM-IA</span>
                <span style={{ display: 'block', fontSize: 11, color: K.muted, marginTop: 2 }}>{tr('Apprendre • Réviser • Réussir', 'Learn • Revise • Succeed')}</span>
            </span>
        </Link>
    );
}

// Menu lateral (maquette 10:10, premiere version).
const MENU_TOP = () => [
    { to: '/dashboard', label: tr('Accueil', 'Home'), icon: 'fa-house' },
    { to: '/profil', label: tr('Mon espace', 'My space'), icon: 'fa-user' },
    { to: '/session-bts/sujets?tab=anciens', label: tr('Anciens sujets', 'Past papers'), icon: 'fa-folder' },
    { to: '/communaute', label: tr('Forum', 'Forum'), icon: 'fa-comment-dots' },
];
const MENU_MID = () => [
    { to: '/parcours/syllabus', label: tr('Mes syllabus', 'My syllabuses'), icon: 'fa-file-lines' },
    { to: '/assistant', label: tr('Assistant IA', 'AI Assistant'), icon: 'fa-robot' },
    { to: '/formations', label: tr('Programmes de formation (PI)', 'Training programmes (PI)'), icon: 'fa-book-open', badge: tr('Nouveau', 'New') },
];
const MENU_REV = () => [
    { to: '/revision', label: tr('Révision', 'Revision'), sub: tr('Revoir vos cours et suivre votre progression', 'Review your courses and track your progress'), icon: 'fa-arrows-rotate' },
    { to: '/quiz', label: tr('Exercices & Quiz', 'Exercises & Quizzes'), sub: tr('Testez vos connaissances', 'Test your knowledge'), icon: 'fa-clipboard-check' },
    { to: '/progression', label: tr('Ma progression', 'My progress'), sub: tr('Suivez votre évolution', 'Track your improvement'), icon: 'fa-chart-line', strong: true },
];

export function SideMenu({ open, onClose }) {
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const { pathname } = useLocation();
    const on = (to) => pathname === to.split('?')[0];
    const go = (to) => { onClose(); navigate(to); };
    const name = user?.prenom || user?.name || 'Étudiant';

    const Item = ({ it }) => (
        <button className={`sm-item ${on(it.to) ? 'on' : ''}`} onClick={() => go(it.to)}>
            <i className={`fas ${it.icon}`} />
            <span className="sm-l">{it.label}</span>
            {it.badge ? <span className="sm-badge">{it.badge}</span> : <i className="fas fa-chevron-right sm-chev" />}
        </button>
    );
    const Rich = ({ it }) => (
        <button className={`sm-rich ${it.strong || on(it.to) ? 'on' : ''}`} onClick={() => go(it.to)}>
            <span className="sm-ico"><i className={`fas ${it.icon}`} /></span>
            <span className="sm-l"><b>{it.label}</b><small>{it.sub}</small></span>
            <i className="fas fa-chevron-right sm-chev" />
        </button>
    );

    return (
        <>
            <style>{`
                .sm-back { position: fixed; inset: 0; z-index: 90; background: rgba(15,30,40,.45); opacity: 0; pointer-events: none; transition: opacity .2s; }
                .sm-back.open { opacity: 1; pointer-events: auto; }
                .sm { position: fixed; top: 0; left: 0; bottom: 0; z-index: 91; width: min(330px, 86vw); background: #fff; overflow-y: auto;
                    transform: translateX(-102%); transition: transform .25s ease; display: flex; flex-direction: column; box-shadow: 10px 0 30px rgba(0,0,0,.12); }
                .sm.open { transform: none; }
                .sm-head { display: flex; align-items: center; justify-content: space-between; padding: 18px 16px 10px; }
                .sm-x { width: 34px; height: 34px; border-radius: 50%; border: 0; background: #F1F4F6; color: ${K.text}; cursor: pointer; font-size: 15px; }
                .sm-profile { margin: 6px 14px 10px; padding: 12px; border-radius: 16px; background: #F7F9FA; border: 1px solid ${K.line}; display: flex; align-items: center; gap: 12px; }
                .sm-av { position: relative; width: 44px; height: 44px; border-radius: 50%; background: ${K.greenSoft}; color: ${K.green}; display: flex; align-items: center; justify-content: center; font-size: 20px; flex-shrink: 0; }
                .sm-av em { position: absolute; right: -2px; bottom: -2px; width: 16px; height: 16px; border-radius: 50%; background: ${K.green}; color: #fff; font-size: 9px; display: flex; align-items: center; justify-content: center; border: 2px solid #fff; font-style: normal; }
                .sm-chip { margin-left: auto; padding: 4px 10px; border-radius: 999px; background: ${K.greenSoft}; color: ${K.green}; font-size: 12px; font-weight: 700; border: 0; cursor: pointer; white-space: nowrap; }
                .sm-list { padding: 0 12px; }
                .sm-item { width: 100%; display: flex; align-items: center; gap: 14px; padding: 11px 12px; border: 0; background: none; border-radius: 12px; cursor: pointer; text-align: left; color: ${K.text}; font-size: 14.5px; font-weight: 600; }
                .sm-item > i:first-child { width: 20px; text-align: center; color: ${K.green}; font-size: 16px; }
                .sm-item.on { background: ${K.greenSoft}; color: ${K.greenDark}; }
                .sm-l { flex: 1; min-width: 0; }
                .sm-chev { color: #9AA5AE; font-size: 12px; }
                .sm-badge { padding: 3px 8px; border-radius: 999px; background: ${K.greenSoft}; color: ${K.green}; font-size: 11px; font-weight: 700; }
                .sm-sep { height: 1px; background: ${K.line}; margin: 6px 12px; }
                .sm-sec { margin: 12px 14px 6px; font-size: 11.5px; font-weight: 800; color: ${K.muted}; letter-spacing: .6px; text-transform: uppercase; }
                .sm-rich { width: 100%; display: flex; align-items: center; gap: 12px; padding: 10px 12px; margin-bottom: 6px; border: 0; background: #F7F9FA; border-radius: 12px; cursor: pointer; text-align: left; color: ${K.text}; }
                .sm-rich.on { background: ${K.greenSoft}; }
                .sm-rich b { display: block; font-size: 14px; }
                .sm-rich small { display: block; font-size: 11.5px; color: ${K.muted}; margin-top: 2px; }
                .sm-ico { width: 34px; height: 34px; border-radius: 10px; display: flex; align-items: center; justify-content: center; color: ${K.green}; font-size: 17px; flex-shrink: 0; }
                .sm-foot { margin-top: auto; padding: 18px 12px 16px; text-align: center; font-size: 11px; color: ${K.muted};
                    background: radial-gradient(120% 70% at 50% 120%, #CDEFD9 0%, transparent 70%); }
                @media (min-width: 1021px) { .sm-back, .sm { display: none; } }
            `}</style>
            <div className={`sm-back ${open ? 'open' : ''}`} onClick={onClose} />
            <aside className={`sm ${open ? 'open' : ''}`} aria-hidden={!open}>
                <div className="sm-head">
                    <Brand />
                    <button className="sm-x" onClick={onClose} aria-label={tr('Fermer le menu', 'Close menu')}><i className="fas fa-xmark" /></button>
                </div>
                <div className="sm-profile">
                    <span className="sm-av"><i className="fas fa-user" /><em><i className="fas fa-check" /></em></span>
                    <span style={{ minWidth: 0 }}>
                        <b style={{ display: 'block', fontSize: 15, color: K.text, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{name}</b>
                        <small style={{ color: K.muted, fontSize: 12 }}>{tr('Étudiant INSAM-IA', 'INSAM-IA Student')}</small>
                    </span>
                    <button className="sm-chip" onClick={() => go('/inscription-academique')} title={tr('Modifier mon parcours', 'Edit my track')}>
                        {cycleLabel(user)} <i className="fas fa-chevron-down" style={{ fontSize: 9 }} />
                    </button>
                </div>
                <div className="sm-list">
                    {MENU_TOP().map(it => <Item key={it.to} it={it} />)}
                </div>
                <div className="sm-sep" />
                <div className="sm-list">
                    {MENU_MID().map(it => <Item key={it.to} it={it} />)}
                </div>
                <div className="sm-sec">{tr('Examens BTS', 'HND Exams')}</div>
                <div className="sm-list">
                    <Rich it={{ to: '/session-bts', label: tr('Session Examen BTS', 'HND Exam Session'), sub: tr('Sujets proposés & Anciens BTS', 'Suggested papers & Past HND papers'), icon: 'fa-award' }} />
                </div>
                <div className="sm-sec">{tr('Révision & évaluation', 'Revision & assessment')}</div>
                <div className="sm-list">
                    {MENU_REV().map(it => <Rich key={it.to} it={it} />)}
                </div>
                <div className="sm-sep" />
                <div className="sm-list">
                    <Item it={{ to: '/profil', label: tr('Paramètres', 'Settings'), icon: 'fa-gear' }} />
                    <button className="sm-item" onClick={async () => { onClose(); await logout(); navigate('/'); }}>
                        <i className="fas fa-right-from-bracket" />
                        <span className="sm-l">{tr('Se déconnecter', 'Log out')}</span>
                        <i className="fas fa-chevron-right sm-chev" />
                    </button>
                </div>
                <div className="sm-foot">{tr('© 2026 INSAM-IA. Tous droits réservés.', '© 2026 INSAM-IA. All rights reserved.')}</div>
            </aside>
        </>
    );
}

const TABS = () => [
    { to: '/dashboard', label: tr('Accueil', 'Home'), icon: 'fa-house' },
    { to: '/revision', label: tr('Révision', 'Revision'), icon: 'fa-brain' },
    { to: '/parcours/examens', label: tr('Examens', 'Exams'), icon: 'fa-file-circle-check' },
    { to: '/parcours/plus', label: tr('Plus', 'More'), icon: 'fa-ellipsis' },
];

export function AppTabs() {
    const { pathname } = useLocation();
    return (
        <>
            <style>{`
                .at { position: fixed; left: 0; right: 0; bottom: 0; z-index: 60; display: none; background: rgba(255,255,255,.97); border-top: 1px solid ${K.line};
                    padding: 6px 4px calc(8px + env(safe-area-inset-bottom)); box-shadow: 0 -6px 20px rgba(20,40,60,.06); }
                .at a { flex: 1; min-width: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4px; min-height: 48px; padding: 4px 0 2px; text-decoration: none; color: #6B7681; font-size: 11px; font-weight: 600; position: relative; }
                .at a i { font-size: 19px; }
                .at a.on { color: ${K.green}; }
                .at a.on::before { content: ''; position: absolute; top: -7px; width: 46px; height: 3px; border-radius: 3px; background: ${K.green}; }
                .at-space { display: none; height: calc(76px + env(safe-area-inset-bottom)); }
                @media (max-width: 1020px) { .at { display: flex; } .at-space { display: block; } }
            `}</style>
            <nav className="at">
                {TABS().map(t => (
                    <Link key={t.to} to={t.to} className={pathname === t.to || (t.to === '/parcours/plus' && ['/mes-cours', '/progression', '/profil', '/fiches', '/bibliotheque'].some(path => pathname.startsWith(path))) || (t.to !== '/dashboard' && pathname.startsWith(t.to + '/')) ? 'on' : ''}>
                        <i className={`fas ${t.icon}`} />{t.label}
                    </Link>
                ))}
            </nav>
            <div className="at-space" />
        </>
    );
}

/** En-tete des maquettes : logo, cloche, menu. */
export function AppHeader() {
    const [open, setOpen] = useState(false);
    const [search, setSearch] = useState('');
    const { pathname } = useLocation();
    const navigate = useNavigate();
    useEffect(() => setOpen(false), [pathname]);
    return (
        <>
            <style>{`
                .app-header-inner { max-width: 1240px; margin: 0 auto; padding: 10px 20px; display: flex; align-items: center; gap: 12px; }
                .app-desktop-nav { display: flex; align-items: center; gap: 18px; margin-left: auto; }
                .app-desktop-nav a, .app-desktop-nav summary { color: ${K.text}; font-size: 14px; font-weight: 600; text-decoration: none; cursor: pointer; }
                .app-desktop-nav a:hover, .app-desktop-nav summary:hover { color: ${K.green}; }
                .app-desktop-nav details { position: relative; }
                .app-desktop-nav summary { list-style: none; }
                .app-desktop-nav summary::-webkit-details-marker { display: none; }
                .app-desktop-tools { position: absolute; top: 32px; right: 0; width: 250px; max-height: 70vh; overflow-y: auto; padding: 8px; background: #fff; border: 1px solid ${K.line}; border-radius: 12px; box-shadow: 0 12px 30px rgba(20,40,60,.14); z-index: 70; }
                .app-desktop-tools a { display: block; padding: 10px; border-radius: 8px; }
                .app-desktop-tools a:hover { background: ${K.greenSoft}; }
                .app-header-search { display: flex; align-items: center; gap: 8px; width: 190px; height: 38px; padding: 0 12px; border: 1px solid ${K.line}; border-radius: 10px; background: #F7F9FA; color: ${K.muted}; }
                .app-header-search:focus-within { border-color: ${K.green}; background: #fff; box-shadow: 0 0 0 3px ${K.greenSoft}; }
                .app-header-search input { width: 100%; min-width: 0; border: 0; outline: 0; padding: 0; border-radius: 0; background: transparent; font-size: 13px; color: ${K.text}; }
                .app-mobile-search { display: none; color: ${K.text}; font-size: 19px; padding: 6px; }
                .app-menu-button { display: none; }
                @media (max-width: 1020px) { .app-desktop-nav, .app-header-search { display: none; } .app-mobile-search { display: block; margin-left: auto; } .app-menu-button { display: block; } }
                @media (max-width: 560px) {
                    .app-header-inner { padding: 8px 12px; gap: 8px; }
                    .app-brand > span:last-child > span:last-child { display: none !important; }
                    .app-brand > span:last-child > span:first-child { font-size: 17px !important; }
                    .app-brand > span:first-child { width: 36px !important; height: 36px !important; }
                    .app-mobile-search { padding: 10px; }
                    .at { padding-left: max(4px, env(safe-area-inset-left)); padding-right: max(4px, env(safe-area-inset-right)); }
                    .at a { font-size: 10.5px; }
                }
            `}</style>
            <header style={{ position: 'sticky', top: 0, zIndex: 50, background: 'rgba(255,255,255,.96)', backdropFilter: 'blur(8px)', borderBottom: `1px solid ${K.line}` }}>
                <div className="app-header-inner">
                    <Brand />
                    <nav className="app-desktop-nav" aria-label={tr('Navigation principale', 'Main navigation')}>
                        <Link to="/dashboard">{tr('Accueil', 'Home')}</Link>
                        <Link to="/mes-cours">{tr('Mes cours', 'My courses')}</Link>
                        <Link to="/progression">{tr('Progression', 'Progress')}</Link>
                        <Link to="/quiz">Quiz</Link>
                        <details>
                            <summary>{tr('Outils', 'Tools')} <i className="fas fa-chevron-down" style={{ fontSize: 10 }} /></summary>
                            <div className="app-desktop-tools">
                                {[...MENU_MID(), { to: '/session-bts', label: tr('Examens BTS', 'HND Exams') }, { to: '/session-bts/sujets?tab=anciens', label: tr('Anciens sujets', 'Past papers') }, ...MENU_REV(), { to: '/communaute', label: tr('Forum', 'Forum') }].map(it =>
                                    <Link key={it.to} to={it.to}>{it.label}</Link>
                                )}
                            </div>
                        </details>
                        <Link to="/profil">{tr('Mon espace', 'My space')}</Link>
                    </nav>
                    <form className="app-header-search" role="search" onSubmit={e => { e.preventDefault(); navigate(`/recherche?q=${encodeURIComponent(search.trim())}`); }}>
                        <i className="fas fa-magnifying-glass" aria-hidden="true" />
                        <input aria-label={tr('Rechercher une formation', 'Search for a programme')} placeholder={tr('Rechercher...', 'Search...')} value={search} onChange={e => setSearch(e.target.value)} />
                    </form>
                    <Link className="app-mobile-search" to="/recherche" aria-label={tr('Rechercher', 'Search')}><i className="fas fa-magnifying-glass" /></Link>
                    <button className="app-menu-button" onClick={() => setOpen(true)} aria-label="Menu" style={{ background: 'none', border: 0, fontSize: 22, color: K.text, cursor: 'pointer', padding: 6 }}>
                        <i className="fas fa-bars" />
                    </button>
                </div>
            </header>
            <SideMenu open={open} onClose={() => setOpen(false)} />
        </>
    );
}

/** Titre de page : fleche retour, titre, sous-titre et element a droite. */
export function AppTitle({ title, sub, right = null, back = true, onBack }) {
    const navigate = useNavigate();
    return (
        <div className="student-page-title" style={{ display: 'flex', alignItems: 'center', gap: 16, padding: '24px 0 22px' }}>
            {back && (
                <button onClick={onBack || (() => (window.history.length > 1 ? navigate(-1) : navigate('/dashboard')))} aria-label={tr('Retour', 'Back')}
                    style={{ width: 36, height: 36, borderRadius: '50%', border: 0, background: '#EEF2F5', color: K.text, cursor: 'pointer', flexShrink: 0, fontSize: 15 }}>
                    <i className="fas fa-arrow-left" />
                </button>
            )}
            <div style={{ flex: 1, minWidth: 0 }}>
                <h1 style={{ margin: 0, fontSize: 'clamp(24px, 3vw, 34px)', fontWeight: 800, color: K.text, letterSpacing: '-.04em', lineHeight: 1.15 }}>{title}</h1>
                {sub && <p style={{ margin: '7px 0 0', fontSize: 14, color: K.muted, lineHeight: 1.5 }}>{sub}</p>}
            </div>
            {right}
        </div>
    );
}

/** Page etudiant : espace de travail large sur ordinateur, navigation compacte sur mobile. */
export function AppShell({ children, tabs = true, max = 1040 }) {
    return (
        <div className="student-shell" style={{ minHeight: '100vh', background: K.bg, color: K.text, fontFamily: "'Inter', 'Segoe UI', sans-serif" }}>
            <style>{`
                .student-shell { background: radial-gradient(900px 420px at 0% 0%, #E9F6F0 0%, transparent 70%), #F6F8FA !important; overflow-x: clip; }
                .student-shell main.student-main { width: 100%; min-width: 0; padding: 4px 28px 64px; }
                .student-shell .student-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; }
                .student-shell .student-grid > * { min-width: 0; }
                .student-shell .student-overview-layout { display: grid; grid-template-columns: minmax(0, 1fr) 290px; align-items: start; gap: 20px; }
                .student-shell .student-overview-layout > * { min-width: 0; }
                .student-shell .student-overview-aside { position: sticky; top: 92px; }
                .student-shell .student-card { box-shadow: 0 8px 28px rgba(20,40,60,.045); transition: border-color .18s, box-shadow .18s, transform .18s; }
                .student-shell .student-card[style*="cursor: pointer"]:hover { border-color: ${K.greenLine} !important; box-shadow: 0 14px 32px rgba(20,40,60,.10); transform: translateY(-2px); }
                .student-shell .student-card:focus-within { border-color: ${K.green}; }
                @media (min-width: 561px) and (max-width: 1020px) {
                    .student-shell main.student-main { padding: 8px 22px 24px; }
                    .student-shell .student-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px; }
                    .student-shell .student-overview-layout { grid-template-columns: minmax(0, 1fr) 260px; gap: 16px; }
                    .student-shell .student-overview-aside { position: static; }
                }
                @media (max-width: 560px) {
                    .student-shell main.student-main { padding: 0 14px 18px; }
                    .student-page-title { padding: 16px 0 14px !important; gap: 10px !important; }
                    .student-page-title h1 { font-size: clamp(22px, 7vw, 28px) !important; }
                    .student-page-title p { font-size: 13px !important; }
                    .student-shell .student-grid, .student-shell .student-overview-layout { grid-template-columns: minmax(0, 1fr); gap: 10px; }
                    .student-shell .student-overview-aside { position: static; }
                    .student-shell .student-card { border-radius: 15px !important; }
                }
                @media (prefers-reduced-motion: reduce) {
                    .student-shell *, .at *, .sm { scroll-behavior: auto !important; transition-duration: .01ms !important; animation-duration: .01ms !important; }
                }
            `}</style>
            <AppHeader />
            <main className="student-main" style={{ maxWidth: max, margin: '0 auto' }}>{children}</main>
            {tabs && <AppTabs />}
        </div>
    );
}

export function Box({ children, style, ...rest }) {
    return <div {...rest} className={`student-card ${rest.className || ''}`} style={{ background: '#fff', borderRadius: 18, border: `1px solid ${K.line}`, boxShadow: '0 4px 14px rgba(20,40,60,.05)', ...style }}>{children}</div>;
}

export function GreenButton({ children, style, ...rest }) {
    return (
        <button {...rest} style={{
            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, width: '100%', height: 52, borderRadius: 14, border: 0,
            background: rest.disabled ? '#A9C9B9' : `linear-gradient(90deg, ${K.greenDark}, ${K.green})`, color: '#fff', fontWeight: 700, fontSize: 16,
            cursor: rest.disabled ? 'default' : 'pointer', boxShadow: rest.disabled ? 'none' : '0 8px 18px rgba(14,122,79,.25)', ...style,
        }}>{children}</button>
    );
}

export function GhostButton({ children, style, ...rest }) {
    return (
        <button {...rest} style={{
            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, width: '100%', height: 52, borderRadius: 14,
            border: `1.5px solid ${K.line}`, background: '#fff', color: K.text, fontWeight: 700, fontSize: 15, cursor: 'pointer', ...style,
        }}>{children}</button>
    );
}

/** Cercle de progression. */
export function Ring({ pct = 0, size = 120, stroke = 12, color = K.green, track = '#E3EEE8', children }) {
    const r = (size - stroke) / 2;
    const c = 2 * Math.PI * r;
    return (
        <span style={{ position: 'relative', width: size, height: size, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <svg width={size} height={size} style={{ position: 'absolute', inset: 0, transform: 'rotate(-90deg)' }}>
                <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={track} strokeWidth={stroke} />
                <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round"
                    strokeDasharray={c} strokeDashoffset={c * (1 - Math.max(0, Math.min(100, pct)) / 100)} style={{ transition: 'stroke-dashoffset .6s' }} />
            </svg>
            <span style={{ position: 'relative', textAlign: 'center' }}>{children}</span>
        </span>
    );
}

export function Bar({ pct = 0, color = K.green, height = 7 }) {
    return (
        <span style={{ display: 'block', height, borderRadius: height, background: '#E7ECEF', overflow: 'hidden' }}>
            <span style={{ display: 'block', height: '100%', width: `${Math.max(0, Math.min(100, pct))}%`, borderRadius: height, background: color, transition: 'width .5s' }} />
        </span>
    );
}

export function Pills({ items, value, onChange }) {
    return (
        <div style={{ display: 'flex', gap: 8, overflowX: 'auto', padding: '4px 0', scrollbarWidth: 'none' }}>
            {items.map(([k, l]) => (
                <button key={k} type="button" onClick={() => onChange(k)} style={{
                    height: 36, padding: '0 16px', borderRadius: 999, border: 0, cursor: 'pointer', whiteSpace: 'nowrap', fontWeight: 600, fontSize: 13.5,
                    background: value === k ? K.green : '#EDF1F4', color: value === k ? '#fff' : K.text,
                }}>{l}</button>
            ))}
        </div>
    );
}

export function SearchInput({ placeholder, value, onChange }) {
    return (
        <label style={{ display: 'flex', alignItems: 'center', gap: 10, height: 46, padding: '0 14px', borderRadius: 14, background: '#fff', border: `1px solid ${K.line}` }}>
            <i className="fas fa-magnifying-glass" style={{ color: K.muted }} />
            <input value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder}
                style={{ flex: 1, border: 0, outline: 'none', fontSize: 14, background: 'transparent', color: K.text }} />
        </label>
    );
}

export function Tip({ icon = 'fa-lightbulb', title, children, tone = 'green' }) {
    const tones = {
        green: [K.greenSoft, K.green], blue: ['#EAF1FE', K.blue], yellow: ['#FFF6DD', '#C98A00'], purple: ['#F1ECFE', K.purple],
    };
    const [bg, fg] = tones[tone] || tones.green;
    return (
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 14px', borderRadius: 14, background: bg }}>
            <i className={`fas ${icon}`} style={{ fontSize: 22, color: fg, width: 26, textAlign: 'center' }} />
            <div style={{ fontSize: 13, color: K.text, lineHeight: 1.45 }}>
                {title && <b style={{ display: 'block', marginBottom: 2 }}>{title}</b>}
                {children}
            </div>
        </div>
    );
}

/** Lien vers la lecture d'un fichier d'epreuve ou de cours (PDF direct, sinon conversion serveur). */
export function fileUrl(path) {
    if (!path) return null;
    if (path.startsWith('http')) return path;
    return path.toLowerCase().endsWith('.pdf') ? `/storage/${path}` : `/api/exams/view-pdf?path=${encodeURIComponent(path)}`;
}

export function formatSize(bytes) {
    if (!bytes) return 'PDF';
    return bytes >= 1048576 ? `PDF • ${(bytes / 1048576).toFixed(1).replace('.', isEn() ? '.' : ',')} ${tr('Mo', 'MB')}` : `PDF • ${Math.max(1, Math.round(bytes / 1024))} ${tr('Ko', 'KB')}`;
}
