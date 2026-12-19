# Cumbre del Crecimiento

Juego original de escalada de plataformas en 2D (estilo caricatura) para Economía IB, hecho sobre la base de evaluación (`base/`). Del género de escalar respondiendo preguntas solo se toma la idea; nombre, personaje, objetos y arte son propios.

## Cómo se juega

- Cada salto gasta 1 ⚡. La energía se gana con **RESPONDER**: acierto = 12, 9 o 7 ⚡ según el ajuste de la ADA; error = un tercio.
- Las plataformas son objetos de la economía flotando en el cielo: puestos de mercado, pilas de monedas, lingotes, alcancías, cajas, panes, vigas y columnas.
- La torre tiene 8 etapas (de Agricultura a Sostenibilidad); el cielo se oscurece al subir. Desde la etapa 3 hay plataformas que se mueven y desde la 5, frágiles que se derrumban.
- Cada 10 plataformas hay una nube con bandera: si caes por debajo, vuelves a ella.
- Termina al llegar a la cumbre (tras responder todo) o cuando, sin preguntas pendientes, se acaba la energía.
- Ranking: aciertos (ocultos), luego altura máxima, luego menos caídas.

## Archivos

- `juego/juego.js`: reglas, física en pasos fijos de 1/60 s, preguntas y guardado.
- `juego/escena2d.js`: dibujo en canvas 2D (cielo, nubes, objetos, escalador, chispas).
- `juego/sonido.js`: sonidos sintetizados.

## Pruebas

`node qa/logica-test.mjs` y, con el servidor falso, `?db=http://localhost:8766`.
