import { Link } from 'react-router-dom';
import { C, PageShell, PageTop, Card } from '../components/v2/ui';

// Pages legales (26/11/2026). Texte de base a faire relire par l'etablissement.
const CONTACT = 'contact@insam-ia.com';
const UPDATED = '26 novembre 2026';

const PRIVACY = [
    ['Qui sommes-nous ?', [
        "INSAM-IA est la plateforme d'apprentissage numérique de l'Institut Universitaire et Stratégique de l'Estuaire (IUEs/INSAM). Cette politique explique quelles données nous collectons, pourquoi, et quels sont vos droits.",
    ]],
    ['Données que nous collectons', [
        "Compte : nom, prénom, adresse e-mail, téléphone (facultatif), filière, spécialité et niveau d'études, mot de passe (stocké chiffré, jamais en clair).",
        "Activité pédagogique : quiz, simulations d'examen, fiches de révision, progression dans les cours, points et badges obtenus.",
        "Temps passé : la durée d'utilisation de la plateforme, comptée par jour, uniquement lorsque la page est ouverte et que vous êtes actif.",
        "Assistant IA : les questions que vous posez et les fichiers que vous envoyez à l'assistant, ainsi que ses réponses (historique de conversation).",
        "Données techniques : jeton de connexion conservé dans votre navigateur pour rester connecté, journaux techniques du serveur (adresse IP, date, page demandée) pour la sécurité.",
    ]],
    ['Pourquoi nous les utilisons', [
        "Vous donner accès à vos cours, épreuves, quiz et à l'assistant IA.",
        "Suivre votre progression, calculer vos résultats, votre temps passé, vos points et vos badges.",
        "Améliorer les contenus pédagogiques et assurer la sécurité de la plateforme.",
        "Nous ne vendons jamais vos données et ne les utilisons pas pour de la publicité.",
    ]],
    ["Intelligence artificielle", [
        "Pour répondre à vos questions, corriger des épreuves ou générer des quiz, le texte concerné est transmis à des fournisseurs d'intelligence artificielle (par exemple Google Gemini ou Anthropic Claude). Ne transmettez pas d'informations personnelles sensibles à l'assistant.",
        "Les réponses de l'IA peuvent contenir des erreurs : vérifiez-les avec vos cours et vos enseignants.",
    ]],
    ['Qui peut voir vos données', [
        "Vous-même, dans votre espace.",
        "Les administrateurs et enseignants habilités de l'IUEs/INSAM, pour le suivi pédagogique.",
        "Nos prestataires techniques (hébergement, fournisseurs d'IA, envoi de messages), uniquement pour faire fonctionner le service.",
    ]],
    ['Durée de conservation', [
        "Vos données sont conservées tant que votre compte est actif. Vous pouvez demander la suppression de votre compte à tout moment ; vos données personnelles sont alors supprimées ou rendues anonymes, sauf obligation légale de conservation.",
    ]],
    ['Vos droits', [
        `Vous pouvez demander l'accès à vos données, leur correction, leur suppression ou vous opposer à certains traitements, en écrivant à ${CONTACT}.`,
        "Vous pouvez modifier vos informations de profil directement depuis la page Profil.",
    ]],
    ['Sécurité', [
        "Les échanges sont chiffrés (HTTPS), les mots de passe sont chiffrés et l'accès aux données est limité aux personnes habilitées.",
    ]],
];

