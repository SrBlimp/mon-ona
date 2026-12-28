/* Generadors d'exercicis de lectura i escriptura en català. */
(function () {
  'use strict';
  const OM = window.OM;
  const U = OM.util, V = OM.viz;
  const C = () => OM.content.catalan;
  const ca = (text, extra) => Object.assign({ text, lang: 'ca' }, extra || {});
  const T = (s, mode) => U.esc(OM.text.ca(s, mode));
  // Instruccions d'en Marrac en l'idioma triat (el contingut a llegir sempre és en català).
  const I = (c, e, extra) => OM.L(c, e, extra);

  /** Paraules adequades al nivell (i opcionalment que només usin certes lletres). */
  function wordsFor(level, filter) {
    let ws = C().words.filter((w) => w.lv <= Math.max(1, level));
    if (filter) ws = ws.filter(filter);
    return ws.length >= 4 ? ws : C().words.filter((w) => w.lv <= 2);
  }
  const key = (w) => 'ca:w:' + w.w;
  function pickWord(ctx, pool) {
    const free = pool.filter((w) => !ctx.used.has(w.w));
    const w = OM.adaptive.pickItems(free.length ? free : pool, key, 1, { newMax: 1 })[0];
    ctx.used.add(w.w);
    return w;
  }
  function distinctWords(pool, target, n, sameInit) {
    const out = [], seenE = new Set([target.e]);
    U.shuffle(pool).forEach((w) => {
      if (out.length >= n || w === target || seenE.has(w.e)) return;
      if (sameInit === false && C().initial(w.w) === C().initial(target.w)) return;
      seenE.add(w.e); out.push(w);
    });
    return out;
  }
  const picOpt = (w, speaker) => ({ value: w.w, html: '<span class="opt-pic">' + V.emo(w.e) + '</span>', say: [ca(w.w)], speaker: !!speaker });
  const letterOpt = (l) => ({ value: l, html: '<span class="letter">' + T(l) + '</span>', key: l.length === 1 ? l : null });

  /** Lletres permeses segons els grups introduïts a la unitat. */
  function lettersUpTo(g) { return C().letters.filter((x) => x.g <= g); }

  const G = {};

  // ---- Reconeixement de lletres (vocals i consonants per grups) ----
  function letterRecognition(ctx) {
    const L = ctx.level;
    const g = ctx.unit.group || 1;
    const focus = C().letters.filter((x) => ctx.unit.group === 1 ? x.v : x.g === g);
    const known = lettersUpTo(g);
    const target = OM.adaptive.pickItems(focus, (x) => 'ca:l:' + x.l, 1)[0];
    const n = L <= 1 ? 3 : L <= 3 ? 4 : 5;
    const mode = U.pick(L <= 1 ? ['name', 'name', 'initial'] : L <= 2 ? ['name', 'initial', 'syll', 'keys'] : ['name', 'initial', 'syll', 'keys', 'case', 'build']);
    const others = U.sample(known.filter((x) => x !== target), n - 1);
    if (mode === 'name' || (mode === 'case' && L < 3)) {
      return { kind: 'choice', layout: 'letters', item: 'ca:l:' + target.l, keys: true, mode: 'letterName',
        say: [I('On és la lletra', 'Where is the letter'), ca(target.name, { pause: 100 })], prompt: { html: '<button class="bigsay" data-say="1">🔊</button>', sayBtn: [ca(target.name)] },
        options: U.shuffle([target].concat(others)).map((x) => letterOpt(x.l)), answer: target.l,
        hint: [I('És la', 'It is'), ca(target.name + ', ' + (OM.isEn() ? '' : (/^[aeiouh]/i.test(target.word) ? 'd\'' : 'de ')) + target.word)], praise: [ca(target.name + ', ' + target.word + '!')] };
    }
    if (mode === 'initial') {
      const ws = C().words.filter((w) => w.lv <= Math.max(2, L + 1));
      const right = ws.filter((w) => C().initial(w.w) === target.l);
      if (right.length) {
        const w = U.pick(right);
        const wrong = U.sample(ws.filter((x) => C().initial(x.w) !== target.l && x.e !== w.e), n - 1);
        return { kind: 'choice', item: 'ca:l:' + target.l, mode: 'initial',
          say: [I('Quin dibuix comença per la', 'Which picture starts with'), ca(target.name + '?')], prompt: { html: '<div class="bigletter">' + T(target.l) + '</div>', sayBtn: [ca(target.name)] },
          options: U.shuffle([w].concat(wrong)).map((x) => picOpt(x, true)), answer: w.w,
          hint: [I('Toca l\'altaveu de cada dibuix i escolta com comença.', 'Click the speaker on each picture and listen to how it starts.')], praise: [ca(w.w + '!')] };
      }
    }
    if (mode === 'syll' && target.syl.length > 1) {
      const s = U.pick(target.syl);
      const pool = known.flatMap((x) => x.syl).filter((x) => x !== s && x.length === s.length);
      const opts = U.shuffle([s].concat(U.sample(target.syl.filter((x) => x !== s), 1), U.sample(pool, n - 2)));
      return { kind: 'choice', layout: 'letters', item: 'ca:s:' + s, mode: 'syllable',
        say: [I('Escolta la síl·laba', 'Listen to the syllable'), ca(s, { pause: 100 })], prompt: { html: '<button class="bigsay" data-say="1">🔊</button>', sayBtn: [ca(s)] },
        options: Array.from(new Set(opts)).map((x) => ({ value: x, html: '<span class="letter syl">' + T(x) + '</span>' })), answer: s,
        hint: [ca(target.name + ', ' + s.slice(-1) + '... ' + s)], praise: [ca(s + '!')] };
    }
    if (mode === 'case') {
      const up = target.l, low = target.l.toLowerCase();
      return { kind: 'choice', layout: 'letters', item: 'ca:l:' + target.l, mode: 'case',
        say: [I('Quina és la minúscula de la', 'Which is the lowercase'), ca(target.name + '?')], prompt: { html: '<div class="bigletter">' + U.esc(up) + '</div>' },
        options: U.shuffle([low].concat(others.map((x) => x.l.toLowerCase()))).map((x) => ({ value: x, html: '<span class="letter lower">' + U.esc(x) + '</span>' })), answer: low,
        hint: [I('La minúscula és la lletra petita.', 'Lowercase is the small letter.')] };
    }
    if (mode === 'build') return G['r.wordbuild'](ctx);
    // Teclat
    if (target.l.length === 1 && /[A-ZÇ]/.test(target.l)) return { kind: 'keyfind', key: target.l, item: 'ca:l:' + target.l, say: [I('Busca al teclat la', 'Find this letter on the keyboard and press it:'), ca(target.name)], hint: [I('Mira el teclat de la pantalla: la tecla brilla.', 'Look at the keyboard on the screen: the key is glowing.')] };
    return { kind: 'choice', layout: 'letters', keys: true, say: [I('On és la lletra', 'Where is the letter'), ca(target.name)], prompt: { html: '<button class="bigsay" data-say="1">🔊</button>', sayBtn: [ca(target.name)] }, options: U.shuffle([target].concat(others)).map((x) => letterOpt(x.l)), answer: target.l, hint: [ca(target.name)] };
  }
  G['r.letters'] = letterRecognition;

  // Dígrafs: LL, NY, RR...
  G['r.digraphs'] = (ctx) => {
    const L = ctx.level;
    const d = U.pick(C().digraphs);
    const ws = C().words.filter((w) => w.w.toUpperCase().includes(d.d) && w.lv <= 5);
    const w = ws.length ? U.pick(ws) : null;
    if (w && (L >= 2 || Math.random() < 0.5)) {
      const masked = w.w.toUpperCase().replace(d.d, '__');
      const others = U.sample(C().digraphs.filter((x) => x !== d), L <= 2 ? 2 : 3).map((x) => x.d);
      return { kind: 'choice', layout: 'letters', item: key(w), say: [I('Quines lletres falten a', 'Which letters are missing in'), ca(w.w)], prompt: { html: '<div class="pic-mid">' + V.emo(w.e) + '</div><div class="masked">' + T(masked).replace('__', '<b class="gap">??</b>') + '</div>', sayBtn: [ca(w.w)] }, options: U.shuffle([d.d].concat(others)).map((x) => ({ value: x, html: '<span class="letter syl">' + T(x) + '</span>' })), answer: d.d, hint: [I('Escolta bé:', 'Listen carefully:'), ca(w.w, { slow: true })], praise: [ca(w.w + '!')] };
    }
    const s = U.pick(d.syl);
    const opts = U.shuffle([s].concat(U.sample(C().digraphs.filter((x) => x !== d).flatMap((x) => x.syl), 3)));
    return { kind: 'choice', layout: 'letters', say: [I('Escolta', 'Listen'), ca(s)], prompt: { html: '<button class="bigsay" data-say="1">🔊</button>', sayBtn: [ca(s)] }, options: Array.from(new Set(opts)).map((x) => ({ value: x, html: '<span class="letter syl">' + T(x) + '</span>' })), answer: s, hint: [I('Pensa en', 'Think of'), ca(d.word)] };
  };

  // ---- Consciència fonològica ----
  G['r.initial'] = (ctx) => {
    const L = ctx.level;
    const pool = wordsFor(L + 1, (w) => !/^(ll|ny|qu|gu|h)/i.test(w.w));
    const w = pickWord(ctx, pool);
    const init = C().initial(w.w);
    if (L >= 3 && Math.random() < 0.5) {
      // Tria la lletra inicial d'un dibuix.
      const opts = U.shuffle([init].concat(U.sample(C().letters.filter((x) => x.g <= 5 && x.l !== init).map((x) => x.l), 3)));
      return { kind: 'choice', layout: 'letters', keys: true, item: key(w), say: [I('Per quina lletra comença', 'Which letter does this word start with?'), ca(w.w)], prompt: { html: '<div class="pic-big">' + V.emo(w.e, 'xl') + '</div>', sayBtn: [ca(w.w)] }, options: opts.map(letterOpt), answer: init, hint: [ca(w.s[0] + '... ' + w.w)], praise: [ca(w.w + ', ' + C().letter(init).name + '!')] };
    }
    const n = L <= 1 ? 3 : 4;
    const others = distinctWords(pool, w, n - 1, false);
    const lt = C().letter(init);
    return { kind: 'choice', item: key(w), say: [I('Quin dibuix comença per la', 'Which picture starts with'), ca(lt.name + '?')], prompt: { html: '<div class="bigletter">' + T(init) + '</div>', sayBtn: [ca(lt.name)] }, options: U.shuffle([w].concat(others)).map((x) => picOpt(x, true)), answer: w.w, hint: [I('Escolta:', 'Listen:'), ca(lt.syl[0] + '... ' + lt.word)], praise: [ca(w.w + '!')] };
  };

  G['r.final'] = (ctx) => {
    const L = ctx.level;
    const pool = wordsFor(L + 2, (w) => /[lstnpcm]$/i.test(w.w.normalize('NFD').replace(/[̀-ͯ]/g, '')) && !/(nt|rt)$/.test(w.w));
    const w = pickWord(ctx, pool);
    const fin = C().final(w.w);
    const opts = U.shuffle([fin].concat(U.sample(['L', 'S', 'T', 'N', 'P', 'C', 'M'].filter((x) => x !== fin), L <= 2 ? 2 : 3)));
    return { kind: 'choice', layout: 'letters', keys: true, item: key(w), say: [I('Amb quina lletra acaba', 'Which letter does this word end with?'), ca(w.w)], prompt: { html: '<div class="pic-big">' + V.emo(w.e, 'xl') + '</div>', sayBtn: [ca(w.w)] }, options: opts.map(letterOpt), answer: fin, hint: [I('Digues-ho a poc a poc i escolta el final:', 'Say it slowly and listen to the end:'), ca(w.w, { slow: true })], praise: [ca(w.w + ', ' + C().letter(fin).name + '!')] };
  };

  G['r.syllcount'] = (ctx) => {
    const L = ctx.level;
    const pool = wordsFor(L + 2);
    const w = pickWord(ctx, pool);
    const n = w.s.length;
    return { kind: 'choice', layout: 'row', keys: true, item: key(w), say: [I('Quantes síl·labes té', 'How many syllables are in'), ca(w.w), I('Pica de mans per cada tros.', 'Clap once for each part.')], prompt: { html: '<div class="pic-big">' + V.emo(w.e, 'xl') + '</div>', sayBtn: [ca(w.w)] },
      options: [1, 2, 3, 4].map((k) => ({ value: k, key: String(k), html: '<span class="claps">' + '👏'.repeat(k) + '</span><span class="num sm">' + k + '</span>' })), answer: n,
      hint: [ca(w.s.join('... ')), I('Compta els trossos.', 'Count the parts.')], praise: [ca(w.s.join(', ')), I(n === 1 ? 'Una síl·laba!' : n + ' síl·labes!', n === 1 ? 'One syllable!' : n + ' syllables!')] };
  };

  // ---- Construcció i lectura de paraules ----
  G['r.wordbuild'] = (ctx) => {
    const L = ctx.level;
    const pool = wordsFor(L + 1, (w) => w.w.length <= 9 && !/[·]/.test(w.w));
    const w = pickWord(ctx, pool);
    const bySyl = L <= 2 || (L === 3 && Math.random() < 0.5);
    let target = bySyl ? w.s.slice() : Array.from(w.w);
    if (!bySyl) {
      // Agrupem dígrafs inseparables perquè siguin una sola fitxa.
      const s = w.w; target = [];
      for (let i = 0; i < s.length; i++) { const two = s.slice(i, i + 2).toLowerCase(); if (['ll', 'ny', 'qu', 'gu'].includes(two)) { target.push(s.slice(i, i + 2)); i++; } else target.push(s[i]); }
    }
    if (target.length === 1) target = Array.from(w.w);
    const extra = L >= 3 ? (bySyl ? U.sample(['ma', 'pa', 'lo', 'ta', 'ni', 'su'].filter((x) => !target.includes(x)), 1) : U.sample('aeioumpst'.split('').filter((x) => !target.includes(x)), 1)) : [];
    return { kind: 'build', item: key(w), say: [bySyl ? I('Forma la paraula amb les síl·labes', 'Build the word with the syllables') : I('Forma la paraula amb les lletres', 'Build the word with the letters'), ca(w.w)], prompt: { html: '<div class="pic-mid">' + V.emo(w.e) + '</div>', sayBtn: [ca(w.w)] },
      target: target.map((x) => OM.text.ca(x)), tiles: U.shuffle(target.concat(extra).map((x) => OM.text.ca(x))), joiner: '', tileClass: bySyl ? 'syl' : 'let', sayTiles: true,
      hint: [ca(w.s.join('... '))], praise: [ca(w.w + '!')] };
  };

  G['r.missing'] = (ctx) => {
    const L = ctx.level;
    const pool = wordsFor(L + 1, (w) => w.w.length >= 3);
    const w = pickWord(ctx, pool);
    if (L <= 2 && w.s.length >= 2) {
      const i = U.rand(0, w.s.length - 1);
      const s = w.s[i];
      const masked = w.s.map((x, k) => (k === i ? '__' : x)).join('');
      const opts = U.shuffle([s].concat(U.sample(['ma', 'pa', 'sa', 'la', 'ta', 'na', 'me', 'pi', 'lo', 'mo', 'ca', 'ro', 'ga', 'te'].filter((x) => x !== s), 2)));
      return { kind: 'choice', layout: 'letters', item: key(w), say: [I('Quina síl·laba falta a', 'Which syllable is missing in'), ca(w.w)], prompt: { html: '<div class="pic-mid">' + V.emo(w.e) + '</div><div class="masked">' + T(masked).replace('__', '<b class="gap">?</b>') + '</div>', sayBtn: [ca(w.w)] }, options: opts.map((x) => ({ value: x, html: '<span class="letter syl">' + T(x) + '</span>' })), answer: s, hint: [ca(w.s.join('... '))], praise: [ca(w.w + '!')] };
    }
    const letters = Array.from(w.w);
    const idx = letters.map((c, i) => i).filter((i) => /[a-zç]/i.test(letters[i]));
    const i = U.pick(idx);
    const c = letters[i].toUpperCase();
    const masked = letters.map((x, k) => (k === i ? '_' : x)).join('');
    const opts = U.shuffle([c].concat(U.sample('AEIOUMPLSTNRDC'.split('').filter((x) => x !== c), L >= 4 ? 3 : 2)));
    return { kind: 'choice', layout: 'letters', keys: true, item: key(w), say: [I('Quina lletra falta a', 'Which letter is missing in'), ca(w.w)], prompt: { html: '<div class="pic-mid">' + V.emo(w.e) + '</div><div class="masked">' + T(masked).replace('_', '<b class="gap">?</b>') + '</div>', sayBtn: [ca(w.w)] }, options: opts.map(letterOpt), answer: c, hint: [ca(w.w, { slow: true })], praise: [ca(w.w + '!')] };
  };

  /* Quina lletra falta? (I4–I5) Primer es veu la paraula sencera (CADIRA) i a sota la mateixa paraula
   * amb un forat (C A _ I R A). Als nivells alts ja no es mostra el model: només el dibuix i el so.
   * La unitat pot demanar només vocals (unit.vowels). Mai es fa el forat dins d'un dígraf (LL, NY, TX...). */
  function gapSlots(word, vowelsOnly, initialOrVowel) {
    const w = word.toLowerCase();
    const bad = new Set();
    w.replace(/ll|ny|rr|ss|qu|gu|tx|ix|ig$|l·l/g, (m, i) => { for (let k = 0; k < m.length; k++) bad.add(i + k); return m; });
    const out = [];
    Array.from(w).forEach((c, i) => {
      if (bad.has(i) || !/[a-zç]/.test(c)) return;
      const v = /[aeiou]/.test(c);
      if (vowelsOnly && !v) return;
      if (initialOrVowel && !(i === 0 || v)) return;
      out.push(i);
    });
    return out;
  }
  G['r.gap'] = (ctx) => {
    const L = ctx.level;
    const vowels = !!ctx.unit.vowels;
    const maxLv = L <= 1 ? 1 : L <= 3 ? 2 : 3;
    let pool = C().gapWords.filter((w) => w.lv <= maxLv && w.lv >= (L >= 4 ? 2 : 1) && gapSlots(w.w, vowels, L <= 1).length);
    if (pool.length < 4) pool = C().gapWords.filter((w) => w.lv <= 2 && gapSlots(w.w, vowels, false).length);
    const w = pickWord(ctx, pool.map((x) => ({ w: x.w, e: x.e, s: [x.w] })));
    const letters = Array.from(w.w);
    const i = U.pick(gapSlots(w.w, vowels, L <= 1));
    const c = letters[i].toUpperCase();
    const model = L <= 3;
    const nOpt = L <= 2 ? 3 : 4;
    const others = (vowels ? 'AEIOU' : 'AEIOUMPLSTNDRCBG').split('').filter((x) => x !== c && !w.w.toUpperCase().includes(x));
    const extra = others.length >= nOpt - 1 ? others : (vowels ? 'AEIOU' : 'AEIOUMPLSTNDRCBG').split('').filter((x) => x !== c);
    const opts = U.shuffle([c].concat(U.sample(extra, nOpt - 1)));
    const boxes = letters.map((x, k) => (k === i ? '<span class="gw-l gap">?</span>' : '<span class="gw-l">' + T(x) + '</span>')).join('');
    const html = '<div class="gapbox"><div class="pic-mid">' + V.emo(w.e) + '</div>' +
      (model ? '<div class="gw-model">' + T(w.w) + '</div>' : '') + '<div class="gapword">' + boxes + '</div></div>';
    return {
      kind: 'choice', layout: 'letters', keys: true, item: key(w), mode: model ? 'gap-model' : 'gap',
      say: model ? [I('Mira la paraula', 'Look at the word'), ca(w.w), I(vowels ? 'A baix hi falta una vocal. Quina és?' : 'A baix hi falta una lletra. Quina és?', vowels ? 'A vowel is missing below. Which one is it?' : 'A letter is missing below. Which one is it?')]
        : [I(vowels ? 'Quina vocal falta a' : 'Quina lletra falta a', vowels ? 'Which vowel is missing in' : 'Which letter is missing in'), ca(w.w)],
      prompt: { html, sayBtn: [ca(w.w)] },
      options: opts.map(letterOpt), answer: c,
      hint: model ? [I('Compara les dues paraules lletra per lletra. On hi ha l\'interrogant, quina lletra hi ha a dalt?', 'Compare the two words letter by letter. Where the question mark is, which letter is on top?')] : [ca(w.w, { slow: true })],
      praise: [ca(w.w + '!')],
    };
  };

  // Llegir una paraula escrita i triar-ne el dibuix (sense àudio de la paraula: és lectura!).
  G['r.readword'] = (ctx) => {
    const L = ctx.level;
    const pool = wordsFor(L);
    const w = pickWord(ctx, pool);
    const others = distinctWords(pool, w, L <= 1 ? 2 : 3);
    return { kind: 'choice', item: key(w), say: [I('Llegeix la paraula i toca el dibuix.', 'Read the word and click the picture.')], prompt: { html: '<div class="readword">' + T(w.w) + '</div>' },
      options: U.shuffle([w].concat(others)).map((x) => ({ value: x.w, html: '<span class="opt-pic">' + V.emo(x.e) + '</span>' })), answer: w.w,
      hint: [I('Llegeix-la a trossos:', 'Read it in parts:'), ca(w.s.join('... '))], praise: [ca(w.w + '!')] };
  };

  // Veure un dibuix i triar la paraula escrita correcta entre paraules semblants.
  G['r.wordimage'] = (ctx) => {
    const L = ctx.level;
    const pool = wordsFor(L);
    const w = pickWord(ctx, pool);
    const similar = U.shuffle(pool.filter((x) => x !== w && x.e !== w.e)).sort((a, b) => Math.abs(a.w.length - w.w.length) - Math.abs(b.w.length - w.w.length) + (C().initial(b.w) === C().initial(w.w) ? 1 : 0) - (C().initial(a.w) === C().initial(w.w) ? 1 : 0));
    const opts = U.shuffle([w].concat(similar.slice(0, L <= 1 ? 2 : 3)));
    return { kind: 'choice', layout: 'words', item: key(w), say: [I('Què és? Tria la paraula ben escrita.', 'What is it? Choose the word that is spelled correctly.')], prompt: { html: '<div class="pic-big">' + V.emo(w.e, 'xl') + '</div>' },
      options: opts.map((x) => ({ value: x.w, html: '<span class="opt-word big">' + T(x.w) + '</span>' })), answer: w.w,
      hint: [I('Comença per la', 'It starts with'), ca((C().letter(C().initial(w.w)) || { name: C().initial(w.w) }).name)], praise: [ca(w.w + '!')] };
  };

  // Escriure amb el teclat físic.
  G['r.type'] = (ctx) => {
    const L = ctx.level;
    const pool = wordsFor(L, (w) => w.w.length <= 8 && !/[·]/.test(w.w));
    const w = pickWord(ctx, pool);
    return { kind: 'type', item: key(w), lang: 'ca', say: [I('Escriu', 'Type'), ca(w.w), OM.touch() ? I('amb les lletres. Prem el botó verd quan acabis.', 'with the letters. Press the green button when you finish.') : I('amb el teclat. Prem Enter quan acabis.', 'on the keyboard. Press Enter when you finish.')], prompt: { html: '<div class="pic-mid">' + V.emo(w.e) + '</div>', sayBtn: [ca(w.w)] },
      answer: w.w, showLetters: L <= 3, model: L <= 2, strict: L >= 5,
      hint: [ca(w.s.join('... '))], praise: [ca(w.w + '!')] };
  };

  // Majúscules i minúscules.
  G['r.case'] = (ctx) => {
    const L = ctx.level;
    const ls = U.sample(C().letters.filter((x) => x.g <= 5 && x.l.length === 1), L <= 2 ? 3 : 4);
    if (Math.random() < 0.4) {
      return { kind: 'memory', say: [I('Troba les parelles de majúscula i minúscula.', 'Find the pairs of uppercase and lowercase letters.')], pairs: ls.map((x) => ({ key: x.l, a: '<span class="letter">' + x.l + '</span>', b: '<span class="letter lower">' + x.l.toLowerCase() + '</span>', say: [ca(x.name)] })) };
    }
    const t = ls[0];
    const toLower = Math.random() < 0.6;
    return { kind: 'choice', layout: 'letters', say: [toLower ? I('Quina és la minúscula?', 'Which one is the lowercase letter?') : I('Quina és la majúscula?', 'Which one is the uppercase letter?')], prompt: { html: '<div class="bigletter' + (toLower ? '' : ' lower') + '">' + (toLower ? t.l : t.l.toLowerCase()) + '</div>', sayBtn: [ca(t.name)] },
      options: U.shuffle(ls).map((x) => ({ value: x.l, html: '<span class="letter' + (toLower ? ' lower' : '') + '">' + (toLower ? x.l.toLowerCase() : x.l) + '</span>' })), answer: t.l, hint: [I('És la', 'It is'), ca(t.name)] };
  };

  // Frases: llegir i entendre, i ordenar paraules.
  G['r.sentence'] = (ctx) => {
    const L = ctx.level;
    const pool = C().sentences.filter((s) => s.lv <= L + 1 && s.lv >= Math.max(1, L - 1));
    const s = U.pick(pool.filter((x) => !ctx.used.has(x.t)).length ? pool.filter((x) => !ctx.used.has(x.t)) : pool);
    ctx.used.add(s.t);
    const words = s.t.replace(/[.!?,]/g, '').split(' ');
    if (L >= 3 && words.length <= 7 && Math.random() < 0.5) {
      return { kind: 'build', say: [I('Ordena les paraules per formar la frase.', 'Put the words in order to make the sentence.')], prompt: { html: '<div class="pic-mid">' + V.emo(s.e) + '</div>', sayBtn: [ca(s.t)] }, sayTiles: true, target: words.map((x) => OM.text.ca(x)), tiles: U.shuffle(words.map((x) => OM.text.ca(x))), joiner: ' ', tileClass: 'word', hint: [ca(s.t)], praise: [ca(s.t)] };
    }
    const others = U.sample(C().sentences.filter((x) => x !== s && x.e !== s.e), 2);
    return { kind: 'choice', say: [I('Llegeix la frase i tria el dibuix.', 'Read the sentence and choose the picture.')], prompt: { html: '<div class="readsentence">' + T(s.t) + '</div>' }, options: U.shuffle([s].concat(others)).map((x) => ({ value: x.t, html: '<span class="opt-pic">' + V.emo(x.e) + '</span>' })), answer: s.t, hint: [ca(s.t, { slow: true })], praise: [ca(s.t)] };
  };

  // Dictat interactiu.
  G['r.dictation'] = (ctx) => {
    const L = ctx.level;
    if (L >= 4 && Math.random() < 0.5) {
      const s = U.pick(C().sentences.filter((x) => x.lv <= 3 && x.t.length <= 22));
      const ans = s.t.replace(/[.!?]/g, '');
      return { kind: 'type', lang: 'ca', say: [I('Dictat! Escriu la frase:', 'Dictation! Type the sentence:'), ca(s.t, { pause: 300 }), ca(s.t, { slow: true })], prompt: { html: '<button class="bigsay" data-say="1">🔊</button>', sayBtn: [ca(s.t, { slow: true })] }, answer: ans, showLetters: false, hint: [ca(s.t, { slow: true })], praise: [ca(s.t)] };
    }
    const pool = wordsFor(L, (w) => w.w.length <= 8 && !/[·]/.test(w.w));
    const w = pickWord(ctx, pool);
    return { kind: 'type', item: key(w), lang: 'ca', say: [I('Dictat! Escriu la paraula', 'Dictation! Type the word'), ca(w.w, { pause: 300 })], prompt: { html: '<button class="bigsay" data-say="1">🔊</button>', sayBtn: [ca(w.w, { slow: true })] }, answer: w.w, showLetters: L <= 2, strict: L >= 5, hint: [ca(w.s.join('... '))], praise: [ca(w.w + '!')], reveal: w.e };
  };

  // Trobar lletres al teclat del MacBook.
  G['r.keyboard'] = (ctx) => {
    const L = ctx.level;
    const pool = C().letters.filter((x) => x.l.length === 1 && x.g <= Math.min(7, 1 + L * 1.5));
    const t = U.pick(pool);
    if (L >= 3 && Math.random() < 0.4) {
      const w = U.pick(wordsFor(2, (x) => x.w.length <= 4 && /^[a-z]+$/.test(x.w)));
      return { kind: 'type', item: key(w), lang: 'ca', say: [I('Escriu', 'Type'), ca(w.w)], prompt: { html: '<div class="pic-mid">' + V.emo(w.e) + '</div><div class="readword">' + T(w.w) + '</div>', sayBtn: [ca(w.w)] }, answer: w.w, showLetters: false, model: true, hint: [I('Copia les lletres una a una.', 'Copy the letters one by one.')] };
    }
    return { kind: 'keyfind', key: t.l, item: 'ca:l:' + t.l, say: [I('Prem al teclat la', 'Press this letter on the keyboard:'), ca(t.name)], hint: [I('Mira el teclat de la pantalla: la tecla brilla.', 'Look at the keyboard on the screen: the key is glowing.')] };
  };

  OM.gen = OM.gen || {};
  Object.assign(OM.gen, G);
})();
