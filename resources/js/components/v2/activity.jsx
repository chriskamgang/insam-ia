// Temps passe + points (26/11/2026) : suivi de l'activite et ecran "Tout est pret !".
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import api from '../../api';
import { useAuth } from '../../context/AuthContext';
import { C, GRADIENT } from './ui';
import { tr } from '../../i18n';

const PING_EVERY = 60; // secondes
const IDLE_AFTER = 5 * 60 * 1000; // plus d'activite clavier/souris/tactile -> on arrete de compter

/** Formate une duree : "45 min", "4h20", "12h". */
export function formatDuration(seconds = 0) {
    const m = Math.round((seconds || 0) / 60);
    if (m < 60) return `${m} min`;
    const h = Math.floor(m / 60);
    const r = m % 60;
    return r ? `${h}h${String(r).padStart(2, '0')}` : `${h}h`;
}

/** Statistiques personnelles (temps, points, niveau, badges). */
export function useMyStats() {
    const { user } = useAuth();
    const [stats, setStats] = useState(null);
    const load = useCallback(() => {
        if (!user) return;
        api.get('/api/me/stats').then(r => setStats(r.data?.points && r.data?.time ? r.data : null)).catch(() => {});
    }, [user]);
    useEffect(() => {
        load();
        const onPoints = () => load();
        window.addEventListener('insam:points', onPoints);
        return () => window.removeEventListener('insam:points', onPoints);
    }, [load]);
    return stats;
}

/**
 * A monter une fois (AppRouter). Envoie un signal toutes les 60 s quand l'onglet est
 * visible et que l'etudiant est actif ; affiche la recompense quand les points augmentent.
 */
export function ActivityTracker() {
    const { user } = useAuth();
    const { pathname } = useLocation();
    const lastInput = useRef(Date.now());
    const lastPoints = useRef(null);
    const pathRef = useRef(pathname);
    const [reward, setReward] = useState(null);

    useEffect(() => { pathRef.current = pathname; }, [pathname]);

    useEffect(() => {
        const mark = () => { lastInput.current = Date.now(); };
        ['mousemove', 'keydown', 'touchstart', 'scroll', 'click'].forEach(e => window.addEventListener(e, mark, { passive: true }));
        return () => ['mousemove', 'keydown', 'touchstart', 'scroll', 'click'].forEach(e => window.removeEventListener(e, mark));
    }, []);

    useEffect(() => {
        if (!user) { lastPoints.current = null; return; }
        let stopped = false;

        const ping = (seconds) => {
            api.post('/api/activity/ping', { seconds, path: pathRef.current.slice(0, 190) })
                .then(r => {
                    if (stopped) return;
                    const pts = Number(r.data?.points ?? 0);
                    if (lastPoints.current !== null && pts > lastPoints.current) {
                        setReward(pts - lastPoints.current);
                        window.dispatchEvent(new Event('insam:points'));
                    }
                    lastPoints.current = pts;
                })
                .catch(() => {});
        };

        ping(1); // ouverture : compte la connexion du jour
        const id = setInterval(() => {
            const active = document.visibilityState === 'visible' && Date.now() - lastInput.current < IDLE_AFTER;
            if (active) ping(PING_EVERY);
        }, PING_EVERY * 1000);

        // Points gagnes par une action (quiz, simulation...) : verifies peu apres chaque envoi.
        const recheck = () => setTimeout(() => !stopped && ping(1), 2500);
        window.addEventListener('insam:action', recheck);
        return () => { stopped = true; clearInterval(id); window.removeEventListener('insam:action', recheck); };
    }, [user]);

    if (!reward) return null;
    return <RewardModal points={reward} onClose={() => setReward(null)} />;
}

