/* GRX · Pizarra táctica de LoL. Todo en el navegador: se guarda en localStorage y se comparte por enlace. */
(() => {
'use strict';
const $ = id => document.getElementById(id);
const NS = 'http://www.w3.org/2000/svg';
const ASSET = '../assets/lol/';
const CH = window.CHAMPS || [];
const CHN = Object.fromEntries(CH.map(c => [c[0], c[1]]));
const COLS = { b: '#4f8fe8', r: '#e8544e', g: '#f0d896', w: '#e9edf3', t: '#0ac8b9' };
const COLN = { b: 'Azul', r: 'Rojo', g: 'Dorado', w: 'Blanco', t: 'Turquesa' };
const ROLES = ['T', 'J', 'M', 'A', 'S'];
const ROLEN = { T: 'Top', J: 'Jungla', M: 'Mid', A: 'ADC', S: 'Support' };
const VISION = 61; // ~900 unidades de juego
const KEY = 'grx-mapa-v1', LIB = 'grx-mapa-lib';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const norm = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
const g2v = (x, y) => [x / 14870 * 1000, 1000 - y / 14980 * 1000];
const uid = () => Math.random().toString(36).slice(2, 9);

/* Estructuras del mapa (coordenadas de juego aproximadas). */
const CAMPS = [[3800, 7950, 'blue'], [2100, 8420, 'gromp'], [3780, 6440, 'wolves'], [7000, 5420, 'raptors'], [7770, 4030, 'red'], [8400, 2700, 'krugs'],
  [11030, 6990, 'blue'], [12700, 6440, 'gromp'], [11010, 8380, 'wolves'], [7850, 9500, 'raptors'], [7100, 10900, 'red'], [6400, 12250, 'krugs'],
  [4400, 9600, 'scuttle'], [10500, 5170, 'scuttle']];
const OBJ = [[4950, 10400, 'baron', 'Barón · Larvas · Heraldo'], [9866, 4414, 'dragon', 'Dragón']];
const TOWERS = { b: [[981, 10441], [1512, 6699], [1169, 4287], [5846, 6396], [5048, 4812], [3651, 3696], [10504, 1029], [6919, 1483], [4281, 1253], [1748, 2270], [2177, 1807]],
  r: [[4318, 13875], [7943, 13411], [10481, 13650], [8955, 8510], [9767, 10113], [11134, 11207], [13866, 4505], [13327, 8226], [13624, 10572], [12611, 13084], [13052, 12612]] };

const PRESET = {
  lane: { b: { T: [78, 250], J: [300, 575], M: [440, 565], A: [745, 925], S: [710, 935] }, r: { T: [250, 75], J: [700, 425], M: [560, 435], A: [925, 745], S: [935, 710] } },
  base: { b: { T: [45, 900], J: [70, 935], M: [100, 960], A: [40, 960], S: [75, 975] }, r: { T: [955, 100], J: [930, 65], M: [900, 40], A: [960, 40], S: [925, 25] } },
};
const newTokens = (p = 'lane') => ['b', 'r'].flatMap(s => ROLES.map(r => ({ id: s + r, side: s, role: r, c: null, h: false, x: PRESET[p][s][r][0], y: PRESET[p][s][r][1] })));
const newScene = () => ({ tokens: newTokens(), items: [], note: '' });
const fresh = () => fix({ v: 1, title: 'Jugada sin título', scenes: [newScene()], cur: 0, layers: { camps: true, obj: true, towers: true, vision: true } });
const MAPS = { tac: ['2D', 'rift-tactico.webp'], rift: ['Grieta', 'rift-grieta.webp'], relief: ['Relieve', 'rift-relieve.webp'] };
/* Valores que faltan en jugadas guardadas antes de que existieran (fondo del mapa y ajustes de Medir). */
function fix(s) { if (!MAPS[s.mapa]) s.mapa = 'tac'; s.meas = { ms: 345, rc: 8, side: 'b', ...(s.meas || {}) }; return s; }

let S = load(), undo = [], redo = [], tool = 'move', col = 'g', sel = null, drag = null, pickFor = null, pendA = null;
const scene = () => S.scenes[S.cur];

function load() { try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.v === 1 && s.scenes?.length) return fix(s); } catch (e) { } return fresh(); }
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { } }
function snap() { undo.push(JSON.stringify(S)); if (undo.length > 150) undo.shift(); redo = []; }
function doUndo() { const h = undo.pop(); if (!h) return toast('Nada que deshacer'); redo.push(JSON.stringify(S)); S = JSON.parse(h); sel = null; renderAll(); save(); }
function doRedo() { const h = redo.pop(); if (!h) return toast('Nada que rehacer'); undo.push(JSON.stringify(S)); S = JSON.parse(h); sel = null; renderAll(); save(); }
let tt; function toast(m) { const t = $('toast'); t.textContent = m; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 2200); }
const el = (tag, attrs = {}, parent) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; };

/* ---------- herramientas ---------- */
const ICON = {
  move: '<path d="M12 2v20M2 12h20M12 2l-3 3M12 2l3 3M12 22l-3-3M12 22l3-3M2 12l3-3M2 12l3 3M22 12l-3-3M22 12l-3 3"/>',
  pen: '<path d="M4 20l4-1 11-11-3-3L5 16z"/><path d="M14 6l3 3"/>',
  arrow: '<path d="M4 20L19 5"/><path d="M10 5h9v9"/>',
  zone: '<circle cx="12" cy="12" r="8" stroke-dasharray="3 3"/>',
  text: '<path d="M5 5h14M12 5v15"/>',
  ward: '<path d="M2 12s4-6 10-6 10 6 10 6-4 6-10 6S2 12 2 12z"/><circle cx="12" cy="12" r="3" fill="#f5d142" stroke="#f5d142"/>',
  ctrl: '<path d="M2 12s4-6 10-6 10 6 10 6-4 6-10 6S2 12 2 12z"/><circle cx="12" cy="12" r="3" fill="#e05cc2" stroke="#e05cc2"/>',
  erase: '<path d="M8 20h12M4 15l9-9 6 6-7 7H8z"/>',
  ruler: '<circle cx="5" cy="18" r="2.5"/><circle cx="19" cy="6" r="2.5"/><path d="M7 16.5l1.5-1.5M10.5 13l1.5-1.5M14 9.5l1.5-1.5" stroke-width="2.4"/><path d="M15 17.5a3.5 3.5 0 1 0 7 0 3.5 3.5 0 1 0-7 0M18.5 16v1.6l1 .8"/>',
  clear: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
};
/* Orden = tecla numérica: lo principal (mover, dibujar, borrar) en 1-5; medir, wards y texto después. */
const TOOLS = [['move', 'Mover', 'V'], ['pen', 'Lápiz', 'P'], ['arrow', 'Flecha', 'A'], ['zone', 'Círculo', 'C'], ['erase', 'Borrar', 'E'],
  ['ruler', 'Medir', 'M'], ['ward', 'Ward', 'W'], ['ctrl', 'Control', 'Q'], ['text', 'Texto', 'T']];
