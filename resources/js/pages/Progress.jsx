import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useLang } from '../context/LangContext';
import api from '../api';
import { tr, isEn } from '../i18n';
import { C, PageShell, PageTop, Chip, IconBubble } from '../components/v2/ui';
import { useMyStats, formatDuration, PointsPanel } from '../components/v2/activity';

const TEAL = C.green500;
const NAVY = C.text;
const PURPLE = C.green900;
const AMBER = '#F5A524';
const BLUE = C.green700;
const GREEN = C.green500;
const RED = '#EF4444';

const progressCSS = `
.pg-tabs { display:flex; gap:8px; overflow-x:auto; padding:2px 0 4px; scrollbar-width:none; }
.pg-tabs::-webkit-scrollbar { display:none; }
.pg-tabs button { height:36px !important; padding:0 14px !important; font-size:13px !important; }
.pg-top { display:grid; grid-template-columns: 1fr 1.15fr; gap:18px; align-items:start; }
.pg-col { display:flex; flex-direction:column; gap:14px; min-width:0; }
.pg-card { background:#fff; border-radius:22px; border:1px solid ${C.line}; box-shadow:0 8px 24px rgba(20,60,50,.07); }
.pg-card-head { display:flex; align-items:center; justify-content:space-between; gap:10px; margin-bottom:8px; }
.pg-card-head h3 { margin:0; font-size:15px; font-weight:800; color:${C.text}; }
.pg-card-head span { font-size:12px; font-weight:600; color:${C.green700}; }
.pg-score { display:flex; align-items:center; gap:18px; padding:18px 20px; }
.pg-score-lbl { font-size:17px; font-weight:700; color:${C.text}; }
.pg-score-mention { font-size:21px; font-weight:800; color:${C.green700}; margin-top:4px; }
.pg-score-sub { font-size:12px; color:${C.muted}; margin-top:6px; line-height:1.5; }
.pg-stats { display:grid; grid-template-columns:1fr 1fr; gap:12px; }
.pg-stat { background:#fff; border-radius:18px; border:1px solid ${C.line}; box-shadow:0 6px 18px rgba(20,60,50,.06);
  display:flex; flex-direction:column; align-items:center; text-align:center; padding:14px 10px 12px; gap:3px; }
.pg-stat i { font-size:20px; margin-bottom:4px; }
.pg-stat strong { font-size:22px; font-weight:800; color:${C.text}; line-height:1.1; }
.pg-stat span { font-size:12.5px; color:${C.body}; font-weight:500; }
.pg-stat small { font-size:11px; color:${C.green700}; font-weight:600; }
.pg-banner { display:flex; align-items:center; gap:14px; padding:14px 16px; border-radius:20px; text-decoration:none; color:#fff;
  font-weight:600; font-size:14.5px; line-height:1.35; background:linear-gradient(100deg, ${C.green900} 0%, ${C.green700} 55%, ${C.green500} 100%);
  box-shadow:0 10px 24px rgba(12,107,79,.25); }
.pg-banner-ic { width:44px; height:44px; flex-shrink:0; display:flex; align-items:center; justify-content:center; font-size:24px; color:#FFC94A; }
.pg-banner-go { width:32px; height:32px; border-radius:50%; background:#fff; color:${C.green700}; display:flex; align-items:center; justify-content:center; font-size:12px; flex-shrink:0; }
.prog-stats { display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; }
.prog-grid2 { display: grid; grid-template-columns: 1fr 1fr; gap: 18px; }
@media(max-width:900px) {
  .prog-stats { grid-template-columns: repeat(2, 1fr); }
}
@media(max-width:760px) {
  .pg-top { grid-template-columns:1fr; gap:14px; }
  .prog-grid2 { grid-template-columns: 1fr; }
  .pg-score { padding:14px 16px; gap:14px; }
  .pg-score svg { width:104px; height:104px; }
  .pg-score-mention { font-size:19px; }
}
@media(max-width:600px) {
  .prog-stats { grid-template-columns: 1fr; }
}
`;

// ── Helpers ────────────────────────────────────────────────────────────────────

function relativeDate(dateStr) {
    if (!dateStr) return '';
    const diff = Date.now() - new Date(dateStr).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return tr('À l\'instant', 'Just now');
    if (mins < 60) return tr(`Il y a ${mins} min`, `${mins} min ago`);
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return tr(`Il y a ${hrs}h`, `${hrs}h ago`);
    const days = Math.floor(hrs / 24);
    if (days < 7) return tr(`Il y a ${days} jour${days > 1 ? 's' : ''}`, `${days} day${days > 1 ? 's' : ''} ago`);
    const weeks = Math.floor(days / 7);
    if (weeks < 5) return tr(`Il y a ${weeks} sem.`, `${weeks} wk ago`);
    const months = Math.floor(days / 30);
    return tr(`Il y a ${months} mois`, `${months} mo ago`);
}

function typeColor(type) {
    if (!type) return TEAL;
    const t = type.toLowerCase();
    if (t.includes('quiz') || t.includes('eval')) return TEAL;
    if (t.includes('simul') || t.includes('exam')) return PURPLE;
    if (t.includes('fiche') || t.includes('revis')) return AMBER;
    if (t.includes('ia') || t.includes('chat') || t.includes('message')) return BLUE;
    return TEAL;
}

function typeLabel(type) {
    if (!type) return tr('Activité', 'Activity');
    const t = type.toLowerCase();
    if (t.includes('quiz') || t.includes('eval')) return 'Quiz';
    if (t.includes('simul') || t.includes('exam')) return tr('Simulation', 'Simulation');
    if (t.includes('fiche') || t.includes('revis')) return tr('Fiche', 'Sheet');
    if (t.includes('ia') || t.includes('chat') || t.includes('message')) return tr('IA', 'AI');
    return type;
}

// ── Sub-components ─────────────────────────────────────────────────────────────

function ProgressBar({ value, color, height = 8 }) {
    const pct = Math.min(100, Math.max(0, value || 0));
    return (
        <div style={{ background: '#f3f4f6', borderRadius: 999, height, overflow: 'hidden', width: '100%' }}>
            <div style={{
                width: `${pct}%`,
                height: '100%',
                background: color,
                borderRadius: 999,
                transition: 'width 0.6s ease',
            }} />
        </div>
    );
}

