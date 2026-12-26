// Crystal Vale — a self-contained open-world browser game. No external requests, no dependencies.
const WORLD = { w: 3400, h: 2500 };
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.floor(innerWidth * dpr);
  canvas.height = Math.floor(innerHeight * dpr);
  canvas.style.width = innerWidth + 'px';
  canvas.style.height = innerHeight + 'px';
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
addEventListener('resize', resize);
resize();

let seed = 1337;
function rnd() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }
function rr(a, b) { return a + rnd() * (b - a); }
function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
function dist2(ax, ay, bx, by) { const dx = ax - bx, dy = ay - by; return dx * dx + dy * dy; }
function lerp(a, b, t) { return a + (b - a) * t; }

let AC = null;
function audio() { if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} } if (AC && AC.state === 'suspended') AC.resume(); return AC; }
function tone(freq, dur, type, vol, slide) {
  const ac = audio(); if (!ac) return;
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = type || 'sine'; o.frequency.value = freq;
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), ac.currentTime + dur);
  g.gain.setValueAtTime(vol || 0.08, ac.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + dur);
  o.connect(g).connect(ac.destination); o.start(); o.stop(ac.currentTime + dur);
}
const sfx = {
  swing() { tone(520, 0.09, 'triangle', 0.05, -320); },
  hit() { tone(160, 0.12, 'square', 0.06, -70); },
  hurt() { tone(220, 0.18, 'sawtooth', 0.07, -120); },
  crystal() { tone(880, 0.25, 'sine', 0.09, 440); setTimeout(() => tone(1320, 0.3, 'sine', 0.07, 220), 90); },
  quest() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.28, 'triangle', 0.09), i * 110)); },
  die() { tone(140, 0.35, 'square', 0.06, -90); },
};

const lake = { x: 2450, y: 1650, rx: 430, ry: 300 };
const village = { x: 620, y: 1900 };
const mountain = { x: 2750, y: 420, r: 520 };
const forest = { x: 850, y: 620, r: 640 };
const crystalsSpots = [
  { x: 850, y: 520 }, { x: 1700, y: 380 }, { x: 2780, y: 430 },
  { x: 2150, y: 2050 }, { x: 1250, y: 1350 },
];
let trees = [], rocks = [], flowers = [], houses = [], grassTufts = [], clouds = [];
function inLake(x, y, pad) {
  const dx = (x - lake.x) / (lake.rx + (pad || 0)), dy = (y - lake.y) / (lake.ry + (pad || 0));
  return dx * dx + dy * dy < 1;
}
function genWorld() {
  seed = 20261226;
  trees = []; rocks = []; flowers = []; houses = []; grassTufts = []; clouds = [];
  for (let i = 0; i < 520; i++) {
    const inF = rnd() < 0.62;
    const x = inF ? forest.x + rr(-forest.r, forest.r) : rr(60, WORLD.w - 60);
    const y = inF ? forest.y + rr(-forest.r * 0.8, forest.r * 0.8) : rr(60, WORLD.h - 60);
    if (x < 40 || y < 40 || x > WORLD.w - 40 || y > WORLD.h - 40) continue;
    if (inLake(x, y, 30)) continue;
    if (dist2(x, y, village.x, village.y) < 330 * 330) continue;
    trees.push({ x, y, s: rr(0.75, 1.5), hue: rr(-14, 14), pine: rnd() < 0.45 });
  }
  for (let i = 0; i < 130; i++) {
    const inM = rnd() < 0.7;
    const x = inM ? mountain.x + rr(-mountain.r, mountain.r) : rr(60, WORLD.w - 60);
    const y = inM ? mountain.y + rr(-mountain.r * 0.75, mountain.r * 0.75) : rr(60, WORLD.h - 60);
    if (inLake(x, y, 20) || dist2(x, y, village.x, village.y) < 300 * 300) continue;
    rocks.push({ x, y, s: rr(0.6, 1.9), rot: rr(0, 6.28) });
  }
  for (let i = 0; i < 700; i++) {
    const x = rr(30, WORLD.w - 30), y = rr(30, WORLD.h - 30);
    if (inLake(x, y, 6)) continue;
    flowers.push({ x, y, c: ['#ffd166', '#ef476f', '#f8f7ff', '#c77dff', '#ff9e6d'][Math.floor(rnd() * 5)], s: rr(2, 4.2) });
  }
  for (let i = 0; i < 900; i++) {
    const x = rr(20, WORLD.w - 20), y = rr(20, WORLD.h - 20);
    if (inLake(x, y, 4)) continue;
    grassTufts.push({ x, y, s: rr(5, 11), a: rr(-0.4, 0.4) });
  }
  const houseDefs = [[-170, -90], [30, -150], [190, -60], [-210, 90], [150, 130], [-30, 170]];
  houses = houseDefs.map((d, i) => ({ x: village.x + d[0], y: village.y + d[1], w: rr(96, 128), h: rr(78, 98), roof: ['#b5523c', '#8a5a3b', '#6d597a', '#38618c'][i % 4] }));
  for (let i = 0; i < 26; i++) clouds.push({ x: rr(0, WORLD.w), y: rr(0, WORLD.h), s: rr(90, 240), v: rr(4, 11), a: rr(0.05, 0.13) });
}

