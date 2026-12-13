'use strict';

const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');
const W = 800;
const H = 600;

// ── Input ─────────────────────────────────────────────────────────────────────
const keys = {};
const justPressed = {};

window.addEventListener('keydown', e => {
  justPressed[e.code] = !keys[e.code];
  keys[e.code] = true;
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code))
    e.preventDefault();
});
window.addEventListener('keyup', e => { keys[e.code] = false; });

function pressed(code) {
  const val = justPressed[code];
  justPressed[code] = false;
  return val;
}

// ── Utils ─────────────────────────────────────────────────────────────────────
const wrap  = (v, max) => ((v % max) + max) % max;
const dist  = (a, b)   => Math.hypot(a.x - b.x, a.y - b.y);
const rand  = (min, max) => min + Math.random() * (max - min);
const randInt = (min, max) => Math.floor(rand(min, max + 1));

// ── Bullet ────────────────────────────────────────────────────────────────────
class Bullet {
  constructor(x, y, angle) {
    this.x = x;
    this.y = y;
    const SPEED = 520;
    this.vx = Math.cos(angle) * SPEED;
    this.vy = Math.sin(angle) * SPEED;
    this.ttl  = 1.1;
    this.radius = 2;
    this.dead = false;
  }

  update(dt) {
    this.x = wrap(this.x + this.vx * dt, W);
    this.y = wrap(this.y + this.vy * dt, H);
    this.ttl -= dt;
    if (this.ttl <= 0) this.dead = true;
  }

  draw() {
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
    ctx.fill();
  }
}

// ── Asteroid ──────────────────────────────────────────────────────────────────
const RADII  = [0, 16, 30, 50];   // por tamaño 1, 2, 3
const SPEEDS = [0, 85, 55, 32];   // velocidad base por tamaño
const POINTS = [0, 100, 50, 20];  // puntos por tamaño

// Polígono irregular de roca (compartido por Asteroid y ShootingStar)
function makeRockVerts(radius) {
  const n = randInt(8, 13);
  const verts = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const r = radius * rand(0.6, 1.0);
    verts.push([Math.cos(a) * r, Math.sin(a) * r]);
  }
  return verts;
}

class Asteroid {
  constructor(x, y, size = 3) {
    this.x    = x;
    this.y    = y;
    this.size = size;
    this.radius = RADII[size];
    this.dead = false;

    const angle = rand(0, Math.PI * 2);
    const speed = SPEEDS[size] + rand(-15, 15);
    this.vx = Math.cos(angle) * speed;
    this.vy = Math.sin(angle) * speed;
    this.rotSpeed = rand(-1.2, 1.2);
    this.rot = rand(0, Math.PI * 2);
    this.verts = makeRockVerts(this.radius);
  }

  update(dt) {
    this.x   = wrap(this.x + this.vx * dt, W);
    this.y   = wrap(this.y + this.vy * dt, H);
    this.rot += this.rotSpeed * dt;
  }

  split() {
    if (this.size <= 1) return [];
    return [
      new Asteroid(this.x, this.y, this.size - 1),
      new Asteroid(this.x, this.y, this.size - 1),
    ];
  }

  draw() {
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.rot);
    ctx.strokeStyle = '#fff';
    ctx.lineWidth   = 1.5;
    ctx.lineJoin    = 'round';
    ctx.beginPath();
    ctx.moveTo(this.verts[0][0], this.verts[0][1]);
    for (let i = 1; i < this.verts.length; i++)
      ctx.lineTo(this.verts[i][0], this.verts[i][1]);
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
  }
}

