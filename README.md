# F1 circuito

Un juego de carreras de Fórmula 1 con vista de pseudo-3D, hecho en JavaScript puro sobre un `<canvas>`. Sin librerías, sin build, sin dependencias: abrís el HTML y a correr.

![alt text](image.png)

El auto va por pistas cerradas generadas a partir de puntos de control (una spline Catmull-Rom), con rectas, curvas cerradas y cambios de terreno. Las carreras son de 6 vueltas pero esto puede cambiar, muahaha.

![alt text](image-1.png)

## Cómo probarlo

Descargá o cloná la carpeta y abrí `f1-circuito.html` en el navegador. Listo.

```
f1-circuito.html
script.js
styles.css
```

Si algún navegador se pone quisquilloso con los archivos locales, levantá un servidor simple en la carpeta:

```
python3 -m http.server
```

y entrá a `http://localhost:8000/f1-circuito.html`.

## Controles

### Teclado

| Tecla | Qué hace |
| --- | --- |
| ← / → | Girar |
| ↑ | Acelerar |
| ↓ | Frenar |
| Espacio | Nitro (limitado, no abuses) |
| Shift / Z | Freno de mano: el auto gira libre |
| E | DRS |
| V | Cambiar de cámara (6 vistas, una de ellas libre que sigue al auto) |
| K | Mostrar u ocultar las líneas de constelaciones |
| U | Mejoras (desde el menú) |
| P | Pausa |
| Enter | Reiniciar |

### Móvil

- Tocá izquierda o derecha de la pantalla para girar.
- Tocá arriba para usar el nitro.
- Freno de mano: tocá con dos dedos.
- DRS: botón arriba a la izquierda.
- Cámara: tocá el centro de la barra de arriba.

## Cosas para tener en cuenta

- **Neumáticos:** para cambiarlos tenés que entrar al carril de boxes, que está a la derecha, un poco antes de la meta.
- **Mapa:** en el minimapa el color marca qué tan cerrada es cada parte del trazado. Verde es recta, amarillo es curva media y rojo es curva cerrada.
- **Circuitos:** hay varios, cada uno con su propio paisaje y colores: Clásico, Rayo del Desierto, Gran Recta, Callejón Urbano, Nevado, Bahía del Sol, Bosque Otoñal, Volcán, Parque Real y alguno más que te dejo descubrir.

![alt text](image-2.png)

## Por dentro

Todo el render es un efecto de pseudo-3D clásico: la pista se divide en segmentos de 200 unidades y se proyectan hacia la pantalla uno por uno, de atrás hacia adelante. El lienzo es chico (480×300) y se escala con `image-rendering: pixelated`, así que mantiene ese aspecto de píxeles gordos.

Casi todo vive en `script.js`: generación del circuito, física, comportamiento de los rivales, sonido (con Web Audio), clima, cámaras y la interfaz del menú. El código está formateado para leerse, pero conserva los nombres cortos del original (`MX`, `MY`, `segs`, etc.).

## Estado del proyecto

Es un proyecto personal y sigue en movimiento. Si encontrás algo raro, un bug o una pista que se siente injusta, anotalo.