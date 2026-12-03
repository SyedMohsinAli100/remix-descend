// The things that live in the water, part 1: fish, jellyfish, neural clusters, kelp,
// light chains, watching eyes and anglerfish. (Part 2 is creatures2.js.)
//
// Every kind has two small functions:
//   make.kind(entity, rule, zone, rng)  runs once and gives the creature its random traits
//   draw.kind(entity, R, sx, sy)        runs every frame and paints it
// R is the "renderer" from ocean.js: it holds the canvas (R.g), the size unit R.u, the clock R.t,
// the lantern, and helpers such as R.glow() and R.light().
const Creatures = { make: {}, draw: {} };
(() => {
  const TAU = Math.PI * 2;
  const lerp = (a, b, t) => a + (b - a) * t;
  const pick = (r, rng) => lerp(r[0], r[1], rng());
  const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  const { make, draw } = Creatures;

  // ---- schools of small fish ----
  make.school = (e, rule, z, rng) => {
    const fish = [];
    const n = 12 + Math.floor(rng() * 10);
    for (let i = 0; i < n; i++) fish.push({ ox: (rng() - .5) * 2, oy: (rng() - .5) * 2, ph: rng() * TAU, sz: .7 + rng() * .6 });
    return { hue: pick(rule.hue, rng), light: rule.light, dir: rng() < .5 ? -1 : 1, speed: .012 + rng() * .02,
      fish, size: .8 + rng() * .6, yoff: (rng() - .5) * .3, cull: .9 };
  };
  draw.school = (e, R, sx, sy) => {
    const { g, W, H, u, t, lamp } = R;
    const phase = e.x * 1.5 + e.dir * t * e.speed * 1.5;
    const px = ((((phase % 1.5) + 1.5) % 1.5) - .25) * W;
    const spread = 70 * u * e.size, L = 9 * u * e.size, y0 = sy + e.yoff * H;
    const fade = R.edge(y0, 120 * u) * (.75 + .5 * R.light(px, y0, 300 * u));
    if (fade < .02) return;
    g.fillStyle = `hsla(${e.hue},60%,${e.light}%,${clamp(.6 * fade)})`;
    g.beginPath();
    for (const f of e.fish) {
      let x = px + f.ox * spread * 1.4 + Math.sin(t * .7 + f.ph) * 8 * u;
      let y = y0 + f.oy * spread * .55 + Math.cos(t * .9 + f.ph) * 6 * u;
      if (lamp.on) {                                   // fish scatter from your lantern, then drift back together
        const dx = x - lamp.x, dy = y - lamp.y, d = Math.hypot(dx, dy) || 1, k = 1 - d / (190 * u);
        if (k > 0) { const kk = k * k * (3 - 2 * k) * (1 + Math.min(1, Math.hypot(lamp.vx || 0, lamp.vy || 0) / (700 * u))); x += dx / d * kk * 60 * u; y += dy / d * kk * 60 * u; }
      }
      if (R.pulses && R.pulses.length) { const s = R.shock(x, y); x += s.x; y += s.y; }
      const wag = Math.sin(t * 9 + f.ph) * .3 * L, d = e.dir, l = L * f.sz;
      g.moveTo(x + l * .5, y);
      g.ellipse(x, y, l * .5, l * .2, 0, 0, TAU);
      g.moveTo(x - d * l * .4, y);
      g.lineTo(x - d * l * .95, y - l * .28 + wag);
      g.lineTo(x - d * l * .95, y + l * .28 + wag);
      g.closePath();
    }
    g.fill();
  };

  // ---- jellyfish (from your sketch) ----
  make.jelly = (e, rule, z, rng) => ({
    hue: (() => {                                   // shades of blue and pink, with some cyan and violet
      const bands = [[198, 222], [215, 240], [318, 345], [330, 350], [296, 318], [182, 198]], b = bands[Math.floor(rng() * bands.length)];
      return b[0] + rng() * (b[1] - b[0]);
    })(), r: (34 + rng() * 40) * pick(rule.size || [.8, 1.2], rng),
    tent: 5 + Math.floor(rng() * 3), cull: .9 });
  draw.jelly = (e, R, sx, sy) => {
    const { g, u, t } = R;
    const r = e.r * u * (.6 + e.layer * .6), ph = t * 2 + e.seed;
    let x = sx + Math.sin(ph * .25) * 18 * u, y = sy + Math.sin(ph * .35) * 10 * u;
    // come close and it wakes up: it pulses faster and glows, and drifts gently away, with one soft note
    const lp = R.lamp, dl = lp.on ? Math.hypot(x - lp.x, y - lp.y) : 9999;
    let near = Math.max(0, 1 - dl / (230 * u));
    if (R.pulses && R.pulses.length) near = Math.min(1, near + R.shock(x, y).f);
    e.nv = (e.nv || 0) + (near - (e.nv || 0)) * (1 - Math.exp(-(R.dt || .016) * 1.2));
    if (near > .55 && !e.touched && t - (e.lastTouch || -9) > 2.5) { e.touched = true; e.lastTouch = t; if (R.cb && R.cb.touch) R.cb.touch(e.seed); }
    else if (near < .25) e.touched = false;
    if (e.nv > .01 && dl > 1) { x += (x - lp.x) / dl * e.nv * 12 * u; y += (y - lp.y) / dl * e.nv * 12 * u; }
    e.pp = (e.pp === undefined ? ph * .7 : e.pp) + (R.dt || .016) * 1.4 * (1 + e.nv * .6);   // phase is accumulated, never recomputed, so it can't jump
    const pulse = 1 + Math.sin(e.pp) * (.09 + .05 * e.nv);
    const w = r * 2 * pulse, h = r * 1.5 / pulse;
    const lit = 1 + R.light(x, y, 300 * u) * 1.6 + e.nv * 1.2;
    const alive = R.edge(y, r * 3) * lit;
    if (alive < .02) return;
    g.globalCompositeOperation = 'lighter';
    R.glow(x, y + h * .3, w * 1.6, e.hue, .22 * alive, 85, 60);
    g.globalCompositeOperation = 'source-over';       // normal blending keeps pink pink, even against bright water
    g.fillStyle = `hsla(${e.hue},80%,66%,${clamp(.26 * alive)})`;
    g.strokeStyle = `hsla(${e.hue},75%,72%,${clamp(.8 * alive)})`;
    g.lineWidth = 1.2 * u;
    g.beginPath(); g.ellipse(x, y, w / 2, h / 2, 0, 0, TAU); g.fill(); g.stroke();
    g.fillStyle = `hsla(${e.hue + 12},80%,78%,${clamp(.3 * alive)})`;
    g.beginPath(); g.ellipse(x, y + h * .1, w * .25, h * .25, 0, 0, TAU); g.fill();
    g.strokeStyle = `hsla(${e.hue},75%,70%,${clamp(.55 * alive)})`;
    g.lineWidth = u;
    g.beginPath();
    for (let k = 0; k < e.tent; k++) {
      const ox = (k / (e.tent - 1) - .5) * w * .76;
      g.moveTo(x + ox, y + h * .4);
      for (let s = 1; s <= 8; s++) {
        g.lineTo(x + ox + Math.sin(ph * 1.2 - s * .7 + k) * (4 + s * 1.6) * u, y + h * .4 + s * r * .36);
      }
    }
    g.stroke();
  };

  // ---- neural clusters (from your sketch): glowing nodes joined by thin lines ----
  make.cluster = (e, rule, z, rng) => {
    const pts = [], n = 5 + Math.floor(rng() * 6);
    for (let k = 0; k < n; k++) pts.push({ a: rng() * TAU, d: .15 + rng() * .85, s: 1.2 + rng() * 2 });
    const edges = [];                     // all the points turn together, so these never change
    const P = pts.map(p => [Math.cos(p.a) * p.d, Math.sin(p.a) * p.d * .9]);
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++)
      if (Math.hypot(P[i][0] - P[j][0], P[i][1] - P[j][1]) < 1.1) edges.push([i, j]);
    return { pts, edges, r: (26 + rng() * 64) * pick(rule.size || [.6, 1], rng),
      hue: rule.hue ? pick(rule.hue, rng) : 190 + rng() * 35, pulses: !!rule.pulses, cull: 1 };
  };
  draw.cluster = (e, R, sx, sy) => {
    const { g, u, t } = R;
    const r = e.r * u * (.6 + e.layer * .5), tt = t * .4 + e.seed;
    const lit = 1 + R.light(sx, sy, 280 * u) * 1.4;
    const alive = R.edge(sy, r) * (.5 + e.layer * .4) * lit;
    if (alive < .02) return;
    g.globalCompositeOperation = 'lighter';
    R.glow(sx, sy, r * 1.6, e.hue, .2 * alive);
    const pos = e.pts.map(p => [sx + Math.cos(p.a + tt) * p.d * r, sy + Math.sin(p.a + tt) * p.d * r * .9]);
    g.strokeStyle = `hsla(${e.hue},50%,75%,${clamp(.4 * alive)})`;
    g.lineWidth = .8 * u;
    g.beginPath();
    for (const [i, j] of e.edges) { g.moveTo(pos[i][0], pos[i][1]); g.lineTo(pos[j][0], pos[j][1]); }
    g.stroke();
    g.fillStyle = `hsla(${e.hue - 8},40%,88%,${clamp(.85 * alive)})`;
    g.beginPath();
    e.pts.forEach((p, i) => { g.moveTo(pos[i][0] + p.s * .8 * u, pos[i][1]); g.arc(pos[i][0], pos[i][1], p.s * .8 * u, 0, TAU); });
    g.fill();
    if (e.pulses) {                        // little signals travelling along the lines
      for (let k = 0; k < Math.min(4, e.edges.length); k++) {
        const [i, j] = e.edges[k], f = (t * .5 + k * .27 + e.seed) % 1;
        R.glow(lerp(pos[i][0], pos[j][0], f), lerp(pos[i][1], pos[j][1], f), 9 * u, e.hue + 25, .95 * alive);
      }
    }
  };

  // ---- kelp: tall swaying ribbons, near ones darker, far ones hazy ----
  make.kelp = (e, rule, z, rng) => ({ len: .9 + rng() * .8, w: 3 + rng() * 7, hue: pick(rule.hue, rng),
    amp: 12 + rng() * 30, ph: rng() * TAU, cull: .8 + .5 });
  draw.kelp = (e, R, sx, sy) => {
    const { g, H, W, u, t } = R;
    const x0 = e.x * W, len = e.len * H, near = clamp((e.layer - .35) / 1);
    const lit = R.light(x0, sy, 260 * u);
    g.lineCap = 'round'; g.lineJoin = 'round';
    g.beginPath();
    for (let i = 0; i <= 12; i++) {
      const y = sy + (i / 12 - .5) * len;
      const x = x0 + (Math.sin(y * .006 + t * .7 + e.ph) * e.amp + Math.sin(y * .013 - t * .4 + e.ph * 2) * e.amp * .4) * u;
      i ? g.lineTo(x, y) : g.moveTo(x, y);
    }
    g.strokeStyle = `hsla(${e.hue},${50 - near * 20}%,${34 - near * 22}%,${.4 + near * .45})`;
    g.lineWidth = e.w * u * (.5 + e.layer * .6);
    g.stroke();
    g.strokeStyle = `hsla(${e.hue},70%,62%,${.1 + .5 * lit})`;
    g.lineWidth = Math.max(1, e.w * u * .22);
    g.stroke();
  };

  // ---- chains of light: a row of glowing beads that ripple ----
  make.chain = (e, rule, z, rng) => ({ len: .8 + rng() * .5, hue0: 160 + rng() * 90, n: 26, amp: 30 + rng() * 40,
    ph: rng() * TAU, cull: 1 });
  draw.chain = (e, R, sx, sy) => {
    const { g, H, W, u, t } = R;
    const px = (e.x + Math.sin(t * .05 + e.ph) * .06) * W;
    const lit = 1 + R.light(px, sy, 320 * u);
    const pts = [];
    for (let i = 0; i < e.n; i++) {
      const s = i / (e.n - 1);
      pts.push([px + Math.sin(s * 6 + t * .5 + e.ph) * e.amp * u, sy + (s - .5) * e.len * H, s]);
    }
    g.globalCompositeOperation = 'lighter';
    g.lineWidth = u;
    for (let i = 1; i < pts.length; i++) {
      g.strokeStyle = `hsla(${e.hue0 + pts[i][2] * 70},70%,70%,${clamp(.3 * lit * R.edge(pts[i][1], 60 * u))})`;
      g.beginPath(); g.moveTo(pts[i - 1][0], pts[i - 1][1]); g.lineTo(pts[i][0], pts[i][1]); g.stroke();
    }
    pts.forEach(([x, y, s], i) => {
      const a = R.edge(y, 60 * u) * lit * (.6 + .4 * Math.sin(t * 2 - s * 8));
      if (a < .02) return;
      const r = (16 - 9 * s) * u * (i % 4 === 0 ? 1.5 : 1), hue = e.hue0 + s * 70;
      R.glow(x, y, r * 3.2, hue, .5 * a);
      g.fillStyle = `hsla(${hue},40%,92%,${clamp(.85 * a)})`;
      g.beginPath(); g.arc(x, y, r * .35, 0, TAU); g.fill();
    });
  };

  // ---- eyes in the dark: they open when your lantern is near, blink, and shy away ----
  make.eyes = (e, rule, z, rng) => ({ hue: [48, 120, 330, 190][Math.floor(rng() * 4)], gap: 12 + rng() * 14,
    sz: 3 + rng() * 3, fx: 0, fy: 0, cull: .6 });
  draw.eyes = (e, R, sx, sy) => {
    const { g, W, u, t, lamp, dt } = R;
    let x = e.x * W + e.fx, y = sy + e.fy;
    const d = lamp.on ? Math.hypot(x - lamp.x, y - lamp.y) : 9999;
    if (d < 120 * u) { e.fx += (x - lamp.x) / (d || 1) * 70 * dt * u; e.fy += (y - lamp.y) / (d || 1) * 50 * dt * u; }
    e.fx *= Math.exp(-dt * .35); e.fy *= Math.exp(-dt * .35);
    const near = clamp(1 - d / (440 * u * R.lr));
    const b = (t * .4 + e.seed) % 1, lid = b > .93 ? 1 - Math.abs((b - .965) / .035) : 1;
    const open = Math.pow(near, .7) * clamp(lid) * R.edge(y, 40 * u);
    if (open < .03) return;
    g.globalCompositeOperation = 'lighter';
    for (const s of [-1, 1]) {
      const ex = x + s * e.gap * u;
      R.glow(ex, y, e.sz * u * 5, e.hue, .55 * open);
      g.fillStyle = `hsla(${e.hue},60%,85%,${clamp(.95 * open)})`;
      g.beginPath(); g.ellipse(ex, y, e.sz * u, e.sz * u * .55 * (.2 + .8 * open), 0, 0, TAU); g.fill();
    }
  };

  // ---- anglerfish: a glowing lure bobs in the dark; the body only shows in your lantern light ----
  make.angler = (e, rule, z, rng) => ({ dir: rng() < .5 ? -1 : 1, sz: .8 + rng() * .5, ox: 0, cull: .8 });
  draw.angler = (e, R, sx, sy) => {
    const { g, W, u, t, lamp, dt } = R;
    const base = e.x * W + Math.sin(t * .1 + e.seed) * 40 * u;
    const near = lamp.on ? clamp(1 - Math.abs(lamp.x - base) / (520 * u)) : 0;
    e.ox += ((lamp.x - base) * .3 * near - e.ox) * (1 - Math.exp(-dt * .8));   // curious: drifts toward the light
    const bx = base + e.ox, by = sy + Math.sin(t * .4 + e.seed) * 14 * u, s = e.sz * u, d = e.dir;
    const lx = bx + d * 74 * s, ly = by - 64 * s + Math.sin(t * 1.3 + e.seed) * 6 * u;
    const reveal = clamp(R.light(bx, by, 300 * u) * 1.2 + clamp(1 - Math.hypot(bx - lx, by - ly) / (160 * u)) * .5);
    const fade = R.edge(by, 120 * u);
    if (fade < .02) return;
    const a = reveal * fade;
    if (a > .02) {
      g.fillStyle = `rgba(18,38,54,${clamp(a * .95)})`;
      g.strokeStyle = `hsla(190,55%,65%,${clamp(a * .55)})`;
      g.lineWidth = 1.5 * u;
      g.beginPath(); g.ellipse(bx, by, 46 * s, 34 * s, 0, 0, TAU); g.fill(); g.stroke();
      g.beginPath();                                           // tail
      g.moveTo(bx - d * 40 * s, by); g.lineTo(bx - d * 84 * s, by - 24 * s); g.lineTo(bx - d * 84 * s, by + 24 * s); g.closePath();
      g.fill(); g.stroke();
      g.fillStyle = `rgba(225,245,255,${clamp(a * .9)})`;      // teeth
      g.beginPath();
      for (let k = 0; k < 7; k++) {
        const tx = bx + d * (14 + k * 5) * s;
        g.moveTo(tx, by + 6 * s); g.lineTo(tx + d * 2.4 * s, by + 17 * s); g.lineTo(tx + d * 5 * s, by + 6 * s);
      }
      g.fill();
      g.fillStyle = `rgba(255,230,150,${clamp(a)})`;
      g.beginPath(); g.arc(bx + d * 26 * s, by - 8 * s, 3.4 * s, 0, TAU); g.fill();
    }
    g.strokeStyle = `rgba(160,220,230,${clamp(.35 * fade + a * .3)})`;     // stalk
    g.lineWidth = 1.3 * u;
    g.beginPath(); g.moveTo(bx + d * 28 * s, by - 28 * s);
    g.quadraticCurveTo(bx + d * 62 * s, by - 96 * s, lx, ly); g.stroke();
    g.globalCompositeOperation = 'lighter';                    // the lure itself is always visible
    const flick = .8 + .2 * Math.sin(t * 5 + e.seed * 3);
    R.glow(lx, ly, 70 * s, 48, .75 * fade * flick, 90, 62);
    R.glow(lx, ly, 18 * s, 50, .95 * fade, 60, 90);
  };
})();
