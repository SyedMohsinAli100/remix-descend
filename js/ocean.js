// The ocean: a long scroll down through the zones in zones.js.
//
// How it works, in plain words:
//  - "depth" D counts in screens. 0 is just under the surface, Zones.total is the bottom.
//  - Scrolling, swiping or the arrow keys change a target depth. D glides toward it, never faster than
//    a set speed, so you cannot skip a whole zone with one flick.
//  - Every creature has a depth (wy) and a "layer". Far layers move slowly and near layers move fast,
//    which is what makes the scroll feel deep (parallax).
//  - Each frame we paint: the water colour for this depth, light from above, creatures, drifting specks,
//    the dark around your lantern, and the lantern.
class Ocean {
  constructor(canvas) {
    this.canvas = canvas;
    this.g = canvas.getContext('2d', { alpha: false });
    this.calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.motion = this.calm ? .35 : 1;
    this.cb = {};
    this.active = false;
    this.D = 0; this.target = 0; this.speed = 0;
    this.t = 0; this.enterT = 0; this.auto = false;
    this.P = {}; this.lamp = { x: 0, y: 0, tx: 0, ty: 0, on: true, vx: 0, vy: 0 };
    this.pulses = []; this._sh = { x: 0, y: 0, f: 0 };
    this.idle = 99; this.lastZone = -1;
    this.q = 1; this.res = 1; this.slow = 0;
    this.sprites = {}; this.pings = []; this.ending = false; this.endT = 0; this.endFired = false;
    this.dt = .016; this.lr = 1;
    this.build();
    this.resize();
  }

  // ---- setup ----
  build() {
    let a = 20241202;
    const rng = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    const lerp = (x, y, k) => x + (y - x) * k;
    this.ents = [];
    for (const z of ZONES) for (const rule of z.things) for (let i = 0; i < rule.n; i++) {
      const wy = rule.at != null ? z.start + z.len * rule.at : z.start + .3 + ((i + rng() * .8) / rule.n) * (z.len - .6);
      const layer = rule.layer ? lerp(rule.layer[0], rule.layer[1], rng()) : 1;
      const e = { type: rule.t, wy, layer, x: .05 + rng() * .9, seed: rng() * 1000, z: layer, cull: .75 };
      Object.assign(e, Creatures.make[rule.t](e, rule, z, rng));
      this.ents.push(e);
    }
    this.ents.sort((p, q) => p.z - q.z);

    // drifting specks: index ranges decide what each one is
    this.kinds = [['snow', 190], ['plank', 150], ['bub', 0], ['ember', 90]];
    this.motes = [];
    for (const [kind, n] of this.kinds) for (let i = 0; i < n; i++)
      this.motes.push({ kind, x: rng(), y: rng(), layer: .25 + rng() * .9, r: rng(), th: rng(), seed: rng() * 1000, vx: 0, vy: 0 });
    // glass squares left over from the opening, which dissolve as you begin
    this.shards = [];
    for (let i = 0; i < 70; i++) this.shards.push({ x: rng(), y: rng(), s: 8 + rng() * 40, rot: rng() * 6.28, spin: (rng() - .5) * .6, rise: 10 + rng() * 40, hue: 165 + rng() * 25 });
  }

  resize() {
    const ratio = Math.min(window.devicePixelRatio || 1, CONFIG.maxPixelRatio) * this.res;
    this.W = this.canvas.width = Math.max(2, Math.round(innerWidth * ratio));
    this.H = this.canvas.height = Math.max(2, Math.round(innerHeight * ratio));
    this.u = Math.max(.45, Math.min(this.W, this.H) / 700);
    if (!this.lamp.init) { this.lamp.x = this.lamp.tx = this.W / 2; this.lamp.y = this.lamp.ty = this.H / 2; this.lamp.init = true; }
  }

