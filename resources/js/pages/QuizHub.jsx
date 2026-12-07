// Quiz & Exercices + Quiz rapide (maquettes de Shalom, 27/11/2026).
import { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../api';
import { tr } from '../i18n';
import { AppShell, AppTitle, Box, Bar, GreenButton, GhostButton, Ring, K } from '../components/v2/app';

const TYPES = [
    { k: 'rapide', icon: 'fa-bolt', color: K.gold, l1: 'Quiz', l2: 'rapide', e1: 'Quiz', e2: 'quick' },
    { k: 'chapitre', icon: 'fa-book-open', color: K.blue, l1: 'Exercices', l2: 'par chapitre', e1: 'Exercises', e2: 'by chapter' },
    { k: 'simulation', icon: 'fa-trophy', color: K.gold, l1: 'Simulation', l2: "d'examen", e1: 'Exam', e2: 'simulation' },
];

export function QuizHub() {
    const navigate = useNavigate();
    const [type, setType] = useState('rapide');
    const [courses, setCourses] = useState(null);
    useEffect(() => { api.get('/api/academic/courses').then(r => setCourses(r.data.courses || [])).catch(() => setCourses([])); }, []);

    const start = () => {
        if (type === 'rapide') navigate('/quiz/rapide');
        else if (type === 'simulation') navigate('/simulation');
        else document.getElementById('par-chapitre')?.scrollIntoView({ behavior: 'smooth' });
    };
    const withDocs = (courses || []).filter(c => c.document_id);

    return (
        <AppShell>
            <AppTitle title={tr('Quiz et Exercices', 'Quizzes and Exercises')} sub={tr('Testez vos connaissances', 'Test your knowledge')} />
            <div style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '20px 18px', borderRadius: 18, color: '#fff',
                background: `linear-gradient(135deg, ${K.navy}, #1E4FA0)` }}>
                <i className="fas fa-trophy" style={{ fontSize: 42, color: K.gold }} />
                <span>
                    <b style={{ display: 'block', fontSize: 17 }}>{tr('Testez vos connaissances !', 'Test your knowledge!')}</b>
                    <span style={{ fontSize: 13, opacity: .9 }}>{tr('Répondez aux questions et améliorez votre score.', 'Answer the questions and improve your score.')}</span>
                </span>
            </div>

            <b style={{ display: 'block', fontSize: 15, margin: '16px 0 8px' }}>{tr('Choisir un type', 'Choose a type')}</b>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
                {TYPES.map(t => (
                    <button key={t.k} onClick={() => setType(t.k)} style={{ padding: '14px 6px', borderRadius: 14, cursor: 'pointer', background: type === t.k ? K.greenSoft : '#fff',
                        border: `1.5px solid ${type === t.k ? K.green : K.line}`, textAlign: 'center' }}>
                        <i className={`fas ${t.icon}`} style={{ fontSize: 20, color: t.color }} />
                        <b style={{ display: 'block', fontSize: 13.5, marginTop: 6, color: K.text }}>{tr(t.l1, t.e1)}</b>
                        <span style={{ fontSize: 12, color: K.muted }}>{tr(t.l2, t.e2)}</span>
                    </button>
                ))}
            </div>
            <GreenButton style={{ marginTop: 14 }} onClick={start}>{tr('Commencer', 'Start')} <i className="fas fa-arrow-right" /></GreenButton>

            <div style={{ marginTop: 18, padding: 20, borderRadius: 18, textAlign: 'center', color: '#fff', background: `linear-gradient(160deg, ${K.greenDark}, #13314A)` }}>
                <span style={{ width: 54, height: 54, borderRadius: 14, background: '#7FE0B1', color: K.greenDark, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: 28, fontWeight: 800 }}>?</span>
                <b style={{ display: 'block', fontSize: 19, marginTop: 10 }}>{tr('Quiz Rapide', 'Quick Quiz')}</b>
                <span style={{ fontSize: 13, opacity: .85 }}>10 questions • 10 min</span>
                <button onClick={() => navigate('/quiz/rapide')} style={{ display: 'block', width: '100%', marginTop: 14, height: 46, borderRadius: 12, border: 0,
                    background: '#BDF0D5', color: K.greenDark, fontWeight: 800, fontSize: 15, cursor: 'pointer' }}>{tr('Commencer', 'Start')} <i className="fas fa-arrow-right" /></button>
            </div>

            <b id="par-chapitre" style={{ display: 'block', fontSize: 15, margin: '18px 0 8px' }}>{tr('Exercices par chapitre', 'Exercises by chapter')}</b>
            {!courses && <div style={{ textAlign: 'center', color: K.muted, padding: 20 }}><i className="fas fa-spinner fa-spin" /></div>}
            {courses && !withDocs.length && <div style={{ color: K.muted, fontSize: 13, padding: 10 }}>{tr('Aucun cours disponible pour votre semestre.', 'No course available for your semester.')}</div>}
            <div className="student-grid">
                {withDocs.map((c, i) => (
                    <Box key={c.id} onClick={() => navigate(`/cours/${c.document_id}/revision`)} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: 12, cursor: 'pointer' }}>
                        <span style={{ width: 40, height: 40, borderRadius: 10, background: i % 2 ? '#FBBF24' : '#3B82F6', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 17, flexShrink: 0 }}>
                            <i className="fas fa-pen-to-square" />
                        </span>
                        <span style={{ flex: 1, minWidth: 0 }}>
                            <b style={{ display: 'block', fontSize: 14 }}>{tr('Chapitre', 'Chapter')} {i + 1}</b>
                            <span style={{ display: 'block', fontSize: 12, color: K.muted, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                {c.nom}{c.chapters ? ` • ${c.chapters} ${tr('exercices', 'exercises')}` : ''}
                            </span>
                        </span>
                        <i className="fas fa-chevron-right" style={{ color: K.muted }} />
                    </Box>
                ))}
            </div>
        </AppShell>
    );
}

