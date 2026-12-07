// Ecrans etudiant des maquettes de Shalom (27/11/2026) : Mes cours, Revision, Fiches de revision,
// Bibliotheque intelligente.
import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import api from '../api';
import { useAuth } from '../context/AuthContext';
import { AppShell, AppTitle, Box, Bar, Ring, Pills, GreenButton, Tip, K, fileUrl, formatSize, levelAccess, semText } from '../components/v2/app';
import { tr } from '../i18n';

const TILES = [
    ['fa-square-root-variable', '#3B82F6'], ['fa-code', '#8B5CF6'], ['fa-bolt', '#F97316'], ['fa-diagram-project', '#10B981'],
    ['fa-database', '#7C3AED'], ['fa-calculator', '#0EA5E9'], ['fa-language', '#EC4899'], ['fa-flask', '#14B8A6'],
];
const tileFor = (c, i) => {
    const n = (c.nom || '').toLowerCase();
    if (/math|stat|algèbre|algebre|algebra|analyse|analysis|calcul/.test(n)) return ['fa-square-root-variable', '#3B82F6'];
    if (/algo|program|logiciel|web|info/.test(n)) return ['fa-code', '#8B5CF6'];
    if (/réseau|reseau|network|télécom|telecom/.test(n)) return ['fa-diagram-project', '#10B981'];
    if (/donn|data|sql/.test(n)) return ['fa-database', '#7C3AED'];
    if (/électr|electr|énergie|energie|energy/.test(n)) return ['fa-bolt', '#F97316'];
    if (/anglais|english|français|francais|commun|expression|communication/.test(n)) return ['fa-language', '#EC4899'];
    return TILES[i % TILES.length];
};

function useCourses() {
    const [data, setData] = useState(null);
    useEffect(() => { api.get('/api/academic/courses').then(r => setData(r.data)).catch(() => setData({ courses: [], global: 0 })); }, []);
    return data;
}

function NeedSignup() {
    return (
        <Box style={{ padding: 22, textAlign: 'center' }}>
            <i className="fas fa-graduation-cap" style={{ fontSize: 34, color: K.green }} />
            <p style={{ color: K.muted, fontSize: 14 }}>{tr('Complétez votre inscription académique pour voir vos cours.', 'Complete your academic registration to see your courses.')}</p>
            <Link to="/inscription-academique" style={{ color: K.green, fontWeight: 700 }}>{tr('Compléter mon parcours', 'Complete my track')}</Link>
        </Box>
    );
}

// Numero de semestre global (1 a 6) : les UE sont numerotees 1..6 ou 1..2 par annee.
const semOf = (c) => (c.semestre > 2 ? c.semestre : ((c.annee || 1) - 1) * 2 + (c.semestre || 1));

/** Regroupe les cours par semestre, dans l'ordre. */
function bySemester(list) {
    const m = new Map();
    list.forEach(c => { const k = semOf(c); if (!m.has(k)) m.set(k, []); m.get(k).push(c); });
    return [...m.entries()].sort((a, b) => a[0] - b[0]);
}

function SemesterHead({ sem, list, current }) {
    const pct = list.length ? Math.round(list.reduce((a, c) => a + c.progress, 0) / list.length) : 0;
    return (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, margin: '16px 2px 8px' }}>
            <b style={{ fontSize: 15 }}>{tr('Année', 'Year')} {Math.ceil(sem / 2)} • {tr('Semestre', 'Semester')} {sem}</b>
            {current && <span style={{ padding: '2px 8px', borderRadius: 999, background: K.greenSoft, color: K.green, fontSize: 11, fontWeight: 700 }}>{tr('En cours', 'In progress')}</span>}
            <small style={{ marginLeft: 'auto', color: K.muted }}>{list.length} {tr('UE', 'units')} • {pct}%</small>
        </div>
    );
}

const Loading = () => <div style={{ textAlign: 'center', color: K.muted, padding: 30 }}><i className="fas fa-spinner fa-spin" /> {tr('Chargement…', 'Loading…')}</div>;

