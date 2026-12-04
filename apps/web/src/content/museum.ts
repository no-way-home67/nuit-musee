import type { Exhibit, Room, Wing } from "./types";

/*
 * The medical wing ("Aile Santé"), tonight's build (docs/23 section 7).
 *
 * MEDICAL SAFETY
 * - Every real exhibit is `reviewStatus: "draft"` until the medical reviewer signs it off;
 *   the UI shows a visible "draft" badge on each one.
 * - Sources without a checked URL carry a label that says where to find them.
 * - Imagined exhibits (year >= 2027) are fiction written by the team. They never contain dosing,
 *   treatment or advice, and the UI always shows the fixed label "Futur imaginé — œuvre de fiction".
 * - All numbers in the risk installation are computed by the engine, never written here.
 */

export const WINGS: Wing[] = [
  {
    id: "sante",
    title: "Aile Santé",
    blurb: "Vaccins, gènes réparés, chiffres de la santé et médecine imaginée.",
    status: "open",
  },
  { id: "climat", title: "Climat et énergie", blurb: "Bientôt ouverte.", status: "locked" },
  { id: "espace", title: "Espace et exploration", blurb: "Bientôt ouverte.", status: "locked" },
  {
    id: "numerique",
    title: "Numérique et intelligence artificielle",
    blurb: "Bientôt ouverte.",
    status: "locked",
  },
  {
    id: "alimentation",
    title: "Alimentation et agriculture",
    blurb: "Bientôt ouverte.",
    status: "locked",
  },
  { id: "mobilites", title: "Mobilités et villes", blurb: "Bientôt ouverte.", status: "locked" },
];

export const ROOMS: Room[] = [
  {
    id: "immunite",
    number: 1,
    title: "Immunité et vaccins",
    intro:
      "Comment apprend-on au corps à se défendre ? Trois œuvres, de la plus simple à la plus pointue.",
    exhibitIds: ["hpv-2006", "arnm-2020", "paludisme-2021"],
  },
  {
    id: "genes",
    number: 2,
    title: "Les gènes réparés",
    intro: "De l'outil de laboratoire au premier médicament : l'histoire de CRISPR.",
    exhibitIds: ["crispr-2012", "casgevy-2023"],
  },
  {
    id: "chiffres",
    number: 3,
    title: "Lire les chiffres de la santé",
    intro:
      "Une installation interactive : 1 000 visiteurs fictifs passent un test. Combien de « positifs » sont vraiment malades ?",
    exhibitIds: [],
  },
  {
    id: "futur",
    number: 4,
    title: "Médecine imaginée, 2027–2046",
    intro:
      "Ces œuvres sont des fictions écrites par l'équipe. Elles imaginent un futur possible à partir d'idées réelles.",
    exhibitIds: ["bague-2034", "coeur-2041"],
  },
];