// ── Estrella Fugaz ────────────────────────────────────────────────────────────
// Asteroide especial: roca amarilla rápida, con estela de píxeles y vida limitada.
// tier 2 = grande (se parte en dos), tier 1 = pequeña (suelta un bonus).
const STAR_BASE_SPEED = SPEEDS[3] * 2.5;   // 80 px/s (2.5× asteroide grande)
const STAR_RADII      = [0, 10, 18];
const STAR_SPEEDS     = [0, STAR_BASE_SPEED * 2, STAR_BASE_SPEED];
const STAR_TTL        = [0, 3.5, 7];
const STAR_FADE       = [0, 1, 1.5];
const STAR_POINTS     = [0, 500, 250];
const STAR_TRAIL_RATE = [0, 70, 55];   // píxeles de estela emitidos por segundo
const STAR_TRAIL_LIFE = 0.45;          // s que dura cada píxel de la estela
const STAR_PIXEL      = 3;             // tamaño (y rejilla) de cada píxel

class ShootingStar {
  constructor(x, y, angle, tier = 2) {
    this.x      = x;
    this.y      = y;
    this.tier   = tier;
    this.radius = STAR_RADII[tier];
    const speed = STAR_SPEEDS[tier];
    this.vx     = Math.cos(angle) * speed;
    this.vy     = Math.sin(angle) * speed;
    this.ttl    = STAR_TTL[tier];
    this.rotSpeed = rand(-2, 2);
    this.rot    = rand(0, Math.PI * 2);
    this.verts  = makeRockVerts(this.radius);
    this.trail  = [];       // píxeles de la estela: { x, y, vx, vy, life }
    this.emitAcc = 0;
    this.dead   = false;
  }

  update(dt) {
    this.x    = wrap(this.x + this.vx * dt, W);
    this.y    = wrap(this.y + this.vy * dt, H);
    this.rot += this.rotSpeed * dt;
    this.ttl -= dt;
    if (this.ttl <= 0) this.dead = true;   // se desvanece sin explotar

    // Emitir píxeles detrás de la roca, opuestos a la dirección de avance
    const heading = Math.atan2(this.vy, this.vx);
    const bx = -Math.cos(heading), by = -Math.sin(heading);   // hacia atrás
    this.emitAcc += STAR_TRAIL_RATE[this.tier] * dt;
    while (this.emitAcc >= 1) {
      this.emitAcc -= 1;
      const side = rand(-0.6, 0.6) * this.radius;
      this.trail.push({
        x: this.x + bx * this.radius * 0.7 - by * side,
        y: this.y + by * this.radius * 0.7 + bx * side,
        vx: bx * rand(10, 35) + rand(-8, 8),
        vy: by * rand(10, 35) + rand(-8, 8),
        life: STAR_TRAIL_LIFE * rand(0.6, 1),
      });
    }

    // Los píxeles no se envuelven: se quedan atrás y se apagan solos
    for (const p of this.trail) {
      p.x    += p.vx * dt;
      p.y    += p.vy * dt;
      p.life -= dt;
    }
    this.trail = this.trail.filter(p => p.life > 0);
  }

  split() {
    if (this.tier <= 1) return [];
    const heading = Math.atan2(this.vy, this.vx);
    return [
      new ShootingStar(this.x, this.y, heading - rand(0.3, 0.7), 1),
      new ShootingStar(this.x, this.y, heading + rand(0.3, 0.7), 1),
    ];
  }

  draw() {
    const alpha = Math.min(1, this.ttl / STAR_FADE[this.tier]);
    ctx.save();

    // Estela de píxeles: alineados a una rejilla, de amarillo claro a naranja
    for (const p of this.trail) {
      const f = p.life / STAR_TRAIL_LIFE;
      ctx.globalAlpha = alpha * Math.min(1, f * 1.4);
      ctx.fillStyle   = f > 0.66 ? '#fff6a0' : f > 0.33 ? '#ffd84a' : '#ff8a00';
      const px = Math.round(p.x / STAR_PIXEL) * STAR_PIXEL;
      const py = Math.round(p.y / STAR_PIXEL) * STAR_PIXEL;
      ctx.fillRect(px, py, STAR_PIXEL, STAR_PIXEL);
    }

    // Cuerpo: misma roca irregular que los asteroides, en amarillo
    ctx.globalAlpha = alpha;
    ctx.translate(this.x, this.y);
    ctx.rotate(this.rot);
    ctx.strokeStyle = '#ffd84a';
    ctx.lineWidth   = 1.5;
    ctx.lineJoin    = 'round';
    ctx.beginPath();
    ctx.moveTo(this.verts[0][0], this.verts[0][1]);
    for (let i = 1; i < this.verts.length; i++)
      ctx.lineTo(this.verts[i][0], this.verts[i][1]);
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
  }
}

