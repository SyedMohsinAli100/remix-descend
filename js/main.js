// Runs the whole piece on one page:
//   menu (a flowing blue wave) > dive (the camera keeps moving as the water fades in) > ocean > the floor (silence, one light) > a quick rise > back to the menu.
// The glass canvas (#view, WebGL) and the ocean canvas (#ocean, 2D) are cross-faded, so there is no page change.
const $ = id => document.getElementById(id);
const sound = new Sound();
const T = CONFIG.timeline;
const clamp = x => Math.max(0, Math.min(1, x));
const smooth = x => { x = clamp(x); return x * x * (3 - 2 * x); };
const calmMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const DIVE_TIME = 2.8, RISE_TIME = 4.6;

const glass = new Wave($('view'));
const stageEl = document.querySelector('#menu .stage');
let tiltX = 0, tiltY = 0;
const ocean = new Ocean($('ocean'));
const oceanSound = new OceanSound(sound);
const critters = new Critters(ocean, $('critters'));
const rise = new Rise($('rise'));

// mode: idle > intro > menu > diving > ocean > returning > menu
const state = { mode: 'idle', clock: 0, time: 0, leave: 0, burst: 0, menuSince: 0, glassOn: true };
const mouse = [0, 0], look = [0, 0];
let last = performance.now();

function begin() {
  if (state.mode !== 'idle') return;
  sound.init();
  sound.ctx.resume();
  $('begin').classList.add('gone');
  $('begin').disabled = true;
  $('sound').hidden = false;
  showMenu();
}

function showMenu() {
  state.mode = 'menu';
  state.clock = Math.max(state.clock, T.menu);
  state.menuSince = state.time;
  $('menu').classList.remove('leaving');
  $('menu').classList.add('show');
  $('menu').inert = false;
  critters.start();
  sound.music();
}

// ---- the dive: menu to ocean ----
function descend() {
  if (state.mode !== 'menu' || state.time - state.menuSince < 1.2) return;
  state.mode = 'diving';
  critters.stop();
  state.burst = 1;
  state.leave = 0;
  sound.init();                         // safe to call twice; needed if you arrived by the #menu shortcut
  sound.ctx.resume();
  sound.music();
  sound.chime();
  $('menu').classList.add('leaving');
  $('menu').inert = true;
  ocean.cb = oceanCallbacks;
  ocean.begin(0);
  setTimeout(() => { oceanSound.start(); }, 900);
}

function arrived() {                      // the water has fully faded in: stop drawing the glass
  state.mode = 'ocean';
  state.glassOn = false;
  $('view').style.visibility = 'hidden';
  $('hud').hidden = false;
  requestAnimationFrame(() => $('hud').classList.add('on'));
}

// ---- the floor, and the way back up ----
// At the bottom the sound fades to nothing and it goes completely dark. After a while one small light appears.
// Choosing it plays a short, clean rising animation (streaks of light falling past, as if you were shooting upward),
// and the menu is waiting at the end. Nothing in the ocean is rewound: it simply stops.
let floorReady = false;
function reachFloor() {
  if (state.mode !== 'ocean') return;
  state.mode = 'floor';
  floorReady = false;
  ocean.auto = false;
  $('auto').classList.remove('live');
  $('hud').classList.remove('on');
  oceanSound.hush(5);
  setTimeout(() => { if (state.mode === 'floor') oceanSound.startFloorCalls(); }, 4000);
  $('abyss').classList.add('on');                        // the water goes black over five seconds
  setTimeout(() => { if (state.mode === 'floor') { ocean.stop(); } }, 6500);   // nothing left to see, so stop drawing
  setTimeout(() => {
    if (state.mode !== 'floor') return;
    $('beacon').classList.add('on');
    try { sound.note(88, sound.ctx.currentTime, 5, .035, 'sine', .8); } catch (e) {}
    setTimeout(() => { floorReady = true; }, 1200);
  }, 11000);
}

function ascend() {
  if (state.mode === 'floor' && !floorReady) return;
  if (state.mode !== 'floor' && state.mode !== 'ocean') return;
  state.mode = 'rising';
  $('rise').style.visibility = 'visible';
  state.riseT = 0;
  state.swapped = false;
  ocean.auto = false;
  $('auto').classList.remove('live');
  $('beacon').style.transition = 'opacity .6s';
  $('beacon').classList.remove('on');
  $('hud').classList.remove('on');
  $('rise').style.opacity = 0;
  state.rising = true;
  $('rise').style.visibility = 'visible';
  rise.begin();
  oceanSound.stop();                                      // the menu music comes back as you rise
}

