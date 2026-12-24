const LANG_KEY = "grx-lang";

const translations = {
  es: {
    "meta.title": "Coaching LoL en español · Coach de jungla Grandmaster | GRX",
    "meta.description": "Coaching individual de LoL en español para todos los roles con GRX, jungla Grandmaster y head coach de Oxygen Gaming. VOD review y macro sobre tus partidas. Desde 15€.",
    "nav.work": "Qué trabajamos",
    "nav.about": "Sobre mí",
    "nav.content": "Contenido",
    "cta.book": "Reserva tu sesión",
    "lang.label": "Idioma",
    "tools.label": "Herramientas",
    "tools.board": "Pizarra táctica",
    "tools.boardDesc": "Explica jugadas sobre la Grieta",
    "tools.scouting": "Scouting",
    "tools.scoutingDesc": "Para equipos, con contraseña",
    "hero.eyebrow": "Coaching individual de League of Legends",
    "hero.title": "Coaching de LoL para todos los roles, con un <span class=\"accent\">Grandmaster</span>",
    "hero.lead": "Soy Gonzalo <strong>“GRX”</strong>, <strong>head coach de Oxygen Gaming</strong> en el Circuito Tormenta y jugador asiduo de alto nivel.",
    "hero.watch": "Ver un coaching completo",
    "hero.photoAlt": "Gonzalo “GRX”, coach de League of Legends",
    "stats.label": "Datos de GRX",
    "stats.peak": "Peak en SoloQ EUW",
    "stats.europe": "de Europa",
    "stats.uni": "Campeón Liga Universitaria",
    "stats.years": "de experiencia competitiva",
    "stats.yearsUnit": "años",
    "work.title": "Lo que se ve en una sesión",
    "work.lead": "Todo sale de tus propias partidas: las revisamos juntos y paramos en cada decisión que importa, juegues el rol que juegues.",
    "work.t1.title": "Toma de decisiones",
    "work.t1.body": "Qué hacer en cada momento de la partida y por qué, en lugar de jugar con el piloto automático.",
    "work.t2.title": "Fase de líneas y matchups",
    "work.t2.body": "Cómo jugar tu enfrentamiento: intercambios, gestión de oleadas y cuándo puedes salir de línea.",
    "work.t3.title": "Lectura de mapa y macro",
    "work.t3.body": "Mirar el minimapa con intención: dónde está el peligro, dónde está tu oportunidad y hacia dónde mover la partida.",
    "work.t4.title": "Control de objetivos",
    "work.t4.body": "Preparar dragones, Barón y torres con tiempo: visión, prioridad de línea y cuándo vale más cederlos.",
    "work.t5.title": "Peleas y posicionamiento",
    "work.t5.body": "Tu papel en cada pelea según tu campeón y tu composición, y desde dónde tienes que jugarla.",
    "work.t6.title": "Jungla, a fondo",
    "work.t6.body": "Es mi especialidad: pathing, ganks, tracking y shotcalling. <a href=\"coaching-jungla/\" class=\"link-inline\">Coaching de jungla →</a>",
    "rift.title": "Date una vuelta por la Grieta",
    "rift.lead": "Como en el juego: haz clic (o toca) para mover a Graves y pulsa un campamento para limpiarlo.",
    "rift.alt": "Mapa de la Grieta del Invocador visto desde arriba, con los campamentos de jungla",
    "rift.c.red": "Rojo",
    "rift.c.wolves": "Lobos",
    "rift.c.blue": "Azul",
    "rift.c.eblue": "Azul rival",
    "rift.c.egromp": "Gromp rival",
    "rift.c.ewolves": "Lobos rivales",
    "rift.c.eraptors": "Raptors rivales",
    "rift.c.ered": "Rojo rival",
    "rift.c.dragon": "Dragón",
    "rift.c.baron": "Barón",
    "rift.camps": "Campamentos",
    "rift.hint": "<span class=\"rift-hint-dot\"></span>Haz clic en el mapa o en un campamento",
    "rift.key.mine": "<span class=\"rift-key teal\"></span>Tu jungla",
    "rift.key.enemy": "<span class=\"rift-key red\"></span>Jungla rival",
    "rift.key.obj": "<span class=\"rift-key neutral\"></span>Objetivos y scuttles",
    "fit.title": "Si te pasa esto, la sesión es para ti",
    "fit.lead": "Los cuatro problemas que más veo en SoloQ, en cualquier rol, y lo que hacemos con ellos.",
    "fit.p1": "Ganas tu línea pero no sabes qué hacer después.",
    "fit.s1": "Aprendes a convertir tu ventaja en presión sobre el mapa y en objetivos.",
    "fit.p2": "Mueres a jugadas que podías haber visto venir.",
    "fit.s2": "Trabajamos tu lectura de mapa para saber cuándo jugar agresivo y cuándo seguro.",
    "fit.p3": "En las peleas no sabes dónde colocarte.",
    "fit.s3": "Definimos tu papel en cada pelea según tu campeón y tu composición.",
    "fit.p4": "Ganas el early y aun así pierdes la partida.",
    "fit.s4": "Convertimos tu ventaja en un plan claro para cerrar.",
    "fit.note": "<strong>Da igual tu rango y tu rol.</strong>",
    "why.photoAlt": "GRX con UCAM University celebrando un título en el escenario",
    "why.title": "Te enseño lo que uso cada día en competitivo",
    "why.lead": "En SoloQ he llegado a Grandmaster (top 500 de Europa, peak 1350 LP). Como head coach trabajo cada semana con los cinco roles: draft, preparación de rivales y revisión de partidas.",
    "why.how": "Coacheo desde mi propia experiencia jugando SoloQ cada día, aplicando lo aprendido en la escena competitiva, no hace falta un manual ni aprender la teoría completa. Me adapto a cualquier situación.",
    "why.y2022": "UCAM Esports Academy<span>Debut en competitivo como jungla</span>",
    "why.y2023": "Superliga con UCAM Esports<span>Suplente en el primer equipo, en la máxima categoría nacional</span>",
    "why.y2024": "Bicampeón de la Liga Universitaria<span>Con UCAM University</span>",
    "why.y2026": "Tricampeón universitario y top 3 en el Circuito Tormenta<span>Y empiezo a compaginarlo con el coaching individual</span>",
    "why.today": "Hoy",
    "why.now": "Head coach de Oxygen Gaming<span>Número 1 del Circuito Tormenta · <a href=\"https://x.com/GamingOxygen/status/2118726121470447859\" target=\"_blank\" rel=\"noopener\" class=\"link-inline\">ver el anuncio ↗</a></span>",
    "why.leaguepedia": "Mi Leaguepedia ↗",
    "reviews.title": "Lo que dicen mis alumnos",
    "reviews.lead": "Desde Platino hasta jugadores pro.",
    "reviews.from.d1": "De Diamante 1 a",
    "reviews.from.d2": "De Diamante 2 a",
    "reviews.from.up": "Ascenso a",
    "reviews.rank.diamond": "Diamante",
    "reviews.in2": "en 2 sesiones",
    "reviews.since": "505 LP, desde la review",
    "reviews.chart": "Su subida en cuatro puntos: Diamante 1 con 56 LP, Master con 57 LP, Master con 247 LP y Master con 505 LP",
    "reviews.pangolin": "Me ha cambiado bastante la forma de jugar: ahora invado y busco hacer plays en early en vez de estar solo farmeando. Y que nadie piense que es solo para gente de elo alto, da igual que estés en hierro, plata o donde sea: se adapta a tu nivel.",
    "reviews.clyo": "Te apunta todo lo que fallas en cada momento de la partida, te explica por qué es un fallo, sus consecuencias y cómo mejorarlo.",
    "reviews.jene": "Se prepara las sesiones de antes, lo que se agradece, porque al empezar ya se va a los puntos importantes. Siento que podré seguir subiendo.",
    "reviews.eltiticoca": "Soy main mid y me ha ayudado un montón en fase de líneas. Además, su visión del mapa ayuda muchísimo a saber cómo jugar alrededor del jungla rival. Súper recomendado.",
    "reviews.xjoaan": "Me explicó las bases de mid y la gestión de oleadas de forma muy clara y fácil de entender. Además, es un tío muy majo y cercano.",
    "reviews.emiliomtz3": "Más allá de decirme lo que hago mal, me ha ayudado a entender el porqué detrás de cada decisión: timings, control de oleadas, lectura de mapa. Me llevo una hoja de ruta muy clara para subir de elo sin frustrarme.",
    "reviews.dopamminee": "Hemos trabajado varios conceptos con un análisis detenido y con un plan para ver qué se puede mejorar en las próximas sesiones. 10/10.",
    "reviews.tag.midmain": "Main mid",
    "reviews.tag.discord": "Review en Discord",
    "reviews.more": "Ver todas las reviews",
    "hero.blade.mid": "Coaching de mid",
    "hero.blade.jg": "Coaching de jungla",
    "reviews.kymist": "Después de 3 sesiones entiendo cómo y por qué tomar decisiones en la jungla. Revisamos varias partidas en cada sesión y pasé de jugar totalmente pasivo a castigar al jungla enemigo en cada error.",
    "reviews.role.kymist": "Platino → Diamante",
    "reviews.sora": "Entré pensando que necesitaba mejorar mecánicas y acabé entendiendo que el problema era cómo tomaba decisiones. Gonzalo te explica el porqué de cada jugada y, sobre todo, te enseña a pensar por tu cuenta.",
    "reviews.solet": "Con unas pocas recomendaciones de builds y algo de micro, por fin soy competente con Qiyana en mi elo y me veo en lobbies más altos.",
    "reviews.role.solet": "+604 LP en 30 días",
    "reviews.tempest": "Me ha resuelto muchos problemas que tenía para subir en Master. Se mira tus partidas y analiza cada error para que no lo vuelvas a cometer.",
    "reviews.quevedo": "Gonzalo me ha ayudado muchísimo a corregir mis errores de macro y a no tiltearme en mis partidas. Te explica el control de objetivos y la toma de decisiones de una forma súper clara.",
    "reviews.simpy": "Conozco a Gonzalo de la escena competitiva, sus sesiones van directas al grano, sin teoría vacía.",
    "reviews.sagiri": "Te analiza a fondo tus partidas, se prepara las sesiones y te dice con claridad en qué deberías mejorar. Vale mucho la pena.",
    "reviews.role.student": "Alumno",
    "reviews.polak": "Mejor de lo que me esperaba. Te da una visión del juego diferente a lo que los coach normales te dicen. Es realista y aplicable a las partidas.",
    "content.title": "Mira una sesión completa, sin cortes",
    "content.lead": "Subo coachings íntegros a YouTube para que veas exactamente cómo trabajo antes de reservar. Gratis, y con claves que puedes aplicar en tu próxima partida.",
    "content.v1.thumbAlt": "Miniatura: coaching a un jungla Master con Graves",
    "content.play": "Reproducir vídeo",
    "content.free": "Gratis",
    "content.v1.tag": "Coaching completo · Jungla",
    "content.v1.title": "Coaching a un jungla Master: análisis de scrim con Graves",
    "content.v1.body": "Analizo una scrim de Pangolin, jungla Master con peak de 1000 LP, jugando Graves. Nos centramos en cómo jugar el personaje y en cuándo aprovechar sus ventanas:",
    "content.v1.f1": "Cuándo pelear y cuándo farmear",
    "content.v1.f2": "Cómo convertir tu ventaja en objetivos",
    "content.v1.f3": "Tips y básicos de Graves en la jungla",
    "content.watchYt": "Ver en YouTube ↗",
    "content.subscribe": "Suscríbete al canal ↗",
    "content.v2.thumbAlt": "Miniatura: coaching a un jungla con Bel'Veth",
    "content.v2.tag": "Coaching individual · Jungla",
    "content.v2.title": "Así se gana el early siendo jungla: coaching con Bel'Veth",
    "content.v2.body": "Coaching individual con Sagiri, jungla con peak Diamante, jugando Bel'Veth. Preparamos el plan de partida desde el minuto uno:",
    "content.v2.f1": "Hacia dónde hacer el full clear",
    "content.v2.f2": "Cuándo invadir al jungla rival",
    "content.v2.f3": "El ward que te salva de los invades",
    "content.v4.thumbAlt": "Miniatura: coaching de mid con Locke, runas y builds",
    "content.v4.tag": "Coaching completo · Mid",
    "content.v4.title": "Coaching de mid con Locke: deja de copiar runas y builds",
    "content.v4.body": "Un mid de Esmeralda que gana por mecánicas y juega en automático. Revisamos su partida contra Galio y le explico el porqué de cada decisión:",
    "content.v4.f1": "Runas y objetos: qué hace cada uno y cuándo cambia",
    "content.v4.f2": "Oleadas, bounce back y cuándo hacer roam",
    "content.v4.f3": "Por qué te faltan CS aunque ganes la línea",
    "content.v3.thumbAlt": "Miniatura: coaching de mid con Ekko, ventanas con asesinos",
    "content.v3.tag": "Coaching completo · Mid",
    "content.v3.title": "Coaching de mid con Ekko: rotaciones y ventanas con asesinos",
    "content.v3.body": "Revisamos una partida de Ekko contra Yone, desde el plan de partida en el draft hasta el late game. Al final analizamos también una partida mía de Ekko:",
    "content.v3.f1": "Cómo trackear al jungla enemigo siendo mid",
    "content.v3.f2": "Ventanas de roam y de trade contra Yone",
    "content.v3.f3": "Orden de objetos y combos de Ekko",
    "content.filter": "Filtrar por rol",
    "content.role.all": "Todos",
    "content.role.top": "Top",
    "content.role.jungla": "Jungla",
    "content.role.mid": "Mid",
    "content.role.adc": "ADC",
    "content.role.support": "Support",
    "content.clips.title": "Clips de un minuto",
    "content.clips.lead": "Consejos rápidos de LoL y momentos de mis coachings. Los subo a TikTok, Instagram Reels y YouTube Shorts.",
    "content.clips.prev": "Clips anteriores",
    "content.clips.next": "Más clips",
    "content.follow": "Más clips en",
    "content.live": "En directo en",
    "packs.title": "Elige cuántas sesiones quieres",
    "packs.lead": "Sesiones individuales o en equipo, de 60 a 90 minutos por Discord y sobre tus propias partidas.",
    "packs.single.title": "Sesión individual",
    "packs.perSession": "/ sesión",
    "packs.single.note": "Una sola sesión, sin pack",
    "packs.rev.ideal": "Ideal si no puedes cuadrar una hora o prefieres verlo a tu ritmo",
    "packs.single.ideal": "Ideal para probar y resolver dudas puntuales",
    "packs.3.ideal": "Ideal si quieres corregir errores y comprobar que los aplicas",
    "packs.5.ideal": "Ideal si buscas un cambio de fondo, con continuidad",
    "packs.single.f1": "Review de VOD/replay",
    "packs.single.f2": "Análisis de decisiones y objetivos",
    "packs.single.f3": "Feedback de matchups",
    "packs.duration": "~60-90 min",
    "packs.book": "Reservar",
    "packs.popular": "MÁS POPULAR",
    "packs.3.title": "Pack 3 sesiones",
    "packs.perPack": "/ pack",
    "packs.3.note": "13,3€ por sesión · ahorras 5€",
    "packs.3.f1": "Todo lo de la sesión suelta",
    "packs.3.f2": "Seguimiento de progresión entre sesiones",
    "packs.3.f3": "Plan de mejora personalizado",
    "packs.5.title": "Pack 5 sesiones",
    "packs.5.note": "12€ por sesión · ahorras 15€",
    "packs.5.f1": "Todo lo del pack de 3 sesiones",
    "packs.5.f2": "Mejora sostenida a medio plazo",
    "packs.5.f3": "Mejor precio por sesión",
    "packs.rev.title": "Revisión de tu partida",
    "packs.rev.note": "OP.GG + VOD review en vídeo, sin llamada",
    "packs.rev.f1": "Una partida tuya, analizada al detalle",
    "packs.rev.f2": "Repaso de tu OP.GG",
    "packs.rev.f3": "La ves las veces que quieras",
    "packs.rev.f4": "Lista en menos de 48 horas",
    "packs.rev.cta": "Me pasas tu OP.GG y una partida grabada desde tu POV o una replay. Yo te hago una revisión en vídeo analizando cada detalle y te la envío.",
    "packs.rev.book": "Pedir revisión",
    "packs.havePack": "¿Ya tienes un pack? <a href=\"reservar/?tipo=pack\" class=\"link-inline\">Reserva aquí tu siguiente sesión →</a>",
    "packs.discordNote": "¿Prefieres hablarlo antes de reservar? <a href=\"https://discord.gg/baMFcSazEA\" target=\"_blank\" rel=\"noopener\" class=\"link-inline\">Únete al Discord ↗</a> y escríbeme a <strong>gromixlol</strong>.",
    "process.title": "De reservar a tu primera sesión",
    "process.lead": "Sin intermediarios ni esperas. Tres pasos y estamos dentro.",
    "process.s1.title": "Elige tu hora",
    "process.s1.body": "Escoge tu pack y un hueco libre en mi agenda. Cuéntame tu elo y qué crees que te está frenando.",
    "process.s2.title": "Únete al Discord",
    "process.s2.body": "Ahí te confirmo la sesión y resolvemos cualquier duda. ¿Prefieres hablarlo antes de reservar? Escríbeme a gromixlol.",
    "process.s3.title": "Sesión individual",
    "process.s3.body": "De 60 a 90 minutos compartiendo pantalla: tus errores y cómo decidiría en tu lugar un jugador competitivo.",
    "process.bring": "<strong>Qué traer:</strong> una partida reciente (replay o tu perfil de op.gg) y ganas de que te señalen lo que estás haciendo mal.",
    "process.cta": "Elige tu hora",
    "faq.title": "Dudas antes de reservar",
    "faq.q1": "¿Necesito un rango mínimo para que me sirva?",
    "faq.a1": "No. Trabajo sobre tus partidas y tu nivel, así que el contenido cambia según dónde estés. Lo único que hace falta es que juegues con cierta regularidad para poder aplicar lo que veamos.",
    "faq.q2": "¿Solo coacheas jungla?",
    "faq.a2": "No. Como head coach trabajo cada día con los cinco roles, así que puedo ayudarte juegues lo que juegues. La jungla es mi especialidad y donde más a fondo puedo ir (mira el <a href=\"coaching-jungla/\" class=\"link-inline\">coaching de jungla</a>), pero la lectura de mapa, la macro, el control de objetivos y la toma de decisiones se trabajan igual en cualquier línea.",
    "faq.q3": "¿Cómo es una sesión por dentro?",
    "faq.a3": "Por Discord con pantalla compartida, entre 60 y 90 minutos. Revisamos partidas tuyas reales: decisiones en early y mid, control de objetivos y los errores que se repiten. Nada de teoría genérica que no puedas aplicar mañana.",
    "faq.q4": "¿Cuántas sesiones necesito?",
    "faq.a4": "Con una ya te llevas errores concretos que corregir. Con el pack de 3 podemos comprobar entre sesiones si estás aplicando lo trabajado y ajustar el plan.",
    "faq.q5": "¿Haces coaching de equipo?",
    "faq.a5": "Sí. Para equipos de flex o 5 man: revisamos vuestras partidas juntos, la comunicación, la macro y el draft. El precio depende del equipo y del formato.",
    "faq.q6": "¿En qué idioma damos la sesión?",
    "faq.a6": "Español o inglés, el que prefieras. Dilo al escribirme.",
    "faq.q7": "¿Y si no puedo asistir a la hora acordada?",
    "faq.a7": "Avísame con antelación y la movemos sin problema. Y si no conseguimos cuadrar otra hora, te devuelvo el dinero de la sesión que no se haya hecho.",
    "faq.q8": "¿Cómo se paga?",
    "faq.a8": "Por Bizum o PayPal. Si necesitas otra forma de pago, escríbeme y lo vemos.",
    "contact.title": "¿Revisamos tu próxima partida?",
    "contact.lead": "Escríbeme por privado a <strong>gromixlol</strong> en Discord, al correo <a href=\"mailto:gzlbernal@gmail.com\" class=\"link-inline\">gzlbernal@gmail.com</a> o por <a href=\"https://x.com/gromix_lol\" target=\"_blank\" rel=\"noopener\" class=\"link-inline\">X ↗</a>, y cuadramos tu primera sesión.",
    "contact.discord": "Escríbeme en Discord",
    "footer.more": "Más páginas",
    "footer.home": "Coaching de LoL",
    "footer.jungle": "Coaching de jungla",
    "footer.prices": "Precios",
    "footer.vod": "VOD review",
    "footer.board": "Pizarra táctica",
    "footer.scouting": "Scouting (privado)",
    "footer.legal": "GRX Coaching no está respaldado por Riot Games y no refleja la opinión de Riot Games ni de nadie implicado oficialmente en producir o gestionar League of Legends. League of Legends y Riot Games son marcas comerciales o registradas de Riot Games, Inc.",
    "live.badge": "En directo",
    "live.region": "Directo de GRX en Twitch",
    "live.player": "Reproductor del directo de GRX en Twitch",
    "live.open": "Ver el directo",
    "live.twitch": "Abrir en Twitch",
    "live.minimize": "Minimizar el directo",
    "live.close": "Ocultar el aviso de directo",
  },
  en: {
    "meta.title": "LoL Coaching · Grandmaster Jungle Coach | GRX",
    "meta.description": "Individual LoL coaching for every role with GRX, Grandmaster jungler and Oxygen Gaming head coach. VOD review and macro on your own games. From €15.",
    "nav.work": "What we work on",
    "nav.about": "About",
    "nav.content": "Content",
    "cta.book": "Book your session",
    "lang.label": "Language",
    "tools.label": "Tools",
    "tools.board": "Tactical board",
    "tools.boardDesc": "Explain plays on the Rift",
    "tools.scouting": "Scouting",
    "tools.scoutingDesc": "For teams, password protected",
    "hero.eyebrow": "Individual League of Legends coaching",
    "hero.title": "LoL coaching for every role, with a <span class=\"accent\">Grandmaster</span>",
    "hero.lead": "I'm Gonzalo <strong>“GRX”</strong>, <strong>head coach of Oxygen Gaming</strong> in Circuito Tormenta and a high-elo player who's in SoloQ every day.",
    "hero.watch": "Watch a full coaching session",
    "hero.photoAlt": "Gonzalo “GRX”, League of Legends coach",
    "stats.label": "GRX in numbers",
    "stats.peak": "Peak in SoloQ EUW",
    "stats.europe": "in Europe",
    "stats.uni": "University League champion",
    "stats.years": "of competitive experience",
    "stats.yearsUnit": "yrs",
    "work.title": "What a session covers",
    "work.lead": "Everything comes from your own games: we review them together and stop at every decision that matters, whatever role you play.",
    "work.t1.title": "Decision-making",
    "work.t1.body": "What to do at each moment of the game and why, instead of playing on autopilot.",
    "work.t2.title": "Laning phase and matchups",
    "work.t2.body": "How to play your matchup: trades, wave management and when you can leave lane.",
    "work.t3.title": "Map reading and macro",
    "work.t3.body": "Looking at the minimap with intent: where the danger is, where your opportunity is and where to take the game.",
    "work.t4.title": "Objective control",
    "work.t4.body": "Setting up dragons, Baron and towers ahead of time: vision, lane priority and when it's better to give them up.",
    "work.t5.title": "Teamfights and positioning",
    "work.t5.body": "Your role in every fight based on your champion and your comp, and where you need to play it from.",
    "work.t6.title": "Jungle, in depth",
    "work.t6.body": "My specialty: pathing, ganks, tracking and shotcalling. <a href=\"coaching-jungla/\" class=\"link-inline\">Jungle coaching (ES) →</a>",
    "rift.title": "Take a walk around the Rift",
    "rift.lead": "Just like in the game: click (or tap) to move Graves and hit a camp to clear it.",
    "rift.alt": "Top-down map of Summoner's Rift with the jungle camps",
    "rift.c.red": "Red",
    "rift.c.wolves": "Wolves",
    "rift.c.blue": "Blue",
    "rift.c.eblue": "Enemy Blue",
    "rift.c.egromp": "Enemy Gromp",
    "rift.c.ewolves": "Enemy Wolves",
    "rift.c.eraptors": "Enemy Raptors",
    "rift.c.ered": "Enemy Red",
    "rift.c.dragon": "Dragon",
    "rift.c.baron": "Baron",
    "rift.camps": "Camps",
    "rift.hint": "<span class=\"rift-hint-dot\"></span>Click on the map or on a camp",
    "rift.key.mine": "<span class=\"rift-key teal\"></span>Your jungle",
    "rift.key.enemy": "<span class=\"rift-key red\"></span>Enemy jungle",
    "rift.key.obj": "<span class=\"rift-key neutral\"></span>Objectives and scuttles",
    "fit.title": "If this sounds like you, the session is for you",
    "fit.lead": "The four problems I see most in SoloQ, in any role, and what we do about them.",
    "fit.p1": "You win your lane but don't know what to do next.",
    "fit.s1": "You learn to turn your lead into map pressure and objectives.",
    "fit.p2": "You die to plays you could have seen coming.",
    "fit.s2": "We work on your map reading so you know when to play aggressive and when to play safe.",
    "fit.p3": "In teamfights you don't know where to stand.",
    "fit.s3": "We define your role in every fight based on your champion and your comp.",
    "fit.p4": "You win the early game and still lose.",
    "fit.s4": "We turn your lead into a clear plan to close the game.",
    "fit.note": "<strong>Any rank, any role.</strong>",
    "why.photoAlt": "GRX with UCAM University celebrating a title on stage",
    "why.title": "I teach you what I use every day in competitive",
    "why.lead": "In SoloQ I've reached Grandmaster (top 500 in Europe, peak 1350 LP). As a head coach I work every week with all five roles: draft, opponent prep and game review.",
    "why.how": "I coach from my own experience, applying what I learned in the competitive scene. You don't need a textbook or the full theory. I adapt to any situation.",
    "why.y2022": "UCAM Esports Academy<span>Competitive debut as a jungler</span>",
    "why.y2023": "Superliga with UCAM Esports<span>Substitute on the first team, in Spain's top league</span>",
    "why.y2024": "Back-to-back University League champion<span>With UCAM University</span>",
    "why.y2026": "Three-time university champion and top 3 in Circuito Tormenta<span>And I start combining it with individual coaching</span>",
    "why.today": "Now",
    "why.now": "Oxygen Gaming head coach<span>Number 1 in Circuito Tormenta · <a href=\"https://x.com/GamingOxygen/status/2118726121470447859\" target=\"_blank\" rel=\"noopener\" class=\"link-inline\">see the announcement ↗</a></span>",
    "why.leaguepedia": "My Leaguepedia ↗",
    "reviews.title": "What my students say",
    "reviews.lead": "From Platinum to pro players.",
    "reviews.from.d1": "From Diamond 1 to",
    "reviews.from.d2": "From Diamond 2 to",
    "reviews.from.up": "Promoted to",
    "reviews.rank.diamond": "Diamond",
    "reviews.in2": "in 2 sessions",
    "reviews.since": "505 LP, since the review",
    "reviews.chart": "The climb in four points: Diamond 1 with 56 LP, Master with 57 LP, Master with 247 LP and Master with 505 LP",
    "reviews.pangolin": "It has really changed the way I play: now I invade and look for early plays instead of just farming. And nobody should think this is only for high elo, it doesn't matter if you're in Iron, Silver or wherever: he adapts to your level.",
    "reviews.clyo": "He writes down everything you get wrong at each point of the game and explains why it's a mistake, its consequences and how to fix it.",
    "reviews.jene": "He prepares the sessions beforehand, which I appreciate, because you get straight to the important points. I feel I can keep climbing.",
    "reviews.eltiticoca": "I'm a mid main and he has helped me a lot with the laning phase. His map vision also helps a ton to know how to play around the enemy jungler. Highly recommended.",
    "reviews.xjoaan": "He explained the basics of mid and wave management in a very clear, easy way. He's also a really nice and approachable guy.",
    "reviews.emiliomtz3": "Beyond telling me what I do wrong, he helped me understand the why behind every decision: timings, wave control, map reading. I'm leaving with a very clear roadmap to climb without getting frustrated.",
    "reviews.dopamminee": "We worked on several concepts with a careful analysis and a plan for what to improve in the next sessions. 10/10.",
    "reviews.tag.midmain": "Mid main",
    "reviews.tag.discord": "Review on Discord",
    "reviews.more": "See all reviews",
    "hero.blade.mid": "Mid coaching",
    "hero.blade.jg": "Jungle coaching",
    "reviews.kymist": "After 3 sessions I understand how and why to make decisions in the jungle. We reviewed several games each session and I went from playing completely passive to punishing the enemy jungler for every mistake.",
    "reviews.role.kymist": "Platinum → Diamond",
    "reviews.sora": "I came in thinking I needed to improve mechanics and ended up understanding that the problem was how I made decisions. Gonzalo explains the why behind every play and, above all, teaches you to think for yourself.",
    "reviews.solet": "With a few build recommendations and a bit of micro, I'm finally competent with Qiyana in my elo and I can see myself in higher lobbies.",
    "reviews.role.solet": "+604 LP in 30 days",
    "reviews.tempest": "He solved a lot of the problems I had climbing in Master. He watches your games and breaks down every mistake so you don't make it again.",
    "reviews.quevedo": "Gonzalo has helped me a lot to fix my macro mistakes and to not tilt in my games. He explains objective control and decision-making super clearly.",
    "reviews.simpy": "I've known Gonzalo from the competitive scene. His sessions get straight to the point, with no empty theory.",
    "reviews.sagiri": "He analyzes your games in depth, prepares the sessions and tells you clearly what you should improve. Totally worth it.",
    "reviews.role.student": "Student",
    "reviews.polak": "Better than I expected. He gives you a different view of the game from what regular coaches tell you. It's realistic and applicable in games.",
    "content.title": "Watch a full session, uncut",
    "content.lead": "I upload full coaching sessions to YouTube so you can see exactly how I work before booking. Free, with takeaways you can apply in your next game.",
    "content.v1.thumbAlt": "Thumbnail: coaching a Master jungler on Graves",
    "content.play": "Play video",
    "content.free": "Free",
    "content.v1.tag": "Full coaching · Jungle · in Spanish",
    "content.v1.title": "Coaching a Master jungler: Graves scrim review",
    "content.v1.body": "I review a scrim from Pangolin, a Master jungler with a 1000 LP peak, playing Graves. We focus on how to play the champion and when to use his power windows:",
    "content.v1.f1": "When to fight and when to farm",
    "content.v1.f2": "How to turn your lead into objectives",
    "content.v1.f3": "Graves jungle tips and fundamentals",
    "content.watchYt": "Watch on YouTube ↗",
    "content.subscribe": "Subscribe to the channel ↗",
    "content.v2.thumbAlt": "Thumbnail: coaching a jungler on Bel'Veth",
    "content.v2.tag": "Individual coaching · Jungle · in Spanish",
    "content.v2.title": "How to win the early game as a jungler: Bel'Veth coaching",
    "content.v2.body": "Individual coaching with Sagiri, a Diamond-peak jungler, playing Bel'Veth. We build the game plan from minute one:",
    "content.v2.f1": "Which way to full clear",
    "content.v2.f2": "When to invade the enemy jungler",
    "content.v2.f3": "The ward that saves you from invades",
    "content.v4.thumbAlt": "Thumbnail: mid lane coaching on Locke, runes and builds",
    "content.v4.tag": "Full coaching · Mid · in Spanish",
    "content.v4.title": "Mid lane coaching on Locke: stop copying runes and builds",
    "content.v4.body": "An Emerald mid laner who wins on mechanics and plays on autopilot. We review a game against Galio and I explain the reason behind each decision:",
    "content.v4.f1": "Runes and items: what each one does and when to switch",
    "content.v4.f2": "Waves, bounce back and when to roam",
    "content.v4.f3": "Why you are missing CS even when you win lane",
    "content.v3.thumbAlt": "Thumbnail: mid lane coaching on Ekko, assassin windows",
    "content.v3.tag": "Full coaching · Mid · in Spanish",
    "content.v3.title": "Mid lane coaching on Ekko: rotations and assassin windows",
    "content.v3.body": "We review an Ekko game against Yone, from the game plan in draft to the late game. At the end we also go through one of my own Ekko games:",
    "content.v3.f1": "How to track the enemy jungler as a mid laner",
    "content.v3.f2": "Roam and trade windows against Yone",
    "content.v3.f3": "Ekko item order and combos",
    "content.filter": "Filter by role",
    "content.role.all": "All",
    "content.role.top": "Top",
    "content.role.jungla": "Jungle",
    "content.role.mid": "Mid",
    "content.role.adc": "ADC",
    "content.role.support": "Support",
    "content.clips.title": "One-minute clips",
    "content.clips.lead": "Quick LoL tips and moments from my coachings (in Spanish). I post them on TikTok, Instagram Reels and YouTube Shorts.",
    "content.clips.prev": "Previous clips",
    "content.clips.next": "More clips",
    "content.follow": "More clips on",
    "content.live": "Live on",
    "packs.title": "Choose how many sessions you want",
    "packs.lead": "Solo or team sessions, 60 to 90 minutes on Discord, on your own games.",
    "packs.single.title": "Single session",
    "packs.perSession": "/ session",
    "packs.single.note": "One session, no pack",
    "packs.rev.ideal": "Ideal if you cannot fit in a call or prefer to watch at your own pace",
    "packs.single.ideal": "Ideal to try it out and clear specific doubts",
    "packs.3.ideal": "Ideal if you want to fix mistakes and check that it sticks",
    "packs.5.ideal": "Ideal if you want lasting change, with continuity",
    "packs.single.f1": "VOD/replay review",
    "packs.single.f2": "Decision and objective analysis",
    "packs.single.f3": "Matchup feedback",
    "packs.duration": "~60-90 min",
    "packs.book": "Book",
    "packs.popular": "MOST POPULAR",
    "packs.3.title": "3-session pack",
    "packs.perPack": "/ pack",
    "packs.3.note": "€13.3 per session · save €5",
    "packs.3.f1": "Everything in the single session",
    "packs.3.f2": "Progress tracking between sessions",
    "packs.3.f3": "Personalized improvement plan",
    "packs.5.title": "5-session pack",
    "packs.5.note": "€12 per session · save €15",
    "packs.5.f1": "Everything in the 3-session pack",
    "packs.5.f2": "Sustained mid-term improvement",
    "packs.5.f3": "Best price per session",
    "packs.rev.title": "Review of your game",
    "packs.rev.note": "OP.GG + VOD review on video, no call",
    "packs.rev.f1": "One of your games, analysed in detail",
    "packs.rev.f2": "A look through your OP.GG",
    "packs.rev.f3": "Watch it as many times as you want",
    "packs.rev.f4": "Ready in under 48 hours",
    "packs.rev.cta": "Send me your OP.GG and a game recorded from your POV, or a replay. I'll make you a video review going through every detail and send it over.",
    "packs.rev.book": "Request a review",
    "packs.havePack": "Already have a pack? <a href=\"reservar/?tipo=pack\" class=\"link-inline\">Book your next session here →</a>",
    "packs.discordNote": "Rather talk before booking? <a href=\"https://discord.gg/baMFcSazEA\" target=\"_blank\" rel=\"noopener\" class=\"link-inline\">Join the Discord ↗</a> and message me at <strong>gromixlol</strong>.",
    "process.title": "From booking to your first session",
    "process.lead": "No middlemen, no waiting. Three steps and we're in.",
    "process.s1.title": "Pick your time",
    "process.s1.body": "Choose your pack and a free slot in my calendar. Tell me your rank and what you think is holding you back.",
    "process.s2.title": "Join the Discord",
    "process.s2.body": "That is where I confirm the session and answer any questions. Rather talk before booking? Message me at gromixlol.",
    "process.s3.title": "Individual session",
    "process.s3.body": "60 to 90 minutes with screen share: your mistakes and how a competitive player would decide in your place.",
    "process.bring": "<strong>What to bring:</strong> a recent game (replay or your op.gg profile) and a willingness to hear what you're doing wrong.",
    "process.cta": "Pick your time",
    "faq.title": "Questions before booking",
    "faq.q1": "Do I need a minimum rank for this to be worth it?",
    "faq.a1": "No. I work on your games and your level, so the content changes depending on where you are. All you need is to play regularly enough to apply what we cover.",
    "faq.q2": "Do you only coach jungle?",
    "faq.a2": "No. As a head coach I work with all five roles every day, so I can help you whatever you play. Jungle is my specialty and where I can go deepest (see <a href=\"coaching-jungla/\" class=\"link-inline\">jungle coaching</a>, in Spanish), but map reading, macro, objective control and decision-making are worked on the same way in any lane.",
    "faq.q3": "What does a session actually look like?",
    "faq.a3": "On Discord with screen share, 60 to 90 minutes. We go through your real games: early and mid game decisions, objective control and the mistakes that keep repeating. No generic theory you can't use tomorrow.",
    "faq.q4": "How many sessions do I need?",
    "faq.a4": "One already gives you concrete mistakes to fix. With the 3-session pack we can check between sessions whether you're applying what we worked on and adjust the plan.",
    "faq.q5": "Do you do team coaching?",
    "faq.a5": "Yes. For flex or 5-man teams: we review your games together, your communication, macro and draft. Price depends on the team and format.",
    "faq.q6": "What language are sessions in?",
    "faq.a6": "Spanish or English, whichever you prefer. Just say so when you message me.",
    "faq.q7": "What if I can't make the agreed time?",
    "faq.a7": "Let me know in advance and we'll move it, no problem. And if we can't find another time, I'll refund the session that didn't take place.",
    "faq.q8": "How do I pay?",
    "faq.a8": "By Bizum or PayPal. If you need another payment method, message me and we'll sort it out.",
    "contact.title": "Shall we review your next game?",
    "contact.lead": "Send me a DM at <strong>gromixlol</strong> on Discord, email me at <a href=\"mailto:gzlbernal@gmail.com\" class=\"link-inline\">gzlbernal@gmail.com</a> or reach me on <a href=\"https://x.com/gromix_lol\" target=\"_blank\" rel=\"noopener\" class=\"link-inline\">X ↗</a>, and we'll set up your first session.",
    "contact.discord": "Message me on Discord",
    "footer.more": "More pages",
    "footer.home": "LoL coaching",
    "footer.jungle": "Jungle coaching (ES)",
    "footer.prices": "Prices (ES)",
    "footer.vod": "VOD review (ES)",
    "footer.board": "Tactical board",
    "footer.scouting": "Scouting (private)",
    "footer.legal": "GRX Coaching isn't endorsed by Riot Games and doesn't reflect the views or opinions of Riot Games or anyone officially involved in producing or managing League of Legends. League of Legends and Riot Games are trademarks or registered trademarks of Riot Games, Inc.",
    "live.badge": "Live",
    "live.region": "GRX live on Twitch",
    "live.player": "GRX Twitch stream player",
    "live.open": "Watch the stream",
    "live.twitch": "Open on Twitch",
    "live.minimize": "Minimize the stream",
    "live.close": "Hide the live notice",
  },
};

