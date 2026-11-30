import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import api from '../api';
import { AppShell, AppTitle, Box, SearchInput, K, fileUrl, formatSize } from '../components/v2/app';

// Session Examen BTS (maquettes de Shalom, 27/11/2026).
export function SessionBts() {
    const navigate = useNavigate();
    return (
        <AppShell>
            <style>{`
                .bts-hero { display: flex; align-items: center; justify-content: space-between; gap: 28px; padding: 34px 38px; border-radius: 24px; color: #fff; background: radial-gradient(circle at 90% 20%, rgba(255,255,255,.16), transparent 35%), linear-gradient(120deg, ${K.navy}, #0E7A4F); box-shadow: 0 18px 36px rgba(20,40,75,.14); }
                .bts-hero h1 { margin: 8px 0 10px; font-size: clamp(28px, 4vw, 40px); line-height: 1.1; letter-spacing: -.04em; }
                .bts-hero p { margin: 0; color: rgba(255,255,255,.85); font-size: 15px; line-height: 1.6; }
                .bts-hero-icon { width: 106px; height: 106px; flex-shrink: 0; display: grid; place-items: center; border-radius: 26px; background: rgba(255,255,255,.13); color: ${K.gold}; font-size: 52px; }
                .bts-choice { min-height: 150px; }
                .bts-choice:hover { transform: translateY(-3px); box-shadow: 0 16px 32px rgba(20,40,75,.20) !important; }
                @media (max-width: 860px) { .bts-hero { padding: 26px 22px; } .bts-hero-icon { width: 70px; height: 70px; font-size: 34px; border-radius: 18px; } .bts-choice { min-height: 0; } }
                @media (max-width: 600px) { .bts-hero { display: block; } .bts-hero-icon { display: none; } }
            `}</style>
            <AppTitle title="Préparation aux examens" sub="Entraînez-vous avec des sujets adaptés à votre parcours" />
            <div className="bts-hero">
                <div>
                    <span style={{ fontSize: 12, fontWeight: 800, letterSpacing: 1.2, textTransform: 'uppercase', color: '#BDEBD6' }}>Session BTS</span>
                    <h1>Prêt pour le jour J ?</h1>
                    <p>Choisissez des sujets proposés ou entraînez-vous sur les épreuves des années précédentes.</p>
                </div>
                <span className="bts-hero-icon"><i className="fas fa-trophy" /></span>
            </div>

            <div className="student-grid" style={{ marginTop: 28 }}>
                <button className="bts-choice" onClick={() => navigate('/session-bts/sujets?tab=proposes')} style={card(K.navy, '#fff')}>
                    <span style={ico('rgba(255,255,255,.14)')}><i className="fas fa-file-lines" style={{ fontSize: 26, color: '#fff' }} /></span>
                    <span style={{ flex: 1 }}>
                        <b style={{ display: 'block', fontSize: 18 }}>Sujets Proposés BTS</b>
                        <span style={{ fontSize: 13, opacity: .85 }}>Des sujets soigneusement sélectionnés, avec corrigés</span>
                    </span>
                    <i className="fas fa-chevron-right" />
                </button>
                <button className="bts-choice" onClick={() => navigate('/session-bts/sujets?tab=anciens')} style={card('linear-gradient(135deg, #F7C64A, #EBA825)', K.text)}>
                    <span style={ico('rgba(90,60,0,.85)')}><i className="fas fa-clipboard-list" style={{ fontSize: 24, color: '#F7C64A' }} /></span>
                    <span style={{ flex: 1 }}>
                        <b style={{ display: 'block', fontSize: 18 }}>Anciens BTS</b>
                        <span style={{ fontSize: 13 }}>Retrouvez les véritables épreuves passées</span>
                    </span>
                    <i className="fas fa-chevron-right" />
                </button>
            </div>

            <Box style={{ display: 'flex', alignItems: 'center', gap: 14, padding: 20, marginTop: 22, background: '#FFF9EC', borderColor: '#F8E2B5' }}>
                <i className="fas fa-circle-info" style={{ fontSize: 22, color: '#B97400' }} />
                <span style={{ fontSize: 14, lineHeight: 1.5, color: K.text }}>Consultez les sujets et leurs corrigés pour préparer chaque épreuve à votre rythme.</span>
            </Box>
        </AppShell>
    );
}

