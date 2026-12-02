// The things that live in the water, part 4: seahorse, small squid, comb jelly, shark, sunfish,
// salps, vampire squid, gulper eel, lanternfish, vent shrimp, amphipods.
(() => {
  const TAU = Math.PI * 2;
  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  const { make, draw } = Creatures;

  // a small shoal helper shared by lanternfish
  const shoal = (rng, n) => Array.from({ length: n }, () => ({ ox: (rng() - .5) * 2, oy: (rng() - .5) * 2, ph: rng() * TAU }));

  // ---- seahorse (kelp forest) ----
  make.seahorse = (e, rule, z, rng) => ({ sz: .8 + rng() * .5, hue: 28 + rng() * 30, dir: rng() < .5 ? 1 : -1, cull: .6 });
  draw.seahorse = (e, R, sx, sy) => {
    const { g, u, t } = R;
    const s = e.sz * u * (.6 + e.layer * .5), x = sx + Math.sin(t * .4 + e.seed) * 14 * u, y = sy + Math.sin(t * .8 + e.seed) * 9 * u;
    const a = R.edge(y, 60 * u) * (.75 + R.light(x, y, 260 * u) * .6);
    if (a < .02) return;
    g.save(); g.translate(x, y); g.scale(e.dir * s, s);
    g.strokeStyle = `hsla(${e.hue},75%,58%,${clamp(a)})`; g.lineCap = 'round'; g.lineJoin = 'round'; g.lineWidth = 6;
    g.beginPath(); g.moveTo(16, -36); g.lineTo(6, -33); g.quadraticCurveTo(-2, -30, -3, -18); g.quadraticCurveTo(-8, -4, 0, 8);
    g.quadraticCurveTo(8, 20, -2, 30); g.quadraticCurveTo(-10, 38, -4, 44); g.quadraticCurveTo(2, 48, 4, 42); g.stroke();
    g.lineWidth = 11; g.beginPath(); g.moveTo(-3, -18); g.quadraticCurveTo(-8, -4, 0, 8); g.stroke();      // the round belly
    g.fillStyle = `hsla(${e.hue},70%,72%,${a * .55})`;
    g.beginPath(); g.ellipse(-9, -6, 3, 9 + Math.sin(t * 14 + e.seed) * 2, .2, 0, TAU); g.fill();            // fluttering fin
    g.fillStyle = `rgba(20,20,30,${a})`; g.beginPath(); g.arc(8, -35, 1.6, 0, TAU); g.fill();
    g.restore();
  };

  // ---- small squid (twilight): drifts, and jets away if your lantern gets close ----
  make.squid = (e, rule, z, rng) => ({ sz: .7 + rng() * .6, hue: 320 + rng() * 30, ox: 0, oy: 0, jet: 0, cull: .9 });
  draw.squid = (e, R, sx, sy) => {
    const { g, u, t, lamp, dt } = R;
    const x = sx + e.ox + Math.sin(t * .3 + e.seed) * 30 * u, y = sy + e.oy + Math.sin(t * .6 + e.seed) * 12 * u;
    const s = e.sz * u * (.7 + e.layer * .5), d = lamp.on ? Math.hypot(x - lamp.x, y - lamp.y) : 9999;
    if (d < 170 * u) { const k = 1 - d / (170 * u); e.ox += (x - lamp.x) / d * 260 * k * dt * u; e.oy += (y - lamp.y) / d * 260 * k * dt * u; e.jet = 1; }
    e.ox *= Math.exp(-dt * .25); e.oy *= Math.exp(-dt * .25); e.jet *= Math.exp(-dt * 3);
    const a = R.edge(y, 80 * u) * (.8 + R.light(x, y, 240 * u));
    if (a < .02) return;
    const top = y - s * 34 * (1 + Math.sin(t * 3 + e.seed) * .06 + e.jet * .2);
    g.globalCompositeOperation = 'lighter';
    R.glow(x, y, s * 60, e.hue, .18 * a);
    g.fillStyle = `hsla(${e.hue},60%,60%,${clamp(.16 * a)})`; g.strokeStyle = `hsla(${e.hue},60%,80%,${clamp(.5 * a)})`; g.lineWidth = 1.2 * u;
    g.beginPath(); g.moveTo(x, top); g.quadraticCurveTo(x + s * 16, y - s * 8, x + s * 8, y + s * 10); g.lineTo(x - s * 8, y + s * 10);
    g.quadraticCurveTo(x - s * 16, y - s * 8, x, top); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(x, top); g.lineTo(x + s * 14, y - s * 24); g.lineTo(x, y - s * 14); g.lineTo(x - s * 14, y - s * 24); g.closePath(); g.stroke();
    g.beginPath();
    for (let k = 0; k < 5; k++) {
      const ox = (k - 2) * s * 3.5;
      g.moveTo(x + ox, y + s * 10);
      for (let j = 1; j <= 6; j++) g.lineTo(x + ox + Math.sin(t * 3 - j * .8 + k) * s * 2.5 * j / 3, y + s * 10 + j * s * 7 * (1 + e.jet * .5));
    }
    g.stroke();
    R.glow(x - s * 5, y + s * 4, s * 4, 190, .8 * a); R.glow(x + s * 5, y + s * 4, s * 4, 190, .8 * a);
  };

  // ---- comb jelly (twilight): clear, with rainbow lights running down eight rows ----
  make.combjelly = (e, rule, z, rng) => ({ sz: .8 + rng() * .5, cull: .8 });
  draw.combjelly = (e, R, sx, sy) => {
    const { g, u, t } = R;
    const rx = 14 * e.sz * u * (.7 + e.layer * .5), ry = rx * 1.5;
    const cx = sx + Math.sin(t * .3 + e.seed) * 20 * u, cy = sy + Math.sin(t * .5 + e.seed) * 10 * u;
    const a = R.edge(cy, ry * 2) * (.8 + R.light(cx, cy, 260 * u));
    if (a < .02) return;
    g.globalCompositeOperation = 'lighter';
    g.fillStyle = `hsla(195,50%,80%,${clamp(.05 * a)})`; g.strokeStyle = `hsla(195,50%,85%,${clamp(.3 * a)})`; g.lineWidth = u;
    g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, TAU); g.fill(); g.stroke();
    for (let k = 0; k < 8; k++) {
      const ang = k / 8 * TAU;
      for (let j = 0; j < 6; j++) {
        const f = j / 5, xx = cx + Math.cos(ang) * rx * .85 * Math.sin(Math.PI * (.12 + f * .76)), yy = cy + (f - .5) * ry * 1.7;
        R.glow(xx, yy, 3.4 * u * e.sz, (t * 80 + k * 45 + j * 28) % 360, .75 * a, 90, 62);
      }
    }
  };

  // ---- shark (twilight): a far-off shape crossing the dark ----
  make.shark = () => ({ layer: 1, z: .35, cull: 2.2 });
  draw.shark = (e, R) => {
    const { g, W, H, u, t } = R;
    const p = (R.D - (e.wy - 1.8)) / 3.6;
    if (p <= -.1 || p >= 1.1) return;
    const S = Math.min(W, H) * .62, cx = lerp(-.35, 1.35, p) * W, cy = H * (.62 + .03 * Math.sin(p * 4 + e.seed));
    const tl = Math.sin(t * 1.5) * S * .035, lit = R.light(cx, cy, S * .7);
    g.save(); g.translate(cx, cy);
    g.beginPath(); g.moveTo(S * .5, S * .01);
    g.quadraticCurveTo(S * .3, -S * .1, S * .08, -S * .09); g.lineTo(-S * .02, -S * .22); g.lineTo(-S * .1, -S * .08);
    g.quadraticCurveTo(-S * .3, -S * .04, -S * .45, -S * .02 + tl);
    g.lineTo(-S * .57, -S * .2 + tl * 1.6); g.lineTo(-S * .5, tl); g.lineTo(-S * .53, S * .1 + tl * 1.4); g.lineTo(-S * .44, S * .03 + tl);
    g.quadraticCurveTo(-S * .2, S * .06, 0, S * .1); g.lineTo(S * .05, S * .19); g.lineTo(S * .12, S * .1);
    g.quadraticCurveTo(S * .35, S * .08, S * .5, S * .01); g.closePath();
    g.fillStyle = 'rgba(10,22,44,.82)'; g.fill();
    g.strokeStyle = `hsla(205,50%,62%,${.15 + lit * .5})`; g.lineWidth = 2 * u; g.stroke();
    g.strokeStyle = 'rgba(120,160,200,.18)'; g.lineWidth = u;
    g.beginPath(); for (let i = 0; i < 4; i++) { g.moveTo(S * (.2 - i * .018), -S * .035); g.lineTo(S * (.19 - i * .018), S * .02); } g.stroke();
    g.fillStyle = `rgba(190,220,240,${.4 + lit * .5})`; g.beginPath(); g.arc(S * .36, -S * .03, S * .007, 0, TAU); g.fill();
    g.restore();
  };

  // ---- sunfish (marine snow): a huge, flat, slightly silly disc ----
  make.sunfish = () => ({ layer: 1, z: .5, cull: 2 });
  draw.sunfish = (e, R) => {
    const { g, W, H, u, t } = R;
    const p = (R.D - (e.wy - 1.4)) / 2.8;
    if (p <= -.1 || p >= 1.1) return;
    const S = Math.min(W, H) * .34, cx = lerp(1.25, -.25, p) * W, cy = H * (.45 + .04 * Math.sin(p * 4 + e.seed));
    const lit = R.light(cx, cy, S), flap = Math.sin(t * 1.4) * S * .08;
    g.save(); g.translate(cx, cy);
    const grad = g.createLinearGradient(0, -S * .4, 0, S * .4);
    grad.addColorStop(0, 'rgba(60,84,112,.94)'); grad.addColorStop(1, 'rgba(112,140,166,.92)');
    g.fillStyle = grad; g.strokeStyle = `hsla(205,40%,75%,${.25 + lit * .5})`; g.lineWidth = 1.8 * u;
    g.beginPath(); g.moveTo(S * .05, -S * .3); g.quadraticCurveTo(S * .3, -S * .8 + flap, S * .46, -S * .22); g.closePath(); g.fill(); g.stroke();     // fins
    g.beginPath(); g.moveTo(S * .05, S * .3); g.quadraticCurveTo(S * .3, S * .8 - flap, S * .46, S * .22); g.closePath(); g.fill(); g.stroke();
    g.beginPath(); g.ellipse(0, 0, S * .32, S * .34, 0, 0, TAU); g.fill(); g.stroke();                                                                  // body
    g.beginPath(); g.moveTo(S * .3, -S * .22);                                                                                                        // the frilly back edge
    for (let i = 0; i <= 8; i++) g.lineTo(S * (.36 + (i % 2) * .025), -S * .22 + i * S * .055);
    g.stroke();
    g.fillStyle = 'rgba(210,230,245,.85)'; g.beginPath(); g.arc(-S * .2, -S * .06, S * .018, 0, TAU); g.fill();
    g.fillStyle = 'rgba(0,0,0,.8)'; g.beginPath(); g.arc(-S * .205, -S * .06, S * .009, 0, TAU); g.fill();
    g.fillStyle = 'rgba(30,45,64,.9)'; g.beginPath(); g.ellipse(-S * .33, S * .02, S * .02, S * .014, 0, 0, TAU); g.fill();
    g.restore();
  };

  // ---- salps: clear barrels linked in a line, pulsing ----
  make.salps = (e, rule, z, rng) => ({ n: 9, len: .7 + rng() * .4, hue: 170 + rng() * 40, amp: 30 + rng() * 30, ph: rng() * TAU, cull: .9 });
  draw.salps = (e, R, sx, sy) => {
    const { g, H, W, u, t } = R;
    const px = e.x * W, lit = .8 + R.light(px, sy, 320 * u);
    g.globalCompositeOperation = 'lighter';
    let prev = null;
    for (let i = 0; i < e.n; i++) {
      const s = i / (e.n - 1), x = px + Math.sin(s * 5 + t * .4 + e.ph) * e.amp * u, y = sy + (s - .5) * e.len * H;
      const a = R.edge(y, 40 * u) * lit, pul = 1 + Math.sin(t * 2.2 - s * 5) * .1;
      if (prev) { g.strokeStyle = `hsla(${e.hue},50%,80%,${clamp(.25 * a)})`; g.lineWidth = u; g.beginPath(); g.moveTo(prev[0], prev[1]); g.lineTo(x, y); g.stroke(); }
      prev = [x, y];
      if (a < .02) continue;
      g.fillStyle = `hsla(${e.hue},60%,75%,${clamp(.07 * a)})`; g.strokeStyle = `hsla(${e.hue},60%,85%,${clamp(.45 * a)})`; g.lineWidth = 1.2 * u;
      g.beginPath(); g.ellipse(x, y, 8 * u * pul, 13 * u / pul, Math.sin(s * 5 + t * .4 + e.ph) * .4, 0, TAU); g.fill(); g.stroke();
      R.glow(x, y, 7 * u, e.hue + 20, .6 * a, 80, 65);
    }
  };

  // ---- vampire squid (midnight): a dark cloak, glowing arm tips, and it curls up when lit ----
  make.vsquid = (e, rule, z, rng) => ({ sz: .8 + rng() * .5, cull: .8 });
  draw.vsquid = (e, R, sx, sy) => {
    const { g, W, u, t } = R;
    const x = e.x * W + Math.sin(t * .15 + e.seed) * 40 * u, y = sy + Math.sin(t * .5 + e.seed) * 12 * u, s = e.sz * u;
    const shy = clamp(R.light(x, y, 260 * u) * 1.5), a = R.edge(y, 80 * u);
    if (a < .02) return;
    const tips = [];
    for (let k = 0; k < 8; k++) {
      const ang = lerp(-.95, .95, k / 7) * (1 - shy * .7) + Math.sin(t * .8 + k) * .05;
      tips.push([x + Math.sin(ang) * s * 36, y + Math.cos(ang) * s * 32 * (1 - shy * .5)]);
    }
    g.fillStyle = `rgba(44,6,16,${a * .6 * (1 - shy * .7)})`;
    g.beginPath(); g.moveTo(x - s * 22, y); g.quadraticCurveTo(x, y - s * 38, x + s * 22, y);
    tips.slice().reverse().forEach(p => g.lineTo(p[0], p[1])); g.closePath(); g.fill();
    g.strokeStyle = `rgba(110,24,44,${a * .6 * (1 - shy * .6)})`; g.lineWidth = 1.2 * u;
    g.beginPath(); tips.forEach(p => { g.moveTo(x, y); g.lineTo(p[0], p[1]); }); g.stroke();
    g.globalCompositeOperation = 'lighter';
    tips.forEach((p, k) => R.glow(p[0], p[1], s * 8, 195 + (k % 2) * 20, (.55 + .35 * Math.sin(t * 2 + k)) * a, 85, 62));
    R.glow(x - s * 7, y - s * 4, s * 6, 200, .9 * a); R.glow(x + s * 7, y - s * 4, s * 6, 200, .9 * a);
  };

  // ---- gulper eel (midnight): the mouth opens wide as your lantern comes near ----
  make.gulper = (e, rule, z, rng) => ({ dir: rng() < .5 ? -1 : 1, sz: .8 + rng() * .5, cull: .9 });
  draw.gulper = (e, R, sx, sy) => {
    const { g, W, u, t, lamp } = R;
    const s = e.sz * u, d = e.dir, bx = e.x * W + Math.sin(t * .1 + e.seed) * 50 * u, by = sy + Math.sin(t * .4 + e.seed) * 12 * u;
    const dist = lamp.on ? Math.hypot(bx - lamp.x, by - lamp.y) : 9999;
    const open = clamp(1 - dist / (460 * u * R.lr)), reveal = clamp(R.light(bx, by, 320 * u) * 1.2 + open * .2) * R.edge(by, 120 * u);
    const pts = [];
    for (let j = 0; j <= 14; j++) { const f = j / 14; pts.push([bx - d * f * 300 * s, by + Math.sin(t * 1.4 - f * 5 + e.seed) * f * 30 * s, (22 - 18 * f) * s]); }
    if (reveal > .02) {
      g.lineCap = 'round'; g.strokeStyle = `rgba(18,30,44,${reveal * .95})`;
      for (let j = 1; j < pts.length; j++) { g.lineWidth = pts[j][2]; g.beginPath(); g.moveTo(pts[j - 1][0], pts[j - 1][1]); g.lineTo(pts[j][0], pts[j][1]); g.stroke(); }
      g.save(); g.translate(bx, by); g.scale(d, 1);
      g.fillStyle = `rgba(130,24,48,${open * reveal * .85})`;                         // the inside of the mouth
      g.beginPath(); g.moveTo(0, -4 * s); g.lineTo(52 * s, -2 * s); g.lineTo(50 * s, (4 + open * 26) * s); g.lineTo(2 * s, 8 * s); g.closePath(); g.fill();
      g.fillStyle = `rgba(18,30,44,${reveal * .95})`; g.strokeStyle = `hsla(190,50%,65%,${reveal * .5})`; g.lineWidth = 1.3 * u;
      g.beginPath(); g.ellipse(24 * s, -5 * s, 40 * s, 14 * s, 0, 0, TAU); g.fill(); g.stroke();    // upper jaw
      g.save(); g.translate(0, 4 * s); g.rotate(open * .95);
      g.beginPath(); g.ellipse(24 * s, 5 * s, 38 * s, 12 * s, 0, 0, TAU); g.fill(); g.stroke(); g.restore();  // lower jaw
      g.fillStyle = `rgba(255,240,170,${reveal})`; g.beginPath(); g.arc(8 * s, -9 * s, 2.4 * s, 0, TAU); g.fill();
      g.restore();
    }
    const tail = pts[14];
    g.globalCompositeOperation = 'lighter';                                           // the glowing tail tip is always visible
    R.glow(tail[0], tail[1], 30 * s, 335, (.55 + .3 * Math.sin(t * 3 + e.seed)) * R.edge(by, 120 * u), 85, 60);
  };

  // ---- lanternfish (midnight): a shoal that only shows as rows of tiny lights ----
  make.lfish = (e, rule, z, rng) => ({ fish: shoal(rng, 14), dir: rng() < .5 ? -1 : 1, speed: .01 + rng() * .012, size: .9 + rng() * .5, yoff: (rng() - .5) * .3, cull: .9 });
  draw.lfish = (e, R, sx, sy) => {
    const { g, W, H, u, t, lamp } = R;
    const px = ((((e.x * 1.5 + e.dir * t * e.speed * 1.5) % 1.5) + 1.5) % 1.5 - .25) * W, y0 = sy + e.yoff * H, spread = 60 * u * e.size;
    const edge = R.edge(y0, 100 * u);
    if (edge < .02) return;
    g.globalCompositeOperation = 'lighter';
    for (const f of e.fish) {
      let x = px + f.ox * spread * 1.4 + Math.sin(t * .6 + f.ph) * 8 * u, y = y0 + f.oy * spread * .5 + Math.cos(t * .8 + f.ph) * 6 * u;
      if (lamp.on) { const dx = x - lamp.x, dy = y - lamp.y, d = Math.hypot(dx, dy) || 1, k = 1 - d / (140 * u); if (k > 0) { x += dx / d * k * 55 * u; y += dy / d * k * 55 * u; } }
      const tw = .55 + .45 * Math.sin(t * 2 + f.ph);
      for (let k = 0; k < 3; k++) R.glow(x - e.dir * (k - 1) * 3.4 * u, y + 2.5 * u, 3.2 * u * e.size, 170 + k * 28, .6 * tw * edge, 80, 62);
    }
  };

  // ---- shrimp (vents): pale swimmers in the warm water ----
  make.shrimp = (e, rule, z, rng) => ({ items: shoal(rng, 16).map(i => ({ ...i, r: .4 + rng() })), cull: .8 });
  draw.shrimp = (e, R, sx, sy) => {
    const { g, W, u, t } = R;
    const cx = e.x * W, edge = R.edge(sy, 120 * u);
    if (edge < .02) return;
    g.lineCap = 'round';
    for (const i of e.items) {
      const x = cx + Math.cos(t * .4 + i.ph) * i.r * 70 * u, y = sy + Math.sin(t * .5 + i.ph * 1.3) * i.r * 50 * u, dir = Math.sin(t * .4 + i.ph) > 0 ? 1 : -1;
      g.strokeStyle = `hsla(28,40%,92%,${.8 * edge})`; g.lineWidth = 1.8 * u;
      g.beginPath(); g.moveTo(x - dir * 4 * u, y + 1.5 * u); g.quadraticCurveTo(x, y - 3 * u + Math.sin(t * 10 + i.ph) * u, x + dir * 5 * u, y); g.stroke();
      g.beginPath(); g.moveTo(x + dir * 5 * u, y); g.lineTo(x + dir * 9 * u, y - 3 * u); g.stroke();
    }
  };

  // ---- amphipods (trench): tiny pale crawlers you only see in lantern light ----
  make.amphipod = (e, rule, z, rng) => ({ items: shoal(rng, 5), cull: .6 });
  draw.amphipod = (e, R, sx, sy) => {
    const { g, W, u, t } = R;
    const cx = e.x * W;
    for (const i of e.items) {
      const x = cx + Math.cos(t * .15 + i.ph) * 70 * u * i.ox, y = sy + Math.sin(t * .2 + i.ph) * 40 * u * i.oy;
      const a = R.light(x, y, 240 * u) * R.edge(y, 60 * u);
      if (a < .03) continue;
      g.fillStyle = `hsla(30,30%,82%,${clamp(.85 * a)})`;
      g.beginPath();
      for (let k = 0; k < 4; k++) { const px = x - k * 3.2 * u, py = y + Math.sin(t * 5 - k * .9 + i.ph) * 1.4 * u; g.moveTo(px + 2.2 * u, py); g.arc(px, py, 2.2 * u * (1 - k * .12), 0, TAU); }
      g.fill();
      g.strokeStyle = `hsla(30,30%,82%,${clamp(.6 * a)})`; g.lineWidth = .8 * u;
      g.beginPath(); g.moveTo(x + 2 * u, y); g.lineTo(x + 6 * u, y - 3 * u); g.moveTo(x + 2 * u, y); g.lineTo(x + 6 * u, y + 2 * u); g.stroke();
    }
  };
})();
