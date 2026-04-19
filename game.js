// ============================================================
// 合金弹头 - Metal Slug Mini Game (Enhanced)
// ============================================================

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// --- Constants ---
const W = 960, H = 540;
canvas.width = W; canvas.height = H;

const GROUND_Y = H - 60;
const GRAVITY = 0.6;
const LEVEL_W = 6000;

// --- Game State ---
let state = 'menu';
let score = 0, gameTime = 0;
let cameraX = 0;
let shakeX = 0, shakeY = 0, shakeTime = 0, shakeIntensity = 6;
let bgFlash = 0;

// --- Input ---
const keys = {};
window.addEventListener('keydown', e => { keys[e.key.toLowerCase()] = true; e.preventDefault(); });
window.addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false; });

// Touch controls
document.querySelectorAll('[data-key]').forEach(btn => {
    const k = btn.dataset.key;
    const activate = e => { e.preventDefault(); resumeAudio(); keys[k] = true; btn.classList.add('active'); };
    const deactivate = e => { e.preventDefault(); keys[k] = false; btn.classList.remove('active'); };
    btn.addEventListener('touchstart', activate, { passive: false });
    btn.addEventListener('touchend', deactivate, { passive: false });
    btn.addEventListener('touchcancel', deactivate, { passive: false });
    btn.addEventListener('mousedown', activate);
    btn.addEventListener('mouseup', deactivate);
    btn.addEventListener('mouseleave', deactivate);
});

window.addEventListener('touchstart', resumeAudio, { passive: true });
window.addEventListener('mousedown', resumeAudio, { passive: true });
document.addEventListener('touchmove', e => e.preventDefault(), { passive: false });

// --- Sound System ---
let audioReady = false;
const audioCtx = new (window.AudioContext || window.webkitAudioContext)();

function resumeAudio() {
    if (!audioReady && audioCtx.state === 'suspended') audioCtx.resume().then(() => { audioReady = true; });
    audioReady = true;
}

function playSound(type) {
    if (!audioReady) return;
    try {
        const g = audioCtx.createGain();
        g.connect(audioCtx.destination);
        const o = audioCtx.createOscillator();
        const o2 = audioCtx.createOscillator();
        o.connect(g); o2.connect(g);
        const t = audioCtx.currentTime;

        switch (type) {
            case 'shoot':
                o.type = 'square'; o.frequency.value = 600;
                o2.type = 'sawtooth'; o2.frequency.value = 200;
                g.gain.setValueAtTime(0.08, t);
                g.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
                o.start(t); o.stop(t + 0.06); o2.start(t); o2.stop(t + 0.04);
                break;
            case 'shotgun':
                o.type = 'sawtooth'; o.frequency.value = 150;
                g.gain.setValueAtTime(0.12, t);
                g.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
                o.start(t); o.stop(t + 0.12);
                break;
            case 'heavygun':
                o.type = 'square'; o.frequency.value = 180;
                o.frequency.exponentialRampToValueAtTime(60, t + 0.2);
                g.gain.setValueAtTime(0.1, t);
                g.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
                o.start(t); o.stop(t + 0.2);
                break;
            case 'flame':
                o.type = 'sawtooth'; o.frequency.value = 80;
                g.gain.setValueAtTime(0.05, t);
                g.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
                o.start(t); o.stop(t + 0.08);
                break;
            case 'hit':
                o.type = 'triangle'; o.frequency.value = 400;
                o.frequency.exponentialRampToValueAtTime(100, t + 0.08);
                g.gain.setValueAtTime(0.1, t);
                g.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
                o.start(t); o.stop(t + 0.08);
                break;
            case 'explode':
                o.type = 'sawtooth'; o.frequency.value = 60;
                o.frequency.exponentialRampToValueAtTime(15, t + 0.5);
                g.gain.setValueAtTime(0.15, t);
                g.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
                o.start(t); o.stop(t + 0.5);
                break;
            case 'pickup':
                o.type = 'sine';
                o.frequency.setValueAtTime(523, t);
                o.frequency.setValueAtTime(659, t + 0.08);
                o.frequency.setValueAtTime(784, t + 0.16);
                o.frequency.setValueAtTime(1047, t + 0.24);
                g.gain.setValueAtTime(0.1, t);
                g.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
                o.start(t); o.stop(t + 0.35);
                break;
            case 'jump':
                o.type = 'sine';
                o.frequency.setValueAtTime(200, t);
                o.frequency.exponentialRampToValueAtTime(450, t + 0.12);
                g.gain.setValueAtTime(0.06, t);
                g.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
                o.start(t); o.stop(t + 0.12);
                break;
            case 'death':
                o.type = 'sawtooth';
                o.frequency.setValueAtTime(500, t);
                o.frequency.exponentialRampToValueAtTime(30, t + 0.8);
                g.gain.setValueAtTime(0.15, t);
                g.gain.exponentialRampToValueAtTime(0.001, t + 0.8);
                o.start(t); o.stop(t + 0.8);
                break;
            case 'vehicle_enter':
                o.type = 'sine';
                o.frequency.setValueAtTime(300, t);
                o.frequency.setValueAtTime(500, t + 0.1);
                o.frequency.setValueAtTime(700, t + 0.2);
                g.gain.setValueAtTime(0.08, t);
                g.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
                o.start(t); o.stop(t + 0.3);
                break;
            case 'vehicle_out':
                o.type = 'sine';
                o.frequency.setValueAtTime(600, t);
                o.frequency.setValueAtTime(400, t + 0.15);
                g.gain.setValueAtTime(0.08, t);
                g.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
                o.start(t); o.stop(t + 0.25);
                break;
            case 'zombie':
                o.type = 'sawtooth'; o.frequency.value = 60;
                o.frequency.exponentialRampToValueAtTime(40, t + 0.3);
                g.gain.setValueAtTime(0.06, t);
                g.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
                o.start(t); o.stop(t + 0.3);
                break;
        }
    } catch (e) {}
}

// --- Particles ---
const particles = [];

function spawnParticles(x, y, count, color, speed = 3) {
    for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const spd = Math.random() * speed;
        particles.push({
            x, y,
            vx: Math.cos(angle) * spd,
            vy: Math.sin(angle) * spd - speed * 0.5,
            life: 15 + Math.random() * 25,
            maxLife: 40,
            color,
            size: 2 + Math.random() * 4,
            type: color === 'smoke' ? 'smoke' : 'spark'
        });
    }
}

function updateParticles() {
    for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx; p.y += p.vy;
        if (p.type === 'smoke') { p.vy -= 0.05; p.size += 0.1; }
        else { p.vy += 0.15; }
        p.life--;
        if (p.life <= 0) particles.splice(i, 1);
    }
}

function drawParticles() {
    for (const p of particles) {
        const sx = p.x - cameraX + shakeX;
        const sy = p.y + shakeY;
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        if (p.type === 'smoke') {
            ctx.fillStyle = `rgba(100,100,100,${p.life / p.maxLife * 0.5})`;
            ctx.beginPath();
            ctx.arc(sx, sy, p.size, 0, Math.PI * 2);
            ctx.fill();
        } else {
            ctx.fillStyle = p.color;
            ctx.fillRect(sx - p.size / 2, sy - p.size / 2, p.size, p.size);
        }
    }
    ctx.globalAlpha = 1;
}

// --- Screen shake ---
function screenShake(duration, intensity = 6) { shakeTime = duration; shakeIntensity = intensity; }
function updateShake() {
    if (shakeTime > 0) {
        shakeX = (Math.random() - 0.5) * shakeIntensity * (shakeTime / 20);
        shakeY = (Math.random() - 0.5) * shakeIntensity * (shakeTime / 20);
        shakeTime--;
    } else { shakeX = 0; shakeY = 0; }
}

// --- Pixel Art Drawing Helpers ---
function drawPixelSprite(sprite, x, y, scale = 1, flip = false) {
    for (let row = 0; row < sprite.length; row++) {
        for (let col = 0; col < sprite[row].length; col++) {
            const c = sprite[row][flip ? sprite[row].length - 1 - col : col];
            if (c && c !== '.') {
                ctx.fillStyle = PALETTE[c] || c;
                ctx.fillRect(x + col * scale, y + row * scale, scale, scale);
            }
        }
    }
}

// Color palette
const PALETTE = {
    R: '#cc3333', r: '#ee5555', G: '#33aa33', g: '#55cc55',
    B: '#3355cc', b: '#5577ee', Y: '#ddaa00', y: '#ffcc33',
    W: '#ffffff', K: '#000000', S: '#888888', s: '#aaaaaa',
    O: '#dd6600', o: '#ff8833', P: '#cc33aa', T: '#336666',
    D: '#553311', d: '#886644', L: '#4488aa', l: '#66aacc',
    N: '#cc8866', n: '#eebb99', F: '#666666', f: '#999999',
    M: '#aa4444', m: '#dd8888', E: '#228833', e: '#44bb55',
    A: '#886633', a: '#aa8855', I: '#444444', i: '#777777',
    C: '#ccaa77', H: '#334455', h: '#556677', U: '#884422',
    Q: '#555588', q: '#8888bb', V: '#226688', v: '#4499bb',
};

// --- Player Sprite Frames (pixel art) ---
// Frame: [body, head, gun, legs] - drawn as separate rectangles for flexibility
const PLAYER_COLORS = {
    body: '#4a7a4a', vest: '#3a6a3a', skin: '#ddbb88',
    helmet: '#3a5a3a', boots: '#333344', gun: '#555555',
    pants: '#3a5a6a', belt: '#886633', eye: '#222222'
};

