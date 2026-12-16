/**
 * GRX · Reservas de coaching (backend en Google Apps Script)
 *
 * Usa el calendario de Google como base de datos:
 *   - Las solicitudes de los alumnos se crean en "COACHING GRX" como «⏳ Solicitud · Nombre»
 *     (bloquean el hueco mientras decides).
 *   - Al aprobarlas pasan a «Coaching · Nombre (sesión 1/3)», como las que ya apuntas a mano.
 *   - Los huecos libres = tu horario semanal − eventos de los calendarios marcados como "ocupado".
 *
 * Nada secreto vive en este archivo (el repo es público). La contraseña del panel está en
 * Propiedades del script → ADMIN_TOKEN. Opcional: DISCORD_WEBHOOK para avisarte por Discord.
 * Pasos de instalación en LEEME.md.
 */

var CAL_NOMBRE = 'COACHING GRX';
var ZONA = 'Europe/Madrid';
var WEB = 'https://grx.coach';
var DISCORD = 'https://discord.gg/baMFcSazEA';
var RECORDATORIO_HORAS = 5;  // aviso al alumno el mismo día, X horas antes (ver recordatorios())

var TIPOS = {
  individual: { es: 'Sesión individual (15 €)', en: 'Single session (€15)', titulo: '' },
  pack3:      { es: 'Pack 3 sesiones (40 €)',  en: '3-session pack (€40)', titulo: ' (sesión 1/3)' },
  pack5:      { es: 'Pack 5 sesiones (60 €)',  en: '5-session pack (€60)', titulo: ' (sesión 1/5)' },
  pack:       { es: 'Siguiente sesión de mi pack', en: 'Next session of my pack', titulo: ' (sesión ?/?)' },
  equipo:     { es: 'Sesión de equipo (desde 25 €)', en: 'Team session (from €25)', titulo: '', prefijo: 'Coaching equipo · ' }
};

var ROLES = ['Top', 'Jungla', 'Mid', 'ADC', 'Support', 'Varios'];

/* Configuración por defecto. El horario empieza vacío: lo rellenas desde el panel. */
var CONFIG_BASE = {
  duracion: 90,          // minutos que se bloquean por sesión
  paso: 30,              // cada cuántos minutos se ofrece una hora de inicio
  margen: 0,             // descanso mínimo entre sesiones
  antelacionHoras: 12,   // no se puede reservar con menos antelación
  diasVista: 21,         // cuántos días hacia delante se muestran
  semana: { '1': [], '2': [], '3': [], '4': [], '5': [], '6': [], '7': [] }, // 1 = lunes
  bloqueos: [],          // ['2026-12-24', ...] días sin coaching
  bajoPeticion: [],      // días de la semana sin horario que el alumno puede consultar (6 = sábado, 7 = domingo)
  ocupado: null          // ids de calendarios que bloquean huecos (null = COACHING GRX + principal)
};

/* ------------------------------------------------------------------ entrada */

function doGet(e) {
  var p = (e && e.parameter) || {};
  return responder_(function () {
    if (p.a === 'huecos') return huecosPublicos_();
    if (p.a === 'ping') return { ok: true };
    throw new Error('accion');
  });
}

function doPost(e) {
  return responder_(function () {
    var d = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    if (d.a === 'solicitar') return solicitar_(d);
    if (d.a === 'consulta') return interes_(d, 'consulta');
    if (d.a === 'espera') return interes_(d, 'espera');
    if (d.a === 'equipo') return equipo_(d);
    comprobarToken_(d.token);
    switch (d.a) {
      case 'semana':      return semana_(d);
      case 'aprobar':     return aprobar_(d);
      case 'rechazar':    return rechazar_(d);
      case 'asignar':     return asignar_(d);
      case 'cancelar':    return cancelar_(d);
      case 'quitar':      return quitar_(d);
      case 'config':      return guardarConfig_(d.config);
      case 'calendarios': return calendarios_();
      case 'login':       return { ok: true };
    }
    throw new Error('accion');
  });
}

function responder_(fn) {
  var out;
  try {
    out = fn();
  } catch (err) {
    out = { ok: false, error: String(err && err.message || err) };
  }
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}

function comprobarToken_(token) {
  var real = PropertiesService.getScriptProperties().getProperty('ADMIN_TOKEN');
  if (!real || !token || String(token) !== real) {
    Utilities.sleep(800);
    throw new Error('token');
  }
}

/* ------------------------------------------------------------------ config */

function config_() {
  var raw = PropertiesService.getScriptProperties().getProperty('CONFIG');
  var c = JSON.parse(JSON.stringify(CONFIG_BASE));
  if (raw) {
    var g = JSON.parse(raw);
    for (var k in g) c[k] = g[k];
  }
  if (!c.ocupado) c.ocupado = [cal_().getId(), CalendarApp.getDefaultCalendar().getId()];
  return c;
}

function guardarConfig_(nueva) {
  if (!nueva) throw new Error('config');
  var c = {};
  c.duracion = entero_(nueva.duracion, 30, 240, 90);
  c.paso = entero_(nueva.paso, 15, 120, 30);
  c.margen = entero_(nueva.margen, 0, 120, 0);
  c.antelacionHoras = entero_(nueva.antelacionHoras, 0, 24 * 14, 12);
  c.diasVista = entero_(nueva.diasVista, 1, 90, 21);
  c.semana = {};
  for (var dia = 1; dia <= 7; dia++) {
    var tramos = (nueva.semana && nueva.semana[dia]) || [];
    c.semana[dia] = tramos.filter(function (t) {
      return t && /^\d\d:\d\d$/.test(t[0]) && /^\d\d:\d\d$/.test(t[1]) && t[0] < t[1];
    }).map(function (t) { return [t[0], t[1]]; });
  }
  c.bloqueos = (nueva.bloqueos || []).filter(function (f) { return /^\d{4}-\d\d-\d\d$/.test(f); });
  c.bajoPeticion = (nueva.bajoPeticion || []).map(Number).filter(function (n, i, a) {
    return n >= 1 && n <= 7 && !c.semana[n].length && a.indexOf(n) === i;
  });
  c.ocupado = (nueva.ocupado || []).map(String);
  if (c.ocupado.indexOf(cal_().getId()) < 0) c.ocupado.unshift(cal_().getId());
  PropertiesService.getScriptProperties().setProperty('CONFIG', JSON.stringify(c));
  CacheService.getScriptCache().remove('huecos');
  return { ok: true, config: c };
}

