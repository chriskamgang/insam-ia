// Ma progression (maquette de Shalom du 27/11/2026, 10:07, completee par les autres versions).
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api';
import { AppShell, AppTitle, Box, Bar, Ring, K, levelAccess, semText } from '../components/v2/app';
import { useAuth } from '../context/AuthContext';

const ROWS = [
    { k: 'cours', title: 'Cours', icon: 'fa-book-open', color: K.blue, bg: '#E9F0FE', pill: '#DCE7FD', sub: (d) => `${d.chapitres_lus ?? 0} chapitre${(d.chapitres_lus ?? 0) > 1 ? 's' : ''} lu${(d.chapitres_lus ?? 0) > 1 ? 's' : ''} • ${d.done} / ${d.total} cours terminés`, to: '/parcours/semestres' },
    { k: 'exercices', title: 'Exercices', icon: 'fa-file-circle-check', color: '#10B981', bg: '#E5F7EF', pill: '#D3F2E4', sub: () => 'Exercices pratiques', to: '/quiz' },
    { k: 'quiz', title: 'Quiz', icon: 'fa-gamepad', color: K.purple, bg: '#F0EAFE', pill: '#E7DDFD', sub: () => 'Quiz et évaluations', to: '/quiz' },
];

const hours = (s) => {
    const h = Math.floor(s / 3600), m = Math.round((s % 3600) / 60);
    return h ? `${h}h ${String(m).padStart(2, '0')}min` : `${m} min`;
};

/** Evolution en batons : score moyen par semaine (6 dernieres semaines). */
function Evolution({ points }) {
    if (!points.some(p => p.pct !== null)) return <div style={{ fontSize: 13, color: K.muted, padding: '18px 0' }}>Faites un quiz pour voir votre évolution.</div>;
    return <Batons items={points.map((p, i) => ({ key: i, label: i === points.length - 1 ? 'Cette sem.' : `S-${points.length - 1 - i}`, pct: p.pct ?? 0, empty: p.pct === null }))} height={110} />;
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

/** Progression par semestre (batons), puis par cours du semestre choisi (demande de Chris, 03/12/2026). */
function ParSemestre({ cours, current }) {
    const sems = [...new Set(cours.map(c => c.semestre))].sort((a, b) => a - b);
    const avg = (l) => (l.length ? Math.round(l.reduce((t, c) => t + c.progress, 0) / l.length) : 0);
    const started = sems.find(x => cours.some(c => c.semestre === x && c.progress > 0));
    const [sel, setSel] = useState(sems.includes(current) ? current : started || sems[0]);
    const list = cours.filter(c => c.semestre === sel);
    const short = (n) => (n.length > 14 ? `${n.slice(0, 13)}…` : n);
    return (
        <Box style={{ padding: 16, marginTop: 14 }}>
            <b style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 16 }}><i className="fas fa-chart-column" style={{ color: K.blue }} /> Progression par semestre</b>
            <small style={{ color: K.muted }}>Chapitres lus • touchez un semestre pour voir ses cours</small>
            <Batons items={sems.map(x => ({ key: x, id: x, label: `Semestre ${x}`, pct: avg(cours.filter(c => c.semestre === x)), active: x === sel }))} height={120} onClick={(x) => setSel(x.id)} />
            <div style={{ borderTop: `1px solid ${K.line}`, marginTop: 10, paddingTop: 12 }}>
                <b style={{ fontSize: 15 }}>Semestre {sel} : progression par cours</b>
                <Batons items={list.map(c => ({ key: c.id, label: short(c.nom), title: `${c.nom} (${c.code}) : ${c.chapters_done}/${c.chapters || '?'} chapitres lus`, pct: c.progress }))} height={120} />
            </div>
        </Box>
    );
}

