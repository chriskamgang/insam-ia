// Ma progression (maquette de Shalom du 27/11/2026, 10:07, completee par les autres versions).
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api';
import { tr, isEn } from '../i18n';
import { AppShell, AppTitle, Box, Bar, Ring, K, levelAccess, semText } from '../components/v2/app';
import { useAuth } from '../context/AuthContext';

const ROWS = () => [
    { k: 'cours', title: tr('Cours', 'Courses'), icon: 'fa-book-open', color: K.blue, bg: '#E9F0FE', pill: '#DCE7FD', sub: (d) => isEn() ? `${d.chapitres_lus ?? 0} chapter${(d.chapitres_lus ?? 0) > 1 ? 's' : ''} read • ${d.done} / ${d.total} courses completed` : `${d.chapitres_lus ?? 0} chapitre${(d.chapitres_lus ?? 0) > 1 ? 's' : ''} lu${(d.chapitres_lus ?? 0) > 1 ? 's' : ''} • ${d.done} / ${d.total} cours terminés`, to: '/parcours/semestres' },
    { k: 'exercices', title: tr('Exercices', 'Exercises'), icon: 'fa-file-circle-check', color: '#10B981', bg: '#E5F7EF', pill: '#D3F2E4', sub: () => tr('Exercices pratiques', 'Practice exercises'), to: '/quiz' },
];

const hours = (s) => {
    const h = Math.floor(s / 3600), m = Math.round((s % 3600) / 60);
    return h ? `${h}h ${String(m).padStart(2, '0')}min` : `${m} min`;
};

/** Evolution en batons : score moyen par semaine (6 dernieres semaines). */
function Evolution({ points }) {
    if (!points.some(p => p.pct !== null)) return <div style={{ fontSize: 13, color: K.muted, padding: '18px 0' }}>{tr('Faites un quiz pour voir votre évolution.', 'Take a quiz to see your progress.')}</div>;
    return <Batons items={points.map((p, i) => ({ key: i, label: i === points.length - 1 ? tr('Cette sem.', 'This wk') : `S-${points.length - 1 - i}`, pct: p.pct ?? 0, empty: p.pct === null }))} height={110} />;
}

/** Graphique en batons (une colonne par element). */
function Batons({ items, height = 140, onClick }) {
    return (
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: 8, height: height + 46, padding: '14px 2px 2px', overflowX: 'auto' }}>
            {items.map(x => (
                <div key={x.key} onClick={onClick ? () => onClick(x) : undefined} title={x.title || x.label}
                    style={{ flex: '1 0 44px', maxWidth: 86, padding: 3, borderRadius: 10, outline: x.active ? `2px solid ${K.green}` : 'none', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, cursor: onClick ? 'pointer' : 'default' }}>
                    <small style={{ fontSize: 11, fontWeight: 700, color: x.empty ? K.muted : K.text }}>{x.empty ? '–' : `${x.pct}%`}</small>
                    <div style={{ width: '100%', height, borderRadius: 8, background: '#EEF2F5', display: 'flex', alignItems: 'flex-end', overflow: 'hidden' }}>
                        <div style={{ width: '100%', height: `${Math.max(x.pct > 0 ? 4 : 0, x.pct)}%`, borderRadius: 8, background: x.pct >= 100 ? K.green : x.pct >= 50 ? '#10B981' : K.blue, transition: 'height .6s' }} />
                    </div>
                    <small style={{ fontSize: 10.5, color: K.muted, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '100%' }}>{x.label}</small>
                </div>
            ))}
        </div>
    );
}

/** Barre horizontale : nom complet lisible, puis la barre (07/12/2026 : les intitules coupes etaient illisibles). */
function Ligne({ titre, sous, pct, color = K.blue, onClick }) {
    return (
        <div onClick={onClick} style={{ padding: '10px 0', borderTop: `1px solid ${K.line}`, cursor: onClick ? 'pointer' : 'default' }}>
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                <span style={{ flex: 1, minWidth: 0, fontSize: 14, fontWeight: 600, color: K.navy, lineHeight: 1.35 }}>{titre}</span>
                <b style={{ fontSize: 14, color: pct >= 100 ? K.green : K.text }}>{pct}%</b>
            </div>
            <div style={{ margin: '6px 0 4px' }}><Bar pct={pct} color={pct >= 100 ? K.green : color} /></div>
            {sous && <small style={{ color: K.muted }}>{sous}</small>}
        </div>
    );
}

