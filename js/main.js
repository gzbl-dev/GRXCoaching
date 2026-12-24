// Year in footer
const yearEl = document.getElementById("year");
if (yearEl) yearEl.textContent = new Date().getFullYear();

// Desplegable de herramientas (pizarra y scouting)
const toolsBtn = document.getElementById("toolsBtn");
const toolsPanel = document.getElementById("toolsPanel");
if (toolsBtn && toolsPanel) {
  const setTools = (open) => {
    toolsPanel.hidden = !open;
    toolsBtn.setAttribute("aria-expanded", String(open));
  };
  toolsBtn.addEventListener("click", (e) => { e.stopPropagation(); setTools(toolsPanel.hidden); });
  document.addEventListener("click", (e) => { if (!toolsPanel.hidden && !e.target.closest("#toolsMenu")) setTools(false); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !toolsPanel.hidden) { setTools(false); toolsBtn.focus(); } });
}

// Back to top (logo/brand link) — anchoring to the sticky header itself doesn't
// reliably scroll in every browser, so force it via JS instead
// Defensivo: si matchMedia no existe, damos por hecho que no hay preferencia y
// seguimos. Antes, un fallo aqui tumbaba todo el resto del fichero (carrusel incluido).
const reducedMotion = typeof window.matchMedia === "function"
  ? window.matchMedia("(prefers-reduced-motion: reduce)")
  : { matches: false };

document.querySelectorAll('a[href="#top"]').forEach((link) => {
  link.addEventListener("click", (e) => {
    e.preventDefault();
    window.scrollTo({ top: 0, behavior: reducedMotion.matches ? "auto" : "smooth" });
  });
});

// Active nav link while scrolling
// Todo lo que sigue es decorativo. Si IntersectionObserver falla o no existe,
// degradamos en vez de reventar: lo importante (packs, carrusel, contacto) va detras.
const hasObserver = typeof IntersectionObserver === "function";

const sections = document.querySelectorAll("main section[id]");
const navLinks = document.querySelectorAll(".nav a");

const activeSectionObserver = hasObserver && new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      const link = [...navLinks].find((a) => a.getAttribute("href") === `#${entry.target.id}`);
      if (entry.isIntersecting) navLinks.forEach((a) => a.classList.toggle("active", a === link));
      else if (link) link.classList.remove("active");
    });
  },
  { rootMargin: "-45% 0px -50% 0px" }
);
if (activeSectionObserver) sections.forEach((section) => activeSectionObserver.observe(section));

// FAQ: se despliega con animacion y solo queda abierta una pregunta a la vez
const faqItems = document.querySelectorAll(".faq-item");
const canAnimate = typeof Element.prototype.animate === "function";

function animateFaq(item, opening) {
  const body = item.querySelector(".faq-body");
  if (item._faqAnim) item._faqAnim.cancel();

  item.classList.toggle("is-open", opening);
  if (opening) item.open = true;

  if (!body || !canAnimate || reducedMotion.matches) {
    item.open = opening;
    return;
  }

  const full = body.scrollHeight + "px";
  const anim = body.animate(
    opening
      ? [{ height: "0px", opacity: 0 }, { height: full, opacity: 1 }]
      : [{ height: full, opacity: 1 }, { height: "0px", opacity: 0 }],
    { duration: 300, easing: "cubic-bezier(0.4, 0, 0.2, 1)" }
  );
  item._faqAnim = anim;
  anim.onfinish = () => {
    item._faqAnim = null;
    if (!opening) item.open = false;
  };
}

faqItems.forEach((item) => {
  const summary = item.querySelector("summary");
  if (!summary) return;
  summary.addEventListener("click", (e) => {
    e.preventDefault();
    const opening = !item.classList.contains("is-open");
    if (opening) {
      faqItems.forEach((other) => {
        if (other !== item && other.classList.contains("is-open")) animateFaq(other, false);
      });
    }
    animateFaq(item, opening);
  });
});

