import { useState, useEffect, useCallback } from 'react';
import api from '../api';
import { useAuth } from '../context/AuthContext';
import { useLang } from '../context/LangContext';
import { tr } from '../i18n';

const TEAL = '#5BBCB4';
const NAVY = '#1B2A4A';
const TEAL_LIGHT = '#e8f6f5';
const NAVY_LIGHT = '#f0f2f6';
const WHITE = '#ffffff';
const GRAY = '#6b7280';
const GRAY_LIGHT = '#f3f4f6';
const RED = '#ef4444';
const GREEN = '#22c55e';
const ORANGE = '#f59e0b';

const PHASE_LABELS = [
    { num: 1, fr: 'Bilan de Profil', en: 'Profile Assessment' },
    { num: 2, fr: 'Exploration', en: 'Exploration' },
    { num: 3, fr: 'Specialite', en: 'Specialty' },
    { num: 4, fr: 'Finalisation', en: 'Finalization' },
];

const MATIERES = [
    'Mathematiques', 'Physique', 'Chimie', 'SVT', 'Informatique', 'Francais',
    'Anglais', 'Histoire-Geo', 'Philosophie', 'Economie', 'Comptabilite',
    'Droit', 'Biologie', 'Electronique', 'Mecanique', 'Dessin technique',
];

const PASSIONS = [
    'Technologie', 'Sante', 'Commerce', 'Art/Design', 'Agriculture', 'Sport',
    'Musique', 'Communication', 'Environnement', 'Entrepreneuriat', 'Recherche',
    'Enseignement', 'Ingenierie', 'Droit/Justice', 'Finance',
];

const VALEURS = [
    'Salaire eleve', 'Stabilite', 'Creativite', 'Aider les autres', 'Leadership',
    'Autonomie', 'Travail d\'equipe', 'Innovation', 'Reconnaissance', 'Equilibre vie pro/perso',
];

const ENVIRONNEMENTS = [
    'Bureau', 'Terrain/Exterieur', 'Laboratoire', 'Atelier/Usine',
    'Hopital/Clinique', 'Ecole/Formation', 'A domicile', 'Deplacement/Voyage',
];

const ITEM_EN = {
    'Mathematiques': 'Mathematics',
    'Physique': 'Physics',
    'Chimie': 'Chemistry',
    'SVT': 'Biology (SVT)',
    'Informatique': 'Computer Science',
    'Francais': 'French',
    'Anglais': 'English',
    'Histoire-Geo': 'History-Geography',
    'Philosophie': 'Philosophy',
    'Economie': 'Economics',
    'Comptabilite': 'Accounting',
    'Droit': 'Law',
    'Biologie': 'Biology',
    'Electronique': 'Electronics',
    'Mecanique': 'Mechanics',
    'Dessin technique': 'Technical drawing',
    'Technologie': 'Technology',
    'Sante': 'Health',
    'Commerce': 'Business',
    'Art/Design': 'Art/Design',
    'Agriculture': 'Agriculture',
    'Sport': 'Sport',
    'Musique': 'Music',
    'Communication': 'Communication',
    'Environnement': 'Environment',
    'Entrepreneuriat': 'Entrepreneurship',
    'Recherche': 'Research',
    'Enseignement': 'Teaching',
    'Ingenierie': 'Engineering',
    'Droit/Justice': 'Law/Justice',
    'Finance': 'Finance',
    'Salaire eleve': 'High salary',
    'Stabilite': 'Stability',
    'Creativite': 'Creativity',
    'Aider les autres': 'Helping others',
    'Leadership': 'Leadership',
    'Autonomie': 'Autonomy',
    "Travail d'equipe": 'Teamwork',
    'Innovation': 'Innovation',
    'Reconnaissance': 'Recognition',
    'Equilibre vie pro/perso': 'Work-life balance',
    'Bureau': 'Office',
    'Terrain/Exterieur': 'Field/Outdoors',
    'Laboratoire': 'Laboratory',
    'Atelier/Usine': 'Workshop/Factory',
    'Hopital/Clinique': 'Hospital/Clinic',
    'Ecole/Formation': 'School/Training',
    'A domicile': 'At home',
    'Deplacement/Voyage': 'Travel',
};
const itemLabel = (item) => tr(item, ITEM_EN[item] || item);

const CHECKLIST_DOCS = [
    { id: 'bac', label: 'Releve de notes du BAC / GCE', en: 'BAC / GCE transcript' },
    { id: 'diplome', label: 'Copie du diplome (BAC, GCE, etc.)', en: 'Copy of diploma (BAC, GCE, etc.)' },
    { id: 'cni', label: 'Copie de la CNI ou acte de naissance', en: 'Copy of national ID card or birth certificate' },
    { id: 'photos', label: 'Photos d\'identite (4x4)', en: 'Passport photos (4x4)' },
    { id: 'cv', label: 'CV mis a jour', en: 'Updated CV' },
    { id: 'lettre', label: tr('Lettre de motivation', 'Motivation letter'), en: 'Motivation letter' },
    { id: 'recommandation', label: 'Lettres de recommandation', en: 'Letters of recommendation' },
    { id: 'certificat', label: 'Certificat medical', en: 'Medical certificate' },
    { id: 'frais', label: 'Preuve de paiement des frais d\'inscription', en: 'Proof of payment of registration fees' },
    { id: 'formulaire', label: 'Formulaire d\'inscription rempli', en: 'Completed registration form' },
];

const isMobile = () => typeof window !== 'undefined' && window.innerWidth < 768;

/* ======================== STYLES ======================== */
const styles = {
    page: { minHeight: '100vh', background: GRAY_LIGHT, paddingBottom: 60 },
    hero: {
        background: `linear-gradient(135deg, ${NAVY} 0%, ${TEAL} 100%)`,
        padding: '48px 24px 36px', textAlign: 'center', color: WHITE,
    },
    heroTitle: { fontSize: 28, fontWeight: 800, margin: 0, letterSpacing: -0.5 },
    heroSub: { fontSize: 15, opacity: 0.85, marginTop: 8 },
    container: { maxWidth: 960, margin: '0 auto', padding: '0 20px' },
    card: {
        background: WHITE, borderRadius: 16, padding: 24,
        boxShadow: '0 2px 12px rgba(0,0,0,0.07)', marginBottom: 20,
    },
    cardTitle: { fontSize: 20, fontWeight: 700, color: NAVY, margin: '0 0 16px' },
    cardDesc: { fontSize: 14, color: GRAY, lineHeight: 1.6, margin: '0 0 16px' },
    btn: {
        background: TEAL, color: WHITE, border: 'none', borderRadius: 10,
        padding: '12px 28px', fontSize: 15, fontWeight: 600, cursor: 'pointer',
        transition: 'opacity .2s',
    },
    btnOutline: {
        background: 'transparent', color: NAVY, border: `2px solid ${NAVY}`,
        borderRadius: 10, padding: '10px 24px', fontSize: 15, fontWeight: 600,
        cursor: 'pointer',
    },
    btnDisabled: { opacity: 0.5, cursor: 'not-allowed' },
    btnNav: { display: 'flex', justifyContent: 'space-between', marginTop: 24, gap: 12 },
    chip: (selected) => ({
        display: 'inline-block', padding: '8px 16px', borderRadius: 20, fontSize: 13,
        fontWeight: 600, cursor: 'pointer', margin: '4px 6px 4px 0', transition: 'all .2s',
        border: `2px solid ${selected ? TEAL : '#d1d5db'}`,
        background: selected ? TEAL_LIGHT : WHITE,
        color: selected ? TEAL : NAVY,
    }),
    likert: (active) => ({
        width: 44, height: 44, borderRadius: '50%', border: `2px solid ${active ? TEAL : '#d1d5db'}`,
        background: active ? TEAL : WHITE, color: active ? WHITE : NAVY,
        display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
        fontSize: 15, fontWeight: 700, cursor: 'pointer', margin: '0 6px', transition: 'all .15s',
    }),
    progressBar: (pct) => ({
        height: 8, borderRadius: 4, background: NAVY_LIGHT, overflow: 'hidden', marginBottom: 16,
        position: 'relative',
    }),
    progressFill: (pct) => ({
        position: 'absolute', top: 0, left: 0, height: '100%', width: `${pct}%`,
        background: TEAL, borderRadius: 4, transition: 'width .3s',
    }),
    barChart: { display: 'flex', alignItems: 'flex-end', gap: 8, height: 160, marginBottom: 16 },
    barItem: (pct, color) => ({
        flex: 1, background: color || TEAL, borderRadius: '6px 6px 0 0',
        height: `${Math.max(pct, 5)}%`, transition: 'height .5s', minWidth: 30,
        display: 'flex', flexDirection: 'column', justifyContent: 'flex-end',
        alignItems: 'center', paddingBottom: 4,
    }),
    textarea: {
        width: '100%', minHeight: 120, borderRadius: 10, border: `1px solid #d1d5db`,
        padding: 14, fontSize: 14, fontFamily: 'inherit', resize: 'vertical',
        outline: 'none', boxSizing: 'border-box',
    },
    select: {
        width: '100%', padding: '10px 14px', borderRadius: 10, border: `1px solid #d1d5db`,
        fontSize: 14, fontFamily: 'inherit', background: WHITE, outline: 'none',
        boxSizing: 'border-box',
    },
    label: { fontSize: 14, fontWeight: 600, color: NAVY, marginBottom: 6, display: 'block' },
    sectionTitle: { fontSize: 16, fontWeight: 700, color: NAVY, margin: '20px 0 10px' },
    ecoleCard: (selected) => ({
        background: WHITE, borderRadius: 14, padding: 18,
        border: `2px solid ${selected ? TEAL : '#e5e7eb'}`,
        boxShadow: selected ? `0 0 0 3px ${TEAL}33` : '0 1px 4px rgba(0,0,0,0.05)',
        cursor: 'pointer', transition: 'all .2s',
    }),
    badge: (color) => ({
        display: 'inline-block', padding: '3px 10px', borderRadius: 12,
        fontSize: 11, fontWeight: 700, background: color || TEAL_LIGHT,
        color: color === TEAL ? WHITE : NAVY, marginRight: 6, marginBottom: 4,
    }),
    loadingDots: { display: 'inline-flex', gap: 6, alignItems: 'center' },
    successBox: {
        background: `linear-gradient(135deg, ${TEAL} 0%, ${NAVY} 100%)`,
        borderRadius: 20, padding: 40, textAlign: 'center', color: WHITE,
    },
};


