/* GRX · página pública de reservas */
(function () {
  "use strict";
  const R = window.GRXReservas;
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => document.querySelectorAll(s);

  const T = {
    es: {
      back: "← Volver a grx.coach", demo: "Modo demo: los huecos y las reservas son de ejemplo y no se envían a nadie.",
      role: "Jungla Grandmaster · Head coach de Oxygen Gaming", title: "Reserva tu coaching",
      metaTime: "60–90 minutos", metaWhere: "Por Discord, compartiendo pantalla", tz: "Horas en tu zona: {z}",
      yourChoice: "Tu reserva", note: "Es una solicitud: el hueco queda reservado para ti y te confirmo por correo o Discord.",
      s1: "Sesión", s2: "Día y hora", s3: "Tus datos",
      q1: "¿Qué quieres reservar?", q2: "Elige día y hora", q3: "Tus datos",
      noSlots: "Ahora mismo no hay huecos libres. Escríbeme por Discord y lo cuadramos.",
      backBtn: "Atrás", next: "Continuar", send: "Enviar solicitud", sending: "Enviando…",
      fName: "Nombre o nick", fDiscord: "Usuario de Discord", fEmail: "Correo", fEmailHint: "Para mandarte la confirmación.",
      fRiot: "Riot ID u OP.GG", fServer: "Servidor", fRole: "Tu rol", fGoal: "¿Qué quieres mejorar?",
      fGoalPh: "Tu elo, qué te frena, qué campeones juegas…",
      doneTitle: "¡Solicitud enviada!", doneBody: "Te he guardado el hueco. Lo reviso y te confirmo por correo o por Discord. Mientras tanto, ten a mano una partida reciente o tu OP.GG.",
      dayAsk: "Bajo petición", dayAskBody: "Este día hago coaching solo bajo petición. Dime qué franja te viene bien y te confirmo por Discord si tengo hueco.",
      franjaQ: "¿Qué franja te viene mejor?", franjas: { manana: "Mañana", tarde: "Tarde", igual: "Me da igual" },
      dayFull: "Día completo", dayFullBody: "Ya no quedan horas este día. Apúntate a la lista de espera y, si se libera un hueco, te escribo por Discord.",
      nextAsk: "Consultar disponibilidad", nextWait: "Avísame si se libera", sendAsk: "Enviar consulta", sendWait: "Apuntarme a la lista de espera",
      doneTitleAsk: "¡Consulta enviada!", doneBodyAsk: "Si tengo hueco ese día, te escribo por Discord para cuadrar la hora. Te he mandado un correo de confirmación.",
      doneTitleWait: "¡Estás en la lista de espera!", doneBodyWait: "Si se libera un hueco ese día, te escribo por Discord.",
      sumAsk: "Bajo petición · {f}", sumWait: "Lista de espera", lgHas: "Horas libres", lgAsk: "Bajo petición", lgFull: "Completo",
      errFecha: "Ese día ya no está disponible para esto. Elige otro.",
      savingTitle: "Enviando…", savingBody: "Un momento, estoy guardándolo. Tarda unos segundos: no cierres esta página.",
      q3Team: "Cuéntame de tu equipo", fNameTeam: "Tu nombre o nick", fEmailHintTeam: "Te contesto por aquí o por Discord.",
      fTeam: "Nombre del equipo", fTeamPh: "Opcional", fElo: "Elo aproximado", fEloPh: "Ej.: Esmeralda-Diamante",
      fFormat: "¿Para qué?", formatos: { flex: "Flex", clash: "Clash", torneo: "Torneo o liga", otro: "Otro" },
      fAvail: "¿Qué días y horas os vienen bien?", fAvailPh: "Ej.: martes y jueves por la tarde",
      fGoalTeam: "¿Qué queréis trabajar?", fGoalPhTeam: "Qué os falla como equipo, roles, si jugáis torneos…",
      sendTeam: "Enviar", sumTeam: "Te escribo para cuadrar día y hora", noteTeam: "Con 5 personas es más fácil cuadrarlo hablando: te contesto por correo o por Discord.",
      doneTitleTeam: "¡Mensaje enviado!", doneBodyTeam: "Lo leo y te contesto por correo o por Discord para cuadrar la sesión con tu equipo.",
      dcKicker: "Siguiente paso", dcTitle: "Únete a mi Discord", dcBody: "Ahí te escribo para confirmar y es donde hacemos la sesión. Si tienes dudas, escríbeme a gromixlol.", dcBtn: "Unirme al Discord",
      doneBack: "Volver a grx.coach", pickDay: "Elige un día", noTimes: "No quedan horas este día.",
      spain: "{h} en España", loading: "Cargando huecos…", loadError: "No he podido cargar los huecos. Recarga la página o escríbeme por Discord.",
      errFaltan: "Rellena tu nombre y tu Discord.", errEmail: "Revisa el correo.", errOcupado: "Alguien acaba de coger esa hora. Elige otra.",
      errLimite: "Ya tienes dos solicitudes pendientes. Espera a que te conteste.", errGen: "No se ha podido enviar. Inténtalo otra vez o escríbeme por Discord.",
      perSession: "/ sesión", perPack: "/ pack", from: "desde",
      types: {
        individual: ["Sesión individual", "15\u00a0€", "Para probar o resolver dudas puntuales"],
        pack3: ["Pack 3 sesiones", "40\u00a0€", "Reservas aquí la primera; las siguientes, cuando quieras"],
        pack5: ["Pack 5 sesiones", "60\u00a0€", "Reservas aquí la primera; las siguientes, cuando quieras"],
        pack: ["Ya tengo un pack", "", "Siguiente sesión de un pack que ya tienes"],
        equipo: ["Sesión de equipo", "desde\u00a025\u00a0€", "Para equipos de flex o 5 man"]
      },
      roles: ["Top", "Jungla", "Mid", "ADC", "Support", "Varios"],
      months: ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"],
      dows: ["L", "M", "X", "J", "V", "S", "D"], locale: "es-ES", prev: "Mes anterior", nextM: "Mes siguiente"
    },
    en: {
      back: "← Back to grx.coach", demo: "Demo mode: times and bookings are examples and are not sent to anyone.",
      role: "Grandmaster jungler · Head coach at Oxygen Gaming", title: "Book your coaching",
      metaTime: "60–90 minutes", metaWhere: "On Discord, sharing your screen", tz: "Times in your zone: {z}",
      yourChoice: "Your booking", note: "This is a request: the slot is held for you and I will confirm by email or Discord.",
      s1: "Session", s2: "Date & time", s3: "Your details",
      q1: "What would you like to book?", q2: "Pick a date and time", q3: "Your details",
      noSlots: "There are no free slots right now. Message me on Discord and we will sort it out.",
      backBtn: "Back", next: "Continue", send: "Send request", sending: "Sending…",
      fName: "Name or nickname", fDiscord: "Discord username", fEmail: "Email", fEmailHint: "To send you the confirmation.",
      fRiot: "Riot ID or OP.GG", fServer: "Server", fRole: "Your role", fGoal: "What do you want to improve?",
      fGoalPh: "Your rank, what is holding you back, your champions…",
      doneTitle: "Request sent!", doneBody: "Your slot is held. I will check it and confirm by email or Discord. Meanwhile, have a recent game or your OP.GG ready.",
      dayAsk: "On request", dayAskBody: "On this day I only coach on request. Tell me what time of day suits you and I will confirm on Discord if I have a slot.",
      franjaQ: "What time of day suits you best?", franjas: { manana: "Morning", tarde: "Afternoon", igual: "Any time" },
      dayFull: "Fully booked", dayFullBody: "No times left on this day. Join the waiting list and, if a slot frees up, I will message you on Discord.",
      nextAsk: "Check availability", nextWait: "Let me know if a slot frees up", sendAsk: "Send enquiry", sendWait: "Join the waiting list",
      doneTitleAsk: "Enquiry sent!", doneBodyAsk: "If I have a slot that day, I will message you on Discord to set the time. I have sent you a confirmation email.",
      doneTitleWait: "You are on the waiting list!", doneBodyWait: "If a slot frees up that day, I will message you on Discord.",
      sumAsk: "On request · {f}", sumWait: "Waiting list", lgHas: "Free times", lgAsk: "On request", lgFull: "Fully booked",
      errFecha: "That day is no longer available for this. Pick another one.",
      savingTitle: "Sending…", savingBody: "One moment, I am saving it. It takes a few seconds: do not close this page.",
      q3Team: "Tell me about your team", fNameTeam: "Your name or nickname", fEmailHintTeam: "I will reply here or on Discord.",
      fTeam: "Team name", fTeamPh: "Optional", fElo: "Approximate rank", fEloPh: "E.g. Emerald-Diamond",
      fFormat: "What for?", formatos: { flex: "Flex", clash: "Clash", torneo: "Tournament or league", otro: "Other" },
      fAvail: "Which days and times suit you?", fAvailPh: "E.g. Tuesday and Thursday afternoons",
      fGoalTeam: "What do you want to work on?", fGoalPhTeam: "What goes wrong as a team, roles, whether you play tournaments…",
      sendTeam: "Send", sumTeam: "I will message you to set a day and time", noteTeam: "With 5 people it is easier to sort out by talking: I will reply by email or on Discord.",
      doneTitleTeam: "Message sent!", doneBodyTeam: "I will read it and reply by email or on Discord to set up the session with your team.",
      dcKicker: "Next step", dcTitle: "Join my Discord", dcBody: "That is where I will message you to confirm and where we do the session. Any questions, message me at gromixlol.", dcBtn: "Join the Discord",
      doneBack: "Back to grx.coach", pickDay: "Pick a day", noTimes: "No times left on this day.",
      spain: "{h} in Spain", loading: "Loading times…", loadError: "I could not load the times. Reload the page or message me on Discord.",
      errFaltan: "Fill in your name and Discord.", errEmail: "Check your email.", errOcupado: "Someone just took that time. Pick another one.",
      errLimite: "You already have two pending requests. Wait for my reply.", errGen: "It could not be sent. Try again or message me on Discord.",
      perSession: "/ session", perPack: "/ pack", from: "from",
      types: {
        individual: ["Single session", "€15", "To try it out or solve specific doubts"],
        pack3: ["3-session pack", "€40", "Book the first one here, the rest whenever you want"],
        pack5: ["5-session pack", "€60", "Book the first one here, the rest whenever you want"],
        pack: ["I already have a pack", "", "Next session of a pack you already have"],
        equipo: ["Team session", "from\u00a0€25", "For flex or 5-stack teams"]
      },
      roles: ["Top", "Jungle", "Mid", "ADC", "Support", "Several"],
      months: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"],
      dows: ["M", "T", "W", "T", "F", "S", "S"], locale: "en-GB", prev: "Previous month", nextM: "Next month"
    }
  };
  const ROLES_ES = ["Top", "Jungla", "Mid", "ADC", "Support", "Varios"];

  const urlLang = new URLSearchParams(location.search).get("lang");
  let lang = urlLang === "en" || urlLang === "es" ? urlLang : ((() => { try { return localStorage.getItem("grx-lang"); } catch (e) { return null; } })() || (navigator.language || "es").slice(0, 2));
  if (lang !== "en") lang = "es";
  const t = (k) => T[lang][k];

  const zonaLocal = Intl.DateTimeFormat().resolvedOptions().timeZone || R.ZONA;
  const st = { paso: 1, tipo: null, huecos: [], peticion: [], completos: [], franja: "igual", porDia: {}, mes: R.partes(new Date(), zonaLocal).fecha.slice(0, 7), dia: null, hora: null, cargado: false, error: false };

  /* ---------- formato ---------- */
  const fHora = (d, zona) => new Intl.DateTimeFormat(t("locale"), { timeZone: zona, hour: "2-digit", minute: "2-digit" }).format(d);
  const fDiaLargo = (d, zona) => {
    const s = new Intl.DateTimeFormat(t("locale"), { timeZone: zona, weekday: "long", day: "numeric", month: "long" }).format(d);
    return s.charAt(0).toUpperCase() + s.slice(1);
  };

  const fDiaFecha = (f) => fDiaLargo(R.enZona(f, "12:00", R.ZONA), R.ZONA);
  /** Qué se puede hacer el día elegido: reservar hora, consultar (bajo petición) o lista de espera. */
  const modo = () => (st.dia && st.porDia[st.dia] ? "hora" : st.peticion.includes(st.dia) ? "consulta" : st.completos.includes(st.dia) ? "espera" : null);

  /* ---------- idioma ---------- */
  function aplicarIdioma() {
    document.documentElement.lang = lang;
    $$("[data-t]").forEach((el) => { el.textContent = t(el.dataset.t); });
    $$("[data-tp]").forEach((el) => { el.placeholder = t(el.dataset.tp); });
    $$("[data-lang]").forEach((b) => {
      b.classList.toggle("is-active", b.dataset.lang === lang);
      b.setAttribute("aria-pressed", String(b.dataset.lang === lang));
    });
    $("#prevMonth").setAttribute("aria-label", t("prev"));
    $("#nextMonth").setAttribute("aria-label", t("nextM"));
    $("#tzLabel").textContent = t("tz").replace("{z}", zonaLocal.replace(/_/g, " "));
    document.title = lang === "en" ? "Book your LoL coaching | GRX" : "Reserva tu coaching de LoL | GRX";
    pintarTipos();
    pintarRoles();
    pintarFormatos();
    pintarCalendario();
    modoEquipo();
    pintarResumen();
  }

  $$("[data-lang]").forEach((b) => b.addEventListener("click", () => {
    lang = b.dataset.lang;
    try { localStorage.setItem("grx-lang", lang); } catch (e) {}
    aplicarIdioma();
  }));

  /* ---------- pasos ---------- */
  const esEquipo = () => st.tipo === "equipo";
  // El servidor (Apps Script) tarda más la primera vez que se le llama tras un rato parado.
  // Al abrir el formulario le mandamos un aviso para que esté despierto cuando el alumno pulse Enviar.
  let ultimoAviso = 0;
  function despertar() {
    if (Date.now() - ultimoAviso < 60000) return;
    ultimoAviso = Date.now();
    R.get("ping").catch(() => {});
  }
  function irA(n, quieto) {
    // La sesión de equipo no elige día ni hora: del paso 1 va directa al formulario y vuelve al 1.
    if (n === 2 && esEquipo()) n = st.paso === 3 ? 1 : 3;
    st.paso = n;
    if (n === 3) despertar();
    modoEquipo();
    [1, 2, 3, 4].forEach((i) => { $("#pane" + i).hidden = i !== n; });
    $$("#steps li").forEach((li) => {
      const s = Number(li.dataset.step);
      li.classList.toggle("is-on", s === n);
      li.classList.toggle("is-done", s < n || n === 4);
    });
    $("#steps").hidden = n === 4;
    $(".rs-card").classList.toggle("is-compact", n > 1);
    pintarResumen();
    if (!quieto && window.innerWidth < 860) $(".rs-main").scrollIntoView({ behavior: "smooth", block: "start" });
  }
  $$("[data-go]").forEach((b) => b.addEventListener("click", () => irA(Number(b.dataset.go))));
  $$("#steps li").forEach((li) => li.addEventListener("click", () => {
    const s = Number(li.dataset.step);
    if (s < st.paso && st.paso !== 4) irA(s);
  }));

  function modoEquipo() {
    const eq = esEquipo();
    $('#steps li[data-step="2"]').hidden = eq;
    $("#step3n").textContent = eq ? "2" : "3";
    $("#pane3").classList.toggle("is-team", eq);
    const pon = (sel, k) => { const el = $(sel); el.dataset.t = k; el.textContent = t(k); };
    pon("#q3", eq ? "q3Team" : "q3");
    pon("#lName", eq ? "fNameTeam" : "fName");
    pon("#lEmailHint", eq ? "fEmailHintTeam" : "fEmailHint");
    pon("#lGoal", eq ? "fGoalTeam" : "fGoal");
    pon("#note", eq ? "noteTeam" : "note");
    $("#tGoal").dataset.tp = eq ? "fGoalPhTeam" : "fGoalPh";
    $("#tGoal").placeholder = t($("#tGoal").dataset.tp);
    if (eq) pon("#send", "sendTeam");
  }

  function pintarFormatos() {
    const box = $("#formatos");
    const marcado = (box.querySelector("input:checked") || {}).value;
    box.innerHTML = "";
    Object.keys(T.es.formatos).forEach((k) => {
      const l = document.createElement("label");
      l.className = "rs-chip";
      l.innerHTML = `<input type="radio" name="formato"><span></span>`;
      l.querySelector("input").value = k;
      l.querySelector("input").checked = marcado === k;
      l.querySelector("span").textContent = t("formatos")[k];
      box.appendChild(l);
    });
  }

  /* ---------- paso 1: tipo ---------- */
  function pintarTipos() {
    const box = $("#types");
    box.innerHTML = "";
    Object.keys(T.es.types).forEach((k) => {
      const [nombre, precio, desc] = t("types")[k];
      const b = document.createElement("button");
      b.type = "button";
      b.className = "rs-type" + (st.tipo === k ? " is-on" : "");
      b.setAttribute("role", "radio");
      b.setAttribute("aria-checked", String(st.tipo === k));
      b.innerHTML = `<span class="rs-type-top"><b></b><em></em></span><small></small>`;
      b.querySelector("b").textContent = nombre;
      b.querySelector("em").textContent = precio;
      b.querySelector("small").textContent = desc;
      b.addEventListener("click", () => {
        st.tipo = k;
        pintarTipos();
        irA(2);
      });
      box.appendChild(b);
    });
  }

  /* ---------- paso 2: calendario ---------- */
  function agrupar() {
    st.porDia = {};
    st.huecos.forEach((iso) => {
      const d = new Date(iso);
      const f = R.partes(d, zonaLocal).fecha;
      (st.porDia[f] = st.porDia[f] || []).push(d);
    });
    const conHoras = Object.keys(st.porDia).sort();
    const dias = [...new Set([...conHoras, ...st.peticion, ...st.completos])].sort();
    if (dias.length && !dias.some((f) => f.startsWith(st.mes))) st.mes = dias[0].slice(0, 7);
    if (!st.dia || !dias.includes(st.dia)) st.dia = conHoras[0] || dias[0] || null;
  }

  function pintarCalendario() {
    if (!st.mes) return;
    const [y, m] = st.mes.split("-").map(Number);
    $("#monthLabel").textContent = `${t("months")[m - 1]} ${y}`;
    $("#dows").innerHTML = t("dows").map((d) => `<span>${d}</span>`).join("");
    const box = $("#days");
    box.innerHTML = "";
    const primero = `${st.mes}-01`;
    const hueco = R.dowDeFecha(primero) - 1;
    const diasMes = new Date(Date.UTC(y, m, 0)).getUTCDate();
    const hoy = R.partes(new Date(), zonaLocal).fecha;
    for (let i = 0; i < hueco; i++) box.appendChild(document.createElement("span"));
    for (let d = 1; d <= diasMes; d++) {
      const f = `${st.mes}-${String(d).padStart(2, "0")}`;
      const libre = !!st.porDia[f];
      const ask = !libre && st.peticion.includes(f);
      const full = !libre && !ask && st.completos.includes(f);
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = d;
      b.className = "rs-day" + (libre ? " has" : ask ? " ask" : full ? " full" : "") + (f === st.dia ? " is-on" : "") + (f === hoy ? " today" : "");
      b.disabled = !libre && !ask && !full;
      if (libre) b.setAttribute("aria-label", `${fDiaLargo(st.porDia[f][0], zonaLocal)} · ${st.porDia[f].length}`);
      else if (ask || full) b.setAttribute("aria-label", `${fDiaFecha(f)} · ${t(ask ? "dayAsk" : "dayFull")}`);
      b.addEventListener("click", () => { st.dia = f; st.hora = null; pintarCalendario(); pintarResumen(); });
      box.appendChild(b);
    }
    const meses = [...Object.keys(st.porDia), ...st.peticion, ...st.completos].map((f) => f.slice(0, 7));
    const ley = [["has", "lgHas", Object.keys(st.porDia).length], ["ask", "lgAsk", st.peticion.length], ["full", "lgFull", st.completos.length]];
    $("#legend").innerHTML = ley.filter((x) => x[2]).length > 1 ? ley.filter((x) => x[2]).map(([c, k]) => `<span><i class="lg-${c}"></i>${t(k)}</span>`).join("") : "";
    $("#prevMonth").disabled = !meses.some((x) => x < st.mes);
    $("#nextMonth").disabled = !meses.some((x) => x > st.mes);
    pintarHoras();
  }

  function moverMes(delta) {
    const [y, m] = st.mes.split("-").map(Number);
    const d = new Date(Date.UTC(y, m - 1 + delta, 1));
    st.mes = d.toISOString().slice(0, 7);
    const enMes = [...Object.keys(st.porDia), ...st.peticion, ...st.completos].sort().filter((f) => f.startsWith(st.mes));
    if (enMes.length && (!st.dia || !st.dia.startsWith(st.mes))) { st.dia = enMes[0]; st.hora = null; }
    pintarCalendario();
  }
  $("#prevMonth").addEventListener("click", () => moverMes(-1));
  $("#nextMonth").addEventListener("click", () => moverMes(1));

  function pintarHoras() {
    const box = $("#times");
    box.innerHTML = "";
    const vacio = st.cargado && !st.huecos.length && !st.peticion.length && !st.completos.length;
    $("#noSlots").hidden = !vacio;
    $(".rs-picker").hidden = vacio;
    $("#askBox").hidden = true;
    if (!st.cargado) {
      $("#timesDay").textContent = st.error ? t("loadError") : t("loading");
      return;
    }
    if (!st.dia) { $("#timesDay").textContent = t("pickDay"); return; }
    const m = modo();
    $("#to3").dataset.t = m === "consulta" ? "nextAsk" : m === "espera" ? "nextWait" : "next";
    $("#to3").textContent = t($("#to3").dataset.t);
    if (m === "consulta" || m === "espera") {
      $("#timesDay").textContent = fDiaFecha(st.dia);
      $("#askBox").hidden = false;
      $("#askBox").classList.toggle("is-full", m === "espera");
      $("#askTitle").textContent = t(m === "consulta" ? "dayAsk" : "dayFull");
      $("#askBody").textContent = t(m === "consulta" ? "dayAskBody" : "dayFullBody");
      const fr = $("#franjas");
      fr.hidden = m !== "consulta";
      fr.innerHTML = m === "consulta" ? `<p>${t("franjaQ")}</p>` + Object.keys(T.es.franjas).map((k) =>
        `<button type="button" class="rs-franja${st.franja === k ? " is-on" : ""}" data-f="${k}">${t("franjas")[k]}</button>`).join("") : "";
      fr.querySelectorAll("button").forEach((b) => b.addEventListener("click", () => { st.franja = b.dataset.f; pintarHoras(); pintarResumen(); }));
      $("#to3").disabled = false;
      return;
    }
    const lista = st.porDia[st.dia] || [];
    $("#timesDay").textContent = lista.length ? fDiaLargo(lista[0], zonaLocal) : t("noTimes");
    const otraZona = zonaLocal !== R.ZONA && lista.length && fHora(lista[0], zonaLocal) !== fHora(lista[0], R.ZONA);
    lista.forEach((d) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "rs-time" + (st.hora && st.hora.getTime() === d.getTime() ? " is-on" : "");
      b.innerHTML = `<b></b>${otraZona ? "<small></small>" : ""}`;
      b.querySelector("b").textContent = fHora(d, zonaLocal);
      if (otraZona) b.querySelector("small").textContent = t("spain").replace("{h}", fHora(d, R.ZONA));
      b.addEventListener("click", () => { st.hora = d; pintarHoras(); pintarResumen(); });
      box.appendChild(b);
    });
    $("#to3").disabled = !st.hora;
  }
  $("#to3").addEventListener("click", () => {
    const m = modo();
    if (m === "hora" && !st.hora) return;
    if (!m) return;
    $("#send").dataset.t = m === "consulta" ? "sendAsk" : m === "espera" ? "sendWait" : "send";
    $("#send").textContent = t($("#send").dataset.t);
    irA(3);
  });

  /* ---------- resumen lateral ---------- */
  function pintarResumen() {
    const hay = st.tipo && st.paso > 1;
    $("#summary").hidden = !hay;
    if (!hay) return;
    $("#sumType").textContent = t("types")[st.tipo][0] + (t("types")[st.tipo][1] ? ` · ${t("types")[st.tipo][1]}` : "");
    const m = modo();
    if (esEquipo()) { $("#sumWhen").textContent = t("sumTeam"); $("#sumSpain").textContent = ""; return; }
    $("#sumWhen").textContent = m === "consulta" ? `${fDiaFecha(st.dia)} · ${t("sumAsk").replace("{f}", t("franjas")[st.franja])}`
      : m === "espera" ? `${fDiaFecha(st.dia)} · ${t("sumWait")}`
      : st.hora ? `${fDiaLargo(st.hora, zonaLocal)} · ${fHora(st.hora, zonaLocal)}` : "";
    const otra = m === "hora" && st.hora && fHora(st.hora, zonaLocal) !== fHora(st.hora, R.ZONA);
    $("#sumSpain").textContent = otra ? t("spain").replace("{h}", fHora(st.hora, R.ZONA)) : "";
  }

  /* ---------- paso 3: datos ---------- */
  function pintarRoles() {
    const box = $("#roles");
    const marcado = (box.querySelector("input:checked") || {}).value;
    box.innerHTML = "";
    t("roles").forEach((r, i) => {
      const l = document.createElement("label");
      l.className = "rs-chip";
      l.innerHTML = `<input type="radio" name="rol"><span></span>`;
      l.querySelector("input").value = ROLES_ES[i];
      l.querySelector("input").checked = marcado === ROLES_ES[i];
      l.querySelector("span").textContent = r;
      box.appendChild(l);
    });
  }

  function error(msg) {
    const e = $("#formError");
    e.textContent = msg;
    e.hidden = !msg;
  }

  $("#pane3").addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const f = ev.target;
    const datos = Object.fromEntries(new FormData(f).entries());
    if (!datos.nombre.trim() || !datos.discord.trim()) return error(t("errFaltan"));
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(datos.email.trim())) return error(t("errEmail"));
    error("");
    const btn = $("#send");
    if (btn.disabled) return;
    btn.disabled = true;
    const m = esEquipo() ? "equipo" : modo();
    const comun = { tipo: st.tipo, idioma: lang, zona: zonaLocal };
    // Se pasa a la pantalla final al momento («Enviando…») y se confirma cuando contesta el servidor.
    // Si falla, se vuelve al formulario con el aviso: nunca se da por reservado sin respuesta.
    $("#doneWhen").textContent = m === "equipo" ? (datos.equipo || "").trim()
      : m === "hora" ? `${fDiaLargo(st.hora, zonaLocal)} · ${fHora(st.hora, zonaLocal)}`
      : m === "consulta" ? `${fDiaFecha(st.dia)} · ${t("franjas")[st.franja]}` : fDiaFecha(st.dia);
    pantallaFinal("savingTitle", "savingBody", true);
    irA(4);
    try {
      if (m === "equipo") await R.post(Object.assign(datos, comun, { a: "equipo" }));
      else if (m === "hora") await R.post(Object.assign(datos, comun, { a: "solicitar", inicio: st.hora.toISOString() }));
      else await R.post(Object.assign(datos, comun, { a: m, fecha: st.dia, franja: st.franja }));
      pantallaFinal(m === "equipo" ? "doneTitleTeam" : m === "consulta" ? "doneTitleAsk" : m === "espera" ? "doneTitleWait" : "doneTitle",
        m === "equipo" ? "doneBodyTeam" : m === "consulta" ? "doneBodyAsk" : m === "espera" ? "doneBodyWait" : "doneBody", false);
    } catch (e) {
      irA(3, true);
      const m = String(e.message);
      if (m === "ocupado" || m === "fecha") {
        error(t(m === "fecha" ? "errFecha" : "errOcupado"));
        st.hora = null;
        await cargar();
        setTimeout(() => irA(2), 1400);
      } else {
        error(m === "faltan" ? t("errFaltan") : m === "email" ? t("errEmail") : m === "limite" ? t("errLimite") : t("errGen"));
      }
    } finally {
      btn.disabled = false;
    }
  });

  function pantallaFinal(titulo, cuerpo, guardando) {
    $("#pane4").classList.toggle("is-saving", guardando);
    $("#doneTitle").dataset.t = titulo;
    $("#doneBody").dataset.t = cuerpo;
    $("#doneTitle").textContent = t(titulo);
    $("#doneBody").textContent = t(cuerpo);
  }

  /* ---------- arranque ---------- */
  async function cargar() {
    try {
      const r = await R.get("huecos");
      st.huecos = r.huecos || [];
      st.peticion = r.peticion || [];
      st.completos = r.completos || [];
      st.error = false;
    } catch (e) {
      st.huecos = [];
      st.peticion = [];
      st.completos = [];
      st.error = true;
    }
    st.cargado = !st.error;
    agrupar();
    pintarCalendario();
  }

  $("#demoBar").hidden = !R.demo;
  const pre = new URLSearchParams(location.search).get("tipo");
  if (pre && T.es.types[pre]) st.tipo = pre;
  aplicarIdioma();
  irA(st.tipo ? 2 : 1, true);
  cargar();
})();
