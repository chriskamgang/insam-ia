import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import api from '../api';
import { AppShell, AppTitle, Box, SearchInput, K, fileUrl, formatSize } from '../components/v2/app';

// Session Examen BTS (maquettes de Shalom, 27/11/2026).
export function SessionBts() {
    const navigate = useNavigate();
    return (
        <AppShell>
            <AppTitle title="" back />
            <div style={{ textAlign: 'center', marginTop: -6 }}>
                <i className="fas fa-trophy" style={{ fontSize: 56, color: K.gold, filter: 'drop-shadow(0 6px 10px rgba(242,181,24,.35))' }} />
                <h1 style={{ margin: '10px 0 4px', fontSize: 24, fontWeight: 800 }}>Session Examen BTS</h1>
                <p style={{ margin: 0, color: K.muted, fontSize: 14 }}>Entraînez-vous comme à l'examen</p>
            </div>

            <div style={{ display: 'grid', gap: 14, marginTop: 22 }}>
                <button onClick={() => navigate('/session-bts/sujets?tab=proposes')} style={card(K.navy, '#fff')}>
                    <span style={ico('rgba(255,255,255,.14)')}><i className="fas fa-file-lines" style={{ fontSize: 26, color: '#fff' }} /></span>
                    <span style={{ flex: 1 }}>
                        <b style={{ display: 'block', fontSize: 18 }}>Sujets Proposés BTS</b>
                        <span style={{ fontSize: 13, opacity: .85 }}>Des sujets soigneusement sélectionnés, avec corrigés</span>
                    </span>
                    <i className="fas fa-chevron-right" />
                </button>
                <button onClick={() => navigate('/session-bts/sujets?tab=anciens')} style={card('linear-gradient(135deg, #F7C64A, #EBA825)', K.text)}>
                    <span style={ico('rgba(90,60,0,.85)')}><i className="fas fa-clipboard-list" style={{ fontSize: 24, color: '#F7C64A' }} /></span>
                    <span style={{ flex: 1 }}>
                        <b style={{ display: 'block', fontSize: 18 }}>Anciens BTS</b>
                        <span style={{ fontSize: 13 }}>Retrouvez les véritables épreuves passées</span>
                    </span>
                    <i className="fas fa-chevron-right" />
                </button>
            </div>

            <div style={{ display: 'flex', justifyContent: 'center', gap: 6, margin: '18px 0' }}>
                {[0, 1, 2, 3].map(i => <span key={i} style={{ width: i === 1 ? 22 : 7, height: 7, borderRadius: 7, background: i === 1 ? K.green : '#CBD5DC' }} />)}
            </div>

            <Box style={{ display: 'flex', alignItems: 'center', gap: 14, padding: 16, background: '#FFF6E5', borderColor: '#F8E2B5' }}>
                <i className="fas fa-trophy" style={{ fontSize: 28, color: K.gold }} />
                <b style={{ fontSize: 15 }}>Préparez-vous sereinement !</b>
            </Box>

            <div style={{ textAlign: 'center', marginTop: 22, fontSize: 64, color: '#2F64C9', lineHeight: 1 }}>
                <i className="fas fa-seedling" style={{ fontSize: 30, color: '#5DBB8A', marginRight: 8 }} />
                <i className="fas fa-book" />
                <i className="fas fa-seedling" style={{ fontSize: 30, color: '#5DBB8A', marginLeft: 8, transform: 'scaleX(-1)' }} />
            </div>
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

            <div style={{ display: 'grid', gap: 10, marginTop: 12 }}>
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