function LoadingSpinner({ message = tr('Chargement...', 'Loading...') }) {
    return (
        <div style={{ textAlign: 'center', padding: '64px 24px', color: '#9ca3af' }}>
            <i className="fas fa-spinner fa-spin" style={{ fontSize: 28, color: TEAL, marginBottom: 14, display: 'block' }}></i>
            <p style={{ fontSize: 14 }}>{message}</p>
        </div>
    );
}

function EmptyState({ icon, message }) {
    return (
        <div style={{ textAlign: 'center', padding: '64px 24px', color: '#9ca3af' }}>
            <i className={icon} style={{ fontSize: 40, color: '#e5e7eb', marginBottom: 16, display: 'block' }}></i>
            <p style={{ fontSize: 14, maxWidth: 320, margin: '0 auto' }}>{message}</p>
        </div>
    );
}

// ── Weekly Activity Bar Chart ──────────────────────────────────────────────────

function WeeklyBarChart({ data }) {
    if (!data || data.length === 0) return (
        <EmptyState icon="fas fa-chart-bar" message={tr("Pas encore de données d'activité pour cette semaine.", 'No activity data for this week yet.')} />
    );

    const max = Math.max(...data.map(d => d.count || 0), 1);

    return (
        <div>
            <div style={{ display: 'flex', alignItems: 'flex-end', gap: 10, height: 120, padding: '0 4px' }}>
                {data.map((d, i) => {
                    const pct = max > 0 ? ((d.count || 0) / max) * 100 : 0;
                    const barH = Math.max(4, (pct / 100) * 104);
                    return (
                        <div key={i} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
                            <div style={{ fontSize: 10, color: '#6b7280', fontWeight: 600 }}>
                                {d.count > 0 ? d.count : ''}
                            </div>
                            <div style={{
                                width: '100%',
                                height: barH,
                                background: d.count > 0
                                    ? `linear-gradient(180deg, ${TEAL} 0%, #0C6B4F 100%)`
                                    : '#f3f4f6',
                                borderRadius: '6px 6px 3px 3px',
                                transition: 'height 0.5s ease',
                                minHeight: 4,
                            }} />
                        </div>
                    );
                })}
            </div>
            <div style={{ display: 'flex', gap: 10, padding: '8px 4px 0' }}>
                {data.map((d, i) => (
                    <div key={i} style={{ flex: 1, textAlign: 'center', fontSize: 11, color: '#9ca3af', fontWeight: 600 }}>
                        {d.day || d.label || ''}
                    </div>
                ))}
            </div>
        </div>
    );
}

// ── Anneau de score (maquette "Mes Résultats") ─────────────────────────────────

function mention(score) {
    if (score >= 80) return tr('Excellent ! 🎉', 'Excellent! 🎉');
    if (score >= 65) return tr('Très bien !', 'Very good!');
    if (score >= 50) return tr('Assez bien', 'Fairly good');
    return tr('À améliorer', 'Needs improvement');
}

function ScoreRing({ value, size = 118 }) {
    const r = 46, c = 2 * Math.PI * r;
    const pct = value == null ? 0 : Math.min(100, Math.max(0, value));
    return (
        <svg width={size} height={size} viewBox="0 0 110 110" style={{ flexShrink: 0 }} aria-hidden="true">
            <defs>
                <linearGradient id="pg-ring" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor={C.green300} />
                    <stop offset="100%" stopColor={C.green700} />
                </linearGradient>
            </defs>
            <circle cx="55" cy="55" r={r} fill="#fff" stroke={C.mint} strokeWidth="10" />
            <circle cx="55" cy="55" r={r} fill="none" stroke="url(#pg-ring)" strokeWidth="10" strokeLinecap="round"
                strokeDasharray={c} strokeDashoffset={c * (1 - pct / 100)} transform="rotate(-90 55 55)"
                style={{ transition: 'stroke-dashoffset .8s ease' }} />
            <text x="55" y="61" textAnchor="middle" style={{ fontSize: 24, fontWeight: 800, fill: C.text, fontFamily: 'inherit' }}>
                {value == null ? '—' : Math.round(pct)}
                {value != null && <tspan style={{ fontSize: 12, fontWeight: 700 }}>%</tspan>}
            </text>
        </svg>
    );
}

// ── Courbe "Évolution de vos résultats" (SVG, données mensuelles réelles) ─────

