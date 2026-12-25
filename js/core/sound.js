/* Efectes sonors i música ambiental sintetitzats amb Web Audio (sense fitxers d'àudio externs). */
(function () {
  'use strict';
  const OM = window.OM;

  let ctx = null, master = null, musicGain = null, musicTimer = null;
  // Tauleta o mòbil amb l'app amagada: res no ha de sonar ni tornar a engegar l'àudio (p. ex. el ritme d'una cançó).
  const away = () => OM.touch() && document.hidden;

  function ensure() {
    if (away()) return null;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain();
      master.connect(ctx.destination);
      musicGain = ctx.createGain();
      musicGain.gain.value = 0;
      musicGain.connect(master);
    }
    if (ctx.state !== 'running') ctx.resume().catch(() => {});
    return ctx;
  }

  function tone(freq, start, dur, opts) {
    opts = opts || {};
    const c = ctx;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = opts.type || 'sine';
    o.frequency.setValueAtTime(freq, start);
    if (opts.slide) o.frequency.exponentialRampToValueAtTime(opts.slide, start + dur);
    const vol = (opts.vol == null ? 0.25 : opts.vol);
    g.gain.setValueAtTime(0.0001, start);
    g.gain.exponentialRampToValueAtTime(vol, start + Math.min(0.02, dur / 4));
    g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    o.connect(g); g.connect(opts.dest || master);
    o.start(start); o.stop(start + dur + 0.05);
  }

  const SFX = {
    click: (t) => tone(660, t, 0.07, { type: 'triangle', vol: 0.15 }),
    pop: (t) => tone(520, t, 0.12, { type: 'sine', slide: 900, vol: 0.2 }),
    correct: (t) => { tone(784, t, 0.12, { type: 'triangle' }); tone(1046, t + 0.1, 0.22, { type: 'triangle' }); },
    // To suau i curiós (no "error"), per no generar frustració.
    oops: (t) => { tone(440, t, 0.14, { type: 'sine', vol: 0.14 }); tone(392, t + 0.12, 0.2, { type: 'sine', vol: 0.12 }); },
    star: (t) => [880, 1175, 1568].forEach((f, i) => tone(f, t + i * 0.08, 0.25, { type: 'triangle', vol: 0.18 })),
    coin: (t) => { tone(988, t, 0.08, { type: 'square', vol: 0.08 }); tone(1319, t + 0.07, 0.25, { type: 'square', vol: 0.08 }); },
    jump: (t) => tone(300, t, 0.18, { type: 'square', slide: 700, vol: 0.06 }),
    whoosh: (t) => tone(900, t, 0.25, { type: 'sine', slide: 200, vol: 0.08 }),
    flip: (t) => tone(400, t, 0.06, { type: 'triangle', slide: 600, vol: 0.12 }),
    unlock: (t) => [523, 659, 784, 1046].forEach((f, i) => tone(f, t + i * 0.09, 0.3, { type: 'triangle', vol: 0.18 })),
    fanfare: (t) => {
      const seq = [523, 659, 784, 659, 784, 1046];
      seq.forEach((f, i) => tone(f, t + i * 0.12, i === seq.length - 1 ? 0.6 : 0.16, { type: 'triangle', vol: 0.2 }));
      [262, 330, 392].forEach((f) => tone(f, t + 0.6, 0.7, { type: 'sine', vol: 0.08 }));
    },
    beat: (t) => tone(110, t, 0.12, { type: 'sine', slide: 60, vol: 0.25 }),
  };

  // Música: arpegi pentatònic suau, generat per franges perquè no es repeteixi exactament.
  const SCALE = [261.6, 293.7, 329.6, 392.0, 440.0, 523.3, 587.3, 659.3];
  function scheduleMusic() {
    // Amb l'app amagada el rellotge de l'àudio s'atura: les notes s'acumularien i sonarien totes de cop en tornar.
    if (!ctx || away()) return;
    const t0 = ctx.currentTime + 0.05;
    const chord = [0, 2, 4][Math.floor(Math.random() * 3)];
    for (let i = 0; i < 8; i++) {
      const idx = (chord + [0, 2, 4, 2, 5, 4, 2, 1][i]) % SCALE.length;
      tone(SCALE[idx], t0 + i * 0.5, 0.9, { type: 'sine', vol: 0.06, dest: musicGain });
    }
    tone(SCALE[chord] / 2, t0, 3.8, { type: 'triangle', vol: 0.035, dest: musicGain });
  }

  OM.sound = {
    unlock() { ensure(); },
    play(name) {
      const st = OM.store && OM.store.state ? OM.store.state.settings : { sfx: true, volume: 1 };
      if (!st.sfx) return;
      if (!ensure()) return;
      master.gain.value = Math.max(0.0001, st.volume);
      const fn = SFX[name];
      if (fn) { try { fn(ctx.currentTime + 0.01); } catch (e) { /* res */ } }
    },
    /** Nota musical curta (per al joc de les llums que canten). */
    tone(freq, dur) {
      const st = OM.store && OM.store.state ? OM.store.state.settings : { sfx: true, volume: 1 };
      if (!st.sfx || !ensure()) return;
      master.gain.value = Math.max(0.0001, st.volume);
      try { tone(freq, ctx.currentTime + 0.01, dur || 0.3, { type: 'triangle', vol: 0.2 }); } catch (e) { /* res */ }
    },
    music(on) {
      const st = OM.store.state.settings;
      if (on == null) on = st.music;
      if (!ensure()) return;
      clearInterval(musicTimer);
      if (on) {
        musicGain.gain.setTargetAtTime(st.musicVolume * 0.6, ctx.currentTime, 0.5);
        scheduleMusic();
        musicTimer = setInterval(scheduleMusic, 4000);
      } else {
        musicGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.3);
      }
    },
    /** Baixa la música mentre parla la veu. */
    duck(on) {
      if (!ctx || !musicGain || !OM.store.state.settings.music) return;
      const v = on ? 0.08 : OM.store.state.settings.musicVolume * 0.6;
      musicGain.gain.setTargetAtTime(v, ctx.currentTime, 0.2);
    },
  };

  // Tauleta i mòbil: en sortir de l'app la música calla, i torna en tornar-hi (iOS deixa l'àudio en estat «interrupted»).
  document.addEventListener('visibilitychange', () => {
    if (!ctx || !OM.touch()) return;
    if (document.visibilityState === 'visible') ensure(); else ctx.suspend().catch(() => {});
  });

  OM.bus.on('speech:start', () => OM.sound.duck(true));
  OM.bus.on('speech:end', () => OM.sound.duck(false));
})();
