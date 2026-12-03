import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../api';
import { useAuth } from '../context/AuthContext';
import { useLang } from '../context/LangContext';
import { C, GRADIENT, PageShell } from '../components/v2/ui';
import { useMyStats, formatDuration as fmtActivity, PointsPanel } from '../components/v2/activity';

// Profil (maquette du 26/11/2026) : avatar, 3 statistiques, menu, deconnexion.
// Les anciennes fonctions (edition, langue, infos du compte) s'ouvrent depuis le menu.

const css = `
.pf { max-width: 980px; margin: 0 auto; }
.pf-layout { display: grid; grid-template-columns: 380px 1fr; gap: 24px; align-items: start; }
.pf-id { text-align: center; padding: 8px 0 4px; }
.pf-avatar { position: relative; display: inline-block; padding: 5px; border-radius: 50%; background: #fff;
    box-shadow: 0 0 0 3px ${C.green300}, 0 14px 30px rgba(12,107,79,.18); }
.pf-avatar .in { width: 112px; height: 112px; border-radius: 50%; overflow: hidden; display: flex; align-items: center; justify-content: center;
    background: linear-gradient(145deg, ${C.mint} 0%, #CDEFE0 100%); color: ${C.green700}; font-size: 46px; font-weight: 800; }
.pf-avatar .in img { width: 100%; height: 100%; object-fit: cover; }
.pf-avatar .ok { position: absolute; right: 4px; bottom: 6px; width: 28px; height: 28px; border-radius: 50%; background: ${C.green500};
    color: #fff; border: 3px solid #fff; display: flex; align-items: center; justify-content: center; font-size: 11px; }
.pf-name { margin: 16px 0 4px; font-size: 24px; font-weight: 800; color: ${C.text}; letter-spacing: -.3px; }
.pf-mail { margin: 0; font-size: 14px; color: ${C.muted}; word-break: break-all; }
.pf-pills { display: flex; justify-content: center; gap: 8px; flex-wrap: wrap; margin-top: 14px; }
.pf-pill { display: inline-flex; align-items: center; gap: 6px; padding: 7px 18px; border-radius: 999px; background: ${C.mint};
    color: ${C.green700}; font-size: 13px; font-weight: 700; }
.pf-pill.alt { background: #fff; border: 1px solid ${C.mintBorder}; }

.pf-stats { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; margin-top: 22px; }
.pf-stat { background: #fff; border-radius: 18px; border: 1px solid ${C.line}; box-shadow: 0 8px 20px rgba(20,60,50,.06);
    padding: 14px 6px; text-align: center; min-width: 0; }
.pf-stat i { font-size: 20px; color: ${C.green700}; }
.pf-stat b { display: block; font-size: 22px; font-weight: 800; color: ${C.text}; margin-top: 6px; line-height: 1.1; }
.pf-stat small { display: block; font-size: 12px; color: ${C.muted}; margin-top: 3px; }

.pf-menu { background: #fff; border-radius: 22px; border: 1px solid ${C.line}; box-shadow: 0 8px 24px rgba(20,60,50,.07);
    padding: 6px 16px; margin-top: 18px; }
.pf-item { width: 100%; display: flex; align-items: center; gap: 14px; padding: 14px 2px; background: none; border: 0;
    border-bottom: 1px solid ${C.line}; cursor: pointer; font-family: inherit; font-size: 15px; font-weight: 600; color: ${C.text};
    text-decoration: none; text-align: left; }
.pf-item:last-child { border-bottom: 0; }
.pf-item > i:first-child { width: 24px; text-align: center; font-size: 18px; color: ${C.green700}; }
.pf-item .chev { margin-left: auto; font-size: 12px; color: ${C.muted}; transition: transform .15s; }
.pf-item.on { color: ${C.green700}; }
.pf-item.on .chev { transform: rotate(90deg); color: ${C.green700}; }

.pf-logout { width: 100%; display: flex; align-items: center; justify-content: center; gap: 10px; height: 52px; margin-top: 16px;
    border-radius: 16px; border: 1px solid ${C.mintBorder}; background: ${C.mint}; color: ${C.green700}; font-family: inherit;
    font-size: 15px; font-weight: 700; cursor: pointer; }
.pf-logout:disabled { opacity: .6; cursor: wait; }

.pf-card { background: #fff; border-radius: 22px; border: 1px solid ${C.line}; box-shadow: 0 8px 24px rgba(20,60,50,.07); padding: 22px 24px; }
.pf-card + .pf-card { margin-top: 18px; }
.pf-h3 { margin: 0 0 18px; font-size: 18px; font-weight: 800; color: ${C.text}; padding-left: 12px; border-left: 4px solid ${C.green700}; line-height: 1.2; }
.pf-field { display: flex; flex-direction: column; gap: 6px; }
.pf-field label { font-size: 13px; font-weight: 700; color: ${C.body}; }
.pf-input { width: 100%; height: 48px; padding: 0 14px; border-radius: 14px; border: 1.5px solid ${C.line}; background: #fff; font-family: inherit;
    font-size: 14px; color: ${C.text}; outline: none; box-sizing: border-box; transition: border-color .15s, box-shadow .15s; }
.pf-input:focus { border-color: ${C.green500}; box-shadow: 0 0 0 4px ${C.mint}; }
.pf-input[readonly] { background: ${C.mint50}; color: ${C.muted}; cursor: not-allowed; }
select.pf-input { cursor: pointer; }
.pf-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
.pf-alert { display: flex; align-items: center; gap: 8px; padding: 12px 14px; border-radius: 14px; font-size: 13px; font-weight: 600; margin-bottom: 16px; }
.pf-row { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 12px 0; border-bottom: 1px solid ${C.line}; font-size: 14px; }
.pf-row:last-child { border-bottom: 0; }
.pf-row span:first-child { color: ${C.muted}; }
.pf-row b { color: ${C.text}; font-weight: 700; }
.pf-lang { display: flex; gap: 10px; }
.pf-lang button { flex: 1; height: 48px; border-radius: 14px; font-family: inherit; font-weight: 700; font-size: 14px; cursor: pointer;
    display: flex; align-items: center; justify-content: center; gap: 8px; transition: all .15s; }
.pf-link { display: flex; align-items: center; gap: 12px; padding: 12px 0; border-bottom: 1px solid ${C.line}; text-decoration: none; color: ${C.text}; font-size: 14px; font-weight: 600; }
.pf-link:last-child { border-bottom: 0; }
.pf-link .ic { width: 38px; height: 38px; border-radius: 12px; background: ${C.mint}; color: ${C.green700}; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
.pf-link small { display: block; font-size: 12px; font-weight: 500; color: ${C.muted}; margin-top: 2px; }

@media (max-width: 860px) {
    .pf-layout { grid-template-columns: 1fr; gap: 18px; }
}
@media (max-width: 760px) {
    .pf-avatar .in { width: 104px; height: 104px; font-size: 42px; }
    .pf-name { font-size: 21px; }
    .pf-stat b { font-size: 19px; }
    .pf-stat small { font-size: 11px; }
    .pf-card { padding: 18px 16px; }
}
@media (max-width: 460px) {
    .pf-2 { grid-template-columns: 1fr; }
}
`;