function EvolutionChart({ data }) {
    const pts = (data || []).map(d => ({
        label: d.month || d.label || '',
        quiz: d.quiz_avg > 0 ? Math.min(100, d.quiz_avg) : null,
        sim: d.simulation_avg > 0 ? Math.min(100, d.simulation_avg) : null,
    }));
    const hasQuiz = pts.some(p => p.quiz != null);
    const hasSim = pts.some(p => p.sim != null);
    if (pts.length === 0 || (!hasQuiz && !hasSim)) {
        return <EmptyState icon="fas fa-chart-line" message={tr('Pas encore assez de résultats pour tracer votre évolution. Passez quelques quiz !', 'Not enough results yet to chart your progress. Take a few quizzes!')} />;
    }
    const Wd = 340, H = 170, L = 38, R = 12, T = 12, B = 28;
    const iw = Wd - L - R, ih = H - T - B;
    const x = i => L + (pts.length === 1 ? iw / 2 : (i / (pts.length - 1)) * iw);
    const y = v => T + ih - (v / 100) * ih;
    const series = (key) => pts.map((p, i) => p[key] != null ? [x(i), y(p[key])] : null).filter(Boolean);
    const path = (arr) => arr.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');
    const q = series('quiz'), s = series('sim');
    const main = hasQuiz ? q : s;
    const area = main.length > 1 ? `${path(main)} L${main[main.length - 1][0].toFixed(1)},${T + ih} L${main[0][0].toFixed(1)},${T + ih} Z` : null;
    return (
        <div>
            {hasQuiz && hasSim && (
                <div style={{ display: 'flex', gap: 16, justifyContent: 'flex-end', fontSize: 12, color: C.muted, marginBottom: 4 }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><span style={{ width: 14, height: 3, borderRadius: 2, background: C.green500 }} />Quiz</span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><span style={{ width: 14, height: 0, borderTop: `2px dashed ${C.green900}` }} />{tr('Simulations', 'Simulations')}</span>
                </div>
            )}
            <svg viewBox={`0 0 ${Wd} ${H}`} style={{ width: '100%', height: 'auto', display: 'block' }} role="img" aria-label={tr('Évolution de vos scores moyens par mois', 'Trend of your average scores per month')}>
                <defs>
                    <linearGradient id="pg-area" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor={C.green500} stopOpacity=".28" />
                        <stop offset="100%" stopColor={C.green500} stopOpacity="0" />
                    </linearGradient>
                </defs>
                {[0, 50, 100].map(v => (
                    <g key={v}>
                        <line x1={L} x2={Wd - R} y1={y(v)} y2={y(v)} stroke={C.line} strokeDasharray={v ? '3 4' : ''} />
                        <text x={L - 8} y={y(v) + 4} textAnchor="end" style={{ fontSize: 10, fill: C.muted }}>{v}%</text>
                    </g>
                ))}
                {area && <path d={area} fill="url(#pg-area)" />}
                {hasQuiz && hasSim && s.length > 1 && <path d={path(s)} fill="none" stroke={C.green900} strokeWidth="2" strokeDasharray="5 4" />}
                {main.length > 1 && <path d={path(main)} fill="none" stroke={hasQuiz ? C.green500 : C.green900} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />}
                {hasQuiz && hasSim && s.map((p, i) => <circle key={`s${i}`} cx={p[0]} cy={p[1]} r="3" fill="#fff" stroke={C.green900} strokeWidth="2" />)}
                {main.map((p, i) => <circle key={i} cx={p[0]} cy={p[1]} r="4" fill={C.green700} stroke="#fff" strokeWidth="2" />)}
                {pts.map((p, i) => (
                    <text key={i} x={x(i)} y={H - 8} textAnchor="middle" style={{ fontSize: 10, fill: C.muted }}>{p.label}</text>
                ))}
            </svg>
        </div>
    );
}

function MiniStat({ icon, color, value, label, sub }) {
    return (
        <div className="pg-stat">
            <i className={`fas ${icon}`} style={{ color }}></i>
            <strong>{value}</strong>
            <span>{label}</span>
            {sub && <small>{sub}</small>}
        </div>
    );
}

// ── Tab 1: Vue d'ensemble ──────────────────────────────────────────────────────

function OverviewTab() {
    const myStats = useMyStats();
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        setLoading(true);
        api.get('/api/progress/overview')
            .then(r => setData(r.data?.data || r.data || null))
            .catch(() => setData(null))
            .finally(() => setLoading(false));
    }, []);

    if (loading) return <LoadingSpinner message={tr('Chargement de vos résultats...', 'Loading your results...')} />;
    if (!data) return (
        <EmptyState icon="fas fa-chart-pie" message={tr('Impossible de charger les données. Veuillez réessayer.', 'Unable to load data. Please try again.')} />
    );

    const quizCount = data.quiz_count ?? 0;
    const quizAvg = data.quiz_avg_score ?? 0;
    const simCount = data.simulation_count ?? 0;
    const simAvg = data.simulation_avg_score ?? 0;
    const ficheCount = data.fiche_count ?? data.revision_count ?? 0;
    const iaCount = data.ia_message_count ?? data.chat_count ?? 0;
    const streakDays = data.active_days_this_month ?? 0;
    const weeklyActivity = data.weekly_activity || [];
    const monthlyScores = data.monthly_scores || [];
    const strongest = data.strongest_category || null;
    const weakest = data.weakest_category || null;

    const hasAnyActivity = quizCount > 0 || simCount > 0 || ficheCount > 0 || iaCount > 0;
    // Moyenne réelle : quiz et simulations pondérés par leur nombre.
    const scored = quizCount + simCount;
    const average = scored > 0 ? (quizAvg * quizCount + simAvg * simCount) / scored : null;
    const banner = average == null
        ? tr('Lancez votre premier quiz pour suivre vos progrès !', 'Take your first quiz to track your progress!')
        : average >= 50 ? tr('Continuez ainsi, vous êtes sur la bonne voie !', 'Keep it up, you are on the right track!') : tr('Entraînez-vous encore, chaque quiz vous fait progresser !', 'Keep practising, every quiz helps you improve!');

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            <div className="pg-top">
                <div className="pg-col">
                    {/* Moyenne */}
                    <div className="pg-card pg-score">
                        <ScoreRing value={average} />
                        <div>
                            <div className="pg-score-lbl">{tr('Votre moyenne', 'Your average')}</div>
                            {average == null
                                ? <div className="pg-score-sub">{tr('Pas encore de résultats', 'No results yet')}</div>
                                : <div className="pg-score-mention">{mention(average)}</div>}
                            <div className="pg-score-sub">
                                {scored > 0 ? tr(`Sur ${scored} évaluation${scored > 1 ? 's' : ''}`, `Out of ${scored} assessment${scored > 1 ? 's' : ''}`) : tr('Quiz et simulations', 'Quizzes and simulations')}
                                {streakDays > 0 && <> · <i className="fas fa-fire" style={{ color: AMBER }}></i> {tr(`${streakDays} jour${streakDays > 1 ? 's' : ''} actif${streakDays > 1 ? 's' : ''} ce mois`, `${streakDays} active day${streakDays > 1 ? 's' : ''} this month`)}</>}
                            </div>
                        </div>
                    </div>

                    {/* 2 x 2 */}
                    <div className="pg-stats">
                        <MiniStat icon="fa-trophy" color={AMBER} value={quizCount} label={tr('Quiz réalisés', 'Quizzes taken')} sub={quizCount > 0 ? tr(`Moy. ${Math.round(quizAvg)}/100`, `Avg. ${Math.round(quizAvg)}/100`) : null} />
                        <MiniStat icon="fa-circle-check" color={C.green500} value={simCount} label={tr('Simulations', 'Simulations')} sub={simCount > 0 ? tr(`Moy. ${Math.round(simAvg)}/100`, `Avg. ${Math.round(simAvg)}/100`) : null} />
                        <MiniStat icon="fa-clock" color={C.green700} value={myStats ? formatDuration(myStats.time.total_seconds) : '—'} label={tr('Temps passé', 'Time spent')}
                            sub={myStats ? tr(`${formatDuration(myStats.time.week_seconds)} cette semaine`, `${formatDuration(myStats.time.week_seconds)} this week`) : null} />
                        <MiniStat icon="fa-star" color={AMBER} value={myStats ? `+${myStats.points.total}` : '—'} label={tr('Points gagnés', 'Points earned')}
                            sub={myStats ? myStats.points.level.name : null} />
                    </div>
                    <div style={{ marginTop: 14 }}><PointsPanel stats={myStats} /></div>
                    {(ficheCount > 0 || iaCount > 0) && (
                        <div style={{ display: 'flex', gap: 10, marginTop: 12, flexWrap: 'wrap', fontSize: 13, color: C.muted }}>
                            <span><i className="fas fa-note-sticky" style={{ color: C.green700 }}></i> {tr(`${ficheCount} fiche${ficheCount > 1 ? 's' : ''} de révision`, `${ficheCount} revision sheet${ficheCount > 1 ? 's' : ''}`)}</span>
                            <span><i className="fas fa-robot" style={{ color: C.green700 }}></i> {tr(`${iaCount} message${iaCount > 1 ? 's' : ''} à l'IA`, `${iaCount} message${iaCount > 1 ? 's' : ''} to the AI`)}</span>
                        </div>
                    )}
                </div>

                <div className="pg-col">
                    <div className="pg-card" style={{ padding: '16px 16px 10px' }}>
                        <div className="pg-card-head">
                            <h3>{tr('Évolution de vos résultats', 'Your results over time')}</h3>
                            <span>{tr('6 derniers mois', 'Last 6 months')}</span>
                        </div>
                        <EvolutionChart data={monthlyScores} />
                    </div>
                    <Link to="/evaluations" className="pg-banner">
                        <span className="pg-banner-ic"><i className="fas fa-trophy"></i></span>
                        <span style={{ flex: 1 }}>{banner}</span>
                        <span className="pg-banner-go"><i className="fas fa-chevron-right"></i></span>
                    </Link>
                </div>
            </div>

            {!hasAnyActivity && (
                <div className="pg-card" style={{ padding: '26px 22px', textAlign: 'center', border: `1.5px dashed ${C.mintBorder}` }}>
                    <i className="fas fa-seedling" style={{ fontSize: 34, color: C.green300, marginBottom: 12, display: 'block' }}></i>
                    <div style={{ fontSize: 16, fontWeight: 700, color: NAVY, marginBottom: 6 }}>{tr('Vous débutez votre parcours !', 'You are just starting out!')}</div>
                    <div style={{ fontSize: 13, color: C.muted }}>{tr('Complétez des quiz, simulations et consultez des fiches pour voir vos statistiques apparaître ici.', 'Complete quizzes and simulations and read revision sheets to see your statistics appear here.')}</div>
                </div>
            )}

            <div className="prog-grid2">
                {/* Activité hebdomadaire */}
                <div className="pg-card" style={{ padding: '18px 18px 16px' }}>
                    <div className="pg-card-head"><h3>{tr('Activité des 7 derniers jours', 'Activity over the last 7 days')}</h3></div>
                    <WeeklyBarChart data={weeklyActivity} />
                </div>

                {/* Point fort / à améliorer */}
                {(strongest || weakest) ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                        {strongest && (
                            <div className="pg-card" style={{ padding: '16px 18px', background: `linear-gradient(135deg, ${C.mint} 0%, #fff 100%)` }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
                                    <IconBubble icon="fa-trophy" size={42} />
                                    <div>
                                        <div style={{ fontSize: 11, fontWeight: 700, color: C.green700, letterSpacing: 0.5, textTransform: 'uppercase' }}>{tr('Point fort', 'Strength')}</div>
                                        <div style={{ fontSize: 15, fontWeight: 800, color: NAVY }}>{strongest.name || strongest.category_name || 'N/A'}</div>
                                    </div>
                                </div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                    <div style={{ flex: 1 }}><ProgressBar value={strongest.avg_score ?? strongest.score ?? 0} color={C.green500} height={9} /></div>
                                    <div style={{ fontSize: 17, fontWeight: 800, color: C.green700, minWidth: 48, textAlign: 'right' }}>
                                        {Math.round(strongest.avg_score ?? strongest.score ?? 0)}<span style={{ fontSize: 12 }}>/100</span>
                                    </div>
                                </div>
                            </div>
                        )}
                        {weakest && (
                            <div className="pg-card" style={{ padding: '16px 18px', background: 'linear-gradient(135deg, #FFF7E6 0%, #fff 100%)', borderColor: '#FBE3B0' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
                                    <IconBubble icon="fa-bullseye" size={42} color={AMBER} />
                                    <div>
                                        <div style={{ fontSize: 11, fontWeight: 700, color: '#B7791F', letterSpacing: 0.5, textTransform: 'uppercase' }}>{tr('À améliorer', 'To improve')}</div>
                                        <div style={{ fontSize: 15, fontWeight: 800, color: NAVY }}>{weakest.name || weakest.category_name || 'N/A'}</div>
                                    </div>
                                </div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                                    <div style={{ flex: 1 }}><ProgressBar value={weakest.avg_score ?? weakest.score ?? 0} color={AMBER} height={9} /></div>
                                    <div style={{ fontSize: 17, fontWeight: 800, color: '#B7791F', minWidth: 48, textAlign: 'right' }}>
                                        {Math.round(weakest.avg_score ?? weakest.score ?? 0)}<span style={{ fontSize: 12 }}>/100</span>
                                    </div>
                                </div>
                                <Link to="/evaluations" style={{ background: C.green700, color: '#fff', borderRadius: 10, padding: '8px 16px', fontSize: 13, fontWeight: 700, textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                                    <i className="fas fa-dumbbell"></i> {tr('Améliorer', 'Improve')}
                                </Link>
                            </div>
                        )}
                    </div>
                ) : <div />}
            </div>
        </div>
    );
}

// ── Tab 2: Par categorie ───────────────────────────────────────────────────────

function CategoriesTab() {
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        setLoading(true);
        api.get('/api/progress/categories')
            .then(r => setData(r.data?.data || r.data || null))
            .catch(() => setData(null))
            .finally(() => setLoading(false));
    }, []);

    if (loading) return <LoadingSpinner message={tr('Chargement des catégories...', 'Loading categories...')} />;

    const categories = Array.isArray(data) ? data : (data?.categories || []);

    if (!categories || categories.length === 0) return (
        <div style={{ background: 'white', borderRadius: 22, padding: '48px 24px', border: '1px solid #E3EAE7', textAlign: 'center' }}>
            <i className="fas fa-layer-group" style={{ fontSize: 40, color: '#e5e7eb', marginBottom: 16, display: 'block' }}></i>
            <div style={{ fontSize: 16, fontWeight: 700, color: NAVY, marginBottom: 6 }}>{tr('Aucune catégorie encore', 'No categories yet')}</div>
            <div style={{ fontSize: 13, color: '#9ca3af', maxWidth: 320, margin: '0 auto' }}>
                {tr('Commencez à faire des quiz et simulations pour voir vos progrès par catégorie.', 'Start taking quizzes and simulations to see your progress by category.')}
            </div>
        </div>
    );

    return (
        <div className="prog-grid2" style={{ gap: 20 }}>
            {categories.map((cat, idx) => {
                const quizScore = cat.quiz_avg_score ?? cat.quiz_score ?? 0;
                const simScore = cat.simulation_avg_score ?? cat.simulation_score ?? 0;
                const ficheCount = cat.fiche_count ?? cat.revision_count ?? 0;
                const quizCount = cat.quiz_count ?? 0;
                const simCount = cat.simulation_count ?? 0;
                const overall = cat.overall_score ?? cat.overall_avg ?? Math.round((quizScore + simScore) / 2) ?? 0;

                return (
                    <div key={cat.id || idx} style={{
                        background: 'white',
                        borderRadius: 22,
                        border: '1px solid #E3EAE7',
                        boxShadow: '0 1px 4px rgba(0,0,0,0.04)',
                        overflow: 'hidden',
                    }}>
                        {/* Card Header */}
                        <div style={{
                            background: 'linear-gradient(135deg, #0B4D3B 0%, #0C6B4F 100%)',
                            padding: '16px 20px',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                        }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                                <div style={{
                                    width: 38, height: 38, borderRadius: 10,
                                    background: `${TEAL}30`,
                                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                                    fontSize: 16, color: TEAL, flexShrink: 0,
                                }}>
                                    <i className={cat.icon || 'fas fa-laptop-code'}></i>
                                </div>
                                <div style={{ fontSize: 14, fontWeight: 800, color: 'white' }}>{cat.name || cat.category_name}</div>
                            </div>
                            {/* Overall circle */}
                            <div style={{
                                width: 46, height: 46, borderRadius: '50%',
                                border: `3px solid ${TEAL}`,
                                display: 'flex', alignItems: 'center', justifyContent: 'center',
                                flexShrink: 0,
                                background: `${TEAL}18`,
                            }}>
                                <span style={{ fontSize: 12, fontWeight: 800, color: TEAL }}>{Math.round(overall)}%</span>
                            </div>
                        </div>

                        {/* Card Body */}
                        <div style={{ padding: '18px 20px', display: 'flex', flexDirection: 'column', gap: 14 }}>
                            {/* Quiz progress */}
                            <div>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                                    <span style={{ fontSize: 12, fontWeight: 600, color: '#6b7280', display: 'flex', alignItems: 'center', gap: 6 }}>
                                        <i className="fas fa-clipboard-check" style={{ color: TEAL, fontSize: 11 }}></i>
                                        Quiz
                                    </span>
                                    <span style={{ fontSize: 12, fontWeight: 700, color: TEAL }}>{Math.round(quizScore)}/100</span>
                                </div>
                                <ProgressBar value={quizScore} color={TEAL} height={7} />
                            </div>

                            {/* Simulations progress */}
                            <div>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                                    <span style={{ fontSize: 12, fontWeight: 600, color: '#6b7280', display: 'flex', alignItems: 'center', gap: 6 }}>
                                        <i className="fas fa-flask" style={{ color: PURPLE, fontSize: 11 }}></i>
                                        Simulations
                                    </span>
                                    <span style={{ fontSize: 12, fontWeight: 700, color: PURPLE }}>{Math.round(simScore)}/100</span>
                                </div>
                                <ProgressBar value={simScore} color={PURPLE} height={7} />
                            </div>

                            {/* Fiches */}
                            <div>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                                    <span style={{ fontSize: 12, fontWeight: 600, color: '#6b7280', display: 'flex', alignItems: 'center', gap: 6 }}>
                                        <i className="fas fa-file-alt" style={{ color: AMBER, fontSize: 11 }}></i>
                                        {tr('Fiches de révision', 'Revision sheets')}
                                    </span>
                                    <span style={{ fontSize: 12, fontWeight: 700, color: AMBER }}>{tr(`${ficheCount} fiche${ficheCount !== 1 ? 's' : ''}`, `${ficheCount} sheet${ficheCount !== 1 ? 's' : ''}`)}</span>
                                </div>
                                <ProgressBar value={ficheCount > 0 ? Math.min(100, ficheCount * 10) : 0} color={AMBER} height={7} />
                            </div>

                            {/* Mini stats row */}
                            <div style={{
                                display: 'flex', gap: 0,
                                borderTop: '1px solid #f3f4f6',
                                paddingTop: 12,
                                marginTop: 2,
                            }}>
                                {[
                                    { icon: 'fas fa-clipboard-check', val: quizCount, label: 'quiz', color: TEAL },
                                    { icon: 'fas fa-flask', val: simCount, label: tr('simul.', 'sims'), color: PURPLE },
                                    { icon: 'fas fa-file-alt', val: ficheCount, label: tr('fiches', 'sheets'), color: AMBER },
                                ].map((s, i) => (
                                    <div key={i} style={{
                                        flex: 1, textAlign: 'center',
                                        borderRight: i < 2 ? '1px solid #f3f4f6' : 'none',
                                        padding: '0 8px',
                                    }}>
                                        <div style={{ fontSize: 16, fontWeight: 800, color: s.color }}>{s.val}</div>
                                        <div style={{ fontSize: 10, color: '#9ca3af', marginTop: 1 }}>{s.label}</div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                );
            })}
        </div>
    );
}

// ── Tab 3: Analyse IA ──────────────────────────────────────────────────────────

function AIAnalysisTab() {
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(false);

    const fetchAnalysis = () => {
        setLoading(true);
        setError(false);
        api.get('/api/progress/strengths')
            .then(r => setData(r.data?.data || r.data || null))
            .catch(() => { setData(null); setError(true); })
            .finally(() => setLoading(false));
    };

    useEffect(() => {
        fetchAnalysis();
    }, []);

    if (loading) {
        return (
            <div style={{ textAlign: 'center', padding: '72px 24px' }}>
                {/* Animated brain */}
                <div style={{
                    width: 80, height: 80, borderRadius: '50%',
                    background: 'linear-gradient(135deg, #E6F6EF 0%, #D3EFE2 100%)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    margin: '0 auto 20px',
                    border: `2px solid ${TEAL}40`,
                    animation: 'ai-pulse 2s ease-in-out infinite',
                }}>
                    <i className="fas fa-brain" style={{ fontSize: 34, color: TEAL }}></i>
                </div>
                <div style={{ fontSize: 18, fontWeight: 800, color: NAVY, marginBottom: 8 }}>
                    {tr("L'IA analyse vos performances...", 'AI is analysing your performance...')}
                </div>
                <div style={{ fontSize: 13, color: '#9ca3af', maxWidth: 320, margin: '0 auto 20px' }}>
                    {tr('Cela peut prendre 10 à 20 secondes. Nous analysons vos quiz, simulations et activités.', 'This may take 10 to 20 seconds. We are analysing your quizzes, simulations and activities.')}
                </div>
                <div style={{ display: 'flex', justifyContent: 'center', gap: 6 }}>
                    {[0, 1, 2].map(i => (
                        <span key={i} style={{
                            width: 8, height: 8, borderRadius: '50%', background: TEAL,
                            display: 'inline-block',
                            animation: `typing-bounce 1.2s ease-in-out ${i * 0.3}s infinite`,
                        }} />
                    ))}
                </div>
                <style>{`
                    @keyframes ai-pulse {
                        0%, 100% { transform: scale(1); box-shadow: 0 0 0 0 rgba(20,160,111,.3); }
                        50% { transform: scale(1.05); box-shadow: 0 0 0 12px rgba(20,160,111,0); }
                    }
                    @keyframes typing-bounce {
                        0%, 100% { transform: translateY(0); opacity: 0.4; }
                        50% { transform: translateY(-6px); opacity: 1; }
                    }
                `}</style>
            </div>
        );
    }

    if (error || !data) {
        return (
            <div style={{ textAlign: 'center', padding: '64px 24px' }}>
                <i className="fas fa-exclamation-triangle" style={{ fontSize: 36, color: AMBER, marginBottom: 14, display: 'block' }}></i>
                <div style={{ fontSize: 16, fontWeight: 700, color: NAVY, marginBottom: 6 }}>{tr('Analyse indisponible', 'Analysis unavailable')}</div>
                <div style={{ fontSize: 13, color: '#9ca3af', marginBottom: 20 }}>
                    {tr("Impossible de générer l'analyse. Complétez d'abord quelques quiz et simulations.", 'Unable to generate the analysis. Complete a few quizzes and simulations first.')}
                </div>
                <button onClick={fetchAnalysis} style={{
                    background: TEAL, color: 'white', border: 'none', borderRadius: 10,
                    padding: '10px 22px', fontSize: 13, fontWeight: 700, cursor: 'pointer',
                    display: 'inline-flex', alignItems: 'center', gap: 8,
                }}>
                    <i className="fas fa-redo"></i>
                    {tr('Réessayer', 'Try again')}
                </button>
            </div>
        );
    }

    const motivation = data.motivation || data.message || '';
    const strengths = data.strengths || data.points_forts || [];
    const weaknesses = data.weaknesses || data.points_faibles || [];
    const recommendations = data.recommendations || data.recommandations || [];

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>

            {/* Motivation box */}
            {motivation && (
                <div style={{
                    background: 'linear-gradient(135deg, #E6F6EF 0%, #D3EFE2 100%)',
                    border: `1.5px solid ${TEAL}60`,
                    borderRadius: 22,
                    padding: '20px 24px',
                    display: 'flex',
                    gap: 14,
                    alignItems: 'flex-start',
                }}>
                    <div style={{
                        width: 40, height: 40, borderRadius: '50%',
                        background: TEAL,
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        flexShrink: 0, color: 'white', fontSize: 18,
                    }}>
                        <i className="fas fa-robot"></i>
                    </div>
                    <div>
                        <div style={{ fontSize: 11, fontWeight: 700, color: TEAL, letterSpacing: 0.5, textTransform: 'uppercase', marginBottom: 4 }}>
                            {tr('Message personnalisé', 'Personalised message')}
                        </div>
                        <p style={{ fontSize: 14, color: NAVY, lineHeight: 1.6, margin: 0 }}>{motivation}</p>
                    </div>
                </div>
            )}

            <div className="prog-grid2" style={{ gap: 20 }}>
                {/* Points forts */}
                {strengths.length > 0 && (
                    <div style={{
                        background: 'white',
                        borderRadius: 22,
                        padding: '22px 22px',
                        border: '1px solid #E3EAE7',
                        boxShadow: '0 1px 4px rgba(0,0,0,0.04)',
                    }}>
                        <h3 style={{ fontSize: 15, fontWeight: 800, color: NAVY, marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
                            <div style={{ width: 30, height: 30, borderRadius: 8, background: '#d1fae5', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14, color: GREEN }}>
                                <i className="fas fa-check-circle"></i>
                            </div>
                            {tr('Points forts', 'Strengths')}
                        </h3>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                            {(Array.isArray(strengths) ? strengths : []).slice(0, 3).map((s, i) => (
                                <div key={i} style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                                    <div style={{
                                        width: 22, height: 22, borderRadius: '50%',
                                        background: '#d1fae5',
                                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                                        fontSize: 11, color: GREEN, flexShrink: 0, marginTop: 1,
                                    }}>
                                        <i className="fas fa-check"></i>
                                    </div>
                                    <p style={{ fontSize: 13, color: '#374151', lineHeight: 1.55, margin: 0 }}>
                                        {typeof s === 'string' ? s : (s.text || s.description || JSON.stringify(s))}
                                    </p>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* Points faibles */}
                {weaknesses.length > 0 && (
                    <div style={{
                        background: 'white',
                        borderRadius: 22,
                        padding: '22px 22px',
                        border: '1px solid #E3EAE7',
                        boxShadow: '0 1px 4px rgba(0,0,0,0.04)',
                    }}>
                        <h3 style={{ fontSize: 15, fontWeight: 800, color: NAVY, marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
                            <div style={{ width: 30, height: 30, borderRadius: 8, background: '#fff7ed', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14, color: AMBER }}>
                                <i className="fas fa-exclamation-triangle"></i>
                            </div>
                            {tr('Points à améliorer', 'Points to improve')}
                        </h3>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                            {(Array.isArray(weaknesses) ? weaknesses : []).slice(0, 3).map((w, i) => (
                                <div key={i} style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                                    <div style={{
                                        width: 22, height: 22, borderRadius: '50%',
                                        background: '#fff7ed',
                                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                                        fontSize: 11, color: AMBER, flexShrink: 0, marginTop: 1,
                                    }}>
                                        <i className="fas fa-exclamation"></i>
                                    </div>
                                    <p style={{ fontSize: 13, color: '#374151', lineHeight: 1.55, margin: 0 }}>
                                        {typeof w === 'string' ? w : (w.text || w.description || JSON.stringify(w))}
                                    </p>
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </div>

            {/* Recommendations */}
            {recommendations.length > 0 && (
                <div style={{
                    background: 'white',
                    borderRadius: 22,
                    padding: '22px 22px',
                    border: '1px solid #E3EAE7',
                    boxShadow: '0 1px 4px rgba(0,0,0,0.04)',
                }}>
                    <h3 style={{ fontSize: 15, fontWeight: 800, color: NAVY, marginBottom: 18, display: 'flex', alignItems: 'center', gap: 8 }}>
                        <div style={{ width: 30, height: 30, borderRadius: 8, background: C.mint, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14, color: BLUE }}>
                            <i className="fas fa-lightbulb"></i>
                        </div>
                        {tr('Recommandations personnalisées', 'Personalised recommendations')}
                    </h3>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                        {(Array.isArray(recommendations) ? recommendations : []).slice(0, 5).map((rec, i) => (
                            <div key={i} style={{ display: 'flex', gap: 14, alignItems: 'flex-start' }}>
                                <div style={{
                                    width: 28, height: 28, borderRadius: '50%',
                                    background: 'linear-gradient(135deg, #14A06F 0%, #0B4D3B 100%)',
                                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                                    fontSize: 12, color: 'white', fontWeight: 800, flexShrink: 0, marginTop: 1,
                                }}>
                                    {i + 1}
                                </div>
                                <div style={{ flex: 1 }}>
                                    <p style={{ fontSize: 13, color: '#374151', lineHeight: 1.6, margin: 0 }}>
                                        {typeof rec === 'string' ? rec : (rec.text || rec.description || JSON.stringify(rec))}
                                    </p>
                                </div>
                                <i className="fas fa-lightbulb" style={{ color: '#fcd34d', fontSize: 14, marginTop: 3, flexShrink: 0 }}></i>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Regenerate button */}
            <div style={{ textAlign: 'center', paddingTop: 8 }}>
                <button
                    onClick={fetchAnalysis}
                    style={{
                        background: 'transparent',
                        color: TEAL,
                        border: `2px solid ${TEAL}`,
                        borderRadius: 10,
                        padding: '11px 28px',
                        fontSize: 13,
                        fontWeight: 700,
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 8,
                        transition: 'all .2s',
                    }}
                    onMouseEnter={e => { e.currentTarget.style.background = TEAL; e.currentTarget.style.color = 'white'; }}
                    onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = TEAL; }}
                >
                    <i className="fas fa-sync-alt"></i>
                    {tr("Regenerer l'analyse", 'Regenerate analysis')}
                </button>
            </div>
        </div>
    );
}

// ── Tab 4: Activite recente ────────────────────────────────────────────────────

function TimelineTab() {
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        setLoading(true);
        api.get('/api/progress/timeline')
            .then(r => setData(r.data?.data || r.data || null))
            .catch(() => setData(null))
            .finally(() => setLoading(false));
    }, []);

    if (loading) return <LoadingSpinner message={tr("Chargement de l'activité récente...", 'Loading recent activity...')} />;

    const items = Array.isArray(data) ? data : (data?.items || data?.timeline || []);

    if (!items || items.length === 0) {
        return (
            <div style={{ background: 'white', borderRadius: 22, padding: '56px 24px', border: '1px solid #E3EAE7', textAlign: 'center' }}>
                <i className="fas fa-history" style={{ fontSize: 40, color: '#e5e7eb', marginBottom: 16, display: 'block' }}></i>
                <div style={{ fontSize: 16, fontWeight: 700, color: NAVY, marginBottom: 6 }}>{tr('Aucune activité récente', 'No recent activity')}</div>
                <div style={{ fontSize: 13, color: '#9ca3af', maxWidth: 300, margin: '0 auto' }}>
                    {tr('Complétez un quiz, une simulation ou consultez une fiche pour voir votre activité ici.', 'Complete a quiz or a simulation, or read a sheet, to see your activity here.')}
                </div>
            </div>
        );
    }

    return (
        <div style={{ background: 'white', borderRadius: 22, padding: '28px 28px', border: '1px solid #E3EAE7', boxShadow: '0 1px 4px rgba(0,0,0,0.04)' }}>
            <h3 style={{ fontSize: 15, fontWeight: 800, color: NAVY, marginBottom: 24, display: 'flex', alignItems: 'center', gap: 8 }}>
                <i className="fas fa-history" style={{ color: TEAL }}></i>
                {tr("Historique d'activité", 'Activity history')}
            </h3>
            <div style={{ position: 'relative' }}>
                {/* Vertical line */}
                <div style={{
                    position: 'absolute',
                    left: 11,
                    top: 6,
                    bottom: 6,
                    width: 2,
                    background: 'linear-gradient(180deg, #e5e7eb 0%, transparent 100%)',
                    borderRadius: 2,
                }} />

                <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
                    {items.map((item, i) => {
                        const color = typeColor(item.type);
                        const label = typeLabel(item.type);
                        const score = item.score ?? item.result ?? null;
                        const title = item.title || item.name || item.subject || tr('Activité', 'Activity');
                        const category = item.category_name || item.category || '';
                        const date = item.created_at || item.date || item.completed_at || '';
                        const isLast = i === items.length - 1;

                        return (
                            <div key={item.id || i} style={{
                                display: 'flex',
                                gap: 20,
                                paddingBottom: isLast ? 0 : 24,
                                position: 'relative',
                            }}>
                                {/* Timeline dot */}
                                <div style={{ flexShrink: 0, zIndex: 1, paddingTop: 2 }}>
                                    <div style={{
                                        width: 24, height: 24, borderRadius: '50%',
                                        background: `${color}20`,
                                        border: `2.5px solid ${color}`,
                                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                                    }}>
                                        <div style={{ width: 8, height: 8, borderRadius: '50%', background: color }} />
                                    </div>
                                </div>

                                {/* Content */}
                                <div style={{
                                    flex: 1,
                                    background: '#f8fafb',
                                    borderRadius: 12,
                                    padding: '14px 18px',
                                    border: '1px solid #E3EAE7',
                                }}>
                                    <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
                                        <div style={{ flex: 1, minWidth: 0 }}>
                                            {/* Type badge */}
                                            <span style={{
                                                display: 'inline-block',
                                                background: `${color}18`,
                                                color: color,
                                                fontSize: 10,
                                                fontWeight: 700,
                                                padding: '3px 8px',
                                                borderRadius: 5,
                                                letterSpacing: 0.4,
                                                textTransform: 'uppercase',
                                                marginBottom: 6,
                                            }}>
                                                {label}
                                            </span>
                                            {/* Title */}
                                            <div style={{ fontSize: 14, fontWeight: 700, color: NAVY, lineHeight: 1.35, marginBottom: 4 }}>
                                                {title}
                                            </div>
                                            {/* Category */}
                                            {category && (
                                                <div style={{ fontSize: 11, color: '#9ca3af', display: 'flex', alignItems: 'center', gap: 4 }}>
                                                    <i className="fas fa-folder" style={{ fontSize: 9 }}></i>
                                                    {category}
                                                </div>
                                            )}
                                        </div>

                                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 4, flexShrink: 0 }}>
                                            {/* Score badge */}
                                            {score !== null && score !== undefined && (
                                                <div style={{
                                                    background: score >= 60 ? '#d1fae5' : '#fef3c7',
                                                    color: score >= 60 ? GREEN : AMBER,
                                                    fontSize: 13,
                                                    fontWeight: 800,
                                                    padding: '4px 10px',
                                                    borderRadius: 8,
                                                }}>
                                                    {Math.round(score)}/100
                                                </div>
                                            )}
                                            {/* Relative date */}
                                            <div style={{ fontSize: 11, color: '#9ca3af' }}>
                                                <i className="fas fa-clock" style={{ marginRight: 4, fontSize: 9 }}></i>
                                                {relativeDate(date)}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>
        </div>
    );
}

// ── Main Page ──────────────────────────────────────────────────────────────────

const getTabs = () => [
    { key: 'overview', label: tr('Vue d\'ensemble', 'Overview'), icon: 'fas fa-chart-pie' },
    { key: 'categories', label: tr('Par catégorie', 'By category'), icon: 'fas fa-layer-group' },
    { key: 'ai', label: tr('Analyse IA', 'AI Analysis'), icon: 'fas fa-brain' },
    { key: 'timeline', label: tr('Activité récente', 'Recent activity'), icon: 'fas fa-history' },
];

export default function Progress() {
    const { t } = useLang();
    const [activeTab, setActiveTab] = useState('overview');

    return (
        <PageShell max={1000}>
            <style>{progressCSS}</style>
            <PageTop
                title={tr('Mes Résultats', 'My Results')}
                right={
                    <Link to="/planification" aria-label={tr('Planification', 'Planner')} title={tr('Planification', 'Planner')}
                        style={{ width: 40, height: 40, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', color: C.text, fontSize: 19 }}>
                        <i className="far fa-calendar"></i>
                    </Link>
                }
            />

            <div className="pg-tabs" role="tablist">
                {getTabs().map(tab => (
                    <Chip key={tab.key} active={activeTab === tab.key} onClick={() => setActiveTab(tab.key)} role="tab" aria-selected={activeTab === tab.key}>
                        <i className={tab.icon} style={{ fontSize: 13 }}></i>
                        {tab.label}
                    </Chip>
                ))}
            </div>

            <div style={{ marginTop: 16 }}>
                {activeTab === 'overview' && <OverviewTab />}
                {activeTab === 'categories' && <CategoriesTab />}
                {activeTab === 'ai' && <AIAnalysisTab />}
                {activeTab === 'timeline' && <TimelineTab />}
            </div>
        </PageShell>
    );
}

