// Espace de preparation BTS (cahier des charges du 04/12/2026, etape 2) : epreuves du canevas CNOENC de la
// specialite, avec cours, cadrage, matrice de couverture et 3 sujets types corriges ; entrainement ou examen
// blanc chronometre, copie corrigee par l'IA avec le corrige officiel. S'ouvre apres le dernier semestre.
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../api';
import Markdown from '../components/v2/Markdown';
import { tr, isEn, setUiLang } from '../i18n';
import MathEditor, { insertAtCursor, needsMath } from '../components/v2/MathEditor';
import { AppShell, AppTitle, Box, Bar, Ring, GreenButton, GhostButton, Pills, Tip, K } from '../components/v2/app';

// Langue de l'espace : anglais pour la preparation HND (07/12/2026), francais sinon (langue globale de l'interface).
const setLang = (l) => { if (l === 'en' || l === 'HND') setUiLang('en'); };
const Loading = ({ text }) => <div style={{ textAlign: 'center', color: K.muted, padding: 30 }}><i className="fas fa-spinner fa-spin" style={{ color: K.green }} /> {text || tr('Chargement…', 'Loading…')}</div>;
const dur = (m) => (!m ? null : m >= 60 ? `${Math.floor(m / 60)} h${m % 60 ? ` ${String(m % 60).padStart(2, '0')}` : ''}` : `${m} min`);
// Titre en majuscules -> casse normale, en gardant les sigles entre parentheses (EPS, TEA, MSI…).
const cap = (t = '') => (t === t.toUpperCase() ? (t.charAt(0) + t.slice(1).toLowerCase()).replace(/\(([^)]*)\)/g, (m, x) => `(${x.toUpperCase()})`) : t);
const noteColor = (n) => (n == null ? K.muted : n >= 14 ? K.green : n >= 10 ? '#B45309' : '#DC2626');

/** UE qui composent une epreuve et leur lecture (l'epreuve s'ouvre quand toutes sont lues, 07/12/2026). */
function UesRequises({ e, compact }) {
    const navigate = useNavigate();
    if (!e?.ues?.length) return null;
    const list = compact ? e.ues.filter(u => u.progress < 100).slice(0, 3) : e.ues;
    return (
        <div style={{ marginTop: 8 }}>
            {!compact && <small style={{ display: 'block', color: K.muted, marginBottom: 6 }}>{tr(`Cette épreuve s'appuie sur ces UE (${e.ues_lues} / ${e.ues.length} lues) :`, `This paper is based on these course units (${e.ues_lues} / ${e.ues.length} read):`)}</small>}
            {list.map(u => (
                <div key={u.id} onClick={(ev) => { ev.stopPropagation(); if (u.accessible) navigate(`/parcours/ue/${u.id}`); }} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '6px 0', cursor: u.accessible ? 'pointer' : 'default' }}>
                    <i className={`fas ${u.progress >= 100 ? 'fa-circle-check' : 'fa-book-open'}`} style={{ color: u.progress >= 100 ? K.green : K.blue, width: 16 }} />
                    <span style={{ flex: 1, fontSize: 13, minWidth: 0 }}>{u.nom}{u.semestre ? <small style={{ color: K.muted }}> • S{u.semestre}</small> : null}</span>
                    <span style={{ width: 70 }}><Bar pct={u.progress} color={u.progress >= 100 ? K.green : K.blue} /></span>
                    <small style={{ width: 34, textAlign: 'right', color: K.muted }}>{u.progress}%</small>
                </div>
            ))}
            {compact && e.ues.length - e.ues_lues > 3 && <small style={{ color: K.muted }}>{tr(`et ${e.ues.length - e.ues_lues - 3} autre(s)…`, `and ${e.ues.length - e.ues_lues - 3} more…`)}</small>}
        </div>
    );
}

function useParcoursInfo() {
    const [p, setP] = useState(undefined);
    useEffect(() => { api.get('/api/academic/courses').then(r => { setLang(r.data.parcours?.diplome); setP(r.data.parcours || null); }).catch(() => setP(null)); }, []);
    return p;
}