// Vídeos de YouTube "lite": hasta que no pulsas play solo se carga la miniatura local.
// Asi la web no descarga ~1 MB de YouTube ni deja cookies de terceros a quien no lo ve.
document.querySelectorAll(".yt-lite[data-yt-id]").forEach((box) => {
  function play() {
    if (box.classList.contains("is-playing")) return;
    const id = box.getAttribute("data-yt-id");
    const iframe = document.createElement("iframe");
    iframe.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?autoplay=1&rel=0`;
    iframe.title = (box.querySelector("img") || {}).alt || "YouTube";
    iframe.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
    iframe.allowFullscreen = true;
    iframe.referrerPolicy = "strict-origin-when-cross-origin";
    // Solo un vídeo a la vez: el que estuviera sonando vuelve a su miniatura
    document.querySelectorAll(".yt-lite.is-playing").forEach((other) => {
      if (other._thumb) { other.replaceChildren(...other._thumb); other.classList.remove("is-playing"); }
    });
    box._thumb = [...box.childNodes];
    box.classList.add("is-playing");
    box.replaceChildren(iframe);
    iframe.focus();
  }
  box.addEventListener("click", play);
});

// Carrusel de clips: las flechas avanzan una "página" y se apagan en los extremos
document.querySelectorAll(".clips").forEach((wrap) => {
  const track = wrap.querySelector(".clips-track");
  const arrows = wrap.querySelectorAll(".clips-arrow");
  if (!track) return;
  const update = () => {
    const max = track.scrollWidth - track.clientWidth - 2;
    arrows.forEach((b) => {
      b.disabled = b.dataset.dir === "-1" ? track.scrollLeft <= 2 : track.scrollLeft >= max;
    });
  };
  arrows.forEach((b) => b.addEventListener("click", () => {
    const card = track.querySelector(".clip-card");
    const step = card ? card.getBoundingClientRect().width + parseFloat(getComputedStyle(track).columnGap || 0) : track.clientWidth;
    const n = Math.max(1, Math.floor((track.clientWidth + 1) / step));
    track.scrollBy({ left: Number(b.dataset.dir) * n * step, behavior: reducedMotion.matches ? "auto" : "smooth" });
  }));
  track.addEventListener("scroll", update, { passive: true });
  window.addEventListener("resize", update);
  update();
});

// Coachings completos: un vídeo a la vista y la lista al lado, con filtro por rol.
// Todo sale de los <article class="vslide">: si mañana hay uno de top, aparecen su botón y su fila.
// #coaching-graves (o cualquier id de vídeo) abre ese coaching: lo usan las lamas de la portada.
document.querySelectorAll("[data-vslider]").forEach((root) => {
  const ROLES = ["top", "jungla", "mid", "adc", "support"];
  const tr = (key) => (typeof t === "function" ? t(key) : key);
  const slides = [...root.querySelectorAll(".vslide")];
  const filtersEl = root.querySelector(".vslider-filters");
  const listEl = root.querySelector(".vslider-lista");
  const present = ROLES.filter((r) => slides.some((s) => s.dataset.role === r));
  let role = "all";
  let current = null;

  // Si se oculta un vídeo que estaba sonando, vuelve a su miniatura
  const stopVideo = (slide) => {
    const box = slide.querySelector(".yt-lite.is-playing");
    if (box && box._thumb) { box.replaceChildren(...box._thumb); box.classList.remove("is-playing"); }
  };

  const mark = () => {
    filtersEl.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.role === role)));
    listEl.querySelectorAll("button").forEach((b, i) => {
      b.hidden = role !== "all" && slides[i].dataset.role !== role;
      b.setAttribute("aria-pressed", String(slides[i] === current));
    });
  };

  function show(slide) {
    const back = slides.indexOf(slide) < slides.indexOf(current);
    const changed = current && slide !== current;
    current = slide;
    slides.forEach((s) => {
      const on = s === slide;
      if (!on) stopVideo(s);
      s.classList.toggle("is-active", on);
      s.toggleAttribute("inert", !on);
    });
    if (changed && !reducedMotion.matches) {
      slide.style.setProperty("--vslide-from", back ? "-24px" : "24px");
      slide.classList.remove("is-entering"); void slide.offsetWidth; slide.classList.add("is-entering");
    }
    mark();
  }

  function setRole(r) {
    role = r;
    show(r === "all" || current.dataset.role === r ? current : slides.find((s) => s.dataset.role === r));
  }

  const button = (cls, html, onClick) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = cls;
    b.innerHTML = html;
    b.addEventListener("click", onClick);
    return b;
  };

  // Se vuelve a pintar al cambiar de idioma
  function paint() {
    filtersEl.hidden = present.length < 2;
    filtersEl.replaceChildren(...["all", ...present].map((r) => {
      const n = r === "all" ? slides.length : slides.filter((s) => s.dataset.role === r).length;
      const b = button("vslider-filter", `${tr("content.role." + r)} <span class="vslider-filter-n">${n}</span>`, () => setRole(r));
      b.dataset.role = r;
      return b;
    }));
    listEl.replaceChildren(...slides.map((s) => {
      const box = s.querySelector(".yt-lite");
      const nodes = box._thumb && box.classList.contains("is-playing") ? box._thumb : [...box.children];
      const img = nodes.find((n) => n.tagName === "IMG"), time = nodes.find((n) => n.className === "yt-lite-duration");
      const b = button("vslider-item", `<img alt="" width="640" height="360" loading="lazy" decoding="async"><span><b></b><span></span></span>`, () => show(s));
      b.querySelector("img").src = img.getAttribute("srcset").split(" ")[0];
      b.querySelector("b").textContent = s.querySelector("h3").textContent;
      b.querySelector("span > span").textContent = `${tr("content.role." + s.dataset.role)}, ${time.textContent}`;
      return b;
    }));
    mark();
  }

  const fromHash = () => {
    const slide = slides.find((s) => "#" + s.id === window.location.hash);
    if (!slide) return;
    role = "all";
    show(slide);
    root.scrollIntoView({ block: "center", behavior: "auto" });
  };

  root.classList.add("is-ready");
  show(slides[0]);
  paint();
  fromHash();
  window.addEventListener("hashchange", fromHash);
  document.addEventListener("click", (e) => { // pulsar dos veces la misma lama no cambia la dirección
    const a = e.target.closest && e.target.closest('a[href^="#coaching-"]');
    if (a && a.hash === window.location.hash) { e.preventDefault(); fromHash(); }
  });
  window.addEventListener("grx:langchange", paint);
});

// Brillo que sigue al ratón en las tarjetas, e inclinación de los clips
document.addEventListener("pointermove", (e) => {
  if (e.pointerType === "touch" || !e.target.closest) return;
  const el = e.target.closest(".foco, .incl");
  if (!el) return;
  const r = el.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
  el.style.setProperty("--x", x + "px");
  el.style.setProperty("--y", y + "px");
  if (!reducedMotion.matches && el.classList.contains("incl")) {
    el.style.setProperty("--ry", (x / r.width - 0.5) * 16 + "deg");
    el.style.setProperty("--rx", (0.5 - y / r.height) * 10 + "deg");
  }
}, { passive: true });
document.querySelectorAll(".incl").forEach((el) => el.addEventListener("pointerleave", () => {
  el.style.removeProperty("--rx");
  el.style.removeProperty("--ry");
}));

// Muro de reviews: en ordenador se ve el principio y un botón lo abre entero
document.querySelectorAll(".muro-mas").forEach((more) => {
  const wall = more.previousElementSibling;
  wall.classList.add("corto");
  more.hidden = false;
  more.querySelector("button").addEventListener("click", () => { wall.classList.remove("corto"); more.hidden = true; });
});

// Lo que se desliza de lado (reviews en móvil, tabla de precios) también se mueve con el teclado
const sideways = document.querySelectorAll(".casos, .muro, .precios-tabla");
const markSideways = () => sideways.forEach((el) => {
  if (el.scrollWidth > el.clientWidth + 1) el.tabIndex = 0;
  else el.removeAttribute("tabindex");
});
markSideways();
window.addEventListener("resize", markSideways);

// Cinta de campeones: se duplica para que gire sin saltos. Sin movimiento, se queda quieta.
if (!reducedMotion.matches) document.querySelectorAll(".cinta").forEach((c) => {
  const row = c.firstElementChild;
  row.append(...[...row.children].map((n) => n.cloneNode()));
  c.classList.add("gira");
});

// Ascuas de la portada. Se paran cuando no se ven.
document.querySelectorAll(".ascuas").forEach((cv) => {
  const g = cv.getContext && cv.getContext("2d");
  if (!g || reducedMotion.matches || !hasObserver) return;
  const P = [];
  let w = 0, h = 0, id = 0, visible = false;
  const measure = () => {
    const k = Math.min(window.devicePixelRatio || 1, 2);
    w = cv.clientWidth; h = cv.clientHeight;
    cv.width = w * k; cv.height = h * k;
    g.setTransform(k, 0, 0, k, 0, 0);
  };
  const born = (p) => Object.assign(p, {
    x: w * (0.3 + Math.random() * 0.75), y: h + 10,
    vx: -Math.random() * 0.5 - 0.1, vy: -Math.random() * 0.8 - 0.3,
    r: Math.random() * 1.7 + 0.5, v: 1, q: 0.0012 + Math.random() * 0.0022
  });
  measure();
  window.addEventListener("resize", measure);
  for (let i = 0; i < 46; i++) { const p = born({}); p.y = Math.random() * h; p.v = Math.random(); P.push(p); }
  const step = () => {
    g.clearRect(0, 0, w, h);
    for (const p of P) {
      p.x += p.vx + Math.sin(p.y / 40) * 0.25; p.y += p.vy; p.v -= p.q;
      if (p.v <= 0) born(p);
      g.globalAlpha = Math.min(1, p.v * 1.4) * 0.85;
      g.fillStyle = p.r > 1.5 ? "#dcb46a" : "#e0705f";
      g.beginPath(); g.arc(p.x, p.y, p.r, 0, 7); g.fill();
    }
    id = visible ? requestAnimationFrame(step) : 0;
  };
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible && !id) step(); }).observe(cv);
});
