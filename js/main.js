// Year in footer
const yearEl = document.getElementById("year");
if (yearEl) yearEl.textContent = new Date().getFullYear();

// Mobile nav toggle
const navToggle = document.getElementById("navToggle");
const nav = document.getElementById("nav");

navToggle.addEventListener("click", () => {
  const isOpen = nav.classList.toggle("is-open");
  navToggle.setAttribute("aria-expanded", String(isOpen));
});

nav.querySelectorAll("a").forEach((link) => {
  link.addEventListener("click", () => {
    nav.classList.remove("is-open");
    navToggle.setAttribute("aria-expanded", "false");
  });
});

// Desplegable de herramientas (pizarra y scouting)
const toolsBtn = document.getElementById("toolsBtn");
const toolsPanel = document.getElementById("toolsPanel");
if (toolsBtn && toolsPanel) {
  const setTools = (open) => {
    toolsPanel.hidden = !open;
    toolsBtn.setAttribute("aria-expanded", String(open));
    if (open && nav) { nav.classList.remove("is-open"); navToggle.setAttribute("aria-expanded", "false"); }
  };
  toolsBtn.addEventListener("click", (e) => { e.stopPropagation(); setTools(toolsPanel.hidden); });
  document.addEventListener("click", (e) => { if (!toolsPanel.hidden && !e.target.closest("#toolsMenu")) setTools(false); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !toolsPanel.hidden) { setTools(false); toolsBtn.focus(); } });
  navToggle.addEventListener("click", () => setTools(false));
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

// Scroll progress bar
const scrollProgress = document.getElementById("scrollProgress");
let progressTicking = false;

function updateScrollProgress() {
  const scrollTop = window.scrollY;
  const docHeight = document.documentElement.scrollHeight - window.innerHeight;
  const ratio = docHeight > 0 ? scrollTop / docHeight : 0;
  scrollProgress.style.transform = `scaleX(${Math.min(1, Math.max(0, ratio))})`;
  progressTicking = false;
}

window.addEventListener("scroll", () => {
  if (!progressTicking) {
    requestAnimationFrame(updateScrollProgress);
    progressTicking = true;
  }
});
updateScrollProgress();

// Active nav link while scrolling
// Todo lo que sigue es decorativo. Si IntersectionObserver falla o no existe,
// degradamos en vez de reventar: lo importante (packs, carrusel, contacto) va detras.
const hasObserver = typeof IntersectionObserver === "function";

const sections = document.querySelectorAll("main section[id]");
const navLinks = document.querySelectorAll(".nav a");

const activeSectionObserver = hasObserver && new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        const id = entry.target.getAttribute("id");
        navLinks.forEach((link) => {
          link.classList.toggle("active", link.getAttribute("href") === `#${id}`);
        });
      }
    });
  },
  { rootMargin: "-45% 0px -50% 0px" }
);
if (activeSectionObserver) sections.forEach((section) => activeSectionObserver.observe(section));

// Reveal-on-scroll
const revealEls = document.querySelectorAll(".reveal");
if (reducedMotion.matches || !hasObserver) {
  // Sin animacion de entrada: mostramos todo de una, nada de esperar al scroll.
  revealEls.forEach((el) => el.classList.add("is-visible"));
}
const revealObserver = hasObserver && new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        revealObserver.unobserve(entry.target);
      }
    });
  },
  { threshold: 0.15 }
);
if (revealObserver) revealEls.forEach((el) => revealObserver.observe(el));

