// The four Nuit de l'Info challenges of team no-way-home67, and where each one lives in the museum.
// The 3D world (public/monde/js/projects.js) uses the same routes: keep both in step.

export type Challenge = {
  id: 'casino' | 'escape' | 'decathlon' | 'mcp';
  title: string;
  tag: string;
  pitch: string;
  /** Where the challenge is played inside the museum site. */
  href: string;
  cta: string;
  /** Room whose page links to it. */
  room: string;
  repo: string;
};

export const CHALLENGES: Challenge[] = [
  {
    id: 'casino',
    title: 'La Roue des découvertes',
    tag: 'Défi Casino · CGI',
    pitch: 'Une roue de casino où l’on ne mise rien : elle tire une salle, pose une question sur une réussite, et chaque réponse rapporte des Chrono Chips et une carte de collection.',
    href: '/casino',
    cta: 'Lancer la roue',
    room: 'sante-vivant',
    repo: 'https://github.com/no-way-home67/nuit-musee/tree/main/apps/web/src/components/casino',
  },
  {
    id: 'escape',
    title: 'Cyber Escape',
    tag: 'Défi Cyber Escape',
    pitch: 'Revenu de 2046 avec la mémoire glitchée, un fichier et un lien : trois flags à retrouver, chacun restaure un fragment de souvenir. Les trois réunis révèlent la vérité.',
    href: '/archives/escape',
    cta: 'Restaurer ta mémoire',
    room: 'archives-2046',
    repo: 'https://github.com/no-way-home67/Cyber-Escape-Challenge-',
  },
  {
    id: 'decathlon',
    title: 'Decathlon Smart Description',
    tag: 'Défi Decathlon',
    pitch: 'Des fiches produit qui s’adaptent au produit et au sportif : niveau de détail, vélo en 3D, accessibilité, avis triés selon le profil, panier et conseils.',
    href: '/sport',
    cta: 'Voir le catalogue',
    room: 'sport',
    repo: 'https://github.com/no-way-home67/decathlon_smart_description',
  },
  {
    id: 'mcp',
    title: 'IA qu’à demander',
    tag: 'Défi MCP',
    pitch: 'Un serveur MCP qui fait visiter le musée à un assistant IA : salles, expositions, visites guidées, voyage dans le temps, et propositions avec confirmation.',
    href: '/defis/ia-qua-demander',
    cta: 'Connecter une IA',
    room: 'ia-numerique',
    repo: 'https://github.com/no-way-home67/ia_qua_demander',
  },
];

export const challengeForRoom = (roomSlug: string) => CHALLENGES.find((c) => c.room === roomSlug);

/** Deep links into the 3D world. */
export const worldLink = {
  room: (slug: string) => `/monde?to=room:${encodeURIComponent(slug)}`,
  exhibit: (slug: string) => `/monde?to=exhibit:${encodeURIComponent(slug)}`,
  home: '/monde',
};
