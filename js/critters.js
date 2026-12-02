// A few of the sea creatures drift through the menu background, fading in and out at random.
// Never more than a couple at once. Each lives on its own small canvas, so fading is done by the browser (free)
// and each is drawn at 30 frames a second with the same drawing code the ocean uses.
class Critters {
  constructor(ocean, host) {
    this.ocean = ocean;
    this.host = host;
    this.live = [];
    this.next = 2;                 // seconds until the next one is allowed
    this.on = true;
    this.max = 2;
    this.skipFrame = false;
    this.bad = new Set();
    this.pool = ocean.ents.filter(e => !['ground', 'plume', 'tower', 'pane', 'wall', 'kelp', 'chain', 'cluster', 'worms', 'shrimp', 'amphipod', 'salps', 'school'].includes(e.type));
  }

  spawn() {
    const pick = this.pool[Math.floor(Math.random() * this.pool.length)];
    if (!pick || this.bad.has(pick.type) || this.live.some(c => c.e.type === pick.type)) return;
    const life = 9 + Math.random() * 7;
    const cv = document.createElement('canvas');
    const w = cv.width = 640, h = cv.height = 420;
    cv.className = 'critter';
    const size = 38 + Math.random() * 26;                         // percent of the screen width
    cv.style.width = size + 'vw';
    cv.style.height = size * h / w + 'vw';
    cv.style.left = (Math.random() * (100 - size * .8) - size * .1) + '%';
    cv.style.top = (6 + Math.random() * 50) + '%';
    cv.style.setProperty('--drift', (Math.random() < .5 ? -1 : 1) * (40 + Math.random() * 90) + 'px');
    cv.style.setProperty('--life', life + 's');
    this.host.appendChild(cv);
    const g = cv.getContext('2d');
    const R = Object.create(this.ocean);                           // same drawing helpers, our own canvas
    Object.assign(R, { g, W: w, H: h, u: Math.max(.45, Math.min(w, h) / 700) * 1.2, D: pick.wy, dD: 0, speed: 0, q: .8 });
    this.live.push({ e: pick, cv, g, R, age: 0, life });
    // fade up and down with a CSS animation; remove when it ends
    requestAnimationFrame(() => cv.classList.add('go'));
  }

  frame(dt, t) {
    if (!this.on) return;
    this.next -= dt;
    if (this.next <= 0 && this.live.length < this.max) { this.spawn(); this.next = 3 + Math.random() * 5; }
    for (const c of this.live) c.age += dt;
    for (let i = this.live.length - 1; i >= 0; i--) if (this.live[i].age > this.live[i].life) { this.live[i].cv.remove(); this.live.splice(i, 1); }
    this.skipFrame = !this.skipFrame;                             // 30 fps is plenty for slow swimmers
    if (this.skipFrame) return;
    const o = this.ocean;
    for (const c of this.live) {
      const { g, R, e } = c;
      try {
        g.clearRect(0, 0, R.W, R.H);
        g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
        o.lamp.x = R.W * .5; o.lamp.y = R.H * .5; o.lamp.on = true;
        Zones.at(e.wy, o.P);
        R.t = t + e.seed;
        Creatures.draw[e.type](e, R, R.W * .5, R.H * .5);
        g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
      } catch (err) { this.bad.add(e.type); c.age = c.life + 1; }
    }
  }

  stop() {                                                         // the dive begins: let them go
    this.on = false;
    this.host.classList.add('gone');
    setTimeout(() => { this.host.innerHTML = ''; this.live = []; }, 1500);
  }

  start() {
    this.on = true; this.next = 2;
    this.host.classList.remove('gone');
  }
}
