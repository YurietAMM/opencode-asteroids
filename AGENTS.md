# AGENTS.md

## Resumen

- Juego Asteroids estático: `index.html` + `game.js` en un único archivo. Sin npm, bundler, dependencias ni tests.
- No hay build/lint/typecheck. Verificar abriendo `index.html` en el navegador o con `npx serve .`.
- `game.js` se carga como script clásico (no módulo): todo vive en el scope global bajo `'use strict'`.

## Arquitectura y convenciones

- `game.js` está organizado por secciones comentadas (`── Input ──`, `── Utils ──`, entidades, estado, update, draw, loop). Respetar esa estructura al añadir código.
- El loop usa `requestAnimationFrame`; `dt` va en segundos y se limita a `0.05` s. Toda la física está en px/s y px/s².
- Estados del juego: `'playing' | 'dead' | 'gameover'`. `initGame()` reinicia la partida completa.
- Input con `e.code` (`Space`, `ArrowUp`, `ArrowLeft`...): usar `keys[...]` para teclas mantenidas y `pressed(code)` para acciones de un solo disparo (su lectura consume el evento).
- El espacio es toroidal: toda entidad que se mueve debe envolverse con `wrap(v, W|H)`. Las partículas no se envuelven a propósito.
- Los asteroides usan tamaños 1–3, indexados en `RADII`, `SPEEDS` y `POINTS` (el índice 0 no se usa). Al añadir un tamaño hay que actualizar los tres arrays; `split()` crea dos fragmentos del tamaño inferior.
- El canvas mide 800×600 en `index.html`; `W` y `H` están duplicados en `game.js`. Si cambia el tamaño, actualizar ambos.
- Textos de HUD y overlays en español (`NIVEL`, `PUNTAJE`); mantener el idioma.
- Sistema de skins en `SHIP_SKINS` (5 variantes: `Clásica`, `Interceptor`, `Fantasma`, `Halcón`, `Titán`), dibujadas con `drawShipSkin()` tanto en `Ship.draw()` como en `drawLifeIcon()`. Se rotan con `KeyC` (`cycleSkin()`) y se persisten en `localStorage` bajo `asteroids_ship_skin` (`loadSkinIndex()` / `saveSkinIndex()`).
- Cada skin puede definir `scale` (multiplicador de tamaño y radio de colisión) y `scoreMultiplier` (multiplicador de puntos). `Titán` es verde oscuro, mide el doble y otorga el doble de puntos; los puntos se conceden siempre vía `awardPoints()`.

## Gotchas

- Las estrellas fugaces (`stars`, clase `ShootingStar`) usan las constantes `STAR_*` (tier 1–2) y no cuentan para completar el nivel.
- `MAX_LIVES = 6` limita las vidas totales acumulables con el power-up `'life'`.
- Los tipos de `PowerUp` son `'life' | 'speed' | 'shield' | 'triple'`. `SPEED_BOOST_TIME = 5` y `TRIPLE_SHOT_TIME = 5` (recoger otro reinicia el temporizador).
- El escudo (`ship.shield`) es booleano: absorbe 1 impacto destruyendo el objeto (con puntos) y otorga `SHIELD_GRACE = 1` s de invencibilidad; `nextLevel()` conserva `ship.shield`.
- Sin tests automatizados ni verificación headless: cualquier cambio de jugabilidad se prueba manualmente en el navegador.