function calendarios_() {
  var principal = CalendarApp.getDefaultCalendar().getId();
  return {
    ok: true,
    calendarios: CalendarApp.getAllCalendars().map(function (c) {
      return { id: c.getId(), nombre: c.getId() === principal ? 'Principal (' + c.getName() + ')' : c.getName() };
    })
  };
}

/* ------------------------------------------------------------------ huecos */

function cal_() {
  var cals = CalendarApp.getCalendarsByName(CAL_NOMBRE);
  if (!cals.length) throw new Error('No encuentro el calendario ' + CAL_NOMBRE);
  return cals[0];
}

/** Intervalos ocupados [ini, fin] en ms entre dos fechas. */
function ocupados_(c, desde, hasta) {
  var lista = [];
  c.ocupado.forEach(function (id) {
    var cal = CalendarApp.getCalendarById(id);
    if (!cal) return;
    cal.getEvents(desde, hasta).forEach(function (ev) {
      if (ev.isAllDayEvent()) return; // notas de día entero no bloquean
      try { if (ev.getMyStatus() === CalendarApp.GuestStatus.NO) return; } catch (x) {}
      lista.push([ev.getStartTime().getTime(), ev.getEndTime().getTime()]);
    });
  });
  return lista;
}

/**
 * Para los próximos días: horas de inicio libres, días completos (tenían horario pero ya no
 * cabe nada) y días «bajo petición» (sin horario, pero el alumno puede consultar).
 */
/**
 * Un día concreto: horas de inicio libres, cuántas había posibles y si es «bajo petición».
 * La usan calcularDias_ (toda la vista) y las comprobaciones al reservar (solo ese día), así la regla es la misma.
 */
function dia_(c, fecha, i, ocup, minimo) {
  var out = { huecos: [], posibles: 0, peticion: false };
  if (c.bloqueos.indexOf(fecha) >= 0) return out;
  var dow = Number(Utilities.formatDate(Utilities.parseDate(fecha + ' 12:00', ZONA, 'yyyy-MM-dd HH:mm'), ZONA, 'u')); // 1 = lunes … 7 = domingo
  var tramos = c.semana[dow] || [];
  if (!tramos.length) {
    out.peticion = i > 0 && (c.bajoPeticion || []).indexOf(dow) >= 0;
    return out;
  }
  var dur = c.duracion * 60000, margen = c.margen * 60000, paso = c.paso * 60000;
  tramos.forEach(function (t) {
    var ini = Utilities.parseDate(fecha + ' ' + t[0], ZONA, 'yyyy-MM-dd HH:mm').getTime();
    var fin = Utilities.parseDate(fecha + ' ' + t[1], ZONA, 'yyyy-MM-dd HH:mm').getTime();
    for (var s = ini; s + dur <= fin; s += paso) {
      if (s < minimo) continue;
      out.posibles++;
      var e = s + dur;
      var choca = ocup.some(function (o) { return s < o[1] + margen && e + margen > o[0]; });
      if (!choca) out.huecos.push(new Date(s).toISOString());
    }
  });
  return out;
}

/**
 * Para los próximos días: horas de inicio libres, días completos (tenían horario pero ya no
 * cabe nada) y días «bajo petición» (sin horario, pero el alumno puede consultar).
 */
function calcularDias_(c) {
  var ahora = Date.now();
  var minimo = ahora + c.antelacionHoras * 3600 * 1000;
  var ocup = ocupados_(c, new Date(ahora), new Date(ahora + (c.diasVista + 1) * 86400 * 1000));
  var huecos = [], completos = [], peticion = [], vistos = {};
  for (var i = 0; i <= c.diasVista; i++) {
    var fecha = Utilities.formatDate(new Date(ahora + i * 86400 * 1000), ZONA, 'yyyy-MM-dd');
    if (vistos[fecha]) continue;
    vistos[fecha] = true;
    var d = dia_(c, fecha, i, ocup, minimo);
    huecos = huecos.concat(d.huecos);
    if (d.peticion) peticion.push(fecha);
    if (d.posibles && !d.huecos.length) completos.push(fecha);
  }
  // Un mismo inicio puede salir dos veces si dos tramos se solapan.
  huecos = huecos.filter(function (h, k) { return huecos.indexOf(h) === k; }).sort();
  return { huecos: huecos, completos: completos, peticion: peticion };
}

/** Lo mismo que calcularDias_ pero solo para una fecha: lee los calendarios de ese día y no de toda la vista. */
function diaUnico_(c, fecha) {
  var ahora = Date.now();
  var hoy = Utilities.formatDate(new Date(ahora), ZONA, 'yyyy-MM-dd');
  var ultimo = Utilities.formatDate(new Date(ahora + c.diasVista * 86400 * 1000), ZONA, 'yyyy-MM-dd');
  if (!/^\d{4}-\d\d-\d\d$/.test(fecha) || fecha < hoy || fecha > ultimo) return { huecos: [], posibles: 0, peticion: false };
  var ini = Utilities.parseDate(fecha + ' 00:00', ZONA, 'yyyy-MM-dd HH:mm').getTime();
  var ocup = ocupados_(c, new Date(Math.max(ahora, ini - 3 * 3600 * 1000)), new Date(ini + 27 * 3600 * 1000));
  return dia_(c, fecha, fecha === hoy ? 0 : 1, ocup, ahora + c.antelacionHoras * 3600 * 1000);
}

function calcularHuecos_(c) { return calcularDias_(c).huecos; }

function huecosPublicos_() {
  var cache = CacheService.getScriptCache();
  var guardado = cache.get('huecos');
  if (guardado) return JSON.parse(guardado);
  var c = config_();
  var dias = calcularDias_(c);
  var out = { ok: true, zona: ZONA, duracion: c.duracion, huecos: dias.huecos, completos: dias.completos, peticion: dias.peticion };
  cache.put('huecos', JSON.stringify(out), 60);
  return out;
}

/* ------------------------------------------------------------------ solicitud del alumno */

function limpio_(v, max) {
  return String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, max || 120);
}

function entero_(v, min, max, def) {
  var n = parseInt(v, 10);
  if (isNaN(n)) return def;
  return Math.max(min, Math.min(max, n));
}

