import * as THREE from 'three';
import { PARAMS, GROUPS, DEFAULTS, sanitise } from './params.js';
import { createView } from './view.js';

const STORE = 'button-pusher/params';
const OPEN = 'button-pusher/readout-open';
const THEME = 'button-pusher/theme';
const NOTES = 'button-pusher/notes';
let P = load();

function load() {
  try { return sanitise(JSON.parse(localStorage.getItem(STORE) || '{}')); }
  catch { return { ...DEFAULTS }; }
}
const save = () => { try { localStorage.setItem(STORE, JSON.stringify(P)); } catch {} };
const lsGet = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch {} };

// Which thing on the drawing each control names. The clip is ochre, the tube
// teal, the button cobalt and the locator hole violet, here as in the view.
const IDENT = {
  tubeDia: 'teal', tubeWall: 'teal', tubeShown: 'teal', tubeAlpha: 'teal',
  buttonDia: 'cobalt', pusherDia: 'cobalt', pusherReach: 'cobalt', tipDish: 'cobalt',
  holeDia: 'violet', locatorDia: 'violet', locatorReach: 'violet', bumpAround: 'violet',
};
const GROUP_IDENT = {
  tube: ['sq', 'teal'], gear: ['ci', 'cobalt', 'violet'], shell: ['sq', 'ochre'], curve: ['sq', 'ochre'],
  bump: ['sq', 'ochre'], thumb: ['sq', 'ochre'], test: ['sq', 'ochre'],
};
const idMark = (shape, c) => `<i class="idm ${shape} id-${c}" aria-hidden="true"></i>`;

// ---------------------------------------------------------------- rulers
// Round tick spacing for a range: majors about every fifth of it, minors
// between, and a label on the majors that fit.
function ticks(d) {
  const span = d.max - d.min;
  const nice = [1, 2, 2.5, 5, 10];
  const p = 10 ** Math.floor(Math.log10(span / 5));
  let major = p * 10;
  for (const n of nice) if (span / (n * p) <= 6) { major = n * p; break; }
  let minor = major / 5;
  if (span / minor > 50) minor = major / 2;
  if (d.step >= 1 && minor < d.step) minor = major;
  const first = Math.ceil(d.min / minor - 1e-9) * minor;
  const out = [];
  for (let v = first; v <= d.max + 1e-9; v += minor) {
    const isMajor = Math.abs(v / major - Math.round(v / major)) < 1e-6;
    out.push({ v: +v.toFixed(6), major: isMajor });
  }
  return out;
}
const pct = (d, v) => (((v - d.min) / (d.max - d.min)) * 100).toFixed(3) + '%';
const tickLabel = (v) => (Math.abs(v) < 1e-9 ? '0' : String(+v.toFixed(2)));
function rulerSVG(d) {
  let s = `<line class="trk" x1="0" y1="12" x2="100%" y2="12"/>`;
  for (const t of ticks(d)) {
    const x = pct(d, t.v);
    s += `<line class="tk" x1="${x}" y1="12" x2="${x}" y2="${t.major ? 21 : 17}"/>`;
    if (t.major) {
      const anchor = t.v === d.min ? 'start' : t.v === d.max ? 'end' : 'middle';
      s += `<text class="tl" x="${x}" y="37" text-anchor="${anchor}">${tickLabel(t.v)}</text>`;
    }
  }
  s += `<line class="dft" x1="${pct(d, d.def)}" y1="2" x2="${pct(d, d.def)}" y2="10"/>`;
  s += `<svg class="nx" x="${pct(d, P[d.key])}" y="12" overflow="visible"><path class="notch" d="M-7 -9 L7 -9 L0 0 Z"/></svg>`;
  return `<svg aria-hidden="true">${s}</svg>`;
}

