// The things that live in the water, part 3: sea turtle, manta ray, giant squid.
// Like the whale, each one crosses the whole screen while you scroll through its window of depth.
(() => {
  const TAU = Math.PI * 2;
  const lerp = (a, b, t) => a + (b - a) * t;
  const { make, draw } = Creatures;

  // ---- sea turtle (shallows): slow, with flapping flippers ----
  make.turtle = (e, rule, z, rng) => ({ layer: 1, z: .6, cull: 2.4, dir: rng() < .5 ? 1 : -1 });
  draw.turtle = (e, R) => {
    const { g, W, H, u, t } = R;
    const p = (R.D - (e.wy - 1.9)) / 3.8;
    if (p <= -.1 || p >= 1.1) return;
    const S = Math.min(W, H) * .24;
    const cx = (e.dir > 0 ? lerp(-.2, 1.2, p) : lerp(1.2, -.2, p)) * W, cy = H * (.45 + .05 * Math.sin(p * 5 + e.seed));
    const lit = R.light(cx, cy, S * 1.6), flap = Math.sin(t * 1.3);
    g.save();
    g.translate(cx, cy); g.scale(e.dir, 1); g.rotate(Math.sin(t * .5) * .05);
    const flipper = (sx, sy, a0, len, shade) => {      // a wing-like flipper that sweeps up and down
      const a = a0 + flap * .55, tx = sx + Math.cos(a) * len, ty = sy + Math.sin(a) * len;
      g.fillStyle = shade; g.strokeStyle = `hsla(150,50%,70%,${.25 + lit * .4})`; g.lineWidth = 1.5 * u;
      g.beginPath(); g.moveTo(sx, sy);
      g.quadraticCurveTo(sx + Math.cos(a - .5) * len * .6, sy + Math.sin(a - .5) * len * .6, tx, ty);
      g.quadraticCurveTo(sx + Math.cos(a + .5) * len * .5, sy + Math.sin(a + .5) * len * .5, sx, sy);
      g.fill(); g.stroke();
    };
    flipper(S * .22, S * .05, -.9 - flap * .1, S * .5, 'hsla(160,35%,20%,.9)');     // far flippers (behind)
    flipper(-S * .3, S * .05, -2.3, S * .22, 'hsla(160,35%,20%,.9)');
    g.fillStyle = 'hsla(130,30%,28%,.95)';                                              // head
    g.beginPath(); g.ellipse(S * .6, -S * .02 + flap * S * .01, S * .14, S * .09, .1, 0, TAU); g.fill();
    g.fillStyle = 'rgba(230,250,240,.9)'; g.beginPath(); g.arc(S * .64, -S * .05, S * .017, 0, TAU); g.fill();
    const sh = g.createLinearGradient(0, -S * .35, 0, S * .3);                           // shell
    sh.addColorStop(0, `hsla(95,40%,${30 + lit * 15}%,.98)`); sh.addColorStop(1, `hsla(160,40%,${16 + lit * 10}%,.98)`);
    g.fillStyle = sh; g.strokeStyle = `hsla(150,60%,75%,${.3 + lit * .5})`; g.lineWidth = 2 * u;
    g.beginPath(); g.ellipse(0, 0, S * .5, S * .34, 0, 0, TAU); g.fill(); g.stroke();
    g.strokeStyle = 'hsla(150,40%,60%,.28)'; g.lineWidth = 1.5 * u;                      // shell pattern
    g.beginPath();
    for (const [x, y, r] of [[0, 0, .15], [-.27, -.05, .13], [.27, -.05, .13], [-.12, .18, .12], [.12, .18, .12], [-.12, -.2, .12], [.12, -.2, .12]]) {
      g.moveTo(x * S + r * S, y * S); g.arc(x * S, y * S, r * S, 0, TAU);
    }
    g.stroke();
    flipper(S * .24, S * .22, .95 + flap * .1, S * .55, 'hsla(140,35%,30%,.95)');         // near flippers (in front)
    flipper(-S * .3, S * .2, 2.2, S * .24, 'hsla(140,35%,30%,.95)');
    g.restore();
  };

  // ---- manta ray (marine snow): a wide, gliding shape that ripples along its wings ----
  make.manta = () => ({ layer: 1, z: .55, cull: 2, });
  draw.manta = (e, R) => {
    const { g, W, H, u, t } = R;
    const p = (R.D - (e.wy - 1.6)) / 3.2;
    if (p <= -.1 || p >= 1.1) return;
    const S = Math.min(W, H) * .5;
    const cx = lerp(-.3, 1.3, p) * W, cy = H * (.3 + .05 * Math.sin(p * 4 + e.seed));
    const lit = R.light(cx, cy, S), w = Math.sin(t * 1.2) * S * .06;
    g.save();
    g.translate(cx, cy); g.rotate(Math.sin(t * .5) * .06 + .05);
    g.beginPath();                                          // outline, nose on the right, wings sweeping back
    g.moveTo(S * .42, 0);
    g.quadraticCurveTo(S * .3, -S * .22, -S * .08, -S * .5 + w * 2);
    g.quadraticCurveTo(-S * .12, -S * .22, -S * .3, -S * .04);
    g.lineTo(-S * .3, S * .04);
    g.quadraticCurveTo(-S * .12, S * .22, -S * .08, S * .5 - w * 2);
    g.quadraticCurveTo(S * .3, S * .22, S * .42, 0);
    g.closePath();
    const gr = g.createLinearGradient(0, -S * .5, 0, S * .5);
    gr.addColorStop(0, 'rgba(14,34,70,.95)'); gr.addColorStop(.5, 'rgba(46,86,140,.92)'); gr.addColorStop(1, 'rgba(14,34,70,.95)');
    g.fillStyle = gr; g.fill();
    g.strokeStyle = `hsla(205,70%,72%,${.3 + lit * .5})`; g.lineWidth = 2 * u; g.stroke();
    g.strokeStyle = 'rgba(30,60,110,.9)'; g.lineWidth = 2.5 * u; g.lineCap = 'round';     // tail
    g.beginPath(); g.moveTo(-S * .3, 0);
    for (let i = 1; i <= 8; i++) g.lineTo(-S * .3 - i * S * .06, Math.sin(t * 1.5 - i * .6) * S * .03 * i / 3);
    g.stroke();
    g.fillStyle = 'rgba(200,225,255,.12)';                                                    // pale patch and head lobes
    g.beginPath(); g.ellipse(S * .06, 0, S * .22, S * .11, 0, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(170,205,245,.3)'; g.lineWidth = 1.5 * u;
    g.beginPath(); g.moveTo(S * .4, -S * .02); g.lineTo(S * .5, -S * .06); g.moveTo(S * .4, S * .02); g.lineTo(S * .5, S * .06); g.stroke();
    g.fillStyle = 'rgba(230,245,255,.5)';
    g.beginPath(); g.arc(S * .3, -S * .05, S * .012, 0, TAU); g.arc(S * .3, S * .05, S * .012, 0, TAU); g.fill();
    g.restore();
  };

  // ---- giant squid (trench): mostly hidden; huge eyes and glowing spots, and the rest shows in your lantern ----
  make.gsquid = (e, rule) => ({ layer: 1, z: .3, cull: 2.4, scale: rule.scale || 1 });
  draw.gsquid = (e, R) => {
    const { g, W, H, u, t } = R;
    const p = (R.D - (e.wy - 2.4)) / 4.8;
    if (p <= -.05 || p >= 1.05) return;
    const fade = Math.min(1, Math.max(0, p / .18), Math.max(0, (1 - p) / .18));     // eases in and out, never pops
    if (fade <= 0.001) return;
    const fe = fade * fade * (3 - 2 * fade);
    const S = Math.min(W * 1.4, H * 2.0) * 1.15 * e.scale;
    const cx = lerp(1.9, -.8, p) * W, cy = H * (.45 + .08 * Math.sin(p * 3 + e.seed));
    const lit = R.light(cx, cy, S * .6) * fe, vis = (.05 + lit * .95) * fe;
    g.save();
    g.globalAlpha = fe;
    g.translate(cx, cy); g.rotate(Math.sin(t * .4) * .07);
    const arm = (k, len, club) => {                          // arms trail forward (to the left) in waves
      const y0 = (k - 3.5) * S * .011;
      g.strokeStyle = `rgba(70,22,40,${vis})`; g.lineWidth = Math.max(1.5 * u, S * (club ? .006 : .009)); g.lineCap = 'round';
      g.beginPath(); g.moveTo(-S * .03, y0);
      let x = 0, y = 0;
      for (let j = 1; j <= 10; j++) { x = -S * .03 - j / 10 * len; y = y0 + Math.sin(t * 1.4 - j * .6 + k) * S * .018 * j / 10 * 3; g.lineTo(x, y); }
      g.stroke();
      if (club) { g.fillStyle = `rgba(110,40,60,${vis})`; g.beginPath(); g.ellipse(x, y, S * .03, S * .012, 0, 0, TAU); g.fill(); }
    };
    for (let k = 0; k < 8; k++) arm(k, S * .3, false);
    arm(2.5, S * .62, true); arm(4.5, S * .62, true);
    const half = f => S * .07 * Math.pow(Math.sin(Math.PI * Math.pow(f, .6)), .9) * (1 - .45 * f);     // mantle
    const body = [], N = 20;
    for (let i = 0; i <= N; i++) { const f = i / N; body.push([f * S * .5, half(f), Math.sin(t * 1.2 - f * 3) * S * .008]); }
    const glow = (x, y, r, h, a, s, l) => { R.glow(x, y, r, h, a * fe, s, l); g.globalAlpha = fe; };   // glow() resets alpha to 1, so put ours back
    g.fillStyle = `rgba(52,16,32,${vis * .95})`; g.strokeStyle = `hsla(345,60%,60%,${(.05 + lit * .6) * fe})`; g.lineWidth = 2 * u;
    g.beginPath();
    body.forEach((b, i) => i ? g.lineTo(b[0], -b[1] + b[2]) : g.moveTo(b[0], -b[1] + b[2]));
    g.lineTo(S * .56, -S * .06); g.lineTo(S * .64, 0); g.lineTo(S * .56, S * .06);          // tail fin
    for (let i = N; i >= 0; i--) g.lineTo(body[i][0], body[i][1] + body[i][2]);
    g.closePath(); g.fill(); g.stroke();
    g.globalCompositeOperation = 'lighter';
    for (let i = 3; i < 18; i += 2) {                                                      // glowing spots along the mantle
      const b = body[i], tw = .5 + .5 * Math.sin(t * 1.5 + i);
      glow(b[0], b[2] + (i % 4 ? -1 : 1) * b[1] * .3, S * .014, 335, .18 + .3 * tw, 80, 60);
    }
    for (const s of [-1, 1]) {                                                             // the huge eyes
      const ex = S * .01, ey = s * S * .035;
      glow(ex, ey, S * .05, 200, .3, 70, 60);
      g.globalCompositeOperation = 'source-over';
      g.fillStyle = `rgba(140,190,210,${(.35 + lit * .55) * fe})`; g.beginPath(); g.arc(ex, ey, S * .018, 0, TAU); g.fill();
      g.fillStyle = `rgba(0,0,0,${.95 * fe})`; g.beginPath(); g.arc(ex - S * .003, ey, S * .01, 0, TAU); g.fill();
      g.globalCompositeOperation = 'lighter';
    }
    g.restore();
  };
})();