/* ---------------------------------- Mes cours ---------------------------------- */
export function MesCours() {
    const data = useCourses();
    const navigate = useNavigate();
    const [f, setF] = useState('tous');
    const { user } = useAuth();
    const [params, setParams] = useSearchParams();
    const all = data?.courses || [];
    const groups = new Map(bySemester(all));
    const acc = levelAccess(user, data?.max_level || 2);
    // Semestres du niveau (acces cumulatif) + ceux qui ont des UE (au cas ou le programme differe).
    const sems = acc.sems;
    const requestedSemester = Number(params.get('s'));
    const cur = sems.includes(requestedSemester) ? requestedSemester : null;
    // Mes Cours : une annee a la fois (« Semestre 1-2 », « Semestre 3-4 »), comme la maquette.
    const yearOf = (x) => Math.ceil(x / 2);
    const years = [...new Set(sems.map(yearOf))];
    const yr = cur ? yearOf(cur) : null;
    const inYear = cur ? sems.filter(x => yearOf(x) === yr).flatMap(x => groups.get(x) || []) : [];
    const courses = inYear.filter(c => f === 'tous' || (f === 'texte' ? (c.types || []).some(type => ['text', 'course'].includes(type)) : (c.types || []).includes(f)));

    if (!cur) {
        return (
            <AppShell>
                <AppTitle title={tr('Mes Semestres', 'My Semesters')} sub={<span style={{ color: K.green, fontWeight: 600 }}>{tr('Accès', 'Access')} {acc.title}</span>} />
                {!data && <Loading />}
                {data && !all.length && <NeedSignup />}
                {data && all.length > 0 && (
                    <div className="student-overview-layout">
                    <section>
                    <div style={{ marginBottom: 14, color: K.muted, fontSize: 14 }}>{tr('Choisissez un semestre pour retrouver vos cours et votre progression.', 'Choose a semester to find your courses and your progress.')}</div>
                    <div className="student-grid">
                        {sems.map(x => {
                            const list = groups.get(x) || [];
                            const pct = list.length ? Math.round(list.reduce((t, c) => t + c.progress, 0) / list.length) : 0;
                            const done = list.length > 0 && pct >= 100;
                            return (
                                <Box key={x} onClick={() => setParams({ s: x })} style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '14px 16px', cursor: 'pointer',
                                    background: done ? K.greenSoft : '#fff', borderColor: done ? K.greenLine : K.line }}>
                                    <span style={{ width: 40, height: 40, borderRadius: '50%', background: done ? K.green : list.length ? K.greenSoft : '#EEF2F5', color: done ? '#fff' : list.length ? K.green : K.muted,
                                        display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 17, flexShrink: 0 }}>
                                        <i className={`fas ${done ? 'fa-check' : 'fa-calendar-days'}`} />
                                    </span>
                                    <span style={{ flex: 1, minWidth: 0 }}>
                                        <span style={{ display: 'flex', alignItems: 'center' }}>
                                            <b style={{ fontSize: 15.5, flex: 1 }}>{tr('Semestre', 'Semester')} {x}</b>
                                            {list.length > 0 && <b style={{ fontSize: 13 }}>{pct}%</b>}
                                        </span>
                                        {list.length > 0 && <span style={{ display: 'block', margin: '6px 0 4px' }}><Bar pct={pct} color={K.green} /></span>}
                                        <small style={{ color: done ? K.green : K.muted, fontWeight: done ? 600 : 400 }}>
                                            {!list.length ? tr('Bientôt disponible', 'Coming soon') : done ? <><i className="fas fa-circle-check" /> {tr('Terminé', 'Completed')}</> : pct > 0 ? `${tr('En cours', 'In progress')} • ${list.length} ${tr('UE', 'units')}` : `${tr('À commencer', 'Not started')} • ${list.length} ${tr('UE', 'units')}`}
                                        </small>
                                    </span>
                                    <i className="fas fa-chevron-right" style={{ color: K.muted }} />
                                </Box>
                            );
                        })}
                    </div>
                    </section>
                    <aside className="student-overview-aside">
                        <Box style={{ padding: 22, background: 'linear-gradient(155deg, #FFFFFF, #EDF6F1)', borderColor: K.greenLine }}>
                            <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 48, height: 48, borderRadius: 14, background: K.greenSoft, color: K.green, fontSize: 21, marginBottom: 16 }}><i className="fas fa-trophy" /></span>
                            <span style={{ display: 'block', color: K.muted, fontSize: 12, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 1 }}>{tr('Votre niveau actuel', 'Your current level')}</span>
                            <b style={{ display: 'block', color: K.navy, fontSize: 23, margin: '6px 0 12px' }}>{acc.label}</b>
                            <span style={{ display: 'block', color: K.muted, fontSize: 13, lineHeight: 1.55 }}>{tr('Vous avez accès aux semestres', 'You have access to semesters')} {semText(acc.sems)}.{acc.next ? ` ${acc.next}` : ''}</span>
                            <GreenButton style={{ marginTop: 22 }} onClick={() => navigate('/progression')}>{tr('Voir ma progression', 'View my progress')} <i className="fas fa-arrow-right" /></GreenButton>
                        </Box>
                    </aside>
                    </div>
                )}
            </AppShell>
        );
    }

    return (
        <AppShell>
            <AppTitle title={tr('Mes Cours', 'My Courses')} sub={tr('Choisissez une matière', 'Choose a subject')} onBack={() => setParams({})} />
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 10 }}>
                {years.map(y => {
                    const l = sems.filter(x => yearOf(x) === y);
                    const on = y === yr;
                    return (
                        <button key={y} onClick={() => setParams({ s: l[0] })} style={{ flex: 1, minWidth: 120, padding: '11px 14px', borderRadius: 999, cursor: 'pointer', fontWeight: 700, fontSize: 14,
                            border: on ? 0 : `1px solid ${K.line}`, background: on ? K.green : '#fff', color: on ? '#fff' : K.text }}>
                            {tr('Semestre', 'Semester')} {l.join('-')}
                        </button>
                    );
                })}
            </div>
            <div style={{ margin: '4px 0 10px' }}>
                <Pills items={[['tous', tr('Tous', 'All')], ['pdf', 'PDF'], ['texte', tr('Cours texte', 'Text courses')]]} value={f} onChange={setF} />
            </div>
            {!inYear.length && <div style={{ textAlign: 'center', color: K.muted, padding: 20 }}>{tr('Les cours de cette année arrivent bientôt.', 'This year\'s courses are coming soon.')}</div>}
            {(() => { const list = courses; return (
            <div>
            <div className="student-grid">
                {list.map((c, i) => {
                    const [icon, color] = tileFor(c, i);
                    return (
                        <Box key={c.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: 12, cursor: c.document_id ? 'pointer' : 'default' }}
                            onClick={() => c.document_id && navigate(`/cours/${c.document_id}/revision`)}>
                            <span style={{ width: 56, height: 56, borderRadius: 14, background: color, color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22, flexShrink: 0 }}>
                                <i className={`fas ${icon}`} />
                            </span>
                            <span style={{ flex: 1, minWidth: 0 }}>
                                <b style={{ display: 'block', fontSize: 14.5, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{c.nom}</b>
                                <span style={{ display: 'block', fontSize: 12, color: K.muted, margin: '2px 0 6px' }}>
                                    {c.code}{c.chapters ? ` • ${c.chapters} ${tr('chapitres', 'chapters')}` : ''}{c.documents ? ` • ${c.documents} ${tr(`support${c.documents > 1 ? 's' : ''}`, `resource${c.documents > 1 ? 's' : ''}`)}` : ` • ${tr('bientôt disponible', 'coming soon')}`}
                                </span>
                                <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                    <span style={{ flex: 1 }}><Bar pct={c.progress} color={c.progress ? K.green : '#C7D0D6'} /></span>
                                    <small style={{ fontSize: 12, color: K.muted, width: 34, textAlign: 'right' }}>{c.progress}%</small>
                                </span>
                            </span>
                            <span style={{ width: 30, height: 30, borderRadius: '50%', background: c.document_id ? K.green : '#C7D0D6', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, flexShrink: 0 }}>
                                <i className="fas fa-play" />
                            </span>
                        </Box>
                    );
                })}
            </div>
            </div>
            ); })()}
            {inYear.length > 0 && !courses.length && <div style={{ textAlign: 'center', color: K.muted, padding: 20 }}>{tr('Aucun cours de ce type.', 'No courses of this type.')}</div>}
            {(() => { const first = courses.find(c => c.progress < 100 && c.document_id) || courses.find(c => c.document_id); return first && (
                <div style={{ marginTop: 16 }}>
                    <GreenButton onClick={() => navigate(`/cours/${first.document_id}/revision`)}>{tr('Commencer le cours', 'Start the course')} <i className="fas fa-arrow-right" /></GreenButton>
                </div>
            ); })()}
            <button onClick={() => setParams({})} style={{ display: 'block', margin: '14px auto 0', border: 0, background: 'none', color: K.muted, fontWeight: 600, cursor: 'pointer' }}>
                <i className="fas fa-arrow-left" /> {tr('Retour', 'Back')}
            </button>
        </AppShell>
    );
}