const TOOLN = { ward: 'Ward (visión)', ctrl: 'Ward de control', ruler: 'Medir tiempo A → B', zone: 'Círculo (zona)' };
function renderTools() {
  const b = ([k, n, kb], i) => `<button type="button" class="tl" data-tool="${k}" title="${TOOLN[k] || n} · tecla ${i + 1} o ${kb}" aria-label="${TOOLN[k] || n} (tecla ${i + 1})" aria-pressed="${tool === k}"><b class="num">${i + 1}</b><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICON[k]}</svg><span>${n}</span></button>`;
  $('tools').innerHTML = TOOLS.slice(0, 5).map((t, i) => b(t, i)).join('') + '<hr>' + TOOLS.slice(5).map((t, i) => b(t, i + 5)).join('') +
    '<hr><div class="sws">' + Object.keys(COLS).map(k => `<button type="button" class="sw" data-col="${k}" title="Color ${COLN[k]}" aria-label="Color ${COLN[k]}" aria-pressed="${col === k}"><i style="background:${COLS[k]}"></i></button>`).join('') + '</div>' +
    `<hr><button type="button" class="tl clr" data-clear="1" title="Limpiar mapa: borra todos los dibujos, wards y medidas de esta escena (Mayús + Supr). Ctrl+Z lo recupera." aria-label="Limpiar mapa"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICON.clear}</svg><span>Limpiar</span></button>`;
  $('map').setAttribute('class', 't-' + tool + (VB && isMoved() ? ' zoomed' : ''));
}
function setTool(t) { tool = t; sel = null; cancelRuler(); renderTools(); renderItems(); renderTokens(false); }
function clearMap() {
  cancelRuler();
  if (!scene().items.length) return toast('El mapa ya está limpio');
  snap(); scene().items = []; sel = null; renderItems(); save(); toast('Mapa limpio. Ctrl+Z lo recupera.');
}

/* ---------- capas fijas ---------- */
function renderLayers() {
  const L = S.layers;
  $('bg').setAttribute('href', ASSET + 'map/' + MAPS[S.mapa][1]);
  const lt = $('l-towers'), lc = $('l-camps'), lo = $('l-obj');
  lt.innerHTML = lc.innerHTML = lo.innerHTML = '';
  if (L.towers) for (const s of ['b', 'r']) for (const [x, y] of TOWERS[s]) { const [vx, vy] = g2v(x, y); el('rect', { x: vx - 7, y: vy - 7, width: 14, height: 14, rx: 3, fill: COLS[s], stroke: '#090d14', 'stroke-width': 2.5, transform: `rotate(45 ${vx} ${vy})`, opacity: .9 }, lt); }
  if (L.camps) for (const [x, y, k] of CAMPS) { const [vx, vy] = g2v(x, y); const r = k === 'scuttle' ? 13 : 14; el('circle', { cx: vx, cy: vy, r: r + 2, fill: '#090d14', opacity: .8 }, lc); const im = el('image', { href: ASSET + 'map/' + k + '.webp', x: vx - r, y: vy - r, width: r * 2, height: r * 2, 'clip-path': 'url(#tokclip)' }, lc); im.setAttribute('pointer-events', 'none'); }
  if (L.obj) for (const [x, y, k, n] of OBJ) { const [vx, vy] = g2v(x, y); el('circle', { cx: vx, cy: vy, r: 24, fill: '#090d14', stroke: '#c8a45c', 'stroke-width': 2.5 }, lo); el('image', { href: ASSET + 'map/' + k + '.webp', x: vx - 21, y: vy - 21, width: 42, height: 42, 'clip-path': 'url(#tokclip)' }, lo); el('title', {}, lo).textContent = n; }
  for (const g of [lt, lc, lo]) g.setAttribute('pointer-events', 'none');
}

