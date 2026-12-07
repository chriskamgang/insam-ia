import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useState, useEffect, useRef, useCallback } from 'react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import api from '../api';
import { C, GRADIENT, PageShell, PageTop, Card, Chip, PrimaryButton, IconBubble } from '../components/v2/ui';
import Markdown, { markdownToHtml } from '../components/v2/Markdown';
import { tr, isEn } from '../i18n';

// Révision d'un cours (nouvelle charte blanc / vert du 26/11/2026) :
// chapitres + progression, onglets Cours / Quiz / Audio / Vidéo, assistant IA repliable,
// vérification du syllabus (admin / enseignant uniquement).

const MANAGER_ROLES = ['admin', 'enseignant'];
const didUnavailable = () => tr("L'avatar vidéo n'est pas encore disponible.", 'The video avatar is not available yet.');

const escHtml = s => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const crCSS = `
@keyframes cr-spin { to { transform: rotate(360deg); } }
@keyframes eq1{0%,100%{transform:scaleY(.3)}50%{transform:scaleY(1)}}
@keyframes eq2{0%,100%{transform:scaleY(.6)}50%{transform:scaleY(.2)}}
@keyframes eq3{0%,100%{transform:scaleY(.2)}50%{transform:scaleY(.9)}}
@keyframes eq4{0%,100%{transform:scaleY(.8)}50%{transform:scaleY(.3)}}
@keyframes eq5{0%,100%{transform:scaleY(.4)}50%{transform:scaleY(1)}}

.cr-ptitle { display:-webkit-box; -webkit-line-clamp:1; -webkit-box-orient:vertical; overflow:hidden; overflow-wrap:anywhere; }
.cr-more { display:none; width:40px; height:40px; border-radius:50%; border:0; background:#fff; box-shadow:0 4px 12px rgba(20,60,50,.10); cursor:pointer; color:${C.text}; font-size:16px; align-items:center; justify-content:center; }
.cr-menu-bg { position:fixed; inset:0; z-index:39; }
.cr-menu { position:absolute; right:0; top:48px; z-index:40; width:250px; background:#fff; border-radius:18px; padding:8px; box-shadow:0 18px 40px rgba(20,60,50,.16); text-align:left; }
.cr-menu button { width:100%; display:flex; align-items:center; gap:12px; padding:11px 10px; border:0; background:none; border-radius:10px; font:inherit; font-size:14px; font-weight:600; color:${C.text}; cursor:pointer; text-align:left; }
.cr-menu button:hover { background:${C.mint}; }
.cr-menu button:disabled { opacity:.55; cursor:wait; }
.cr-menu button i { width:20px; color:${C.green700}; }

.cr-hero { padding:18px 20px; margin-bottom:18px; display:flex; align-items:center; gap:16px; flex-wrap:wrap; }
.cr-hero-tx { flex:1; min-width:200px; }
.cr-hero-tx h2 { margin:0; font-size:20px; font-weight:800; color:${C.text}; line-height:1.25; }
.cr-hero-tx p { margin:4px 0 0; font-size:13px; color:${C.muted}; }
.cr-badges { display:flex; gap:6px; flex-wrap:wrap; margin-top:8px; }
.cr-badge { display:inline-flex; align-items:center; gap:5px; font-size:12px; font-weight:700; padding:4px 10px; border-radius:999px; background:${C.mint}; color:${C.green700}; }
.cr-badge.solid { background:${C.green500}; color:#fff; }
.cr-actions { display:flex; gap:8px; flex-wrap:wrap; }
.cr-btn { display:inline-flex; align-items:center; justify-content:center; gap:8px; height:40px; padding:0 14px; border-radius:12px; border:1px solid ${C.line}; background:#fff; color:${C.text}; font:inherit; font-size:13.5px; font-weight:700; cursor:pointer; white-space:nowrap; transition:background .15s, border-color .15s; }
.cr-btn i { color:${C.green700}; }
.cr-btn:hover:not(:disabled) { border-color:${C.mintBorder}; background:${C.mint50}; }
.cr-btn:disabled { opacity:.55; cursor:not-allowed; }
.cr-btn.on { background:${C.mint}; border-color:${C.mintBorder}; color:${C.green700}; }
.cr-btn.primary { background:${GRADIENT}; color:#fff; border:0; box-shadow:0 8px 18px rgba(12,107,79,.22); }
.cr-btn.primary i { color:#fff; }
.cr-btn.primary:disabled { background:#DDE5E2; box-shadow:none; color:#fff; }
.cr-btn.danger { background:#E5484D; border:0; color:#fff; }
.cr-btn.danger i { color:#fff; }
/* Survol : les boutons verts/rouges gardent leur couleur (avant : fond presque blanc, texte blanc invisible). */
.cr-btn.primary:hover:not(:disabled) { background:${GRADIENT}; border:0; color:#fff; filter:brightness(1.1); }
.cr-btn.danger:hover:not(:disabled) { background:#D63B40; border:0; color:#fff; }

.cr-grid { display:grid; grid-template-columns:minmax(0,1fr); gap:18px; align-items:start; }
.cr-grid.has-side { grid-template-columns:240px minmax(0,1fr); }
.cr-grid.has-assist { grid-template-columns:minmax(0,1fr) 340px; }
.cr-grid.has-side.has-assist { grid-template-columns:240px minmax(0,1fr) 340px; }

.cr-side { position:sticky; top:86px; max-height:calc(100vh - 110px); overflow-y:auto; padding:16px 12px; }
.cr-side-head { width:100%; display:flex; align-items:center; gap:10px; background:none; border:0; padding:0 4px; font:inherit; cursor:default; text-align:left; color:${C.text}; }
.cr-side-head b { flex:1; font-size:15px; font-weight:800; }
.cr-side-head small { font-size:12px; font-weight:700; color:${C.green700}; }
.cr-side-head .chev { display:none; color:${C.muted}; font-size:12px; transition:transform .2s; }
.cr-side.open .cr-side-head .chev { transform:rotate(180deg); }
.cr-prog { height:6px; background:#E8EFEC; border-radius:6px; overflow:hidden; margin:10px 4px 12px; }
.cr-prog > div { height:100%; background:${GRADIENT}; border-radius:6px; transition:width .4s ease; }
.cr-chap { display:flex; align-items:flex-start; gap:10px; width:100%; text-align:left; padding:9px 10px; border-radius:12px; border:0; background:none; cursor:pointer; font:inherit; color:${C.body}; margin-bottom:2px; }
.cr-chap:hover { background:${C.mint50}; }
.cr-chap.on { background:${C.mint}; color:${C.green900}; }
.cr-chap-n { width:24px; height:24px; border-radius:50%; flex-shrink:0; display:flex; align-items:center; justify-content:center; font-size:11px; font-weight:800; background:#EEF3F1; color:${C.muted}; }
.cr-chap.on .cr-chap-n { background:#fff; color:${C.green700}; }
.cr-chap.done .cr-chap-n { background:${C.green500}; color:#fff; }
.cr-chap-t { flex:1; font-size:13.5px; line-height:1.4; font-weight:600; padding-top:2px; }

.cr-main { min-width:0; scroll-margin-top:90px; }
.cr-tabs { display:flex; gap:8px; overflow-x:auto; padding-bottom:4px; margin-bottom:14px; scrollbar-width:none; }
.cr-tabs::-webkit-scrollbar { display:none; }
.cr-panel { padding:28px 32px; }
.cr-chap-head { display:flex; align-items:center; gap:14px; margin-bottom:20px; padding-bottom:16px; border-bottom:1px solid ${C.line}; flex-wrap:wrap; }
.cr-h { margin:0; font-size:20px; font-weight:800; color:${C.text}; padding-left:12px; border-left:4px solid ${C.green700}; line-height:1.3; }
.cr-sub { margin:4px 0 0 16px; font-size:12.5px; color:${C.muted}; }
.cr-count { font-size:12px; font-weight:700; color:${C.muted}; background:#EEF3F1; padding:4px 10px; border-radius:999px; }
.cr-course .md { font-size:15.5px; line-height:1.8; }
.cr-course .md p { margin:0 0 14px; }
.cr-course .md h3 { font-size:18px; margin:26px 0 10px; padding-left:12px; border-left:4px solid ${C.green700}; }
.cr-course .md h4 { font-size:16px; margin:20px 0 8px; color:${C.green900}; }
.cr-course .md h5, .cr-course .md h6 { font-size:15px; margin:16px 0 6px; color:${C.green700}; }
.cr-course .md li { margin:5px 0; }
.cr-report .md { font-size:14px; }
.cr-report .md h3 { padding-left:10px; border-left:4px solid ${C.green700}; }
.cr-pdf { width:100%; height:78vh; border:0; border-radius:22px; background:#fff; display:block; box-shadow:0 8px 24px rgba(20,60,50,.07); }
.cr-center { text-align:center; padding:56px 24px; }
.cr-center h3 { margin:14px 0 6px; font-size:17px; font-weight:800; color:${C.text}; }
.cr-center p { margin:0 auto; max-width:420px; font-size:13.5px; line-height:1.6; color:${C.muted}; }
.cr-spinner { width:46px; height:46px; border:3px solid ${C.line}; border-top-color:${C.green700}; border-radius:50%; margin:0 auto; animation:cr-spin .8s linear infinite; }
.cr-label { font-size:11px; font-weight:700; color:${C.muted}; text-transform:uppercase; letter-spacing:.5px; display:block; margin-bottom:6px; }
.cr-select, .cr-textarea { width:100%; border-radius:14px; border:1.5px solid ${C.line}; background:${C.mint50}; font:inherit; font-size:14px; color:${C.text}; outline:none; box-sizing:border-box; }
.cr-select { height:44px; padding:0 12px; }
.cr-textarea { padding:14px 16px; line-height:1.6; resize:vertical; }
.cr-select:focus, .cr-textarea:focus { border-color:${C.green500}; background:#fff; }
.cr-note { padding:11px 14px; border-radius:14px; font-size:13px; line-height:1.6; }
.cr-note.info { background:${C.mint50}; border:1px solid ${C.mintBorder}; color:${C.green900}; }
.cr-note.warn { background:#FFF7E6; border:1px solid #F5D9A0; color:#7A4B00; }
.cr-note.err { background:#FDECEC; border:1px solid #F6C2C2; color:#9B1C1C; }
.cr-note.ok { background:${C.mint}; border:1px solid ${C.mintBorder}; color:${C.green900}; font-weight:700; }
.cr-nav { display:flex; justify-content:space-between; gap:10px; margin-top:16px; }
.cr-sep { border:0; border-top:1px solid ${C.line}; margin:28px 0; }

.cr-quiz-q { margin-bottom:16px; padding:16px; border-radius:18px; background:${C.mint50}; border:1px solid ${C.line}; }
.cr-quiz-q > p { font-size:14.5px; font-weight:700; color:${C.text}; margin:0 0 12px; line-height:1.5; }
.cr-opt { display:flex; align-items:center; gap:10px; width:100%; padding:11px 14px; border-radius:14px; text-align:left; font:inherit; font-size:14px; transition:all .15s; margin-bottom:6px; }
.cr-opt-l { width:26px; height:26px; border-radius:50%; display:flex; align-items:center; justify-content:center; font-size:12px; font-weight:800; flex-shrink:0; }

.cr-player { border-radius:22px; background:${GRADIENT}; padding:28px 24px 24px; color:#fff; text-align:center; margin-bottom:18px; box-shadow:0 12px 28px rgba(12,107,79,.25); }
.cr-player-ic { width:72px; height:72px; border-radius:50%; background:rgba(255,255,255,.18); border:2px solid rgba(255,255,255,.4); display:flex; align-items:center; justify-content:center; margin:0 auto 14px; position:relative; }
.cr-player .cr-btn { background:#fff; color:${C.green900}; border:0; }
.cr-player .cr-btn.ghost { background:rgba(255,255,255,.16); color:#fff; border:1px solid rgba(255,255,255,.35); }
.cr-player .cr-btn.ghost i { color:#fff; }
.cr-player .cr-btn.danger { background:#E5484D; color:#fff; }

.cr-assist { position:sticky; top:86px; height:calc(100vh - 110px); min-height:420px; display:flex; flex-direction:column; overflow:hidden; }
.cr-assist:not(.open) { display:none; }
.cr-assist-head { display:flex; align-items:center; gap:12px; padding:14px 16px; border-bottom:1px solid ${C.line}; }
.cr-assist-head b { display:block; font-size:15px; font-weight:800; color:${C.text}; }
.cr-assist-head small { display:block; font-size:12px; color:${C.muted}; }
.cr-icon-btn { width:34px; height:34px; border-radius:50%; border:0; background:${C.mint}; color:${C.green700}; cursor:pointer; display:inline-flex; align-items:center; justify-content:center; flex-shrink:0; }
.cr-msgs { flex:1; overflow-y:auto; padding:14px; }
.cr-msg { display:flex; margin-bottom:12px; }
.cr-msg.user { justify-content:flex-end; }
.cr-msg-av { width:28px; height:28px; border-radius:9px; flex-shrink:0; margin-right:8px; margin-top:2px; background:${C.mint}; color:${C.green700}; display:flex; align-items:center; justify-content:center; font-size:12px; }
.cr-bubble { max-width:88%; padding:10px 14px; font-size:13.5px; line-height:1.6; }
.cr-msg.user .cr-bubble { background:${C.green700}; color:#fff; border-radius:16px 16px 4px 16px; white-space:pre-wrap; }
.cr-msg.bot .cr-bubble { background:${C.mint50}; color:${C.body}; border:1px solid ${C.line}; border-radius:16px 16px 16px 4px; }
.cr-msg.bot .md { font-size:13.5px; }
.cr-msg.sys .cr-bubble { color:${C.muted}; font-style:italic; background:#F4F7F6; border-radius:16px; }
.cr-quick { display:flex; gap:6px; flex-wrap:wrap; padding:6px 14px; }
.cr-quick button { font:inherit; font-size:12px; font-weight:600; padding:6px 11px; border-radius:999px; border:1px solid ${C.mintBorder}; background:#fff; color:${C.green700}; cursor:pointer; white-space:nowrap; }
.cr-quick button:disabled { opacity:.55; cursor:wait; }
.cr-input { display:flex; gap:8px; align-items:flex-end; padding:10px 14px 12px; border-top:1px solid ${C.line}; background:#fff; }
.cr-input textarea { flex:1; border:1.5px solid ${C.line}; border-radius:14px; padding:10px 12px; font:inherit; font-size:14px; outline:none; resize:none; line-height:1.5; max-height:96px; color:${C.text}; background:${C.mint50}; }
.cr-input textarea:focus { border-color:${C.green500}; background:#fff; }
.cr-send { width:42px; height:42px; border-radius:14px; border:0; background:${GRADIENT}; color:#fff; cursor:pointer; flex-shrink:0; font-size:15px; }
.cr-send:disabled { background:#DDE5E2; cursor:not-allowed; }
.cr-fab, .cr-backdrop { display:none; }

.cr-modal-bg { position:fixed; inset:0; background:rgba(10,30,25,.5); z-index:1000; display:flex; align-items:center; justify-content:center; padding:16px; }
.cr-modal { background:#fff; border-radius:26px; width:100%; max-width:800px; max-height:90vh; display:flex; flex-direction:column; box-shadow:0 24px 70px rgba(10,40,30,.25); font-family:'Inter','Segoe UI',sans-serif; }
.cr-modal-head { padding:18px 24px 14px; border-bottom:1px solid ${C.line}; display:flex; align-items:center; gap:14px; flex-shrink:0; flex-wrap:wrap; }
.cr-modal-body { flex:1; overflow-y:auto; padding:22px 24px; }
.cr-steps { display:flex; gap:6px; align-items:center; }
.cr-step-n { width:24px; height:24px; border-radius:50%; font-size:11px; font-weight:800; display:flex; align-items:center; justify-content:center; }
.cr-modal-foot { display:flex; gap:10px; margin-top:20px; justify-content:flex-end; flex-wrap:wrap; }

@media(max-width:1180px){
  .cr-grid.has-side.has-assist { grid-template-columns:210px minmax(0,1fr) 300px; }
  .cr-grid.has-assist { grid-template-columns:minmax(0,1fr) 300px; }
  .cr-panel { padding:24px 22px; }
}
@media(max-width:760px){
  .cr-more { display:inline-flex; }
  .cr-actions { display:none; }
  .cr-grid, .cr-grid.has-side, .cr-grid.has-assist, .cr-grid.has-side.has-assist { grid-template-columns:minmax(0,1fr); gap:14px; }
  .cr-side { position:static; max-height:none; padding:14px 12px; }
  .cr-side-head { cursor:pointer; }
  .cr-side-head .chev { display:inline-block; }
  .cr-side .cr-prog { margin-bottom:0; }
  .cr-side-list { display:none; margin-top:12px; }
  .cr-side.open .cr-side-list { display:block; }
  .cr-hero { padding:14px 16px; margin-bottom:14px; }
  .cr-hero-tx h2 { font-size:17px; }
  .cr-panel { padding:20px 16px; }
  .cr-h { font-size:18px; }
  .cr-pdf { height:70vh; border-radius:18px; }
  .cr-assist { position:fixed; left:0; right:0; bottom:0; top:12vh; height:auto; min-height:0; z-index:81; border-radius:24px 24px 0 0 !important; }
  .cr-input { padding-bottom:calc(12px + env(safe-area-inset-bottom)); }
  .cr-backdrop.open { display:block; position:fixed; inset:0; background:rgba(10,30,25,.45); z-index:80; }
  .cr-fab { display:inline-flex; align-items:center; gap:8px; position:fixed; right:16px; bottom:100px; z-index:61; height:48px; padding:0 18px; border-radius:999px; border:0; background:${GRADIENT}; color:#fff; font:inherit; font-size:14px; font-weight:700; box-shadow:0 10px 24px rgba(12,107,79,.3); cursor:pointer; }
  .cr-steps .lbl { display:none; }
  .cr-modal-head { padding:14px 16px; }
  .cr-modal-body { padding:16px; }
  .cr-modal-foot .cr-btn { flex:1; }
}
`;

