/* Varietat dins de les parades (v2.9).
 * Cada sessió de 6–8 exercicis barreja el joc propi de la parada amb altres maneres de jugar
 * el MATEIX contingut (mateix concepte i nivell):
 *   maze → laberint: portar el drac fins a la resposta bona (o recollir les peces en ordre)
 *   alt  → bombolles per rebentar, o bé una pregunta d'opcions feta a partir d'un exercici de classificar,
 *          aparellar o ordenar.
 * Els exercicis transformats conserven concept, level, items... i per tant el motor adaptatiu
 * i el repàs funcionen igual. No toca l'estat desat. */
(function () {
  'use strict';
  const OM = window.OM;
  const U = OM.util;
  const L = (c, e) => OM.L(c, e);

  /* ---------- Quines parades porten laberint (v2.11.1, petició de l'autor) ----------
   * Infantil: 1 de cada 3 parades; 1r–3r: 1 de cada 6; 4t–6è: 1 de cada 10. Sempre les mateixes: es compten
   * les parades del mateix món i curs en l'ordre del mapa i se'n tria una de cada N (començant pel mig del bloc). */
  const MAZE_EVERY = (gi) => (gi <= 2 ? 3 : gi <= 5 ? 6 : 10);
  let mazeSet = null;
  function hasMaze(unit) {
    if (!mazeSet) {
      mazeSet = new Set();
      const C = OM.curriculum;
      if (C) for (const a of C.AREAS) {
        const cnt = {};
        for (const u of C.worlds[a].units) {
          if (!(u.kind === 'lesson' || u.kind === 'gate')) continue;
          const gi = typeof u.gi === 'number' ? u.gi : 1, N = MAZE_EVERY(gi);
          const k = cnt[gi] = (cnt[gi] || 0) + 1;
          if (k % N === Math.ceil(N / 2) % N) mazeSet.add(u.id);
        }
      }
    }
    return mazeSet.has(unit.id);
  }

  /* ---------- Pla de la sessió ---------- */
  /** Retorna una llista de longitud `n` amb 'base' | 'var'. El primer exercici sempre és el propi de la parada.
   *  v2.16 (petició de l'autor: «una o dues activitats del mateix tipus és suficient»): el joc propi de la parada surt
   *  com a molt dues vegades; a les posicions 'var' la sessió tria una altra manera de jugar (vegeu `pool` i Session.next):
   *  completar amb el teclat, sí o no, bombolles/pregunta, una parada germana i, a les parades triades, el laberint.
   *  Cap tipus de joc es repeteix més de dues vegades (el laberint, una). */
  function plan(unit, n) {
    const out = Array.from({ length: n }, () => 'base');
    if (!unit || !(unit.kind === 'lesson' || unit.kind === 'gate') || n < 4) return out;
    const second = U.rand(2, n - 1);
    for (let i = 1; i < n; i++) if (i !== second) out[i] = 'var';
    return out;
  }
  /** Maneres de jugar disponibles per a les posicions 'var' d'una parada. */
  function pool(unit) {
    const p = ['gap', 'tf', 'alt', 'sib'];
    if (hasMaze(unit)) p.push('maze');   // v2.11.1: el laberint barrejat només a algunes parades, un per partida
    return p;
  }

  /* ---------- Mesura de les opcions (perquè càpiguen en una casella o una bombolla) ---------- */
  let host = null;
  const cache = new Map();
  function size(html) {
    if (cache.has(html)) return cache.get(html);
    if (!host) { host = document.createElement('div'); host.className = 'qmeasure'; host.setAttribute('aria-hidden', 'true'); document.body.appendChild(host); }
    host.innerHTML = '<span class="qo-in">' + html + '</span>';
    const r = host.firstChild.getBoundingClientRect();
    const s = { w: r.width, h: r.height, t: html.replace(/<[^>]+>/g, '').replace(/&[a-z#0-9]+;/gi, 'x').trim().length };
    host.innerHTML = '';
    if (cache.size > 400) cache.clear();
    cache.set(html, s);
    return s;
  }
  // Mida màxima natural acceptada: es redueix fins a ~45 % dins d'una casella del laberint (≈80 px) o d'una bombolla.
  const fits = (opts, lim) => opts.every((o) => { const s = size(o.html); return s.w > 0 && s.w <= lim.w && s.h <= lim.h && s.t <= lim.t; });
  const LIM_MAZE = { w: 200, h: 200, t: 10 };
  const LIM_EXIT = { w: 360, h: 220, t: 40 };   // laberint amb sortides: les respostes van en targetes a la dreta
  const LIM_POP = { w: 420, h: 240, t: 40 };

  /* ---------- Convertir un exercici en una pregunta d'una sola resposta ---------- */
  const tileHtml = (ex, i) => (ex.tilesHtml ? ex.tilesHtml[i] : '<span class="qtile">' + U.esc(shownTile(ex, ex.tiles[i])) + '</span>');
  function shownTile(ex, t) { return ex.lang === 'ca' && OM.text && OM.text.mode && OM.text.mode() === 'upper' ? String(t).toLocaleUpperCase('ca') : String(t); }

  /** Una caixa amb text es diu en tocar-la, com qualsevol resposta escrita. Si el text no és en l'idioma d'en Marrac, la caixa porta el seu `say`. */
  function binSay(b) {
    if (b.say) return b.say;
    const tpl = document.createElement('template'); tpl.innerHTML = b.html.replace(/</g, ' <');   // «<b>2</b><span>potes</span>» es diu «2 potes»
    const t = tpl.content.textContent.replace(/\p{Extended_Pictographic}|\uFE0F|\u200D/gu, '').replace(/\s+/g, ' ').trim();
    return /\p{L}{2}/u.test(t) ? [/class="[^"]*\ben\b/.test(b.html) ? { text: t, lang: 'en' } : L(t, t)] : undefined;
  }
  function asChoice(ex) {
    if (ex.kind === 'choice') {
      // Les opcions amb altaveu (🔊) es poden fer igual: el dibuix es veu i, si s'equivoca, se'n diu el nom.
      if (['audio', 'patterns'].includes(ex.mode) || ex.options.length < 2 || ex.options.length > 5) return null;
      if (new Set(ex.options.map((o) => o.html)).size !== ex.options.length) return null;
      return { prompt: ex.prompt, say: ex.say, options: ex.options.map((o) => ({ html: o.html, value: String(o.value), say: o.say })), answer: String(ex.answer), hint: ex.hint, native: true };
    }
    if (ex.kind === 'sort' && ex.mode !== 'share' && ex.bins.length >= 2) {
      const it = U.pick(ex.items);
      const good = ex.bins.find((b) => b.key === it.bin);
      if (!good) return null;
      const bins = U.shuffle([good].concat(U.sample(ex.bins.filter((b) => b !== good), Math.min(3, ex.bins.length - 1))));
      return {
        prompt: { html: '<div class="qv-item">' + it.html + '</div>', sayBtn: it.say || null },
        // v2.29: les parades de banc diuen abans la seva pregunta («Què fem al matí, a la tarda i a la nit?»); sense, una sola fitxa no s'entenia.
        say: (ex.ask || []).concat([L('On va això?', 'Where does this go?')], it.say || []),
        options: bins.map((b) => ({ html: b.html, value: String(b.key), say: binSay(b) })), answer: String(good.key),
        hint: [L('Pensa en què té en comú amb els altres del grup.', 'Think about what it has in common with the group.')],
      };
    }
    if (ex.kind === 'pairs' && ex.left.length >= 2) {
      const it = U.pick(ex.left);
      const good = ex.right.find((r) => r.key === it.key);
      if (!good) return null;
      const right = U.shuffle([good].concat(U.sample(ex.right.filter((r) => r !== good), Math.min(3, ex.right.length - 1))));
      return {
        prompt: { html: '<div class="qv-item">' + it.html + '</div>', sayBtn: it.say || null },
        say: [L('Quin va amb aquest?', 'Which one goes with this?')].concat(it.say || []),
        options: right.map((r) => ({ html: r.html, value: String(r.key), say: r.say })), answer: String(good.key),
        hint: [L('Busca el que hi fa parella.', 'Look for its partner.')],
      };
    }
    if (ex.kind === 'build' && ex.target.length >= 2) {
      // Quina peça falta? Es mostra la seqüència amb un forat.
      const idx = targetTiles(ex);
      if (!idx) return null;
      const k = U.rand(0, ex.target.length - 1);
      const norm = (t) => U.norm(String(t), true);
      const want = norm(ex.target[k]);
      const seen = new Set([want]); const others = [];
      U.shuffle(ex.tiles.map((t, i) => i)).forEach((i) => { const n = norm(ex.tiles[i]); if (!seen.has(n)) { seen.add(n); others.push(i); } });
      if (!others.length) return null;
      const opts = U.shuffle([idx[k]].concat(others.slice(0, 3)));
      const seq = idx.map((ti, j) => (j === k ? '<span class="qv-gap">?</span>' : '<span class="qv-piece">' + tileHtml(ex, ti) + '</span>')).join('');
      return {
        prompt: { html: ((ex.prompt && ex.prompt.html) || '') + '<div class="qv-seq' + (ex.style === 'train' ? ' train' : '') + '">' + seq + '</div>', sayBtn: (ex.prompt && ex.prompt.sayBtn) || ex.say },
        say: [L('Quina peça falta?', 'Which piece is missing?')],
        options: opts.map((ti) => ({ html: tileHtml(ex, ti), value: norm(ex.tiles[ti]) })), answer: want,
        hint: [L('Mira les peces del costat.', 'Look at the pieces next to it.')],
      };
    }
    return null;
  }
  /** Índexs de les fitxes que formen la solució d'un exercici d'ordenar (en ordre), o null. */
  function targetTiles(ex) {
    const used = new Set(), out = [];
    for (const tg of ex.target) {
      const i = ex.tiles.findIndex((t, k) => !used.has(k) && U.norm(String(t), true) === U.norm(String(tg), true));
      if (i < 0) return null;
      used.add(i); out.push(i);
    }
    return out;
  }

  /* ---------- Constructors de les variants ---------- */
  const keep = (ex, o) => Object.assign({
    concept: ex.concept, area: ex.area, level: ex.level, srcUnit: ex.srcUnit, items: ex.items, item: ex.item,
    praise: ex.praise, slow: ex.slow, lang: ex.lang, from: ex.kind,
  }, o);

  function mazeFromChoice(ex, c) {
    if (c.options.length > 4) return null;
    // v2.29: amb dibuix i text, sempre en targetes: dins d'una casella la lletra quedava massa petita.
    const exits = !fits(c.options, LIM_MAZE) || (fits(c.options, LIM_EXIT) && c.options.some((o) => /class="(effect|bin-lbl)/.test(o.html) && /\p{L}{3}/u.test(plain(o.html))));
    if (exits && !fits(c.options, LIM_EXIT)) return null;
    const goal = c.options.find((o) => o.value === c.answer);
    return keep(ex, {
      kind: 'qmaze', variant: 'maze', exits, prompt: c.prompt, answer: c.answer,
      targets: [goal], decoys: c.options.filter((o) => o !== goal),
      say: [exits ? L('Laberint! Porta ' + OM.petArt() + ' fins a la sortida de la resposta bona.', 'Maze! Take ' + OM.petName() + ' to the exit with the right answer.')
        : L('Laberint! Porta ' + OM.petArt() + ' fins a la resposta bona.', 'Maze! Take ' + OM.petName() + ' to the right answer.')].concat(c.say || []),
      hint: c.hint,
    });
  }
  function mazeFromBuild(ex) {
    if (ex.target.length < 2 || ex.target.length > (ex.level >= 4 ? 6 : 5)) return null;
    const idx = targetTiles(ex);
    if (!idx) return null;
    const norm = (t) => U.norm(String(t), true);
    const targets = idx.map((ti) => ({ html: tileHtml(ex, ti), value: norm(ex.tiles[ti]) }));
    const inT = new Set(targets.map((t) => t.value));
    const decoys = [];
    ex.tiles.forEach((t, i) => { const n = norm(t); if (!inT.has(n) && !decoys.some((d) => d.value === n)) decoys.push({ html: tileHtml(ex, i), value: n }); });
    let all = targets.concat(decoys.slice(0, 2));
    if (!fits(all, LIM_MAZE)) {
      // Targetes amb dibuix i peu (històries, rutines): al laberint es veu el dibuix i, en recollir-la, se'n llegeix el peu.
      const emo = (o) => { const m = /<span class="emo[^"]*"[^>]*>([^<]+)<\/span>/.exec(o.html); const cap = o.html.replace(/<span class="emo[^"]*"[^>]*>[^<]+<\/span>/, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim(); return m ? { html: '<span class="emo">' + m[1] + '</span>', value: o.value, say: cap ? [{ text: cap, lang: ex.lang || 'ca' }] : null, e: m[1] } : null; };
      const conv = all.map(emo);
      if (conv.some((o) => !o) || new Set(conv.map((o) => o.e)).size !== conv.length) return null;
      conv.forEach((o, i) => { all[i].html = o.html; all[i].say = o.say; });
    }
    return keep(ex, {
      kind: 'qmaze', variant: 'maze', ordered: true, prompt: ex.prompt, answer: targets.map((t) => t.value).join('|'),
      targets, decoys: decoys.slice(0, 2),
      say: [L('Laberint! Recull les peces en ordre.', 'Maze! Pick up the pieces in order.')].concat(ex.say || []),
      hint: ex.hint,
    });
  }
  function mazeFromType(ex) {
    const w = String(ex.answer || '');
    if (ex.numeric || !/^[\p{L}·]{2,6}$/u.test(w)) return null;
    const up = ex.lang === 'ca' && OM.text && OM.text.mode && OM.text.mode() === 'upper';
    const sh = (ch) => (up ? ch.toLocaleUpperCase('ca') : ch.toLowerCase());
    const letters = Array.from(w.toLowerCase());
    const targets = letters.map((ch) => ({ html: '<span class="qtile">' + U.esc(sh(ch)) + '</span>', value: ch }));
    const pool = 'aeioumpstlnrc'.split('').filter((ch) => !letters.includes(ch));
    const decoys = U.sample(pool, 2).map((ch) => ({ html: '<span class="qtile">' + U.esc(sh(ch)) + '</span>', value: ch }));
    return keep(ex, {
      kind: 'qmaze', variant: 'maze', ordered: true, answer: letters.join('|'), targets, decoys,
      prompt: { html: ((ex.prompt && ex.prompt.html) || '') + (ex.model ? '<div class="model' + (ex.lang === 'en' ? ' en' : '') + '">' + U.esc(up ? w.toLocaleUpperCase('ca') : w) + '</div>' : ''), sayBtn: ex.prompt && ex.prompt.sayBtn },
      say: [L('Laberint! Recull les lletres en ordre.', 'Maze! Pick up the letters in order.')].concat(ex.say || []),
      hint: ex.hint,
    });
  }
  function popFromChoice(ex, c) {
    if (!fits(c.options, LIM_POP)) return null;
    return keep(ex, {
      kind: 'qpop', variant: 'pop', prompt: c.prompt, options: c.options, answer: c.answer,
      say: [L('Rebenta la bombolla bona!', 'Pop the right bubble!')].concat(c.say || []),
      hint: c.hint,
    });
  }

  /* ---------- v2.16: completar amb el teclat (lletres o números que falten) ---------- */
  const plain = (html) => String(html || '').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').trim();
  // Interrogant d'un forat dins de l'enunciat: <span class="... gap ...">?</span> (operacions, sèries, paraules amb una lletra que falta).
  const MARK = /<span class="([^"]*\b(?:gap|seq-q|qv-gap)\b[^"]*)"([^>]*)>\?<\/span>/;
  const isNum = (t) => /^\d{1,4}$/.test(t);
  const isWord = (t) => /^[\p{L}·'’-]{2,12}$/u.test(t);
  function langOf(ex, o) {
    const sy = o && Array.isArray(o.say) && o.say.find((x) => x && x.lang);
    if (sy) return sy.lang;
    return ex.lang || (ex.area === 'en' ? 'en' : 'ca');
  }
  /** Paraula amb 1–2 lletres per completar (es trien lletres sense accent ni punt volat). */
  function wordLine(w, lang, level) {
    const letters = Array.from(w);
    const slots = letters.map((c, i) => i).filter((i) => /^[a-z]$/.test(letters[i].toLowerCase()) && letters[i].toLowerCase() === letters[i].toLowerCase().normalize('NFD'));
    if (!slots.length) return null;
    const k = level >= 3 && letters.length >= 5 && slots.length >= 2 ? 2 : 1;
    let pick = U.shuffle(slots.slice());
    const sel = [];
    for (const i of pick) { if (sel.length >= k) break; if (!sel.some((j) => Math.abs(j - i) < 2)) sel.push(i); }
    sel.sort((a, b) => a - b);
    const up = lang === 'ca' && OM.text && OM.text.mode && OM.text.mode() === 'upper';
    const sh = (c) => U.esc(up ? c.toLocaleUpperCase('ca') : (lang === 'ca' ? c : c));
    let g = 0;
    const html = '<div class="gapword' + (lang === 'en' ? ' en' : '') + '">' + letters.map((c, i) => (sel.includes(i) ? '<span class="gw-l gap gbox" data-g="' + (g++) + '"></span>' : '<span class="gw-l">' + sh(c) + '</span>')).join('') + '</div>';
    return { html, gaps: sel.map((i) => letters[i].toLowerCase()) };
  }
  function gapFrom(ex) {
    const prompt = (ex.prompt && ex.prompt.html) || '';
    let ans = null, word = null, lang = ex.lang || (ex.area === 'en' ? 'en' : 'ca');
    if (ex.kind === 'type') {
      if (ex.numeric) ans = String(ex.answer);
      else if (isWord(String(ex.answer)) && !ex.model) word = String(ex.answer);
    } else if (ex.kind === 'choice') {
      if (['audio', 'patterns'].includes(ex.mode) || ex.options.some((o) => o.speaker)) return null;
      const good = ex.options.find((o) => String(o.value) === String(ex.answer));
      if (!good) return null;
      const t = plain(good.html), texts = ex.options.map((o) => plain(o.html));
      if (new Set(texts).size !== texts.length) return null;
      if (isNum(t) && texts.every((x) => /^\d{1,5}$/.test(x))) ans = t;
      else if (/^\p{L}{1,2}$/u.test(t) && MARK.test(prompt)) { ans = t.toLowerCase(); lang = langOf(ex, good); }
      else if (isWord(t) && texts.every((x) => isWord(x))) { word = t.toLowerCase(); lang = langOf(ex, good); }
    } else if (ex.kind === 'build') {
      const c = asChoice(ex);
      if (!c) return null;
      const t = plain((c.options.find((o) => o.value === c.answer) || {}).html);
      if (isNum(t) || /^\p{L}{1,3}$/u.test(t)) { ans = t.toLowerCase(); if (!MARK.test(c.prompt.html)) return null; return gapEx(ex, { html: c.prompt.html.replace(MARK, (m, cls, rest) => '<span class="' + cls + ' gbox" data-g="0"' + rest + '></span>'), sayBtn: c.prompt.sayBtn }, null, [ans], lang, [L('Escriu la peça que falta.', 'Type the missing piece.')]); }
      return null;
    }
    if (ans != null && ans !== '') {
      const numeric = isNum(ans);
      if (MARK.test(prompt)) {
        const html = prompt.replace(MARK, (m, cls, rest) => '<span class="' + cls + ' gbox" data-g="0"' + rest + '></span>');
        return gapEx(ex, { html, sayBtn: ex.prompt.sayBtn }, null, [ans], lang, [numeric ? L('Escriu el número que falta.', 'Type the missing number.') : L('Escriu la lletra que falta.', 'Type the missing letter.')]);
      }
      if (!numeric) return null;
      return gapEx(ex, ex.prompt, '<div class="gapnum"><span class="gw-l gap gbox" data-g="0"></span></div>', [ans], lang, [L('Escriu el número amb el teclat.', 'Type the number on the keyboard.')]);
    }
    if (word) {
      const wl = wordLine(word, lang, ex.level || 1);
      if (!wl) return null;
      return gapEx(ex, ex.prompt, wl.html, wl.gaps, lang, [wl.gaps.length > 1 ? L('Completa la paraula: escriu les lletres que falten.', 'Complete the word: type the missing letters.') : L('Completa la paraula: escriu la lletra que falta.', 'Complete the word: type the missing letter.')], word);
    }
    return null;
  }
  function gapEx(ex, prompt, line, gaps, lang, intro, word) {
    const numeric = gaps.every((g) => /^\d+$/.test(g));
    // v2.29: a I3 i I4 només s'escriuen lletres al món de les lletres (abans també sortia «hel_o» en anglès).
    const u = OM.curriculum.unit(ex.srcUnit);
    if (!numeric && ex.area !== 'read' && u && (u.g === 'i3' || u.g === 'i4')) return null;
    let keys;
    if (numeric) keys = '1234567890'.split('');
    else {
      const need = Array.from(new Set(gaps.join('').split('')));
      const pool = (lang === 'en' ? 'aeioumpstlnrcbd' : 'aeioumpstlnrcbd').split('').filter((c) => !need.includes(c));
      keys = U.shuffle(need.concat(U.sample(pool, Math.max(2, 6 - need.length))));
    }
    const wsay = word ? [{ text: word, lang }] : [];
    return keep(ex, {
      kind: 'gap', variant: 'gap', prompt: { html: (prompt && prompt.html) || '', sayBtn: (prompt && prompt.sayBtn) || (wsay.length ? wsay : ex.say) },
      line: line || '', gaps, keys, numeric, lang,
      say: (ex.kind === 'choice' || ex.kind === 'type' ? (ex.say || []) : []).concat(intro).concat(wsay),
      hint: ex.hint || [L('Mira-ho bé i torna-ho a provar.', 'Look carefully and try again.')],
      answer: gaps.join('|'),
    });
  }

  /* ---------- v2.16: sí o no (és aquesta la resposta?) ---------- */
  function tfFrom(ex) {
    const c = asChoice(ex);
    if (!c || c.options.length < 2 || c.options.some((o) => o.value === 'yes' || o.value === 'no')) return null;   // si ja és de sí o no, seria una pregunta sobre una pregunta
    const good = c.options.find((o) => o.value === c.answer);
    const yes = Math.random() < 0.5;
    const cand = yes ? good : U.pick(c.options.filter((o) => o !== good));
    if (!cand || !good) return null;
    return keep(ex, {
      kind: 'choice', variant: 'tf', layout: 'row', tf: true,
      prompt: { html: ((c.prompt && c.prompt.html) || '') + '<div class="tf-cand"><span class="tf-q">🤔</span>' + cand.html + '</div>', sayBtn: (c.prompt && c.prompt.sayBtn) || c.say },
      say: (c.say || []).concat(cand.say || []).concat([L('És aquesta la resposta? Sí o no?', 'Is this the answer? Yes or no?')]),
      options: [{ html: '<span class="tf-ic">👍</span><b>' + U.esc(OM.Lt('Sí', 'Yes')) + '</b>', value: 'yes', key: 'S' }, { html: '<span class="tf-ic">👎</span><b>' + U.esc(OM.Lt('No', 'No')) + '</b>', value: 'no', key: 'N' }],
      answer: yes ? 'yes' : 'no',
      hint: c.hint,
    });
  }

  /** Tipus de joc d'un exercici (per no repetir-ne cap més de dues vegades a la mateixa partida). */
  const sig = (ex) => (!ex ? '' : ex.variant === 'choice' ? 'choice' : ex.variant || (ex.kind + (ex.kind === 'choice' && ex.mode ? ':' + ex.mode : '')));

  /** Aplica una variant a un exercici generat. Retorna l'exercici nou o null si aquest exercici no s'hi presta. */
  function apply(ex, slot) {
    if (!ex || slot === 'base' || ex.noVary) return null;   // v2.18 noVary: exercicis que només tenen sentit tal com són
    try {
      if (slot === 'gap') return gapFrom(ex);
      if (slot === 'tf') return tfFrom(ex);
      if (slot === 'maze') {
        if (ex.kind === 'build') return mazeFromBuild(ex);
        if (ex.kind === 'type') return mazeFromType(ex);
        const c = asChoice(ex);
        return c ? mazeFromChoice(ex, c) : null;
      }
      if (slot === 'alt') {
        const c = asChoice(ex);
        if (!c) return null;
        const p = popFromChoice(ex, c);
        if (p) return p;
        // Si no hi cap en bombolles i l'exercici no era d'opcions, es fa com a pregunta d'opcions normal.
        if (c.native) return null;
        return keep(ex, { kind: 'choice', variant: 'choice', prompt: c.prompt, say: c.say, options: c.options, answer: c.answer, hint: c.hint });
      }
    } catch (e) { console.warn('Varietat', e); }
    return null;
  }
  /** Indica si val la pena tornar a generar l'exercici per intentar la variant (el tipus s'hi presta). */
  const canTry = (ex, slot) => !!ex && slot !== 'sib' && (slot === 'gap' ? ['choice', 'build', 'type'] : slot === 'maze' ? ['choice', 'sort', 'pairs', 'build', 'type'] : ['choice', 'sort', 'pairs', 'build']).includes(ex.kind) && !(ex.kind === 'sort' && ex.mode === 'share');

  /* ---------- Parades germanes ----------
   * Per a les parades amb un joc que no es pot convertir en laberint ni en bombolles, de quines parades del mateix
   * tema i curs es poden barrejar exercicis. Cada exercici es registra al concepte de la seva parada (el progrés és correcte). */
  const MIX = {
    // Números
    'm-match': ['m-count'], 'm-compare': ['m-count'], 'm-many': ['m-count'], 'm-count100': ['m-tens', 'm-order2'],
    'm-skip': ['m-tens', 'm-order2'], 'm-numline': ['m-tens', 'm-order2'], 'm-place': ['m-tens', 'm-decomp'], 'm-share': ['m-groups', 'm-mult'],
    'm-clockset': ['m-clock'], 'm4-fraccmp': ['m4-frac'],
    // Lletres i anglès
    'r-keyboard': ['r-g2', 'r-g3'], 'r-instr': ['r-comp', 'r-truefalse'], 'r-type': ['r-wordimg', 'r-read'], 'r-dict': ['r-digraph'], 'en-arrows': ['en-instr'],
    // Lògica (els laberints de la lògica es barregen amb orientació; la resta, amb jocs de lògica del mateix curs)
    'lg-memory': ['lg-odd', 'lg-shadow'], 'lg-copy': ['lg-shapeseq', 'lg-objseq'], 'lg-diff': ['lg-objseq', 'lg-relate'], 'lg-gone': ['lg-memory', 'lg-odd'],
    'lg-maze': ['lg-orient', 'lg-lr'], 'lg-maze2': ['lg-orient', 'lg-lr'], 'lg-lrmaze': ['lg-lr', 'lg-orient'], 'lg-lrmaze2': ['lg-lr', 'lg-orient'],
    'lg-puzzle': ['lg-shadow', 'lg-relate'], 'lg-sudoku': ['lg-relate', 'lg-objseq'],
    'lg-code': ['lg-rotate', 'lg-orient'], 'lg-symmetry': ['lg-rotate', 'lg-analogy'], 'lg-simon': ['lg-oddrule', 'lg-analogy'], 'lg-hidden': ['lg-oddrule', 'lg-analogy'],
    'lg-code2': ['lg-deduce', 'lg-cause'], 'lg-tangram': ['lg-function', 'lg-deduce'], 'lg-seqerror': ['lg-function', 'lg-cause'], 'lg-diff2': ['lg-deduce', 'lg-cause'],
    'lg-copymem': ['lg-cause', 'lg-function'], 'lg-sudoku2': ['lg-deduce', 'lg-function'],
    'lg-route': ['lg-cubes', 'lg-matrix'],
    // Robots i art (cursos alts: només on la parada era sempre igual)
    'ro6-debug': ['ro6-loop', 'ro6-deduce'], 'ar-notes3': ['ar-quiz3'], 'lg-code3': ['lg-matrix', 'lg-cubes'], 'lg-memory2': ['lg-seqmix', 'lg-piece'], 'lg-symmetry2': ['lg-piece', 'lg-cubes'],
    // v2.11: parades noves d'infantil que reaprofiten jocs no transformables
    'm-counttype': ['m-make5', 'm-domino'], 'lg-maze3': ['lg-orient', 'lg-lr'], 'lg-gone2': ['lg-memory', 'lg-odd4'],
    'lg-puzzle2': ['lg-whois', 'lg-samecount'], 'lg-simon2': ['lg-pattern5', 'lg-analog5'], 'ar-mosaic': ['ar-mix5', 'ar-lightdark'],
  };
  /* v2.29: a «Els números» també hi ha parades de temps, mesura, posició i formes (són matemàtiques del currículum), però no es barregen
   * amb les de comptar i calcular: enmig d'una suma sortia «ens rentem la cara: matí, tarda o nit?» i no s'entenia què hi feia. */
  const NOT_NUM = new Set(('m-shapes m-space m-size m-full m-inout m-updown m-sortshape m-heavy m-daynight m-front m-sortsize m-roundthings m-days m-measure m-daytime m-solids m-yesterday ' +
    'm-clock m-clockset m-length m-weight m-capacity m-geometry m1-geo m2-time m3-time m3-measure m3-geo m4-angles m4-perimeter m4-measure m4-time m4-mass m4-symmetry ' +
    'm5-polygon m5-units m5-angles m6-volume m6-coords m6-area').split(' '));
  /** Parada germana per a una posició de varietat (laberint o alternativa), o null. */
  function sibling(unit, slot, baseKind) {
    if (slot === 'sib' && OM.curriculum) {
      // Qualsevol parada d'exercicis del mateix món i curs (no contes ni minijocs), d'un altre generador.
      if (OM.curriculum.worlds[unit.area].path) return null;   // v2.18: en un camí propi no es barregen parades que encara no toquen
      const list = OM.curriculum.worlds[unit.area].units.filter((u) => u.kind === 'lesson' && u.g === unit.g && u.id !== unit.id && u.gen !== unit.gen && NOT_NUM.has(u.id) === NOT_NUM.has(unit.id) && !/maze|route/.test(u.gen) && OM.gen[u.gen]);
      return list.length ? U.pick(list) : null;
    }
    const ids = MIX[unit.id];
    if (!ids || !OM.curriculum) return null;
    // A la lògica, a la posició del laberint hi va preferentment un laberint de veritat (si la parada no ho és ja).
    if (slot === 'maze' && unit.area === 'logic' && baseKind !== 'route') {
      const mz = OM.curriculum.unit(unit.gi >= 5 ? 'lg-route' : 'lg-maze');
      if (mz && mz.id !== unit.id) return mz;
    }
    const list = ids.map((id) => OM.curriculum.unit(id)).filter((u) => u && u.kind === 'lesson' && u.id !== unit.id);
    return list.length ? U.pick(list) : null;
  }

  OM.variety = { plan, apply, canTry, asChoice, sibling, hasMaze, sig, pool, MIX, NOT_NUM, _size: size };
})();
