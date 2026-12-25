/* Generadors d'exercicis de matemàtiques. Tots generen quantitats i situacions noves cada vegada,
 * escalades pel nivell (1..5) que decideix el motor adaptatiu per a cada concepte.
 * Cada text té versió catalana i anglesa: en Marrac fa servir l'idioma triat pels pares (OM.L). */
(function () {
  'use strict';
  const OM = window.OM;
  const U = OM.util, V = OM.viz;
  const M = () => OM.content.math;
  const T = (c, e, extra) => OM.L(c, e, extra);
  const ca = (text, extra) => Object.assign({ text, lang: 'ca' }, extra || {});
  const en = () => OM.isEn();

  const quant = (o) => (o.g === 'f' ? 'Quantes ' : 'Quants ') + o.pl;
  const nm = (o, n) => (n === 1 ? o.sg : o.pl);
  const nmEn = (o, n) => (n === 1 ? o.esg : o.epl);
  const numOpt = (n, extra) => Object.assign({ value: n, html: '<span class="num">' + n + '</span>', key: String(n).length === 1 ? String(n) : null }, extra || {});
  const numChoice = (answer, n, lo, hi) => U.numOptions(answer, n, lo, hi).map((v) => numOpt(v));
  const obj = () => U.pick(M().objects);
  const cents = (v) => (v >= 100
    ? T(Math.floor(v / 100) + (v >= 200 ? ' euros' : ' euro') + (v % 100 ? ' i ' + (v % 100) + ' cèntims' : ''), Math.floor(v / 100) + (v >= 200 ? ' euros' : ' euro') + (v % 100 ? ' and ' + (v % 100) + ' cents' : '')).text
    : T(v + (v === 1 ? ' cèntim' : ' cèntims'), v + (v === 1 ? ' cent' : ' cents')).text);

  /** Exercici numèric: elecció als nivells baixos i, a vegades, escriptura amb el teclat als alts. */
  function numericEx(ctx, base, answer, lo, hi) {
    const typing = ctx.level >= 3 && Math.random() < (ctx.level >= 5 ? 0.6 : 0.35);
    if (typing) return Object.assign(base, { kind: 'type', answer: String(answer), numeric: true });
    return Object.assign(base, { kind: 'choice', layout: 'nums', options: numChoice(answer, ctx.level <= 1 ? 3 : 4, lo, hi), answer, keys: true });
  }

  const G = {};

  G['m.count'] = (ctx) => {
    const L = ctx.level, o = obj();
    const max = [5, 10, 15, 20, 30][L - 1];
    const n = U.rand(L <= 1 ? 1 : 3, max);
    return numericEx(ctx, {
      say: [T(quant(o) + ' hi ha? ' + (o.g === 'f' ? 'Compta-les' : 'Compta\'ls') + ' tocant cada dibuix.', 'How many ' + o.epl + ' are there? Count them by clicking each one.')],
      prompt: { html: '<div class="countbox">' + V.group(o.e, n) + '</div>' }, countable: true,
      hint: [T('Toca cada ' + o.sg + ' i compta en veu alta: u, dos, tres...', 'Click each ' + o.esg + ' and count out loud: one, two, three...')],
      praise: [T('N\'hi ha ' + n + '!', 'There are ' + n + '!')],
    }, n, 0, max + 3);
  };

  G['m.numrec'] = (ctx) => {
    const L = ctx.level;
    const max = [10, 20, 50, 100, 100][L - 1];
    const n = U.rand(L <= 1 ? 0 : 1, max);
    const num = T(String(n), String(n));
    if (L >= 4 && Math.random() < 0.5) {
      return { kind: 'type', numeric: true, say: [T('Escriu el número ' + n + ' amb el teclat.', 'Type the number ' + n + ' on the keyboard.')], prompt: { html: '<button class="bigsay" data-say="1">🔊</button>', sayBtn: [num] }, answer: String(n), hint: [T('Primer les desenes, després les unitats.', 'First the tens, then the ones.')] };
    }
    const opts = U.numOptions(n, L <= 1 ? 3 : L <= 3 ? 4 : 6, 0, max).map((v) => numOpt(v));
    return { kind: 'choice', layout: 'nums', keys: max <= 10, say: [T('On és el número', 'Where is the number'), num], prompt: { html: '<button class="bigsay" data-say="1">🔊</button>', sayBtn: [num] }, options: opts, answer: n, hint: [T(n >= 10 ? 'Fixa\'t en el primer número: són les desenes.' : 'Escolta-ho una altra vegada.', n >= 10 ? 'Look at the first digit: those are the tens.' : 'Listen again.'), num] };
  };

  G['m.match'] = (ctx) => {
    const L = ctx.level, o = obj();
    const n = U.rand(L <= 1 ? 1 : 2, [5, 8, 10, 15, 20][L - 1]);
    return {
      kind: 'tap', target: n, emoji: o.e, max: Math.max(10, n + 5),
      say: [T('Posa ' + n + ' ' + nm(o, n) + ' a la cistella. Quan acabis, prem el botó verd o la tecla Enter.', 'Put ' + n + ' ' + nmEn(o, n) + ' in the basket. When you finish, press the green button or the Enter key.')],
      prompt: { html: '<div class="bigq"><span class="num">' + n + '</span> ' + V.emo(o.e) + '</div>' },
      hint: [T('Compta mentre en poses. Si en sobra algun, toca\'l per treure\'l.', 'Count as you add them. If there are too many, click one to take it out.')],
      praise: [T('Molt bé, hi ha ' + n + ' ' + nm(o, n) + '!', 'Great, there ' + (n === 1 ? 'is ' : 'are ') + n + ' ' + nmEn(o, n) + '!')],
    };
  };

  G['m.order'] = (ctx) => {
    const L = ctx.level;
    const k = [3, 4, 4, 5, 5][L - 1];
    let nums;
    if (L <= 2) { const s = U.rand(1, (L === 1 ? 10 : 20) - k + 1); nums = Array.from({ length: k }, (_, i) => s + i); }
    else { const set = new Set(); const hi = [0, 0, 30, 100, 100][L - 1]; while (set.size < k) set.add(U.rand(1, hi)); nums = Array.from(set).sort((a, b) => a - b); }
    const desc = L >= 5 && Math.random() < 0.5;
    if (desc) nums.reverse();
    return {
      kind: 'build', style: 'train',
      say: [desc ? T('Ordena els vagons del més gran al més petit.', 'Put the train cars in order, from the biggest to the smallest.') : T('Ordena els vagons del tren del més petit al més gran.', 'Put the train cars in order, from the smallest to the biggest.')],
      prompt: { html: '' },
      target: nums.map(String), tiles: U.shuffle(nums.map(String)), joiner: ' ', lang: en() ? 'en' : 'ca',
      hint: [desc ? T('Comença pel número més gran.', 'Start with the biggest number.') : T('Comença pel número més petit.', 'Start with the smallest number.')],
    };
  };

  G['m.missing'] = (ctx) => {
    const L = ctx.level;
    let step = 1, start;
    const len = 5;
    if (L === 1) start = U.rand(1, 6);
    else if (L === 2) start = U.rand(1, 15);
    else if (L === 3) { step = U.pick([1, -1, 2]); start = step < 0 ? U.rand(6, 20) : U.rand(0, 12); }
    else if (L === 4) { step = U.pick([2, 5, 10]); start = step * U.rand(0, 4); }
    else { step = U.pick([2, 3, 5, 10, -2, -10]); start = step < 0 ? U.rand(30, 100) : U.rand(0, 40); }
    const seq = Array.from({ length: len }, (_, i) => start + i * step);
    const gap = U.rand(1, len - 2);
    const ans = seq[gap];
    const html = seq.map((v, i) => (i === gap ? '<span class="seq gap">?</span>' : '<span class="seq">' + v + '</span>')).join('');
    const s = Math.abs(step);
    return numericEx(ctx, {
      say: [T('Quin número falta?', 'Which number is missing?')],
      prompt: { html: '<div class="seqrow">' + html + '</div>' },
      hint: [step === 1 ? T('Compta endavant: un, dos, tres...', 'Count forward: one, two, three...') : step === -1 ? T('Compta enrere.', 'Count backward.') : T('Mira quant salta cada número: de ' + s + ' en ' + s + '.', 'Look how much each number jumps: by ' + s + 's.')],
      praise: [T('Sí, és el ' + ans + '!', 'Yes, it is ' + ans + '!')],
    }, ans, 0, Math.max(...seq) + 10);
  };

  G['m.compare'] = (ctx) => {
    const L = ctx.level;
    if (L <= 2) {
      const o = obj(), o2 = L === 1 ? o : obj();
      const a = U.rand(1, L === 1 ? 6 : 10);
      let b = U.rand(1, L === 1 ? 6 : 10);
      if (L === 1) while (a === b) b = U.rand(1, 6);
      const askLess = L === 2 && Math.random() < 0.4;
      const equalOk = L === 2 && a === b;
      const opts = [
        { value: 'a', html: '<span class="cmpgroup">' + V.group(o.e, a) + '</span>' },
        { value: 'b', html: '<span class="cmpgroup">' + V.group(o2.e, b) + '</span>' },
      ];
      if (L === 2) opts.push({ value: '=', html: '<span class="eqbtn">=</span><span class="opt-word">' + U.esc(OM.Lt('Iguals', 'Same')) + '</span>', say: [T('Iguals', 'The same')] });
      const ans = equalOk ? '=' : (askLess ? (a < b ? 'a' : 'b') : (a > b ? 'a' : 'b'));
      const q = askLess ? T('On n\'hi ha menys?', 'Where are there fewer?') : T('On n\'hi ha més?' + (L === 2 ? ' Si n\'hi ha els mateixos, toca iguals.' : ''), 'Where are there more?' + (L === 2 ? ' If they are the same, click equal.' : ''));
      return { kind: 'choice', layout: 'row', say: [q], prompt: { html: '' }, options: opts, answer: ans, countable: true, hint: [T('Compta els dos grups i compara.', 'Count both groups and compare.')] };
    }
    const hi = [0, 0, 20, 50, 100][L - 1];
    const a = U.rand(0, hi);
    let b = Math.random() < 0.15 ? a : U.rand(0, hi);
    if (L === 3) {
      while (b === a) b = U.rand(0, hi);
      return { kind: 'choice', layout: 'row', say: [T('Quin número és més gran?', 'Which number is bigger?')], prompt: { html: '' }, options: [numOpt(a), numOpt(b)].map((o) => Object.assign(o, { key: null })), answer: Math.max(a, b), hint: [T('El més gran és el que està més lluny quan comptes.', 'The bigger one comes later when you count.')] };
    }
    const sign = a > b ? '>' : a < b ? '<' : '=';
    return {
      kind: 'choice', layout: 'row', say: [T('Tria el signe: més gran, més petit o igual.', 'Choose the sign: greater than, less than or equal to.')],
      prompt: { html: '<div class="seqrow"><span class="seq">' + a + '</span><span class="seq gap">?</span><span class="seq">' + b + '</span></div>' },
      options: [['>', 'més gran que', 'greater than'], ['<', 'més petit que', 'less than'], ['=', 'igual a', 'equal to']].map(([s, c, e]) => ({ value: s, html: '<span class="num">' + U.esc(s) + '</span>', say: [T(c, e)] })),
      answer: sign, hint: [T('La boca del cocodril sempre s\'obre cap al número més gran: >.', 'The alligator\'s mouth always opens toward the bigger number: >.')],
    };
  };

  function addSub(ctx, op) {
    const L = ctx.level, o = obj();
    const max = [5, 10, 10, 20, 100][L - 1];
    let a, b;
    if (op === '+') {
      if (L === 5) { if (Math.random() < 0.5) { a = U.rand(1, 8) * 10; b = U.rand(1, 9 - a / 10) * 10; } else { a = U.rand(11, 89); b = U.rand(1, 9 - (a % 10) || 1); } }
      else { a = U.rand(0, max - 1); b = U.rand(1, max - a); }
    } else if (L === 5) { a = U.rand(20, 99); b = U.rand(1, a % 10 || 1); if (Math.random() < 0.5) { a = U.rand(3, 9) * 10; b = U.rand(1, a / 10 - 1) * 10; } }
    else { a = U.rand(1, max); b = U.rand(0, a); }
    const ans = op === '+' ? a + b : a - b;
    const visual = L <= 2;
    let html = '';
    if (visual) {
      html = op === '+'
        ? '<div class="opvis">' + V.group(o.e, a) + '<span class="opsign">+</span>' + V.group(o.e, b) + '</div>'
        : '<div class="opvis">' + V.group(o.e, a - b) + '<span class="crossed">' + V.group(o.e, b) + '</span></div>';
    }
    html += '<div class="equation"><span>' + a + '</span><span>' + (op === '+' ? '+' : '−') + '</span><span>' + b + '</span><span>=</span><span class="gap">?</span></div>';
    const say = op === '+' ? T(a + ' més ' + b + '. Quant fa?', a + ' plus ' + b + '. How much is it?') : T(a + ' menys ' + b + '. Quant en queden?', a + ' minus ' + b + '. How many are left?');
    const big = Math.max(a, b), small = Math.min(a, b);
    const hint = op === '+'
      ? (visual ? T('Compta tots els dibuixos junts.', 'Count all the pictures together.') : T('Comença pel ' + big + ' i compta endavant ' + small + '.', 'Start at ' + big + ' and count forward ' + small + '.'))
      : (visual ? T('Els dibuixos ratllats ja no hi són. Compta els que queden.', 'The crossed-out pictures are gone. Count the ones that are left.') : T('Comença pel ' + a + ' i compta enrere ' + b + '.', 'Start at ' + a + ' and count back ' + b + '.'));
    return numericEx(ctx, {
      say: [say], prompt: { html }, countable: visual, hint: [hint],
      praise: [T(a + (op === '+' ? ' més ' : ' menys ') + b + ' fa ' + ans + '.', a + (op === '+' ? ' plus ' : ' minus ') + b + ' is ' + ans + '.')],
    }, ans, 0, max + (op === '+' ? 5 : 0));
  }
  /* Sumes i restes fins a 10 (I4–I5): sempre amb resultat ≤ 10, amb dibuixos d'objectes de cada dia,
   * després amb el marc del 10 i, al final, només amb números. Una sola parada pot barrejar + i − (op = 'mix'). */
  const SMALL_OBJ = ['🍎', '🍓', '🍌', '⭐', '🎈', '🌸', '🍪', '🚗', '🍒', '🧁'];
  const numW = (n, g) => (n === 1 ? (g === 'f' ? 'una' : 'un') : n === 2 ? (g === 'f' ? 'dues' : 'dos') : String(n));
  function tenFrame(a, b, op) {
    // Marc de deu: 2 files de 5. Suma: a caselles d'un color i b d'un altre. Resta: a plenes i les b últimes ratllades.
    let s = '<span class="tenframe">';
    for (let i = 0; i < 10; i++) {
      const cls = op === '+' ? (i < a ? 'a' : i < a + b ? 'b' : '') : (i < a - b ? 'a' : i < a ? 'a out' : '');
      s += '<i class="' + cls + '"></i>';
    }
    return s + '</span>';
  }
  function upTo10(ctx, op) {
    const L = ctx.level;
    if (op === 'mix') op = Math.random() < 0.5 ? '+' : '-';
    const max = [5, 6, 8, 10, 10][L - 1];
    const o = M().objects.find((x) => x.e === U.pick(SMALL_OBJ)) || obj();
    let a, b;
    if (op === '+') { a = U.rand(1, max - 1); b = U.rand(1, max - a); }
    else { a = U.rand(2, max); b = U.rand(1, L >= 3 ? a : a - 1); }
    const ans = op === '+' ? a + b : a - b;
    // Nivell 5: a vegades el que falta és el segon número (3 + ? = 7).
    const missing = L >= 5 && Math.random() < 0.35;
    const vis = L <= 3 ? 'obj' : L === 4 ? 'frame' : 'none';
    let html = '';
    if (vis === 'obj') html = op === '+' ? '<div class="opvis">' + V.group(o.e, a) + '<span class="opsign">+</span>' + V.group(o.e, b) + '</div>' : '<div class="opvis">' + V.group(o.e, a - b) + '<span class="crossed">' + V.group(o.e, b) + '</span></div>';
    if (vis === 'frame') html = '<div class="opvis">' + tenFrame(a, b, op) + '</div>';
    const sg = op === '+' ? '+' : '−';
    html += missing
      ? '<div class="equation"><span>' + a + '</span><span>' + sg + '</span><span class="gap">?</span><span>=</span><span>' + ans + '</span></div>'
      : '<div class="equation"><span>' + a + '</span><span>' + sg + '</span><span>' + b + '</span><span>=</span><span class="gap">?</span></div>';
    let say;
    if (missing) say = op === '+' ? T(a + ' més quant fa ' + ans + '?', a + ' plus what makes ' + ans + '?') : T(a + ' menys quant fa ' + ans + '?', a + ' minus what makes ' + ans + '?');
    else if (vis === 'obj') say = op === '+'
      ? T('Tenim ' + numW(a, o.g) + ' ' + nm(o, a) + ' i en posem ' + numW(b, o.g) + ' més. ' + quant(o) + ' tenim ara?', 'We have ' + a + ' ' + nmEn(o, a) + ' and we add ' + b + ' more. How many ' + o.epl + ' do we have now?')
      : T('Tenim ' + numW(a, o.g) + ' ' + nm(o, a) + ' i en traiem ' + numW(b, o.g) + '. ' + quant(o) + ' queden?', 'We have ' + a + ' ' + nmEn(o, a) + ' and we take away ' + b + '. How many ' + o.epl + ' are left?');
    else say = op === '+' ? T(a + ' més ' + b + '. Quant fa?', a + ' plus ' + b + '. How much is it?') : T(a + ' menys ' + b + '. Quant fa?', a + ' minus ' + b + '. How much is it?');
    const hint = vis === 'obj'
      ? (op === '+' ? T('Compta tots els dibuixos junts.', 'Count all the pictures together.') : T('Els dibuixos ratllats ja no hi són. Compta els que queden.', 'The crossed-out pictures are gone. Count the ones that are left.'))
      : vis === 'frame'
        ? (op === '+' ? T('Compta totes les caselles plenes del marc.', 'Count all the full boxes in the frame.') : T('Compta les caselles plenes que no estan ratllades.', 'Count the full boxes that are not crossed out.'))
        : (op === '+' ? T('Comença pel ' + Math.max(a, b) + ' i compta endavant amb els dits.', 'Start at ' + Math.max(a, b) + ' and count forward on your fingers.') : T('Comença pel ' + a + ' i compta enrere amb els dits.', 'Start at ' + a + ' and count back on your fingers.'));
    const right = missing ? b : ans;
    const base = { say: [say], prompt: { html }, countable: vis === 'obj', hint: [hint], praise: [T(a + (op === '+' ? ' més ' : ' menys ') + b + ' fa ' + ans + '.', a + (op === '+' ? ' plus ' : ' minus ') + b + ' is ' + ans + '.')] };
    // Fins al nivell 4, sempre triar entre números; al 5, a vegades escriure'l amb el teclat.
    if (L >= 5 && Math.random() < 0.3) return Object.assign(base, { kind: 'type', answer: String(right), numeric: true });
    return Object.assign(base, { kind: 'choice', layout: 'nums', options: numChoice(right, L <= 1 ? 3 : 4, 0, 10), answer: right, keys: true });
  }
  G['m.add10'] = (ctx) => upTo10(ctx, '+');
  G['m.sub10'] = (ctx) => upTo10(ctx, '-');
  G['m.addsub10'] = (ctx) => upTo10(ctx, 'mix');
  G['m.add'] = (ctx) => addSub(ctx, '+');
  G['m.sub'] = (ctx) => addSub(ctx, '-');

  G['m.tens'] = (ctx) => {
    const L = ctx.level;
    let t, u;
    if (L === 1) { t = U.rand(1, 3); u = 0; }
    else if (L === 2) { t = U.rand(1, 3); u = U.rand(0, 9); }
    else { t = U.rand(1, 9); u = U.rand(0, 9); }
    const n = t * 10 + u;
    if (L >= 4 && Math.random() < 0.5) {
      const askT = Math.random() < 0.5;
      return { kind: 'choice', layout: 'nums', keys: true, say: [T('Quantes ' + (askT ? 'desenes' : 'unitats') + ' té el número ' + n + '?', 'How many ' + (askT ? 'tens' : 'ones') + ' are in the number ' + n + '?')], prompt: { html: '<div class="bigq"><span class="num tens">' + t + '</span><span class="num units">' + u + '</span></div>' }, options: numChoice(askT ? t : u, 4, 0, 9), answer: askT ? t : u, hint: [T('El primer número són les desenes, el segon les unitats.', 'The first digit is the tens, the second is the ones.')] };
    }
    return numericEx(ctx, { say: [T('Cada barra és una desena: deu cubs. Quin número és?', 'Each bar is a ten: ten cubes. What number is it?')], prompt: { html: '<div class="countbox">' + V.base10(t, u) + '</div>' }, hint: [T(t + ' desenes són ' + t * 10 + '. Després suma els cubs solts.', t + ' tens are ' + t * 10 + '. Then add the single cubes.')], praise: [T(t + ' desenes i ' + u + ' unitats fan ' + n + '.', t + ' tens and ' + u + ' ones make ' + n + '.')] }, n, 0, 99);
  };

  G['m.double'] = (ctx) => {
    const L = ctx.level, o = obj();
    const half = L === 3 || (L === 5 && Math.random() < 0.5);
    if (!half) {
      const n = U.rand(1, [5, 10, 10, 20, 25][L - 1]);
      const vis = L <= 2;
      return numericEx(ctx, { say: [T('Quin és el doble de ' + n + '? El doble és dues vegades el mateix número.', 'What is double ' + n + '? Double means two times.')], prompt: { html: vis ? '<div class="opvis mirror">' + V.group(o.e, n) + '<span class="mirrorline"></span>' + V.group(o.e, n) + '</div>' : '<div class="equation"><span>' + n + '</span><span>+</span><span>' + n + '</span><span>=</span><span class="gap">?</span></div>' }, countable: vis, hint: [T('Suma ' + n + ' més ' + n + '.', 'Add ' + n + ' plus ' + n + '.')], praise: [T('El doble de ' + n + ' és ' + 2 * n + '.', 'Double ' + n + ' is ' + 2 * n + '.')] }, 2 * n, 0, 4 * n + 4);
    }
    const n = U.rand(1, L === 3 ? 5 : 20) * 2;
    return numericEx(ctx, { say: [T('Repartim ' + n + ' ' + o.pl + ' entre dos amics. Quants en té cadascun? És la meitat.', 'Let\'s share ' + n + ' ' + o.epl + ' between two friends. How many does each one get? That is half.')], prompt: { html: '<div class="countbox">' + V.group(o.e, n) + '</div><div class="bigq">👧 👦</div>' }, countable: true, hint: [T('Dona\'n un a cada amic per torns.', 'Give one to each friend, taking turns.')], praise: [T('La meitat de ' + n + ' és ' + n / 2 + '.', 'Half of ' + n + ' is ' + n / 2 + '.')] }, n / 2, 0, n);
  };

  G['m.shapes'] = (ctx) => {
    const L = ctx.level, S = M().shapes, C = M().colors;
    const avail = S.slice(0, [3, 6, 8, 8, 10][L - 1]);
    if (L >= 4 && Math.random() < 0.5) {
      const poly = avail.filter((s) => [3, 4, 5, 6].includes(s.sides));
      const s = U.pick(poly);
      return { kind: 'choice', layout: 'nums', keys: true, say: [T('Quants costats té aquesta figura?', 'How many sides does this shape have?')], prompt: { html: '<div class="pic-big">' + V.shape(s.id, U.pick(C).hex, 170) + '</div>' }, options: numChoice(s.sides, 4, 3, 8), answer: s.sides, hint: [T('Toca cada costat i compta.', 'Count each side.')], praise: [T('El ' + s.ca + ' té ' + s.sides + ' costats.', 'A ' + s.en + ' has ' + s.sides + ' sides.')] };
    }
    const t = U.pick(avail);
    const n = L <= 1 ? 3 : 4;
    const opts = U.shuffle([t].concat(U.sample(avail.filter((s) => s !== t), n - 1)));
    const art = t.g === 'f' ? 'l\'' : 'el ';
    return { kind: 'choice', say: [T('Toca ' + art + t.ca + '.', 'Click the ' + t.en + '.')], prompt: { html: '' }, options: opts.map((s) => ({ value: s.id, html: V.shape(s.id, U.pick(C).hex, 110), say: [T(s.ca, s.en)] })), answer: t.id, hint: [t.sides ? T('Té ' + t.sides + ' puntes.', 'It has ' + t.sides + ' corners.') : T('No té cap punta.', 'It has no corners.')], praise: [T('Això és ' + (t.g === 'f' ? 'una ' : 'un ') + t.ca + '!', 'That is ' + (/^[aeiou]/.test(t.en) ? 'an ' : 'a ') + t.en + '!')] };
  };

  G['m.patterns'] = (ctx) => {
    const L = ctx.level, C = M().colors, S = M().shapes;
    if (L === 5 && Math.random() < 0.5) {
      const st = U.pick([1, 2, 3, 5]), a = U.rand(0, 10);
      const seq = [0, 1, 2, 3].map((i) => a + i * st);
      return numericEx(ctx, { say: [T('Què ve després?', 'What comes next?')], prompt: { html: '<div class="seqrow">' + seq.map((v) => '<span class="seq">' + v + '</span>').join('') + '<span class="seq gap">?</span></div>' }, hint: [T('Cada número augmenta ' + st + '.', 'Each number goes up by ' + st + '.')] }, a + 4 * st, 0, a + 6 * st);
    }
    const tmpl = { 1: ['AB'], 2: ['AB', 'ABC'], 3: ['ABC', 'AAB', 'ABB'], 4: ['AABB', 'ABB', 'ABCD'], 5: ['AABC', 'ABAC', 'AABB'] }[L];
    const pat = U.pick(tmpl);
    const letters = Array.from(new Set(pat.split('')));
    const useShape = L >= 2 && Math.random() < 0.5;
    const elems = U.sample(useShape ? S.slice(0, 6) : C, letters.length);
    const col = U.pick(C);
    const draw = (k) => { const e = elems[letters.indexOf(k)]; return useShape ? V.shape(e.id, col.hex, 64) : V.shape('circle', e.hex, 64); };
    const full = [];
    while (full.length < 9) full.push(...pat.split(''));
    const shown = full.slice(0, L <= 2 ? 6 : 8);
    const next = full[shown.length];
    const optsK = letters.slice();
    if (optsK.length < 3) { const extra = useShape ? S.find((s) => !elems.includes(s)) : C.find((c) => !elems.includes(c)); elems.push(extra); letters.push('Z'); optsK.push('Z'); }
    return { kind: 'choice', layout: 'row', say: [T('Què ve després a la sèrie?', 'What comes next in the pattern?')], prompt: { html: '<div class="seqrow pat">' + shown.map((k) => '<span class="patcell">' + draw(k) + '</span>').join('') + '<span class="patcell gap">?</span></div>' }, options: U.shuffle(optsK).map((k) => ({ value: k, html: draw(k) })), answer: next, hint: [T('Digues la sèrie en veu alta i escolta com es repeteix.', 'Say the pattern out loud and listen to how it repeats.')] };
  };

  // Orientació espacial: posicions relatives a una capsa.
  const POS = [
    { id: 'sobre', ca: 'a sobre de la capsa', en: 'on top of the box', css: 'p-top' }, { id: 'sota', ca: 'a sota de la capsa', en: 'under the box', css: 'p-bottom' },
    { id: 'dins', ca: 'dins de la capsa', en: 'inside the box', css: 'p-in' }, { id: 'costat', ca: 'al costat de la capsa', en: 'next to the box', css: 'p-side' },
    { id: 'esquerra', ca: 'a l\'esquerra de la capsa', en: 'to the left of the box', css: 'p-left' }, { id: 'dreta', ca: 'a la dreta de la capsa', en: 'to the right of the box', css: 'p-right' },
  ];
  G['m.space'] = (ctx) => {
    const L = ctx.level;
    if (L >= 3 && Math.random() < 0.4) return G.arrowsCommon(ctx, en() ? 'en' : 'ca');
    const avail = { 1: ['sobre', 'sota'], 2: ['sobre', 'sota', 'dins'], 3: ['sobre', 'sota', 'dins', 'costat'], 4: ['sobre', 'sota', 'dins', 'esquerra', 'dreta'], 5: ['sobre', 'sota', 'dins', 'esquerra', 'dreta'] }[L];
    const t = U.pick(avail);
    const pet = U.pick(['🐱', '🐶', '🐰', '🐭', '🐥']);
    const opts = U.shuffle([t].concat(U.sample(avail.filter((x) => x !== t), Math.min(L <= 1 ? 1 : 2, avail.length - 1))));
    const p = POS.find((x) => x.id === t);
    return { kind: 'choice', layout: 'row', say: [T('On és l\'animal ' + p.ca + '?', 'Where is the animal ' + p.en + '?')], prompt: { html: '' }, options: opts.map((id) => ({ value: id, html: '<span class="scene ' + POS.find((x) => x.id === id).css + '"><span class="s-box">📦</span><span class="s-pet">' + pet + '</span></span>' })), answer: t, hint: [t === 'esquerra' ? T('L\'esquerra és la mà amb què no escrius, si ets ' + OM.G('dretana', 'dretà') + '.', 'Left is the hand you don\'t write with, if you are right-handed.') : T('Mira bé on és l\'animal.', 'Look carefully at where the animal is.')] };
  };

  /** Fletxes: seguir direccions (català o anglès) o anar fins a l'objectiu. */
  G.arrowsCommon = (ctx, lang) => {
    const L = ctx.level;
    const words = lang === 'en' ? { up: 'Go up!', down: 'Go down!', left: 'Go left!', right: 'Go right!' } : { up: 'Amunt!', down: 'Avall!', left: 'Cap a l\'esquerra!', right: 'Cap a la dreta!' };
    const w = 6, h = 4;
    const start = { x: 0, y: U.rand(0, h - 1) };
    const steps = [];
    let p = Object.assign({}, start);
    const nSteps = U.clamp(2 + L, 3, 7);
    const dirs = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
    const opposite = { left: 'right', right: 'left', up: 'down', down: 'up' };
    while (steps.length < nSteps) {
      const d = U.pick(L <= 1 ? ['right', 'right', 'up', 'down'] : ['right', 'up', 'down', 'left', 'right']);
      const nx = p.x + dirs[d][0], ny = p.y + dirs[d][1];
      if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
      if (steps.length && opposite[steps[steps.length - 1]] === d) continue;
      steps.push(d); p = { x: nx, y: ny };
    }
    const touch = OM.touch();   // tauleta i mòbil: les fletxes són botons de la pantalla
    const intro = ctx.area === 'en'
      ? (touch ? OM.enLang.intro('Escolta les ordres en anglès i toca la fletxa.', 'Listen and tap the arrows.') : OM.enLang.intro('Escolta les ordres en anglès i prem la fletxa del teclat.', 'Listen and press the arrow keys.'))
      : [touch ? T('Escolta i mou el conill amb les fletxes de la pantalla.', 'Listen and move the bunny with the arrows on the screen.') : T('Escolta i mou el conill amb les fletxes del teclat.', 'Listen and move the bunny with the arrow keys.')];
    return {
      kind: 'arrows', mode: 'follow', w, h, start, goal: p, steps, words, lang,
      hero: '🐰', target: '🥕',
      say: intro.concat([{ text: words[steps[0]], lang }]),
      hint: [touch ? T('Les fletxes són els botons grossos, al costat o a sota del dibuix.', 'The arrows are the big buttons, next to the picture or below it.') : T('Les fletxes són a baix a la dreta del teclat.', 'The arrow keys are at the bottom right of the keyboard.')],
    };
  };

  G['m.clock'] = (ctx) => {
    const L = ctx.level, MC = M();
    const mins = { 1: [0], 2: [0, 30], 3: [0, 30, 15], 4: [0, 15, 30, 45], 5: [0, 15, 30, 45] }[L];
    const h = U.rand(1, 12), m = U.pick(mins);
    const fmt = (hh, mm) => hh + ':' + String(mm).padStart(2, '0');
    const tn = (hh, mm) => T(MC.timeName(hh, mm), MC.timeNameEn(hh, mm));
    const cands = new Set([fmt(h, m)]);
    while (cands.size < (L <= 1 ? 3 : 4)) { const hh = U.rand(1, 12), mm = U.pick(mins); cands.add(fmt(hh, mm)); }
    const list = U.shuffle(Array.from(cands));
    if (L === 5 && Math.random() < 0.5) {
      const three = U.shuffle([fmt(h, m)].concat(list.filter((s) => s !== fmt(h, m)).slice(0, 2)));
      return { kind: 'choice', layout: 'row', say: [T('Quin rellotge marca ' + MC.timeName(h, m) + '?', 'Which clock shows ' + MC.timeNameEn(h, m) + '?')], prompt: { html: '' }, options: three.map((s) => { const [hh, mm] = s.split(':').map(Number); return { value: s, html: V.clock(hh, mm, 130) }; }), answer: fmt(h, m), hint: [T('L\'agulla llarga marca els minuts i la curta, les hores.', 'The long hand shows the minutes and the short hand shows the hours.')] };
    }
    const hint = m === 0 ? T('Quan l\'agulla llarga apunta al 12, és en punt.', 'When the long hand points to 12, it is o\'clock.')
      : m === 30 ? T('Quan l\'agulla llarga apunta al 6, són dos quarts.', 'When the long hand points to 6, it is half past.')
      : m === 15 ? T('Quan l\'agulla llarga apunta al 3, és un quart.', 'When the long hand points to 3, it is a quarter past.')
      : T('Quan l\'agulla llarga apunta al 9, són tres quarts.', 'When the long hand points to 9, it is a quarter to.');
    const now = tn(h, m);
    return { kind: 'choice', say: [T('Quina hora és?', 'What time is it?')], prompt: { html: '<div class="pic-big">' + V.clock(h, m, 230) + '</div>' }, options: list.map((s) => { const [hh, mm] = s.split(':').map(Number); return { value: s, html: '<span class="num">' + s + '</span>', say: [tn(hh, mm)] }; }), answer: fmt(h, m), hint: [hint], praise: [T('Són ' + now.text + '.', 'It is ' + now.text + '.')] };
  };

  G['m.money'] = (ctx) => {
    const L = ctx.level, C = M().coins;
    if (L === 1) {
      const set = U.sample(C, 3), t = set[0];
      return { kind: 'choice', layout: 'row', say: [T('Toca la moneda de ' + cents(t.v) + '.', 'Click the ' + cents(t.v) + ' coin.')], prompt: { html: '' }, options: U.shuffle(set).map((c) => ({ value: c.v, html: V.coin(c, 96) })), answer: t.v, hint: [T('Mira el número escrit a la moneda.', 'Look at the number on the coin.')] };
    }
    if (L === 2) {
      const pool = C.filter((c) => c.v <= 5);
      const coins = Array.from({ length: U.rand(2, 4) }, () => U.pick(pool));
      const sum = coins.reduce((a, c) => a + c.v, 0);
      return numericEx(ctx, { say: [T('Quants cèntims hi ha en total?', 'How many cents are there in all?')], prompt: { html: '<div class="coinrow">' + coins.map((c) => V.coin(c, 80)).join('') + '</div>' }, hint: [T('Suma el valor de cada moneda.', 'Add up the value of each coin.')], praise: [T('Hi ha ' + sum + ' cèntims.', 'There are ' + sum + ' cents.')] }, sum, 0, 25);
    }
    const item = U.pick(M().shopItems);
    let price;
    if (L === 3) price = U.rand(3, 20);
    else if (L === 4) price = U.rand(2, 10) * 10;
    else price = U.pick([120, 150, 200, 250, 300, 350]);
    const avail = L === 3 ? C.filter((c) => c.v <= 10) : L === 4 ? C.filter((c) => c.v >= 10 && c.v <= 50) : C.filter((c) => c.v >= 10);
    const label = price >= 100 ? (price / 100).toString().replace('.', ',') + ' €' : price + ' c';
    const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
    return {
      kind: 'coins', price, coins: avail, item,
      say: [T('Botiga! ' + cap(item.ca) + ' val ' + cents(price) + '. Paga amb les monedes justes i prem el botó verd.', 'Store time! ' + cap(item.en) + ' costs ' + cents(price) + '. Pay the exact amount and press the green button.')],
      prompt: { html: '<div class="shopitem">' + V.emo(item.e, 'xl') + '<span class="pricetag">' + U.esc(label) + '</span></div>' },
      hint: [T('Comença per les monedes més grans sense passar-te.', 'Start with the biggest coins without going over.')],
    };
  };

  G['m.problems'] = (ctx) => {
    const L = ctx.level, MC = M();
    const o = U.pick(MC.objects.filter((x) => !['🚗'].includes(x.e)));
    const wi = U.rand(0, MC.names.length - 1);
    const who = MC.names[wi], Who = who.charAt(0).toUpperCase() + who.slice(1), WhoEn = MC.namesEn[wi];
    const max = [5, 10, 15, 20, 30][L - 1];
    const type = L >= 5 ? U.pick(['add', 'sub', 'mul']) : L >= 2 ? U.pick(['add', 'sub']) : 'add';
    let text, ans, html;
    if (type === 'add') {
      const a = U.rand(1, max - 1), b = U.rand(1, max - a);
      text = T(Who + ' té ' + a + ' ' + nm(o, a) + ' i en troba ' + b + ' més. ' + quant(o) + ' té ara?', WhoEn + ' has ' + a + ' ' + nmEn(o, a) + ' and finds ' + b + ' more. How many ' + o.epl + ' does ' + WhoEn + ' have now?');
      ans = a + b; html = L <= 3 ? V.group(o.e, a) + '<span class="opsign">+</span>' + V.group(o.e, b) : '';
    } else if (type === 'sub') {
      const a = U.rand(2, max), b = U.rand(1, a - 1);
      text = T(Who + ' té ' + a + ' ' + o.pl + ' i en regala ' + b + '. ' + quant(o) + ' li queden?', WhoEn + ' has ' + a + ' ' + o.epl + ' and gives away ' + b + '. How many ' + o.epl + ' are left?');
      ans = a - b; html = L <= 3 ? V.group(o.e, a - b) + '<span class="crossed">' + V.group(o.e, b) + '</span>' : '';
    } else {
      const g = U.rand(2, 5), k = U.pick([2, 3, 5]);
      text = T('Hi ha ' + g + ' cistelles i a cada cistella hi ha ' + k + ' ' + o.pl + '. ' + quant(o) + ' hi ha en total?', 'There are ' + g + ' baskets and each basket has ' + k + ' ' + o.epl + '. How many ' + o.epl + ' are there in all?');
      ans = g * k; html = Array.from({ length: g }, () => '<span class="basket">' + V.group(o.e, k) + '</span>').join('');
    }
    const hint = type === 'add' ? T('Si en troba més, en té més: suma.', 'Finding more means having more: add.') : type === 'sub' ? T('Si en regala, en té menys: resta.', 'Giving some away means having fewer: subtract.') : T('Suma les cistelles una a una.', 'Add the baskets one by one.');
    return numericEx(ctx, { say: [text], prompt: { html: '<div class="story-q ' + (text.lang === 'en' ? 'en' : '') + '">' + U.esc(text.text) + '</div><div class="opvis">' + html + '</div>' }, countable: L <= 3, hint: [hint] }, ans, 0, ans + 10);
  };

  /* ---------- Problemes de sumar i restar explicats amb una història ---------- */
  // c: categoria (menjar, animal, cosa); g: gènere en català; sg/pl i esg/epl: singular i plural.
  const PO = (e, sg, pl, g, esg, epl, c) => ({ e, sg, pl, g, esg, epl, c });
  const PROB_OBJ = [
    PO('🪙', 'moneda', 'monedes', 'f', 'coin', 'coins', 'cosa'), PO('🍎', 'poma', 'pomes', 'f', 'apple', 'apples', 'menjar'),
    PO('🍓', 'maduixa', 'maduixes', 'f', 'strawberry', 'strawberries', 'menjar'), PO('🍪', 'galeta', 'galetes', 'f', 'cookie', 'cookies', 'menjar'),
    PO('🍒', 'cirera', 'cireres', 'f', 'cherry', 'cherries', 'menjar'), PO('🍬', 'caramel', 'caramels', 'm', 'candy', 'candies', 'menjar'),
    PO('🎈', 'globus', 'globus', 'm', 'balloon', 'balloons', 'cosa'), PO('⭐', 'adhesiu', 'adhesius', 'm', 'sticker', 'stickers', 'cosa'),
    PO('✏️', 'llapis', 'llapis', 'm', 'pencil', 'pencils', 'cosa'), PO('🚗', 'cotxet', 'cotxets', 'm', 'toy car', 'toy cars', 'cosa'),
    PO('🌸', 'flor', 'flors', 'f', 'flower', 'flowers', 'cosa'), PO('⚽', 'pilota', 'pilotes', 'f', 'ball', 'balls', 'cosa'),
    PO('🐦', 'ocell', 'ocells', 'm', 'bird', 'birds', 'animal'), PO('🦆', 'ànec', 'ànecs', 'm', 'duck', 'ducks', 'animal'),
    PO('🐸', 'granota', 'granotes', 'f', 'frog', 'frogs', 'animal'), PO('🦋', 'papallona', 'papallones', 'f', 'butterfly', 'butterflies', 'animal'),
    PO('🐟', 'peix', 'peixos', 'm', 'fish', 'fish', 'animal'), PO('🐞', 'marieta', 'marietes', 'f', 'ladybug', 'ladybugs', 'animal'),
  ];
  // [qui, en anglès, «a» + qui amb la contracció correcta]
  const GIVERS = [['la mare', 'Mom', 'a la mare'], ['el pare', 'Dad', 'al pare'], ['l\'àvia', 'Grandma', 'a l\'àvia'], ['l\'avi', 'Grandpa', 'a l\'avi'], ['la mestra', 'the teacher', 'a la mestra'], ['la seva amiga', 'a friend', 'a la seva amiga']];
  const PLACES = { '🐦': ['a l\'arbre', 'in the tree'], '🦆': ['a l\'estany', 'in the pond'], '🐸': ['a la bassa', 'in the pond'], '🦋': ['al jardí', 'in the garden'], '🐟': ['a la peixera', 'in the fish tank'], '🐞': ['a la fulla', 'on the leaf'] };

  G['m.problems1'] = (ctx) => {
    const L = ctx.level;
    const max = [5, 10, 10, 20, 20][L - 1];
    const op = L === 1 ? '+' : (Math.random() < 0.5 ? '+' : '-');
    const kid = OM.artName(), Kid = kid.charAt(0).toUpperCase() + kid.slice(1), KidEn = OM.store.name;
    const n = (o, k) => k + ' ' + (k === 1 ? o.sg : o.pl);
    const ne = (o, k) => k + ' ' + (k === 1 ? o.esg : o.epl);
    const Q = (o) => (o.g === 'f' ? 'Quantes ' : 'Quants ') + o.pl;
    let a, b;
    if (op === '+') { a = U.rand(1, max - 1); b = U.rand(1, Math.min(max - a, L <= 2 ? 5 : 9)); }
    else { a = U.rand(2, max); b = U.rand(1, Math.min(a - 1, L <= 2 ? 5 : 9)); }
    const ans = op === '+' ? a + b : a - b;
    // Plantilles possibles segons l'operació i el tipus d'objecte.
    const tpl = [];
    if (op === '+') {
      tpl.push((o) => { const gv = U.pick(GIVERS); return T(Kid + ' té ' + n(o, a) + '. ' + gv[0].charAt(0).toUpperCase() + gv[0].slice(1) + ' li\'n dona ' + b + ' més. ' + Q(o) + ' té ara ' + kid + '?', KidEn + ' has ' + ne(o, a) + '. ' + gv[1].charAt(0).toUpperCase() + gv[1].slice(1) + ' gives ' + KidEn + ' ' + b + ' more. How many ' + o.epl + ' does ' + KidEn + ' have now?'); });
      tpl.push((o) => T(Kid + ' té ' + n(o, a) + ' i en troba ' + b + ' més. ' + Q(o) + ' té ara?', KidEn + ' has ' + ne(o, a) + ' and finds ' + b + ' more. How many ' + o.epl + ' does ' + KidEn + ' have now?'));
      tpl.push((o) => { const gv = U.pick(GIVERS.slice(0, 4)); return T(Kid + ' té ' + n(o, a) + ' i ' + gv[0] + ' en té ' + b + '. ' + Q(o) + ' tenen en total?', KidEn + ' has ' + ne(o, a) + ' and ' + gv[1] + ' has ' + b + '. How many ' + o.epl + ' do they have in total?'); });
      tpl.push((o) => (o.c === 'animal' ? T('Hi ha ' + n(o, a) + ' ' + PLACES[o.e][0] + ' i n\'arriben ' + b + ' més. ' + Q(o) + ' hi ha ara?', 'There ' + (a === 1 ? 'is ' : 'are ') + ne(o, a) + ' ' + PLACES[o.e][1] + ' and ' + b + ' more come. How many ' + o.epl + ' are there now?')
        : T(Kid + ' té ' + n(o, a) + ' i en compra ' + b + ' més. ' + Q(o) + ' té ara?', KidEn + ' has ' + ne(o, a) + ' and buys ' + b + ' more. How many ' + o.epl + ' does ' + KidEn + ' have now?')));
    } else {
      tpl.push((o) => (o.c === 'menjar' ? T(Kid + ' té ' + n(o, a) + ' i se\'n menja ' + b + '. ' + Q(o) + ' li queden?', KidEn + ' has ' + ne(o, a) + ' and eats ' + b + '. How many ' + o.epl + ' are left?')
        : T(Kid + ' té ' + n(o, a) + ' i en perd ' + b + '. ' + Q(o) + ' li queden?', KidEn + ' has ' + ne(o, a) + ' and loses ' + b + '. How many ' + o.epl + ' are left?')));
      tpl.push((o) => { const gv = U.pick(GIVERS); return T(Kid + ' té ' + n(o, a) + ' i en regala ' + b + ' ' + gv[2] + '. ' + Q(o) + ' li queden?', KidEn + ' has ' + ne(o, a) + ' and gives ' + b + ' to ' + gv[1] + '. How many ' + o.epl + ' are left?'); });
      tpl.push((o) => (o.c === 'animal' ? T('Hi ha ' + n(o, a) + ' ' + PLACES[o.e][0] + ' i ' + (b === 1 ? 'se\'n va' : 'se\'n van') + ' ' + b + '. ' + Q(o) + ' hi queden?', 'There are ' + ne(o, a) + ' ' + PLACES[o.e][1] + ' and ' + b + (b === 1 ? ' goes' : ' go') + ' away. How many ' + o.epl + ' are left?')
        : o.e === '🪙' ? T(Kid + ' té ' + n(o, a) + ' i en gasta ' + b + ' a la botiga. ' + Q(o) + ' li queden?', KidEn + ' has ' + ne(o, a) + ' and spends ' + b + ' at the store. How many ' + o.epl + ' are left?')
          : T(Kid + ' té ' + n(o, a) + ' i en perd ' + b + '. ' + Q(o) + ' li queden?', KidEn + ' has ' + ne(o, a) + ' and loses ' + b + '. How many ' + o.epl + ' are left?')));
    }
    const o = U.pick(PROB_OBJ);
    const text = U.pick(tpl)(o);
    // Suport visual als nivells 1-3 (al 3, només la meitat de les vegades).
    const visual = L <= 2 || (L === 3 && Math.random() < 0.5);
    const html = visual ? (op === '+' ? V.group(o.e, a) + '<span class="opsign">+</span>' + V.group(o.e, b) : V.group(o.e, a - b) + '<span class="crossed">' + V.group(o.e, b) + '</span>') : '';
    const eq = a + (op === '+' ? ' + ' : ' − ') + b + ' = ' + ans;
    return numericEx(ctx, {
      say: [text],
      prompt: { html: '<div class="story-q ' + (text.lang === 'en' ? 'en' : '') + '">' + U.esc(text.text) + '</div><div class="opvis">' + html + '</div>' },
      countable: visual,
      hint: [op === '+' ? T('Quan en tens més, has de sumar: ' + a + ' més ' + b + '.', 'When you get more, you add: ' + a + ' plus ' + b + '.') : T('Quan en tens menys, has de restar: ' + a + ' menys ' + b + '.', 'When you have fewer, you subtract: ' + a + ' minus ' + b + '.')],
      praise: [T(a + (op === '+' ? ' més ' : ' menys ') + b + ' fan ' + ans + '.', a + (op === '+' ? ' plus ' : ' minus ') + b + ' is ' + ans + '.')],
      equation: eq,
    }, ans, 0, max + 5);
  };

  G['m.mult'] = (ctx) => {
    const L = ctx.level, o = obj();
    const table = { 1: [2], 2: [2, 5, 10], 3: [2, 5, 10], 4: [2, 3, 5, 10], 5: [3, 4, 5] }[L];
    const k = U.pick(table), g = U.rand(1, L <= 2 ? 5 : 10);
    const vis = L <= 3;
    const html = vis ? Array.from({ length: g }, () => '<span class="basket">' + V.group(o.e, k) + '</span>').join('') : '';
    const seq = Array.from({ length: Math.min(g, 4) }, (_, i) => (i + 1) * k).join(', ');
    return numericEx(ctx, { say: [vis ? T(g + ' grups de ' + k + '. Quants n\'hi ha en total?', g + ' groups of ' + k + '. How many are there in all?') : T(g + ' per ' + k + '. Quant fa?', g + ' times ' + k + '. How much is it?')], prompt: { html: '<div class="opvis">' + html + '</div><div class="equation"><span>' + g + '</span><span>×</span><span>' + k + '</span><span>=</span><span class="gap">?</span></div>' }, countable: vis, hint: [T('Compta de ' + k + ' en ' + k + ': ' + seq + '...', 'Count by ' + k + 's: ' + seq + '...')], praise: [T(g + ' per ' + k + ' fa ' + g * k + '.', g + ' times ' + k + ' is ' + g * k + '.')] }, g * k, 0, g * k + 12);
  };

  OM.gen = OM.gen || {};
  Object.assign(OM.gen, G);
  OM.gen._ca = ca;
})();
