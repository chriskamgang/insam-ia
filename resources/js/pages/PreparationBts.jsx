// Espace de preparation BTS (cahier des charges du 04/12/2026, etape 2) : epreuves du canevas CNOENC de la
// specialite, avec cours, cadrage, matrice de couverture et 3 sujets types corriges ; entrainement ou examen
// blanc chronometre, copie corrigee par l'IA avec le corrige officiel. S'ouvre apres le dernier semestre.
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../api';
import Markdown from '../components/v2/Markdown';
import { AppShell, AppTitle, Box, Bar, Ring, GreenButton, GhostButton, Pills, Tip, K } from '../components/v2/app';

const Loading = ({ text = 'Chargement…' }) => <div style={{ textAlign: 'center', color: K.muted, padding: 30 }}><i className="fas fa-spinner fa-spin" style={{ color: K.green }} /> {text}</div>;
const dur = (m) => (!m ? null : m >= 60 ? `${Math.floor(m / 60)} h${m % 60 ? ` ${String(m % 60).padStart(2, '0')}` : ''}` : `${m} min`);
// Titre en majuscules -> casse normale, en gardant les sigles entre parentheses (EPS, TEA, MSI…).
const cap = (t = '') => (t === t.toUpperCase() ? (t.charAt(0) + t.slice(1).toLowerCase()).replace(/\(([^)]*)\)/g, (m, x) => `(${x.toUpperCase()})`) : t);
const noteColor = (n) => (n == null ? K.muted : n >= 14 ? K.green : n >= 10 ? '#B45309' : '#DC2626');

function useParcoursInfo() {
    const [p, setP] = useState(undefined);
    useEffect(() => { api.get('/api/academic/courses').then(r => setP(r.data.parcours || null)).catch(() => setP(null)); }, []);
    return p;
}