function drawPlayerSprite(sx, sy, dir, crouching, animFrame, onGround, weapon, inVehicle) {
    if (inVehicle) return; // Vehicle draws separately

    const pc = PLAYER_COLORS;
    ctx.save();
    if (dir < 0) { ctx.translate(sx + 24, 0); ctx.scale(-1, 1); sx = 0; }

    const h = crouching ? 28 : 40;
    const bodyY = crouching ? sy + 12 : sy;

    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.2)';
    ctx.fillRect(sx - 2, sy + h + 2, 28, 4);

    // Boots
    ctx.fillStyle = pc.boots;
    if (!onGround) {
        ctx.fillRect(sx + 2, bodyY + h, 8, 6);
        ctx.fillRect(sx + 14, bodyY + h, 8, 6);
    } else if (!crouching && Math.abs(player.vx) > 0) {
        const legOff = animFrame % 2 === 0 ? 3 : -3;
        ctx.fillRect(sx + 2 + legOff, bodyY + h, 8, 6);
        ctx.fillRect(sx + 14 - legOff, bodyY + h, 8, 6);
    } else if (crouching) {
        ctx.fillRect(sx, bodyY + h, 10, 6);
        ctx.fillRect(sx + 14, bodyY + h, 10, 6);
    } else {
        ctx.fillRect(sx + 2, bodyY + h, 8, 6);
        ctx.fillRect(sx + 14, bodyY + h, 8, 6);
    }

    // Pants
    ctx.fillStyle = pc.pants;
    if (crouching) {
        ctx.fillRect(sx + 2, bodyY + 16, 20, 12);
    } else {
        ctx.fillRect(sx + 3, bodyY + 20, 8, h - 20);
        ctx.fillRect(sx + 13, bodyY + 20, 8, h - 20);
    }

    // Body / Vest
    ctx.fillStyle = pc.body;
    ctx.fillRect(sx + 2, bodyY + 4, 20, crouching ? 14 : 18);
    ctx.fillStyle = pc.vest;
    ctx.fillRect(sx + 4, bodyY + 4, 16, crouching ? 8 : 10);

    // Belt
    ctx.fillStyle = pc.belt;
    ctx.fillRect(sx + 2, bodyY + (crouching ? 12 : 20), 20, 3);

    // Head
    ctx.fillStyle = pc.skin;
    ctx.fillRect(sx + 6, bodyY - 10, 12, 14);

    // Helmet
    ctx.fillStyle = pc.helmet;
    ctx.fillRect(sx + 4, bodyY - 14, 16, 6);
    ctx.fillRect(sx + 2, bodyY - 12, 4, 4);

    // Eye
    ctx.fillStyle = pc.eye;
    ctx.fillRect(sx + 14, bodyY - 6, 3, 3);

    // Mouth
    ctx.fillStyle = '#aa7755';
    ctx.fillRect(sx + 14, bodyY - 1, 2, 1);

    // Gun arm
    ctx.fillStyle = pc.skin;
    const gunArmY = crouching ? bodyY + 8 : bodyY + 10;
    ctx.fillRect(sx + 18, gunArmY, 4, 6);

    // Gun
    ctx.fillStyle = pc.gun;
    const gunLen = weapon === 'H' ? 14 : (weapon === 'S' ? 18 : 20);
    ctx.fillRect(sx + 22, gunArmY + 1, gunLen, 4);
    ctx.fillRect(sx + 20, gunArmY, 4, 6);

    // Weapon-specific details
    if (weapon === 'S') {
        ctx.fillStyle = '#444';
        ctx.fillRect(sx + 36, gunArmY - 1, 6, 8);
    } else if (weapon === 'F') {
        ctx.fillStyle = '#666';
        ctx.fillRect(sx + 38, gunArmY, 6, 6);
        ctx.fillStyle = '#333';
        ctx.fillRect(sx + 42, gunArmY + 1, 4, 4);
    }

    ctx.restore();
}

// --- Enemy Sprites ---
function drawSoldierEnemy(sx, sy, dir, animFrame, type) {
    ctx.save();
    if (dir < 0) { ctx.translate(sx + 24, 0); ctx.scale(-1, 1); sx = 0; }

    const colors = {
        soldier: { body: '#aa5544', helmet: '#884433', pants: '#663322', skin: '#ddbb88', gun: '#444' },
        heavy: { body: '#555566', helmet: '#444455', pants: '#333344', skin: '#ddbb88', gun: '#333' },
        zombie: { body: '#556644', helmet: null, pants: '#443322', skin: '#88aa66', gun: null },
        mummy: { body: '#ccbb88', helmet: null, pants: '#bb9966', skin: '#886644', gun: null },
        crab: { body: '#cc3322', helmet: null, pants: '#aa2211', skin: '#dd4433', gun: null },
        fish: { body: '#4466cc', helmet: null, pants: '#3344aa', skin: '#5588ee', gun: null },
        runner: { body: '#aa3333', helmet: '#882222', pants: '#661111', skin: '#ddbb88', gun: '#444' },
    };

    const c = colors[type] || colors.soldier;

    if (type === 'crab') {
        // Crab sprite
        ctx.fillStyle = c.body;
        ctx.fillRect(sx + 2, sy + 8, 36, 20);
        ctx.fillStyle = c.skin;
        ctx.fillRect(sx + 8, sy + 4, 24, 12);
        // Eyes
        ctx.fillStyle = '#fff';
        ctx.fillRect(sx + 10, sy + 6, 6, 6);
        ctx.fillRect(sx + 24, sy + 6, 6, 6);
        ctx.fillStyle = '#000';
        ctx.fillRect(sx + 12, sy + 8, 3, 3);
        ctx.fillRect(sx + 26, sy + 8, 3, 3);
        // Claws
        const clawAnim = Math.sin(animFrame * 1.5) * 3;
        ctx.fillStyle = c.pants;
        ctx.fillRect(sx - 8, sy + 12 + clawAnim, 12, 8);
        ctx.fillRect(sx - 8, sy + 12 - clawAnim, 12, 8);
        ctx.fillRect(sx + 36, sy + 12 - clawAnim, 12, 8);
        ctx.fillRect(sx + 36, sy + 12 + clawAnim, 12, 8);
        // Legs
        ctx.fillStyle = c.pants;
        ctx.fillRect(sx + 4, sy + 28, 6, 8);
        ctx.fillRect(sx + 30, sy + 28, 6, 8);
    } else if (type === 'fish') {
        // Flying fish - drawn floating
        const bobY = sy + Math.sin(gameTime * 0.08) * 8;
        ctx.fillStyle = c.body;
        ctx.fillRect(sx + 2, bobY + 6, 30, 18);
        // Wings
        const wingFlap = Math.sin(gameTime * 0.2) * 8;
        ctx.fillStyle = '#6688dd';
        ctx.fillRect(sx + 4, bobY + 2 + wingFlap, 12, 8);
        ctx.fillRect(sx + 4, bobY + 2 - wingFlap, 12, 8);
        // Eye
        ctx.fillStyle = '#fff';
        ctx.fillRect(sx + 26, bobY + 10, 5, 5);
        ctx.fillStyle = '#000';
        ctx.fillRect(sx + 28, bobY + 11, 3, 3);
        // Tail
        ctx.fillStyle = c.pants;
        ctx.fillRect(sx - 8, bobY + 10, 10, 8);
        ctx.fillRect(sx - 12, bobY + 6, 6, 6);
    } else {
        // Bipedal enemy (soldier, heavy, zombie, mummy, runner)
        const walkOff = type === 'zombie' ? Math.sin(animFrame * 0.8) * 4 :
                         type === 'mummy' ? Math.sin(animFrame) * 3 :
                         animFrame % 2 === 0 ? 3 : -3;

        // Legs
        ctx.fillStyle = c.pants;
        if (type === 'zombie') {
            ctx.fillRect(sx + 4, sy + 34, 6, 10);
            ctx.fillRect(sx + 14, sy + 34, 6, 10);
        } else if (type === 'mummy') {
            ctx.fillRect(sx + 4 + walkOff, sy + 34, 6, 8);
            ctx.fillRect(sx + 14 - walkOff, sy + 34, 6, 8);
            // Bandages
            ctx.fillStyle = '#ddccaa';
            ctx.fillRect(sx + 2, sy + 38, 20, 3);
        } else {
            ctx.fillRect(sx + 3 + walkOff, sy + 34, 7, 8);
            ctx.fillRect(sx + 14 - walkOff, sy + 34, 7, 8);
        }

        // Body
        ctx.fillStyle = c.body;
        if (type === 'heavy') {
            ctx.fillRect(sx + 1, sy + 4, 22, 32);
            ctx.fillStyle = '#444455';
            ctx.fillRect(sx + 3, sy + 6, 18, 14);
        } else if (type === 'zombie') {
            ctx.fillRect(sx + 3, sy + 6, 18, 30);
            ctx.fillStyle = '#445533';
            ctx.fillRect(sx + 5, sy + 8, 14, 12);
        } else if (type === 'mummy') {
            ctx.fillRect(sx + 3, sy + 4, 18, 32);
            ctx.fillStyle = '#ddccaa';
            ctx.fillRect(sx + 3, sy + 8, 18, 4);
            ctx.fillRect(sx + 3, sy + 16, 18, 4);
            ctx.fillRect(sx + 3, sy + 24, 18, 4);
        } else {
            ctx.fillRect(sx + 3, sy + 4, 18, 32);
        }

        // Head
        ctx.fillStyle = c.skin;
        if (type === 'zombie') {
            ctx.fillRect(sx + 5, sy - 8, 14, 14);
            ctx.fillStyle = '#000';
            ctx.fillRect(sx + 14, sy - 4, 4, 4); // hollow eye
            ctx.fillStyle = '#664433';
            ctx.fillRect(sx + 12, sy + 2, 6, 3); // mouth
        } else if (type === 'mummy') {
            ctx.fillRect(sx + 5, sy - 6, 14, 12);
            ctx.fillStyle = '#ddccaa';
            ctx.fillRect(sx + 5, sy - 6, 14, 12);
            ctx.fillStyle = '#000';
            ctx.fillRect(sx + 14, sy - 2, 4, 3);
        } else {
            ctx.fillRect(sx + 5, sy - 8, 14, 12);
            if (c.helmet) {
                ctx.fillStyle = c.helmet;
                ctx.fillRect(sx + 3, sy - 12, 18, 6);
            }
            ctx.fillStyle = '#222';
            ctx.fillRect(sx + 14, sy - 4, 3, 3);
        }

        // Gun (if applicable)
        if (c.gun) {
            ctx.fillStyle = c.gun;
            const gunY = sy + 16;
            ctx.fillRect(sx + 20, gunY, type === 'heavy' ? 18 : 12, 3);
            if (type === 'heavy') {
                ctx.fillRect(sx + 18, gunY - 2, 6, 8);
            }
        }

        // Zombie arms reaching forward
        if (type === 'zombie') {
            ctx.fillStyle = c.skin;
            const armReach = Math.sin(animFrame * 0.8) * 3;
            ctx.fillRect(sx + 18, sy + 8 + armReach, 14, 5);
            ctx.fillRect(sx + 18, sy + 16 - armReach, 14, 5);
        }
    }

    ctx.restore();
}

// --- Enemy Definitions ---
const ENEMY_DEFS = {
    soldier: { w: 24, h: 42, hp: 2, maxHp: 2, speed: 1.2, score: 100, behavior: 'patrol_shoot' },
    heavy: { w: 24, h: 44, hp: 6, maxHp: 6, speed: 0.4, score: 250, behavior: 'stationary_burst' },
    runner: { w: 24, h: 42, hp: 1, maxHp: 1, speed: 3.5, score: 150, behavior: 'rush' },
    zombie: { w: 24, h: 42, hp: 3, maxHp: 3, speed: 0.8, score: 120, behavior: 'zombie_chase' },
    mummy: { w: 24, h: 42, hp: 4, maxHp: 4, speed: 0.6, score: 200, behavior: 'shoot_fireball' },
    crab: { w: 40, h: 36, hp: 2, maxHp: 2, speed: 1.5, score: 80, behavior: 'crab_charge' },
    fish: { w: 34, h: 28, hp: 1, maxHp: 1, speed: 1, score: 60, behavior: 'fly_swoop' },
};

