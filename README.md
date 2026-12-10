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
- Asteroides se parten en fragmentos más pequeños al ser destruidos y tienen un 10 % de probabilidad de soltar bonus de velocidad o triple disparo
- Estrella fugaz periódica (roca amarilla con estela de píxeles): desaparece con el tiempo, se divide en dos más rápidas y la pequeña suelta siempre un bonus aleatorio (vida extra, velocidad, escudo o triple disparo)
- Partículas de explosión al destruir asteroides y estrellas fugaces
- 4 skins seleccionables para la nave (`Clásica`, `Interceptor`, `Fantasma` y `Halcón`) con la tecla `C`, guardadas en `localStorage`
- Escudo (anillo cian): protege contra un choque (destruye el asteroide o estrella y otorga sus puntos), se conserva entre niveles y deja 1 s de invencibilidad al romperse
- Velocidad (doble ʌ cian): aumenta la propulsión, activa autodisparo rápido durante 5 s (recoger otro reinicia el tiempo) y acelera también el triple disparo
- Triple Disparo (triángulo amarillo): dispara 3 balas en abanico durante 5 s (recoger otro reinicia el tiempo); se muestra como un círculo amarillo decreciente dentro de la nave
- Todos los bonus son acumulables entre sí al mismo tiempo

