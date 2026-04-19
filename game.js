// ============================================================
// 合金弹头 - Metal Slug Mini Game
// ============================================================

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// --- Constants ---
const W = 960, H = 540;
canvas.width = W; canvas.height = H;

const GROUND_Y = H - 60;
const GRAVITY = 0.6;
const LEVEL_W = 5200;

// --- Game State ---
let state = 'menu'; // menu, playing, gameover, victory
let score = 0, gameTime = 0;
let cameraX = 0;
let shakeX = 0, shakeY = 0, shakeTime = 0;

// --- Input ---
const keys = {};
window.addEventListener('keydown', e => { keys[e.key.toLowerCase()] = true; e.preventDefault(); });
window.addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false; });

// Touch controls
document.querySelectorAll('[data-key]').forEach(btn => {
    const k = btn.dataset.key;
    const activate = e => {
        e.preventDefault();
        resumeAudio();
        keys[k] = true;
        btn.classList.add('active');
    };
    const deactivate = e => {
        e.preventDefault();
        keys[k] = false;
        btn.classList.remove('active');
    };
    btn.addEventListener('touchstart', activate, { passive: false });
    btn.addEventListener('touchend', deactivate, { passive: false });
    btn.addEventListener('touchcancel', deactivate, { passive: false });
    btn.addEventListener('mousedown', activate);
    btn.addEventListener('mouseup', deactivate);
    btn.addEventListener('mouseleave', deactivate);
});

// Resume audio on any screen tap (WeChat / mobile browsers)
window.addEventListener('touchstart', resumeAudio, { passive: true });
window.addEventListener('mousedown', resumeAudio, { passive: true });

// Prevent scrolling and gestures in WeChat
document.addEventListener('touchmove', e => e.preventDefault(), { passive: false });

// --- Sound System ---
let audioReady = false;
const audioCtx = new (window.AudioContext || window.webkitAudioContext)();

function resumeAudio() {
    if (!audioReady && audioCtx.state === 'suspended') {
        audioCtx.resume().then(() => { audioReady = true; });
    }
    audioReady = true;
}

function playSound(type) {
    if (!audioReady) return;
    try {
        const g = audioCtx.createGain();
        g.connect(audioCtx.destination);
        const o = audioCtx.createOscillator();
        o.connect(g);

        if (type === 'shoot') {
            o.type = 'square'; o.frequency.value = 440;
            g.gain.setValueAtTime(0.08, audioCtx.currentTime);
            g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.08);
            o.start(); o.stop(audioCtx.currentTime + 0.08);
        } else if (type === 'shotgun') {
            o.type = 'sawtooth'; o.frequency.value = 200;
            g.gain.setValueAtTime(0.12, audioCtx.currentTime);
            g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.15);
            o.start(); o.stop(audioCtx.currentTime + 0.15);
        } else if (type === 'flame') {
            o.type = 'sawtooth'; o.frequency.value = 100;
            g.gain.setValueAtTime(0.06, audioCtx.currentTime);
            g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.1);
            o.start(); o.stop(audioCtx.currentTime + 0.1);
        } else if (type === 'hit') {
            o.type = 'triangle'; o.frequency.value = 300;
            o.frequency.exponentialRampToValueAtTime(100, audioCtx.currentTime + 0.1);
            g.gain.setValueAtTime(0.1, audioCtx.currentTime);
            g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.1);
            o.start(); o.stop(audioCtx.currentTime + 0.1);
        } else if (type === 'explode') {
            o.type = 'sawtooth'; o.frequency.value = 80;
            o.frequency.exponentialRampToValueAtTime(20, audioCtx.currentTime + 0.4);
            g.gain.setValueAtTime(0.15, audioCtx.currentTime);
            g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.4);
            o.start(); o.stop(audioCtx.currentTime + 0.4);
        } else if (type === 'pickup') {
            o.type = 'sine';
            o.frequency.setValueAtTime(523, audioCtx.currentTime);
            o.frequency.setValueAtTime(659, audioCtx.currentTime + 0.1);
            o.frequency.setValueAtTime(784, audioCtx.currentTime + 0.2);
            g.gain.setValueAtTime(0.1, audioCtx.currentTime);
            g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.3);
            o.start(); o.stop(audioCtx.currentTime + 0.3);
        } else if (type === 'jump') {
            o.type = 'sine';
            o.frequency.setValueAtTime(250, audioCtx.currentTime);
            o.frequency.exponentialRampToValueAtTime(500, audioCtx.currentTime + 0.15);
            g.gain.setValueAtTime(0.06, audioCtx.currentTime);
            g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.15);
            o.start(); o.stop(audioCtx.currentTime + 0.15);
        } else if (type === 'death') {
            o.type = 'sawtooth';
            o.frequency.setValueAtTime(400, audioCtx.currentTime);
            o.frequency.exponentialRampToValueAtTime(50, audioCtx.currentTime + 0.8);
            g.gain.setValueAtTime(0.12, audioCtx.currentTime);
            g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.8);
            o.start(); o.stop(audioCtx.currentTime + 0.8);
        } else if (type === 'grenade') {
            o.type = 'square'; o.frequency.value = 150;
            o.frequency.exponentialRampToValueAtTime(30, audioCtx.currentTime + 0.5);
            g.gain.setValueAtTime(0.12, audioCtx.currentTime);
            g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.5);
            o.start(); o.stop(audioCtx.currentTime + 0.5);
        }
    } catch (e) {}
}

// --- Particles ---
const particles = [];

function spawnParticles(x, y, count, color, speed = 3) {
    for (let i = 0; i < count; i++) {
        particles.push({
            x, y,
            vx: (Math.random() - 0.5) * speed * 2,
            vy: (Math.random() - 1) * speed,
            life: 20 + Math.random() * 20,
            maxLife: 40,
            color,
            size: 2 + Math.random() * 3
        });
    }
}

function updateParticles() {
    for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx; p.y += p.vy;
        p.vy += 0.1;
        p.life--;
        if (p.life <= 0) particles.splice(i, 1);
    }
}

