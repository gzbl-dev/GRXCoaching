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
const fresh = () => ({ v: 1, title: 'Jugada sin título', scenes: [newScene()], cur: 0, layers: { camps: true, obj: true, towers: true, vision: true } });

let S = load(), undo = [], redo = [], tool = 'move', col = 'g', sel = null, drag = null, pickFor = null;
const scene = () => S.scenes[S.cur];

function load() { try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.v === 1 && s.scenes?.length) return s; } catch (e) { } return fresh(); }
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
};
const TOOLS = [['move', 'Mover', 'V'], ['pen', 'Lápiz', 'P'], ['arrow', 'Flecha', 'A'], ['zone', 'Zona', 'C'], ['text', 'Texto', 'T'], ['ward', 'Ward (visión)', 'W'], ['ctrl', 'Ward de control', 'Q'], ['erase', 'Borrar', 'E']];
function renderTools() {
  $('tools').innerHTML = TOOLS.map(([k, n, kb]) => `<button type="button" data-tool="${k}" title="${n} (${kb})" aria-label="${n}" aria-pressed="${tool === k}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICON[k]}</svg><kbd>${kb}</kbd></button>`).join('') +
    '<hr>' + Object.keys(COLS).map(k => `<button type="button" class="sw" data-col="${k}" title="Color ${COLN[k]}" aria-label="Color ${COLN[k]}" aria-pressed="${col === k}"><i style="background:${COLS[k]}"></i></button>`).join('');
  $('map').setAttribute('class', 't-' + tool);
}
function setTool(t) { tool = t; sel = null; renderTools(); renderItems(); renderTokens(false); }

/* ---------- capas fijas ---------- */
function renderLayers() {
  const L = S.layers;
  const lt = $('l-towers'), lc = $('l-camps'), lo = $('l-obj');
  lt.innerHTML = lc.innerHTML = lo.innerHTML = '';
  if (L.towers) for (const s of ['b', 'r']) for (const [x, y] of TOWERS[s]) { const [vx, vy] = g2v(x, y); el('rect', { x: vx - 7, y: vy - 7, width: 14, height: 14, rx: 3, fill: COLS[s], stroke: '#090d14', 'stroke-width': 2.5, transform: `rotate(45 ${vx} ${vy})`, opacity: .9 }, lt); }
  if (L.camps) for (const [x, y, k] of CAMPS) { const [vx, vy] = g2v(x, y); const r = k === 'scuttle' ? 13 : 14; el('circle', { cx: vx, cy: vy, r: r + 2, fill: '#090d14', opacity: .8 }, lc); const im = el('image', { href: ASSET + 'map/' + k + '.webp', x: vx - r, y: vy - r, width: r * 2, height: r * 2, 'clip-path': 'url(#tokclip)' }, lc); im.setAttribute('pointer-events', 'none'); }
  if (L.obj) for (const [x, y, k, n] of OBJ) { const [vx, vy] = g2v(x, y); el('circle', { cx: vx, cy: vy, r: 24, fill: '#090d14', stroke: '#c8a45c', 'stroke-width': 2.5 }, lo); el('image', { href: ASSET + 'map/' + k + '.webp', x: vx - 21, y: vy - 21, width: 42, height: 42, 'clip-path': 'url(#tokclip)' }, lo); el('title', {}, lo).textContent = n; }
  for (const g of [lt, lc, lo]) g.setAttribute('pointer-events', 'none');
}