/* ---------------------------------- Revision ---------------------------------- */
export function Revision() {
    const data = useCourses();
    const navigate = useNavigate();
    const { user } = useAuth();
    const [tab, setTab] = useState('cours');
    const list = data?.courses || [];
    const done = list.filter(c => c.progress >= 100).length;
    const toReview = list.filter(c => c.progress > 0 && c.progress < 100);
    const next = list.find(c => c.progress < 100 && c.document_id) || list.find(c => c.document_id);
    const open = (c) => {
        if (!c?.document_id) return;
        if (tab === 'quiz') navigate(`/quiz/rapide?ue=${c.id}`);
        else navigate(`/cours/${c.document_id}/revision`);
    };

    return (
        <AppShell>
            <AppTitle title={tr('Révision', 'Revision')} sub={tr('Reprenez ce que vous avez appris', 'Pick up what you have learned')} />
            <Box style={{ padding: 18, textAlign: 'center' }}>
                <Ring pct={data?.global || 0} size={150} stroke={14}>
                    <b style={{ display: 'block', fontSize: 32 }}>{data?.global || 0}%</b>
                    <span style={{ fontSize: 13, color: K.muted }}>{tr('Progression', 'Progress')}</span>
                </Ring>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', marginTop: 16, borderRadius: 14, background: '#F5F8F7', padding: '12px 0' }}>
                    <span><i className="fas fa-circle-check" style={{ color: K.green, fontSize: 20 }} /><b style={{ display: 'block', fontSize: 20 }}>{done}</b><small style={{ color: K.muted }}>{tr('Terminés', 'Completed')}</small></span>
                    <span style={{ borderLeft: `1px solid ${K.line}` }}><i className="far fa-clock" style={{ color: K.blue, fontSize: 20 }} /><b style={{ display: 'block', fontSize: 20 }}>{toReview.length}</b><small style={{ color: K.muted }}>{tr('À revoir', 'To review')}</small></span>
                </div>
                <GreenButton style={{ marginTop: 14 }} disabled={!next} onClick={() => open(next)}>{tr('Commencer la révision', 'Start revising')} <i className="fas fa-arrow-right" /></GreenButton>
            </Box>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6, padding: 4, borderRadius: 14, background: '#EDF1F4', margin: '14px 0' }}>
                {[['cours', tr('Cours', 'Courses')], ['exercices', tr('Exercices', 'Exercises')], ['quiz', 'Quiz']].map(([k, l]) => (
                    <button key={k} onClick={() => setTab(k)} style={{ height: 40, borderRadius: 11, border: 0, cursor: 'pointer', fontWeight: 700, fontSize: 14,
                        background: tab === k ? K.green : 'transparent', color: tab === k ? '#fff' : K.text }}>{l}</button>
                ))}
            </div>

            <b style={{ display: 'block', fontSize: 15, marginBottom: 8 }}>{tr('Vos chapitres', 'Your chapters')}</b>
            {!data && <Loading />}
            {data && !list.length && <NeedSignup />}
            {bySemester(list).map(([sem, group]) => (
            <div key={sem}>
            <SemesterHead sem={sem} list={group} current={Number(user?.semestre) === sem} />
            <Box style={{ padding: 6 }}>
                {group.map((c, i) => (
                    <button key={c.id} onClick={() => open(c)} style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 12, padding: '12px 10px', border: 0,
                        borderBottom: i < group.length - 1 ? `1px solid ${K.line}` : 0, background: 'none', cursor: c.document_id ? 'pointer' : 'default', textAlign: 'left' }}>
                        <span style={{ width: 24, height: 24, borderRadius: '50%', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, color: '#fff',
                            background: c.progress >= 100 ? K.green : c.progress > 0 ? '#3B82F6' : '#fff', border: c.progress > 0 ? 0 : '2px solid #C9D2D9' }}>
                            {c.progress > 0 && <i className="fas fa-check" />}
                        </span>
                        <span style={{ flex: 1, minWidth: 0 }}>
                            <b style={{ display: 'block', fontSize: 14 }}>{tr('Chapitre', 'Chapter')} {i + 1}</b>
                            <span style={{ display: 'block', fontSize: 12.5, color: K.muted, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', marginBottom: 6 }}>{c.nom}</span>
                            <Bar pct={c.progress} color={c.progress >= 100 ? K.green : '#3B82F6'} height={5} />
                        </span>
                        <small style={{ color: K.muted, width: 36, textAlign: 'right' }}>{c.progress}%</small>
                    </button>
                ))}
            </Box>
            </div>
            ))}

            {toReview.length > 0 && (
                <Box style={{ display: 'flex', alignItems: 'center', gap: 12, padding: 14, marginTop: 12, background: '#F4F7FB' }}>
                    <i className="fas fa-lightbulb" style={{ color: K.gold, fontSize: 20 }} />
                    <span style={{ flex: 1 }}><b style={{ display: 'block', fontSize: 14 }}>{tr('À réviser', 'To revise')}</b><small style={{ color: K.muted }}>{toReview.length} {tr(`chapitre${toReview.length > 1 ? 's' : ''}`, `chapter${toReview.length > 1 ? 's' : ''}`)}</small></span>
                    <button onClick={() => open(toReview[0])} style={{ padding: '8px 16px', borderRadius: 10, border: 0, background: K.green, color: '#fff', fontWeight: 700, cursor: 'pointer' }}>{tr('Voir', 'View')}</button>
                </Box>
            )}
        </AppShell>
    );
}