// ---------------------------------------------------------------- controls
const controls = document.getElementById('controls');
const widgets = {};
const groupEls = {};
const fmtVal = (d, v) => {
  const dec = (String(d.step).split('.')[1] || '').length;
  return (+v).toFixed(dec);
};
for (const g of GROUPS) {
  const det = document.createElement('details');
  det.className = 'grp';
  det.open = g.open;
  const gi = GROUP_IDENT[g.id];
  const marks = gi ? `<span class="ids">${gi.slice(1).map((c) => idMark(gi[0], c)).join('')}</span>` : '<span></span>';
  det.innerHTML = `<summary>${marks}<span class="gh">${g.label}</span><span class="tw" aria-hidden="true"></span>`
    + `<span class="meta"><span class="gnote">${g.note}</span><span class="gchg"></span></span></summary>`;
  groupEls[g.id] = det;
  for (const d of PARAMS.filter((p) => p.group === g.id)) {
    const el = document.createElement('div');
    el.className = 'p' + (d.bool ? ' boolean' : '');
    el.dataset.key = d.key;
    const mark = IDENT[d.key] ? idMark(d.key.startsWith('tube') ? 'sq' : 'ci', IDENT[d.key]) : '';
    const hint = d.help ? `<p class="hint note" id="h_${d.key}">${d.help}</p>` : '';
    if (d.bool) {
      el.innerHTML = `<div class="top"><label class="chk"><input type="checkbox" id="c_${d.key}"${d.help ? ` aria-describedby="h_${d.key}"` : ''}>`
        + `<span class="box" aria-hidden="true"></span>${d.label}</label></div>${hint}`;
      const cb = el.querySelector('input');
      cb.checked = !!P[d.key];
      cb.addEventListener('change', () => { P[d.key] = cb.checked ? 1 : 0; changed(false, d.view); });
      widgets[d.key] = { set: (v) => { cb.checked = !!v; } };
    } else {
      el.innerHTML = `<div class="top"><span class="lab">${mark}<label for="n_${d.key}">${d.label}</label></span>`
        + `<button class="def" type="button" title="Back to the default">↺ ${fmtVal(d, d.def)}</button>`
        + `<span class="val"><input type="number" id="n_${d.key}" min="${d.min}" max="${d.max}" step="${d.step}"${d.help ? ` aria-describedby="h_${d.key}"` : ''}>`
        + `<span class="unit">${d.unit}</span></span></div>`
        + `<div class="ruler">${rulerSVG(d)}<input type="range" min="${d.min}" max="${d.max}" step="${d.step}" aria-label="${d.label}"></div>${hint}`;
      const num = el.querySelector('input[type=number]');
      const rng = el.querySelector('input[type=range]');
      const nx = el.querySelector('svg.nx');
      const show = (v) => {
        num.value = v; rng.value = v;
        nx.setAttribute('x', pct(d, v));
        el.classList.toggle('diff', Math.abs(v - d.def) > 1e-9);
      };
      const put = (v, live) => {
        if (!Number.isFinite(v)) v = P[d.key];
        P[d.key] = Math.min(d.max, Math.max(d.min, v));
        show(P[d.key]);
        changed(live, d.view);
      };
      show(P[d.key]);
      rng.addEventListener('input', () => put(+rng.value, true));
      rng.addEventListener('change', () => put(+rng.value, false));
      num.addEventListener('change', () => put(+num.value, false));
      rng.addEventListener('dblclick', () => put(d.def, false));
      el.querySelector('.def').addEventListener('click', () => put(d.def, false));
      widgets[d.key] = { set: show };
    }
    det.appendChild(el);
  }
  controls.appendChild(det);
}
const syncWidgets = () => { for (const k in widgets) widgets[k].set(P[k]); };

// Rose for change: each group says how many of its numbers are off the
// default, and Reset only lights up when there is something to reset.
const resetBtn = document.getElementById('reset');
function markChanges() {
  let total = 0;
  for (const g of GROUPS) {
    const n = PARAMS.filter((d) => d.group === g.id && Math.abs(P[d.key] - d.def) > 1e-9).length;
    total += n;
    groupEls[g.id].querySelector('.gchg').innerHTML = n ? ` · <span class="changed">${n} changed</span>` : '';
  }
  resetBtn.disabled = total === 0;
  resetBtn.textContent = total ? `Reset ${total} change${total > 1 ? 's' : ''}` : 'Reset';
}

// The dimension on the drawing that belongs to the control in use turns rose.
const DIMS = new Set(['tubeDia', 'shellHeight', 'bumpGap']);
controls.addEventListener('focusin', (e) => {
  const k = e.target.closest('.p')?.dataset.key;
  view.setActive(DIMS.has(k) ? k : null);
});
controls.addEventListener('focusout', () => view.setActive(null));
controls.addEventListener('pointerover', (e) => {
  const k = e.target.closest('.p')?.dataset.key;
  if (DIMS.has(k)) view.setActive(k);
});
controls.addEventListener('pointerout', (e) => {
  if (!controls.contains(document.activeElement)) view.setActive(null);
  else {
    const k = document.activeElement.closest('.p')?.dataset.key;
    view.setActive(DIMS.has(k) ? k : null);
  }
});

