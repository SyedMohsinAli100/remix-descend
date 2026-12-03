// The things that live in the water, part 2: the whale and calf, the giant eye,
// the glass ruins (towers, drifting panes, and the walls you fly through), and the hot vents.
(() => {
  const TAU = Math.PI * 2;
  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  const smooth = x => { x = clamp(x); return x * x * (3 - 2 * x); };
  const { make, draw } = Creatures;

  // ---- the whale: a huge slow silhouette that crosses the whole screen ----
  make.whale = () => ({ layer: 1, z: .5, cull: 2.8 });
  make.calf = () => ({ layer: 1, z: .52, cull: 2.8 });

  function whale(e, R, q, scale, yAdd) {
    const { g, W, H, u, t } = R;
    const L = Math.min(W * 1.05, H * 1.6) * scale;
    const cx = lerp(1.5, -.65, q) * W, cy = H * (.38 + .06 * Math.sin(q * 4 + e.seed)) + yAdd;
    if (cx + L < 0 || cx - L > W) return;
    const lit = R.light(cx, cy, L * .6);
    const body = f => {                       // thickness along the body, 0 = nose, 1 = tail
      return L * .1 * Math.pow(Math.sin(Math.PI * Math.pow(f, .5)), .8) * (1 - .45 * f);
    };
    const bend = f => Math.sin(t * 1.1 - f * 3.4 + e.seed) * L * .056 * f * f;
    const N = 28, top = [], bot = [];
    for (let i = 0; i <= N; i++) {
      const f = i / N, x = (f - .5) * L, by = bend(f), th = body(f);
      top.push([x, by - th * .9]); bot.push([x, by + th * 1.1]);
    }
    const tx = L * .5, ty = bend(1), fl = L * .1;
    g.save();
    g.translate(cx, cy);
    g.beginPath();
    top.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]));
    g.lineTo(tx + fl * .2, ty - fl * .15);                  // the tail fins
    g.lineTo(tx + fl * .5, ty - fl); g.lineTo(tx + fl * .95, ty - fl * .85); g.lineTo(tx + fl * .45, ty);
    g.lineTo(tx + fl * .95, ty + fl * .85); g.lineTo(tx + fl * .5, ty + fl); g.lineTo(tx + fl * .2, ty + fl * .15);
    for (let i = N; i >= 0; i--) g.lineTo(bot[i][0], bot[i][1]);
    g.closePath();
    const grad = g.createLinearGradient(0, -L * .1, 0, L * .12);
    grad.addColorStop(0, 'rgba(20,48,96,.95)'); grad.addColorStop(1, 'rgba(40,82,138,.9)');
    g.fillStyle = grad; g.fill();
    g.strokeStyle = `hsla(205,70%,68%,${.28 + lit * .5})`; g.lineWidth = 2 * u; g.stroke();
    // belly pleats
    g.strokeStyle = 'rgba(130,180,235,.14)'; g.lineWidth = u;
    g.beginPath();
    for (let j = 1; j <= 6; j++) {
      for (let i = 3; i <= 15; i++) {
        const f = i / N, y = bend(f) + body(f) * (.2 + j * .15), x = (f - .5) * L;
        i === 3 ? g.moveTo(x, y) : g.lineTo(x, y);
      }
    }
    g.stroke();
    const fin = (f) => ({ x: (f - .5) * L, y: bend(f) + body(f) });        // flipper
    const a = fin(.3), b = fin(.46);
    g.fillStyle = 'rgba(34,72,124,.9)';
    g.beginPath(); g.moveTo(a.x, a.y); g.quadraticCurveTo(a.x + L * .05, a.y + L * .16, b.x + L * .03, b.y + L * .12);
    g.quadraticCurveTo(b.x + L * .01, b.y + L * .03, b.x, b.y); g.closePath(); g.fill(); g.stroke();
    // glowing speckles along the side, and the eye
    g.globalCompositeOperation = 'lighter';
    for (let i = 2; i < 24; i += 1) {
      const f = i / N, x = (f - .5) * L, y = bend(f) - body(f) * .15;
      const tw = .5 + .5 * Math.sin(t * 1.6 + i * 1.7);
      R.glow(x, y, 7 * u, 190, (.25 + .4 * tw) * (.6 + lit), 70, 65);
    }
    R.glow((.06 - .5) * L, bend(.06) - body(.06) * .1, 9 * u, 45, .8, 80, 70);
    g.restore();
  }

  draw.whale = (e, R) => {
    const q = (R.D - (e.wy - 2.1)) / 4.2;
    if (q < -.1 || q > 1.1) return;
    if (!e.sang && q > .1 && q < .6) { e.sang = true; if (R.cb.whale) R.cb.whale(); }
    if (q < 0) e.sang = false;
    whale(e, R, q, 1, 0);
  };
  draw.calf = (e, R) => {
    const q = (R.D - (e.wy - 2.1)) / 4.2 - .07;
    if (q < -.1 || q > 1.1) return;
    whale(e, R, q, .4, R.H * .17);
  };

  // ---- the giant eye in the trench: slowly opens, follows your lantern, then closes ----
  make.eye = () => ({ layer: 1, z: .25, cull: 1.9, r: .3 });
  draw.eye = (e, R) => {
    const { g, W, H, u, lamp, t } = R;
    const p = (R.D - (e.wy - 1.5)) / 3;
    if (p <= 0 || p >= 1) return;
    if (!e.sang && p > .12) { e.sang = true; if (R.cb && R.cb.eye) R.cb.eye(); }
    const open = Math.pow(Math.sin(Math.PI * p), 1.1);
    const cx = W * (.5 + (e.x - .5) * .3), cy = H * .5 + (e.wy - R.D) * H * .12;
    const r = e.r * Math.min(W, H) * (.8 + .2 * open);
    const look = lamp.on ? [clamp((lamp.x - cx) / W, -1, 1), clamp((lamp.y - cy) / H, -1, 1)] : [0, 0];
    const px = cx + look[0] * r * .28, py = cy + look[1] * r * .28;
    g.save();
    g.globalCompositeOperation = 'lighter';
    R.glow(cx, cy, r * 3, 40, .16 * open, 80, 50);
    g.globalCompositeOperation = 'source-over';
    g.beginPath(); g.ellipse(cx, cy, r * 1.15, r * 1.15 * clamp(open * 1.5), 0, 0, TAU); g.clip();   // the eyelid
    g.fillStyle = `rgba(6,10,18,${.9 * open})`; g.fillRect(cx - r * 1.3, cy - r * 1.3, r * 2.6, r * 2.6);
    const ir = g.createRadialGradient(px, py, r * .1, cx, cy, r);
    ir.addColorStop(0, `hsla(48,90%,62%,${.9 * open})`);
    ir.addColorStop(.55, `hsla(32,85%,40%,${.75 * open})`);
    ir.addColorStop(.9, `hsla(20,60%,14%,${.5 * open})`);
    ir.addColorStop(1, 'hsla(20,60%,10%,0)');
    g.fillStyle = ir; g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.fill();
    g.strokeStyle = `hsla(40,80%,75%,${.1 * open})`; g.lineWidth = u;
    g.beginPath();
    for (let i = 0; i < 28; i++) {
      const a = i / 28 * TAU + Math.sin(i * 7) * .1;
      g.moveTo(px + Math.cos(a) * r * .28, py + Math.sin(a) * r * .28);
      g.lineTo(cx + Math.cos(a) * r * .92, cy + Math.sin(a) * r * .92);
    }
    g.stroke();
    g.fillStyle = `rgba(0,0,0,${.96 * open})`;                            // the pupil, a tall slit
    g.beginPath(); g.ellipse(px, py, r * (.07 + .09 * (1 - open)), r * .56, 0, 0, TAU); g.fill();
    g.fillStyle = `rgba(255,250,230,${.35 * open})`;
    g.beginPath(); g.ellipse(cx - r * .3, cy - r * .32, r * .06, r * .035, -.6, 0, TAU); g.fill();
    g.restore();
  };

  // ---- glass ruins: far towers with lit windows ----
  make.tower = (e, rule, z, rng) => {
    const w = .05 + rng() * .08, windows = [];
    for (let i = 0; i < 60; i++) if (rng() < .4) windows.push({ c: rng(), r: rng(), ph: Math.floor(rng() * 3) });
    return { w, windows, hue: 168 + rng() * 22, h: 1.7 + rng() * .8, cull: 1.6 };
  };
  draw.tower = (e, R, sx, sy) => {
    const { g, W, H, u, t } = R;
    const w = e.w * W, x0 = e.x * W - w / 2, h = e.h * H, y0 = sy - h / 2;
    const far = 1 - clamp((e.layer - .28) / .32);
    g.fillStyle = `hsla(${e.hue},50%,28%,${.1 + .06 * (1 - far)})`;
    g.fillRect(x0, y0, w, h);
    g.strokeStyle = `hsla(${e.hue},70%,70%,${.14 + .1 * (1 - far)})`; g.lineWidth = u;
    g.strokeRect(x0, y0, w, h);
    g.globalCompositeOperation = 'lighter';
    const s = 7 * u;
    for (let ph = 0; ph < 3; ph++) {
      g.fillStyle = `hsla(${e.hue},75%,72%,${(.22 + .18 * Math.sin(t * .8 + ph * 2 + e.seed)) * (1 - far * .4)})`;
      g.beginPath();
      for (const win of e.windows) if (win.ph === ph) g.rect(x0 + 6 * u + win.c * (w - 12 * u - s), y0 + 10 * u + win.r * (h - 20 * u), s, s);
      g.fill();
    }
  };

  // ---- drifting glass panes: the squares from the opening, adrift ----
  make.pane = (e, rule, z, rng) => ({ size: 14 + rng() * 60, rot: rng() * TAU, spin: (rng() - .5) * .2,
    hue: 165 + rng() * 25, cull: .7 });
  draw.pane = (e, R, sx, sy) => {
    const { g, W, u, t } = R;
    const s = e.size * u * (.5 + e.layer * .6);
    const x = e.x * W + Math.sin(t * .2 + e.seed) * 12 * u, y = sy + Math.cos(t * .15 + e.seed) * 10 * u;
    const lit = R.light(x, y, 260 * u), a = R.edge(y, s);
    if (a < .02) return;
    g.save();
    g.translate(x, y); g.rotate(e.rot + t * e.spin);
    g.globalCompositeOperation = 'lighter';
    g.fillStyle = `hsla(${e.hue},60%,60%,${(.05 + .1 * lit) * a})`;
    g.fillRect(-s / 2, -s / 2, s, s);
    g.strokeStyle = `hsla(${e.hue},70%,78%,${(.22 + .6 * lit) * a})`; g.lineWidth = 1.3 * u;
    g.strokeRect(-s / 2, -s / 2, s, s);
    g.strokeStyle = `hsla(${e.hue},80%,90%,${(.12 + .3 * lit) * a})`;       // a slanted shine
    g.beginPath(); g.moveTo(-s * .5, s * .1); g.lineTo(s * .1, -s * .5); g.stroke();
    g.restore();
  };

  // ---- walls of glass squares you fly through (the first spells DESCEND, the second REMIX) ----
  const WORDS = ['DESCEND', 'REMIX'];
  make.wall = (e, rule, z, rng) => {
    const word = WORDS[e.wy - z.start < z.len * .5 ? 0 : 1], cells = [];
    const cols = word.length * 5 + (word.length - 1) + 6, rows = 7 + 4;
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const x = c - 3, y = r - 2, letter = FONT[word[Math.floor(x / 6)]];
      const on = x >= 0 && y >= 0 && y < 7 && x % 6 !== 5 && letter && letter[y][x % 6] === '1';
      cells.push({ c, r, on, k: rng() });
    }
    return { cols, rows, cells, layer: 1, z: .95, cull: 1.8, win: 3.2, hue: 176 };
  };
  draw.wall = (e, R) => {
    const { g, W, H, u, lamp } = R;
    const p = (R.D - (e.wy - e.win / 2)) / e.win;
    if (p <= 0 || p >= 1) return;
    const env = Math.pow(Math.sin(Math.PI * p), .8), k = .45 + 3.4 * smooth(p);
    const s0 = Math.min(W * .9 / e.cols, H * .62 / e.rows), step = s0 * k, size = step * .82;
    const ox = W / 2 - (lamp.on ? (lamp.x - W / 2) * .05 * k : 0), oy = H / 2 - (lamp.on ? (lamp.y - H / 2) * .05 * k : 0);
    g.globalCompositeOperation = 'lighter';
    const faint = [], lit = [];
    for (const c of e.cells) {
      const x = ox + (c.c - (e.cols - 1) / 2) * step, y = oy + (c.r - (e.rows - 1) / 2) * step;
      if (x < -size || x > W + size || y < -size || y > H + size) continue;
      (c.on ? lit : faint).push(x - size / 2, y - size / 2);
    }
    g.lineWidth = 1.2 * u;
    g.strokeStyle = `hsla(${e.hue},60%,70%,${.12 * env})`;
    g.beginPath(); for (let i = 0; i < faint.length; i += 2) g.rect(faint[i], faint[i + 1], size, size); g.stroke();
    g.fillStyle = `hsla(${e.hue},70%,62%,${.34 * env})`;
    g.strokeStyle = `hsla(${e.hue},80%,88%,${.8 * env})`;
    g.beginPath(); for (let i = 0; i < lit.length; i += 2) g.rect(lit[i], lit[i + 1], size, size);
    g.fill(); g.stroke();
    R.glow(W / 2, H / 2, Math.max(W, H) * .6, e.hue, .12 * env);
  };

  // ---- the seabed line: one function, so the ground and the vents standing on it always agree ----
  const groundY = (sy, x, u) => sy + Math.sin(x * .02 / u + 2.4) * 14 * u + Math.sin(x * .05 / u) * 6 * u;

  // geometry of a vent standing on the floor right now (null when nothing of it is on screen)
  const ventAt = (e, R, sy) => {
    const { H, W, u } = R;
    if (R.D > e.stop) return null;                  // the seabed has covered the screen by now
    const px = e.x * W, foot = groundY(sy, px, u) + 3 * u, base = foot - e.ch * H;
    if (base > H + 120 * u || base < -.35 * H) return null;
    return { px, foot, base };
  };

  // ---- hot vents: the glowing plume. The rock it stands on is painted later, in Creatures.after, so no light can leak onto it ----
  // (same depth and layer as the ground in zones.js, so it moves with the floor and stays planted on it)
  let ventCount = 0;                                // spreads the vents along the floor instead of leaving it to chance
  make.plume = (e, rule, z, rng) => ({ x: .08 + ((ventCount++ % rule.n) + .15 + rng() * .7) / rule.n * .84, z: 4, sc: .75 + rng() * .4, ch: .09 + rng() * .06, w: 18 + rng() * 20, cull: .9, stop: z.start + z.len * .9 + .6, worms: [0, 1, 2, 3].map(() => ({ ox: (rng() - .5) * 40, len: 18 + rng() * 26, ph: rng() * 6.28 })) });
  draw.plume = (e, R, sx, sy) => {
    const { g, H, u, t } = R;
    const v = ventAt(e, R, sy); if (!v) return;
    const { px, base } = v, sc = e.sc, N = 22 * R.q | 0;
    g.globalCompositeOperation = 'lighter';
    for (let k = 0; k < N; k++) {
      const ph = (k / N + t * .05 * (1 + R.speed * .4) + e.seed) % 1;
      const y = base - ph * .16 * H, x = px + Math.sin(ph * 5 + t * .8 + k) * (8 + ph * 40) * u * sc;
      const flick = .75 + .25 * Math.sin(t * 3 + k * 2);
      R.glow(x, y, (12 + ph * 30) * u * sc, lerp(38, 6, ph), Math.pow(1 - ph, 1.5) * .16 * flick, 90, lerp(62, 26, ph));
    }
    R.glow(px, base, 90 * u, 30, .55, 95, 60);
    g.globalCompositeOperation = 'source-over';
  };

  // the seabed itself is painted in Creatures.after (nothing to do here)
  make.ground = () => ({ z: 3, cull: .8 });
  draw.ground = () => {};

  // ---- the solid floor and the vent rock, painted after the water, sparks and glows so nothing shines through them ----
  const FLOOR = '#030102';
  let groundEnt = null;
  Creatures.after = R => {
    const { g, W, H, u, t, D } = R;
    groundEnt = groundEnt || R.ents.find(e => e.type === 'ground');
    const ge = groundEnt; if (!ge) return;
    const dy = (ge.wy - D) * ge.layer; if (Math.abs(dy) > ge.cull) return;
    const sy = H * (.5 + dy);
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
    // the floor: flat, pure black, all the way down
    g.fillStyle = FLOOR;
    g.beginPath(); g.moveTo(-5, H + 5);
    for (let x = -5; x <= W + 35; x += 30) g.lineTo(x, groundY(sy, x, u));
    g.lineTo(W + 5, H + 5); g.closePath(); g.fill();
    // its hot edge, a thin line only
    g.strokeStyle = `hsla(22,100%,55%,${.3 + .12 * Math.sin(t * 2)})`; g.lineWidth = 2 * u;
    g.beginPath();
    for (let x = -5; x <= W + 35; x += 30) { const y = groundY(sy, x, u); x > -5 ? g.lineTo(x, y) : g.moveTo(x, y); }
    g.stroke();
    // the vent mounds: the same black as the floor, so they grow out of it with no seam
    for (const e of R.ents) {
      if (e.type !== 'plume') continue;
      const v = ventAt(e, R, H * (.5 + (e.wy - D) * e.layer)); if (!v) continue;
      const { px, foot, base } = v, sc = e.sc, bottom = foot + 60 * u, mid = foot - e.ch * H * .35;
      const rock = g.createLinearGradient(0, base, 0, foot + 26 * u);
      rock.addColorStop(0, 'rgb(12,4,4)'); rock.addColorStop(.55, 'rgb(4,1,2)'); rock.addColorStop(1, FLOOR);
      g.fillStyle = rock;
      g.beginPath(); g.moveTo(px - 125 * u * sc, bottom); g.lineTo(px - 125 * u * sc, foot + 26 * u);
      g.quadraticCurveTo(px - 46 * u * sc, mid, px - 26 * u * sc, base + 6 * u);
      g.quadraticCurveTo(px, base - 8 * u, px + 26 * u * sc, base + 6 * u);
      g.quadraticCurveTo(px + 46 * u * sc, mid, px + 125 * u * sc, foot + 26 * u); g.lineTo(px + 125 * u * sc, bottom); g.closePath(); g.fill();
      g.strokeStyle = 'hsla(24,100%,60%,.6)'; g.lineWidth = 2 * u;
      g.beginPath(); g.moveTo(px - 26 * u * sc, base + 6 * u); g.quadraticCurveTo(px, base - 8 * u, px + 26 * u * sc, base + 6 * u); g.stroke();
      g.lineCap = 'round';                                            // tube worms growing on the rim
      for (const w of e.worms) {
        const x0 = px + w.ox * u, sw = Math.sin(t + w.ph) * 4 * u;
        g.strokeStyle = 'hsla(8,75%,40%,.9)'; g.lineWidth = 3 * u;
        g.beginPath(); g.moveTo(x0, base + 4 * u); g.quadraticCurveTo(x0 + sw, base - w.len * u * .5, x0 + sw * 1.6, base - w.len * u); g.stroke();
        g.strokeStyle = 'rgba(255,240,235,.9)';
        g.beginPath(); g.moveTo(x0 + sw * 1.6, base - w.len * u); g.lineTo(x0 + sw * 1.8, base - (w.len + 7) * u); g.stroke();
      }
    }
    g.lineCap = 'butt';
  };

  // ---- tube worms: red tubes with white tips, swaying in the heat ----
  make.worms = (e, rule, z, rng) => {
    const s = [], n = 6 + Math.floor(rng() * 5);
    for (let i = 0; i < n; i++) s.push({ ox: (rng() - .5) * 60, len: .12 + rng() * .2, ph: rng() * TAU });
    return { s, cull: .7 };
  };
  draw.worms = (e, R, sx, sy) => {
    const { g, W, H, u, t } = R;
    const px = e.x * W, by = sy + .25 * H;
    const lit = R.light(px, by - H * .15, 300 * u), a = R.edge(by - H * .1, 120 * u);
    if (a < .02) return;
    g.lineCap = 'round';
    for (const w of e.s) {
      const x0 = px + w.ox * u, tip = [];
      g.strokeStyle = `hsla(8,75%,${34 + lit * 20}%,${.8 * a})`; g.lineWidth = 3.2 * u;
      g.beginPath(); g.moveTo(x0, by);
      for (let i = 1; i <= 6; i++) {
        const f = i / 6, x = x0 + Math.sin(t * .9 + w.ph + f * 2) * 14 * f * u, y = by - f * w.len * H;
        g.lineTo(x, y); tip[0] = x; tip[1] = y;
      }
      g.stroke();
      g.strokeStyle = `rgba(255,240,235,${.9 * a})`; g.lineWidth = 3.4 * u;          // the pale tip
      g.beginPath(); g.moveTo(tip[0], tip[1]); g.lineTo(tip[0] + Math.sin(t + w.ph) * 2 * u, tip[1] - 9 * u); g.stroke();
    }
  };
})();
