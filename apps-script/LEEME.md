# Reservas de grx.coach · instalación (una vez, ~10 min)

`grx.coach/reservar/` (alumnos) y `grx.coach/agenda/` (tu panel) guardan todo en tu calendario
**COACHING GRX** a través de este script de Google. Es gratis y no necesita servidor.

1. Entra en <https://script.google.com> con **gzlbernal@gmail.com** (la cuenta dueña de COACHING GRX)
   → **Nuevo proyecto**. Ponle de nombre `GRX Reservas`.
2. Borra lo que haya en `Código.gs` y pega el contenido de `Codigo.gs`.
3. ⚙️ **Configuración del proyecto** → marca «Mostrar el archivo de manifiesto appsscript.json».
   Vuelve al editor, abre `appsscript.json` y pega el de esta carpeta.
4. ⚙️ **Configuración del proyecto → Propiedades del script → Añadir propiedad**:
   - `ADMIN_TOKEN` = una contraseña larga inventada por ti. Es la del panel `/agenda/`.
   - (Opcional) `DISCORD_WEBHOOK` = URL de un webhook de un canal privado de tu servidor,
     si quieres que te avise ahí de cada solicitud (Ajustes del canal → Integraciones → Webhooks).
5. En el editor elige la función `probar` y pulsa **Ejecutar**. Google pedirá permisos
   (calendario, enviar correos, tareas programadas): acéptalos. En el registro debe salir
   «Calendario: COACHING GRX» y «Recordatorios: activados ahora».
   Opcional: ejecuta `probarCorreos` para recibir en tu correo los 4 correos de ejemplo.
6. **Implementar → Nueva implementación** → tipo **Aplicación web**:
   - Ejecutar como: **Yo**
   - Quién tiene acceso: **Cualquier usuario**
   Copia la URL que acaba en `/exec`.
7. Pega esa URL en `reservar/config.js` (`api: "https://script.google.com/macros/s/…/exec"`).
8. Abre `/agenda/`, entra con tu `ADMIN_TOKEN` y pulsa **Horario** para poner tus horas.

## Lectura rápida (Calendar API) y huecos precalculados

Para que la agenda y el calendario de reservas carguen rápido:

1. En el editor, a la izquierda, **Servicios → +** → **Google Calendar API** → **Añadir**
   (deja el nombre `Calendar`). Si pegas el `appsscript.json` de esta carpeta ya va incluido.
2. Ejecuta `probar`: instala el activador `precalcular` (cada 5 min deja los huecos calculados)
   y dice si la Calendar API está activada.
3. Ejecuta `probarRapido`: lee 30 días de cada calendario de las dos formas y compara.
   Tiene que acabar en «TODO IGUAL». Si sale «HAY DIFERENCIAS», no crees la versión.

Sin la Calendar API todo sigue funcionando, solo que más lento.

## Si cambias el código

1. Pega el código nuevo (y `appsscript.json` si ha cambiado) y guarda.
2. Ejecuta `probar` otra vez por si pide permisos nuevos.
3. Implementar → **Gestionar implementaciones** → lápiz → Versión: **Nueva versión** → Implementar.
   Así la URL no cambia.

## Cómo funciona

- Huecos libres = tu horario semanal − lo que haya en los calendarios marcados como
  «ocupado» (por defecto COACHING GRX y el principal). Los eventos de día entero no bloquean.
- **Horario por semanas**: en «Horario» eliges si cambias el horario normal (todas las semanas) o solo una
  semana concreta. La semana con horario propio manda sobre el normal; al pasar, se borra sola.
- Al reservar se crea «🔒 Sin confirmar · Nombre (tipo)» en gris en COACHING GRX, que bloquea el
  hueco 10 minutos (`CONFIRMAR_MIN`), y al alumno le llega un correo con un código de 6 cifras y un botón.
  Si lo confirma (código en la web o botón del correo) pasa a «⏳ Solicitud · Nombre (tipo)» en
  amarillo y te llega el aviso por correo (y Discord, si pusiste el webhook). Si no confirma,
  el hueco se libera y a ti no te llega nada. El botón del correo sigue valiendo 60 minutos más
  (`RESCATE_MIN`) si nadie ha cogido la hora, por si el correo llega tarde; después `precalcular` la borra
  (hasta entonces puede verse en gris en Google Calendar, pero no bloquea ni sale en la agenda).
- Si el alumno recarga o cierra la página, al volver sigue en la pantalla del código. Y si reserva otra
  hora con el mismo correo, la nueva sustituye a la que tuviera sin confirmar.
- Contra reservas falsas: como mucho 5 reservas sin confirmar a la vez entre todos, 40 correos
  con código al día, 3 reenvíos por reserva, 5 intentos de código y 2 solicitudes pendientes por
  correo. Se cambian arriba en `Codigo.gs` (CONFIRMAR_MIN, MAX_SIN_CONFIRMAR…).
- Al aprobarla pasa a «Coaching · Nombre (sesión 1/3)» y el alumno recibe la confirmación.
  Si la rechazas, se borra y le llega un aviso.
- Recordatorio al alumno el mismo día, 5 h antes (`RECORDATORIO_HORAS`). Nunca antes de las 9:00;
  si la sesión es antes de las 10:00, la víspera a las 21:00. Si apruebas con menos de 5 h de margen,
  no se manda. Lo revisa una tarea de Google cada 15 minutos (`recordatorios`).
