# Cumbre del Crecimiento

Juego original de escalada de plataformas en 2D (estilo caricatura) para Economía IB, hecho sobre la base de evaluación (`base/`). Del género de escalar respondiendo preguntas solo se toma la idea; nombre, personaje, objetos y arte son propios.

## Cómo se juega

- Cada salto gasta 1 ⚡. La energía se gana con **RESPONDER**: acierto = 12, 9 o 7 ⚡ según el ajuste de la ADA; error = un tercio.
- Las plataformas son objetos de la economía flotando en el cielo: puestos de mercado, pilas de monedas, lingotes, alcancías, cajas, panes, vigas y columnas.
- La torre tiene 8 etapas (de Agricultura a Sostenibilidad); el cielo se oscurece al subir. Desde la etapa 3 hay plataformas que se mueven y desde la 5, frágiles que se derrumban.
- Cada 10 plataformas hay una nube con bandera: si caes por debajo, vuelves a ella.
- Termina al llegar a la cumbre (tras responder todo) o cuando, sin preguntas pendientes, se acaba la energía.
- Ranking: aciertos (ocultos), luego altura máxima, luego menos caídas.

## Superpoderes y recompensas

- Con 3 aciertos seguidos aparece una caja de regalo en una plataforma de adelante. Al tocarla da un poder corto, en orden fijo e igual para todos: escudo (8 s), súper salto (6 s), imán de energía (8 s) y alas (3 s).
- Los metros de cada escalada se suman al perfil del estudiante en `juegos/cumbre-crecimiento/perfiles/<estudiante>` y desbloquean accesorios de adorno (60, 150, 300, 500 y 800 m). No ayudan a escalar ni cambian la nota. En modo prueba no se guarda nada en Firebase.

## Archivos

- `juego/juego.js`: reglas, física en pasos fijos de 1/60 s, preguntas y guardado.
- `juego/escena3d.js`: escena Three.js (cielo, plataformas, islas, efectos, cámara).
- `juego/escalador.js`: el escalador, sus rasgos y accesorios; lo comparten la escena y la galería (`retratos3d.js`).
- `juego/modelos3d.js`: carga de los modelos de Blender, materiales de caricatura y contorno.
- `juego/modelos/*.glb`: modelos ya construidos (personaje, plataformas, objetos). Si alguno no carga, el juego usa figuras simples armadas en código.
- `juego/sonido.js`: sonidos sintetizados.

## Modelos 3D (Blender)

Los modelos se escriben en Python en `modelos/` y se construyen sin abrir Blender:

`/Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup --python-exit-code 1 -P modelos/personaje.py` (y lo mismo con `plataformas.py` y `objetos.py`).

`modelos/comun.py` tiene las formas, el horneado de sombras y la exportación. El borde superior de cada plataforma va en y = 0 y su ancho debe ser el de `FORMAS`. Para revisar el arte: `node qa/probar.mjs` y abrir `/qa/personajes.html` (`?ver=poses`, `?ver=accesorios`, `?cerca=1`) o `/qa/plataformas.html?grupo=0|1|2`; la raya rosa marca la superficie que pisa el jugador.

## Pruebas

`node qa/logica-test.mjs` y, con el servidor falso, `?db=http://localhost:8766`.

## Paracaídas

Cada partida trae 2 paracaídas. Se abren solos cuando el escalador cae y ya no puede alcanzar ninguna plataforma cercana debajo; se abre uno solo por caída y el botón de salto no lo cierra (si todavía le queda el doble salto, primero puede salvarse con él). Con el paracaídas abierto la caída es lenta (2,4 m/s) y se puede guiar con ◀ ▶ hasta una plataforma; si aterriza así, la caída no cuenta en el ranking. Si aun así baja hasta debajo del punto de control, vuelve a él y la caída sí cuenta. El contador 🪂 está junto a la energía.

## Personajes

En la portada, el botón del personaje abre una galería con 10 escaladores propios (`juego/personajes.js`), todos redondos como Chispa. Cada uno tiene una ventaja y una desventaja de física; Chispa es el equilibrado. El personaje se recuerda en cada equipo y queda fijo durante la partida (se guarda en el estado). En el panel, el ajuste «Personajes» de cada ADA permite «Solo Equilibrado»: todos juegan con Chispa y se avisa al empezar.

Equilibrio medido con el robot (15 preguntas, energía justa, 60 % de aciertos, 10 partidas con distinta torpeza): altura media entre 72 % y 78 % de la torre para todos, con Chispa en 74 %; caídas medias entre 4,1 y 5,3.


## Sala en línea

Cumbre es el primer juego con la sala de la base (ver README de `base-juegos-economia`). Los compañeros se ven en la montaña (los 12 más cercanos, versión liviana en `escena3d.js`), como puntos en el medidor y en el recuadro «Vas N.º de M». Gana quien llega antes a la cumbre; si no, quien subió más alto. No chocan ni estorban, y la nota depende solo de las respuestas.

## Suspenso (ajuste por ADA)

`suspenso`: `intenso` (por defecto) o `tranquilo` (las reglas de siempre). Queda fijo en cada partida (`st.suspenso`); una partida guardada sin el dato es tranquila. En intenso: la niebla de la recesión sube detrás del escalador (constantes `NIEBLA` en `juego.js`; solo avanza dentro de `paso()`, así que se detiene en preguntas, pausa y podio), desde la etapa 4 solo guardan las nubes, hay un paracaídas menos y los últimos 10 m se derrumban detrás del escalador. La torre es la misma en ambos modos. La niebla nunca termina la partida ni toca la nota. Prueba y robot de dificultad: `base-juegos-economia/qa/multijugador/aj.mjs`.

## Efectos con Effekseer
En salto, doble salto, caída, impacto del rayo, soplido, hielo y premios. Se definen en `modelos/efectos/generar.py`; ver `base-juegos-economia/efekseer/README.md`. Si no cargan, quedan los de `efectos.js`.

## Decisiones de crecimiento (2026-12-27)
En la primera nube de cada etapa se abre una decisión (`juego/decisiones.js`, reglas puras): consumir (gratis), capital (+salto y 8/15/21 % de saltos gratis), educación (+energía por acierto) o ahorrar en un fondo que paga el golpe cuando alcanza La Recesión (solo en intenso; lo que sobra se usa al final). Costo según número de preguntas (`costo`). El tiempo se detiene al decidir; una vez por etapa; se guarda en `st.eco`. Consumir siempre = juego de antes. Al final, tarjeta «Cómo creciste». No toca preguntas ni nota.
Prueba: `base-juegos-economia/qa/multijugador/dc.mjs`. Robot por estrategia: `POL=educacion,capital@3 AC=.6 node aj.mjs dev robot chispa intenso generosa 24`.