/* ------------------------------ Fiches de revision ------------------------------ */
export function Fiches() {
    const navigate = useNavigate();
    const Tile = ({ bg, icon, color, title, text, to }) => (
        <button onClick={() => navigate(to)} style={{ width: '100%', textAlign: 'left', padding: 22, borderRadius: 20, border: 0, background: bg, cursor: 'pointer', minHeight: 170 }}>
            <i className={`fas ${icon}`} style={{ fontSize: 34, color }} />
            <b style={{ display: 'block', fontSize: 20, margin: '14px 0 8px', color: K.text, lineHeight: 1.25 }}>{title}</b>
            <span style={{ fontSize: 14, color: K.muted }}>{text}</span>
        </button>
    );
    return (
        <AppShell>
            <AppTitle title={tr('Fiches de Révision', 'Revision Sheets')} sub={tr('Révisez à tout moment', 'Revise at any time')} />
            <div className="student-grid">
                <Tile bg={K.greenSoft} icon="fa-file-lines" color={K.green} title={tr('Fiches de Révision Normales', 'Standard Revision Sheets')} text={tr('Notes essentielles et résumés clairs.', 'Essential notes and clear summaries.')} to="/fiches/mes-fiches" />
                <Tile bg="#F1ECFE" icon="fa-star" color={K.gold} title={tr('Fiches de Révision BTS', 'HND Revision Sheets')} text={tr('Préparez-vous avec des fiches adaptées.', 'Get ready with tailored sheets.')} to="/fiches/mes-fiches?type=bts" />
            </div>
        </AppShell>
    );
}

