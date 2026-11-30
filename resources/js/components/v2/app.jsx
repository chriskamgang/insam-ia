// Coquille des ecrans "etudiant" d'apres les maquettes de Shalom (27/11/2026) :
// en-tete INSAM-IA (cloche + menu), menu lateral, titre de page avec retour, barre d'onglets du bas.
import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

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
    return n || 'Étudiant';
};

export const levelLabel = (user) => {
    const n = String(user?.niveau || '');
    const d = (n.match(/\d/) || [''])[0];
    const s = /^(BTS|HND)/i.test(n) ? `${n.slice(0, 3).toUpperCase()} ${d}` : /^L/i.test(n) ? (d ? `Licence ${d}` : 'Licence') : /^M/i.test(n) ? `Master ${d}` : n;
    return s + (user?.semestre ? ` • Semestre ${user.semestre}` : '');
};

/** "1 et 2", "1, 2, 3 et 4"… */
export const semText = (l) => (l.length > 1 ? `${l.slice(0, -1).join(', ')} et ${l[l.length - 1]}` : String(l[0] ?? ''));
const ORD = ['', '1ère année', '2e année', '3e année'];
/** Niveau N = annees 1 a N (acces cumulatif) : { n, title, sems, year, next }. */
export const levelAccess = (user, max = 2) => {
    const s = String(user?.niveau || '');
    const n = Number((s.match(/\d/) || [0])[0]) || 1;
    if (/^L/i.test(s)) return { n: 1, title: 'Licence', sems: [5, 6], year: '1 an', next: null };
    if (/^M/i.test(s)) return { n, title: `Master ${n}`, sems: n === 2 ? [7, 8, 9] : [7, 8], year: ORD[n], next: n === 1 ? 'Le semestre 9 est disponible en Master 2.' : null };
    const sems = Array.from({ length: 2 * n }, (_, i) => i + 1);
    return { n, title: `Niveau ${n}`, sems, year: ORD[n], next: n < max ? `Les semestres ${2 * n + 1} et ${2 * n + 2} sont disponibles après le Niveau ${n + 1}.` : null };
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
        <Link to="/dashboard" style={{ display: 'flex', alignItems: 'center', gap: 10, textDecoration: 'none' }}>
            <AppLogo size={40} />
            <span>
                <span style={{ display: 'block', fontWeight: 800, fontSize: 19, color: K.text, letterSpacing: -.2, lineHeight: 1.1 }}>INSAM-IA</span>
                <span style={{ display: 'block', fontSize: 11, color: K.muted, marginTop: 2 }}>Apprendre • Réviser • Réussir</span>
            </span>
        </Link>
    );
}

