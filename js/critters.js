// The menu background: a turtle and little schools of fish swim slowly across, right to left or left to right.
// Nothing else. At most one turtle and two schools at a time. Each swimmer has its own full-screen canvas drawn
// small and stretched up, so fading is done by the browser and the cost stays low (30 frames a second).
class Critters {
  constructor(ocean, host) {
    this.ocean = ocean;
    this.host = host;
    this.live = [];
    this.on = true;
    this.skipFrame = false;
    this.nextSchool = 1.5;
    this.nextTurtle = 6;
    this.turtles = ocean.ents.filter(e => e.type === 'turtle');
    this.schools = ocean.ents.filter(e => e.type === 'school');
    this.t = 0;
    this.cursor = { x: 0, y: 0, on: false };
  }

  spawn(kind) {
    const pool = kind === 'turtle' ? this.turtles : this.schools;
    const src = pool[Math.floor(Math.random() * pool.length)];
    if (!src) return;
    const dir = Math.random() < .5 ? 1 : -1;
    const life = kind === 'turtle' ? 30 : 24;
    const cv = document.createElement('canvas');
    const w = cv.width = 800, h = cv.height = Math.max(300, Math.round(800 * innerHeight / innerWidth));
    cv.className = 'critter swim';
    cv.style.setProperty('--life', life + 's');
    // keep clear of the title: swim in the band above it or the band below it, never across it
    const above = Math.random() < .5;
    const band = kind === 'turtle' ? (above ? [.15, .2] : [.72, .76]) : (above ? [.09, .21] : [.79, .91]);   // the turtle is bigger, so it stays further in
    const yFrac = band[0] + Math.random() * (band[1] - band[0]);         // where on the screen (0 top, 1 bottom)
    if (kind === 'turtle') cv.style.transform = `translateY(${((yFrac - .45) * 100).toFixed(1)}vh)`;   // the turtle is drawn at 45% of its canvas
    this.host.appendChild(cv);
    const g = cv.getContext('2d');
    const R = Object.create(this.ocean);                                  // same drawing code as the ocean
    Object.assign(R, {
      g, W: w, H: h, u: kind === 'turtle' ? .7 : 1.0, dD: 0, speed: 0, q: .8,
      lamp: { x: w / 2, y: h / 2, on: false },
      light: () => .55,                                                   // evenly lit, so nothing flickers as it crosses
    });
    let e = src;
    if (kind === 'school') {
      const speed = 1 / life;                                             // crosses the whole screen in `life` seconds
      e = Object.create(src);
      e.dir = dir; e.speed = speed; e.x = -(this.t + 0) * speed;          // starts just off the edge
      e.size = .75 + Math.random() * .5;
      e.yoff = 0;
    } else {
      e = Object.create(src); e.dir = dir;
    }
    requestAnimationFrame(() => cv.classList.add('go'));
    this.live.push({ kind, e, cv, g, R, age: 0, life, y: yFrac, t0: this.t });
  }

  frame(dt, t) {
    if (!this.on) return;
    this.t = t;
    const turtles = this.live.filter(c => c.kind === 'turtle').length;
    const schools = this.live.length - turtles;
    this.nextSchool -= dt; this.nextTurtle -= dt;
    if (this.nextSchool <= 0 && schools < 2) { this.spawn('school'); this.nextSchool = 7 + Math.random() * 9; }
    if (this.nextTurtle <= 0 && turtles < 1) { this.spawn('turtle'); this.nextTurtle = 25 + Math.random() * 20; }
    for (const c of this.live) c.age += dt;
    for (let i = this.live.length - 1; i >= 0; i--) if (this.live[i].age > this.live[i].life) { this.live[i].cv.remove(); this.live.splice(i, 1); }
    this.skipFrame = !this.skipFrame;
    if (this.skipFrame) return;
    for (const c of this.live) {
      const { g, R, e } = c;
      // the fish scatter from the cursor; the turtle notices it and tilts its head up
      const cur = this.cursor;
      if (c.kind === 'school') {
        R.lamp.on = cur.on;
        R.lamp.x = cur.x / innerWidth * R.W; R.lamp.y = cur.y / innerHeight * R.H;
        R.lamp.vx = R.lamp.vy = 0; R.lr = 1;
      } else if (cur.on) {
        const p = c.age / c.life, sx = (e.dir > 0 ? -.2 + 1.4 * p : 1.2 - 1.4 * p) * innerWidth, sy = c.y * innerHeight;
        const near = Math.max(0, 1 - Math.hypot(cur.x - sx, cur.y - sy) / (innerWidth * .22));
        if (near > .02 || c.tilt) { c.tilt = near; c.cv.style.rotate = (-e.dir * near * 9).toFixed(1) + 'deg'; }
      }
      try {
        g.clearRect(0, 0, R.W, R.H);
        g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
        R.t = t + e.seed;
        if (c.kind === 'turtle') {
          R.D = e.wy - 1.9 + (c.age / c.life) * 3.8;                      // its own position along the crossing
          Creatures.draw.turtle(e, R);
        } else {
          R.t = t;
          e.x = -c.t0 * e.speed;
          Creatures.draw.school(e, R, R.W * .5, R.H * c.y);
        }
        g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
      } catch (err) { c.age = c.life + 1; }
    }
  }

  stop() {                                                                 // the dive begins: let them go
    this.on = false;
    this.host.classList.add('gone');
    setTimeout(() => { this.host.innerHTML = ''; this.live = []; }, 1500);
  }

  start() {
    this.on = true; this.nextSchool = 1.5; this.nextTurtle = 6;
    this.host.classList.remove('gone');
  }
}
