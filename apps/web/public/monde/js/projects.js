// Project sections: each team project is a place in the world with a painted board you can drive up to.
// Interacting frames the board in a cinematic shot and opens a small side panel with the way in.
import { THREE, scene, mesh, toon, glow, rbox, patchFog, staticBox, floorText } from './core.js';
import { input, cam } from './rover.js';
import { addSpot, interactState } from './interact.js';
import { say, openInspect, closeInspect, sfx } from './ui.js';
import { wingInfo, HALL } from './museum.js';
import { PAD2 } from './journey.js';

const PROJECTS = [
  {
    id: 'musee', title: 'Musée des réussites de l’Humanité', tag: 'Sujet national · Nuit de l’Info 2026', color: '#6d5a8a',
    lines: ['Le musée que tu explores : salles, frise,', 'visites guidées et propositions des visiteurs.', 'Next.js + NestJS + PostgreSQL.'],
    story: 'Le site principal de l’équipe : six salles thématiques, une frise de 2006 à 2046, des visites guidées et un formulaire pour proposer la prochaine grande réussite. Ce monde 3D en est une porte d’entrée.',
    link: { href: '/', label: 'Ouvrir le musée en version texte' },
    place: () => ({ pos: new THREE.Vector3(PAD2.x + 17, 0, PAD2.z - 6), face: new THREE.Vector3(-1, 0, -0.35).normalize() }),
    echo: 'Ce panneau raconte le projet qui nous a construits. Oui, nous sommes dedans.',
  },
  {
    id: 'casino', title: 'La Roue des découvertes', tag: 'Défi Casino · CGI', color: '#ff3d6e',
    lines: ['Une attraction de casino… qui fait apprendre.', 'Lance la roue, réponds, gagne des Chrono Chips', 'et collectionne les cartes des réussites.'],
    story: 'Pour le défi Casino, la mécanique du jeu de hasard devient un outil pour apprendre : la roue tire une salle, ECHO pose une question sur une réussite, et chaque réponse rapporte des Chrono Chips et une carte de collection. La roue est juste là, au centre du hall.',
    link: null,
    place: () => ({ pos: new THREE.Vector3(HALL.center.x - 9, 0, HALL.center.z - 8), face: new THREE.Vector3(0.55, 0, 1).normalize() }),
    echo: 'La roue derrière ce panneau, c’est le défi Casino. Sans argent, que du savoir.',
  },
  {
    id: 'escape', title: 'Cyber Escape', tag: 'Défi Cyber Escape', color: '#c2410c',
    lines: ['Les archives de 2046 sont corrompues.', 'Résous les énigmes de sécurité', 'pour restaurer les dossiers verrouillés.'],
    story: 'Un escape game de cybersécurité dans l’aile Archives 2046 : chaque dossier corrompu cache une énigme, et les réponses sont vérifiées côté serveur. La porte rouge, juste à côté, mène au défi.',
    link: { href: '/archives/escape', label: 'Entrer dans l’escape game' },
    place: () => wingSpot('archives-2046', 0.55),
    echo: 'Derrière la porte rouge, les dossiers corrompus. C’est le défi Cyber Escape.',
  },
  {
    id: 'decathlon', title: 'Decathlon Smart Description', tag: 'Défi Decathlon', color: '#2f6fe4',
    lines: ['Des fiches produit qui s’adaptent', 'à chaque sportif et à chaque produit :', 'chaussettes, vélo gravel, avis, panier.'],
    story: 'Pour le défi Decathlon, des pages produit et une API (FastAPI) qui adaptent la description de chaque article au profil du sportif : catalogue, filtres, avis, panier et commande simulée.',
    link: { href: '/rooms/sport', label: 'Voir la salle Sport et les produits' },
    place: () => wingSpot('sport', -0.55),
    echo: 'Ici, le défi Decathlon : des fiches produit qui parlent à chaque sportif.',
  },
  {
    id: 'mcp', title: 'IA qu’à demander', tag: 'Défi MCP', color: '#00a3ad',
    lines: ['Un serveur MCP pour visiter le musée', 'depuis une IA : salles, expositions,', 'visites guidées, voyage dans le temps.'],
    story: 'Un serveur MCP qui donne à un assistant IA les outils du musée : lister les salles, chercher des expositions, lancer une visite guidée, voyager vers une année, et même proposer une réussite (avec confirmation). Chaque outil appelle la vraie API du musée.',
    link: { href: 'https://github.com/no-way-home67/ia_qua_demander', label: 'Voir le serveur MCP' },
    place: () => wingSpot('ia-numerique', 0.55),
    echo: 'Ce panneau, c’est moi en quelque sorte : une IA qui visite le musée grâce au défi MCP.',
  },
];

// Inside a wing, just past the doorway, to one side, facing the entrance.
function wingSpot(slug, sideSign) {
  const w = wingInfo(slug);
  const pos = w.C.clone().addScaledVector(w.d, -(17 - 6.5)).addScaledVector(w.side, sideSign * 8.5);
  const face = w.d.clone().negate().addScaledVector(w.side, -sideSign * 0.6).normalize();
  return { pos, face };
}

