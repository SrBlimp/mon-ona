/* Sincronització al núvol amb Supabase (opcional).
 *
 * Principis:
 *  - L'app és «local primer»: sempre es juga amb les dades del dispositiu i es puja al núvol en segon pla.
 *  - Cada infant té un document de progrés al núvol (taula `progress`), vinculat al compte del pare o la mare.
 *  - Si es juga en dos dispositius, abans de pujar es mira si el núvol ha canviat i, si cal, es fusionen les dues còpies
 *    (js/core/merge.js): no es perd cap activitat. Abans de substituir l'estat local, es desa una instantània local.
 *  - En obrir l'app, la pantalla d'inici espera la comprovació del núvol abans de deixar jugar.
 *  - Les preferències del dispositiu (veus, volum, velocitat, so, PIN) no se sincronitzen.
 *  - Tres nivells (v2.21): el superadministrador (taula `admins`, `isAdmin`) consulta tots els infants en mode només lectura,
 *    gestiona tots els comptes i nomena administradors; l'administrador (taula `account_admins`, `isManager`) crea comptes de
 *    família i només gestiona els que ha creat ell; la resta són famílies.
 * Vegeu docs/SUPABASE.md per configurar-ho. */
(function () {
  'use strict';
  const OM = window.OM;
  const U = OM.util;

  const DEVICE_KEYS = ['voiceCa', 'voiceEn', 'volume', 'rateCa', 'rateEn', 'sfx', 'music', 'musicVolume', 'pin', 'pinChanged'];
  const LS_CHILDREN = 'om:cloud:children';
  const LS_PENDING = 'om:cloud:pending';
  const LS_ADMIN = 'om:cloud:admin';
  const LS_MANAGER = 'om:cloud:manager';  // v2.21: administrador dels comptes que ha creat
  const LS_USER = 'om:cloud:user';        // últim usuari que ha iniciat sessió (per jugar sense connexió)

  const lsGet = (k) => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } };
  const lsSet = (k, v) => { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* res */ } };

  function friendlyError(e) {
    const m = String((e && (e.message || e.error_description || e.msg)) || e || '');
    if (/invalid login credentials/i.test(m)) return 'Correu o contrasenya incorrectes.';
    if (/banned/i.test(m)) return 'Aquest compte està deshabilitat. Parleu amb l\'administrador.';
    if (/email not confirmed/i.test(m)) return 'Aquest usuari no està confirmat. A Supabase, en crear-lo, marqueu «Auto Confirm User».';
    if (/failed to fetch|network|load failed|fetch/i.test(m)) return 'No hi ha connexió amb el servidor. Es continua jugant amb les dades locals.';
    if (/jwt|token/i.test(m)) return 'La sessió ha caducat. Torneu a iniciar sessió.';
    if (/row-level security|permission/i.test(m)) return 'No hi ha permís per fer aquesta acció.';
    return m || 'Error desconegut.';
  }

  /** v2.17: nom aproximat d'un dispositiu a partir del navegador (user agent) que guarda Supabase.
   *  L'iPad amb Safari es presenta com un Mac: no es poden distingir. */
  function describeDevice(ua) {
    ua = String(ua || '');
    if (!ua) return { icon: '❔', name: 'Dispositiu desconegut' };
    let os = '', icon = '💻';
    if (/iPhone/.test(ua)) { os = 'iPhone'; icon = '📱'; }
    else if (/iPad/.test(ua)) { os = 'iPad'; icon = '📱'; }
    else if (/Android/.test(ua)) { os = /Mobile/.test(ua) ? 'mòbil Android' : 'tauleta Android'; icon = '📱'; }
    else if (/CrOS/.test(ua)) os = 'Chromebook';
    else if (/Macintosh|Mac OS X/.test(ua)) os = 'Mac o iPad';
    else if (/Windows/.test(ua)) os = 'Windows';
    else if (/Linux/.test(ua)) os = 'Linux';
    let br = '';
    if (/Edg\//.test(ua)) br = 'Edge';
    else if (/OPR\/|Opera/.test(ua)) br = 'Opera';
    else if (/Firefox\/|FxiOS/.test(ua)) br = 'Firefox';
    else if (/Chrome\/|CriOS/.test(ua)) br = 'Chrome';
    else if (/Safari\//.test(ua)) br = 'Safari';
    const name = [br, os].filter(Boolean).join(' · ') || 'Navegador desconegut';
    return { icon, name };
  }

  /* v2.2: curs de l'infant. La columna `grade` de `children` és opcional (supabase/v2.2-curs.sql):
   * si encara no s'ha creat, l'app funciona igual (el curs viatja dins de l'estat). */
  const GRADES = ['i3', 'i4', 'i5', 'p1', 'p2', 'p3', 'p4', 'p5', 'p6'];
  const noGradeColumn = (e) => /grade/i.test(String((e && (e.message || e.details || e.hint)) || '')) || (e && e.code === 'PGRST204');
  const gradeHints = {};   // curs triat en crear un infant quan la columna encara no existeix (només durant la sessió)
  function applyRowGrade(st, row) {
    const g = row && (GRADES.includes(row.grade) ? row.grade : gradeHints[row.id]);
    if (g && !st.profile.gradeSet) { st.profile.grade = g; st.profile.gradeSet = true; }
  }

  /** Estat real de l'infant d'aquest dispositiu (mai el que s'està consultant al panell). */
  const realState = () => (OM.store.readOnly ? OM.store._real : OM.store.state);

  const cloud = {
    configured: false,
    client: null,
    user: null,
    isAdmin: false,           // superadministrador
    isManager: false,         // administrador: només els comptes que ha creat ell (v2.21)
    children: [],
    status: { state: 'off', at: 0, msg: '' },
    _pendingEnv: null,
    _timer: null,
    _skipPush: false,
    _chain: Promise.resolve(),
    _deferred: false,
    checking: false,          // v2.10.1: comprovant el núvol en obrir l'app (la pantalla d'inici espera)

    get signedIn() { return !!this.user; },

    /** Identificador de l'infant actiu si l'estat local pertany al compte que té la sessió oberta. */
    /** Les dades d'aquest dispositiu pertanyen a un infant d'un altre compte? */
    foreignLink() {
      const c = realState() && realState().cloud;
      return !!(this.user && c && c.childId && c.parentId && c.parentId !== this.user.id);
    },
    linkedChildId() {
      const c = realState() && realState().cloud;
      return this.user && c && c.childId && c.parentId === this.user.id ? c.childId : '';
    },

    setStatus(state, msg) {
      this.status = { state, at: Date.now(), msg: msg || '' };
      OM.bus.emit('cloud', this.status);
    },

    async init() {
      const cfg = window.OM_CONFIG || {};
      this.configured = !!(cfg.supabaseUrl && cfg.supabaseAnonKey);
      if (!this.configured) { this.ready = true; this.setStatus('off'); return; }
      try {
        if (!window.supabase) await loadScript('js/vendor/supabase.js');
        this.client = window.supabase.createClient(cfg.supabaseUrl.trim(), cfg.supabaseAnonKey.trim(), {
          auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false, storageKey: 'om-supabase-auth' },
          // En amagar o tancar la pàgina, la pujada es fa amb `keepalive` perquè el navegador l'acabi encara que la pàgina es congeli.
          // El límit de `keepalive` és de 64 KB: si el cos és més gran, es fa una petició normal.
          global: { fetch: (url, opts) => {
            const body = opts && opts.body;
            const small = typeof body === 'string' && body.length < 60000;
            return fetch(url, cloud._leaving && small ? Object.assign({}, opts, { keepalive: true }) : opts);
          } },
        });
      } catch (e) { this.configured = false; this.ready = true; this.setStatus('error', 'No s\'ha pogut carregar la llibreria de Supabase.'); return; }
      // Sessió desada. Si no es pot renovar per falta de connexió (o el servidor no respon), es continua
      // amb l'últim usuari conegut: l'infant pot jugar i el progrés es puja quan torni la connexió.
      let res = null, failed = false;
      try {
        res = await Promise.race([this.client.auth.getSession(), new Promise((r) => setTimeout(() => r({ timeout: true }), 6000))]);
      } catch (e) { failed = true; }
      const session = res && res.data && res.data.session;
      this.user = session ? session.user : null;
      if (session) lsSet(LS_USER, { id: session.user.id, email: session.user.email });
      const err = res && res.error;
      const netProblem = failed || !res || res.timeout || !navigator.onLine || (err && (err.name === 'AuthRetryableFetchError' || !err.status || err.status >= 500));
      if (!this.user && netProblem) {
        const last = lsGet(LS_USER);
        if (last && last.id) { this.user = last; this.offline = true; }
      }
      this.client.auth.onAuthStateChange((ev, sess) => {
        if (sess && sess.user) {
          const wasOffline = this.offline;
          this.offline = false;
          if (wasOffline && this.ready) { this.refreshChildren().catch(() => {}); this.flush(); }
          lsSet(LS_USER, { id: sess.user.id, email: sess.user.email });
          if (sess.user.id !== (this.user && this.user.id)) { this.user = sess.user; OM.bus.emit('cloud', this.status); }
        } else if (ev === 'SIGNED_OUT' && this.user) {
          // Sessió invalidada (p. ex. contrasenya canviada a Supabase): cal tornar a entrar.
          this.user = null; this.offline = false; lsSet(LS_USER, null);
          this.setStatus('signedout');
        }
      });
      const cached = lsGet(LS_CHILDREN);
      if (this.user && cached && cached.owner === this.user.id) this.children = cached.list || [];
      this.isAdmin = !!(this.user && lsGet(LS_ADMIN) === this.user.id);
      this.isManager = !this.isAdmin && !!(this.user && lsGet(LS_MANAGER) === this.user.id);
      OM.store.storage.setRemote(this.adapter);
      window.addEventListener('online', () => this.flush());
      setInterval(() => this.flush(), 30000);
      // En sortir de l'app (tapa del portàtil, canvi de pestanya, tancar Safari) es puja de seguida: un temporitzador
      // en segon pla pot no arribar a executar-se mai. En tornar-hi, es torna a provar el que hagi quedat pendent.
      const leave = () => { this._leaving = true; this.flush(); setTimeout(() => { this._leaving = false; }, 3000); };
      window.addEventListener('pagehide', leave);
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'hidden') { leave(); return; }
        this._leaving = false;
        if (['start', 'home', 'world'].includes(OM.ui.currentName)) this.startupSync(); else this.flush();
      });
      // Una fusió ajornada a mig joc es fa en tornar a una pantalla tranquil·la.
      OM.bus.on('screen', () => { if (this._deferred && ['start', 'home', 'world'].includes(OM.ui.currentName)) { this._deferred = false; this.flush(); } });
      // La pantalla d'inici no deixa jugar fins que s'ha comprovat el núvol (startupSync, des d'app.js).
      if (this.user && !this.offline && this.linkedChildId() && navigator.onLine) this.checking = true;
      this.ready = true;
      this.setStatus(this.user ? (this.offline ? 'pending' : 'idle') : 'signedout', this.offline ? 'Sense connexió: es juga amb les dades del dispositiu.' : '');
      if (this.user && !this.offline) { this.refreshChildren().catch(() => {}); this.checkAdmin().catch(() => {}); }
    },

    /** Cal iniciar sessió (i triar infant) abans de poder jugar? Només quan Supabase està configurat. */
    gate() { return this.configured && (!this.ready || !this.user || !this.linkedChildId()); },

    /* ---------------- Sessió ---------------- */
    async signIn(email, password) {
      const { data, error } = await this.client.auth.signInWithPassword({ email: String(email).trim(), password });
      if (error) throw new Error(friendlyError(error));
      this.user = data.user; this.offline = false;
      lsSet(LS_USER, { id: data.user.id, email: data.user.email });
      await this.refreshChildren().catch(() => {});
      await this.checkAdmin().catch(() => {});
      this.setStatus('idle');
      return this.user;
    },
    async signOut() {
      await this.flush();
      try { await this.client.auth.signOut(); } catch (e) { /* res */ }
      this.user = null; this.children = []; this.isAdmin = false; this.isManager = false;
      lsSet(LS_CHILDREN, null); lsSet(LS_ADMIN, null); lsSet(LS_MANAGER, null); lsSet(LS_USER, null);
      this.setStatus('signedout');
    },
    /* v2.17: sessions obertes del compte en altres dispositius.
     * Tancar-les totes alhora ho fa Supabase Auth directament (`scope: 'others'`).
     * Veure-les i tancar-ne una de concreta necessita les funcions `my_sessions` i `revoke_my_session`
     * (supabase/v2.17-sessions.sql): si encara no s'han creat, `listSessions` llança un error amb `missing = true`.
     * Un dispositiu tancat deixa de sincronitzar quan ha de renovar la sessió (com a molt 1 h): llavors demana tornar a entrar. */
    async signOutOthers() {
      const { error } = await this.client.auth.signOut({ scope: 'others' });
      if (error) throw new Error(friendlyError(error));
    },
    async listSessions() {
      const { data, error } = await this.client.rpc('my_sessions');
      if (error) {
        const m = String(error.message || '') + ' ' + String(error.code || '');
        const ex = new Error(/my_sessions|PGRST202|42883|schema cache/i.test(m) ? 'Falta crear les funcions de les sessions a Supabase (supabase/v2.17-sessions.sql).' : friendlyError(error));
        ex.missing = /my_sessions|PGRST202|42883|schema cache/i.test(m);
        throw ex;
      }
      return (data || []).map((r) => Object.assign({}, r, { device: describeDevice(r.user_agent) }));
    },
    async revokeSession(id) {
      const { data, error } = await this.client.rpc('revoke_my_session', { sid: id });
      if (error) throw new Error(friendlyError(error));
      if (!data) throw new Error('Aquesta sessió ja estava tancada.');
      return true;
    },
    async checkAdmin() {
      const { data, error } = await this.client.from('admins').select('user_id').eq('user_id', this.user.id).maybeSingle();
      if (error) throw error;
      this.isAdmin = !!data;
      lsSet(LS_ADMIN, this.isAdmin ? this.user.id : null);
      // v2.21: administrador? Si encara no s'ha executat supabase/v2.21-administradors.sql, la taula no hi és: no n'hi ha cap.
      const r = this.isAdmin ? { data: null } : await this.client.from('account_admins').select('user_id').eq('user_id', this.user.id).maybeSingle();
      this.isManager = !r.error && !!r.data;
      lsSet(LS_MANAGER, this.isManager ? this.user.id : null);
      return this.isAdmin;
    },

    /* ---------------- Infants del compte ---------------- */
    async refreshChildren() {
      if (!this.user) return [];
      const { data, error } = await this.client.from('children').select('*').eq('parent_id', this.user.id).order('created_at');
      if (error) throw new Error(friendlyError(error));
      const ids = data.map((c) => c.id);
      let saved = {};
      if (ids.length) {
        const r = await this.client.from('progress').select('child_id,saved_at').in('child_id', ids);
        if (!r.error) r.data.forEach((p) => { saved[p.child_id] = p.saved_at; });
      }
      this.children = data.map((c) => Object.assign({}, c, { saved_at: saved[c.id] || null }));
      lsSet(LS_CHILDREN, { owner: this.user.id, list: this.children });
      OM.bus.emit('cloud', this.status);
      return this.children;
    },
    async addChild(name, gender, grade) {
      name = String(name || '').replace(/[<>]/g, '').trim().slice(0, 30);
      if (!name) throw new Error('Cal posar un nom.');
      const row = { name, gender: gender === 'm' ? 'm' : 'f', parent_id: this.user.id };
      if (GRADES.includes(grade)) row.grade = grade;
      let { data, error } = await this.client.from('children').insert(row).select().single();
      if (error && row.grade && noGradeColumn(error)) {
        delete row.grade;
        ({ data, error } = await this.client.from('children').insert(row).select().single());
        if (!error && data) gradeHints[data.id] = grade;
      }
      if (error) throw new Error(friendlyError(error));
      await this.refreshChildren().catch(() => {});
      return data;
    },
    async updateChild(id, patch) {
      const p = {};
      if (patch.name != null) p.name = String(patch.name).replace(/[<>]/g, '').trim().slice(0, 30) || 'Ona';
      if (patch.gender) p.gender = patch.gender === 'm' ? 'm' : 'f';
      if (GRADES.includes(patch.grade)) p.grade = patch.grade;
      let { error } = await this.client.from('children').update(p).eq('id', id);
      if (error && p.grade && noGradeColumn(error)) {
        gradeHints[id] = p.grade; delete p.grade;
        ({ error } = Object.keys(p).length ? await this.client.from('children').update(p).eq('id', id) : { error: null });
        p.grade = gradeHints[id];
      }
      if (error) throw new Error(friendlyError(error));
      if (id === this.linkedChildId()) OM.store.change((s) => { if (p.name) s.profile.name = p.name; if (p.gender) s.profile.gender = p.gender; if (p.grade) { s.profile.grade = p.grade; s.profile.gradeSet = true; } }, { now: true });
      await this.refreshChildren().catch(() => {});
    },
    async deleteChild(id) {
      const { error } = await this.client.from('children').delete().eq('id', id);
      if (error) throw new Error(friendlyError(error));
      await OM.store.storage.delChildCache(id);
      if (id === this.linkedChildId()) {
        lsSet(LS_PENDING, null);
        OM.store.change((s) => { s.cloud = { childId: '', parentId: '' }; }, { now: true });
      }
      await this.refreshChildren().catch(() => {});
    },

    /* ---------------- Progrés ---------------- */
    async pull(childId) {
      const { data, error } = await this.client.from('progress').select('state,saved_at,schema_version').eq('child_id', childId).maybeSingle();
      if (error) throw new Error(friendlyError(error));
      if (!data) return null;
      return { state: data.state, savedAt: Date.parse(data.saved_at) };
    },

    /** Prepara un estat descarregat del núvol per fer-lo servir en aquest dispositiu. */
    prepare(remoteState, childId, row) {
      const errs = OM.schema.validate(remoteState);
      if (errs.length) throw new Error('Dades del núvol no vàlides: ' + errs.join('; '));
      const st = OM.schema.sanitize(OM.schema.migrate(remoteState).state);
      const cur = realState().settings;
      DEVICE_KEYS.forEach((k) => { if (k in cur) st.settings[k] = cur[k]; });
      st.cloud = { childId, parentId: this.user.id };
      if (row) { st.profile.name = row.name; st.profile.gender = row.gender; applyRowGrade(st, row); }
      st.profile.nameSet = true;
      return st;
    },

    /** Estat que es puja: sense el PIN del dispositiu. */
    forCloud(state) {
      const s = U.clone(state);
      delete s.settings.pin; delete s.settings.pinChanged;
      return s;
    },

    /** Adaptador que el StorageManager crida després de cada desament local. */
    adapter: {
      get enabled() { return !!cloud.linkedChildId(); },
      push(env) {
        if (/amagada|sortida/.test(env.reason || '')) return cloud.schedule(env, 'now');
        cloud.schedule(env, /activitat|compra|nom|canvi|importació|restauració|restabliment/.test(env.reason || ''));
      },
    },

    schedule(env, fast) {
      if (this._skipPush) { this._skipPush = false; return; }
      const childId = this.linkedChildId();
      if (!childId) return;
      this._pendingEnv = env;
      lsSet(LS_PENDING, childId);
      if (this.status.state !== 'error') this.setStatus('pending');
      if (fast === 'now') { clearTimeout(this._timer); this.flush(); return; }
      // Un desament lent (8 s) no endarrereix una pujada ràpida que ja estava programada (fi d'activitat).
      const due = Date.now() + (fast ? 1200 : 8000);
      if (this._timer && this._due && this._due <= due) return;
      clearTimeout(this._timer);
      this._due = due;
      this._timer = setTimeout(() => { this._timer = null; this._due = 0; this.flush(); }, due - Date.now());
    },

    /* ---------------- Sincronització segura (v2.10.1) ----------------
     * Abans es pujava la còpia local sense mirar el núvol, i en obrir l'app la còpia local semblava sempre
     * la més nova (en obrir es desa i se n'actualitza la data): un segon dispositiu trepitjava el progrés del primer.
     * Ara, abans de pujar, es mira la data del núvol (saved_at) i es compara amb la de l'última sincronització
     * d'aquest dispositiu (la «base», js/core/storage.js). Si un altre dispositiu hi ha desat després,
     * es baixa la seva còpia i es fusiona amb la local (js/core/merge.js) abans de pujar res. */

    /** Les sincronitzacions es fan d'una en una. */
    _run(force) {
      const p = this._chain.then(() => this._sync(force));
      this._chain = p.catch(() => {});
      return p;
    },

    /** Puja el que hi hagi pendent. Retorna false si no s'ha pogut. */
    async flush() {
      clearTimeout(this._timer); this._timer = null; this._due = 0;
      const r = await this._run(false);
      return !['error', 'offline', 'deferred'].includes(r);
    },

    /** En obrir l'app (o en tornar-hi): fusiona amb el núvol si ha canviat i puja si cal.
     * Retorna 'pulled' (s'ha baixat el que hi havia de nou), 'pushed', 'same', 'skip' o 'error'. */
    async syncActive() {
      if (OM.store.readOnly) return 'skip';
      const r = await this._run(true);
      return r === 'offline' || r === 'deferred' ? 'skip' : r;
    },

    /** En obrir l'app: comprova el núvol abans de deixar jugar (la pantalla d'inici espera, com a molt 8 s). */
    async startupSync() {
      if (!this.configured || !this.user || this.offline || !this.linkedChildId() || !navigator.onLine) {
        if (this.checking) { this.checking = false; OM.bus.emit('cloud', this.status); }
        return 'skip';
      }
      this.checking = true; OM.bus.emit('cloud', this.status);
      try { return await Promise.race([this.syncActive(), new Promise((r) => setTimeout(() => r('timeout'), 8000))]); }
      finally { this.checking = false; OM.bus.emit('cloud', this.status); }
    },

    /** Substitueix l'estat local per `st` sense pujar-lo (també si el panell està consultant un altre infant). */
    async _applyLocal(st, reason) {
      this._skipPush = true;
      if (OM.store.readOnly) {
        OM.store._real = st;
        await OM.store.storage.saveNow(st, reason);
        this._skipPush = false;
      } else await OM.store.replace(st, reason);
      this._skipPush = false;
    },

    /** Còpia per comparar: sense les dades que canvien només per obrir l'app ni les del dispositiu. */
    _core(st) {
      const s = this.forCloud(st);
      delete s.updatedAt; delete s.appVersion; delete s.cloud;
      if (s.meta) { delete s.meta.sessions; delete s.meta.lastSession; delete s.meta.lastSnapshot; }
      DEVICE_KEYS.forEach((k) => { delete s.settings[k]; });
      return s;
    },

    async _sync(force) {
      const childId = this.linkedChildId();
      if (!childId) return 'skip';
      const pending = !!this._pendingEnv || lsGet(LS_PENDING) === childId;
      if (!force && !pending) return 'same';
      if (!navigator.onLine || this.offline) { if (pending) this.setStatus('pending', 'Sense connexió: es pujarà quan torni Internet.'); return 'offline'; }
      this._pendingEnv = null;
      const S = OM.store.storage;
      let result = 'same';
      try {
        let state = realState();
        if (!state.cloud || state.cloud.childId !== childId) return 'skip';
        const base = await S.getBase(childId);
        const head = await this.client.from('progress').select('saved_at').eq('child_id', childId).maybeSingle();
        if (head.error) throw head.error;
        const remoteAt = head.data ? Date.parse(head.data.saved_at) : 0;
        if (head.data && (!base || Math.abs(remoteAt - base.at) > 1)) {
          // Un altre dispositiu ha desat des de l'última sincronització d'aquest: cal fusionar.
          if (!['start', 'home', 'world', 'parents'].includes(OM.ui && OM.ui.currentName)) {
            // A mig joc no es toca l'estat: es farà en tornar al mapa.
            this._deferred = true; lsSet(LS_PENDING, childId); this.setStatus('pending');
            return 'deferred';
          }
          const remote = await this.pull(childId);
          const row = this.children.find((c) => c.id === childId);
          const rs = this.prepare(remote.state, childId, row);
          const merged = OM.merge(base && this.prepare(base.state, childId, null), state, rs);
          DEVICE_KEYS.forEach((k) => { if (k in state.settings) merged.settings[k] = state.settings[k]; });
          if (row) { merged.profile.name = row.name; merged.profile.gender = row.gender; }
          merged.cloud = { childId, parentId: this.user.id };
          if (!OM.merge.equal(this._core(merged), this._core(state))) { await this._applyLocal(merged, 'fusió amb el núvol'); result = 'pulled'; }
          state = realState();
          if (OM.merge.equal(this._core(state), this._core(rs))) {
            // El núvol ja ho té tot: res a pujar.
            await S.putBase(childId, this.forCloud(remote.state), remote.savedAt);
            lsSet(LS_PENDING, null);
            this.setStatus('idle');
            return result;
          }
        } else if (head.data && base && !pending && OM.merge.equal(this._core(state), this._core(base.state))) {
          this.setStatus('idle');
          return 'same';
        }
        const savedAt = Math.max(Date.now(), remoteAt + 1);
        const json = JSON.stringify(this.forCloud(state));
        const { error } = await this.client.from('progress').upsert({
          child_id: childId, saved_at: new Date(savedAt).toISOString(),
          schema_version: state.schemaVersion, checksum: U.hash(json), state: JSON.parse(json), updated_at: new Date().toISOString(),
        });
        if (error) throw error;
        await S.putBase(childId, JSON.parse(json), savedAt);
        if (!this._pendingEnv) lsSet(LS_PENDING, null);
        this.setStatus('idle');
        return result === 'pulled' ? 'pulled' : 'pushed';
      } catch (e) {
        lsSet(LS_PENDING, childId);
        this.setStatus('error', friendlyError(e));
        return 'error';
      } finally {
        // Si mentre es pujava hi ha hagut canvis nous, es pugen tot seguit.
        if (this._pendingEnv && this.status.state !== 'error') { clearTimeout(this._timer); this._due = Date.now() + (this._leaving ? 0 : 1200); this._timer = setTimeout(() => { this._timer = null; this._due = 0; this.flush(); }, this._leaving ? 0 : 1200); }
      }
    },

    /** Canvia l'infant que juga en aquest dispositiu. */
    /** `hint`: fila de l'infant si encara no és a `children` (p. ex. acabat de crear i sense poder refrescar la llista). */
    async useChild(id, hint) {
      if (id === this.linkedChildId()) return;
      const cur = realState();
      const curId = this.linkedChildId();
      if (curId) { await OM.store.storage.putChildCache(curId, cur); await this.flush(); }
      const row = this.children.find((c) => c.id === id) || hint || null;
      let cached = await OM.store.storage.getChildCache(id);
      let remote = null;
      try { remote = await this.pull(id); } catch (e) { /* sense connexió: fem servir la còpia local */ }
      let st, fromRemote = false;
      if (remote && cached) {
        // v2.10.1: la còpia d'aquest dispositiu i la del núvol es fusionen (abans guanyava la més recent).
        const base = await OM.store.storage.getBase(id);
        const rs = this.prepare(remote.state, id, row);
        st = this.prepare(OM.merge(base && this.prepare(base.state, id, null), this.prepare(cached, id, row), rs), id, row);
        fromRemote = OM.merge.equal(this._core(st), this._core(rs));
      } else if (remote) { st = this.prepare(remote.state, id, row); fromRemote = true; }
      else if (cached) st = this.prepare(cached, id, row);
      else {
        st = OM.schema.defaultState();
        DEVICE_KEYS.forEach((k) => { if (k in cur.settings) st.settings[k] = cur.settings[k]; });
        st.profile.name = row ? row.name : 'Ona'; st.profile.gender = row ? row.gender : 'f'; st.profile.nameSet = true;
        if (row) applyRowGrade(st, row);
        st.cloud = { childId: id, parentId: this.user.id };
      }
      if (fromRemote) await OM.store.storage.putBase(id, this.forCloud(remote.state), remote.savedAt);
      this._skipPush = fromRemote;
      await OM.store.replace(st, 'canvi d\'infant');
      this._skipPush = false;
      if (!fromRemote) this.flush();
    },

    /** Puja el progrés local actual com un infant nou del compte. */
    async uploadLocalAsNew() {
      const s = realState();
      const row = await this.addChild(s.profile.name || 'Ona', s.profile.gender, s.profile.grade);
      await OM.store.change((st) => { st.cloud = { childId: row.id, parentId: this.user.id }; st.profile.nameSet = true; }, { now: true, reason: 'canvi' });
      await this.flush();
      await this.refreshChildren().catch(() => {});
      return row;
    },

    /* ---------------- Superadministrador (només lectura) ---------------- */
    async adminList() {
      const { data, error } = await this.client.rpc('admin_list_children');
      if (error) throw new Error(friendlyError(error));
      return data || [];
    },
    /** v2.22: informe per parades dels infants que pot veure qui ho demana (funció `admin_progress_report()`): el superadministrador, tots;
     *  l'administrador, els dels comptes que ha creat i només si la família ho ha permès (`settings.shareProgress`).
     *  Només baixa `progress`, `history`, `mastery` i on comença cada món: ni el perfil, ni la casa, ni la configuració. */
    async progressReports() {
      const { data, error } = await this.client.rpc('admin_progress_report');
      if (error) throw new Error(/PGRST202|admin_progress_report/.test((error.code || '') + ' ' + (error.message || '')) ? 'Encara no s\'ha executat supabase/v2.22-informe.sql a Supabase.' : friendlyError(error));
      return data || [];
    },
    /** v2.14.1: configuració principal de cada infant (perfil, ajustos i drac), llegida del progrés al núvol.
     *  Només baixa aquestes tres parts de l'estat (no l'historial). RLS ja deixa llegir `progress` als administradors.
     *  Retorna { childId: { profile, settings, pet, app } }. */
    async adminSettings(ids) {
      if (!ids || !ids.length) return {};
      const { data, error } = await this.client.from('progress')
        .select('child_id,profile:state->profile,settings:state->settings,pet:state->inventory->pet,app:state->appVersion')
        .in('child_id', ids);
      if (error) throw new Error(friendlyError(error));
      const out = {};
      (data || []).forEach((r) => { out[r.child_id] = OM.schema.foreign({ profile: r.profile || {}, settings: r.settings || {}, pet: r.pet || {}, app: r.app || '' }); });
      return out;
    },
    /* ---------------- Comptes de família (v2.4; v2.21: superadministrador i administradors) ----------------
     * Ho fa l'Edge Function `admin-users` (supabase/functions/admin-users/index.ts), que comprova què pot fer cadascú
     * (el superadministrador, tots els comptes; un administrador, només els que ha creat) i és l'única que té la clau secreta. Accions: list, create {email, password}, update {id, email?, password?}, disable/enable {id}, delete {id, confirm:'ELIMINAR'}. */
    async adminUsers(action, payload) {
      if (!this.client || !this.client.functions) throw new Error('El núvol no està disponible.');
      const { data, error } = await this.client.functions.invoke('admin-users', { body: Object.assign({ action }, payload || {}) });
      if (error) {
        let msg = '';
        const res = error.context;
        if (res && typeof res.json === 'function') {
          if (res.status === 404) msg = 'Encara no s\'ha desplegat la funció «admin-users» a Supabase (vegeu docs/SUPABASE.md).';
          else { try { const j = await res.clone().json(); msg = (j && (j.error || j.message)) || ''; } catch (e) { /* cos no JSON */ } }
        }
        if (!msg && /relay|fetch|failed to send/i.test(String(error.message || '')) && navigator.onLine) msg = 'No s\'ha pogut contactar amb la funció «admin-users». Comproveu que està desplegada a Supabase (vegeu docs/SUPABASE.md).';
        throw new Error(msg || friendlyError(error));
      }
      if (data && data.error) throw new Error(data.error);
      return data || {};
    },

    /** v2.21: nomena (o treu) un administrador. Només ho pot fer el superadministrador: ho comprova la base de dades. */
    async setAccountAdmin(id, on) {
      const { error } = await this.client.rpc('set_account_admin', { target: id, make: !!on });
      if (error) throw new Error(friendlyError(error));
    },

    /** Descarrega el progrés d'un infant per consultar-lo (sense vincular-lo al dispositiu). */
    async fetchForView(childId) {
      const r = await this.pull(childId);
      if (!r) return null;
      r.state = OM.schema.foreign(r.state);   // abans de validar: els missatges d'error també porten claus de l'estat
      const errs = OM.schema.validate(r.state);
      if (errs.length) throw new Error(errs.join('; '));
      return OM.schema.foreignState(OM.schema.sanitize(OM.schema.migrate(r.state).state));
    },

    friendlyError,
  };

  function loadScript(src) {
    return new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = src; s.onload = resolve; s.onerror = () => reject(new Error('No s\'ha pogut carregar ' + src));
      document.head.appendChild(s);
    });
  }

  OM.cloud = cloud;
})();
