/* «Próximo hueco» encima de los packs: sale de la agenda real (la misma lista que /reservar/).
   Si no hay huecos o la agenda no contesta, no se muestra nada. */
(function () {
  "use strict";
  const caja = document.getElementById("huecosLibres");
  const api = (window.GRX_RESERVAS || {}).api;
  if (!caja || !api) return;

  const TXT = {
    es: { loc: "es-ES", prox: "Próximo hueco libre:", uno: "queda 1 hueco en los próximos 7 días", mas: "quedan {n} huecos en los próximos 7 días" },
    en: { loc: "en-GB", prox: "Next free slot:", uno: "1 slot left in the next 7 days", mas: "{n} slots left in the next 7 days" }
  };
  let huecos = [], duracion = 60;

  /** Las horas de inicio se pisan entre sí: cuenta las sesiones que caben de verdad. */
  function caben(lista) {
    let fin = 0, n = 0;
    lista.forEach((d) => { if (+d >= fin) { n++; fin = +d + duracion * 60000; } });
    return n;
  }

  function pintar() {
    if (!huecos.length) return;
    const x = TXT[document.documentElement.lang === "en" ? "en" : "es"];
    const d = huecos[0];
    const dia = new Intl.DateTimeFormat(x.loc, { weekday: "long", day: "numeric", month: "long" }).format(d);
    const hora = new Intl.DateTimeFormat(x.loc, { hour: "2-digit", minute: "2-digit" }).format(d);
    const n = caben(huecos.filter((h) => +h < Date.now() + 7 * 86400000));
    caja.textContent = x.prox + " ";
    const b = document.createElement("strong");
    b.textContent = `${dia} · ${hora}`;
    caja.append(b, n ? ` · ${n === 1 ? x.uno : x.mas.replace("{n}", n)}` : "");
    caja.hidden = false;
  }

  async function cargar() {
    try {
      const r = await (await fetch(api + "?a=huecos")).json();
      if (!r.ok) return;
      duracion = r.duracion || duracion;
      huecos = (r.huecos || []).map((h) => new Date(h)).filter((d) => +d > Date.now()).sort((a, b) => a - b);
      pintar();
    } catch (e) {}
  }

  // Solo se pregunta a la agenda cuando el visitante se acerca a los packs.
  const packs = document.getElementById("packs");
  if (packs && typeof IntersectionObserver === "function") {
    const ob = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { ob.disconnect(); cargar(); } }, { rootMargin: "1200px 0px" });
    ob.observe(packs);
  } else cargar();
  new MutationObserver(pintar).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
})();
