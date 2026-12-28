/* Generadors d'exercicis d'anglès americà.
 * Prioritat pedagògica: primer comprensió oral i associació so-imatge (nivells 1-2),
 * després reconeixement de la paraula escrita (3), escriptura (4) i frases (5).
 * Les instruccions passen progressivament del català a l'anglès. */
(function () {
  'use strict';
  const OM = window.OM;
  const U = OM.util, V = OM.viz;
  const EN = () => OM.content.english;
  const en = (text, extra) => Object.assign({ text, lang: 'en' }, extra || {});
  const ca = (text) => ({ text, lang: 'ca' });

  /* Idioma de les instruccions d'en Marrac al món de l'anglès (Configuració dels pares):
   *   'auto' → segons el nivell: català (1-2), anglès + català (3), només anglès (4-5)
   *   'ca'   → sempre en català
   *   'en'   → sempre en anglès (les pistes continuen en català) */
  const enLang = OM.enLang = {
    mode() { const st = OM.store && OM.store.state; if (!st) return 'auto'; if (st.settings.fumetLang === 'en') return 'en'; return st.settings.enInstr || 'auto'; },
    /** Cert si en Marrac ha de parlar en anglès (felicitacions, instruccions). */
    english(level) { const m = enLang.mode(); return m === 'en' || (m === 'auto' && level >= 3); },
    /** Cert si cal afegir la traducció al català després del text en anglès. */
    withCa(level, upTo) { const m = enLang.mode(); return m === 'ca' || (m === 'auto' && level <= (upTo || 3)); },
    /** Frase de presentació (pantalles de contes, cançons, converses, jocs). */
    intro(caText, enText) { return enLang.mode() === 'en' ? [en(enText)] : [ca(caText)]; },
  };

  /** Instrucció segons el mode i el nivell d'immersió. */
  function instr(level, caText, enText) {
    const m = enLang.mode();
    if (!enText || m === 'ca') return [ca(caText)];
    if (m === 'en') return [en(enText)];
    if (level <= 2) return [ca(caText)];
    if (level === 3) return [en(enText), ca(caText)];
    return [en(enText)];
  }

  /** Traducció catalana amb el gènere del perfil (trista/trist...). */
  const caOf = (wd) => (OM.isBoy() && wd.cam) || wd.ca;

  function optFor(wd, showWord) {
    return {
      value: wd.en,
      html: '<span class="opt-pic">' + V.enItem(wd) + '</span>' + (showWord ? '<span class="opt-word en">' + U.esc(wd.en) + '</span>' : ''),
      say: [en(wd.en)],
    };
  }

  /** Tria distractors amb il·lustració diferent de la del objectiu. */
  function distractors(pool, target, n) {
    const seen = new Set([V.enKey(target)]);
    const out = [];
    U.shuffle(pool).forEach((w) => { if (out.length < n && w !== target && !seen.has(V.enKey(w))) { seen.add(V.enKey(w)); out.push(w); } });
    return out;
  }

  function vocabPool(theme, level) {
    const n = Math.min(theme.words.length, 4 + level * 3);
    return theme.words.slice(0, n);
  }

  const MODES = {
    listenPick(ctx, th, wd, pool) {
      const n = ctx.level <= 1 ? 3 : ctx.level <= 3 ? 4 : 6;
      const opts = U.shuffle([wd].concat(distractors(pool.length >= n ? pool : th.words, wd, n - 1)));
      return {
        kind: 'choice', item: ctx.key(wd),
        say: instr(ctx.level, 'Escolta i toca el dibuix correcte.', 'Listen and find it.').concat([en(wd.en, { pause: 150 })]),
        slow: [en(wd.en, { slow: true })],
        prompt: { html: '<button class="bigsay" data-say="1" aria-label="Escolta">🔊</button>', sayBtn: [en(wd.en)] },
        options: opts.map((w) => optFor(w, false)).map((o) => Object.assign(o, { say: null })),
        answer: wd.en,
        hint: [OM.L('Pista: en català és', 'Hint: in Catalan it is'), ca(caOf(wd)), en(wd.en, { slow: true })],
        praise: [en(wd.en)],
      };
    },
    seePick(ctx, th, wd, pool) {
      const opts = U.shuffle([wd].concat(distractors(pool, wd, ctx.level >= 4 ? 3 : 2)));
      return {
        kind: 'choice', item: ctx.key(wd), layout: 'words',
        say: instr(ctx.level, 'Què és això? Tria la paraula.', 'What is this?'),
        prompt: { html: '<div class="pic-big">' + V.enItem(wd, true) + '</div>' },
        options: opts.map((w) => ({ value: w.en, html: '<span class="opt-word en big">' + U.esc(w.en) + '</span>', say: [en(w.en)], speaker: true })),
        answer: wd.en,
        hint: [OM.L('Toca l\'altaveu de cada paraula per escoltar-la.', 'Click the speaker on each word to hear it.')],
        praise: [en(wd.en)],
      };
    },
    yesNo(ctx, th, wd, pool) {
      const truth = Math.random() < 0.5;
      const shown = truth ? wd : distractors(pool, wd, 1)[0] || wd;
      const q = /^[aeiou]/i.test(wd.en) ? 'an ' : 'a ';
      const phrase = wd.color ? 'Is it ' + wd.en + '?' : wd.num ? 'Is it ' + wd.en + '?' : /s$|^[A-Z]/.test(wd.en) || wd.en.includes(' ') ? 'Is it ' + wd.en + '?' : 'Is it ' + q + wd.en + '?';
      return {
        kind: 'choice', item: ctx.key(wd), layout: 'row',
        say: enLang.withCa(ctx.level, 2) ? [ca('Escolta la pregunta i respon sí o no.'), en(phrase)] : [en(phrase)],
        prompt: { html: '<div class="pic-big">' + V.enItem(shown, true) + '</div><div class="q-en">' + U.esc(phrase) + '</div>', sayBtn: [en(phrase)] },
        options: [
          { value: 'yes', html: '<span class="emo">👍</span><span class="opt-word en">Yes</span>', say: [en('Yes')] },
          { value: 'no', html: '<span class="emo">👎</span><span class="opt-word en">No</span>', say: [en('No')] },
        ],
        answer: shown === wd ? 'yes' : 'no',
        hint: OM.isEn() ? [en('This is ' + shown.en + '.')] : [ca('Això és ' + caOf(shown) + '. I ' + wd.en + ' en català és ' + caOf(wd) + '.')],
        praise: [en(shown === wd ? 'Yes, it is!' : 'No, it is not!')],
      };
    },
    memory(ctx, th, wd, pool) {
      const n = ctx.level >= 4 ? 4 : 3;
      const items = [wd].concat(distractors(pool, wd, n - 1));
      return {
        kind: 'memory', item: ctx.key(wd),
        say: instr(ctx.level, 'Joc de memòria! Troba les parelles de dibuix i paraula.', 'Find the pairs!'),
        pairs: items.map((w) => ({ key: w.en, a: '<span class="opt-pic">' + V.enItem(w) + '</span>', b: '<span class="opt-word en">' + U.esc(w.en) + '</span>', say: [en(w.en)] })),
        items: items.map(ctx.key),
      };
    },
    repeat(ctx, th, wd) {
      const sentence = ctx.level >= 4 && th.sentences.length ? U.pick(th.sentences) : null;
      const text = sentence ? sentence.en : wd.en;
      return {
        kind: 'repeat', item: sentence ? null : ctx.key(wd), lang: 'en', text,
        say: instr(ctx.level, 'Escolta i repeteix en veu alta.', 'Listen and say it.').concat([en(text, { pause: 200 })]),
        slow: [en(text, { slow: true })],
        prompt: { html: '<div class="pic-big">' + (sentence ? V.emo(sentence.e, 'xl') : V.enItem(wd, true)) + '</div><div class="q-en">' + U.esc(text) + '</div>', sayBtn: [en(text)] },
      };
    },
    missing(ctx, th, wd, pool) {
      const word = wd.en.toLowerCase();
      const idxs = [];
      for (let i = 0; i < word.length; i++) if (/[a-z]/.test(word[i])) idxs.push(i);
      if (idxs.length < 3) return MODES.seePick(ctx, th, wd, pool);
      const i = U.pick(idxs.slice(1));
      const letter = word[i];
      const others = U.sample('abcdefghijklmnoprstuwy'.split('').filter((c) => c !== letter), 2 + (ctx.level >= 4 ? 1 : 0));
      const masked = word.slice(0, i) + '_' + word.slice(i + 1);
      return {
        kind: 'choice', item: ctx.key(wd), layout: 'letters',
        say: instr(ctx.level, 'Quina lletra falta?', 'Which letter is missing?').concat([en(wd.en)]),
        slow: [en(wd.en, { slow: true })],
        prompt: { html: '<div class="pic-mid">' + V.enItem(wd) + '</div><div class="masked en">' + U.esc(masked).replace('_', '<b class="gap">?</b>') + '</div>', sayBtn: [en(wd.en)] },
        options: U.shuffle([letter].concat(others)).map((c) => ({ value: c, html: '<span class="letter">' + c + '</span>', key: c })),
        answer: letter, keys: true,
        hint: [en(wd.en, { slow: true })],
        praise: [en(wd.en)],
      };
    },
    type(ctx, th, wd, pool) {
      if (wd.en.length > 9 || wd.en.includes(' ') || /[A-Z]/.test(wd.en)) return MODES.missing(ctx, th, wd, pool);
      return {
        kind: 'type', item: ctx.key(wd), lang: 'en',
        say: instr(ctx.level, 'Escriu la paraula amb el teclat.', 'Type the word.').concat([en(wd.en)]),
        slow: [en(wd.en, { slow: true })],
        prompt: { html: '<div class="pic-mid">' + V.enItem(wd) + '</div>', sayBtn: [en(wd.en)] },
        answer: wd.en.toLowerCase(), showLetters: ctx.level <= 4, model: ctx.level <= 3,
        hint: [en(wd.en, { slow: true })],
        praise: [en(wd.en)],
      };
    },
    sentencePick(ctx, th, wd, pool) {
      if (th.sentences.length < 3) return MODES.listenPick(ctx, th, wd, pool);
      const ss = U.sample(th.sentences, 3);
      const target = ss[0];
      return {
        kind: 'choice',
        say: instr(ctx.level, 'Escolta la frase i tria el dibuix.', 'Listen. Which picture?').concat([en(target.en, { pause: 200 })]),
        slow: [en(target.en, { slow: true })],
        prompt: { html: '<button class="bigsay" data-say="1">🔊</button>', sayBtn: [en(target.en)] },
        options: U.shuffle(ss).map((s) => ({ value: s.en, html: '<span class="opt-pic">' + V.emo(s.e) + '</span>' })),
        answer: target.en,
        hint: [en(target.en, { slow: true })],
      };
    },
    build(ctx, th, wd, pool) {
      if (!th.sentences.length) return MODES.type(ctx, th, wd, pool);
      const s = U.pick(th.sentences);
      const words = s.en.replace(/[.!?,]/g, '').split(' ');
      if (words.length > 7) return MODES.sentencePick(ctx, th, wd, pool);
      return {
        kind: 'build', lang: 'en',
        say: instr(ctx.level, 'Ordena les paraules per fer la frase.', 'Put the words in order.').concat([en(s.en, { pause: 200 })]),
        slow: [en(s.en, { slow: true })],
        prompt: { html: '<div class="pic-mid">' + V.emo(s.e) + '</div>', sayBtn: [en(s.en)] },
        target: words, tiles: U.shuffle(words.slice()), joiner: ' ', tileClass: 'en', sayTiles: true,
        hint: [en(s.en, { slow: true })],
        praise: [en(s.en)],
      };
    },
  };

  const PRE = ['i3', 'i4'];
  const MODE_BY_LEVEL = {
    1: ['listenPick', 'listenPick', 'listenPick', 'memory'],
    2: ['listenPick', 'listenPick', 'memory', 'repeat', 'yesNo'],
    3: ['listenPick', 'seePick', 'yesNo', 'missing', 'repeat', 'memory'],
    4: ['seePick', 'missing', 'type', 'sentencePick', 'repeat', 'listenPick'],
    5: ['type', 'build', 'sentencePick', 'seePick', 'missing', 'yesNo'],
  };

  function vocab(ctx) {
    const th = EN().theme(ctx.unit.theme);
    ctx.key = (w) => 'en:' + th.id + ':' + w.en;
    let pool = vocabPool(th, ctx.level);
    if (ctx.level >= 3 && th.id === 'days') pool = th.words;
    const free = pool.filter((w) => !ctx.used.has(w.en));
    const wd = OM.adaptive.pickItems(free.length ? free : pool, ctx.key, 1, { newMax: ctx.level <= 1 ? 1 : 1 })[0];
    ctx.used.add(wd.en);
    let modes = MODE_BY_LEVEL[ctx.level].slice();
    // v2.29: a I3 i I4 encara no es llegeix ni s'escriu en anglès: ni lletres que falten, ni escriure, ni ordenar paraules.
    if (PRE.includes(ctx.unit.g)) modes = modes.map((m) => ({ missing: 'yesNo', type: 'listenPick', build: 'sentencePick', seePick: 'listenPick' }[m] || m));
    if (th.id === 'colors' || th.id === 'numbers') modes = modes.filter((m) => m !== 'sentencePick' || th.sentences.length >= 3);
    let mode = U.pick(modes);
    if (mode === ctx.prevMode && Math.random() < 0.6) mode = U.pick(modes);
    ctx.prevMode = mode;
    const ex = MODES[mode](ctx, th, wd, pool);
    ex.mode = mode;
    return ex;
  }

  /* Segueix les instruccions en anglès: figures de colors i mides. */
  function instructions(ctx) {
    const C = OM.content.math.colors.slice(0, 6);
    const enColor = { red: 'red', blue: 'blue', yellow: 'yellow', green: 'green', purple: 'purple', orange: 'orange', pink: 'pink' };
    const SH = [{ id: 'star', en: 'star' }, { id: 'heart', en: 'heart' }, { id: 'circle', en: 'circle' }, { id: 'square', en: 'square' }, { id: 'triangle', en: 'triangle' }];
    const L = ctx.level;
    const n = L <= 1 ? 3 : L <= 3 ? 4 : 6;
    const items = [];
    const used = new Set();
    while (items.length < n) {
      const c = U.pick(C), s = L <= 1 ? SH[0] : U.pick(SH), big = L >= 4 ? Math.random() < 0.5 : false;
      const k = c.id + s.id + (L >= 4 ? big : '');
      if (used.has(k)) continue;
      used.add(k); items.push({ c, s, big });
    }
    const t = items[0];
    const phrase = OM.tapText(L <= 1 ? 'Click the ' + enColor[t.c.id] + ' star.' : 'Click the ' + (L >= 4 ? (t.big ? 'big ' : 'small ') : '') + enColor[t.c.id] + ' ' + t.s.en + '.');
    return {
      kind: 'choice', mode: 'instructions',
      say: [en(phrase)],
      slow: [en(phrase, { slow: true })],
      prompt: { html: '<div class="q-en">' + U.esc(phrase) + '</div>', sayBtn: [en(phrase)] },
      options: U.shuffle(items).map((it) => ({ value: it.c.id + it.s.id + it.big, html: V.shape(it.s.id, it.c.hex, L >= 4 ? (it.big ? 120 : 64) : 100) })),
      answer: t.c.id + t.s.id + t.big,
      hint: OM.isEn() ? [en('Look for the ' + (L >= 4 ? (t.big ? 'big ' : 'small ') : '') + t.c.id + ' ' + (L > 1 ? t.s.en : 'star') + '.')] : [ca('Busca el color ' + t.c.ca + (L > 1 ? ' i la forma ' + ({ star: 'd\'estrella', heart: 'de cor', circle: 'de cercle', square: 'de quadrat', triangle: 'de triangle' })[t.s.id] : '') + (L >= 4 ? (t.big ? ', la gran' : ', la petita') : '') + '.')],
      praise: [en('Great job!')],
    };
  }

  /* Direccions en anglès amb les fletxes del teclat. */
  function arrowsEn(ctx) {
    return OM.gen.arrowsCommon(ctx, 'en');
  }

  OM.gen = OM.gen || {};
  Object.assign(OM.gen, { 'en.vocab': vocab, 'en.instructions': instructions, 'en.arrows': arrowsEn });
  OM.gen._enInstr = instr;
})();