function drawParticles() {
    for (const p of particles) {
        ctx.globalAlpha = p.life / p.maxLife;
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x - cameraX + shakeX, p.y + shakeY, p.size, p.size);
    }
    ctx.globalAlpha = 1;
}

// --- Screen shake ---
function screenShake(duration) { shakeTime = duration; }
function updateShake() {
    if (shakeTime > 0) {
        shakeX = (Math.random() - 0.5) * 6;
        shakeY = (Math.random() - 0.5) * 6;
        shakeTime--;
    } else { shakeX = 0; shakeY = 0; }
}

// --- Terrain ---
const platforms = [];
// Ground segments
platforms.push({ x: 0, y: GROUND_Y, w: 800, h: 60 });
platforms.push({ x: 850, y: GROUND_Y, w: 600, h: 60 });
platforms.push({ x: 1500, y: GROUND_Y, w: 1200, h: 60 });
platforms.push({ x: 2800, y: GROUND_Y, w: 2400, h: 60 });

// Elevated platforms
platforms.push({ x: 200, y: GROUND_Y - 80, w: 120, h: 16 });
platforms.push({ x: 450, y: GROUND_Y - 120, w: 100, h: 16 });
platforms.push({ x: 900, y: GROUND_Y - 90, w: 150, h: 16 });
platforms.push({ x: 1200, y: GROUND_Y - 70, w: 100, h: 16 });
platforms.push({ x: 1700, y: GROUND_Y - 100, w: 200, h: 16 });
platforms.push({ x: 2100, y: GROUND_Y - 80, w: 120, h: 16 });
platforms.push({ x: 2500, y: GROUND_Y - 110, w: 150, h: 16 });
platforms.push({ x: 3200, y: GROUND_Y - 90, w: 200, h: 16 });
platforms.push({ x: 3800, y: GROUND_Y - 100, w: 160, h: 16 });
platforms.push({ x: 4200, y: GROUND_Y - 80, w: 120, h: 16 });

// Obstacles (decorative barriers)
const obstacles = [
    { x: 350, y: GROUND_Y - 40, w: 30, h: 40 },
    { x: 1050, y: GROUND_Y - 50, w: 40, h: 50 },
    { x: 1800, y: GROUND_Y - 35, w: 30, h: 35 },
    { x: 2600, y: GROUND_Y - 45, w: 35, h: 45 },
    { x: 3100, y: GROUND_Y - 40, w: 30, h: 40 },
    { x: 3900, y: GROUND_Y - 50, w: 40, h: 50 },
    { x: 4500, y: GROUND_Y - 35, w: 30, h: 35 },
];

// --- Bullets ---
const bullets = [];

function createBullet(x, y, vx, vy, owner, type = 'normal', damage = 1) {
    bullets.push({ x, y, vx, vy, owner, type, damage, life: 180 });
}

function updateBullets() {
    for (let i = bullets.length - 1; i >= 0; i--) {
        const b = bullets[i];
        b.x += b.vx; b.y += b.vy;
        b.life--;

        if (b.life <= 0 || b.x < cameraX - 50 || b.x > cameraX + W + 50 || b.y < -50 || b.y > H + 50) {
            bullets.splice(i, 1);
            continue;
        }

        // Check terrain collision
        for (const p of platforms) {
            if (b.x > p.x && b.x < p.x + p.w && b.y > p.y && b.y < p.y + p.h) {
                spawnParticles(b.x, b.y, 3, '#ff0', 2);
                bullets.splice(i, 1);
                break;
            }
        }
    }
}

function drawBullets() {
    for (const b of bullets) {
        const sx = b.x - cameraX + shakeX;
        const sy = b.y + shakeY;

        if (b.type === 'flame') {
            ctx.fillStyle = `hsl(${Math.random() * 40 + 10}, 100%, ${50 + Math.random() * 30}%)`;
            ctx.beginPath();
            ctx.arc(sx, sy, 6 + Math.random() * 4, 0, Math.PI * 2);
            ctx.fill();
        } else if (b.owner === 'player') {
            ctx.fillStyle = '#ff0';
            ctx.fillRect(sx - 4, sy - 2, 8, 4);
            ctx.fillStyle = '#fff';
            ctx.fillRect(sx - 2, sy - 1, 4, 2);
        } else {
            ctx.fillStyle = '#f44';
            ctx.fillRect(sx - 3, sy - 3, 6, 6);
        }
    }
}

// --- Grenades ---
const grenades = [];

function throwGrenade(x, y, dir) {
    grenades.push({
        x, y: y - 20,
        vx: dir * 4, vy: -8,
        timer: 60,
        owner: 'player'
    });
}

function updateGrenades() {
    for (let i = grenades.length - 1; i >= 0; i--) {
        const g = grenades[i];
        g.x += g.vx;
        g.vy += GRAVITY;
        g.y += g.vy;
        g.timer--;

        // Ground bounce
        if (g.y >= GROUND_Y - 8) { g.y = GROUND_Y - 8; g.vy *= -0.3; g.vx *= 0.8; }

        if (g.timer <= 0) {
            // Explode
            playSound('explode');
            screenShake(10);
            spawnParticles(g.x, g.y, 25, '#ff4400', 6);
            spawnParticles(g.x, g.y, 15, '#ffaa00', 4);

            // Damage enemies in radius
            const radius = 120;
            for (const e of enemies) {
                if (e.dead) continue;
                const dx = e.x - g.x, dy = e.y - g.y;
                if (Math.sqrt(dx * dx + dy * dy) < radius) {
                    damageEnemy(e, 5);
                }
            }
            // Damage boss
            if (boss && !boss.dead) {
                const dx = boss.x - g.x, dy = boss.y - g.y;
                if (Math.sqrt(dx * dx + dy * dy) < radius) {
                    damageBoss(5);
                }
            }
            grenades.splice(i, 1);
        }
    }
}

