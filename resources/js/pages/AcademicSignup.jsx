import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../api';
import { useAuth } from '../context/AuthContext';
import { AppShell, AppTitle, Box, GreenButton, GhostButton, SearchInput, Tip, K } from '../components/v2/app';

// Inscription academique en 5 etapes (maquettes de Shalom, 27/11/2026).
const STEPS = ['Niveau scolaire', 'Filière', 'Spécialité', 'Cycle', 'Niveau'];

const NIVEAUX = [
    { k: 'BTS', icon: 'fa-graduation-cap', color: K.green, title: 'BTS', l1: 'Brevet de Technicien Supérieur', l2: 'Formation professionnelle avancée' },
    { k: 'HND', icon: 'fa-graduation-cap', color: '#0F766E', title: 'HND', l1: 'Higher National Diploma', l2: 'Anglophone sub-system (BTS equivalent)' },
    { k: 'Licence', icon: 'fa-graduation-cap', color: K.navy, title: 'Licence', l1: 'Licence universitaire', l2: 'Formation académique supérieure' },
    { k: 'Master', icon: 'fa-user-graduate', color: K.purple, title: 'Master', l1: 'Master 1 et Master 2', l2: 'Formation spécialisée de haut niveau' },
];

const filiereLook = (name = '') => {
    const n = name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    if (/computer/.test(n)) return ['fa-laptop-code', '#2563EB', '#EAF1FE', 'Software & Systems'];
    if (/network/.test(n)) return ['fa-network-wired', '#0E7A4F', '#E7F6EE', 'Networks & Telecoms'];
    if (/electrical/.test(n)) return ['fa-bolt', '#F59E0B', '#FFF6DD', 'Power & Electronics'];
    if (/thermal/.test(n)) return ['fa-temperature-half', '#EA580C', '#FFEDD5', 'Cooling & Energy'];
    if (/civil engineering/.test(n)) return ['fa-building', '#B45309', '#FDF0E1', 'Construction & Works'];
    if (/mechanical/.test(n)) return ['fa-gear', '#475569', '#EEF2F6', 'Manufacturing'];
    if (/chemical/.test(n)) return ['fa-flask', '#7C3AED', '#F1ECFE', 'Chemistry & Processes'];
    if (/biological/.test(n)) return ['fa-dna', '#16A34A', '#E8F7EC', 'Biotechnology'];
    if (/petroleum|mining/.test(n)) return ['fa-oil-well', '#334155', '#E2E8F0', 'Mines & Petroleum'];
    if (/water/.test(n)) return ['fa-droplet', '#0284C7', '#E0F2FE', 'Water & Hydraulics'];
    if (/environmental/.test(n)) return ['fa-tree', '#15803D', '#DCFCE7', 'Nature & Environment'];
    if (/medical/.test(n)) return ['fa-heart-pulse', '#E5484D', '#FDECEC', 'Health care'];
    if (/agricultural/.test(n)) return ['fa-seedling', '#16A34A', '#E8F7EC', 'Farming & Food'];
    if (/legal/.test(n)) return ['fa-scale-balanced', '#1E3A8A', '#E0E7FF', 'Law & Tax'];
    if (/trade|business/.test(n)) return ['fa-cart-shopping', '#DB2777', '#FCE7F3', 'Trade & Finance'];
    if (/^management/.test(n)) return ['fa-chart-simple', '#0E7A4F', '#E7F6EE', 'Management'];
    if (/tourism|hotel/.test(n)) return ['fa-utensils', '#7C3AED', '#F1ECFE', 'Tourism & Hotels'];
    if (/mass communication/.test(n)) return ['fa-bullhorn', '#2563EB', '#EAF1FE', 'Media'];
    if (/home economics/.test(n)) return ['fa-hand-holding-heart', '#0D9488', '#CCFBF1', 'Social & Beauty'];
    if (/arts and culture/.test(n)) return ['fa-palette', '#C026D3', '#FAE8FF', 'Arts & Design'];
    if (/^education/.test(n)) return ['fa-chalkboard-user', '#B45309', '#FDF0E1', 'Teaching'];
    if (/informatique/.test(n)) return ['fa-laptop-code', '#2563EB', '#EAF1FE', 'Développement & Systèmes'];
    if (/reseaux|telecom/.test(n)) return ['fa-network-wired', '#0E7A4F', '#E7F6EE', 'Réseaux & Télécoms'];
    if (/electrique/.test(n)) return ['fa-bolt', '#F59E0B', '#FFF6DD', 'Énergie & Électronique'];
    if (/thermique/.test(n)) return ['fa-temperature-half', '#EA580C', '#FFEDD5', 'Froid, fluides & énergie'];
    if (/civil/.test(n)) return ['fa-building', '#B45309', '#FDF0E1', 'Construction & Travaux'];
    if (/mecanique/.test(n)) return ['fa-gear', '#475569', '#EEF2F6', 'Maintenance & Production'];
    if (/chimique/.test(n)) return ['fa-flask', '#7C3AED', '#F1ECFE', 'Chimie & Procédés'];
    if (/biologique/.test(n)) return ['fa-dna', '#16A34A', '#E8F7EC', 'Biologie & Alimentation'];
    if (/geologique|petrol/.test(n)) return ['fa-oil-well', '#334155', '#E2E8F0', 'Mines & Pétrole'];
    if (/eaux/.test(n)) return ['fa-droplet', '#0284C7', '#E0F2FE', 'Eau & Hydraulique'];
    if (/environnement/.test(n)) return ['fa-tree', '#15803D', '#DCFCE7', 'Nature & Environnement'];
    if (/medico|biomedical|sante/.test(n)) return ['fa-heart-pulse', '#E5484D', '#FDECEC', 'Soins & Santé'];
    if (/agriculture|elevage/.test(n)) return ['fa-seedling', '#16A34A', '#E8F7EC', 'Agriculture & Élevage'];
    if (/commerce/.test(n)) return ['fa-cart-shopping', '#DB2777', '#FCE7F3', 'Vente & Commerce'];
    if (/gestion/.test(n)) return ['fa-chart-simple', '#0E7A4F', '#E7F6EE', 'Gestion & Finance'];
    if (/juridique/.test(n)) return ['fa-scale-balanced', '#1E3A8A', '#E0E7FF', 'Droit & Fiscalité'];
    if (/tourisme|hotel/.test(n)) return ['fa-utensils', '#7C3AED', '#F1ECFE', 'Tourisme & Hôtellerie'];
    if (/sportives|sport/.test(n)) return ['fa-person-running', '#EA580C', '#FFEDD5', 'Sport'];
    if (/arts|culture/.test(n)) return ['fa-palette', '#C026D3', '#FAE8FF', 'Arts & Design'];
    if (/economie/.test(n)) return ['fa-hand-holding-heart', '#0D9488', '#CCFBF1', 'Social & Beauté'];
    if (/communication/.test(n)) return ['fa-bullhorn', '#2563EB', '#EAF1FE', 'Médias & Communication'];
    if (/education/.test(n)) return ['fa-chalkboard-user', '#B45309', '#FDF0E1', 'Enseignement'];
    return ['fa-graduation-cap', '#0E7A4F', '#E7F6EE', 'Autres domaines'];
};

