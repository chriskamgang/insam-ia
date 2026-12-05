// Affichage Markdown leger et sur pour les reponses de l'IA (26/11/2026).
// Tout le HTML du texte est d'abord echappe : seules les balises produites ici sont rendues.
import { useMemo } from 'react';
import katex from 'katex';
import 'katex/dist/katex.min.css';
import { C } from './ui';

// Formules mathematiques (03/12/2026) : $...$, $$...$$, \(...\) et \[...\] rendus avec KaTeX
// (avant, les cours d'algebre affichaient le LaTeX brut). Les formules sont mises de cote avant
// le Markdown (pour que _ * | ne soient pas interpretes), puis remises a la fin.
const MATH_OPEN = '\uE000', MATH_CLOSE = '\uE001';
function extractMath(src) {
    const out = [];
    const keep = (tex, display) => {
        let html;
        try { html = katex.renderToString(tex.trim(), { displayMode: display, throwOnError: false, strict: 'ignore', output: 'html' }); }
        catch { html = esc(tex); }
        out.push(display ? `<span class="md-math-block">${html}</span>` : html);
        return `${MATH_OPEN}${out.length - 1}${MATH_CLOSE}`;
    };
    // Le code (blocs ``` et `…`) est mis de cote : un $ de PHP ou de shell n'est pas une formule.
    const codes = [];
    const hide = (m) => { codes.push(m); return `\uE002${codes.length - 1}\uE003`; };
    const text = String(src)
        .replace(/```[\s\S]*?```/g, hide)
        .replace(/``[^`\n]+``|`[^`\n]+`/g, hide)
        .replace(/\$\$([\s\S]+?)\$\$/g, (_, t) => keep(t, true))
        .replace(/\\\[([\s\S]+?)\\\]/g, (_, t) => keep(t, true))
        .replace(/\\\(([\s\S]+?)\\\)/g, (_, t) => keep(t, false))
        // $...$ sur une ligne, sans espace juste apres l'ouverture ni juste avant la fermeture (evite les prix « 5 $ »)
        .replace(/(^|[^\\$])\$(?!\s)([^$\n]+?)(?<!\s)\$(?!\d)/g, (_, pre, t) => pre + keep(t, false))
        .replace(/\uE002(\d+)\uE003/g, (_, n) => codes[Number(n)]);
    return { text, math: out };
}
const restoreMath = (html, math) => html.replace(new RegExp(`${MATH_OPEN}(\\d+)${MATH_CLOSE}`, 'g'), (_, n) => math[Number(n)] ?? '');

const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function inline(t) {
    return t
        .replace(/`([^`]+)`/g, '<code>$1</code>')
        .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
        .replace(/__([^_]+)__/g, '<strong>$1</strong>')
        .replace(/(^|[^*])\*([^*\n]+)\*(?!\*)/g, '$1<em>$2</em>')
        .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');
}

export function markdownToHtml(src = '') {
    const { text, math } = extractMath(String(src).replace(/\r\n?/g, '\n'));
    return restoreMath(markdownBody(text), math);
}

function markdownBody(src) {
    const lines = esc(String(src)).split('\n');
    const out = [];
    let i = 0;
    const isTableRow = l => /^\s*\|.*\|\s*$/.test(l);
    const isSep = l => /^\s*\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)*\|?\s*$/.test(l);
    const cells = l => l.trim().replace(/^\||\|$/g, '').split('|').map(c => inline(c.trim()));

    while (i < lines.length) {
        const line = lines[i];

        if (/^\s*```/.test(line)) { // bloc de code
            const code = [];
            i++;
            while (i < lines.length && !/^\s*```/.test(lines[i])) code.push(lines[i++]);
            i++;
            out.push(`<pre><code>${code.join('\n')}</code></pre>`);
            continue;
        }
        const h = line.match(/^\s*(#{1,4})\s+(.+)$/);
        if (h) { out.push(`<h${h[1].length + 2}>${inline(h[2])}</h${h[1].length + 2}>`); i++; continue; }

        if (isTableRow(line) && i + 1 < lines.length && isSep(lines[i + 1])) { // tableau
            const head = cells(line);
            i += 2;
            const rows = [];
            while (i < lines.length && isTableRow(lines[i])) rows.push(cells(lines[i++]));
            out.push(`<div class="md-table"><table><thead><tr>${head.map(c => `<th>${c}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`);
            continue;
        }
        if (/^\s*([-*•])\s+/.test(line)) { // liste a puces
            const items = [];
            while (i < lines.length && /^\s*([-*•])\s+/.test(lines[i])) items.push(inline(lines[i++].replace(/^\s*([-*•])\s+/, '')));
            out.push(`<ul>${items.map(x => `<li>${x}</li>`).join('')}</ul>`);
            continue;
        }
        if (/^\s*\d+[.)]\s+/.test(line)) { // liste numerotee
            const items = [];
            while (i < lines.length && /^\s*\d+[.)]\s+/.test(lines[i])) items.push(inline(lines[i++].replace(/^\s*\d+[.)]\s+/, '')));
            out.push(`<ol>${items.map(x => `<li>${x}</li>`).join('')}</ol>`);
            continue;
        }
        if (/^\s*&gt;\s?/.test(line)) { // citation
            const q = [];
            while (i < lines.length && /^\s*&gt;\s?/.test(lines[i])) q.push(inline(lines[i++].replace(/^\s*&gt;\s?/, '')));
            out.push(`<blockquote>${q.join('<br>')}</blockquote>`);
            continue;
        }
        if (/^\s*(---|\*\*\*)\s*$/.test(line)) { out.push('<hr>'); i++; continue; }
        if (!line.trim()) { i++; continue; }

        const para = [];
        while (i < lines.length && lines[i].trim() && !/^\s*(```|#{1,4}\s|[-*•]\s|\d+[.)]\s|&gt;)/.test(lines[i]) && !(isTableRow(lines[i]) && isSep(lines[i + 1] || ''))) {
            para.push(inline(lines[i++]));
        }
        out.push(`<p>${para.join('<br>')}</p>`);
    }
    return out.join('');
}

const CSS = `
.md { font-size: 14.5px; line-height: 1.65; color: ${C.body}; word-break: break-word; }
.md > :first-child { margin-top: 0; } .md > :last-child { margin-bottom: 0; }
.md p { margin: 0 0 10px; }
.md h3, .md h4, .md h5, .md h6 { margin: 14px 0 8px; color: ${C.text}; font-weight: 800; line-height: 1.3; }
.md h3 { font-size: 18px; } .md h4 { font-size: 16px; } .md h5, .md h6 { font-size: 15px; }
.md ul, .md ol { margin: 0 0 10px; padding-left: 22px; } .md ul { list-style: disc; } .md ol { list-style: decimal; } .md li { margin: 3px 0; }
.md li::marker { color: ${C.green700}; font-weight: 700; }
.md strong { color: ${C.text}; }
.md code { background: ${C.mint}; color: ${C.green900}; padding: 1px 6px; border-radius: 6px; font-size: 13px; }
.md pre { background: #0F1C19; color: #DFF5EC; padding: 12px 14px; border-radius: 12px; overflow-x: auto; margin: 0 0 10px; }
.md pre code { background: none; color: inherit; padding: 0; }
.md blockquote { margin: 0 0 10px; padding: 8px 12px; border-left: 4px solid ${C.green500}; background: ${C.mint50}; border-radius: 0 10px 10px 0; }
.md a { color: ${C.green700}; font-weight: 600; }
.md hr { border: 0; border-top: 1px solid ${C.line}; margin: 12px 0; }
.md .md-table { overflow-x: auto; margin: 0 0 10px; }
.md table { border-collapse: collapse; width: 100%; font-size: 13.5px; }
.md th { background: ${C.mint}; color: ${C.green900}; text-align: left; }
.md th, .md td { border: 1px solid ${C.line}; padding: 7px 10px; vertical-align: top; }
.md .katex { font-size: 1.05em; }
.md .md-math-block { display: block; overflow-x: auto; overflow-y: hidden; margin: 6px 0; }
`;

export default function Markdown({ text, className = '' }) {
    const html = useMemo(() => markdownToHtml(text), [text]);
    return (
        <>
            <style>{CSS}</style>
            <div className={`md ${className}`} dangerouslySetInnerHTML={{ __html: html }} />
        </>
    );
}
