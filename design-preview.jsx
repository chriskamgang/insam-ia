import './resources/css/app.css';
import React from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter, Link, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './resources/js/context/AuthContext';
import api from './resources/js/api';
import { Bibliotheque, Fiches, MesCours, Revision } from './resources/js/pages/StudentPages';
import { SessionBts, SessionBtsSujets } from './resources/js/pages/SessionBts';
import { QuizHub } from './resources/js/pages/QuizHub';
import MaProgression from './resources/js/pages/MaProgression';
import Search from './resources/js/pages/Search';
import Navbar from './resources/js/components/Navbar';
import Landing from './resources/js/pages/Landing';
import Dashboard from './resources/js/pages/Dashboard';

localStorage.setItem('token', 'design-preview');
const user = { id: 1, name: 'Shalom N.', prenom: 'Shalom', nom: 'N.', niveau: 'BTS2', filiere: 'Informatique', semestre: 3, category_id: 1 };
const names = ['Algorithmique et programmation', 'Bases de données relationnelles', 'Réseaux informatiques', 'Mathématiques appliquées', 'Développement web', 'Expression et communication'];
const courses = names.map((nom, i) => ({ id: i + 1, nom, annee: i < 3 ? 1 : 2, semestre: i < 3 ? 1 : 3, code: `UE-${i + 1}`, chapters: 8 + i, documents: 3, progress: [100, 78, 55, 32, 10, 0][i], document_id: 20 + i, types: ['pdf', 'video'] }));
const progression = {
    global: 46, level: 'Niveau 2', message: 'Votre parcours avance régulièrement.',
    cours: { pct: 55, done: 3, total: 6 }, exercices: { pct: 43, done: 13, total: 30 }, quiz: { pct: 40, done: 4, total: 10 },
    recap: { cours_termines: 3, exercices_reussis: 13, score_moyen: 72 },
    details: [{ title: 'Algorithmique et programmation', sub: 'Cours', pct: 100, done: true }, { title: 'Bases de données', sub: 'Cours', pct: 78, done: false }],
    evolution: [{ pct: 40 }, { pct: 55 }, { pct: 70 }, { pct: 72 }], time_seconds: 14760,
    next: { title: 'Développement web', document_id: 24 }, appreciation: 'Continuez vos révisions pour consolider vos acquis.',
};
api.defaults.adapter = async config => ({
    data: config.url === '/api/me' ? { user }
        : config.url === '/api/academic/progression' ? progression
        : config.url === '/api/academic/library' ? { items: courses.map((c, i) => ({ id: c.id, kind: 'cours', title: c.nom, sub: `UE • Semestre ${c.semestre}`, size: 204800 + i * 1000, file_path: null })) }
        : config.url === '/api/academic/sujets' ? { sujets: [{ id: 1, matiere: 'Mathématiques appliquées', title: 'Épreuve BTS 2025', annee: 2025, file_path: 'exemple.pdf' }, { id: 2, matiere: 'Programmation', title: 'Épreuve BTS 2024', annee: 2024, file_path: 'exemple.pdf' }] }
        : config.url === '/api/public/categories' ? { data: [{ id: 1, name: 'Informatique', filiere_name: 'Informatique', videos_count: 12, description: 'Programmation, réseaux et bases de données.' }, { id: 2, name: 'Génie électrique', filiere_name: 'Génie électrique', videos_count: 8, description: 'Électricité, électronique et automatisation.' }] }
        : config.url === '/api/public/recent-videos' ? { data: [{ id: 1, title: 'Introduction à Python', category_name: 'Informatique', views_count: 248 }] }
        : config.url === '/api/progress/overview' ? { total_quizzes: 4, avg_score: 72 }
        : config.url === '/api/course-progress/bts' || config.url === '/api/course-progress/ue' ? null
        : config.url?.startsWith('/api/public/categories/') && config.url.endsWith('/cours') ? { ues: [] }
        : { courses, global: 46, max_level: 2 },
    status: 200, statusText: 'OK', headers: {}, config,
});

const pages = [
    ['/', 'Accueil', 'Page principale'],
    ['/dashboard', 'Tableau de bord', 'Espace étudiant'],
    ['/mes-cours', 'Mes cours et semestres', 'Parcours et matières'],
    ['/progression', 'Ma progression', 'Résultats et suivi'],
    ['/revision', 'Révision', 'Chapitre et préparation'],
    ['/quiz', 'Quiz et exercices', 'Choix du mode'],
    ['/fiches', 'Fiches de révision', 'Ressources à consulter'],
    ['/bibliotheque', 'Bibliothèque', 'Documents et cours'],
    ['/session-bts', 'Examens BTS', 'Sujets proposés et anciens'],
    ['/recherche', 'Recherche', 'Trouver une formation'],
];

function PreviewIndex() {
    return <div style={{ minHeight: '100vh', background: '#F6F8FA', fontFamily: 'Inter, sans-serif', color: '#13202B', padding: '64px 20px' }}>
        <div style={{ maxWidth: 960, margin: '0 auto' }}>
            <span style={{ color: '#0E7A4F', fontSize: 13, fontWeight: 800, letterSpacing: 1, textTransform: 'uppercase' }}>INSAM-IA • aperçu local</span>
            <h1 style={{ fontSize: 'clamp(32px, 5vw, 52px)', margin: '12px 0', letterSpacing: '-.04em' }}>Explorer le nouveau design</h1>
            <p style={{ color: '#66727D', fontSize: 16, lineHeight: 1.6, marginBottom: 28 }}>Cet aperçu utilise des données de démonstration pour vérifier l’interface sur ordinateur et téléphone.</p>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: 16 }}>
                {pages.map(([to, title, sub]) => <Link key={to} to={to} style={{ display: 'block', padding: 24, borderRadius: 18, background: '#fff', color: '#13202B', textDecoration: 'none', border: '1px solid #E5EAEE', boxShadow: '0 8px 24px rgba(20,40,60,.05)' }}>
                    <b style={{ display: 'block', fontSize: 18 }}>{title}</b><span style={{ display: 'block', color: '#66727D', marginTop: 7 }}>{sub}</span>
                </Link>)}
            </div>
        </div>
    </div>;
}

createRoot(document.getElementById('app')).render(<HashRouter><AuthProvider><Routes>
    <Route path="/" element={<Landing />} />
    <Route path="/apercu" element={<PreviewIndex />} />
    <Route path="/dashboard" element={<Dashboard />} />
    <Route path="/mes-cours" element={<MesCours />} />
    <Route path="/progression" element={<MaProgression />} />
    <Route path="/revision" element={<Revision />} />
    <Route path="/quiz" element={<QuizHub />} />
    <Route path="/fiches" element={<Fiches />} />
    <Route path="/bibliotheque" element={<Bibliotheque />} />
    <Route path="/session-bts" element={<SessionBts />} />
    <Route path="/session-bts/sujets" element={<SessionBtsSujets />} />
    <Route path="/recherche" element={<><Navbar /><Search /></>} />
    <Route path="*" element={<Navigate to="/" replace />} />
</Routes></AuthProvider></HashRouter>);
