/* Veu catalana pròpia de l'app («Ona»): es baixa un sol cop, si els pares ho demanen (Pares → Veus), i parla sense connexió.
 * La síntesi es fa en un Web Worker (assets/veu/ona-1/worker.js). Si no està a punt o falla, `speech.js` fa servir la veu del sistema. */
(function () {
  'use strict';
  const OM = window.OM;
  const NAME = 'Ona (veu de l\'app)';
  const DIR = 'assets/veu/ona-1/', CACHE = 'veu-ona-1';
  // Mida exacta de cada fitxer (tests/ona_voice.py comprova que quadri): serveix per al progrés i per saber si la baixada és sencera.
  const FILES = { 'ona.onnx': 31923238, 'ort.wasm': 14848852, 'ort.mjs': 76976, 'espeak-ng.js': 805659, 'espeak-ng.data': 1136453, 'ona.json': 1252, 'worker.js': 3365 };
  const TOTAL = Object.keys(FILES).reduce((a, k) => a + FILES[k], 0);
  const SILENCE = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAIlYAAESsAAACABAAZGF0YQAAAAA=';

  let worker = null, loading = null, seq = 0, audio = null, unlocked = false, stopNow = null, abort = null, fails = 0;
  const waiting = new Map();   // id → { ok, ko }
  const cache = new Map();     // text i velocitat → Promise<{ url, dur }>

  const url = (f) => new URL(DIR + f, document.baseURI).href;
  function wav(pcm, rate) {
    const b = new DataView(new ArrayBuffer(44 + pcm.length * 2));
    const s = (o, t) => { for (let i = 0; i < t.length; i++) b.setUint8(o + i, t.charCodeAt(i)); };
    s(0, 'RIFF'); b.setUint32(4, 36 + pcm.length * 2, true); s(8, 'WAVEfmt '); b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, 1, true);
    b.setUint32(24, rate, true); b.setUint32(28, rate * 2, true); b.setUint16(32, 2, true); b.setUint16(34, 16, true); s(36, 'data'); b.setUint32(40, pcm.length * 2, true);
    for (let i = 0; i < pcm.length; i++) b.setInt16(44 + i * 2, Math.max(-1, Math.min(1, pcm[i])) * 32767, true);
    return new Blob([b.buffer], { type: 'audio/wav' });
  }

  const ona = OM.onaVoice = {
    NAME, TOTAL, FILES,
    supported: !!(window.isSecureContext && window.caches && window.Worker && window.WebAssembly && window.BigInt64Array),
    installed: false, ready: false, progress: null, error: '',

    /** Els pares l'han triada en aquest dispositiu? */
    chosen() { return !!(OM.store && OM.store.state && OM.store.state.settings.voiceCa === NAME); },
    active() { return this.ready && this.chosen(); },

    /** Mira si ja és baixada i, si està triada, la prepara. Es crida en obrir l'app. */
    async init() {
      if (!this.supported) return;
      try {
        const c = await caches.open(CACHE);
        const hits = await Promise.all(Object.keys(FILES).map((f) => c.match(url(f))));
        this.installed = hits.every(Boolean);
      } catch (e) { this.installed = false; }
      if (this.installed && this.chosen()) this.load().catch(() => {});
    },

    /** Baixa els fitxers que falten (en segon pla). `progress` va de 0 a 1; avisa amb l'esdeveniment «ona». */
    async download() {
      if (this.progress !== null || !this.supported) return false;
      this.progress = 0; this.error = ''; abort = new AbortController();
      const tell = () => OM.bus.emit('ona');
      tell();
      try {
        const c = await caches.open(CACHE);
        let done = 0;
        for (const f of Object.keys(FILES)) {
          if (!(await c.match(url(f)))) {
            const res = await fetch(url(f), { cache: 'no-cache', signal: abort.signal });
            if (!res.ok) throw new Error('el servidor no troba la veu');
            const parts = []; let n = 0, last = 0;
            const rd = res.body.getReader();
            for (let r; !(r = await rd.read()).done;) {
              parts.push(r.value); n += r.value.length;
              this.progress = Math.min(0.99, (done + n) / TOTAL);
              if (Date.now() - last > 200) { last = Date.now(); tell(); }
            }
            if (n !== FILES[f]) throw new Error('la baixada no és sencera');
            await c.put(url(f), new Response(new Blob(parts), { headers: { 'Content-Type': res.headers.get('Content-Type') || 'application/octet-stream' } }));
          }
          done += FILES[f];
          this.progress = Math.min(0.99, done / TOTAL); tell();
        }
        this.installed = true;
        // Que el navegador no l'esborri per fer lloc (si ho permet).
        if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
        return true;
      } catch (e) {
        this.error = e.name === 'AbortError' ? '' : (e.name === 'QuotaExceededError' ? 'no hi ha prou espai en aquest dispositiu' : (navigator.onLine === false ? 'no hi ha connexió' : e.message));
        return false;
      } finally { this.progress = null; abort = null; tell(); }
    },
    cancelDownload() { if (abort) abort.abort(); },

    async remove() {
      this.stop();
      if (worker) worker.terminate();
      waiting.forEach((w) => w.ko(new Error('veu esborrada'))); waiting.clear();
      cache.forEach((p) => p.then((a) => URL.revokeObjectURL(a.url), () => {})); cache.clear();
      worker = null; loading = null; this.ready = false; this.installed = false;
      await caches.delete(CACHE);
      OM.bus.emit('ona');
    },

    /** Engega el motor de veu. */
    load() {
      if (loading) return loading;
      fails = 0;
      loading = new Promise((ok, ko) => {
        const ended = (m) => { this.ready = false; this.error = m; waiting.forEach((w) => w.ko(new Error(m))); waiting.clear(); ko(new Error(m)); OM.bus.emit('ona'); };
        worker = new Worker(url('worker.js'), { type: 'module' });
        worker.onerror = (e) => ended(e.message || 'no s\'ha pogut engegar');
        worker.onmessage = (e) => {
          const d = e.data;
          if (d.ready) { this.ready = true; this.error = ''; ok(true); OM.bus.emit('ona'); return; }
          if (d.failed) return ended(d.failed);
          const w = waiting.get(d.id); waiting.delete(d.id);
          if (!w) return;
          if (d.error) w.ko(new Error(d.error)); else w.ok({ url: URL.createObjectURL(wav(d.pcm, d.rate)), dur: d.pcm.length / d.rate, ph: d.ph });
        };
      });
      loading.catch(() => { if (worker) worker.terminate(); worker = null; loading = null; });
      return loading;
    },
    /** Si està triada i s'està engegant, l'espera una estona (la primera frase, just després d'obrir l'app). */
    async settle() {
      if (this.ready || !loading || !this.chosen()) return;
      await Promise.race([loading.catch(() => {}), OM.util.sleep(3000)]);
    },

    /** Prepara una frase (o la recupera si ja s'ha dit fa poc). */
    prepare(text, rate) {
      const length = Math.round(106 / rate) / 100, key = length + '|' + text;
      let p = cache.get(key);
      if (p) { cache.delete(key); cache.set(key, p); return p; }
      p = new Promise((ok, ko) => { const id = ++seq; waiting.set(id, { ok, ko }); worker.postMessage({ id, text, length }); });
      p.catch(() => cache.delete(key));
      cache.set(key, p);
      if (cache.size > 40) { const [k, old] = cache.entries().next().value; cache.delete(k); old.then((a) => URL.revokeObjectURL(a.url), () => {}); }
      return p;
    },

    /** Diu una frase. Retorna false si no ha pogut (i llavors la diu la veu del sistema). */
    async speak(text, rate, volume, onWord) {
      let stopped = false, finish = null;
      let halt; const halted = new Promise((h) => { halt = h; });
      const mine = stopNow = () => { stopped = true; halt(null); if (audio) audio.pause(); if (finish) finish(true); };
      try {
        const a = await Promise.race([halted, this.prepare(text, rate), OM.util.sleep(8000).then(() => { throw new Error('massa lent'); })]);
        if (stopped || !a || !a.dur) return true;
        if (!audio) audio = new Audio();
        audio.src = a.url; audio.volume = volume;
        // Les paraules es marquen segons la proporció de lletres dites (el model no en dona el moment exacte).
        const words = []; text.replace(/\S+/g, (w, i) => { words.push([i, w.length]); return w; });
        let k = -1;
        const tick = onWord ? setInterval(() => {
          const at = (audio.currentTime / a.dur) * text.length;
          let n = k; while (n + 1 < words.length && words[n + 1][0] <= at) n++;
          if (n !== k) { k = n; onWord(words[k][0], words[k][1]); }
        }, 60) : 0;
        const ok = await new Promise((resolve) => {
          const safety = setTimeout(() => resolve(true), a.dur * 1000 + 2500);
          finish = (v) => { clearTimeout(safety); resolve(v); };
          audio.onended = () => finish(true);
          audio.onerror = () => finish(false);
          audio.play().catch((e) => finish(stopped || e.name === 'AbortError'));
        });
        clearInterval(tick);
        if (ok) fails = 0;
        return ok;
      } catch (e) {
        if (stopped) return true;
        if (++fails >= 2) { this.ready = false; this.error = e.message; OM.bus.emit('ona'); }   // en aquest dispositiu no va prou bé: veu del sistema fins que es torni a obrir l'app
        return false;
      } finally { if (stopNow === mine) stopNow = null; }
    },
    stop() { if (stopNow) stopNow(); },

    /** Els navegadors només deixen sonar un àudio si l'element s'ha fet servir dins d'un gest (iPad i iPhone). */
    unlock() {
      if (unlocked || !this.chosen()) return;
      if (!audio) audio = new Audio();
      if (stopNow) return;   // ja en prepara o en diu una: es tornarà a provar al toc següent
      unlocked = true;
      audio.src = SILENCE;
      audio.play().catch(() => { unlocked = false; });
    },
  };
})();