function drawGrenades() {
    for (const g of grenades) {
        const sx = g.x - cameraX + shakeX;
        const sy = g.y + shakeY;
        ctx.fillStyle = '#4a4';
        ctx.beginPath();
        ctx.arc(sx, sy, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#6c6';
        ctx.beginPath();
        ctx.arc(sx - 1, sy - 1, 2, 0, Math.PI * 2);
        ctx.fill();
    }
}

// --- Weapon Pickups ---
const pickups = [];
const weaponTypes = ['S', 'F'];

function spawnPickup(x, y, type) {
    pickups.push({ x, y: y - 30, w: 30, h: 20, type, bounce: 0, active: true });
}

function updatePickups() {
    for (const p of pickups) {
        if (!p.active) continue;
        p.bounce += 0.08;
    }
}

function drawPickups() {
    for (const p of pickups) {
        if (!p.active) continue;
        const sx = p.x - cameraX + shakeX;
        const sy = p.y + Math.sin(p.bounce) * 5 + shakeY;

        // Box
        ctx.fillStyle = '#888';
        ctx.fillRect(sx, sy, p.w, p.h);
        ctx.strokeStyle = '#aaa';
        ctx.lineWidth = 2;
        ctx.strokeRect(sx, sy, p.w, p.h);

        // Letter
        ctx.fillStyle = p.type === 'S' ? '#f80' : '#f00';
        ctx.font = 'bold 14px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(p.type, sx + p.w / 2, sy + 15);
    }
}

// --- Player ---
const player = {
    x: 100, y: GROUND_Y - 40,
    vx: 0, vy: 0,
    w: 24, h: 40,
    hp: 100, maxHp: 100,
    lives: 3,
    weapon: 'H', // H=pistol, S=shotgun, F=flamethrower
    ammo: 0, // infinite for H
    dir: 1, // 1=right, -1=left
    onGround: false,
    crouching: false,
    shooting: false,
    shootCooldown: 0,
    grenades: 10,
    invincible: 0,
    dead: false,
    respawnTimer: 0,
    animFrame: 0,
    animTimer: 0
};

function resetPlayer() {
    player.x = 100; player.y = GROUND_Y - 40;
    player.vx = 0; player.vy = 0;
    player.hp = player.maxHp;
    player.weapon = 'H'; player.ammo = 0;
    player.grenades = 10;
    player.dir = 1;
    player.dead = false;
    player.invincible = 120;
    player.crouching = false;
    player.shootCooldown = 0;
}

function updatePlayer() {
    if (player.dead) {
        player.respawnTimer--;
        if (player.respawnTimer <= 0) {
            if (player.lives > 0) {
                player.lives--;
                resetPlayer();
            } else {
                state = 'gameover';
            }
        }
        return;
    }

    if (player.invincible > 0) player.invincible--;
    if (player.shootCooldown > 0) player.shootCooldown--;

    // Animation
    player.animTimer++;
    if (player.animTimer > 8) { player.animTimer = 0; player.animFrame = (player.animFrame + 1) % 4; }

    // Movement
    const speed = player.crouching ? 1.5 : 4;
    player.vx = 0;

    if (keys['a'] || keys['arrowleft']) { player.vx = -speed; player.dir = -1; }
    if (keys['d'] || keys['arrowright']) { player.vx = speed; player.dir = 1; }

    player.crouching = (keys['s'] || keys['arrowdown']) && player.onGround;

    // Jump
    if ((keys['w'] || keys['arrowup']) && player.onGround && !player.crouching) {
        player.vy = -12;
        player.onGround = false;
        playSound('jump');
    }

    // Gravity
    player.vy += GRAVITY;

    // Move
    player.x += player.vx;
    player.y += player.vy;

    // Platform collision
    player.onGround = false;
    for (const p of platforms) {
        if (player.x + player.w > p.x && player.x < p.x + p.w) {
            if (player.y + player.h > p.y && player.y + player.h < p.y + p.h + 10 && player.vy >= 0) {
                player.y = p.y - player.h;
                player.vy = 0;
                player.onGround = true;
            }
        }
    }

    // Fall death
    if (player.y > H + 50) {
        killPlayer();
    }

    // Clamp to level
    if (player.x < 0) player.x = 0;
    if (player.x > LEVEL_W - player.w) player.x = LEVEL_W - player.w;

    // Shooting
    const shootKey = keys['j'] || keys[' '];
    if (shootKey && player.shootCooldown <= 0) {
        shoot();
    }

    // Grenade
    if (keys['k'] && player.grenades > 0 && player.shootCooldown <= 0) {
        throwGrenade(player.x + player.w / 2, player.y, player.dir);
        player.grenades--;
        player.shootCooldown = 30;
    }

    // Pickup collision
    for (const p of pickups) {
        if (!p.active) continue;
        if (player.x < p.x + p.w && player.x + player.w > p.x &&
            player.y < p.y + p.h && player.y + player.h > p.y) {
            p.active = false;
            player.weapon = p.type;
            player.ammo = p.type === 'S' ? 30 : 200;
            playSound('pickup');
            score += 500;
        }
    }
}

function shoot() {
    const bx = player.x + (player.dir > 0 ? player.w : 0);
    const by = player.y + (player.crouching ? player.h - 15 : player.h / 2 - 5);

    if (player.weapon === 'H') {
        createBullet(bx, by, player.dir * 12, 0, 'player', 'normal', 1);
        player.shootCooldown = 12;
        playSound('shoot');
    } else if (player.weapon === 'S') {
        if (player.ammo <= 0) { player.weapon = 'H'; return; }
        player.ammo--;
        for (let i = -2; i <= 2; i++) {
            createBullet(bx, by, player.dir * 10, i * 1.5, 'player', 'normal', 2);
        }
        player.shootCooldown = 20;
        playSound('shotgun');
    } else if (player.weapon === 'F') {
        if (player.ammo <= 0) { player.weapon = 'H'; return; }
        player.ammo--;
        for (let i = 0; i < 3; i++) {
            createBullet(bx + i * 8 * player.dir, by + (Math.random() - 0.5) * 10,
                player.dir * (6 + Math.random() * 2), (Math.random() - 0.5) * 2,
                'player', 'flame', 1);
        }
        player.shootCooldown = 4;
        playSound('flame');
    }
}

function killPlayer() {
    if (player.invincible > 0 || player.dead) return;
    player.dead = true;
    player.respawnTimer = 90;
    playSound('death');
    spawnParticles(player.x + player.w / 2, player.y + player.h / 2, 20, '#f44', 5);
    screenShake(15);
}

function damagePlayer(dmg) {
    if (player.invincible > 0 || player.dead) return;
    player.hp -= dmg;
    player.invincible = 30;
    screenShake(5);
    spawnParticles(player.x + player.w / 2, player.y + player.h / 2, 8, '#f44', 3);
    playSound('hit');
    if (player.hp <= 0) killPlayer();
}

function drawPlayer() {
    if (player.dead) return;
    if (player.invincible > 0 && Math.floor(player.invincible / 3) % 2 === 0) return;

    const sx = player.x - cameraX + shakeX;
    const sy = player.y + shakeY;
    const h = player.crouching ? player.h - 12 : player.h;
    const drawY = player.crouching ? sy + 12 : sy;

    ctx.save();
    ctx.translate(sx + player.w / 2, drawY);

    // Body
    ctx.fillStyle = '#4a7';
    ctx.fillRect(-player.w / 2, 0, player.w, h);

    // Head
    ctx.fillStyle = '#d9a';
    ctx.fillRect(-6, -12, 12, 12);

    // Helmet
    ctx.fillStyle = '#365';
    ctx.fillRect(-8, -16, 16, 6);

    // Eyes
    ctx.fillStyle = '#000';
    ctx.fillRect(player.dir > 0 ? 2 : -5, -9, 3, 3);

    // Gun
    ctx.fillStyle = '#666';
    const gunY = player.crouching ? h - 20 : h / 2 - 4;
    ctx.fillRect(player.dir > 0 ? player.w / 2 : -player.w / 2 - 12, gunY, 14, 4);

    // Legs (animation)
    ctx.fillStyle = '#356';
    if (!player.onGround) {
        ctx.fillRect(-8, h, 6, 8);
        ctx.fillRect(2, h, 6, 8);
    } else if (Math.abs(player.vx) > 0) {
        const legOffset = Math.sin(player.animTimer * 0.5 + player.animFrame) * 4;
        ctx.fillRect(-6 + legOffset, h, 6, 8);
        ctx.fillRect(0 - legOffset, h, 6, 8);
    } else {
        ctx.fillRect(-6, h, 6, 8);
        ctx.fillRect(0, h, 6, 8);
    }

    ctx.restore();
}

// --- Enemies ---
const enemies = [];

function createEnemy(type, x, y) {
    const base = {
        type, x, y,
        vx: 0, vy: 0,
        dead: false,
        dir: -1,
        shootTimer: 60 + Math.random() * 60,
        animFrame: 0,
        animTimer: 0,
        alert: false, // spotted player
        deathTimer: 0
    };

    if (type === 'soldier') {
        return { ...base, w: 20, h: 36, hp: 3, maxHp: 3, speed: 1.5, score: 100, patrolStart: x - 80, patrolEnd: x + 80 };
    } else if (type === 'heavy') {
        return { ...base, w: 24, h: 40, hp: 8, maxHp: 8, speed: 0.5, score: 200, range: 300 };
    } else if (type === 'tank') {
        return { ...base, w: 50, h: 30, hp: 20, maxHp: 20, speed: 0.8, score: 500, patrolStart: x - 100, patrolEnd: x + 100 };
    }
}

function damageEnemy(e, dmg) {
    e.hp -= dmg;
    spawnParticles(e.x + e.w / 2, e.y + e.h / 2, 5, '#ff0', 2);
    playSound('hit');
    if (e.hp <= 0) {
        e.dead = true;
        e.deathTimer = 30;
        score += e.score;
        spawnParticles(e.x + e.w / 2, e.y + e.h / 2, 15, '#f80', 4);
        playSound('explode');
        screenShake(5);

        // Chance to drop pickup
        if (Math.random() < 0.2) {
            spawnPickup(e.x, e.y, weaponTypes[Math.floor(Math.random() * weaponTypes.length)]);
        }
    }
}

function updateEnemies() {
    for (let i = enemies.length - 1; i >= 0; i--) {
        const e = enemies[i];

        if (e.dead) {
            e.deathTimer--;
            if (e.deathTimer <= 0) enemies.splice(i, 1);
            continue;
        }

        e.animTimer++;
        if (e.animTimer > 10) { e.animTimer = 0; e.animFrame = (e.animFrame + 1) % 2; }

        const distToPlayer = e.x - player.x;
        const absDist = Math.abs(distToPlayer);

        // Alert when player is nearby
        if (absDist < 400 && !player.dead) e.alert = true;

        e.shootTimer--;

        if (e.type === 'soldier') {
            if (e.alert) {
                e.dir = distToPlayer > 0 ? -1 : 1;
                if (absDist > 100) {
                    e.vx = e.dir * e.speed;
                } else {
                    e.vx = 0;
                }
                if (e.shootTimer <= 0 && absDist < 350) {
                    createBullet(e.x + e.w / 2 + e.dir * 10, e.y + e.h / 2,
                        e.dir * 6, (Math.random() - 0.5) * 1, 'enemy');
                    e.shootTimer = 60 + Math.random() * 40;
                }
            } else {
                // Patrol
                e.vx = e.dir * e.speed;
                if (e.x < e.patrolStart) e.dir = 1;
                if (e.x > e.patrolEnd) e.dir = -1;
            }
        } else if (e.type === 'heavy') {
            if (e.alert && absDist < e.range) {
                e.dir = distToPlayer > 0 ? -1 : 1;
                if (e.shootTimer <= 0) {
                    // Burst fire
                    for (let b = 0; b < 3; b++) {
                        setTimeout(() => {
                            if (e.dead) return;
                            createBullet(e.x + e.w / 2 + e.dir * 12, e.y + e.h / 2,
                                e.dir * 8, (Math.random() - 0.5) * 2, 'enemy');
                        }, b * 80);
                    }
                    e.shootTimer = 90 + Math.random() * 60;
                }
                e.vx = 0;
            } else {
                e.vx = 0;
            }
        } else if (e.type === 'tank') {
            e.vx = e.dir * e.speed;
            if (e.x < e.patrolStart) e.dir = 1;
            if (e.x > e.patrolEnd) e.dir = -1;

            if (e.alert && e.shootTimer <= 0) {
                const angle = Math.atan2(player.y - e.y, player.x - e.x);
                createBullet(e.x + e.w / 2, e.y,
                    Math.cos(angle) * 4, Math.sin(angle) * 4, 'enemy', 'cannon', 3);
                e.shootTimer = 120;
                screenShake(3);
            }
        }

        e.x += e.vx;

        // Gravity for enemies
        e.vy += GRAVITY;
        e.y += e.vy;

        // Platform collision
        for (const p of platforms) {
            if (e.x + e.w > p.x && e.x < p.x + p.w) {
                if (e.y + e.h > p.y && e.y + e.h < p.y + 20 && e.vy >= 0) {
                    e.y = p.y - e.h;
                    e.vy = 0;
                }
            }
        }

        // Check bullet hits on enemy
        for (let j = bullets.length - 1; j >= 0; j--) {
            const b = bullets[j];
            if (b.owner !== 'player') continue;
            if (b.x > e.x && b.x < e.x + e.w && b.y > e.y && b.y < e.y + e.h) {
                damageEnemy(e, b.damage);
                bullets.splice(j, 1);
            }
        }

        // Check bullet hits on player
        for (let j = bullets.length - 1; j >= 0; j--) {
            const b = bullets[j];
            if (b.owner !== 'enemy') continue;
            const ph = player.crouching ? player.h - 12 : player.h;
            const py = player.crouching ? player.y + 12 : player.y;
            if (b.x > player.x && b.x < player.x + player.w && b.y > py && b.y < py + ph) {
                damagePlayer(b.damage);
                bullets.splice(j, 1);
            }
        }

        // Body collision with player
        if (!player.dead && player.invincible <= 0) {
            const ph = player.crouching ? player.h - 12 : player.h;
            const py = player.crouching ? player.y + 12 : player.y;
            if (player.x < e.x + e.w && player.x + player.w > e.x && py < e.y + e.h && py + ph > e.y) {
                damagePlayer(2);
            }
        }
    }
}

function drawEnemies() {
    for (const e of enemies) {
        if (e.dead) {
            // Death animation
            ctx.globalAlpha = e.deathTimer / 30;
            const sx = e.x - cameraX + shakeX;
            const sy = e.y + shakeY;
            ctx.fillStyle = '#f80';
            ctx.fillRect(sx, sy, e.w, e.h);
            ctx.globalAlpha = 1;
            continue;
        }

        // Only draw if on screen
        const sx = e.x - cameraX + shakeX;
        if (sx < -100 || sx > W + 100) continue;
        const sy = e.y + shakeY;

        ctx.save();
        ctx.translate(sx + e.w / 2, sy);

        if (e.type === 'soldier') {
            // Body
            ctx.fillStyle = '#a55';
            ctx.fillRect(-e.w / 2, 0, e.w, e.h);
            // Head
            ctx.fillStyle = '#d9a';
            ctx.fillRect(-5, -10, 10, 10);
            // Helmet
            ctx.fillStyle = '#844';
            ctx.fillRect(-7, -14, 14, 6);
            // Gun
            ctx.fillStyle = '#555';
            ctx.fillRect(e.dir > 0 ? e.w / 2 : -e.w / 2 - 10, e.h / 2 - 3, 12, 3);
            // Legs
            ctx.fillStyle = '#744';
            const legOff = e.animFrame * 3;
            ctx.fillRect(-5 + legOff, e.h, 5, 6);
            ctx.fillRect(0 - legOff, e.h, 5, 6);
        } else if (e.type === 'heavy') {
            // Big body
            ctx.fillStyle = '#666';
            ctx.fillRect(-e.w / 2, 0, e.w, e.h);
            // Head
            ctx.fillStyle = '#d9a';
            ctx.fillRect(-6, -12, 12, 12);
            // Heavy helmet
            ctx.fillStyle = '#444';
            ctx.fillRect(-8, -18, 16, 8);
            // Heavy gun
            ctx.fillStyle = '#333';
            ctx.fillRect(e.dir > 0 ? e.w / 2 : -e.w / 2 - 16, e.h / 2 - 5, 18, 6);
            // Legs
            ctx.fillStyle = '#555';
            ctx.fillRect(-8, e.h, 6, 8);
            ctx.fillRect(2, e.h, 6, 8);
        } else if (e.type === 'tank') {
            // Body
            ctx.fillStyle = '#574';
            ctx.fillRect(-e.w / 2, 0, e.w, e.h);
            // Turret
            ctx.fillStyle = '#463';
            ctx.fillRect(-10, -10, 20, 12);
            // Barrel
            ctx.fillStyle = '#333';
            ctx.fillRect(e.dir > 0 ? 8 : -e.w / 2 - 8, -6, e.dir > 0 ? 16 : 16, 5);
            // Tracks
            ctx.fillStyle = '#333';
            ctx.fillRect(-e.w / 2 - 4, e.h, e.w + 8, 8);
            // Track wheels
            ctx.fillStyle = '#555';
            for (let w = 0; w < 4; w++) {
                ctx.beginPath();
                ctx.arc(-e.w / 2 + 4 + w * 14, e.h + 8, 4, 0, Math.PI * 2);
                ctx.fill();
            }
        }

        // HP bar
        if (e.hp < e.maxHp) {
            ctx.fillStyle = '#300';
            ctx.fillRect(-e.w / 2, -22, e.w, 4);
            ctx.fillStyle = '#f00';
            ctx.fillRect(-e.w / 2, -22, e.w * (e.hp / e.maxHp), 4);
        }

        ctx.restore();
    }
}

// --- Boss ---
let boss = null;

function createBoss(x, y) {
    boss = {
        x, y, w: 80, h: 100,
        hp: 150, maxHp: 150,
        phase: 1,
        dir: -1,
        dead: false,
        attackTimer: 60,
        moveTimer: 0,
        targetX: x,
        shootPattern: 0,
        flashTimer: 0
    };
}

function damageBoss(dmg) {
    if (!boss || boss.dead) return;
    boss.hp -= dmg;
    boss.flashTimer = 5;
    spawnParticles(boss.x + boss.w / 2, boss.y + boss.h / 2, 8, '#ff0', 3);
    playSound('hit');

    if (boss.hp <= boss.maxHp * 0.5 && boss.phase === 1) {
        boss.phase = 2;
        screenShake(15);
        playSound('explode');
        spawnParticles(boss.x + boss.w / 2, boss.y + boss.h / 2, 30, '#f80', 6);
    }

    if (boss.hp <= 0) {
        boss.dead = true;
        score += 5000;
        screenShake(30);
        playSound('explode');
        spawnParticles(boss.x + boss.w / 2, boss.y + boss.h / 2, 50, '#ff4400', 8);
        setTimeout(() => { state = 'victory'; }, 2000);
    }
}

function updateBoss() {
    if (!boss || boss.dead) return;

    if (boss.flashTimer > 0) boss.flashTimer--;

    boss.attackTimer--;
    boss.moveTimer++;

    // Move toward player position
    if (boss.moveTimer > 120) {
        boss.targetX = player.x + 200 + Math.random() * 200;
        boss.moveTimer = 0;
        boss.dir = boss.targetX > boss.x ? 1 : -1;
    }

    const moveSpeed = boss.phase === 1 ? 0.5 : 1;
    if (Math.abs(boss.x - boss.targetX) > 5) {
        boss.x += (boss.targetX > boss.x ? moveSpeed : -moveSpeed);
    }

    // Attack patterns
    if (boss.attackTimer <= 0) {
        if (boss.phase === 1) {
            // Single shot
            const angle = Math.atan2(player.y + player.h / 2 - boss.y - boss.h / 2,
                player.x + player.w / 2 - boss.x - boss.w / 2);
            createBullet(boss.x + boss.w / 2, boss.y + boss.h / 2,
                Math.cos(angle) * 5, Math.sin(angle) * 5, 'enemy');
            boss.attackTimer = 40;
        } else {
            // Phase 2: more aggressive
            boss.shootPattern = (boss.shootPattern + 1) % 3;
            if (boss.shootPattern === 0) {
                // Spread shot
                for (let a = -3; a <= 3; a++) {
                    const angle = Math.atan2(player.y - boss.y, player.x - boss.x) + a * 0.2;
                    createBullet(boss.x + boss.w / 2, boss.y + boss.h / 2,
                        Math.cos(angle) * 4, Math.sin(angle) * 4, 'enemy');
                }
                boss.attackTimer = 60;
            } else {
                // Rapid fire
                createBullet(boss.x + boss.w / 2, boss.y + boss.h / 3,
                    boss.dir * 7, (Math.random() - 0.5) * 2, 'enemy');
                boss.attackTimer = 10;
            }
        }
    }

    // Check bullet hits on boss
    for (let j = bullets.length - 1; j >= 0; j--) {
        const b = bullets[j];
        if (b.owner !== 'player') continue;
        if (b.x > boss.x && b.x < boss.x + boss.w && b.y > boss.y && b.y < boss.y + boss.h) {
            damageBoss(b.damage);
            bullets.splice(j, 1);
        }
    }

    // Collision with player
    if (!player.dead && player.invincible <= 0) {
        const ph = player.crouching ? player.h - 12 : player.h;
        const py = player.crouching ? player.y + 12 : player.y;
        if (player.x < boss.x + boss.w && player.x + player.w > boss.x && py < boss.y + boss.h && py + ph > boss.y) {
            damagePlayer(3);
        }
    }
}

function drawBoss() {
    if (!boss) return;
    const sx = boss.x - cameraX + shakeX;
    const sy = boss.y + shakeY;

    if (sx < -200 || sx > W + 200) return;

    ctx.save();
    ctx.translate(sx + boss.w / 2, sy);

    // Main body
    const bodyColor = boss.flashTimer > 0 ? '#fff' : (boss.phase === 1 ? '#888' : '#a44');
    ctx.fillStyle = bodyColor;
    ctx.fillRect(-boss.w / 2, 0, boss.w, boss.h);

    // Armor plates
    ctx.fillStyle = boss.phase === 1 ? '#666' : '#833';
    ctx.fillRect(-boss.w / 2 + 5, 10, boss.w - 10, 30);
    ctx.fillRect(-boss.w / 2 + 5, 50, boss.w - 10, 20);

    // Head / cockpit
    ctx.fillStyle = '#444';
    ctx.fillRect(-20, -20, 40, 24);
    ctx.fillStyle = boss.phase === 2 ? '#f44' : '#4af';
    ctx.fillRect(-12, -15, 24, 12);

    // Arms with weapons
    ctx.fillStyle = '#555';
    ctx.fillRect(-boss.w / 2 - 15, 20, 18, 10);
    ctx.fillRect(boss.w / 2 - 3, 20, 18, 10);
    // Gun barrels
    ctx.fillStyle = '#333';
    ctx.fillRect(boss.w / 2 + 3, 22, 16, 5);

    // Legs
    ctx.fillStyle = '#444';
    ctx.fillRect(-30, boss.h, 20, 16);
    ctx.fillRect(10, boss.h, 20, 16);

    // Phase 2 glow
    if (boss.phase === 2) {
        ctx.globalAlpha = 0.3 + Math.sin(gameTime * 0.1) * 0.2;
        ctx.fillStyle = '#f00';
        ctx.fillRect(-boss.w / 2, 0, boss.w, boss.h);
        ctx.globalAlpha = 1;
    }

    ctx.restore();

    // Boss HP bar (always on screen)
    const barW = 300, barH = 16;
    const barX = W / 2 - barW / 2, barY = 15;
    ctx.fillStyle = '#300';
    ctx.fillRect(barX, barY, barW, barH);
    ctx.fillStyle = boss.phase === 2 ? '#f44' : '#f80';
    ctx.fillRect(barX, barY, barW * (boss.hp / boss.maxHp), barH);
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.strokeRect(barX, barY, barW, barH);

    ctx.fillStyle = '#fff';
    ctx.font = 'bold 12px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('BOSS', W / 2, barY + 12);
}

// --- Level spawning ---
let enemiesSpawned = false;

function spawnLevelEnemies() {
    if (enemiesSpawned) return;
    enemiesSpawned = true;

    // Zone 1: soldiers (x: 400-700)
    enemies.push(createEnemy('soldier', 400, GROUND_Y - 36));
    enemies.push(createEnemy('soldier', 550, GROUND_Y - 36));
    enemies.push(createEnemy('soldier', 700, GROUND_Y - 36));

    // Zone 2: mixed (x: 1000-1600)
    enemies.push(createEnemy('soldier', 1000, GROUND_Y - 36));
    enemies.push(createEnemy('heavy', 1100, GROUND_Y - 40));
    enemies.push(createEnemy('soldier', 1300, GROUND_Y - 36));
    enemies.push(createEnemy('soldier', 1450, GROUND_Y - 36));
    enemies.push(createEnemy('tank', 1600, GROUND_Y - 30));

    // Zone 3: harder (x: 2000-3000)
    enemies.push(createEnemy('soldier', 2000, GROUND_Y - 36));
    enemies.push(createEnemy('soldier', 2150, GROUND_Y - 36));
    enemies.push(createEnemy('heavy', 2300, GROUND_Y - 40));
    enemies.push(createEnemy('tank', 2500, GROUND_Y - 30));
    enemies.push(createEnemy('soldier', 2700, GROUND_Y - 36));
    enemies.push(createEnemy('soldier', 2850, GROUND_Y - 36));
    enemies.push(createEnemy('heavy', 2950, GROUND_Y - 40));

    // Zone 4: pre-boss (x: 3300-4000)
    enemies.push(createEnemy('tank', 3300, GROUND_Y - 30));
    enemies.push(createEnemy('soldier', 3500, GROUND_Y - 36));
    enemies.push(createEnemy('soldier', 3650, GROUND_Y - 36));
    enemies.push(createEnemy('heavy', 3800, GROUND_Y - 40));
    enemies.push(createEnemy('tank', 4000, GROUND_Y - 30));

    // Boss at x: 4600
    createBoss(4600, GROUND_Y - 100);

    // Scattered pickups
    spawnPickup(300, GROUND_Y, 'S');
    spawnPickup(1500, GROUND_Y, 'F');
    spawnPickup(2400, GROUND_Y, 'S');
    spawnPickup(3400, GROUND_Y, 'F');
}

// --- Background ---
function drawBackground() {
    // Sky gradient
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, '#1a1a3a');
    grad.addColorStop(0.6, '#2a3a5a');
    grad.addColorStop(1, '#4a6a4a');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Distant mountains (parallax)
    ctx.fillStyle = '#2a3a2a';
    for (let i = 0; i < 8; i++) {
        const mx = i * 200 - (cameraX * 0.1) % 200;
        ctx.beginPath();
        ctx.moveTo(mx, GROUND_Y);
        ctx.lineTo(mx + 80, GROUND_Y - 120);
        ctx.lineTo(mx + 160, GROUND_Y);
        ctx.fill();
    }

    // Mid-ground buildings (parallax)
    ctx.fillStyle = '#3a4a3a';
    for (let i = 0; i < 12; i++) {
        const bx = i * 150 - (cameraX * 0.3) % 150;
        const bh = 40 + Math.sin(i * 2.5) * 30;
        ctx.fillRect(bx, GROUND_Y - bh, 60, bh);
        // Windows
        ctx.fillStyle = '#5a6a5a';
        for (let wy = 0; wy < bh - 10; wy += 12) {
            for (let wx = 8; wx < 52; wx += 14) {
                ctx.fillRect(bx + wx, GROUND_Y - bh + wy + 4, 6, 6);
            }
        }
        ctx.fillStyle = '#3a4a3a';
    }

    // Ground
    ctx.fillStyle = '#5a6a3a';
    ctx.fillRect(0, GROUND_Y, W, H - GROUND_Y);

    // Ground texture
    ctx.fillStyle = '#4a5a2a';
    for (let i = 0; i < 30; i++) {
        const gx = (i * 40 - cameraX) % (W + 40);
        ctx.fillRect(gx, GROUND_Y + 2, 20, 3);
    }
}

