/* Fusió de dos estats del mateix infant (v2.10.1).
 * Quan un infant juga en dos dispositius (o navegadors), cadascun té la seva còpia. Abans de pujar al núvol,
 * si el núvol ha canviat des de l'última sincronització d'aquest dispositiu, es fusionen les dues còpies
 * en lloc de trepitjar-ne una: no es perd mai cap activitat.
 *
 * merge(base, a, b): `a` = còpia local, `b` = còpia del núvol, `base` = l'estat de l'última sincronització
 * d'aquest dispositiu (l'avantpassat comú). Amb base, la fusió és a tres bandes i exacta:
 *   - comptadors (temps, activitats, estrelles, monedes, partides...): base + (a − base) + (b − base);
 *   - historial: unió de les activitats (sense repetir-ne cap);
 *   - dies, medalles, adhesius, objectes: unió;
 *   - objectes de la casa: tots els de les dues bandes (v2.29);
 *   - la resta (configuració, mascota, parets...): es queda el valor que ha canviat respecte de la base.
 * Sense base (primera sincronització amb aquesta versió) es fa el màxim de cada comptador: mai no es compta
 * dues vegades, i si els dies jugats són diferents (el cas habitual) el resultat també és exacte.
 * La fusió és idempotent: merge(base, a, b) amb a = base dona b. */
