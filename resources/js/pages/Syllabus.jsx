// « Mes syllabus » (07/12/2026) : syllabus de la specialite de l'etudiant, par semestre — le syllabus officiel
// de chaque UE et les documents deposes par l'administration (module « Syllabus des specialites »).
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api';
import Markdown from '../components/v2/Markdown';
import { AppShell, AppTitle, Box, Pills, Tip, K } from '../components/v2/app';
import { tr } from '../i18n';

const Loading = () => <div style={{ textAlign: 'center', color: K.muted, padding: 30 }}><i className="fas fa-spinner fa-spin" style={{ color: K.green }} /> {tr('Chargement…', 'Loading…')}</div>;
const norm = (t = '') => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const cap = (t = '') => { t = String(t).replace(/^[\s•·\-–]+/u, ''); return t && t === t.toUpperCase() ? t.charAt(0) + t.slice(1).toLowerCase() : t; };

/** Syllabus texte -> blocs lisibles : « EC1: Nom (3cr, 45h) - contenu; EC2: … » ou « Titre; EC: …; 1. …; 2. … ». */
function SyllabusTexte({ text }) {
    const blocs = useMemo(() => {
        const parts = text.split(/;\s*/).map(s => s.trim()).filter(Boolean);
        const out = [];
        for (const p of parts) {
            const ec = p.match(/^(EC\s*\d*)\s*:\s*(.+?)(?:\s+-\s+(.+))?$/i);
            if (ec) { out.push({ ec: ec[1].toUpperCase(), titre: ec[2], items: ec[3] ? [ec[3]] : [] }); continue; }
            if (out.length) out[out.length - 1].items.push(p); else out.push({ ec: null, titre: null, items: [p] });
        }
        return out;
    }, [text]);
    return (
        <div style={{ display: 'grid', gap: 10 }}>
            {blocs.map((b, i) => (
                <div key={i} style={{ padding: '10px 12px', borderRadius: 12, background: '#F7F9FB', border: `1px solid ${K.line}` }}>
                    {b.titre && <div style={{ marginBottom: 6 }}><span style={{ fontSize: 11, fontWeight: 800, color: K.green, background: K.greenSoft, borderRadius: 999, padding: '2px 8px', marginRight: 8 }}>{b.ec}</span><b style={{ fontSize: 14, color: K.navy }}>{b.titre}</b></div>}
                    {b.items.length > 1
                        ? <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13.5, lineHeight: 1.6 }}>{b.items.map((x, j) => <li key={j}>{x.replace(/^\d+[.)]\s*/, '')}</li>)}</ul>
                        : b.items.map((x, j) => <p key={j} style={{ margin: 0, fontSize: 13.5, lineHeight: 1.6 }}>{x}</p>)}
                </div>
            ))}
        </div>
    );
}