// Sections qui ne sont pas des chapitres (vue d'ensemble, objectifs, introduction, conclusion…) :
// lecture seule, pas d'exercices ni de quiz (demande de Chris, 03/12/2026).
export const isOverview = (t = '') => !/chapitre|chapter/i.test(t) && /vue d.ensemble|overview|objectifs?|objectives?|learning outcomes?|sommaire|^\s*(?:table of )?contents\s*$|plan du cours|course (?:plan|outline)|pr[ée]requis|prerequisites?|^\s*introduction\s*$/i.test(t);

// Pas de nom d'enseignant dans le cours affiche (demande de Chris, 03/12/2026) : les supports importes
// portent parfois « Mme X » dans le titre ou une ligne « Enseignante : … ».
const stripTeacher = (md = '') => md.replace(/^[ \t>*_-]*(?:\*\*|__)?\s*(?:enseignant|enseignante|professeur|formateur|formatrice|teacher|lecturer|instructor|tutor|professor|trainer)s?\s*(?:\*\*|__)?\s*:.*$/gimu, '').replace(/\n{3,}/g, '\n\n');
const cleanDocTitle = (t = '') => t.replace(/\s*[/•-]*\s*(?:[a-z]{2,4}\s?\d{3}\s*\/\s*)?(?:Mme|Mlle|Mrs|Miss|Prof|M\.|Mr|Dr|Pr)\.?\s+\S+.*$/iu, '').replace(/\s*\/\s*[A-ZÀ-Ý-]{3,}\s*$/u, '').replace(/\s{2,}[A-ZÀ-Ý-]{3,}\s*$/u, '').replace(/^[•\s]+/u, '').trim() || t;

