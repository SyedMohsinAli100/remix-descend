const CONFIG = {
  // Optional: save your own calm track here. Otherwise a generated one plays.
  menuTrack: 'audio/menu.mp3',   // serene music for the menu (optional)
  maxPixelRatio: 1.5,   // lower this if your laptop struggles
  mouseDepth: 1,        // strength of the 3D mouse effect

  // Optional music for the ocean journey. Leave the file out and a generated soundscape plays.
  oceanTrack: 'audio/ocean.mp3',
  oceanMusic: 'auto',          // 'auto': use the file if it exists. 'generated': always use the generated sound.
  menuFileInOcean: 0.85,       // volume of menu.mp3 during the journey (it gets lower and duller with depth)
  oceanFileVolume: 0.8,        // volume of ocean.mp3 (0 to 1)
  generatedWithFile: 0.3,      // how loud the generated layers stay under ocean.mp3 (0 to 1)
  keepMenuMusic: true,         // true: menu.mp3 keeps playing quietly during the journey instead of fading out

  // Whale calls. whale1.mp3 plays when the whale swims past. On the ocean floor all three play at random, one at a time,
  // muffled and lowered in pitch.
  whaleTracks: ['audio/whale1.mp3', 'audio/whale2.mp3', 'audio/whale3.mp3'],
  whaleVolume: 0.9,
  floorCallVolume: 0.8,
  floorCallPitch: 0.8,         // 1 = unchanged, lower = deeper
  floorCallMuffle: 650,        // low-pass in Hz, lower = more muffled

  touchVolume: 1,              // volume of the small notes when you touch things (0 turns them off)
  eyeSoundVolume: 0.9,         // the low, uneasy sound when the giant eye opens (0 turns it off)

  // Glass shades (RGB, 0 to 1)
  shades: [
    [0.05, 0.22, 0.42], [0.10, 0.42, 0.62], [0.20, 0.66, 0.78], [0.50, 0.88, 0.92],
    [0.80, 0.96, 1.00], [0.12, 0.30, 0.55], [0.34, 0.50, 0.80],
  ],

  // When each stage of the opening starts, in seconds
  timeline: { rows: 2.4, form: 5.6, hold: 8.6, dive: 9.8, menu: 13.4 },
};
