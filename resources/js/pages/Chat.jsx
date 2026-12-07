import { useState, useEffect, useRef, useCallback } from 'react';
import { useLang } from '../context/LangContext';
import { useAuth } from '../context/AuthContext';
import api from '../api';
import { tr, isEn } from '../i18n';
import toast from 'react-hot-toast';
import { C, GRADIENT, PageShell, PageTop, Card } from '../components/v2/ui';
import Markdown from '../components/v2/Markdown';

// Assistant IA (maquettes du 26/11/2026) : robot dans une bulle menthe, suggestions,
// conversation (bulles menthe / cartes blanches) et barre de saisie arrondie.

// Couleurs des outils (résumé / UE + quiz) alignées sur la charte verte.
const TEAL = C.green700;
const NAVY = C.text;
const ROBOT = '/images/insam-ai-companion.png';
const LONG = 600; // au-delà, la réponse est repliée avec "Voir plus"

const emptySuggestions = () => [tr('Résume ce cours', 'Summarise this course'), tr('Explique ce concept', 'Explain this concept'), tr('Génère un quiz sur ce sujet', 'Generate a quiz on this topic')];
const followUps = () => [tr('Donne-moi un résumé', 'Give me a summary'), tr('Génère un quiz sur ce sujet', 'Generate a quiz on this topic'), tr('Explique plus simplement', 'Explain more simply')];

const chatCSS = `
@keyframes typing-bounce { 0%, 60%, 100% { transform: translateY(0); opacity: .4; } 30% { transform: translateY(-5px); opacity: 1; } }
@keyframes fadeSlideIn { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }
.ch { display: flex; flex-direction: column; min-height: calc(100vh - 90px); max-width: 860px; margin: 0 auto; }
.ch-more-btn { width: 40px; height: 40px; border-radius: 50%; border: 0; background: #fff; box-shadow: 0 4px 12px rgba(20,60,50,.10); cursor: pointer; color: ${C.text}; font-size: 16px; }
.ch-menu { position: absolute; right: 0; top: 48px; z-index: 40; width: 270px; background: #fff; border-radius: 18px; padding: 10px; box-shadow: 0 18px 40px rgba(20,60,50,.16); text-align: left; }
.ch-menu label { display: block; font-size: 11px; font-weight: 700; color: ${C.muted}; text-transform: uppercase; letter-spacing: .5px; margin: 4px 6px 6px; }
.ch-menu select { width: 100%; height: 40px; border-radius: 12px; border: 1px solid ${C.line}; padding: 0 10px; font: inherit; font-size: 13px; color: ${C.text}; background: ${C.mint50}; margin-bottom: 8px; outline: none; }
.ch-menu button { width: 100%; display: flex; align-items: center; gap: 12px; padding: 10px; border: 0; background: none; border-radius: 10px; font: inherit; font-size: 14px; font-weight: 600; color: ${C.text}; cursor: pointer; text-align: left; }
.ch-menu button:hover, .ch-menu button.on { background: ${C.mint}; }
.ch-menu button i { width: 20px; color: ${C.green700}; }
.ch-body { flex: 1; padding: 4px 0 12px; }
.ch-hero { text-align: center; padding: 10px 6px 0; }
.ch-blob { position: relative; width: 240px; height: 210px; margin: 0 auto 10px; display: flex; align-items: center; justify-content: center; }
.ch-blob::before { content: ''; position: absolute; inset: 0; border-radius: 46% 54% 52% 48% / 55% 48% 52% 45%; background: radial-gradient(circle at 40% 40%, #D3F0E3 0%, ${C.mint} 60%, #F1FAF6 100%); }
.ch-blob img { position: relative; width: 168px; height: 188px; object-fit: contain; }
.ch-blob .sp { position: absolute; color: ${C.green500}; font-size: 14px; }
.ch-hero h2 { margin: 0; font-size: 24px; line-height: 1.25; font-weight: 800; color: ${C.text}; }
.ch-hero p { margin: 10px auto 22px; max-width: 320px; font-size: 14px; line-height: 1.55; color: ${C.muted}; }
.ch-pills { display: flex; flex-wrap: wrap; justify-content: center; gap: 10px; max-width: 420px; margin: 0 auto; }
.ch-pill { height: 40px; padding: 0 16px; border-radius: 999px; border: 1px solid ${C.line}; background: #fff; font: inherit; font-size: 13px; font-weight: 600; color: ${C.text};
    cursor: pointer; box-shadow: 0 4px 12px rgba(20,60,50,.06); transition: all .15s; white-space: nowrap; }
.ch-pill:hover { border-color: ${C.green500}; color: ${C.green700}; background: ${C.mint50}; }
.ch-pill:disabled { opacity: .5; cursor: not-allowed; }
.ch-intro { display: flex; align-items: center; gap: 14px; padding: 16px; border-radius: 22px; margin-bottom: 18px;
    background: linear-gradient(120deg, ${C.mint} 0%, #F3FBF7 100%); border: 1px solid ${C.mintBorder}; }
.ch-intro p { margin: 0; font-size: 14px; line-height: 1.5; color: ${C.body}; }
.ch-ava { display: inline-block; border-radius: 50%; flex-shrink: 0; background: ${C.mint}; border: 2px solid #fff; box-shadow: 0 4px 12px rgba(12,107,79,.15); overflow: hidden; }
.ch-ava img { width: 100%; height: 100%; object-fit: cover; object-position: 50% 22%; transform: scale(1.35); transform-origin: 50% 30%; mix-blend-mode: multiply; display: block; }
.ch-row { display: flex; gap: 10px; margin-bottom: 16px; animation: fadeSlideIn .25s ease; }
.ch-row.me { justify-content: flex-end; }
.ch-user { max-width: 78%; background: ${C.mint}; color: ${C.text}; border-radius: 20px 20px 6px 20px; padding: 12px 16px; font-size: 14px; line-height: 1.6;
    white-space: pre-wrap; word-break: break-word; border: 1px solid ${C.mintBorder}; }
.ch-bot { flex: 1; min-width: 0; max-width: 86%; background: #fff; border-radius: 20px 20px 20px 6px; padding: 14px 16px 10px; border: 1px solid ${C.line}; box-shadow: 0 8px 22px rgba(20,60,50,.07); }
.ch-text { font-size: 14px; line-height: 1.65; color: ${C.body}; white-space: pre-wrap; word-break: break-word; }
.ch-text.clamp { max-height: 210px; overflow: hidden; -webkit-mask-image: linear-gradient(#000 65%, transparent); mask-image: linear-gradient(#000 65%, transparent); }
.ch-seemore { display: flex; align-items: center; gap: 6px; margin: 6px auto 0; border: 0; background: none; color: ${C.green700}; font: inherit; font-size: 13px; font-weight: 700; cursor: pointer; padding: 4px 8px; }
.ch-actions { display: flex; align-items: center; gap: 4px; border-top: 1px solid ${C.line}; margin-top: 10px; padding-top: 8px; }
.ch-actions button { width: 34px; height: 34px; border-radius: 10px; border: 0; background: none; color: ${C.muted}; cursor: pointer; font-size: 15px; }
.ch-actions button:hover { background: ${C.mint}; color: ${C.green700}; }
.ch-actions time { margin-left: auto; font-size: 11px; color: #9AA7A3; }
.ch-time { font-size: 11px; color: #9AA7A3; margin-top: 4px; text-align: right; }
.ch-file { margin-top: 8px; padding: 6px 10px; background: rgba(255,255,255,.7); border-radius: 10px; font-size: 12px; display: flex; align-items: center; gap: 6px; color: ${C.green700}; }
.ch-follow { display: flex; flex-wrap: wrap; gap: 8px; margin: 2px 0 6px 46px; }
.ch-follow .ch-pill { height: 36px; font-size: 12.5px; }
.ch-dock { position: sticky; bottom: 14px; z-index: 30; padding-top: 6px; }
.ch-ue { display: inline-flex; align-items: center; gap: 8px; margin: 0 0 8px 8px; padding: 5px 6px 5px 12px; border-radius: 999px; background: ${C.mint}; color: ${C.green700}; font-size: 12px; font-weight: 700; }
.ch-ue button { border: 0; background: #fff; width: 22px; height: 22px; border-radius: 50%; cursor: pointer; color: ${C.green700}; font-size: 11px; }
.ch-input { background: #fff; border-radius: 28px; padding: 7px 7px 7px 10px; border: 1px solid ${C.line}; box-shadow: 0 10px 28px rgba(20,60,50,.12); }
.ch-input-row { display: flex; align-items: flex-end; gap: 6px; }
.ch-clip { width: 40px; height: 40px; border: 0; background: none; cursor: pointer; font-size: 18px; border-radius: 50%; flex-shrink: 0; transform: rotate(-45deg); }
.ch-clip:hover { background: ${C.mint50}; }
.ch-input textarea { flex: 1; border: 0; outline: none; resize: none; font: inherit; font-size: 14px; line-height: 1.5; color: ${C.text}; background: transparent; max-height: 140px; overflow-y: auto; padding: 10px 0; }
.ch-input textarea::placeholder { color: #9AA7A3; }
.ch-send { width: 46px; height: 46px; border-radius: 50%; border: 0; flex-shrink: 0; display: flex; align-items: center; justify-content: center; font-size: 17px; transition: all .15s; }
.ch-hint { margin-top: 8px; font-size: 11px; color: #9AA7A3; text-align: center; }
.ch-filebar { display: flex; align-items: center; gap: 8px; background: ${C.mint50}; border-radius: 14px; padding: 7px 12px; margin: 2px 4px 8px; border: 1px solid ${C.mintBorder}; }
.ch-panel { padding: 18px; margin-bottom: 18px; }
@media (max-width: 760px) {
    .ch { min-height: calc(100vh - 190px); }
    .ch-dock { bottom: 96px; }
    .ch-hint { display: none; }
    .ch-follow { margin-left: 0; }
    .ch-user { max-width: 85%; }
    .ch-bot { max-width: none; }
}
`;

