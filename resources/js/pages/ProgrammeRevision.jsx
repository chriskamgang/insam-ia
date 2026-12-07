// Programme de revision personnel (demande de Chris, 03/12/2026) :
// Revision -> normale ou BTS -> l'etudiant donne ses disponibilites -> programme propose par defaut
// (lecture des chapitres non lus, exercices des chapitres lus, sujets BTS) -> il le modifie s'il veut ->
// il le suit tache par tache (il peut finir avant l'heure) ; tout est garde (detail) et visible (progression).
import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../api';
import { tr, isEn } from '../i18n';
import { AppShell, AppTitle, Box, Bar, Ring, GreenButton, GhostButton, Pills, Tip, K, fileUrl } from '../components/v2/app';

const JOURS = () => [tr('Lun', 'Mon'), tr('Mar', 'Tue'), tr('Mer', 'Wed'), tr('Jeu', 'Thu'), tr('Ven', 'Fri'), tr('Sam', 'Sat'), tr('Dim', 'Sun')];
const JOURS_LONG = () => [tr('Lundi', 'Monday'), tr('Mardi', 'Tuesday'), tr('Mercredi', 'Wednesday'), tr('Jeudi', 'Thursday'), tr('Vendredi', 'Friday'), tr('Samedi', 'Saturday'), tr('Dimanche', 'Sunday')];
const KIND_LABELS = () => ({ lecture: tr('Lecture', 'Reading'), exercices: tr('Exercices', 'Exercises'), revision: tr('Révision', 'Revision'), sujet_bts: tr('Sujet BTS', 'HND paper'), sujet_cnoenc: tr('Sujet type BTS', 'HND mock paper') });
const KIND = {
    lecture: ['Lecture', 'fa-book-open', K.blue, '#EAF1FE'],
    exercices: ['Exercices', 'fa-pen-to-square', K.green, K.greenSoft],
    revision: ['Révision', 'fa-rotate', '#EA580C', '#FFF1E6'],
    sujet_bts: ['Sujet BTS', 'fa-trophy', K.purple, '#F1ECFE'],
    sujet_cnoenc: ['Sujet type BTS', 'fa-file-signature', K.purple, '#F1ECFE'],
};
const PRESETS = {
    libre: { label: 'Je suis libre toute la journée', creneaux: [{ debut: '08:00', fin: '12:00' }, { debut: '14:00', fin: '18:00' }] },
    matin_soir: { label: 'Matin et soir', creneaux: [{ debut: '08:00', fin: '11:00' }, { debut: '18:00', fin: '21:00' }] },
    soir: { label: 'Seulement le soir', creneaux: [{ debut: '18:00', fin: '21:00' }] },
    perso: { label: 'Personnalisé', creneaux: [{ debut: '08:00', fin: '10:00' }] },
};

const toMin = (h) => { const [a, b] = String(h || '0:0').split(':').map(Number); return a * 60 + (b || 0); };
const toHHMM = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
const ymd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const dayIdx = (d) => (d.getDay() + 6) % 7; // 0 = lundi
const dateLabel = (s) => { const d = new Date(`${s}T12:00:00`); return `${JOURS_LONG()[dayIdx(d)]} ${d.getDate()}/${d.getMonth() + 1}`; };
const dur = (m) => (m >= 60 ? `${Math.floor(m / 60)} h${m % 60 ? ` ${String(m % 60).padStart(2, '0')}` : ''}` : `${m} min`);
const cleanTitle = (t = '') => { const x = t.replace(/^[^\p{L}\p{N}]+/u, '').replace(/^\d+\s*[.)-]\s*/, '').trim(); return x === x.toUpperCase() ? x.charAt(0) + x.slice(1).toLowerCase() : x; };

/** Duree de lecture estimee : ~450 caracteres par minute de lecture attentive, entre 20 et 90 min (10 min pour une presentation). */
const readMinutes = (ch) => (ch.overview ? 10 : Math.min(90, Math.max(20, Math.ceil((ch.chars || 0) / 450 / 5) * 5)));

/** Taches a faire, par blocs (lecture + exercices d'un meme chapitre restent ensemble). */
function blocsOf(cours) {
    const order = [...cours].sort((a, b) => ((b.progress > 0 && b.progress < 100) - (a.progress > 0 && a.progress < 100)) || a.semestre - b.semestre);
    return order.map(c => {
        const base = { ue_id: c.id, document_id: c.document_id };
        if (!c.chapitres) return [[{ ...base, kind: 'lecture', minutes: 30, title: `${tr('Commencer le cours : ', 'Start the course: ')}${c.nom}`, chapter_title: null, chapter_index: 0 }]];
        const blocs = [];
        for (const ch of c.chapitres) {
            const t = { ...base, chapter_title: ch.title, chapter_index: ch.index };
            const name = `${c.nom} – ${cleanTitle(ch.title)}`;
            if (!ch.read) {
                const b = [{ ...t, kind: 'lecture', minutes: readMinutes(ch), title: `${tr('Lire : ', 'Read: ')}${name}` }];
                if (!ch.overview) b.push({ ...t, kind: 'exercices', minutes: 15, title: `${tr('Exercices : ', 'Exercises: ')}${name}` });
                blocs.push(b);
            } else if (!ch.overview && (ch.best_score == null || ch.best_score < 50)) {
                blocs.push([{ ...t, kind: 'exercices', minutes: 15, title: `${ch.best_score == null ? tr('Exercices : ', 'Exercises: ') : tr('Refaire les exercices : ', 'Redo the exercises: ')}${name}` }]);
            }
        }
        const real = c.chapitres.filter(x => !x.overview);
        if (real.length && real.every(x => x.read && x.best_score >= 50)) blocs.push([{ ...base, kind: 'revision', minutes: 15, title: `${tr('Révision : ', 'Revision: ')}${c.nom}`, chapter_title: null, chapter_index: null }]);
        return blocs;
    }).filter(b => b.length);
}