function enlaceOpgg_(riot, servidor) {
  if (/^https?:\/\//i.test(riot)) return riot;
  var m = riot.match(/^(.+?)\s*#\s*(.+)$/);
  if (!m) return '';
  var reg = { EUW: 'euw', EUNE: 'eune', NA: 'na', LAN: 'lan', LAS: 'las', BR: 'br', OCE: 'oce', TR: 'tr', RU: 'ru', KR: 'kr', JP: 'jp' }[servidor] || 'euw';
  return 'https://op.gg/es/lol/summoners/' + reg + '/' + encodeURIComponent(m[1].trim()) + '-' + encodeURIComponent(m[2].trim());
}

function solicitar_(d) {
  if (d.web) return { ok: true }; // campo trampa para bots: se ignora en silencio
  var idioma = d.idioma === 'en' ? 'en' : 'es';
  var tipo = TIPOS[d.tipo] ? d.tipo : 'individual';
  var nombre = limpio_(d.nombre, 40);
  var discord = limpio_(d.discord, 40);
  var email = limpio_(d.email, 120);
  var riot = limpio_(d.riot, 120);
  var servidor = limpio_(d.servidor, 6).toUpperCase();
  var rol = ROLES.indexOf(d.rol) >= 0 ? d.rol : '';
  var objetivo = limpio_(String(d.objetivo || '').replace(/\r?\n/g, ' '), 600);
  var zona = zonaValida_(d.zona);
  if (!nombre || !discord) throw new Error('faltan');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('email');

  var inicio = new Date(d.inicio);
  if (isNaN(inicio.getTime())) throw new Error('hora');

  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    var c = config_();
    var libres = diaUnico_(c, Utilities.formatDate(inicio, ZONA, 'yyyy-MM-dd')).huecos;
    if (libres.indexOf(inicio.toISOString()) < 0) throw new Error('ocupado');

    // Como mucho 2 solicitudes pendientes por correo, para que nadie llene la agenda.
    var futuras = cal_().getEvents(new Date(), new Date(Date.now() + 120 * 86400 * 1000));
    var pendientes = futuras.filter(function (ev) {
      return ev.getTag('grx_estado') === 'pendiente' && (ev.getTag('grx_email') || '').toLowerCase() === email.toLowerCase();
    });
    if (pendientes.length >= 2) throw new Error('limite');

    var fin = new Date(inicio.getTime() + c.duracion * 60000);
    var opgg = enlaceOpgg_(riot, servidor);
    var desc = [
      'Solicitud desde grx.coach/reservar (pendiente de aprobar).',
      'Tipo: ' + TIPOS[tipo].es,
      'Discord: ' + discord,
      'Correo: ' + email,
      'Riot ID: ' + (riot || '—') + (servidor ? ' (' + servidor + ')' : ''),
      opgg ? 'OP.GG: ' + opgg : '',
      'Rol: ' + (rol || '—'),
      'Objetivo: ' + (objetivo || '—'),
      'Duración prevista: 60-90 min'
    ].filter(String).join('\n');

    var ev = cal_().createEvent('⏳ Solicitud · ' + nombre + ' (' + TIPOS[tipo].es + ')', inicio, fin, { description: desc });
    ev.setColor(CalendarApp.EventColor.YELLOW);
    guardarDatos_(ev, { estado: 'pendiente', email: email, objetivo: objetivo.slice(0, 500), tipo: tipo, nombre: nombre, discord: discord,
                        riot: riot, servidor: servidor, opgg: opgg, rol: rol, idioma: idioma, zona: zona });
  } finally {
    lock.releaseLock();
  }
  CacheService.getScriptCache().remove('huecos');

  var cuando = fechaLarga_(inicio, 'es');
  avisarme_('Nueva solicitud de coaching: ' + nombre,
    nombre + ' quiere una sesión el ' + cuando + ' (hora de España).\n\n' + desc + '\n\nAprobar o rechazar: ' + WEB + '/agenda/');
  correoAlumno_(email, idioma, 'recibida', { nombre: nombre, inicio: inicio, zona: zona });
  return { ok: true };
}

/* ------------------------------------------------------------------ datos de cada evento */

// Cada setTag es una llamada a Google Calendar, así que los datos van juntos en grx_datos.
// grx_estado, grx_email, grx_objetivo y grx_recordado siguen sueltos. Los eventos antiguos
// (una etiqueta por dato) se siguen leyendo igual.
var SUELTAS = ['estado', 'email', 'objetivo', 'recordado'];

function guardarDatos_(ev, o) {
  var juntos = {}, hay = false;
  for (var k in o) {
    if (!o[k]) continue;
    if (SUELTAS.indexOf(k) >= 0) ev.setTag('grx_' + k, String(o[k]));
    else { juntos[k] = String(o[k]); hay = true; }
  }
  if (hay) ev.setTag('grx_datos', JSON.stringify(juntos));
}

function juntos_(ev) {
  try { return JSON.parse(ev.getTag('grx_datos') || '{}') || {}; } catch (x) { return {}; }
}

function dato_(ev, k, juntos) {
  return ev.getTag('grx_' + k) || (juntos || juntos_(ev))[k] || null;
}

/* ------------------------------------------------------------------ consultas y lista de espera */

var FRANJAS = {
  manana: { es: 'por la mañana', en: 'in the morning', corto: 'mañana' },
  tarde:  { es: 'por la tarde', en: 'in the afternoon', corto: 'tarde' },
  igual:  { es: 'a cualquier hora', en: 'at any time', corto: 'cualquier hora' }
};

function abiertasDe_(email) {
  return cal_().getEvents(new Date(Date.now() - 86400 * 1000), new Date(Date.now() + 120 * 86400 * 1000)).filter(function (ev) {
    var e = ev.getTag('grx_estado');
    return (e === 'consulta' || e === 'espera') && (ev.getTag('grx_email') || '').toLowerCase() === email.toLowerCase();
  });
}

function fechaDia_(fecha, idioma) {
  var d = Utilities.parseDate(fecha + ' 12:00', ZONA, 'yyyy-MM-dd HH:mm');
  return fechaLarga_(d, idioma).replace(/ \d\d:\d\d$/, '');
}

/**
 * clase 'consulta': día bajo petición (le llega un correo al alumno).
 * clase 'espera': lista de espera de un día completo (solo te avisa a ti; el alumno no recibe correo).
 * Se guardan como notas de día entero en COACHING GRX, que no bloquean huecos.
 */
function interes_(d, clase) {
  if (d.web) return { ok: true }; // campo trampa para bots
  var idioma = d.idioma === 'en' ? 'en' : 'es';
  var tipo = TIPOS[d.tipo] ? d.tipo : 'individual';
  var nombre = limpio_(d.nombre, 40);
  var discord = limpio_(d.discord, 40);
  var email = limpio_(d.email, 120);
  var riot = limpio_(d.riot, 120);
  var servidor = limpio_(d.servidor, 6).toUpperCase();
  var rol = ROLES.indexOf(d.rol) >= 0 ? d.rol : '';
  var objetivo = limpio_(String(d.objetivo || '').replace(/\r?\n/g, ' '), 600);
  var franja = clase === 'consulta' ? (FRANJAS[d.franja] ? d.franja : 'igual') : '';
  var fecha = String(d.fecha || '');
  if (!nombre || !discord) throw new Error('faltan');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('email');
  if (!/^\d{4}-\d\d-\d\d$/.test(fecha)) throw new Error('fecha');

  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    var dia = diaUnico_(config_(), fecha);
    if (!(clase === 'consulta' ? dia.peticion : dia.posibles && !dia.huecos.length)) throw new Error('fecha');
    var abiertas = abiertasDe_(email);
    if (abiertas.length >= 2) throw new Error('limite');
    var opgg = enlaceOpgg_(riot, servidor);
    var etiqueta = clase === 'consulta' ? 'Consulta bajo petición (' + FRANJAS[franja].corto + ')' : 'Lista de espera';
    var desc = [
      etiqueta + ' desde grx.coach/reservar. Escríbele por Discord.',
      'Tipo: ' + TIPOS[tipo].es,
      'Discord: ' + discord,
      'Correo: ' + email,
      'Riot ID: ' + (riot || '—') + (servidor ? ' (' + servidor + ')' : ''),
      opgg ? 'OP.GG: ' + opgg : '',
      'Rol: ' + (rol || '—'),
      'Objetivo: ' + (objetivo || '—')
    ].filter(String).join('\n');
    var dia = Utilities.parseDate(fecha + ' 12:00', ZONA, 'yyyy-MM-dd HH:mm');
    var titulo = (clase === 'consulta' ? '❔ Consulta · ' + nombre + ' (' + FRANJAS[franja].corto + ')' : '⌛ Lista de espera · ' + nombre);
    var ev = cal_().createAllDayEvent(titulo, dia, { description: desc });
    guardarDatos_(ev, { estado: clase, email: email, objetivo: objetivo.slice(0, 500), tipo: tipo, nombre: nombre, discord: discord, riot: riot,
                        servidor: servidor, opgg: opgg, rol: rol, idioma: idioma, zona: zonaValida_(d.zona), franja: franja });
  } finally {
    lock.releaseLock();
  }

  var cuando = fechaDia_(fecha, 'es');
  if (clase === 'consulta') {
    avisarme_('Consulta para el ' + cuando + ' (' + FRANJAS[franja].corto + '): ' + nombre,
      nombre + ' quiere coaching el ' + cuando + ' ' + FRANJAS[franja].es + ', que lo tienes bajo petición.\n\n' + desc + '\n\nSi le das hora, asígnasela en ' + WEB + '/agenda/');
    correoAlumno_(email, idioma, 'consulta', { nombre: nombre, inicio: dia, dia: fechaDia_(fecha, idioma), franja: FRANJAS[franja][idioma] });
  } else {
    avisarme_('Lista de espera para el ' + cuando + ': ' + nombre,
      nombre + ' se ha apuntado a la lista de espera del ' + cuando + ' (día completo).\n\n' + desc + '\n\nSi se libera un hueco, escríbele tú por Discord. Panel: ' + WEB + '/agenda/');
  }
  return { ok: true };
}