- El correo de confirmación lleva botón «Añadir a Google Calendar» y un .ics adjunto (Apple/Outlook).
- Si el alumno no está en España, los correos le dicen también su hora local.
- Días «bajo petición» (en Horario, en un día sin horas): el alumno elige el día y una franja
  (mañana, tarde o me da igual). Se apunta «❔ Consulta · Nombre (tarde)» como evento de día entero en COACHING GRX,
  te llega correo + Discord y al alumno un correo de «consulta recibida».
- Días completos: salen tachados y el alumno puede apuntarse a la lista de espera
  («⌛ Lista de espera · Nombre», día entero). Te avisa solo a ti; el alumno no recibe correo.
  Si cancelas o rechazas una sesión ese día, te llega «Hueco liberado» con quién espera.
- Las consultas y la lista de espera no bloquean huecos. En el panel salen en «Consultas y lista de espera»:
  «Asignar hora» (rellena sus datos y la quita de la lista) o «Quitar de la lista». Máximo 2 abiertas por correo.
- Sesión de equipo: no elige día ni hora. Es un formulario corto (contacto, equipo, para qué, elo,
  disponibilidad y qué quieren trabajar) que te llega por correo y Discord. Si respondes al correo,
  le contestas directamente. Al alumno no le llega nada. Máximo 3 mensajes por correo cada 6 h.
  También sale en el panel, en «Consultas y lista de espera» (se guarda en Propiedades del script
  con claves `eq_…` y se borra sola a los 60 días): «Asignar hora» o «Quitar de la lista».
- **Comentario del alumno**: hasta 2000 caracteres (`OBJETIVO_MAX` en `Codigo.gs` y `maxlength` en
  `reservar/index.html`; cámbialos a la vez). Si no cabe en un mensaje de Discord, llega en varios.
- **Revisión de partida** (9,99 €, OP.GG + una partida, sin llamada): formulario sin día ni hora, como el de
  equipo. Te llega por correo y Discord y sale en «Consultas y lista de espera» hasta que pulses «Hecha,
  quitar de la lista» (o a los 60 días). Al alumno no le llega nada: escríbele tú para el pago. El plazo
  de 48 h está en los textos de `js/i18n.js`, `index.html` y `reservar/`.
- **Cambiar hora** (en una sesión o una solicitud del panel): mueve el evento en COACHING GRX. En las
  confirmadas puedes avisar al alumno con el correo «cambiada» (lleva la nueva hora y el .ics), y el
  recordatorio se vuelve a programar para la nueva hora. Si la pasas a otro día y el día viejo tenía lista
  de espera, te llega el aviso de «Hueco liberado».
- **Pagos**: cada sesión confirmada se puede marcar «Pagada» o «Sin pagar». Se guarda en el evento
  (etiqueta `grx_pagado`), así que se ve igual desde el móvil. En la caja «Pagos» del panel conectas tu
  Excel de finanzas: el navegador lee la hoja «Coaching Ingresos» (el archivo no sale de tu ordenador)
  y cruza cada sesión con los cobros por el nick entre paréntesis — `FRANCISCO S. R. (kikosioke)` — y
  por el importe (60 € = pack 5, 40 € = pack 3, 15 € = suelta; «Pack 3» en Notas manda sobre el importe).
  Lo que cuadra sale en dorado y ya elegido en el desplegable «Pago»: en una sesión se marca al pulsar
  «Guardar pack y pago»; al aprobar una solicitud o apuntar una sesión se guarda con ella. En Chrome/Edge
  recuerda el archivo y basta con «Actualizar».
- **Numerar packs**: el panel pide el historial de sesiones (acción `historial`: un año atrás y 4 meses
  vista) y reparte los cobros por orden: cada Bizum da sus sesiones y cada sesión gasta una del cobro más
  antiguo que aún tenga. Así, si alguien pagó un pack de 5 y ya lleva 2, la siguiente sale como «3/5» al
  aprobar la solicitud o al asignarla a mano. La caja «Pagos» lista también lo pagado y aún sin reservar
  (pulsando se abre «Asignar» con la sesión que toca) y los nicks con sesiones sin ningún cobro (90 días).
  Tu marca manda: «Sin pagar» y «Pagada (fuera del Excel)» no gastan cobros, y elegir un cobro liga la
  sesión a él aunque el nick no coincida. Al guardar, el título se pone con el número elegido.
- **Editar datos** (sesiones y solicitudes): corrige nombre, título, Discord y correo (acción `editar`).
  No se avisa al alumno. El nombre corregido es el que usan después los correos y el cruce con el Excel.
- El .ics de los correos lleva SEQUENCE, para que al cambiar la hora Apple/Outlook actualicen el evento.
- Como mucho 2 solicitudes pendientes por correo. Hay un campo oculto que frena a los bots.
- Los textos de los correos están al final de `Codigo.gs` (`CORREOS`).
- Velocidad: los datos de cada evento van juntos en la etiqueta `grx_datos` (estado, correo, objetivo
  y recordatorio siguen sueltos), porque cada etiqueta es una llamada a Google. Al reservar solo se
  comprueba ese día. La web pasa a «Enviando…» al momento y avisa al script al abrir el formulario
  para que esté despierto.
- La contraseña y el webhook viven solo en Propiedades del script, nunca en el repo (es público).