/* ---------------------------------- Accueil de l'espace ---------------------------------- */
export function PreparationBts() {
    const navigate = useNavigate();
    const p = useParcoursInfo();
    const [d, setD] = useState(null);
    const [err, setErr] = useState('');
    useEffect(() => { api.get('/api/academic/bts').then(r => { if (r.data.langue) setLang(r.data.langue); setD(r.data); }).catch(e => setErr(e.response?.data?.message || tr('Espace indisponible pour le moment.', 'Not available at the moment.'))); }, []);
    const ouvert = p?.preparation_bts;
    const spec = d?.epreuves.filter(e => e.groupe !== 'transversale') || [];
    const trans = d?.epreuves.filter(e => e.groupe === 'transversale') || [];
    const total = d ? d.epreuves.reduce((t, e) => t + e.sujets.length, 0) : 0;

    const Card = ({ e }) => {
        const faits = e.sujets.filter(s => s.meilleure_note != null);
        return (
            <Box onClick={() => navigate(`/parcours/preparation-bts/epreuve/${e.id}`)} style={{ padding: 14, cursor: 'pointer', opacity: e.ouverte ? 1 : .92, background: e.ouverte ? '#fff' : '#FAFBFC' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <span style={{ width: 44, height: 44, borderRadius: 12, background: e.ouverte ? '#F1ECFE' : '#EEF1F4', color: e.ouverte ? K.purple : K.muted, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 19, flexShrink: 0 }}><i className={`fas ${e.ouverte ? 'fa-file-signature' : 'fa-lock'}`} /></span>
                    <span style={{ flex: 1, minWidth: 0 }}>
                        <b style={{ display: 'block', fontSize: 14.5, color: K.navy }}>{cap(e.titre)}</b>
                        <small style={{ color: K.muted }}>{[dur(e.duree), tr(`${e.sujets.length} sujets corrigés`, `${e.sujets.length} corrected exercise sets`), e.cours_document_id && tr('cours complet', 'full course')].filter(Boolean).join(' • ')}</small>
                    </span>
                    <i className="fas fa-chevron-right" style={{ color: K.muted }} />
                </div>
                {!e.ouverte && <><div style={{ marginTop: 8 }}><Bar pct={e.pct} color={K.blue} /><small style={{ color: K.muted }}>{tr(`S'ouvre quand vous aurez lu ses UE : ${e.ues_lues} / ${e.ues.length} lues`, `Opens once you have read its course units: ${e.ues_lues} / ${e.ues.length} read`)}</small></div><UesRequises e={e} compact /></>}
                {faits.length > 0 && <div style={{ marginTop: 8 }}><Bar pct={100 * faits.length / e.sujets.length} color={K.purple} /><small style={{ color: K.muted }}>{tr(`${faits.length} / ${e.sujets.length} sujets traités • meilleure note`, `${faits.length} / ${e.sujets.length} done • best mark`)} {Math.max(...faits.map(s => s.meilleure_note))}/20</small></div>}
            </Box>
        );
    };

    return (
        <AppShell>
            <AppTitle title={tr(`Préparation ${p?.diplome || 'BTS'}`, `${p?.diplome || 'HND'} Preparation`)} sub={tr("Votre espace d'examen", 'Your exam space')} onBack={() => navigate('/parcours/semestres')} />
            {(p === undefined || (!d && !err)) && <Loading />}
            {err && <Box style={{ padding: 20, textAlign: 'center', color: K.muted }}>{err}</Box>}
            {d && <Tip icon="fa-circle-info" tone="blue">{tr("Chaque épreuve s'ouvre dès que vous avez lu les UE qui la composent. Le cours de l'épreuve reste accessible à tout moment.", 'Each paper opens as soon as you have read the course units it is based on. The course of the paper is always available.')}</Tip>}
            {d && (
                <>
                    {d.epreuves.some(e => e.ouverte) && (
                        <Box style={{ display: 'flex', alignItems: 'center', gap: 16, padding: 16, marginTop: 12, background: 'linear-gradient(135deg, #F1ECFE, #FFF6DD)', borderColor: '#E3D7FB' }}>
                            <Ring pct={total ? 100 * d.stats.sujets_faits / total : 0} size={76} stroke={8} color={K.purple}><b style={{ fontSize: 15 }}>{d.stats.sujets_faits}/{total}</b></Ring>
                            <span style={{ flex: 1 }}>
                                <b style={{ display: 'block', fontSize: 16, color: K.navy }}>{tr("Préparation de l'examen", 'Exam preparation')}</b>
                                <small style={{ color: K.muted }}>{tr(`${d.epreuves.filter(e => e.ouverte).length} / ${d.epreuves.length} épreuves ouvertes • ${total} sujets types corrigés`, `${d.epreuves.filter(e => e.ouverte).length} / ${d.epreuves.length} papers open • ${total} corrected exercise sets`)}{d.stats.moyenne != null ? tr(` • moyenne ${d.stats.moyenne}/20`, ` • average ${d.stats.moyenne}/20`) : ''}</small>
                            </span>
                        </Box>
                    )}
                    <b style={{ display: 'block', fontSize: 15, margin: '16px 2px 8px' }}>{tr('Épreuves de votre spécialité', 'Papers of your specialty')}</b>
                    <div className="student-grid">{spec.map(e => <Card key={e.id} e={e} />)}</div>
                    {trans.length > 0 && <>
                        <b style={{ display: 'block', fontSize: 15, margin: '16px 2px 8px' }}>{tr('Épreuves transversales', 'Transversal and common papers')}</b>
                        <div className="student-grid">{trans.map(e => <Card key={e.id} e={e} />)}</div>
                    </>}
                    <div className="student-grid" style={{ marginTop: 16 }}>
                        <Box onClick={() => navigate('/parcours/preparation-bts/etablissement')} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: 14, cursor: 'pointer', borderColor: '#F5D9A8', background: '#FFF8EC' }}>
                            <i className="fas fa-box-archive" style={{ fontSize: 24, color: '#B45309' }} />
                            <span style={{ flex: 1 }}><b style={{ display: 'block', color: K.navy }}>{tr("Épreuves de l'établissement", 'School exam papers')}</b><small style={{ color: K.muted }}>{tr('Sujets proposés et anciens sujets BTS, avec simulation et correction', 'Proposed papers and past papers, with timed simulation and marking')}</small></span>
                            <i className="fas fa-chevron-right" style={{ color: '#B45309' }} />
                        </Box>
                        <Box onClick={() => navigate('/parcours/preparation-bts/syntheses')} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: 14, cursor: 'pointer', borderColor: '#BFE5D0', background: K.greenSoft }}>
                            <i className="fas fa-layer-group" style={{ fontSize: 24, color: K.green }} />
                            <span style={{ flex: 1 }}><b style={{ display: 'block', color: K.navy }}>{tr('Synthèses des cours', 'Course summaries')}</b><small style={{ color: K.muted }}>{tr("L'essentiel de chaque chapitre, par semestre et par notion", 'The essentials of each chapter, by semester and by topic')}</small></span>
                            <i className="fas fa-chevron-right" style={{ color: K.green }} />
                        </Box>
                        <Box onClick={() => navigate('/parcours/evaluation?tab=notions')} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: 14, cursor: 'pointer' }}>
                            <i className="fas fa-brain" style={{ fontSize: 24, color: K.purple }} />
                            <span style={{ flex: 1 }}><b style={{ display: 'block', color: K.navy }}>{tr('Mes notions', 'My topics')}</b><small style={{ color: K.muted }}>{tr('Maîtrisées, à travailler, erreurs récurrentes', 'Mastered, to work on, recurring mistakes')}</small></span>
                            <i className="fas fa-chevron-right" style={{ color: K.muted }} />
                        </Box>
                    </div>
                    <div style={{ display: 'grid', gap: 10, marginTop: 12 }}>
                        <GhostButton onClick={() => navigate('/parcours/programme-revision?mode=bts')}><i className="fas fa-calendar-check" /> {tr('Programme de préparation (selon mes disponibilités)', 'Study plan (based on my availability)')}</GhostButton>
                        <GhostButton onClick={() => navigate('/parcours/evaluation')}><i className="fas fa-chart-line" /> {tr('Mes résultats et mon niveau de préparation', 'My results and readiness')}</GhostButton>
                    </div>
                    <p style={{ fontSize: 12, color: K.muted, textAlign: 'center', marginTop: 12 }}>{tr("Supports de cours et banque d'épreuves conformes au canevas BTS du CNOENC (janvier 2025).", 'Course books aligned with the official HND examination frameworks.')}</p>
                </>
            )}
        </AppShell>
    );
}