// Reviews carousel — slides one card at a time, adapting to how many fit on screen
const reviewsTrack = document.getElementById("reviewsTrack");
if (reviewsTrack) {
  const cards = Array.from(reviewsTrack.children);
  const wrapEl = reviewsTrack.parentElement;
  const prevBtn = document.getElementById("carouselPrev");
  const nextBtn = document.getElementById("carouselNext");
  const dotsWrap = document.getElementById("carouselDots");
  let current = 0;
  let maxIndex = 0;

  function visibleCount() {
    return parseInt(getComputedStyle(wrapEl).getPropertyValue("--cards-visible"), 10) || 1;
  }

  function stepPx() {
    const trackGap = parseFloat(getComputedStyle(reviewsTrack).gap) || 0;
    // El ancho calculado ignora el scale() de las tarjetas apagadas (.is-out), el rect no.
    // (offsetWidth tambien lo ignora, pero redondea y el error se acumula al avanzar.)
    return parseFloat(getComputedStyle(cards[0]).width) + trackGap;
  }

  function rebuildDots() {
    dotsWrap.innerHTML = "";
    for (let i = 0; i <= maxIndex; i++) {
      const dot = document.createElement("button");
      dot.type = "button";
      const label = (window.GRX && window.GRX.t)
        ? window.GRX.t("reviews.dot", { n: i + 1 })
        : `Ir al grupo ${i + 1}`;
      dot.setAttribute("aria-label", label);
      dot.addEventListener("click", () => goTo(i));
      dotsWrap.appendChild(dot);
    }
  }

  function render() {
    reviewsTrack.style.transform = `translateX(-${current * stepPx()}px)`;
    Array.from(dotsWrap.children).forEach((dot, i) => dot.classList.toggle("active", i === current));
    const shown = visibleCount();
    cards.forEach((card, i) => card.classList.toggle("is-out", i < current || i >= current + shown));
  }

  function goTo(index) {
    current = (index + maxIndex + 1) % (maxIndex + 1);
    render();
    restartAutoplay();
  }

  // Autoplay: avanza solo, pero se para cuando el usuario esta mirando o tocando el
  // carrusel, cuando no esta en pantalla o la pestaña esta oculta, y nunca arranca
  // si el sistema pide movimiento reducido.
  const AUTOPLAY_MS = 5500;
  const carouselEl = wrapEl.closest(".reviews-carousel") || wrapEl;
  const autoplayAllowed = !reducedMotion.matches;
  let autoTimer = null, autoStartedAt = 0, autoRemaining = AUTOPLAY_MS;
  let hovering = false, focusedByKeyboard = false, touching = false, inView = false;

  dotsWrap.style.setProperty("--autoplay-ms", `${AUTOPLAY_MS}ms`);
  dotsWrap.classList.toggle("is-autoplay", autoplayAllowed);

  function shouldRun() {
    return autoplayAllowed && maxIndex > 0 && inView && !document.hidden
      && !hovering && !focusedByKeyboard && !touching;
  }

  function stopTimer() {
    if (!autoTimer) return;
    clearTimeout(autoTimer);
    autoTimer = null;
    autoRemaining = Math.max(0, autoRemaining - (Date.now() - autoStartedAt));
  }

  function updateAutoplay() {
    const run = shouldRun();
    dotsWrap.classList.toggle("is-paused", !run);
    if (run && !autoTimer) {
      autoStartedAt = Date.now();
      autoTimer = setTimeout(() => {
        autoTimer = null;
        goTo(current + 1);
      }, autoRemaining);
    } else if (!run) {
      stopTimer();
    }
  }

  function restartAutoplay() {
    if (!autoplayAllowed) return;
    clearTimeout(autoTimer);
    autoTimer = null;
    autoRemaining = AUTOPLAY_MS;
    // Reinicia la barrita del punto activo aunque el indice no cambie
    const active = dotsWrap.querySelector("button.active");
    if (active) {
      active.classList.remove("active");
      void active.offsetWidth;
      active.classList.add("active");
    }
    updateAutoplay();
  }

  carouselEl.addEventListener("mouseenter", () => { hovering = true; updateAutoplay(); });
  carouselEl.addEventListener("mouseleave", () => { hovering = false; updateAutoplay(); });
  carouselEl.addEventListener("focusin", (e) => {
    // Solo pausamos con foco de teclado: tras un clic en una flecha el boton se queda
    // con el foco y no queremos que el carrusel se quede parado para siempre.
    let kb = true;
    try { kb = e.target.matches(":focus-visible"); } catch (err) {}
    focusedByKeyboard = kb;
    updateAutoplay();
  });
  carouselEl.addEventListener("focusout", (e) => {
    if (!carouselEl.contains(e.relatedTarget)) { focusedByKeyboard = false; updateAutoplay(); }
  });
  wrapEl.addEventListener("touchstart", () => { touching = true; updateAutoplay(); }, { passive: true });
  wrapEl.addEventListener("touchend", () => { touching = false; updateAutoplay(); });
  wrapEl.addEventListener("touchcancel", () => { touching = false; updateAutoplay(); });
  document.addEventListener("visibilitychange", updateAutoplay);

  if ("IntersectionObserver" in window) {
    new IntersectionObserver((entries) => {
      inView = entries[0].isIntersecting;
      updateAutoplay();
    }, { threshold: 0.35 }).observe(carouselEl);
  } else {
    inView = true;
  }

  function recalc() {
    const newMaxIndex = Math.max(0, cards.length - visibleCount());
    const changed = newMaxIndex !== maxIndex;
    if (changed) {
      maxIndex = newMaxIndex;
      current = Math.min(current, maxIndex);
      rebuildDots();
    }
    const hideNav = maxIndex === 0;
    prevBtn.classList.toggle("is-hidden", hideNav);
    nextBtn.classList.toggle("is-hidden", hideNav);
    dotsWrap.classList.toggle("is-hidden", hideNav);
    render();
    if (changed) restartAutoplay(); else updateAutoplay();
  }

  prevBtn.addEventListener("click", () => goTo(current - 1));
  nextBtn.addEventListener("click", () => goTo(current + 1));

  // Flechas de teclado cuando el carrusel tiene el foco
  wrapEl.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft") { e.preventDefault(); goTo(current - 1); }
    else if (e.key === "ArrowRight") { e.preventDefault(); goTo(current + 1); }
  });

  // Arrastrar / deslizar. La mayoria del trafico llega de Discord y X, o sea movil,
  // donde el gesto natural es deslizar la tarjeta, no buscar la flechita.
  let dragX = 0, dragY = 0, dragging = false, decided = false, horizontal = false;

  function dragStart(x, y) { dragX = x; dragY = y; dragging = true; decided = false; horizontal = false; }

  function dragMove(x, y, e) {
    if (!dragging) return;
    const dx = x - dragX;
    const dy = y - dragY;
    if (!decided && (Math.abs(dx) > 8 || Math.abs(dy) > 8)) {
      decided = true;
      horizontal = Math.abs(dx) > Math.abs(dy);
    }
    // Si el gesto es horizontal, es nuestro: cortamos el scroll vertical de la pagina.
    if (decided && horizontal && e.cancelable) e.preventDefault();
  }

  function dragEnd(x) {
    if (!dragging) return;
    const dx = x - dragX;
    dragging = false;
    if (horizontal && Math.abs(dx) > 45) goTo(dx < 0 ? current + 1 : current - 1);
  }

  wrapEl.addEventListener("touchstart", (e) => dragStart(e.touches[0].clientX, e.touches[0].clientY), { passive: true });
  wrapEl.addEventListener("touchmove", (e) => dragMove(e.touches[0].clientX, e.touches[0].clientY, e), { passive: false });
  wrapEl.addEventListener("touchend", (e) => dragEnd(e.changedTouches[0].clientX));
  wrapEl.addEventListener("touchcancel", () => { dragging = false; });

  wrapEl.addEventListener("mousedown", (e) => { dragStart(e.clientX, e.clientY); });
  window.addEventListener("mousemove", (e) => dragMove(e.clientX, e.clientY, e));
  window.addEventListener("mouseup", (e) => dragEnd(e.clientX));
  wrapEl.addEventListener("dragstart", (e) => e.preventDefault());

  let resizeTimer;
  window.addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(recalc, 120);
  });
  window.addEventListener("grx:langchange", () => { rebuildDots(); render(); restartAutoplay(); });

  recalc();
}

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

