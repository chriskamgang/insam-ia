// Exercices officiels par UE (banque d'exercices corriges, 07/12/2026) : rappels essentiels, exercices
// progressifs (type, niveau, duree, bareme), sujet type examen sur 20, correction par l'IA avec le corrige officiel.
import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../api';
import Markdown from '../components/v2/Markdown';
import MathEditor, { insertAtCursor, needsMath } from '../components/v2/MathEditor';
import { tr, isEn } from '../i18n';
import { AppShell, AppTitle, Box, Bar, Ring, GreenButton, GhostButton, Tip, K } from '../components/v2/app';

const Loading = ({ text = tr('Chargement…', 'Loading…') }) => <div style={{ textAlign: 'center', color: K.muted, padding: 30 }}><i className="fas fa-spinner fa-spin" style={{ color: K.green }} /> {text}</div>;
const NIVEAU = () => ({ 1: [tr('Niveau 1 – Restitution', 'Level 1 – Recall'), K.green], 2: [tr('Niveau 2 – Application', 'Level 2 – Application'), K.blue], 3: [tr('Niveau 3 – Analyse et synthèse', 'Level 3 – Analysis and synthesis'), K.purple] });
const cap = (t = '') => (t === t.toUpperCase() ? t.charAt(0) + t.slice(1).toLowerCase() : t);
const pts = (p) => (p == null ? '' : `${Number(p)} ${tr('pt', 'pt')}${Number(p) > 1 ? 's' : ''}`);

export function useOfficiel(ueId) {
    const [d, setD] = useState(null);
    useEffect(() => { if (ueId) api.get(`/api/academic/ue/${ueId}/officiel`).then(r => setD(r.data)).catch(() => setD(false)); }, [ueId]);
    return d;
}

/** Encadre « Exercices officiels » pour la page d'une matiere. */
export function OfficielBox({ ueId }) {
    const navigate = useNavigate();
    const d = useOfficiel(ueId);
    if (!d || !d.officiel) return null;
    const n = d.exercices.length;
    return (
        <Box style={{ padding: 14, marginTop: 12, borderColor: '#D6E4FD', background: '#F7FAFF' }}>
            <b style={{ display: 'block', fontSize: 15, color: K.navy }}><i className="fas fa-pen-ruler" style={{ color: K.blue }} /> {tr('Exercices corrigés de la matière', 'Worked exercises for this subject')}</b>
            <small style={{ color: K.muted }}>{n} {tr('exercices progressifs avec barème', 'progressive exercises with marking scheme')}{d.sujet ? tr(' • sujet type examen sur 20', ' • mock exam paper out of 20') : ''} • {d.faits} {isEn() ? 'done' : `traité${d.faits > 1 ? 's' : ''}`}</small>
            <div style={{ margin: '8px 0' }}><Bar pct={n ? 100 * d.faits / n : 0} color={K.blue} /></div>
            <div style={{ display: 'grid', gap: 8, gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))' }}>
                <GreenButton style={{ height: 44, fontSize: 14 }} onClick={() => navigate(`/parcours/ue/${ueId}/exercices`)}><i className="fas fa-pen" /> {tr('Exercices', 'Exercises')}</GreenButton>
                {d.rappels && <GhostButton style={{ height: 44, fontSize: 14 }} onClick={() => navigate(`/parcours/ue/${ueId}/rappels`)}><i className="fas fa-lightbulb" /> {tr('Rappels', 'Key points')}</GhostButton>}
                {d.sujet && <GhostButton style={{ height: 44, fontSize: 14 }} onClick={() => navigate(`/parcours/ue/${ueId}/sujet-type`)}><i className="fas fa-file-signature" /> {tr('Sujet type', 'Mock paper')}</GhostButton>}
            </div>
        </Box>
    );
}

