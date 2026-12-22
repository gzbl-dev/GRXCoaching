/* GRX · panel privado de la agenda */
(function () {
  "use strict";
  const R = window.GRXReservas;
  const P = window.GRXPagos;
  const Z = R.ZONA;
  const $ = (s, el) => (el || document).querySelector(s);
  const $$ = (s, el) => (el || document).querySelectorAll(s);
  const TOKEN_KEY = "grx-agenda-token";
  const HORA_PX = 56; // alto de una hora en la rejilla
  const DIAS = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"];
  const DIAS_C = ["L", "M", "X", "J", "V", "S", "D"];
  const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
  const TIPOS = {
    individual: "Sesión individual (15 €)", pack3: "Pack 3 sesiones (40 €)", pack5: "Pack 5 sesiones (60 €)",
    pack: "Siguiente sesión de su pack", equipo: "Sesión de equipo (desde 25 €)"
  };
  const SUFIJO = { individual: "", pack3: " (sesión 1/3)", pack5: " (sesión 1/5)", pack: " (sesión ?/?)", equipo: "" };

  const guardado = {
    get: (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} },
    del: (k) => { try { localStorage.removeItem(k); } catch (e) {} }
  };
  const st = {
    token: guardado.get(TOKEN_KEY) || "",
    lunes: lunesDe(R.partes(new Date(), Z).fecha),
    datos: null,
    diaMovil: null,
    cargando: false,
    historial: null,   // todas las sesiones (año atrás → 4 meses vista), para numerar packs con el Excel
    histError: false,
    cuadre: null
  };

  /* ---------- utilidades ---------- */
  function lunesDe(fecha) { return R.sumarDias(fecha, 1 - R.dowDeFecha(fecha)); }
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const hm = (d) => R.partes(d, Z).hora;
  const minToHm = (m) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
  const hmToMin = (s) => { const [h, m] = s.split(":").map(Number); return h * 60 + m; };
  const fFecha = (f) => { const [, m, d] = f.split("-").map(Number); return `${d} ${MESES[m - 1]}`; };
  const fLarga = (d) => {
    const p = R.partes(d, Z);
    return `${DIAS[p.dow - 1].toLowerCase()} ${fFecha(p.fecha)} · ${p.hora}`;
  };
  const movil = () => window.matchMedia("(max-width: 760px)").matches;

  let toastT;
  function toast(msg, malo, ms) {
    const t = $("#toast");
    t.textContent = msg;
    t.classList.toggle("bad", !!malo);
    t.hidden = false;
    clearTimeout(toastT);
    toastT = setTimeout(() => { t.hidden = true; }, ms || 3200);
  }

  async function api(datos) {
    try {
      return await R.post(Object.assign({ token: st.token }, datos));
    } catch (e) {
      if (String(e.message) === "token") { salir(); throw e; }
      throw e;
    }
  }

  /* ---------- acceso ---------- */
  function pedirLogin() { $("#login").hidden = false; $("#loginPass").focus(); }
  function salir() {
    guardado.del(TOKEN_KEY);
    st.token = "";
    pedirLogin();
  }
  $("#loginForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    st.token = $("#loginPass").value.trim();
    $("#loginErr").hidden = true;
    try {
      await R.post({ a: "login", token: st.token });
      guardado.set(TOKEN_KEY, st.token);
      $("#login").hidden = true;
      $("#loginPass").value = "";
      cargar();
    } catch (err) {
      $("#loginErr").hidden = false;
      $("#loginErr").textContent = String(err.message) === "token" ? "Contraseña incorrecta." : "No conecto con Google. Revisa la URL en reservar/config.js.";
    }
  });
  $("#bSalir").addEventListener("click", () => { if (confirm("¿Cerrar la sesión en este dispositivo?")) salir(); });

  /* ---------- carga ---------- */
  // Semanas ya pedidas, solo en memoria: al cambiar de semana se pinta al momento lo guardado
  // y se actualiza por detrás. Tras cargar una semana se piden también la anterior y la siguiente.
  const semanas = new Map(); // lunes → { datos, t }
  let generacion = 0, ultima = 0;

  async function pedirSemana(lunes) {
    const gen = generacion;
    const desde = R.enZona(lunes, "00:00", Z), hasta = R.enZona(R.sumarDias(lunes, 7), "00:00", Z);
    const datos = await api({ a: "semana", desde: desde.toISOString(), hasta: hasta.toISOString() });
    if (gen === generacion) semanas.set(lunes, { datos, t: Date.now() });
    return datos;
  }

  function precargar() {
    [-7, 7].forEach((d) => {
      const l = R.sumarDias(st.lunes, d), g = semanas.get(l);
      if (!g || Date.now() - g.t > 60000) pedirSemana(l).catch(() => {});
    });
  }

  /** fresco: tras un cambio tuyo, olvida lo guardado (las pendientes y consultas son de todas las semanas). */
  async function cargar(fresco) {
    if (!st.token) return pedirLogin();
    if (fresco === true) { semanas.clear(); generacion++; }
    const lunes = st.lunes, n = ++ultima;
    const g = semanas.get(lunes);
    if (g) { st.datos = g.datos; pintar(); }
    st.cargando = true;
    $("#cal").classList.toggle("is-loading", !g);
    if (fresco === true || (!st.historial && !st.histError)) cargarHistorial();
    try {
      const datos = await pedirSemana(lunes);
      if (n === ultima) { st.datos = datos; pintar(); precargar(); }
    } catch (e) {
      if (n === ultima && String(e.message) !== "token") toast("No he podido cargar la agenda: " + e.message, true);
    } finally {
      if (n === ultima) { st.cargando = false; $("#cal").classList.remove("is-loading"); }
    }
  }

  async function cargarHistorial() {
    try {
      st.historial = (await api({ a: "historial" })).sesiones || [];
      st.histError = false;
    } catch (e) {
      st.histError = String(e.message) !== "token";
    }
    if (st.datos) pintar();
  }

  /** Sesiones de todas las semanas que se conocen (lo de la semana abierta manda, es lo más fresco). */
  function todasLasSesiones() {
    const m = new Map();
    const vale = (e) => e && !e.diaEntero && (e.coaching !== false) && (e.estado === "confirmada" || e.estado === "pendiente");
    (st.historial || []).forEach((e) => { if (vale(e)) m.set(e.id, e); });
    (st.datos ? st.datos.eventos.concat(st.datos.pendientes || []) : []).forEach((e) => { if (vale(e)) m.set(e.id, e); });
    return [...m.values()];
  }
  const infoPago = (e) => (st.cuadre && e ? st.cuadre.porSesion.get(e.id) || null : null);

  /* ---------- pintado ---------- */
  function pintar() {
    const d = st.datos;
    if (!d) return;
    st.cuadre = P.cuadrar(todasLasSesiones());
    const fin = R.sumarDias(st.lunes, 6);
    const [y] = fin.split("-");
    $("#range").textContent = `${fFecha(st.lunes)} – ${fFecha(fin)} ${y}`;
    pintarPendientes();
    pintarConsultas();
    pintarStats();
    pintarPagos();
    pintarRejilla();
  }

  /* ---------- pagos ---------- */
  /** Solo las sesiones confirmadas llevan pago. k: si | no | bizum | nada */
  function estadoPago(e) {
    if (!e || !e.coaching || e.diaEntero || e.estado !== "confirmada") return null;
    const r = P.datos ? infoPago(e) : null;
    if (e.pagado === "no") return { k: "no", txt: "Sin pagar", r };
    if (e.pagado) return { k: "si", txt: e.pagado === "si" ? "Pagada" : "Pagada · " + e.pagado, r };
    if (r && r.estado === "cuadra") return { k: "bizum", txt: "Bizum en el Excel (sin marcar)", r };
    return { k: "nada", txt: "Sin marcar", r };
  }
  const yaEmpezo = (e) => Date.parse(e.inicio) < Date.now();

  function pintarPagos() {
    const box = $("#pagos");
    const d = P.datos;
    const sesiones = st.datos.eventos.filter((e) => estadoPago(e)).sort((a, b) => a.inicio.localeCompare(b.inicio));
    // Por cobrar: marcadas «sin pagar», o ya hechas sin marca y sin Bizum que cuadre.
    const debe = sesiones.filter((e) => { const p = estadoPago(e); return p.k === "no" || (p.k === "nada" && yaEmpezo(e)); });
    const marcar = sesiones.filter((e) => estadoPago(e).k === "bizum");
    $("#payCount").textContent = debe.length;
    $("#payCount").classList.toggle("hot", debe.length > 0);
    const excel = d
      ? `<p class="ag-pay-src"><b>${esc(d.archivo)}</b> · ${d.cobros.length} cobros · leído ${esc(haceCuanto(new Date(d.leido).toISOString()))}</p>
         <div class="ag-pay-btns"><button type="button" class="btn btn-ghost ag-sm" id="pRe">Actualizar</button><button type="button" class="ag-link" id="pOtro">Otro archivo</button></div>`
      : `<p class="ag-muted ag-small">Conecta tu Excel de finanzas (hoja «Coaching Ingresos») y cruzo los Bizum con las sesiones por el nick entre paréntesis y el importe. Se lee solo en este navegador, no se sube a ningún sitio.</p>
         <div class="ag-pay-btns"><button type="button" class="btn btn-primary ag-sm" id="pElegir">Conectar Excel</button></div>`;
    const item = (e, cls, txt) => `<button type="button" class="ag-payrow ${cls}" data-id="${esc(e.id)}"><span>${esc(fDiaTxt(fechaDe(e)).slice(0, 3))} ${esc(hm(new Date(e.inicio)))}</span><b>${esc(e.nombre || P.nick(e))}</b><em>${esc(txt)}</em></button>`;
    const lista = debe.map((e) => item(e, "no", estadoPago(e).k === "no" ? "sin pagar" : "sin Bizum"))
      .concat(marcar.map((e) => item(e, "biz", estadoPago(e).r.nota)));
    const hace = (f) => (Date.now() - Date.parse(f)) / 86400000;
    const quedan = st.historial && d ? st.cuadre.bolsas.filter((b) => b.quedan > 0 && hace(b.pago.fecha) <= (b.de > 1 ? 150 : 45))
      .sort((a, b) => b.pago.fecha.localeCompare(a.pago.fecha)) : [];
    const aviso = d && !st.historial
      ? `<p class="ag-warn ag-small">${st.histError ? "El script de Google aún no da el historial: actualízalo (LEEME.md) para numerar los packs." : "Cargando el historial de sesiones…"}</p>` : "";
    const restos = quedan.length ? `<p class="ag-pay-sum">Pagado y sin reservar <span class="ag-muted">· pulsa para asignar</span></p><div class="ag-paylist">${quedan.map((b) => `
      <button type="button" class="ag-payrow left" data-nick="${esc(b.nick)}"><span>${esc(P.fCorta(b.pago.fecha))}</span><b title="${esc(b.cliente)}">${esc(b.nick)}</b>
      <em>${b.de > 1 ? `Pack ${b.de} · lleva ${b.usadas} · le quedan ${b.quedan}` : `Sesión suelta (${esc(P.euros(b.pago.importe))}) sin sesión`}</em></button>`).join("")}</div>` : "";
    // Nicks de sesiones recientes que no casan con ningún cobro: suele ser el mismo alumno escrito distinto.
    const huerfanas = st.historial && d ? st.cuadre.sinCobro.filter((g) => hace(g.ultima) <= 90 && hace(g.ultima) >= 0) : [];
    const sinCobro = huerfanas.length ? `<details class="ag-orphans"><summary>Sesiones sin ningún cobro con ese nick (${huerfanas.length})</summary>
      <p class="ag-muted ag-small">Últimos 90 días. Si es alguien que sí te pagó, pon su nick igual en el paréntesis del Excel o márcala pagada a mano.</p>
      <div class="ag-paylist">${huerfanas.map((g) => `<button type="button" class="ag-payrow no" data-sem="${esc(g.ultima)}"><span>${esc(P.fCorta(g.ultima.slice(0, 10)))}</span><b>${esc(g.nick)}</b><em>${g.n} sesi${g.n > 1 ? "ones" : "ón"} · ir a la última</em></button>`).join("")}</div></details>` : "";
    box.innerHTML = excel + aviso + restos + sinCobro + (sesiones.length
      ? `<p class="ag-pay-sum">Esta semana: <b>${sesiones.filter((e) => estadoPago(e).k === "si").length}</b> pagadas de ${sesiones.length}</p>` +
        (lista.length ? `<div class="ag-paylist">${lista.join("")}</div>` : `<p class="ag-empty">Todo cobrado.</p>`)
      : "");
    $$(".ag-payrow[data-id]", box).forEach((b) => b.addEventListener("click", () => abrirEvento(st.datos.eventos.find((x) => x.id === b.dataset.id))));
    $$(".ag-payrow[data-nick]", box).forEach((b) => b.addEventListener("click", () => abrirAsignar(st.diaMovil, null, { nombre: b.dataset.nick })));
    $$(".ag-payrow[data-sem]", box).forEach((b) => b.addEventListener("click", () => {
      const f = R.partes(new Date(b.dataset.sem), Z).fecha;
      st.lunes = lunesDe(f);
      st.diaMovil = f;
      cargar();
    }));
    const leer = async (fn, btn) => {
      if (btn) { btn.disabled = true; btn.textContent = "Leyendo…"; }
      try {
        const r = await fn();
        if (r) toast(`Excel leído: ${r.cobros.length} cobros.`);
      } catch (err) {
        if (err.message !== "cancelado") toast("No he podido leer el Excel: " + err.message, true, 7000);
      }
      pintar();
    };
    if ($("#pElegir")) $("#pElegir").addEventListener("click", (ev) => leer(P.elegir, ev.currentTarget));
    if ($("#pOtro")) $("#pOtro").addEventListener("click", () => leer(P.elegir));
    if ($("#pRe")) $("#pRe").addEventListener("click", (ev) => leer(() => (P.recuerda ? P.releer(true) : P.elegir()), ev.currentTarget));
  }

  /* ---------- pack y pago (ficha de sesión, solicitud y asignar) ---------- */
  function estadoPagoHtml(e) {
    const p = estadoPago(e);
    if (!p) return "";
    return `<div class="ag-pay ${p.k}"><p class="ag-pay-st"><i class="lg-pay ${p.k === "si" ? "ok" : p.k === "bizum" ? "biz" : p.k === "no" ? "no" : ""}">€</i><b>${esc(p.txt)}</b></p></div>`;
  }

  /**
   * Opciones del desplegable «Pago»: sin marcar, sin pagar, pagada fuera del Excel y los cobros del Excel
   * (primero los de su nick, luego los que aún tienen sesiones libres). El valor de un cobro es su marca
   * («Bizum 60 € · 13/12 · Real Juanma»), que es lo que se guarda en la sesión y la liga a ese cobro.
   */
  function opcionesPago(e, nombre, elegido) {
    const P_ = st.cuadre ? st.cuadre.bolsas : [];
    const hace = (f) => (Date.now() - Date.parse(f)) / 86400000;
    const ks = [nombre, e && e.discord, e && P.nick(e)].map((x) => String(x || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "")).filter((k) => k.length >= 3);
    const suyo = (b) => { const n = b.nick.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]/g, ""); return ks.some((k) => k === n || (Math.min(k.length, n.length) >= 4 && (k.includes(n) || n.includes(k)))); };
    const esta = (b) => e && b.ids.includes(e.id);
    const vale = P_.filter((b) => esta(b) || b.marca === elegido || suyo(b) || (b.quedan > 0 && hace(b.pago.fecha) <= (b.de > 1 ? 150 : 45)));
    vale.sort((a, b) => (esta(b) - esta(a)) || (suyo(b) - suyo(a)) || b.pago.fecha.localeCompare(a.pago.fecha));
    const lab = (b) => `${b.nick} · ${b.pago.metodo || "Pago"} ${P.euros(b.pago.importe)} · ${P.fCorta(b.pago.fecha)} · ` +
      (b.de > 1 ? `pack ${b.de}: lleva ${b.usadas}, quedan ${b.quedan}` : b.quedan > 0 ? "suelta, sin usar" : "suelta, usada");
    const fijos = [["", "Sin marcar"], ["no", "Sin pagar"], ["si", "Pagada (fuera del Excel)"]];
    const conocida = !elegido || fijos.some(([v]) => v === elegido) || vale.some((b) => b.marca === elegido);
    return fijos.map(([v, t]) => `<option value="${v}"${v === elegido ? " selected" : ""}>${t}</option>`).join("") +
      (conocida ? "" : `<option value="${esc(elegido)}" selected>Pagada · ${esc(elegido)}</option>`) +
      (vale.length ? `<optgroup label="Cobros del Excel">${vale.map((b) => `<option value="${esc(b.marca)}"${b.marca === elegido ? " selected" : ""}>${esc(lab(b))}</option>`).join("")}</optgroup>` : "");
  }
  const bolsaDe = (marca) => (st.cuadre ? st.cuadre.bolsas.find((b) => b.marca === marca) : null) || null;

  /** Valores de partida: lo que diga el título; si no, lo que salga del Excel. */
  function packInicial(e) {
    const s = P.sesionDe(e);
    const r = P.datos ? infoPago(e) : null;
    const cuadra = r && r.estado === "cuadra";
    let pago = e.pagado || "";
    if (pago && pago !== "no" && pago !== "si" && cuadra && r.marca && P.marcaCobro(pago)) pago = r.marca; // marca antigua → la de hoy
    const propuesto = !e.pagado && cuadra && r.marca ? r.marca : "";
    const de = s.de || (cuadra ? r.de : 1) || 1;
    const n = s.n || (cuadra ? r.k : 1) || 1;
    return { pago: pago || propuesto, propuesto: !!propuesto, n, de, r };
  }

  /**
   * Bloque «Pack y pago». modo: "sesion" (con botón Guardar), "solicitud" o "asignar" (se guarda al aprobar/apuntar).
   * Devuelve el HTML; enlazarPack() lo conecta.
   */
  function bloquePack(e, modo, nombre) {
    const i = e ? packInicial(e) : { pago: "", n: 1, de: 1, propuesto: false, r: null };
    const r = i.r;
    const pista = !P.datos ? `<p class="ag-muted ag-small">Conecta el Excel en «Pagos» (barra lateral) para elegir su cobro aquí.</p>`
      : r && r.texto ? `<p class="ag-pay-hint ${r.estado}">Excel: ${esc(r.texto)}${r.cliente ? ` <span class="ag-muted">«${esc(r.cliente)}»</span>` : ""}</p>` : "";
    const des = [...new Set([1, 3, 5, i.de])].sort((a, b) => a - b);
    return `<div class="ag-pack" data-modo="${modo}">
      <p class="ag-pack-h">Pack y pago</p>
      ${pista}
      <label class="ag-f"><span>Pago${i.propuesto ? ` <em>(propuesto por el nick: guarda para marcarla)</em>` : ""}</span>
        <select id="pkPago">${opcionesPago(e, nombre || (e && e.nombre), i.pago)}</select></label>
      <div class="ag-row3 ag-pack-row">
        <label class="ag-f"><span>Sesión nº</span><select id="pkN"></select></label>
        <label class="ag-f"><span>De</span><select id="pkDe">${des.map((d) => `<option value="${d}"${d === i.de ? " selected" : ""}>${d === 1 ? "Suelta" : "Pack " + d}</option>`).join("")}</select></label>
        <div class="ag-pack-q"><span>Le quedan</span><b id="pkQ">—</b></div>
      </div>
      <p class="ag-pack-fin" id="pkFin" hidden>Última sesión de su pack: buen momento para ofrecerle otro.</p>
      ${modo === "sesion" ? `<p class="ag-small ag-muted" id="pkTit"></p>
      <div class="ag-pay-btns"><button type="button" class="btn btn-primary ag-sm" id="pkSave" disabled>Guardar pack y pago</button></div>` : ""}
    </div>`;
  }

  /**
   * Conecta el bloque. titulo(): título base; alCambiar(t): qué hacer con el título nuevo (solicitud/asignar).
   * Devuelve { valores() → { pago, n, de, titulo } }.
   */
  function enlazarPack(e, opts) {
    const box = $(".ag-pack", $("#modalBody"));
    if (!box) return null;
    const sPago = $("#pkPago", box), sN = $("#pkN", box), sDe = $("#pkDe", box);
    const ini = e ? packInicial(e) : { pago: "", n: 1, de: 1 };
    const llenarN = (n) => {
      const de = Number(sDe.value);
      const max = Math.max(de, n || 1);
      sN.innerHTML = [...Array(max)].map((_, k) => `<option value="${k + 1}"${k + 1 === n ? " selected" : ""}>${k + 1}</option>`).join("");
      sN.disabled = de === 1;
    };
    const titulo = () => {
      const de = Number(sDe.value), n = Number(sN.value);
      return P.tituloCon(opts.titulo(), n, de);
    };
    const pintar_ = () => {
      const de = Number(sDe.value), n = Number(sN.value);
      $("#pkQ", box).textContent = de > 1 ? (de - n > 0 ? `${de - n} de ${de}` : "ninguna") : "—";
      $("#pkFin", box).hidden = !(de > 1 && n >= de);
      const t = titulo();
      if (opts.alCambiar) opts.alCambiar(t);
      if ($("#pkTit", box)) {
        const cambia = e && (t !== e.titulo.replace(/^✓ /, "") || sPago.value !== (e.pagado || ""));
        $("#pkTit", box).textContent = "Título: " + t;
        $("#pkSave", box).disabled = !cambia;
      }
    };
    llenarN(ini.n);
    sDe.addEventListener("change", () => { llenarN(Math.min(Number(sN.value) || 1, Number(sDe.value)) || 1); pintar_(); });
    sN.addEventListener("change", pintar_);
    sPago.addEventListener("change", () => {
      const b = bolsaDe(sPago.value);
      const hint = $(".ag-pay-hint", box);
      if (hint) {
        hint.className = "ag-pay-hint " + (b ? "cuadra" : sPago.value === "no" ? "revisar" : "");
        hint.textContent = b ? `Ligada al cobro de ${b.nick} (${b.pago.metodo || "Pago"} ${P.euros(b.pago.importe)} · ${P.fCorta(b.pago.fecha)}).`
          : sPago.value === "no" ? "Sin pagar: no gasta ningún cobro del Excel." : sPago.value === "si" ? "Pagada por otra vía: no gasta ningún cobro del Excel." : hint.textContent;
      }
      if (b) {
        // Al elegir un cobro: su tamaño de pack y, si esta sesión aún no está en él, la siguiente que toca.
        const r = e ? infoPago(e) : null;
        const n = r && r.estado === "cuadra" && r.marca === b.marca ? r.k : Math.min(b.usadas + 1, b.de);
        if (![...sDe.options].some((o) => o.value === String(b.de))) sDe.insertAdjacentHTML("beforeend", `<option value="${b.de}">Pack ${b.de}</option>`);
        sDe.value = String(b.de);
        llenarN(b.de > 1 ? n : 1);
      }
      pintar_();
    });
    pintar_();
    if ($("#pkSave", box)) $("#pkSave", box).addEventListener("click", () => {
      const cambios = {};
      const t = titulo();
      if (t !== e.titulo.replace(/^✓ /, "")) cambios.titulo = t;
      if (sPago.value !== (e.pagado || "")) cambios.pagado = sPago.value;
      if (Object.keys(cambios).length) guardarPack(e, cambios);
    });
    return { valores: () => ({ pago: sPago.value, n: Number(sN.value), de: Number(sDe.value), titulo: titulo() }) };
  }

  /** Guarda título y marca de pago. Como guardarCambios: se ve al momento y, si Google falla, se deshace. */
  async function guardarPack(e, cambios) {
    const copias = () => [...new Set([e].concat(...[st.historial, st.datos.eventos, st.datos.pendientes].map((l) => (l || []).filter((h) => h.id === e.id))))];
    const antes = { titulo: e.titulo, pagado: e.pagado || "" };
    const poner = (o) => copias().forEach((x) => Object.keys(o).forEach((k) => { if (o[k]) x[k] = o[k]; else delete x[k]; }));
    poner(cambios);
    pintar();
    abrirEvento(e);
    try {
      if (cambios.titulo !== undefined) await api({ a: "editar", id: e.id, titulo: cambios.titulo });
      if (cambios.pagado !== undefined) await api({ a: "pagado", id: e.id, pagado: cambios.pagado });
      toast(cambios.pagado === "no" ? "Guardado: sin pagar." : cambios.pagado ? "Guardado y marcada como pagada." : "Guardado.");
    } catch (err) {
      poner(antes);
      pintar();
      if (!$("#modal").hidden) abrirEvento(e);
      toast("No se ha guardado: " + err.message, true);
    }
  }

  /** Corrige título/nombre/Discord/correo. Como guardarPack: se ve al momento y, si Google falla, se deshace. */
  async function guardarCambios(e, cambios, ok) {
    // La misma sesión puede estar en la semana, en «Solicitudes» y en el historial: se cambian todas.
    const copias = () => [...new Set([e].concat(...[st.historial, st.datos.eventos, st.datos.pendientes].map((l) => (l || []).filter((h) => h.id === e.id))))];
    const antes = {};
    Object.keys(cambios).forEach((k) => { antes[k] = e[k]; });
    const poner = (o) => copias().forEach((x) => Object.keys(o).forEach((k) => { if (o[k]) x[k] = o[k]; else delete x[k]; }));
    poner(cambios);
    pintar();
    abrirEvento(e);
    try {
      await api(Object.assign({ a: "editar", id: e.id }, cambios));
      toast(ok);
    } catch (err) {
      poner(antes);
      pintar();
      if (!$("#modal").hidden) abrirEvento(e);
      toast(err.message === "correo" ? "Ese correo no es válido." : "No se ha guardado: " + err.message, true);
    }
  }

  /** Nombre que sale en el título («Coaching · Nombre (sesión 2/5)», «⏳ Solicitud · Nombre (…)»). */
  const nombreEnTitulo = (t) => String(t || "").replace(/^✓\s*/, "").replace(/^[^·]*·\s*/, "").replace(/\s*\(.*$/, "").trim();

  function abrirEditar(e) {
    const conf = e.estado === "confirmada";
    const viejo = e.nombre || nombreEnTitulo(e.titulo);
    modal("Editar datos · " + (viejo || "sesión"), `
      <form id="fEd" class="ag-form">
        <label class="ag-f"><span>Nombre del alumno</span><input name="nombre" required maxlength="40" value="${esc(viejo)}"></label>
        ${conf ? `<label class="ag-f"><span>Título en el calendario</span><input name="titulo" required maxlength="120" value="${esc(e.titulo.replace(/^✓ /, ""))}"></label>` : ""}
        <div class="ag-row2">
          <label class="ag-f"><span>Discord</span><input name="discord" maxlength="40" value="${esc(e.discord || "")}"></label>
          <label class="ag-f"><span>Correo</span><input name="email" type="email" maxlength="120" value="${esc(e.email || "")}"></label>
        </div>
        <p class="ag-muted ag-small">${conf ? "El título cambia solo al cambiar el nombre; puedes retocarlo." : "Al aprobarla, el título se hace con este nombre."} No se le avisa de nada.</p>
        <div class="ag-mact">
          <button type="button" class="btn btn-ghost" id="eVolver">Volver</button>
          <button type="submit" class="btn btn-primary">Guardar</button>
        </div>
      </form>`);
    const f = $("#fEd");
    // Mientras no toques el título a mano, sigue al nombre.
    let tituloAMano = false;
    if (f.titulo) {
      f.titulo.addEventListener("input", () => { tituloAMano = true; });
      f.nombre.addEventListener("input", () => {
        if (tituloAMano || !viejo) return;
        f.titulo.value = e.titulo.replace(/^✓ /, "").replace(viejo, f.nombre.value.trim() || viejo);
      });
    }
    $("#eVolver").addEventListener("click", () => abrirEvento(e));
    f.addEventListener("submit", (ev) => {
      ev.preventDefault();
      const nombre = f.nombre.value.trim();
      if (!nombre) return;
      const cambios = {};
      if (nombre !== (e.nombre || viejo)) cambios.nombre = nombre;
      if (f.discord.value.trim() !== (e.discord || "")) cambios.discord = f.discord.value.trim();
      if (f.email.value.trim() !== (e.email || "")) cambios.email = f.email.value.trim();
      const titulo = f.titulo ? f.titulo.value.trim() : viejo && cambios.nombre ? e.titulo.replace(viejo, nombre) : "";
      if (titulo && titulo !== e.titulo) cambios.titulo = titulo;
      if (!Object.keys(cambios).length) return abrirEvento(e);
      guardarCambios(e, cambios, "Datos guardados.");
    });
  }

  const FRANJA = { manana: "por la mañana", tarde: "por la tarde", igual: "a cualquier hora" };
  const fechaDe = (e) => R.partes(new Date(e.inicio), Z).fecha;
  const fDiaTxt = (f) => `${DIAS[R.dowDeFecha(f) - 1]} ${fFecha(f)}`;

  const FORMATO = { flex: "Flex", clash: "Clash", torneo: "Torneo o liga", otro: "Otro" };
  const haceCuanto = (iso) => {
    const min = Math.round((Date.now() - Date.parse(iso)) / 60000);
    return min < 60 ? `hace ${Math.max(min, 1)} min` : min < 1440 ? `hace ${Math.round(min / 60)} h` : `hace ${Math.round(min / 1440)} días`;
  };

  function pintarConsultas() {
    const lista = (st.datos.consultas || []).slice().sort((a, b) => a.inicio.localeCompare(b.inicio));
    const equipos = st.datos.equipos || [];
    $("#consCount").textContent = lista.length + equipos.length;
    $("#consCount").classList.toggle("hot", lista.length + equipos.length > 0);
    const box = $("#consultas");
    if (!lista.length && !equipos.length) { box.innerHTML = `<p class="ag-empty">Nadie esperando.</p>`; return; }
    box.innerHTML = equipos.map((e) => `
      <button type="button" class="ag-req team" data-eq="${esc(e.id)}">
        <span class="ag-req-when">${e.tipo === "revision" ? "Revisión de partida" : "Sesión de equipo"}${e.formato ? " · " + esc(FORMATO[e.formato] || "") : ""} · ${esc(haceCuanto(e.recibido))}</span>
        <b>${esc(e.equipo || e.nombre)}</b>
        <span class="ag-req-meta">${e.equipo ? esc(e.nombre) + " · " : ""}Discord: ${esc(e.discord || "—")}</span>
      </button>`).join("") + lista.map((e) => `
      <button type="button" class="ag-req ${e.estado === "espera" ? "wait" : "ask"}" data-id="${esc(e.id)}">
        <span class="ag-req-when">${esc(fDiaTxt(fechaDe(e)))} · ${e.estado === "espera" ? "Lista de espera" : "Bajo petición, " + esc(FRANJA[e.franja] || "")}</span>
        <b>${esc(e.nombre || e.titulo)}</b>
        <span class="ag-req-meta">Discord: ${esc(e.discord || "—")}${e.rol ? " · " + esc(e.rol) : ""}</span>
      </button>`).join("");
    $$(".ag-req[data-id]", box).forEach((b) => b.addEventListener("click", () => abrirConsulta(lista.find((x) => x.id === b.dataset.id))));
    $$(".ag-req[data-eq]", box).forEach((b) => b.addEventListener("click", () => abrirEquipo(equipos.find((x) => x.id === b.dataset.eq))));
  }

  /** Revisión de partida en vídeo (OP.GG + partida): no lleva hora, se quita de la lista al entregarla. */
  function abrirRevision(e) {
    const enlace = (u) => (/^https?:\/\//i.test(u || "") ? `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(u)}</a>` : esc(u || ""));
    modal("Revisión de partida · " + e.nombre, `
      <p class="ag-when">Recibida ${esc(fLarga(new Date(e.recibido)))}${e.idioma === "en" ? " · en inglés" : ""}</p>
      <dl class="ag-kvs">
        ${fila("Discord", e.discord)}
        ${fila("Correo", e.email ? `<a href="mailto:${esc(e.email)}">${esc(e.email)}</a>` : "", true)}
        ${fila("OP.GG", enlace(e.opgg || e.riot), true)}
        ${fila("Partida", e.partida ? enlace(e.partida) : "Te la pasa por Discord", true)}
        ${fila("Rol", e.rol)}
        ${fila("En qué fijarse", e.objetivo)}
      </dl>
      <p class="ag-muted ag-small" style="margin:0 0 4px">No le llega ningún correo automático: escríbele para el pago (9,99 €, Bizum o PayPal).</p>
      <div class="ag-mact">
        <button type="button" class="btn btn-ghost" data-close>Cerrar</button>
        <button type="button" class="btn btn-primary" id="eQuitar">Hecha, quitar de la lista</button>
      </div>`);
    $("#eQuitar").addEventListener("click", (ev) => {
      if (!confirm(`¿Quitar la revisión de ${e.nombre}? No se le avisa.`)) return;
      accion(ev.currentTarget, { a: "quitar", id: e.id }, "Quitada de la lista.");
    });
  }

  function abrirEquipo(e) {
    if (!e) return;
    if (e.tipo === "revision") return abrirRevision(e);
    modal("Sesión de equipo · " + (e.equipo || e.nombre), `
      <p class="ag-when">Recibida ${esc(fLarga(new Date(e.recibido)))}${e.idioma === "en" ? " · en inglés" : ""}</p>
      <dl class="ag-kvs">
        ${fila("Contacto", e.nombre)}
        ${fila("Discord", e.discord)}
        ${fila("Correo", e.email ? `<a href="mailto:${esc(e.email)}">${esc(e.email)}</a>` : "", true)}
        ${fila("Equipo", e.equipo)}
        ${fila("Para", FORMATO[e.formato])}
        ${fila("Elo", e.elo)}
        ${fila("Disponibilidad", e.disponibilidad)}
        ${fila("Qué quieren", e.objetivo)}
      </dl>
      <p class="ag-muted ag-small" style="margin:0 0 4px">Al alumno no le llega ningún correo automático: contéstale por correo o escríbele por Discord.</p>
      <div class="ag-mact">
        <button type="button" class="btn btn-ghost ag-danger" id="eQuitar">Quitar de la lista</button>
        <button type="button" class="btn btn-primary" id="eAsignar">Asignar hora</button>
      </div>`);
    $("#eQuitar").addEventListener("click", (ev) => {
      if (!confirm(`¿Quitar la petición de ${e.equipo || e.nombre}? No se le avisa.`)) return;
      accion(ev.currentTarget, { a: "quitar", id: e.id }, "Quitada de la lista.");
    });
    $("#eAsignar").addEventListener("click", () => abrirAsignar(null, null,
      { nombre: e.equipo || e.nombre, discord: e.discord, email: e.email, quitar: e.id, equipo: true }));
  }

  function abrirConsulta(e) {
    if (!e) return;
    const f = fechaDe(e);
    const espera = e.estado === "espera";
    const opgg = e.opgg ? `<a href="${esc(e.opgg)}" target="_blank" rel="noopener">${esc(e.riot || "OP.GG")}</a>` : "";
    modal((espera ? "Lista de espera · " : "Consulta · ") + (e.nombre || ""), `
      <p class="ag-when">${esc(fDiaTxt(f))} · ${espera ? "día completo" : "bajo petición, " + esc(FRANJA[e.franja] || "")}</p>
      <dl class="ag-kvs">
        ${fila("Tipo", TIPOS[e.tipo])}
        ${fila("Discord", e.discord)}
        ${fila("Correo", e.email ? `<a href="mailto:${esc(e.email)}">${esc(e.email)}</a>` : "", true)}
        ${opgg ? fila("Cuenta", opgg + (e.servidor ? ` <span class="ag-muted">${esc(e.servidor)}</span>` : ""), true) : fila("Riot ID", e.riot)}
        ${fila("Rol", e.rol)}
        ${fila("Objetivo", e.objetivo)}
      </dl>
      <p class="ag-muted ag-small" style="margin:0 0 4px">${espera ? "No le llega ningún correo: si se libera un hueco ese día, escríbele tú por Discord." : "Le llegó un correo de «consulta recibida». Escríbele por Discord y, si le das hora, asígnasela aquí."}</p>
      <div class="ag-mact">
        <button type="button" class="btn btn-ghost ag-danger" id="cQuitar">Quitar de la lista</button>
        <button type="button" class="btn btn-primary" id="cAsignar">Asignar hora</button>
      </div>`);
    $("#cQuitar").addEventListener("click", (ev) => {
      if (!confirm(`¿Quitar a ${e.nombre || "este alumno"} de la lista? No se le avisa.`)) return;
      accion(ev.currentTarget, { a: "quitar", id: e.id }, "Quitado de la lista.");
    });
    $("#cAsignar").addEventListener("click", () => abrirAsignar(f, e.franja === "manana" ? "11:00" : "15:00",
      { nombre: e.nombre, discord: e.discord, email: e.email, riot: e.riot, servidor: e.servidor, quitar: e.id }));
  }

  function pintarPendientes() {
    const lista = (st.datos.pendientes || []).slice().sort((a, b) => a.inicio.localeCompare(b.inicio));
    $("#pendCount").textContent = lista.length;
    $("#pendCount").classList.toggle("hot", lista.length > 0);
    const box = $("#pending");
    if (!lista.length) { box.innerHTML = `<p class="ag-empty">No hay solicitudes pendientes.</p>`; return; }
    box.innerHTML = lista.map((e) => `
      <button type="button" class="ag-req" data-id="${esc(e.id)}">
        <span class="ag-req-when">${esc(fLarga(new Date(e.inicio)))}</span>
        <b>${esc(e.nombre || e.titulo)}</b>
        <span class="ag-req-meta">${esc(TIPOS[e.tipo] || "")}${e.rol ? " · " + esc(e.rol) : ""}</span>
      </button>`).join("");
    $$(".ag-req", box).forEach((b) => b.addEventListener("click", () => abrirEvento(lista.find((x) => x.id === b.dataset.id))));
  }

  function pintarStats() {
    const ev = st.datos.eventos.filter((e) => e.coaching && !e.diaEntero);
    const conf = ev.filter((e) => e.estado === "confirmada").length;
    const pend = ev.filter((e) => e.estado === "pendiente").length;
    const desde = Date.parse(R.enZona(st.lunes, "00:00", Z).toISOString());
    const hasta = Date.parse(R.enZona(R.sumarDias(st.lunes, 7), "00:00", Z).toISOString());
    const libres = (st.datos.huecos || []).filter((h) => { const t = Date.parse(h); return t >= desde && t < hasta; });
    // Huecos que no se pisan entre sí: cuántas sesiones más cabrían de verdad.
    const dur = st.datos.config.duracion * 60000;
    let caben = 0, ultimo = -Infinity;
    libres.map(Date.parse).sort((a, b) => a - b).forEach((t) => { if (t >= ultimo) { caben++; ultimo = t + dur; } });
    $("#stats").innerHTML = `
      <div><dt>Confirmadas</dt><dd>${conf}</dd></div>
      <div><dt>Pendientes</dt><dd>${pend}</dd></div>
      <div><dt>Caben más</dt><dd>${caben}</dd></div>`;
  }

  function rangoHoras() {
    const c = st.datos.config;
    let min = 24 * 60, max = 0;
    Object.values(R.horarioDe(c, st.lunes).semana).forEach((tr) => tr.forEach(([a, b]) => { min = Math.min(min, hmToMin(a)); max = Math.max(max, hmToMin(b)); }));
    st.datos.eventos.forEach((e) => {
      if (e.diaEntero) return;
      const a = R.partes(new Date(e.inicio), Z), b = R.partes(new Date(e.fin), Z);
      min = Math.min(min, a.minutos);
      max = Math.max(max, b.fecha > a.fecha ? 24 * 60 : b.minutos);
    });
    if (min >= max) { min = 15 * 60; max = 23 * 60; }
    min = Math.max(0, Math.floor(min / 60) * 60 - 60);
    max = Math.min(24 * 60, Math.ceil(max / 60) * 60 + 60);
    return [min, max];
  }

  /** Reparte en carriles los eventos que se solapan dentro de un día. */
  function carriles(evs) {
    evs.sort((a, b) => a.ini - b.ini || b.fin - a.fin);
    let grupo = [], finGrupo = -1;
    const cerrar = () => {
      const lanes = [];
      grupo.forEach((e) => {
        let i = lanes.findIndex((f) => f <= e.ini);
        if (i < 0) { i = lanes.length; lanes.push(0); }
        lanes[i] = e.fin;
        e.lane = i;
      });
      grupo.forEach((e) => { e.lanes = lanes.length; });
      grupo = [];
    };
    evs.forEach((e) => {
      if (grupo.length && e.ini >= finGrupo) cerrar();
      grupo.push(e);
      finGrupo = Math.max(finGrupo, e.fin);
    });
    if (grupo.length) cerrar();
    return evs;
  }

  function pintarRejilla() {
    const c = st.datos.config, hor = R.horarioDe(c, st.lunes);
    const [hMin, hMax] = rangoHoras();
    const px = HORA_PX / 60;
    const alto = (hMax - hMin) * px;
    const hoy = R.partes(new Date(), Z).fecha;
    const dias = [...Array(7)].map((_, i) => R.sumarDias(st.lunes, i));
    if (!st.diaMovil || !dias.includes(st.diaMovil)) st.diaMovil = dias.includes(hoy) ? hoy : dias[0];
    const visibles = movil() ? [st.diaMovil] : dias;

    // Pestañas de día (móvil)
    $("#dayTabs").innerHTML = dias.map((f, i) => {
      const n = st.datos.eventos.filter((e) => e.coaching && !e.diaEntero && R.partes(new Date(e.inicio), Z).fecha === f).length;
      return `<button type="button" data-f="${f}" class="${f === st.diaMovil ? "is-on" : ""}${f === hoy ? " today" : ""}"><small>${DIAS_C[i]}</small><b>${Number(f.slice(8))}</b>${n ? `<i>${n}</i>` : ""}</button>`;
    }).join("");
    $$("#dayTabs button").forEach((b) => b.addEventListener("click", () => { st.diaMovil = b.dataset.f; pintarRejilla(); }));

    const grid = $("#grid");
    grid.style.setProperty("--cols", visibles.length);
    let html = `<div class="ag-corner"></div>`;
    visibles.forEach((f) => {
      const i = R.dowDeFecha(f) - 1;
      const bloq = c.bloqueos.includes(f);
      const notas = (st.datos.eventos || []).filter((e) => e.diaEntero && fechaDe(e) === f);
      const nAsk = notas.filter((e) => e.estado === "consulta").length, nWait = notas.filter((e) => e.estado === "espera").length;
      const peticion = !bloq && !(hor.semana[R.dowDeFecha(f)] || []).length && (hor.bajoPeticion || []).includes(R.dowDeFecha(f));
      html += `<div class="ag-dh${f === hoy ? " today" : ""}${bloq ? " blocked" : ""}"><small>${DIAS[i].slice(0, 3)}</small><b>${Number(f.slice(8))}</b>${bloq ? "<em>libre</em>" : peticion ? "<em class=\"pet\">bajo petición</em>" : ""}${nAsk || nWait ? `<span class="ag-badges">${nAsk ? `<i class="b-ask" title="Consultas">${nAsk} consulta${nAsk > 1 ? "s" : ""}</i>` : ""}${nWait ? `<i class="b-wait" title="Lista de espera">${nWait} en espera</i>` : ""}</span>` : ""}</div>`;
    });
    html += `<div class="ag-hours" style="height:${alto}px">`;
    for (let m = hMin; m < hMax; m += 60) html += `<span style="top:${(m - hMin) * px}px">${minToHm(m)}</span>`;
    html += `</div>`;

    visibles.forEach((f) => {
      const dow = R.dowDeFecha(f);
      const bloq = c.bloqueos.includes(f);
      html += `<div class="ag-col${f === hoy ? " today" : ""}" data-f="${f}" style="height:${alto}px">`;
      for (let m = hMin; m < hMax; m += 60) html += `<i class="ag-line" style="top:${(m - hMin) * px}px"></i>`;
      if (!bloq) {
        (hor.semana[dow] || []).forEach(([a, b]) => {
          const top = (hmToMin(a) - hMin) * px, h = (hmToMin(b) - hmToMin(a)) * px;
          html += `<div class="ag-avail" style="top:${top}px;height:${h}px"></div>`;
        });
      }
      // Eventos del día (recortados al día)
      const ini0 = R.enZona(f, "00:00", Z).getTime(), fin0 = R.enZona(R.sumarDias(f, 1), "00:00", Z).getTime();
      const evs = st.datos.eventos
        .filter((e) => !e.diaEntero && Date.parse(e.fin) > ini0 && Date.parse(e.inicio) < fin0)
        .map((e) => {
          const a = Math.max(Date.parse(e.inicio), ini0), b = Math.min(Date.parse(e.fin), fin0);
          return { e, ini: (a - ini0) / 60000, fin: (b - ini0) / 60000 };
        });
      carriles(evs).forEach((x) => {
        const e = x.e;
        const top = (Math.max(x.ini, hMin) - hMin) * px;
        const h = Math.max(22, (Math.min(x.fin, hMax) - Math.max(x.ini, hMin)) * px - 2);
        const w = 100 / x.lanes;
        const hold = e.estado === "sinconfirmar";
        const cls = !e.coaching ? "busy" : hold ? "hold" : e.estado === "pendiente" ? "pend" : "conf";
        const titulo = !e.coaching ? e.titulo || "Ocupado" : e.estado === "pendiente" || hold ? e.nombre || e.titulo.replace(/^(⏳ Solicitud|🔒 Sin confirmar) · /, "") : e.titulo.replace(/^✓ /, "");
        const pg = estadoPago(e);
        const pk = !pg ? "" : pg.k === "si" ? "ok" : pg.k === "bizum" ? "biz" : pg.k === "no" || yaEmpezo(e) ? "no" : "";
        html += `<button type="button" class="ag-ev ${cls}${h < 44 ? " short" : ""}" data-id="${esc(e.id)}" style="top:${top}px;height:${h}px;left:calc(${x.lane * w}% + 2px);width:calc(${w}% - 4px)">
          ${pk ? `<i class="ag-ev-pay ${pk}" title="${esc(pg.txt)}">€</i>` : ""}<span class="ag-ev-t">${esc(hm(new Date(e.inicio)))}–${esc(hm(new Date(e.fin)))}</span>
          <b>${e.estado === "pendiente" ? "Solicitud · " : hold ? "Sin confirmar · " : ""}${esc(titulo)}</b></button>`;
      });
      if (f === hoy) {
        const ahora = R.partes(new Date(), Z).minutos;
        if (ahora >= hMin && ahora <= hMax) html += `<i class="ag-now" style="top:${(ahora - hMin) * px}px"></i>`;
      }
      html += `</div>`;
    });
    grid.innerHTML = html;
    grid.dataset.hmin = hMin;

    $$(".ag-ev", grid).forEach((b) => b.addEventListener("click", (ev) => {
      ev.stopPropagation();
      abrirEvento(st.datos.eventos.find((x) => x.id === b.dataset.id));
    }));
    $$(".ag-col", grid).forEach((col) => col.addEventListener("click", (ev) => {
      if (ev.target.closest(".ag-ev")) return;
      const r = col.getBoundingClientRect();
      const min = hMin + Math.floor(((ev.clientY - r.top) / px) / 15) * 15;
      abrirAsignar(col.dataset.f, minToHm(Math.max(0, Math.min(min, 24 * 60 - 15))));
    }));
  }

  /* ---------- modal ---------- */
  function modal(titulo, html) {
    $("#modalTitle").textContent = titulo;
    $("#modalBody").innerHTML = html;
    $("#modal").hidden = false;
    document.body.classList.add("ag-noscroll");
    const f = $("#modalBody input, #modalBody textarea, #modalBody button");
    if (f && !movil()) f.focus();
  }
  function cerrarModal() {
    $("#modal").hidden = true;
    document.body.classList.remove("ag-noscroll");
  }
  $("#modal").addEventListener("click", (e) => { if (e.target.id === "modal" || e.target.closest("[data-close]")) cerrarModal(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !$("#modal").hidden) cerrarModal(); });

  async function accion(btn, datos, ok, despues) {
    const txt = btn.textContent;
    btn.disabled = true;
    btn.textContent = "Un momento…";
    try {
      const r = await api(datos);
      if (despues) {
        try { await despues(r); } catch (e) { toast("Hecho, pero no se ha guardado el pago: " + e.message, true, 7000); }
      }
      cerrarModal();
      const msg = typeof ok === "function" ? ok(r) : ok;
      toast(msg, false, msg.length > 60 ? 9000 : 3200);
      await cargar(true);
    } catch (e) {
      toast("Error: " + e.message, true);
      btn.disabled = false;
      btn.textContent = txt;
    }
  }

  const avisoEspera = (r) => (r && r.espera && r.espera.length
    ? ` Ese día hay ${r.espera.length} en lista de espera: ${r.espera.map((x) => `${x.nombre} (${x.discord})`).join(", ")}. Escríbeles por Discord.`
    : "");

  function fila(k, v, html) {
    if (!v) return "";
    return `<div class="ag-kv"><dt>${k}</dt><dd>${html ? v : esc(v)}</dd></div>`;
  }

  function abrirEvento(e) {
    if (!e) return;
    const ini = new Date(e.inicio), fin = new Date(e.fin);
    const cuando = `${fLarga(ini)}–${hm(fin)}`;
    if (!e.coaching) {
      modal(e.titulo || "Ocupado", `<p class="ag-when">${esc(cuando)}</p><p class="ag-muted">Evento de otro de tus calendarios. Bloquea ese hueco para las reservas; se cambia en Google Calendar.</p>`);
      return;
    }
    const opgg = e.opgg ? `<a href="${esc(e.opgg)}" target="_blank" rel="noopener">${esc(e.riot || "OP.GG")}</a>` : "";
    const datos = `<dl class="ag-kvs">
      ${fila("Tipo", TIPOS[e.tipo])}
      ${fila("Discord", e.discord)}
      ${fila("Correo", e.email ? `<a href="mailto:${esc(e.email)}">${esc(e.email)}</a>` : "", true)}
      ${opgg ? fila("Cuenta", opgg + (e.servidor ? ` <span class="ag-muted">${esc(e.servidor)}</span>` : ""), true) : fila("Riot ID", e.riot)}
      ${fila("Rol", e.rol)}
      ${fila("Objetivo", e.objetivo)}
      ${e.estado === "confirmada" ? fila("Recordatorio", e.recordado === "no-hacia-falta" ? "No hace falta (confirmada con poca antelación)" : e.recordado ? "Enviado el " + e.recordado : e.email ? "Se le enviará el mismo día, unas 5 h antes" : "Sin correo: no se envía") : ""}
    </dl>`;
    const descripcion = !e.nombre && e.descripcion ? `<pre class="ag-desc">${esc(e.descripcion.replace(/<br\s*\/?>/g, "\n").replace(/<[^>]+>/g, ""))}</pre>` : "";

    if (e.estado === "sinconfirmar") {
      modal("Sin confirmar · " + (e.nombre || "alumno"), `
        <p class="ag-when">${esc(cuando)}</p>
        <p class="ag-muted">Ha reservado desde la web, pero aún no ha confirmado su correo con el código.${e.caduca ? ` Si no lo hace antes de las <b>${esc(hm(new Date(e.caduca)))}</b>, se borra sola y el hueco vuelve a quedar libre.` : ""} Cuando confirme, te llega el aviso y pasa a «Solicitudes».</p>
        ${datos}
        <div class="ag-mact">
          <button type="button" class="btn btn-ghost ag-danger" id="mQuitar">Quitar ya</button>
          <button type="button" class="btn btn-primary" data-close>Cerrar</button>
        </div>`);
      $("#mQuitar").addEventListener("click", (ev) => {
        if (!confirm(`¿Quitar la reserva sin confirmar de ${e.nombre || "este alumno"}? No se le avisa.`)) return;
        accion(ev.currentTarget, { a: "cancelar", id: e.id, avisar: false }, "Reserva sin confirmar quitada.");
      });
      return;
    }

    if (e.estado === "pendiente") {
      const equipo = e.tipo === "equipo";
      const base = `${equipo ? "Coaching equipo · " : "Coaching · "}${e.nombre || ""}`;
      const sug = base + (SUFIJO[e.tipo] || "").replace(" (sesión ?/?)", "");
      modal("Solicitud de " + (e.nombre || "alumno"), `
        <p class="ag-when">${esc(cuando)}</p>${equipo ? "" : bloquePack(e, "solicitud")}${datos}${descripcion}
        <label class="ag-f"><span>Título en el calendario</span><input id="mTitulo" value="${esc(sug)}"></label>
        <label class="ag-f"><span>Mensaje para el alumno <em>(opcional, va en el correo)</em></span><textarea id="mNota" rows="2"></textarea></label>
        ${e.email ? `<label class="ag-check"><input type="checkbox" id="mAvisar" checked> Avisarle por correo</label>` : ""}
        <div class="ag-mact">
          <button type="button" class="btn btn-ghost" id="mEditar">Editar datos</button>
          <button type="button" class="btn btn-ghost" id="mMover">Cambiar hora</button>
          <button type="button" class="btn btn-ghost" id="mNo">Rechazar</button>
          <button type="button" class="btn btn-primary" id="mSi">Aprobar</button>
        </div>
        <p class="ag-muted ag-small">Si le cambias la hora antes de aprobar, el correo de confirmación ya lleva la nueva.</p>`);
      // El número de sesión y el cobro elegidos rehacen el título (mientras no lo toques a mano).
      let tituloAMano = false;
      $("#mTitulo").addEventListener("input", () => { tituloAMano = true; });
      const pk = equipo ? null : enlazarPack(e, {
        titulo: () => base,
        alCambiar: (t) => { if (!tituloAMano) $("#mTitulo").value = t; }
      });
      $("#mMover").addEventListener("click", () => abrirMover(e));
      $("#mEditar").addEventListener("click", () => abrirEditar(e));
      const avisar = () => ($("#mAvisar") ? $("#mAvisar").checked : false);
      $("#mSi").addEventListener("click", (ev) => {
        const pago = pk ? pk.valores().pago : "";
        accion(ev.currentTarget, { a: "aprobar", id: e.id, titulo: $("#mTitulo").value.trim(), nota: $("#mNota").value.trim(), avisar: avisar() },
          "Aprobada y apuntada en COACHING GRX." + (pago ? (pago === "no" ? " Marcada sin pagar." : " Marcada como pagada.") : ""),
          pago !== (e.pagado || "") ? () => api({ a: "pagado", id: e.id, pagado: pago }) : null);
      });
      $("#mNo").addEventListener("click", (ev) => {
        if (!confirm(`¿Rechazar la solicitud de ${e.nombre || "este alumno"}? Se borra del calendario.`)) return;
        accion(ev.currentTarget, { a: "rechazar", id: e.id, nota: $("#mNota").value.trim(), avisar: avisar() }, (r) => "Solicitud rechazada." + avisoEspera(r));
      });
      return;
    }

    modal(e.titulo.replace(/^✓ /, ""), `
      <p class="ag-when">${esc(cuando)}</p>${estadoPagoHtml(e)}${bloquePack(e, "sesion")}${datos}${descripcion}
      ${e.email ? `<label class="ag-f"><span>Mensaje si la cancelas <em>(opcional)</em></span><textarea id="mNota" rows="2"></textarea></label>
      <label class="ag-check"><input type="checkbox" id="mAvisar" checked> Avisarle por correo si la cancelo</label>` : ""}
      <div class="ag-mact">
        <button type="button" class="btn btn-ghost ag-danger" id="mCancel">Cancelar sesión</button>
        <button type="button" class="btn btn-ghost" id="mEditar">Editar datos</button>
        <button type="button" class="btn btn-ghost" id="mMover">Cambiar hora</button>
        <button type="button" class="btn btn-primary" data-close>Cerrar</button>
      </div>
      <p class="ag-muted ag-small">Nombre, título, Discord o correo mal puestos: «Editar datos». La descripción, en Google Calendar.</p>`);
    enlazarPack(e, { titulo: () => e.titulo.replace(/^✓ /, "") });
    $("#mMover").addEventListener("click", () => abrirMover(e));
    $("#mEditar").addEventListener("click", () => abrirEditar(e));
    $("#mCancel").addEventListener("click", (ev) => {
      if (!confirm(`¿Cancelar «${e.titulo}»? Se borra del calendario.`)) return;
      accion(ev.currentTarget, { a: "cancelar", id: e.id, nota: $("#mNota") ? $("#mNota").value.trim() : "", avisar: $("#mAvisar") ? $("#mAvisar").checked : false }, (r) => "Sesión cancelada." + avisoEspera(r));
    });
  }

  /* ---------- cambiar hora ---------- */
  function abrirMover(e) {
    const ini = new Date(e.inicio), fin = new Date(e.fin);
    const p = R.partes(ini, Z);
    const dur = Math.round((fin - ini) / 60000);
    const durs = [...new Set([45, 60, 75, 90, 105, 120, dur])].sort((a, b) => a - b);
    const conf = e.estado === "confirmada";
    modal("Cambiar hora · " + (e.nombre || e.titulo.replace(/^✓ /, "")), `
      <p class="ag-when">Ahora: ${esc(fLarga(ini))}–${esc(hm(fin))}</p>
      <form id="fMov" class="ag-form">
        <div class="ag-row3">
          <label class="ag-f"><span>Día</span><input type="date" name="fecha" value="${p.fecha}" required></label>
          <label class="ag-f"><span>Hora</span><input type="time" name="hora" value="${p.hora}" step="300" required></label>
          <label class="ag-f"><span>Duración</span><select name="dur">${durs.map((d) => `<option value="${d}"${d === dur ? " selected" : ""}>${d} min</option>`).join("")}</select></label>
        </div>
        ${conf && e.email ? `<label class="ag-check"><input type="checkbox" name="avisar"> Avisarle por correo del cambio (con la nueva hora y el .ics)</label>
        <label class="ag-f"><span>Mensaje <em>(opcional, va en el correo)</em></span><textarea name="nota" rows="2" maxlength="500"></textarea></label>` : ""}
        ${conf && !e.email ? `<p class="ag-muted ag-small">No tiene correo: avísale tú por Discord.</p>` : ""}
        <p class="ag-warn" id="mWarn" hidden></p>
        <div class="ag-mact">
          <button type="button" class="btn btn-ghost" id="mVolver">Volver</button>
          <button type="submit" class="btn btn-primary">Guardar hora</button>
        </div>
      </form>`);
    const f = $("#fMov");
    const rango = () => {
      const a = R.enZona(f.fecha.value, f.hora.value, Z);
      return [a, new Date(a.getTime() + Number(f.dur.value) * 60000)];
    };
    const choque = () => {
      if (!f.fecha.value || !f.hora.value) return;
      const [a, b] = rango();
      const x = (st.datos ? st.datos.eventos : []).find((o) => o.id !== e.id && !o.diaEntero && Date.parse(o.inicio) < b && Date.parse(o.fin) > a);
      $("#mWarn").hidden = !x;
      if (x) $("#mWarn").textContent = `Ojo: se solapa con «${x.titulo}».`;
    };
    ["fecha", "hora", "dur"].forEach((n) => f[n].addEventListener("change", choque));
    choque();
    $("#mVolver").addEventListener("click", () => abrirEvento(e));
    f.addEventListener("submit", (ev) => {
      ev.preventDefault();
      if (!f.fecha.value || !f.hora.value) return;
      const [a, b] = rango();
      if (a.getTime() === ini.getTime() && b.getTime() === fin.getTime()) return abrirEvento(e);
      const avisar = !!(f.avisar && f.avisar.checked);
      accion(f.querySelector("[type=submit]"), {
        a: "mover", id: e.id, inicio: a.toISOString(), fin: b.toISOString(), avisar, nota: f.nota ? f.nota.value.trim() : ""
      }, (r) => `Hora cambiada: ${fLarga(a)}.${avisar ? " Le he avisado por correo." : ""}` + avisoEspera(r));
    });
  }

  /* ---------- asignar a mano ---------- */
  function abrirAsignar(fecha, hora, pre) {
    pre = pre || {};
    const c = st.datos ? st.datos.config : { duracion: 90 };
    fecha = fecha || R.partes(new Date(), Z).fecha;
    hora = hora || "17:00";
    const durs = [...new Set([60, 75, 90, 120, c.duracion])].sort((a, b) => a - b);
    modal("Asignar coaching", `
      <form id="fAsig" class="ag-form">
        <div class="ag-row3">
          <label class="ag-f"><span>Día</span><input type="date" name="fecha" value="${fecha}" required></label>
          <label class="ag-f"><span>Hora</span><input type="time" name="hora" value="${hora}" step="900" required></label>
          <label class="ag-f"><span>Duración</span><select name="dur">${durs.map((d) => `<option value="${d}"${d === c.duracion ? " selected" : ""}>${d} min</option>`).join("")}</select></label>
        </div>
        <label class="ag-f"><span>Alumno</span><input name="nombre" required maxlength="40" placeholder="Nick" value="${esc(pre.nombre || "")}"></label>
        <p class="ag-pay-hint" id="aPack" hidden></p>
        <label class="ag-f"><span>Pago</span><select name="pago">${opcionesPago(null, pre.nombre, "")}</select></label>
        <div class="ag-row2">
          <label class="ag-f"><span>Sesión nº <em>(opcional)</em></span><input name="n" type="number" min="1" max="20" inputmode="numeric"></label>
          <label class="ag-f"><span>de</span><select name="de"><option value="">—</option><option>3</option><option>5</option></select></label>
        </div>
        <div class="ag-row2">
          <label class="ag-f"><span>Discord</span><input name="discord" maxlength="40" value="${esc(pre.discord || "")}"></label>
          <label class="ag-f"><span>Correo</span><input name="email" type="email" maxlength="120" value="${esc(pre.email || "")}"></label>
        </div>
        <div class="ag-row2">
          <label class="ag-f"><span>Riot ID u OP.GG</span><input name="riot" maxlength="120" placeholder="Nombre#EUW" value="${esc(pre.riot || "")}"></label>
          <label class="ag-f"><span>Servidor</span><select name="servidor"><option>EUW</option><option>EUNE</option><option>NA</option><option>LAN</option><option>LAS</option></select></label>
        </div>
        <label class="ag-f"><span>Notas</span><textarea name="notas" rows="2" maxlength="600"></textarea></label>
        ${pre.quitar ? `<label class="ag-check"><input type="checkbox" name="quitarla" checked> Quitarlo de la lista al apuntarlo</label>` : ""}
        <p class="ag-warn" id="aWarn" hidden></p>
        <div class="ag-mact">
          <button type="button" class="btn btn-ghost" data-close>Cancelar</button>
          <button type="submit" class="btn btn-primary">Apuntar</button>
        </div>
      </form>`);
    const f = $("#fAsig");
    const choque = () => {
      const ini = R.enZona(f.fecha.value, f.hora.value, Z).getTime();
      const fin = ini + Number(f.dur.value) * 60000;
      const x = (st.datos ? st.datos.eventos : []).find((e) => !e.diaEntero && Date.parse(e.inicio) < fin && Date.parse(e.fin) > ini);
      $("#aWarn").hidden = !x;
      if (x) $("#aWarn").textContent = `Ojo: se solapa con «${x.titulo}».`;
    };
    ["fecha", "hora", "dur"].forEach((n) => f[n].addEventListener("change", choque));
    choque();
    // Con el Excel: al poner el nick, propone qué sesión de su pack es.
    let auto = false, pagoAuto = false; // número y cobro puestos por el Excel, no por ti
    const numerar = () => {
      const nombre = f.nombre.value.trim();
      $("#aPack").hidden = true;
      // El cobro propuesto era del nick anterior: se quita antes de buscar el de este.
      f.pago.innerHTML = opcionesPago(null, nombre, pagoAuto ? "" : f.pago.value);
      pagoAuto = false;
      if (auto) { f.n.value = ""; f.de.value = ""; auto = false; }
      if (!P.datos || !nombre || !f.fecha.value || !f.hora.value || f.n.value) return;
      const nueva = { id: "__nueva", titulo: "Coaching · " + nombre, nombre, discord: f.discord.value.trim(), estado: "confirmada",
                      inicio: R.enZona(f.fecha.value, f.hora.value, Z).toISOString() };
      const r = P.cuadrar(todasLasSesiones().concat(nueva)).porSesion.get("__nueva");
      if (!r || r.estado === "nada") return;
      $("#aPack").hidden = false;
      $("#aPack").className = "ag-pay-hint " + r.estado;
      $("#aPack").textContent = "Excel: " + r.texto;
      if (r.estado === "cuadra" && r.de > 1) {
        f.n.value = r.k;
        f.de.value = [...f.de.options].some((o) => o.value === String(r.de)) ? String(r.de) : "";
        auto = true;
      }
      if (r.estado === "cuadra" && r.marca && !f.pago.value) {
        f.pago.innerHTML = opcionesPago(null, nombre, r.marca);
        pagoAuto = true;
      }
    };
    // Elegir un cobro del Excel pone su pack y la sesión que toca, aunque el nick no coincida.
    f.pago.addEventListener("change", () => {
      pagoAuto = false;
      const b = bolsaDe(f.pago.value);
      if (!b) return;
      if (b.de > 1) {
        f.n.value = Math.min(b.usadas + 1, b.de);
        if (![...f.de.options].some((o) => o.value === String(b.de))) f.de.insertAdjacentHTML("beforeend", `<option>${b.de}</option>`);
        f.de.value = String(b.de);
      } else { f.n.value = ""; f.de.value = ""; }
      auto = false;
    });
    ["nombre", "fecha", "hora", "discord"].forEach((n) => f[n].addEventListener("change", numerar));
    f.n.addEventListener("input", () => { auto = false; });
    numerar();
    f.addEventListener("submit", (ev) => {
      ev.preventDefault();
      if (!f.fecha.value || !f.hora.value || !f.nombre.value.trim()) return;
      const ini = R.enZona(f.fecha.value, f.hora.value, Z);
      const fin = new Date(ini.getTime() + Number(f.dur.value) * 60000);
      const n = f.n.value, de = f.de.value;
      const titulo = `${pre.equipo ? "Coaching equipo · " : "Coaching · "}${f.nombre.value.trim()}${n && de ? ` (sesión ${n}/${de})` : n ? ` (sesión ${n})` : ""}`;
      accion(f.querySelector("[type=submit]"), {
        a: "asignar", inicio: ini.toISOString(), fin: fin.toISOString(), titulo,
        nombre: f.nombre.value.trim(), discord: f.discord.value.trim(), email: f.email.value.trim(),
        riot: f.riot.value.trim(), servidor: f.servidor.value, notas: f.notas.value.trim(),
        quitar: pre.quitar && f.quitarla && f.quitarla.checked ? pre.quitar : ""
      }, "Apuntado en COACHING GRX." + (f.pago.value ? (f.pago.value === "no" ? " Marcada sin pagar." : " Marcada como pagada.") : ""),
      f.pago.value ? (r) => api({ a: "pagado", id: r.id, pagado: f.pago.value }) : null);
    });
  }
  $("#bAsignar").addEventListener("click", () => abrirAsignar(st.diaMovil));

  /* ---------- horario ---------- */
  async function abrirHorario() {
    const c = JSON.parse(JSON.stringify(st.datos.config));
    let cals = [];
    try { cals = (await api({ a: "calendarios" })).calendarios || []; } catch (e) {}

    const tramoHtml = (a, b) => `<span class="ag-tramo"><input type="time" value="${a}" step="900"><i>–</i><input type="time" value="${b}" step="900"><button type="button" class="ag-mini" data-del title="Quitar">×</button></span>`;
    // Horario normal (todas las semanas) y semanas con horario propio. «cual» = lo que se ve en la rejilla.
    const hoy = R.partes(new Date(), Z).fecha;
    const normal = { semana: c.semana, bajoPeticion: c.bajoPeticion || [] };
    const semanas = c.semanas || {};
    const lunesHoy = R.lunesDe(hoy);
    const opciones = [...new Set([...Array(Math.max(4, Math.ceil(c.diasVista / 7) + 1))].map((_, k) => R.sumarDias(lunesHoy, 7 * k))
      .concat(st.lunes, Object.keys(semanas)))].filter((l) => l >= lunesHoy).sort();
    let cual = st.lunes >= lunesHoy ? st.lunes : "normal";
    const nombreSemana = (l) => `${fFecha(l)} – ${fFecha(R.sumarDias(l, 6))}`;
    const filasDe = (h) => DIAS.map((d, i) => {
      const tr = h.semana[i + 1] || [];
      return `<div class="ag-hrow" data-dow="${i + 1}">
        <label class="ag-hday"><input type="checkbox" ${tr.length ? "checked" : ""}><b>${d}</b></label>
        <div class="ag-tramos">${tr.map(([a, b]) => tramoHtml(a, b)).join("")}<span class="ag-off"><em>No disponible</em><label class="ag-bp" title="Los alumnos pueden consultar ese día y te llega el aviso"><input type="checkbox" ${(h.bajoPeticion || []).includes(i + 1) ? "checked" : ""}> Bajo petición</label></span></div>
        <button type="button" class="ag-mini" data-add title="Añadir tramo">+</button>
      </div>`;
    }).join("");

    modal("Tu horario", `
      <p class="ag-muted">Horas de España en las que aceptas coachings. Lo que ya tengas en tus calendarios se descuenta solo.</p>
      <label class="ag-f"><span>¿Qué semana cambias?</span><select id="hSem"></select></label>
      <p class="ag-small ag-hsem" id="hInfo"></p>
      <div class="ag-hgrid" id="hGrid"></div>
      <div class="ag-row3 ag-opts">
        <label class="ag-f"><span>Duración de la sesión</span><select id="oDur">${[60, 75, 90, 105, 120].map((v) => `<option value="${v}"${v === c.duracion ? " selected" : ""}>${v} min</option>`).join("")}</select></label>
        <label class="ag-f"><span>Ofrecer horas cada</span><select id="oPaso">${[15, 30, 60].map((v) => `<option value="${v}"${v === c.paso ? " selected" : ""}>${v} min</option>`).join("")}</select></label>
        <label class="ag-f"><span>Descanso entre sesiones</span><select id="oMargen">${[0, 10, 15, 30].map((v) => `<option value="${v}"${v === c.margen ? " selected" : ""}>${v ? v + " min" : "Ninguno"}</option>`).join("")}</select></label>
        <label class="ag-f"><span>Antelación mínima</span><select id="oAnt">${[2, 6, 12, 24, 48].map((v) => `<option value="${v}"${v === c.antelacionHoras ? " selected" : ""}>${v} h</option>`).join("")}</select></label>
        <label class="ag-f"><span>Mostrar hasta</span><select id="oVista">${[7, 14, 21, 30, 45].map((v) => `<option value="${v}"${v === c.diasVista ? " selected" : ""}>${v} días</option>`).join("")}</select></label>
      </div>
      <div class="ag-f"><span>Días libres <em>(sin coachings ese día)</em></span>
        <div class="ag-blq"><input type="date" id="bFecha"><button type="button" class="btn btn-ghost ag-sm" id="bAdd">Añadir</button></div>
        <div class="ag-chips" id="bList"></div>
      </div>
      ${cals.length ? `<div class="ag-f"><span>Calendarios que te ocupan</span><div class="ag-cals">${cals.map((k) => `<label class="ag-check"><input type="checkbox" value="${esc(k.id)}" ${c.ocupado.includes(k.id) ? "checked" : ""} ${k.nombre === "COACHING GRX" ? "disabled" : ""}> ${esc(k.nombre)}</label>`).join("")}</div></div>` : ""}
      <div class="ag-mact">
        <button type="button" class="btn btn-ghost" data-close>Cancelar</button>
        <button type="button" class="btn btn-primary" id="hSave">Guardar horario</button>
      </div>`);

    const sync = (row) => {
      const on = row.querySelector(".ag-hday input").checked;
      const n = row.querySelectorAll(".ag-tramo").length;
      if (on && !n) row.querySelector(".ag-off").insertAdjacentHTML("beforebegin", tramoHtml("16:00", "22:00"));
      row.classList.toggle("off", !on);
    };
    const enlazarFilas = () => $$(".ag-hrow").forEach((row) => {
      sync(row);
      row.querySelector(".ag-hday input").addEventListener("change", () => sync(row));
      row.addEventListener("click", (e) => {
        if (e.target.closest("[data-add]")) {
          const tr = row.querySelectorAll(".ag-tramo");
          const ultimo = tr.length ? tr[tr.length - 1].querySelectorAll("input")[1].value : "16:00";
          const fin = minToHm(Math.min(24 * 60 - 15, hmToMin(ultimo) + 120));
          row.querySelector(".ag-off").insertAdjacentHTML("beforebegin", tramoHtml(ultimo, fin));
          row.querySelector(".ag-hday input").checked = true;
          row.classList.remove("off");
        }
        if (e.target.closest("[data-del]")) {
          e.target.closest(".ag-tramo").remove();
          if (!row.querySelectorAll(".ag-tramo").length) { row.querySelector(".ag-hday input").checked = false; row.classList.add("off"); }
        }
      });
    });

    /** Lo que hay ahora en la rejilla, o null si algún tramo está mal. */
    const leerRejilla = () => {
      const h = { semana: {}, bajoPeticion: [] };
      let mal = false;
      $$(".ag-hrow").forEach((row) => {
        const on = row.querySelector(".ag-hday input").checked, dow = Number(row.dataset.dow);
        h.semana[dow] = on ? [...row.querySelectorAll(".ag-tramo")].map((t) => {
          const [a, b] = [...t.querySelectorAll("input")].map((i) => i.value);
          if (!a || !b || a >= b) mal = true;
          return [a, b];
        }) : [];
        if (!on && row.querySelector(".ag-bp input").checked) h.bajoPeticion.push(dow);
      });
      return mal ? null : h;
    };
    const huella = (h) => JSON.stringify([1, 2, 3, 4, 5, 6, 7].map((d) => [h.semana[d] || [], !(h.semana[d] || []).length && (h.bajoPeticion || []).includes(d)]));
    /** Pasa la rejilla a «normal» o a su semana (si es igual que el normal, esa semana no lleva horario propio). */
    const recoger = () => {
      const h = leerRejilla();
      if (!h) { toast("Hay un tramo con la hora de fin antes que la de inicio.", true); return false; }
      if (cual === "normal") Object.assign(normal, h);
      else if (huella(h) === huella(normal)) delete semanas[cual];
      else semanas[cual] = h;
      return true;
    };
    const pintarSemana = () => {
      $("#hSem").innerHTML = `<option value="normal">Horario normal (todas las semanas)</option>` + opciones.map((l) =>
        `<option value="${l}">Solo ${nombreSemana(l)}${l === lunesHoy ? " (esta semana)" : ""}${semanas[l] ? " · horario propio" : ""}</option>`).join("");
      $("#hSem").value = cual;
      $("#hInfo").innerHTML = cual === "normal" ? "Vale para todas las semanas que no tengan horario propio."
        : "Lo que cambies aquí <b>solo afecta a esta semana</b>." + (semanas[cual] ? ` <button type="button" class="ag-link" id="hReset">Volver al horario normal</button>` : "");
      $("#hGrid").innerHTML = filasDe(cual === "normal" ? normal : semanas[cual] || normal);
      enlazarFilas();
      if ($("#hReset")) $("#hReset").addEventListener("click", () => { delete semanas[cual]; pintarSemana(); });
    };
    pintarSemana();
    $("#hSem").addEventListener("change", (ev) => {
      const nueva = ev.target.value;
      if (recoger()) cual = nueva;
      else { ev.target.value = cual; return; }
      pintarSemana();
    });

    let bloqueos = c.bloqueos.slice().sort();
    const pintarBloq = () => {
      $("#bList").innerHTML = bloqueos.filter((f) => f >= hoy).map((f) => `<span class="ag-chip">${DIAS[R.dowDeFecha(f) - 1].slice(0, 3)} ${fFecha(f)}<button type="button" data-f="${f}" aria-label="Quitar">×</button></span>`).join("") || `<span class="ag-muted ag-small">Ninguno.</span>`;
      $$("#bList button").forEach((b) => b.addEventListener("click", () => { bloqueos = bloqueos.filter((x) => x !== b.dataset.f); pintarBloq(); }));
    };
    pintarBloq();
    $("#bAdd").addEventListener("click", () => {
      const f = $("#bFecha").value;
      if (f && !bloqueos.includes(f)) { bloqueos.push(f); bloqueos.sort(); pintarBloq(); }
    });

    $("#hSave").addEventListener("click", (ev) => {
      if (!recoger()) return;
      const ocupado = cals.length ? [...$$(".ag-cals input:checked")].map((i) => i.value) : c.ocupado;
      const config = {
        duracion: Number($("#oDur").value), paso: Number($("#oPaso").value), margen: Number($("#oMargen").value),
        antelacionHoras: Number($("#oAnt").value), diasVista: Number($("#oVista").value),
        semana: normal.semana, bajoPeticion: normal.bajoPeticion, semanas,
        bloqueos: bloqueos.filter((f) => f >= hoy), ocupado
      };
      // Un script sin actualizar ignora «semanas»: se avisa en vez de dar por guardado lo que no lo está.
      accion(ev.currentTarget, { a: "config", config }, (r) => Object.keys(semanas).length && !(r.config && r.config.semanas)
        ? "OJO: el horario por semanas NO se ha guardado. Falta actualizar el script de Google (LEEME.md)."
        : cual === "normal" ? "Horario normal guardado." : semanas[cual] ? `Horario guardado solo para ${nombreSemana(cual)}.` : `Guardado: ${nombreSemana(cual)} sigue el horario normal.`);
    });
  }
  $("#bHorario").addEventListener("click", () => { if (st.datos) abrirHorario(); });

  /* ---------- navegación ---------- */
  $("#prevW").addEventListener("click", () => { st.lunes = R.sumarDias(st.lunes, -7); st.diaMovil = null; cargar(); });
  $("#nextW").addEventListener("click", () => { st.lunes = R.sumarDias(st.lunes, 7); st.diaMovil = null; cargar(); });
  $("#todayW").addEventListener("click", () => { st.lunes = lunesDe(R.partes(new Date(), Z).fecha); st.diaMovil = null; cargar(); });
  $("#bLink").addEventListener("click", async () => {
    const url = "https://grx.coach/reservar/";
    try { await navigator.clipboard.writeText(url); toast("Copiado: " + url); } catch (e) { prompt("Enlace para los alumnos:", url); }
  });
  let ancho = movil();
  window.addEventListener("resize", () => { if (movil() !== ancho) { ancho = movil(); pintar(); } });
  document.addEventListener("visibilitychange", () => { if (!document.hidden && st.token && !st.cargando) cargar(); });
  setInterval(() => { if (!document.hidden && st.datos) pintarRejilla(); }, 60000);

  if (R.demo) {
    $("#demoBar").hidden = false;
    $("#demoReset").addEventListener("click", () => { R.reiniciarDemo(); cargar(true); });
    if (!st.token) st.token = "demo";
  }
  cargar();
  if (P.recuerda) P.releer(false).then((r) => { if (r && st.datos) pintar(); }).catch(() => {});
})();
