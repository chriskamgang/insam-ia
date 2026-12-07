import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api';
import { tr, isEn } from '../i18n';
import { useAuth } from '../context/AuthContext';
import { C, GRADIENT, PageShell, PageTop, Card, PrimaryButton } from '../components/v2/ui';

// Quiz & Épreuves (maquette du 26/11/2026) : trophée, "Lancer un Quiz", modes de test,
// liste des quiz et résultats réels.

const GOLD = '#F2B600';

const qzCSS = `
.qz-top { display: grid; grid-template-columns: 1fr; gap: 22px; }
.qz-hero { text-align: center; padding: 26px 22px 28px; }
.qz-trophy { position: relative; width: 132px; height: 112px; margin: 0 auto 6px; display: flex; align-items: center; justify-content: center; }
.qz-trophy::before { content: ''; position: absolute; inset: 6px 10px; border-radius: 50%; background: radial-gradient(circle, ${C.mint} 0%, rgba(230,246,239,0) 72%); }
.qz-trophy .cup { position: relative; font-size: 62px; color: ${GOLD}; filter: drop-shadow(0 8px 12px rgba(242,182,0,.35)); }
.qz-trophy .leaf { position: absolute; bottom: 14px; font-size: 30px; color: ${C.green500}; }
.qz-trophy .leaf.l { left: 10px; transform: rotate(-35deg); }
.qz-trophy .leaf.r { right: 10px; transform: scaleX(-1) rotate(-35deg); }
.qz-hero h2 { margin: 0; font-size: 21px; font-weight: 800; color: ${C.text}; }
.qz-hero p { margin: 8px auto 22px; max-width: 300px; color: ${C.muted}; font-size: 14px; line-height: 1.5; }
.qz-h3 { font-size: 18px; font-weight: 800; color: ${C.text}; margin: 0 0 12px; display: flex; align-items: center; justify-content: space-between; }
.qz-h3 a { font-size: 13px; font-weight: 700; color: ${C.green700}; text-decoration: none; }
.qz-h3 .bar { display: inline-block; width: 4px; height: 18px; border-radius: 3px; background: ${C.green700}; margin-right: 10px; vertical-align: -3px; }
.qz-modes { display: flex; flex-direction: column; gap: 10px; }
.qz-mode { display: flex; align-items: center; gap: 14px; padding: 14px 16px; background: #fff; border-radius: 16px; border: 1px solid ${C.line};
    box-shadow: 0 6px 16px rgba(20,60,50,.05); text-decoration: none; color: ${C.text}; cursor: pointer; text-align: left; font: inherit; width: 100%; transition: transform .15s, border-color .15s; }
.qz-mode:hover { transform: translateY(-1px); border-color: ${C.mintBorder}; }
.qz-mode .ic { width: 42px; height: 42px; border-radius: 12px; display: flex; align-items: center; justify-content: center; font-size: 19px; flex-shrink: 0; background: ${C.mint50}; }
.qz-mode b { display: block; font-size: 15px; font-weight: 700; }
.qz-mode small { display: block; font-size: 12px; color: ${C.muted}; margin-top: 2px; }
.qz-mode .chev { margin-left: auto; color: #9AA7A3; font-size: 13px; }
.qz-stats { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; }
.qz-stat { text-align: center; padding: 16px 8px; }
.qz-stat i { font-size: 20px; }
.qz-stat strong { display: block; font-size: 20px; font-weight: 800; margin-top: 6px; color: ${C.text}; }
.qz-stat span { display: block; font-size: 12px; color: ${C.muted}; margin-top: 2px; }
.qz-search { position: relative; margin-bottom: 14px; }
.qz-search i { position: absolute; left: 16px; top: 50%; transform: translateY(-50%); color: ${C.muted}; }
.qz-search input { width: 100%; box-sizing: border-box; height: 48px; padding: 0 16px 0 44px; border-radius: 999px; border: 1px solid ${C.line}; background: #fff;
    font: inherit; font-size: 14px; color: ${C.text}; outline: none; box-shadow: 0 4px 14px rgba(20,60,50,.05); }
.qz-search input:focus { border-color: ${C.green500}; }
.qz-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(290px, 1fr)); gap: 14px; }
.qz-card { padding: 18px; display: flex; flex-direction: column; gap: 10px; }
.qz-badge { align-self: flex-start; background: ${C.mint}; color: ${C.green700}; font-size: 11px; font-weight: 700; padding: 4px 10px; border-radius: 999px; }
.qz-card h4 { margin: 0; font-size: 16px; font-weight: 800; line-height: 1.35; color: ${C.text}; }
.qz-meta { display: flex; gap: 14px; flex-wrap: wrap; font-size: 12px; color: ${C.muted}; }
.qz-meta i { color: ${C.green500}; margin-right: 5px; }
.qz-desc { margin: 0; font-size: 13px; color: ${C.muted}; line-height: 1.5; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.qz-go { margin-top: auto; display: inline-flex; align-items: center; justify-content: center; gap: 8px; height: 44px; border-radius: 12px;
    background: ${C.mint}; color: ${C.green700}; font-weight: 700; font-size: 14px; text-decoration: none; transition: all .15s; }
.qz-go:hover { background: ${GRADIENT}; color: #fff; }
.qz-empty { padding: 40px 20px; text-align: center; color: ${C.muted}; }
.qz-empty i { font-size: 30px; color: ${C.mintBorder}; margin-bottom: 12px; display: block; }
.qz-empty b { display: block; color: ${C.text}; font-size: 15px; }
.qz-res { display: flex; align-items: center; gap: 12px; padding: 14px 16px; border-bottom: 1px solid ${C.line}; }
.qz-res:last-child { border-bottom: 0; }
.qz-res .t { flex: 1; min-width: 0; }
.qz-res .t b { display: block; font-size: 14px; font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.qz-res .t small { display: block; font-size: 12px; color: ${C.muted}; margin-top: 2px; }
.qz-res .sc { font-size: 16px; font-weight: 800; }
.qz-res .st { font-size: 11px; font-weight: 700; padding: 3px 10px; border-radius: 999px; }
.qz-sec { margin-top: 28px; }
@media (max-width: 420px) { .qz-res .st { display: none; } }
@media (min-width: 900px) {
    .qz-top { grid-template-columns: 1fr 1fr; align-items: start; }
    .qz-hero { padding: 34px 28px; }
}
`;