/* ------------------------------------------------------------------ sesión de equipo */

var FORMATOS = { flex: 'Flex', clash: 'Clash', torneo: 'Torneo o liga', otro: 'Otro' };

/**
 * Sesión de equipo: no se reserva hora (son 5 personas). Te llega el mensaje por correo y Discord;
 * si respondes al correo, le contestas directamente al alumno.
 */
function equipo_(d) {
  if (d.web) return { ok: true }; // campo trampa para bots
  var nombre = limpio_(d.nombre, 40);
  var discord = limpio_(d.discord, 40);
  var email = limpio_(d.email, 120);
  var equipo = limpio_(d.equipo, 60);
  var formato = FORMATOS[d.formato] ? d.formato : '';
  var elo = limpio_(d.elo, 60);
  var disponibilidad = limpio_(String(d.disponibilidad || '').replace(/\r?\n/g, ' '), 300);
  var objetivo = limpio_(String(d.objetivo || '').replace(/\r?\n/g, ' '), 800);
  if (!nombre || !discord) throw new Error('faltan');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('email');
  // Como mucho 3 mensajes por correo cada 6 horas.
  var cache = CacheService.getScriptCache(), clave = 'eq_' + email.toLowerCase();
  var n = Number(cache.get(clave) || 0);
  if (n >= 3) throw new Error('limite');
  cache.put(clave, String(n + 1), 6 * 3600);

  var cuerpo = [
    'Sesión de equipo desde grx.coach/reservar. Responde a este correo para contestarle o escríbele por Discord.',
    '',
    'Contacto: ' + nombre,
    'Discord: ' + discord,
    'Correo: ' + email,
    'Equipo: ' + (equipo || '—'),
    'Para: ' + (FORMATOS[formato] || '—'),
    'Elo aproximado: ' + (elo || '—'),
    'Disponibilidad: ' + (disponibilidad || '—'),
    'Qué quieren trabajar: ' + (objetivo || '—'),
    'Idioma de la web: ' + (d.idioma === 'en' ? 'inglés' : 'español')
  ].join('\n');
  avisarme_('Sesión de equipo: ' + (equipo || nombre) + (formato ? ' (' + FORMATOS[formato] + ')' : ''), cuerpo, email);
  // Se guarda también para verla en el panel («Consultas»). No va al calendario porque no tiene fecha.
  try {
    var id = 'eq_' + Date.now() + '_' + Math.floor(Math.random() * 1000);
    PropertiesService.getScriptProperties().setProperty(id, JSON.stringify({
      id: id, recibido: new Date().toISOString(), nombre: nombre, discord: discord, email: email, equipo: equipo,
      formato: formato, elo: elo, disponibilidad: disponibilidad, objetivo: objetivo, idioma: d.idioma === 'en' ? 'en' : 'es' }));
  } catch (x) {}
  return { ok: true };
}

