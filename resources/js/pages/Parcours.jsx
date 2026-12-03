// Cheminement « Mon parcours » (maquette de Shalom du 30/11/2026, 12:41), parcours a part entiere :
// Accueil -> Mes Semestres -> Mes Cours -> Lecon -> Exercices -> Resultat ; Revision (modes) ; Examens ; Plus.
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../api';
import { useAuth } from '../context/AuthContext';
import { AppShell, AppTitle, Box, Bar, Ring, GreenButton, K, levelAccess, semText } from '../components/v2/app';

// Barre du bas habituelle du site (demande de Chris, 30/11/2026 : ne pas la changer).
const Shell = ({ children }) => <AppShell>{children}</AppShell>;

const Loading = ({ text = 'Chargement…' }) => (
    <div style={{ textAlign: 'center', color: K.muted, padding: 30 }}><i className="fas fa-spinner fa-spin" style={{ color: K.green }} /> {text}</div>
);
const Back = ({ to, label = 'Retour', outline }) => {
    const navigate = useNavigate();
    const go = () => (to ? navigate(to) : navigate(-1));
    return outline
        ? <button onClick={go} style={{ width: '100%', height: 48, marginTop: 12, borderRadius: 14, border: `1.5px solid ${K.green}`, background: '#fff', color: K.green, fontWeight: 700, fontSize: 15, cursor: 'pointer' }}>{label}</button>
        : <button onClick={go} style={{ display: 'block', margin: '14px auto 0', border: 0, background: 'none', color: K.muted, fontWeight: 600, cursor: 'pointer' }}><i className="fas fa-arrow-left" /> {label}</button>;
};

/** Donnees communes : progression + cours (UE de l'etudiant, acces cumulatif). */
function useParcours() {
    const { setUser } = useAuth();
    const [prog, setProg] = useState(null);
    const [courses, setCourses] = useState(null);
    useEffect(() => {
        api.get('/api/academic/progression').then(r => setProg(r.data)).catch(() => setProg(false));
        api.get('/api/academic/courses').then(r => {
            setCourses(r.data);
            // Passage automatique au niveau superieur : le serveur l'a fait, on met l'etudiant a jour.
            if (r.data.promoted) {
                setUser(u => (u ? { ...u, niveau: r.data.niveau, semestre: null } : u));
                toast.success('Bravo ! Vous passez au niveau supérieur : de nouveaux semestres sont ouverts.');
            }
        }).catch(() => setCourses({ courses: [], global: 0 }));
    }, []);
    return { prog, courses };
}
const semOf = (c) => (c.semestre > 2 ? c.semestre : ((c.annee || 1) - 1) * 2 + (c.semestre || 1));
const levelLine = (user, acc) => acc.label;

function NeedSignup() {
    return (
        <Box style={{ padding: 22, textAlign: 'center' }}>
            <i className="fas fa-graduation-cap" style={{ fontSize: 34, color: K.green }} />
            <p style={{ color: K.muted, fontSize: 14 }}>Complétez votre inscription académique pour accéder à votre parcours.</p>
            <Link to="/inscription-academique" style={{ color: K.green, fontWeight: 700 }}>Compléter mon parcours</Link>
        </Box>
    );
}

/* ------------------------------ Accueil (carte + page) ------------------------------ */
function Tiles({ prog }) {
    const tiles = [
        { t: 'Cours', v: prog ? `${prog.cours?.pct ?? 0}%` : '…', icon: 'fa-book-open', color: K.blue, to: '/parcours/cours' },
        { t: 'Exercices', v: prog ? `${prog.exercices?.pct ?? 0}%` : '…', icon: 'fa-circle-check', color: K.green, to: '/parcours/cours' },
        { t: 'Quiz', v: prog ? `${prog.quiz?.pct ?? 0}%` : '…', icon: 'fa-star', color: K.gold, to: '/quiz/rapide' },
        { t: 'Préparation BTS', v: 'Sujets & corrigés', icon: 'fa-trophy', color: '#7C3AED', to: '/parcours/examens' },
    ];
    return (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            {tiles.map(x => (
                <Link key={x.t} to={x.to} style={{ textDecoration: 'none', color: K.text, border: `1px solid ${K.line}`, borderRadius: 16, padding: '12px 8px', textAlign: 'center', background: '#fff', boxShadow: '0 4px 14px rgba(20,40,60,.05)' }}>
                    <i className={`fas ${x.icon}`} style={{ fontSize: 26, color: x.color }} />
                    <span style={{ display: 'block', fontSize: 13, marginTop: 6, fontWeight: 600 }}>{x.t}</span>
                    <b style={{ fontSize: 14 }}>{x.v}</b>
                </Link>
            ))}
        </div>
    );
}

function GlobalRing({ g }) {
    return (
        <div style={{ position: 'relative', textAlign: 'center', padding: '14px 10px', borderRadius: 20, background: 'linear-gradient(160deg, #F3FAF6, #E4F4EB)', border: `1px solid ${K.greenLine}` }}>
            <b style={{ display: 'block', fontSize: 15, marginBottom: 10, color: K.text }}>Progression Globale</b>
            <div style={{ display: 'inline-block' }}>
                <Ring pct={g} size={130} stroke={12}>
                    <b style={{ display: 'block', fontSize: 28, color: K.text }}>{g}%</b>
                    <small style={{ color: K.muted }}>{g >= 75 ? 'Très bien !' : g >= 50 ? 'Bien !' : g > 0 ? 'Continuez !' : 'À vous de jouer'}</small>
                </Ring>
            </div>
            <i className="fas fa-chart-simple" style={{ position: 'absolute', right: 16, bottom: 16, fontSize: 22, color: K.green }} />
        </div>
    );
}

