import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api';
import { useAuth } from '../context/AuthContext';
import { C, GRADIENT, PublicHeader, BottomNav, filiereIcon } from '../components/v2/ui';

// Nouvel accueil (maquette "Votre assistant academique intelligent" du 26/11/2026).

const QUICK = [
    { icon: 'fa-book-open', label: 'Mes Cours', to: '/formations' },
    { icon: 'fa-clipboard-check', label: 'Quiz & Épreuves', to: '/evaluations' },
    { icon: 'fa-robot', label: 'Assistant IA', to: '/assistant' },
    { icon: 'fa-chart-line', label: 'Mes Résultats', to: '/progression' },
];

// Noms courts des filieres pour les cartes "Nos Specialites".
const SHORT = name => name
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

    useEffect(() => {
        api.get('/api/public/categories').then(r => setCategories(r.data.data || [])).catch(() => {});
    }, []);

    // Filieres (avec leur nombre de specialites), les plus fournies d'abord.
    const filieres = useMemo(() => {
        const map = new Map();
        categories.forEach(c => {
            const key = c.filiere_name || 'Autres';
            map.set(key, (map.get(key) || 0) + 1);
        });
        return [...map.entries()].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count);
    }, [categories]);

    return (
        <div className="hm">
            <style>{`
                .hm { min-height: 100vh; color: ${C.text}; font-family: 'Inter', 'Segoe UI', sans-serif; overflow-x: hidden;
                    background:
                        radial-gradient(55% 40% at 100% 8%, #CFEFE1 0%, transparent 70%),
                        radial-gradient(40% 30% at 0% 45%, ${C.mint50} 0%, transparent 70%), #F7FBF9; }
                .hm-in { max-width: 1160px; margin: 0 auto; padding: 0 20px; }

                /* Hero */
                .hm-hero { display: grid; grid-template-columns: 1.1fr .9fr; align-items: center; gap: 10px; padding: 34px 0 10px; }
                .hm-pill { display: inline-flex; align-items: center; gap: 8px; padding: 6px 14px; border-radius: 999px; background: #fff;
                    border: 1px solid ${C.mintBorder}; font-size: 13px; font-weight: 600; color: ${C.green900}; }
                .hm-pill i { color: ${C.green700}; }
                .hm-h1 { font-size: clamp(30px, 5vw, 56px); line-height: 1.12; font-weight: 800; letter-spacing: -1px; margin: 16px 0 0; color: #0F1C19; }
                .hm-h1 .g { color: ${C.green700}; position: relative; white-space: nowrap; }
                .hm-h1 .g svg { position: absolute; left: 0; bottom: -10px; width: 100%; height: 12px; }
                .hm-lead { font-size: 16px; line-height: 1.55; color: ${C.body}; margin: 22px 0 26px; max-width: 470px; }
                .hm-btn { display: inline-flex; align-items: center; gap: 12px; height: 54px; padding: 0 28px; border-radius: 16px;
                    background: linear-gradient(90deg, ${C.green900} 0%, ${C.green700} 100%); color: #fff; font-weight: 700; font-size: 16px;
                    text-decoration: none; box-shadow: 0 10px 22px rgba(12,107,79,.25); transition: transform .15s; }
                .hm-btn:hover { transform: translateY(-1px); }
                .hm-robot { width: 100%; max-width: 420px; justify-self: end; aspect-ratio: 194/220;
                    background: url('/images/home-robot.jpg') center / contain no-repeat;
                    -webkit-mask-image: radial-gradient(70% 70% at 50% 50%, #000 70%, transparent 100%);
                            mask-image: radial-gradient(70% 70% at 50% 50%, #000 70%, transparent 100%); }

                /* Acces rapide */
                .hm-quick { display: grid; grid-template-columns: repeat(4, 1fr); background: #fff; border-radius: 24px; padding: 16px 6px;
                    box-shadow: 0 12px 34px rgba(20,60,50,.09); margin-top: 18px; }
                .hm-quick a { display: flex; flex-direction: column; align-items: center; gap: 10px; text-decoration: none; color: ${C.text};
                    font-size: 14px; font-weight: 600; text-align: center; border-right: 1px solid ${C.line}; padding: 4px 6px; }
                .hm-quick a:last-child { border-right: 0; }
                .hm-quick span.b { width: 58px; height: 58px; border-radius: 50%; background: ${C.mint}; display: flex; align-items: center;
                    justify-content: center; color: ${C.green700}; font-size: 24px; transition: transform .15s; }
                .hm-quick a:hover span.b { transform: scale(1.06); }

                /* Specialites */
                .hm-head { display: flex; align-items: center; justify-content: space-between; margin: 34px 0 14px; }
                .hm-head h2 { margin: 0; font-size: 22px; font-weight: 800; padding-left: 14px; border-left: 4px solid ${C.green700}; }
                .hm-head a { font-size: 14px; font-weight: 700; color: ${C.green700}; text-decoration: none; }
                .hm-spe { display: flex; gap: 14px; overflow-x: auto; padding: 4px 2px 12px; scroll-snap-type: x mandatory; scrollbar-width: none; }
                .hm-spe::-webkit-scrollbar { display: none; }
                .hm-spe a { flex: 0 0 150px; scroll-snap-align: start; display: flex; flex-direction: column; align-items: center; gap: 12px;
                    padding: 18px 10px; border-radius: 20px; background: #fff; box-shadow: 0 6px 18px rgba(20,60,50,.07); text-decoration: none;
                    color: ${C.text}; font-size: 14px; font-weight: 600; text-align: center; line-height: 1.3; transition: transform .15s; }
                .hm-spe a:hover { transform: translateY(-2px); }
                .hm-spe a span.b { width: 58px; height: 58px; border-radius: 50%; background: ${C.mint}; display: flex; align-items: center;
                    justify-content: center; color: ${C.green700}; font-size: 24px; }
                .hm-spe a small { display: block; font-size: 12px; font-weight: 500; color: ${C.muted}; margin-top: 2px; }

                /* Bandeau Assistant IA */
                .hm-ai { display: grid; grid-template-columns: 220px 1fr; align-items: center; gap: 18px; margin: 22px 0 8px; padding: 18px 22px;
                    border-radius: 26px; background: linear-gradient(135deg, ${C.mint} 0%, #fff 70%); border: 1px solid ${C.mintBorder}; }
                .hm-ai-img { height: 170px; background: url('/images/home-ai-phone.jpg') center / contain no-repeat; border-radius: 16px; }
                .hm-ai h3 { font-size: 24px; font-weight: 800; margin: 12px 0 8px; line-height: 1.2; color: #0F1C19; }
                .hm-ai p { font-size: 15px; color: ${C.body}; margin: 0 0 16px; }
                .hm-ai .hm-btn { height: 46px; padding: 0 22px; font-size: 15px; }

                .hm-foot { display: flex; align-items: center; gap: 14px; justify-content: center; margin: 22px 0 18px; color: ${C.green900};
                    font-style: italic; font-size: 14px; }
                .hm-foot::before, .hm-foot::after { content: ''; width: 60px; height: 1.5px; background: ${C.green300}; }

                @media (max-width: 760px) {
                    .hm-hero { grid-template-columns: 1fr 42%; padding-top: 8px; }
                    .hm-h1 { font-size: 30px; }
                    .hm-lead { font-size: 13.5px; margin: 16px 0 18px; }
                    .hm-btn { height: 48px; padding: 0 20px; font-size: 15px; }
                    .hm-robot { margin-right: -20px; max-width: none; }
                    .hm-quick a { font-size: 12.5px; }
                    .hm-quick span.b { width: 48px; height: 48px; font-size: 20px; }
                    .hm-spe a { flex-basis: 120px; font-size: 13px; }
                    .hm-ai { grid-template-columns: 42% 1fr; padding: 14px; gap: 10px; }
                    .hm-ai-img { height: 150px; }
                    .hm-ai h3 { font-size: 19px; }
                    .hm-ai p { font-size: 13px; }
                    .hm-ai .hm-btn { height: 40px; padding: 0 16px; font-size: 13.5px; }
                }
                @media (max-width: 400px) {
                    .hm-hero { grid-template-columns: 1fr 40%; }
                    .hm-h1 { font-size: 27px; }
                }
            `}</style>

            <PublicHeader />

            <div className="hm-in">
                {/* Hero */}
                <section className="hm-hero">
                    <div>
                        <span className="hm-pill"><i className="fas fa-graduation-cap" />Plateforme Académique</span>
                        <h1 className="hm-h1">
                            Votre assistant académique{' '}
                            <span className="g">intelligent
                                <svg viewBox="0 0 200 12" preserveAspectRatio="none" aria-hidden="true"><path d="M2 9C60 3 140 2 198 6" stroke={C.green700} strokeWidth="3.5" fill="none" strokeLinecap="round" /></svg>
                            </span>
                        </h1>
                        <p className="hm-lead">Accédez à vos cours, générez des épreuves et révisez avec l'IA, où que vous soyez.</p>
                        <Link to={user ? '/dashboard' : '/register'} className="hm-btn">Commencer maintenant <i className="fas fa-arrow-right" /></Link>
                    </div>
                    <div className="hm-robot" role="img" aria-label="Mascotte INSAM-IA" />
                </section>

                {/* Acces rapide */}
                <nav className="hm-quick">
                    {QUICK.map(q => (
                        <Link key={q.to} to={q.to}><span className="b"><i className={`fas ${q.icon}`} /></span>{q.label}</Link>
                    ))}
                </nav>

                {/* Nos specialites */}
                <div className="hm-head">
                    <h2>Nos Spécialités</h2>
                    <Link to="/formations">Voir toutes <i className="fas fa-arrow-right" /></Link>
                </div>
                <div className="hm-spe">
                    {filieres.map(f => (
                        <Link key={f.name} to={`/formations?f=${encodeURIComponent(f.name)}`}>
                            <span className="b"><i className={`fas ${filiereIcon(f.name)}`} /></span>
                            <span>{SHORT(f.name)}<small>{f.count} spécialité{f.count > 1 ? 's' : ''}</small></span>
                        </Link>
                    ))}
                </div>

                {/* Assistant IA */}
                <section className="hm-ai">
                    <div className="hm-ai-img" role="img" aria-label="Assistant IA sur téléphone" />
                    <div>
                        <span className="hm-pill"><i className="fas fa-wand-magic-sparkles" />Assistant IA</span>
                        <h3>Posez vos questions, obtenez des réponses</h3>
                        <p>Un assistant intelligent pour vous aider à comprendre vos cours.</p>
                        <Link to="/assistant" className="hm-btn">Accéder à l'IA <i className="fas fa-arrow-right" /></Link>
                    </div>
                </section>

                <div className="hm-foot">INSAM-IA • Apprendre autrement</div>
                <div style={{ textAlign: 'center', marginTop: -8, marginBottom: 14, fontSize: 12.5 }}>
                    <Link to="/confidentialite" style={{ color: C.green700 }}>Confidentialité</Link>
                    <span style={{ color: '#9AA5A2' }}>{'  •  '}</span>
                    <Link to="/conditions" style={{ color: C.green700 }}>Conditions d'utilisation</Link>
                </div>
            </div>

            <BottomNav />
        </div>
    );
}
