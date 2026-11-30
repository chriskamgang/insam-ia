import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api';
import { useAuth } from '../context/AuthContext';
import { PublicHeader, BottomNav, filiereIcon } from '../components/v2/ui';
import '../../css/landing.css';

const FEATURES = [
    { icon: 'fa-book-open', title: 'Un parcours clair', text: 'Retrouvez les cours et semestres de votre niveau au même endroit.', to: '/formations', action: 'Explorer les formations' },
    { icon: 'fa-clipboard-check', title: 'Des révisions ciblées', text: 'Entraînez-vous avec les quiz, les sujets et les fiches de révision.', to: '/evaluations', action: 'Découvrir les évaluations' },
    { icon: 'fa-chart-line', title: 'Votre progression', text: 'Suivez ce que vous avez terminé et choisissez votre prochaine étape.', to: '/progression', action: 'Voir ma progression' },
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
                        <span className="landing-eyebrow">Votre espace d’apprentissage</span>
                        <h1 id="landing-title">Apprenez avec clarté. <span>Avancez avec confiance.</span></h1>
                        <p className="landing-lead">Cours, révisions et suivi de progression : INSAM-IA réunit l’essentiel de votre parcours académique dans un espace simple à utiliser, sur ordinateur comme sur téléphone.</p>
                        <div className="landing-actions">
                            <Link className="landing-primary" to={user ? '/dashboard' : '/register'}>{user ? 'Accéder à mon espace' : 'Créer mon compte'} <i className="fas fa-arrow-right" /></Link>
                            <Link className="landing-secondary" to="/formations">Explorer les formations</Link>
                        </div>
                        <div className="landing-proof">
                            <span><i className="fas fa-circle-check" />Cours par semestre</span>
                            <span><i className="fas fa-circle-check" />Révisions guidées</span>
                            <span><i className="fas fa-circle-check" />Suivi personnel</span>
                        </div>
                    </div>
                    <div className="landing-visual">
                        <img className="landing-robot" src={window.location.pathname.includes('design-preview.html') ? '/public/images/insam-ai-companion.png' : '/images/insam-ai-companion.png'} alt="Assistant pédagogique INSAM-IA" />
                        <span className="landing-float one"><i className="fas fa-book-open" />Vos cours, bien organisés</span>
                        <span className="landing-float two"><i className="fas fa-chart-line" />Progressez à votre rythme</span>
                    </div>
                </section>
            </div>

            <section className="landing-container landing-section" aria-labelledby="landing-features-title">
                <div className="landing-section-head"><div>
                    <span className="landing-kicker">Une plateforme pour avancer</span>
                    <h2 id="landing-features-title">Tout votre apprentissage, au bon endroit.</h2>
                    <p>Chaque outil sert une étape concrète de votre travail, de la découverte des cours jusqu’à vos résultats.</p>
                </div></div>
                <div className="landing-feature-grid">{FEATURES.map(feature =>
                    <Link className="landing-feature" key={feature.title} to={feature.to}>
                        <span className="landing-feature-icon"><i className={`fas ${feature.icon}`} /></span>
                        <h3>{feature.title}</h3><p>{feature.text}</p>
                        <strong>{feature.action} <i className="fas fa-arrow-right" /></strong>
                    </Link>
                )}</div>
            </section>

            <section className="landing-courses" aria-labelledby="landing-courses-title"><div className="landing-container landing-section">
                <div className="landing-section-head">
                    <div><span className="landing-kicker">Les domaines d’études</span><h2 id="landing-courses-title">Trouvez votre filière.</h2><p>Explorez les spécialités disponibles et retrouvez les ressources de votre formation.</p></div>
                    <Link className="landing-text-link" to="/formations">Voir toutes les formations <i className="fas fa-arrow-right" /></Link>
                </div>
                <div className="landing-course-grid">{filieres.length ? filieres.map(filiere =>
                    <Link className="landing-course" key={filiere.id} to={`/formations/${filiere.id}`}>
                        <span className="landing-course-icon"><i className={`fas ${filiereIcon(filiere.name)}`} /></span>
                        <span><b>{shortName(filiere.name)}</b><small>{filiere.courses_count ? `${filiere.courses_count} cours` : 'Découvrir la formation'}</small></span>
                        <i className="fas fa-arrow-right" />
                    </Link>
                ) : <div className="landing-empty">{loading ? 'Chargement des formations…' : 'Les formations seront bientôt disponibles.'}</div>}</div>
            </div></section>

            <section className="landing-container landing-ai" aria-labelledby="landing-ai-title">
                <div><span className="landing-kicker">Un appui quand vous en avez besoin</span>
                    <h2 id="landing-ai-title">Une question sur un cours ? Demandez à l’assistant IA.</h2>
                    <p>Retrouvez une aide à la compréhension et préparez vos révisions directement depuis votre espace.</p>
                    <Link className="landing-primary" to="/assistant">Découvrir l’assistant <i className="fas fa-arrow-right" /></Link>
                </div>
                <div className="landing-ai-graphic" aria-hidden="true"><i className="fas fa-wand-magic-sparkles" /></div>
            </section>
        </main>
        <footer className="landing-footer"><div className="landing-container landing-footer-inner">
            <strong>INSAM-IA</strong><span>Apprendre • Réviser • Réussir</span>
            <div className="landing-footer-links"><Link to="/confidentialite">Confidentialité</Link><Link to="/conditions">Conditions d’utilisation</Link></div>
        </div></footer>
        <BottomNav />
    </div>;
}