export const EXHIBITS: Exhibit[] = [
  {
    id: "hpv-2006",
    roomId: "immunite",
    title: "Le vaccin contre les papillomavirus",
    year: 2006,
    realness: "real",
    level: "easy",
    sculpture: "syringe",
    sculptureAlt:
      "Modèle 3D : une seringue inclinée qui tourne lentement, symbole de la vaccination.",
    teaser: "Un vaccin qui protège contre des virus capables, des années plus tard, de causer un cancer.",
    visit: {
      express: [
        "Un vaccin montre au système immunitaire à quoi ressemble un microbe, sans rendre malade. Le corps garde ensuite une « mémoire » et réagit plus vite.",
        "En 2006, les États-Unis autorisent un vaccin contre certains papillomavirus humains (HPV). Ces virus très courants se transmettent lors des contacts intimes ; certains types peuvent provoquer un cancer du col de l'utérus des années plus tard.",
        "C'est le premier vaccin autorisé spécifiquement pour prévenir ce cancer.",
      ],
      curieuse: [
        "Le vaccin contient des particules pseudo-virales : l'enveloppe du virus, sans son matériel génétique. Elles ne peuvent pas infecter, mais elles entraînent le corps à produire des anticorps.",
        "Selon l'OMS, les types HPV 16 et 18 sont responsables d'environ 70 % des cancers du col de l'utérus.",
        "En France, la vaccination est recommandée aux filles et, depuis 2021, aussi aux garçons, idéalement entre 11 et 14 ans.",
      ],
      experte: [
        "Les particules pseudo-virales sont formées par la protéine L1 de la capside, qui s'auto-assemble. Leur surface très répétitive déclenche une forte réponse en anticorps neutralisants.",
        "Le vaccin agit en prévention : il est le plus efficace avant toute exposition au virus, d'où la vaccination à l'adolescence.",
        "Le dépistage du cancer du col reste recommandé, car les vaccins ne couvrent pas tous les types de HPV à risque.",
      ],
    },
    sources: [
      { label: "FDA, communiqué du 8 juin 2006 sur l'autorisation de Gardasil" },
      {
        label: "OMS, aide-mémoire « Cancer du col de l'utérus »",
        url: "https://www.who.int/news-room/fact-sheets/detail/cervical-cancer",
      },
      { label: "Vaccination Info Service (Santé publique France), fiche HPV", url: "https://vaccination-info-service.fr" },
    ],
    reviewStatus: "draft",
    table: [
      {
        id: "hpv-1",
        scene: "immune",
        kind: "truefalse",
        prompt: "Un vaccin entraîne le système immunitaire à reconnaître un microbe.",
        options: ["Vrai", "Faux"],
        answer: 0,
        explanation: "Vrai : le vaccin présente une partie inoffensive du microbe, et le corps en garde la mémoire.",
      },
      {
        id: "hpv-2",
        scene: "chrono",
        kind: "choice",
        prompt: "En quelle année les États-Unis autorisent-ils le premier vaccin contre les HPV ?",
        options: ["1996", "2006", "2016"],
        answer: 1,
        explanation: "2006 : c'est l'année de l'œuvre, et la première de notre frise.",
      },
      {
        id: "hpv-3",
        scene: "shell",
        kind: "truefalse",
        prompt: "Le vaccin HPV contient le virus complet, capable d'infecter.",
        options: ["Vrai", "Faux"],
        answer: 1,
        explanation: "Faux : il contient des particules pseudo-virales, sans matériel génétique. Elles ne peuvent pas infecter.",
      },
      {
        id: "hpv-4",
        scene: "immune",
        kind: "truefalse",
        prompt: "En France, la vaccination HPV est aussi recommandée aux garçons.",
        options: ["Vrai", "Faux"],
        answer: 0,
        explanation: "Vrai : depuis 2021, elle est recommandée aux filles comme aux garçons.",
      },
    ],
  },
  {
    id: "arnm-2020",
    roomId: "immunite",
    title: "Les vaccins à ARN messager",
    year: 2020,
    realness: "real",
    level: "intermediate",
    sculpture: "virus",
    sculptureAlt:
      "Modèle 3D : une sphère hérissée de pointes, comme un coronavirus et ses protéines Spike.",
    teaser: "Au lieu d'injecter un morceau de virus, on injecte la recette pour le reconnaître.",
    visit: {
      express: [
        "Plutôt que d'injecter un morceau de virus, on injecte une « recette » : un ARN messager qui indique à nos cellules comment fabriquer une protéine du virus. Le système immunitaire apprend à la reconnaître.",
        "Fin 2020, contre la COVID-19, les premiers vaccins à ARN messager sont autorisés, moins d'un an après l'identification du virus.",
      ],
      curieuse: [
        "La protéine choisie est la protéine Spike, qui hérisse la surface du coronavirus.",
        "L'ARN messager est enveloppé dans de minuscules gouttelettes de lipides qui le protègent. Il n'entre pas dans le noyau de la cellule, ne modifie pas l'ADN et se dégrade en quelques jours.",
        "Dans l'essai clinique principal publié fin 2020, l'efficacité contre la COVID-19 avec symptômes était d'environ 95 %.",
      ],
      experte: [
        "Un ARN « nu » déclenche une inflammation et se dégrade vite. Katalin Karikó et Drew Weissman ont montré que remplacer l'uridine par une base modifiée réduit cette réaction : ce travail leur vaut le prix Nobel de médecine 2023.",
        "Les nanoparticules lipidiques livrent l'ARN dans le cytoplasme, où les ribosomes le traduisent en protéine.",
        "La plateforme s'adapte vite : changer la séquence suffit à viser un nouveau variant.",
      ],
    },
    sources: [
      { label: "Polack et al., New England Journal of Medicine, 2020", url: "https://doi.org/10.1056/NEJMoa2034577" },
      {
        label: "Prix Nobel de physiologie ou médecine 2023, communiqué",
        url: "https://www.nobelprize.org/prizes/medicine/2023/press-release/",
      },
      { label: "MHRA (Royaume-Uni), autorisation du 2 décembre 2020" },
    ],
    reviewStatus: "draft",
    table: [
      {
        id: "arnm-1",
        scene: "mrna",
        kind: "choice",
        prompt: "Que contient un vaccin à ARN messager ?",
        options: [
          "Le virus vivant, affaibli",
          "Les instructions pour fabriquer une protéine du virus",
          "Des anticorps tout prêts",
        ],
        answer: 1,
        explanation: "Il contient la recette (l'ARN messager) ; ce sont nos cellules qui fabriquent la protéine.",
      },
      {
        id: "arnm-2",
        scene: "nucleus",
        kind: "truefalse",
        prompt: "L'ARN messager du vaccin modifie l'ADN de nos cellules.",
        options: ["Vrai", "Faux"],
        answer: 1,
        explanation: "Faux : il n'entre pas dans le noyau, où se trouve l'ADN, et il se dégrade en quelques jours.",
      },
      {
        id: "arnm-3",
        scene: "mrna",
        kind: "choice",
        prompt: "Quelle protéine du coronavirus ces vaccins font-ils fabriquer ?",
        options: ["La protéine Spike", "L'hémoglobine", "L'insuline"],
        answer: 0,
        explanation: "La protéine Spike, les « pointes » de la sculpture.",
      },
      {
        id: "arnm-4",
        scene: "nucleus",
        kind: "choice",
        prompt: "Pourquoi Karikó et Weissman ont-ils reçu le prix Nobel 2023 ?",
        options: ["Pour la découverte du coronavirus", "Pour les bases modifiées de l'ARN", "Pour l'invention de la seringue"],
        answer: 1,
        explanation: "Les bases modifiées rendent l'ARN moins inflammatoire : une clé des vaccins à ARN messager.",
      },
    ],
  },
  {
    id: "paludisme-2021",
    roomId: "immunite",
    title: "Le premier vaccin contre le paludisme",
    year: 2021,
    realness: "real",
    level: "advanced",
    sculpture: "vial",
    sculptureAlt: "Modèle 3D : un flacon de vaccin fermé par une capsule striée.",
    teaser: "Pour la première fois, un vaccin vise un parasite qui tue surtout de jeunes enfants.",
    visit: {
      express: [
        "Le paludisme est causé par un parasite transmis par la piqûre de certains moustiques. Il tue chaque année des centaines de milliers de personnes, surtout de jeunes enfants en Afrique.",
        "Fin 2021, l'Organisation mondiale de la santé recommande pour la première fois un vaccin contre le paludisme pour les enfants vivant dans les zones à risque.",
      ],
      curieuse: [
        "Ce vaccin, appelé RTS,S, vise un parasite et non un virus ou une bactérie. C'est bien plus difficile, car le parasite change de forme au cours de son cycle.",
        "Il ne protège pas à 100 % : il s'ajoute aux moustiquaires et aux traitements, il ne les remplace pas.",
        "En 2023, l'OMS recommande un second vaccin, R21/Matrix-M.",
      ],
      experte: [
        "RTS,S cible la protéine circumsporozoïte du sporozoïte, la forme du parasite injectée par le moustique, pour bloquer l'infection du foie.",
        "Lors du programme pilote au Ghana, au Kenya et au Malawi, l'OMS a rapporté une baisse d'environ 30 % du paludisme grave mortel.",
        "Une efficacité partielle peut sauver beaucoup de vies quand la maladie est très fréquente : c'est le raisonnement en risque absolu, à retrouver dans la salle 3.",
      ],
    },
    sources: [
      { label: "OMS, communiqué du 6 octobre 2021 recommandant le vaccin RTS,S" },
      { label: "OMS, aide-mémoire « Paludisme »", url: "https://www.who.int/news-room/fact-sheets/detail/malaria" },
      { label: "OMS, recommandation du vaccin R21/Matrix-M, octobre 2023" },
    ],
    reviewStatus: "draft",
    table: [
      {
        id: "palu-1",
        scene: "mosquito",
        kind: "choice",
        prompt: "Qu'est-ce qui cause le paludisme ?",
        options: ["Un parasite transmis par des moustiques", "Une bactérie présente dans l'eau", "Le virus de la grippe"],
        answer: 0,
        explanation: "Un parasite, transmis par la piqûre de certains moustiques.",
      },
      {
        id: "palu-2",
        scene: "mosquito",
        kind: "truefalse",
        prompt: "Le vaccin contre le paludisme remplace les moustiquaires.",
        options: ["Vrai", "Faux"],
        answer: 1,
        explanation: "Faux : sa protection est partielle, il s'ajoute aux moustiquaires et aux traitements.",
      },
      {
        id: "palu-3",
        scene: "chrono",
        kind: "choice",
        prompt: "En quelle année l'OMS recommande-t-elle un premier vaccin contre le paludisme ?",
        options: ["2011", "2021", "2031"],
        answer: 1,
        explanation: "2021. Et 2031 ? Une année que notre musée ne connaît pas encore.",
      },
      {
        id: "palu-4",
        scene: "mosquito",
        kind: "choice",
        prompt: "Quel stade du parasite le vaccin RTS,S vise-t-il ?",
        options: ["Le sporozoïte, injecté par le moustique", "L'œuf du moustique", "Le globule rouge humain"],
        answer: 0,
        explanation: "Le sporozoïte : bloquer cette forme empêche l'infection du foie.",
      },
    ],
  },
  {
    id: "crispr-2012",
    roomId: "genes",
    title: "CRISPR-Cas9, les ciseaux génétiques",
    year: 2012,
    realness: "real",
    level: "intermediate",
    sculpture: "helix",
    sculptureAlt: "Modèle 3D : une double hélice d'ADN qui tourne sur elle-même.",
    teaser: "Un outil capable de couper l'ADN à un endroit choisi, comme des ciseaux guidés.",
    visit: {
      express: [
        "L'ADN est le mode d'emploi de nos cellules. En 2012, Emmanuelle Charpentier et Jennifer Doudna décrivent un outil, CRISPR-Cas9, capable de couper l'ADN à un endroit choisi, comme des ciseaux guidés par GPS.",
        "Elles reçoivent le prix Nobel de chimie 2020.",
      ],
      curieuse: [
        "À l'origine, CRISPR est un système de défense des bactéries contre les virus.",
        "Un petit ARN guide conduit la protéine Cas9 jusqu'à la séquence d'ADN correspondante ; Cas9 coupe alors les deux brins.",
        "La cellule répare la coupure, et les chercheurs en profitent pour désactiver ou corriger un gène.",
      ],
      experte: [
        "Cas9 a besoin d'une courte séquence voisine de la cible, le motif PAM (NGG pour la Cas9 de Streptococcus pyogenes), pour couper.",
        "La coupure double brin est réparée soit par jonction d'extrémités non homologues, source de petites insertions ou délétions, soit par recombinaison homologue à partir d'une matrice.",
        "Les coupures hors cible sont un risque étudié de près avant tout usage médical.",
      ],
    },
    sources: [
      { label: "Jinek et al., Science, 2012", url: "https://doi.org/10.1126/science.1225829" },
      {
        label: "Prix Nobel de chimie 2020, communiqué",
        url: "https://www.nobelprize.org/prizes/chemistry/2020/press-release/",
      },
    ],
    reviewStatus: "draft",
    table: [
      {
        id: "crispr-1",
        scene: "cas9",
        kind: "choice",
        prompt: "Que fait la protéine Cas9 ?",
        options: ["Elle coupe l'ADN à un endroit précis", "Elle fabrique des vaccins", "Elle colore les cellules"],
        answer: 0,
        explanation: "Cas9 coupe les deux brins d'ADN, là où l'ARN guide l'a conduite.",
      },
      {
        id: "crispr-2",
        scene: "cas9",
        kind: "truefalse",
        prompt: "CRISPR a d'abord été découvert comme une défense des bactéries contre les virus.",
        options: ["Vrai", "Faux"],
        answer: 0,
        explanation: "Vrai : les bactéries gardent des fragments d'ADN viral pour reconnaître et couper les virus.",
      },
      {
        id: "crispr-3",
        scene: "cas9",
        kind: "choice",
        prompt: "Qu'est-ce qui guide Cas9 vers sa cible ?",
        options: ["Un ARN guide", "Un aimant", "Un anticorps"],
        answer: 0,
        explanation: "Un petit ARN guide, dont la séquence correspond à la cible.",
      },
      {
        id: "crispr-4",
        scene: "chrono",
        kind: "choice",
        prompt: "Quel prix Charpentier et Doudna ont-elles reçu ?",
        options: ["Le Nobel de chimie 2020", "Le Nobel de la paix 2012", "Aucun prix"],
        answer: 0,
        explanation: "Le prix Nobel de chimie 2020.",
      },
    ],
  },
  {
    id: "casgevy-2023",
    roomId: "genes",
    title: "La première thérapie CRISPR autorisée",
    year: 2023,
    realness: "real",
    level: "advanced",
    sculpture: "cell",
    sculptureAlt: "Modèle 3D : un globule rouge en forme de disque creusé au centre.",
    teaser: "Onze ans après les ciseaux génétiques, un premier médicament pour la drépanocytose.",
    visit: {
      express: [
        "La drépanocytose est une maladie génétique : les globules rouges prennent une forme de faucille, se bloquent dans les vaisseaux et provoquent de fortes douleurs.",
        "En 2023, le Royaume-Uni puis les États-Unis autorisent Casgevy, le premier médicament qui utilise CRISPR.",
      ],
      curieuse: [
        "On prélève les cellules souches du sang du patient, on les modifie en laboratoire, puis on les lui réinjecte.",
        "La modification réveille la production d'hémoglobine fœtale, une forme que nous fabriquons avant la naissance et qui empêche les globules rouges de se déformer.",
        "Le traitement est lourd (chimiothérapie préparatoire, hospitalisation) et très coûteux, ce qui limite l'accès.",
      ],
      experte: [
        "L'édition vise un amplificateur du gène BCL11A, qui éteint normalement l'hémoglobine fœtale après la naissance.",
        "L'édition a lieu ex vivo : seules les cellules prélevées sont modifiées, pas tout l'organisme.",
        "Ce sont des cellules somatiques : la modification ne se transmet pas aux enfants.",
      ],
    },
    sources: [
      { label: "MHRA (Royaume-Uni), communiqué du 16 novembre 2023 sur Casgevy" },
      { label: "FDA, communiqué du 8 décembre 2023 sur les thérapies géniques de la drépanocytose" },
    ],
    reviewStatus: "draft",
    table: [
      {
        id: "casgevy-1",
        scene: "sickle",
        kind: "truefalse",
        prompt: "Dans la drépanocytose, les globules rouges prennent une forme de faucille.",
        options: ["Vrai", "Faux"],
        answer: 0,
        explanation: "Vrai : d'où son autre nom, l'anémie falciforme.",
      },
      {
        id: "casgevy-2",
        scene: "sickle",
        kind: "choice",
        prompt: "Où les cellules sont-elles modifiées avec Casgevy ?",
        options: ["En laboratoire, hors du corps", "Directement dans le cerveau", "Dans l'estomac"],
        answer: 0,
        explanation: "Ex vivo : les cellules souches sont prélevées, modifiées, puis réinjectées.",
      },
      {
        id: "casgevy-3",
        scene: "sickle",
        kind: "choice",
        prompt: "Quelle protéine le traitement fait-il revenir ?",
        options: ["L'hémoglobine fœtale", "L'insuline", "La kératine"],
        answer: 0,
        explanation: "L'hémoglobine fœtale, qui empêche les globules rouges de se déformer.",
      },
      {
        id: "casgevy-4",
        scene: "nucleus",
        kind: "truefalse",
        prompt: "Cette modification se transmet aux enfants du patient.",
        options: ["Vrai", "Faux"],
        answer: 1,
        explanation: "Faux : seules des cellules du sang sont modifiées, pas les cellules reproductrices.",
      },
    ],
  },
  {
    id: "bague-2034",
    roomId: "futur",
    title: "La bague sentinelle",
    year: 2034,
    realness: "imagined",
    level: "easy",
    sculpture: "ring",
    sculptureAlt: "Modèle 3D : un anneau surmonté d'une pierre taillée, une bague imaginée.",
    teaser: "Une bague qui connaît vos habitudes et vous suggère d'en parler à un professionnel.",
    fictionNote:
      "Œuvre de fiction écrite par l'équipe. Aucun produit de ce type n'existe à ce jour : ce cartel imagine un futur possible.",
    visit: {
      express: [
        "Dans ce futur imaginé, une bague mesure en continu le pouls, la température de la peau et la respiration pendant le sommeil.",
        "Quand plusieurs signaux s'écartent de vos habitudes, elle affiche simplement : « Et si vous en parliez à un professionnel ? »",
      ],
      curieuse: [
        "L'idée repose sur un concept réel : comparer une personne à sa propre « ligne de base » plutôt qu'à une moyenne.",
        "Le défi imaginé : éviter les fausses alertes. Si une maladie est rare, même un bon détecteur produit beaucoup de faux positifs. Testez-le dans l'installation de la salle 3.",
      ],
      experte: [
        "Les questions ouvertes de ce futur : qui garde les données, comment donner son consentement, comment éviter l'inquiétude causée par les alertes.",
        "Un bon détecteur ne suffit pas : il faut aussi décider quoi faire d'une alerte, et qui en décide.",
      ],
    },
    sources: [],
    reviewStatus: "reviewed",
    table: [
      {
        id: "bague-1",
        scene: "portal",
        kind: "realOrImagined",
        prompt: "En 2023, un médicament utilisant CRISPR est autorisé au Royaume-Uni.",
        options: ["Réel (2006–2026)", "Imaginé (2027–2046)"],
        answer: 0,
        explanation: "Réel : c'est Casgevy, l'œuvre de la salle 2 (sources sur son cartel).",
      },
      {
        id: "bague-2",
        scene: "portal",
        kind: "realOrImagined",
        prompt: "En 2034, une bague repère les signes d'une maladie avant les symptômes.",
        options: ["Réel (2006–2026)", "Imaginé (2027–2046)"],
        answer: 1,
        explanation: "Imaginé : c'est l'œuvre de fiction de cette salle. Indice : 2034 est dans le futur.",
      },
      {
        id: "bague-3",
        scene: "baseline",
        kind: "choice",
        prompt: "Sur quoi repose l'idée de « ligne de base » ?",
        options: [
          "Comparer une personne à ses propres habitudes",
          "Comparer tout le monde à un champion",
          "Tirer au sort",
        ],
        answer: 0,
        explanation: "On compare chacun à lui-même : un écart à ses propres habitudes en dit plus qu'un écart à la moyenne.",
      },
      {
        id: "bague-4",
        scene: "baseline",
        kind: "truefalse",
        prompt: "Si une maladie est rare, même un bon détecteur peut donner beaucoup de faux positifs.",
        options: ["Vrai", "Faux"],
        answer: 0,
        explanation: "Vrai : quand il y a très peu de malades, les fausses alertes chez les bien-portants deviennent majoritaires.",
      },
    ],
  },
  {
    id: "coeur-2041",
    roomId: "futur",
    title: "Le cœur imprimé",
    year: 2041,
    realness: "imagined",
    level: "intermediate",
    sculpture: "heart",
    sculptureAlt: "Modèle 3D : un cœur strié de fines couches, comme sorti d'une imprimante.",
    teaser: "Un cœur construit couche après couche, avec les cellules du patient.",
    fictionNote:
      "Œuvre de fiction écrite par l'équipe. Aucun organe complet n'est imprimé pour une greffe à ce jour : ce cartel imagine un futur possible.",
    visit: {
      express: [
        "Dans ce futur imaginé, une imprimante dépose, couche après couche, des cellules du patient pour construire un cœur sur mesure.",
        "Plus besoin d'attendre un donneur.",
      ],
      curieuse: [
        "Le concept réel derrière cette fiction : la bio-impression 3D est étudiée en recherche pour fabriquer de petits tissus.",
        "Utiliser les cellules du patient viserait à éviter le rejet, car le système immunitaire attaque ce qu'il juge étranger.",
        "Le grand défi : nourrir les cellules au cœur de l'organe, ce qui demande un réseau de vaisseaux minuscules.",
      ],
      experte: [
        "Dans cette fiction, la difficulté n'est pas seulement d'imprimer la forme : il faut que les cellules battent ensemble, au même rythme.",
        "Questions ouvertes : comment tester un organe unique avant la greffe, et qui pourra en bénéficier.",
      ],
    },
    sources: [],
    reviewStatus: "reviewed",
    table: [
      {
        id: "coeur-1",
        scene: "portal",
        kind: "realOrImagined",
        prompt: "En 2012, deux chercheuses décrivent l'outil CRISPR-Cas9.",
        options: ["Réel (2006–2026)", "Imaginé (2027–2046)"],
        answer: 0,
        explanation: "Réel : Charpentier et Doudna, prix Nobel de chimie 2020 (salle 2).",
      },
      {
        id: "coeur-2",
        scene: "portal",
        kind: "realOrImagined",
        prompt: "En 2041, on imprime un cœur avec les cellules du patient.",
        options: ["Réel (2006–2026)", "Imaginé (2027–2046)"],
        answer: 1,
        explanation: "Imaginé : c'est l'œuvre de fiction de cette salle.",
      },
      {
        id: "coeur-3",
        scene: "printer",
        kind: "choice",
        prompt: "Pourquoi utiliser les cellules du patient lui-même ?",
        options: ["Pour limiter le risque de rejet", "Pour que le cœur soit plus rouge", "Pour imprimer plus vite"],
        answer: 0,
        explanation: "Le système immunitaire attaque ce qu'il juge étranger ; ses propres cellules lui sont familières.",
      },
      {
        id: "coeur-4",
        scene: "portal",
        kind: "realOrImagined",
        prompt: "En 2021, l'OMS recommande un premier vaccin contre le paludisme.",
        options: ["Réel (2006–2026)", "Imaginé (2027–2046)"],
        answer: 0,
        explanation: "Réel : le vaccin RTS,S (salle 1).",
      },
    ],
  },
];

