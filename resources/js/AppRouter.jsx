import { ExamChoice, RevisionModes, RevisionNormale, RevisionQuiz, ParcoursUe, ParcoursProgramme, ParcoursEvaluation, ParcoursMaintenance, ParcoursHome, ParcoursSemestres, ParcoursCours, ParcoursLecon, LeconRedirect, ParcoursExercices, ParcoursProgression, ParcoursPlus } from './pages/Parcours';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import Navbar from './components/Navbar';
import AcademicSignup from './pages/AcademicSignup';
import { SessionBts, SessionBtsSujets } from './pages/SessionBts';
import { MesCours, Revision, Fiches, Bibliotheque } from './pages/StudentPages';
import { QuizHub, QuickQuiz } from './pages/QuizHub';
import MaProgression from './pages/MaProgression';
import CourseRevision from './pages/CourseRevision';
import MesSyllabus from './pages/Syllabus';
import Recherche from './pages/Recherche';
import { UeExercicesListe, UeRappels, UeExercice, UeSujetType } from './pages/UeExercices';
import { PreparationBts, BtsEpreuve, BtsSujet, BtsSyntheses, BtsSynthese, BtsEtablissement, BtsExamen } from './pages/PreparationBts';
import { ProgrammeSetup, ProgrammeView, ProgrammeProgression } from './pages/ProgrammeRevision';
import { Privacy, Terms } from './pages/Legal';
import { ActivityTracker } from './components/v2/activity';

import Landing from './pages/Landing';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import Categories from './pages/Categories';
import CategoryDetail from './pages/CategoryDetail';
import CategoryVideos from './pages/CategoryVideos';
import CategoryRoadmap from './pages/CategoryRoadmap';
import VideoPlayer from './pages/VideoPlayer';
import Chat from './pages/Chat';
import Quizzes from './pages/Quizzes';
import QuizPlay from './pages/QuizPlay';
import Exams from './pages/Exams';
import Search from './pages/Search';
import Profile from './pages/Profile';
import RevisionCards from './pages/RevisionCards';
import ExamSimulation from './pages/ExamSimulation';
import Progress from './pages/Progress';
import StudyPlanner from './pages/StudyPlanner';
import ExamPrediction from './pages/ExamPrediction';
import Library from './pages/Library';
import Community from './pages/Community';
import EvaluationSession from './pages/EvaluationSession';
import CoursDetail from './pages/CoursDetail';
import Verification from './pages/Verification';

function ProtectedRoute({ children }) {
    const { user, loading } = useAuth();
    if (loading) return <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh' }}>Chargement...</div>;
    return user ? children : <Navigate to="/login" />;
}

// Pages de la nouvelle charte (maquettes 26/11/2026) : elles ont leur propre en-tete,
// sans la barre de navigation generale.
/** Etudiant deja inscrit : plus de choix de filiere, on ouvre ses cours (?explorer pour voir toutes les filieres). */
function FormationsGate() {
    const { user } = useAuth();
    const { search } = useLocation();
    if (user?.category_id && !new URLSearchParams(search).has('explorer') && !new URLSearchParams(search).has('f')) {
        return <Navigate to="/parcours/semestres" replace />;
    }
    return <Categories />;
}

const NO_NAVBAR = ['/', '/login', '/register', '/dashboard', '/profil', '/bibliotheque', '/formations',
    '/assistant', '/evaluations', '/progression', '/mes-cours', '/confidentialite', '/conditions',
    // Maquettes de Shalom (27/11/2026)
    '/inscription-academique', '/session-bts', '/session-bts/sujets', '/revision', '/revision/cours', '/fiches', '/quiz', '/quiz/rapide', '/resultats'];
const hideNavbar = (pathname) =>
    NO_NAVBAR.includes(pathname) || pathname === '/bibliotheque/outils' || /^\/formations\/[^/]+$/.test(pathname) || /^\/cours\/[^/]+\/revision$/.test(pathname) || /^\/parcours(\/|$)/.test(pathname);

