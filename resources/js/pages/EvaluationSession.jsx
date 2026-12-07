import { useEffect, useState, useRef, useCallback } from 'react';
import api from '../api';
import { tr } from '../i18n';

const TEAL = '#5BBCB4';
const NAVY = '#1B2A4A';

function pad(n) { return String(n).padStart(2, '0'); }

// Phases: 'select' -> 'register' -> 'exam' -> 'results'
export default function EvaluationSession() {
    const [phase, setPhase] = useState('select');

    // Session selection
    const [sessions, setSessions] = useState([]);
    const [loadingSessions, setLoadingSessions] = useState(true);
    const [selectedSession, setSelectedSession] = useState(null);
    const [search, setSearch] = useState('');

    // Registration
    const [form, setForm] = useState({ nom: '', prenom: '', matricule: '', specialite: '' });
    const [starting, setStarting] = useState(false);
    const [startError, setStartError] = useState('');

    // Exam
    const [attemptId, setAttemptId] = useState(null);
    const [questions, setQuestions] = useState([]);
    const [answers, setAnswers] = useState({});
    const [current, setCurrent] = useState(0);
    const [secondsLeft, setSecondsLeft] = useState(null);
    const [sessionTitle, setSessionTitle] = useState('');
    const timerRef = useRef(null);

    // Anti-triche
    const [cheatingDetected, setCheatingDetected] = useState(false);
    const pageActiveRef = useRef(true);

    // Submission
    const [submitting, setSubmitting] = useState(false);
    const [result, setResult] = useState(null);

    // ── FETCH ACTIVE SESSIONS ──
    useEffect(() => {
        api.get('/api/evaluation-sessions/active')
            .then(r => {
                const data = r.data.sessions || r.data.data || r.data;
                setSessions(Array.isArray(data) ? data : []);
            })
            .catch(() => setSessions([]))
            .finally(() => setLoadingSessions(false));
    }, []);

    // ── ANTI-TRICHE: Detect page visibility change ──
    useEffect(() => {
        if (phase !== 'exam') return;

        const handleVisibility = () => {
            if (document.hidden) {
                pageActiveRef.current = false;
                setCheatingDetected(true);
            }
        };

        const handleBlur = () => {
            pageActiveRef.current = false;
            setCheatingDetected(true);
        };

        // Bloquer copier-coller et clic droit
        const handleContextMenu = (e) => e.preventDefault();
        const handleCopy = (e) => e.preventDefault();
        const handleKeyDown = (e) => {
            // Bloquer Ctrl+C, Ctrl+V, Ctrl+Tab, Alt+Tab detection
            if ((e.ctrlKey || e.metaKey) && ['c', 'v', 'a', 'u'].includes(e.key.toLowerCase())) {
                e.preventDefault();
            }
        };

        document.addEventListener('visibilitychange', handleVisibility);
        window.addEventListener('blur', handleBlur);
        document.addEventListener('contextmenu', handleContextMenu);
        document.addEventListener('copy', handleCopy);
        document.addEventListener('keydown', handleKeyDown);

        return () => {
            document.removeEventListener('visibilitychange', handleVisibility);
            window.removeEventListener('blur', handleBlur);
            document.removeEventListener('contextmenu', handleContextMenu);
            document.removeEventListener('copy', handleCopy);
            document.removeEventListener('keydown', handleKeyDown);
        };
    }, [phase]);

    // Si triche détectée, reset tout
    useEffect(() => {
        if (!cheatingDetected || phase !== 'exam') return;

        // Reset complet
        clearTimeout(timerRef.current);
        setAttemptId(null);
        setQuestions([]);
        setAnswers({});
        setCurrent(0);
        setSecondsLeft(null);
        setForm({ nom: '', prenom: '', matricule: '', specialite: '' });
        setPhase('cheating');
    }, [cheatingDetected, phase]);

    // ── COUNTDOWN TIMER ──
    useEffect(() => {
        if (secondsLeft === null || phase !== 'exam' || result) return;
        if (secondsLeft <= 0) {
            handleSubmit(true);
            return;
        }
        timerRef.current = setTimeout(() => setSecondsLeft(s => s - 1), 1000);
        return () => clearTimeout(timerRef.current);
    }, [secondsLeft, phase, result]);

    // ── START EXAM ──
    const handleStart = async () => {
        if (!selectedSession) return;
        if (!form.nom.trim() || !form.prenom.trim() || !form.specialite.trim()) {
            setStartError(tr('Veuillez remplir le nom, prénom et spécialité.', 'Please fill in your last name, first name and specialty.'));
            return;
        }

        setStarting(true);
        setStartError('');
        setCheatingDetected(false);
        pageActiveRef.current = true;

        try {
            const { data } = await api.post('/api/evaluation-sessions/start', {
                session_id: selectedSession.id,
                nom: form.nom.trim(),
                prenom: form.prenom.trim(),
                matricule: form.matricule.trim(),
                specialite: form.specialite.trim(),
                fingerprint: navigator.userAgent + screen.width + screen.height,
            });

            setAttemptId(data.attempt_id);
            setQuestions(data.questions);
            setSessionTitle(data.session_title);
            setSecondsLeft(data.duration_minutes * 60);
            setAnswers({});
            setCurrent(0);
            setPhase('exam');
        } catch (err) {
            setStartError(err.response?.data?.error || tr('Erreur lors du demarrage. Reessayez.', 'Error while starting. Please try again.'));
        } finally {
            setStarting(false);
        }
    };

    // ── SUBMIT ──
    const handleSubmit = useCallback(async (auto = false) => {
        if (submitting) return;
        clearTimeout(timerRef.current);
        setSubmitting(true);

        try {
            const { data } = await api.post(`/api/evaluation-sessions/${attemptId}/submit`, { answers });
            setResult(data);
            setPhase('results');
        } catch {
            // Fallback client-side
            setResult({
                score: 0, total: questions.length, percentage: 0,
                corrections: [], nom: form.nom, prenom: form.prenom, matricule: form.matricule,
                error: true,
            });
            setPhase('results');
        } finally {
            setSubmitting(false);
        }
    }, [submitting, attemptId, answers, questions, form]);

    // ═══════════════════════════════════════════════════
    // RENDER PHASES
    // ═══════════════════════════════════════════════════

    // ── CHEATING DETECTED ──
    if (phase === 'cheating') {
        return (
            <div style={{ minHeight: '100vh', background: '#FEF2F2', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
                <div style={{
                    background: 'white', borderRadius: 24, padding: '48px 40px', maxWidth: 520,
                    textAlign: 'center', boxShadow: '0 8px 40px rgba(220,38,38,0.15)',
                    border: '2px solid #FCA5A5',
                }}>
                    <div style={{
                        width: 80, height: 80, borderRadius: '50%', margin: '0 auto 24px',
                        background: 'linear-gradient(135deg, #EF4444, #DC2626)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        boxShadow: '0 8px 24px rgba(239,68,68,0.3)',
                    }}>
                        <i className="fas fa-shield-alt" style={{ fontSize: 36, color: 'white' }}></i>
                    </div>
                    <h2 style={{ fontSize: 24, fontWeight: 800, color: '#DC2626', marginBottom: 12 }}>
                        {tr('Session annulee', 'Session cancelled')}
                    </h2>
                    <p style={{ fontSize: 15, color: '#6B7280', lineHeight: 1.7, marginBottom: 8 }}>
                        {tr("Vous avez quitte la page d'examen. Pour des raisons de securite et d'integrite academique,", 'You left the exam page. For security and academic integrity reasons,')}
                        {' '}{tr('votre session a ete', 'your session has been')} <strong>{tr('reinitialised', 'reset')}</strong>.
                    </p>
                    <p style={{ fontSize: 14, color: '#9CA3AF', marginBottom: 32 }}>
                        {tr('Vous devez vous re-identifier et de nouvelles questions seront generees.', 'You must identify yourself again and new questions will be generated.')}
                    </p>
                    <button
                        onClick={() => {
                            setCheatingDetected(false);
                            setPhase('register');
                        }}
                        style={{
                            padding: '14px 32px', borderRadius: 12,
                            background: 'linear-gradient(135deg, #EF4444, #DC2626)',
                            color: 'white', border: 'none', fontWeight: 700, fontSize: 15,
                            cursor: 'pointer', boxShadow: '0 4px 16px rgba(239,68,68,0.3)',
                        }}
                    >
                        <i className="fas fa-redo" style={{ marginRight: 8 }}></i>
                        {tr("Recommencer l'inscription", 'Restart registration')}
                    </button>
                </div>
            </div>
        );
    }

    // ── SESSION SELECTION ──
    if (phase === 'select') {
        return (
            <div style={{ minHeight: '100vh', background: '#F8FAFB', paddingBottom: 60, paddingTop: 80 }}>
                {/* Header */}
                <div style={{
                    background: `linear-gradient(135deg, ${NAVY} 0%, #2d4a7a 100%)`,
                    padding: '48px 24px 40px', textAlign: 'center',
                }}>
                    <div style={{
                        width: 64, height: 64, borderRadius: 16, margin: '0 auto 16px',
                        background: 'rgba(255,255,255,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center',
                    }}>
                        <i className="fas fa-file-alt" style={{ fontSize: 28, color: 'white' }}></i>
                    </div>
                    <h1 style={{ fontSize: 28, fontWeight: 900, color: 'white', marginBottom: 8 }}>
                        {tr("Session d'Evaluation", 'Assessment session')}
                    </h1>
                    <p style={{ fontSize: 15, color: 'rgba(255,255,255,0.7)' }}>
                        {tr("Selectionnez votre session d'evaluation", 'Select your assessment session')}
                    </p>
                </div>

                <div style={{ maxWidth: 700, margin: '32px auto 0', padding: '0 24px' }}>
                    {/* Barre de recherche */}
                    {!loadingSessions && sessions.length > 0 && (
                        <div style={{ marginBottom: 20, position: 'relative' }}>
                            <i className="fas fa-search" style={{
                                position: 'absolute', left: 16, top: '50%', transform: 'translateY(-50%)',
                                color: '#9CA3AF', fontSize: 16,
                            }}></i>
                            <input
                                type="text"
                                value={search}
                                onChange={e => setSearch(e.target.value)}
                                placeholder={tr('Rechercher par specialite, matiere ou titre...', 'Search by specialty, subject or title...')}
                                style={{
                                    width: '100%', padding: '14px 16px 14px 44px', borderRadius: 14,
                                    border: '2px solid #E5E7EB', fontSize: 14, outline: 'none',
                                    background: 'white', boxSizing: 'border-box',
                                    boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
                                }}
                                onFocus={e => e.target.style.borderColor = TEAL}
                                onBlur={e => e.target.style.borderColor = '#E5E7EB'}
                            />
                        </div>
                    )}

                    {loadingSessions ? (
                        <div style={{ textAlign: 'center', padding: 60, color: '#9CA3AF' }}>
                            <i className="fas fa-spinner fa-spin" style={{ fontSize: 32, color: TEAL, marginBottom: 12 }}></i>
                            <p>{tr('Chargement des sessions...', 'Loading sessions...')}</p>
                        </div>
                    ) : sessions.length === 0 ? (
                        <div style={{
                            background: 'white', borderRadius: 20, padding: '60px 40px', textAlign: 'center',
                            border: '1px solid #f0f0f0', boxShadow: '0 4px 24px rgba(0,0,0,0.06)',
                        }}>
                            <i className="fas fa-calendar-times" style={{ fontSize: 48, color: '#D1D5DB', marginBottom: 16 }}></i>
                            <h3 style={{ fontSize: 18, fontWeight: 700, color: NAVY, marginBottom: 8 }}>
                                {tr('Aucune session ouverte', 'No open session')}
                            </h3>
                            <p style={{ fontSize: 14, color: '#9CA3AF' }}>
                                {tr("Il n'y a pas de session d'evaluation disponible pour le moment.", 'There is no assessment session available at the moment.')}
                            </p>
                        </div>
                    ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                            {sessions.filter(s => {
                                if (!search.trim()) return true;
                                const q = search.toLowerCase();
                                return (s.title || '').toLowerCase().includes(q)
                                    || (s.specialite || '').toLowerCase().includes(q)
                                    || (s.matiere || '').toLowerCase().includes(q);
                            }).map(s => (
                                <button
                                    key={s.id}
                                    onClick={() => { setSelectedSession(s); setForm(f => ({ ...f, specialite: s.specialite || '' })); setPhase('register'); }}
                                    style={{
                                        background: 'white', borderRadius: 16, padding: '24px 28px',
                                        border: '1px solid #f0f0f0', cursor: 'pointer', textAlign: 'left',
                                        boxShadow: '0 2px 16px rgba(0,0,0,0.05)',
                                        transition: 'all .2s', width: '100%',
                                    }}
                                    onMouseEnter={e => { e.currentTarget.style.borderColor = TEAL; e.currentTarget.style.boxShadow = `0 4px 24px rgba(91,188,180,0.15)`; }}
                                    onMouseLeave={e => { e.currentTarget.style.borderColor = '#f0f0f0'; e.currentTarget.style.boxShadow = '0 2px 16px rgba(0,0,0,0.05)'; }}
                                >
                                    <div style={{ display: 'flex', alignItems: 'flex-start', gap: 16 }}>
                                        <div style={{
                                            width: 48, height: 48, borderRadius: 12, flexShrink: 0,
                                            background: `linear-gradient(135deg, ${TEAL}, #3da89f)`,
                                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                                        }}>
                                            <i className="fas fa-clipboard-list" style={{ fontSize: 20, color: 'white' }}></i>
                                        </div>
                                        <div style={{ flex: 1 }}>
                                            <h3 style={{ fontSize: 17, fontWeight: 800, color: NAVY, marginBottom: 6 }}>
                                                {s.title}
                                            </h3>
                                            {s.description && (
                                                <p style={{ fontSize: 13, color: '#6B7280', marginBottom: 10, lineHeight: 1.5 }}>
                                                    {s.description}
                                                </p>
                                            )}
                                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                                                <span style={{ fontSize: 12, background: '#E8F8F5', color: TEAL, padding: '4px 10px', borderRadius: 6, fontWeight: 600 }}>
                                                    {s.specialite}
                                                </span>
                                                {s.matiere && (
                                                    <span style={{ fontSize: 12, background: '#EEF2FF', color: '#4F46E5', padding: '4px 10px', borderRadius: 6, fontWeight: 600 }}>
                                                        {s.matiere}
                                                    </span>
                                                )}
                                                {s.niveau && (
                                                    <span style={{ fontSize: 12, background: '#FEF3C7', color: '#D97706', padding: '4px 10px', borderRadius: 6, fontWeight: 600 }}>
                                                        {s.niveau}
                                                    </span>
                                                )}
                                                <span style={{ fontSize: 12, background: '#F3F4F6', color: '#6B7280', padding: '4px 10px', borderRadius: 6, fontWeight: 600 }}>
                                                    <i className="fas fa-clock" style={{ marginRight: 4 }}></i>{s.duration_minutes} {tr('min', 'min')}
                                                </span>
                                                <span style={{ fontSize: 12, background: '#F3F4F6', color: '#6B7280', padding: '4px 10px', borderRadius: 6, fontWeight: 600 }}>
                                                    <i className="fas fa-question-circle" style={{ marginRight: 4 }}></i>{s.questions_count} {tr('questions', 'questions')}
                                                </span>
                                            </div>
                                        </div>
                                        <i className="fas fa-chevron-right" style={{ color: '#D1D5DB', fontSize: 16, marginTop: 4 }}></i>
                                    </div>
                                </button>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        );
    }

    // ── REGISTRATION FORM ──
    if (phase === 'register') {
        return (
            <div style={{ minHeight: '100vh', background: '#F8FAFB', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
                <div style={{
                    background: 'white', borderRadius: 24, padding: '40px 36px', maxWidth: 500, width: '100%',
                    boxShadow: '0 8px 40px rgba(0,0,0,0.08)', border: '1px solid #f0f0f0',
                }}>
                    {/* Header */}
                    <div style={{ textAlign: 'center', marginBottom: 32 }}>
                        <div style={{
                            width: 56, height: 56, borderRadius: 14, margin: '0 auto 16px',
                            background: `linear-gradient(135deg, ${TEAL}, #3da89f)`,
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            boxShadow: '0 6px 20px rgba(91,188,180,0.3)',
                        }}>
                            <i className="fas fa-user-edit" style={{ fontSize: 24, color: 'white' }}></i>
                        </div>
                        <h2 style={{ fontSize: 22, fontWeight: 800, color: NAVY, marginBottom: 4 }}>
                            {tr('Identification', 'Identification')}
                        </h2>
                        <p style={{ fontSize: 13, color: '#9CA3AF' }}>
                            {selectedSession?.title}
                        </p>
                    </div>

                    {/* Alert anti-triche */}
                    <div style={{
                        background: '#FEF3C7', border: '1px solid #FCD34D', borderRadius: 12,
                        padding: '14px 16px', marginBottom: 24, display: 'flex', gap: 10, alignItems: 'flex-start',
                    }}>
                        <i className="fas fa-exclamation-triangle" style={{ color: '#D97706', marginTop: 2 }}></i>
                        <div style={{ fontSize: 12, color: '#92400E', lineHeight: 1.6 }}>
                            <strong>{tr('Attention :', 'Warning:')}</strong> {tr("Si vous quittez cette page pendant l'examen (changement d'onglet, ouverture d'une autre application...), votre session sera", 'If you leave this page during the exam (switching tabs, opening another application...), your session will be')}
                            <strong> {tr('annulee', 'cancelled')}</strong> {tr('et vous devrez recommencer avec de nouvelles questions.', 'and you will have to start again with new questions.')}
                        </div>
                    </div>

                    {startError && (
                        <div style={{
                            background: '#FEE2E2', border: '1px solid #FCA5A5', borderRadius: 10,
                            padding: '12px 16px', marginBottom: 20, fontSize: 13, color: '#991B1B',
                        }}>
                            <i className="fas fa-times-circle" style={{ marginRight: 8 }}></i>{startError}
                        </div>
                    )}

                    {/* Form fields */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                        <div>
                            <label style={{ fontSize: 13, fontWeight: 700, color: NAVY, marginBottom: 6, display: 'block' }}>
                                {tr('Nom *', 'Last name *')}
                            </label>
                            <input
                                type="text"
                                value={form.nom}
                                onChange={e => setForm(f => ({ ...f, nom: e.target.value }))}
                                placeholder={tr('Votre nom de famille', 'Your last name')}
                                style={{
                                    width: '100%', padding: '12px 16px', borderRadius: 10,
                                    border: '2px solid #E5E7EB', fontSize: 14, outline: 'none',
                                    transition: 'border-color .2s', boxSizing: 'border-box',
                                }}
                                onFocus={e => e.target.style.borderColor = TEAL}
                                onBlur={e => e.target.style.borderColor = '#E5E7EB'}
                            />
                        </div>

                        <div>
                            <label style={{ fontSize: 13, fontWeight: 700, color: NAVY, marginBottom: 6, display: 'block' }}>
                                {tr('Prenom *', 'First name *')}
                            </label>
                            <input
                                type="text"
                                value={form.prenom}
                                onChange={e => setForm(f => ({ ...f, prenom: e.target.value }))}
                                placeholder={tr('Votre prenom', 'Your first name')}
                                style={{
                                    width: '100%', padding: '12px 16px', borderRadius: 10,
                                    border: '2px solid #E5E7EB', fontSize: 14, outline: 'none',
                                    transition: 'border-color .2s', boxSizing: 'border-box',
                                }}
                                onFocus={e => e.target.style.borderColor = TEAL}
                                onBlur={e => e.target.style.borderColor = '#E5E7EB'}
                            />
                        </div>

                        <div>
                            <label style={{ fontSize: 13, fontWeight: 700, color: NAVY, marginBottom: 6, display: 'block' }}>
                                {tr('Matricule (optionnel)', 'Student ID (optional)')}
                            </label>
                            <input
                                type="text"
                                value={form.matricule}
                                onChange={e => setForm(f => ({ ...f, matricule: e.target.value }))}
                                placeholder={tr('Ex: 20INSAM001', 'E.g. 20INSAM001')}
                                style={{
                                    width: '100%', padding: '12px 16px', borderRadius: 10,
                                    border: '2px solid #E5E7EB', fontSize: 14, outline: 'none',
                                    transition: 'border-color .2s', boxSizing: 'border-box',
                                }}
                                onFocus={e => e.target.style.borderColor = TEAL}
                                onBlur={e => e.target.style.borderColor = '#E5E7EB'}
                            />
                        </div>

                        <div>
                            <label style={{ fontSize: 13, fontWeight: 700, color: NAVY, marginBottom: 6, display: 'block' }}>
                                {tr('Specialite', 'Specialty')}
                            </label>
                            <input
                                type="text"
                                value={form.specialite}
                                readOnly
                                style={{
                                    width: '100%', padding: '12px 16px', borderRadius: 10,
                                    border: '2px solid #E5E7EB', fontSize: 14, outline: 'none',
                                    background: '#F3F4F6', boxSizing: 'border-box', color: '#374151',
                                }}
                            />
                        </div>
                    </div>

                    {/* Actions */}
                    <div style={{ display: 'flex', gap: 12, marginTop: 28 }}>
                        <button
                            onClick={() => { setSelectedSession(null); setPhase('select'); }}
                            style={{
                                flex: 1, padding: '14px 0', borderRadius: 12,
                                border: `2px solid #E5E7EB`, background: 'white',
                                color: '#6B7280', fontWeight: 700, fontSize: 14, cursor: 'pointer',
                            }}
                        >
                            <i className="fas fa-arrow-left" style={{ marginRight: 8 }}></i>{tr('Retour', 'Back')}
                        </button>
                        <button
                            onClick={handleStart}
                            disabled={starting}
                            style={{
                                flex: 2, padding: '14px 0', borderRadius: 12,
                                background: starting ? '#9CA3AF' : `linear-gradient(135deg, ${TEAL}, #3da89f)`,
                                color: 'white', border: 'none', fontWeight: 700, fontSize: 14,
                                cursor: starting ? 'not-allowed' : 'pointer',
                                boxShadow: starting ? 'none' : '0 4px 16px rgba(91,188,180,0.35)',
                            }}
                        >
                            {starting ? (
                                <><i className="fas fa-spinner fa-spin" style={{ marginRight: 8 }}></i>{tr('Preparation...', 'Preparing...')}</>
                            ) : (
                                <><i className="fas fa-play" style={{ marginRight: 8 }}></i>{tr("Commencer l'examen", 'Start the exam')}</>
                            )}
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    // ── RESULTS ──
    if (phase === 'results' && result) {
        const note = result.note_sur_20 ?? (result.total > 0 ? Math.round((result.score / result.total) * 20 * 100) / 100 : 0);
        const passed = note >= 10;
        const corrections = result.corrections || [];

        return (
            <div style={{ background: '#F8FAFB', minHeight: '100vh', paddingBottom: 60 }}>
                {/* Header */}
                <div style={{
                    background: passed ? `linear-gradient(135deg, ${TEAL}, #3da89f)` : 'linear-gradient(135deg, #EF4444, #DC2626)',
                    padding: '32px 24px', textAlign: 'center',
                }}>
                    <h1 style={{ fontSize: 24, fontWeight: 900, color: 'white', marginBottom: 4 }}>
                        {tr("Resultats de l'evaluation", 'Assessment results')}
                    </h1>
                    <p style={{ fontSize: 14, color: 'rgba(255,255,255,0.8)' }}>
                        {result.prenom} {result.nom} - {result.matricule}
                    </p>
                </div>

                <div style={{ maxWidth: 680, margin: '32px auto 0', padding: '0 24px' }}>
                    {/* Score card */}
                    <div style={{
                        background: 'white', borderRadius: 20, padding: '48px 36px', textAlign: 'center',
                        border: '1px solid #f0f0f0', boxShadow: '0 4px 24px rgba(0,0,0,0.06)', marginBottom: 24,
                    }}>
                        {/* Score ring */}
                        <div style={{
                            width: 150, height: 150, borderRadius: '50%',
                            background: `conic-gradient(${passed ? TEAL : '#EF4444'} ${(note / 20) * 360}deg, #F3F4F6 0deg)`,
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            margin: '0 auto 28px',
                        }}>
                            <div style={{
                                width: 120, height: 120, borderRadius: '50%', background: 'white',
                                display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                            }}>
                                <span style={{ fontSize: 36, fontWeight: 900, color: passed ? TEAL : '#EF4444', lineHeight: 1 }}>
                                    {note}
                                </span>
                                <span style={{ fontSize: 14, color: '#9CA3AF', marginTop: 2, fontWeight: 600 }}>
                                    / 20
                                </span>
                                <span style={{ fontSize: 11, color: '#D1D5DB', marginTop: 2 }}>
                                    ({result.score}/{result.total} {tr('question', 'question')}{result.total > 1 ? 's' : ''})
                                </span>
                            </div>
                        </div>

                        <h2 style={{ fontSize: 24, fontWeight: 800, color: NAVY, marginBottom: 8 }}>
                            {passed ? tr('Felicitations !', 'Congratulations!') : tr('Courage, continuez !', 'Keep going, you can do it!')}
                        </h2>
                        <p style={{ fontSize: 15, color: '#6B7280', lineHeight: 1.6, marginBottom: 16 }}>
                            {passed
                                ? tr(`Vous avez reussi l'evaluation avec ${note}/20.`, `You passed the assessment with ${note}/20.`)
                                : tr(`Vous avez obtenu ${note}/20. La moyenne est de 10/20.`, `You scored ${note}/20. The pass mark is 10/20.`)}
                        </p>

                        <div style={{
                            display: 'inline-block', padding: '8px 20px', borderRadius: 10,
                            background: passed ? '#D1FAE5' : '#FEE2E2',
                            color: passed ? '#065F46' : '#991B1B',
                            fontWeight: 800, fontSize: 14,
                        }}>
                            {passed ? tr('ADMIS', 'PASSED') : tr('AJOURNE', 'FAILED')}
                        </div>
                    </div>

                    {/* Corrections */}
                    {corrections.length > 0 && (
                        <div style={{
                            background: 'white', borderRadius: 20, padding: '32px 28px',
                            border: '1px solid #f0f0f0', boxShadow: '0 4px 24px rgba(0,0,0,0.06)',
                        }}>
                            <h3 style={{ fontSize: 18, fontWeight: 800, color: NAVY, marginBottom: 20, display: 'flex', alignItems: 'center', gap: 10 }}>
                                <i className="fas fa-check-double" style={{ color: TEAL }}></i>
                                {tr('Corrections detaillees', 'Detailed corrections')}
                            </h3>

                            {corrections.map((c, i) => {
                                const opts = c.options || [];
                                return (
                                    <div key={i} style={{
                                        padding: '16px 0',
                                        borderBottom: i < corrections.length - 1 ? '1px solid #F3F4F6' : 'none',
                                    }}>
                                        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10, marginBottom: 10 }}>
                                            <div style={{
                                                width: 28, height: 28, borderRadius: 8, flexShrink: 0,
                                                background: c.is_correct ? '#D1FAE5' : '#FEE2E2',
                                                display: 'flex', alignItems: 'center', justifyContent: 'center',
                                                fontSize: 12, color: c.is_correct ? '#059669' : '#DC2626',
                                            }}>
                                                <i className={c.is_correct ? 'fas fa-check' : 'fas fa-times'}></i>
                                            </div>
                                            <p style={{ fontSize: 14, fontWeight: 700, color: NAVY, margin: 0, lineHeight: 1.4 }}>
                                                {i + 1}. {c.question}
                                            </p>
                                        </div>
                                        <div style={{ marginLeft: 38, display: 'flex', flexDirection: 'column', gap: 6 }}>
                                            {opts.map((opt, oi) => {
                                                const isChosen = c.submitted === oi;
                                                const isCorrectOpt = c.correct_answer === oi;
                                                let bg = '#F9FAFB', border = '#E5E7EB', color = '#374151';
                                                if (isCorrectOpt) { bg = '#D1FAE5'; border = '#059669'; color = '#065F46'; }
                                                else if (isChosen && !isCorrectOpt) { bg = '#FEE2E2'; border = '#DC2626'; color = '#991B1B'; }
                                                return (
                                                    <div key={oi} style={{
                                                        padding: '8px 12px', borderRadius: 8,
                                                        border: `1.5px solid ${border}`, background: bg,
                                                        fontSize: 13, color, fontWeight: (isChosen || isCorrectOpt) ? 600 : 400,
                                                        display: 'flex', alignItems: 'center', gap: 8,
                                                    }}>
                                                        {isCorrectOpt && <i className="fas fa-check-circle" style={{ color: '#059669', fontSize: 12 }}></i>}
                                                        {isChosen && !isCorrectOpt && <i className="fas fa-times-circle" style={{ color: '#DC2626', fontSize: 12 }}></i>}
                                                        {!isChosen && !isCorrectOpt && <span style={{ width: 12 }}></span>}
                                                        {opt}
                                                    </div>
                                                );
                                            })}
                                        </div>
                                        {c.explanation && (
                                            <div style={{
                                                marginLeft: 38, marginTop: 8, padding: '10px 14px',
                                                background: '#F0F9FF', borderRadius: 8, borderLeft: `3px solid ${TEAL}`,
                                            }}>
                                                <p style={{ fontSize: 12, color: '#0369A1', margin: 0, fontWeight: 600 }}>
                                                    <i className="fas fa-lightbulb" style={{ marginRight: 6, color: '#F59E0B' }}></i>
                                                    {c.explanation}
                                                </p>
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    )}

                    {/* Return button */}
                    <div style={{ textAlign: 'center', marginTop: 32 }}>
                        <button
                            onClick={() => {
                                setResult(null);
                                setForm({ nom: '', prenom: '', matricule: '', specialite: '' });
                                setPhase('select');
                            }}
                            style={{
                                padding: '14px 32px', borderRadius: 12,
                                background: `linear-gradient(135deg, ${TEAL}, #3da89f)`,
                                color: 'white', border: 'none', fontWeight: 700, fontSize: 15,
                                cursor: 'pointer', boxShadow: '0 4px 16px rgba(91,188,180,0.3)',
                            }}
                        >
                            <i className="fas fa-arrow-left" style={{ marginRight: 8 }}></i>
                            {tr('Retour aux sessions', 'Back to sessions')}
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    // ── EXAM PLAYER ──
    if (phase !== 'exam' || !questions.length) return null;

    const total = questions.length;
    const q = questions[current];
    const progress = ((current + 1) / total) * 100;
    const answeredCount = Object.keys(answers).length;
    const isLast = current === total - 1;
    const timerWarning = secondsLeft !== null && secondsLeft <= 120;

    return (
        <div style={{ background: '#F8FAFB', minHeight: '100vh', paddingBottom: 60, userSelect: 'none' }}>
            {/* ── TOP BAR ── */}
            <div style={{
                background: 'white', borderBottom: '1px solid #f0f0f0',
                position: 'sticky', top: 0, zIndex: 100,
                boxShadow: '0 1px 8px rgba(0,0,0,0.05)',
            }}>
                <div style={{ maxWidth: 780, margin: '0 auto', padding: '0 24px', display: 'flex', alignItems: 'center', gap: 16, height: 64 }}>
                    <div style={{
                        width: 36, height: 36, borderRadius: 10,
                        background: `linear-gradient(135deg, ${TEAL}, #3da89f)`,
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                    }}>
                        <i className="fas fa-file-alt" style={{ fontSize: 14, color: 'white' }}></i>
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontSize: 13, fontWeight: 800, color: NAVY, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {sessionTitle}
                        </div>
                        <div style={{ fontSize: 11, color: '#9CA3AF', marginTop: 1 }}>
                            {tr('Question', 'Question')} {current + 1} {tr('sur', 'of')} {total} &bull; {answeredCount} {tr(`repondue${answeredCount !== 1 ? 's' : ''}`, 'answered')}
                        </div>
                    </div>

                    {/* Anti-triche badge */}
                    <div style={{
                        display: 'flex', alignItems: 'center', gap: 4,
                        background: '#FEE2E2', color: '#DC2626',
                        padding: '4px 10px', borderRadius: 8, fontSize: 10, fontWeight: 700,
                    }}>
                        <i className="fas fa-shield-alt"></i>
                        {tr('Surveille', 'Monitored')}
                    </div>

                    {/* Timer */}
                    {secondsLeft !== null && (
                        <div style={{
                            display: 'flex', alignItems: 'center', gap: 8,
                            background: timerWarning ? '#FEE2E2' : '#E8F8F5',
                            color: timerWarning ? '#DC2626' : TEAL,
                            padding: '8px 14px', borderRadius: 10,
                            fontWeight: 800, fontSize: 15,
                            animation: timerWarning ? 'pulse 1s infinite' : 'none',
                        }}>
                            <i className="fas fa-clock"></i>
                            {pad(Math.floor(secondsLeft / 3600))}:{pad(Math.floor((secondsLeft % 3600) / 60))}:{pad(secondsLeft % 60)}
                        </div>
                    )}
                </div>

                {/* Progress bar */}
                <div style={{ height: 3, background: '#F3F4F6' }}>
                    <div style={{
                        height: '100%', width: `${progress}%`,
                        background: `linear-gradient(90deg, ${TEAL}, #3da89f)`,
                        transition: 'width .3s ease', borderRadius: '0 2px 2px 0',
                    }}></div>
                </div>
            </div>

            {/* ── QUESTION AREA ── */}
            <div style={{ maxWidth: 720, margin: '40px auto 0', padding: '0 24px' }}>
                {/* Question dots */}
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 28 }}>
                    {questions.map((_, i) => (
                        <button
                            key={i}
                            onClick={() => setCurrent(i)}
                            style={{
                                width: 32, height: 32, borderRadius: 8,
                                border: `2px solid ${i === current ? TEAL : answers[i] !== undefined ? TEAL : '#E5E7EB'}`,
                                background: i === current ? TEAL : answers[i] !== undefined ? '#E8F8F5' : 'white',
                                color: i === current ? 'white' : answers[i] !== undefined ? TEAL : '#9CA3AF',
                                fontSize: 12, fontWeight: 700, cursor: 'pointer', transition: 'all .15s',
                            }}
                        >
                            {i + 1}
                        </button>
                    ))}
                </div>

                {/* Question card */}
                <div style={{
                    background: 'white', borderRadius: 20, border: '1px solid #f0f0f0',
                    boxShadow: '0 4px 20px rgba(0,0,0,0.06)', padding: '36px 36px 28px', marginBottom: 20,
                }}>
                    <div style={{ display: 'flex', alignItems: 'flex-start', gap: 16, marginBottom: 28 }}>
                        <div style={{
                            minWidth: 40, height: 40, borderRadius: 12,
                            background: `linear-gradient(135deg, ${TEAL}, #3da89f)`,
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            color: 'white', fontWeight: 800, fontSize: 14,
                        }}>
                            {current + 1}
                        </div>
                        <h2 style={{ fontSize: 18, fontWeight: 700, color: NAVY, lineHeight: 1.5, margin: 0, flex: 1 }}>
                            {q?.question || ''}
                        </h2>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                        {(q?.options || []).map((opt, idx) => {
                            const selected = answers[current] === idx;
                            return (
                                <button
                                    key={idx}
                                    onClick={() => setAnswers(prev => ({ ...prev, [current]: idx }))}
                                    style={{
                                        display: 'flex', alignItems: 'center', gap: 14,
                                        padding: '14px 18px', borderRadius: 12,
                                        border: `2px solid ${selected ? TEAL : '#E5E7EB'}`,
                                        background: selected ? '#E8F8F5' : 'white',
                                        cursor: 'pointer', textAlign: 'left', transition: 'all .15s',
                                        width: '100%',
                                        boxShadow: selected ? '0 0 0 3px rgba(91,188,180,0.15)' : 'none',
                                    }}
                                    onMouseEnter={e => { if (!selected) e.currentTarget.style.borderColor = '#C7E8E5'; }}
                                    onMouseLeave={e => { if (!selected) e.currentTarget.style.borderColor = '#E5E7EB'; }}
                                >
                                    <div style={{
                                        width: 22, height: 22, borderRadius: '50%',
                                        border: `2.5px solid ${selected ? TEAL : '#D1D5DB'}`,
                                        background: selected ? TEAL : 'white',
                                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                                        flexShrink: 0, transition: 'all .15s',
                                    }}>
                                        {selected && <div style={{ width: 8, height: 8, borderRadius: '50%', background: 'white' }}></div>}
                                    </div>
                                    <span style={{
                                        minWidth: 24, height: 24, borderRadius: 6,
                                        background: selected ? TEAL : '#F3F4F6',
                                        color: selected ? 'white' : '#6B7280',
                                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                                        fontSize: 11, fontWeight: 800, flexShrink: 0,
                                    }}>
                                        {String.fromCharCode(65 + idx)}
                                    </span>
                                    <span style={{ fontSize: 14, fontWeight: selected ? 600 : 400, color: selected ? NAVY : '#374151', lineHeight: 1.4 }}>
                                        {opt}
                                    </span>
                                </button>
                            );
                        })}
                    </div>
                </div>

                {/* Navigation */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
                    <button
                        onClick={() => setCurrent(c => Math.max(0, c - 1))}
                        disabled={current === 0}
                        style={{
                            display: 'flex', alignItems: 'center', gap: 8,
                            padding: '12px 22px', borderRadius: 10,
                            border: '2px solid #E5E7EB', background: 'white',
                            color: current === 0 ? '#D1D5DB' : NAVY,
                            fontWeight: 700, fontSize: 14, cursor: current === 0 ? 'not-allowed' : 'pointer',
                        }}
                    >
                        <i className="fas fa-arrow-left"></i>{tr('Precedent', 'Previous')}
                    </button>

                    <span style={{ fontSize: 12, color: '#9CA3AF' }}>
                        {total - answeredCount > 0
                            ? tr(`${total - answeredCount} sans reponse`, `${total - answeredCount} unanswered`)
                            : <span style={{ color: TEAL, fontWeight: 600 }}><i className="fas fa-check-circle" style={{ marginRight: 4 }}></i>{tr('Tout repondu', 'All answered')}</span>
                        }
                    </span>

                    {isLast ? (
                        <button
                            onClick={() => handleSubmit(false)}
                            disabled={submitting}
                            style={{
                                display: 'flex', alignItems: 'center', gap: 8,
                                padding: '12px 24px', borderRadius: 10,
                                background: submitting ? '#9CA3AF' : `linear-gradient(135deg, ${TEAL}, #3da89f)`,
                                color: 'white', border: 'none',
                                fontWeight: 700, fontSize: 14, cursor: submitting ? 'not-allowed' : 'pointer',
                                boxShadow: submitting ? 'none' : '0 4px 16px rgba(91,188,180,0.35)',
                            }}
                        >
                            {submitting ? <i className="fas fa-spinner fa-spin"></i> : <i className="fas fa-paper-plane"></i>}
                            {submitting ? tr('Envoi...', 'Sending...') : tr('Soumettre', 'Submit')}
                        </button>
                    ) : (
                        <button
                            onClick={() => setCurrent(c => Math.min(total - 1, c + 1))}
                            style={{
                                display: 'flex', alignItems: 'center', gap: 8,
                                padding: '12px 22px', borderRadius: 10,
                                background: TEAL, color: 'white', border: 'none',
                                fontWeight: 700, fontSize: 14, cursor: 'pointer',
                                boxShadow: '0 4px 16px rgba(91,188,180,0.3)',
                            }}
                        >
                            {tr('Suivant', 'Next')}<i className="fas fa-arrow-right"></i>
                        </button>
                    )}
                </div>
            </div>

            <style>{`
                @keyframes pulse {
                    0%, 100% { opacity: 1; }
                    50% { opacity: 0.75; }
                }
            `}</style>
        </div>
    );
}
