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
      yourChoice: "Tu reserva", note: "Al enviarla te llega un código por correo para confirmarla. Después la reviso y te confirmo la sesión por correo o Discord.",
      noteAsk: "Es una consulta: si tengo hueco, te escribo por Discord.",
      s1: "Sesión", s2: "Día y hora", s3: "Tus datos",
      q1: "¿Qué quieres reservar?", q2: "Elige día y hora", q3: "Tus datos",
      packNote: "Esta opción es solo si ya has comprado un pack de 3 o 5 sesiones y quieres reservar la siguiente. ¿Aún no tienes pack?", packNoteBtn: "Elige tu sesión →",
      noSlots: "Ahora mismo no hay huecos libres. Escríbeme por Discord y lo cuadramos.",
      backBtn: "Atrás", next: "Continuar", send: "Enviar solicitud", sending: "Enviando…",
      fName: "Nombre o nick", fDiscord: "Usuario de Discord", fEmail: "Correo", fEmailHint: "Para mandarte la confirmación.", fEmailHintCode: "Te llegará un código para confirmar la reserva.",
      fRiot: "Riot ID u OP.GG", fServer: "Servidor", fRole: "Tu rol", fGoal: "¿Qué quieres mejorar?",
      fGoalPh: "Tu elo, qué te frena, qué campeones juegas…",
      doneTitle: "¡Solicitud confirmada!", doneBody: "Ya está: el hueco es tuyo mientras la reviso. Te confirmo la sesión por correo y por Discord; no tienes que hacer nada más.",
      vKicker: "Último paso", vTitle: "Confirma tu correo", vBtn: "Confirmar", vChecking: "Confirmando…",
      vBody: "Te he enviado un correo a {email} con un código de 6 cifras. Escríbelo aquí o pulsa «Confirmar mi sesión» en el correo.",
      vHold: "Tu hueco del {when} está guardado", vHoldEnd: "Se ha pasado el tiempo y el hueco se ha liberado.",
      vSpam: "¿No te llega? Mira en Spam o Promociones.", vResend: "Reenviar correo", vChange: "Cambiar correo", vResent: "Te lo he vuelto a enviar.",
      vDemo: "Modo demo: el código es {c}.",
      errCodigo: "Ese código no es correcto. Revísalo en el correo.", errIntentos: "Demasiados intentos. Pulsa «Reenviar correo» y prueba otra vez.",
      errReenvios: "Ya te lo he enviado varias veces. Si no te llega, escríbeme por Discord.",
      errCaducada: "Vuelve a elegir hora. Si el correo te llega tarde, pulsa su botón: si nadie ha cogido la hora, sigue siendo tuya.",
      errSaturado: "Ahora mismo hay muchas reservas a medio hacer. Prueba en unos minutos o escríbeme por Discord.",
      linkTitle: "Confirmando tu reserva…", linkBody: "Un momento.",
      linkExpTitle: "Este enlace ha caducado", linkExpBody: "Ha pasado el tiempo y el hueco se liberó, o hiciste otra reserva después. Vuelve a elegir hora: es un momento.",
      linkErrBody: "No he podido confirmarla. Recarga la página o escríbeme por Discord.", retryBtn: "Elegir otra hora",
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
      q3Rev: "Pásame tu partida", fEmailHintRev: "Aquí o por Discord te mando el vídeo.", fRiotRev: "Tu OP.GG o Riot ID",
      fGame: "Enlace a la partida", fGamePh: "YouTube (oculto), Drive, Twitch…", fGameHint: "Grabada desde tu POV. Si es una replay (.rofl), déjalo vacío y me la pasas por Discord.",
      fGoalRev: "¿En qué quieres que me fije?", fGoalPhRev: "Opcional: campeón, minuto de una jugada, qué crees que te frena…",
      metaTimeRev: "Vídeo listo en menos de 48 horas", metaWhereRev: "Sin llamada: lo ves cuando quieras",
      sendRev: "Pedir revisión", sumRev: "Vídeo en menos de 48 horas", noteRev: "Te escribo por correo o por Discord para el pago (Bizum o PayPal). Las 48 horas cuentan desde que tengo la partida y el pago.",
      doneTitleRev: "¡Revisión pedida!", doneBodyRev: "Te escribo por correo o por Discord para el pago (Bizum o PayPal). En cuanto lo tenga junto con tu partida, te mando el vídeo en menos de 48 horas.",
      dcBodyRev: "Ahí me puedes pasar la replay y te aviso cuando el vídeo esté listo. Si tienes dudas, escríbeme a gromixlol.",
      errRiot: "Pon tu OP.GG o tu Riot ID (Nombre#EUW).", errLimiteRev: "Ya me has enviado varias peticiones. Espera a que te conteste.",
      dcKicker: "Siguiente paso", dcTitle: "Únete a mi Discord", dcBody: "Ahí te escribo para confirmar y es donde hacemos la sesión. Si tienes dudas, escríbeme a gromixlol.", dcBtn: "Unirme al Discord",
      doneBack: "Volver a grx.coach", pickDay: "Elige un día", noTimes: "No quedan horas este día.",
      spain: "{h} en España", loading: "Cargando huecos…", loadError: "No he podido cargar los huecos. Recarga la página o escríbeme por Discord.",
      errFaltan: "Rellena tu nombre y tu Discord.", errEmail: "Revisa el correo.", errOcupado: "Alguien acaba de coger esa hora. Elige otra.",
      errLimite: "Ya tienes dos solicitudes pendientes. Espera a que te conteste.", errGen: "No se ha podido enviar. Inténtalo otra vez o escríbeme por Discord.",
      perSession: "/ sesión", perPack: "/ pack", from: "desde",
      types: {
        revision: ["Revisión de tu partida", "9,99\u00a0€", "Sin llamada: me pasas una partida y tu OP.GG y te mando la revisión en vídeo"],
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
      yourChoice: "Your booking", note: "When you send it you get a code by email to confirm it. Then I check it and confirm the session by email or Discord.",
      noteAsk: "This is an enquiry: if I have a slot, I will message you on Discord.",
      s1: "Session", s2: "Date & time", s3: "Your details",
      q1: "What would you like to book?", q2: "Pick a date and time", q3: "Your details",
      packNote: "This option is only if you have already bought a 3 or 5-session pack and want to book the next one. No pack yet?", packNoteBtn: "Choose your session →",
      noSlots: "There are no free slots right now. Message me on Discord and we will sort it out.",
      backBtn: "Back", next: "Continue", send: "Send request", sending: "Sending…",
      fName: "Name or nickname", fDiscord: "Discord username", fEmail: "Email", fEmailHint: "To send you the confirmation.", fEmailHintCode: "You will get a code to confirm the booking.",
      fRiot: "Riot ID or OP.GG", fServer: "Server", fRole: "Your role", fGoal: "What do you want to improve?",
      fGoalPh: "Your rank, what is holding you back, your champions…",
      doneTitle: "Request confirmed!", doneBody: "Done: the slot is yours while I check it. I will confirm the session by email and on Discord; you do not need to do anything else.",
      vKicker: "Last step", vTitle: "Confirm your email", vBtn: "Confirm", vChecking: "Confirming…",
      vBody: "I have sent an email to {email} with a 6-digit code. Type it here or press «Confirm my session» in the email.",
      vHold: "Your slot on {when} is held for", vHoldEnd: "Time is up and the slot has been released.",
      vSpam: "Not there? Check Spam or Promotions.", vResend: "Resend email", vChange: "Change email", vResent: "I have sent it again.",
      vDemo: "Demo mode: the code is {c}.",
      errCodigo: "That code is not right. Check it in the email.", errIntentos: "Too many attempts. Press «Resend email» and try again.",
      errReenvios: "I have already sent it several times. If it does not arrive, message me on Discord.",
      errCaducada: "Pick a time again. If the email arrives late, press its button: if nobody has taken the time, it is still yours.",
      errSaturado: "There are a lot of unfinished bookings right now. Try again in a few minutes or message me on Discord.",
      linkTitle: "Confirming your booking…", linkBody: "One moment.",
      linkExpTitle: "This link has expired", linkExpBody: "Time ran out and the slot was released, or you made another booking afterwards. Pick a time again: it only takes a moment.",
      linkErrBody: "I could not confirm it. Reload the page or message me on Discord.", retryBtn: "Pick another time",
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
      q3Rev: "Send me your game", fEmailHintRev: "I will send the video here or on Discord.", fRiotRev: "Your OP.GG or Riot ID",
      fGame: "Link to the game", fGamePh: "YouTube (unlisted), Drive, Twitch…", fGameHint: "Recorded from your POV. If it is a replay (.rofl), leave this empty and send it to me on Discord.",
      fGoalRev: "What should I look at?", fGoalPhRev: "Optional: champion, minute of a play, what you think is holding you back…",
      metaTimeRev: "Video ready in under 48 hours", metaWhereRev: "No call: watch it whenever you want",
      sendRev: "Request a review", sumRev: "Video in under 48 hours", noteRev: "I will message you by email or on Discord about payment (Bizum or PayPal). The 48 hours start once I have the game and the payment.",
      doneTitleRev: "Review requested!", doneBodyRev: "I will message you by email or on Discord about payment (Bizum or PayPal). Once I have it and your game, I will send you the video in under 48 hours.",
      dcBodyRev: "You can send me the replay there and I will let you know when the video is ready. Any questions, message me at gromixlol.",
      errRiot: "Enter your OP.GG or Riot ID (Name#EUW).", errLimiteRev: "You have already sent me several requests. Wait for my reply.",
      dcKicker: "Next step", dcTitle: "Join my Discord", dcBody: "That is where I will message you to confirm and where we do the session. Any questions, message me at gromixlol.", dcBtn: "Join the Discord",
      doneBack: "Back to grx.coach", pickDay: "Pick a day", noTimes: "No times left on this day.",
      spain: "{h} in Spain", loading: "Loading times…", loadError: "I could not load the times. Reload the page or message me on Discord.",
      errFaltan: "Fill in your name and Discord.", errEmail: "Check your email.", errOcupado: "Someone just took that time. Pick another one.",
      errLimite: "You already have two pending requests. Wait for my reply.", errGen: "It could not be sent. Try again or message me on Discord.",
      perSession: "/ session", perPack: "/ pack", from: "from",
      types: {
        revision: ["Review of your game", "€9.99", "No call: send me a game and your OP.GG and I send you a video review"],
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
    textosCodigo();
  }

  $$("[data-lang]").forEach((b) => b.addEventListener("click", () => {
    lang = b.dataset.lang;
    try { localStorage.setItem("grx-lang", lang); } catch (e) {}
    aplicarIdioma();
  }));

  /* ---------- pasos ---------- */
  const esEquipo = () => st.tipo === "equipo";
  const esRevision = () => st.tipo === "revision";
  const sinHora = () => esEquipo() || esRevision();
  // El servidor (Apps Script) tarda más la primera vez que se le llama tras un rato parado.
  // Al abrir el formulario le mandamos un aviso para que esté despierto cuando el alumno pulse Enviar.
  let ultimoAviso = 0;
  function despertar() {
    if (Date.now() - ultimoAviso < 60000) return;
    ultimoAviso = Date.now();
    R.get("ping").catch(() => {});
  }
  function irA(n, quieto) {
    // La sesión de equipo y la revisión no eligen día ni hora: del paso 1 van directas al formulario y vuelven al 1.
    if (n === 2 && sinHora()) n = st.paso === 3 ? 1 : 3;
    st.paso = n;
    if (n === 3) despertar();
    modoEquipo();
    [1, 2, 3, 4, 5].forEach((i) => { $("#pane" + i).hidden = i !== n; });
    $$("#steps li").forEach((li) => {
      const s = Number(li.dataset.step);
      li.classList.toggle("is-on", s === n);
      li.classList.toggle("is-done", s < n || n >= 4);
    });
    $("#steps").hidden = n >= 4;
    $(".rs-card").classList.toggle("is-compact", n > 1);
    pintarResumen();
    if (!quieto && window.innerWidth < 860) $(".rs-main").scrollIntoView({ behavior: "smooth", block: "start" });
  }
  $$("[data-go]").forEach((b) => b.addEventListener("click", () => irA(Number(b.dataset.go))));
  // «Ya tengo un pack» es solo para quien ya lo ha comprado: si no, vuelve a elegir sesión
  $("#packNoteBack").addEventListener("click", () => { st.tipo = null; st.dia = null; st.hora = null; pintarTipos(); irA(1); });
  $$("#steps li").forEach((li) => li.addEventListener("click", () => {
    const s = Number(li.dataset.step);
    if (s < st.paso && st.paso < 4) irA(s);
  }));

  function modoEquipo() {
    const eq = esEquipo(), rev = esRevision();
    $('#steps li[data-step="2"]').hidden = eq || rev;
    $("#step3n").textContent = eq || rev ? "2" : "3";
    $("#pane3").classList.toggle("is-rev", rev);
    $("#pane3").classList.toggle("is-team", eq);
    const pon = (sel, k) => { const el = $(sel); el.dataset.t = k; el.textContent = t(k); };
    pon("#q3", eq ? "q3Team" : rev ? "q3Rev" : "q3");
    pon("#lName", eq ? "fNameTeam" : "fName");
    pon("#lEmailHint", eq ? "fEmailHintTeam" : rev ? "fEmailHintRev" : modo() === "hora" || !st.dia ? "fEmailHintCode" : "fEmailHint");
    pon("#lGoal", eq ? "fGoalTeam" : rev ? "fGoalRev" : "fGoal");
    pon("#lRiot", rev ? "fRiotRev" : "fRiot");
    pon("#metaTime", rev ? "metaTimeRev" : "metaTime");
    pon("#metaWhere", rev ? "metaWhereRev" : "metaWhere");
    pon("#dcBody", rev ? "dcBodyRev" : "dcBody");
    $("#tzLabel").parentNode.hidden = rev;
    pon("#note", eq ? "noteTeam" : rev ? "noteRev" : modo() === "consulta" || modo() === "espera" ? "noteAsk" : "note");
    $("#tGoal").dataset.tp = eq ? "fGoalPhTeam" : rev ? "fGoalPhRev" : "fGoalPh";
    $("#tGoal").placeholder = t($("#tGoal").dataset.tp);
    if (eq || rev) pon("#send", eq ? "sendTeam" : "sendRev");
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
    if (window.innerWidth >= 860) setTimeout(() => { const n = $("#pane3 [name=nombre]"); if (n && !n.value) n.focus(); }, 50);
  });

  /* ---------- resumen lateral ---------- */
  function pintarResumen() {
    $("#packNote").hidden = st.tipo !== "pack";
    const hay = st.tipo && st.paso > 1;
    $("#summary").hidden = !hay;
    if (!hay) return;
    $("#sumType").textContent = t("types")[st.tipo][0] + (t("types")[st.tipo][1] ? ` · ${t("types")[st.tipo][1]}` : "");
    const m = modo();
    if (sinHora()) { $("#sumWhen").textContent = t(esEquipo() ? "sumTeam" : "sumRev"); $("#sumSpain").textContent = ""; return; }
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

  // Contador del comentario: solo aparece cuando queda poco sitio.
  $("#tGoal").addEventListener("input", (ev) => {
    const n = ev.target.value.length, max = ev.target.maxLength;
    $("#goalCount").hidden = n < max * 0.8;
    $("#goalCount").textContent = `${n} / ${max}`;
  });

  $("#pane3").addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const f = ev.target;
    const datos = Object.fromEntries(new FormData(f).entries());
    if (!datos.nombre.trim() || !datos.discord.trim()) return error(t("errFaltan"));
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(datos.email.trim())) return error(t("errEmail"));
    if (esRevision() && !datos.riot.trim()) return error(t("errRiot"));
    error("");
    const btn = $("#send");
    if (btn.disabled) return;
    btn.disabled = true;
    const m = sinHora() ? st.tipo : modo();
    const comun = { tipo: st.tipo, idioma: lang, zona: zonaLocal };
    // Se pasa a la pantalla final al momento («Enviando…») y se confirma cuando contesta el servidor.
    // Si falla, se vuelve al formulario con el aviso: nunca se da por reservado sin respuesta.
    $("#doneWhen").textContent = m === "equipo" ? (datos.equipo || "").trim() : m === "revision" ? ""
      : m === "hora" ? `${fDiaLargo(st.hora, zonaLocal)} · ${fHora(st.hora, zonaLocal)}`
      : m === "consulta" ? `${fDiaFecha(st.dia)} · ${t("franjas")[st.franja]}` : fDiaFecha(st.dia);
    pantallaFinal("savingTitle", "savingBody", true);
    irA(4);
    try {
      if (m === "equipo" || m === "revision") await R.post(Object.assign(datos, comun, { a: m }));
      else if (m === "hora") {
        const g = { ref: nuevaRef(), email: datos.email.trim(), inicio: st.hora.toISOString(), tipo: st.tipo, enviado: Date.now() };
        guardar(g);
        const r = await R.post(Object.assign(datos, comun, { a: "solicitar", inicio: g.inicio, ref: g.ref }));
        return pedirCodigo(r, g);
      }
      else await R.post(Object.assign(datos, comun, { a: m, fecha: st.dia, franja: st.franja }));
      pantallaFinal(m === "equipo" ? "doneTitleTeam" : m === "revision" ? "doneTitleRev" : m === "consulta" ? "doneTitleAsk" : m === "espera" ? "doneTitleWait" : "doneTitle",
        m === "equipo" ? "doneBodyTeam" : m === "revision" ? "doneBodyRev" : m === "consulta" ? "doneBodyAsk" : m === "espera" ? "doneBodyWait" : "doneBody", false);
    } catch (e) {
      // Un fallo de red (o recargar a medio envío) no dice si llegó: se conserva para comprobarlo al volver a entrar.
      if (!(e instanceof TypeError)) olvidar();
      irA(3, true);
      const m = String(e.message);
      if (m === "ocupado" || m === "fecha") {
        error(t(m === "fecha" ? "errFecha" : "errOcupado"));
        st.hora = null;
        await cargar();
        setTimeout(() => irA(2), 1400);
      } else {
        error(m === "faltan" ? t("errFaltan") : m === "email" ? t("errEmail") : m === "limite" ? t(esRevision() ? "errLimiteRev" : "errLimite") : m === "saturado" ? t("errSaturado") : t("errGen"));
      }
    } finally {
      btn.disabled = false;
    }
  });

  /* ---------- confirmar el correo ---------- */
  const v = { ref: null, caduca: 0, email: "", cuando: "", timer: null, demo: "", retomada: false };

  // La reserva a medias se guarda en el navegador: si recarga o cierra la página, vuelve a la pantalla del código.
  const GUARDADA = "grx-reserva" + (R.demo ? "-demo" : "");
  const guardar = (g) => { try { localStorage.setItem(GUARDADA, JSON.stringify(g)); } catch (e) {} };
  const olvidar = () => { try { localStorage.removeItem(GUARDADA); } catch (e) {} };
  const guardada = () => { try { return JSON.parse(localStorage.getItem(GUARDADA)); } catch (e) { return null; } };
  const nuevaRef = () => [...crypto.getRandomValues(new Uint8Array(8))].map((x) => x.toString(16).padStart(2, "0")).join("");
  const cuandoTxt = (d) => `${fDiaLargo(d, zonaLocal)} · ${fHora(d, zonaLocal)}`;

  /** r: respuesta del servidor. g: lo guardado en el navegador (ref, email, inicio, tipo…). */
  function pedirCodigo(r, g, retomada) {
    // «quedan» evita depender de que el reloj del alumno esté en hora.
    const caduca = r.quedan != null ? Date.now() + r.quedan : Date.parse(r.caduca);
    g = Object.assign({}, g, { ref: r.ref || g.ref, caduca, demo: r.demoCodigo || g.demo || "" });
    guardar(g);
    Object.assign(v, { ref: g.ref, caduca, email: g.email, cuando: cuandoTxt(new Date(g.inicio)), demo: g.demo, retomada: !!retomada });
    $("#code").value = "";
    codigoMsg("");
    textosCodigo();
    irA(5, true);
    clearInterval(v.timer);
    v.timer = setInterval(reloj, 1000);
    reloj();
    if (window.innerWidth >= 860) $("#code").focus();
  }

  function textosCodigo() {
    if (!v.ref) return;
    const b = $("#vBody");
    const [antes, despues] = t("vBody").split("{email}");
    b.textContent = antes;
    const e = document.createElement("b");
    e.textContent = v.email;
    b.append(e, despues);
    $("#vHold").textContent = t("vHold").replace("{when}", lang === "es" ? v.cuando.charAt(0).toLowerCase() + v.cuando.slice(1) : v.cuando);
    $("#vDemo").hidden = !v.demo;
    $("#vDemo").textContent = t("vDemo").replace("{c}", v.demo);
    reloj();
  }

  function reloj() {
    if (!v.ref) return;
    const quedan = Math.max(0, v.caduca - Date.now());
    const mm = Math.floor(quedan / 60000), ss = Math.floor((quedan % 60000) / 1000);
    $("#vTimer").textContent = `${mm}:${String(ss).padStart(2, "0")}`;
    $("#vHoldBox").classList.toggle("is-low", quedan < 2 * 60000);
    if (!quedan) caducada();
  }

  function codigoMsg(msg, bien) {
    const e = $("#codeError");
    e.textContent = msg;
    e.hidden = !msg;
    e.classList.toggle("is-ok", !!bien);
  }

  async function caducada() {
    const ref = v.ref;
    clearInterval(v.timer);
    v.ref = null;
    olvidar();
    $("#vHold").textContent = t("vHoldEnd");
    $("#vTimer").textContent = "";
    codigoMsg(t("errCaducada"));
    st.hora = null;
    // Última comprobación: quizá la confirmó desde el correo en otro dispositivo. Además, el servidor libera ya el hueco.
    try {
      const r = await R.post({ a: "estado", ref });
      if (r.estado === "pendiente" || r.estado === "confirmada") return confirmada();
    } catch (e) {}
    await cargar();
    setTimeout(() => { if (st.paso === 5 && !v.ref) irA(2); }, 5000);
  }

  function confirmada() {
    clearInterval(v.timer);
    v.ref = null;
    olvidar();
    $("#doneWhen").textContent = v.cuando;
    pantallaFinal("doneTitle", "doneBody", false);
    irA(4, true);
  }

  function errorCodigo(e) {
    const m = String(e.message);
    if (m === "caducada") return caducada();
    codigoMsg(m === "codigo" ? t("errCodigo") : m === "intentos" ? t("errIntentos") : m === "reenvios" ? t("errReenvios")
      : m === "saturado" ? t("errSaturado") : t("errGen"));
  }

  $("#code").addEventListener("input", () => {
    const limpio = $("#code").value.replace(/\D/g, "").slice(0, 6);
    if ($("#code").value !== limpio) $("#code").value = limpio;
    if (limpio.length === 6) $("#codeForm").requestSubmit();
  });

  $("#codeForm").addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const codigo = $("#code").value.trim();
    const btn = $("#codeBtn");
    if (btn.disabled || !v.ref) return;
    if (!/^\d{6}$/.test(codigo)) return codigoMsg(t("errCodigo"));
    btn.disabled = true;
    btn.textContent = t("vChecking");
    codigoMsg("");
    try {
      await R.post({ a: "confirmar", ref: v.ref, codigo });
      confirmada();
    } catch (e) {
      errorCodigo(e);
      $("#code").select();
    } finally {
      btn.disabled = false;
      btn.textContent = t("vBtn");
    }
  });

  $("#vResend").addEventListener("click", async (ev) => {
    const b = ev.currentTarget;
    if (!v.ref || b.disabled) return;
    b.disabled = true;
    try {
      const r = await R.post({ a: "reenviar", ref: v.ref });
      if (r.ya) return confirmada();
      codigoMsg(t("vResent"), true);
    } catch (e) {
      errorCodigo(e);
    } finally {
      setTimeout(() => { b.disabled = false; }, 4000);
    }
  });

  /** Suelta la reserva sin confirmar. */
  async function soltar() {
    const ref = v.ref;
    clearInterval(v.timer);
    v.ref = null;
    olvidar();
    if (ref) await R.post({ a: "anular", ref }).catch(() => {});
  }

  $("#vOther").addEventListener("click", async () => {
    st.hora = null;
    st.cargado = false;
    const listo = soltar();
    irA(2);
    pintarHoras();
    await listo;
    cargar();
  });

  $("#vChange").addEventListener("click", async () => {
    const listo = soltar();
    if (v.retomada) {
      // Tras recargar, el calendario se cargó con su propio hueco ocupado: hay que volver a leerlo.
      const hora = st.hora;
      $("#vChange").disabled = true;
      await listo;
      await cargar();
      $("#vChange").disabled = false;
      const f = R.partes(hora, zonaLocal).fecha;
      if (!(st.porDia[f] || []).some((d) => d.getTime() === hora.getTime())) { st.hora = null; return irA(2); }
      st.dia = f;
      st.mes = f.slice(0, 7);
      st.hora = hora;
      pintarCalendario();
    }
    irA(3);
    const c = $("#pane3 [name=email]");
    c.focus();
    c.select();
  });

  // Si confirma con el enlace del correo en otra pestaña, esta se entera al volver.
  document.addEventListener("visibilitychange", async () => {
    if (document.hidden || st.paso !== 5 || !v.ref) return;
    try {
      const r = await R.post({ a: "estado", ref: v.ref });
      if (r.estado === "pendiente" || r.estado === "confirmada") confirmada();
    } catch (e) {
      if (String(e.message) === "caducada") caducada();
    }
  });

  /** Si dejó una reserva a medias en este navegador, la retoma. Devuelve false si no hay ninguna viva. */
  function retomar() {
    const g = guardada();
    if (!g || !g.ref || !g.inicio || (g.caduca ? g.caduca <= Date.now() : Date.now() - g.enviado > 120000)) { olvidar(); return false; }
    st.tipo = g.tipo;
    st.hora = new Date(g.inicio);
    if (g.caduca) pedirCodigo({ caduca: new Date(g.caduca).toISOString() }, g, true);
    else {
      $("#doneWhen").textContent = cuandoTxt(st.hora);
      pantallaFinal("savingTitle", "savingBody", true);
      irA(4, true);
    }
    pintarTipos();
    comprobarGuardada(g);
    return true;
  }

  async function comprobarGuardada(g) {
    // Si recargó a medio envío, el servidor puede tardar unos segundos en tenerla.
    for (let i = 0; i < 6; i++) {
      try {
        const r = await R.post({ a: "estado", ref: g.ref });
        if (g.caduca && v.ref !== g.ref) return; // mientras tanto ya la confirmó o la soltó
        if (r.estado === "sinconfirmar") { if (!g.caduca) pedirCodigo(r, g, true); return; }
        v.cuando = cuandoTxt(new Date(g.inicio));
        return confirmada();
      } catch (e) {
        if (g.caduca) { if (String(e.message) === "caducada" && v.ref === g.ref) caducada(); return; }
      }
      await new Promise((ok) => setTimeout(ok, 3000));
    }
    olvidar();
    st.hora = null;
    irA(2, true);
    pintarHoras();
  }

  /** Llega desde el botón del correo: grx.coach/reservar/?c=… */
  async function confirmarEnlace(clave) {
    history.replaceState(null, "", location.pathname + (urlLang ? "?lang=" + urlLang : ""));
    $("#doneWhen").textContent = "";
    pantallaFinal("linkTitle", "linkBody", true);
    irA(4, true);
    try {
      const r = await R.post({ a: "confirmar", clave });
      olvidar();
      const d = new Date(r.inicio);
      $("#doneWhen").textContent = `${fDiaLargo(d, zonaLocal)} · ${fHora(d, zonaLocal)}`;
      pantallaFinal("doneTitle", "doneBody", false);
    } catch (e) {
      pantallaFinal("linkExpTitle", String(e.message) === "caducada" ? "linkExpBody" : "linkErrBody", false, true);
    }
  }

  function pantallaFinal(titulo, cuerpo, guardando, fallo) {
    $("#pane4").classList.toggle("is-saving", guardando);
    $("#pane4").classList.toggle("is-error", !!fallo);
    $(".rs-done-retry").hidden = !fallo;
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
  const clave = new URLSearchParams(location.search).get("c");
  if (clave && /^[a-f0-9]{32}$/.test(clave)) confirmarEnlace(clave);
  else if (!retomar()) irA(st.tipo ? 2 : 1, true);
  cargar();
})();