const TERMS = [
    ['Objet', [
        "Les présentes conditions encadrent l'utilisation de la plateforme INSAM-IA, éditée par l'Institut Universitaire et Stratégique de l'Estuaire (IUEs/INSAM). En créant un compte, vous les acceptez.",
    ]],
    ['Votre compte', [
        "Les informations fournies à l'inscription doivent être exactes. Votre compte est personnel : ne partagez pas votre mot de passe.",
        "Vous êtes responsable des activités réalisées avec votre compte. Prévenez-nous rapidement en cas d'utilisation non autorisée.",
    ]],
    ['Utilisation des contenus', [
        "Les cours, épreuves, corrigés, vidéos et fiches sont réservés à votre usage personnel d'apprentissage.",
        "Il est interdit de les copier, télécharger, enregistrer, revendre ou diffuser sans autorisation écrite de l'IUEs/INSAM.",
    ]],
    ["Assistant IA", [
        "L'assistant IA est un outil d'aide à l'apprentissage. Ses réponses peuvent être incomplètes ou inexactes et ne remplacent pas l'enseignement de vos professeurs.",
        "Il est interdit d'utiliser l'assistant pour tricher lors d'une évaluation officielle, ou pour produire des contenus illicites, injurieux ou contraires à l'éthique.",
    ]],
    ['Points, badges et résultats', [
        "Les points, niveaux et badges récompensent votre activité sur la plateforme. Ils n'ont pas de valeur monétaire, ne sont ni échangeables ni transférables, et ne constituent pas une note officielle.",
        "Toute tentative de fausser les résultats ou les points (automatisation, partage de compte…) peut entraîner leur annulation.",
    ]],
    ['Comportement', [
        "Dans le forum communautaire et les échanges, restez respectueux. Les messages injurieux, discriminatoires ou hors sujet peuvent être supprimés et le compte suspendu.",
    ]],
    ['Offres payantes', [
        "Certaines fonctionnalités peuvent être proposées par abonnement. Le prix et la durée sont indiqués avant tout paiement.",
    ]],
    ['Disponibilité et responsabilité', [
        "Nous faisons notre possible pour que la plateforme soit disponible et fiable, sans pouvoir garantir l'absence d'interruptions ou d'erreurs. L'IUEs/INSAM ne peut être tenu responsable des résultats obtenus aux examens.",
    ]],
    ['Suspension et modification', [
        "Nous pouvons suspendre un compte qui ne respecte pas ces conditions. Ces conditions peuvent évoluer ; la date de mise à jour figure en haut de la page.",
    ]],
    ['Contact', [
        `Pour toute question : ${CONTACT}.`,
    ]],
];

function LegalPage({ title, intro, sections }) {
    return (
        <PageShell max={860}>
            <PageTop title={title} />
            <Card style={{ padding: '22px 22px 10px' }}>
                <p style={{ margin: '0 0 6px', fontSize: 13, color: C.muted }}>Dernière mise à jour : {UPDATED}</p>
                <p style={{ margin: '0 0 16px', fontSize: 15, lineHeight: 1.6, color: C.body }}>{intro}</p>
                {sections.map(([h, paras], i) => (
                    <section key={h} style={{ marginBottom: 18 }}>
                        <h2 style={{ fontSize: 17, fontWeight: 800, margin: '0 0 8px', color: C.text, paddingLeft: 12, borderLeft: `4px solid ${C.green700}` }}>
                            {i + 1}. {h}
                        </h2>
                        {paras.length > 1
                            ? <ul style={{ margin: 0, paddingLeft: 20, listStyle: 'disc', color: C.body, fontSize: 14.5, lineHeight: 1.6 }}>{paras.map(p => <li key={p} style={{ marginBottom: 4 }}>{p}</li>)}</ul>
                            : <p style={{ margin: 0, color: C.body, fontSize: 14.5, lineHeight: 1.6 }}>{paras[0]}</p>}
                    </section>
                ))}
            </Card>
            <p style={{ textAlign: 'center', fontSize: 13, color: C.muted, marginTop: 16 }}>
                <Link to="/confidentialite" style={{ color: C.green700 }}>Politique de confidentialité</Link>
                {'  •  '}
                <Link to="/conditions" style={{ color: C.green700 }}>Conditions d'utilisation</Link>
            </p>
        </PageShell>
    );
}

export function Privacy() {
    return <LegalPage title="Confidentialité" intro="Vos données nous sont confiées pour vous aider à apprendre. Voici comment nous les protégeons." sections={PRIVACY} />;
}

export function Terms() {
    return <LegalPage title="Conditions d'utilisation" intro="Merci d'utiliser INSAM-IA. Ces règles permettent à chacun d'apprendre dans de bonnes conditions." sections={TERMS} />;
}