/** Ecran de la maquette : "Tout est pret ! +N points". */
export function RewardModal({ points, onClose }) {
    return (
        <div onClick={onClose} style={{ position: 'fixed', inset: 0, zIndex: 200, background: 'rgba(10,40,30,.35)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
            <div onClick={e => e.stopPropagation()} style={{ width: '100%', maxWidth: 380, borderRadius: 28, padding: '30px 24px 24px', textAlign: 'center', fontFamily: "'Inter', sans-serif", boxShadow: '0 24px 60px rgba(10,40,30,.25)', background: `radial-gradient(60% 40% at 50% 0%, ${C.mint} 0%, #fff 70%)` }}>
                <div style={{ position: 'relative', width: 96, height: 96, margin: '0 auto' }}>
                    <span style={{ position: 'absolute', inset: 0, borderRadius: '50%', background: GRADIENT, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontSize: 44, boxShadow: '0 12px 26px rgba(12,107,79,.3)' }}>
                        <i className="fas fa-check" />
                    </span>
                </div>
                <h2 style={{ fontSize: 26, fontWeight: 800, margin: '20px 0 6px', color: C.text }}>{tr('Tout est prêt !', 'All done!')}</h2>
                <p style={{ margin: 0, color: C.muted, fontSize: 15 }}>{tr("Vous avez terminé cette étape d'apprentissage.", 'You have completed this learning step.')}</p>
                <div style={{ margin: '20px 0', padding: '16px', borderRadius: 20, background: C.mint }}>
                    <i className="fas fa-trophy" style={{ color: '#E0A800', fontSize: 28 }} />
                    <div style={{ fontSize: 26, fontWeight: 800, color: C.text, marginTop: 6 }}>+{points} {tr('points', 'points')}</div>
                    <div style={{ fontSize: 13, color: C.muted }}>{tr('pour vos efforts', 'for your efforts')}</div>
                </div>
                <button onClick={onClose} style={{ width: '100%', height: 50, borderRadius: 16, border: 0, background: GRADIENT, color: '#fff', fontWeight: 700, fontSize: 16, cursor: 'pointer' }}>
                    {tr('Continuer', 'Continue')} <i className="fas fa-arrow-right" />
                </button>
                <Link to="/progression" onClick={onClose} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 48, marginTop: 10, borderRadius: 16, border: `1.5px solid ${C.green700}`, color: C.green700, fontWeight: 700, textDecoration: 'none' }}>
                    {tr('Voir mes résultats', 'View my results')}
                </Link>
            </div>
        </div>
    );
}

/** Carte niveau + points + badges (utilisee par Mes resultats et le Profil). */
export function PointsPanel({ stats }) {
    const p = stats?.points;
    if (!p) return null;
    const lvl = p.level || {};
    return (
        <div style={{ background: '#fff', borderRadius: 22, border: `1px solid ${C.line}`, boxShadow: '0 8px 24px rgba(20,60,50,.07)', padding: 18 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                <span style={{ width: 54, height: 54, borderRadius: 16, background: GRADIENT, color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 24 }}>
                    <i className={`fas ${lvl.icon || 'fa-seedling'}`} />
                </span>
                <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 13, color: C.muted }}>{tr('Niveau', 'Level')}</div>
                    <div style={{ fontSize: 20, fontWeight: 800, color: C.text }}>{lvl.name}</div>
                </div>
                <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: 24, fontWeight: 800, color: C.green700 }}>{p.total}</div>
                    <div style={{ fontSize: 12, color: C.muted }}>{tr('points', 'points')}</div>
                </div>
            </div>
            <div style={{ height: 8, borderRadius: 8, background: '#EEF3F1', marginTop: 14, overflow: 'hidden' }}>
                <div style={{ width: `${lvl.progress ?? 0}%`, height: '100%', background: GRADIENT }} />
            </div>
            <div style={{ fontSize: 12.5, color: C.muted, marginTop: 6 }}>
                {lvl.next_name ? tr(`Encore ${Math.max(0, lvl.next_at - p.total)} points pour atteindre « ${lvl.next_name} »`, `${Math.max(0, lvl.next_at - p.total)} more points to reach “${lvl.next_name}”`) : tr('Niveau maximum atteint 🎉', 'Maximum level reached 🎉')}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(92px, 1fr))', gap: 10, marginTop: 16 }}>
                {(p.badges || []).map(b => (
                    <div key={b.key} title={b.unlocked ? tr('Débloqué', 'Unlocked') : `${b.progress}/${b.goal}`} style={{ textAlign: 'center', padding: '10px 6px', borderRadius: 16, background: b.unlocked ? C.mint : '#F4F6F5', opacity: b.unlocked ? 1 : .55 }}>
                        <i className={`fas ${b.icon}`} style={{ fontSize: 20, color: b.unlocked ? C.green700 : '#9AA5A2' }} />
                        <div style={{ fontSize: 11.5, fontWeight: 600, marginTop: 6, color: C.text, lineHeight: 1.25 }}>{b.label}</div>
                        {!b.unlocked && <div style={{ fontSize: 11, color: C.muted }}>{b.progress}/{b.goal}</div>}
                    </div>
                ))}
            </div>
        </div>
    );
}
