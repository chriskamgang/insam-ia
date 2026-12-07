import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api';
import { tr } from '../i18n';
import { useAuth } from '../context/AuthContext';
import { PublicHeader, BottomNav, filiereIcon } from '../components/v2/ui';
import '../../css/landing.css';

const getFeatures = () => [
    { icon: 'fa-book-open', title: tr('Un parcours clair', 'A clear path'), text: tr('Retrouvez les cours et semestres de votre niveau au même endroit.', 'Find the courses and semesters for your level in one place.'), to: '/formations', action: tr('Explorer les formations', 'Explore programmes') },
    { icon: 'fa-clipboard-check', title: tr('Des révisions ciblées', 'Targeted revision'), text: tr('Entraînez-vous avec les quiz, les sujets et les fiches de révision.', 'Practise with quizzes, past papers and revision sheets.'), to: '/evaluations', action: tr('Découvrir les évaluations', 'Discover assessments') },
    { icon: 'fa-chart-line', title: tr('Votre progression', 'Your progress'), text: tr('Suivez ce que vous avez terminé et choisissez votre prochaine étape.', 'Track what you have completed and choose your next step.'), to: '/progression', action: tr('Voir ma progression', 'View my progress') },
];

const shortName = name => name
    .replace(/ et Genie Thermique/i, '')
    .replace(/ et Productique/i, '')
    .replace(/Commerce, Vente et Gestion/i, 'Commerce et Gestion')
    .replace(/Genie/gi, 'Génie')
    .replace(/Electrique/gi, 'Électrique')
    .replace(/Agriculture et Elevage/i, 'Agriculture et Élevage')
    .replace(/Sante/i, 'Santé');