/** Progression par semestre (batons, + BTS), puis detail du semestre choisi (cours) ou du BTS. */
function ParSemestre({ cours, current, bts }) {
    const navigate = useNavigate();
    const sems = [...new Set(cours.map(c => c.semestre))].sort((a, b) => a - b);
    const avg = (l) => (l.length ? Math.round(l.reduce((t, c) => t + c.progress, 0) / l.length) : 0);
    const started = sems.find(x => cours.some(c => c.semestre === x && c.progress > 0));
    const [sel, setSel] = useState(sems.includes(current) ? current : started || sems[0]);
    const list = cours.filter(c => c.semestre === sel);
    const items = sems.map(x => ({ key: x, id: x, label: `${tr('Semestre', 'Semester')} ${x}`, pct: avg(cours.filter(c => c.semestre === x)), active: x === sel }));
    if (bts) items.push({ key: 'bts', id: 'bts', label: 'BTS', pct: bts.pct, active: sel === 'bts' });
    return (
        <Box style={{ padding: 16, marginTop: 14 }}>
            <b style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 16 }}><i className="fas fa-chart-column" style={{ color: K.blue }} /> {tr('Progression par semestre', 'Progress by semester')}</b>
            <small style={{ color: K.muted }}>{tr('Chapitres lus • touchez un semestre (ou BTS) pour voir le détail', 'Chapters read • tap a semester (or HND) to see the details')}</small>
            <Batons items={items} height={110} onClick={(x) => setSel(x.id)} />
            <div style={{ borderTop: `1px solid ${K.line}`, marginTop: 10, paddingTop: 12 }}>
                {sel === 'bts' && bts ? (
                    <>
                        <b style={{ fontSize: 15 }}>{tr('Préparation BTS', 'HND Preparation')}</b>
                        <Ligne titre={tr('Cours BTS (cours des épreuves) commencés', 'HND courses (paper courses) started')} sous={`${bts.cours_lus} / ${bts.cours_total} ${tr('épreuves', 'papers')}`} pct={bts.cours_total ? Math.round(100 * bts.cours_lus / bts.cours_total) : 0} color={K.purple} onClick={() => navigate('/parcours/preparation-bts')} />
                        <Ligne titre={tr('Épreuves types BTS traitées', 'HND mock papers completed')} sous={`${bts.types_faits} / ${bts.types_total} ${tr('sujets types corrigés', 'mock papers marked')}`} pct={bts.types_total ? Math.round(100 * bts.types_faits / bts.types_total) : 0} color={K.purple} onClick={() => navigate('/parcours/preparation-bts')} />
                        <Ligne titre={tr('Anciens sujets BTS traités', 'Past HND papers completed')} sous={`${bts.anciens_faits} / ${bts.anciens_total} ${tr('anciens sujets', 'past papers')}`} pct={bts.anciens_total ? Math.round(100 * bts.anciens_faits / bts.anciens_total) : 0} color="#B45309" onClick={() => navigate('/session-bts/sujets')} />
                    </>
                ) : (
                    <>
                        <b style={{ fontSize: 15 }}>{tr('Semestre', 'Semester')} {sel}{tr(' : progression par cours', ': progress by course')}</b>
                        {list.map(c => (
                            <Ligne key={c.id} titre={c.nom} pct={c.progress}
                                sous={isEn() ? `${c.chapters_done || 0} / ${c.chapters || '?'} chapters read • ${c.exercices || 0} exercise${(c.exercices || 0) > 1 ? 's' : ''} completed` : `${c.chapters_done || 0} / ${c.chapters || '?'} chapitres lus • ${c.exercices || 0} exercice${(c.exercices || 0) > 1 ? 's' : ''} traité${(c.exercices || 0) > 1 ? 's' : ''}`} />
                        ))}
                    </>
                )}
            </div>
        </Box>
    );
}