/** Peticiones de equipo guardadas (las de más de 60 días se borran solas). */
function equipos_() {
  var props = PropertiesService.getScriptProperties(), todas = props.getProperties(), lista = [];
  var limite = Date.now() - 60 * 86400 * 1000;
  Object.keys(todas).forEach(function (k) {
    if (k.indexOf('eq_') !== 0) return;
    try {
      var o = JSON.parse(todas[k]);
      if (Date.parse(o.recibido) < limite) props.deleteProperty(k);
      else lista.push(o);
    } catch (x) { props.deleteProperty(k); }
  });
  return lista.sort(function (a, b) { return a.recibido < b.recibido ? 1 : -1; });
}

function equiposSeguro_() {
  try { return equipos_(); } catch (x) { return []; }
}

function quitarEquipo_(id) {
  if (!/^eq_\d+_\d+$/.test(String(id))) return false;
  PropertiesService.getScriptProperties().deleteProperty(String(id));
  return true;
}

/** Quién está en lista de espera el día de esa fecha. */
function esperaDelDia_(fecha) {
  var f = Utilities.formatDate(fecha, ZONA, 'yyyy-MM-dd');
  var ini = Utilities.parseDate(f + ' 00:00', ZONA, 'yyyy-MM-dd HH:mm');
  var fin = new Date(ini.getTime() + 86400 * 1000);
  return cal_().getEvents(ini, fin).filter(function (ev) {
    return ev.isAllDayEvent() && ev.getTag('grx_estado') === 'espera';
  }).map(function (ev) { var j = juntos_(ev); return { nombre: dato_(ev, 'nombre', j) || '', discord: dato_(ev, 'discord', j) || '' }; });
}

/** Tras liberar un hueco: si hay lista de espera ese día, te avisa a ti (nunca al alumno). */
function avisarListaEspera_(inicio) {
  var lista = esperaDelDia_(inicio);
  if (lista.length) {
    avisarme_('Hueco liberado el ' + fechaLarga_(inicio, 'es') + ': ' + lista.length + ' en lista de espera',
      'Se ha liberado la sesión del ' + fechaLarga_(inicio, 'es') + ' (hora de España).\n\nEn lista de espera ese día:\n' +
      lista.map(function (x) { return '- ' + x.nombre + ' · Discord: ' + x.discord; }).join('\n') + '\n\nPanel: ' + WEB + '/agenda/');
  }
  return lista;
}

function quitar_(d) {
  if (quitarEquipo_(d.id)) return { ok: true };
  var ev = eventoCoaching_(d.id);
  var e = ev.getTag('grx_estado');
  if (e !== 'consulta' && e !== 'espera') throw new Error('no-es-consulta');
  ev.deleteEvent();
  return { ok: true };
}

/* ------------------------------------------------------------------ panel privado */

function datosEvento_(ev, calId, esCoaching) {
  var estado = esCoaching ? (ev.getTag('grx_estado') || (/^⏳/.test(ev.getTitle()) ? 'pendiente' : 'confirmada')) : 'ocupado';
  var o = {
    id: ev.getId(),
    cal: calId,
    coaching: esCoaching,
    titulo: ev.getTitle(),
    inicio: ev.getStartTime().toISOString(),
    fin: ev.getEndTime().toISOString(),
    diaEntero: ev.isAllDayEvent(),
    estado: estado,
    descripcion: esCoaching ? ev.getDescription() : ''
  };
  if (esCoaching) {
    var j = juntos_(ev);
    ['tipo', 'nombre', 'discord', 'email', 'riot', 'servidor', 'opgg', 'rol', 'objetivo', 'idioma', 'zona', 'recordado', 'franja'].forEach(function (k) {
      var v = dato_(ev, k, j);
      if (v) o[k] = v;
    });
  }
  return o;
}

function semana_(d) {
  var c = config_();
  var desde = new Date(d.desde), hasta = new Date(d.hasta);
  if (isNaN(desde) || isNaN(hasta) || hasta - desde > 45 * 86400 * 1000) throw new Error('rango');
  var coach = cal_();
  var eventos = [];
  var vistos = {};
  coach.getEvents(desde, hasta).forEach(function (ev) {
    vistos[ev.getId()] = true;
    eventos.push(datosEvento_(ev, coach.getId(), true));
  });
  c.ocupado.forEach(function (id) {
    if (id === coach.getId()) return;
    var cal = CalendarApp.getCalendarById(id);
    if (!cal) return;
    cal.getEvents(desde, hasta).forEach(function (ev) {
      if (vistos[ev.getId()]) return;
      eventos.push(datosEvento_(ev, id, false));
    });
  });
  // Todas las solicitudes pendientes futuras, aunque no caigan en esta semana.
  var pendientes = coach.getEvents(new Date(), new Date(Date.now() + 120 * 86400 * 1000))
    .filter(function (ev) { return ev.getTag('grx_estado') === 'pendiente'; })
    .map(function (ev) { return datosEvento_(ev, coach.getId(), true); });
  var hoy = Utilities.parseDate(Utilities.formatDate(new Date(), ZONA, 'yyyy-MM-dd') + ' 00:00', ZONA, 'yyyy-MM-dd HH:mm');
  var consultas = coach.getEvents(hoy, new Date(Date.now() + 120 * 86400 * 1000))
    .filter(function (ev) { var e = ev.getTag('grx_estado'); return e === 'consulta' || e === 'espera'; })
    .map(function (ev) { return datosEvento_(ev, coach.getId(), true); });
  return { ok: true, zona: ZONA, config: c, eventos: eventos, pendientes: pendientes, consultas: consultas, equipos: equiposSeguro_(), huecos: calcularHuecos_(c) };
}

function eventoCoaching_(id) {
  var ev = cal_().getEventById(id);
  if (!ev) throw new Error('no-existe');
  return ev;
}

function tituloPorDefecto_(ev) {
  var tipo = TIPOS[dato_(ev, 'tipo')] || TIPOS.individual;
  var nombre = dato_(ev, 'nombre') || ev.getTitle().replace(/^⏳ Solicitud · /, '').replace(/ \(.*\)$/, '');
  return (tipo.prefijo || 'Coaching · ') + nombre + tipo.titulo;
}

