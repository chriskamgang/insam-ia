import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api';
import { C, GRADIENT, PageShell, PageTop, Chip } from '../components/v2/ui';
import { tr } from '../i18n';

// "Mes Cours" (maquette du 26/11/2026) : UE de la specialite de l'etudiant + progression.

const FILTERS = () => [
    ['tous', tr('Tous', 'All')],
    ['en_cours', tr('En cours', 'In progress')],
    ['termine', tr('Terminés', 'Completed')],
    ['a_commencer', tr('À commencer', 'Not started')],
];

const ICONS = ['fa-calculator', 'fa-laptop-code', 'fa-chart-line', 'fa-flask', 'fa-language', 'fa-gears', 'fa-book', 'fa-globe'];
const iconFor = (ue, i) => {
    const n = (ue.nom || '').toLowerCase();
    if (/math|stat|alg|analyse|calcul/.test(n)) return 'fa-calculator';
    if (/info|program|logiciel|web|donn|data|réseau|reseau|network|algo|syst/.test(n)) return 'fa-laptop-code';
    if (/gestion|management|compta|account|econom|financ|market|commerce/.test(n)) return 'fa-chart-line';
    if (/anglais|english|français|francais|commun|langue/.test(n)) return 'fa-language';
    if (/physique|physics|chimie|chemistry|biolog|santé|sante|health/.test(n)) return 'fa-flask';
    return ICONS[i % ICONS.length];
};

