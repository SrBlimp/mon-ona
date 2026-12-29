/* v2.30: el progrés de l'infant al panell de pares (resum, conceptes, parades i historial) i les peces que comparteixen
 * el panell (js/screens/parents.js) i l'administració (js/screens/admin.js). */
(function () {
  'use strict';
  const OM = window.OM;
  const U = OM.util;
  const C = () => OM.curriculum;
  const AREAS = OM.curriculum.AREAS;
  const COL = { read: '#1fa36b', math: '#f08c1a', en: '#2f7cf6', logic: '#8b5cf6', feel: '#0fa39a', sci: '#0891b2', soc: '#c2410c', robot: '#4f46e5', art: '#db2777', abac: '#0f766e', play: '#ec4899' };
  const NAME = { read: 'Lectura', math: 'Matemàtiques', en: 'Anglès', logic: 'Lògica', feel: 'Emocions', sci: 'Ciència', soc: 'Gent i llocs', robot: 'Robots', art: 'Art i música', abac: 'Àbac', play: 'Repte i jocs' };
  /* v2.2: desplegable de cursos (I3 ... 6è); `first` = opció inicial opcional [valor, text]. */
  const gradeOptions = (sel, first) => (first ? '<option value="' + first[0] + '"' + (!sel ? ' selected' : '') + '>' + first[1] + '</option>' : '') +
    C().GRADES.map((g) => '<option value="' + g + '"' + (sel === g ? ' selected' : '') + '>' + C().GRADE_LONG[g] + '</option>').join('');
  const gradeName = (g) => (g && C().GRADE_NAME[g]) || '—';

  /* ---------- Gràfics SVG senzills ---------- */
  function barChart(rows, keys, opts) {
    opts = opts || {};
    const W = 640, H = 220, P = { l: 40, r: 10, t: 14, b: 34 };
    const max = Math.max(1, ...rows.map((r) => keys.reduce((a, k) => a + (r.v[k] || 0), 0)));
    const nice = Math.ceil(max / 5) * 5 || 5;
    const bw = (W - P.l - P.r) / rows.length;
    let s = '<svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + U.esc(opts.label || '') + '">';
    for (let i = 0; i <= 4; i++) { const y = P.t + (H - P.t - P.b) * (1 - i / 4); s += '<line x1="' + P.l + '" x2="' + (W - P.r) + '" y1="' + y + '" y2="' + y + '" class="grid"/><text x="' + (P.l - 6) + '" y="' + (y + 4) + '" class="ax" text-anchor="end">' + Math.round(nice * i / 4) + '</text>'; }
    rows.forEach((r, i) => {
      let y = H - P.b;
      keys.forEach((k) => {
        const v = r.v[k] || 0; if (!v) return;
        const h = (v / nice) * (H - P.t - P.b);
        y -= h;
        s += '<rect x="' + (P.l + i * bw + bw * 0.15) + '" y="' + y + '" width="' + bw * 0.7 + '" height="' + h + '" fill="' + COL[k] + '" rx="3"><title>' + U.esc(r.label + ' · ' + NAME[k] + ': ' + Math.round(v) + (opts.unit || '')) + '</title></rect>';
      });
      if (rows.length <= 14 || i % 2 === 0) s += '<text x="' + (P.l + i * bw + bw / 2) + '" y="' + (H - 12) + '" class="ax" text-anchor="middle">' + U.esc(r.label) + '</text>';
    });
    return s + '</svg>';
  }
  function lineChart(points, opts) {
    opts = opts || {};
    const W = 640, H = 200, P = { l: 40, r: 10, t: 14, b: 30 };
    const n = points.length;
    let s = '<svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + U.esc(opts.label || '') + '">';
    for (let i = 0; i <= 4; i++) { const y = P.t + (H - P.t - P.b) * (1 - i / 4); s += '<line x1="' + P.l + '" x2="' + (W - P.r) + '" y1="' + y + '" y2="' + y + '" class="grid"/><text x="' + (P.l - 6) + '" y="' + (y + 4) + '" class="ax" text-anchor="end">' + (i * 25) + '%</text>'; }
    const X = (i) => P.l + (n <= 1 ? 0 : (i / (n - 1)) * (W - P.l - P.r)), Y = (v) => P.t + (1 - v / 100) * (H - P.t - P.b);
    const valid = points.map((p, i) => [i, p]).filter(([, p]) => p.v != null);
    if (valid.length) {
      s += '<path class="line" d="' + valid.map(([i, p], k) => (k ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(p.v).toFixed(1)).join(' ') + '"/>';
      valid.forEach(([i, p]) => { s += '<circle cx="' + X(i).toFixed(1) + '" cy="' + Y(p.v).toFixed(1) + '" r="4" class="dot"><title>' + U.esc(p.label + ': ' + Math.round(p.v) + '%') + '</title></circle>'; });
    }
    points.forEach((p, i) => { if (i % Math.ceil(n / 8) === 0) s += '<text x="' + X(i) + '" y="' + (H - 10) + '" class="ax" text-anchor="middle">' + U.esc(p.label) + '</text>'; });
    return s + '</svg>';
  }
  function heatmap(weeks) {
    const daily = OM.store.state.stats.daily;
    const today = new Date(); today.setHours(12);
    const d = new Date(today); d.setDate(d.getDate() - (weeks * 7 - 1));
    d.setDate(d.getDate() - ((d.getDay() + 6) % 7));   // alineat a dilluns
    let s = '<div class="heat" style="--w:' + (weeks + 1) + '">';
    ['Dl', 'Dt', 'Dc', 'Dj', 'Dv', 'Ds', 'Dg'].forEach((x) => { s += '<span class="hl">' + x + '</span>'; });
    s += '<div class="hgrid">';   // per columnes (setmanes)
    while (d <= today) {
      const k = U.dayKey(d), m = Math.round(dayMs(daily[k]) / 60000);
      const lvl = m === 0 ? 0 : m < 5 ? 1 : m < 12 ? 2 : m < 25 ? 3 : 4;
      s += '<span class="hc l' + lvl + '" title="' + k + ': ' + m + ' min"></span>';
      d.setDate(d.getDate() + 1);
    }
    return s + '</div></div>';
  }

  /* ---------- Agregacions ---------- */
  /** Temps total d'un dia (`stats.daily[dia]`, que pot no ser-hi). */
  const dayMs = (r) => (r ? Object.values(r.ms || {}).reduce((a, x) => a + (Number(x) || 0), 0) : 0);
  function sumDays(keys) {
    const d = OM.store.state.stats.daily, out = { en: 0, math: 0, read: 0, logic: 0, feel: 0, sci: 0, soc: 0, robot: 0, art: 0, abac: 0, play: 0, acts: 0, ex: 0, first: 0 };
    keys.forEach((k) => { const r = d[k]; if (!r) return; Object.keys(r.ms).forEach((a) => { out[a] = (out[a] || 0) + r.ms[a]; }); out.acts += r.acts; out.ex += r.ex; out.first += r.first; });
    out.total = AREAS.reduce((t, a) => t + (out[a] || 0), 0) + out.play;
    return out;
  }
  function lastDays(n) { const out = []; for (let i = n - 1; i >= 0; i--) { const d = new Date(); d.setDate(d.getDate() - i); out.push(U.dayKey(d)); } return out; }

  function csvEscape(v) { v = String(v == null ? '' : v); return /[";\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }
  const CSV_AREAS = ['read', 'math', 'en', 'logic', 'feel', 'sci', 'soc', 'robot', 'art', 'abac', 'play'];   // en l'ordre de les columnes de minuts
  function buildCSV() {
    const s = OM.store.state;
    const rows = [['data', 'hora', 'area', 'activitat', 'tipus', 'concepte', 'nivell', 'durada_s', 'exercicis', 'encerts_primer_intent', 'pistes', 'errors', 'estrelles']];
    s.history.forEach((h) => {
      const d = new Date(h.t), u = C().unit(h.unit);
      rows.push([U.dayKey(d), d.toTimeString().slice(0, 5), NAME[h.area] || h.area, u ? u.title : OM.practice.extraName(h.unit) || h.unit, h.kind, h.concept, h.lv || '', Math.round(h.dur / 1000), h.n, h.first, h.hints, h.errors, h.stars]);
    });
    rows.push([]);
    rows.push(['dia', 'minuts_lectura', 'minuts_matematiques', 'minuts_angles', 'minuts_logica', 'minuts_emocions', 'minuts_ciencia', 'minuts_gent_i_llocs', 'minuts_robots', 'minuts_art_i_musica', 'minuts_abac', 'minuts_jocs', 'activitats', 'exercicis', 'encerts_primer_intent', 'pistes', 'errors']);
    Object.keys(s.stats.daily).sort().forEach((k) => { const r = s.stats.daily[k]; rows.push([k].concat(CSV_AREAS.map((a) => ((r.ms[a] || 0) / 60000).toFixed(1)), r.acts, r.ex, r.first, r.hints, r.errors)); });
    rows.push([]);
    rows.push(['concepte', 'nivell', 'domini_%', 'exercicis', 'primer_intent', 'amb_pistes', 'no_resolts', 'estat']);
    Object.entries(s.mastery).forEach(([k, m]) => rows.push([k, m.level, Math.round(m.p * 100), m.n, m.first, m.hinted, m.fails, OM.adaptive.status(k)]));
    return '﻿' + rows.map((r) => r.map(csvEscape).join(';')).join('\n');
  }

  async function offerText(title, text, filename) {
    await OM.ui.modal({ title, cls: 'wide', html: '<p>Si la descàrrega no ha començat (per exemple, dins de la previsualització), copieu aquest text i deseu-lo en un fitxer <code>' + U.esc(filename) + '</code>.</p><textarea class="copybox" readonly>' + U.esc(text) + '</textarea>',
      buttons: [{ label: '📋 Copiar', value: 'copy' }, { label: 'Tancar', value: true, cls: 'primary' }], onOpen: (ov) => { const b = ov.querySelector('[data-i="0"]'); b.onclick = (e) => { e.stopPropagation(); try { navigator.clipboard.writeText(text).then(() => OM.ui.toast('Copiat!')); } catch (er) { ov.querySelector('textarea').select(); document.execCommand('copy'); OM.ui.toast('Copiat!'); } }; } });
  }

  /* ---------- Peces comunes ---------- */
  const kpi = (l, v) => '<div class="kpi"><span>' + U.esc(l) + '</span><b>' + U.esc(String(v)) + '</b></div>';
  const norm = (t) => String(t == null ? '' : t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();   // per cercar sense accents
  const pct = (f, n) => (n ? Math.round((f / n) * 100) + '%' : '—');
  const plural = (n, one, many) => n + ' ' + (n === 1 ? one : many);
  const sum = (hs, k) => hs.reduce((x, h) => x + (Number(h[k]) || 0), 0);
  const dayMonth = (d) => d.getDate() + '/' + (d.getMonth() + 1);
  /** Cel·la numèrica; al mòbil, on la taula es torna targetes, surt amb el seu nom. */
  const td = (label, v) => '<td class="r" data-l="' + label + '">' + v + '</td>';
  /** Fila de botons per triar una vista (una de sola activa): [[clau, text, quants?]]. */
  const chips = (attr, list, cur) => '<div class="pchips" role="group">' + list.map(([k, l, n]) => '<button type="button" class="pchip' + (k === cur ? ' on' : '') + '" aria-pressed="' + (k === cur) + '" data-' + attr + '="' + U.esc(k) + '">' + l + (n === undefined ? '' : ' <i>' + n + '</i>') + '</button>').join('') + '</div>';
  /** Botó que fa una feina: s'apaga mentre dura i, si falla, ho diu. */
  const busy = async (btn, fn) => { const t = btn.innerHTML; btn.disabled = true; btn.textContent = '…'; try { await fn(); } catch (ex) { OM.ui.toast(ex.message, 4000); } finally { btn.disabled = false; btn.innerHTML = t; } };
  /** Pregunta amb «Cancel·lar» (torna false) i un botó per fer-ho. */
  const ask = (title, html, label, cls) => OM.ui.modal({ title, html, buttons: [{ label: 'Cancel·lar', value: false }, { label, value: true, cls: cls || 'primary' }], cancelValue: false });
  /** Copia un text; si el navegador no ho permet, el mostra per copiar-lo a mà. */
  async function copy(text) {
    try { await navigator.clipboard.writeText(text); OM.ui.toast('Copiat ✔'); } catch (e) {
      await OM.ui.modal({ title: 'Copieu el text', cls: 'wide', parent: true, html: '<textarea class="copybox" readonly>' + U.esc(text) + '</textarea>', buttons: [{ label: 'Tancar', value: true, cls: 'primary' }], cancelValue: true, onOpen: (ov) => U.$('textarea', ov).select() });
    }
  }
  /** Temps des d'un moment, en paraules: «avui», «ahir», «fa 5 dies». */
  function ago(t) {
    if (!t) return 'mai';
    const d = U.dayNumber(Date.now()) - U.dayNumber(t);
    return d <= 0 ? 'avui' : d === 1 ? 'ahir' : d < 60 ? 'fa ' + d + ' dies' : 'fa ' + Math.round(d / 30) + ' mesos';
  }

  /* ---------- Resum (v2.30) ----------
   * Primer, què ha passat aquests dies i què s'hi pot fer, en frases; els números i els gràfics, plegats a sota. */
  /** Una idea per a casa per a cada món, per quan alguna cosa li costa. */
  const HOME_IDEA = {
    read: 'Llegiu junts cinc minuts al dia i busqueu lletres i síl·labes als cartells del carrer.',
    math: 'Compteu coses de debò: els graons de l\'escala, els plats de la taula, les fruites del cistell.',
    en: 'Digueu en anglès tres coses que tingueu davant, com un joc, a l\'hora de sopar.',
    logic: 'Feu trencaclosques o jocs de taula curts i demaneu-li que us expliqui com ho ha pensat.',
    feel: 'Pregunteu-li com s\'ha sentit avui i expliqueu-li també com us heu sentit vosaltres.',
    sci: 'Observeu junts una planta, el cel o un animal i pregunteu-vos per què és així.',
    soc: 'Mireu un mapa o parleu dels oficis i dels llocs que trobeu pel barri.',
    robot: 'Jugueu a donar-vos ordres pas a pas: «dos passos endavant, gira a la dreta».',
    art: 'Dibuixeu, canteu o piqueu un ritme amb les mans i que el repeteixi.',
    abac: 'Si teniu un àbac a casa, poseu-hi junts un nombre cada dia.',
  };
  const unitOf = (concept, area) => { const w = C().worlds[area]; return w && w.units.find((u) => u.concept === concept && u.kind === 'lesson'); };
  /** Què li va bé i què li costa, amb les lliçons dels últims 30 dies (com a mínim, 6 exercicis de cada concepte). */
  function insights(s) {
    const by = Object.create(null);
    s.history.forEach((h) => {
      if (!h.concept || !AREAS.includes(h.area) || h.t < Date.now() - 30 * 864e5) return;
      const x = by[h.concept] || (by[h.concept] = { concept: h.concept, area: h.area, n: 0, first: 0, t: 0 });
      x.n += Number(h.n) || 0; x.first += Number(h.first) || 0; x.t = Math.max(x.t, h.t);
    });
    const all = Object.values(by).map((x) => Object.assign(x, { unit: unitOf(x.concept, x.area), p: x.n ? x.first / x.n : 0, st: OM.adaptive.status(x.concept) })).filter((x) => x.unit && x.n >= 6);
    const hard = all.filter((x) => x.st === 'reforçar' || (x.p < 0.6 && x.st !== 'assolit')).sort((a, b) => a.p - b.p);
    return { hard: hard.slice(0, 4), good: all.filter((x) => !hard.includes(x) && x.p >= 0.8).sort((a, b) => b.p - a.p || b.t - a.t).slice(0, 4) };
  }
  /** Els últims 7 dies i els 7 d'abans. */
  function weekFacts(s) {
    const days = lastDays(14).map((k) => { const r = s.stats.daily[k]; return { k, d: new Date(k + 'T12:00'), ms: dayMs(r), acts: (r && Number(r.acts)) || 0, ex: (r && Number(r.ex)) || 0, first: (r && Number(r.first)) || 0 }; });
    const add = (l) => ({ ms: sum(l, 'ms'), acts: sum(l, 'acts'), ex: sum(l, 'ex'), first: sum(l, 'first'), days: l.filter((x) => x.acts || x.ms >= 60000).length });
    return { days: days.slice(7), now: add(days.slice(7)), before: add(days.slice(0, 7)), last: s.history.length ? s.history[s.history.length - 1].t : 0 };
  }
  /** La setmana en una frase (text pla). */
  function weekText(w, who) {
    if (!w.last && !w.now.days) return who + ' encara no ha fet cap activitat.';
    if (!w.now.days) return who + ' no ha jugat els últims 7 dies. L\'última vegada va ser ' + ago(w.last) + '.';
    return who + ' ha jugat ' + plural(w.now.days, 'dia', 'dies') + ' dels últims 7: ' + U.fmtMin(w.now.ms) + ' i ' + plural(w.now.acts, 'activitat', 'activitats') + (w.now.ex ? ', amb el ' + pct(w.now.first, w.now.ex) + ' dels exercicis encertats a la primera' : '') + '.';
  }
  function trendText(w) {
    if (!w.now.days || !w.before.days) return '';
    const d = Math.round((w.now.ms - w.before.ms) / 60000);
    return Math.abs(d) < 5 ? 'Més o menys el mateix temps que els 7 dies d\'abans.' : U.fmtMin(Math.abs(d) * 60000) + (d > 0 ? ' més' : ' menys') + ' que els 7 dies d\'abans.';
  }
  /** Text per enviar a l'altre progenitor, als avis o a l'escola. */
  function shareText(s) {
    const w = weekFacts(s), i = insights(s), t = (l) => l.map((x) => x.unit.title + ' (' + NAME[x.area] + ')').join(', ');
    return ['El món de l\'Ona · ' + s.profile.name, weekText(w, U.cap(OM.artName())), i.good.length ? 'Li va bé: ' + t(i.good) + '.' : '', i.hard.length ? 'Li costa: ' + t(i.hard) + '.' : ''].filter(Boolean).join('\n');
  }

  function summary(b, ctx) {
    const s = OM.store.state, ro = OM.store.readOnly, w = weekFacts(s), ins = insights(s), hist = s.history;
    const today = sumDays([U.dayKey()]), month = sumDays(lastDays(30)), max = Math.max(1, ...w.days.map((d) => d.ms));
    const DOW = ['dg', 'dl', 'dt', 'dc', 'dj', 'dv', 'ds'];
    const canPlay = (u) => !ro && C().available(u.area).some((x) => x.id === u.id);
    const play = (u, label) => (canPlay(u) ? '<button class="btn sm" data-play="' + u.id + '">▶ ' + label + '</button>' : '');
    const item = (x, btn) => '<li><span class="in-t"><b>' + U.esc(x.unit.icon + ' ' + x.unit.title) + '</b><small>' + U.esc(NAME[x.area]) + ' · ' + Math.round(x.p * 100) + '% a la primera</small></span>' + (btn || '') + '</li>';
    const recs = OM.adaptive.recommend(6).filter((r) => !ins.hard.some((x) => x.concept === r.unit.concept)).slice(0, 3);
    const idea = ins.hard.length && HOME_IDEA[ins.hard[0].area];
    // Mons: els que ha jugat, amb el que hi ha fet més temps a dalt; els altres, en una línia.
    const now = C().areas(), worlds = now.concat(AREAS.filter((a) => !now.includes(a) && hist.some((h) => h.area === a))).map((a) => {   // també els que ha jugat i ara no són al seu curs
      const hs = hist.filter((h) => h.area === a), mine = now.includes(a) ? C().units(a) : [], units = mine.concat(C().worlds[a].units.filter((u) => C().unitProgress(u).plays && !mine.includes(u)));   // les fetes en un altre curs també compten
      return { a, done: units.filter((u) => C().unitProgress(u).plays).length, of: units.length, ms: month[a] || 0, n: sum(hs, 'n'), first: sum(hs, 'first'), acts: hs.length, weak: C().concepts(a).filter((u) => OM.adaptive.status(u.concept) === 'reforçar').length };
    });
    const played = worlds.filter((x) => x.acts || x.done).sort((x, y) => y.ms - x.ms || y.acts - x.acts), rest = worlds.filter((x) => !played.includes(x));
    b.innerHTML = '<h2>Com va ' + U.esc(OM.artName()) + '</h2>' + ctx.promoBox() +
      '<section class="cbox wk"><p class="wk-t">' + U.esc(weekText(w, U.cap(OM.artName()))) + '</p>' + (trendText(w) ? '<p class="muted">' + U.esc(trendText(w)) + '</p>' : '') +
      '<div class="wk-days" role="img" aria-label="Minuts de cada dia: ' + w.days.map((d) => DOW[d.d.getDay()] + ' ' + d.d.getDate() + ', ' + Math.round(d.ms / 60000)).join('; ') + '">' + w.days.map((d, i) => { const m = Math.round(d.ms / 60000); return '<span class="wk-d' + (d.ms ? ' on' : '') + '"><b>' + (m ? m + ' min' : d.ms ? '<1 min' : '') + '</b><i style="height:' + (d.ms ? Math.max(8, Math.round((d.ms / max) * 100)) : 4) + '%"></i><small>' + (i === 6 ? 'avui' : DOW[d.d.getDay()] + ' ' + d.d.getDate()) + '</small></span>'; }).join('') + '</div>' +
      (hist.length ? '<button class="btn sm" id="sum-share">📋 Copiar el resum per enviar-lo</button>' : '') + '</section>' +
      (!ro && hist.length && !OM.cloud.linkedChildId() && Date.now() - (s.meta.lastExport || 0) > 30 * 864e5 ? '<p class="warnbox">⚠️ El progrés només és en aquest dispositiu i fa temps que no se\'n desa cap còpia. <button class="btn sm" id="sum-bk">💾 Còpies de seguretat</button></p>' : '') +
      '<div class="in-grid">' +
      '<section class="cbox in-good"><h3>💪 Li va bé</h3>' + (ins.good.length ? '<ul>' + ins.good.map((x) => item(x)).join('') + '</ul>' : '<p class="muted">Quan hagi fet unes quantes activitats, aquí sortirà el que més domina.</p>') + '</section>' +
      '<section class="cbox in-hard"><h3>🌱 Li costa una mica</h3>' + (ins.hard.length ? '<ul>' + ins.hard.map((x) => item(x, play(x.unit, 'Practicar'))).join('') + '</ul>' + (idea ? '<p class="in-idea">🏠 <b>A casa:</b> ' + U.esc(idea) + '</p>' : '') : '<p class="muted">' + (ins.good.length ? 'Ara mateix, res en especial.' : 'Encara no hi ha prou activitats per saber-ho.') + '</p>') + '</section>' +
      '<section class="cbox in-next"><h3>👉 Per continuar</h3>' + (recs.length ? '<ul>' + recs.map((r) => '<li><span class="in-t"><b>' + U.esc(r.unit.icon + ' ' + r.unit.title) + '</b><small>' + U.esc(NAME[r.area] + ' · ' + r.reason) + '</small></span>' + play(r.unit, 'Jugar-hi') + '</li>').join('') + '</ul>' : '<p class="muted">Cap proposta ara mateix.</p>') + '</section></div>' +
      '<h3>Els seus mons</h3>' + (played.length ? '<div class="wrows">' + played.map((x) => '<button class="wrow" data-world="' + x.a + '" style="--c:' + COL[x.a] + '"><span class="wr-n">' + C().worlds[x.a].icon + ' <b>' + NAME[x.a] + '</b>' + (x.weak ? ' <span class="chip warn">' + x.weak + ' a reforçar</span>' : '') + '</span>' +
        '<span class="wr-m"><span class="meter"><i style="width:' + Math.round((x.done / Math.max(1, x.of)) * 100) + '%"></i></span><small>' + x.done + ' de ' + x.of + ' parades</small></span><span class="wr-p"><b>' + pct(x.first, x.n) + '</b><small>a la primera</small></span><span class="wr-p"><b>' + U.fmtMin(x.ms) + '</b><small>últims 30 dies</small></span><span class="wr-go" aria-hidden="true">›</span></button>').join('') + '</div>' : '') +
      (rest.length ? '<p class="muted">Encara no ha provat: ' + rest.map((x) => C().worlds[x.a].icon + ' ' + NAME[x.a]).join(', ') + '.</p>' : '') +
      '<details class="cbox more" id="sum-more"' + (sumOpen ? ' open' : '') + '><summary>📈 Totes les dades i els gràfics</summary><div class="kpis">' +
      kpi('Avui', U.fmtMin(today.total)) + kpi('Últims 30 dies', U.fmtMin(month.total)) + kpi('Curs', s.profile.grade ? C().GRADE_LONG[s.profile.grade] : 'Sense triar') +
      kpi('Parades fetes', AREAS.reduce((t, a) => t + C().worlds[a].units.filter((u) => C().unitProgress(u).plays).length, 0)) + kpi('Encerts al primer intent', pct(sum(hist, 'first'), sum(hist, 'n'))) +
      kpi('Activitats fetes', hist.length) + kpi('Dies d\'aprenentatge', s.meta.days.length) + kpi('Última activitat', hist.length ? U.fmtDate(w.last) : '—') + '</div>' +
      '<div class="charts"><div><h3>Minuts per setmana i món</h3>' + barChart(weekRows(), AREAS.concat(['play']), { unit: ' min', label: 'Minuts per setmana' }) + legend() + '</div>' +
      '<div><h3>Encerts al primer intent (30 dies)</h3>' + lineChart(trendPoints(s), { label: 'Encerts al primer intent' }) + '</div></div>' +
      logicBox() + typesBox() + '<h3>Calendari d\'activitat (últimes 20 setmanes)</h3>' + heatmap(20) + '<p class="muted small">Més intens = més minuts aquell dia.</p></details>';
    U.$('#sum-more', b).ontoggle = (e) => { sumOpen = e.target.open; };
    const bk = U.$('#sum-bk', b); if (bk) bk.onclick = () => ctx.go('backup');
    const sh = U.$('#sum-share', b); if (sh) sh.onclick = () => copy(shareText(s));
    U.$$('[data-world]', b).forEach((x) => { x.onclick = () => { repArea = x.dataset.world; ctx.go('stops'); }; });
    U.$$('[data-play]', b).forEach((x) => { x.onclick = () => OM.ui.startUnit(C().unit(x.dataset.play)); });
    ctx.bindPromo(b);
  }
  let sumOpen = false;
  function weekRows() {
    const out = [];
    for (let w = 7; w >= 0; w--) {
      const keys = []; for (let i = 0; i < 7; i++) { const d = new Date(); d.setDate(d.getDate() - w * 7 - i); keys.push(U.dayKey(d)); }
      const t = sumDays(keys), d0 = new Date(), v = {};
      d0.setDate(d0.getDate() - w * 7 - 6);
      AREAS.concat(['play']).forEach((a) => { v[a] = (t[a] || 0) / 60000; });
      out.push({ label: dayMonth(d0), v });
    }
    return out;
  }
  const trendPoints = (s) => lastDays(30).map((k) => { const r = s.stats.daily[k], d = new Date(k + 'T12:00'); return { label: dayMonth(d), v: r && r.ex ? (r.first / r.ex) * 100 : null }; });
  const legend = () => '<p class="legend">' + AREAS.concat(['play']).map((a) => '<span><i style="background:' + COL[a] + '"></i>' + NAME[a] + '</span>').join('') + '</p>';

  /* Evolució del raonament lògic: encerts per setmana i resultats per família d'activitats. */
  const LOGIC_GROUPS = [
    ['Sèries i patrons', ['logic.seqcolor', 'logic.seqshape', 'logic.seqobj', 'logic.seqmix', 'logic.seqerror', 'logic.matrix', 'logic.seqbuild']],
    ['Classificar', ['logic.sortcolor', 'logic.sortshape', 'logic.sortanimal', 'logic.sort2', 'logic.function']],
    ['L\'intrús i les regles', ['logic.odd', 'logic.oddrule']],
    ['Memòria', ['logic.memory', 'logic.gone', 'logic.simon', 'logic.copymem']],
    ['Històries i causa-efecte', ['logic.story', 'logic.routine', 'logic.cause']],
    ['Percepció i atenció', ['logic.diff', 'logic.hidden', 'logic.shadow']],
    ['Espai i construcció', ['logic.copy', 'logic.symmetry', 'logic.rotate', 'logic.cubes', 'logic.tangram', 'logic.puzzle', 'logic.piece', 'logic.orient', 'logic.lr']],
    ['Raonament i deducció', ['logic.deduce', 'logic.analogy', 'logic.relate', 'logic.sudoku']],
    ['Programació i recorreguts', ['logic.code', 'logic.route', 'logic.maze', 'logic.lrmaze']],
  ];
  function groupRow(label, concepts) {
    const s = OM.store.state;
    const hs = s.history.filter((h) => concepts.includes(h.concept));
    const ms = concepts.map((k) => s.mastery[k]).filter(Boolean);
    const lv = ms.length ? ms.reduce((x, m) => x + m.level, 0) / ms.length : 0;
    const st = concepts.map((k) => (s.mastery[k] ? OM.adaptive.status(k) : '')).filter(Boolean);
    return '<tr><td>' + U.esc(label) + '</td><td>' + hs.length + '</td><td>' + pct(sum(hs, 'first'), sum(hs, 'n')) + '</td><td>' + (lv ? lv.toFixed(1).replace('.', ',') : '—') + '</td><td>' +
      (st.length ? (st.includes('reforçar') ? '<span class="chip warn">a reforçar</span>' : st.every((x) => x === 'assolit') ? '<span class="chip ok">assolit</span>' : '<span class="chip mid">en curs</span>') : '<span class="muted">encara no</span>') + '</td></tr>';
  }
  function logicBox() {
    const s = OM.store.state;
    const pts = [];
    for (let w = 7; w >= 0; w--) {
      const t1 = Date.now() - w * 7 * 864e5, t0 = t1 - 7 * 864e5;
      const hs = s.history.filter((h) => h.area === 'logic' && h.t > t0 && h.t <= t1);
      const n = sum(hs, 'n'), d0 = new Date(t0 + 864e5);
      pts.push({ label: dayMonth(d0), v: n ? (sum(hs, 'first') / n) * 100 : null });
    }
    return '<div class="cbox"><h3>🧩 Evolució del raonament lògic</h3><p class="muted">Encerts al primer intent al món de la lògica, per setmanes. Nivell mitjà actual: <b>' + OM.adaptive.areaLevel('logic').toFixed(1).replace('.', ',') + '</b> / 5.</p>' +
      lineChart(pts, { label: 'Encerts a lògica per setmana' }) +
      '<h3>Resultats per tipus d\'activitat de lògica</h3><div class="scroll"><table class="tbl"><thead><tr><th>Tipus</th><th>Activitats</th><th>Encerts al primer intent</th><th>Nivell</th><th>Estat</th></tr></thead><tbody>' +
      LOGIC_GROUPS.map(([l, cs]) => groupRow(l, cs)).join('') + '</tbody></table></div></div>';
  }
  function typesBox() {
    const s = OM.store.state;
    const KINDS = [['lesson', 'Lliçons i exercicis'], ['gate', 'Portes (repassos)'], ['story', 'Contes'], ['song', 'Cançons'], ['talk', 'Converses'], ['game', 'Minijocs'], ['daily', 'Repte del dia']];
    const rows = KINDS.map(([k, label]) => {
      const hs = s.history.filter((h) => h.kind === k);
      if (!hs.length) return '';
      return '<tr><td>' + label + '</td><td>' + hs.length + '</td><td>' + pct(sum(hs, 'first'), sum(hs, 'n')) + '</td><td>' + U.fmtMin(sum(hs, 'dur')) + '</td></tr>';
    }).join('');
    return '<div class="cbox"><h3>Resultats per tipologia d\'activitat (tots els mons)</h3>' + (rows ? '<div class="scroll"><table class="tbl"><thead><tr><th>Tipologia</th><th>Vegades</th><th>Encerts al primer intent</th><th>Temps</th></tr></thead><tbody>' + rows + '</tbody></table></div>' : '<p class="muted">Encara no hi ha activitats.</p>') + '</div>';
  }
  function conceptName(k) {
    const u = AREAS.flatMap((a) => C().worlds[a].units).find((x) => x.concept === k && x.kind === 'lesson');
    if (u) return u.title;
    return ({ 'en.talk': 'Converses en anglès', 'en.stories': 'Contes i cançons en anglès', 'read.stories': 'Comprensió de contes', 'math.games': 'Jocs de números', 'read.games': 'Jocs de lletres', 'en.games': 'Jocs d\'anglès', 'math.review': 'Repassos (portes)', 'read.review': 'Repassos (portes)', 'en.review': 'Repassos (portes)', 'logic.review': 'Repassos de lògica (portes)' })[k] || k;
  }

  function srsSummary() {
    const s = OM.store.state.srs, today = U.dayNumber();
    const groups = { 'en:': 'Paraules d\'anglès', 'ca:w:': 'Paraules en català', 'ca:l:': 'Lletres', 'ca:s:': 'Síl·labes' };
    return '<div class="scroll"><table class="tbl"><thead><tr><th>Grup</th><th class="r">Vistos</th><th class="r">Consolidats (caixa ≥ 4)</th><th class="r">Repassos pendents avui</th></tr></thead><tbody>' +
      Object.entries(groups).map(([p, n]) => { const it = Object.entries(s).filter(([k, v]) => k.startsWith(p) && v.seen); return '<tr><td>' + n + '</td><td class="r">' + it.length + '</td><td class="r">' + it.filter(([, v]) => v.box >= 4).length + '</td><td class="r">' + it.filter(([, v]) => v.due <= today).length + '</td></tr>'; }).join('') + '</tbody></table></div>';
  }

  /* ---------- Conceptes (v2.30: per estat, amb cercador; abans, una taula amb tots els de tots els cursos) ---------- */
  const STATUS = { 'reforçar': ['warn', 'a reforçar'], aprenent: ['mid', 'en curs'], assolit: ['ok', 'assolit'], nou: ['', 'encara no'] };
  const NONE = { fets: 'Encara no ha treballat cap concepte.', 'reforçar': '🎉 Cap concepte per reforçar ara mateix.' };
  let conFilter = 'fets', conQ = '';
  function concepts(b) {
    const s = OM.store.state;
    const now = new Set(C().areas().flatMap((a) => C().units(a).map((u) => u.concept)));
    const all = AREAS.flatMap((a) => {
      const list = C().concepts(a), extra = Object.keys(s.mastery).filter((k) => k.startsWith(a + '.') && !list.some((u) => u.concept === k));
      return list.map((u) => [u.concept, u.icon + ' ' + u.title]).concat(extra.map((k) => [k, conceptName(k)])).map(([k, title]) => ({ a, k, title, m: s.mastery[k], st: OM.adaptive.status(k) }))
        .filter((x) => x.st !== 'nou' || now.has(x.k));   // dels que encara no ha treballat, només els del seu curs
    });
    const count = (st) => all.filter((x) => x.st === st).length;
    const draw = () => {
      const q = norm(conQ.trim());
      const shown = all.filter((x) => (q ? norm(x.title + ' ' + NAME[x.a]).includes(q) : conFilter === 'fets' ? x.st !== 'nou' : x.st === conFilter));
      let first = conFilter !== 'nou' || !!q;   // amb pocs resultats, tot obert; amb molts, només el primer món
      U.$('#con-list', b).innerHTML = AREAS.map((a) => {
        const rows = shown.filter((x) => x.a === a);
        if (!rows.length) return '';
        const open = first || shown.length <= 15; first = false;
        return '<details class="cbox con"' + (open ? ' open' : '') + '><summary>' + C().worlds[a].icon + ' ' + NAME[a] + ' <span class="muted small">' + rows.length + '</span></summary><table class="tbl cards"><thead><tr><th>Concepte</th><th>Estat</th><th class="r">Nivell</th><th class="r">Domini</th><th class="r">Exercicis</th><th class="r">Primer intent</th><th class="r">Amb ajuda o errats</th><th>Últim cop</th></tr></thead><tbody>' +
          rows.map(({ title, m, st }) => '<tr><td>' + U.esc(title) + '</td><td><span class="chip ' + STATUS[st][0] + '">' + STATUS[st][1] + '</span></td>' + (m && m.n ? td('Nivell', U.esc(m.level) + ' / 5') + td('Domini', Math.round(m.p * 100) + '%') + td('Exercicis', U.esc(m.n)) + td('Primer intent', pct(m.first, m.n)) + td('Amb ajuda o errats', U.esc(m.hinted + m.fails)) + '<td data-l="Últim cop">' + ago(m.lastSeen) + '</td>' : '<td class="nil" colspan="6"></td>') + '</tr>').join('') + '</tbody></table></details>';
      }).join('') || '<p class="muted cbox">' + (q ? 'No s\'ha trobat cap concepte amb «' + U.esc(conQ.trim()) + '».' : NONE[conFilter] || 'Cap concepte en aquest estat.') + '</p>';
    };
    b.innerHTML = '<h2>Conceptes</h2><p class="muted">Què ha treballat i com ho porta. El nivell (1–5) és la dificultat dels exercicis, que s\'adapta sola.</p><div class="pbar">' +
      chips('con', [['fets', 'Treballats', all.length - count('nou')], ['reforçar', 'A reforçar', count('reforçar')], ['aprenent', 'En curs', count('aprenent')], ['assolit', 'Assolits', count('assolit')], ['nou', 'Encara no', count('nou')]], conFilter) +
      '<input type="search" class="psearch" id="con-q" placeholder="🔎 Cercar un concepte" aria-label="Cercar un concepte" value="' + U.esc(conQ) + '"></div><div id="con-list"></div>' +
      '<details class="cbox more"><summary>🔤 Vocabulari i lletres</summary><p class="muted small">Cada paraula o lletra torna a sortir al cap d\'uns dies, fins que queda ben apresa.</p>' + srsSummary() + '</details>';
    U.$$('[data-con]', b).forEach((x) => { x.onclick = () => { conFilter = x.dataset.con; conQ = ''; concepts(b); }; });
    U.$('#con-q', b).oninput = (e) => { conQ = e.target.value; draw(); };
    draw();
  }

  /* v2.22: informe per parades de cada món, amb el que ja es desa (partides, encerts a la primera, pistes, errors i temps). */
  let repArea = '';
  function stops(b) {
    const s = OM.store.state, reps = OM.practice.reports(s), cur = reps.find((r) => r.area === repArea) || reps[0];
    b.innerHTML = '<h2>Parada per parada</h2><p class="muted small">Què ha fet ' + U.esc(OM.artName()) + ' a cada parada. «1r intent» és el percentatge d\'exercicis encertats a la primera i sense pista; «Nivell», la dificultat (1–5) a què juga ara. També hi surten les pràctiques i les proves de nivell.</p>' +
      (cur ? '<div class="rep-tabs">' + reps.map((r) => '<button class="btn sm' + (r === cur ? ' primary' : '') + '" data-rep="' + r.area + '">' + r.icon + ' ' + U.esc(NAME[r.area] || r.title) + '</button>').join('') + '</div>' +
        OM.practice.reportHtml(cur) + '<p><button class="btn" id="rep-csv">⬇️ Baixar l\'informe de tots els mons (CSV)</button></p>' : '<p class="muted">Encara no hi ha cap activitat.</p>');
    U.$$('[data-rep]', b).forEach((x) => { x.onclick = () => { repArea = x.dataset.rep; stops(b); }; });
    const cs = U.$('#rep-csv', b);
    if (cs) cs.onclick = () => U.download('parades-' + String(s.profile.name || 'infant').toLowerCase().replace(/[^a-z0-9]+/gi, '-') + '-' + U.dayKey() + '.csv', OM.practice.csv([{ who: s.profile.name, reps }]), 'text/csv;charset=utf-8');
  }

  /* ---------- Historial (v2.30: per dies, amb filtre de món i de 20 en 20) ---------- */
  let hisArea = '', hisN = 20;
  function history(b) {
    const s = OM.store.state, areas = [...new Set(s.history.map((h) => h.area))].filter((a) => NAME[a]);
    if (hisArea && !areas.includes(hisArea)) hisArea = '';
    const list = s.history.filter((h) => !hisArea || h.area === hisArea).reverse(), shown = list.slice(0, hisN);
    const name = (x) => { const u = C().unit(x.unit); return u ? u.icon + ' ' + u.title : x.kind === 'daily' ? '🎁 Repte del dia' : OM.practice.extraName(x.unit) || x.unit; };
    const dayName = (t) => U.cap(new Date(t).toLocaleDateString('ca-ES', { weekday: 'long', day: 'numeric', month: 'long' }));
    let html = '', day = '';
    shown.forEach((x) => {
      const k = U.dayKey(x.t);
      if (k !== day) {
        day = k;
        const of = list.filter((h) => U.dayKey(h.t) === k);
        html += '<tr class="his-d"><th colspan="8"><b>' + U.esc(dayName(x.t)) + '</b> <span>' + plural(of.length, 'activitat', 'activitats') + ' · ' + U.fmtMin(sum(of, 'dur')) + '</span></th></tr>';
      }
      html += '<tr><td><span class="dot" style="background:' + (COL[x.area] || '#999') + '"></span>' + U.esc(name(x)) + '</td><td class="muted">' + U.esc(NAME[x.area] || x.area) + ' · ' + new Date(x.t).toLocaleTimeString('ca-ES', { hour: '2-digit', minute: '2-digit' }) + '</td>' +
        td('Estrelles', '★'.repeat(U.clamp(Number(x.stars) || 0, 0, 3)) || '—') + td('Primer intent', U.esc(x.first) + ' de ' + U.esc(x.n)) + td('Pistes', U.esc(x.hints)) + td('Errors', U.esc(x.errors)) + td('Durada', Math.max(1, Math.round(x.dur / 60000)) + ' min') + '</tr>';
    });
    b.innerHTML = '<h2>Historial</h2><details class="cbox more"><summary>🗓️ Calendari dels últims 6 mesos</summary>' + heatmap(26) + '</details>' +
      (areas.length > 1 ? chips('his', [['', 'Tots els mons', s.history.length]].concat(areas.map((a) => [a, (C().worlds[a] || { icon: '🎲' }).icon + ' ' + NAME[a], s.history.filter((h) => h.area === a).length])), hisArea) : '') +
      (list.length ? '<table class="tbl cards his"><thead><tr><th>Activitat</th><th>Món i hora</th><th class="r">Estrelles</th><th class="r">Primer intent</th><th class="r">Pistes</th><th class="r">Errors</th><th class="r">Durada</th></tr></thead><tbody>' + html + '</tbody></table>' : '<p class="muted cbox">Encara no hi ha activitats.</p>') +
      (list.length > hisN ? '<p class="more-p"><button class="btn" id="his-more">Mostrar-ne més (' + (list.length - hisN) + ')</button></p>' : '');
    U.$$('[data-his]', b).forEach((x) => { x.onclick = () => { hisArea = x.dataset.his; hisN = 20; history(b); }; });
    const mo = U.$('#his-more', b); if (mo) mo.onclick = () => { hisN += 20; history(b); };
  }
  /** En canviar d'infant, els filtres tornen al principi. */
  function reset() { conFilter = 'fets'; conQ = ''; repArea = ''; hisArea = ''; hisN = 20; sumOpen = false; }

  OM.parentsView = { NAME, gradeOptions, gradeName, kpi, norm, plural, chips, busy, ask, copy, ago, offerText, buildCSV, summary, concepts, stops, history, reset };
})();
