// Every word the world says lives here: ECHO's lines, chapter goals, prompts and big titles.
// Edit this file to change the story. Nothing in it touches Three.js, so it is safe to tweak.
//
// The arc, in one paragraph:
//   2026. A park, a rover, a terminal that blinks. Touch it and ECHO wakes up: the archive of
//   humanity's achievements, built in 2044, speaking from 2046. Something is erasing it. The
//   park jumps twenty years ahead; six memories float in the city, fading. The visitor carries
//   them to a shuttle, flies back to 2026 and drops them in the Museum, where nothing fades.
//   Every object the visitor inspects is one ECHO remembers again. All 25: the archive is whole,
//   and an empty pedestal waits for the next achievement.

// ---------- Chapters: what the objective pill shows ----------
// `goal` may be a function of the progress numbers computed in guide.js.
export const CHAPTERS = {
  arrival: { n: 1, title: 'Le parc · 2026', goal: ({ near }) => (near ? 'Toucher la borne' : 'Suivre le chemin') },
  signal: { n: 2, title: 'La ville · 2046', goal: ({ left }) => (left === 1 ? 'Trouver le dernier souvenir, caché' : 'Récupérer les souvenirs') },
  shuttle: { n: 3, title: 'Le départ', goal: () => 'Embarquer dans la navette' },
  museum: { n: 4, title: 'Le musée · 2026', goal: () => 'Déposer les souvenirs dans le hall' },
  exhibits: { n: 5, title: 'Les ailes', goal: () => 'Inspecter les réussites' },
  finale: { n: 6, title: 'L’archive est complète', goal: () => 'Proposer la prochaine réussite' },
};

