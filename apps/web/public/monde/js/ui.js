// HTML overlays that support the world: HUD, ECHO dialogue, prompts, inspect panel, cards, audio, saved progress.
import { ROOMS, EXHIBITS } from './data.js';

const $ = (id) => document.getElementById(id);

// ---------- Saved progress ----------
const KEY = 'monde-progress-v1';
const defaults = { phase: 'earth', chips: 0, cards: [], shards: [], preserved: [], seen: [], said: [] };
export const save = (() => {
  try { return { ...defaults, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { return { ...defaults }; }
})();
// Deep link from the museum site: /monde/?to=room:<slug> or ?to=exhibit:<slug>.
// It skips straight to the museum, so it has to run before the islands read save.phase.
export const deepLink = (() => {
  const m = /^(room|exhibit):([a-z0-9-]+)$/.exec(new URLSearchParams(location.search).get('to') || '');
  if (!m) return null;
  history.replaceState(null, '', location.pathname);
  if (save.phase !== 'museum') { save.phase = 'museum'; try { localStorage.setItem(KEY, JSON.stringify(save)); } catch {} }
  return { kind: m[1], slug: m[2] };
})();
export function persist() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch {} }
export function resetProgress() { try { localStorage.removeItem(KEY); } catch {} location.reload(); }

// Same key as the rest of the site, so exhibits seen in 3D show as visited on the text pages.
export function markVisited(slug) {
  try {
    const v = JSON.parse(localStorage.getItem('visited-exhibits') || '[]');
    if (Array.isArray(v) && !v.includes(slug)) localStorage.setItem('visited-exhibits', JSON.stringify([...v, slug]));
  } catch {}
}

// ---------- HUD ----------
export function setYear(y) { $('year').textContent = y; }
export function addChips(n) {
  save.chips += n; persist();
  $('chips').textContent = save.chips;
  const chip = $('chips').parentElement;
  chip.classList.remove('pop'); void chip.offsetWidth; chip.classList.add('pop');
  sfx.chip();
}
export function refreshHud() {
  $('chips').textContent = save.chips;
  $('cards-count').textContent = `${save.cards.length}/${EXHIBITS.length}`;
  const carried = save.shards.filter((s) => !save.preserved.includes(s)).length;
  $('hud-shards').hidden = carried === 0;
  $('shards').textContent = carried;
}

// ---------- Fade: cover the screen, run fn while hidden, uncover ----------
export function fade(fn, { color = '#fff8ee', max = 1, hold = 120 } = {}) {
  const f = $('fade');
  f.style.setProperty('--fade', color);
  f.style.setProperty('--fade-max', max);
  f.classList.add('on');
  setTimeout(() => { fn?.(); setTimeout(() => f.classList.remove('on'), hold); }, 290);
}

// ---------- Toast (big zone titles, like signs passing by) ----------
let toastTimer;
export function toast(title, sub = '') {
  const t = $('toast');
  t.innerHTML = `${sub ? `<small>${sub}</small>` : ''}${title}`;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 2600);
}

// ---------- ECHO dialogue ----------
const echoEl = $('echo'), echoText = $('echo-text'), echoChoices = $('echo-choices');
let lines = [], lineTimer = 0, typing = null, onIdle = null;
export const echoUi = { talking: false };
export function say(text, { once, interrupt } = {}) {
  if (once) { if (save.said.includes(once)) return; save.said.push(once); persist(); }
  if (interrupt) { lines = []; clearChoices(); }
  lines.push(...[].concat(text));
  if (!typing && lineTimer <= 0) next();
}
function next() {
  const line = lines.shift();
  if (!line) { echoEl.hidden = !echoChoices.childElementCount; echoUi.talking = false; echoEl.classList.remove('talking'); onIdle?.(); return; }
  echoEl.hidden = false;
  echoUi.talking = true;
  echoEl.classList.add('talking');
  let i = 0;
  clearInterval(typing);
  typing = setInterval(() => {
    i += 2;
    echoText.textContent = line.slice(0, i);
    if (i >= line.length) {
      clearInterval(typing); typing = null;
      echoUi.talking = false; echoEl.classList.remove('talking');
      lineTimer = 1.6 + line.length * 0.045;
    }
  }, 22);
  sfx.blip();
}
export function tickEcho(dt) {
  if (lineTimer > 0 && !echoChoices.childElementCount) { lineTimer -= dt; if (lineTimer <= 0) next(); }
}
echoEl.addEventListener('click', (e) => {
  if (e.target.closest('button')) return;
  if (typing) { clearInterval(typing); typing = null; echoText.textContent = echoText.textContent; lineTimer = 0.01; return; }
  lineTimer = 0; next();
});
export function choices(options, onPick) {
  clearChoices();
  echoEl.hidden = false;
  options.forEach((opt, i) => {
    const b = document.createElement('button');
    b.textContent = opt.label;
    b.addEventListener('click', () => {
      [...echoChoices.children].forEach((c, j) => { c.disabled = true; if (options[j].correct) c.classList.add('right'); });
      if (!opt.correct) b.classList.add('wrong');
      setTimeout(() => { clearChoices(); onPick(opt, i); }, 1100);
    });
    echoChoices.append(b);
  });
  echoChoices.firstChild?.focus();
}
function clearChoices() { echoChoices.replaceChildren(); }