function langFromUrl() {
  try {
    const value = new URLSearchParams(window.location.search).get("lang");
    const code = String(value || "").toLowerCase().slice(0, 2);
    if (code === "en" || code === "es") return code;
  } catch (err) {
    // navegador sin URLSearchParams
  }
  return null;
}

function detectLang() {
  // El parametro de la URL manda: asi /?lang=en es un enlace compartible
  // y una URL propia que Google puede indexar.
  const fromUrl = langFromUrl();
  if (fromUrl) return fromUrl;

  // Buscadores: siempre español en la portada (ver el script del <head>).
  if (window.__grxIsBot) return "es";

  try {
    const saved = localStorage.getItem(LANG_KEY);
    if (saved === "en" || saved === "es") return saved;
  } catch (err) {
    // private mode / blocked storage
  }

  const list = (navigator.languages && navigator.languages.length)
    ? navigator.languages
    : [navigator.language || navigator.userLanguage || "es"];

  for (const item of list) {
    const code = String(item || "").toLowerCase().slice(0, 2);
    if (code === "en") return "en";
    if (code === "es") return "es";
  }
  return "es";
}

function t(key, vars) {
  const lang = document.documentElement.getAttribute("data-lang") || "es";
  let value = (translations[lang] && translations[lang][key])
    || translations.es[key]
    || key;
  if (vars) {
    Object.keys(vars).forEach((name) => {
      value = value.replaceAll(`{${name}}`, String(vars[name]));
    });
  }
  return value;
}

