// Interacciones propias de /coaching-jungla/. Todo es mejora progresiva:
// sin este archivo la página se ve entera (cifras finales, primer tema del mapa visible).
(function () {
  const reduced = typeof window.matchMedia === "function"
    && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const hasObserver = typeof IntersectionObserver === "function";

  // ---------- Inclinación 3D de la foto del hero (solo ratón) ----------
  const hero = document.querySelector(".jh");
  const stage = document.querySelector(".jh-stage");
  const finePointer = typeof window.matchMedia === "function"
    && window.matchMedia("(pointer: fine)").matches;

  if (hero && stage && finePointer && !reduced) {
    let frame = null;
    hero.addEventListener("pointermove", (e) => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        const r = hero.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5;
        const y = (e.clientY - r.top) / r.height - 0.5;
        stage.style.setProperty("--ry", (x * 10).toFixed(2) + "deg");
        stage.style.setProperty("--rx", (y * -8).toFixed(2) + "deg");
        frame = null;
      });
    });
    hero.addEventListener("pointerleave", () => {
      stage.style.setProperty("--ry", "0deg");
      stage.style.setProperty("--rx", "0deg");
    });
  }

  // ---------- Cifras que cuentan al entrar en pantalla ----------
  const counters = document.querySelectorAll(".count[data-to]");
  if (counters.length && hasObserver && !reduced) {
    const run = (el) => {
      const to = parseInt(el.getAttribute("data-to"), 10);
      const start = performance.now();
      const dur = 1400;
      const tick = (now) => {
        const t = Math.min(1, (now - start) / dur);
        const eased = 1 - Math.pow(1 - t, 3);
        el.textContent = String(Math.round(to * eased));
        if (t < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    };
    const countObs = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        run(entry.target);
        countObs.unobserve(entry.target);
      });
    }, { threshold: 0.6 });
    counters.forEach((el) => {
      el.textContent = "0";
      countObs.observe(el);
    });
  }

  // ---------- Problema → solución: se tacha al entrar ----------
  const fixes = document.querySelector(".fixes");
  if (fixes) {
    if (!hasObserver || reduced) {
      fixes.classList.add("is-visible");
    } else {
      const fixObs = new IntersectionObserver((entries) => {
        if (entries[0].isIntersecting) {
          fixes.classList.add("is-visible");
          fixObs.disconnect();
        }
      }, { threshold: 0.3 });
      fixObs.observe(fixes);
    }
  }

  // ---------- Mapa jugable: mover a Graves y limpiar campamentos ----------
  // Clic (o toque, o clic derecho como en el juego) para moverse. Graves rodea los
  // muros con A* sobre una rejilla sacada del mapa de profundidad.
  const plane = document.querySelector(".rift-plane");
  const svg = plane && plane.querySelector(".rift-svg");
  if (!plane || !svg || typeof window.atob !== "function") return;

  // Rejilla de muros: 192 x 108 celdas de 10 px del mapa (1 bit por celda)
  const GW = 192, GH = 108, CELL = 10;
  const WALLS = "/+AAAAAH//AB7//4H8A/wD/////4AAA3/+AAAAAAcfAAR//wD4AfwBAABgAAAAA//wAAAAAAAAAABgAAD8APwAAAAAAAAAA//gAADwAAAAAAAAAAD+AP4AAAAAAAAAA//gAAH4AAAAgAAAAAD/gDwAwAAAAAAAA//gAAP8AAAB8AAAAAB/gAAA4AgAAAAcAf/AAAf+AAAD/wAAOAA/wAAAYAAAAAAMAA/AAA/+YAAH/8AAeAAP4AAAIAAAAAAAAA/AAA/+cAA///AA+AAD4AAAAAAAAAAAAA/AAA//MAD///gB8AAD4AgAAAAAAAAAAA/AAA//EAH/7/gB8AAB8B+AAAAAAAAAAA+AAA//gAH/gDwD8AQB8B/AAAAAAAAMAA+AAA//wAH+ABwD8A4B4A/wAAAAAAAOAA+AAA//wAH4AAwD8B4A4Af4AAAAAAAOAA+AAA//wAHwAA4D/D8BwB/4AAYAAAAMAA+AAB//gADwAA4D//4BwP/4AA8AAAAAAA+AAA/wAABwAA4D//wDgf/wAAfwAAAAAA/AAB/AAAAwAB4D//ADAf/wAAP+AAAAAA/AAB+AAAAAAB4D/8AAAf5wAAA//AgAAA/gAB8AAAAAAD4AAAAAAfxwAAAH//4AAA/gAB+ACAAAAH4AAAAAAMAAAAAA//4AAA/gAA+ADAAAAH8AAAAGAAAAAAAABH4AAA/gAAAABgAAAf+AAAAHAAAAAAAAAAAAAA/gAAAGBgAAD/+AAAAHAAAAAAAAAAAAAA/gAAAGBgAAD//AAAAHAAAAA8AAAAAAAA/AAAAPAgAAA//gABwHgAAAB/8AAAAAAB+AAAAPAAAAAB/gAD4P/gAAP//AAAAAAB8AAAAPAAAAAAAAAD4P/AAAf//4AAAAABwAAA8PAAAAAAAAAD4P+AAA///4AAAAADwAAB4PAAAAAAAAAB4P8AAA///4A/wAAHwAAD4PAAcAAAAAAA//wAAAwB/wB/wAAHgAAHwPAAeAAAAAAAP/gAAAAAHwD/wAAHgAAHwPAA/gAAAAAAH+AAAAAADgA/wAAHgAAHwPgA/4AAAA8AB4AAAAAAAAAfwAAHgAAHgPwAf+AAAAeAAAAAAAAAAAAPwAAPwAAHgP8Af/AAAAPgAAAYAQAAAAAPwAAf8AAHgP+Af+AAAAPwAAAcH8AwADAfwAAf/AAHgH+Af4AAAAf8AAAcP8DwADgPwAAf/AAHgD8AfwMAAA/+AAAYf8DgADgfxgAP/AAHwAAAPgP/AB+/AAAA/8HhgDgfzwAP/AAHwAAAPgH/wD4PgAAA/8HjgDgfzwAD/AAH4AAAHgH/4HwHwAAB/8Hh4DgfxgAD/gAD/wAADgH/+HADgAAD/+Hw8Dgf4AAD/AAA/4AADwD//iAAAAAD/+D/8BAf4AAD/AAAP8AAHwAB/8AAAAAD/+B/4AAP4AAD/AAAH8B4/4AAP8AAAAAD/+AfAAAPwAAD/AAAD8AR/4AAH+AAAAAB/wAAAAAP4AAD/AAAA4A//wAAD/AAAAAA/gAAAAAH4AAD/AAAAAB//wAAB/AAAAAAPgAAAAAB4AAD/AAAAAB//gAAAfgAAAAADAAAAAAAwAAH/AADAAAAAADwAPgAAAeAAAAAAAAAAAAP+AAHwAAAAAP+AHAAAAeAAAB+PwAAAAAP+AAH4AAAAAP/gAAAAA/gAADwHwAAAAAP+AAH4AAAAAP/wAAAAA/wAADgDwAAAAAP+AAH8AAAAAD/wAAAAAf4AADgAAB4AAAf+AAH8AAAAAH/4AAAAAP/gABgAAD/AAAf+AAH8AAH/gH/8AAAAAH//ABwAAB/gAAH+ADH8AAP/wH/8AAAAAH//4B8AAAfwAAD+ABP8AAAfwH/8AAAAAH//8B+AAAP4AAD+AAP8AgAPwH/+AABAAP//+B+AAAD4AAD+AAP8BgAHwH/eAABwA+B/+A+AAAB8AAD+AAH8BwAHgH8MAAB4D8AP+A/AAAA8AAB+AAH8AwADAH4AAAA4HwAD4B/AEAA8AAB+AAH8AQAAAPwAAAAOPgAAAD/AE+AcAAD+AAH8AMAAAPgAAAAHPAAAAH/AA+AcAAH+AAH8AOAAAAAAAOAB4AAAAP/gAfA8AAD+AAP8APAAAAAAAfgA4AAAAP/wAfA8AAB+AAP8APgAAAAAA/4AOAAAAH/gAPA8AAB+AAP+APwAAAAAB/+ABAAAAA/gAPB8AAB+AAP/AP+AQAAAB//gAAAAAAPgAOB8AAD+AAP+AP///AAAH//wAAAAAAHAAGB8AAH+AAP+AP//+AAAP8f4AAAAAAAAAGD8AAP+AAAAAf//8AAA/4H8AAAAAAAAAEH4AAH+AAAAAf//4AABz4H8AAAAAAAAAAPgAAP8AAAAAH//wAAAB4H8AAAAAAAAAA/AAAP8AAAAAAH/gAAAB4D4AA/AAAAAAB+AAAP8AAAAAAA/AAAAB4AAAA/4AAAAAA+AAAP8AAAAAAAGAAAAB4AAAAf/gAAAAAcAAAH8AAfwAAAAAAAAB4AAAAP/8AAAIAAIAAH8AAf+AAAAAGAAA4AAAAD/8AAAGAAcAAH8AAf/BwAAAPDwBwAAAAB/gAAAHAA8AAH8AAA//8AAAOH+BgAAAAB8AAAADgB8AAH4AAAAH/gAAAP+BgAAAQB4AAAABgB8AEHwAAAAAP4AAA/8AAAP/4BwAAAAAQD8AGEgAAAAAD4AAD/8AAD//8BgADAAAcH8AAEgDAAAAB4AAH/4DgP//8BgADgAAP/8AAHgDgAAAAAAAP/wHgP//8BwABAAAH/8AAHgBAAAAAAAAP/wHgP9/8BwAA4AAH/8AAHgAAACAAAAAH/gHgPwH8B4AB+AAH/+AAHgAAAGAAAAAD/gPgPAH8A4AH+AAH/8AAHgAAAGAAAAAB/APgGAH8A8AH/AAH/8AAHgAAAGAAMAAA/APgAAH4AeAP/gAH/8AAHgAAAAAAcAAAfAfwAAP4APAf/gAH/8AAHgAAAAAAcAAAAAP4AAfwAP///AAD/8AAHgBAAAAAcAYAAAH+AA/wAH/7/AAB/4AAHgDAAAAAAAcAHgD/gB/gAB/4AAAA/4AADgDAAAAAAAcAHwD/gB/gAAfwAAAA/4AADgAAAAAAAAMAPwB/wA+AAAH8AAAAf4AAHgAAAAAAAAOAD4A/wAAAAAAMAAAAPwAAHgAAAAAYAAGAD8A/wAAAMAAOAAAAAAAAPgAAAAAAAADAD+A/4AAAfgAPwAAAAAAAfgAAAAAAAADAD+A/4AB//8AP/8AAAAAA/gAAAAAAAAAAD/ABAD////wP/+AAAAAA/gAAAAAAAAAAD/AAAH/n//8P//AAAAAAfgAAAAAAAAAAD/AAAH+B///MH/wAAAAB/gAAAAAAAAAgD/AAAH8B/gfYD/8AAAAD/gAAAAAAAAAwB+AAAH4AAAAAD/+AAAAD/AAAAAAAAABwD8AAACAAAAAAB//AAAAD/";
  const walls = new Uint8Array(GW * GH);
  const bin = window.atob(WALLS);
  for (let i = 0; i < GW * GH; i++) walls[i] = (bin.charCodeAt(i >> 3) >> (7 - (i & 7))) & 1;
  const isWall = (cx, cy) => cx < 0 || cy < 0 || cx >= GW || cy >= GH || walls[cy * GW + cx] === 1;
  const cellX = (x) => Math.min(GW - 1, Math.max(0, Math.floor(x / CELL)));
  const cellY = (y) => Math.min(GH - 1, Math.max(0, Math.floor(y / CELL)));

  function nearestFree(cx, cy) {
    if (!isWall(cx, cy)) return [cx, cy];
    for (let r = 1; r < 40; r++) {
      let best = null, bestD = Infinity;
      for (let dy = -r; dy <= r; dy++) {
        for (let dx = -r; dx <= r; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dy)) !== r || isWall(cx + dx, cy + dy)) continue;
          const d = dx * dx + dy * dy;
          if (d < bestD) { bestD = d; best = [cx + dx, cy + dy]; }
        }
      }
      if (best) return best;
    }
    return [cx, cy];
  }

  // A* en 8 direcciones sin cortar esquinas de muro
  function findPath(sx, sy, tx, ty) {
    const N = GW * GH, start = sy * GW + sx, goal = ty * GW + tx;
    const g = new Float32Array(N).fill(Infinity);
    const from = new Int32Array(N).fill(-1);
    const closed = new Uint8Array(N);
    const heap = [];
    const push = (f, i) => {
      heap.push([f, i]);
      let k = heap.length - 1;
      while (k > 0) {
        const p = (k - 1) >> 1;
        if (heap[p][0] <= heap[k][0]) break;
        [heap[p], heap[k]] = [heap[k], heap[p]];
        k = p;
      }
    };
    const pop = () => {
      const top = heap[0], last = heap.pop();
      if (heap.length) {
        heap[0] = last;
        for (let k = 0; ;) {
          const l = 2 * k + 1, r = l + 1;
          let m = k;
          if (l < heap.length && heap[l][0] < heap[m][0]) m = l;
          if (r < heap.length && heap[r][0] < heap[m][0]) m = r;
          if (m === k) break;
          [heap[m], heap[k]] = [heap[k], heap[m]];
          k = m;
        }
      }
      return top[1];
    };
    const h = (i) => {
      const dx = Math.abs((i % GW) - tx), dy = Math.abs(((i / GW) | 0) - ty);
      return Math.max(dx, dy) + 0.4142 * Math.min(dx, dy);
    };
    g[start] = 0;
    push(h(start), start);
    while (heap.length) {
      const cur = pop();
      if (cur === goal) break;
      if (closed[cur]) continue;
      closed[cur] = 1;
      const cx = cur % GW, cy = (cur / GW) | 0;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (!dx && !dy) continue;
          const nx = cx + dx, ny = cy + dy;
          if (isWall(nx, ny) || (dx && dy && (isWall(cx + dx, cy) || isWall(cx, cy + dy)))) continue;
          const ni = ny * GW + nx;
          if (closed[ni]) continue;
          const ng = g[cur] + (dx && dy ? 1.4142 : 1);
          if (ng < g[ni]) { g[ni] = ng; from[ni] = cur; push(ng + h(ni), ni); }
        }
      }
    }
    if (goal !== start && from[goal] === -1) return null;
    const cells = [];
    for (let i = goal; i !== -1; i = from[i]) { cells.push(i); if (i === start) break; }
    return cells.reverse().map((i) => [(i % GW) * CELL + CELL / 2, ((i / GW) | 0) * CELL + CELL / 2]);
  }

  // Quita los zigzags de la rejilla: une puntos que se ven sin muro entre medias
  function lineClear(a, b) {
    const steps = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 4);
    for (let s = 1; s < steps; s++) {
      const t = s / steps;
      if (isWall(cellX(a[0] + (b[0] - a[0]) * t), cellY(a[1] + (b[1] - a[1]) * t))) return false;
    }
    return true;
  }
  function smooth(pts) {
    const out = [pts[0]];
    for (let i = 0; i < pts.length - 1;) {
      let j = pts.length - 1;
      while (j > i + 1 && !lineClear(pts[i], pts[j])) j--;
      out.push(pts[j]);
      i = j;
    }
    return out;
  }

  const NS = "http://www.w3.org/2000/svg";
  const SPEED = 420; // px del mapa por segundo
  const REACH = 58;  // distancia a la que empieza a pegar al campamento
  const token = svg.querySelector(".rp-token");
  const pathLine = svg.querySelector(".rp-path");
  const fx = svg.querySelector(".rp-fx");
  const hud = plane.querySelector(".rift-hud");
  const counter = plane.querySelector(".rift-count");
  const readXY = (el) => {
    const m = /translate\(([-\d.]+)[ ,]+([-\d.]+)\)/.exec(el.getAttribute("transform") || "");
    return m ? [parseFloat(m[1]), parseFloat(m[2])] : [0, 0];
  };
  const camps = Array.from(svg.querySelectorAll(".rp-camp")).map((el) => {
    const [x, y] = readXY(el);
    return {
      el, x, y,
      clear: parseFloat(el.getAttribute("data-clear")) || 1.5,
      respawn: parseFloat(el.getAttribute("data-respawn")) || 25,
      hp: el.querySelector(".rp-hp"),
      timer: el.querySelector(".rp-timer"),
      dead: false,
      until: 0,
    };
  });

  let pos = readXY(token);
  let route = [];
  let target = null;
  let fight = null;
  let frame = null;
  let last = 0;
  let cleared = 0;
  let respawnTimer = null;

  const place = () => token.setAttribute("transform", "translate(" + pos[0].toFixed(1) + " " + pos[1].toFixed(1) + ")");
  const drawPath = () => pathLine.setAttribute("points",
    route.length ? [pos].concat(route).map((p) => p[0].toFixed(0) + "," + p[1].toFixed(0)).join(" ") : "");

  function effect(tag, attrs, cls, life) {
    const el = document.createElementNS(NS, tag);
    Object.keys(attrs).forEach((k) => el.setAttribute(k, attrs[k]));
    el.setAttribute("class", cls);
    fx.appendChild(el);
    setTimeout(() => el.remove(), life);
    return el;
  }

  function stopFight() {
    if (!fight) return;
    fight.camp.el.classList.remove("is-fighting");
    fight.camp.hp.style.strokeDashoffset = "";
    token.classList.remove("is-hitting");
    fight = null;
  }

  function startFight(camp, now) {
    stopFight();
    fight = { camp, start: now };
    camp.el.classList.add("is-fighting");
    token.classList.add("is-hitting");
  }

  function tickRespawns() {
    const now = performance.now();
    let pending = false;
    camps.forEach((c) => {
      if (!c.dead) return;
      const left = Math.ceil((c.until - now) / 1000);
      if (left > 0) {
        c.timer.textContent = String(left);
        pending = true;
        return;
      }
      c.dead = false;
      c.timer.textContent = "";
      c.el.classList.remove("is-dead");
      void c.el.getBoundingClientRect();
      c.el.classList.add("is-respawned");
    });
    if (!pending) { clearInterval(respawnTimer); respawnTimer = null; }
  }

  function kill(c) {
    stopFight();
    c.dead = true;
    c.until = performance.now() + c.respawn * 1000;
    c.timer.textContent = String(c.respawn);
    c.el.classList.remove("is-respawned");
    c.el.classList.add("is-dead");
    cleared += 1;
    if (counter) counter.textContent = String(cleared);
    if (hud) { hud.classList.remove("is-bump"); void hud.offsetWidth; hud.classList.add("is-bump"); }
    effect("text", { x: c.x, y: c.y - 46 }, "rp-plus", 1000).textContent = "+1";
    if (!respawnTimer) respawnTimer = setInterval(tickRespawns, 250);
  }

  function tick(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    let step = SPEED * dt;
    while (step > 0 && route.length) {
      const dx = route[0][0] - pos[0], dy = route[0][1] - pos[1], d = Math.hypot(dx, dy);
      if (d <= step) { pos = route.shift(); step -= d; }
      else { pos = [pos[0] + (dx / d) * step, pos[1] + (dy / d) * step]; step = 0; }
    }
    if (target) {
      if (target.dead) target = null;
      else if (Math.hypot(target.x - pos[0], target.y - pos[1]) < REACH) {
        route = [];
        startFight(target, now);
        target = null;
      } else if (!route.length) target = null;
    }
    if (fight) {
      const t = Math.min(1, (now - fight.start) / (fight.camp.clear * 1000));
      fight.camp.hp.style.strokeDashoffset = String(t);
      if (t >= 1) kill(fight.camp);
    }
    place();
    drawPath();
    frame = route.length || fight || target ? requestAnimationFrame(tick) : null;
  }

  function command(e) {
    const ctm = svg.getScreenCTM();
    if (!ctm) return;
    const pt = svg.createSVGPoint();
    pt.x = e.clientX;
    pt.y = e.clientY;
    const p = pt.matrixTransform(ctm.inverse());
    plane.classList.add("is-touched");

    const campEl = e.target && e.target.closest ? e.target.closest(".rp-camp") : null;
    let camp = campEl ? camps.find((c) => c.el === campEl) : null;
    if (camp && camp.dead) camp = null;
    const goal = camp ? [camp.x, camp.y] : [p.x, p.y];

    stopFight();
    target = camp;
    const s = nearestFree(cellX(pos[0]), cellY(pos[1]));
    const t = nearestFree(cellX(goal[0]), cellY(goal[1]));
    const cells = findPath(s[0], s[1], t[0], t[1]);
    if (!cells) return;
    const end = !camp && isWall(cellX(goal[0]), cellY(goal[1])) ? cells[cells.length - 1] : goal;
    const pts = [pos.slice()].concat(cells.slice(1, -1), [end]);
    route = smooth(pts).slice(1);

    const mark = camp ? [camp.x, camp.y] : end;
    effect("circle", { cx: mark[0], cy: mark[1], r: camp ? 40 : 22 }, "rp-click" + (camp ? " is-attack" : ""), 520);

    if (!frame) {
      last = performance.now();
      frame = requestAnimationFrame(tick);
    }
  }

  svg.addEventListener("click", command);
  svg.addEventListener("contextmenu", (e) => {
    e.preventDefault();
    command(e);
  });
})();
