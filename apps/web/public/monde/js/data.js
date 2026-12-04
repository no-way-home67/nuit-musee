// Snapshot of content/*.json (regenerate if content changes). The world also tries the live API.
export const ROOMS = [
 {
  "slug": "climat-energie",
  "name": "Climat & Énergie",
  "description": "Comment l'Humanité a traversé la crise climatique et réinventé sa façon de produire de l'énergie.",
  "color": "#2E7D5B",
  "activityUrl": null,
  "activityLabel": null
 },
 {
  "slug": "sante-vivant",
  "name": "Santé & Vivant",
  "description": "Les découvertes qui ont changé notre façon de soigner, de comprendre et de protéger le vivant.",
  "color": "#C2185B",
  "activityUrl": null,
  "activityLabel": null
 },
 {
  "slug": "espace",
  "name": "Espace",
  "description": "Des fusées qui reviennent se poser aux premiers pas durables hors de la Terre.",
  "color": "#3949AB",
  "activityUrl": null,
  "activityLabel": null
 },
 {
  "slug": "ia-numerique",
  "name": "IA & Numérique",
  "description": "Des machines qui tiennent dans la poche à celles qui découvrent avec nous.",
  "color": "#00707A",
  "activityUrl": null,
  "activityLabel": null
 },
 {
  "slug": "sport",
  "name": "Sport",
  "description": "Repousser les limites du corps humain, et rendre le sport accessible à toutes et tous.",
  "color": "#C2410C",
  "activityUrl": null,
  "activityLabel": null
 },
 {
  "slug": "archives-2046",
  "name": "Archives 2046",
  "description": "Les souvenirs du futur s'effacent. Certains dossiers sont corrompus, d'autres verrouillés. Ici commence votre mission.",
  "color": "#5D4037",
  "activityUrl": "/archives/escape",
  "activityLabel": "Restaurer les archives"
 }
];
export const EXHIBITS = [
 {
  "slug": "ignition-fusion",
  "title": "L'ignition de la fusion",
  "year": 2022,
  "summary": "Pour la première fois, une réaction de fusion nucléaire produit plus d'énergie que celle apportée par les lasers.",
  "story": "Le 5 décembre 2022, au National Ignition Facility en Californie, 192 lasers frappent une minuscule capsule d'hydrogène. La réaction libère plus d'énergie que les lasers n'en ont déposé. Un seuil attendu depuis soixante ans vient d'être franchi.",
  "inventor": "National Ignition Facility, Lawrence Livermore National Laboratory",
  "room": "climat-energie"
 },
 {
  "slug": "solaire-moins-cher",
  "title": "Le soleil, énergie la moins chère de l'histoire",
  "year": 2020,
  "summary": "L'Agence internationale de l'énergie constate que le solaire offre certaines des électricités les moins chères jamais produites.",
  "story": "En une décennie, le prix des panneaux photovoltaïques s'effondre grâce à la production de masse et à des années de recherche. En 2020, construire une centrale solaire devient souvent moins coûteux que brûler du charbon.",
  "inventor": "Chercheurs et industriels du photovoltaïque",
  "room": "climat-energie"
 },
 {
  "slug": "fermes-oceaniques",
  "title": "Les fermes océaniques à carbone",
  "year": 2034,
  "summary": "Des forêts d'algues cultivées le long des côtes absorbent des millions de tonnes de CO₂ chaque année.",
  "story": "Né d'une coopérative de pêcheurs et de biologistes marins, le collectif Maréo plante des forêts de kelp sur des structures flottantes. Les algues captent le carbone, nourrissent les poissons et redonnent du travail aux villages côtiers.",
  "inventor": "Collectif Maréo",
  "room": "climat-energie"
 },
 {
  "slug": "centrale-fusion",
  "title": "La première centrale à fusion",
  "year": 2041,
  "summary": "Une centrale à fusion alimente pour la première fois une ville entière en continu.",
  "story": "Après deux décennies d'essais, le réacteur Hélios fonctionne sans interruption pendant un an. Pas de gaz à effet de serre, pas de déchets à vie longue : la promesse de 2022 devient l'électricité de tous les jours.",
  "inventor": "Consortium international Hélios",
  "room": "climat-energie"
 },
 {
  "slug": "crispr-cas9",
  "title": "CRISPR-Cas9, les ciseaux génétiques",
  "year": 2012,
  "summary": "Un outil simple et précis permet de modifier l'ADN de presque n'importe quel être vivant.",
  "story": "En étudiant comment les bactéries se défendent contre les virus, Emmanuelle Charpentier et Jennifer Doudna transforment ce mécanisme en outil d'édition du génome. Leur découverte leur vaut le prix Nobel de chimie en 2020.",
  "inventor": "Emmanuelle Charpentier et Jennifer Doudna",
  "room": "sante-vivant"
 },
 {
  "slug": "alphafold",
  "title": "AlphaFold et le repliement des protéines",
  "year": 2020,
  "summary": "Une IA prédit la forme 3D des protéines, un problème resté ouvert pendant cinquante ans.",
  "story": "La forme d'une protéine détermine son rôle dans le corps. En 2020, AlphaFold la prédit avec une précision proche de l'expérience. Des millions de structures deviennent accessibles gratuitement aux chercheurs du monde entier.",
  "inventor": "Demis Hassabis, John Jumper et l'équipe de DeepMind",
  "room": "sante-vivant"
 },
 {
  "slug": "vaccins-arnm",
  "title": "Les vaccins à ARN messager",
  "year": 2020,
  "summary": "Une technologie longtemps ignorée permet de créer des vaccins en un temps record face à une pandémie.",
  "story": "Pendant des années, Katalin Karikó voit ses demandes de financement refusées. Avec Drew Weissman, elle trouve comment rendre l'ARN messager utilisable chez l'humain. En décembre 2020, les premiers vaccins à ARNm sont autorisés. Prix Nobel de médecine 2023.",
  "inventor": "Katalin Karikó et Drew Weissman",
  "room": "sante-vivant"
 },
 {
  "slug": "vaccin-grippe-universel",
  "title": "Le vaccin universel contre la grippe",
  "year": 2031,
  "summary": "Une seule injection protège contre toutes les souches de grippe, présentes et futures.",
  "story": "Au lieu de viser la partie du virus qui change chaque année, les chercheurs ciblent celle qui ne change jamais. Fini le vaccin annuel : une dose protège pour dix ans, et les pandémies grippales deviennent un souvenir.",
  "inventor": "Réseau mondial de recherche Immuna",
  "room": "sante-vivant"
 },
 {
  "slug": "organe-imprime",
  "title": "Le premier organe imprimé greffé",
  "year": 2038,
  "summary": "Un rein imprimé en 3D à partir des cellules du patient est greffé avec succès.",
  "story": "Les bio-imprimantes déposent les cellules couche par couche, comme on imprime un objet. Comme l'organe est fait des propres cellules du patient, il n'y a pas de rejet. Les listes d'attente de greffe commencent enfin à disparaître.",
  "inventor": "Dre Amira Ben Salah et l'Institut de bio-impression de Tunis",
  "room": "sante-vivant"
 },
 {
  "slug": "atterrissage-fusee",
  "title": "La fusée qui revient se poser",
  "year": 2015,
  "summary": "Pour la première fois, le premier étage d'une fusée orbitale revient atterrir verticalement.",
  "story": "Le 21 décembre 2015, après avoir envoyé des satellites en orbite, le premier étage d'une Falcon 9 de SpaceX se pose debout sur sa zone d'atterrissage. Réutiliser les fusées fait chuter le prix de l'accès à l'espace.",
  "inventor": "SpaceX",
  "room": "espace"
 },
 {
  "slug": "image-trou-noir",
  "title": "La première image d'un trou noir",
  "year": 2019,
  "summary": "Un réseau de télescopes à l'échelle de la Terre photographie l'ombre d'un trou noir.",
  "story": "Huit radiotélescopes répartis sur la planète observent ensemble, comme un télescope géant de la taille de la Terre. En avril 2019, la collaboration Event Horizon Telescope dévoile l'image du trou noir au cœur de la galaxie M87.",
  "inventor": "Collaboration Event Horizon Telescope",
  "room": "espace"
 },
 {
  "slug": "james-webb",
  "title": "Le télescope James Webb",
  "year": 2021,
  "summary": "Le plus grand télescope spatial jamais lancé observe les premières galaxies de l'Univers.",
  "story": "Lancé le 25 décembre 2021, James Webb se déplie dans l'espace comme un origami géant. Son miroir de 6,5 mètres capte la lumière infrarouge des galaxies nées peu après le Big Bang.",
  "inventor": "NASA, ESA et Agence spatiale canadienne",
  "room": "espace"
 },
 {
  "slug": "echantillons-mars",
  "title": "Le retour des échantillons martiens",
  "year": 2033,
  "summary": "Des roches de Mars arrivent sur Terre et révèlent des traces d'une vie microbienne ancienne.",
  "story": "Collectés par un rover pendant des années, les échantillons sont ramenés par une mission conjointe. Dans les laboratoires, les chercheurs identifient des fossiles microscopiques. Nous ne sommes peut-être pas seuls.",
  "inventor": "Mission internationale Ares Retour",
  "room": "espace"
 },
 {
  "slug": "base-lunaire",
  "title": "Séléné, la base lunaire permanente",
  "year": 2036,
  "summary": "Pour la première fois, des humains vivent en continu sur la Lune.",
  "story": "Construite avec du régolithe lunaire imprimé en 3D, la base Séléné accueille douze habitants qui se relaient tous les six mois. Elle sert de laboratoire et de porte d'entrée vers le reste du système solaire.",
  "inventor": "Coalition spatiale internationale",
  "room": "espace"
 },
 {
  "slug": "smartphone-tactile",
  "title": "Le smartphone tactile",
  "year": 2007,
  "summary": "Un ordinateur complet, Internet et un appareil photo tiennent désormais dans une poche.",
  "story": "En 2007, l'iPhone popularise l'écran tactile et l'Internet mobile. En quelques années, des milliards de personnes accèdent au savoir, aux services et les unes aux autres depuis leur téléphone.",
  "inventor": "Apple, puis toute l'industrie du mobile",
  "room": "ia-numerique"
 },
 {
  "slug": "deep-learning-imagenet",
  "title": "Le réveil de l'apprentissage profond",
  "year": 2012,
  "summary": "Un réseau de neurones écrase la concurrence en reconnaissance d'images et lance la révolution de l'IA.",
  "story": "Alex Krizhevsky et Ilya Sutskever, sous la direction de Geoffrey Hinton, entraînent AlexNet sur deux cartes graphiques de jeu vidéo. Au concours ImageNet, l'écart avec les autres méthodes est si grand que la recherche en IA change de direction.",
  "inventor": "Alex Krizhevsky, Ilya Sutskever et Geoffrey Hinton",
  "room": "ia-numerique"
 },
 {
  "slug": "assistants-conversationnels",
  "title": "Les assistants conversationnels",
  "year": 2022,
  "summary": "Tout le monde peut désormais parler à une IA en langage naturel.",
  "story": "Fin 2022, les assistants conversationnels arrivent entre les mains du grand public. Écrire, apprendre, coder ou traduire devient une conversation. La question n'est plus ce que l'IA sait faire, mais ce que nous en faisons.",
  "inventor": "Plusieurs laboratoires de recherche en IA",
  "room": "ia-numerique"
 },
 {
  "slug": "traduction-universelle",
  "title": "La traduction universelle en temps réel",
  "year": 2030,
  "summary": "Une oreillette traduit instantanément n'importe quelle conversation, y compris dans les langues rares.",
  "story": "Le projet ouvert Babel réunit des milliers de bénévoles qui enregistrent leurs langues, parfois parlées par quelques milliers de personnes seulement. Résultat : plus aucune langue n'est laissée de côté, et chacun peut parler avec tout le monde.",
  "inventor": "Projet ouvert Babel et ses bénévoles",
  "room": "ia-numerique"
 },
 {
  "slug": "ia-materiaux",
  "title": "L'IA partenaire de laboratoire",
  "year": 2037,
  "summary": "Une IA et une équipe de chimistes découvrent ensemble une batterie sans métaux rares.",
  "story": "L'IA propose des milliers de matériaux, les robots du laboratoire les testent jour et nuit, et les chimistes décident quelles pistes suivre. En six mois, l'équipe trouve une batterie à base de sodium, abondant et peu coûteux.",
  "inventor": "Laboratoire ouvert Mendeleïev 2",
  "room": "ia-numerique"
 },
 {
  "slug": "chaussures-plaque-carbone",
  "title": "Les chaussures à plaque carbone",
  "year": 2017,
  "summary": "Une plaque de carbone et une mousse ultra-légère changent la course de fond.",
  "story": "En glissant une plaque rigide dans une semelle très amortissante, les équipementiers créent des chaussures qui rendent la foulée plus économe. En quelques années, presque tous les records de course sur route tombent.",
  "inventor": "Équipementiers sportifs et chercheurs en biomécanique",
  "room": "sport"
 },
 {
  "slug": "marathon-moins-2h",
  "title": "Le marathon en moins de deux heures",
  "year": 2019,
  "summary": "Eliud Kipchoge court 42,195 km en 1 h 59 min 40 s.",
  "story": "Le 12 octobre 2019 à Vienne, entouré de lièvres qui se relaient, Eliud Kipchoge devient le premier humain à courir un marathon en moins de deux heures. Le record n'est pas homologué, mais la barrière mentale est tombée.",
  "inventor": "Eliud Kipchoge",
  "room": "sport"
 },
 {
  "slug": "prothese-adaptative",
  "title": "La prothèse sportive adaptative",
  "year": 2035,
  "summary": "Une prothèse ajuste sa rigidité en temps réel selon le terrain et l'effort.",
  "story": "Des capteurs lisent les mouvements du corps et du sol des centaines de fois par seconde. La prothèse devient souple dans les descentes et ferme dans les sprints. Pour la première fois, des athlètes amputés courent sur sentier aussi bien que sur piste.",
  "inventor": "Atelier coopératif Kinesis",
  "room": "sport"
 },
 {
  "slug": "equipement-circulaire",
  "title": "L'équipement sportif 100 % circulaire",
  "year": 2040,
  "summary": "Chaussures, vélos et ballons sont conçus pour être réparés à l'infini puis entièrement recyclés.",
  "story": "Un réseau d'ateliers de quartier répare, échange et recycle le matériel sportif. Chaque pièce est démontable et chaque matière revient dans la boucle. Faire du sport ne produit plus de déchets.",
  "inventor": "Réseau des ateliers Boucle",
  "room": "sport"
 },
 {
  "slug": "archives-vivantes",
  "title": "Les archives vivantes de l'Humanité",
  "year": 2044,
  "summary": "Toutes les découvertes humaines sont conservées dans une mémoire collective ouverte à toutes et tous.",
  "story": "Bibliothèques, musées et citoyens réunissent leurs savoirs dans une archive commune, accessible dans toutes les langues. C'est de cette mémoire que provient chaque objet de ce musée. Du moins, ce qu'il en reste.",
  "inventor": "Alliance mondiale des bibliothèques",
  "room": "archives-2046"
 },
 {
  "slug": "incident-2046",
  "title": "L'incident de 2046",
  "year": 2046,
  "summary": "Dossier corrompu. Une menace technologique efface la mémoire de l'Humanité.",
  "story": "Ce dossier est presque illisible. Une menace venue de 2046 s'attaque aux archives et efface, une à une, nos réussites. C'est pour cela que vos souvenirs du futur disparaissent. Seuls trois fragments peuvent encore être récupérés. Retrouvez-les, et sauvez la mémoire de l'Humanité.",
  "inventor": "Inconnu",
  "room": "archives-2046"
 }
];
