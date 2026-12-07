// Editeur de formules pour telephone (cahier des charges du 04/12/2026, point 5).
// MathLive : fractions, puissances, racines se construisent au doigt. La palette est CONTEXTUELLE :
// elle est deduite de l'exercice (enonce + corrige generes par l'IA) — integrales seulement si l'exercice
// en contient, symboles de physique seulement en physique, etc. La formule est inseree dans la reponse
// sous la forme $...$ (affichee joliment et lue par la correction IA).
import { useEffect, useRef, useState } from 'react';
import { K } from './app';
import { tr } from '../../i18n';

const BASE = [
    ['frac', 'a/b', '\\frac{#@}{#?}', 'Fraction'],
    ['pow', 'xⁿ', '#@^{#?}', 'Puissance'],
    ['sqrt', '√', '\\sqrt{#0}', 'Racine'],
    ['paren', '( )', '\\left(#0\\right)', 'Parenthèses'],
    ['times', '×', '\\times', 'Multiplier'],
    ['eq', '=', '=', 'Égal'],
];
// [test sur le contexte, touche]
const CONTEXT = [
    [/\\int|intégrale|primitive|integral|antiderivative/i, ['int', '∫', '\\int_{#?}^{#?} #0 \\, dx', 'Intégrale']],
    [/\\sum|somme des|série|sum of|series/i, ['sum', '∑', '\\sum_{#?}^{#?} #0', 'Somme']],
    [/\\lim|limite|limit/i, ['lim', 'lim', '\\lim_{#? \\to #?} #0', 'Limite']],
    [/\\infty|infini|infinity|infinite/i, ['inf', '∞', '\\infty', 'Infini']],
    [/\\pi|cercle|angle|trigono|radian|circle/i, ['pi', 'π', '\\pi', 'Pi']],
    [/\\leq|\\geq|inéquation|inequality|≤|≥/i, ['leq', '≤', '\\leq', 'Inférieur ou égal'], ['geq', '≥', '\\geq', 'Supérieur ou égal']],
    [/\\neq|≠/i, ['neq', '≠', '\\neq', 'Différent']],
    [/\\approx|≈|environ|arrondi|approximately|rounded/i, ['approx', '≈', '\\approx', 'Environ']],
    [/_\{|_[a-z0-9]|indice|suite|index|sequence|u_n/i, ['sub', 'xₙ', '#@_{#?}', 'Indice']],
    [/\\ln|\\log|logarithme|logarithm/i, ['ln', 'ln', '\\ln\\left(#0\\right)', 'Logarithme']],
    [/e\^|\\exp|exponentielle|exponential/i, ['exp', 'eˣ', 'e^{#0}', 'Exponentielle']],
    [/\\sin|\\cos|\\tan|sinus|cosinus|sine|cosine/i, ['sin', 'sin', '\\sin\\left(#0\\right)', 'Sinus'], ['cos', 'cos', '\\cos\\left(#0\\right)', 'Cosinus']],
    [/pmatrix|matrice|déterminant|matrix|determinant/i, ['mat', '[ ]', '\\begin{pmatrix}#0 & #? \\\\ #? & #?\\end{pmatrix}', 'Matrice 2×2']],
    [/\\Delta|discriminant|variation/i, ['Delta', 'Δ', '\\Delta', 'Delta']],
    [/\\theta|angle/i, ['theta', 'θ', '\\theta', 'Thêta']],
    [/\\lambda|longueur d.onde|wavelength/i, ['lambda', 'λ', '\\lambda', 'Lambda']],
    [/\\mu|micro|frottement|friction/i, ['mu', 'μ', '\\mu', 'Mu']],
    [/\\Omega|ohm|résistance|resistance/i, ['Omega', 'Ω', '\\Omega', 'Oméga (ohm)']],
    [/\\omega|pulsation|vitesse angulaire|angular velocity|angular speed/i, ['omega', 'ω', '\\omega', 'oméga']],
    [/\\pm|±/i, ['pm', '±', '\\pm', 'Plus ou moins']],
    [/\\vec|vecteur|vector|\\overrightarrow/i, ['vec', 'v⃗', '\\overrightarrow{#0}', 'Vecteur']],
    [/\\partial|dérivée partielle|partial derivative/i, ['partial', '∂', '\\partial', 'Dérivée partielle']],
    [/dérivée|derivative|f'\(|f\^\{\\prime/i, ['prime', "f′", "#@'", 'Dérivée']],
    [/\\cdot\s*10\^|×\s*10|notation scientifique|scientific notation|\d\s*\\times\s*10\^/i, ['sci', '×10ⁿ', '\\times 10^{#?}', 'Notation scientifique']],
    [/\\in|appartient|belongs to|\\mathbb\{R\}/i, ['in', '∈', '\\in', 'Appartient'], ['R', 'ℝ', '\\mathbb{R}', 'Réels']],
    [/\\alpha/i, ['alpha', 'α', '\\alpha', 'Alpha']],
    [/\\rho|masse volumique|density/i, ['rho', 'ρ', '\\rho', 'Rhô']],
];
const MATH_HINT = /\$|\\frac|\\sqrt|\^|calcul|équation|formule|fonction|dérivée|intégrale|vitesse|tension|intensité|puissance|énergie|force|masse|probabilit|statisti|moyenne|pourcentage|taux|matrice|vecteur|equation|formula|function|derivative|integral|speed|velocity|voltage|current|power|energy|mass|average|percentage|rate|matrix|vector/i;

/** Touches utiles pour cet exercice (base + contexte), sans doublon. */
export function paletteFor(context = '') {
    const keys = [...BASE];
    for (const [rx, ...ks] of CONTEXT) if (rx.test(context)) keys.push(...ks);
    const seen = new Set();
    return keys.filter(k => (seen.has(k[0]) ? false : seen.add(k[0])));
}
export const needsMath = (context = '') => MATH_HINT.test(context);

const TITLES_EN = { Fraction: 'Fraction', Puissance: 'Power', Racine: 'Root', 'Parenthèses': 'Brackets', Multiplier: 'Multiply', 'Égal': 'Equals',
    'Intégrale': 'Integral', Somme: 'Sum', Limite: 'Limit', Infini: 'Infinity', Pi: 'Pi', 'Inférieur ou égal': 'Less than or equal', 'Supérieur ou égal': 'Greater than or equal',
    'Différent': 'Not equal', Environ: 'Approximately', Indice: 'Subscript', Logarithme: 'Logarithm', Exponentielle: 'Exponential', Sinus: 'Sine', Cosinus: 'Cosine',
    'Matrice 2×2': '2×2 matrix', Delta: 'Delta', 'Thêta': 'Theta', Lambda: 'Lambda', Mu: 'Mu', 'Oméga (ohm)': 'Omega (ohm)', 'oméga': 'omega', 'Plus ou moins': 'Plus or minus',
    Vecteur: 'Vector', 'Dérivée partielle': 'Partial derivative', 'Dérivée': 'Derivative', 'Notation scientifique': 'Scientific notation', Appartient: 'Belongs to',
    'Réels': 'Real numbers', Alpha: 'Alpha', 'Rhô': 'Rho' };
const trKey = (title) => tr(title, TITLES_EN[title]);

let loader = null;
const loadMathLive = () => {
    if (!loader) {
        loader = import('mathlive').then(m => {
            m.MathfieldElement.fontsDirectory = '/mathlive/fonts';
            m.MathfieldElement.soundsDirectory = null;
            return m;
        });
    }
    return loader;
};

/**
 * Bouton « Insérer une formule » + panneau : champ MathLive et palette contextuelle.
 * onInsert(latex) recoit la formule (sans $), a inserer dans la reponse.
 */
export default function MathEditor({ context = '', onInsert, label }) {
    const [open, setOpen] = useState(false);
    const [ready, setReady] = useState(false);
    const ref = useRef(null);
    const keys = paletteFor(context);
    label = label || tr('Insérer une formule', 'Insert a formula');

    useEffect(() => { if (open) loadMathLive().then(() => setReady(true)); }, [open]);
    useEffect(() => {
        const mf = ref.current;
        if (!ready || !mf) return;
        mf.mathVirtualKeyboardPolicy = 'manual'; // notre palette remplace le clavier virtuel complet
        mf.smartFence = true;
        setTimeout(() => mf.focus(), 50);
    }, [ready, open]);

    const press = (snippet) => { const mf = ref.current; if (!mf) return; mf.executeCommand(['insert', snippet, { focus: true, selectionMode: 'placeholder' }]); mf.focus(); };
    const insert = () => {
        const mf = ref.current;
        // Sans les cases vides (\placeholder{}) laissees par l'etudiant.
        const v = String((mf?.getValue ? mf.getValue('latex-without-placeholders') : mf?.value) || '').replace(/\\placeholder\{[^}]*\}/g, '').trim();
        if (!v) return;
        onInsert?.(v);
        ref.current.value = '';
        setOpen(false);
    };
    const btn = { minWidth: 46, height: 42, padding: '0 10px', borderRadius: 10, border: `1px solid ${K.line}`, background: '#fff', fontSize: 16, fontWeight: 700, cursor: 'pointer', color: K.navy };

    if (!open) {
        return (
            <button type="button" onClick={() => setOpen(true)} style={{ display: 'inline-flex', alignItems: 'center', gap: 8, height: 38, padding: '0 12px', borderRadius: 10, border: `1.5px solid ${K.blue}`, background: '#EAF1FE', color: K.blue, fontWeight: 700, fontSize: 13.5, cursor: 'pointer' }}>
                <i className="fas fa-square-root-variable" /> {label}
            </button>
        );
    }
    return (
        <div style={{ border: `1.5px solid ${K.blue}`, borderRadius: 14, padding: 12, background: '#F7FAFF', marginTop: 6 }}>
            <div style={{ display: 'flex', alignItems: 'center', marginBottom: 8 }}>
                <b style={{ flex: 1, fontSize: 13.5, color: K.navy }}><i className="fas fa-square-root-variable" style={{ color: K.blue }} /> {tr('Ma formule', 'My formula')}</b>
                <button type="button" onClick={() => setOpen(false)} style={{ border: 0, background: 'none', color: K.muted, cursor: 'pointer', fontSize: 16 }} aria-label={tr('Fermer', 'Close')}><i className="fas fa-xmark" /></button>
            </div>
            {!ready ? <div style={{ color: K.muted, fontSize: 13, padding: 10 }}><i className="fas fa-spinner fa-spin" /> {tr("Chargement de l'éditeur…", 'Loading the editor…')}</div> : (
                <math-field ref={ref} style={{ display: 'block', width: '100%', minHeight: 52, fontSize: 22, padding: '8px 10px', borderRadius: 10, border: `1px solid ${K.line}`, background: '#fff', boxSizing: 'border-box' }} />
            )}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 10 }}>
                {keys.map(([id, face, snippet, title]) => (
                    <button key={id} type="button" title={trKey(title)} aria-label={trKey(title)} onClick={() => press(snippet)} style={btn}>{face}</button>
                ))}
                <button type="button" title={tr('Effacer', 'Delete')} onClick={() => { const mf = ref.current; if (mf) { mf.executeCommand('deleteBackward'); mf.focus(); } }} style={{ ...btn, color: '#DC2626' }}><i className="fas fa-delete-left" /></button>
            </div>
            <small style={{ display: 'block', color: K.muted, margin: '8px 0' }}>{tr('Touchez un symbole, complétez les cases, puis insérez la formule dans votre réponse. Les chiffres et lettres se tapent au clavier.', 'Tap a symbol, fill in the boxes, then insert the formula into your answer. Type digits and letters on the keyboard.')}</small>
            <button type="button" onClick={insert} style={{ width: '100%', height: 44, borderRadius: 12, border: 0, background: K.blue, color: '#fff', fontWeight: 800, fontSize: 14.5, cursor: 'pointer' }}>
                <i className="fas fa-arrow-down" /> {tr('Insérer dans ma réponse', 'Insert into my answer')}
            </button>
        </div>
    );
}

/** Insere « $latex$ » a la position du curseur d'un textarea controle. */
export function insertAtCursor(textarea, value, setValue, latex) {
    const piece = ` $${latex}$ `;
    if (!textarea) { setValue((value || '') + piece); return; }
    const a = textarea.selectionStart ?? (value || '').length, b = textarea.selectionEnd ?? a;
    const next = (value || '').slice(0, a) + piece + (value || '').slice(b);
    setValue(next);
    requestAnimationFrame(() => { textarea.focus(); const p = a + piece.length; textarea.setSelectionRange(p, p); });
}