  // ---- drawing helpers used by every creature ----
  sprite(hue, sat, lig) {
    const key = ((hue % 360 + 360) % 360 / 6 | 0) + '_' + (sat | 0) + '_' + (lig | 0);
    if (this.sprites[key]) return this.sprites[key];
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const x = c.getContext('2d'), h = (hue % 360 + 360) % 360, gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, `hsla(${h},${sat}%,${Math.min(96, lig + 28)}%,1)`);
    gr.addColorStop(.22, `hsla(${h},${sat}%,${lig}%,.55)`);
    gr.addColorStop(.6, `hsla(${h},${sat}%,${lig * .7}%,.12)`);
    gr.addColorStop(1, `hsla(${h},${sat}%,${lig * .6}%,0)`);
    x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
    return this.sprites[key] = c;
  }
  glow(x, y, r, hue, a, sat = 70, lig = 60) {
    if (a < .01 || r < 1) return;
    this.g.globalAlpha = a > 1 ? 1 : a;
    this.g.drawImage(this.sprite(hue, sat, lig), x - r, y - r, r * 2, r * 2);
    this.g.globalAlpha = 1;
  }
  edge(y, size) { return Math.max(0, Math.min(1, Math.min(y + size, this.H + size - y) / (this.H * .3))); }
  light(x, y, r) {                          // how brightly the lantern lights a point, 0 to 1
    const l = this.lamp, rr = r * this.lr;
    return Math.max(0, 1 - Math.hypot(x - l.x, y - l.y) / rr);
  }

  // ---- controls ----
  begin(depth = 0) {
    this.D = this.target = depth; this.Dprev = depth;
    this.t = 0; this.enterT = 0; this.speed = 0; this.ending = false; this.endT = 0; this.endFired = false;
    this.lastZone = -1; this.pings.length = 0;
    this.active = true;
    for (const e of this.ents) e.sang = false;
    this.resize();
  }
  stop() { this.active = false; this.auto = false; }
  scroll(pages) { if (!this.ending) this.target = Math.max(0, Math.min(Zones.total, Math.min(this.D + 6, this.target + pages))); }
  pointer(x, y, touch) {
    const r = this.canvas.width / innerWidth;
    this.lamp.tx = x * r; this.lamp.ty = y * r; this.idle = 0; this.touch = !!touch;
  }

  // ---- one frame ----
  frame(dt) {
    if (!this.active) return;
    this.dt = dt;
    this.adapt(dt);
    const real = dt;
    dt *= this.motion;
    this.t += dt; this.enterT += real; this.idle += real;

    // depth: glide toward the target at a limited speed
    if (this.auto && !this.ending) this.target = Math.min(Zones.total, this.target + .36 * this.P.zone.pace * real);
    let step = (this.target - this.D) * (1 - Math.exp(-real * 3));
    const cap = 2.2 * real;
    step = Math.max(-cap, Math.min(cap, step));
    this.D += step;
    this.speed += (step / Math.max(real, .001) - this.speed) * (1 - Math.exp(-real * 6));
    this.dD = this.D - this.Dprev; this.Dprev = this.D;

    Zones.at(this.D, this.P);
    this.lr = .7 + .3 * this.P.lantern;
    if (this.P.index !== this.lastZone) { this.lastZone = this.P.index; if (this.cb.zone) this.cb.zone(this.P.zone, this.P.index); }
    const total = Zones.total;
    this.gather = 0;
    if (!this.ending && this.D > total - .06) {   // the floor
      this.ending = true; this.endT = 0;
      if (this.cb.ending) this.cb.ending();
    }
    if (this.ending) {
      this.endT += real;
      if (!this.endFired && this.endT > 1.8) { this.endFired = true; if (this.cb.end) this.cb.end(); }
    }
    this.moveLamp(real);

    const g = this.g, W = this.W, H = this.H;
    g.globalCompositeOperation = 'source-over';
    g.globalAlpha = 1;
    // everything in the water scene eases in from a slight zoom, continuing the dive from the glass
    const k = this.calm ? 0 : 1 - Zones.smooth(this.enterT / 3);
    g.save();
    if (k > .001) { g.translate(W / 2, H / 2); g.scale(1 + .5 * k, 1 + .5 * k); g.translate(-W / 2, -H / 2); }
    this.backdrop();
    this.surface();
    this.sunlight();
    this.drawEntities();
    this.drawMotes(real);
    if (Creatures.after) Creatures.after(this);   // the solid floor and vent rock, over every glow and spark
    this.drawPulses(real);
    g.restore();
    this.darkness();
    this.drawPings(real);
    this.lantern();
    if (this.cb.hud) this.cb.hud(this.D, this.P, this);
  }

  moveLamp(real) {
    const l = this.lamp;
    if (this.idle > 3.5 || (this.touch && this.idle > 1.2)) {         // no pointer for a while: the lantern wanders
      l.tx = this.W * (.5 + .28 * Math.sin(this.t * .23)); l.ty = this.H * (.5 + .22 * Math.sin(this.t * .31 + 1));
    }
    const f = 1 - Math.exp(-real * (this.idle > 3.5 ? 1.5 : 12));
    const px = l.x, py = l.y;
    l.x += (l.tx - l.x) * f; l.y += (l.ty - l.y) * f;
    const k = 1 - Math.exp(-real * 12);                                  // smoothed speed of the lantern, in pixels per second
    l.vx += ((l.x - px) / Math.max(real, .001) - l.vx) * k; l.vy += ((l.y - py) / Math.max(real, .001) - l.vy) * k;
  }

  // ---- touch: a click sends a soft ripple through the water that startles the small creatures ----
  poke(x, y) {
    const r = this.canvas.width / innerWidth;
    this.pulses.push({ x: x * r, y: y * r, age: 0 });
    if (this.pulses.length > 4) this.pulses.shift();
    if (this.cb.poke) this.cb.poke(this.D / Zones.total);
  }

  // how hard the ripples push a point right now (reuses one object, no garbage)
  shock(x, y) {
    const s = this._sh; s.x = 0; s.y = 0; s.f = 0;
    for (const p of this.pulses) {
      const dx = x - p.x, dy = y - p.y, d = Math.hypot(dx, dy) || 1, front = p.age * 520 * this.u, w = 90 * this.u;
      const k = Math.exp(-(((d - front) / w) ** 2)) * Math.max(0, 1 - p.age / 1.4);
      if (k > .02) { s.x += dx / d * k * 60 * this.u; s.y += dy / d * k * 60 * this.u; s.f += k; }
    }
    return s;
  }

  drawPulses(real) {
    if (!this.pulses.length) return;
    const g = this.g, u = this.u;
    g.globalCompositeOperation = 'lighter';
    for (const p of this.pulses) {
      p.age += real;
      const a = Math.max(0, 1 - p.age / 1.4), r = Math.max(8, p.age * 520 * u);
      const gr = g.createRadialGradient(p.x, p.y, r * .55, p.x, p.y, r);          // a soft wave front, no hard line
      const h = this.P.hue || 190;
      gr.addColorStop(0, `hsla(${h},70%,70%,0)`);
      gr.addColorStop(.8, `hsla(${h},70%,70%,${.1 * a})`);
      gr.addColorStop(1, `hsla(${h},70%,70%,0)`);
      g.fillStyle = gr; g.beginPath(); g.arc(p.x, p.y, r, 0, 6.283); g.fill();
    }
    g.globalCompositeOperation = 'source-over';
    this.pulses = this.pulses.filter(p => p.age < 1.4);
  }

  // lower the detail if the frame rate stays low
  adapt(dt) {
    this.slow = this.slow * .97 + dt * .03;
    if (this.slow > 1 / 38 && this.enterT > 4) {
      if (this.q > .5) this.q = Math.max(.5, this.q - .15);
      else if (this.res > .7) { this.res = .75; this.resize(); }
      this.slow = 1 / 60;
    }
  }

  backdrop() {
    const g = this.g, W = this.W, H = this.H, P = this.P, rgb = c => `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})`;
    const gr = g.createLinearGradient(0, 0, 0, H);
    gr.addColorStop(0, rgb(P.top)); gr.addColorStop(1, rgb(P.bot));
    g.fillStyle = gr; g.fillRect(-W * .3, -H * .3, W * 1.6, H * 1.6);
    g.globalCompositeOperation = 'lighter';
    const r = Math.max(W, H) * .75, rg = g.createRadialGradient(W / 2, H * .58, 0, W / 2, H * .58, r), c = P.glow;
    rg.addColorStop(0, `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${.3 * P.glowAmt})`);
    rg.addColorStop(1, `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},0)`);
    g.fillStyle = rg; g.fillRect(0, 0, W, H);
    g.globalCompositeOperation = 'source-over';
  }

  // the surface of the water, seen from just underneath, drifting away above you
  surface() {
    const y = this.H * .05 - this.D * this.H * .9;
    if (y < -60) return;
    const g = this.g, W = this.W, H = this.H, u = this.u, t = this.t;
    const wave = x => y + Math.sin(x * .011 / u * 1 + t * .9) * 7 * u + Math.sin(x * .029 / u - t * 1.5) * 3 * u;
    g.beginPath(); g.moveTo(0, -H);
    for (let x = 0; x <= W + 20; x += 16) g.lineTo(x, wave(x));
    g.lineTo(W, -H); g.closePath();
    g.fillStyle = 'rgba(205,255,250,.5)'; g.fill();
    const band = g.createLinearGradient(0, y, 0, y + H * .35);
    band.addColorStop(0, 'rgba(190,255,248,.35)'); band.addColorStop(1, 'rgba(190,255,248,0)');
    g.fillStyle = band; g.fillRect(0, y, W, H * .35);
    g.strokeStyle = 'rgba(235,255,252,.8)'; g.lineWidth = 2 * u;
    g.beginPath();
    for (let x = 0; x <= W + 20; x += 16) x ? g.lineTo(x, wave(x)) : g.moveTo(x, wave(x));
    g.stroke();
  }

  // shafts of light from above, and rippling light on the water
  sunlight() {
    const g = this.g, W = this.W, H = this.H, u = this.u, t = this.t, P = this.P;
    const rays = P.rays * (1 - Math.min(1, this.D / 10));
    if (rays > .02) {
      const gr = g.createLinearGradient(0, 0, 0, H);
      gr.addColorStop(0, `rgba(200,255,250,${.13 * rays})`); gr.addColorStop(1, 'rgba(200,255,250,0)');
      g.fillStyle = gr; g.globalCompositeOperation = 'lighter';
      g.beginPath();
      for (let i = 0; i < 7; i++) {
        const x = W * (i + .5) / 7 + Math.sin(t * .1 + i * 2) * 40 * u, w = (30 + (i % 3) * 25) * u, s = H * .3;
        g.moveTo(x - w, 0); g.lineTo(x + w, 0); g.lineTo(x + w + s, H); g.lineTo(x - w + s, H);
      }
      g.fill(); g.globalCompositeOperation = 'source-over';
    }
    if (P.caustic > .02) {
      g.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 36; i++) {
        const x = (((i * .618 + t * .008 * (1 + i % 3)) % 1) + 1) % 1 * W, y = ((i * .371) % 1) * H * .75 + Math.sin(t * .5 + i) * 10 * u;
        this.glow(x, y, (30 + (i * 37) % 50) * u, 176, .07 * P.caustic * (.6 + .4 * Math.sin(t * 1.5 + i * 3)), 70, 70);
      }
      g.globalCompositeOperation = 'source-over';
    }
  }

  drawShards() {                              // glassy bubbles left over from the opening, rising away
    const k = 1 - Math.min(1, this.D / 2.2), fade = Math.max(0, 1 - this.enterT / 9) * k;
    if (fade < .01) return;
    const g = this.g, W = this.W, H = this.H, u = this.u;
    for (const s of this.shards) {
      const y = ((s.y * H - this.enterT * s.rise * 1.6 * u) % H + H) % H, r = s.s * .55 * u, x = s.x * W + Math.sin(this.t + s.rot) * 6 * u;
      this.bubble(x, y, r, .8 * fade, s.hue);
    }
    g.globalCompositeOperation = 'source-over';
  }

  // one glassy bubble: clear body, bright rim, a shine and a small reflection
  bubble(x, y, r, a, hue = 190) {
    const g = this.g;
    g.globalCompositeOperation = 'lighter';
    const gr = g.createRadialGradient(x - r * .3, y - r * .3, r * .1, x, y, r);
    gr.addColorStop(0, `hsla(${hue},60%,85%,${.16 * a})`); gr.addColorStop(.75, `hsla(${hue},60%,70%,${.05 * a})`);
    gr.addColorStop(1, `hsla(${hue},70%,85%,${.3 * a})`);
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 6.283); g.fill();
    g.strokeStyle = `hsla(${hue},70%,90%,${.5 * a})`; g.lineWidth = Math.max(1, r * .06);
    g.beginPath(); g.arc(x, y, r, 0, 6.283); g.stroke();
    g.strokeStyle = `hsla(0,0%,100%,${.75 * a})`; g.lineWidth = Math.max(1, r * .1); g.lineCap = 'round';
    g.beginPath(); g.arc(x, y, r * .72, 3.6, 4.4); g.stroke();
    g.fillStyle = `hsla(0,0%,100%,${.35 * a})`;
    g.beginPath(); g.arc(x + r * .35, y + r * .4, r * .12, 0, 6.283); g.fill();
  }

  drawEntities() {
    const g = this.g, H = this.H, D = this.D;
    for (const e of this.ents) {
      const dy = (e.wy - D) * e.layer;
      if (Math.abs(dy) > e.cull) continue;
      g.globalCompositeOperation = 'source-over';
      g.lineCap = 'butt';
      Creatures.draw[e.type](e, this, e.x * this.W, H * (.5 + dy));
    }
    g.globalCompositeOperation = 'source-over';
    g.globalAlpha = 1;
  }

  // falling snow, glowing plankton, bubbles and sparks
  drawMotes(real) {
    const g = this.g, W = this.W, H = this.H, u = this.u, t = this.t, P = this.P, l = this.lamp;
    const weight = { snow: P.snow, plank: P.plank, bub: P.bub, ember: P.ember };
    const seen = {};
    for (const m of this.motes) {
      const wgt = weight[m.kind];
      if (wgt < .02 || m.th > wgt * this.q) continue;
      let x = m.x * W, y = m.y * H;
      // the world moves up as you sink; each kind also has its own motion
      y -= this.dD * H * m.layer;
      if (m.kind === 'snow') y += 7 * u * (.4 + m.layer) * real;
      else if (m.kind === 'bub') { y -= (24 + 40 * m.r) * u * real; x += Math.sin(t * 2 + m.seed) * .4 * u; }
      else if (m.kind === 'ember') { y -= (50 + 110 * m.r) * u * real; x += Math.sin(t * 3 + m.seed) * 1.2 * u; }
      else { y -= .05 * u * m.r; x += Math.sin(t * .6 + m.seed) * .25 * u; }
      let d = Math.hypot(x - l.x, y - l.y);
      if (m.kind !== 'bub') {                                       // the lantern drags the water along as it moves: a wake
        const wr = 200 * u;
        if (d < wr) { const k = (1 - d / wr) * Math.min(1, real * 9); m.vx += (l.vx * .5 - m.vx) * k; m.vy += (l.vy * .5 - m.vy) * k; }
        const sh = this.pulses.length ? this.shock(x, y) : null;
        if (sh && sh.f > .05) { m.vx += sh.x * 6 * real * 10; m.vy += sh.y * 6 * real * 10; }
        x += m.vx * real; y += m.vy * real;
        const dec = Math.exp(-real * 1.8); m.vx *= dec; m.vy *= dec;
        d = Math.hypot(x - l.x, y - l.y);
      }
      const wake = Math.min(1.5, Math.hypot(m.vx, m.vy) / (260 * u));
      const pullR = 230 * u;
      if (d < pullR && d > 1 && m.kind !== 'bub') {              // the lantern draws specks toward it
        const k = (1 - d / pullR) * 38 * u * real;
        x += (l.x - x) / d * k; y += (l.y - y) / d * k;
      }
      if (y < -12) { y = H + 12; x = Math.random() * W; } else if (y > H + 12) { y = -12; x = Math.random() * W; }
      if (x < -12) x = W + 12; else if (x > W + 12) x = -12;
      m.x = x / W; m.y = y / H;
      const lit = 1 + Math.max(0, 1 - d / (260 * u * this.lr)) * 1.6 + wake * 1.4, ramp = Math.min(1, (wgt * this.q - m.th) * 4);
      if (m.kind === 'snow') {
        const a = (.2 + .4 * m.layer * lit / 2.6) * ramp, s = (1 + 2 * m.r) * u * (.5 + m.layer * .7);
        (seen.snow = seen.snow || []).push(x, y, s, a);
      } else if (m.kind === 'plank') {
        g.globalCompositeOperation = 'lighter';
        const tw = .5 + .5 * Math.sin(t * 3 + m.seed), wave = .5 + .5 * Math.sin(y * .012 / u - t * 1.8 + x * .004 / u);
        this.glow(x, y, (3 + 5 * m.r) * u * (1 + wave * .6), P.hue + (x / W) * 80 - 20, (.15 + .55 * tw * wave) * lit * ramp * .8, 65, 62);
      } else if (m.kind === 'bub') {
        this.bubble(x, y, (3 + 11 * m.r) * u, ramp * .9, 188);
      } else {
        g.globalCompositeOperation = 'lighter';
        this.glow(x, y, (3 + 5 * m.r) * u, 20 + 30 * m.r, (.5 + .4 * Math.sin(t * 9 + m.seed)) * ramp, 95, 60);
      }
    }
    if (seen.snow) {                                   // all the snow in one go, by brightness
      g.globalCompositeOperation = 'lighter';
      for (let band = 0; band < 3; band++) {
        g.fillStyle = `rgba(190,225,255,${.18 + band * .2})`;
        g.beginPath();
        for (let i = 0; i < seen.snow.length; i += 4) {
          const a = seen.snow[i + 3];
          if (Math.min(2, a / .3 | 0) === band) { const q = seen.snow[i + 2] * .6; g.moveTo(seen.snow[i] + q, seen.snow[i + 1]); g.arc(seen.snow[i], seen.snow[i + 1], q, 0, 6.283); }
        }
        g.fill();
      }
    }
    g.globalCompositeOperation = 'source-over';
  }

  darkness() {
    const k = Math.max(0, Math.min(.6, (this.P.lantern - 1) * .6));
    if (k < .01) return;
    const g = this.g, l = this.lamp, r = 520 * this.u * this.lr;
    const gr = g.createRadialGradient(l.x, l.y, 0, l.x, l.y, r);
    gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(.4, `rgba(0,0,0,${k * .35})`); gr.addColorStop(1, `rgba(0,0,0,${k})`);
    g.fillStyle = gr; g.fillRect(0, 0, this.W, this.H);
  }

  // sonar rings (the trench)
  ping() { this.pings.push({ x: this.lamp.x, y: this.lamp.y, age: 0 }); }
  drawPings(real) {
    const g = this.g, u = this.u;
    this.pings = this.pings.filter(p => (p.age += real) < 3.4);
    g.globalCompositeOperation = 'lighter';
    for (const p of this.pings) {
      const k = p.age / 3.4;
      g.strokeStyle = `hsla(${this.P.hue},70%,75%,${Math.pow(1 - k, 2) * .45})`; g.lineWidth = (2 + 6 * (1 - k)) * u;
      g.beginPath(); g.arc(p.x, p.y, 20 * u + k * 520 * u, 0, 6.283); g.stroke();
    }
    g.globalCompositeOperation = 'source-over';
  }

  // your cursor is a lantern that lights what it passes
  lantern() {
    const g = this.g, l = this.lamp, u = this.u, hue = this.P.hue, k = .55 + .2 * Math.min(2, this.P.lantern);
    g.globalCompositeOperation = 'lighter';
    this.glow(l.x, l.y, 190 * u, hue - 6, .3 * k, 60, 62);
    this.glow(l.x, l.y, 80 * u, hue - 4, .5 * k, 50, 70);
    this.glow(l.x, l.y, 20 * u, hue, .95, 30, 90);
    g.globalCompositeOperation = 'source-over';
  }
}
