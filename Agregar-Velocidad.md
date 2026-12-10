# Agregar Power-up "Velocidad"

## Descripción de los Cambios

Vamos a implementar un nuevo power-up en el juego "Asteroids" que aumenta temporalmente la velocidad de la nave y el disparo. El power-up se generará aleatoriamente al destruir un asteroide.

### Cambios a Realizar

1. **Entidad `PowerUp`:**
   - Añadir una nueva entidad `PowerUp` con propiedades como `x, y`, `vx, vy`, `radius`, `ttl`, `rot` y `dead`.
   - Implementar el método `update(dt)` para que el power-up se mueva y se desactive después de un tiempo determinado.
   - Implementar el método `draw()` para que se dibuje el power-up en el canvas.

2. **Drop desde asteroides:**
   - En el método `update()` al destruir un asteroide, con una probabilidad del 10%, generar un power-up que herede parte de la velocidad del asteroide y se posición en la misma ubicación.

3. **Nave:**
   - Añadir un atributo `speedBoost` a la entidad `Ship` para controlar el efecto del power-up.
   - Implementar el método `update(dt)` para que la nave tenga un empuje 2.5 veces mayor y una cadencia de disparo 4 veces mayor durante el boost.
   - Implementar el método `draw()` para que la nave cambie de color a cian mientras el boost está activo.

4. **Recogida:**
   - En el método `update()` al detectar una colisión entre la nave y el power-up, aplicar el efecto del boost y destruir el power-up.

5. **Estado y limpieza:**
   - Añadir un arreglo `powerups` para almacenar los power-ups activos.
   - Implementar métodos para inicializar (`initGame()`) y limpiar (`nextLevel()`) el arreglo de power-ups.

### Consideraciones adicionales

- El power-up se generará en un punto aleatorio lejos de la nave para evitar acumulación.
- El power-up desaparece después de un tiempo determinado (12 segundos) si no es recogido.
- El color de la nave cambia a cian mientras el boost está activo, pero no se muestra el HUD ni el contador.