/* ---------- medir: camino A* sobre la rejilla de paso (paso.js) ---------- */
const GN = 250, GC = 1000 / GN;
const FOUNT = { b: [43, 958], r: [956, 42] }; // fuentes, en coordenadas de la pizarra
const WALK = (() => {
  const g = new Uint8Array(GN * GN); let b = '';
  try { b = atob(window.RIFT_WALK || ''); } catch (e) { }
  if (b.length * 8 < GN * GN) return null;
  for (let i = 0; i < GN * GN; i++) g[i] = (b.charCodeAt(i >> 3) >> (7 - (i & 7))) & 1;
  return g;
})();
const gdist = (ax, ay, bx, by) => Math.hypot((bx - ax) * 14.87, (by - ay) * 14.98); // unidades de juego
const cellOf = (x, y) => [Math.max(0, Math.min(GN - 1, Math.floor(x / GC))), Math.max(0, Math.min(GN - 1, Math.floor(y / GC)))];
const okCell = (cx, cy) => cx >= 0 && cy >= 0 && cx < GN && cy < GN && WALK[cy * GN + cx] === 1;
function nearWalk(cx, cy) {
  if (okCell(cx, cy)) return [cx, cy];
  for (let r = 1; r < 30; r++) { let best = null, bd = 1e9; for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { if (Math.max(Math.abs(dx), Math.abs(dy)) !== r || !okCell(cx + dx, cy + dy)) continue; const d = dx * dx + dy * dy; if (d < bd) { bd = d; best = [cx + dx, cy + dy]; } } if (best) return best; }
  return null;
}
function sight(ax, ay, bx, by) { // ¿se ve de una celda a otra sin cruzar muro?
  const n = Math.ceil(Math.hypot(bx - ax, by - ay) * 2);
  for (let i = 1; i < n; i++) { const t = i / n; if (!okCell(Math.round(ax + (bx - ax) * t), Math.round(ay + (by - ay) * t))) return false; }
  return true;
}
function astar(s, t) {
  const N = GN * GN, gs = new Float32Array(N).fill(Infinity), from = new Int32Array(N).fill(-1), done = new Uint8Array(N);
  const si = s[1] * GN + s[0], ti = t[1] * GN + t[0], tx = t[0], ty = t[1];
  const h = i => { const dx = Math.abs(i % GN - tx), dy = Math.abs((i / GN | 0) - ty); return Math.max(dx, dy) + .4142 * Math.min(dx, dy); };
  const heap = [[h(si), si]]; gs[si] = 0;
  const push = it => { heap.push(it); let i = heap.length - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
  const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return top; };
  while (heap.length) {
    const [, i] = pop(); if (done[i]) continue; done[i] = 1;
    if (i === ti) break;
    const x = i % GN, y = i / GN | 0;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dy) continue; const nx = x + dx, ny = y + dy;
      if (!okCell(nx, ny) || (dx && dy && (!okCell(x + dx, y) || !okCell(x, y + dy)))) continue;
      const j = ny * GN + nx, g = gs[i] + (dx && dy ? 1.4142 : 1);
      if (g < gs[j]) { gs[j] = g; from[j] = i; push([g + h(j), j]); }
    }
  }
  if (!done[ti]) return null;
  const path = []; for (let i = ti; i !== -1; i = from[i]) path.push([i % GN, i / GN | 0]);
  path.reverse();
  const out = [path[0]]; let k = 0; // tirar de la cuerda: quedarse solo con los giros
  while (k < path.length - 1) { let j = path.length - 1; while (j > k + 1 && !sight(path[k][0], path[k][1], path[j][0], path[j][1])) j--; out.push(path[j]); k = j; }
  return out;
}
const RCACHE = new Map();
/* Camino de a a b en coordenadas de pizarra: { pts, len (unidades de juego), real (false = línea recta, sin rejilla) }. */
function route(a, b) {
  const straight = { pts: [a, b], len: gdist(a[0], a[1], b[0], b[1]), real: false };
  if (!WALK) return straight;
  const s = nearWalk(...cellOf(...a)), t = nearWalk(...cellOf(...b));
  if (!s || !t) return straight;
  const key = s + '|' + t;
  let cells = RCACHE.get(key);
  if (cells === undefined) { cells = astar(s, t); if (RCACHE.size > 300) RCACHE.clear(); RCACHE.set(key, cells); }
  if (!cells) return straight;
  const mid = cells.slice(1, -1).map(([x, y]) => [(x + .5) * GC, (y + .5) * GC]);
  const pts = [a, ...mid, b];
  let len = 0; for (let i = 1; i < pts.length; i++) len += gdist(pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1]);
  return { pts, len, real: true };
}
const f1 = n => n.toLocaleString('es-ES', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
function measure(it) {
  const M = S.meas, ms = Math.max(50, +M.ms || 345), rc = Math.max(0, +M.rc || 0);
  const w = route([it.x1, it.y1], [it.x2, it.y2]), back = route(FOUNT[M.side] || FOUNT.b, [it.x2, it.y2]);
  return { w, back, walk: w.len / ms, home: rc + back.len / ms, homeWalk: back.len / ms, ms, rc };
}
function pointAt(pts, frac) { // punto a una fracción de la longitud de la polilínea
  let tot = 0; const seg = []; for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(d); tot += d; }
  let r = tot * frac; for (let i = 0; i < seg.length; i++) { if (r <= seg[i] || i === seg.length - 1) { const t = seg[i] ? Math.min(1, r / seg[i]) : 0; return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t]; } r -= seg[i]; }
  return pts[0];
}
function drawRuler(it, parent, a) {
  const g = el('g', a, parent), m = measure(it), d = 'M' + m.w.pts.map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L');
  el('path', { d, fill: 'none', stroke: 'transparent', 'stroke-width': 22 }, g);
  el('path', { d, fill: 'none', stroke: '#0b0708', 'stroke-opacity': .7, 'stroke-width': 8, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, g);
  el('path', { d, fill: 'none', stroke: '#f6ecd9', 'stroke-width': 3.5, 'stroke-dasharray': '1 8', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, g);
  for (const [x, y, s] of [[it.x1, it.y1, 'A'], [it.x2, it.y2, 'B']]) {
    el('circle', { cx: x, cy: y, r: 12, fill: '#dcb46a', stroke: '#0b0708', 'stroke-width': 3 }, g);
    el('text', { x, y: y + .5, 'text-anchor': 'middle', 'dominant-baseline': 'central', 'font-family': 'Montserrat, Arial, sans-serif', 'font-weight': 900, 'font-size': 14, fill: '#1a0d10' }, g).textContent = s;
  }
  const [lx, ly] = pointAt(m.w.pts, .5), l1 = `${m.w.real ? '' : '≈ '}${f1(m.walk)} s andando`, l2 = `basear ${f1(m.home)} s`;
  const w = Math.max(l1.length * 8, l2.length * 7.2) + 20, bx = Math.max(2, Math.min(998 - w, lx - w / 2)), by = Math.max(2, Math.min(950, ly - 54));
  el('rect', { x: bx, y: by, width: w, height: 44, rx: 9, fill: '#0b0708', 'fill-opacity': .9, stroke: '#dcb46a', 'stroke-width': 1.5 }, g);
  const t = el('text', { x: bx + w / 2, y: by + 18, 'text-anchor': 'middle', 'font-family': 'Inter, Arial, sans-serif', 'font-weight': 800, 'font-size': 14, fill: '#f6ecd9' }, g); t.textContent = l1;
  const t2 = el('text', { x: bx + w / 2, y: by + 36, 'text-anchor': 'middle', 'font-family': 'Inter, Arial, sans-serif', 'font-weight': 700, 'font-size': 12.5, fill: '#dcb46a' }, g); t2.textContent = l2;
  return g;
}
function renderMeasure() {
  const box = $('meas-out'); if (!box) return;
  const rs = scene().items.filter(i => i.t === 'ruler'), it = rs.find(i => i.id === sel) || rs[rs.length - 1];
  if (!it) { box.innerHTML = `<p class="hint">Pulsa <b>6</b> (Medir), haz clic en el punto A y luego en el B, o arrastra de A a B.</p>`; return; }
  const m = measure(it), diff = m.home - m.walk, side = S.meas.side === 'r' ? 'roja' : 'azul';
  box.innerHTML = `<div class="mrow"><span>Andando A → B</span><b>${m.w.real ? '' : '≈ '}${f1(m.walk)} s</b></div>
    <div class="mrow"><span>Basear y volver a B<small>recall ${f1(m.rc)} s + ${f1(m.homeWalk)} s desde la fuente ${side}</small></span><b>${f1(m.home)} s</b></div>
    <p class="verdict ${diff >= 0 ? 'walk' : 'home'}">${Math.abs(diff) < .05 ? 'Tardas lo mismo de las dos formas.' : diff > 0 ? `Andando llegas <b>${f1(diff)} s antes</b>.` : `Baseando llegas <b>${f1(-diff)} s antes</b>.`}</p>
    <p class="hint">${Math.round(m.w.len)} unidades a ${m.ms} de velocidad.${m.w.real ? ' El camino esquiva muros (aproximado).' : ' Línea recta: no se encontró camino.'}</p>`;
}
function cancelRuler() { if (!pendA) return; pendA = null; $('l-draft').innerHTML = ''; }

/* ---------- dibujos ---------- */
const smooth = pts => { if (pts.length < 3) return 'M' + pts.map(p => p.join(' ')).join('L'); let d = `M${pts[0][0]} ${pts[0][1]}`; for (let i = 1; i < pts.length - 1; i++) { const mx = (pts[i][0] + pts[i + 1][0]) / 2, my = (pts[i][1] + pts[i + 1][1]) / 2; d += `Q${pts[i][0]} ${pts[i][1]} ${mx.toFixed(1)} ${my.toFixed(1)}`; } const l = pts[pts.length - 1]; return d + `L${l[0]} ${l[1]}`; };
function drawItem(it, parent, preview) {
  const c = COLS[it.col] || COLS.g, a = { 'data-id': it.id, class: 'it' + (sel === it.id ? ' sel' : '') };
  if (preview) a.opacity = .8;
  if (it.t === 'pen') return el('path', { ...a, d: smooth(it.pts), fill: 'none', stroke: c, 'stroke-width': 5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, parent);
  if (it.t === 'arrow') { const g = el('g', a, parent); el('line', { x1: it.x1, y1: it.y1, x2: it.x2, y2: it.y2, stroke: 'transparent', 'stroke-width': 22 }, g); el('line', { x1: it.x1, y1: it.y1, x2: it.x2, y2: it.y2, stroke: c, 'stroke-width': 6, 'stroke-linecap': 'round', 'marker-end': `url(#ah-${it.col})` }, g); return g; }
  if (it.t === 'zone') return el('circle', { ...a, cx: it.x, cy: it.y, r: Math.max(8, it.r), fill: c, 'fill-opacity': .16, stroke: c, 'stroke-width': 3, 'stroke-dasharray': '10 7' }, parent);
  if (it.t === 'text') { const t = el('text', { ...a, x: it.x, y: it.y, fill: c, 'font-family': 'Montserrat, Arial, sans-serif', 'font-weight': 800, 'font-size': 28, 'text-anchor': 'middle', 'dominant-baseline': 'middle', 'paint-order': 'stroke', stroke: '#090d14', 'stroke-width': 7, 'stroke-linejoin': 'round' }, parent); t.textContent = it.s; return t; }
  if (it.t === 'ruler') return drawRuler(it, parent, a);
  if (it.t === 'ward') {
    const g = el('g', a, parent), wc = it.k === 'c' ? '#e05cc2' : '#f5d142';
    if (S.layers.vision) el('circle', { cx: it.x, cy: it.y, r: VISION, fill: wc, 'fill-opacity': .08, stroke: wc, 'stroke-opacity': .55, 'stroke-width': 2, 'stroke-dasharray': '6 6' }, g);
    el('path', { d: `M${it.x} ${it.y - 12} L${it.x + 9} ${it.y} L${it.x} ${it.y + 12} L${it.x - 9} ${it.y}Z`, fill: wc, stroke: COLS[it.side] || '#090d14', 'stroke-width': 3 }, g);
    return g;
  }
}
function renderItems() { const L = $('l-items'); L.innerHTML = ''; for (const it of scene().items) drawItem(it, L); renderMeasure(); }

/* ---------- fichas ---------- */
function renderTokens(animate) {
  const L = $('l-tokens');
  for (const t of scene().tokens) {
    let g = L.querySelector(`[data-tok="${t.id}"]`);
    if (!g) { g = el('g', { class: 'tok', 'data-tok': t.id }, L); }
    const key = (t.c || '') + '|' + (sel === t.id);
    if (g.dataset.k !== key) {
      g.dataset.k = key; g.innerHTML = ''; g.classList.toggle('sel', sel === t.id);
      const sc = COLS[t.side];
      el('circle', { r: 26, fill: t.c ? '#090d14' : sc, stroke: '#090d14', 'stroke-width': 3 }, g);
      if (t.c) el('image', { href: `${ASSET}champ/${encodeURIComponent(t.c)}.webp`, x: -24, y: -24, width: 48, height: 48, 'clip-path': 'url(#tokclip)' }, g);
      else { const tx = el('text', { 'text-anchor': 'middle', 'dominant-baseline': 'central', 'font-family': 'Montserrat, Arial, sans-serif', 'font-weight': 900, 'font-size': 22, fill: '#fff' }, g); tx.textContent = t.role; }
      el('circle', { class: 'ring', r: 25, fill: 'none', stroke: sc, 'stroke-width': 5 }, g);
      if (t.c) { el('circle', { cx: 19, cy: 19, r: 10, fill: sc, stroke: '#090d14', 'stroke-width': 2 }, g); const b = el('text', { x: 19, y: 19.5, 'text-anchor': 'middle', 'dominant-baseline': 'central', 'font-family': 'Inter, Arial, sans-serif', 'font-weight': 800, 'font-size': 11, fill: '#fff' }, g); b.textContent = t.role; }
      el('title', {}, g).textContent = `${t.side === 'b' ? 'Azul' : 'Rojo'} · ${ROLEN[t.role]}${t.c ? ' · ' + (CHN[t.c] || t.c) : ''}`;
    }
    g.classList.toggle('anim', !!animate);
    g.style.display = t.h ? 'none' : '';
    g.style.transform = `translate(${t.x}px, ${t.y}px)`;
  }
  if (animate) setTimeout(() => L.querySelectorAll('.anim').forEach(x => x.classList.remove('anim')), 700);
}
function renderRoster() {
  $('roster').innerHTML = scene().tokens.map(t => `<button type="button" class="${t.side} ${t.h ? 'off' : ''}" data-pick="${t.id}" title="Elegir campeón">${t.c ? `<img src="${ASSET}champ/${encodeURIComponent(t.c)}.webp" alt="">` : `<span class="ph">${t.role}</span>`}<span>${ROLEN[t.role]}${t.c ? ' · ' + esc(CHN[t.c] || t.c) : ''}</span></button>`).join('');
}

/* ---------- escenas y panel ---------- */
function renderScenes() {
  $('scenes').innerHTML = S.scenes.map((_, i) => `<button type="button" data-scene="${i}" aria-pressed="${i === S.cur}" title="Escena ${i + 1}">${i + 1}</button>`).join('');
  $('note').value = scene().note || '';
  $('b-sdel').disabled = S.scenes.length < 2;
  const cap = $('caption'); cap.textContent = scene().note || ''; cap.hidden = !document.body.classList.contains('pres') || !scene().note;
}
function renderMeasUI() {
  if (document.activeElement !== $('m-ms')) $('m-ms').value = S.meas.ms;
  if (document.activeElement !== $('m-rc')) $('m-rc').value = S.meas.rc;
  $('m-side').querySelectorAll('[data-side]').forEach(b => b.setAttribute('aria-pressed', b.dataset.side === S.meas.side));
}
function renderLayersUI() {
  $('mapstyle').innerHTML = Object.entries(MAPS).map(([k, [n]]) => `<button type="button" data-map="${k}" aria-pressed="${S.mapa === k}">${n}</button>`).join('');
  renderMeasUI();
  const L = S.layers, n = { camps: 'Campamentos', obj: 'Objetivos', towers: 'Torres', vision: 'Visión de wards' };
  $('layers').innerHTML = Object.keys(n).map(k => `<label><input type="checkbox" data-layer="${k}" ${L[k] ? 'checked' : ''}>${n[k]}</label>`).join('');
}
function renderAll(animate) { $('title').value = S.title; renderLayers(); renderItems(); renderTokens(animate); renderRoster(); renderScenes(); renderLayersUI(); }
function goScene(i) { if (i < 0 || i >= S.scenes.length || i === S.cur) return; S.cur = i; sel = null; renderItems(); renderTokens(true); renderRoster(); renderScenes(); save(); }

/* ---------- interacción con el mapa ---------- */
const svg = $('map');
function pt(e) { const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; const r = p.matrixTransform(svg.getScreenCTM().inverse()); return [Math.max(0, Math.min(1000, +r.x.toFixed(1))), Math.max(0, Math.min(1000, +r.y.toFixed(1)))]; }
const findTok = e => e.target.closest?.('.tok');
const findIt = e => e.target.closest?.('.it');
const sideOfCol = () => (col === 'r' ? 'r' : 'b');

/* ---------- zoom y desplazamiento: rueda (o Ctrl + rueda si la página tiene scroll), pellizco, arrastrar el fondo ---------- */
const VB = { x: 0, y: 0, w: 1000 };
const ZMIN = 125; // 800 %
function isMoved() { return VB.w < 1000 || Math.abs(VB.x) > .5 || Math.abs(VB.y) > .5; }
function setVB() {
  VB.w = Math.max(ZMIN, Math.min(1000, VB.w));
  // se puede mover aunque no haya zoom: siempre queda al menos media pantalla de mapa a la vista
  const pad = VB.w / 2;
  VB.x = Math.max(-pad, Math.min(1000 - VB.w + pad, VB.x)); VB.y = Math.max(-pad, Math.min(1000 - VB.w + pad, VB.y));
  svg.setAttribute('viewBox', `${VB.x.toFixed(2)} ${VB.y.toFixed(2)} ${VB.w.toFixed(2)} ${VB.w.toFixed(2)}`);
  const z = Math.round(1000 / VB.w * 100), b = $('zoomb');
  b.hidden = !isMoved(); b.textContent = z === 100 ? 'Centrar' : z + ' %';
  svg.classList.toggle('zoomed', isMoved());
}
function zoomAt(cx, cy, f) {
  const r = svg.getBoundingClientRect(), mx = VB.x + (cx - r.left) / r.width * VB.w, my = VB.y + (cy - r.top) / r.height * VB.w;
  const nw = Math.max(ZMIN, Math.min(1000, VB.w * f));
  VB.x = mx - (mx - VB.x) * nw / VB.w; VB.y = my - (my - VB.y) * nw / VB.w; VB.w = nw; setVB();
}
const resetZoom = () => { VB.x = VB.y = 0; VB.w = 1000; setVB(); };
const pageScrolls = () => document.scrollingElement.scrollHeight > innerHeight + 2;
svg.addEventListener('wheel', e => {
  if (!e.ctrlKey && !e.metaKey && pageScrolls()) return; // en móvil/tablet la rueda sigue moviendo la página
  e.preventDefault(); // evita el zoom de la página
  zoomAt(e.clientX, e.clientY, Math.exp(Math.max(-1, Math.min(1, e.deltaY / 100)) * 0.22));
}, { passive: false });
const startPan = e => { drag = { kind: 'pan', sx: e.clientX, sy: e.clientY, x: VB.x, y: VB.y }; svg.setPointerCapture(e.pointerId); svg.classList.add('panning'); };
$('zoomb').addEventListener('click', resetZoom);

/* Dos dedos: pellizcar para zoom y arrastrar para moverse (cancela lo que hiciera el primer dedo). */
const PTR = new Map();
function startPinch() {
  if (drag && drag.kind === 'tok' && drag.moved) save();
  $('l-draft').innerHTML = ''; svg.classList.remove('panning');
  const [a, b] = [...PTR.values()], r = svg.getBoundingClientRect();
  const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
  drag = { kind: 'pinch', d0: Math.hypot(a.x - b.x, a.y - b.y) || 1, w0: VB.w, bx: VB.x + (mx - r.left) / r.width * VB.w, by: VB.y + (my - r.top) / r.height * VB.w };
}
function movePinch() {
  const [a, b] = [...PTR.values()], r = svg.getBoundingClientRect(), mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
  VB.w = Math.max(ZMIN, Math.min(1000, drag.w0 * drag.d0 / (Math.hypot(a.x - b.x, a.y - b.y) || 1)));
  VB.x = drag.bx - (mx - r.left) / r.width * VB.w; VB.y = drag.by - (my - r.top) / r.height * VB.w; setVB();
}

function eraseAt(e) { // borrar arrastrando: lo que toque el puntero
  const t = document.elementFromPoint(e.clientX, e.clientY), it = t?.closest?.('#l-items .it');
  if (!it) return;
  if (!drag.snapped) { snap(); drag.snapped = true; }
  scene().items = scene().items.filter(x => x.id !== it.dataset.id); renderItems(); save();
}

svg.addEventListener('pointerdown', e => {
  if (e.isPrimary) PTR.clear();
  PTR.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (PTR.size === 2) { try { svg.setPointerCapture(e.pointerId); } catch (_) { } return startPinch(); }
  if (PTR.size > 2) return;
  if (e.button === 1) { e.preventDefault(); return startPan(e); } // rueda pulsada
  if (e.button !== 0) return;
  const p = pt(e), tk = findTok(e), it = findIt(e);
  if (tool === 'erase') {
    if (it) { snap(); scene().items = scene().items.filter(x => x.id !== it.dataset.id); renderItems(); save(); drag = { kind: 'erase', snapped: true }; }
    else if (tk) { snap(); scene().tokens.find(x => x.id === tk.dataset.tok).h = true; renderTokens(); renderRoster(); save(); }
    else drag = { kind: 'erase', snapped: false };
    if (drag) svg.setPointerCapture(e.pointerId);
    return;
  }
  if (tool === 'move') {
    if (tk) { const t = scene().tokens.find(x => x.id === tk.dataset.tok); sel = t.id; drag = { kind: 'tok', t, off: [p[0] - t.x, p[1] - t.y], moved: false }; renderTokens(); renderItems(); }
    else if (it) { sel = it.dataset.id; drag = { kind: 'it', it: scene().items.find(x => x.id === sel), last: p, moved: false }; renderItems(); renderTokens(); }
    else { sel = null; renderItems(); renderTokens(); return startPan(e); }
    if (drag) { svg.setPointerCapture(e.pointerId); }
    return;
  }
  if (tool === 'ward' || tool === 'ctrl') { snap(); scene().items.push({ id: uid(), t: 'ward', k: tool === 'ctrl' ? 'c' : 'y', side: sideOfCol(), x: p[0], y: p[1] }); renderItems(); save(); return; }
  if (tool === 'text') { e.preventDefault(); openText(e, p); return; }
  if (tool === 'ruler' && pendA) { // segundo clic: punto B
    const it2 = { ...pendA, x2: p[0], y2: p[1] }; pendA = null; $('l-draft').innerHTML = '';
    if (Math.hypot(it2.x2 - it2.x1, it2.y2 - it2.y1) > 4) { snap(); scene().items.push(it2); sel = it2.id; renderItems(); save(); }
    return;
  }
  svg.setPointerCapture(e.pointerId);
  if (tool === 'pen') drag = { kind: 'pen', it: { id: uid(), t: 'pen', col, pts: [p] } };
  if (tool === 'arrow') drag = { kind: 'arrow', it: { id: uid(), t: 'arrow', col, x1: p[0], y1: p[1], x2: p[0], y2: p[1] } };
  if (tool === 'zone') drag = { kind: 'zone', it: { id: uid(), t: 'zone', col, x: p[0], y: p[1], r: 0 } };
  if (tool === 'ruler') drag = { kind: 'ruler', it: { id: uid(), t: 'ruler', x1: p[0], y1: p[1], x2: p[0], y2: p[1] } };
  preview();
});
svg.addEventListener('pointermove', e => {
  if (PTR.has(e.pointerId)) PTR.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (drag && drag.kind === 'pinch') { if (PTR.size >= 2) movePinch(); return; }
  if (!drag) { if (pendA && tool === 'ruler') { const p = pt(e); pendA.x2 = p[0]; pendA.y2 = p[1]; previewRuler(pendA); } return; }
  if (drag.kind === 'pan') { const r = svg.getBoundingClientRect(), k = VB.w / r.width; VB.x = drag.x - (e.clientX - drag.sx) * k; VB.y = drag.y - (e.clientY - drag.sy) * k; setVB(); return; }
  if (drag.kind === 'erase') return eraseAt(e);
  const p = pt(e);
  if (drag.kind === 'tok') { if (!drag.moved) { snap(); drag.moved = true; } drag.t.x = +(p[0] - drag.off[0]).toFixed(1); drag.t.y = +(p[1] - drag.off[1]).toFixed(1); renderTokens(); return; }
  if (drag.kind === 'it') {
    if (!drag.moved) { snap(); drag.moved = true; }
    const dx = p[0] - drag.last[0], dy = p[1] - drag.last[1], it = drag.it; drag.last = p;
    if (it.t === 'pen') it.pts = it.pts.map(([x, y]) => [+(x + dx).toFixed(1), +(y + dy).toFixed(1)]);
    else if (it.t === 'arrow' || it.t === 'ruler') { it.x1 += dx; it.y1 += dy; it.x2 += dx; it.y2 += dy; }
    else { it.x += dx; it.y += dy; }
    renderItems(); return;
  }
  const it = drag.it;
  if (drag.kind === 'pen') { const l = it.pts[it.pts.length - 1]; if (Math.hypot(p[0] - l[0], p[1] - l[1]) > 3) it.pts.push(p); }
  if (drag.kind === 'arrow' || drag.kind === 'ruler') { it.x2 = p[0]; it.y2 = p[1]; }
  if (drag.kind === 'zone') it.r = +Math.hypot(p[0] - it.x, p[1] - it.y).toFixed(1);
  preview();
});
function endDrag(e) {
  if (e) PTR.delete(e.pointerId);
  if (!drag) return;
  if (drag.kind === 'pinch') { if (PTR.size < 2) { drag = null; PTR.clear(); } return; }
  const d = drag; drag = null; $('l-draft').innerHTML = '';
  if (d.kind === 'pan') { svg.classList.remove('panning'); return; }
  if (d.kind === 'erase') return;
  if (d.kind === 'tok' || d.kind === 'it') { if (d.moved) save(); return; }
  const it = d.it;
  if (it.t === 'ruler' && Math.hypot(it.x2 - it.x1, it.y2 - it.y1) <= 12) { // fue un clic: falta el punto B
    pendA = { ...it, x2: it.x1, y2: it.y1 }; previewRuler(pendA); toast('Punto A puesto. Haz clic en el punto B (Esc cancela).'); return;
  }
  const ok = (it.t === 'pen' && it.pts.length > 1) || ((it.t === 'arrow' || it.t === 'ruler') && Math.hypot(it.x2 - it.x1, it.y2 - it.y1) > 12) || (it.t === 'zone' && it.r > 8);
  if (ok) { snap(); scene().items.push(it); if (it.t === 'ruler') sel = it.id; renderItems(); save(); }
}
svg.addEventListener('pointerup', endDrag);
svg.addEventListener('pointercancel', endDrag);
svg.addEventListener('lostpointercapture', e => { if (PTR.has(e.pointerId) && !(e.buttons & 1)) endDrag(e); });
let rulerRaf = 0;
function previewRuler(it) { // el camino se recalcula como mucho una vez por fotograma
  if (rulerRaf) return;
  rulerRaf = requestAnimationFrame(() => {
    rulerRaf = 0; const L = $('l-draft'); L.innerHTML = '';
    if (it !== pendA && (!drag || drag.it !== it)) return;
    if (Math.hypot(it.x2 - it.x1, it.y2 - it.y1) < 4) { el('circle', { cx: it.x1, cy: it.y1, r: 12, fill: '#dcb46a', stroke: '#0b0708', 'stroke-width': 3 }, L); return; }
    drawItem(it, L, true);
  });
}
function preview() { if (drag.it.t === 'ruler') return previewRuler(drag.it); const L = $('l-draft'); L.innerHTML = ''; drawItem(drag.it, L, true); }
svg.addEventListener('dblclick', e => { const tk = findTok(e); if (tk) openPicker(tk.dataset.tok); });

function openText(e, p) {
  const ti = $('textin'), st = $('stage').getBoundingClientRect();
  ti.hidden = false; ti.value = ''; ti.style.left = Math.min(st.width - 230, e.clientX - st.left) + 'px'; ti.style.top = (e.clientY - st.top - 18) + 'px';
  ti.dataset.x = p[0]; ti.dataset.y = p[1]; ti.focus();
}
function commitText() { const ti = $('textin'); if (ti.hidden) return; const v = ti.value.trim(); ti.hidden = true; if (!v) return; snap(); scene().items.push({ id: uid(), t: 'text', col, x: +ti.dataset.x, y: +ti.dataset.y, s: v.slice(0, 40) }); renderItems(); save(); }
$('textin').addEventListener('keydown', e => { if (e.key === 'Enter') commitText(); if (e.key === 'Escape') { $('textin').hidden = true; } e.stopPropagation(); });
$('textin').addEventListener('blur', commitText);

/* ---------- selector de campeón ---------- */
function openPicker(id) {
  pickFor = id; const t = scene().tokens.find(x => x.id === id);
  $('pk-t').textContent = `${t.side === 'b' ? 'Azul' : 'Rojo'} · ${ROLEN[t.role]}`;
  $('pk-none').textContent = t.h ? 'Mostrar ficha' : 'Sin campeón';
  $('pk-q').value = ''; gridPicker(); $('picker').showModal(); setTimeout(() => $('pk-q').focus(), 0);
}
function gridPicker() {
  const q = norm($('pk-q').value), t = scene().tokens.find(x => x.id === pickFor);
  const list = CH.filter(([k, n, p]) => q ? norm(n).includes(q) || norm(k).includes(q) : p.includes(t.role));
  const rest = q ? [] : CH.filter(([k, n, p]) => !p.includes(t.role));
  const item = ([k, n]) => `<button type="button" data-ch="${k}"><img src="${ASSET}champ/${encodeURIComponent(k)}.webp" alt="" loading="lazy"><span>${esc(n)}</span></button>`;
  $('pk-g').innerHTML = list.map(item).join('') + (rest.length ? `<p class="hint" style="grid-column:1/-1;margin-top:6px">Otros campeones</p>` + rest.map(item).join('') : '');
}
function assign(c) {
  snap(); const id = pickFor, t0 = scene().tokens.find(x => x.id === id);
  for (const sc of S.scenes) { const t = sc.tokens.find(x => x.id === id); if (t) { t.c = c; t.h = false; } } // el campeón vale para todas las escenas
  if (!c && t0) t0.h = false;
  $('picker').close(); renderTokens(); renderRoster(); save();
}
$('pk-q').addEventListener('input', gridPicker);
$('pk-q').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); const b = $('pk-g').querySelector('[data-ch]'); if (b) assign(b.dataset.ch); } });
$('pk-g').addEventListener('click', e => { const b = e.target.closest('[data-ch]'); if (b) assign(b.dataset.ch); });
$('pk-none').addEventListener('click', () => { const t = scene().tokens.find(x => x.id === pickFor); if (t.h) { snap(); t.h = false; $('picker').close(); renderTokens(); renderRoster(); save(); } else assign(null); });

