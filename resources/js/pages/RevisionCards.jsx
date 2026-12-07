import { useEffect, useState } from 'react';
import { useLang } from '../context/LangContext';
import api from '../api';
import { tr, isEn } from '../i18n';

const TEAL  = '#5BBCB4';
const TEAL2 = '#49BBBD';
const NAVY  = '#1B2A4A';
const W     = { maxWidth: 1200, margin: '0 auto', padding: '0 24px' };

// ── Simple markdown → HTML converter ─────────────────────────────────────────
function markdownToHtml(md) {
    if (!md) return '';

    // 1. Extract fenced code blocks to protect from transforms
    const codeBlocks = [];
    let html = md.replace(/```(\w*)\n([\s\S]*?)```/g, (_, lang, code) => {
        const i = codeBlocks.length;
        const esc = code.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').trimEnd();
        codeBlocks.push(`<pre style="background:#1e293b;color:#e2e8f0;padding:16px 20px;border-radius:10px;overflow-x:auto;font-size:13px;line-height:1.6;font-family:monospace;margin:12px 0;border:1px solid #334155;"><code>${esc}</code></pre>`);
        return `%%CODE_${i}%%`;
    });

    // 2. Extract inline code
    html = html.replace(/`([^`]+)`/g, (_, code) => {
        const i = codeBlocks.length;
        const esc = code.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
        codeBlocks.push(`<code style="background:#f1f5f9;color:#e11d48;padding:2px 7px;border-radius:5px;font-size:0.9em;font-family:monospace;border:1px solid #e2e8f0;">${esc}</code>`);
        return `%%CODE_${i}%%`;
    });

    // 3. Escape HTML (after code extraction)
    html = html.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

    // 4. Tables: detect blocks of | ... | lines
    html = html.replace(/((?:^\|[^\n]+\|$\n?){2,})/gm, (tableBlock) => {
        const rows = tableBlock.trim().split('\n').filter(r => r.trim());
        if (rows.length < 2) return tableBlock;
        const isSep = /^\|[\s\-:]+\|$/.test(rows[1].trim());
        let t = '<div style="overflow-x:auto;margin:14px 0;border-radius:8px;border:1px solid #e5e7eb;"><table style="width:100%;border-collapse:collapse;font-size:13px;">';
        rows.forEach((row, idx) => {
            if (isSep && idx === 1) return;
            const cells = row.split('|').filter((_, i, a) => i > 0 && i < a.length - 1);
            const isH = isSep && idx === 0;
            const tag = isH ? 'th' : 'td';
            const s = isH
                ? 'padding:10px 14px;background:#1B2A4A;color:white;font-weight:700;text-align:left;font-size:12px;text-transform:uppercase;letter-spacing:0.5px;'
                : `padding:9px 14px;border-bottom:1px solid #e5e7eb;background:${idx % 2 === 0 ? '#f8fafc' : 'white'};`;
            t += '<tr>';
            cells.forEach(c => { t += `<${tag} style="${s}">${c.trim()}</${tag}>`; });
            t += '</tr>';
        });
        t += '</table></div>';
        return t;
    });

    // 5. Headings (#### before ### before ## before #)
    html = html
        .replace(/^#### (.+)$/gm, '<h4 style="font-size:14px;font-weight:700;color:#1B2A4A;margin:16px 0 8px;padding-left:12px;border-left:3px solid #5BBCB4;">$1</h4>')
        .replace(/^### (.+)$/gm,  '<h3 style="font-size:15px;font-weight:700;color:#1B2A4A;margin:18px 0 8px;">$1</h3>')
        .replace(/^## (.+)$/gm,   '<h2 style="font-size:17px;font-weight:800;color:#1B2A4A;margin:22px 0 10px;padding-bottom:6px;border-bottom:2px solid #e5e7eb;">$1</h2>')
        .replace(/^# (.+)$/gm,    '<h1 style="font-size:20px;font-weight:800;color:#1B2A4A;margin:24px 0 12px;">$1</h1>');

    // 6. Bold & italic
    html = html
        .replace(/\*\*\*(.+?)\*\*\*/g, '<strong><em>$1</em></strong>')
        .replace(/\*\*(.+?)\*\*/g,     '<strong style="color:#1B2A4A;">$1</strong>')
        .replace(/\*(.+?)\*/g,         '<em style="color:#374151;">$1</em>');

    // 7. Links [text](url)
    html = html.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" style="color:#5BBCB4;font-weight:600;text-decoration:none;border-bottom:1px dashed #5BBCB4;">$1</a>');

    // 8. Unordered lists
    html = html.replace(/^[\-\*] (.+)$/gm, '<li style="margin:5px 0;padding-left:4px;">$1</li>');
    // 9. Ordered lists
    html = html.replace(/^\d+\. (.+)$/gm, '<li style="margin:5px 0;padding-left:4px;list-style-type:decimal;">$1</li>');
    // 10. Wrap consecutive <li> in <ul>/<ol>
    html = html.replace(/(<li[^>]*>[\s\S]*?<\/li>\n?)+/g, (match) => {
        const isOrdered = match.includes('list-style-type:decimal');
        const tag = isOrdered ? 'ol' : 'ul';
        return `<${tag} style="margin:10px 0 10px 20px;padding:0;">${match}</${tag}>`;
    });

    // 11. Horizontal rule
    html = html.replace(/^---+$/gm, '<hr style="border:none;border-top:2px solid #e5e7eb;margin:20px 0;">');

    // 12. Newlines
    html = html
        .replace(/\n{2,}/g, '</p><p style="margin:0 0 10px;line-height:1.7;color:#374151;">')
        .replace(/\n/g, '<br>');

    html = `<p style="margin:0 0 10px;line-height:1.7;color:#374151;">${html}</p>`;

    // 13. Restore code blocks
    codeBlocks.forEach((block, i) => {
        html = html.replace(`%%CODE_${i}%%`, block);
    });

    return html;
}

// ── Status badge ─────────────────────────────────────────────────────────────
function StatusBadge({ status }) {
    const map = {
        completed: { label: tr('Completée', 'Completed'), bg: '#d1fae5', color: '#065f46', border: '#6ee7b7' },
        pending:   { label: tr('En cours', 'In progress'),      bg: '#fef3c7', color: '#92400e', border: '#fcd34d' },
        failed:    { label: tr('Échouée', 'Failed'),  bg: '#fee2e2', color: '#991b1b', border: '#fca5a5' },
    };
    const s = map[status] || map.pending;
    return (
        <span style={{
            fontSize: 10, fontWeight: 700, padding: '3px 9px', borderRadius: 20,
            background: s.bg, color: s.color, border: `1px solid ${s.border}`,
            whiteSpace: 'nowrap',
        }}>
            {s.label}
        </span>
    );
}

// ── Format date ───────────────────────────────────────────────────────────────
function fmtDate(iso) {
    if (!iso) return '';
    try {
        return new Date(iso).toLocaleDateString(isEn() ? 'en-GB' : 'fr-FR', { day: '2-digit', month: 'short', year: 'numeric' });
    } catch {
        return iso;
    }
}

// ── Card item in grid ─────────────────────────────────────────────────────────
function RevisionCardItem({ card, onView, onDelete, deleting }) {
    return (
        <div style={{
            background: 'white', borderRadius: 16, border: '1px solid #f0f0f0',
            boxShadow: '0 1px 4px rgba(0,0,0,0.04)',
            display: 'flex', flexDirection: 'column',
            overflow: 'hidden', transition: 'all .2s',
        }}
            onMouseEnter={e => {
                e.currentTarget.style.boxShadow = '0 8px 24px rgba(91,188,180,0.13)';
                e.currentTarget.style.borderColor = `${TEAL}60`;
                e.currentTarget.style.transform = 'translateY(-2px)';
            }}
            onMouseLeave={e => {
                e.currentTarget.style.boxShadow = '0 1px 4px rgba(0,0,0,0.04)';
                e.currentTarget.style.borderColor = '#f0f0f0';
                e.currentTarget.style.transform = 'translateY(0)';
            }}
        >
            {/* Top accent */}
            <div style={{ height: 4, background: `linear-gradient(90deg, ${TEAL}, ${TEAL2})` }} />

            <div style={{ padding: '16px 18px', flex: 1, display: 'flex', flexDirection: 'column', gap: 10 }}>
                {/* Top row: category tag + status badge */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
                    {card.category_name && (
                        <span style={{
                            fontSize: 10, fontWeight: 700, padding: '3px 9px', borderRadius: 20,
                            background: '#e8f8f5', color: TEAL, border: `1px solid ${TEAL}30`,
                        }}>
                            <i className="fas fa-tag" style={{ marginRight: 4 }}></i>
                            {card.category_name}
                        </span>
                    )}
                    <StatusBadge status={card.status} />
                </div>

                {/* Title */}
                <h3 style={{ fontSize: 15, fontWeight: 700, color: NAVY, lineHeight: 1.4, margin: 0 }}>
                    {card.title || tr('Fiche de révision', 'Revision sheet')}
                </h3>

                {/* Summary (truncated) */}
                {card.summary && (
                    <p style={{
                        fontSize: 13, color: '#6b7280', lineHeight: 1.55, margin: 0,
                        display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical',
                        overflow: 'hidden',
                    }}>
                        {card.summary}
                    </p>
                )}

                {/* Source */}
                {card.source && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, color: '#9ca3af' }}>
                        <i className="fas fa-book-open"></i>
                        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {card.source}
                        </span>
                    </div>
                )}

                {/* Date */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, color: '#9ca3af' }}>
                    <i className="fas fa-calendar-alt"></i>
                    <span>{fmtDate(card.created_at)}</span>
                </div>
            </div>

            {/* Footer actions */}
            <div style={{
                padding: '11px 18px', borderTop: '1px solid #f3f4f6',
                display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8,
            }}>
                <button
                    onClick={() => onView(card)}
                    style={{
                        flex: 1, padding: '8px 14px', borderRadius: 8,
                        border: `1.5px solid ${TEAL}`, background: 'white',
                        color: TEAL, fontSize: 13, fontWeight: 600,
                        cursor: 'pointer', fontFamily: 'inherit',
                        display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
                        transition: 'all .15s',
                    }}
                    onMouseEnter={e => { e.currentTarget.style.background = TEAL; e.currentTarget.style.color = 'white'; }}
                    onMouseLeave={e => { e.currentTarget.style.background = 'white'; e.currentTarget.style.color = TEAL; }}
                >
                    <i className="fas fa-eye"></i>
                    {tr('Voir', 'View')}
                </button>
                <button
                    onClick={() => onDelete(card.id)}
                    disabled={deleting}
                    style={{
                        padding: '8px 14px', borderRadius: 8,
                        border: '1.5px solid #fee2e2', background: 'white',
                        color: '#ef4444', fontSize: 13, fontWeight: 600,
                        cursor: deleting ? 'not-allowed' : 'pointer', fontFamily: 'inherit',
                        display: 'flex', alignItems: 'center', gap: 6,
                        opacity: deleting ? 0.6 : 1, transition: 'all .15s',
                    }}
                    onMouseEnter={e => { if (!deleting) { e.currentTarget.style.background = '#fee2e2'; } }}
                    onMouseLeave={e => { e.currentTarget.style.background = 'white'; }}
                >
                    <i className={deleting ? 'fas fa-circle-notch fa-spin' : 'fas fa-trash-alt'}></i>
                </button>
            </div>
        </div>
    );
}

