// Langue de l'interface etudiant (07/12/2026) : anglais pour les etudiants HND (anglophones), francais sinon.
// Usage dans les composants : tr('Texte français', 'English text'). La valeur est synchronisee par LangProvider
// a chaque rendu, donc tout changement de langue re-rend l'application avec les bons textes.
let LANG = 'fr';
export const setUiLang = (l) => { LANG = l === 'en' ? 'en' : 'fr'; };
export const uiLang = () => LANG;
export const isEn = () => LANG === 'en';
export const tr = (fr, en) => (LANG === 'en' && en != null ? en : fr);
/** Etudiant HND : niveau « HND1 », « HND2 »… */
export const isHndUser = (user) => /^HND/i.test(String(user?.niveau || ''));
