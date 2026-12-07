import { useParams, Link, useNavigate } from 'react-router-dom';
import { useState, useEffect, useCallback } from 'react';
import { useLang } from '../context/LangContext';
import { tr, isEn } from '../i18n';
import { useAuth } from '../context/AuthContext';
import api from '../api';
import { C, GRADIENT, PageShell, PageTop, PrimaryButton, filiereIcon } from '../components/v2/ui';

const TEAL = C.green500;
const NAVY = C.text;
const W = { width: '100%' };

// "PRODUCTION ANIMALE" -> "Production Animale" (titres de la maquette).
const SMALL = new Set(['de', 'des', 'du', 'et', 'la', 'le', 'les', 'en', 'aux', 'à']);
const KEEP = new Set(['BTS', 'IA', 'TP', 'TIC']);
function prettyName(name = '') {
    if (name !== name.toUpperCase()) return name;
    return name.split(' ').map((w, i) => {
        if (KEEP.has(w)) return w;
        return w.toLowerCase().split('-').map(part => {
            const m = part.match(/^([dl]')(.*)$/);
            if (m) return m[1] + (m[2] ? m[2][0].toUpperCase() + m[2].slice(1) : '');
            if (i > 0 && SMALL.has(part)) return part;
            return part ? part[0].toUpperCase() + part.slice(1) : part;
        }).join('-');
    }).join(' ');
}

const cdCSS = `
.cd-top { display:grid; grid-template-columns: 1.05fr 1fr; gap:28px; align-items:start; margin-top:6px; }
.cd-hero { position:relative; border-radius:26px; overflow:hidden; aspect-ratio: 16/10; background:${C.mint}; box-shadow:0 14px 34px rgba(20,60,50,.14); }
.cd-hero img { width:100%; height:100%; object-fit:cover; display:block; }
.cd-hero-fb { width:100%; height:100%; display:flex; align-items:center; justify-content:center; font-size:76px; color:#fff;
  background: radial-gradient(60% 80% at 80% 10%, rgba(255,255,255,.22), transparent 70%), linear-gradient(135deg, ${C.green900}, ${C.green500}); }
.cd-hero-tag { position:absolute; left:14px; bottom:14px; display:inline-flex; align-items:center; gap:6px; padding:6px 12px; border-radius:999px;
  background:rgba(255,255,255,.92); color:${C.green900}; font-size:12px; font-weight:700; text-decoration:none; }
.cd-hero-tag i { color:${C.green700}; }
.cd-desc-wrap { margin: 2px 0 16px; }
.cd-desc { font-size:15px; line-height:1.6; color:${C.body}; font-weight:500; margin:0; white-space:pre-line;
  display:-webkit-box; -webkit-line-clamp:4; -webkit-box-orient:vertical; overflow:hidden; }
.cd-desc.open { display:block; -webkit-line-clamp:unset; }
.cd-more { background:none; border:0; padding:6px 0 0; color:${C.green700}; font-weight:700; font-size:13px; cursor:pointer; font-family:inherit; display:inline-flex; gap:6px; align-items:center; }
.cd-more i { font-size:10px; }
.cd-rows { display:flex; flex-direction:column; gap:10px; }
.cd-row { display:flex; align-items:center; gap:14px; width:100%; padding:12px 14px; border-radius:16px; background:#fff; border:1px solid ${C.line};
  box-shadow:0 4px 14px rgba(20,60,50,.06); text-decoration:none; color:${C.text}; cursor:pointer; font-family:inherit; text-align:left; transition:transform .15s, border-color .15s; }
.cd-row:hover { transform:translateY(-1px); border-color:${C.mintBorder}; }
.cd-row.on { border-color:${C.green500}; background:${C.mint50}; }
.cd-row-ic { width:38px; height:38px; border-radius:11px; background:${C.mint}; color:${C.green700}; display:flex; align-items:center; justify-content:center; font-size:17px; flex-shrink:0; }
.cd-row-tx { flex:1; min-width:0; font-size:15px; font-weight:600; }
.cd-row-tx small { display:block; font-size:12px; font-weight:500; color:${C.muted}; margin-top:2px; }
.cd-row-chev { color:${C.green900}; font-size:13px; }
.cd-play { width:26px; height:26px; border-radius:50%; background:rgba(255,255,255,.25); display:inline-flex; align-items:center; justify-content:center; font-size:10px; padding-left:2px; }
.cd-more-sec { margin-top:30px; }
.cd-h2 { margin:0 0 14px; font-size:20px; font-weight:800; color:${C.text}; padding-left:12px; border-left:4px solid ${C.green700}; }
.cd-rows-grid { display:grid; grid-template-columns:repeat(4,1fr); gap:12px; }
section[id^="section-"] > div > div[style] { border-radius:22px !important; }
.cd-grid4 { display:grid; grid-template-columns:repeat(4,1fr); gap:18px; }
.cd-grid3 { display:grid; grid-template-columns:repeat(3,1fr); gap:16px; }
.cd-quiz-option { cursor:pointer; transition: all .15s; }
.cd-quiz-option:hover { transform: translateY(-1px); }

@media(max-width:1024px){
  .cd-grid4 { grid-template-columns:repeat(2,1fr); }
  .cd-grid3 { grid-template-columns:repeat(2,1fr); }
  .cd-rows-grid { grid-template-columns:repeat(2,1fr); }
}
@media(max-width:760px){
  .cd-top { grid-template-columns:1fr; gap:16px; }
  .cd-hero { border-radius:22px; aspect-ratio: 16/9.5; }
  .cd-desc { font-size:14px; }
  .cd-row { padding:11px 12px; }
  .cd-row-tx { font-size:14px; }
  .cd-rows-grid { grid-template-columns:1fr; }
  .cd-more-sec { margin-top:24px; }
  .cd-h2 { font-size:18px; }
  .cd-grid4 { grid-template-columns:repeat(2,1fr); gap:12px; }
  .cd-grid3 { grid-template-columns:1fr; }
  .cd-chapter-docs-row { flex-direction:column; }
  section[id^="section-"] > div > div[style] { padding:20px 16px 16px !important; }
}
@media(max-width:480px){
  .cd-grid4 { grid-template-columns:1fr; }
}
`;

/* ====== Score color helper ====== */
function scoreColor(score) {
    if (score >= 70) return '#22c55e';
    if (score >= 50) return '#f59e0b';
    return '#ef4444';
}

function scoreBg(score) {
    if (score >= 70) return '#f0fdf4';
    if (score >= 50) return '#fffbeb';
    return '#fef2f2';
}

/* ====== Quiz Modal Component ====== */
function QuizModal({ chapterId, chapterTitle, onClose, onQuizComplete }) {
    const [phase, setPhase] = useState('loading'); // loading | playing | submitting | results
    const [quiz, setQuiz] = useState(null);
    const [questions, setQuestions] = useState([]);
    const [currentQ, setCurrentQ] = useState(0);
    const [answers, setAnswers] = useState({});
    const [results, setResults] = useState(null);
    const [error, setError] = useState(null);

    useEffect(() => {
        setPhase('loading');
        setError(null);
        api.post(`/api/structured-learning/chapters/${chapterId}/generate-quiz`)
            .then(res => {
                const data = res.data;
                setQuiz(data.quiz || data);
                const qs = data.quiz?.questions || data.questions || [];
                setQuestions(qs);
                if (qs.length === 0) {
                    setError(tr('Aucune question générée pour ce chapitre.', 'No question was generated for this chapter.'));
                    setPhase('results');
                } else {
                    setPhase('playing');
                }
            })
            .catch(err => {
                setError(err.response?.data?.message || tr('Erreur lors de la génération du quiz.', 'Error while generating the quiz.'));
                setPhase('results');
            });
    }, [chapterId]);

    const handleAnswer = (questionId, answer) => {
        setAnswers(prev => ({ ...prev, [questionId]: answer }));
    };

    const handleNext = () => {
        if (currentQ < questions.length - 1) {
            setCurrentQ(prev => prev + 1);
        }
    };

    const handlePrev = () => {
        if (currentQ > 0) {
            setCurrentQ(prev => prev - 1);
        }
    };

    const handleSubmit = () => {
        const quizId = quiz?.id || quiz?.quiz_id;
        if (!quizId) {
            setError(tr('Quiz ID introuvable.', 'Quiz ID not found.'));
            return;
        }
        setPhase('submitting');
        api.post(`/api/structured-learning/quiz/${quizId}/submit`, { answers })
            .then(res => {
                setResults(res.data);
                setPhase('results');
                if (onQuizComplete) onQuizComplete(res.data);
            })
            .catch(err => {
                setError(err.response?.data?.message || tr('Erreur lors de la soumission.', 'Error while submitting.'));
                setPhase('results');
            });
    };

    const handleRetry = () => {
        setAnswers({});
        setCurrentQ(0);
        setResults(null);
        setError(null);
        setPhase('loading');
        api.post(`/api/structured-learning/chapters/${chapterId}/generate-quiz`)
            .then(res => {
                const data = res.data;
                setQuiz(data.quiz || data);
                const qs = data.quiz?.questions || data.questions || [];
                setQuestions(qs);
                setPhase('playing');
            })
            .catch(err => {
                setError(err.response?.data?.message || tr('Erreur lors de la génération du quiz.', 'Error while generating the quiz.'));
                setPhase('results');
            });
    };

    const progress = questions.length > 0 ? ((currentQ + 1) / questions.length) * 100 : 0;
    const q = questions[currentQ];
    const options = q ? (q.options || [q.option_a, q.option_b, q.option_c, q.option_d].filter(Boolean)) : [];
    const optionLabels = ['A', 'B', 'C', 'D'];

    return (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.5)', zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}
            onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
            <div style={{ background: 'white', borderRadius: 20, maxWidth: 680, width: '100%', maxHeight: '90vh', overflow: 'auto', boxShadow: '0 25px 50px rgba(0,0,0,0.15)' }}>
                {/* Header */}
                <div style={{ padding: '24px 28px 20px', borderBottom: `1px solid ${C.line}`, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <div>
                        <h3 style={{ fontSize: 18, fontWeight: 800, color: NAVY, margin: 0 }}>{tr('Quiz', 'Quiz')} - {chapterTitle}</h3>
                        {phase === 'playing' && <p style={{ fontSize: 12, color: '#9ca3af', margin: '4px 0 0' }}>{tr('Question', 'Question')} {currentQ + 1} / {questions.length}</p>}
                    </div>
                    <button onClick={onClose} style={{ background: '#f3f4f6', border: 'none', width: 36, height: 36, borderRadius: 10, cursor: 'pointer', fontSize: 16, color: '#6b7280', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <i className="fas fa-times"></i>
                    </button>
                </div>

                {/* Progress bar */}
                {phase === 'playing' && (
                    <div style={{ height: 4, background: '#f3f4f6' }}>
                        <div style={{ height: '100%', background: GRADIENT, width: `${progress}%`, transition: 'width 0.3s ease', borderRadius: 2 }}></div>
                    </div>
                )}

                <div style={{ padding: '28px' }}>
                    {/* Loading */}
                    {(phase === 'loading' || phase === 'submitting') && (
                        <div style={{ textAlign: 'center', padding: '40px 0' }}>
                            <div style={{ width: 44, height: 44, border: '3px solid #e5e7eb', borderTopColor: TEAL, borderRadius: '50%', margin: '0 auto 16px', animation: 'spin 0.8s linear infinite' }}></div>
                            <p style={{ fontSize: 14, color: '#9ca3af' }}>
                                {phase === 'loading' ? tr('Génération du quiz par l\'IA...', 'AI is generating the quiz...') : tr('Soumission en cours...', 'Submitting...')}
                            </p>
                        </div>
                    )}

                    {/* Playing */}
                    {phase === 'playing' && q && (
                        <div>
                            <p style={{ fontSize: 16, fontWeight: 600, color: NAVY, marginBottom: 24, lineHeight: 1.6 }}>
                                {q.question || q.text || q.content}
                            </p>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                                {options.map((opt, idx) => {
                                    const qId = q.id || q.question_id || currentQ;
                                    const isSelected = answers[qId] === optionLabels[idx];
                                    return (
                                        <button key={idx} className="cd-quiz-option"
                                            onClick={() => handleAnswer(qId, optionLabels[idx])}
                                            style={{
                                                display: 'flex', alignItems: 'center', gap: 14,
                                                padding: '14px 18px', borderRadius: 14,
                                                border: isSelected ? `2px solid ${TEAL}` : '1.5px solid #e5e7eb',
                                                background: isSelected ? `${TEAL}08` : 'white',
                                                cursor: 'pointer', textAlign: 'left', width: '100%',
                                                fontFamily: 'inherit',
                                            }}
                                        >
                                            <div style={{
                                                width: 34, height: 34, borderRadius: 10, flexShrink: 0,
                                                display: 'flex', alignItems: 'center', justifyContent: 'center',
                                                fontWeight: 700, fontSize: 14,
                                                background: isSelected ? TEAL : '#f3f4f6',
                                                color: isSelected ? 'white' : '#6b7280',
                                                transition: 'all .15s',
                                            }}>
                                                {optionLabels[idx]}
                                            </div>
                                            <span style={{ fontSize: 14, color: NAVY, fontWeight: isSelected ? 600 : 400 }}>
                                                {typeof opt === 'string' ? opt : opt.text || opt.label || opt}
                                            </span>
                                        </button>
                                    );
                                })}
                            </div>

                            {/* Nav buttons */}
                            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 28, gap: 12 }}>
                                <button onClick={handlePrev} disabled={currentQ === 0}
                                    style={{ padding: '10px 22px', borderRadius: 10, border: '1px solid #e5e7eb', background: 'white', color: currentQ === 0 ? '#d1d5db' : NAVY, fontWeight: 600, fontSize: 13, cursor: currentQ === 0 ? 'default' : 'pointer', fontFamily: 'inherit' }}>
                                    <i className="fas fa-arrow-left" style={{ marginRight: 6 }}></i> {tr('Précédent', 'Previous')}
                                </button>
                                {currentQ < questions.length - 1 ? (
                                    <button onClick={handleNext}
                                        style={{ padding: '10px 22px', borderRadius: 10, border: 'none', background: TEAL, color: 'white', fontWeight: 600, fontSize: 13, cursor: 'pointer', fontFamily: 'inherit' }}>
                                        {tr('Suivant', 'Next')} <i className="fas fa-arrow-right" style={{ marginLeft: 6 }}></i>
                                    </button>
                                ) : (
                                    <button onClick={handleSubmit}
                                        disabled={Object.keys(answers).length < questions.length}
                                        style={{
                                            padding: '10px 26px', borderRadius: 10, border: 'none',
                                            background: Object.keys(answers).length < questions.length ? '#d1d5db' : GRADIENT,
                                            color: 'white', fontWeight: 700, fontSize: 13,
                                            cursor: Object.keys(answers).length < questions.length ? 'default' : 'pointer',
                                            fontFamily: 'inherit', boxShadow: Object.keys(answers).length >= questions.length ? '0 4px 12px rgba(20,160,111,.3)' : 'none',
                                        }}>
                                        <i className="fas fa-check-circle" style={{ marginRight: 6 }}></i> {tr('Soumettre', 'Submit')}
                                    </button>
                                )}
                            </div>

                            {/* Question dots */}
                            <div style={{ display: 'flex', justifyContent: 'center', gap: 6, marginTop: 20 }}>
                                {questions.map((_, idx) => {
                                    const qId = questions[idx]?.id || questions[idx]?.question_id || idx;
                                    const answered = answers[qId] !== undefined;
                                    return (
                                        <div key={idx} onClick={() => setCurrentQ(idx)}
                                            style={{
                                                width: 10, height: 10, borderRadius: '50%', cursor: 'pointer',
                                                background: idx === currentQ ? TEAL : answered ? `${TEAL}60` : '#e5e7eb',
                                                transition: 'all .15s',
                                            }}
                                        />
                                    );
                                })}
                            </div>
                        </div>
                    )}

                    {/* Results */}
                    {phase === 'results' && !error && results && (
                        <div>
                            {/* Score */}
                            <div style={{ textAlign: 'center', marginBottom: 28 }}>
                                <div style={{
                                    width: 100, height: 100, borderRadius: '50%', margin: '0 auto 16px',
                                    background: scoreBg(results.score ?? results.percentage ?? 0),
                                    border: `4px solid ${scoreColor(results.score ?? results.percentage ?? 0)}`,
                                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                                    flexDirection: 'column',
                                }}>
                                    <span style={{ fontSize: 28, fontWeight: 800, color: scoreColor(results.score ?? results.percentage ?? 0) }}>
                                        {Math.round(results.score ?? results.percentage ?? 0)}%
                                    </span>
                                </div>
                                <h4 style={{ fontSize: 18, fontWeight: 700, color: NAVY, margin: '0 0 6px' }}>
                                    {(results.score ?? results.percentage ?? 0) >= 70 ? tr('Excellent travail !', 'Excellent work!') : (results.score ?? results.percentage ?? 0) >= 50 ? tr('Pas mal, continuez !', 'Not bad, keep going!') : tr('À revoir...', 'Needs review...')}
                                </h4>
                                <p style={{ fontSize: 13, color: '#9ca3af', margin: 0 }}>
                                    {results.correct_count ?? '?'} / {results.total_count ?? questions.length} {tr('réponses correctes', 'correct answers')}
                                </p>
                            </div>

                            {/* AI Feedback */}
                            {results.feedback && (
                                <div style={{ background: C.mint50, borderRadius: 14, padding: '18px 20px', marginBottom: 20, border: '1px solid #e5e7eb' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
                                        <i className="fas fa-robot" style={{ color: TEAL, fontSize: 14 }}></i>
                                        <span style={{ fontSize: 13, fontWeight: 700, color: NAVY }}>{tr('Feedback IA', 'AI feedback')}</span>
                                    </div>
                                    <p style={{ fontSize: 13, color: '#4b5563', lineHeight: 1.7, margin: 0 }}>{results.feedback}</p>
                                </div>
                            )}

                            {/* Lacunes */}
                            {results.lacunes && results.lacunes.length > 0 && (
                                <div style={{ marginBottom: 20 }}>
                                    <h5 style={{ fontSize: 14, fontWeight: 700, color: '#ef4444', marginBottom: 10, display: 'flex', alignItems: 'center', gap: 6 }}>
                                        <i className="fas fa-exclamation-triangle" style={{ fontSize: 12 }}></i>
                                        {tr('Lacunes identifiées', 'Identified gaps')} ({results.lacunes.length})
                                    </h5>
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                                        {results.lacunes.map((lac, idx) => (
                                            <div key={lac.id || idx} style={{ background: '#fef2f2', borderRadius: 10, padding: '12px 16px', border: '1px solid #fecaca' }}>
                                                <span style={{ fontSize: 13, fontWeight: 600, color: '#991b1b' }}>{lac.topic || lac.description}</span>
                                                {lac.severity && (
                                                    <span style={{
                                                        marginLeft: 8, fontSize: 10, fontWeight: 700, padding: '2px 8px', borderRadius: 20,
                                                        background: lac.severity === 'high' ? '#ef4444' : lac.severity === 'medium' ? '#f59e0b' : '#6b7280',
                                                        color: 'white',
                                                    }}>{lac.severity}</span>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* Revision cards */}
                            {results.revision_cards && results.revision_cards.length > 0 && (
                                <div style={{ marginBottom: 20 }}>
                                    <h5 style={{ fontSize: 14, fontWeight: 700, color: TEAL, marginBottom: 10, display: 'flex', alignItems: 'center', gap: 6 }}>
                                        <i className="fas fa-sticky-note" style={{ fontSize: 12 }}></i>
                                        {tr('Fiches de révision', 'Revision sheets')}
                                    </h5>
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                                        {results.revision_cards.map((card, idx) => (
                                            <RevisionCardItem key={card.id || idx} card={card} />
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* Actions */}
                            <div style={{ display: 'flex', gap: 10, justifyContent: 'center', marginTop: 24 }}>
                                <button onClick={handleRetry}
                                    style={{ padding: '10px 24px', borderRadius: 10, border: `1.5px solid ${TEAL}`, background: 'white', color: TEAL, fontWeight: 700, fontSize: 13, cursor: 'pointer', fontFamily: 'inherit' }}>
                                    <i className="fas fa-redo" style={{ marginRight: 6 }}></i> {tr('Réessayer', 'Try again')}
                                </button>
                                <button onClick={onClose}
                                    style={{ padding: '10px 24px', borderRadius: 10, border: 'none', background: NAVY, color: 'white', fontWeight: 700, fontSize: 13, cursor: 'pointer', fontFamily: 'inherit' }}>
                                    {tr('Fermer', 'Close')}
                                </button>
                            </div>
                        </div>
                    )}

                    {/* Error */}
                    {phase === 'results' && error && (
                        <div style={{ textAlign: 'center', padding: '20px 0' }}>
                            <i className="fas fa-exclamation-circle" style={{ fontSize: 36, color: '#ef4444', marginBottom: 12, display: 'block' }}></i>
                            <p style={{ fontSize: 14, color: '#ef4444', marginBottom: 16 }}>{error}</p>
                            <button onClick={onClose}
                                style={{ padding: '10px 24px', borderRadius: 10, border: 'none', background: NAVY, color: 'white', fontWeight: 600, fontSize: 13, cursor: 'pointer', fontFamily: 'inherit' }}>
                                {tr('Fermer', 'Close')}
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

/* ====== Revision Card Item (expandable) ====== */
function RevisionCardItem({ card }) {
    const [expanded, setExpanded] = useState(false);
    return (
        <div style={{ background: C.mint, borderRadius: 12, border: '1px solid #d1fae5', overflow: 'hidden' }}>
            <button onClick={() => setExpanded(!expanded)}
                style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 16px', background: 'transparent', border: 'none', cursor: 'pointer', textAlign: 'left', fontFamily: 'inherit' }}>
                <span style={{ fontSize: 13, fontWeight: 600, color: NAVY }}>{card.title || card.topic || tr('Fiche de révision', 'Revision sheet')}</span>
                <i className={`fas fa-chevron-${expanded ? 'up' : 'down'}`} style={{ fontSize: 10, color: '#9ca3af' }}></i>
            </button>
            {expanded && (
                <div style={{ padding: '0 16px 14px', fontSize: 13, color: '#4b5563', lineHeight: 1.7 }}>
                    {card.content || card.summary || card.description || tr('Contenu de la fiche...', 'Sheet content...')}
                </div>
            )}
        </div>
    );
}

/* ====== Mini Quiz for Lacune Retry ====== */
function LacuneRetryModal({ lacuneId, topic, onClose, onComplete }) {
    const [phase, setPhase] = useState('loading');
    const [questions, setQuestions] = useState([]);
    const [quiz, setQuiz] = useState(null);
    const [currentQ, setCurrentQ] = useState(0);
    const [answers, setAnswers] = useState({});
    const [results, setResults] = useState(null);
    const [error, setError] = useState(null);

    useEffect(() => {
        api.post(`/api/structured-learning/lacunes/${lacuneId}/retry`)
            .then(res => {
                const data = res.data;
                setQuiz(data.quiz || data);
                const qs = data.quiz?.questions || data.questions || [];
                setQuestions(qs);
                if (qs.length > 0) setPhase('playing');
                else { setError(tr('Aucune question générée.', 'No question generated.')); setPhase('error'); }
            })
            .catch(err => {
                setError(err.response?.data?.message || tr('Erreur.', 'Error.'));
                setPhase('error');
            });
    }, [lacuneId]);

    const handleAnswer = (qId, ans) => setAnswers(prev => ({ ...prev, [qId]: ans }));

    const handleSubmit = () => {
        const quizId = quiz?.id || quiz?.quiz_id;
        if (!quizId) return;
        setPhase('submitting');
        api.post(`/api/structured-learning/quiz/${quizId}/submit`, { answers })
            .then(res => {
                setResults(res.data);
                setPhase('results');
                if (onComplete) onComplete(res.data);
            })
            .catch(err => {
                setError(err.response?.data?.message || tr('Erreur.', 'Error.'));
                setPhase('error');
            });
    };

    const q = questions[currentQ];
    const options = q ? (q.options || [q.option_a, q.option_b, q.option_c, q.option_d].filter(Boolean)) : [];
    const optionLabels = ['A', 'B', 'C', 'D'];

    return (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.5)', zIndex: 10000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}
            onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
            <div style={{ background: 'white', borderRadius: 20, maxWidth: 550, width: '100%', maxHeight: '80vh', overflow: 'auto', boxShadow: '0 25px 50px rgba(0,0,0,0.15)' }}>
                <div style={{ padding: '20px 24px 16px', borderBottom: `1px solid ${C.line}`, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <div>
                        <h3 style={{ fontSize: 16, fontWeight: 800, color: NAVY, margin: 0 }}>{tr('Mini-Quiz :', 'Mini-Quiz:')} {topic}</h3>
                        {phase === 'playing' && <p style={{ fontSize: 11, color: '#9ca3af', margin: '2px 0 0' }}>{tr('Question', 'Question')} {currentQ + 1} / {questions.length}</p>}
                    </div>
                    <button onClick={onClose} style={{ background: '#f3f4f6', border: 'none', width: 32, height: 32, borderRadius: 8, cursor: 'pointer', fontSize: 14, color: '#6b7280', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <i className="fas fa-times"></i>
                    </button>
                </div>
                <div style={{ padding: 24 }}>
                    {(phase === 'loading' || phase === 'submitting') && (
                        <div style={{ textAlign: 'center', padding: '30px 0' }}>
                            <div style={{ width: 36, height: 36, border: '3px solid #e5e7eb', borderTopColor: TEAL, borderRadius: '50%', margin: '0 auto 12px', animation: 'spin 0.8s linear infinite' }}></div>
                            <p style={{ fontSize: 13, color: '#9ca3af' }}>{phase === 'loading' ? tr('Génération...', 'Generating...') : tr('Soumission...', 'Submitting...')}</p>
                        </div>
                    )}
                    {phase === 'playing' && q && (
                        <div>
                            <p style={{ fontSize: 15, fontWeight: 600, color: NAVY, marginBottom: 18, lineHeight: 1.5 }}>{q.question || q.text}</p>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                                {options.map((opt, idx) => {
                                    const qId = q.id || q.question_id || currentQ;
                                    const isSelected = answers[qId] === optionLabels[idx];
                                    return (
                                        <button key={idx} onClick={() => handleAnswer(qId, optionLabels[idx])}
                                            style={{
                                                display: 'flex', alignItems: 'center', gap: 12,
                                                padding: '12px 16px', borderRadius: 12,
                                                border: isSelected ? `2px solid ${TEAL}` : '1.5px solid #e5e7eb',
                                                background: isSelected ? `${TEAL}08` : 'white',
                                                cursor: 'pointer', textAlign: 'left', width: '100%', fontFamily: 'inherit',
                                            }}
                                        >
                                            <div style={{ width: 28, height: 28, borderRadius: 8, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: 12, background: isSelected ? TEAL : '#f3f4f6', color: isSelected ? 'white' : '#6b7280' }}>{optionLabels[idx]}</div>
                                            <span style={{ fontSize: 13, color: NAVY }}>{typeof opt === 'string' ? opt : opt.text || opt}</span>
                                        </button>
                                    );
                                })}
                            </div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 22 }}>
                                <button onClick={() => setCurrentQ(Math.max(0, currentQ - 1))} disabled={currentQ === 0}
                                    style={{ padding: '8px 18px', borderRadius: 8, border: '1px solid #e5e7eb', background: 'white', color: currentQ === 0 ? '#d1d5db' : NAVY, fontWeight: 600, fontSize: 12, cursor: currentQ === 0 ? 'default' : 'pointer', fontFamily: 'inherit' }}>
                                    {tr('Préc.', 'Prev.')}
                                </button>
                                {currentQ < questions.length - 1 ? (
                                    <button onClick={() => setCurrentQ(currentQ + 1)}
                                        style={{ padding: '8px 18px', borderRadius: 8, border: 'none', background: TEAL, color: 'white', fontWeight: 600, fontSize: 12, cursor: 'pointer', fontFamily: 'inherit' }}>
                                        {tr('Suiv.', 'Next')}
                                    </button>
                                ) : (
                                    <button onClick={handleSubmit} disabled={Object.keys(answers).length < questions.length}
                                        style={{ padding: '8px 18px', borderRadius: 8, border: 'none', background: Object.keys(answers).length < questions.length ? '#d1d5db' : TEAL, color: 'white', fontWeight: 700, fontSize: 12, cursor: Object.keys(answers).length < questions.length ? 'default' : 'pointer', fontFamily: 'inherit' }}>
                                        {tr('Soumettre', 'Submit')}
                                    </button>
                                )}
                            </div>
                        </div>
                    )}
                    {phase === 'results' && results && (
                        <div style={{ textAlign: 'center' }}>
                            <div style={{ width: 80, height: 80, borderRadius: '50%', margin: '0 auto 14px', background: scoreBg(results.score ?? 0), border: `3px solid ${scoreColor(results.score ?? 0)}`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                <span style={{ fontSize: 24, fontWeight: 800, color: scoreColor(results.score ?? 0) }}>{Math.round(results.score ?? 0)}%</span>
                            </div>
                            <p style={{ fontSize: 14, color: NAVY, fontWeight: 600, marginBottom: 4 }}>
                                {(results.score ?? 0) >= 70 ? tr('Lacune maîtrisée !', 'Gap mastered!') : tr('A retravailler', 'Needs more work')}
                            </p>
                            {results.feedback && <p style={{ fontSize: 12, color: '#6b7280', lineHeight: 1.6 }}>{results.feedback}</p>}
                            <button onClick={onClose}
                                style={{ marginTop: 16, padding: '8px 24px', borderRadius: 8, border: 'none', background: NAVY, color: 'white', fontWeight: 600, fontSize: 13, cursor: 'pointer', fontFamily: 'inherit' }}>
                                {tr('Fermer', 'Close')}
                            </button>
                        </div>
                    )}
                    {phase === 'error' && (
                        <div style={{ textAlign: 'center', padding: '20px 0' }}>
                            <i className="fas fa-exclamation-circle" style={{ fontSize: 30, color: '#ef4444', marginBottom: 10, display: 'block' }}></i>
                            <p style={{ fontSize: 13, color: '#ef4444', marginBottom: 14 }}>{error}</p>
                            <button onClick={onClose} style={{ padding: '8px 20px', borderRadius: 8, border: 'none', background: NAVY, color: 'white', fontWeight: 600, fontSize: 12, cursor: 'pointer', fontFamily: 'inherit' }}>{tr('Fermer', 'Close')}</button>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}


/* ============================== */
/* ====== MAIN COMPONENT ======= */
/* ============================== */
export default function CategoryDetail() {
    const { id } = useParams();
    const { t } = useLang();
    const { user } = useAuth();
    const navigate = useNavigate();
    const [category, setCategory] = useState(null);
    const [debouches, setDebouches] = useState([]);
    const [certifications, setCertifications] = useState([]);
    const [ues, setUes] = useState([]);
    const [loadingCours, setLoadingCours] = useState(false);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState(null);
    const [expandedUe, setExpandedUe] = useState(null);
    const [viewingDoc, setViewingDoc] = useState(null);
    const [scrollTarget, setScrollTarget] = useState(null);
    const [descOpen, setDescOpen] = useState(false);
    const [imgErr, setImgErr] = useState(false);

    // Structured learning state
    const [chaptersMap, setChaptersMap] = useState({}); // { ueId: [...chapters] }
    const [loadingChapters, setLoadingChapters] = useState(null); // ueId currently loading
    const [quizModal, setQuizModal] = useState(null); // { chapterId, chapterTitle }
    const [lacunes, setLacunes] = useState([]);
    const [loadingLacunes, setLoadingLacunes] = useState(false);
    const [showLacunes, setShowLacunes] = useState(false);
    const [retryLacune, setRetryLacune] = useState(null); // { lacuneId, topic }
    const [quizScores, setQuizScores] = useState({}); // { chapterId: { score, taken } }

    useEffect(() => {
        setLoading(true);
        Promise.all([
            api.get(`/api/public/categories/${id}`),
            api.get(`/api/public/categories/${id}/debouches`),
            api.get(`/api/public/categories/${id}/certifications`),
        ])
            .then(([catRes, debRes, certRes]) => {
                setCategory(catRes.data.category || catRes.data.data || catRes.data);
                setDebouches(debRes.data.debouches || debRes.data.data || debRes.data || []);
                const certs = certRes.data.certifications || certRes.data.data || certRes.data || [];
                setCertifications(Array.isArray(certs) ? certs : []);
            })
            .catch(() => {})
            .finally(() => setLoading(false));
    }, [id]);

    // Scroll to section after it renders
    useEffect(() => {
        if (!scrollTarget) return;
        const el = document.getElementById(`section-${scrollTarget}`);
        if (el) {
            el.scrollIntoView({ behavior: 'smooth', block: 'start' });
            setScrollTarget(null);
        }
    }, [scrollTarget, activeTab]);

    // Fetch courses when cours tab is opened
    useEffect(() => {
        if (activeTab === 'cours' && ues.length === 0 && !loadingCours) {
            setLoadingCours(true);
            api.get(`/api/public/categories/${id}/cours`)
                .then(res => setUes(res.data.ues || []))
                .catch(() => {})
                .finally(() => setLoadingCours(false));
        }
    }, [activeTab]);

    // Fetch chapters when a UE is expanded (authenticated users)
    const fetchChapters = useCallback((ueId) => {
        if (!user) return;
        if (chaptersMap[ueId]) return; // already loaded
        setLoadingChapters(ueId);
        api.get(`/api/structured-learning/ue/${ueId}/chapters`)
            .then(res => {
                const chs = res.data.chapters || res.data.data || res.data || [];
                setChaptersMap(prev => ({ ...prev, [ueId]: chs }));
                // Extract quiz scores from chapters
                const scores = {};
                chs.forEach(ch => {
                    if (ch.quiz_score !== undefined && ch.quiz_score !== null) {
                        scores[ch.id] = { score: ch.quiz_score, taken: true };
                    } else if (ch.latest_quiz_result) {
                        scores[ch.id] = { score: ch.latest_quiz_result.score ?? ch.latest_quiz_result.percentage, taken: true };
                    }
                });
                setQuizScores(prev => ({ ...prev, ...scores }));
            })
            .catch(() => {
                setChaptersMap(prev => ({ ...prev, [ueId]: [] }));
            })
            .finally(() => setLoadingChapters(null));
    }, [user, chaptersMap]);

    // Fetch lacunes for this category
    const fetchLacunes = useCallback(() => {
        if (!user) return;
        setLoadingLacunes(true);
        api.get(`/api/structured-learning/user/lacunes`, { params: { category_id: id } })
            .then(res => {
                setLacunes(res.data.lacunes || res.data.data || res.data || []);
            })
            .catch(() => setLacunes([]))
            .finally(() => setLoadingLacunes(false));
    }, [user, id]);

    // Load lacunes when showLacunes is toggled on
    useEffect(() => {
        if (showLacunes && lacunes.length === 0 && !loadingLacunes) {
            fetchLacunes();
        }
    }, [showLacunes]);

    // When UE is expanded, fetch its chapters
    useEffect(() => {
        if (expandedUe && user) {
            fetchChapters(expandedUe);
        }
    }, [expandedUe, user]);

    const handleQuizComplete = (resultsData) => {
        // Update quiz scores
        if (quizModal) {
            setQuizScores(prev => ({
                ...prev,
                [quizModal.chapterId]: { score: resultsData.score ?? resultsData.percentage ?? 0, taken: true }
            }));
        }
        // Refresh lacunes if visible
        if (showLacunes) fetchLacunes();
        // Refresh chapter data
        if (expandedUe) {
            setChaptersMap(prev => {
                const copy = { ...prev };
                delete copy[expandedUe];
                return copy;
            });
            fetchChapters(expandedUe);
        }
    };

    if (loading) {
        return (
            <PageShell>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: 320 }}>
                    <div style={{ textAlign: 'center' }}>
                        <div style={{ width: 44, height: 44, border: `3px solid ${C.mint}`, borderTopColor: TEAL, borderRadius: '50%', margin: '0 auto 14px', animation: 'spin 0.8s linear infinite' }}></div>
                        <span style={{ color: C.muted, fontSize: 14 }}>{t('common.loading')}</span>
                    </div>
                </div>
                <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
            </PageShell>
        );
    }

    if (!category) {
        return (
            <PageShell>
                <PageTop title={tr('Formation', 'Programme')} />
                <div style={{ padding: '60px 0', textAlign: 'center' }}>
                    <i className="fas fa-circle-exclamation" style={{ fontSize: 48, color: C.green300, marginBottom: 16 }}></i>
                    <p style={{ color: C.muted, fontSize: 16 }}>{tr('Formation introuvable.', 'Programme not found.')}</p>
                    <Link to="/formations" style={{ color: C.green700, fontWeight: 700, textDecoration: 'none', marginTop: 12, display: 'inline-block' }}>&larr; {tr('Retour aux formations', 'Back to programmes')}</Link>
                </div>
            </PageShell>
        );
    }

    const stats = [
        { icon: 'fas fa-book', value: category.courses_count ?? 0, label: tr('Cours', 'Courses'), color: TEAL, scrollTo: 'section-action-cards', tab: 'cours' },
        { icon: 'fas fa-briefcase', value: category.debouches_count ?? debouches.length, label: t('categories.debouches'), color: C.green700, scrollTo: 'section-debouches', tab: 'debouches' },
        { icon: 'fas fa-certificate', value: category.certifications_count ?? certifications.length, label: 'Certifications', color: NAVY, scrollTo: 'section-certifications', tab: 'certifications' },
    ];

    const actionCards = [
        {
            key: 'cours',
            icon: 'fas fa-book-open',
            title: tr('Cours', 'Courses'),
            desc: tr('Accédez aux cours et supports pédagogiques de cette spécialité.', 'Access the courses and learning materials for this speciality.'),
            color: TEAL,
            bg: C.mint,
        },
        {
            key: 'debouches',
            icon: 'fas fa-briefcase',
            title: tr('Débouchés', 'Careers'),
            desc: tr('Découvrez les métiers et opportunités accessibles après cette formation.', 'Discover the careers and opportunities open after this programme.'),
            color: C.green700,
            bg: '#fef2f2',
        },
        {
            key: 'certifications',
            icon: 'fas fa-certificate',
            title: 'Certifications',
            desc: tr('Accédez aux certifications disponibles pour cette spécialité.', 'Access the certifications available for this speciality.'),
            color: NAVY,
            bg: C.mint,
        },
    ];

    const typeIcon = (type) => {
        switch (type) {
            case 'pdf': return 'fas fa-file-pdf';
            case 'course': return 'fas fa-book';
            default: return 'fas fa-file-alt';
        }
    };

    const typeColor = (type) => {
        switch (type) {
            case 'pdf': return C.green700;
            case 'course': return TEAL;
            default: return '#6b7280';
        }
    };

    // Calculate UE progress (% chapters with passing quiz)
    const getUeProgress = (ueId) => {
        const chapters = chaptersMap[ueId];
        if (!chapters || chapters.length === 0) return null;
        const passed = chapters.filter(ch => {
            const s = quizScores[ch.id];
            return s && s.taken && s.score >= 70;
        }).length;
        return Math.round((passed / chapters.length) * 100);
    };

    // Group lacunes by UE -> Chapter
    const groupedLacunes = {};
    lacunes.forEach(lac => {
        const ueKey = lac.ue_name || lac.ue_id || tr('Autre', 'Other');
        const chKey = lac.chapter_title || lac.chapter_name || lac.chapter_id || tr('General', 'General');
        if (!groupedLacunes[ueKey]) groupedLacunes[ueKey] = {};
        if (!groupedLacunes[ueKey][chKey]) groupedLacunes[ueKey][chKey] = [];
        groupedLacunes[ueKey][chKey].push(lac);
    });

    // Render a chapter item inside an expanded UE
    const renderChapter = (chapter, ue) => {
        const chScore = quizScores[chapter.id];
        const lacCount = chapter.lacunes_count ?? chapter.active_lacunes_count ?? 0;
        const docs = chapter.documents || chapter.knowledge_documents || [];

        return (
            <div key={chapter.id} style={{
                background: C.mint50, borderRadius: 14, padding: '18px 20px',
                border: '1px solid #e5e7eb', marginBottom: 12,
            }}>
                {/* Chapter header */}
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: 14, marginBottom: docs.length > 0 ? 14 : 0 }}>
                    <div style={{
                        width: 38, height: 38, borderRadius: 10, flexShrink: 0,
                        background: `linear-gradient(135deg, ${TEAL}20, ${NAVY}15)`,
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontWeight: 800, fontSize: 14, color: NAVY,
                    }}>
                        {chapter.order ?? chapter.chapter_number ?? '#'}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                            <h5 style={{ fontSize: 14, fontWeight: 700, color: NAVY, margin: 0 }}>
                                {chapter.title || chapter.name}
                            </h5>
                            {chScore && chScore.taken && (
                                <span style={{
                                    fontSize: 10, fontWeight: 700, padding: '2px 8px', borderRadius: 20,
                                    background: scoreBg(chScore.score), color: scoreColor(chScore.score),
                                    border: `1px solid ${scoreColor(chScore.score)}30`,
                                }}>
                                    {Math.round(chScore.score)}%
                                </span>
                            )}
                            {lacCount > 0 && (
                                <span style={{
                                    fontSize: 10, fontWeight: 700, padding: '2px 8px', borderRadius: 20,
                                    background: '#fef2f2', color: '#ef4444', border: '1px solid #fecaca',
                                }}>
                                    {lacCount} {tr(`lacune${lacCount > 1 ? 's' : ''}`, lacCount > 1 ? 'gaps' : 'gap')}
                                </span>
                            )}
                        </div>
                        {chapter.description && (
                            <p style={{ fontSize: 12, color: '#6b7280', lineHeight: 1.6, margin: '6px 0 0' }}>{chapter.description}</p>
                        )}
                        {chapter.estimated_time && (
                            <span style={{ fontSize: 11, color: '#9ca3af', display: 'inline-flex', alignItems: 'center', gap: 4, marginTop: 4 }}>
                                <i className="fas fa-clock" style={{ fontSize: 10 }}></i> {chapter.estimated_time}
                            </span>
                        )}
                    </div>
                    {/* Quiz button (authenticated only) */}
                    {user && (
                        <button onClick={() => setQuizModal({ chapterId: chapter.id, chapterTitle: chapter.title || chapter.name })}
                            style={{
                                padding: '8px 14px', borderRadius: 10, border: 'none', flexShrink: 0,
                                background: chScore && chScore.taken && chScore.score >= 70
                                    ? `linear-gradient(135deg, #22c55e, #16a34a)`
                                    : GRADIENT,
                                color: 'white', fontWeight: 600, fontSize: 11, cursor: 'pointer',
                                display: 'flex', alignItems: 'center', gap: 5,
                                boxShadow: '0 2px 8px rgba(91,188,180,0.2)', fontFamily: 'inherit',
                            }}>
                            <i className={chScore && chScore.taken ? 'fas fa-redo' : 'fas fa-play'} style={{ fontSize: 10 }}></i>
                            {chScore && chScore.taken ? tr('Refaire', 'Retake') : tr('Faire le Quiz', 'Take the Quiz')}
                        </button>
                    )}
                </div>

                {/* Chapter documents */}
                {docs.length > 0 && (
                    <div className="cd-chapter-docs-row" style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                        {docs.map(doc => (
                            <div key={doc.id} style={{
                                display: 'flex', alignItems: 'center', gap: 8,
                                padding: '8px 12px', borderRadius: 10,
                                background: 'white', border: `1px solid ${C.line}`, flex: '1 1 auto', minWidth: 180,
                            }}>
                                <div style={{ width: 28, height: 28, borderRadius: 8, background: `${typeColor(doc.type)}15`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                                    <i className={typeIcon(doc.type)} style={{ fontSize: 12, color: typeColor(doc.type) }}></i>
                                </div>
                                <span style={{ fontSize: 12, fontWeight: 500, color: NAVY, flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{doc.title}</span>
                                {user && (
                                    <button onClick={() => navigate(`/cours/${doc.id}/revision?title=${encodeURIComponent(doc.title)}&ue=${encodeURIComponent(ue.nom)}&file=${encodeURIComponent(doc.file_path || '')}&cat=${id}`)}
                                        style={{ fontSize: 10, fontWeight: 600, padding: '4px 8px', borderRadius: 6, background: TEAL, color: 'white', border: 'none', cursor: 'pointer', flexShrink: 0, fontFamily: 'inherit' }}>
                                        <i className="fas fa-eye" style={{ fontSize: 9 }}></i>
                                    </button>
                                )}
                            </div>
                        ))}
                    </div>
                )}
            </div>
        );
    };

    const shortName = prettyName(category.name);
    const imgUrl = category.image && !imgErr ? (String(category.image).startsWith('http') ? category.image : `/storage/${category.image}`) : null;
    const openTab = (key) => {
        const opening = activeTab !== key;
        setActiveTab(opening ? key : null);
        if (opening) setScrollTarget(key);
    };
    const startCourse = () => { setActiveTab('cours'); setScrollTarget('cours'); };
    const nCours = category.courses_count;
    const nDeb = category.debouches_count ?? debouches.length;
    const nCert = category.certifications_count ?? certifications.length;
    const mainRows = [
        { icon: 'fa-file-video', label: tr('Cours (PDF & Vidéos)', 'Courses (PDF & Videos)'), sub: nCours != null ? `${nCours} ${tr('cours', nCours > 1 ? 'courses' : 'course')}` : null, onClick: () => openTab('cours'), open: activeTab === 'cours' },
        { icon: 'fa-file-lines', label: tr("Bibliothèque d'Épreuves", 'Past Papers Library'), to: '/sujets' },
        { icon: 'fa-pen-to-square', label: tr('Quiz Interactifs', 'Interactive Quizzes'), to: '/evaluations' },
        { icon: 'fa-file-signature', label: tr('Fiches de Révision', 'Revision Sheets'), to: '/fiches' },
    ];
    const moreRows = [
        { icon: 'fa-circle-play', label: tr('Vidéos de la spécialité', 'Speciality videos'), sub: category.videos_count != null ? `${category.videos_count} ${tr(`vidéo${category.videos_count > 1 ? 's' : ''}`, category.videos_count > 1 ? 'videos' : 'video')}` : null, to: `/formations/${id}/videos` },
        { icon: 'fa-route', label: tr("Parcours d'apprentissage", 'Learning path'), sub: category.roadmap_steps_count ? `${category.roadmap_steps_count} ${tr('étapes', 'steps')}` : null, to: `/formations/${id}/roadmap` },
        { icon: 'fa-briefcase', label: tr('Débouchés', 'Careers'), sub: `${nDeb} ${tr(`métier${nDeb > 1 ? 's' : ''}`, nDeb > 1 ? 'careers' : 'career')}`, onClick: () => openTab('debouches'), open: activeTab === 'debouches' },
        { icon: 'fa-certificate', label: 'Certifications', sub: `${nCert} ${tr(`disponible${nCert > 1 ? 's' : ''}`, 'available')}`, onClick: () => openTab('certifications'), open: activeTab === 'certifications' },
    ];
    const renderRow = (r) => {
        const inner = (
            <>
                <span className="cd-row-ic"><i className={`fas ${r.icon}`}></i></span>
                <span className="cd-row-tx">{r.label}{r.sub && <small>{r.sub}</small>}</span>
                <i className={`fas fa-chevron-${r.open === undefined ? 'right' : r.open ? 'up' : 'down'} cd-row-chev`}></i>
            </>
        );
        return r.to
            ? <Link key={r.label} to={r.to} className="cd-row">{inner}</Link>
            : <button key={r.label} type="button" onClick={r.onClick} className={`cd-row ${r.open ? 'on' : ''}`}>{inner}</button>;
    };

    return (
        <PageShell>
            <PageTop title={shortName} />

            {/* === EN-TETE DE LA SPECIALITE (maquette) === */}
            <section className="cd-top" id="section-action-cards">
                <div className="cd-hero">
                    {imgUrl
                        ? <img src={imgUrl} alt={shortName} onError={() => setImgErr(true)} />
                        : <div className="cd-hero-fb"><i className={`fas ${filiereIcon(category.filiere_name || category.name)}`}></i></div>}
                    {category.filiere_name && (
                        <Link to="/formations" className="cd-hero-tag"><i className="fas fa-layer-group"></i> {category.filiere_name}</Link>
                    )}
                </div>
                <div className="cd-info">
                    {category.description && (
                        <div className="cd-desc-wrap">
                            <p className={`cd-desc ${descOpen ? 'open' : ''}`}>{category.description}</p>
                            {category.description.length > 180 && (
                                <button type="button" className="cd-more" onClick={() => setDescOpen(o => !o)}>
                                    {descOpen ? tr('Voir moins', 'Show less') : tr('Lire la suite', 'Read more')} <i className={`fas fa-chevron-${descOpen ? 'up' : 'down'}`}></i>
                                </button>
                            )}
                        </div>
                    )}
                    <div className="cd-rows">{mainRows.map(renderRow)}</div>
                    <PrimaryButton onClick={startCourse} className="cd-start" style={{ width: '100%', marginTop: 18, borderRadius: 18 }}>
                        <span className="cd-play"><i className="fas fa-play"></i></span> {tr('Commencer le cours', 'Start the course')}
                    </PrimaryButton>
                </div>
            </section>

            <section className="cd-more-sec">
                <h2 className="cd-h2">{tr('Explorer aussi', 'Explore more')}</h2>
                <div className="cd-rows cd-rows-grid">{moreRows.map(renderRow)}</div>
            </section>

            {/* === COURS PANEL (Enhanced with Chapters) === */}
            {activeTab === 'cours' && (
                <section id="section-cours" style={{ padding: '36px 0 0' }}>
                    <div style={W}>
                        <div style={{ background: 'white', borderRadius: 20, padding: '32px 32px 24px', border: `1px solid ${C.line}`, boxShadow: '0 4px 20px rgba(0,0,0,0.04)' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 28 }}>
                                <div style={{ width: 40, height: 40, borderRadius: 12, background: C.mint, display: 'flex', alignItems: 'center', justifyContent: 'center', color: TEAL, fontSize: 18 }}>
                                    <i className="fas fa-book-open"></i>
                                </div>
                                <div style={{ flex: 1 }}>
                                    <h3 style={{ fontSize: 18, fontWeight: 800, color: NAVY, margin: 0 }}>{tr("Unités d'enseignement", 'Teaching units')}</h3>
                                    <p style={{ fontSize: 13, color: '#9ca3af', margin: '2px 0 0' }}>{tr('Cliquez sur une UE pour découvrir ses chapitres et quiz', 'Click on a unit to discover its chapters and quizzes')}</p>
                                </div>
                                {/* Lacunes toggle button (authenticated only) */}
                                {user && (
                                    <button onClick={() => { setShowLacunes(!showLacunes); if (!showLacunes) setScrollTarget('lacunes-section'); }}
                                        style={{
                                            padding: '8px 16px', borderRadius: 10, border: showLacunes ? `1.5px solid #ef4444` : '1.5px solid #e5e7eb',
                                            background: showLacunes ? '#fef2f2' : 'white', color: showLacunes ? '#ef4444' : '#6b7280',
                                            fontWeight: 600, fontSize: 12, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6, fontFamily: 'inherit',
                                        }}>
                                        <i className="fas fa-exclamation-triangle" style={{ fontSize: 11 }}></i>
                                        {tr('Mes Lacunes', 'My Gaps')}
                                    </button>
                                )}
                            </div>

                            {loadingCours ? (
                                <div style={{ textAlign: 'center', padding: '40px 0' }}>
                                    <div style={{ width: 36, height: 36, border: '3px solid #e5e7eb', borderTopColor: TEAL, borderRadius: '50%', margin: '0 auto 12px', animation: 'spin 0.8s linear infinite' }}></div>
                                    <p style={{ fontSize: 13, color: '#9ca3af' }}>{tr('Chargement des cours...', 'Loading courses...')}</p>
                                </div>
                            ) : ues.length === 0 ? (
                                <div style={{ textAlign: 'center', padding: '40px 0', color: '#9ca3af' }}>
                                    <i className="fas fa-book" style={{ fontSize: 36, marginBottom: 12, display: 'block', opacity: 0.3 }}></i>
                                    <p style={{ fontSize: 14 }}>{tr('Aucun cours disponible pour le moment.', 'No courses available at the moment.')}</p>
                                </div>
                            ) : (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                                    {ues.map((ue) => {
                                        const isOpen = expandedUe === ue.id;
                                        const docs = ue.knowledge_documents || [];
                                        const chapters = chaptersMap[ue.id] || [];
                                        const hasChapters = chapters.length > 0;
                                        const isLoadingCh = loadingChapters === ue.id;
                                        const ueProgress = getUeProgress(ue.id);

                                        return (
                                            <div key={ue.id} style={{
                                                background: 'white', borderRadius: 16, overflow: 'hidden',
                                                border: isOpen ? `2px solid ${TEAL}` : `1px solid ${C.line}`,
                                                boxShadow: isOpen ? `0 8px 24px rgba(20,160,111,.12)` : '0 1px 4px rgba(0,0,0,0.04)',
                                                transition: 'all .2s',
                                            }}
                                                onMouseEnter={e => { if (!isOpen) { e.currentTarget.style.boxShadow = '0 6px 20px rgba(20,160,111,.10)'; e.currentTarget.style.transform = 'translateY(-2px)'; } }}
                                                onMouseLeave={e => { if (!isOpen) { e.currentTarget.style.boxShadow = '0 1px 4px rgba(0,0,0,0.04)'; e.currentTarget.style.transform = 'none'; } }}
                                            >
                                                {/* Color strip */}
                                                <div style={{ height: 4, background: GRADIENT }} />

                                                {/* Card body */}
                                                <button
                                                    onClick={() => setExpandedUe(isOpen ? null : ue.id)}
                                                    style={{
                                                        width: '100%', background: 'transparent', border: 'none',
                                                        padding: '18px 20px', cursor: 'pointer', textAlign: 'left',
                                                        display: 'flex', flexDirection: 'column', gap: 10,
                                                    }}
                                                >
                                                    <div style={{ display: 'flex', alignItems: 'center', gap: 12, width: '100%' }}>
                                                        <div style={{ width: 42, height: 42, borderRadius: 12, background: isOpen ? TEAL : `${TEAL}15`, color: isOpen ? 'white' : TEAL, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18, flexShrink: 0, transition: 'all .2s' }}>
                                                            <i className="fas fa-layer-group"></i>
                                                        </div>
                                                        <div style={{ flex: 1, minWidth: 0 }}>
                                                            <div style={{ fontSize: 14, fontWeight: 700, color: NAVY, lineHeight: 1.3 }}>{ue.nom}</div>
                                                            {/* Progress bar for UE */}
                                                            {user && ueProgress !== null && (
                                                                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 6 }}>
                                                                    <div style={{ flex: 1, height: 5, background: '#f3f4f6', borderRadius: 3, overflow: 'hidden' }}>
                                                                        <div style={{
                                                                            height: '100%', borderRadius: 3, transition: 'width 0.4s',
                                                                            width: `${ueProgress}%`,
                                                                            background: ueProgress >= 70 ? '#22c55e' : ueProgress >= 40 ? '#f59e0b' : '#ef4444',
                                                                        }} />
                                                                    </div>
                                                                    <span style={{ fontSize: 11, fontWeight: 700, color: ueProgress >= 70 ? '#22c55e' : ueProgress >= 40 ? '#f59e0b' : '#ef4444' }}>
                                                                        {ueProgress}%
                                                                    </span>
                                                                </div>
                                                            )}
                                                        </div>
                                                        <i className={`fas fa-chevron-${isOpen ? 'up' : 'down'}`} style={{ fontSize: 11, color: '#9ca3af', flexShrink: 0 }}></i>
                                                    </div>
                                                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                                                        {ue.code && <span style={{ fontSize: 10, fontWeight: 600, padding: '2px 8px', borderRadius: 20, background: '#f3f4f6', color: '#6b7280' }}>{ue.code}</span>}
                                                        <span style={{ fontSize: 10, fontWeight: 600, padding: '2px 8px', borderRadius: 20, background: C.mint50, color: C.green900 }}>S{ue.semestre}</span>
                                                        <span style={{ fontSize: 10, fontWeight: 600, padding: '2px 8px', borderRadius: 20, background: C.mint, color: TEAL }}>Coef. {ue.coefficient}</span>
                                                        <span style={{ fontSize: 10, fontWeight: 600, padding: '2px 8px', borderRadius: 20, background: `${TEAL}15`, color: TEAL }}>{docs.length} {tr('cours', docs.length > 1 ? 'courses' : 'course')}</span>
                                                        {hasChapters && <span style={{ fontSize: 10, fontWeight: 600, padding: '2px 8px', borderRadius: 20, background: `${NAVY}10`, color: NAVY }}>{chapters.length} chap.</span>}
                                                    </div>
                                                </button>

                                                {/* Expanded content */}
                                                {isOpen && (
                                                    <div style={{ borderTop: `1px solid ${C.line}` }}>

                                                        {/* Chapters section (structured learning) */}
                                                        {user && isLoadingCh && (
                                                            <div style={{ textAlign: 'center', padding: '24px 16px' }}>
                                                                <div style={{ width: 30, height: 30, border: '2px solid #e5e7eb', borderTopColor: TEAL, borderRadius: '50%', margin: '0 auto 10px', animation: 'spin 0.8s linear infinite' }}></div>
                                                                <p style={{ fontSize: 12, color: '#9ca3af', margin: 0 }}>{tr('Chargement des chapitres...', 'Loading chapters...')}</p>
                                                            </div>
                                                        )}

                                                        {user && hasChapters && (
                                                            <div style={{ padding: '16px 16px 8px' }}>
                                                                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
                                                                    <i className="fas fa-list-ol" style={{ fontSize: 13, color: NAVY }}></i>
                                                                    <span style={{ fontSize: 13, fontWeight: 700, color: NAVY }}>{tr('Chapitres', 'Chapters')} ({chapters.length})</span>
                                                                </div>
                                                                {chapters.map(ch => renderChapter(ch, ue))}
                                                            </div>
                                                        )}

                                                        {/* Fallback: flat documents (for non-auth or if no chapters) */}
                                                        {(!user || (!hasChapters && !isLoadingCh)) && docs.length > 0 && (
                                                            <div style={{ padding: '0 16px 16px' }}>
                                                                {user && !isLoadingCh && docs.length > 0 && (
                                                                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '12px 0 8px' }}>
                                                                        <i className="fas fa-file-alt" style={{ fontSize: 13, color: NAVY }}></i>
                                                                        <span style={{ fontSize: 13, fontWeight: 700, color: NAVY }}>Documents ({docs.length})</span>
                                                                    </div>
                                                                )}
                                                                {docs.map((doc) => (
                                                                    <div key={doc.id} style={{
                                                                        display: 'flex', alignItems: 'center', gap: 12,
                                                                        padding: '12px 14px', marginTop: 10, borderRadius: 12,
                                                                        background: C.mint50, border: `1px solid ${C.line}`,
                                                                    }}>
                                                                        <div style={{ width: 34, height: 34, borderRadius: 10, background: `${typeColor(doc.type)}15`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                                                                            <i className={typeIcon(doc.type)} style={{ fontSize: 14, color: typeColor(doc.type) }}></i>
                                                                        </div>
                                                                        <div style={{ flex: 1, minWidth: 0 }}>
                                                                            <div style={{ fontSize: 13, fontWeight: 600, color: NAVY }}>{doc.title}</div>
                                                                            <div style={{ fontSize: 10, color: '#9ca3af', textTransform: 'uppercase', marginTop: 2 }}>{doc.type}</div>
                                                                        </div>
                                                                        {user && (
                                                                            <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
                                                                                <button onClick={() => navigate(`/cours/${doc.id}/revision?title=${encodeURIComponent(doc.title)}&ue=${encodeURIComponent(ue.nom)}&file=${encodeURIComponent(doc.file_path || '')}&cat=${id}`)}
                                                                                    style={{ fontSize: 11, fontWeight: 600, padding: '6px 12px', borderRadius: 8, background: GRADIENT, color: 'white', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4, boxShadow: '0 2px 6px rgba(91,188,180,0.25)', fontFamily: 'inherit' }}
                                                                                    title={tr('Reviser ce cours', 'Revise this course')}
                                                                                >
                                                                                    <i className="fas fa-book-reader" style={{ fontSize: 10 }}></i> {tr('Cours', 'Courses')}
                                                                                </button>
                                                                                <button onClick={() => navigate(`/cours/${doc.id}/revision?title=${encodeURIComponent(doc.title)}&ue=${encodeURIComponent(ue.nom)}&file=${encodeURIComponent(doc.file_path || '')}&cat=${id}&tab=audio`)}
                                                                                    style={{ fontSize: 11, fontWeight: 600, padding: '6px 10px', borderRadius: 8, background: '#1B2A4A', color: 'white', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4, fontFamily: 'inherit' }}
                                                                                    title={tr('Lecon Audio IA', 'AI audio lesson')}
                                                                                >
                                                                                    <i className="fas fa-headphones" style={{ fontSize: 10 }}></i> Audio
                                                                                </button>
                                                                                <button onClick={() => navigate(`/cours/${doc.id}/revision?title=${encodeURIComponent(doc.title)}&ue=${encodeURIComponent(ue.nom)}&file=${encodeURIComponent(doc.file_path || '')}&cat=${id}&tab=video`)}
                                                                                    style={{ fontSize: 11, fontWeight: 600, padding: '6px 10px', borderRadius: 8, background: '#8B5CF6', color: 'white', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4, fontFamily: 'inherit' }}
                                                                                    title={tr('Lecon Video IA', 'AI video lesson')}
                                                                                >
                                                                                    <i className="fas fa-film" style={{ fontSize: 10 }}></i> Video
                                                                                </button>
                                                                            </div>
                                                                        )}
                                                                    </div>
                                                                ))}
                                                            </div>
                                                        )}

                                                        {/* Both chapters and documents exist: show docs below chapters */}
                                                        {user && hasChapters && docs.length > 0 && (
                                                            <div style={{ padding: '0 16px 16px' }}>
                                                                <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 0 8px', borderTop: '1px dashed #e5e7eb', marginTop: 4 }}>
                                                                    <i className="fas fa-file-alt" style={{ fontSize: 13, color: '#6b7280' }}></i>
                                                                    <span style={{ fontSize: 12, fontWeight: 600, color: '#6b7280' }}>{tr('Tous les documents', 'All documents')} ({docs.length})</span>
                                                                </div>
                                                                {docs.map((doc) => (
                                                                    <div key={doc.id} style={{
                                                                        display: 'flex', alignItems: 'center', gap: 12,
                                                                        padding: '10px 14px', marginTop: 6, borderRadius: 10,
                                                                        background: C.mint50, border: `1px solid ${C.line}`,
                                                                    }}>
                                                                        <div style={{ width: 30, height: 30, borderRadius: 8, background: `${typeColor(doc.type)}15`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                                                                            <i className={typeIcon(doc.type)} style={{ fontSize: 12, color: typeColor(doc.type) }}></i>
                                                                        </div>
                                                                        <div style={{ flex: 1, minWidth: 0 }}>
                                                                            <div style={{ fontSize: 12, fontWeight: 600, color: NAVY }}>{doc.title}</div>
                                                                        </div>
                                                                        <div style={{ display: 'flex', gap: 5, flexShrink: 0 }}>
                                                                            <button onClick={() => navigate(`/cours/${doc.id}/revision?title=${encodeURIComponent(doc.title)}&ue=${encodeURIComponent(ue.nom)}&file=${encodeURIComponent(doc.file_path || '')}&cat=${id}`)}
                                                                                style={{ fontSize: 10, fontWeight: 600, padding: '5px 10px', borderRadius: 7, background: GRADIENT, color: 'white', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 3, fontFamily: 'inherit' }}>
                                                                                <i className="fas fa-book-reader" style={{ fontSize: 9 }}></i> {tr('Cours', 'Courses')}
                                                                            </button>
                                                                            <button onClick={() => navigate(`/cours/${doc.id}/revision?title=${encodeURIComponent(doc.title)}&ue=${encodeURIComponent(ue.nom)}&file=${encodeURIComponent(doc.file_path || '')}&cat=${id}&tab=audio`)}
                                                                                style={{ fontSize: 10, fontWeight: 600, padding: '5px 8px', borderRadius: 7, background: '#1B2A4A', color: 'white', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 3, fontFamily: 'inherit' }}>
                                                                                <i className="fas fa-headphones" style={{ fontSize: 9 }}></i>
                                                                            </button>
                                                                            <button onClick={() => navigate(`/cours/${doc.id}/revision?title=${encodeURIComponent(doc.title)}&ue=${encodeURIComponent(ue.nom)}&file=${encodeURIComponent(doc.file_path || '')}&cat=${id}&tab=video`)}
                                                                                style={{ fontSize: 10, fontWeight: 600, padding: '5px 8px', borderRadius: 7, background: '#8B5CF6', color: 'white', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 3, fontFamily: 'inherit' }}>
                                                                                <i className="fas fa-film" style={{ fontSize: 9 }}></i>
                                                                            </button>
                                                                        </div>
                                                                    </div>
                                                                ))}
                                                            </div>
                                                        )}

                                                        {(!user || (!hasChapters && !isLoadingCh)) && docs.length === 0 && (
                                                            <div style={{ padding: '16px 20px', textAlign: 'center', color: '#9ca3af', fontSize: 13 }}>
                                                                {tr('Aucun cours pour cette UE.', 'No courses for this unit.')}
                                                            </div>
                                                        )}
                                                    </div>
                                                )}
                                            </div>
                                        );
                                    })}
                                </div>
                            )}

                            {/* === PROGRESS OVERVIEW (authenticated) === */}
                            {user && ues.length > 0 && Object.keys(chaptersMap).length > 0 && (
                                <div style={{ marginTop: 28, padding: '24px', background: C.mint50, borderRadius: 16, border: '1px solid #e5e7eb' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 18 }}>
                                        <i className="fas fa-chart-bar" style={{ fontSize: 16, color: TEAL }}></i>
                                        <h4 style={{ fontSize: 16, fontWeight: 800, color: NAVY, margin: 0 }}>{tr('Progression globale', 'Overall progress')}</h4>
                                    </div>
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                                        {ues.map(ue => {
                                            const prog = getUeProgress(ue.id);
                                            if (prog === null) return null;
                                            return (
                                                <div key={ue.id} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                                                    <span style={{ fontSize: 12, fontWeight: 600, color: NAVY, minWidth: 140, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{ue.nom}</span>
                                                    <div style={{ flex: 1, height: 8, background: '#e5e7eb', borderRadius: 4, overflow: 'hidden' }}>
                                                        <div style={{
                                                            height: '100%', borderRadius: 4, transition: 'width 0.5s',
                                                            width: `${prog}%`,
                                                            background: prog >= 70 ? `linear-gradient(90deg, #22c55e, #16a34a)` : prog >= 40 ? `linear-gradient(90deg, #f59e0b, #d97706)` : `linear-gradient(90deg, #ef4444, #dc2626)`,
                                                        }} />
                                                    </div>
                                                    <span style={{ fontSize: 12, fontWeight: 700, color: prog >= 70 ? '#22c55e' : prog >= 40 ? '#f59e0b' : '#ef4444', minWidth: 36, textAlign: 'right' }}>{prog}%</span>
                                                </div>
                                            );
                                        })}
                                        {/* Overall */}
                                        {(() => {
                                            const progs = ues.map(ue => getUeProgress(ue.id)).filter(p => p !== null);
                                            if (progs.length === 0) return null;
                                            const overall = Math.round(progs.reduce((a, b) => a + b, 0) / progs.length);
                                            return (
                                                <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 6, paddingTop: 10, borderTop: '1px solid #e5e7eb' }}>
                                                    <span style={{ fontSize: 13, fontWeight: 800, color: NAVY, minWidth: 140 }}>{tr('Maîtrise globale', 'Overall mastery')}</span>
                                                    <div style={{ flex: 1, height: 10, background: '#e5e7eb', borderRadius: 5, overflow: 'hidden' }}>
                                                        <div style={{
                                                            height: '100%', borderRadius: 5, transition: 'width 0.5s',
                                                            width: `${overall}%`,
                                                            background: GRADIENT,
                                                        }} />
                                                    </div>
                                                    <span style={{ fontSize: 14, fontWeight: 800, color: NAVY, minWidth: 36, textAlign: 'right' }}>{overall}%</span>
                                                </div>
                                            );
                                        })()}
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </section>
            )}

            {/* === LACUNES SECTION === */}
            {activeTab === 'cours' && showLacunes && user && (
                <section id="section-lacunes-section" style={{ padding: '24px 0 0' }}>
                    <div style={W}>
                        <div style={{ background: 'white', borderRadius: 20, padding: '28px 28px 20px', border: '1px solid #fecaca', boxShadow: '0 4px 20px rgba(239,68,68,0.06)' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 24 }}>
                                <div style={{ width: 40, height: 40, borderRadius: 12, background: '#fef2f2', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#ef4444', fontSize: 18 }}>
                                    <i className="fas fa-exclamation-triangle"></i>
                                </div>
                                <div>
                                    <h3 style={{ fontSize: 18, fontWeight: 800, color: NAVY, margin: 0 }}>{tr('Mes Lacunes', 'My Gaps')}</h3>
                                    <p style={{ fontSize: 13, color: '#9ca3af', margin: '2px 0 0' }}>{tr("Points à retravailler identifiés par l'IA", 'Points to work on, identified by the AI')}</p>
                                </div>
                                <button onClick={fetchLacunes} style={{ marginLeft: 'auto', padding: '6px 12px', borderRadius: 8, border: '1px solid #e5e7eb', background: 'white', color: '#6b7280', fontSize: 11, fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4, fontFamily: 'inherit' }}>
                                    <i className="fas fa-sync-alt" style={{ fontSize: 10 }}></i> {tr('Actualiser', 'Refresh')}
                                </button>
                            </div>

                            {loadingLacunes ? (
                                <div style={{ textAlign: 'center', padding: '30px 0' }}>
                                    <div style={{ width: 30, height: 30, border: '2px solid #e5e7eb', borderTopColor: '#ef4444', borderRadius: '50%', margin: '0 auto 10px', animation: 'spin 0.8s linear infinite' }}></div>
                                    <p style={{ fontSize: 12, color: '#9ca3af' }}>{tr('Chargement des lacunes...', 'Loading gaps...')}</p>
                                </div>
                            ) : lacunes.length === 0 ? (
                                <div style={{ textAlign: 'center', padding: '30px 0', color: '#9ca3af' }}>
                                    <i className="fas fa-check-circle" style={{ fontSize: 36, color: '#22c55e', marginBottom: 12, display: 'block' }}></i>
                                    <p style={{ fontSize: 14, fontWeight: 600, color: '#22c55e' }}>{tr('Aucune lacune detectee !', 'No gaps detected!')}</p>
                                    <p style={{ fontSize: 12, color: '#9ca3af' }}>{tr('Continuez à passer les quiz pour identifier vos points faibles.', 'Keep taking quizzes to identify your weak points.')}</p>
                                </div>
                            ) : (
                                <div>
                                    {Object.entries(groupedLacunes).map(([ueName, chapters]) => (
                                        <div key={ueName} style={{ marginBottom: 20 }}>
                                            <h5 style={{ fontSize: 14, fontWeight: 700, color: NAVY, marginBottom: 10, display: 'flex', alignItems: 'center', gap: 6 }}>
                                                <i className="fas fa-layer-group" style={{ fontSize: 12, color: TEAL }}></i>
                                                {ueName}
                                            </h5>
                                            {Object.entries(chapters).map(([chName, lacs]) => (
                                                <div key={chName} style={{ marginBottom: 12, paddingLeft: 20 }}>
                                                    <h6 style={{ fontSize: 12, fontWeight: 600, color: '#6b7280', marginBottom: 8 }}>
                                                        <i className="fas fa-bookmark" style={{ fontSize: 10, marginRight: 4 }}></i>
                                                        {chName}
                                                    </h6>
                                                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                                                        {lacs.map((lac, idx) => (
                                                            <div key={lac.id || idx} style={{
                                                                display: 'flex', alignItems: 'center', gap: 12,
                                                                padding: '10px 14px', borderRadius: 10,
                                                                background: C.mint50, border: `1px solid ${C.line}`,
                                                            }}>
                                                                <div style={{ flex: 1, minWidth: 0 }}>
                                                                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                                                                        <span style={{ fontSize: 13, fontWeight: 600, color: NAVY }}>{lac.topic || lac.description}</span>
                                                                        {lac.severity && (
                                                                            <span style={{
                                                                                fontSize: 9, fontWeight: 700, padding: '1px 7px', borderRadius: 20,
                                                                                background: lac.severity === 'high' ? '#ef4444' : lac.severity === 'medium' ? '#f59e0b' : '#9ca3af',
                                                                                color: 'white', textTransform: 'uppercase',
                                                                            }}>{lac.severity}</span>
                                                                        )}
                                                                        {lac.status && (
                                                                            <span style={{
                                                                                fontSize: 9, fontWeight: 600, padding: '1px 7px', borderRadius: 20,
                                                                                background: lac.status === 'resolved' ? '#f0fdf4' : lac.status === 'improving' ? '#fffbeb' : '#f3f4f6',
                                                                                color: lac.status === 'resolved' ? '#22c55e' : lac.status === 'improving' ? '#f59e0b' : '#6b7280',
                                                                                border: `1px solid ${lac.status === 'resolved' ? '#d1fae5' : lac.status === 'improving' ? '#fde68a' : '#e5e7eb'}`,
                                                                            }}>{lac.status}</span>
                                                                        )}
                                                                    </div>
                                                                </div>
                                                                <div style={{ display: 'flex', gap: 5, flexShrink: 0 }}>
                                                                    {lac.revision_card && (
                                                                        <button onClick={() => {/* Could open a modal or navigate */}}
                                                                            style={{ fontSize: 10, fontWeight: 600, padding: '5px 10px', borderRadius: 7, background: C.mint, color: TEAL, border: `1px solid ${TEAL}40`, cursor: 'pointer', fontFamily: 'inherit' }}>
                                                                            <i className="fas fa-sticky-note" style={{ fontSize: 9, marginRight: 3 }}></i>{tr('Fiche', 'Sheet')}
                                                                        </button>
                                                                    )}
                                                                    <button onClick={() => setRetryLacune({ lacuneId: lac.id, topic: lac.topic || lac.description })}
                                                                        style={{ fontSize: 10, fontWeight: 600, padding: '5px 10px', borderRadius: 7, background: GRADIENT, color: 'white', border: 'none', cursor: 'pointer', fontFamily: 'inherit' }}>
                                                                        <i className="fas fa-redo" style={{ fontSize: 9, marginRight: 3 }}></i>{tr('Retenter', 'Retry')}
                                                                    </button>
                                                                </div>
                                                            </div>
                                                        ))}
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                </section>
            )}

            {/* === DEBOUCHES PANEL === */}
            {activeTab === 'debouches' && (
                <section id="section-debouches" style={{ padding: '36px 0 0' }}>
                    <div style={W}>
                        <div style={{ background: 'white', borderRadius: 20, padding: '32px 32px 24px', border: `1px solid ${C.line}`, boxShadow: '0 4px 20px rgba(0,0,0,0.04)' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 28 }}>
                                <div style={{ width: 40, height: 40, borderRadius: 12, background: C.mint, display: 'flex', alignItems: 'center', justifyContent: 'center', color: C.green700, fontSize: 18 }}><i className="fas fa-briefcase"></i></div>
                                <div>
                                    <h3 style={{ fontSize: 18, fontWeight: 800, color: NAVY, margin: 0 }}>{tr('Débouchés professionnels', 'Career opportunities')}</h3>
                                    <p style={{ fontSize: 13, color: '#9ca3af', margin: '2px 0 0' }}>{tr('Opportunités accessibles après cette formation', 'Opportunities open after this programme')}</p>
                                </div>
                            </div>
                            {debouches.length === 0 ? (
                                <div style={{ textAlign: 'center', padding: '40px 0', color: '#9ca3af' }}>
                                    <i className="fas fa-folder-open" style={{ fontSize: 36, marginBottom: 12, display: 'block', opacity: 0.4 }}></i>
                                    <p style={{ fontSize: 14 }}>{tr('Aucun débouché renseigné pour le moment.', 'No career listed at the moment.')}</p>
                                </div>
                            ) : (
                                <div className="cd-grid3">
                                    {debouches.map((d, i) => (
                                        <Link key={d.id || i} to={`/debouche/${d.id}`}
                                            style={{ background: '#fafafa', borderRadius: 14, padding: '20px 18px', border: '1px solid #f3f4f6', transition: 'all .2s', textDecoration: 'none', display: 'block' }}
                                            onMouseEnter={e => { e.currentTarget.style.borderColor = C.mintBorder; e.currentTarget.style.background = '#fff'; e.currentTarget.style.transform = 'translateY(-2px)'; }}
                                            onMouseLeave={e => { e.currentTarget.style.borderColor = '#f3f4f6'; e.currentTarget.style.background = '#fafafa'; e.currentTarget.style.transform = 'translateY(0)'; }}
                                        >
                                            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 14 }}>
                                                <div style={{ width: 42, height: 42, borderRadius: 12, background: C.mint, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18, color: C.green700, flexShrink: 0 }}><i className={d.icon || 'fas fa-briefcase'}></i></div>
                                                <div style={{ flex: 1 }}>
                                                    <h4 style={{ fontSize: 14, fontWeight: 700, color: NAVY, margin: '0 0 6px' }}>{d.title}</h4>
                                                    {d.description && <p style={{ fontSize: 12, color: '#9ca3af', lineHeight: 1.6, margin: 0, overflow: 'hidden', textOverflow: 'ellipsis', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }}>{d.description}</p>}
                                                </div>
                                                <i className="fas fa-chevron-right" style={{ fontSize: 11, color: '#d1d5db', marginTop: 6 }}></i>
                                            </div>
                                        </Link>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                </section>
            )}

            {/* === CERTIFICATIONS PANEL === */}
            {activeTab === 'certifications' && (
                <section id="section-certifications" style={{ padding: '36px 0 0' }}>
                    <div style={W}>
                        <div style={{ background: 'white', borderRadius: 20, padding: '32px 32px 24px', border: `1px solid ${C.line}`, boxShadow: '0 4px 20px rgba(0,0,0,0.04)' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 28 }}>
                                <div style={{ width: 40, height: 40, borderRadius: 12, background: C.mint, display: 'flex', alignItems: 'center', justifyContent: 'center', color: NAVY, fontSize: 18 }}><i className="fas fa-certificate"></i></div>
                                <div>
                                    <h3 style={{ fontSize: 18, fontWeight: 800, color: NAVY, margin: 0 }}>Certifications</h3>
                                    <p style={{ fontSize: 13, color: '#9ca3af', margin: '2px 0 0' }}>{tr('Certifications disponibles pour cette spécialité', 'Certifications available for this speciality')}</p>
                                </div>
                            </div>
                            {certifications.length === 0 ? (
                                <div style={{ textAlign: 'center', padding: '40px 0', color: '#9ca3af' }}>
                                    <i className="fas fa-certificate" style={{ fontSize: 36, marginBottom: 12, display: 'block', opacity: 0.3 }}></i>
                                    <p style={{ fontSize: 14 }}>{tr('Aucune certification disponible pour le moment.', 'No certification available at the moment.')}</p>
                                </div>
                            ) : (
                                <div className="cd-grid3">
                                    {certifications.map((c, i) => (
                                        <div key={c.id || i} style={{ background: '#fafafa', borderRadius: 14, padding: '20px 18px', border: '1px solid #f3f4f6' }}>
                                            <h4 style={{ fontSize: 14, fontWeight: 700, color: NAVY, margin: '0 0 6px' }}>{c.name || c.title}</h4>
                                            {c.description && <p style={{ fontSize: 12, color: '#9ca3af', lineHeight: 1.6, margin: 0 }}>{c.description}</p>}
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                </section>
            )}

            {/* === DEBOUCHES DEFAULT (when no tab active) === */}
            {activeTab === null && debouches.length > 0 && (
                <section style={{ padding: '48px 0 0' }}>
                    <div style={W}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
                            <h2 style={{ fontSize: 20, fontWeight: 800, color: NAVY, margin: 0 }}>{tr('Débouchés professionnels', 'Career opportunities')}</h2>
                            <span style={{ fontSize: 13, color: '#9ca3af' }}>{debouches.length} {tr(`métier${debouches.length > 1 ? 's' : ''}`, debouches.length > 1 ? 'careers' : 'career')}</span>
                        </div>
                        <div className="cd-grid3">
                            {debouches.map((d, i) => (
                                <Link key={d.id || i} to={`/debouche/${d.id}`}
                                    style={{ background: 'white', borderRadius: 16, padding: '22px 20px', border: `1px solid ${C.line}`, transition: 'all .2s', boxShadow: '0 1px 4px rgba(0,0,0,0.03)', textDecoration: 'none', display: 'block' }}
                                    onMouseEnter={e => { e.currentTarget.style.boxShadow = '0 8px 24px rgba(12,107,79,.10)'; e.currentTarget.style.borderColor = C.mintBorder; e.currentTarget.style.transform = 'translateY(-2px)'; }}
                                    onMouseLeave={e => { e.currentTarget.style.boxShadow = '0 1px 4px rgba(0,0,0,0.03)'; e.currentTarget.style.borderColor = '#f0f0f0'; e.currentTarget.style.transform = 'translateY(0)'; }}
                                >
                                    <div style={{ display: 'flex', alignItems: 'flex-start', gap: 14 }}>
                                        <div style={{ width: 44, height: 44, borderRadius: 12, background: C.mint, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20, color: C.green700, flexShrink: 0 }}><i className={d.icon || 'fas fa-briefcase'}></i></div>
                                        <div style={{ flex: 1 }}>
                                            <h4 style={{ fontSize: 14, fontWeight: 700, color: NAVY, margin: '0 0 6px' }}>{d.title}</h4>
                                            {d.description && <p style={{ fontSize: 12, color: '#9ca3af', lineHeight: 1.6, margin: 0, overflow: 'hidden', textOverflow: 'ellipsis', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }}>{d.description}</p>}
                                        </div>
                                        <i className="fas fa-chevron-right" style={{ fontSize: 11, color: '#d1d5db', marginTop: 6 }}></i>
                                    </div>
                                </Link>
                            ))}
                        </div>
                    </div>
                </section>
            )}

            {/* === QUIZ MODAL === */}
            {quizModal && (
                <QuizModal
                    chapterId={quizModal.chapterId}
                    chapterTitle={quizModal.chapterTitle}
                    onClose={() => setQuizModal(null)}
                    onQuizComplete={handleQuizComplete}
                />
            )}

            {/* === LACUNE RETRY MODAL === */}
            {retryLacune && (
                <LacuneRetryModal
                    lacuneId={retryLacune.lacuneId}
                    topic={retryLacune.topic}
                    onClose={() => { setRetryLacune(null); fetchLacunes(); }}
                    onComplete={() => fetchLacunes()}
                />
            )}

            <style>{cdCSS}{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
        </PageShell>
    );
}
