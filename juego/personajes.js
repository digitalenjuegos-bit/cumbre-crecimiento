/* Personajes de Cumbre del Crecimiento: diez escaladores propios, todos redondos como Chispa.
   Cada uno es bueno en algo y malo en otra cosa, para que ninguno gane solo por ser quien es.
   m = ajustes de física (1 = igual que Chispa). barras = lo que se muestra en la galería (1 a 5). */
export const PERSONAJES = [
  { id: 'chispa', nombre: 'Chispa', lema: 'El de siempre: parejo en todo.', bueno: 'Sin desventajas', malo: 'Sin ventajas',
    color: '#ff8a3d', gorra: '#2f7de1', forma: [1, 1, 1], rasgo: null,
    m: {}, barras: { salto: 3, velocidad: 3, energia: 3, caida: 3 } },
  { id: 'ahorrin', nombre: 'Ahorrín', lema: 'Cuida cada gota de energía.', bueno: '1 de cada 10 saltos es gratis', malo: 'Salta un poco más bajo',
    color: '#ff9fb5', gorra: '#3bb273', forma: [1.08, 0.95, 1.05], rasgo: 'chanchito',
    m: { ahorro: 10, salto: 0.96 }, barras: { salto: 2, velocidad: 3, energia: 5, caida: 3 } },
  { id: 'saltarin', nombre: 'Saltarín', lema: 'Llega más alto que nadie.', bueno: 'Salta más alto', malo: 'Cae más rápido',
    color: '#ffd23f', gorra: '#e8434f', forma: [0.95, 1.08, 0.95], rasgo: 'orejas',
    m: { salto: 1.07, doble: 1.06, caida: 1.1 }, barras: { salto: 5, velocidad: 3, energia: 3, caida: 2 } },
  { id: 'veloz', nombre: 'Veloz', lema: 'Corre como el dinero en un mercado abierto.', bueno: 'Corre más rápido', malo: 'Le cuesta frenar',
    color: '#e8434f', gorra: '#23243a', forma: [0.95, 1, 0.95], rasgo: 'rayo',
    m: { vmax: 1.14, frenado: 0.6 }, barras: { salto: 3, velocidad: 5, energia: 3, caida: 2 } },
  { id: 'planeador', nombre: 'Planeador', lema: 'Baja despacio, como una hoja.', bueno: 'Cae más lento', malo: 'Corre más lento',
    color: '#7fd3f7', gorra: '#ffffff', forma: [1.05, 0.95, 1.05], rasgo: 'aletas',
    m: { caida: 0.78, vterm: 13, vmax: 0.9 }, barras: { salto: 3, velocidad: 2, energia: 3, caida: 5 } },
  { id: 'imanin', nombre: 'Imanín', lema: 'La energía viene a él.', bueno: 'Atrae la energía ⚡ cercana', malo: 'Salta un poco más bajo',
    color: '#8e5bd6', gorra: '#ffd23f', forma: [1, 1, 1], rasgo: 'antena',
    m: { iman: 3, salto: 0.96 }, barras: { salto: 2, velocidad: 3, energia: 4, caida: 3 } },
  { id: 'blindado', nombre: 'Blindado', lema: 'Ni los impuestos lo mueven.', bueno: 'Los objetos que caen no lo empujan', malo: 'Se mueve peor en el aire',
    color: '#8a94a8', gorra: '#5a6478', forma: [1.12, 0.94, 1.1], rasgo: 'armadura',
    m: { empuje: 0, aire: 0.82 }, barras: { salto: 3, velocidad: 2, energia: 3, caida: 4 } },
  { id: 'paracaidista', nombre: 'Paracaidista', lema: 'Siempre tiene un plan B.', bueno: 'Tiene 3 paracaídas', malo: 'Salta un poco más bajo',
    color: '#3bb2a0', gorra: '#e8a33d', forma: [1, 1, 1], rasgo: 'goggles',
    m: { paracaidas: 3, salto: 0.96 }, barras: { salto: 2, velocidad: 3, energia: 3, caida: 5 } },
  { id: 'agil', nombre: 'Ágil', lema: 'Cambia de rumbo en el aire.', bueno: 'Mejor control en el aire', malo: 'Empieza con menos energía',
    color: '#ff6fae', gorra: '#5fd0ff', forma: [0.92, 1.05, 0.92], rasgo: 'cola',
    m: { aire: 1.55, energiaIni: -4 }, barras: { salto: 3, velocidad: 4, energia: 2, caida: 3 } },
  { id: 'rebote', nombre: 'Rebote', lema: 'Ama los trampolines.', bueno: 'Los trampolines lo lanzan más alto', malo: 'Salta un poco más bajo',
    color: '#9ad94f', gorra: '#8e5bd6', forma: [1, 0.97, 1], rasgo: 'resortes',
    m: { resorte: 1.22, salto: 0.96 }, barras: { salto: 2, velocidad: 3, energia: 3, caida: 3 } }
];

const BASE = { salto: 1, doble: 1, vmax: 1, frenado: 1, aire: 1, caida: 1, vterm: 20, energiaIni: 0, ahorro: 0, dobleCosto: 1, iman: 0, empuje: 1, paracaidas: 2, resorte: 1 };
export const personaje = id => PERSONAJES.find(p => p.id === id) || PERSONAJES[0];
export const fisica = id => Object.assign({}, BASE, personaje(id).m);
