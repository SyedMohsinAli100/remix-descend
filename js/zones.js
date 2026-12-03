// The whole journey as data. One entry per zone, in order from the surface to the bottom.
// To change how a zone looks, feels or sounds, edit its row. Nothing else needs to change.
//
//  len     how many screens of scrolling the zone lasts
//  pace    how fast "Auto descend" moves here (below 1 is slower)
//  top/bot colours of the water at the top and bottom of the screen (red, green, blue 0 to 255)
//  glow    colour of the soft light in the middle of the screen
//  rays, caustic  sunlight shafts and rippling light (shallow water only)
//  snow, plank, bub, ember   how many falling specks, glowing plankton, bubbles, sparks
//  lantern how strongly your lantern matters here (1 = normal, 2 = the only light there is)
//  sound   what you hear: drone and pad notes (MIDI numbers), water, bells, and special sounds
//  things  what lives here: { t: kind, n: how many, layer: [far, near], ... }

const VENT_LAYER = 1 / 3;   // parallax of the vents' seabed (1 = moves with the dive, lower = further away and slower)

const ZONES = [
  { id: 'shallows', name: 'The shallows', line: 'Sunlight still reaches you', len: 6, pace: 1,
    top: [34, 158, 168], bot: [8, 66, 94], glow: [110, 240, 225], glowAmt: .5, hue: 182,
    rays: 1, caustic: 1, snow: .15, plank: .05, bub: .9, ember: 0, dark: .1, lantern: .6,
    sound: { drone: 33, pad: [57, 61, 64, 68], padVol: .05, water: .8, cutoff: 2600,
      bell: { scale: [69, 73, 76, 81, 85], gap: [3, 6], vol: .04 } },
    things: [{ t: 'school', n: 5, layer: [.5, .95], hue: [172, 196], light: 74 },
             { t: 'jelly', n: 2, layer: [.5, .7], hue: [175, 195], size: [.7, .9] },
             { t: 'turtle', n: 1, at: .55 },
             { t: 'reef', n: 1, at: .08, kind: 'clown' }, { t: 'reef', n: 1, at: .27, mix: true },
             { t: 'reef', n: 1, at: .46, kind: 'tang' }, { t: 'reef', n: 1, at: .66, mix: true }, { t: 'reef', n: 1, at: .86, kind: 'clown' }] },

  { id: 'kelp', name: 'Kelp forest', line: 'Tall, slow and green', len: 7, pace: 1,
    top: [14, 112, 100], bot: [4, 46, 56], glow: [120, 255, 170], glowAmt: .4, hue: 150,
    rays: .55, caustic: .25, snow: .2, plank: .1, bub: .4, ember: 0, dark: .2, lantern: .8,
    sound: { drone: 31, pad: [55, 59, 62, 66], padVol: .05, water: .6, cutoff: 1900,
      bell: { scale: [67, 71, 74, 79, 83], gap: [3, 7], vol: .035 } },
    things: [{ t: 'kelp', n: 30, layer: [.35, 1.35], hue: [120, 165] },
             { t: 'school', n: 4, layer: [.6, 1], hue: [38, 56], light: 62 },
             { t: 'seahorse', n: 4, layer: [.7, 1.1] }] },

  { id: 'twilight', name: 'Twilight', line: 'The last of the blue light', len: 7, pace: 1,
    top: [12, 40, 92], bot: [6, 16, 46], glow: [90, 170, 255], glowAmt: .45, hue: 214,
    rays: .08, caustic: 0, snow: .35, plank: .3, bub: .15, ember: 0, dark: .3, lantern: 1,
    sound: { drone: 28, pad: [52, 55, 59, 64], padVol: .055, water: .35, cutoff: 1100,
      bell: { scale: [64, 67, 71, 74, 76], gap: [2.5, 6], vol: .04 } },
    things: [{ t: 'jelly', n: 18, layer: [.5, 1.25], hue: [185, 205], size: [.7, 1.2] },
             { t: 'cluster', n: 6, layer: [.4, .8], size: [.6, .9] },
             { t: 'squid', n: 5, layer: [.7, 1] }, { t: 'combjelly', n: 6, layer: [.6, 1.1] }, { t: 'shark', n: 1, at: .86 }] },

  { id: 'snow', name: 'Marine snow', line: 'Everything falls past you. Something enormous passes.', len: 8, pace: .65,
    top: [8, 18, 40], bot: [4, 9, 24], glow: [120, 160, 220], glowAmt: .3, hue: 205,
    rays: 0, caustic: 0, snow: 1, plank: .1, bub: 0, ember: 0, dark: .35, lantern: 1.1,
    sound: { drone: 26, pad: [50, 57, 62, 64], padVol: .035, water: .12, cutoff: 600,
      bell: { scale: [62, 69, 74, 81], gap: [6, 11], vol: .03 } },
    things: [{ t: 'jelly', n: 2, layer: [.4, .5], hue: [200, 215], size: [1.1, 1.4] },
             { t: 'manta', n: 1, at: .22 }, { t: 'whale', n: 1, at: .65 }, { t: 'calf', n: 1, at: .65 }] },

  { id: 'chain', name: 'Drifting chains', line: 'Living lights, linked together', len: 5, pace: .9,
    top: [5, 12, 30], bot: [2, 6, 16], glow: [60, 200, 200], glowAmt: .22, hue: 200,
    rays: 0, caustic: 0, snow: .15, plank: .85, bub: .05, ember: 0, dark: .45, lantern: 1.3,
    sound: { drone: 28, pad: [55, 59, 62, 66], padVol: .05, water: .2, cutoff: 900,
      bell: { scale: [72, 76, 79, 84, 88], gap: [.7, 1.8], vol: .028 } },
    things: [{ t: 'chain', n: 9, layer: [.5, 1.1] }, { t: 'salps', n: 5, layer: [.6, 1.1] }, { t: 'jelly', n: 3, layer: [.5, .8], hue: [165, 200], size: [.7, 1] }] },

  { id: 'midnight', name: 'Midnight', line: 'No sunlight. Only your lantern.', len: 7, pace: .85,
    top: [4, 9, 24], bot: [2, 3, 11], glow: [60, 130, 150], glowAmt: .18, hue: 192,
    rays: 0, caustic: 0, snow: .2, plank: .6, bub: 0, ember: 0, dark: .55, lantern: 2,
    sound: { drone: 21, pad: [45, 52, 56, 59], padVol: .05, water: .1, cutoff: 420,
      bell: { scale: [57, 64, 69], gap: [7, 12], vol: .03 }, thump: 1 },
    things: [{ t: 'angler', n: 6, layer: [.7, 1] }, { t: 'eyes', n: 16, layer: [.8, 1] },
             { t: 'vsquid', n: 3, layer: [.8, 1] }, { t: 'gulper', n: 3, layer: [.8, 1] }, { t: 'lfish', n: 4, layer: [.7, 1] }] },

  { id: 'vents', name: 'The vents', line: 'Heat from inside the earth', len: 5, pace: .8,
    top: [24, 6, 5], bot: [9, 2, 3], glow: [255, 110, 40], glowAmt: .22, hue: 18,
    rays: 0, caustic: 0, snow: .2, plank: .1, bub: .2, ember: 1, dark: .25, lantern: 1,
    sound: { drone: 26, pad: [38, 45, 50, 53], padVol: .05, water: .1, cutoff: 500,
      bell: { scale: [50, 53, 57], gap: [6, 11], vol: .03 }, rumble: 1, crackle: 1 },
    // the seabed and every vent share one depth ('at') and one layer, so the vents stay planted on the floor.
    // the floor sits on a far, slow layer so it rises gently and the vents stay on screen for a while.
    things: [{ t: 'plume', n: 6, at: .58, layer: [VENT_LAYER, VENT_LAYER] }, { t: 'shrimp', n: 5, layer: [.7, 1] },
             { t: 'ground', n: 1, at: .58, layer: [VENT_LAYER, VENT_LAYER] }] },

  { id: 'trench', name: 'The trench', line: 'The quietest place on earth', len: 9, pace: .65,
    top: [3, 5, 12], bot: [1, 1, 5], glow: [60, 100, 160], glowAmt: .14, hue: 208,
    rays: 0, caustic: 0, snow: .25, plank: .15, bub: 0, ember: 0, dark: .6, lantern: 1.8,
    sound: { drone: 23, pad: [40, 47, 52, 55], padVol: .04, water: .05, cutoff: 300,
      bell: { scale: [52, 59], gap: [10, 16], vol: .025 }, ping: 7 },
    things: [{ t: 'gsquid', n: 1, at: .2 }, { t: 'eye', n: 1, at: .8 }, { t: 'cluster', n: 3, layer: [.4, .6], size: [.5, .8] },
             { t: 'amphipod', n: 8, layer: [.7, 1] }] },

];

