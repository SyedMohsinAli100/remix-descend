// Sound for the journey. Everything is generated, so no files are needed.
// It shares the audio engine from audio.js and changes with the zone you are in:
// a drone and a soft chord that glide to new notes, water that muffles with depth,
// bells, and special sounds (whale song, rumbling vents, glass ticks, sonar pings).
// If you add audio/ocean.mp3 (see config.js) it plays as the main music and these
// layers drop to a quiet bed underneath.
class OceanSound {
  constructor(sound) {
    this.s = sound;
    this.started = false;
    this.zone = -1;
    this.next = { bell: 0, glass: 0, tick: 0, ping: 0, thump: 0 };
    this.mix = 1;
  }

  start() {
    this.hushed = false;
    const s = this.s;
    if (this.started || !s.ctx) return;
    this.started = true;
    const ctx = s.ctx;
    const hz = m => 440 * Math.pow(2, (m - 69) / 12);

    this.bus = ctx.createGain();
    this.bus.gain.value = 0;
    const soft = ctx.createBiquadFilter();          // soften everything
    soft.type = 'lowpass'; soft.frequency.value = 1700;
    this.bus.connect(soft); soft.connect(s.master); soft.connect(s.reverb);

    // noise used for water, rumble and splashes
    const len = ctx.sampleRate * 3, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    this.noise = buf;
    const loop = () => { const n = ctx.createBufferSource(); n.buffer = buf; n.loop = true; n.start(); return n; };

    // deep drone: two sine waves a fifth apart
    this.droneGain = ctx.createGain(); this.droneGain.gain.value = 0.05;
    this.droneGain.connect(this.bus);
    this.droneOsc = [1, 1.5].map((r, i) => {
      const o = ctx.createOscillator(); o.frequency.value = hz(33) * r; o.detune.value = i * 4 - 2;
      o.connect(this.droneGain); o.start(); return o;
    });

    // soft chord
    this.padGain = ctx.createGain(); this.padGain.gain.value = 0;
    this.padGain.connect(this.bus);
    this.padOsc = [0, 1, 2, 3].map(i => {
      const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = hz(57 + i * 4); o.detune.value = i * 3 - 4;
      o.connect(this.padGain); o.start(); return o;
    });

    // water
    this.waterFilter = ctx.createBiquadFilter(); this.waterFilter.type = 'lowpass'; this.waterFilter.frequency.value = 2400;
    this.waterGain = ctx.createGain(); this.waterGain.gain.value = 0;
    loop().connect(this.waterFilter).connect(this.waterGain).connect(this.bus);

    // rumble: very low noise that swells slowly (used at the vents)
    const rf = ctx.createBiquadFilter(); rf.type = 'lowpass'; rf.frequency.value = 95;
    this.rumbleGain = ctx.createGain(); this.rumbleGain.gain.value = 0;
    const lfo = ctx.createOscillator(), lfoGain = ctx.createGain();
    lfo.frequency.value = 0.27; lfoGain.gain.value = 0.35; lfo.connect(lfoGain).connect(this.rumbleGain.gain); lfo.start();
    loop().connect(rf).connect(this.rumbleGain).connect(this.bus);

    this.hz = hz;
    this.loadWhales();
    this.bus.gain.setTargetAtTime(this.mix, ctx.currentTime, 2.2);
    this.splash(1);

    // optional music file for the journey
    const f = s.oceanFile;
    if (CONFIG.oceanMusic !== 'generated' && f && s.oceanFileReady) {
      f.muted = s.muted; f.volume = 0; f.play().catch(() => {});
      s.fadeFile(f, CONFIG.oceanFileVolume, 4);
      this.mix = CONFIG.generatedWithFile;
      this.bus.gain.setTargetAtTime(this.mix, ctx.currentTime, 2.2);
    }
    // keep the menu music underneath only if asked to
    if (CONFIG.keepMenuMusic && s.file && !s.fileBad) { s.fadeFile(s.file, CONFIG.menuFileInOcean, 3); this.mix = CONFIG.generatedWithFile; this.bus.gain.setTargetAtTime(this.mix, ctx.currentTime, 2.2); }
    else s.menuMusic(false, 3.5);
  }