export function UeExercicesListe() {
    const { ueId } = useParams();
    const navigate = useNavigate();
    const d = useOfficiel(ueId);
    const groups = useMemo(() => {
        const m = new Map();
        (d?.exercices || []).forEach(e => { const k = e.niveau || 0; if (!m.has(k)) m.set(k, []); m.get(k).push(e); });
        return [...m.entries()].sort((a, b) => a[0] - b[0]);
    }, [d]);
    if (d === null) return <AppShell><AppTitle title={tr('Exercices', 'Exercises')} /><Loading /></AppShell>;
    if (!d || !d.officiel) return <AppShell><AppTitle title={tr('Exercices', 'Exercises')} onBack={() => navigate(`/parcours/ue/${ueId}`)} /><Box style={{ padding: 20, textAlign: 'center', color: K.muted }}>{tr('Pas d\'exercices officiels pour cette matière.', 'No official exercises for this subject.')}</Box></AppShell>;
    return (
        <AppShell>
            <AppTitle title={tr('Exercices corrigés', 'Worked exercises')} sub={`${d.code} • ${cap(d.ue_titre || '')}`} onBack={() => navigate(`/parcours/ue/${ueId}`)} />
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
                {d.rappels && <GhostButton style={{ width: 'auto', height: 40, padding: '0 14px', fontSize: 13.5 }} onClick={() => navigate(`/parcours/ue/${ueId}/rappels`)}><i className="fas fa-lightbulb" style={{ color: '#C98A00' }} /> {tr('Rappels essentiels', 'Key points')}</GhostButton>}
                {d.sujet && <GhostButton style={{ width: 'auto', height: 40, padding: '0 14px', fontSize: 13.5 }} onClick={() => navigate(`/parcours/ue/${ueId}/sujet-type`)}><i className="fas fa-file-signature" style={{ color: K.purple }} /> {tr('Sujet type examen', 'Mock exam paper')}{d.sujet_meilleur != null ? ` • ${d.sujet_meilleur}%` : ''}</GhostButton>}
            </div>
            <Tip icon="fa-circle-info" tone="blue">{tr('Faites les exercices sans regarder le corrigé, en respectant la durée indiquée, puis faites-vous corriger.', 'Do the exercises without looking at the solution, within the time shown, then get your answer marked.')}</Tip>
            {groups.map(([niv, list]) => (
                <div key={niv} style={{ marginTop: 14 }}>
                    <b style={{ display: 'block', fontSize: 14.5, margin: '0 2px 8px', color: (NIVEAU()[niv] || [])[1] || K.navy }}>{(NIVEAU()[niv] || [tr('Exercices', 'Exercises')])[0]}</b>
                    <div style={{ display: 'grid', gap: 8 }}>
                        {list.map(e => (
                            <Box key={e.id} onClick={() => navigate(`/parcours/ue/${ueId}/exercice/${e.id}`)} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 14px', cursor: 'pointer' }}>
                                <span style={{ width: 34, height: 34, borderRadius: '50%', background: e.meilleur != null ? K.greenSoft : K.navySoft, color: e.meilleur != null ? K.green : K.navy, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, flexShrink: 0 }}>{e.meilleur != null ? <i className="fas fa-check" /> : e.numero}</span>
                                <span style={{ flex: 1, minWidth: 0 }}>
                                    <b style={{ display: 'block', fontSize: 14, color: K.navy }}>{e.titre}</b>
                                    <small style={{ color: K.muted }}>{[e.type, e.duree && `${e.duree} min`, pts(e.points)].filter(Boolean).join(' • ')}</small>
                                </span>
                                {e.meilleur != null && <b style={{ color: e.meilleur >= 50 ? K.green : '#DC2626' }}>{e.meilleur}%</b>}
                                <i className="fas fa-chevron-right" style={{ color: K.muted }} />
                            </Box>
                        ))}
                    </div>
                </div>
            ))}
        </AppShell>
    );
}

export function UeRappels() {
    const { ueId } = useParams();
    const navigate = useNavigate();
    const [d, setD] = useState(null);
    useEffect(() => { api.get(`/api/academic/ue/${ueId}/rappels`).then(r => setD(r.data)).catch(() => setD(false)); }, [ueId]);
    return (
        <AppShell>
            <AppTitle title={tr('Rappels essentiels', 'Key points')} sub={d ? cap(d.ue_titre || '') : ''} onBack={() => navigate(`/parcours/ue/${ueId}/exercices`)} />
            {d === null && <Loading />}
            {d === false && <Box style={{ padding: 20, textAlign: 'center', color: K.muted }}>{tr('Rappels indisponibles.', 'Key points unavailable.')}</Box>}
            {d && <Box style={{ padding: 16 }}><Markdown text={d.rappels || ''} /></Box>}
            {d && <div style={{ marginTop: 12 }}><GreenButton onClick={() => navigate(`/parcours/ue/${ueId}/exercices`)}>{tr('Passer aux exercices', 'Go to the exercises')} <i className="fas fa-arrow-right" /></GreenButton></div>}
        </AppShell>
    );
}