const Zones = (() => {
  let start = 0;
  for (const z of ZONES) { z.start = start; start += z.len; z.end = start; }
  const total = start;
  const NUM = ['glowAmt', 'rays', 'caustic', 'snow', 'plank', 'bub', 'ember', 'dark', 'lantern', 'hue'];
  const COL = ['top', 'bot', 'glow'];
  const HALF = 0.9;                       // zones blend across 0.9 screens either side of the border
  const smooth = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };

  // everything about the water at depth d, blended smoothly between neighbouring zones
  function at(d, out) {
    let i = 0;
    while (i < ZONES.length - 1 && d >= ZONES[i].end) i++;
    const z = ZONES[i];
    let w = 0, b = z;
    if (i < ZONES.length - 1 && d > z.end - HALF) { w = smooth((d - (z.end - HALF)) / (2 * HALF)); b = ZONES[i + 1]; }
    else if (i > 0 && d < z.start + HALF) { w = smooth(1 - (d - (z.start - HALF)) / (2 * HALF)); b = ZONES[i - 1]; }
    const o = out || {};
    for (const k of NUM) o[k] = z[k] + (b[k] - z[k]) * w;
    for (const k of COL) o[k] = (o[k] || [0, 0, 0]).map((_, j) => z[k][j] + (b[k][j] - z[k][j]) * w);
    o.index = i; o.zone = z; o.blend = w;
    o.local = Math.max(0, Math.min(1, (d - z.start) / z.len));
    o.soundIndex = w > .5 ? ZONES.indexOf(b) : i;
    return o;
  }
  return { total, at, smooth };
})();
