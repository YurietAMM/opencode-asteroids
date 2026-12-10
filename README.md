# Asteroids

Clon del clásico arcade **Asteroids** implementado en canvas HTML5 puro, sin dependencias ni bundler.

## Descripción

Nave espacial en un campo de asteroides con envolvimiento de bordes (el espacio es toroidal). Destruye asteroides para sumar puntos: los grandes se parten en medianos, los medianos en pequeños. Incluye power-ups especiales y tipos de asteroides únicos como la estrella fugaz.

## Tecnologías

- **HTML5 Canvas** — renderizado 2D
- **JavaScript (ES6+)** — lógica del juego en un solo archivo `game.js`
- Sin frameworks, sin bundler, sin dependencias

## Cómo correr

Abre `index.html` directamente en el navegador (doble clic), o usa un servidor local:

```bash
npx serve .
```

Luego visita `http://localhost:3000`.

## Controles

| Tecla     | Acción     |
| --------- | ---------- |
| `←` `→`   | Rotar nave |
| `↑`       | Propulsar  |
| `Espacio` | Disparar   |
| `C`       | Cambiar skin de la nave |

## Puntuación

| Asteroide              | Puntos |
| ---------------------- | ------ |
| Grande                 | 20     |
| Mediano                | 50     |
| Pequeño                | 100    |
| Estrella fugaz grande  | 250    |
| Estrella fugaz pequeña | 500    |

## Características

- 3 vidas iniciales (hasta 6 con bonus de vida extra) e invencibilidad temporal al reaparecer (parpadeo)
- Asteroides se parten en fragmentos más pequeños al ser destruidos
- Estrella fugaz periódica (roca amarilla con estela de píxeles): desaparece con el tiempo, se divide en dos más rápidas y suelta bonus de velocidad (doble ʌ cian) o vida extra (corazón pixel rojo)
- Partículas de explosión al destruir asteroides y estrellas fugaces
- 4 skins seleccionables para la nave (`Clásica`, `Interceptor`, `Fantasma` y `Halcón`) con la tecla `C`, guardadas en `localStorage`
- Triple Disparo (nuevo bonus): aumenta la velocidad y la cadencia de disparo durante 5 segundos, permitiendo disparar tres balas en abanico. Aparece como un círculo decreciente dentro de la nave.