/* ---------------------------------- Une epreuve ---------------------------------- */
export function BtsEpreuve() {
    const { id } = useParams();
    const navigate = useNavigate();
    const [d, setD] = useState(null);
    const [tab, setTab] = useState('sujets');
    useEffect(() => { api.get(`/api/academic/bts/epreuves/${id}`).then(r => { setLang(r.data.epreuve?.langue); setD(r.data); }).catch(() => setD(false)); }, [id]);
    if (d === null) return <AppShell><AppTitle title={tr('Épreuve', 'Paper')} /><Loading /></AppShell>;
    if (!d) return <AppShell><AppTitle title={tr('Épreuve', 'Paper')} /><Box style={{ padding: 20, textAlign: 'center', color: K.muted }}>{tr('Épreuve introuvable.', 'Paper not found.')}</Box></AppShell>;
    const e = d.epreuve;
    return (
        <AppShell>
            <AppTitle title={cap(e.titre)} sub={[dur(e.duree), tr(`${d.sujets.length} sujets types`, `${d.sujets.length} exercise sets`)].filter(Boolean).join(' • ')} onBack={() => navigate('/parcours/preparation-bts')} />
            {e.cours_document_id && (
                <Box onClick={() => navigate(`/cours/${e.cours_document_id}/revision`)} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: 14, cursor: 'pointer', marginBottom: 12, background: '#EAF1FE', borderColor: '#D6E4FD' }}>
                    <i className="fas fa-book-open" style={{ fontSize: 24, color: K.blue }} />
                    <span style={{ flex: 1 }}><b style={{ display: 'block', color: K.navy }}>{tr("Cours de l'épreuve", 'Course of the paper')}</b><small style={{ color: K.muted }}>{tr('Chapitres complets, exemples résolus, fiche de synthèse, glossaire', 'Full chapters, worked examples, exercises and solutions')}</small></span>
                    <i className="fas fa-chevron-right" style={{ color: K.blue }} />
                </Box>
            )}
            {!e.ouverte && <Box style={{ padding: 14, marginBottom: 12, borderColor: '#F5C77E', background: '#FFFBF2' }}><b style={{ color: '#B45309' }}><i className="fas fa-lock" /> {tr('Sujets verrouillés', 'Exercises locked')}</b><UesRequises e={e} /></Box>}
            {e.ouverte && e.ues?.length > 0 && <Box style={{ padding: 14, marginBottom: 12 }}><b style={{ color: K.green }}><i className="fas fa-lock-open" /> {tr('Épreuve ouverte', 'Paper open')}</b><UesRequises e={e} /></Box>}
            <Pills items={[['sujets', tr('Sujets types', 'Exercises')], ['cadrage', tr("L'épreuve", 'The paper')], ...(e.matrice ? [['matrice', tr('Programme couvert', 'Programme covered')]] : []), ...(e.conseils ? [['conseils', tr('Conseils', 'Advice')]] : [])]} value={tab} onChange={setTab} />
            <div style={{ height: 12 }} />
            {tab === 'sujets' && (
                <div style={{ display: 'grid', gap: 8 }}>
                    {d.sujets.map(s => (
                        <Box key={s.id} onClick={() => e.ouverte && navigate(`/parcours/preparation-bts/sujet/${s.id}`)} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 14px', cursor: e.ouverte ? 'pointer' : 'default', opacity: e.ouverte ? 1 : .6 }}>
                            <span style={{ width: 36, height: 36, borderRadius: '50%', background: K.navySoft, color: K.navy, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, flexShrink: 0 }}>{s.numero}</span>
                            <span style={{ flex: 1, minWidth: 0 }}>
                                <b style={{ display: 'block', fontSize: 14, color: K.navy }}>{s.titre}</b>
                                <small style={{ color: K.muted }}>{isEn() ? (!/^Exerci[cs]es/.test(s.titre) ? 'Full exam paper with marking guide' : 'Application exercises with detailed solutions') : s.numero === 1 ? 'Conseillé en travail dirigé, avec le corrigé' : s.numero === 2 ? 'Conseillé en devoir surveillé' : 'Conseillé en examen blanc chronométré'}{s.tentatives ? tr(` • ${s.tentatives} tentative${s.tentatives > 1 ? 's' : ''}`, ` • ${s.tentatives} attempt${s.tentatives > 1 ? 's' : ''}`) : ''}</small>
                            </span>
                            {s.meilleure_note != null && <b style={{ color: noteColor(s.meilleure_note) }}>{s.meilleure_note}/20</b>}
                            <i className="fas fa-chevron-right" style={{ color: K.muted }} />
                        </Box>
                    ))}
                </div>
            )}
            {tab === 'cadrage' && <Box style={{ padding: 16 }}><Markdown text={e.cadrage || tr('Cadrage non disponible.', 'Not available.')} /></Box>}
            {tab === 'matrice' && <Box style={{ padding: 16 }}><Tip icon="fa-circle-info" tone="blue">{tr('Quel sujet traite quelle notion du programme.', 'Which exercise covers which part of the programme.')}</Tip><div style={{ height: 10 }} /><Markdown text={e.matrice} /></Box>}
            {tab === 'conseils' && <Box style={{ padding: 16 }}><Markdown text={e.conseils} /></Box>}
        </AppShell>
    );
}

