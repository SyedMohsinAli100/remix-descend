// The menu background: one slow, silky wave of blue light, in the spirit of a console home screen.
// Plain 2D canvas, drawn small and scaled up (the wave is soft, so it costs little and still looks smooth).
// Each ribbon is many thin strands that twist over one another, batched into a few strokes.
class Wave {
  constructor(canvas) {
    this.canvas = canvas;
    this.g = canvas.getContext('2d', { alpha: false });
    this.t = 0;
    this.ribbons = [
      { y: .60, amp: .075, th: .26, a: 1.00, speed: 1.00, seed: 0.0 },
      { y: .64, amp: .060, th: .20, a: .75, speed: .82, seed: 2.1 },
      { y: .56, amp: .090, th: .16, a: .60, speed: 1.20, seed: 4.3 },
    ];
    this.STEPS = 56;
    this.STRANDS = 27;
    this.resize();
  }

  resize() {
    const r = Math.min(window.devicePixelRatio || 1, CONFIG.maxPixelRatio) * 0.6;
    const W = this.W = this.canvas.width = Math.max(2, Math.round(innerWidth * r));
    const H = this.H = this.canvas.height = Math.max(2, Math.round(innerHeight * r));
    const g = this.g;
    // everything that never changes is built once
    this.bg = g.createLinearGradient(0, 0, W * .3, H);
    this.bg.addColorStop(0, '#010208');
    this.bg.addColorStop(.4, '#020617');
    this.bg.addColorStop(.8, '#030d2c');
    this.bg.addColorStop(1, '#05173f');
    this.glow = g.createRadialGradient(W * .5, H * .74, 0, W * .5, H * .74, W * .7);
    this.glow.addColorStop(0, 'rgba(50,90,170,.28)');
    this.glow.addColorStop(.5, 'rgba(30,60,140,.1)');
    this.glow.addColorStop(1, 'rgba(10,30,100,0)');
    this.flowFill = this.flowGrad(.2);
    this.flowLine = this.flowGrad(.55);
    this.wash = g.createLinearGradient(0, H, 0, 0);
    this.wash.addColorStop(0, 'rgba(120,225,235,.6)');
    this.wash.addColorStop(1, 'rgba(120,225,235,0)');
  }

  // cyan through blue to indigo along the ribbon, kept deep so the menu stays dark
  flowGrad(a) {
    const gr = this.g.createLinearGradient(0, 0, this.W, 0);
    [[0, 205, 42], [.35, 218, 40], [.7, 232, 37], [1, 248, 34]].forEach(([s, h, l]) =>
      gr.addColorStop(s, `hsla(${h},58%,${l}%,${a})`));
    return gr;
  }

  // leave: 0 in the menu, 1 when the dive is complete (the wave speeds up and brightens)
  draw({ look, leave = 0, fadeIn = 1 }) {
    const g = this.g, W = this.W, H = this.H, steps = this.STEPS, strands = this.STRANDS;
    this.t += 0.0045 + leave * 0.03;
    const t = this.t;

    g.globalCompositeOperation = 'source-over';
    g.globalAlpha = 1;
    g.fillStyle = this.bg;
    g.fillRect(0, 0, W, H);
    g.globalAlpha = .75 + leave * .25;
    g.fillStyle = this.glow;
    g.fillRect(0, 0, W, H);

    g.globalCompositeOperation = 'lighter';
    g.lineWidth = Math.max(1, H / 700);
    const bright = (1 + leave * .6) * fadeIn;
    for (const r of this.ribbons) {
      const tt = t * r.speed, cx = [], cy = [], hh = [];
      const sx = look[0] * W * .02 * r.a, sy = look[1] * H * .02;
      for (let i = 0; i <= steps; i++) {
        const u = i / steps;
        cx.push(u * W + sx);
        cy.push(H * (r.y - leave * .12) + sy
          + Math.sin(u * 3.1 + tt + r.seed) * H * r.amp
          + Math.sin(u * 5.7 - tt * 1.6 + r.seed * 1.7) * H * r.amp * .45
          + Math.sin(u * 1.3 + tt * .6) * H * r.amp * .6);
        hh.push(H * r.th * (.12 + .88 * Math.abs(Math.sin(u * 2.4 + tt * .9 + r.seed))) / 2);
      }
      // soft body
      g.beginPath();
      for (let i = 0; i <= steps; i++) i ? g.lineTo(cx[i], cy[i] - hh[i]) : g.moveTo(cx[i], cy[i] - hh[i]);
      for (let i = steps; i >= 0; i--) g.lineTo(cx[i], cy[i] + hh[i]);
      g.closePath();
      g.globalAlpha = Math.min(1, .45 * r.a * bright);
      g.fillStyle = this.flowFill;
      g.fill();
      // fine strands, in three batches: bright middle, medium, faint edges
      g.strokeStyle = this.flowLine;
      for (let band = 0; band < 3; band++) {
        g.beginPath();
        for (let j = band; j < strands; j += 3) {
          const k = j / (strands - 1) * 2 - 1;
          for (let i = 0; i <= steps; i++) {
            const y = cy[i] + k * hh[i];
            i ? g.lineTo(cx[i], y) : g.moveTo(cx[i], y);
          }
        }
        g.globalAlpha = Math.min(1, [.3, .22, .15][band] * r.a * bright);
        g.stroke();
      }
    }

    g.globalAlpha = 1;
    if (leave > 0) {                       // the dive: pale aqua light rises from below
      g.globalCompositeOperation = 'source-over';
      g.globalAlpha = leave;
      g.fillStyle = this.wash;
      g.fillRect(0, 0, W, H);
      g.globalAlpha = 1;
    }
    g.globalCompositeOperation = 'source-over';
  }
}