  // the floor: every sound fades away into silence (the menu music is not restarted yet)
  hush(seconds = 5) {
    const s = this.s;
    if (!this.started || !s.ctx) return;
    this.hushed = true;
    this.bus.gain.setTargetAtTime(0, s.ctx.currentTime, seconds / 3);
    if (s.file && !s.fileBad) s.fadeFile(s.file, 0, seconds);
    if (s.oceanFile) s.fadeFile(s.oceanFile, 0, seconds);
  }

  // going back to the menu: fade the journey out and the menu music in
  stop() {
    this.stopFloorCalls();
    const s = this.s;
    if (!this.started || !s.ctx) return;
    this.started = false;
    const ctx = s.ctx, t = ctx.currentTime;
    this.bus.gain.setTargetAtTime(0, t, 1.0);
    const bus = this.bus, nodes = [...this.droneOsc, ...this.padOsc];
    setTimeout(() => { try { nodes.forEach(o => o.stop()); bus.disconnect(); } catch (e) {} }, 5000);
    this.zone = -1;
    if (s.oceanFile && s.oceanFileReady) s.fadeFile(s.oceanFile, 0, 3, () => s.oceanFile.pause());
    s.menuMusic(true, 3);
    clearInterval(this._rise); let n = 0;
    this._rise = setInterval(() => { s.depthMusic(0, 3); if (++n > 90) clearInterval(this._rise); }, 50);   // lift the music back up
  }

  // called every frame. p: blended water settings, info: { speed, gather }
  update(p, info) {
    const s = this.s;
    if (!this.started || !s.ctx || s.ctx.state !== 'running') return;
    const ctx = s.ctx, t = ctx.currentTime, sd = ZONES[p.soundIndex].sound;

    if (p.soundIndex !== this.zone) {            // new zone: glide to its notes
      this.zone = p.soundIndex;
      const hz = this.hz;
      this.droneOsc.forEach((o, i) => o.frequency.setTargetAtTime(hz(sd.drone) * (i ? 1.5 : 1), t, 2.5));
      this.padOsc.forEach((o, i) => o.frequency.setTargetAtTime(hz(sd.pad[i % sd.pad.length]), t, 2.5));
      this.padGain.gain.setTargetAtTime(sd.padVol, t, 3);
      this.rumbleGain.gain.setTargetAtTime(sd.rumble ? 0.5 : 0, t, 2.5);
    }
    const speed = Math.min(Math.abs(info.speed), 2);
    this.waterFilter.frequency.setTargetAtTime(sd.cutoff * .7 + speed * 120, t, 0.4);
    this.waterGain.gain.setTargetAtTime(sd.water * 0.03 + speed * 0.005, t, 0.4);
    this.droneGain.gain.setTargetAtTime(0.04 + p.local * 0.015 + info.gather * 0.02, t, 1);
    if (info.gather > 0) this.padGain.gain.setTargetAtTime(sd.padVol + info.gather * 0.06, t, 1);

    const rand = (a, b) => a + Math.random() * (b - a);
    const scheduled = (key, gap, fn) => {
      if (t < this.next[key]) return;
      this.next[key] = t + rand(gap[0], gap[1]);
      fn();
    };
    const b = sd.bell;
    if (b) scheduled('bell', b.gap, () => this.note(b.scale[Math.floor(Math.random() * b.scale.length)], 4, b.vol));
    if (sd.glass) scheduled('glass', [.3, 1.6], () => this.note([72, 74, 76, 79, 81, 84, 88][Math.floor(Math.random() * 7)], 1.2, .02));
    if (sd.ticks) scheduled('tick', [.5, 1.8], () => this.note(76 + Math.floor(Math.random() * 8), 1.5, .006));
    if (sd.crackle) scheduled('tick', [.05, .5], () => this.click());
    if (sd.thump) scheduled('thump', [9, 16], () => this.thump());
    if (sd.ping) scheduled('ping', [sd.ping, sd.ping + 3], () => { this.ping(); if (this.onPing) this.onPing(); });
  }

  note(midi, length, volume) {
    const ctx = this.s.ctx, t = ctx.currentTime, o = ctx.createOscillator(), a = ctx.createGain();
    o.frequency.value = this.hz(midi);
    a.gain.setValueAtTime(0, t);
    a.gain.linearRampToValueAtTime(volume * .7, t + .5);
    a.gain.setTargetAtTime(0, t + .6, length / 3);
    o.connect(a); a.connect(this.bus);
    o.start(t); o.stop(t + length * 1.5);
  }