function drawPlatforms() {
    for (const p of platforms) {
        const sx = p.x - cameraX + shakeX;
        if (sx > W + 10 || sx + p.w < -10) continue;
        const sy = p.y + shakeY;

        if (p.h > 30) {
            // Ground
            ctx.fillStyle = '#5a6a3a';
            ctx.fillRect(sx, sy, p.w, p.h);
            ctx.fillStyle = '#6a7a4a';
            ctx.fillRect(sx, sy, p.w, 6);
        } else {
            // Platform
            ctx.fillStyle = '#6a6a6a';
            ctx.fillRect(sx, sy, p.w, p.h);
            ctx.fillStyle = '#8a8a8a';
            ctx.fillRect(sx, sy, p.w, 4);
            ctx.fillStyle = '#555';
            ctx.fillRect(sx + 4, sy + p.h - 2, p.w - 8, 2);
        }
    }

    // Obstacles
    for (const o of obstacles) {
        const sx = o.x - cameraX + shakeX;
        if (sx > W + 10 || sx + o.w < -10) continue;
        const sy = o.y + shakeY;
        ctx.fillStyle = '#555';
        ctx.fillRect(sx, sy, o.w, o.h);
        ctx.fillStyle = '#666';
        ctx.fillRect(sx + 2, sy + 2, o.w - 4, o.h - 4);
    }
}