let state = 'menu';
let player, enemies, crystals, particles, floaters, cam, keys, mouse, quest, timeOfDay, elapsed, kills, shake;
const elder = { x: village.x + 40, y: village.y + 30, name: 'Elder Mira' };
function makeEnemy(k, x, y) {
  return { kind: k.kind, x, y, hp: k.hp, maxHp: k.hp, sp: k.sp, dmg: k.dmg, r: k.r, col: k.col, atkCd: 0, flash: 0, wanderA: rr(0, 6.28), wanderT: rr(1, 3), homeX: x, homeY: y };
}
function reset() {
  genWorld();
  player = { x: village.x + 40, y: village.y + 110, vx: 0, vy: 0, r: 17, hp: 100, maxHp: 100, st: 100, face: -Math.PI / 2, atkCd: 0, hurtCd: 0, swing: 0, walk: 0 };
  cam = { x: player.x, y: player.y };
  keys = {}; mouse = { x: innerWidth / 2, y: innerHeight / 3, down: false };
  crystals = crystalsSpots.map((c, i) => ({ x: c.x, y: c.y, got: false, i, bob: rr(0, 6) }));
  enemies = [];
  const kinds = [
    { kind: 'slime', hp: 34, sp: 62, dmg: 9, r: 19, col: '#57cc99' },
    { kind: 'wolf', hp: 52, sp: 118, dmg: 13, r: 18, col: '#6c757d' },
    { kind: 'guardian', hp: 150, sp: 74, dmg: 20, r: 27, col: '#7b2cbf' },
  ];
  crystalsSpots.forEach((c, i) => {
    const k = kinds[i === 2 ? 2 : (i % 2)];
    enemies.push(makeEnemy(k, c.x + rr(-90, 90), c.y + rr(70, 130)));
    if (i !== 2) enemies.push(makeEnemy(kinds[0], c.x + rr(-140, 140), c.y + rr(-60, 90)));
  });
  for (let i = 0; i < 10; i++) {
    const x = rr(300, WORLD.w - 300), y = rr(300, WORLD.h - 300);
    if (dist2(x, y, village.x, village.y) < 520 * 520 || inLake(x, y, 40)) continue;
    enemies.push(makeEnemy(kinds[i % 2], x, y));
  }
  particles = []; floaters = [];
  quest = { stage: 0, got: 0, need: 5 };
  timeOfDay = 0.32; elapsed = 0; kills = 0; shake = 0;
}
reset();

addEventListener('keydown', (e) => {
  keys[e.key.toLowerCase()] = true;
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(e.key.toLowerCase())) e.preventDefault();
  if (e.key === 'Escape' || e.key.toLowerCase() === 'p') {
    if (state === 'playing') state = 'paused'; else if (state === 'paused') state = 'playing';
  }
  if (e.key === 'Enter' && (state === 'menu' || state === 'won' || state === 'dead')) startGame();
  if (e.key.toLowerCase() === 'r' && state !== 'menu') startGame();
});
addEventListener('keyup', (e) => { keys[e.key.toLowerCase()] = false; });
canvas.addEventListener('mousemove', (e) => { mouse.x = e.clientX; mouse.y = e.clientY; });
canvas.addEventListener('mousedown', (e) => { mouse.down = true; audio(); handleClick(e.clientX, e.clientY); });
addEventListener('mouseup', () => { mouse.down = false; });
const touch = { id: null, sx: 0, sy: 0, dx: 0, dy: 0, atk: false };
canvas.addEventListener('touchstart', (e) => {
  audio();
  for (const t of e.changedTouches) {
    if (state !== 'playing') { handleClick(t.clientX, t.clientY); continue; }
    if (t.clientX < innerWidth * 0.55 && touch.id === null) { touch.id = t.identifier; touch.sx = t.clientX; touch.sy = t.clientY; touch.dx = 0; touch.dy = 0; }
    else { touch.atk = true; mouse.x = t.clientX; mouse.y = t.clientY; }
  }
  e.preventDefault();
}, { passive: false });
canvas.addEventListener('touchmove', (e) => {
  for (const t of e.changedTouches) if (t.identifier === touch.id) {
    touch.dx = clamp((t.clientX - touch.sx) / 55, -1, 1);
    touch.dy = clamp((t.clientY - touch.sy) / 55, -1, 1);
  }
  e.preventDefault();
}, { passive: false });
canvas.addEventListener('touchend', (e) => {
  for (const t of e.changedTouches) { if (t.identifier === touch.id) { touch.id = null; touch.dx = 0; touch.dy = 0; } }
  touch.atk = false; e.preventDefault();
}, { passive: false });
const buttons = [];
function handleClick(x, y) {
  for (const b of buttons) if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) { b.fn(); return; }
}
function startGame() { reset(); state = 'playing'; audio(); sfx.quest(); }