function applyLang(lang) {
  const next = lang === "en" ? "en" : "es";
  document.documentElement.lang = next;
  document.documentElement.setAttribute("data-lang", next);

  document.querySelectorAll("[data-i18n]").forEach((el) => {
    const key = el.getAttribute("data-i18n");
    const attr = el.getAttribute("data-i18n-attr");
    const html = el.hasAttribute("data-i18n-html");
    const value = t(key);

    if (attr) {
      el.setAttribute(attr, value);
    } else if (html) {
      el.innerHTML = value;
    } else {
      el.textContent = value;
    }

    if (el.hasAttribute("data-default")) {
      el.dataset.default = value;
    }
    if (el.hasAttribute("data-i18n-copied")) {
      el.dataset.copied = t(el.getAttribute("data-i18n-copied"));
    }
  });

  document.title = t("meta.title");
  const description = document.querySelector('meta[name="description"]');
  const ogTitle = document.querySelector('meta[property="og:title"]');
  const ogDescription = document.querySelector('meta[property="og:description"]');
  if (description) description.setAttribute("content", t("meta.description"));
  if (ogTitle) ogTitle.setAttribute("content", t("meta.title"));
  if (ogDescription) ogDescription.setAttribute("content", t("meta.description"));

  // Cada idioma tiene su URL: la portada en español y /?lang=en en inglés.
  const pageUrl = next === "en" ? "https://grx.coach/?lang=en" : "https://grx.coach/";
  const canonical = document.querySelector('link[rel="canonical"]');
  const ogUrl = document.querySelector('meta[property="og:url"]');
  const ogLocale = document.querySelector('meta[property="og:locale"]');
  const ogLocaleAlt = document.querySelector('meta[property="og:locale:alternate"]');
  if (canonical) canonical.setAttribute("href", pageUrl);
  if (ogUrl) ogUrl.setAttribute("content", pageUrl);
  if (ogLocale) ogLocale.setAttribute("content", next === "en" ? "en_US" : "es_ES");
  if (ogLocaleAlt) ogLocaleAlt.setAttribute("content", next === "en" ? "es_ES" : "en_US");

  document.querySelectorAll(".lang-btn").forEach((btn) => {
    const active = btn.getAttribute("data-set-lang") === next;
    btn.classList.toggle("is-active", active);
    btn.setAttribute("aria-pressed", String(active));
  });

  document.documentElement.setAttribute("data-i18n-ready", "true");
  window.dispatchEvent(new CustomEvent("grx:langchange", { detail: { lang: next } }));
}

function syncUrl(lang) {
  if (!window.history || !window.history.replaceState) return;
  try {
    const url = new URL(window.location.href);
    if (lang === "en") url.searchParams.set("lang", "en");
    else url.searchParams.delete("lang");
    window.history.replaceState(null, "", url.toString());
  } catch (err) {
    // no pasa nada: el idioma ya se aplico igualmente
  }
}

function setLang(lang, persist) {
  const next = lang === "en" ? "en" : "es";
  if (persist) {
    try { localStorage.setItem(LANG_KEY, next); } catch (err) {}
  }
  applyLang(next);
  syncUrl(next);
}

try {
  applyLang(detectLang());
} catch (err) {
  // Pase lo que pase, la pagina tiene que verse (queda en el idioma del HTML).
  document.documentElement.setAttribute("data-i18n-ready", "true");
  console.error("i18n:", err);
}

document.querySelectorAll("[data-set-lang]").forEach((btn) => {
  btn.addEventListener("click", () => {
    setLang(btn.getAttribute("data-set-lang"), true);
  });
});

window.GRX = { t, detectLang, setLang };
