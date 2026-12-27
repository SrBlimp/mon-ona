/* Estat de l'aplicació en memòria + desament automàtic a través del StorageManager. */
(function () {
  'use strict';
  const OM = window.OM;
  const U = OM.util;

  const store = {
    state: null,
    storage: null,
    loadInfo: null,

    async init() {
      this.storage = new OM.StorageManager();
      await this.storage.init();
      this.loadInfo = await this.storage.load();
      this.state = this.loadInfo.state;
      const m = this.state.meta;
      m.sessions++;
      m.lastSession = Date.now();
      this.markDay();
      await this.storage.saveNow(this.state, 'inici');
      // Instantània periòdica (com a molt una cada 6 hores d'ús).
      if (!m.lastSnapshot || Date.now() - m.lastSnapshot > 6 * 3600e3) await this.snapshot('automàtica');
      // Desament síncron en sortir: IndexedDB pot no acabar quan es tanca la pestanya.
      const bye = () => { const st = this.readOnly ? this._real : this.state; if (st) this.storage.saveSync(st); };
      window.addEventListener('pagehide', bye);
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'hidden') { bye(); this.storage.saveNow(this.readOnly ? this._real : this.state, 'amagada'); }
      });
      return this.state;
    },

    /** Aplica un canvi a l'estat i el desa. opts.now = desa immediatament (fi d'activitat, compres...). */
    change(fn, opts) {
      opts = opts || {};
      if (this.readOnly) return Promise.resolve(false);   // mode consulta: no es modifica res
      fn(this.state);
      OM.bus.emit('state', this.state);
      if (opts.now) return this.storage.saveNow(this.state, opts.reason || 'canvi');
      this.storage.save(this.state);
      return Promise.resolve(true);
    },

    async snapshot(reason) {
      this.state.meta.lastSnapshot = Date.now();
      const saved = await this.storage.snapshot(this.state, reason);
      this.storage.save(this.state);
      return saved;
    },

    /** `unsaved()`: es pregunta si es continua quan la instantània d'abans no s'ha pogut desar. Retorna false si no s'ha substituït res. */
    async replace(newState, reason, unsaved) {
      if (this.readOnly) this.endView();   // mai substituir l'estat mentre es consulta un altre infant
      const saved = await this.storage.snapshot(this.state, 'abans de ' + (reason || 'substituir'));
      if (!saved && unsaved && !await unsaved()) return false;
      // Restablir, restaurar o importar mana sobre el núvol i els altres dispositius: no es fusiona com si fos una partida més (`epoch`, js/core/merge.js).
      if (/^(importació|restauració|restabliment)$/.test(reason || '')) {
        if (newState.cloud) { delete newState.cloud.baseAt; delete newState.cloud.sentAt; }
        newState.epoch = Math.max(Date.now(), (this.state.epoch || 0) + 1);
      }
      this.state = newState;
      await this.storage.saveNow(this.state, reason || 'substitució');
      OM.bus.emit('state', this.state);
      OM.bus.emit('replaced', this.state);
      return true;
    },

    /** Mode consulta: mostra el progrés d'un altre infant sense desar res (panell de pares). */
    view(otherState, label) {
      if (!this.readOnly) this._real = this.state;
      this.state = otherState;
      this.readOnly = true;
      this.viewLabel = label || '';
      OM.bus.emit('state', this.state);
    },
    endView() {
      if (!this.readOnly) return;
      this.state = this._real;
      this._real = null;
      this.readOnly = false;
      this.viewLabel = '';
      OM.bus.emit('state', this.state);
    },

    markDay() {
      const k = U.dayKey();
      const days = this.state.meta.days;
      if (days[days.length - 1] !== k) { days.push(k); if (days.length > 800) days.splice(0, days.length - 800); }
    },

    day(k) {
      k = k || U.dayKey();
      const d = this.state.stats.daily;
      if (!d[k]) d[k] = { ms: { en: 0, math: 0, read: 0, logic: 0, feel: 0, sci: 0, soc: 0, robot: 0, art: 0, abac: 0, play: 0 }, acts: 0, ex: 0, first: 0, hints: 0, errors: 0 };
      return d[k];
    },

    addTime(area, ms) {
      if (!ms || ms < 0 || this.readOnly) return;
      ms = Math.min(ms, 15 * 60e3); // protegeix contra pestanyes oblidades
      const d = this.day();
      d.ms[area] = (d.ms[area] || 0) + ms;
      this.storage.save(this.state);
    },

    todayMs() {
      const d = this.state.stats.daily[U.dayKey()];
      if (!d) return 0;
      return Object.values(d.ms).reduce((a, b) => a + b, 0);
    },

    get name() { return (this.state && this.state.profile.name) || 'Ona'; },
  };

  OM.store = store;
})();