function burst(x, y, col, n, spd) {
  for (let i = 0; i < n; i++) {
    const a = rr(0, 6.283), s = rr(spd * 0.3, spd);
    particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 30, life: rr(0.35, 0.85), t: 0, col, s: rr(2, 5) });
  }
}
function floater(x, y, text, col) { floaters.push({ x, y, text, col: col || '#fff', t: 0 }); }
function collideWorld(p) {
  p.x = clamp(p.x, 30, WORLD.w - 30); p.y = clamp(p.y, 30, WORLD.h - 30);
  if (inLake(p.x, p.y, -p.r * 0.4)) {
    const dx = (p.x - lake.x) / lake.rx, dy = (p.y - lake.y) / lake.ry;
    const d = Math.sqrt(dx * dx + dy * dy) || 0.01;
    p.x = lake.x + (dx / d) * lake.rx * 1.01; p.y = lake.y + (dy / d) * lake.ry * 1.01;
  }
  for (const h of houses) {
    const hw = h.w / 2 + p.r * 0.6, hh = h.h / 2 + p.r * 0.6;
    if (Math.abs(p.x - h.x) < hw && Math.abs(p.y - h.y) < hh) {
      const ox = hw - Math.abs(p.x - h.x), oy = hh - Math.abs(p.y - h.y);
      if (ox < oy) p.x = h.x + Math.sign(p.x - h.x || 1) * hw; else p.y = h.y + Math.sign(p.y - h.y || 1) * hh;
    }
  }
}
function update(dt) {
  timeOfDay = (timeOfDay + dt / 240) % 1;
  for (const c of clouds) { c.x += c.v * dt; if (c.x - c.s > WORLD.w) c.x = -c.s; }
  if (state !== 'playing') return;
  elapsed += dt;
  const p = player;
  let mx = (keys['d'] || keys['arrowright'] ? 1 : 0) - (keys['a'] || keys['arrowleft'] ? 1 : 0) + touch.dx;
  let my = (keys['s'] || keys['arrowdown'] ? 1 : 0) - (keys['w'] || keys['arrowup'] ? 1 : 0) + touch.dy;
  const ml = Math.hypot(mx, my);
  if (ml > 1) { mx /= ml; my /= ml; }
  const dashing = (keys['shift'] || keys[' ']) && p.st > 2 && ml > 0.1;
  const speed = dashing ? 395 : 238;
  p.st = clamp(p.st + (dashing ? -34 : 20) * dt, 0, 100);
  p.vx = lerp(p.vx, mx * speed, 1 - Math.pow(0.0001, dt));
  p.vy = lerp(p.vy, my * speed, 1 - Math.pow(0.0001, dt));
  p.x += p.vx * dt; p.y += p.vy * dt;
  if (ml > 0.1) { p.walk += dt * (dashing ? 15 : 10); if (dashing && Math.random() < 0.5) particles.push({ x: p.x, y: p.y + 12, vx: -p.vx * 0.15, vy: rr(-8, 8), life: 0.4, t: 0, col: 'rgba(180,230,255,0.8)', s: rr(2, 4) }); }
  collideWorld(p);
  const mwx = cam.x + (mouse.x - innerWidth / 2), mwy = cam.y + (mouse.y - innerHeight / 2);
  if (touch.id === null) p.face = Math.atan2(mwy - p.y, mwx - p.x);
  else if (ml > 0.1) p.face = Math.atan2(my, mx);
  p.atkCd -= dt; p.hurtCd -= dt; p.swing = Math.max(0, p.swing - dt * 5);
  if ((mouse.down || touch.atk || keys['j']) && p.atkCd <= 0) {
    p.atkCd = 0.34; p.swing = 1; sfx.swing();
    for (const e of enemies) {
      const d = Math.hypot(e.x - p.x, e.y - p.y);
      const ang = Math.atan2(e.y - p.y, e.x - p.x);
      let da = Math.abs(((ang - p.face) % 6.283 + 9.425) % 6.283 - 3.142);
      if (d < 92 + e.r && da < 1.15) {
        e.hp -= 26; e.flash = 1; e.x += Math.cos(ang) * 26; e.y += Math.sin(ang) * 26;
        burst(e.x, e.y, e.col, 9, 150); floater(e.x, e.y - e.r - 8, '-26', '#ffe66d'); sfx.hit(); shake = Math.max(shake, 3);
        if (e.hp <= 0 && !e.dead) { e.dead = true; kills++; burst(e.x, e.y, '#ffffff', 26, 220); floater(e.x, e.y - 30, e.kind === 'guardian' ? 'Guardian down!' : '+1', '#a7f3d0'); sfx.die(); p.hp = clamp(p.hp + 6, 0, p.maxHp); }
      }
    }
  }
  enemies = enemies.filter((e) => !e.dead);
  for (const e of enemies) {
    e.flash = Math.max(0, e.flash - dt * 6); e.atkCd -= dt;
    const d = Math.hypot(p.x - e.x, p.y - e.y);
    let tx = 0, ty = 0;
    if (d < 330) { tx = (p.x - e.x) / (d || 1); ty = (p.y - e.y) / (d || 1); }
    else {
      e.wanderT -= dt;
      if (e.wanderT <= 0) { e.wanderT = rr(1.2, 3); e.wanderA = Math.atan2(e.homeY - e.y, e.homeX - e.x) + rr(-1.4, 1.4); }
      tx = Math.cos(e.wanderA) * 0.35; ty = Math.sin(e.wanderA) * 0.35;
    }
    const sp = d < 330 ? e.sp : e.sp * 0.4;
    e.x += tx * sp * dt; e.y += ty * sp * dt;
    collideWorld(e);
    if (d < e.r + p.r + 4 && e.atkCd <= 0 && p.hurtCd <= 0) {
      e.atkCd = 0.85; p.hurtCd = 0.45; p.hp -= e.dmg; shake = Math.max(shake, 6);
      burst(p.x, p.y, '#ff6b6b', 10, 160); floater(p.x, p.y - 34, '-' + e.dmg, '#ff8787'); sfx.hurt();
      if (p.hp <= 0) { state = 'dead'; burst(p.x, p.y, '#ffd166', 40, 260); }
    }
  }
  for (const c of crystals) {
    if (!c.got && dist2(p.x, p.y, c.x, c.y) < 46 * 46) {
      c.got = true; quest.got++; burst(c.x, c.y, '#7bf1ff', 34, 230); sfx.crystal();
      floater(c.x, c.y - 44, 'Crystal ' + quest.got + ' / ' + quest.need, '#a5f3fc');
      if (quest.got >= quest.need) { quest.stage = 1; floater(p.x, p.y - 60, 'Return to Elder Mira!', '#fde68a'); sfx.quest(); }
    }
  }
  if (quest.stage === 1 && dist2(p.x, p.y, elder.x, elder.y) < 78 * 78) {
    quest.stage = 2; state = 'won'; sfx.quest();
    for (let i = 0; i < 5; i++) burst(elder.x + rr(-90, 90), elder.y + rr(-90, 30), ['#ffd166', '#7bf1ff', '#ef476f', '#a7f3d0'][i % 4], 30, 260);
  }
  if (dist2(p.x, p.y, village.x, village.y) < 340 * 340) p.hp = clamp(p.hp + 4.5 * dt, 0, p.maxHp);
  for (const pt of particles) { pt.t += dt; pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.vy += 130 * dt; }
  particles = particles.filter((pt) => pt.t < pt.life);
  for (const f of floaters) { f.t += dt; f.y -= 34 * dt; }
  floaters = floaters.filter((f) => f.t < 1.25);
  shake = Math.max(0, shake - dt * 22);
  cam.x = lerp(cam.x, p.x, 1 - Math.pow(0.001, dt));
  cam.y = lerp(cam.y, p.y, 1 - Math.pow(0.001, dt));
  cam.x = clamp(cam.x, innerWidth / 2 - 160, WORLD.w - innerWidth / 2 + 160);
  cam.y = clamp(cam.y, innerHeight / 2 - 160, WORLD.h - innerHeight / 2 + 160);
  if (innerWidth > WORLD.w + 320) cam.x = WORLD.w / 2;
  if (innerHeight > WORLD.h + 320) cam.y = WORLD.h / 2;
}