function boardTexture(p) {
  const c = document.createElement('canvas');
  c.width = 1024; c.height = 620;
  const g = c.getContext('2d');
  const grd = g.createLinearGradient(0, 0, 1024, 620);
  grd.addColorStop(0, '#fff8ee'); grd.addColorStop(1, '#ffe9d4');
  g.fillStyle = grd; g.fillRect(0, 0, 1024, 620);
  g.fillStyle = p.color; g.fillRect(0, 0, 1024, 16);
  const font = 'ui-rounded, "Nunito", "Segoe UI", system-ui, sans-serif';
  g.fillStyle = p.color;
  g.beginPath(); g.roundRect(56, 64, g.measureText(p.tag).width + 40, 52, 26); g.fill();
  g.font = `800 30px ${font}`;
  const tw = g.measureText(p.tag).width;
  g.fillStyle = p.color; g.beginPath(); g.roundRect(56, 64, tw + 44, 54, 27); g.fill();
  g.fillStyle = '#fff'; g.fillText(p.tag, 78, 101);
  g.fillStyle = '#1d1a2f';
  g.font = `900 66px ${font}`;
  let title = p.title, size = 66;
  while (g.measureText(title).width > 900 && size > 40) { size -= 4; g.font = `900 ${size}px ${font}`; }
  g.fillText(title, 56, 210);
  g.font = `600 38px ${font}`;
  g.fillStyle = '#4a4560';
  p.lines.forEach((l, i) => g.fillText(l, 56, 300 + i * 56));
  g.font = `800 30px ${font}`;
  g.fillStyle = p.color;
  g.fillText('E  ·  Entrée  ·  clic pour en savoir plus', 56, 560);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

const boards = [];
for (const p of PROJECTS) {
  const { pos, face } = p.place();
  const g = new THREE.Group();
  g.position.copy(pos);
  g.rotation.y = Math.atan2(face.x, face.z);
  scene.add(g);
  for (const s of [-3.3, 3.3]) mesh(rbox(0.45, 3.4, 0.45, 0.2), toon('#2c2a46'), { x: s, y: 1.7, parent: g });
  const frame = mesh(rbox(7.6, 4.8, 0.5, 0.25), toon('#fff8ee'), { y: 4.6, parent: g });
  const screen = mesh(new THREE.PlaneGeometry(7, 4.24), patchFog(new THREE.MeshBasicMaterial({ map: boardTexture(p) })), { y: 4.6, z: 0.27, parent: g, cast: false });
  const strip = mesh(rbox(7.6, 0.18, 0.55, 0.08), glow(p.color, 1.8), { y: 2.12, parent: g, cast: false });
  staticBox(pos.x, 2.5, pos.z, 3.8, 2.5, 0.4, g.rotation.y);
  const front = pos.clone().addScaledVector(face, 4.5);
  const ring = mesh(new THREE.RingGeometry(1.6, 1.9, 48), glow(p.color, 1.5), { x: front.x, y: 0.06, z: front.z, cast: false });
  ring.rotation.x = -Math.PI / 2;
  floorText('E', { x: front.x, z: front.z, size: 1.1, color: p.color, rot: Math.atan2(face.x, face.z) });
  const b = { p, g, pos, face, front, ring, strip, screen };
  boards.push(b);
  addSpot({
    pos: front, radius: 5, meshes: [frame, screen],
    label: `Découvrir : ${p.title}`,
    act: () => open(b),
    far: `${p.title}. Approche-toi du panneau.`,
  });
  void frame;
}

let current = null;
let openedAt = 0;
function open(b) {
  current = b;
  openedAt = performance.now();
  interactState.blocked = true;
  input.locked = true;
  cam.inspecting = true;
  cam.override = {
    pos: b.pos.clone().addScaledVector(b.face, 22).setY(7.5),
    look: b.pos.clone().setY(4.4),
  };
  sfx.chip();
  openInspect({ slug: b.p.id, title: b.p.title, year: b.p.tag, inventor: 'Équipe no-way-home67', story: b.p.story }, { name: 'Projet', color: b.p.color }, close, b.p.link);
  say(b.p.echo, { interrupt: true, once: `project-${b.p.id}` });
}
function close() {
  if (!current) return;
  current = null;
  interactState.blocked = false;
  input.locked = false;
  cam.inspecting = false;
  cam.override = null;
  closeInspect();
}
addEventListener('keydown', (e) => {
  if (!current || performance.now() - openedAt < 200) return;
  if (e.key === 'Escape' || (e.code === 'KeyE' && !e.repeat)) { e.preventDefault(); close(); }
});

export function updateProjects(t) {
  for (const b of boards) {
    b.ring.scale.setScalar(1 + Math.sin(t * 3) * 0.06);
    b.strip.material.color.set(b.p.color).multiplyScalar(1.5 + Math.sin(t * 2 + b.pos.x) * 0.4);
  }
}
export const isProjectOpen = () => !!current;
