/* Der Y2K-Raum. Der ruhende Teil wird einmal vorgezeichnet, bewegte Teile kommen pro Bild dazu. */
(function () {
  'use strict';
  const { ell, rr, star5, butterfly } = window.Shapes;
  function chrome(g, x0, y0, x1, y1) {
    const c = g.createLinearGradient(x0, y0, x1, y1);
    [[0, '#fbfdff'], [0.3, '#b9c8d6'], [0.48, '#6f8299'], [0.54, '#e9f2f8'], [0.8, '#a5b6c7'], [1, '#f4f9fc']].forEach(s => c.addColorStop(s[0], s[1])); return c;
  }

  function drawStatic(g, L) {
    const { W, H, cx, floorTop: F, baseY, VS } = L;
    // Wand aus Kunststoffpaneelen
    let c = g.createLinearGradient(0, 0, 0, F); c.addColorStop(0, '#bfdfeb'); c.addColorStop(1, '#eaf6f9');
    g.fillStyle = c; g.fillRect(0, 0, W, F);
    const p = 92, off = (cx % p) - p / 2;
    for (let x = off - p; x < W + p; x += p) for (let y = F - p; y > -p; y -= p) {
      g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 2; rr(g, x + 4, y + 4, p - 8, p - 8, 22); g.stroke();
      const d = g.createRadialGradient(x + p / 2 + 8, y + p / 2 + 10, 4, x + p / 2, y + p / 2, 34); d.addColorStop(0, 'rgba(255,255,255,.55)'); d.addColorStop(0.75, 'rgba(160,205,222,.3)'); d.addColorStop(1, 'rgba(110,165,190,.28)');
      g.fillStyle = d; ell(g, x + p / 2, y + p / 2, 32, 32);
    }
    // Supergrafik: Streifen, die von der Wand über den Boden laufen
    const wy = F * 0.62;
    g.lineCap = 'butt'; g.lineJoin = 'round';
    [['#ff7a1a', 0], ['#ffffff', 20], ['#b6ee1c', 40]].forEach(([col, o]) => {
      g.strokeStyle = col; g.lineWidth = 20; g.beginPath(); g.moveTo(-20, wy + o); g.lineTo(W + 20, wy + o); g.stroke();
    });
    // Boden, glänzend mit Fluchtlinien
    c = g.createLinearGradient(0, F, 0, H); c.addColorStop(0, '#8fc6d9'); c.addColorStop(0.16, '#b9dfea'); c.addColorStop(1, '#e8f6f8');
    g.fillStyle = c; g.fillRect(0, F, W, H - F);
    g.save(); g.beginPath(); g.rect(0, F, W, H - F); g.clip();
    g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 2;
    for (let i = -14; i <= 14; i++) { g.beginPath(); g.moveTo(cx + i * 70, F); g.lineTo(cx + i * 230, H + 40); g.stroke(); }
    for (let k = 0; k < 9; k++) { const y = F + (H - F) * Math.pow(k / 8, 1.7); g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
    c = g.createLinearGradient(0, F, 0, F + 120); c.addColorStop(0, 'rgba(255,255,255,.55)'); c.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = c; // Fensterspiegelung
    g.beginPath(); g.ellipse(cx, F, 200 * VS, 105, 0, 0, Math.PI); g.fill(); g.restore();
    g.fillStyle = chrome(g, 0, F - 8, 0, F + 6); g.fillRect(0, F - 8, W, 13);

    // Rundes Fenster als Rahmen für die Vase
    const wr = L.winR, wyc = L.winY;
    g.fillStyle = 'rgba(40,90,120,.22)'; ell(g, cx + 5, wyc + 9, wr + 20, wr + 20);
    g.fillStyle = chrome(g, cx - wr, wyc - wr, cx + wr * 0.6, wyc + wr); ell(g, cx, wyc, wr + 19, wr + 19);
    g.fillStyle = '#5f7389'; ell(g, cx, wyc, wr + 3, wr + 3);
    c = g.createLinearGradient(0, wyc - wr, 0, wyc + wr); c.addColorStop(0, '#0f7fd0'); c.addColorStop(0.55, '#55bdf0'); c.addColorStop(1, '#d6f4ff'); g.fillStyle = c; ell(g, cx, wyc, wr, wr);
    for (let i = 0; i < 12; i++) { const a = Math.PI / 6 * i + 0.26; g.fillStyle = '#e6eef5'; ell(g, cx + Math.cos(a) * (wr + 11), wyc + Math.sin(a) * (wr + 11), 3.6, 3.6); }
    // Boden wieder über das Fenster
    if (wyc + wr + 20 > F) { /* Fenster endet laut Layout über der Leiste */ }

    const wide = W > 1050;
    // CDs an der linken Wand
    const cdx = wide ? 110 : 62, cdr = wide ? 34 : 29;
    [[0, F * 0.27], [cdr * 2.3, F * 0.36], [0, F * 0.47]].forEach(([dx, y], i) => { if (wide || i !== 1) cd(g, cdx + dx, y, cdr, i); });
    // Poster rechts
    const pw = wide ? 128 : 92, ph = pw * 1.25, px = W - (wide ? 210 : 112), py = wide ? F * 0.17 : F * 0.2;
    g.save(); g.translate(px + pw / 2, py + ph / 2); g.rotate(0.04); g.fillStyle = 'rgba(30,70,100,.25)'; rr(g, -pw / 2 + 4, -ph / 2 + 6, pw, ph, 8); g.fill();
    c = g.createLinearGradient(0, -ph / 2, 0, ph / 2); c.addColorStop(0, '#ff9ac9'); c.addColorStop(1, '#ff4b9b'); g.fillStyle = c; rr(g, -pw / 2, -ph / 2, pw, ph, 8); g.fill();
    g.fillStyle = 'rgba(255,255,255,.35)'; for (let i = 0; i < 4; i++) { g.strokeStyle = 'rgba(255,255,255,.4)'; g.lineWidth = 4; g.beginPath(); g.arc(0, -8, 16 + i * 13, 0, 7); g.stroke(); }
    g.save(); g.translate(0, -8); g.scale(pw / 44, pw / 44); butterfly(g, 0, 0, '#ffd21f'); g.restore();
    g.fillStyle = '#fff'; g.font = `${pw * 0.19}px Gugi, sans-serif`; g.textAlign = 'center'; g.fillText('2000', 0, ph / 2 - 11); g.restore();

    if (wide) { desk(g, L); chair(g, W - 175, F + 62); }
    lampBase(g, L);
    rug(g, cx, baseY + 26 * VS, 262 * VS, 74 * VS);
  }

  function cd(g, x, y, r, i) {
    g.save(); g.translate(x, y); g.fillStyle = 'rgba(40,90,120,.25)'; ell(g, 3, 5, r, r);
    if (g.createConicGradient) {
      const c = g.createConicGradient(i * 1.4, 0, 0);
      ['#f4fbff', '#ffd1e8', '#fff3b0', '#c9f7d6', '#bfe9ff', '#d8dfe8', '#f4fbff', '#ffe0c2', '#c8f5f0', '#e8eef5', '#f4fbff'].forEach((q, k, a) => c.addColorStop(k / (a.length - 1), q)); g.fillStyle = c;
    } else g.fillStyle = '#dfe9f1';
    ell(g, 0, 0, r, r); g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 1.5; g.beginPath(); g.arc(0, 0, r - 1, 0, 7); g.stroke();
    g.fillStyle = 'rgba(120,145,170,.5)'; ell(g, 0, 0, r * 0.32, r * 0.32); g.fillStyle = '#cfe8f1'; ell(g, 0, 0, r * 0.15, r * 0.15); g.restore();
  }

  function desk(g, L) { // Blob-Tisch mit durchsichtigem Röhrenmonitor
    const x = L.desk.x, y = L.desk.y;
    g.fillStyle = 'rgba(20,60,90,.18)'; ell(g, x, y + 78, 118, 15);
    g.fillStyle = chrome(g, x - 90, 0, x - 78, 0); g.fillRect(x - 86, y, 9, 76); g.fillStyle = chrome(g, x + 78, 0, x + 88, 0); g.fillRect(x + 78, y, 9, 76);
    const t = g.createLinearGradient(0, y - 10, 0, y + 10); t.addColorStop(0, '#fff'); t.addColorStop(1, '#bcd0dc'); g.fillStyle = t; rr(g, x - 122, y - 9, 244, 18, 9); g.fill();
    // Monitorgehäuse: aufrechtes Oval mit Fuß
    g.fillStyle = 'rgba(255,122,26,.5)'; rr(g, x - 34, y - 26, 68, 18, 9); g.fill();
    const b = g.createLinearGradient(x - 70, 0, x + 70, 0); b.addColorStop(0, '#ffb067'); b.addColorStop(0.3, '#ff9138'); b.addColorStop(1, '#e85d00');
    g.fillStyle = b; g.beginPath(); g.ellipse(x, y - 74, 76, 58, 0, 0, 7); g.fill();
    g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 4; g.beginPath(); g.ellipse(x, y - 74, 70, 52, 0, 3.5, 4.7); g.stroke();
    g.fillStyle = '#eef4f8'; rr(g, x - 52, y - 111, 104, 74, 20); g.fill();
    g.fillStyle = '#e4edf3'; rr(g, x + 74, y - 17, 34, 10, 5); g.fill(); // Maus
  }
  function screen(g, L, t) { // laufender Equalizer
    const x = L.desk.x, y = L.desk.y; g.save(); rr(g, x - 45, y - 105, 90, 62, 14); g.clip();
    const c = g.createLinearGradient(0, y - 105, 0, y - 43); c.addColorStop(0, '#0b3f8f'); c.addColorStop(1, '#0a86c9'); g.fillStyle = c; g.fillRect(x - 50, y - 110, 100, 75);
    for (let i = 0; i < 9; i++) { const h = 10 + 30 * Math.abs(Math.sin(t * 1.5 + i * 1.3) * Math.sin(t * 0.8 + i * 0.6)); for (let k = 0; k < h; k += 6) { g.fillStyle = k > 26 ? '#ff7a1a' : '#b6ee1c'; g.fillRect(x - 40 + i * 9, y - 50 - k, 7, 4); } }
    g.fillStyle = 'rgba(255,255,255,.18)'; g.beginPath(); g.ellipse(x - 20, y - 105, 52, 26, -0.2, 0, 7); g.fill(); g.restore();
  }

  function chair(g, x, y) { // aufblasbarer Sessel
    g.fillStyle = 'rgba(20,60,90,.18)'; ell(g, x, y + 66, 118, 17);
    const puff = (px, py, a, b) => {
      const c = g.createRadialGradient(px - a * 0.35, py - b * 0.5, 4, px, py, Math.max(a, b) * 1.1); c.addColorStop(0, 'rgba(244,255,190,.96)'); c.addColorStop(0.45, 'rgba(190,240,50,.86)'); c.addColorStop(1, 'rgba(120,185,0,.9)');
      g.fillStyle = c; rr(g, px - a, py - b, a * 2, b * 2, Math.min(a, b) * 0.85); g.fill(); g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 2; g.stroke();
      g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(px - a * 0.6, py - b * 0.62); g.lineTo(px - a * 0.05, py - b * 0.68); g.stroke();
    };
    puff(x, y - 40, 88, 52); puff(x, y + 32, 78, 32); puff(x - 84, y + 16, 27, 45); puff(x + 84, y + 16, 27, 45);
  }

  function lampBase(g, L) {
    const { x, y } = L.lamp;
    g.fillStyle = 'rgba(20,60,90,.18)'; ell(g, x, y + 8, 38, 8);
    g.fillStyle = chrome(g, x - 28, 0, x + 28, 0); g.beginPath(); g.moveTo(x - 17, y - 46); g.lineTo(x + 17, y - 46); g.lineTo(x + 29, y + 6); g.quadraticCurveTo(x, y + 14, x - 29, y + 6); g.fill();
    g.beginPath(); g.moveTo(x - 9, y - 172); g.lineTo(x + 9, y - 172); g.lineTo(x + 13, y - 146); g.lineTo(x - 13, y - 146); g.fill();
  }
  function lamp(g, L, t) {
    const { x, y } = L.lamp; g.save(); g.beginPath(); g.moveTo(x - 12, y - 147); g.lineTo(x + 12, y - 147); g.bezierCurveTo(x + 34, y - 88, x + 26, y - 60, x + 17, y - 45); g.lineTo(x - 17, y - 45); g.bezierCurveTo(x - 26, y - 60, x - 34, y - 88, x - 12, y - 147);
    const c = g.createLinearGradient(0, y - 147, 0, y - 45); c.addColorStop(0, '#ffc3de'); c.addColorStop(1, '#ff8a3a'); g.fillStyle = c; g.fill(); g.clip();
    g.fillStyle = '#ff3d8f'; ell(g, x, y - 44, 22, 9);
    for (let i = 0; i < 5; i++) { const q = (t * 0.045 * (1 + i * 0.17) + i * 0.23) % 1, s = Math.sin(q * Math.PI); ell(g, x + Math.sin(t * 0.5 + i * 2) * 8, y - 46 - Math.sin(q * Math.PI) * (40 + i * 13), 6 + s * 6, 7 + s * 7); }
    g.fillStyle = 'rgba(255,255,255,.45)'; ell(g, x - 10, y - 95, 3, 28); g.restore();
  }

  function rug(g, x, y, a, b) { // flauschiger Kreisteppich
    const rings = ['#ff7a1a', '#fff', '#ff5fa8', '#fff'];
    g.fillStyle = 'rgba(20,60,90,.16)'; ell(g, x, y + 7, a + 6, b + 5);
    rings.forEach((col, i) => {
      const k = 1 - i * 0.15; g.strokeStyle = col; g.lineWidth = 3; g.fillStyle = col; ell(g, x, y, a * k, b * k);
      g.beginPath(); for (let q = 0; q < 240; q++) { const w = q / 240 * Math.PI * 2, r = 1 + Math.random() * 0.035; g.moveTo(x + Math.cos(w) * a * k * 0.97, y + Math.sin(w) * b * k * 0.97); g.lineTo(x + Math.cos(w) * a * k * r, y + Math.sin(w) * b * k * r + 2); } g.stroke();
    });
  }

  function clouds(g, L, t) {
    const { cx, winY, winR } = L; g.save(); g.beginPath(); g.arc(cx, winY, winR, 0, 7); g.clip(); g.fillStyle = 'rgba(255,255,255,.88)';
    for (let i = 0; i < 4; i++) { const w = winR * 2 + 220, x = cx - winR - 110 + ((t * (5 + i * 1.6) + i * 217) % w), y = winY - winR * 0.62 + i * winR * 0.36, s = 0.7 + i * 0.13; ell(g, x, y, 40 * s, 13 * s); ell(g, x - 14 * s, y - 10 * s, 19 * s, 15 * s); ell(g, x + 12 * s, y - 14 * s, 23 * s, 19 * s); }
    g.fillStyle = 'rgba(255,255,255,.16)'; g.beginPath(); g.moveTo(cx - winR, winY + 20); g.lineTo(cx - 20, winY - winR); g.lineTo(cx + 40, winY - winR); g.lineTo(cx - winR, winY + 90); g.fill(); g.restore();
  }

  function podium(g, L, t, glow) {
    const { cx, baseY, VS } = L, a = 100 * VS, b = 21 * VS, h = 30 * VS;
    g.fillStyle = 'rgba(20,40,80,.25)'; ell(g, cx, baseY + h + 6, a + 14, b + 5);
    g.fillStyle = chrome(g, cx - a, 0, cx + a, 0); g.beginPath(); g.moveTo(cx - a, baseY); g.lineTo(cx - a - 8, baseY + h); g.ellipse(cx, baseY + h, a + 8, b + 2, 0, Math.PI, 0, true); g.lineTo(cx + a, baseY); g.fill();
    g.strokeStyle = `rgba(31,192,238,${0.55 + 0.35 * Math.sin(t * 2.4)})`; g.lineWidth = 5; g.beginPath(); g.ellipse(cx, baseY + h * 0.52, a + 4, b + 1, 0, 0.12, Math.PI - 0.12); g.stroke();
    g.fillStyle = '#f7fbfd'; ell(g, cx, baseY, a, b); g.fillStyle = '#9db2c4'; ell(g, cx, baseY + 1, a * 0.86, b * 0.84); g.fillStyle = '#17324f'; ell(g, cx, baseY + 1, a * 0.82, b * 0.78);
    if (glow > 0) { const c = g.createRadialGradient(cx, baseY, 5, cx, baseY, a * 0.8); c.addColorStop(0, `rgba(140,240,255,${0.95 * glow})`); c.addColorStop(1, 'rgba(31,192,238,0)'); g.save(); g.translate(0, baseY); g.scale(1, 0.24); g.translate(0, -baseY); g.fillStyle = c; ell(g, cx, baseY, a * 0.8, a * 0.8); g.restore(); }
  }
  window.Room = { drawStatic, screen, lamp, clouds, podium };
})();
