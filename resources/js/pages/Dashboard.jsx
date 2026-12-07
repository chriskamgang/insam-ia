import { useAuth } from '../context/AuthContext';
import { Link, Navigate } from 'react-router-dom';
import { useEffect, useMemo, useState } from 'react';
import api from '../api';
import { C, GRADIENT, PageShell, filiereIcon } from '../components/v2/ui';
import { useMyStats, formatDuration } from '../components/v2/activity';
import { ParcoursCard } from './Parcours';
import { tr } from '../i18n';

// Accueil connecte (maquette "Votre assistant academique intelligent" du 26/11/2026).

const norm = (s) => (s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

// Noms courts des filieres pour les cartes "Nos Specialites" (meme regle que Landing).
const SHORT = name => (name || '')
    .replace(/ et Genie Thermique/i, '')
    .replace(/ et Productique/i, '')
    .replace(/Commerce, Vente et Gestion/i, 'Commerce et Gestion')
    .replace(/Genie/gi, 'Génie')
    .replace(/Electrique/gi, 'Électrique')
    .replace(/Agriculture et Elevage/i, 'Agriculture et Élevage')
    .replace(/Sante/i, 'Santé');

const css = `
.db { padding-top: 6px; }
.db-hero { position: relative; display: grid; grid-template-columns: 1.1fr .9fr; align-items: center; gap: 10px; padding: 18px 0 8px; }
.db-pill { display: inline-flex; align-items: center; gap: 8px; padding: 7px 14px; border-radius: 999px; background: ${C.mint};
    border: 1px solid ${C.mintBorder}; font-size: 14px; font-weight: 600; color: ${C.green900}; }
.db-h1 { font-size: clamp(30px, 5vw, 54px); line-height: 1.1; font-weight: 800; letter-spacing: -1px; margin: 14px 0 0; color: #0F1C19; }
.db-h1 .g { color: ${C.green700}; position: relative; white-space: nowrap; }
.db-h1 .g svg { position: absolute; left: 0; bottom: -8px; width: 100%; height: 12px; }
.db-sub { font-size: 15px; line-height: 1.55; color: ${C.body}; margin: 20px 0 22px; max-width: 470px; }
.db-meta { display: flex; gap: 8px; flex-wrap: wrap; margin: -8px 0 18px; }
.db-meta span { font-size: 12px; font-weight: 700; padding: 4px 12px; border-radius: 999px; background: #fff; color: ${C.green700}; border: 1px solid ${C.mintBorder}; }
.db-btn { display: inline-flex; align-items: center; gap: 12px; height: 52px; padding: 0 26px; border-radius: 16px;
    background: ${GRADIENT}; color: #fff; font-weight: 700; font-size: 16px; text-decoration: none;
    box-shadow: 0 10px 22px rgba(12,107,79,.25); transition: transform .15s; }
.db-btn:hover { transform: translateY(-1px); }
.db-robot { width: 100%; max-width: 420px; justify-self: end; aspect-ratio: 194/220;
    background: url('/images/insam-ai-companion.png') center / contain no-repeat; }

/* Stats */
.db-stats { display: grid; grid-template-columns: repeat(3, 1fr); background: #fff; border-radius: 22px; padding: 16px 8px;
    box-shadow: 0 10px 30px rgba(20,60,50,.08); border: 1px solid ${C.line}; margin-top: 10px; }
.db-stat { display: flex; align-items: center; justify-content: center; gap: 12px; padding: 2px 10px; border-right: 1px solid ${C.line}; min-width: 0; }
.db-stat:last-child { border-right: 0; }
.db-stat i { font-size: 24px; color: ${C.green700}; }
.db-stat b { display: block; font-size: 22px; font-weight: 800; color: ${C.text}; line-height: 1.1; }
.db-stat small { display: block; font-size: 12px; color: ${C.muted}; margin-top: 2px; }

/* Titres */
.db-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin: 30px 0 14px; }
.db-head h2 { margin: 0; font-size: 22px; font-weight: 800; padding-left: 12px; border-left: 4px solid ${C.green700}; line-height: 1.2; color: ${C.text}; }
.db-head h2 small { display: block; font-size: 13px; font-weight: 500; color: ${C.muted}; margin-top: 3px; }
.db-head a, .db-head button { font-size: 14px; font-weight: 700; color: ${C.green700}; text-decoration: none; background: none; border: 0; cursor: pointer; font-family: inherit; white-space: nowrap; }

/* Acces rapide */
.db-quick { display: grid; grid-template-columns: repeat(2, 1fr); gap: 14px; }
.db-qcard { display: flex; align-items: center; gap: 14px; padding: 16px; border-radius: 22px; background: #fff; text-decoration: none;
    color: ${C.text}; border: 1px solid ${C.line}; box-shadow: 0 8px 22px rgba(20,60,50,.07); transition: transform .15s, box-shadow .15s; min-width: 0; }
.db-qcard:hover { transform: translateY(-2px); box-shadow: 0 12px 28px rgba(20,60,50,.11); }
.db-qcard .b { width: 54px; height: 54px; border-radius: 50%; background: ${C.mint}; flex-shrink: 0; display: flex; align-items: center;
    justify-content: center; color: ${C.green700}; font-size: 23px; }
.db-qcard .t { flex: 1; min-width: 0; }
.db-qcard .t strong { display: block; font-size: 16px; font-weight: 700; line-height: 1.25; }
.db-qcard .t small { display: block; font-size: 12px; color: ${C.muted}; margin-top: 4px; }
.db-chev { width: 32px; height: 32px; border-radius: 50%; background: ${C.mint50}; color: ${C.green700}; display: flex; align-items: center;
    justify-content: center; font-size: 12px; flex-shrink: 0; }

/* Specialites */
.db-spe-box { background: #fff; border-radius: 24px; padding: 18px 16px 14px; border: 1px solid ${C.line}; box-shadow: 0 10px 30px rgba(20,60,50,.07); margin-top: 26px; }
.db-spe-box .db-head { margin: 0 0 14px; }
.db-round { width: 38px; height: 38px; border-radius: 50%; background: ${C.green700} !important; color: #fff !important; display: flex !important;
    align-items: center; justify-content: center; font-size: 14px !important; flex-shrink: 0; }
.db-spe { display: flex; gap: 12px; overflow-x: auto; padding: 2px 2px 8px; scroll-snap-type: x mandatory; scrollbar-width: none; }
.db-spe::-webkit-scrollbar { display: none; }
.db-spe a { flex: 0 0 128px; scroll-snap-align: start; display: flex; flex-direction: column; align-items: center; gap: 10px;
    padding: 16px 8px; border-radius: 18px; background: ${C.mint50}; border: 1px solid ${C.line}; text-decoration: none;
    color: ${C.text}; font-size: 13px; font-weight: 600; text-align: center; line-height: 1.3; transition: transform .15s; }
.db-spe a:hover { transform: translateY(-2px); }
.db-spe a.mine { border-color: ${C.green500}; background: ${C.mint}; }
.db-spe a .b { width: 48px; height: 48px; border-radius: 50%; background: #fff; display: flex; align-items: center; justify-content: center;
    color: ${C.green700}; font-size: 20px; }
.db-spe a small { display: block; font-size: 11px; font-weight: 500; color: ${C.muted}; margin-top: 2px; }

/* Grille secondaire */
.db-grid { display: grid; grid-template-columns: 1fr 340px; gap: 22px; align-items: start; }
.db-card { background: #fff; border-radius: 22px; border: 1px solid ${C.line}; box-shadow: 0 8px 24px rgba(20,60,50,.07); }
.db-courses { display: grid; grid-template-columns: repeat(2, 1fr); gap: 12px; }
.db-course { display: flex; align-items: center; gap: 12px; padding: 14px 16px; border-radius: 18px; background: #fff; border: 1px solid ${C.line};
    text-decoration: none; color: ${C.text}; box-shadow: 0 6px 16px rgba(20,60,50,.05); transition: border-color .15s, transform .15s; min-width: 0; }
.db-course:hover { border-color: ${C.green500}; transform: translateY(-1px); }
.db-ico { width: 42px; height: 42px; border-radius: 13px; background: ${C.mint}; display: flex; align-items: center; justify-content: center;
    color: ${C.green700}; font-size: 17px; flex-shrink: 0; }
.db-links a { display: flex; align-items: center; gap: 12px; padding: 11px 0; text-decoration: none; color: ${C.text}; font-size: 14px; font-weight: 600;
    border-bottom: 1px solid ${C.line}; }
.db-links a:last-child { border-bottom: 0; }

/* Performances */
.db-perf-tabs { display: flex; gap: 8px; padding: 14px 16px 0; flex-wrap: wrap; }
.db-perf-tab { height: 38px; padding: 0 16px; border-radius: 999px; border: 0; cursor: pointer; font-family: inherit; font-size: 13px; font-weight: 600;
    background: #EEF3F1; color: ${C.body}; display: inline-flex; align-items: center; gap: 7px; }
.db-perf-tab-active { background: ${C.green700}; color: #fff; }

/* Bandeau */
.db-banner { position: relative; overflow: hidden; display: grid; grid-template-columns: 1fr 200px; align-items: center; gap: 12px;
    margin: 30px 0 10px; padding: 26px 26px; border-radius: 26px; color: #fff;
    background: radial-gradient(60% 90% at 100% 100%, rgba(255,255,255,.14) 0%, transparent 70%), linear-gradient(120deg, ${C.green900} 0%, ${C.green700} 55%, #18A374 100%); }
.db-banner h3 { margin: 0 0 8px; font-size: 24px; font-weight: 800; line-height: 1.2; }
.db-banner p { margin: 0 0 16px; font-size: 14px; line-height: 1.5; color: rgba(255,255,255,.88); max-width: 420px; }
.db-banner a { display: inline-flex; align-items: center; gap: 10px; height: 42px; padding: 0 20px; border-radius: 999px; background: #fff;
    color: ${C.green900}; font-weight: 700; font-size: 14px; text-decoration: none; }
.db-banner .art { position: relative; height: 120px; display: flex; align-items: center; justify-content: center; }
.db-banner .art i.fa-book { position: absolute; font-size: 82px; color: rgba(255,255,255,.95); bottom: 4px; }
.db-banner .art i.fa-graduation-cap { position: absolute; font-size: 58px; color: ${C.green900}; top: 0; transform: rotate(-8deg);
    text-shadow: 0 2px 0 rgba(255,255,255,.4); }

.db-empty { padding: 30px 20px; text-align: center; color: ${C.muted}; }
.db-empty i.big { font-size: 30px; color: ${C.mintBorder}; display: block; margin-bottom: 10px; }
.db-spin { width: 30px; height: 30px; border: 3px solid ${C.line}; border-top-color: ${C.green700}; border-radius: 50%; margin: 0 auto 10px; animation: db-spin .8s linear infinite; }
@keyframes db-spin { to { transform: rotate(360deg); } }

@media (max-width: 960px) {
    .db-grid { grid-template-columns: 1fr; }
}
@media (max-width: 760px) {
    .db-hero { grid-template-columns: 1fr 40%; padding-top: 4px; }
    .db-h1 { font-size: 30px; }
    .db-pill { font-size: 13px; padding: 6px 12px; }
    .db-sub { font-size: 13.5px; margin: 16px 0 18px; }
    .db-btn { height: 48px; padding: 0 20px; font-size: 15px; }
    .db-robot { margin-right: -18px; max-width: none; align-self: start; }
    .db-stats { padding: 14px 4px; }
    .db-stat { flex-direction: row; gap: 8px; padding: 2px 6px; }
    .db-stat i { font-size: 19px; }
    .db-stat b { font-size: 17px; }
    .db-stat small { font-size: 11px; }
    .db-head h2 { font-size: 19px; }
    .db-quick { gap: 10px; }
    .db-qcard { padding: 12px; gap: 10px; border-radius: 18px; }
    .db-qcard .b { width: 42px; height: 42px; font-size: 18px; }
    .db-qcard .t strong { font-size: 14px; }
    .db-qcard .t small { font-size: 11px; }
    .db-chev { width: 26px; height: 26px; font-size: 10px; }
    .db-spe a { flex-basis: 104px; font-size: 12px; padding: 12px 6px; }
    .db-courses { grid-template-columns: 1fr; }
    .db-banner { grid-template-columns: 1fr 34%; padding: 20px 18px; }
    .db-banner h3 { font-size: 19px; }
    .db-banner p { font-size: 13px; }
    .db-banner .art i.fa-book { font-size: 64px; }
    .db-banner .art i.fa-graduation-cap { font-size: 44px; }
}
@media (max-width: 400px) {
    .db-hero { grid-template-columns: 1fr 38%; }
    .db-h1 { font-size: 27px; }
    .db-stat { flex-direction: column; text-align: center; gap: 4px; }
    .db-qcard .db-chev { display: none; }
}
`;

export default function Dashboard() {
    const { user } = useAuth();
    const myStats = useMyStats();
    const [categories, setCategories] = useState([]);
    const [statsData, setStatsData] = useState(null);
    const [myCourses, setMyCourses] = useState([]);
    const [loadingCourses, setLoadingCourses] = useState(true);
    const [perfTab, setPerfTab] = useState('bts');
    const [btsPerfData, setBtsPerfData] = useState(null);
    const [semesterPerfData, setSemesterPerfData] = useState(null);
    const [perfLoading, setPerfLoading] = useState(true);
    const [showAllTools, setShowAllTools] = useState(false);

    const firstName = user?.prenom || user?.name?.split(' ')[0] || tr('Étudiant', 'Student');
    const hour = new Date().getHours();
    const greeting = hour < 12 ? tr('Bonjour', 'Good morning') : hour < 18 ? tr('Bon après-midi', 'Good afternoon') : tr('Bonsoir', 'Good evening');

    useEffect(() => {
        api.get('/api/public/categories')
            .then(r => setCategories(r.data.data || []))
            .catch(() => {});
        api.get('/api/progress/overview')
            .then(r => setStatsData(r.data?.data || r.data || null))
            .catch(() => {});
        Promise.all([
            api.get('/api/course-progress/bts').catch(() => ({ data: null })),
            api.get('/api/course-progress/ue').catch(() => ({ data: null })),
        ]).then(([btsRes, ueRes]) => {
            setBtsPerfData(btsRes.data);
            setSemesterPerfData(ueRes.data);
        }).finally(() => setPerfLoading(false));
    }, []);

    // Load courses for user's specialty
    useEffect(() => {
        if (!categories.length || !user?.filiere) { setLoadingCourses(false); return; }
        const myCat = categories.find(c => norm(c.name).includes(norm(user.filiere)) || norm(user.filiere).includes(norm(c.name)));
        if (myCat) {
            const niveauToAnnee = { BTS1: 1, BTS2: 2, BTS3: 3, L1: 1, L2: 2, L3: 3, M1: 4, M2: 5 };
            const annee = niveauToAnnee[user.niveau] || '';
            api.get(`/api/public/categories/${myCat.id}/cours`, { params: annee ? { annee } : {} })
                .then(r => setMyCourses(r.data.ues || []))
                .catch(() => {})
                .finally(() => setLoadingCourses(false));
        } else {
            setLoadingCourses(false);
        }
    }, [categories, user?.filiere]);

    const myCat = user?.filiere ? categories.find(c => norm(c.name).includes(norm(user.filiere)) || norm(user.filiere).includes(norm(c.name))) : null;

    // Filieres (avec leur nombre de specialites), les plus fournies d'abord.
    const filieres = useMemo(() => {
        const map = new Map();
        categories.forEach(c => {
            const key = c.filiere_name || 'Autres';
            map.set(key, (map.get(key) || 0) + 1);
        });
        return [...map.entries()].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count);
    }, [categories]);

    const docsCount = myCourses.reduce((s, ue) => s + (ue.knowledge_documents?.length || 0), 0);
    // /api/progress/overview renvoie quiz_count / quiz_avg_score (cf. Progress.jsx) ; on garde aussi les anciens noms.
    const quizCount = statsData?.total_quizzes ?? statsData?.quiz_count ?? 0;
    const avgScore = statsData?.avg_score ?? statsData?.quiz_avg_score ?? null;

    const stats = [
        { icon: 'fa-book-open', value: docsCount, label: tr('Cours disponibles', 'Available courses') },
        myStats?.points
            ? { icon: 'fa-star', value: myStats.points.total, label: `${tr('Points', 'Points')} • ${myStats.points.level.name}` }
            : { icon: 'fa-clipboard-check', value: quizCount, label: tr('Quiz complétés', 'Quizzes completed') },
        myStats?.time
            ? { icon: 'fa-clock', value: formatDuration(myStats.time.total_seconds), label: tr('Temps passé', 'Time spent') }
            : { icon: 'fa-trophy', value: avgScore ? `${Math.round(avgScore)}%` : '—', label: tr('Score moyen', 'Average score') },
    ];

    const quickActions = [
        { icon: 'fa-book-open', label: tr('Bibliothèque Intelligente', 'Smart Library'), sub: tr('Cours • Sujets • Révisions', 'Courses • Papers • Revision'), to: '/bibliotheque' },
        { icon: 'fa-circle-play', label: tr('Cours en ligne', 'Online courses'), sub: myCat ? tr('Ma spécialité • UEs', 'My programme • Units') : tr('Vidéos • TP • Quiz', 'Videos • Practicals • Quizzes'), to: myCat ? `/formations/${myCat.id}` : '/formations' },
        { icon: 'fa-robot', label: tr('Assistant IA', 'AI Assistant'), sub: tr('Posez vos questions', 'Ask your questions'), to: '/assistant' },
        { icon: 'fa-clipboard-check', label: tr('Quiz & Épreuves', 'Quizzes & Papers'), sub: tr('Testez vos connaissances', 'Test your knowledge'), to: '/evaluations' },
    ];

    // Outils de l'ancien tableau de bord (acces rapide + liens utiles), affiches via "Tout voir".
    const moreActions = [
        { icon: 'fa-brain', label: tr('Révision IA', 'AI Revision'), sub: tr('Révision intelligente', 'Smart revision'), to: '/revision' },
        { icon: 'fa-comments', label: tr('Communauté', 'Community'), sub: tr('Forum des étudiants', 'Student forum'), to: '/communaute' },
        { icon: 'fa-graduation-cap', label: tr('Formations', 'Programmes'), sub: tr('Toutes les filières', 'All fields of study'), to: '/formations' },
        { icon: 'fa-calendar-days', label: tr('Planification', 'Planning'), sub: tr('Organisez vos révisions', 'Organise your revision'), to: '/planification' },
        { icon: 'fa-clock', label: tr("Simulation d'examen", 'Exam simulation'), sub: tr('En conditions réelles', 'Under real conditions'), to: '/simulation' },
        { icon: 'fa-bullseye', label: tr("Prédictions d'examens", 'Exam predictions'), sub: tr('Sujets probables', 'Likely topics'), to: '/predictions' },
        // "Test d'orientation" retire : la page Orientation n'est branchee sur aucune route.
    ];

    const visibleActions = showAllTools ? [...quickActions, ...moreActions] : quickActions;

    // Pas encore de parcours : inscription academique d'abord (maquettes du 27/11/2026).
    if (user && !user.category_id) return <Navigate to="/inscription-academique" replace />;

    return (
        <PageShell>
            <style>{css}</style>
            <div className="db">

                {/* Hero */}
                <section className="db-hero">
                    <div>
                        <span className="db-pill">{greeting}, {firstName}{tr(' !', '!')} <span aria-hidden="true">👋</span></span>
                        <h1 className="db-h1">
                            {tr('Votre assistant académique', 'Your smart academic')}{' '}
                            <span className="g">{tr('intelligent', 'assistant')}
                                <svg viewBox="0 0 200 12" preserveAspectRatio="none" aria-hidden="true"><path d="M2 9C60 3 140 2 198 6" stroke={C.green700} strokeWidth="3.5" fill="none" strokeLinecap="round" /></svg>
                            </span>
                        </h1>
                        <p className="db-sub">{tr("Accédez à vos cours, générez des épreuves et révisez efficacement avec l'IA.", 'Access your courses, generate practice papers and revise efficiently with AI.')}</p>
                        {(user?.filiere || user?.niveau) && (
                            <div className="db-meta">
                                {user.filiere && <span>{user.filiere}</span>}
                                {user.niveau && <span>{user.niveau}</span>}
                            </div>
                        )}
                        <Link to="/revision" className="db-btn">{tr('Commencer maintenant', 'Start now')} <i className="fas fa-arrow-right" /></Link>
                    </div>
                    <div className="db-robot" role="img" aria-label={tr('Mascotte INSAM-IA', 'INSAM-IA mascot')} />
                </section>

                {/* Mon parcours (maquette 30/11/2026) : bouton vers Mes Semestres -> Mes Cours -> Lecon… */}
                <ParcoursCard />

                {/* Stats */}
                <div className="db-stats">
                    {stats.map((s, i) => (
                        <div key={i} className="db-stat">
                            <i className={`fas ${s.icon}`} />
                            <div style={{ minWidth: 0 }}>
                                <b>{s.value}</b>
                                <small>{s.label}</small>
                            </div>
                        </div>
                    ))}
                </div>

                {/* Acces rapide */}
                <div className="db-head">
                    <h2>{tr('Accès rapide', 'Quick access')}</h2>
                    <button type="button" onClick={() => setShowAllTools(v => !v)}>
                        {showAllTools ? tr('Réduire', 'Show less') : tr('Tout voir', 'See all')} <i className={`fas ${showAllTools ? 'fa-chevron-up' : 'fa-arrow-right'}`} />
                    </button>
                </div>
                <div className="db-quick">
                    {visibleActions.map(a => (
                        <Link key={a.label} to={a.to} className="db-qcard">
                            <span className="b"><i className={`fas ${a.icon}`} /></span>
                            <span className="t"><strong>{a.label}</strong><small>{a.sub}</small></span>
                            <span className="db-chev"><i className="fas fa-chevron-right" /></span>
                        </Link>
                    ))}
                </div>

                {/* Nos specialites : seulement pour qui n'a pas encore choisi sa specialite (30/11/2026) */}
                {!user?.category_id && <section className="db-spe-box">
                    <div className="db-head">
                        <h2>{tr('Nos Spécialités', 'Our Programmes')}<small>{tr('Choisissez votre domaine', 'Choose your field')}</small></h2>
                        <Link to="/formations" className="db-round" aria-label={tr('Voir toutes les spécialités', 'See all programmes')}><i className="fas fa-arrow-right" /></Link>
                    </div>
                    <div className="db-spe">
                        {filieres.map(f => {
                            const mine = myCat && (myCat.filiere_name || 'Autres') === f.name;
                            return (
                                <Link key={f.name} to={`/formations?f=${encodeURIComponent(f.name)}`} className={mine ? 'mine' : ''}>
                                    <span className="b"><i className={`fas ${filiereIcon(f.name)}`} /></span>
                                    <span>{f.name === 'Autres' ? tr('Autres', 'Others') : SHORT(f.name)}<small>{mine ? tr('Ma filière', 'My field') : tr(`${f.count} spécialité${f.count > 1 ? 's' : ''}`, `${f.count} programme${f.count > 1 ? 's' : ''}`)}</small></span>
                                </Link>
                            );
                        })}
                        <Link to="/formations">
                            <span className="b"><i className="fas fa-ellipsis" /></span>
                            <span>{tr('Plus', 'More')}</span>
                        </Link>
                    </div>
                </section>}

                {/* Mes cours + colonne droite */}
                <div className="db-grid">
                    <div style={{ minWidth: 0 }}>
                        <div className="db-head">
                            <h2>{tr('Mes cours', 'My courses')}{myCourses.length > 0 && <small>{tr(`${myCourses.length} unité${myCourses.length > 1 ? 's' : ''} d'enseignement`, `${myCourses.length} course unit${myCourses.length > 1 ? 's' : ''}`)}</small>}</h2>
                            <Link to="/mes-cours">{tr('Ma progression', 'My progress')} <i className="fas fa-arrow-right" /></Link>
                        </div>

                        {loadingCourses ? (
                            <div className="db-card db-empty">
                                <div className="db-spin" />
                                <p style={{ fontSize: 13, margin: 0 }}>{tr('Chargement...', 'Loading...')}</p>
                            </div>
                        ) : myCourses.length > 0 ? (
                            <div className="db-courses">
                                {myCourses.slice(0, 6).map(ue => {
                                    const docs = ue.knowledge_documents?.length || 0;
                                    return (
                                        <Link key={ue.id} to={`/cours/${ue.id}`} className="db-course">
                                            <span className="db-ico"><i className="fas fa-layer-group" /></span>
                                            <div style={{ flex: 1, minWidth: 0 }}>
                                                <div style={{ fontSize: 14, fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{ue.nom}</div>
                                                <div style={{ fontSize: 12, color: C.muted, marginTop: 3 }}>
                                                    {ue.code && `${ue.code} · `}S{ue.semestre} · {docs} {tr('cours', 'courses')}
                                                </div>
                                            </div>
                                            <span className="db-chev"><i className="fas fa-chevron-right" /></span>
                                        </Link>
                                    );
                                })}
                                {myCourses.length > 6 && (
                                    <Link to={myCat ? `/formations/${myCat.id}` : '/formations'} className="db-course"
                                        style={{ justifyContent: 'center', background: C.mint50, borderStyle: 'dashed', borderColor: C.mintBorder, color: C.green700, fontWeight: 700, fontSize: 13 }}>
                                        <i className="fas fa-circle-plus" /> {tr(`Voir les ${myCourses.length - 6} autres UEs`, `See the other ${myCourses.length - 6} units`)}
                                    </Link>
                                )}
                            </div>
                        ) : (
                            <div className="db-card db-empty">
                                <i className="fas fa-book-open big" />
                                <p style={{ fontSize: 14, margin: '0 0 16px' }}>
                                    {user?.filiere ? tr(`Aucun cours pour ${user.filiere} pour le moment.`, `No courses for ${user.filiere} yet.`) : tr('Explorez les formations disponibles.', 'Explore the available programmes.')}
                                </p>
                                <Link to="/formations" className="db-btn" style={{ height: 44, fontSize: 14, padding: '0 20px' }}>
                                    <i className="fas fa-magnifying-glass" /> {tr('Explorer les formations', 'Explore programmes')}
                                </Link>
                            </div>
                        )}
                    </div>

                    {/* Colonne droite : ma specialite + liens utiles */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 16, minWidth: 0 }}>
                        {myCat && (
                            <>
                                <div className="db-head"><h2>{tr('Ma spécialité', 'My programme')}</h2></div>
                                <div className="db-card" style={{ padding: 18, marginTop: -16 }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 14 }}>
                                        <span className="db-ico" style={{ borderRadius: '50%', width: 48, height: 48 }}>
                                            <i className={myCat.icon || `fas ${filiereIcon(myCat.filiere_name || myCat.name)}`} />
                                        </span>
                                        <div style={{ minWidth: 0 }}>
                                            <div style={{ fontSize: 12, color: C.muted, fontWeight: 600 }}>{tr('Ma spécialité', 'My programme')}</div>
                                            <div style={{ fontSize: 15, fontWeight: 700 }}>{myCat.name}</div>
                                        </div>
                                    </div>
                                    <div style={{ display: 'flex', gap: 10, marginBottom: 14 }}>
                                        {[{ v: myCourses.length, l: tr('UEs', 'Units') }, { v: docsCount, l: tr('Cours', 'Courses') }].map(x => (
                                            <div key={x.l} style={{ flex: 1, background: C.mint50, border: `1px solid ${C.line}`, borderRadius: 14, padding: '10px 12px', textAlign: 'center' }}>
                                                <div style={{ fontSize: 20, fontWeight: 800, color: C.green700 }}>{x.v}</div>
                                                <div style={{ fontSize: 12, color: C.muted }}>{x.l}</div>
                                            </div>
                                        ))}
                                    </div>
                                    <Link to={`/formations/${myCat.id}`} className="db-btn" style={{ height: 44, fontSize: 14, width: '100%', justifyContent: 'center', boxSizing: 'border-box' }}>
                                        <i className="fas fa-book-open" /> {tr('Accéder aux cours', 'Go to courses')}
                                    </Link>
                                </div>
                            </>
                        )}

                        <div className="db-card" style={{ padding: '14px 18px', marginTop: myCat ? 0 : 30 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 12, paddingBottom: 12, borderBottom: `1px solid ${C.line}` }}>
                                <span className="db-ico" style={{ borderRadius: '50%' }}><i className="fas fa-user" /></span>
                                <div style={{ minWidth: 0, flex: 1 }}>
                                    <div style={{ fontSize: 14, fontWeight: 700 }}>{user?.name || tr('Étudiant', 'Student')}</div>
                                    <div style={{ fontSize: 12, color: C.muted, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{user?.email}</div>
                                </div>
                            </div>
                            <div className="db-links">
                                <Link to="/profil"><span className="db-ico" style={{ width: 34, height: 34, fontSize: 14 }}><i className="fas fa-user-gear" /></span>{tr('Mon profil', 'My profile')}<i className="fas fa-chevron-right" style={{ marginLeft: 'auto', fontSize: 11, color: C.muted }} /></Link>
                                <Link to="/progression"><span className="db-ico" style={{ width: 34, height: 34, fontSize: 14 }}><i className="fas fa-chart-simple" /></span>{tr('Mes résultats', 'My results')}<i className="fas fa-chevron-right" style={{ marginLeft: 'auto', fontSize: 11, color: C.muted }} /></Link>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Performances */}
                <div className="db-head">
                    <h2>{tr('Mes performances', 'My performance')}</h2>
                    <Link to="/progression">{tr('Détails', 'Details')} <i className="fas fa-arrow-right" /></Link>
                </div>
                <div className="db-card" style={{ overflow: 'hidden' }}>
                    <div className="db-perf-tabs">
                        <button type="button" className={`db-perf-tab${perfTab === 'bts' ? ' db-perf-tab-active' : ''}`} onClick={() => setPerfTab('bts')}>
                            <i className="fas fa-graduation-cap" />{tr('Performance BTS', 'HND performance')}
                        </button>
                        <button type="button" className={`db-perf-tab${perfTab === 'semester' ? ' db-perf-tab-active' : ''}`} onClick={() => setPerfTab('semester')}>
                            <i className="fas fa-calendar-days" />{tr('Par semestre', 'By semester')}
                        </button>
                    </div>
                    <div style={{ padding: '16px 18px 20px' }}>
                        {perfLoading ? (
                            <div className="db-empty" style={{ padding: 24 }}>
                                <div className="db-spin" />
                                <span style={{ fontSize: 13 }}>{tr('Chargement...', 'Loading...')}</span>
                            </div>
                        ) : perfTab === 'bts' ? (
                            <BtsPerformance data={btsPerfData} />
                        ) : (
                            <SemesterPerformance data={semesterPerfData} />
                        )}
                    </div>
                </div>

                {/* Bandeau */}
                <section className="db-banner">
                    <div>
                        <h3>{tr('Apprenez. Révisez. Réussissez.', 'Learn. Revise. Succeed.')}</h3>
                        <p>{tr("Avec INSAM-IA, l'éducation devient plus simple et plus intelligente.", 'With INSAM-IA, education becomes simpler and smarter.')}</p>
                        <Link to="/formations">{tr('Découvrir plus', 'Discover more')} <i className="fas fa-arrow-right" /></Link>
                    </div>
                    <div className="art" aria-hidden="true">
                        <i className="fas fa-book" />
                        <i className="fas fa-graduation-cap" />
                    </div>
                </section>
            </div>
        </PageShell>
    );
}

const scoreColor = score => (score >= 70 ? C.green500 : score >= 50 ? '#E5A11A' : '#E25C4B');

function ScoreBar({ score, max = 100, color = C.green500 }) {
    const pct = Math.min(100, Math.round((score / max) * 100));
    return (
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flex: 1, minWidth: 0 }}>
            <div style={{ flex: 1, height: 8, borderRadius: 999, background: C.mint, overflow: 'hidden' }}>
                <div style={{ width: `${pct}%`, height: '100%', borderRadius: 999, background: color, transition: 'width .6s ease' }} />
            </div>
            <span style={{ fontSize: 12, fontWeight: 700, color, minWidth: 34, textAlign: 'right' }}>{score}%</span>
        </div>
    );
}