/* ---------------------------------- Accueil de l'espace ---------------------------------- */
export function PreparationBts() {
    const navigate = useNavigate();
    const p = useParcoursInfo();
    const [d, setD] = useState(null);
    const [err, setErr] = useState('');
    useEffect(() => { api.get('/api/academic/bts').then(r => setD(r.data)).catch(e => setErr(e.response?.data?.message || 'Espace indisponible pour le moment.')); }, []);
    const ouvert = p?.preparation_bts;
    const spec = d?.epreuves.filter(e => e.groupe !== 'transversale') || [];
    const trans = d?.epreuves.filter(e => e.groupe === 'transversale') || [];
    const total = d ? d.epreuves.reduce((t, e) => t + e.sujets.length, 0) : 0;

    const Card = ({ e }) => {
        const faits = e.sujets.filter(s => s.meilleure_note != null);
        return (
            <Box onClick={() => navigate(`/parcours/preparation-bts/epreuve/${e.id}`)} style={{ padding: 14, cursor: 'pointer' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <span style={{ width: 44, height: 44, borderRadius: 12, background: '#F1ECFE', color: K.purple, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 19, flexShrink: 0 }}><i className="fas fa-file-signature" /></span>
                    <span style={{ flex: 1, minWidth: 0 }}>
                        <b style={{ display: 'block', fontSize: 14.5, color: K.navy }}>{cap(e.titre)}</b>
                        <small style={{ color: K.muted }}>{[dur(e.duree), `${e.sujets.length} sujets corrigés`, e.cours_document_id && 'cours complet'].filter(Boolean).join(' • ')}</small>
                    </span>
                    <i className="fas fa-chevron-right" style={{ color: K.muted }} />
                </div>
                {faits.length > 0 && <div style={{ marginTop: 8 }}><Bar pct={100 * faits.length / e.sujets.length} color={K.purple} /><small style={{ color: K.muted }}>{faits.length} / {e.sujets.length} sujets traités • meilleure note {Math.max(...faits.map(s => s.meilleure_note))}/20</small></div>}
            </Box>
        );
    };

    return (
        <AppShell>
            <AppTitle title={`Préparation ${p?.diplome || 'BTS'}`} sub="Votre espace d'examen" onBack={() => navigate('/parcours/semestres')} />
            {(p === undefined || (!d && !err)) && <Loading />}
            {err && <Box style={{ padding: 20, textAlign: 'center', color: K.muted }}>{err}</Box>}
            {p !== undefined && d && !ouvert && (
                <Box style={{ padding: 20, textAlign: 'center', marginBottom: 14 }}>
                    <i className="fas fa-lock" style={{ fontSize: 30, color: K.muted }} />
                    <p style={{ color: K.muted, fontSize: 14 }}>Cet espace s'ouvre quand vous avez validé les {p?.semestres || 4} semestres de votre parcours{p ? ` (${p.semestres_valides} / ${p.semestres} pour l'instant)` : ''}. Vous pouvez déjà découvrir les épreuves qui vous attendent.</p>
                    <GreenButton onClick={() => navigate('/parcours/semestres')}>Voir mes semestres <i className="fas fa-arrow-right" /></GreenButton>
                </Box>
            )}
            {d && (
                <>
                    {ouvert && (
                        <Box style={{ display: 'flex', alignItems: 'center', gap: 16, padding: 16, background: 'linear-gradient(135deg, #F1ECFE, #FFF6DD)', borderColor: '#E3D7FB' }}>
                            <Ring pct={total ? 100 * d.stats.sujets_faits / total : 0} size={76} stroke={8} color={K.purple}><b style={{ fontSize: 15 }}>{d.stats.sujets_faits}/{total}</b></Ring>
                            <span style={{ flex: 1 }}>
                                <b style={{ display: 'block', fontSize: 16, color: K.navy }}>Préparation de l'examen</b>
                                <small style={{ color: K.muted }}>{d.epreuves.length} épreuves • {total} sujets types corrigés{d.stats.moyenne != null ? ` • moyenne ${d.stats.moyenne}/20` : ''}</small>
                            </span>
                        </Box>
                    )}
                    <b style={{ display: 'block', fontSize: 15, margin: '16px 2px 8px' }}>Épreuves de votre spécialité</b>
                    <div className="student-grid">{spec.map(e => <Card key={e.id} e={e} />)}</div>
                    {trans.length > 0 && <>
                        <b style={{ display: 'block', fontSize: 15, margin: '16px 2px 8px' }}>Épreuves transversales</b>
                        <div className="student-grid">{trans.map(e => <Card key={e.id} e={e} />)}</div>
                    </>}
                    <div style={{ display: 'grid', gap: 10, marginTop: 16 }}>
                        <GhostButton onClick={() => navigate('/parcours/programme-revision?mode=bts')}><i className="fas fa-calendar-check" /> Programme de préparation (selon mes disponibilités)</GhostButton>
                        <GhostButton onClick={() => navigate('/parcours/evaluation')}><i className="fas fa-chart-line" /> Mes résultats et mon niveau de préparation</GhostButton>
                    </div>
                    <p style={{ fontSize: 12, color: K.muted, textAlign: 'center', marginTop: 12 }}>Supports de cours et banque d'épreuves conformes au canevas BTS du CNOENC (janvier 2025).</p>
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
    useEffect(() => { api.get(`/api/academic/bts/epreuves/${id}`).then(r => setD(r.data)).catch(() => setD(false)); }, [id]);
    if (d === null) return <AppShell><AppTitle title="Épreuve" /><Loading /></AppShell>;
    if (!d) return <AppShell><AppTitle title="Épreuve" /><Box style={{ padding: 20, textAlign: 'center', color: K.muted }}>Épreuve introuvable.</Box></AppShell>;
    const e = d.epreuve;
    return (
        <AppShell>
            <AppTitle title={cap(e.titre)} sub={[dur(e.duree), `${d.sujets.length} sujets types`].filter(Boolean).join(' • ')} onBack={() => navigate('/parcours/preparation-bts')} />
            {e.cours_document_id && (
                <Box onClick={() => navigate(`/cours/${e.cours_document_id}/revision`)} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: 14, cursor: 'pointer', marginBottom: 12, background: '#EAF1FE', borderColor: '#D6E4FD' }}>
                    <i className="fas fa-book-open" style={{ fontSize: 24, color: K.blue }} />
                    <span style={{ flex: 1 }}><b style={{ display: 'block', color: K.navy }}>Cours de l'épreuve</b><small style={{ color: K.muted }}>Chapitres complets, exemples résolus, fiche de synthèse, glossaire</small></span>
                    <i className="fas fa-chevron-right" style={{ color: K.blue }} />
                </Box>
            )}
            <Pills items={[['sujets', 'Sujets types'], ['cadrage', "L'épreuve"], ...(e.matrice ? [['matrice', 'Programme couvert']] : []), ...(e.conseils ? [['conseils', 'Conseils']] : [])]} value={tab} onChange={setTab} />
            <div style={{ height: 12 }} />
            {tab === 'sujets' && (
                <div style={{ display: 'grid', gap: 8 }}>
                    {d.sujets.map(s => (
                        <Box key={s.id} onClick={() => navigate(`/parcours/preparation-bts/sujet/${s.id}`)} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 14px', cursor: 'pointer' }}>
                            <span style={{ width: 36, height: 36, borderRadius: '50%', background: K.navySoft, color: K.navy, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, flexShrink: 0 }}>{s.numero}</span>
                            <span style={{ flex: 1, minWidth: 0 }}>
                                <b style={{ display: 'block', fontSize: 14, color: K.navy }}>{s.titre}</b>
                                <small style={{ color: K.muted }}>{s.numero === 1 ? 'Conseillé en travail dirigé, avec le corrigé' : s.numero === 2 ? 'Conseillé en devoir surveillé' : 'Conseillé en examen blanc chronométré'}{s.tentatives ? ` • ${s.tentatives} tentative${s.tentatives > 1 ? 's' : ''}` : ''}</small>
                            </span>
                            {s.meilleure_note != null && <b style={{ color: noteColor(s.meilleure_note) }}>{s.meilleure_note}/20</b>}
                            <i className="fas fa-chevron-right" style={{ color: K.muted }} />
                        </Box>
                    ))}
                </div>
            )}
            {tab === 'cadrage' && <Box style={{ padding: 16 }}><Markdown text={e.cadrage || 'Cadrage non disponible.'} /></Box>}
            {tab === 'matrice' && <Box style={{ padding: 16 }}><Tip icon="fa-circle-info" tone="blue">Quel sujet traite quelle notion du programme.</Tip><div style={{ height: 10 }} /><Markdown text={e.matrice} /></Box>}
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
    const [now, setNow] = useState(Date.now());
    const key = `bts-copie-${id}`;
    useEffect(() => { api.get(`/api/academic/bts/sujets/${id}`).then(r => setD(r.data)).catch(() => setD(false)); setCopie(localStorage.getItem(key) || ''); }, [id]);
    useEffect(() => { if (copie) localStorage.setItem(key, copie); }, [copie]);
    useEffect(() => { if (t?.mode !== 'examen' || t?.note != null) return; const i = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(i); }, [t]);

    if (d === null) return <AppShell><AppTitle title="Sujet" /><Loading /></AppShell>;
    if (!d) return <AppShell><AppTitle title="Sujet" /><Box style={{ padding: 20, textAlign: 'center', color: K.muted }}>Sujet introuvable.</Box></AppShell>;
    const s = d.sujet;
    const start = (mode) => api.post(`/api/academic/bts/sujets/${s.id}/commencer`, { mode }).then(r => { setT(r.data.tentative); window.scrollTo(0, 0); }).catch(() => toast.error('Impossible de commencer.'));
    const rendre = async () => {
        if (copie.trim().length < 5) { toast.error('Rédigez votre copie avant de la rendre.'); return; }
        setSending(true);
        try {
            const r = await api.post(`/api/academic/bts/tentatives/${t.id}/rendre`, { copie });
            setT(r.data.tentative); localStorage.removeItem(key); window.scrollTo(0, 0);
        } catch (e) { toast.error(e.response?.data?.message || 'La correction a échoué, réessayez.'); }
        finally { setSending(false); }
    };
    const showCorrige = () => api.get(`/api/academic/bts/sujets/${s.id}/corrige`).then(r => setCorrige(r.data.corrige || 'Pas de corrigé.')).catch(() => toast.error('Corrigé indisponible.'));
    const reste = t?.mode === 'examen' && t?.note == null ? Math.max(0, Math.round((new Date(String(t.started_at).replace(' ', 'T')).getTime() + t.duree_minutes * 60000 - now) / 1000)) : null;
    const hms = (x) => `${Math.floor(x / 3600)}:${String(Math.floor(x / 60) % 60).padStart(2, '0')}:${String(x % 60).padStart(2, '0')}`;

    return (
        <AppShell>
            <AppTitle title={`Sujet ${s.numero}`} sub={`${cap(s.epreuve)}${s.duree ? ` • ${dur(s.duree)}` : ''}`} onBack={() => navigate(`/parcours/preparation-bts/epreuve/${s.epreuve_id}`)} />
            {reste != null && (
                <div style={{ position: 'sticky', top: 8, zIndex: 5, display: 'flex', alignItems: 'center', gap: 10, padding: '10px 14px', borderRadius: 12, background: reste < 600 ? '#FDECEC' : K.navy, color: reste < 600 ? '#DC2626' : '#fff', fontWeight: 800, marginBottom: 10 }}>
                    <i className="fas fa-stopwatch" /> Examen blanc : {hms(reste)} restant{reste === 0 && ' — temps écoulé, rendez votre copie'}
                </div>
            )}
            {t?.note != null && (
                <Box style={{ padding: 16, marginBottom: 12, borderColor: noteColor(t.note) }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                        <Ring pct={t.note * 5} size={86} stroke={9} color={noteColor(Number(t.note))}><b style={{ fontSize: 18 }}>{Number(t.note)}/20</b></Ring>
                        <span><b style={{ display: 'block', fontSize: 16 }}>Copie corrigée</b><small style={{ color: K.muted }}>Correction par l'IA à partir du corrigé officiel et de son barème.</small></span>
                    </div>
                    <div style={{ marginTop: 12 }}><Markdown text={t.feedback || ''} /></div>
                </Box>
            )}
            <Box style={{ padding: 16 }}>
                <b style={{ display: 'block', fontSize: 16, color: K.navy, marginBottom: 8 }}>{s.titre}</b>
                <Markdown text={s.enonce} />
            </Box>
            {!t && (
                <div style={{ display: 'grid', gap: 10, marginTop: 14 }}>
                    <GreenButton onClick={() => start('entrainement')}><i className="fas fa-pen" /> S'entraîner (sans chrono)</GreenButton>
                    <GhostButton onClick={() => start('examen')}><i className="fas fa-stopwatch" /> Examen blanc chronométré{s.duree ? ` (${dur(s.duree)})` : ''}</GhostButton>
                    {s.cours_document_id && <Link to={`/cours/${s.cours_document_id}/revision`} style={{ textAlign: 'center', color: K.blue, fontWeight: 700, fontSize: 14 }}><i className="fas fa-book-open" /> Revoir le cours de l'épreuve</Link>}
                </div>
            )}
            {t && t.note == null && (
                <Box style={{ padding: 14, marginTop: 12 }}>
                    <b style={{ fontSize: 14 }}>Ma copie</b>
                    <small style={{ display: 'block', color: K.muted, marginBottom: 6 }}>Indiquez le numéro des parties et questions (ex. « Partie I – 2) »). Votre copie est enregistrée sur cet appareil au fur et à mesure.</small>
                    <textarea value={copie} onChange={e => setCopie(e.target.value)} rows={14} placeholder="Partie I&#10;1) …"
                        style={{ width: '100%', boxSizing: 'border-box', borderRadius: 12, border: `1px solid ${K.line}`, padding: 12, fontSize: 14, fontFamily: 'inherit', resize: 'vertical' }} />
                    <GreenButton style={{ marginTop: 10 }} disabled={sending} onClick={rendre}>{sending ? 'Correction en cours…' : 'Rendre ma copie'} <i className="fas fa-check" /></GreenButton>
                </Box>
            )}
            {s.a_corrige && (
                <div style={{ marginTop: 12 }}>
                    {!corrige && ask && t?.note == null && <Tip icon="fa-circle-info" tone="yellow">Conseil : essayez d'abord de traiter le sujet. <button onClick={showCorrige} style={{ border: 0, background: 'none', color: K.green, fontWeight: 800, cursor: 'pointer', padding: 0 }}>Voir quand même le corrigé</button></Tip>}
                    {!corrige && !(ask && t?.note == null)
                        ? <GhostButton onClick={() => (t?.note != null ? showCorrige() : setAsk(true))}><i className="fas fa-key" /> Voir le corrigé officiel et le barème</GhostButton>
                        : corrige && <Box style={{ padding: 16, borderColor: '#D6E4FD' }}><b style={{ display: 'block', color: K.blue, marginBottom: 6 }}>Corrigé officiel et barème</b><Markdown text={corrige} /></Box>}
                </div>
            )}
            {t?.note != null && <div style={{ marginTop: 12 }}><GhostButton onClick={() => { setT(null); setCopie(''); window.scrollTo(0, 0); }}><i className="fas fa-rotate" /> Refaire ce sujet</GhostButton></div>}
        </AppShell>
    );
}
