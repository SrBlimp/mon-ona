/* El món de l'Ona — utilitats generals (sense dependències).
 * Tot el codi penja de l'espai de noms global OM per poder funcionar
 * amb <script> clàssics, tant a GitHub Pages com obrint index.html en local. */
(function () {
  'use strict';
  const OM = (window.OM = window.OM || {});

  const util = {
    $(sel, root) { return (root || document).querySelector(sel); },
    $$(sel, root) { return Array.from((root || document).querySelectorAll(sel)); },

    /** Crea un element a partir d'HTML (només per a HTML generat per l'app, mai per dades importades). */
    h(html) {
      const t = document.createElement('template');
      t.innerHTML = html.trim();
      return t.content.firstElementChild;
    },

    esc(s) {
      return String(s == null ? '' : s)
        .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    },

    rand(min, max) { return Math.floor(Math.random() * (max - min + 1)) + min; },
    pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; },
    shuffle(arr) {
      const a = arr.slice();
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
      }
      return a;
    },
    /** n elements diferents de arr (sense repetir), opcionalment excloent-ne alguns. */
    sample(arr, n, exclude) {
      const pool = exclude ? arr.filter((x) => !exclude.includes(x)) : arr.slice();
      return util.shuffle(pool).slice(0, Math.max(0, n));
    },
    /** Opcions numèriques properes a la resposta correcta. */
    numOptions(answer, n, min, max) {
      const set = new Set([answer]);
      let guard = 0;
      const lo = min == null ? 0 : min, hi = max == null ? answer + 10 : max;
      while (set.size < n && guard++ < 200) {
        const spread = Math.max(2, Math.round(Math.abs(answer) * 0.3) + 2);
        const v = answer + util.rand(-spread, spread);
        if (v >= lo && v <= hi) set.add(v);
      }
      for (let v = lo; set.size < n && v <= hi; v++) set.add(v);
      return util.shuffle(Array.from(set));
    },
    cap(s) { s = String(s || ''); return s.charAt(0).toUpperCase() + s.slice(1); },
    clamp(v, a, b) { return Math.max(a, Math.min(b, v)); },
    sleep(ms) { return new Promise((r) => setTimeout(r, ms)); },
    uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); },
    clone(o) { return o == null ? o : JSON.parse(JSON.stringify(o)); },

    /** Fusió profunda: omple a `target` les claus que falten a partir de `defaults`. */
    fillDefaults(target, defaults) {
      if (typeof defaults !== 'object' || defaults === null || Array.isArray(defaults)) return target;
      for (const k of Object.keys(defaults)) {
        const dv = defaults[k];
        if (!(k in target) || target[k] === undefined) target[k] = util.clone(dv);
        else if (dv && typeof dv === 'object' && !Array.isArray(dv) && target[k] && typeof target[k] === 'object' && !Array.isArray(target[k])) {
          util.fillDefaults(target[k], dv);
        }
      }
      return target;
    },

    /** Dia local en format AAAA-MM-DD. */
    dayKey(d) {
      d = d ? new Date(d) : new Date();
      const p = (n) => String(n).padStart(2, '0');
      return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
    },
    /** Nombre de dia (enter) local, útil per a la repetició espaiada. */
    dayNumber(d) {
      d = d ? new Date(d) : new Date();
      return Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 86400000);
    },
    fmtDate(ts) {
      if (!ts) return '—';
      const d = new Date(ts);
      return d.toLocaleDateString('ca-ES', { day: 'numeric', month: 'short', year: 'numeric' }) +
        ' ' + d.toLocaleTimeString('ca-ES', { hour: '2-digit', minute: '2-digit' });
    },
    fmtMin(ms) {
      const m = Math.round((ms || 0) / 60000);
      if (m < 60) return m + ' min';
      return Math.floor(m / 60) + ' h ' + (m % 60) + ' min';
    },

    /** Hash FNV-1a de 32 bits, per detectar dades corruptes (no és criptogràfic). */
    hash(str) {
      let h = 0x811c9dc5;
      for (let i = 0; i < str.length; i++) {
        h ^= str.charCodeAt(i);
        h = Math.imul(h, 0x01000193);
      }
      return ('0000000' + (h >>> 0).toString(16)).slice(-8);
    },

    /** Normalitza text per comparar respostes escrites. strict=false ignora accents i ç. */
    norm(s, strict) {
      s = String(s || '').toLowerCase().trim().replace(/\s+/g, ' ');
      s = s.replace(/l\.l/g, 'l·l').replace(/ŀl/g, 'l·l');
      if (!strict) s = s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/·/g, '');
      return s;
    },

    /** En passar-hi el ratolí per sobre. Amb el dit no es fa res: si no, a l'iPad caldria tocar dos cops el botó. */
    onHover(el, fn) { el.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') fn(); }); },

    /** Text en majúscules → minúscules amb majúscula inicial de frase (per a la veu: algunes veus lletregen les majúscules). */
    speakable(t) {
      t = String(t || '');
      if (t !== t.toLocaleUpperCase('ca') || !/[A-ZÀ-Ý]/.test(t)) return t;
      return t.toLocaleLowerCase('ca').replace(/(^|[.!?]\s+)(\S)/g, (m, a, b) => a + b.toLocaleUpperCase('ca'));
    },

    debounce(fn, ms) {
      let t;
      const d = function () { clearTimeout(t); const a = arguments; t = setTimeout(() => fn.apply(null, a), ms); };
      d.flush = function () { clearTimeout(t); fn(); };
      return d;
    },

    /** Descarrega un fitxer. Retorna false si el navegador (o un iframe aïllat) ho impedeix. */
    download(filename, text, mime) {
      try {
        const blob = new Blob([text], { type: mime || 'application/octet-stream' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url; a.download = filename; a.rel = 'noopener';
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 4000);
        return true;
      } catch (e) { return false; }
    },
  };

  /* Bus d'esdeveniments mínim */
  const listeners = {};
  OM.bus = {
    on(ev, fn) { (listeners[ev] = listeners[ev] || []).push(fn); return () => OM.bus.off(ev, fn); },
    off(ev, fn) { listeners[ev] = (listeners[ev] || []).filter((f) => f !== fn); },
    emit(ev, data) { (listeners[ev] || []).slice().forEach((f) => { try { f(data); } catch (e) { console.error(e); } }); },
  };

  /* Idioma d'en Marrac (opció dels pares): 'ca' (per defecte) o 'en'.
   * OM.L(textCatala, textAngles) retorna l'element de veu {text, lang} en l'idioma triat.
   * Si no hi ha versió anglesa, es fa servir el català. */
  OM.isEn = () => !!(OM.store && OM.store.state && OM.store.state.settings.fumetLang === 'en');
  OM.L = (caText, enText, extra) => {
    const useEn = OM.isEn() && enText != null;
    return Object.assign({ text: useEn ? OM.tapText(enText) : caText, lang: useEn ? 'en' : 'ca' }, extra || {});
  };
  /** Només el text (per a etiquetes visibles), en l'idioma d'en Marrac. */
  OM.Lt = (caText, enText) => (OM.isEn() && enText != null ? OM.tapText(enText) : caText);

  /* v2.25: dispositiu. A la tauleta i al mòbil el punter principal és el dit (`coarse`), encara que hi hagi un teclat connectat. */
  OM.touch = () => !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
  /** 'ios' | 'android' | 'mac' | 'windows' | 'other'. L'iPad es presenta com un Mac: es distingeix perquè té pantalla tàctil. */
  OM.platform = () => {
    const ua = navigator.userAgent || '';
    if (/iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return 'ios';
    if (/Android/.test(ua)) return 'android';
    if (/Macintosh/.test(ua)) return 'mac';
    return /Windows/.test(ua) ? 'windows' : 'other';
  };
  /* v2.26: instal·lar l'app. Chrome (Android, ordinador) dona un avís que permet oferir un botó; a l'iPad i l'iPhone s'ha de fer a mà. */
  OM.installed = () => navigator.standalone === true ||
    (!document.fullscreenElement && ['standalone', 'fullscreen'].some((m) => window.matchMedia('(display-mode: ' + m + ')').matches));
  OM.installPrompt = null;
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); OM.installPrompt = e; OM.bus.emit('install'); });
  window.addEventListener('appinstalled', () => { OM.installPrompt = null; OM.bus.emit('install'); });
  /** Instruccions en anglès: amb el dit es diu «tap», no «click» (en català ja es diu «toca»). */
  OM.tapText = (t) => (OM.touch() ? String(t).replace(/\bClick/g, 'Tap').replace(/\bclick\b/g, 'tap') : t);

  /* Nen o nena: OM.G('exploradora', 'explorador') tria la forma segons el perfil. */
  OM.isBoy = () => !!(OM.store && OM.store.state && OM.store.state.profile.gender === 'm');
  OM.G = (fem, masc) => (OM.isBoy() ? masc : fem);
  /** Nom amb l'article personal català: l'Ona, la Martina, en Pol, l'Oriol.
   *  `boy` (opcional) força el gènere (p. ex. a la pantalla inicial, abans de desar el perfil). */
  OM.artName = (name, boy) => {
    name = name || (OM.store && OM.store.name) || 'Ona';
    if (/^[aeiouàèéíòóúh]/i.test(name)) return 'l\'' + name;
    return ((boy == null ? OM.isBoy() : boy) ? 'en ' : 'la ') + name;
  };
  /** «de l'Ona», «de la Martina», «d'en Pol». */
  OM.deName = (name, boy) => { const a = OM.artName(name, boy); return /^en /.test(a) ? 'd\'' + a : 'de ' + a; };
  /* Nom del drac (configurable a Pares → Configuració). */
  OM.pet = () => { const p = (OM.store && OM.store.state && OM.store.state.inventory && OM.store.state.inventory.pet) || {}; return { name: p.name || 'Marrac', fem: p.gender === 'f' }; };
  OM.petName = () => OM.pet().name;
  /** «en Marrac», «la Flama», «l'Ària». */
  OM.petArt = () => { const p = OM.pet(); return /^[aeiouàèéíòóúh]/i.test(p.name) ? 'l\'' + p.name : (p.fem ? 'la ' : 'en ') + p.name; };
  /** «En Marrac», «La Flama», «L'Ària» (a l'inici de frase). */
  OM.PetArt = () => { const a = OM.petArt(); return a.charAt(0).toUpperCase() + a.slice(1); };
  /** «d'en Marrac», «de la Flama», «de l'Ària». */
  OM.dePet = () => { const a = OM.petArt(); return /^en /.test(a) ? 'd\'' + a : 'de ' + a; };
  /** «per a en Marrac», «per a la Flama». */
  OM.perPet = () => 'per a ' + OM.petArt();
  /** Concordança amb el gènere del drac. */
  OM.PG = (fem, masc) => (OM.pet().fem ? fem : masc);
  OM.setDocTitle = () => { try { document.title = 'El món ' + OM.deName(); } catch (e) { /* res */ } };

  OM.util = util;
  OM.VERSION = '2.26.0';
})();
