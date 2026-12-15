// HULLABALOO — every sound is synthesised here. No audio files, no network.

export function createSound() {
  let ctx = null;
  let master = null;
  let musicGain = null;
  let sfxGain = null;
  let noiseBuf = null;
  let muted = false;
  let started = false;
  let musicTimer = null;
  let nextNoteTime = 0;
  let step = 0;
  let intensity = 0;

  function ensure() {
    if (ctx) return ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.9;
    master.connect(ctx.destination);
    musicGain = ctx.createGain();
    musicGain.gain.value = 0.0;
    musicGain.connect(master);
    sfxGain = ctx.createGain();
    sfxGain.gain.value = 0.85;
    sfxGain.connect(master);

    const len = Math.floor(ctx.sampleRate * 1.2);
    noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    return ctx;
  }

  function now() {
    return ctx ? ctx.currentTime : 0;
  }

  function tone(freq, dur, opt = {}) {
    if (!ctx || muted) return;
    const t0 = now() + (opt.delay || 0);
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = opt.type || 'square';
    o.frequency.setValueAtTime(freq, t0);
    if (opt.to) o.frequency.exponentialRampToValueAtTime(Math.max(30, opt.to), t0 + dur);
    const peak = (opt.gain ?? 0.2);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(peak, t0 + Math.min(0.02, dur * 0.2));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g);
    if (opt.filter) {
      const f = ctx.createBiquadFilter();
      f.type = opt.filter;
      f.frequency.value = opt.filterFreq || 1400;
      f.Q.value = opt.q || 1;
      g.connect(f);
      f.connect(opt.dest || sfxGain);
    } else {
      g.connect(opt.dest || sfxGain);
    }
    o.start(t0);
    o.stop(t0 + dur + 0.02);
  }

  function noise(dur, opt = {}) {
    if (!ctx || muted) return;
    const t0 = now() + (opt.delay || 0);
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    src.playbackRate.value = opt.rate || 1;
    const f = ctx.createBiquadFilter();
    f.type = opt.filter || 'bandpass';
    f.frequency.setValueAtTime(opt.freq || 900, t0);
    if (opt.to) f.frequency.exponentialRampToValueAtTime(Math.max(60, opt.to), t0 + dur);
    f.Q.value = opt.q ?? 1.2;
    const g = ctx.createGain();
    g.gain.setValueAtTime(opt.gain ?? 0.25, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(f);
    f.connect(g);
    g.connect(sfxGain);
    src.start(t0);
    src.stop(t0 + dur + 0.02);
  }

  // ------------------------------------------------------------- music

  // A calliope waltz: melody, off-beat oom-pah, and a tambourine that tightens in
  // the brawl. Eight eighth-notes a bar, two-bar phrase repeated with variation.
  const MEL = [
    72, 76, 79, 76, 72, 76, 79, 83,
    74, 77, 81, 77, 74, 77, 81, 84,
    72, 79, 76, 72, 67, 72, 76, 79,
    71, 74, 79, 74, 67, 74, 79, 74,
  ];
  const BASS = [48, 55, 53, 55, 48, 55, 43, 55, 50, 57, 55, 57, 50, 57, 43, 55];
  const BPM = 138;

  function midi(n) {
    return 440 * Math.pow(2, (n - 69) / 12);
  }

  function schedule() {
    if (!ctx) return;
    const spb = 60 / BPM / 2; // an eighth note
    while (nextNoteTime < now() + 0.25) {
      const s = step % 32;
      const delay = nextNoteTime - now();
      if (delay >= 0) {
        // Melody.
        if (s % 1 === 0) {
          tone(midi(MEL[s]), spb * 1.35, {
            type: 'square', gain: 0.075, delay, filter: 'lowpass', filterFreq: 2600, dest: musicGain,
          });
          tone(midi(MEL[s]) * 2.01, spb * 0.9, { type: 'triangle', gain: 0.02, delay, dest: musicGain });
        }
        // Oom-pah bass on the beat.
        if (s % 4 === 0) {
          tone(midi(BASS[Math.floor(s / 2) % 16]), spb * 2.2, {
            type: 'triangle', gain: 0.13, delay, dest: musicGain,
          });
        }
        // Chord stab on the off-beats.
        if (s % 4 === 2) {
          for (const iv of [0, 4, 7]) {
            tone(midi(MEL[s] - 12 + iv), spb * 0.5, {
              type: 'square', gain: 0.022, delay, dest: musicGain, filter: 'lowpass', filterFreq: 1800,
            });
          }
        }
        // Percussion follows the brawl.
        if (intensity > 0.2 && s % 2 === 1) {
          noise(spb * 0.35, { freq: 6200, q: 1.6, gain: 0.03 + intensity * 0.03, delay, rate: 1.6 });
        }
        if (intensity > 0.6 && s % 8 === 4) {
          noise(0.12, { freq: 260, q: 0.8, gain: 0.07, delay });
        }
      }
      nextNoteTime += spb;
      step++;
    }
  }

  function startMusic() {
    if (!ctx || started) return;
    started = true;
    nextNoteTime = now() + 0.1;
    musicGain.gain.cancelScheduledValues(now());
    musicGain.gain.setValueAtTime(0.0001, now());
    musicGain.gain.exponentialRampToValueAtTime(muted ? 0.0001 : 0.5, now() + 1.6);
    musicTimer = setInterval(schedule, 60);
  }

  return {
    get ready() { return !!ctx; },
    get muted() { return muted; },
    unlock() {
      if (!ensure()) return;
      if (ctx.state === 'suspended') ctx.resume();
      startMusic();
    },
    setMuted(v) {
      muted = v;
      if (musicGain) {
        musicGain.gain.cancelScheduledValues(now());
        musicGain.gain.setValueAtTime(muted ? 0.0001 : 0.5, now() + 0.05);
      }
      if (master) master.gain.value = muted ? 0 : 0.9;
    },
    toggleMute() {
      this.setMuted(!muted);
      return muted;
    },
    setIntensity(v) { intensity = v; },
    // Called when the tab is hidden: silence the fair without losing the player's mute state.
    suspend(on) {
      if (!ctx) return;
      if (on) { if (ctx.state === 'running') ctx.suspend(); }
      else if (ctx.state === 'suspended' && !muted) ctx.resume();
    },
    stopMusic() {
      if (musicTimer) clearInterval(musicTimer);
      musicTimer = null;
      started = false;
    },

    dash() {
      tone(520, 0.11, { type: 'sawtooth', to: 180, gain: 0.1, filter: 'lowpass', filterFreq: 1200 });
      noise(0.09, { freq: 1800, to: 500, gain: 0.06 });
    },
    hit(power = 1) {
      const g = Math.min(0.5, 0.22 + power * 0.2);
      tone(150, 0.16, { type: 'sine', to: 52, gain: g });
      noise(0.13, { freq: 1100, to: 200, gain: 0.18 + power * 0.1, q: 0.7 });
      tone(320, 0.06, { type: 'square', to: 140, gain: 0.06 });
    },
    clash() {
      noise(0.2, { freq: 2600, to: 400, gain: 0.26, q: 0.9 });
      tone(660, 0.14, { type: 'square', to: 220, gain: 0.1 });
    },
    fall() {
      tone(420, 0.5, { type: 'triangle', to: 70, gain: 0.16 });
      noise(0.4, { freq: 700, to: 120, gain: 0.1, q: 0.6 });
    },
    cork() {
      tone(260, 0.1, { type: 'sine', to: 620, gain: 0.16 });
      tone(620, 0.12, { type: 'sine', to: 900, gain: 0.1, delay: 0.07 });
    },
    splat() {
      noise(0.22, { freq: 900, to: 160, gain: 0.24, q: 0.6 });
      tone(180, 0.14, { type: 'sine', to: 90, gain: 0.1 });
    },
    lock() {
      tone(760, 0.07, { type: 'square', gain: 0.07 });
      tone(1140, 0.07, { type: 'square', gain: 0.05, delay: 0.05 });
    },
    reveal() {
      [0, 4, 7, 12].forEach((iv, i) => {
        tone(midi(72 + iv), 0.22, { type: 'square', gain: 0.06, delay: i * 0.06, filter: 'lowpass', filterFreq: 3000 });
      });
    },
    announce() {
      tone(392, 0.16, { type: 'square', gain: 0.08 });
      tone(523, 0.2, { type: 'square', gain: 0.08, delay: 0.14 });
    },
    roundWin() {
      const seq = [72, 76, 79, 84];
      seq.forEach((n, i) => {
        tone(midi(n), 0.26, { type: 'square', gain: 0.09, delay: i * 0.1, filter: 'lowpass', filterFreq: 2800 });
      });
      noise(0.5, { freq: 5000, q: 0.8, gain: 0.05, delay: 0.1 });
    },
    matchWin() {
      const seq = [72, 76, 79, 84, 79, 84, 88];
      seq.forEach((n, i) => {
        tone(midi(n), 0.36, { type: 'square', gain: 0.1, delay: i * 0.13, filter: 'lowpass', filterFreq: 3000 });
      });
      [0, 200, 400].forEach((d) => noise(0.4, { freq: 5200, q: 0.7, gain: 0.05, delay: d / 1000 }));
    },
    clack() { tone(300, 0.05, { type: 'square', gain: 0.05 }); },
    oof() { tone(220, 0.18, { type: 'sawtooth', to: 90, gain: 0.08 }); },
  };
}
