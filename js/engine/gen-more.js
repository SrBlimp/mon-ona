/* Generadors de la v2.0 per als mons dels números (m2.*), de les lletres (r2.*) i de l'anglès (en.*).
 * Tots generen situacions noves cada vegada i s'escalen amb el nivell 1..5. */
(function () {
  'use strict';
  const OM = window.OM;
  const U = OM.util, V = OM.viz;
  const M = () => OM.content.math, CA = () => OM.content.catalan, MO = () => OM.content.more, EN = () => OM.content.english;
  const T = (c, e) => OM.L(c, e);
  const ca = (text) => ({ text, lang: 'ca' });
  const en = (text) => ({ text, lang: 'en' });
  const TC = (s) => U.esc(OM.text.ca(s));
  const emo = (e, cls) => V.emo(e, cls);
  const G = {};

  /* ---------- Ajudants numèrics ---------- */
  const numOpt = (n) => ({ value: n, html: '<span class="num">' + n + '</span>', key: String(n).length === 1 ? String(n) : null });
  function numEx(ctx, base, answer, lo, hi) {
    const typing = ctx.level >= 3 && Math.random() < (ctx.level >= 5 ? 0.55 : 0.3);
    if (typing) return Object.assign(base, { kind: 'type', answer: String(answer), numeric: true });
    return Object.assign(base, { kind: 'choice', layout: 'nums', options: U.numOptions(answer, ctx.level <= 1 ? 3 : 4, lo, hi).map(numOpt), answer, keys: true });
  }
  const obj = () => U.pick(M().objects);
  const plural = (o, n) => (n === 1 ? o.sg : o.pl);
  const cents = (v) => (v >= 100 ? Math.floor(v / 100) + (v >= 200 ? ' euros' : ' euro') + (v % 100 ? ' i ' + (v % 100) + ' cèntims' : '') : v + (v === 1 ? ' cèntim' : ' cèntims'));
  const centsEn = (v) => (v >= 100 ? Math.floor(v / 100) + (v >= 200 ? ' euros' : ' euro') + (v % 100 ? ' and ' + (v % 100) + ' cents' : '') : v + (v === 1 ? ' cent' : ' cents'));
  const fmtC = (v) => (v >= 100 ? (v / 100).toFixed(2).replace('.', ',') + ' €' : v + ' c');

  /* ---------- Números fins a 100 ---------- */
  G['m2.count100'] = (ctx) => {
    const L = ctx.level;
    const max = [30, 50, 100, 100, 100][L - 1];
    const grid = (mark, hide) => '<div class="h100" style="--rows:' + max / 10 + '">' + Array.from({ length: max }, (_, i) => i + 1).map((n) => '<span class="h-c sp' + (hide && hide.includes(n) ? ' blank' : '') + '" data-id="' + n + '">' + (hide && hide.includes(n) ? '' : n) + '</span>').join('') + '</div>';
    if (L >= 4 && Math.random() < 0.5) {
      // Tots els números d'una família: els que acaben en..., de deu en deu.
      const end = U.rand(0, 9);
      const targets = Array.from({ length: 10 }, (_, k) => k * 10 + end).filter((n) => n >= 1 && n <= max);
      return { kind: 'spot', spotClass: 'h100box', scene: grid(), targets: targets.map(String), countIcon: '✔',
        say: [T('Toca tots els números que acaben en ' + end + '.', 'Click all the numbers that end in ' + end + '.')], hint: [T('Mira la columna: tots els d\'una columna acaben igual.', 'Look at the column: they all end the same way.')], praise: [T('Has vist el patró de la taula!', 'You saw the pattern in the chart!')] };
    }
    if (L >= 3 && Math.random() < 0.5) {
      const n = U.rand(11, max - 11);
      const q = U.pick([[n + 1, 'el número que va just després del ' + n, 'the number right after ' + n], [n - 1, 'el número que va just abans del ' + n, 'the number right before ' + n], [n + 10, 'el número que hi ha just a sota del ' + n, 'the number right below ' + n], [n - 10, 'el número que hi ha just a sobre del ' + n, 'the number right above ' + n]]);
      return { kind: 'spot', spotClass: 'h100box', scene: grid(), targets: [String(q[0])], say: [T('Toca ' + q[1] + '.', 'Click ' + q[2] + '.')], hint: [T('A sota hi ha deu més; a sobre, deu menys.', 'Below is ten more; above is ten less.')], praise: [T('És el ' + q[0] + '!', 'It is ' + q[0] + '!')] };
    }
    const n = U.rand(L <= 1 ? 1 : 10, max);
    return { kind: 'spot', spotClass: 'h100box', scene: grid(), targets: [String(n)], say: [T('Toca el número ' + n + '.', 'Click the number ' + n + '.')], hint: [T(n >= 10 ? 'Busca primer la fila del ' + Math.floor(n / 10) * 10 + '.' : 'És a la primera fila.', n >= 10 ? 'First find the row of ' + Math.floor(n / 10) * 10 + '.' : 'It is in the first row.')], praise: [T('Molt bé, el ' + n + '!', 'Great, ' + n + '!')] };
  };
  G['m2.skip'] = (ctx) => {
    const L = ctx.level;
    const by = [10, 2, 5, U.pick([2, 5, 10]), U.pick([2, 5, 10])][L - 1];
    if (L >= 4 && Math.random() < 0.6) {
      const n = U.rand(2, 5), from = by === 10 ? 0 : by * U.rand(0, 3);
      const max = Math.max(from + by * n, by * 10);
      return { kind: 'numline', min: 0, max, step: by === 10 ? 10 : by, labelEvery: by === 2 ? 10 : by === 5 ? 10 : 20, target: from + by * n, jumps: { from, by, n },
        say: [T('La granota fa ' + n + ' salts de ' + by + ' en ' + by + ', començant al ' + from + '. On arriba? Toca el número.', 'The frog makes ' + n + ' jumps of ' + by + ', starting at ' + from + '. Where does it land? Click the number.')],
        hint: [T('Compta de ' + by + ' en ' + by + ': ' + from + ', ' + (from + by) + ', ' + (from + 2 * by) + '...', 'Count by ' + by + 's: ' + from + ', ' + (from + by) + ', ' + (from + 2 * by) + '...')], praise: [T('Ha arribat al ' + (from + by * n) + '!', 'It landed on ' + (from + by * n) + '!')] };
    }
    const start = by * U.rand(L <= 2 ? 0 : 1, L <= 2 ? 1 : 4);
    const back = L >= 5 && Math.random() < 0.4;
    const len = L <= 1 ? 5 : 6;
    let seq = Array.from({ length: len }, (_, k) => start + k * by);
    if (back) seq = seq.reverse();
    const miss = U.sample(Array.from({ length: len }, (_, k) => k).filter((k) => k > 0), L <= 2 ? 1 : 2);
    const shown = seq.map((v, k) => (miss.includes(k) ? null : v));
    return { kind: 'build', style: 'train', target: miss.map((k) => String(seq[k])), tiles: U.shuffle(miss.map((k) => String(seq[k])).concat(U.sample([seq[0] + 1, seq[1] + by + 1, start + by * len + by, Math.max(0, seq[0] - 1)].map(String).filter((v) => !seq.map(String).includes(v)), 2))),
      prompt: { html: '<div class="skiprow">' + shown.map((v) => (v == null ? '<span class="seq-q">?</span>' : '<span class="num skipn">' + v + '</span>')).join('<span class="skiparr">→</span>') + '</div>' },
      say: [T('Comptem ' + (back ? 'enrere ' : '') + 'de ' + by + ' en ' + by + '. Quins números falten? Posa\'ls en ordre al tren.', 'Let\'s count ' + (back ? 'backwards ' : '') + 'by ' + by + 's. Which numbers are missing? Put them in order on the train.')],
      hint: [T('Cada vegada ' + (back ? 'traiem ' : 'afegim ') + by + '.', 'Each time we ' + (back ? 'take away ' : 'add ') + by + '.')], praise: [T('Saltes de ' + by + ' en ' + by + ' com una campiona!', 'You count by ' + by + 's like a champion!')] };
  };
  G['m2.numline'] = (ctx) => {
    const L = ctx.level;
    const [max, step, lab] = [[10, 1, 5], [20, 1, 5], [50, 5, 10], [100, 10, 50], [100, 5, 50]][L - 1];
    const target = step * U.rand(1, max / step - 1);
    return { kind: 'numline', min: 0, max, step, labelEvery: lab, target,
      say: [T('On és el número ' + target + ' a la recta? Toca el lloc.', 'Where is the number ' + target + ' on the line? Click the spot.')],
      hint: [T('Compta les ratlletes des del número més proper.', 'Count the little lines from the closest number.')], praise: [T('Molt bé, el ' + target + '!', 'Great, ' + target + '!')] };
  };
  G['m2.evenodd'] = (ctx) => {
    const L = ctx.level;
    const nums = U.sample(Array.from({ length: [10, 12, 20, 50, 100][L - 1] }, (_, i) => i + 1), L <= 2 ? 6 : 8);
    const vis = (n) => (L <= 2 ? '<span class="pairdots">' + Array.from({ length: Math.ceil(n / 2) }, (_, k) => '<i class="pd' + (k * 2 + 1 === n ? ' solo' : '') + '"><b></b>' + (k * 2 + 1 < n ? '<b></b>' : '') + '</i>').join('') + '</span><span class="num sm">' + n + '</span>' : '<span class="num">' + n + '</span>');
    return { kind: 'sort', bins: [{ key: 'even', html: '<span class="bin-lbl"><span class="emo">🧦🧦</span><b>' + OM.Lt('Parells', 'Even') + '</b></span>' }, { key: 'odd', html: '<span class="bin-lbl"><span class="emo">🧦</span><b>' + OM.Lt('Senars', 'Odd') + '</b></span>' }],
      items: nums.map((n) => ({ html: vis(n), bin: n % 2 ? 'odd' : 'even' })),
      say: [T(L <= 2 ? 'Si tots els mitjons tenen parella, el número és parell. Si en sobra un, és senar. Classifica\'ls!' : 'Classifica els números en parells i senars.', L <= 2 ? 'If every sock has a partner, the number is even. If one is left over, it is odd. Sort them!' : 'Sort the numbers into even and odd.')],
      hint: [T('Mira l\'última xifra: 0, 2, 4, 6 i 8 són parells.', 'Look at the last digit: 0, 2, 4, 6 and 8 are even.')], praise: [T('Parells i senars ben classificats!', 'Even and odd, all sorted!')] };
  };
  G['m2.bonds'] = (ctx) => {
    const L = ctx.level;
    const total = [5, 10, 10, 20, 100][L - 1];
    const step = total === 100 ? 10 : 1;
    const pool = U.shuffle(Array.from({ length: total / step + 1 }, (_, k) => k * step).filter((a) => a <= total / 2 && a > 0)).slice(0, L <= 1 ? 3 : 4);
    return { kind: 'pairs', left: pool.map((a) => ({ key: 'k' + a, html: '<span class="num">' + a + '</span>' + (total <= 10 ? '<span class="tenframe">' + V.dots(a) + '</span>' : '') })), right: pool.map((a) => ({ key: 'k' + a, html: '<span class="num">' + (total - a) + '</span>' })),
      say: [T('Uneix els números que junts fan ' + total + '.', 'Match the numbers that make ' + total + ' together.')], hint: [T('Quant falta per arribar a ' + total + '? Pots comptar amb els dits.', 'How many more to get to ' + total + '? You can count on your fingers.')], praise: [T('Són amics del ' + total + '!', 'They make ' + total + '!')] };
  };
  G['m2.mental'] = (ctx) => {
    const L = ctx.level;
    let a, b, c, ans, txt, txtEn;
    const r = U.rand(0, 2);
    if (L <= 1) { a = U.rand(1, 5); b = U.rand(1, 4); ans = a + b; txt = a + ' + ' + b; }
    else if (L === 2) { a = U.rand(2, 9); b = U.rand(1, 9 - Math.min(8, a) + 1); c = U.rand(1, 3); ans = a + b + c; txt = a + ' + ' + b + ' + ' + c; }
    else if (L === 3) { a = U.rand(1, 9) * 10; b = U.rand(1, 9 - a / 10) * 10; ans = a + b; txt = a + ' + ' + b; if (r === 0) { b = U.rand(1, a / 10) * 10; ans = a - b; txt = a + ' − ' + b; } }
    else if (L === 4) { a = U.rand(11, 89); b = U.pick([10, 20, 9, 11]); ans = a + b; txt = a + ' + ' + b; if (r === 0 && a > 20) { ans = a - 10; txt = a + ' − 10'; } }
    else { a = U.rand(5, 25); ans = a * 2; txt = OM.Lt('el doble de ', 'double ') + a; if (r === 0) { a = U.rand(3, 30) * 2; ans = a / 2; txt = OM.Lt('la meitat de ', 'half of ') + a; } }
    txtEn = txt;
    return numEx(ctx, { say: [T('Calcula de cap: ' + txt.replace('−', 'menys').replace('+', 'més') + '.', 'Work it out in your head: ' + txtEn.replace('−', 'minus').replace('+', 'plus') + '.')], prompt: { html: '<div class="bigq mental">🧠 <span class="num">' + txt + ' = ?</span></div>' },
      hint: [T(L >= 3 ? 'Primer les desenes i després les unitats.' : 'Comença pel número més gran i compta endavant.', L >= 3 ? 'First the tens, then the ones.' : 'Start with the bigger number and count on.')], praise: [T('Fa ' + ans + '!', 'It is ' + ans + '!')] }, ans, 0, ans + 12);
  };
  G['m2.decomp'] = (ctx) => {
    const L = ctx.level;
    const n = U.rand([11, 11, 21, 21, 40][L - 1], [19, 39, 59, 99, 99][L - 1]);
    const t = Math.floor(n / 10) * 10, u = n % 10;
    if (u === 0) return G['m2.decomp'](ctx);
    const which = L >= 4 ? U.pick(['t', 'u', 'n']) : U.pick(['u', 'n']);
    const ans = which === 't' ? t : which === 'u' ? u : n;
    const eq = which === 't' ? n + ' = ? + ' + u : which === 'u' ? n + ' = ' + t + ' + ?' : t + ' + ' + u + ' = ?';
    return numEx(ctx, { say: [T('Descompon el número: ' + eq.replace('?', 'quant') + '.', 'Break the number apart: ' + eq.replace('?', 'what') + '.')], prompt: { html: '<div class="countbox">' + (L <= 3 ? V.base10(t / 10, u) : '') + '</div><div class="bigq"><span class="num">' + eq + '</span></div>' },
      hint: [T(n + ' té ' + t / 10 + ' desenes i ' + u + ' unitats.', n + ' has ' + t / 10 + ' tens and ' + u + ' ones.')], praise: [T(n + ' és ' + t + ' més ' + u + '!', n + ' is ' + t + ' plus ' + u + '!')] }, ans, 0, Math.max(ans + 12, 20));
  };
  G['m2.place'] = (ctx) => {
    const L = ctx.level;
    const n = U.rand([11, 11, 20, 30, 40][L - 1], [20, 35, 50, 79, 99][L - 1]);
    return { kind: 'base10', target: n, showNum: L <= 2,
      say: [T('Construeix el número ' + n + ' amb barres de deu i cubs. Toca una peça de la taula per treure-la. Quan acabis, prem el botó verd.', 'Build the number ' + n + ' with ten bars and cubes. Click a piece on the mat to take it away. When you finish, press the green button.')],
      prompt: { html: '<div class="bigq"><span class="num">' + n + '</span></div>' }, hint: [T('Les desenes van primer: ' + n + ' té ' + Math.floor(n / 10) + ' barres.', 'Tens come first: ' + n + ' has ' + Math.floor(n / 10) + ' bars.')], praise: [T('Has construït el ' + n + '!', 'You built ' + n + '!')] };
  };
  function bigOp(ctx, sub) {
    const L = ctx.level;
    let a, b, c = 0;
    const carry = L >= 3;
    for (let t = 0; t < 50; t++) {
      a = U.rand(L <= 1 ? 11 : 12, L <= 2 ? 59 : 89); b = U.rand(L <= 1 ? 1 : 10, L <= 2 ? 30 : 60);
      if (sub) { if (b >= a) continue; const borrow = (a % 10) < (b % 10); if (borrow !== (carry && Math.random() < 0.7)) continue; }
      else { if (a + b > 99) continue; const cr = (a % 10) + (b % 10) >= 10; if (cr !== (carry && Math.random() < 0.7)) continue; }
      break;
    }
    if (!sub && L >= 5 && Math.random() < 0.4) { c = U.rand(1, 9); if (a + b + c > 99) c = 0; }
    const ans = sub ? a - b : a + b + c;
    const op = sub ? '−' : '+';
    return numEx(ctx, { say: [T('Calcula: ' + a + (sub ? ' menys ' : ' més ') + b + (c ? ' més ' + c : '') + '.', 'Work it out: ' + a + (sub ? ' minus ' : ' plus ') + b + (c ? ' plus ' + c : '') + '.')],
      prompt: { html: '<div class="vop"><span>' + a + '</span><span>' + op + ' ' + b + '</span>' + (c ? '<span>+ ' + c + '</span>' : '') + '<i></i><span class="q">?</span></div>' + (L <= 2 ? '<div class="countbox">' + V.base10(Math.floor(a / 10), a % 10) + '<span class="opsign">' + op + '</span>' + V.base10(Math.floor(b / 10), b % 10) + '</div>' : '') },
      hint: [T(sub ? 'Primer resta les unitats, després les desenes. Si no n\'hi ha prou, desfés una desena.' : 'Primer suma les unitats, després les desenes. Si passes de deu, en portes una.', sub ? 'Subtract the ones first, then the tens.' : 'Add the ones first, then the tens. If you go past ten, carry one.')], praise: [T('Fa ' + ans + '!', 'It is ' + ans + '!')] }, ans, 0, ans + 20);
  }
  G['m2.add2'] = (ctx) => bigOp(ctx, false);
  G['m2.sub2'] = (ctx) => bigOp(ctx, true);
  G['m2.share'] = (ctx) => {
    const L = ctx.level;
    const k = [2, 2, 3, 3, 4][L - 1], per = U.rand(2, [3, 4, 4, 5, 5][L - 1]);
    const o = U.pick(M().objects.filter((x) => ['🍪', '🍓', '🍒', '🍎', '⭐', '🎈', '🧁'].includes(x.e)));
    if (L >= 4 && Math.random() < 0.4) {
      return numEx(ctx, { say: [T('Tenim ' + k * per + ' ' + o.pl + ' per a ' + k + ' amics. Si en donem les mateixes a cadascú, quantes en toquen a cada amic?', 'We have ' + k * per + ' ' + o.epl + ' for ' + k + ' friends. If everyone gets the same, how many does each friend get?')], prompt: { html: '<div class="countbox">' + V.group(o.e, k * per) + '</div><div class="bigq">' + '🧒'.repeat(k) + '</div>' }, hint: [T('Reparteix d\'un en un, com quan reparteixes cartes.', 'Share one at a time, like dealing cards.')], praise: [T('A cadascú li\'n toquen ' + per + '!', 'Each one gets ' + per + '!')] }, per, 1, per + 5);
    }
    return { kind: 'sort', mode: 'share', bins: Array.from({ length: k }, (_, i) => ({ key: 'p' + i, html: '<span class="bin-lbl"><span class="emo">' + ['🐻', '🐰', '🐸', '🐼'][i] + '</span></span>' })),
      items: Array.from({ length: k * per }, () => ({ html: emo(o.e), bin: '' })),
      say: [T('Reparteix les ' + o.pl + ' perquè cada amic en tingui les mateixes. Quan acabis, prem el botó verd.', 'Share the ' + o.epl + ' so that every friend gets the same. When you finish, press the green button.')],
      hint: [T('Dona\'n una a cada amic i torna a començar.', 'Give one to each friend and start again.')], praise: [T('Repartiment just!', 'Fair share!')] };
  };
  G['m2.groups'] = (ctx) => {
    const L = ctx.level;
    const rows = U.rand(2, [3, 4, 5, 5, 6][L - 1]), cols = U.rand(2, [3, 4, 5, 6, 6][L - 1]);
    const o = obj();
    const arr = '<div class="array" style="--c:' + cols + '">' + Array.from({ length: rows * cols }, () => '<span class="emo">' + o.e + '</span>').join('') + '</div>';
    const rep = Array(rows).fill(cols).join(' + ');
    return numEx(ctx, { say: [T('Hi ha ' + rows + ' files de ' + cols + ' ' + o.pl + '. ' + (o.g === 'f' ? 'Quantes' : 'Quants') + ' n\'hi ha en total?', 'There are ' + rows + ' rows of ' + cols + ' ' + o.epl + '. How many are there in total?')], prompt: { html: arr + (L >= 3 ? '<div class="bigq"><span class="num sm">' + rep + ' = ?</span></div>' : '') },
      hint: [T('Compta de ' + cols + ' en ' + cols + ': ' + Array.from({ length: rows }, (_, k) => cols * (k + 1)).join(', ') + '.', 'Count by ' + cols + 's.')], praise: [T(rows + ' vegades ' + cols + ' fan ' + rows * cols + '!', rows + ' times ' + cols + ' is ' + rows * cols + '!')] }, rows * cols, 1, rows * cols + 8);
  };
  const bar = (len, color, e) => '<span class="mbar" style="--len:' + len + ';--c:' + color + '">' + (e ? '<span class="emo">' + e + '</span>' : '') + '</span>';
  G['m2.length'] = (ctx) => {
    const L = ctx.level;
    const cols = ['#ef4444', '#3b82f6', '#22c55e', '#f97316', '#a855f7'];
    if (L >= 3 && Math.random() < 0.5) {
      const n = U.rand(2, L >= 5 ? 12 : 9);
      return numEx(ctx, { say: [T('Quants cubs mesura el llapis?', 'How many cubes long is the pencil?')], prompt: { html: '<div class="measure"><span class="pencil" style="--len:' + n + '"></span><span class="cubes">' + Array.from({ length: n }, () => '<i></i>').join('') + '</span></div>' }, hint: [T('Compta els cubs d\'un en un.', 'Count the cubes one by one.')], praise: [T('Mesura ' + n + ' cubs!', 'It is ' + n + ' cubes long!')] }, n, 1, n + 5);
    }
    const k = L <= 1 ? 2 : L <= 2 ? 3 : 4;
    const lens = U.sample([3, 4, 5, 6, 7, 8, 9, 10, 11], k);
    if (L >= 2 && Math.random() < 0.5) {
      const order = lens.slice().sort((a, b) => a - b);
      const tl = U.shuffle(lens.map(String));
      return { kind: 'build', style: 'cards bars', target: order.map(String), tiles: tl, tilesHtml: tl.map((l, i) => bar(+l, cols[i % 5], '🐍')), say: [T('Ordena les serps de la més curta a la més llarga.', 'Put the snakes in order from shortest to longest.')], hint: [T('Busca primer la més curta de totes.', 'First find the shortest one.')], praise: [T('Ben ordenades!', 'Nicely ordered!')] };
    }
    const longest = Math.random() < 0.5;
    const ans = longest ? Math.max(...lens) : Math.min(...lens);
    return { kind: 'choice', layout: 'list', say: [T(longest ? 'Quina cinta és la més llarga?' : 'Quina cinta és la més curta?', longest ? 'Which ribbon is the longest?' : 'Which ribbon is the shortest?')], prompt: { html: '' }, options: lens.map((l, i) => ({ value: l, html: bar(l, cols[i]) })), answer: ans, hint: [T('Fixa\'t on comença i on acaba cada cinta.', 'Look where each ribbon starts and ends.')], praise: [T('Molt bona vista!', 'Great eye!')] };
  };
  const balanceSVG = (left, right, tilt) => '<div class="balance' + (tilt < 0 ? ' tl' : tilt > 0 ? ' tr' : '') + '"><div class="bal-beam"><span class="bal-pan l">' + left + '</span><span class="bal-pan r">' + right + '</span></div><div class="bal-stand"></div></div>';
  G['m2.weight'] = (ctx) => {
    const L = ctx.level;
    const things = [['🐘', 9], ['🐻', 7], ['🍉', 5], ['🐶', 4], ['🍎', 2], ['🪶', 1], ['🐭', 1], ['🧸', 3], ['📚', 4], ['🎈', 1]];
    if (L >= 3 && Math.random() < 0.6) {
      const [e, w] = U.pick(things.filter((t) => t[1] <= 6 && t[1] >= 2));
      const k = L >= 5 ? U.rand(2, 3) : 1;
      return numEx(ctx, { say: [T(k > 1 ? 'Una ' + 'peça pesa com ' + w + ' cubs. Quants cubs pesen ' + k + ' peces iguals?' : 'La balança està equilibrada. Quants cubs pesa?', k > 1 ? 'One piece weighs ' + w + ' cubes. How many cubes do ' + k + ' of them weigh?' : 'The scale is balanced. How many cubes does it weigh?')], prompt: { html: balanceSVG('<span class="emo">' + e + '</span>', k > 1 ? '<span class="qbox">?</span>' : '<span class="wcubes">' + Array.from({ length: w }, () => '<i></i>').join('') + '</span>', 0) + (k > 1 ? '<div class="bigq">' + ('<span class="emo">' + e + '</span>').repeat(k) + '</div>' : '') }, hint: [T(k > 1 ? 'Suma ' + w + ' tantes vegades com peces hi ha.' : 'Compta els cubs del plat.', k > 1 ? 'Add ' + w + ' once for each piece.' : 'Count the cubes on the pan.')], praise: [T('Pesa ' + w * k + ' cubs!', 'It weighs ' + w * k + ' cubes!')] }, w * k, 1, w * k + 6);
    }
    const [a, b] = U.sample(things.filter((t, i, arr) => true), 2);
    if (a[1] === b[1]) return G['m2.weight'](ctx);
    const heavy = a[1] > b[1] ? a : b;
    const askHeavy = Math.random() < 0.5 || L <= 1;
    return { kind: 'choice', layout: 'row', say: [T(askHeavy ? 'Mira la balança. Quin pesa més?' : 'Mira la balança. Quin pesa menys?', askHeavy ? 'Look at the scale. Which one is heavier?' : 'Look at the scale. Which one is lighter?')],
      prompt: { html: balanceSVG(emo(a[0]), emo(b[0]), a[1] > b[1] ? -1 : 1) }, options: [a, b].map((t) => ({ value: t[0], html: emo(t[0]) })), answer: askHeavy ? heavy[0] : (heavy === a ? b : a)[0],
      hint: [T('El plat que baixa és el que pesa més.', 'The pan that goes down is the heavier one.')], praise: [T('Ho has vist a la balança!', 'You read the scale!')] };
  };
  const glass = (lvl, max) => '<span class="glass" style="--f:' + (lvl / max) + '"><i></i></span>';
  G['m2.capacity'] = (ctx) => {
    const L = ctx.level;
    if (L >= 3 && Math.random() < 0.5) {
      const n = U.rand(2, L >= 5 ? 8 : 5);
      return numEx(ctx, { say: [T('Amb l\'aigua de l\'ampolla omplim tots aquests gots. Quants gots omple l\'ampolla?', 'The water in the bottle fills all these glasses. How many glasses does the bottle fill?')], prompt: { html: '<div class="capq"><span class="emo xl">🍶</span><span class="cap-arr">➡️</span>' + Array.from({ length: n }, () => glass(1, 1)).join('') + '</div>' }, hint: [T('Compta els gots plens.', 'Count the full glasses.')], praise: [T('Omple ' + n + ' gots!', 'It fills ' + n + ' glasses!')] }, n, 1, n + 4);
    }
    const k = L <= 1 ? 2 : L <= 2 ? 3 : 4;
    const lv = U.sample([1, 2, 3, 4, 5, 6, 7, 8], k);
    if (L >= 2 && Math.random() < 0.5) {
      const order = lv.slice().sort((a, b) => a - b);
      const tl = U.shuffle(lv.map(String));
      return { kind: 'build', style: 'cards glasses', target: order.map(String), tiles: tl, tilesHtml: tl.map((l) => glass(+l, 8)), say: [T('Ordena els gots del que té menys aigua al que en té més.', 'Order the glasses from least water to most water.')], hint: [T('Mira fins on arriba l\'aigua.', 'Look how high the water goes.')], praise: [T('Ben ordenats!', 'Nicely ordered!')] };
    }
    const most = Math.random() < 0.5;
    return { kind: 'choice', layout: 'row', say: [T(most ? 'Quin got té més aigua?' : 'Quin got té menys aigua?', most ? 'Which glass has the most water?' : 'Which glass has the least water?')], prompt: { html: '' }, options: lv.map((l) => ({ value: l, html: glass(l, 8) })), answer: most ? Math.max(...lv) : Math.min(...lv), hint: [T('Compara l\'altura de l\'aigua.', 'Compare how high the water is.')], praise: [T('Molt bé!', 'Great!')] };
  };

  /* ---------- Rellotge, diners, gràfics, geometria ---------- */
  G['m2.clockset'] = (ctx) => {
    const L = ctx.level;
    const h = U.rand(1, 12);
    const m = L <= 1 ? 0 : L <= 2 ? U.pick([0, 30]) : L <= 4 ? U.pick([0, 15, 30, 45]) : U.pick([5, 10, 20, 25, 35, 40, 50, 55, 15, 45]);
    const name = M().timeName(h, m), nameEn = M().timeNameEn(h, m);
    return { kind: 'clockset', h, m, stepM: L >= 5 ? 5 : 15,
      say: [T('Posa el rellotge a ' + name + '. Mou les agulles amb les fletxes i després prem el botó verd.', 'Set the clock to ' + nameEn + '. Move the hands with the arrows and then press the green button.')],
      prompt: { html: '<div class="bigq clockq">🕰️ <b>' + (h + ':' + String(m).padStart(2, '0')) + '</b></div>' },
      hint: [T('L\'agulla curta marca l\'hora i la llarga els minuts.', 'The short hand shows the hour and the long hand the minutes.')], praise: [T('Són ' + name + '!', 'It is ' + nameEn + '!')] };
  };
  G['m2.change'] = (ctx) => {
    const L = ctx.level;
    const item = U.pick(M().shopItems);
    let pay, price;
    if (L <= 1) { pay = 10; price = U.rand(2, 8); }
    else if (L === 2) { pay = U.pick([10, 20]); price = U.rand(3, pay - 1); }
    else if (L === 3) { pay = 50; price = U.pick([10, 20, 30, 40, 15, 25, 35, 45]); }
    else if (L === 4) { pay = 100; price = U.pick([20, 40, 50, 60, 80, 30, 70, 90, 25, 75]); }
    else { pay = 200; price = U.pick([50, 120, 150, 80, 110, 130, 170, 90]); }
    const ch = pay - price;
    return numEx(ctx, { say: [T('Comprem ' + item.ca + ' que costa ' + cents(price) + ' i paguem amb ' + cents(pay) + '. Quant ens tornen? Respon en ' + (pay >= 100 ? 'cèntims' : 'cèntims') + '.', 'We buy ' + item.en + ' that costs ' + centsEn(price) + ' and pay with ' + centsEn(pay) + '. How much change do we get? Answer in cents.')],
      prompt: { html: '<div class="shopq"><span class="emo xl">' + item.e + '</span><span class="tag">' + fmtC(price) + '</span><span class="paywith">' + OM.Lt('Paguem:', 'We pay:') + ' <b>' + fmtC(pay) + '</b></span></div>' },
      hint: [T('Compta des de ' + price + ' fins a ' + pay + '.', 'Count up from ' + price + ' to ' + pay + '.')], praise: [T('Ens tornen ' + cents(ch) + '!', 'Our change is ' + centsEn(ch) + '!')] }, ch, 1, ch + 25);
  };
  G['m2.chart'] = (ctx) => {
    const L = ctx.level;
    const cats = U.sample([['🍎', 'pomes', 'apples'], ['🍌', 'plàtans', 'bananas'], ['🍓', 'maduixes', 'strawberries'], ['🍊', 'taronges', 'oranges'], ['🍇', 'raïms', 'grapes']], L <= 2 ? 3 : 4);
    const vals = cats.map(() => U.rand(1, L <= 2 ? 5 : 8));
    if (new Set(vals).size < vals.length) return G['m2.chart'](ctx);
    const chart = '<div class="pchart">' + cats.map((c, i) => '<div class="ch-row"><span class="emo">' + c[0] + '</span><span class="ch-bar">' + Array.from({ length: vals[i] }, () => '<i></i>').join('') + '</span>' + (L >= 4 ? '' : '<b>' + vals[i] + '</b>') + '</div>').join('') + '</div>';
    const q = L <= 1 ? 'most' : U.pick(L <= 2 ? ['most', 'least', 'count'] : ['most', 'least', 'count', 'diff']);
    const mi = vals.indexOf(Math.max(...vals)), li = vals.indexOf(Math.min(...vals));
    if (q === 'most' || q === 'least') {
      const i = q === 'most' ? mi : li;
      return { kind: 'choice', layout: 'row', say: [T('La classe ha votat la seva fruita preferida. Quina fruita té ' + (q === 'most' ? 'més' : 'menys') + ' vots?', 'The class voted for their favorite fruit. Which fruit has the ' + (q === 'most' ? 'most' : 'fewest') + ' votes?')], prompt: { html: chart }, options: cats.map((c) => ({ value: c[0], html: emo(c[0]) })), answer: cats[i][0], hint: [T('Mira quina barra és ' + (q === 'most' ? 'més llarga' : 'més curta') + '.', 'Look for the ' + (q === 'most' ? 'longest' : 'shortest') + ' bar.')], praise: [T('Has llegit el gràfic!', 'You read the chart!')] };
    }
    if (q === 'count') { const i = U.rand(0, cats.length - 1); return numEx(ctx, { say: [T('Quants nens han votat ' + cats[i][1] + '?', 'How many children voted for ' + cats[i][2] + '?')], prompt: { html: chart }, hint: [T('Compta els quadrets de la barra.', 'Count the squares in the bar.')], praise: [T('Són ' + vals[i] + '!', 'It is ' + vals[i] + '!')] }, vals[i], 0, 10); }
    const d = vals[mi] - vals[li];
    return numEx(ctx, { say: [T('Quants vots més tenen les ' + cats[mi][1] + ' que les ' + cats[li][1] + '?', 'How many more votes do the ' + cats[mi][2] + ' have than the ' + cats[li][2] + '?')], prompt: { html: chart }, hint: [T('Compta els quadrets que sobren a la barra més llarga.', 'Count the extra squares in the longer bar.')], praise: [T('En tenen ' + d + ' més!', 'They have ' + d + ' more!')] }, d, 0, 10);
  };
  const SOLIDS = {
    cube: ['cub', 'cube', '<polygon points="30,40 70,40 70,80 30,80" fill="#60a5fa"/><polygon points="30,40 45,25 85,25 70,40" fill="#93c5fd"/><polygon points="70,40 85,25 85,65 70,80" fill="#3b82f6"/>'],
    sphere: ['esfera', 'sphere', '<circle cx="55" cy="55" r="34" fill="url(#gs)"/>'],
    cylinder: ['cilindre', 'cylinder', '<rect x="30" y="30" width="50" height="50" fill="#f59e0b"/><ellipse cx="55" cy="80" rx="25" ry="9" fill="#d97706"/><ellipse cx="55" cy="30" rx="25" ry="9" fill="#fcd34d"/>'],
    cone: ['con', 'cone', '<polygon points="55,18 30,82 80,82" fill="#f472b6"/><ellipse cx="55" cy="82" rx="25" ry="8" fill="#db2777"/>'],
    pyramid: ['piràmide', 'pyramid', '<polygon points="55,18 25,78 60,88" fill="#fbbf24"/><polygon points="55,18 60,88 88,74" fill="#d97706"/>'],
  };
  const solidSVG = (k) => '<svg class="solid" viewBox="10 10 90 90" width="96" height="96"><defs><radialGradient id="gs" cx=".35" cy=".35"><stop offset="0" stop-color="#bbf7d0"/><stop offset="1" stop-color="#16a34a"/></radialGradient></defs>' + SOLIDS[k][2] + '</svg>';
  G['m2.geometry'] = (ctx) => {
    const L = ctx.level;
    const mode = L <= 1 ? 'sides' : U.pick(L <= 3 ? ['sides', 'solid', 'real'] : ['sides', 'solid', 'real', 'vertices']);
    if (mode === 'solid') { const ks = U.sample(Object.keys(SOLIDS), L <= 3 ? 3 : 4); const k = ks[0]; return { kind: 'choice', layout: 'row', say: [T('Quin és ' + (k === 'sphere' || k === 'pyramid' ? 'l\'' : 'el ') + SOLIDS[k][0] + '?', 'Which one is the ' + SOLIDS[k][1] + '?')], prompt: { html: '' }, options: U.shuffle(ks).map((x) => ({ value: x, html: solidSVG(x) })), answer: k, hint: [T({ cube: 'El cub té cares quadrades, com un dau.', sphere: 'L\'esfera és rodona com una pilota.', cylinder: 'El cilindre és com una llauna.', cone: 'El con és com un gelat.', pyramid: 'La piràmide acaba en punta i té cares de triangle.' }[k], { cube: 'A cube has square faces, like a die.', sphere: 'A sphere is round like a ball.', cylinder: 'A cylinder is like a can.', cone: 'A cone is like an ice cream cone.', pyramid: 'A pyramid has triangle faces and a point.' }[k])], praise: [T('Molt bé!', 'Great!')] }; }
    if (mode === 'real') { const map = [['🎲', 'cube'], ['⚽', 'sphere'], ['🥫', 'cylinder'], ['🍦', 'cone'], ['🧊', 'cube'], ['🌍', 'sphere'], ['🔺', 'pyramid'], ['🕯️', 'cylinder']]; const [e, k] = U.pick(map); const ks = U.shuffle([k].concat(U.sample(Object.keys(SOLIDS).filter((x) => x !== k), 2))); return { kind: 'choice', layout: 'row', say: [T('A quin cos geomètric s\'assembla aquest objecte?', 'Which solid shape does this object look like?')], prompt: { html: '<div class="bigq"><span class="emo xl">' + e + '</span></div>' }, options: ks.map((x) => ({ value: x, html: solidSVG(x) })), answer: k, hint: [T('Imagina que l\'agafes amb les mans.', 'Imagine holding it in your hands.')], praise: [T('És ' + (k === 'sphere' || k === 'pyramid' ? 'una ' : 'un ') + SOLIDS[k][0] + '!', 'It is a ' + SOLIDS[k][1] + '!')] }; }
    const sh = U.pick(M().shapes.filter((s) => s.sides >= 3 && s.sides <= 6));
    const isV = mode === 'vertices';
    return numEx(ctx, { say: [T('Quants ' + (isV ? 'vèrtexs (punxes)' : 'costats') + ' té aquesta figura?', 'How many ' + (isV ? 'corners' : 'sides') + ' does this shape have?')], prompt: { html: '<div class="bigq">' + V.shape(sh.id, '#a78bfa', 160) + '</div>' }, hint: [T('Toca cada ' + (isV ? 'punxa' : 'costat') + ' amb el dit i compta.', 'Touch each ' + (isV ? 'corner' : 'side') + ' and count.')], praise: [T('En té ' + sh.sides + '!', 'It has ' + sh.sides + '!')] }, sh.sides, 2, 8);
  };
  G['m2.order2'] = (ctx) => {
    const L = ctx.level;
    const k = [3, 4, 4, 5, 5][L - 1];
    const nums = U.sample(Array.from({ length: [20, 50, 100, 100, 100][L - 1] }, (_, i) => i + 1), k);
    const desc = L >= 4 && Math.random() < 0.4;
    const target = nums.slice().sort((a, b) => (desc ? b - a : a - b)).map(String);
    return { kind: 'build', style: 'train', target, tiles: U.shuffle(target.slice()),
      say: [T('Posa els vagons en ordre, del ' + (desc ? 'més gran al més petit' : 'més petit al més gran') + '.', 'Put the train cars in order, from ' + (desc ? 'biggest to smallest' : 'smallest to biggest') + '.')],
      hint: [T('Mira primer les desenes. Si són iguals, mira les unitats.', 'Look at the tens first. If they are the same, look at the ones.')], praise: [T('Tren ben ordenat!', 'A well-ordered train!')] };
  };
  G['m2.problems2'] = (ctx) => {
    const L = ctx.level;
    const nm = U.pick(M().names), nmEn = M().namesEn[M().names.indexOf(nm)];
    const o = obj();
    const tpl = U.pick(L <= 2 ? ['twostep', 'groups'] : ['twostep', 'groups', 'money', 'time']);
    if (tpl === 'groups') { const g = U.rand(2, L <= 2 ? 3 : 5), per = U.rand(2, L <= 2 ? 4 : 6); return numEx(ctx, { say: [T(U.cap(nm) + ' té ' + g + ' caixes amb ' + per + ' ' + o.pl + ' a cada caixa. Quantes ' + o.pl + ' té en total?', nmEn + ' has ' + g + ' boxes with ' + per + ' ' + o.epl + ' in each box. How many ' + o.epl + ' in total?')], prompt: { html: '<div class="bigq">' + Array.from({ length: g }, () => '<span class="boxg">📦<small>' + per + '</small></span>').join('') + '</div>' }, hint: [T('Suma ' + per + ' tantes vegades com caixes hi ha.', 'Add ' + per + ' once for each box.')], praise: [T('En té ' + g * per + '!', g * per + ' in total!')] }, g * per, 1, g * per + 10); }
    if (tpl === 'money') { const a = U.pick([10, 20, 50]), b = U.pick([5, 10, 20]), have = 100; const left = have - a - b; return numEx(ctx, { say: [T(U.cap(nm) + ' té 1 euro. Compra un llapis de ' + a + ' cèntims i una goma de ' + b + ' cèntims. Quants cèntims li queden?', nmEn + ' has 1 euro. They buy a pencil for ' + a + ' cents and an eraser for ' + b + ' cents. How many cents are left?')], prompt: { html: '<div class="bigq">💶 ✏️ ' + a + 'c · 🩹 ' + b + 'c</div>' }, hint: [T('1 euro són 100 cèntims. Primer suma el que gasta.', '1 euro is 100 cents. First add what they spend.')], praise: [T('Li queden ' + left + ' cèntims!', left + ' cents left!')] }, left, 0, 100); }
    if (tpl === 'time') { const start = U.rand(8, 11), dur = U.rand(1, 3); return numEx(ctx, { say: [T('La festa comença a les ' + start + ' i dura ' + dur + (dur === 1 ? ' hora' : ' hores') + '. A quina hora s\'acaba?', 'The party starts at ' + start + ' and lasts ' + dur + (dur === 1 ? ' hour' : ' hours') + '. What time does it end?')], prompt: { html: '<div class="bigq">🎉 ' + V.clock(start, 0, 120) + ' ➕ ' + dur + ' h</div>' }, hint: [T('Compta les hores endavant amb el rellotge.', 'Count the hours forward on the clock.')], praise: [T('S\'acaba a les ' + (start + dur) + '!', 'It ends at ' + (start + dur) + '!')] }, start + dur, 1, 14); }
    const a = U.rand(5, L <= 2 ? 10 : 30), b = U.rand(2, 8), c = U.rand(1, Math.min(a + b - 1, 9));
    const ans = a + b - c;
    return numEx(ctx, { say: [T(U.cap(nm) + ' té ' + a + ' ' + o.pl + '. N\'hi donen ' + b + ' més i després en perd ' + c + '. Quantes en té ara?', nmEn + ' has ' + a + ' ' + o.epl + '. They get ' + b + ' more and then lose ' + c + '. How many now?')], prompt: { html: '<div class="bigq story3"><span class="num sm">' + a + '</span> ' + emo(o.e) + ' <b>+' + b + '</b> <b>−' + c + '</b> = ?</div>' }, hint: [T('Fes-ho en dos passos: primer suma, després resta.', 'Do it in two steps: add first, then subtract.')], praise: [T('En té ' + ans + '!', ans + ' now!')] }, ans, 0, ans + 12);
  };
  G['m2.mult2'] = (ctx) => {
    const L = ctx.level;
    const t = [2, U.pick([2, 10]), 5, U.pick([2, 5, 10]), U.pick([2, 5, 10, 3])][L - 1];
    const n = U.rand(1, L <= 2 ? 5 : 10);
    const ans = t * n;
    const vis = L <= 3 ? '<div class="array" style="--c:' + t + '">' + Array.from({ length: ans }, () => '<span class="emo">' + (t === 2 ? '🧦' : t === 5 ? '🖐️' : t === 10 ? '🔟' : '🍀') + '</span>').join('') + '</div>' : '';
    return numEx(ctx, { say: [T('Quant fan ' + n + ' vegades ' + t + '?', 'What is ' + n + ' times ' + t + '?')], prompt: { html: vis + '<div class="bigq"><span class="num">' + n + ' × ' + t + ' = ?</span></div>' }, hint: [T('Compta de ' + t + ' en ' + t + ' ' + n + (n === 1 ? ' vegada' : ' vegades') + '.', 'Count by ' + t + 's, ' + n + ' times.')], praise: [T(n + ' per ' + t + ' fan ' + ans + '!', n + ' times ' + t + ' is ' + ans + '!')] }, ans, 0, ans + 15);
  };

  /* =================== LECTURA =================== */
  const pickSyl = (L) => {
    const lets = CA().letters.filter((l) => l.syl.length > 1 && l.g <= Math.min(5, L + 2));
    const open = lets.flatMap((l) => l.syl);
    const inverse = ['al', 'el', 'il', 'ol', 'ul', 'as', 'es', 'is', 'os', 'us', 'am', 'em', 'an', 'en', 'in', 'ar', 'er', 'or'];
    const clusters = ['bra', 'bre', 'pla', 'ple', 'tra', 'tre', 'cla', 'clo', 'fra', 'fla', 'gra', 'glo', 'pra', 'pri', 'dra', 'cra'];
    const closed = ['sol', 'mar', 'pal', 'mel', 'sal', 'nas', 'pot', 'mot', 'pan', 'gat', 'dit', 'pis', 'tos', 'cor'];
    if (L <= 2) return { pool: open.filter((s) => s.length === 2), kind: 'open' };
    if (L === 3) return { pool: open.concat(inverse), kind: 'inv' };
    if (L === 4) return { pool: open.concat(clusters), kind: 'clu' };
    return { pool: clusters.concat(closed, inverse), kind: 'mix' };
  };
  G['r2.syllread'] = (ctx) => {
    const L = ctx.level;
    const { pool } = pickSyl(L);
    const target = U.pick(pool);
    // Distractors semblants: comparteixen consonant o vocal.
    const sim = pool.filter((s) => s !== target && (s[0] === target[0] || s.slice(-1) === target.slice(-1)));
    const opts = U.shuffle([target].concat(U.sample(sim.length >= 3 ? sim : pool.filter((s) => s !== target), L <= 1 ? 2 : 3)));
    if (L >= 3 && Math.random() < 0.4) {
      // A l'inrevés: es llegeix la síl·laba escrita i es tria el so (botons d'escoltar).
      return { kind: 'choice', mode: 'audio', layout: 'row', say: [T('Llegeix aquesta síl·laba. Després escolta els botons i tria el que sona igual.', 'Read this syllable. Then listen to the buttons and choose the one that sounds the same.')],
        prompt: { html: '<div class="bigletter syl">' + TC(target) + '</div>' }, options: opts.map((s) => ({ value: s, html: '<span class="opt-say">🔊</span>', say: [ca(s)], speaker: true })), answer: target,
        hint: [T('Ajunta el so de la primera lletra amb el de la vocal.', 'Blend the first sound with the vowel.')], praise: [ca(target)] };
    }
    return { kind: 'choice', layout: 'letters', say: [T('On posa', 'Where does it say'), ca(target)], prompt: { html: '<button class="bigsay" data-say="1">🔊</button>', sayBtn: [ca(target)] },
      options: opts.map((s) => ({ value: s, html: '<span class="letter syl">' + TC(s) + '</span>', say: [ca(s)] })), answer: target,
      hint: [T('Escolta-la a poc a poc i mira la primera lletra.', 'Listen slowly and look at the first letter.'), ca(target)], praise: [T('Molt bé!', 'Great!'), ca(target)], items: ['ca:syl:' + target] };
  };
  G['r2.syljoin'] = (ctx) => {
    const L = ctx.level;
    const nsyl = L <= 2 ? 2 : L <= 4 ? U.pick([2, 3]) : U.pick([3, 4]);
    let pool = CA().words.filter((w) => w.s.length === nsyl && w.lv <= Math.max(2, L));
    if (pool.length < 4) pool = CA().words.filter((w) => w.s.length >= 2 && w.lv <= 3);
    const wd = U.pick(pool);
    const opts = [wd].concat(U.sample(pool.filter((x) => x.e !== wd.e && x.w !== wd.w), L <= 1 ? 2 : 3));
    return { kind: 'choice', layout: 'row', say: [T('Llegeix les síl·labes i ajunta-les. Quina paraula és?', 'Read the syllables and blend them. Which word is it?')],
      prompt: { html: '<div class="syltrain">' + wd.s.map((s) => '<span class="sylcar">' + TC(s) + '</span>').join('<span class="sylplus">+</span>') + '</div>' },
      options: U.shuffle(opts).map((w) => ({ value: w.w, html: '<span class="opt-pic">' + emo(w.e) + '</span>' })), answer: wd.w,
      hint: [T('Llegeix-les una darrere l\'altra, cada vegada més de pressa.', 'Read them one after the other, faster and faster.'), ca(wd.s.join(' - '))], praise: [ca(wd.w)], items: ['ca:w:' + wd.w] };
  };
  const rhymeKey = (w) => w.normalize('NFD').replace(/[̀-ͯ]/g, '').slice(-3);
  G['r2.rhyme'] = (ctx) => {
    const L = ctx.level;
    const ws = CA().words.filter((w) => w.lv <= Math.max(2, L + 1) && w.w.length >= 3);
    const groups = {}; ws.forEach((w) => { (groups[rhymeKey(w.w)] = groups[rhymeKey(w.w)] || []).push(w); });
    const keys = Object.keys(groups).filter((k) => groups[k].length >= 2 && new Set(groups[k].map((x) => x.e)).size >= 2);
    if (L >= 3 && keys.length >= 3) {
      const ks = U.sample(keys, Math.min(L >= 5 ? 4 : 3, keys.length));
      const pairs = ks.map((k) => U.sample(groups[k].filter((w, i, a) => a.findIndex((x) => x.e === w.e) === i), 2));
      return { kind: 'pairs', left: pairs.map((p, i) => ({ key: 'k' + i, html: emo(p[0].e) + '<span class="opt-word">' + TC(p[0].w) + '</span>', say: [ca(p[0].w)] })), right: pairs.map((p, i) => ({ key: 'k' + i, html: emo(p[1].e) + '<span class="opt-word">' + TC(p[1].w) + '</span>', say: [ca(p[1].w)] })),
        say: [T('Uneix les paraules que rimen: les que acaben igual.', 'Match the words that rhyme: the ones that end the same.')], hint: [T('Escolta com acaba cada paraula.', 'Listen to how each word ends.')], praise: [T('Totes rimen!', 'They all rhyme!')] };
    }
    const k = U.pick(keys);
    const [a, b] = U.sample(groups[k].filter((w, i, arr) => arr.findIndex((x) => x.e === w.e) === i), 2);
    const others = U.sample(ws.filter((w) => rhymeKey(w.w) !== k && w.e !== a.e && w.e !== b.e), 2);
    return { kind: 'choice', layout: 'row', say: [T('Quina paraula rima amb', 'Which word rhymes with'), ca(a.w)], prompt: { html: '<div class="bigq">' + emo(a.e, 'xl') + '<span class="readword">' + TC(a.w) + '</span></div>' },
      options: U.shuffle([b].concat(others)).map((w) => ({ value: w.w, html: '<span class="opt-pic">' + emo(w.e) + '</span>' + (L >= 2 ? '<span class="opt-word">' + TC(w.w) + '</span>' : ''), say: [ca(w.w)], speaker: true })), answer: b.w,
      hint: [T('Les paraules que rimen acaben igual:', 'Rhyming words end the same:'), ca(a.w), ca(b.w)], praise: [ca(a.w), ca(b.w), T('Rimen!', 'They rhyme!')] };
  };
  G['r2.sortvc'] = (ctx) => {
    const L = ctx.level;
    const vow = U.sample(['A', 'E', 'I', 'O', 'U'], L <= 2 ? 3 : 4);
    const cons = U.sample(CA().letters.filter((l) => !l.v && l.g <= Math.min(5, L + 2)).map((l) => l.l), L <= 2 ? 3 : 5);
    return { kind: 'sort', bins: [{ key: 'v', html: '<span class="bin-lbl"><span class="letter syl">' + TC('a e i o u') + '</span><b>' + OM.Lt('Vocals', 'Vowels') + '</b></span>', say: [T('Vocals', 'Vowels')] }, { key: 'c', html: '<span class="bin-lbl"><span class="letter syl">' + TC('m p l') + '</span><b>' + OM.Lt('Consonants', 'Consonants') + '</b></span>', say: [T('Consonants', 'Consonants')] }],
      items: U.shuffle(vow.map((l) => ({ html: '<span class="letter">' + TC(l) + '</span>', bin: 'v', say: [ca(CA().letter(l).name)] })).concat(cons.map((l) => ({ html: '<span class="letter">' + TC(l) + '</span>', bin: 'c', say: [ca(CA().letter(l).name)] })))),
      say: [T('Classifica les lletres: les vocals en una caixa i les consonants en l\'altra.', 'Sort the letters: vowels in one box and consonants in the other.')], hint: [T('Les vocals són a, e, i, o, u.', 'The vowels are a, e, i, o, u.')], praise: [T('Molt ben classificades!', 'Nicely sorted!')] };
  };
  const ABC = 'ABCDEFGHIJLMNOPQRSTUVXZ'.split('');
  G['r2.abc'] = (ctx) => {
    const L = ctx.level;
    if (L <= 2 || Math.random() < 0.4) {
      const st = U.rand(0, ABC.length - 4);
      const run = ABC.slice(st, st + 4);
      const miss = U.rand(1, 2);
      const opts = U.shuffle([run[miss]].concat(U.sample(ABC.filter((l) => !run.includes(l)), 2)));
      return { kind: 'choice', layout: 'letters', say: [T('Quina lletra falta a l\'abecedari?', 'Which letter is missing from the alphabet?')], prompt: { html: '<div class="seqrow">' + run.map((l, i) => (i === miss ? '<span class="seq-q">?</span>' : '<span class="letter">' + TC(l) + '</span>')).join('') + '</div>' },
        options: opts.map((l) => ({ value: l, html: '<span class="letter">' + TC(l) + '</span>', key: l })), answer: run[miss], hint: [T('Canta l\'abecedari a poc a poc.', 'Sing the alphabet slowly.')], praise: [T('És la ' + CA().letter(run[miss]).name + '!', 'It is ' + run[miss] + '!')] };
    }
    const n = L >= 5 ? 5 : 4;
    const pick = U.sample(ABC, n).sort((a, b) => ABC.indexOf(a) - ABC.indexOf(b));
    return { kind: 'build', target: pick, tiles: U.shuffle(pick.slice()), sayTiles: false,
      say: [T('Posa les lletres en ordre alfabètic, com a l\'abecedari.', 'Put the letters in alphabetical order.')], hint: [T('Quina va primer a l\'abecedari?', 'Which one comes first in the alphabet?')], praise: [T('Ordre alfabètic perfecte!', 'Perfect alphabetical order!')] };
  };
  G['r2.article'] = (ctx) => {
    const L = ctx.level;
    const pool = MO().articles.filter((a) => (L <= 2 ? ['el', 'la', 'l\''].includes(a.art) : true));
    const a = U.pick(pool);
    const arts = L <= 2 ? ['el', 'la', 'l\''] : ['el', 'la', 'l\'', 'els', 'les'];
    return { kind: 'choice', layout: 'letters', say: [T('Quina paraula va davant de', 'Which word goes before'), ca(a.w)],
      prompt: { html: '<div class="bigq">' + emo(a.e, 'xl') + '<span class="readword"><span class="seq-q sm">?</span> ' + TC(a.w) + '</span></div>' },
      options: arts.map((x) => ({ value: x, html: '<span class="letter syl">' + TC(x === 'l\'' ? 'l\'' : x) + '</span>', say: [ca(x === 'l\'' ? 'l' : x)] })), answer: a.art,
      hint: [T(a.art === 'l\'' ? 'Si la paraula comença per vocal, fem servir l\'apòstrof.' : 'Pensa si és un o una, i si n\'hi ha un o molts.', a.art === 'l\'' ? 'If the word starts with a vowel, we use the apostrophe.' : 'Think: is it one or many?')], praise: [ca(a.art === 'l\'' ? 'l\'' + a.w : a.art + ' ' + a.w)] };
  };
  G['r2.plural'] = (ctx) => {
    const L = ctx.level;
    const ps = U.sample(MO().plurals.filter((p) => p[0] !== p[1]), L <= 2 ? 3 : 4);
    const items = U.shuffle(ps.flatMap((p) => [{ html: '<span class="opt-word">' + TC(p[0]) + '</span>', bin: 'one', say: [ca(p[0])] }, { html: '<span class="opt-word">' + TC(p[1]) + '</span>', bin: 'many', say: [ca(p[1])] }]));
    return { kind: 'sort', bins: [{ key: 'one', html: '<span class="bin-lbl"><span class="emo">🍎</span><b>' + OM.Lt('Un', 'One') + '</b></span>' }, { key: 'many', html: '<span class="bin-lbl"><span class="emo">🍎🍎🍎</span><b>' + OM.Lt('Molts', 'Many') + '</b></span>' }], items,
      say: [T('Llegeix cada paraula. És un o són molts? Posa-la a la caixa que toca.', 'Read each word. Is it one or many? Put it in the right box.')],
      hint: [T('Quan n\'hi ha molts, la paraula sol acabar en essa.', 'When there are many, the word usually ends in s.')], praise: [T('Un i molts, ben classificats!', 'One and many, all sorted!')] };
  };
  G['r2.opposite'] = (ctx) => {
    const L = ctx.level;
    const ps = U.sample(MO().opposites, [3, 3, 4, 4, 5][L - 1]);
    return { kind: 'pairs', left: ps.map((p, i) => ({ key: 'k' + i, html: (L <= 3 ? emo(p[2]) : '') + '<span class="opt-word">' + TC(p[0]) + '</span>', say: [ca(p[0])] })), right: ps.map((p, i) => ({ key: 'k' + i, html: (L <= 3 ? emo(p[3]) : '') + '<span class="opt-word">' + TC(p[1]) + '</span>', say: [ca(p[1])] })),
      say: [T('Uneix cada paraula amb el seu contrari.', 'Match each word with its opposite.')], hint: [T('El contrari de gran és petit.', 'The opposite of big is small.')], praise: [T('Ets la reina dels contraris!', 'You are the queen of opposites!')] };
  };
  G['r2.wordsort'] = (ctx) => {
    const L = ctx.level;
    const fams = U.sample(Object.keys(MO().families), L <= 2 ? 2 : 3);
    let items = [];
    fams.forEach((f) => { items = items.concat(U.sample(MO().families[f].words, L <= 2 ? 3 : 3).map((w) => ({ html: '<span class="opt-word">' + TC(w) + '</span>', bin: f, say: [ca(w)] }))); });
    return { kind: 'sort', bins: fams.map((f) => ({ key: f, html: '<span class="bin-lbl"><span class="emo">' + MO().families[f].e + '</span><b>' + TC(MO().families[f].ca) + '</b></span>', say: [ca(MO().families[f].ca)] })), items: U.shuffle(items),
      say: [T('Llegeix cada paraula i posa-la a la seva família.', 'Read each word and put it in its family.')], hint: [T('Si no la pots llegir, toca-la i escolta-la.', 'If you cannot read it, click it to hear it.')], praise: [T('Totes a la seva família!', 'All in their families!')] };
  };
  G['r2.sentbuild'] = (ctx) => {
    const L = ctx.level;
    const pool = CA().sentences.filter((s) => s.lv <= Math.min(5, L + 1) && s.lv >= Math.max(2, L - 1) && s.t.split(' ').length >= 2 && s.t.split(' ').length <= (L <= 2 ? 3 : L <= 4 ? 5 : 7));
    const s = U.pick(pool.length ? pool : CA().sentences.filter((x) => x.lv <= 3 && x.t.split(' ').length >= 2));
    const words = s.t.replace(/[.!?]$/, '').split(' ');
    return { kind: 'build', target: words, tiles: U.shuffle(words.slice()), tileClass: 'wordtile', sayTiles: true,
      say: [T('Ordena les paraules per fer la frase del dibuix.', 'Put the words in order to make the sentence for the picture.')], prompt: { html: '<div class="bigq">' + emo(s.e, 'xl') + '</div>' },
      hint: [T('La frase comença amb majúscula.', 'The sentence starts with a capital letter.'), ca(s.t)], praise: [ca(s.t)] };
  };
  G['r2.truefalse'] = (ctx) => {
    const L = ctx.level;
    const pool = CA().sentences.filter((s) => s.lv <= Math.min(5, L + 1) && s.lv >= 2);
    const s = U.pick(pool);
    const truth = Math.random() < 0.5;
    let shown = s.e;
    if (!truth) { const other = U.pick(CA().sentences.filter((x) => x.e !== s.e && !x.e.includes(s.e) && !s.e.includes(x.e))); shown = other.e; }
    return { kind: 'choice', layout: 'row', say: [T('Llegeix la frase i mira el dibuix. És cert o fals?', 'Read the sentence and look at the picture. Is it true or false?')],
      prompt: { html: '<div class="bigq tf">' + emo(shown, 'xl') + '<span class="readsent">' + TC(s.t) + '</span></div>' },
      options: [{ value: 'yes', html: '<span class="emo">✅</span><b>' + OM.Lt('Cert', 'True') + '</b>' }, { value: 'no', html: '<span class="emo">❌</span><b>' + OM.Lt('Fals', 'False') + '</b>' }], answer: truth ? 'yes' : 'no',
      hint: [T('Llegeix-la a poc a poc, paraula per paraula.', 'Read it slowly, word by word.'), ca(s.t)], praise: [ca(s.t), T(truth ? 'És cert!' : 'És fals!', truth ? 'It is true!' : 'It is false!')] };
  };
  G['r2.instr'] = (ctx) => {
    const L = ctx.level;
    const cols = U.sample(M().colors.slice(0, 6), L <= 2 ? 2 : 3);
    const shapes = U.sample(M().shapes.filter((s) => ['circle', 'square', 'triangle', 'star', 'heart'].includes(s.id)), L <= 2 ? 2 : 3);
    const cells = [];
    cols.forEach((c) => shapes.forEach((s) => cells.push({ c, s })));
    const items = U.shuffle(cells.concat(U.sample(cells, Math.min(3, cells.length)))).map((x, i) => Object.assign({ id: 'i' + i }, x));
    const tgt = U.pick(items);
    const multi = L >= 4 && Math.random() < 0.5;
    const targets = items.filter((x) => x.c === tgt.c && x.s === tgt.s);
    const adj = tgt.s.g === 'f' ? tgt.c.caf : tgt.c.ca;
    const SPL = { circle: 'cercles', square: 'quadrats', triangle: 'triangles', star: 'estrelles', heart: 'cors' };
    const CPL = { red: ['vermells', 'vermelles'], blue: ['blaus', 'blaves'], yellow: ['grocs', 'grogues'], green: ['verds', 'verdes'], purple: ['liles', 'liles'], orange: ['taronja', 'taronja'], pink: ['roses', 'roses'] };
    const txt = multi ? (tgt.s.g === 'f' ? 'Toca totes les ' : 'Toca tots els ') + SPL[tgt.s.id] + ' ' + CPL[tgt.c.id][tgt.s.g === 'f' ? 1 : 0] + '.' : 'Toca ' + (tgt.s.g === 'f' ? 'l\'' : 'el ') + tgt.s.ca + ' ' + adj + '.';
    const realTargets = multi ? targets : [tgt];
    const scene = '<div class="instrscene">' + items.map((x) => '<span class="sp ins-it" data-id="' + x.id + '">' + V.shape(x.s.id, x.c.hex, 74) + '</span>').join('') + '</div>';
    void realTargets;
    return { kind: 'spot', scene: '<div class="readinstr">' + TC(txt) + '</div>' + scene, targets: targets.map((x) => x.id), need: multi ? targets.length : 1,
      say: [T('Llegeix què diu i fes-ho.', 'Read what it says and do it.')], wrongSay: [T('Torna a llegir el que diu.', 'Read it again.')],
      hint: [T('Llegeix-ho a poc a poc. Si cal, toca la pista una altra vegada.', 'Read it slowly.'), ca(txt)], praise: [T('Ho has llegit molt bé!', 'You read it very well!')] };
  };
  G['r2.comp'] = (ctx) => {
    const p = U.pick(MO().passages);
    return { kind: 'choice', layout: 'list', say: [T('Llegeix el text i respon la pregunta.', 'Read the text and answer the question.')],
      prompt: { html: '<div class="passage"><span class="emo">' + p.e + '</span><p>' + TC(p.t) + '</p><p class="pq">' + TC(p.q) + '</p></div>' },
      options: U.shuffle(p.opts.map((o, i) => ({ value: 'o' + i, html: '<span class="opt-word">' + TC(o) + '</span>', say: [ca(o)], speaker: true }))), answer: 'o0',
      hint: [T('Torna a llegir el text i busca la resposta.', 'Read the text again and look for the answer.'), ca(p.t)], praise: [ca(p.opts[0])] };
  };

  /* =================== ANGLÈS =================== */
  function instr(level, c, e) {
    const m = OM.enLang.mode();
    if (m === 'ca') return [ca(c)];
    if (m === 'en') return [en(e)];
    if (level <= 2) return [ca(c)];
    if (level === 3) return [en(e), ca(c)];
    return [en(e)];
  }
  const enCats = [['animals', '🐾', 'Animals'], ['food', '🍽️', 'Food'], ['clothes', '👕', 'Clothes'], ['transport', '🛣️', 'Transportation'], ['toys', '🧸', 'Toys'], ['body', '🧍', 'Body']];
  G['en.sort'] = (ctx) => {
    const L = ctx.level;
    const cats = U.sample(enCats.filter((c) => EN().theme(c[0])), L <= 2 ? 2 : 3);
    let items = [];
    cats.forEach((c) => { const th = EN().theme(c[0]); items = items.concat(U.sample(th.words.filter((w) => w.e && !w.color && !w.num), 3).map((w) => ({ html: L >= 4 ? '<span class="opt-word en">' + U.esc(w.en) + '</span>' : emo(w.e), bin: c[0], say: [en(w.en)] }))); });
    return { kind: 'sort', bins: cats.map((c) => ({ key: c[0], html: '<span class="bin-lbl"><span class="emo">' + c[1] + '</span><b class="en">' + c[2] + '</b></span>' })), items: U.shuffle(items),
      say: instr(L, 'Classifica les coses. Toca-les per sentir com es diuen en anglès.', 'Sort the things. Click them to hear their names.'), hint: [ca('Toca cada dibuix i escolta la paraula en anglès.')], praise: [en('Great sorting!')] };
  };
  function prepScene(thing, place, p) {
    const pos = { in: 'in', on: 'on', under: 'under', next: 'next', behind: 'behind' }[p];
    return '<span class="prep p-' + pos + '"><span class="pp-place emo">' + place.e + '</span><span class="pp-thing emo">' + thing.e + '</span></span>';
  }
  G['en.prep'] = (ctx) => {
    const L = ctx.level;
    const thing = U.pick(MO().prepThings), place = U.pick(MO().prepPlaces);
    // «In» només té sentit amb una capsa o una cistella.
    const ps = MO().prepositions.filter((p) => (L <= 2 ? ['in', 'on', 'under', 'next'].includes(p.id) : true) && (p.id !== 'in' || ['box', 'basket'].includes(place.en)));
    const p = U.pick(ps);
    const sent = 'The ' + thing.en + ' is ' + p.en + ' the ' + place.en + '.';
    const opts = U.sample(ps, Math.min(L <= 2 ? 3 : 4, ps.length));
    if (!opts.includes(p)) opts[0] = p;
    return { kind: 'choice', layout: 'row', say: [en(sent)], prompt: { html: '<button class="bigsay" data-say="1">🔊</button>' + (L >= 4 ? '<div class="readsent en">' + U.esc(sent) + '</div>' : ''), sayBtn: [en(sent)] },
      options: U.shuffle(opts).map((q) => ({ value: q.id, html: prepScene(thing, place, q.id) })), answer: p.id,
      hint: [ca('«' + p.en + '» significa ' + p.ca + '.'), en(sent)],
      praise: [en(sent)] };
  };
  G['en.opp'] = (ctx) => {
    const L = ctx.level;
    const ps = U.sample(MO().enOpposites, [3, 3, 4, 4, 5][L - 1]);
    return { kind: 'pairs', left: ps.map((p, i) => ({ key: 'k' + i, html: emo(p[2]) + (L >= 3 ? '<span class="opt-word en">' + p[0] + '</span>' : ''), say: [en(p[0])] })), right: ps.map((p, i) => ({ key: 'k' + i, html: emo(p[3]) + (L >= 3 ? '<span class="opt-word en">' + p[1] + '</span>' : ''), say: [en(p[1])] })),
      say: instr(L, 'Uneix cada parella de contraris. Toca-les per sentir-les en anglès.', 'Match the opposites. Click them to hear them.'), hint: [en('Big and small. Hot and cold.')], praise: [en('Awesome! You know your opposites!')] };
  };
  G['en.match'] = (ctx) => {
    const L = ctx.level;
    const th = EN().themes.filter((t) => ['animals', 'food', 'colors', 'body', 'clothes', 'toys', 'transport', 'house', 'nature'].includes(t.id));
    const t = U.pick(th);
    const ws = U.sample(t.words.filter((w) => w.en.length <= (L <= 2 ? 6 : 12)), [3, 3, 4, 5, 5][L - 1]);
    return { kind: 'pairs', left: ws.map((w, i) => ({ key: 'k' + i, html: '<span class="opt-word en">' + U.esc(w.en) + '</span>' })), right: ws.map((w, i) => ({ key: 'k' + i, html: V.enItem(w), say: [en(w.en)] })),
      say: instr(L, 'Llegeix cada paraula en anglès i uneix-la amb el seu dibuix.', 'Read each English word and match it with its picture.'), hint: [ca('Si no saps llegir una paraula, toca els dibuixos per escoltar-los.')], praise: [en('You can read in English!')] };
  };

  Object.assign(OM.gen, G);
})();