/** Programme par defaut : file de taches (3 cours a la fois en alternance), placee dans les creneaux libres. */
export function buildProgramme({ mode, cours, sujets = [], dispo, now }) {
    const queues = blocsOf(dispo.semestre ? cours.filter(c => c.semestre === dispo.semestre) : cours);
    const take = (() => {
        let turn = 0;
        return () => {
            const active = queues.slice(0, 3).filter(q => q.length);
            if (!active.length) { while (queues.length && !queues[0].length) queues.shift(); return queues.length ? queues[0].shift() : null; }
            const q = active[turn++ % active.length];
            const b = q.shift();
            for (let i = queues.length - 1; i >= 0; i--) if (!queues[i].length) queues.splice(i, 1);
            return b;
        };
    })();
    const list = [];
    if (mode === 'bts') {
        const sj = sujets.filter(s => !s.fait);
        let k = 0;
        for (;;) {
            if (k < sj.length) list.push([sj[k].kind === 'cnoenc'
                ? { kind: 'sujet_cnoenc', minutes: 120, title: `${tr('Sujet type BTS : ', 'HND mock paper: ')}${sj[k].title}`, exam_id: sj[k].id }
                : { kind: 'sujet_bts', minutes: 120, title: `${tr('Sujet BTS : ', 'HND paper: ')}${sj[k].title}`, exam_id: sj[k].id, file_path: sj[k].file_path, correction_path: sj[k].correction_path }]);
            k++;
            const a = take(), b = take();
            if (a) list.push(a); if (b) list.push(b);
            if (k >= sj.length && !a && !b) break;
            if (list.length > 400) break;
        }
    } else {
        for (let b = take(); b; b = take()) { list.push(b); if (list.length > 400) break; }
    }
    const tasks = list.flat();

    // Creneaux sur la periode choisie, a partir de maintenant.
    const start = new Date(now.replace(' ', 'T'));
    const nowMin = start.getHours() * 60 + start.getMinutes();
    const out = [];
    let i = 0;
    for (let d = 0; d < 7 * (dispo.semaines || 1) && i < tasks.length; d++) {
        const day = new Date(start); day.setDate(start.getDate() + d);
        // Creneaux propres a chaque jour (07/12/2026) : Lundi 18h-20h, Mardi 14h-16h…
        const slots = dispo.parJour ? (dispo.parJour[dayIdx(day)] || []) : (dispo.jours.includes(dayIdx(day)) ? dispo.creneaux : []);
        for (const c of [...slots].sort((a, b) => toMin(a.debut) - toMin(b.debut))) {
            let cur = toMin(c.debut);
            const end = toMin(c.fin);
            if (d === 0) cur = Math.max(cur, Math.ceil(nowMin / 5) * 5);
            while (i < tasks.length && end - cur >= 15) {
                const t = tasks[i];
                let m = t.minutes;
                if (m > end - cur) {
                    if (end - toMin(c.debut) >= m || end - cur < 20) break; // tient dans un autre creneau
                    m = end - cur; // tache plus longue que le creneau : on la reduit
                }
                out.push({ ...t, minutes: m, date: ymd(day), start_time: toHHMM(cur), end_time: toHHMM(cur + m) });
                cur += m + 5; // 5 min de pause
                i++;
            }
        }
    }
    const last = new Date(start); last.setDate(start.getDate() + 7 * (dispo.semaines || 1) - 1);
    return { tasks: out, reste: tasks.length - i, start_date: ymd(start), end_date: ymd(last) };
}

const Loading = ({ text = tr('Chargement…', 'Loading…') }) => <div style={{ textAlign: 'center', color: K.muted, padding: 30 }}><i className="fas fa-spinner fa-spin" style={{ color: K.green }} /> {text}</div>;