function Hello({ user, acc }) {
    const name = user?.prenom || (user?.name || '').split(' ')[0] || 'Étudiant';
    return (
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, margin: '6px 0 14px' }}>
            {user?.avatar
                ? <img src={user.avatar} alt="" style={{ width: 64, height: 64, borderRadius: '50%', objectFit: 'cover' }} />
                : <span style={{ width: 64, height: 64, borderRadius: '50%', background: K.navySoft, color: K.navy, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 24, fontWeight: 800 }}>{name[0]?.toUpperCase()}</span>}
            <span style={{ minWidth: 0 }}>
                <b style={{ display: 'block', fontSize: 18, color: K.navy }}>Bonjour, {name} !</b>
                <span style={{ display: 'block', fontSize: 13, color: K.navy, margin: '2px 0 6px' }}>{[user?.filiere, levelLine(user, acc)].filter(Boolean).join(' • ')}</span>
                <span style={{ padding: '3px 10px', borderRadius: 999, background: '#C8F0D9', color: K.green, fontSize: 12, fontWeight: 700 }}><i className="fas fa-circle-check" /> Déjà inscrit</span>
            </span>
        </div>
    );
}

/** Carte de l'accueil general (dashboard) : bouton « Accéder à mon parcours ». */
export function ParcoursCard() {
    const { user } = useAuth();
    const navigate = useNavigate();
    const [prog, setProg] = useState(null);
    useEffect(() => { api.get('/api/academic/progression').then(r => setProg(r.data)).catch(() => setProg(false)); }, []);
    if (!user?.category_id) return null;
    const acc = levelAccess(user);
    return (
        <section style={{ background: '#fff', border: `1px solid ${K.line}`, borderRadius: 22, padding: 18, margin: '18px 0' }}>
            <Hello user={user} acc={acc} />
            <div className="pc-grid" style={{ display: 'grid', gridTemplateColumns: 'minmax(170px, 1fr) 2fr', gap: 14, alignItems: 'center' }}>
                <GlobalRing g={prog?.global ?? 0} />
                <Tiles prog={prog} />
            </div>
            <div style={{ marginTop: 14 }}>
                <GreenButton onClick={() => navigate('/parcours/semestres')}>Accéder à mon parcours <i className="fas fa-arrow-right" /></GreenButton>
            </div>
            <style>{'@media (max-width: 560px) { .pc-grid { grid-template-columns: 1fr !important; } }'}</style>
        </section>
    );
}

export function ParcoursHome() {
    const { user } = useAuth();
    const navigate = useNavigate();
    const [prog, setProg] = useState(null);
    useEffect(() => { api.get('/api/academic/progression').then(r => setProg(r.data)).catch(() => setProg(false)); }, []);
    const acc = levelAccess(user);
    return (
        <Shell>
            <div style={{ height: 14 }} />
            <Hello user={user} acc={acc} />
            {!user?.category_id ? <NeedSignup /> : (
                <>
                    <div className="pc-grid" style={{ display: 'grid', gridTemplateColumns: 'minmax(250px, 1fr) 2fr', gap: 20, alignItems: 'stretch' }}>
                        <GlobalRing g={prog?.global ?? 0} />
                        <Tiles prog={prog} />
                    </div>
                    <div style={{ marginTop: 20 }}><GreenButton onClick={() => navigate('/parcours/semestres')}>Accéder à mon parcours <i className="fas fa-arrow-right" /></GreenButton></div>
                    <style>{'@media (max-width: 700px) { .pc-grid { grid-template-columns: 1fr !important; } }'}</style>
                </>
            )}
        </Shell>
    );
}

/* ---------------------------------- Mes Semestres ---------------------------------- */
export function ParcoursSemestres() {
    const { user } = useAuth();
    const navigate = useNavigate();
    const { courses } = useParcours();
    const acc = levelAccess(user, courses?.max_level || 2);
    const all = courses?.courses || [];
    const groups = useMemo(() => {
        const m = new Map();
        all.forEach(c => { const k = semOf(c); if (!m.has(k)) m.set(k, []); m.get(k).push(c); });
        return m;
    }, [all]);
    const sems = acc.sems;
    return (
        <Shell>
            <AppTitle title="Mes Semestres" sub="Votre parcours académique" onBack={() => navigate('/parcours')} />
            {!courses && <Loading />}
            {courses && !user?.category_id && <NeedSignup />}
            {courses && user?.category_id && (
                <>
                    <div className="student-grid">
                        {sems.map(x => {
                            const list = groups.get(x) || [];
                            const pct = list.length ? Math.round(list.reduce((t, c) => t + c.progress, 0) / list.length) : 0;
                                    const done = list.length > 0 && pct >= 100;
                            return (
                                <Box key={x} onClick={() => navigate(`/parcours/cours?annee=${Math.ceil(x / 2)}&semestre=${x}`)} style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '14px 16px', cursor: 'pointer',
                                    background: done ? K.greenSoft : '#fff', borderColor: done ? K.greenLine : K.line }}>
                                    <span style={{ width: 38, height: 38, borderRadius: '50%', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16, fontWeight: 800,
                                        background: done ? K.green : '#fff', color: done ? '#fff' : K.green, border: done ? 0 : `2px solid ${K.greenLine}` }}>
                                        {done ? <i className="fas fa-check" /> : x}
                                    </span>
                                    <span style={{ flex: 1, minWidth: 0 }}>
                                        <span style={{ display: 'flex', alignItems: 'center' }}>
                                            <b style={{ fontSize: 15.5, flex: 1 }}>Semestre {x}</b>
                                            <b style={{ fontSize: 13 }}>{pct}%</b>
                                        </span>
                                        <span style={{ display: 'block', margin: '6px 0 4px' }}><Bar pct={pct} color={K.green} /></span>
                                        <small style={{ color: done ? K.green : K.muted, fontWeight: 600 }}>
                                            {done ? <><i className="fas fa-circle-check" /> Terminé</> : !list.length ? 'Programme à compléter' : pct > 0 ? 'En cours' : 'À commencer'}
                                        </small>
                                    </span>
                                    <i className="fas fa-chevron-right" style={{ color: K.muted }} />
                                </Box>
                            );
                        })}
                    </div>
                    <Box style={{ display: 'flex', alignItems: 'center', gap: 14, padding: 16, marginTop: 14, background: '#EEF3FB', borderColor: '#DCE5F3' }}>
                        <i className="fas fa-trophy" style={{ fontSize: 36, color: K.gold }} />
                        <span style={{ flex: 1 }}>
                            <b style={{ display: 'block', fontSize: 15 }}>Votre niveau actuel</b>
                            <span style={{ display: 'block', fontSize: 13, color: K.navy, fontWeight: 600 }}>{levelLine(user, acc)}</span>
                            <small style={{ color: K.muted }}>Vous avez accès aux semestres {semText(acc.sems)}.</small>
                        </span>
                    </Box>
                    <div style={{ marginTop: 14 }}><GreenButton onClick={() => navigate('/parcours/progression')}>Voir les détails <i className="fas fa-arrow-right" /></GreenButton></div>
                </>
            )}
        </Shell>
    );
}