export default function MaProgression() {
    const navigate = useNavigate();
    const { user } = useAuth();
    const acc = levelAccess(user);
    const [d, setD] = useState(null);
    const [sem, setSem] = useState('');
    const [base, setBase] = useState(null); // donnees « tous semestres » (graphiques, BTS)
    useEffect(() => {
        api.get('/api/academic/progression', { params: sem ? { semestre: sem } : {} }).then(r => { setD(r.data); if (!sem) setBase(r.data); }).catch(() => setD(false));
    }, [sem]);

    if (d === null) return <AppShell><AppTitle title={tr('Ma progression', 'My progress')} sub={tr('Suivez votre évolution en temps réel', 'Track your progress in real time')} /><div style={{ textAlign: 'center', padding: 40, color: K.muted }}><i className="fas fa-spinner fa-spin" /> {tr('Chargement…', 'Loading…')}</div></AppShell>;
    if (d === false) return <AppShell><AppTitle title={tr('Ma progression', 'My progress')} /><Box style={{ padding: 22, textAlign: 'center', color: K.muted }}>{tr('Impossible de charger votre progression.', 'Unable to load your progress.')}</Box></AppShell>;

    return (
        <AppShell>
            <AppTitle title={tr('Ma progression', 'My progress')} sub={tr('Suivez votre évolution en temps réel', 'Track your progress in real time')} right={
                <select value={sem} onChange={e => setSem(e.target.value)} aria-label={tr('Semestre', 'Semester')} style={{ width: 'auto', maxWidth: 170, flexShrink: 0, height: 38, padding: '0 8px', borderRadius: 12, background: '#fff', border: `1px solid ${K.line}`, fontSize: 13, fontWeight: 700, color: K.navy }}>
                    <option value="">{tr('Tous les semestres', 'All semesters')}</option>
                    {(base?.semestres || d.semestres || []).map(x => <option key={x} value={x}>{tr('Semestre', 'Semester')} {x}</option>)}
                </select>
            } />

            <div style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '18px 16px', borderRadius: 18, color: '#fff', background: `linear-gradient(135deg, ${K.navy}, #1B3766)` }}>
                <i className="fas fa-trophy" style={{ fontSize: 46, color: K.gold }} />
                <span style={{ width: 1, alignSelf: 'stretch', background: 'rgba(255,255,255,.2)' }} />
                <span style={{ flex: 1, minWidth: 0 }}>
                    <span style={{ fontSize: 13, opacity: .9 }}>{tr('Niveau actuel', 'Current level')}</span>
                    <b style={{ display: 'block', fontSize: 24, color: K.gold, margin: '2px 0' }}>{d.level}</b>
                    <span style={{ fontSize: 12.5, opacity: .9 }}>{d.message}</span>
                </span>
                <Ring pct={d.global} size={88} stroke={8} color={K.gold} track="rgba(255,255,255,.18)">
                    <b style={{ display: 'block', fontSize: 20, color: '#fff' }}>{d.global}%</b>
                    <span style={{ fontSize: 11, color: '#fff', opacity: .85 }}>{tr('Global', 'Overall')}</span>
                </Ring>
            </div>

            <div className="student-grid" style={{ marginTop: 22 }}>
                {ROWS().map(r => {
                    const x = d[r.k];
                    return (
                        <Box key={r.k} style={{ display: 'flex', alignItems: 'center', gap: 14, padding: 14 }}>
                            <span style={{ width: 52, height: 52, borderRadius: 14, background: r.bg, color: r.color, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22, flexShrink: 0 }}>
                                <i className={`fas ${r.icon}`} />
                            </span>
                            <span style={{ flex: 1, minWidth: 0 }}>
                                <b style={{ display: 'block', fontSize: 16 }}>{r.title}</b>
                                <span style={{ display: 'block', fontSize: 12.5, color: K.muted, margin: '2px 0 8px' }}>{r.sub(x)}</span>
                                <Bar pct={x.pct} color={r.color} />
                            </span>
                            <span style={{ textAlign: 'center', flexShrink: 0 }}>
                                <span style={{ display: 'inline-block', padding: '4px 10px', borderRadius: 999, background: r.pill, color: K.text, fontWeight: 800, fontSize: 14 }}>{x.pct}%</span>
                                <small style={{ display: 'block', color: K.muted, marginTop: 4 }}>{x.done} / {x.total}</small>
                            </span>
                        </Box>
                    );
                })}
            </div>

            {(base || d).par_cours?.length > 0 && <ParSemestre key={sem} cours={(base || d).par_cours} current={Number(sem) || Number(user?.semestre) || null} bts={(base || d).bts} />}

            <Box style={{ padding: 16, marginTop: 14 }}>
                <b style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 16 }}><i className="fas fa-chart-simple" style={{ color: K.blue }} /> {tr('Récapitulatif', 'Summary')}</b>
                <div className="mp-recap" style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', marginTop: 12, textAlign: 'center', rowGap: 14 }}>
                    {[
                        ['fa-book-open', K.blue, d.recap.cours_termines, tr('Cours terminés', 'Courses completed')],
                        ['fa-graduation-cap', K.purple, (base || d).bts ? `${(base || d).bts.cours_lus}/${(base || d).bts.cours_total}` : '—', tr('Cours BTS', 'HND courses')],
                        ['fa-file-signature', K.purple, (base || d).bts ? `${(base || d).bts.types_faits}/${(base || d).bts.types_total}` : '—', tr('Épreuves types BTS', 'HND mock papers')],
                        ['fa-box-archive', '#B45309', (base || d).bts ? `${(base || d).bts.anciens_faits}/${(base || d).bts.anciens_total}` : '—', tr('Anciens sujets BTS', 'Past HND papers')],
                    ].map(([icon, color, v, l], i) => (
                        <span key={l} style={{ borderLeft: i % 2 || i === 2 ? `1px solid ${K.line}` : 0 }}>
                            <i className={`fas ${icon}`} style={{ fontSize: 20, color }} />
                            <b style={{ display: 'block', fontSize: 22, margin: '4px 0' }}>{v}</b>
                            <small style={{ color: K.muted, fontSize: 12 }}>{l}</small>
                        </span>
                    ))}
                </div>
                <style>{'@media (max-width: 560px) { .mp-recap { grid-template-columns: repeat(2, 1fr) !important; } }'}</style>
            </Box>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginTop: 10 }}>
                <Box style={{ padding: 14, textAlign: 'center' }}>
                    <i className="fas fa-chart-simple" style={{ fontSize: 20, color: K.green }} />
                    <small style={{ display: 'block', color: K.muted, marginTop: 4 }}>{tr('Temps total', 'Total time')}</small>
                    <b style={{ fontSize: 18 }}>{hours(d.time_seconds)}</b>
                </Box>
                <Box style={{ padding: 14 }}>
                    <i className="fas fa-clipboard-list" style={{ fontSize: 20, color: K.blue }} />
                    <small style={{ display: 'block', color: K.muted, marginTop: 4 }}>{tr('Prochaine étape', 'Next step')}</small>
                    <b style={{ display: 'block', fontSize: 13, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{d.next ? `${tr('Réviser', 'Revise')}${tr(' : ', ': ')}${d.next.title}` : tr('Tout est terminé 🎉', 'All done 🎉')}</b>
                </Box>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 14, padding: 16, marginTop: 14, borderRadius: 18, background: '#FFF6DD', border: '1px solid #F6E3A6' }}>
                <span style={{ width: 44, height: 44, borderRadius: '50%', background: '#FFE9A8', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <i className="fas fa-lightbulb" style={{ fontSize: 20, color: '#B7791F' }} />
                </span>
                <span style={{ flex: 1 }}>
                    <b style={{ display: 'block', fontSize: 15 }}>{tr('Votre appréciation', 'Your assessment')}</b>
                    <span style={{ fontSize: 13 }}>{d.appreciation}</span>
                </span>
                <i className="fas fa-star" style={{ fontSize: 26, color: K.gold }} />
            </div>

            {/* Votre niveau actuel (maquettes 30/11/2026) : niveau N = semestres 1 a 2N */}
            <b style={{ display: 'block', fontSize: 15, margin: '18px 2px 8px' }}>{tr('Votre niveau actuel', 'Your current level')}</b>
            <Box style={{ display: 'flex', alignItems: 'center', gap: 14, padding: 14, background: '#EEF3FB', borderColor: '#DCE5F3' }}>
                <i className="fas fa-trophy" style={{ fontSize: 30, color: K.gold }} />
                <span style={{ flex: 1 }}>
                    <b style={{ display: 'block', fontSize: 16 }}>{acc.label}</b>
                    <span style={{ fontSize: 13, color: K.muted }}>{tr('Semestres', 'Semesters')} {semText(acc.sems)}</span>
                </span>
            </Box>
        </AppShell>
    );
}