function Document({ d }) {
    const [open, setOpen] = useState(false);
    const icon = d.type === 'pdf' ? 'fa-file-pdf' : /docx?/.test(d.type || '') ? 'fa-file-word' : d.url ? 'fa-file-image' : 'fa-file-lines';
    return (
        <div style={{ borderRadius: 12, border: `1px solid #D6E4FD`, background: '#F7FAFF', padding: '10px 12px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <i className={`fas ${icon}`} style={{ fontSize: 20, color: K.blue }} />
                <b style={{ flex: 1, minWidth: 0, fontSize: 13.5, color: K.navy }}>{d.titre}</b>
                {d.url && <a href={d.url} target="_blank" rel="noopener noreferrer" style={{ color: K.blue, fontWeight: 700, fontSize: 13, textDecoration: 'none', whiteSpace: 'nowrap' }}><i className="fas fa-up-right-from-square" /> {tr('Ouvrir', 'Open')}</a>}
                {d.contenu && <button type="button" onClick={() => setOpen(!open)} style={{ border: 0, background: 'none', color: K.blue, fontWeight: 700, fontSize: 13, cursor: 'pointer', whiteSpace: 'nowrap' }}>{open ? tr('Masquer', 'Hide') : tr('Lire', 'Read')}</button>}
            </div>
            {open && d.contenu && <div style={{ marginTop: 8 }}><Markdown text={d.contenu} /></div>}
        </div>
    );
}

function Ue({ u, defaultOpen }) {
    const [open, setOpen] = useState(defaultOpen);
    const vide = !u.syllabus && !u.documents.length;
    return (
        <Box style={{ padding: 0, overflow: 'hidden' }}>
            <button type="button" onClick={() => setOpen(!open)} style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 12, padding: '12px 14px', border: 0, background: 'none', cursor: 'pointer', textAlign: 'left' }}>
                <span style={{ width: 38, height: 38, borderRadius: 10, background: vide ? '#EEF1F4' : K.greenSoft, color: vide ? K.muted : K.green, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}><i className="fas fa-file-lines" /></span>
                <span style={{ flex: 1, minWidth: 0 }}>
                    <b style={{ display: 'block', fontSize: 14.5, color: K.navy }}>{cap(u.nom)}</b>
                    <small style={{ color: K.muted }}>{[u.code, u.documents.length ? tr(`${u.documents.length} document${u.documents.length > 1 ? 's' : ''}`, `${u.documents.length} document${u.documents.length > 1 ? 's' : ''}`) : null, vide ? tr('Syllabus pas encore disponible', 'Syllabus not available yet') : null].filter(Boolean).join(' • ')}</small>
                </span>
                <i className={`fas fa-chevron-${open ? 'up' : 'down'}`} style={{ color: K.muted }} />
            </button>
            {open && !vide && (
                <div style={{ padding: '0 14px 14px', display: 'grid', gap: 10 }}>
                    {u.syllabus && <SyllabusTexte text={u.syllabus} />}
                    {u.documents.map(d => <Document key={d.id} d={d} />)}
                </div>
            )}
        </Box>
    );
}

export default function MesSyllabus() {
    const navigate = useNavigate();
    const [d, setD] = useState(null);
    const [err, setErr] = useState('');
    const [sem, setSem] = useState(null);
    const [q, setQ] = useState('');
    useEffect(() => {
        api.get('/api/academic/syllabus').then(r => { setD(r.data); setSem(r.data.semestres[0]?.semestre ?? null); })
            .catch(e => setErr(e.response?.data?.message || tr('Syllabus indisponibles pour le moment.', 'Syllabuses not available at the moment.')));
    }, []);
    const s = d?.semestres.find(x => x.semestre === sem);
    const ues = useMemo(() => {
        if (!d) return [];
        if (!q.trim()) return s?.ues || [];
        const k = norm(q.trim());
        return d.semestres.flatMap(x => x.ues.map(u => ({ ...u, _sem: x.semestre }))).filter(u => norm(`${u.nom} ${u.code || ''} ${u.syllabus || ''}`).includes(k));
    }, [d, s, q]);

    return (
        <AppShell>
            <AppTitle title={tr('Mes syllabus', 'My syllabuses')} sub={d?.specialite ? cap(d.specialite) : tr('Programme officiel de votre spécialité', 'Official programme of your specialty')} onBack={() => navigate(-1)} />
            {!d && !err && <Loading />}
            {err && <Box style={{ padding: 20, textAlign: 'center', color: K.muted }}>{err}</Box>}
            {d && (
                <>
                    <Tip icon="fa-circle-info" tone="blue">{tr(`Le programme officiel de chaque matière de votre spécialité (${d.avec_syllabus} / ${d.total_ues} matières), par semestre.`, `The official programme of every subject of your specialty (${d.avec_syllabus} / ${d.total_ues} subjects), by semester.`)}</Tip>
                    {d.documents.length > 0 && (
                        <div style={{ marginTop: 12, display: 'grid', gap: 8 }}>
                            <b style={{ fontSize: 15, margin: '0 2px' }}>{tr('Documents de la spécialité', 'Specialty documents')}</b>
                            {d.documents.map(x => <Document key={x.id} d={x} />)}
                        </div>
                    )}
                    <div style={{ position: 'relative', marginTop: 12 }}>
                        <i className="fas fa-magnifying-glass" style={{ position: 'absolute', left: 12, top: 13, color: K.muted }} />
                        <input value={q} onChange={e => setQ(e.target.value)} placeholder={tr('Rechercher une matière ou une notion…', 'Search a subject or a topic…')}
                            style={{ width: '100%', boxSizing: 'border-box', height: 42, borderRadius: 12, border: `1px solid ${K.line}`, padding: '0 12px 0 36px', fontSize: 14, fontFamily: 'inherit' }} />
                    </div>
                    {!q.trim() && d.semestres.length > 1 && (
                        <div style={{ marginTop: 12, overflowX: 'auto' }}>
                            <Pills items={d.semestres.map(x => [x.semestre, `${tr('Semestre', 'Semester')} ${x.semestre}`])} value={sem} onChange={setSem} />
                        </div>
                    )}
                    {!q.trim() && s?.documents?.length > 0 && <div style={{ marginTop: 12, display: 'grid', gap: 8 }}>{s.documents.map(x => <Document key={x.id} d={x} />)}</div>}
                    <div style={{ display: 'grid', gap: 8, marginTop: 12 }}>
                        {ues.map((u, i) => (
                            <div key={u.id}>
                                {q.trim() && (i === 0 || ues[i - 1]._sem !== u._sem) && <small style={{ display: 'block', color: K.muted, fontWeight: 700, margin: '6px 2px' }}>{tr('Semestre', 'Semester')} {u._sem}</small>}
                                <Ue u={u} defaultOpen={!!q.trim()} />
                            </div>
                        ))}
                        {!ues.length && <Box style={{ padding: 20, textAlign: 'center', color: K.muted }}>{q.trim() ? tr('Aucune matière ne correspond.', 'No matching subject.') : tr('Aucune matière pour ce semestre.', 'No subject for this semester.')}</Box>}
                    </div>
                </>
            )}
        </AppShell>
    );
}