function aprobar_(d) {
  var ev = eventoCoaching_(d.id);
  var titulo = limpio_(d.titulo, 120) || tituloPorDefecto_(ev);
  ev.setTitle(titulo);
  try { ev.setColor(''); } catch (x) {} // vuelve al color del calendario
  ev.setTag('grx_estado', 'confirmada');
  if (ev.getStartTime().getTime() - Date.now() < RECORDATORIO_HORAS * 3600 * 1000) ev.setTag('grx_recordado', 'no-hacia-falta');
  ev.setDescription(ev.getDescription().replace('(pendiente de aprobar)', '(aprobada el ' + Utilities.formatDate(new Date(), ZONA, 'dd/MM/yyyy') + ')'));
  CacheService.getScriptCache().remove('huecos');
  var email = ev.getTag('grx_email');
  if (email && d.avisar !== false) {
    var idioma = dato_(ev, 'idioma') || 'es';
    correoAlumno_(email, idioma, 'confirmada', datosCorreo_(ev, d.nota));
  }
  return { ok: true };
}

function rechazar_(d) {
  var ev = eventoCoaching_(d.id);
  var email = ev.getTag('grx_email');
  if (email && d.avisar !== false) {
    var idioma = dato_(ev, 'idioma') || 'es';
    correoAlumno_(email, idioma, 'rechazada', datosCorreo_(ev, d.nota));
  }
  var inicio = ev.getStartTime();
  ev.deleteEvent();
  CacheService.getScriptCache().remove('huecos');
  return { ok: true, espera: avisarListaEspera_(inicio) };
}

function cancelar_(d) {
  var ev = eventoCoaching_(d.id);
  var email = ev.getTag('grx_email');
  if (email && d.avisar) {
    var idioma = dato_(ev, 'idioma') || 'es';
    correoAlumno_(email, idioma, 'cancelada', datosCorreo_(ev, d.nota));
  }
  var inicio = ev.getStartTime();
  ev.deleteEvent();
  CacheService.getScriptCache().remove('huecos');
  return { ok: true, espera: avisarListaEspera_(inicio) };
}

function asignar_(d) {
  var inicio = new Date(d.inicio), fin = new Date(d.fin);
  if (isNaN(inicio) || isNaN(fin) || fin <= inicio) throw new Error('hora');
  var nombre = limpio_(d.nombre, 40);
  if (!nombre) throw new Error('faltan');
  var titulo = limpio_(d.titulo, 120) || ('Coaching · ' + nombre);
  var riot = limpio_(d.riot, 120);
  var opgg = enlaceOpgg_(riot, limpio_(d.servidor, 6).toUpperCase());
  var desc = [
    'Coaching de LoL con ' + nombre + '. Duración prevista: 60-90 min.',
    d.discord ? 'Discord: ' + limpio_(d.discord, 40) : '',
    d.email ? 'Correo: ' + limpio_(d.email, 120) : '',
    opgg ? 'OP.GG: ' + opgg : (riot ? 'Riot ID: ' + riot : ''),
    d.notas ? 'Notas: ' + limpio_(d.notas, 600) : ''
  ].filter(String).join('\n');
  var ev = cal_().createEvent(titulo, inicio, fin, { description: desc });
  guardarDatos_(ev, { estado: 'confirmada', email: d.email ? limpio_(d.email, 120) : '', nombre: nombre,
                      discord: d.discord ? limpio_(d.discord, 40) : '', opgg: opgg });
  if (d.quitar && !quitarEquipo_(d.quitar)) {
    try {
      var q = cal_().getEventById(String(d.quitar));
      if (q && /^(consulta|espera)$/.test(q.getTag('grx_estado') || '')) q.deleteEvent();
    } catch (x) {}
  }
  CacheService.getScriptCache().remove('huecos');
  return { ok: true, id: ev.getId() };
}

/* ------------------------------------------------------------------ avisos */

function zonaValida_(z) {
  z = limpio_(z, 60);
  if (!/^[A-Za-z_]+(\/[A-Za-z0-9_+\-]+)*$/.test(z)) return '';
  try { Utilities.formatDate(new Date(), z, 'HH:mm'); return z; } catch (x) { return ''; }
}

function fechaLarga_(fecha, idioma, zona) {
  zona = zona || ZONA;
  var dias = idioma === 'en'
    ? ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
    : ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];
  var dia = dias[parseInt(Utilities.formatDate(fecha, zona, 'u'), 10) - 1];
  return dia + ' ' + Utilities.formatDate(fecha, zona, 'dd/MM/yyyy HH:mm');
}

/** «martes 22/12/2026 18:00 (hora de España) · 11:00 en tu zona» */
function cuando_(fecha, idioma, zona) {
  var txt = fechaLarga_(fecha, idioma) + (idioma === 'en' ? ' (Spain time)' : ' (hora de España)');
  if (zona && zona !== ZONA && Utilities.formatDate(fecha, zona, 'HH:mm') !== Utilities.formatDate(fecha, ZONA, 'HH:mm')) {
    txt += ' · ' + Utilities.formatDate(fecha, zona, 'HH:mm') + (idioma === 'en' ? ' your time' : ' en tu zona');
  }
  return txt;
}

function datosCorreo_(ev, nota) {
  var j = juntos_(ev);
  return { nombre: dato_(ev, 'nombre', j) || '', inicio: ev.getStartTime(), fin: ev.getEndTime(),
           zona: dato_(ev, 'zona', j) || '', nota: limpio_(nota, 500), id: ev.getId() };
}

function avisarme_(asunto, cuerpo, responderA) {
  try { MailApp.sendEmail(Session.getEffectiveUser().getEmail(), asunto, cuerpo, responderA ? { replyTo: responderA, name: 'GRX Reservas' } : { name: 'GRX Reservas' }); } catch (x) {}
  var hook = PropertiesService.getScriptProperties().getProperty('DISCORD_WEBHOOK');
  if (hook) {
    try {
      UrlFetchApp.fetch(hook, { method: 'post', contentType: 'application/json', muteHttpExceptions: true,
        payload: JSON.stringify({ content: '**' + asunto + '**\n' + cuerpo.slice(0, 1800), allowed_mentions: { parse: [] } }) });
    } catch (x) {}
  }
}

/* Textos de los correos al alumno. Cámbialos aquí si quieres otro tono.
   {nombre} {cuando} {hora} y {nota} se rellenan solos; cada elemento del array es un párrafo. */