const enemies = [];

function createEnemy(type, x, y) {
    const def = ENEMY_DEFS[type];
    if (!def) return null;
    return {
        type, x, y, vx: 0, vy: 0,
        w: def.w, h: def.h, hp: def.hp, maxHp: def.maxHp,
        speed: def.speed, score: def.score, behavior: def.behavior,
        dead: false, deathTimer: 0,
        dir: -1, shootTimer: 40 + Math.random() * 60,
        animFrame: 0, animTimer: 0,
        alert: false,
        patrolStart: x - 100, patrolEnd: x + 100,
        flyY: y - 60, swoopTimer: 0,
    };
}

function damageEnemy(e, dmg) {
    e.hp -= dmg;
    spawnParticles(e.x + e.w / 2, e.y + e.h / 2, 6, '#ff4', 2);
    playSound('hit');
    if (e.hp <= 0) {
        e.dead = true;
        e.deathTimer = 20;
        score += e.score;
        spawnParticles(e.x + e.w / 2, e.y + e.h / 2, 20, '#f80', 5);
        spawnParticles(e.x + e.w / 2, e.y + e.h / 2, 10, '#ff4', 4);
        playSound('explode');
        screenShake(5, 4);

        // Drop pickup
        if (Math.random() < 0.18) {
            spawnPickup(e.x, e.y, weaponTypes[Math.floor(Math.random() * weaponTypes.length)]);
        }
        // Drop food (heal)
        if (Math.random() < 0.15) {
            spawnFood(e.x, e.y);
        }
        // Drop grenade
        if (Math.random() < 0.1) {
            spawnGrenadePickup(e.x, e.y);
        }
    }
}

// --- Vehicle (SV-001 Tank) ---
let vehicle = null;

function createVehicle(x, y) {
    vehicle = {
        x, y: y - 40, w: 60, h: 44,
        hp: 30, maxHp: 30,
        driver: null,
        dead: false,
        shootCooldown: 0,
        ammo: 60, // Main gun ammo
        facing: 1
    };
}

function drawVehicle() {
    if (!vehicle) return;
    const sx = vehicle.x - cameraX + shakeX;
    const sy = vehicle.y + shakeY;

    if (sx < -100 || sx > W + 100) return;

    ctx.save();
    ctx.translate(sx, sy);

    // Tracks
    ctx.fillStyle = '#444';
    ctx.fillRect(-4, 28, vehicle.w + 8, 14);
    ctx.fillStyle = '#555';
    for (let i = 0; i < 6; i++) {
        ctx.fillRect(i * 10, 30, 6, 10);
    }
    // Track wheels
    ctx.fillStyle = '#666';
    for (let i = 0; i < 5; i++) {
        ctx.beginPath();
        ctx.arc(i * 12 + 8, 36, 4, 0, Math.PI * 2);
        ctx.fill();
    }

    // Body
    ctx.fillStyle = vehicle.dead ? '#884422' : '#5a7a3a';
    ctx.fillRect(0, 8, vehicle.w, 22);

    // Upper body
    ctx.fillStyle = vehicle.dead ? '#664433' : '#6a8a4a';
    ctx.fillRect(6, 0, vehicle.w - 12, 12);

    // Turret
    ctx.fillStyle = vehicle.dead ? '#553322' : '#4a6a2a';
    ctx.fillRect(16, -8, 28, 12);

    // Main gun barrel
    const barrelDir = vehicle ? vehicle.facing : 1;
    ctx.fillStyle = '#333';
    ctx.fillRect(barrelDir > 0 ? 42 : -24, -5, 24, 5);
    ctx.fillStyle = '#444';
    ctx.fillRect(barrelDir > 0 ? 62 : -28, -6, 8, 7);

    // Cockpit window
    ctx.fillStyle = vehicle.hp > 10 ? '#66aacc' : '#cc6644';
    ctx.fillRect(20, -4, 12, 6);

    // Antenna
    ctx.fillStyle = '#888';
    ctx.fillRect(8, -16, 2, 10);
    ctx.fillStyle = '#f44';
    ctx.fillRect(6, -18, 6, 3);

    // Vehicle HP bar
    if (vehicle.hp < vehicle.maxHp) {
        ctx.fillStyle = '#300';
        ctx.fillRect(-2, -24, vehicle.w + 4, 6);
        ctx.fillStyle = vehicle.hp > 10 ? '#0f0' : '#f00';
        ctx.fillRect(-2, -24, (vehicle.w + 4) * (vehicle.hp / vehicle.maxHp), 6);
    }

    ctx.restore();

    // Vehicle label
    ctx.fillStyle = '#ff0';
    ctx.font = 'bold 10px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('SV-001', sx + vehicle.w / 2, sy - 26);
    ctx.textAlign = 'left';
}

function vehicleShoot() {
    if (!vehicle || vehicle.dead || !vehicle.driver) return;
    if (vehicle.shootCooldown > 0) return;

    const bx = vehicle.x + (vehicle.facing > 0 ? vehicle.w + 4 : -4);
    const by = vehicle.y - 3;

    // Heavy machine gun
    createBullet(bx, by, vehicle.facing * 14, 0, 'player', 'heavy', 3);
    vehicle.shootCooldown = 5;

    // Main cannon
    if (vehicle.ammo > 0 && keys['k']) {
        createBullet(bx, by, vehicle.facing * 8, 0, 'player', 'cannon', 8);
        vehicle.ammo--;
        vehicle.shootCooldown = 30;
        screenShake(5, 4);
        playSound('heavygun');
        spawnParticles(bx, by, 8, '#ff0', 3);
    } else {
        playSound('shoot');
    }
}

// --- Bullets ---
const bullets = [];

function createBullet(x, y, vx, vy, owner, type = 'normal', damage = 1) {
    bullets.push({ x, y, vx, vy, owner, type, damage, life: 200, size: type === 'cannon' ? 8 : (type === 'fireball' ? 6 : 4) });
}

