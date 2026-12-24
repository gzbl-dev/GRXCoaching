/* GRX · cliente de reservas: habla con Apps Script o, sin URL configurada (o con ?demo),
   con un backend de mentira guardado en localStorage para poder probarlo en local. */
(function () {
  "use strict";

  const ZONA = "Europe/Madrid";
  const cfg = window.GRX_RESERVAS || {};
  const demo = !cfg.api || new URLSearchParams(location.search).has("demo");

  /* ---------- fechas en una zona horaria concreta ---------- */
  const fmtCache = {};
  function partes(date, zona) {
    const key = zona || "local";
    if (!fmtCache[key]) {
      fmtCache[key] = new Intl.DateTimeFormat("en-GB", {
        timeZone: zona || undefined, hourCycle: "h23",
        year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", weekday: "short"
      });
    }
    const o = {};
    fmtCache[key].formatToParts(date).forEach((p) => { o[p.type] = p.value; });
    const dows = { Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6, Sun: 7 };
    return {
      fecha: `${o.year}-${o.month}-${o.day}`,
      hora: `${o.hour}:${o.minute}`,
      minutos: Number(o.hour) * 60 + Number(o.minute),
      dow: dows[o.weekday]
    };
  }

  /** "2026-12-16" + "16:30" en una zona → Date (UTC real). */
  function enZona(fecha, hora, zona) {
    const [y, m, d] = fecha.split("-").map(Number);
    const [hh, mm] = hora.split(":").map(Number);
    let t = Date.UTC(y, m - 1, d, hh, mm);
    for (let i = 0; i < 2; i++) {
      const p = partes(new Date(t), zona);
      const [py, pm, pd] = p.fecha.split("-").map(Number);
      const visto = Date.UTC(py, pm - 1, pd, Math.floor(p.minutos / 60), p.minutos % 60);
      t += Date.UTC(y, m - 1, d, hh, mm) - visto;
    }
    return new Date(t);
  }

  function sumarDias(fecha, n) {
    const [y, m, d] = fecha.split("-").map(Number);
    const t = new Date(Date.UTC(y, m - 1, d + n));
    return t.toISOString().slice(0, 10);
  }

  function dowDeFecha(fecha) {
    const [y, m, d] = fecha.split("-").map(Number);
    return ((new Date(Date.UTC(y, m - 1, d)).getUTCDay() + 6) % 7) + 1;
  }

  /** Lunes de la semana de una fecha. */
  const lunesDe = (fecha) => sumarDias(fecha, 1 - dowDeFecha(fecha));
  /** Igual que horarioDe_() del script: el horario propio de esa semana o, si no tiene, el normal. */
  const horarioDe = (c, fecha) => (c.semanas && c.semanas[lunesDe(fecha)]) || c;

  /* ---------- backend real ---------- */
  async function real(metodo, datos) {
    let r;
    if (metodo === "GET") {
      r = await fetch(cfg.api + "?a=" + encodeURIComponent(datos.a), { redirect: "follow" });
    } else {
      // text/plain evita la petición previa de CORS que Apps Script no sabe contestar.
      r = await fetch(cfg.api, { method: "POST", redirect: "follow", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(datos) });
    }
    if (!r.ok) throw new Error("red");
    const j = await r.json();
    if (!j.ok) throw new Error(j.error || "error");
    return j;
  }

  /* ---------- backend de demostración ---------- */
  const DEMO_KEY = "grx-reservas-demo-v2";
  const uid = () => "d" + Math.random().toString(36).slice(2, 9);

  function estadoDemo() {
    try {
      const s = JSON.parse(localStorage.getItem(DEMO_KEY));
      if (s && s.config) return s;
    } catch (e) {}
    const hoy = partes(new Date(), ZONA).fecha;
    const ev = (fecha, hora, mins, extra) => {
      const ini = enZona(fecha, hora, ZONA);
      return Object.assign({ id: uid(), cal: "coaching", coaching: true,
        inicio: ini.toISOString(), fin: new Date(ini.getTime() + mins * 60000).toISOString(), estado: "confirmada", descripcion: "" }, extra);
    };
    const nota = (fecha, extra) => Object.assign({ id: uid(), cal: "coaching", coaching: true, diaEntero: true,
      inicio: enZona(fecha, "00:00", ZONA).toISOString(), fin: enZona(sumarDias(fecha, 1), "00:00", ZONA).toISOString(), descripcion: "" }, extra);
    // Próximos días laborables y el próximo sábado, contando desde mañana.
    const lab = [], sab = [];
    for (let i = 1; i <= 8; i++) { const f = sumarDias(hoy, i); (dowDeFecha(f) <= 5 ? lab : dowDeFecha(f) === 6 ? sab : []).push(f); }
    const tramos = [["15:00", "16:00"], ["16:30", "17:30"]];
    const s = {
      config: {
        duracion: 60, paso: 30, margen: 0, antelacionHoras: 12, diasVista: 7,
        semana: { 1: tramos, 2: tramos, 3: tramos, 4: tramos, 5: tramos, 6: [], 7: [] },
        bloqueos: [], bajoPeticion: [6, 7], ocupado: ["coaching", "principal"]
      },
      eventos: [
        ev(lab[0], "15:00", 60, { titulo: "Coaching · Alumno demo (sesión 2/3)", nombre: "Alumno demo", discord: "alumno_demo", opgg: "https://op.gg/es/lol/summoners/euw/Demo-EUW" }),
        ev(lab[0], "16:30", 60, {
          titulo: "⏳ Solicitud · Jugador demo (Pack 3 sesiones (40 €))", estado: "pendiente", tipo: "pack3",
          nombre: "Jugador demo", discord: "jugador_demo", email: "demo@ejemplo.com", riot: "Demo#EUW", servidor: "EUW",
          opgg: "https://op.gg/es/lol/summoners/euw/Demo-EUW", rol: "Jungla", objetivo: "Ejemplo: me pierdo en el mid game.", idioma: "es"
        }),
        ev(lab[1], "15:00", 60, { titulo: "Coaching · Otro alumno", nombre: "Otro alumno", email: "otro@ejemplo.com" }),
        ev(lab[1], "16:30", 60, { titulo: "Coaching · Tercer alumno (sesión 1/5)", nombre: "Tercer alumno" }),
        nota(lab[1], { titulo: "⌛ Lista de espera · Esperando demo", estado: "espera", nombre: "Esperando demo", discord: "espera_demo", email: "espera@ejemplo.com", tipo: "individual", rol: "Mid" }),
        ev(lab[2], "16:00", 120, { cal: "principal", coaching: false, titulo: "Evento personal (demo)", estado: "ocupado" }),
        nota(sab[0], { titulo: "❔ Consulta · Finde demo (tarde)", estado: "consulta", franja: "tarde", nombre: "Finde demo", discord: "finde_demo", email: "finde@ejemplo.com", tipo: "pack3", rol: "ADC", objetivo: "Solo puedo los fines de semana." })
      ],
      equipos: [{ id: "eq_1_1", recibido: new Date(Date.now() - 3 * 3600e3).toISOString(), nombre: "Capitán demo", discord: "capi_demo", email: "equipo@ejemplo.com",
        equipo: "Equipo demo", formato: "clash", elo: "Esmeralda-Diamante", disponibilidad: "Martes y jueves por la tarde", objetivo: "Draft y comunicación en Clash.", idioma: "es" }]
    };
    guardarDemo(s);
    return s;
  }
  function guardarDemo(s) { try { localStorage.setItem(DEMO_KEY, JSON.stringify(s)); } catch (e) {} }

  /** Igual que calcularDias_() del script: huecos, días completos y días bajo petición. */
  function diasDemo(s) {
    const c = s.config;
    const ahora = Date.now();
    const minimo = ahora + c.antelacionHoras * 3600e3;
    const dur = c.duracion * 60000, margen = c.margen * 60000, paso = c.paso * 60000;
    const ocup = s.eventos.filter((e) => !e.diaEntero && (e.coaching || c.ocupado.includes(e.cal)) && !caducadaDemo(e))
      .map((e) => [Date.parse(e.inicio), Date.parse(e.fin)]);
    const hoy = partes(new Date(ahora), ZONA).fecha;
    const huecos = [], completos = [], peticion = [];
    for (let i = 0; i <= c.diasVista; i++) {
      const fecha = sumarDias(hoy, i);
      if (c.bloqueos.includes(fecha)) continue;
      const dow = dowDeFecha(fecha);
      const hor = horarioDe(c, fecha), tramos = hor.semana[dow] || [];
      if (!tramos.length) {
        if (i > 0 && (hor.bajoPeticion || []).includes(dow)) peticion.push(fecha);
        continue;
      }
      let posibles = 0, libres = 0;
      tramos.forEach(([a, b]) => {
        const ini = enZona(fecha, a, ZONA).getTime(), fin = enZona(fecha, b, ZONA).getTime();
        for (let t = ini; t + dur <= fin; t += paso) {
          if (t < minimo) continue;
          posibles++;
          const e = t + dur;
          if (!ocup.some((o) => t < o[1] + margen && e + margen > o[0])) { huecos.push(new Date(t).toISOString()); libres++; }
        }
      });
      if (posibles && !libres) completos.push(fecha);
    }
    return { huecos: [...new Set(huecos)].sort(), completos, peticion };
  }
  const huecosDemo = (s) => diasDemo(s).huecos;
  const caducadaDemo = (e) => e.estado === "sinconfirmar" && e.caduca && Date.parse(e.caduca) < Date.now();
  const hex = (n) => Array.from({ length: n }, () => "0123456789abcdef"[Math.floor(Math.random() * 16)]).join("");

  const TITULO_TIPO = { individual: "", pack3: " (sesión 1/3)", pack5: " (sesión 1/5)", pack: " (sesión ?/?)", equipo: "" };
  const NOMBRE_TIPO = { individual: "Sesión individual (15 €)", pack3: "Pack 3 sesiones (40 €)", pack5: "Pack 5 sesiones (60 €)", pack: "Siguiente sesión de mi pack", equipo: "Sesión de equipo (desde 25 €)" };
  const FRANJA = { manana: "mañana", tarde: "tarde", igual: "cualquier hora" };

  async function falso(metodo, d) {
    await new Promise((r) => setTimeout(r, 350));
    const s = estadoDemo();
    const buscar = (id) => {
      const e = s.eventos.find((x) => x.id === id);
      if (!e) throw new Error("no-existe");
      return e;
    };
    const esperaDe = (inicio) => {
      const f = partes(new Date(inicio), ZONA).fecha;
      return s.eventos.filter((x) => x.estado === "espera" && partes(new Date(x.inicio), ZONA).fecha === f).map((x) => ({ nombre: x.nombre, discord: x.discord }));
    };
    switch (d.a) {
      case "huecos":
        return Object.assign({ ok: true, zona: ZONA, duracion: s.config.duracion }, diasDemo(s));
      case "solicitar": {
        // Una reserva nueva sustituye a la que ese correo tuviera sin confirmar.
        s.eventos = s.eventos.filter((e) => !(e.estado === "sinconfirmar" && (e.email || "").toLowerCase() === d.email.toLowerCase()));
        if (!huecosDemo(s).includes(new Date(d.inicio).toISOString())) throw new Error("ocupado");
        if (s.eventos.filter((e) => e.estado === "sinconfirmar" && !caducadaDemo(e)).length >= 5) throw new Error("saturado");
        const ini = new Date(d.inicio);
        // Como el script: queda «sin confirmar» 10 min y el código va por correo (aquí siempre 123456).
        const ref = d.ref || hex(16), caduca = new Date(Date.now() + 10 * 60000).toISOString();
        s.eventos.push({
          id: uid(), cal: "coaching", coaching: true, estado: "sinconfirmar", ref, clave: hex(32), codigo: "123456", caduca,
          titulo: `🔒 Sin confirmar · ${d.nombre} (${NOMBRE_TIPO[d.tipo] || NOMBRE_TIPO.individual})`,
          inicio: ini.toISOString(), fin: new Date(ini.getTime() + s.config.duracion * 60000).toISOString(),
          tipo: d.tipo, nombre: d.nombre, discord: d.discord, email: d.email, riot: d.riot, servidor: d.servidor, rol: d.rol, objetivo: d.objetivo, idioma: d.idioma
        });
        guardarDemo(s);
        return { ok: true, ref, caduca, demoCodigo: "123456" };
      }
      case "confirmar":
      case "reenviar":
      case "anular":
      case "estado": {
        const e = s.eventos.find((x) => (d.clave ? x.clave === d.clave : x.ref === d.ref));
        if (d.a === "anular") { if (e && e.estado === "sinconfirmar") { s.eventos = s.eventos.filter((x) => x !== e); guardarDemo(s); } return { ok: true }; }
        if (!e || caducadaDemo(e)) { if (e) { s.eventos = s.eventos.filter((x) => x !== e); guardarDemo(s); } throw new Error("caducada"); }
        const res = { ok: true, estado: e.estado, nombre: e.nombre, inicio: e.inicio, tipo: e.tipo };
        if (d.a === "estado") return Object.assign(res, { caduca: e.caduca, demoCodigo: e.codigo });
        if (e.estado !== "sinconfirmar") return Object.assign(res, { ya: true });
        if (d.a === "reenviar") return { ok: true };
        if (!d.clave && String(d.codigo) !== e.codigo) throw new Error("codigo");
        Object.assign(e, { estado: "pendiente", titulo: `⏳ Solicitud · ${e.nombre} (${NOMBRE_TIPO[e.tipo] || NOMBRE_TIPO.individual})` });
        delete e.codigo; delete e.caduca;
        guardarDemo(s);
        return Object.assign(res, { estado: "pendiente" });
      }
      case "consulta":
      case "espera": {
        const dias = diasDemo(s);
        if (!(d.a === "consulta" ? dias.peticion : dias.completos).includes(d.fecha)) throw new Error("fecha");
        const franja = FRANJA[d.franja] ? d.franja : "igual";
        s.eventos.push({
          id: uid(), cal: "coaching", coaching: true, diaEntero: true, estado: d.a,
          titulo: d.a === "consulta" ? `❔ Consulta · ${d.nombre} (${FRANJA[franja]})` : `⌛ Lista de espera · ${d.nombre}`,
          inicio: enZona(d.fecha, "00:00", ZONA).toISOString(), fin: enZona(sumarDias(d.fecha, 1), "00:00", ZONA).toISOString(),
          franja: d.a === "consulta" ? franja : "", tipo: d.tipo, nombre: d.nombre, discord: d.discord, email: d.email, riot: d.riot,
          servidor: d.servidor, rol: d.rol, objetivo: d.objetivo, idioma: d.idioma
        });
        guardarDemo(s);
        return { ok: true };
      }
      case "ping":
        return { ok: true };
      case "equipo":
        if (!d.nombre || !d.discord) throw new Error("faltan");
        s.equipos = s.equipos || [];
        s.equipos.unshift({ id: "eq_" + Date.now() + "_1", recibido: new Date().toISOString(), nombre: d.nombre, discord: d.discord, email: d.email,
          equipo: d.equipo || "", formato: d.formato || "", elo: d.elo || "", disponibilidad: d.disponibilidad || "", objetivo: d.objetivo || "", idioma: d.idioma });
        guardarDemo(s);
        return { ok: true };
      case "revision":
        if (!d.nombre || !d.discord || !d.riot) throw new Error("faltan");
        s.equipos = s.equipos || [];
        s.equipos.unshift({ id: "eq_" + Date.now() + "_1", tipo: "revision", recibido: new Date().toISOString(), nombre: d.nombre, discord: d.discord, email: d.email,
          riot: d.riot, partida: d.partida || "", rol: d.rol || "", objetivo: d.objetivo || "", idioma: d.idioma });
        guardarDemo(s);
        return { ok: true };
      case "login":
        return { ok: true };
      case "semana": {
        const desde = Date.parse(d.desde), hasta = Date.parse(d.hasta);
        const hoy0 = enZona(partes(new Date(), ZONA).fecha, "00:00", ZONA).getTime();
        return {
          ok: true, zona: ZONA, config: s.config, huecos: huecosDemo(s),
          eventos: s.eventos.filter((e) => Date.parse(e.fin) > desde && Date.parse(e.inicio) < hasta && !caducadaDemo(e))
            .map((e) => { const o = Object.assign({}, e); delete o.codigo; delete o.clave; delete o.ref; return o; }),
          pendientes: s.eventos.filter((e) => e.estado === "pendiente" && Date.parse(e.inicio) > Date.now()),
          consultas: s.eventos.filter((e) => (e.estado === "consulta" || e.estado === "espera") && Date.parse(e.inicio) >= hoy0),
          equipos: s.equipos || []
        };
      }
      case "aprobar": {
        const e = buscar(d.id);
        e.estado = "confirmada";
        e.titulo = d.titulo || `Coaching · ${e.nombre}${TITULO_TIPO[e.tipo] || ""}`;
        guardarDemo(s);
        return { ok: true };
      }
      case "rechazar":
      case "cancelar": {
        const e = buscar(d.id);
        s.eventos = s.eventos.filter((x) => x.id !== d.id);
        guardarDemo(s);
        return { ok: true, espera: esperaDe(e.inicio) };
      }
      case "mover": {
        const e = buscar(d.id);
        const antes = e.inicio;
        e.inicio = new Date(d.inicio).toISOString();
        e.fin = new Date(d.fin).toISOString();
        if (e.recordado && e.recordado !== "no-hacia-falta") delete e.recordado;
        guardarDemo(s);
        return { ok: true, espera: partes(new Date(antes), ZONA).fecha !== partes(new Date(e.inicio), ZONA).fecha ? esperaDe(antes) : [] };
      }
      case "historial":
        return { ok: true, sesiones: s.eventos.filter((e) => e.coaching && !e.diaEntero && (e.estado === "confirmada" || e.estado === "pendiente")) };
      case "titulo":
      case "editar": {
        const e = buscar(d.id);
        ["titulo", "nombre", "discord", "email"].forEach((k) => {
          if (d[k] === undefined) return;
          if (d[k]) e[k] = String(d[k]); else if (k !== "titulo" && k !== "nombre") delete e[k];
        });
        guardarDemo(s);
        return Object.assign({ ok: true }, e);
      }
      case "pagado": {
        const e = buscar(d.id);
        if (d.pagado) e.pagado = String(d.pagado); else delete e.pagado;
        guardarDemo(s);
        return { ok: true, pagado: e.pagado || "" };
      }
      case "quitar": {
        if (String(d.id).startsWith("eq_")) { s.equipos = (s.equipos || []).filter((x) => x.id !== d.id); guardarDemo(s); return { ok: true }; }
        const e = buscar(d.id);
        if (e.estado !== "consulta" && e.estado !== "espera") throw new Error("no-es-consulta");
        s.eventos = s.eventos.filter((x) => x.id !== d.id);
        guardarDemo(s);
        return { ok: true };
      }
      case "asignar":
        s.eventos.push({ id: uid(), cal: "coaching", coaching: true, estado: "confirmada", titulo: d.titulo || `Coaching · ${d.nombre}`,
          inicio: new Date(d.inicio).toISOString(), fin: new Date(d.fin).toISOString(), nombre: d.nombre, discord: d.discord, email: d.email, riot: d.riot });
        if (d.quitar) s.equipos = (s.equipos || []).filter((x) => x.id !== d.quitar);
        if (d.quitar) s.eventos = s.eventos.filter((x) => !(x.id === d.quitar && (x.estado === "consulta" || x.estado === "espera")));
        guardarDemo(s);
        return { ok: true };
      case "config":
        s.config = Object.assign({}, s.config, d.config);
        guardarDemo(s);
        return { ok: true, config: s.config };
      case "calendarios":
        return { ok: true, calendarios: [{ id: "coaching", nombre: "COACHING GRX" }, { id: "principal", nombre: "Principal (demo)" }, { id: "lol", nombre: "LOL" }, { id: "examenes", nombre: "Examenes" }] };
    }
    throw new Error("accion");
  }

  window.GRXReservas = {
    demo,
    ZONA,
    partes,
    enZona,
    sumarDias,
    dowDeFecha,
    lunesDe,
    horarioDe,
    get: (a) => (demo ? falso("GET", { a }) : real("GET", { a })),
    post: (datos) => (demo ? falso("POST", datos) : real("POST", datos)),
    reiniciarDemo: () => { try { localStorage.removeItem(DEMO_KEY); } catch (e) {} }
  };
})();