// Les noms de filieres sont saisis sans accents en base.
const pretty = (n = '') => n.replace(/\bGenie\b/g, 'Génie').replace(/\bElectrique\b/g, 'Électrique').replace(/\bMecanique\b/g, 'Mécanique')
    .replace(/\bSante\b/g, 'Santé').replace(/\bElevage\b/g, 'Élevage').replace(/\bHotellerie\b/g, 'Hôtellerie').replace(/\bThermique\b/g, 'Thermique');

const specIcon = (name = '') => {
    const n = name.toLowerCase();
    if (/logiciel|web|infograph/.test(n)) return ['fa-code', '#2563EB'];
    if (/réseau|reseau|télécom|telecom/.test(n)) return ['fa-network-wired', '#0E7A4F'];
    if (/sécurité|securite|cyber/.test(n)) return ['fa-shield-halved', '#7C3AED'];
    if (/donn|information/.test(n)) return ['fa-database', '#0EA5E9'];
    if (/maintenance|mécatronique|mecatronique|automat/.test(n)) return ['fa-screwdriver-wrench', '#475569'];
    if (/énergie|energie|électro|electro/.test(n)) return ['fa-bolt', '#F59E0B'];
    if (/commerce|marketing|vente/.test(n)) return ['fa-cart-shopping', '#E5484D'];
    if (/compta|banque|finance/.test(n)) return ['fa-coins', '#C98A00'];
    if (/santé|sante|infirm|sage|kiné|kine|radio|labo|médic|medic/.test(n)) return ['fa-stethoscope', '#E5484D'];
    if (/bâtiment|batiment|travaux|géomètre|geometre|menuiserie|sanitaire/.test(n)) return ['fa-helmet-safety', '#B45309'];
    if (/production|agro/.test(n)) return ['fa-leaf', '#16A34A'];
    return ['fa-book', '#0E7A4F'];
};