/* ---------- panel ---------- */
$('tools').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.tool) setTool(b.dataset.tool); if (b.dataset.col) { col = b.dataset.col; renderTools(); } if (b.dataset.clear) clearMap(); });
$('scenes').addEventListener('click', e => { const b = e.target.closest('[data-scene]'); if (b) goScene(+b.dataset.scene); });
$('b-sadd').addEventListener('click', () => { snap(); const c = scene(); const n = { tokens: JSON.parse(JSON.stringify(c.tokens)), items: c.items.filter(i => i.t === 'ward').map(i => ({ ...i, id: uid() })), note: '' }; S.scenes.splice(S.cur + 1, 0, n); S.cur++; sel = null; renderAll(); save(); toast(`Escena ${S.cur + 1}: mismas posiciones y wards, sin dibujos`); });
$('b-sdup').addEventListener('click', () => { snap(); const n = JSON.parse(JSON.stringify(scene())); n.items.forEach(i => i.id = uid()); S.scenes.splice(S.cur + 1, 0, n); S.cur++; renderAll(); save(); });
$('b-sdel').addEventListener('click', () => { if (S.scenes.length < 2) return; snap(); S.scenes.splice(S.cur, 1); S.cur = Math.max(0, S.cur - 1); renderAll(); save(); toast('Escena borrada. Deshacer la recupera.'); });
$('note').addEventListener('input', e => { scene().note = e.target.value; save(); });
$('note').addEventListener('focus', () => snap());
$('roster').addEventListener('click', e => { const b = e.target.closest('[data-pick]'); if (b) openPicker(b.dataset.pick); });
const place = p => { snap(); for (const t of scene().tokens) { [t.x, t.y] = PRESET[p][t.side][t.role]; t.h = false; } renderTokens(true); renderRoster(); save(); };
$('p-lane').addEventListener('click', () => place('lane'));
$('p-base').addEventListener('click', () => place('base'));
$('p-hide').addEventListener('click', () => { snap(); scene().tokens.forEach(t => t.h = true); renderTokens(); renderRoster(); save(); toast('Fichas quitadas. Pulsa un jugador para volver a ponerlo.'); });
$('layers').addEventListener('change', e => { const k = e.target.dataset.layer; if (!k) return; S.layers[k] = e.target.checked; renderLayers(); renderItems(); save(); });
$('b-clear').addEventListener('click', clearMap);
$('mapstyle').addEventListener('click', e => { const b = e.target.closest('[data-map]'); if (!b) return; S.mapa = b.dataset.map; renderLayers(); renderLayersUI(); save(); });
/* Ajustes de Medir: velocidad, tiempo de recall y lado de la fuente (valen para todas las medidas). */
$('m-ms').addEventListener('input', e => { const v = +e.target.value; if (v >= 100 && v <= 1500) { S.meas.ms = v; renderItems(); save(); } });
$('m-rc').addEventListener('input', e => { const v = +e.target.value; if (v >= 0 && v <= 30) { S.meas.rc = v; renderItems(); save(); } });
$('m-side').addEventListener('click', e => { const b = e.target.closest('[data-side]'); if (!b) return; S.meas.side = b.dataset.side; renderMeasUI(); renderItems(); save(); });
$('title').addEventListener('change', e => { snap(); S.title = e.target.value.trim() || 'Jugada sin título'; save(); });
$('b-undo').addEventListener('click', doUndo);
$('b-redo').addEventListener('click', doRedo);