// ── Detail view ───────────────────────────────────────────────────────────────
function DetailView({ card, onBack, onDelete, deleting }) {
    return (
        <div style={{ background: '#F8FAFB', minHeight: '100vh', paddingBottom: 60 }}>
            <div style={{ ...W, paddingTop: 28 }}>

                {/* Back button */}
                <button
                    onClick={onBack}
                    style={{
                        display: 'inline-flex', alignItems: 'center', gap: 8,
                        background: 'white', border: '1.5px solid #e5e7eb', borderRadius: 10,
                        color: '#374151', fontSize: 13, fontWeight: 600,
                        padding: '9px 18px', cursor: 'pointer', fontFamily: 'inherit',
                        marginBottom: 24, transition: 'all .15s',
                        boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
                    }}
                    onMouseEnter={e => { e.currentTarget.style.borderColor = TEAL; e.currentTarget.style.color = TEAL; }}
                    onMouseLeave={e => { e.currentTarget.style.borderColor = '#e5e7eb'; e.currentTarget.style.color = '#374151'; }}
                >
                    <i className="fas fa-arrow-left"></i>
                    {tr('Retour aux fiches', 'Back to sheets')}
                </button>

                {/* Card header */}
                <div style={{
                    background: `linear-gradient(135deg, ${NAVY} 0%, #243758 60%, #2d4470 100%)`,
                    borderRadius: 20, padding: '32px 36px', marginBottom: 24,
                    boxShadow: '0 4px 20px rgba(27,42,74,0.18)',
                }}>
                    <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 20, flexWrap: 'wrap' }}>
                        <div style={{ flex: 1, minWidth: 0 }}>
                            {/* Category tag */}
                            {card.category_name && (
                                <span style={{
                                    display: 'inline-flex', alignItems: 'center', gap: 6,
                                    fontSize: 11, fontWeight: 700, padding: '4px 12px', borderRadius: 20,
                                    background: `${TEAL}25`, color: TEAL,
                                    border: `1px solid ${TEAL}50`, marginBottom: 14,
                                }}>
                                    <i className="fas fa-tag"></i>
                                    {card.category_name}
                                </span>
                            )}

                            {/* Title */}
                            <h1 style={{
                                fontSize: 26, fontWeight: 800, color: 'white',
                                margin: '0 0 16px', lineHeight: 1.3,
                            }}>
                                {card.title || tr('Fiche de révision', 'Revision sheet')}
                            </h1>

                            {/* Meta */}
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 18 }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 13, color: 'rgba(255,255,255,0.65)' }}>
                                    <i className="fas fa-calendar-alt"></i>
                                    <span>{fmtDate(card.created_at)}</span>
                                </div>
                                {card.source && (
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 13, color: 'rgba(255,255,255,0.65)' }}>
                                        <i className="fas fa-book-open"></i>
                                        <span>{card.source}</span>
                                    </div>
                                )}
                                <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 13 }}>
                                    <StatusBadge status={card.status} />
                                </div>
                            </div>
                        </div>

                        {/* Brain icon */}
                        <div style={{
                            width: 64, height: 64, borderRadius: 18,
                            background: `${TEAL}20`, border: `1.5px solid ${TEAL}40`,
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            fontSize: 26, color: TEAL, flexShrink: 0,
                        }}>
                            <i className="fas fa-brain"></i>
                        </div>
                    </div>
                </div>

                {/* Summary highlighted box */}
                {card.summary && (
                    <div style={{
                        background: `linear-gradient(135deg, #e8f8f5, #f0fdf9)`,
                        border: `1.5px solid ${TEAL}40`,
                        borderRadius: 14, padding: '18px 22px', marginBottom: 20,
                        display: 'flex', gap: 14, alignItems: 'flex-start',
                    }}>
                        <div style={{
                            width: 36, height: 36, borderRadius: 10, flexShrink: 0,
                            background: TEAL, display: 'flex', alignItems: 'center',
                            justifyContent: 'center', color: 'white', fontSize: 16,
                        }}>
                            <i className="fas fa-lightbulb"></i>
                        </div>
                        <div>
                            <div style={{ fontSize: 11, fontWeight: 700, color: TEAL, textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: 6 }}>
                                {tr('Résumé', 'Summary')}
                            </div>
                            <p style={{ fontSize: 14, color: '#1e4040', lineHeight: 1.65, margin: 0 }}>
                                {card.summary}
                            </p>
                        </div>
                    </div>
                )}

                {/* Key points */}
                {Array.isArray(card.key_points) && card.key_points.length > 0 && (
                    <div style={{
                        background: 'white', borderRadius: 14,
                        border: '1px solid #f0f0f0', padding: '20px 24px',
                        marginBottom: 20,
                        boxShadow: '0 1px 4px rgba(0,0,0,0.04)',
                    }}>
                        <h2 style={{ fontSize: 15, fontWeight: 800, color: NAVY, margin: '0 0 14px', display: 'flex', alignItems: 'center', gap: 8 }}>
                            <i className="fas fa-list-check" style={{ color: TEAL }}></i>
                            {tr('Points clés', 'Key points')}
                        </h2>
                        <ul style={{ margin: 0, padding: 0, listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 10 }}>
                            {card.key_points.map((point, i) => (
                                <li key={i} style={{
                                    display: 'flex', gap: 12, alignItems: 'flex-start',
                                    padding: '10px 14px', borderRadius: 10,
                                    background: i % 2 === 0 ? '#f8fafb' : 'white',
                                    border: '1px solid #f3f4f6',
                                }}>
                                    <span style={{
                                        width: 22, height: 22, borderRadius: '50%',
                                        background: `${TEAL}18`, color: TEAL,
                                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                                        fontSize: 11, fontWeight: 800, flexShrink: 0, marginTop: 1,
                                    }}>
                                        {i + 1}
                                    </span>
                                    <span style={{ fontSize: 14, color: '#374151', lineHeight: 1.55 }}>{point}</span>
                                </li>
                            ))}
                        </ul>
                    </div>
                )}

                {/* Main content */}
                {card.content && (
                    <div style={{
                        background: 'white', borderRadius: 16,
                        border: '1px solid #f0f0f0', padding: '28px 32px',
                        marginBottom: 24,
                        boxShadow: '0 1px 4px rgba(0,0,0,0.04)',
                    }}>
                        <h2 style={{ fontSize: 15, fontWeight: 800, color: NAVY, margin: '0 0 20px', display: 'flex', alignItems: 'center', gap: 8 }}>
                            <i className="fas fa-file-lines" style={{ color: TEAL }}></i>
                            {tr('Contenu de la fiche', 'Sheet content')}
                        </h2>
                        <div
                            style={{ fontSize: 14, lineHeight: 1.7, color: '#374151', whiteSpace: 'pre-wrap' }}
                            dangerouslySetInnerHTML={{ __html: markdownToHtml(card.content) }}
                        />
                    </div>
                )}

                {/* Action buttons */}
                <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                    <button
                        onClick={onBack}
                        style={{
                            padding: '12px 24px', borderRadius: 10,
                            border: '1.5px solid #e5e7eb', background: 'white',
                            color: '#374151', fontSize: 14, fontWeight: 600,
                            cursor: 'pointer', fontFamily: 'inherit',
                            display: 'flex', alignItems: 'center', gap: 8,
                            transition: 'all .15s',
                        }}
                        onMouseEnter={e => { e.currentTarget.style.borderColor = TEAL; e.currentTarget.style.color = TEAL; }}
                        onMouseLeave={e => { e.currentTarget.style.borderColor = '#e5e7eb'; e.currentTarget.style.color = '#374151'; }}
                    >
                        <i className="fas fa-arrow-left"></i>
                        {tr('Retour', 'Back')}
                    </button>
                    <button
                        onClick={() => onDelete(card.id)}
                        disabled={deleting}
                        style={{
                            padding: '12px 24px', borderRadius: 10,
                            border: '1.5px solid #fca5a5',
                            background: deleting ? '#fef2f2' : 'white',
                            color: '#ef4444', fontSize: 14, fontWeight: 600,
                            cursor: deleting ? 'not-allowed' : 'pointer', fontFamily: 'inherit',
                            display: 'flex', alignItems: 'center', gap: 8,
                            opacity: deleting ? 0.7 : 1, transition: 'all .15s',
                        }}
                        onMouseEnter={e => { if (!deleting) e.currentTarget.style.background = '#fee2e2'; }}
                        onMouseLeave={e => { e.currentTarget.style.background = deleting ? '#fef2f2' : 'white'; }}
                    >
                        <i className={deleting ? 'fas fa-circle-notch fa-spin' : 'fas fa-trash-alt'}></i>
                        {deleting ? tr('Suppression...', 'Deleting...') : tr('Supprimer', 'Delete')}
                    </button>
                </div>
            </div>
        </div>
    );
}

