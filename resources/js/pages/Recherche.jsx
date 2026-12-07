// Recherche de l'espace etudiant (07/12/2026) : dans les contenus de SA specialite (matieres, exercices
// corriges, epreuves BTS/HND, sujets de l'etablissement, syllabus). Les visiteurs gardent la recherche publique.
import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import api from '../api';
import { useAuth } from '../context/AuthContext';
import { AppShell, AppTitle, Box, K } from '../components/v2/app';
import { tr } from '../i18n';
import Search from './Search';

const GROUPES = () => ({
    matieres: [tr('Matières', 'Subjects'), 'fa-book-open', K.blue],
    exercices: [tr('Exercices corrigés', 'Worked exercises'), 'fa-pen-ruler', K.green],
    epreuves: [tr("Épreuves d'examen", 'Exam papers'), 'fa-file-signature', K.purple],
    sujets: [tr("Sujets de l'établissement", 'School papers'), 'fa-box-archive', '#B45309'],
    syllabus: [tr('Syllabus', 'Syllabuses'), 'fa-file-lines', K.navy],
});
const SUGGESTIONS = () => [tr('Algèbre', 'Algebra'), tr('Base de données', 'Database'), tr('Réseau', 'Network'), 'UML', tr('Comptabilité', 'Accounting'), 'Anglais'];

function Surligne({ text, q }) {
    if (!q || !text) return text || null;
    const i = text.toLowerCase().indexOf(q.toLowerCase());
    if (i < 0) return text;
    return <>{text.slice(0, i)}<mark style={{ background: '#FFF1B8', padding: 0 }}>{text.slice(i, i + q.length)}</mark>{text.slice(i + q.length)}</>;
}

function RechercheEtudiant() {
    const navigate = useNavigate();
    const [params, setParams] = useSearchParams();
    const [q, setQ] = useState(params.get('q') || '');
    const [d, setD] = useState(null);
    const [loading, setLoading] = useState(false);
    const [err, setErr] = useState('');
    const timer = useRef(null);
    const inputRef = useRef(null);

    useEffect(() => { inputRef.current?.focus(); }, []);
    useEffect(() => {
        clearTimeout(timer.current);
        const s = q.trim();
        setParams(s ? { q: s } : {}, { replace: true });
        if (s.length < 2) { setD(null); setErr(''); return; }
        setLoading(true);
        timer.current = setTimeout(() => {
            api.get('/api/academic/recherche', { params: { q: s } })
                .then(r => { setD(r.data); setErr(''); })
                .catch(e => setErr(e.response?.data?.message || tr('Recherche indisponible pour le moment.', 'Search is not available at the moment.')))
                .finally(() => setLoading(false));
        }, 300);
        return () => clearTimeout(timer.current);
    }, [q]);

    const total = d ? d.groupes.reduce((t, g) => t + g.items.length, 0) : 0;
    return (
        <AppShell>
            <AppTitle title={tr('Rechercher', 'Search')} sub={tr('Dans les cours et ressources de votre spécialité', 'In the courses and resources of your specialty')} onBack={() => navigate(-1)} />
            <form onSubmit={e => e.preventDefault()} style={{ position: 'relative' }}>
                <i className="fas fa-magnifying-glass" style={{ position: 'absolute', left: 14, top: 15, color: K.muted }} />
                <input ref={inputRef} value={q} onChange={e => setQ(e.target.value)} placeholder={tr('Une matière, une notion, un sujet…', 'A subject, a topic, a paper…')} enterKeyHint="search"
                    style={{ width: '100%', boxSizing: 'border-box', height: 46, borderRadius: 14, border: `1px solid ${K.line}`, padding: '0 40px 0 40px', fontSize: 15, fontFamily: 'inherit', background: '#fff' }} />
                {q && <button type="button" aria-label={tr('Effacer', 'Clear')} onClick={() => setQ('')} style={{ position: 'absolute', right: 10, top: 10, border: 0, background: 'none', color: K.muted, fontSize: 18, cursor: 'pointer' }}><i className="fas fa-xmark" /></button>}
            </form>

            {q.trim().length < 2 && (
                <div style={{ marginTop: 14 }}>
                    <small style={{ color: K.muted, fontWeight: 700 }}>{tr('Exemples :', 'Examples:')}</small>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 8 }}>
                        {SUGGESTIONS().map(s => <button key={s} type="button" onClick={() => setQ(s)} style={{ border: `1px solid ${K.line}`, background: '#fff', borderRadius: 999, padding: '7px 14px', fontSize: 13.5, cursor: 'pointer', color: K.navy }}>{s}</button>)}
                    </div>
                </div>
            )}
            {loading && <div style={{ textAlign: 'center', color: K.muted, padding: 20 }}><i className="fas fa-spinner fa-spin" style={{ color: K.green }} /> {tr('Recherche…', 'Searching…')}</div>}
            {err && <Box style={{ padding: 16, marginTop: 12, textAlign: 'center', color: K.muted }}>{err}</Box>}
            {d && !loading && !err && q.trim().length >= 2 && (
                total === 0
                    ? <Box style={{ padding: 20, marginTop: 12, textAlign: 'center', color: K.muted }}>{tr(`Aucun résultat pour « ${d.q} » dans votre spécialité.`, `No result for "${d.q}" in your specialty.`)}</Box>
                    : d.groupes.map(g => {
                        const [titre, icon, color] = GROUPES()[g.cle] || [g.cle, 'fa-circle', K.navy];
                        return (
                            <div key={g.cle} style={{ marginTop: 16 }}>
                                <b style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14.5, margin: '0 2px 8px', color: K.navy }}><i className={`fas ${icon}`} style={{ color }} /> {titre} <small style={{ color: K.muted, fontWeight: 600 }}>({g.items.length})</small></b>
                                <div style={{ display: 'grid', gap: 8 }}>
                                    {g.items.map((x, i) => (
                                        <Link key={i} to={x.to} style={{ textDecoration: 'none', color: K.text }}>
                                            <Box style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '11px 14px' }}>
                                                <span style={{ flex: 1, minWidth: 0 }}>
                                                    <b style={{ display: 'block', fontSize: 14, color: K.navy }}><Surligne text={x.titre} q={d.q} /></b>
                                                    {x.sous && <small style={{ color: K.muted }}>{x.sous}</small>}
                                                    {x.extrait && <small style={{ display: 'block', color: K.muted, marginTop: 2 }}><Surligne text={x.extrait} q={d.q} /></small>}
                                                </span>
                                                <i className="fas fa-chevron-right" style={{ color: K.muted }} />
                                            </Box>
                                        </Link>
                                    ))}
                                </div>
                            </div>
                        );
                    })
            )}
        </AppShell>
    );
}

/** /recherche : etudiant connecte -> recherche dans son espace ; visiteur -> recherche publique des formations. */
export default function Recherche() {
    const { user, loading } = useAuth();
    if (loading) return null;
    return user ? <RechercheEtudiant /> : <Search />;
}