/* ======================== LOADING COMPONENT ======================== */
function LoadingSpinner({ text }) {
    const [dots, setDots] = useState('');
    useEffect(() => {
        const iv = setInterval(() => setDots(d => d.length >= 3 ? '' : d + '.'), 400);
        return () => clearInterval(iv);
    }, []);
    return (
        <div style={{ textAlign: 'center', padding: 40 }}>
            <div style={{
                width: 48, height: 48, border: `4px solid ${TEAL_LIGHT}`,
                borderTopColor: TEAL, borderRadius: '50%',
                animation: 'spin 1s linear infinite',
                margin: '0 auto 16px',
            }} />
            <style>{`@keyframes spin { to { transform: rotate(360deg) } }`}</style>
            <p style={{ color: NAVY, fontWeight: 600, fontSize: 15 }}>{text || tr('Chargement', 'Loading')}{dots}</p>
        </div>
    );
}


/* ======================== STEPPER ======================== */
function PhaseNavigation({ phase, onPhaseClick }) {
    const mobile = isMobile();
    return (
        <div style={{ ...styles.container, marginTop: -24, marginBottom: 24, position: 'relative', zIndex: 2 }}>
            <div style={{
                background: WHITE, borderRadius: 16, padding: mobile ? '16px 12px' : '20px 28px',
                boxShadow: '0 4px 20px rgba(0,0,0,0.08)',
                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                gap: mobile ? 4 : 8,
            }}>
                {PHASE_LABELS.map((p, i) => {
                    const done = phase > p.num;
                    const active = phase === p.num;
                    return (
                        <div key={p.num} style={{ display: 'flex', alignItems: 'center', flex: 1 }}>
                            <div
                                onClick={() => done && onPhaseClick(p.num)}
                                style={{
                                    display: 'flex', flexDirection: 'column', alignItems: 'center',
                                    cursor: done ? 'pointer' : 'default', flex: 1,
                                }}
                            >
                                <div style={{
                                    width: mobile ? 32 : 40, height: mobile ? 32 : 40,
                                    borderRadius: '50%', display: 'flex', alignItems: 'center',
                                    justifyContent: 'center', fontWeight: 700,
                                    fontSize: mobile ? 13 : 15,
                                    background: active ? TEAL : done ? NAVY : GRAY_LIGHT,
                                    color: active || done ? WHITE : GRAY,
                                    transition: 'all .3s',
                                }}>
                                    {done ? '\u2713' : p.num}
                                </div>
                                <span style={{
                                    fontSize: mobile ? 9 : 12, fontWeight: 600, marginTop: 6,
                                    color: active ? TEAL : done ? NAVY : GRAY,
                                    textAlign: 'center', lineHeight: 1.2,
                                }}>
                                    {tr(p.fr, p.en)}
                                </span>
                            </div>
                            {i < PHASE_LABELS.length - 1 && (
                                <div style={{
                                    flex: mobile ? 0.3 : 1, height: 3, borderRadius: 2,
                                    background: phase > p.num ? TEAL : '#e5e7eb',
                                    margin: `0 ${mobile ? 2 : 8}px`, marginBottom: 20,
                                    transition: 'background .3s',
                                }} />
                            )}
                        </div>
                    );
                })}
            </div>
        </div>
    );
}