/* ---------------------------------- Mes Cours ---------------------------------- */
const MATIERE = [
    [/math|stat|alg[èe]bre|analyse|calcul|probab/i, 'fa-square-root-variable', '#2563EB'],
    [/info|algo|program|logiciel|web|syst[èe]me|base|donn|sql|r[ée]seau/i, 'fa-laptop-code', '#0EA5E9'],
    [/physique|chimie|[ée]lectr|m[ée]cani|[ée]nergie/i, 'fa-atom', '#6366F1'],
    [/anglais|english/i, 'fa-language', '#DC2626'],
    [/fran[çc]ais|expression|communication/i, 'fa-book', '#1D4ED8'],
    [/droit|juridi|l[ée]gisla/i, 'fa-scale-balanced', '#7C3AED'],
    [/compta|financ|gestion|[ée]conom|march|commerc/i, 'fa-chart-line', '#059669'],
    [/sant[ée]|soin|anatom|biolog|m[ée]dic/i, 'fa-heart-pulse', '#E11D48'],
];
const matIcon = (nom) => (MATIERE.find(([rx]) => rx.test(nom || '')) || [null, 'fa-book-open', K.green]).slice(1);

export function ParcoursCours() {
    const { user } = useAuth();
    const navigate = useNavigate();
    const [params, setParams] = useSearchParams();
    const { courses } = useParcours();
    const acc = levelAccess(user, courses?.max_level || 2);
    const all = courses?.courses || [];
    const years = [...new Set(acc.sems.map(s => Math.ceil(s / 2)))].sort((a, b) => a - b);
    const requestedYear = Number(params.get('annee'));
    const yr = years.includes(requestedYear) ? requestedYear : years[years.length - 1] || 1;
    const yearSemesters = acc.sems.filter(s => Math.ceil(s / 2) === yr);
    const requestedSemester = Number(params.get('semestre'));
    const selectedSemester = yearSemesters.includes(requestedSemester) ? requestedSemester : yearSemesters[0];
    const list = all.filter(c => acc.sems.includes(semOf(c)) && semOf(c) === selectedSemester);
    return (
        <Shell>
            <AppTitle title="Mes Cours" sub="Choisissez une matière" onBack={() => navigate('/parcours/semestres')} />
            {years.length > 1 && (
                <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
                    {years.map(y => {
                        const on = y === yr;
                        return (
                            <button key={y} onClick={() => setParams({ annee: y, semestre: (y - 1) * 2 + 1 })} style={{ flex: 1, padding: '12px 10px', borderRadius: 999, cursor: 'pointer', fontWeight: 700, fontSize: 14,
                                border: on ? 0 : `1px solid ${K.line}`, background: on ? `linear-gradient(90deg, ${K.greenDark}, ${K.green})` : '#fff', color: on ? '#fff' : K.text }}>
                                Année {y}
                            </button>
                        );
                    })}
                </div>
            )}
            {yearSemesters.length > 1 && <div style={{ display: 'flex', gap: 8, marginBottom: 14 }}>
                {yearSemesters.map(semester => <button key={semester} onClick={() => setParams({ annee: yr, semestre: semester })} aria-pressed={semester === selectedSemester} style={{ flex: 1, padding: '10px 12px', borderRadius: 12, cursor: 'pointer', fontWeight: 700, border: `1px solid ${semester === selectedSemester ? K.green : K.line}`, background: semester === selectedSemester ? K.greenSoft : '#fff', color: semester === selectedSemester ? K.greenDark : K.text }}>Semestre {semester}</button>)}
            </div>}
            {!courses && <Loading />}
            {courses && !user?.category_id && <NeedSignup />}
            {courses && user?.category_id && !list.length && <div style={{ textAlign: 'center', color: K.muted, padding: 20 }}>Aucun cours n’est encore publié pour cette année. Le programme sera affiché ici dès qu’il sera ajouté.</div>}
            <div className="student-grid">
                {list.map(c => {
                    const [icon, color] = matIcon(c.nom);
                    const ok = !!c.document_id;
                    return (
                        <Box key={c.id} onClick={() => ok && navigate(`/cours/${c.document_id}/revision?ue=${c.id}`)} style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '12px 14px', cursor: ok ? 'pointer' : 'default', opacity: ok ? 1 : .65 }}>
                            <span style={{ width: 48, height: 48, borderRadius: 12, background: `${color}18`, color, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22, flexShrink: 0 }}>
                                <i className={`fas ${icon}`} />
                            </span>
                            <span style={{ flex: 1, minWidth: 0 }}>
                                <b style={{ display: 'block', fontSize: 15, color: K.navy, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{c.nom}</b>
                                <small style={{ color: K.muted }}>
                                    {ok ? (c.chapters ? `${c.chapters} chapitre${c.chapters > 1 ? 's' : ''}` : `Semestre ${semOf(c)}`) : 'Bientôt disponible'}
                                    {c.progress > 0 ? ` • ${c.progress}%` : ''}
                                </small>
                            </span>
                            <i className="fas fa-chevron-right" style={{ color: K.navy }} />
                        </Box>
                    );
                })}
            </div>
            <Back to="/parcours/semestres" outline />
        </Shell>
    );
}

