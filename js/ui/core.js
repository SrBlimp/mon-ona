/* Nucli de la interfície: navegació entre pantalles, barra superior, diàlegs,
 * gestió del teclat, pantalla completa i comptador de temps d'aprenentatge. */
(function () {
  'use strict';
  const OM = window.OM;
  const U = OM.util;

  OM.screens = OM.screens || {};

  const ui = {
    current: null, currentName: '', params: null, lastSay: null, slowSay: null,
    lastInput: Date.now(), area: null, history: [],

    mount() {
      document.body.innerHTML = '';
      const app = U.h(`<div id="app">
        <header id="topbar">
          <div class="tb-left">
            <button class="tb-btn" id="btn-home" aria-label="Tornar a l'inici" title="Inici">🏠</button>
            <button class="tb-btn" id="btn-repeat" aria-label="Repetir la instrucció" title="Torna-ho a dir">🔊</button>
            <button class="tb-btn hidden" id="btn-slow" aria-label="Escoltar a poc a poc" title="A poc a poc">🐢</button>
          </div>
          <div class="tb-center" id="tb-title"></div>
          <div class="tb-right">
            <span class="pill" id="pill-stars" title="Estrelles">⭐ <b>0</b></span>
            <span class="pill" id="pill-coins" title="Monedes">🪙 <b>0</b></span>
            <span class="pill lvl" id="pill-level" title="Nivell">Nv <b>1</b></span>
            <button class="tb-btn sm sync hidden" id="btn-cloud" aria-label="Estat del núvol" title="Núvol"><svg viewBox="0 0 32 32" aria-hidden="true"><path class="cl-body" d="M9 24h14.5a5.5 5.5 0 0 0 .6-10.97A7.5 7.5 0 0 0 9.6 11.2 6.4 6.4 0 0 0 9 24z"/><g class="cl-badge"><circle cx="24" cy="23" r="6.2"/><path class="cl-ok" d="M21.2 23.1l2 2 3.7-4"/><path class="cl-err" d="M24 19.8v3.9M24 26.1v.1"/><g class="cl-dots"><circle cx="21.6" cy="23" r="1"/><circle cx="24" cy="23" r="1"/><circle cx="26.4" cy="23" r="1"/></g></g></svg></button>
            <button class="tb-btn sm" id="btn-full" aria-label="Pantalla completa" title="Pantalla completa">⛶</button>
            <button class="tb-btn sm parents" id="btn-parents" aria-label="Panell per als pares" title="Pares">Pares</button>
          </div>
        </header>
        <main id="screen" tabindex="-1"></main>
        <div id="mascot-dock"></div>
        <div id="toast" role="status" aria-live="polite"></div>
        <div id="overlay"></div>
        <canvas id="fx"></canvas>
      </div>`);
      document.body.appendChild(app);
      this.root = U.$('#screen');
      OM.fx.mount(U.$('#fx'));
      OM.mascot.mount(U.$('#mascot-dock'));
      U.$('#btn-home').onclick = () => { OM.sound.play('click'); this.go('home'); };
      U.$('#btn-repeat').onclick = () => this.repeat();
      U.$('#btn-slow').onclick = () => { if (this.slowSay) OM.speech.say(this.slowSay); };
      U.$('#btn-full').onclick = () => this.fullscreen();
      U.$('#btn-parents').onclick = () => this.go('parents');
      U.$('#btn-cloud').onclick = () => this.syncNow();
      OM.bus.on('state', () => { this.updateBar(); OM.text.apply(); this.updateCloud(); });
      OM.bus.on('cloud', () => this.updateCloud());
      this.updateBar();

      document.addEventListener('keydown', (e) => this.onKey(e), true);
      // La veu i el so només es poden activar dins d'un gest. Amb el dit, el navegador no el dona per bo fins que s'aixeca (pointerup).
      ['pointerdown', 'pointerup', 'keydown'].forEach((ev) => document.addEventListener(ev, (e) => {
        this.lastInput = Date.now();
        if (ev === 'pointerdown' && e.pointerType !== 'mouse') return;
        OM.speech.unlock(); OM.sound.unlock();
      }, true));
      // Tauleta: mantenir el dit a sobre d'un dibuix no ha d'obrir cap menú del navegador.
      document.addEventListener('contextmenu', (e) => { if (OM.touch() && !e.target.closest('input, textarea, .parents, .modal')) e.preventDefault(); });
      // Comptador de temps actiu (només si la pestanya és visible i hi ha hagut activitat recent).
      setInterval(() => {
        if (document.visibilityState !== 'visible' || !this.area) return;
        if (Date.now() - this.lastInput > 90e3 && !OM.speech.speaking) return;
        OM.store.addTime(this.area, 5000);
      }, 5000);
      document.addEventListener('fullscreenchange', () => document.body.classList.toggle('is-full', !!document.fullscreenElement));
      document.addEventListener('webkitfullscreenchange', () => document.body.classList.toggle('is-full', !!document.webkitFullscreenElement));
    },

    updateBar() {
      const s = OM.store.state;
      if (!s || !U.$('#pill-stars')) return;
      U.$('#pill-stars b').textContent = s.wallet.stars;
      U.$('#pill-coins b').textContent = s.wallet.coins;
      U.$('#pill-level b').textContent = OM.rewards.levelOf(s.wallet.xp);
    },

    /** Indicador discret de sincronització (només amb Supabase i un infant vinculat). No parla: és per als adults. */
    updateCloud() {
      const b = U.$('#btn-cloud'), C = OM.cloud;
      if (!b) return;
      const show = !!(C && C.configured && C.ready && C.linkedChildId());
      b.classList.toggle('hidden', !show);
      document.body.classList.toggle('has-sync', show);
      if (!show) return;
      const st = C.status.state;
      // «Pendent» només es mostra si dura una mica: després de cada activitat la pujada triga ~1 s i no ha de parpellejar.
      clearTimeout(this._cloudT);
      let view = st === 'error' || (st === 'pending' && (C.offline || !navigator.onLine)) ? 'error' : st === 'pending' ? 'pending' : 'ok';
      if (view === 'pending' && b.dataset.state !== 'pending' && !b.classList.contains('busy')) {
        this._cloudT = setTimeout(() => { if (C.status.state === 'pending') this._setCloud('pending'); }, 2500);
        view = b.dataset.state || 'ok';
      }
      this._setCloud(view);
    },
    _setCloud(view) {
      const b = U.$('#btn-cloud'), C = OM.cloud;
      if (!b) return;
      b.dataset.state = view;
      const msg = C.offlineMsg() || C.status.msg;
      const t = view === 'ok' ? 'Tot desat al núvol' : view === 'pending' ? 'Pujant al núvol…' : (msg || 'No s\'ha pogut desar al núvol');
      b.title = t + (C.expired ? '' : ' · Toca per sincronitzar');
      b.setAttribute('aria-label', t);
    },
    /** Botó del núvol: sincronitza ara. A les pantalles de joc només puja (mai substitueix l'estat a mig exercici). */
    async syncNow() {
      const b = U.$('#btn-cloud'), C = OM.cloud;
      if (!b || b.classList.contains('busy') || !C || !C.linkedChildId()) return;
      OM.sound.play('click');
      if (C.expired) {   // sense sessió no hi ha res a sincronitzar: cal que un adult torni a entrar
        if (['start', 'home', 'world'].includes(this.currentName)) this.go('start', { login: true }); else this.toast(C.offlineMsg(), 5000);
        return;
      }
      b.classList.add('busy');
      const t0 = Date.now();
      let r;
      try {
        if (['start', 'home', 'world'].includes(this.currentName)) r = await C.syncActive();
        const ok = await C.flush();
        if (!ok || C.status.state === 'error' || r === 'error') r = 'error'; else if (r !== 'pulled' && r !== 'pushed') r = 'same';
      } catch (e) { r = 'error'; }
      await U.sleep(Math.max(0, 700 - (Date.now() - t0)));   // que es vegi que gira
      b.classList.remove('busy');
      this.updateCloud();
      this.toast({ pulled: '☁️ S\'ha baixat el progrés més nou', pushed: '☁️ Progrés desat al núvol', same: '☁️ Tot desat al núvol' }[r] || ('⚠️ ' + (C.status.msg || 'No s\'ha pogut desar al núvol')), 3200);
    },

    setTitle(t) { const el = U.$('#tb-title'); if (el) el.innerHTML = t || ''; },

    /** Canvia de pantalla. */
    go(name, params) {
      if (OM.store.readOnly && name !== 'parents') OM.store.endView();   // el mode consulta només viu dins el panell
      // Amb Supabase configurat no es pot jugar sense sessió i sense infant triat (els pares sí poden entrar al panell si hi ha sessió).
      if (OM.cloud && OM.cloud.gate() && name !== 'start' && !(name === 'parents' && OM.cloud.signedIn)) name = 'start';
      // v2.2: cal triar el curs de l'infant abans de jugar (pantalla obligatòria, també per als infants que ja jugaven).
      const prof = OM.store.state.profile;
      if (!OM.store.readOnly && prof.nameSet && (!prof.gradeSet || !OM.curriculum.grade()) && !['start', 'parents', 'grade'].includes(name)) name = 'grade';
      if (this.current && this.current.destroy) { try { this.current.destroy(); } catch (e) { console.error(e); } }
      OM.speech.cancel();
      if (OM.widgets && OM.widgets.dragCancel) OM.widgets.dragCancel();   // v2.13.2: cap peça arrossegada enganxada en canviar de pantalla
      if (OM.mascot.bubble) OM.mascot.bubble.classList.remove('on');
      this.lastSay = null; this.setSlow(null);
      const scr = OM.screens[name];
      if (!scr) { console.error('Pantalla inexistent', name); return; }
      // Límit diari de temps: després d'acabar una activitat, es proposa descansar.
      const lim = OM.store.state.settings.maxDailyMinutes;
      if (lim > 0 && ['home', 'world', 'activity', 'game', 'story', 'song', 'talk'].includes(name) && OM.store.todayMs() >= lim * 60e3 && !this._limitUnlocked) name = 'rest';
      this.currentName = name;
      this.params = params || {};
      this.area = OM.screens[name].area ? (typeof OM.screens[name].area === 'function' ? OM.screens[name].area(params) : OM.screens[name].area) : null;
      this.root.innerHTML = '';
      this.root.className = 'scr-' + name;
      document.body.dataset.screen = name;
      OM.text.apply();
      document.body.classList.toggle('no-mascot', !!OM.screens[name].noMascot);
      this.setTitle('');
      this.current = OM.screens[name].render(this.root, this.params) || {};
      this.root.scrollTop = 0;
      window.scrollTo(0, 0);
      OM.bus.emit('screen', name);
    },

    /** Diu una instrucció i la recorda perquè el botó 🔊 la pugui repetir. */
    say(items, opts) {
      this.lastSay = items;
      return OM.speech.say(items, opts);
    },
    setSlow(items) { this.slowSay = items; const b = U.$('#btn-slow'); if (b) b.classList.toggle('hidden', !items); },
    repeat() {
      if (this.current && this.current.repeat) return this.current.repeat();
      if (this.lastSay) OM.speech.say(this.lastSay);
    },

    onKey(e) {
      // No interferim amb els camps de text del panell de pares.
      const t = e.target;
      const typing = t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT') && !t.classList.contains('kid-input');
      if (U.$('#overlay').classList.contains('on')) { if (this._modalKey) this._modalKey(e); return; }
      if (typing) return;
      if (this.current && this.current.key) {
        const handled = this.current.key(e);
        if (handled) { e.preventDefault(); return; }
      }
      // Fletxes: mouen el focus entre les opcions de la pantalla.
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) {
        const items = U.$$('#screen .nav-item:not([disabled]), #screen .opt:not([disabled])').filter((x) => x.getClientRects().length);   // v2.28: també els botons fixos (no tenen offsetParent)
        if (!items.length) return;
        e.preventDefault();
        let i = items.indexOf(document.activeElement);
        if (i < 0) { items[0].focus(); return; }
        // Amunt i avall es va de parada en parada; al botó fix del mapa s'hi arriba pels costats.
        const skip = (el) => (e.key === 'ArrowUp' || e.key === 'ArrowDown') && el.classList.contains('placebtn');
        // Moviment espacial senzill: busquem l'element més proper en la direcció indicada.
        const r0 = items[i].getBoundingClientRect();
        const c0 = { x: r0.left + r0.width / 2, y: r0.top + r0.height / 2 };
        let best = null, bd = 1e9;
        items.forEach((el, k) => {
          if (k === i || skip(el)) return;
          const r = el.getBoundingClientRect(), c = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
          const dx = c.x - c0.x, dy = c.y - c0.y;
          const ok = e.key === 'ArrowRight' ? dx > 10 : e.key === 'ArrowLeft' ? dx < -10 : e.key === 'ArrowDown' ? dy > 10 : dy < -10;
          if (!ok) return;
          const dist = Math.abs(dx) + Math.abs(dy) * (e.key === 'ArrowLeft' || e.key === 'ArrowRight' ? 3 : 0.5) + (e.key === 'ArrowUp' || e.key === 'ArrowDown' ? Math.abs(dx) * 2 : 0);
          if (dist < bd) { bd = dist; best = el; }
        });
        (best || items.slice(i + 1).concat(items).find((el) => !skip(el))).focus();
      }
    },

    fullscreen() {
      const d = document, el = d.documentElement;
      const isFull = d.fullscreenElement || d.webkitFullscreenElement;
      try {
        if (isFull) (d.exitFullscreen || d.webkitExitFullscreen).call(d);
        else {
          const p = (el.requestFullscreen || el.webkitRequestFullscreen).call(el);
          if (p && p.catch) p.catch(() => this.toast('La pantalla completa no està disponible aquí.'));
        }
      } catch (e) { this.toast('La pantalla completa no està disponible aquí.'); }
    },

    toast(msg, ms) {
      const t = U.$('#toast');
      t.textContent = msg;
      t.classList.add('on');
      clearTimeout(this._toastT);
      this._toastT = setTimeout(() => t.classList.remove('on'), ms || 2600);
    },

    /** Diàleg modal propi (alert/confirm no funcionen en alguns marcs aïllats). */
    modal(opts) {
      return new Promise((resolve) => {
        const ov = U.$('#overlay');
        const btns = (opts.buttons || [{ label: 'D\'acord', value: true, cls: 'primary' }]);
        const parentModal = opts.parent || this.currentName === 'parents' || /\bpin\b/.test(opts.cls || '');
        ov.innerHTML = '<div class="modal ' + (opts.cls || '') + (parentModal ? ' parent' : '') + '" role="dialog" aria-modal="true">' +
          (opts.title ? '<h2>' + opts.title + '</h2>' : '') + '<div class="modal-body">' + (opts.html || '') + '</div>' +
          '<div class="modal-btns">' + btns.map((b, i) => '<button class="btn ' + (b.cls || '') + '" data-i="' + i + '">' + b.label + '</button>').join('') + '</div></div>';
        ov.classList.add('on');
        const close = (v) => { this.modalValues = {}; U.$$('input, select, textarea', ov).forEach((i) => { if (i.id) this.modalValues[i.id] = i.value; }); ov.classList.remove('on'); ov.innerHTML = ''; this._modalKey = null; resolve(v); };
        U.$$('.modal-btns .btn', ov).forEach((b) => { b.onclick = () => { OM.sound.play('click'); const bt = btns[+b.dataset.i]; close(bt.value !== undefined ? bt.value : bt.label); }; });
        this._modalKey = (e) => {
          if (e.key === 'Escape' && opts.cancelValue !== undefined) { e.preventDefault(); close(opts.cancelValue); }
          if (e.key === 'Enter' && !(e.target && e.target.tagName === 'TEXTAREA')) { const p = btns.findIndex((b) => (b.cls || '').includes('primary')); if (p >= 0) { e.preventDefault(); close(btns[p].value); } }
        };
        if (opts.onOpen) opts.onOpen(ov);
        const first = ov.querySelector('input') || ov.querySelector('.btn.primary') || ov.querySelector('.btn');
        if (first) setTimeout(() => first.focus(), 50);
      });
    },
  };

  OM.ui = ui;
})();