function KindIcon({ kind }) {
    const [, icon, color, bg] = KIND[kind] || KIND.lecture;
    return <span style={{ width: 38, height: 38, borderRadius: 10, background: bg, color, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}><i className={`fas ${icon}`} /></span>;
}

/** Ligne de tache (programme propose ou programme en cours). */
function TaskRow({ t, editable, onChange, actions }) {
    const [edit, setEdit] = useState(false);
    const [f, setF] = useState({ date: t.date, start_time: (t.start_time || '').slice(0, 5), minutes: t.minutes });
    const done = t.status === 'termine', skipped = t.status === 'saute';
    return (
        <Box style={{ padding: '10px 12px', opacity: skipped ? .55 : 1, background: done ? K.greenSoft : '#fff', borderColor: done ? K.greenLine : t.status === 'en_cours' ? '#F5C77E' : K.line }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <KindIcon kind={t.kind} />
                <span style={{ flex: 1, minWidth: 0 }}>
                    <b style={{ display: 'block', fontSize: 14, color: K.navy, textDecoration: skipped ? 'line-through' : 'none' }}>{t.title}</b>
                    <small style={{ color: K.muted }}>
                        {t.start_time ? `${t.start_time.slice(0, 5)} – ${(t.end_time || '').slice(0, 5)} • ` : ''}{dur(t.minutes)}
                        {done && ` • ${tr('fait', 'done')}${t.minutes_spent ? ` ${tr('en', 'in')} ${dur(t.minutes_spent)}` : ''}${t.score != null ? ` • ${t.score}%` : ''}`}
                        {t.status === 'en_cours' && tr(' • en cours', ' • in progress')}{skipped && tr(' • passé', ' • skipped')}
                    </small>
                </span>
                {editable && <button onClick={() => setEdit(v => !v)} title={tr('Modifier', 'Edit')} style={{ border: 0, background: 'none', color: K.muted, cursor: 'pointer', fontSize: 15 }}><i className="fas fa-pen" /></button>}
            </div>
            {actions && <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 8 }}>{actions}</div>}
            {edit && (
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'flex-end', marginTop: 10, paddingTop: 10, borderTop: `1px solid ${K.line}` }}>
                    <label style={{ fontSize: 12 }}>{tr('Jour', 'Day')}<br /><input type="date" value={f.date} onChange={e => setF({ ...f, date: e.target.value })} style={inp} /></label>
                    <label style={{ fontSize: 12 }}>{tr('Heure', 'Time')}<br /><input type="time" value={f.start_time} onChange={e => setF({ ...f, start_time: e.target.value })} style={inp} /></label>
                    <label style={{ fontSize: 12 }}>{tr('Durée (min)', 'Duration (min)')}<br /><input type="number" min="5" max="600" step="5" value={f.minutes} onChange={e => setF({ ...f, minutes: Number(e.target.value) })} style={{ ...inp, width: 80 }} /></label>
                    <button onClick={() => { onChange({ date: f.date, start_time: f.start_time || null, end_time: f.start_time ? toHHMM(toMin(f.start_time) + f.minutes) : null, minutes: f.minutes }); setEdit(false); }} style={smallBtn(K.green)}>{tr('Enregistrer', 'Save')}</button>
                    {!done && <button onClick={() => { onChange({ status: skipped ? 'a_faire' : 'saute' }); setEdit(false); }} style={smallBtn('#9AA8B4')}>{skipped ? tr('Remettre', 'Restore') : tr('Passer cette tâche', 'Skip this task')}</button>}
                </div>
            )}
        </Box>
    );
}
const inp = { height: 34, borderRadius: 8, border: `1px solid ${K.line}`, padding: '0 8px', fontSize: 13 };
const smallBtn = (bg) => ({ height: 34, padding: '0 12px', borderRadius: 8, border: 0, background: bg, color: '#fff', fontWeight: 700, fontSize: 13, cursor: 'pointer' });

const byDay = (tasks) => {
    const m = new Map();
    [...tasks].sort((a, b) => (a.date + (a.start_time || '99')).localeCompare(b.date + (b.start_time || '99'))).forEach(t => { if (!m.has(t.date)) m.set(t.date, []); m.get(t.date).push(t); });
    return [...m.entries()];
};

