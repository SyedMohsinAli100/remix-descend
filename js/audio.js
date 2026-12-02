// A calm generated soundtrack (or your own file) plus soft effects for the opening.
class Sound {
  constructor() { this.ctx = null; this.muted = false; this.timer = null; this.file = null; }

  init() {
    if (this.ctx) return;
    const ctx = this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    this.master = ctx.createGain();
    this.master.connect(ctx.destination);

    // a large soft room: reverb made from decaying noise
    this.reverb = ctx.createConvolver();
    const length = ctx.sampleRate * 4.5, impulse = ctx.createBuffer(2, length, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = impulse.getChannelData(c);
      for (let i = 0; i < length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, 2.8);
    }
    this.reverb.buffer = impulse;
    const wet = ctx.createGain();
    wet.gain.value = 0.55;
    this.reverb.connect(wet).connect(this.master);

    // the menu music goes through its own volume control so it can fade out when you dive
    this.menuBus = ctx.createGain();
    const soft = ctx.createBiquadFilter();          // a gentle low-pass takes the edge off everything
    soft.type = 'lowpass'; soft.frequency.value = 2000;
    this.menuBus.connect(soft); soft.connect(this.master); soft.connect(this.reverb);

    // optional music files, loaded early so they are ready when needed.
    // A missing file is fine: the generated sound is used instead.
    this.file = this.load(CONFIG.menuTrack, 'file');
    if (this.file) this.routeFile(this.file);
    this.oceanFile = this.load(CONFIG.oceanTrack, 'oceanFile');
  }

  // Send the music file through the Web Audio graph so its pitch and tone can follow the depth:
  // playbackRate (pitch off) lowers the pitch, a low-pass filter dulls it, and a reverb send blurs it.
  routeFile(el) {
    const ctx = this.ctx;
    el.preservesPitch = el.mozPreservesPitch = el.webkitPreservesPitch = false;
    this.fileFilter = ctx.createBiquadFilter();
    this.fileFilter.type = 'lowpass';
    this.fileFilter.frequency.value = 16000;
    this.fileFilter.Q.value = 0.4;
    this.fileDry = ctx.createGain();
    this.fileSend = ctx.createGain();
    this.fileSend.gain.value = 0.05;
    try {
      const src = ctx.createMediaElementSource(el);
      src.connect(this.fileFilter);
      this.fileFilter.connect(this.fileDry).connect(this.master);
      this.fileFilter.connect(this.fileSend).connect(this.reverb);
    } catch (e) {}
  }

  // k: 0 at the surface, 1 at the very bottom. The deeper you go the lower, duller and blurrier the music.
  depthMusic(k, seconds = 0.6) {
    if (!this.ctx || !this.file || !this.fileFilter) return;
    k = Math.max(0, Math.min(1, k));
    const t = this.ctx.currentTime, tc = seconds / 3, c = Math.pow(k, 0.85);
    this._rate = (this._rate || 1) + (1 - 0.4 * c - (this._rate || 1)) * 0.06;     // glide, never jump
    this.file.playbackRate = this._rate;
    this.fileFilter.frequency.setTargetAtTime(16000 * Math.pow(420 / 16000, c), t, tc);   // 16 kHz down to 420 Hz
    this.fileDry.gain.setTargetAtTime(1 - 0.35 * c, t, tc);
    this.fileSend.gain.setTargetAtTime(0.05 + 0.9 * c, t, tc);                            // more reverb = more blur
  }

  load(url, slot) {
    if (!url) return null;
    const el = new Audio(url);
    el.addEventListener('error', () => { this[slot + 'Bad'] = true; if (slot === 'file') this.music(); }, { once: true });
    el.loop = true;
    el.preload = 'auto';
    el.addEventListener('canplaythrough', () => { this[slot + 'Ready'] = true; }, { once: true });
    el.load();
    return el;
  }

  // change the volume of a music file smoothly (files do not go through the Web Audio graph)
  fadeFile(el, to, seconds, then) {
    if (!el) return;
    clearInterval(el._fade);
    const from = el.volume, steps = Math.max(1, Math.round(seconds * 20));
    let i = 0;
    el._fade = setInterval(() => {
      i++;
      el.volume = Math.max(0, Math.min(1, from + (to - from) * Math.min(1, i / steps)));
      if (i >= steps) { clearInterval(el._fade); if (then) then(); }
    }, 50);
  }

