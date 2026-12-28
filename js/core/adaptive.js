/* Motor d'aprenentatge adaptatiu local (sense serveis externs).
 *
 * Per a cada concepte es manté:
 *   p      → estimació de domini (0..1), mitjana mòbil exponencial de la puntuació de cada exercici.
 *   level  → nivell de dificultat actual (1..5) amb què es generen els exercicis.
 *   recent → últimes puntuacions (1 = encert al primer intent, 0,6 = amb una pista, 0,3 = amb més ajuda).
 * Puja de nivell amb encerts sostinguts al primer intent; baixa temporalment amb errors reiterats.
 * Per al vocabulari (anglès, lletres, paraules) s'utilitza repetició espaiada tipus Leitner. */
(function () {
  'use strict';
  const OM = window.OM;
  const U = OM.util;

  const LEITNER_DAYS = [0, 1, 2, 4, 7, 14, 30, 60];
  const MAX_LEVEL = 5;

  const A = {
    LEITNER_DAYS,

    get(id) {
      const m = OM.store.state.mastery;
      if (!m[id]) m[id] = { p: 0.15, level: 1, n: 0, first: 0, hinted: 0, fails: 0, recent: [], atLevel: 0, peak: 1, lastSeen: 0, needs: false, ups: 0, downs: 0 };
      return m[id];
    },

    /** Dificultat efectiva amb què s'ha de generar un exercici del concepte. */
    difficulty(id, area) {
      const m = A.get(id);
      // v2.3: l'ajust manual ±2 per àrea s'ha retirat: els pares trien el curs de cada món i el nivell s'adapta sol.
      // Els valors antics es conserven a settings.areaOffset (no es perden), però ja no s'apliquen.
      return U.clamp(m.level, 1, MAX_LEVEL);
    },

    /** Puntuació d'un exercici a partir de com s'ha resolt. */
    score(o) {
      if (o.gaveUp) return 0;
      const help = (o.errors || 0) + (o.hints || 0);
      if (help === 0) return 1;
      if (help === 1) return 0.6;
      return 0.3;
    },

    /** Registra el resultat d'un exercici. Retorna {s, levelChange}. */
    record(id, o) {
      const m = A.get(id);
      const s = A.score(o);
      m.n++;
      if (s === 1) m.first++; else if (s > 0) m.hinted++; else m.fails++;
      // Aprenentatge més ràpid al principi, més estable després.
      const alpha = Math.max(0.1, 0.35 / Math.sqrt(1 + m.n / 4));
      m.p = U.clamp(m.p + alpha * (s - m.p), 0, 1);
      m.recent.push(s);
      if (m.recent.length > 12) m.recent.shift();
      m.atLevel++;
      m.lastSeen = Date.now();
      let change = 0;
      const last = (k) => m.recent.slice(-k);
      const avg = (a) => a.reduce((x, y) => x + y, 0) / (a.length || 1);
      if (m.atLevel >= 4 && avg(last(5)) >= 0.88 && m.level < MAX_LEVEL && !o.aided) {   // amb «Ajuda'm a llegir» no es puja
        m.level++; m.atLevel = 0; m.ups++; change = 1;
        m.peak = Math.max(m.peak, m.level);
      } else if (m.atLevel >= 3 && last(3).length === 3 && last(3).every((x) => x <= 0.3) && m.level > 1) {
        m.level--; m.atLevel = 0; m.downs++; change = -1;
      }
      m.needs = (m.n >= 6 && m.p < 0.5) || last(4).filter((x) => x <= 0.3).length >= 3;
      return { s, change };
    },

    /** Estat llegible d'un concepte per al panell de pares. */
    status(id) {
      const m = OM.store.state.mastery[id];
      if (!m || m.n === 0) return 'nou';
      if (m.needs) return 'reforçar';
      if (m.p >= 0.8 && m.level >= 3 && m.n >= 8) return 'assolit';
      return 'aprenent';
    },

    /* ---------------- Repetició espaiada (Leitner) ---------------- */
    srs(key) {
      const s = OM.store.state.srs;
      if (!s[key]) s[key] = { box: 0, due: 0, seen: 0, ok: 0 };
      return s[key];
    },
    srsRecord(key, s) {
      if (typeof key !== 'string' || !key) return;   // defensa: mai una clau que no sigui text
      const it = A.srs(key);
      const today = U.dayNumber();
      it.seen++;
      if (s >= 1) { it.ok++; it.box = Math.min(LEITNER_DAYS.length - 1, it.box + 1); }
      else if (s >= 0.6) { it.box = Math.max(1, it.box); }
      else { it.box = 1; }
      it.due = today + LEITNER_DAYS[it.box];
      it.last = Date.now();
    },
    dueCount(prefix) {
      const today = U.dayNumber();
      return Object.entries(OM.store.state.srs).filter(([k, v]) => (!prefix || k.startsWith(prefix)) && v.seen > 0 && v.due <= today).length;
    },

    /** Tria n elements d'un conjunt combinant repassos pendents, elements nous i elements en aprenentatge. */
    pickItems(pool, keyFn, n, opts) {
      opts = opts || {};
      const srs = OM.store.state.srs;
      const today = U.dayNumber();
      let due = [];
      const fresh = [], learning = [], known = [];
      pool.forEach((it) => {
        const r = srs[keyFn(it)];
        if (!r || r.seen === 0) fresh.push(it);
        else if (r.due <= today) due.push({ it, over: today - r.due, box: r.box });
        else if (r.box <= 2) learning.push(it);
        else known.push(it);
      });
      due = U.shuffle(due).sort((a, b) => b.over - a.over || a.box - b.box);
      const out = [];
      const add = (x) => { if (out.length < n && !out.includes(x)) out.push(x); };
      const maxDue = Math.ceil(n * (opts.reviewShare == null ? 0.5 : opts.reviewShare));
      due.slice(0, maxDue).forEach((d) => add(d.it));
      const maxNew = opts.newMax == null ? Math.ceil(n * 0.5) : opts.newMax;
      // Els elements nous s'introdueixen en l'ordre del currículum (de més fàcil a més difícil).
      fresh.slice(0, maxNew).forEach(add);
      due.forEach((d) => add(d.it));
      U.shuffle(learning).forEach(add);
      U.shuffle(fresh).forEach(add);
      U.shuffle(known).forEach(add);
      return U.shuffle(out);
    },

    /** Nivell global orientatiu d'una àrea (mitjana del nivell dels conceptes treballats). */
    areaLevel(area) {
      const ms = Object.entries(OM.store.state.mastery).filter(([k, v]) => k.startsWith(area + '.') && v.n > 0);
      if (!ms.length) return 1;
      return ms.reduce((a, [, v]) => a + v.level, 0) / ms.length;
    },
    areaMastery(area) {
      const ms = Object.entries(OM.store.state.mastery).filter(([k, v]) => k.startsWith(area + '.') && v.n > 0);
      if (!ms.length) return 0;
      return ms.reduce((a, [, v]) => a + v.p, 0) / ms.length;
    },

    /** Recomanacions: prioritza conceptes a reforçar, repassos pendents i la següent unitat nova. */
    recommend(limit) {
      const C = OM.curriculum;
      const out = [];
      OM.curriculum.areas().forEach((area) => {
        const units = C.available(area);
        if (!units.length) return;
        const weak = units.filter((u) => u.concept && OM.store.state.mastery[u.concept] && OM.store.state.mastery[u.concept].needs);
        weak.forEach((u) => out.push({ area, unit: u, score: 3, reason: 'Cal reforçar-ho' }));
        // v2.2: la parada nova que es proposa és la del curs de l'infant (no la de repàs del curs anterior).
        const nu = C.nextUnit(area), next = nu && !C.unitProgress(nu).plays ? nu : null;
        if (next) out.push({ area, unit: next, score: 2, reason: 'Activitat nova' });
        const played = units.filter((u) => u.concept && C.unitProgress(u).plays && OM.store.state.mastery[u.concept]);
        played.sort((a, b) => (OM.store.state.mastery[a.concept].lastSeen || 0) - (OM.store.state.mastery[b.concept].lastSeen || 0));
        if (played[0]) out.push({ area, unit: played[0], score: 1, reason: 'Repàs per consolidar' });
      });
      // Una per àrea primer, per mantenir l'equilibri entre assignatures.
      out.sort((a, b) => b.score - a.score);
      const seen = new Set(), res = [];
      out.forEach((r) => { if (!seen.has(r.area)) { seen.add(r.area); res.push(r); } });
      out.forEach((r) => { if (!res.includes(r) && res.length < (limit || 6)) res.push(r); });
      return res.slice(0, limit || 6);
    },
  };

  OM.adaptive = A;
})();