// ------------------------------------------------------------ page actions
const readoutBox = document.getElementById('readoutBox');
readoutBox.open = lsGet(OPEN) !== 'no';
// On the widest sheet a shut readout folds into a tab on the right edge.
const readoutShut = () => document.body.classList.toggle('ro-shut', !readoutBox.open);
readoutShut();
readoutBox.addEventListener('toggle', () => { readoutShut(); lsSet(OPEN, readoutBox.open ? 'yes' : 'no'); });

const hints = document.getElementById('hints');
hints.checked = lsGet(NOTES) !== 'focus';
const applyHints = () => document.body.classList.toggle('nohints', !hints.checked);
applyHints();
hints.addEventListener('change', () => { applyHints(); lsSet(NOTES, hints.checked ? 'all' : 'focus'); });

resetBtn.addEventListener('click', () => {
  P = { ...DEFAULTS }; syncWidgets(); changed(false);
});
document.getElementById('copy').addEventListener('click', async (e) => {
  const b = e.currentTarget;
  try { await navigator.clipboard.writeText(JSON.stringify(P, null, 2)); b.textContent = 'Copied'; }
  catch { b.textContent = 'Copy blocked'; }
  setTimeout(() => (b.textContent = 'Copy'), 1400);
});
// Paste opens an underline field under the header rather than a dialog.
const pasteBtn = document.getElementById('paste');
const pasteRow = document.getElementById('pasteRow');
const pasteText = document.getElementById('pasteText');
const pasteErr = document.getElementById('pasteErr');
const closePaste = () => { pasteRow.hidden = true; pasteBtn.setAttribute('aria-expanded', 'false'); pasteErr.textContent = ''; };
pasteBtn.addEventListener('click', () => {
  if (!pasteRow.hidden) { closePaste(); return; }
  pasteRow.hidden = false; pasteBtn.setAttribute('aria-expanded', 'true');
  pasteText.value = ''; pasteErr.textContent = ''; pasteText.focus();
});
document.getElementById('pasteCancel').addEventListener('click', closePaste);
pasteRow.addEventListener('submit', (e) => {
  e.preventDefault();
  const t = pasteText.value.trim();
  if (!t) { closePaste(); return; }
  try { P = sanitise(JSON.parse(t)); syncWidgets(); changed(false); closePaste(); }
  catch { pasteErr.textContent = 'That is not settings JSON.'; }
});
pasteText.addEventListener('keydown', (e) => { if (e.key === 'Escape') closePaste(); });

// ------------------------------------------------------------------- theme
const media = matchMedia('(prefers-color-scheme: dark)');
function setTheme(t) {
  if (t === 'light' || t === 'dark') document.documentElement.dataset.theme = t;
  else delete document.documentElement.dataset.theme;
  lsSet(THEME, t);
  view.recolor();
}
const themeNow = lsGet(THEME) || 'auto';
for (const r of document.querySelectorAll('input[name=theme]')) {
  r.checked = r.value === themeNow;
  r.addEventListener('change', () => r.checked && setTheme(r.value));
}
media.addEventListener('change', () => view.recolor());

// ------------------------------------------------------------------- scene
const view = createView(document.getElementById('view'), document.getElementById('overlay'));
view.recolor();
// a handle for tools/browsercheck.mjs to measure what actually got built
globalThis.__preview = { tube: view.tube, clipMesh: view.clipMesh, span: () => view.span() };

const radios = (name) => [...document.querySelectorAll(`input[name=${name}]`)];
const radioValue = (name) => radios(name).find((r) => r.checked)?.value;
for (const r of radios('tubeMode')) r.addEventListener('change', () => view.setTubeMode(radioValue('tubeMode')));
document.getElementById('showGear').addEventListener('change', (e) => view.setGear(e.target.checked));
document.getElementById('showBed').addEventListener('change', (e) => view.setBed(e.target.checked));
document.getElementById('section').addEventListener('change', (e) => {
  view.setSection(e.target.checked);
  document.body.classList.toggle('sectioned', e.target.checked);
});
document.getElementById('spin').addEventListener('change', (e) => view.setSpin(e.target.checked));