var CORREOS = {
  es: {
    recibida: { asunto: 'Hemos recibido tu solicitud de coaching', botones: ['discord'], parrafos: [
      'Hola {nombre}:',
      'He recibido tu solicitud para el <b>{cuando}</b>.',
      'Todavía no es una cita confirmada: la reviso y te contesto por aquí o por Discord.',
      'Mientras tanto, únete a mi Discord: es donde hacemos la sesión.'] },
    confirmada: { asunto: 'Coaching confirmado · {cuando}', botones: ['discord', 'calendario'], parrafos: [
      'Hola {nombre}:',
      'Tu sesión queda confirmada para el <b>{cuando}</b>. La hacemos por Discord.',
      '{nota}',
      'Trae una partida reciente o tu OP.GG. Si aún no estás en mi Discord, entra desde el botón de abajo.'] },
    recordatorio: { asunto: 'Recordatorio: tu coaching de las {hora}', botones: ['discord'], parrafos: [
      'Hola {nombre}:',
      'Te recuerdo que tenemos sesión el <b>{cuando}</b>, por Discord.',
      'Ten a mano una partida reciente o tu OP.GG. Si te surge algo, avísame cuanto antes por Discord.'] },
    consulta: { asunto: 'Hemos recibido tu consulta de coaching', botones: ['discord'], parrafos: [
      'Hola {nombre}:',
      'He recibido tu consulta para el <b>{dia}</b>, {franja}.',
      'Ese día hago coaching solo bajo petición: si tengo hueco, te escribo por Discord para cuadrar la hora.',
      'Únete a mi Discord para que pueda escribirte.'] },
    rechazada: { asunto: 'Sobre tu solicitud de coaching', botones: ['reservar'], parrafos: [
      'Hola {nombre}:',
      'No puedo hacer la sesión del <b>{cuando}</b>.',
      '{nota}',
      'Puedes elegir otra hora en la web.'] },
    cancelada: { asunto: 'Coaching cancelado · {cuando}', botones: ['reservar'], parrafos: [
      'Hola {nombre}:',
      'La sesión del <b>{cuando}</b> queda cancelada.',
      '{nota}',
      'Puedes elegir otra hora en la web.'] }
  },
  en: {
    recibida: { asunto: 'We got your coaching request', botones: ['discord'], parrafos: [
      'Hi {nombre},',
      'I got your request for <b>{cuando}</b>.',
      'It is not confirmed yet: I will check it and reply here or on Discord.',
      'Meanwhile, join my Discord: that is where we do the session.'] },
    confirmada: { asunto: 'Coaching confirmed · {cuando}', botones: ['discord', 'calendario'], parrafos: [
      'Hi {nombre},',
      'Your session is confirmed for <b>{cuando}</b>. We will do it on Discord.',
      '{nota}',
      'Bring a recent game or your OP.GG. If you are not on my Discord yet, join with the button below.'] },
    recordatorio: { asunto: 'Reminder: your coaching at {hora}', botones: ['discord'], parrafos: [
      'Hi {nombre},',
      'Just a reminder: we have a session on <b>{cuando}</b>, on Discord.',
      'Have a recent game or your OP.GG ready. If something comes up, let me know on Discord as soon as possible.'] },
    consulta: { asunto: 'We got your coaching enquiry', botones: ['discord'], parrafos: [
      'Hi {nombre},',
      'I got your enquiry for <b>{dia}</b>, {franja}.',
      'On that day I only coach on request: if I have a slot, I will message you on Discord to set the time.',
      'Join my Discord so I can message you.'] },
    rechazada: { asunto: 'About your coaching request', botones: ['reservar'], parrafos: [
      'Hi {nombre},',
      'I cannot do the session on <b>{cuando}</b>.',
      '{nota}',
      'You can pick another time on the website.'] },
    cancelada: { asunto: 'Coaching cancelled · {cuando}', botones: ['reservar'], parrafos: [
      'Hi {nombre},',
      'The session on <b>{cuando}</b> is cancelled.',
      '{nota}',
      'You can pick another time on the website.'] }
  }
};

var BOTONES = {
  discord:    { es: 'Unirme al Discord', en: 'Join the Discord', color: '#5865F2', texto: '#FFFFFF' },
  calendario: { es: 'Añadir a Google Calendar', en: 'Add to Google Calendar', color: '#DCB46A', texto: '#24080E' },
  reservar:   { es: 'Elegir otra hora', en: 'Pick another time', color: '#DCB46A', texto: '#24080E' }
};

function html_(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function utc_(fecha) { return Utilities.formatDate(fecha, 'UTC', "yyyyMMdd'T'HHmmss'Z'"); }

function enlaceCalendario_(datos, idioma) {
  return 'https://calendar.google.com/calendar/render?action=TEMPLATE' +
    '&text=' + encodeURIComponent(idioma === 'en' ? 'LoL coaching with GRX' : 'Coaching de LoL con GRX') +
    '&dates=' + utc_(datos.inicio) + '/' + utc_(datos.fin) +
    '&details=' + encodeURIComponent('Discord: ' + DISCORD) +
    '&location=Discord';
}

function ics_(datos, idioma) {
  var esc = function (t) { return t.replace(/[\;,]/g, function (c) { return '\\' + c; }); };
  var texto = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//GRX Coaching//Reservas//ES', 'METHOD:PUBLISH', 'BEGIN:VEVENT',
    'UID:' + String(datos.id || datos.inicio.getTime()).replace(/[^\w.-]/g, '') + '@grx.coach',
    'DTSTAMP:' + utc_(new Date()), 'DTSTART:' + utc_(datos.inicio), 'DTEND:' + utc_(datos.fin),
    'SUMMARY:' + esc(idioma === 'en' ? 'LoL coaching with GRX' : 'Coaching de LoL con GRX'),
    'DESCRIPTION:' + esc('Discord: ' + DISCORD), 'LOCATION:Discord',
    'END:VEVENT', 'END:VCALENDAR'
  ].join('\r\n');
  return Utilities.newBlob(texto, 'text/calendar', 'coaching-grx.ics');
}

