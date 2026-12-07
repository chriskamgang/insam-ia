import { useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api';
import { useAuth } from '../context/AuthContext';
import { useLang } from '../context/LangContext';
import toast from 'react-hot-toast';
import { C, GRADIENT, PageShell } from '../components/v2/ui';
import { tr, isEn } from '../i18n';

const TEAL = C.green700;
const NAVY = C.text;

// Puces de la maquette (Tous / Sujets / ...) : chaque onglet existant devient une puce.
const getTabKeys = () => [
    { key: 'all', label: tr('Tous', 'All'), icon: 'fas fa-book-open' },
    { key: 'sujets', label: tr('Sujets', 'Papers'), icon: 'fas fa-file-lines' },
    { key: 'generate', label: tr('Générer', 'Generate'), icon: 'fas fa-wand-magic-sparkles' },
    { key: 'enrich', label: tr('Ajouter', 'Add'), icon: 'fas fa-circle-plus' },
    { key: 'correct', label: tr('Correction IA', 'AI marking'), icon: 'fas fa-check-double' },
];

const PAGE_SIZE = 30;

const libCSS = `
.lb-hero { position: relative; display: grid; grid-template-columns: 52px 1fr auto; column-gap: 14px; align-items: center; padding: 18px 0 6px; }
.lb-back { width: 46px; height: 46px; border-radius: 50%; border: 0; background: #fff; box-shadow: 0 4px 14px rgba(20,60,50,.10); cursor: pointer;
    color: ${C.text}; font-size: 17px; display: flex; align-items: center; justify-content: center; }
.lb-hero h1 { margin: 0; font-size: clamp(28px, 5vw, 40px); line-height: 1.12; font-weight: 800; letter-spacing: -.6px; color: #0F1C19; }
.lb-hero p { grid-column: 1 / 3; margin: 14px 0 0; font-size: 15px; line-height: 1.5; color: ${C.body}; max-width: 560px; }
.lb-hero-ico { grid-row: 1 / 3; grid-column: 3; font-size: clamp(58px, 10vw, 92px); color: ${C.green700}; opacity: .95; padding-right: 6px; }
.lb-search { display: flex; gap: 10px; margin: 18px 0 14px; }
.lb-input { flex: 1; display: flex; align-items: center; gap: 12px; height: 54px; padding: 0 8px 0 18px; background: #fff; border-radius: 18px;
    border: 1px solid ${C.line}; box-shadow: 0 6px 18px rgba(20,60,50,.06); }
.lb-input i { color: ${C.text}; font-size: 17px; }
.lb-input input { flex: 1; min-width: 0; border: 0; outline: none; background: transparent; font-size: 15px; color: ${C.text}; font-family: inherit; height: 100%; }
.lb-input button { border: 0; background: none; color: ${C.muted}; cursor: pointer; font-size: 15px; padding: 6px 8px; }
.lb-filter { width: 54px; height: 54px; border-radius: 18px; border: 1px solid ${C.line}; background: #fff; color: ${C.green700}; font-size: 19px;
    cursor: pointer; box-shadow: 0 6px 18px rgba(20,60,50,.06); flex-shrink: 0; }
.lb-filter.on { background: ${C.green700}; color: #fff; border-color: ${C.green700}; }
.lb-filters { display: flex; gap: 10px; flex-wrap: wrap; align-items: center; margin: -4px 0 14px; padding: 14px; background: #fff; border-radius: 18px; border: 1px solid ${C.line}; }
.lb-filters select { flex: 1 1 160px; height: 44px; border-radius: 12px; border: 1.5px solid ${C.line}; padding: 0 12px; font-size: 14px; font-family: inherit; color: ${C.text}; background: #fff; cursor: pointer; }
.lb-filters button { border: 0; background: none; color: ${C.green700}; font-weight: 700; font-size: 13px; cursor: pointer; }
.lb-chips { display: flex; gap: 10px; overflow-x: auto; scrollbar-width: none; padding: 2px 0 6px; margin-bottom: 14px; }
.lb-chips::-webkit-scrollbar { display: none; }
.lb-chips button { display: inline-flex; align-items: center; gap: 9px; height: 46px; padding: 0 20px; border-radius: 999px; border: 0; cursor: pointer;
    white-space: nowrap; font-size: 14.5px; font-weight: 600; font-family: inherit; background: #EEF3F1; color: ${C.body}; flex-shrink: 0; }
.lb-chips button i { color: ${C.text}; }
.lb-chips button.on { background: ${C.green700}; color: #fff; box-shadow: 0 8px 18px rgba(12,107,79,.25); }
.lb-chips button.on i { color: #fff; }
.lb-count { font-size: 13px; font-weight: 600; color: ${C.muted}; margin: 0 0 10px 2px; }
.lb-list { display: grid; grid-template-columns: repeat(2, 1fr); gap: 14px; }
.lb-item { display: flex; align-items: center; gap: 16px; padding: 14px 14px 14px 16px; background: #fff; border-radius: 20px;
    border: 1px solid ${C.line}; border-left: 4px solid ${C.green700}; box-shadow: 0 8px 22px rgba(20,60,50,.07); min-width: 0; }
.lb-tile { width: 64px; height: 64px; border-radius: 16px; background: ${C.mint}; color: ${C.green700}; flex-shrink: 0; position: relative;
    display: flex; align-items: center; justify-content: center; font-size: 28px; }
.lb-tile em { position: absolute; bottom: 33%; font-style: normal; font-size: 8px; font-weight: 800; color: #fff; letter-spacing: .3px; }
.lb-body { flex: 1; min-width: 0; }
.lb-body h3 { margin: 0; font-size: 16px; font-weight: 700; color: ${C.text}; line-height: 1.3; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.lb-meta { font-size: 13px; color: ${C.body}; margin-top: 3px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.lb-date { font-size: 12.5px; color: ${C.muted}; margin-top: 7px; display: flex; align-items: center; gap: 7px; }
.lb-links { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 9px; }
.lb-links button, .lb-links span { display: inline-flex; align-items: center; gap: 5px; height: 28px; padding: 0 11px; border-radius: 999px; font-size: 12px;
    font-weight: 600; font-family: inherit; border: 0; cursor: pointer; background: ${C.mint}; color: ${C.green700}; }
.lb-links span { cursor: default; background: #EEF3F1; color: ${C.body}; }
.lb-act { width: 46px; height: 46px; border-radius: 50%; border: 0; background: ${C.mint}; color: ${C.green700}; font-size: 16px; cursor: pointer;
    flex-shrink: 0; display: flex; align-items: center; justify-content: center; transition: background .15s, color .15s; }
.lb-act:hover { background: ${C.green700}; color: #fff; }
.lb-more { display: block; margin: 18px auto 0; height: 46px; padding: 0 26px; border-radius: 999px; border: 1.5px solid ${C.mintBorder}; background: #fff;
    color: ${C.green700}; font-weight: 700; font-size: 14px; cursor: pointer; font-family: inherit; }
.lb-spe-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; }
.lb-spe { display: flex; flex-direction: column; gap: 10px; padding: 18px 16px; background: #fff; border-radius: 22px; border: 1px solid ${C.line};
    box-shadow: 0 8px 22px rgba(20,60,50,.07); cursor: pointer; transition: transform .15s, border-color .15s; text-align: left; font-family: inherit; }
.lb-spe:hover { transform: translateY(-3px); border-color: ${C.mintBorder}; }
.lb-spe-top { display: flex; align-items: center; justify-content: space-between; }
.lb-spe-top span:first-child { width: 52px; height: 52px; border-radius: 16px; background: ${C.mint}; color: ${C.green700}; font-size: 21px; display: flex; align-items: center; justify-content: center; }
.lb-spe-top span:last-child { font-size: 11.5px; font-weight: 700; color: ${C.green700}; background: ${C.mint}; padding: 4px 10px; border-radius: 999px; }
.lb-spe h3 { margin: 0; font-size: 14px; font-weight: 700; color: ${C.text}; line-height: 1.3; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.lb-spe p { margin: 0; font-size: 12px; color: ${C.muted}; line-height: 1.45; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.lb-spe small { font-size: 12.5px; font-weight: 700; color: ${C.green700}; }
.lb-spe-hero { display: flex; align-items: center; gap: 16px; padding: 18px 20px; border-radius: 24px; margin-bottom: 16px;
    background: linear-gradient(135deg, ${C.mint} 0%, #fff 75%); border: 1px solid ${C.mintBorder}; flex-wrap: wrap; }
.lb-spe-hero .ic { width: 58px; height: 58px; border-radius: 18px; background: #fff; color: ${C.green700}; font-size: 24px; display: flex;
    align-items: center; justify-content: center; box-shadow: 0 6px 16px rgba(12,107,79,.12); flex-shrink: 0; }
.lb-spe-hero h2 { margin: 0 0 4px; font-size: 19px; font-weight: 800; color: ${C.text}; }
.lb-spe-hero p { margin: 0; font-size: 13px; color: ${C.body}; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.lb-spe-hero small { display: block; margin-top: 4px; font-size: 12px; font-weight: 700; color: ${C.green700}; }
.lb-pill { display: inline-flex; align-items: center; gap: 7px; height: 40px; padding: 0 16px; border-radius: 999px; border: 0; cursor: pointer;
    font-size: 13px; font-weight: 700; font-family: inherit; }
.lb-pill.light { background: #fff; color: ${C.text}; box-shadow: 0 4px 12px rgba(20,60,50,.08); }
.lb-pill.green { background: ${GRADIENT}; color: #fff; box-shadow: 0 8px 18px rgba(12,107,79,.22); }
.lb-empty { text-align: center; padding: 56px 10px; color: ${C.muted}; }
.lb-empty i { font-size: 40px; color: ${C.mintBorder}; margin-bottom: 12px; display: block; }
.lb-empty p { font-size: 15px; font-weight: 600; margin: 0 0 4px; color: ${C.body}; }
.lb-skel { background: #fff; border-radius: 20px; border: 1px solid ${C.line}; height: 108px; opacity: .7; }
.lb-form3 { display: grid; grid-template-columns: repeat(3, 1fr); gap: 14px; }
.lb-modal-body { max-height: 70vh; overflow-y: auto; }
@media (max-width: 1024px) { .lb-spe-grid { grid-template-columns: repeat(3, 1fr); } }
@media (max-width: 760px) {
    .lb-hero { grid-template-columns: 46px 1fr auto; column-gap: 12px; padding-top: 10px; }
    .lb-back { width: 42px; height: 42px; }
    .lb-hero h1 { font-size: 28px; }
    .lb-hero p { grid-column: 1 / 4; font-size: 14px; padding-right: 0; }
    .lb-hero-ico { grid-row: 1; font-size: 56px; }
    .lb-list { grid-template-columns: 1fr; gap: 12px; }
    .lb-item { gap: 13px; padding: 12px 12px 12px 14px; }
    .lb-tile { width: 58px; height: 58px; font-size: 25px; }
    .lb-body h3 { font-size: 15px; }
    .lb-spe-grid { grid-template-columns: repeat(2, 1fr); gap: 12px; }
    .lb-form3 { grid-template-columns: 1fr; }
    .lb-chips button { height: 42px; padding: 0 16px; font-size: 14px; }
}
.lib-md h1,.lib-md h2,.lib-md h3 { color:${NAVY}; margin:16px 0 8px; }
.lib-md h1 { font-size:20px; } .lib-md h2 { font-size:17px; } .lib-md h3 { font-size:15px; }
.lib-md p { margin:6px 0; line-height:1.7; color:#374151; }
.lib-md ul,.lib-md ol { margin:6px 0 6px 20px; color:#374151; }
.lib-md li { margin:4px 0; line-height:1.6; }
.lib-md strong { color:${NAVY}; }
.lib-md code { background:#f1f5f9; padding:2px 6px; border-radius:4px; font-size:13px; }
.lib-md pre { background:#1e293b; color:#e2e8f0; padding:16px; border-radius:10px; overflow-x:auto; font-size:13px; }
.lib-exam-content { display:flex; flex:1; overflow:hidden; }
.lib-exam-left { flex:1; display:flex; flex-direction:column; min-width:0; }
.lib-exam-right { width:420px; flex-shrink:0; display:flex; flex-direction:column; border-left:2px solid ${C.mintBorder}; background:${C.mint50}; }
@media(max-width:768px){
  .lib-exam-content { flex-direction:column; overflow:auto; }
  .lib-exam-left { min-height:45vh; }
  .lib-exam-right { width:100%; border-left:none; border-top:2px solid ${C.mintBorder}; }
}
`;

// ── Markdown renderer (simple) ──
function Markdown({ text }) {
    if (!text) return null;
    const html = text
        .replace(/### (.*)/g, '<h3>$1</h3>')
        .replace(/## (.*)/g, '<h2>$1</h2>')
        .replace(/# (.*)/g, '<h1>$1</h1>')
        .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
        .replace(/\*(.*?)\*/g, '<em>$1</em>')
        .replace(/`([^`]+)`/g, '<code>$1</code>')
        .replace(/^- (.*)/gm, '<li>$1</li>')
        .replace(/^(\d+)\. (.*)/gm, '<li>$2</li>')
        .replace(/(<li>.*<\/li>)/s, '<ul>$1</ul>')
        .replace(/\n\n/g, '</p><p>')
        .replace(/\n/g, '<br/>');
    return <div className="lib-md" dangerouslySetInnerHTML={{ __html: `<p>${html}</p>` }} />;
}

// ── Spécialité Card ──
function SpeCard({ cat, examCount, onClick }) {
    return (
        <button type="button" className="lb-spe" onClick={onClick}>
            <div className="lb-spe-top">
                <span><i className={cat.icon || 'fas fa-graduation-cap'}></i></span>
                <span>{examCount} {tr(`sujet${examCount > 1 ? 's' : ''}`, `paper${examCount > 1 ? 's' : ''}`)}</span>
            </div>
            <h3>{cat.name}</h3>
            {cat.description && <p>{cat.description}</p>}
            <small>{tr('Voir les sujets', 'View papers')} <i className="fas fa-arrow-right" style={{ fontSize: 10, marginLeft: 3 }}></i></small>
        </button>
    );
}

// Type de fichier d'un sujet (d'après son chemin) pour l'icône et la ligne "type • ...".
function fileKind(exam) {
    const ext = (exam.file_path || '').split('?')[0].split('.').pop().toLowerCase();
    if (ext === 'pdf') return { label: 'PDF', icon: 'fas fa-file', badge: 'PDF' };
    if (ext === 'doc' || ext === 'docx') return { label: 'Word', icon: 'fas fa-file-word', badge: null };
    if (['jpg', 'jpeg', 'png', 'webp'].includes(ext)) return { label: 'Image', icon: 'fas fa-file-image', badge: null };
    return { label: tr('Sujet', 'Paper'), icon: 'fas fa-list-ul', badge: null };
}

const frDate = d => {
    if (!d) return null;
    const dt = new Date(d);
    return isNaN(dt) ? null : dt.toLocaleDateString(isEn() ? 'en-GB' : 'fr-FR', { day: 'numeric', month: 'short', year: 'numeric' });
};

// ── Exam Card (ligne de liste de la maquette) ──
function ExamCard({ exam, onCorrect, onTake }) {
    const { t } = useLang();
    const kind = fileKind(exam);
    const date = frDate(exam.updated_at || exam.created_at);
    return (
        <div className="lb-item">
            <span className="lb-tile">
                <i className={kind.icon}></i>
                {kind.badge && <em>{kind.badge}</em>}
            </span>
            <div className="lb-body">
                <h3>{exam.title}</h3>
                <div className="lb-meta">{[kind.label, exam.matiere, exam.niveau, exam.annee].filter(Boolean).join(' • ')}</div>
                {date && <div className="lb-date"><i className="far fa-calendar"></i>{tr('Mis à jour le', 'Updated on')} {date}</div>}
                <div className="lb-links">
                    {exam.source === 'admin' && <span><i className="fas fa-circle-check"></i>{t('library.official')}</span>}
                    <button onClick={() => onCorrect(exam)}><i className="fas fa-check-double"></i>{t('library.ai_correction')}</button>
                    {exam.source !== 'admin' && !exam.has_correction && (
                        <button onClick={() => onCorrect(exam)}><i className="fas fa-wand-magic-sparkles"></i>{tr('Obtenir une correction IA', 'Get AI marking')}</button>
                    )}
                </div>
            </div>
            <button className="lb-act" onClick={() => onTake(exam)} title={tr('Traiter le sujet', 'Work on this paper')} aria-label={tr('Traiter le sujet', 'Work on this paper')}>
                <i className="fas fa-play" style={{ marginLeft: 2 }}></i>
            </button>
        </div>
    );
}
// ── Exam Taker (split view: PDF left + answers right) ──
function LibExamTaker({ exam, onClose }) {
    const [answers, setAnswers] = useState('');
    const [correction, setCorrection] = useState(null);
    const [submitting, setSubmitting] = useState(false);
    const [timer, setTimer] = useState(0);
    const [started, setStarted] = useState(false);
    const [showCorrection, setShowCorrection] = useState(false);
    const [uploadedImages, setUploadedImages] = useState([]);
    const imgInputRef = useRef(null);

    const fileUrl = exam.file_path
        ? `/api/exams/view-pdf?path=${encodeURIComponent(exam.file_path)}#toolbar=0&navpanes=0`
        : null;

    useEffect(() => {
        if (!started) return;
        const interval = setInterval(() => setTimer(t => t + 1), 1000);
        return () => clearInterval(interval);
    }, [started]);

    const formatTime = (s) => {
        const m = Math.floor(s / 60);
        const sec = s % 60;
        return `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
    };

    const handleImgUpload = (e) => {
        const files = Array.from(e.target.files);
        files.forEach(file => {
            if (uploadedImages.length >= 5) return;
            const reader = new FileReader();
            reader.onload = () => setUploadedImages(prev => prev.length < 5 ? [...prev, reader.result] : prev);
            reader.readAsDataURL(file);
        });
        e.target.value = '';
    };

    const handleSubmit = async () => {
        if (!answers.trim() && uploadedImages.length === 0) return;
        setSubmitting(true);
        try {
            let res;
            if (uploadedImages.length > 0) {
                res = await api.post('/api/exams/correct-image', {
                    exam_id: exam.id,
                    images: uploadedImages,
                    text_answers: answers || '',
                    time_spent: timer,
                });
            } else {
                res = await api.post('/api/exams/correct', {
                    exam_id: exam.id,
                    answers: answers,
                    time_spent: timer,
                });
            }
            setCorrection(res.data?.correction || res.data);
            setStarted(false);
        } catch {
            toast.error(tr('Erreur lors de la correction.', 'Error during marking.'));
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div style={{
            position: 'fixed', inset: 0, zIndex: 1000,
            background: 'rgba(15,23,42,0.85)', backdropFilter: 'blur(4px)',
            display: 'flex', flexDirection: 'column',
        }}>
            {/* Header */}
            <div style={{
                background: C.green900, padding: '10px 20px',
                display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12,
                flexShrink: 0, borderBottom: `2px solid ${C.green500}`,
            }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, flex: 1, minWidth: 0 }}>
                    <i className="fas fa-pen-fancy" style={{ color: TEAL, fontSize: 16 }}></i>
                    <h3 style={{ color: 'white', fontSize: 14, fontWeight: 700, margin: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {exam.title}
                    </h3>
                    {exam.matiere && <span style={{ fontSize: 11, color: 'rgba(255,255,255,0.4)' }}>— {exam.matiere}</span>}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    {started && (
                        <div style={{
                            background: 'rgba(255,255,255,0.1)', borderRadius: 8,
                            padding: '5px 12px', display: 'flex', alignItems: 'center', gap: 6,
                            color: '#F5A623', fontSize: 13, fontWeight: 700, fontFamily: 'monospace',
                        }}>
                            <i className="fas fa-clock"></i>{formatTime(timer)}
                        </div>
                    )}
                    {correction && (
                        <button onClick={() => setShowCorrection(!showCorrection)} style={{
                            background: showCorrection ? '#F5A623' : 'rgba(255,255,255,0.1)',
                            color: 'white', border: 'none', borderRadius: 8,
                            padding: '6px 12px', fontSize: 11, fontWeight: 600, cursor: 'pointer',
                            display: 'flex', alignItems: 'center', gap: 5,
                        }}>
                            <i className="fas fa-check-circle"></i>
                            {showCorrection ? tr('Voir le sujet', 'View paper') : tr('Voir la correction', 'View solution')}
                        </button>
                    )}
                    <button onClick={onClose} style={{
                        background: 'rgba(255,255,255,0.1)', border: 'none', borderRadius: 8,
                        color: 'white', width: 32, height: 32, cursor: 'pointer', fontSize: 14,
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                    }}>
                        <i className="fas fa-times"></i>
                    </button>
                </div>
            </div>

            {/* Content */}
            <div className="lib-exam-content">
                {/* Left: PDF or correction */}
                <div className="lib-exam-left">
                    {showCorrection && correction ? (
                        <div style={{ flex: 1, overflow: 'auto', background: 'white', padding: '16px clamp(12px, 4vw, 32px)' }}>
                            <div style={{ maxWidth: 800, margin: '0 auto' }}>
                                <div style={{ textAlign: 'center', marginBottom: 24 }}>
                                    {correction.note && (
                                        <div style={{ fontSize: 36, fontWeight: 900, color: TEAL, marginBottom: 8 }}>
                                            {correction.note}/20
                                        </div>
                                    )}
                                    <h3 style={{ color: TEAL, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
                                        <i className="fas fa-check-circle"></i> {tr('Correction IA', 'AI solution')}
                                    </h3>
                                    <p style={{ fontSize: 12, color: '#9ca3af' }}>{tr('Temps', 'Time')}: {formatTime(timer)}</p>
                                </div>
                                <div style={{ whiteSpace: 'pre-wrap', lineHeight: 1.8, fontSize: 14, color: '#1f2937' }}>
                                    {correction.details || correction.correction || (typeof correction === 'string' ? correction : JSON.stringify(correction, null, 2))}
                                </div>
                            </div>
                        </div>
                    ) : fileUrl ? (
                        <iframe src={fileUrl} style={{ flex: 1, border: 'none', background: 'white' }} title={tr('Epreuve', 'Paper')} />
                    ) : (
                        <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'white' }}>
                            <div style={{ textAlign: 'center', color: '#9ca3af' }}>
                                <i className="fas fa-file-pdf" style={{ fontSize: 48, marginBottom: 12, color: '#e5e7eb' }}></i>
                                <p>{tr('Aucun fichier PDF disponible', 'No PDF file available')}</p>
                            </div>
                        </div>
                    )}
                </div>

                {/* Right: Answer panel */}
                <div className="lib-exam-right">
                    {!correction ? (
                        <>
                            <div style={{ padding: '16px 18px 12px', borderBottom: '1px solid #e5e7eb' }}>
                                <h4 style={{ fontSize: 14, fontWeight: 700, color: NAVY, margin: '0 0 4px', display: 'flex', alignItems: 'center', gap: 8 }}>
                                    <i className="fas fa-edit" style={{ color: TEAL }}></i>
                                    {tr('Vos reponses', 'Your answers')}
                                </h4>
                                <p style={{ fontSize: 11, color: '#9ca3af', margin: 0 }}>
                                    {tr("Lisez l'epreuve a gauche et redigez vos reponses ci-dessous", 'Read the paper on the left and write your answers below')}
                                </p>
                            </div>

                            {!started ? (
                                <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
                                    <div style={{ textAlign: 'center' }}>
                                        <div style={{
                                            width: 70, height: 70, borderRadius: '50%', margin: '0 auto 16px',
                                            background: `${TEAL}15`, display: 'flex', alignItems: 'center', justifyContent: 'center',
                                        }}>
                                            <i className="fas fa-play" style={{ fontSize: 28, color: TEAL, marginLeft: 4 }}></i>
                                        </div>
                                        <h4 style={{ fontSize: 16, fontWeight: 700, color: NAVY, marginBottom: 8 }}>{tr('Pret a composer ?', 'Ready to start?')}</h4>
                                        <p style={{ fontSize: 12, color: '#9ca3af', marginBottom: 20, lineHeight: 1.6 }}>
                                            {tr('Le chronometre demarrera.', 'The timer will start.')}<br />{tr('Redigez puis soumettez pour correction IA.', 'Write, then submit for AI marking.')}
                                        </p>
                                        <button onClick={() => setStarted(true)} style={{
                                            background: `linear-gradient(135deg, ${TEAL}, #14A06F)`,
                                            color: 'white', border: 'none', borderRadius: 12,
                                            padding: '12px 28px', fontSize: 14, fontWeight: 700,
                                            cursor: 'pointer', boxShadow: '0 4px 14px rgba(12,107,79,0.35)',
                                        }}>
                                            <i className="fas fa-play" style={{ marginRight: 8 }}></i>{tr('Commencer', 'Start')}
                                        </button>
                                    </div>
                                </div>
                            ) : (
                                <>
                                    <textarea
                                        value={answers}
                                        onChange={e => setAnswers(e.target.value)}
                                        placeholder={tr("Redigez vos reponses ici...\nOu prenez en photo votre copie papier avec le bouton Photo.", "Write your answers here...\nOr take a photo of your paper answer sheet with the Photo button.")}
                                        style={{
                                            flex: 1, border: 'none', outline: 'none', resize: 'none',
                                            padding: '16px 18px', fontSize: 13, lineHeight: 1.7,
                                            fontFamily: 'inherit', color: '#1e293b', background: 'white',
                                            minHeight: uploadedImages.length > 0 ? 60 : undefined,
                                        }}
                                    />
                                    {uploadedImages.length > 0 && (
                                        <div style={{ padding: '8px 14px', background: '#f8fafb', borderTop: '1px solid #f0f0f0' }}>
                                            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                                                {uploadedImages.map((img, i) => (
                                                    <div key={i} style={{ position: 'relative', width: 60, height: 60, borderRadius: 6, overflow: 'hidden', border: '2px solid #e5e7eb' }}>
                                                        <img src={img} alt={`Photo ${i + 1}`} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                                        <button onClick={() => setUploadedImages(prev => prev.filter((_, j) => j !== i))}
                                                            style={{ position: 'absolute', top: 1, right: 1, width: 16, height: 16, borderRadius: '50%', background: 'rgba(239,68,68,0.9)', color: 'white', border: 'none', cursor: 'pointer', fontSize: 8, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                                                        ><i className="fas fa-times"></i></button>
                                                    </div>
                                                ))}
                                            </div>
                                            <p style={{ fontSize: 10, color: '#9ca3af', margin: '4px 0 0' }}>{uploadedImages.length}/5 {tr('photo(s)', 'photo(s)')}</p>
                                        </div>
                                    )}
                                    <div style={{
                                        padding: '10px 14px', borderTop: '1px solid #e5e7eb',
                                        display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: 'white', gap: 8,
                                    }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                            <input ref={imgInputRef} type="file" accept="image/*" multiple capture="environment" onChange={handleImgUpload} style={{ display: 'none' }} />
                                            <button onClick={() => imgInputRef.current?.click()} disabled={uploadedImages.length >= 5}
                                                style={{ background: uploadedImages.length > 0 ? C.mint : '#f3f4f6', color: uploadedImages.length > 0 ? TEAL : '#6b7280', border: uploadedImages.length > 0 ? `1.5px solid ${TEAL}` : '1.5px solid #e5e7eb', borderRadius: 8, padding: '6px 10px', fontSize: 11, fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4, fontFamily: 'inherit' }}
                                            ><i className="fas fa-camera"></i> Photo{uploadedImages.length > 0 && ` (${uploadedImages.length})`}</button>
                                            <span style={{ fontSize: 10, color: '#9ca3af' }}>{answers.length > 0 ? `${answers.length} ${tr('car.', 'char.')}` : ''}</span>
                                        </div>
                                        <button onClick={handleSubmit} disabled={submitting || (!answers.trim() && uploadedImages.length === 0)} style={{
                                            background: submitting || (!answers.trim() && uploadedImages.length === 0) ? '#d1d5db' : `linear-gradient(135deg, ${TEAL}, #14A06F)`,
                                            color: 'white', border: 'none', borderRadius: 10,
                                            padding: '8px 16px', fontSize: 12, fontWeight: 700,
                                            cursor: submitting || (!answers.trim() && uploadedImages.length === 0) ? 'not-allowed' : 'pointer',
                                            display: 'flex', alignItems: 'center', gap: 6,
                                            boxShadow: submitting ? 'none' : '0 3px 10px rgba(12,107,79,0.3)',
                                        }}>
                                            {submitting ? <><i className="fas fa-circle-notch fa-spin"></i> {tr('Correction...', 'Marking...')}</>
                                                : <><i className="fas fa-paper-plane"></i> {tr('Soumettre', 'Submit')}</>}
                                        </button>
                                    </div>
                                </>
                            )}
                        </>
                    ) : (
                        <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
                            <div style={{ textAlign: 'center' }}>
                                <div style={{
                                    width: 70, height: 70, borderRadius: '50%', margin: '0 auto 16px',
                                    background: `${TEAL}15`, display: 'flex', alignItems: 'center', justifyContent: 'center',
                                }}>
                                    <i className="fas fa-check-double" style={{ fontSize: 28, color: TEAL }}></i>
                                </div>
                                <h4 style={{ fontSize: 16, fontWeight: 800, color: NAVY, marginBottom: 4 }}>{tr('Correction terminee !', 'Marking complete!')}</h4>
                                {correction.note && <div style={{ fontSize: 28, fontWeight: 900, color: TEAL, margin: '8px 0' }}>{correction.note}/20</div>}
                                <p style={{ fontSize: 12, color: '#9ca3af', marginBottom: 16 }}>{tr('Temps', 'Time')}: {formatTime(timer)}</p>
                                <p style={{ fontSize: 13, color: '#6b7280' }}>
                                    {isEn() ? <>Click <strong>"View solution"</strong> at the top to see the details.</> : <>Cliquez sur <strong>"Voir la correction"</strong> en haut pour consulter les details.</>}
                                </p>
                                <button onClick={() => { setCorrection(null); setAnswers(''); setTimer(0); setStarted(false); setShowCorrection(false); }} style={{
                                    marginTop: 16, background: NAVY, color: 'white', border: 'none', borderRadius: 10,
                                    padding: '10px 24px', fontSize: 13, fontWeight: 600, cursor: 'pointer',
                                }}>
                                    <i className="fas fa-redo" style={{ marginRight: 8 }}></i>{tr('Recommencer', 'Restart')}
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

// ── Modal ──
function Modal({ title, children, onClose, wide }) {
    return (
        <div onClick={e => { if (e.target === e.currentTarget) onClose(); }} style={{
            position: 'fixed', inset: 0, zIndex: 1000,
            background: 'rgba(11,77,59,0.45)', backdropFilter: 'blur(4px)',
            display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16,
        }}>
            <div style={{
                background: 'white', borderRadius: 24, width: '100%', maxWidth: wide ? 800 : 580,
                boxShadow: '0 24px 60px rgba(20,60,50,0.22)', overflow: 'hidden',
            }}>
                <div style={{
                    background: GRADIENT,
                    padding: '16px 22px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12,
                }}>
                    <h2 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: 'white' }}>{title}</h2>
                    <button onClick={onClose} style={{
                        background: 'rgba(255,255,255,0.2)', border: 'none', borderRadius: '50%', flexShrink: 0,
                        color: 'white', width: 32, height: 32, cursor: 'pointer', fontSize: 14,
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                    }}><i className="fas fa-times"></i></button>
                </div>
                <div className="lb-modal-body" style={{ padding: 24 }}>
                    {children}
                </div>
            </div>
        </div>
    );
}
// ── Input style helper ──
const inputStyle = {
    width: '100%', padding: '11px 14px', borderRadius: 12,
    border: `1.5px solid ${C.line}`, fontSize: 14, color: '#1e293b',
    outline: 'none', fontFamily: 'inherit', background: 'white', boxSizing: 'border-box',
};

const labelStyle = { fontSize: 12, fontWeight: 600, color: '#374151', display: 'block', marginBottom: 5 };

const NIVEAUX = ['BTS 1', 'BTS 2', 'Licence 1', 'Licence 2', 'Licence 3', 'Master 1', 'Master 2', 'DUT'];

// ══════════════════════════════════════════════════════════════════════════════
// MAIN PAGE
// ══════════════════════════════════════════════════════════════════════════════
export default function Library() {
    const { user } = useAuth();
    const { t } = useLang();
    const navigate = useNavigate();
    const [tab, setTab] = useState('all');
    const [exams, setExams] = useState([]);
    const [categories, setCategories] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [filterNiveau, setFilterNiveau] = useState('');
    const [filterFiliere, setFilterFiliere] = useState('');
    const [showFilters, setShowFilters] = useState(false);
    const [limit, setLimit] = useState(PAGE_SIZE);
    const [selectedSpe, setSelectedSpe] = useState(null); // spécialité (catégorie) sélectionnée

    // Modal states
    const [correctionModal, setCorrectionModal] = useState(null);
    const [takingExam, setTakingExam] = useState(null);
    const [generateResult, setGenerateResult] = useState(null);
    const [generating, setGenerating] = useState(false);

    useEffect(() => {
        Promise.all([
            api.get('/api/exams').catch(() => ({ data: { exams: [] } })),
            api.get('/api/public/categories').catch(() => ({ data: { data: [] } })),
        ]).then(([exRes, catRes]) => {
            setExams(exRes.data?.exams || []);
            setCategories(catRes.data?.data || []);
        }).finally(() => setLoading(false));
    }, []);

    const refreshExams = () => {
        api.get('/api/exams').then(r => setExams(r.data?.exams || [])).catch(() => {});
    };

    const filtered = exams.filter(e => {
        if (search && !e.title?.toLowerCase().includes(search.toLowerCase()) && !e.matiere?.toLowerCase().includes(search.toLowerCase())) return false;
        if (filterNiveau && e.niveau !== filterNiveau) return false;
        if (filterFiliere && !e.filiere?.toLowerCase().includes(filterFiliere.toLowerCase())) return false;
        return true;
    });

    const handleCorrect = async (exam) => {
        setCorrectionModal({ exam, correction: null, loading: true });
        try {
            const r = await api.get(`/api/exams/${exam.id}/ai-correction`);
            setCorrectionModal({ exam, correction: r.data.correction, loading: false });
        } catch {
            setCorrectionModal({ exam, correction: tr('Erreur lors de la génération de la correction.', 'Error generating the solution.'), loading: false });
        }
    };

    const filiereOptions = [...new Set(exams.map(e => e.filiere).filter(Boolean))];

    const resetFilters = () => { setSearch(''); setFilterNiveau(''); setFilterFiliere(''); setLimit(PAGE_SIZE); };
    const switchTab = (key) => { setTab(key); setSelectedSpe(null); resetFilters(); };
    const goBack = () => {
        if (selectedSpe) { setSelectedSpe(null); resetFilters(); return; }
        if (window.history.length > 1) navigate(-1); else navigate('/');
    };

    // Recherche + filtres : vue "Tous", grille des spécialités et sujets d'une spécialité.
    const showSearch = tab === 'all' || tab === 'sujets';
    const searchPlaceholder = tab === 'sujets' && !selectedSpe ? tr('Rechercher une spécialité...', 'Search for a specialty...') : tr('Rechercher un sujet, une matière...', 'Search for a paper or subject...');
    const filtersActive = !!(filterNiveau || filterFiliere);

    const speMatches = (cat) => !search
        || cat.name?.toLowerCase().includes(search.toLowerCase())
        || cat.filiere_name?.toLowerCase().includes(search.toLowerCase());
    const unclassified = exams.filter(e => !e.category_id);
    const UNCLASSIFIED = { id: null, name: tr('Non classés', 'Unclassified'), description: tr('Sujets sans spécialité assignée', 'Papers with no assigned specialty'), icon: 'fas fa-inbox' };

    const emptyBlock = (icon, title, sub, action) => (
        <div className="lb-empty">
            <i className={icon}></i>
            <p>{title}</p>
            {sub && <div style={{ fontSize: 13 }}>{sub}</div>}
            {action}
        </div>
    );

    const listSkeleton = (
        <div className="lb-list">{[...Array(6)].map((_, i) => <div key={i} className="lb-skel"></div>)}</div>
    );

    return (
        <PageShell>
            <style>{libCSS}</style>

            {/* ── En-tête ── */}
            <div className="lb-hero">
                <button className="lb-back" onClick={goBack} aria-label={tr('Retour', 'Back')}><i className="fas fa-chevron-left"></i></button>
                <h1>{t('library.title')}</h1>
                <i className="fas fa-book-open lb-hero-ico" aria-hidden="true"></i>
                <p>{t('library.subtitle')}</p>
            </div>

            {/* ── Recherche + filtres ── */}
            {showSearch && (
                <>
                    <div className="lb-search">
                        <div className="lb-input">
                            <i className="fas fa-magnifying-glass"></i>
                            <input value={search} onChange={e => { setSearch(e.target.value); setLimit(PAGE_SIZE); }} placeholder={searchPlaceholder} />
                            {search && <button onClick={() => setSearch('')} aria-label={tr('Effacer', 'Clear')}><i className="fas fa-xmark"></i></button>}
                        </div>
                        <button className={`lb-filter ${showFilters || filtersActive ? 'on' : ''}`} onClick={() => setShowFilters(v => !v)}
                            aria-label={tr('Filtres', 'Filters')} title={tr('Filtres', 'Filters')}>
                            <i className="fas fa-sliders"></i>
                        </button>
                    </div>
                    {showFilters && (
                        <div className="lb-filters">
                            <select value={filterNiveau} onChange={e => { setFilterNiveau(e.target.value); setLimit(PAGE_SIZE); }}>
                                <option value="">{t('library.all_levels')}</option>
                                {NIVEAUX.map(n => <option key={n} value={n}>{n}</option>)}
                            </select>
                            {tab === 'all' && (
                                <select value={filterFiliere} onChange={e => { setFilterFiliere(e.target.value); setLimit(PAGE_SIZE); }}>
                                    <option value="">{t('library.all_fields')}</option>
                                    {filiereOptions.map(f => <option key={f} value={f}>{f}</option>)}
                                </select>
                            )}
                            {filtersActive && <button onClick={() => { setFilterNiveau(''); setFilterFiliere(''); }}>{tr('Réinitialiser', 'Reset')}</button>}
                        </div>
                    )}
                </>
            )}

            {/* ── Puces (onglets) ── */}
            <div className="lb-chips">
                {getTabKeys().map(tb => (
                    <button key={tb.key} className={tab === tb.key ? 'on' : ''} onClick={() => switchTab(tb.key)}>
                        <i className={tb.icon}></i>{tb.label}
                    </button>
                ))}
            </div>

            {/* ═══ TOUS : tous les sujets de la banque ═══ */}
            {tab === 'all' && (
                loading ? listSkeleton
                : filtered.length === 0 ? emptyBlock('fas fa-file-circle-question', t('library.no_subject'), t('library.submit_first'),
                    <button className="lb-pill green" style={{ marginTop: 16 }} onClick={() => switchTab('enrich')}>
                        <i className="fas fa-plus"></i>{t('library.submit_subject')}
                    </button>)
                : (
                    <>
                        <div className="lb-count">{filtered.length} {tr(`sujet${filtered.length > 1 ? 's' : ''}`, `paper${filtered.length > 1 ? 's' : ''}`)}</div>
                        <div className="lb-list">
                            {filtered.slice(0, limit).map(exam => (
                                <ExamCard key={exam.id} exam={exam} onCorrect={handleCorrect} onTake={setTakingExam} />
                            ))}
                        </div>
                        {filtered.length > limit && (
                            <button className="lb-more" onClick={() => setLimit(l => l + PAGE_SIZE)}>
                                {tr('Voir plus', 'Show more')} ({filtered.length - limit})
                            </button>
                        )}
                    </>
                )
            )}

            {/* ═══ SUJETS : cartes des spécialités ═══ */}
            {tab === 'sujets' && !selectedSpe && (
                loading ? (
                    <div className="lb-spe-grid">
                        {[...Array(8)].map((_, i) => <div key={i} className="lb-skel" style={{ height: 170 }}></div>)}
                    </div>
                ) : categories.length === 0 ? emptyBlock('fas fa-folder-open', tr('Aucune spécialité disponible', 'No specialty available'))
                : (() => {
                    const cats = categories.filter(speMatches);
                    const showUnclassified = unclassified.length > 0 && speMatches(UNCLASSIFIED);
                    if (cats.length === 0 && !showUnclassified) return emptyBlock('fas fa-magnifying-glass', tr('Aucune spécialité trouvée', 'No specialty found'));
                    return (
                        <div className="lb-spe-grid">
                            {cats.map(cat => (
                                <SpeCard
                                    key={cat.id}
                                    cat={cat}
                                    examCount={exams.filter(e => String(e.category_id) === String(cat.id)).length}
                                    onClick={() => { setSelectedSpe({ cat }); resetFilters(); }}
                                />
                            ))}
                            {/* Carte "Non classés" pour les sujets sans category_id */}
                            {showUnclassified && (
                                <SpeCard
                                    cat={UNCLASSIFIED}
                                    examCount={unclassified.length}
                                    onClick={() => { setSelectedSpe({ cat: { id: null, name: tr('Non classés', 'Unclassified'), icon: 'fas fa-inbox' } }); resetFilters(); }}
                                />
                            )}
                        </div>
                    );
                })()
            )}

            {/* ═══ SUJETS : sujets d'une spécialité ═══ */}
            {tab === 'sujets' && selectedSpe && (() => {
                const { cat } = selectedSpe;
                const speExams = cat.id === null
                    ? unclassified
                    : exams.filter(e => String(e.category_id) === String(cat.id));
                const speFiltered = speExams.filter(e => {
                    if (search && !e.title?.toLowerCase().includes(search.toLowerCase())) return false;
                    if (filterNiveau && e.niveau !== filterNiveau) return false;
                    return true;
                });
                return (
                    <>
                        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 12 }}>
                            <button className="lb-pill light" onClick={() => { setSelectedSpe(null); resetFilters(); }}>
                                <i className="fas fa-arrow-left" style={{ fontSize: 11 }}></i> {tr('Toutes les spécialités', 'All specialties')}
                            </button>
                            <button className="lb-pill green" onClick={() => switchTab('enrich')}>
                                <i className="fas fa-plus"></i> {tr('Ajouter un sujet', 'Add a paper')}
                            </button>
                        </div>
                        <div className="lb-spe-hero">
                            <span className="ic"><i className={cat.icon || 'fas fa-graduation-cap'}></i></span>
                            <div style={{ flex: 1, minWidth: 0 }}>
                                <h2>{cat.name}</h2>
                                {cat.description && <p>{cat.description}</p>}
                                <small><i className="fas fa-file-lines" style={{ marginRight: 5 }}></i>
                                    {tr(`${speExams.length} sujet${speExams.length > 1 ? 's' : ''} disponible${speExams.length > 1 ? 's' : ''}`, `${speExams.length} paper${speExams.length > 1 ? 's' : ''} available`)}
                                </small>
                            </div>
                        </div>

                        {speFiltered.length === 0
                            ? emptyBlock('fas fa-file-lines', speExams.length === 0 ? tr('Aucun sujet pour cette spécialité.', 'No papers for this specialty.') : tr('Aucun résultat.', 'No results.'))
                            : (
                                <div className="lb-list">
                                    {speFiltered.map(exam => (
                                        <ExamCard key={exam.id} exam={exam} onCorrect={handleCorrect} onTake={setTakingExam} />
                                    ))}
                                </div>
                            )}
                    </>
                );
            })()}

            {/* ═══ GÉNÉRER DES ÉPREUVES ═══ */}
            {tab === 'generate' && (
                <GenerateTab
                    categories={categories}
                    generating={generating}
                    setGenerating={setGenerating}
                    generateResult={generateResult}
                    setGenerateResult={setGenerateResult}
                />
            )}

            {/* ═══ ENRICHIR LA BANQUE ═══ */}
            {tab === 'enrich' && (
                <EnrichTab categories={categories} onSuccess={() => { refreshExams(); switchTab('sujets'); }} />
            )}

            {/* ═══ OBTENIR UNE CORRECTION ═══ */}
            {tab === 'correct' && (
                <CorrectTab categories={categories} />
            )}

            {/* ── Exam Taker ── */}
            {takingExam && (
                <LibExamTaker exam={takingExam} onClose={() => setTakingExam(null)} />
            )}

            {/* ── Correction Modal ── */}
            {correctionModal && (
                <Modal title={`${tr('Correction', 'Solution')} : ${correctionModal.exam.title}`} onClose={() => setCorrectionModal(null)} wide>
                    {correctionModal.loading ? (
                        <div style={{ textAlign: 'center', padding: 40, color: C.muted }}>
                            <i className="fas fa-spinner fa-spin" style={{ fontSize: 28, marginBottom: 12, color: TEAL }}></i>
                            <p style={{ fontSize: 14 }}>{t('library.correction_loading')}</p>
                            <p style={{ fontSize: 12, color: '#9aa7a3' }}>{t('library.correction_wait')}</p>
                        </div>
                    ) : (
                        <>
                            <Markdown text={correctionModal.correction} />
                            {/* TTS button */}
                            <div style={{ marginTop: 20, borderTop: `1px solid ${C.line}`, paddingTop: 16 }}>
                                <SpeakButton text={correctionModal.correction} />
                            </div>
                        </>
                    )}
                </Modal>
            )}
        </PageShell>
    );
}

// ══════════════════════════════════════════════════════════════════════════════
// TAB: GENERER DES EPREUVES
// ══════════════════════════════════════════════════════════════════════════════
function GenerateTab({ categories, generating, setGenerating, generateResult, setGenerateResult }) {
    const { t } = useLang();
    const { user } = useAuth();
    const [form, setForm] = useState({ matiere: '', filiere: user?.filiere || '', niveau: user?.niveau || '' });
    const set = (k, v) => setForm(p => ({ ...p, [k]: v }));
    const [savedExercises, setSavedExercises] = useState([]);
    const [loadingSaved, setLoadingSaved] = useState(true);
    const [viewingSaved, setViewingSaved] = useState(null);

    useEffect(() => {
        api.get('/api/exams/generated')
            .then(r => setSavedExercises(r.data?.exercises || []))
            .catch(() => {})
            .finally(() => setLoadingSaved(false));
    }, []);

    const handleGenerate = async () => {
        if (!form.matiere.trim()) { toast.error(tr('Veuillez entrer une matière.', 'Please enter a subject.')); return; }
        setGenerating(true);
        setGenerateResult(null);
        try {
            const r = await api.post('/api/exams/generate-exercises', form);
            setGenerateResult(r.data.exercise);
            if (r.data.id) {
                setSavedExercises(prev => [{ id: r.data.id, matiere: form.matiere, filiere: form.filiere, niveau: form.niveau, content: r.data.exercise, created_at: new Date().toISOString() }, ...prev]);
            }
        } catch {
            toast.error(tr('Erreur lors de la génération.', 'Error during generation.'));
        } finally {
            setGenerating(false);
        }
    };

    const handleDeleteSaved = async (id) => {
        if (!window.confirm(tr('Supprimer cette épreuve ?', 'Delete this paper?'))) return;
        try {
            await api.delete(`/api/exams/generated/${id}`);
            setSavedExercises(prev => prev.filter(e => e.id !== id));
            if (viewingSaved?.id === id) setViewingSaved(null);
            toast.success(tr('Épreuve supprimée.', 'Paper deleted.'));
        } catch {
            toast.error(tr('Erreur lors de la suppression.', 'Error during deletion.'));
        }
    };

    return (
        <div>
            <div style={{ background: 'white', borderRadius: 22, padding: 'clamp(18px, 4vw, 28px)', border: `1px solid ${C.line}`, boxShadow: '0 8px 24px rgba(20,60,50,.07)', marginBottom: 24 }}>
                <h3 style={{ fontSize: 16, fontWeight: 700, color: NAVY, marginBottom: 16 }}>
                    <i className="fas fa-magic" style={{ color: TEAL, marginRight: 8 }}></i>
                    {t('library.gen_title')}
                </h3>
                <p style={{ fontSize: 13, color: '#6b7280', marginBottom: 20 }}>
                    {t('library.gen_desc')}
                </p>

                <div className="lb-form3" style={{ marginBottom: 20 }}>
                    <div>
                        <label style={labelStyle}>{t('library.subject')} *</label>
                        <input value={form.matiere} onChange={e => set('matiere', e.target.value)}
                            placeholder={tr('Ex: Comptabilite Generale', 'E.g. General Accounting')} style={inputStyle} />
                    </div>
                    <div>
                        <label style={labelStyle}>{t('library.field')}</label>
                        <input value={form.filiere} onChange={e => set('filiere', e.target.value)}
                            placeholder={tr('Ex: Comptabilite & Gestion (Specialite)', 'E.g. Accounting & Management (Specialty)')} style={inputStyle} />
                    </div>
                    <div>
                        <label style={labelStyle}>{t('library.level')}</label>
                        <select value={form.niveau} onChange={e => set('niveau', e.target.value)} style={{ ...inputStyle, cursor: 'pointer' }}>
                            <option value="">{t('library.choose')}</option>
                            {NIVEAUX.map(n => <option key={n} value={n}>{n}</option>)}
                        </select>
                    </div>
                </div>

                <button onClick={handleGenerate} disabled={generating} style={{
                    padding: '12px 28px', borderRadius: 10, border: 'none',
                    background: generating ? '#d1d5db' : `linear-gradient(135deg, ${TEAL}, #14A06F)`,
                    color: 'white', fontWeight: 700, fontSize: 14, cursor: generating ? 'not-allowed' : 'pointer',
                    fontFamily: 'inherit', boxShadow: generating ? 'none' : '0 4px 12px rgba(12,107,79,0.35)',
                }}>
                    {generating ? (
                        <><i className="fas fa-spinner fa-spin" style={{ marginRight: 8 }}></i>{t('library.generating')}</>
                    ) : (
                        <><i className="fas fa-magic" style={{ marginRight: 8 }}></i>{t('library.generate_btn')}</>
                    )}
                </button>
            </div>

            {generateResult && (
                <div style={{ background: 'white', borderRadius: 22, padding: 'clamp(18px, 4vw, 28px)', border: `1px solid ${C.line}`, boxShadow: '0 8px 24px rgba(20,60,50,.07)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, flexWrap: 'wrap', gap: 10 }}>
                        <h3 style={{ fontSize: 16, fontWeight: 700, color: NAVY }}>
                            <i className="fas fa-file-alt" style={{ color: TEAL, marginRight: 8 }}></i>
                            {t('library.generated')}
                        </h3>
                        <div style={{ display: 'flex', gap: 8 }}>
                            <SpeakButton text={generateResult} />
                            <button onClick={() => {
                                navigator.clipboard.writeText(generateResult);
                                toast.success(tr('Copie dans le presse-papiers !', 'Copied to clipboard!'));
                            }} style={{
                                padding: '8px 16px', borderRadius: 8, border: `1.5px solid ${NAVY}`,
                                background: 'white', color: NAVY, fontSize: 12, fontWeight: 600,
                                cursor: 'pointer', fontFamily: 'inherit',
                            }}>
                                <i className="fas fa-copy" style={{ marginRight: 5 }}></i>{t('library.copy')}
                            </button>
                        </div>
                    </div>
                    <Markdown text={generateResult} />
                </div>
            )}

            {/* Viewing a saved exercise */}
            {viewingSaved && (
                <div style={{ background: 'white', borderRadius: 22, padding: 'clamp(18px, 4vw, 28px)', border: `2px solid ${TEAL}30`, marginBottom: 24 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, flexWrap: 'wrap', gap: 10 }}>
                        <h3 style={{ fontSize: 16, fontWeight: 700, color: NAVY, margin: 0 }}>
                            <i className="fas fa-file-alt" style={{ color: TEAL, marginRight: 8 }}></i>
                            {viewingSaved.matiere} {viewingSaved.niveau ? `— ${viewingSaved.niveau}` : ''}
                        </h3>
                        <div style={{ display: 'flex', gap: 8 }}>
                            <SpeakButton text={viewingSaved.content} />
                            <button onClick={() => { navigator.clipboard.writeText(viewingSaved.content); toast.success(tr('Copié !', 'Copied!')); }}
                                style={{ padding: '8px 16px', borderRadius: 8, border: `1.5px solid ${NAVY}`, background: 'white', color: NAVY, fontSize: 12, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' }}>
                                <i className="fas fa-copy" style={{ marginRight: 5 }}></i>{tr('Copier', 'Copy')}
                            </button>
                            <button onClick={() => setViewingSaved(null)}
                                style={{ padding: '8px 16px', borderRadius: 8, border: '1.5px solid #e5e7eb', background: 'white', color: '#6b7280', fontSize: 12, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' }}>
                                {tr('Fermer', 'Close')}
                            </button>
                        </div>
                    </div>
                    <Markdown text={viewingSaved.content} />
                </div>
            )}

            {/* Saved exercises history */}
            {savedExercises.length > 0 && (
                <div style={{ background: 'white', borderRadius: 22, padding: 'clamp(18px, 4vw, 28px)', border: `1px solid ${C.line}`, boxShadow: '0 8px 24px rgba(20,60,50,.07)', marginTop: 24 }}>
                    <h3 style={{ fontSize: 16, fontWeight: 700, color: NAVY, marginBottom: 16 }}>
                        <i className="fas fa-history" style={{ color: TEAL, marginRight: 8 }}></i>
                        {tr('Épreuves générées', 'Generated papers')} ({savedExercises.length})
                    </h3>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                        {savedExercises.map(ex => (
                            <div key={ex.id} style={{
                                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                                padding: '12px 16px', borderRadius: 10, border: '1px solid #f0f0f0',
                                background: viewingSaved?.id === ex.id ? C.mint50 : '#fafafa',
                                gap: 12, flexWrap: 'wrap',
                            }}>
                                <div style={{ flex: 1, minWidth: 200 }}>
                                    <div style={{ fontSize: 14, fontWeight: 700, color: NAVY }}>{ex.matiere}</div>
                                    <div style={{ fontSize: 12, color: '#6b7280', marginTop: 2 }}>
                                        {[ex.filiere, ex.niveau].filter(Boolean).join(' — ')}
                                        {ex.created_at && ` • ${new Date(ex.created_at).toLocaleDateString(isEn() ? 'en-GB' : 'fr-FR')}`}
                                    </div>
                                </div>
                                <div style={{ display: 'flex', gap: 8 }}>
                                    <button onClick={() => setViewingSaved(viewingSaved?.id === ex.id ? null : ex)}
                                        style={{ padding: '6px 14px', borderRadius: 8, border: `1.5px solid ${TEAL}`, background: viewingSaved?.id === ex.id ? TEAL : 'white', color: viewingSaved?.id === ex.id ? 'white' : TEAL, fontSize: 12, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' }}>
                                        <i className={`fas fa-${viewingSaved?.id === ex.id ? 'times' : 'eye'}`} style={{ marginRight: 4 }}></i>
                                        {viewingSaved?.id === ex.id ? tr('Fermer', 'Close') : tr('Voir', 'View')}
                                    </button>
                                    <button onClick={() => handleDeleteSaved(ex.id)}
                                        style={{ padding: '6px 12px', borderRadius: 8, border: '1.5px solid #fecaca', background: '#fef2f2', color: '#ef4444', fontSize: 12, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' }}>
                                        <i className="fas fa-trash"></i>
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {!loadingSaved && savedExercises.length === 0 && !generateResult && (
                <div style={{ textAlign: 'center', padding: '40px 20px', color: '#9ca3af' }}>
                    <i className="fas fa-lightbulb" style={{ fontSize: 32, marginBottom: 12, color: '#e5e7eb' }}></i>
                    <p style={{ fontSize: 13, fontWeight: 600, color: '#6b7280' }}>{tr('Aucune épreuve générée pour le moment', 'No generated papers yet')}</p>
                    <p style={{ fontSize: 12 }}>{tr('Remplissez le formulaire ci-dessus pour générer votre première épreuve.', 'Fill in the form above to generate your first paper.')}</p>
                </div>
            )}
        </div>
    );
}

// ══════════════════════════════════════════════════════════════════════════════
// TAB: ENRICHIR LA BANQUE
// ══════════════════════════════════════════════════════════════════════════════
function EnrichTab({ categories, onSuccess }) {
    const { t } = useLang();
    const { user } = useAuth();
    const [form, setForm] = useState({
        title: '', matiere: '', filiere: user?.filiere || '', niveau: user?.niveau || '', annee: '', category_id: '', file: null,
    });
    const [submitting, setSubmitting] = useState(false);
    const set = (k, v) => setForm(p => ({ ...p, [k]: v }));

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!form.title || !form.matiere || !form.filiere || !form.niveau || !form.annee || !form.file) {
            toast.error(tr('Veuillez remplir tous les champs obligatoires.', 'Please fill in all required fields.'));
            return;
        }
        setSubmitting(true);
        try {
            const fd = new FormData();
            Object.entries(form).forEach(([k, v]) => { if (v) fd.append(k, v); });
            await api.post('/api/exams/upload', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
            toast.success(tr('Sujet soumis avec succes !', 'Paper submitted successfully!'));
            onSuccess();
        } catch (err) {
            toast.error(err.response?.data?.message || tr('Erreur lors de la soumission.', 'Error during submission.'));
        } finally {
            setSubmitting(false);
        }
    };

    const ANNEES = Array.from({ length: 12 }, (_, i) => String(2024 - i));

    return (
        <div style={{ background: 'white', borderRadius: 22, padding: 'clamp(18px, 4vw, 28px)', border: `1px solid ${C.line}`, boxShadow: '0 8px 24px rgba(20,60,50,.07)', maxWidth: 640 }}>
            <h3 style={{ fontSize: 16, fontWeight: 700, color: NAVY, marginBottom: 6 }}>
                <i className="fas fa-plus-circle" style={{ color: TEAL, marginRight: 8 }}></i>
                {t('library.enrich_title')}
            </h3>
            <p style={{ fontSize: 13, color: '#6b7280', marginBottom: 20 }}>
                {t('library.enrich_desc')}
            </p>

            <form onSubmit={handleSubmit}>
                <div style={{ marginBottom: 14 }}>
                    <label style={labelStyle}>{t('library.title_label')} *</label>
                    <input value={form.title} onChange={e => set('title', e.target.value)}
                        placeholder={tr('Ex: Examen BTS Comptabilite 2024', 'E.g. HND Accounting exam 2024')} style={inputStyle} />
                </div>
                <div style={{ marginBottom: 14 }}>
                    <label style={labelStyle}>{tr('Spécialité *', 'Specialty *')}</label>
                    <select value={form.category_id} onChange={e => {
                        const cat = categories.find(c => String(c.id) === e.target.value);
                        set('category_id', e.target.value);
                        if (cat) set('filiere', cat.name);
                    }} style={{ ...inputStyle, cursor: 'pointer' }}>
                        <option value="">{tr('Sélectionnez la spécialité', 'Select the specialty')}</option>
                        {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginBottom: 14 }}>
                    <div>
                        <label style={labelStyle}>{t('library.subject')} *</label>
                        <input value={form.matiere} onChange={e => set('matiere', e.target.value)}
                            placeholder={tr('Ex: Comptabilité Générale', 'E.g. General Accounting')} style={inputStyle} />
                    </div>
                    <div>
                        <label style={labelStyle}>{t('library.level')} *</label>
                        <select value={form.niveau} onChange={e => set('niveau', e.target.value)} style={{ ...inputStyle, cursor: 'pointer' }}>
                            <option value="">{t('library.choose')}</option>
                            {NIVEAUX.map(n => <option key={n} value={n}>{n}</option>)}
                        </select>
                    </div>
                </div>
                <div style={{ marginBottom: 14 }}>
                    <label style={labelStyle}>{t('library.year')} *</label>
                    <select value={form.annee} onChange={e => set('annee', e.target.value)} style={{ ...inputStyle, cursor: 'pointer' }}>
                        <option value="">{t('library.choose')}</option>
                        {ANNEES.map(a => <option key={a} value={a}>{a}</option>)}
                    </select>
                </div>
                <div style={{ marginBottom: 20 }}>
                    <label style={labelStyle}>{t('library.file_label')} *</label>
                    <label style={{
                        display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                        gap: 8, padding: '22px', border: `2px dashed ${form.file ? TEAL : '#d1d5db'}`,
                        borderRadius: 12, cursor: 'pointer', background: form.file ? C.mint50 : '#fafafa',
                    }}>
                        <i className="fas fa-cloud-upload-alt" style={{ fontSize: 28, color: form.file ? TEAL : '#9ca3af' }}></i>
                        {form.file
                            ? <span style={{ fontSize: 13, color: TEAL, fontWeight: 600 }}>{form.file.name}</span>
                            : <span style={{ fontSize: 13, color: '#374151' }}>{t('library.click_choose')}</span>
                        }
                        <input type="file" accept=".pdf,.doc,.docx" style={{ display: 'none' }}
                            onChange={e => set('file', e.target.files?.[0] || null)} />
                    </label>
                </div>
                <button type="submit" disabled={submitting} style={{
                    padding: '12px 28px', borderRadius: 10, border: 'none',
                    background: submitting ? '#d1d5db' : `linear-gradient(135deg, ${TEAL}, #14A06F)`,
                    color: 'white', fontWeight: 700, fontSize: 14, cursor: submitting ? 'not-allowed' : 'pointer',
                    fontFamily: 'inherit',
                }}>
                    {submitting ? <><i className="fas fa-spinner fa-spin" style={{ marginRight: 8 }}></i>{t('library.sending')}</>
                        : <><i className="fas fa-paper-plane" style={{ marginRight: 8 }}></i>{t('library.submit_btn')}</>}
                </button>
            </form>
        </div>
    );
}

// ══════════════════════════════════════════════════════════════════════════════
// TAB: OBTENIR UNE CORRECTION
// ══════════════════════════════════════════════════════════════════════════════
function CorrectTab({ categories }) {
    const { t } = useLang();
    const { user } = useAuth();
    const [inputMode, setInputMode] = useState('paste'); // 'paste' or 'upload'
    const [content, setContent] = useState('');
    const [uploadFile, setUploadFile] = useState(null);
    const [form, setForm] = useState({ title: '', matiere: '', filiere: user?.filiere || '', niveau: user?.niveau || '', category_id: '' });
    const [correction, setCorrection] = useState(null);
    const [loading, setLoading] = useState(false);
    const fileRef = useRef(null);
    const set = (k, v) => setForm(p => ({ ...p, [k]: v }));

    const handleSubmit = async () => {
        if (inputMode === 'paste' && !content.trim()) { toast.error(tr('Veuillez coller le contenu de l\'epreuve.', 'Please paste the content of the paper.')); return; }
        if (inputMode === 'upload' && !uploadFile) { toast.error(tr('Veuillez charger un fichier (PDF ou image).', 'Please upload a file (PDF or image).')); return; }
        if (!form.matiere.trim()) { toast.error(tr('Veuillez entrer la matiere.', 'Please enter the subject.')); return; }
        setLoading(true);
        setCorrection(null);
        try {
            let r;
            if (inputMode === 'upload' && uploadFile) {
                const fd = new FormData();
                fd.append('file', uploadFile);
                fd.append('title', form.title || `Epreuve ${form.matiere} ${new Date().getFullYear()}`);
                fd.append('matiere', form.matiere);
                fd.append('filiere', form.filiere || 'General');
                fd.append('niveau', form.niveau || 'BTS');
                if (form.category_id) fd.append('category_id', form.category_id);
                r = await api.post('/api/exams/upload-and-correct', fd, {
                    headers: { 'Content-Type': 'multipart/form-data' },
                });
            } else {
                r = await api.post('/api/exams/submit-and-correct', {
                    title: form.title || `Epreuve ${form.matiere} ${new Date().getFullYear()}`,
                    matiere: form.matiere,
                    filiere: form.filiere || 'General',
                    niveau: form.niveau || 'BTS',
                    content,
                    category_id: form.category_id || null,
                });
            }
            setCorrection(r.data.correction);
            toast.success(tr('Epreuve enregistree et corrigee !', 'Paper saved and marked!'));
            api.post('/api/course-progress', {
                type: form.niveau?.startsWith('BTS') ? 'bts_exam' : 'ue_course',
                subject: form.matiere,
                title: form.title || `Epreuve ${form.matiere}`,
                score: 0,
                course_completed: true,
                quiz_completed: false,
            }).catch(() => {});
        } catch {
            toast.error(tr('Erreur lors de la correction.', 'Error during marking.'));
        } finally {
            setLoading(false);
        }
    };

    return (
        <div>
            <div style={{ background: 'white', borderRadius: 22, padding: 'clamp(18px, 4vw, 28px)', border: `1px solid ${C.line}`, boxShadow: '0 8px 24px rgba(20,60,50,.07)', marginBottom: 24 }}>
                <h3 style={{ fontSize: 16, fontWeight: 700, color: NAVY, marginBottom: 6 }}>
                    <i className="fas fa-check-double" style={{ color: TEAL, marginRight: 8 }}></i>
                    {t('library.correct_title')}
                </h3>
                <p style={{ fontSize: 13, color: '#6b7280', marginBottom: 20 }}>
                    {tr("Collez le contenu d'une epreuve ou chargez un fichier (PDF, image) pour obtenir une correction detaillee par l'IA.", 'Paste the content of a paper or upload a file (PDF, image) to get a detailed AI solution.')}
                </p>

                {/* Mode toggle: paste or upload */}
                <div style={{ display: 'flex', gap: 8, marginBottom: 20 }}>
                    {[
                        { key: 'paste', icon: 'fas fa-paste', label: tr('Coller le texte', 'Paste text') },
                        { key: 'upload', icon: 'fas fa-upload', label: tr('Charger un fichier', 'Upload a file') },
                    ].map(m => (
                        <button key={m.key} onClick={() => setInputMode(m.key)} style={{
                            padding: '10px 20px', borderRadius: 10,
                            border: inputMode === m.key ? `2px solid ${TEAL}` : '1.5px solid #e5e7eb',
                            background: inputMode === m.key ? C.mint : 'white',
                            color: inputMode === m.key ? TEAL : '#6b7280',
                            fontSize: 13, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit',
                            display: 'flex', alignItems: 'center', gap: 8,
                        }}>
                            <i className={m.icon}></i>{m.label}
                        </button>
                    ))}
                </div>

                <div className="lb-form3" style={{ marginBottom: 16 }}>
                    <div>
                        <label style={labelStyle}>{t('library.title_field')}</label>
                        <input value={form.title} onChange={e => set('title', e.target.value)}
                            placeholder={tr('Ex: Examen Reseaux 2024', 'E.g. Networks exam 2024')} style={inputStyle} />
                    </div>
                    <div>
                        <label style={labelStyle}>{t('library.subject')} *</label>
                        <input value={form.matiere} onChange={e => set('matiere', e.target.value)}
                            placeholder={tr('Ex: Reseaux Informatiques', 'E.g. Computer Networks')} style={inputStyle} />
                    </div>
                    <div>
                        <label style={labelStyle}>{t('library.level')}</label>
                        <select value={form.niveau} onChange={e => set('niveau', e.target.value)} style={{ ...inputStyle, cursor: 'pointer' }}>
                            <option value="">{t('library.choose')}</option>
                            {NIVEAUX.map(n => <option key={n} value={n}>{n}</option>)}
                        </select>
                    </div>
                </div>

                {inputMode === 'paste' ? (
                    <div style={{ marginBottom: 16 }}>
                        <label style={labelStyle}>{t('library.content_label')} *</label>
                        <textarea value={content} onChange={e => setContent(e.target.value)}
                            placeholder={t('library.content_placeholder')}
                            rows={10}
                            style={{ ...inputStyle, resize: 'vertical', minHeight: 180, lineHeight: 1.6, fontSize: 13 }}
                        />
                    </div>
                ) : (
                    <div style={{ marginBottom: 16 }}>
                        <label style={labelStyle}>{tr('Fichier (PDF, image) *', 'File (PDF, image) *')}</label>
                        <div
                            onClick={() => fileRef.current?.click()}
                            style={{
                                border: `2px dashed ${uploadFile ? TEAL : '#d1d5db'}`,
                                borderRadius: 12, padding: '32px 20px', textAlign: 'center',
                                background: uploadFile ? C.mint50 : '#f9fafb',
                                cursor: 'pointer', transition: 'all .2s',
                            }}
                        >
                            <input ref={fileRef} type="file" accept=".pdf,.jpg,.jpeg,.png,.webp"
                                style={{ display: 'none' }}
                                onChange={e => setUploadFile(e.target.files?.[0] || null)}
                            />
                            {uploadFile ? (
                                <div>
                                    <i className="fas fa-file-check" style={{ fontSize: 28, color: TEAL, marginBottom: 8, display: 'block' }}></i>
                                    <div style={{ fontSize: 14, fontWeight: 600, color: NAVY }}>{uploadFile.name}</div>
                                    <div style={{ fontSize: 12, color: '#9ca3af', marginTop: 4 }}>
                                        {(uploadFile.size / 1024 / 1024).toFixed(2)} MB - {tr('Cliquez pour changer', 'Click to change')}
                                    </div>
                                </div>
                            ) : (
                                <div>
                                    <i className="fas fa-cloud-upload-alt" style={{ fontSize: 28, color: '#9ca3af', marginBottom: 8, display: 'block' }}></i>
                                    <div style={{ fontSize: 14, fontWeight: 600, color: '#6b7280' }}>{tr('Cliquez pour charger une epreuve', 'Click to upload a paper')}</div>
                                    <div style={{ fontSize: 12, color: '#9ca3af', marginTop: 4 }}>PDF, JPG, PNG (max 10 MB)</div>
                                </div>
                            )}
                        </div>
                    </div>
                )}

                <button onClick={handleSubmit} disabled={loading} style={{
                    padding: '12px 28px', borderRadius: 10, border: 'none',
                    background: loading ? '#d1d5db' : `linear-gradient(135deg, ${TEAL}, #14A06F)`,
                    color: 'white', fontWeight: 700, fontSize: 14, cursor: loading ? 'not-allowed' : 'pointer',
                    fontFamily: 'inherit', boxShadow: loading ? 'none' : '0 4px 12px rgba(12,107,79,0.35)',
                }}>
                    {loading ? (
                        <><i className="fas fa-spinner fa-spin" style={{ marginRight: 8 }}></i>{t('library.correcting')}</>
                    ) : (
                        <><i className="fas fa-check-double" style={{ marginRight: 8 }}></i>{t('library.correct_btn')}</>
                    )}
                </button>
            </div>

            {correction && (
                <div style={{ background: 'white', borderRadius: 22, padding: 'clamp(18px, 4vw, 28px)', border: `1px solid ${C.line}`, boxShadow: '0 8px 24px rgba(20,60,50,.07)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, flexWrap: 'wrap', gap: 10 }}>
                        <h3 style={{ fontSize: 16, fontWeight: 700, color: NAVY }}>
                            <i className="fas fa-check-circle" style={{ color: '#10b981', marginRight: 8 }}></i>
                            {t('library.correction_detail')}
                        </h3>
                        <div style={{ display: 'flex', gap: 8 }}>
                            <SpeakButton text={correction} />
                            <button onClick={() => { navigator.clipboard.writeText(correction); toast.success(tr('Copie !', 'Copied!')); }}
                                style={{
                                    padding: '8px 16px', borderRadius: 8, border: `1.5px solid ${NAVY}`,
                                    background: 'white', color: NAVY, fontSize: 12, fontWeight: 600,
                                    cursor: 'pointer', fontFamily: 'inherit',
                                }}>
                                <i className="fas fa-copy" style={{ marginRight: 5 }}></i>{t('library.copy')}
                            </button>
                        </div>
                    </div>
                    <Markdown text={correction} />
                </div>
            )}
        </div>
    );
}


// ══════════════════════════════════════════════════════════════════════════════
// SPEAK BUTTON (Text-to-Speech)
// ══════════════════════════════════════════════════════════════════════════════
function SpeakButton({ text }) {
    const { t } = useLang();
    const [speaking, setSpeaking] = useState(false);
    const utterRef = useRef(null);

    const toggle = () => {
        if (speaking) {
            window.speechSynthesis.cancel();
            setSpeaking(false);
            return;
        }
        // Strip markdown
        const clean = (text || '')
            .replace(/#{1,3}\s/g, '')
            .replace(/\*\*(.*?)\*\*/g, '$1')
            .replace(/\*(.*?)\*/g, '$1')
            .replace(/`[^`]+`/g, '')
            .replace(/[-*]\s/g, '')
            .replace(/\d+\.\s/g, '');

        const utter = new SpeechSynthesisUtterance(clean);
        utter.lang = isEn() ? 'en-GB' : 'fr-FR';
        utter.rate = 0.9;
        utter.onend = () => setSpeaking(false);
        utter.onerror = () => setSpeaking(false);
        utterRef.current = utter;
        window.speechSynthesis.speak(utter);
        setSpeaking(true);
    };

    return (
        <button onClick={toggle} style={{
            padding: '8px 16px', borderRadius: 8, border: `1.5px solid ${speaking ? '#ef4444' : TEAL}`,
            background: speaking ? '#fef2f2' : C.mint50, color: speaking ? '#ef4444' : TEAL,
            fontSize: 12, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit',
            display: 'flex', alignItems: 'center', gap: 5,
        }}>
            <i className={`fas fa-${speaking ? 'stop' : 'volume-up'}`}></i>
            {speaking ? t('library.stop') : t('library.read')}
        </button>
    );
}
