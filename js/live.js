/* Directo de Twitch: cuando GRX está en directo aparece un mini reproductor
   abajo a la derecha (en móvil, un botón "En directo" que lo abre).

   - El estado del canal se consulta a decapi.me (público, sin claves, con CORS).
     Responde "gromixlol is offline" o el tiempo que lleva el directo.
   - El reproductor es el embed oficial de Twitch, visible y de al menos 400x300
     en escritorio: es el tamaño mínimo que pide Twitch para el autoplay, así que
     arranca solo (silenciado) y cuenta como espectador.
   - Minimizar quita el reproductor (deja de reproducir); cerrar lo oculta hasta
     que se cierre la pestaña.
   - Para probarlo sin estar en directo: añade ?live=1 a la URL. */
(function () {
  "use strict";

  var CHANNEL = "gromixlol";
  var STATUS_URL = "https://decapi.me/twitch/uptime/" + CHANNEL;
  var TWITCH_URL = "https://www.twitch.tv/" + CHANNEL;
  var POLL_MS = 2 * 60 * 1000;
  var STATE_KEY = "grx-live-state"; // "open" | "min" | "hidden", solo esta pestaña

  // Twitch solo deja embeber desde un dominio (parent=...), no desde file://.
  var host = window.location.hostname;
  if (!host) return;

  var forced = /[?&]live=1(&|$)/.test(window.location.search);

  // Las páginas sin i18n.js (como /coaching-jungla/) usan estos textos.
  var FALLBACK = {
    "live.badge": "En directo",
    "live.region": "Directo de GRX en Twitch",
    "live.player": "Reproductor del directo de GRX en Twitch",
    "live.open": "Ver el directo",
    "live.twitch": "Abrir en Twitch",
    "live.minimize": "Minimizar el directo",
    "live.close": "Ocultar el aviso de directo",
  };

  function t(key) {
    if (window.GRX && typeof window.GRX.t === "function") return window.GRX.t(key);
    return FALLBACK[key] || key;
  }

  function readState() {
    try { return sessionStorage.getItem(STATE_KEY); } catch (err) { return null; }
  }

  function saveState(value) {
    try { sessionStorage.setItem(STATE_KEY, value); } catch (err) {}
  }

  function isSmallScreen() {
    return window.matchMedia("(max-width: 719px)").matches;
  }

  var dock = null;
  var lastCheck = 0;
  var timer = null;

  var DOT = '<span class="live-dot" aria-hidden="true"></span>';
  var ICON_MIN = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M5 12h14"/></svg>';
  var ICON_CLOSE = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';

  function buildDock() {
    var el = document.createElement("aside");
    el.className = "live-dock";
    el.innerHTML =
      '<div class="live-card">' +
        '<div class="live-bar">' +
          '<span class="live-badge">' + DOT + '<span data-live="live.badge"></span></span>' +
          '<a class="live-chan" href="' + TWITCH_URL + '" target="_blank" rel="noopener" data-live-title="live.twitch">twitch.tv/' + CHANNEL + ' ↗</a>' +
          '<button type="button" class="live-icon-btn" data-act="min" data-live-label="live.minimize">' + ICON_MIN + '</button>' +
        '</div>' +
        '<div class="live-frame"></div>' +
      '</div>' +
      '<div class="live-pill">' +
        '<button type="button" class="live-pill-open" data-act="open">' +
          '<span class="live-badge">' + DOT + '<span data-live="live.badge"></span></span>' +
          '<span class="live-pill-cta" data-live="live.open"></span>' +
        '</button>' +
        '<button type="button" class="live-icon-btn" data-act="hide" data-live-label="live.close">' + ICON_CLOSE + '</button>' +
      '</div>';

    el.addEventListener("click", function (event) {
      var btn = event.target.closest("[data-act]");
      if (!btn) return;
      var act = btn.getAttribute("data-act");
      if (act === "open") setState("open");
      else if (act === "min") setState("min");
      else if (act === "hide") setState("hidden");
    });

    return el;
  }

  function translate() {
    if (!dock) return;
    dock.setAttribute("aria-label", t("live.region"));
    dock.querySelectorAll("[data-live]").forEach(function (node) {
      node.textContent = t(node.getAttribute("data-live"));
    });
    dock.querySelectorAll("[data-live-label]").forEach(function (node) {
      node.setAttribute("aria-label", t(node.getAttribute("data-live-label")));
      node.setAttribute("title", t(node.getAttribute("data-live-label")));
    });
    dock.querySelectorAll("[data-live-title]").forEach(function (node) {
      node.setAttribute("title", t(node.getAttribute("data-live-title")));
    });
    var frame = dock.querySelector("iframe");
    if (frame) frame.setAttribute("title", t("live.player"));
  }

  function mountPlayer() {
    var slot = dock.querySelector(".live-frame");
    if (slot.querySelector("iframe")) return;
    var frame = document.createElement("iframe");
    frame.src = "https://player.twitch.tv/?channel=" + encodeURIComponent(CHANNEL) +
      "&parent=" + encodeURIComponent(host) + "&muted=true&autoplay=true";
    frame.setAttribute("allow", "autoplay; fullscreen");
    frame.setAttribute("allowfullscreen", "");
    frame.setAttribute("title", t("live.player"));
    slot.appendChild(frame);
  }

  function unmountPlayer() {
    var frame = dock && dock.querySelector("iframe");
    if (frame) frame.remove();
  }

  function setState(state) {
    saveState(state);
    if (!dock) return;
    dock.setAttribute("data-state", state);
    dock.hidden = state === "hidden";
    if (state === "open") mountPlayer();
    else unmountPlayer();
  }

  function showLive() {
    if (dock) return;
    dock = buildDock();
    document.body.appendChild(dock);
    translate();
    var saved = readState();
    setState(saved || (isSmallScreen() ? "min" : "open"));
    // Un frame después para que se vea la animación de entrada.
    requestAnimationFrame(function () {
      requestAnimationFrame(function () { if (dock) dock.classList.add("is-in"); });
    });
  }

  function hideLive() {
    if (!dock) return;
    dock.remove();
    dock = null;
  }

  function check() {
    lastCheck = Date.now();
    if (forced) { showLive(); return; }
    fetch(STATUS_URL, { cache: "no-store" })
      .then(function (res) { return res.ok ? res.text() : null; })
      .then(function (text) {
        if (text === null) return; // error del servicio: no tocamos nada
        var body = text.trim().toLowerCase();
        var isOffline = body.indexOf("offline") !== -1;
        var isError = !body || /error|not found|invalid|could not|no user/.test(body);
        if (isError) return;
        if (isOffline) hideLive();
        else showLive();
      })
      .catch(function () {});
  }

  function schedule() {
    clearTimeout(timer);
    timer = setTimeout(function () {
      if (document.visibilityState === "visible") check();
      schedule();
    }, POLL_MS);
  }

  document.addEventListener("visibilitychange", function () {
    if (document.visibilityState === "visible" && Date.now() - lastCheck > POLL_MS) check();
  });
  window.addEventListener("grx:langchange", translate);

  check();
  schedule();
})();
