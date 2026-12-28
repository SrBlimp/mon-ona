/* Panell per als pares: estadístiques, configuració, veus i còpies de seguretat.
 * El PIN és una barrera infantil, no un mecanisme de seguretat. */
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

  /* v2.14.1: resum de la configuració d'un infant per a la llista d'administració (només lectura).
   * `k` = { profile, settings, pet, app } de cloud.adminSettings (undefined si encara no té progrés al núvol). */
  function kidConfig(k, err) {
    if (!k) return '<span class="muted small">' + (err ? 'Configuració no disponible.' : 'Encara no ha desat res al núvol: es fa servir la configuració inicial.') + '</span>';
    const s = k.settings || {}, p = k.pet || {}, A = OM.albumArt;
    const chip = (t, cls, title) => '<span class="chip' + (cls ? ' ' + cls : '') + '"' + (title ? ' title="' + U.esc(title) + '"' : '') + '>' + t + '</span>';
    const out = [];
    // Drac: nom amb l'article (en Marrac, la Flama, l'Ària)
    const pn = String(p.name || 'Marrac');
    const pa = /^[aeiouàèéíòóúh]/i.test(pn) ? 'l\'' + pn : (p.gender === 'f' ? 'la ' : 'en ') + pn;
    out.push(chip('🐉 ' + U.esc(pa) + (p.gender === 'f' ? ' (dragona)' : ''), 'mid', 'Nom de la mascota'));
    // Àlbum (v2.14)
    const th = (A && A.THEMES.includes(s.albumTheme)) ? s.albumTheme : 'classic';
    let alb = { classic: '📒 Àlbum: adhesius', heroes: '🦸 Àlbum: superherois', football: '⚽ Àlbum: futbol' }[th];
    if (th === 'football') {
      const t = A ? A.team(s.team || 'g-green') : null;
      const tn = String(s.teamName || '').trim();
      alb += ' · ' + U.esc(tn ? tn + (t ? ' (' + A.teamLabel(t) + ')' : '') : (t ? A.teamLabel(t) + (t.nick ? ', ' + t.nick : '') : s.team || ''));
    }
    out.push(chip(alb, 'mid', 'Tema de l\'àlbum'));
    // Idioma i lectura
    out.push(chip(s.fumetLang === 'en' ? '💬 El drac parla en anglès' : '💬 El drac parla en català', '', 'Idioma de la mascota'));
    if (s.fumetLang !== 'en') out.push(chip('🗽 Món de l\'anglès: ' + ({ ca: 'instruccions en català', en: 'instruccions en anglès' }[s.enInstr] || 'instruccions automàtiques'), '', 'Idioma de les instruccions al món de l\'anglès'));
    out.push(chip('🔤 ' + ({ upper: 'Lletra de pal', lower: 'Majúscules i minúscules' }[s.letterCase] || 'Lletra automàtica'), '', 'Tipus de lletra'));
    // Cursos i parades (només si no són els valors per defecte)
    const ag = s.areaGrade || {};
    const agl = Object.keys(ag).filter((a) => ag[a] && NAME[a]).map((a) => NAME[a] + ': ' + gradeName(ag[a]));
    if (agl.length) out.push(chip('🎓 ' + U.esc(agl.join(' · ')), 'warn', 'Curs diferent en alguns mons'));
    if (s.showAbac) out.push(chip('🧮 Món de l\'àbac activat', '', 'També a I3 i I4'));
    if (s.showNext) out.push(chip('🚀 Reptes del curs següent', 'warn'));
    if (s.unlockAll) out.push(chip('🔓 Totes les parades obertes', 'warn'));
    if (Array.isArray(s.disabled) && s.disabled.length) out.push(chip('🚫 ' + s.disabled.length + (s.disabled.length === 1 ? ' parada desactivada' : ' parades desactivades'), 'warn'));
    if (+s.maxDailyMinutes > 0) out.push(chip('⏱️ Màxim ' + (+s.maxDailyMinutes) + ' min al dia', 'warn'));
    if (s.autoInstructions === false) out.push(chip('🔇 Sense instruccions automàtiques', 'warn'));
    if (s.speechRecognition) out.push(chip('🎤 Reconeixement de veu', 'warn'));
    if (k.app) out.push(chip('v' + U.esc(String(k.app)), '', 'Versió de l\'aplicació amb què ha desat'));
    return '<div class="chips">' + out.join('') + '</div>';
  }

  /* ---------- Accés amb PIN ---------- */
  async function askPin() {
    const st = OM.store.state.settings;
    const a = U.rand(3, 9), b = U.rand(2, 9);
    const account = OM.cloud.configured && OM.cloud.signedIn;
    const ok = await OM.ui.modal({
      title: '🔒 Zona per als pares', cls: 'pin',
      html: '<p>Introduïu el PIN per entrar.</p><input id="pin-in" class="pin-input" type="password" inputmode="numeric" maxlength="8" autocomplete="off" aria-label="PIN">' +
        (!st.pinChanged ? '<p class="muted">PIN inicial: <b>1234</b>. Canvieu-lo a Configuració.</p>' : '') +
        // v2.26: amb compte, el PIN es recupera amb la contrasenya (un infant de 3r ja sap multiplicar).
        (account ? '' : '<p class="muted small">Si no recordeu el PIN, resoleu: ' + a + ' × ' + b + ' = <input id="pin-math" class="pin-math" inputmode="numeric" maxlength="3" aria-label="Resultat"></p>'),
      buttons: [{ label: 'Cancel·lar', value: false }].concat(account ? [{ label: 'No recordo el PIN', value: 'forgot' }] : [], { label: 'Entrar', value: 'try', cls: 'primary' }), cancelValue: false,
    });
    if (!ok) return false;
    if (ok === 'forgot') return recoverPin();
    return checkPin(null, a * b);
  }
  /** v2.26: PIN oblidat: es demana la contrasenya del compte i se'n posa un de nou. */
  async function recoverPin() {
    const C = OM.cloud, email = C.user.email;   // si la sessió es tanca mentrestant, C.user desapareix
    let err = '';
    for (;;) {
      const ok = await OM.ui.modal({
        title: '🔑 PIN oblidat', cls: 'pin',
        html: '<p>Escriviu la contrasenya del compte <b>' + U.esc(email) + '</b> i un PIN nou.</p>' +
          '<label class="pin-lab">Contrasenya <input id="rp-pass" type="password" autocomplete="new-password"></label>' +
          '<label class="pin-lab">PIN nou (de 4 a 8 xifres) <input id="rp-pin" type="password" inputmode="numeric" maxlength="8" autocomplete="off"></label>' +
          '<p class="pin-err" role="alert">' + U.esc(err) + '</p>',
        buttons: [{ label: 'Cancel·lar', value: false }, { label: 'Desar i entrar', value: true, cls: 'primary' }], cancelValue: false,
      });
      if (!ok) return false;
      const v = OM.ui.modalValues, pin = v['rp-pin'].replace(/\D/g, '');
      if (pin.length < 4) { err = 'El PIN ha de tenir com a mínim 4 xifres.'; continue; }
      try { await C.checkPassword(email, v['rp-pass']); } catch (ex) {
        if (C.blocked) { OM.ui.toast(ex.message, 4500); OM.ui.go('start'); return false; }
        err = ex.message; continue;
      }
      OM.store.change((s) => { s.settings.pin = pin; s.settings.pinChanged = true; }, { now: true });
      OM.ui.toast('PIN canviat ✔');
      return true;
    }
  }
  function checkPin(_, prod) {
    const st = OM.store.state.settings;
    const v = OM.ui.modalValues || {};
    const pin = v['pin-in'] || '', m = v['pin-math'] || '';
    if (pin === st.pin || (m && +m === prod)) return true;
    OM.ui.toast('PIN incorrecte');
    return false;
  }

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
    const start = new Date(today); start.setDate(start.getDate() - (weeks * 7 - 1) - ((today.getDay() + 6) % 7 === 6 ? 0 : 0));
    // Alineem a dilluns
    start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
    let s = '<div class="heat" style="--w:' + (weeks + 1) + '">';
    ['Dl', 'Dt', 'Dc', 'Dj', 'Dv', 'Ds', 'Dg'].forEach((d) => { s += '<span class="hl">' + d + '</span>'; });
    const d = new Date(start);
    const cells = [];
    while (d <= today) {
      const k = U.dayKey(d), rec = daily[k];
      const ms = rec ? Object.values(rec.ms).reduce((a, b) => a + b, 0) : 0;
      const m = Math.round(ms / 60000);
      const lvl = m === 0 ? 0 : m < 5 ? 1 : m < 12 ? 2 : m < 25 ? 3 : 4;
      cells.push({ dow: (d.getDay() + 6) % 7, html: '<span class="hc l' + lvl + '" title="' + k + ': ' + m + ' min"></span>' });
      d.setDate(d.getDate() + 1);
    }
    // Disposició per columnes (setmanes)
    s += '<div class="hgrid">' + cells.map((c) => c.html).join('') + '</div></div>';
    return s;
  }

  /* ---------- Agregacions ---------- */
  function sumDays(keys) {
    const d = OM.store.state.stats.daily, out = { en: 0, math: 0, read: 0, logic: 0, feel: 0, sci: 0, soc: 0, robot: 0, art: 0, abac: 0, play: 0, acts: 0, ex: 0, first: 0 };
    keys.forEach((k) => { const r = d[k]; if (!r) return; Object.keys(r.ms).forEach((a) => { out[a] = (out[a] || 0) + r.ms[a]; }); out.acts += r.acts; out.ex += r.ex; out.first += r.first; });
    out.total = AREAS.reduce((t, a) => t + (out[a] || 0), 0) + out.play;
    return out;
  }
  function lastDays(n) { const out = []; for (let i = n - 1; i >= 0; i--) { const d = new Date(); d.setDate(d.getDate() - i); out.push(U.dayKey(d)); } return out; }

  function csvEscape(v) { v = String(v == null ? '' : v); return /[";\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }
  function buildCSV() {
    const s = OM.store.state;
    const rows = [['data', 'hora', 'area', 'activitat', 'tipus', 'concepte', 'nivell', 'durada_s', 'exercicis', 'encerts_primer_intent', 'pistes', 'errors', 'estrelles']];
    s.history.forEach((h) => {
      const d = new Date(h.t), u = C().unit(h.unit);
      rows.push([U.dayKey(d), d.toTimeString().slice(0, 5), NAME[h.area] || h.area, u ? u.title : OM.practice.extraName(h.unit) || h.unit, h.kind, h.concept, h.lv || '', Math.round(h.dur / 1000), h.n, h.first, h.hints, h.errors, h.stars]);
    });
    rows.push([]);
    rows.push(['dia', 'minuts_lectura', 'minuts_matematiques', 'minuts_angles', 'minuts_logica', 'minuts_emocions', 'minuts_ciencia', 'minuts_gent_i_llocs', 'minuts_robots', 'minuts_art_i_musica', 'minuts_abac', 'minuts_jocs', 'activitats', 'exercicis', 'encerts_primer_intent', 'pistes', 'errors']);
    Object.keys(s.stats.daily).sort().forEach((k) => { const r = s.stats.daily[k]; rows.push([k, (r.ms.read / 60000).toFixed(1), (r.ms.math / 60000).toFixed(1), (r.ms.en / 60000).toFixed(1), ((r.ms.logic || 0) / 60000).toFixed(1), ((r.ms.feel || 0) / 60000).toFixed(1), ((r.ms.sci || 0) / 60000).toFixed(1), ((r.ms.soc || 0) / 60000).toFixed(1), ((r.ms.robot || 0) / 60000).toFixed(1), ((r.ms.art || 0) / 60000).toFixed(1), ((r.ms.abac || 0) / 60000).toFixed(1), ((r.ms.play || 0) / 60000).toFixed(1), r.acts, r.ex, r.first, r.hints, r.errors]); });
    rows.push([]);
    rows.push(['concepte', 'nivell', 'domini_%', 'exercicis', 'primer_intent', 'amb_pistes', 'no_resolts', 'estat']);
    Object.entries(s.mastery).forEach(([k, m]) => rows.push([k, m.level, Math.round(m.p * 100), m.n, m.first, m.hinted, m.fails, OM.adaptive.status(k)]));
    return '﻿' + rows.map((r) => r.map(csvEscape).join(';')).join('\n');
  }

  async function offerText(title, text, filename) {
    await OM.ui.modal({ title, cls: 'wide', html: '<p>Si la descàrrega no ha començat (per exemple, dins de la previsualització), copieu aquest text i deseu-lo en un fitxer <code>' + U.esc(filename) + '</code>.</p><textarea class="copybox" readonly>' + U.esc(text) + '</textarea>',
      buttons: [{ label: '📋 Copiar', value: 'copy' }, { label: 'Tancar', value: true, cls: 'primary' }], onOpen: (ov) => { const b = ov.querySelector('[data-i="0"]'); b.onclick = (e) => { e.stopPropagation(); try { navigator.clipboard.writeText(text).then(() => OM.ui.toast('Copiat!')); } catch (er) { ov.querySelector('textarea').select(); document.execCommand('copy'); OM.ui.toast('Copiat!'); } }; } });
  }

  /* ---------- Ajuda per configurar les veus (v2.25: iPad i iPhone, Android, Mac i Windows) ----------
   * Els noms dels menús surten en català i, entre parèntesis, en castellà: moltes tauletes hi estan configurades. */
  const mn = (ca, es) => '<b>' + ca + '</b> <span class="muted">(' + es + ')</span>';
  const VOICE_HELP = {
    ios: {
      name: 'iPad i iPhone',
      steps: [
        'Obriu ' + mn('Configuració', 'Ajustes') + ' → ' + mn('Accessibilitat', 'Accesibilidad') + ' → ' + mn('Lectura i veu', 'Lectura y voz') + '. Abans de l\'iOS 26 aquest menú es diu ' + mn('Contingut parlat', 'Contenido leído') + '.',
        'Toqueu ' + mn('Veus', 'Voces') + ' → ' + mn('Català', 'Catalán') + ' i baixeu <b>Montse</b>.',
        'Torneu a ' + mn('Veus', 'Voces') + ' → ' + mn('Anglès', 'Inglés') + ' i baixeu una veu dels <b>Estats Units</b>, per exemple <b>Samantha</b>. Eviteu les del Regne Unit.',
        'Torneu aquí i premeu <b>Provar</b>. Si la veu encara no hi surt, tanqueu del tot el navegador (o l\'app) i torneu-lo a obrir.',
      ],
      notes: ['L\'iPad ja acostuma a portar <b>Montse</b> i <b>Samantha</b>: si aquí dalt surten amb ✅, no cal fer res més.', 'Safari i Chrome fan servir les mateixes veus: les de l\'iPad.', 'Si una veu «millorada» no surt a la llista, baixeu també la normal: el navegador no sempre ensenya totes les veus.'],
    },
    android: {
      name: 'Tauleta o mòbil Android',
      steps: [
        'Instal·leu o actualitzeu l\'aplicació gratuïta ' + mn('Reconeixement i síntesi de parla de Google', 'Reconocimiento y síntesis de voz de Google') + ' (a la botiga pot sortir com a «Speech Recognition &amp; Synthesis»): <a href="https://play.google.com/store/apps/details?id=com.google.android.tts" target="_blank" rel="noopener noreferrer">obrir-la a Google Play</a>. Moltes tauletes ja la porten.',
        'Obriu la configuració de la tauleta i, a la lupa 🔍, busqueu ' + mn('text a parla', 'texto a voz') + '. S\'obrirà ' + mn('Sortida de text a parla', 'Salida de conversión de texto a voz') + '.',
        'A ' + mn('Motor preferent', 'Motor preferido') + ' trieu el de <b>Google</b>. Les tauletes Samsung en porten un de propi que pot no tenir català.',
        'Toqueu la rodeta ⚙️ del costat del motor → ' + mn('Instal·la dades de veu', 'Instalar datos de voz') + ' i baixeu ' + mn('català (Espanya)', 'catalán (España)') + ' i ' + mn('anglès (Estats Units)', 'inglés (Estados Unidos)') + '.',
        'Tanqueu del tot el navegador (o l\'app), torneu-lo a obrir i premeu <b>Provar</b> aquí mateix.',
      ],
      notes: ['A Android una llengua pot sortir amb ✅ encara que no s\'hagi baixat. L\'única manera segura de saber si funciona és <b>provar-la</b>, si pot ser també sense wifi.', 'Us recomanem Google Chrome. Les tauletes sense Google Play (per exemple, Amazon Fire) poden no tenir cap veu catalana.'],
    },
    mac: {
      name: 'Mac',
      steps: [
        'Obriu ' + mn('Configuració del Sistema', 'Ajustes del Sistema') + ' → ' + mn('Accessibilitat', 'Accesibilidad') + ' → ' + mn('Lectura i veu', 'Lectura y voz') + '. En versions anteriors de macOS aquest menú es diu ' + mn('Contingut parlat', 'Contenido leído') + '.',
        'A <b>Veu del sistema</b>, trieu ' + mn('Gestiona les veus…', 'Gestionar voces…') + '.',
        'Busqueu <b>Català</b> i baixeu <b>Montse</b> (si hi és, la versió «millorada»).',
        'Busqueu <b>Anglès (Estats Units)</b> i baixeu, per exemple, <b>Samantha</b> o <b>Ava (millorada)</b>. Eviteu les veus del Regne Unit.',
        'Tanqueu i torneu a obrir el navegador.',
      ],
      notes: ['A Chrome per a Mac apareixen les veus del sistema i algunes de Google; Safari utilitza les veus del sistema.'],
    },
    windows: {
      name: 'Windows',
      steps: [
        'Obriu la <b>Configuració</b> de Windows → <b>Hora i idioma</b> → <b>Veu</b>.',
        'A l\'apartat de veus, afegiu <b>Català</b> i <b>Anglès (Estats Units)</b>.',
        'Tanqueu i torneu a obrir el navegador.',
      ],
      notes: [],
    },
  };
  const testCa = () => OM.speech.ca('Hola, ' + OM.store.name + '! Avui aprendrem lletres, números i paraules noves.');
  const testEn = () => OM.speech.en('Hello, ' + OM.store.name + '! Let\'s play with colors, animals and trucks.');

  /** Estat d'una veu, per als pares: trobada, trobada però que no funciona, o no trobada. */
  function voiceStatus(vs, lang) {
    if (vs[lang]) return '✅ ' + U.esc(vs[lang + 'Name']);
    return OM.speech.failed[lang] ? '⚠️ La veu surt a la llista però no funciona: cal baixar-la' : '❌ No s\'ha trobat cap veu';
  }

  function voiceHelp() {
    OM.speech.refresh();
    const own = OM.platform();
    let onVoices = null;
    return OM.ui.modal({
      parent: true,
      title: '🗣️ Veus de l\'aplicació', cls: 'wide',
      html: '<p class="vh-row"><span data-vs="ca"></span><button class="btn" data-test="ca">▶ Provar el català</button></p>' +
        '<p class="vh-row"><span data-vs="en"></span><button class="btn" data-test="en">▶ Provar l\'anglès</button></p>' +
        (OM.speech.supported ? '' : '<p class="warnbox">Aquest navegador no ofereix síntesi de veu. Feu servir Safari (iPad, iPhone, Mac) o Google Chrome (Android, Mac, Windows).</p>') +
        (OM.onaVoice.supported ? '<p>💡 <b>El més fàcil per al català:</b> baixeu la veu pròpia de l\'aplicació, «Ona», a <b>Pares → Veus</b>. L\'anglès fa servir sempre la veu del dispositiu.</p>' : '') +
        '<p>Les veus del dispositiu són gratuïtes, s\'instal·len un sol cop i després funcionen sense Internet. Quan en falta una, l\'aplicació <b>no</b> la substitueix per una altra llengua: mostra el text a la bombolla de la mascota.</p>' +
        '<h3>Com instal·lar-les</h3><div class="vh-tabs">' + Object.keys(VOICE_HELP).map((k) => '<button class="btn sm" data-plat="' + k + '">' + VOICE_HELP[k].name + '</button>').join('') + '</div><div class="vh-steps"></div>' +
        '<p class="muted"><b>No se sent res?</b> Apugeu el volum amb els botons del dispositiu, traieu el mode silenciós i comproveu el volum a Pares → Configuració.</p>',
      onOpen: (ov) => {
        onVoices = () => {
          const vs = OM.speech.status();
          U.$('[data-vs="ca"]', ov).innerHTML = '<b>Català:</b> ' + voiceStatus(vs, 'ca');
          U.$('[data-vs="en"]', ov).innerHTML = '<b>Anglès americà:</b> ' + voiceStatus(vs, 'en');
        };
        const show = (plat) => {
          const p = VOICE_HELP[plat];
          U.$$('[data-plat]', ov).forEach((b) => { const on = b.dataset.plat === plat; b.classList.toggle('primary', on); b.setAttribute('aria-pressed', String(on)); });
          U.$('.vh-steps', ov).innerHTML = '<ol>' + p.steps.map((x) => '<li>' + x + '</li>').join('') + '</ol>' + p.notes.map((x) => '<p class="muted">ℹ️ ' + x + '</p>').join('');
        };
        U.$$('[data-plat]', ov).forEach((b) => { b.onclick = () => show(b.dataset.plat); });
        U.$('[data-test="ca"]', ov).onclick = testCa;
        U.$('[data-test="en"]', ov).onclick = testEn;
        OM.bus.on('voices', onVoices);
        onVoices(); show(VOICE_HELP[own] ? own : 'windows');
      },
    }).then((r) => { OM.bus.off('voices', onVoices); OM.speech.cancel(); return r; });
  }

  /** Després d'iniciar sessió: proposa pujar el progrés local si no està vinculat a cap infant del compte. */
  async function afterLogin() {
    const C = OM.cloud, s = OM.store.state;
    if (C.linkedChildId()) { await C.syncActive(); return; }
    const hasLocal = s.history.length > 0 || s.profile.nameSet;
    if (hasLocal && !C.foreignLink()) {
      const same = C.children.find((c) => c.name.toLowerCase() === String(s.profile.name).toLowerCase());
      const choice = await OM.ui.modal({ title: '☁️ Progrés d\'aquest dispositiu', html: '<p>En aquest dispositiu hi ha el progrés de <b>' + U.esc(s.profile.name) + '</b> (' + s.history.length + ' activitats, ' + s.wallet.stars + ' estrelles).</p><p>Voleu pujar-lo al núvol com un infant nou del compte?</p>' + (same ? '<p class="warnbox">Al compte ja hi ha un infant que es diu ' + U.esc(same.name) + '. Si és el mateix infant, trieu «No» i després el seu nom: es farà servir la versió més recent.</p>' : ''), parent: true, buttons: [{ label: 'No', value: false }, { label: '☁️ Sí, pujar-lo', value: true, cls: 'primary' }], cancelValue: false });
      if (choice) { await C.uploadLocalAsNew(); OM.ui.toast('Progrés pujat al núvol ✔'); }
    }
  }

  /* ---------- Panell ---------- */
  OM.screens.parents = {
    noMascot: true,
    render(root, p) {
      if (!p.ok) {
        root.innerHTML = '<div class="parents-lock"><p>🔒</p></div>';
        askPin().then((ok) => { if (ok) OM.ui.go('parents', { ok: true, tab: p.tab }); else OM.ui.go('home'); });
        return {};
      }
      let tab = p.tab || 'summary';
      OM.ui.setTitle('👪 Panell per als pares');
      const viewing = OM.store.readOnly;
      const TABS = viewing
        ? [['summary', '📊 Resum'], ['concepts', '🧠 Conceptes'], ['stops', '🧭 Parades'], ['history', '🗓️ Historial']]
        : [['summary', '📊 Resum'], ['concepts', '🧠 Conceptes'], ['stops', '🧭 Parades'], ['history', '🗓️ Historial'], ['settings', '⚙️ Configuració'], ['goals', '🎯 Premis'], ['account', '☁️ Compte i infants'], ['voices', '🗣️ Veus'], ['backup', '💾 Còpies de seguretat'], ['about', 'ℹ️ Privacitat']];
      if (!TABS.some(([k]) => k === tab)) tab = 'summary';
      let offCloud = null;
      function draw() {
        root.innerHTML = '<div class="parents"><nav class="ptabs">' + TABS.map(([k, l]) => '<button class="ptab ' + (k === tab ? 'on' : '') + '" data-t="' + k + '">' + l + '</button>').join('') +
          (viewing ? '<button class="ptab exit" data-t="endview">↩ Sortir de la consulta</button>' : '<button class="ptab exit" data-t="exit">↩ Tornar al joc</button>') + '</nav><section class="pbody"></section></div>';
        U.$$('.ptab', root).forEach((b) => { b.onclick = () => {
          if (b.dataset.t === 'exit') return OM.ui.go('home');
          if (b.dataset.t === 'endview') { OM.store.endView(); return OM.ui.go('parents', { ok: true, tab: 'account' }); }
          tab = b.dataset.t; draw();
        }; });
        const body = U.$('.pbody', root);
        if (offCloud) { offCloud(); offCloud = null; }
        ({ summary, concepts, stops, history, settings, goals: OM.bonus.parentsGoals, account, voices, backup, about })[tab](body);
        if (viewing) body.insertAdjacentHTML('afterbegin', '<p class="viewbanner">👀 Consulta (només lectura): <b>' + U.esc(OM.store.viewLabel) + '</b></p>');
      }

      /* v2.28: propostes de curs dels mons on s'ha superat tota la prova de nivell */
      const promoBox = () => AREAS.filter((a) => OM.practice.promo(a)).map((a) => {
        const g = C().GRADE_NAME[OM.practice.promo(a)];
        return '<div class="warnbox promo"><p>🎓 ' + U.esc(U.cap(OM.artName())) + ' ha superat tota la prova de nivell de <b>' + C().GRADE_NAME[C().gradeOf(a)] + '</b> a ' + C().worlds[a].icon + ' <b>' + NAME[a] + '</b>. Hi pot fer ' + g + ' només en aquest món. El que ja ha jugat no es perd, i es pot tornar a canviar a Configuració.</p>' +
          (OM.store.readOnly ? '' : '<button class="btn sm primary" data-promo="' + a + '">Passar a ' + g + '</button> <button class="btn sm" data-promono="' + a + '">Ara no</button>') + '</div>';
      }).join('');
      let promoT = 0;   // en respondre'n una, la següent puja al seu lloc: un doble clic no l'ha de respondre també (ni prémer «Tornar tots els mons al principi»)
      const bindPromo = (b) => {
        const answer = (area, yes) => {
          if (Date.now() - promoT < 700) return;
          promoT = Date.now();
          OM.practice.promote(area, yes); OM.ui.toast('✅ Desat'); draw();
        };
        U.$$('[data-promo]', b).forEach((x) => { x.onclick = () => answer(x.dataset.promo, true); });
        U.$$('[data-promono]', b).forEach((x) => { x.onclick = () => answer(x.dataset.promono, false); });
      };

      function summary(b) {
        const s = OM.store.state;
        const today = sumDays([U.dayKey()]), week = sumDays(lastDays(7)), month = sumDays(lastDays(30));
        const hist = s.history;
        const n = hist.reduce((a, h) => a + h.n, 0), f = hist.reduce((a, h) => a + h.first, 0);
        const weeks = [];
        for (let w = 7; w >= 0; w--) {
          const keys = []; for (let i = 0; i < 7; i++) { const d = new Date(); d.setDate(d.getDate() - w * 7 - i); keys.push(U.dayKey(d)); }
          const t = sumDays(keys);
          const d0 = new Date(); d0.setDate(d0.getDate() - w * 7 - 6);
          weeks.push({ label: d0.getDate() + '/' + (d0.getMonth() + 1), v: { read: t.read / 60000, math: t.math / 60000, en: t.en / 60000, logic: (t.logic || 0) / 60000, feel: (t.feel || 0) / 60000, sci: (t.sci || 0) / 60000, soc: (t.soc || 0) / 60000, robot: (t.robot || 0) / 60000, art: (t.art || 0) / 60000, abac: (t.abac || 0) / 60000, play: t.play / 60000 } });
        }
        const trend = lastDays(30).map((k) => { const r = s.stats.daily[k]; const d = new Date(k + 'T12:00'); return { label: d.getDate() + '/' + (d.getMonth() + 1), v: r && r.ex ? (r.first / r.ex) * 100 : null }; });
        const recs = OM.adaptive.recommend(6);
        b.innerHTML = '<h2>Resum de l\'aprenentatge ' + U.esc(OM.deName()) + '</h2>' + promoBox() +
          '<div class="kpis">' +
          kpi('Avui', U.fmtMin(today.total)) + kpi('Últims 7 dies', U.fmtMin(week.total)) + kpi('Últims 30 dies', U.fmtMin(month.total)) +
          kpi('Curs', s.profile.grade ? C().GRADE_LONG[s.profile.grade] : 'Sense triar') + kpi('Parades fetes (' + AREAS.length + ' mons)', AREAS.reduce((t, a) => t + C().worlds[a].units.filter((u) => C().unitProgress(u).plays).length, 0) + ' / ' + AREAS.reduce((t, a) => t + C().worlds[a].units.length, 0)) +
          kpi('Encerts al primer intent', n ? Math.round((f / n) * 100) + '%' : '—') + kpi('Activitats fetes', hist.length) + kpi('Dies d\'aprenentatge', s.meta.days.length) +
          kpi('Última sessió', U.fmtDate(s.meta.lastSession)) + kpi('Última còpia exportada', s.meta.lastExport ? U.fmtDate(s.meta.lastExport) : '⚠️ Mai') + '</div>' +
          '<div class="areas">' + AREAS.map((a) => {
            const units = C().units(a), done = units.filter((u) => C().unitProgress(u).plays).length;
            const lv = OM.adaptive.areaLevel(a), mp = OM.adaptive.areaMastery(a);
            const cs = C().concepts(a).map((u) => OM.adaptive.status(u.concept));
            return '<div class="acard" style="--c:' + COL[a] + '"><h3>' + C().worlds[a].icon + ' ' + NAME[a] + '</h3>' +
              '<p>Nivell mitjà <b>' + lv.toFixed(1).replace('.', ',') + '</b> / 5 · Domini <b>' + Math.round(mp * 100) + '%</b></p>' +
              '<div class="meter"><i style="width:' + Math.round((done / Math.max(1, units.length)) * 100) + '%"></i></div><p class="muted">' + done + ' de ' + units.length + ' parades del mapa · ' + U.fmtMin(month[a] || 0) + ' els últims 30 dies</p>' +
              (() => { const hs = hist.filter((h) => h.area === a), nn = hs.reduce((x, h) => x + h.n, 0), ff = hs.reduce((x, h) => x + h.first, 0); return '<p class="muted">Encerts al primer intent: <b>' + (nn ? Math.round((ff / nn) * 100) + '%' : '—') + '</b></p>'; })() +
              '<p class="chips"><span class="chip ok">' + cs.filter((x) => x === 'assolit').length + ' assolits</span><span class="chip mid">' + cs.filter((x) => x === 'aprenent').length + ' en curs</span><span class="chip warn">' + cs.filter((x) => x === 'reforçar').length + ' a reforçar</span></p></div>';
          }).join('') + '</div>' +
          '<div class="charts"><div class="cbox"><h3>Minuts per setmana i àrea</h3>' + barChart(weeks, AREAS.concat(['play']), { unit: ' min', label: 'Minuts per setmana' }) + legend() + '</div>' +
          '<div class="cbox"><h3>Encerts al primer intent (30 dies)</h3>' + lineChart(trend, { label: 'Encerts al primer intent' }) + '</div></div>' +
          logicBox() + typesBox() +
          '<div class="cbox"><h3>Calendari d\'activitat (últimes 20 setmanes)</h3>' + heatmap(20) + '<p class="muted small">Més intens = més minuts aquell dia.</p></div>' +
          '<div class="cbox"><h3>Recomanacions automàtiques</h3><ul class="recs">' + recs.map((r) => '<li><span class="dot" style="background:' + COL[r.area] + '"></span><b>' + U.esc(r.unit.title) + '</b> (' + NAME[r.area] + ') — ' + U.esc(r.reason) + '</li>').join('') + '</ul>' +
          weakList() + '</div>';
        bindPromo(b);
      }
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
        const nn = hs.reduce((x, h) => x + h.n, 0), ff = hs.reduce((x, h) => x + h.first, 0);
        const ms = concepts.map((k) => s.mastery[k]).filter(Boolean);
        const lv = ms.length ? ms.reduce((x, m) => x + m.level, 0) / ms.length : 0;
        const st = concepts.map((k) => (s.mastery[k] ? OM.adaptive.status(k) : '')).filter(Boolean);
        return '<tr><td>' + U.esc(label) + '</td><td>' + hs.length + '</td><td>' + (nn ? Math.round((ff / nn) * 100) + '%' : '—') + '</td><td>' + (lv ? lv.toFixed(1).replace('.', ',') : '—') + '</td><td>' +
          (st.length ? (st.includes('reforçar') ? '<span class="chip warn">a reforçar</span>' : st.every((x) => x === 'assolit') ? '<span class="chip ok">assolit</span>' : '<span class="chip mid">en curs</span>') : '<span class="muted">encara no</span>') + '</td></tr>';
      }
      function logicBox() {
        const s = OM.store.state;
        const pts = [];
        for (let w = 7; w >= 0; w--) {
          const t1 = Date.now() - w * 7 * 864e5, t0 = t1 - 7 * 864e5;
          const hs = s.history.filter((h) => h.area === 'logic' && h.t > t0 && h.t <= t1);
          const nn = hs.reduce((x, h) => x + h.n, 0), ff = hs.reduce((x, h) => x + h.first, 0);
          const d0 = new Date(t0 + 864e5);
          pts.push({ label: d0.getDate() + '/' + (d0.getMonth() + 1), v: nn ? (ff / nn) * 100 : null });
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
          const nn = hs.reduce((x, h) => x + h.n, 0), ff = hs.reduce((x, h) => x + h.first, 0);
          return '<tr><td>' + label + '</td><td>' + hs.length + '</td><td>' + (nn ? Math.round((ff / nn) * 100) + '%' : '—') + '</td><td>' + U.fmtMin(hs.reduce((x, h) => x + (h.dur || 0), 0)) + '</td></tr>';
        }).join('');
        return '<div class="cbox"><h3>Resultats per tipologia d\'activitat (tots els mons)</h3>' + (rows ? '<div class="scroll"><table class="tbl"><thead><tr><th>Tipologia</th><th>Vegades</th><th>Encerts al primer intent</th><th>Temps</th></tr></thead><tbody>' + rows + '</tbody></table></div>' : '<p class="muted">Encara no hi ha activitats.</p>') + '</div>';
      }
      function weakList() {
        const weak = Object.entries(OM.store.state.mastery).filter(([k]) => OM.adaptive.status(k) === 'reforçar');
        if (!weak.length) return '<p class="muted">Cap concepte marcat per reforçar ara mateix.</p>';
        return '<p><b>Conceptes a reforçar:</b> ' + weak.map(([k]) => U.esc(conceptName(k))).join(', ') + '</p>';
      }
      const kpi = (l, v) => '<div class="kpi"><span>' + U.esc(l) + '</span><b>' + U.esc(String(v)) + '</b></div>';
      const legend = () => '<p class="legend">' + AREAS.concat(['play']).map((a) => '<span><i style="background:' + COL[a] + '"></i>' + NAME[a] + '</span>').join('') + '</p>';
      function conceptName(k) {
        const u = AREAS.flatMap((a) => C().worlds[a].units).find((x) => x.concept === k && x.kind === 'lesson');
        if (u) return u.title;
        return ({ 'en.talk': 'Converses en anglès', 'en.stories': 'Contes i cançons en anglès', 'read.stories': 'Comprensió de contes', 'math.games': 'Jocs de números', 'read.games': 'Jocs de lletres', 'en.games': 'Jocs d\'anglès', 'math.review': 'Repassos (portes)', 'read.review': 'Repassos (portes)', 'en.review': 'Repassos (portes)', 'logic.review': 'Repassos de lògica (portes)' })[k] || k;
      }

      function concepts(b) {
        const s = OM.store.state;
        b.innerHTML = '<h2>Progrés per concepte</h2><p class="muted">Cada concepte té el seu propi nivell (1-5). «Domini» és l\'estimació del motor adaptatiu; «primer intent» compta els exercicis resolts sense pistes ni errors.</p>' +
          AREAS.map((a) => {
            const list = C().concepts(a);
            const extra = Object.keys(s.mastery).filter((k) => k.startsWith(a + '.') && !list.some((u) => u.concept === k));
            const rows = list.map((u) => [u.concept, u.icon + ' ' + u.title]).concat(extra.map((k) => [k, conceptName(k)]));
            return '<h3 style="color:' + COL[a] + '">' + C().worlds[a].icon + ' ' + NAME[a] + '</h3><div class="scroll"><table class="tbl"><thead><tr><th>Concepte</th><th>Estat</th><th class="r">Nivell</th><th class="r">Domini</th><th class="r">Exercicis</th><th class="r">Primer intent</th><th class="r">Amb ajuda</th><th>Últim cop</th></tr></thead><tbody>' +
              rows.map(([k, title]) => {
                const m = s.mastery[k]; const st = OM.adaptive.status(k);
                return '<tr><td>' + U.esc(title) + '</td><td><span class="chip ' + ({ assolit: 'ok', aprenent: 'mid', 'reforçar': 'warn', nou: '' })[st] + '">' + st + '</span></td><td class="r">' + (m ? U.esc(m.level) : '—') + '</td><td class="r">' + (m ? Math.round(m.p * 100) + '%' : '—') + '</td><td class="r">' + (m ? U.esc(m.n) : 0) + '</td><td class="r">' + (m && m.n ? Math.round((m.first / m.n) * 100) + '%' : '—') + '</td><td class="r">' + (m ? U.esc(m.hinted + m.fails) : 0) + '</td><td>' + (m && m.lastSeen ? U.fmtDate(m.lastSeen) : '—') + '</td></tr>';
              }).join('') + '</tbody></table></div>';
          }).join('') +
          '<h3>Vocabulari i lletres (repetició espaiada)</h3>' + srsSummary();
      }
      function srsSummary() {
        const s = OM.store.state.srs, today = U.dayNumber();
        const groups = { 'en:': 'Paraules d\'anglès', 'ca:w:': 'Paraules en català', 'ca:l:': 'Lletres', 'ca:s:': 'Síl·labes' };
        return '<div class="scroll"><table class="tbl"><thead><tr><th>Grup</th><th class="r">Vistos</th><th class="r">Consolidats (caixa ≥ 4)</th><th class="r">Repassos pendents avui</th></tr></thead><tbody>' +
          Object.entries(groups).map(([p, n]) => { const it = Object.entries(s).filter(([k, v]) => k.startsWith(p) && v.seen); return '<tr><td>' + n + '</td><td class="r">' + it.length + '</td><td class="r">' + it.filter(([, v]) => v.box >= 4).length + '</td><td class="r">' + it.filter(([, v]) => v.due <= today).length + '</td></tr>'; }).join('') + '</tbody></table></div>';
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

      function history(b) {
        const s = OM.store.state;
        const h = s.history.slice(-300).reverse();
        b.innerHTML = '<h2>Historial d\'activitats</h2><div class="cbox">' + heatmap(26) + '</div>' +
          '<div class="scroll"><table class="tbl"><thead><tr><th>Data</th><th>Àrea</th><th>Activitat</th><th class="r">Durada</th><th class="r">Exercicis</th><th class="r">1r intent</th><th class="r">Pistes</th><th class="r">Errors</th><th class="r">★</th></tr></thead><tbody>' +
          (h.length ? h.map((x) => { const u = C().unit(x.unit); return '<tr><td>' + U.fmtDate(x.t) + '</td><td><span class="dot" style="background:' + (COL[x.area] || '#999') + '"></span>' + U.esc(NAME[x.area] || x.area) + '</td><td>' + U.esc(u ? u.icon + ' ' + u.title : x.kind === 'daily' ? '🎁 Repte del dia' : OM.practice.extraName(x.unit) || x.unit) + '</td><td class="r">' + Math.max(1, Math.round(x.dur / 60000)) + ' min</td><td class="r">' + U.esc(x.n) + '</td><td class="r">' + U.esc(x.first) + '</td><td class="r">' + U.esc(x.hints) + '</td><td class="r">' + U.esc(x.errors) + '</td><td class="r">' + '★'.repeat(U.clamp(Number(x.stars) || 0, 0, 3)) + '</td></tr>'; }).join('') : '<tr><td colspan="9" class="muted">Encara no hi ha activitats.</td></tr>') +
          '</tbody></table></div>';
      }

      function settings(b) {
        const ahead = AREAS.filter((a) => OM.practice.fromGroup(a) > 0 || C().startsAbove(a));   // mons que comencen més endavant, o amb tot el curs obert
        const st = OM.store.state.settings;
        b.innerHTML = '<h2>Configuració</h2><form class="pform" onsubmit="return false">' +
          '<fieldset><legend>Perfil</legend><label>Nom <input id="s-name" maxlength="30" value="' + U.esc(OM.store.state.profile.name) + '"></label>' +
          '<label>És <select id="s-gender"><option value="f"' + (OM.store.state.profile.gender !== 'm' ? ' selected' : '') + '>una nena</option><option value="m"' + (OM.store.state.profile.gender === 'm' ? ' selected' : '') + '>un nen</option></select></label>' +
          '<p class="muted small">' + U.esc(OM.PetArt()) + ' ho fa servir per dir, per exemple, «exploradora» o «explorador».</p></fieldset>' +
          '<fieldset><legend>Curs</legend><label>Curs que fa ' + U.esc(OM.artName()) + ' <select id="s-grade">' + gradeOptions(OM.store.state.profile.grade, OM.store.state.profile.grade ? null : ['', 'Sense triar']) + '</select></label>' +
          chk('s-next', 'Mostrar també les parades del curs següent («Reptes per a valents»)', st.showNext) +
          '<p class="muted small">El curs decideix quins mons i quines parades surten al mapa: les del curs i, per repassar, les del curs anterior. El progrés no es perd mai: les parades fetes d\'altres cursos es conserven i tornen a sortir quan toquen. A «Curs de cada món» es pot posar un curs diferent per a un món.</p>' +
          chk('s-abac', 'Mostrar el món de l\'àbac també a I3 i I4', st.showAbac) +
          chk('s-abwood', 'Àbac amb aspecte clàssic (marc negre i boles taronja, com un àbac de debò)', st.abacLook === 'wood') +
          '<label>El camí de l\'àbac comença a <select id="s-abfrom">' + OM.practice.groups('abac').map((x) => '<option value="' + x.i + '"' + (x.i === OM.practice.fromGroup('abac') ? ' selected' : '') + '>' + (x.i ? 'l\'etapa ' + x.no + ': ' + U.esc(x.name) : 'el principi') + '</option>').join('') + '</select></label>' +
          '<p class="muted small">Qui ja sap fer servir l\'àbac pot començar més endavant. Les parades d\'abans queden obertes; no es marca res com a jugat.</p>' +
          '<p class="muted small">El món de l\'àbac surt sempre d\'I5 a 6è i té un camí propi: tothom comença per la primera etapa, faci el curs que faci.</p></fieldset>' +
          '<fieldset><legend>Prova de nivell i informe</legend>' + promoBox() +
          '<p class="muted small">Al mapa de cada món, el botó 🎓 fa una prova de nivell: un cop al dia, mentre quedin temes del curs per començar. No hi és si aquell món té poques lliçons d\'aquest curs, si ja el té tot obert o si hi ha una proposta per respondre. Si surt bé, el camí comença més endavant. A cada tema es perdona un error o una pista. Si se supera tota i aquell món té curs següent, aquí es proposa passar-hi. ' +
          (ahead.length ? 'Ara comencen més endavant: <b>' + ahead.map((a) => NAME[a]).join(', ') + '</b>. <button class="btn sm" id="s-startreset">↺ Tornar tots els mons al principi</button>' : 'Ara tots els mons comencen pel principi.') + '</p>' +
          chk('s-share', 'Compartir l\'informe per parades amb qui ha creat aquest compte', st.shareProgress) +
          '<p class="muted small">Només les dades de joc de cada parada (partides, encerts, pistes, errors i temps), per millorar l\'aplicació. Ni la configuració, ni la casa, ni res més. Es pot desactivar quan es vulgui.</p></fieldset>' +
          '<fieldset><legend>El drac</legend><label>Nom del drac <input id="s-petname" maxlength="20" value="' + U.esc(OM.petName()) + '"></label>' +
          '<label>És <select id="s-petgender"><option value="m"' + (!OM.pet().fem ? ' selected' : '') + '>un drac (en ' + U.esc(OM.petName()) + ')</option><option value="f"' + (OM.pet().fem ? ' selected' : '') + '>una dragona (la ' + U.esc(OM.petName()) + ')</option></select></label>' +
          '<p class="muted small">El nom surt a la pantalla del drac, a la botiga i en el que diu. Si el nom comença per vocal es diu «l\'…».</p></fieldset>' +
          OM.albumArt.parentsFieldset() +   // v2.14: tema de l'àlbum, equip i carta especial
          '<fieldset><legend>Idioma ' + U.esc(OM.dePet()) + '</legend>' +
          '<label>' + U.esc(OM.PetArt()) + ' parla en <select id="s-fumetlang"><option value="ca"' + (st.fumetLang !== 'en' ? ' selected' : '') + '>Català</option><option value="en"' + (st.fumetLang === 'en' ? ' selected' : '') + '>Anglès americà (English)</option></select></label>' +
          '<label>Al món de l\'anglès <select id="s-eninstr"' + (st.fumetLang === 'en' ? ' disabled' : '') + '>' + [['auto', 'Automàtic: més anglès a mesura que avança (recomanat)'], ['ca', 'Sempre en català'], ['en', 'Sempre en anglès (les pistes, en català)']].map(([v, l]) => '<option value="' + v + '"' + (st.enInstr === v ? ' selected' : '') + '>' + l + '</option>').join('') + '</select></label>' +
          '<p class="muted small">L\'idioma ' + U.esc(OM.dePet()) + ' canvia les instruccions, pistes, felicitacions i missatges de tota l\'aplicació (lletres, números, anglès, botiga i jocs). El que s\'aprèn no canvia: les lletres, paraules i contes de lectura continuen en català, i el vocabulari d\'anglès, en anglès. Els menús i aquest panell es mantenen en català. Quan parla en anglès, el món de l\'anglès també és sempre en anglès.</p>' +
          '<button class="btn sm" id="s-lang-test" type="button">▶ Escoltar un exemple</button></fieldset>' +
          '<fieldset><legend>PIN dels pares</legend><label>PIN nou (4-8 xifres) <input id="s-pin" inputmode="numeric" maxlength="8" placeholder="••••"></label><button class="btn" id="s-pin-save">Desar PIN</button></fieldset>' +
          '<fieldset><legend>Temps de joc</legend><label>Temps màxim diari <select id="s-max">' + [0, 10, 15, 20, 30, 45, 60, 90].map((m) => '<option value="' + m + '"' + (st.maxDailyMinutes === m ? ' selected' : '') + '>' + (m ? m + ' minuts' : 'Sense límit') + '</option>').join('') + '</select></label><p class="muted small">En arribar al límit, quan acabi l\'activitat en curs, ' + U.esc(OM.petArt()) + ' proposa descansar.</p></fieldset>' +
          '<fieldset><legend>So</legend>' + chk('s-sfx', 'Efectes sonors', st.sfx) + chk('s-music', 'Música ambiental', st.music) + chk('s-auto', 'Llegir les instruccions automàticament', st.autoInstructions) +
          range('s-vol', 'Volum', st.volume, 0, 1, 0.05) + range('s-rca', 'Velocitat de la veu catalana', st.rateCa, 0.6, 1.3, 0.02) + range('s-ren', 'Velocitat de la veu anglesa', st.rateEn, 0.6, 1.3, 0.02) + '</fieldset>' +
          '<fieldset><legend>Respondre</legend>' + chk('s-confirm', 'Confirmar cada resposta amb el botó ✔', st.confirmTap !== false) +
          '<p class="muted small">Tocar una resposta la tria (i la diu en veu alta, si això no dona la solució) i ✔ la dona per bona: un toc sense voler no compta com a error. Si es desactiva, les preguntes es responen amb un sol toc.</p></fieldset>' +
          '<fieldset><legend>Tipus de lletra</legend><label>Lletra <select id="s-case">' +
          [['auto', 'Automàtic: lletra de pal fins a superar la parada «Majúscules i minúscules»'], ['upper', 'Lletra de pal (MAJÚSCULES)'], ['lower', 'Majúscules i minúscules']].map(([v, l]) => '<option value="' + v + '"' + (st.letterCase === v ? ' selected' : '') + '>' + l + '</option>').join('') + '</select></label>' +
          '<p class="muted small">S\'aplica a tot el que veu l\'infant: botons, menús, la bombolla ' + U.esc(OM.dePet()) + ', exercicis, contes i paraules en anglès. Aquest panell no canvia. Els exercicis que ensenyen les minúscules les continuen mostrant.</p></fieldset>' +
          '<fieldset><legend>Curs de cada món</legend><p class="muted small">Cada món segueix el curs general. Si un món li costa o li va massa fàcil, trieu-hi un altre curs. Si hi va avançat, tornarà a seguir el curs general quan aquest l\'atrapi. Dins de cada curs, la dificultat dels exercicis s\'adapta sola.</p>' +
          AREAS.filter((a) => !C().worlds[a].path).map((a) => '<label>' + C().worlds[a].icon + ' ' + NAME[a] + ' <select data-agrade="' + a + '">' + gradeOptions((st.areaGrade || {})[a] || '', ['', 'Com el curs general' + (OM.store.state.profile.grade ? ' (' + C().GRADE_NAME[OM.store.state.profile.grade] + ')' : '')]) + '</select></label>').join('') + '</fieldset>' +
          '<fieldset><legend>Mapa</legend>' + chk('s-unlock', 'Desbloquejar totes les parades del mapa', st.unlockAll) + '</fieldset>' +
          '<fieldset><legend>Reconeixement de veu (opcional)</legend>' + chk('s-sr', 'Activar el micròfon a «Escolta i repeteix»', st.speechRecognition) +
          '<p class="muted small">' + (OM.listen.supported ? 'Disponible en aquest navegador.' : 'Aquest navegador no ofereix reconeixement de veu.') + ' Atenció: a Chrome l\'àudio s\'envia als servidors de Google per transcriure\'l, i a Safari als d\'Apple. L\'aplicació no grava ni desa la veu, i el resultat <b>no</b> és una avaluació fiable de la pronunciació.</p></fieldset>' +
          '<fieldset><legend>Activitats actives</legend><p class="muted small">Desmarqueu les parades que no vulgueu que apareguin al mapa.</p>' +
          AREAS.map((a) => '<details><summary>' + C().worlds[a].icon + ' ' + NAME[a] + '</summary><div class="unitlist">' + C().worlds[a].units.slice().sort((x, y) => x.gi - y.gi || x.index - y.index).map((u) => '<label class="ul"><input type="checkbox" data-unit="' + u.id + '"' + (st.disabled.includes(u.id) ? '' : ' checked') + '> ' + (C().worlds[a].path ? '' : '<small class="ul-g">' + gradeName(u.g) + '</small> ') + u.icon + ' ' + U.esc(u.title) + (u.kind !== 'lesson' ? ' <small>(' + u.kind + ')</small>' : '') + '</label>').join('') + '</div></details>').join('') + '</fieldset>' +
          '</form>';
        const save = (fn) => { OM.store.change(fn, { now: true, reason: 'configuració' }); OM.ui.toast('Desat ✔'); };
        OM.albumArt.bindParents(b, save);
        const syncChild = () => { const id = OM.cloud.linkedChildId(); if (id) OM.cloud.updateChild(id, { name: OM.store.state.profile.name, gender: OM.store.state.profile.gender }).catch((er) => OM.ui.toast(er.message)); };
        U.$('#s-name', b).onchange = (e) => { save((s) => { s.profile.name = e.target.value.replace(/[<>]/g, '').trim().slice(0, 30) || 'Ona'; s.profile.nameSet = true; }); OM.setDocTitle(); syncChild(); };
        U.$('#s-gender', b).onchange = (e) => { save((s) => { s.profile.gender = e.target.value; }); OM.setDocTitle(); syncChild(); };
        U.$('#s-petname', b).onchange = (e) => { save((s) => { s.inventory.pet.name = e.target.value.replace(/[<>]/g, '').trim().slice(0, 20) || 'Marrac'; }); draw(); };
        U.$('#s-petgender', b).onchange = (e) => { save((s) => { s.inventory.pet.gender = e.target.value; }); draw(); };
        U.$('#s-pin-save', b).onclick = () => { const v = U.$('#s-pin', b).value.replace(/\D/g, ''); if (v.length < 4) return OM.ui.toast('El PIN ha de tenir com a mínim 4 xifres'); save((s) => { s.settings.pin = v; s.settings.pinChanged = true; }); U.$('#s-pin', b).value = ''; };
        U.$('#s-max', b).onchange = (e) => save((s) => { s.settings.maxDailyMinutes = +e.target.value; });
        U.$('#s-sfx', b).onchange = (e) => save((s) => { s.settings.sfx = e.target.checked; });
        U.$('#s-music', b).onchange = (e) => { save((s) => { s.settings.music = e.target.checked; }); OM.sound.music(e.target.checked); };
        U.$('#s-confirm', b).onchange = (e) => save((s) => { s.settings.confirmTap = e.target.checked; });
        U.$('#s-auto', b).onchange = (e) => save((s) => { s.settings.autoInstructions = e.target.checked; });
        U.$('#s-vol', b).onchange = (e) => save((s) => { s.settings.volume = +e.target.value; });
        U.$('#s-rca', b).onchange = (e) => { save((s) => { s.settings.rateCa = +e.target.value; }); OM.speech.ca('Hola, ' + OM.store.name + '! Així parlo en català.'); };
        U.$('#s-ren', b).onchange = (e) => { save((s) => { s.settings.rateEn = +e.target.value; }); OM.speech.en('Hello! This is how I speak English.'); };
        U.$('#s-case', b).onchange = (e) => { save((s) => { s.settings.letterCase = e.target.value; }); OM.text.apply(); };
        const langSample = () => {
          const L = Math.round(OM.adaptive.areaLevel('en'));
          OM.speech.say([OM.L('Hola, ' + OM.store.name + '! Quantes pomes hi ha?', 'Hi, ' + OM.store.name + '! How many apples are there?')]
            .concat(OM.gen._enInstr(L, 'Escolta i toca el dibuix correcte.', 'Listen and find it.'), [{ text: 'apple', lang: 'en' }, OM.mascot.praise(OM.enLang.english(L))]));
        };
        U.$('#s-fumetlang', b).onchange = (e) => { save((s) => { s.settings.fumetLang = e.target.value; }); U.$('#s-eninstr', b).disabled = e.target.value === 'en'; langSample(); };
        U.$('#s-eninstr', b).onchange = (e) => { save((s) => { s.settings.enInstr = e.target.value; }); langSample(); };
        U.$('#s-lang-test', b).onclick = langSample;
        U.$('#s-unlock', b).onchange = (e) => save((s) => { s.settings.unlockAll = e.target.checked; });
        U.$('#s-sr', b).onchange = (e) => save((s) => { s.settings.speechRecognition = e.target.checked; });
        U.$$('[data-agrade]', b).forEach((sel) => { 
          const area = sel.dataset.agrade;
          sel.onchange = () => {
            save((s) => { if (sel.value) s.settings.areaGrade[area] = sel.value; else delete s.settings.areaGrade[area]; });
            // Les propostes i els mons que comencen més endavant depenen del curs: es torna a dibuixar sense moure el selector ni perdre un PIN a mig escriure.
            const y = sel.getBoundingClientRect().top, pin = U.$('#s-pin', b).value;
            settings(b);
            U.$('#s-pin', b).value = pin;
            const now = U.$('[data-agrade="' + area + '"]', b);
            now.focus({ preventScroll: true }); window.scrollBy(0, now.getBoundingClientRect().top - y);
          };
        });
        U.$('#s-grade', b).onchange = (e) => {
          if (!e.target.value) return;
          save((s) => C().setGrade(s, e.target.value));
          const id = OM.cloud.linkedChildId(); if (id) OM.cloud.updateChild(id, { grade: e.target.value }).catch(() => {});
          draw();
        };
        U.$('#s-abac', b).onchange = (e) => save((s) => { s.settings.showAbac = e.target.checked; });
        U.$('#s-abwood', b).onchange = (e) => save((s) => { s.settings.abacLook = e.target.checked ? 'wood' : 'color'; });
        U.$('#s-abfrom', b).onchange = (e) => { OM.practice.setFrom('abac', Number(e.target.value)); OM.ui.toast('✅ Desat'); };
        U.$('#s-share', b).onchange = (e) => save((s) => { s.settings.shareProgress = e.target.checked; });
        bindPromo(b);
        const sr = U.$('#s-startreset', b); if (sr) sr.onclick = () => { if (Date.now() - promoT < 700) return; OM.store.change((s) => { s.settings.startAt = {}; }, { now: true }); OM.ui.toast('✅ Desat'); settings(b); };
        U.$('#s-next', b).onchange = (e) => save((s) => { s.settings.showNext = e.target.checked; });
        U.$$('[data-unit]', b).forEach((c) => { c.onchange = () => save((s) => { const id = c.dataset.unit; s.settings.disabled = s.settings.disabled.filter((x) => x !== id); if (!c.checked) s.settings.disabled.push(id); }); });
      }
      const chk = (id, l, v) => '<label class="chk"><input type="checkbox" id="' + id + '"' + (v ? ' checked' : '') + '> ' + l + '</label>';
      const range = (id, l, v, a, b2, s) => '<label>' + l + ' <input type="range" id="' + id + '" min="' + a + '" max="' + b2 + '" step="' + s + '" value="' + v + '"></label>';

      function voices(b) {
        const vs = OM.speech.refresh();
        const st = OM.store.state.settings;
        const opts = (list, cur) => '<option value="">Automàtica (la millor disponible)</option>' + list.map((n) => '<option' + (n === cur ? ' selected' : '') + '>' + U.esc(n) + '</option>').join('');
        const ona = OM.onaVoice;
        const caNames = (ona.installed ? [ona.NAME] : []).concat(vs.caList);
        b.innerHTML = '<h2>Veus</h2>' +
          '<div class="vgrid"><div class="cbox"><h3>Català (ca-ES) <span data-vok="ca"></span></h3>' + (caNames.length ? '<label>Veu <select id="v-ca">' + opts(caNames, st.voiceCa) + '</select></label>' : '<p>No s\'ha trobat cap veu catalana al dispositiu. Podeu baixar la veu «Ona» aquí sota; si no, l\'aplicació mostrarà el text en pantalla i no farà servir cap veu d\'una altra llengua.</p>') + '<button class="btn" id="t-ca">▶ Provar</button><div id="v-ona"></div></div>' +
          '<div class="cbox"><h3>Anglès americà (en-US) <span data-vok="en"></span></h3>' + (vs.enList.length ? '<label>Veu <select id="v-en">' + opts(vs.enList, st.voiceEn) + '</select></label>' : '<p>No s\'ha trobat cap veu en-US.</p>') + '<button class="btn" id="t-en">▶ Provar</button> <button class="btn" id="t-en-s">🐢 Provar lent</button></div></div>' +
          '<p><button class="btn" id="v-refresh">🔄 Tornar a buscar veus</button> <button class="btn primary" id="v-help">❓ Com instal·lar les veus (iPad, Android, Mac, Windows)</button></p>' +
          '<p class="muted">La pronunciació depèn de la veu del sistema. La síntesi de veu no pronuncia bé fonemes aïllats; per això l\'aplicació ensenya el so de les lletres amb síl·labes i paraules.</p>';
        // Veu «Ona»: es baixa un sol cop, en segon pla, i es pot continuar fent servir l'app mentrestant.
        const mb = Math.round(ona.TOTAL / 1e6) + ' MB';
        const drawOna = () => {
          const o = U.$('#v-ona', b);
          if (!o) return;
          // Mentre baixa només canvia el progrés: si es refés el botó, a la tauleta es perdria el toc d'«Aturar».
          if (ona.progress !== null && U.$('#v-ona-stop', o)) { U.$('b span', o).textContent = Math.round(ona.progress * 100); U.$('progress', o).value = ona.progress; return; }
          const bad = ona.error ? '<p class="small">⚠️ No ha funcionat: ' + U.esc(ona.error) + '. Mentrestant parla la veu del dispositiu.</p>' : '';
          if (!ona.supported) o.innerHTML = '';
          else if (ona.progress !== null) o.innerHTML = '<p><b>⬇️ Baixant la veu «Ona»… <span>' + Math.round(ona.progress * 100) + '</span>%</b><br><progress max="1" value="' + ona.progress + '"></progress></p><p class="muted small">Podeu sortir d\'aquí i continuar jugant; no tanqueu l\'aplicació. Mentrestant parla la veu de sempre.</p><button class="btn sm" id="v-ona-stop">Aturar la baixada</button>';
          else if (ona.installed) o.innerHTML = bad + '<p class="muted small">Veu «Ona» baixada (' + mb + '). ' + (!ona.chosen() ? 'Trieu-la a la llista per fer-la servir.' : ona.ready ? 'És la que parla ara, també sense connexió.' : ona.error ? '' : 'S\'està preparant…') + '</p><button class="btn sm" id="v-ona-del">🗑️ Esborrar-la d\'aquest dispositiu</button>';
          else o.innerHTML = bad + '<p>L\'aplicació té una veu catalana pròpia, la veu <b>«Ona»</b>. Es baixa un sol cop a cada dispositiu i després funciona sense connexió.</p><button class="btn primary" id="v-ona-get">⬇️ Baixar la veu «Ona» (' + mb + ')</button><p class="muted small">Millor amb Wi-Fi. No s\'envia res enlloc: la veu es fa dins del dispositiu. Veu lliure de Piper, amb dades de la UPC i FestCat (CC BY-SA 3.0 ES).</p>';
          const on = (id, fn) => { const x = U.$('#' + id, o); if (x) x.onclick = fn; };
          on('v-ona-get', async () => {
            if (!(await ona.download())) return;
            sv('voiceCa', ona.NAME); ona.unlock();
            OM.ui.toast('La veu «Ona» ja és a punt ✔');
            if (b.isConnected && U.$('#v-ona', b)) voices(b);
            await ona.load().catch(() => {});
          });
          on('v-ona-stop', () => ona.cancelDownload());
          on('v-ona-del', async () => { OM.speech.cancel(); sv('voiceCa', ''); await ona.remove(); voices(b); });
        };
        drawOna();
        if (voices.off) voices.off();
        voices.off = OM.bus.on('ona', () => { if (b.isConnected && U.$('#v-ona', b)) drawOna(); else { voices.off(); voices.off = null; } });
        const sv = (k, v) => OM.store.change((s) => { s.settings[k] = v; }, { now: true });
        if (U.$('#v-ca', b)) U.$('#v-ca', b).onchange = async (e) => { sv('voiceCa', e.target.value); marks(); if (ona.chosen()) { ona.unlock(); drawOna(); await ona.load().catch(() => {}); } OM.speech.ca('Hola, ' + OM.store.name + '! Sóc ' + OM.petArt() + '.'); };
        if (U.$('#v-en', b)) U.$('#v-en', b).onchange = (e) => { sv('voiceEn', e.target.value); OM.speech.en('Hello, ' + OM.store.name + '! My favorite color is purple.'); };
        // «Provar» pot descobrir que una veu falla o que ja funciona: la marca canvia sola mentre la pestanya és oberta.
        const marks = () => {
          const els = U.$$('[data-vok]', b);
          if (!els.length || !b.isConnected) { OM.bus.off('voices', marks); return; }
          const now = OM.speech.status();
          els.forEach((el) => { el.textContent = now[el.dataset.vok] ? '✅' : '❌'; });
        };
        OM.bus.on('voices', marks); marks();
        U.$('#t-ca', b).onclick = testCa;
        U.$('#t-en', b).onclick = testEn;
        U.$('#t-en-s', b).onclick = () => OM.speech.say([{ text: 'elevator, candy, soccer', lang: 'en', slow: true }]);
        U.$('#v-refresh', b).onclick = () => { OM.speech.refresh(); draw(); };
        U.$('#v-help', b).onclick = voiceHelp;
      }

      async function backup(b) {
        const s = OM.store.state, sm = OM.store.storage;
        const snaps = await sm.listSnapshots();
        const est = await sm.estimate();
        const link = s.cloud || {}, strange = (childId) => !!link.childId && childId !== link.childId;   // v2.27: la còpia no és de qui juga ara
        // Una còpia d'un altre infant del compte no pot substituir el progrés de qui juga ara (ni el seu al núvol).
        const ofOther = (id) => strange(id) && !!OM.cloud && (!OM.cloud.childrenKnown || OM.cloud.children.some((c) => c.id === id));
        // Una còpia que no és seva (un fitxer d'un altre infant, feta abans de tenir compte o d'un infant que ja no hi és) passa a ser de qui juga: continua vinculat i amb el seu nom.
        const adopt = (st) => {
          if (!link.childId) st.cloud = { childId: '', parentId: '' };   // encara no s'ha triat qui juga: no ha de tocar el núvol de ningú
          else if (strange((st.cloud || {}).childId)) { st.cloud = { childId: link.childId, parentId: link.parentId }; st.profile = U.clone(s.profile); }
          return st;
        };
        const unsaved = () => OM.ui.modal({ title: '⚠️ No s\'ha pogut desar la instantània', html: '<p>Potser no queda espai en aquest dispositiu. Si continueu, no podreu recuperar el progrés que té ara <b>' + U.esc(s.profile.name) + '</b>. És millor exportar-ne abans una còpia.</p>', buttons: [{ label: 'Cancel·lar', value: false }, { label: 'Continuar sense còpia', value: true, cls: 'danger' }], cancelValue: false });
        const strangeNote = (name, childId) => !childId ? '<p class="warnbox">Aquesta còpia es va fer sense cap infant del compte triat. Comproveu que és de <b>' + U.esc(s.profile.name) + '</b>: el progrés que té ara se substituirà.</p>' : '<p class="warnbox">Aquesta còpia no és d\'aquest infant. El progrés de <b>' + U.esc(name) + '</b> passarà a ser el de <b>' + U.esc(s.profile.name) + '</b>, i el que té ara ' + U.esc(s.profile.name) + ' se substituirà.</p>';
        b.innerHTML = '<h2>Còpies de seguretat</h2>' +
          '<div class="kpis">' + kpi('Magatzem principal', sm.primary + (sm.ls.ok ? ' + mirall localStorage' : '')) + kpi('Emmagatzematge persistent', sm.persisted ? 'Sí' : 'No garantit') +
          kpi('Últim desament', U.fmtDate(sm.lastSaved)) + kpi('Última còpia exportada', s.meta.lastExport ? U.fmtDate(s.meta.lastExport) : '⚠️ Mai') + kpi('Versió de dades', 'v' + s.schemaVersion + ' (app ' + OM.VERSION + ')') + (est ? kpi('Espai utilitzat', (est.usage / 1024).toFixed(0) + ' KB') : '') + '</div>' +
          (!s.meta.lastExport || Date.now() - s.meta.lastExport > 30 * 864e5 ? '<p class="warnbox">Us recomanem exportar una còpia com a mínim un cop al mes i guardar-la fora de l\'ordinador (per exemple, al núvol personal). Esborrar les dades del navegador també esborra el progrés.</p>' : '') +
          '<div class="bkbtns"><button class="btn primary big" id="b-exp">⬇️ Exportar progrés (JSON)</button><button class="btn big" id="b-imp">⬆️ Importar còpia</button><input type="file" id="b-file" accept=".json,application/json" hidden>' +
          '<button class="btn big" id="b-csv">📈 Exportar estadístiques (CSV)</button><button class="btn big" id="b-snap">📸 Crear instantània ara</button></div>' +
          '<h3>Instantànies locals automàtiques</h3><p class="muted small">Es creen en obrir l\'app, després d\'activitats (com a màxim cada 30 min), abans d\'importar, de restablir i de migrar dades. Es conserven les 15 últimes.</p>' +
          '<div class="scroll"><table class="tbl"><thead><tr><th>Data</th><th>Infant</th><th>Motiu</th><th class="r">Mida</th><th></th></tr></thead><tbody>' +
          (snaps.length ? snaps.map((x) => '<tr><td>' + U.fmtDate(x.t) + '</td><td>' + U.esc(x.name || '—') + '</td><td>' + U.esc(x.reason) + '</td><td class="r">' + (x.size / 1024).toFixed(1) + ' KB</td><td>' + (ofOther(x.childId) ? '<small class="muted">Trieu primer: ' + U.esc(x.name) + '</small>' : '<button class="btn sm" data-snap="' + x.id + '">Restaurar</button>') + '</td></tr>').join('') : '<tr><td colspan="5" class="muted">Encara no n\'hi ha.</td></tr>') + '</tbody></table></div>' +
          '<h3>Sincronització al núvol</h3><p class="muted">' + (link.childId ? 'El progrés de ' + U.esc(s.profile.name) + ' també es guarda al núvol.' : 'Ara mateix el progrés només es guarda en aquest dispositiu.') + ' Es gestiona a «☁️ Compte i infants».</p>' +
          '<h3>Zona perillosa</h3><button class="btn danger" id="b-reset">🗑️ Restablir tot el progrés</button>';
        U.$('#b-exp', b).onclick = async () => {
          const txt = sm.exportBackup(s);
          const name = 'el-mon-de-lona-' + U.dayKey() + '.json';
          const ok = U.download(name, txt, 'application/json');
          OM.store.change((st) => { st.meta.lastExport = Date.now(); }, { now: true });
          OM.ui.toast(ok ? 'Còpia exportada ✔' : 'No s\'ha pogut descarregar');
          if (window.self !== window.top || !ok) await offerText('Còpia de seguretat', txt, name);
          draw();
        };
        U.$('#b-csv', b).onclick = async () => {
          const txt = buildCSV(); const name = 'el-mon-de-lona-estadistiques-' + U.dayKey() + '.csv';
          const ok = U.download(name, txt, 'text/csv;charset=utf-8');
          OM.ui.toast(ok ? 'CSV exportat ✔' : 'No s\'ha pogut descarregar');
          if (window.self !== window.top || !ok) await offerText('Estadístiques (CSV)', txt, name);
        };
        U.$('#b-imp', b).onclick = () => U.$('#b-file', b).click();
        U.$('#b-file', b).onchange = async (e) => {
          const f = e.target.files[0]; if (!f) return;
          if (f.size > 20 * 1024 * 1024) return OM.ui.toast('El fitxer és massa gran');
          const text = await f.text();
          let parsed;
          try { parsed = sm.parseBackup(text); } catch (err) { await OM.ui.modal({ title: '❌ No s\'ha pogut importar', html: '<p>' + U.esc(err.message) + '</p>' }); return; }
          const ps = parsed.state;
          const cloudNote = link.childId ? '<p>També se substituirà al núvol i als altres dispositius.</p>' : '';
          const ok = await OM.ui.modal({ title: 'Importar còpia?', html: '<p>Nom: <b>' + U.esc(ps.profile.name) + '</b><br>Activitats: <b>' + ps.history.length + '</b> · Estrelles: <b>' + ps.wallet.stars + '</b><br>Creada: ' + U.fmtDate(ps.createdAt) + ' · Desada: ' + U.fmtDate(ps.updatedAt) + '</p>' + (!link.childId && OM.cloud && OM.cloud.user ? '<p class="warnbox">Encara no heu triat qui juga. Si la còpia és per a un infant del compte, trieu-lo primer.</p>' : '') + (strange((ps.cloud || {}).childId) ? strangeNote(ps.profile.name, ps.cloud && ps.cloud.childId) : '') + (parsed.warnings.length ? '<p class="warnbox">' + parsed.warnings.map(U.esc).join('<br>') + '</p>' : '') + '<p>El progrés actual es substituirà. Abans es desarà una instantània per poder tornar enrere.</p>' + cloudNote, buttons: [{ label: 'Cancel·lar', value: false }, { label: 'Importar', value: true, cls: 'primary' }], cancelValue: false });
          if (!ok) return;
          if (!await OM.store.replace(adopt(ps), 'importació', unsaved)) return;
          OM.ui.toast('Còpia importada ✔');
          draw();
        };
        U.$('#b-snap', b).onclick = async () => { OM.ui.toast(await OM.store.snapshot('manual') ? 'Instantània creada ✔' : '⚠️ No s\'ha pogut desar la instantània. Exporteu una còpia.', 4000); draw(); };
        U.$$('[data-snap]', b).forEach((x) => {
          x.onclick = async () => {
            const sn = snaps.find((y) => y.id === +x.dataset.snap) || {};
            const ok = await OM.ui.modal({ title: 'Restaurar instantània?', html: (strange(sn.childId) ? strangeNote(sn.name || '—', sn.childId) : '') + '<p>El progrés actual es substituirà per aquesta instantània (abans se\'n desarà una del moment actual).' + (link.childId ? ' També se substituirà el progrés de ' + U.esc(s.profile.name) + ' al núvol i als altres dispositius.' : '') + '</p>', buttons: [{ label: 'Cancel·lar', value: false }, { label: 'Restaurar', value: true, cls: 'primary' }], cancelValue: false });
            if (!ok) return;
            try { const st = await sm.restoreSnapshot(+x.dataset.snap); if (!await OM.store.replace(adopt(st), 'restauració', unsaved)) return; OM.ui.toast('Restaurat ✔'); draw(); }
            catch (err) { OM.ui.modal({ title: 'Error', html: '<p>' + U.esc(err.message) + '</p>' }); }
          };
        });
        U.$('#b-reset', b).onclick = async () => {
          const ok = await OM.ui.modal({ title: '⚠️ Restablir el progrés', html: '<p>S\'esborraran estrelles, monedes, nivells, historial i compres. La configuració i el nom es mantindran. Abans es desarà una instantània.' + (link.childId ? ' També s\'esborrarà al núvol i als altres dispositius.' : '') + '</p><p>Escriviu <b>ESBORRAR</b> per confirmar:</p><input id="reset-in" autocomplete="off">', buttons: [{ label: 'Cancel·lar', value: false }, { label: 'Restablir', value: true, cls: 'danger' }], cancelValue: false });
          if (!ok || String((OM.ui.modalValues || {})['reset-in'] || '').trim().toUpperCase() !== 'ESBORRAR') { if (ok) OM.ui.toast('No s\'ha restablert: cal escriure ESBORRAR'); return; }
          const fresh = OM.schema.defaultState();
          fresh.settings = U.clone(s.settings); fresh.settings.placeTop = {}; fresh.profile = U.clone(s.profile); fresh.meta.lastExport = s.meta.lastExport;
          fresh.cloud = { childId: link.childId || '', parentId: link.parentId || '' };   // v2.27: continua sent el mateix infant del compte
          if (!await OM.store.replace(fresh, 'restabliment', unsaved)) return;
          OM.ui.toast('Progrés restablert');
          draw();
        };
      }

      /* ---------- Compte i infants (Supabase) ---------- */
      function account(b) {
        const C = OM.cloud;
        if (!C.configured) {
          b.innerHTML = '<h2>Compte i infants</h2><p>La sincronització al núvol no està configurada. L\'app funciona amb les dades d\'aquest dispositiu.</p>' +
            '<p>Per activar-la, ompliu <code>js/config.js</code> amb la URL i la clau pública del vostre projecte de Supabase. Les instruccions són a <code>docs/SUPABASE.md</code>.</p>' +
            (C.status.state === 'error' ? '<p class="warnbox">' + U.esc(C.status.msg) + '</p>' : '');
          return;
        }
        if (!C.signedIn || C.expired) {
          b.innerHTML = '<h2>Compte i infants</h2>' + (C.expired ? '<p class="warnbox">' + U.esc(C.offlineMsg()) + '</p>' : '') + '<p>Inicieu sessió amb el correu i la contrasenya del compte de la família per guardar el progrés al núvol i consultar-lo des de qualsevol dispositiu.</p>' +
            '<form class="pform loginform" id="login"><fieldset><legend>Iniciar sessió</legend>' +
            '<label>Correu <input id="lg-email" type="email" autocomplete="username" value="' + U.esc(C.expired ? C.user.email || '' : '') + '" required></label>' +
            '<label>Contrasenya <input id="lg-pass" type="password" autocomplete="current-password" required></label>' +
            '<button class="btn primary" type="submit" id="lg-go">Entrar</button><p class="lg-err warnbox hidden" aria-live="polite"></p></fieldset></form>' +
            '<p class="muted small">Els comptes els crea l\'administrador. Si no recordeu la contrasenya, demaneu-li que la canviï.</p>';
          U.$('#login', b).onsubmit = async (e) => {
            e.preventDefault();
            const btn = U.$('#lg-go', b), err = U.$('.lg-err', b);
            btn.disabled = true; btn.textContent = 'Entrant…'; err.classList.add('hidden');
            try {
              await C.signIn(U.$('#lg-email', b).value, U.$('#lg-pass', b).value);
              await afterLogin();
              draw();
            } catch (ex) {
              if (C.blocked && !C.user) { OM.ui.toast(ex.message, 4500); OM.ui.go('start'); return; }
              err.textContent = ex.message; err.classList.remove('hidden'); btn.disabled = false; btn.textContent = 'Entrar';
            }
          };
          return;
        }
        const s = OM.store.state, linked = C.linkedChildId();
        const st = C.status;
        const statusTxt = { idle: '✅ Sincronitzat' + (st.at ? ' (' + U.fmtDate(st.at) + ')' : ''), pending: '⏳ Pendent de pujar', error: '⚠️ ' + (st.msg || 'Error de sincronització'), signedout: '', off: '' }[st.state] || '';
        b.innerHTML = '<h2>Compte i infants</h2>' +
          '<div class="kpis">' + kpi('Compte', C.user.email) + kpi('En aquest dispositiu juga', linked ? s.profile.name : (C.foreignLink() ? s.profile.name + ' (d\'un altre compte)' : 'Cap infant del compte (dades locals)')) + kpi('Estat', linked ? statusTxt : '—') + (C.isAdmin ? kpi('Rol', 'Superadministrador') : C.isManager ? kpi('Rol', 'Administrador') : '') + '</div>' +
          '<div id="ac-inst"></div><div class="bkbtns"><button class="btn" id="ac-sync">🔄 Sincronitzar ara</button><button class="btn" id="ac-out">Tancar sessió</button></div>' +
          '<h3>Dispositius amb la sessió oberta</h3><p class="muted small">Ordinadors, tauletes i mòbils on s\'ha entrat amb aquest compte. Si en tanqueu un, deixarà de sincronitzar en menys d\'una hora. L\'infant hi podrà continuar jugant, però el progrés no es pujarà fins que un adult hi torni a entrar.</p>' +
          '<div id="sess"><p class="muted">Carregant…</p></div><div class="bkbtns"><button class="btn" id="ac-others">🚪 Tancar la sessió en tots els altres dispositius</button></div>' +
          '<h3>Infants del compte</h3><div class="scroll"><table class="tbl"><thead><tr><th>Nom</th><th>Nen/nena</th><th>Curs</th><th>Últim desament al núvol</th><th></th></tr></thead><tbody>' +
          (C.children.length ? C.children.map((c) => '<tr><td><b>' + U.esc(c.name) + '</b>' + (c.id === linked ? ' <span class="chip ok">juga aquí</span>' : '') + '</td><td>' + (c.gender === 'm' ? 'Nen' : 'Nena') + '</td><td>' + gradeName(c.id === linked ? s.profile.grade || c.grade : c.grade) + '</td><td>' + (c.saved_at ? U.fmtDate(Date.parse(c.saved_at)) : '—') + '</td><td class="acts">' +
            (c.id !== linked ? '<button class="btn sm" data-use="' + c.id + '">▶ Jugar en aquest dispositiu</button><button class="btn sm" data-view="' + c.id + '">👀 Veure progrés</button>' : '') +
            '<button class="btn sm" data-ren="' + c.id + '">✏️ Canviar</button><button class="btn sm danger" data-del="' + c.id + '">🗑️</button></td></tr>').join('') : '<tr><td colspan="5" class="muted">Encara no hi ha cap infant en aquest compte.</td></tr>') +
          '</tbody></table></div>' +
          '<form class="pform" id="addkid"><fieldset><legend>Afegir un infant</legend><label>Nom <input id="ak-name" maxlength="30" required></label>' +
          '<label>És <select id="ak-g"><option value="f">una nena</option><option value="m">un nen</option></select></label><label>Curs <select id="ak-grade" required>' + gradeOptions('', ['', 'Trieu el curs…']) + '</select></label><button class="btn primary" type="submit">➕ Afegir</button></fieldset></form>' +
          (C.foreignLink() ? '<p class="warnbox">El progrés d\'aquest dispositiu (' + U.esc(s.profile.name) + ') pertany a un altre compte. No es puja ni es modifica en aquest compte.</p>' : '') +
          (!linked && !C.foreignLink() && (s.history.length || s.profile.nameSet) ? '<p class="warnbox">El progrés d\'aquest dispositiu (' + U.esc(s.profile.name) + ', ' + s.history.length + ' activitats) no està al núvol. <button class="btn sm" id="ac-upload">☁️ Pujar-lo com a infant nou</button></p>' : '') +
          (C.isAdmin ? '<h3>Administració: tots els infants</h3><p class="muted small">Només lectura. Podeu consultar el progrés de qualsevol infant de qualsevol família.</p><div id="adm"><button class="btn" id="adm-load">👀 Carregar la llista</button></div>' : '') +
          (C.isAdmin || C.isManager ? '<h3>Administració: informe per parades</h3><p class="muted small">' + (C.isAdmin ? 'Què ha fet cada infant a cada parada, de tots els comptes.' : 'Què ha fet a cada parada cada infant dels comptes que heu creat, si la família ho ha permès (Configuració → «Compartir l\'informe per parades»). Només es veuen les dades de joc.') + '</p><div id="repadm"><button class="btn" id="repadm-load">🧭 Carregar l\'informe</button></div>' : '') +
          (C.isAdmin || C.isManager ? '<h3>Administració: comptes de família</h3><p class="muted small">Podeu afegir comptes de família, canviar-ne el correu i la contrasenya, deshabilitar-los (no poden entrar, però no s\'esborra res) o esborrar-los. ' +
            (C.isAdmin ? 'Amb 🛡️ podeu fer administrador un compte: podrà crear comptes de família i gestionar només els que hagi creat.' : 'Només veieu els comptes que heu creat vosaltres.') + '</p>' +
            '<div id="admu"><button class="btn" id="admu-load">👥 Carregar els comptes</button></div>' +
            '<form class="pform" id="addacc"><fieldset><legend>Afegir un compte de família</legend><label>Correu <input id="aa-email" type="email" autocomplete="off" required></label>' +
            '<label>Contrasenya <input id="aa-pass" type="text" autocomplete="new-password" minlength="8" maxlength="72" required></label><button class="btn" type="button" id="aa-gen">🎲 Generar</button>' +
            '<button class="btn primary" type="submit" id="aa-go">➕ Crear el compte</button></fieldset><p class="muted small">Apunteu-vos la contrasenya per donar-la a la família: després no es pot tornar a veure. Mínim 8 caràcters.</p></form>' : '');
        OM.installTip(U.$('#ac-inst', b));
        const busy = async (btn, fn) => { const t = btn.textContent; btn.disabled = true; btn.textContent = '…'; try { await fn(); } catch (ex) { OM.ui.toast(ex.message, 4000); } finally { btn.disabled = false; btn.textContent = t; } };
        U.$('#ac-sync', b).onclick = (e) => busy(e.target, async () => { await C.refreshChildren(); const r = await C.syncActive(); await C.flush(); OM.ui.toast({ pulled: 'S\'ha baixat la versió més nova del núvol', pushed: 'Progrés pujat al núvol', same: 'Ja estava sincronitzat', skip: 'Res a sincronitzar', error: C.status.msg }[r] || 'Fet'); draw(); });
        U.$('#ac-out', b).onclick = async () => { const ok = await OM.ui.modal({ title: 'Tancar sessió?', html: '<p>Caldrà tornar a entrar el correu i la contrasenya per jugar en aquest dispositiu. El progrés es manté guardat al dispositiu i al núvol.</p>', buttons: [{ label: 'Cancel·lar', value: false }, { label: 'Tancar sessió', value: true, cls: 'primary' }], cancelValue: false }); if (ok) { await C.signOut(); OM.ui.go('start'); } };
        // v2.17: dispositius amb la sessió oberta (supabase/v2.17-sessions.sql). Si les funcions no hi són, només queda el botó de tancar-les totes.
        const sessBox = U.$('#sess', b);
        const drawSessions = async () => {
          let list;
          try { list = await C.listSessions(); } catch (ex) {
            sessBox.innerHTML = '<p class="cbox small">' + (ex.missing ? 'Per veure la llista de dispositius, cal executar una vegada <b>supabase/v2.17-sessions.sql</b> a Supabase (SQL Editor). Mentrestant, podeu tancar la sessió en tots els altres dispositius alhora.' : '⚠️ No s\'ha pogut carregar la llista: ' + U.esc(ex.message)) + '</p>';
            return;
          }
          if (!sessBox.isConnected) return;
          sessBox.innerHTML = '<div class="scroll"><table class="tbl"><thead><tr><th>Dispositiu</th><th>Últim ús</th><th>Entrada</th><th></th></tr></thead><tbody>' +
            list.map((x) => '<tr><td>' + x.device.icon + ' <b>' + U.esc(x.device.name) + '</b>' + (x.is_current ? ' <span class="chip ok">aquest dispositiu</span>' : '') + '</td><td>' + (x.last_seen ? U.fmtDate(Date.parse(x.last_seen)) : '—') + '</td><td>' + (x.created_at ? U.fmtDate(Date.parse(x.created_at)) : '—') + '</td><td class="acts">' +
              (x.is_current ? '' : '<button class="btn sm" data-sout="' + U.esc(x.id) + '">🚪 Tancar</button>') + '</td></tr>').join('') +
            (list.length ? '' : '<tr><td colspan="4" class="muted">No hi ha cap sessió oberta.</td></tr>') + '</tbody></table></div>';
          U.$$('[data-sout]', sessBox).forEach((y) => {
            y.onclick = async () => {
              const x = list.find((z) => z.id === y.dataset.sout);
              const ok = await OM.ui.modal({ title: 'Tancar la sessió?', html: '<p>Es tancarà la sessió a <b>' + U.esc(x.device.name) + '</b>. En menys d\'una hora deixarà de sincronitzar. S\'hi podrà continuar jugant, però el progrés no es pujarà fins que un adult hi torni a entrar.</p>', buttons: [{ label: 'Cancel·lar', value: false }, { label: 'Tancar la sessió', value: true, cls: 'primary' }], cancelValue: false });
              if (!ok) return;
              busy(y, async () => { await C.revokeSession(x.id); OM.ui.toast('Sessió tancada: ' + x.device.name, 4000); await drawSessions(); });
            };
          });
        };
        drawSessions();
        U.$('#ac-others', b).onclick = async (e) => {
          const btn = e.currentTarget;
          const ok = await OM.ui.modal({ title: 'Tancar la sessió en els altres dispositius?', html: '<p>Aquest dispositiu continuarà connectat. Els altres deixaran de sincronitzar en menys d\'una hora. S\'hi podrà continuar jugant, però el progrés no es pujarà fins que un adult hi torni a entrar.</p>', buttons: [{ label: 'Cancel·lar', value: false }, { label: 'Tancar-les', value: true, cls: 'primary' }], cancelValue: false });
          if (!ok) return;
          busy(btn, async () => { await C.signOutOthers(); OM.ui.toast('Sessió tancada en els altres dispositius ✔', 4000); await drawSessions(); });
        };
        U.$('#addkid', b).onsubmit = (e) => { e.preventDefault(); busy(e.submitter || U.$('#addkid button', b), async () => { const r = await C.addChild(U.$('#ak-name', b).value, U.$('#ak-g', b).value, U.$('#ak-grade', b).value); OM.ui.toast(r.name + (r.gender === 'm' ? ' afegit ✔' : ' afegida ✔')); draw(); }); };
        const up = U.$('#ac-upload', b);
        if (up) up.onclick = (e) => busy(e.target, async () => { await C.uploadLocalAsNew(); OM.ui.toast('Progrés pujat al núvol ✔'); draw(); });
        U.$$('[data-use]', b).forEach((x) => { x.onclick = () => busy(x, async () => { await C.useChild(x.dataset.use); OM.ui.toast('Ara juga ' + OM.store.state.profile.name + ' en aquest dispositiu'); draw(); }); });
        U.$$('[data-view]', b).forEach((x) => { x.onclick = () => busy(x, async () => { const kid = C.children.find((c) => c.id === x.dataset.view); const st2 = await C.fetchForView(x.dataset.view); if (!st2) throw new Error('Aquest infant encara no té progrés al núvol.'); OM.store.view(st2, kid.name); OM.ui.go('parents', { ok: true, tab: 'summary' }); }); });
        U.$$('[data-ren]', b).forEach((x) => {
          x.onclick = async () => {
            const kid = C.children.find((c) => c.id === x.dataset.ren);
            const ok = await OM.ui.modal({ title: 'Canviar les dades', html: '<label>Nom <input id="rn-name" maxlength="30" value="' + U.esc(kid.name) + '"></label><p><label>És <select id="rn-g"><option value="f"' + (kid.gender !== 'm' ? ' selected' : '') + '>una nena</option><option value="m"' + (kid.gender === 'm' ? ' selected' : '') + '>un nen</option></select></label></p><p><label>Curs <select id="rn-grade">' + gradeOptions(kid.id === linked ? OM.store.state.profile.grade || kid.grade : kid.grade, ['', 'Sense triar']) + '</select></label></p>', buttons: [{ label: 'Cancel·lar', value: false }, { label: 'Desar', value: true, cls: 'primary' }], cancelValue: false });
            if (!ok) return;
            const v = OM.ui.modalValues || {};
            busy(x, async () => { await C.updateChild(kid.id, { name: v['rn-name'], gender: v['rn-g'], grade: v['rn-grade'] || undefined }); OM.setDocTitle(); draw(); });
          };
        });
        U.$$('[data-del]', b).forEach((x) => {
          x.onclick = async () => {
            const kid = C.children.find((c) => c.id === x.dataset.del);
            const ok = await OM.ui.modal({ title: '⚠️ Esborrar ' + U.esc(kid.name) + '?', html: '<p>S\'esborrarà l\'infant i tot el seu progrés del núvol. No es pot desfer. Si ara juga en aquest dispositiu, les dades locals es mantindran però deixaran d\'estar vinculades.</p><p>Escriviu <b>ESBORRAR</b> per confirmar:</p><input id="del-in" autocomplete="off">', buttons: [{ label: 'Cancel·lar', value: false }, { label: 'Esborrar', value: true, cls: 'danger' }], cancelValue: false });
            if (!ok || String((OM.ui.modalValues || {})['del-in'] || '').trim().toUpperCase() !== 'ESBORRAR') { if (ok) OM.ui.toast('No s\'ha esborrat: cal escriure ESBORRAR'); return; }
            busy(x, async () => { await C.deleteChild(kid.id); OM.ui.toast(kid.name + (kid.gender === 'm' ? ' esborrat' : ' esborrada')); draw(); });
          };
        });
        // v2.22: informe per parades per a l'administrador (i el superadministrador).
        const rl = U.$('#repadm-load', b);
        if (rl) rl.onclick = () => busy(rl, async () => {
          const list = await C.progressReports(), at = (c) => (c.saved_at ? Date.parse(c.saved_at) || 0 : 0);
          list.sort((x, y) => at(y) - at(x) || String(x.name).localeCompare(String(y.name), 'ca'));
          const seen = [];
          U.$('#repadm', b).innerHTML = (list.length ? list.map((c) => {
            const head = '<b>' + U.esc(c.name) + '</b> <span class="muted small">' + U.esc(c.parent_email) + (c.grade ? ' · ' + U.esc(OM.curriculum.GRADE_NAME[c.grade] || c.grade) : '') + (c.saved_at ? ' · desat ' + U.fmtDate(at(c)) : ' · encara no ha desat') + '</span>';
            if (!c.data) return '<div class="repadm-kid off">' + head + ' <span class="chip">' + (c.saved_at ? 'la família no ho comparteix' : 'sense dades') + '</span></div>';
            const reps = OM.practice.reports(c.data), n = reps.reduce((a, r) => a + r.total.sess, 0);
            seen.push({ who: c.name + ' (' + c.parent_email + ')', reps });
            return '<details class="repadm-kid"><summary>' + head + ' <span class="chip ' + (n ? 'ok' : '') + '">' + n + ' partides · ' + reps.length + ' mons</span></summary>' +
              (reps.length ? reps.map((r) => '<details class="repadm-w"><summary>' + r.icon + ' <b>' + U.esc(NAME[r.area] || r.title) + '</b> <span class="muted small">' + r.total.stops + ' parades · ' + r.total.sess + ' partides · ' + OM.practice.pct(r.total) + ' a la primera</span></summary>' + OM.practice.reportHtml(r) + '</details>').join('') : '<p class="muted">Encara no ha jugat.</p>') + '</details>';
          }).join('') : '<p class="muted">Encara no hi ha cap infant.</p>') +
            (seen.length ? '<p><button class="btn" id="repadm-csv">⬇️ Baixar-ho tot (CSV)</button></p>' : '');
          const cs = U.$('#repadm-csv', b);
          if (cs) cs.onclick = () => U.download('informe-parades-' + U.dayKey() + '.csv', OM.practice.csv(seen), 'text/csv;charset=utf-8');
        });
        const al = U.$('#adm-load', b);
        if (al) al.onclick = () => busy(al, async () => {
          const list = await C.adminList();
          // v2.14.2: els que han jugat fa menys temps, a dalt (últim desament més recent); els que no han desat mai, al final.
          const at = (c) => (c.saved_at ? Date.parse(c.saved_at) || 0 : 0);
          list.sort((a, b2) => at(b2) - at(a) || String(a.name).localeCompare(String(b2.name), 'ca'));
          // v2.14.1: configuració principal de cada infant (del progrés al núvol); si falla, la llista es mostra igualment.
          let cfg = {}, cfgErr = '';
          try { cfg = await C.adminSettings(list.filter((c) => c.saved_at).map((c) => c.id)); } catch (ex) { cfgErr = ex.message; }
          U.$('#adm', b).innerHTML = (cfgErr ? '<p class="cbox small">⚠️ No s\'ha pogut llegir la configuració dels infants: ' + U.esc(cfgErr) + '</p>' : '') +
            '<div class="scroll"><table class="tbl admtbl"><thead><tr><th>Família (correu)</th><th>Infant</th><th>Curs</th><th>Últim desament</th><th></th></tr></thead><tbody>' +
            (list.length ? list.map((c) => { const k = cfg[c.id]; return '<tr class="adm-kid"><td>' + U.esc(c.parent_email) + '</td><td><b>' + U.esc(c.name) + '</b> ' + (c.gender === 'm' ? '👦' : '👧') + '</td><td>' + gradeName((k && k.profile.grade) || c.grade) + '</td><td>' + (c.saved_at ? U.fmtDate(Date.parse(c.saved_at)) : '—') + '</td><td><button class="btn sm" data-aview="' + c.id + '" data-label="' + U.esc(c.name + ' · ' + c.parent_email) + '"' + (c.saved_at ? '' : ' disabled') + '>👀 Veure progrés</button></td></tr>' +
              '<tr class="adm-cfg"><td colspan="5">' + kidConfig(k, cfgErr) + '</td></tr>'; }).join('') : '<tr><td colspan="5" class="muted">No hi ha cap infant.</td></tr>') + '</tbody></table></div>';
          U.$$('[data-aview]', b).forEach((y) => { y.onclick = () => busy(y, async () => { const st2 = await C.fetchForView(y.dataset.aview); if (!st2) throw new Error('Sense progrés al núvol.'); OM.store.view(st2, y.dataset.label); OM.ui.go('parents', { ok: true, tab: 'summary' }); }); });
        });
        /* v2.4: comptes de família (Edge Function admin-users). */
        const genPass = () => { const a = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789'; const r = new Uint32Array(12); crypto.getRandomValues(r); return Array.from(r, (x) => a[x % a.length]).join(''); };
        const ag = U.$('#aa-gen', b);
        if (ag) ag.onclick = () => { U.$('#aa-pass', b).value = genPass(); };
        const aa = U.$('#addacc', b);
        if (aa) aa.onsubmit = (e) => { e.preventDefault(); busy(U.$('#aa-go', b), async () => {
          const email = U.$('#aa-email', b).value.trim();
          const r = await C.adminUsers('create', { email, password: U.$('#aa-pass', b).value });
          OM.ui.toast('Compte creat ✔ ' + ((r.user && r.user.email) || email), 4000);
          U.$('#aa-email', b).value = ''; U.$('#aa-pass', b).value = '';
          await loadAccounts();
        }); };
        let accounts = [];
        const mBtns = (lbl, cls) => [{ label: 'Cancel·lar', value: false }, { label: lbl, value: true, cls: cls || 'primary' }];
        async function loadAccounts() {
          const r = await C.adminUsers('list');
          // v2.21: `role` i `can_manage` els dona la funció nova; amb la d'abans es dedueixen de `is_admin`.
          accounts = (r.users || []).map((u) => (u.role ? u : Object.assign({ noRoles: true }, u, { role: u.is_admin ? 'super' : 'family', can_manage: !u.is_admin || u.id === C.user.id })));
          U.$('#admu', b).innerHTML = '<div class="scroll"><table class="tbl acctbl"><thead><tr><th>Correu</th><th>Infants</th><th>Creat</th><th>Últim accés</th><th></th></tr></thead><tbody>' +
            (accounts.length ? accounts.map((u) => '<tr' + (u.disabled ? ' class="off"' : '') + '><td><b>' + U.esc(u.email) + '</b>' + ({ super: ' <span class="chip ok">superadministrador</span>', admin: ' <span class="chip mid">🛡️ administrador</span>' }[u.role] || '') + (u.disabled ? ' <span class="chip">deshabilitat</span>' : '') + (C.isAdmin && u.created_by_email && u.created_by_email !== C.user.email ? '<br><span class="muted small">creat per ' + U.esc(u.created_by_email) + '</span>' : '') + '</td><td>' + (u.children && u.children.length ? U.esc(u.children.join(', ')) : '—') + '</td><td>' + (u.created_at ? U.fmtDate(Date.parse(u.created_at)) : '—') + '</td><td>' + (u.last_sign_in_at ? U.fmtDate(Date.parse(u.last_sign_in_at)) : 'Mai') + '</td><td class="acts">' +
              (!u.can_manage ? '' : '<button class="btn sm ib" data-uemail="' + u.id + '" title="Canviar el correu" aria-label="Canviar el correu">✉️</button><button class="btn sm ib" data-upass="' + u.id + '" title="Canviar la contrasenya" aria-label="Canviar la contrasenya">🔑</button>') +
              (u.role === 'super' || !u.can_manage ? '' : (u.disabled ? '<button class="btn sm ib" data-uon="' + u.id + '" title="Tornar a habilitar el compte" aria-label="Tornar a habilitar el compte">✅</button>' : '<button class="btn sm ib" data-uoff="' + u.id + '" title="Deshabilitar el compte (sense esborrar res)" aria-label="Deshabilitar el compte">⛔</button>') +
                (C.isAdmin && !u.noRoles ? '<button class="btn sm ib' + (u.role === 'admin' ? ' primary' : '') + '" data-urole="' + u.id + '" title="' + (u.role === 'admin' ? 'Treure el rol d\'administrador' : 'Fer administrador') + '" aria-label="' + (u.role === 'admin' ? 'Treure el rol d\'administrador' : 'Fer administrador') + '">🛡️</button>' : '') +
                (u.role === 'admin' ? '' : '<button class="btn sm ib danger" data-udel="' + u.id + '" title="Esborrar el compte" aria-label="Esborrar el compte">🗑️</button>')) + '</td></tr>').join('') : '<tr><td colspan="5" class="muted">No hi ha cap compte.</td></tr>') + '</tbody></table></div>';
          U.$$('[data-uemail]', b).forEach((y) => { y.onclick = async () => {
            const u = accounts.find((x) => x.id === y.dataset.uemail);
            const ok = await OM.ui.modal({ title: 'Canviar el correu', html: '<p>Compte actual: <b>' + U.esc(u.email) + '</b></p><label>Correu nou <input id="ue-email" type="email" autocomplete="off" value="' + U.esc(u.email) + '"></label><p class="muted small">El canvi és immediat i no s\'envia cap correu de confirmació. La família haurà d\'entrar amb el correu nou; la contrasenya no canvia.</p>', buttons: mBtns('Desar'), cancelValue: false });
            if (!ok) return;
            const email = String((OM.ui.modalValues || {})['ue-email'] || '').trim();
            if (!email || email.toLowerCase() === String(u.email).toLowerCase()) return;
            busy(y, async () => { await C.adminUsers('update', { id: u.id, email }); OM.ui.toast('Correu canviat ✔ ' + email, 4000); await loadAccounts(); });
          }; });
          U.$$('[data-upass]', b).forEach((y) => { y.onclick = async () => {
            const u = accounts.find((x) => x.id === y.dataset.upass);
            const ok = await OM.ui.modal({ title: 'Canviar la contrasenya', html: '<p>Compte: <b>' + U.esc(u.email) + '</b></p><label>Contrasenya nova <input id="up-pass" type="text" autocomplete="new-password" minlength="8" maxlength="72" value="' + genPass() + '"></label><p class="muted small">Se n\'ha proposat una a l\'atzar; la podeu canviar (mínim 8 caràcters). Apunteu-la per donar-la a la família. Els dispositius on ja s\'havia entrat la demanaran quan caduqui la sessió.</p>', buttons: mBtns('Desar'), cancelValue: false });
            if (!ok) return;
            const password = String((OM.ui.modalValues || {})['up-pass'] || '');
            if (password.length < 8) { OM.ui.toast('La contrasenya ha de tenir com a mínim 8 caràcters.', 4000); return; }
            busy(y, async () => { await C.adminUsers('update', { id: u.id, password }); OM.ui.toast('Contrasenya canviada ✔', 4000); });
          }; });
          U.$$('[data-udel]', b).forEach((y) => { y.onclick = async () => {
            const u = accounts.find((x) => x.id === y.dataset.udel);
            const kids = u.children && u.children.length ? '<b>' + U.esc(u.children.join(', ')) + '</b>' : 'cap infant';
            const ok = await OM.ui.modal({ title: '⚠️ Esborrar el compte?', html: '<p>S\'esborrarà el compte <b>' + U.esc(u.email) + '</b>, els seus infants (' + kids + ') i tot el seu progrés del núvol. <b>No es pot desfer.</b> Les dades que hi hagi als dispositius de la família no s\'esborren. Si només voleu que no hi pugui entrar, feu servir ⛔ (deshabilitar).</p><p>Escriviu <b>ELIMINAR</b> per confirmar:</p><input id="ud-in" autocomplete="off">', buttons: mBtns('Esborrar', 'danger'), cancelValue: false });
            if (!ok) return;
            const typed = String((OM.ui.modalValues || {})['ud-in'] || '').trim().toUpperCase();
            if (typed !== 'ELIMINAR') { OM.ui.toast('No s\'ha esborrat: cal escriure ELIMINAR.', 4000); return; }
            busy(y, async () => { await C.adminUsers('delete', { id: u.id, confirm: typed }); OM.ui.toast('Compte esborrat: ' + u.email, 4000); await loadAccounts(); });
          }; });
          U.$$('[data-urole]', b).forEach((y) => { y.onclick = async () => {
            const u = accounts.find((x) => x.id === y.dataset.urole), on = u.role !== 'admin';
            const ok = await OM.ui.modal(on
              ? { title: 'Fer administrador?', html: '<p><b>' + U.esc(u.email) + '</b> podrà crear comptes de família des de Pares → Compte i infants, i canviar, deshabilitar o esborrar <b>només els que hagi creat</b>. No veurà els altres comptes ni el progrés dels infants d\'altres famílies.</p><p class="muted small">Li sortirà quan torni a obrir l\'aplicació.</p>', buttons: mBtns('Fer administrador'), cancelValue: false }
              : { title: 'Treure el rol d\'administrador?', html: '<p><b>' + U.esc(u.email) + '</b> tornarà a ser un compte de família normal, amb els seus infants i el seu progrés. Els comptes que ha creat continuen funcionant i els gestionareu vosaltres.</p>', buttons: mBtns('Treure el rol'), cancelValue: false });
            if (!ok) return;
            busy(y, async () => { await C.setAccountAdmin(u.id, on); OM.ui.toast((on ? 'Ara és administrador: ' : 'Ja no és administrador: ') + u.email, 4000); await loadAccounts(); });
          }; });
          U.$$('[data-uoff]', b).forEach((y) => { y.onclick = async () => {
            const u = accounts.find((x) => x.id === y.dataset.uoff);
            const ok = await OM.ui.modal({ title: 'Deshabilitar el compte?', html: '<p><b>' + U.esc(u.email) + '</b> no podrà iniciar sessió. No s\'esborra res: els infants i el progrés es conserven i el podeu tornar a habilitar quan vulgueu. Els dispositius on ja s\'havia entrat deixaran de sincronitzar en caducar la sessió (com a molt, una hora).</p>', buttons: mBtns('Deshabilitar', 'danger'), cancelValue: false });
            if (!ok) return;
            busy(y, async () => { await C.adminUsers('disable', { id: u.id }); OM.ui.toast('Compte deshabilitat: ' + u.email, 4000); await loadAccounts(); });
          }; });
          U.$$('[data-uon]', b).forEach((y) => { y.onclick = () => busy(y, async () => {
            const u = accounts.find((x) => x.id === y.dataset.uon);
            await C.adminUsers('enable', { id: u.id }); OM.ui.toast('Compte habilitat: ' + u.email, 4000); await loadAccounts();
          }); });
        }
        const ul = U.$('#admu-load', b);
        if (ul) ul.onclick = () => busy(ul, loadAccounts);
        offCloud = OM.bus.on('cloud', () => { const k = U.$('.kpis', b); if (k && tab === 'account' && document.activeElement && !['INPUT', 'SELECT'].includes(document.activeElement.tagName)) { /* actualitza l'estat sense perdre el que s'està escrivint */ const kp = U.$$('.kpi b', b)[2]; if (kp) kp.textContent = ({ idle: '✅ Sincronitzat', pending: '⏳ Pendent de pujar', error: '⚠️ ' + (C.status.msg || 'Error') })[C.status.state] || '—'; } });
      }

      function about(b) {
        const C = OM.cloud;
        const li = (t) => '<li>' + t + '</li>';
        // Estat actual d'aquest dispositiu (només informatiu)
        let estat;
        if (!C || !C.configured) estat = 'Aquesta instal·lació no té el núvol configurat: tot queda <b>només en aquest navegador</b>.';
        else if (!C.user) estat = 'No hi ha cap compte de família connectat en aquest navegador: el progrés es desa només aquí.';
        else if (!C.linkedChildId()) estat = 'Compte connectat (<b>' + U.esc(C.user.email || '') + '</b>), però aquest navegador encara no té cap infant enllaçat.';
        else estat = 'Compte connectat (<b>' + U.esc(C.user.email || '') + '</b>): el progrés d\'aquest infant es desa aquí i se sincronitza amb el núvol.';
        b.innerHTML = '<h2>Privacitat i seguretat</h2>' +
          '<p class="cbox">' + estat + '</p>' +
          '<h3>On es desa el progrés</h3><ul class="plist">' +
          li('Primer sempre <b>en aquest navegador</b> (IndexedDB amb còpia a localStorage i instantànies automàtiques). L\'aplicació funciona igual sense connexió.') +
          li('Si s\'inicia sessió amb un <b>compte de família</b>, el progrés de l\'infant enllaçat també es puja a una base de dades privada (Supabase) uns segons després de cada activitat. Si no hi ha connexió, queda pendent i es torna a provar sol. Si s\'ha jugat en dos dispositius, guanya l\'últim que ha desat.') +
          li('Al núvol hi va: el nom i si és nen o nena, el progrés i les estadístiques d\'aprenentatge, les recompenses i la configuració pedagògica. <b>No hi va</b>: el PIN, les veus triades, la velocitat de la veu, el volum ni els sons i la música (són de cada dispositiu).') +
          li('Els comptes de família els crea un administrador (des d\'aquest panell o a Supabase); no hi ha registre públic. El correu i la contrasenya els gestiona el servei d\'autenticació de Supabase; l\'aplicació no desa la contrasenya.') +
          '</ul><h3>Qui ho pot veure</h3><ul class="plist">' +
          li('Cada família només pot llegir i modificar els seus infants: ho imposa la base de dades amb regles d\'accés per fila (RLS), no només l\'aplicació.') +
          li('El superadministrador del projecte pot <b>consultar</b> (només lectura) la llista d\'infants amb el correu de la família i el seu progrés; no el pot modificar. També pot crear comptes de família, canviar-ne el correu i la contrasenya, deshabilitar-los i esborrar-los (amb els seus infants i el progrés), i nomenar administradors.') +
          li('Un administrador només gestiona els comptes de família que ha creat ell: en veu el correu, els noms dels infants i les dates d\'alta i d\'últim accés, i en pot canviar el correu i la contrasenya, deshabilitar-los o esborrar-los. La llista no mostra el progrés dels infants.') +
          li('Podeu esborrar un infant del núvol des de «Compte i infants», i exportar-ne una còpia (JSON o CSV) des de «Còpies de seguretat».') +
          '</ul><h3>Què no fa l\'aplicació</h3><ul class="plist">' +
          li('No hi ha publicitat, rastrejadors, analítica, galetes de tercers, compres, subscripcions ni funcions socials.') +
          li('No es demana cap dada personal més enllà del nom de l\'infant (i el correu del compte de família, si en feu servir).') +
          li('Les tipografies, les il·lustracions i la llibreria de Supabase són locals: l\'única connexió externa és la del núvol, i només amb un compte de família.') +
          li('La veu de l\'infant no es grava ni es desa. El reconeixement de veu és opcional i està desactivat per defecte (vegeu Configuració); si s\'activa, el fa el navegador, que pot enviar l\'àudio al seu propi servei (p. ex. Chrome a Google).') +
          li('El PIN és una barrera infantil, no una protecció de seguretat.') +
          '</ul><p class="muted">El món de l\'Ona · versió ' + OM.VERSION + ' · esquema de dades v' + OM.schema.SCHEMA_VERSION + '</p>';
      }

      draw();
      return { destroy() { if (offCloud) offCloud(); } };
    },
  };

  OM.parents = { askPin, voiceHelp, buildCSV, afterLogin };
})();