function backToMenu() {                                   // runs once the rising canvas is nearly opaque
  ocean.stop();
  $('ocean').style.visibility = 'hidden';
  const ab = $('abyss');                                   // switch the black off at once, not over five seconds
  ab.style.transition = 'none'; ab.classList.remove('on'); void ab.offsetWidth; ab.style.transition = '';
  $('beacon').style.transition = '';
  $('hud').hidden = true;
  $('view').style.visibility = 'visible';
  $('view').style.opacity = 1;
  state.glassOn = true;
  state.leave = 0;
  zoneShown = -1;
  showMenu();
}

// ---- interface for the journey ----
const meters = d => Math.round(10900 * Math.pow(d / Zones.total, 1.9));
let zoneShown = -1;
const oceanCallbacks = {
  whale: () => oceanSound.whale(),
  eye: () => oceanSound.eyeSting(),
  end: () => reachFloor(),
  zone(zone, index) {
    if (index === zoneShown) return;
    zoneShown = index;
    const label = $('zone');
    label.classList.add('swap');
    setTimeout(() => { $('zname').textContent = zone.name; label.classList.remove('swap'); }, 450);
    const card = $('card');
    card.querySelector('h2').textContent = zone.name;
    card.querySelector('p').textContent = zone.line;
    card.classList.remove('show'); void card.offsetWidth; card.classList.add('show');
  },
  hud(D, P) {
    sound.depthMusic(D / Zones.total);
    $('zdepth').textContent = meters(D).toLocaleString('en-US') + ' m';
    $('bar').style.setProperty('--p', `${D / Zones.total * 157}px`);
    $('hint').classList.toggle('gone', D > .25);
    const button = $('sound'), live = sound.ctx && sound.ctx.state === 'running';
    const text = !live ? 'Tap for sound' : sound.muted ? 'Sound off' : 'Sound on';
    if (button.textContent !== text) button.textContent = text;
  },
};
oceanSound.onPing = () => ocean.ping();
for (const z of ZONES) { const b = document.createElement('b'); b.style.top = `${z.start / Zones.total * 100}%`; $('bar').appendChild(b); }

function toggleAuto() {
  ocean.auto = !ocean.auto;
  $('auto').classList.toggle('live', ocean.auto);
  $('auto').textContent = ocean.auto ? 'Auto: on' : 'Auto descend';
}

// ---- input ----
$('begin').addEventListener('click', e => { e.stopPropagation(); begin(); });
$('sound').addEventListener('click', e => {
  e.stopPropagation();
  if (sound.ctx) { sound.ctx.resume(); $('sound').textContent = sound.toggle() ? 'Sound off' : 'Sound on'; }
});
$('back').addEventListener('click', ascend);
$('beacon').addEventListener('click', e => { e.stopPropagation(); ascend(); });
$('auto').addEventListener('click', toggleAuto);

addEventListener('wheel', e => {
  if (state.mode === 'floor') { if (e.deltaY < 0) ascend(); return; }
  if (state.mode === 'ocean') {
    const px = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaMode === 2 ? e.deltaY * innerHeight : e.deltaY;
    ocean.scroll(Math.max(-250, Math.min(250, px)) / innerHeight * 2.2);
    wake();
  } else descend();
}, { passive: true });

let touchY = null;
addEventListener('touchstart', e => { touchY = e.touches[0].clientY; wake(); }, { passive: true });
addEventListener('touchmove', e => {
  if (state.mode !== 'ocean' || touchY === null) return;
  const y = e.touches[0].clientY;
  ocean.scroll((touchY - y) / innerHeight * 2.4);
  touchY = y;
}, { passive: true });
addEventListener('touchend', () => { touchY = null; });

addEventListener('pointerdown', e => {
  if (e.target.closest('#sound, #hud button')) return;
  if (state.mode === 'menu') descend();
  if (state.mode === 'floor') ascend();
  if (state.mode === 'ocean') { ocean.pointer(e.clientX, e.clientY, e.pointerType === 'touch'); wake(); }
});
addEventListener('keydown', e => {
  if (state.mode === 'floor') {
    if (['Space', 'Enter', 'ArrowUp', 'PageUp'].includes(e.code)) { e.preventDefault(); ascend(); }
    return;
  }
  if (state.mode === 'ocean') {
    const keys = { ArrowDown: 1, PageDown: 1.2, ArrowUp: -1, PageUp: -1.2 };
    if (keys[e.code]) { e.preventDefault(); ocean.scroll(keys[e.code] * .9); }
    else if (e.code === 'Space' || e.code === 'KeyA') { e.preventDefault(); toggleAuto(); }
    else if (e.code === 'Escape') ascend();
    wake();
    return;
  }
  if (['Space', 'Enter', 'ArrowDown', 'PageDown'].includes(e.code)) { e.preventDefault(); descend(); }
});
addEventListener('pointermove', e => {
  mouse[0] = e.clientX / innerWidth * 2 - 1;
  mouse[1] = 1 - e.clientY / innerHeight * 2;
  ocean.pointer(e.clientX, e.clientY, e.pointerType === 'touch');
});
document.addEventListener('pointerleave', () => mouse[0] = mouse[1] = 0);
addEventListener('resize', () => { glass.resize(); ocean.resize(); rise.resize(); });
function wake() { if (sound.ctx && sound.ctx.state !== 'running') sound.ctx.resume(); }