/** Reponse + correction : commun a un exercice et au sujet type. */
function Copie({ contexte, onRendre, rows = 8, label = tr('Ma réponse', 'My answer'), bouton = tr('Faire corriger ma réponse', 'Get my answer marked') }) {
    const [txt, setTxt] = useState('');
    const [sending, setSending] = useState(false);
    const ref = useRef(null);
    const go = async () => {
        if (txt.trim().length < 2) { toast.error(tr('Écrivez d\'abord votre réponse.', 'Write your answer first.')); return; }
        setSending(true);
        try { await onRendre(txt); } finally { setSending(false); }
    };
    return (
        <Box style={{ padding: 14, marginTop: 12 }}>
            <b style={{ fontSize: 14 }}>{label}</b>
            <small style={{ display: 'block', color: K.muted, marginBottom: 6 }}>{tr('Rédigez votre démarche et vos résultats (vous pouvez aussi travailler sur papier, puis voir le corrigé).', 'Write your approach and results (you can also work on paper, then view the solution).')}</small>
            <textarea ref={ref} value={txt} onChange={e => setTxt(e.target.value)} rows={rows} placeholder={tr('Ma démarche… Mon résultat…', 'My approach… My result…')} style={{ width: '100%', boxSizing: 'border-box', borderRadius: 12, border: `1px solid ${K.line}`, padding: 12, fontSize: 14, fontFamily: 'inherit', resize: 'vertical' }} />
            {needsMath(contexte) && <div style={{ marginTop: 8 }}><MathEditor context={contexte} onInsert={(latex) => insertAtCursor(ref.current, txt, setTxt, latex)} /></div>}
            {/\$/.test(txt) && <div style={{ marginTop: 8, padding: 10, borderRadius: 10, background: '#F7F9FB', border: `1px dashed ${K.line}` }}><small style={{ color: K.muted, fontWeight: 700 }}>{tr('Aperçu', 'Preview')}</small><Markdown text={txt} /></div>}
            <GreenButton style={{ marginTop: 10 }} disabled={sending} onClick={go}>{sending ? tr('Correction en cours…', 'Marking in progress…') : bouton} <i className="fas fa-wand-magic-sparkles" /></GreenButton>
        </Box>
    );
}

function Resultat({ r }) {
    const pct = Math.round(100 * r.note / r.sur);
    const color = pct >= 70 ? K.green : pct >= 50 ? '#B45309' : '#DC2626';
    return (
        <Box style={{ padding: 16, marginTop: 12, borderColor: color }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                <Ring pct={pct} size={80} stroke={9} color={color}><b style={{ fontSize: 16 }}>{Number(r.note)}/{Number(r.sur)}</b></Ring>
                <span><b style={{ display: 'block', fontSize: 16 }}>{tr('Réponse corrigée', 'Answer marked')}</b><small style={{ color: K.muted }}>{tr('Correction par l\'IA à partir du corrigé officiel et de son barème.', 'Marked by AI using the official solution and its marking scheme.')}</small></span>
            </div>
            <div style={{ marginTop: 10 }}><Markdown text={r.feedback || ''} /></div>
        </Box>
    );
}

export function UeExercice() {
    const { ueId, exId } = useParams();
    const navigate = useNavigate();
    const [d, setD] = useState(null);
    const [res, setRes] = useState(null);
    const [corr, setCorr] = useState(null);
    useEffect(() => { setD(null); setRes(null); setCorr(null); api.get(`/api/academic/ue-exercices/${exId}`).then(r => setD(r.data.exercice)).catch(() => setD(false)); window.scrollTo(0, 0); }, [exId]);
    if (d === null) return <AppShell><AppTitle title={tr('Exercice', 'Exercise')} /><Loading /></AppShell>;
    if (!d) return <AppShell><AppTitle title={tr('Exercice', 'Exercise')} /><Box style={{ padding: 20, textAlign: 'center', color: K.muted }}>{tr('Exercice introuvable.', 'Exercise not found.')}</Box></AppShell>;
    const rendre = async (copie) => {
        try { const r = await api.post(`/api/academic/ue-exercices/${d.id}/corriger`, { copie }); setRes(r.data); }
        catch (e) { toast.error(e.response?.data?.message || tr('La correction a échoué, réessayez.', 'Marking failed, please try again.')); }
    };
    return (
        <AppShell>
            <AppTitle title={`${tr('Exercice', 'Exercise')} ${d.numero} / ${d.total}`} sub={d.titre} onBack={() => navigate(`/parcours/ue/${ueId}/exercices`)} />
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 10 }}>
                {[d.type, d.niveau && `${tr('Niveau', 'Level')} ${d.niveau}`, d.duree && `${d.duree} min`, pts(d.points)].filter(Boolean).map(x => <span key={x} style={{ padding: '4px 10px', borderRadius: 999, background: K.navySoft, color: K.navy, fontSize: 12, fontWeight: 700 }}>{x}</span>)}
            </div>
            <Box style={{ padding: 16 }}><Markdown text={d.enonce} /></Box>
            {!res && <Copie contexte={d.enonce} onRendre={rendre} />}
            {res && <Resultat r={res} />}
            {d.a_corrige && (
                <div style={{ marginTop: 12 }}>
                    {!corr ? <GhostButton onClick={() => api.get(`/api/academic/ue-exercices/${d.id}/corrige`).then(r => setCorr(r.data.corrige)).catch(() => toast.error(tr('Corrigé indisponible.', 'Solution unavailable.')))}><i className="fas fa-key" /> {tr('Voir le corrigé détaillé', 'View the detailed solution')}</GhostButton>
                        : <Box style={{ padding: 16, borderColor: '#D6E4FD' }}><b style={{ display: 'block', color: K.blue, marginBottom: 6 }}>{tr('Corrigé et barème', 'Solution and marking scheme')}</b><Markdown text={corr} /></Box>}
                </div>
            )}
            <div style={{ display: 'grid', gap: 10, marginTop: 12 }}>
                {res && <GhostButton onClick={() => setRes(null)}><i className="fas fa-rotate" /> {tr('Refaire cet exercice', 'Redo this exercise')}</GhostButton>}
                {d.suivant ? <GreenButton onClick={() => navigate(`/parcours/ue/${ueId}/exercice/${d.suivant}`)}>{tr('Exercice suivant', 'Next exercise')} <i className="fas fa-arrow-right" /></GreenButton>
                    : <GreenButton onClick={() => navigate(`/parcours/ue/${ueId}/exercices`)}>{tr('Retour aux exercices', 'Back to exercises')} <i className="fas fa-arrow-right" /></GreenButton>}
            </div>
        </AppShell>
    );
}

