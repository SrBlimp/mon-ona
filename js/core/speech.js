/* Servei de veu bilingüe (Web Speech API).
 * - Català (ca-ES) per a instruccions, matemàtiques i lectura.
 * - Anglès americà (en-US) per a l'anglès. Mai en-GB.
 * - Si falta una veu NO se substitueix per una altra llengua (p. ex. castellà):
 *   es mostra el text en pantalla i s'avisa els pares. */
(function () {
  'use strict';
  const OM = window.OM;

  const synth = window.speechSynthesis || null;
  // Veus "de joguina" de macOS que no convé fer servir per ensenyar pronunciació.
  const NOVELTY = /albert|bad news|bahh|bells|boing|bubbles|cellos|good news|jester|organ|superstar|trinoids|whisper|wobble|zarvox|deranged|hysterical|pipe organ|fred|junior|ralph|grandma|grandpa|eddy|flo|reed|rocko|sandy|shelley/i;
  const EN_PREF = ['samantha', 'ava', 'allison', 'susan', 'zoe', 'nicky', 'evan', 'nathan', 'joelle', 'tom', 'google us english', 'aaron'];

  // Android fa servir «ca_ES» i alguns navegadors els codis de tres lletres («cat-ESP», «eng-USA»).
  const norm = (l) => String(l || '').replace(/_/g, '-').toLowerCase().replace(/^cat(?=-|$)/, 'ca').replace(/^eng(?=-|$)/, 'en').replace(/^en-usa/, 'en-us');
  // Errors que volen dir que la veu surt a la llista però el dispositiu no la pot fer servir (p. ex. a Android, si no s'ha baixat).
  const VOICE_ERRORS = ['language-unavailable', 'voice-unavailable', 'synthesis-unavailable', 'synthesis-failed', 'network'];

  const speech = {
    supported: !!synth && typeof window.SpeechSynthesisUtterance === 'function',
    voices: { ca: [], en: [] },
    failed: { ca: false, en: false },   // v2.25: l'última locució en aquesta llengua ha fallat
    ready: false,
    unlocked: false,
    speaking: false,
    _queueToken: 0,

    init() {
      OM.bus.on('ona', () => OM.bus.emit('voices', this.status()));   // la veu pròpia ja és a punt, falla o s'ha esborrat
      if (!this.supported) { this.ready = true; return Promise.resolve(); }
      return new Promise((resolve) => {
        let tries = 0;
        const load = () => {
          if (this._read() || tries > 30) {
            this.ready = true;
            OM.bus.emit('voices', this.status());
            resolve();
            return true;
          }
          return false;
        };
        // Les veus poden arribar tard (Android) o canviar mentre els pares en baixen una a la configuració del dispositiu.
        if ('onvoiceschanged' in synth) synth.onvoiceschanged = () => { load(); };
        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState === 'visible') this.refresh();
          else if (OM.touch()) this.cancel();   // tauleta: en sortir de l'app, en Marrac calla
        });
        if (load()) return;
        const poll = setInterval(() => { tries++; if (load()) clearInterval(poll); }, 150);
      });
    },

    /** Llegeix les veus del dispositiu i retorna quantes n'hi ha en total. */
    _read() {
      const all = synth.getVoices() || [];
      this.voices.ca = all.filter((v) => /^ca(-|$)/.test(norm(v.lang)));
      this.voices.en = all.filter((v) => norm(v.lang) === 'en-us');
      return all.length;
    },

    /** Torna a llegir la llista de veus (p. ex. després que els pares n'instal·lin una). */
    refresh() {
      if (!this.supported) return this.status();
      this._read();
      OM.bus.emit('voices', this.status());
      return this.status();
    },

    scoreEn(v) {
      const n = v.name.toLowerCase();
      if (NOVELTY.test(n)) return -100;
      let s = 0;
      const i = EN_PREF.findIndex((p) => n.includes(p));
      if (i >= 0) s += 50 - i * 2;
      if (/premium|enhanced|natural|neural/.test(n)) s += 30;
      if (v.localService) s += 5;
      return s;
    },
    scoreCa(v) {
      const n = v.name.toLowerCase();
      let s = 0;
      if (/montse|jordi|arnau|joana/.test(n)) s += 20;
      if (/premium|enhanced|millorada|natural/.test(n)) s += 30;
      if (v.localService) s += 5;
      return s;
    },

    /** Veu que s'utilitzarà per a una llengua ('ca' | 'en'), o null si no n'hi ha.
     *  En català pot ser la veu pròpia de l'app (`app: true`, vegeu ona-voice.js); `system` la deixa de banda. */
    voiceFor(lang, system) {
      if (lang === 'ca' && !system && OM.onaVoice.active()) return { name: OM.onaVoice.NAME, lang: 'ca-ES', app: true };
      const list = this.voices[lang] || [];
      if (!list.length) return null;
      const st = OM.store && OM.store.state ? OM.store.state.settings : {};
      const wanted = lang === 'ca' ? st.voiceCa : st.voiceEn;
      if (wanted) { const w = list.find((v) => v.name === wanted); if (w) return w; }
      const scorer = lang === 'ca' ? this.scoreCa.bind(this) : this.scoreEn.bind(this);
      return list.slice().sort((a, b) => scorer(b) - scorer(a))[0];
    },

    status() {
      const ca = this.voiceFor('ca'), en = this.voiceFor('en');
      const own = OM.onaVoice.installed && OM.onaVoice.chosen() && !OM.onaVoice.error;   // la veu pròpia, encara que s'estigui engegant
      return { supported: this.supported, ca: own || (!!ca && (ca.app || !this.failed.ca)), en: !!en && !this.failed.en, caName: ca ? ca.name : own ? OM.onaVoice.NAME : '', enName: en ? en.name : '', caList: this.voices.ca.map((v) => v.name), enList: this.voices.en.filter((v) => !NOVELTY.test(v.name)).map((v) => v.name) };
    },

    /** Cal cridar-ho dins d'un gest de l'usuari (clic/tecla) per complir les restriccions d'autoplay. */
    unlock() {
      OM.onaVoice.unlock();
      if (this.unlocked || !this.supported) return;
      try {
        const u = new SpeechSynthesisUtterance(' ');
        u.volume = 0;
        synth.speak(u);
        this.unlocked = true;
      } catch (e) { /* res */ }
    },

    cancel() {
      this._queueToken++;
      this.speaking = false;
      if (this.supported) { try { synth.cancel(); } catch (e) { /* res */ } }
      OM.onaVoice.stop();
      OM.bus.emit('speech:end');
    },

    /** Divideix textos llargs en frases (Chrome talla les locucions de més de ~15 s). */
    chunks(text) {
      const parts = String(text).match(/[^.!?;:]+[.!?;:]*\s*/g) || [String(text)];
      const out = [];
      parts.forEach((p) => {
        p = p.trim();
        if (!p) return;
        while (p.length > 180) { const cut = p.lastIndexOf(',', 180) > 40 ? p.lastIndexOf(',', 180) + 1 : 180; out.push(p.slice(0, cut)); p = p.slice(cut).trim(); }
        out.push(p);
      });
      return out;
    },

    _setFailed(lang, on) {
      if (this.failed[lang] === on) return;
      this.failed[lang] = on;
      OM.bus.emit('voices', this.status());
    },

    /** Text tal com s'envia a la veu catalana: la «l·l» es diu com una «l» (moltes veus s'hi entrebanquen: v2.23.1).
     *  A la pantalla no canvia res. `at(i)` tradueix una posició del text dit a la del text original. */
    spokenCa(text) {
      const cuts = [];   // posicions (al text dit) on s'han tret dos caràcters
      let out = '', last = 0;
      const re = /l·l|ŀl/gi;
      for (let m; (m = re.exec(text));) {
        const inWord = /[a-zà-ÿ]/i.test(text.charAt(m.index - 1)) || /[a-zà-ÿ]/i.test(text.charAt(re.lastIndex));
        out += text.slice(last, m.index) + (inWord ? m[0].charAt(0) : 'ela geminada'); last = re.lastIndex;
        cuts.push([out.length, last]);
      }
      out += text.slice(last);
      return { text: out, at(i) { let d = 0; cuts.forEach((c) => { if (i >= c[0]) d = c[1] - c[0]; }); return i + d; } };
    },

    /** Velocitat d'una frase: la configurada, més lenta amb la tortuga o amb el ritme propi del text (històries del cel). */
    _rate(lang, opts) {
      const st = OM.store.state.settings;
      return Math.max(0.4, Math.min(1.6, (lang === 'ca' ? st.rateCa : st.rateEn) * (opts.slow ? 0.62 : 1) * (opts.pace || 1)));
    },

    /** Pronuncia una sola frase. Resol quan acaba (o en cas d'error / sense veu). */
    async _utter(text, lang, opts) {
      if (lang === 'ca' && text && OM.onaVoice.chosen()) {
        const token = this._queueToken;
        await OM.onaVoice.settle();
        if (token !== this._queueToken) return;
        if (OM.onaVoice.active()) {
          const spoken = this.spokenCa(text);
          OM.bus.emit('speech:start', { text, lang, missing: false });
          if (await OM.onaVoice.speak(spoken.text, this._rate(lang, opts), OM.store.state.settings.volume, opts.onBoundary && ((i, n) => opts.onBoundary(spoken.at(i), n)))) return;
          if (token !== this._queueToken) return;
        }
      }
      return this._utterSystem(text, lang, opts);
    },
    _utterSystem(text, lang, opts) {
      return new Promise((resolve) => {
        const voice = this.voiceFor(lang, true);
        const readTime = Math.min(2500, 400 + text.length * 40);   // sense veu: temps per llegir el subtítol
        OM.bus.emit('speech:start', { text, lang, missing: !voice });
        if (!this.supported || !voice || !text) {
          if (!voice && this.supported) OM.bus.emit('speech:missing', lang);
          return setTimeout(resolve, readTime);
        }
        const st = OM.store.state.settings;
        const spoken = lang === 'ca' ? this.spokenCa(text) : { text, at: (i) => i };
        const u = new SpeechSynthesisUtterance(spoken.text);
        u.voice = voice;
        u.lang = voice.lang;
        u.rate = this._rate(lang, opts);
        u.pitch = opts.pitch || 1.05;
        u.volume = st.volume;
        let done = false;
        const finish = () => { if (done) return; done = true; clearTimeout(safety); resolve(); };
        // Xarxa de seguretat: alguns navegadors no disparen onend.
        const safety = setTimeout(finish, 2500 + (text.length * 95) / u.rate);
        u.onend = () => { this._setFailed(lang, false); finish(); };
        u.onerror = (e) => {
          if (!VOICE_ERRORS.includes(e && e.error)) return finish();
          this._setFailed(lang, true);
          OM.bus.emit('speech:start', { text, lang, missing: true });
          setTimeout(finish, readTime);
        };
        if (opts.onBoundary) u.onboundary = (e) => { if (e.name === 'word' || e.name === undefined) opts.onBoundary(spoken.at(e.charIndex), e.charLength); };
        try { synth.speak(u); } catch (e) { finish(); }
      });
    },

    /** Diu una llista d'elements [{text, lang, slow, pace, pause}] en ordre. Cancel·la el que s'estigui dient. */
    async say(items, opts) {
      opts = opts || {};
      if (!Array.isArray(items)) items = [items];
      items = items.filter(Boolean).map((it) => (typeof it === 'string' ? { text: it, lang: 'ca' } : it))
        .map((it) => (it.lang === 'en' ? Object.assign({}, it, { text: OM.tapText(it.text) }) : it));
      const wasBusy = this.supported && (synth.speaking || synth.pending);
      if (!opts.queue) this.cancel();
      const token = ++this._queueToken;
      // Chrome a vegades descarta una locució que arriba just després de cancel(): esperem un moment.
      if (wasBusy && !opts.queue) await OM.util.sleep(80);
      // Tauleta amb l'app amagada: els contes, cançons i converses esperen que l'infant hi torni.
      if (OM.touch() && document.hidden) await new Promise((r) => document.addEventListener('visibilitychange', r, { once: true }));
      if (token !== this._queueToken) return false;
      if (this.supported) { try { synth.resume(); } catch (e) { /* res */ } }
      this.speaking = true;
      const list = [];
      items.forEach((it) => this.chunks(it.text).forEach((ch) => list.push({ ch, it, lang: it.lang || 'ca', o: Object.assign({}, opts, it) })));
      for (let i = 0; i < list.length; i++) {
        const { ch, it, lang, o } = list[i], next = list[i + 1];
        if (token !== this._queueToken) return false;
        const said = this._utter(ch, lang, o);
        // La veu pròpia prepara la frase següent mentre diu aquesta: així no hi ha silencis.
        if (next && next.lang === 'ca' && OM.onaVoice.active()) OM.onaVoice.prepare(this.spokenCa(next.ch).text, this._rate('ca', next.o)).catch(() => {});
        await said;
        if (it.pause) await OM.util.sleep(it.pause);
      }
      if (token === this._queueToken) { this.speaking = false; OM.bus.emit('speech:end'); }
      return true;
    },

    ca(text, opts) { return this.say([{ text, lang: 'ca' }], opts); },
    en(text, opts) { return this.say([{ text, lang: 'en' }], opts); },
  };

  /* Reconeixement de veu opcional (desactivat per defecte).
   * Atenció: a Chrome l'àudio s'envia als servidors de Google per transcriure'l;
   * a Safari, als d'Apple. No es grava ni es desa res a l'aplicació. */
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  OM.listen = {
    supported: !!SR,
    /** Escolta una vegada i retorna les transcripcions candidates (minúscules). */
    once(lang, timeoutMs) {
      return new Promise((resolve) => {
        if (!SR) return resolve({ ok: false, reason: 'unsupported', alts: [] });
        let rec;
        try { rec = new SR(); } catch (e) { return resolve({ ok: false, reason: 'error', alts: [] }); }
        rec.lang = lang === 'en' ? 'en-US' : 'ca-ES';
        rec.interimResults = false;
        rec.maxAlternatives = 5;
        rec.continuous = false;
        let finished = false;
        const end = (r) => { if (finished) return; finished = true; clearTimeout(t); try { rec.abort(); } catch (e) { /* res */ } resolve(r); };
        const t = setTimeout(() => end({ ok: false, reason: 'timeout', alts: [] }), timeoutMs || 6000);
        rec.onresult = (e) => {
          const alts = [];
          const res = e.results[0];
          for (let i = 0; i < res.length; i++) alts.push(String(res[i].transcript || '').toLowerCase().trim());
          end({ ok: true, alts });
        };
        rec.onerror = (e) => end({ ok: false, reason: e.error || 'error', alts: [] });
        rec.onend = () => end({ ok: false, reason: 'nomatch', alts: [] });
        try { rec.start(); } catch (e) { end({ ok: false, reason: 'error', alts: [] }); }
      });
    },
  };

  OM.speech = speech;
})();