/* ---------- presentar ---------- */
$('b-pres').addEventListener('click', async () => { document.body.classList.add('pres'); sel = null; renderTokens(); renderScenes(); try { await document.documentElement.requestFullscreen(); } catch (e) { } toast('Flechas para cambiar de escena · Esc para salir'); });
document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && document.body.classList.contains('pres')) { document.body.classList.remove('pres'); renderScenes(); } });

/* ---------- teclado ---------- */
document.addEventListener('keydown', e => {
  if (e.target.matches('input,textarea') || $('picker').open || $('lib').open) return;
  const k = e.key.toLowerCase();
  if ((e.ctrlKey || e.metaKey) && k === 'z') { e.preventDefault(); return e.shiftKey ? doRedo() : doUndo(); }
  if ((e.ctrlKey || e.metaKey) && k === 'y') { e.preventDefault(); return doRedo(); }
  if (e.key === '0' && !e.altKey) { e.preventDefault(); return resetZoom(); }
  if ((e.key === '+' || e.key === '-') && !e.ctrlKey && !e.metaKey) { const r = svg.getBoundingClientRect(); return zoomAt(r.left + r.width / 2, r.top + r.height / 2, e.key === '+' ? 0.8 : 1.25); }
  if (e.key === 'ArrowRight') return goScene(S.cur + 1);
  if (e.key === 'ArrowLeft') return goScene(S.cur - 1);
  if (e.key === 'Escape' && pendA) return cancelRuler();
  if (e.key === 'Escape' && document.body.classList.contains('pres')) { document.body.classList.remove('pres'); renderScenes(); return; }
  if (e.key === 'Delete' && e.shiftKey) return clearMap();
  if (/^[1-9]$/.test(e.key) && !e.ctrlKey && !e.metaKey && !e.altKey && TOOLS[+e.key - 1]) { e.preventDefault(); return setTool(TOOLS[+e.key - 1][0]); }
  if ((e.key === 'Delete' || e.key === 'Backspace') && sel) { snap(); const t = scene().tokens.find(x => x.id === sel); if (t) t.h = true; else scene().items = scene().items.filter(x => x.id !== sel); sel = null; renderItems(); renderTokens(); renderRoster(); save(); return; }
  const map = { v: 'move', p: 'pen', a: 'arrow', c: 'zone', t: 'text', w: 'ward', q: 'ctrl', e: 'erase', m: 'ruler' };
  if (map[k] && !e.ctrlKey && !e.metaKey && !e.altKey) setTool(map[k]);
});