export default function CourseRevision() {
    const { docId } = useParams();
    const [params] = useSearchParams();
    const goTo = useNavigate();
    // « Exercices » ouvre les exercices du chapitre en cours (cahier des charges 5.4 / 5.5, 30/11/2026).
    const openExercises = () => {
        const ch = selectedChapter || chapters[activeChapterIdx] || chapters[0];
        const q = new URLSearchParams({ c: String(activeChapterIdx || 0) });
        if (ch?.title) q.set('t', ch.title);
        if (params.get('ue')) q.set('ue', params.get('ue'));
        goTo(`/parcours/exercices/${docId}?${q.toString()}`);
    };
    const { user } = useAuth();
    const canManage = MANAGER_ROLES.includes(user?.role);
    const msgsRef = useRef(null);
    const inputRef = useRef(null);
    const mainRef = useRef(null);
    const prevChapterIdx = useRef(0);

    // ?ue= : identifiant de l'UE (parcours) ou, sur les anciennes adresses, son nom.
    const ueParam = params.get('ue') || '';
    const ueId = /^\d+$/.test(ueParam) ? Number(ueParam) : null;
    const ueName = ueId ? '' : ueParam;
    const title = params.get('title') || ueName || tr('Cours', 'Course');
    const filePath = params.get('file') || '';
    const categoryId = params.get('cat') || '';
    const initialTab = params.get('tab') || 'course';

    const [courseDoc, setCourseDoc] = useState(null);
    const [docLoading, setDocLoading] = useState(true);
    const [generatedCourse, setGeneratedCourse] = useState(null);
    const [courseGenerating, setCourseGenerating] = useState(false);
    const [messages, setMessages] = useState([]);
    const [input, setInput] = useState('');
    const [loading, setLoading] = useState(false);
    const [summaryLoading, setSummaryLoading] = useState(false);

    // Mise en page : assistant (ouvert par défaut sur grand écran), liste des chapitres (mobile), menu "⋯"
    const [assistOpen, setAssistOpen] = useState(() => (typeof window === 'undefined' ? true : window.innerWidth > 760));
    const [chaptersOpen, setChaptersOpen] = useState(false);
    const [menuOpen, setMenuOpen] = useState(false);

    // Quiz state
    const [quizQuestions, setQuizQuestions] = useState(null);
    const [quizAnswers, setQuizAnswers] = useState({});
    const [quizSubmitted, setQuizSubmitted] = useState(false);
    const [quizLoading, setQuizLoading] = useState(false);

    // Exercises state
    const [exerciseLoading, setExerciseLoading] = useState(false);

    // Right panel mode: 'course' | 'quiz' | 'audio' | 'video'
    const [rightPanel, setRightPanel] = useState(initialTab === 'audio' ? 'audio' : initialTab === 'video' ? 'video' : 'course');

    // "Lu et compris" state — persisted per doc in localStorage
    const luKey = `lu_${docId}`;
    const [luEtCompris, setLuEtCompris] = useState(() => {
        try { return localStorage.getItem(luKey) === 'true'; } catch { return false; }
    });

    // Per-chapter "Lu et compris" — persisted in localStorage
    const chapLuKey = `chlu_${docId}`;
    const [chaptersLu, setChaptersLu] = useState(() => {
        try { return JSON.parse(localStorage.getItem(chapLuKey) || '{}'); } catch { return {}; }
    });

    // Active chapter index for navigation
    const [activeChapterIdx, setActiveChapterIdx] = useState(() => Math.max(0, Number(params.get('c')) || 0));

    // Category videos for Video tab
    const [categoryVideos, setCategoryVideos] = useState([]);
    const [, setVideosLoading] = useState(false);

    // TTS state for Audio tab
    const [ttsPlaying, setTtsPlaying] = useState(false);
    const [ttsLoading, setTtsLoading] = useState(false);
    const [ttsSupported] = useState(() => typeof window !== 'undefined' && 'speechSynthesis' in window);
    const utteranceRef = useRef(null);
    const ttsChunksRef = useRef([]);
    const ttsChunkIdxRef = useRef(0);
    const ttsKeepAliveRef = useRef(null);
    const audioElRef = useRef(null);
    const audioSessionRef = useRef(0);

    // AI-generated audio script
    const [audioScript, setAudioScript] = useState(null);
    const [audioScriptLoading, setAudioScriptLoading] = useState(false);

    // AI-generated video slides
    const [videoSlides, setVideoSlides] = useState(null);
    const [videoSlidesLoading, setVideoSlidesLoading] = useState(false);
    const [slideIndex, setSlideIndex] = useState(0);
    const [slideAutoplay, setSlideAutoplay] = useState(false);
    const slideTimerRef = useRef(null);

    // Selected chapter for audio/video generation
    const [selectedChapter, setSelectedChapter] = useState(null);
    const [quizChapterTitle, setQuizChapterTitle] = useState('');

    // D-ID Professor video
    const [profVideoUrl, setProfVideoUrl] = useState(null);
    const [profVideoLoading, setProfVideoLoading] = useState(false);
    const [profVideoScript, setProfVideoScript] = useState('');
    const [profVideoError, setProfVideoError] = useState(null);
    const profPollRef = useRef(null);

    // Syllabus verification modal
    const [showVerifyModal, setShowVerifyModal] = useState(false);
    const [verifyStep, setVerifyStep] = useState(1); // 1=input, 2=report, 3=enrich
    const [syllabusText, setSyllabusText] = useState('');
    const [verifyReport, setVerifyReport] = useState(null);
    const [verifyLoading, setVerifyLoading] = useState(false);
    const [extraContent, setExtraContent] = useState('');
    const [organizeLoading, setOrganizeLoading] = useState(false);
    const [savingCourse, setSavingCourse] = useState(false);
    const [savedSuccess, setSavedSuccess] = useState(false);

    // Fetch document content on mount
    useEffect(() => {
        setDocLoading(true);
        api.get(`/api/academic/documents/${docId}`)
            .then(res => {
                const raw = res.data.document || res.data.data || res.data;
                const doc = raw ? { ...raw, title: res.data.ue_nom || cleanDocTitle(raw.title), content: raw.content ? stripTeacher(raw.content) : raw.content } : raw;
                setCourseDoc(doc);
                // Auto-generate full course from syllabus if no PDF
                if (doc && !doc.file_path && doc.content) {
                    generateFullCourse(doc);
                }
            })
            .catch(err => {
                toast.error(err.response?.data?.message || tr('Impossible de charger ce cours.', 'Unable to load this course.'));
            })
            .finally(() => setDocLoading(false));
    }, [docId]);

    const markLuEtCompris = () => {
        setLuEtCompris(true);
        try { localStorage.setItem(luKey, 'true'); } catch {}
    };

    const markChapterLu = (idx) => {
        const updated = { ...chaptersLu, [idx]: true };
        setChaptersLu(updated);
        try { localStorage.setItem(chapLuKey, JSON.stringify(updated)); } catch {}
        // If all chapters done → mark whole doc as lu
        if (chapters.length > 0 && Object.keys(updated).length >= chapters.length) {
            markLuEtCompris();
        }
        // « Terminer ce chapitre » : enregistre en base (programme de revision, 03/12/2026).
        const ch = chapters[idx];
        if (ch?.title && user?.category_id) {
            api.post('/api/academic/chapters/read', { document_id: Number(docId), chapter_title: ch.title.slice(0, 255), chapter_index: idx, total: chapters.length })
                .then(r => { if (r.data.course_completed) toast.success(tr('Bravo ! Vous avez terminé tout ce cours.', 'Well done! You have finished this whole course.')); else if (!isOverview(ch.title)) toast.success(tr('Chapitre terminé. Place aux exercices !', 'Chapter finished. Time for the exercises!')); })
                .catch(() => {});
        }
    };

    const openVerifyModal = () => {
        if (!canManage) return;
        setShowVerifyModal(true);
        setVerifyStep(1);
    };

    const runVerification = async () => {
        if (!syllabusText.trim()) return;
        setVerifyLoading(true);
        try {
            const res = await api.post('/api/exams/verify-syllabus', {
                syllabus: syllabusText,
                support: courseDoc?.content || generatedCourse || '',
                course_title: courseDoc?.title || title,
            });
            setVerifyReport(res.data.result || '');
            setVerifyStep(2);
        } catch (err) {
            const msg = err.response?.data?.message || tr('Erreur lors de la vérification. Veuillez réessayer.', 'Error during verification. Please try again.');
            toast.error(msg);
            setVerifyReport(msg);
            setVerifyStep(2);
        } finally {
            setVerifyLoading(false);
        }
    };

    const downloadReportPdf = () => {
        const courseTitle = escHtml(courseDoc?.title || title);
        const html = `<!DOCTYPE html>
<html lang="${isEn() ? 'en' : 'fr'}">
<head>
<meta charset="UTF-8">
<title>${tr('Rapport de conformité', 'Compliance report')} — ${courseTitle}</title>
<style>
  body { font-family: 'Inter', 'Segoe UI', sans-serif; max-width: 800px; margin: 40px auto; color: ${C.text}; line-height: 1.7; }
  h1 { color: ${C.green900}; font-size: 22px; border-bottom: 3px solid ${C.green700}; padding-bottom: 10px; }
  h2, h3 { color: ${C.text}; font-size: 17px; margin-top: 28px; border-left: 4px solid ${C.green700}; padding-left: 10px; }
  h4, h5, h6 { color: ${C.green900}; font-size: 14px; margin-top: 18px; }
  table { width: 100%; border-collapse: collapse; margin: 16px 0; font-size: 13px; }
  th { background: ${C.green700}; color: white; padding: 8px 12px; text-align: left; }
  td { padding: 7px 12px; border-bottom: 1px solid ${C.line}; }
  tr:nth-child(even) td { background: ${C.mint50}; }
  strong { color: ${C.text}; }
  code { background: ${C.mint}; padding: 2px 6px; border-radius: 3px; font-size: 12px; }
  .meta { color: ${C.muted}; font-size: 12px; margin-bottom: 24px; }
  @media print { body { margin: 20px; } }
</style>
</head>
<body>
<h1>${tr('Rapport de conformité du syllabus', 'Syllabus compliance report')}</h1>
<p class="meta">${tr('Cours', 'Course')} : <strong>${courseTitle}</strong> &nbsp;|&nbsp; ${tr('Généré le', 'Generated on')} ${new Date().toLocaleDateString(isEn() ? 'en-GB' : 'fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
${markdownToHtml(verifyReport || '')}
</body>
</html>`;
        const w = window.open('', '_blank');
        if (!w) { toast.error(tr("Autorisez les fenêtres pop-up pour télécharger le rapport.", 'Allow pop-ups to download the report.')); return; }
        w.document.write(html);
        w.document.close();
        setTimeout(() => w.print(), 500);
    };

    const organizeAndSave = async () => {
        if (!syllabusText.trim()) return;
        if (!canManage) {
            toast.error(tr('Seuls les administrateurs et les enseignants peuvent enregistrer le cours.', 'Only administrators and teachers can save the course.'));
            return;
        }
        setOrganizeLoading(true);
        try {
            const res = await api.post('/api/exams/organize-course', {
                course_title: courseDoc?.title || title,
                syllabus: syllabusText,
                original_content: courseDoc?.content || '',
                extra_content: extraContent,
                filiere: ueName,
            });
            const organized = res.data.content || '';
            // Save to DB
            setSavingCourse(true);
            await api.post(`/api/documents/${docId}/save-content`, { content: organized });
            setSavedSuccess(true);
            toast.success(tr('Cours organisé et enregistré.', 'Course organised and saved.'));
            // Refresh the generated course view
            setGeneratedCourse(organized);
            setTimeout(() => {
                setShowVerifyModal(false);
                setSavedSuccess(false);
                setVerifyStep(1);
                setSyllabusText('');
                setVerifyReport(null);
                setExtraContent('');
            }, 2000);
        } catch (err) {
            toast.error(err.response?.data?.message || tr("Erreur lors de l'organisation. Veuillez réessayer.", 'Error while organising the course. Please try again.'));
        } finally {
            setOrganizeLoading(false);
            setSavingCourse(false);
        }
    };

    const generateProfessorVideo = async (chapter) => {
        const ch = chapter || selectedChapter || chapters[0];
        if (!ch || profVideoLoading) return;
        setProfVideoLoading(true);
        setProfVideoError(null);
        setProfVideoUrl(null);
        setProfVideoScript('');
        try {
            const res = await api.post('/api/d-id/create-talk', {
                chapter_title: ch.title,
                chapter_content: ch.content,
                course_title: courseDoc?.title || title,
                filiere: ueName,
            });
            const talkId = res.data.talk_id;
            if (!talkId) throw new Error('no talk id');
            setProfVideoScript(res.data.script || '');
            // Poll for completion
            clearInterval(profPollRef.current);
            let attempts = 0;
            profPollRef.current = setInterval(async () => {
                attempts++;
                if (attempts > 80) { // ~4min max
                    clearInterval(profPollRef.current);
                    setProfVideoLoading(false);
                    setProfVideoError(tr('La vidéo prend trop de temps à être générée. Réessayez plus tard.', 'The video is taking too long to generate. Please try again later.'));
                    return;
                }
                try {
                    const check = await api.get(`/api/d-id/talk-status/${talkId}`);
                    if (check.data.status === 'done' && check.data.video_url) {
                        clearInterval(profPollRef.current);
                        setProfVideoUrl(check.data.video_url);
                        setProfVideoLoading(false);
                    } else if (check.data.status === 'error') {
                        clearInterval(profPollRef.current);
                        setProfVideoLoading(false);
                        setProfVideoError(tr('Erreur lors de la génération de la vidéo.', 'Error while generating the video.'));
                    }
                } catch (err) {
                    // Route absente : inutile de continuer à interroger le serveur
                    if (err.response?.status === 404) {
                        clearInterval(profPollRef.current);
                        setProfVideoLoading(false);
                        setProfVideoError(didUnavailable());
                        toast.error(didUnavailable());
                    }
                    // sinon : on continue d'interroger
                }
            }, 3000);
        } catch (err) {
            setProfVideoLoading(false);
            const status = err.response?.status;
            const serverMsg = err.response?.data?.message || err.response?.data?.error;
            const msg = (!status || status === 404 || status === 405 || status >= 500 || !serverMsg) ? didUnavailable() : serverMsg;
            setProfVideoError(msg);
            toast.error(msg);
        }
    };

    // Cleanup poll + speech on unmount
    useEffect(() => () => {
        clearInterval(profPollRef.current);
        clearInterval(ttsKeepAliveRef.current);
        if (typeof window !== 'undefined' && 'speechSynthesis' in window) window.speechSynthesis.cancel();
    }, []);

    const fetchCategoryVideos = useCallback(() => {
        if (!categoryId || categoryVideos.length > 0) return;
        setVideosLoading(true);
        api.get(`/api/public/categories/${categoryId}`)
            .then(res => {
                const videos = res.data.videos || res.data.data?.videos || [];
                setCategoryVideos(videos);
            })
            .catch(() => {})
            .finally(() => setVideosLoading(false));
    }, [categoryId, categoryVideos.length]);

    const stopTTS = () => {
        audioSessionRef.current += 1; // annule une lecture serveur en cours
        if (audioElRef.current) { audioElRef.current.pause(); audioElRef.current = null; }
        if (ttsSupported) window.speechSynthesis.cancel();
        clearInterval(ttsKeepAliveRef.current);
        ttsChunksRef.current = [];
        ttsChunkIdxRef.current = 0;
        setTtsPlaying(false);
    };

    // Split text into ~200-char sentence chunks (Chrome TTS bug fix)
    const splitTTSChunks = (text) => {
        const clean = text.replace(/[#*`_~]/g, '').replace(/\n+/g, ' ').trim();
        // Split on sentence boundaries
        const sentences = clean.match(/[^.!?]+[.!?]+\s*/g) || [clean];
        const chunks = [];
        let current = '';
        for (const s of sentences) {
            if ((current + s).length > 200) {
                if (current.trim()) chunks.push(current.trim());
                current = s;
            } else {
                current += s;
            }
        }
        if (current.trim()) chunks.push(current.trim());
        return chunks.length ? chunks : [clean.substring(0, 200)];
    };

    const speakChunks = (chunks, idx) => {
        if (idx >= chunks.length) {
            clearInterval(ttsKeepAliveRef.current);
            setTtsPlaying(false);
            return;
        }
        const utter = new window.SpeechSynthesisUtterance(chunks[idx]);
        utter.lang = isEn() ? 'en-GB' : 'fr-FR';
        utter.rate = 0.92;
        utter.pitch = 1.05;
        utter.onend = () => {
            ttsChunkIdxRef.current = idx + 1;
            speakChunks(chunks, idx + 1);
        };
        utter.onerror = () => {
            ttsChunkIdxRef.current = idx + 1;
            speakChunks(chunks, idx + 1);
        };
        utteranceRef.current = utter;
        window.speechSynthesis.speak(utter);
    };

    // Lit un texte à voix haute (script audio ou narration d'une diapositive)
    const speakText = (text) => {
        if (!ttsSupported || !text) return;
        window.speechSynthesis.cancel();
        clearInterval(ttsKeepAliveRef.current);
        const chunks = splitTTSChunks(text);
        ttsChunksRef.current = chunks;
        ttsChunkIdxRef.current = 0;
        setTtsPlaying(true);
        // Chrome keep-alive: pause/resume every 10s to prevent auto-stop
        ttsKeepAliveRef.current = setInterval(() => {
            if (window.speechSynthesis.speaking) {
                window.speechSynthesis.pause();
                window.speechSynthesis.resume();
            }
        }, 10000);
        speakChunks(chunks, 0);
    };

    // Parse chapters from markdown content
    const parseChapters = useCallback((content) => {
        if (!content) return [];
        const lines = content.split('\n');
        const clean = (l) => l.replace(/^#+\s*/, '').replace(/\*\*|__/g, '').trim();
        // Niveau des chapitres (28/11/2026) : le premier niveau de titre present au moins 2 fois
        // (un titre # unique = titre du document). Les sous-titres restent dans le texte du chapitre,
        // sinon un chapitre suivi directement d'un sous-titre s'affichait vide.
        const counts = [1, 2, 3].map(n => lines.filter(l => new RegExp(`^#{${n}} `).test(l)).length);
        const level = [1, 2, 3].find((n, i) => counts[i] >= 2) || [1, 2, 3].find((n, i) => counts[i] >= 1) || 0;
        const chapters = [];
        let current = { title: '', content: '' };
        for (const line of lines) {
            const m = line.match(/^(#{1,6}) /);
            if (m && m[1].length === level) {
                chapters.push(current);
                current = { title: clean(line), content: '' };
            } else if (m && m[1].length < level) {
                current.content += '';            // titre du document : deja affiche ailleurs
            } else {
                current.content += line + '\n';
            }
        }
        chapters.push(current);
        // Texte avant le premier chapitre : « Introduction » s'il contient quelque chose.
        const hasText = (c) => c.content.replace(/[-\s*_]/g, '').length > 0;
        const intro = chapters.shift();
        if (intro && hasText(intro)) chapters.unshift({ ...intro, title: 'Introduction' });
        for (let i = chapters.length - 1; i >= 0; i--) {
            if (!chapters[i].title) chapters.splice(i, 1);
        }
        // If no headings found, treat whole doc as one chapter
        if (chapters.length === 0 && content.trim()) {
            chapters.push({ title: courseDoc?.title || title, content });
        }
        return chapters;
    }, [courseDoc, title]);

    const chapters = parseChapters(generatedCourse || courseDoc?.content || '');

    // Lecture par chapitre enregistree en base : la page envoie sa liste de chapitres
    // (celle que voit l'etudiant) puis recupere les chapitres deja termines.
    const chapterTitles = chapters.map(c => c.title).join('\n');
    const contentReady = !!courseDoc && !docLoading && !courseGenerating && (!!courseDoc.file_path || !!generatedCourse || !courseDoc.content);
    useEffect(() => {
        if (!contentReady || !chapters.length || !user?.category_id) return;
        const titles = chapters.map(c => c.title.slice(0, 255));
        api.post('/api/academic/chapters/sync', { document_id: Number(docId), titles }).catch(() => {});
        api.get('/api/academic/chapters', { params: { document_id: Number(docId) } }).then(r => {
            const read = new Set((r.data.progress || []).filter(p => p.read).map(p => p.title));
            if (!read.size) return;
            setChaptersLu(prev => {
                const next = { ...prev };
                titles.forEach((t, i) => { if (read.has(t)) next[i] = true; });
                return next;
            });
        }).catch(() => {});
        if (activeChapterIdx >= chapters.length) setActiveChapterIdx(0);
        // ?t= : chapitre demande par son titre (synthese, « Comprendre cette question »).
        const wanted = params.get('t');
        if (wanted) { const i = titles.findIndex(t => t === wanted.slice(0, 255)); if (i >= 0) setActiveChapterIdx(i); }
    }, [contentReady, chapterTitles, docId]);

    // Sync selectedChapter with activeChapterIdx
    useEffect(() => {
        if (chapters.length > 0) {
            setSelectedChapter(chapters[activeChapterIdx] || chapters[0]);
        }
    }, [activeChapterIdx, chapters.length]);

    // Remonte en haut du contenu quand on change de chapitre
    useEffect(() => {
        if (prevChapterIdx.current === activeChapterIdx) return;
        prevChapterIdx.current = activeChapterIdx;
        mainRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, [activeChapterIdx]);

    const generateAIAudioScript = async (chapter) => {
        if (audioScriptLoading) return;
        const ch = chapter || selectedChapter || chapters[0];
        if (!ch) return;
        setAudioScriptLoading(true);
        setAudioScript(null);
        stopTTS();
        try {
            const res = await api.post('/api/course-ai/audio-script', {
                document_id: Number(docId),
                chapter_title: ch.title,
                chapter_content: ch.content,
                course_title: courseDoc?.title || title,
                filiere: ueName,
            });
            setAudioScript(res.data.script || '');
        } catch (err) {
            toast.error(err.response?.data?.message || tr('Erreur lors de la génération du script audio.', 'Error while generating the audio script.'));
            setAudioScript(tr('Erreur lors de la génération du script audio.', 'Error while generating the audio script.'));
        } finally {
            setAudioScriptLoading(false);
        }
    };

    // Morceaux de ~1 100 caracteres, coupes en fin de phrase (une requete courte par morceau).
    const splitServerChunks = (text) => {
        const clean = text.replace(/[#*`_~>|]/g, ' ').replace(/\s+/g, ' ').trim();
        const sentences = clean.match(/[^.!?…]+[.!?…]+\s*|[^.!?…]+$/g) || [clean];
        const out = [];
        let cur = '';
        for (const s of sentences) {
            if (cur && (cur + s).length > 1100) { out.push(cur.trim()); cur = ''; }
            cur += s;
        }
        if (cur.trim()) out.push(cur.trim());
        return out;
    };

    const fetchChunkAudio = (chunk) => api.post('/api/course-ai/tts', {
        document_id: Number(docId),
        chapter_title: (selectedChapter || chapters[0])?.title || 'Cours',
        text: chunk,
    }).then(r => r.data.url);

    const playServerAudio = async (text) => {
        const chunks = splitServerChunks(text);
        if (!chunks.length) return;
        stopTTS();
        const session = audioSessionRef.current;
        setTtsPlaying(true);
        setTtsLoading(true);
        let next = fetchChunkAudio(chunks[0]);
        try {
            for (let i = 0; i < chunks.length; i++) {
                const url = await next;
                if (session !== audioSessionRef.current) return;
                // Prepare le morceau suivant pendant la lecture de celui-ci.
                next = i + 1 < chunks.length ? fetchChunkAudio(chunks[i + 1]) : null;
                if (next) next.catch(() => {});
                setTtsLoading(false);
                await new Promise((resolve, reject) => {
                    const audio = new Audio(url);
                    audioElRef.current = audio;
                    audio.onended = resolve;
                    audio.onerror = () => reject(new Error('lecture'));
                    audio.play().catch(reject);
                });
                if (session !== audioSessionRef.current) return;
            }
        } catch (err) {
            if (session !== audioSessionRef.current) return;
            setTtsLoading(false);
            if (ttsSupported) {
                toast(tr("Voix du serveur indisponible : lecture avec la voix de l'appareil.", 'Server voice unavailable: playing with the device voice.'), { icon: 'ℹ️' });
                speakText(text);
                return;
            }
            toast.error(err.response?.data?.message || tr("La lecture audio a échoué. Réessayez.", 'Audio playback failed. Please try again.'));
        }
        if (session === audioSessionRef.current) { setTtsPlaying(false); setTtsLoading(false); audioElRef.current = null; }
    };

    const startAIAudio = () => {
        if (!audioScript) return;
        playServerAudio(audioScript);
    };

    const generateAIVideoSlides = async (chapter) => {
        if (videoSlidesLoading) return;
        const ch = chapter || selectedChapter || chapters[0];
        if (!ch) return;
        setVideoSlidesLoading(true);
        setVideoSlides(null);
        setSlideIndex(0);
        setSlideAutoplay(false);
        clearInterval(slideTimerRef.current);
        try {
            const res = await api.post('/api/course-ai/slides', {
                document_id: Number(docId),
                chapter_title: ch.title,
                chapter_content: ch.content,
                course_title: courseDoc?.title || title,
                filiere: ueName,
            });
            setVideoSlides(res.data.slides || []);
        } catch (err) {
            toast.error(err.response?.data?.message || tr('Impossible de générer le diaporama.', 'Unable to generate the slideshow.'));
            setVideoSlides([]);
        } finally {
            setVideoSlidesLoading(false);
        }
    };

    // Slide auto-advance
    useEffect(() => {
        if (slideAutoplay && videoSlides?.length) {
            slideTimerRef.current = setInterval(() => {
                setSlideIndex(i => {
                    if (i >= videoSlides.length - 1) { setSlideAutoplay(false); return i; }
                    return i + 1;
                });
            }, 9000);
        } else {
            clearInterval(slideTimerRef.current);
        }
        return () => clearInterval(slideTimerRef.current);
    }, [slideAutoplay, videoSlides]);

    // Stop TTS when leaving audio tab
    useEffect(() => {
        if (rightPanel !== 'audio') stopTTS();
        if (rightPanel === 'video') fetchCategoryVideos();
    }, [rightPanel]);

    const generateFullCourse = async (doc, refresh = false) => {
        setCourseGenerating(true);
        try {
            // Genere une seule fois puis enregistre (course_ai_cache) : instantane ensuite.
            const res = await api.post('/api/course-ai/course', {
                document_id: Number(docId),
                filiere: ueName,
                refresh,
            });
            setGeneratedCourse(stripTeacher(res.data.summary || ''));
        } catch (err) {
            toast.error(err.response?.data?.message || tr('La génération du cours a échoué.', 'Course generation failed.'));
            setGeneratedCourse(null);
        } finally {
            setCourseGenerating(false);
        }
    };

    // Auto-scroll chat (dans le panneau, sans faire défiler la page)
    useEffect(() => {
        const el = msgsRef.current;
        if (el) el.scrollTop = el.scrollHeight;
    }, [messages, loading, assistOpen]);

    const generateSummary = async () => {
        if (summaryLoading) return;
        setSummaryLoading(true);
        const docContent = courseDoc?.content || '';
        setMessages(prev => [...prev, { role: 'system', content: tr('Génération du résumé détaillé en cours…', 'Generating the detailed summary…') }]);
        try {
            const res = await api.post('/api/exams/summarize-course', {
                course_title: courseDoc?.title || title,
                course_content: docContent,
                filiere: ueName,
            });
            const summary = res.data.summary || tr('Résumé non disponible.', 'Summary not available.');
            setMessages(prev => [...prev.filter(m => m.role !== 'system'), { role: 'assistant', content: tr('**Résumé du cours :**', '**Course summary:**') + '\n\n' + summary }]);
        } catch {
            setMessages(prev => [...prev.filter(m => m.role !== 'system'), { role: 'assistant', content: tr('Erreur lors de la génération du résumé.', 'Error while generating the summary.') }]);
        } finally {
            setSummaryLoading(false);
        }
    };

    const sendMessage = async () => {
        const q = input.trim();
        if (!q || loading) return;
        setInput('');
        if (inputRef.current) inputRef.current.style.height = 'auto';
        setMessages(prev => [...prev, { role: 'user', content: q }]);
        setLoading(true);
        try {
            const docContent = courseDoc?.content || '';
            const context = messages
                .filter(m => m.role !== 'system')
                .slice(-6)
                .map(m => `${m.role === 'user' ? tr('Etudiant', 'Student') : tr('IA', 'AI')}: ${m.content}`)
                .join('\n\n');

            const res = await api.post('/api/chat', {
                message: isEn()
                    ? `Context: The student is revising the course "${courseDoc?.title || title}" (Unit: ${ueName}).\n\nCourse content:\n${docContent}\n\nPrevious conversation:\n${context}\n\nQuestion: ${q}\n\nAnswer in English in a pedagogical way. Use Markdown format.`
                    : `Contexte: L'etudiant revise le cours "${courseDoc?.title || title}" (UE: ${ueName}).\n\nContenu du cours:\n${docContent}\n\nConversation precedente:\n${context}\n\nQuestion: ${q}\n\nReponds de maniere pedagogique. Utilise le format Markdown.`,
            });
            const answer = res.data?.response || res.data?.message || res.data?.answer || tr('Pas de réponse.', 'No response.');
            setMessages(prev => [...prev, { role: 'assistant', content: answer }]);
        } catch {
            setMessages(prev => [...prev, { role: 'assistant', content: tr('Erreur de connexion. Réessayez.', 'Connection error. Please try again.') }]);
        } finally {
            setLoading(false);
            inputRef.current?.focus();
        }
    };

    const generateQuiz = async () => {
        if (quizLoading) return;
        setQuizLoading(true);
        setQuizQuestions(null);
        setQuizAnswers({});
        setQuizSubmitted(false);
        setRightPanel('quiz');
        try {
            // Quiz du chapitre en cours : toutes les notions (10 a 30 questions), enregistre en base.
            const ch = selectedChapter || chapters[activeChapterIdx] || chapters[0];
            const res = await api.post('/api/course-ai/quiz', {
                document_id: Number(docId),
                chapter_title: ch?.title || (courseDoc?.title || title),
                chapter_content: ch?.content || courseDoc?.content || '',
            });
            setQuizChapterTitle(ch?.title || '');
            setQuizQuestions(res.data.questions || []);
        } catch {
            setQuizQuestions([]);
        } finally {
            setQuizLoading(false);
        }
    };

    const generateExercises = async () => {
        if (exerciseLoading) return;
        setExerciseLoading(true);
        try {
            const res = await api.post('/api/exams/generate-exercises', {
                matiere: courseDoc?.title || title,
                filiere: ueName,
            });
            const exercise = res.data.exercise || tr('Aucun exercice généré.', 'No exercise generated.');
            setMessages(prev => [...prev, { role: 'assistant', content: tr("**Exercices générés par l'IA :**", '**AI-generated exercises:**') + '\n\n' + exercise }]);
            setRightPanel('course');
            setAssistOpen(true);
            toast.success(tr("Exercices ajoutés dans l'assistant.", 'Exercises added to the assistant.'));
        } catch (err) {
            toast.error(err.response?.data?.message || tr('Erreur lors de la génération des exercices.', 'Error while generating the exercises.'));
            setMessages(prev => [...prev, { role: 'assistant', content: tr('Erreur lors de la génération des exercices.', 'Error while generating the exercises.') }]);
        } finally {
            setExerciseLoading(false);
        }
    };

    const quizScore = () => {
        if (!quizQuestions?.length) return 0;
        let correct = 0;
        quizQuestions.forEach((q, i) => { if (quizAnswers[i] === q.correct) correct++; });
        return correct;
    };

    const pdfUrl = filePath
        ? `/api/exams/view-pdf?path=${encodeURIComponent(filePath)}#toolbar=0&navpanes=0`
        : (courseDoc?.file_path ? `/api/exams/view-pdf?path=${encodeURIComponent(courseDoc.file_path)}#toolbar=0&navpanes=0` : null);

    const docTitle = courseDoc?.title || title;
    const readCount = Object.keys(chaptersLu).length;
    const showSide = chapters.length > 1 && !(pdfUrl && rightPanel === 'course');
    const regenerate = () => { if (courseDoc) generateFullCourse(courseDoc, canManage); };

    // Changement de chapitre pendant le quiz : on charge le quiz de ce chapitre (instantane s'il existe deja).
    useEffect(() => {
        if (rightPanel === 'quiz' && selectedChapter && selectedChapter.title !== quizChapterTitle && !quizLoading) generateQuiz();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [selectedChapter]);

    const TABS = [
        { key: 'course', icon: 'fa-book-open', label: tr('Cours', 'Course') },
        { key: 'quiz', icon: 'fa-circle-question', label: 'Quiz' },
        { key: 'audio', icon: 'fa-headphones', label: 'Audio' },
        { key: 'video', icon: 'fa-circle-play', label: tr('Vidéo', 'Video') },
    ];

    const selectChapter = (e, after) => {
        const ch = chapters.find(c => c.title === e.target.value);
        setSelectedChapter(ch);
        if (after) after();
    };

    const chapterSelect = (after) => chapters.length > 1 && (
        <div style={{ marginBottom: 18 }}>
            <label className="cr-label" htmlFor="cr-chapter-select">{tr('Choisir un chapitre', 'Choose a chapter')}</label>
            <select id="cr-chapter-select" className="cr-select" value={selectedChapter?.title || ''} onChange={e => selectChapter(e, after)}>
                {chapters.map((ch, i) => <option key={i} value={ch.title}>{ch.title}</option>)}
            </select>
        </div>
    );

    const noChapterHint = (
        <div className="cr-note info" style={{ marginBottom: 16 }}>
            <i className="fas fa-circle-info" style={{ marginRight: 6 }} />
            {docLoading || courseGenerating
                ? tr('Le cours est en cours de préparation. Réessayez dans quelques secondes.', 'The course is being prepared. Try again in a few seconds.')
                : tr('Aucun contenu texte disponible pour générer cette leçon.', 'No text content available to generate this lesson.')}
        </div>
    );

    /* ───────────── Onglet Quiz ───────────── */
    const renderQuiz = () => {
        if (quizLoading || !quizQuestions) {
            return (
                <Card className="cr-panel">
                    <div className="cr-center">
                        <div className="cr-spinner" />
                        <h3>{tr('Préparation du quiz…', 'Preparing the quiz…')}</h3>
                        <p>{tr('Les questions sont générées à partir du contenu du cours.', 'The questions are generated from the course content.')}</p>
                    </div>
                </Card>
            );
        }
        const answered = Object.keys(quizAnswers).length;
        const score = quizScore();
        const good = score >= quizQuestions.length * 0.6;
        return (
            <Card className="cr-panel">
                <div className="cr-chap-head">
                    <div style={{ flex: 1, minWidth: 0 }}>
                        <h2 className="cr-h">Quiz — {quizChapterTitle || docTitle}</h2>
                    </div>
                    <button className="cr-btn" onClick={() => setRightPanel('course')}>
                        <i className="fas fa-book" /> {tr('Retour au cours', 'Back to course')}
                    </button>
                </div>

                {quizQuestions.length === 0 ? (
                    <div className="cr-center">
                        <IconBubble icon="fa-circle-exclamation" size={56} />
                        <h3>{tr('Impossible de générer le quiz', 'Unable to generate the quiz')}</h3>
                        <p>{tr('Réessayez dans un instant.', 'Try again in a moment.')}</p>
                        <button className="cr-btn primary" style={{ marginTop: 16 }} onClick={generateQuiz}>
                            <i className="fas fa-rotate-right" /> {tr('Réessayer', 'Try again')}
                        </button>
                    </div>
                ) : (
                    <>
                        {quizQuestions.map((q, qi) => (
                            <div key={qi} className="cr-quiz-q">
                                <p>{qi + 1}. {q.question}</p>
                                {q.options?.map((opt, oi) => {
                                    const selected = quizAnswers[qi] === oi;
                                    const isCorrect = oi === q.correct;
                                    let bg = '#fff', border = C.line, color = C.text, lBg = '#fff', lColor = C.muted;
                                    if (quizSubmitted) {
                                        if (isCorrect) { bg = C.mint; border = C.green500; color = C.green900; lBg = C.green500; lColor = '#fff'; }
                                        else if (selected) { bg = '#FDECEC'; border = '#F09A9A'; color = '#9B1C1C'; lBg = '#E5484D'; lColor = '#fff'; }
                                    } else if (selected) {
                                        bg = C.mint; border = C.green700; color = C.green900; lBg = C.green700; lColor = '#fff';
                                    }
                                    return (
                                        <button key={oi} className="cr-opt"
                                            onClick={() => { if (!quizSubmitted) setQuizAnswers(p => ({ ...p, [qi]: oi })); }}
                                            style={{ border: `1.5px solid ${border}`, background: bg, color, cursor: quizSubmitted ? 'default' : 'pointer', fontWeight: selected ? 700 : 500 }}
                                        >
                                            <span className="cr-opt-l" style={{ border: `2px solid ${border}`, background: lBg, color: lColor }}>
                                                {String.fromCharCode(65 + oi)}
                                            </span>
                                            {opt}
                                        </button>
                                    );
                                })}
                                {quizSubmitted && q.explanation && (
                                    <div className="cr-note info" style={{ marginTop: 8 }}>
                                        <i className="fas fa-lightbulb" style={{ marginRight: 6, color: '#D99A00' }} />{q.explanation}
                                    </div>
                                )}
                            </div>
                        ))}
                        {!quizSubmitted ? (
                            <PrimaryButton onClick={() => setQuizSubmitted(true)} disabled={answered < quizQuestions.length}
                                style={{ width: '100%', ...(answered < quizQuestions.length ? { background: '#DDE5E2', boxShadow: 'none', cursor: 'not-allowed' } : {}) }}>
                                <i className="fas fa-check" /> {tr('Valider mes réponses', 'Check my answers')} ({answered}/{quizQuestions.length})
                            </PrimaryButton>
                        ) : (
                            <div style={{ textAlign: 'center', padding: 22, borderRadius: 20, background: good ? C.mint : '#FFF7E6', border: `1px solid ${good ? C.mintBorder : '#F5D9A0'}` }}>
                                <div style={{ fontSize: 38, fontWeight: 800, color: good ? C.green900 : '#7A4B00' }}>{score}/{quizQuestions.length}</div>
                                <p style={{ fontSize: 14, color: C.body, margin: '8px 0 14px' }}>
                                    {score >= quizQuestions.length * 0.8 ? tr('Excellent ! Vous maîtrisez ce cours.', 'Excellent! You have mastered this course.') :
                                        good ? tr('Bien ! Quelques points à revoir.', 'Good! A few points to review.') :
                                            tr('Continuez à réviser pour améliorer vos résultats.', 'Keep revising to improve your results.')}
                                </p>
                                <button className="cr-btn primary" onClick={() => { setQuizAnswers({}); setQuizSubmitted(false); generateQuiz(); }}>
                                    <i className="fas fa-rotate-right" /> {tr('Nouveau quiz', 'New quiz')}
                                </button>
                            </div>
                        )}
                    </>
                )}
            </Card>
        );
    };

    /* ───────────── Onglet Audio ───────────── */
    const renderAudio = () => (
        <Card className="cr-panel">
            <div className="cr-chap-head">
                <div style={{ flex: 1 }}>
                    <h2 className="cr-h">{tr('Leçon audio', 'Audio lesson')}</h2>
                    <p className="cr-sub">{tr('Une explication orale du chapitre, avec exemples et astuces.', 'A spoken explanation of the chapter, with examples and tips.')}</p>
                </div>
            </div>
            {chapters.length === 0 ? noChapterHint : chapterSelect(() => { setAudioScript(null); stopTTS(); })}

            <div className="cr-player">
                <div className="cr-player-ic">
                    <i className="fas fa-microphone" style={{ fontSize: 28 }} />
                    {ttsPlaying && <div style={{ position: 'absolute', inset: -6, borderRadius: '50%', border: '2px dashed rgba(255,255,255,.55)', animation: 'cr-spin 3s linear infinite' }} />}
                </div>
                <p style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 1, margin: '0 0 4px', opacity: .85 }}>{tr('Leçon audio', 'Audio lesson')}</p>
                <h3 style={{ fontSize: 17, fontWeight: 800, margin: '0 0 16px', lineHeight: 1.3 }}>{selectedChapter?.title || docTitle}</h3>

                <div style={{ display: 'flex', gap: 4, justifyContent: 'center', alignItems: 'flex-end', height: 24, marginBottom: 18, opacity: ttsPlaying ? 1 : 0.3, transition: 'opacity .3s' }}>
                    {[1, 2, 3, 4, 5, 6, 7].map(n => (
                        <div key={n} style={{ width: 4, borderRadius: 4, background: '#fff', height: `${6 + (n % 3) * 7}px`, animation: ttsPlaying ? `eq${(n % 5) + 1} ${0.5 + n * 0.1}s ease-in-out infinite` : 'none' }} />
                    ))}
                </div>

                <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
                    {!audioScript ? (
                        <button className="cr-btn" onClick={() => generateAIAudioScript(selectedChapter)} disabled={audioScriptLoading || chapters.length === 0} style={{ height: 46, padding: '0 22px', borderRadius: 999 }}>
                            <i className={audioScriptLoading ? 'fas fa-circle-notch fa-spin' : 'fas fa-wand-magic-sparkles'} />
                            {audioScriptLoading ? tr('Préparation en cours…', 'Preparing…') : tr('Écouter la leçon audio', 'Listen to the audio lesson')}
                        </button>
                    ) : !ttsPlaying ? (
                        <>
                            <button className="cr-btn" onClick={startAIAudio} style={{ height: 46, padding: '0 22px', borderRadius: 999 }}>
                                <i className="fas fa-play" /> {tr('Écouter', 'Listen')}
                            </button>
                            <button className="cr-btn ghost" onClick={() => { setAudioScript(null); generateAIAudioScript(selectedChapter); }} style={{ height: 46, borderRadius: 999 }}>
                                <i className="fas fa-rotate-right" /> {tr('Régénérer', 'Regenerate')}
                            </button>
                        </>
                    ) : (
                        <button className="cr-btn danger" onClick={stopTTS} style={{ height: 46, padding: '0 22px', borderRadius: 999 }}>
                            <i className={ttsLoading ? 'fas fa-circle-notch fa-spin' : 'fas fa-stop'} /> {ttsLoading ? tr('Préparation de la voix…', 'Preparing the voice…') : tr('Arrêter', 'Stop')}
                        </button>
                    )}
                </div>
                {!ttsSupported && (
                    <p style={{ fontSize: 12, margin: '14px 0 0', opacity: .85 }}>{tr("La lecture vocale n'est pas prise en charge par ce navigateur.", 'Voice playback is not supported by this browser.')}</p>
                )}
            </div>

            {audioScript ? (
                <div style={{ padding: 20, borderRadius: 18, background: C.mint50, border: `1px solid ${C.line}` }}>
                    <span className="cr-label"><i className="fas fa-file-lines" style={{ color: C.green700, marginRight: 6 }} />{tr('Script audio', 'Audio script')}</span>
                    <p style={{ fontSize: 14, lineHeight: 1.85, color: C.body, margin: 0, whiteSpace: 'pre-wrap' }}>{audioScript}</p>
                </div>
            ) : !audioScriptLoading && chapters.length > 0 && (
                <p style={{ textAlign: 'center', fontSize: 13, lineHeight: 1.6, color: C.muted, margin: 0 }}>
                    <i className="fas fa-wand-magic-sparkles" style={{ color: C.green700, marginRight: 6 }} />
                    {tr('Une leçon audio pédagogique avec des exemples concrets, des analogies et des astuces va être préparée pour ce chapitre.', 'An educational audio lesson with concrete examples, analogies and tips will be prepared for this chapter.')}
                </p>
            )}
        </Card>
    );

    /* ───────────── Onglet Vidéo ───────────── */
    const renderVideo = () => (
        <Card className="cr-panel">
            <div className="cr-chap-head">
                <div style={{ flex: 1 }}>
                    <h2 className="cr-h">{tr('Leçon vidéo', 'Video lesson')}</h2>
                    <p className="cr-sub">{tr('Un enseignant virtuel présente le chapitre choisi.', 'A virtual teacher presents the chosen chapter.')}</p>
                </div>
            </div>
            {chapters.length === 0 ? noChapterHint : chapterSelect()}

            {profVideoUrl ? (
                <div>
                    <video controls autoPlay src={profVideoUrl}
                        style={{ width: '100%', maxHeight: '65vh', background: '#000', borderRadius: 18, display: 'block' }} />
                    {profVideoScript && (
                        <div style={{ marginTop: 14, padding: 16, borderRadius: 16, background: C.mint50, border: `1px solid ${C.line}` }}>
                            <span className="cr-label">{tr('Transcription', 'Transcript')}</span>
                            <p style={{ fontSize: 13.5, color: C.body, lineHeight: 1.7, margin: 0 }}>{profVideoScript}</p>
                        </div>
                    )}
                    <button className="cr-btn" style={{ marginTop: 14 }} onClick={() => { setProfVideoUrl(null); setProfVideoScript(''); }}>
                        <i className="fas fa-rotate-right" /> {tr('Nouvelle vidéo', 'New video')}
                    </button>
                </div>
            ) : (
                <div style={{ textAlign: 'center', padding: '10px 0 0' }}>
                    <IconBubble icon="fa-user-tie" size={84} />
                    <h3 style={{ fontSize: 18, fontWeight: 800, color: C.text, margin: '14px 0 6px' }}>{tr('Vidéo du professeur', 'Teacher video')}</h3>
                    <p style={{ fontSize: 13.5, color: C.muted, lineHeight: 1.6, margin: '0 auto 20px', maxWidth: 420 }}>
                        {tr('La vidéo est générée automatiquement avec un enseignant virtuel.', 'The video is generated automatically with a virtual teacher.')}
                    </p>
                    {profVideoError && (
                        <div className="cr-note err" style={{ maxWidth: 440, margin: '0 auto 16px' }}>
                            <i className="fas fa-triangle-exclamation" style={{ marginRight: 6 }} />{profVideoError}
                        </div>
                    )}
                    <PrimaryButton onClick={() => generateProfessorVideo(selectedChapter)} disabled={profVideoLoading || chapters.length === 0}
                        style={{ height: 48, fontSize: 15, ...(profVideoLoading || chapters.length === 0 ? { opacity: .6, cursor: profVideoLoading ? 'wait' : 'not-allowed' } : {}) }}>
                        <i className={profVideoLoading ? 'fas fa-circle-notch fa-spin' : 'fas fa-play'} />
                        {profVideoLoading ? tr('Le professeur prépare le cours…', 'The teacher is preparing the lesson…') : tr('Lancer la vidéo du professeur', 'Start the teacher video')}
                    </PrimaryButton>
                    {profVideoLoading && <p style={{ marginTop: 12, fontSize: 12, color: C.muted }}>{tr('Cela peut prendre 30 à 60 secondes…', 'This may take 30 to 60 seconds…')}</p>}
                </div>
            )}

            <hr className="cr-sep" />

            <div className="cr-chap-head" style={{ borderBottom: 0, paddingBottom: 0, marginBottom: 14 }}>
                <div style={{ flex: 1 }}>
                    <h2 className="cr-h" style={{ fontSize: 17 }}>{tr('Diaporama du chapitre', 'Chapter slideshow')}</h2>
                    <p className="cr-sub">{tr("Des diapositives générées par l'IA, avec narration vocale.", 'AI-generated slides, with voice narration.')}</p>
                </div>
                {!videoSlides?.length && (
                    <button className="cr-btn primary" onClick={() => generateAIVideoSlides(selectedChapter)} disabled={videoSlidesLoading || chapters.length === 0}>
                        <i className={videoSlidesLoading ? 'fas fa-circle-notch fa-spin' : 'fas fa-images'} />
                        {videoSlidesLoading ? tr('Génération…', 'Generating…') : tr('Générer le diaporama', 'Generate slideshow')}
                    </button>
                )}
            </div>
            {videoSlides?.length > 0 ? (
                <SlidePlayer
                    slides={videoSlides}
                    slideIndex={Math.min(slideIndex, videoSlides.length - 1)}
                    setSlideIndex={setSlideIndex}
                    slideAutoplay={slideAutoplay}
                    setSlideAutoplay={setSlideAutoplay}
                    onRegenerate={() => generateAIVideoSlides(selectedChapter)}
                    onNarrate={speakText}
                    onStopNarrate={stopTTS}
                    isNarrating={ttsPlaying}
                    ttsSupported={ttsSupported}
                />
            ) : videoSlides && !videoSlidesLoading && (
                <div className="cr-note warn">
                    <i className="fas fa-circle-info" style={{ marginRight: 6 }} />{tr("Aucune diapositive n'a pu être générée pour ce chapitre.", 'No slides could be generated for this chapter.')}
                </div>
            )}
        </Card>
    );

    /* ───────────── Onglet Cours ───────────── */
    const renderCourse = () => {
        if (pdfUrl) {
            return <iframe className="cr-pdf" src={pdfUrl} title={docTitle} />;
        }
        if (docLoading || courseGenerating) {
            return (
                <Card className="cr-panel">
                    <div className="cr-center">
                        <div className="cr-spinner" />
                        <h3>{courseGenerating ? tr('Génération du cours…', 'Generating the course…') : tr('Chargement…', 'Loading…')}</h3>
                        {courseGenerating && <p>{tr('Le cours est en cours de préparation. Cela peut prendre quelques secondes…', 'The course is being prepared. This may take a few seconds…')}</p>}
                    </div>
                </Card>
            );
        }
        if (chapters.length === 0) {
            return (
                <Card className="cr-panel">
                    <div className="cr-center">
                        <IconBubble icon="fa-book-open" size={72} />
                        <h3>{docTitle}</h3>
                        <p>{tr("Aucun contenu disponible. Utilisez l'assistant pour poser vos questions sur ce cours.", 'No content available. Use the assistant to ask your questions about this course.')}</p>
                        {!assistOpen && (
                            <button className="cr-btn primary" style={{ marginTop: 16 }} onClick={() => setAssistOpen(true)}>
                                <i className="fas fa-robot" /> {tr("Ouvrir l'assistant", 'Open the assistant')}
                            </button>
                        )}
                    </div>
                </Card>
            );
        }
        const current = chapters[activeChapterIdx];
        const isFirst = activeChapterIdx === 0;
        const isLast = activeChapterIdx === chapters.length - 1;
        return (
            <Card className="cr-panel">
                <div className="cr-chap-head">
                    <IconBubble icon="fa-book-open" size={44} />
                    <div style={{ flex: 1, minWidth: 160 }}>
                        <h2 className="cr-h">{current?.title || docTitle}</h2>
                        {ueName && <p className="cr-sub">{ueName}</p>}
                    </div>
                    {chapters.length > 1 && <span className="cr-count">{activeChapterIdx + 1} / {chapters.length}</span>}
                </div>

                <div className="cr-course">
                    <Markdown text={current?.content || ''} />
                </div>

                <div style={{ marginTop: 32, paddingTop: 22, borderTop: `1px solid ${C.line}` }}>
                    <LuEtComprisButton
                        done={!!chaptersLu[activeChapterIdx]}
                        onMark={() => markChapterLu(activeChapterIdx)}
                        onQuiz={openExercises}
                        onQuizTab={generateQuiz}
                        overview={isOverview(current?.title)}
                        onNext={isLast ? null : () => setActiveChapterIdx(i => Math.min(chapters.length - 1, i + 1))}
                    />
                    {chapters.length > 1 && (
                        <div className="cr-nav">
                            <button className="cr-btn" onClick={() => setActiveChapterIdx(i => Math.max(0, i - 1))} disabled={isFirst}>
                                <i className="fas fa-arrow-left" /> {tr('Précédent', 'Previous')}
                            </button>
                            <button className="cr-btn primary" onClick={() => setActiveChapterIdx(i => Math.min(chapters.length - 1, i + 1))} disabled={isLast}>
                                {tr('Suivant', 'Next')} <i className="fas fa-arrow-right" />
                            </button>
                        </div>
                    )}
                </div>
            </Card>
        );
    };

    const menuItem = (icon, label, onClick, disabled) => (
        <button onClick={() => { setMenuOpen(false); onClick(); }} disabled={disabled}>
            <i className={`fas ${icon}`} />{label}
        </button>
    );

    return (
        <PageShell max={1380}>
            <style>{crCSS}</style>

            <PageTop
                title={<span className="cr-ptitle" title={docTitle}>{docTitle}</span>}
                right={
                    <div style={{ position: 'relative' }}>
                        <button className="cr-more" onClick={() => setMenuOpen(o => !o)} aria-label={tr('Actions', 'Actions')} aria-expanded={menuOpen}>
                            <i className="fas fa-ellipsis" />
                        </button>
                        {menuOpen && (
                            <>
                                <div className="cr-menu-bg" onClick={() => setMenuOpen(false)} />
                                <div className="cr-menu">
                                    {canManage && menuItem('fa-clipboard-check', tr('Vérifier le syllabus', 'Verify the syllabus'), openVerifyModal)}
                                    {menuItem('fa-pen-to-square', tr('Exercices', 'Exercises'), openExercises)}
                                    {menuItem(courseGenerating ? 'fa-circle-notch fa-spin' : 'fa-rotate-right', tr('Régénérer le cours', 'Regenerate the course'), regenerate, courseGenerating || !courseDoc)}
                                    {menuItem('fa-robot', tr('Assistant', 'Assistant'), () => setAssistOpen(true))}
                                </div>
                            </>
                        )}
                    </div>
                }
            />

            {/* En-tête du cours */}
            <Card className="cr-hero">
                <IconBubble icon="fa-book-open-reader" size={52} />
                <div className="cr-hero-tx">
                    <h2>{docTitle}</h2>
                    {ueName && ueName !== docTitle && <p>{ueName}</p>}
                    {(luEtCompris || generatedCourse || chapters.length > 1) && (
                        <div className="cr-badges">
                            {luEtCompris && <span className="cr-badge solid"><i className="fas fa-circle-check" /> {tr('Lu et compris', 'Read and understood')}</span>}
                            {generatedCourse && <span className="cr-badge"><i className="fas fa-star" /> {tr('Cours enrichi', 'Enriched course')}</span>}
                            {chapters.length > 1 && <span className="cr-badge"><i className="fas fa-list-check" /> {readCount}/{chapters.length} {tr('chapitres lus', 'chapters read')}</span>}
                        </div>
                    )}
                </div>
                <div className="cr-actions">
                    {canManage && (
                        <button className="cr-btn" onClick={openVerifyModal}>
                            <i className="fas fa-clipboard-check" /> {tr('Vérifier Syllabus', 'Verify Syllabus')}
                        </button>
                    )}
                    <button className="cr-btn" onClick={openExercises}>
                        <i className="fas fa-pen-to-square" /> {tr('Exercices', 'Exercises')}
                    </button>
                    <button className="cr-btn" onClick={regenerate} disabled={courseGenerating || !courseDoc}>
                        <i className={courseGenerating ? 'fas fa-circle-notch fa-spin' : 'fas fa-rotate-right'} /> {tr('Régénérer', 'Regenerate')}
                    </button>
                    <button className={`cr-btn ${assistOpen ? 'on' : ''}`} onClick={() => setAssistOpen(o => !o)} aria-pressed={assistOpen}>
                        <i className="fas fa-robot" /> {tr('Assistant', 'Assistant')}
                    </button>
                </div>
            </Card>

            <div className={`cr-grid ${showSide ? 'has-side' : ''} ${assistOpen ? 'has-assist' : ''}`}>
                {/* Chapitres + progression */}
                {showSide && (
                    <Card className={`cr-side ${chaptersOpen ? 'open' : ''}`}>
                        <button className="cr-side-head" onClick={() => setChaptersOpen(o => !o)} aria-expanded={chaptersOpen}>
                            <i className="fas fa-list-ul" style={{ color: C.green700 }} />
                            <b>{tr('Chapitres', 'Chapters')}</b>
                            <small>{readCount}/{chapters.length}</small>
                            <i className="fas fa-chevron-down chev" />
                        </button>
                        <div className="cr-prog"><div style={{ width: `${Math.min(100, (readCount / chapters.length) * 100)}%` }} /></div>
                        <div className="cr-side-list">
                            {chapters.map((ch, i) => (
                                <button key={i}
                                    className={`cr-chap ${activeChapterIdx === i ? 'on' : ''} ${chaptersLu[i] ? 'done' : ''}`}
                                    onClick={() => { setActiveChapterIdx(i); setChaptersOpen(false); if (rightPanel === 'quiz') setRightPanel('course'); }}
                                >
                                    <span className="cr-chap-n">{chaptersLu[i] ? <i className="fas fa-check" style={{ fontSize: 10 }} /> : i + 1}</span>
                                    <span className="cr-chap-t">{ch.title}</span>
                                </button>
                            ))}
                        </div>
                    </Card>
                )}

                {/* Contenu */}
                <div className="cr-main" ref={mainRef}>
                    <div className="cr-tabs" role="tablist">
                        {TABS.map(tab => (
                            <Chip key={tab.key} active={rightPanel === tab.key} role="tab" aria-selected={rightPanel === tab.key}
                                onClick={() => { if (tab.key === 'quiz' && rightPanel !== 'quiz') { generateQuiz(); } else { setRightPanel(tab.key); } }}
                            >
                                <i className={`fas ${tab.key === 'quiz' && quizLoading ? 'fa-circle-notch fa-spin' : tab.icon}`} />
                                {tab.label}
                            </Chip>
                        ))}
                    </div>
                    {rightPanel === 'quiz' ? renderQuiz()
                        : rightPanel === 'audio' ? renderAudio()
                            : rightPanel === 'video' ? renderVideo()
                                : renderCourse()}
                </div>

                {/* Assistant */}
                <div className={`cr-backdrop ${assistOpen ? 'open' : ''}`} onClick={() => setAssistOpen(false)} />
                <Card className={`cr-assist ${assistOpen ? 'open' : ''}`}>
                    <div className="cr-assist-head">
                        <IconBubble icon="fa-robot" size={38} />
                        <div style={{ flex: 1, minWidth: 0 }}>
                            <b>{tr('Assistant', 'Assistant')}</b>
                            <small>{tr('Posez vos questions sur ce cours', 'Ask your questions about this course')}</small>
                        </div>
                        <button className="cr-icon-btn" onClick={() => setAssistOpen(false)} aria-label={tr("Fermer l'assistant", 'Close the assistant')}>
                            <i className="fas fa-xmark" />
                        </button>
                    </div>

                    <div className="cr-msgs" ref={msgsRef}>
                        {messages.length === 0 && (
                            <div style={{ textAlign: 'center', padding: '30px 12px' }}>
                                <IconBubble icon="fa-comments" size={50} />
                                <p style={{ fontSize: 14, fontWeight: 700, color: C.text, margin: '12px 0 6px' }}>{tr('Posez une question', 'Ask a question')}</p>
                                <p style={{ fontSize: 12.5, lineHeight: 1.55, color: C.muted, margin: 0 }}>
                                    {tr("L'assistant vous aide à comprendre ce cours. Demandez un résumé, une explication ou des exercices.", 'The assistant helps you understand this course. Ask for a summary, an explanation or exercises.')}
                                </p>
                            </div>
                        )}
                        {messages.map((msg, i) => {
                            const kind = msg.role === 'user' ? 'user' : msg.role === 'system' ? 'sys' : 'bot';
                            return (
                                <div key={i} className={`cr-msg ${kind}`}>
                                    {kind !== 'user' && (
                                        <div className="cr-msg-av"><i className={kind === 'sys' ? 'fas fa-circle-notch fa-spin' : 'fas fa-robot'} /></div>
                                    )}
                                    <div className="cr-bubble">
                                        {kind === 'bot' ? <Markdown text={msg.content} /> : msg.content}
                                    </div>
                                </div>
                            );
                        })}
                        {loading && (
                            <div className="cr-msg sys">
                                <div className="cr-msg-av"><i className="fas fa-circle-notch fa-spin" /></div>
                                <div className="cr-bubble">{tr('En cours…', 'In progress…')}</div>
                            </div>
                        )}
                    </div>

                    <div className="cr-quick">
                        <button onClick={generateSummary} disabled={summaryLoading}>
                            <i className={summaryLoading ? 'fas fa-circle-notch fa-spin' : 'fas fa-file-lines'} style={{ marginRight: 5 }} />{tr('Résumé du cours', 'Course summary')}
                        </button>
                        {[tr('Explique le chapitre 1', 'Explain chapter 1'), tr('Donne un exercice', 'Give me an exercise'), tr('Points clés ?', 'Key points?')].map((q, i) => (
                            <button key={i} onClick={() => { setInput(q); inputRef.current?.focus(); }}>{q}</button>
                        ))}
                    </div>

                    <div className="cr-input">
                        <textarea
                            ref={inputRef}
                            value={input}
                            onChange={e => setInput(e.target.value)}
                            onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(); } }}
                            onInput={e => { e.target.style.height = 'auto'; e.target.style.height = Math.min(e.target.scrollHeight, 96) + 'px'; }}
                            placeholder={tr('Posez une question…', 'Ask a question…')}
                            rows={1}
                            aria-label={tr('Votre question', 'Your question')}
                        />
                        <button className="cr-send" onClick={sendMessage} disabled={loading || !input.trim()} aria-label={tr('Envoyer', 'Send')}>
                            <i className={loading ? 'fas fa-circle-notch fa-spin' : 'fas fa-paper-plane'} />
                        </button>
                    </div>
                </Card>
            </div>

            {!assistOpen && (
                <button className="cr-fab" onClick={() => setAssistOpen(true)}>
                    <i className="fas fa-robot" /> {tr('Assistant', 'Assistant')}
                </button>
            )}

            {/* ===== MODALE VÉRIFICATION DU SYLLABUS (admin / enseignant) ===== */}
            {showVerifyModal && canManage && (
                <div className="cr-modal-bg" onClick={e => { if (e.target === e.currentTarget) setShowVerifyModal(false); }}>
                    <div className="cr-modal" role="dialog" aria-modal="true" aria-label={tr('Vérification du syllabus', 'Syllabus verification')}>
                        <div className="cr-modal-head">
                            <IconBubble icon="fa-clipboard-check" size={42} />
                            <div style={{ flex: 1, minWidth: 140 }}>
                                <h3 style={{ margin: 0, fontSize: 17, fontWeight: 800, color: C.text }}>{tr('Vérification du syllabus', 'Syllabus verification')}</h3>
                                <p style={{ margin: 0, fontSize: 12, color: C.muted }}>{docTitle}</p>
                            </div>
                            <div className="cr-steps">
                                {[{ n: 1, label: tr('Syllabus', 'Syllabus') }, { n: 2, label: tr('Rapport', 'Report') }, { n: 3, label: tr('Enrichir', 'Enrich') }].map(s => (
                                    <div key={s.n} style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                                        <div className="cr-step-n" style={{ background: verifyStep >= s.n ? C.green700 : '#EEF3F1', color: verifyStep >= s.n ? '#fff' : C.muted }}>{s.n}</div>
                                        <span className="lbl" style={{ fontSize: 11, color: verifyStep >= s.n ? C.green700 : C.muted, fontWeight: 700 }}>{s.label}</span>
                                        {s.n < 3 && <div style={{ width: 14, height: 2, borderRadius: 2, background: verifyStep > s.n ? C.green700 : C.line, marginLeft: 2 }} />}
                                    </div>
                                ))}
                            </div>
                            <button className="cr-icon-btn" onClick={() => setShowVerifyModal(false)} aria-label={tr('Fermer', 'Close')}>
                                <i className="fas fa-xmark" />
                            </button>
                        </div>

                        <div className="cr-modal-body">
                            {/* ÉTAPE 1 — Syllabus */}
                            {verifyStep === 1 && (
                                <div>
                                    <p style={{ fontSize: 14, color: C.body, lineHeight: 1.6, margin: '0 0 16px' }}>
                                        {isEn() ? <>Paste the <strong>official ministerial syllabus</strong> for this course. It will be compared with the current content to produce a detailed compliance report.</> : <>Collez le <strong>syllabus ministériel officiel</strong> de ce cours. Il sera comparé au contenu actuel pour produire un rapport de conformité détaillé.</>}
                                    </p>
                                    <label className="cr-label" htmlFor="cr-syllabus">{tr('Syllabus ministériel', 'Ministerial syllabus')}</label>
                                    <textarea id="cr-syllabus" className="cr-textarea" style={{ minHeight: 240 }}
                                        value={syllabusText}
                                        onChange={e => setSyllabusText(e.target.value)}
                                        placeholder={tr('Collez ici le syllabus ministériel officiel du cours (chapitres, objectifs, contenu attendu)…', 'Paste the official ministerial syllabus of the course here (chapters, objectives, expected content)…')}
                                    />
                                    <div className="cr-note info" style={{ marginTop: 10 }}>
                                        <i className="fas fa-circle-info" style={{ marginRight: 6 }} />
                                        {tr('Le contenu actuel du cours sera comparé automatiquement. Vous pourrez ensuite ajouter ce qui manque.', 'The current course content will be compared automatically. You can then add what is missing.')}
                                    </div>
                                    <div className="cr-modal-foot">
                                        <button className="cr-btn primary" onClick={runVerification} disabled={!syllabusText.trim() || verifyLoading}>
                                            <i className={verifyLoading ? 'fas fa-circle-notch fa-spin' : 'fas fa-magnifying-glass'} />
                                            {verifyLoading ? tr('Analyse en cours…', 'Analysing…') : tr('Lancer la vérification', 'Run the verification')}
                                        </button>
                                    </div>
                                </div>
                            )}

                            {/* ÉTAPE 2 — Rapport */}
                            {verifyStep === 2 && verifyReport && (
                                <div>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14, flexWrap: 'wrap' }}>
                                        <div style={{ flex: 1, minWidth: 160 }}>
                                            <h4 className="cr-h" style={{ fontSize: 16 }}>{tr('Rapport de conformité', 'Compliance report')}</h4>
                                            <p className="cr-sub">{tr('Analyse basée sur le syllabus fourni', 'Analysis based on the syllabus provided')}</p>
                                        </div>
                                        <button className="cr-btn" onClick={downloadReportPdf}>
                                            <i className="fas fa-file-pdf" /> {tr('Télécharger en PDF', 'Download as PDF')}
                                        </button>
                                    </div>
                                    <div className="cr-report" style={{ background: C.mint50, borderRadius: 18, padding: '18px 20px', border: `1px solid ${C.line}` }}>
                                        <Markdown text={verifyReport} />
                                    </div>
                                    <div className="cr-modal-foot">
                                        <button className="cr-btn" onClick={() => setVerifyStep(1)}>
                                            <i className="fas fa-arrow-left" /> {tr('Modifier le syllabus', 'Edit the syllabus')}
                                        </button>
                                        <button className="cr-btn primary" onClick={() => setVerifyStep(3)}>
                                            {tr('Ajouter le contenu manquant', 'Add the missing content')} <i className="fas fa-arrow-right" />
                                        </button>
                                    </div>
                                </div>
                            )}

                            {/* ÉTAPE 3 — Enrichir, organiser et enregistrer */}
                            {verifyStep === 3 && (
                                <div>
                                    <div className="cr-note warn" style={{ marginBottom: 18 }}>
                                        <i className="fas fa-lightbulb" style={{ marginRight: 6 }} />
                                        {isEn() ? <>Add the missing content identified in the report. The AI will then <strong>reorganise everything</strong> (Introduction, Chapter 1, 2…) and save the complete course. <strong>The course will be replaced for all students.</strong></> : <>Ajoutez le contenu manquant identifié dans le rapport. L'IA va ensuite <strong>réorganiser l'ensemble</strong> (Introduction, Chapitre 1, 2…) et enregistrer le cours complet. <strong>Le cours sera remplacé pour tous les étudiants.</strong></>}
                                    </div>
                                    <label className="cr-label" htmlFor="cr-extra">{tr('Contenu complémentaire à ajouter', 'Additional content to add')}</label>
                                    <textarea id="cr-extra" className="cr-textarea" style={{ minHeight: 200 }}
                                        value={extraContent}
                                        onChange={e => setExtraContent(e.target.value)}
                                        placeholder={tr("Collez ici le contenu manquant (texte brut, notes de cours, extraits de manuels…). L'IA l'organisera automatiquement dans les bons chapitres…", 'Paste the missing content here (plain text, lecture notes, textbook extracts…). The AI will automatically organise it into the right chapters…')}
                                    />
                                    <p style={{ fontSize: 12, color: C.muted, margin: '6px 0 0' }}>
                                        {tr('Facultatif — vous pouvez laisser vide si le contenu existant est suffisant.', 'Optional — you can leave this empty if the existing content is sufficient.')}
                                    </p>
                                    {savedSuccess && (
                                        <div className="cr-note ok" style={{ marginTop: 14 }}>
                                            <i className="fas fa-circle-check" style={{ marginRight: 6 }} />
                                            {tr('Cours organisé et enregistré avec succès !', 'Course organised and saved successfully!')}
                                        </div>
                                    )}
                                    <div className="cr-modal-foot">
                                        <button className="cr-btn" onClick={() => setVerifyStep(2)}>
                                            <i className="fas fa-arrow-left" /> {tr('Retour au rapport', 'Back to the report')}
                                        </button>
                                        <button className="cr-btn primary" onClick={organizeAndSave} disabled={organizeLoading || savingCourse}>
                                            <i className={organizeLoading || savingCourse ? 'fas fa-circle-notch fa-spin' : 'fas fa-wand-magic-sparkles'} />
                                            {savingCourse ? tr('Enregistrement…', 'Saving…') : organizeLoading ? tr('Organisation IA en cours…', 'AI organising…') : tr('Organiser et enregistrer', 'Organise and save')}
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </PageShell>
    );
}

const SLIDE_TYPE_STYLES = {
    intro: { bg: `linear-gradient(135deg, ${C.green900}, ${C.green700})`, accent: C.green300, label: 'Introduction', en: 'Introduction' },
    definition: { bg: 'linear-gradient(135deg, #0E3B30, #155E4A)', accent: '#9FE3C7', label: 'Définition', en: 'Definition' },
    example: { bg: `linear-gradient(135deg, ${C.green700}, #129A6B)`, accent: '#D6F5E7', label: 'Exemple', en: 'Example' },
    tip: { bg: 'linear-gradient(135deg, #6B4A00, #9A6A00)', accent: '#FFD873', label: 'Astuce', en: 'Tip' },
    exercise: { bg: 'linear-gradient(135deg, #123F4A, #1B6470)', accent: '#9FE0EA', label: 'Exercice', en: 'Exercise' },
    summary: { bg: GRADIENT, accent: '#ffffff', label: 'Résumé', en: 'Summary' },
};

function SlidePlayer({ slides, slideIndex, setSlideIndex, slideAutoplay, setSlideAutoplay, onRegenerate, onNarrate, onStopNarrate, isNarrating, ttsSupported }) {
    const slide = slides[slideIndex];
    const style = SLIDE_TYPE_STYLES[slide?.type] || SLIDE_TYPE_STYLES.definition;
    const progress = ((slideIndex + 1) / slides.length) * 100;

    const narrationText = slide ? `${slide.title}. ${slide.content || ''} ${slide.example ? tr('Par exemple, ', 'For example, ') + slide.example : ''} ${slide.points?.join('. ') || ''}` : '';
    const ctrl = (disabled) => ({
        width: 40, height: 40, borderRadius: 12, border: `1px solid ${C.line}`, background: '#fff',
        color: disabled ? '#B8C4C0' : C.green700, cursor: disabled ? 'not-allowed' : 'pointer',
        display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14, flexShrink: 0,
    });

    return (
        <div style={{ borderRadius: 20, overflow: 'hidden', border: `1px solid ${C.line}`, background: '#fff' }}>
            <div style={{ height: 4, background: C.mint }}>
                <div style={{ height: '100%', background: GRADIENT, width: `${progress}%`, transition: 'width .5s ease' }} />
            </div>

            <div style={{ minHeight: 320, background: style.bg, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '36px 24px', position: 'relative', overflow: 'hidden', color: '#fff' }}>
                <div style={{ position: 'absolute', top: -60, right: -60, width: 200, height: 200, borderRadius: '50%', background: 'rgba(255,255,255,.06)' }} />
                <div style={{ position: 'absolute', bottom: -40, left: -40, width: 150, height: 150, borderRadius: '50%', background: 'rgba(255,255,255,.05)' }} />

                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 18, position: 'relative' }}>
                    <div style={{ width: 40, height: 40, borderRadius: 12, background: 'rgba(255,255,255,.14)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <i className={slide?.icon || 'fas fa-book'} style={{ color: style.accent, fontSize: 16 }} />
                    </div>
                    <span style={{ fontSize: 11, fontWeight: 700, color: style.accent, textTransform: 'uppercase', letterSpacing: 1.2, background: 'rgba(255,255,255,.1)', padding: '4px 10px', borderRadius: 999 }}>
                        {style.label && SLIDE_TYPE_STYLES[slide?.type] ? tr(style.label, style.en) : (slide?.type || tr('Diapositive', 'Slide'))}
                    </span>
                </div>

                <h2 style={{ fontSize: 'clamp(19px, 3vw, 24px)', fontWeight: 800, textAlign: 'center', margin: '0 0 14px', lineHeight: 1.25, maxWidth: 600, position: 'relative' }}>
                    {slide?.title}
                </h2>

                {slide?.content && (
                    <p style={{ fontSize: 15, color: 'rgba(255,255,255,.88)', textAlign: 'center', lineHeight: 1.75, margin: '0 0 16px', maxWidth: 580, position: 'relative' }}>
                        {slide.content}
                    </p>
                )}

                {slide?.points?.length > 0 && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8, alignSelf: 'stretch', maxWidth: 520, margin: '0 auto 16px', width: '100%', position: 'relative' }}>
                        {slide.points.map((p, i) => (
                            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '9px 14px', borderRadius: 12, background: 'rgba(255,255,255,.1)' }}>
                                <div style={{ width: 22, height: 22, borderRadius: '50%', background: style.accent, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 800, color: C.green900, flexShrink: 0 }}>{i + 1}</div>
                                <span style={{ fontSize: 13.5, color: 'rgba(255,255,255,.92)', fontWeight: 500 }}>{p}</span>
                            </div>
                        ))}
                    </div>
                )}

                {slide?.example && (
                    <div style={{ padding: '12px 18px', borderRadius: 14, background: 'rgba(255,255,255,.1)', maxWidth: 520, marginTop: 4, position: 'relative' }}>
                        <span style={{ fontSize: 11, fontWeight: 700, color: style.accent, textTransform: 'uppercase', letterSpacing: .8, display: 'block', marginBottom: 4 }}>
                            <i className="fas fa-lightbulb" style={{ marginRight: 5 }} />{tr('Exemple concret', 'Concrete example')}
                        </span>
                        <p style={{ fontSize: 13.5, color: 'rgba(255,255,255,.85)', margin: 0, lineHeight: 1.6, fontStyle: 'italic' }}>{slide.example}</p>
                    </div>
                )}

                <div style={{ position: 'absolute', top: 14, right: 16, fontSize: 12, color: 'rgba(255,255,255,.6)', fontWeight: 700 }}>
                    {slideIndex + 1} / {slides.length}
                </div>
            </div>

            <div style={{ padding: '12px 14px', display: 'flex', alignItems: 'center', gap: 8, borderTop: `1px solid ${C.line}` }}>
                <button onClick={() => { setSlideIndex(i => Math.max(0, i - 1)); setSlideAutoplay(false); onStopNarrate(); }}
                    disabled={slideIndex === 0} style={ctrl(slideIndex === 0)} aria-label={tr('Diapositive précédente', 'Previous slide')}>
                    <i className="fas fa-chevron-left" />
                </button>

                <button onClick={() => { setSlideAutoplay(p => !p); if (slideAutoplay) onStopNarrate(); }}
                    style={{ flex: 1, height: 40, borderRadius: 12, background: slideAutoplay ? '#E5484D' : GRADIENT, border: 0, color: '#fff', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, fontWeight: 700, fontSize: 14, fontFamily: 'inherit' }}
                >
                    <i className={slideAutoplay ? 'fas fa-pause' : 'fas fa-play'} />
                    {slideAutoplay ? tr('Pause', 'Pause') : tr('Lecture auto', 'Auto-play')}
                </button>

                {ttsSupported && (
                    <button onClick={() => (isNarrating ? onStopNarrate() : onNarrate(narrationText))} title={tr('Narration vocale', 'Voice narration')} aria-label={tr('Narration vocale', 'Voice narration')}
                        style={{ ...ctrl(false), ...(isNarrating ? { background: C.mint, borderColor: C.mintBorder } : {}) }}>
                        <i className={isNarrating ? 'fas fa-volume-xmark' : 'fas fa-volume-high'} />
                    </button>
                )}

                <button onClick={() => { setSlideIndex(i => Math.min(slides.length - 1, i + 1)); setSlideAutoplay(false); onStopNarrate(); }}
                    disabled={slideIndex === slides.length - 1} style={ctrl(slideIndex === slides.length - 1)} aria-label={tr('Diapositive suivante', 'Next slide')}>
                    <i className="fas fa-chevron-right" />
                </button>

                <button onClick={onRegenerate} style={ctrl(false)} title={tr('Régénérer', 'Regenerate')} aria-label={tr('Régénérer le diaporama', 'Regenerate the slideshow')}>
                    <i className="fas fa-rotate-right" />
                </button>
            </div>

            <div style={{ padding: '0 0 12px', display: 'flex', gap: 5, justifyContent: 'center', flexWrap: 'wrap' }}>
                {slides.map((_, i) => (
                    <button key={i} onClick={() => { setSlideIndex(i); setSlideAutoplay(false); onStopNarrate(); }} aria-label={`${tr('Diapositive', 'Slide')} ${i + 1}`}
                        style={{ width: i === slideIndex ? 20 : 7, height: 7, borderRadius: 4, background: i === slideIndex ? C.green700 : C.mintBorder, border: 0, cursor: 'pointer', padding: 0, transition: 'all .2s' }}
                    />
                ))}
            </div>
        </div>
    );
}

function LuEtComprisButton({ done, onMark, onQuiz, onQuizTab, onNext, overview }) {
    // Vue d'ensemble / objectifs : pas d'exercices, on passe directement au chapitre suivant.
    if (overview) {
        return (
            <div style={{ padding: '20px 22px', borderRadius: 22, background: C.mint50, border: `1.5px solid ${C.mintBorder}`, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10, textAlign: 'center' }}>
                <p style={{ fontSize: 14, color: C.muted, margin: 0 }}>{tr("Cette partie présente le cours : pas d'exercices ici.", 'This part introduces the course: no exercises here.')}</p>
                {onNext
                    ? <button className="cr-btn primary" onClick={() => { if (!done) onMark(); onNext(); }}>{tr('Commencer le chapitre suivant', 'Start the next chapter')} <i className="fas fa-arrow-right" /></button>
                    : !done && <button className="cr-btn primary" onClick={onMark}><i className="fas fa-circle-check" /> {tr("J'ai lu", 'I have read it')}</button>}
            </div>
        );
    }
    return (
        <div style={{
            padding: '24px 22px', borderRadius: 22,
            background: done ? C.mint : C.mint50,
            border: `1.5px solid ${done ? C.green300 : C.mintBorder}`,
            display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12, textAlign: 'center',
        }}>
            {done ? (
                <>
                    <div style={{ width: 56, height: 56, borderRadius: '50%', background: C.green500, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontSize: 24, boxShadow: '0 6px 16px rgba(20,160,111,.3)' }}>
                        <i className="fas fa-check" />
                    </div>
                    <div>
                        <p style={{ fontSize: 16, fontWeight: 800, color: C.green900, margin: '0 0 4px' }}>{tr('Chapitre terminé !', 'Chapter finished!')}</p>
                        <p style={{ fontSize: 13, color: C.green700, margin: 0 }}>{tr('Faites maintenant les exercices de ce chapitre.', 'Now do the exercises for this chapter.')}</p>
                    </div>
                    <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', justifyContent: 'center' }}>
                        <button className="cr-btn primary" onClick={onQuizTab}>
                            <i className="fas fa-circle-question" /> Quiz
                        </button>
                        <button className="cr-btn primary" onClick={onQuiz}>
                            <i className="fas fa-pen-to-square" /> {tr('Exercices', 'Exercises')}
                        </button>
                        {onNext && <button className="cr-btn" onClick={onNext}>{tr('Chapitre suivant', 'Next chapter')} <i className="fas fa-arrow-right" /></button>}
                    </div>
                </>
            ) : (
                <>
                    <IconBubble icon="fa-book-open-reader" size={52} />
                    <div>
                        <p style={{ fontSize: 15, fontWeight: 800, color: C.text, margin: '0 0 4px' }}>{tr('Vous avez terminé la lecture ?', 'Finished reading?')}</p>
                        <p style={{ fontSize: 13, color: C.muted, margin: 0 }}>{tr('Cliquez sur « Terminer ce chapitre », puis testez-vous avec le quiz ou les exercices.', 'Click “Finish this chapter”, then test yourself with the quiz or the exercises.')}</p>
                    </div>
                    <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', justifyContent: 'center' }}>
                        <button className="cr-btn primary" onClick={onMark}>
                            <i className="fas fa-circle-check" /> {tr('Terminer ce chapitre', 'Finish this chapter')}
                        </button>
                        <button className="cr-btn" onClick={onQuizTab}>
                            <i className="fas fa-circle-question" /> Quiz
                        </button>
                        <button className="cr-btn" onClick={onQuiz}>
                            <i className="fas fa-pen-to-square" /> {tr('Exercices', 'Exercises')}
                        </button>
                    </div>
                </>
            )}
        </div>
    );
}