function Stepper({ step }) {
    return (
        <div style={{ display: 'flex', alignItems: 'flex-start', margin: '4px 0 16px' }}>
            {STEPS.map((s, i) => {
                const done = i < step, cur = i === step;
                return (
                    <div key={s} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', position: 'relative' }}>
                        {i > 0 && <span style={{ position: 'absolute', top: 14, right: '50%', width: '100%', height: 2, background: i <= step ? K.green : '#D9E0E5' }} />}
                        <span style={{
                            position: 'relative', width: 30, height: 30, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center',
                            fontSize: 13, fontWeight: 800, background: done ? K.green : cur ? K.greenDark : '#fff',
                            color: done || cur ? '#fff' : K.muted, border: done || cur ? 0 : '2px solid #D9E0E5',
                        }}>{done ? <i className="fas fa-check" style={{ fontSize: 12 }} /> : i + 1}</span>
                        <span style={{ marginTop: 6, fontSize: 11, textAlign: 'center', color: cur ? K.text : K.muted, fontWeight: cur ? 700 : 500, lineHeight: 1.2 }}>{s}</span>
                    </div>
                );
            })}
        </div>
    );
}

const Radio = ({ on }) => (
    <span style={{ width: 22, height: 22, borderRadius: '50%', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center',
        background: on ? K.green : '#fff', border: on ? 0 : '2px solid #C9D2D9', color: '#fff', fontSize: 11 }}>
        {on && <i className="fas fa-check" />}
    </span>
);

