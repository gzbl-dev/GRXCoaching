/**
 * GRX · Reservas de coaching (backend en Google Apps Script)
 *
 * Usa el calendario de Google como base de datos:
 *   - Al reservar se crea «🔒 Sin confirmar · Nombre» y al alumno le llega un código por correo.
 *     Si lo confirma (código o enlace) pasa a «⏳ Solicitud · Nombre» y te llega el aviso; si no,
 *     el hueco se libera a los CONFIRMAR_MIN minutos. Las solicitudes bloquean el hueco mientras decides.
 *   - Al aprobarlas pasan a «Coaching · Nombre (sesión 1/3)», como las que ya apuntas a mano.
 *   - Los huecos libres = tu horario semanal − eventos de los calendarios marcados como "ocupado".
 *
 * Velocidad: con el servicio avanzado «Google Calendar API» activado (ver LEEME.md), cada lectura
 * del calendario es una sola llamada. Sin él funciona igual, pero más lento.
 * Un activador cada 5 minutos (precalcular) deja los huecos públicos ya calculados.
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

/* Confirmación por correo: al reservar, el hueco queda guardado CONFIRMAR_MIN minutos y al alumno
   le llega un código. Si no lo confirma, se libera solo y a ti no te llega nada. Por si el correo llega tarde, el botón
   sigue valiendo RESCATE_MIN minutos más, solo si nadie ha cogido la hora; después lo borra precalcular. */
var CONFIRMAR_MIN = 10;
var RESCATE_MIN = 60;
var MAX_SIN_CONFIRMAR = 5;   // reservas sin confirmar a la vez, entre todos (frena a quien se invente correos)
var MAX_CODIGOS_DIA = 40;    // correos con código al día (Google deja ~100 correos diarios en total)
var MAX_REENVIOS = 3;        // veces que el alumno puede pedir que se le reenvíe el código
var OBJETIVO_MAX = 2000;     // caracteres del comentario del alumno (igual que el maxlength de reservar/index.html)
var MAX_INTENTOS = 5;        // códigos mal escritos antes de tener que pedir otro correo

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
  semanas: {},           // semanas con horario propio: { '2026-12-21' (su lunes): { semana: {1: [...], …}, bajoPeticion: [6] } }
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
    if (d.a === 'revision') return revision_(d);
    if (d.a === 'confirmar') return confirmar_(d);
    if (d.a === 'reenviar') return reenviar_(d);
    if (d.a === 'anular') return anular_(d);
    if (d.a === 'estado') return estadoReserva_(d);
    comprobarToken_(d.token);
    switch (d.a) {
      case 'semana':      return semana_(d);
      case 'aprobar':     return aprobar_(d);
      case 'rechazar':    return rechazar_(d);
      case 'asignar':     return asignar_(d);
      case 'cancelar':    return cancelar_(d);
      case 'mover':       return mover_(d);
      case 'pagado':      return pagado_(d);
      case 'historial':   return historial_();
      case 'titulo':
      case 'editar':      return editar_(d);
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
  if (!c.ocupado) c.ocupado = [calId_(), principalId_()];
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
  var normal = limpiarHorario_(nueva);
  c.semana = normal.semana;
  // Semanas con horario propio. Las que ya han pasado se borran; si el panel no las manda, se conservan.
  var semanas = nueva.semanas || config_().semanas || {};
  var estaSemana = lunesDe_(Utilities.formatDate(new Date(), ZONA, 'yyyy-MM-dd'));
  c.semanas = {};
  Object.keys(semanas).forEach(function (l) {
    if (/^\d{4}-\d\d-\d\d$/.test(l) && lunesDe_(l) === l && l >= estaSemana) c.semanas[l] = limpiarHorario_(semanas[l]);
  });
  c.bloqueos = (nueva.bloqueos || []).filter(function (f) { return /^\d{4}-\d\d-\d\d$/.test(f); });
  c.bajoPeticion = normal.bajoPeticion;
  c.ocupado = (nueva.ocupado || []).map(String);
  if (c.ocupado.indexOf(cal_().getId()) < 0) c.ocupado.unshift(cal_().getId());
  PropertiesService.getScriptProperties().setProperty('CONFIG', JSON.stringify(c));
  CacheService.getScriptCache().remove('huecos');
  return { ok: true, config: c };
}

/** Tramos válidos por día y días bajo petición (solo los que no tienen horas). */
function limpiarHorario_(h) {
  var semana = {};
  for (var dia = 1; dia <= 7; dia++) {
    semana[dia] = ((h && h.semana && h.semana[dia]) || []).filter(function (t) {
      return t && /^\d\d:\d\d$/.test(t[0]) && /^\d\d:\d\d$/.test(t[1]) && t[0] < t[1];
    }).map(function (t) { return [t[0], t[1]]; });
  }
  var pet = ((h && h.bajoPeticion) || []).map(Number).filter(function (n, i, a) {
    return n >= 1 && n <= 7 && !semana[n].length && a.indexOf(n) === i;
  });
  return { semana: semana, bajoPeticion: pet };
}

/** Lunes de la semana de una fecha: '2026-12-24' → '2026-12-21'. */
function lunesDe_(fecha) {
  var p = fecha.split('-').map(Number), d = new Date(Date.UTC(p[0], p[1] - 1, p[2]));
  d.setUTCDate(d.getUTCDate() - (d.getUTCDay() + 6) % 7);
  return d.toISOString().slice(0, 10);
}

