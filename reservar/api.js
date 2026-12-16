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
  const DEMO_KEY = "grx-reservas-demo-v1";

  function estadoDemo() {
    try {
      const s = JSON.parse(localStorage.getItem(DEMO_KEY));
      if (s && s.config) return s;
    } catch (e) {}
    const hoy = partes(new Date(), ZONA).fecha;
    const ev = (dias, hora, mins, extra) => {
      const ini = enZona(sumarDias(hoy, dias), hora, ZONA);
      return Object.assign({ id: "d" + Math.random().toString(36).slice(2, 9), cal: "coaching", coaching: true,
        inicio: ini.toISOString(), fin: new Date(ini.getTime() + mins * 60000).toISOString(), estado: "confirmada", descripcion: "" }, extra);
    };
    const s = {
      config: {
        duracion: 90, paso: 30, margen: 0, antelacionHoras: 12, diasVista: 21,
        semana: { 1: [["16:00", "22:00"]], 2: [["16:00", "22:00"]], 3: [["16:00", "22:00"]], 4: [["16:00", "22:00"]], 5: [["16:00", "21:00"]], 6: [["11:00", "14:00"]], 7: [] },
        bloqueos: [], ocupado: ["coaching", "principal"]
      },
      eventos: [
        ev(1, "17:00", 90, { titulo: "Coaching · Alumno demo (sesión 2/3)", nombre: "Alumno demo", discord: "alumno_demo", opgg: "https://op.gg/es/lol/summoners/euw/Demo-EUW" }),
        ev(2, "19:30", 90, { titulo: "Coaching · Otro alumno", nombre: "Otro alumno" }),
        ev(3, "16:00", 120, { cal: "principal", coaching: false, titulo: "Evento personal (demo)", estado: "ocupado" }),
        ev(4, "18:00", 90, {
          titulo: "⏳ Solicitud · Jugador demo (Pack 3 sesiones (40 €))", estado: "pendiente", tipo: "pack3",
          nombre: "Jugador demo", discord: "jugador_demo", email: "demo@ejemplo.com", riot: "Demo#EUW", servidor: "EUW",
          opgg: "https://op.gg/es/lol/summoners/euw/Demo-EUW", rol: "Jungla", objetivo: "Ejemplo: me pierdo en el mid game y no sé qué hacer después de la primera torre.", idioma: "es"
        })
      ]
    };
    guardarDemo(s);
    return s;
  }
  function guardarDemo(s) { try { localStorage.setItem(DEMO_KEY, JSON.stringify(s)); } catch (e) {} }

  function huecosDemo(s) {
    const c = s.config;
    const ahora = Date.now();
    const minimo = ahora + c.antelacionHoras * 3600e3;
    const dur = c.duracion * 60000, margen = c.margen * 60000, paso = c.paso * 60000;
    const ocup = s.eventos.filter((e) => !e.diaEntero && (e.coaching || c.ocupado.includes(e.cal)))
      .map((e) => [Date.parse(e.inicio), Date.parse(e.fin)]);
    const hoy = partes(new Date(ahora), ZONA).fecha;
    const out = [];
    for (let i = 0; i <= c.diasVista; i++) {
      const fecha = sumarDias(hoy, i);
      if (c.bloqueos.includes(fecha)) continue;
      (c.semana[dowDeFecha(fecha)] || []).forEach(([a, b]) => {
        const ini = enZona(fecha, a, ZONA).getTime(), fin = enZona(fecha, b, ZONA).getTime();
        for (let t = ini; t + dur <= fin; t += paso) {
          if (t < minimo) continue;
          const e = t + dur;
          if (!ocup.some((o) => t < o[1] + margen && e + margen > o[0])) out.push(new Date(t).toISOString());
        }
      });
    }
    return [...new Set(out)].sort();
  }

  const TITULO_TIPO = { individual: "", pack3: " (sesión 1/3)", pack5: " (sesión 1/5)", pack: " (sesión ?/?)", equipo: "" };
  const NOMBRE_TIPO = { individual: "Sesión individual (15 €)", pack3: "Pack 3 sesiones (40 €)", pack5: "Pack 5 sesiones (60 €)", pack: "Siguiente sesión de mi pack", equipo: "Sesión de equipo (desde 25 €)" };

  async function falso(metodo, d) {
    await new Promise((r) => setTimeout(r, 350));
    const s = estadoDemo();
    const buscar = (id) => {
      const e = s.eventos.find((x) => x.id === id);
      if (!e) throw new Error("no-existe");
      return e;
    };
    switch (d.a) {
      case "huecos":
        return { ok: true, zona: ZONA, duracion: s.config.duracion, huecos: huecosDemo(s) };
      case "solicitar": {
        if (!huecosDemo(s).includes(new Date(d.inicio).toISOString())) throw new Error("ocupado");
        const ini = new Date(d.inicio);
        s.eventos.push({
          id: "d" + Date.now(), cal: "coaching", coaching: true, estado: "pendiente",
          titulo: `⏳ Solicitud · ${d.nombre} (${NOMBRE_TIPO[d.tipo] || NOMBRE_TIPO.individual})`,
          inicio: ini.toISOString(), fin: new Date(ini.getTime() + s.config.duracion * 60000).toISOString(),
          tipo: d.tipo, nombre: d.nombre, discord: d.discord, email: d.email, riot: d.riot, servidor: d.servidor, rol: d.rol, objetivo: d.objetivo, idioma: d.idioma
        });
        guardarDemo(s);
        return { ok: true };
      }
      case "login":
        return { ok: true };
      case "semana": {
        const desde = Date.parse(d.desde), hasta = Date.parse(d.hasta);
        return {
          ok: true, zona: ZONA, config: s.config, huecos: huecosDemo(s),
          eventos: s.eventos.filter((e) => Date.parse(e.fin) > desde && Date.parse(e.inicio) < hasta),
          pendientes: s.eventos.filter((e) => e.estado === "pendiente" && Date.parse(e.inicio) > Date.now())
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
      case "cancelar":
        buscar(d.id);
        s.eventos = s.eventos.filter((x) => x.id !== d.id);
        guardarDemo(s);
        return { ok: true };
      case "asignar":
        s.eventos.push({ id: "d" + Date.now(), cal: "coaching", coaching: true, estado: "confirmada", titulo: d.titulo || `Coaching · ${d.nombre}`,
          inicio: new Date(d.inicio).toISOString(), fin: new Date(d.fin).toISOString(), nombre: d.nombre, discord: d.discord, email: d.email, riot: d.riot });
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
    get: (a) => (demo ? falso("GET", { a }) : real("GET", { a })),
    post: (datos) => (demo ? falso("POST", datos) : real("POST", datos)),
    reiniciarDemo: () => { try { localStorage.removeItem(DEMO_KEY); } catch (e) {} }
  };
})();