export function UeSujetType() {
    const { ueId } = useParams();
    const navigate = useNavigate();
    const [d, setD] = useState(null);
    const [res, setRes] = useState(null);
    const [corr, setCorr] = useState(null);
    useEffect(() => { api.get(`/api/academic/ue/${ueId}/sujet-type`).then(r => setD(r.data)).catch(() => setD(false)); }, [ueId]);
    if (d === null) return <AppShell><AppTitle title={tr('Sujet type', 'Mock paper')} /><Loading /></AppShell>;
    if (!d) return <AppShell><AppTitle title={tr('Sujet type', 'Mock paper')} /><Box style={{ padding: 20, textAlign: 'center', color: K.muted }}>{tr('Sujet indisponible.', 'Paper unavailable.')}</Box></AppShell>;
    const rendre = async (copie) => {
        try { const r = await api.post(`/api/academic/ue/${ueId}/sujet-type/rendre`, { copie }); setRes(r.data); window.scrollTo(0, 0); }
        catch (e) { toast.error(e.response?.data?.message || tr('La correction a échoué, réessayez.', 'Marking failed, please try again.')); }
    };
    return (
        <AppShell>
            <AppTitle title={tr('Sujet type examen', 'Mock exam paper')} sub={`${cap(d.ue_titre || '')} • ${tr('noté sur 20', 'marked out of 20')}`} onBack={() => navigate(`/parcours/ue/${ueId}/exercices`)} />
            {res && <Resultat r={res} />}
            <Box style={{ padding: 16, marginTop: res ? 12 : 0 }}><Markdown text={d.sujet} /></Box>
            {!res && <Copie contexte={d.sujet} onRendre={rendre} rows={14} label={tr('Ma copie', 'My paper')} bouton={tr('Rendre ma copie', 'Submit my paper')} />}
            {d.a_corrige && (
                <div style={{ marginTop: 12 }}>
                    {!corr ? <GhostButton onClick={() => api.get(`/api/academic/ue/${ueId}/sujet-type/corrige`).then(r => setCorr(r.data.corrige)).catch(() => toast.error(tr('Corrigé indisponible.', 'Solution unavailable.')))}><i className="fas fa-key" /> {tr('Voir le corrigé et le barème', 'View the solution and marking scheme')}</GhostButton>
                        : <Box style={{ padding: 16, borderColor: '#D6E4FD' }}><b style={{ display: 'block', color: K.blue, marginBottom: 6 }}>{tr('Corrigé et barème', 'Solution and marking scheme')}</b><Markdown text={corr} /></Box>}
                </div>
            )}
        </AppShell>
    );
}
