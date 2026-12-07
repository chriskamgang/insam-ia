// Cheminement « Mon parcours » (maquette de Shalom du 30/11/2026, 12:41), parcours a part entiere :
// Accueil -> Mes Semestres -> Mes Cours -> Lecon -> Exercices -> Resultat ; Revision (modes) ; Examens ; Plus.
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../api';
import { tr, isEn } from '../i18n';
import { useAuth } from '../context/AuthContext';
import { isOverview } from './CourseRevision';
import Markdown from '../components/v2/Markdown';
import MathEditor, { insertAtCursor, needsMath } from '../components/v2/MathEditor';
import { OfficielBox } from './UeExercices';
import { AppShell, AppTitle, Box, Bar, Ring, GreenButton, GhostButton, Pills, Tip, K, levelAccess, semText } from '../components/v2/app';

// Barre du bas habituelle du site (demande de Chris, 30/11/2026 : ne pas la changer).
const Shell = ({ children }) => <AppShell>{children}</AppShell>;

const Loading = ({ text = tr('Chargement…', 'Loading…') }) => (
    <div style={{ textAlign: 'center', color: K.muted, padding: 30 }}><i className="fas fa-spinner fa-spin" style={{ color: K.green }} /> {text}</div>
);
const Back = ({ to, label = tr('Retour', 'Back'), outline }) => {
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
    const [tick, setTick] = useState(0);
    useEffect(() => {
        api.get('/api/academic/progression').then(r => setProg(r.data)).catch(() => setProg(false));
        api.get('/api/academic/courses').then(r => {
            setCourses(r.data);
            // Passage automatique au niveau superieur : le serveur l'a fait, on met l'etudiant a jour.
            if (r.data.promoted) {
                setUser(u => (u ? { ...u, niveau: r.data.niveau, semestre: null } : u));
                toast.success(tr('Bravo ! Vous passez au niveau supérieur : de nouveaux semestres sont ouverts.', 'Well done! You are moving up a level: new semesters are now open.'));
            }
        }).catch(() => setCourses({ courses: [], global: 0 }));
    }, [tick]);
    return { prog, courses, reload: () => setTick(t => t + 1) };
}
const semOf = (c) => (c.semestre > 2 ? c.semestre : ((c.annee || 1) - 1) * 2 + (c.semestre || 1));
const levelLine = (user, acc) => acc.label;

function NeedSignup() {
    return (
        <Box style={{ padding: 22, textAlign: 'center' }}>
            <i className="fas fa-graduation-cap" style={{ fontSize: 34, color: K.green }} />
            <p style={{ color: K.muted, fontSize: 14 }}>{tr('Complétez votre inscription académique pour accéder à votre parcours.', 'Complete your academic registration to access your pathway.')}</p>
            <Link to="/inscription-academique" style={{ color: K.green, fontWeight: 700 }}>{tr('Compléter mon parcours', 'Complete my pathway')}</Link>
        </Box>
    );
}

/* ------------------------------ Accueil (carte + page) ------------------------------ */
/** Entrees de l'accueil : Cours, Revision, Evaluation (Programme et Maintenance retires a la demande de Chris, 03/12/2026 ; toujours dans « Plus »). */
const TILES = () => [
    { t: tr('Cours', 'Courses'), sub: tr('Apprendre', 'Learn'), icon: 'fa-book-open', color: K.blue, bg: '#EAF1FE', to: '/parcours/semestres' },
    { t: tr('Révision', 'Revision'), sub: tr('Réviser', 'Revise'), icon: 'fa-rotate', color: K.green, bg: '#E7F6EE', to: '/parcours/revision' },
    { t: tr('Progression', 'Progress'), sub: tr('Suivre', 'Track'), icon: 'fa-chart-column', color: K.purple, bg: '#F1ECFE', to: '/progression' },
    { t: tr('Évaluation', 'Assessment'), sub: tr('Vérifier', 'Check'), icon: 'fa-trophy', color: '#D97706', bg: '#FFF6DD', to: '/parcours/evaluation' },
];
function Tiles() {
    return (
        <div className="pc-tiles" style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 10 }}>
            {TILES().map(x => (
                <Link key={x.to} to={x.to} style={{ textDecoration: 'none', color: K.navy, border: `1px solid ${x.color}33`, borderRadius: 16, padding: '14px 6px', textAlign: 'center', background: x.bg, boxShadow: '0 4px 14px rgba(20,40,60,.05)' }}>
                    <i className={`fas ${x.icon}`} style={{ fontSize: 26, color: x.color }} />
                    <b style={{ display: 'block', fontSize: 13.5, marginTop: 8 }}>{x.t}</b>
                    <small style={{ color: K.muted }}>{x.sub}</small>
                </Link>
            ))}
            <style>{'@media (max-width: 560px) { .pc-tiles { grid-template-columns: repeat(2, minmax(0, 1fr)) !important; } }'}</style>
        </div>
    );
}

function GlobalRing({ g }) {
    return (
        <div style={{ position: 'relative', textAlign: 'center', padding: '14px 10px', borderRadius: 20, background: 'linear-gradient(160deg, #F3FAF6, #E4F4EB)', border: `1px solid ${K.greenLine}` }}>
            <b style={{ display: 'block', fontSize: 15, marginBottom: 10, color: K.text }}>{tr('Progression Globale', 'Overall Progress')}</b>
            <div style={{ display: 'inline-block' }}>
                <Ring pct={g} size={130} stroke={12}>
                    <b style={{ display: 'block', fontSize: 28, color: K.text }}>{g}%</b>
                    <small style={{ color: K.muted }}>{g >= 75 ? tr('Très bien !', 'Very good!') : g >= 50 ? tr('Bien !', 'Good!') : g > 0 ? tr('Continuez !', 'Keep going!') : tr('À vous de jouer', 'Over to you')}</small>
                </Ring>
            </div>
            <i className="fas fa-chart-simple" style={{ position: 'absolute', right: 16, bottom: 16, fontSize: 22, color: K.green }} />
        </div>
    );
}

function Hello({ user, acc }) {
    const name = user?.prenom || (user?.name || '').split(' ')[0] || tr('Étudiant', 'Student');
    return (
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, margin: '6px 0 14px' }}>
            {user?.avatar
                ? <img src={user.avatar} alt="" style={{ width: 64, height: 64, borderRadius: '50%', objectFit: 'cover' }} />
                : <span style={{ width: 64, height: 64, borderRadius: '50%', background: K.navySoft, color: K.navy, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 24, fontWeight: 800 }}>{name[0]?.toUpperCase()}</span>}
            <span style={{ minWidth: 0 }}>
                <b style={{ display: 'block', fontSize: 18, color: K.navy }}>{tr('Bonjour', 'Hello')}, {name} !</b>
                <span style={{ display: 'block', fontSize: 13, color: K.navy, margin: '2px 0 6px' }}>{[user?.filiere, levelLine(user, acc)].filter(Boolean).join(' • ')}</span>
                <span style={{ padding: '3px 10px', borderRadius: 999, background: '#C8F0D9', color: K.green, fontSize: 12, fontWeight: 700 }}><i className="fas fa-circle-check" /> {tr('Déjà inscrit', 'Already registered')}</span>
            </span>
        </div>
    );
}

const Ready = () => (
    <div style={{ textAlign: 'center', padding: '10px 12px', margin: '0 0 12px', borderRadius: 14, background: '#EAF1FE', color: K.navy, fontSize: 14 }}>
        <b>{tr('Votre parcours est prêt.', 'Your pathway is ready.')}</b> {tr('Choisissez une option ci-dessous :', 'Choose an option below:')}
    </div>
);

/** Carte de l'accueil general (dashboard) : bouton « Accéder à mon parcours ». */
export function ParcoursCard() {
    const { user } = useAuth();
    const navigate = useNavigate();
    if (!user?.category_id) return null;
    const acc = levelAccess(user);
    return (
        <section style={{ background: '#fff', border: `1px solid ${K.line}`, borderRadius: 22, padding: 18, margin: '18px 0' }}>
            <Hello user={user} acc={acc} />
            <Ready />
            <Tiles />
            <div style={{ marginTop: 14 }}>
                <GreenButton onClick={() => navigate('/parcours/semestres')}>{tr('Accéder à mon parcours', 'Go to my pathway')} <i className="fas fa-arrow-right" /></GreenButton>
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
                    <div className="pc-grid" style={{ display: 'grid', gridTemplateColumns: 'minmax(220px, 1fr) 2fr', gap: 20, alignItems: 'center' }}>
                        <GlobalRing g={prog?.global ?? 0} />
                        <div><Ready /><Tiles /></div>
                    </div>
                    <div style={{ marginTop: 20 }}><GreenButton onClick={() => navigate('/parcours/semestres')}>{tr('Accéder à mon parcours', 'Go to my pathway')} <i className="fas fa-arrow-right" /></GreenButton></div>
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
            <AppTitle title={tr('Mes Semestres', 'My Semesters')} sub={tr('Votre parcours académique', 'Your academic pathway')} onBack={() => navigate('/parcours')} />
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
                                            <b style={{ fontSize: 15.5, flex: 1 }}>{tr('Semestre', 'Semester')} {x}</b>
                                            <b style={{ fontSize: 13 }}>{pct}%</b>
                                        </span>
                                        <span style={{ display: 'block', margin: '6px 0 4px' }}><Bar pct={pct} color={K.green} /></span>
                                        <small style={{ color: done ? K.green : K.muted, fontWeight: 600 }}>
                                            {done ? <><i className="fas fa-circle-check" /> {tr('Terminé', 'Completed')}</> : !list.length ? tr('Programme à compléter', 'Syllabus to be completed') : pct > 0 ? tr('En cours', 'In progress') : tr('À commencer', 'Not started')}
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
                            <b style={{ display: 'block', fontSize: 15 }}>{tr('Votre niveau actuel', 'Your current level')}</b>
                            <span style={{ display: 'block', fontSize: 13, color: K.navy, fontWeight: 600 }}>{levelLine(user, acc)}</span>
                            <small style={{ color: K.muted }}>{tr('Vous avez accès aux semestres', 'You have access to semesters')} {semText(acc.sems)}.</small>
                        </span>
                    </Box>
                    <BtsCard parcours={courses.parcours} />
                    <div style={{ marginTop: 14 }}><GreenButton onClick={() => navigate('/parcours/progression')}>{tr('Voir les détails', 'View details')} <i className="fas fa-arrow-right" /></GreenButton></div>
                </>
            )}
        </Shell>
    );
}