  // short noise burst: water splash, spark crackle
  burst(freq, length, volume, q = .7) {
    const ctx = this.s.ctx, t = ctx.currentTime;
    const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), a = ctx.createGain();
    src.buffer = this.noise;
    f.type = 'bandpass'; f.Q.value = q;
    f.frequency.setValueAtTime(freq, t);
    f.frequency.exponentialRampToValueAtTime(Math.max(80, freq * .15), t + length);
    a.gain.setValueAtTime(volume, t);
    a.gain.exponentialRampToValueAtTime(.0008, t + length);
    src.connect(f).connect(a).connect(this.bus);
    src.start(t, Math.random() * 2); src.stop(t + length + .1);
  }
  splash(size = 1) { if (this.s.ctx) this.burst(1200, 1.4 * size, .1 * size); }
  click() { this.burst(1800 + Math.random() * 1500, .06, .015, 3); }

  // a low heartbeat-like thump, now and then in the dark
  thump() {
    const ctx = this.s.ctx, t = ctx.currentTime, o = ctx.createOscillator(), a = ctx.createGain();
    o.frequency.setValueAtTime(70, t); o.frequency.exponentialRampToValueAtTime(34, t + .35);
    a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(.05, t + .05); a.gain.exponentialRampToValueAtTime(.001, t + .6);
    o.connect(a); a.connect(this.bus); o.start(t); o.stop(t + .7);
  }

  // sonar ping in the trench
  ping() {
    const ctx = this.s.ctx, t = ctx.currentTime, o = ctx.createOscillator(), a = ctx.createGain();
    o.frequency.value = this.hz(81);
    a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(.05, t + .01); a.gain.setTargetAtTime(0, t + .05, .5);
    o.connect(a); a.connect(this.bus); o.start(t); o.stop(t + 3);
  }

  // whale song: a slow rising and falling call with a gentle wobble
  // ---- small touches: jelly notes, the click ripple, a startled deep fish ----
  // k: 0 at the surface, 1 at the bottom. The deeper, the lower the notes.
  tone(freq, vol, len, send = .5, type = 'sine') {
    const s = this.s, ctx = s.ctx, t = ctx.currentTime;
    const o = ctx.createOscillator(), a = ctx.createGain(), snd = ctx.createGain();
    o.type = type; o.frequency.value = freq;
    a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(vol, t + .03); a.gain.exponentialRampToValueAtTime(.0008, t + len);
    snd.gain.value = send;
    o.connect(a); a.connect(s.master); a.connect(snd); snd.connect(s.reverb);
    o.start(t); o.stop(t + len + .1);
  }
  touchNote(seed, k) {                                          // a jellyfish notices you
    if (!this.started || !this.s.ctx || this.hushed) return;
    const scale = [0, 2, 4, 7, 9], i = Math.floor(((seed || 0) * 7.13) % 1 * 5 + 5) % 5;
    const midi = 84 - 24 * k + scale[i];
    this.tone(this.hz(midi), .05 * CONFIG.touchVolume, 2.6, .6);
    this.tone(this.hz(midi + 12), .012 * CONFIG.touchVolume, 1.8, .7);
  }
  pokeNote(k) {                                                 // the click ripple
    if (!this.started || !this.s.ctx || this.hushed) return;
    this.tone(this.hz(72 - 24 * k), .06 * CONFIG.touchVolume, 1.8, .55);
    this.tone(this.hz(79 - 24 * k), .03 * CONFIG.touchVolume, 1.2, .55);
  }
  flinchNote() {                                                // a blind deep fish bolts: one low soft thump
    if (!this.started || !this.s.ctx || this.hushed) return;
    const s = this.s, ctx = s.ctx, t = ctx.currentTime, o = ctx.createOscillator(), a = ctx.createGain();
    o.frequency.setValueAtTime(78, t); o.frequency.exponentialRampToValueAtTime(38, t + .6);
    a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(.12 * CONFIG.touchVolume, t + .04); a.gain.exponentialRampToValueAtTime(.001, t + .8);
    o.connect(a); a.connect(s.master); a.connect(s.reverb); o.start(t); o.stop(t + .9);
  }

  // ---- recorded whale calls ----
  loadWhales() {
    if (this.whaleBufs || this._loading || !CONFIG.whaleTracks) return;
    this._loading = true;
    const ctx = this.s.ctx;
    Promise.all(CONFIG.whaleTracks.map(u => fetch(u).then(r => r.arrayBuffer()).then(b => ctx.decodeAudioData(b)).catch(() => null)))
      .then(list => { this.whaleBufs = list; });
  }

  // play one call with a fade in and a fade out. opts: vol, rate, cutoff, send (reverb), fadeIn, fadeOut
  call(buf, o) {
    const s = this.s, ctx = s.ctx, t = ctx.currentTime;
    const src = ctx.createBufferSource(); src.buffer = buf; src.playbackRate.value = o.rate || 1;
    const filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = o.cutoff || 18000; filter.Q.value = .5;
    const amp = ctx.createGain();
    const len = buf.duration / (o.rate || 1), fi = Math.min(o.fadeIn, len / 3), fo = Math.min(o.fadeOut, len / 3);
    amp.gain.setValueAtTime(0, t);
    amp.gain.linearRampToValueAtTime(o.vol, t + fi);
    amp.gain.setValueAtTime(o.vol, t + len - fo);
    amp.gain.linearRampToValueAtTime(0, t + len);
    const send = ctx.createGain(); send.gain.value = o.send || .2;
    src.connect(filter); filter.connect(amp); amp.connect(s.master); amp.connect(send); send.connect(s.reverb);
    src.start(t);
    src.onended = () => { try { amp.disconnect(); send.disconnect(); } catch (e) {} };
    (this.playing = this.playing || new Set()).add(amp);
    src.addEventListener('ended', () => this.playing.delete(amp));
    return len;
  }

  // the whale swims past: its call, second recording (whale2.mp3)
  whale() {
    if (!this.started || !this.s.ctx) return;
    const b = this.whaleBufs && this.whaleBufs[1];
    if (b) { this.call(b, { vol: CONFIG.whaleVolume, rate: 1, send: .35, fadeIn: 1.2, fadeOut: 2.2 }); return; }
    const ctx = this.s.ctx, t = ctx.currentTime;
    [1, 1.5].forEach((ratio, k) => {
      const o = ctx.createOscillator(), a = ctx.createGain(), v = ctx.createOscillator(), vg = ctx.createGain();
      const base = 120 * ratio;
      o.frequency.setValueAtTime(base, t + k * .7);
      o.frequency.exponentialRampToValueAtTime(base * 2.2, t + 3 + k * .7);
      o.frequency.exponentialRampToValueAtTime(base * .8, t + 8 + k * .7);
      v.frequency.value = 5; vg.gain.value = 5 * ratio;
      v.connect(vg).connect(o.frequency);
      a.gain.setValueAtTime(0, t + k * .7);
      a.gain.linearRampToValueAtTime(.09 / (k + 1), t + 2.5 + k * .7);
      a.gain.setTargetAtTime(0, t + 5 + k * .7, 1.3);
      o.connect(a); a.connect(this.bus);
      o.start(t + k * .7); v.start(t + k * .7); o.stop(t + 11); v.stop(t + 11);
    });
  }

  // on the floor: the three calls at random, one at a time, deep and muffled, each fading in and out
  startFloorCalls() {
    this.stopFloorCalls();
    this._floor = true;
    let last = -1;
    const next = (wait) => {
      this._floorTimer = setTimeout(() => {
        if (!this._floor || !this.s.ctx) return;
        const bufs = (this.whaleBufs || []).filter(Boolean);
        if (!bufs.length) { next(4000); return; }
        let i; do { i = Math.floor(Math.random() * bufs.length); } while (bufs.length > 1 && i === last);
        last = i;
        const len = this.call(bufs[i], {
          vol: CONFIG.floorCallVolume * (.75 + Math.random() * .25), rate: CONFIG.floorCallPitch * (.96 + Math.random() * .08),
          cutoff: CONFIG.floorCallMuffle, send: .55, fadeIn: 2.2, fadeOut: 3,
        });
        next(len * 1000 + 3500 + Math.random() * 7000);        // never two at once
      }, wait);
    };
    next(1500);
  }

  stopFloorCalls(fade = 1.2) {
    this._floor = false;
    clearTimeout(this._floorTimer);
    if (!this.playing || !this.s.ctx) return;
    const t = this.s.ctx.currentTime;
    this.playing.forEach(a => { try { a.gain.cancelScheduledValues(t); a.gain.setValueAtTime(a.gain.value, t); a.gain.linearRampToValueAtTime(0, t + fade); } catch (e) {} });
  }

  // the giant eye opens: a deep, uneasy swell. A sub-bass that sinks, two clashing low notes that beat against
  // each other, a breath of rumble, and one faint high sliding tone far away. Slow in, long out.
  eyeSting() {
    if (!this.started || !this.s.ctx || !CONFIG.eyeSoundVolume) return;
    const s = this.s, ctx = s.ctx, t = ctx.currentTime, V = CONFIG.eyeSoundVolume, L = 11;
    const out = ctx.createGain(), send = ctx.createGain();
    out.gain.setValueAtTime(0, t);
    out.gain.linearRampToValueAtTime(V, t + 3.5);
    out.gain.setValueAtTime(V, t + 5);
    out.gain.linearRampToValueAtTime(0, t + L);
    send.gain.value = .45;
    out.connect(s.master); out.connect(send); send.connect(s.reverb);
    const stop = [];
    const osc = (type, f0, f1, vol, cutoff, det = 0) => {
      const o = ctx.createOscillator(), a = ctx.createGain(), lp = ctx.createBiquadFilter();
      o.type = type; o.detune.value = det;
      o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + L);
      lp.type = 'lowpass'; lp.frequency.value = cutoff; a.gain.value = vol;
      o.connect(lp); lp.connect(a); a.connect(out); o.start(t); o.stop(t + L + .5); stop.push(o);
      return a;
    };
    osc('sine', 46, 30, .9, 400);                       // the sub
    osc('sawtooth', 55, 50, .22, 240);                  // low and rough, so small speakers hear it too
    osc('sawtooth', 58.3, 52.8, .2, 240, 8);            // a minor second above: the beating is the unease
    // the weight pulses slowly, like something breathing
    const lfo = ctx.createOscillator(), lg = ctx.createGain();
    lfo.frequency.value = .35; lg.gain.value = .25; lfo.connect(lg); lg.connect(out.gain); lfo.start(t); lfo.stop(t + L);
    // rumble
    const nb = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), d = nb.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const n = ctx.createBufferSource(), nf = ctx.createBiquadFilter(), ng = ctx.createGain();
    n.buffer = nb; n.loop = true; nf.type = 'lowpass'; nf.frequency.setValueAtTime(90, t); nf.frequency.linearRampToValueAtTime(240, t + 5); nf.frequency.linearRampToValueAtTime(70, t + L);
    ng.gain.value = .5; n.connect(nf); nf.connect(ng); ng.connect(out); n.start(t); n.stop(t + L);
    // far above, a thin tone that slowly slides down and out of tune
    const hi = ctx.createOscillator(), hg = ctx.createGain();
    hi.type = 'sine'; hi.frequency.setValueAtTime(932, t + 1.5); hi.frequency.exponentialRampToValueAtTime(655, t + L);
    hg.gain.setValueAtTime(0, t + 1.5); hg.gain.linearRampToValueAtTime(.025, t + 5); hg.gain.linearRampToValueAtTime(0, t + L);
    hi.connect(hg); hg.connect(send); hi.start(t + 1.5); hi.stop(t + L + .5);
    // two slow heavy thumps
    [3.2, 4.4].forEach((at, i) => {
      const o = ctx.createOscillator(), a = ctx.createGain();
      o.frequency.setValueAtTime(62, t + at); o.frequency.exponentialRampToValueAtTime(34, t + at + .5);
      a.gain.setValueAtTime(0, t + at); a.gain.linearRampToValueAtTime(.7 - i * .2, t + at + .04); a.gain.exponentialRampToValueAtTime(.001, t + at + 1.1);
      o.connect(a); a.connect(out); o.start(t + at); o.stop(t + at + 1.2);
    });
  }

  // the big warm chord as the ring completes
  swell() {
    if (!this.started || !this.s.ctx) return;
    [57, 64, 69, 76, 81].forEach((m, i) => this.note(m, 6, .05 - i * .005));
  }
}