// ------------------------------------------------------------------ worker
const worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
const statusEl = document.getElementById('status');
const statusDot = document.getElementById('statusDot');
let seq = 0, busy = false, pending = null;
const quality = () => +radioValue('quality');
for (const r of radios('quality')) r.addEventListener('change', () => request(quality()));
const setStatus = (text, cls = '') => { statusEl.textContent = text; statusDot.className = 'sdot ' + cls; };

// dragging a slider gets a coarse mesh, letting go gets the real one
function changed(live, viewOnly) {
  save();
  markChanges();
  if (viewOnly) { view.setParams({ ...P }); return; }   // nothing in the field changed
  request(live ? Math.max(quality(), 0.9) : quality());
}

function request(res) {
  pending = { params: P, res, want: 'mesh' };
  pump();
}
function pump() {
  if (busy || !pending) return;
  busy = true;
  const job = pending; pending = null;
  setStatus('building…', 'busy');
  worker.postMessage({ id: ++seq, ...job });
}

worker.onerror = (e) => {
  setStatus('worker failed: ' + (e.message || e.type), 'fail');
  console.error('worker', e.message, e.filename, e.lineno);
  busy = false;
};

worker.onmessage = (ev) => {
  const m = ev.data;
  if (m.want === 'stl') { saveSTL(m); busy = false; pump(); return; }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(m.positions, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(m.normals, 3));
  geo.setIndex(new THREE.BufferAttribute(m.indices, 1));
  view.setMesh(geo);
  view.update(m.info, m.stats, { ...P });
  readout(m.info, m.stats);
  setStatus(`${(m.stats.tris / 1000).toFixed(0)}k triangles · ${m.res.toFixed(2)} mm grid · ${m.ms.toFixed(0)} ms`);
  busy = false;
  pump();
};

