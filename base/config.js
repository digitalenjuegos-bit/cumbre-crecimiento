/* ══════════════════════════════════════════════════════════════════════════
   Configuración del juego. Es el ÚNICO archivo de la base que cambia de un
   juego a otro (además del juego en sí).

   Datos en Firebase (rama kart_economia, la única con reglas abiertas):
   · Compartidos por todos los juegos: bancos/, nominas/, nominas_activo,
     docente/claveHash  → un banco Aiken, una nómina y una clave sirven para todos.
   · Propios de cada juego: juegos/<JUEGO.id>/{notas, ajustes, activa, curso_activo}
   ══════════════════════════════════════════════════════════════════════════ */

export const JUEGO = {
  id: 'cumbre-crecimiento',          /* minúsculas y guiones; nunca cambiarlo con notas guardadas */
  titulo: 'Cumbre del Crecimiento',
  subtitulo: 'Economía IB',
  rankingMax: 10,                       /* el ranking proyectado muestra solo el top 10 */
  maxPreguntas: 20,
  tareas: true,   /* tareas para la casa, con fecha de inicio y de fin (base/tareas.js) */
  sala: { unidad: ' m', regla: 'Gana quien llega antes a la cumbre; hasta entonces, va primero quien está más alto. El reloj es el mismo para todos y no se detiene.',
    opciones: [{ clave: 'ataques', etiqueta: '⚔ ATAQUES', ayuda: 'Con 2 aciertos seguidos, el estudiante frena unos segundos a un rival. No cambia la nota; sí puede cambiar quién gana.', regla: 'Hay ataques: con 2 aciertos seguidos ganas uno para frenar a un rival. Tienes un escudo.' }],
    reloj: 'visible', adelanto: 6000, podio: { dir: 'juego/podio/', figuras: ['chispa', 'ahorrin', 'saltarin', 'veloz', 'planeador', 'imanin', 'blindado', 'paracaidista', 'agil', 'rebote'],
      nombres: { chispa: 'Chispa', ahorrin: 'Ahorrín', saltarin: 'Saltarín', veloz: 'Veloz', planeador: 'Planeador', imanin: 'Imanín', blindado: 'Blindado', paracaidista: 'Paracaidista', agil: 'Ágil', rebote: 'Rebote' } } },               /* sala en línea (base/sala.js): puntos = altura máxima */
  palabraJugador: 'escalador',
  palabraJugadores: 'escaladores',
  /* Desempate después de los aciertos ocultos: mayor altura alcanzada, luego menos caídas */
  metricas: [
    { clave: 'respuesta', etiqueta: 'Tiempo de respuesta', formato: 'tiempo', orden: 'asc' },   /* solo de los aciertos; nunca toca la nota */
    { clave: 'altura', etiqueta: 'Altura máxima (m)', formato: 'numero', orden: 'desc' },
    { clave: 'caidas', etiqueta: 'Caídas', formato: 'numero', orden: 'asc' }
  ],
  ajustesExtra: [
    { clave: 'velocidad', etiqueta: 'Velocidad de respuesta en el ranking (no afecta la nota)', opciones: [['60', 'Cuenta, máximo 60 s por pregunta'], ['90', 'Cuenta, máximo 90 s por pregunta'], ['120', 'Cuenta, máximo 2 min por pregunta'], ['180', 'Cuenta, máximo 3 min por pregunta'], ['no', 'No cuenta']], defecto: '90' },
    { clave: 'energia', etiqueta: 'Energía por respuesta correcta', opciones: [['generosa', 'Generosa (18 saltos)'], ['normal', 'Normal (14 saltos)'], ['justa', 'Justa (10 saltos)']], defecto: 'generosa' },
    { clave: 'personajes', etiqueta: 'Personajes', opciones: [['libres', 'Libres (cada uno con ventaja y desventaja)'], ['equilibrado', 'Solo Equilibrado (todos con Chispa)']], defecto: 'libres' },
    { clave: 'suspenso', etiqueta: 'Suspenso', opciones: [['intenso', 'Intenso (La Recesión persigue y ataca de noche, menos puntos guardados y derrumbe final)'], ['tranquilo', 'Tranquilo (como antes)']], defecto: 'intenso' },
    { clave: 'tope', etiqueta: 'Tiempo máximo de escalada (no cuenta lo que tarda en leer y responder)', opciones: [['6', '6 minutos'], ['8', '8 minutos'], ['10', '10 minutos'], ['15', '15 minutos'], ['no', 'Sin límite']], defecto: '10' }
  ]
};

export const FIREBASE_DB_URL_REAL = 'https://coevaluacionhistoria-default-rtdb.firebaseio.com';
export const FIREBASE_ROOT = 'kart_economia';

/* Huella SHA-256 de la clave por defecto del panel. Si el docente cambió la clave
   (pestaña CLAVE, en cualquier juego), vale la del servidor, que es compartida. */
export const TEACHER_KEY_HASH = '7e1d67c1260f8592ee80e0eac8535a2b2aee7c80a92f9be791b7d4acbda7b699';

/* ?db=<url> solo en localhost, para probar con qa/fake-firebase.py sin tocar datos reales */
const LOCAL = typeof location !== 'undefined' && /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
export const FIREBASE_DB_URL = (LOCAL && new URLSearchParams(location.search).get('db')) || FIREBASE_DB_URL_REAL;

/* Prefijo de todo lo que se guarda en el navegador: cada juego del mismo sitio
   (digitalenjuegos-bit.github.io) tiene el suyo y no se mezclan. */
export const LS = 'eco_' + JUEGO.id + '_';
/* La sesión del docente sí se comparte entre juegos y con el kart: misma clave, misma pestaña. */
export const SESSION_KEY = 'kart_docente_sesion';
export const LEVELS = ['1BGU', '2BGU', '3BGU'];
