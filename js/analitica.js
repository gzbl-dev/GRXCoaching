/* Visitas con Cloudflare Web Analytics: gratis y sin cookies.
   El token es público, no es una contraseña. Vacío = no se mide nada.
   Dónde sale: dash.cloudflare.com → Web Analytics → grx.coach → Manage site. */
(function () {
  "use strict";
  const TOKEN = "136ecca6d8c645eabb4963be49da1727";
  if (!TOKEN || !/(^|\.)grx\.coach$/.test(location.hostname)) return; // en local no cuenta
  const s = document.createElement("script");
  s.type = "module"; // así lo pide Cloudflare; no frena la carga
  s.src = "https://static.cloudflareinsights.com/beacon.min.js";
  s.setAttribute("data-cf-beacon", JSON.stringify({ token: TOKEN }));
  document.head.appendChild(s);
})();