export default function MyCourses() {
    const [data, setData] = useState(null);
    const [filter, setFilter] = useState('tous');
    const [q, setQ] = useState('');
    const [search, setSearch] = useState(false);

    useEffect(() => {
        api.get('/api/my-courses').then(r => setData(r.data)).catch(() => setData({ courses: [], category: null }));
    }, []);

    const courses = data?.courses || [];
    const counts = useMemo(() => courses.reduce((a, c) => ({ ...a, [c.status]: (a[c.status] || 0) + 1 }), {}), [courses]);
    const shown = courses
        .filter(c => filter === 'tous' || c.status === filter)
        .filter(c => !q || `${c.nom} ${c.code}`.toLowerCase().includes(q.toLowerCase()))
        // En cours d'abord (activite recente), puis a commencer, puis termines.
        .sort((a, b) => ({ en_cours: 0, a_commencer: 1, termine: 2 }[a.status] - { en_cours: 0, a_commencer: 1, termine: 2 }[b.status])
            || String(b.last_activity || '').localeCompare(String(a.last_activity || '')));
    const courseLink = data?.category ? `/formations/${data.category.id}` : '/formations';

    return (
        <PageShell>
            <style>{`
                .mc-hero { position: relative; overflow: hidden; border-radius: 26px; padding: 24px 22px; color: #fff; background: linear-gradient(135deg, ${C.green700} 0%, #18A472 100%); box-shadow: 0 14px 30px rgba(12,107,79,.22); }
                .mc-hero h2 { margin: 0; font-size: 24px; font-weight: 800; line-height: 1.2; max-width: 70%; }
                .mc-hero p { margin: 8px 0 0; font-size: 14px; opacity: .92; max-width: 62%; }
                .mc-hero .books { position: absolute; right: 18px; bottom: 10px; font-size: 64px; opacity: .9; color: #CFF3E2; }
                .mc-chips { display: flex; gap: 10px; overflow-x: auto; padding: 18px 2px 6px; scrollbar-width: none; }
                .mc-chips::-webkit-scrollbar { display: none; }
                .mc-list { display: grid; grid-template-columns: 1fr; gap: 12px; margin-top: 10px; }
                .mc-item { display: flex; align-items: center; gap: 14px; padding: 14px; border-radius: 20px; background: #fff; border: 1px solid ${C.line}; box-shadow: 0 6px 18px rgba(20,60,50,.06); text-decoration: none; color: ${C.text}; transition: transform .15s; }
                .mc-item:hover { transform: translateY(-2px); }
                .mc-ico { width: 64px; height: 56px; border-radius: 14px; flex-shrink: 0; display: flex; align-items: center; justify-content: center; font-size: 24px; color: #fff; background: ${GRADIENT}; }
                .mc-item h3 { margin: 0; font-size: 16px; font-weight: 700; }
                .mc-item small { display: block; font-size: 12.5px; color: ${C.muted}; margin-top: 3px; }
                .mc-bar { height: 7px; border-radius: 7px; background: #E7EEEB; margin-top: 8px; overflow: hidden; }
                .mc-bar span { display: block; height: 100%; border-radius: 7px; background: ${GRADIENT}; }
                .mc-go { width: 34px; height: 34px; border-radius: 50%; background: ${C.green700}; color: #fff; display: flex; align-items: center; justify-content: center; flex-shrink: 0; font-size: 13px; }
                .mc-help { display: flex; align-items: center; gap: 14px; margin-top: 18px; padding: 16px 18px; border-radius: 20px; background: ${C.mint}; border: 1px solid ${C.mintBorder}; text-decoration: none; color: ${C.text}; }
                .mc-help i.r { font-size: 26px; color: ${C.green700}; }
                .mc-empty { text-align: center; padding: 40px 16px; color: ${C.muted}; }
                .mc-search { width: 100%; box-sizing: border-box; height: 46px; border-radius: 14px; border: 1.5px solid ${C.line}; padding: 0 16px; font-size: 14px; outline: none; margin-top: 14px; }
                @media (min-width: 761px) { .mc-list { grid-template-columns: 1fr 1fr; } .mc-hero h2 { font-size: 28px; } }
            `}</style>

            <PageTop
                title={tr('Mes Cours', 'My Courses')}
                right={<button onClick={() => setSearch(s => !s)} aria-label={tr('Rechercher', 'Search')} style={{ background: 'none', border: 0, fontSize: 18, cursor: 'pointer', color: C.text }}><i className="fas fa-magnifying-glass" /></button>}
            />

            <section className="mc-hero">
                <h2>{tr('Vos cours, à portée de main', 'Your courses, at your fingertips')}</h2>
                <p>{data?.category ? data.category.name : tr('Explorez, révisez et progressez facilement.', 'Explore, revise and make progress easily.')}</p>
                <i className="fas fa-book-bookmark books" />
            </section>

            {search && <input className="mc-search" autoFocus placeholder={tr('Rechercher un cours…', 'Search for a course…')} value={q} onChange={e => setQ(e.target.value)} />}

            <div className="mc-chips">
                {FILTERS().map(([k, l]) => (
                    <Chip key={k} active={filter === k} onClick={() => setFilter(k)}>
                        {l}{k !== 'tous' && counts[k] ? ` (${counts[k]})` : k === 'tous' && courses.length ? ` (${courses.length})` : ''}
                    </Chip>
                ))}
            </div>

            {!data && <div className="mc-empty"><i className="fas fa-spinner fa-spin" /> {tr('Chargement…', 'Loading…')}</div>}

            {data && !data.category && (
                <div className="mc-empty">
                    <i className="fas fa-graduation-cap" style={{ fontSize: 34, color: C.green700 }} />
                    <p>{tr('Choisissez votre spécialité dans votre profil pour voir vos cours.', 'Choose your specialty in your profile to see your courses.')}</p>
                    <Link to="/profil" style={{ color: C.green700, fontWeight: 700 }}>{tr('Compléter mon profil', 'Complete my profile')}</Link>
                </div>
            )}

            {data?.category && shown.length === 0 && (
                <div className="mc-empty">{tr("Aucun cours dans cette catégorie pour l'instant.", 'No courses in this category yet.')}</div>
            )}

            <div className="mc-list">
                {shown.map((c, i) => (
                    <Link key={c.id} to={courseLink} className="mc-item">
                        <span className="mc-ico"><i className={`fas ${iconFor(c, i)}`} /></span>
                        <span style={{ flex: 1, minWidth: 0 }}>
                            <h3>{c.nom}</h3>
                            <small>
                                {c.code}{c.annee ? ` • ${tr('Année', 'Year')} ${c.annee}` : ''}{c.semestre ? ` • S${c.semestre}` : ''}
                                {c.chapters ? ` • ${c.chapters_done}/${c.chapters} ${tr('chapitres', 'chapters')}` : ''}
                            </small>
                            <small style={{ color: C.green700, fontWeight: 600 }}>{tr('Progression :', 'Progress:')} {c.progress}%</small>
                            <span className="mc-bar"><span style={{ width: `${c.progress}%` }} /></span>
                        </span>
                        <span className="mc-go"><i className="fas fa-chevron-right" /></span>
                    </Link>
                ))}
            </div>

            <Link to="/assistant" className="mc-help">
                <i className="fas fa-rocket r" />
                <span style={{ flex: 1 }}><strong>{tr("Besoin d'aide ?", 'Need help?')}</strong><br /><span style={{ fontSize: 13, color: C.muted }}>{tr('Utilisez notre Assistant IA', 'Use our AI Assistant')}</span></span>
                <i className="fas fa-chevron-right" style={{ color: C.green900 }} />
            </Link>
        </PageShell>
    );
}