/* ---------------------------------- Un sujet ---------------------------------- */
export function BtsSujet() {
    const { id } = useParams();
    const navigate = useNavigate();
    const [d, setD] = useState(null);
    const [t, setT] = useState(null); // tentative en cours
    const [copie, setCopie] = useState('');
    const [sending, setSending] = useState(false);
    const [corrige, setCorrige] = useState(null);
    const [ask, setAsk] = useState(false);
    const [why, setWhy] = useState(null); // « Comprendre cette question »
    const copieRef = useRef(null);
    const [now, setNow] = useState(Date.now());
    const key = `bts-copie-${id}`;
    const [lock, setLock] = useState(null);
    useEffect(() => { api.get(`/api/academic/bts/sujets/${id}`).then(r => { setLang(r.data.sujet?.langue); setD(r.data); }).catch(e => { if (e.response?.status === 403) setLock(e.response.data); setD(false); }); setCopie(localStorage.getItem(key) || ''); }, [id]);
    useEffect(() => { if (copie) localStorage.setItem(key, copie); }, [copie]);
    useEffect(() => { if (t?.mode !== 'examen' || t?.note != null) return; const i = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(i); }, [t]);

    if (d === null) return <AppShell><AppTitle title={tr('Sujet', 'Exercise')} /><Loading /></AppShell>;
    if (!d && lock) return (
        <AppShell><AppTitle title={tr('Sujet verrouillé', 'Exercise locked')} onBack={() => navigate(`/parcours/preparation-bts/epreuve/${lock.epreuve_id}`)} />
            <Box style={{ padding: 16 }}><b style={{ color: '#B45309' }}><i className="fas fa-lock" /> {lock.message}</b><UesRequises e={lock.verrou} /></Box>
        </AppShell>
    );
    if (!d) return <AppShell><AppTitle title={tr('Sujet', 'Exercise')} /><Box style={{ padding: 20, textAlign: 'center', color: K.muted }}>{tr('Sujet introuvable.', 'Exercise not found.')}</Box></AppShell>;
    const s = d.sujet;
    const start = (mode) => api.post(`/api/academic/bts/sujets/${s.id}/commencer`, { mode }).then(r => { setT(r.data.tentative); window.scrollTo(0, 0); }).catch(() => toast.error(tr('Impossible de commencer.', 'Could not start.')));
    const rendre = async () => {
        if (copie.trim().length < 5) { toast.error(tr('Rédigez votre copie avant de la rendre.', 'Write your answers before submitting.')); return; }
        setSending(true);
        try {
            const r = await api.post(`/api/academic/bts/tentatives/${t.id}/rendre`, { copie });
            setT(r.data.tentative); localStorage.removeItem(key); window.scrollTo(0, 0);
        } catch (e) { toast.error(e.response?.data?.message || tr('La correction a échoué, réessayez.', 'Marking failed, please try again.')); }
        finally { setSending(false); }
    };
    const showCorrige = () => api.get(`/api/academic/bts/sujets/${s.id}/corrige`).then(r => setCorrige(r.data.corrige || tr('Pas de corrigé.', 'No solution.'))).catch(() => toast.error(tr('Corrigé indisponible.', 'Solution not available.')));
    const reste = t?.mode === 'examen' && t?.note == null ? Math.max(0, Math.round((new Date(String(t.started_at).replace(' ', 'T')).getTime() + t.duree_minutes * 60000 - now) / 1000)) : null;
    const hms = (x) => `${Math.floor(x / 3600)}:${String(Math.floor(x / 60) % 60).padStart(2, '0')}:${String(x % 60).padStart(2, '0')}`;

    return (
        <AppShell>
            <AppTitle title={tr(`Sujet ${s.numero}`, `Exercise set ${s.numero}`)} sub={`${cap(s.epreuve)}${s.duree ? ` • ${dur(s.duree)}` : ''}`} onBack={() => navigate(`/parcours/preparation-bts/epreuve/${s.epreuve_id}`)} />
            {reste != null && (
                <div style={{ position: 'sticky', top: 8, zIndex: 5, display: 'flex', alignItems: 'center', gap: 10, padding: '10px 14px', borderRadius: 12, background: reste < 600 ? '#FDECEC' : K.navy, color: reste < 600 ? '#DC2626' : '#fff', fontWeight: 800, marginBottom: 10 }}>
                    <i className="fas fa-stopwatch" /> {tr('Examen blanc :', 'Mock exam:')} {hms(reste)} {tr('restant', 'left')}{reste === 0 && tr(' — temps écoulé, rendez votre copie', ' — time is up, submit your answers')}
                </div>
            )}
            {t?.note != null && (
                <Box style={{ padding: 16, marginBottom: 12, borderColor: noteColor(t.note) }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                        <Ring pct={t.note * 5} size={86} stroke={9} color={noteColor(Number(t.note))}><b style={{ fontSize: 18 }}>{Number(t.note)}/20</b></Ring>
                        <span><b style={{ display: 'block', fontSize: 16 }}>{tr('Copie corrigée', 'Marked')}</b><small style={{ color: K.muted }}>{tr("Correction par l'IA à partir du corrigé officiel et de son barème.", 'Marked by AI using the official solution and marking guide.')}</small></span>
                    </div>
                    <div style={{ marginTop: 12 }}><Markdown text={t.feedback || ''} /></div>
                </Box>
            )}
            <Box style={{ padding: 16 }}>
                <b style={{ display: 'block', fontSize: 16, color: K.navy, marginBottom: 8 }}>{s.titre}</b>
                <Enonce md={s.enonce} onWhy={(q) => setWhy({ q, loading: true })} />
            </Box>
            {why && <Comprendre sujetId={s.id} question={why.q} onClose={() => setWhy(null)} />}
            {!t && (
                <div style={{ display: 'grid', gap: 10, marginTop: 14 }}>
                    <GreenButton onClick={() => start('entrainement')}><i className="fas fa-pen" /> {tr("S'entraîner (sans chrono)", 'Practise (untimed)')}</GreenButton>
                    <GhostButton onClick={() => start('examen')}><i className="fas fa-stopwatch" /> {tr('Examen blanc chronométré', 'Timed mock exam')}{s.duree ? ` (${dur(s.duree)})` : ''}</GhostButton>
                    {s.cours_document_id && <Link to={`/cours/${s.cours_document_id}/revision`} style={{ textAlign: 'center', color: K.blue, fontWeight: 700, fontSize: 14 }}><i className="fas fa-book-open" /> {tr("Revoir le cours de l'épreuve", 'Review the course of the paper')}</Link>}
                </div>
            )}
            {t && t.note == null && (
                <Box style={{ padding: 14, marginTop: 12 }}>
                    <b style={{ fontSize: 14 }}>{tr('Ma copie', 'My answers')}</b>
                    <small style={{ display: 'block', color: K.muted, marginBottom: 6 }}>{tr('Indiquez le numéro des parties et questions (ex. « Partie I – 2) »). Votre copie est enregistrée sur cet appareil au fur et à mesure.', 'Number your answers (e.g. "Exercise 1 – 2)"). Your work is saved on this device as you type.')}</small>
                    <textarea ref={copieRef} value={copie} onChange={e => setCopie(e.target.value)} rows={14} placeholder={tr('Partie I\n1) …', 'Exercise 1\n1) …')}
                        style={{ width: '100%', boxSizing: 'border-box', borderRadius: 12, border: `1px solid ${K.line}`, padding: 12, fontSize: 14, fontFamily: 'inherit', resize: 'vertical' }} />
                    {needsMath(s.enonce) && <div style={{ marginTop: 8 }}><MathEditor context={s.enonce} onInsert={(latex) => insertAtCursor(copieRef.current, copie, setCopie, latex)} /></div>}
                    {/\$/.test(copie) && <div style={{ marginTop: 8, padding: 10, borderRadius: 10, background: '#F7F9FB', border: `1px dashed ${K.line}` }}><small style={{ color: K.muted, fontWeight: 700 }}>{tr('Aperçu de ma copie', 'Preview')}</small><Markdown text={copie} /></div>}
                    <GreenButton style={{ marginTop: 10 }} disabled={sending} onClick={rendre}>{sending ? tr('Correction en cours…', 'Marking…') : tr('Rendre ma copie', 'Submit my answers')} <i className="fas fa-check" /></GreenButton>
                </Box>
            )}
            {s.a_corrige && (
                <div style={{ marginTop: 12 }}>
                    {!corrige && ask && t?.note == null && <Tip icon="fa-circle-info" tone="yellow">{tr("Conseil : essayez d'abord de traiter le sujet.", 'Tip: try the exercises first.')} <button onClick={showCorrige} style={{ border: 0, background: 'none', color: K.green, fontWeight: 800, cursor: 'pointer', padding: 0 }}>{tr('Voir quand même le corrigé', 'Show the solution anyway')}</button></Tip>}
                    {!corrige && !(ask && t?.note == null)
                        ? <GhostButton onClick={() => (t?.note != null ? showCorrige() : setAsk(true))}><i className="fas fa-key" /> {tr('Voir le corrigé officiel et le barème', 'Show the solution and marking guide')}</GhostButton>
                        : corrige && <Box style={{ padding: 16, borderColor: '#D6E4FD' }}><b style={{ display: 'block', color: K.blue, marginBottom: 6 }}>{tr('Corrigé officiel et barème', 'Solution and marking guide')}</b><Markdown text={corrige} /></Box>}
                </div>
            )}
            {t?.note != null && <div style={{ marginTop: 12 }}><GhostButton onClick={() => { setT(null); setCopie(''); window.scrollTo(0, 0); }}><i className="fas fa-rotate" /> {tr('Refaire ce sujet', 'Try again')}</GhostButton></div>}
        </AppShell>
    );
}


/* ---------------------------------- Comprendre cette question ---------------------------------- */
const VERBE = /^(\s*(\d+[.)°]|[a-z]\)|[ivx]+[.)]|-|•)\s*)?(\*\*)?\s*(Définir|Défini|Calculer|Donner|Écrire|Ecrire|Expliquer|Citer|Énoncer|Enoncer|Déterminer|Determiner|Montrer|Démontrer|Proposer|Établir|Etablir|Représenter|Justifier|Rédiger|Traduire|Construire|Élaborer|Identifier|Compléter|Completer|Présenter|Décrire|Distinguer|Comparer|Analyser|Indiquer|Préciser|Dresser|Tracer|Résoudre|Vérifier|Interpréter|Elaborer|Concevoir|Modéliser|Implémenter|Énumérer|Quel|Quelle|Quels|Quelles|Comment|Pourquoi|En déduire|Déduire|Convertir|Classer|Schématiser|Choisir|Réaliser|Évaluer|Estimer|Define|Calculate|Compute|Explain|State|Describe|List|Give|Determine|Show|Prove|Compare|Outline|Discuss|Identify|Write|Draw|Design|Find|Solve|Name|Mention|Distinguish|Analyse|Analyze|Evaluate|Suggest|Propose|Justify|Convert|Classify|Implement|What|Which|Why|How)/i;
// Un intitule en gras seul (« **A – Connaissances de cours (6 points)** ») est un titre, pas une question.
const isQuestion = (b) => !/^\s*\*\*[^*]+\*\*\s*$/.test(b) && (/\(\s*\d+([,.]\d+)?\s*(pt|pts|point)/i.test(b) || (VERBE.test(b) && b.length > 25) || /\?\s*(\(|$)/.test(b.trim()));

/** Decoupe l'enonce en blocs (titres, paragraphes, elements de liste, tableaux) ; les questions ont un bouton. */
function Enonce({ md, onWhy }) {
    const blocks = useMemo(() => {
        const out = [];
        let buf = [];
        const flush = () => { if (buf.length) out.push({ text: buf.join('\n') }); buf = []; };
        for (const line of md.split('\n')) {
            if (/^\s*$/.test(line)) { flush(); continue; }
            if (/^#{1,6} /.test(line) || /^\s*([-*•]|\d+[.)])\s+/.test(line)) { flush(); buf.push(line); continue; }
            if (/^\|/.test(line) && buf.length && !/^\|/.test(buf[buf.length - 1])) flush();
            buf.push(line);
        }
        flush();
        // les blocs qui ne sont pas des questions sont regroupes (un seul rendu Markdown)
        const res = [];
        for (const b of out) {
            const q = !/^#{1,6} /.test(b.text) && !/^\|/.test(b.text) && isQuestion(b.text);
            const last = res[res.length - 1];
            if (!q && last && !last.q) last.text += '\n\n' + b.text; else res.push({ text: b.text, q });
        }
        return res;
    }, [md]);
    return blocks.map((b, i) => b.q ? (
        <div key={i} style={{ display: 'flex', gap: 8, alignItems: 'flex-start', margin: '2px 0' }}>
            <div style={{ flex: 1, minWidth: 0 }}><Markdown text={b.text} /></div>
            <button type="button" onClick={() => onWhy(b.text)} title={tr('Comprendre cette question', 'Understand this question')} style={{ flexShrink: 0, marginTop: 2, height: 30, padding: '0 10px', borderRadius: 999, border: `1px solid ${K.greenLine}`, background: K.greenSoft, color: K.green, fontWeight: 700, fontSize: 12, cursor: 'pointer', whiteSpace: 'nowrap' }}>
                <i className="fas fa-lightbulb" /> {tr('Comprendre', 'Understand')}
            </button>
        </div>
    ) : <Markdown key={i} text={b.text} />);
}

/** Panneau : la notion, la section precise de la synthese, puis retour a la question. */
function Comprendre({ sujetId, question, onClose }) {
    const [d, setD] = useState(null);
    const [err, setErr] = useState('');
    const [full, setFull] = useState(false);
    useEffect(() => {
        api.post('/api/academic/bts/comprendre', { sujet_id: sujetId, question: question.slice(0, 2900) })
            .then(r => setD(r.data)).catch(e => setErr(e.response?.data?.message || tr('Impossible pour le moment.', 'Not available at the moment.')));
    }, [sujetId, question]);
    useEffect(() => { const k = (e) => e.key === 'Escape' && onClose(); window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k); }, []);
    const syn = d?.synthese;
    return (
        <div onClick={onClose} style={{ position: 'fixed', inset: 0, zIndex: 90, background: 'rgba(10,30,25,.45)', display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }}>
            <div onClick={e => e.stopPropagation()} style={{ width: '100%', maxWidth: 760, maxHeight: '86vh', overflowY: 'auto', background: '#fff', borderRadius: '22px 22px 0 0', padding: '16px 16px calc(16px + env(safe-area-inset-bottom))', boxShadow: '0 -10px 30px rgba(0,0,0,.15)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
                    <i className="fas fa-lightbulb" style={{ fontSize: 22, color: K.gold }} />
                    <b style={{ flex: 1, fontSize: 16, color: K.navy }}>{tr('Comprendre cette question', 'Understand this question')}</b>
                    <button onClick={onClose} aria-label={tr('Fermer', 'Close')} style={{ border: 0, background: 'none', fontSize: 20, color: K.muted, cursor: 'pointer' }}><i className="fas fa-xmark" /></button>
                </div>
                {!d && !err && <Loading text={tr('Recherche de la notion dans vos cours…', 'Finding the topic in your courses…')} />}
                {err && <div style={{ color: K.muted, padding: 12 }}>{err}</div>}
                {d && (
                    <>
                        <div style={{ padding: 12, borderRadius: 12, background: '#FFF6DD', marginBottom: 10 }}>
                            <small style={{ color: '#9A6B00', fontWeight: 700 }}>{tr('Notion à maîtriser', 'Key topic')}</small>
                            <b style={{ display: 'block', fontSize: 16, color: K.navy }}>{d.notion}</b>
                            {d.explication && <p style={{ margin: '6px 0 0', fontSize: 13.5 }}>{d.explication}</p>}
                        </div>
                        <small style={{ display: 'block', color: K.muted, marginBottom: 8 }}>
                            <i className="fas fa-book" /> {d.cours.semestre ? `${tr('Semestre', 'Semester')} ${d.cours.semestre} • ` : ''}{d.cours.matiere} • {d.cours.chapter_title.replace(/^[^\p{L}\p{N}]+/u, '')}
                        </small>
                        {syn && (d.section && !full ? <Box style={{ padding: 14 }}><Markdown text={d.section} /></Box> : <Box style={{ padding: 14 }}><Markdown text={syn.markdown} /></Box>)}
                        {!syn && <div style={{ color: K.muted, fontSize: 13.5 }}>{tr("La synthèse de ce chapitre n'a pas pu être préparée ; ouvrez le chapitre du cours.", 'The summary of this chapter could not be prepared; open the course chapter.')}</div>}
                        <div style={{ display: 'grid', gap: 8, marginTop: 12 }}>
                            <GreenButton onClick={onClose}><i className="fas fa-arrow-left" /> {tr('Retour à ma question', 'Back to my question')}</GreenButton>
                            {syn && d.section && !full && <GhostButton onClick={() => setFull(true)}><i className="fas fa-layer-group" /> {tr('Lire toute la synthèse du chapitre', 'Read the whole chapter summary')}</GhostButton>}
                            <GhostButton onClick={() => window.open(`/cours/${d.cours.document_id}/revision?${d.cours.ue_id ? `ue=${d.cours.ue_id}&` : ''}t=${encodeURIComponent(d.cours.chapter_title)}`, '_blank', 'noopener')}><i className="fas fa-book-open" /> {tr('Ouvrir le chapitre du cours (nouvel onglet)', 'Open the course chapter (new tab)')}</GhostButton>
                        </div>
                    </>
                )}
            </div>
        </div>
    );
}

/* ---------------------------------- Syntheses ---------------------------------- */
export function BtsSyntheses() {
    const navigate = useNavigate();
    const [d, setD] = useState(null);
    const [q, setQ] = useState('');
    useEffect(() => { api.get('/api/academic/bts/syntheses').then(r => setD(r.data.cours)).catch(() => setD([])); }, []);
    const groups = useMemo(() => {
        const m = new Map();
        (d || []).forEach(c => { const k = c.semestre ? `Semestre ${c.semestre}` : 'Épreuves BTS'; if (!m.has(k)) m.set(k, []); m.get(k).push(c); });
        return [...m.entries()].sort((a, b) => (a[0].startsWith('É') ? 1 : 0) - (b[0].startsWith('É') ? 1 : 0) || a[0].localeCompare(b[0], 'fr', { numeric: true }));
    }, [d]);
    const match = (c, t) => !q || `${c.matiere} ${t}`.toLowerCase().includes(q.toLowerCase());
    return (
        <AppShell>
            <AppTitle title={tr('Synthèses des cours', 'Course summaries')} sub={tr("L'essentiel de chaque chapitre, par notion", 'The essentials of each chapter, by topic')} onBack={() => navigate('/parcours/preparation-bts')} />
            <input value={q} onChange={e => setQ(e.target.value)} placeholder={tr('Rechercher une matière ou un chapitre…', 'Search for a subject or a chapter…')} style={{ width: '100%', boxSizing: 'border-box', height: 44, borderRadius: 12, border: `1px solid ${K.line}`, padding: '0 14px', fontSize: 14, marginBottom: 12 }} />
            {!d && <Loading />}
            {groups.map(([g, list]) => (
                <div key={g} style={{ marginBottom: 14 }}>
                    <b style={{ display: 'block', fontSize: 15, margin: '6px 2px 8px' }}>{g.startsWith('Semestre ') ? tr(g, g.replace('Semestre', 'Semester')) : tr(g, 'HND papers')}</b>
                    {list.map(c => {
                        const chs = c.chapitres.filter(x => match(c, x.title));
                        if (!chs.length) return null;
                        return (
                            <Box key={c.document_id} style={{ padding: 6, marginBottom: 8 }}>
                                <b style={{ display: 'block', fontSize: 14, color: K.navy, padding: '8px 10px 4px' }}>{c.matiere}</b>
                                {chs.map(x => (
                                    <div key={x.title} onClick={() => navigate(`/parcours/preparation-bts/synthese?doc=${c.document_id}&ch=${encodeURIComponent(x.title)}`)} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '9px 10px', cursor: 'pointer', borderTop: `1px solid ${K.line}` }}>
                                        <i className={`fas ${x.synthese_id ? 'fa-file-lines' : 'fa-wand-magic-sparkles'}`} style={{ color: x.synthese_id ? K.green : K.muted, width: 18 }} />
                                        <span style={{ flex: 1, fontSize: 13.5 }}>{x.title.replace(/^[^\p{L}\p{N}]+/u, '')}</span>
                                        <i className="fas fa-chevron-right" style={{ color: K.muted, fontSize: 12 }} />
                                    </div>
                                ))}
                            </Box>
                        );
                    })}
                </div>
            ))}
            {d && !d.length && <Box style={{ padding: 20, textAlign: 'center', color: K.muted }}>{tr('Aucun cours disponible pour le moment.', 'No course available at the moment.')}</Box>}
        </AppShell>
    );
}

export function BtsSynthese() {
    const [params] = useSearchParams();
    const navigate = useNavigate();
    const doc = Number(params.get('doc')), ch = params.get('ch') || '', n = params.get('n');
    const [d, setD] = useState(null);
    const [err, setErr] = useState('');
    useEffect(() => {
        api.post('/api/academic/bts/syntheses', { document_id: doc, chapter_title: ch }).then(r => setD(r.data.synthese)).catch(e => setErr(e.response?.data?.message || tr('Synthèse indisponible.', 'Summary not available.')));
    }, [doc, ch]);
    const sections = useMemo(() => (d ? d.markdown.split(/^(?=### )/m).filter(x => x.trim().startsWith('###')) : []), [d]);
    useEffect(() => { if (d && n) setTimeout(() => document.getElementById(`notion-${n}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 150); }, [d, n]);
    return (
        <AppShell>
            <AppTitle title={tr('Synthèse', 'Summary')} sub={ch.replace(/^[^\p{L}\p{N}]+/u, '')} onBack={() => navigate('/parcours/preparation-bts/syntheses')} />
            {!d && !err && <Loading text={tr('Préparation de la synthèse (la première fois, quelques secondes)…', 'Preparing the summary (a few seconds the first time)…')} />}
            {err && <Box style={{ padding: 20, textAlign: 'center', color: K.muted }}>{err}</Box>}
            {d && (
                <>
                    <small style={{ display: 'block', color: K.muted, marginBottom: 8 }}>{d.semestre ? `${tr('Semestre', 'Semester')} ${d.semestre} • ` : ''}{d.matiere}</small>
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 12 }}>
                        {d.notions.map(x => <button key={x.slug} onClick={() => document.getElementById(`notion-${x.slug}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })} style={{ padding: '6px 12px', borderRadius: 999, border: `1px solid ${K.line}`, background: '#fff', fontSize: 12.5, fontWeight: 600, cursor: 'pointer' }}>{x.titre}</button>)}
                    </div>
                    {sections.map((sec, i) => (
                        <Box key={i} id={`notion-${d.notions[i]?.slug || i}`} style={{ padding: 16, marginBottom: 10, scrollMarginTop: 80, borderColor: d.notions[i]?.slug === n ? K.green : K.line }}>
                            <Markdown text={sec} />
                        </Box>
                    ))}
                    <GhostButton onClick={() => navigate(`/cours/${d.document_id}/revision?t=${encodeURIComponent(d.chapter_title)}`)}><i className="fas fa-book-open" /> {tr('Voir le chapitre complet dans le cours', 'View the full chapter in the course')}</GhostButton>
                </>
            )}
        </AppShell>
    );
}


/* ------------------- Epreuves de l'etablissement (anciens sujets et sujets proposes, 07/12/2026) ------------------- */
export function BtsEtablissement() {
    const navigate = useNavigate();
    const [d, setD] = useState(null);
    const [tab, setTab] = useState('type');
    const [q, setQ] = useState('');
    useEffect(() => { api.get('/api/academic/bts/etablissement').then(r => setD(r.data.sujets)).catch(() => setD([])); }, []);
    const list = (d || []).filter(x => x.type === tab && (!q || `${x.title} ${x.matiere}`.toLowerCase().includes(q.toLowerCase())));
    const groups = useMemo(() => { const m = new Map(); list.forEach(x => { if (!m.has(x.matiere)) m.set(x.matiere, []); m.get(x.matiere).push(x); }); return [...m.entries()]; }, [list]);
    return (
        <AppShell>
            <AppTitle title={tr("Épreuves de l'établissement", 'School exam papers')} sub={tr("Simulation chronométrée et correction par l'IA", 'Timed simulation and AI marking')} onBack={() => navigate('/parcours/preparation-bts')} />
            <Pills items={[['type', tr(`Sujets proposés (${(d || []).filter(x => x.type === 'type').length})`, `Proposed papers (${(d || []).filter(x => x.type === 'type').length})`)], ['ancien', tr(`Anciens sujets BTS (${(d || []).filter(x => x.type === 'ancien').length})`, `Past papers (${(d || []).filter(x => x.type === 'ancien').length})`)]]} value={tab} onChange={setTab} />
            <input value={q} onChange={e => setQ(e.target.value)} placeholder={tr('Rechercher une matière ou un sujet…', 'Search for a subject or a paper…')} style={{ width: '100%', boxSizing: 'border-box', height: 44, borderRadius: 12, border: `1px solid ${K.line}`, padding: '0 14px', fontSize: 14, margin: '12px 0' }} />
            {!d && <Loading />}
            {d && !list.length && <Box style={{ padding: 20, textAlign: 'center', color: K.muted }}>{tr('Aucun sujet dans cette rubrique pour votre spécialité.', 'No paper in this section for your specialty.')}</Box>}
            {groups.map(([m, l]) => (
                <div key={m} style={{ marginBottom: 12 }}>
                    <b style={{ display: 'block', fontSize: 14.5, margin: '4px 2px 8px' }}>{m}</b>
                    <div style={{ display: 'grid', gap: 8 }}>
                        {l.map(x => (
                            <Box key={x.id} onClick={() => navigate(`/parcours/preparation-bts/etablissement/${x.id}`)} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '12px 14px', cursor: 'pointer' }}>
                                <i className="fas fa-file-pdf" style={{ color: '#DC2626', fontSize: 18 }} />
                                <span style={{ flex: 1, minWidth: 0 }}><b style={{ display: 'block', fontSize: 13.5, color: K.navy }}>{x.title}</b><small style={{ color: K.muted }}>{[x.annee, x.corrige ? tr('avec corrigé', 'with solution') : tr('sans corrigé', 'without solution')].filter(Boolean).join(' • ')}</small></span>
                                {x.meilleure_note != null && <b style={{ color: noteColor(x.meilleure_note) }}>{x.meilleure_note}/20</b>}
                                <i className="fas fa-chevron-right" style={{ color: K.muted }} />
                            </Box>
                        ))}
                    </div>
                </div>
            ))}
        </AppShell>
    );
}

