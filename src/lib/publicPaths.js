// Routes publiques de l'application — accessibles sans authentification Base44.
// Les clients y accèdent via un lien direct (formulaire public, magic link e-mail).
// Cette liste est utilisée à la fois par App.jsx (routage) et AuthContext.jsx
// (pour ne pas déclencher d'erreur d'authentification sur ces chemins).
export const PUBLIC_PATHS = new Set([
  '/',
  '/portail',
  '/connexion',
  '/maintenance/acces',
  '/maintenance/client',
  '/maintenance/nouveau-ticket',
  '/maintenance/nouveau-recettage',
  '/maintenance/ticket',
]);

export const isPublicPath = (pathname) => {
  if (!pathname) return false;
  if (PUBLIC_PATHS.has(pathname)) return true;
  // Chaque projet client a sa propre URL : /portail/<token>
  if (pathname.startsWith('/portail/')) return true;
  return false;
};