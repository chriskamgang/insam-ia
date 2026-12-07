import { useParams, Link } from 'react-router-dom';
import { useEffect, useState } from 'react';
import api from '../api';
import { tr } from '../i18n';

const TEAL = '#5BBCB4';
const NAVY = '#1B2A4A';

function markdownToHtml(md) {
    if (!md) return '';
    let html = md;
    // Code blocks
    html = html.replace(/```(\w*)\n([\s\S]*?)```/g, (_, lang, code) =>
        `<pre style="background:#1e293b;color:#e2e8f0;padding:16px;border-radius:10px;overflow-x:auto;font-size:13px;line-height:1.6;margin:12px 0"><code>${code.replace(/</g,'&lt;').replace(/>/g,'&gt;')}</code></pre>`
    );
    // Tables
    html = html.replace(/(\|.+\|)\n(\|[-| :]+\|)\n((?:\|.+\|\n?)+)/g, (_, header, sep, body) => {
        const ths = header.split('|').filter(c => c.trim()).map(c => `<th style="padding:10px 14px;background:${NAVY};color:white;font-weight:600;font-size:13px;text-align:left">${c.trim()}</th>`).join('');
        const rows = body.trim().split('\n').map((row, ri) => {
            const tds = row.split('|').filter(c => c.trim()).map(c => `<td style="padding:9px 14px;font-size:13px;border-bottom:1px solid #f0f0f0">${c.trim()}</td>`).join('');
            return `<tr style="background:${ri % 2 ? '#f8fafb' : 'white'}">${tds}</tr>`;
        }).join('');
        return `<div style="overflow-x:auto;margin:12px 0"><table style="width:100%;border-collapse:collapse;border-radius:10px;overflow:hidden;border:1px solid #e5e7eb"><thead><tr>${ths}</tr></thead><tbody>${rows}</tbody></table></div>`;
    });
    // Headers
    html = html.replace(/^#### (.+)$/gm, `<h4 style="font-size:15px;font-weight:700;color:${NAVY};margin:18px 0 8px;padding-left:12px;border-left:3px solid ${TEAL}">$1</h4>`);
    html = html.replace(/^### (.+)$/gm, `<h3 style="font-size:17px;font-weight:700;color:${NAVY};margin:20px 0 10px">$1</h3>`);
    html = html.replace(/^## (.+)$/gm, `<h2 style="font-size:19px;font-weight:800;color:${NAVY};margin:24px 0 12px">$2</h2>`);
    html = html.replace(/^# (.+)$/gm, `<h1 style="font-size:22px;font-weight:800;color:${NAVY};margin:28px 0 14px">$1</h1>`);
    // Bold, italic, inline code
    html = html.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
    html = html.replace(/\*(.+?)\*/g, '<em>$1</em>');
    html = html.replace(/`([^`]+)`/g, `<code style="background:#fce4ec;color:#c62828;padding:2px 6px;border-radius:4px;font-size:12px">$1</code>`);
    // Links
    html = html.replace(/\[([^\]]+)\]\(([^)]+)\)/g, `<a href="$2" target="_blank" rel="noopener" style="color:${TEAL};text-decoration:underline">$1</a>`);
    // Lists
    html = html.replace(/^- (.+)$/gm, `<li style="margin:4px 0;padding-left:4px">$1</li>`);
    html = html.replace(/(<li.*<\/li>\n?)+/g, m => `<ul style="margin:8px 0;padding-left:20px">${m}</ul>`);
    // Paragraphs
    html = html.replace(/\n\n/g, '</p><p style="margin:8px 0;line-height:1.7">');
    html = `<p style="margin:8px 0;line-height:1.7">${html}</p>`;
    return html;
}

export default function CoursDetail() {
    const { id } = useParams();
    const [ue, setUe] = useState(null);
    const [loading, setLoading] = useState(true);
    const [selectedDoc, setSelectedDoc] = useState(null);

    useEffect(() => {
        setLoading(true);
        api.get(`/api/public/ues/${id}`)
            .then(r => {
                const data = r.data.ue;
                setUe(data);
                if (data?.knowledge_documents?.length > 0) {
                    setSelectedDoc(data.knowledge_documents[0]);
                }
            })
            .catch(() => {})
            .finally(() => setLoading(false));
    }, [id]);

    if (loading) {
        return (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '60vh' }}>
                <div style={{ textAlign: 'center' }}>
                    <div style={{ width: 40, height: 40, border: '3px solid #e5e7eb', borderTopColor: TEAL, borderRadius: '50%', margin: '0 auto 14px', animation: 'spin 0.8s linear infinite' }}></div>
                    <p style={{ color: '#9ca3af', fontSize: 14 }}>{tr('Chargement du cours...', 'Loading course...')}</p>
                    <style>{`@keyframes spin { to { transform: rotate(360deg) } }`}</style>
                </div>
            </div>
        );
    }

    if (!ue) {
        return (
            <div style={{ maxWidth: 600, margin: '80px auto', textAlign: 'center', padding: '0 24px' }}>
                <i className="fas fa-exclamation-triangle" style={{ fontSize: 40, color: '#e5e7eb', marginBottom: 16 }}></i>
                <h2 style={{ color: NAVY, fontSize: 20, marginBottom: 8 }}>{tr('Cours introuvable', 'Course not found')}</h2>
                <p style={{ color: '#9ca3af', fontSize: 14, marginBottom: 20 }}>{tr("Ce cours n'existe pas ou a ete supprime.", 'This course does not exist or has been deleted.')}</p>
                <Link to="/dashboard" style={{ color: TEAL, fontWeight: 600, textDecoration: 'none' }}>
                    <i className="fas fa-arrow-left" style={{ marginRight: 6 }}></i>{tr('Retour au tableau de bord', 'Back to dashboard')}
                </Link>
            </div>
        );
    }

    const docs = ue.knowledge_documents || [];

    return (
        <div style={{ background: '#F8FAFB', minHeight: '100vh' }}>
            {/* Header */}
            <div style={{ background: `linear-gradient(135deg, ${NAVY} 0%, #243758 60%, #2d4470 100%)`, padding: '32px 0 28px' }}>
                <div style={{ maxWidth: 1200, margin: '0 auto', padding: '0 24px' }}>
                    <Link to="/dashboard" style={{ color: 'rgba(255,255,255,0.6)', fontSize: 13, textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 6, marginBottom: 14 }}>
                        <i className="fas fa-arrow-left"></i> {tr('Tableau de bord', 'Dashboard')}
                    </Link>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
                        <div style={{ width: 52, height: 52, borderRadius: 14, background: 'rgba(91,188,180,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <i className="fas fa-book-open" style={{ fontSize: 22, color: TEAL }}></i>
                        </div>
                        <div>
                            <h1 style={{ fontSize: 24, fontWeight: 800, color: 'white', margin: 0 }}>{ue.nom}</h1>
                            <div style={{ color: 'rgba(255,255,255,0.5)', fontSize: 13, marginTop: 4 }}>
                                {ue.code && <span style={{ marginRight: 12 }}><i className="fas fa-tag" style={{ marginRight: 4 }}></i>{ue.code}</span>}
                                {ue.semestre && <span style={{ marginRight: 12 }}><i className="fas fa-calendar" style={{ marginRight: 4 }}></i>{tr('Semestre', 'Semester')} {ue.semestre}</span>}
                                <span><i className="fas fa-file-alt" style={{ marginRight: 4 }}></i>{docs.length} {tr('document', 'document')}{docs.length !== 1 ? 's' : ''}</span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <div style={{ maxWidth: 1200, margin: '0 auto', padding: '24px 24px 60px' }}>
                {docs.length === 0 ? (
                    <div style={{ background: 'white', borderRadius: 16, padding: '48px 24px', textAlign: 'center', border: '1px solid #f0f0f0' }}>
                        <i className="fas fa-folder-open" style={{ fontSize: 40, color: '#e5e7eb', marginBottom: 14, display: 'block' }}></i>
                        <h3 style={{ color: NAVY, fontSize: 18, marginBottom: 8 }}>{tr('Aucun cours disponible', 'No course available')}</h3>
                        <p style={{ color: '#9ca3af', fontSize: 14 }}>{tr("Le contenu de ce cours n'a pas encore ete ajoute.", 'The content of this course has not been added yet.')}</p>
                    </div>
                ) : (
                    <div style={{ display: 'grid', gridTemplateColumns: docs.length > 1 ? '280px 1fr' : '1fr', gap: 24, alignItems: 'start' }}>
                        {/* Sidebar - document list */}
                        {docs.length > 1 && (
                            <div style={{ background: 'white', borderRadius: 16, border: '1px solid #f0f0f0', overflow: 'hidden', position: 'sticky', top: 80 }}>
                                <div style={{ padding: '16px 18px', borderBottom: '1px solid #f0f0f0' }}>
                                    <h3 style={{ fontSize: 13, fontWeight: 700, color: NAVY, margin: 0 }}>
                                        <i className="fas fa-list" style={{ color: TEAL, marginRight: 8 }}></i>
                                        {tr('Documents', 'Documents')} ({docs.length})
                                    </h3>
                                </div>
                                {docs.map((doc, i) => (
                                    <button key={doc.id} onClick={() => setSelectedDoc(doc)} style={{
                                        display: 'flex', alignItems: 'center', gap: 10,
                                        width: '100%', padding: '12px 18px', border: 'none',
                                        background: selectedDoc?.id === doc.id ? '#e8f8f5' : 'white',
                                        cursor: 'pointer', textAlign: 'left',
                                        borderBottom: i < docs.length - 1 ? '1px solid #f9fafb' : 'none',
                                        borderLeft: selectedDoc?.id === doc.id ? `3px solid ${TEAL}` : '3px solid transparent',
                                        transition: 'all .15s',
                                    }}>
                                        <i className={`fas ${doc.type === 'pdf' ? 'fa-file-pdf' : doc.type === 'exam' ? 'fa-file-alt' : 'fa-file-lines'}`}
                                           style={{ fontSize: 14, color: selectedDoc?.id === doc.id ? TEAL : '#9ca3af', flexShrink: 0 }}></i>
                                        <div style={{ flex: 1, minWidth: 0 }}>
                                            <div style={{
                                                fontSize: 12, fontWeight: selectedDoc?.id === doc.id ? 700 : 600,
                                                color: selectedDoc?.id === doc.id ? TEAL : NAVY,
                                                overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                                            }}>{doc.title}</div>
                                            {doc.type && (
                                                <span style={{ fontSize: 10, color: '#9ca3af', textTransform: 'uppercase' }}>{doc.type}</span>
                                            )}
                                        </div>
                                    </button>
                                ))}
                            </div>
                        )}

                        {/* Main content */}
                        {selectedDoc && (
                            <div style={{ background: 'white', borderRadius: 16, border: '1px solid #f0f0f0', overflow: 'hidden' }}>
                                <div style={{ padding: '18px 24px', borderBottom: '1px solid #f0f0f0', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
                                    <div>
                                        <h2 style={{ fontSize: 16, fontWeight: 700, color: NAVY, margin: 0 }}>{selectedDoc.title}</h2>
                                        {selectedDoc.type && (
                                            <span style={{
                                                display: 'inline-block', marginTop: 4,
                                                fontSize: 10, fontWeight: 600, textTransform: 'uppercase',
                                                background: selectedDoc.type === 'exam' ? '#fef2f2' : '#e8f8f5',
                                                color: selectedDoc.type === 'exam' ? '#E74C3C' : TEAL,
                                                padding: '3px 10px', borderRadius: 20,
                                            }}>{selectedDoc.type}</span>
                                        )}
                                    </div>
                                    {selectedDoc.file_path && (
                                        <a href={`/storage/${selectedDoc.file_path}`} target="_blank" rel="noopener noreferrer"
                                           style={{
                                               display: 'inline-flex', alignItems: 'center', gap: 6,
                                               padding: '8px 16px', borderRadius: 8,
                                               background: TEAL, color: 'white',
                                               fontSize: 12, fontWeight: 600, textDecoration: 'none',
                                           }}>
                                            <i className="fas fa-download"></i> {tr('Telecharger PDF', 'Download PDF')}
                                        </a>
                                    )}
                                </div>
                                <div style={{ padding: '24px', fontSize: 14, color: '#374151', lineHeight: 1.7 }}>
                                    {selectedDoc.content ? (
                                        <div dangerouslySetInnerHTML={{ __html: markdownToHtml(selectedDoc.content) }} />
                                    ) : selectedDoc.file_path ? (
                                        <div style={{ textAlign: 'center', padding: '32px 0' }}>
                                            <i className="fas fa-file-pdf" style={{ fontSize: 48, color: '#E74C3C', marginBottom: 14, display: 'block' }}></i>
                                            <p style={{ color: '#9ca3af', fontSize: 14, marginBottom: 16 }}>{tr('Ce document est un fichier PDF.', 'This document is a PDF file.')}</p>
                                            <a href={`/storage/${selectedDoc.file_path}`} target="_blank" rel="noopener noreferrer"
                                               style={{
                                                   display: 'inline-flex', alignItems: 'center', gap: 8,
                                                   padding: '12px 24px', borderRadius: 10,
                                                   background: TEAL, color: 'white',
                                                   fontSize: 14, fontWeight: 600, textDecoration: 'none',
                                               }}>
                                                <i className="fas fa-external-link-alt"></i> {tr('Ouvrir le PDF', 'Open PDF')}
                                            </a>
                                        </div>
                                    ) : (
                                        <div style={{ textAlign: 'center', padding: '32px 0', color: '#9ca3af' }}>
                                            <i className="fas fa-info-circle" style={{ fontSize: 24, marginBottom: 8, display: 'block' }}></i>
                                            <p>{tr('Aucun contenu disponible pour ce document.', 'No content available for this document.')}</p>
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}