/* --------------------------- Bibliotheque intelligente --------------------------- */
export function Bibliotheque() {
    const navigate = useNavigate();
    const [tab, setTab] = useState('tous');
    const [items, setItems] = useState(null);
    useEffect(() => {
        setItems(null);
        api.get('/api/academic/library', { params: { tab } }).then(r => setItems(r.data.items || [])).catch(() => setItems([]));
    }, [tab]);
    const open = (it) => {
        if (it.kind === 'fiche') return navigate('/fiches/mes-fiches');
        if (it.kind === 'cours' && !it.file_path) return navigate(`/cours/${it.id}/revision`);
        const url = fileUrl(it.file_path);
        if (url) window.open(url, '_blank', 'noopener');
    };

    return (
        <AppShell>
            <AppTitle title={tr('Bibliothèque Intelligente', 'Smart Library')} sub={tr('Accédez à toutes vos ressources', 'Access all your resources')} />
            <Pills items={[['tous', tr('Tous', 'All')], ['epreuves', tr('Épreuves', 'Papers')], ['cours', tr('Cours', 'Courses')], ['fiches', tr('Fiches', 'Sheets')]]} value={tab} onChange={setTab} />
            <div className="student-grid" style={{ marginTop: 20 }}>
                {!items && <Loading />}
                {items && !items.length && <div style={{ textAlign: 'center', color: K.muted, padding: 24 }}>{tr("Aucune ressource pour l'instant.", 'No resources yet.')}</div>}
                {items?.map(it => (
                    <Box key={`${it.kind}-${it.id}`} role="button" tabIndex={0} onClick={() => open(it)} onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); open(it); } }} style={{ display: 'flex', alignItems: 'center', gap: 14, padding: 14, cursor: 'pointer', textAlign: 'left', width: '100%' }}>
                        <span style={{ width: 40, height: 46, borderRadius: 8, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 21,
                            background: it.kind === 'epreuve' ? '#FDECEC' : K.greenSoft, color: it.kind === 'epreuve' ? K.red : K.green }}>
                            <i className={`fas ${it.kind === 'fiche' ? 'fa-note-sticky' : it.kind === 'epreuve' ? 'fa-file-pdf' : 'fa-book-open'}`} />
                        </span>
                        <span style={{ flex: 1, minWidth: 0 }}>
                            <b style={{ display: 'block', fontSize: 14.5, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{it.title}</b>
                            <span style={{ fontSize: 12.5, color: K.muted }}>{it.sub}{it.size > 0 ? ` • ${formatSize(it.size)}` : ''}</span>
                        </span>
                    </Box>
                ))}
            </div>
            <Box style={{ padding: 16, marginTop: 16, background: '#EEF3FB', borderColor: '#DCE5F3' }}>
                <Tip icon="fa-lightbulb" tone="yellow" title={tr('Astuce IA', 'AI tip')}>{tr("Posez une question à notre assistant pour plus d'aide.", 'Ask our assistant a question for more help.')}</Tip>
                <GreenButton style={{ marginTop: 12 }} onClick={() => navigate('/assistant')}>{tr('Poser une question', 'Ask a question')} <i className="fas fa-arrow-right" /></GreenButton>
            </Box>
            <div style={{ textAlign: 'center', marginTop: 14 }}>
                <Link to="/bibliotheque/outils" style={{ color: K.green, fontWeight: 600, fontSize: 13 }}>{tr('Correction de copies et outils avancés', 'Paper marking and advanced tools')}</Link>
            </div>
        </AppShell>
    );
}
