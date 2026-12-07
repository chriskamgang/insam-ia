import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import api from '../api';
import { useAuth } from '../context/AuthContext';
import { C, GRADIENT, PageShell, filiereIcon } from '../components/v2/ui';
import { tr } from '../i18n';

// Formations / Nos Spécialités (maquette du 26/11/2026).
// Vue principale : grille des filières ; ?f=<filière> : spécialités de la filière.

const getFiliereDesc = () => ({
    'Genie Informatique': tr("Formez-vous aux métiers du numérique : développement logiciel, réseaux, cybersécurité, intelligence artificielle et gestion des systèmes d'information.", 'Train for digital careers: software development, networking, cybersecurity, artificial intelligence and information systems management.'),
    'Agriculture et Elevage': tr("Maîtrisez les techniques modernes de production végétale et animale, d'agro-alimentaire, d'agroforesterie et de gestion durable des ressources naturelles.", 'Master modern techniques in crop and animal production, agri-food, agroforestry and sustainable management of natural resources.'),
    'Genie Electrique': tr('Développez des compétences en électronique, électrotechnique, automatisme industriel, énergies renouvelables et maintenance des équipements électriques.', 'Develop skills in electronics, electrical engineering, industrial automation, renewable energy and electrical equipment maintenance.'),
    'Genie Civil et Genie Thermique': tr("Concevez et réalisez des ouvrages de construction, de génie thermique et climatique, de topographie et d'infrastructure pour le développement urbain.", 'Design and build construction works, thermal and climate engineering, surveying and infrastructure for urban development.'),
    'Genie Mecanique et Productique': tr('Concevez, fabriquez et maintenez des systèmes mécaniques industriels. Maîtrisez la productique, la maintenance et les procédés de fabrication avancés.', 'Design, manufacture and maintain industrial mechanical systems. Master production engineering, maintenance and advanced manufacturing processes.'),
    'Commerce, Vente et Gestion': tr("Acquérez des compétences en commerce international, comptabilité, gestion d'entreprise, marketing digital et management pour piloter votre carrière.", 'Gain skills in international trade, accounting, business management, digital marketing and management to steer your career.'),
    'Art, Tourisme et Hotellerie': tr("Explorez les métiers de la restauration, de l'hôtellerie, du tourisme, des arts graphiques et de la communication visuelle pour valoriser votre créativité.", 'Explore careers in catering, hospitality, tourism, graphic arts and visual communication to make the most of your creativity.'),
    'Sante': tr('Formez-vous aux métiers de la santé et du paramédical : soins infirmiers, santé publique, imagerie médicale et accompagnement des patients.', 'Train for health and paramedical careers: nursing, public health, medical imaging and patient support.'),
});

const FILIERE_ORDER = [
    'Agriculture et Elevage',
    'Genie Informatique',
    'Genie Electrique',
    'Genie Civil et Genie Thermique',
    'Genie Mecanique et Productique',
    'Commerce, Vente et Gestion',
    'Art, Tourisme et Hotellerie',
    'Sante',
];

// Nom affiché (accents) d'une filière ; la clé reste le nom brut de l'API.
const pretty = name => (name || '')
    .replace(/Genie/g, 'Génie')
    .replace(/Electrique/g, 'Électrique')
    .replace(/Mecanique/g, 'Mécanique')
    .replace(/Elevage/g, 'Élevage')
    .replace(/Hotellerie/g, 'Hôtellerie')
    .replace(/^Sante$/, 'Santé')
    .replace(/^Autres$/, tr('Autres', 'Other'));

const plural = (n, word) => `${n} ${tr(`${word}${n > 1 ? 's' : ''}`, n > 1 ? 'specialities' : 'speciality')}`;