// ── Skins ─────────────────────────────────────────────────────────────────────
const SKIN_STORAGE_KEY = 'asteroids_ship_skin';

const SHIP_SKINS = [
  {
    name: 'Clásica',
    stroke: '#fff',
    nose: 21,
    flameX: -8,
    drawHull(c) {
      c.beginPath();
      c.moveTo( 20,  0);
      c.lineTo(-12, -9);
      c.lineTo( -7,  0);
      c.lineTo(-12,  9);
      c.closePath();
      c.stroke();
    },
  },
  {
    name: 'Interceptor',
    stroke: '#4ef',
    nose: 22,
    flameX: -12,
    drawHull(c) {
      c.beginPath();
      c.moveTo( 21,   0);
      c.lineTo(  2,  -5);
      c.lineTo(-13, -11);
      c.lineTo( -9,  -3);
      c.lineTo(-12,   0);
      c.lineTo( -9,   3);
      c.lineTo(-13,  11);
      c.lineTo(  2,   5);
      c.closePath();
      c.stroke();

      c.beginPath();
      c.moveTo( 8, 0);
      c.lineTo(-4, 0);
      c.stroke();
    },
  },
  {
    name: 'Fantasma',
    stroke: '#c9f',
    nose: 21,
    flameX: -6,
    drawHull(c) {
      c.beginPath();
      c.moveTo( 20,   0);
      c.lineTo( -3, -11);
      c.lineTo(-13,  -7);
      c.lineTo( -5,   0);
      c.lineTo(-13,   7);
      c.lineTo( -3,  11);
      c.closePath();
      c.stroke();
    },
  },
  {
    name: 'Halcón',
    stroke: '#fc4',
    nose: 20,
    flameX: -10,
    drawHull(c) {
      c.beginPath();
      c.moveTo( 19,  -3);
      c.lineTo(  6,  -4);
      c.lineTo( -6, -11);
      c.lineTo(-13,  -8);
      c.lineTo( -9,   0);
      c.lineTo(-13,   8);
      c.lineTo( -6,  11);
      c.lineTo(  6,   4);
      c.lineTo( 19,   3);
      c.lineTo( 12,   0);
      c.closePath();
      c.stroke();
    },
  },
  {
    name: 'Titán',
    stroke: '#0b7a3b',
    nose: 20,
    flameX: -9,
    scale: 2,
    scoreMultiplier: 2,
    drawHull(c) {
      c.beginPath();
      c.moveTo( 20,   0);
      c.lineTo(  8,  -7);
      c.lineTo( -6, -12);
      c.lineTo(-13,  -6);
      c.lineTo( -9,   0);
      c.lineTo(-13,   6);
      c.lineTo( -6,  12);
      c.lineTo(  8,   7);
      c.closePath();
      c.stroke();
    },
  },
];

function loadSkinIndex() {
  try {
    const saved = parseInt(localStorage.getItem(SKIN_STORAGE_KEY), 10);
    return Number.isInteger(saved) && saved >= 0 && saved < SHIP_SKINS.length ? saved : 0;
  } catch {
    return 0;
  }
}

function saveSkinIndex(index) {
  try {
    localStorage.setItem(SKIN_STORAGE_KEY, String(index));
  } catch {
    // Ignorar errores de almacenamiento (p. ej. modo privado)
  }
}