// Menu lateral (maquette 10:10, premiere version).
const MENU_TOP = [
    { to: '/dashboard', label: 'Accueil', icon: 'fa-house' },
    { to: '/profil', label: 'Mon espace', icon: 'fa-user' },
    { to: '/session-bts/sujets?tab=anciens', label: 'Anciens sujets', icon: 'fa-folder' },
    { to: '/communaute', label: 'Forum', icon: 'fa-comment-dots' },
];
const MENU_MID = [
    { to: '/assistant', label: 'Assistant IA', icon: 'fa-robot' },
    { to: '/formations', label: 'Programmes de formation (PI)', icon: 'fa-book-open', badge: 'Nouveau' },
];
const MENU_REV = [
    { to: '/revision', label: 'Révision', sub: 'Revoir vos cours et suivre votre progression', icon: 'fa-arrows-rotate' },
    { to: '/quiz', label: 'Exercices & Quiz', sub: 'Testez vos connaissances', icon: 'fa-clipboard-check' },
    { to: '/progression', label: 'Ma progression', sub: 'Suivez votre évolution', icon: 'fa-chart-line', strong: true },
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
            `}</style>
            <div className={`sm-back ${open ? 'open' : ''}`} onClick={onClose} />
            <aside className={`sm ${open ? 'open' : ''}`} aria-hidden={!open}>
                <div className="sm-head">
                    <Brand />
                    <button className="sm-x" onClick={onClose} aria-label="Fermer le menu"><i className="fas fa-xmark" /></button>
                </div>
                <div className="sm-profile">
                    <span className="sm-av"><i className="fas fa-user" /><em><i className="fas fa-check" /></em></span>
                    <span style={{ minWidth: 0 }}>
                        <b style={{ display: 'block', fontSize: 15, color: K.text, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{name}</b>
                        <small style={{ color: K.muted, fontSize: 12 }}>Étudiant INSAM-IA</small>
                    </span>
                    <button className="sm-chip" onClick={() => go('/inscription-academique')} title="Modifier mon parcours">
                        {cycleLabel(user)} <i className="fas fa-chevron-down" style={{ fontSize: 9 }} />
                    </button>
                </div>
                <div className="sm-list">
                    {MENU_TOP.map(it => <Item key={it.to} it={it} />)}
                </div>
                <div className="sm-sep" />
                <div className="sm-list">
                    {MENU_MID.map(it => <Item key={it.to} it={it} />)}
                </div>
                <div className="sm-sec">Examens BTS</div>
                <div className="sm-list">
                    <Rich it={{ to: '/session-bts', label: 'Session Examen BTS', sub: 'Sujets proposés & Anciens BTS', icon: 'fa-award' }} />
                </div>
                <div className="sm-sec">Révision &amp; évaluation</div>
                <div className="sm-list">
                    {MENU_REV.map(it => <Rich key={it.to} it={it} />)}
                </div>
                <div className="sm-sep" />
                <div className="sm-list">
                    <Item it={{ to: '/profil', label: 'Paramètres', icon: 'fa-gear' }} />
                    <button className="sm-item" onClick={async () => { onClose(); await logout(); navigate('/'); }}>
                        <i className="fas fa-right-from-bracket" />
                        <span className="sm-l">Se déconnecter</span>
                        <i className="fas fa-chevron-right sm-chev" />
                    </button>
                </div>
                <div className="sm-foot">© 2026 INSAM-IA. Tous droits réservés.</div>
            </aside>
        </>
    );
}

const TABS = [
    { to: '/dashboard', label: 'Accueil', icon: 'fa-house' },
    { to: '/mes-cours', label: 'Mes Cours', icon: 'fa-book-open' },
    { to: '/progression', label: 'Progression', icon: 'fa-chart-column' },
    { to: '/quiz', label: 'Quiz', icon: 'fa-circle-question' },
    { to: '/profil', label: 'Mon Espace', icon: 'fa-user' },
];

export function AppTabs() {
    const { pathname } = useLocation();
    return (
        <>
            <style>{`
                .at { position: fixed; left: 0; right: 0; bottom: 0; z-index: 60; display: flex; background: #fff; border-top: 1px solid ${K.line};
                    padding: 6px 4px calc(8px + env(safe-area-inset-bottom)); box-shadow: 0 -6px 20px rgba(20,40,60,.06); }
                .at a { flex: 1; display: flex; flex-direction: column; align-items: center; gap: 4px; padding: 6px 0 2px; text-decoration: none; color: #6B7681; font-size: 11px; font-weight: 600; position: relative; }
                .at a i { font-size: 19px; }
                .at a.on { color: ${K.green}; }
                .at a.on::before { content: ''; position: absolute; top: -7px; width: 46px; height: 3px; border-radius: 3px; background: ${K.green}; }
                .at-space { height: 84px; }
                @media (min-width: 900px) { .at { left: 50%; transform: translateX(-50%); width: 640px; border-radius: 20px 20px 0 0; border: 1px solid ${K.line}; } }
            `}</style>
            <nav className="at">
                {TABS.map(t => (
                    <Link key={t.to} to={t.to} className={pathname === t.to || (t.to !== '/dashboard' && pathname.startsWith(t.to + '/')) ? 'on' : ''}>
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
    const { pathname } = useLocation();
    useEffect(() => setOpen(false), [pathname]);
    return (
        <>
            <header style={{ position: 'sticky', top: 0, zIndex: 50, background: 'rgba(255,255,255,.96)', backdropFilter: 'blur(8px)', borderBottom: `1px solid ${K.line}` }}>
                <div style={{ maxWidth: 1100, margin: '0 auto', padding: '10px 16px', display: 'flex', alignItems: 'center', gap: 12 }}>
                    <Brand />
                    <Link to="/dashboard" aria-label="Notifications" style={{ marginLeft: 'auto', position: 'relative', color: K.text, fontSize: 21, padding: 6 }}>
                        <i className="far fa-bell" />
                        <span style={{ position: 'absolute', top: 5, right: 5, width: 8, height: 8, borderRadius: '50%', background: K.red, border: '2px solid #fff' }} />
                    </Link>
                    <button onClick={() => setOpen(true)} aria-label="Menu" style={{ background: 'none', border: 0, fontSize: 22, color: K.text, cursor: 'pointer', padding: 6 }}>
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
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '16px 0 12px' }}>
            {back && (
                <button onClick={onBack || (() => (window.history.length > 1 ? navigate(-1) : navigate('/dashboard')))} aria-label="Retour"
                    style={{ width: 36, height: 36, borderRadius: '50%', border: 0, background: '#EEF2F5', color: K.text, cursor: 'pointer', flexShrink: 0, fontSize: 15 }}>
                    <i className="fas fa-arrow-left" />
                </button>
            )}
            <div style={{ flex: 1, minWidth: 0 }}>
                <h1 style={{ margin: 0, fontSize: 20, fontWeight: 800, color: K.text, letterSpacing: -.2 }}>{title}</h1>
                {sub && <p style={{ margin: '3px 0 0', fontSize: 12.5, color: K.muted }}>{sub}</p>}
            </div>
            {right}
        </div>
    );
}

/** Page etudiant : en-tete, contenu centre (largeur d'un telephone sur grand ecran), onglets du bas. */
export function AppShell({ children, tabs = true, max = 640 }) {
    return (
        <div style={{ minHeight: '100vh', background: K.bg, color: K.text, fontFamily: "'Inter', 'Segoe UI', sans-serif" }}>
            <AppHeader />
            <main style={{ maxWidth: max, margin: '0 auto', padding: '0 16px 24px' }}>{children}</main>
            {tabs && <AppTabs />}
        </div>
    );
}

export function Box({ children, style, ...rest }) {
    return <div {...rest} style={{ background: '#fff', borderRadius: 18, border: `1px solid ${K.line}`, boxShadow: '0 4px 14px rgba(20,40,60,.05)', ...style }}>{children}</div>;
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
    return bytes >= 1048576 ? `PDF • ${(bytes / 1048576).toFixed(1).replace('.', ',')} Mo` : `PDF • ${Math.max(1, Math.round(bytes / 1024))} Ko`;
}