function correoAlumno_(email, idioma, clave, datos) {
  idioma = idioma === 'en' ? 'en' : 'es';
  var p = CORREOS[idioma][clave];
  var cuando = cuando_(datos.inicio, idioma, datos.zona);
  var hora = Utilities.formatDate(datos.inicio, datos.zona || ZONA, 'HH:mm');
  // Los datos del alumno y tu nota se escapan: en el HTML solo cuentan las etiquetas de las plantillas.
  var rellenar = function (t, enHtml) {
    var f = function (v) { return enHtml ? html_(v) : v; };
    var valores = { nombre: datos.nombre || '', cuando: cuando, hora: hora, nota: datos.nota || '', dia: datos.dia || '', franja: datos.franja || '' };
    return t.replace(/\{(nombre|cuando|hora|nota|dia|franja)\}/g, function (m, k) { return f(valores[k]); });
  };
  var parrafos = p.parrafos.filter(function (t) { return t !== '{nota}' || datos.nota; });
  var enlaces = { discord: DISCORD, reservar: WEB + '/reservar/' };
  if (datos.fin) enlaces.calendario = enlaceCalendario_(datos, idioma);
  var botones = p.botones.filter(function (b) { return enlaces[b]; });

  var texto = parrafos.map(function (t) { return rellenar(t.replace(/<\/?b>/g, ''), false); }).join('\n\n') + '\n\n' +
    botones.map(function (b) { return BOTONES[b][idioma] + ': ' + enlaces[b]; }).join('\n') + '\n\nGRX · grx.coach';

  var html =
    '<div style="background:#f4efec;padding:24px 12px;font-family:Arial,Helvetica,sans-serif">' +
    '<div style="max-width:520px;margin:0 auto;background:#ffffff;border-radius:14px;overflow:hidden;border:1px solid #e6dcd8">' +
    '<div style="background:#0B0708;padding:18px 24px;border-bottom:3px solid #A92538">' +
    '<span style="color:#DCB46A;font-weight:800;font-size:16px;letter-spacing:2px">GRX COACHING</span></div>' +
    '<div style="padding:24px;color:#2a1a1d;font-size:15px;line-height:1.55">' +
    parrafos.map(function (t) { return '<p style="margin:0 0 14px">' + rellenar(t, true) + '</p>'; }).join('') +
    '<div style="padding-top:6px">' +
    botones.map(function (b) {
      return '<a href="' + html_(enlaces[b]) + '" style="display:inline-block;margin:0 8px 10px 0;padding:12px 20px;border-radius:999px;background:' +
        BOTONES[b].color + ';color:' + BOTONES[b].texto + ';font-weight:700;text-decoration:none">' + BOTONES[b][idioma] + '</a>';
    }).join('') + '</div>' +
    (clave === 'confirmada' ? '<p style="margin:10px 0 0;color:#8a7a76;font-size:12px">' +
      (idioma === 'en' ? 'An .ics file is attached for Apple Calendar or Outlook.' : 'Va adjunto un archivo .ics para Apple Calendar u Outlook.') + '</p>' : '') +
    '</div><div style="padding:14px 24px;background:#faf6f4;color:#8a7a76;font-size:12px">GRX · <a href="' + WEB + '" style="color:#A92538">grx.coach</a></div>' +
    '</div></div>';

  var opciones = { name: 'GRX Coaching', htmlBody: html };
  if (clave === 'confirmada' && datos.fin) opciones.attachments = [ics_(datos, idioma)];
  try { MailApp.sendEmail(email, rellenar(p.asunto, false), texto, opciones); } catch (x) { console.error(x); }
}

/* ------------------------------------------------------------------ recordatorios */

/** Cuándo toca avisar: X horas antes; nunca antes de las 9:00, y si la sesión es antes de las 10:00, la víspera a las 21:00. */
function momentoRecordatorio_(inicio) {
  var t = inicio.getTime() - RECORDATORIO_HORAS * 3600 * 1000;
  var fecha = Utilities.formatDate(inicio, ZONA, 'yyyy-MM-dd');
  var nueve = Utilities.parseDate(fecha + ' 09:00', ZONA, 'yyyy-MM-dd HH:mm').getTime();
  if (t < nueve) t = nueve;
  if (t > inicio.getTime() - 3600 * 1000) {
    var vispera = Utilities.formatDate(new Date(inicio.getTime() - 86400 * 1000), ZONA, 'yyyy-MM-dd');
    t = Utilities.parseDate(vispera + ' 21:00', ZONA, 'yyyy-MM-dd HH:mm').getTime();
  }
  return t;
}

/** La ejecuta Google cada 15 minutos (se instala con probar()). */
function recordatorios() {
  var ahora = Date.now();
  cal_().getEvents(new Date(ahora), new Date(ahora + 36 * 3600 * 1000)).forEach(function (ev) {
    if (ev.isAllDayEvent() || ev.getTag('grx_estado') !== 'confirmada' || ev.getTag('grx_recordado')) return;
    var email = ev.getTag('grx_email');
    if (!email) return;
    if (ahora < momentoRecordatorio_(ev.getStartTime())) return;
    correoAlumno_(email, dato_(ev, 'idioma') || 'es', 'recordatorio', datosCorreo_(ev, ''));
    ev.setTag('grx_recordado', Utilities.formatDate(new Date(), ZONA, 'dd/MM HH:mm'));
  });
}

function instalarRecordatorios_() {
  var ya = ScriptApp.getProjectTriggers().some(function (t) { return t.getHandlerFunction() === 'recordatorios'; });
  if (!ya) ScriptApp.newTrigger('recordatorios').timeBased().everyMinutes(15).create();
  return ya ? 'ya estaban activos' : 'activados ahora';
}

/* Ejecútala a mano desde el editor: concede permisos, activa los recordatorios y comprueba que todo va. */
function probar() {
  Logger.log('Calendario: ' + cal_().getName());
  Logger.log('Token configurado: ' + !!PropertiesService.getScriptProperties().getProperty('ADMIN_TOKEN'));
  Logger.log('Huecos: ' + calcularHuecos_(config_()).length);
  Logger.log('Recordatorios: ' + instalarRecordatorios_());
}

/* Opcional: mándate a ti los correos de ejemplo para ver cómo quedan (no toca el calendario). */
function probarCorreos() {
  var yo = Session.getEffectiveUser().getEmail();
  var ini = new Date(Date.now() + 2 * 86400 * 1000);
  var datos = { nombre: 'Alumno de prueba', inicio: ini, fin: new Date(ini.getTime() + 60 * 60000), zona: 'America/Mexico_City', nota: 'Esto es un mensaje tuyo de ejemplo.', id: 'prueba' };
  ['recibida', 'confirmada', 'recordatorio', 'rechazada'].forEach(function (k) { correoAlumno_(yo, 'es', k, datos); });
  Logger.log('Enviados 4 correos de ejemplo a ' + yo);
}