// --- HUD ---
function drawHUD() {
    // Weapon info
    ctx.fillStyle = '#000';
    ctx.fillRect(10, 10, 180, 50);
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 1;
    ctx.strokeRect(10, 10, 180, 50);

    ctx.fillStyle = '#fff';
    ctx.font = 'bold 14px monospace';
    ctx.textAlign = 'left';

    // Weapon letter
    ctx.fillStyle = player.weapon === 'S' ? '#f80' : (player.weapon === 'F' ? '#f00' : '#ff0');
    ctx.fillText(`W:${player.weapon}`, 18, 28);

    // Ammo
    ctx.fillStyle = '#fff';
    if (player.weapon === 'H') {
        ctx.fillText('A:∞', 70, 28);
    } else {
        ctx.fillText(`A:${player.ammo}`, 70, 28);
    }

    // Grenades
    ctx.fillStyle = '#4a4';
    ctx.fillText(`G:${player.grenades}`, 140, 28);

    // HP bar
    ctx.fillStyle = '#300';
    ctx.fillRect(18, 36, 100, 14);
    ctx.fillStyle = player.hp > 30 ? '#0f0' : '#f00';
    ctx.fillRect(18, 36, 100 * (player.hp / player.maxHp), 14);
    ctx.strokeStyle = '#fff';
    ctx.strokeRect(18, 36, 100, 14);
    ctx.fillStyle = '#fff';
    ctx.font = '10px monospace';
    ctx.fillText('HP', 45, 47);

    // Lives
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 14px monospace';
    ctx.fillText(`x${player.lives}`, 130, 48);
    ctx.fillStyle = '#4a7';
    ctx.fillRect(120, 38, 8, 12);

    // Score
    ctx.fillStyle = '#000';
    ctx.fillRect(W - 160, 10, 150, 30);
    ctx.strokeStyle = '#fff';
    ctx.strokeRect(W - 160, 10, 150, 30);
    ctx.fillStyle = '#ff0';
    ctx.font = 'bold 16px monospace';
    ctx.textAlign = 'right';
    ctx.fillText(`SCORE: ${score}`, W - 18, 30);
    ctx.textAlign = 'left';
}