// ----------------------------------------------------------------- readout
const fmt = (v, n = 1) => (Math.abs(v) < 1e-9 ? 0 : v).toFixed(n);
const sgn = (v, n = 1) => { const s = fmt(v, n); return s.startsWith('-') ? '−' + s.slice(1) : s; };
// drawn rather than typed: Plex has no cross, and its tick reads as a root sign
const GLYPH = {
  ok: '<svg class="vg" viewBox="0 0 12 12" role="img" aria-label="ok"><path d="M1.5 6.5 L4.8 9.5 L10.5 2.5"/></svg>',
  warn: '<svg class="vg" viewBox="0 0 12 12" role="img" aria-label="marginal"><path d="M6 1.5 V7.5 M6 9.6 V10.6"/></svg>',
  bad: '<svg class="vg" viewBox="0 0 12 12" role="img" aria-label="fails"><path d="M2 2 L10 10 M10 2 L2 10"/></svg>',
};
// row: [label, value, unit, verdict?, why?]
function row(label, value, unit, verdict, why) {
  const cls = verdict ? ` v-${verdict}` : '';
  const note = why ? `<span class="note">${verdict ? GLYPH[verdict] : ''}${why}</span>` : '';
  return `<div class="rr${cls}"><span>${label}</span><span class="rv">${value}</span><span class="unit">${unit}</span>${note}</div>`;
}
const head = (t) => `<p class="rh">${t}</p>`;
function readout(info, stats) {
  const size = [stats.max[0] - stats.min[0], stats.max[1] - stats.min[1], stats.max[2] - stats.min[2]];
  const test = !!P.testPiece;
  // The verdicts use the same limits the model's own warnings and notes use.
  const travel = P.airGap <= P.pusherReach ? ['bad', 'the shell hits the tube first']
    : P.airGap < P.pusherReach + 0.5 ? ['warn', 'only just enough air'] : ['ok', 'clears the tube'];
  const hookLow = Math.min(info.hookA, info.hookB);
  const hook = test ? [null, 'test piece: not meant to hold']
    : hookLow < 0.3 ? ['bad', 'friction, not the lips, holds it on']
    : hookLow < 1 ? ['warn', 'holds, with little margin'] : ['ok', 'the lips hold it on'];
  const pFit = info.pusherFit <= 0 ? ['bad', 'lands on the rim'] : info.pusherFit < 0.1 ? ['warn', 'binds if a layer is off'] : ['ok', null];
  const lFit = info.locatorFit <= 0 ? ['bad', 'will not go in'] : info.locatorFit < 0.15 ? ['warn', 'tight for wet hands'] : ['ok', null];
  const below = (z) => (z < -1e-9 ? 'below the bottom edge' : null);
  const curl = info.arch.curl > 0.5;
  const rows = [
    head('Part'),
    row('Overall size', `${fmt(size[0])} × ${fmt(size[1])} × ${fmt(size[2])}`, 'mm'),
    row('Shell height', fmt(info.H), 'mm'),
    row('Tallest point', fmt(stats.max[2]), 'mm'),
    row('Volume', fmt(stats.volume / 1000, 2), 'cm³'),
    row('Mass in TPU', `≈ ${fmt((stats.volume / 1000) * 1.21, 0)}`, 'g'),
    head('Pegs'),
    row(`${idMark('ci', 'cobalt')} Pusher height`, sgn(info.pusher.z), 'mm', null, below(info.pusher.z)),
    row(`${idMark('ci', 'violet')} Locator height`, sgn(info.locator.z), 'mm', null, below(info.locator.z)),
    row('Centres apart', fmt(info.separation), 'mm'),
    ...(info.around ? [row('Locator round the tube', sgn(info.around), 'mm')] : []),
    row('Pusher clearance', fmt(info.pusherFit, 2), 'mm', pFit[0], pFit[1] && pFit[1]),
    row('Locator clearance', fmt(info.locatorFit, 2), 'mm', lFit[0], lFit[1] && lFit[1]),
    row('Pusher peg / tip ⌀', `${fmt(info.pusher.tipR * 2)} / ${fmt(info.pusher.face * 2)}`, 'mm'),
    row('Pusher stands proud', fmt(info.pusher.peg), 'mm'),
    row('Locator peg / tip ⌀', `${fmt(info.locator.tipR * 2)} / ${fmt(info.locator.face * 2)}`, 'mm'),
    row('Locator stands proud', fmt(info.locator.peg), 'mm'),
    head('Hold and push'),
    row('Push travel / air gap', `${fmt(P.pusherReach)} / ${fmt(P.airGap)}`, 'mm', travel[0], travel[1]),
    row('Lip hook past the tube', `${fmt(Math.max(info.hookA, 0))} / ${fmt(Math.max(info.hookB, 0))}`, 'mm', hook[0], hook[1]),
    row('Arms from the pegs', `${fmt(info.armA, 0)} / ${fmt(info.armB, 0)}`, '°'),
    row('Lip curl', curl ? fmt(info.arch.curl, 0) : 'none', curl ? '°' : ''),
    ...(curl ? [
      row('Lip radius', Math.abs(info.arch.rhoA - info.arch.rhoB) < 0.05 ? fmt(info.arch.rhoA) : `${fmt(info.arch.rhoA)} / ${fmt(info.arch.rhoB)}`, 'mm'),
      row('Lip stands off the tube', fmt(info.arch.rise), 'mm'),
    ] : []),
    row('Ends grown up / down', `${fmt(info.lift)} / ${fmt(info.drop)}`, 'mm'),
  ];
  document.getElementById('readout').innerHTML = rows.join('');
  document.getElementById('messages').innerHTML =
    info.warn.map((w) => `<div class="msg warn">${w}</div>`).join('') +
    info.note.map((n) => `<div class="msg note">${n}</div>`).join('');
  // The messages live inside the readout, so the summary has to carry the news
  // when it is shut.
  const nw = info.warn.length, nn = info.note.length;
  const badge = document.getElementById('msgCount');
  badge.className = 'meta' + (nw ? ' warn' : '');
  const parts = [];
  if (nw) parts.push(`✗ ${nw} warning${nw > 1 ? 's' : ''}`);
  if (nn) parts.push(`${nn} note${nn > 1 ? 's' : ''}`);
  badge.textContent = parts.length ? parts.join(' · ') : 'no warnings';
}

// ------------------------------------------------------------------- STL
document.getElementById('stl').addEventListener('click', () => {
  setStatus('meshing for export…', 'busy');
  worker.postMessage({ id: ++seq, params: P, res: 0.3, want: 'stl' });
});
function saveSTL(m) {
  const name = (P.testPiece ? 'button-pusher-test-piece' : 'button-pusher') +
    `-${P.tubeDia}mm-gap${P.bumpGap}-wall${P.wall}.stl`;
  const url = URL.createObjectURL(new Blob([m.stl], { type: 'model/stl' }));
  const a = document.createElement('a');
  a.href = url; a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  setStatus(`saved ${name} · ${(m.stats.tris / 1000).toFixed(0)}k triangles`);
}

markChanges();
request(quality());
