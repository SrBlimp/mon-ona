/* v2.22: prova de nivell, pràctica fora del camí i informe per parades, per a tots els mons.
 *  - Trams d'un món (`groups`): a l'àbac (camí propi), les etapes fins a cada porta; a la resta, les parades del curs partides en trams.
 *  - Prova de nivell (`placement`): dos exercicis de les dues últimes lliçons de cada tram, des del primer que encara no s'ha acabat. Cada tram
 *    superat obre el següent. (v2.28) Un error o una pista a cada tram es perdona: surt un altre exercici de la mateixa lliçó; al segon, s'acaba.
 *    Només obre parades (`settings.startAt[món]`): no marca res com a jugat. Si se superen tots els trams, es proposa als pares el curs següent.
 *  - Pràctica (`practice`): sis exercicis barrejats de lliçons ja jugades (totes, les que més costen o les d'un tram). No obre ni tanca res.
 *  - Informe (`report`): una fila per parada amb el que ja es desa a `progress`, `history` i `mastery`. No demana cap dada nova. */
(function () {
  'use strict';
  const OM = window.OM;
  const U = OM.util;
  const C = () => OM.curriculum;
  const T = (c, e) => OM.L(c, e);
  // Els informes d'altres comptes arriben del núvol tal com són: només nombres (mai text que pugui acabar a l'HTML).
  const num = (x) => { const n = Number(x); return isFinite(n) && n > 0 ? n : 0; };
  const ZERO = () => ({ sess: 0, n: 0, first: 0, hints: 0, errors: 0, dur: 0, last: 0 });
  const isLesson = (u) => u.kind === 'lesson' && !!OM.gen[u.gen];
  const played = (u) => C().unitProgress(u).plays > 0;
  const bare = (name) => String(name || '').replace(/^\S+\s/, '');   // nom d'un tram sense l'emoji del davant

  const P = OM.practice = {
    /** Trams del món que es veu ara: [{ i, name, units, lessons }]. */
    groups(area) {
      const w = C().worlds[area], out = [];
      if (w.path) {
        let cur = { units: [] };
        w.units.forEach((u) => { cur.units.push(u); if (u.kind === 'gate') { out.push(cur); cur = { units: [] }; } });
        if (cur.units.length) out.push(cur);
        out.forEach((g, i) => { g.name = (C().REGIONS[area] || [])[i + 2] || 'Etapa ' + (i + 1); });
      } else {
        // Parades del curs del món, partides en trams d'unes quatre lliçons (entre 2 i 7 trams).
        const gi = C().gradeIdx(area), reg = C().units(area).filter((u) => u.gi === gi), n = reg.filter(isLesson).length;
        const k = U.clamp(Math.round(n / 4), 2, 7), per = Math.ceil(n / k);
        let cur = { units: [] }, c = 0;
        reg.forEach((u) => { if (isLesson(u) && c === per && out.length < k - 1) { out.push(cur); cur = { units: [] }; c = 0; } cur.units.push(u); if (isLesson(u)) c++; });
        if (cur.units.length) out.push(cur);
        out.forEach((g) => { const u = g.units.find(isLesson) || g.units[0]; g.name = u.icon + ' ' + u.title; });   // el nom de la primera lliçó
      }
      const off = OM.store.state.settings.disabled;   // parades desactivades pels pares
      return out.map((g, i) => Object.assign(g, { no: i + 1, lessons: g.units.filter((u) => isLesson(u) && !off.includes(u.id)) })).filter((g) => g.lessons.length).map((g, i) => Object.assign(g, { i }));
    },
    /** Tram on comença el camí del món (0 = des del principi), segons `settings.startAt`. */
    fromGroup(area) {
      const list = C().units(area), u = list[C().startIdx(area, list)];   // si els pares han desactivat aquella parada, la següent
      return u ? Math.max(0, P.groups(area).findIndex((g) => g.units.includes(u))) : 0;
    },
    setFrom(area, k) {
      const g = P.groups(area)[k];
      OM.store.change((st) => { if (!st.settings.startAt) st.settings.startAt = {}; if (k > 0 && g) st.settings.startAt[area] = g.lessons[0].id; else delete st.settings.startAt[area]; }, { now: true });
    },
    /** v2.28: tram on comença la prova de nivell: el primer que no s'ha jugat del tot (-1 si no en queda cap). */
    placeFrom(area) {
      const from = P.fromGroup(area), g = P.groups(area).find((x) => x.i >= from && !x.lessons.every(played));
      return g ? g.i : -1;
    },
    /** v2.28: curs següent al del món ('' si no n'hi ha, si el món no hi arriba o si és de camí propi). */
    nextGrade(area) {
      const w = C().worlds[area], gi = C().gradeIdx(area), g = gi < 0 ? '' : C().GRADES[gi + 1] || '', off = OM.store.state.settings.disabled;
      return g && gi + 1 <= C().GRADES.indexOf(w.to) && w.units.some((u) => u.g === g && !off.includes(u.id)) ? g : '';
    },
    /** v2.28: curs que es proposa als pares per a un món, perquè s'ha superat tota la prova del curs que hi fa ara ('' si cap). */
    promo(area) { const g = C().gradeOf(area); return g && (OM.store.state.settings.placeTop || {})[area] === g ? P.nextGrade(area) : ''; },
    /** Resposta dels pares a la proposta: passar el món al curs següent o deixar-ho com està. */
    promote(area, yes) {
      const g = P.promo(area);
      OM.store.change((st) => {
        delete st.settings.placeTop[area];
        if (!yes || !g) return;
        if (g === C().grade()) delete st.settings.areaGrade[area];   // anava endarrerit i ja l'ha atrapat: torna a seguir el curs general
        else st.settings.areaGrade[area] = g;
      }, { now: true, reason: 'configuració' });
    },
    /** Exercicis de la prova: les dues últimes lliçons de cada tram. L'últim només hi entra si superar-lo serveix per passar de curs. */
    placeScript(area) {
      const gs = P.groups(area), from = P.placeFrom(area), out = [];
      if (from >= 0) gs.slice(from, P.nextGrade(area) ? gs.length : -1).forEach((g) => g.lessons.slice(-2).forEach((u) => out.push({ u, group: g.i })));
      return out;
    },
    /** Es pot fer la prova de nivell? Només si hi ha prou trams, en queda algun per provar, el curs no és ja tot obert i avui no s'ha fet. */
    canPlace(area) {
      const gs = P.groups(area), today = U.dayKey();
      if (OM.store.state.history.slice(-200).some((h) => h.area === area && h.unit === 'place' && U.dayKey(h.t) === today)) return false;
      return gs.length >= 2 && gs.reduce((a, g) => a + g.lessons.length, 0) >= 6 && !P.promo(area) && !C().startsAbove(area) && P.placeScript(area).length > 0;
    },
    /** v2.28: s'ofereix de paraula i amb el botó gros? Quan encara no s'hi ha jugat res; a l'àbac, a partir de 2n. */
    offerPlace(area) {
      return P.canPlace(area) && !P.fromGroup(area) && !P.groups(area).some((g) => g.units.some(played)) && (!C().worlds[area].path || C().GRADES.indexOf(C().grade()) >= C().GRADES.indexOf('p2'));
    },
    placement(area) {
      const script = P.placeScript(area), w = C().worlds[area];
      if (!script.length) return;
      const unit = { id: 'placement', area, kind: 'placement', icon: '🎓', concept: '', title: OM.Lt('Prova de nivell', 'Placement test') + ' · ' + w.title };
      OM.ui.go('activity', { unit, session: new Placement(unit, script) });
    },

    /** Lliçons jugades que més costen: menys encerts a la primera a l'historial o menys de tres estrelles (fins a 4). */
    hard(area) {
      const st = OM.store.state, by = {};
      st.history.forEach((h) => { if (h.area === area) { const b = by[h.unit] || (by[h.unit] = { n: 0, first: 0 }); b.n += h.n || 0; b.first += h.first || 0; } });
      return C().units(area).filter((u) => isLesson(u) && played(u)).map((u) => ({ u, r: by[u.id] && by[u.id].n ? by[u.id].first / by[u.id].n : 1, s: C().unitProgress(u).stars }))
        .filter((x) => x.r < 0.85 || x.s < 3).sort((a, b) => a.r - b.r || a.s - b.s).slice(0, 4).map((x) => x.u);
    },
    /** Opcions de pràctica d'un món: [{ k, label, sub, src }] (src buit = encara tancada). */
    options(area) {
      const all = C().units(area).filter((u) => isLesson(u) && played(u)), hard = P.hard(area), out = [];
      if (all.length >= 2) out.push({ k: 'all', label: '🔀 ' + OM.Lt('Tot barrejat', 'A bit of everything'), sub: OM.Lt(all.length + ' parades', all.length + ' stops'), src: all });
      if (all.length) out.push({ k: 'hard', label: '💪 ' + OM.Lt('El que més costa', 'The tricky ones'), sub: hard.length ? OM.Lt(hard.length + (hard.length === 1 ? ' parada' : ' parades'), hard.length + (hard.length === 1 ? ' stop' : ' stops')) : OM.Lt('Tot et surt molt bé!', 'You are doing great at everything!'), src: hard });
      P.groups(area).forEach((g) => {
        const src = g.lessons.filter(played);
        out.push({ k: 'g' + (g.i + 1), label: src.length ? g.name : '🔒 ' + bare(g.name), sub: src.length ? OM.Lt(src.length + ' de ' + g.lessons.length + ' parades', src.length + ' of ' + g.lessons.length + ' stops') : OM.Lt('Encara no l\'has jugat', 'Not played yet'), src });
      });
      return out;
    },
    practice(area, k) {
      const o = P.options(area).find((x) => x.k === k);
      if (!o || !o.src.length) return false;
      const unit = { id: 'practice', area, kind: 'practice', icon: '🎯', concept: '', title: OM.Lt('Practiquem', 'Practice') + ': ' + bare(o.label) };
      const sess = new Practice(unit, { kind: 'practice', sources: o.src, length: 6 });
      sess.pk = k;
      OM.ui.go('activity', { unit, session: sess });
      return true;
    },

    /** Nom d'una sessió fora del camí, tal com queda a l'historial ('place', 'prac-…'); '' si no ho és. */
    extraName(k) {
      k = String(k);
      return k === 'place' ? 'Prova de nivell' : k === 'prac-all' ? 'Pràctica: tot barrejat' : k === 'prac-hard' ? 'Pràctica: el que més costa' : k.indexOf('prac-') === 0 ? 'Pràctica: tram ' + k.slice(5) : '';
    },
    /** Informe d'un món a partir d'un estat (o de la part que dona `admin_progress_report()`): una fila per parada jugada
     *  (a l'àbac, totes), agrupades per curs o per etapa, més les pràctiques i proves de nivell. */
    report(st, area) {
      const w = C().worlds[area], prog = (st.progress || {})[area] || {}, hist = (st.history || []).filter((h) => h && h.area === area), mas = st.mastery || {}, by = {}, tot = ZERO();
      hist.forEach((h) => {
        [by[h.unit] || (by[h.unit] = ZERO()), tot].forEach((b) => { b.sess++; ['n', 'first', 'hints', 'errors', 'dur'].forEach((k) => { b[k] += num(h[k]); }); b.last = Math.max(b.last, num(h.t)); });
      });
      let stage = 0;
      const rows = w.units.map((u) => {
        const p = prog[u.id] || {}, r = Object.assign({ id: u.id, title: u.title, icon: u.icon, kind: u.kind, plays: num(p.plays), stars: Math.min(3, Math.floor(num(p.stars))), level: num((mas[u.concept] || {}).level),
          group: w.path ? 'Etapa ' + (stage + 1) + ' · ' + ((C().REGIONS[area] || [])[stage + 2] || '') : C().GRADE_LONG[u.g] || '' }, by[u.id] || ZERO());
        if (u.kind === 'gate') stage++;
        return r;
      });
      const extra = Object.keys(by).filter((k) => k === 'place' || k.indexOf('prac-') === 0).sort().map((k) => Object.assign({
        id: k, kind: 'extra', icon: k === 'place' ? '🎓' : '🎯', group: 'Fora del camí', stars: 0, level: 0, plays: by[k].sess,
        title: P.extraName(k) }, by[k]));
      const shown = (w.path ? rows : rows.filter((r) => r.plays)).concat(extra);
      return { area, title: w.title, icon: w.icon, rows: shown, total: Object.assign(tot, { stops: rows.filter((r) => r.plays).length, of: rows.length }), start: ((st.settings || {}).startAt || {})[area] || '' };
    },
    /** Informes de tots els mons amb alguna activitat. */
    reports(st) { return C().AREAS.map((a) => P.report(st, a)).filter((r) => r.total.sess || r.total.stops); },
    pct(r) { return r.n ? Math.round((r.first / r.n) * 100) + ' %' : '–'; },
    mins(ms) { return ms ? Math.max(1, Math.round(ms / 60000)) + ' min' : '–'; },
    summary(rep) {
      const t = rep.total;
      return '<b>' + t.stops + '</b> de ' + t.of + ' parades · <b>' + t.sess + '</b> partides · <b>' + t.n + '</b> exercicis, <b>' + P.pct(t) + '</b> a la primera · ' + t.hints + ' pistes · ' + t.errors + ' errors · ' + P.mins(t.dur) +
        (t.last ? ' · última: ' + U.fmtDate(t.last) : '') + (rep.start ? ' · comença més endavant (prova de nivell o pares)' : '');
    },
    /** Taula de l'informe d'un món (per al panell de pares i per a l'administrador). */
    reportHtml(rep) {
      const row = (r) => '<tr class="' + (r.plays ? '' : 'off') + '"><td>' + U.esc(r.icon + ' ' + r.title) + '</td><td class="r">' + r.plays + '</td><td class="r">' + (r.plays ? '★'.repeat(r.stars) || '–' : '–') + '</td><td class="r">' + (r.level || '–') +
        '</td><td class="r">' + r.n + '</td><td class="r">' + P.pct(r) + '</td><td class="r">' + r.hints + '</td><td class="r">' + r.errors + '</td><td class="r">' + P.mins(r.dur) + '</td><td class="r">' + (r.last ? U.fmtDate(r.last) : '–') + '</td></tr>';
      let html = '', g = null;
      rep.rows.forEach((r) => { if (r.group !== g) { g = r.group; html += '<tr class="rep-g"><th colspan="10">' + U.esc(g) + '</th></tr>'; } html += row(r); });
      return '<p class="rep-sum">' + P.summary(rep) + '</p>' + (rep.rows.length ? '<div class="scroll"><table class="tbl rep"><thead><tr><th>Parada</th><th class="r">Partides</th><th class="r">★</th><th class="r">Nivell</th><th class="r">Exercicis</th><th class="r">1r intent</th>' +
        '<th class="r">Pistes</th><th class="r">Errors</th><th class="r">Temps</th><th class="r">Última</th></tr></thead><tbody>' + html + '</tbody></table></div>' : '');
    },
    /** CSV (separat per punt i coma) d'un o més infants: [{ who, reps }]. */
    csv(list) {
      const q = (v) => '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"';
      const out = [['infant', 'mon', 'grup', 'parada', 'titol', 'partides', 'estrelles', 'nivell', 'exercicis', 'primer_intent', 'pistes', 'errors', 'minuts', 'ultima'].join(';')];
      list.forEach(({ who, reps }) => reps.forEach((rep) => rep.rows.forEach((r) => out.push([q(who), rep.area, q(r.group), r.id, q(r.title), r.plays, r.stars, r.level, r.n, r.first, r.hints, r.errors, (r.dur / 60000).toFixed(1), r.last ? new Date(r.last).toISOString() : ''].join(';')))));
      return '\ufeff' + out.join('\n');
    },
  };

  class Practice extends OM.Session {
    /** Només parades jugades: la varietat no hi pot posar exercicis de parades germanes que l'infant encara no ha fet. */
    get onlySources() { return true; }
    slotOrder() { return super.slotOrder().filter((s) => s !== 'sib'); }
    variant(ex, slot, o) { const v = super.variant(ex, slot, o); return v && this.sources.some((u) => u.id === v.srcUnit) ? v : null; }
    finish() { return super.finish({ unit: null, kind: 'prac-' + String(this.pk).replace(/^g/, '') }); }
    again() { P.practice(this.area, this.pk); }
  }
  class Placement extends OM.Session {
    constructor(unit, script) { super(unit, { kind: 'placement', sources: [script[0].u], length: script.length, noVariety: true }); this.script = script; this.start = this.passed = script[0].group; this.missed = {}; }
    next() {
      const u = this.script[this.i].u, level = Math.max(3, u.lvlMin || 1);
      const gen = () => OM.gen[u.gen]({ unit: u, concept: u.concept, area: u.area, level, used: this.used, prevMode: null, index: this.i + 1, session: 'placement' });
      let ex = gen();
      for (let t = 0; ex.kind === 'repeat' && t < 30; t++) ex = gen();   // v2.28: «Escolta i repeteix» no es puntua: no diu si se'n sap
      ex.concept = u.concept; ex.area = u.area; ex.level = level; ex.srcUnit = u.id;
      this.i++;
      return ex;
    }
    record(ex, o) {
      const r = super.record(ex, o), s = this.script[this.i - 1], after = this.script[this.i];
      if (o.errors || o.hints || o.gaveUp) {
        if (this.missed[s.group]) this.length = this.i;   // segon error al mateix tram: la prova s'acaba aquí
        else { this.missed[s.group] = true; this.script.splice(this.i, 0, s); this.length++; }   // v2.28: el primer es perdona
      } else if (!after || after.group !== s.group) this.passed = s.group + 1;
      return r;
    }
    finish() {
      const last = P.groups(this.area).length - 1;
      this.top = this.passed > last;   // tot superat: només pot passar si hi ha curs següent
      if (this.passed > this.start) P.setFrom(this.area, Math.min(this.passed, last));
      if (this.top) OM.store.change((st) => { st.settings.placeTop[this.area] = C().gradeOf(this.area); });
      return super.finish({ unit: null, kind: 'place' });
    }
    after() { OM.ui.go('placed', { area: this.area, k: this.passed > this.start ? this.passed : 0, from: this.start, top: this.top }); }
  }
  P._test = { Practice, Placement };

  /** Tria de què es practica (botó «Practiquem» del mapa de cada món). */
  OM.screens.practice = {
    area: (p) => p.area,
    render(root, p) {
      const area = p.area, opts = P.options(area), any = opts.some((o) => o.src.length);
      OM.ui.setTitle('🎯 ' + U.esc(OM.Lt('Practiquem', 'Practice')));
      root.innerHTML = '<div class="prac"><h2>' + U.esc(OM.Lt('Què practiquem avui?', 'What shall we practice today?')) + '</h2><div class="prac-list">' +
        opts.map((o) => '<button class="btn big nav-item prac-b" data-k="' + o.k + '"' + (o.src.length ? '' : ' disabled') + '><b>' + U.esc(o.label) + '</b><small>' + U.esc(o.sub) + '</small></button>').join('') +
        '</div><button class="btn nav-item" data-k="map">🗺️ ' + U.esc(OM.Lt('Mapa', 'Map')) + '</button></div>';
      U.$$('[data-k]', root).forEach((b) => { b.onclick = () => { OM.sound.play('click'); if (b.dataset.k === 'map') OM.ui.go('world', { area }); else P.practice(area, b.dataset.k); }; });
      OM.ui.say([any ? T('Tria què practiquem avui. A dalt, tot barrejat o el que més costa. A sota, cada dibuix és un tema. Aquí només repassem el que ja has jugat.', 'Choose what we practice today. At the top, a bit of everything or the tricky ones. Below, each picture is a topic. We only review what you already played.')
        : T('Primer juga alguna parada del mapa. Després la podràs practicar aquí.', 'First play a stop on the map. Then you can practice it here.')]);
      return {};
    },
  };

  /** Resultat de la prova de nivell. */
  OM.screens.placed = {
    area: (p) => p.area,
    render(root, p) {
      const area = p.area, k = p.k || 0, gs = P.groups(area), first = C().nextUnit(area), path = C().worlds[area].path, again = p.from > 0 || gs.some((g) => g.units.some(played));
      let icon, head, txt, say;
      if (p.top) {
        icon = '🏆'; head = OM.Lt('Has superat tota la prova!', 'You passed the whole test!');
        txt = OM.Lt('Ensenya-ho a un adult: al panell per als pares et pot passar a ' + C().GRADE_NAME[P.nextGrade(area)] + ' en aquest món.', 'Show this to a grown-up: they can move you up in this world, in the parents\' panel.');
        say = T('Has superat tota la prova! Ensenya-ho a un adult.', 'You passed the whole test! Show it to a grown-up.');
      } else if (k) {
        icon = '🎓'; head = OM.Lt('Ja en saps molt!', 'You already know a lot!');
        txt = OM.Lt((path ? 'Comences a l\'etapa ' + gs[k].no + ': ' + bare(gs[k].name) + '.' : 'Comences més endavant.') + ' Les parades d\'abans també estan obertes.', 'You start further ahead. The earlier stops are open too.');
        say = T('Ja en saps molt! Comences més endavant.', 'You already know a lot! You start further ahead.');
      } else {
        icon = '🌱'; head = again ? OM.Lt('Seguim on érem!', 'Let\'s keep going!') : OM.Lt('Comencem pel principi!', 'Let\'s start from the beginning!');
        txt = OM.Lt('Ho aprendrem pas a pas.', 'We will learn it step by step.');
        say = again ? T('Seguim on érem. Ho aprendrem pas a pas!', 'Let\'s keep going. We will learn it step by step!') : T('Comencem pel principi. Ho aprendrem pas a pas!', 'Let\'s start from the beginning. We will learn it step by step!');
      }
      OM.ui.setTitle('🎓 ' + U.esc(OM.Lt('Prova de nivell', 'Placement test')));
      root.innerHTML = '<div class="prac placed"><div class="placed-i">' + icon + '</div><h2>' + U.esc(head) + '</h2><p>' + U.esc(txt) + '</p>' +
        '<div class="rbtns"><button class="btn primary huge nav-item" data-k="go">▶ ' + U.esc(first.icon + ' ' + first.title) + '</button><button class="btn big nav-item" data-k="map">🗺️ ' + U.esc(OM.Lt('Mapa', 'Map')) + '</button></div></div>';
      U.$$('[data-k]', root).forEach((b) => { b.onclick = () => { if (b.dataset.k === 'go') OM.ui.startUnit(first); else OM.ui.go('world', { area, focus: first.id }); }; });
      if (k) { OM.sound.play('fanfare'); OM.fx.confetti(90, { emoji: '⭐' }); }
      OM.ui.say([say]);
      return {};
    },
  };
})();
