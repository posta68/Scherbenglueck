/* Die Waschbären Flip und Disco, komplett gezeichnet */
(function () {
  'use strict';
  const FUR = '#8d94a6', FUR_L = '#b4bbca', FUR_D = '#5d6377', INK = '#23263a', CREAM = '#f7f5f2';
  const lerp = (a, b, t) => a + (b - a) * t;

  class Raccoon {
    constructor(name, side) {
      Object.assign(this, { name, side, x: 0, y: 0, z: 0, dir: -side, walk: 0, moving: 0, mood: 'ok', air: false, crouch: 0, hop: 0, tilt: 0, tool: null, reach: null, follow: null });
      this.h = [{ x: -30, y: -44 }, { x: 30, y: -44 }];
      this.nextBlink = 1 + Math.random() * 3; this.blink = 0; this.look = { x: 0, y: 0 }; this.scale = 1;
    }
    update(dt, t, eye) {
      this.nextBlink -= dt; if (this.nextBlink < 0) { this.blink = 0.14; this.nextBlink = 1.8 + Math.random() * 3.5; }
      this.blink = Math.max(0, this.blink - dt);
      const k = 1 - Math.pow(0.0005, dt);
      const lx = Math.max(-1, Math.min(1, (eye.x - this.x) / 260)) * this.dir, ly = Math.max(-1, Math.min(1, (eye.y - (this.y - this.z - 110 * this.scale)) / 260));
      this.look.x = lerp(this.look.x, lx, k); this.look.y = lerp(this.look.y, ly, k);
      const swing = Math.sin(this.walk) * 14 * this.moving;
      const rest = this.mood === 'cheer' ? [{ x: -40, y: -128 + Math.sin(t * 11) * 9 }, { x: 40, y: -128 - Math.sin(t * 11) * 9 }]
        : this.mood === 'shock' ? [{ x: -27, y: -90 }, { x: 31, y: -90 }]
          : [{ x: -31 + swing, y: -43 + Math.sin(t * 2.1) }, { x: 31 - swing, y: -43 + Math.sin(t * 2.1 + 1) }];
      const world = this.reach && this.reach();
      for (let i = 0; i < 2; i++) {
        let tx = rest[i].x, ty = rest[i].y;
        const w = world && world[i];
        if (w) { tx = (w.x - this.x) / this.scale * this.dir; ty = (w.y - (this.y - this.z)) / this.scale; }
        const q = w ? 1 - Math.pow(0.000001, dt) : k;
        this.h[i].x = lerp(this.h[i].x, tx, q); this.h[i].y = lerp(this.h[i].y, ty, q);
      }
    }
    apply(g) {
      g.translate(this.x, this.y - this.z - this.hop); g.scale(this.dir * this.scale, this.scale); g.rotate(this.tilt * this.dir);
    }
    drawBody(g, t) {
      g.save(); g.translate(this.x, this.y);
      if (!this.air) { g.fillStyle = 'rgba(20,40,80,.2)'; ell(g, 0, 2, 44 * this.scale, 10 * this.scale); }
      g.restore();
      g.save(); this.apply(g);
      if (this.air) this.drawDisc(g, t);
      const bob = Math.abs(Math.sin(this.walk)) * -4 * this.moving + Math.sin(t * 2.1 + this.side) * 0.8 + this.crouch * 16;
      this.bob = bob;
      this.drawTail(g, t, bob);
      for (const s of [-1, 1]) { // Beine
        const ph = this.walk + (s > 0 ? Math.PI : 0), fx = Math.sin(ph) * 13 * this.moving, lift = Math.max(0, Math.cos(ph)) * 8 * this.moving;
        g.strokeStyle = FUR_D; g.lineWidth = 17; g.lineCap = 'round';
        g.beginPath(); g.moveTo(s * 13, -28 + bob); g.lineTo(s * 15 + fx, -10 - lift); g.stroke();
        // Plateau-Sneaker
        g.fillStyle = '#fff'; rr(g, s * 15 + fx - 14, -9 - lift, 31, 10, 5); g.fill();
        g.fillStyle = this.side < 0 ? '#ff7a1a' : '#19b5df'; g.beginPath(); g.moveTo(s * 15 + fx - 12, -8 - lift); g.quadraticCurveTo(s * 15 + fx - 11, -20 - lift, s * 15 + fx, -19 - lift); g.quadraticCurveTo(s * 15 + fx + 14, -15 - lift, s * 15 + fx + 15, -8 - lift); g.fill();
        g.strokeStyle = '#a9b6c6'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(s * 15 + fx - 12, -4 - lift); g.lineTo(s * 15 + fx + 15, -4 - lift); g.stroke();
      }
      this.drawTorso(g, bob);
      this.drawHead(g, t, bob);
      g.restore();
    }
    drawDisc(g, t) {
      const beam = g.createLinearGradient(0, 4, 0, 60); beam.addColorStop(0, 'rgba(120,235,255,.55)'); beam.addColorStop(1, 'rgba(120,235,255,0)');
      g.fillStyle = beam; g.beginPath(); g.moveTo(-28, 6); g.lineTo(28, 6); g.lineTo(44, 60); g.lineTo(-44, 60); g.fill();
      const c = g.createLinearGradient(-44, 0, 44, 0); [[0, '#6f8096'], [0.25, '#fff'], [0.5, '#9fb0c2'], [0.75, '#f2f8fc'], [1, '#62738a']].forEach(s => c.addColorStop(s[0], s[1]));
      g.fillStyle = '#50627a'; ell(g, 0, 7, 44, 9); g.fillStyle = c; ell(g, 0, 2, 44, 9);
      g.fillStyle = 'rgba(31,192,238,' + (0.6 + Math.sin(t * 5) * 0.25) + ')'; ell(g, 0, 11, 18, 3.5);
    }
    drawTail(g, t, bob) {
      const sw = Math.sin(t * 1.9 + this.side) * 9;
      const P = [[-18, -30 + bob], [-52, -14 + bob], [-74, -50 + bob], [-60 + sw, -92 + bob]];
      const N = 22;
      for (let i = 0; i <= N; i++) {
        const u = i / N, v = 1 - u;
        const x = v * v * v * P[0][0] + 3 * v * v * u * P[1][0] + 3 * v * u * u * P[2][0] + u * u * u * P[3][0];
        const y = v * v * v * P[0][1] + 3 * v * v * u * P[1][1] + 3 * v * u * u * P[2][1] + u * u * u * P[3][1];
        g.fillStyle = (i / 3.7 | 0) % 2 || i > 19 ? '#3d4156' : FUR_L;
        const r = 8 + Math.sin(Math.min(1, u * 1.15) * Math.PI * 0.75) * 7; ell(g, x, y, r, r);
      }
    }
    drawTorso(g, bob) {
      g.save(); g.translate(0, bob);
      const fur = g.createLinearGradient(-30, -80, 30, -20); fur.addColorStop(0, FUR_L); fur.addColorStop(0.5, FUR); fur.addColorStop(1, FUR_D);
      g.fillStyle = fur; g.beginPath(); g.moveTo(-20, -86); g.bezierCurveTo(-40, -70, -42, -22, -22, -17); g.quadraticCurveTo(0, -10, 22, -17); g.bezierCurveTo(42, -22, 40, -70, 20, -86); g.closePath(); g.fill();
      const torso = new Path2D('M-20-88C-39-74-41-46-37-33Q0-24 37-33C41-46 39-74 20-88Z');
      g.save(); g.clip(torso);
      if (this.side < 0) { // Flip: limettengrünes Shirt mit Stern
        const c = g.createLinearGradient(-36, 0, 36, 0); c.addColorStop(0, '#e2ff72'); c.addColorStop(0.55, '#b6ee1c'); c.addColorStop(1, '#7fb000');
        g.fillStyle = c; g.fillRect(-50, -95, 100, 80);
        g.fillStyle = '#fff'; star5(g, 4, -54, 13); g.fillStyle = '#19b5df'; star5(g, 4, -54, 8);
      } else { // Disco: pinke Pufferweste
        for (let i = 0; i < 5; i++) {
          const y = -92 + i * 14, c = g.createLinearGradient(0, y, 0, y + 14);
          c.addColorStop(0, '#ffc2de'); c.addColorStop(0.35, '#ff5fa8'); c.addColorStop(1, '#c71f6c');
          g.fillStyle = c; rr(g, -48, y, 96, 14.5, 7); g.fill();
        }
        g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.moveTo(4, -90); g.lineTo(5, -26); g.stroke();
      }
      g.restore();
      if (this.side < 0) { // Klapphandy am Band
        g.strokeStyle = '#ff7a1a'; g.lineWidth = 2.2; g.beginPath(); g.moveTo(-14, -84); g.quadraticCurveTo(-13, -50, -12, -46); g.moveTo(16, -84); g.quadraticCurveTo(0, -56, -12, -46); g.stroke();
        g.fillStyle = '#dfe8f0'; rr(g, -18, -47, 12, 17, 3); g.fill(); g.strokeStyle = '#7b8ba0'; g.lineWidth = 1; g.stroke(); g.fillStyle = '#1fc0ee'; rr(g, -15.5, -44, 7, 5, 1); g.fill();
      }
      g.restore();
    }
    drawHead(g, t, bob) {
      const lx = this.look.x * 5, ly = this.look.y * 3.5;
      g.save(); g.translate(3, -112 + bob * 1.15); g.rotate(this.look.y * 0.05 + (this.mood === 'sad' ? 0.09 : 0));
      for (const s of [-1, 1]) { // Ohren
        g.save(); g.translate(s * 26, -23); g.rotate(s * 0.42 + Math.sin(t * 1.3 + s) * 0.03);
        g.fillStyle = FUR_D; g.beginPath(); g.moveTo(-13, 8); g.quadraticCurveTo(-11, -20, 0, -21); g.quadraticCurveTo(11, -20, 13, 8); g.fill();
        g.fillStyle = '#f3c3d3'; g.beginPath(); g.moveTo(-7, 7); g.quadraticCurveTo(-6, -12, 0, -13); g.quadraticCurveTo(6, -12, 7, 7); g.fill(); g.restore();
      }
      const f = g.createRadialGradient(-10, -18, 6, 0, 0, 48); f.addColorStop(0, '#c6ccd9'); f.addColorStop(1, FUR);
      g.fillStyle = f; // Kopf mit Backenfell
      g.beginPath(); g.moveTo(0, -34); g.bezierCurveTo(26, -35, 38, -18, 41, -1); g.lineTo(50, 6); g.lineTo(41, 9); g.lineTo(46, 17); g.lineTo(34, 17);
      g.bezierCurveTo(24, 30, -24, 30, -34, 17); g.lineTo(-46, 17); g.lineTo(-41, 9); g.lineTo(-50, 6); g.lineTo(-41, -1); g.bezierCurveTo(-38, -18, -26, -35, 0, -34); g.fill();
      g.translate(lx, ly);
      g.fillStyle = CREAM; // helle Brauen und Schnauze
      for (const s of [-1, 1]) { g.save(); g.scale(s, 1); g.beginPath(); g.moveTo(5, -15); g.bezierCurveTo(14, -25, 30, -20, 36, -4); g.bezierCurveTo(28, -11, 16, -13, 5, -6); g.fill(); g.restore(); }
      g.fillStyle = '#343850'; // Maske
      for (const s of [-1, 1]) { g.save(); g.scale(s, 1); g.beginPath(); g.moveTo(4, -5); g.bezierCurveTo(14, -15, 30, -11, 38, 5); g.bezierCurveTo(35, 16, 18, 16, 8, 9); g.closePath(); g.fill(); g.restore(); }
      g.fillStyle = '#6d7389'; g.beginPath(); g.moveTo(-4.5, -30); g.quadraticCurveTo(0, -12, -3, -2); g.lineTo(3, -2); g.quadraticCurveTo(0, -12, 4.5, -30); g.fill();
      g.fillStyle = CREAM; ell(g, 0, 13, 15, 11);
      this.drawEyes(g);
      g.fillStyle = INK; g.beginPath(); g.moveTo(-6, 5); g.quadraticCurveTo(0, 1, 6, 5); g.quadraticCurveTo(5, 12, 0, 13); g.quadraticCurveTo(-5, 12, -6, 5); g.fill();
      g.fillStyle = '#fff'; ell(g, -2, 5.6, 1.7, 1.1);
      g.strokeStyle = INK; g.lineWidth = 1.8; g.lineCap = 'round'; g.beginPath(); // Mund
      if (this.mood === 'shock') { g.fillStyle = '#a62f55'; ell(g, 0, 19, 4, 5); }
      else if (this.mood === 'cheer' || this.mood === 'happy') { g.fillStyle = '#a62f55'; g.moveTo(-8, 14.5); g.quadraticCurveTo(0, 27, 8, 14.5); g.closePath(); g.fill(); g.stroke(); }
      else if (this.mood === 'sad') { g.moveTo(-6, 20); g.quadraticCurveTo(0, 15, 6, 20); g.stroke(); }
      else { g.moveTo(-6.5, 15.5); g.quadraticCurveTo(-3, 19, 0, 15.5); g.quadraticCurveTo(3, 19, 6.5, 15.5); g.stroke(); }
      g.translate(-lx, -ly);
      if (this.side < 0) { // Flip: durchsichtiger Schirm
        const v = g.createLinearGradient(0, -40, 0, -20); v.addColorStop(0, 'rgba(255,168,70,.95)'); v.addColorStop(1, 'rgba(255,122,26,.62)');
        g.fillStyle = v; g.beginPath(); g.moveTo(-35, -17); g.bezierCurveTo(-28, -42, 28, -42, 37, -17); g.quadraticCurveTo(54, -12, 50, -8); g.quadraticCurveTo(14, -27, -35, -17); g.fill();
        g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(-20, -30); g.quadraticCurveTo(-2, -37, 14, -34); g.stroke();
      } else { // Disco: Chrom-Kopfhörer und Schmetterlingsspangen
        const c = g.createLinearGradient(-40, -40, 40, 0); [[0, '#7a8aa0'], [0.35, '#fff'], [0.6, '#93a4b8'], [1, '#eaf2f8']].forEach(s => c.addColorStop(s[0], s[1]));
        g.strokeStyle = c; g.lineWidth = 6; g.beginPath(); g.moveTo(-42, 2); g.bezierCurveTo(-46, -52, 46, -52, 42, 2); g.stroke();
        for (const s of [-1, 1]) { g.fillStyle = '#19b5df'; rr(g, s * 43 - 7, -9, 14, 25, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.75)'; rr(g, s * 43 - 4, -6, 4, 12, 2); g.fill(); }
        butterfly(g, -17, -31, '#ffd21f'); butterfly(g, 15, -32, '#b6ee1c');
      }
      g.restore();
    }
    drawEyes(g) {
      const happy = this.mood === 'happy' || this.mood === 'cheer';
      for (const s of [-1, 1]) {
        const x = s * 17, y = 1;
        if (happy || this.blink > 0) {
          g.strokeStyle = '#fff'; g.lineWidth = 3; g.lineCap = 'round'; g.beginPath();
          if (happy) { g.moveTo(x - 6, y + 2); g.quadraticCurveTo(x, y - 7, x + 6, y + 2); } else { g.moveTo(x - 6, y); g.lineTo(x + 6, y); } g.stroke(); continue;
        }
        const r = this.mood === 'shock' ? 9 : 7.6;
        g.fillStyle = '#fff'; ell(g, x, y, r, r + 0.8);
        const px = x + this.look.x * 2, py = y + this.look.y * 2;
        g.fillStyle = '#6b3a16'; ell(g, px, py, 5.4, 5.8); g.fillStyle = '#0e0f1c'; ell(g, px, py, this.mood === 'shock' ? 2.2 : 3.8, this.mood === 'shock' ? 2.4 : 4.2);
        g.fillStyle = '#fff'; ell(g, px + 2, py - 2.4, 1.9, 1.9); ell(g, px - 1.8, py + 2, 0.9, 0.9);
        if (this.mood === 'sad') { g.strokeStyle = CREAM; g.lineWidth = 2.6; g.beginPath(); g.moveTo(x - s * 8, y - 13); g.lineTo(x + s * 7, y - 9); g.stroke(); }
      }
    }
    drawArms(g) {
      g.save(); this.apply(g);
      const bob = this.bob || 0;
      [[-24, 0], [24, 1]].forEach(([sx, i]) => {
        const S = { x: sx, y: -72 + bob }, H = this.h[i];
        let dx = H.x - S.x, dy = H.y - S.y, d = Math.hypot(dx, dy) || 1; const L = Math.max(27, d / 2 + 0.5);
        const mx = S.x + dx / 2, my = S.y + dy / 2, hgt = Math.sqrt(Math.max(0, L * L - d * d / 4)), bend = sx < 0 ? 1 : -1;
        const E = { x: mx - dy / d * hgt * bend, y: my + dx / d * hgt * bend };
        g.lineCap = 'round'; g.lineJoin = 'round';
        const arm = () => { g.beginPath(); g.moveTo(S.x, S.y); g.quadraticCurveTo(E.x, E.y, H.x, H.y); g.stroke(); };
        g.strokeStyle = '#4d5368'; g.lineWidth = 16; arm(); g.strokeStyle = FUR; g.lineWidth = 13.5; arm();
        // Ärmel
        g.strokeStyle = this.side < 0 ? '#b6ee1c' : '#ff5fa8'; g.lineWidth = 18; g.beginPath(); g.moveTo(S.x, S.y); g.lineTo(S.x + (E.x - S.x) * 0.25, S.y + (E.y - S.y) * 0.25); g.stroke();
        if (i === 1 && this.tool) this.drawTool(g, H);
        g.fillStyle = '#3a3e52'; ell(g, H.x, H.y, 9.5, 9);
        const a = Math.atan2(H.y - E.y, H.x - E.x);
        for (const q of [-0.7, -0.1, 0.5]) ell(g, H.x + Math.cos(a + q) * 9, H.y + Math.sin(a + q) * 9, 3.7, 3.7);
      });
      g.restore();
    }
    // Werkzeug: Spitze zeigt vom Griff (Hand) zum Ziel
    drawTool(g, H) {
      const T = this.tool; g.save(); g.translate(H.x, H.y); g.rotate(-0.5);
      if (T.type === 'glue') {
        g.fillStyle = T.color; rr(g, -3, -15, 34, 26, 9); g.fill(); g.fillStyle = 'rgba(255,255,255,.7)'; rr(g, 2, -11, 23, 6, 3); g.fill();
        g.fillStyle = '#fff'; g.beginPath(); g.moveTo(31, -9); g.lineTo(46, -3); g.lineTo(46, 0); g.lineTo(31, 6); g.fill(); g.strokeStyle = 'rgba(27,35,64,.55)'; g.lineWidth = 1.2; g.stroke();
      } else {
        g.fillStyle = '#ff7a1a'; rr(g, -18, -3.5, 44, 6.5, 3); g.fill(); g.fillStyle = '#c7d3df'; g.fillRect(24, -5.5, 9, 10.5);
        g.fillStyle = T.color; g.beginPath(); g.moveTo(33, -7); g.quadraticCurveTo(48, -9, 54, 0); g.quadraticCurveTo(46, 9, 33, 6.5); g.fill();
      }
      g.restore();
    }
  }
  const TIP = { glue: 46, brush: 50 };
  // Handposition, damit die Werkzeugspitze genau auf p liegt
  Raccoon.prototype.handFor = function (p) {
    const L = TIP[this.tool.type] * this.scale, a = -0.5; return { x: p.x - this.dir * Math.cos(a) * L, y: p.y - Math.sin(a) * L };
  };
  function ell(g, x, y, a, b) { g.beginPath(); g.ellipse(x, y, a, b, 0, 0, 7); g.fill(); }
  function rr(g, x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  function star5(g, x, y, r) { g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * 0.48 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); g.fill(); }
  function butterfly(g, x, y, c) { g.fillStyle = c; for (const s of [-1, 1]) { ell(g, x + s * 5, y - 3, 5, 4.4); ell(g, x + s * 4, y + 3, 3.4, 3.2); } g.fillStyle = '#fff'; ell(g, x, y, 1.6, 5); }
  window.Raccoon = Raccoon; window.Shapes = { ell, rr, star5, butterfly };
})();