(function () {
  'use strict';
  const OM = window.OM;
  const U = OM.util;

  const isObj = (o) => o != null && typeof o === 'object' && !Array.isArray(o);
  const num = (x) => (typeof x === 'number' && isFinite(x) ? x : 0);

  /** JSON amb les claus ordenades (Postgres/jsonb reordena les claus). */
  function stable(v) {
    if (Array.isArray(v)) return '[' + v.map(stable).join(',') + ']';
    if (isObj(v)) return '{' + Object.keys(v).sort().filter((k) => v[k] !== undefined).map((k) => JSON.stringify(k) + ':' + stable(v[k])).join(',') + '}';
    return JSON.stringify(v === undefined ? null : v);
  }
  const eq = (x, y) => stable(x) === stable(y);

  /** Últim instant d'activitat d'un estat (per decidir quina còpia és més nova quan no hi ha base). */
  function lastT(s) {
    const h = (s && s.history) || [];
    return h.length ? num(h[h.length - 1].t) : 0;
  }

  /** Objectes de la casa: no es perd cap dels que té una banda o l'altra. No tenen identificador propi i n'hi pot haver de repetits:
   *  s'aparellen per tipus i ordre. Els que ja eren a la base (o, sense base, a totes dues bandes) són el mateix objecte;
   *  la resta són nous de cada banda. Primer els de `b` (el núvol) i després els nous d'`a`: si cada dispositiu hi posés primer
   *  els seus, l'ordre no coincidiria mai i es pujaria la còpia sense parar. */
  function mergeItems(a, b, z, hasBase, pick) {
    const byId = (l) => { const m = new Map(); l.forEach((it) => { if (!m.has(it.id)) m.set(it.id, []); m.get(it.id).push(it); }); return m; };
    const ma = byId(a), mb = byId(b), mz = byId(z), of = (m, id) => m.get(id) || [];
    // Quants del mateix tipus són el mateix objecte a totes dues bandes. La criatura del mateix ou, nascuda a tots dos llocs, només és una.
    const same = (id) => (hasBase ? Math.max(of(mz, id).length, /^crea-/.test(id) ? 1 : 0) : Infinity);
    /** Passa per la llista amb el número d'ordre de cada objecte dins del seu tipus. */
    const each = (l, fn) => { const n = new Map(); l.forEach((it) => { const k = n.get(it.id) || 0; n.set(it.id, k + 1); fn(it, k); }); };
    const out = [];
    each(b, (it, k) => { const x = of(ma, it.id)[k]; out.push(x && k < same(it.id) ? pick(x, it, of(mz, it.id)[k], hasBase) : U.clone(it)); });
    each(a, (it, k) => { if (k >= Math.min(of(mb, it.id).length, same(it.id))) out.push(U.clone(it)); });
    return out;
  }

  function merge(base, a, b) {
    if (!b) return U.clone(a);
    if (!a) return U.clone(b);
    // Les dues còpies ja són iguals (p. ex. una pujada que va arribar però de la qual no es va rebre la resposta):
    // no s'ha de sumar res dues vegades.
    if (eq(a, b)) return U.clone(a);
    // v2.27: si en una banda s'ha restablert, restaurat o importat el progrés, aquella còpia mana. Fusionar-les tornaria el que s'havia esborrat.
    const ea = num(a.epoch), eb = num(b.epoch);
    if (ea !== eb) return Object.assign(U.clone(ea > eb ? a : b), { cloud: U.clone(a.cloud) });
    const o = base || null;
    const newer = lastT(b) > lastT(a) ? b : a;

    /** Comptador: suma dels increments de cada banda (o el màxim sense base). */
    const cnt = (x, y, z) => (o ? Math.max(0, num(x) + num(y) - num(z)) : Math.max(num(x), num(y)));
    /** Valor qualsevol: el que ha canviat respecte de la base (si han canviat tots dos, el local). */
    const pick = (x, y, z, hasZ) => {
      if (x === undefined) return U.clone(y);
      if (y === undefined) return U.clone(x);
      if (hasZ) return eq(x, z) ? U.clone(y) : U.clone(x);
      return U.clone(newer === b ? y : x);
    };
    /** Objecte clau → valor, fusionat clau a clau amb `fn(x, y, z, hasZ)`. */
    const map = (x, y, z, fn) => {
      x = isObj(x) ? x : {}; y = isObj(y) ? y : {};
      const hasZ = !!o;
      z = isObj(z) ? z : {};
      const out = {};
      new Set([...Object.keys(x), ...Object.keys(y)]).forEach((k) => {
        if (!(k in y)) { out[k] = U.clone(x[k]); return; }
        if (!(k in x)) { out[k] = U.clone(y[k]); return; }
        out[k] = fn(x[k], y[k], z[k], hasZ && k in z);
      });
      return out;
    };
    /** Conflicte entre dos registres (dominis, repàs): si només n'ha canviat un, aquest; si no, el més recent. */
    const rec = (better) => (x, y, z, hasZ) => {
      if (hasZ && eq(x, z)) return U.clone(y);
      if (hasZ && eq(y, z)) return U.clone(x);
      return U.clone(better(x, y) ? x : y);
    };
    const firstT = (x, y) => Math.min(num(x) || Infinity, num(y) || Infinity) === Infinity ? (x || y) : Math.min(num(x) || Infinity, num(y) || Infinity);

    const ob = o || {};
    const out = {};
    // Claus desconegudes o noves: el valor que ha canviat.
    new Set([...Object.keys(a), ...Object.keys(b)]).forEach((k) => { out[k] = pick(a[k], b[k], ob[k], !!o && k in ob); });

    out.schemaVersion = a.schemaVersion;
    out.appVersion = a.appVersion;
    out.createdAt = Math.min(num(a.createdAt) || Date.now(), num(b.createdAt) || Date.now());
    out.updatedAt = Math.max(num(a.updatedAt), num(b.updatedAt));
    out.cloud = U.clone(a.cloud);
    out.profile = map(a.profile, b.profile, ob.profile, pick);
    out.settings = map(a.settings, b.settings, ob.settings, pick);
    // v2.28: valors per món (curs, on comença el camí i proves superades): món a món, perquè dos dispositius en poden canviar de diferents.
    ['areaGrade', 'startAt', 'placeTop'].forEach((k) => {
      const x = (a.settings || {})[k] || {}, y = (b.settings || {})[k] || {}, z = (ob.settings || {})[k] || {}, r = {};
      new Set([...Object.keys(x), ...Object.keys(y)]).forEach((w) => {
        const v = o ? (eq(x[w], z[w]) ? y[w] : x[w]) : pick(x[w], y[w]);   // amb base, també es respecta el que una banda ha tret
        if (v !== undefined) r[w] = v;
      });
      out.settings[k] = r;
    });

    // Progrés de cada parada: partides sumades, estrelles i data màximes.
    out.progress = map(a.progress, b.progress, ob.progress, (pa, pb, pz) => map(pa, pb, pz, (x, y, z) => {
      if (eq(x, y)) return U.clone(x);
      z = z || { stars: 0, best: 0, plays: 0 };
      const r = Object.assign({}, x, y);
      r.plays = cnt(x.plays, y.plays, o ? z.plays : 0);
      r.stars = Math.max(num(x.stars), num(y.stars));
      r.best = Math.max(num(x.best), num(y.best));
      r.last = Math.max(num(x.last), num(y.last)) || undefined;
      if (r.last === undefined) delete r.last;
      return r;
    }));
    out.mastery = map(a.mastery, b.mastery, ob.mastery, rec((x, y) => num(x.lastSeen) > num(y.lastSeen) || (num(x.lastSeen) === num(y.lastSeen) && num(x.n) >= num(y.n))));
    out.srs = map(a.srs, b.srs, ob.srs, rec((x, y) => num(x.seen) >= num(y.seen)));
    out.wallet = {};
    if (eq(a.wallet, b.wallet)) out.wallet = U.clone(a.wallet);
    else new Set([...Object.keys(a.wallet || {}), ...Object.keys(b.wallet || {})]).forEach((k) => {
      out.wallet[k] = cnt((a.wallet || {})[k], (b.wallet || {})[k], (ob.wallet || {})[k]);
    });
    out.medals = map(a.medals, b.medals, null, firstT);
    out.stickers = map(a.stickers, b.stickers, null, firstT);
    // v2.12: àlbum i adhesius màgics (unió) i cofres (comptadors).
    out.album = map(a.album, b.album, null, firstT);
    out.magic = map(a.magic, b.magic, null, firstT);
    const xa = a.chest || {}, xb = b.chest || {}, xz = ob.chest || {};
    out.chest = {};
    ['n', 'pending', 'opened'].forEach((k) => { out.chest[k] = cnt(xa[k], xb[k], xz[k]); });
    // v2.13: constel·lacions, dies i setmanes del repte del dia, reptes de la setmana i cartes (unió); criatures nascudes (unió).
    ['sky', 'dailyLog', 'weeks', 'weekly', 'cards'].forEach((k) => { out[k] = map(a[k], b[k], null, firstT); });
    if (a.egg || b.egg) out.egg = Object.assign(U.clone(out.egg || {}), { hatched: map((a.egg || {}).hatched, (b.egg || {}).hatched, null, firstT) });
    // Premis pactats: per identificador; si tots dos els han tocat, el més avançat (aconseguit/lliurat).
    if (Array.isArray(a.goals) || Array.isArray(b.goals)) {
      const gm = {};
      [...(b.goals || []), ...(a.goals || [])].forEach((g) => { const o = gm[g.id]; gm[g.id] = !o ? U.clone(g) : Object.assign(U.clone(o), U.clone(g), { reached: o.reached || g.reached || 0, given: o.given || g.given || 0 }); });
      const zIds = new Set((ob.goals || []).map((g) => g.id));
      const aIds = new Set((a.goals || []).map((g) => g.id)), bIds = new Set((b.goals || []).map((g) => g.id));
      // Un premi que existia a la base i un dispositiu ha esborrat, queda esborrat.
      out.goals = Object.values(gm).filter((g) => !(o && zIds.has(g.id) && (!aIds.has(g.id) || !bIds.has(g.id))));
    }

    const ia = a.inventory || {}, ib = b.inventory || {}, iz = ob.inventory || {};
    out.inventory = map(ia, ib, iz, pick);
    out.inventory.owned = [...new Set([...(ib.owned || []), ...(ia.owned || [])])];   // primer el núvol, com els objectes de la casa
    // v2.29: la casa, peça a peça. Abans es quedava sencera la d'una banda, i el que s'havia comprat a l'altra es pagava i desapareixia.
    if (isObj(ia.house) && isObj(ib.house)) {
      const ha = ia.house, hb = ib.house, hz = iz.house || {};
      out.inventory.house = map(ha, hb, hz, pick);
      out.inventory.house.rooms = map(ha.rooms, hb.rooms, hz.rooms, pick);
      out.inventory.house.items = mergeItems(ha.items || [], hb.items || [], hz.items || [], !!o, pick);
    }
    if (out.inventory.pet && (ia.pet || ib.pet)) out.inventory.pet.grown = Math.max(num((ia.pet || {}).grown), num((ib.pet || {}).grown));

    // Historial: unió de les activitats, en ordre de temps.
    const seen = new Set();
    out.history = [...(a.history || []), ...(b.history || [])]
      .filter((h) => { const k = num(h.t) + '|' + h.unit + '|' + h.kind + '|' + h.n + '|' + h.first; if (seen.has(k)) return false; seen.add(k); return true; })
      .sort((x, y) => num(x.t) - num(y.t));
    if (out.history.length > 4000) out.history = out.history.slice(-4000);

    // Temps i activitats de cada dia.
    const da = (a.stats && a.stats.daily) || {}, db = (b.stats && b.stats.daily) || {}, dz = (ob.stats && ob.stats.daily) || {};
    out.stats = Object.assign({}, U.clone(b.stats || {}), U.clone(a.stats || {}));
    out.stats.daily = map(da, db, dz, (x, y, z) => {
      if (eq(x, y)) return U.clone(x);
      z = z || {};
      const r = {};
      new Set([...Object.keys(x), ...Object.keys(y)]).forEach((k) => {
        if (k === 'ms') {
          const mx = x.ms || {}, my = y.ms || {}, mz = z.ms || {};
          r.ms = {};
          new Set([...Object.keys(mx), ...Object.keys(my)]).forEach((ar) => { r.ms[ar] = cnt(mx[ar], my[ar], mz[ar]); });
        } else r[k] = cnt(x[k], y[k], z[k]);
      });
      return r;
    });

    // Repte del dia.
    const ca = a.daily || {}, cb = b.daily || {};
    out.daily = ca.date === cb.date ? { date: ca.date || '', done: !!(ca.done || cb.done) } : U.clone((ca.date || '') > (cb.date || '') ? ca : cb);

    const ma = a.meta || {}, mb = b.meta || {}, mz = ob.meta || {};
    out.meta = Object.assign({}, U.clone(mb), U.clone(ma));
    out.meta.sessions = cnt(ma.sessions, mb.sessions, mz.sessions);
    out.meta.lastSession = Math.max(num(ma.lastSession), num(mb.lastSession));
    out.meta.lastExport = Math.max(num(ma.lastExport), num(mb.lastExport));
    out.meta.okTold = Math.max(num(ma.okTold), num(mb.okTold));
    out.meta.days = [...new Set([...(ma.days || []), ...(mb.days || [])])].sort();
    out.meta.up = map(ma.up, mb.up, null, (x, y) => Math.max(num(x), num(y)));
    if (out.meta.days.length > 800) out.meta.days = out.meta.days.slice(-800);
    return out;
  }

  OM.merge = merge;
  OM.merge.equal = eq;
})();