function updateBullets() {
    for (let i = bullets.length - 1; i >= 0; i--) {
        const b = bullets[i];
        b.x += b.vx; b.y += b.vy;
        if (b.type === 'cannon') b.vy += 0.1;
        b.life--;

        if (b.life <= 0 || b.x < cameraX - 100 || b.x > cameraX + W + 100 || b.y < -100 || b.y > H + 100) {
            bullets.splice(i, 1); continue;
        }

        // Terrain collision
        for (const p of platforms) {
            if (b.x > p.x && b.x < p.x + p.w && b.y > p.y && b.y < p.y + p.h) {
                if (b.type === 'cannon') {
                    spawnParticles(b.x, b.y, 15, '#f80', 5);
                    screenShake(5, 4);
                    playSound('explode');
                } else {
                    spawnParticles(b.x, b.y, 4, '#ff0', 2);
                }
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
            ctx.arc(sx, sy, 5 + Math.random() * 4, 0, Math.PI * 2);
            ctx.fill();
        } else if (b.type === 'cannon') {
            ctx.fillStyle = '#333';
            ctx.beginPath();
            ctx.arc(sx, sy, b.size / 2, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#555';
            ctx.beginPath();
            ctx.arc(sx, sy, b.size / 3, 0, Math.PI * 2);
            ctx.fill();
        } else if (b.type === 'fireball') {
            ctx.fillStyle = `hsl(${Math.random() * 30 + 15}, 100%, ${40 + Math.random() * 30}%)`;
            ctx.beginPath();
            ctx.arc(sx, sy, b.size, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#ff0';
            ctx.beginPath();
            ctx.arc(sx, sy, b.size * 0.5, 0, Math.PI * 2);
            ctx.fill();
        } else if (b.type === 'heavy') {
            ctx.fillStyle = '#ff0';
            ctx.fillRect(sx - 6, sy - 2, 12, 4);
            ctx.fillStyle = '#fff';
            ctx.fillRect(sx - 3, sy - 1, 6, 2);
        } else if (b.owner === 'player') {
            ctx.fillStyle = '#ff0';
            ctx.fillRect(sx - 4, sy - 2, 8, 4);
            ctx.fillStyle = '#fff';
            ctx.fillRect(sx - 2, sy - 1, 4, 2);
        } else {
            ctx.fillStyle = '#f44';
            ctx.beginPath();
            ctx.arc(sx, sy, b.size / 2, 0, Math.PI * 2);
            ctx.fill();
        }
    }
}

// --- Grenades ---
const grenades = [];

function throwGrenade(x, y, dir) {
    grenades.push({ x, y: y - 20, vx: dir * 5, vy: -9, timer: 70 });
}

function updateGrenades() {
    for (let i = grenades.length - 1; i >= 0; i--) {
        const g = grenades[i];
        g.x += g.vx; g.vy += GRAVITY; g.y += g.vy; g.timer--;
        if (g.y >= GROUND_Y - 8) { g.y = GROUND_Y - 8; g.vy *= -0.3; g.vx *= 0.8; }

        if (g.timer <= 0) {
            playSound('explode');
            screenShake(12, 8);
            spawnParticles(g.x, g.y, 30, '#ff4400', 7);
            spawnParticles(g.x, g.y, 20, '#ffaa00', 5);
            spawnParticles(g.x, g.y, 15, 'smoke', 3);
            bgFlash = 5;

            const radius = 130;
            for (const e of enemies) {
                if (e.dead) continue;
                const dx = e.x + e.w / 2 - g.x, dy = e.y + e.h / 2 - g.y;
                if (Math.sqrt(dx * dx + dy * dy) < radius) damageEnemy(e, 6);
            }
            if (boss && !boss.dead) {
                const dx = boss.x + boss.w / 2 - g.x, dy = boss.y + boss.h / 2 - g.y;
                if (Math.sqrt(dx * dx + dy * dy) < radius) damageBoss(6);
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
        // Timer indicator
        ctx.fillStyle = g.timer < 20 ? '#f00' : '#6c6';
        ctx.beginPath();
        ctx.arc(sx, sy - 8, 2, 0, Math.PI * 2);
        ctx.fill();
    }
}

// --- Weapon Pickups ---
const pickups = [];
const weaponTypes = ['S', 'F', 'L', 'H'];

const WEAPON_NAMES = {
    H: 'Handgun', S: 'Shotgun', F: 'Fire', L: 'Laser',
    M: 'Heavy Machinegun'
};
const WEAPON_COLORS = { H: '#ff0', S: '#f80', F: '#f00', L: '#0ff', M: '#0f0' };

function spawnPickup(x, y, type) {
    pickups.push({ x, y: y - 30, w: 32, h: 22, type, bounce: Math.random() * Math.PI * 2, active: true });
}

function spawnFood(x, y) {
    pickups.push({ x, y: y - 30, w: 24, h: 18, type: 'food', bounce: Math.random() * Math.PI * 2, active: true });
}

function spawnGrenadePickup(x, y) {
    pickups.push({ x, y: y - 30, w: 20, h: 16, type: 'grenade', bounce: Math.random() * Math.PI * 2, active: true });
}

function updatePickups() {
    for (const p of pickups) {
        if (!p.active) continue;
        p.bounce += 0.06;
    }
}

function drawPickups() {
    for (const p of pickups) {
        if (!p.active) continue;
        const sx = p.x - cameraX + shakeX;
        const sy = p.y + Math.sin(p.bounce) * 4 + shakeY;

        if (p.type === 'food') {
            // Roast chicken icon (classic Metal Slug food)
            ctx.fillStyle = '#d9a';
            ctx.fillRect(sx + 4, sy + 4, 16, 12);
            ctx.fillStyle = '#c88';
            ctx.fillRect(sx + 6, sy + 6, 12, 8);
            ctx.fillStyle = '#fff';
            ctx.font = 'bold 8px monospace';
            ctx.textAlign = 'center';
            ctx.fillText('🍗', sx + 12, sy + 14);
        } else if (p.type === 'grenade') {
            ctx.fillStyle = '#4a4';
            ctx.fillRect(sx + 2, sy + 2, 16, 12);
            ctx.fillStyle = '#6c6';
            ctx.fillRect(sx + 6, sy + 4, 8, 8);
            ctx.fillStyle = '#fff';
            ctx.font = 'bold 8px monospace';
            ctx.textAlign = 'center';
            ctx.fillText('G', sx + 12, sy + 12);
        } else {
            // Weapon box
            ctx.fillStyle = '#666';
            ctx.fillRect(sx, sy, p.w, p.h);
            ctx.strokeStyle = '#999';
            ctx.lineWidth = 2;
            ctx.strokeRect(sx, sy, p.w, p.h);

            // Colored letter
            ctx.fillStyle = WEAPON_COLORS[p.type] || '#ff0';
            ctx.font = 'bold 14px monospace';
            ctx.textAlign = 'center';
            ctx.fillText(p.type, sx + p.w / 2, sy + 16);
        }
        ctx.textAlign = 'left';
    }
}

// --- Player ---
const player = {
    x: 100, y: GROUND_Y - 40, vx: 0, vy: 0,
    w: 24, h: 40, hp: 100, maxHp: 100, lives: 3,
    weapon: 'H', ammo: 0,
    dir: 1, onGround: false, crouching: false,
    shootCooldown: 0, grenades: 10,
    invincible: 0, dead: false, respawnTimer: 0,
    animFrame: 0, animTimer: 0,
    inVehicle: false,
    vehicleExitCooldown: 0,
    score: 0
};

function resetPlayer() {
    player.x = 100; player.y = GROUND_Y - 40;
    player.vx = 0; player.vy = 0;
    player.hp = player.maxHp;
    player.weapon = 'H'; player.ammo = 0;
    player.grenades = 10; player.dir = 1;
    player.dead = false; player.invincible = 120;
    player.crouching = false; player.shootCooldown = 0;
    player.inVehicle = false; player.vehicleExitCooldown = 0;
}

function updatePlayer() {
    if (player.dead) {
        player.respawnTimer--;
        if (player.respawnTimer <= 0) {
            if (player.lives > 0) { player.lives--; resetPlayer(); }
            else state = 'gameover';
        }
        return;
    }

    if (player.invincible > 0) player.invincible--;
    if (player.shootCooldown > 0) player.shootCooldown--;
    if (player.vehicleExitCooldown > 0) player.vehicleExitCooldown--;

    player.animTimer++;
    if (player.animTimer > 6) { player.animTimer = 0; player.animFrame++; }

    if (player.inVehicle && vehicle && !vehicle.dead) {
        // Vehicle controls
        const vSpeed = 3;
        if (keys['a'] || keys['arrowleft']) { vehicle.x -= vSpeed; vehicle.facing = -1; player.dir = -1; }
        if (keys['d'] || keys['arrowright']) { vehicle.x += vSpeed; vehicle.facing = 1; player.dir = 1; }

        if ((keys['j'] || keys[' ']) && vehicle.shootCooldown <= 0) vehicleShoot();

        // Exit vehicle
        if ((keys['w'] || keys['arrowup']) && player.vehicleExitCooldown <= 0) {
            player.inVehicle = false;
            player.x = vehicle.x - 30;
            player.y = vehicle.y - player.h;
            vehicle.driver = null;
            player.vehicleExitCooldown = 30;
            playSound('vehicle_out');
        }

        // Vehicle gravity
        vehicle.vy = (vehicle.vy || 0) + GRAVITY;
        vehicle.y += vehicle.vy;
        for (const p of platforms) {
            if (vehicle.x + vehicle.w > p.x && vehicle.x < p.x + p.w) {
                if (vehicle.y + vehicle.h > p.y && vehicle.y + vehicle.h < p.y + 20 && vehicle.vy >= 0) {
                    vehicle.y = p.y - vehicle.h; vehicle.vy = 0;
                }
            }
        }
        if (vehicle.x < 0) vehicle.x = 0;
        if (vehicle.x > LEVEL_W - vehicle.w) vehicle.x = LEVEL_W - vehicle.w;

        // Vehicle death
        if (vehicle.dead) {
            player.inVehicle = false;
            player.x = vehicle.x;
            player.y = vehicle.y - player.h;
            vehicle = null;
        }
    } else {
        // On foot controls
        const speed = player.crouching ? 1.5 : 4;
        player.vx = 0;
        if (keys['a'] || keys['arrowleft']) { player.vx = -speed; player.dir = -1; }
        if (keys['d'] || keys['arrowright']) { player.vx = speed; player.dir = 1; }
        player.crouching = (keys['s'] || keys['arrowdown']) && player.onGround;

        if ((keys['w'] || keys['arrowup']) && player.onGround && !player.crouching) {
            player.vy = -12; player.onGround = false; playSound('jump');
        }

        player.vy += GRAVITY;
        player.x += player.vx;
        player.y += player.vy;

        player.onGround = false;
        for (const p of platforms) {
            if (player.x + player.w > p.x && player.x < p.x + p.w) {
                if (player.y + player.h > p.y && player.y + player.h < p.y + p.h + 10 && player.vy >= 0) {
                    player.y = p.y - player.h; player.vy = 0; player.onGround = true;
                }
            }
        }

        if (player.y > H + 50) killPlayer();
        if (player.x < 0) player.x = 0;
        if (player.x > LEVEL_W - player.w) player.x = LEVEL_W - player.w;

        // Enter vehicle
        if (vehicle && !vehicle.dead && !vehicle.driver && player.vehicleExitCooldown <= 0) {
            const dx = (player.x + player.w / 2) - (vehicle.x + vehicle.w / 2);
            const dy = (player.y + player.h / 2) - (vehicle.y + vehicle.h / 2);
            if (Math.abs(dx) < 40 && Math.abs(dy) < 40 && (keys['s'] || keys['arrowdown'])) {
                player.inVehicle = true;
                vehicle.driver = player;
                playSound('vehicle_enter');
                score += 100;
            }
        }

        // Shooting
        if ((keys['j'] || keys[' ']) && player.shootCooldown <= 0) shoot();

        // Grenade
        if (keys['k'] && player.grenades > 0 && player.shootCooldown <= 0) {
            throwGrenade(player.x + player.w / 2, player.y, player.dir);
            player.grenades--;
            player.shootCooldown = 30;
        }
    }

    // Pickup collision
    for (const p of pickups) {
        if (!p.active) continue;
        if (player.x < p.x + p.w && player.x + player.w > p.x &&
            player.y < p.y + p.h && player.y + player.h > p.y) {
            p.active = false;
            if (p.type === 'food') {
                player.hp = Math.min(player.hp + 30, player.maxHp);
                playSound('pickup');
                score += 300;
            } else if (p.type === 'grenade') {
                player.grenades = Math.min(player.grenades + 5, 20);
                playSound('pickup');
                score += 100;
            } else {
                player.weapon = p.type;
                player.ammo = p.type === 'S' ? 30 : (p.type === 'L' ? 50 : (p.type === 'H' ? 0 : 200));
                playSound('pickup');
                score += 500;
            }
        }
    }
}

function shoot() {
    let bx, by;
    if (player.inVehicle && vehicle) {
        return; // Vehicle handles its own shooting
    }

    bx = player.x + (player.dir > 0 ? player.w : 0);
    by = player.y + (player.crouching ? player.h - 15 : player.h / 2 - 5);

    switch (player.weapon) {
        case 'H':
            createBullet(bx, by, player.dir * 12, 0, 'player', 'normal', 1);
            player.shootCooldown = 10;
            playSound('shoot');
            break;
        case 'S':
            if (player.ammo <= 0) { player.weapon = 'H'; return; }
            player.ammo--;
            for (let i = -2; i <= 2; i++)
                createBullet(bx, by, player.dir * 10, i * 1.8, 'player', 'normal', 2);
            player.shootCooldown = 18;
            playSound('shotgun');
            break;
        case 'F':
            if (player.ammo <= 0) { player.weapon = 'H'; return; }
            player.ammo--;
            for (let i = 0; i < 4; i++)
                createBullet(bx + i * 6 * player.dir, by + (Math.random() - 0.5) * 10,
                    player.dir * (5 + Math.random() * 3), (Math.random() - 0.5) * 2, 'player', 'flame', 1);
            player.shootCooldown = 3;
            playSound('flame');
            break;
        case 'L':
            if (player.ammo <= 0) { player.weapon = 'H'; return; }
            player.ammo--;
            createBullet(bx, by, player.dir * 18, 0, 'player', 'laser', 3);
            player.shootCooldown = 6;
            playSound('shoot');
            break;
        case 'M':
            if (player.ammo <= 0) { player.weapon = 'H'; return; }
            player.ammo--;
            createBullet(bx, by, player.dir * 14, (Math.random() - 0.5) * 1, 'player', 'normal', 2);
            player.shootCooldown = 4;
            playSound('shoot');
            break;
    }
}

function killPlayer() {
    if (player.invincible > 0 || player.dead) return;
    player.dead = true;
    player.respawnTimer = 90;
    if (player.inVehicle) {
        player.inVehicle = false;
        if (vehicle) vehicle.driver = null;
    }
    playSound('death');
    spawnParticles(player.x + player.w / 2, player.y + player.h / 2, 25, '#f44', 6);
    screenShake(15, 8);
}

function damagePlayer(dmg) {
    if (player.invincible > 0 || player.dead) return;
    if (player.inVehicle && vehicle && !vehicle.dead) {
        vehicle.hp -= dmg;
        player.invincible = 10;
        if (vehicle.hp <= 0) {
            vehicle.dead = true;
            vehicle.hp = 0;
            spawnParticles(vehicle.x + vehicle.w / 2, vehicle.y + vehicle.h / 2, 40, '#f80', 8);
            screenShake(20, 10);
            playSound('explode');
            bgFlash = 8;
        }
        return;
    }
    player.hp -= dmg;
    player.invincible = 30;
    screenShake(5, 4);
    spawnParticles(player.x + player.w / 2, player.y + player.h / 2, 8, '#f44', 3);
    playSound('hit');
    if (player.hp <= 0) killPlayer();
}

function drawPlayer() {
    if (player.dead) return;
    if (player.invincible > 0 && Math.floor(player.invincible / 3) % 2 === 0) return;

    const sx = player.x - cameraX + shakeX;
    const sy = player.y + shakeY;

    if (!player.inVehicle) {
        drawPlayerSprite(sx, sy, player.dir, player.crouching, player.animFrame, player.onGround, player.weapon, false);
    }
}

// --- Enemies Update ---
function updateEnemies() {
    for (let i = enemies.length - 1; i >= 0; i--) {
        const e = enemies[i];

        if (e.dead) {
            e.deathTimer--;
            if (e.deathTimer <= 0) enemies.splice(i, 1);
            continue;
        }

        e.animTimer++;
        if (e.animTimer > 8) { e.animTimer = 0; e.animFrame++; }

        const distToPlayer = e.x - player.x;
        const absDist = Math.abs(distToPlayer);

        if (absDist < 450 && !player.dead) e.alert = true;
        e.shootTimer--;

        switch (e.behavior) {
            case 'patrol_shoot':
                if (e.alert) {
                    e.dir = distToPlayer > 0 ? -1 : 1;
                    e.vx = absDist > 80 ? e.dir * e.speed : 0;
                    if (e.shootTimer <= 0 && absDist < 350) {
                        createBullet(e.x + e.w / 2 + e.dir * 10, e.y + e.h / 2,
                            e.dir * 6, (Math.random() - 0.5) * 1.5, 'enemy');
                        e.shootTimer = 50 + Math.random() * 40;
                    }
                } else {
                    e.vx = e.dir * e.speed;
                    if (e.x < e.patrolStart) e.dir = 1;
                    if (e.x > e.patrolEnd) e.dir = -1;
                }
                break;
            case 'stationary_burst':
                if (e.alert && absDist < 400) {
                    e.dir = distToPlayer > 0 ? -1 : 1;
                    if (e.shootTimer <= 0) {
                        for (let b = 0; b < 3; b++) {
                            const delay = b * 6;
                            setTimeout(() => {
                                if (!e.dead) createBullet(e.x + e.w / 2 + e.dir * 12, e.y + e.h / 2,
                                    e.dir * 8, (Math.random() - 0.5) * 2.5, 'enemy');
                            }, delay * 10);
                        }
                        e.shootTimer = 70 + Math.random() * 50;
                    }
                }
                e.vx = 0;
                break;
            case 'rush':
                if (e.alert && absDist < 500) {
                    e.dir = distToPlayer > 0 ? -1 : 1;
                    e.vx = e.dir * e.speed;
                } else {
                    e.vx = e.dir * e.speed * 0.3;
                    if (e.x < e.patrolStart) e.dir = 1;
                    if (e.x > e.patrolEnd) e.dir = -1;
                }
                break;
            case 'zombie_chase':
                if (e.alert && absDist < 400) {
                    e.dir = distToPlayer > 0 ? -1 : 1;
                    e.vx = e.dir * e.speed;
                    if (absDist < 30 && player.invincible <= 0 && !player.dead) {
                        damagePlayer(1);
                    }
                } else {
                    e.vx = e.dir * e.speed * 0.3;
                    if (e.x < e.patrolStart) e.dir = 1;
                    if (e.x > e.patrolEnd) e.dir = -1;
                }
                if (Math.random() < 0.01) playSound('zombie');
                break;
            case 'shoot_fireball':
                e.dir = distToPlayer > 0 ? -1 : 1;
                if (e.alert && absDist < 350 && e.shootTimer <= 0) {
                    createBullet(e.x + e.w / 2, e.y + e.h / 3,
                        e.dir * 4, (Math.random() - 0.5) * 2, 'enemy', 'fireball', 2);
                    e.shootTimer = 80 + Math.random() * 40;
                }
                e.vx = e.dir * e.speed * 0.5;
                if (e.x < e.patrolStart) e.dir = 1;
                if (e.x > e.patrolEnd) e.dir = -1;
                break;
            case 'crab_charge':
                if (e.alert && absDist < 300) {
                    e.dir = distToPlayer > 0 ? -1 : 1;
                    e.vx = e.dir * e.speed * 1.5;
                } else {
                    e.vx = e.dir * e.speed * 0.4;
                    if (e.x < e.patrolStart) e.dir = 1;
                    if (e.x > e.patrolEnd) e.dir = -1;
                }
                if (absDist < 30 && player.invincible <= 0 && !player.dead) damagePlayer(1);
                break;
            case 'fly_swoop':
                e.swoopTimer++;
                if (e.alert && absDist < 400) {
                    // Swoop down
                    if (e.swoopTimer % 120 < 60) {
                        e.vy = 1.5;
                    } else {
                        e.vy = -1.5;
                    }
                    e.dir = distToPlayer > 0 ? -1 : 1;
                    e.vx = e.dir * e.speed * 0.8;
                    e.y += e.vy;
                    if (e.y < GROUND_Y - 120) e.y = GROUND_Y - 120;
                    if (e.y > GROUND_Y - 30) e.y = GROUND_Y - 30;
                } else {
                    e.vx = e.dir * e.speed * 0.3;
                    e.y = e.flyY + Math.sin(gameTime * 0.05 + e.x) * 20;
                    if (e.x < e.patrolStart) e.dir = 1;
                    if (e.x > e.patrolEnd) e.dir = -1;
                }
                if (absDist < 30 && player.invincible <= 0 && !player.dead) damagePlayer(1);
                break;
        }

        e.x += e.vx;

        // Gravity
        if (e.behavior !== 'fly_swoop') {
            e.vy = (e.vy || 0) + GRAVITY;
            e.y += e.vy;
            for (const p of platforms) {
                if (e.x + e.w > p.x && e.x < p.x + p.w) {
                    if (e.y + e.h > p.y && e.y + e.h < p.y + 20 && (e.vy || 0) >= 0) {
                        e.y = p.y - e.h; e.vy = 0;
                    }
                }
            }
        }

        // Bullet-enemy collision
        for (let j = bullets.length - 1; j >= 0; j--) {
            const b = bullets[j];
            if (b.owner !== 'player') continue;
            if (b.x > e.x && b.x < e.x + e.w && b.y > e.y && b.y < e.y + e.h) {
                damageEnemy(e, b.damage);
                bullets.splice(j, 1);
            }
        }

        // Bullet-player collision
        for (let j = bullets.length - 1; j >= 0; j--) {
            const b = bullets[j];
            if (b.owner !== 'enemy') continue;
            const ph = player.crouching ? player.h - 12 : player.h;
            const py = player.crouching ? player.y + 12 : player.y;
            const targetX = player.inVehicle && vehicle ? vehicle.x : player.x;
            const targetY = player.inVehicle && vehicle ? vehicle.y : py;
            const targetW = player.inVehicle && vehicle ? vehicle.w : player.w;
            const targetH = player.inVehicle && vehicle ? vehicle.h : ph;
            if (b.x > targetX && b.x < targetX + targetW && b.y > targetY && b.y < targetY + targetH) {
                damagePlayer(b.damage);
                bullets.splice(j, 1);
            }
        }

        // Body-player collision
        if (!player.dead && player.invincible <= 0 && !player.inVehicle) {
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
            ctx.globalAlpha = e.deathTimer / 20;
            const sx = e.x - cameraX + shakeX;
            const sy = e.y + shakeY;
            ctx.fillStyle = '#f80';
            ctx.fillRect(sx, sy, e.w, e.h);
            ctx.globalAlpha = 1;
            continue;
        }

        const sx = e.x - cameraX + shakeX;
        if (sx < -100 || sx > W + 100) continue;
        const sy = e.y + shakeY;

        drawSoldierEnemy(sx, sy, e.dir, e.animFrame, e.type);

        // HP bar
        if (e.hp < e.maxHp) {
            ctx.fillStyle = '#300';
            ctx.fillRect(sx, sy - 8, e.w, 4);
            ctx.fillStyle = '#f00';
            ctx.fillRect(sx, sy - 8, e.w * (e.hp / e.maxHp), 4);
        }
    }
}

// --- Boss ---
let boss = null;

function createBoss(x, y) {
    boss = {
        x, y, w: 80, h: 100, hp: 200, maxHp: 200,
        phase: 1, dir: -1, dead: false,
        attackTimer: 50, moveTimer: 0, targetX: x,
        shootPattern: 0, flashTimer: 0,
        jumpTimer: 0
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
        screenShake(15, 8);
        playSound('explode');
        spawnParticles(boss.x + boss.w / 2, boss.y + boss.h / 2, 35, '#f80', 7);
        bgFlash = 5;
    }
    if (boss.hp <= boss.maxHp * 0.25 && boss.phase === 2) {
        boss.phase = 3;
        screenShake(20, 10);
        playSound('explode');
        spawnParticles(boss.x + boss.w / 2, boss.y + boss.h / 2, 40, '#f44', 8);
        bgFlash = 8;
    }
    if (boss.hp <= 0) {
        boss.dead = true;
        score += 10000;
        screenShake(30, 10);
        playSound('explode');
        for (let i = 0; i < 5; i++) {
            setTimeout(() => {
                spawnParticles(
                    boss.x + Math.random() * boss.w,
                    boss.y + Math.random() * boss.h,
                    30, ['#ff4400', '#ffaa00', '#ff0', '#f80', '#f44'][i], 8
                );
                playSound('explode');
            }, i * 200);
        }
        setTimeout(() => { state = 'victory'; }, 2500);
    }
}

function updateBoss() {
    if (!boss || boss.dead) return;
    if (boss.flashTimer > 0) boss.flashTimer--;

    boss.attackTimer--;
    boss.moveTimer++;

    if (boss.moveTimer > 90) {
        boss.targetX = Math.max(500, player.x + 150 + Math.random() * 300);
        boss.moveTimer = 0;
        boss.dir = boss.targetX > boss.x ? 1 : -1;
    }

    const moveSpeed = boss.phase === 1 ? 0.5 : (boss.phase === 2 ? 1 : 1.5);
    if (Math.abs(boss.x - boss.targetX) > 5) {
        boss.x += (boss.targetX > boss.x ? moveSpeed : -moveSpeed);
    }

    // Jump in phase 3
    if (boss.phase === 3) {
        boss.jumpTimer++;
        if (boss.jumpTimer > 60) {
            boss.vy = (boss.vy || 0) - 8;
            boss.jumpTimer = 0;
            screenShake(5, 4);
        }
        boss.vy = (boss.vy || 0) + GRAVITY;
        boss.y += boss.vy || 0;
        if (boss.y >= GROUND_Y - 100) { boss.y = GROUND_Y - 100; boss.vy = 0; }
    }

    if (boss.attackTimer <= 0) {
        if (boss.phase === 1) {
            // Single aimed shot
            const angle = Math.atan2(player.y + player.h / 2 - boss.y - boss.h / 2,
                player.x + player.w / 2 - boss.x - boss.w / 2);
            createBullet(boss.x + boss.w / 2, boss.y + boss.h / 2,
                Math.cos(angle) * 5, Math.sin(angle) * 5, 'enemy');
            boss.attackTimer = 35;
        } else if (boss.phase === 2) {
            boss.shootPattern = (boss.shootPattern + 1) % 3;
            if (boss.shootPattern === 0) {
                // Spread
                for (let a = -3; a <= 3; a++) {
                    const angle = Math.atan2(player.y - boss.y, player.x - boss.x) + a * 0.25;
                    createBullet(boss.x + boss.w / 2, boss.y + boss.h / 2,
                        Math.cos(angle) * 4, Math.sin(angle) * 4, 'enemy');
                }
                boss.attackTimer = 50;
            } else if (boss.shootPattern === 1) {
                // Ground barrage
                for (let a = 0; a < 5; a++) {
                    createBullet(boss.x + a * 12 - 24, boss.y + boss.h,
                        (Math.random() - 0.5) * 2, -3 - Math.random() * 3, 'enemy', 'fireball', 1);
                }
                boss.attackTimer = 40;
            } else {
                // Rapid fire
                createBullet(boss.x + boss.w / 2, boss.y + boss.h / 3,
                    boss.dir * 7, (Math.random() - 0.5) * 2, 'enemy');
                boss.attackTimer = 8;
            }
        } else {
            // Phase 3: all attacks combined, faster
            boss.shootPattern = (boss.shootPattern + 1) % 4;
            if (boss.shootPattern === 0) {
                for (let a = 0; a < 8; a++) {
                    const angle = (a / 8) * Math.PI * 2 + gameTime * 0.02;
                    createBullet(boss.x + boss.w / 2, boss.y + boss.h / 2,
                        Math.cos(angle) * 3.5, Math.sin(angle) * 3.5, 'enemy');
                }
                boss.attackTimer = 40;
            } else if (boss.shootPattern === 1) {
                for (let a = -4; a <= 4; a++) {
                    const angle = Math.atan2(player.y - boss.y, player.x - boss.x) + a * 0.2;
                    createBullet(boss.x + boss.w / 2, boss.y + boss.h / 2,
                        Math.cos(angle) * 5, Math.sin(angle) * 5, 'enemy');
                }
                boss.attackTimer = 45;
            } else {
                createBullet(boss.x + boss.w / 2, boss.y + boss.h / 3,
                    boss.dir * 9, (Math.random() - 0.5) * 3, 'enemy');
                boss.attackTimer = 5;
            }
        }
    }

    // Bullet-boss collision
    for (let j = bullets.length - 1; j >= 0; j--) {
        const b = bullets[j];
        if (b.owner !== 'player') continue;
        if (b.x > boss.x && b.x < boss.x + boss.w && b.y > boss.y && b.y < boss.y + boss.h) {
            damageBoss(b.damage);
            bullets.splice(j, 1);
        }
    }

    // Boss-player collision
    if (!player.dead && player.invincible <= 0) {
        const targetX = player.inVehicle && vehicle ? vehicle.x : player.x;
        const targetY = player.inVehicle && vehicle ? vehicle.y : (player.crouching ? player.y + 12 : player.y);
        const targetW = player.inVehicle && vehicle ? vehicle.w : player.w;
        const targetH = player.inVehicle && vehicle ? vehicle.h : (player.crouching ? player.h - 12 : player.h);
        if (targetX < boss.x + boss.w && targetX + targetW > boss.x && targetY < boss.y + boss.h && targetY + targetH > boss.y) {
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

    // Metal Slug inspired boss: giant walker mech
    const bodyC = boss.flashTimer > 0 ? '#fff' :
        boss.phase === 1 ? '#778899' : boss.phase === 2 ? '#884444' : '#aa3333';

    // Legs
    ctx.fillStyle = '#556677';
    const legOff = Math.sin(gameTime * 0.05) * 4;
    ctx.fillRect(-35, boss.h, 18, 16);
    ctx.fillRect(17, boss.h, 18, 16);
    // Feet
    ctx.fillStyle = '#445566';
    ctx.fillRect(-38, boss.h + 12, 22, 6);
    ctx.fillRect(16, boss.h + 12, 22, 6);

    // Main body
    ctx.fillStyle = bodyC;
    ctx.fillRect(-boss.w / 2, 0, boss.w, boss.h);

    // Armor plates
    ctx.fillStyle = boss.phase >= 2 ? '#663333' : '#556677';
    ctx.fillRect(-boss.w / 2 + 6, 10, boss.w - 12, 28);
    ctx.fillRect(-boss.w / 2 + 6, 48, boss.w - 12, 18);

    // Damage marks for phase 2+
    if (boss.phase >= 2) {
        ctx.fillStyle = '#222';
        ctx.fillRect(-20, 15, 8, 12);
        ctx.fillRect(15, 35, 10, 8);
        ctx.fillRect(-8, 55, 12, 6);
    }

    // Cockpit / Head
    ctx.fillStyle = '#334455';
    ctx.fillRect(-24, -24, 48, 28);
    // Eye / window
    ctx.fillStyle = boss.phase === 3 ? '#ff0000' : boss.phase === 2 ? '#ff4400' : '#44aaff';
    ctx.fillRect(-16, -18, 32, 14);
    // Eye glow
    if (boss.phase >= 2) {
        ctx.globalAlpha = 0.3 + Math.sin(gameTime * 0.15) * 0.2;
        ctx.fillStyle = '#f00';
        ctx.fillRect(-18, -20, 36, 18);
        ctx.globalAlpha = 1;
    }

    // Arms
    ctx.fillStyle = '#556677';
    ctx.fillRect(-boss.w / 2 - 18, 18, 22, 12);
    ctx.fillRect(boss.w / 2 - 4, 18, 22, 12);

    // Left arm gun
    ctx.fillStyle = '#444';
    ctx.fillRect(-boss.w / 2 - 22, 20, 8, 8);
    ctx.fillRect(-boss.w / 2 - 26, 22, 6, 4);

    // Right arm cannon
    ctx.fillStyle = '#333';
    ctx.fillRect(boss.w / 2, 16, 28, 12);
    ctx.fillStyle = '#222';
    ctx.fillRect(boss.w / 2 + 26, 18, 8, 8);

    // Antenna
    ctx.fillStyle = '#888';
    ctx.fillRect(-4, -36, 3, 14);
    ctx.fillStyle = boss.phase >= 2 ? '#f44' : '#4f4';
    ctx.fillRect(-7, -40, 9, 5);

    ctx.restore();

    // Boss HP bar
    const barW = 320, barH = 18;
    const barX = W / 2 - barW / 2, barY = 12;
    ctx.fillStyle = 'rgba(0,0,0,0.7)';
    ctx.fillRect(barX - 4, barY - 4, barW + 8, barH + 8);
    ctx.fillStyle = '#300';
    ctx.fillRect(barX, barY, barW, barH);

    const hpRatio = boss.hp / boss.maxHp;
    const hpColor = boss.phase === 3 ? '#ff0000' : boss.phase === 2 ? '#ff4400' : '#ff8800';
    ctx.fillStyle = hpColor;
    ctx.fillRect(barX, barY, barW * hpRatio, barH);

    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.strokeRect(barX, barY, barW, barH);

    ctx.fillStyle = '#fff';
    ctx.font = 'bold 12px monospace';
    ctx.textAlign = 'center';
    const bossName = boss.phase === 1 ? 'IRON WALKER' : boss.phase === 2 ? 'IRON WALKER - DAMAGED' : 'IRON WALKER - FINAL';
    ctx.fillText(bossName, W / 2, barY + 13);
    ctx.textAlign = 'left';
}

// --- Level ---
let enemiesSpawned = {};

function spawnLevelEnemies() {
    const cx = Math.floor(cameraX / 500);
    for (let zone = cx - 1; zone <= cx + 1; zone++) {
        if (enemiesSpawned[zone]) continue;
        enemiesSpawned[zone] = true;

        const baseX = zone * 500;

        if (zone === 0) {
            // Intro zone - soldiers
            enemies.push(createEnemy('soldier', 400, GROUND_Y - 42));
            enemies.push(createEnemy('soldier', 550, GROUND_Y - 42));
        } else if (zone === 1) {
            // Desert outpost
            enemies.push(createEnemy('soldier', 650, GROUND_Y - 42));
            enemies.push(createEnemy('heavy', 780, GROUND_Y - 44));
            enemies.push(createEnemy('soldier', 900, GROUND_Y - 42));
            createVehicle(850, GROUND_Y); // SV-001 here!
            spawnPickup(750, GROUND_Y, 'S');
        } else if (zone === 2) {
            // Zombie graveyard
            enemies.push(createEnemy('zombie', 1100, GROUND_Y - 42));
            enemies.push(createEnemy('zombie', 1200, GROUND_Y - 42));
            enemies.push(createEnemy('zombie', 1350, GROUND_Y - 42));
            enemies.push(createEnemy('zombie', 1450, GROUND_Y - 42));
            spawnPickup(1300, GROUND_Y, 'M');
        } else if (zone === 3) {
            // Crab beach
            enemies.push(createEnemy('crab', 1600, GROUND_Y - 36));
            enemies.push(createEnemy('crab', 1700, GROUND_Y - 36));
            enemies.push(createEnemy('fish', 1800, GROUND_Y - 40));
            enemies.push(createEnemy('fish', 1850, GROUND_Y - 40));
            enemies.push(createEnemy('soldier', 1900, GROUND_Y - 42));
        } else if (zone === 4) {
            // Ruins - mummies
            enemies.push(createEnemy('mummy', 2100, GROUND_Y - 42));
            enemies.push(createEnemy('mummy', 2250, GROUND_Y - 42));
            enemies.push(createEnemy('heavy', 2400, GROUND_Y - 44));
            enemies.push(createEnemy('runner', 2500, GROUND_Y - 42));
            enemies.push(createEnemy('runner', 2550, GROUND_Y - 42));
            spawnPickup(2350, GROUND_Y, 'F');
        } else if (zone === 5) {
            // Mixed gauntlet
            enemies.push(createEnemy('crab', 2700, GROUND_Y - 36));
            enemies.push(createEnemy('soldier', 2800, GROUND_Y - 42));
            enemies.push(createEnemy('zombie', 2900, GROUND_Y - 42));
            enemies.push(createEnemy('fish', 3000, GROUND_Y - 40));
            enemies.push(createEnemy('heavy', 3100, GROUND_Y - 44));
            spawnPickup(2950, GROUND_Y, 'L');
        } else if (zone === 6) {
            // Pre-boss gauntlet
            enemies.push(createEnemy('runner', 3200, GROUND_Y - 42));
            enemies.push(createEnemy('runner', 3250, GROUND_Y - 42));
            enemies.push(createEnemy('mummy', 3400, GROUND_Y - 42));
            enemies.push(createEnemy('zombie', 3500, GROUND_Y - 42));
            enemies.push(createEnemy('zombie', 3550, GROUND_Y - 42));
            enemies.push(createEnemy('heavy', 3650, GROUND_Y - 44));
            enemies.push(createEnemy('crab', 3750, GROUND_Y - 36));
            spawnPickup(3450, GROUND_Y, 'S');
            spawnFood(3600, GROUND_Y);
        } else if (zone === 7) {
            // Boss zone
            createBoss(4200, GROUND_Y - 100);
            spawnFood(4000, GROUND_Y);
            spawnPickup(4100, GROUND_Y, 'M');
        }
    }
}

// --- Background / Scenery ---
function getZoneAt(x) {
    if (x < 500) return 'desert';
    if (x < 1500) return 'outpost';
    if (x < 2000) return 'graveyard';
    if (x < 2500) return 'beach';
    if (x < 3000) return 'ruins';
    if (x < 3800) return 'canyon';
    return 'fortress';
}

function drawBackground() {
    const zone = getZoneAt(cameraX);
    let skyTop, skyBot, groundCol, midCol, farCol;

    switch (zone) {
        case 'desert':
            skyTop = '#cc8844'; skyBot = '#ddaa66';
            groundCol = '#b89050'; midCol = '#a07840'; farCol = '#c8a060';
            break;
        case 'outpost':
            skyTop = '#8899aa'; skyBot = '#bbccdd';
            groundCol = '#889966'; midCol = '#778855'; farCol = '#99aa77';
            break;
        case 'graveyard':
            skyTop = '#332244'; skyBot = '#553366';
            groundCol = '#444455'; midCol = '#333344'; farCol = '#555566';
            break;
        case 'beach':
            skyTop = '#4488cc'; skyBot = '#88ccee';
            groundCol = '#ddcc88'; midCol = '#ccbb77'; farCol = '#eeccaa';
            break;
        case 'ruins':
            skyTop = '#665544'; skyBot = '#998877';
            groundCol = '#776655'; midCol = '#665544'; farCol = '#887766';
            break;
        case 'canyon':
            skyTop = '#cc7733'; skyBot = '#eebb88';
            groundCol = '#aa6633'; midCol = '#995522'; farCol = '#bb7744';
            break;
        case 'fortress':
            skyTop = '#223344'; skyBot = '#445566';
            groundCol = '#555555'; midCol = '#444444'; farCol = '#666666';
            break;
        default:
            skyTop = '#8899aa'; skyBot = '#bbccdd';
            groundCol = '#889966'; midCol = '#778855'; farCol = '#99aa77';
    }

    // Sky
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, skyTop);
    grad.addColorStop(0.6, skyBot);
    grad.addColorStop(1, groundCol);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Sun/moon
    if (zone === 'graveyard') {
        ctx.fillStyle = '#ddc';
        ctx.beginPath();
        ctx.arc(200 - cameraX * 0.02, 80, 40, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ccb';
        ctx.beginPath();
        ctx.arc(195 - cameraX * 0.02, 75, 36, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ddc';
        ctx.beginPath();
        ctx.arc(200 - cameraX * 0.02, 80, 40, 0, Math.PI * 2);
        ctx.fill();
    } else {
        ctx.fillStyle = zone === 'desert' || zone === 'canyon' ? '#ffcc44' : '#ffe888';
        ctx.beginPath();
        ctx.arc(700 - cameraX * 0.02, 60, 30, 0, Math.PI * 2);
        ctx.fill();
    }

    // Far mountains (parallax 0.1)
    ctx.fillStyle = farCol;
    for (let i = 0; i < 15; i++) {
        const mx = i * 150 - (cameraX * 0.1) % 150;
        const mh = 60 + Math.sin(i * 1.7) * 40;
        ctx.beginPath();
        ctx.moveTo(mx, GROUND_Y);
        ctx.lineTo(mx + 60, GROUND_Y - mh);
        ctx.lineTo(mx + 120, GROUND_Y);
        ctx.fill();
    }

    // Mid background objects (parallax 0.3)
    ctx.fillStyle = midCol;
    if (zone === 'graveyard') {
        // Tombstones
        for (let i = 0; i < 10; i++) {
            const bx = i * 130 - (cameraX * 0.3) % 130;
            ctx.fillRect(bx, GROUND_Y - 25 - Math.random() * 10, 14, 25);
            ctx.fillRect(bx + 3, GROUND_Y - 30, 8, 6);
        }
    } else if (zone === 'outpost' || zone === 'fortress') {
        // Buildings
        for (let i = 0; i < 8; i++) {
            const bx = i * 180 - (cameraX * 0.3) % 180;
            const bh = 40 + Math.sin(i * 2.5) * 25;
            ctx.fillRect(bx, GROUND_Y - bh, 70, bh);
            // Windows
            ctx.fillStyle = zone === 'fortress' ? '#556677' : '#bbccaa';
            for (let wy = 0; wy < bh - 10; wy += 14) {
                for (let wx = 8; wx < 62; wx += 16) {
                    ctx.fillRect(bx + wx, GROUND_Y - bh + wy + 5, 8, 8);
                }
            }
            ctx.fillStyle = midCol;
        }
    } else if (zone === 'ruins') {
        // Pyramid shapes
        for (let i = 0; i < 5; i++) {
            const px = i * 250 - (cameraX * 0.3) % 250;
            ctx.beginPath();
            ctx.moveTo(px, GROUND_Y);
            ctx.lineTo(px + 80, GROUND_Y - 80);
            ctx.lineTo(px + 160, GROUND_Y);
            ctx.fill();
        }
    }

    // Decorative foreground elements (parallax 0.6)
    if (zone === 'beach') {
        // Palm trees
        ctx.fillStyle = '#886644';
        for (let i = 0; i < 4; i++) {
            const tx = i * 300 + 100 - (cameraX * 0.6) % 300;
            ctx.fillRect(tx, GROUND_Y - 80, 8, 80);
            // Leaves
            ctx.fillStyle = '#448833';
            for (let l = 0; l < 5; l++) {
                const la = (l / 5) * Math.PI - Math.PI / 2;
                ctx.beginPath();
                ctx.moveTo(tx + 4, GROUND_Y - 80);
                ctx.lineTo(tx + 4 + Math.cos(la) * 30, GROUND_Y - 80 + Math.sin(la) * 20);
                ctx.lineTo(tx + 4 + Math.cos(la + 0.3) * 25, GROUND_Y - 80 + Math.sin(la + 0.3) * 15);
                ctx.fill();
            }
            ctx.fillStyle = '#886644';
        }
    }

    // Ground
    ctx.fillStyle = groundCol;
    ctx.fillRect(0, GROUND_Y, W, H - GROUND_Y);
    // Ground top edge
    ctx.fillStyle = zone === 'beach' ? '#eecc99' :
                     zone === 'desert' ? '#c8a060' :
                     zone === 'graveyard' ? '#555566' : '#99aa88';
    ctx.fillRect(0, GROUND_Y, W, 4);

    // Ground texture
    ctx.fillStyle = zone === 'desert' ? '#a08040' :
                     zone === 'beach' ? '#ccbb77' :
                     zone === 'graveyard' ? '#333344' : '#778866';
    for (let i = 0; i < 40; i++) {
        const gx = (i * 30 - cameraX) % (W + 30);
        if (zone === 'desert') {
            ctx.fillRect(gx, GROUND_Y + 10, 15, 2);
        } else if (zone === 'graveyard') {
            ctx.fillRect(gx, GROUND_Y + 8 + Math.random() * 10, 8, 2);
        } else {
            ctx.fillRect(gx, GROUND_Y + 8, 12, 3);
        }
    }

    // Screen flash effect
    if (bgFlash > 0) {
        ctx.globalAlpha = bgFlash / 10;
        ctx.fillStyle = '#fff';
        ctx.fillRect(0, 0, W, H);
        ctx.globalAlpha = 1;
        bgFlash--;
    }
}

function drawPlatforms() {
    for (const p of platforms) {
        const sx = p.x - cameraX + shakeX;
        if (sx > W + 10 || sx + p.w < -10) continue;
        const sy = p.y + shakeY;

        if (p.h > 30) {
            ctx.fillStyle = '#5a6a3a';
            ctx.fillRect(sx, sy, p.w, p.h);
            ctx.fillStyle = '#6a7a4a';
            ctx.fillRect(sx, sy, p.w, 6);
        } else {
            ctx.fillStyle = '#6a6a6a';
            ctx.fillRect(sx, sy, p.w, p.h);
            ctx.fillStyle = '#8a8a8a';
            ctx.fillRect(sx, sy, p.w, 4);
            ctx.fillStyle = '#555';
            ctx.fillRect(sx + 4, sy + p.h - 2, p.w - 8, 2);
        }
    }

    for (const o of obstacles) {
        const sx = o.x - cameraX + shakeX;
        if (sx > W + 10 || sx + o.w < -10) continue;
        const sy = o.y + shakeY;
        ctx.fillStyle = '#666';
        ctx.fillRect(sx, sy, o.w, o.h);
        ctx.fillStyle = '#777';
        ctx.fillRect(sx + 2, sy + 2, o.w - 4, o.h - 4);
    }
}

// --- HUD ---
function drawHUD() {
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillRect(8, 8, 200, 60);

    // Weapon
    ctx.fillStyle = WEAPON_COLORS[player.weapon] || '#ff0';
    ctx.font = 'bold 16px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(player.weapon, 16, 26);

    // Ammo
    ctx.fillStyle = '#fff';
    ctx.font = '12px monospace';
    if (player.weapon === 'H') {
        ctx.fillText('∞', 38, 26);
    } else {
        ctx.fillText(`${player.ammo}`, 38, 26);
    }

    // Grenades
    ctx.fillStyle = '#4a4';
    ctx.fillText(`💣${player.grenades}`, 16, 42);

    // HP bar (Metal Slug style)
    ctx.fillStyle = '#300';
    ctx.fillRect(80, 14, 100, 12);
    ctx.fillStyle = player.hp > 50 ? '#0c0' : (player.hp > 25 ? '#cc0' : '#c00');
    ctx.fillRect(80, 14, 100 * (player.hp / player.maxHp), 12);
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 1;
    ctx.strokeRect(80, 14, 100, 12);

    // Lives
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 12px monospace';
    for (let i = 0; i < player.lives; i++) {
        ctx.fillStyle = '#4a7';
        ctx.fillRect(80 + i * 16, 30, 10, 14);
        ctx.fillStyle = '#d9a';
        ctx.fillRect(82 + i * 16, 30, 6, 6);
    }

    // Vehicle indicator
    if (player.inVehicle) {
        ctx.fillStyle = 'rgba(0,0,0,0.6)';
        ctx.fillRect(W / 2 - 50, 40, 100, 24);
        ctx.fillStyle = '#4a4';
        ctx.font = 'bold 10px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('🔧 SV-001', W / 2, 56);
        ctx.textAlign = 'left';
    }

    // Score
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillRect(W - 170, 8, 162, 28);
    ctx.fillStyle = '#ff0';
    ctx.font = 'bold 14px monospace';
    ctx.textAlign = 'right';
    ctx.fillText(`SCORE ${score}`, W - 16, 27);
    ctx.textAlign = 'left';
}

// --- Menu / Game Over / Victory ---
function drawMenu() {
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, W, H);

    // Animated background
    ctx.fillStyle = '#222';
    for (let i = 0; i < 5; i++) {
        const bx = (i * 200 + gameTime * 0.5) % (W + 100) - 50;
        ctx.fillRect(bx, 0, 60, H);
    }

    // Title with outline
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 4;
    ctx.font = 'bold 56px monospace';
    ctx.textAlign = 'center';
    ctx.strokeText('METAL SLUG', W / 2, 140);
    ctx.fillStyle = '#f80';
    ctx.fillText('METAL SLUG', W / 2, 140);

    ctx.strokeStyle = '#000';
    ctx.lineWidth = 2;
    ctx.font = 'bold 22px monospace';
    ctx.strokeText('合 金 弹 头', W / 2, 180);
    ctx.fillStyle = '#ff0';
    ctx.fillText('合 金 弹 头', W / 2, 180);

    // Animated soldier
    const solY = 220 + Math.sin(gameTime * 0.05) * 5;
    drawPlayerSprite(W / 2 - 12, solY, 1, false, Math.floor(gameTime / 8), true, 'H', false);
    drawPlayerSprite(W / 2 - 12 + 60, solY, -1, false, Math.floor(gameTime / 8), true, 'S', false);

    // SV-001 preview
    ctx.save();
    ctx.translate(W / 2 + 130, solY + 40);
    ctx.scale(0.6, 0.6);
    ctx.fillStyle = '#5a7a3a';
    ctx.fillRect(0, 8, 60, 22);
    ctx.fillRect(6, 0, 48, 12);
    ctx.fillRect(16, -8, 28, 12);
    ctx.fillStyle = '#333';
    ctx.fillRect(42, -5, 24, 5);
    ctx.fillStyle = '#444';
    ctx.fillRect(-4, 28, 68, 14);
    ctx.restore();

    // Blinking text
    if (Math.floor(gameTime / 30) % 2 === 0) {
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 18px monospace';
        ctx.fillText('按 J 或 空格键 开始游戏', W / 2, 340);
    }

    // Controls
    ctx.fillStyle = '#aaa';
    ctx.font = '13px monospace';
    ctx.fillText('A/D 移动  |  W 跳跃  |  S 蹲下/进入载具  |  J/空格 射击  |  K 手雷/载具主炮', W / 2, 400);
    ctx.fillText('消灭敌人获得武器弹药和食物补给', W / 2, 425);

    // Features
    ctx.fillStyle = '#666';
    ctx.font = '11px monospace';
    ctx.fillText('🔧 SV-001载具  🧟 僵尸  🦀 螃蟹  🐟 飞鱼  🧟 木乃伊', W / 2, 470);

    ctx.textAlign = 'left';
}

function drawGameOver() {
    ctx.fillStyle = 'rgba(0,0,0,0.85)';
    ctx.fillRect(0, 0, W, H);

    ctx.strokeStyle = '#000';
    ctx.lineWidth = 3;
    ctx.font = 'bold 56px monospace';
    ctx.textAlign = 'center';
    ctx.strokeText('GAME OVER', W / 2, H / 2 - 40);
    ctx.fillStyle = '#f00';
    ctx.fillText('GAME OVER', W / 2, H / 2 - 40);

    ctx.fillStyle = '#fff';
    ctx.font = '20px monospace';
    ctx.fillText(`最终分数: ${score}`, W / 2, H / 2 + 10);

    if (Math.floor(gameTime / 30) % 2 === 0) {
        ctx.fillStyle = '#ff0';
        ctx.font = '16px monospace';
        ctx.fillText('按 J 重新开始', W / 2, H / 2 + 60);
    }

    ctx.textAlign = 'left';
}

function drawVictory() {
    ctx.fillStyle = 'rgba(0,0,0,0.75)';
    ctx.fillRect(0, 0, W, H);

    // Fireworks
    for (let i = 0; i < 3; i++) {
        const fx = W * 0.2 + i * W * 0.3;
        const fy = 100 + Math.sin(gameTime * 0.03 + i) * 50;
        spawnParticles(fx + cameraX, fy, 2, ['#f00', '#ff0', '#0ff', '#f0f', '#0f0'][i + gameTime % 5], 4);
    }

    ctx.strokeStyle = '#000';
    ctx.lineWidth = 3;
    ctx.font = 'bold 46px monospace';
    ctx.textAlign = 'center';
    ctx.strokeText('任 务 完 成 !', W / 2, H / 2 - 60);
    ctx.fillStyle = '#ff0';
    ctx.fillText('任 务 完 成 !', W / 2, H / 2 - 60);

    ctx.strokeStyle = '#000';
    ctx.lineWidth = 2;
    ctx.font = 'bold 26px monospace';
    ctx.strokeText('MISSION COMPLETE', W / 2, H / 2 - 10);
    ctx.fillStyle = '#0f0';
    ctx.fillText('MISSION COMPLETE', W / 2, H / 2 - 10);

    ctx.fillStyle = '#fff';
    ctx.font = '20px monospace';
    ctx.fillText(`最终分数: ${score}`, W / 2, H / 2 + 40);

    // Rank
    let rank = 'D';
    if (score > 5000) rank = 'C';
    if (score > 10000) rank = 'B';
    if (score > 20000) rank = 'A';
    if (score > 35000) rank = 'S';
    ctx.fillStyle = rank === 'S' ? '#ff0' : '#fff';
    ctx.font = 'bold 36px monospace';
    ctx.fillText(`RANK: ${rank}`, W / 2, H / 2 + 90);

    if (Math.floor(gameTime / 30) % 2 === 0) {
        ctx.fillStyle = '#ff0';
        ctx.font = '16px monospace';
        ctx.fillText('按 J 重新开始', W / 2, H / 2 + 130);
    }

    ctx.textAlign = 'left';
}

// --- Camera ---
function updateCamera() {
    const targetX = player.x - W / 3;
    cameraX += (targetX - cameraX) * 0.08;
    if (cameraX < 0) cameraX = 0;
    if (cameraX > LEVEL_W - W) cameraX = LEVEL_W - W;
}

// --- Game Reset ---
function resetGame() {
    state = 'playing';
    score = 0; gameTime = 0;
    cameraX = 0;
    bullets.length = 0;
    grenades.length = 0;
    enemies.length = 0;
    particles.length = 0;
    pickups.length = 0;
    boss = null;
    vehicle = null;
    enemiesSpawned = {};
    resetPlayer();
    player.lives = 3;
    player.x = 100;
    player.grenades = 10;
}

// --- Terrain ---
const platforms = [];
platforms.push({ x: 0, y: GROUND_Y, w: 700, h: 60 });
platforms.push({ x: 750, y: GROUND_Y, w: 500, h: 60 });
platforms.push({ x: 1300, y: GROUND_Y, w: 1500, h: 60 });
platforms.push({ x: 2900, y: GROUND_Y, w: 800, h: 60 });
platforms.push({ x: 3750, y: GROUND_Y, w: 2250, h: 60 });

// Platforms
platforms.push({ x: 150, y: GROUND_Y - 80, w: 100, h: 14 });
platforms.push({ x: 400, y: GROUND_Y - 110, w: 120, h: 14 });
platforms.push({ x: 800, y: GROUND_Y - 90, w: 140, h: 14 });
platforms.push({ x: 1100, y: GROUND_Y - 70, w: 100, h: 14 });
platforms.push({ x: 1500, y: GROUND_Y - 100, w: 180, h: 14 });
platforms.push({ x: 1900, y: GROUND_Y - 80, w: 120, h: 14 });
platforms.push({ x: 2300, y: GROUND_Y - 110, w: 150, h: 14 });
platforms.push({ x: 2700, y: GROUND_Y - 90, w: 130, h: 14 });
platforms.push({ x: 3100, y: GROUND_Y - 80, w: 160, h: 14 });
platforms.push({ x: 3500, y: GROUND_Y - 100, w: 140, h: 14 });
platforms.push({ x: 3900, y: GROUND_Y - 90, w: 180, h: 14 });
platforms.push({ x: 4300, y: GROUND_Y - 80, w: 120, h: 14 });

const obstacles = [
    { x: 300, y: GROUND_Y - 40, w: 30, h: 40 },
    { x: 950, y: GROUND_Y - 50, w: 40, h: 50 },
    { x: 1600, y: GROUND_Y - 35, w: 30, h: 35 },
    { x: 2200, y: GROUND_Y - 45, w: 35, h: 45 },
    { x: 2800, y: GROUND_Y - 40, w: 30, h: 40 },
    { x: 3400, y: GROUND_Y - 50, w: 40, h: 50 },
    { x: 4000, y: GROUND_Y - 35, w: 30, h: 35 },
    { x: 4500, y: GROUND_Y - 40, w: 30, h: 40 },
];

// --- Main Loop ---
function update() {
    gameTime++;

    if (state === 'menu') {
        if (keys['j'] || keys[' ']) { resumeAudio(); resetGame(); }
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
        if (keys['j'] || keys[' ']) state = 'menu';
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
        drawVehicle();
        drawEnemies();
        drawBoss();
        drawPlayer();
        drawBullets();
        drawGrenades();
        drawParticles();
        drawHUD();

        if (state === 'gameover') drawGameOver();
        if (state === 'victory') {
            updateParticles();
            drawVictory();
        }
    }
}

function gameLoop() {
    update();
    draw();
    requestAnimationFrame(gameLoop);
}

// Start
gameLoop();