// ── Main Page ─────────────────────────────────────────────────────────────────
export default function RevisionCards() {
    const { t } = useLang();

    // Views
    const [selectedCard, setSelectedCard] = useState(null);

    // Data
    const [cards, setCards]           = useState([]);
    const [categories, setCategories] = useState([]);

    // UI states
    const [loading, setLoading]         = useState(true);
    const [generating, setGenerating]   = useState(false);
    const [deletingId, setDeletingId]   = useState(null);
    const [error, setError]             = useState('');
    const [genError, setGenError]       = useState('');
    const [genSuccess, setGenSuccess]   = useState('');

    // Generate form
    const [selectedCategory, setSelectedCategory] = useState('');
    const [selectedNiveau, setSelectedNiveau]     = useState('');
    const [matiere, setMatiere]                   = useState('');
    const [ues, setUes]                           = useState([]);
    const [uesLoading, setUesLoading]             = useState(false);

    const NIVEAUX = ['BTS1', 'BTS2', 'Licence 1', 'Licence 2', 'Licence 3', 'Master 1', 'Master 2'];

    // ── Fetch cards ──────────────────────────────────────────────────────────
    const fetchCards = () => {
        setLoading(true);
        setError('');
        api.get('/api/revision-cards')
            .then(r => setCards(r.data?.data || r.data || []))
            .catch(() => setError(tr('Impossible de charger les fiches. Veuillez réessayer.', 'Could not load the sheets. Please try again.')))
            .finally(() => setLoading(false));
    };

    useEffect(() => {
        fetchCards();
        api.get('/api/public/categories')
            .then(r => setCategories(r.data?.data || []))
            .catch(() => {});
    }, []);

    useEffect(() => {
        if (!selectedCategory) { setUes([]); return; }
        setUesLoading(true);
        setMatiere('');
        const params = {};
        if (selectedNiveau) {
            const match = selectedNiveau.match(/(\d+)/);
            if (match) params.annee = match[1];
        }
        api.get(`/api/public/categories/${selectedCategory}/ues`, { params })
            .then(r => setUes(r.data?.ues || []))
            .catch(() => setUes([]))
            .finally(() => setUesLoading(false));
    }, [selectedCategory, selectedNiveau]);

    // ── Generate ─────────────────────────────────────────────────────────────
    const handleGenerate = async () => {
        if (!selectedCategory || !selectedNiveau || !matiere.trim()) {
            setGenError(tr('Veuillez remplir tous les champs : spécialité, niveau et matière.', 'Please fill in all fields: specialty, level and subject.'));
            return;
        }
        setGenError('');
        setGenSuccess('');
        setGenerating(true);
        try {
            const res = await api.post('/api/revision-cards/generate', {
                category_id: selectedCategory,
                niveau: selectedNiveau,
                matiere: matiere.trim(),
            });
            const newCard = res.data?.data || res.data;
            setCards(prev => [newCard, ...prev]);
            setGenSuccess(tr('Fiche générée avec succès !', 'Sheet generated successfully!'));
            setSelectedCategory('');
            setSelectedNiveau('');
            setMatiere('');
            setTimeout(() => setGenSuccess(''), 4000);
        } catch (err) {
            const msg = err.response?.data?.message || tr("Une erreur s'est produite lors de la génération.", 'An error occurred during generation.');
            setGenError(msg);
        } finally {
            setGenerating(false);
        }
    };

    // ── Delete ────────────────────────────────────────────────────────────────
    const handleDelete = async (id) => {
        if (!window.confirm(tr('Supprimer cette fiche de révision ?', 'Delete this revision sheet?'))) return;
        setDeletingId(id);
        try {
            await api.delete(`/api/revision-cards/${id}`);
            setCards(prev => prev.filter(c => c.id !== id));
            if (selectedCard?.id === id) setSelectedCard(null);
        } catch {
            alert(tr('Impossible de supprimer cette fiche. Veuillez réessayer.', 'Could not delete this sheet. Please try again.'));
        } finally {
            setDeletingId(null);
        }
    };

    // ── Detail view ───────────────────────────────────────────────────────────
    if (selectedCard) {
        return (
            <DetailView
                card={selectedCard}
                onBack={() => setSelectedCard(null)}
                onDelete={async (id) => { await handleDelete(id); }}
                deleting={deletingId === selectedCard.id}
            />
        );
    }

    // ── List view ─────────────────────────────────────────────────────────────
    return (
        <div style={{ background: '#F8FAFB', minHeight: '100vh', paddingBottom: 60 }}>

            {/* ── Hero Header ── */}
            <section style={{
                background: `linear-gradient(135deg, ${NAVY} 0%, #243758 55%, ${TEAL2}55 100%)`,
                padding: '44px 0 48px',
            }}>
                <div style={{ ...W, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 24, flexWrap: 'wrap' }}>
                    <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
                            <div style={{
                                width: 42, height: 42, borderRadius: 12,
                                background: `${TEAL}25`, border: `1.5px solid ${TEAL}50`,
                                display: 'flex', alignItems: 'center', justifyContent: 'center',
                                fontSize: 20, color: TEAL,
                            }}>
                                <i className="fas fa-brain"></i>
                            </div>
                            <span style={{ fontSize: 12, fontWeight: 700, color: TEAL, letterSpacing: 1, textTransform: 'uppercase' }}>
                                INSAM-IA
                            </span>
                        </div>
                        <h1 style={{ fontSize: 32, fontWeight: 800, color: 'white', margin: '0 0 12px', lineHeight: 1.2 }}>
                            {tr('Fiches de Révision', 'Revision Sheets')}{' '}
                            <span style={{ color: TEAL }}>IA</span>
                            {' '}<i className="fas fa-sparkles" style={{ fontSize: 22, color: TEAL, verticalAlign: 'middle' }}></i>
                        </h1>
                        <p style={{ color: 'rgba(255,255,255,0.65)', fontSize: 15, maxWidth: 520, margin: 0, lineHeight: 1.6 }}>
                            {tr('Générez des fiches de révision intelligentes à partir de vos formations', 'Generate smart revision sheets from your programmes')}
                        </p>
                    </div>

                    {/* Count badge */}
                    {!loading && cards.length > 0 && (
                        <div style={{
                            background: 'rgba(255,255,255,0.1)', backdropFilter: 'blur(8px)',
                            border: '1.5px solid rgba(255,255,255,0.15)',
                            borderRadius: 16, padding: '16px 28px', textAlign: 'center',
                        }}>
                            <div style={{ fontSize: 34, fontWeight: 800, color: 'white', lineHeight: 1 }}>{cards.length}</div>
                            <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.60)', marginTop: 4 }}>{tr(`fiche${cards.length !== 1 ? 's' : ''} créée${cards.length !== 1 ? 's' : ''}`, `sheet${cards.length !== 1 ? 's' : ''} created`)}</div>
                        </div>
                    )}
                </div>
            </section>

            <div style={{ ...W, paddingTop: 28 }}>

                {/* ── Generate card ── */}
                <div style={{
                    background: 'white', borderRadius: 18,
                    border: '1px solid #e5e7eb',
                    boxShadow: '0 2px 12px rgba(91,188,180,0.08)',
                    padding: '26px 28px', marginBottom: 32,
                }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 18 }}>
                        <div style={{
                            width: 36, height: 36, borderRadius: 10,
                            background: '#e8f8f5', color: TEAL,
                            display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16,
                        }}>
                            <i className="fas fa-wand-magic-sparkles"></i>
                        </div>
                        <h2 style={{ fontSize: 16, fontWeight: 800, color: NAVY, margin: 0 }}>
                            {tr('Générer une nouvelle fiche', 'Generate a new sheet')}
                        </h2>
                    </div>

                    <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', alignItems: 'flex-end' }}>
                        {/* Spécialité select */}
                        <div style={{ flex: '1 1 200px' }}>
                            <label style={{ fontSize: 12, fontWeight: 600, color: '#374151', display: 'block', marginBottom: 6 }}>
                                {tr('Spécialité', 'Specialty')}
                            </label>
                            <div style={{ position: 'relative' }}>
                                <i className="fas fa-graduation-cap" style={{
                                    position: 'absolute', left: 12, top: '50%',
                                    transform: 'translateY(-50%)', color: '#9ca3af', fontSize: 13, pointerEvents: 'none',
                                }}></i>
                                <select
                                    value={selectedCategory}
                                    onChange={e => { setSelectedCategory(e.target.value); setGenError(''); }}
                                    disabled={generating}
                                    style={{
                                        width: '100%', paddingLeft: 36, paddingRight: 32, paddingTop: 10, paddingBottom: 10,
                                        border: `1.5px solid ${genError && !selectedCategory ? '#ef4444' : selectedCategory ? TEAL : '#e5e7eb'}`,
                                        borderRadius: 10, fontSize: 14, color: selectedCategory ? NAVY : '#9ca3af',
                                        background: selectedCategory ? '#f0fdf9' : 'white',
                                        outline: 'none', appearance: 'none', fontFamily: 'inherit',
                                        fontWeight: selectedCategory ? 600 : 400, cursor: generating ? 'not-allowed' : 'pointer',
                                        transition: 'border-color .15s', boxSizing: 'border-box',
                                    }}
                                    onFocus={e => { e.target.style.borderColor = TEAL; e.target.style.boxShadow = `0 0 0 3px ${TEAL}20`; }}
                                    onBlur={e => { e.target.style.borderColor = selectedCategory ? TEAL : '#e5e7eb'; e.target.style.boxShadow = 'none'; }}
                                >
                                    <option value="">{tr('-- Spécialité --', '-- Specialty --')}</option>
                                    {categories.map(c => (
                                        <option key={c.id} value={c.id}>{c.name}</option>
                                    ))}
                                </select>
                                <i className="fas fa-chevron-down" style={{
                                    position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)',
                                    fontSize: 10, color: '#9ca3af', pointerEvents: 'none',
                                }}></i>
                            </div>
                        </div>

                        {/* Niveau select */}
                        <div style={{ flex: '1 1 160px' }}>
                            <label style={{ fontSize: 12, fontWeight: 600, color: '#374151', display: 'block', marginBottom: 6 }}>
                                {tr('Niveau', 'Level')}
                            </label>
                            <div style={{ position: 'relative' }}>
                                <i className="fas fa-layer-group" style={{
                                    position: 'absolute', left: 12, top: '50%',
                                    transform: 'translateY(-50%)', color: '#9ca3af', fontSize: 13, pointerEvents: 'none',
                                }}></i>
                                <select
                                    value={selectedNiveau}
                                    onChange={e => { setSelectedNiveau(e.target.value); setGenError(''); }}
                                    disabled={generating}
                                    style={{
                                        width: '100%', paddingLeft: 36, paddingRight: 32, paddingTop: 10, paddingBottom: 10,
                                        border: `1.5px solid ${genError && !selectedNiveau ? '#ef4444' : selectedNiveau ? TEAL : '#e5e7eb'}`,
                                        borderRadius: 10, fontSize: 14, color: selectedNiveau ? NAVY : '#9ca3af',
                                        background: selectedNiveau ? '#f0fdf9' : 'white',
                                        outline: 'none', appearance: 'none', fontFamily: 'inherit',
                                        fontWeight: selectedNiveau ? 600 : 400, cursor: generating ? 'not-allowed' : 'pointer',
                                        transition: 'border-color .15s', boxSizing: 'border-box',
                                    }}
                                    onFocus={e => { e.target.style.borderColor = TEAL; e.target.style.boxShadow = `0 0 0 3px ${TEAL}20`; }}
                                    onBlur={e => { e.target.style.borderColor = selectedNiveau ? TEAL : '#e5e7eb'; e.target.style.boxShadow = 'none'; }}
                                >
                                    <option value="">{tr('-- Niveau --', '-- Level --')}</option>
                                    {NIVEAUX.map(n => (
                                        <option key={n} value={n}>{isEn() ? n.replace(/^BTS/, 'HND').replace(/^Licence/, 'Bachelor') : n}</option>
                                    ))}
                                </select>
                                <i className="fas fa-chevron-down" style={{
                                    position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)',
                                    fontSize: 10, color: '#9ca3af', pointerEvents: 'none',
                                }}></i>
                            </div>
                        </div>

                        {/* Matière / UE select */}
                        <div style={{ flex: '1 1 200px' }}>
                            <label style={{ fontSize: 12, fontWeight: 600, color: '#374151', display: 'block', marginBottom: 6 }}>
                                {tr('Matière (UE)', 'Subject (course unit)')}
                            </label>
                            <div style={{ position: 'relative' }}>
                                <i className={uesLoading ? "fas fa-spinner fa-spin" : "fas fa-book"} style={{
                                    position: 'absolute', left: 12, top: '50%',
                                    transform: 'translateY(-50%)', color: '#9ca3af', fontSize: 13, pointerEvents: 'none',
                                }}></i>
                                <select
                                    value={matiere}
                                    onChange={e => { setMatiere(e.target.value); setGenError(''); }}
                                    disabled={generating || !selectedCategory}
                                    style={{
                                        width: '100%', paddingLeft: 36, paddingRight: 30, paddingTop: 10, paddingBottom: 10,
                                        border: `1.5px solid ${genError && !matiere.trim() ? '#ef4444' : matiere.trim() ? TEAL : '#e5e7eb'}`,
                                        borderRadius: 10, fontSize: 14, color: matiere ? NAVY : '#9ca3af',
                                        background: matiere.trim() ? '#f0fdf9' : 'white',
                                        outline: 'none', fontFamily: 'inherit', appearance: 'none',
                                        fontWeight: matiere.trim() ? 600 : 400,
                                        transition: 'border-color .15s', boxSizing: 'border-box',
                                        cursor: !selectedCategory ? 'not-allowed' : 'pointer',
                                    }}
                                    onFocus={e => { e.target.style.borderColor = TEAL; e.target.style.boxShadow = `0 0 0 3px ${TEAL}20`; }}
                                    onBlur={e => { e.target.style.borderColor = matiere.trim() ? TEAL : '#e5e7eb'; e.target.style.boxShadow = 'none'; }}
                                >
                                    <option value="">{!selectedCategory ? tr('-- Choisir une spécialité d\'abord --', '-- Choose a specialty first --') : uesLoading ? tr('Chargement...', 'Loading...') : tr(`-- Choisir une UE (${ues.length}) --`, `-- Choose a course unit (${ues.length}) --`)}</option>
                                    {ues.map(ue => (
                                        <option key={ue.id} value={ue.nom.trim()}>{ue.code ? `${ue.code.trim()} - ` : ''}{ue.nom.trim()}</option>
                                    ))}
                                </select>
                                <i className="fas fa-chevron-down" style={{
                                    position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)',
                                    fontSize: 10, color: '#9ca3af', pointerEvents: 'none',
                                }}></i>
                            </div>
                        </div>

                        {/* Generate button */}
                        <button
                            onClick={handleGenerate}
                            disabled={generating}
                            style={{
                                padding: '10px 24px', borderRadius: 10, border: 'none',
                                background: generating
                                    ? '#d1d5db'
                                    : `linear-gradient(135deg, ${TEAL}, ${TEAL2})`,
                                color: 'white', fontSize: 14, fontWeight: 700,
                                cursor: generating ? 'not-allowed' : 'pointer',
                                fontFamily: 'inherit',
                                display: 'flex', alignItems: 'center', gap: 8,
                                boxShadow: generating ? 'none' : '0 4px 14px rgba(91,188,180,0.35)',
                                transition: 'all .2s', whiteSpace: 'nowrap',
                                height: 42,
                            }}
                            onMouseEnter={e => { if (!generating) e.currentTarget.style.boxShadow = '0 6px 20px rgba(91,188,180,0.50)'; }}
                            onMouseLeave={e => { if (!generating) e.currentTarget.style.boxShadow = '0 4px 14px rgba(91,188,180,0.35)'; }}
                        >
                            {generating
                                ? <><i className="fas fa-circle-notch fa-spin"></i>{tr('Génération en cours...', 'Generating...')}</>
                                : <><i className="fas fa-sparkles"></i>{tr('Générer une fiche', 'Generate a sheet')}</>
                            }
                        </button>
                    </div>

                    {/* Generating progress hint */}
                    {generating && (
                        <div style={{
                            marginTop: 16, padding: '12px 16px', borderRadius: 10,
                            background: '#fffbeb', border: '1px solid #fcd34d',
                            display: 'flex', alignItems: 'center', gap: 10,
                            fontSize: 13, color: '#92400e',
                        }}>
                            <i className="fas fa-hourglass-half fa-spin"></i>
                            {tr("L'IA analyse le contenu de votre formation et génère votre fiche... Cela peut prendre 10 à 20 secondes.", 'The AI is analysing your programme content and generating your sheet... This may take 10 to 20 seconds.')}
                        </div>
                    )}

                    {/* Success message */}
                    {genSuccess && (
                        <div style={{
                            marginTop: 14, padding: '11px 16px', borderRadius: 10,
                            background: '#d1fae5', border: '1px solid #6ee7b7',
                            display: 'flex', alignItems: 'center', gap: 10,
                            fontSize: 13, color: '#065f46',
                        }}>
                            <i className="fas fa-check-circle"></i>
                            {genSuccess}
                        </div>
                    )}

                    {/* Error message */}
                    {genError && (
                        <div style={{
                            marginTop: 14, padding: '11px 16px', borderRadius: 10,
                            background: '#fee2e2', border: '1px solid #fca5a5',
                            display: 'flex', alignItems: 'center', gap: 10,
                            fontSize: 13, color: '#991b1b',
                        }}>
                            <i className="fas fa-exclamation-circle"></i>
                            {genError}
                        </div>
                    )}
                </div>

                {/* ── Error loading cards ── */}
                {error && (
                    <div style={{
                        padding: '14px 18px', borderRadius: 12, marginBottom: 24,
                        background: '#fee2e2', border: '1px solid #fca5a5',
                        display: 'flex', alignItems: 'center', gap: 10,
                        fontSize: 14, color: '#991b1b',
                    }}>
                        <i className="fas fa-exclamation-triangle"></i>
                        {error}
                        <button
                            onClick={fetchCards}
                            style={{
                                marginLeft: 'auto', padding: '6px 14px', borderRadius: 8,
                                border: '1.5px solid #fca5a5', background: 'white',
                                color: '#ef4444', fontSize: 12, fontWeight: 600,
                                cursor: 'pointer', fontFamily: 'inherit',
                            }}
                        >
                            {tr('Réessayer', 'Retry')}
                        </button>
                    </div>
                )}

                {/* ── Section title ── */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
                    <h2 style={{ fontSize: 18, fontWeight: 800, color: NAVY, margin: 0 }}>
                        <i className="fas fa-layer-group" style={{ color: TEAL, marginRight: 10, fontSize: 16 }}></i>
                        {tr('Mes fiches de révision', 'My revision sheets')}
                        {!loading && cards.length > 0 && (
                            <span style={{
                                marginLeft: 10, fontSize: 13, fontWeight: 700,
                                background: '#e8f8f5', color: TEAL,
                                padding: '2px 10px', borderRadius: 20,
                            }}>
                                {cards.length}
                            </span>
                        )}
                    </h2>
                    {!loading && cards.length > 0 && (
                        <button
                            onClick={fetchCards}
                            style={{
                                background: 'white', border: '1.5px solid #e5e7eb', borderRadius: 8,
                                color: '#6b7280', fontSize: 12, fontWeight: 600,
                                padding: '7px 14px', cursor: 'pointer', fontFamily: 'inherit',
                                display: 'flex', alignItems: 'center', gap: 6,
                                transition: 'all .15s',
                            }}
                            onMouseEnter={e => { e.currentTarget.style.borderColor = TEAL; e.currentTarget.style.color = TEAL; }}
                            onMouseLeave={e => { e.currentTarget.style.borderColor = '#e5e7eb'; e.currentTarget.style.color = '#6b7280'; }}
                        >
                            <i className="fas fa-refresh"></i>
                            {tr('Actualiser', 'Refresh')}
                        </button>
                    )}
                </div>

                {/* ── Loading skeleton ── */}
                {loading && (
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 20 }}>
                        {Array.from({ length: 6 }).map((_, i) => (
                            <div key={i} style={{ background: 'white', borderRadius: 16, border: '1px solid #f0f0f0', overflow: 'hidden', height: 220 }}>
                                <div style={{ height: 4, background: '#f3f4f6' }} />
                                <div style={{ padding: '16px 18px' }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12 }}>
                                        <div style={{ width: 80, height: 20, borderRadius: 10, background: '#f3f4f6' }} />
                                        <div style={{ width: 60, height: 20, borderRadius: 10, background: '#f3f4f6' }} />
                                    </div>
                                    <div style={{ width: '75%', height: 16, borderRadius: 4, background: '#f3f4f6', marginBottom: 10 }} />
                                    <div style={{ width: '100%', height: 12, borderRadius: 4, background: '#f3f4f6', marginBottom: 6 }} />
                                    <div style={{ width: '85%', height: 12, borderRadius: 4, background: '#f3f4f6', marginBottom: 6 }} />
                                    <div style={{ width: '60%', height: 12, borderRadius: 4, background: '#f3f4f6' }} />
                                </div>
                            </div>
                        ))}
                    </div>
                )}

                {/* ── Empty state ── */}
                {!loading && !error && cards.length === 0 && (
                    <div style={{ textAlign: 'center', padding: '72px 20px' }}>
                        <div style={{
                            width: 88, height: 88, borderRadius: 22,
                            background: '#f3f4f6',
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            margin: '0 auto 22px', fontSize: 36, color: '#d1d5db',
                        }}>
                            <i className="fas fa-brain"></i>
                        </div>
                        <h3 style={{ fontSize: 20, fontWeight: 700, color: NAVY, marginBottom: 8 }}>
                            {tr('Aucune fiche de révision', 'No revision sheets')}
                        </h3>
                        <p style={{ color: '#9ca3af', fontSize: 14, marginBottom: 28, lineHeight: 1.6 }}>
                            {tr("Vous n'avez pas encore généré de fiche de révision.", "You haven't generated any revision sheet yet.")}<br />
                            {tr("Sélectionnez une formation et laissez l'IA créer votre première fiche !", 'Select a programme and let the AI create your first sheet!')}
                        </p>
                        <button
                            onClick={() => document.querySelector('select')?.focus()}
                            style={{
                                background: `linear-gradient(135deg, ${TEAL}, ${TEAL2})`,
                                color: 'white', border: 'none', borderRadius: 12,
                                padding: '13px 28px', fontSize: 14, fontWeight: 700,
                                cursor: 'pointer', fontFamily: 'inherit',
                                boxShadow: '0 4px 14px rgba(91,188,180,0.35)',
                                display: 'inline-flex', alignItems: 'center', gap: 8,
                            }}
                        >
                            <i className="fas fa-wand-magic-sparkles"></i>
                            {tr('Générez votre première fiche', 'Generate your first sheet')}
                        </button>
                    </div>
                )}

                {/* ── Cards grid ── */}
                {!loading && cards.length > 0 && (
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 20 }}>
                        {cards.map(card => (
                            <RevisionCardItem
                                key={card.id}
                                card={card}
                                onView={setSelectedCard}
                                onDelete={handleDelete}
                                deleting={deletingId === card.id}
                            />
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
