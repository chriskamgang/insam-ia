import { Link } from 'react-router-dom';
import { tr } from '../i18n';
import { C, PageShell, PageTop, Card } from '../components/v2/ui';

// Pages legales (26/11/2026). Texte de base a faire relire par l'etablissement.
const CONTACT = 'contact@insam-ia.com';
const getUpdated = () => tr('26 novembre 2026', '26 November 2026');

const getPrivacy = () => [
    [tr('Qui sommes-nous ?', `Who are we?`), [
        tr("INSAM-IA est la plateforme d'apprentissage numérique de l'Institut Universitaire et Stratégique de l'Estuaire (IUEs/INSAM). Cette politique explique quelles données nous collectons, pourquoi, et quels sont vos droits.", `INSAM-IA is the digital learning platform of the Institut Universitaire et Stratégique de l'Estuaire (IUEs/INSAM). This policy explains what data we collect, why, and what your rights are.`),
    ]],
    [tr('Données que nous collectons', `Data we collect`), [
        tr("Compte : nom, prénom, adresse e-mail, téléphone (facultatif), filière, spécialité et niveau d'études, mot de passe (stocké chiffré, jamais en clair).", "Account: last name, first name, email address, phone number (optional), field, speciality and level of study, password (stored encrypted, never in plain text)."),
        tr("Activité pédagogique : quiz, simulations d'examen, fiches de révision, progression dans les cours, points et badges obtenus.", "Learning activity: quizzes, exam simulations, revision sheets, progress in courses, points and badges earned."),
        tr("Temps passé : la durée d'utilisation de la plateforme, comptée par jour, uniquement lorsque la page est ouverte et que vous êtes actif.", "Time spent: the time you use the platform, counted per day, only while the page is open and you are active."),
        tr("Assistant IA : les questions que vous posez et les fichiers que vous envoyez à l'assistant, ainsi que ses réponses (historique de conversation).", "AI assistant: the questions you ask and the files you send to the assistant, as well as its answers (conversation history)."),
        tr("Données techniques : jeton de connexion conservé dans votre navigateur pour rester connecté, journaux techniques du serveur (adresse IP, date, page demandée) pour la sécurité.", "Technical data: a login token kept in your browser so you stay logged in, and server technical logs (IP address, date, page requested) for security."),
    ]],
    [tr('Pourquoi nous les utilisons', `Why we use it`), [
        tr("Vous donner accès à vos cours, épreuves, quiz et à l'assistant IA.", "To give you access to your courses, exam papers, quizzes and the AI assistant."),
        tr("Suivre votre progression, calculer vos résultats, votre temps passé, vos points et vos badges.", "To track your progress and calculate your results, time spent, points and badges."),
        tr("Améliorer les contenus pédagogiques et assurer la sécurité de la plateforme.", "To improve the learning content and keep the platform secure."),
        tr("Nous ne vendons jamais vos données et ne les utilisons pas pour de la publicité.", "We never sell your data and do not use it for advertising."),
    ]],
    [tr("Intelligence artificielle", "Artificial intelligence"), [
        tr("Pour répondre à vos questions, corriger des épreuves ou générer des quiz, le texte concerné est transmis à des fournisseurs d'intelligence artificielle (par exemple Google Gemini ou Anthropic Claude). Ne transmettez pas d'informations personnelles sensibles à l'assistant.", "To answer your questions, mark exam papers or generate quizzes, the relevant text is sent to artificial intelligence providers (for example Google Gemini or Anthropic Claude). Do not send sensitive personal information to the assistant."),
        tr("Les réponses de l'IA peuvent contenir des erreurs : vérifiez-les avec vos cours et vos enseignants.", "AI answers may contain errors: check them against your courses and your teachers."),
    ]],
    [tr('Qui peut voir vos données', `Who can see your data`), [
        tr("Vous-même, dans votre espace.", "You, in your own space."),
        tr("Les administrateurs et enseignants habilités de l'IUEs/INSAM, pour le suivi pédagogique.", "Authorised IUEs/INSAM administrators and teachers, for academic follow-up."),
        tr("Nos prestataires techniques (hébergement, fournisseurs d'IA, envoi de messages), uniquement pour faire fonctionner le service.", "Our technical providers (hosting, AI providers, message delivery), only to run the service."),
    ]],
    [tr('Durée de conservation', `Retention period`), [
        tr("Vos données sont conservées tant que votre compte est actif. Vous pouvez demander la suppression de votre compte à tout moment ; vos données personnelles sont alors supprimées ou rendues anonymes, sauf obligation légale de conservation.", "Your data is kept as long as your account is active. You can request deletion of your account at any time; your personal data is then deleted or anonymised, unless there is a legal obligation to keep it."),
    ]],
    [tr('Vos droits', `Your rights`), [
        tr(`Vous pouvez demander l'accès à vos données, leur correction, leur suppression ou vous opposer à certains traitements, en écrivant à ${CONTACT}.`, `You can request access to your data, its correction or deletion, or object to certain processing, by writing to ${CONTACT}.`),
        tr("Vous pouvez modifier vos informations de profil directement depuis la page Profil.", "You can edit your profile information directly from the Profile page."),
    ]],
    [tr('Sécurité', `Security`), [
        tr("Les échanges sont chiffrés (HTTPS), les mots de passe sont chiffrés et l'accès aux données est limité aux personnes habilitées.", "Communications are encrypted (HTTPS), passwords are encrypted and access to data is limited to authorised people."),
    ]],
];