// ---------- ECHO ----------
export const ECHO = {
  // Chapter 1: the park
  deviceNear: '…signal… Tu m’entends ? Approche. Touche la borne.',
  wake: [
    'Ça marche. Je m’appelle ECHO.',
    'Je suis l’archive des réussites humaines. Enfin, je le serai, en 2046.',
    'Tiens-toi bien. Je te montre.',
  ],

  // Chapter 2: 2046
  afterShift: [
    'Ton parc, vingt ans plus tard.',
    'En 2044, on a rangé toutes les découvertes humaines au même endroit : en moi.',
    'Depuis quelques semaines, quelque chose les efface. Une par une.',
    'Il en reste six dans la ville. Suis les colonnes de lumière et roule dessus.',
  ],
  shard: (hint, ex, n, total) => `« ${hint} » ${ex.title}, ${ex.year}. ${n} sur ${total}.`,
  shardFirst: 'Je l’ai. Il tient tant qu’il reste près de toi.',
  shardHidden: 'Il en manque un. Pas de colonne pour celui-là : cherche à l’ouest, derrière les tours.',
  shardAll: 'Les six. Ici, ils ne tiendront pas. En 2026, un musée les gardera. La navette est au nord.',
  hint: (left) =>
    left > 1 ? `Encore ${left} souvenirs. Suis les colonnes de lumière.`
      : left === 1 ? 'Le dernier se cache à l’ouest, derrière les tours. Sans colonne de lumière.'
        : 'Tout est là. La navette attend au nord.',

  // Chapter 3: the shuttle
  shipFar: 'La navette. Monte par la rampe, devant.',
  boardEmpty: 'On part sans les souvenirs ? Ils ne tiendront pas longtemps ici. C’est toi qui vois.',
  boardMuseum: ['Accroche-toi.', 'Cap sur 2026. Le musée des réussites de l’Humanité.'],
  midFlight: 'En 2026, ces découvertes sont encore toutes neuves. Personne ne peut les effacer.',
  boardFuture: 'Retour en 2046.',
  landFuture: (left) => (left ? `${left === 1 ? 'Un souvenir attend' : `${left} souvenirs attendent`} encore dans la ville.` : 'La ville est calme. Il n’y a plus rien à sauver ici.'),

  // Chapter 4: the museum
  landMuseum: (carried) => [
    'Le Musée des réussites de l’Humanité.',
    carried ? 'Le hall est droit devant. Les souvenirs savent où aller.' : 'Le hall est droit devant. Six ailes en partent, une par famille de découvertes.',
  ],
  deposit: (n) => (n > 1 ? 'Regarde. Chacun retrouve sa vitrine.' : 'Il retrouve sa vitrine.'),
  afterDeposit: 'Six ailes partent du hall. Inspecte les objets : tout ce que tu regardes, je m’en souviens.',

  // Chapter 5: the wings
  firstInspect: 'Fais-le tourner. Tout ce que tu regardes, je le garde.',
  milestone: { 5: 'Cinq. Des choses que je croyais perdues reviennent.', 12: 'La moitié de l’archive. Continue.', 20: 'Plus que cinq.' },
  allSeen: [
    'Vingt-cinq sur vingt-cinq. L’archive est complète.',
    'Une dernière chose : le socle vide, dans le hall. Il attend la prochaine réussite. La tienne, peut-être.',
  ],

  // The Discovery Wheel (side attraction in the hall)
  wheelFar: 'La Roue des découvertes. Approche pour la lancer.',
  wheelSpin: 'La roue tourne…',
  quizRight: (ex) => `Exact. ${ex.summary}`,
  quizWrong: (answer, ex) => `Non : ${answer} ${ex.summary}`,
  quizFollow: (room) => `Sa vitrine est dans l’aile ${room.name}. Suis la colonne de lumière.`,

  // Hall extras
  propose: 'Ce socle est vide. Quelle réussite y mettrais-tu ?',
  archivesDoor: 'Ce que tu as vu en 2046, tu l’as oublié. Il te reste un fichier, un lien, et trois flags à retrouver.',

  // Hall kiosks (they open pages of the museum site)
  kioskTimeline: 'Les vingt-cinq réussites, de 2006 à 2046, dans l’ordre.',
  kioskTours: 'Des parcours commentés, salle après salle.',
  kioskDefis: 'Les quatre défis de l’équipe, réunis sur une page.',

  // Arriving from a link on the museum site
  deepRoom: (room) => `L’aile ${room.name}. Les vitrines sont au fond.`,
  deepExhibit: (ex) => `${ex.title}, ${ex.year}. Approche et appuie sur E pour l’inspecter.`,

  // Anywhere
  rim: 'C’est le bord de l’île. Au-delà, il faut voler.',
  tooFar: 'Trop loin. Approche en rover.',
  resumeFuture: (left) => `Te revoilà en 2046. ${ECHO.hint(left)}`,
  resumeMuseum: 'Te revoilà au musée. Le hall est droit devant.',
};

// ---------- Big titles (toast) ----------
export const TITLES = {
  shift: ['2046', 'Vingt ans plus tard'],
  flightToMuseum: ['2026', 'Voyage dans le temps'],
  flightToFuture: ['2046', 'Voyage dans le temps'],
  landMuseum: ['Le Musée', 'Des réussites de l’Humanité'],
  landFuture: ['2046'],
  hall: ['Hall central'],
  wing: (room) => [room.name, 'Aile'],
  newCard: (ex) => [ex.title, 'Nouvelle carte'],
  archiveComplete: ['Archive complète', '25 sur 25'],
};

// ---------- Interaction prompts (next to the E key) ----------
export const PROMPTS = {
  deviceTouch: 'Toucher la borne',
  deviceTalk: 'Parler à ECHO',
  boardMuseum: 'Embarquer dans la navette',
  boardFuture: 'Embarquer pour 2046',
  wheel: 'Lancer la Roue des découvertes',
  propose: 'Proposer une réussite',
  credits: 'Lire les crédits des modèles 3D',
  inspect: (ex) => `Inspecter : ${ex.title}`,
  inspectFar: (ex) => `${ex.title}. Approche pour l’inspecter.`,
  archives: (room) => room.activityLabel,
  project: (p) => `Découvrir : ${p.title}`,
  kioskTimeline: 'Ouvrir la frise chronologique',
  kioskTours: 'Ouvrir les visites guidées',
  kioskDefis: 'Voir les quatre défis',
  projectFar: (p) => `${p.title}. Approche du panneau.`,
};