/* ---------------------------------- Lecon ---------------------------------- */
/** Chapitres d'un cours (meme regle que la page de cours : premier niveau de titre present au moins 2 fois). */
export function chaptersOf(content, fallback = 'Cours') {
    if (!content) return [];
    const lines = content.split('\n');
    const clean = (l) => l.replace(/^#+\s*/, '').replace(/\*\*|__/g, '').trim();
    const counts = [1, 2, 3].map(n => lines.filter(l => new RegExp(`^#{${n}} `).test(l)).length);
    const level = [1, 2, 3].find((n, i) => counts[i] >= 2) || [1, 2, 3].find((n, i) => counts[i] >= 1) || 0;
    const out = [];
    let cur = { title: '', content: '' };
    for (const line of lines) {
        const m = line.match(/^(#{1,6}) /);
        if (m && m[1].length === level) { out.push(cur); cur = { title: clean(line), content: '' }; }
        else if (!(m && m[1].length < level)) cur.content += line + '\n';
    }
    out.push(cur);
    const intro = out.shift();
    if (intro && intro.content.replace(/[-\s*_]/g, '').length > 0) out.unshift({ ...intro, title: 'Introduction' });
    const res = out.filter(c => c.title);
    return res.length ? res : [{ title: fallback, content }];
}
/** « Au programme » : sous-titres du chapitre, sinon premieres puces. */
const programme = (ch) => {
    const l = ch.content.split('\n');
    const clean = (x) => x.replace(/^#+\s*|^\s*[-*•]\s+|^\s*\d+[.)]\s+/, '').replace(/\*\*|__|`/g, '').replace(/:$/, '').trim();
    let items = l.filter(x => /^#{2,6} /.test(x)).map(clean);
    if (items.length < 2) items = l.filter(x => /^\s*([-*•]|\d+[.)])\s+/.test(x)).map(clean);
    return items.filter(x => x && x.length < 90).slice(0, 5);
};

function useDoc(docId) {
    const [doc, setDoc] = useState(null);
    useEffect(() => {
        api.get(`/api/academic/documents/${docId}`).then(r => setDoc(r.data.document || r.data.data || r.data)).catch(() => setDoc(false));
    }, [docId]);
    return doc;
}

/** Ancienne adresse de la lecon : la lecon est la page de cours (cahier des charges 5.4). */
export function LeconRedirect() {
    const { docId } = useParams();
    const [params] = useSearchParams();
    const navigate = useNavigate();
    useEffect(() => { navigate(`/cours/${docId}/revision${params.get('ue') ? `?ue=${params.get('ue')}` : ''}`, { replace: true }); }, [docId]);
    return null;
}

export function ParcoursLecon() {
    const { docId } = useParams();
    const [params, setParams] = useSearchParams();
    const navigate = useNavigate();
    const doc = useDoc(docId);
    const chs = useMemo(() => chaptersOf(doc?.content, doc?.title), [doc]);
    const n = Math.min(Number(params.get('c')) || 0, Math.max(chs.length - 1, 0));
    const ch = chs[n];
    const [tab, setTab] = useState('resume');
    const [completed, setCompleted] = useState(false);
    const [savingCompletion, setSavingCompletion] = useState(false);
    const [completionError, setCompletionError] = useState('');
    const ueId = params.get('ue');
    useEffect(() => {
        if (!ueId) return;
        api.get('/api/course-progress/check-completed', { params: { ue_id: ueId } })
            .then(r => setCompleted(!!r.data.completed)).catch(() => setCompleted(false));
    }, [ueId]);
    const key = `insam-notes-${docId}-${n}`;
    const [notes, setNotes] = useState('');
    useEffect(() => { setNotes(localStorage.getItem(key) || ''); setTab('resume'); }, [key]);
    const go = (i) => setParams({ ...(params.get('ue') ? { ue: params.get('ue') } : {}), c: i });
    const label = ch ? (ch.title === 'Introduction' ? 'Introduction' : `Chapitre ${chs[0]?.title === 'Introduction' ? n : n + 1}`) : '';
    const prog = ch ? programme(ch) : [];

    return (
        <Shell>
            <AppTitle title="Leçon" sub={doc ? `${doc.title}${label ? ` – ${label}` : ''}` : ''} />
            {doc === null && <Loading />}
            {doc === false && <Box style={{ padding: 20, textAlign: 'center', color: K.muted }}>Ce cours est introuvable.</Box>}
            {ch && (
                <>
                    <div onClick={() => navigate(`/cours/${docId}/revision?tab=video`)} style={{ position: 'relative', height: 190, borderRadius: 18, overflow: 'hidden', cursor: 'pointer',
                        background: `radial-gradient(circle at 30% 30%, #1E4FA0, ${K.navy} 70%)`, color: '#fff' }}>
                        <i className="fas fa-chalkboard" style={{ position: 'absolute', left: 18, top: 16, fontSize: 64, opacity: .12 }} />
                        <b style={{ position: 'absolute', left: 16, right: 16, top: 14, fontSize: 13, opacity: .85, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{ch.title}</b>
                        <span style={{ position: 'absolute', left: '50%', top: '46%', transform: 'translate(-50%,-50%)', width: 64, height: 64, borderRadius: '50%', background: 'rgba(0,0,0,.55)', border: '3px solid #fff',
                            display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22 }}><i className="fas fa-play" style={{ marginLeft: 4 }} /></span>
                        <span style={{ position: 'absolute', left: 14, right: 14, bottom: 12, display: 'flex', alignItems: 'center', gap: 10, fontSize: 12 }}>
                            <i className="fas fa-circle" style={{ fontSize: 9 }} />
                            <span style={{ flex: 1, height: 3, borderRadius: 3, background: 'rgba(255,255,255,.35)' }} />
                            <span>Vidéo du chapitre</span>
                            <i className="fas fa-volume-high" /><i className="fas fa-expand" />
                        </span>
                    </div>
                    <div style={{ display: 'flex', marginTop: 14, background: '#EEF2F5', borderRadius: 14, padding: 4 }}>
                        {[['resume', 'Résumé'], ['notes', 'Notes']].map(([k, t]) => (
                            <button key={k} onClick={() => setTab(k)} style={{ flex: 1, padding: '10px 0', border: 0, borderRadius: 11, cursor: 'pointer', fontWeight: 700, fontSize: 14,
                                background: tab === k ? '#fff' : 'transparent', color: tab === k ? K.green : K.text, borderBottom: tab === k ? `2px solid ${K.green}` : 0 }}>{t}</button>
                        ))}
                    </div>
                    <Box style={{ padding: 16, marginTop: 10 }}>
                        {tab === 'resume' ? (
                            <>
                                <b style={{ display: 'block', fontSize: 15, marginBottom: 8 }}>Au programme :</b>
                                {(prog.length ? prog : [ch.title]).map(x => (
                                    <div key={x} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '5px 0', fontSize: 14 }}>
                                        <i className="fas fa-circle-check" style={{ color: K.green }} /> {x}
                                    </div>
                                ))}
                                <button onClick={() => navigate(`/cours/${docId}/revision`)} style={{ marginTop: 10, border: 0, background: 'none', color: K.green, fontWeight: 700, cursor: 'pointer', padding: 0 }}>
                                    Lire le cours complet <i className="fas fa-arrow-right" />
                                </button>
                            </>
                        ) : (
                            <textarea value={notes} onChange={e => { setNotes(e.target.value); localStorage.setItem(key, e.target.value); }} placeholder="Vos notes sur ce chapitre (enregistrées sur cet appareil)…"
                                style={{ width: '100%', minHeight: 130, border: 0, outline: 'none', resize: 'vertical', fontSize: 14, fontFamily: 'inherit' }} />
                        )}
                    </Box>
                    {chs.length > 1 && (
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', margin: '10px 2px 0', fontSize: 13 }}>
                            <button disabled={n === 0} onClick={() => go(n - 1)} style={{ border: 0, background: 'none', color: n === 0 ? '#B8C1C8' : K.green, fontWeight: 700, cursor: 'pointer' }}><i className="fas fa-chevron-left" /> Précédent</button>
                            <span style={{ color: K.muted }}>{n + 1} / {chs.length}</span>
                            <button disabled={n >= chs.length - 1} onClick={() => go(n + 1)} style={{ border: 0, background: 'none', color: n >= chs.length - 1 ? '#B8C1C8' : K.green, fontWeight: 700, cursor: 'pointer' }}>Suivant <i className="fas fa-chevron-right" /></button>
                        </div>
                    )}
                    <div style={{ marginTop: 14 }}>
                        <GreenButton onClick={() => navigate(`/parcours/exercices/${docId}?c=${n}${params.get('ue') ? `&ue=${params.get('ue')}` : ''}`)}>Commencer les exercices <i className="fas fa-arrow-right" /></GreenButton>
                    </div>
                    {ueId && n === chs.length - 1 && (
                        <div style={{ marginTop: 12 }}>
                            <button disabled={completed || savingCompletion} onClick={async () => {
                                setSavingCompletion(true); setCompletionError('');
                                try {
                                    await api.post('/api/course-progress/mark-completed', { ue_id: Number(ueId) });
                                    setCompleted(true);
                                } catch { setCompletionError('Impossible d’enregistrer la fin du cours.'); }
                                finally { setSavingCompletion(false); }
                            }} style={{ width: '100%', minHeight: 48, borderRadius: 14, border: `1px solid ${K.greenLine}`, background: completed ? K.greenSoft : '#fff', color: K.greenDark, fontWeight: 700, cursor: completed ? 'default' : 'pointer' }}>
                                <i className={`fas ${completed ? 'fa-circle-check' : 'fa-check'}`} /> {completed ? 'Cours terminé' : savingCompletion ? 'Enregistrement…' : 'Marquer ce cours comme terminé'}
                            </button>
                            {completionError && <p role="alert" style={{ marginTop: 8, color: K.red, fontSize: 13 }}>{completionError}</p>}
                        </div>
                    )}
                </>
            )}
        </Shell>
    );
}

/* ------------------------------ Exercices + Resultat ------------------------------ */
export function ParcoursExercices() {
    const { docId } = useParams();
    const [params] = useSearchParams();
    const navigate = useNavigate();
    const doc = useDoc(docId);
    const parsed = useMemo(() => chaptersOf(doc?.content, doc?.title), [doc]);
    // Chapitre choisi sur la page de cours (par son titre) ; sinon par son rang.
    const wanted = params.get('t');
    const chs = useMemo(() => (wanted && parsed.length && !parsed.some(c => c.title === wanted) ? [...parsed, { title: wanted, content: '' }] : parsed), [parsed, wanted]);
    const byTitle = wanted ? chs.findIndex(c => c.title === wanted) : -1;
    const n = byTitle >= 0 ? byTitle : Math.min(Number(params.get('c')) || 0, Math.max(chs.length - 1, 0));
    const ch = chs[n];
    const [qs, setQs] = useState(null);
    const [err, setErr] = useState('');
    const [i, setI] = useState(0);
    const [pick, setPick] = useState(null);
    const [answers, setAnswers] = useState([]);
    const [end, setEnd] = useState(null);
    const [showCorr, setShowCorr] = useState(false);
    const start = useRef(Date.now());

    useEffect(() => {
        if (!ch) return;
        setQs(null); setErr(''); setI(0); setPick(null); setAnswers([]); setEnd(null); setShowCorr(false);
        api.post('/api/course-ai/quiz', { document_id: Number(docId), chapter_title: ch.title, chapter_content: ch.content.slice(0, 20000) })
            .then(r => { setQs((r.data.questions || []).slice(0, 10)); start.current = Date.now(); })
            .catch(e => setErr(e.response?.data?.message || 'Impossible de préparer les exercices pour le moment.'));
    }, [docId, ch?.title]);

    const finish = (all) => {
        const good = all.filter((a, k) => a === qs[k].correct).length;
        const secs = Math.round((Date.now() - start.current) / 1000);
        setEnd({ good, bad: all.length - good, secs });
        api.post('/api/academic/quick-quiz/result', { title: `${doc?.title || 'Cours'} – ${ch.title}`.slice(0, 255), correct: good, total: all.length }).catch(() => {});
    };
    const next = () => {
        if (pick === null) return;
        const all = [...answers, pick];
        setAnswers(all); setPick(null);
        if (i + 1 >= qs.length) finish(all); else setI(i + 1);
    };
    const subject = doc ? `${doc.title}${ch ? ` – ${ch.title === 'Introduction' ? 'Introduction' : `Chapitre ${chs[0]?.title === 'Introduction' ? n : n + 1}`}` : ''}` : '';

    if (end) {
        const pct = Math.round(100 * end.good / (end.good + end.bad));
        const word = pct >= 90 ? 'Excellent !' : pct >= 70 ? 'Très bien !' : pct >= 50 ? 'Bien !' : 'Courage !';
        const m = Math.floor(end.secs / 60), s = end.secs % 60;
        const hasNext = n < chs.length - 1;
        return (
            <Shell>
                <AppTitle title="Résultat" sub={`Exercice – ${doc?.title || ''}`} />
                <div style={{ textAlign: 'center', position: 'relative' }}>
                    <div style={{ display: 'inline-block' }}>
                        <Ring pct={pct} size={170} stroke={14} color={pct >= 50 ? K.green : '#F97316'}>
                            <b style={{ display: 'block', fontSize: 38, color: K.navy }}>{pct}%</b>
                            <span style={{ fontSize: 15, color: K.text }}>{word}</span>
                        </Ring>
                    </div>
                    {pct >= 50 && <span style={{ display: 'inline-flex', width: 36, height: 36, borderRadius: '50%', background: K.green, color: '#fff', alignItems: 'center', justifyContent: 'center', border: '3px solid #fff', marginTop: -24, position: 'relative' }}><i className="fas fa-check" /></span>}
                </div>
                <div style={{ display: 'grid', gap: 8, margin: '14px 24px' }}>
                    <span style={{ fontSize: 15 }}><i className="fas fa-circle-check" style={{ color: K.green, width: 24 }} /> {end.good} Bonne{end.good > 1 ? 's' : ''} réponse{end.good > 1 ? 's' : ''}</span>
                    <span style={{ fontSize: 15 }}><i className="fas fa-circle-xmark" style={{ color: '#DC2626', width: 24 }} /> {end.bad} Mauvaise{end.bad > 1 ? 's' : ''} réponse{end.bad > 1 ? 's' : ''}</span>
                    <span style={{ fontSize: 15 }}><i className="far fa-clock" style={{ width: 24 }} /> Temps passé : {m ? `${m} min ${s ? `${s} s` : ''}` : `${s} s`}</span>
                </div>
                <Box style={{ padding: 14, textAlign: 'center', background: K.greenSoft, borderColor: K.greenLine }}>
                    <b style={{ display: 'block', marginBottom: 4 }}>Conseil :</b>
                    <span style={{ fontSize: 13.5 }}>{pct >= 90 ? `Bravo ! Vous maîtrisez « ${ch.title} ». Passez à la suite.` : `Revoyez « ${ch.title} » pour améliorer encore votre score.`}</span>
                </Box>
                {showCorr && (
                    <div style={{ display: 'grid', gap: 8, marginTop: 12 }}>
                        {qs.map((q, k) => (
                            <Box key={k} style={{ padding: 12 }}>
                                <b style={{ display: 'block', fontSize: 14 }}>{k + 1}. {q.question}</b>
                                <div style={{ fontSize: 13, marginTop: 6, color: answers[k] === q.correct ? K.green : '#DC2626' }}>
                                    Votre réponse : {q.options[answers[k]] ?? '—'} {answers[k] === q.correct ? '✓' : '✗'}
                                </div>
                                {answers[k] !== q.correct && <div style={{ fontSize: 13, color: K.green }}>Bonne réponse : {q.options[q.correct]}</div>}
                                {q.explanation && <div style={{ fontSize: 12.5, color: K.muted, marginTop: 4 }}>{q.explanation}</div>}
                            </Box>
                        ))}
                    </div>
                )}
                <div style={{ display: 'grid', gap: 10, marginTop: 14 }}>
                    <GreenButton onClick={() => setShowCorr(v => !v)}>{showCorr ? 'Masquer la correction' : 'Voir la correction'} <i className="fas fa-arrow-right" /></GreenButton>
                    <GreenButton onClick={() => navigate(`/cours/${docId}/revision${params.get('ue') ? `?ue=${params.get('ue')}` : ''}`)}>Continuer <i className="fas fa-arrow-right" /></GreenButton>
                </div>
            </Shell>
        );
    }

    const q = qs?.[i];
    return (
        <Shell>
            <AppTitle title="Exercices" sub={subject} />
            {err && <Box style={{ padding: 20, textAlign: 'center', color: K.muted }}>{err}<Back /></Box>}
            {!err && !q && <Loading text="Préparation des exercices…" />}
            {q && (
                <>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12, background: '#EEF2F5', borderRadius: 12, padding: '8px 12px' }}>
                        <span style={{ flex: 1 }}><Bar pct={100 * (i + 1) / qs.length} color={K.green} /></span>
                        <b style={{ fontSize: 13 }}>Question {i + 1} / {qs.length}</b>
                    </div>
                    <Box style={{ padding: 16, margin: '12px 0' }}>
                        <b style={{ fontSize: 16, lineHeight: 1.45 }}>{q.question}</b>
                    </Box>
                    <div style={{ display: 'grid', gap: 8 }}>
                        {q.options.map((o, k) => (
                            <button key={k} onClick={() => setPick(k)} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '13px 14px', borderRadius: 14, textAlign: 'left', cursor: 'pointer', fontSize: 14.5,
                                background: pick === k ? K.greenSoft : '#fff', border: `1.5px solid ${pick === k ? K.green : K.line}`, color: K.text }}>
                                <span style={{ width: 22, height: 22, borderRadius: '50%', flexShrink: 0, border: pick === k ? `7px solid ${K.green}` : '2px solid #9AA8B4', background: '#fff' }} />
                                {String.fromCharCode(65 + k)}. {o}
                            </button>
                        ))}
                    </div>
                    <div style={{ marginTop: 16 }}>
                        <GreenButton disabled={pick === null} onClick={next}>{i + 1 >= qs.length ? 'Terminer' : 'Suivant'} <i className="fas fa-arrow-right" /></GreenButton>
                    </div>
                </>
            )}
        </Shell>
    );
}

