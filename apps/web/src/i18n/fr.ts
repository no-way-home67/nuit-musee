import type { Level } from "@nuit-musee/engine";

/** All French UI text in one place (CLAUDE.md conventions). Exhibit text lives in src/content. */
export const fr = {
  brand: "MuséOdds",
  tagline: "Misez sur ce que vous savez.",
  museumName: "Le musée des succès de l'Humanité",
  span: "2006 → 2046",
  skipLink: "Aller au contenu",

  nav: {
    label: "Navigation principale",
    visit: "Le musée",
    textPlan: "Plan en texte",
    timeline: "La frise",
    settings: "Réglages",
    home: "Accueil du musée",
  },

  wallet: {
    bank: "Banque",
    pot: "Pot",
    chips: "jetons",
    fakeMoney: "Jetons fictifs : jamais d'argent réel.",
  },

  motionToggle: {
    on: "Animations : activées",
    off: "Animations : en pause",
  },

  hero: {
    pin: "Nuit de l'Info 2026 · Sujet 1",
    storyLines: [
      "Nous sommes en 2046. Vous voyagez dans le temps…",
      "… et vos souvenirs commencent à s'effacer.",
      "Ce musée garde quarante ans de réussites de l'Humanité.",
      "Mémo, votre guide venu du futur, vous attend à l'entrée de l'aile Santé.",
    ],
  },

  visit3d: {
    title: "Visite 3D",
    pageTitle: "Visite 3D de l'aile Santé",
    intro:
      "Promenez-vous dans l'aile Santé. Glissez pour regarder, cliquez au sol pour marcher, cliquez une œuvre pour vous en approcher.",
    enter: "Entrer dans le musée 3D",
    help: "Glisser : regarder · Clic au sol : marcher · Clic sur une œuvre : s'approcher · Molette ou ZQSD / WASD : avancer",
    hall: "Vous êtes ici",
    works: "Aller à une œuvre",
    halls: "Aller à une salle",
    close: "Fermer",
    listen: "Écouter",
    stopListening: "Arrêter la lecture",
    statue: "Hygie, déesse grecque de la santé, gardienne du musée",
    installation: "Installation : 1 000 visiteurs passent un test",
    noWebgl:
      "Votre navigateur n'affiche pas la 3D. Toutes les œuvres restent accessibles dans le plan en texte de la page d'accueil.",
    textAlternative: "La visite 3D est une option : chaque œuvre est aussi présentée en texte sur ce site.",
  },

  galerie: {
    metaTitle: "Le musée en 3D",
    metaDescription:
      "Visitez à pied le musée MuséOdds : six ailes, une par grande idée du projet. Tout est aussi proposé en texte et au clavier.",
    pageTitle: "Le musée en 3D",
    canvasLabel:
      "Visite 3D du musée. Cliquez dans la scène puis marchez avec Z Q S D ou les flèches. Le menu « Aller à » et le plan en texte donnent accès à tout, sans la 3D.",
    skipTo: "Passer la visite 3D et lire le plan du musée",
    textPlan: {
      title: "Le musée, en texte",
      intro:
        "La même visite sans la 3D : les six ailes, ce que chacune met en avant, et les liens vers leur contenu. Tout y est lisible au clavier et avec un lecteur d'écran.",
    },
    loading: "Les salles s'allument…",
    noWebgl: "Votre navigateur n'affiche pas la 3D. Le plan en texte ci-dessous donne accès à tout le musée.",

    intro: {
      kicker: "Nuit de l'Info 2026 · Défi CGI",
      lead: "Visitez à pied quarante ans de réussites de l'Humanité. Six ailes, une par grande idée de ce projet.",
      points: [
        "Glissez pour regarder, cliquez au sol pour marcher.",
        "Cliquez les losanges dorés : chaque œuvre s'ouvre en texte.",
        "Tout se fait aussi au clavier, ou en lisant le plan en texte.",
      ],
      enter: "Entrer dans le musée",
      tour: "Visite guidée des six ailes",
      textPlan: "Lire le plan en texte",
    },

    help: "Glisser : regarder · Clic au sol : marcher · Clic sur un losange doré : s'approcher · ZQSD, flèches ou molette : avancer · Échap : fermer",
    you: "Vous êtes ici",
    rooms: { hall: "Hall d'accueil", gallery: "Grande galerie" },

    menu: {
      go: "Aller à…",
      plan: "Plan en texte",
      hall: "Hall d'accueil",
      wings: "Les six ailes",
      works: "Œuvres et installations",
    },

    tour: {
      start: "Visite guidée",
      stop: "Arrêter la visite",
      previous: "Aile précédente",
      next: "Aile suivante",
      step: (n: number, total: number) => `Aile ${n} sur ${total}`,
      end: "Fin de la visite guidée",
    },

    hint: {
      work: "Cliquer pour s'approcher et lire",
      chip: "Un jeton perdu : cliquer pour le ramasser",
    },

    map: { label: "Plan du musée", you: "Vous", goTo: (name: string) => `Aller à : ${name}` },

    panel: {
      close: "Fermer",
      listen: "Écouter",
      stopListening: "Arrêter la lecture",
      openWork: "Visiter l'œuvre",
      playTable: "Jouer la Table",
      sitAtTable: "S'asseoir à la Table",
      seeTimeline: "Voir la frise complète",
      allSettings: "Ouvrir les réglages",
      medicalWing3d: "Parcours 3D détaillé de l'aile Santé",
      startTour: "Commencer la visite guidée",
      pickWork: "Choisir une œuvre",
      inThisWing: "Dans cette aile",
      projectPart: "Ce que cette aile met en avant",
      fixedLabel: "Étiquette fixe, écrite par l'équipe",
    },

    stations: {
      hygie: "La Victoire de Samothrace, gardienne du musée",
      finale: "2046 et les ailes à venir",
      santeHero: "L'hélice de l'aile Santé",
      tableHero: "La Table de jeu",
      tableChips: "Les jetons de confiance",
      tableWheel: "La roue de la confiance",
      tableVault: "La salle des coffres",
      chiffresHero: "Le mur des 1 000 visiteurs",
      chiffresTest: "La console du test",
      friseHero: "Le portail de 2026",
      futurHero: "L'enseigne du futur imaginé",
      accesHero: "Aa : un texte qui s'adapte",
      accesBraille: "« MUSÉE » en braille",
      accesKeys: "Le clavier suffit",
      accesCalm: "L'interrupteur du mode calme",
    },

    lobby: {
      title: "Bienvenue au musée",
      lead: "La Victoire de Samothrace, statue grecque de Niké, déesse de la victoire, accueille les visiteurs. L'original, sculpté vers 190 avant notre ère, est au Louvre ; celle-ci est un modèle 3D en libre accès.",
      controls: "Comment se déplacer",
      plaque: "Victoire de Samothrace",
    },

    finale: {
      sign: "Fin de la grande galerie · le futur commence ici",
      title: "2046 et les ailes à venir",
      text: "Cette nuit, le musée construit six ailes : une par grande idée du projet. Les autres quartiers de l'île ouvriront plus tard.",
      comingSoon: "Bientôt",
    },

    chips: {
      title: "Les jetons de confiance",
      lead: "À chaque question, vous répondez puis vous misez des jetons sur votre confiance : 55 %, 70 %, 85 % ou 95 %.",
      rule: "La règle de calcul récompense l'honnêteté : annoncer sa vraie confiance rapporte le plus. Miser « tout » sur une réponse incertaine coûte cher. Les jetons sont fictifs.",
      levels: "Les niveaux de confiance",
    },
    vault: {
      title: "La salle des coffres : encaisser ou doubler",
      lead: "Une Table réussie vous laisse deux choix.",
      cash: "Encaisser : le pot passe dans votre banque, à l'abri.",
      double: "Doubler : le pot reste en jeu pour défier la Table suivante.",
    },
    ethics: {
      title: "Aucun argent réel, jamais",
      lead: "Le casino est un style de quiz, pas le musée entier.",
      calm: "Le mode calme transforme la Table en quiz simple : pas de jetons, pas de casino.",
    },

    fiction: {
      title: "Futur imaginé — œuvre de fiction",
      lead: "L'aile du Futur imaginé montre des œuvres de 2027 à 2046. Elles sont écrites par l'équipe, jamais par une IA.",
    },
    frise: {
      title: "La frise 2006 → 2046",
      lead: "Toutes les œuvres sont rangées sur une seule frise, avec le portail de 2026 au milieu.",
    },
    access: {
      title: "Un musée pour tous",
      lead: "Cette aile est le thème du défi : l'ergonomie et l'accessibilité. Essayez les réglages, ils s'appliquent à tout le site.",
      settings: "Vos réglages",
    },
    installation: {
      title: "Installation : 1 000 visiteurs passent un test",
      lead: "Choisissez la proportion de malades : le mur de points, derrière vous, change avec votre choix.",
    },

    wings: {
      sante: {
        kicker: "Aile 1",
        name: "Aile Santé",
        part: "Le musée médical",
        tagline: "Vaccins, gènes réparés : des réussites réelles et sourcées.",
        body: "C'est le cœur du projet. Cinq œuvres réelles, de 2006 à 2023, chacune avec ses sources et trois profondeurs de visite : express, curieuse, experte. Le texte de chaque œuvre est écrit à partir de sources citées, jamais inventé par l'IA.",
        bullets: [
          "5 œuvres réelles, de 2006 à 2023",
          "3 profondeurs de visite par œuvre",
          "Sources citées sur chaque cartel",
          "Contenu éducatif, jamais un avis médical",
        ],
        notice: "Réel et sourcé",
      },
      table: {
        kicker: "Aile 2",
        name: "La Table",
        part: "Le quiz façon casino",
        tagline: "Misez votre confiance, pas de l'argent.",
        body: "Chaque œuvre se termine par une Table : vous répondez, puis vous misez des jetons de confiance. C'est le style de quiz du projet, avec un mode calme pour ceux qui n'en veulent pas.",
        bullets: [
          "Jetons de confiance : l'honnêteté rapporte le plus",
          "Encaisser ou doubler, sans jamais tout perdre",
          "Jamais d'argent réel, jamais d'achat",
          "Mode calme : un quiz simple, sans casino",
        ],
        vaultSign: "SALLE DES COFFRES",
        promisesTitle: "Nos promesses",
      },
      chiffres: {
        kicker: "Aile 3",
        name: "Aile des Chiffres",
        part: "Lire les chiffres de la santé",
        tagline: "1 000 visiteurs fictifs passent un test.",
        body: "Une installation interactive : un test repère 90 % des malades mais se trompe chez 9 % des bien-portants. Combien de tests positifs sont de vraies maladies ? Tous les nombres sont calculés par le moteur du musée, jamais écrits à la main.",
        bullets: [
          "1 000 points, un par visiteur fictif",
          "Les nombres sont calculés par le moteur",
          "Un tableau de données double le mur de points",
          "Cas fictif : aucune donnée réelle",
        ],
        gate: "PORTIQUE DE TEST",
        consoleTitle: "Le test",
        consoleSick: "des malades repérés",
        consoleHealthy: "de fausses alertes",
        posterTitle: "Le cas",
        lessonTitle: "Ce qu'on retient",
      },
      frise: {
        kicker: "Aile 4",
        name: "La Frise",
        part: "Quarante ans, d'un regard",
        tagline: "2006 → 2046 : le réel à gauche, l'imaginé à droite.",
        body: "Toutes les œuvres sont placées sur une frise unique. À gauche de 2026, des réussites réelles et sourcées ; à droite, des futurs imaginés, toujours signalés comme fiction. Chaque œuvre est une porte vers son cartel.",
        bullets: [
          "7 œuvres sur 40 ans",
          "2026 sépare le réel de l'imaginé",
          "Une version tableau pour les lecteurs d'écran",
          "Fiction toujours signalée, jamais cachée",
        ],
        portal: "2026 · le portail",
        fictionNote: "Écrites par l'équipe à partir d'idées réelles. Elles ne sont jamais présentées comme des faits.",
      },
      futur: {
        kicker: "Aile 5",
        name: "Futur imaginé",
        part: "Les œuvres de fiction, 2027–2046",
        tagline: "Futur imaginé — œuvre de fiction.",
        body: "Une bague sentinelle, un cœur imprimé : ces œuvres partent d'idées réelles mais ne sont jamais présentées comme vraies. Elles ne contiennent ni dosage, ni traitement, ni conseil, et portent toujours la même étiquette fixe, écrite par l'équipe.",
        bullets: [
          "Étiquette fixe, jamais générée par une IA",
          "Jamais masquée, même en mode calme",
          "Aucun dosage, traitement ou conseil",
          "Des questions ouvertes plutôt que des promesses",
        ],
        rulesTitle: "Ce que ces œuvres ne sont pas",
        rules: [
          "Jamais présentées comme réelles",
          "Jamais un dosage ni un traitement",
          "Jamais un conseil médical",
          "Jamais écrites par une IA",
        ],
        basedOnTitle: "D'où viennent-elles ?",
        basedOn: "Chaque fiction part d'un concept réel (ligne de base personnelle, bio-impression) et pose des questions ouvertes.",
      },
      acces: {
        kicker: "Aile 6",
        name: "Accessibilité",
        part: "Un musée pour tous",
        tagline: "Clavier, mode calme, texte lisible, mouvement réduit.",
        body: "C'est le thème du défi : l'ergonomie et l'accessibilité. Le musée vise le niveau WCAG 2.2 AA : tout fonctionne au clavier, chaque image a son équivalent texte, les animations se réduisent, le texte s'agrandit. Les réglages de cette aile s'appliquent à tout le site.",
        bullets: [
          "Tout fonctionne au clavier, focus toujours visible",
          "Chaque visuel a un équivalent texte",
          "Animations réduites, aucun clignotement, son coupé",
          "Texte agrandi, thème clair ou sombre, mode calme",
        ],
        aaCaption: "Texte lisible et redimensionnable",
        brailleCaption: "« MUSÉE » en braille",
        calmSign: "MODE CALME",
        calmOff: "Casino",
        calmOn: "Calme",
        checksTitle: "Notre liste d'accessibilité",
        checks: [
          "Visée WCAG 2.2 AA",
          "Tout au clavier",
          "Mouvement réduit respecté",
          "Contraste d'au moins 4,5 : 1",
          "Cibles tactiles de 44 px",
          "Son coupé par défaut",
          "Aucun chronomètre",
          "Équivalent texte pour chaque visuel",
        ],
        contrastTitle: "Contraste",
        contrast: "Chaque couple texte et fond vise au moins 4,5 : 1. La couleur ne porte jamais seule une information.",
      },
    },
  },

  science: {
    title: "L'explication en 8 bits",
    pause: "Mettre l'animation en pause",
    play: "Lire l'animation",
    replay: "Revoir depuis le début",
    captions: {
      immune:
        "Le vaccin montre un morceau inoffensif du microbe ; une cellule immunitaire l'apprend, puis lance des anticorps qui s'accrochent au vrai virus.",
      shell:
        "On retire le matériel génétique du virus : il reste une coquille vide, incapable d'infecter, que les anticorps apprennent quand même à reconnaître.",
      chrono: "Un sablier et une frise de 2006 à 2046 : à vous de situer l'œuvre dans le temps.",
      mrna:
        "L'ARN messager entre dans la cellule, un ribosome le lit comme une recette, et des protéines Spike apparaissent à la surface.",
      nucleus:
        "L'ARN messager rebondit sur le noyau, où se trouve l'ADN, puis se dégrade en petits morceaux qui disparaissent.",
      mosquito:
        "Un moustique pique, des parasites voyagent jusqu'au foie, puis un bouclier (le vaccin) en arrête une partie.",
      cas9: "Cas9, guidée par un ARN, glisse le long de l'ADN, s'arrête à la bonne séquence et coupe les deux brins.",
      sickle:
        "Des globules rouges en faucille se bloquent dans un vaisseau étroit ; après le traitement, des globules ronds passent librement.",
      baseline: "Un tracé de pouls reste dans sa zone habituelle, puis en sort : la bague affiche une alerte (fiction).",
      printer: "Une tête d'impression dépose des couches de cellules, de bas en haut, jusqu'à former un cœur (fiction).",
      portal: "Un portail sépare les réussites réelles, à gauche, des futurs imaginés, à droite.",
    },
  },

  wing: {
    eyebrow: "Aile Santé",
    title: "Quand la médecine a changé de siècle",
    intro:
      "Chaque œuvre se termine par La Table : vous misez des jetons sur votre confiance. Être honnête sur ce que vous savez rapporte le plus.",
    room: "Salle",
  },

  exhibit: {
    real: "Réel",
    imagined: "Futur imaginé",
    fictionLabel: "Futur imaginé — œuvre de fiction",
    draft: "Brouillon · en relecture médicale",
    draftExplain:
      "Ce contenu est sourcé mais n'a pas encore été relu par un professionnel de santé.",
    visit: "Visiter l'œuvre",
    play: "Jouer la Table",
    depths: "Profondeur de visite",
    depth: {
      express: "Visite express",
      curieuse: "Visite curieuse",
      experte: "Visite experte",
    },
    sources: "Sources",
    noSources: "Œuvre de fiction : pas de sources, voir la note ci-dessous.",
    fictionNoteTitle: "Note de fiction",
    previous: "Œuvre précédente",
    next: "Œuvre suivante",
    backToWing: "Retour à l'aile Santé",
    tableLevel: "Niveau de la Table",
  },

  levels: {
    easy: { visit: "Visite express", stakes: "Petite mise" },
    intermediate: { visit: "Visite curieuse", stakes: "Mise moyenne" },
    advanced: { visit: "Visite experte", stakes: "Haute mise" },
  } satisfies Record<Level, { visit: string; stakes: string }>,

  population: {
    eyebrow: "Installation · Salle 3",
    title: "1 000 visiteurs passent un test",
    intro:
      "Cas fictif. Un test repère 90 % des malades, mais se trompe chez 9 % des bien-portants. Choisissez combien de visiteurs sont réellement malades.",
    prevalence: "Proportion de malades",
    legendTitle: "Légende",
    tp: "Malade, test positif",
    fp: "Bien-portant, test positif (fausse alerte)",
    fn: "Malade, test négatif (cas manqué)",
    tn: "Bien-portant, test négatif",
    tableCaption: "Résultats pour 1 000 visiteurs fictifs",
    sick: "Malades",
    healthy: "Bien-portants",
    positive: "Test positif",
    negative: "Test négatif",
    total: "Total",
    verdict: (tp: number, positives: number, percent: string) =>
      `Sur ${positives} tests positifs, seuls ${tp} visiteurs sont vraiment malades : ${percent}.`,
    lesson:
      "Quand une maladie est rare, la plupart des tests positifs sont de fausses alertes. C'est pour cela qu'un résultat se discute toujours avec un professionnel.",
  },

  timeline: {
    eyebrow: "La frise",
    title: "Quarante ans, d'un regard",
    intro:
      "À gauche de 2026, des réussites réelles et sourcées. À droite, des futurs imaginés, toujours signalés comme fiction.",
    today: "2026 · aujourd'hui",
    pastSide: "Réel et sourcé",
    futureSide: "Imaginé",
    tableCaption: "Toutes les œuvres de l'aile Santé, par année",
    year: "Année",
    work: "Œuvre",
    nature: "Nature",
    room: "Salle",
  },

  howTo: {
    eyebrow: "Comment joue-t-on ?",
    title: "La Table, en trois gestes",
    steps: [
      {
        title: "Regardez l'œuvre",
        text: "Choisissez votre profondeur de visite : express, curieuse ou experte.",
      },
      {
        title: "Misez votre confiance",
        text: "Pour chaque question, répondez puis dites à quel point vous êtes sûr. La règle de calcul récompense l'honnêteté : parier « tout » sur une réponse incertaine coûte cher.",
      },
      {
        title: "Encaissez ou doublez",
        text: "Table réussie : mettez le pot à l'abri dans votre banque, ou tentez la Table suivante pour le multiplier. Un échec ne coûte que le pot, jamais votre banque.",
      },
    ],
    promises: [
      "Jamais d'argent réel, jamais d'achat.",
      "Jetons rechargés si vous tombez à court.",
      "Aucun chronomètre, aucun classement public.",
      "Mode calme : un quiz simple, sans casino.",
    ],
  },

  hunt: {
    label: "Jetons perdus",
    pickUp: (n: number) => `Jeton perdu n°${n} : le ramasser (+5 jetons)`,
    found: (found: number, total: number) =>
      `Jeton ramassé ! ${found} sur ${total}. Cinq jetons ajoutés à votre banque.`,
    complete: "Bravo, vous avez retrouvé tous les jetons perdus du musée.",
  },

  table: {
    title: "La Table",
    calmTitle: "Quiz",
    intro: (n: number) =>
      `${n} questions. Répondez, puis misez votre confiance. Il faut 70 % de bonnes réponses pour réussir la Table.`,
    calmIntro: (n: number) =>
      `${n} questions. Répondez, puis indiquez votre degré de confiance. Il faut 70 % de bonnes réponses.`,
    start: "S'asseoir à la Table",
    hand: (i: number, n: number) => `Question ${i} sur ${n}`,
    yourAnswer: "Votre réponse",
    confidence: "Votre confiance",
    confidenceHelp: "Plus vous êtes sûr, plus vous gagnez si c'est juste… et plus vous perdez si c'est faux.",
    bet: "Miser",
    calmBet: "Valider",
    chooseFirst: "Choisissez une réponse et un niveau de confiance.",
    right: "Bonne réponse",
    wrong: "Mauvaise réponse",
    chipsDelta: (delta: number) => `${delta >= 0 ? "+" : ""}${delta} jetons`,
    next: "Question suivante",
    seeResult: "Voir le résultat",
    passed: "Table réussie",
    failed: "Table manquée",
    score: (correct: number, total: number) => `${correct} bonnes réponses sur ${total}`,
    net: (net: number) => `Gain de la Table : ${net >= 0 ? "+" : ""}${net} jetons`,
    potNow: (pot: number) => `Pot en jeu : ${pot} jetons`,
    failedHelp:
      "Vous perdez seulement le pot de cette série. Votre banque, vos œuvres visitées et votre rang sont intacts.",
    cashOut: (pot: number) => `Encaisser ${pot} jetons`,
    doubleDown: "Doubler : défier la Table suivante",
    doubleDownHelp:
      "Vous gardez le pot en jeu et tentez la Table de l'œuvre suivante. Réussie, le pot est multiplié ; manquée, le pot est perdu (pas la banque).",
    cashed: (bank: number) => `Jetons mis à l'abri. Votre banque : ${bank} jetons.`,
    retry: "Rejouer la Table",
    backToExhibit: "Revoir l'œuvre",
    nextExhibit: "Œuvre suivante",
    challenge: (pot: number) => `Défi en cours : ${pot} jetons en jeu dans le pot.`,
    explanation: "Explication",
    calmDone: "Quiz terminé.",
    disclaimer: "Contenu éducatif, pas un avis médical. Tous les cas sont fictifs.",
  },

  confidence: {
    easy: [
      { value: 0.6, label: "Petite mise", short: "60 %" },
      { value: 0.8, label: "Sûr", short: "80 %" },
      { value: 0.95, label: "All-in", short: "95 %" },
    ],
    other: [
      { value: 0.55, label: "Au hasard", short: "55 %" },
      { value: 0.7, label: "Plutôt sûr", short: "70 %" },
      { value: 0.85, label: "Sûr", short: "85 %" },
      { value: 0.95, label: "All-in", short: "95 %" },
    ],
  },

  settings: {
    title: "Réglages",
    intro: "Adaptez le musée à votre façon de visiter. Vos choix restent sur cet appareil.",
    calm: "Mode calme",
    calmHelp: "La Table devient un quiz simple : pas de jetons, pas de casino.",
    motion: "Animations",
    motionSystem: "Comme mon appareil",
    motionReduce: "Réduites (sculptures immobiles)",
    motionFull: "Complètes",
    text: "Taille du texte",
    textNormal: "Normale",
    textLarge: "Grande",
    theme: "Ambiance",
    themeNight: "Galerie de nuit (sombre)",
    themeDay: "Galerie blanche (clair)",
    reset: "Effacer ma progression",
    resetConfirm: "Effacer vos jetons, vos Tables réussies et vos jetons ramassés ? Cette action est définitive.",
    resetDone: "Progression effacée.",
    saved: "Réglage enregistré.",
  },

  footer: {
    disclaimer:
      "Contenu éducatif, pas un avis médical. Pour toute question sur votre santé, parlez-en à un professionnel.",
    fiction:
      "Les œuvres datées de 2027 à 2046 sont des fictions, signalées comme telles.",
    credits: "Nuit de l'Info 2026 · Défi CGI « All in sur l'expérience utilisateur »",
    a11y: "Accessibilité visée : WCAG 2.2 AA. Tout fonctionne au clavier.",
  },

  notFound: {
    title: "Cette salle n'existe pas",
    text: "Le gardien a cherché partout. Revenez à l'entrée du musée.",
    back: "Retour à l'entrée",
  },
} as const;