  // fade the menu music out (dive) or back in (return to menu)
  menuMusic(on, seconds = 3) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.menuBus.gain.cancelScheduledValues(t);
    if (on) {
      this.menuBus.gain.setValueAtTime(this.menuBus.gain.value, t);
      this.menuBus.gain.setTargetAtTime(1, t, seconds / 3);
      if (this.file && !this.fileBad) { this.file.play().catch(() => {}); this.fadeFile(this.file, 1, seconds); this._rate = this._rate || 1; }
      else this.music();
    } else {
      this.menuBus.gain.setTargetAtTime(0, t, seconds / 3);
      if (this.file && !this.fileBad) this.fadeFile(this.file, 0, seconds, () => this.file.pause());
      // stop scheduling new chords once the fade is over
      clearTimeout(this._stop);
      this._stop = setTimeout(() => { clearInterval(this.timer); this.timer = null; }, seconds * 1000 + 500);
    }
  }

  note(midi, start, length, volume, type = 'sine', attack = 0.02, detune = 0, bus = null) {
    const ctx = this.ctx, osc = ctx.createOscillator(), amp = ctx.createGain();
    osc.type = type;
    osc.frequency.value = 440 * Math.pow(2, (midi - 69) / 12);
    osc.detune.value = detune;
    amp.gain.setValueAtTime(0, start);
    amp.gain.linearRampToValueAtTime(volume, start + attack);
    amp.gain.setTargetAtTime(0, start + Math.max(attack, length * 0.55), length * 0.16);
    osc.connect(amp);
    if (bus) amp.connect(bus);              // the bus reaches the speakers and the reverb itself
    else { amp.connect(this.master); amp.connect(this.reverb); }
    osc.start(start);
    osc.stop(start + length * 1.6);
  }

  // glass ticks while squares appear, then a swell into the zoom
  intro() {
    const t = this.ctx.currentTime, T = CONFIG.timeline;
    const scale = [72, 74, 76, 79, 81, 84, 88];
    for (let i = 0; i < 46; i++) {
      const at = T.dive * Math.pow(i / 46, 0.8);
      this.note(scale[(i * 5) % scale.length], t + at, 0.35, 0.018 + i * 0.0003);
    }
    this.note(36, t, T.dive, 0.09, 'sine', 3);
    this.note(43, t + T.rows, T.dive - T.rows, 0.05, 'triangle', 3);

    const length = (T.menu - T.dive) + 1;
    const buffer = this.ctx.createBuffer(1, this.ctx.sampleRate * length, this.ctx.sampleRate);
    const d = buffer.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const src = this.ctx.createBufferSource(), filter = this.ctx.createBiquadFilter(), amp = this.ctx.createGain();
    src.buffer = buffer;
    filter.type = 'bandpass'; filter.Q.value = 0.8;
    const s = t + T.dive - 0.4;
    filter.frequency.setValueAtTime(180, s);
    filter.frequency.exponentialRampToValueAtTime(2600, s + length * 0.6);
    filter.frequency.exponentialRampToValueAtTime(200, s + length);
    amp.gain.setValueAtTime(0, s);
    amp.gain.linearRampToValueAtTime(0.2, s + length * 0.6);
    amp.gain.linearRampToValueAtTime(0, s + length);
    src.connect(filter).connect(amp);
    amp.connect(this.master); amp.connect(this.reverb);
    src.start(s);
    this.introBus = src;
  }

  music() {
    if (this.timer || (this.file && !this.file.paused)) return;
    if (this.file && !this.fileBad) { this.file.muted = this.muted; this.file.volume = 1; this.file.play().catch(() => {}); return; }
    this.menuBus.gain.value = Math.max(this.menuBus.gain.value, 0.001);
    const chords = [[48, 55, 64, 71, 74], [45, 52, 60, 67, 71], [41, 48, 57, 64, 69], [43, 50, 59, 64, 69]];
    let next = this.ctx.currentTime + 0.05, n = 0;
    const schedule = () => {
      if (next < this.ctx.currentTime) next = this.ctx.currentTime + 0.05;
      while (next < this.ctx.currentTime + 1) {
        const chord = chords[n % chords.length];
        chord.forEach((m, i) => {
          this.note(m, next, 9, i ? 0.028 : 0.06, 'sine', 3, -4, this.menuBus);
          if (i) this.note(m, next, 9, 0.004, 'sine', 4, 5, this.menuBus);
        });
        // a few slow bell notes above each chord
        [1.2, 3.1, 4.4, 6.3].forEach((at, i) =>
          this.note(chord[(n + i * 2) % 4 + 1] + 12, next + at, 5, 0.016, 'sine', 0.7, 0, this.menuBus));
        next += 8; n++;
      }
    };
    schedule();
    this.timer = setInterval(schedule, 250);
  }

  skipIntro() {
    // restart the audio graph so scheduled intro sounds stop immediately
    if (!this.ctx) return;
    this.ctx.close();
    this.ctx = null; this.timer = null; this.file = null; this.oceanFile = null;
    this.fileReady = this.oceanFileReady = false;
    this.init();
    this.master.gain.value = this.muted ? 0 : 1;
  }

  chime() { [76, 83, 88].forEach((m, i) => this.note(m, this.ctx.currentTime + i * 0.09, 1.8, 0.07)); }

  toggle() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 1;
    if (this.file) this.file.muted = this.muted;
    if (this.oceanFile) this.oceanFile.muted = this.muted;
    return this.muted;
  }
}