/* ---------- dibujos ---------- */
const smooth = pts => { if (pts.length < 3) return 'M' + pts.map(p => p.join(' ')).join('L'); let d = `M${pts[0][0]} ${pts[0][1]}`; for (let i = 1; i < pts.length - 1; i++) { const mx = (pts[i][0] + pts[i + 1][0]) / 2, my = (pts[i][1] + pts[i + 1][1]) / 2; d += `Q${pts[i][0]} ${pts[i][1]} ${mx.toFixed(1)} ${my.toFixed(1)}`; } const l = pts[pts.length - 1]; return d + `L${l[0]} ${l[1]}`; };
function drawItem(it, parent, preview) {
  const c = COLS[it.col] || COLS.g, a = { 'data-id': it.id, class: 'it' + (sel === it.id ? ' sel' : '') };
  if (preview) a.opacity = .8;
  if (it.t === 'pen') return el('path', { ...a, d: smooth(it.pts), fill: 'none', stroke: c, 'stroke-width': 5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, parent);
  if (it.t === 'arrow') { const g = el('g', a, parent); el('line', { x1: it.x1, y1: it.y1, x2: it.x2, y2: it.y2, stroke: 'transparent', 'stroke-width': 22 }, g); el('line', { x1: it.x1, y1: it.y1, x2: it.x2, y2: it.y2, stroke: c, 'stroke-width': 6, 'stroke-linecap': 'round', 'marker-end': `url(#ah-${it.col})` }, g); return g; }
  if (it.t === 'zone') return el('circle', { ...a, cx: it.x, cy: it.y, r: Math.max(8, it.r), fill: c, 'fill-opacity': .16, stroke: c, 'stroke-width': 3, 'stroke-dasharray': '10 7' }, parent);
  if (it.t === 'text') { const t = el('text', { ...a, x: it.x, y: it.y, fill: c, 'font-family': 'Montserrat, Arial, sans-serif', 'font-weight': 800, 'font-size': 28, 'text-anchor': 'middle', 'dominant-baseline': 'middle', 'paint-order': 'stroke', stroke: '#090d14', 'stroke-width': 7, 'stroke-linejoin': 'round' }, parent); t.textContent = it.s; return t; }
  if (it.t === 'ward') {
    const g = el('g', a, parent), wc = it.k === 'c' ? '#e05cc2' : '#f5d142';
    if (S.layers.vision) el('circle', { cx: it.x, cy: it.y, r: VISION, fill: wc, 'fill-opacity': .08, stroke: wc, 'stroke-opacity': .55, 'stroke-width': 2, 'stroke-dasharray': '6 6' }, g);
    el('path', { d: `M${it.x} ${it.y - 12} L${it.x + 9} ${it.y} L${it.x} ${it.y + 12} L${it.x - 9} ${it.y}Z`, fill: wc, stroke: COLS[it.side] || '#090d14', 'stroke-width': 3 }, g);
    return g;
  }
}
function renderItems() { const L = $('l-items'); L.innerHTML = ''; for (const it of scene().items) drawItem(it, L); }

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
function renderLayersUI() {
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

/* ---------- zoom: Ctrl + rueda (o pellizco en el trackpad), arrastrar para moverse ---------- */
const VB = { x: 0, y: 0, w: 1000 };
const ZMIN = 125; // 800 %
function setVB() {
  VB.w = Math.max(ZMIN, Math.min(1000, VB.w));
  VB.x = Math.max(0, Math.min(1000 - VB.w, VB.x)); VB.y = Math.max(0, Math.min(1000 - VB.w, VB.y));
  svg.setAttribute('viewBox', `${VB.x.toFixed(2)} ${VB.y.toFixed(2)} ${VB.w.toFixed(2)} ${VB.w.toFixed(2)}`);
  const z = Math.round(1000 / VB.w * 100), b = $('zoomb');
  b.hidden = z === 100; b.textContent = z + ' %';
  svg.classList.toggle('zoomed', z !== 100);
}
function zoomAt(cx, cy, f) {
  const r = svg.getBoundingClientRect(), mx = VB.x + (cx - r.left) / r.width * VB.w, my = VB.y + (cy - r.top) / r.height * VB.w;
  const nw = Math.max(ZMIN, Math.min(1000, VB.w * f));
  VB.x = mx - (mx - VB.x) * nw / VB.w; VB.y = my - (my - VB.y) * nw / VB.w; VB.w = nw; setVB();
}
const resetZoom = () => { VB.x = VB.y = 0; VB.w = 1000; setVB(); };
svg.addEventListener('wheel', e => {
  if (!e.ctrlKey && !e.metaKey) return;
  e.preventDefault(); // evita el zoom de la página
  zoomAt(e.clientX, e.clientY, Math.exp(Math.max(-1, Math.min(1, e.deltaY / 100)) * 0.22));
}, { passive: false });
const startPan = e => { drag = { kind: 'pan', sx: e.clientX, sy: e.clientY, x: VB.x, y: VB.y }; svg.setPointerCapture(e.pointerId); svg.classList.add('panning'); };
$('zoomb').addEventListener('click', resetZoom);

svg.addEventListener('pointerdown', e => {
  if (e.button === 1 && VB.w < 1000) { e.preventDefault(); return startPan(e); } // rueda pulsada
  if (e.button !== 0) return;
  const p = pt(e), tk = findTok(e), it = findIt(e);
  if (tool === 'erase') {
    if (it) { snap(); scene().items = scene().items.filter(x => x.id !== it.dataset.id); renderItems(); save(); }
    else if (tk) { snap(); scene().tokens.find(x => x.id === tk.dataset.tok).h = true; renderTokens(); renderRoster(); save(); }
    return;
  }
  if (tool === 'move') {
    if (tk) { const t = scene().tokens.find(x => x.id === tk.dataset.tok); sel = t.id; drag = { kind: 'tok', t, off: [p[0] - t.x, p[1] - t.y], moved: false }; renderTokens(); }
    else if (it) { sel = it.dataset.id; drag = { kind: 'it', it: scene().items.find(x => x.id === sel), last: p, moved: false }; renderItems(); }
    else { sel = null; renderItems(); renderTokens(); if (VB.w < 1000) return startPan(e); }
    if (drag) { svg.setPointerCapture(e.pointerId); }
    return;
  }
  if (tool === 'ward' || tool === 'ctrl') { snap(); scene().items.push({ id: uid(), t: 'ward', k: tool === 'ctrl' ? 'c' : 'y', side: sideOfCol(), x: p[0], y: p[1] }); renderItems(); save(); return; }
  if (tool === 'text') { e.preventDefault(); openText(e, p); return; }
  svg.setPointerCapture(e.pointerId);
  if (tool === 'pen') drag = { kind: 'pen', it: { id: uid(), t: 'pen', col, pts: [p] } };
  if (tool === 'arrow') drag = { kind: 'arrow', it: { id: uid(), t: 'arrow', col, x1: p[0], y1: p[1], x2: p[0], y2: p[1] } };
  if (tool === 'zone') drag = { kind: 'zone', it: { id: uid(), t: 'zone', col, x: p[0], y: p[1], r: 0 } };
  preview();
});
svg.addEventListener('pointermove', e => {
  if (!drag) return;
  if (drag.kind === 'pan') { const r = svg.getBoundingClientRect(), k = VB.w / r.width; VB.x = drag.x - (e.clientX - drag.sx) * k; VB.y = drag.y - (e.clientY - drag.sy) * k; setVB(); return; }
  const p = pt(e);
  if (drag.kind === 'tok') { if (!drag.moved) { snap(); drag.moved = true; } drag.t.x = +(p[0] - drag.off[0]).toFixed(1); drag.t.y = +(p[1] - drag.off[1]).toFixed(1); renderTokens(); return; }
  if (drag.kind === 'it') {
    if (!drag.moved) { snap(); drag.moved = true; }
    const dx = p[0] - drag.last[0], dy = p[1] - drag.last[1], it = drag.it; drag.last = p;
    if (it.t === 'pen') it.pts = it.pts.map(([x, y]) => [+(x + dx).toFixed(1), +(y + dy).toFixed(1)]);
    else if (it.t === 'arrow') { it.x1 += dx; it.y1 += dy; it.x2 += dx; it.y2 += dy; }
    else { it.x += dx; it.y += dy; }
    renderItems(); return;
  }
  const it = drag.it;
  if (drag.kind === 'pen') { const l = it.pts[it.pts.length - 1]; if (Math.hypot(p[0] - l[0], p[1] - l[1]) > 3) it.pts.push(p); }
  if (drag.kind === 'arrow') { it.x2 = p[0]; it.y2 = p[1]; }
  if (drag.kind === 'zone') it.r = +Math.hypot(p[0] - it.x, p[1] - it.y).toFixed(1);
  preview();
});
function endDrag() {
  if (!drag) return;
  const d = drag; drag = null; $('l-draft').innerHTML = '';
  if (d.kind === 'pan') { svg.classList.remove('panning'); return; }
  if (d.kind === 'tok' || d.kind === 'it') { if (d.moved) save(); return; }
  const it = d.it;
  const ok = (it.t === 'pen' && it.pts.length > 1) || (it.t === 'arrow' && Math.hypot(it.x2 - it.x1, it.y2 - it.y1) > 12) || (it.t === 'zone' && it.r > 8);
  if (ok) { snap(); scene().items.push(it); renderItems(); save(); }
}
svg.addEventListener('pointerup', endDrag);
svg.addEventListener('pointercancel', endDrag);
function preview() { const L = $('l-draft'); L.innerHTML = ''; drawItem(drag.it, L, true); }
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
$('tools').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.tool) setTool(b.dataset.tool); if (b.dataset.col) { col = b.dataset.col; renderTools(); } });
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
$('b-clear').addEventListener('click', () => { if (!scene().items.length) return; snap(); scene().items = []; renderItems(); save(); toast('Dibujos borrados. Deshacer los recupera.'); });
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
  if (e.key === 'Escape' && document.body.classList.contains('pres')) { document.body.classList.remove('pres'); renderScenes(); return; }
  if ((e.key === 'Delete' || e.key === 'Backspace') && sel) { snap(); const t = scene().tokens.find(x => x.id === sel); if (t) t.h = true; else scene().items = scene().items.filter(x => x.id !== sel); sel = null; renderItems(); renderTokens(); renderRoster(); save(); return; }
  const map = { v: 'move', p: 'pen', a: 'arrow', c: 'zone', t: 'text', w: 'ward', q: 'ctrl', e: 'erase' };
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
  if (b.dataset.open) { snap(); S = JSON.parse(JSON.stringify(l[+b.dataset.open].s)); sel = null; renderAll(); save(); $('lib').close(); toast('Jugada abierta'); }
  if (b.dataset.del) { l.splice(+b.dataset.del, 1); libSet(l); renderLib(); }
});

/* ---------- arranque ---------- */
async function fromHash() {
  if (!location.hash.startsWith('#p=')) return false;
  try { const s = await unpack(location.hash.slice(3)); if (s && s.v === 1 && s.scenes?.length) { undo.push(JSON.stringify(S)); S = s; S.cur = 0; sel = null; save(); toast('Jugada cargada desde el enlace'); } }
  catch (e) { toast('El enlace de la jugada no es válido'); }
  history.replaceState(null, '', location.pathname);
  return true;
}
window.addEventListener('hashchange', async () => { if (await fromHash()) renderAll(); });
(async () => { await fromHash(); renderTools(); renderAll(); })();
})();