// ---------- Quiz card (Discovery Wheel) ----------
// quiz({ room, question, options:[{label, correct}], dots:[bool] }) resolves with the picked option
// once the visitor has read the result and pressed Continuer. Keys: 1-3 to answer, E/Entrée to continue.
export function quiz({ room, question, options, dots, explain }) {
  return new Promise((resolve) => {
    const el = $('quiz'), opts = $('quiz-options'), next = $('quiz-next'), result = $('quiz-result');
    el.style.setProperty('--room', room.color);
    $('quiz-room').textContent = room.name;
    $('quiz-dots').replaceChildren(...dots.map((on) => { const i = document.createElement('i'); if (on) i.className = 'on'; return i; }));
    $('quiz-dots').setAttribute('aria-label', `${dots.filter(Boolean).length} cartes sur ${dots.length} dans cette aile`);
    $('quiz-q').textContent = question;
    result.textContent = '';
    next.hidden = true;
    let picked = null;
    const pick = (opt, b) => {
      if (picked) return;
      picked = opt;
      [...opts.children].forEach((c, j) => { c.disabled = true; if (options[j].correct) c.classList.add('right'); });
      if (!opt.correct) b.classList.add('wrong');
      result.textContent = explain(opt);
      (opt.correct ? sfx.good : sfx.bad)();
      next.hidden = false;
      next.focus({ preventScroll: true });
    };
    opts.replaceChildren(...options.map((opt, i) => {
      const b = document.createElement('button');
      b.innerHTML = `<kbd>${i + 1}</kbd><span></span>`;
      b.lastChild.textContent = opt.label;
      b.addEventListener('click', () => pick(opt, b));
      return b;
    }));
    const done = () => {
      removeEventListener('keydown', onKey, true);
      el.hidden = true;
      resolve(picked);
    };
    const onKey = (e) => {
      const n = Number(e.key);
      if (!picked && n >= 1 && n <= options.length) { e.stopPropagation(); pick(options[n - 1], opts.children[n - 1]); }
      else if (picked && (e.code === 'KeyE' || e.key === 'Enter' || e.key === 'Escape') && !e.repeat) { e.preventDefault(); e.stopPropagation(); done(); }
    };
    addEventListener('keydown', onKey, true);
    next.onclick = done;
    el.hidden = false;
    opts.firstChild?.focus({ preventScroll: true });
  });
}

// ---------- Interaction prompt ----------
const promptEl = $('prompt'), promptText = $('prompt-text');
let promptAction = null;
export function setPrompt(text, action) {
  promptAction = action;
  if (!text) { promptEl.hidden = true; return; }
  if (promptText.textContent !== text || promptEl.hidden) { promptText.textContent = text; promptEl.hidden = false; }
}
promptEl.addEventListener('click', () => promptAction?.());

// ---------- Peek: small label for the closest exhibit ----------
let peekSlug = null;
export function peek(ex, room) {
  const el = $('peek');
  if (!ex) { if (peekSlug) { el.hidden = true; peekSlug = null; } return; }
  if (peekSlug === ex.slug) return;
  peekSlug = ex.slug;
  el.style.setProperty('--room', room.color);
  $('peek-year').textContent = ex.year;
  $('peek-title').textContent = ex.title;
  $('peek-summary').textContent = ex.summary;
  el.hidden = false;
}

// ---------- Inspect panel ----------
export function openInspect(ex, room, onClose, link) {
  const el = $('inspect');
  el.style.setProperty('--room', room.color);
  $('inspect-room').textContent = room.name;
  $('inspect-title').textContent = ex.title;
  $('inspect-year').textContent = ex.year;
  $('inspect-inventor').textContent = ex.inventor;
  $('inspect-story').textContent = ex.story;
  const a = $('inspect-link');
  a.href = link ? link.href : `/exhibits/${ex.slug}`;
  a.textContent = link ? link.label : 'Fiche complète';
  a.hidden = link === null;
  $('inspect').querySelector('.hint').hidden = !!link || link === null;
  el.hidden = false;
  $('peek').hidden = true;
  $('inspect-close').onclick = onClose;
  $('inspect-close').focus({ preventScroll: true });
}
export function closeInspect() { $('inspect').hidden = true; peekSlug = null; }

