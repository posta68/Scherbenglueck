/* Scherbenglück: Ablauf, Bewegung und Eingabe */
(function () {
  'use strict';
  const V = window.Vase, { VW, VH, GLUES, GLUE_KEYS, rand, shuffle } = V, { ell } = window.Shapes, S = window.Sound;
  const $ = q => document.querySelector(q), $$ = q => [...document.querySelectorAll(q)];
  const canvas = $('#scene'), g = canvas.getContext('2d');
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const POTS = [['#ff4fa0', 'Pink'], ['#ff7a1a', 'Orange'], ['#ffd21f', 'Gelb'], ['#8edb12', 'Limette'], ['#12c9c0', 'Türkis'], ['#2f7bff', 'Blau'], ['#8b4dff', 'Violett'], ['#f0304a', 'Rot']];
  const BANDS = 6;

  const L = { W: 1280, H: 720 };            // Raummaße, siehe layout()
  const cam = { x: 0, y: 0, k: 1 };
  let dpr = 1, unit = 1, bg = null, T = 0;
  let tweens = [], parts = [], G = null, pointer = { x: 640, y: 420 }, hover = null, kbd = null;
  const flip = new Raccoon('Flip', -1), disco = new Raccoon('Disco', 1), crew = [flip, disco];

  /* ---------- Zeit ---------- */
  const ease = { io: t => t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2, out: t => 1 - Math.pow(1 - t, 3), lin: t => t, back: t => 1 + 2.7 * Math.pow(t - 1, 3) + 1.7 * Math.pow(t - 1, 2) };
  const tween = (ms, fn, e) => new Promise(res => tweens.push({ t: 0, ms, fn, e: e || ease.io, res }));
  const wait = ms => tween(ms, () => { });
  const lerp = (a, b, t) => a + (b - a) * t;

  /* ---------- Raumaufteilung ---------- */
  function layout() {
    const r = canvas.getBoundingClientRect(); if (!r.width || !r.height) return;
    const asp = r.width / r.height;
    if (asp >= 1.25) { L.H = 720; L.W = 720 * Math.min(asp, 2.6); if (asp > 2.6) L.H = L.W / asp; }
    else if (asp <= 0.8) { L.W = 720; L.H = 720 / asp; } else { L.W = 900; L.H = 900 / asp; }
    const tall = asp < 1.25, { W, H } = L;
    L.cx = W / 2; L.VS = tall ? Math.min(1.25, Math.max(1, H / 940)) : H / 720;
    L.floorTop = tall ? H * 0.43 : H * 0.49; L.baseY = tall ? H * 0.575 : H * 0.72;
    L.top = L.baseY - VH * L.VS; L.RS = L.VS * 1.06;
    L.winR = Math.min(L.floorTop * 0.42, 178 * L.VS, W * 0.27); L.winY = L.floorTop - L.winR - 36;
    L.desk = { x: Math.min(W * 0.2, 300), y: L.floorTop + 8 };
    L.lamp = { x: W > 1050 ? W - 345 : W - 52, y: L.floorTop + 42 };
    // Ablageplätze auf dem Boden, um Podium und Waschbären herum
    L.zones = [[L.cx - 262 * L.VS, L.cx + 262 * L.VS, L.baseY + 112 * L.VS], [L.lamp.x - 70, L.lamp.x + 70, L.lamp.y + 60]];
    if (W > 1050) L.zones.push([W - 325, W, L.floorTop + 165]);
    const px = 122 * L.VS, py = 112 * L.VS, x0 = 86 * L.VS, y1 = H - 80 * L.VS, y0 = Math.max(L.floorTop + 66, L.baseY - 130 * L.VS), slots = [];
    const nx = Math.max(2, Math.floor((W - 2 * x0) / px)), ny = Math.max(2, Math.round((y1 - y0) / py));
    for (let i = 0; i <= nx; i++) for (let k = 0; k <= ny; k++) {
      const x = x0 + (W - 2 * x0) * i / nx, y = y0 + (y1 - y0) * k / ny;
      if (blocked(x, y)) continue;
      slots.push({ x, y });
    }
    L.slots = slots; L.area = [x0, y0, W - x0, y1];
    dpr = Math.min(window.devicePixelRatio || 1, 2); unit = r.width / W;
    canvas.width = Math.round(r.width * dpr); canvas.height = Math.round(r.height * dpr);
    bg = V.canvas(canvas.width, canvas.height); const b = bg.getContext('2d'); b.scale(unit * dpr, unit * dpr); Room.drawStatic(b, L);
    if (!G) return;
    placeSlots();
    G.shards.forEach(s => { if (s.state === 'floor') { const q = G.slots[s.slot]; s.x = q.x; s.y = q.y; } else if (s.state === 'placed') Object.assign(s, home(s)); });
    crew.forEach(r => { r.scale = L.RS; if (!r.air && !r.busy) Object.assign(r, base(r)); });
    if (!G.zoomed) { cam.x = W / 2; cam.y = H / 2; cam.k = 1; }
  }
  const blocked = (x, y) => L.zones.some(([l, r, b]) => x > l && x < r && y < b);
  // Plätze so wählen, dass sie möglichst weit auseinander liegen
  function placeSlots() {
    const pool = L.slots.slice(), out = [], n = G.shards.length; if (!pool.length) return;
    let cur = pool.splice(G.seed % pool.length, 1)[0]; out.push(cur);
    while (out.length < n && pool.length) {
      let best = 0, bd = -1; pool.forEach((p, i) => { const d = Math.min(...out.map(o => Math.hypot(o.x - p.x, (o.y - p.y) * 1.1))); if (d > bd) { bd = d; best = i; } });
      out.push(pool.splice(best, 1)[0]);
    }
    // danach sanft auseinanderschieben, damit sich nichts überdeckt
    const want = 158 * L.VS, [ax, ay, bx, by] = L.area, pts = out.map(p => ({ ...p }));
    for (let n = 0; n < 160; n++) {
      pts.forEach((p, i) => pts.forEach((q, k) => { if (k <= i) return; let dx = q.x - p.x, dy = q.y - p.y; const d = Math.hypot(dx, dy) || 1; if (d < want) { const f = (want - d) / d * 0.22; dx *= f; dy *= f; p.x -= dx; p.y -= dy; q.x += dx; q.y += dy; } }));
      pts.forEach(p => {
        p.x = Math.max(ax, Math.min(bx, p.x)); p.y = Math.max(ay, Math.min(by, p.y));
        L.zones.forEach(([l, r, b]) => { if (p.x > l && p.x < r && p.y < b) { const m = Math.min(p.x - l > 0 && l > ax ? p.x - l : 1e9, r < bx ? r - p.x : 1e9, b - p.y); if (m === b - p.y) p.y = b; else if (m === p.x - l) p.x = l; else p.x = r; } });
      });
    }
    G.slots = pts;
  }
  const home = s => ({ x: L.cx + s.cx * L.VS, y: L.top + s.cy * L.VS });
  const base = r => ({ x: L.cx + r.side * 168 * L.VS, y: L.baseY + 62 * L.VS, z: 0 });
  const toWorld = p => ({ x: L.cx + p[0] * L.VS, y: L.top + p[1] * L.VS });

  /* ---------- Anzeige ---------- */
  const say = t => { $('#msg').textContent = t; };
  function phase(p) { document.body.dataset.phase = p; requestAnimationFrame(layout); }
  function meter() {
    const n = G.stage === 'paint' ? BANDS : G.shards.length, k = G.stage === 'paint' ? G.bands.length : G.shards.filter(s => s.state === 'placed').length;
    $('#meter').innerHTML = Array.from({ length: n }, (_, i) => `<i class="${i < k ? 'on' : ''}"></i>`).join('');
  }
  const setGlue = on => $$('.glue').forEach(b => { b.classList.toggle('ready', on); b.classList.remove('hint'); });

  /* ---------- Teilchen ---------- */
  const COL = ['#ff5fa8', '#ff8a1f', '#ffd21f', '#b6ee1c', '#1fc0ee', '#ffffff'];
  function burst(x, y, n, o) {
    o = o || {};
    for (let i = 0; i < n; i++) { const a = Math.random() * 7, v = rand(0.3, 1) * (o.v || 190); parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (o.up || 0), g: o.g || 0, r: rand(4, 13) * (o.s || 1), t: 0, life: rand(0.5, 1.2) * (o.life || 1), c: o.c || COL[Math.random() * COL.length | 0], k: o.k || 'star', a: Math.random() * 6 }); }
  }

  /* ---------- Bewegung der Waschbären ---------- */
  async function walkTo(r, x, y) {
    r.air = false; r.follow = null;
    if (r.z > 0) { const z = r.z; await tween(220, k => { r.z = z * (1 - k); }); r.z = 0; }
    const legs = [], low = L.baseY + 78 * L.VS;
    if ((r.x - L.cx) * (x - L.cx) < 0 && Math.min(r.y, y) < low) legs.push([L.cx + Math.sign(r.x - L.cx) * 90 * L.VS, Math.max(low, r.y)], [L.cx - Math.sign(r.x - L.cx) * 90 * L.VS, Math.max(low, y)]);
    legs.push([x, y]);
    for (const [tx, ty] of legs) {
      const sx = r.x, sy = r.y, d = Math.hypot(tx - sx, ty - sy); if (d < 4) continue;
      if (Math.abs(tx - sx) > 6) r.dir = Math.sign(tx - sx);
      let last = 0; r.moving = 1;
      await tween(d / (560 * L.VS) * 1000 + 60, k => { r.x = lerp(sx, tx, k); r.y = lerp(sy, ty, k); r.walk += (k - last) * d / (17 * L.VS); if ((r.walk / Math.PI | 0) !== r.stepN) { r.stepN = r.walk / Math.PI | 0; S.step(); } last = k; }, ease.lin);
    }
    r.moving = 0;
  }
  async function goHome(r) { r.reach = null; r.tool = null; r.busy = true; const b = base(r); await walkTo(r, b.x, b.y); r.dir = -r.side; r.busy = false; }

  // Waschbär schwebt auf seiner Scheibe neben einem Punkt
  function hoverAt(r, side, fn) {
    r.air = true; r.follow = () => { const p = fn(); return { x: p.x + side * p.off, y: L.baseY + 14, z: Math.max(8, L.baseY + 14 - p.y - 66 * L.RS), dir: -side }; };
  }
  const holdScale = s => Math.max(26, Math.min(s.cx - s.box[0], s.box[2] - s.cx) * 0.75) * L.VS;
  function grip(r, s, side) {
    r.reach = () => { const w = holdScale(s); return [{ x: s.x + side * w * 0.8, y: s.y + 18 * L.VS }, { x: s.x + side * w, y: s.y - 12 * L.VS }]; };
  }

  async function fetchShard(r, s) {
    r.busy = true; r.mood = 'ok';
    const side = r.x < s.x ? -1 : 1, off = 34 * L.VS;
    let tx = s.x + side * off; tx = Math.max(40, Math.min(L.W - 40, tx));
    await walkTo(r, tx, s.y + 26 * L.VS);
    r.dir = Math.sign(s.x - r.x) || 1; grip(r, s, Math.sign(r.x - s.x) || 1);
    await tween(170, k => { r.crouch = k; }); S.pick(); s.state = 'carried'; s.by = r;
    const ox = s.x - r.x, oy = s.y - r.y, rot = s.rot;
    s.carry = { ox, oy };
    await tween(230, k => { r.crouch = 1 - k; s.carry.ox = lerp(ox, r.dir * 30 * L.VS, k); s.carry.oy = lerp(oy, -62 * L.VS, k); s.rot = rot * (1 - k); });
    const slot = r.side, station = L.cx + slot * 190 * L.VS;
    r.reach = () => { const w = holdScale(s); return [{ x: s.x - w * 0.8, y: s.y + 12 * L.VS }, { x: s.x + w * 0.8, y: s.y + 12 * L.VS }]; };
    s.follow = true;
    await walkTo(r, station, L.baseY + 40 * L.VS);
    s.follow = false; s.state = 'held'; r.dir = -slot; s.side = slot;
    grip(r, s, slot);
    const w = holdScale(s), hx = L.cx + slot * (G.placed ? 118 * L.VS + w * 0.9 : 26 * L.VS + w * 1.25), hy = G.placed ? Math.max(home(s).y, L.top + 90 * L.VS) : L.top + 185 * L.VS;
    hoverAt(r, slot, () => ({ x: s.x, y: s.y, off: holdScale(s) + 44 * L.RS }));
    const p = { x: s.x, y: s.y };
    await tween(420, k => { s.x = lerp(p.x, hx, k); s.y = lerp(p.y, hy, k); });
    r.busy = false;
  }
  // Passt nicht: Die Scherbe schwebt in einer Blase zurück
  async function sendBack(s, r) {
    if (r) { r.reach = null; }
    s.state = 'air'; s.bubble = 0; const p = { x: s.x, y: s.y }, q = G.slots[s.slot], rot = s.floorRot;
    await tween(850, k => { s.bubble = Math.min(1, k * 6); s.x = lerp(p.x, q.x, k); s.y = lerp(p.y, q.y, k) - Math.sin(k * Math.PI) * 70; s.rot = rot * k; });
    burst(s.x, s.y, 7, { c: '#ffffff', v: 90, s: 0.7 }); s.bubble = 0; s.state = 'floor'; s.by = null;
  }

  /* ---------- Spielbeginn ---------- */
  const tex = V.oldTexture();
  function newGame(count) {
    tweens = []; parts = [];
    G = Object.assign(V.breakVase(count), { count, stage: 'title', picks: [], placed: 0, busy: false, seed: Math.random() * 1000 | 0, bands: [], queue: [], seam: 1, whole: true, spin: 0, magic: 0, holo: 0, zoomed: false });
    G.shards.forEach((s, i) => { V.makeSprites(s, tex); s.slot = i; s.state = 'intact'; s.rot = 0; s.floorRot = rand(-0.42, 0.42); s.bubble = 0; });
    shuffle(G.shards.map(s => s.slot)).forEach((n, i) => { G.shards[i].slot = n; });
    crew.forEach(r => Object.assign(r, { mood: 'ok', air: false, z: 0, tool: null, reach: null, follow: null, busy: false, moving: 0, crouch: 0, hop: 0, tilt: 0, dir: -r.side }));
    hover = kbd = null; cam.k = 1; $('#p-paint').style.visibility = ''; setGlue(false); $('#meter').innerHTML = '';
    layout(); crew.forEach(r => Object.assign(r, base(r)));
  }
  function title() { newGame(9); phase('title'); say('Zwei Waschbären, drei Kleber, eine Vase. In wie viele Scherben soll sie zerbrechen?'); }

  async function start(count) {
    newGame(count); G.stage = 'intro'; phase('play'); G.busy = true; say('Vorsicht, Disco, die Vase …');
    await wait(60);
    disco.tilt = 0; await tween(380, k => { disco.tilt = -0.22 * Math.sin(k * Math.PI); disco.x = base(disco).x - 34 * Math.sin(k * Math.PI); });
    if (!calm) await tween(620, k => { G.wobble = Math.sin(k * 19) * 0.09 * (0.3 + k); });
    G.wobble = 0; G.whole = false; S.crash(); crew.forEach(r => { r.mood = 'shock'; });
    burst(L.cx, L.top + 190 * L.VS, 42, { v: 420, c: '#e9d6ff' }); burst(L.cx, L.top + 190 * L.VS, 18, { v: 380, c: '#ffd766' });
    crew.forEach(r => { tween(420, k => { r.hop = Math.sin(k * Math.PI) * 34; }); });
    await Promise.all(G.shards.map(async (s, i) => {
      s.state = 'air'; const p = home(s), q = G.slots[s.slot]; Object.assign(s, p); const full = s.floorRot + (Math.random() < 0.5 ? -1 : 1) * Math.PI * 2;
      await tween(760 + i * 40, k => { s.x = lerp(p.x, q.x, k); s.y = lerp(p.y, q.y, k * k) - Math.sin(k * Math.PI) * 90; s.rot = calm ? s.floorRot : full * k; }, ease.lin);
      s.rot = s.floorRot; s.state = 'floor'; S.step();
    }));
    await wait(350); crew.forEach(r => { r.mood = 'sad'; }); say('Oje. Aber alle Teile sind noch da. Sucht zwei Scherben, deren Bruchkanten zusammenpassen.');
    tween(700, k => { G.holo = k; });
    G.stage = 'pick'; G.busy = false; meter();
    await wait(1400); crew.forEach(r => { if (r.mood === 'sad') r.mood = 'ok'; });
  }

  /* ---------- Scherben wählen ---------- */
  const shared = (s, other) => G.edges.filter(e => !e.glued && (e.a === s.id || e.b === s.id) && (other ? e.a === other.id || e.b === other.id : G.shards[e.a === s.id ? e.b : e.a].state === 'placed'));

  async function pick(s) {
    if (!G || G.stage !== 'pick' || G.busy) return;
    if (s.state === 'held' && !G.placed && G.picks.length === 1 && !G.picks[0].r.busy) { // zurücklegen
      const p = G.picks.pop(); say('Zurückgelegt. Welche Scherbe nehmen wir stattdessen?'); sendBack(s, p.r); goHome(p.r); return;
    }
    if (s.state !== 'floor' || G.picks.some(p => p.s === s)) return;
    G.tip = null; const need = G.placed ? 1 : 2; if (G.picks.length >= need) return;
    let r;
    if (G.picks.length) r = crew.find(q => q !== G.picks[0].r);
    else if (G.placed && Math.abs(s.cx) > 12) r = s.cx < 0 ? flip : disco;
    else r = Math.abs(flip.x - s.x) < Math.abs(disco.x - s.x) ? flip : disco;
    const p = { s, r }; G.picks.push(p); S.pick();
    say(G.picks.length < need ? `${r.name} holt sie. Welche zweite Scherbe passt dazu?` : `${r.name} ist unterwegs …`);
    p.done = fetchShard(r, s);
    if (G.picks.length === need) { G.busy = true; await Promise.all(G.picks.map(q => q.done)); await compare(); }
  }

  async function compare() {
    const [A, B] = G.picks, last = B || A, edges = B ? shared(A.s, B.s) : shared(A.s);
    if (!edges.length) {
      const ps = [A, B].filter(Boolean).map(p => ({ s: p.s, x: p.s.x }));
      if (!calm) await tween(520, k => ps.forEach(p => { p.s.x = p.x + Math.sin(k * 22) * 8 * (1 - k); }));
      S.no(); crew.forEach(r => { r.mood = 'sad'; });
      say(B ? 'Die Kanten passen nicht zusammen. Welche andere Scherbe könnte passen?' : 'Diese Scherbe hat hier noch keinen Nachbarn. Sucht eine, die direkt anschließt.');
      G.picks.pop(); await Promise.all([sendBack(last.s, last.r), goHome(last.r)]);
      crew.forEach(r => { r.mood = 'ok'; }); G.busy = false; return;
    }
    // Passt! In die richtige Lage bringen, mit Spalt für den Kleber
    G.stage = 'glue'; S.snap(); crew.forEach(r => { r.mood = 'happy'; }); say('Das passt! Schaut euch die Bruchkante genau an.');
    const mid = edges.reduce((m, e) => [m[0] + e.mx / edges.length, m[1] + e.my / edges.length], [0, 0]);
    const gap = 15 * L.VS, moves = [];
    const place = (s, amt) => { let dx = s.cx - mid[0], dy = s.cy - mid[1]; const d = Math.hypot(dx, dy) || 1; const h = home(s); moves.push({ s, x0: s.x, y0: s.y, x: h.x + dx / d * gap * amt, y: h.y + dy / d * gap * amt }); };
    if (B) { place(A.s, 0.6); place(B.s, 0.6); } else place(A.s, 1.15);
    const holder = A.r, gluer = crew.find(r => r !== holder);
    let side = holder.side; if (B) side = A.s.cx <= B.s.cx ? -1 : 1; if (B && Math.abs(A.s.cx - B.s.cx) < 14) side = holder.side;
    grip(holder, A.s, side);
    hoverAt(holder, side, () => ({ x: A.s.x, y: A.s.y, off: holdScale(A.s) + 44 * L.RS }));
    gluer.reach = null; if (B) { B.s.by = null; }
    gluer.busy = true; const gs = -side;
    hoverAt(gluer, gs, () => ({ x: L.cx, y: toWorld([0, mid[1]]).y, off: 168 * L.VS }));
    zoom(1.3, L.cx, lerp(L.top + 170 * L.VS, toWorld(mid).y, 0.35));
    await tween(620, k => moves.forEach(m => { m.s.x = lerp(m.x0, m.x, k); m.s.y = lerp(m.y0, m.y, k); }));
    G.join = { edges, types: GLUE_KEYS.filter(k => edges.some(e => e.glue === k)), holder, gluer, gs, shards: B ? [A.s, B.s] : [A.s] };
    shuffle(G.join.types); askGlue();
  }
  function askGlue() {
    const J = G.join; J.now = J.edges.filter(e => e.glue === J.types[0]); G.busy = false; setGlue(true);
    say(J.asked ? 'Hält! Die nächste Kante leuchtet. Welcher Kleber passt hier?' : 'Passt! Welcher Kleber gehört auf die leuchtende Kante?'); J.asked = true;
  }
  function zoom(k, x, y) {
    if (calm) k = 1; G.zoomed = k !== 1; const a = { ...cam };
    // Ausschnitt innerhalb des Raumes halten
    x = Math.max(L.W / 2 / k, Math.min(L.W - L.W / 2 / k, x)); y = Math.max(L.H / 2 / k, Math.min(L.H - L.H / 2 / k, y));
    return tween(650, t => { cam.x = lerp(a.x, x, t); cam.y = lerp(a.y, y, t); cam.k = lerp(a.k, k, t); });
  }
  // Punkt auf einer Bruchkante, versetzt mit der jeweiligen Scherbe
  const edgeAt = (e, k) => { const i = Math.min(e.pts.length - 1, Math.round(k * (e.pts.length - 1))), p = toWorld(e.pts[i]); const m = [e.a, e.b].map(id => { const s = G.shards[id], h = home(s); return s.state === 'placed' ? { x: 0, y: 0 } : { x: s.x - h.x, y: s.y - h.y }; }); return { x: p.x + (m[0].x + m[1].x) / 2, y: p.y + (m[0].y + m[1].y) / 2 }; };

  async function chooseGlue(type) {
    if (!G || G.busy) return;
    if (G.stage !== 'glue') { if (G.stage === 'pick') say('Erst zwei passende Scherben finden, dann kommt der Kleber.'); return; }
    const J = G.join, { gluer } = J, info = GLUES[type]; G.busy = true; setGlue(false);
    const list = J.now.slice().sort((a, b) => a.my - b.my); let tip = edgeAt(list[0], 0);
    gluer.tool = { type: 'glue', color: info.color }; gluer.dir = -J.gs;
    gluer.reach = () => [null, gluer.handFor(tip)];
    hoverAt(gluer, J.gs, () => ({ x: L.cx, y: tip.y + 6 * L.VS, off: Math.max(128 * L.VS, (tip.x - L.cx) * J.gs + 104 * L.VS) }));
    await wait(420); S.glue();
    if (type !== J.types[0]) {
      for (let i = 0; i < 14; i++) { const p = edgeAt(list[0], Math.random()); parts.push({ x: p.x, y: p.y, vx: rand(-14, 14), vy: rand(0, 30), g: 330, r: rand(4, 8), t: 0, life: 1.1, c: info.color, k: 'drop', a: 0 }); }
      crew.forEach(r => { r.mood = 'sad'; }); await wait(380); S.no();
      const ps = J.shards.map(s => ({ s, x: s.x })); if (!calm) await tween(420, k => ps.forEach(p => { p.s.x = p.x + Math.sin(k * 20) * 6 * (1 - k); }));
      say(`${info.name} rutscht hier ab: Der Kleber braucht ${type === 'vertrauen' ? 'einen großen Bogen' : info.edge}. Schaut noch mal auf die Kante.`);
      gluer.tool = null; gluer.reach = null; crew.forEach(r => { r.mood = 'ok'; }); G.busy = false; setGlue(true); return;
    }
    say({ sorgsam: 'Sorgsam: ganz langsam, Splitter für Splitter.', vertrauen: 'Vertrauen: Eine Seite lehnt sich in die andere.', kommunikation: 'Kommunikation: hin und her, bis es sitzt.' }[type]);
    for (const e of list) {
      e.wet = 0; const a = { ...tip }, b = edgeAt(e, 0); await tween(160, k => { tip = { x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k) }; });
      await tween(620, k => { e.wet = k; tip = edgeAt(e, k); });
    }
    J.types.shift(); gluer.tool = null; gluer.reach = null; crew.forEach(r => { r.mood = 'happy'; });
    if (J.types.length) { await wait(120); askGlue(); return; }
    await join();
  }

  async function join() {
    const J = G.join, ps = J.shards.map(s => ({ s, x: s.x, y: s.y, h: home(s) }));
    await tween(300, k => ps.forEach(p => { p.s.x = lerp(p.x, p.h.x, k); p.s.y = lerp(p.y, p.h.y, k); }), ease.back);
    J.shards.forEach(s => { s.state = 'placed'; s.by = null; Object.assign(s, home(s)); }); J.edges.forEach(e => { e.glued = true; const m = toWorld([e.mx, e.my]); burst(m.x, m.y, 9, { c: GLUES[e.glue].color, v: 170 }); burst(m.x, m.y, 5, { c: '#ffffff', v: 120 }); });
    S.snap(); G.placed += J.shards.length; G.picks = []; G.join = null; meter();
    const left = G.shards.length - G.placed;
    if (!left) { finishGluing(); return; }
    say(left === 1 ? 'Hält! Nur noch eine Scherbe.' : `Hält! Noch ${left} Scherben. Welche schließt hier an?`);
    zoom(1, L.W / 2, L.H / 2); crew.forEach(r => goHome(r).then(() => { r.mood = 'ok'; }));
    G.stage = 'pick'; G.busy = false;
  }

  /* ---------- Bemalen ---------- */
  async function finishGluing() {
    G.stage = 'paint'; G.busy = true; crew.forEach(r => { r.mood = 'cheer'; r.reach = null; hoverAt(r, r.side, () => ({ x: L.cx, y: L.top + 190 * L.VS, off: 178 * L.VS })); }); say('Alle Scherben sind wieder zusammen!'); S.done();
    zoom(1.12, L.cx, L.top + 190 * L.VS); tween(900, k => { G.holo = 1 - k; });
    await wait(1500); crew.forEach(r => { r.mood = 'happy'; });
    G.paint = V.canvas(VW * 3, VH * 3); const p = G.paint.getContext('2d'); p.scale(3, 3); p.translate(VW / 2, 0); p.lineCap = 'round'; p.lineJoin = 'round';
    phase('paint'); meter(); say('Man sieht noch die Fugen. Zeit für einen neuen Anstrich: Sucht sechs Farben aus.'); G.busy = false; G.painting = false;
    crew.forEach(r => { r.busy = true; });
  }
  function choosePaint(col) {
    if (!G || G.stage !== 'paint' || G.busy || G.bands.length + G.queue.length >= BANDS) return;
    G.queue.push(col); S.pick(); if (!G.painting) runPaint();
  }
  async function runPaint() {
    G.painting = true;
    while (G.queue.length) {
      const col = G.queue.shift(), i = G.bands.length, y0 = 30 + i * 56, p = G.paint.getContext('2d'); G.bands.push(col); meter();
      const left = BANDS - G.bands.length; say(left ? `Schön! Noch ${left} ${left === 1 ? 'Farbe' : 'Farben'}.` : 'Und jetzt der letzte Pinselstrich …'); S.paint();
      const tips = crew.map(r => { const w = V.halfWidth(y0) + 4; return { r, w, at: k => [r.side * w * (1 - k) - r.side * 5 * k, y0 + Math.sin(k * Math.PI * 4 + (r.side > 0 ? Math.PI : 0)) * 15] }; });
      let cur = 0;
      tips.forEach(q => { q.r.tool = { type: 'brush', color: col }; q.r.mood = 'happy'; q.r.dir = -q.r.side; q.prev = q.at(0);
        const tip = () => toWorld(q.at(cur)); q.r.reach = () => [null, q.r.handFor(tip())];
        hoverAt(q.r, q.r.side, () => { const t = tip(); return { x: L.cx, y: t.y + 4, off: (t.x - L.cx) * q.r.side + 112 * L.VS }; }); });
      await wait(260);
      await tween(1250, k => {
        cur = k; tips.forEach(q => {
          const n = q.at(k);
          p.strokeStyle = col; p.lineWidth = 58; p.beginPath(); p.moveTo(q.prev[0], q.prev[1]); p.lineTo(n[0], n[1]); p.stroke();
          for (let b = -4; b <= 4; b++) { p.strokeStyle = b % 2 ? 'rgba(255,255,255,.16)' : 'rgba(30,0,60,.07)'; p.lineWidth = 2; p.beginPath(); p.moveTo(q.prev[0], q.prev[1] + b * 6); p.lineTo(n[0], n[1] + b * 6); p.stroke(); }
          q.prev = n;
        });
      });
    }
    G.painting = false; if (G.bands.length === BANDS) magic();
  }

  /* ---------- Zauber ---------- */
  async function magic() {
    G.stage = 'magic'; G.busy = true; $('#p-paint').style.visibility = 'hidden'; say('Moment mal … da passiert etwas!');
    G.fresh = V.newTexture(G.bands);
    crew.forEach(r => { r.tool = null; r.reach = null; r.mood = 'shock'; }); crew.forEach(r => { goHome(r).then(() => { r.busy = true; }); });
    zoom(1, L.W / 2, L.H / 2); await wait(500); S.magic(); let n = 0;
    await tween(3000, k => {
      G.magic = Math.sin(Math.min(1, k * 1.05) * Math.PI); G.morph = Math.max(0, Math.min(1, (k - 0.28) / 0.4)); G.seam = 1 - G.morph;
      G.spin = calm ? 0 : 2.4 * ease.out(k); G.lift = G.magic * 36 * L.VS;
      if (n++ % 2 === 0) { const a = k * 34, y = L.baseY - k * 400 * L.VS, r = 150 * L.VS * (1 - k * 0.45); for (const o of [0, Math.PI]) parts.push({ x: L.cx + Math.cos(a + o) * r, y: y + Math.sin(a + o) * 26, vx: rand(-20, 20), vy: rand(-30, 20), g: 0, r: rand(6, 16), t: 0, life: 1.1, c: G.bands[n % BANDS], k: 'star', a: 0 }); }
    }, ease.lin);
    G.magic = 0; G.lift = 0; G.stage = 'end'; S.done(); burst(L.cx, L.top + 150 * L.VS, 70, { v: 520, g: 260, up: 160, life: 2.2, k: 'bit' }); burst(L.cx, L.top + 150 * L.VS, 30, { v: 400 });
    crew.forEach(r => { r.mood = 'cheer'; }); $('#p-paint').style.visibility = ''; $('#meter').innerHTML = '';
    phase('end'); say('Keine Fuge, kein Riss. Es ist nicht mehr die alte Vase, es ist eure neue.');
  }

  function tipp() {
    if (!G || G.busy) return;
    if (G.stage === 'glue') { const k = G.join.types[0]; $$('.glue').forEach(b => b.classList.toggle('hint', b.dataset.glue === k)); say(`Die Kante hat ${k === 'vertrauen' ? 'einen großen Bogen' : GLUES[k].edge}. Das ist ein Fall für ${GLUES[k].name}.`); return; }
    if (G.stage !== 'pick') return;
    const floor = shuffle(G.shards.filter(s => s.state === 'floor')); let list = [];
    if (G.placed) list = floor.filter(s => shared(s).length).slice(0, 1);
    else if (G.picks.length) list = floor.filter(s => s !== G.picks[0].s && shared(s, G.picks[0].s).length).slice(0, 1);
    else { const e = G.edges[Math.random() * G.edges.length | 0]; list = [G.shards[e.a], G.shards[e.b]]; }
    G.tip = { list, until: T + 3.5 }; say(list.length > 1 ? 'Diese zwei gehören nebeneinander.' : 'Diese Scherbe passt hier an.');
  }

  /* ---------- Zeichnen ---------- */
  function shardAt(s, loose) { g.save(); g.translate(s.x, s.y); g.rotate(s.rot || 0); g.scale(L.VS, L.VS); g.translate(-s.cx, -s.cy); V.drawShard(g, s, loose); }
  function drawShard(s, loose) { shardAt(s, loose); g.restore(); }
  function drawFloorShard(s) {
    const hot = hover === s || kbd === s, tip = G.tip && T < G.tip.until && G.tip.list.includes(s);
    const lift = hot && G.stage === 'pick' ? 7 : 0;
    g.save(); g.translate(s.x + 4, s.y + 9 + lift); g.rotate(s.rot); g.scale(L.VS, L.VS); g.translate(-s.cx, -s.cy); g.fillStyle = 'rgba(16,40,80,.27)'; g.fill(s.path); g.restore();
    const y = s.y; s.y -= lift; shardAt(s, true);
    if (hot || tip) { g.lineJoin = 'round'; g.strokeStyle = tip ? `rgba(255,122,26,${0.65 + 0.35 * Math.sin(T * 8)})` : '#fff'; g.lineWidth = tip ? 6 : 4; g.stroke(s.path); }
    g.restore(); s.y = y;
  }
  function drawVase() {
    const { cx, top, VS } = L;
    g.save(); g.translate(cx, top - (G.lift || 0)); g.scale(VS, VS);
    if (G.wobble) { g.translate(0, VH); g.rotate(G.wobble); g.translate(0, -VH); }
    if (G.magic > 0) { const c = g.createRadialGradient(0, 170, 20, 0, 170, 330); c.addColorStop(0, `rgba(255,255,255,${G.magic})`); c.addColorStop(0.4, `rgba(255,240,170,${0.6 * G.magic})`); c.addColorStop(1, 'rgba(255,200,240,0)'); g.fillStyle = c; ell(g, 0, 170, 330, 330); }
    if (G.whole) { g.save(); g.clip(V.silhouette); g.drawImage(tex, -VW / 2, 0, VW, VH); g.restore(); }
    else if (G.holo > 0) { // Hologramm zeigt nur die Umrisse der Vase
      g.save(); g.globalAlpha = G.holo; const c = g.createLinearGradient(0, 0, 0, VH); c.addColorStop(0, 'rgba(190,245,255,.28)'); c.addColorStop(1, 'rgba(110,225,255,.6)'); g.fillStyle = c; g.fill(V.silhouette);
      g.save(); g.clip(V.silhouette); g.fillStyle = 'rgba(255,255,255,.3)'; for (let y = (T * 14) % 9; y < VH; y += 9) g.fillRect(-VW / 2, y, VW, 2); g.restore();
      g.strokeStyle = '#fff'; g.lineWidth = 3; g.stroke(V.silhouette); g.strokeStyle = '#0786b5'; g.lineWidth = 1.4; g.setLineDash([7, 5]); g.stroke(V.silhouette); g.restore();
    }
    if (!G.morph || G.morph < 1) {
      G.shards.forEach(s => { if (s.state === 'placed') V.drawShard(g, s, false); });
      if (G.paint) { g.save(); g.clip(V.silhouette); g.drawImage(G.paint, -VW / 2, 0, VW, VH); if (G.bands.length) { g.globalAlpha = 0.75; g.drawImage(V.shade, -VW / 2, 0, VW, VH); } g.restore(); }
      g.lineJoin = g.lineCap = 'round'; g.globalAlpha = G.seam;
      G.edges.forEach(e => { if (!e.glued) return; g.strokeStyle = GLUES[e.glue].dark; g.lineWidth = 4.2; g.stroke(e.path); g.strokeStyle = GLUES[e.glue].color; g.lineWidth = 2.6; g.stroke(e.path); }); g.globalAlpha = 1;
    }
    if (G.morph > 0) { g.globalAlpha = G.morph; V.drawNew(g, G.fresh, G.spin); g.globalAlpha = 1; }
    g.restore();
  }
  function strokeEdge(e, fn) { // Kante auf beiden Scherben zeichnen
    [e.a, e.b].forEach(id => { const s = G.shards[id]; g.save(); g.translate(s.x, s.y); g.scale(L.VS, L.VS); g.translate(-s.cx, -s.cy); g.lineJoin = g.lineCap = 'round'; fn(); g.restore(); });
  }
  function drawJoin() {
    const J = G.join; if (!J) return;
    if (J.now && !J.now[0].wet) J.now.forEach(e => strokeEdge(e, () => { g.strokeStyle = `rgba(255,255,255,${0.75 + 0.25 * Math.sin(T * 6)})`; g.lineWidth = 8; g.stroke(e.path); g.strokeStyle = '#1b2340'; g.lineWidth = 2.6; g.stroke(e.path); }));
    J.edges.forEach(e => { if (!e.wet) return; strokeEdge(e, () => { const n = Math.max(2, Math.ceil(e.pts.length * e.wet)); g.beginPath(); for (let i = 0; i < n && i < e.pts.length; i++) g.lineTo(e.pts[i][0], e.pts[i][1]); g.strokeStyle = GLUES[e.glue].dark; g.lineWidth = 7.5; g.stroke(); g.strokeStyle = GLUES[e.glue].color; g.lineWidth = 5.5; g.stroke(); }); });
  }
  function drawParts() {
    parts.forEach(p => {
      const k = p.t / p.life; g.fillStyle = p.c;
      if (p.k === 'drop') { g.globalAlpha = 1 - k * k; ell(g, p.x, p.y, p.r * 0.8, p.r * 1.25); }
      else if (p.k === 'bit') { g.globalAlpha = Math.min(1, 3 - 3 * k); g.save(); g.translate(p.x, p.y); g.rotate(p.a + p.t * 5); g.scale(1, Math.cos(p.t * 9 + p.a)); g.fillRect(-p.r * 0.8, -p.r * 0.45, p.r * 1.6, p.r * 0.9); g.restore(); }
      else { g.globalAlpha = 1 - k; const r = p.r * (1 + Math.sin(k * Math.PI) * 0.6); if (p.c === '#ffffff') { g.fillStyle = '#7fd4ee'; V.star(g, p.x, p.y, r * 1.35); g.fillStyle = '#fff'; } V.star(g, p.x, p.y, r); }
    }); g.globalAlpha = 1;
  }

  function render() {
    const s = unit * dpr; g.setTransform(1, 0, 0, 1, 0, 0);
    g.translate(canvas.width / 2, canvas.height / 2); g.scale(s * cam.k, s * cam.k); g.translate(-cam.x, -cam.y);
    g.drawImage(bg, 0, 0, L.W, L.H); Room.clouds(g, L, T); if (L.W > 1050) Room.screen(g, L, T); Room.lamp(g, L, T);
    const st = q => G.shards.filter(x => x.state === q);
    st('floor').sort((a, b) => a.y - b.y).forEach(drawFloorShard);
    const ground = crew.filter(r => !r.air).sort((a, b) => a.y - b.y), carried = r => st('carried').filter(x => x.by === r);
    const full = r => { r.drawBody(g, T); carried(r).forEach(x => drawShard(x, true)); r.drawArms(g); };
    ground.filter(r => r.y < L.baseY + 20).forEach(full);
    Room.podium(g, L, T, Math.max(G.holo, G.magic));
    const air = crew.filter(r => r.air); air.forEach(r => r.drawBody(g, T));
    drawVase(); st('held').forEach(x => drawShard(x, G.stage === 'pick')); drawJoin(); air.forEach(r => r.drawArms(g));
    ground.filter(r => r.y >= L.baseY + 20).forEach(full);
    st('air').forEach(x => { drawShard(x, true); if (x.bubble) { const r = 58 * L.VS * x.bubble; g.fillStyle = 'rgba(190,240,255,.28)'; ell(g, x.x, x.y, r, r); g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = 2.5; g.beginPath(); g.arc(x.x, x.y, r, 0, 7); g.stroke(); g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.arc(x.x, x.y, r * 0.78, 3.5, 4.4); g.stroke(); } });
    drawParts();
  }

  /* ---------- Takt ---------- */
  function update(dt) {
    T += dt;
    const run = tweens; tweens = [];
    const keep = run.filter(w => { w.t += dt * 1000; const k = Math.min(1, w.t / w.ms); w.fn(w.e(k)); if (k >= 1) { w.res(); return false; } return true; });
    tweens = keep.concat(tweens);
    crew.forEach(r => {
      if (r.follow) { const q = r.follow(), k = 1 - Math.pow(0.0009, dt); r.x = lerp(r.x, q.x, k); r.y = lerp(r.y, q.y, k); r.z = lerp(r.z, q.z + Math.sin(T * 2.6 + r.side) * 3, k); r.dir = q.dir; }
      if (r.mood === 'cheer' && !r.air) r.hop = calm ? 0 : Math.abs(Math.sin(T * 5 + r.side)) * 20; else if (G.stage !== 'intro') r.hop = 0;
      r.update(dt, T, G.stage === 'pick' ? pointer : { x: L.cx, y: L.top + 150 });
    });
    G.shards.forEach(s => { if (s.state === 'carried' && s.by) { s.x = s.by.x + (s.follow ? s.by.dir * 30 * L.VS : s.carry.ox); s.y = s.by.y + s.carry.oy + (s.by.bob || 0); } });
    parts = parts.filter(p => { p.t += dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 1 - dt * 1.6; return p.t < p.life; });
    if (G.stage === 'end') { if (!calm) G.spin += dt * 0.035; if (Math.random() < dt * 5) parts.push({ x: L.cx + rand(-150, 150) * L.VS, y: L.top + rand(-10, 330) * L.VS, vx: 0, vy: -12, g: 0, r: rand(5, 13), t: 0, life: 1, c: '#ffffff', k: 'star', a: 0 }); }
  }
  let lastT = 0;
  function frame(now) { const dt = Math.min(0.05, (now - lastT) / 1000 || 0); lastT = now; if (G && bg) { update(dt); render(); } requestAnimationFrame(frame); }

  /* ---------- Eingabe ---------- */
  function worldPoint(ev) { const r = canvas.getBoundingClientRect(); return { x: (ev.clientX - r.left - r.width / 2) / unit / cam.k + cam.x, y: (ev.clientY - r.top - r.height / 2) / unit / cam.k + cam.y }; }
  function hit(p) {
    let best = null, bd = 1e9;
    G.shards.forEach(s => {
      if (s.state !== 'floor' && s.state !== 'held') return;
      const c = Math.cos(-s.rot), q = Math.sin(-s.rot), dx = (p.x - s.x) / L.VS, dy = (p.y - s.y) / L.VS, x = dx * c - dy * q + s.cx, y = dx * q + dy * c + s.cy;
      const d = Math.hypot(dx, dy); if ((g.isPointInPath(s.path, x, y) || d < 40) && d < bd) { bd = d; best = s; }
    }); return best;
  }
  // isPointInPath soll die Kameralage ignorieren
  const hitClean = p => { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); const s = hit(p); g.restore(); return s; };
  canvas.addEventListener('pointermove', ev => { if (!G) return; pointer = worldPoint(ev); hover = ev.pointerType === 'mouse' && G.stage === 'pick' ? hitClean(pointer) : null; canvas.style.cursor = hover ? 'pointer' : ''; });
  canvas.addEventListener('pointerleave', () => { hover = null; });
  canvas.addEventListener('click', ev => { if (!G) return; kbd = null; pointer = worldPoint(ev); const s = hitClean(pointer); if (s) pick(s); else if (G.stage === 'pick' && !G.busy && G.placed && Math.abs(pointer.x - L.cx) < 110 * L.VS && pointer.y > L.top && pointer.y < L.baseY) say('Dieses Stück hält schon. Sucht am Boden nach der nächsten Scherbe.'); });
  document.addEventListener('keydown', ev => {
    if (!G || $('#help').open || ev.ctrlKey || ev.metaKey || ev.altKey) return;
    if ('123'.includes(ev.key) && G.stage === 'glue') return chooseGlue(GLUE_KEYS[ev.key - 1]);
    if (ev.key.toLowerCase() === 't') return tipp();
    if (document.activeElement !== canvas || G.stage !== 'pick') return;
    const list = G.shards.filter(s => s.state === 'floor').sort((a, b) => a.x - b.x || a.y - b.y); if (!list.length) return;
    if (/^Arrow/.test(ev.key)) { ev.preventDefault(); const d = /Right|Down/.test(ev.key) ? 1 : -1, i = list.indexOf(kbd); kbd = list[i < 0 ? 0 : (i + d + list.length) % list.length]; pointer = { x: kbd.x, y: kbd.y }; }
    else if ((ev.key === 'Enter' || ev.key === ' ') && kbd) { ev.preventDefault(); const s = kbd; kbd = null; pick(s); }
  });
  canvas.addEventListener('blur', () => { kbd = null; });

  $$('[data-count]').forEach(b => b.addEventListener('click', () => { start(+b.dataset.count); canvas.focus({ preventScroll: true }); }));
  $$('.glue').forEach(b => b.addEventListener('click', () => chooseGlue(b.dataset.glue)));
  $('#btn-tip').addEventListener('click', tipp);
  $('#btn-help').addEventListener('click', () => $('#help').showModal());
  $('#btn-restart').addEventListener('click', title);
  $('#btn-again').addEventListener('click', title);
  $('#btn-sound').addEventListener('click', ev => ev.currentTarget.setAttribute('aria-pressed', S.toggle()));
  $('#btn-save').addEventListener('click', () => { canvas.toBlob(b => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'meine-neue-vase.png'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }); });
  POTS.forEach(([c, name]) => { const b = document.createElement('button'); b.className = 'pot'; b.style.setProperty('--c', c); b.setAttribute('aria-label', name); b.title = name; b.addEventListener('click', () => choosePaint(c)); $('#p-paint').append(b); });
  const sur = document.createElement('button'); sur.className = 'gel'; sur.innerHTML = '<b>Überrascht mich</b>'; $('#p-paint').append(sur);
  sur.addEventListener('click', () => { if (!G) return; const cs = shuffle(POTS.map(p => p[0]).filter(c => !G.bands.includes(c) && !G.queue.includes(c))); while (cs.length && G.stage === 'paint' && !G.busy && G.bands.length + G.queue.length < BANDS) choosePaint(cs.pop()); });

  new ResizeObserver(() => layout()).observe(canvas);
  if (document.fonts && document.fonts.load) document.fonts.load('20px Gugi', 'ü').then(() => layout()).catch(() => { });
  title(); requestAnimationFrame(frame);
  window.Spiel = { get G() { return G; }, L, cam, pick, chooseGlue, crew }; // nur zum Testen in der Konsole
})();