function dayLight() { return clamp(Math.sin((timeOfDay - 0.25) * Math.PI * 2) * 0.5 + 0.62, 0.08, 1); }
function rr2(x, y, w, h, r) { ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x, y, w, h, r); else ctx.rect(x, y, w, h); }
function shadow(x, y, rx, ry) { ctx.fillStyle = 'rgba(20,40,25,0.25)'; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, 6.283); ctx.fill(); }
function drawTree(t, sx, sy) {
  shadow(sx + 6, sy + 8, 26 * t.s, 9 * t.s);
  ctx.fillStyle = '#6b4a2f'; ctx.fillRect(sx - 4 * t.s, sy - 6 * t.s, 8 * t.s, 16 * t.s);
  if (t.pine) {
    for (let i = 0; i < 3; i++) {
      const w = (34 - i * 8) * t.s, y = sy - (14 + i * 20) * t.s;
      ctx.fillStyle = 'hsl(' + (140 + t.hue) + ',42%,' + (24 + i * 6) + '%)';
      ctx.beginPath(); ctx.moveTo(sx - w / 2, y); ctx.lineTo(sx + w / 2, y); ctx.lineTo(sx, y - 30 * t.s); ctx.closePath(); ctx.fill();
    }
  } else {
    const cols = ['hsl(' + (118 + t.hue) + ',45%,30%)', 'hsl(' + (112 + t.hue) + ',50%,38%)', 'hsl(' + (104 + t.hue) + ',55%,47%)'];
    [[0, -34, 27], [-18, -20, 20], [18, -20, 20], [0, -18, 22]].forEach((c, i) => {
      ctx.fillStyle = cols[Math.min(i, 2)];
      ctx.beginPath(); ctx.arc(sx + c[0] * t.s, sy + c[1] * t.s, c[2] * t.s, 0, 6.283); ctx.fill();
    });
    ctx.fillStyle = 'rgba(255,255,220,0.20)';
    ctx.beginPath(); ctx.arc(sx - 9 * t.s, sy - 42 * t.s, 11 * t.s, 0, 6.283); ctx.fill();
  }
}
function drawHouse(h, sx, sy) {
  shadow(sx + 8, sy + h.h / 2, h.w * 0.55, 14);
  ctx.fillStyle = '#e8dcc4'; ctx.fillRect(sx - h.w / 2, sy - h.h / 2, h.w, h.h);
  ctx.fillStyle = '#d9c9a8'; ctx.fillRect(sx - h.w / 2, sy + h.h / 2 - 12, h.w, 12);
  ctx.fillStyle = h.roof;
  ctx.beginPath(); ctx.moveTo(sx - h.w / 2 - 12, sy - h.h / 2 + 6); ctx.lineTo(sx, sy - h.h / 2 - 42); ctx.lineTo(sx + h.w / 2 + 12, sy - h.h / 2 + 6); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.beginPath(); ctx.moveTo(sx, sy - h.h / 2 - 42); ctx.lineTo(sx + h.w / 2 + 12, sy - h.h / 2 + 6); ctx.lineTo(sx, sy - h.h / 2 + 6); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#5d4037'; rr2(sx - 13, sy + 6, 26, h.h / 2 - 6, 8); ctx.fill();
  ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.arc(sx + 7, sy + h.h / 4, 3, 0, 6.283); ctx.fill();
  for (const wx of [-h.w / 4 - 8, h.w / 4 - 8]) {
    ctx.fillStyle = dayLight() < 0.45 ? '#ffe29a' : '#9fd8ef';
    rr2(sx + wx, sy - 12, 22, 22, 4); ctx.fill();
    ctx.strokeStyle = '#8a6d4b'; ctx.lineWidth = 3; ctx.stroke();
  }
}
function drawCharacter(x, y, face, walk, colBody, colHead, scale, hurt) {
  const bob = Math.abs(Math.sin(walk)) * 3;
  shadow(x, y + 16 * scale, 17 * scale, 6 * scale);
  ctx.save(); ctx.translate(x, y - bob); ctx.scale(scale, scale);
  ctx.strokeStyle = '#33415c'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  const lp = Math.sin(walk) * 9;
  ctx.beginPath(); ctx.moveTo(-5, 8); ctx.lineTo(-5 + lp, 19); ctx.moveTo(5, 8); ctx.lineTo(5 - lp, 19); ctx.stroke();
  ctx.fillStyle = hurt ? '#ff8787' : colBody;
  rr2(-13, -14, 26, 26, 10); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.22)'; rr2(-13, -14, 26, 9, 8); ctx.fill();
  ctx.fillStyle = '#ef476f'; rr2(-11, -17, 22, 8, 4); ctx.fill();
  ctx.fillStyle = colHead; ctx.beginPath(); ctx.arc(0, -26, 13, 0, 6.283); ctx.fill();
  ctx.fillStyle = '#3b2f2f'; ctx.beginPath(); ctx.arc(0, -31, 13, Math.PI, 6.283); ctx.fill();
  ctx.fillRect(-13, -32, 26, 5);
  const ex = Math.cos(face) * 3.5, ey = Math.sin(face) * 2;
  ctx.fillStyle = '#22223b';
  ctx.beginPath(); ctx.arc(-4.5 + ex, -25 + ey, 2.1, 0, 6.283); ctx.arc(4.5 + ex, -25 + ey, 2.1, 0, 6.283); ctx.fill();
  ctx.restore();
}
function drawEnemy(e, sx, sy, now) {
  shadow(sx, sy + e.r * 0.8, e.r, e.r * 0.34);
  ctx.save(); ctx.translate(sx, sy);
  const wob = Math.sin(now * 6 + e.homeX) * 2;
  if (e.kind === 'slime') {
    ctx.fillStyle = e.flash > 0.4 ? '#ffffff' : e.col;
    ctx.beginPath(); ctx.ellipse(0, wob * 0.4, e.r, e.r * (0.78 + Math.sin(now * 7 + e.homeY) * 0.08), 0, Math.PI, 6.283); ctx.fill();
    ctx.fillRect(-e.r, wob * 0.4, e.r * 2, 3);
    ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.beginPath(); ctx.ellipse(-7, -11 + wob * 0.4, 7, 4, -0.5, 0, 6.283); ctx.fill();
    ctx.fillStyle = '#17301f'; ctx.beginPath(); ctx.arc(-6, -6, 2.6, 0, 6.283); ctx.arc(6, -6, 2.6, 0, 6.283); ctx.fill();
  } else if (e.kind === 'wolf') {
    const a = Math.atan2(player.y - e.y, player.x - e.x);
    ctx.rotate(a);
    ctx.fillStyle = e.flash > 0.4 ? '#fff' : e.col;
    ctx.beginPath(); ctx.ellipse(0, 0, 24, 13, 0, 0, 6.283); ctx.fill();
    ctx.beginPath(); ctx.arc(24, 0, 11, 0, 6.283); ctx.fill();
    ctx.beginPath(); ctx.moveTo(18, -9); ctx.lineTo(22, -19); ctx.lineTo(27, -8); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(18, 9); ctx.lineTo(22, 19); ctx.lineTo(27, 8); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = e.col; ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-22, 0); ctx.quadraticCurveTo(-36, Math.sin(now * 8) * 7, -44, -4); ctx.stroke();
    ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.arc(28, -4, 2.4, 0, 6.283); ctx.arc(28, 4, 2.4, 0, 6.283); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(33, -3); ctx.lineTo(38, 0); ctx.lineTo(33, 3); ctx.closePath(); ctx.fill();
  } else {
    ctx.fillStyle = e.flash > 0.4 ? '#fff' : e.col;
    rr2(-e.r, -e.r - 8 + wob, e.r * 2, e.r * 2 + 8, 14); ctx.fill();
    ctx.fillStyle = '#3c096c'; rr2(-e.r, -e.r - 8 + wob, e.r * 2, 16, 10); ctx.fill();
    ctx.fillStyle = '#e0aaff';
    for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(i * 15 - 6, -e.r - 6 + wob); ctx.lineTo(i * 15, -e.r - 26 + wob); ctx.lineTo(i * 15 + 6, -e.r - 6 + wob); ctx.closePath(); ctx.fill(); }
    ctx.fillStyle = '#ffea00'; ctx.beginPath(); ctx.arc(-9, -8 + wob, 4, 0, 6.283); ctx.arc(9, -8 + wob, 4, 0, 6.283); ctx.fill();
    ctx.strokeStyle = '#240046'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(0, 8 + wob, 9, 0.2, Math.PI - 0.2); ctx.stroke();
  }
  ctx.restore();
  if (e.hp < e.maxHp) {
    ctx.fillStyle = 'rgba(0,0,0,0.45)'; rr2(sx - 24, sy - e.r - 26, 48, 7, 3); ctx.fill();
    ctx.fillStyle = '#ff5964'; rr2(sx - 23, sy - e.r - 25, 46 * clamp(e.hp / e.maxHp, 0, 1), 5, 2); ctx.fill();
  }
}
function drawWorld(now) {
  const W = innerWidth, H = innerHeight;
  const shx = shake ? rr(-shake, shake) : 0, shy = shake ? rr(-shake, shake) : 0;
  const ox = W / 2 - cam.x + shx, oy = H / 2 - cam.y + shy;
  const dl = dayLight();
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, 'hsl(105,42%,' + (30 + dl * 14) + '%)');
  g.addColorStop(1, 'hsl(125,45%,' + (24 + dl * 12) + '%)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.save(); ctx.translate(ox, oy);
  ctx.fillStyle = 'rgba(46,94,52,0.35)'; ctx.beginPath(); ctx.arc(forest.x, forest.y, forest.r, 0, 6.283); ctx.fill();
  ctx.fillStyle = 'rgba(140,140,150,0.5)'; ctx.beginPath(); ctx.arc(mountain.x, mountain.y, mountain.r, 0, 6.283); ctx.fill();
  ctx.fillStyle = 'rgba(233,216,166,0.55)'; ctx.beginPath(); ctx.arc(village.x, village.y, 360, 0, 6.283); ctx.fill();
  ctx.strokeStyle = 'rgba(214,192,144,0.85)'; ctx.lineCap = 'round';
  const path = (pts, w) => { ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]); ctx.stroke(); };
  path([[village.x, village.y], [1250, 1500], [1700, 900], [1700, 380]], 34);
  path([[1250, 1500], [850, 900], [850, 520]], 28);
  path([[1700, 900], [2300, 700], [2780, 430]], 28);
  path([[1250, 1500], [1800, 1900], [2150, 2050]], 28);
  const lg = ctx.createRadialGradient(lake.x - 90, lake.y - 70, 60, lake.x, lake.y, lake.rx);
  lg.addColorStop(0, '#8fe3ff'); lg.addColorStop(0.65, '#38b6e3'); lg.addColorStop(1, '#1d7fb8');
  ctx.fillStyle = '#e6d7a8'; ctx.beginPath(); ctx.ellipse(lake.x, lake.y, lake.rx + 22, lake.ry + 18, 0, 0, 6.283); ctx.fill();
  ctx.fillStyle = lg; ctx.beginPath(); ctx.ellipse(lake.x, lake.y, lake.rx, lake.ry, 0, 0, 6.283); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 3;
  for (let i = 0; i < 7; i++) {
    const yy = lake.y - lake.ry * 0.6 + i * lake.ry * 0.2;
    ctx.beginPath();
    for (let x = -lake.rx * 0.7; x <= lake.rx * 0.7; x += 26) ctx.lineTo(lake.x + x, yy + Math.sin(now * 2 + x * 0.03 + i) * 4);
    ctx.stroke();
  }
  const vx0 = cam.x - W / 2 - 60, vx1 = cam.x + W / 2 + 60, vy0 = cam.y - H / 2 - 60, vy1 = cam.y + H / 2 + 60;
  ctx.strokeStyle = 'rgba(30,90,40,0.55)'; ctx.lineWidth = 2;
  ctx.beginPath();
  for (const t of grassTufts) { if (t.x < vx0 || t.x > vx1 || t.y < vy0 || t.y > vy1) continue; ctx.moveTo(t.x, t.y); ctx.lineTo(t.x + t.a * t.s, t.y - t.s); }
  ctx.stroke();
  for (const f of flowers) {
    if (f.x < vx0 || f.x > vx1 || f.y < vy0 || f.y > vy1) continue;
    ctx.fillStyle = f.c; ctx.beginPath(); ctx.arc(f.x, f.y, f.s, 0, 6.283); ctx.fill();
    ctx.fillStyle = '#fff3b0'; ctx.beginPath(); ctx.arc(f.x, f.y, f.s * 0.4, 0, 6.283); ctx.fill();
  }
  const ents = [];
  for (const t of trees) if (t.x > vx0 - 60 && t.x < vx1 + 60 && t.y > vy0 - 80 && t.y < vy1 + 60) ents.push({ y: t.y, f: () => drawTree(t, t.x, t.y) });
  for (const r of rocks) if (r.x > vx0 && r.x < vx1 && r.y > vy0 && r.y < vy1) ents.push({ y: r.y, f: () => {
    shadow(r.x + 5, r.y + 8, 24 * r.s, 8 * r.s);
    ctx.fillStyle = '#8d99ae'; ctx.beginPath();
    ctx.moveTo(r.x - 24 * r.s, r.y + 10 * r.s); ctx.lineTo(r.x - 12 * r.s, r.y - 20 * r.s); ctx.lineTo(r.x + 10 * r.s, r.y - 26 * r.s); ctx.lineTo(r.x + 25 * r.s, r.y + 8 * r.s); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#b8c4d4'; ctx.beginPath(); ctx.moveTo(r.x - 12 * r.s, r.y - 20 * r.s); ctx.lineTo(r.x + 10 * r.s, r.y - 26 * r.s); ctx.lineTo(r.x + 4 * r.s, r.y); ctx.closePath(); ctx.fill();
  } });
  for (const h of houses) ents.push({ y: h.y + h.h / 2, f: () => drawHouse(h, h.x, h.y) });
  for (const c of crystals) if (!c.got) ents.push({ y: c.y, f: () => {
    const bob = Math.sin(now * 2.4 + c.bob) * 7;
    const glow = ctx.createRadialGradient(c.x, c.y - 26 + bob, 4, c.x, c.y - 26 + bob, 74);
    glow.addColorStop(0, 'rgba(123,241,255,0.55)'); glow.addColorStop(1, 'rgba(123,241,255,0)');
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(c.x, c.y - 26 + bob, 74, 0, 6.283); ctx.fill();
    shadow(c.x, c.y + 8, 20, 6);
    ctx.save(); ctx.translate(c.x, c.y - 28 + bob); ctx.rotate(Math.sin(now * 1.6 + c.bob) * 0.16);
    ctx.fillStyle = '#48cae4'; ctx.beginPath(); ctx.moveTo(0, -34); ctx.lineTo(17, -4); ctx.lineTo(0, 30); ctx.lineTo(-17, -4); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#caf0f8'; ctx.beginPath(); ctx.moveTo(0, -34); ctx.lineTo(17, -4); ctx.lineTo(0, 6); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(-5, -16, 4, 0, 6.283); ctx.fill();
    ctx.restore();
    ctx.fillStyle = 'rgba(123,241,255,0.16)';
    ctx.beginPath(); ctx.moveTo(c.x - 9, c.y - 40 + bob); ctx.lineTo(c.x + 9, c.y - 40 + bob); ctx.lineTo(c.x + 26, c.y - 330); ctx.lineTo(c.x - 26, c.y - 330); ctx.closePath(); ctx.fill();
  } });
  ents.push({ y: elder.y, f: () => {
    drawCharacter(elder.x, elder.y, Math.PI / 2, 0, '#6d597a', '#f2c9a0', 1.05, false);
    ctx.font = 'bold 15px system-ui'; ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(0,0,0,0.45)'; rr2(elder.x - 52, elder.y - 86, 104, 24, 12); ctx.fill();
    ctx.fillStyle = '#ffe9a8'; ctx.fillText('Elder Mira', elder.x, elder.y - 69);
    if (quest.stage === 1) { const b = Math.sin(now * 4) * 5; ctx.fillStyle = '#ffd166'; ctx.font = 'bold 30px system-ui'; ctx.fillText('!', elder.x, elder.y - 96 + b); }
  } });
  for (const e of enemies) if (e.x > vx0 - 60 && e.x < vx1 + 60 && e.y > vy0 - 60 && e.y < vy1 + 60) ents.push({ y: e.y, f: () => drawEnemy(e, e.x, e.y, now) });
  ents.push({ y: player.y, f: () => {
    const p = player;
    drawCharacter(p.x, p.y, p.face, p.walk, '#277da1', '#f6c89f', 1.08, p.hurtCd > 0.25);
    const sa = p.face + (p.swing > 0 ? lerp(1.5, -1.5, 1 - p.swing) : 0.55);
    ctx.strokeStyle = '#e9ecef'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(p.x + Math.cos(sa) * 16, p.y - 8 + Math.sin(sa) * 16);
    ctx.lineTo(p.x + Math.cos(sa) * 52, p.y - 8 + Math.sin(sa) * 52); ctx.stroke();
    ctx.strokeStyle = '#8a5a3b'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(p.x + Math.cos(sa) * 8, p.y - 8 + Math.sin(sa) * 8);
    ctx.lineTo(p.x + Math.cos(sa) * 18, p.y - 8 + Math.sin(sa) * 18); ctx.stroke();
    if (p.swing > 0.35) {
      ctx.fillStyle = 'rgba(190,240,255,' + (p.swing - 0.35) * 0.5 + ')';
      ctx.beginPath(); ctx.moveTo(p.x, p.y - 8);
      ctx.arc(p.x, p.y - 8, 86, p.face - 1.1, p.face + 1.1); ctx.closePath(); ctx.fill();
    }
  } });
  ents.sort((a, b) => a.y - b.y);
  for (const e of ents) e.f();
  for (const pt of particles) { ctx.globalAlpha = 1 - pt.t / pt.life; ctx.fillStyle = pt.col; ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.s, 0, 6.283); ctx.fill(); }
  ctx.globalAlpha = 1;
  ctx.font = 'bold 17px system-ui'; ctx.textAlign = 'center';
  for (const f of floaters) { ctx.globalAlpha = 1 - f.t / 1.25; ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillText(f.text, f.x + 2, f.y + 2); ctx.fillStyle = f.col; ctx.fillText(f.text, f.x, f.y); }
  ctx.globalAlpha = 1;
  for (const c of clouds) {
    if (c.x < vx0 - 260 || c.x > vx1 + 260 || c.y < vy0 - 160 || c.y > vy1 + 160) continue;
    ctx.fillStyle = 'rgba(0,0,0,' + c.a + ')';
    ctx.beginPath(); ctx.ellipse(c.x, c.y, c.s, c.s * 0.36, 0, 0, 6.283); ctx.fill();
    ctx.beginPath(); ctx.ellipse(c.x + c.s * 0.4, c.y + 14, c.s * 0.6, c.s * 0.28, 0, 0, 6.283); ctx.fill();
  }
  ctx.restore();
  if (dl < 0.92) { ctx.fillStyle = 'rgba(10,16,52,' + (0.92 - dl) * 0.52 + ')'; ctx.fillRect(0, 0, W, H); }
  const vg = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.42, W / 2, H / 2, Math.max(W, H) * 0.78);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(4,10,24,0.34)');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
  if (player.hurtCd > 0.3) { ctx.fillStyle = 'rgba(255,40,40,0.13)'; ctx.fillRect(0, 0, W, H); }
}
function panel(x, y, w, h, a) {
  ctx.fillStyle = 'rgba(10,18,34,' + (a || 0.66) + ')'; rr2(x, y, w, h, 16); ctx.fill();
  ctx.strokeStyle = 'rgba(160,220,255,0.35)'; ctx.lineWidth = 1.5; ctx.stroke();
}
function bar(x, y, w, h, frac, col, label) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)'; rr2(x, y, w, h, h / 2); ctx.fill();
  ctx.fillStyle = col; if (frac > 0.01) { rr2(x + 2, y + 2, (w - 4) * clamp(frac, 0, 1), h - 4, (h - 4) / 2); ctx.fill(); }
  ctx.font = 'bold 12px system-ui'; ctx.textAlign = 'left'; ctx.fillStyle = '#fff';
  ctx.fillText(label, x + 10, y + h - 5);
}
function questText() {
  if (quest.stage === 0) return 'Collect the 5 Sky Crystals  (' + quest.got + ' / ' + quest.need + ')';
  if (quest.stage === 1) return 'Return the crystals to Elder Mira in the village';
  return 'Quest complete!';
}
function objectivePos() {
  if (quest.stage === 1) return elder;
  let best = null, bd = 1e18;
  for (const c of crystals) if (!c.got) { const d = dist2(player.x, player.y, c.x, c.y); if (d < bd) { bd = d; best = c; } }
  return best;
}
function drawHUD(now) {
  const W = innerWidth;
  panel(16, 16, 252, 86);
  bar(30, 30, 224, 20, player.hp / player.maxHp, '#ff5964', 'HP  ' + Math.ceil(player.hp) + ' / ' + player.maxHp);
  bar(30, 58, 224, 16, player.st / 100, '#ffd166', 'STAMINA  (Shift = dash)');
  ctx.font = 'bold 13px system-ui'; ctx.fillStyle = '#cfe8ff'; ctx.textAlign = 'left';
  ctx.fillText('Defeated: ' + kills + '    Time: ' + Math.floor(elapsed / 60) + ':' + String(Math.floor(elapsed % 60)).padStart(2, '0'), 30, 94);
  const qw = Math.min(430, W - 32);
  panel(W / 2 - qw / 2, 16, qw, 58);
  ctx.textAlign = 'center'; ctx.fillStyle = '#ffd166'; ctx.font = 'bold 13px system-ui';
  ctx.fillText('◆  QUEST', W / 2, 38);
  ctx.fillStyle = '#ffffff'; ctx.font = 'bold 16px system-ui';
  ctx.fillText(questText(), W / 2, 60);
  const ob = objectivePos();
  if (ob && state === 'playing') {
    const d = Math.hypot(ob.x - player.x, ob.y - player.y);
    if (d > 130) {
      const a = Math.atan2(ob.y - player.y, ob.x - player.x);
      const ax = W / 2 + Math.cos(a) * 92, ay = 118 + Math.sin(a) * 34;
      ctx.save(); ctx.translate(ax, ay); ctx.rotate(a);
      ctx.fillStyle = '#7bf1ff'; ctx.beginPath(); ctx.moveTo(16, 0); ctx.lineTo(-10, -9); ctx.lineTo(-4, 0); ctx.lineTo(-10, 9); ctx.closePath(); ctx.fill();
      ctx.restore();
      ctx.font = 'bold 13px system-ui'; ctx.fillStyle = '#dff6ff'; ctx.textAlign = 'center';
      ctx.fillText(Math.round(d / 10) + 'm', ax, ay + 26);
    }
  }
  const mw = 196, mh = mw * WORLD.h / WORLD.w, mx = W - mw - 16, my = 16;
  panel(mx - 8, my - 8, mw + 16, mh + 16, 0.72);
  ctx.fillStyle = '#2d6a4f'; rr2(mx, my, mw, mh, 10); ctx.fill();
  ctx.fillStyle = '#1b4332'; ctx.beginPath(); ctx.arc(mx + forest.x / WORLD.w * mw, my + forest.y / WORLD.h * mh, forest.r / WORLD.w * mw, 0, 6.283); ctx.fill();
  ctx.fillStyle = '#868e96'; ctx.beginPath(); ctx.arc(mx + mountain.x / WORLD.w * mw, my + mountain.y / WORLD.h * mh, mountain.r / WORLD.w * mw, 0, 6.283); ctx.fill();
  ctx.fillStyle = '#38b6e3'; ctx.beginPath(); ctx.ellipse(mx + lake.x / WORLD.w * mw, my + lake.y / WORLD.h * mh, lake.rx / WORLD.w * mw, lake.ry / WORLD.h * mh, 0, 0, 6.283); ctx.fill();
  ctx.fillStyle = '#e9d8a6'; ctx.beginPath(); ctx.arc(mx + village.x / WORLD.w * mw, my + village.y / WORLD.h * mh, 9, 0, 6.283); ctx.fill();
  for (const c of crystals) if (!c.got) {
    ctx.fillStyle = '#7bf1ff'; const cx = mx + c.x / WORLD.w * mw, cy = my + c.y / WORLD.h * mh;
    const s = 5 + Math.sin(now * 4 + c.bob) * 1.6;
    ctx.beginPath(); ctx.moveTo(cx, cy - s); ctx.lineTo(cx + s * 0.7, cy); ctx.lineTo(cx, cy + s); ctx.lineTo(cx - s * 0.7, cy); ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#ffe9a8'; ctx.beginPath(); ctx.arc(mx + elder.x / WORLD.w * mw, my + elder.y / WORLD.h * mh, 4, 0, 6.283); ctx.fill();
  ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#277da1'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(mx + player.x / WORLD.w * mw, my + player.y / WORLD.h * mh, 5.5, 0, 6.283); ctx.fill(); ctx.stroke();
  ctx.font = 'bold 11px system-ui'; ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.textAlign = 'left';
  ctx.fillText('CRYSTAL VALE', mx + 4, my + mh - 6);
  const dl = dayLight();
  ctx.font = '15px system-ui'; ctx.textAlign = 'right'; ctx.fillStyle = '#fff';
  ctx.fillText(dl > 0.55 ? '☀ Day' : dl > 0.3 ? '🌇 Dusk' : '🌙 Night', W - 24, my + mh + 34);
  if (touch.id !== null) {
    ctx.fillStyle = 'rgba(255,255,255,0.14)'; ctx.beginPath(); ctx.arc(touch.sx, touch.sy, 58, 0, 6.283); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.4)'; ctx.beginPath(); ctx.arc(touch.sx + touch.dx * 42, touch.sy + touch.dy * 42, 26, 0, 6.283); ctx.fill();
  }
  ctx.font = '13px system-ui'; ctx.textAlign = 'left'; ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.fillText('WASD move · Mouse aim · Click attack · Shift dash · P pause · R restart', 18, innerHeight - 16);
}
function bigButton(cx, y, w, label, fn) {
  const b = { x: cx - w / 2, y, w, h: 56, fn };
  buttons.push(b);
  const hov = mouse.x >= b.x && mouse.x <= b.x + w && mouse.y >= y && mouse.y <= y + 56;
  const g = ctx.createLinearGradient(b.x, y, b.x, y + 56);
  g.addColorStop(0, hov ? '#3ecf8e' : '#2fbf71'); g.addColorStop(1, hov ? '#1f9d63' : '#178a52');
  ctx.fillStyle = g; rr2(b.x, y, w, 56, 28); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.font = 'bold 22px system-ui'; ctx.textAlign = 'center';
  ctx.fillText(label, cx, y + 37);
}
function drawScreens(now) {
  const W = innerWidth, H = innerHeight;
  buttons.length = 0;
  if (state === 'playing') return;
  ctx.fillStyle = state === 'menu' ? 'rgba(6,12,28,0.42)' : 'rgba(6,12,28,0.62)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  if (state === 'menu') {
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 4;
    ctx.fillStyle = '#ffffff'; ctx.font = '900 ' + Math.min(84, W * 0.11) + 'px system-ui';
    ctx.fillText('CRYSTAL VALE', W / 2, H * 0.30);
    ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
    ctx.fillStyle = '#a5f3fc'; ctx.font = 'bold ' + Math.min(24, W * 0.035) + 'px system-ui';
    ctx.fillText('An open-world quest across forest, lake, village and peaks', W / 2, H * 0.30 + 44);
    ctx.restore();
    panel(W / 2 - 330, H * 0.30 + 66, 660, 118, 0.62);
    ctx.fillStyle = '#eaf6ff'; ctx.font = '17px system-ui';
    ctx.fillText('Elder Mira asks you to recover the 5 Sky Crystals scattered across the vale.', W / 2, H * 0.30 + 100);
    ctx.fillText('Fight slimes, wolves and the crystal guardian. Then bring them home.', W / 2, H * 0.30 + 128);
    ctx.fillStyle = '#ffd166'; ctx.font = 'bold 16px system-ui';
    ctx.fillText('WASD / Arrows — move      Mouse — aim      Click — attack      Shift — dash', W / 2, H * 0.30 + 160);
    bigButton(W / 2, H * 0.30 + 212, 300, '▶  Start Adventure', startGame);
    ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.font = '14px system-ui';
    ctx.fillText('Touch supported: left thumbstick + tap right side to attack', W / 2, H * 0.30 + 300);
  } else if (state === 'paused') {
    ctx.fillStyle = '#fff'; ctx.font = '900 56px system-ui'; ctx.fillText('PAUSED', W / 2, H * 0.38);
    bigButton(W / 2, H * 0.38 + 40, 300, '▶  Resume', () => { state = 'playing'; });
    bigButton(W / 2, H * 0.38 + 116, 300, '↻  Restart', startGame);
  } else if (state === 'won') {
    ctx.fillStyle = '#ffd166'; ctx.font = '900 ' + Math.min(72, W * 0.1) + 'px system-ui';
    ctx.fillText('★ QUEST COMPLETE ★', W / 2, H * 0.34);
    ctx.fillStyle = '#fff'; ctx.font = '21px system-ui';
    ctx.fillText('The vale shines again.  Time ' + Math.floor(elapsed / 60) + ':' + String(Math.floor(elapsed % 60)).padStart(2, '0') + '   ·   Defeated ' + kills + '   ·   HP left ' + Math.ceil(player.hp), W / 2, H * 0.34 + 48);
    bigButton(W / 2, H * 0.34 + 84, 320, '↻  Play Again', startGame);
  } else if (state === 'dead') {
    ctx.fillStyle = '#ff8787'; ctx.font = '900 ' + Math.min(72, W * 0.1) + 'px system-ui';
    ctx.fillText('YOU FELL IN THE VALE', W / 2, H * 0.34);
    ctx.fillStyle = '#fff'; ctx.font = '21px system-ui';
    ctx.fillText('Crystals found ' + quest.got + ' / ' + quest.need + '   ·   Defeated ' + kills, W / 2, H * 0.34 + 48);
    bigButton(W / 2, H * 0.34 + 84, 320, '↻  Try Again', startGame);
  }
}
let last = performance.now();
function frame(nowMs) {
  const now = nowMs / 1000;
  const dt = Math.min(0.033, (nowMs - last) / 1000 || 0.016);
  last = nowMs;
  update(dt);
  drawWorld(now);
  if (state !== 'menu') drawHUD(now);
  drawScreens(now);
  requestAnimationFrame(frame);
}
(function () {
  try {
    const q = new URLSearchParams(location.search).get('shot');
    if (q === 'play') { state = 'playing'; player.x = 1500; player.y = 1050; cam.x = player.x; cam.y = player.y; quest.got = 2; crystals[0].got = true; crystals[4].got = true; elapsed = 154; kills = 6; }
    if (q === 'end') { state = 'won'; quest.got = 5; quest.stage = 2; elapsed = 412; kills = 14; player.x = elder.x; player.y = elder.y + 70; cam.x = player.x; cam.y = player.y; }
    if (q === 'lake') { state = 'playing'; player.x = 1980; player.y = 1520; cam.x = player.x; cam.y = player.y; quest.got = 3; elapsed = 260; kills = 9; }
  } catch (e) {}
})();
requestAnimationFrame(frame);
