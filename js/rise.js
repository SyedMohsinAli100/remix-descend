// The way back up. Not a rewind: a short, clean animation of thin light streaks falling past while the dark
// slowly turns to blue, so it feels like shooting upward. At the end the menu is already underneath.
class Rise {
  constructor(canvas) {
    this.canvas = canvas;
    this.g = canvas.getContext('2d', { alpha: false });
    this.N = 150;
    this.s = [];
    this.resize();
  }

  resize() {
    const r = Math.min(window.devicePixelRatio || 1, CONFIG.maxPixelRatio) * 0.75;
    this.W = this.canvas.width = Math.max(2, Math.round(innerWidth * r));
    this.H = this.canvas.height = Math.max(2, Math.round(innerHeight * r));
    this.k = this.H / 780;
  }

  begin() {
    this.s = [];
    for (let i = 0; i < this.N; i++) {
      this.s.push({
        x: Math.random(), y: Math.random(),
        layer: .35 + Math.random() * .9,           // near streaks are faster, longer and brighter
        len: 50 + Math.random() * 230,
        a: .25 + Math.random() * .75,
        w: .7 + Math.random() * 1.4,
        rank: Math.random(),                       // streaks appear one by one, never all at once
        hue: 192 + Math.random() * 28,
      });
    }
  }

  // p: 0 to 1 through the whole rise
  draw(dt, p) {
    const g = this.g, W = this.W, H = this.H, k = this.k;
    const e = p * p * (3 - 2 * p);
    // from black to the menu's deep blue
    const top = Math.round(1 + 0 * e), mid = Math.round(2 + 6 * e), low = Math.round(5 + 30 * e);
    const bg = g.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, `rgb(${top},${top + 2 * e | 0},${Math.round(4 + 8 * e)})`);
    bg.addColorStop(1, `rgb(${mid},${Math.round(8 + 20 * e)},${low + 20})`);
    g.globalCompositeOperation = 'source-over';
    g.globalAlpha = 1;
    g.fillStyle = bg;
    g.fillRect(0, 0, W, H);
    // a soft glow far above, getting closer
    const gl = g.createRadialGradient(W / 2, -H * .15, 0, W / 2, -H * .15, H * 1.1);
    gl.addColorStop(0, `rgba(70,130,210,${.32 * e})`);
    gl.addColorStop(1, 'rgba(40,90,190,0)');
    g.fillStyle = gl;
    g.fillRect(0, 0, W, H);

    const speed = 160 + 3600 * Math.pow(p, 1.6);             // accelerating, then it is over
    const show = Math.min(1, p / .5);                          // how much of the crowd has appeared
    g.globalCompositeOperation = 'lighter';
    g.lineCap = 'round';
    for (const s of this.s) {
      s.y += speed * s.layer * dt / H;                        // moving down the screen = we rise
      if (s.y > 1.4) { s.y -= 1.4 + Math.random() * .3; s.x = Math.random(); }
      const vis = Math.max(0, Math.min(1, (show - s.rank) * 5));
      if (vis <= 0) continue;
      const x = s.x * W, y = s.y * H, len = s.len * k * (.4 + speed / 1500) * s.layer;
      const a = s.a * vis * (.25 + .75 * Math.min(1, p * 2.2)) * (1 - Math.max(0, (p - .8) / .2));
      g.lineWidth = s.w * k * (.6 + s.layer * .6);
      const tail = g.createLinearGradient(x, y - len, x, y);
      tail.addColorStop(0, `hsla(${s.hue},80%,70%,0)`);
      tail.addColorStop(1, `hsla(${s.hue},80%,78%,${a})`);
      g.strokeStyle = tail;
      g.beginPath(); g.moveTo(x, y - len); g.lineTo(x, y); g.stroke();
    }
    g.globalCompositeOperation = 'source-over';
  }
}