export default function AcademicSignup() {
    const { user, setUser } = useAuth();
    const navigate = useNavigate();
    const [step, setStep] = useState(0);
    const [filieres, setFilieres] = useState([]);
    const [niveau, setNiveau] = useState(() => (/^HND/i.test(user?.niveau || '') ? 'HND' : /^L/i.test(user?.niveau || '') ? 'Licence' : /^M/i.test(user?.niveau || '') ? 'Master' : 'BTS'));
    const [filiere, setFiliere] = useState('');
    const [spec, setSpec] = useState(user?.category_id || null);
    const [cycle, setCycle] = useState(null);
    const [sem, setSem] = useState(user?.niveau ? { annee: Number(String(user.niveau).replace(/\D/g, '')) || 1 } : null);
    const [q, setQ] = useState('');
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        setFilieres([]);
        api.get('/api/academic/options', { params: { diplome: niveau === 'HND' ? 'HND' : 'BTS' } }).then(r => {
            const list = r.data.filieres || [];
            setFilieres(list);
            // Changement BTS <-> HND : on garde la filiere seulement si elle existe dans la nouvelle liste.
            const mine = user?.category_id && list.find(x => x.specialites.some(s => s.id === user.category_id));
            setFiliere(f => (list.some(x => x.name === f) ? f : (mine ? mine.name : '')));
            setSpec(sp => (list.some(x => x.specialites.some(s => s.id === sp)) ? sp : null));
        }).catch(() => toast.error('Impossible de charger les filières.'));
    }, [niveau === 'HND']);

    useEffect(() => { setQ(''); window.scrollTo(0, 0); }, [step]);
    const theCycle = cycle || niveau || 'BTS';
    // Le BTS 3 n'existe que dans les filieres de sante.
    const isSante = /sant|m[ée]dico|biom[ée]dical|medical/i.test(filiere || '');

    const specs = useMemo(() => (filieres.find(f => f.name === filiere)?.specialites || []), [filieres, filiere]);
    const match = (s) => !q || s.toLowerCase().includes(q.toLowerCase());

    // BTS 1-2 (BTS 3 en sante), Licence (1 an), Master 1-2 ; deux semestres par niveau.
    // Semestres numerotes a la suite : Licence S5-S6, Master 1 S7-S8, Master 2 S9.
    // Acces cumulatif (maquettes 30/11/2026) : Niveau 1 = S1-S2, Niveau 2 = S1 a S4, Niveau 3 = S1 a S6.
    const levels = theCycle === 'Licence' ? [[1, [5, 6]]]
        : theCycle === 'Master' ? [[1, [7, 8]], [2, [7, 8, 9]]]
        : isSante ? [[1, [1, 2]], [2, [1, 2, 3, 4]], [3, [1, 2, 3, 4, 5, 6]]] : [[1, [1, 2]], [2, [1, 2, 3, 4]]];
    const levelName = (a) => (theCycle === 'Licence' ? 'Licence' : theCycle === 'Master' ? `Master ${a}` : `${theCycle === 'HND' ? 'HND' : 'BTS'} ${a}`);

    const canNext = [!!niveau, !!filiere, !!spec, !!theCycle, !!sem][step];
    const next = async () => {
        if (step < 4) return setStep(step + 1);
        setSaving(true);
        try {
            const { data } = await api.put('/api/academic', { cycle: theCycle, category_id: spec, annee: sem.annee });
            setUser(data.user);
            toast.success('Votre parcours est enregistré !');
            navigate('/dashboard');
        } catch (e) {
            toast.error(e.response?.data?.message || "Impossible d'enregistrer votre parcours.");
        } finally {
            setSaving(false);
        }
    };
    const back = () => (step ? setStep(step - 1) : navigate(-1));

    const NavButtons = ({ label = 'Continuer' }) => (
        <div style={{ display: 'grid', gridTemplateColumns: step ? '1fr 1.4fr' : '1fr', gap: 12, marginTop: 16 }}>
            {step > 0 && <GhostButton onClick={back}><i className="fas fa-arrow-left" /> Retour</GhostButton>}
            <GreenButton disabled={!canNext || saving} onClick={next}>
                {saving ? <><i className="fas fa-spinner fa-spin" /> Enregistrement…</> : <>{label} <i className="fas fa-arrow-right" /></>}
            </GreenButton>
        </div>
    );

    return (
        <AppShell>
            <AppTitle title="Inscription académique" sub="Complétez votre parcours pour personnaliser votre expérience" onBack={back} />
            <Stepper step={step} />

            {step === 0 && (
                <>
                    <Box style={{ padding: 16 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 14 }}>
                            <i className="fas fa-graduation-cap" style={{ fontSize: 30, color: K.green }} />
                            <div>
                                <b style={{ fontSize: 17 }}>Votre niveau scolaire</b>
                                <div style={{ fontSize: 12.5, color: K.muted }}>Choisissez le niveau correspondant à votre profil</div>
                            </div>
                        </div>
                        <div style={{ display: 'grid', gap: 10 }}>
                            {NIVEAUX.map(n => {
                                const on = niveau === n.k;
                                return (
                                    <button key={n.k} onClick={() => { setNiveau(n.k); setCycle(null); setSem(null); }} style={{
                                        display: 'flex', alignItems: 'center', gap: 14, padding: '14px 14px', borderRadius: 14, cursor: 'pointer', textAlign: 'left',
                                        background: on ? K.greenSoft : '#fff', border: `1.5px solid ${on ? K.green : K.line}`,
                                    }}>
                                        <i className={`fas ${n.icon}`} style={{ fontSize: 30, color: n.color, width: 44, textAlign: 'center' }} />
                                        <span style={{ flex: 1 }}>
                                            <b style={{ display: 'block', fontSize: 16, color: K.text }}>{n.title}</b>
                                            <span style={{ display: 'block', fontSize: 13, color: K.text }}>{n.l1}</span>
                                            {n.l2 && <span style={{ display: 'block', fontSize: 12, color: K.muted }}>{n.l2}</span>}
                                        </span>
                                        <Radio on={on} />
                                    </button>
                                );
                            })}
                        </div>
                        <div style={{ marginTop: 12 }}>
                            <Tip icon="fa-circle-info" tone="blue">Vous pourrez choisir votre filière et spécialité à l'étape suivante.</Tip>
                        </div>
                        <GreenButton style={{ marginTop: 14 }} onClick={next}>Suivant <i className="fas fa-arrow-right" /></GreenButton>
                    </Box>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginTop: 18, padding: '18px 16px', borderRadius: 18,
                        background: 'linear-gradient(160deg, #fff 55%, #EAF6EF 100%)', border: `1px solid ${K.line}` }}>
                        <i className="fas fa-trophy" style={{ fontSize: 44, color: K.gold }} />
                        <span style={{ width: 1, alignSelf: 'stretch', background: K.line }} />
                        <span>
                            <b style={{ display: 'block', fontSize: 17 }}>Avec INSAM-IA,</b>
                            <i style={{ fontSize: 14, color: K.text }}>votre réussite est notre priorité !</i>
                        </span>
                    </div>
                </>
            )}

            {step === 1 && (
                <>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: 14, borderRadius: 16, background: K.greenSoft, marginBottom: 12 }}>
                        <span style={{ width: 46, height: 46, borderRadius: '50%', background: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                            <i className="fas fa-graduation-cap" style={{ fontSize: 22, color: K.text }} />
                        </span>
                        <span>
                            <b style={{ display: 'block', fontSize: 15 }}>Choisissez votre filière</b>
                            <span style={{ fontSize: 12.5, color: K.muted }}>Sélectionnez la filière qui correspond à votre domaine d'études.</span>
                        </span>
                    </div>
                    <SearchInput placeholder="Rechercher une filière..." value={q} onChange={setQ} />
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginTop: 12 }}>
                        {filieres.filter(f => match(pretty(f.name)) || match(f.name)).map(f => {
                            const [icon, color, bg, sub] = filiereLook(f.name);
                            const on = filiere === f.name;
                            return (
                                <button key={f.name} onClick={() => { setFiliere(f.name); if (!f.specialites.some(s => s.id === spec)) setSpec(null); }} style={{
                                    display: 'flex', alignItems: 'center', gap: 10, padding: 10, borderRadius: 14, cursor: 'pointer', textAlign: 'left', position: 'relative',
                                    background: on ? K.greenSoft : '#fff', border: `1.5px solid ${on ? K.green : K.line}`, minHeight: 70,
                                }}>
                                    <span style={{ width: 42, height: 42, borderRadius: 12, background: bg, color, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 19, flexShrink: 0 }}>
                                        <i className={`fas ${icon}`} />
                                    </span>
                                    <span style={{ flex: 1, minWidth: 0 }}>
                                        <b style={{ display: 'block', fontSize: 12.5, color: K.text, lineHeight: 1.25, paddingRight: 18 }}>{pretty(f.name)}</b>
                                        <span style={{ display: 'block', fontSize: 11, color: K.muted, marginTop: 2 }}>{sub}</span>
                                    </span>
                                    <span style={{ position: 'absolute', top: 8, right: 8 }}><Radio on={on} /></span>
                                </button>
                            );
                        })}
                        {!filieres.length && <div style={{ gridColumn: '1 / -1', textAlign: 'center', color: K.muted, padding: 20 }}><i className="fas fa-spinner fa-spin" /> Chargement…</div>}
                    </div>
                    <div style={{ marginTop: 12 }}>
                        <Tip icon="fa-lightbulb" tone="purple" title="Bon à savoir">Vous pourrez choisir votre spécialité après cette étape.</Tip>
                    </div>
                    <NavButtons />
                </>
            )}

            {step === 2 && (
                <>
                    <b style={{ display: 'block', fontSize: 19 }}>Choisissez votre spécialité</b>
                    <div style={{ fontSize: 12.5, color: K.muted, margin: '3px 0 12px' }}>Sélectionnez votre spécialité</div>
                    <SearchInput placeholder="Rechercher une spécialité..." value={q} onChange={setQ} />
                    <Box style={{ marginTop: 12, padding: 6 }}>
                        {specs.filter(s => match(s.name)).map((s, i, arr) => {
                            const [icon, color] = specIcon(s.name);
                            const on = spec === s.id;
                            return (
                                <button key={s.id} onClick={() => setSpec(s.id)} style={{
                                    width: '100%', display: 'flex', alignItems: 'center', gap: 14, padding: '13px 10px', cursor: 'pointer', textAlign: 'left',
                                    background: on ? K.greenSoft : 'transparent', border: 0, borderRadius: 12,
                                    borderBottom: i < arr.length - 1 && !on ? `1px solid ${K.line}` : 0,
                                }}>
                                    <i className={`fas ${icon}`} style={{ fontSize: 18, color, width: 24, textAlign: 'center' }} />
                                    <span style={{ flex: 1, fontSize: 14, color: K.text, fontWeight: on ? 700 : 500 }}>{s.name.charAt(0) + s.name.slice(1).toLowerCase()}</span>
                                    <Radio on={on} />
                                </button>
                            );
                        })}
                        {!specs.length && <div style={{ textAlign: 'center', color: K.muted, padding: 20 }}>Choisissez d'abord une filière.</div>}
                    </Box>
                    <NavButtons label="Suivant" />
                </>
            )}

            {step === 3 && (
                <>
                    <b style={{ display: 'block', fontSize: 19, marginBottom: 12 }}>Choisissez votre cycle d'études</b>
                    {[
                        { k: 'HND', bg: '#0F766E', icon: 'fa-certificate', big: 'HND', small: 'Higher National Diploma', title: 'HND Cycle',
                            text: 'Anglophone professional training with a targeted preparation for the HND exam.',
                            parcours: ['HND 1 (S1 - S2)', 'HND 2 (S3 - S4)', ...(isSante ? ['HND 3 (S5 - S6)'] : [])] },
                        { k: 'BTS', bg: K.greenDark, icon: 'fa-scroll', big: 'BTS', small: 'Brevet de Technicien Supérieur', title: 'Cycle BTS',
                            text: "Formation professionnelle de haut niveau, avec une préparation ciblée pour l'examen BTS.",
                            parcours: ['BTS 1 (S1 - S2)', 'BTS 2 (S3 - S4)', ...(isSante ? ['BTS 3 (S5 - S6)'] : [])] },
                        { k: 'Licence', bg: K.navy, icon: 'fa-building-columns', big: 'Licence', small: 'Licence professionnelle', title: 'Cycle Licence',
                            text: 'Une année pour approfondir vos connaissances après le BTS.', parcours: ['Licence (S5 - S6)'] },
                        { k: 'Master', bg: '#4C1D95', icon: 'fa-user-graduate', big: 'Master', small: 'Master professionnel', title: 'Cycle Master',
                            text: 'Formation spécialisée de haut niveau après la Licence.', parcours: ['Master 1 (S7 - S8)', 'Master 2 (S9)'] },
                    ].filter(c => c.k === theCycle).map(c => {
                        const on = theCycle === c.k;
                        return (
                            <button key={c.k} onClick={() => { setCycle(c.k); setSem(null); }} style={{
                                width: '100%', display: 'flex', gap: 14, padding: 12, marginBottom: 12, borderRadius: 18, cursor: 'pointer', textAlign: 'left', position: 'relative',
                                background: '#fff', border: `1.5px solid ${on ? K.green : K.line}`,
                            }}>
                                <span style={{ width: 118, minHeight: 130, borderRadius: 14, background: c.bg, color: '#fff', display: 'flex', flexDirection: 'column',
                                    alignItems: 'center', justifyContent: 'center', gap: 6, flexShrink: 0, padding: 8, textAlign: 'center' }}>
                                    <i className={`fas ${c.icon}`} style={{ fontSize: 30 }} />
                                    <b style={{ fontSize: 22 }}>{c.big}</b>
                                    <span style={{ fontSize: 10.5, lineHeight: 1.25 }}>{c.small}</span>
                                </span>
                                <span style={{ flex: 1, minWidth: 0 }}>
                                    <b style={{ display: 'block', fontSize: 16, color: K.text, marginBottom: 6 }}>{c.title}</b>
                                    <span style={{ display: 'block', fontSize: 13, color: K.text, lineHeight: 1.45 }}>{c.text}</span>
                                    {c.parcours && (
                                        <span style={{ display: 'flex', gap: 8, marginTop: 10, padding: '8px 10px', borderRadius: 12, background: K.greenSoft, fontSize: 12 }}>
                                            <i className="fas fa-circle-check" style={{ color: K.green, marginTop: 2 }} />
                                            <span><b>Parcours :</b> {c.parcours.map(p => <span key={p} style={{ display: 'block' }}>{p}</span>)}</span>
                                        </span>
                                    )}
                                </span>
                                <span style={{ position: 'absolute', top: 10, right: 10 }}><Radio on={on} /></span>
                            </button>
                        );
                    })}
                    <Tip icon="fa-lightbulb" title="À savoir !">{theCycle === 'Licence' ? 'La Licence dure 1 an (semestres 5 et 6).' : theCycle === 'Master' ? 'Le Master dure 2 ans : Master 1 (S7 - S8) et Master 2 (S9).' : `Le ${theCycle} est organisé en ${isSante ? '3 niveaux (6 semestres)' : '2 niveaux (4 semestres)'}.`} Pour changer de cycle, revenez à l'étape 1.</Tip>
                    <NavButtons label="Suivant" />
                    <div style={{ textAlign: 'center', marginTop: 22 }}>
                        <b style={{ fontSize: 17, color: K.greenDark }}>INSAM-IA</b>
                        <div style={{ fontSize: 12, color: K.muted }}>Votre réussite, notre priorité</div>
                    </div>
                </>
            )}

            {step === 4 && (
                <>
                    <b style={{ display: 'block', fontSize: 19 }}>Sélection du niveau</b>
                    <div style={{ fontSize: 12.5, color: K.muted, margin: '3px 0 12px' }}>Choisissez votre niveau : vous aurez accès à tous les semestres jusqu'à ce niveau</div>
                    {levels.map(([a, sems]) => {
                        const on = sem?.annee === a;
                        const plain = theCycle === 'Licence' || theCycle === 'Master';
                        return (
                            <button key={a} onClick={() => setSem({ annee: a })} style={{
                                width: '100%', display: 'flex', alignItems: 'center', gap: 14, padding: '18px 16px', borderRadius: 18, marginBottom: 12, cursor: 'pointer', textAlign: 'left',
                                background: on ? K.greenSoft : '#fff', border: `1.5px solid ${on ? K.green : K.line}`,
                            }}>
                                <span style={{ width: 54, height: 54, borderRadius: '50%', background: on ? '#fff' : '#F1F5F9', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                                    <i className="fas fa-graduation-cap" style={{ fontSize: 26, color: K.text }} />
                                </span>
                                <span style={{ flex: 1 }}>
                                    <b style={{ display: 'block', color: K.text, fontSize: 18 }}>{plain ? levelName(a) : `Niveau ${a}`}</b>
                                    <span style={{ display: 'block', fontSize: 12, color: K.muted, margin: '1px 0 4px' }}>{plain ? '' : `${levelName(a)} • ${['', '1ère', '2e', '3e'][a]} année`}</span>
                                    <span style={{ fontSize: 13, color: K.text }}>Accès aux Semestres {sems.length > 1 ? `${sems.slice(0, -1).join(', ')} et ${sems[sems.length - 1]}` : sems[0]}</span>
                                </span>
                                <Radio on={on} />
                            </button>
                        );
                    })}
                    <Tip icon="fa-calendar-days">Chaque semestre contient des cours, exercices et quiz.</Tip>
                    <NavButtons label="Valider" />
                </>
            )}
        </AppShell>
    );
}
