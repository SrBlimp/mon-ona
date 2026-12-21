/* Generador del món de l'àbac (v2.18): àbac japonès d'ús general (una bola de 5 a dalt i quatre d'1 a baix).
 * Un sol generador (`abac`) per a totes les parades: cada parada (CFG) diu quins números hi surten, quins jocs
 * fa servir i com ho ensenya el tutor. Els jocs es van alternant dins de la partida (el menys fet primer).
 * El component que es toca és a js/ui/abacus.js; el dibuix fix, OM.viz.abacus. Textos bilingües amb OM.L. Nivells 1..5. */
(function () {
  'use strict';
  const OM = window.OM;
  const U = OM.util, V = OM.viz;
  const T = (c, e) => OM.L(c, e);
  const num = (n) => '<span class="num">' + n + '</span>';
  const pic = (n, cols, cls) => V.abacus(n, { cols, cls });
  const step = (v, ca, en) => ({ v, say: T(ca, en) });

  /* ---------- Operacions directes: es fan movent boles sense canviar-les per cap altra (sense amics del 5 ni del 10) ---------- */
  const canAdd = (d, b) => { const h = d >= 5 ? 1 : 0, x = b >= 5 ? 1 : 0; return h + x <= 1 && (d % 5) + (b % 5) <= 4; };
  const canSub = (d, b) => { const h = d >= 5 ? 1 : 0, x = b >= 5 ? 1 : 0; return x <= h && b % 5 <= d % 5; };
  const digitOps = (test, from) => { const out = []; for (let d = from; d <= 9; d++) for (let b = 1; b <= 9; b++) if (test(d, b)) out.push([d, b]); return out; };
  const ADDS = digitOps(canAdd, 0), SUBS = digitOps(canSub, 1);
  /** Tria una operació d'una columna segons el nivell: primer només boles d'1, després també la de 5. */
  function oneCol(op, L) {
    const list = (op === '+' ? ADDS : SUBS).filter(([d, b]) => (L >= 3 || b <= 5) && (L > 1 || (d <= 4 && b <= 3)) && (op === '-' || d > 0));
    return U.pick(list);
  }
  function makeOp(id, L) {
    if (id === 'ab-add') { const [d, b] = oneCol('+', L); return { a: d, ops: [['+', b]] }; }
    if (id === 'ab-sub') { const [d, b] = oneCol('-', L); return { a: d, ops: [['-', b]] }; }
    if (id === 'ab-chain') {
      const n = L >= 3 ? 3 : 2;
      for (let t = 0; t < 60; t++) {
        const a = U.rand(1, L <= 1 ? 3 : 6), ops = []; let v = a;
        while (ops.length < n) {
          const s = L <= 1 ? '+' : U.pick(['+', '-']);
          const c = (s === '+' ? ADDS : SUBS).filter(([d, b]) => d === v && (L >= 3 || b <= 5));
          if (!c.length) break;
          const b = U.pick(c)[1]; ops.push([s, b]); v += s === '+' ? b : -b;
        }
        if (ops.length === n && v !== a) return { a, ops };
      }
      return { a: 1, ops: [['+', 2], ['+', 5]].concat(n > 2 ? [['-', 1]] : []) };
    }
    // Dues columnes: cada xifra es mou a la seva columna.
    const s = L >= 2 && Math.random() < 0.5 ? '-' : '+';
    const [t, x] = oneCol(s, L), [u, y] = oneCol(s, L);
    const only = L <= 1 ? U.pick(['t', 'u']) : '';
    return { a: t * 10 + u, ops: [[s, (only === 'u' ? 0 : x * 10) + (only === 't' ? 0 : y)]] };
  }
  const total = (o) => o.ops.reduce((v, [s, b]) => (s === '+' ? v + b : v - b), o.a);
  const exprTxt = (o) => o.a + o.ops.map(([s, b]) => (s === '+' ? ' + ' : ' − ') + b).join('');
  const sayOp = (o, en) => o.a + o.ops.map(([s, b]) => (s === '+' ? (en ? ' plus ' : ' més ') : (en ? ' minus ' : ' menys ')) + b).join('');

  /* ---------- Parades ---------- */
  const tens = (L) => (L <= 1 ? U.pick([U.rand(1, 4) * 10, 10 + U.rand(1, 4), 20 + U.rand(1, 4)]) : L === 2 ? U.rand(1, 5) * 10 + U.rand(0, 5) : U.rand(10, 99));
  const CFG = {
    'ab-zero': { cols: (L) => (L >= 3 ? 2 : 1), n: () => U.rand(0, 2), modes: ['clear', 'read', 'findzero', 'set', 'flash', 'err'], turn: { start: 0, ans: 1 },
      tip: ['Les boles que toquen la barra del mig compten. Les altres, no.', 'Beads that touch the middle bar count. The others do not.'],
      steps: () => [step(0, 'Això és un àbac: una bola a dalt i quatre a baix.', 'This is an abacus: one bead on top and four below.'), step(1, 'Una bola compta quan toca la barra del mig.', 'A bead counts when it touches the middle bar.'), step(0, 'Si cap bola toca la barra, tenim zero.', 'When no bead touches the bar, we have zero.')] },
    'ab-one': { cols: () => 1, n: (L) => U.rand(L >= 3 ? 0 : 1, 4), modes: ['read', 'set', 'find', 'flash', 'err'], turn: { start: 0, ans: 3 },
      tip: ['Cada bola de baix val 1. Compta les que toquen la barra.', 'Each bead below is worth 1. Count the ones touching the bar.'],
      steps: () => [step(0, 'Cada bola de baix val 1.', 'Each bead below is worth 1.'), step(1, 'Una bola: 1.', 'One bead: 1.'), step(2, 'Dues boles: 2.', 'Two beads: 2.'), step(3, 'Tres boles: 3.', 'Three beads: 3.'), step(4, 'Quatre boles: 4.', 'Four beads: 4.')] },
    'ab-five': { cols: () => 1, n: () => (Math.random() < 0.45 ? 5 : U.rand(0, 4)), modes: ['read', 'set', 'find', 'err', 'flash'], turn: { start: 0, ans: 5 },
      tip: ['La bola de dalt val 5 tota sola.', 'The top bead is worth 5 all by itself.'],
      steps: () => [step(4, 'Amb les quatre boles de baix arribem al 4.', 'With the four beads below we get to 4.'), step(0, 'I per fer el 5? Tornem a zero.', 'And how do we make 5? Back to zero.'), step(5, 'Baixem la bola de dalt: ella sola val 5!', 'We move the top bead down: it is worth 5!')] },
    'ab-nine': { cols: () => 1, n: (L) => U.rand(L >= 3 ? 5 : 6, 9), modes: ['read', 'set', 'find', 'flash', 'err'], turn: { start: 0, ans: 7 },
      tip: ['Comença pel 5 de dalt i afegeix-hi les boles de baix.', 'Start with the 5 on top and add the beads below.'],
      steps: () => [step(5, 'La bola de dalt val 5.', 'The top bead is worth 5.'), step(6, '5 i 1 més fan 6.', '5 and 1 more make 6.'), step(7, '5 i 2 fan 7.', '5 and 2 make 7.'), step(8, '5 i 3 fan 8.', '5 and 3 make 8.'), step(9, '5 i 4 fan 9.', '5 and 4 make 9.')] },
    'ab-mix': { cols: () => 1, n: () => U.rand(0, 9), modes: ['read', 'flash', 'set', 'err', 'find'], turn: { start: 0, ans: 8 },
      tip: ['Mira primer la bola de dalt. Després, compta les de baix.', 'Look at the top bead first. Then count the ones below.'],
      steps: () => [step(3, 'La de dalt no toca la barra: només comptem les de baix, 3.', 'The top one is not touching: we only count the ones below, 3.'), step(8, 'Ara la de dalt sí: 5 i 3 fan 8.', 'Now the top one is: 5 and 3 make 8.')] },
    'ab-tens': { cols: () => 2, n: tens, modes: ['read', 'set', 'find', 'flash', 'err'], turn: { start: 0, ans: 32 },
      tip: ['A l\'esquerra hi ha les desenes i a la dreta, les unitats.', 'Tens are on the left and ones are on the right.'],
      steps: () => [step(3, 'La columna de la dreta és la de les unitats: 3.', 'The right column is for ones: 3.'), step(10, 'A la de l\'esquerra, cada bola de baix val 10.', 'On the left, each bead below is worth 10.'), step(23, '2 desenes i 3 unitats: 23.', '2 tens and 3 ones: 23.')] },
    'ab-add': { cols: () => 1, op: true, modes: ['op', 'calc', 'move', 'errop', 'flash'], turn: { start: 1, ans: 4, expr: { a: 1, ops: [['+', 3]] } },
      tip: ['Per sumar, acosta més boles a la barra.', 'To add, move more beads to the bar.'],
      steps: () => [step(2, 'Tenim 2 i hi sumem 2.', 'We have 2 and we add 2.'), step(4, 'Pugem dues boles més: ja tenim 4.', 'We move up two more beads: now we have 4.'), step(2, 'Tornem al 2. Ara hi sumem 5.', 'Back to 2. Now we add 5.'), step(7, 'Baixem la bola de dalt: 7!', 'We move the top bead down: 7!')] },
    'ab-sub': { cols: () => 1, op: true, modes: ['op', 'calc', 'move', 'errop', 'flash'], turn: { start: 8, ans: 5, expr: { a: 8, ops: [['-', 3]] } },
      tip: ['Per restar, allunya boles de la barra.', 'To subtract, move beads away from the bar.'],
      steps: () => [step(4, 'Tenim 4 i en traiem 3.', 'We have 4 and we take away 3.'), step(1, 'Baixem tres boles: queda 1.', 'We move three beads down: 1 is left.'), step(7, 'Ara tenim 7 i en traiem 5.', 'Now we have 7 and we take away 5.'), step(2, 'Pugem la bola de dalt: queden 2.', 'We move the top bead up: 2 are left.')] },
    'ab-chain': { cols: () => 1, op: true, modes: ['op', 'calc', 'errop', 'move', 'flash'], turn: { start: 2, ans: 8, expr: { a: 2, ops: [['+', 1], ['+', 5]] } },
      tip: ['Fes les operacions una darrere l\'altra, sense tornar a zero.', 'Do the operations one after another, without going back to zero.'],
      steps: () => [step(1, 'Comencem amb 1.', 'We start with 1.'), step(3, 'Més 2: ja tenim 3.', 'Plus 2: now we have 3.'), step(8, 'Més 5: ja tenim 8.', 'Plus 5: now we have 8.'), step(7, 'Menys 1: queden 7.', 'Minus 1: 7 are left.')] },
    'ab-two': { cols: () => 2, op: true, modes: ['op', 'calc', 'move', 'errop', 'flash'], turn: { start: 32, ans: 44, expr: { a: 32, ops: [['+', 12]] } },
      tip: ['Primer les desenes, a l\'esquerra. Després les unitats, a la dreta.', 'First the tens, on the left. Then the ones, on the right.'],
      steps: () => [step(21, 'Tenim 21 i hi sumem 13.', 'We have 21 and we add 13.'), step(31, 'Primer les desenes: una bola més a l\'esquerra.', 'Tens first: one more bead on the left.'), step(34, 'Després les unitats: tres boles més. 34!', 'Then the ones: three more beads. 34!')] },
  };

  /* ---------- Opcions ---------- */
  /** Números que es poden confondre amb v en un àbac (una bola de més o de menys, la bola de 5, les xifres girades). */
  function confusions(v, cols, n) {
    const max = cols > 1 ? 99 : 9;
    let c = [v + 1, v - 1, v + 5, v - 5, Math.floor(v / 5) + (v % 5)];
    if (cols > 1) c = c.concat([v + 10, v - 10, v + 50, v - 50, (v % 10) * 10 + Math.floor(v / 10)]);
    const out = U.shuffle(Array.from(new Set(c.filter((x) => x >= 0 && x <= max && x !== v)))).slice(0, n);
    for (let x = 0; out.length < n; x++) if (x !== v && !out.includes(x)) out.push(x);
    return out;
  }
  const nOpts = (L) => (L <= 2 ? 3 : 4);
  /** Número nou (o operació nova) que no hagi sortit a la partida, si es pot. */
  function fresh(ctx, make, key) {
    const seen = ctx.used._abSeen || (ctx.used._abSeen = new Set());
    let v = make();
    for (let t = 0; t < 12 && seen.has(key(v)); t++) v = make();
    seen.add(key(v));
    return v;
  }

  /** Un moviment, amb dibuix: k boles d'1 (o la de 5) cap amunt o cap avall, i a quina columna si n'hi ha dues. */
  function moveOpt(m, cols) {
    const up = m.five ? m.s === '-' : m.s === '+';
    const place = cols > 1 ? (m.ten ? ['de les desenes', 'in the tens column'] : ['de les unitats', 'in the ones column']) : null;
    const ca = (up ? 'Puja ' : 'Baixa ') + (m.five ? 'la bola de dalt' : m.k === 1 ? 'una bola de baix' : (m.k === 2 ? 'dues' : m.k) + ' boles de baix') + (place ? ', ' + place[0] : '');
    const en = 'Move ' + (m.five ? 'the top bead' : m.k + (m.k === 1 ? ' bottom bead' : ' bottom beads')) + (up ? ' up' : ' down') + (place ? ', ' + place[1] : '');
    return { value: [m.five ? 'f' : m.k, up ? 'u' : 'd', m.ten ? 't' : 'o'].join(''), say: [T(ca, en)], speaker: true,
      html: '<span class="abmv"><b class="abmv-ar">' + (up ? '⬆️' : '⬇️') + '</b><span class="abmv-b">' + V.beads(m.five ? 1 : m.k, m.five) + '</span>' + (cols > 1 ? '<small>' + U.esc(m.ten ? OM.Lt('desenes', 'tens') : OM.Lt('unitats', 'ones')) + '</small>' : '') + '</span>' };
  }

  /* ---------- Jocs ---------- */
  const M = {
    /** Quin número és? (d'aquí surten també sí o no, bombolles i completar amb el teclat, a variety.js) */
    read(c) {
      const v = c.v;
      return { kind: 'choice', layout: 'nums', say: [T('Quin número hi ha a l\'àbac?', 'What number is on the abacus?')], prompt: { html: pic(v, c.cols, 'big') },
        options: U.shuffle([v].concat(confusions(v, c.cols, nOpts(c.L) - 1))).map((x) => ({ value: x, html: num(x) })), answer: v, praise: [T('És el ' + v + '!', 'It is ' + v + '!')] };
    },
    find(c, forced) {
      const v = forced == null ? c.v : forced;
      return { kind: 'choice', mode: 'abfind', variant: 'ab-find', layout: 'grid', say: [T('Quin àbac té el número ' + v + '?', 'Which abacus shows ' + v + '?')], prompt: { html: '<div class="bigq">' + num(v) + '</div>' },
        options: U.shuffle([v].concat(confusions(v, c.cols, nOpts(c.L) - 1))).map((x) => ({ value: x, html: pic(x, c.cols, 'opt-ab') })), answer: v };
    },
    findzero(c) {
      return Object.assign(M.find(c, 0), { say: [T('Quin àbac és a zero?', 'Which abacus is at zero?')], hint: [T('A zero, cap bola toca la barra.', 'At zero, no bead touches the bar.')] });
    },
    /** Troba l'àbac equivocat: tots porten un número a sota i un no és el que toca. */
    err(c) {
      const n = nOpts(c.L), vals = [];
      for (let t = 0; vals.length < n && t < 80; t++) { const x = c.num(); if (!vals.includes(x)) vals.push(x); }
      for (let x = 0; vals.length < n; x++) if (!vals.includes(x)) vals.push(x);
      const bad = U.rand(0, n - 1), shown = confusions(vals[bad], c.cols, 1)[0];
      return { kind: 'choice', mode: 'aberr', variant: 'ab-err', noVary: true, layout: 'grid', say: [T('Un àbac no té el número que diu. Quin és?', 'One abacus does not match its number. Which one?')], prompt: { html: '<div class="bigq">🔎</div>' },
        options: vals.map((x, i) => ({ value: 'o' + i, html: '<span class="abpair">' + pic(x, c.cols, 'opt-ab') + num(i === bad ? shown : x) + '</span>' })), answer: 'o' + bad,
        praise: [T('Aquest àbac té el ' + vals[bad] + ', no el ' + shown + '!', 'This abacus shows ' + vals[bad] + ', not ' + shown + '!')] };
    },
    set(c) {
      return { kind: 'abacus', mode: 'set', variant: 'ab-set', cols: c.cols, start: 0, answer: c.v, showVal: c.L <= 1, say: [T('Posa el número ' + c.v + ' a l\'àbac.', 'Show ' + c.v + ' on the abacus.')], prompt: { html: '<div class="bigq">' + num(c.v) + '</div>' }, praise: [T('Has fet el ' + c.v + '!', 'You made ' + c.v + '!')] };
    },
    clear(c) {
      const v = c.cols > 1 ? U.rand(11, 99) : U.rand(1, c.L <= 1 ? 4 : 9);
      return { kind: 'abacus', mode: 'clear', variant: 'ab-clear', cols: c.cols, start: v, answer: 0, showVal: c.L <= 1, say: [T('Posa l\'àbac a zero.', 'Set the abacus to zero.')], prompt: { html: '<div class="bigq">' + num(0) + '</div>' },
        hint: [T('Aparta de la barra totes les boles que la toquen.', 'Move every bead away from the bar.')], praise: [T('Àbac a zero!', 'The abacus is at zero!')] };
    },
    flash(c) {
      const v = c.o ? total(c.o) || c.o.a : c.v;
      return { kind: 'abacus', mode: 'flash', variant: 'ab-flash', cols: c.cols, start: 0, answer: v, showVal: false, say: [T('Mira bé l\'àbac i recorda\'l. Quan el tinguis al cap, prem el botó.', 'Look at the abacus and remember it. When you have it in your mind, press the button.')], prompt: { html: '' }, praise: [T('Quina memòria! Era el ' + v + '.', 'Great memory! It was ' + v + '.')] };
    },
    op(c) {
      const o = c.o, r = total(o);
      const put = c.L >= 4 && r > 0;   // als nivells alts també s'ha de posar el primer número (si el resultat no és zero)
      return { kind: 'abacus', mode: 'op', variant: 'ab-op', cols: c.cols, start: put ? 0 : o.a, answer: r, showVal: c.L <= 1,
        say: [put ? T('Fes a l\'àbac ' + sayOp(o) + '. Comença posant el ' + o.a + '.', 'On the abacus, do ' + sayOp(o, true) + '. Start by showing ' + o.a + '.') : T('A l\'àbac ja hi ha el ' + o.a + '. Fes ' + sayOp(o) + '.', 'The abacus already shows ' + o.a + '. Do ' + sayOp(o, true) + '.')],
        prompt: { html: '<div class="bigq">' + num(exprTxt(o)) + '</div>' }, praise: [T(sayOp(o) + ' fan ' + r + '!', sayOp(o, true) + ' is ' + r + '!')] };
    },
    /** Quant farà? L'àbac mostra el primer número; la resta es pensa. */
    calc(c) {
      const o = c.o, r = total(o);
      return { kind: 'choice', layout: 'nums', say: [T('L\'àbac té el ' + o.a + '. Quant fan ' + sayOp(o) + '?', 'The abacus shows ' + o.a + '. What is ' + sayOp(o, true) + '?')], prompt: { html: '<div class="abcalc">' + pic(o.a, c.cols, 'big') + '<div class="bigq">' + num(exprTxt(o)) + '</div></div>' },
        options: U.shuffle([r].concat(confusions(r, c.cols, nOpts(c.L) - 1))).map((x) => ({ value: x, html: num(x) })), answer: r, praise: [T(sayOp(o) + ' fan ' + r + '!', sayOp(o, true) + ' is ' + r + '!')] };
    },
    /** Quin moviment toca ara? */
    move(c) {
      const two = c.cols > 1, five = c.L >= 2 && Math.random() < 0.4;
      let s, d, k;
      s = c.id === 'ab-add' ? '+' : c.id === 'ab-sub' ? '-' : U.pick(['+', '-']);
      const list = (s === '+' ? ADDS : SUBS).filter(([x, b]) => (five ? b === 5 : b <= 4) && x > 0);
      [d, k] = U.pick(list);
      const ten = two && Math.random() < 0.5, other = two ? U.rand(1, 9) : 0;
      const a = two ? (ten ? d * 10 + other : other * 10 + d) : d, b = ten ? k * 10 : k;
      const good = { s, five, k: five ? 5 : k, ten };
      const wrong = [{ s: s === '+' ? '-' : '+', five, k: good.k, ten }, five ? { s, five: false, k: U.rand(1, 4), ten } : { s, five: true, k: 5, ten }];
      if (two) wrong.unshift({ s, five, k: good.k, ten: !ten });
      if (!five) wrong.push({ s, five: false, k: k === 4 ? 3 : k + 1, ten });
      const opts = [good].concat(wrong.slice(0, nOpts(c.L) - 1)).map((m) => moveOpt(m, c.cols));
      const o = { a, ops: [[s, b]] };
      return { kind: 'choice', mode: 'abmove', variant: 'ab-move', noVary: true, layout: 'grid', say: [T('L\'àbac té el ' + a + '. Per fer ' + sayOp(o) + ', quin moviment toca?', 'The abacus shows ' + a + '. To do ' + sayOp(o, true) + ', which move is next?')],
        prompt: { html: '<div class="abcalc">' + pic(a, c.cols, 'big') + '<div class="bigq">' + num(exprTxt(o)) + '</div></div>' }, options: U.shuffle(opts), answer: opts[0].value, praise: opts[0].say };
    },
    /** Quin àbac té el resultat? */
    errop(c) {
      const o = c.o, r = total(o);
      return Object.assign(M.find(c, r), { say: [T('Quin àbac té el resultat de ' + sayOp(o) + '?', 'Which abacus shows ' + sayOp(o, true) + '?')], prompt: { html: '<div class="bigq">' + num(exprTxt(o)) + '</div>' }, praise: [T(sayOp(o) + ' fan ' + r + '!', sayOp(o, true) + ' is ' + r + '!')] });
    },
  };

  /** El tutor: el drac ho ensenya pas a pas i després li toca a l'infant (primer exercici de cada lliçó). */
  function tutor(cf, L, cols) {
    const t = cf.turn, steps = cf.steps();
    return { kind: 'abacus', mode: 'tutor', variant: 'ab-tutor', noVary: true, cols, start: t.start, answer: t.ans, showVal: true, steps, say: [T('Mira com es fa', 'Watch how it works')], prompt: { html: '' },
      turn: t.expr ? T('Ara tu! Fes ' + sayOp(t.expr) + '.', 'Your turn! Do ' + sayOp(t.expr, true) + '.') : T('Ara tu! Fes el ' + t.ans + '.', 'Your turn! Make ' + t.ans + '.'), turnTxt: t.expr ? exprTxt(t.expr) : String(t.ans) };
  }

  OM.gen.abac = function (ctx) {
    const id = CFG[ctx.unit.id] ? ctx.unit.id : 'ab-mix', cf = CFG[id], L = U.clamp(ctx.level || 1, 1, 5);
    let cols = cf.cols(L), ex;
    if (ctx.index === 0 && (ctx.session || 'lesson') === 'lesson') { cols = id === 'ab-zero' ? 1 : cols; ex = tutor(cf, L, cols); }
    else {
      // El joc menys fet de la partida (i, si n'hi ha uns quants, a l'atzar).
      const cnt = ctx.used._abModes || (ctx.used._abModes = {});
      const min = Math.min(...cf.modes.map((m) => cnt[m] || 0));
      const mode = U.pick(cf.modes.filter((m) => (cnt[m] || 0) === min));
      cnt[mode] = min + 1;
      const c = { id, L, cols, num: () => cf.n(L) };
      if (cf.op) c.o = fresh(ctx, () => makeOp(id, L), exprTxt); else c.v = fresh(ctx, () => { let v = c.num(); while ((mode === 'set' || mode === 'flash') && !v) v = c.num(); return v; }, String);   // l'àbac ja comença a zero
      ex = M[mode](c);
    }
    if (!ex.hint) ex.hint = [T(cf.tip[0], cf.tip[1])];
    return ex;
  };
  OM.gen.abac._test = { CFG, makeOp, total, canAdd, canSub };
})();