// --- Menu / Game Over / Victory screens ---
function drawMenu() {
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, W, H);

    // Title
    ctx.fillStyle = '#f80';
    ctx.font = 'bold 60px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('METAL SLUG', W / 2, 150);

    ctx.fillStyle = '#ff0';
    ctx.font = 'bold 24px monospace';
    ctx.fillText('合 金 弹 头', W / 2, 200);

    // Pixel soldier
    ctx.fillStyle = '#4a7';
    ctx.fillRect(W / 2 - 12, 250, 24, 40);
    ctx.fillStyle = '#d9a';
    ctx.fillRect(W / 2 - 6, 238, 12, 12);
    ctx.fillStyle = '#365';
    ctx.fillRect(W / 2 - 8, 234, 16, 6);
    ctx.fillStyle = '#666';
    ctx.fillRect(W / 2 + 12, 265, 14, 4);

    // Blinking text
    if (Math.floor(gameTime / 30) % 2 === 0) {
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 20px monospace';
        ctx.fillText('按 J 或 空格键 开始游戏', W / 2, 360);
    }

    ctx.fillStyle = '#aaa';
    ctx.font = '14px monospace';
    ctx.fillText('AD/方向键: 移动  W/上: 跳跃  S/下: 蹲下', W / 2, 420);
    ctx.fillText('J/空格: 射击  K: 手雷', W / 2, 445);

    ctx.textAlign = 'left';
}