/** Horario que vale para una fecha: el propio de su semana o, si no tiene, el normal. */
function horarioDe_(c, fecha) {
  return (c.semanas && c.semanas[lunesDe_(fecha)]) || c;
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

// Buscar un calendario por nombre recorre todos tus calendarios: el id se guarda la primera vez.
function cal_() {
  var props = PropertiesService.getScriptProperties();
  var id = props.getProperty('CAL_ID');
  var cal = id ? CalendarApp.getCalendarById(id) : null;
  if (cal) return cal;
  var cals = CalendarApp.getCalendarsByName(CAL_NOMBRE);
  if (!cals.length) throw new Error('No encuentro el calendario ' + CAL_NOMBRE);
  props.setProperty('CAL_ID', cals[0].getId());
  return cals[0];
}

function calId_() {
  return PropertiesService.getScriptProperties().getProperty('CAL_ID') || cal_().getId();
}

function principalId_() {
  var props = PropertiesService.getScriptProperties();
  var id = props.getProperty('CAL_PRINCIPAL');
  if (!id) { id = CalendarApp.getDefaultCalendar().getId(); props.setProperty('CAL_PRINCIPAL', id); }
  return id;
}

/* ------------------------------------------------------------------ lectura rápida */

function apiCalendario_() {
  try { return typeof Calendar !== 'undefined' && !!Calendar.Events; } catch (x) { return false; }
}

/**
 * Eventos de un calendario entre dos fechas, como objetos simples:
 * { id, titulo, ini, fin (ms), diaEntero, rechazado, descripcion, tags }.
 * Con la Calendar API es una llamada; si no está activada o falla, se lee con CalendarApp (lento).
 */
function leer_(calId, desde, hasta) {
  if (apiCalendario_()) {
    try { return leerApi_(calId, desde, hasta); } catch (x) { console.warn('Calendar API (' + calId + '): ' + x); }
  }
  return leerApp_(calId, desde, hasta);
}

function leerApi_(calId, desde, hasta) {
  var out = [], token = null;
  do {
    var op = { timeMin: desde.toISOString(), timeMax: hasta.toISOString(), singleEvents: true, orderBy: 'startTime', maxResults: 2500 };
    if (token) op.pageToken = token;
    var r = Calendar.Events.list(calId, op);
    (r.items || []).forEach(function (it) {
      if (it.status === 'cancelled' || it.eventType === 'workingLocation' || it.eventType === 'birthday') return;
      var diaEntero = !(it.start && it.start.dateTime);
      var ini = diaEntero ? Utilities.parseDate(it.start.date + ' 00:00', ZONA, 'yyyy-MM-dd HH:mm').getTime() : Date.parse(it.start.dateTime);
      var fin = diaEntero ? Utilities.parseDate(it.end.date + ' 00:00', ZONA, 'yyyy-MM-dd HH:mm').getTime() : Date.parse(it.end.dateTime);
      var ext = it.extendedProperties || {}, tags = {}, k;
      for (k in (ext.shared || {})) tags[k] = ext.shared[k];
      for (k in (ext['private'] || {})) tags[k] = ext['private'][k];
      out.push({
        id: it.iCalUID || it.id, titulo: it.summary || '', ini: ini, fin: fin, diaEntero: diaEntero,
        rechazado: (it.attendees || []).some(function (a) { return a.self && a.responseStatus === 'declined'; }),
        descripcion: it.description || '', tags: tags
      });
    });
    token = r.nextPageToken;
  } while (token);
  return out;
}

function leerApp_(calId, desde, hasta) {
  var cal = CalendarApp.getCalendarById(calId);
  if (!cal) return [];
  return cal.getEvents(desde, hasta).map(function (ev) {
    var tags = {};
    try { ev.getAllTagKeys().forEach(function (k) { tags[k] = ev.getTag(k); }); } catch (x) {}
    var rechazado = false;
    try { rechazado = ev.getMyStatus() === CalendarApp.GuestStatus.NO; } catch (x) {}
    return { id: ev.getId(), titulo: ev.getTitle(), ini: ev.getStartTime().getTime(), fin: ev.getEndTime().getTime(),
             diaEntero: ev.isAllDayEvent(), rechazado: rechazado, descripcion: ev.getDescription(), tags: tags };
  });
}

/** Los eventos leídos que se solapan con [desde, hasta). */
function entre_(lista, desde, hasta) {
  var a = desde.getTime(), b = hasta.getTime();
  return lista.filter(function (e) { return e.fin > a && e.ini < b; });
}

function datosDe_(o) {
  try { return JSON.parse(o.tags.grx_datos || '{}') || {}; } catch (x) { return {}; }
}

/** Intervalos ocupados [ini, fin] en ms entre dos fechas. Con «email», sin contar lo que ese alumno tenga sin confirmar. */
function ocupados_(c, desde, hasta, email) {
  var lista = [];
  c.ocupado.forEach(function (id) {
    leer_(id, desde, hasta).forEach(function (e) {
      if (e.diaEntero || e.rechazado) return; // notas de día entero y eventos rechazados no bloquean
      if (caducada_(e)) return;               // reserva sin confirmar que ya pasó su plazo
      if (email && sinConfirmarDe_(e, email)) return;
      lista.push([e.ini, e.fin]);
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
  var hor = horarioDe_(c, fecha), tramos = hor.semana[dow] || [];
  if (!tramos.length) {
    out.peticion = i > 0 && (hor.bajoPeticion || []).indexOf(dow) >= 0;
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
function diaUnico_(c, fecha, email) {
  var ahora = Date.now();
  var hoy = Utilities.formatDate(new Date(ahora), ZONA, 'yyyy-MM-dd');
  var ultimo = Utilities.formatDate(new Date(ahora + c.diasVista * 86400 * 1000), ZONA, 'yyyy-MM-dd');
  if (!/^\d{4}-\d\d-\d\d$/.test(fecha) || fecha < hoy || fecha > ultimo) return { huecos: [], posibles: 0, peticion: false };
  var ini = Utilities.parseDate(fecha + ' 00:00', ZONA, 'yyyy-MM-dd HH:mm').getTime();
  var ocup = ocupados_(c, new Date(Math.max(ahora, ini - 3 * 3600 * 1000)), new Date(ini + 27 * 3600 * 1000), email);
  return dia_(c, fecha, fecha === hoy ? 0 : 1, ocup, ahora + c.antelacionHoras * 3600 * 1000);
}

function calcularHuecos_(c) { return calcularDias_(c).huecos; }

function huecosPublicos_() {
  var guardado = CacheService.getScriptCache().get('huecos');
  if (guardado) return JSON.parse(guardado);
  return guardarHuecos_();
}

/**
 * Calcula los huecos y los deja guardados 15 min. La ejecuta Google cada 5 minutos (se instala
 * con probar()), así el alumno casi nunca espera al cálculo. Tus cambios desde el panel o una
 * reserva borran lo guardado y se recalcula al momento; lo que apuntes en tu Google Calendar
 * tarda como mucho 5 minutos en verse (al reservar siempre se comprueba ese día en directo).
 */
function precalcular() {
  limpiarSinConfirmar_();
  return guardarHuecos_();
}

function guardarHuecos_() {
  var c = config_();
  var dias = calcularDias_(c);
  var out = { ok: true, zona: ZONA, duracion: c.duracion, huecos: dias.huecos, completos: dias.completos, peticion: dias.peticion };
  CacheService.getScriptCache().put('huecos', JSON.stringify(out), 900);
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
  var objetivo = limpio_(String(d.objetivo || '').replace(/\r?\n/g, ' '), OBJETIVO_MAX);
  var zona = zonaValida_(d.zona);
  if (!nombre || !discord) throw new Error('faltan');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('email');

  var inicio = new Date(d.inicio);
  if (isNaN(inicio.getTime())) throw new Error('hora');

  var codigo = ('00000' + Math.floor(Math.random() * 1000000)).slice(-6);
  var clave = Utilities.getUuid().replace(/-/g, '');
  // La web manda su propia ref: así, si el alumno recarga mientras se envía, puede retomar la reserva.
  var ref = /^[a-f0-9]{16}$/.test(String(d.ref || '')) ? String(d.ref) : Utilities.getUuid().replace(/-/g, '').slice(0, 16);
  var caduca = Date.now() + CONFIRMAR_MIN * 60000;
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    var c = config_();
    var libres = diaUnico_(c, Utilities.formatDate(inicio, ZONA, 'yyyy-MM-dd'), email).huecos;
    if (libres.indexOf(inicio.toISOString()) < 0) throw new Error('ocupado');

    var futuras = leer_(calId_(), new Date(), new Date(Date.now() + 120 * 86400 * 1000));
    var vivas = futuras.filter(function (e) { return e.tags.grx_estado === 'sinconfirmar' && !caducada_(e) && !sinConfirmarDe_(e, email); });
    if (vivas.length >= MAX_SIN_CONFIRMAR) throw new Error('saturado');
    // Como mucho 2 solicitudes pendientes por correo.
    var mias = futuras.filter(function (e) {
      return e.tags.grx_estado === 'pendiente' && (e.tags.grx_email || '').toLowerCase() === email.toLowerCase();
    });
    if (mias.length >= 2) throw new Error('limite');
    if (!cupoCorreo_()) throw new Error('saturado');
    // Si había dejado otra sin confirmar, esta la sustituye: así no acaban llegando dos.
    futuras.forEach(function (e) {
      if (!sinConfirmarDe_(e, email)) return;
      var vieja = cal_().getEventById(e.id);
      if (vieja) vieja.deleteEvent();
    });

    var fin = new Date(inicio.getTime() + c.duracion * 60000);
    var opgg = enlaceOpgg_(riot, servidor);
    var desc = [
      'Reserva SIN CONFIRMAR desde grx.coach/reservar: el alumno tiene que confirmar su correo antes de las ' +
        Utilities.formatDate(new Date(caduca), ZONA, 'HH:mm') + '. Si no, el hueco se libera.',
      'Tipo: ' + TIPOS[tipo].es,
      'Discord: ' + discord,
      'Correo: ' + email,
      'Riot ID: ' + (riot || '—') + (servidor ? ' (' + servidor + ')' : ''),
      opgg ? 'OP.GG: ' + opgg : '',
      'Rol: ' + (rol || '—'),
      'Objetivo: ' + (objetivo || '—'),
      'Duración prevista: 60-90 min'
    ].filter(String).join('\n');

    var ev = cal_().createEvent('🔒 Sin confirmar · ' + nombre + ' (' + TIPOS[tipo].es + ')', inicio, fin, { description: desc });
    ev.setColor(CalendarApp.EventColor.GRAY);
    guardarDatos_(ev, { estado: 'sinconfirmar', email: email, objetivo: objetivo.slice(0, 500), tipo: tipo, nombre: nombre, discord: discord,
                        riot: riot, servidor: servidor, opgg: opgg, rol: rol, idioma: idioma, zona: zona,
                        codigo: codigo, clave: clave, ref: ref, caduca: String(caduca), envios: '1' });
  } finally {
    lock.releaseLock();
  }
  CacheService.getScriptCache().remove('huecos');
  correoCodigo_(email, idioma, { nombre: nombre, inicio: inicio, zona: zona, codigo: codigo, clave: clave, caduca: caduca });
  return { ok: true, ref: ref, caduca: new Date(caduca).toISOString(), quedan: caduca - Date.now() };
}

/* ------------------------------------------------------------------ confirmación por correo */

function caducada_(e) {
  return e.tags.grx_estado === 'sinconfirmar' && Number(datosDe_(e).caduca || 0) < Date.now();
}

/** ¿Es una reserva sin confirmar (caducada o no) de este correo? */
function sinConfirmarDe_(e, email) {
  return e.tags.grx_estado === 'sinconfirmar' && (e.tags.grx_email || '').toLowerCase() === email.toLowerCase();
}

/** Cuenta un correo con código. false si ya se han mandado MAX_CODIGOS_DIA hoy o queda poca cuota de Google. */
function cupoCorreo_() {
  var props = PropertiesService.getScriptProperties();
  var hoy = Utilities.formatDate(new Date(), ZONA, 'yyyy-MM-dd');
  var c = {};
  try { c = JSON.parse(props.getProperty('CODIGOS') || '{}') || {}; } catch (x) {}
  var n = c.f === hoy ? Number(c.n || 0) : 0;
  if (n >= MAX_CODIGOS_DIA) return false;
  try { if (MailApp.getRemainingDailyQuota() < 15) return false; } catch (x) {}
  props.setProperty('CODIGOS', JSON.stringify({ f: hoy, n: n + 1 }));
  return true;
}

function enlaceConfirmar_(clave, idioma) {
  return WEB + '/reservar/?c=' + clave + (idioma === 'en' ? '&lang=en' : '');
}

function correoCodigo_(email, idioma, o) {
  correoAlumno_(email, idioma, 'codigo', { nombre: o.nombre, inicio: o.inicio, zona: o.zona, codigo: o.codigo,
    limite: limite_(new Date(o.caduca), idioma, o.zona), enlace: enlaceConfirmar_(o.clave, idioma) });
}

/** «18:30», o «11:30 en tu zona» si el alumno no está en hora de España. */
function limite_(fecha, idioma, zona) {
  var h = Utilities.formatDate(fecha, ZONA, 'HH:mm');
  if (!zona || zona === ZONA || Utilities.formatDate(fecha, zona, 'HH:mm') === h) return h;
  return Utilities.formatDate(fecha, zona, 'HH:mm') + (idioma === 'en' ? ' your time' : ' en tu zona');
}

/** Busca una reserva hecha desde la web por un dato suyo (ref o clave). */
function buscarReserva_(campo, valor) {
  var lista = leer_(calId_(), new Date(Date.now() - 86400 * 1000), new Date(Date.now() + 120 * 86400 * 1000));
  for (var i = 0; i < lista.length; i++) if (datosDe_(lista[i])[campo] === valor) return lista[i];
  return null;
}

function resumenReserva_(e) {
  var j = datosDe_(e);
  return { ok: true, estado: e.tags.grx_estado, nombre: j.nombre || '', inicio: new Date(e.ini).toISOString(), tipo: j.tipo || '' };
}

/** El alumno confirma con el código (ref + codigo, desde la web) o con el enlace del correo (clave). */
function confirmar_(d) {
  var porEnlace = /^[a-f0-9]{32}$/.test(String(d.clave || ''));
  if (!porEnlace && !(/^[a-f0-9]{16}$/.test(String(d.ref || '')) && /^\d{6}$/.test(String(d.codigo || '').trim()))) throw new Error('codigo');
  var cache = CacheService.getScriptCache();
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  var e, j, ev;
  try {
    e = porEnlace ? buscarReserva_('clave', String(d.clave)) : buscarReserva_('ref', String(d.ref));
    if (!e) throw new Error('caducada');
    if (e.tags.grx_estado !== 'sinconfirmar') return Object.assign(resumenReserva_(e), { ya: true });
    ev = cal_().getEventById(e.id);
    if (!ev) throw new Error('caducada');
    // Fuera de plazo (el correo llegó tarde): vale si la hora sigue libre.
    if (caducada_(e) && diaUnico_(config_(), Utilities.formatDate(new Date(e.ini), ZONA, 'yyyy-MM-dd')).huecos.indexOf(new Date(e.ini).toISOString()) < 0) {
      ev.deleteEvent();
      cache.remove('huecos');
      throw new Error('caducada');
    }
    j = datosDe_(e);
    if (!porEnlace) {
      var clv = 'int_' + j.ref, n = Number(cache.get(clv) || 0);
      if (n >= MAX_INTENTOS) throw new Error('intentos');
      if (String(d.codigo).trim() !== j.codigo) { cache.put(clv, String(n + 1), 3600); throw new Error('codigo'); }
    }
    ev.setTitle('⏳ Solicitud · ' + j.nombre + ' (' + (TIPOS[j.tipo] || TIPOS.individual).es + ')');
    ev.setColor(CalendarApp.EventColor.YELLOW);
    ev.setTag('grx_estado', 'pendiente');
    ev.setDescription(e.descripcion.replace(/^[^\n]*/, 'Solicitud desde grx.coach/reservar (pendiente de aprobar). Correo confirmado.'));
    delete j.codigo; delete j.caduca; delete j.envios;
    ev.setTag('grx_datos', JSON.stringify(j));
    cache.remove('huecos');
  } finally {
    lock.releaseLock();
  }
  var desc = ev.getDescription();
  avisarme_('Nueva solicitud de coaching: ' + j.nombre,
    j.nombre + ' quiere una sesión el ' + fechaLarga_(new Date(e.ini), 'es') + ' (hora de España).\n\n' + desc + '\n\nAprobar o rechazar: ' + WEB + '/agenda/');
  return { ok: true, estado: 'pendiente', nombre: j.nombre, inicio: new Date(e.ini).toISOString(), tipo: j.tipo || '' };
}

function reenviar_(d) {
  if (!/^[a-f0-9]{16}$/.test(String(d.ref || ''))) throw new Error('caducada');
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  var e, j;
  try {
    e = buscarReserva_('ref', String(d.ref));
    if (!e || caducada_(e)) throw new Error('caducada');
    if (e.tags.grx_estado !== 'sinconfirmar') return Object.assign(resumenReserva_(e), { ya: true });
    j = datosDe_(e);
    if (Number(j.envios || 1) > MAX_REENVIOS) throw new Error('reenvios');
    if (!cupoCorreo_()) throw new Error('saturado');
    j.envios = String(Number(j.envios || 1) + 1);
    var ev = cal_().getEventById(e.id);
    if (!ev) throw new Error('caducada');
    ev.setTag('grx_datos', JSON.stringify(j));
  } finally {
    lock.releaseLock();
  }
  CacheService.getScriptCache().remove('int_' + j.ref); // con el correo nuevo vuelve a tener intentos
  correoCodigo_(e.tags.grx_email, j.idioma, { nombre: j.nombre, inicio: new Date(e.ini), zona: j.zona, codigo: j.codigo, clave: j.clave, caduca: Number(j.caduca) });
  return { ok: true };
}

/** «Cambiar correo»: borra la reserva sin confirmar para volver a enviarla con otro correo. */
function anular_(d) {
  if (!/^[a-f0-9]{16}$/.test(String(d.ref || ''))) return { ok: true };
  var e = buscarReserva_('ref', String(d.ref));
  if (e && e.tags.grx_estado === 'sinconfirmar') {
    var ev = cal_().getEventById(e.id);
    if (ev) ev.deleteEvent();
    CacheService.getScriptCache().remove('huecos');
  }
  return { ok: true };
}

/** La web pregunta si ya se confirmó (por si el alumno pulsó el enlace del correo en otra pestaña). */
function estadoReserva_(d) {
  if (!/^[a-f0-9]{16}$/.test(String(d.ref || ''))) throw new Error('caducada');
  var e = buscarReserva_('ref', String(d.ref));
  if (!e) throw new Error('caducada');
  if (caducada_(e)) { CacheService.getScriptCache().remove('huecos'); throw new Error('caducada'); } // que el hueco salga ya libre
  var r = resumenReserva_(e), caduca = Number(datosDe_(e).caduca || 0);
  if (r.estado === 'sinconfirmar') { r.caduca = new Date(caduca).toISOString(); r.quedan = caduca - Date.now(); }
  return r;
}

/** Borra las reservas sin confirmar que ya pasaron su plazo y el de rescate. La llama precalcular cada 5 minutos. */
function limpiarSinConfirmar_() {
  var ahora = Date.now(), borradas = 0;
  leer_(calId_(), new Date(ahora - 86400 * 1000), new Date(ahora + 120 * 86400 * 1000)).forEach(function (e) {
    if (!caducada_(e) || Number(datosDe_(e).caduca || 0) + RESCATE_MIN * 60000 > ahora) return;
    try { var ev = cal_().getEventById(e.id); if (ev) { ev.deleteEvent(); borradas++; } } catch (x) {}
  });
  if (borradas) CacheService.getScriptCache().remove('huecos');
  return borradas;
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
  return leer_(calId_(), new Date(Date.now() - 86400 * 1000), new Date(Date.now() + 120 * 86400 * 1000)).filter(function (o) {
    var e = o.tags.grx_estado;
    return (e === 'consulta' || e === 'espera') && (o.tags.grx_email || '').toLowerCase() === email.toLowerCase();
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
  var objetivo = limpio_(String(d.objetivo || '').replace(/\r?\n/g, ' '), OBJETIVO_MAX);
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
  var objetivo = limpio_(String(d.objetivo || '').replace(/\r?\n/g, ' '), OBJETIVO_MAX);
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

/**
 * Revisión en vídeo (OP.GG + una partida, sin llamada): tampoco lleva hora. Te llega por correo y Discord
 * y sale en el panel junto a las peticiones de equipo (misma clave eq_…, con tipo «revision»).
 */
function revision_(d) {
  if (d.web) return { ok: true }; // campo trampa para bots
  var nombre = limpio_(d.nombre, 40), discord = limpio_(d.discord, 40), email = limpio_(d.email, 120);
  var riot = limpio_(d.riot, 120), opgg = enlaceOpgg_(riot, limpio_(d.servidor, 6).toUpperCase());
  var partida = limpio_(d.partida, 300), rol = limpio_(d.rol, 20), objetivo = limpio_(d.objetivo, OBJETIVO_MAX);
  if (!nombre || !discord || !riot) throw new Error('faltan');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('email');
  // Como mucho 3 peticiones por correo cada 6 horas.
  var cache = CacheService.getScriptCache(), clave = 'rev_' + email.toLowerCase();
  var n = Number(cache.get(clave) || 0);
  if (n >= 3) throw new Error('limite');
  cache.put(clave, String(n + 1), 6 * 3600);

  avisarme_('Revisión de partida (9,99 €): ' + nombre, [
    'Revisión de OP.GG + partida desde grx.coach/reservar. Responde a este correo para contestarle o escríbele por Discord.',
    'Falta: cobrarle (Bizum o PayPal)' + (partida ? '.' : ' y que te pase la partida.'),
    '',
    'Nombre: ' + nombre,
    'Discord: ' + discord,
    'Correo: ' + email,
    'OP.GG: ' + (opgg || riot),
    'Partida: ' + (partida || '— (te la pasa por Discord)'),
    'Rol: ' + (rol || '—'),
    'En qué fijarse: ' + (objetivo || '—'),
    'Idioma de la web: ' + (d.idioma === 'en' ? 'inglés' : 'español')
  ].join('\n'), email);
  try {
    var id = 'eq_' + Date.now() + '_' + Math.floor(Math.random() * 1000);
    PropertiesService.getScriptProperties().setProperty(id, JSON.stringify({
      id: id, tipo: 'revision', recibido: new Date().toISOString(), nombre: nombre, discord: discord, email: email,
      riot: riot, opgg: opgg, partida: partida, rol: rol, objetivo: objetivo, idioma: d.idioma === 'en' ? 'en' : 'es' }));
  } catch (x) {}
  return { ok: true };
}

/** Peticiones de equipo y revisiones guardadas (las de más de 60 días se borran solas). */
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
  return leer_(calId_(), ini, fin).filter(function (o) {
    return o.diaEntero && o.tags.grx_estado === 'espera';
  }).map(function (o) { var j = datosDe_(o); return { nombre: o.tags.grx_nombre || j.nombre || '', discord: o.tags.grx_discord || j.discord || '' }; });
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

/** e: un evento de leer_(). */
function datosEvento_(e, calId, esCoaching) {
  var estado = esCoaching ? (e.tags.grx_estado || (/^⏳/.test(e.titulo) ? 'pendiente' : 'confirmada')) : 'ocupado';
  var o = {
    id: e.id,
    cal: calId,
    coaching: esCoaching,
    titulo: e.titulo,
    inicio: new Date(e.ini).toISOString(),
    fin: new Date(e.fin).toISOString(),
    diaEntero: e.diaEntero,
    estado: estado,
    descripcion: esCoaching ? e.descripcion : ''
  };
  if (esCoaching) {
    var j = datosDe_(e);
    ['tipo', 'nombre', 'discord', 'email', 'riot', 'servidor', 'opgg', 'rol', 'objetivo', 'idioma', 'zona', 'recordado', 'franja', 'pagado'].forEach(function (k) {
      var v = e.tags['grx_' + k] || j[k];
      if (v) o[k] = v;
    });
    // La etiqueta solo guarda el principio del comentario (Google limita su tamaño): el texto entero está en la descripción.
    var ent = o.objetivo && String(e.descripcion || '').match(/^Objetivo: ([^\n]*)/m);
    if (ent) {
      var texto = ent[1].split(/<br/i)[0].trim();
      if (texto.length > o.objetivo.length && texto.indexOf(o.objetivo.trim()) === 0) o.objetivo = texto;
    }
    if (estado === 'sinconfirmar' && j.caduca) o.caduca = new Date(Number(j.caduca)).toISOString();
  }
  return o;
}

function semana_(d) {
  var c = config_();
  var desde = new Date(d.desde), hasta = new Date(d.hasta);
  if (isNaN(desde) || isNaN(hasta) || hasta - desde > 45 * 86400 * 1000) throw new Error('rango');
  var coachId = calId_();
  var ahora = new Date(), lejos = new Date(Date.now() + 120 * 86400 * 1000);
  var hoy = Utilities.parseDate(Utilities.formatDate(ahora, ZONA, 'yyyy-MM-dd') + ' 00:00', ZONA, 'yyyy-MM-dd HH:mm');
  // Una sola lectura de COACHING GRX para la semana, las pendientes y las consultas.
  var todo = leer_(coachId, new Date(Math.min(desde, hoy)), new Date(Math.max(hasta, lejos)));
  var eventos = [];
  var vistos = {};
  entre_(todo, desde, hasta).forEach(function (e) {
    vistos[e.id] = true;
    if (caducada_(e)) return; // ya no guarda el hueco
    eventos.push(datosEvento_(e, coachId, true));
  });
  c.ocupado.forEach(function (id) {
    if (id === coachId) return;
    leer_(id, desde, hasta).forEach(function (e) {
      if (vistos[e.id]) return;
      eventos.push(datosEvento_(e, id, false));
    });
  });
  // Todas las solicitudes pendientes futuras, aunque no caigan en esta semana.
  var pendientes = entre_(todo, ahora, lejos)
    .filter(function (e) { return e.tags.grx_estado === 'pendiente'; })
    .map(function (e) { return datosEvento_(e, coachId, true); });
  var consultas = entre_(todo, hoy, lejos)
    .filter(function (e) { var s = e.tags.grx_estado; return s === 'consulta' || s === 'espera'; })
    .map(function (e) { return datosEvento_(e, coachId, true); });
  return { ok: true, zona: ZONA, config: c, eventos: eventos, pendientes: pendientes, consultas: consultas, equipos: equiposSeguro_(), huecos: huecosPublicos_().huecos };
}

/** Todas las sesiones (confirmadas y solicitudes) de un año atrás a 4 meses vista, para numerar los packs con el Excel. */
function historial_() {
  var desde = new Date(Date.now() - 365 * 86400 * 1000), hasta = new Date(Date.now() + 120 * 86400 * 1000);
  var coachId = calId_();
  var sesiones = leer_(coachId, desde, hasta).filter(function (e) { return !e.diaEntero; }).map(function (e) {
    var o = datosEvento_(e, coachId, true);
    return { id: o.id, inicio: o.inicio, titulo: o.titulo, estado: o.estado, tipo: o.tipo || '', nombre: o.nombre || '',
             discord: o.discord || '', riot: o.riot || '', pagado: o.pagado || '' };
  }).filter(function (o) { return o.estado === 'confirmada' || o.estado === 'pendiente'; });
  return { ok: true, sesiones: sesiones };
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

/** Cambia el día, la hora o la duración de una sesión (confirmada o solicitud). */
function mover_(d) {
  var ev = eventoCoaching_(d.id);
  if (ev.isAllDayEvent()) throw new Error('dia-entero');
  var inicio = new Date(d.inicio), fin = new Date(d.fin);
  if (isNaN(inicio) || isNaN(fin) || fin <= inicio || fin - inicio > 6 * 3600 * 1000) throw new Error('hora');
  var antes = ev.getStartTime();
  ev.setTime(inicio, fin);
  var estado = ev.getTag('grx_estado') || 'confirmada';
  if (estado === 'confirmada' && inicio.getTime() !== antes.getTime()) {
    // El recordatorio vuelve a tocar para la nueva hora (o no hace falta si queda muy cerca).
    if (inicio.getTime() - Date.now() < RECORDATORIO_HORAS * 3600 * 1000) ev.setTag('grx_recordado', 'no-hacia-falta');
    else if (ev.getTag('grx_recordado')) ev.deleteTag('grx_recordado');
  }
  CacheService.getScriptCache().remove('huecos');
  var email = ev.getTag('grx_email');
  if (email && d.avisar && estado === 'confirmada') {
    correoAlumno_(email, dato_(ev, 'idioma') || 'es', 'cambiada', datosCorreo_(ev, d.nota));
  }
  var otroDia = Utilities.formatDate(antes, ZONA, 'yyyy-MM-dd') !== Utilities.formatDate(inicio, ZONA, 'yyyy-MM-dd');
  return { ok: true, espera: otroDia ? avisarListaEspera_(antes) : [] };
}

/**
 * Corrige los datos de una sesión o solicitud: título, nombre, Discord y correo (solo los que vengan).
 * Sirve para nombres mal escritos o para poner bien el número del pack.
 */
function editar_(d) {
  var ev = eventoCoaching_(d.id);
  var out = { ok: true };
  if (d.titulo !== undefined) {
    var t = limpio_(d.titulo, 120);
    if (!t) throw new Error('faltan');
    ev.setTitle(t);
    out.titulo = t;
  }
  var j = juntos_(ev), cambia = false;
  ['nombre', 'discord'].forEach(function (k) {
    if (d[k] === undefined) return;
    var v = limpio_(d[k], 40);
    if (k === 'nombre' && !v) throw new Error('faltan');
    if (ev.getTag('grx_' + k)) ev.setTag('grx_' + k, v); // eventos antiguos: una etiqueta por dato
    if (v) j[k] = v; else delete j[k];
    cambia = true;
    out[k] = v;
  });
  if (cambia) ev.setTag('grx_datos', JSON.stringify(j));
  if (d.email !== undefined) {
    var email = limpio_(d.email, 120);
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('correo');
    if (email) ev.setTag('grx_email', email); else if (ev.getTag('grx_email')) ev.deleteTag('grx_email');
    out.email = email;
  }
  return out;
}

/** Marca de pago: «no» = sin pagar, cualquier otro texto = pagada (ese texto es la nota), vacío = sin marcar. */
function pagado_(d) {
  var ev = eventoCoaching_(d.id);
  var v = limpio_(d.pagado, 80);
  if (v) ev.setTag('grx_pagado', v);
  else if (ev.getTag('grx_pagado')) ev.deleteTag('grx_pagado');
  return { ok: true, pagado: v };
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

/** Parte un texto en mensajes de como mucho max caracteres (Discord no admite más de 2000), sin cortar palabras. */
function trozos_(texto, max) {
  var out = [];
  while (texto.length > max) {
    var k = Math.max(texto.lastIndexOf('\n', max), texto.lastIndexOf(' ', max));
    if (k < max / 2) k = max;
    out.push(texto.slice(0, k));
    texto = texto.slice(k).trim();
  }
  if (texto) out.push(texto);
  return out;
}

function avisarme_(asunto, cuerpo, responderA) {
  try { MailApp.sendEmail(Session.getEffectiveUser().getEmail(), asunto, cuerpo, responderA ? { replyTo: responderA, name: 'GRX Reservas' } : { name: 'GRX Reservas' }); } catch (x) {}
  var hook = PropertiesService.getScriptProperties().getProperty('DISCORD_WEBHOOK');
  if (hook) {
    try {
      trozos_('**' + asunto + '**\n' + cuerpo, 1900).forEach(function (t) {
        UrlFetchApp.fetch(hook, { method: 'post', contentType: 'application/json', muteHttpExceptions: true,
          payload: JSON.stringify({ content: t, allowed_mentions: { parse: [] } }) });
      });
    } catch (x) {}
  }
}

/* Textos de los correos al alumno. Cámbialos aquí si quieres otro tono.
   {nombre} {cuando} {hora} y {nota} se rellenan solos; cada elemento del array es un párrafo. */
var CORREOS = {
  es: {
    codigo: { asunto: 'Confirma tu sesión de coaching · código {codigo}', botones: ['confirmar'], parrafos: [
      'Hola {nombre}:',
      'Para reservar tu sesión del <b>{cuando}</b> solo falta un paso: confirmar tu correo.',
      '{codigo}',
      'Escribe este código en la web o pulsa el botón de abajo.',
      'Te guardo el hueco hasta las <b>{limite}</b>. ¿Has visto tarde este correo? Pulsa el botón igualmente: si nadie ha cogido la hora, sigue siendo tuya.',
      'Si no has pedido esta sesión, ignora este correo.'] },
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
      'Puedes elegir otra hora en la web.'] },
    cambiada: { asunto: 'Cambio de hora de tu coaching · {cuando}', botones: ['discord', 'calendario'], parrafos: [
      'Hola {nombre}:',
      'Tu sesión pasa al <b>{cuando}</b>. La hacemos por Discord, como siempre.',
      '{nota}',
      'Si esa hora no te viene bien, avísame por Discord.'] }
  },
  en: {
    codigo: { asunto: 'Confirm your coaching session · code {codigo}', botones: ['confirmar'], parrafos: [
      'Hi {nombre},',
      'To book your session on <b>{cuando}</b> there is one step left: confirm your email.',
      '{codigo}',
      'Type this code on the website or press the button below.',
      'I am holding the slot until <b>{limite}</b>. Seeing this email late? Press the button anyway: if nobody has taken the time, it is still yours.',
      'If you did not request this session, ignore this email.'] },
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
      'You can pick another time on the website.'] },
    cambiada: { asunto: 'New time for your coaching · {cuando}', botones: ['discord', 'calendario'], parrafos: [
      'Hi {nombre},',
      'Your session moves to <b>{cuando}</b>. We will do it on Discord as usual.',
      '{nota}',
      'If that time does not work for you, let me know on Discord.'] }
  }
};

var BOTONES = {
  confirmar:  { es: 'Confirmar mi sesión', en: 'Confirm my session', color: '#A92538', texto: '#FFFFFF' },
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
    // SEQUENCE sube con el tiempo: si la sesión cambia de hora, Apple/Outlook actualizan el evento en vez de duplicarlo.
    'SEQUENCE:' + Math.floor(Date.now() / 60000), 'LAST-MODIFIED:' + utc_(new Date()),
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
    var valores = { nombre: datos.nombre || '', cuando: cuando, hora: hora, nota: datos.nota || '', dia: datos.dia || '', franja: datos.franja || '',
                    codigo: datos.codigo || '', limite: datos.limite || '' };
    return t.replace(/\{(nombre|cuando|hora|nota|dia|franja|codigo|limite)\}/g, function (m, k) { return f(valores[k]); });
  };
  var parrafos = p.parrafos.filter(function (t) { return t !== '{nota}' || datos.nota; });
  var enlaces = { discord: DISCORD, reservar: WEB + '/reservar/' };
  if (datos.enlace) enlaces.confirmar = datos.enlace;
  if (datos.fin) enlaces.calendario = enlaceCalendario_(datos, idioma);
  var botones = p.botones.filter(function (b) { return enlaces[b]; });

  var texto = parrafos.map(function (t) {
    if (t === '{codigo}') return (idioma === 'en' ? 'Your code: ' : 'Tu código: ') + datos.codigo;
    return rellenar(t.replace(/<\/?b>/g, ''), false);
  }).join('\n\n') + '\n\n' +
    botones.map(function (b) { return BOTONES[b][idioma] + ': ' + enlaces[b]; }).join('\n') + '\n\nGRX · grx.coach';

  var html =
    '<div style="background:#f4efec;padding:24px 12px;font-family:Arial,Helvetica,sans-serif">' +
    '<div style="max-width:520px;margin:0 auto;background:#ffffff;border-radius:14px;overflow:hidden;border:1px solid #e6dcd8">' +
    '<div style="background:#0B0708;padding:18px 24px;border-bottom:3px solid #A92538">' +
    '<span style="color:#DCB46A;font-weight:800;font-size:16px;letter-spacing:2px">GRX COACHING</span></div>' +
    '<div style="padding:24px;color:#2a1a1d;font-size:15px;line-height:1.55">' +
    parrafos.map(function (t) {
      if (t === '{codigo}') return '<p style="margin:4px 0 18px;text-align:center"><span style="display:inline-block;padding:12px 22px;border-radius:12px;background:#0B0708;color:#DCB46A;font-size:32px;font-weight:800;letter-spacing:8px;font-family:Consolas,Menlo,monospace">' + html_(datos.codigo) + '</span></p>';
      return '<p style="margin:0 0 14px">' + rellenar(t, true) + '</p>';
    }).join('') +
    '<div style="padding-top:6px">' +
    botones.map(function (b) {
      return '<a href="' + html_(enlaces[b]) + '" style="display:inline-block;margin:0 8px 10px 0;padding:12px 20px;border-radius:999px;background:' +
        BOTONES[b].color + ';color:' + BOTONES[b].texto + ';font-weight:700;text-decoration:none">' + BOTONES[b][idioma] + '</a>';
    }).join('') + '</div>' +
    (clave === 'confirmada' || clave === 'cambiada' ? '<p style="margin:10px 0 0;color:#8a7a76;font-size:12px">' +
      (idioma === 'en' ? 'An .ics file is attached for Apple Calendar or Outlook.' : 'Va adjunto un archivo .ics para Apple Calendar u Outlook.') + '</p>' : '') +
    '</div><div style="padding:14px 24px;background:#faf6f4;color:#8a7a76;font-size:12px">GRX · <a href="' + WEB + '" style="color:#A92538">grx.coach</a></div>' +
    '</div></div>';

  var opciones = { name: 'GRX Coaching', htmlBody: html };
  if ((clave === 'confirmada' || clave === 'cambiada') && datos.fin) opciones.attachments = [ics_(datos, idioma)];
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

function instalarPrecalculo_() {
  var ya = ScriptApp.getProjectTriggers().some(function (t) { return t.getHandlerFunction() === 'precalcular'; });
  if (!ya) ScriptApp.newTrigger('precalcular').timeBased().everyMinutes(5).create();
  return ya ? 'ya estaba activo' : 'activado ahora';
}

/* Ejecútala a mano desde el editor: concede permisos, activa los recordatorios y comprueba que todo va. */
function probar() {
  Logger.log('Calendario: ' + cal_().getName());
  Logger.log('Token configurado: ' + !!PropertiesService.getScriptProperties().getProperty('ADMIN_TOKEN'));
  Logger.log('Huecos: ' + calcularHuecos_(config_()).length);
  Logger.log('Recordatorios: ' + instalarRecordatorios_());
  Logger.log('Huecos precalculados cada 5 min: ' + instalarPrecalculo_());
  Logger.log('Calendar API: ' + (apiCalendario_() ? 'activada (lectura rápida)' : 'NO activada: añádela en Servicios (ver LEEME.md)'));
}

/**
 * Ejecútala a mano tras activar la Calendar API: lee los próximos 30 días de cada calendario
 * de las dos formas (rápida y antigua) y dice si salen iguales y cuánto tarda cada una.
 */
function probarRapido() {
  if (!apiCalendario_()) { Logger.log('La Calendar API no está activada: Servicios → + → Google Calendar API → Añadir.'); return; }
  var c = config_(), desde = new Date(), hasta = new Date(Date.now() + 30 * 86400 * 1000), todoBien = true;
  var clave = function (e) {
    var t = {}; Object.keys(e.tags).sort().forEach(function (k) { if (/^grx_/.test(k)) t[k] = e.tags[k]; });
    return [e.id, e.titulo, e.ini, e.fin, e.diaEntero, e.rechazado, JSON.stringify(t)].join(' | ');
  };
  c.ocupado.forEach(function (id) {
    var t0 = Date.now(), a = leerApi_(id, desde, hasta), t1 = Date.now(), b = leerApp_(id, desde, hasta), t2 = Date.now();
    var ka = a.map(clave).sort(), kb = b.map(clave).sort();
    var soloApi = ka.filter(function (x) { return kb.indexOf(x) < 0; }), soloApp = kb.filter(function (x) { return ka.indexOf(x) < 0; });
    Logger.log(id + ': ' + a.length + ' eventos. Rápida ' + (t1 - t0) + ' ms · antigua ' + (t2 - t1) + ' ms');
    if (soloApi.length || soloApp.length) {
      todoBien = false;
      soloApi.slice(0, 5).forEach(function (x) { Logger.log('  solo en la rápida: ' + x); });
      soloApp.slice(0, 5).forEach(function (x) { Logger.log('  solo en la antigua: ' + x); });
    }
  });
  var t3 = Date.now(); precalcular();
  Logger.log('Cálculo de huecos completo: ' + (Date.now() - t3) + ' ms');
  Logger.log(todoBien ? 'TODO IGUAL: puedes crear la nueva versión.' : 'HAY DIFERENCIAS: pásale este registro a Claude antes de crear la versión.');
}

/* Opcional: mándate a ti los correos de ejemplo para ver cómo quedan (no toca el calendario). */
function probarCorreos() {
  var yo = Session.getEffectiveUser().getEmail();
  var ini = new Date(Date.now() + 2 * 86400 * 1000);
  var datos = { nombre: 'Alumno de prueba', inicio: ini, fin: new Date(ini.getTime() + 60 * 60000), zona: 'America/Mexico_City', nota: 'Esto es un mensaje tuyo de ejemplo.', id: 'prueba',
                codigo: '482913', limite: '18:30', enlace: WEB + '/reservar/?demo' };
  ['codigo', 'confirmada', 'recordatorio', 'rechazada'].forEach(function (k) { correoAlumno_(yo, 'es', k, datos); });
  Logger.log('Enviados 4 correos de ejemplo a ' + yo);
}
