/* GRX · pagos de la agenda.
   Lee la hoja «Coaching Ingresos» de tu Excel de finanzas EN ESTE NAVEGADOR: el archivo no se sube a
   ningún sitio (ni a Google ni al repo). Se cruzan los cobros con las sesiones por el nick entre
   paréntesis («FRANCISCO S. R. (kikosioke)») y por el importe: 60 € = pack 5, 40 € = pack 3, 15 € = suelta.
   En Chrome/Edge se recuerda el archivo y basta con «Actualizar»; en otros navegadores se elige cada vez. */
(function () {
  "use strict";
  const HOJA = /coaching\s*ingresos/i;
  const CACHE = "grx-agenda-pagos";
  const DB = "grx-agenda", STORE = "archivos", CLAVE = "excel";
  const DIA = 86400000;

  /* ---------- .xlsx = zip con XML dentro ---------- */
  async function inflar(bytes) {
    const flujo = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
    return new Uint8Array(await new Response(flujo).arrayBuffer());
  }

  function abrirZip(buf) {
    const v = new DataView(buf), u8 = new Uint8Array(buf), dec = new TextDecoder();
    let fin = -1;
    for (let i = buf.byteLength - 22; i >= Math.max(0, buf.byteLength - 65557); i--) {
      if (v.getUint32(i, true) === 0x06054b50) { fin = i; break; }
    }
    if (fin < 0) throw new Error("Ese archivo no es un .xlsx");
    const total = v.getUint16(fin + 10, true);
    let p = v.getUint32(fin + 16, true);
    const archivos = {};
    for (let k = 0; k < total && v.getUint32(p, true) === 0x02014b50; k++) {
      const nl = v.getUint16(p + 28, true), el = v.getUint16(p + 30, true), cl = v.getUint16(p + 32, true);
      archivos[dec.decode(u8.subarray(p + 46, p + 46 + nl))] = {
        metodo: v.getUint16(p + 10, true), tam: v.getUint32(p + 20, true), off: v.getUint32(p + 42, true)
      };
      p += 46 + nl + el + cl;
    }
    return async (nombre) => {
      const f = archivos[nombre.replace(/^\//, "")];
      if (!f) return null;
      const ini = f.off + 30 + v.getUint16(f.off + 26, true) + v.getUint16(f.off + 28, true);
      const datos = u8.subarray(ini, ini + f.tam);
      if (f.metodo === 0) return dec.decode(datos);
      if (f.metodo === 8) return dec.decode(await inflar(datos));
      throw new Error("Compresión del .xlsx no soportada");
    };
  }

  const xml = (t) => new DOMParser().parseFromString(t, "application/xml");
  const etiquetas = (el, n) => [...el.getElementsByTagNameNS("*", n)];
  const RELS = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";

  function columna(ref) {
    let n = 0;
    for (const ch of ref.replace(/\d+$/, "")) n = n * 26 + ch.charCodeAt(0) - 64;
    return n - 1;
  }

  /** Filas de la hoja «Coaching Ingresos» como arrays de valores. */
  async function leerHoja(buf) {
    const leer = abrirZip(buf);
    const libro = xml(await leer("xl/workbook.xml") || "");
    const hoja = etiquetas(libro, "sheet").find((s) => HOJA.test(s.getAttribute("name") || ""));
    if (!hoja) throw new Error("No encuentro la hoja «Coaching Ingresos» en ese Excel");
    const rid = hoja.getAttributeNS(RELS, "id") || hoja.getAttribute("r:id");
    const rels = xml(await leer("xl/_rels/workbook.xml.rels") || "");
    const rel = etiquetas(rels, "Relationship").find((r) => r.getAttribute("Id") === rid);
    if (!rel) throw new Error("El Excel está dañado (no encuentro la hoja)");
    let ruta = rel.getAttribute("Target");
    ruta = ruta.startsWith("/") ? ruta.slice(1) : "xl/" + ruta;

    const textos = [];
    const sst = await leer("xl/sharedStrings.xml");
    if (sst) etiquetas(xml(sst), "si").forEach((si) => {
      textos.push(etiquetas(si, "t").filter((t) => t.parentNode.localName !== "rPh").map((t) => t.textContent).join(""));
    });

    const filas = [];
    etiquetas(xml(await leer(ruta) || ""), "row").forEach((row) => {
      const fila = [];
      etiquetas(row, "c").forEach((c) => {
        const tipo = c.getAttribute("t"), vEl = etiquetas(c, "v")[0], v = vEl ? vEl.textContent : "";
        let valor;
        if (tipo === "s") valor = textos[Number(v)] || "";
        else if (tipo === "inlineStr") valor = etiquetas(c, "t").map((t) => t.textContent).join("");
        else if (tipo === "str" || tipo === "e") valor = v;
        else if (tipo === "b") valor = v === "1";
        else valor = v === "" ? "" : Number(v);
        fila[columna(c.getAttribute("r") || "A1")] = valor;
      });
      filas.push(fila);
    });
    return filas;
  }

  /** Fecha de Excel (número de serie o «16/12/2026») → «2026-12-16». */
  function fechaIso(v) {
    if (typeof v === "number" && v > 20000) return new Date(Math.round((v - 25569) * DIA)).toISOString().slice(0, 10);
    const m = String(v || "").match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4})/);
    if (m) return `${m[3].length === 2 ? "20" + m[3] : m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}`;
    const iso = String(v || "").match(/^\d{4}-\d\d-\d\d/);
    return iso ? iso[0] : "";
  }

  function cobros(filas) {
    const ih = filas.findIndex((f) => f && f.some((x) => /^fecha$/i.test(String(x || "").trim())));
    if (ih < 0) throw new Error("La hoja «Coaching Ingresos» no tiene la columna «Fecha»");
    const cab = filas[ih].map((x) => String(x || "").toLowerCase());
    const col = (re) => cab.findIndex((x) => re.test(x));
    const c = { fecha: col(/^fecha/), cliente: col(/cliente|concepto/), importe: col(/importe/), metodo: col(/m[eé]todo/), notas: col(/nota/), cat: col(/categor/) };
    if (c.cliente < 0 || c.importe < 0) throw new Error("Faltan las columnas «Cliente» o «Importe»");
    return filas.slice(ih + 1).map((f) => f && {
      fecha: fechaIso(f[c.fecha]), cliente: String(f[c.cliente] || "").trim(), importe: Number(f[c.importe]) || 0,
      metodo: c.metodo >= 0 ? String(f[c.metodo] || "") : "", notas: c.notas >= 0 ? String(f[c.notas] || "") : "",
      categoria: c.cat >= 0 ? String(f[c.cat] || "") : ""
    }).filter((x) => x && x.cliente && x.importe > 0 && x.fecha);
  }

  /* ---------- archivo recordado (Chrome/Edge) ---------- */
  function db() {
    return new Promise((ok, mal) => {
      const r = indexedDB.open(DB, 1);
      r.onupgradeneeded = () => r.result.createObjectStore(STORE);
      r.onsuccess = () => ok(r.result);
      r.onerror = () => mal(r.error);
    });
  }
  async function guardarHandle(h) {
    try {
      const d = await db();
      await new Promise((ok) => { const t = d.transaction(STORE, "readwrite"); t.objectStore(STORE).put(h, CLAVE); t.oncomplete = ok; t.onerror = ok; });
    } catch (e) {}
  }
  async function handleGuardado() {
    try {
      const d = await db();
      return await new Promise((ok) => { const r = d.transaction(STORE).objectStore(STORE).get(CLAVE); r.onsuccess = () => ok(r.result || null); r.onerror = () => ok(null); });
    } catch (e) { return null; }
  }

  let datos = (() => { try { return JSON.parse(localStorage.getItem(CACHE)) || null; } catch (e) { return null; } })();

  async function procesar(file) {
    const lista = cobros(await leerHoja(await file.arrayBuffer()));
    datos = { archivo: file.name, modificado: file.lastModified, leido: Date.now(), cobros: lista };
    try { localStorage.setItem(CACHE, JSON.stringify(datos)); } catch (e) {}
    return datos;
  }

  function elegirConInput() {
    return new Promise((ok, mal) => {
      const i = document.createElement("input");
      i.type = "file";
      i.accept = ".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
      i.addEventListener("change", () => (i.files[0] ? ok(i.files[0]) : mal(new Error("cancelado"))));
      i.click();
    });
  }

  /** Abre el selector de archivo. */
  async function elegir() {
    if (window.showOpenFilePicker) {
      let h;
      try {
        [h] = await window.showOpenFilePicker({ id: "grx-finanzas", types: [{ description: "Excel", accept: { "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": [".xlsx"] } }] });
      } catch (e) { throw new Error("cancelado"); }
      await guardarHandle(h);
      return procesar(await h.getFile());
    }
    return procesar(await elegirConInput());
  }

  /** Vuelve a leer el archivo recordado. pedir = true solo tras un clic (el navegador puede pedir permiso). */
  async function releer(pedir) {
    const h = await handleGuardado();
    if (!h) { if (pedir) return elegir(); return null; }
    let p = await h.queryPermission({ mode: "read" });
    if (p !== "granted" && pedir) p = await h.requestPermission({ mode: "read" });
    if (p !== "granted") return null;
    return procesar(await h.getFile());
  }

  function olvidar() {
    datos = null;
    try { localStorage.removeItem(CACHE); } catch (e) {}
    db().then((d) => d.transaction(STORE, "readwrite").objectStore(STORE).delete(CLAVE)).catch(() => {});
  }

  /* ---------- cruzar cobros con sesiones ---------- */
  const norm = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "");

  function clavesCliente(c) {
    const ks = new Set();
    (c.match(/\(([^)]+)\)/g) || []).forEach((x) => { const k = norm(x); if (k.length >= 3) ks.add(k); });
    const fuera = norm(c.replace(/\([^)]*\)/g, " ").replace(/->/g, " "));
    if (fuera.length >= 3) ks.add(fuera);
    return [...ks];
  }

  function nickDeTitulo(t) {
    return String(t || "").replace(/^✓\s*/, "").replace(/^Coaching( equipo)?\s*·\s*/i, "").replace(/\s*\(.*$/, "").trim();
  }

  function clavesEvento(e) {
    return [e.nombre, e.discord, nickDeTitulo(e.titulo), String(e.riot || "").split("#")[0]]
      .map(norm).filter((k, i, a) => k.length >= 3 && a.indexOf(k) === i);
  }

  // Igual, o uno empieza por el otro con 6+ letras («kikosioke» / «kikosioke2»). Contener sin más daba
  // falsos positivos («PorPaypal» casaba con la fila «PAYPAL»).
  const coincide = (a, b) => a.some((x) => b.some((y) => x === y || (Math.min(x.length, y.length) >= 6 && (x.startsWith(y) || y.startsWith(x)))));

  /** Sesiones que cubre un cobro. */
  function sesiones_(p) {
    const n = p.notas.match(/pack\s*(\d+)/i);
    if (n) return Number(n[1]);
    if (/suelta|individual/i.test(p.notas)) return 1;
    return p.importe === 60 ? 5 : p.importe === 40 ? 3 : 1;
  }

  function sesionDe(e) {
    const m = String(e.titulo || "").match(/sesi[oó]n\s*(\d+)\s*(?:\/\s*(\d+))?/i);
    const de = m && m[2] ? Number(m[2]) : e.tipo === "pack3" ? 3 : e.tipo === "pack5" ? 5 : null;
    return { n: m ? Number(m[1]) : null, de };
  }

  const fCorta = (iso) => { const [, m, d] = iso.split("-"); return `${Number(d)}/${Number(m)}`; };
  const euros = (n) => (Number.isInteger(n) ? n : n.toFixed(2).replace(".", ",")) + " €";

  /** Texto de la marca de pago que liga una sesión a un cobro: «Bizum 60 € · 13/12 · Real Juanma». */
  const marcaDe = (p, nick) => `${p.metodo || "Pago"} ${euros(p.importe)} · ${fCorta(p.fecha)} · ${nick}`.slice(0, 80);
  // «Bizum 60 € · 13/12 …» → { importe, d, m } (también las marcas antiguas, sin el nick al final).
  const marcaCobro = (v) => {
    const m = String(v || "").match(/(\d+(?:[.,]\d+)?)\s*€\s*·\s*(\d{1,2})\/(\d{1,2})/);
    return m ? { importe: Number(m[1].replace(",", ".")), d: Number(m[2]), m: Number(m[3]) } : null;
  };

  /**
   * Reparte los cobros entre las sesiones:
   *  1. Las sesiones con marca de un cobro («Bizum 60 € · 13/12 · Real Juanma», elegida en el desplegable
   *     de la ficha) van a ese cobro aunque el nick no coincida. «Sin pagar» y «Pagada (fuera del Excel)»
   *     no gastan ninguno.
   *  2. El resto, por nick y por orden: cada sesión gasta una del cobro más antiguo que aún tenga,
   *     siempre que el cobro no sea de más de 7 días después de la sesión.
   *  3. El título manda en el número: si dice «sesión 2/5», es la 2.ª aunque la 1.ª no esté en el
   *     calendario o lleve otro nick, y el pack cuenta 2 usadas (le quedan 3).
   * sesiones: [{ id, inicio, titulo, nombre, discord, riot, tipo, pagado }] de todas las semanas.
   * Devuelve { porSesion: Map(id → info), bolsas: [{ cliente, nick, pago, de, usadas, quedan, marca, ids }], sinCobro }.
   * info: { estado: "cuadra" | "revisar" | "nada", texto, k, de, quedan, pago, nota, cliente, marca, marcada }
   */
  function cuadrar(sesiones) {
    const porSesion = new Map(), bolsas = [];
    if (!datos) return { porSesion, bolsas, sinCobro: [] };
    const lista = sesiones.slice().sort((a, b) => a.inicio.localeCompare(b.inicio))
      .map((e) => ({ e, ks: clavesEvento(e), fecha: e.inicio.slice(0, 10) }));
    const clientes = new Map();
    // Solo cobros de coaching (fuera «IE University» y demás categorías).
    datos.cobros.filter((p) => !p.categoria || /coaching/i.test(p.categoria)).forEach((p) => {
      if (!clientes.has(p.cliente)) clientes.set(p.cliente, []);
      clientes.get(p.cliente).push(Object.assign({ sesiones: sesiones_(p) }, p));
    });
    const porCliente = new Map(), todas = [];
    clientes.forEach((pagos, cliente) => {
      const nick = nickCliente(cliente), ks = clavesCliente(cliente);
      const bs = pagos.sort((a, b) => a.fecha.localeCompare(b.fecha))
        .map((p) => ({ cliente, nick, ks, pago: p, de: p.sesiones, ids: [], marca: marcaDe(p, nick) }));
      porCliente.set(cliente, bs);
      todas.push(...bs);
    });
    // Usadas de un cobro: las sesiones que tiene o el número más alto que diga un título, lo que sea mayor.
    const usadas = (b) => b.ids.reduce((m, x) => {
      const s = sesionDe(x.e);
      return Math.max(m, s.n && (!s.de || s.de === b.de) ? s.n : 0);
    }, b.ids.length);

    // 1) Tu marca manda.
    lista.forEach((x) => {
      if (x.e.pagado === "no") { porSesion.set(x.e.id, { no: true, x }); return; }
      if (x.e.pagado === "si") { porSesion.set(x.e.id, { fuera: true, x }); return; }
      const mc = marcaCobro(x.e.pagado);
      if (!mc) return;
      const cand = todas.filter((b) => b.pago.importe === mc.importe &&
        Number(b.pago.fecha.slice(8)) === mc.d && Number(b.pago.fecha.slice(5, 7)) === mc.m);
      if (!cand.length) return;
      const nm = norm(x.e.pagado);
      const b = cand.find((b) => nm.endsWith(norm(b.nick))) || cand.find((b) => coincide(x.ks, b.ks)) ||
        cand.find((b) => usadas(b) < b.de) || cand[0];
      b.ids.push(x);
      porSesion.set(x.e.id, { b, x, marcada: true });
    });

    // 2) Por nick, en orden.
    porCliente.forEach((bs, cliente) => {
      const suyas = lista.filter((x) => !porSesion.has(x.e.id) && coincide(x.ks, bs[0].ks));
      suyas.forEach((x) => {
        const t = Date.parse(x.fecha);
        const b = bs.find((b) => usadas(b) < b.de && Date.parse(b.pago.fecha) - t <= 7 * DIA);
        if (b) { b.ids.push(x); porSesion.set(x.e.id, { b, x }); }
        else porSesion.set(x.e.id, { b: null, x, cliente, ultimo: bs[bs.length - 1] });
      });
    });

    // 3) Numerar: el título manda; las que no dicen nada siguen a la anterior.
    todas.forEach((b) => {
      b.ids.sort((p, q) => p.e.inicio.localeCompare(q.e.inicio));
      let k = 0;
      b.ids.forEach((x) => {
        const s = sesionDe(x.e);
        k = s.n && (!s.de || s.de === b.de) ? s.n : k + 1;
        porSesion.get(x.e.id).k = k;
      });
      b.usadas = Math.min(usadas(b), b.de);
      bolsas.push({ cliente: b.cliente, nick: b.nick, pago: b.pago, de: b.de, usadas: b.usadas, quedan: b.de - b.usadas,
                    marca: b.marca, ids: b.ids.map((x) => x.e.id) });
    });

    // Textos, ya con todo repartido (para saber cuántas le quedan).
    porSesion.forEach((r, id) => {
      const s = sesionDe(r.x.e);
      if (r.no) {
        porSesion.set(id, { estado: "revisar", texto: "La marcaste sin pagar: no gasta ningún cobro del Excel." });
      } else if (r.fuera) {
        porSesion.set(id, { estado: "nada", texto: "Pagada por otra vía: no gasta ningún cobro del Excel." });
      } else if (r.b) {
        const p = r.b.pago, de = r.b.de, k = r.k, quedan = de - r.b.usadas;
        const ojo = s.n && s.de && s.de !== de ? ` Ojo: el título dice ${s.n}/${s.de} y el cobro es de ${de}.` : "";
        porSesion.set(id, {
          estado: "cuadra", k, de, quedan, pago: p, cliente: r.b.cliente, marca: r.b.marca, marcada: !!r.marcada,
          ultima: de > 1 && k >= de,
          titOk: de > 1 ? s.n === k && s.de === de : !s.n,
          nota: `${p.metodo || "Pago"} ${euros(p.importe)} · ${fCorta(p.fecha)}${de > 1 ? ` · ${k}/${de}` : ""}`,
          texto: de > 1
            ? `${k}ª de ${de} del pack (${desc(p)}). ${quedan > 0 ? `Le quedan ${quedan}.` : "Con esta lo termina."}${ojo}`
            : `Sesión suelta: ${desc(p)}.${ojo}`
        });
      } else {
        const u = r.ultimo;
        porSesion.set(id, u ? {
          estado: "revisar", pago: u.pago, cliente: r.cliente,
          texto: `Sus cobros ya cubren otras sesiones. Último: ${desc(u.pago)}, ${u.usadas} de ${u.de} usadas.`
        } : { estado: "nada", texto: "No hay ningún cobro suyo en el Excel." });
      }
    });
    // Sesiones sin ningún cobro de esa persona, y agrupadas por nick (casi siempre es un nick escrito distinto).
    const grupos = new Map();
    lista.forEach((x) => {
      const nick = x.e.nombre || nickDeTitulo(x.e.titulo) || "?";
      if (!porSesion.has(x.e.id)) porSesion.set(x.e.id, { estado: "nada", texto: `No hay ningún cobro de ${nick} en el Excel.` });
      if (porSesion.get(x.e.id).estado !== "nada" || x.e.pagado) return; // marcada a mano = cobrada por otra vía
      const k = norm(nick);
      if (!grupos.has(k)) grupos.set(k, { nick, n: 0, ultima: "" });
      const g = grupos.get(k);
      g.n++;
      if (x.e.inicio > g.ultima) g.ultima = x.e.inicio;
    });
    const sinCobro = [...grupos.values()].sort((a, b) => b.ultima.localeCompare(a.ultima));
    return { porSesion, bolsas, sinCobro };
  }
  /** «FRANCISCO S. R. (kikosioke)» → «kikosioke»; «A (Toyejo) -> (Ludi)» → «Ludi»; sin paréntesis, el texto tal cual. */
  function nickCliente(c) {
    const m = c.match(/\(([^)]+)\)/g);
    return m ? m[m.length - 1].slice(1, -1).trim() : c.trim();
  }
  const desc = (p) => `${p.metodo || "Pago"} de ${euros(p.importe)} el ${fCorta(p.fecha)}`;

  window.GRXPagos = {
    get datos() { return datos; },
    recuerda: !!window.showOpenFilePicker,
    elegir, releer, olvidar, cuadrar, euros, fCorta,
    nick: (e) => nickDeTitulo(e.titulo),
    sesionDe, marcaCobro,
    /** El título con el número de sesión puesto: «Coaching · X (sesión 3/5)». */
    tituloCon: (t, k, de) => String(t || "").replace(/^✓\s*/, "").replace(/\s*\(sesi[oó]n[^)]*\)/i, "") + (de > 1 ? ` (sesión ${k}/${de})` : "")
  };
})();