function drawGameOver() {
    ctx.fillStyle = 'rgba(0,0,0,0.8)';
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = '#f00';
    ctx.font = 'bold 60px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('GAME OVER', W / 2, H / 2 - 30);

    ctx.fillStyle = '#fff';
    ctx.font = '20px monospace';
    ctx.fillText(`最终分数: ${score}`, W / 2, H / 2 + 20);

    if (Math.floor(gameTime / 30) % 2 === 0) {
        ctx.fillStyle = '#ff0';
        ctx.font = '16px monospace';
        ctx.fillText('按 J 重新开始', W / 2, H / 2 + 70);
    }

    ctx.textAlign = 'left';
}

function drawVictory() {
    ctx.fillStyle = 'rgba(0,0,0,0.7)';
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = '#ff0';
    ctx.font = 'bold 50px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('任 务 完 成 !', W / 2, H / 2 - 50);

    ctx.fillStyle = '#0f0';
    ctx.font = 'bold 30px monospace';
    ctx.fillText('MISSION COMPLETE', W / 2, H / 2);

    ctx.fillStyle = '#fff';
    ctx.font = '20px monospace';
    ctx.fillText(`最终分数: ${score}`, W / 2, H / 2 + 50);

    if (Math.floor(gameTime / 30) % 2 === 0) {
        ctx.fillStyle = '#ff0';
        ctx.font = '16px monospace';
        ctx.fillText('按 J 重新开始', W / 2, H / 2 + 100);
    }

    ctx.textAlign = 'left';
}