export default function Landing() {
    const { user } = useAuth();
    const [categories, setCategories] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        api.get('/api/public/categories')
            .then(r => setCategories(r.data.data || []))
            .catch(() => setCategories([]))
            .finally(() => setLoading(false));
    }, []);

    const filieres = categories.slice(0, 6);

    return <div className="landing">
        <PublicHeader />
        <main>
            <div className="landing-hero-wrap">
                <section className="landing-container landing-hero" aria-labelledby="landing-title">
                    <div>
                        <span className="landing-eyebrow">{tr('Votre espace d’apprentissage', 'Your learning space')}</span>
                        <h1 id="landing-title">{tr('Apprenez avec clarté.', 'Learn with clarity.')} <span>{tr('Avancez avec confiance.', 'Move forward with confidence.')}</span></h1>
                        <p className="landing-lead">{tr('Cours, révisions et suivi de progression : INSAM-IA réunit l’essentiel de votre parcours académique dans un espace simple à utiliser, sur ordinateur comme sur téléphone.', 'Courses, revision and progress tracking: INSAM-IA brings the essentials of your academic journey together in one easy-to-use space, on computer or phone.')}</p>
                        <div className="landing-actions">
                            <Link className="landing-primary" to={user ? '/dashboard' : '/register'}>{user ? tr('Accéder à mon espace', 'Go to my space') : tr('Créer mon compte', 'Create my account')} <i className="fas fa-arrow-right" /></Link>
                            <Link className="landing-secondary" to="/formations">{tr('Explorer les formations', 'Explore programmes')}</Link>
                        </div>
                        <div className="landing-proof">
                            <span><i className="fas fa-circle-check" />{tr('Cours par semestre', 'Courses by semester')}</span>
                            <span><i className="fas fa-circle-check" />{tr('Révisions guidées', 'Guided revision')}</span>
                            <span><i className="fas fa-circle-check" />{tr('Suivi personnel', 'Personal tracking')}</span>
                        </div>
                    </div>
                    <div className="landing-visual">
                        <img className="landing-robot" src={window.location.pathname.includes('design-preview.html') ? '/public/images/insam-ai-companion.png' : '/images/insam-ai-companion.png'} alt={tr('Assistant pédagogique INSAM-IA', 'INSAM-IA learning assistant')} />
                        <span className="landing-float one"><i className="fas fa-book-open" />{tr('Vos cours, bien organisés', 'Your courses, well organised')}</span>
                        <span className="landing-float two"><i className="fas fa-chart-line" />{tr('Progressez à votre rythme', 'Progress at your own pace')}</span>
                    </div>
                </section>
            </div>

            <section className="landing-container landing-section" aria-labelledby="landing-features-title">
                <div className="landing-section-head"><div>
                    <span className="landing-kicker">{tr('Une plateforme pour avancer', 'A platform to move forward')}</span>
                    <h2 id="landing-features-title">{tr('Tout votre apprentissage, au bon endroit.', 'All your learning, in the right place.')}</h2>
                    <p>{tr('Chaque outil sert une étape concrète de votre travail, de la découverte des cours jusqu’à vos résultats.', 'Each tool serves a concrete step in your work, from discovering courses to your results.')}</p>
                </div></div>
                <div className="landing-feature-grid">{getFeatures().map(feature =>
                    <Link className="landing-feature" key={feature.title} to={feature.to}>
                        <span className="landing-feature-icon"><i className={`fas ${feature.icon}`} /></span>
                        <h3>{feature.title}</h3><p>{feature.text}</p>
                        <strong>{feature.action} <i className="fas fa-arrow-right" /></strong>
                    </Link>
                )}</div>
            </section>

            <section className="landing-courses" aria-labelledby="landing-courses-title"><div className="landing-container landing-section">
                <div className="landing-section-head">
                    <div><span className="landing-kicker">{tr('Les domaines d’études', 'Fields of study')}</span><h2 id="landing-courses-title">{tr('Trouvez votre filière.', 'Find your field.')}</h2><p>{tr('Explorez les spécialités disponibles et retrouvez les ressources de votre formation.', 'Explore the available specialities and find the resources for your programme.')}</p></div>
                    <Link className="landing-text-link" to="/formations">{tr('Voir toutes les formations', 'View all programmes')} <i className="fas fa-arrow-right" /></Link>
                </div>
                <div className="landing-course-grid">{filieres.length ? filieres.map(filiere =>
                    <Link className="landing-course" key={filiere.id} to={`/formations/${filiere.id}`}>
                        <span className="landing-course-icon"><i className={`fas ${filiereIcon(filiere.name)}`} /></span>
                        <span><b>{shortName(filiere.name)}</b><small>{filiere.courses_count ? `${filiere.courses_count} ${tr('cours', filiere.courses_count > 1 ? 'courses' : 'course')}` : tr('Découvrir la formation', 'Discover the programme')}</small></span>
                        <i className="fas fa-arrow-right" />
                    </Link>
                ) : <div className="landing-empty">{loading ? tr('Chargement des formations…', 'Loading programmes…') : tr('Les formations seront bientôt disponibles.', 'Programmes will be available soon.')}</div>}</div>
            </div></section>

            <section className="landing-container landing-ai" aria-labelledby="landing-ai-title">
                <div><span className="landing-kicker">{tr('Un appui quand vous en avez besoin', 'Support when you need it')}</span>
                    <h2 id="landing-ai-title">{tr('Une question sur un cours ? Demandez à l’assistant IA.', 'A question about a course? Ask the AI assistant.')}</h2>
                    <p>{tr('Retrouvez une aide à la compréhension et préparez vos révisions directement depuis votre espace.', 'Get help understanding your lessons and prepare your revision directly from your space.')}</p>
                    <Link className="landing-primary" to="/assistant">{tr('Découvrir l’assistant', 'Discover the assistant')} <i className="fas fa-arrow-right" /></Link>
                </div>
                <div className="landing-ai-graphic" aria-hidden="true"><i className="fas fa-wand-magic-sparkles" /></div>
            </section>
        </main>
        <footer className="landing-footer"><div className="landing-container landing-footer-inner">
            <strong>INSAM-IA</strong><span>{tr('Apprendre • Réviser • Réussir', 'Learn • Revise • Succeed')}</span>
            <div className="landing-footer-links"><Link to="/confidentialite">{tr('Confidentialité', 'Privacy')}</Link><Link to="/conditions">{tr('Conditions d’utilisation', 'Terms of use')}</Link></div>
        </div></footer>
        <BottomNav />
    </div>;
}
