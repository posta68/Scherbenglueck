/* Vase: Form, zufälliger Bruch in Scherben, Marmor und neue Glasur */
(function () {
  'use strict';
  const VW = 240, VH = 340, TS = 3; // Vasenmaße in Einheiten, TS = Texturauflösung

  // Halbe Breite der Vase auf Höhe y (0 = Rand oben, 340 = Fuß)
  const PROFILE = [[0, 57], [10, 59], [28, 46], [58, 38], [92, 56], [136, 96], [174, 109], [214, 101], [262, 68], [300, 46], [320, 50], [340, 59]];
  function halfWidth(y) {
    y = Math.max(0, Math.min(VH, y));
    let i = 0;
    while (i < PROFILE.length - 2 && y > PROFILE[i + 1][0]) i++;
    const p = k => PROFILE[Math.max(0, Math.min(PROFILE.length - 1, k))];
    const a = p(i), b = p(i + 1), h = b[0] - a[0], t = (y - a[0]) / h;
    const slope = k => (p(k + 1)[1] - p(k - 1)[1]) / (p(k + 1)[0] - p(k - 1)[0]);
    const t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * a[1] + (t3 - 2 * t2 + t) * h * slope(i) +
      (3 * t2 - 2 * t3) * b[1] + (t3 - t2) * h * slope(i + 1);
  }

  const rand = (a, b) => a + Math.random() * (b - a);
  function shuffle(a) {
    for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }

  /* Die drei Kleber und ihre Bruchkanten */
  const GLUES = {
    sorgsam: { name: 'Sorgsam', color: '#a4e012', dark: '#4c7000', edge: 'feine Zacken' },
    vertrauen: { name: 'Vertrauen', color: '#ff8a1f', dark: '#9a4300', edge: 'ein großer Bogen' },
    kommunikation: { name: 'Kommunikation', color: '#1fc0ee', dark: '#00617f', edge: 'Wellen hin und her' }
  };
  const GLUE_KEYS = Object.keys(GLUES);

  // Bruchmuster je Schwierigkeit: Teilungen (u von -1 bis 1) pro Reihe
  const LAYOUTS = {
    6: { ys: [98, 178, 262], rows: [[], [-0.22], [0.24], []] },
    9: { ys: [90, 172, 254], rows: [[], [-0.46, 0.26], [-0.1, 0.52], [-0.38]] },
    12: { ys: [84, 145, 212, 278], rows: [[], [-0.4, 0.34], [-0.6, -0.06, 0.58], [-0.32, 0.27], []] }
  };

  function edgePoints(P, Q, glue) {
    const base = t => { const u = P.u + (Q.u - P.u) * t, y = P.y + (Q.y - P.y) * t; return [u * halfWidth(y), y]; };
    const a = base(0), b = base(1);
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const nx = -(b[1] - a[1]) / L, ny = (b[0] - a[0]) / L;
    const env = t => Math.min(1, t / 0.08, (1 - t) / 0.08);
    const out = [a];
    const add = (t, o) => { const p = base(t); out.push([p[0] + nx * o, p[1] + ny * o]); };
    const sign = Math.random() < 0.5 ? -1 : 1;
    if (glue === 'sorgsam') {
      const n = Math.max(6, Math.round(L / 4.1));
      for (let i = 1; i < n; i++) add((i + rand(-0.22, 0.22)) / n, sign * (i % 2 ? 1 : -1) * rand(2, 3.4));
    } else if (glue === 'vertrauen') {
      const A = Math.min(17, L * 0.27);
      for (let i = 1; i < 28; i++) add(i / 28, sign * A * Math.sin(Math.PI * i / 28));
    } else {
      const waves = Math.max(1.5, Math.round(L / 13.5) / 2), n = waves * 16;
      for (let i = 1; i < n; i++) add(i / n, sign * 6.6 * env(i / n) * Math.sin(2 * Math.PI * waves * i / n));
    }
    out.push(b);
    return out;
  }

  /* Zerlegt die Vase. Jede Bruchkante gehört zu genau zwei Scherben. */
  function breakVase(count) {
    const L = LAYOUTS[count], R = L.rows.length;
    const flip = Math.random() < 0.5 ? -1 : 1;
    const rows = L.rows.map(r => r.map(u => u * flip).sort((a, b) => a - b));
    const lines = [];
    const top = rows.map(r => r.map(u => ({ u: u + rand(-0.05, 0.05) })));
    const bottom = rows.map((r, i) => r.map((u, k) => ({ u: top[i][k].u + rand(-0.09, 0.09) })));
    for (let i = 0; i <= R; i++) {
      const y0 = i === 0 ? 0 : i === R ? VH : L.ys[i - 1];
      const inner = i > 0 && i < R;
      const verts = [{ u: -1 }, ...(i > 0 ? bottom[i - 1] : []), ...(i < R ? top[i] : []), { u: 1 }].sort((a, b) => a.u - b.u);
      const tilt = rand(-9, 9);
      verts.forEach((v, k) => { v.y = y0 + (inner ? v.u * tilt + (k % 2 ? 1 : -1) * rand(1, 7) : 0); });
      lines.push(verts);
    }
    const edges = [], shards = [], cell = [];
    rows.forEach((r, i) => { cell[i] = []; for (let k = 0; k <= r.length; k++) { const s = { id: shards.length, edges: [], row: i }; shards.push(s); cell[i].push(s); } });
    const addEdge = (P, Q, a, b) => { const e = { id: edges.length, P, Q, a: a.id, b: b.id, glued: false }; edges.push(e); a.edges.push(e.id); b.edges.push(e.id); return e; };
    const cellAt = (i, u, side) => { const arr = side === 'top' ? top[i] : bottom[i]; let k = 0; while (k < arr.length && u > arr[k].u) k++; return cell[i][k]; };
    const hor = lines.map((v, i) => {
      if (i === 0 || i === R) return null;
      const list = [];
      for (let k = 0; k < v.length - 1; k++) {
        const m = (v[k].u + v[k + 1].u) / 2;
        list.push(addEdge(v[k], v[k + 1], cellAt(i - 1, m, 'bottom'), cellAt(i, m, 'top')));
      }
      return list;
    });
    const ver = rows.map((r, i) => r.map((_, k) => addEdge(top[i][k], bottom[i][k], cell[i][k], cell[i][k + 1])));
    // Kleber gleichmäßig verteilen
    const bag = shuffle(edges.map((_, i) => GLUE_KEYS[i % 3]));
    edges.forEach((e, i) => {
      e.glue = bag[i];
      e.pts = edgePoints(e.P, e.Q, e.glue);
      const m = e.pts[e.pts.length >> 1]; e.mx = m[0]; e.my = m[1];
    });
    const side = (y1, y2, s) => { const o = []; const n = 24; for (let i = 0; i <= n; i++) { const y = y1 + (y2 - y1) * i / n; o.push([s * halfWidth(y), y]); } return o; };
    rows.forEach((r, i) => {
      cell[i].forEach((s, k) => {
        const tl = k ? top[i][k - 1] : lines[i][0], tr = k < r.length ? top[i][k] : lines[i][lines[i].length - 1];
        const bl = k ? bottom[i][k - 1] : lines[i + 1][0], br = k < r.length ? bottom[i][k] : lines[i + 1][lines[i + 1].length - 1];
        const run = (li, a, b) => {
          if (!hor[li]) return [[a.u * halfWidth(a.y), a.y], [b.u * halfWidth(b.y), b.y]];
          const v = lines[li]; let o = [];
          for (let q = v.indexOf(a); q < v.indexOf(b); q++) o = o.concat(hor[li][q].pts);
          return o;
        };
        s.pts = [].concat(
          run(i, tl, tr),
          k < r.length ? ver[i][k].pts : side(tr.y, br.y, 1),
          run(i + 1, bl, br).slice().reverse(),
          k ? ver[i][k - 1].pts.slice().reverse() : side(bl.y, tl.y, -1));
        let A = 0, cx = 0, cy = 0, x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
        s.pts.forEach((p, q) => {
          const n = s.pts[(q + 1) % s.pts.length], c = p[0] * n[1] - n[0] * p[1];
          A += c; cx += (p[0] + n[0]) * c; cy += (p[1] + n[1]) * c;
          x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]);
        });
        s.cx = cx / (3 * A); s.cy = cy / (3 * A);
        s.box = [x0, y0, x1, y1];
        s.path = toPath(s.pts);
      });
    });
    edges.forEach(e => { e.path = toPath(e.pts, true); });
    return { shards, edges };
  }

  function toPath(pts, open) {
    const p = new Path2D(); pts.forEach((q, i) => i ? p.lineTo(q[0], q[1]) : p.moveTo(q[0], q[1]));
    if (!open) p.closePath(); return p;
  }
  const silhouette = (() => {
    const pts = [];
    for (let y = 0; y <= VH; y += 4) pts.push([halfWidth(y), y]);
    for (let y = VH; y >= 0; y -= 4) pts.push([-halfWidth(y), y]);
    return toPath(pts);
  })();

  /* Rauschen für Marmor */
  const PERM = shuffle([...Array(256).keys()]); const P2 = PERM.concat(PERM);
  const VAL = PERM.map(() => Math.random());
  function noise(x, y, z) {
    const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
    let fx = x - xi, fy = y - yi, fz = z - zi;
    fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); fz = fz * fz * (3 - 2 * fz);
    const h = (a, b, c) => VAL[P2[P2[P2[(xi + a) & 255] + ((yi + b) & 255)] + ((zi + c) & 255)]];
    const l = (a, b, t) => a + (b - a) * t;
    return l(l(l(h(0, 0, 0), h(1, 0, 0), fx), l(h(0, 1, 0), h(1, 1, 0), fx), fy),
      l(l(h(0, 0, 1), h(1, 0, 1), fx), l(h(0, 1, 1), h(1, 1, 1), fx), fy), fz);
  }
  const fbm = (x, y, z) => noise(x, y, z) * 0.55 + noise(x * 2.1, y * 2.1, z + 7) * 0.28 + noise(x * 4.3, y * 4.3, z + 13) * 0.17;
  const hex = c => [1, 3, 5].map(i => parseInt(c.substr(i, 2), 16));
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const sm = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };

  function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function pixels(w, h, fn) {
    const c = canvas(w, h), g = c.getContext('2d'), im = g.createImageData(w, h), d = im.data;
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) { const p = fn(x, y); d[i] = p[0]; d[i + 1] = p[1]; d[i + 2] = p[2]; d[i + 3] = p.length > 3 ? p[3] : 255; }
    g.putImageData(im, 0, 0); return c;
  }

  // Lila-weiß-goldener Marmor
  function marble() {
    const s = 2, W = hex('#fbf8ff'), L = hex('#c9a5f2'), V = hex('#7a35c4'), D = hex('#45157f'), G = hex('#e2ac35'), GH = hex('#fff0b0');
    const o = Math.random() * 90;
    return pixels(VW * s, VH * s, (px, py) => {
      const x = px / s / 62 + o, y = py / s / 62;
      const wx = fbm(x, y, 1) * 2.6, wy = fbm(x + 5, y + 3, 4) * 2.6;
      const f = fbm(x + wx, y * 0.9 + wy, 2);
      let c = mix(W, L, sm(0.36, 0.5, f)); c = mix(c, V, sm(0.48, 0.58, f)); c = mix(c, D, sm(0.62, 0.76, f));
      const white = Math.abs(fbm(x * 1.2 + wy, y * 1.2 + wx, 9) - 0.5);
      c = mix(W, c, sm(0.004, 0.022, white));
      const vein = Math.abs(fbm(x * 0.8 + wx * 0.8, y * 0.8 + wy * 0.7, 17) - 0.49);
      c = mix(mix(G, GH, noise(x * 9, y * 9, 3)), c, sm(0.008, 0.02, vein));
      return c;
    });
  }

  // Licht und Schatten der runden Form, liegt über jeder Bemalung
  const shade = pixels(VW * 2, VH * 2, (px, py) => {
    const y = py / 2, n = (px / 2 - VW / 2) / halfWidth(y);
    if (Math.abs(n) > 1.05) return [0, 0, 0, 0];
    const hl = Math.exp(-Math.pow((n + 0.42) / 0.13, 2)) * 0.55 + Math.exp(-Math.pow((n - 0.66) / 0.07, 2)) * 0.2;
    const dark = Math.pow(Math.max(0, n * 0.85 + 0.12), 2.6) * 0.55 + Math.pow(Math.abs(Math.min(0, n)), 6) * 0.32;
    if (hl > dark) return [255, 255, 255, (hl - dark) * 255];
    return [38, 12, 84, (dark - hl) * 255];
  });

  function goldTrim(g) { // goldener Rand und Fuß, g in Vaseneinheiten mit Mitte x=0
    const gr = g.createLinearGradient(-60, 0, 60, 0);
    [[0, '#8f5f0c'], [0.25, '#fff3b8'], [0.45, '#dba02a'], [0.7, '#ffe28a'], [1, '#8f5f0c']].forEach(s => gr.addColorStop(s[0], s[1]));
    g.fillStyle = gr; g.fillRect(-70, 0, 140, 9); g.fillRect(-70, 330, 140, 10); g.fillRect(-70, 52, 140, 3);
  }

  function oldTexture() {
    const c = canvas(VW * TS, VH * TS), g = c.getContext('2d');
    g.drawImage(marble(), 0, 0, c.width, c.height);
    g.setTransform(TS, 0, 0, TS, VW * TS / 2, 0); goldTrim(g);
    g.drawImage(shade, -VW / 2, 0, VW, VH);
    return c;
  }

  // Neue Glasur aus den gewählten Farben, nahtlos drehbar
  function newTexture(colors) {
    const cols = colors.map(hex), n = cols.length, W = 480, H = 510, o = Math.random() * 50;
    const c = pixels(W, H, (px, py) => {
      const a = px / W * Math.PI * 2, X = Math.cos(a) * 1.15 + o, Z = Math.sin(a) * 1.15 + 9, y = py / H * 3.1;
      const w = fbm(X, y, Z), w2 = fbm(X + 4, y + w * 2, Z + 2);
      let f = ((py / H) * n * 0.98 + (w2 - 0.5) * 5.2 + 40 * n) % n;
      const i = f | 0, t = f - i;
      let col = mix(cols[i], cols[(i + 1) % n], sm(0.55, 1, t));
      const rib = Math.abs(t - 0.5);
      col = mix([255, 255, 255], col, sm(0.0, 0.05, rib) * 0.75 + 0.25);
      const v = Math.abs(w - 0.5);
      return mix([255, 224, 120], col, sm(0.003, 0.012, v));
    });
    const g = c.getContext('2d');
    for (let i = 0; i < 46; i++) { const x = rand(14, W - 14), y = rand(20, H - 20), r = rand(2, 7); g.fillStyle = 'rgba(255,255,255,.92)'; star(g, x, y, r); }
    return c;
  }
  function star(g, x, y, r) {
    g.beginPath(); g.moveTo(x, y - r);
    g.quadraticCurveTo(x, y, x + r, y); g.quadraticCurveTo(x, y, x, y + r); g.quadraticCurveTo(x, y, x - r, y); g.quadraticCurveTo(x, y, x, y - r); g.fill();
  }
  // Zeichnet die neue Vase wie auf einer Drehscheibe
  function drawNew(g, tex, spin) {
    g.save(); g.clip(silhouette);
    const N = 44, w = tex.width;
    for (let i = 0; i < N; i++) {
      const n0 = -1 + 2 * i / N, n1 = -1 + 2 * (i + 1) / N;
      const a0 = Math.asin(n0) / (2 * Math.PI), a1 = Math.asin(Math.min(1, n1)) / (2 * Math.PI);
      let sx = ((a0 + spin) % 1 + 1) % 1 * w; const sw = Math.max(1, (a1 - a0) * w);
      if (sx + sw > w) sx = w - sw;
      g.drawImage(tex, sx, 0, sw, tex.height, n0 * 112, 0, 224 / N + 0.6, VH);
    }
    goldTrim(g); g.drawImage(shade, -VW / 2, 0, VW, VH); g.restore();
  }

  /* Scherbenbilder: "loose" mit Bruchdicke für den Boden, "flat" für die Mitte */
  function makeSprites(shard, tex) {
    const [x0, y0, x1, y1] = shard.box, m = 8;
    const mk = loose => {
      const c = canvas((x1 - x0 + 2 * m) * TS, (y1 - y0 + 2 * m) * TS), g = c.getContext('2d');
      const T = () => g.setTransform(TS, 0, 0, TS, (m - x0) * TS, (m - y0) * TS);
      T(); g.lineJoin = 'round';
      if (loose) {
        g.translate(2.2, 4); g.fillStyle = '#5b3d86'; g.fill(shard.path); T();
        g.translate(1.2, 2.2); g.fillStyle = '#efe4d6'; g.fill(shard.path); T();
      }
      g.save(); g.clip(shard.path); g.drawImage(tex, -VW / 2, 0, VW, VH);
      if (loose) { g.lineWidth = 3.4; g.strokeStyle = 'rgba(255,255,255,.75)'; g.stroke(shard.path); }
      g.restore();
      if (loose) { g.lineWidth = 1.1; g.strokeStyle = '#34135e'; g.stroke(shard.path); }
      return c;
    };
    shard.loose = mk(true); shard.flat = mk(false); shard.m = m;
  }
  function drawShard(g, s, loose) { // in Vaseneinheiten
    const c = loose ? s.loose : s.flat; g.drawImage(c, s.box[0] - s.m, s.box[1] - s.m, c.width / TS, c.height / TS);
  }

  window.Vase = { VW, VH, TS, GLUES, GLUE_KEYS, halfWidth, breakVase, silhouette, oldTexture, newTexture, drawNew, makeSprites, drawShard, shade, star, canvas, rand, shuffle };
})();