/* ------------------------------ 1. Disponibilites + programme propose ------------------------------ */
export function ProgrammeSetup() {
    const [params] = useSearchParams();
    const navigate = useNavigate();
    // Que reviser : un semestre, tous les semestres, ou le BTS (menu deroulant, 07/12/2026).
    const [cible, setCible] = useState(params.get('mode') === 'bts' ? 'bts' : '');
    const mode = cible === 'bts' ? 'bts' : 'normale';
    const [src, setSrc] = useState(null);
    const [err, setErr] = useState('');
    const DEF = { 0: [{ debut: '18:00', fin: '20:00' }], 1: [{ debut: '18:00', fin: '20:00' }], 2: [{ debut: '18:00', fin: '20:00' }], 3: [{ debut: '18:00', fin: '20:00' }], 4: [{ debut: '18:00', fin: '20:00' }], 5: [{ debut: '09:00', fin: '12:00' }], 6: [] };
    const [parJour, setParJour] = useState(DEF);
    const [semaines, setSemaines] = useState(1);
    const [draft, setDraft] = useState(null);
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        setSrc(null); setErr('');
        api.get('/api/academic/programme/sources', { params: { mode } }).then(r => setSrc(r.data))
            .catch(e => setErr(e.response?.data?.message || tr('Impossible de préparer votre programme.', 'Unable to prepare your study plan.')));
    }, [mode]);

    const semestres = useMemo(() => [...new Set((src?.cours || []).map(c => c.semestre))].sort((a, b) => a - b), [src]);
    const semestre = /^S\d+$/.test(cible) ? Number(cible.slice(1)) : null;
    const total = Object.values(parJour).flat().reduce((t, c) => t + Math.max(0, toMin(c.fin) - toMin(c.debut)), 0);
    const setDay = (d, list) => setParJour(p => ({ ...p, [d]: list }));
    const generate = () => {
        const p = buildProgramme({ mode, cours: src.cours, sujets: src.sujets, dispo: { parJour, semaines, semestre }, now: src.now });
        if (!p.tasks.length) { toast.error(mode === 'bts' && !src.sujets.length ? tr("Aucune épreuve BTS ouverte pour l'instant : lisez d'abord les UE qui la composent.", 'No HND paper is open yet: first read the course units it covers.') : tr('Aucune tâche à placer : ajoutez des créneaux (au moins 15 minutes).', 'No task to schedule: add time slots (at least 15 minutes).')); return; }
        setDraft(p);
    };
    const save = async () => {
        setSaving(true);
        try {
            const tasks = draft.tasks.filter(t => t.status !== 'saute').map(({ file_path, correction_path, status, ...t }) => t);
            await api.post('/api/academic/programme', { mode, disponibilites: { parJour, semaines, semestre }, start_date: draft.start_date, end_date: draft.end_date, tasks });
            toast.success(tr('Programme enregistré. Bon courage !', 'Study plan saved. Good luck!'));
            navigate(`/parcours/programme-revision?mode=${mode}`, { replace: true });
        } catch (e) { toast.error(e.response?.data?.message || tr("Impossible d'enregistrer le programme.", 'Unable to save the study plan.')); }
        finally { setSaving(false); }
    };
    const title = mode === 'bts' ? tr('Programme BTS', 'HND Plan') : tr('Programme de révision', 'Study plan');

    if (draft) {
        const tot = draft.tasks.filter(t => t.status !== 'saute').reduce((t, x) => t + x.minutes, 0);
        return (
            <AppShell>
                <AppTitle title={tr('Votre programme proposé', 'Your suggested plan')} sub={`${title} • ${dateLabel(draft.start_date)} → ${dateLabel(draft.end_date)}`} onBack={() => setDraft(null)} />
                <Tip icon="fa-wand-magic-sparkles" tone="blue">
                    {isEn()
                        ? <>Default plan: <b>{draft.tasks.length} tasks</b>, {dur(tot)} in total. Edit a task with <i className="fas fa-pen" /> (day, time, duration) or skip it, then confirm.</>
                        : <>Programme par défaut : <b>{draft.tasks.length} tâches</b>, {dur(tot)} au total. Modifiez une tâche avec <i className="fas fa-pen" /> (jour, heure, durée) ou passez-la, puis validez.</>}
                    {draft.reste > 0 && (isEn()
                        ? <> {draft.reste} task{draft.reste > 1 ? 's' : ''} left for a next plan.</>
                        : <> Il reste {draft.reste} tâche{draft.reste > 1 ? 's' : ''} pour un prochain programme.</>)}
                </Tip>
                {byDay(draft.tasks).map(([d, list]) => (
                    <div key={d} style={{ marginTop: 14 }}>
                        <b style={{ display: 'block', fontSize: 14.5, margin: '0 2px 8px' }}>{dateLabel(d)} <small style={{ color: K.muted }}>• {dur(list.reduce((t, x) => t + (x.status === 'saute' ? 0 : x.minutes), 0))}</small></b>
                        <div style={{ display: 'grid', gap: 8 }}>
                            {list.map(t => <TaskRow key={`${t.title}-${t.date}-${t.start_time}`} t={t} editable onChange={(ch) => setDraft(p => ({ ...p, tasks: p.tasks.map(x => (x === t ? { ...x, ...ch } : x)) }))} />)}
                        </div>
                    </div>
                ))}
                <div style={{ display: 'grid', gap: 10, marginTop: 16 }}>
                    <GreenButton disabled={saving} onClick={save}>{saving ? tr('Enregistrement…', 'Saving…') : tr('Valider et commencer', 'Confirm and start')} <i className="fas fa-check" /></GreenButton>
                    <GhostButton onClick={() => setDraft(null)}>{tr('Changer mes créneaux', 'Change my time slots')}</GhostButton>
                </div>
            </AppShell>
        );
    }

    return (
        <AppShell>
            <AppTitle title={title} sub={tr('Que révisez-vous, et quand ?', 'What are you revising, and when?')} onBack={() => navigate('/parcours/revision')} />
            <b style={{ display: 'block', fontSize: 15, margin: '4px 2px 8px' }}>{tr('Je révise', 'I am revising')}</b>
            <select value={cible} onChange={e => setCible(e.target.value)} style={{ width: '100%', height: 48, borderRadius: 12, border: `1.5px solid ${K.green}`, padding: '0 12px', fontSize: 15, fontWeight: 700, color: K.navy, background: '#fff' }}>
                <option value="">{tr('Tous mes semestres', 'All my semesters')}</option>
                {semestres.map(x => <option key={x} value={`S${x}`}>{tr('Semestre', 'Semester')} {x}</option>)}
                <option value="bts">{tr('BTS (épreuves ouvertes)', 'HND (open papers)')}</option>
            </select>
            {err && <Box style={{ padding: 20, textAlign: 'center', color: K.muted, marginTop: 12 }}>{err}</Box>}
            {!err && !src && <Loading />}
            {src && (
                <>
                    {src.actif && <div style={{ marginTop: 12 }}><Tip icon="fa-circle-info" tone="yellow">{tr("Vous avez déjà un programme en cours. Le nouveau le remplacera (l'ancien reste dans votre historique).", 'You already have a plan in progress. The new one will replace it (the old one stays in your history).')} <Link to={`/parcours/programme-revision?mode=${mode}`} style={{ color: K.green, fontWeight: 700 }}>{tr('Voir le programme en cours', 'View the current plan')}</Link></Tip></div>}
                    {mode === 'bts' && <small style={{ display: 'block', color: K.muted, margin: '6px 2px 0' }}>{src.sujets.filter(x => !x.fait).length} {tr('sujets types à traiter dans les épreuves déjà ouvertes, en alternance avec la révision de vos cours.', 'mock papers to complete in the papers already open, alternating with revision of your courses.')}</small>}
                    <b style={{ display: 'block', fontSize: 15, margin: '16px 2px 4px' }}>{tr('Mes créneaux', 'My time slots')}</b>
                    <small style={{ display: 'block', color: K.muted, margin: '0 2px 8px' }}>{dur(total)} {tr('par semaine', 'per week')}</small>
                    <div style={{ display: 'grid', gap: 8 }}>
                        {JOURS_LONG().map((j, d) => {
                            const list = parJour[d] || [];
                            return (
                                <Box key={j} style={{ padding: '10px 12px' }}>
                                    {/* Jour + bouton d'ajout sur une ligne, creneaux en dessous : lisible sur petit ecran (07/12/2026). */}
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                        <b style={{ flex: 1, fontSize: 14.5, color: list.length ? K.navy : K.muted }}>{j}{!list.length && <small style={{ fontWeight: 400 }}>{tr(' • pas de révision', ' • no revision')}</small>}</b>
                                        {list.length < 3 && <button onClick={() => setDay(d, [...list, list.length ? { debut: '20:00', fin: '21:00' } : { debut: '18:00', fin: '20:00' }])} style={{ border: `1px solid ${K.greenLine}`, background: K.greenSoft, color: K.green, borderRadius: 10, height: 34, padding: '0 10px', cursor: 'pointer', fontWeight: 700, fontSize: 13, flexShrink: 0 }}><i className="fas fa-plus" /> {tr('Créneau', 'Slot')}</button>}
                                    </div>
                                    {list.map((c, i) => (
                                        <div key={i} style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) auto minmax(0,1fr) 36px', alignItems: 'center', gap: 6, marginTop: 8 }}>
                                            <input type="time" value={c.debut} onChange={e => setDay(d, list.map((x, k) => (k === i ? { ...x, debut: e.target.value } : x)))} style={{ ...inp, width: '100%', minWidth: 0, boxSizing: 'border-box' }} />
                                            <span style={{ fontSize: 13 }}>{tr('à', 'to')}</span>
                                            <input type="time" value={c.fin} onChange={e => setDay(d, list.map((x, k) => (k === i ? { ...x, fin: e.target.value } : x)))} style={{ ...inp, width: '100%', minWidth: 0, boxSizing: 'border-box' }} />
                                            <button onClick={() => setDay(d, list.filter((_, k) => k !== i))} aria-label={tr('Retirer ce créneau', 'Remove this slot')} style={{ border: 0, background: 'none', color: '#DC2626', cursor: 'pointer', height: 34 }}><i className="fas fa-trash" /></button>
                                        </div>
                                    ))}
                                </Box>
                            );
                        })}
                    </div>
                    <b style={{ display: 'block', fontSize: 15, margin: '14px 2px 8px' }}>{tr('Durée du programme', 'Plan duration')}</b>
                    <Pills items={[[1, tr('1 semaine', '1 week')], [2, tr('2 semaines', '2 weeks')]]} value={semaines} onChange={setSemaines} />
                    <div style={{ marginTop: 16 }}>
                        <GreenButton disabled={!total} onClick={generate}>{tr('Proposer mon programme', 'Suggest my plan')} <i className="fas fa-arrow-right" /></GreenButton>
                    </div>
                    <p style={{ fontSize: 12.5, color: K.muted, textAlign: 'center', marginTop: 10 }}>
                        {isEn()
                            ? <>The plan first schedules the <b>reading</b> of chapters not yet read, then the <b>exercises</b> of chapters already read{mode === 'bts' ? <>, alternating with <b>BTS mock papers</b></> : ''}. You can edit everything.</>
                            : <>Le programme met d'abord la <b>lecture</b> des chapitres pas encore lus, puis les <b>exercices</b> des chapitres lus{mode === 'bts' ? <>, en alternance avec des <b>sujets types BTS</b></> : ''}. Vous pourrez tout modifier.</>}
                    </p>
                </>
            )}
        </AppShell>
    );
}