function drawShipSkin(skin, { scale = 1, stroke = skin.stroke, lineWidth = 1.5, thrusting = false } = {}) {
  ctx.save();
  ctx.scale(scale, scale);
  ctx.strokeStyle = stroke;
  ctx.lineWidth   = lineWidth / scale;
  ctx.lineJoin    = 'round';

  skin.drawHull(ctx);

  // Llama del propulsor
  if (thrusting && Math.random() > 0.35) {
    ctx.beginPath();
    ctx.moveTo(skin.flameX, -4);
    ctx.lineTo(skin.flameX - rand(6, 14), 0);
    ctx.lineTo(skin.flameX,  4);
    ctx.strokeStyle = 'rgba(255, 130, 0, 0.85)';
    ctx.stroke();
  }

  ctx.restore();
}

const currentSkin      = () => SHIP_SKINS[skinIndex];
const currentSkinScale = () => currentSkin().scale || 1;
function awardPoints(base) {
  score += Math.round(base * (currentSkin().scoreMultiplier || 1));
}

// ── Ship ──────────────────────────────────────────────────────────────────────
const SHIELD_RADIUS    = 24;   // radio del anillo del escudo
const SHIELD_GRACE     = 1;    // s de invencibilidad al romperse el escudo
const SPEED_BOOST_TIME = 5;    // s del bonus de velocidad (recoger otro reinicia)
const TRIPLE_SHOT_TIME = 5;    // s del triple disparo (recoger otro reinicia)

class Ship {
  constructor() { this.reset(); }

  reset() {
    this.x      = W / 2;
    this.y      = H / 2;
    this.angle  = -Math.PI / 2;
    this.vx     = 0;
    this.vy     = 0;
    this.radius = 12 * currentSkinScale();
    this.thrusting     = false;
    this.invincible    = 3;
    this.shootCooldown = 0;
    this.dead          = false;
    this.speedBoost    = 0;
    this.tripleShot    = 0;
    this.shield        = false;   // dura hasta el primer choque
  }

  // El escudo absorbe un choque y deja 1 s de invencibilidad
  breakShield() {
    this.shield     = false;
    this.invincible = SHIELD_GRACE;
  }

  update(dt) {
    if (this.dead) return;
    if (this.speedBoost    > 0) this.speedBoost    -= dt;
    if (this.tripleShot    > 0) this.tripleShot    -= dt;
    if (this.invincible    > 0) this.invincible    -= dt;
    if (this.shootCooldown > 0) this.shootCooldown -= dt;

    const ROT   = 3.5;   // rad/s
    const THRUST = 260 * (this.speedBoost > 0 ? 2.5 : 1);  // px/s²
    const DRAG   = 0.987;

    if (keys['ArrowLeft'])  this.angle -= ROT * dt;
    if (keys['ArrowRight']) this.angle += ROT * dt;

    this.thrusting = !!keys['ArrowUp'];
    if (this.thrusting) {
      this.vx += Math.cos(this.angle) * THRUST * dt;
      this.vy += Math.sin(this.angle) * THRUST * dt;
    }

    this.vx *= DRAG;
    this.vy *= DRAG;
    this.x = wrap(this.x + this.vx * dt, W);
    this.y = wrap(this.y + this.vy * dt, H);
  }

  tryShoot() {
    if (this.shootCooldown > 0 || this.dead) return [];
    // La cadencia rápida la da solo el bonus de velocidad (también para el triple)
    this.shootCooldown = this.speedBoost > 0 ? 0.05 : 0.2;
    const nose = currentSkin().nose * currentSkinScale();
    const ox = this.x + Math.cos(this.angle) * nose;
    const oy = this.y + Math.sin(this.angle) * nose;
    if (this.tripleShot > 0) {
      const spread = 11.5 * (Math.PI / 180);
      return [
        new Bullet(ox, oy, this.angle),
        new Bullet(ox, oy, this.angle - spread),
        new Bullet(ox, oy, this.angle + spread),
      ];
    }
    return [new Bullet(ox, oy, this.angle)];
  }