// ---- every frame ----
function frame(now) {
  const dt = Math.min((now - last) / 1000, .1);
  last = now;
  state.time += dt;
  if (state.mode !== 'idle') state.clock += dt;

  if (state.mode === 'diving') {
    state.leave = Math.min(1, state.leave + dt / DIVE_TIME);
    // the water fades in while the glass keeps rushing forward, then the glass fades away
    $('ocean').style.visibility = 'visible';
    $('ocean').style.opacity = smooth((state.leave - .3) / .55);
    $('view').style.opacity = 1 - smooth((state.leave - .72) / .28);
    if (state.leave >= 1) { $('ocean').style.opacity = 1; arrived(); }
  }

  // the rise keeps running after the menu is already underneath, fading itself away
  if (state.rising) {
    state.riseT += dt;
    const p = Math.min(1, state.riseT / RISE_TIME);
    rise.draw(dt, p);
    if (p > .5 && !state.swapped) { state.swapped = true; backToMenu(); }
    $('rise').style.opacity = smooth(p / .18) * (1 - smooth((p - .62) / .38));
    if (p >= 1) { state.rising = false; $('rise').style.visibility = 'hidden'; $('rise').style.opacity = 0; }
  }

  ocean.frame(dt);
  if (state.mode === 'ocean' || state.mode === 'diving' || state.mode === 'floor' || state.mode === 'rising') oceanSound.update(ocean.P, { speed: ocean.speed, gather: ocean.gather || 0 });

  if (state.glassOn) {
    const depth = calmMotion ? 0 : CONFIG.mouseDepth;
    for (let i = 0; i < 2; i++) look[i] += (mouse[i] * depth - look[i]) * (1 - Math.exp(-dt * 4));
    state.burst *= Math.exp(-dt * 3.5);
    // the menu text tilts a little with the mouse (only touched when it actually moves)
    const ry = look[0] * 8, rx = look[1] * 6;
    if (state.mode === 'menu' && (Math.abs(ry - tiltY) > .03 || Math.abs(rx - tiltX) > .03)) {
      tiltX = rx; tiltY = ry;
      stageEl.style.transform = `rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
    }
    if (state.mode === 'menu' || state.mode === 'idle') critters.frame(dt, state.time);
    glass.draw({ look, leave: smooth(state.leave), fadeIn: smooth(state.time / 1.5) });
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// shortcuts for testing and presenting:
//   index.html#menu    skip the opening and show the menu
//   index.html#z5      skip straight into zone 5 (0 is the shallows, 11 is the ring)
if (/^#(menu|z\d+)$/.test(location.hash)) {
  const zone = location.hash.match(/^#z(\d+)$/);
  state.mode = 'menu';
  state.clock = T.menu + 6;
  state.menuSince = -10;
  $('begin').classList.add('gone');
  $('begin').disabled = true;
  $('sound').hidden = false;
  $('menu').classList.add('show');
  $('menu').inert = false;
  const wakeAudio = () => { sound.init(); sound.ctx.resume(); sound.music(); };
  ['pointerdown', 'keydown', 'touchstart', 'wheel'].forEach(n => addEventListener(n, wakeAudio, { once: true }));
  if (zone) {
    const z = ZONES[Math.min(+zone[1], ZONES.length - 1)];
    state.mode = 'ocean'; state.glassOn = false; state.leave = 1;
    $('menu').classList.remove('show'); $('menu').inert = true;
    $('view').style.visibility = 'hidden';
    $('ocean').style.visibility = 'visible'; $('ocean').style.opacity = 1;
    $('hud').hidden = false; $('hud').classList.add('on');
    ocean.cb = oceanCallbacks;
    ocean.begin(z.start + z.len * .35);
    ocean.enterT = 99;
  }
}
