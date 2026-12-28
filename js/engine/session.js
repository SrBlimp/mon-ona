/* Sessions d'aprenentatge: activitats curtes (5-10 minuts) que generen exercicis un a un,
 * de manera que la dificultat s'ajusta en temps real després de cada resposta. */
(function () {
  'use strict';
  const OM = window.OM;
  const U = OM.util;
  const C = () => OM.curriculum;

  class Session {
    constructor(unit, opts) {
      opts = opts || {};
      this.unit = unit;
      this.kind = opts.kind || unit.kind;
      this.area = unit.area;
      this.i = 0;
      this.t0 = Date.now();
      this.res = { n: 0, first: 0, hints: 0, errors: 0, gaveUp: 0 };
      this.used = new Set();
      this.prevMode = null;
      this.sources = opts.sources || null;   // per a portes i reptes: unitats de les quals es barregen exercicis
      const lvl = unit.concept ? Math.max(OM.adaptive.difficulty(unit.concept, unit.area), unit.lvlMin || 1) : 1;
      this.length = opts.length || (this.kind === 'gate' ? 8 : lvl <= 2 ? 6 : lvl <= 3 ? 7 : 8);
      this.levelAtStart = lvl;
      if (this.kind === 'gate' && !this.sources) {
        const list = C().units(unit.area);
        const idx = list.indexOf(unit);
        this.sources = list.slice(0, idx).filter((u) => u.kind === 'lesson').slice(-6);
        if (!this.sources.length) this.sources = list.filter((u) => u.kind === 'lesson').slice(0, 3);
      }
      // v2.9: pla de varietat (laberints, bombolles...) perquè la parada no sigui sempre el mateix joc.
      this.plan = OM.variety && !opts.noVariety ? OM.variety.plan(unit, this.length) : null;
      this.seen = {}; this.usedSlot = {}; this.fail = {};
    }

    get done() { return this.i >= this.length; }

    /** Genera el següent exercici amb la dificultat actual del concepte. */
    next() {
      const src = this.sources ? U.pick(this.sources) : this.unit;
      // Algunes parades reprenen un concepte ja treballat amb més dificultat (lvlMin).
      const level = Math.max(OM.adaptive.difficulty(src.concept, src.area), src.lvlMin || 1);
      const ctx = { unit: src, concept: src.concept, area: src.area, level, used: this.used, prevMode: this.prevMode, index: this.i, session: this.kind };
      const gen = OM.gen[src.gen];
      let ex;
      try { ex = gen(ctx); } catch (e) { console.error('Generador', src.gen, e); ex = null; }
      if (!ex) { ex = OM.gen[src.gen](ctx); }
      this.prevMode = ctx.prevMode;
      const tag = (e, u, lv) => { e.concept = u.concept; e.area = u.area; e.level = lv; e.srcUnit = u.id; return e; };
      tag(ex, src, level);
      // Varietat (v2.16): cap tipus de joc més de dues vegades per partida (el laberint, una).
      const slot = this.plan ? this.plan[this.i] : 'base';
      if (slot !== 'base' || (this.plan && this.i > 0 && this.over(ex))) {
        let v = null, got = null;
        if (slot === 'var' && !this.seen[OM.variety.sig(ex)]) v = ex;   // el generador ja ha donat un joc nou
        const order = slot === 'base' || slot === 'var' ? this.slotOrder() : [slot];
        for (const s of order) {
          if (v) break;
          const r = this.variant(ex, s, { ctx, gen, src, level, tag });
          if (r && (order.length === 1 || !this.over(r))) { v = r; got = s; } else this.fail[s] = (this.fail[s] || 0) + 1;
        }
        // v2.19: als mons de camí propi, si cap variant no serveix i el joc ja ha sortit prou, se'n demana un altre al generador.
        for (let t = 0; !v && t < 12 && this.over(ex) && (C().worlds[src.area].path || this.onlySources); t++) {
          const u2 = this.sources ? U.pick(this.sources) : src, lv2 = Math.max(OM.adaptive.difficulty(u2.concept, u2.area), u2.lvlMin || 1);
          const e2 = tag(OM.gen[u2.gen](Object.assign({}, ctx, { unit: u2, concept: u2.concept, area: u2.area, level: lv2 })), u2, lv2);
          if (!this.over(e2)) v = e2;
        }
        if (v) ex = v;
        if (got) this.usedSlot[got] = (this.usedSlot[got] || 0) + 1;
      }
      if (OM.variety) { const k = OM.variety.sig(ex); this.seen[k] = (this.seen[k] || 0) + 1; }
      this.i++;
      return ex;
    }

    /** Aquest tipus de joc ja ha sortit prou vegades en aquesta partida? */
    over(ex) { const k = OM.variety.sig(ex); return (this.seen[k] || 0) >= (k === 'maze' ? 1 : 2); }

    /** Ordre en què es proven les altres maneres de jugar: primer les menys fetes i les que no han fallat. */
    slotOrder() {
      const p = U.shuffle(OM.variety.pool(this.unit));
      const use = (s) => (this.usedSlot[s] || 0) * 2 + Math.min(this.fail[s] || 0, 3) * 3;
      return p.sort((a, b) => use(a) - use(b));
    }

    /** Intenta fer l'exercici d'una altra manera (slot); retorna l'exercici nou o null. */
    variant(ex, slot, o) {
      const V = OM.variety;
      let v = V.apply(ex, slot);
      for (let t = 0; !v && t < 2 && V.canTry(ex, slot); t++) {
        let ex2 = null;
        try { ex2 = o.gen(Object.assign({}, o.ctx, { prevMode: this.prevMode })); } catch (e) { ex2 = null; }
        if (!ex2) break;
        o.tag(ex2, o.src, o.level);
        v = V.apply(ex2, slot);
      }
      if (v) return v;
      // Parades germanes: un exercici d'una altra parada del mateix tema i curs (MIX a variety.js) o del mateix món i curs,
      // d'un tipus de joc que encara no ha sortit prou. Cada exercici es registra al concepte de la seva parada.
      if (slot === 'sib' || slot === 'maze') {
        for (let t = 0; t < (slot === 'sib' ? 8 : 1); t++) {
          const sib = V.sibling(o.src, t < 3 && V.MIX[o.src.id] && slot === 'sib' ? 'mix' : slot, ex.kind);
          if (!sib || !OM.gen[sib.gen]) break;
          const lv2 = Math.max(OM.adaptive.difficulty(sib.concept, sib.area), sib.lvlMin || 1);
          let ex3 = null;
          try { ex3 = OM.gen[sib.gen]({ unit: sib, concept: sib.concept, area: sib.area, level: lv2, used: this.used, prevMode: null, index: this.i }); } catch (e) { ex3 = null; }
          if (!ex3) continue;
          o.tag(ex3, sib, lv2);
          if (slot === 'maze') return V.apply(ex3, 'maze') || (ex3.kind !== ex.kind && !this.over(ex3) ? ex3 : null);
          if (ex3.kind !== ex.kind && !this.over(ex3)) return ex3;
          // Si aquest joc ja ha sortit prou, el mateix exercici germà fet d'una altra manera.
          for (const s2 of ['gap', 'tf', 'alt']) { const w = V.apply(ex3, s2); if (w && !this.over(w)) return w; }
        }
      }
      return null;
    }

    /** Registra el resultat d'un exercici al motor adaptatiu i a la repetició espaiada. */
    record(ex, o) {
      this.res.n++;
      if (!o.errors && !o.hints && !o.gaveUp) this.res.first++;
      this.res.hints += o.hints || 0;
      this.res.errors += o.errors || 0;
      if (o.gaveUp) this.res.gaveUp++;
      // v2.29: amb «Ajuda'm a llegir» compta com a fet a la primera (estrelles), però per al nivell és com una pista: no puja fins que en sap sol.
      const r = OM.adaptive.record(ex.concept, o.aided ? Object.assign({}, o, { hints: o.errors ? o.hints : Math.max(1, o.hints || 0) }) : o);
      // Claus de repàs: només cadenes. Els exercicis «sort», «peek»... fan servir `items` per a objectes del component
      // (fitxes per classificar); abans es desaven com a «[object Object]» (corregit a la v2.0.4).
      const items = (Array.isArray(ex.items) ? ex.items : (ex.item ? [ex.item] : [])).filter((k) => typeof k === 'string' && k);
      items.forEach((k) => OM.adaptive.srsRecord(k, r.s));
      OM.store.storage.save(OM.store.state);
      return r;
    }

    finish(extra) {
      const dur = Date.now() - this.t0;
      return OM.rewards.finish(Object.assign({
        unit: this.unit.id.startsWith('daily') ? null : this.unit, area: this.area, kind: this.kind, concept: this.unit.concept,
        n: this.res.n, first: this.res.first, hints: this.res.hints, errors: this.res.errors, dur, level: this.levelAtStart,
      }, extra || {}));
    }
  }

  /** Repte diari opcional: tres exercicis de cada món segons les recomanacions. */
  function dailyUnit() {
    const sources = [];
    C().areas().forEach((a) => {   // v2.2: només els mons del curs
      // v2.18: d'un món de camí propi (l'àbac), només les lliçons ja fetes: les noves s'han d'aprendre primer amb el tutor.
      const lessons = C().available(a).filter((u) => u.kind === 'lesson' && (!C().worlds[a].path || C().unitProgress(u).plays));
      if (lessons.length) sources.push(...U.sample(lessons, Math.min(a === 'logic' ? 1 : 2, lessons.length)));
    });
    return { unit: { id: 'daily', area: 'play', kind: 'daily', title: 'Repte del dia', icon: '🎁', concept: '' }, sources };
  }

  OM.Session = Session;
  OM.dailyUnit = dailyUnit;
})();