  draw() {
    if (this.dead) return;
    // Parpadeo durante invencibilidad de reaparición
    if (this.invincible > 0 && Math.floor(this.invincible * 8) % 2 === 0) return;

    const skin = currentSkin();
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.angle);
    drawShipSkin(skin, {
      scale: currentSkinScale(),
      stroke: this.speedBoost > 0 ? '#0ff' : skin.stroke,
      lineWidth: 1.5,
      thrusting: this.thrusting,
    });

    // Círculo decreciente del triple disparo
    if (this.tripleShot > 0) {
      ctx.beginPath();
      ctx.arc(0, 0, this.tripleShot * 3, 0, Math.PI * 2);
      ctx.strokeStyle = '#ff0';
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    ctx.restore();

    // Anillo brillante del escudo alrededor de la nave
    if (this.shield) {
      ctx.save();
      ctx.translate(this.x, this.y);
      ctx.strokeStyle = '#3cf';
      ctx.lineWidth   = 2.5;
      ctx.shadowColor = '#3cf';
      ctx.shadowBlur  = 12;
      ctx.globalAlpha = 0.85;
      ctx.beginPath();
      ctx.arc(0, 0, SHIELD_RADIUS * currentSkinScale(), 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }
}

// ── PowerUp (velocidad / vida / escudo) ───────────────────────────────────────
// Corazón pixel-art del bonus de vida (1 = píxel encendido)
const HEART_PIXELS = [
  [0, 1, 1, 0, 1, 1, 0],
  [1, 1, 1, 1, 1, 1, 1],
  [1, 1, 1, 1, 1, 1, 1],
  [0, 1, 1, 1, 1, 1, 0],
  [0, 0, 1, 1, 1, 0, 0],
  [0, 0, 0, 1, 0, 0, 0],
];
const HEART_PIXEL = 3;   // px por celda → corazón de 21×18 px

class PowerUp {
  constructor(x, y, vx = 0, vy = 0, kind = 'speed') {
    this.x      = x;
    this.y      = y;
    this.vx     = vx * 0.5;
    this.vy     = vy * 0.5;
    this.kind   = kind;
    this.radius = 11;
    this.ttl    = 12;
    this.dead   = false;
  }

  update(dt) {
    this.x = wrap(this.x + this.vx * dt, W);
    this.y = wrap(this.y + this.vy * dt, H);
    this.ttl -= dt;
    if (this.ttl <= 0) this.dead = true;
  }

  draw() {
    // Parpadea durante los últimos 3 s
    if (this.ttl < 3 && Math.floor(this.ttl * 6) % 2 === 0) return;
    ctx.save();
    ctx.translate(Math.round(this.x), Math.round(this.y));

    if (this.kind === 'life') {
      // Corazón pixel rojo, centrado
      const cols = HEART_PIXELS[0].length, rows = HEART_PIXELS.length;
      const ox = -(cols * HEART_PIXEL) / 2;
      const oy = -(rows * HEART_PIXEL) / 2;
      ctx.fillStyle = '#f22';
      for (let r = 0; r < rows; r++)
        for (let c = 0; c < cols; c++)
          if (HEART_PIXELS[r][c])
            ctx.fillRect(ox + c * HEART_PIXEL, oy + r * HEART_PIXEL, HEART_PIXEL, HEART_PIXEL);
    } else if (this.kind === 'shield') {
      // Anillo brillante azul-cian del escudo
      ctx.strokeStyle = '#3cf';
      ctx.lineWidth   = 2;
      ctx.shadowColor = '#3cf';
      ctx.shadowBlur  = 8;
      ctx.beginPath();
      ctx.arc(0, 0, 8, 0, Math.PI * 2);
      ctx.stroke();
    } else if (this.kind === 'triple') {
      // Triángulo amarillo con tres puntos
      ctx.strokeStyle = '#ff0';
      ctx.lineWidth   = 2;
      ctx.beginPath();
      ctx.moveTo(0, -6);
      ctx.lineTo(-6, 4);
      ctx.lineTo(6, 4);
      ctx.closePath();
      ctx.stroke();
      ctx.fillStyle = '#ff0';
      [[-5, -5], [5, -5], [0, 5]].forEach(p => {
        ctx.beginPath();
        ctx.arc(p[0], p[1], 1.5, 0, Math.PI * 2);
        ctx.fill();
      });
    } else {
      // Dos "ʌ" cian, una encima de la otra
      ctx.strokeStyle = '#0ff';
      ctx.lineWidth   = 2;
      ctx.lineJoin    = 'miter';
      ctx.lineCap     = 'square';
      for (const dy of [-4, 4]) {
        ctx.beginPath();
        ctx.moveTo(-7, dy + 3);
        ctx.lineTo( 0, dy - 4);
        ctx.lineTo( 7, dy + 3);
        ctx.stroke();
      }
    }

    ctx.restore();
  }
}

// ── Partículas (explosión) ────────────────────────────────────────────────────
class Particle {
  constructor(x, y) {
    this.x  = x;
    this.y  = y;
    const angle = rand(0, Math.PI * 2);
    const speed = rand(30, 130);
    this.vx   = Math.cos(angle) * speed;
    this.vy   = Math.sin(angle) * speed;
    this.life = rand(0.4, 1.1);
    this.ttl  = this.life;
    this.dead = false;
  }

  update(dt) {
    this.x  += this.vx * dt;
    this.y  += this.vy * dt;
    this.ttl -= dt;
    if (this.ttl <= 0) this.dead = true;
  }

  draw() {
    const alpha = this.ttl / this.life;
    ctx.strokeStyle = `rgba(255,255,255,${alpha.toFixed(2)})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(this.x, this.y);
    ctx.lineTo(this.x - this.vx * 0.05, this.y - this.vy * 0.05);
    ctx.stroke();
  }
}

// ── Estado del juego ──────────────────────────────────────────────────────────
const MAX_LIVES = 6;
let ship, bullets, asteroids, particles, powerups, stars;
let score, lives, level;
let state;      // 'playing' | 'dead' | 'gameover'
let deadTimer;
let starTimer;  // segundos hasta la próxima estrella fugaz
let skinIndex = loadSkinIndex();

function cycleSkin() {
  skinIndex = (skinIndex + 1) % SHIP_SKINS.length;
  saveSkinIndex(skinIndex);
  if (ship) ship.radius = 12 * currentSkinScale();
}

function spawnShootingStar() {
  // Entra por un borde aleatorio, apuntando hacia la zona central
  const edge = randInt(0, 3);
  const x = edge === 0 ? 0 : edge === 1 ? W : rand(0, W);
  const y = edge === 2 ? 0 : edge === 3 ? H : rand(0, H);
  const tx = rand(W * 0.25, W * 0.75);
  const ty = rand(H * 0.25, H * 0.75);
  stars.push(new ShootingStar(x, y, Math.atan2(ty - y, tx - x), 2));
}

function spawnAsteroids(count) {
  const SAFE_DIST = 130;
  for (let i = 0; i < count; i++) {
    let x, y;
    do {
      x = rand(0, W);
      y = rand(0, H);
    } while (Math.hypot(x - W / 2, y - H / 2) < SAFE_DIST);
    asteroids.push(new Asteroid(x, y, 3));
  }
}

function initGame() {
  ship          = new Ship();
  bullets   = [];
  asteroids = [];
  particles = [];
  powerups  = [];
  stars     = [];
  score     = 0;
  lives     = 3;
  level     = 1;
  state     = 'playing';
  starTimer = rand(15, 25);
  spawnAsteroids(4);
}

function nextLevel() {
  level++;
  bullets   = [];
  particles = [];
  powerups  = [];
  stars     = [];
  starTimer = rand(15, 25);
  const keepShield = ship.shield;   // el escudo se conserva entre niveles
  ship.reset();
  ship.shield = keepShield;
  spawnAsteroids(3 + level);
}

function explode(x, y, count = 8) {
  for (let i = 0; i < count; i++) particles.push(new Particle(x, y));
}

function killShip() {
  explode(ship.x, ship.y, 14);
  ship.dead = true;
  lives--;
  if (lives <= 0) {
    state = 'gameover';
  } else {
    state     = 'dead';
    deadTimer = 2;
  }
}

// ── Update ────────────────────────────────────────────────────────────────────
function update(dt) {
  if (pressed('KeyC')) cycleSkin();

  if (state === 'gameover') {
    if (pressed('Space')) initGame();
    particles.forEach(p => p.update(dt));
    particles = particles.filter(p => !p.dead);
    return;
  }

  if (state === 'dead') {
    deadTimer -= dt;
    particles.forEach(p => p.update(dt));
    particles = particles.filter(p => !p.dead);
    asteroids.forEach(a => a.update(dt));
    stars.forEach(s => s.update(dt));
    stars = stars.filter(s => !s.dead);
    if (deadTimer <= 0) { state = 'playing'; ship.reset(); }
    return;
  }

  // Aparición periódica de la estrella fugaz
  starTimer -= dt;
  if (starTimer <= 0) {
    if (!stars.some(s => s.tier === 2)) spawnShootingStar();
    starTimer = rand(15, 25);
  }

  // Disparar
  const fire = pressed('Space') || (ship.speedBoost > 0 && keys['Space']);
  if (fire) {
    bullets.push(...ship.tryShoot());
  }

  ship.update(dt);
  bullets.forEach(b => b.update(dt));
  asteroids.forEach(a => a.update(dt));
  stars.forEach(s => s.update(dt));
  particles.forEach(p => p.update(dt));
  powerups.forEach(p => p.update(dt));

  powerups  = powerups.filter(p => !p.dead);
  bullets   = bullets.filter(b => !b.dead);
  particles = particles.filter(p => !p.dead);
  stars     = stars.filter(s => !s.dead);

  // Bala vs asteroide
  const newAsteroids = [];
  for (const b of bullets) {
    for (const a of asteroids) {
      if (!a.dead && !b.dead && dist(b, a) < a.radius) {
        b.dead = true;
        a.dead = true;
        awardPoints(POINTS[a.size]);
        explode(a.x, a.y, a.size * 5);
        newAsteroids.push(...a.split());
        if (Math.random() < 0.1) {
          const kind = Math.random() < 0.5 ? 'speed' : 'triple';
          powerups.push(new PowerUp(a.x, a.y, a.vx, a.vy, kind));
        }
      }
    }
  }
  asteroids = asteroids.filter(a => !a.dead).concat(newAsteroids);

  // Bala vs estrella fugaz
  const newStars = [];
  for (const b of bullets) {
    for (const s of stars) {
      if (!s.dead && !b.dead && dist(b, s) < s.radius) {
        b.dead = true;
        s.dead = true;
        awardPoints(STAR_POINTS[s.tier]);
        explode(s.x, s.y, 10);
        newStars.push(...s.split());
        if (s.tier === 1) {
          const pool = lives < MAX_LIVES ? ['life', 'speed', 'shield', 'triple'] : ['speed', 'shield', 'triple'];
          const kind = pool[randInt(0, pool.length - 1)];
          powerups.push(new PowerUp(s.x, s.y, 0, 0, kind));
        }
      }
    }
  }
  stars   = stars.filter(s => !s.dead).concat(newStars);
  bullets = bullets.filter(b => !b.dead);

  // Nave vs power-up
  for (const p of powerups) {
    if (dist(ship, p) < ship.radius + p.radius) {
      if (p.kind === 'life') lives = Math.min(lives + 1, MAX_LIVES);
      else if (p.kind === 'shield') ship.shield     = true;
      else if (p.kind === 'triple') ship.tripleShot = TRIPLE_SHOT_TIME;
      else if (p.kind === 'speed')  ship.speedBoost = SPEED_BOOST_TIME;
      p.dead = true;
    }
  }
  powerups = powerups.filter(p => !p.dead);

  // Nave vs asteroide / estrella fugaz
  if (ship.invincible <= 0) {
    if (ship.shield) {
      // El escudo destruye el primer objeto que toca (con puntos) y se rompe
      const shieldRadius = SHIELD_RADIUS * currentSkinScale();
      const a = asteroids.find(a => dist(ship, a) < shieldRadius + a.radius * 0.82);
      const s = a ? null : stars.find(s => dist(ship, s) < shieldRadius + s.radius * 0.85);
      if (a) {
        a.dead = true;
        awardPoints(POINTS[a.size]);
        explode(a.x, a.y, a.size * 5);
        asteroids = asteroids.filter(a => !a.dead);
        ship.breakShield();
      } else if (s) {
        s.dead = true;
        awardPoints(STAR_POINTS[s.tier]);
        explode(s.x, s.y, 10);
        stars = stars.filter(s => !s.dead);
        ship.breakShield();
      }
    } else {
      for (const a of asteroids) {
        if (dist(ship, a) < ship.radius + a.radius * 0.82) {
          killShip();
          break;
        }
      }
      if (!ship.dead) {
        for (const s of stars) {
          if (dist(ship, s) < ship.radius + s.radius * 0.85) {
            killShip();
            break;
          }
        }
      }
    }
  }

  // Nivel completado
  if (asteroids.length === 0) nextLevel();
}

// ── Draw ──────────────────────────────────────────────────────────────────────
function drawLifeIcon(x, y) {
  const skin = currentSkin();
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-Math.PI / 2);
  drawShipSkin(skin, { scale: 0.45 * currentSkinScale(), stroke: skin.stroke, lineWidth: 1.2 });
  ctx.restore();
}

function drawHUD() {
  ctx.fillStyle = '#fff';
  ctx.font = '15px monospace';

  ctx.textAlign = 'left';
  ctx.fillText(`SCORE  ${score}`, 14, 26);

  ctx.textAlign = 'center';
  ctx.fillText(`NIVEL ${level}`, W / 2, 26);

  for (let i = 0; i < lives; i++)
    drawLifeIcon(W - 16 - i * 22, 18);

  const skin = SHIP_SKINS[skinIndex];
  ctx.textAlign = 'left';
  ctx.font = '13px monospace';
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  ctx.fillText(`NAVE: ${skin.name.toUpperCase()}  [C]`, 14, H - 14);
}

function drawOverlay(title, sub) {
  ctx.textAlign   = 'center';
  ctx.fillStyle   = '#fff';
  ctx.font        = 'bold 46px monospace';
  ctx.fillText(title, W / 2, H / 2 - 18);
  ctx.font        = '18px monospace';
  ctx.fillStyle   = 'rgba(255,255,255,0.65)';
  ctx.fillText(sub, W / 2, H / 2 + 22);
}

function draw() {
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, W, H);

  particles.forEach(p => p.draw());
  asteroids.forEach(a => a.draw());
  stars.forEach(s => s.draw());
  bullets.forEach(b => b.draw());
  powerups.forEach(p => p.draw());
  ship.draw();

  drawHUD();

  if (state === 'gameover')
    drawOverlay('GAME OVER', `PUNTAJE: ${score}   —   ESPACIO PARA REINICIAR`);
}

// ── Loop principal ────────────────────────────────────────────────────────────
let lastTime = null;

function loop(ts) {
  const dt = lastTime === null ? 0 : Math.min((ts - lastTime) / 1000, 0.05);
  lastTime = ts;
  update(dt);
  draw();
  requestAnimationFrame(loop);
}

initGame();
requestAnimationFrame(loop);