const fmt = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

export function QuickQuiz() {
    const navigate = useNavigate();
    const [params] = useSearchParams();
    const [quiz, setQuiz] = useState(null);
    const [error, setError] = useState(null);
    const [i, setI] = useState(0);
    const [pick, setPick] = useState(null);
    const [checked, setChecked] = useState(false);
    const [score, setScore] = useState(0);
    const [left, setLeft] = useState(600);
    const [finished, setFinished] = useState(false);
    const saved = useRef(false);

    useEffect(() => {
        api.post('/api/academic/quick-quiz', params.get('ue') ? { ue_id: params.get('ue') } : {})
            .then(r => { setQuiz(r.data); setLeft(r.data.duration || 600); })
            .catch(e => setError(e.response?.data?.message || tr('Impossible de préparer le quiz.', 'Unable to prepare the quiz.')));
    }, []);

    useEffect(() => {
        if (!quiz || finished) return;
        const t = setInterval(() => setLeft(s => { if (s <= 1) { setFinished(true); return 0; } return s - 1; }), 1000);
        return () => clearInterval(t);
    }, [quiz, finished]);

    const qs = quiz?.questions || [];
    useEffect(() => {
        if (!finished || saved.current || !qs.length) return;
        saved.current = true;
        api.post('/api/academic/quick-quiz/result', { title: quiz.document?.title, correct: score, total: qs.length }).catch(() => {});
    }, [finished]);

    const q = qs[i];
    const nextQ = () => {
        setPick(null); setChecked(false);
        if (i + 1 >= qs.length) setFinished(true); else setI(i + 1);
    };
    const validate = () => {
        if (pick === null) return toast(tr('Choisissez une réponse.', 'Choose an answer.'));
        if (!checked) { setChecked(true); if (pick === q.correct) setScore(s => s + 1); return; }
        nextQ();
    };

    if (error) return <AppShell max={760}><AppTitle title={tr('Quiz rapide', 'Quick quiz')} /><Box style={{ padding: 22, textAlign: 'center', color: K.muted }}>{error}</Box></AppShell>;
    if (!quiz) return (
        <AppShell max={760}><AppTitle title={tr('Quiz rapide', 'Quick quiz')} />
            <Box style={{ padding: 30, textAlign: 'center', color: K.muted }}><i className="fas fa-spinner fa-spin" style={{ fontSize: 26, color: K.green }} /><p>{tr('Préparation de vos 10 questions…', 'Preparing your 10 questions…')}</p></Box>
        </AppShell>
    );

    if (finished) {
        const pct = qs.length ? Math.round(100 * score / qs.length) : 0;
        return (
            <AppShell max={760}>
                <AppTitle title={tr('Résultat du quiz', 'Quiz result')} sub={quiz.document?.title} />
                <Box style={{ padding: 22, textAlign: 'center' }}>
                    <Ring pct={pct} size={150} stroke={14} color={pct >= 50 ? K.green : K.orange}>
                        <b style={{ display: 'block', fontSize: 32 }}>{pct}%</b><span style={{ fontSize: 13, color: K.muted }}>{score} / {qs.length}</span>
                    </Ring>
                    <p style={{ fontSize: 15, fontWeight: 700, margin: '16px 0 4px' }}>{pct >= 80 ? tr('⭐ Très bon niveau !', '⭐ Excellent level!') : pct >= 50 ? tr('Bon travail, continuez ainsi.', 'Good work, keep it up.') : tr('Encore un effort, révisez ce cours.', 'Keep trying, review this course.')}</p>
                    <div style={{ display: 'grid', gap: 10, marginTop: 14 }}>
                        <GreenButton onClick={() => window.location.reload()}>{tr('Nouveau quiz', 'New quiz')} <i className="fas fa-rotate-right" /></GreenButton>
                        <GhostButton onClick={() => navigate('/progression')}>{tr('Voir ma progression', 'View my progress')}</GhostButton>
                    </div>
                </Box>
            </AppShell>
        );
    }

    return (
        <AppShell tabs={false} max={760}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 0 10px' }}>
                <button onClick={() => navigate(-1)} aria-label={tr('Retour', 'Back')} style={{ width: 36, height: 36, borderRadius: '50%', border: 0, background: '#EEF2F5', cursor: 'pointer' }}><i className="fas fa-arrow-left" /></button>
                <span style={{ padding: '6px 12px', borderRadius: 10, background: K.greenSoft, color: K.greenDark, fontWeight: 800, fontSize: 14 }}>
                    <i className="far fa-clock" /> {fmt(left)}
                </span>
            </div>
            <Bar pct={100 * (i + 1) / qs.length} />
            <div style={{ fontSize: 13, color: K.muted, margin: '6px 0 12px' }}>{i + 1} / {qs.length}</div>
            <Box style={{ padding: 18, marginBottom: 12 }}>
                <b style={{ fontSize: 17, lineHeight: 1.4 }}>{q.question}</b>
            </Box>
            <Box style={{ padding: 6 }}>
                {q.options.map((o, k) => {
                    const good = checked && k === q.correct, bad = checked && k === pick && k !== q.correct;
                    return (
                        <button key={k} disabled={checked} onClick={() => setPick(k)} style={{
                            width: '100%', display: 'flex', alignItems: 'center', gap: 12, padding: '13px 12px', border: 0, borderRadius: 12, textAlign: 'left', cursor: checked ? 'default' : 'pointer',
                            background: good ? '#DDF5E7' : bad ? '#FDECEC' : pick === k ? K.greenSoft : 'transparent', marginBottom: 2,
                        }}>
                            <span style={{ width: 22, height: 22, borderRadius: '50%', flexShrink: 0, border: pick === k ? `7px solid ${K.green}` : '2px solid #C9D2D9', background: '#fff' }} />
                            <span style={{ fontSize: 14.5, color: K.text }}>{String.fromCharCode(65 + k)}) {o}</span>
                            {good && <i className="fas fa-check" style={{ marginLeft: 'auto', color: K.green }} />}
                            {bad && <i className="fas fa-xmark" style={{ marginLeft: 'auto', color: K.red }} />}
                        </button>
                    );
                })}
            </Box>
            {checked && q.explanation && <div style={{ marginTop: 12, padding: 14, borderRadius: 14, background: '#F4F7FB', fontSize: 13.5, lineHeight: 1.5 }}><b>{tr('Explication : ', 'Explanation: ')}</b>{q.explanation}</div>}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.6fr', gap: 12, marginTop: 18 }}>
                <GhostButton onClick={nextQ}>{tr('Passer', 'Skip')}</GhostButton>
                <GreenButton onClick={validate}>{checked ? (i + 1 >= qs.length ? tr('Terminer', 'Finish') : tr('Suivant', 'Next')) : tr('Valider', 'Check')} <i className="fas fa-arrow-right" /></GreenButton>
            </div>
        </AppShell>
    );
}