function BotAvatar({ size = 36 }) {
    return (
        <span className="ch-ava" style={{ width: size, height: size }}>
            <img src={ROBOT} alt="" />
        </span>
    );
}

function TypingIndicator() {
    return (
        <div className="ch-row">
            <BotAvatar />
            <div style={{
                background: '#fff', borderRadius: '20px 20px 20px 6px', border: `1px solid ${C.line}`,
                padding: '14px 18px', display: 'flex', gap: 5, alignItems: 'center',
            }}>
                {[0, 1, 2].map(i => (
                    <span key={i} style={{
                        width: 7, height: 7, borderRadius: '50%', background: C.green500, display: 'inline-block',
                        animation: `typing-bounce 1.2s ease-in-out ${i * 0.2}s infinite`,
                    }} />
                ))}
            </div>
        </div>
    );
}

const fmtTime = (d) => (d ? new Date(d).toLocaleTimeString(isEn() ? 'en-GB' : 'fr-FR', { hour: '2-digit', minute: '2-digit' }) : tr('maintenant', 'now'));

function MessageBubble({ msg, onSpeak, speaking }) {
    const isUser = msg.role === 'user';
    const [expanded, setExpanded] = useState(false);
    const long = !isUser && (msg.content || '').length > LONG;

    if (isUser) {
        return (
            <div className="ch-row me">
                <div style={{ maxWidth: '78%', display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
                    <div className="ch-user" style={{ maxWidth: '100%' }}>
                        {msg.content}
                        {msg.file_name && (
                            <div className="ch-file"><i className="fas fa-paperclip" /><span>{msg.file_name}</span></div>
                        )}
                    </div>
                    <div className="ch-time">{fmtTime(msg.created_at)}</div>
                </div>
            </div>
        );
    }

    const copy = async () => {
        try {
            await navigator.clipboard.writeText(msg.content || '');
            toast.success(tr('Réponse copiée', 'Answer copied'));
        } catch { toast.error(tr('Copie impossible', 'Could not copy')); }
    };
    const share = async () => {
        if (navigator.share) {
            try { await navigator.share({ title: 'Assistant INSAM-IA', text: msg.content || '' }); } catch { /* partage annulé */ }
        } else {
            copy();
        }
    };

    return (
        <div className="ch-row">
            <BotAvatar />
            <div className="ch-bot">
                <div className={`ch-text ${long && !expanded ? 'clamp' : ''}`} style={{ whiteSpace: 'normal' }}>
                    <Markdown text={msg.content} />
                    {msg.file_name && (
                        <div className="ch-file"><i className="fas fa-paperclip" /><span>{msg.file_name}</span></div>
                    )}
                </div>
                {long && (
                    <button className="ch-seemore" onClick={() => setExpanded(e => !e)}>
                        {expanded ? tr('Voir moins', 'See less') : tr('Voir plus', 'See more')} <i className={`fas fa-chevron-${expanded ? 'up' : 'down'}`} style={{ fontSize: 11 }} />
                    </button>
                )}
                <div className="ch-actions">
                    <button onClick={copy} title={tr('Copier', 'Copy')} aria-label={tr('Copier', 'Copy')}><i className="far fa-copy" /></button>
                    <button onClick={share} title={tr('Partager', 'Share')} aria-label={tr('Partager', 'Share')}><i className="fas fa-share-nodes" /></button>
                    <button onClick={() => onSpeak(msg.content)} title={speaking ? tr('Arrêter la lecture', 'Stop reading') : tr('Écouter', 'Listen')} aria-label={tr('Écouter', 'Listen')}>
                        <i className={`fas fa-${speaking ? 'stop' : 'volume-high'}`} />
                    </button>
                    <time>{fmtTime(msg.created_at)}</time>
                </div>
            </div>
        </div>
    );
}

export default function Chat() {
    const { t } = useLang();
    const { user } = useAuth();
    const [messages, setMessages] = useState([]);
    const [input, setInput] = useState('');
    const [file, setFile] = useState(null);
    const [loading, setLoading] = useState(false);
    const [historyLoading, setHistoryLoading] = useState(true);
    const bottomRef = useRef(null);
    const fileInputRef = useRef(null);
    const textareaRef = useRef(null);
    const menuRef = useRef(null);
    const [menuOpen, setMenuOpen] = useState(false);

    // UE selector
    const [ues, setUes] = useState([]);
    const [selectedUe, setSelectedUe] = useState('');

    // AI Tools state
    const [toolPanel, setToolPanel] = useState(null); // 'summary', 'ue', null
    const [formations, setFormations] = useState([]);
    const [selectedFormation, setSelectedFormation] = useState(null);
    const [summaryResult, setSummaryResult] = useState(null);
    const [summaryLoading, setSummaryLoading] = useState(false);
    const [quizQuestions, setQuizQuestions] = useState(null);
    const [quizAnswers, setQuizAnswers] = useState({});
    const [quizSubmitted, setQuizSubmitted] = useState(false);
    const [quizLoading, setQuizLoading] = useState(false);
    const [quizCourseTitle, setQuizCourseTitle] = useState('');
    const [completedCourses, setCompletedCourses] = useState(new Set());
    const [speaking, setSpeaking] = useState(false);

    // Ferme le menu "⋯" au clic extérieur
    useEffect(() => {
        if (!menuOpen) return;
        const close = (e) => { if (menuRef.current && !menuRef.current.contains(e.target)) setMenuOpen(false); };
        document.addEventListener('mousedown', close);
        return () => document.removeEventListener('mousedown', close);
    }, [menuOpen]);

    // Load formations and UEs for the tools
    useEffect(() => {
        api.get('/api/my-formations').then(r => {
            setFormations(r.data.formations || []);
        }).catch(() => {});
        api.get('/api/public/unites-enseignement').then(r => {
            setUes(r.data?.data || r.data || []);
        }).catch(() => {});
    }, []);

    // TTS functions
    const speakText = (text) => {
        if (speaking) { window.speechSynthesis.cancel(); setSpeaking(false); return; }
        const clean = (text || '').replace(/#{1,3}\s/g, '').replace(/\*\*(.*?)\*\*/g, '$1').replace(/\*(.*?)\*/g, '$1').replace(/`[^`]+`/g, '').replace(/[-*]\s/g, '');
        const utter = new SpeechSynthesisUtterance(clean);
        utter.lang = isEn() ? 'en-GB' : 'fr-FR'; utter.rate = 0.9;
        utter.onend = () => setSpeaking(false);
        utter.onerror = () => setSpeaking(false);
        window.speechSynthesis.speak(utter);
        setSpeaking(true);
    };

    // Summarize a course
    const handleSummarize = async (courseTitle, partial) => {
        setSummaryLoading(true); setSummaryResult(null);
        try {
            const r = await api.post('/api/exams/summarize-course', {
                course_title: courseTitle,
                course_content: '',
                partial: partial || null,
                filiere: user?.filiere || '',
            });
            setSummaryResult(r.data.summary);
        } catch { toast.error(tr('Erreur lors du résumé.', 'Error while summarising.')); }
        finally { setSummaryLoading(false); }
    };

    // Generate quiz for a course/UE
    const handleGenerateQuiz = async (courseTitle) => {
        setQuizLoading(true); setQuizQuestions(null); setQuizAnswers({}); setQuizSubmitted(false); setQuizCourseTitle(courseTitle);
        try {
            const r = await api.post('/api/exams/generate-quiz', {
                course_title: courseTitle,
                num_questions: 10,
            });
            setQuizQuestions(r.data.questions);
        } catch { toast.error(tr('Erreur lors de la génération du quiz.', 'Error while generating the quiz.')); }
        finally { setQuizLoading(false); }
    };

    const quizScore = () => {
        if (!quizQuestions) return 0;
        return quizQuestions.filter((q, i) => quizAnswers[i] === q.correct).length;
    };

    const markCourseCompleted = async (courseTitle) => {
        try {
            await api.post('/api/course-progress/mark-completed', {
                subject: user?.filiere || 'General',
                title: courseTitle,
            });
            setCompletedCourses(prev => new Set([...prev, courseTitle]));
            toast.success(tr('Cours marqué comme terminé !', 'Course marked as completed!'));
        } catch { toast.error(tr('Erreur', 'Error')); }
    };

    // Load history on mount
    useEffect(() => {
        setHistoryLoading(true);
        api.get('/api/chat/history')
            .then(r => {
                const data = r.data?.data || r.data || [];
                // API returns paginated newest-first; reverse to show oldest at top
                const ordered = [...data].reverse();
                setMessages(ordered);
            })
            .catch(() => {
                // No history or unauthenticated — start fresh
                setMessages([]);
            })
            .finally(() => setHistoryLoading(false));
    }, []);

    // Auto-scroll to bottom whenever messages change or typing appears
    useEffect(() => {
        if (messages.length === 0 && !loading) return;
        bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }, [messages, loading]);

    const handleFileChange = (e) => {
        const f = e.target.files?.[0];
        if (!f) return;
        const maxMB = 10;
        if (f.size > maxMB * 1024 * 1024) {
            toast.error(tr(`Fichier trop volumineux (max ${maxMB} Mo)`, `File too large (max ${maxMB} MB)`));
            return;
        }
        setFile(f);
    };

    const removeFile = () => {
        setFile(null);
        if (fileInputRef.current) fileInputRef.current.value = '';
    };

    // `override` : texte envoyé directement (suggestions de relance) au lieu du champ de saisie.
    const sendMessage = useCallback(async (override) => {
        const text = (typeof override === 'string' ? override : input).trim();
        if (!text && !file) return;
        if (loading) return;

        // Optimistic user message
        const userMsg = {
            role: 'user',
            content: text,
            file_name: file?.name || null,
            created_at: new Date().toISOString(),
            _id: Date.now(),
        };
        setMessages(prev => [...prev, userMsg]);
        if (typeof override !== 'string') setInput('');
        setFile(null);
        if (fileInputRef.current) fileInputRef.current.value = '';
        if (textareaRef.current && typeof override !== 'string') textareaRef.current.style.height = 'auto';
        setLoading(true);

        try {
            let response;
            if (file) {
                const fd = new FormData();
                fd.append('message', text);
                fd.append('file', file);
                if (selectedUe) fd.append('ue_id', selectedUe);
                response = await api.post('/api/chat', fd, {
                    headers: { 'Content-Type': 'multipart/form-data' },
                });
            } else {
                const payload = { message: text };
                if (selectedUe) payload.ue_id = selectedUe;
                response = await api.post('/api/chat', payload);
            }

            const aiContent = response.data?.reply
                || response.data?.message
                || response.data?.content
                || response.data?.data?.content
                || tr('Réponse reçue.', 'Answer received.');

            const aiMsg = {
                role: 'assistant',
                content: aiContent,
                created_at: response.data?.created_at || new Date().toISOString(),
                _id: Date.now() + 1,
            };
            setMessages(prev => [...prev, aiMsg]);
        } catch (err) {
            const errText = err.response?.data?.message || tr('Une erreur est survenue. Veuillez réessayer.', 'An error occurred. Please try again.');
            toast.error(errText);
            // Remove optimistic message on error
            setMessages(prev => prev.filter(m => m._id !== userMsg._id));
        } finally {
            setLoading(false);
        }
    }, [input, file, loading, selectedUe]);

    const handleKeyDown = (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            sendMessage();
        }
    };

    const autoResize = () => {
        const ta = textareaRef.current;
        if (!ta) return;
        ta.style.height = 'auto';
        ta.style.height = Math.min(ta.scrollHeight, 140) + 'px';
    };

    // Suggestion de l'écran vide : pré-remplit la saisie pour que l'étudiant précise le sujet.
    const fillSuggestion = (s) => {
        setInput(`${s} : `);
        requestAnimationFrame(() => {
            const ta = textareaRef.current;
            if (ta) { ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); }
        });
    };

    const openTool = (key) => { setToolPanel(p => (p === key ? null : key)); setMenuOpen(false); };

    const isEmpty = messages.length === 0 && !historyLoading;
    const canSend = !loading && (input.trim() || file);
    const ueLabel = (() => {
        const ue = ues.find(u => String(u.id) === String(selectedUe));
        return ue ? `${ue.code ? `${ue.code} - ` : ''}${ue.nom || ue.name}` : '';
    })();
    const lastIsBot = messages.length > 0 && messages[messages.length - 1].role !== 'user';

    return (
        <PageShell max={900}>
            <style>{chatCSS}</style>
            <div className="ch">
                <PageTop
                    title={tr('Assistant IA', 'AI Assistant')}
                    right={
                        <div ref={menuRef} style={{ position: 'relative' }}>
                            <button className="ch-more-btn" onClick={() => setMenuOpen(o => !o)} aria-label={tr('Options', 'Options')} aria-expanded={menuOpen}>
                                <i className="fas fa-ellipsis" />
                            </button>
                            {menuOpen && (
                                <div className="ch-menu">
                                    <label htmlFor="ch-ue">{tr("Unité d'enseignement", 'Course unit')}</label>
                                    <select id="ch-ue" value={selectedUe} onChange={e => setSelectedUe(e.target.value)}>
                                        <option value="">{tr('Toutes les UE', 'All course units')}</option>
                                        {ues.map(ue => (
                                            <option key={ue.id} value={ue.id}>{ue.code ? `${ue.code} - ` : ''}{ue.nom || ue.name}</option>
                                        ))}
                                    </select>
                                    <label>{tr('Outils', 'Tools')}</label>
                                    <button className={toolPanel === 'summary' ? 'on' : ''} onClick={() => openTool('summary')}>
                                        <i className="fas fa-book-open-reader" />{tr('Résumé de cours', 'Course summary')}
                                    </button>
                                    <button className={toolPanel === 'ue' ? 'on' : ''} onClick={() => openTool('ue')}>
                                        <i className="fas fa-graduation-cap" />{tr('UE + Quiz', 'Units + Quiz')}
                                    </button>
                                </div>
                            )}
                        </div>
                    }
                />

                {/* ── AI Tool Panel ── */}
                {toolPanel && (
                    <Card className="ch-panel">
                        <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: -28 }}>
                            <button onClick={() => setToolPanel(null)} aria-label={tr('Fermer', 'Close')}
                                style={{ border: 0, background: C.mint, color: C.green700, width: 30, height: 30, borderRadius: '50%', cursor: 'pointer', position: 'relative', zIndex: 1 }}>
                                <i className="fas fa-xmark" />
                            </button>
                        </div>
                        {/* === SUMMARY TOOL === */}
                        {toolPanel === 'summary' && (
                            <div>
                                <h3 style={{ fontSize: 15, fontWeight: 700, color: NAVY, marginBottom: 12 }}>
                                    <i className="fas fa-book-reader" style={{ color: TEAL, marginRight: 8 }}></i>
                                    {tr('Résumé de cours', 'Course summary')}
                                </h3>
                                {formations.length > 0 ? (
                                    <div>
                                        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 14 }}>
                                            {formations.slice(0, 8).map((f, i) => (
                                                <button key={i} onClick={() => { setSelectedFormation(f); handleSummarize(f.intitule || f.title); }}
                                                    style={{
                                                        padding: '8px 14px', borderRadius: 20,
                                                        border: selectedFormation === f ? `2px solid ${TEAL}` : '1.5px solid #e5e7eb',
                                                        background: selectedFormation === f ? C.mint : 'white',
                                                        color: selectedFormation === f ? TEAL : NAVY,
                                                        fontSize: 12, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit',
                                                        textTransform: 'capitalize',
                                                    }}>
                                                    {(f.intitule || f.title || tr('Cours', 'Course')).substring(0, 40)}
                                                </button>
                                            ))}
                                        </div>
                                        {selectedFormation && selectedFormation.chapitres?.length > 0 && (
                                            <div style={{ marginBottom: 14 }}>
                                                <span style={{ fontSize: 12, color: '#6b7280', fontWeight: 600, marginBottom: 6, display: 'block' }}>
                                                    {tr('Ou résumer une partie spécifique :', 'Or summarise a specific part:')}
                                                </span>
                                                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                                                    {selectedFormation.chapitres.map((ch, ci) => (
                                                        <button key={ci} onClick={() => handleSummarize(selectedFormation.intitule, ch.intitule)}
                                                            style={{
                                                                padding: '6px 12px', borderRadius: 16,
                                                                border: '1px solid #e5e7eb', background: '#fafafa',
                                                                color: '#374151', fontSize: 11, fontWeight: 500,
                                                                cursor: 'pointer', fontFamily: 'inherit', textTransform: 'capitalize',
                                                            }}>
                                                            {(ch.intitule || `${tr('Chapitre', 'Chapter')} ${ci + 1}`).substring(0, 35)}
                                                        </button>
                                                    ))}
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                ) : (
                                    <p style={{ fontSize: 13, color: '#9ca3af' }}>{tr('Aucune formation trouvée pour votre filière.', 'No programme found for your field of study.')}</p>
                                )}

                                {summaryLoading && (
                                    <div style={{ textAlign: 'center', padding: 24, color: '#9ca3af' }}>
                                        <i className="fas fa-spinner fa-spin" style={{ fontSize: 20, color: TEAL }}></i>
                                        <p style={{ fontSize: 13, marginTop: 8 }}>{tr('Génération du résumé...', 'Generating the summary...')}</p>
                                    </div>
                                )}
                                {summaryResult && (
                                    <div style={{ background: C.mint50, borderRadius: 14, padding: 20, border: '1px solid #f0f0f0', marginTop: 12, maxHeight: 400, overflowY: 'auto' }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                                            <span style={{ fontSize: 13, fontWeight: 700, color: NAVY }}>{tr('Résumé généré', 'Generated summary')}</span>
                                            <button onClick={() => speakText(summaryResult)} style={{
                                                padding: '6px 14px', borderRadius: 8,
                                                border: `1.5px solid ${speaking ? '#ef4444' : TEAL}`,
                                                background: speaking ? '#fef2f2' : C.mint50,
                                                color: speaking ? '#ef4444' : TEAL,
                                                fontSize: 11, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit',
                                            }}>
                                                <i className={`fas fa-${speaking ? 'stop' : 'volume-up'}`} style={{ marginRight: 5 }}></i>
                                                {speaking ? tr('Arrêter', 'Stop') : tr('Lire le cours', 'Read the course')}
                                            </button>
                                        </div>
                                        <div style={{ fontSize: 13, lineHeight: 1.7, color: '#374151', whiteSpace: 'pre-wrap' }}>
                                            {summaryResult}
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}

                        {/* === UE + QUIZ TOOL === */}
                        {toolPanel === 'ue' && (
                            <div>
                                <h3 style={{ fontSize: 15, fontWeight: 700, color: NAVY, marginBottom: 12 }}>
                                    <i className="fas fa-graduation-cap" style={{ color: TEAL, marginRight: 8 }}></i>
                                    {tr("Unités d'Enseignement", 'Course Units')}
                                </h3>
                                {formations.length > 0 ? (
                                    <div>
                                        {/* Formation list with quiz buttons */}
                                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 12, marginBottom: 16 }}>
                                            {formations.map((f, fi) => (
                                                <div key={fi} style={{
                                                    background: selectedFormation === f ? C.mint : '#fafafa',
                                                    borderRadius: 12, padding: 16, border: selectedFormation === f ? `2px solid ${TEAL}` : '1px solid #f0f0f0',
                                                    cursor: 'pointer',
                                                }} onClick={() => setSelectedFormation(f)}>
                                                    <h4 style={{ fontSize: 13, fontWeight: 700, color: NAVY, margin: '0 0 6px', textTransform: 'capitalize' }}>
                                                        {(f.intitule || f.title || tr('UE', 'Unit')).substring(0, 50)}
                                                    </h4>
                                                    <div style={{ fontSize: 11, color: '#9ca3af', marginBottom: 10 }}>
                                                        {f.chapitres?.length || 0} {tr('chapitre', 'chapter')}{(f.chapitres?.length || 0) > 1 ? 's' : ''}
                                                    </div>
                                                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                                                        <button onClick={(e) => { e.stopPropagation(); speakText(`${tr('Cours', 'Course')}: ${f.intitule}. ${f.chapitres?.map(c => c.intitule).join('. ') || ''}`); }}
                                                            style={{
                                                                padding: '5px 12px', borderRadius: 6, border: `1px solid ${TEAL}`,
                                                                background: 'white', color: TEAL, fontSize: 11, fontWeight: 600,
                                                                cursor: 'pointer', fontFamily: 'inherit',
                                                            }}>
                                                            <i className="fas fa-volume-up" style={{ marginRight: 4 }}></i>{tr('Lire', 'Listen')}
                                                        </button>
                                                        {completedCourses.has(f.intitule || f.title) ? (
                                                            <button disabled style={{
                                                                padding: '5px 12px', borderRadius: 6, border: '1px solid #22c55e',
                                                                background: '#dcfce7', color: '#16a34a', fontSize: 11, fontWeight: 600,
                                                                cursor: 'default', fontFamily: 'inherit',
                                                            }}>
                                                                <i className="fas fa-check" style={{ marginRight: 4 }}></i>{tr('Terminé', 'Done')}
                                                            </button>
                                                        ) : (
                                                            <button onClick={(e) => { e.stopPropagation(); markCourseCompleted(f.intitule || f.title); }}
                                                                style={{
                                                                    padding: '5px 12px', borderRadius: 6, border: '1px solid #f59e0b',
                                                                    background: '#fffbeb', color: '#d97706', fontSize: 11, fontWeight: 600,
                                                                    cursor: 'pointer', fontFamily: 'inherit',
                                                                }}>
                                                                <i className="fas fa-check-circle" style={{ marginRight: 4 }}></i>{tr('Terminé', 'Done')}
                                                            </button>
                                                        )}
                                                        <button onClick={(e) => { e.stopPropagation(); handleGenerateQuiz(f.intitule || f.title); }}
                                                            style={{
                                                                padding: '5px 12px', borderRadius: 6, border: 'none',
                                                                background: TEAL, color: 'white', fontSize: 11, fontWeight: 600,
                                                                cursor: 'pointer', fontFamily: 'inherit',
                                                            }}>
                                                            <i className="fas fa-question-circle" style={{ marginRight: 4 }}></i>{tr('Passer au Quiz', 'Take the Quiz')}
                                                        </button>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>

                                        {/* Selected formation chapters */}
                                        {selectedFormation && selectedFormation.chapitres?.length > 0 && !quizQuestions && (
                                            <div style={{ background: '#fafafa', borderRadius: 12, padding: 16, border: '1px solid #f0f0f0', marginBottom: 16, maxHeight: 300, overflowY: 'auto' }}>
                                                <h4 style={{ fontSize: 14, fontWeight: 700, color: NAVY, marginBottom: 10, textTransform: 'capitalize' }}>
                                                    {selectedFormation.intitule || tr('Cours', 'Course')}
                                                </h4>
                                                {selectedFormation.chapitres.map((ch, ci) => (
                                                    <div key={ci} style={{ marginBottom: 10 }}>
                                                        <div style={{ fontSize: 13, fontWeight: 600, color: NAVY, marginBottom: 4, textTransform: 'capitalize' }}>
                                                            <i className="fas fa-bookmark" style={{ color: TEAL, marginRight: 6, fontSize: 11 }}></i>
                                                            {ch.intitule || `${tr('Chapitre', 'Chapter')} ${ci + 1}`}
                                                        </div>
                                                        {ch.videos?.map((v, vi) => (
                                                            <a key={vi} href={v.lien || '#'} target="_blank" rel="noopener noreferrer"
                                                                style={{ display: 'block', fontSize: 12, color: TEAL, marginLeft: 20, padding: '2px 0', textDecoration: 'none', textTransform: 'capitalize' }}>
                                                                <i className="fas fa-play-circle" style={{ marginRight: 5, fontSize: 10 }}></i>
                                                                {v.intitule || tr('Vidéo', 'Video')}
                                                            </a>
                                                        ))}
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                ) : (
                                    <p style={{ fontSize: 13, color: '#9ca3af' }}>{tr('Aucune formation trouvée pour votre filière.', 'No programme found for your field of study.')}</p>
                                )}

                                {quizLoading && (
                                    <div style={{ textAlign: 'center', padding: 24, color: '#9ca3af' }}>
                                        <i className="fas fa-spinner fa-spin" style={{ fontSize: 20, color: TEAL }}></i>
                                        <p style={{ fontSize: 13, marginTop: 8 }}>{tr('Génération du quiz...', 'Generating the quiz...')}</p>
                                    </div>
                                )}

                                {/* Quiz display */}
                                {quizQuestions && (
                                    <div style={{ background: 'white', borderRadius: 14, padding: 20, border: '1px solid #f0f0f0' }}>
                                        <h4 style={{ fontSize: 15, fontWeight: 700, color: NAVY, marginBottom: 16 }}>
                                            <i className="fas fa-question-circle" style={{ color: TEAL, marginRight: 8 }}></i>
                                            {tr('Quiz', 'Quiz')} - {quizQuestions.length} {tr('questions', 'questions')}
                                        </h4>
                                        <div style={{ maxHeight: 400, overflowY: 'auto' }}>
                                            {quizQuestions.map((q, qi) => (
                                                <div key={qi} style={{ marginBottom: 20, padding: 16, background: C.mint50, borderRadius: 10 }}>
                                                    <p style={{ fontSize: 13, fontWeight: 700, color: NAVY, marginBottom: 10 }}>
                                                        {qi + 1}. {q.question}
                                                    </p>
                                                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                                                        {q.options?.map((opt, oi) => {
                                                            const selected = quizAnswers[qi] === oi;
                                                            const isCorrect = q.correct === oi;
                                                            let bg = 'white', border = '#e5e7eb', color = NAVY;
                                                            if (quizSubmitted) {
                                                                if (isCorrect) { bg = '#dcfce7'; border = '#22c55e'; color = '#166534'; }
                                                                else if (selected && !isCorrect) { bg = '#fef2f2'; border = '#ef4444'; color = '#991b1b'; }
                                                            } else if (selected) {
                                                                bg = C.mint; border = TEAL; color = TEAL;
                                                            }
                                                            return (
                                                                <button key={oi} onClick={() => { if (!quizSubmitted) setQuizAnswers(p => ({ ...p, [qi]: oi })); }}
                                                                    style={{
                                                                        padding: '10px 14px', borderRadius: 8,
                                                                        border: `1.5px solid ${border}`, background: bg,
                                                                        color, fontSize: 13, fontWeight: selected ? 600 : 400,
                                                                        cursor: quizSubmitted ? 'default' : 'pointer',
                                                                        fontFamily: 'inherit', textAlign: 'left',
                                                                    }}>
                                                                    <span style={{ fontWeight: 700, marginRight: 8 }}>{['A', 'B', 'C', 'D'][oi]}.</span>
                                                                    {opt}
                                                                </button>
                                                            );
                                                        })}
                                                    </div>
                                                    {quizSubmitted && q.explanation && (
                                                        <p style={{ fontSize: 12, color: '#6b7280', marginTop: 8, fontStyle: 'italic' }}>
                                                            <i className="fas fa-info-circle" style={{ marginRight: 5 }}></i>{q.explanation}
                                                        </p>
                                                    )}
                                                </div>
                                            ))}
                                        </div>
                                        {!quizSubmitted ? (
                                            <button onClick={() => {
                                                setQuizSubmitted(true);
                                                const score = quizQuestions.filter((q, i) => quizAnswers[i] === q.correct).length;
                                                const pct = Math.round(score / quizQuestions.length * 100);
                                                api.post('/api/course-progress', {
                                                    type: 'ue_quiz',
                                                    subject: user?.filiere || 'General',
                                                    title: quizCourseTitle || 'Quiz UE',
                                                    score: pct,
                                                    total_questions: quizQuestions.length,
                                                    correct_answers: score,
                                                    quiz_completed: true,
                                                }).catch(() => {});
                                            }} disabled={Object.keys(quizAnswers).length < quizQuestions.length}
                                                style={{
                                                    padding: '12px 28px', borderRadius: 10, border: 'none',
                                                    background: Object.keys(quizAnswers).length < quizQuestions.length ? '#d1d5db' : TEAL,
                                                    color: 'white', fontWeight: 700, fontSize: 14,
                                                    cursor: Object.keys(quizAnswers).length < quizQuestions.length ? 'not-allowed' : 'pointer',
                                                    fontFamily: 'inherit', marginTop: 8,
                                                }}>
                                                <i className="fas fa-check" style={{ marginRight: 8 }}></i>
                                                {tr('Soumettre', 'Submit')} ({Object.keys(quizAnswers).length}/{quizQuestions.length})
                                            </button>
                                        ) : (
                                            <div style={{
                                                marginTop: 12, padding: 16, borderRadius: 12,
                                                background: quizScore() >= quizQuestions.length * 0.7 ? '#dcfce7' : '#fef3c7',
                                                border: `1px solid ${quizScore() >= quizQuestions.length * 0.7 ? '#22c55e' : '#f59e0b'}`,
                                            }}>
                                                <div style={{ fontSize: 18, fontWeight: 800, color: NAVY }}>
                                                    {tr('Score :', 'Score:')} {quizScore()}/{quizQuestions.length} ({Math.round(quizScore() / quizQuestions.length * 100)}%)
                                                </div>
                                                <p style={{ fontSize: 13, color: '#374151', marginTop: 4 }}>
                                                    {quizScore() >= quizQuestions.length * 0.7 ? tr('Excellent travail !', 'Excellent work!') : tr('Continuez à réviser, vous pouvez vous améliorer !', 'Keep revising, you can improve!')}
                                                </p>
                                                <button onClick={() => { setQuizQuestions(null); setQuizAnswers({}); setQuizSubmitted(false); }}
                                                    style={{
                                                        marginTop: 10, padding: '8px 20px', borderRadius: 8,
                                                        border: 'none', background: NAVY, color: 'white',
                                                        fontSize: 13, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit',
                                                    }}>
                                                    <i className="fas fa-redo" style={{ marginRight: 6 }}></i>{tr('Nouveau quiz', 'New quiz')}
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                        )}
                    </Card>
                )}

                {/* ── Messages ── */}
                <div className="ch-body">
                    {historyLoading && (
                        <div style={{ textAlign: 'center', padding: '60px 0', color: C.muted }}>
                            <i className="fas fa-circle-notch fa-spin" style={{ fontSize: 24, color: C.green500 }}></i>
                            <p style={{ marginTop: 12, fontSize: 14 }}>{tr("Chargement de l'historique...", 'Loading history...')}</p>
                        </div>
                    )}

                    {/* Écran vide (maquette "Posez vos questions à notre IA") */}
                    {isEmpty && (
                        <div className="ch-hero">
                            <div className="ch-blob">
                                <i className="fas fa-star sp" style={{ left: 18, top: 40 }} />
                                <i className="fas fa-star sp" style={{ right: 22, top: 18, fontSize: 10 }} />
                                <i className="fas fa-star sp" style={{ right: 14, bottom: 46, fontSize: 9 }} />
                                <img src={ROBOT} alt={tr('Robot INSAM-IA', 'INSAM-IA robot')} />
                            </div>
                            <h2>{tr('Posez vos questions', 'Ask your questions')}<br />{tr('à notre IA', 'to our AI')}</h2>
                            <p>{tr('Obtenez des explications claires, des résumés et des réponses précises.', 'Get clear explanations, summaries and precise answers.')}</p>
                            <div className="ch-pills">
                                {emptySuggestions().map(s => (
                                    <button key={s} className="ch-pill" onClick={() => fillSuggestion(s)}>{s}</button>
                                ))}
                            </div>
                        </div>
                    )}

                    {!historyLoading && messages.length > 0 && (
                        <>
                            <div className="ch-intro">
                                <BotAvatar size={58} />
                                <p>{tr("Posez vos questions, j'obtiens des réponses claires et précises.", 'Ask your questions, I give clear and precise answers.')}</p>
                            </div>
                            {messages.map((msg, i) => (
                                <MessageBubble key={msg.id || msg._id || i} msg={msg} onSpeak={speakText} speaking={speaking} />
                            ))}
                        </>
                    )}

                    {loading && <TypingIndicator />}

                    {/* Suggestions de relance après la dernière réponse */}
                    {!historyLoading && !loading && lastIsBot && (
                        <div className="ch-follow">
                            {followUps().map(s => (
                                <button key={s} className="ch-pill" onClick={() => sendMessage(s)}>{s}</button>
                            ))}
                        </div>
                    )}

                    <div ref={bottomRef} style={{ scrollMarginBottom: 120 }} />
                </div>

                {/* ── Barre de saisie ── */}
                <div className="ch-dock">
                    {selectedUe && ueLabel && (
                        <span className="ch-ue">
                            <i className="fas fa-book" /> {ueLabel}
                            <button onClick={() => setSelectedUe('')} aria-label={tr("Retirer l'UE", 'Remove the course unit')}><i className="fas fa-xmark" /></button>
                        </span>
                    )}
                    <div className="ch-input">
                        {file && (
                            <div className="ch-filebar">
                                <i className="fas fa-paperclip" style={{ color: C.green700, fontSize: 13 }}></i>
                                <span style={{ fontSize: 12, color: C.body, flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{file.name}</span>
                                <span style={{ fontSize: 11, color: C.muted, marginRight: 6 }}>{(file.size / 1024).toFixed(0)} {tr('Ko', 'KB')}</span>
                                <button onClick={removeFile} aria-label={tr('Retirer le fichier', 'Remove the file')}
                                    style={{ background: 'none', border: 'none', cursor: 'pointer', color: C.muted, fontSize: 14, padding: 0, lineHeight: 1 }}>
                                    <i className="fas fa-xmark"></i>
                                </button>
                            </div>
                        )}
                        <div className="ch-input-row">
                            <button className="ch-clip" onClick={() => fileInputRef.current?.click()} title={t('chat.upload')}
                                aria-label={tr('Joindre un fichier', 'Attach a file')} style={{ color: file ? C.green700 : C.muted }}>
                                <i className="fas fa-paperclip"></i>
                            </button>
                            <input
                                ref={fileInputRef}
                                type="file"
                                accept=".pdf,.doc,.docx,.txt,.png,.jpg,.jpeg"
                                style={{ display: 'none' }}
                                onChange={handleFileChange}
                            />
                            <textarea
                                ref={textareaRef}
                                value={input}
                                onChange={e => { setInput(e.target.value); autoResize(); }}
                                onKeyDown={handleKeyDown}
                                placeholder={messages.length ? tr('Posez votre question...', 'Ask your question...') : tr('Écrivez votre message...', 'Write your message...')}
                                rows={1}
                            />
                            <button
                                className="ch-send"
                                onClick={() => sendMessage()}
                                disabled={!canSend}
                                title={t('chat.send')}
                                aria-label={tr('Envoyer', 'Send')}
                                style={{
                                    background: canSend ? GRADIENT : C.mint,
                                    color: canSend ? '#fff' : C.green300,
                                    cursor: canSend ? 'pointer' : 'not-allowed',
                                    boxShadow: canSend ? '0 8px 18px rgba(12,107,79,.30)' : 'none',
                                }}
                            >
                                {loading ? <i className="fas fa-circle-notch fa-spin"></i> : <i className="fas fa-paper-plane"></i>}
                            </button>
                        </div>
                    </div>
                    <div className="ch-hint">
                        {tr('Appuyez sur ', 'Press ')}<strong>{tr('Entrée', 'Enter')}</strong>{tr(' pour envoyer · ', ' to send · ')}<strong>{tr('Maj+Entrée', 'Shift+Enter')}</strong>{tr(' pour un saut de ligne', ' for a new line')}
                    </div>
                </div>
            </div>
        </PageShell>
    );
}
