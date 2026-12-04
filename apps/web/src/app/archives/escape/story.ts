// Cyber Escape: the words the visitor reads before and while playing.
// The memory fragments revealed by each flag are NOT here: they live server-side in api/check/route.ts.

export const ESCAPE = {
  title: 'Cyber Escape',
  kicker: 'Archives 2046 · dossier corrompu',
  brief: [
    'En 2046, tu as découvert un secret. Un secret important.',
    'Mais le voyage de retour vers 2026 a abîmé ta mémoire : il n’en reste que des images glitchées.',
    'Tu n’es pas revenu les mains vides. Deux choses ont traversé le temps avec toi : un fichier et un lien.',
    'Trois flags sont cachés entre les deux. Chaque flag retrouvé restaure un morceau de ta mémoire. Les trois réunis révèlent la vérité.',
  ],
  rule: 'Pour gagner, il faut résoudre les trois défis.',
  file: {
    name: 'anomaly_2046.img',
    page: 'https://github.com/no-way-home67/Cyber-Escape-Challenge-/blob/main/anomaly_2046.img',
    download: 'https://github.com/no-way-home67/Cyber-Escape-Challenge-/raw/main/anomaly_2046.img',
    note: 'Une image disque rapportée de 2046.',
  },
  link: {
    url: 'https://5e1408579d0a7b507e9f72e5805c9a31.vercel.app/',
    note: 'Un terminal d’accès. Il était ouvert sur ton écran au moment du retour.',
  },
  flagFormat: 'Colle un flag exactement comme tu l’as trouvé.',
  repo: 'https://github.com/no-way-home67/Cyber-Escape-Challenge-',
};