const card = (bg, color) => ({
    display: 'flex', alignItems: 'center', gap: 14, width: '100%', padding: '20px 18px', borderRadius: 18, border: 0, cursor: 'pointer',
    background: bg, color, textAlign: 'left', boxShadow: '0 10px 24px rgba(20,40,75,.18)',
});
const ico = (bg) => ({ width: 54, height: 54, borderRadius: 14, background: bg, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 });

/** Liste des sujets : onglets Sujets proposes / Anciens BTS, recherche, telechargement. */
export function SessionBtsSujets() {
    const [params, setParams] = useSearchParams();
    const tab = params.get('tab') === 'anciens' ? 'anciens' : 'proposes';
    const [q, setQ] = useState('');
    const [list, setList] = useState(null);

    useEffect(() => {
        setList(null);
        const t = setTimeout(() => {
            api.get('/api/academic/sujets', { params: { tab, q: q || undefined } })
                .then(r => setList(r.data.sujets || [])).catch(() => setList([]));
        }, q ? 300 : 0);
        return () => clearTimeout(t);
    }, [tab, q]);

    return (
        <AppShell>
            <AppTitle title="Session Examen BTS" sub="Accédez aux épreuves" />
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, padding: 4, borderRadius: 14, background: '#EDF1F4' }}>
                {[['proposes', 'Sujets proposés'], ['anciens', 'Anciens BTS']].map(([k, l]) => (
                    <button key={k} onClick={() => setParams({ tab: k })} style={{
                        height: 42, borderRadius: 11, border: 0, cursor: 'pointer', fontWeight: 700, fontSize: 14,
                        background: tab === k ? K.green : 'transparent', color: tab === k ? '#fff' : K.text,
                    }}>{l}</button>
                ))}
            </div>
            <div style={{ marginTop: 12 }}><SearchInput placeholder="Rechercher un sujet..." value={q} onChange={setQ} /></div>

            <div className="student-grid" style={{ marginTop: 20 }}>
                {!list && <div style={{ textAlign: 'center', color: K.muted, padding: 30 }}><i className="fas fa-spinner fa-spin" /> Chargement…</div>}
                {list && !list.length && (
                    <div style={{ textAlign: 'center', color: K.muted, padding: 30 }}>
                        Aucun sujet {tab === 'proposes' ? 'proposé' : 'disponible'} pour votre spécialité.
                        <div style={{ marginTop: 8 }}><Link to="/inscription-academique" style={{ color: K.green, fontWeight: 700 }}>Vérifier mon parcours</Link></div>
                    </div>
                )}
                {list?.map(s => (
                    <Box key={s.id} style={{ display: 'flex', alignItems: 'center', gap: 14, padding: 14 }}>
                        <span style={{ width: 40, height: 46, borderRadius: 8, background: '#FDECEC', color: K.red, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22, flexShrink: 0 }}>
                            <i className="fas fa-file-pdf" />
                        </span>
                        <span style={{ flex: 1, minWidth: 0 }}>
                            <b style={{ display: 'block', fontSize: 14.5, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{s.matiere || s.title}</b>
                            <span style={{ fontSize: 12.5, color: K.muted }}>
                                {tab === 'proposes' ? 'Sujet proposé' : 'Ancien sujet'} – BTS{s.annee ? ` ${s.annee}` : ''}{s.is_corrected ? ' • Corrigé' : ''}
                            </span>
                            {s.matiere && <span style={{ display: 'block', fontSize: 11.5, color: K.muted, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{s.title}</span>}
                        </span>
                        {s.correction_path && !s.correction_path.endsWith('.md') && (
                            <a href={fileUrl(s.correction_path)} target="_blank" rel="noreferrer" title="Voir le corrigé" style={{ color: K.green, fontSize: 17, padding: 4 }}>
                                <i className="fas fa-circle-check" />
                            </a>
                        )}
                        <a href={fileUrl(s.file_path)} target="_blank" rel="noreferrer" title={`Ouvrir le sujet (${formatSize(s.size)})`} style={{ color: K.text, fontSize: 18, padding: 4 }}>
                            <i className="fas fa-download" />
                        </a>
                    </Box>
                ))}
            </div>
        </AppShell>
    );
}