/* ======================== PHASE 1 ======================== */
function Phase1Content({
    subStep, setSubStep, profile, setProfile,
    riasecQuestions, setRiasecQuestions,
    riasecAnswers, setRiasecAnswers,
    selfAssessment, setSelfAssessment,
    synthesis, setSynthesis,
    loading, setLoading, onNext,
}) {
    const [riasecPage, setRiasecPage] = useState(0);
    const QUESTIONS_PER_PAGE = 5;

    // Sub-step 1A: RIASEC
    useEffect(() => {
        if (subStep === 0 && riasecQuestions.length === 0) {
            setLoading(true);
            api.get('/api/orientation/riasec-questions')
                .then(r => setRiasecQuestions(r.data.questions || r.data || []))
                .catch(() => setRiasecQuestions([]))
                .finally(() => setLoading(false));
        }
    }, [subStep]);

    const totalPages = Math.ceil(riasecQuestions.length / QUESTIONS_PER_PAGE);
    const pageQuestions = riasecQuestions.slice(
        riasecPage * QUESTIONS_PER_PAGE,
        (riasecPage + 1) * QUESTIONS_PER_PAGE
    );

    const answeredCount = Object.keys(riasecAnswers).length;
    const allRiasecDone = answeredCount === riasecQuestions.length && riasecQuestions.length > 0;

    const handleRiasecAnswer = (qId, value) => {
        setRiasecAnswers(prev => ({ ...prev, [qId]: value }));
    };

    const submitRiasec = async () => {
        setLoading(true);
        try {
            const res = await api.post('/api/orientation/phase1/riasec', {
                profile_id: profile?.id,
                answers: riasecAnswers,
            });
            setProfile(prev => ({ ...prev, ...res.data.profile }));
            setSubStep(1);
        } catch (e) {
            alert(tr('Erreur lors de la soumission du test RIASEC', 'Error while submitting the RIASEC test'));
        }
        setLoading(false);
    };

    // Sub-step 1B: Self-assessment
    const toggleSelfItem = (category, item) => {
        setSelfAssessment(prev => {
            const arr = prev[category] || [];
            return {
                ...prev,
                [category]: arr.includes(item) ? arr.filter(x => x !== item) : [...arr, item],
            };
        });
    };

    const submitSelfAssessment = async () => {
        setLoading(true);
        try {
            const res = await api.post('/api/orientation/phase1/self-assessment', {
                profile_id: profile?.id,
                matieres_fortes: selfAssessment.matieres || [],
                passions: selfAssessment.passions || [],
                valeurs_travail: selfAssessment.valeurs || [],
                preferences_env: selfAssessment.environnements || [],
            });
            setProfile(prev => ({ ...prev, ...res.data.profile }));
            setSubStep(2);
        } catch (e) {
            alert(tr('Erreur lors de la soumission de l\'auto-evaluation', 'Error while submitting the self-assessment'));
        }
        setLoading(false);
    };

    // Sub-step 1C: Synthesis
    const generateSynthesis = async () => {
        setLoading(true);
        try {
            const res = await api.post('/api/orientation/phase1/synthesize', {
                profile_id: profile?.id,
            });
            setSynthesis(res.data);
            setProfile(prev => ({ ...prev, ...(res.data.profile || {}), current_phase: 2 }));
        } catch (e) {
            alert(tr('Erreur lors de la generation de la synthese', 'Error while generating the summary'));
        }
        setLoading(false);
    };

    const RIASEC_COLORS = {
        R: '#e74c3c', I: '#3498db', A: '#9b59b6',
        S: '#2ecc71', E: '#f39c12', C: '#1abc9c',
    };
    const RIASEC_NAMES = {
        R: tr('Realiste', 'Realistic'), I: tr('Investigateur', 'Investigative'), A: tr('Artiste', 'Artistic'),
        S: tr('Social', 'Social'), E: tr('Entreprenant', 'Enterprising'), C: tr('Conventionnel', 'Conventional'),
    };

    if (loading && subStep === 0 && riasecQuestions.length === 0) {
        return <LoadingSpinner text={tr("Chargement du test RIASEC", 'Loading the RIASEC test')} />;
    }

    /* ---------- SUB-STEP 1A: RIASEC ---------- */
    if (subStep === 0) {
        return (
            <div>
                <div style={styles.card}>
                    <h3 style={styles.cardTitle}>{tr('Test RIASEC - Decouvrez votre profil', 'RIASEC Test - Discover your profile')}</h3>
                    <p style={styles.cardDesc}>
                        {tr("Evaluez chaque affirmation de 1 (pas du tout d'accord) a 5 (tout a fait d'accord). Ce test identifie vos preferences professionnelles selon 6 dimensions.", 'Rate each statement from 1 (strongly disagree) to 5 (strongly agree). This test identifies your career preferences across 6 dimensions.')}
                    </p>

                    {/* Progress */}
                    <div style={{ marginBottom: 8, fontSize: 13, color: GRAY, fontWeight: 600 }}>
                        {answeredCount} / {riasecQuestions.length} {tr('questions', 'questions')}
                    </div>
                    <div style={styles.progressBar(0)}>
                        <div style={styles.progressFill(riasecQuestions.length > 0 ? (answeredCount / riasecQuestions.length) * 100 : 0)} />
                    </div>

                    {/* Questions */}
                    {pageQuestions.map((q, idx) => (
                        <div key={q.id || idx} style={{
                            padding: '16px 0', borderBottom: idx < pageQuestions.length - 1 ? '1px solid #f0f0f0' : 'none',
                        }}>
                            <p style={{ fontSize: 14, fontWeight: 600, color: NAVY, marginBottom: 10 }}>
                                {riasecPage * QUESTIONS_PER_PAGE + idx + 1}. {q.text || q.question}
                            </p>
                            <div style={{ display: 'flex', justifyContent: 'center', gap: 4 }}>
                                {[1, 2, 3, 4, 5].map(val => (
                                    <div
                                        key={val}
                                        onClick={() => handleRiasecAnswer(q.id || idx, val)}
                                        style={styles.likert(riasecAnswers[q.id || idx] === val)}
                                    >
                                        {val}
                                    </div>
                                ))}
                            </div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: GRAY, marginTop: 6, padding: '0 8px' }}>
                                <span>{tr('Pas du tout', 'Not at all')}</span><span>{tr('Tout a fait', 'Completely')}</span>
                            </div>
                        </div>
                    ))}

                    {/* Page navigation */}
                    <div style={{ ...styles.btnNav, marginTop: 20 }}>
                        <button
                            style={{ ...styles.btnOutline, ...(riasecPage === 0 ? styles.btnDisabled : {}) }}
                            disabled={riasecPage === 0}
                            onClick={() => setRiasecPage(p => p - 1)}
                        >
                            {tr('Precedent', 'Previous')}
                        </button>
                        <span style={{ fontSize: 13, color: GRAY, alignSelf: 'center' }}>
                            {tr('Page', 'Page')} {riasecPage + 1} / {totalPages || 1}
                        </span>
                        {riasecPage < totalPages - 1 ? (
                            <button
                                style={styles.btn}
                                onClick={() => setRiasecPage(p => p + 1)}
                            >
                                {tr('Suivant', 'Next')}
                            </button>
                        ) : (
                            <button
                                style={{ ...styles.btn, ...(allRiasecDone ? {} : styles.btnDisabled) }}
                                disabled={!allRiasecDone || loading}
                                onClick={submitRiasec}
                            >
                                {loading ? tr('Envoi...', 'Sending...') : tr('Valider le test', 'Submit the test')}
                            </button>
                        )}
                    </div>
                </div>
            </div>
        );
    }

    /* ---------- SUB-STEP 1B: AUTO-EVALUATION ---------- */
    if (subStep === 1) {
        const sections = [
            { key: 'matieres', title: 'Matieres fortes', en_title: 'Strong subjects', desc: 'Selectionnez vos matieres preferees ou dans lesquelles vous excellez.', en_desc: 'Select your favourite subjects or the ones you excel in.', items: MATIERES },
            { key: 'passions', title: 'Passions & Centres d\'interet', en_title: 'Passions & Interests', desc: 'Quels domaines vous passionnent au quotidien ?', en_desc: 'Which fields are you passionate about day to day?', items: PASSIONS },
            { key: 'valeurs', title: 'Valeurs de travail', en_title: 'Work values', desc: 'Qu\'est-ce qui est important pour vous dans un metier ?', en_desc: 'What matters to you in a career?', items: VALEURS },
            { key: 'environnements', title: 'Preferences environnementales', en_title: 'Work environment preferences', desc: 'Dans quel cadre aimeriez-vous travailler ?', en_desc: 'In what setting would you like to work?', items: ENVIRONNEMENTS },
        ];

        const hasSelections = sections.every(s => (selfAssessment[s.key] || []).length > 0);

        return (
            <div>
                <div style={styles.card}>
                    <h3 style={styles.cardTitle}>{tr('Auto-evaluation', 'Self-assessment')}</h3>
                    <p style={styles.cardDesc}>
                        {tr("Selectionnez les elements qui vous correspondent dans chaque categorie. Soyez honnete, il n'y a pas de mauvaise reponse.", 'Select the items that describe you in each category. Be honest, there is no wrong answer.')}
                    </p>

                    {sections.map(sec => (
                        <div key={sec.key} style={{ marginBottom: 24 }}>
                            <h4 style={styles.sectionTitle}>{tr(sec.title, sec.en_title)}</h4>
                            <p style={{ fontSize: 13, color: GRAY, marginBottom: 10 }}>{tr(sec.desc, sec.en_desc)}</p>
                            <div style={{ display: 'flex', flexWrap: 'wrap' }}>
                                {sec.items.map(item => (
                                    <span
                                        key={item}
                                        style={styles.chip((selfAssessment[sec.key] || []).includes(item))}
                                        onClick={() => toggleSelfItem(sec.key, item)}
                                    >
                                        {itemLabel(item)}
                                    </span>
                                ))}
                            </div>
                        </div>
                    ))}

                    <div style={styles.btnNav}>
                        <button style={styles.btnOutline} onClick={() => setSubStep(0)}>
                            {tr('Precedent', 'Previous')}
                        </button>
                        <button
                            style={{ ...styles.btn, ...(!hasSelections ? styles.btnDisabled : {}) }}
                            disabled={!hasSelections || loading}
                            onClick={submitSelfAssessment}
                        >
                            {loading ? tr('Envoi...', 'Sending...') : tr('Valider l\'auto-evaluation', 'Submit the self-assessment')}
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    /* ---------- SUB-STEP 1C: SYNTHESE IA ---------- */
    if (subStep === 2) {
        return (
            <div>
                <div style={styles.card}>
                    <h3 style={styles.cardTitle}>{tr('Synthese de votre profil', 'Your profile summary')}</h3>
                    <p style={styles.cardDesc}>
                        {tr("L'intelligence artificielle analyse vos reponses pour dresser votre profil d'orientation complet.", 'Artificial intelligence analyses your answers to build your complete orientation profile.')}
                    </p>

                    {!synthesis && !loading && (
                        <div style={{ textAlign: 'center', padding: 20 }}>
                            <button style={{ ...styles.btn, padding: '16px 40px', fontSize: 16 }} onClick={generateSynthesis}>
                                {tr('Generer ma synthese de profil', 'Generate my profile summary')}
                            </button>
                        </div>
                    )}

                    {loading && <LoadingSpinner text={tr("Analyse IA en cours", 'AI analysis in progress')} />}

                    {synthesis && (
                        <div>
                            {/* RIASEC Bar Chart */}
                            {synthesis.riasec_scores && (
                                <div style={{ marginBottom: 24 }}>
                                    <h4 style={styles.sectionTitle}>{tr('Scores RIASEC', 'RIASEC Scores')}</h4>
                                    <div style={styles.barChart}>
                                        {Object.entries(synthesis.riasec_scores).map(([key, val]) => {
                                            const maxScore = Math.max(...Object.values(synthesis.riasec_scores), 1);
                                            const pct = (val / maxScore) * 100;
                                            return (
                                                <div key={key} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', height: '100%', justifyContent: 'flex-end' }}>
                                                    <span style={{ fontSize: 12, fontWeight: 700, color: NAVY, marginBottom: 4 }}>{val}</span>
                                                    <div style={{
                                                        width: '100%', borderRadius: '6px 6px 0 0',
                                                        height: `${Math.max(pct, 8)}%`,
                                                        background: RIASEC_COLORS[key] || TEAL,
                                                        transition: 'height .5s',
                                                    }} />
                                                    <span style={{ fontSize: 11, fontWeight: 700, color: RIASEC_COLORS[key] || NAVY, marginTop: 6 }}>
                                                        {key}
                                                    </span>
                                                    <span style={{ fontSize: 9, color: GRAY, textAlign: 'center' }}>
                                                        {RIASEC_NAMES[key] || key}
                                                    </span>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            )}

                            {/* Profile Type */}
                            {synthesis.profile_type && (
                                <div style={{
                                    background: `linear-gradient(135deg, ${NAVY} 0%, ${TEAL} 100%)`,
                                    borderRadius: 14, padding: 20, marginBottom: 20, color: WHITE,
                                }}>
                                    <div style={{ fontSize: 13, opacity: 0.8, marginBottom: 4 }}>{tr('Votre profil dominant', 'Your dominant profile')}</div>
                                    <div style={{ fontSize: 20, fontWeight: 800 }}>{synthesis.profile_type}</div>
                                    {synthesis.profile_description && (
                                        <p style={{ fontSize: 13, lineHeight: 1.6, marginTop: 10, opacity: 0.9 }}>
                                            {synthesis.profile_description}
                                        </p>
                                    )}
                                </div>
                            )}

                            {/* AI Summary */}
                            {synthesis.summary && (
                                <div style={{ marginBottom: 20 }}>
                                    <h4 style={styles.sectionTitle}>{tr('Analyse detaillee', 'Detailed analysis')}</h4>
                                    <div style={{
                                        background: NAVY_LIGHT, borderRadius: 12, padding: 18,
                                        fontSize: 14, lineHeight: 1.7, color: NAVY,
                                        whiteSpace: 'pre-wrap',
                                    }}>
                                        {synthesis.summary}
                                    </div>
                                </div>
                            )}

                            {/* Target Domains */}
                            {synthesis.target_domains && synthesis.target_domains.length > 0 && (
                                <div style={{ marginBottom: 20 }}>
                                    <h4 style={styles.sectionTitle}>{tr('Domaines cibles recommandes', 'Recommended target fields')}</h4>
                                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                                        {synthesis.target_domains.map((d, i) => (
                                            <div key={i} style={{
                                                background: TEAL_LIGHT, borderRadius: 12, padding: '12px 18px',
                                                border: `1px solid ${TEAL}`, flex: isMobile() ? '1 1 100%' : '0 1 auto',
                                            }}>
                                                <div style={{ fontWeight: 700, color: NAVY, fontSize: 14 }}>
                                                    {typeof d === 'string' ? d : d.name || d.label}
                                                </div>
                                                {d.description && (
                                                    <div style={{ fontSize: 12, color: GRAY, marginTop: 4 }}>{d.description}</div>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            <div style={styles.btnNav}>
                                <button style={styles.btnOutline} onClick={() => setSubStep(1)}>
                                    {tr('Precedent', 'Previous')}
                                </button>
                                <button style={styles.btn} onClick={onNext}>
                                    {tr('Phase suivante : Exploration', 'Next phase: Exploration')}
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        );
    }

    return null;
}


/* ======================== PHASE 2 ======================== */
function Phase2Content({
    profile, setProfile, ecoles, setEcoles,
    selectedEcoles, setSelectedEcoles,
    comparisonCriteria, setComparisonCriteria,
    loading, setLoading, onNext, onPrev,
}) {
    const CRITERIA_LIST = [
        { key: 'accreditation', label: tr('Accreditation / Reconnaissance', 'Accreditation / Recognition') },
        { key: 'cout', label: tr('Cout des etudes', 'Cost of studies') },
        { key: 'insertion', label: tr('Taux d\'insertion professionnelle', 'Graduate employment rate') },
        { key: 'infrastructures', label: tr('Infrastructures et equipements', 'Infrastructure and equipment') },
        { key: 'stages', label: tr('Opportunites de stages', 'Internship opportunities') },
    ];

    useEffect(() => {
        if (ecoles.length === 0) {
            setLoading(true);
            api.get(`/api/orientation/phase2/ecoles`, { params: { profile_id: profile?.id } })
                .then(r => setEcoles(r.data.ecoles || r.data || []))
                .catch(() => setEcoles([]))
                .finally(() => setLoading(false));
        }
    }, []);

    const toggleEcole = (ecole) => {
        setSelectedEcoles(prev => {
            const exists = prev.find(e => e.id === ecole.id);
            if (exists) return prev.filter(e => e.id !== ecole.id);
            if (prev.length >= 4) return prev;
            return [...prev, ecole];
        });
    };

    const toggleCriterion = (key) => {
        setComparisonCriteria(prev =>
            prev.includes(key) ? prev.filter(k => k !== key) : [...prev, key]
        );
    };

    const submitComparison = async () => {
        setLoading(true);
        try {
            const res = await api.post('/api/orientation/phase2/compare', {
                profile_id: profile?.id,
                ecole_ids: selectedEcoles.map(e => e.id),
                criteria: comparisonCriteria,
            });
            setProfile(prev => ({ ...prev, ...(res.data.profile || {}), current_phase: 3 }));
            onNext();
        } catch (e) {
            alert(tr('Erreur lors de la sauvegarde', 'Error while saving'));
        }
        setLoading(false);
    };

    if (loading && ecoles.length === 0) {
        return <LoadingSpinner text={tr("Chargement des etablissements", 'Loading institutions')} />;
    }

    return (
        <div>
            {/* Ecoles Grid */}
            <div style={styles.card}>
                <h3 style={styles.cardTitle}>{tr('Etablissements recommandes', 'Recommended institutions')}</h3>
                <p style={styles.cardDesc}>
                    {tr("Selectionnez jusqu'a 4 etablissements pour les comparer. Les recommandations sont basees sur votre profil.", 'Select up to 4 institutions to compare. Recommendations are based on your profile.')}
                </p>

                <div style={{
                    display: 'grid',
                    gridTemplateColumns: isMobile() ? '1fr' : 'repeat(2, 1fr)',
                    gap: 14,
                }}>
                    {ecoles.map(ecole => {
                        const sel = selectedEcoles.find(e => e.id === ecole.id);
                        return (
                            <div
                                key={ecole.id}
                                style={styles.ecoleCard(!!sel)}
                                onClick={() => toggleEcole(ecole)}
                            >
                                <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 10 }}>
                                    {ecole.logo && (
                                        <img src={ecole.logo} alt="" style={{ width: 44, height: 44, borderRadius: 10, objectFit: 'cover' }} />
                                    )}
                                    <div style={{ flex: 1 }}>
                                        <div style={{ fontWeight: 700, fontSize: 15, color: NAVY }}>{ecole.nom || ecole.name}</div>
                                        {ecole.ville && (
                                            <div style={{ fontSize: 12, color: GRAY }}>{ecole.ville}</div>
                                        )}
                                    </div>
                                    <div style={{
                                        width: 24, height: 24, borderRadius: 6,
                                        border: `2px solid ${sel ? TEAL : '#d1d5db'}`,
                                        background: sel ? TEAL : WHITE,
                                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                                        color: WHITE, fontSize: 14, fontWeight: 700,
                                    }}>
                                        {sel ? '\u2713' : ''}
                                    </div>
                                </div>
                                {ecole.filieres && ecole.filieres.length > 0 && (
                                    <div style={{ display: 'flex', flexWrap: 'wrap' }}>
                                        {ecole.filieres.slice(0, 5).map((f, i) => (
                                            <span key={i} style={styles.badge()}>
                                                {typeof f === 'string' ? f : f.nom || f.name}
                                            </span>
                                        ))}
                                        {ecole.filieres.length > 5 && (
                                            <span style={styles.badge()}>+{ecole.filieres.length - 5}</span>
                                        )}
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>

                {ecoles.length === 0 && !loading && (
                    <div style={{ textAlign: 'center', padding: 30, color: GRAY }}>
                        {tr('Aucun etablissement disponible pour le moment.', 'No institution available at the moment.')}
                    </div>
                )}
            </div>

            {/* Comparison Table */}
            {selectedEcoles.length >= 2 && (
                <div style={styles.card}>
                    <h3 style={styles.cardTitle}>{tr('Comparaison', 'Comparison')} ({selectedEcoles.length} {tr('etablissements', 'institutions')})</h3>
                    <div style={{ overflowX: 'auto' }}>
                        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                            <thead>
                                <tr style={{ background: NAVY_LIGHT }}>
                                    <th style={{ padding: '10px 14px', textAlign: 'left', color: NAVY, fontWeight: 700, borderRadius: '8px 0 0 0' }}>{tr('Critere', 'Criterion')}</th>
                                    {selectedEcoles.map((e, i) => (
                                        <th key={e.id} style={{
                                            padding: '10px 14px', textAlign: 'center', color: NAVY, fontWeight: 700,
                                            borderRadius: i === selectedEcoles.length - 1 ? '0 8px 0 0' : 0,
                                        }}>
                                            {e.nom || e.name}
                                        </th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {[
                                    { key: 'type', label: tr('Type', 'Type') },
                                    { key: 'ville', label: tr('Ville', 'City') },
                                    { key: 'accreditation', label: 'Accreditation' },
                                    { key: 'cout_annuel', label: tr('Cout annuel', 'Annual cost') },
                                    { key: 'taux_insertion', label: tr('Taux insertion', 'Employment rate') },
                                    { key: 'nb_filieres', label: tr('Nb filieres', 'No. of programmes') },
                                ].map((row, ri) => (
                                    <tr key={row.key} style={{ background: ri % 2 === 0 ? WHITE : GRAY_LIGHT }}>
                                        <td style={{ padding: '10px 14px', fontWeight: 600, color: NAVY }}>{row.label}</td>
                                        {selectedEcoles.map(e => (
                                            <td key={e.id} style={{ padding: '10px 14px', textAlign: 'center', color: GRAY }}>
                                                {row.key === 'nb_filieres'
                                                    ? (e.filieres?.length || '-')
                                                    : (e[row.key] || '-')}
                                            </td>
                                        ))}
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {/* Criteria Selection */}
            <div style={styles.card}>
                <h3 style={styles.cardTitle}>{tr('Criteres de selection importants pour vous', 'Selection criteria that matter to you')}</h3>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                    {CRITERIA_LIST.map(c => (
                        <span
                            key={c.key}
                            style={styles.chip(comparisonCriteria.includes(c.key))}
                            onClick={() => toggleCriterion(c.key)}
                        >
                            {c.label}
                        </span>
                    ))}
                </div>
            </div>

            <div style={styles.btnNav}>
                <button style={styles.btnOutline} onClick={onPrev}>{tr('Precedent', 'Previous')}</button>
                <button
                    style={{ ...styles.btn, ...(selectedEcoles.length === 0 ? styles.btnDisabled : {}) }}
                    disabled={selectedEcoles.length === 0 || loading}
                    onClick={submitComparison}
                >
                    {loading ? tr('Envoi...', 'Sending...') : tr('Valider et continuer', 'Submit and continue')}
                </button>
            </div>
        </div>
    );
}


/* ======================== PHASE 3 ======================== */
function Phase3Content({
    profile, setProfile, selectedEcoles,
    marketAnalysis, setMarketAnalysis,
    chosenEcole, setChosenEcole,
    chosenSpecialite, setChosenSpecialite,
    chosenSpecialiteSecours, setChosenSpecialiteSecours,
    loading, setLoading, onNext, onPrev,
}) {
    const [analysisLoading, setAnalysisLoading] = useState(false);

    const fetchAnalysis = async () => {
        setAnalysisLoading(true);
        try {
            const res = await api.get('/api/orientation/phase3/analysis', {
                params: { profile_id: profile?.id },
            });
            setMarketAnalysis(res.data);
        } catch (e) {
            alert(tr('Erreur lors de l\'analyse du marche', 'Error while analysing the job market'));
        }
        setAnalysisLoading(false);
    };

    const allFilieres = selectedEcoles.reduce((acc, ecole) => {
        (ecole.filieres || []).forEach(f => {
            const name = typeof f === 'string' ? f : f.nom || f.name;
            const id = typeof f === 'string' ? f : f.id || f.nom || f.name;
            if (!acc.find(x => x.id === id)) {
                acc.push({ id, name, ecole_id: ecole.id, ecole_name: ecole.nom || ecole.name, specialites: f.specialites || [] });
            }
        });
        return acc;
    }, []);

    const currentFiliereSpecialites = (() => {
        if (!chosenEcole) return [];
        const ecole = selectedEcoles.find(e => String(e.id) === String(chosenEcole));
        if (!ecole || !ecole.filieres) return [];
        const specialites = [];
        ecole.filieres.forEach(f => {
            if (f.specialites) {
                f.specialites.forEach(s => {
                    const name = typeof s === 'string' ? s : s.nom || s.name;
                    const id = typeof s === 'string' ? s : s.id || name;
                    if (!specialites.find(x => x.id === id)) {
                        specialites.push({ id, name });
                    }
                });
            }
        });
        return specialites;
    })();

    const submitChoice = async () => {
        setLoading(true);
        try {
            const res = await api.post('/api/orientation/phase3/choose', {
                profile_id: profile?.id,
                ecole_id: chosenEcole,
                specialite_principale: chosenSpecialite,
                specialite_secours: chosenSpecialiteSecours,
            });
            setProfile(prev => ({ ...prev, ...(res.data.profile || {}), current_phase: 4 }));
            onNext();
        } catch (e) {
            alert(tr('Erreur lors de la sauvegarde du choix', 'Error while saving your choice'));
        }
        setLoading(false);
    };

    const canSubmit = chosenEcole && chosenSpecialite;

    return (
        <div>
            {/* Market Analysis */}
            <div style={styles.card}>
                <h3 style={styles.cardTitle}>{tr("Analyse du marche de l'emploi", 'Job market analysis')}</h3>
                <p style={styles.cardDesc}>
                    {tr("Obtenez une analyse IA du marche de l'emploi en lien avec votre profil et les specialites disponibles.", 'Get an AI analysis of the job market related to your profile and the available specialities.')}
                </p>

                {!marketAnalysis && !analysisLoading && (
                    <div style={{ textAlign: 'center', padding: 16 }}>
                        <button style={{ ...styles.btn, padding: '14px 36px' }} onClick={fetchAnalysis}>
                            {tr("Obtenir l'analyse du marche", 'Get the market analysis')}
                        </button>
                    </div>
                )}

                {analysisLoading && <LoadingSpinner text={tr("Analyse du marche en cours", 'Market analysis in progress')} />}

                {marketAnalysis && (
                    <div style={{
                        background: NAVY_LIGHT, borderRadius: 12, padding: 18,
                        fontSize: 14, lineHeight: 1.7, color: NAVY, whiteSpace: 'pre-wrap',
                    }}>
                        {marketAnalysis.analysis || marketAnalysis.text || JSON.stringify(marketAnalysis, null, 2)}
                    </div>
                )}
            </div>

            {/* Filieres of selected ecoles */}
            {selectedEcoles.length > 0 && (
                <div style={styles.card}>
                    <h3 style={styles.cardTitle}>{tr('Filieres disponibles dans vos ecoles', 'Programmes available at your schools')}</h3>
                    <div style={{
                        display: 'grid',
                        gridTemplateColumns: isMobile() ? '1fr' : 'repeat(2, 1fr)',
                        gap: 12,
                    }}>
                        {selectedEcoles.map(ecole => (
                            <div key={ecole.id} style={{
                                background: GRAY_LIGHT, borderRadius: 12, padding: 16,
                            }}>
                                <div style={{ fontWeight: 700, color: NAVY, fontSize: 14, marginBottom: 8 }}>
                                    {ecole.nom || ecole.name}
                                </div>
                                <div style={{ display: 'flex', flexWrap: 'wrap' }}>
                                    {(ecole.filieres || []).map((f, i) => (
                                        <span key={i} style={styles.badge()}>
                                            {typeof f === 'string' ? f : f.nom || f.name}
                                        </span>
                                    ))}
                                    {(!ecole.filieres || ecole.filieres.length === 0) && (
                                        <span style={{ fontSize: 12, color: GRAY }}>{tr('Aucune filiere listee', 'No programme listed')}</span>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Selection */}
            <div style={styles.card}>
                <h3 style={styles.cardTitle}>{tr('Votre choix', 'Your choice')}</h3>

                <div style={{ marginBottom: 20 }}>
                    <label style={styles.label}>{tr('Ecole cible', 'Target school')}</label>
                    <select
                        style={styles.select}
                        value={chosenEcole || ''}
                        onChange={e => {
                            setChosenEcole(e.target.value);
                            setChosenSpecialite('');
                            setChosenSpecialiteSecours('');
                        }}
                    >
                        <option value="">{tr('-- Choisissez un etablissement --', '-- Choose an institution --')}</option>
                        {selectedEcoles.map(e => (
                            <option key={e.id} value={e.id}>{e.nom || e.name}</option>
                        ))}
                    </select>
                </div>

                <div style={{ marginBottom: 20 }}>
                    <label style={styles.label}>{tr('Specialite principale', 'Main speciality')}</label>
                    <select
                        style={styles.select}
                        value={chosenSpecialite || ''}
                        onChange={e => setChosenSpecialite(e.target.value)}
                        disabled={!chosenEcole}
                    >
                        <option value="">{tr('-- Choisissez une specialite --', '-- Choose a speciality --')}</option>
                        {currentFiliereSpecialites.length > 0 ? (
                            currentFiliereSpecialites.map(s => (
                                <option key={s.id} value={s.id}>{s.name}</option>
                            ))
                        ) : (
                            allFilieres.filter(f => !chosenEcole || String(f.ecole_id) === String(chosenEcole)).map(f => (
                                <option key={f.id} value={f.id}>{f.name}</option>
                            ))
                        )}
                    </select>
                </div>

                <div style={{ marginBottom: 20 }}>
                    <label style={styles.label}>{tr('Specialite de secours (optionnel)', 'Backup speciality (optional)')}</label>
                    <select
                        style={styles.select}
                        value={chosenSpecialiteSecours || ''}
                        onChange={e => setChosenSpecialiteSecours(e.target.value)}
                        disabled={!chosenEcole}
                    >
                        <option value="">{tr('-- Choisissez une specialite de secours --', '-- Choose a backup speciality --')}</option>
                        {currentFiliereSpecialites.length > 0 ? (
                            currentFiliereSpecialites.filter(s => s.id !== chosenSpecialite).map(s => (
                                <option key={s.id} value={s.id}>{s.name}</option>
                            ))
                        ) : (
                            allFilieres
                                .filter(f => (!chosenEcole || String(f.ecole_id) === String(chosenEcole)) && f.id !== chosenSpecialite)
                                .map(f => (
                                    <option key={f.id} value={f.id}>{f.name}</option>
                                ))
                        )}
                    </select>
                </div>
            </div>

            <div style={styles.btnNav}>
                <button style={styles.btnOutline} onClick={onPrev}>{tr('Precedent', 'Previous')}</button>
                <button
                    style={{ ...styles.btn, ...(!canSubmit ? styles.btnDisabled : {}) }}
                    disabled={!canSubmit || loading}
                    onClick={submitChoice}
                >
                    {loading ? tr('Envoi...', 'Sending...') : tr('Valider mon choix', 'Confirm my choice')}
                </button>
            </div>
        </div>
    );
}


/* ======================== PHASE 4 ======================== */
function Phase4Content({
    profile, setProfile,
    motivationLetter, setMotivationLetter,
    interviewQuestions, setInterviewQuestions,
    interviewAnswers, setInterviewAnswers,
    interviewFeedback, setInterviewFeedback,
    checkedDocs, setCheckedDocs,
    completed, setCompleted,
    subStep, setSubStep,
    loading, setLoading, onPrev,
}) {
    const [copySuccess, setCopySuccess] = useState(false);

    /* 4A: Motivation Letter */
    const generateLetter = async () => {
        setLoading(true);
        try {
            const res = await api.post('/api/orientation/phase4/motivation-letter', {
                profile_id: profile?.id,
            });
            setMotivationLetter(res.data.letter || res.data.content || res.data.text || '');
        } catch (e) {
            alert(tr('Erreur lors de la generation de la lettre', 'Error while generating the letter'));
        }
        setLoading(false);
    };

    const copyLetter = () => {
        navigator.clipboard.writeText(motivationLetter).then(() => {
            setCopySuccess(true);
            setTimeout(() => setCopySuccess(false), 2000);
        });
    };

    /* 4B: Interview Simulation */
    const getInterviewQuestions = async () => {
        setLoading(true);
        try {
            const res = await api.post('/api/orientation/phase4/interview-simulation', {
                profile_id: profile?.id,
            });
            setInterviewQuestions(res.data.questions || []);
            setInterviewAnswers({});
        } catch (e) {
            alert(tr('Erreur lors de la generation des questions', 'Error while generating the questions'));
        }
        setLoading(false);
    };

    const submitInterviewAnswers = async () => {
        setLoading(true);
        try {
            const res = await api.post('/api/orientation/phase4/interview-simulation', {
                profile_id: profile?.id,
                answers: interviewAnswers,
            });
            setInterviewFeedback(res.data.feedback || res.data.text || '');
        } catch (e) {
            alert(tr('Erreur lors de l\'evaluation des reponses', 'Error while evaluating the answers'));
        }
        setLoading(false);
    };

    const allQuestionsAnswered = interviewQuestions.length > 0 &&
        interviewQuestions.every((_, i) => interviewAnswers[i] && interviewAnswers[i].trim().length > 0);

    /* 4C: Complete */
    const toggleDoc = (docId) => {
        setCheckedDocs(prev =>
            prev.includes(docId) ? prev.filter(d => d !== docId) : [...prev, docId]
        );
    };

    const completeOrientation = async () => {
        setLoading(true);
        try {
            const res = await api.post('/api/orientation/phase4/complete', {
                profile_id: profile?.id,
                checked_documents: checkedDocs,
            });
            setCompleted(true);
            setProfile(prev => ({ ...prev, ...(res.data.profile || {}), completed: true }));
        } catch (e) {
            alert(tr('Erreur lors de la finalisation', 'Error while finalising'));
        }
        setLoading(false);
    };

    /* Completed screen */
    if (completed) {
        return (
            <div style={styles.successBox}>
                <div style={{ fontSize: 56, marginBottom: 16 }}>&#127891;</div>
                <h2 style={{ fontSize: 26, fontWeight: 800, margin: '0 0 12px' }}>
                    {tr('Felicitations !', 'Congratulations!')}
                </h2>
                <p style={{ fontSize: 16, opacity: 0.9, lineHeight: 1.6, maxWidth: 500, margin: '0 auto 24px' }}>
                    {tr("Votre parcours d'orientation est termine. Vous avez maintenant toutes les cles pour reussir votre entree dans l'enseignement superieur.", 'Your orientation journey is complete. You now have all the keys to succeed in your entry into higher education.')}
                </p>

                {profile && (
                    <div style={{
                        background: 'rgba(255,255,255,0.15)', borderRadius: 14, padding: 20,
                        textAlign: 'left', maxWidth: 500, margin: '0 auto',
                    }}>
                        <h4 style={{ fontSize: 16, fontWeight: 700, marginBottom: 12 }}>{tr('Recapitulatif', 'Summary')}</h4>
                        {profile.profile_type && (
                            <div style={{ marginBottom: 8, fontSize: 14 }}>
                                <strong>{tr('Profil :', 'Profile:')}</strong> {profile.profile_type}
                            </div>
                        )}
                        {profile.chosen_ecole_name && (
                            <div style={{ marginBottom: 8, fontSize: 14 }}>
                                <strong>{tr('Ecole :', 'School:')}</strong> {profile.chosen_ecole_name}
                            </div>
                        )}
                        {profile.specialite_principale && (
                            <div style={{ marginBottom: 8, fontSize: 14 }}>
                                <strong>{tr('Specialite :', 'Speciality:')}</strong> {profile.specialite_principale}
                            </div>
                        )}
                        {profile.specialite_secours && (
                            <div style={{ marginBottom: 8, fontSize: 14 }}>
                                <strong>{tr('Plan B :', 'Plan B:')}</strong> {profile.specialite_secours}
                            </div>
                        )}
                    </div>
                )}

                <button
                    style={{ ...styles.btn, background: WHITE, color: NAVY, marginTop: 24, padding: '14px 36px' }}
                    onClick={() => window.location.href = '/dashboard'}
                >
                    {tr('Retour au tableau de bord', 'Back to dashboard')}
                </button>
            </div>
        );
    }

    /* ---------- SUB-STEP 4A: LETTRE DE MOTIVATION ---------- */
    if (subStep === 0) {
        return (
            <div>
                <div style={styles.card}>
                    <h3 style={styles.cardTitle}>{tr('Lettre de motivation', 'Motivation letter')}</h3>
                    <p style={styles.cardDesc}>
                        {tr("Generez une lettre de motivation personnalisee basee sur votre profil, l'ecole et la specialite choisies.", 'Generate a personalised motivation letter based on your profile and your chosen school and speciality.')}
                    </p>

                    {!motivationLetter && !loading && (
                        <div style={{ textAlign: 'center', padding: 20 }}>
                            <button style={{ ...styles.btn, padding: '14px 36px', fontSize: 16 }} onClick={generateLetter}>
                                {tr('Generer ma lettre de motivation', 'Generate my motivation letter')}
                            </button>
                        </div>
                    )}

                    {loading && !motivationLetter && <LoadingSpinner text={tr("Redaction de votre lettre", 'Writing your letter')} />}

                    {motivationLetter && (
                        <div>
                            <div style={{
                                background: WHITE, border: `1px solid #e5e7eb`, borderRadius: 12,
                                padding: 24, fontSize: 14, lineHeight: 1.8, color: NAVY,
                                whiteSpace: 'pre-wrap', fontFamily: 'Georgia, serif',
                                maxHeight: 500, overflowY: 'auto',
                            }}>
                                {motivationLetter}
                            </div>
                            <div style={{ marginTop: 12, display: 'flex', gap: 10 }}>
                                <button
                                    style={{ ...styles.btn, background: copySuccess ? GREEN : TEAL }}
                                    onClick={copyLetter}
                                >
                                    {copySuccess ? tr('Copie !', 'Copied!') : tr('Copier la lettre', 'Copy the letter')}
                                </button>
                            </div>
                        </div>
                    )}
                </div>

                <div style={styles.btnNav}>
                    <button style={styles.btnOutline} onClick={onPrev}>{tr('Precedent', 'Previous')}</button>
                    <button style={styles.btn} onClick={() => setSubStep(1)}>
                        {tr('Etape suivante : Entretien', 'Next step: Interview')}
                    </button>
                </div>
            </div>
        );
    }

    /* ---------- SUB-STEP 4B: INTERVIEW SIMULATION ---------- */
    if (subStep === 1) {
        return (
            <div>
                <div style={styles.card}>
                    <h3 style={styles.cardTitle}>{tr("Simulation d'entretien", 'Interview simulation')}</h3>
                    <p style={styles.cardDesc}>
                        {tr("Preparez-vous a l'entretien d'admission en repondant a des questions generees par l'IA, adaptees a votre profil et a votre ecole cible.", 'Prepare for the admission interview by answering AI-generated questions tailored to your profile and your target school.')}
                    </p>

                    {interviewQuestions.length === 0 && !loading && (
                        <div style={{ textAlign: 'center', padding: 20 }}>
                            <button style={{ ...styles.btn, padding: '14px 36px', fontSize: 16 }} onClick={getInterviewQuestions}>
                                {tr('Demarrer la simulation', 'Start the simulation')}
                            </button>
                        </div>
                    )}

                    {loading && interviewQuestions.length === 0 && <LoadingSpinner text={tr("Preparation des questions", 'Preparing the questions')} />}

                    {interviewQuestions.length > 0 && !interviewFeedback && (
                        <div>
                            {interviewQuestions.map((q, i) => (
                                <div key={i} style={{
                                    padding: '16px 0',
                                    borderBottom: i < interviewQuestions.length - 1 ? '1px solid #f0f0f0' : 'none',
                                }}>
                                    <p style={{ fontSize: 14, fontWeight: 700, color: NAVY, marginBottom: 10 }}>
                                        {tr('Question', 'Question')} {i + 1}{tr(' :', ':')} {typeof q === 'string' ? q : q.text || q.question}
                                    </p>
                                    <textarea
                                        style={styles.textarea}
                                        placeholder={tr("Votre reponse...", 'Your answer...')}
                                        value={interviewAnswers[i] || ''}
                                        onChange={e => setInterviewAnswers(prev => ({ ...prev, [i]: e.target.value }))}
                                    />
                                </div>
                            ))}

                            <div style={{ textAlign: 'center', marginTop: 16 }}>
                                <button
                                    style={{ ...styles.btn, padding: '14px 36px', ...(allQuestionsAnswered ? {} : styles.btnDisabled) }}
                                    disabled={!allQuestionsAnswered || loading}
                                    onClick={submitInterviewAnswers}
                                >
                                    {loading ? tr('Evaluation en cours...', 'Evaluation in progress...') : tr('Soumettre mes reponses', 'Submit my answers')}
                                </button>
                            </div>
                        </div>
                    )}

                    {loading && interviewQuestions.length > 0 && !interviewFeedback && (
                        <LoadingSpinner text={tr("Evaluation de vos reponses", 'Evaluating your answers')} />
                    )}

                    {interviewFeedback && (
                        <div>
                            <h4 style={styles.sectionTitle}>{tr("Feedback de l'IA", 'AI feedback')}</h4>
                            <div style={{
                                background: TEAL_LIGHT, borderRadius: 12, padding: 20,
                                fontSize: 14, lineHeight: 1.7, color: NAVY, whiteSpace: 'pre-wrap',
                            }}>
                                {interviewFeedback}
                            </div>
                        </div>
                    )}
                </div>

                <div style={styles.btnNav}>
                    <button style={styles.btnOutline} onClick={() => setSubStep(0)}>
                        {tr('Precedent', 'Previous')}
                    </button>
                    <button style={styles.btn} onClick={() => setSubStep(2)}>
                        {tr('Etape suivante : Passeport', 'Next step: Passport')}
                    </button>
                </div>
            </div>
        );
    }

    /* ---------- SUB-STEP 4C: PASSEPORT UNIVERSITAIRE ---------- */
    if (subStep === 2) {
        const tips = [
            {
                title: tr('Gestion de l\'autonomie', 'Managing your independence'),
                items: [
                    tr('Apprenez a gerer votre emploi du temps sans encadrement strict.', 'Learn to manage your schedule without strict supervision.'),
                    tr('Fixez-vous des objectifs hebdomadaires et mensuels.', 'Set weekly and monthly goals.'),
                    tr('Utilisez un agenda ou une application de productivite.', 'Use a planner or a productivity app.'),
                    tr('Developpez votre discipline personnelle des maintenant.', 'Build your personal discipline starting now.'),
                ],
            },
            {
                title: tr('Methodes de travail universitaire', 'University study methods'),
                items: [
                    tr('Prenez des notes actives pendant les cours (mots-cles, schemas).', 'Take active notes during lectures (keywords, diagrams).'),
                    tr('Revisez regulierement, pas seulement avant les examens.', 'Revise regularly, not only before exams.'),
                    tr('Formez des groupes d\'etude avec vos camarades.', 'Form study groups with your classmates.'),
                    tr('Utilisez les ressources de la bibliotheque et en ligne.', 'Use library and online resources.'),
                    tr('Participez aux travaux diriges et travaux pratiques.', 'Take part in tutorials and practical sessions.'),
                ],
            },
            {
                title: tr('Transition lycee-superieur', 'High school to university transition'),
                items: [
                    tr('Le rythme est plus intense : preparez-vous mentalement.', 'The pace is more intense: prepare yourself mentally.'),
                    tr('Les professeurs ne verifieront pas vos devoirs systematiquement.', 'Lecturers will not systematically check your homework.'),
                    tr('La recherche personnelle devient essentielle.', 'Personal research becomes essential.'),
                    tr('Engagez-vous dans les associations etudiantes pour vous integrer.', 'Get involved in student associations to integrate.'),
                    tr('N\'hesitez pas a consulter le service d\'orientation de l\'ecole.', "Do not hesitate to consult the school's guidance service."),
                ],
            },
        ];

        return (
            <div>
                <div style={styles.card}>
                    <h3 style={styles.cardTitle}>{tr('Passeport universitaire', 'University passport')}</h3>
                    <p style={styles.cardDesc}>
                        {tr("Conseils pratiques et checklist pour bien preparer votre entree dans l'enseignement superieur.", 'Practical tips and a checklist to prepare well for your entry into higher education.')}
                    </p>

                    {tips.map((section, si) => (
                        <div key={si} style={{ marginBottom: 24 }}>
                            <h4 style={styles.sectionTitle}>{section.title}</h4>
                            <ul style={{ paddingLeft: 20, margin: 0 }}>
                                {section.items.map((item, ii) => (
                                    <li key={ii} style={{
                                        fontSize: 14, color: NAVY, lineHeight: 1.8,
                                        marginBottom: 4,
                                    }}>
                                        {item}
                                    </li>
                                ))}
                            </ul>
                        </div>
                    ))}
                </div>

                <div style={styles.card}>
                    <h3 style={styles.cardTitle}>{tr('Checklist de documents a preparer', 'Checklist of documents to prepare')}</h3>
                    <p style={styles.cardDesc}>
                        {tr('Cochez chaque document au fur et a mesure que vous le rassemblez.', 'Tick each document as you gather it.')}
                    </p>

                    {CHECKLIST_DOCS.map(doc => (
                        <label
                            key={doc.id}
                            style={{
                                display: 'flex', alignItems: 'center', gap: 12,
                                padding: '12px 16px', borderRadius: 10, marginBottom: 6,
                                background: checkedDocs.includes(doc.id) ? TEAL_LIGHT : GRAY_LIGHT,
                                cursor: 'pointer', transition: 'background .2s',
                                border: `1px solid ${checkedDocs.includes(doc.id) ? TEAL : 'transparent'}`,
                            }}
                        >
                            <div style={{
                                width: 22, height: 22, borderRadius: 6,
                                border: `2px solid ${checkedDocs.includes(doc.id) ? TEAL : '#d1d5db'}`,
                                background: checkedDocs.includes(doc.id) ? TEAL : WHITE,
                                display: 'flex', alignItems: 'center', justifyContent: 'center',
                                color: WHITE, fontSize: 13, fontWeight: 700, flexShrink: 0,
                            }}
                            onClick={() => toggleDoc(doc.id)}
                            >
                                {checkedDocs.includes(doc.id) ? '\u2713' : ''}
                            </div>
                            <span style={{
                                fontSize: 14, color: NAVY, fontWeight: 500,
                                textDecoration: checkedDocs.includes(doc.id) ? 'line-through' : 'none',
                                opacity: checkedDocs.includes(doc.id) ? 0.7 : 1,
                            }}
                            onClick={() => toggleDoc(doc.id)}
                            >
                                {tr(doc.label, doc.en)}
                            </span>
                        </label>
                    ))}

                    <div style={{
                        marginTop: 16, padding: '12px 16px', borderRadius: 10,
                        background: NAVY_LIGHT, fontSize: 13, color: NAVY, fontWeight: 600,
                    }}>
                        {checkedDocs.length} / {CHECKLIST_DOCS.length} {tr('documents prepares', 'documents prepared')}
                    </div>
                </div>

                <div style={styles.btnNav}>
                    <button style={styles.btnOutline} onClick={() => setSubStep(1)}>
                        {tr('Precedent', 'Previous')}
                    </button>
                    <button
                        style={{ ...styles.btn, padding: '14px 36px', fontSize: 16 }}
                        disabled={loading}
                        onClick={completeOrientation}
                    >
                        {loading ? tr('Finalisation...', 'Finalising...') : tr('Terminer mon orientation', 'Complete my orientation')}
                    </button>
                </div>
            </div>
        );
    }

    return null;
}


/* ======================== MAIN COMPONENT ======================== */
export default function Orientation() {
    const { user } = useAuth();
    const { t, lang } = useLang();

    // Core state
    const [profile, setProfile] = useState(null);
    const [phase, setPhase] = useState(1);
    const [subStep, setSubStep] = useState(0);
    const [loading, setLoading] = useState(true);
    const [initError, setInitError] = useState(null);

    // Phase 1 state
    const [riasecQuestions, setRiasecQuestions] = useState([]);
    const [riasecAnswers, setRiasecAnswers] = useState({});
    const [selfAssessment, setSelfAssessment] = useState({
        matieres: [], passions: [], valeurs: [], environnements: [],
    });
    const [synthesis, setSynthesis] = useState(null);

    // Phase 2 state
    const [ecoles, setEcoles] = useState([]);
    const [selectedEcoles, setSelectedEcoles] = useState([]);
    const [comparisonCriteria, setComparisonCriteria] = useState([]);

    // Phase 3 state
    const [marketAnalysis, setMarketAnalysis] = useState(null);
    const [chosenEcole, setChosenEcole] = useState('');
    const [chosenSpecialite, setChosenSpecialite] = useState('');
    const [chosenSpecialiteSecours, setChosenSpecialiteSecours] = useState('');

    // Phase 4 state
    const [motivationLetter, setMotivationLetter] = useState('');
    const [interviewQuestions, setInterviewQuestions] = useState([]);
    const [interviewAnswers, setInterviewAnswers] = useState({});
    const [interviewFeedback, setInterviewFeedback] = useState('');
    const [checkedDocs, setCheckedDocs] = useState([]);
    const [completed, setCompleted] = useState(false);

    // Initialize: get or create profile
    useEffect(() => {
        const init = async () => {
            try {
                const res = await api.post('/api/orientation/start');
                const p = res.data.profile || res.data;
                setProfile(p);
                const currentPhase = p.current_phase || 1;
                setPhase(currentPhase);
                if (p.completed) setCompleted(true);
                // Restore sub-step based on saved data
                if (currentPhase === 1) {
                    if (p.riasec_completed && p.self_assessment_completed) setSubStep(2);
                    else if (p.riasec_completed) setSubStep(1);
                    else setSubStep(0);
                }
                // Restore selected ecoles if available
                if (p.selected_ecoles) setSelectedEcoles(p.selected_ecoles);
                if (p.chosen_ecole_id) setChosenEcole(String(p.chosen_ecole_id));
                if (p.specialite_principale) setChosenSpecialite(p.specialite_principale);
                if (p.specialite_secours) setChosenSpecialiteSecours(p.specialite_secours);
            } catch (e) {
                setInitError(true);
            }
            setLoading(false);
        };
        init();
    }, []);

    const goToPhase = useCallback((p) => {
        setPhase(p);
        setSubStep(0);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }, []);

    const nextPhase = useCallback(() => {
        const next = Math.min(phase + 1, 4);
        goToPhase(next);
    }, [phase, goToPhase]);

    const prevPhase = useCallback(() => {
        const prev = Math.max(phase - 1, 1);
        goToPhase(prev);
    }, [phase, goToPhase]);

    if (loading && !profile) {
        return (
            <div style={styles.page}>
                <div style={styles.hero}>
                    <h1 style={styles.heroTitle}>{tr('Orientation Scolaire & Professionnelle', 'School & Career Guidance')}</h1>
                </div>
                <div style={{ ...styles.container, marginTop: 40 }}>
                    <LoadingSpinner text={tr("Initialisation du module", 'Initialising the module')} />
                </div>
            </div>
        );
    }

    if (initError) {
        return (
            <div style={styles.page}>
                <div style={styles.hero}>
                    <h1 style={styles.heroTitle}>{tr('Orientation Scolaire & Professionnelle', 'School & Career Guidance')}</h1>
                </div>
                <div style={{ ...styles.container, marginTop: 40 }}>
                    <div style={{ ...styles.card, textAlign: 'center' }}>
                        <p style={{ color: RED, fontWeight: 600, fontSize: 15 }}>{tr('Impossible de demarrer le module d\'orientation. Veuillez vous connecter.', 'Unable to start the orientation module. Please log in.')}</p>
                        <button
                            style={{ ...styles.btn, marginTop: 16 }}
                            onClick={() => window.location.href = '/login'}
                        >
                            {tr('Se connecter', 'Log in')}
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div style={styles.page}>
            {/* Hero */}
            <div style={styles.hero}>
                <h1 style={styles.heroTitle}>{tr('Orientation Scolaire & Professionnelle', 'School & Career Guidance')}</h1>
                <p style={styles.heroSub}>
                    {tr("Un parcours en 4 etapes pour trouver votre voie dans l'enseignement superieur", 'A 4-step journey to find your path in higher education')}
                </p>
            </div>

            {/* Stepper */}
            <PhaseNavigation phase={phase} onPhaseClick={goToPhase} />

            {/* Phase content */}
            <div style={styles.container}>
                {phase === 1 && (
                    <Phase1Content
                        subStep={subStep}
                        setSubStep={setSubStep}
                        profile={profile}
                        setProfile={setProfile}
                        riasecQuestions={riasecQuestions}
                        setRiasecQuestions={setRiasecQuestions}
                        riasecAnswers={riasecAnswers}
                        setRiasecAnswers={setRiasecAnswers}
                        selfAssessment={selfAssessment}
                        setSelfAssessment={setSelfAssessment}
                        synthesis={synthesis}
                        setSynthesis={setSynthesis}
                        loading={loading}
                        setLoading={setLoading}
                        onNext={nextPhase}
                    />
                )}

                {phase === 2 && (
                    <Phase2Content
                        profile={profile}
                        setProfile={setProfile}
                        ecoles={ecoles}
                        setEcoles={setEcoles}
                        selectedEcoles={selectedEcoles}
                        setSelectedEcoles={setSelectedEcoles}
                        comparisonCriteria={comparisonCriteria}
                        setComparisonCriteria={setComparisonCriteria}
                        loading={loading}
                        setLoading={setLoading}
                        onNext={nextPhase}
                        onPrev={prevPhase}
                    />
                )}

                {phase === 3 && (
                    <Phase3Content
                        profile={profile}
                        setProfile={setProfile}
                        selectedEcoles={selectedEcoles}
                        marketAnalysis={marketAnalysis}
                        setMarketAnalysis={setMarketAnalysis}
                        chosenEcole={chosenEcole}
                        setChosenEcole={setChosenEcole}
                        chosenSpecialite={chosenSpecialite}
                        setChosenSpecialite={setChosenSpecialite}
                        chosenSpecialiteSecours={chosenSpecialiteSecours}
                        setChosenSpecialiteSecours={setChosenSpecialiteSecours}
                        loading={loading}
                        setLoading={setLoading}
                        onNext={nextPhase}
                        onPrev={prevPhase}
                    />
                )}

                {phase === 4 && (
                    <Phase4Content
                        profile={profile}
                        setProfile={setProfile}
                        motivationLetter={motivationLetter}
                        setMotivationLetter={setMotivationLetter}
                        interviewQuestions={interviewQuestions}
                        setInterviewQuestions={setInterviewQuestions}
                        interviewAnswers={interviewAnswers}
                        setInterviewAnswers={setInterviewAnswers}
                        interviewFeedback={interviewFeedback}
                        setInterviewFeedback={setInterviewFeedback}
                        checkedDocs={checkedDocs}
                        setCheckedDocs={setCheckedDocs}
                        completed={completed}
                        setCompleted={setCompleted}
                        subStep={subStep}
                        setSubStep={setSubStep}
                        loading={loading}
                        setLoading={setLoading}
                        onPrev={prevPhase}
                    />
                )}
            </div>
        </div>
    );
}