// --- Camera ---
function updateCamera() {
    const targetX = player.x - W / 3;
    cameraX += (targetX - cameraX) * 0.1;
    if (cameraX < 0) cameraX = 0;
    if (cameraX > LEVEL_W - W) cameraX = LEVEL_W - W;
}

// --- Game Reset ---
function resetGame() {
    state = 'playing';
    score = 0;
    cameraX = 0;
    gameTime = 0;
    bullets.length = 0;
    grenades.length = 0;
    enemies.length = 0;
    particles.length = 0;
    pickups.length = 0;
    boss = null;
    enemiesSpawned = false;
    resetPlayer();
    player.lives = 3;
    player.x = 100;
    player.grenades = 10;
}

// --- Main Game Loop ---
function update() {
    gameTime++;

    if (state === 'menu') {
        if (keys['j'] || keys[' ']) {
            resumeAudio();
            resetGame();
        }
    } else if (state === 'playing') {
        updatePlayer();
        updateCamera();
        updateBullets();
        updateGrenades();
        updateEnemies();
        updateBoss();
        updatePickups();
        updateParticles();
        updateShake();
        spawnLevelEnemies();
    } else if (state === 'gameover' || state === 'victory') {
        updateParticles();
        if (keys['j'] || keys[' ']) {
            state = 'menu';
        }
    }
}

function draw() {
    ctx.clearRect(0, 0, W, H);

    if (state === 'menu') {
        drawMenu();
    } else {
        drawBackground();
        drawPlatforms();
        drawPickups();
        drawEnemies();
        drawBoss();
        drawPlayer();
        drawBullets();
        drawGrenades();
        drawParticles();
        drawHUD();

        if (state === 'gameover') drawGameOver();
        if (state === 'victory') drawVictory();
    }
}

function gameLoop() {
    update();
    draw();
    requestAnimationFrame(gameLoop);
}

// Start
gameLoop();