/* ---------------------------------- Ma progression ---------------------------------- */
export function ParcoursProgression() {
    const { user } = useAuth();
    const navigate = useNavigate();
    const { prog } = useParcours();
    const acc = levelAccess(user);
    const rows = [['Cours', 'fa-book-open', K.blue, prog?.cours?.pct], ['Exercices', 'fa-circle-check', K.green, prog?.exercices?.pct], ['Quiz', 'fa-star', '#F97316', prog?.quiz?.pct]];
    const g = prog?.global ?? 0;
    return (
        <Shell>
            <AppTitle title="Ma Progression" sub="Suivez votre évolution" />
            {prog === null && <Loading />}
            {prog && (
                <>
                    <div style={{ textAlign: 'center' }}>
                        <div style={{ display: 'inline-block' }}>
                            <Ring pct={g} size={160} stroke={14}>
                                <b style={{ display: 'block', fontSize: 36, color: K.navy }}>{g}%</b>
                                <span style={{ fontSize: 15 }}>Total</span>
                            </Ring>
                        </div>
                    </div>
                    <div style={{ display: 'grid', gap: 12, margin: '16px 0' }}>
                        {rows.map(([t, icon, color, pct]) => (
                            <div key={t} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                                <i className={`fas ${icon}`} style={{ color, fontSize: 18, width: 22 }} />
                                <span style={{ flex: 1 }}>
                                    <span style={{ display: 'flex', fontSize: 14 }}><span style={{ flex: 1 }}>{t}</span><b>{pct ?? 0}%</b></span>
                                    <Bar pct={pct ?? 0} color={color === K.blue ? K.green : color} />
                                </span>
                            </div>
                        ))}
                    </div>
                    <Box style={{ display: 'flex', alignItems: 'center', gap: 12, padding: 14, background: K.greenSoft, borderColor: K.greenLine }}>
                        <i className="fas fa-award" style={{ fontSize: 26, color: K.gold }} />
                        <span style={{ fontSize: 14 }}>{g >= 60 ? <><b>Très bon travail !</b> Continuez ainsi.</> : g > 0 ? <><b>Bon début !</b> Continuez vos leçons.</> : <><b>C'est parti !</b> Commencez votre première leçon.</>}</span>
                    </Box>
                    <b style={{ display: 'block', fontSize: 15, margin: '16px 2px 8px' }}>Votre niveau actuel</b>
                    <Box style={{ display: 'flex', alignItems: 'center', gap: 14, padding: 14, background: '#EEF3FB', borderColor: '#DCE5F3' }}>
                        <i className="fas fa-trophy" style={{ fontSize: 30, color: K.gold }} />
                        <span>
                            <b style={{ display: 'block', fontSize: 16 }}>{levelLine(user, acc)}</b>
                            <span style={{ fontSize: 13, color: K.muted }}>Semestres {semText(acc.sems)}</span>
                        </span>
                    </Box>
                    <div style={{ marginTop: 14 }}><GreenButton onClick={() => navigate('/progression')}>Voir le détail <i className="fas fa-arrow-right" /></GreenButton></div>
                    <Back to="/parcours/semestres" />
                </>
            )}
        </Shell>
    );
}

/* ------------------------------ Revision / Examens / Plus ------------------------------ */
function Choice({ on, onClick, icon, color, title, sub, badge }) {
    return (
        <Box onClick={onClick} style={{ display: 'flex', alignItems: 'center', gap: 16, padding: '16px 14px', cursor: 'pointer',
            background: on ? K.greenSoft : '#fff', borderColor: on ? K.green : K.line, borderWidth: 1.5 }}>
            <i className={`fas ${icon}`} style={{ fontSize: 38, color, width: 56, textAlign: 'center' }} />
            <span style={{ flex: 1 }}>
                <b style={{ display: 'block', fontSize: 16, color: K.navy }}>{title}</b>
                <span style={{ fontSize: 13, color: K.navy, opacity: .8 }}>{sub}</span>
                {badge && <span style={{ display: 'block', width: 'fit-content', marginTop: 6, padding: '3px 10px', borderRadius: 999, background: '#C8F0D9', color: K.green, fontSize: 11.5, fontWeight: 700 }}><i className="fas fa-circle-check" /> {badge}</span>}
            </span>
        </Box>
    );
}

export function RevisionModes() {
    const { user } = useAuth();
    const navigate = useNavigate();
    const isLicence = /^L/i.test(user?.niveau || '');
    const modes = [
        { k: 'generale', icon: 'fa-graduation-cap', color: K.navy, title: 'Révision générale', sub: `Revoir les cours accessibles : ${levelAccess(user).sems.length} semestres`, to: '/mes-cours' },
        { k: 'matiere', icon: 'fa-book-open', color: K.blue, title: 'Révision par matière', sub: 'Choisir une matière et reprendre son cours', to: '/mes-cours' },
        { k: 'personnalisee', icon: 'fa-bullseye', color: '#DC2626', title: 'Revoir mes fiches', sub: 'Retrouver vos fiches enregistrées', to: '/fiches/mes-fiches' },
        ...(!isLicence && levelAccess(user).n >= 2 ? [{ k: 'diplome', icon: 'fa-trophy', color: K.gold, title: 'Préparation BTS', sub: 'Sujets et épreuves BTS adaptés au parcours', to: '/session-bts/sujets' }] : []),
    ];
    const [m, setM] = useState(modes[0].k);
    return (
        <Shell>
            <AppTitle title="Révision" sub="Choisissez un mode" />
            <div className="student-grid">
                {modes.map(x => <Choice key={x.k} on={m === x.k} onClick={() => setM(x.k)} icon={x.icon} color={x.color} title={x.title} sub={x.sub} />)}
            </div>
            <div style={{ marginTop: 18 }}><GreenButton onClick={() => navigate(modes.find(x => x.k === m).to)}>Commencer <i className="fas fa-arrow-right" /></GreenButton></div>
        </Shell>
    );
}

export function ExamChoice() {
    const { user } = useAuth();
    const navigate = useNavigate();
    const isLicence = /^L/i.test(user?.niveau || '');
    const isBtsLevel = /^(BTS|HND)2$/i.test(user?.niveau || '');
    const choices = [
        { id: 'normal', icon: 'fa-file-lines', color: K.blue, title: 'Évaluation de cours', sub: 'Un quiz sur les matières de vos semestres accessibles', to: '/quiz' },
        ...(isLicence ? [{ id: 'diplome', icon: 'fa-graduation-cap', color: K.gold, title: 'Préparation Licence', sub: 'Réviser le programme de Licence avec les quiz accessibles', to: '/quiz' }] : isBtsLevel ? [{ id: 'diplome', icon: 'fa-trophy', color: K.gold, title: 'Préparation BTS', sub: 'Consulter les sujets et épreuves BTS de votre parcours', to: '/session-bts' }] : []),
    ];
    const [selected, setSelected] = useState('normal');
    return (
        <Shell>
            <AppTitle title="Examens" sub="Choisissez votre épreuve" />
            <div className="student-grid">
                {choices.map(choice => <Choice key={choice.id} on={selected === choice.id} onClick={() => setSelected(choice.id)} icon={choice.icon} color={choice.color} title={choice.title} sub={`${choice.sub}${user?.filiere ? ` • ${user.filiere}` : ''}`} />)}
            </div>
            <div style={{ marginTop: 20 }}><GreenButton onClick={() => navigate(choices.find(choice => choice.id === selected).to)}>Continuer <i className="fas fa-arrow-right" /></GreenButton></div>
        </Shell>
    );
}

export function ParcoursPlus() {
    const { user } = useAuth();
    const items = [
        ['/parcours/progression', 'fa-chart-column', 'Ma progression'], ['/mes-cours', 'fa-book-open', 'Mes cours'],
        ['/quiz', 'fa-circle-question', 'Quiz'], ['/fiches', 'fa-layer-group', 'Fiches de révision'],
        ['/bibliotheque', 'fa-book', 'Bibliothèque'], ['/assistant', 'fa-robot', 'Aide et assistance'],
        ...(/^BTS2$|^HND2$/i.test(user?.niveau || '') ? [['/session-bts', 'fa-award', 'Session examen BTS']] : []),
        ['/inscription-academique', 'fa-user-graduate', 'Modifier mon parcours'], ['/profil', 'fa-user', 'Mon profil'],
    ];
    return (
        <Shell>
            <AppTitle title="Plus" sub="Tous vos outils" />
            <div className="student-grid">
                {items.map(([to, icon, t]) => (
                    <Link key={to} to={to} style={{ textDecoration: 'none', color: K.text }}>
                        <Box style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '13px 14px' }}>
                            <span style={{ width: 38, height: 38, borderRadius: 10, background: K.greenSoft, color: K.green, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><i className={`fas ${icon}`} /></span>
                            <b style={{ flex: 1, fontSize: 14.5 }}>{t}</b>
                            <i className="fas fa-chevron-right" style={{ color: K.muted }} />
                        </Box>
                    </Link>
                ))}
            </div>
        </Shell>
    );
}