/* ------------------------------ 2. Programme en cours (detail) ------------------------------ */
function useProgramme(mode) {
    const [data, setData] = useState(null);
    const load = () => api.get('/api/academic/programme', { params: { mode } }).then(r => setData(r.data.actif || false)).catch(() => setData(false));
    useEffect(() => { load(); }, [mode]);
    return [data, setData, load];
}

export function ProgrammeView() {
    const [params] = useSearchParams();
    const navigate = useNavigate();
    const mode = params.get('mode') === 'bts' ? 'bts' : 'normale';
    const [data, setData] = useProgramme(mode);
    const [tab, setTab] = useState('jour');
    const today = ymd(new Date());
    const days = useMemo(() => (data ? byDay(data.tasks) : []), [data]);
    const [sel, setSel] = useState(null);
    useEffect(() => { if (days.length && !sel) setSel((days.find(([d]) => d >= today) || days[days.length - 1])[0]); }, [days]);

    useEffect(() => { if (data === false) navigate(`/parcours/programme-revision/nouveau?mode=${mode}`, { replace: true }); }, [data]);
    if (!data) return <AppShell><AppTitle title={tr('Mon programme', 'My plan')} /><Loading /></AppShell>;

    const patch = (t, body) => api.patch(`/api/academic/programme/tasks/${t.id}`, body)
        .then(r => setData(d => ({ ...d, tasks: d.tasks.map(x => (x.id === t.id ? r.data.task : x)) }))).catch(() => toast.error(tr('Modification impossible.', 'Unable to edit.')));
    const set = (task) => setData(d => ({ ...d, tasks: d.tasks.map(x => (x.id === task.id ? task : x)) }));
    const start = async (t) => {
        const r = await api.post(`/api/academic/programme/tasks/${t.id}/start`).catch(() => null);
        if (r) set(r.data.task);
        const ue = t.ue_id ? `ue=${t.ue_id}` : '';
        if (t.kind === 'lecture') navigate(`/cours/${t.document_id}/revision?${ue}&c=${t.chapter_index || 0}`);
        else if (t.kind === 'exercices') navigate(`/parcours/exercices/${t.document_id}?c=${t.chapter_index || 0}&t=${encodeURIComponent(t.chapter_title || '')}&${ue}`);
        else if (t.kind === 'revision') navigate(`/parcours/revision/quiz?mode=normale&ue=${t.ue_id}`);
        else if (t.kind === 'sujet_bts' && t.file_path) window.open(fileUrl(t.file_path), '_blank', 'noopener');
        else if (t.kind === 'sujet_cnoenc') navigate(`/parcours/preparation-bts/sujet/${t.exam_id}`);
    };
    const done = (t) => api.post(`/api/academic/programme/tasks/${t.id}/done`).then(r => { set(r.data.task); toast.success(tr('Tâche terminée !', 'Task completed!')); }).catch(() => toast.error(tr('Impossible pour le moment.', 'Not possible right now.')));

    const all = data.tasks.filter(t => t.status !== 'saute');
    const fait = all.filter(t => t.status === 'termine');
    const pct = all.length ? Math.round(100 * fait.length / all.length) : 0;
    const list = (days.find(([d]) => d === sel) || [null, []])[1];
    const history = [...data.tasks].filter(t => t.status === 'termine').sort((a, b) => String(b.completed_at).localeCompare(String(a.completed_at)));
    const p = data.programme;

    const actions = (t) => (t.status === 'termine' || t.status === 'saute' ? null : [
        <button key="go" onClick={() => start(t)} style={smallBtn(K.blue)}><i className="fas fa-play" /> {t.status === 'en_cours' ? tr('Continuer', 'Continue') : tr('Commencer', 'Start')}</button>,
        <button key="ok" onClick={() => done(t)} style={smallBtn(K.green)}><i className="fas fa-check" /> {tr('Terminé', 'Done')}</button>,
        t.kind === 'sujet_bts' && t.correction_path ? <a key="c" href={fileUrl(t.correction_path)} target="_blank" rel="noreferrer" style={{ ...smallBtn(K.purple), display: 'inline-flex', alignItems: 'center', textDecoration: 'none' }}>{tr('Corrigé', 'Solution')}</a> : null,
    ]);

    return (
        <AppShell>
            <AppTitle title={mode === 'bts' ? tr('Mon programme BTS', 'My HND plan') : tr('Mon programme de révision', 'My study plan')} sub={`${dateLabel(String(p.start_date).slice(0, 10))} → ${dateLabel(String(p.end_date).slice(0, 10))}`} onBack={() => navigate('/parcours/revision')} />
            <Box style={{ padding: 14, display: 'flex', alignItems: 'center', gap: 14 }}>
                <Ring pct={pct} size={72} stroke={8}><b style={{ fontSize: 16 }}>{pct}%</b></Ring>
                <span style={{ flex: 1 }}>
                    <b style={{ display: 'block' }}>{fait.length} / {all.length} {tr('tâches faites', 'tasks done')}</b>
                    <small style={{ color: K.muted }}>{dur(fait.reduce((t, x) => t + (x.minutes_spent || 0), 0))} {tr('de travail sur', 'of work out of')} {dur(all.reduce((t, x) => t + x.minutes, 0))} {tr('prévues', 'planned')}</small>
                </span>
                <button onClick={() => navigate(`/parcours/programme-revision/progression?mode=${mode}`)} style={{ ...smallBtn(K.navy), height: 40 }}><i className="fas fa-chart-column" /> {tr('Progression', 'Progress')}</button>
            </Box>
            <div style={{ margin: '12px 0' }}><Pills items={[['jour', tr('Programme', 'Plan')], ['detail', tr('Détail', 'Details')]]} value={tab} onChange={setTab} /></div>

            {tab === 'jour' && (
                <>
                    <div style={{ display: 'flex', gap: 6, overflowX: 'auto', paddingBottom: 4 }}>
                        {days.map(([d, l]) => {
                            const on = d === sel, ok = l.filter(t => t.status !== 'saute').every(t => t.status === 'termine');
                            const dt = new Date(`${d}T12:00:00`);
                            return (
                                <button key={d} onClick={() => setSel(d)} style={{ minWidth: 58, padding: '8px 6px', borderRadius: 12, cursor: 'pointer', border: `1.5px solid ${on ? K.green : K.line}`, background: on ? K.green : ok ? K.greenSoft : '#fff', color: on ? '#fff' : K.text }}>
                                    <small style={{ display: 'block', fontWeight: 600 }}>{d === today ? tr('Auj.', 'Today') : JOURS()[dayIdx(dt)]}</small>
                                    <b style={{ fontSize: 16 }}>{dt.getDate()}</b>
                                    {ok && <i className="fas fa-check" style={{ display: 'block', fontSize: 10 }} />}
                                </button>
                            );
                        })}
                    </div>
                    <b style={{ display: 'block', fontSize: 15, margin: '12px 2px 8px' }}>{sel && dateLabel(sel)}</b>
                    <div style={{ display: 'grid', gap: 8 }}>
                        {list.map(t => <TaskRow key={t.id} t={t} editable={t.status !== 'termine'} onChange={(b) => patch(t, b)} actions={actions(t)} />)}
                    </div>
                    <div style={{ marginTop: 12 }}><Tip icon="fa-circle-info" tone="blue">{tr("Vous pouvez finir une tâche avant l'heure prévue : la lecture et les exercices se cochent tout seuls quand vous terminez le chapitre ou ses exercices.", 'You can finish a task before its scheduled time: reading and exercises are ticked off automatically when you finish the chapter or its exercises.')}</Tip></div>
                </>
            )}

            {tab === 'detail' && (
                history.length ? (
                    <div style={{ display: 'grid', gap: 8 }}>
                        {history.map(t => <TaskRow key={t.id} t={t} />)}
                    </div>
                ) : <Box style={{ padding: 20, textAlign: 'center', color: K.muted, fontSize: 14 }}>{tr('Aucune tâche terminée pour le moment.', 'No completed tasks yet.')}</Box>
            )}

            <div style={{ display: 'grid', gap: 10, marginTop: 16 }}>
                <GhostButton onClick={() => navigate(`/parcours/programme-revision/nouveau?mode=${mode}`)}><i className="fas fa-sliders" /> {tr('Refaire mon programme (nouvelles disponibilités)', 'Redo my plan (new availability)')}</GhostButton>
                {mode === 'bts'
                    ? <Link to="/session-bts/sujets" style={{ textAlign: 'center', color: K.green, fontWeight: 700, fontSize: 14 }}>{tr('Tous les sujets BTS', 'All HND papers')}</Link>
                    : <Link to="/parcours/revision/normale" style={{ textAlign: 'center', color: K.green, fontWeight: 700, fontSize: 14 }}>{tr("Révision libre : quiz sur ce que j'ai lu", 'Free revision: quiz on what I have read')}</Link>}
            </div>
        </AppShell>
    );
}

