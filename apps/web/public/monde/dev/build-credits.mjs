// Regenerates /models/CREDITS.json and /monde/credits.html.
// Run from apps/web/public:  node monde/dev/build-credits.mjs
// Edit the SKETCHFAB and KIT lists below when you add or swap a model, then re-run.
import fs from 'fs';

const sf = (slot, title, author, license, uid) => ({
  slot, file: `/models/${slot}.glb`, title, author, license, source: `https://sketchfab.com/3d-models/${uid}`, authorUrl: `https://sketchfab.com/${author}`,
});
const SKETCHFAB = [
  sf('world-ai-device', 'Terminal 1', 'rotfloldude', 'CC Attribution', '14f4d8bd853447d099ea3a973f5d7d36'),
  sf('echantillons-mars', 'NASA Curiosity (Clean)', 'nebulousflynn', 'CC Attribution', '0696a383f3e841d2b5c7636ee8a58aba'),
  sf('chaussures-plaque-carbone', 'shoes', 'shah_max', 'CC Attribution', '5b57582865104fc9839656a6f160806a'),
];
// Keep the entries of the old file whose model is still on disk and not replaced above.
const old = JSON.parse(fs.readFileSync('models/CREDITS.json', 'utf8'));
for (const c of old) {
  if (c.kind === 'kit' || SKETCHFAB.some((s) => s.slot === c.slot) || !fs.existsSync('.' + c.file)) continue;
  const uid = c.source.split('-').pop();
  SKETCHFAB.push({ ...c, source: `https://sketchfab.com/3d-models/${uid}`, authorUrl: c.authorUrl || `https://sketchfab.com/${c.author}` });
}

const KIT_TITLES = {
  'rover-1': 'Rover (véhicule du visiteur)', 'spaceship-4': 'Spaceship (navette)', 'astronaut-1': 'Astronaut (base lunaire)',
  'astronaut-2': 'Astronaut (équipe au sol)', 'base-large-1': 'Base Large', 'geodesic-dome-1': 'Geodesic Dome',
  'solar-panel-structure-1': 'Solar Panel Structure', 'roof-radar-1': 'Roof Radar', 'building-l-1': 'Building L',
  'house-cylinder-1': 'House Cylinder', 'house-long-1': 'House Long', 'rock-large-1': 'Rock Large',
  'tree-spiral-1': 'Tree Spiral', 'tree-floating-1': 'Tree Floating', 'tree-light-1': 'Tree Light', 'tree-blob-1': 'Tree Blob',
};
const KIT = fs.readdirSync('models/kit').filter((f) => f.endsWith('.glb')).map((f) => {
  const slot = f.replace('.glb', '');
  return { slot: `kit/${slot}`, kind: 'kit', file: `/models/kit/${f}`, title: KIT_TITLES[slot] || slot, author: 'Quaternius', license: 'CC0', source: 'https://quaternius.com/packs/ultimatespacekit.html', authorUrl: 'https://quaternius.com' };
});

const all = [...SKETCHFAB.map((s) => ({ kind: 'sketchfab', ...s })), ...KIT];
fs.writeFileSync('models/CREDITS.json', JSON.stringify(all, null, 2) + '\n');

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const li = (c) => `<li><strong>${esc(c.title)}</strong> · <a href="${esc(c.authorUrl)}">${esc(c.author)}</a> · ${esc(c.license)} · <a href="${esc(c.source)}">source</a></li>`;
const html = `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Crédits des modèles 3D</title>
<style>
  body { font-family: ui-rounded, system-ui, sans-serif; max-width: 760px; margin: 40px auto; padding: 0 20px; background: #fff8ee; color: #1d1a2f; line-height: 1.6; }
  h2 { margin-top: 2em; }
  a { color: #c2410c; }
  li { margin: .2em 0; }
</style>
</head>
<body>
<h1>Crédits des modèles 3D</h1>
<p><a href="/monde/">← Retour au monde</a></p>
<p>Tous les modèles sont recolorés et redimensionnés pour le monde. Les éclairages, l’eau, l’herbe et les arbres sont générés dans le code.</p>

<h2>Sketchfab</h2>
<p>Utilisés selon leur licence : CC Attribution ou Sketchfab Free Standard.</p>
<ul>
${SKETCHFAB.map(li).join('\n')}
</ul>

<h2>Ultimate Space Kit</h2>
<p>Par <a href="https://quaternius.com">Quaternius</a>, domaine public (CC0). Récupérés sur <a href="https://poly.pizza">Poly Pizza</a>.</p>
<ul>
${KIT.map(li).join('\n')}
</ul>

<h2>Objets construits dans le code</h2>
<p>Ces pièces de musée sont modélisées directement en Three.js (fichier <code>monde/js/exhibit-models.js</code>) : chambre laser de l’ignition, tokamak, ferme océanique, ciseaux CRISPR, vaccin universel, trou noir, atterrissage de fusée, base lunaire, traduction instantanée et réseau de neurones.</p>
</body>
</html>
`;
fs.writeFileSync('monde/credits.html', html);
console.log(`${SKETCHFAB.length} Sketchfab + ${KIT.length} kit entries written.`);
