/* Esquema de dades versionat, migracions i validació.
 * Regla d'or: mai no s'esborra una dada coneguda en migrar; només s'afegeix o es transforma. */
(function () {
  'use strict';
  const OM = window.OM;
  const U = OM.util;

  const SCHEMA_VERSION = 3;
  const BACKUP_FORMAT = 'el-mon-de-lona-backup';

  function defaultState() {
    const now = Date.now();
    return {
      schemaVersion: SCHEMA_VERSION,
      appVersion: OM.VERSION,
      createdAt: now,
      updatedAt: now,
      profile: { name: 'Ona', gender: 'f', nameSet: false, grade: '', gradeSet: false },  // gender: 'f' nena | 'm' nen · grade: 'i3'..'i5', 'p1'..'p6' (v2.2; '' = encara no triat)
      settings: {
        voiceCa: '',            // nom de la veu catalana triada ('' = automàtica)
        voiceEn: '',            // nom de la veu en-US triada
        volume: 1,
        rateCa: 0.92,
        rateEn: 0.85,
        sfx: true,
        music: false,
        musicVolume: 0.35,
        maxDailyMinutes: 0,     // 0 = sense límit
        pin: '1234',
        pinChanged: false,
        letterCase: 'auto',     // 'auto' | 'upper' | 'lower'
        speechRecognition: false,
        fumetLang: 'ca',        // idioma d'en Marrac a tota l'aplicació: 'ca' | 'en'
        enInstr: 'auto',        // idioma de les instruccions al món de l'anglès: 'auto' | 'ca' | 'en'
        autoInstructions: true,
        confirmTap: true,       // v2.29: a les preguntes, tocar tria i ✔ respon; false = respondre amb un sol toc
        unlockAll: false,
        areaOffset: { en: 0, math: 0, read: 0, logic: 0, feel: 0, sci: 0, soc: 0, robot: 0, art: 0, abac: 0 },  // ajust manual de dificultat (-2..+2)
        disabled: [],           // ids d'unitats desactivades pels pares
        areaGrade: {},          // v2.2: curs diferent per a una àrea ({ math: 'i5' }); buit = el curs general
        showNext: false,        // v2.2: mostrar també les parades del curs següent (reptes per a valents)
        showAbac: false,        // v2.18: mostrar el món de l'àbac també a I3 i I4 (d'I5 a 6è surt sempre)
        abacLook: 'color',      // v2.20: aspecte de l'àbac: 'color' (de colors) o 'wood' (clàssic: marc negre i boles taronja)
        startAt: {},            // v2.22: parada on comença el camí de cada món ({ math: 'm-add20' }), per la prova de nivell o els pares; buit = des del principi
        placeTop: {},           // v2.28: mons on s'ha superat tota la prova de nivell, i de quin curs ({ math: 'p1' }): es proposa als pares el curs següent
        shareProgress: false,   // v2.22: la família deixa que l'administrador que ha creat el compte vegi l'informe per parades (res més)
        albumTheme: 'classic',  // v2.14: tema de l'àlbum: 'classic' (adhesius) | 'heroes' (superherois inventats) | 'football' (cromos inventats)
        team: 'g-green',        // v2.14: equipació dels cromos (id de TEAMS a js/content/album-themes.js)
        teamName: '',           // v2.14: nom de l'equip escrit pels pares (opcional)
        albumLook: { skin: 0, hair: '' },  // v2.14: aspecte de l'infant a la carta especial ('' = segons nena o nen)
      },
      progress: { en: {}, math: {}, read: {}, logic: {}, feel: {}, sci: {}, soc: {}, robot: {}, art: {}, abac: {} },   // v2.0: s'hi afegeix «logic» (fillDefaults ho omple a les dades antigues)   // unitId -> {stars, best, plays, last}
      mastery: {},            // conceptId -> model adaptatiu
      srs: {},                // itemKey -> {box, due, seen, ok}
      wallet: { stars: 0, coins: 0, xp: 0 },
      medals: {},             // medalId -> timestamp
      stickers: {},           // unitId -> timestamp
      album: {},              // v2.12: pàgines de l'àlbum completades (area.curs.n -> timestamp)
      magic: {},              // v2.12: adhesius màgics dels cofres (mgN -> timestamp)
      chest: { n: 0, pending: 0, opened: 0 },   // v2.12: activitats comptades, cofres per obrir i oberts
      sky: {},                // v2.13: constel·lacions enceses (id -> timestamp)
      egg: { cur: '', n: 0, hatched: {} },   // v2.13: criatura de l'ou actual, activitats fetes i criatures nascudes
      dailyLog: {},           // v2.13: dies amb el repte del dia fet ('AAAA-MM-DD' -> timestamp)
      weeks: {},              // v2.13: setmanes premiades pel repte del dia (dilluns -> timestamp)
      goals: [],              // v2.13: premis pactats amb els pares [{id, emoji, text, stars, base, t, reached, given}]
      weekly: {},             // v2.13: reptes de la setmana superats ('dilluns|repte' -> timestamp)
      cards: {},              // v2.13: cartes de curiositats (id -> timestamp)
      inventory: {
        owned: ['color-green', 'wall-sky', 'floor-wood'],
        pet: { name: 'Marrac', gender: 'm', color: 'color-green', hat: '', acc: '', grown: 0 },   // v2.12 grown: etapa de creixement ja celebrada
        house: { wall: 'wall-sky', floor: 'floor-wood', items: [], room: 0, rooms: {} },   // v2.15: room = habitació on s'és; rooms = paret i terra de les altres (items[].r = habitació)
      },
      history: [],            // [{t, area, unit, concept, dur, n, first, hints, errors, stars}]
      stats: { daily: {} },   // 'AAAA-MM-DD' -> {ms:{en,math,read,play}, acts, ex, first, hints, errors}
      daily: { date: '', done: false },
      cloud: { childId: '', parentId: '' },   // vinculació amb un infant del núvol (Supabase)
      // v2.27: `epoch`, últim cop que s'ha restablert, restaurat o importat el progrés (js/core/merge.js). No té valor inicial, i no és dins de `meta`
      // perquè la 2.26 hi deixa sempre el valor local: no agafaria mai el segon i es descartaria el que s'hi jugués.
      meta: { sessions: 0, lastSession: 0, lastExport: 0, lastSnapshot: 0, days: [], recovered: '', okTold: 0 /* v2.29: partides en què s'ha explicat el botó ✔ */,
        up: {} },             // v2.27: última pujada de cada dispositiu que ja és dins d'aquest estat (dispositiu -> saved_at)
    };
  }

  /* Migracions: cada funció rep l'estat a la versió N i el deixa a N+1. */
  const migrations = {
    // v1 (prototip): tenia `level` global i `stars` solts.
    1: (s) => {
      s.wallet = s.wallet || { stars: s.stars || 0, coins: s.coins || 0, xp: 0 };
      delete s.stars; delete s.coins;
      if (typeof s.level === 'number') {
        s.mastery = s.mastery || {};
        s._legacyLevel = s.level;
        delete s.level;
      }
      s.srs = s.srs || {};
      return s;
    },
    // v2: el temps diari era un sol número; ara es desglossa per àrea.
    2: (s) => {
      const daily = (s.stats && s.stats.daily) || {};
      Object.keys(daily).forEach((k) => {
        const d = daily[k];
        if (typeof d.ms === 'number') d.ms = { en: 0, math: 0, read: 0, play: d.ms };
      });
      s.stickers = s.stickers || {};
      return s;
    },
  };

  /** Porta qualsevol estat antic a la versió actual i n'omple els buits. */
  function migrate(state) {
    let s = U.clone(state);
    let v = Number(s.schemaVersion) || 1;
    const applied = [];
    while (v < SCHEMA_VERSION) {
      if (migrations[v]) { s = migrations[v](s) || s; applied.push(v + '→' + (v + 1)); }
      v++;
      s.schemaVersion = v;
    }
    // Instal·lacions anteriors amb progrés: no tornem a demanar el nom.
    if (s.profile && s.profile.nameSet === undefined && (s.history || []).length) s.profile.nameSet = true;
    U.fillDefaults(s, defaultState());
    s.schemaVersion = SCHEMA_VERSION;
    s.appVersion = OM.VERSION;
    return { state: s, applied };
  }

  /** Validació estructural. Retorna llista d'errors (buida = vàlid). */
  function validate(s) {
    const errs = [];
    const isObj = (o) => o && typeof o === 'object' && !Array.isArray(o);
    if (!isObj(s)) return ['L\'estat no és un objecte'];
    if (typeof s.schemaVersion !== 'number' || s.schemaVersion < 1) errs.push('schemaVersion invàlid');
    if (s.schemaVersion > SCHEMA_VERSION) errs.push('La còpia és d\'una versió més nova de l\'aplicació (' + s.schemaVersion + ')');
    if (s.profile && !isObj(s.profile)) errs.push('profile invàlid');
    if (s.profile && s.profile.name != null && typeof s.profile.name !== 'string') errs.push('nom invàlid');
    ['settings', 'mastery', 'srs', 'medals'].forEach((k) => { if (k in s && !isObj(s[k])) errs.push(k + ' ha de ser un objecte'); });
    if ('history' in s && !Array.isArray(s.history)) errs.push('history ha de ser una llista');
    if (s.wallet) {
      ['stars', 'coins', 'xp'].forEach((k) => {
        if (k in s.wallet && (typeof s.wallet[k] !== 'number' || !isFinite(s.wallet[k]) || s.wallet[k] < 0)) errs.push('wallet.' + k + ' invàlid');
      });
    }
    if (s.mastery && isObj(s.mastery)) {
      for (const [k, m] of Object.entries(s.mastery)) {
        if (!isObj(m) || typeof m.p !== 'number' || m.p < 0 || m.p > 1) { errs.push('mastery.' + k + ' invàlid'); break; }
      }
    }
    return errs;
  }

  /** v2.29: fins a la 2.28, en ajuntar dos dispositius es podien perdre de la casa mobles ja pagats (i criatures nascudes). De la casa no se'n
   *  pot treure mai res: el que consta com a comprat o nascut i no hi és, hi torna, a la sala. Lloc fix, perquè dos dispositius el recuperin igual. */
  function recoverHouse(s) {
    const items = s.inventory.house.items = s.inventory.house.items.filter((it) => it && typeof it === 'object');
    const have = new Set(items.map((it) => it.id));
    const furn = s.inventory.owned.filter((id) => /^furn-[ls]?\d+$/.test(id));
    const born = Object.keys(s.egg.hatched).filter((id) => /^cr\d+$/.test(id)).map((id) => 'crea-' + id);
    furn.concat(born).sort().forEach((id) => {
      if (have.has(id)) return;
      const k = have.size;
      have.add(id);
      items.push({ id, x: 6 + (k * 14) % 64, y: 60 + (k % 3) * 9, placed: true, r: 0 });
    });
  }

  /** Neteja valors perillosos o fora de rang en dades importades (defensa en profunditat). */
  function sanitize(s) {
    s.profile.name = String(s.profile.name || 'Ona').replace(/[<>]/g, '').slice(0, 30) || 'Ona';
    if (!['f', 'm'].includes(s.profile.gender)) s.profile.gender = 'f';
    // v2.2: curs de l'infant
    const GR = ['i3', 'i4', 'i5', 'p1', 'p2', 'p3', 'p4', 'p5', 'p6'];
    if (!GR.includes(s.profile.grade)) { s.profile.grade = ''; s.profile.gradeSet = false; }
    if (!s.settings.areaGrade || typeof s.settings.areaGrade !== 'object' || Array.isArray(s.settings.areaGrade)) s.settings.areaGrade = {};
    Object.keys(s.settings.areaGrade).forEach((k) => { if (!GR.includes(s.settings.areaGrade[k])) delete s.settings.areaGrade[k]; });
    ['startAt', 'placeTop'].forEach((k) => { if (!s.settings[k] || typeof s.settings[k] !== 'object' || Array.isArray(s.settings[k])) s.settings[k] = {}; });
    s.profile.nameSet = !!s.profile.nameSet;
    const pet = s.inventory && s.inventory.pet;
    if (pet) {
      pet.name = String(pet.name || '').replace(/[<>]/g, '').trim().slice(0, 20);
      if (!pet.name || pet.name === 'Fumet') pet.name = 'Marrac';   // el drac es diu Marrac (abans Fumet); configurable pels pares
      if (!['f', 'm'].includes(pet.gender)) pet.gender = 'm';
    }
    const st = s.settings;
    st.volume = U.clamp(Number(st.volume) || 0, 0, 1);
    st.rateCa = U.clamp(Number(st.rateCa) || 0.92, 0.5, 1.5);
    st.rateEn = U.clamp(Number(st.rateEn) || 0.85, 0.5, 1.5);
    st.maxDailyMinutes = U.clamp(Number(st.maxDailyMinutes) || 0, 0, 300);
    if (!['auto', 'ca', 'en'].includes(st.enInstr)) st.enInstr = 'auto';
    if (!['ca', 'en'].includes(st.fumetLang)) st.fumetLang = 'ca';
    st.pin = String(st.pin || '1234').replace(/\D/g, '').slice(0, 8) || '1234';
    if (!Array.isArray(st.disabled)) st.disabled = [];
    if (!Array.isArray(s.inventory.owned)) s.inventory.owned = [];
    if (!Array.isArray(s.inventory.house.items)) s.inventory.house.items = [];
    // v2.12: cofres i àlbum
    if (!s.chest || typeof s.chest !== 'object' || Array.isArray(s.chest)) s.chest = {};
    ['n', 'pending', 'opened'].forEach((k) => { s.chest[k] = Math.max(0, Math.floor(Number(s.chest[k]) || 0)); });
    ['album', 'magic'].forEach((k) => { if (!s[k] || typeof s[k] !== 'object' || Array.isArray(s[k])) s[k] = {}; });
    if (pet) pet.grown = U.clamp(Math.floor(Number(pet.grown) || 0), 0, 4);
    // v2.13
    ['sky', 'dailyLog', 'weeks', 'weekly', 'cards'].forEach((k) => { if (!s[k] || typeof s[k] !== 'object' || Array.isArray(s[k])) s[k] = {}; });
    if (!s.egg || typeof s.egg !== 'object' || Array.isArray(s.egg)) s.egg = {};
    s.egg.cur = typeof s.egg.cur === 'string' ? s.egg.cur : '';
    s.egg.n = Math.max(0, Math.floor(Number(s.egg.n) || 0));
    if (!s.egg.hatched || typeof s.egg.hatched !== 'object' || Array.isArray(s.egg.hatched)) s.egg.hatched = {};
    recoverHouse(s);
    if (!Array.isArray(s.goals)) s.goals = [];
    s.goals = s.goals.filter((g) => g && typeof g === 'object' && Number(g.stars) > 0).slice(0, 10)
      .map((g) => Object.assign(g, { text: String(g.text || '').replace(/[<>]/g, '').slice(0, 60), stars: Math.floor(Number(g.stars)), base: Math.floor(Number(g.base) || 0) }));
    // Dies de repte del dia ja fets abans de la 2.13 (a partir de l'historial).
    (s.history || []).forEach((h) => { if (h && h.kind === 'daily' && h.t) { const k = U.dayKey(h.t); if (!s.dailyLog[k]) s.dailyLog[k] = h.t; } });
    if (s.history.length > 4000) s.history = s.history.slice(-4000);
    // v2.0.4: fins a la v2.0.3 els exercicis de classificar desaven al repàs una clau «[object Object]» que no correspon
    // a cap element (no es pot atribuir a cap concepte). S'esborra; la resta del repàs i del progrés no es toca.
    if (s.srs && typeof s.srs === 'object') Object.keys(s.srs).forEach((k) => { if (/^\[object /.test(k)) delete s.srs[k]; });
    return s;
  }

  /** v2.22.1: dades del núvol d'un altre compte (consulta i administració). Qui té un compte pot desar-hi el que sigui,
   *  i qui les mira pot tenir més permisos: es treu de tots els textos i claus qualsevol caràcter que pugui obrir HTML. */
  function foreign(v) {
    if (typeof v === 'string') return v.replace(/[<>"`]/g, '');
    if (Array.isArray(v)) return v.map(foreign);
    if (!v || typeof v !== 'object') return v;
    const out = {};
    Object.keys(v).forEach((k) => { const c = foreign(k); if (c !== '__proto__') out[c] = foreign(v[k]); });
    return out;
  }
  /** Estat d'un altre compte a punt per consultar-lo: `foreign` i, a més, els camps numèrics són números de debò. */
  function foreignState(state) {
    const s = foreign(state), isObj = (o) => !!o && typeof o === 'object' && !Array.isArray(o);
    const nums = (o, keys) => keys.forEach((k) => { if (k in o) { const n = Number(o[k]); o[k] = isFinite(n) && n > 0 ? n : 0; } });
    s.history = (Array.isArray(s.history) ? s.history : []).filter(isObj);
    s.history.forEach((h) => { nums(h, ['t', 'dur', 'n', 'first', 'hints', 'errors', 'stars', 'lv']); h.stars = Math.min(3, Math.floor(h.stars || 0)); });
    Object.values(isObj(s.mastery) ? s.mastery : {}).filter(isObj).forEach((m) => nums(m, ['p', 'level', 'n', 'first', 'hinted', 'fails', 'atLevel', 'peak', 'lastSeen', 'ups', 'downs']));
    Object.values(isObj(s.progress) ? s.progress : {}).filter(isObj).forEach((a) => Object.values(a).filter(isObj).forEach((p) => nums(p, ['stars', 'best', 'plays', 'last'])));
    return s;
  }

  OM.schema = { SCHEMA_VERSION, BACKUP_FORMAT, defaultState, migrate, validate, sanitize, foreign, foreignState, migrations };
})();