const formatDuration = (secs) => {
    if (!secs) return null;
    const h = Math.floor(secs / 3600);
    const m = Math.round((secs % 3600) / 60);
    if (h >= 1) return `${h}h${m ? String(m).padStart(2, '0') : ''}`;
    return `${Math.max(1, m)} min`;
};

export default function Profile() {
    const { user, setUser, logout } = useAuth();
    const { lang, switchLang } = useLang();
    const myStats = useMyStats();
    const [followed, setFollowed] = useState(null);
    useEffect(() => {
        api.get('/api/my-courses')
            .then(r => setFollowed((r.data.courses || []).filter(c => c.progress > 0).length))
            .catch(() => setFollowed(null));
    }, []);
    const navigate = useNavigate();

    const [profile, setProfile] = useState(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [saved, setSaved] = useState(false);
    const [error, setError] = useState(null);
    const [loggingOut, setLoggingOut] = useState(false);

    /* Section ouverte depuis le menu (formulaire ouvert d'office sur grand ecran) */
    const [section, setSection] = useState(() =>
        (typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(min-width: 861px)').matches) ? 'profil' : null);
    const panelRef = useRef(null);

    /* Form fields */
    const [nom, setNom] = useState('');
    const [prenom, setPrenom] = useState('');
    const [filiere, setFiliere] = useState('');
    const [niveau, setNiveau] = useState('');
    const [categories, setCategories] = useState([]);

    /* Stats */
    const [stats, setStats] = useState({ quiz_count: 0, avg_score: null, time_spent: 0 });

    /* ── FETCH ── */
    useEffect(() => {
        api.get('/api/public/categories')
            .then(r => setCategories(r.data?.data || []))
            .catch(() => {});

        api.get('/api/me')
            .then(r => {
                const u = r.data.user || r.data;
                setProfile(u);
                const parts = (u.name || '').split(' ');
                setPrenom(u.prenom || parts[0] || '');
                setNom(u.nom || parts.slice(1).join(' ') || '');
                setFiliere(u.filiere || '');
                setNiveau(u.niveau || '');
            })
            .catch(() => setError('Impossible de charger le profil.'))
            .finally(() => setLoading(false));

        api.get('/api/my-results')
            .then(r => {
                const results = r.data.data || r.data || [];
                const count = results.length;
                const avg = count > 0
                    ? Math.round(results.reduce((s, r) => s + (r.score || 0), 0) / count)
                    : null;
                // Temps passe : somme des time_spent (secondes) envoyes avec chaque resultat, s'ils existent.
                const time = results.reduce((s, r) => s + (Number(r.time_spent) || 0), 0);
                setStats({ quiz_count: count, avg_score: avg, time_spent: time });
            })
            .catch(() => {});
    }, []);

    /* ── SAVE ── */
    const handleSave = async (e) => {
        e.preventDefault();
        setSaving(true);
        setError(null);
        try {
            const name = [prenom, nom].filter(Boolean).join(' ');
            const { data } = await api.put('/api/me', { name, filiere, niveau });
            const updated = data.user || data;
            setProfile(updated);
            if (setUser) setUser(updated);
            setSaved(true);
            setTimeout(() => setSaved(false), 3000);
        } catch (err) {
            setError(err.response?.data?.message || 'Erreur lors de la sauvegarde.');
        } finally {
            setSaving(false);
        }
    };

    const handleLogout = async () => {
        setLoggingOut(true);
        try { await logout(); } finally { navigate('/'); }
    };

    const openSection = (key) => {
        setSection(s => (s === key ? null : key));
        // Sur mobile le panneau est sous le menu : on y fait defiler.
        setTimeout(() => {
            if (panelRef.current && window.matchMedia && !window.matchMedia('(min-width: 861px)').matches) {
                panelRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
        }, 50);
    };

    /* ── LOADING ── */
    if (loading) {
        return (
            <PageShell>
                <div style={{ minHeight: '60vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <div style={{ textAlign: 'center', color: C.muted }}>
                        <i className="fas fa-spinner fa-spin" style={{ fontSize: 34, color: C.green700, marginBottom: 14 }} />
                        <p style={{ fontSize: 15 }}>Chargement du profil...</p>
                    </div>
                </div>
            </PageShell>
        );
    }

    const displayName = profile?.name || [prenom, nom].filter(Boolean).join(' ') || 'Utilisateur';
    const email = profile?.email || '';
    const role = profile?.role || 'etudiant';
    const photo = profile?.avatar_url || profile?.avatar || profile?.photo || user?.avatar_url || user?.avatar || user?.photo;

    const roleLabel = {
        admin: 'Administrateur',
        teacher: 'Enseignant',
        etudiant: 'Étudiant',
        student: 'Étudiant',
    }[role] || role;

    const levelLabel = stats.avg_score === null ? '—'
        : stats.avg_score >= 80 ? 'Expert'
            : stats.avg_score >= 60 ? 'Intermédiaire'
                : 'Débutant';

    const timeLabel = formatDuration(stats.time_spent);
    const statCards = [
        followed !== null
            ? { icon: 'fa-book-open', value: followed, label: 'Cours suivis' }
            : { icon: 'fa-clipboard-check', value: stats.quiz_count, label: 'Quiz complétés' },
        { icon: 'fa-trophy', value: stats.avg_score !== null ? `${stats.avg_score}%` : '—', label: 'Score moyen' },
        myStats
            ? { icon: 'fa-clock', value: fmtActivity(myStats.time.total_seconds), label: 'Temps passé' }
            : timeLabel
                ? { icon: 'fa-clock', value: timeLabel, label: 'Temps passé' }
                : { icon: 'fa-star', value: levelLabel, label: 'Niveau' },
    ];

    const MENU = [
        { key: 'profil', icon: 'fa-user', label: 'Mon Profil' },
        { key: 'resultats', icon: 'fa-chart-simple', label: 'Mes Résultats' },
        { key: 'parametres', icon: 'fa-gear', label: 'Paramètres' },
        { key: 'aide', icon: 'fa-circle-question', label: 'Aide & Support' },
    ];

    return (
        <PageShell>
            <style>{css}</style>
            <div className="pf">
                <div style={{ display: 'flex', justifyContent: 'flex-end', padding: '14px 0 0' }}>
                        <button type="button" onClick={() => openSection('parametres')} aria-label="Paramètres"
                            style={{ width: 40, height: 40, borderRadius: '50%', border: 0, background: '#fff', boxShadow: '0 4px 12px rgba(20,60,50,.10)', cursor: 'pointer', color: C.green700, fontSize: 17 }}>
                            <i className="fas fa-gear" />
                        </button>
                </div>

                <div className="pf-layout">
                    {/* ── Colonne maquette : identite, stats, menu ── */}
                    <div>
                        <div className="pf-id">
                            <div className="pf-avatar">
                                <div className="in">
                                    {photo ? <img src={photo} alt="" /> : (displayName || 'U').charAt(0).toUpperCase()}
                                </div>
                                <span className="ok"><i className="fas fa-check" /></span>
                            </div>
                            <h2 className="pf-name">{displayName}</h2>
                            <p className="pf-mail">{email}</p>
                            <div className="pf-pills">
                                <span className="pf-pill">{roleLabel}</span>
                                {filiere && <span className="pf-pill alt"><i className="fas fa-graduation-cap" />{filiere}</span>}
                                {niveau && <span className="pf-pill alt">{niveau}</span>}
                            </div>
                        </div>

                        <div className="pf-stats">
                            {statCards.map(s => (
                                <div key={s.label} className="pf-stat">
                                    <i className={`fas ${s.icon}`} />
                                    <b>{s.value}</b>
                                    <small>{s.label}</small>
                                </div>
                            ))}
                        </div>

                        {myStats && <div style={{ marginTop: 16 }}><PointsPanel stats={myStats} /></div>}

                        <nav className="pf-menu">
                            {MENU.map(m => (
                                <button key={m.key} type="button" className={`pf-item ${section === m.key ? 'on' : ''}`}
                                    onClick={() => openSection(m.key)} aria-expanded={section === m.key}>
                                    <i className={`fas ${m.icon}`} />{m.label}<i className="fas fa-chevron-right chev" />
                                </button>
                            ))}
                        </nav>

                        <button type="button" className="pf-logout" onClick={handleLogout} disabled={loggingOut}>
                            <i className={`fas ${loggingOut ? 'fa-spinner fa-spin' : 'fa-right-from-bracket'}`} />
                            Se déconnecter
                        </button>
                    </div>

                    {/* ── Panneau de la section choisie ── */}
                    <div ref={panelRef} style={{ minWidth: 0, scrollMarginTop: 16 }}>
                        {section === 'profil' && (
                            <div className="pf-card">
                                <h3 className="pf-h3">Informations personnelles</h3>

                                {error && (
                                    <div className="pf-alert" style={{ background: '#FDECEA', color: '#C0392B' }}>
                                        <i className="fas fa-circle-exclamation" />{error}
                                    </div>
                                )}
                                {saved && (
                                    <div className="pf-alert" style={{ background: C.mint, color: C.green700 }}>
                                        <i className="fas fa-circle-check" />Profil mis à jour avec succès !
                                    </div>
                                )}

                                <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                                    <div className="pf-2">
                                        <div className="pf-field">
                                            <label htmlFor="pf-prenom">Prénom</label>
                                            <input id="pf-prenom" className="pf-input" value={prenom} onChange={e => setPrenom(e.target.value)} placeholder="Votre prénom" />
                                        </div>
                                        <div className="pf-field">
                                            <label htmlFor="pf-nom">Nom</label>
                                            <input id="pf-nom" className="pf-input" value={nom} onChange={e => setNom(e.target.value)} placeholder="Votre nom" />
                                        </div>
                                    </div>

                                    <div className="pf-field">
                                        <label htmlFor="pf-email">Adresse e-mail</label>
                                        <div style={{ position: 'relative' }}>
                                            <input id="pf-email" className="pf-input" value={email} readOnly />
                                            <i className="fas fa-lock" style={{ position: 'absolute', right: 14, top: '50%', transform: 'translateY(-50%)', color: C.green300, fontSize: 13 }} />
                                        </div>
                                        <span style={{ fontSize: 12, color: C.muted }}>L'e-mail ne peut pas être modifié.</span>
                                    </div>

                                    <div className="pf-2">
                                        <div className="pf-field">
                                            <label htmlFor="pf-filiere">Filière</label>
                                            <select id="pf-filiere" className="pf-input" value={filiere} onChange={e => setFiliere(e.target.value)}>
                                                <option value="">Sélectionnez votre filière</option>
                                                {categories.map(cat => (
                                                    <option key={cat.id} value={cat.name}>{cat.name}</option>
                                                ))}
                                            </select>
                                        </div>
                                        <div className="pf-field">
                                            <label htmlFor="pf-niveau">Niveau</label>
                                            <select id="pf-niveau" className="pf-input" value={niveau} onChange={e => setNiveau(e.target.value)}>
                                                <option value="">Sélectionnez</option>
                                                <option value="BTS1">Niveau 1 – Début BTS</option>
                                                <option value="BTS2">Niveau 2 – BTS</option>
                                                <option value="LICENCE">Niveau 3 – Licence</option>
                                                <option value="BTS3">Niveau 3 – BTS 3 (santé)</option>
                                                <option value="M1">Niveau 4 – Master 1</option>
                                                <option value="M2">Niveau 5 – Master 2</option>
                                                <option value="HND1">HND – Level 1</option>
                                                <option value="HND2">HND – Level 2</option>
                                                {niveau === 'HND3' && <option value="HND3">HND 3</option>}
                                                {/^L\d$/.test(niveau) && <option value={niveau}>Licence ({niveau})</option>}
                                            </select>
                                        </div>
                                    </div>

                                    <button type="submit" disabled={saving} style={{
                                        display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 10, height: 50, padding: '0 26px',
                                        borderRadius: 16, border: 0, fontFamily: 'inherit', fontWeight: 700, fontSize: 15, color: '#fff',
                                        background: saving ? '#9AB5AC' : GRADIENT, boxShadow: saving ? 'none' : '0 10px 22px rgba(12,107,79,.22)',
                                        cursor: saving ? 'not-allowed' : 'pointer', alignSelf: 'flex-start',
                                    }}>
                                        {saving
                                            ? <><i className="fas fa-spinner fa-spin" /> Sauvegarde...</>
                                            : <><i className="fas fa-floppy-disk" /> Sauvegarder</>}
                                    </button>
                                </form>
                            </div>
                        )}

                        {section === 'resultats' && (
                            <div className="pf-card">
                                <h3 className="pf-h3">Mes statistiques</h3>
                                <div className="pf-row"><span>Quiz complétés</span><b>{stats.quiz_count}</b></div>
                                <div className="pf-row"><span>Score moyen</span><b style={{ color: C.green700 }}>{stats.avg_score !== null ? `${stats.avg_score}%` : '—'}</b></div>
                                <div className="pf-row"><span>Niveau</span><b>{levelLabel}</b></div>
                                {timeLabel && <div className="pf-row"><span>Temps passé</span><b>{timeLabel}</b></div>}
                                <Link to="/progression" style={{
                                    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, height: 48, marginTop: 16, borderRadius: 16,
                                    background: GRADIENT, color: '#fff', fontWeight: 700, fontSize: 15, textDecoration: 'none',
                                }}>
                                    Voir toute ma progression <i className="fas fa-arrow-right" />
                                </Link>
                            </div>
                        )}

                        {section === 'parametres' && (
                            <>
                                <div className="pf-card">
                                    <h3 className="pf-h3">Langue de l'interface</h3>
                                    <div className="pf-lang">
                                        {[{ code: 'fr', label: 'Français', flag: '🇫🇷' }, { code: 'en', label: 'English', flag: '🇬🇧' }].map(l => (
                                            <button key={l.code} type="button" onClick={() => switchLang(l.code)} style={{
                                                border: `2px solid ${lang === l.code ? C.green500 : C.line}`,
                                                background: lang === l.code ? C.mint : '#fff',
                                                color: lang === l.code ? C.green700 : C.body,
                                            }}>
                                                <span style={{ fontSize: 18 }}>{l.flag}</span>
                                                {l.label}
                                                {lang === l.code && <i className="fas fa-check" style={{ fontSize: 11 }} />}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                                <div className="pf-card">
                                    <h3 className="pf-h3">Informations du compte</h3>
                                    <div className="pf-row"><span>Rôle</span><b>{roleLabel}</b></div>
                                    <div className="pf-row">
                                        <span>Statut</span>
                                        <b style={{ color: C.green500, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                                            <span style={{ width: 8, height: 8, borderRadius: '50%', background: C.green500, display: 'inline-block' }} />Actif
                                        </b>
                                    </div>
                                    {profile?.created_at && (
                                        <div className="pf-row">
                                            <span>Membre depuis</span>
                                            <b>{new Date(profile.created_at).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })}</b>
                                        </div>
                                    )}
                                </div>
                            </>
                        )}

                        {section === 'aide' && (
                            <div className="pf-card">
                                <h3 className="pf-h3">Aide & Support</h3>
                                <Link to="/assistant" className="pf-link">
                                    <span className="ic"><i className="fas fa-robot" /></span>
                                    <span>Assistant IA<small>Posez vos questions sur vos cours</small></span>
                                    <i className="fas fa-chevron-right" style={{ marginLeft: 'auto', fontSize: 12, color: C.muted }} />
                                </Link>
                                <Link to="/communaute" className="pf-link">
                                    <span className="ic"><i className="fas fa-comments" /></span>
                                    <span>Forum communautaire<small>Échangez avec les autres étudiants</small></span>
                                    <i className="fas fa-chevron-right" style={{ marginLeft: 'auto', fontSize: 12, color: C.muted }} />
                                </Link>
                                <a href="mailto:contact@insam-ia.com" className="pf-link">
                                    <span className="ic"><i className="fas fa-envelope" /></span>
                                    <span>Nous contacter<small>contact@insam-ia.com</small></span>
                                    <i className="fas fa-chevron-right" style={{ marginLeft: 'auto', fontSize: 12, color: C.muted }} />
                                </a>
                            </div>
                        )}

                        {!section && error && (
                            <div className="pf-alert" style={{ background: '#FDECEA', color: '#C0392B' }}>
                                <i className="fas fa-circle-exclamation" />{error}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </PageShell>
    );
}