// ---------- Cards ----------
const roomOf = (slug) => ROOMS.find((r) => r.slug === slug);
function renderCards() {
  const list = $('cards-list');
  list.replaceChildren(...EXHIBITS.map((ex) => {
    const li = document.createElement('li');
    const has = save.cards.includes(ex.slug);
    li.className = has ? '' : 'locked';
    li.style.setProperty('--room', roomOf(ex.room)?.color);
    li.innerHTML = has ? `<span>${ex.year}</span>${ex.title}` : `<span>????</span>Carte à découvrir`;
    li.setAttribute('aria-label', has ? `${ex.title}, ${ex.year}` : 'Carte verrouillée');
    return li;
  }));
}
function dialog(id, opener) {
  const el = $(id);
  const close = () => { el.hidden = true; opener?.focus(); };
  el.addEventListener('click', (e) => { if (e.target === el) close(); });
  $(`${id}-close`).addEventListener('click', close);
  return { open: () => { el.hidden = false; el.querySelector('.close').focus(); }, close, el };
}
const cardsDlg = dialog('cards', $('btn-cards'));
const helpDlg = dialog('help', $('btn-help'));
$('btn-cards').addEventListener('click', () => { renderCards(); cardsDlg.open(); });
$('btn-help').addEventListener('click', helpDlg.open);
$('btn-reset').addEventListener('click', () => { if (confirm('Effacer votre progression et recommencer en 2026 ?')) resetProgress(); });
export function anyDialogOpen() { return !cardsDlg.el.hidden || !helpDlg.el.hidden; }
export function closeDialogs() { cardsDlg.close(); helpDlg.close(); }
export function giveCard(slug) {
  if (save.cards.includes(slug)) return false;
  save.cards.push(slug); persist(); refreshHud();
  return true;
}

// ---------- Loader ----------
export function loader(pct, text) {
  $('loader-fill').style.width = `${Math.round(pct * 100)}%`;
  if (text) $('loader-text').textContent = text;
}
export function loaderDone() { $('loader').classList.add('done'); }
export function loaderError(msg) {
  const l = $('loader');
  l.classList.add('error');
  $('loader-text').innerHTML = `${msg} <a href="/salles">Voir le musée en version texte</a>`;
}

// ---------- Tiny synthesized audio (no files to load) ----------
let ac = null, enabled = true, hum = null;
function ctx() {
  if (!enabled) return null;
  if (!ac) {
    try { ac = new AudioContext(); } catch { return null; }
  }
  if (ac.state === 'suspended') ac.resume();
  return ac;
}
function tone(freq, dur = 0.12, type = 'sine', vol = 0.08, slide = 0) {
  const a = ctx(); if (!a) return;
  const o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.value = freq;
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), a.currentTime + dur);
  g.gain.setValueAtTime(vol, a.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + dur);
  o.connect(g).connect(a.destination);
  o.start(); o.stop(a.currentTime + dur);
}
export const sfx = {
  blip: () => tone(660 + Math.random() * 200, 0.05, 'square', 0.02),
  chip: () => { tone(880, 0.09, 'triangle', 0.07); setTimeout(() => tone(1320, 0.12, 'triangle', 0.07), 70); },
  shard: () => { tone(520, 0.3, 'sine', 0.08, 500); },
  bump: () => tone(140, 0.12, 'triangle', 0.08, -60),
  warp: () => tone(200, 1.6, 'sawtooth', 0.05, 1400),
  tick: () => tone(1200, 0.03, 'square', 0.03),
  good: () => [523, 659, 784].forEach((f, i) => setTimeout(() => tone(f, 0.18, 'triangle', 0.08), i * 90)),
  bad: () => tone(220, 0.3, 'triangle', 0.07, -80),
  launch: () => tone(60, 3, 'sawtooth', 0.06, 300),
};
// Engine hum follows speed.
export function engineHum(speed) {
  const a = enabled && ac;
  if (!a) return;
  if (!hum) {
    const o = a.createOscillator(), g = a.createGain(), f = a.createBiquadFilter();
    o.type = 'sawtooth'; f.type = 'lowpass'; f.frequency.value = 400; g.gain.value = 0;
    o.connect(f).connect(g).connect(a.destination); o.start();
    hum = { o, g };
  }
  hum.o.frequency.setTargetAtTime(55 + Math.abs(speed) * 6, a.currentTime, 0.1);
  hum.g.gain.setTargetAtTime(Math.min(0.035, Math.abs(speed) * 0.0022), a.currentTime, 0.1);
}
$('btn-sound').addEventListener('click', (e) => {
  enabled = !enabled;
  e.currentTarget.setAttribute('aria-pressed', String(enabled));
  if (!enabled && hum) hum.g.gain.value = 0;
  if (enabled) ctx();
});
addEventListener('keydown', () => ctx(), { once: true });
addEventListener('pointerdown', () => ctx(), { once: true });

export { ROOMS, EXHIBITS, roomOf };