// ---------- Lookups ----------

export function getExhibit(id: string): Exhibit | undefined {
  return EXHIBITS.find((exhibit) => exhibit.id === id);
}

export function getRoom(id: string): Room | undefined {
  return ROOMS.find((room) => room.id === id);
}

export function exhibitsOfRoom(room: Room): Exhibit[] {
  return room.exhibitIds
    .map((id) => getExhibit(id))
    .filter((exhibit): exhibit is Exhibit => exhibit !== undefined);
}

/** Visiting order through the wing: room by room, exhibit by exhibit. */
export const VISIT_ORDER: string[] = ROOMS.flatMap((room) => room.exhibitIds);

/** The exhibit after this one in the visit, used for "double down" and "next exhibit". */
export function nextExhibit(id: string): Exhibit | undefined {
  const index = VISIT_ORDER.indexOf(id);
  return index >= 0 ? getExhibit(VISIT_ORDER[index + 1] ?? "") : undefined;
}

export function previousExhibit(id: string): Exhibit | undefined {
  const index = VISIT_ORDER.indexOf(id);
  return index > 0 ? getExhibit(VISIT_ORDER[index - 1] ?? "") : undefined;
}

export const TIMELINE: Exhibit[] = [...EXHIBITS].sort((a, b) => a.year - b.year);

export const FIRST_YEAR = 2006;
export const LAST_YEAR = 2046;
export const PRESENT_YEAR = 2026;