/* ------------------------------ 3. Progression du programme ------------------------------ */
export function ProgrammeProgression() {
    const [params] = useSearchParams();
    const navigate = useNavigate();
    const mode = params.get('mode') === 'bts' ? 'bts' : 'normale';
    const [data] = useProgramme(mode);
    if (data === null) return <AppShell><AppTitle title={tr('Progression du programme', 'Plan progress')} /><Loading /></AppShell>;
    if (!data) return <AppShell><AppTitle title={tr('Progression du programme', 'Plan progress')} /><Box style={{ padding: 20, textAlign: 'center', color: K.muted }}>{tr('Aucun programme en cours.', 'No plan in progress.')}</Box></AppShell>;

    const all = data.tasks.filter(t => t.status !== 'saute');
    const fait = all.filter(t => t.status === 'termine');
    const prevu = all.reduce((t, x) => t + x.minutes, 0);
    const passe = fait.reduce((t, x) => t + (x.minutes_spent || 0), 0);
    const days = byDay(all);
    const max = Math.max(60, ...days.map(([, l]) => l.reduce((t, x) => t + x.minutes, 0)));
    const scores = fait.filter(t => t.score != null).map(t => t.score);
    return (
        <AppShell>
            <AppTitle title={tr('Progression du programme', 'Plan progress')} sub={mode === 'bts' ? tr('Programme BTS', 'HND Plan') : tr('Programme de révision', 'Study plan')} onBack={() => navigate(`/parcours/programme-revision?mode=${mode}`)} />
            <Box style={{ display: 'flex', justifyContent: 'space-around', padding: 16 }}>
                {[[tr('Tâches faites', 'Tasks done'), all.length ? Math.round(100 * fait.length / all.length) : 0, K.green, `${fait.length}/${all.length}`],
                  [tr('Temps', 'Time'), prevu ? Math.min(100, Math.round(100 * passe / prevu)) : 0, K.blue, `${dur(passe)} / ${dur(prevu)}`],
                  [tr('Exercices', 'Exercises'), scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : 0, '#EA580C', scores.length ? tr('moyenne', 'average') : '—']].map(([l, v, c, s]) => (
                    <span key={l} style={{ textAlign: 'center' }}>
                        <Ring pct={v} size={84} stroke={9} color={c}><b style={{ fontSize: 17 }}>{v}%</b></Ring>
                        <small style={{ display: 'block', marginTop: 4, fontWeight: 700 }}>{l}</small>
                        <small style={{ color: K.muted }}>{s}</small>
                    </span>
                ))}
            </Box>
            <Box style={{ padding: 16, marginTop: 12 }}>
                <b style={{ fontSize: 15 }}><i className="fas fa-chart-column" style={{ color: K.blue }} /> {tr('Temps par jour', 'Time per day')}</b>
                <small style={{ display: 'block', color: K.muted }}>{tr('Gris : prévu • vert : fait', 'Grey: planned • green: done')}</small>
                <div style={{ display: 'flex', alignItems: 'flex-end', gap: 8, height: 170, marginTop: 10, overflowX: 'auto' }}>
                    {days.map(([d, l]) => {
                        const pv = l.reduce((t, x) => t + x.minutes, 0);
                        const fv = l.filter(x => x.status === 'termine').reduce((t, x) => t + x.minutes, 0);
                        const dt = new Date(`${d}T12:00:00`);
                        return (
                            <div key={d} title={`${dateLabel(d)}${tr(' : ', ': ')}${dur(fv)} ${tr('fait sur', 'done out of')} ${dur(pv)}`} style={{ flex: '1 0 40px', maxWidth: 70, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
                                <small style={{ fontSize: 10.5, fontWeight: 700 }}>{pv ? Math.round(100 * fv / pv) : 0}%</small>
                                <div style={{ width: '100%', height: 120, display: 'flex', alignItems: 'flex-end' }}>
                                    <div style={{ width: '100%', height: `${100 * pv / max}%`, background: '#E3E9EE', borderRadius: 8, display: 'flex', alignItems: 'flex-end', overflow: 'hidden' }}>
                                        <div style={{ width: '100%', height: `${pv ? 100 * fv / pv : 0}%`, background: K.green, borderRadius: 8 }} />
                                    </div>
                                </div>
                                <small style={{ fontSize: 10.5, color: K.muted }}>{JOURS()[dayIdx(dt)]} {dt.getDate()}</small>
                            </div>
                        );
                    })}
                </div>
            </Box>
            <Box style={{ padding: 16, marginTop: 12 }}>
                <b style={{ fontSize: 15 }}>{tr('Par type de tâche', 'By task type')}</b>
                {Object.entries(KIND).map(([k, [, icon, color]]) => {
                    const label = KIND_LABELS()[k];
                    const l = all.filter(t => t.kind === k);
                    if (!l.length) return null;
                    const f = l.filter(t => t.status === 'termine').length;
                    return (
                        <div key={k} style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 10 }}>
                            <i className={`fas ${icon}`} style={{ color, width: 20 }} />
                            <span style={{ flex: 1 }}><span style={{ display: 'flex', fontSize: 13.5 }}><span style={{ flex: 1 }}>{label}</span><b>{f}/{l.length}</b></span><Bar pct={100 * f / l.length} color={color} /></span>
                        </div>
                    );
                })}
            </Box>
        </AppShell>
    );
}