const getTerms = () => [
    [tr('Objet', `Purpose`), [
        tr("Les présentes conditions encadrent l'utilisation de la plateforme INSAM-IA, éditée par l'Institut Universitaire et Stratégique de l'Estuaire (IUEs/INSAM). En créant un compte, vous les acceptez.", `These terms govern the use of the INSAM-IA platform, published by the Institut Universitaire et Stratégique de l'Estuaire (IUEs/INSAM). By creating an account, you accept them.`),
    ]],
    [tr('Votre compte', `Your account`), [
        tr("Les informations fournies à l'inscription doivent être exactes. Votre compte est personnel : ne partagez pas votre mot de passe.", "The information provided at registration must be accurate. Your account is personal: do not share your password."),
        tr("Vous êtes responsable des activités réalisées avec votre compte. Prévenez-nous rapidement en cas d'utilisation non autorisée.", "You are responsible for activity carried out with your account. Let us know promptly of any unauthorised use."),
    ]],
    [tr('Utilisation des contenus', `Use of content`), [
        tr("Les cours, épreuves, corrigés, vidéos et fiches sont réservés à votre usage personnel d'apprentissage.", "Courses, exam papers, solutions, videos and sheets are reserved for your personal learning use."),
        tr("Il est interdit de les copier, télécharger, enregistrer, revendre ou diffuser sans autorisation écrite de l'IUEs/INSAM.", "It is forbidden to copy, download, record, resell or distribute them without written permission from IUEs/INSAM."),
    ]],
    [tr("Assistant IA", "AI assistant"), [
        tr("L'assistant IA est un outil d'aide à l'apprentissage. Ses réponses peuvent être incomplètes ou inexactes et ne remplacent pas l'enseignement de vos professeurs.", "The AI assistant is a learning aid. Its answers may be incomplete or inaccurate and do not replace the teaching of your lecturers."),
        tr("Il est interdit d'utiliser l'assistant pour tricher lors d'une évaluation officielle, ou pour produire des contenus illicites, injurieux ou contraires à l'éthique.", "It is forbidden to use the assistant to cheat in an official assessment, or to produce unlawful, abusive or unethical content."),
    ]],
    [tr('Points, badges et résultats', `Points, badges and results`), [
        tr("Les points, niveaux et badges récompensent votre activité sur la plateforme. Ils n'ont pas de valeur monétaire, ne sont ni échangeables ni transférables, et ne constituent pas une note officielle.", "Points, levels and badges reward your activity on the platform. They have no monetary value, cannot be exchanged or transferred, and are not an official grade."),
        tr("Toute tentative de fausser les résultats ou les points (automatisation, partage de compte…) peut entraîner leur annulation.", "Any attempt to falsify results or points (automation, account sharing…) may lead to their cancellation."),
    ]],
    [tr('Comportement', `Conduct`), [
        tr("Dans le forum communautaire et les échanges, restez respectueux. Les messages injurieux, discriminatoires ou hors sujet peuvent être supprimés et le compte suspendu.", "In the community forum and exchanges, stay respectful. Abusive, discriminatory or off-topic messages may be removed and the account suspended."),
    ]],
    [tr('Offres payantes', `Paid plans`), [
        tr("Certaines fonctionnalités peuvent être proposées par abonnement. Le prix et la durée sont indiqués avant tout paiement.", "Some features may be offered by subscription. The price and duration are shown before any payment."),
    ]],
    [tr('Disponibilité et responsabilité', `Availability and liability`), [
        tr("Nous faisons notre possible pour que la plateforme soit disponible et fiable, sans pouvoir garantir l'absence d'interruptions ou d'erreurs. L'IUEs/INSAM ne peut être tenu responsable des résultats obtenus aux examens.", "We do our best to keep the platform available and reliable, but cannot guarantee the absence of interruptions or errors. IUEs/INSAM cannot be held responsible for exam results."),
    ]],
    [tr('Suspension et modification', `Suspension and changes`), [
        tr("Nous pouvons suspendre un compte qui ne respecte pas ces conditions. Ces conditions peuvent évoluer ; la date de mise à jour figure en haut de la page.", "We may suspend an account that does not comply with these terms. These terms may change; the update date is shown at the top of the page."),
    ]],
    [tr('Contact', `Contact`), [
        tr(`Pour toute question : ${CONTACT}.`, `For any question: ${CONTACT}.`),
    ]],
];

function LegalPage({ title, intro, sections }) {
    return (
        <PageShell max={860}>
            <PageTop title={title} />
            <Card style={{ padding: '22px 22px 10px' }}>
                <p style={{ margin: '0 0 6px', fontSize: 13, color: C.muted }}>{tr('Dernière mise à jour :', 'Last updated:')} {getUpdated()}</p>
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
                <Link to="/confidentialite" style={{ color: C.green700 }}>{tr('Politique de confidentialité', 'Privacy policy')}</Link>
                {'  •  '}
                <Link to="/conditions" style={{ color: C.green700 }}>{tr("Conditions d'utilisation", 'Terms of use')}</Link>
            </p>
        </PageShell>
    );
}

export function Privacy() {
    return <LegalPage title={tr('Confidentialité', 'Privacy')} intro={tr('Vos données nous sont confiées pour vous aider à apprendre. Voici comment nous les protégeons.', 'Your data is entrusted to us to help you learn. Here is how we protect it.')} sections={getPrivacy()} />;
}

export function Terms() {
    return <LegalPage title={tr("Conditions d'utilisation", 'Terms of use')} intro={tr("Merci d'utiliser INSAM-IA. Ces règles permettent à chacun d'apprendre dans de bonnes conditions.", 'Thank you for using INSAM-IA. These rules allow everyone to learn in good conditions.')} sections={getTerms()} />;
}