export function BtsExamen() {
    const { id } = useParams();
    const navigate = useNavigate();
    const [d, setD] = useState(null);
    const [sim, setSim] = useState(null);
    const [res, setRes] = useState(null);
    const [copie, setCopie] = useState('');
    const [sending, setSending] = useState(false);
    const [corr, setCorr] = useState(null);
    const [now, setNow] = useState(Date.now());
    const ref = useRef(null);
    const key = `bts-exam-copie-${id}`;
    useEffect(() => { api.get(`/api/academic/bts/etablissement/${id}`).then(r => setD(r.data)).catch(() => setD(false)); setCopie(localStorage.getItem(key) || ''); }, [id]);
    useEffect(() => { if (copie) localStorage.setItem(key, copie); }, [copie]);
    useEffect(() => { if (!sim?.duration_minutes || res) return; const i = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(i); }, [sim, res]);
    if (d === null) return <AppShell><AppTitle title={tr('Sujet', 'Paper')} /><Loading text={tr('Préparation des pages du sujet…', 'Preparing the pages of the paper…')} /></AppShell>;
    if (!d) return <AppShell><AppTitle title={tr('Sujet', 'Paper')} /><Box style={{ padding: 20, textAlign: 'center', color: K.muted }}>{tr('Sujet introuvable.', 'Paper not found.')}</Box></AppShell>;
    const s = d.sujet;
    const start = (mode) => api.post(`/api/academic/bts/etablissement/${s.id}/commencer`, { mode }).then(r => { setSim(r.data.simulation); setRes(null); }).catch(() => toast.error(tr('Impossible de commencer.', 'Could not start.')));
    const rendre = async () => {
        if (copie.trim().length < 5) { toast.error(tr('Rédigez votre copie avant de la rendre.', 'Write your answers before submitting.')); return; }
        setSending(true);
        try { const r = await api.post(`/api/academic/bts/simulations/${sim.id}/rendre`, { copie }); setRes(r.data); localStorage.removeItem(key); window.scrollTo(0, 0); }
        catch (e) { toast.error(e.response?.data?.message || tr('La correction a échoué, réessayez.', 'Marking failed, please try again.')); }
        finally { setSending(false); }
    };
    const reste = sim?.duration_minutes && !res ? Math.max(0, Math.round((new Date(String(sim.started_at).replace(' ', 'T')).getTime() + sim.duration_minutes * 60000 - now) / 1000)) : null;
    const hms = (x) => `${Math.floor(x / 3600)}:${String(Math.floor(x / 60) % 60).padStart(2, '0')}:${String(x % 60).padStart(2, '0')}`;
    const Pages = ({ list }) => list.map((src, i) => <img key={src} src={src} alt={`${tr('Page', 'Page')} ${i + 1}`} loading="lazy" style={{ display: 'block', width: '100%', borderRadius: 8, border: `1px solid ${K.line}`, marginBottom: 8, background: '#fff' }} />);
    return (
        <AppShell>
            <AppTitle title={s.type === 'ancien' ? tr('Ancien sujet BTS', 'Past paper') : tr('Sujet proposé', 'Proposed paper')} sub={s.title} onBack={() => navigate('/parcours/preparation-bts/etablissement')} />
            {reste != null && <div style={{ position: 'sticky', top: 8, zIndex: 5, padding: '10px 14px', borderRadius: 12, background: reste < 600 ? '#FDECEC' : K.navy, color: reste < 600 ? '#DC2626' : '#fff', fontWeight: 800, marginBottom: 10 }}><i className="fas fa-stopwatch" /> {tr('Simulation :', 'Simulation:')} {hms(reste)} {tr('restant', 'left')}{reste === 0 && tr(' — temps écoulé, rendez votre copie', ' — time is up, submit your answers')}</div>}
            {res && (
                <Box style={{ padding: 16, marginBottom: 12, borderColor: noteColor(res.note) }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                        <Ring pct={res.note * 5} size={86} stroke={9} color={noteColor(res.note)}><b style={{ fontSize: 18 }}>{res.note}/20</b></Ring>
                        <span><b style={{ display: 'block', fontSize: 16 }}>{tr('Copie corrigée', 'Marked')}</b><small style={{ color: K.muted }}>{tr("Correction par l'IA ", 'Marked by AI ')}{s.a_corrige ? tr("à partir du corrigé de l'établissement", 'using the school solution') : tr('au regard du sujet (pas de corrigé)', 'based on the paper (no solution available)')}.</small></span>
                    </div>
                    <div style={{ marginTop: 12 }}><Markdown text={res.simulation?.ai_feedback || ''} /></div>
                </Box>
            )}
            {!s.pages.length ? <Box style={{ padding: 20, textAlign: 'center', color: K.muted }}>{tr("Les pages de ce sujet n'ont pas pu être affichées.", 'The pages of this paper could not be displayed.')}</Box> : <Pages list={s.pages} />}
            {!sim && (
                <div style={{ display: 'grid', gap: 10, marginTop: 8 }}>
                    <GreenButton onClick={() => start('entrainement')}><i className="fas fa-pen" /> {tr("S'entraîner (sans chrono)", 'Practise (untimed)')}</GreenButton>
                    <GhostButton onClick={() => start('examen')}><i className="fas fa-stopwatch" /> {tr('Simulation chronométrée (3 h)', 'Timed simulation (3 h)')}</GhostButton>
                </div>
            )}
            {sim && !res && (
                <Box style={{ padding: 14, marginTop: 12 }}>
                    <b style={{ fontSize: 14 }}>{tr('Ma copie', 'My answers')}</b>
                    <small style={{ display: 'block', color: K.muted, marginBottom: 6 }}>{tr('Indiquez le numéro des questions. Votre copie est gardée sur cet appareil au fur et à mesure.', 'Number your answers. Your work is kept on this device as you type.')}</small>
                    <textarea ref={ref} value={copie} onChange={e => setCopie(e.target.value)} rows={12} placeholder={tr('Exercice 1\n1) …', 'Exercise 1\n1) …')} style={{ width: '100%', boxSizing: 'border-box', borderRadius: 12, border: `1px solid ${K.line}`, padding: 12, fontSize: 14, fontFamily: 'inherit', resize: 'vertical' }} />
                    <div style={{ marginTop: 8 }}><MathEditor context={`${s.title} ${s.matiere || ''} calcul formule`} onInsert={(latex) => insertAtCursor(ref.current, copie, setCopie, latex)} /></div>
                    {/\$/.test(copie) && <div style={{ marginTop: 8, padding: 10, borderRadius: 10, background: '#F7F9FB', border: `1px dashed ${K.line}` }}><small style={{ color: K.muted, fontWeight: 700 }}>{tr('Aperçu', 'Preview')}</small><Markdown text={copie} /></div>}
                    <GreenButton style={{ marginTop: 10 }} disabled={sending} onClick={rendre}>{sending ? tr('Correction en cours…', 'Marking…') : tr('Rendre ma copie', 'Submit my answers')} <i className="fas fa-check" /></GreenButton>
                </Box>
            )}
            {s.a_corrige && (
                <div style={{ marginTop: 12 }}>
                    {!corr ? <GhostButton onClick={() => api.get(`/api/academic/bts/etablissement/${s.id}/corrige`).then(r => setCorr(r.data.pages)).catch(() => toast.error(tr('Corrigé indisponible.', 'Solution not available.')))}><i className="fas fa-key" /> {tr('Voir le corrigé', 'Show the solution')}</GhostButton>
                        : <><b style={{ display: 'block', color: K.blue, margin: '6px 2px' }}>{tr('Corrigé', 'Solution')}</b><Pages list={corr} /></>}
                </div>
            )}
            {res && <div style={{ marginTop: 12 }}><GhostButton onClick={() => { setSim(null); setRes(null); setCopie(''); window.scrollTo(0, 0); }}><i className="fas fa-rotate" /> {tr('Refaire ce sujet', 'Try again')}</GhostButton></div>}
        </AppShell>
    );
}