/* ---------- compartir por enlace ---------- */
const b64u = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const ub64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
async function pack(obj) { const raw = new TextEncoder().encode(JSON.stringify(obj)); if (!window.CompressionStream) return 'j' + b64u(raw); const z = await new Response(new Blob([raw]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer(); return 'z' + b64u(z); }
async function unpack(s) { const t = s[0], bytes = ub64(s.slice(1)); const raw = t === 'z' ? await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer() : bytes; return JSON.parse(new TextDecoder().decode(raw)); }
$('b-share').addEventListener('click', async () => {
  const url = location.origin + location.pathname + '#p=' + await pack(S);
  try { await navigator.clipboard.writeText(url); toast('Enlace copiado: quien lo abra verá esta jugada'); }
  catch (e) { const ta = document.createElement('textarea'); ta.value = url; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove(); toast('Enlace copiado'); }
});

/* ---------- exportar PNG ---------- */
async function toDataURL(u) { const b = await (await fetch(u)).blob(); return new Promise(r => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(b); }); }
$('b-png').addEventListener('click', async () => {
  try {
    toast('Preparando imagen…'); sel = null; renderTokens(); renderItems();
    const clone = svg.cloneNode(true); clone.setAttribute('viewBox', '0 0 1000 1000'); clone.setAttribute('width', 2000); clone.setAttribute('height', 2000); clone.removeAttribute('class');
    clone.querySelectorAll('.tok').forEach(g => { const m = /translate\(([-\d.]+)px,\s*([-\d.]+)px\)/.exec(g.style.transform); g.removeAttribute('style'); if (m) g.setAttribute('transform', `translate(${m[1]} ${m[2]})`); if (g.style.display === 'none') g.remove(); });
    scene().tokens.forEach(t => { if (t.h) clone.querySelector(`[data-tok="${t.id}"]`)?.remove(); });
    const cache = {};
    for (const im of clone.querySelectorAll('image')) { const h = new URL(im.getAttribute('href'), location.href).href; im.setAttribute('href', cache[h] || (cache[h] = await toDataURL(h))); }
    const blob = new Blob([new XMLSerializer().serializeToString(clone)], { type: 'image/svg+xml' });
    const img = new Image(); img.src = URL.createObjectURL(blob); await img.decode();
    const cv = document.createElement('canvas'); cv.width = cv.height = 2000; const cx = cv.getContext('2d'); cx.drawImage(img, 0, 0, 2000, 2000);
    const note = scene().note; if (note) { cx.font = '700 44px Inter, Arial, sans-serif'; cx.textAlign = 'center'; const w = Math.min(1900, cx.measureText(note).width + 60); cx.fillStyle = 'rgba(9,13,20,.88)'; cx.fillRect(1000 - w / 2, 1880, w, 80); cx.fillStyle = '#e9edf3'; cx.fillText(note, 1000, 1936, 1840); }
    const a = document.createElement('a'); a.href = cv.toDataURL('image/png'); a.download = `${(S.title || 'jugada').replace(/[^\w\- áéíóúñ]/gi, '').trim() || 'jugada'} - escena ${S.cur + 1}.png`; a.click();
    URL.revokeObjectURL(img.src); toast('Imagen descargada');
  } catch (e) { toast('No se pudo exportar la imagen'); }
});

/* ---------- mis jugadas ---------- */
const libGet = () => { try { return JSON.parse(localStorage.getItem(LIB)) || []; } catch (e) { return []; } };
const libSet = l => { try { localStorage.setItem(LIB, JSON.stringify(l)); } catch (e) { toast('No hay espacio para guardar'); } };
function renderLib() {
  const l = libGet();
  $('lib-l').innerHTML = l.length ? l.map((x, i) => `<li><b>${esc(x.name)}</b><small>${esc(x.date)} · ${x.s.scenes.length} esc.</small><button class="btn" type="button" data-open="${i}">Abrir</button><button class="btn" type="button" data-del="${i}" aria-label="Borrar ${esc(x.name)}">Borrar</button></li>`).join('') : '<li><small>Aún no hay jugadas guardadas.</small></li>';
}
$('b-lib').addEventListener('click', () => { renderLib(); $('lib').showModal(); });
$('lib-save').addEventListener('click', () => { const l = libGet(), name = S.title || 'Jugada'; const i = l.findIndex(x => x.name === name); const e = { name, date: new Date().toLocaleString('es-ES', { dateStyle: 'short', timeStyle: 'short' }), s: JSON.parse(JSON.stringify(S)) }; if (i >= 0) l[i] = e; else l.unshift(e); libSet(l); renderLib(); toast(i >= 0 ? 'Jugada actualizada' : 'Jugada guardada'); });
$('lib-new').addEventListener('click', () => { snap(); S = fresh(); sel = null; renderAll(); save(); $('lib').close(); toast('Jugada nueva. Deshacer recupera la anterior.'); });
$('lib-l').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const l = libGet();
  if (b.dataset.open) { snap(); S = fix(JSON.parse(JSON.stringify(l[+b.dataset.open].s))); sel = null; renderAll(); save(); $('lib').close(); toast('Jugada abierta'); }
  if (b.dataset.del) { l.splice(+b.dataset.del, 1); libSet(l); renderLib(); }
});

/* ---------- arranque ---------- */
async function fromHash() {
  if (!location.hash.startsWith('#p=')) return false;
  try { const s = await unpack(location.hash.slice(3)); if (s && s.v === 1 && s.scenes?.length) { undo.push(JSON.stringify(S)); S = fix(s); S.cur = 0; sel = null; save(); toast('Jugada cargada desde el enlace'); } }
  catch (e) { toast('El enlace de la jugada no es válido'); }
  history.replaceState(null, '', location.pathname);
  return true;
}
window.addEventListener('hashchange', async () => { if (await fromHash()) renderAll(); });
(async () => { await fromHash(); renderTools(); renderAll(); })();
})();