/** Preparation BTS (07/12/2026) : chaque epreuve s'ouvre quand les UE qui la composent ont ete lues. */
function BtsCard({ parcours }) {
    const navigate = useNavigate();
    if (!parcours?.parcours_bts) return null;
    return (
        <Box style={{ padding: 16, marginTop: 14, background: 'linear-gradient(135deg, #F1ECFE, #FFF6DD)', borderColor: '#E3D7FB' }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <i className="fas fa-trophy" style={{ fontSize: 30, color: K.gold }} />
                <span><b style={{ display: 'block', fontSize: 16, color: K.navy }}>{tr(`Préparation ${parcours.diplome}`, `${parcours.diplome} Preparation`)}</b>
                    <small style={{ color: K.muted }}>{tr("Chaque épreuve s'ouvre dès que vous avez lu les UE qui la composent.", 'Each paper opens as soon as you have read the course units that make it up.')}</small></span>
            </span>
            <GreenButton style={{ marginTop: 12 }} onClick={() => navigate('/parcours/preparation-bts')}>{tr(`Accéder à la préparation ${parcours.diplome}`, `Go to ${parcours.diplome} preparation`)} <i className="fas fa-arrow-right" /></GreenButton>
        </Box>
    );
}

/* ---------------------------------- Mes Cours ---------------------------------- */
const MATIERE = [
    [/math|stat|alg[èe]bre|algebra|analy|calcul|probab/i, 'fa-square-root-variable', '#2563EB'],
    [/info|algo|program|logiciel|software|computer|web|syst[èe]me|system|base|donn|data|sql|r[ée]seau|network/i, 'fa-laptop-code', '#0EA5E9'],
    [/physique|physics|chimie|chemistry|[ée]lectr|m[ée]cani|energy|[ée]nergie/i, 'fa-atom', '#6366F1'],
    [/anglais|english/i, 'fa-language', '#DC2626'],
    [/fran[çc]ais|french|expression|communication/i, 'fa-book', '#1D4ED8'],
    [/droit|\blaw\b|juridi|legal|l[ée]gisla/i, 'fa-scale-balanced', '#7C3AED'],
    [/compta|account|financ|gestion|manage|[ée]conom|march|market|commerc/i, 'fa-chart-line', '#059669'],
    [/sant[ée]|health|soin|nursing|anatom|biolog|m[ée]dic/i, 'fa-heart-pulse', '#E11D48'],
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
            <AppTitle title={tr('Mes Cours', 'My Courses')} sub={tr('Choisissez une matière', 'Choose a subject')} onBack={() => navigate('/parcours/semestres')} />
            {years.length > 1 && (
                <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
                    {years.map(y => {
                        const on = y === yr;
                        return (
                            <button key={y} onClick={() => setParams({ annee: y, semestre: (y - 1) * 2 + 1 })} style={{ flex: 1, padding: '12px 10px', borderRadius: 999, cursor: 'pointer', fontWeight: 700, fontSize: 14,
                                border: on ? 0 : `1px solid ${K.line}`, background: on ? `linear-gradient(90deg, ${K.greenDark}, ${K.green})` : '#fff', color: on ? '#fff' : K.text }}>
                                {tr('Année', 'Year')} {y}
                            </button>
                        );
                    })}
                </div>
            )}
            {yearSemesters.length > 1 && <div style={{ display: 'flex', gap: 8, marginBottom: 14 }}>
                {yearSemesters.map(semester => <button key={semester} onClick={() => setParams({ annee: yr, semestre: semester })} aria-pressed={semester === selectedSemester} style={{ flex: 1, padding: '10px 12px', borderRadius: 12, cursor: 'pointer', fontWeight: 700, border: `1px solid ${semester === selectedSemester ? K.green : K.line}`, background: semester === selectedSemester ? K.greenSoft : '#fff', color: semester === selectedSemester ? K.greenDark : K.text }}>{tr('Semestre', 'Semester')} {semester}</button>)}
            </div>}
            {!courses && <Loading />}
            {courses && !user?.category_id && <NeedSignup />}
            {courses && user?.category_id && !list.length && <div style={{ textAlign: 'center', color: K.muted, padding: 20 }}>{tr('Aucun cours n’est encore publié pour cette année. Le programme sera affiché ici dès qu’il sera ajouté.', 'No course has been published for this year yet. The syllabus will appear here as soon as it is added.')}</div>}
            <div className="student-grid">
                {list.map(c => {
                    const [icon, color] = matIcon(c.nom);
                    const ok = !!c.document_id || !!c.syllabus;
                    return (
                        <Box key={c.id} onClick={() => ok && navigate(`/parcours/ue/${c.id}`)} style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '12px 14px', cursor: ok ? 'pointer' : 'default', opacity: ok ? 1 : .65 }}>
                            <span style={{ width: 48, height: 48, borderRadius: 12, background: `${color}18`, color, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22, flexShrink: 0 }}>
                                <i className={`fas ${icon}`} />
                            </span>
                            <span style={{ flex: 1, minWidth: 0 }}>
                                <b style={{ display: 'block', fontSize: 15, color: K.navy, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{c.nom}</b>
                                {ok && <span style={{ display: 'block', margin: '6px 0 4px' }}><Bar pct={c.progress} color={c.progress >= 100 ? K.green : K.blue} /></span>}
                                <small style={{ color: K.muted }}>
                                    {c.document_id ? (c.chapters ? `${c.chapters_done || 0} / ${c.chapters} ${isEn() ? `chapter${c.chapters > 1 ? 's' : ''}` : `chapitre${c.chapters > 1 ? 's' : ''}`} • ` : '') + `${tr('Progression', 'Progress')}${tr(' : ', ': ')}${c.progress}%`
                                        : c.syllabus ? (['en_attente', 'en_cours'].includes(c.preparation) ? tr('Cours en préparation…', 'Course being prepared…') : tr('Cours rédigé à partir du programme officiel', 'Course written from the official syllabus')) : tr('Programme pas encore disponible', 'Syllabus not yet available')}
                                </small>
                            </span>
                            {ok && c.progress >= 100
                                ? <span style={{ color: K.green, fontWeight: 700, fontSize: 12.5, whiteSpace: 'nowrap' }}><i className="fas fa-circle-check" /> {tr('Terminé', 'Completed')}</span>
                                : ok && <span style={{ padding: '6px 12px', borderRadius: 10, background: c.progress > 0 ? '#FFF1DC' : K.blue, color: c.progress > 0 ? '#B45309' : '#fff', fontWeight: 700, fontSize: 12.5, whiteSpace: 'nowrap' }}>{c.progress > 0 ? tr('Continuer', 'Continue') : tr('Lire', 'Read')}</span>}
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
export function chaptersOf(content, fallback = tr('Cours', 'Course')) {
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
    const label = ch ? (ch.title === 'Introduction' ? 'Introduction' : `${tr('Chapitre', 'Chapter')} ${chs[0]?.title === 'Introduction' ? n : n + 1}`) : '';
    const prog = ch ? programme(ch) : [];

    return (
        <Shell>
            <AppTitle title={tr('Leçon', 'Lesson')} sub={doc ? `${doc.title}${label ? ` – ${label}` : ''}` : ''} />
            {doc === null && <Loading />}
            {doc === false && <Box style={{ padding: 20, textAlign: 'center', color: K.muted }}>{tr('Ce cours est introuvable.', 'This course could not be found.')}</Box>}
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
                            <span>{tr('Vidéo du chapitre', 'Chapter video')}</span>
                            <i className="fas fa-volume-high" /><i className="fas fa-expand" />
                        </span>
                    </div>
                    <div style={{ display: 'flex', marginTop: 14, background: '#EEF2F5', borderRadius: 14, padding: 4 }}>
                        {[['resume', tr('Résumé', 'Summary')], ['notes', 'Notes']].map(([k, t]) => (
                            <button key={k} onClick={() => setTab(k)} style={{ flex: 1, padding: '10px 0', border: 0, borderRadius: 11, cursor: 'pointer', fontWeight: 700, fontSize: 14,
                                background: tab === k ? '#fff' : 'transparent', color: tab === k ? K.green : K.text, borderBottom: tab === k ? `2px solid ${K.green}` : 0 }}>{t}</button>
                        ))}
                    </div>
                    <Box style={{ padding: 16, marginTop: 10 }}>
                        {tab === 'resume' ? (
                            <>
                                <b style={{ display: 'block', fontSize: 15, marginBottom: 8 }}>{tr('Au programme :', 'In this chapter:')}</b>
                                {(prog.length ? prog : [ch.title]).map(x => (
                                    <div key={x} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '5px 0', fontSize: 14 }}>
                                        <i className="fas fa-circle-check" style={{ color: K.green }} /> {x}
                                    </div>
                                ))}
                                <button onClick={() => navigate(`/cours/${docId}/revision`)} style={{ marginTop: 10, border: 0, background: 'none', color: K.green, fontWeight: 700, cursor: 'pointer', padding: 0 }}>
                                    {tr('Lire le cours complet', 'Read the full course')} <i className="fas fa-arrow-right" />
                                </button>
                            </>
                        ) : (
                            <textarea value={notes} onChange={e => { setNotes(e.target.value); localStorage.setItem(key, e.target.value); }} placeholder={tr('Vos notes sur ce chapitre (enregistrées sur cet appareil)…', 'Your notes on this chapter (saved on this device)…')}
                                style={{ width: '100%', minHeight: 130, border: 0, outline: 'none', resize: 'vertical', fontSize: 14, fontFamily: 'inherit' }} />
                        )}
                    </Box>
                    {chs.length > 1 && (
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', margin: '10px 2px 0', fontSize: 13 }}>
                            <button disabled={n === 0} onClick={() => go(n - 1)} style={{ border: 0, background: 'none', color: n === 0 ? '#B8C1C8' : K.green, fontWeight: 700, cursor: 'pointer' }}><i className="fas fa-chevron-left" /> {tr('Précédent', 'Previous')}</button>
                            <span style={{ color: K.muted }}>{n + 1} / {chs.length}</span>
                            <button disabled={n >= chs.length - 1} onClick={() => go(n + 1)} style={{ border: 0, background: 'none', color: n >= chs.length - 1 ? '#B8C1C8' : K.green, fontWeight: 700, cursor: 'pointer' }}>{tr('Suivant', 'Next')} <i className="fas fa-chevron-right" /></button>
                        </div>
                    )}
                    <div style={{ marginTop: 14 }}>
                        <GreenButton onClick={() => navigate(`/parcours/exercices/${docId}?c=${n}${params.get('ue') ? `&ue=${params.get('ue')}` : ''}`)}>{tr('Commencer les exercices', 'Start the exercises')} <i className="fas fa-arrow-right" /></GreenButton>
                    </div>
                    {ueId && n === chs.length - 1 && (
                        <div style={{ marginTop: 12 }}>
                            <button disabled={completed || savingCompletion} onClick={async () => {
                                setSavingCompletion(true); setCompletionError('');
                                try {
                                    await api.post('/api/course-progress/mark-completed', { ue_id: Number(ueId) });
                                    setCompleted(true);
                                } catch { setCompletionError(tr('Impossible d’enregistrer la fin du cours.', 'Unable to save the course completion.')); }
                                finally { setSavingCompletion(false); }
                            }} style={{ width: '100%', minHeight: 48, borderRadius: 14, border: `1px solid ${K.greenLine}`, background: completed ? K.greenSoft : '#fff', color: K.greenDark, fontWeight: 700, cursor: completed ? 'default' : 'pointer' }}>
                                <i className={`fas ${completed ? 'fa-circle-check' : 'fa-check'}`} /> {completed ? tr('Cours terminé', 'Course completed') : savingCompletion ? tr('Enregistrement…', 'Saving…') : tr('Marquer ce cours comme terminé', 'Mark this course as completed')}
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
/**
 * Lecteur de QCM commun (exercices de chapitre, revisions) : question par question, puis resultat
 * avec correction. onDone(bonnes, total) est appele une fois a la fin.
 */
function QuizRun({ title, sub, questions, err, onDone, onContinue, continueLabel = tr('Continuer', 'Continue'), tip }) {
    const [i, setI] = useState(0);
    const [pick, setPick] = useState(null);
    const [answers, setAnswers] = useState([]);
    const [end, setEnd] = useState(null);
    const [showCorr, setShowCorr] = useState(false);
    const start = useRef(Date.now());
    useEffect(() => { setI(0); setPick(null); setAnswers([]); setEnd(null); setShowCorr(false); start.current = Date.now(); }, [questions]);
    const qs = questions;

    const next = () => {
        if (pick === null) return;
        const all = [...answers, pick];
        setAnswers(all); setPick(null);
        if (i + 1 < qs.length) { setI(i + 1); return; }
        const good = all.filter((a, k) => a === qs[k].correct).length;
        setEnd({ good, bad: all.length - good, secs: Math.round((Date.now() - start.current) / 1000) });
        onDone?.(good, all.length);
    };

    if (end) {
        const pct = Math.round(100 * end.good / (end.good + end.bad));
        const word = pct >= 90 ? tr('Excellent !', 'Excellent!') : pct >= 70 ? tr('Très bien !', 'Very good!') : pct >= 50 ? tr('Bien !', 'Good!') : tr('Courage !', 'Keep trying!');
        const m = Math.floor(end.secs / 60), sec = end.secs % 60;
        return (
            <Shell>
                <AppTitle title={tr('Résultat', 'Result')} sub={title} />
                <div style={{ textAlign: 'center', position: 'relative' }}>
                    <div style={{ display: 'inline-block' }}>
                        <Ring pct={pct} size={170} stroke={14} color={pct >= 50 ? K.green : '#F97316'}>
                            <b style={{ display: 'block', fontSize: 38, color: K.navy }}>{pct}%</b>
                            <span style={{ fontSize: 15, color: K.text }}>{word}</span>
                        </Ring>
                    </div>
                    {pct >= 50 && <span style={{ display: 'inline-flex', width: 36, height: 36, borderRadius: '50%', background: K.green, color: '#fff', alignItems: 'center', justifyContent: 'center', border: '3px solid #fff', marginTop: -24, position: 'relative' }}><i className="fas fa-check" /></span>}
                    <b style={{ display: 'block', fontSize: 15, color: K.navy, marginTop: 6 }}>{tr('Note', 'Mark')}{tr(' : ', ': ')}{Math.round(pct / 5 * 10) / 10} / 20</b>
                </div>
                <div style={{ display: 'grid', gap: 8, margin: '14px 24px' }}>
                    <span style={{ fontSize: 15 }}><i className="fas fa-circle-check" style={{ color: K.green, width: 24 }} /> {end.good} {isEn() ? `Correct answer${end.good > 1 ? 's' : ''}` : `Bonne${end.good > 1 ? 's' : ''} réponse${end.good > 1 ? 's' : ''}`}</span>
                    <span style={{ fontSize: 15 }}><i className="fas fa-circle-xmark" style={{ color: '#DC2626', width: 24 }} /> {end.bad} {isEn() ? `Wrong answer${end.bad > 1 ? 's' : ''}` : `Mauvaise${end.bad > 1 ? 's' : ''} réponse${end.bad > 1 ? 's' : ''}`}</span>
                    <span style={{ fontSize: 15 }}><i className="far fa-clock" style={{ width: 24 }} /> {tr('Temps passé', 'Time spent')}{tr(' : ', ': ')}{m ? `${m} min ${sec ? `${sec} s` : ''}` : `${sec} s`}</span>
                </div>
                {tip && (
                    <Box style={{ padding: 14, textAlign: 'center', background: K.greenSoft, borderColor: K.greenLine }}>
                        <b style={{ display: 'block', marginBottom: 4 }}>{tr('Conseil :', 'Tip:')}</b>
                        <span style={{ fontSize: 13.5 }}>{tip(pct)}</span>
                    </Box>
                )}
                {showCorr && (
                    <div style={{ display: 'grid', gap: 8, marginTop: 12 }}>
                        {qs.map((q, k) => (
                            <Box key={k} style={{ padding: 12 }}>
                                {q.source && <small style={{ display: 'block', color: K.muted, marginBottom: 4 }}>{q.source}</small>}
                                <b style={{ display: 'block', fontSize: 14 }}>{k + 1}. {q.question}</b>
                                <div style={{ fontSize: 13, marginTop: 6, color: answers[k] === q.correct ? K.green : '#DC2626' }}>
                                    {tr('Votre réponse', 'Your answer')}{tr(' : ', ': ')}{q.options[answers[k]] ?? '—'} {answers[k] === q.correct ? '✓' : '✗'}
                                </div>
                                {answers[k] !== q.correct && <div style={{ fontSize: 13, color: K.green }}>{tr('Bonne réponse', 'Correct answer')}{tr(' : ', ': ')}{q.options[q.correct]}</div>}
                                {q.explanation && <div style={{ fontSize: 12.5, color: K.muted, marginTop: 4 }}>{q.explanation}</div>}
                            </Box>
                        ))}
                    </div>
                )}
                <div style={{ display: 'grid', gap: 10, marginTop: 14 }}>
                    <GreenButton onClick={() => setShowCorr(v => !v)}>{showCorr ? tr('Masquer la correction', 'Hide the correction') : tr('Revoir les réponses', 'Review the answers')} <i className="fas fa-arrow-right" /></GreenButton>
                    <GreenButton onClick={onContinue}>{continueLabel} <i className="fas fa-arrow-right" /></GreenButton>
                </div>
            </Shell>
        );
    }

    const q = qs?.[i];
    return (
        <Shell>
            <AppTitle title={title} sub={sub} />
            {err && <Box style={{ padding: 20, textAlign: 'center', color: K.muted }}>{err}<Back /></Box>}
            {!err && !q && <Loading text={tr('Préparation des questions…', 'Preparing the questions…')} />}
            {q && (
                <>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12, background: '#EEF2F5', borderRadius: 12, padding: '8px 12px' }}>
                        <span style={{ flex: 1 }}><Bar pct={100 * (i + 1) / qs.length} color={K.green} /></span>
                        <b style={{ fontSize: 13 }}>{tr('Question', 'Question')} {i + 1} / {qs.length}</b>
                    </div>
                    <Box style={{ padding: 16, margin: '12px 0' }}>
                        {q.source && <small style={{ display: 'block', color: K.muted, marginBottom: 6 }}>{q.source}</small>}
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
                        <GreenButton disabled={pick === null} onClick={next}>{i + 1 >= qs.length ? tr('Soumettre', 'Submit') : tr('Suivant', 'Next')} <i className="fas fa-arrow-right" /></GreenButton>
                    </div>
                </>
            )}
        </Shell>
    );
}

/**
 * Exercices d'un chapitre (03/12/2026, demande de Chris : « l'exercice ne doit pas etre comme un quiz »).
 * De vrais exercices : enonce, indice, reponse redigee corrigee par l'IA (note /10), correction detaillee.
 * Le Quiz (QCM) reste dans l'onglet Quiz de la page de cours.
 */
export function ParcoursExercices() {
    const { docId } = useParams();
    const [params] = useSearchParams();
    const navigate = useNavigate();
    const doc = useDoc(docId);
    const parsed = useMemo(() => chaptersOf(doc?.content, doc?.title), [doc]);
    const wanted = params.get('t');
    const n = wanted ? Math.max(0, parsed.findIndex(c => c.title === wanted)) : Math.min(Number(params.get('c')) || 0, Math.max(parsed.length - 1, 0));
    const chapter = wanted || parsed[n]?.title;
    const ue = params.get('ue');
    const [list, setList] = useState(null);
    const [err, setErr] = useState('');
    const [i, setI] = useState(0);
    const [st, setSt] = useState({}); // index -> { answer, hint, corr, ai, note, self }
    const [end, setEnd] = useState(null);
    const answerRef = useRef(null);

    // Exercices officiels de l'UE (banque corrigee) : prioritaires sur les exercices generes par l'IA (07/12/2026).
    useEffect(() => {
        if (!ue) return;
        api.get(`/api/academic/ue/${ue}/officiel`).then(r => { if (r.data.officiel && r.data.exercices.length) navigate(`/parcours/ue/${ue}/exercices`, { replace: true }); }).catch(() => {});
    }, [ue]);

    useEffect(() => {
        if (!chapter) return;
        setList(null); setErr(''); setI(0); setSt({}); setEnd(null);
        api.post('/api/academic/exercises', { document_id: Number(docId), chapter_title: chapter })
            .then(r => setList(r.data.exercises || []))
            .catch(e => setErr(e.response?.data?.message || tr('Impossible de préparer les exercices pour le moment.', 'Unable to prepare the exercises right now.')));
    }, [docId, chapter]);

    const cur = st[i] || {};
    const upd = (k, v) => setSt(s => ({ ...s, [i]: { ...(s[i] || {}), [k]: v } }));
    const correct = async () => {
        if (!cur.answer?.trim()) { toast.error(tr('Écrivez d\'abord votre réponse.', 'Write your answer first.')); return; }
        upd('loading', true);
        try {
            const r = await api.post('/api/academic/exercises/correct', { document_id: Number(docId), chapter_title: chapter, index: i, answer: cur.answer });
            setSt(s => ({ ...s, [i]: { ...(s[i] || {}), loading: false, ai: r.data, note: r.data.note, corr: true } }));
        } catch (e) {
            upd('loading', false);
            toast.error(e.response?.data?.message || tr('Correction automatique indisponible : comparez avec la correction.', 'Automatic marking unavailable: compare with the correction.'));
            upd('corr', true);
        }
    };
    const finish = () => {
        const notes = list.map((_, k) => st[k]?.note).filter(v => v != null);
        const total = list.length * 10;
        const got = notes.reduce((a, b) => a + b, 0);
        setEnd({ got, total, done: notes.length });
        api.post('/api/academic/chapters/score', { document_id: Number(docId), chapter_title: chapter.slice(0, 255), chapter_index: Number(params.get('c')) || n, correct: Math.round(got), total }).catch(() => {});
    };
    const back = () => navigate(ue ? `/parcours/ue/${ue}` : `/cours/${docId}/revision`);
    const sub = doc ? `${doc.title}${chapter ? ` – ${chapter.replace(/^[^\p{L}\p{N}]+/u, '')}` : ''}` : '';

    if (end) {
        const pct = Math.round(100 * end.got / end.total);
        return (
            <Shell>
                <AppTitle title={tr('Résultat des exercices', 'Exercise results')} sub={sub} />
                <div style={{ textAlign: 'center' }}>
                    <Ring pct={pct} size={160} stroke={14} color={pct >= 50 ? K.green : '#F97316'}>
                        <b style={{ display: 'block', fontSize: 30, color: K.navy }}>{Math.round(end.got * 20 / end.total * 10) / 10}/20</b>
                        <span style={{ fontSize: 13 }}>{pct}%</span>
                    </Ring>
                </div>
                <Box style={{ padding: 14, marginTop: 14, textAlign: 'center', background: K.greenSoft, borderColor: K.greenLine }}>
                    {end.done < list.length ? tr(`${list.length - end.done} exercice(s) sans note comptent 0. `, `${list.length - end.done} unmarked exercise(s) count as 0. `) : ''}
                    {pct >= 70 ? tr('Très bon travail : passez au chapitre suivant.', 'Very good work: move on to the next chapter.') : tr('Relisez la correction des exercices ratés, puis réessayez.', 'Re-read the correction of the exercises you missed, then try again.')}
                </Box>
                <div style={{ display: 'grid', gap: 10, marginTop: 14 }}>
                    <GreenButton onClick={() => { setEnd(null); setI(0); }}>{tr('Revoir mes exercices', 'Review my exercises')} <i className="fas fa-arrow-right" /></GreenButton>
                    <GreenButton onClick={back}>{ue ? tr('Retour aux chapitres', 'Back to chapters') : tr('Retour au cours', 'Back to the course')} <i className="fas fa-arrow-right" /></GreenButton>
                </div>
            </Shell>
        );
    }

    const ex = list?.[i];
    const btn = (bg, fg = '#fff') => ({ height: 40, padding: '0 14px', borderRadius: 10, border: bg === '#fff' ? `1.5px solid ${K.line}` : 0, background: bg, color: fg, fontWeight: 700, fontSize: 13.5, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 8 });
    return (
        <Shell>
            <AppTitle title={tr('Exercices', 'Exercises')} sub={sub} onBack={back} />
            {err && <Box style={{ padding: 20, textAlign: 'center', color: K.muted }}>{err}<Back /></Box>}
            {!err && !list && <Loading text={tr('Préparation des exercices (la première fois, quelques secondes)…', 'Preparing the exercises (the first time, a few seconds)…')} />}
            {ex && (
                <>
                    <div style={{ display: 'flex', gap: 6, marginBottom: 12 }}>
                        {list.map((_, k) => (
                            <button key={k} onClick={() => setI(k)} style={{ flex: 1, height: 36, borderRadius: 10, cursor: 'pointer', fontWeight: 700, fontSize: 13,
                                border: `1.5px solid ${k === i ? K.green : K.line}`, background: st[k]?.note != null ? K.greenSoft : k === i ? '#fff' : '#F5F7F9', color: K.text }}>
                                {tr('Ex.', 'Ex.')} {k + 1}{st[k]?.note != null ? ` • ${st[k].note}/10` : ''}
                            </button>
                        ))}
                    </div>
                    <Box style={{ padding: 16 }}>
                        <b style={{ display: 'block', fontSize: 15, color: K.green, marginBottom: 6 }}>{tr('Exercice', 'Exercise')} {i + 1} / {list.length} — {tr('Énoncé', 'Question')}</b>
                        <Markdown text={ex.enonce} />
                    </Box>
                    {cur.hint && ex.indice && <div style={{ marginTop: 10 }}><Tip icon="fa-lightbulb" tone="yellow" title={tr('Indice', 'Hint')}><Markdown text={ex.indice} /></Tip></div>}
                    <Box style={{ padding: 14, marginTop: 10 }}>
                        <b style={{ fontSize: 14 }}>{tr('Votre réponse', 'Your answer')}</b>
                        <small style={{ display: 'block', color: K.muted, marginBottom: 6 }}>{tr('Rédigez votre démarche et vos résultats (vous pouvez aussi travailler sur papier, puis voir la correction).', 'Write your approach and results (you can also work on paper, then view the correction).')}</small>
                        <textarea ref={answerRef} value={cur.answer || ''} onChange={e => upd('answer', e.target.value)} rows={6} placeholder={tr('Ma démarche… Mon résultat…', 'My approach… My result…')}
                            style={{ width: '100%', borderRadius: 12, border: `1px solid ${K.line}`, padding: 12, fontSize: 14, fontFamily: 'inherit', resize: 'vertical', boxSizing: 'border-box' }} />
                        {/* Editeur de formules (point 5) : palette deduite de l'exercice et de son corrige. */}
                        {needsMath(`${ex.enonce}\n${ex.correction}`) && (
                            <div style={{ marginTop: 8 }}>
                                <MathEditor key={i} context={`${ex.enonce}\n${ex.correction}`} onInsert={(latex) => insertAtCursor(answerRef.current, cur.answer || '', (v) => upd('answer', v), latex)} />
                            </div>
                        )}
                        {/\$/.test(cur.answer || '') && (
                            <div style={{ marginTop: 8, padding: 10, borderRadius: 10, background: '#F7F9FB', border: `1px dashed ${K.line}` }}>
                                <small style={{ color: K.muted, fontWeight: 700 }}>{tr('Aperçu de ma réponse', 'Preview of my answer')}</small>
                                <Markdown text={cur.answer} />
                            </div>
                        )}
                        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 10 }}>
                            <button onClick={correct} disabled={cur.loading} style={btn(K.green)}><i className={`fas ${cur.loading ? 'fa-spinner fa-spin' : 'fa-wand-magic-sparkles'}`} /> {cur.loading ? tr('Correction…', 'Marking…') : tr('Faire corriger ma réponse', 'Get my answer marked')}</button>
                            {ex.indice && !cur.hint && <button onClick={() => upd('hint', true)} style={btn('#fff', K.text)}><i className="fas fa-lightbulb" style={{ color: '#C98A00' }} /> {tr('Indice', 'Hint')}</button>}
                            <button onClick={() => upd('corr', !cur.corr)} style={btn('#fff', K.text)}><i className="fas fa-eye" style={{ color: K.blue }} /> {cur.corr ? tr('Masquer la correction', 'Hide the correction') : tr('Voir la correction', 'View the correction')}</button>
                        </div>
                    </Box>
                    {cur.ai && (
                        <Box style={{ padding: 14, marginTop: 10, background: cur.ai.note >= 5 ? K.greenSoft : '#FDECEC', borderColor: cur.ai.note >= 5 ? K.greenLine : '#F6C9C9' }}>
                            <b style={{ display: 'block', fontSize: 16, marginBottom: 6 }}>{tr('Note', 'Mark')}{tr(' : ', ': ')}{cur.ai.note} / 10</b>
                            <Markdown text={cur.ai.commentaire} />
                        </Box>
                    )}
                    {cur.corr && (
                        <Box style={{ padding: 16, marginTop: 10, borderColor: '#D6E4FD' }}>
                            <b style={{ display: 'block', fontSize: 15, color: K.blue, marginBottom: 6 }}>{tr('Correction détaillée', 'Detailed correction')}</b>
                            <Markdown text={ex.correction} />
                            {cur.note == null && (
                                <div style={{ marginTop: 12, paddingTop: 12, borderTop: `1px solid ${K.line}` }}>
                                    <small style={{ display: 'block', color: K.muted, marginBottom: 8 }}>{tr('Sans correction automatique, notez-vous honnêtement :', 'Without automatic marking, mark yourself honestly:')}</small>
                                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                                        {[[10, tr('Réussi', 'Got it')], [5, tr('À moitié', 'Half right')], [0, tr('Raté', 'Missed')]].map(([v, l]) => <button key={v} onClick={() => upd('note', v)} style={btn(v === 10 ? K.green : v === 5 ? '#F59E0B' : '#DC2626')}>{l}</button>)}
                                    </div>
                                </div>
                            )}
                        </Box>
                    )}
                    <div style={{ display: 'flex', gap: 10, marginTop: 14 }}>
                        {i > 0 && <button onClick={() => setI(i - 1)} style={{ ...btn('#fff', K.text), height: 50, flex: 1, justifyContent: 'center' }}><i className="fas fa-arrow-left" /> {tr('Précédent', 'Previous')}</button>}
                        {i + 1 < list.length
                            ? <GreenButton style={{ flex: 2 }} onClick={() => setI(i + 1)}>{tr('Exercice suivant', 'Next exercise')} <i className="fas fa-arrow-right" /></GreenButton>
                            : <GreenButton style={{ flex: 2 }} onClick={finish}>{tr('Terminer les exercices', 'Finish the exercises')} <i className="fas fa-check" /></GreenButton>}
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
    const rows = [[tr('Cours', 'Courses'), 'fa-book-open', K.blue, prog?.cours?.pct], [tr('Exercices', 'Exercises'), 'fa-circle-check', K.green, prog?.exercices?.pct], ['Quiz', 'fa-star', '#F97316', prog?.quiz?.pct]];
    const g = prog?.global ?? 0;
    return (
        <Shell>
            <AppTitle title={tr('Ma Progression', 'My Progress')} sub={tr('Suivez votre évolution', 'Track your progress')} />
            {prog === null && <Loading />}
            {prog && (
                <>
                    <div style={{ textAlign: 'center' }}>
                        <div style={{ display: 'inline-block' }}>
                            <Ring pct={g} size={160} stroke={14}>
                                <b style={{ display: 'block', fontSize: 36, color: K.navy }}>{g}%</b>
                                <span style={{ fontSize: 15 }}>{tr('Total', 'Total')}</span>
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
                        <span style={{ fontSize: 14 }}>{g >= 60 ? <><b>{tr('Très bon travail !', 'Very good work!')}</b> {tr('Continuez ainsi.', 'Keep it up.')}</> : g > 0 ? <><b>{tr('Bon début !', 'Good start!')}</b> {tr('Continuez vos leçons.', 'Keep going with your lessons.')}</> : <><b>{tr("C'est parti !", "Let's go!")}</b> {tr('Commencez votre première leçon.', 'Start your first lesson.')}</>}</span>
                    </Box>
                    <b style={{ display: 'block', fontSize: 15, margin: '16px 2px 8px' }}>{tr('Votre niveau actuel', 'Your current level')}</b>
                    <Box style={{ display: 'flex', alignItems: 'center', gap: 14, padding: 14, background: '#EEF3FB', borderColor: '#DCE5F3' }}>
                        <i className="fas fa-trophy" style={{ fontSize: 30, color: K.gold }} />
                        <span>
                            <b style={{ display: 'block', fontSize: 16 }}>{levelLine(user, acc)}</b>
                            <span style={{ fontSize: 13, color: K.muted }}>{tr('Semestres', 'Semesters')} {semText(acc.sems)}</span>
                        </span>
                    </Box>
                    <div style={{ marginTop: 14 }}><GreenButton onClick={() => navigate('/progression')}>{tr('Voir le détail', 'View details')} <i className="fas fa-arrow-right" /></GreenButton></div>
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

/* ------------------------- Programme de revision (maquettes du 03/12/2026) ------------------------- */
// Regles : lire d'abord le cours (chapitre par chapitre), puis exercices ; on ne revise que ce qu'on a lu ;
// la revision generale (composition complete) s'ouvre a 60 % des cours lus.

function useRevision() {
    const [rev, setRev] = useState(null);
    useEffect(() => { api.get('/api/academic/revision').then(r => setRev(r.data)).catch(() => setRev(false)); }, []);
    return rev;
}

const STATUS = () => ({
    faible: [tr('À retravailler', 'Needs work'), '#DC2626', '#FDECEC'],
    a_tester: [tr('À tester', 'To test'), K.blue, '#EAF1FE'],
    moyen: [tr('À consolider', 'To consolidate'), '#B45309', '#FFF1DC'],
    maitrise: [tr('Maîtrisé', 'Mastered'), K.green, K.greenSoft],
});
const Chip = ({ s }) => {
    const ST = STATUS();
    const [l, fg, bg] = ST[s] || ST.a_tester;
    return <span style={{ padding: '3px 10px', borderRadius: 999, background: bg, color: fg, fontSize: 11.5, fontWeight: 700, whiteSpace: 'nowrap' }}>{l}</span>;
};
const Lock = ({ children }) => (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12.5, color: K.muted, fontWeight: 600 }}><i className="fas fa-lock" /> {children}</span>
);

/** Titre lisible : sans emoji ni numerotation du generateur (« 📖 2. CHAPITRE 1 : X » -> « Chapitre 1 : X »). */
const cleanTitle = (t = '') => {
    const x = t.replace(/^[^\p{L}\p{N}]+/u, '').replace(/^\d+\s*[.)-]\s*/, '').trim();
    return x === x.toUpperCase() ? x.charAt(0) + x.slice(1).toLowerCase() : x;
};

/** Chapitres d'une matiere : Termine / Lire / A faire (verrouille), puis acces au cours et aux exercices. */
export function ParcoursUe() {
    const { ueId } = useParams();
    const navigate = useNavigate();
    const { courses, reload } = useParcours();
    const ue = (courses?.courses || []).find(c => String(c.id) === String(ueId));
    const docId = ue?.document_id;
    // Matiere sans document : le cours est redige par l'IA a partir du syllabus (2 a 4 minutes, une seule fois).
    const [prep, setPrep] = useState(null);
    const [round, setRound] = useState(0);
    useEffect(() => {
        if (!ue || docId || !ue.syllabus) return;
        let stop = false;
        const ask = () => api.post(`/api/academic/ue/${ueId}/preparer`).then(r => {
            if (stop) return;
            setPrep(r.data.status);
            if (r.data.status === 'pret') reload();
            else if (!['indisponible', 'echec'].includes(r.data.status)) setTimeout(ask, 15000);
        }).catch(e => !stop && setPrep(e.response?.data?.status || 'echec'));
        ask();
        return () => { stop = true; };
    }, [ue?.id, docId, round]);
    const [info, setInfo] = useState(null);
    useEffect(() => {
        if (!docId) return;
        (async () => {
            try {
                const r = await api.get('/api/academic/chapters', { params: { document_id: docId } });
                let titles = r.data.titles;
                let unknown = false;
                if (!titles) {
                    // Cours jamais ouvert : les chapitres d'un PDF se lisent dans le document ;
                    // un cours genere n'a sa liste qu'apres la premiere ouverture.
                    const d = await api.get(`/api/academic/documents/${docId}`);
                    const doc = d.data.document || d.data;
                    if (doc?.file_path || !doc?.content) titles = chaptersOf(doc?.content, doc?.title).map(c => c.title);
                    else unknown = true;
                }
                setInfo({ titles: titles || [], unknown, progress: r.data.progress || [] });
            } catch { setInfo({ titles: [], unknown: true, progress: [] }); }
        })();
    }, [docId]);

    const byTitle = new Map((info?.progress || []).map(p => [p.title, p]));
    const firstUnread = info ? info.titles.findIndex(t => !byTitle.get(t)?.read) : -1;
    const readCount = info ? info.titles.filter(t => byTitle.get(t)?.read).length : 0;
    const pct = info?.titles.length ? Math.round(100 * readCount / info.titles.length) : 0;
    const open = (i) => navigate(`/cours/${docId}/revision?ue=${ueId}&c=${i}`);

    return (
        <Shell>
            <AppTitle title={ue?.nom || tr('Cours', 'Course')} sub={ue ? `${tr('Semestre', 'Semester')} ${semOf(ue)}${ue.code ? ` • ${ue.code}` : ''}` : ''} onBack={() => navigate(ue ? `/parcours/cours?annee=${Math.ceil(semOf(ue) / 2)}&semestre=${semOf(ue)}` : '/parcours/semestres')} />
            {(!courses || (docId && !info)) && <Loading />}
            {courses && !ue && <Box style={{ padding: 20, textAlign: 'center', color: K.muted }}>{tr('Cette matière ne fait pas partie de votre parcours.', 'This subject is not part of your pathway.')}<Back to="/parcours/semestres" /></Box>}
            {ue && !docId && !ue.syllabus && <Box style={{ padding: 20, textAlign: 'center', color: K.muted }}>{tr("Le programme de cette matière n'est pas encore disponible.", 'The syllabus for this subject is not yet available.')}<Back /></Box>}
            {ue && !docId && ue.syllabus && (
                <Box style={{ padding: 22, textAlign: 'center' }}>
                    <i className={`fas ${prep === 'echec' ? 'fa-triangle-exclamation' : 'fa-wand-magic-sparkles'}`} style={{ fontSize: 34, color: prep === 'echec' ? '#DC2626' : K.green }} />
                    <b style={{ display: 'block', fontSize: 16, margin: '10px 0 6px', color: K.navy }}>{prep === 'echec' ? tr('La préparation a échoué', 'The preparation failed') : tr('Votre cours est en préparation', 'Your course is being prepared')}</b>
                    <p style={{ fontSize: 14, color: K.muted, margin: 0 }}>
                        {prep === 'echec' ? tr('Réessayez dans quelques minutes.', 'Try again in a few minutes.') : tr("Le cours complet est rédigé à partir du programme officiel de la matière : chapitres détaillés, exemples et exercices corrigés. Cela prend 2 à 4 minutes, une seule fois. Vous pouvez rester sur cette page ou revenir plus tard.", 'The full course is being written from the official syllabus of the subject: detailed chapters, examples and worked exercises. This takes 2 to 4 minutes, only once. You can stay on this page or come back later.')}
                    </p>
                    {prep !== 'echec' && <div style={{ marginTop: 12 }}><Loading text={prep === 'en_cours' ? tr('Rédaction en cours…', 'Writing in progress…') : tr('En attente…', 'Waiting…')} /></div>}
                    {prep === 'echec' && <div style={{ marginTop: 12 }}><GreenButton onClick={() => { setPrep(null); api.post(`/api/academic/ue/${ueId}/preparer`, { retry: 1 }).then(() => setRound(x => x + 1)).catch(() => setPrep('echec')); }}>{tr('Réessayer', 'Try again')}</GreenButton></div>}
                </Box>
            )}
            {info && (
                <>
                    {!info.unknown && (
                        <Box style={{ padding: 14, marginBottom: 12 }}>
                            <span style={{ display: 'flex', fontSize: 14, marginBottom: 6 }}><b style={{ flex: 1 }}>{tr('Progression du cours', 'Course progress')}</b><b>{pct}%</b></span>
                            <Bar pct={pct} color={K.green} />
                            <small style={{ color: K.muted }}>{isEn() ? `${readCount} / ${info.titles.length} chapter${info.titles.length > 1 ? 's' : ''} completed` : `${readCount} / ${info.titles.length} chapitre${info.titles.length > 1 ? 's' : ''} terminé${readCount > 1 ? 's' : ''}`}</small>
                        </Box>
                    )}
                    {info.unknown ? (
                        <Box style={{ padding: 18, textAlign: 'center' }}>
                            <i className="fas fa-book-open-reader" style={{ fontSize: 32, color: K.green }} />
                            <p style={{ fontSize: 14, color: K.muted }}>{tr('Le cours détaillé se prépare à la première ouverture. Commencez par le chapitre 1.', 'The detailed course is prepared the first time you open it. Start with chapter 1.')}</p>
                            <GreenButton onClick={() => open(0)}>{tr('Commencer le cours', 'Start the course')} <i className="fas fa-arrow-right" /></GreenButton>
                        </Box>
                    ) : (
                        <div style={{ display: 'grid', gap: 8 }}>
                            {info.titles.map((t, i) => {
                                const p = byTitle.get(t);
                                const read = !!p?.read;
                                const next = i === firstUnread;
                                const locked = !read && !next;
                                return (
                                    <Box key={i} onClick={() => !locked && open(i)} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 14px', cursor: locked ? 'default' : 'pointer', opacity: locked ? .7 : 1,
                                        background: read ? K.greenSoft : '#fff', borderColor: read ? K.greenLine : next ? '#F5C77E' : K.line }}>
                                        <span style={{ width: 34, height: 34, borderRadius: '50%', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800,
                                            background: read ? K.green : '#fff', color: read ? '#fff' : K.navy, border: read ? 0 : `2px solid ${K.line}` }}>{read ? <i className="fas fa-check" /> : i + 1}</span>
                                        <span style={{ flex: 1, minWidth: 0 }}>
                                            <b style={{ display: 'block', fontSize: 14.5, color: K.navy }}>{cleanTitle(t)}</b>
                                            {read && <small style={{ color: K.green, fontWeight: 600 }}><i className="fas fa-circle-check" /> {isOverview(t) ? tr('Lu', 'Read') : `${tr('Terminé', 'Completed')}${p.best_score != null ? ` • ${tr('Exercices', 'Exercises')}${tr(' : ', ': ')}${p.best_score}%` : tr(' • Exercices à faire', ' • Exercises to do')}`}</small>}
                                        </span>
                                        {next && <span style={{ padding: '6px 14px', borderRadius: 10, background: '#F59E0B', color: '#fff', fontWeight: 700, fontSize: 13 }}>{tr('Lire', 'Read')}</span>}
                                        {locked && <Lock>{tr('À faire', 'To do')}</Lock>}
                                        {read && <i className="fas fa-chevron-right" style={{ color: K.muted }} />}
                                    </Box>
                                );
                            })}
                        </div>
                    )}
                    <OfficielBox ueId={ueId} />
                    <div style={{ marginTop: 12 }}>
                        <Tip icon="fa-circle-info" tone="blue">{tr('Après chaque chapitre, cliquez sur « Terminer ce chapitre » pour accéder aux exercices.', 'After each chapter, click “Finish this chapter” to access the exercises.')}</Tip>
                    </div>
                    {readCount > 0 && <div style={{ marginTop: 12 }}><GreenButton onClick={() => navigate(`/parcours/revision/quiz?mode=normale&ue=${ueId}`)}><i className="fas fa-rotate" /> {tr("Réviser ce que j'ai lu", 'Revise what I have read')}</GreenButton></div>}
                </>
            )}
        </Shell>
    );
}

/** Choix du type de revision (maquette : normale, type BTS, generale). */
export function RevisionModes() {
    const navigate = useNavigate();
    const rev = useRevision();
    const n = rev?.lues?.length || 0;
    const card = (key, icon, color, bg, title, sub, extra, onClick, locked) => (
        <Box key={key} onClick={locked ? undefined : onClick} style={{ display: 'flex', alignItems: 'center', gap: 16, padding: '16px 14px', cursor: locked ? 'default' : 'pointer', borderColor: `${color}40` }}>
            <span style={{ width: 58, height: 58, borderRadius: '50%', background: bg, color, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 26, flexShrink: 0 }}><i className={`fas ${icon}`} /></span>
            <span style={{ flex: 1, minWidth: 0 }}>
                <b style={{ display: 'block', fontSize: 16, color: K.navy }}>{title}</b>
                <span style={{ display: 'block', fontSize: 13, color: K.muted, margin: '2px 0 6px' }}>{sub}</span>
                {extra}
            </span>
            {!locked && <i className="fas fa-chevron-right" style={{ color }} />}
        </Box>
    );
    return (
        <Shell>
            <AppTitle title={tr('Révision', 'Revision')} sub={tr('Consolidez vos acquis', 'Consolidate what you have learned')} onBack={() => navigate('/parcours')} />
            {rev === null && <Loading />}
            {rev === false && <NeedSignup />}
            {rev && (
                <div style={{ display: 'grid', gap: 12 }}>
                    {card('normale', 'fa-book-open', K.green, K.greenSoft, tr('Révision normale', 'Standard revision'), tr('Lecture des chapitres non lus, exercices sur ceux déjà lus.', 'Reading of unread chapters, exercises on those already read.'),
                        <small style={{ color: K.green, fontWeight: 700 }}>{tr('Votre programme selon vos disponibilités', 'Your plan based on your availability')}{n ? (isEn() ? ` • ${n} subject${n > 1 ? 's' : ''} already read` : ` • ${n} matière${n > 1 ? 's' : ''} déjà lue${n > 1 ? 's' : ''}`) : ''}</small>,
                        () => navigate('/parcours/programme-revision?mode=normale'), false)}
                    {card('bts', 'fa-trophy', K.purple, '#F1ECFE', tr('Révision type BTS', 'HND-style revision'), tr('Entraînez-vous sur les sujets BTS de votre spécialité.', 'Practise on the HND papers of your specialty.'),
                        rev.bts ? <small style={{ color: K.purple, fontWeight: 700 }}>{tr('Sujets BTS + révision de vos cours', 'HND papers + revision of your courses')}</small> : <Lock>{tr('Disponible à partir du Niveau 2 (BTS)', 'Available from Level 2 (HND)')}</Lock>, () => navigate('/parcours/programme-revision?mode=bts'), !rev.bts)}
                    <Tip icon="fa-lightbulb" tone="yellow" title={tr('Règles importantes', 'Important rules')}>
                        {tr("Lisez d'abord les cours, puis faites les exercices. Vous ne pouvez réviser que ce que vous avez déjà lu. L'accès à l'examen dépend de votre progression.", 'Read the courses first, then do the exercises. You can only revise what you have already read. Access to the exam depends on your progress.')}
                    </Tip>
                </div>
            )}
        </Shell>
    );
}

/** Revision normale : les matieres deja lues, les plus faibles d'abord. */
export function RevisionNormale() {
    const navigate = useNavigate();
    const rev = useRevision();
    const list = rev?.lues || [];
    return (
        <Shell>
            <AppTitle title={tr('Révision normale', 'Standard revision')} sub={tr('Uniquement ce que vous avez déjà lu', 'Only what you have already read')} onBack={() => navigate('/parcours/revision')} />
            {rev === null && <Loading />}
            {rev && !list.length && (
                <Box style={{ padding: 22, textAlign: 'center' }}>
                    <i className="fas fa-book-open" style={{ fontSize: 32, color: K.green }} />
                    <p style={{ color: K.muted, fontSize: 14 }}>{tr("Vous n'avez encore terminé aucun chapitre. Lisez un chapitre puis cliquez sur « Terminer ce chapitre » : il apparaîtra ici.", 'You have not finished any chapter yet. Read a chapter then click “Finish this chapter”: it will appear here.')}</p>
                    <GreenButton onClick={() => navigate('/parcours/semestres')}>{tr('Aller à mes cours', 'Go to my courses')} <i className="fas fa-arrow-right" /></GreenButton>
                </Box>
            )}
            <div className="student-grid">
                {list.map(u => (
                    <Box key={u.id} style={{ padding: 14 }}>
                        <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <b style={{ flex: 1, fontSize: 15, color: K.navy }}>{u.nom}</b>
                            <Chip s={u.status} />
                        </span>
                        <small style={{ display: 'block', color: K.muted, margin: '4px 0 8px' }}>
                            {isEn() ? `${u.chapters_read} / ${u.chapters_total || '?'} chapter${u.chapters_read > 1 ? 's' : ''} read` : `${u.chapters_read} / ${u.chapters_total || '?'} chapitre${u.chapters_read > 1 ? 's' : ''} lu${u.chapters_read > 1 ? 's' : ''}`}
                            {u.avg_score != null ? ` • ${tr('Moyenne exercices', 'Exercise average')}${tr(' : ', ': ')}${u.avg_score}%` : tr(' • Exercices pas encore faits', ' • Exercises not done yet')}
                        </small>
                        <div style={{ display: 'flex', gap: 8 }}>
                            <GreenButton style={{ height: 42, fontSize: 14 }} onClick={() => navigate(`/parcours/revision/quiz?mode=normale&ue=${u.id}`)}>{tr('Réviser', 'Revise')} <i className="fas fa-arrow-right" /></GreenButton>
                            <GhostButton style={{ height: 42, fontSize: 14 }} onClick={() => navigate(`/parcours/ue/${u.id}`)}>{tr('Relire', 'Re-read')}</GhostButton>
                        </div>
                    </Box>
                ))}
            </div>
        </Shell>
    );
}

/** Quiz de revision (normale : une matiere ; generale : composition complete). */
export function RevisionQuiz() {
    const [params] = useSearchParams();
    const navigate = useNavigate();
    const mode = params.get('mode') === 'generale' ? 'generale' : 'normale';
    const ue = params.get('ue');
    const [data, setData] = useState(null);
    const [err, setErr] = useState('');
    useEffect(() => {
        api.post('/api/academic/revision/quiz', { mode, ue_id: ue ? Number(ue) : null })
            .then(r => setData(r.data))
            .catch(e => setErr(e.response?.data?.message || tr('Impossible de préparer la révision pour le moment.', 'Unable to prepare the revision right now.')));
    }, [mode, ue]);
    const done = (good, total) => {
        api.post('/api/academic/revision/result', { mode, ue_id: ue ? Number(ue) : null, title: data?.title, correct: good, total }).catch(() => {});
    };
    return (
        <QuizRun title={mode === 'generale' ? tr('Révision générale', 'General revision') : tr('Révision', 'Revision')} sub={data ? `${data.title} • ${data.questions.length} questions` : ''}
            questions={data?.questions || null} err={err} onDone={done}
            tip={(pct) => (pct >= 70 ? tr('Très bon niveau sur ce que vous avez lu. Continuez avec les chapitres suivants.', 'Very good level on what you have read. Continue with the next chapters.') : tr('Relisez les chapitres où vous vous êtes trompé (indiqués dans la correction), puis refaites la révision.', 'Re-read the chapters where you made mistakes (shown in the correction), then redo the revision.'))}
            continueLabel={tr('Retour à la révision', 'Back to revision')} onContinue={() => navigate(mode === 'generale' ? '/parcours/revision' : '/parcours/revision/normale')} />
    );
}

/* ---------------------------------- Programme ---------------------------------- */
export function ParcoursProgramme() {
    const { user } = useAuth();
    const navigate = useNavigate();
    const { courses } = useParcours();
    const [tab, setTab] = useState('semestres');
    const acc = levelAccess(user, courses?.max_level || 2);
    const all = courses?.courses || [];
    const nextSems = acc.next ? Array.from({ length: (acc.n + 1) === 5 ? 9 : 2 * (acc.n + 1) }, (_, i) => i + 1).filter(x => !acc.sems.includes(x)) : [];
    const pctOf = (x) => { const l = all.filter(c => semOf(c) === x); return l.length ? Math.round(l.reduce((t, c) => t + c.progress, 0) / l.length) : 0; };
    return (
        <Shell>
            <AppTitle title={tr('Programme', 'Syllabus')} sub={tr('Votre parcours de formation', 'Your training pathway')} onBack={() => navigate('/parcours')} />
            {!user?.category_id ? <NeedSignup /> : (
                <>
                    <Box style={{ padding: 14, display: 'grid', gap: 10 }}>
                        <span style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                            <i className="fas fa-graduation-cap" style={{ fontSize: 22, color: K.blue, width: 26 }} />
                            <span style={{ flex: 1 }}><small style={{ color: K.muted }}>{tr('Ma spécialité', 'My specialty')}</small><b style={{ display: 'block', color: K.navy }}>{user?.filiere || '—'}</b></span>
                            <Link to="/inscription-academique" title={tr('Modifier', 'Edit')} style={{ color: K.blue }}><i className="fas fa-pen-to-square" /></Link>
                        </span>
                        <span style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                            <i className="fas fa-chart-simple" style={{ fontSize: 22, color: K.purple, width: 26 }} />
                            <span><small style={{ color: K.muted }}>{tr('Mon niveau', 'My level')}</small><b style={{ display: 'block', color: K.navy }}>{acc.label}</b></span>
                        </span>
                    </Box>
                    <div style={{ margin: '14px 0' }}><Pills items={[['semestres', tr('Semestres', 'Semesters')], ['matieres', tr('Matières', 'Subjects')]]} value={tab} onChange={setTab} /></div>
                    {!courses && <Loading />}
                    {courses && tab === 'semestres' && (
                        <>
                            <b style={{ display: 'block', fontSize: 15, marginBottom: 8 }}>{tr('Mes semestres accessibles', 'My accessible semesters')}</b>
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: 10 }}>
                                {acc.sems.map(x => (
                                    <Box key={x} onClick={() => navigate(`/parcours/cours?annee=${Math.ceil(x / 2)}&semestre=${x}`)} style={{ padding: 12, cursor: 'pointer', background: K.greenSoft, borderColor: K.greenLine }}>
                                        <b style={{ display: 'block', color: K.navy }}>{tr('Semestre', 'Semester')} {x}</b>
                                        <small style={{ color: K.green, fontWeight: 700 }}><i className="fas fa-check" /> {tr('Accès', 'Access')} • {pctOf(x)}%</small>
                                    </Box>
                                ))}
                                {nextSems.map(x => (
                                    <Box key={x} style={{ padding: 12, opacity: .7 }}>
                                        <b style={{ display: 'block', color: K.navy }}>{tr('Semestre', 'Semester')} {x}</b>
                                        <Lock>{tr('Niveau', 'Level')} {acc.n + 1}</Lock>
                                    </Box>
                                ))}
                            </div>
                            {acc.next && <div style={{ marginTop: 12 }}><Tip icon="fa-circle-info" tone="blue">{tr(`Terminez tous les cours de votre niveau pour passer automatiquement au Niveau ${acc.n + 1}.`, `Complete all the courses of your level to automatically move up to Level ${acc.n + 1}.`)}</Tip></div>}
                        </>
                    )}
                    {courses && tab === 'matieres' && acc.sems.map(x => {
                        const l = all.filter(c => semOf(c) === x);
                        if (!l.length) return null;
                        return (
                            <div key={x} style={{ marginBottom: 12 }}>
                                <b style={{ display: 'block', fontSize: 14, margin: '6px 2px' }}>{tr('Semestre', 'Semester')} {x}</b>
                                <Box style={{ padding: 6 }}>
                                    {l.map(c => (
                                        <div key={c.id} onClick={() => c.document_id && navigate(`/parcours/ue/${c.id}`)} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px', cursor: c.document_id ? 'pointer' : 'default', borderBottom: `1px solid ${K.line}` }}>
                                            <span style={{ flex: 1, fontSize: 14 }}>{c.nom}</span>
                                            {c.document_id ? <b style={{ fontSize: 13, color: c.progress >= 100 ? K.green : K.navy }}>{c.progress}%</b> : <small style={{ color: K.muted }}>{tr('Bientôt', 'Coming soon')}</small>}
                                        </div>
                                    ))}
                                </Box>
                            </div>
                        );
                    })}
                    <div style={{ marginTop: 14 }}><GreenButton onClick={() => navigate('/parcours/semestres')}>{tr('Voir mes cours', 'View my courses')} <i className="fas fa-arrow-right" /></GreenButton></div>
                </>
            )}
        </Shell>
    );
}

/* ---------------------------------- Evaluation & Mon suivi ---------------------------------- */
export function ParcoursEvaluation() {
    const navigate = useNavigate();
    const [sp] = useSearchParams();
    const [tab, setTab] = useState(sp.get('tab') || 'global');
    const [nt, setNt] = useState(null);
    useEffect(() => { if (tab === 'notions' && !nt) api.get('/api/academic/notions').then(r => setNt(r.data)).catch(() => setNt(false)); }, [tab]);
    const [ev, setEv] = useState(null);
    useEffect(() => { api.get('/api/academic/evaluations').then(r => setEv(r.data)).catch(() => setEv(false)); }, []);
    const s = ev?.suivi;
    const pc = (a, b) => (b ? Math.round(100 * a / b) : 0);
    const list = ev ? (ev[tab] || []) : [];
    const date = (d) => (d ? new Date(d).toLocaleDateString(isEn() ? 'en-GB' : 'fr-FR') : '');
    return (
        <Shell>
            <AppTitle title={tr('Évaluation', 'Assessment')} sub={tr("Mes résultats en un coup d'œil", 'My results at a glance')} onBack={() => navigate('/parcours')} />
            <Pills items={[['global', tr('Global', 'Overall')], ['notions', tr('Notions', 'Concepts')], ['cours', tr('Cours', 'Courses')], ['bts', 'BTS'], ['examen', tr('Examen', 'Exam')]]} value={tab} onChange={setTab} />
            <div style={{ height: 12 }} />
            {ev === null && <Loading />}
            {ev === false && <Box style={{ padding: 20, textAlign: 'center', color: K.muted }}>{tr('Impossible de charger vos résultats.', 'Unable to load your results.')}</Box>}
            {s && tab === 'global' && (
                <>
                    <b style={{ display: 'block', fontSize: 15, marginBottom: 8 }}>{tr('Votre tableau de bord', 'Your dashboard')}</b>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                        {[
                            ['fa-book-open', K.blue, tr('Cours terminés', 'Courses completed'), `${s.cours_termines} / ${s.cours_total}`],
                            ['fa-chart-line', '#EA580C', tr('Progression générale', 'Overall progress'), `${s.progression}%`],
                            ['fa-trophy', K.gold, tr('Réussite moyenne', 'Average success'), s.reussite != null ? `${s.reussite}%` : '—'],
                            ['fa-star', K.purple, tr('Niveau de préparation', 'Preparation level'), s.preparation],
                        ].map(([icon, color, l, v]) => (
                            <Box key={l} style={{ padding: 14 }}>
                                <i className={`fas ${icon}`} style={{ fontSize: 22, color }} />
                                <small style={{ display: 'block', color: K.muted, marginTop: 6 }}>{l}</small>
                                <b style={{ fontSize: 20, color: K.navy }}>{v}</b>
                            </Box>
                        ))}
                    </div>
                    <Box style={{ display: 'flex', justifyContent: 'space-around', padding: 16, marginTop: 12 }}>
                        {[[tr('Cours', 'Courses'), pc(s.cours_termines, s.cours_total), K.blue], [tr('Leçons', 'Lessons'), pc(s.chapitres_lus, s.chapitres_total), '#EA580C'], [tr('Réussite', 'Success'), s.reussite || 0, K.green]].map(([l, v, c]) => (
                            <span key={l} style={{ textAlign: 'center' }}>
                                <Ring pct={v} size={84} stroke={9} color={c}><b style={{ fontSize: 17, color: K.navy }}>{v}%</b></Ring>
                                <small style={{ display: 'block', marginTop: 4, color: K.muted }}>{l}</small>
                            </span>
                        ))}
                    </Box>
                    <div style={{ marginTop: 12 }}>
                        {s.pret
                            ? <Tip icon="fa-circle-check" tone="green" title={tr("Vous êtes prêt à passer l'examen !", 'You are ready to take the exam!')}>{tr('Continuez à réviser pour garder votre niveau.', 'Keep revising to maintain your level.')}</Tip>
                            : <Tip icon="fa-route" tone="blue" title={tr("Pas encore prêt pour l'examen", 'Not ready for the exam yet')}>
                                {s.generale_ouverte ? tr('Faites la révision générale et visez au moins 60 % de réussite moyenne.', 'Do the general revision and aim for at least 60% average success.') : tr(`Lisez au moins ${s.seuil} % de vos cours (vous : ${s.progression} %) pour ouvrir la révision générale.`, `Read at least ${s.seuil}% of your courses (you: ${s.progression}%) to unlock the general revision.`)}
                              </Tip>}
                    </div>
                </>
            )}
            {tab === 'notions' && <Notions d={nt} />}
            {ev && !['global', 'notions'].includes(tab) && (
                list.length ? (
                    <div style={{ display: 'grid', gap: 8 }}>
                        {list.map((r, k) => (
                            <Box key={k} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 14px' }}>
                                <i className={`fas ${tab === 'cours' ? 'fa-book-open' : tab === 'bts' ? 'fa-trophy' : 'fa-file-circle-check'}`} style={{ fontSize: 20, color: tab === 'bts' ? K.purple : tab === 'examen' ? K.gold : K.blue, width: 24 }} />
                                <span style={{ flex: 1, minWidth: 0 }}>
                                    <b style={{ display: 'block', fontSize: 14, color: K.navy, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{r.title}</b>
                                    <small style={{ color: K.muted }}>{r.kind}{r.at ? ` • ${date(r.at)}` : ''}</small>
                                </span>
                                <span style={{ padding: '4px 10px', borderRadius: 10, background: r.pct >= 50 ? K.greenSoft : '#FDECEC', color: r.pct >= 50 ? K.green : '#DC2626', fontWeight: 800, fontSize: 14 }}>{r.note}/20</span>
                            </Box>
                        ))}
                    </div>
                ) : (
                    <Box style={{ padding: 20, textAlign: 'center', color: K.muted, fontSize: 14 }}>
                        {tab === 'cours' ? tr('Aucun exercice fait pour le moment. Terminez un chapitre puis faites ses exercices.', 'No exercise done yet. Finish a chapter then do its exercises.')
                            : tab === 'bts' ? tr('Aucun sujet BTS traité pour le moment.', 'No HND paper completed yet.')
                            : tr("Aucune révision générale pour le moment. Elle s'ouvre à 60 % des cours lus.", 'No general revision yet. It unlocks when 60% of the courses are read.')}
                    </Box>
                )
            )}
        </Shell>
    );
}

/* Suivi par notion (cahier des charges du 04/12/2026, point 7). */
function Notions({ d }) {
    const navigate = useNavigate();
    if (d === null) return <Loading />;
    if (!d) return <Box style={{ padding: 20, textAlign: 'center', color: K.muted }}>{tr('Impossible de charger vos notions.', 'Unable to load your concepts.')}</Box>;
    const p = d.preparation;
    const row = (x, color, icon, sub) => (
        <div key={x.notion} onClick={() => x.document_id && navigate(`/parcours/preparation-bts/synthese?doc=${x.document_id}&ch=${encodeURIComponent(x.chapter_title || '')}`)}
            style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 4px', borderTop: `1px solid ${K.line}`, cursor: x.document_id && x.chapter_title ? 'pointer' : 'default' }}>
            <i className={`fas ${icon}`} style={{ color, width: 18 }} />
            <span style={{ flex: 1, fontSize: 14 }}>{x.notion}</span>
            <small style={{ color: K.muted }}>{sub}</small>
        </div>
    );
    return (
        <>
            <Box style={{ display: 'flex', alignItems: 'center', gap: 16, padding: 16 }}>
                <Ring pct={p.score} size={92} stroke={10} color={p.score >= 75 ? K.green : p.score >= 50 ? '#D97706' : K.blue}><b style={{ fontSize: 20 }}>{p.score}%</b></Ring>
                <span style={{ flex: 1 }}>
                    <small style={{ color: K.muted }}>{tr('Niveau de préparation BTS', 'HND preparation level')}</small>
                    <b style={{ display: 'block', fontSize: 18, color: K.navy }}>{p.niveau}</b>
                    <small style={{ color: K.muted }}>{isEn()
                        ? `${p.sujets_corriges} BTS paper${p.sujets_corriges > 1 ? 's' : ''} marked${p.moyenne_bts != null ? ` • average ${p.moyenne_bts}/20` : ''} • ${p.epreuves_travaillees}/${p.epreuves} papers worked on • courses read ${p.cours_lus}%`
                        : `${p.sujets_corriges} sujet${p.sujets_corriges > 1 ? 's' : ''} BTS corrigé${p.sujets_corriges > 1 ? 's' : ''}${p.moyenne_bts != null ? ` • moyenne ${p.moyenne_bts}/20` : ''} • ${p.epreuves_travaillees}/${p.epreuves} épreuves travaillées • cours lus ${p.cours_lus}%`}</small>
                </span>
            </Box>
            <Box style={{ padding: 14, marginTop: 12 }}>
                <b style={{ fontSize: 15, color: '#DC2626' }}><i className="fas fa-triangle-exclamation" /> {tr('À travailler', 'To work on')} ({d.a_travailler.length})</b>
                {d.a_travailler.length ? d.a_travailler.map(x => row(x, '#DC2626', 'fa-circle-exclamation', isEn() ? `${x.difficultes} difficult${x.difficultes > 1 ? 'ies' : 'y'}` : `${x.difficultes} difficulté${x.difficultes > 1 ? 's' : ''}`)) : <p style={{ color: K.muted, fontSize: 13.5 }}>{tr("Rien à signaler pour l'instant : faites des exercices et des sujets BTS.", 'Nothing to report for now: do some exercises and HND papers.')}</p>}
            </Box>
            <Box style={{ padding: 14, marginTop: 12 }}>
                <b style={{ fontSize: 15, color: K.green }}><i className="fas fa-circle-check" /> {tr('Maîtrisées', 'Mastered')} ({d.maitrisees.length})</b>
                {d.maitrisees.length ? d.maitrisees.map(x => row(x, K.green, 'fa-check', isEn() ? `${x.reussites} success${x.reussites > 1 ? 'es' : ''}` : `${x.reussites} réussite${x.reussites > 1 ? 's' : ''}`)) : <p style={{ color: K.muted, fontSize: 13.5 }}>{tr('Les notions réussies dans vos exercices apparaîtront ici.', 'Concepts you get right in your exercises will appear here.')}</p>}
            </Box>
            {d.erreurs_recurrentes.length > 0 && (
                <Box style={{ padding: 14, marginTop: 12 }}>
                    <b style={{ fontSize: 15, color: '#B45309' }}><i className="fas fa-rotate" /> {tr('Erreurs récurrentes', 'Recurring mistakes')}</b>
                    {d.erreurs_recurrentes.map(e => (
                        <div key={e.notion} style={{ padding: '10px 4px', borderTop: `1px solid ${K.line}` }}>
                            <b style={{ fontSize: 14 }}>{e.notion}</b> <small style={{ color: K.muted }}>• {e.fois} {tr('fois', 'times')}</small>
                            <ul style={{ margin: '4px 0 0', paddingLeft: 18, fontSize: 13, color: K.text }}>{e.exemples.map((x, i) => <li key={i}>{x}</li>)}</ul>
                        </div>
                    ))}
                </Box>
            )}
        </>
    );
}

/* ---------------------------------- Maintenance ---------------------------------- */
export function ParcoursMaintenance() {
    const navigate = useNavigate();
    const tiles = [
        ['/assistant', 'fa-headset', K.blue, tr('Assistance', 'Support'), tr('Aide et support', 'Help and support')],
        ['/conditions', 'fa-circle-info', K.purple, tr('À propos', 'About'), tr('Informations', 'Information')],
        ['/profil', 'fa-gear', '#0D9488', tr('Paramètres', 'Settings'), tr('Préférences', 'Preferences')],
        ['/profil', 'fa-shield-halved', K.green, tr('Sécurité', 'Security'), tr('Mon compte', 'My account')],
    ];
    const items = [
        ['/profil', 'fa-user', tr('Mon profil', 'My profile')], ['/inscription-academique', 'fa-user-graduate', tr('Modifier mon parcours', 'Edit my pathway')],
        ['/assistant', 'fa-circle-question', tr('Aide & Support', 'Help & Support')], ['/confidentialite', 'fa-lock', tr('Confidentialité', 'Privacy')],
    ];
    return (
        <Shell>
            <AppTitle title={tr('Maintenance', 'Maintenance')} sub={tr('Assistance et paramètres', 'Support and settings')} onBack={() => navigate('/parcours')} />
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                {tiles.map(([to, icon, color, t, sub]) => (
                    <Link key={t} to={to} style={{ textDecoration: 'none' }}>
                        <Box style={{ padding: 16, textAlign: 'center' }}>
                            <i className={`fas ${icon}`} style={{ fontSize: 26, color }} />
                            <b style={{ display: 'block', color: K.navy, marginTop: 8 }}>{t}</b>
                            <small style={{ color: K.muted }}>{sub}</small>
                        </Box>
                    </Link>
                ))}
            </div>
            <Box style={{ padding: 6, marginTop: 12 }}>
                {items.map(([to, icon, t]) => (
                    <Link key={t} to={to} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 10px', textDecoration: 'none', color: K.text, borderBottom: `1px solid ${K.line}` }}>
                        <i className={`fas ${icon}`} style={{ color: K.green, width: 20 }} />
                        <b style={{ flex: 1, fontSize: 14 }}>{t}</b>
                        <i className="fas fa-chevron-right" style={{ color: K.muted }} />
                    </Link>
                ))}
            </Box>
            <Box style={{ padding: 16, marginTop: 12, textAlign: 'center', background: '#EAF1FE', borderColor: '#D6E4FD' }}>
                <b style={{ display: 'block', color: K.navy }}><i className="fas fa-circle-info" /> {tr("Besoin d'aide ?", 'Need help?')}</b>
                <small style={{ display: 'block', color: K.muted, margin: '4px 0 10px' }}>{tr("Posez votre question à l'assistant INSAM-IA.", 'Ask your question to the INSAM-IA assistant.')}</small>
                <GreenButton onClick={() => navigate('/assistant')}><i className="fas fa-paper-plane" /> {tr('Contacter le support', 'Contact support')}</GreenButton>
            </Box>
        </Shell>
    );
}

export function ExamChoice() {
    const { user } = useAuth();
    const navigate = useNavigate();
    const isLicence = /^L/i.test(user?.niveau || '');
    const isBtsLevel = /^(BTS|HND)2$/i.test(user?.niveau || '');
    const choices = [
        { id: 'normal', icon: 'fa-file-lines', color: K.blue, title: tr('Évaluation de cours', 'Course assessment'), sub: tr('Un quiz sur les matières de vos semestres accessibles', 'A quiz on the subjects of your accessible semesters'), to: '/quiz' },
        ...(isLicence ? [{ id: 'diplome', icon: 'fa-graduation-cap', color: K.gold, title: tr('Préparation Licence', 'Licence Preparation'), sub: tr('Réviser le programme de Licence avec les quiz accessibles', 'Revise the Licence syllabus with the available quizzes'), to: '/quiz' }] : isBtsLevel ? [{ id: 'diplome', icon: 'fa-trophy', color: K.gold, title: tr('Préparation BTS', `${/^HND/i.test(user?.niveau || '') ? 'HND' : 'HND'} Preparation`), sub: tr('Consulter les sujets et épreuves BTS de votre parcours', 'Browse the HND papers and exams of your pathway'), to: '/session-bts' }] : []),
    ];
    const [selected, setSelected] = useState('normal');
    return (
        <Shell>
            <AppTitle title={tr('Examens', 'Exams')} sub={tr('Choisissez votre épreuve', 'Choose your paper')} />
            <div className="student-grid">
                {choices.map(choice => <Choice key={choice.id} on={selected === choice.id} onClick={() => setSelected(choice.id)} icon={choice.icon} color={choice.color} title={choice.title} sub={`${choice.sub}${user?.filiere ? ` • ${user.filiere}` : ''}`} />)}
            </div>
            <div style={{ marginTop: 20 }}><GreenButton onClick={() => navigate(choices.find(choice => choice.id === selected).to)}>{tr('Continuer', 'Continue')} <i className="fas fa-arrow-right" /></GreenButton></div>
        </Shell>
    );
}

export function ParcoursPlus() {
    const { user } = useAuth();
    const items = [
        ['/parcours/syllabus', 'fa-file-lines', tr('Mes syllabus', 'My syllabuses')], ['/parcours/programme', 'fa-calendar-days', tr('Programme', 'Study programme')], ['/parcours/evaluation', 'fa-trophy', tr('Évaluation et suivi', 'Assessment and tracking')],
        ['/parcours/progression', 'fa-chart-column', tr('Ma progression', 'My progress')], ['/mes-cours', 'fa-book-open', tr('Mes cours', 'My courses')],
        ['/quiz', 'fa-circle-question', 'Quiz'], ['/fiches', 'fa-layer-group', tr('Fiches de révision', 'Revision sheets')],
        ['/bibliotheque', 'fa-book', tr('Bibliothèque', 'Library')], ['/assistant', 'fa-robot', tr('Aide et assistance', 'Help and support')],
        ...(/^BTS2$|^HND2$/i.test(user?.niveau || '') ? [['/session-bts', 'fa-award', tr('Session examen BTS', 'HND exam session')]] : []),
        ['/inscription-academique', 'fa-user-graduate', tr('Modifier mon parcours', 'Edit my pathway')], ['/profil', 'fa-user', tr('Mon profil', 'My profile')],
        ['/parcours/maintenance', 'fa-gear', 'Maintenance'],
    ];
    return (
        <Shell>
            <AppTitle title={tr('Plus', 'More')} sub={tr('Tous vos outils', 'All your tools')} />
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