export default function AppRouter() {
    const { pathname } = useLocation();
    return (
        <>
            {!hideNavbar(pathname) && <Navbar />}
            <ActivityTracker />
            <main>
                <Routes>
                    <Route path="/" element={<Landing />} />
                    <Route path="/login" element={<Login />} />
                    <Route path="/register" element={<Register />} />
                    <Route path="/formations" element={<FormationsGate />} />
                    <Route path="/formations/:id" element={<CategoryDetail />} />
                    <Route path="/formations/:id/videos" element={<CategoryVideos />} />
                    <Route path="/formations/:id/roadmap" element={<CategoryRoadmap />} />
                    <Route path="/video/:id" element={<VideoPlayer />} />
                    <Route path="/recherche" element={<Recherche />} />
                    <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
                    <Route path="/assistant" element={<ProtectedRoute><Chat /></ProtectedRoute>} />
                    <Route path="/evaluations" element={<ProtectedRoute><Quizzes /></ProtectedRoute>} />
                    <Route path="/evaluations/:id" element={<ProtectedRoute><QuizPlay /></ProtectedRoute>} />
                    <Route path="/sujets" element={<ProtectedRoute><Exams /></ProtectedRoute>} />
                    <Route path="/fiches" element={<ProtectedRoute><Fiches /></ProtectedRoute>} />
                    <Route path="/fiches/mes-fiches" element={<ProtectedRoute><RevisionCards /></ProtectedRoute>} />
                    {/* Onglet Révision du bas : programme de révision (maquette 03/12/2026) ; ancienne page en /revision/cours. */}
                    <Route path="/revision" element={<ProtectedRoute><RevisionModes /></ProtectedRoute>} />
                    <Route path="/revision/cours" element={<ProtectedRoute><Revision /></ProtectedRoute>} />
                    {/* L'ancienne simulation affichait le PDF dans un cadre, illisible sur telephone (07/12/2026). */}
                    <Route path="/simulation" element={<Navigate to="/parcours/preparation-bts/etablissement" replace />} />
                    <Route path="/progression" element={<ProtectedRoute><MaProgression /></ProtectedRoute>} />
                    <Route path="/resultats" element={<ProtectedRoute><Progress /></ProtectedRoute>} />
                    <Route path="/planification" element={<ProtectedRoute><StudyPlanner /></ProtectedRoute>} />
                    <Route path="/predictions" element={<ProtectedRoute><ExamPrediction /></ProtectedRoute>} />
                    <Route path="/evaluation" element={<EvaluationSession />} />
                    {/* Marketplace et Tarifs retires a la demande de Chris (30/11/2026) */}
                    <Route path="/tarifs" element={<Navigate to="/" replace />} />
                    <Route path="/marketplace" element={<Navigate to="/" replace />} />
                    <Route path="/bibliotheque" element={<ProtectedRoute><Bibliotheque /></ProtectedRoute>} />
                    <Route path="/bibliotheque/outils" element={<ProtectedRoute><Library /></ProtectedRoute>} />
                    <Route path="/communaute" element={<ProtectedRoute><Community /></ProtectedRoute>} />
                    <Route path="/verification" element={<ProtectedRoute><Verification /></ProtectedRoute>} />
                    <Route path="/cours/:id" element={<ProtectedRoute><CoursDetail /></ProtectedRoute>} />
                    <Route path="/profil" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
                    <Route path="/mes-cours" element={<ProtectedRoute><MesCours /></ProtectedRoute>} />
                    <Route path="/inscription-academique" element={<ProtectedRoute><AcademicSignup /></ProtectedRoute>} />
                    {/* Cheminement « Mon parcours » (maquette 30/11/2026) */}
                    <Route path="/parcours" element={<ProtectedRoute><ParcoursHome /></ProtectedRoute>} />
                    <Route path="/parcours/semestres" element={<ProtectedRoute><ParcoursSemestres /></ProtectedRoute>} />
                    <Route path="/parcours/cours" element={<ProtectedRoute><ParcoursCours /></ProtectedRoute>} />
                    <Route path="/parcours/lecon/:docId" element={<ProtectedRoute><LeconRedirect /></ProtectedRoute>} />
                    <Route path="/parcours/exercices/:docId" element={<ProtectedRoute><ParcoursExercices /></ProtectedRoute>} />
                    <Route path="/parcours/progression" element={<ProtectedRoute><ParcoursProgression /></ProtectedRoute>} />
                    <Route path="/parcours/revision" element={<ProtectedRoute><RevisionModes /></ProtectedRoute>} />
                    <Route path="/parcours/revision/normale" element={<ProtectedRoute><RevisionNormale /></ProtectedRoute>} />
                    <Route path="/parcours/programme-revision" element={<ProtectedRoute><ProgrammeView /></ProtectedRoute>} />
                    <Route path="/parcours/programme-revision/nouveau" element={<ProtectedRoute><ProgrammeSetup /></ProtectedRoute>} />
                    <Route path="/parcours/programme-revision/progression" element={<ProtectedRoute><ProgrammeProgression /></ProtectedRoute>} />
                    <Route path="/parcours/revision/quiz" element={<ProtectedRoute><RevisionQuiz /></ProtectedRoute>} />
                    <Route path="/parcours/ue/:ueId" element={<ProtectedRoute><ParcoursUe /></ProtectedRoute>} />
                    <Route path="/parcours/syllabus" element={<ProtectedRoute><MesSyllabus /></ProtectedRoute>} />
                    <Route path="/parcours/ue/:ueId/exercices" element={<ProtectedRoute><UeExercicesListe /></ProtectedRoute>} />
                    <Route path="/parcours/ue/:ueId/rappels" element={<ProtectedRoute><UeRappels /></ProtectedRoute>} />
                    <Route path="/parcours/ue/:ueId/exercice/:exId" element={<ProtectedRoute><UeExercice /></ProtectedRoute>} />
                    <Route path="/parcours/ue/:ueId/sujet-type" element={<ProtectedRoute><UeSujetType /></ProtectedRoute>} />
                    <Route path="/parcours/programme" element={<ProtectedRoute><ParcoursProgramme /></ProtectedRoute>} />
                    <Route path="/parcours/preparation-bts" element={<ProtectedRoute><PreparationBts /></ProtectedRoute>} />
                    <Route path="/parcours/preparation-bts/epreuve/:id" element={<ProtectedRoute><BtsEpreuve /></ProtectedRoute>} />
                    <Route path="/parcours/preparation-bts/sujet/:id" element={<ProtectedRoute><BtsSujet /></ProtectedRoute>} />
                    <Route path="/parcours/preparation-bts/syntheses" element={<ProtectedRoute><BtsSyntheses /></ProtectedRoute>} />
                    <Route path="/parcours/preparation-bts/etablissement" element={<ProtectedRoute><BtsEtablissement /></ProtectedRoute>} />
                    <Route path="/parcours/preparation-bts/etablissement/:id" element={<ProtectedRoute><BtsExamen /></ProtectedRoute>} />
                    <Route path="/parcours/preparation-bts/synthese" element={<ProtectedRoute><BtsSynthese /></ProtectedRoute>} />
                    <Route path="/parcours/evaluation" element={<ProtectedRoute><ParcoursEvaluation /></ProtectedRoute>} />
                    <Route path="/parcours/maintenance" element={<ProtectedRoute><ParcoursMaintenance /></ProtectedRoute>} />
                    <Route path="/parcours/examens" element={<ProtectedRoute><ExamChoice /></ProtectedRoute>} />
                    <Route path="/parcours/plus" element={<ProtectedRoute><ParcoursPlus /></ProtectedRoute>} />
                    <Route path="/examens" element={<Navigate to="/parcours/examens" replace />} />
                    <Route path="/session-bts" element={<ProtectedRoute><SessionBts /></ProtectedRoute>} />
                    <Route path="/session-bts/sujets" element={<ProtectedRoute><SessionBtsSujets /></ProtectedRoute>} />
                    <Route path="/quiz" element={<ProtectedRoute><QuizHub /></ProtectedRoute>} />
                    <Route path="/quiz/rapide" element={<ProtectedRoute><QuickQuiz /></ProtectedRoute>} />
                    <Route path="/cours/:docId/revision" element={<ProtectedRoute><CourseRevision /></ProtectedRoute>} />
                    <Route path="/confidentialite" element={<Privacy />} />
                    <Route path="/conditions" element={<Terms />} />
                </Routes>
            </main>
        </>
    );
}
