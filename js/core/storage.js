/* Capa de persistència (StorageManager).
 *
 * - Magatzem principal: IndexedDB (asíncron, gran capacitat, guarda també les instantànies).
 * - Mirall: localStorage (síncron; permet desar en tancar la pestanya i recuperar si IndexedDB falla).
 * - Últim recurs: memòria (si el navegador bloqueja tot l'emmagatzematge, p. ex. navegació privada estricta).
 *
 * Cada desament es guarda dins d'un "sobre" amb suma de verificació per detectar dades corruptes.
 * La interfície pública no depèn del magatzem concret: per afegir el núvol n'hi ha prou
 * d'implementar un adaptador remot (vegeu docs/NUVOL.md) i passar-lo a `setRemote()`. */
(function () {
  'use strict';
  const OM = window.OM;
  const U = OM.util;
  const S = OM.schema;

  const DB_NAME = 'el-mon-de-lona';
  const DB_VERSION = 1;
  const LS_KEY = 'om:state';
  const LS_PREV = 'om:state:prev';
  const MAX_SNAPSHOTS = 15;

  function envelope(state, reason) {
    const json = JSON.stringify(state);
    return { key: 'state', savedAt: Date.now(), schemaVersion: state.schemaVersion, checksum: U.hash(json), reason: reason || '', json };
  }
  function openEnvelope(env) {
    if (!env || typeof env.json !== 'string') throw new Error('sobre buit');
    if (U.hash(env.json) !== env.checksum) throw new Error('suma de verificació incorrecta');
    return JSON.parse(env.json);
  }

  /** v2.27: de quin infant és una instantània. */
  function whoIs(env) {
    try { const st = JSON.parse(env.json); return { name: (st.profile && st.profile.name) || '', childId: (st.cloud && st.cloud.childId) || '' }; } catch (e) { return { name: '', childId: '' }; }
  }

  /* ---------- Adaptador IndexedDB ---------- */
  class IndexedDBAdapter {
    constructor() { this.name = 'IndexedDB'; this.db = null; }
    open() {
      return new Promise((resolve, reject) => {
        if (!('indexedDB' in window)) return reject(new Error('IndexedDB no disponible'));
        let req;
        try { req = indexedDB.open(DB_NAME, DB_VERSION); } catch (e) { return reject(e); }
        const timer = setTimeout(() => reject(new Error('IndexedDB no respon')), 4000);
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains('kv')) db.createObjectStore('kv', { keyPath: 'key' });
          if (!db.objectStoreNames.contains('snapshots')) db.createObjectStore('snapshots', { keyPath: 'id', autoIncrement: true });
        };
        req.onsuccess = () => { clearTimeout(timer); this.db = req.result; resolve(this); };
        req.onerror = () => { clearTimeout(timer); reject(req.error || new Error('error IndexedDB')); };
        req.onblocked = () => { /* una altra pestanya té una versió antiga oberta; esperem */ };
      });
    }
    _tx(store, mode, fn) {
      return new Promise((resolve, reject) => {
        const tx = this.db.transaction(store, mode);
        const st = tx.objectStore(store);
        let result;
        Promise.resolve(fn(st)).then((r) => { result = r; });
        tx.oncomplete = () => resolve(result);
        tx.onerror = () => reject(tx.error);
        tx.onabort = () => reject(tx.error || new Error('transacció avortada'));
      });
    }
    _req(r) { return new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); }
    async get(key) { let out; await this._tx('kv', 'readonly', (st) => this._req(st.get(key)).then((v) => { out = v; })); return out; }
    put(env) { return this._tx('kv', 'readwrite', (st) => { st.put(env); }); }
    del(key) { return this._tx('kv', 'readwrite', (st) => { st.delete(key); }); }
    addSnapshot(snap) { return this._tx('snapshots', 'readwrite', (st) => { st.add(snap); }); }
    async listSnapshots() {
      let out = [];
      await this._tx('snapshots', 'readonly', (st) => this._req(st.getAll()).then((v) => { out = v || []; }));
      return out;
    }
    delSnapshot(id) { return this._tx('snapshots', 'readwrite', (st) => { st.delete(id); }); }
    clearAll() { return Promise.all([this._tx('kv', 'readwrite', (st) => { st.clear(); }), this._tx('snapshots', 'readwrite', (st) => { st.clear(); })]); }
  }

  /* ---------- Adaptador localStorage (també fa de mirall) ---------- */
  class LocalStorageAdapter {
    constructor() { this.name = 'localStorage'; this.ok = false; }
    test() {
      try { localStorage.setItem('om:test', '1'); localStorage.removeItem('om:test'); this.ok = true; } catch (e) { this.ok = false; }
      return this.ok;
    }
    get(key) { try { const t = localStorage.getItem(key); return t ? JSON.parse(t) : null; } catch (e) { return null; } }
    set(key, val) { try { localStorage.setItem(key, JSON.stringify(val)); return true; } catch (e) { return false; } }
    del(key) { try { localStorage.removeItem(key); } catch (e) { /* res */ } }
  }

  class StorageManager {
    constructor() {
      this.idb = new IndexedDBAdapter();
      this.ls = new LocalStorageAdapter();
      this.primary = 'memòria';
      this.memSnapshots = [];
      this.remote = null;           // adaptador de núvol opcional (vegeu docs/NUVOL.md)
      this.persisted = false;
      this.lastSaved = 0;
      this._pending = null;
      this._saveDebounced = U.debounce(() => { if (this._pending) this.saveNow(this._pending, 'auto'); }, 500);
    }

    async init() {
      this.ls.test();
      try { await this.idb.open(); this.primary = 'IndexedDB'; }
      catch (e) { this.idb = null; this.primary = this.ls.ok ? 'localStorage' : 'memòria'; console.warn('IndexedDB:', e.message); }
      try {
        if (navigator.storage && navigator.storage.persist) {
          this.persisted = await navigator.storage.persisted();
          if (!this.persisted) this.persisted = await navigator.storage.persist();
        }
      } catch (e) { /* opcional */ }
      return this;
    }

    /** Carrega l'estat provant fonts en ordre i recuperant-se de dades corruptes. */
    async load() {
      const warnings = [];
      const candidates = [];
      if (this.idb) {
        try { const env = await this.idb.get('state'); if (env) candidates.push({ src: 'IndexedDB', env }); }
        catch (e) { warnings.push('No s\'ha pogut llegir IndexedDB: ' + e.message); }
      }
      if (this.ls.ok) {
        const a = this.ls.get(LS_KEY); if (a) candidates.push({ src: 'localStorage', env: a });
        const b = this.ls.get(LS_PREV); if (b) candidates.push({ src: 'localStorage (anterior)', env: b });
      }
      // Ens quedem amb el sobre vàlid més recent.
      const valid = [];
      for (const c of candidates) {
        try {
          const st = openEnvelope(c.env);
          const errs = S.validate(st);
          if (errs.length) throw new Error(errs.join('; '));
          valid.push({ src: c.src, savedAt: c.env.savedAt || 0, state: st });
        } catch (e) { warnings.push('Dades descartades (' + c.src + '): ' + e.message); }
      }
      valid.sort((a, b) => b.savedAt - a.savedAt);
      let chosen = valid[0];
      if (!chosen && candidates.length) {
        // Tot corrupte: provem les instantànies.
        const snaps = await this.listSnapshots();
        for (const sn of snaps) {
          try { const st = await this.restoreSnapshot(sn.id); chosen = { src: 'instantània del ' + U.fmtDate(sn.t), state: st }; break; }
          catch (e) { /* següent */ }
        }
        if (chosen) warnings.push('S\'ha recuperat el progrés des d\'una ' + chosen.src + '.');
        else warnings.push('No s\'ha pogut recuperar cap còpia vàlida; es comença de nou.');
      }
      if (!chosen) return { state: S.defaultState(), source: 'nou', warnings, fresh: true, migrated: [] };
      const fromVersion = chosen.state.schemaVersion;
      if (fromVersion < S.SCHEMA_VERSION) await this.snapshot(chosen.state, 'abans de migrar v' + fromVersion);
      const { state, applied } = S.migrate(chosen.state);
      S.sanitize(state);
      if (warnings.length && candidates.length) state.meta.recovered = warnings.join(' ');
      return { state, source: chosen.src, warnings, fresh: false, migrated: applied };
    }

    /** En mode consulta (veure el progrés d'un altre infant) no es desa res. */
    _blocked(state) { return !!(OM.store && OM.store.readOnly && state !== OM.store._real); }

    /** Sobre amb suma de verificació (també el fa servir la sincronització al núvol). */
    envelopeOf(state, reason) { return envelope(state, reason); }

    /* Còpia local de cada infant del compte (per canviar d'infant sense connexió). */
    async putChildCache(id, state) {
      const env = Object.assign(envelope(state, 'infant'), { key: 'child:' + id });
      if (this.idb) { try { await this.idb.put(env); return true; } catch (e) { /* res */ } }
      return this.ls.ok ? this.ls.set('om:child:' + id, env) : false;
    }
    async getChildCache(id) {
      let env = null;
      if (this.idb) { try { env = await this.idb.get('child:' + id); } catch (e) { /* res */ } }
      if (!env && this.ls.ok) env = this.ls.get('om:child:' + id);
      if (!env) return null;
      try { const st = openEnvelope(env); return S.validate(st).length ? null : st; } catch (e) { return null; }
    }
    async delChildCache(id) {
      if (this.idb) { try { await this.idb.del('child:' + id); } catch (e) { /* res */ } }
      this.ls.del('om:child:' + id);
      if (this.idb) { try { await this.idb.del('base:' + id); } catch (e) { /* res */ } }
      this.ls.del('om:base:' + id);
      if (!/^sent~/.test(id)) await this.delChildCache('sent~' + id);   // v2.27: l'última pujada (js/core/cloud.js)
    }

    /* v2.10.1: base de la sincronització = l'estat del núvol tal com era l'última vegada que aquest dispositiu
     * hi va pujar o en va baixar (`at` = saved_at del núvol, en ms). Serveix per saber si un altre dispositiu
     * ha desat després i per fusionar les dues còpies a tres bandes (js/core/merge.js). */
    async putBase(id, state, at) {
      const env = Object.assign(envelope(state, 'base'), { key: 'base:' + id, baseAt: at });
      if (this.idb) { try { await this.idb.put(env); return true; } catch (e) { /* res */ } }
      return this.ls.ok ? this.ls.set('om:base:' + id, env) : false;
    }
    async getBase(id) {
      let env = null;
      if (this.idb) { try { env = await this.idb.get('base:' + id); } catch (e) { /* res */ } }
      if (!env && this.ls.ok) env = this.ls.get('om:base:' + id);
      if (!env) return null;
      try { return { at: env.baseAt, state: openEnvelope(env) }; } catch (e) { return null; }
    }

    /** Desament diferit (agrupa canvis seguits). */
    save(state) { if (this._blocked(state)) return; this._pending = state; this._saveDebounced(); }

    /** Desa immediatament a IndexedDB i al mirall de localStorage. */
    async saveNow(state, reason) {
      if (this._blocked(state)) return false;
      this._pending = null;
      state.updatedAt = Date.now();
      const env = envelope(state, reason);
      let ok = false;
      if (this.ls.ok) {
        const prev = this.ls.get(LS_KEY);
        if (prev) this.ls.set(LS_PREV, prev);
        ok = this.ls.set(LS_KEY, env) || ok;
      }
      if (this.idb) {
        try { await this.idb.put(env); ok = true; } catch (e) { console.warn('IndexedDB put', e); }
      }
      if (ok) { this.lastSaved = env.savedAt; OM.bus.emit('saved', env.savedAt); }
      if (this.remote && this.remote.enabled) { try { this.remote.push(env); } catch (e) { /* el núvol mai no bloqueja */ } }
      return ok;
    }

    /** Desament síncron per a pagehide/visibilitychange (IndexedDB podria no acabar). */
    saveSync(state) {
      if (!this.ls.ok || this._blocked(state)) return false;
      state.updatedAt = Date.now();
      return this.ls.set(LS_KEY, envelope(state, 'sortida'));
    }
    flush() { if (this._pending) this._saveDebounced.flush(); }

    /** Retorna false si només ha quedat a la memòria (es perd en tancar l'app). */
    async snapshot(state, reason) {
      const snap = { t: Date.now(), reason: reason || 'automàtica', schemaVersion: state.schemaVersion, env: envelope(state, reason) };
      if (this.idb) {
        try {
          await this.idb.addSnapshot(snap);
          const all = (await this.idb.listSnapshots()).sort((a, b) => b.t - a.t);
          for (const old of all.slice(MAX_SNAPSHOTS)) await this.idb.delSnapshot(old.id);
          return true;
        } catch (e) { console.warn('snapshot', e); }
      }
      snap.id = Date.now();
      this.memSnapshots.unshift(snap);
      this.memSnapshots = this.memSnapshots.slice(0, MAX_SNAPSHOTS);
      return false;
    }
    async listSnapshots() {
      let list = this.memSnapshots.slice();
      if (this.idb) { try { list = list.concat(await this.idb.listSnapshots()); } catch (e) { /* res */ } }
      return list.sort((a, b) => b.t - a.t).map((s) => Object.assign({ id: s.id, t: s.t, reason: s.reason, schemaVersion: s.schemaVersion, size: s.env && s.env.json ? s.env.json.length : 0 }, whoIs(s.env)));
    }
    async restoreSnapshot(id) {
      let snap = this.memSnapshots.find((s) => s.id === id);
      if (!snap && this.idb) snap = (await this.idb.listSnapshots()).find((s) => s.id === id);
      if (!snap) throw new Error('No s\'ha trobat la instantània');
      const st = openEnvelope(snap.env);
      const errs = S.validate(st);
      if (errs.length) throw new Error(errs.join('; '));
      const { state } = S.migrate(st);
      return S.sanitize(state);
    }

    /** Text JSON complet de la còpia de seguretat. */
    exportBackup(state) {
      const json = JSON.stringify(state);
      return JSON.stringify({
        format: S.BACKUP_FORMAT, schemaVersion: state.schemaVersion, appVersion: OM.VERSION,
        exportedAt: new Date().toISOString(), checksum: U.hash(json), state,
      }, null, 2);
    }

    /** Valida i migra una còpia importada. Llença un Error amb un missatge clar si no és vàlida. */
    parseBackup(text) {
      let obj;
      try { obj = JSON.parse(text); } catch (e) { throw new Error('El fitxer no és un JSON vàlid.'); }
      if (!obj || typeof obj !== 'object') throw new Error('Contingut buit.');
      let st = obj.state;
      const warnings = [];
      if (obj.format !== S.BACKUP_FORMAT) {
        if (obj.schemaVersion && obj.profile) { st = obj; warnings.push('Format antic sense capçalera; s\'ha intentat igualment.'); }
        else throw new Error('Aquest fitxer no és una còpia de seguretat d\'El món de l\'Ona.');
      } else if (obj.checksum && U.hash(JSON.stringify(st)) !== obj.checksum) {
        warnings.push('La suma de verificació no coincideix: el fitxer s\'ha modificat. S\'ha validat igualment.');
      }
      const errs = S.validate(st);
      if (errs.length) throw new Error('Còpia no vàlida: ' + errs.join('; '));
      const { state, applied } = S.migrate(st);
      S.sanitize(state);
      if (applied.length) warnings.push('S\'ha actualitzat l\'estructura de dades (' + applied.join(', ') + ').');
      return { state, warnings };
    }

    async reset() {
      if (this.idb) { try { await this.idb.del('state'); } catch (e) { /* res */ } }
      this.ls.del(LS_KEY); this.ls.del(LS_PREV);
    }

    async estimate() {
      try { if (navigator.storage && navigator.storage.estimate) return await navigator.storage.estimate(); } catch (e) { /* res */ }
      return null;
    }

    /** Punt d'extensió per al núvol: objecte amb {enabled, push(env), pull() → env}. */
    setRemote(adapter) { this.remote = adapter; }
  }

  OM.StorageManager = StorageManager;
})();