function QuizCard({ quiz }) {
    return (
        <Card className="qz-card">
            {quiz.category_name && <span className="qz-badge">{quiz.category_name}</span>}
            <h4>{quiz.title}</h4>
            <div className="qz-meta">
                <span><i className="fas fa-circle-question" />{quiz.questions_count ?? quiz.questions?.length ?? 0} {tr('questions', 'questions')}</span>
                {quiz.duration_minutes && <span><i className="fas fa-clock" />{quiz.duration_minutes} min</span>}
            </div>
            {quiz.description && <p className="qz-desc">{quiz.description}</p>}
            <Link to={`/evaluations/${quiz.id}`} className="qz-go">
                <i className="fas fa-play" /> {tr('Commencer', 'Start')}
            </Link>
        </Card>
    );
}

export default function Quizzes() {
    const { user } = useAuth();
    const [quizzes, setQuizzes] = useState([]);
    const [results, setResults] = useState([]);
    const [loadingQuizzes, setLoadingQuizzes] = useState(true);
    const [loadingResults, setLoadingResults] = useState(true);
    const [search, setSearch] = useState('');

    useEffect(() => {
        api.get('/api/quizzes')
            .then(r => setQuizzes(r.data.quizzes || r.data.data || []))
            .catch(() => {})
            .finally(() => setLoadingQuizzes(false));

        api.get('/api/my-results')
            .then(r => setResults(r.data.results || r.data.data || []))
            .catch(() => {})
            .finally(() => setLoadingResults(false));
    }, []);

    const filtered = quizzes.filter(q =>
        q.title?.toLowerCase().includes(search.toLowerCase()) ||
        q.category_name?.toLowerCase().includes(search.toLowerCase())
    );

    const avg = results.length
        ? Math.round(results.reduce((s, r) => s + (r.score || 0), 0) / results.length) + '%'
        : '—';

    const scrollToList = () => document.getElementById('qz-list')?.scrollIntoView({ behavior: 'smooth', block: 'start' });

    const MODES = [
        { icon: 'fa-bolt', color: GOLD, title: tr('Quiz Rapide', 'Quick Quiz'),
            sub: loadingQuizzes ? tr('Chargement…', 'Loading…') : tr(`${quizzes.length} quiz disponible${quizzes.length > 1 ? 's' : ''}`, `${quizzes.length} quiz${quizzes.length > 1 ? 'zes' : ''} available`), onClick: scrollToList },
        { icon: 'fa-file-lines', color: '#2F80ED', title: tr("Sujet d'Examen", 'Exam Papers'), sub: tr('Basé sur les anciens sujets', 'Based on past papers'), to: '/sujets' },
        { icon: 'fa-bullseye', color: '#E5484D', title: tr('Révision Intelligente', 'Smart Revision'), sub: tr('Fiches de révision générées par l’IA', 'AI-generated revision sheets'), to: '/revision' },
        { icon: 'fa-stopwatch', color: C.green700, title: tr("Simulation d'examen", 'Exam simulation'), sub: tr('Chronométrée, avec correction IA', 'Timed, with AI marking'), to: '/simulation' },
    ];

    return (
        <PageShell>
            <style>{qzCSS}</style>
            <PageTop
                title={tr('Quiz & Épreuves', 'Quizzes & Exams')}
                right={
                    <Link to="/progression" aria-label={tr('Mes résultats', 'My results')} style={{ color: C.green700, fontSize: 20, padding: 6 }}>
                        <i className="fas fa-chart-simple" />
                    </Link>
                }
            />

            <div className="qz-top">
                {/* ── Hero ── */}
                <Card className="qz-hero">
                    <div className="qz-trophy">
                        <i className="fas fa-leaf leaf l" />
                        <i className="fas fa-trophy cup" />
                        <i className="fas fa-leaf leaf r" />
                    </div>
                    <h2>{tr('Testez vos connaissances', 'Test your knowledge')}</h2>
                    <p>{tr("Générez des quiz ou des sujets d'examens adaptés à votre niveau.", 'Generate quizzes or exam papers tailored to your level.')}</p>
                    <PrimaryButton onClick={scrollToList} style={{ width: '100%', maxWidth: 300, borderRadius: 999 }}>
                        {tr('Lancer un Quiz', 'Start a Quiz')} <i className="fas fa-arrow-right" />
                    </PrimaryButton>
                </Card>

                {/* ── Modes de test ── */}
                <div>
                    <h3 className="qz-h3">{tr('Modes de test', 'Test modes')}</h3>
                    <div className="qz-modes">
                        {MODES.map(m => {
                            const inner = (
                                <>
                                    <span className="ic" style={{ color: m.color }}><i className={`fas ${m.icon}`} /></span>
                                    <span><b>{m.title}</b><small>{m.sub}</small></span>
                                    <i className="fas fa-chevron-right chev" />
                                </>
                            );
                            return m.to
                                ? <Link key={m.title} to={m.to} className="qz-mode">{inner}</Link>
                                : <button key={m.title} type="button" onClick={m.onClick} className="qz-mode">{inner}</button>;
                        })}
                    </div>
                </div>
            </div>

            {/* ── Mes résultats (chiffres) ── */}
            <div className="qz-sec">
                <h3 className="qz-h3">
                    <span><span className="bar" />{tr('Mes résultats', 'My results')}</span>
                    <Link to="/progression">{tr('Voir tout', 'See all')} <i className="fas fa-arrow-right" /></Link>
                </h3>
                <div className="qz-stats">
                    {[
                        { icon: 'fa-circle-check', color: C.green500, value: loadingResults ? '…' : avg, label: tr('Score moyen', 'Average score') },
                        { icon: 'fa-star', color: GOLD, value: loadingResults ? '…' : results.length, label: tr('Quiz réalisés', 'Quizzes taken') },
                        { icon: 'fa-clipboard-list', color: C.green700, value: loadingQuizzes ? '…' : quizzes.length, label: tr('Quiz disponibles', 'Quizzes available') },
                    ].map(s => (
                        <Card key={s.label} className="qz-stat">
                            <i className={`fas ${s.icon}`} style={{ color: s.color }} />
                            <strong>{s.value}</strong>
                            <span>{s.label}</span>
                        </Card>
                    ))}
                </div>
            </div>

            {/* ── Liste des quiz ── */}
            <div className="qz-sec" id="qz-list" style={{ scrollMarginTop: 80 }}>
                <h3 className="qz-h3">
                    <span>
                        <span className="bar" />{tr('Tous les quiz', 'All quizzes')}
                        {search && (
                            <span style={{ fontSize: 13, fontWeight: 500, color: C.muted, marginLeft: 8 }}>
                                — {tr(`${filtered.length} résultat${filtered.length !== 1 ? 's' : ''}`, `${filtered.length} result${filtered.length !== 1 ? 's' : ''}`)}
                            </span>
                        )}
                    </span>
                </h3>
                <div className="qz-search">
                    <i className="fas fa-magnifying-glass" />
                    <input value={search} onChange={e => setSearch(e.target.value)} placeholder={tr('Rechercher un quiz...', 'Search for a quiz...')} />
                </div>

                {loadingQuizzes ? (
                    <Card className="qz-empty">
                        <i className="fas fa-spinner fa-spin" style={{ color: C.green500 }} />
                        {tr('Chargement des évaluations...', 'Loading assessments...')}
                    </Card>
                ) : filtered.length === 0 ? (
                    <Card className="qz-empty">
                        <i className="fas fa-magnifying-glass" />
                        <b>{tr('Aucun quiz trouvé', 'No quiz found')}</b>
                        <p style={{ margin: '6px 0 0', fontSize: 13 }}>
                            {search ? tr('Essayez un autre terme de recherche.', 'Try a different search term.') : tr('Aucun quiz disponible pour le moment.', 'No quiz available at the moment.')}
                        </p>
                    </Card>
                ) : (
                    <div className="qz-grid">
                        {filtered.map(quiz => <QuizCard key={quiz.id} quiz={quiz} />)}
                    </div>
                )}
            </div>

            {/* ── Historique des résultats ── */}
            <div className="qz-sec">
                <h3 className="qz-h3"><span><span className="bar" />{tr('Historique', 'History')}</span></h3>
                <Card style={{ overflow: 'hidden' }}>
                    {loadingResults ? (
                        <div className="qz-empty"><i className="fas fa-spinner fa-spin" style={{ color: C.green500 }} /></div>
                    ) : results.length === 0 ? (
                        <div className="qz-empty">
                            <i className="fas fa-clipboard" />
                            <b>{tr('Aucun résultat pour le moment', 'No results yet')}</b>
                            <p style={{ margin: '6px 0 0', fontSize: 13 }}>{tr('Commencez un quiz pour voir votre score ici.', 'Take a quiz to see your score here.')}</p>
                        </div>
                    ) : results.map((r, i) => {
                        const passed = (r.score ?? 0) >= (r.passing_score ?? 50);
                        const cat = r.category_name || r.quiz?.category_name;
                        const date = r.created_at
                            ? new Date(r.created_at).toLocaleDateString(isEn() ? 'en-GB' : 'fr-FR', { day: '2-digit', month: 'short', year: 'numeric' })
                            : null;
                        return (
                            <div key={r.id ?? i} className="qz-res">
                                <span className="ic" style={{ width: 38, height: 38, borderRadius: 12, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center',
                                    background: passed ? C.mint : '#FDECEC', color: passed ? C.green700 : '#DC2626' }}>
                                    <i className={`fas ${passed ? 'fa-check' : 'fa-xmark'}`} />
                                </span>
                                <div className="t">
                                    <b>{r.quiz_title || r.quiz?.title || '—'}</b>
                                    <small>{[cat, date].filter(Boolean).join(' • ') || '—'}</small>
                                </div>
                                <span className="sc" style={{ color: passed ? C.green500 : '#DC2626' }}>{r.score ?? 0}%</span>
                                <span className="st" style={{ background: passed ? C.mint : '#FDECEC', color: passed ? C.green700 : '#DC2626' }}>
                                    {passed ? tr('Réussi', 'Passed') : tr('Échoué', 'Failed')}
                                </span>
                            </div>
                        );
                    })}
                </Card>
            </div>
        </PageShell>
    );
}