export default function MaProgression() {
    const navigate = useNavigate();
    const { user } = useAuth();
    const acc = levelAccess(user);
    const [d, setD] = useState(null);
    useEffect(() => { api.get('/api/academic/progression').then(r => setD(r.data)).catch(() => setD(false)); }, []);

    if (d === null) return <AppShell><AppTitle title="Ma progression" sub="Suivez votre évolution en temps réel" /><div style={{ textAlign: 'center', padding: 40, color: K.muted }}><i className="fas fa-spinner fa-spin" /> Chargement…</div></AppShell>;
    if (d === false) return <AppShell><AppTitle title="Ma progression" /><Box style={{ padding: 22, textAlign: 'center', color: K.muted }}>Impossible de charger votre progression.</Box></AppShell>;

    return (
        <AppShell>
            <AppTitle title="Ma progression" sub="Suivez votre évolution en temps réel" right={
                <span style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '8px 12px', borderRadius: 12, background: '#fff', border: `1px solid ${K.line}`, fontSize: 12.5, fontWeight: 600, whiteSpace: 'nowrap' }}>
                    <i className="fas fa-graduation-cap" /> Session normale <i className="fas fa-chevron-down" style={{ fontSize: 10 }} />
                </span>
            } />

            <div style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '18px 16px', borderRadius: 18, color: '#fff', background: `linear-gradient(135deg, ${K.navy}, #1B3766)` }}>
                <i className="fas fa-trophy" style={{ fontSize: 46, color: K.gold }} />
                <span style={{ width: 1, alignSelf: 'stretch', background: 'rgba(255,255,255,.2)' }} />
                <span style={{ flex: 1, minWidth: 0 }}>
                    <span style={{ fontSize: 13, opacity: .9 }}>Niveau actuel</span>
                    <b style={{ display: 'block', fontSize: 24, color: K.gold, margin: '2px 0' }}>{d.level}</b>
                    <span style={{ fontSize: 12.5, opacity: .9 }}>{d.message}</span>
                </span>
                <Ring pct={d.global} size={88} stroke={8} color={K.gold} track="rgba(255,255,255,.18)">
                    <b style={{ display: 'block', fontSize: 20, color: '#fff' }}>{d.global}%</b>
                    <span style={{ fontSize: 11, color: '#fff', opacity: .85 }}>Global</span>
                </Ring>
            </div>

            <div className="student-grid" style={{ marginTop: 22 }}>
                {ROWS.map(r => {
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

            {d.par_cours?.length > 0 && <ParSemestre cours={d.par_cours} current={Number(user?.semestre) || null} />}

            <Box style={{ padding: 16, marginTop: 14 }}>
                <b style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 16 }}><i className="fas fa-chart-simple" style={{ color: K.blue }} /> Récapitulatif</b>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', marginTop: 12, textAlign: 'center' }}>
                    {[
                        ['fa-book-open', K.blue, d.recap.cours_termines, 'Cours terminés'],
                        ['fa-circle-check', '#10B981', d.recap.exercices_reussis, 'Exercices réussis'],
                        ['fa-star', K.gold, `${d.recap.score_moyen}%`, 'Score moyen'],
                    ].map(([icon, color, v, l], i) => (
                        <span key={l} style={{ borderLeft: i ? `1px solid ${K.line}` : 0 }}>
                            <i className={`fas ${icon}`} style={{ fontSize: 20, color }} />
                            <b style={{ display: 'block', fontSize: 22, margin: '4px 0' }}>{v}</b>
                            <small style={{ color: K.muted, fontSize: 12 }}>{l}</small>
                        </span>
                    ))}
                </div>
            </Box>

            <Box style={{ padding: 16, marginTop: 14 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <b style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 16 }}><i className="fas fa-chart-column" style={{ color: K.text }} /> Détails de votre parcours</b>
                    <button onClick={() => navigate('/resultats')} style={{ padding: '6px 12px', borderRadius: 999, border: `1px solid ${K.greenLine}`, background: K.greenSoft, color: K.green, fontWeight: 700, fontSize: 12, cursor: 'pointer' }}>
                        Voir tout <i className="fas fa-arrow-right" />
                    </button>
                </div>
                <div style={{ marginTop: 10 }}>
                    {!d.details.length && <div style={{ fontSize: 13, color: K.muted, padding: '8px 0' }}>Aucune activité pour l'instant.</div>}
                    {d.details.map((x, i) => (
                        <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 0', borderTop: i ? `1px solid ${K.line}` : 0 }}>
                            <span style={{ width: 22, height: 22, borderRadius: '50%', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 10, color: '#fff',
                                background: x.done ? K.green : '#fff', border: x.done ? 0 : '2px solid #C9D2D9' }}>{x.done && <i className="fas fa-check" />}</span>
                            <span style={{ flex: 1, minWidth: 0 }}>
                                <b style={{ display: 'block', fontSize: 13.5, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{x.title}</b>
                                <small style={{ color: K.muted }}>{x.at ? `${x.sub} • ${new Date(x.at).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}` : x.sub}</small>
                            </span>
                            <span style={{ padding: '3px 10px', borderRadius: 999, background: x.done ? K.greenSoft : '#EEF2F5', color: x.done ? K.green : K.muted, fontWeight: 700, fontSize: 12 }}>{x.pct}%</span>
                        </div>
                    ))}
                </div>
            </Box>

            <div style={{ display: 'grid', gridTemplateColumns: '1.6fr 1fr', gap: 10, marginTop: 14 }}>
                <Box style={{ padding: 14 }}>
                    <b style={{ fontSize: 14 }}>Évolution</b>
                    <Evolution points={d.evolution} />
                </Box>
                <Box style={{ padding: 14, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center', gap: 6,
                    background: d.global >= 50 ? K.greenSoft : '#F4F7FB' }}>
                    <i className={`fas ${d.global >= 50 ? 'fa-circle-check' : 'fa-hourglass-half'}`} style={{ fontSize: 22, color: d.global >= 50 ? K.green : K.blue }} />
                    <span style={{ fontSize: 12.5, fontWeight: 600 }}>{d.global >= 50 ? 'Vous êtes apte pour la prochaine étape !' : 'Encore quelques efforts pour la prochaine étape'}</span>
                </Box>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginTop: 10 }}>
                <Box style={{ padding: 14, textAlign: 'center' }}>
                    <i className="fas fa-chart-simple" style={{ fontSize: 20, color: K.green }} />
                    <small style={{ display: 'block', color: K.muted, marginTop: 4 }}>Temps total</small>
                    <b style={{ fontSize: 18 }}>{hours(d.time_seconds)}</b>
                </Box>
                <Box style={{ padding: 14 }}>
                    <i className="fas fa-clipboard-list" style={{ fontSize: 20, color: K.blue }} />
                    <small style={{ display: 'block', color: K.muted, marginTop: 4 }}>Prochaine étape</small>
                    <b style={{ display: 'block', fontSize: 13, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{d.next ? `Réviser : ${d.next.title}` : 'Tout est terminé 🎉'}</b>
                </Box>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 14, padding: 16, marginTop: 14, borderRadius: 18, background: '#FFF6DD', border: '1px solid #F6E3A6' }}>
                <span style={{ width: 44, height: 44, borderRadius: '50%', background: '#FFE9A8', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <i className="fas fa-lightbulb" style={{ fontSize: 20, color: '#B7791F' }} />
                </span>
                <span style={{ flex: 1 }}>
                    <b style={{ display: 'block', fontSize: 15 }}>Votre appréciation</b>
                    <span style={{ fontSize: 13 }}>{d.appreciation}</span>
                </span>
                <i className="fas fa-star" style={{ fontSize: 26, color: K.gold }} />
            </div>

            {/* Votre niveau actuel (maquettes 30/11/2026) : niveau N = semestres 1 a 2N */}
            <b style={{ display: 'block', fontSize: 15, margin: '18px 2px 8px' }}>Votre niveau actuel</b>
            <Box style={{ display: 'flex', alignItems: 'center', gap: 14, padding: 14, background: '#EEF3FB', borderColor: '#DCE5F3' }}>
                <i className="fas fa-trophy" style={{ fontSize: 30, color: K.gold }} />
                <span style={{ flex: 1 }}>
                    <b style={{ display: 'block', fontSize: 16 }}>{acc.label}</b>
                    <span style={{ fontSize: 13, color: K.muted }}>Semestres {semText(acc.sems)}</span>
                </span>
            </Box>
        </AppShell>
    );
}