const css = `
.ct-head { text-align: center; margin: 6px 0 18px; }
.ct-head h2 { margin: 0; font-size: clamp(20px, 3.2vw, 28px); font-weight: 800; color: ${C.text}; line-height: 1.25; letter-spacing: -.3px; }
.ct-head p { margin: 8px 0 0; color: ${C.muted}; font-size: 14px; }
.ct-sbar { display: none; align-items: center; gap: 10px; background: #fff; border: 1px solid ${C.line}; border-radius: 16px; height: 50px;
    padding: 0 6px 0 16px; box-shadow: 0 6px 18px rgba(20,60,50,.06); max-width: 620px; margin: 0 auto 20px; }
.ct-sbar.open { display: flex; }
.ct-sbar i { color: ${C.muted}; }
.ct-sbar input { flex: 1; min-width: 0; border: 0; outline: none; background: transparent; font-size: 15px; color: ${C.text}; font-family: inherit; height: 100%; }
.ct-sbar button { border: 0; background: ${C.mint}; color: ${C.green700}; width: 38px; height: 38px; border-radius: 12px; cursor: pointer; font-size: 14px; }
.ct-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; }
.ct-card { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 12px; text-align: center; min-height: 150px;
    padding: 20px 12px; background: #fff; border-radius: 22px; border: 1px solid ${C.line}; box-shadow: 0 8px 24px rgba(20,60,50,.07);
    text-decoration: none; color: ${C.text}; transition: transform .15s, box-shadow .15s, border-color .15s; }
.ct-card:hover { transform: translateY(-3px); border-color: ${C.mintBorder}; box-shadow: 0 14px 30px rgba(20,60,50,.11); }
.ct-ico { width: 58px; height: 58px; border-radius: 50%; background: ${C.mint}; color: ${C.green700}; font-size: 24px; flex-shrink: 0;
    display: flex; align-items: center; justify-content: center; overflow: hidden; }
.ct-ico img { width: 100%; height: 100%; object-fit: cover; }
.ct-card b { font-size: 15px; font-weight: 700; line-height: 1.3; }
.ct-card small { display: block; font-size: 12px; color: ${C.muted}; font-weight: 500; margin-top: 4px; }
.ct-banner { display: flex; align-items: center; gap: 16px; margin: 22px 0 6px; padding: 18px 20px; border-radius: 22px; background: ${GRADIENT};
    color: #fff; text-decoration: none; box-shadow: 0 12px 26px rgba(12,107,79,.22); }
.ct-banner > i:first-child { font-size: 34px; opacity: .95; }
.ct-banner span { flex: 1; font-size: 16px; font-weight: 700; line-height: 1.35; }
.ct-banner em { width: 40px; height: 40px; border-radius: 50%; background: #fff; color: ${C.green700}; display: flex; align-items: center;
    justify-content: center; font-style: normal; flex-shrink: 0; }
.ct-sec { display: flex; align-items: center; gap: 10px; margin: 26px 0 12px; }
.ct-sec h3 { margin: 0; font-size: 18px; font-weight: 800; padding-left: 12px; border-left: 4px solid ${C.green700}; }
.ct-sec span { font-size: 12px; font-weight: 700; color: ${C.green700}; background: ${C.mint}; padding: 3px 10px; border-radius: 999px; }
.ct-list { display: grid; grid-template-columns: repeat(2, 1fr); gap: 12px; }
.ct-row { display: flex; align-items: center; gap: 14px; padding: 14px 16px; background: #fff; border-radius: 20px; border: 1px solid ${C.line};
    box-shadow: 0 6px 18px rgba(20,60,50,.06); text-decoration: none; color: ${C.text}; transition: transform .15s, border-color .15s; }
.ct-row:hover { transform: translateY(-2px); border-color: ${C.mintBorder}; }
.ct-row .ct-ico { width: 50px; height: 50px; border-radius: 16px; font-size: 20px; }
.ct-row div { flex: 1; min-width: 0; }
.ct-row b { display: block; font-size: 15px; font-weight: 700; line-height: 1.3; }
.ct-row small { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; font-size: 12.5px; color: ${C.muted}; margin-top: 3px; line-height: 1.4; }
.ct-row > i { color: ${C.green700}; font-size: 13px; }
.ct-hero { display: flex; align-items: center; gap: 16px; padding: 20px; border-radius: 24px; margin-bottom: 18px;
    background: linear-gradient(135deg, ${C.mint} 0%, #fff 75%); border: 1px solid ${C.mintBorder}; }
.ct-hero .ct-ico { width: 64px; height: 64px; border-radius: 20px; background: #fff; font-size: 28px; box-shadow: 0 6px 16px rgba(12,107,79,.12); }
.ct-hero h2 { margin: 0 0 6px; font-size: 20px; font-weight: 800; }
.ct-hero p { margin: 0; font-size: 13.5px; color: ${C.body}; line-height: 1.5; }
.ct-hero small { display: inline-flex; align-items: center; gap: 6px; margin-top: 8px; font-size: 12px; font-weight: 700; color: ${C.green700}; }
.ct-empty { text-align: center; padding: 60px 10px; color: ${C.muted}; }
.ct-empty i { font-size: 40px; color: ${C.mintBorder}; margin-bottom: 12px; }
.ct-empty p { font-weight: 600; margin: 0; }
.ct-empty button { margin-top: 14px; padding: 10px 22px; border-radius: 999px; border: 0; background: ${C.green700}; color: #fff; font-weight: 700; cursor: pointer; }
.ct-skel { background: #fff; border-radius: 22px; border: 1px solid ${C.line}; height: 150px; opacity: .7; }
.ct-top { display: grid; grid-template-columns: 44px 1fr 44px; align-items: center; padding: 14px 0 10px; }
.ct-top h1 { margin: 0; text-align: center; font-size: 19px; font-weight: 800; color: ${C.text}; }
.ct-rnd { width: 40px; height: 40px; border-radius: 50%; border: 0; background: #fff; box-shadow: 0 4px 12px rgba(20,60,50,.10); cursor: pointer;
    color: ${C.text}; font-size: 16px; display: flex; align-items: center; justify-content: center; text-decoration: none; }
.ct-rnd.on { background: ${C.green700}; color: #fff; }
@media (min-width: 761px) { .ct-sbar { display: flex; } .ct-top .ct-srch { display: none; } }
@media (max-width: 1024px) { .ct-grid { grid-template-columns: repeat(3, 1fr); } }
@media (max-width: 760px) {
    .ct-grid { grid-template-columns: repeat(2, 1fr); gap: 12px; }
    .ct-card { min-height: 128px; padding: 16px 8px; border-radius: 20px; }
    .ct-card b { font-size: 13.5px; }
    .ct-ico { width: 50px; height: 50px; font-size: 21px; }
    .ct-list { grid-template-columns: 1fr; }
    .ct-banner span { font-size: 14.5px; }
    .ct-hero { align-items: flex-start; padding: 16px; }
}
`;