// Slider de coachings completos: un vídeo a la vez, flechas, puntos, swipe y filtro por rol.
// Los filtros salen de los data-role de cada <article class="vslide">: si mañana hay uno de top, aparece su botón.
document.querySelectorAll("[data-vslider]").forEach((root) => {
  const ROLES = ["top", "jungla", "mid", "adc", "support"];
  const tr = (key, vars) => (typeof t === "function" ? t(key, vars) : key);
  const stage = root.querySelector(".vslider-stage");
  const slides = [...root.querySelectorAll(".vslide")];
  const filtersEl = root.querySelector(".vslider-filters");
  const dotsEl = root.querySelector(".vslider-dots");
  const countEl = root.querySelector(".vslider-count");
  const arrows = root.querySelectorAll(".vslider-arrow");
  const present = ROLES.filter((r) => slides.some((s) => s.dataset.role === r));
  let role = "all";
  let list = slides;
  let index = 0;

  // Si se oculta un vídeo que estaba sonando, vuelve a su miniatura
  const stopVideo = (slide) => {
    const box = slide.querySelector(".yt-lite.is-playing");
    if (box && box._thumb) { box.replaceChildren(...box._thumb); box.classList.remove("is-playing"); }
  };

  const renderFilters = () => {
    filtersEl.hidden = present.length < 2;
    filtersEl.replaceChildren(...["all", ...present].map((r) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "vslider-filter";
      b.dataset.role = r;
      const n = r === "all" ? slides.length : slides.filter((s) => s.dataset.role === r).length;
      b.innerHTML = `${tr("content.role." + r)} <span class="vslider-filter-n">${n}</span>`;
      b.setAttribute("aria-pressed", String(r === role));
      b.addEventListener("click", () => setRole(r));
      return b;
    }));
  };

  const renderDots = () => {
    dotsEl.replaceChildren(...list.map((_, i) => {
      const d = document.createElement("button");
      d.type = "button";
      d.className = "vslider-dot";
      d.setAttribute("aria-label", tr("content.videos.go", { n: i + 1 }));
      d.addEventListener("click", () => show(i));
      return d;
    }));
    dotsEl.hidden = list.length < 2;
  };

  function show(i, dir) {
    const prev = list[index];
    index = Math.max(0, Math.min(list.length - 1, i));
    const cur = list[index];
    slides.forEach((s) => {
      const on = s === cur;
      if (!on) stopVideo(s);
      s.classList.toggle("is-active", on);
      s.toggleAttribute("inert", !on);
      s.setAttribute("aria-hidden", String(!on));
    });
    if (cur && cur !== prev && !reducedMotion.matches) {
      cur.style.setProperty("--vslide-from", `${(dir || 1) * 24}px`);
      cur.classList.remove("is-entering"); void cur.offsetWidth; cur.classList.add("is-entering");
    }
    countEl.textContent = list.length > 1 ? `${index + 1} / ${list.length}` : "";
    root.querySelector(".vslider-nav").classList.toggle("is-hidden", list.length < 2);
    arrows.forEach((b) => { b.disabled = b.dataset.dir === "-1" ? index <= 0 : index >= list.length - 1; });
    [...dotsEl.children].forEach((d, k) => d.setAttribute("aria-current", String(k === index)));
  }

  function setRole(r) {
    role = r;
    list = r === "all" ? slides : slides.filter((s) => s.dataset.role === r);
    index = 0;
    filtersEl.querySelectorAll(".vslider-filter").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.role === r)));
    renderDots();
    show(0);
  }

  arrows.forEach((b) => b.addEventListener("click", () => show(index + Number(b.dataset.dir), Number(b.dataset.dir))));

  root.addEventListener("keydown", (e) => {
    if (e.target.closest("input, textarea")) return;
    if (e.key === "ArrowLeft") { show(index - 1, -1); }
    else if (e.key === "ArrowRight") { show(index + 1, 1); }
  });

  // Swipe en móvil (solo horizontal; el scroll vertical sigue funcionando)
  let x0 = null, y0 = null;
  stage.addEventListener("touchstart", (e) => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
  stage.addEventListener("touchend", (e) => {
    if (x0 === null) return;
    const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0;
    x0 = null;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) { const d = dx < 0 ? 1 : -1; show(index + d, d); }
  }, { passive: true });

  window.addEventListener("grx:langchange", () => {
    renderFilters();
    [...dotsEl.children].forEach((d, i) => d.setAttribute("aria-label", tr("content.videos.go", { n: i + 1 })));
  });

  root.classList.add("is-ready");
  renderFilters();
  setRole("all");
});