function PerfEmpty({ icon, text, to, link }) {
    return (
        <div className="db-empty" style={{ padding: '22px 0' }}>
            <i className={`fas ${icon} big`} />
            <p style={{ fontSize: 14, margin: '0 0 8px' }}>{text}</p>
            <Link to={to} style={{ fontSize: 13, color: C.green700, fontWeight: 700, textDecoration: 'none' }}>{link} <i className="fas fa-arrow-right" /></Link>
        </div>
    );
}

function BtsPerformance({ data }) {
    const items = data?.exams || data?.data || data?.progression || [];
    if (!items.length) {
        return <PerfEmpty icon="fa-graduation-cap" text={tr('Aucune épreuve BTS évaluée pour le moment.', 'No HND paper assessed yet.')} to="/bibliotheque" link={tr('Accéder à la bibliothèque', 'Go to the library')} />;
    }
    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {items.slice(0, 8).map((item, i) => {
                const score = item.score ?? item.avg_score ?? item.note ?? 0;
                return (
                    <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                        <div style={{ flex: '0 1 200px', minWidth: 120, fontSize: 13, fontWeight: 600, color: C.body, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {item.title || item.matiere || item.ue_name || `${tr('Épreuve', 'Paper')} ${i + 1}`}
                        </div>
                        <ScoreBar score={Math.round(score)} color={scoreColor(score)} />
                    </div>
                );
            })}
        </div>
    );
}

function SemesterPerformance({ data }) {
    const semesters = data?.semesters || data?.data || [];
    if (!semesters.length) {
        return <PerfEmpty icon="fa-calendar-days" text={tr('Aucune progression par semestre disponible.', 'No progress by semester available.')} to="/revision" link={tr('Voir mon plan de révision', 'View my study plan')} />;
    }
    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            {semesters.map((sem, si) => (
                <div key={si}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
                        <span style={{ background: C.mint, color: C.green700, padding: '3px 12px', borderRadius: 999, fontSize: 12, fontWeight: 700 }}>
                            {sem.label || `${tr('Semestre', 'Semester')} ${sem.semestre}`}
                        </span>
                        {sem.avg_score != null && (
                            <span style={{ fontSize: 12, color: C.muted }}>{tr('moy.', 'avg.')} {Math.round(sem.avg_score)}%</span>
                        )}
                    </div>
                    {(sem.ues || sem.items || []).slice(0, 5).map((ue, ui) => {
                        const score = ue.score ?? ue.avg_score ?? 0;
                        return (
                            <div key={ui} style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8, flexWrap: 'wrap' }}>
                                <div style={{ flex: '0 1 180px', minWidth: 110, fontSize: 12, color: C.body, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                    {ue.nom || ue.name || ue.title}
                                </div>
                                <ScoreBar score={Math.round(score)} color={scoreColor(score)} />
                            </div>
                        );
                    })}
                </div>
            ))}
        </div>
    );
}