/** Barre de titre "‹ Titre [action]" (le retour mène où l'on veut). */
function TopBar({ title, backTo, right }) {
    const navigate = useNavigate();
    return (
        <div className="ct-top">
            {backTo
                ? <Link to={backTo} className="ct-rnd" aria-label={tr('Retour', 'Back')}><i className="fas fa-chevron-left" /></Link>
                : <button className="ct-rnd" aria-label={tr('Retour', 'Back')} onClick={() => (window.history.length > 1 ? navigate(-1) : navigate('/'))}><i className="fas fa-chevron-left" /></button>}
            <h1>{title}</h1>
            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>{right}</div>
        </div>
    );
}

function SearchBar({ open, value, onChange, onSubmit, onClear, placeholder }) {
    return (
        <div className={`ct-sbar ${open ? 'open' : ''}`}>
            <i className="fas fa-magnifying-glass" />
            <input value={value} onChange={onChange} onKeyDown={e => e.key === 'Enter' && onSubmit()} placeholder={placeholder} />
            {value && <button onClick={onClear} aria-label={tr('Effacer', 'Clear')}><i className="fas fa-xmark" /></button>}
        </div>
    );
}

export default function Categories() {
    const { user } = useAuth();
    const [categories, setCategories] = useState([]);
    const [filiereImages, setFiliereImages] = useState({});
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [searchInput, setSearchInput] = useState('');
    const [showSearch, setShowSearch] = useState(false);
    const [params] = useSearchParams();
    const activeFiliere = params.get('f') || null; // null = cartes des filières, sinon spécialités de cette filière

    useEffect(() => {
        Promise.all([
            api.get('/api/public/categories'),
            api.get('/api/public/filiere-images').catch(() => ({ data: { data: [] } })),
        ]).then(([catRes, imgRes]) => {
            setCategories(catRes.data.data || []);
            const imgs = {};
            (imgRes.data.data || []).forEach(fi => { imgs[fi.name] = fi; });
            setFiliereImages(imgs);
        }).catch(() => {})
          .finally(() => setLoading(false));
    }, []);

    // Regroupement par filiere_name
    const grouped = {};
    for (const cat of categories) {
        const key = cat.filiere_name || 'Autres';
        if (!grouped[key]) grouped[key] = [];
        grouped[key].push(cat);
    }

    const filiereKeys = [
        ...FILIERE_ORDER.filter(f => grouped[f]),
        ...Object.keys(grouped).filter(f => !FILIERE_ORDER.includes(f)),
    ];

    const matchesCat = (cat) => {
        if (!search) return true;
        return cat.name?.toLowerCase().includes(search.toLowerCase()) ||
               cat.description?.toLowerCase().includes(search.toLowerCase());
    };

    const matchesFiliere = (filiereName) => {
        if (!search) return false;
        const s = search.toLowerCase();
        return filiereName.toLowerCase().includes(s) || pretty(filiereName).toLowerCase().includes(s);
    };

    const handleSearch = () => setSearch(searchInput);
    const onInput = e => { setSearchInput(e.target.value); setSearch(e.target.value); };
    const clearSearch = () => { setSearchInput(''); setSearch(''); };
    const searchOpen = showSearch || !!searchInput;
    const searchBtn = (
        <button className={`ct-rnd ct-srch ${searchOpen ? 'on' : ''}`} aria-label={tr('Rechercher', 'Search')} onClick={() => setShowSearch(s => !s)}>
            <i className="fas fa-magnifying-glass" />
        </button>
    );

    // ── VUE FILIÈRE (?f=...) ──
    if (activeFiliere) {
        const all = grouped[activeFiliere] || [];
        const cats = all.filter(matchesCat);
        const img = filiereImages[activeFiliere]?.image ? `/storage/${filiereImages[activeFiliere].image}` : null;

        return (
            <PageShell>
                <style>{css}</style>
                <TopBar title={pretty(activeFiliere)} backTo="/formations" right={searchBtn} />

                <div className="ct-hero">
                    <span className="ct-ico">{img ? <img src={img} alt="" /> : <i className={`fas ${filiereIcon(pretty(activeFiliere))}`} />}</span>
                    <div>
                        <h2>{pretty(activeFiliere)}</h2>
                        {getFiliereDesc()[activeFiliere] && <p>{getFiliereDesc()[activeFiliere]}</p>}
                        <small><i className="fas fa-graduation-cap" />{plural(all.length, 'spécialité')} {tr(`disponible${all.length > 1 ? 's' : ''}`, 'available')}</small>
                    </div>
                </div>

                <SearchBar open={searchOpen} value={searchInput} onChange={onInput} onSubmit={handleSearch} onClear={clearSearch}
                    placeholder={tr('Rechercher une spécialité...', 'Search a speciality...')} />

                <div className="ct-sec"><h3>{tr('Formations par spécialité', 'Programmes by speciality')}</h3></div>

                {loading ? (
                    <div className="ct-list">{[...Array(6)].map((_, i) => <div key={i} className="ct-skel" style={{ height: 80 }} />)}</div>
                ) : cats.length === 0 ? (
                    <div className="ct-empty">
                        <i className="fas fa-magnifying-glass" />
                        <p>{tr('Aucune spécialité trouvée', 'No speciality found')}</p>
                    </div>
                ) : (
                    <div className="ct-list">
                        {cats.map(cat => <SpecialiteRow key={cat.id} cat={cat} />)}
                    </div>
                )}
            </PageShell>
        );
    }

    // ── VUE PRINCIPALE : cartes des filières ──
    const isSearching = !!search;
    const noResult = isSearching && filiereKeys.every(f => {
        const allCats = grouped[f] || [];
        return matchesFiliere(f) ? allCats.length === 0 : allCats.filter(matchesCat).length === 0;
    });

    return (
        <PageShell>
            <style>{css}</style>
            <TopBar title={tr('Nos Spécialités', 'Our Specialities')} right={searchBtn} />

            <div className="ct-head">
                <h2>{tr("Choisissez votre domaine d'études", 'Choose your field of study')}</h2>
                <p>{tr('Cliquez sur une filière pour découvrir ses spécialités', 'Click on a field to discover its specialities')}</p>
            </div>

            <SearchBar open={searchOpen} value={searchInput} onChange={onInput} onSubmit={handleSearch} onClear={clearSearch}
                placeholder={tr('Rechercher une filière ou spécialité...', 'Search a field or speciality...')} />

            {loading && (
                <div className="ct-grid">{[...Array(8)].map((_, i) => <div key={i} className="ct-skel" />)}</div>
            )}

            {/* Résultats de recherche */}
            {!loading && isSearching && (
                <>
                    {filiereKeys.map(filiere => {
                        const allCats = grouped[filiere] || [];
                        const cats = matchesFiliere(filiere) ? allCats : allCats.filter(matchesCat);
                        if (cats.length === 0) return null;
                        return (
                            <div key={filiere}>
                                <div className="ct-sec">
                                    <h3>{pretty(filiere)}</h3>
                                    <span>{plural(cats.length, 'spécialité')}</span>
                                </div>
                                <div className="ct-list">
                                    {cats.map(cat => <SpecialiteRow key={cat.id} cat={cat} />)}
                                </div>
                            </div>
                        );
                    })}
                    {noResult && (
                        <div className="ct-empty">
                            <i className="fas fa-magnifying-glass" />
                            <p>{tr('Aucun résultat pour', 'No results for')} {tr('« ', '“')}{search}{tr(' »', '”')}</p>
                            <button onClick={clearSearch}>{tr('Effacer', 'Clear')}</button>
                        </div>
                    )}
                </>
            )}

            {/* Grille des filières */}
            {!loading && !isSearching && (
                <div className="ct-grid">
                    {filiereKeys.map(key => (
                        <FiliereCard key={key} name={key} count={(grouped[key] || []).length} filiereImage={filiereImages[key]} />
                    ))}
                </div>
            )}

            <Link to={user ? '/dashboard' : '/register'} className="ct-banner">
                <i className="fas fa-graduation-cap" />
                <span>{tr('Une formation de qualité pour un avenir meilleur.', 'Quality training for a better future.')}</span>
                <em><i className="fas fa-chevron-right" /></em>
            </Link>
        </PageShell>
    );
}

function FiliereCard({ name, count, filiereImage }) {
    const imgUrl = filiereImage?.image ? `/storage/${filiereImage.image}` : null;
    return (
        <Link to={`/formations?f=${encodeURIComponent(name)}`} className="ct-card">
            <span className="ct-ico">{imgUrl ? <img src={imgUrl} alt="" /> : <i className={`fas ${filiereIcon(pretty(name))}`} />}</span>
            <span>
                <b>{pretty(name)}</b>
                {count > 0 && <small>{plural(count, 'spécialité')}</small>}
            </span>
        </Link>
    );
}

function SpecialiteRow({ cat }) {
    const catImg = cat.image ? `/storage/${cat.image}` : null;
    // cat.icon est une classe Font Awesome complète (ex. "fas fa-laptop")
    return (
        <Link to={`/formations/${cat.id}`} className="ct-row">
            <span className="ct-ico">{catImg ? <img src={catImg} alt="" /> : <i className={cat.icon || 'fas fa-graduation-cap'} />}</span>
            <div>
                <b>{cat.name}</b>
                <small>{cat.description || tr('Voir les cours', 'View courses')}</small>
            </div>
            <i className="fas fa-chevron-right" />
        </Link>
    );
}
