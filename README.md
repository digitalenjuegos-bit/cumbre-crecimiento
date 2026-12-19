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
- `juego/escena2d.js`: dibujo en canvas 2D (cielo, nubes, objetos, escalador, chispas).
- `juego/sonido.js`: sonidos sintetizados.

## Pruebas

`node qa/logica-test.mjs` y, con el servidor falso, `?db=http://localhost:8766`.

## Paracaídas

Cada partida trae 2 paracaídas. Se abren solos cuando el escalador cae y ya no puede alcanzar ninguna plataforma cercana debajo; se abre uno solo por caída y el botón de salto no lo cierra (si todavía le queda el doble salto, primero puede salvarse con él). Con el paracaídas abierto la caída es lenta (2,4 m/s) y se puede guiar con ◀ ▶ hasta una plataforma; si aterriza así, la caída no cuenta en el ranking. Si aun así baja hasta debajo del punto de control, vuelve a él y la caída sí cuenta. El contador 🪂 está junto a la energía.
