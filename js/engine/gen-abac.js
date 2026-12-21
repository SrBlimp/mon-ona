/* Generador del món de l'àbac (v2.18; v2.19: amics del 5 i del 10, nombres grans, càlcul mental, multiplicar i dividir; v2.20: milers i decimals):
 * àbac japonès d'ús general (una bola de 5 a dalt i quatre d'1 a baix).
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
    if (MAKE[id]) return MAKE[id](L);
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
  const total = (o) => o.ops.reduce((v, [s, b]) => (s === '+' ? v + b : s === '×' ? v * b : s === '÷' ? v / b : v - b), o.a);
  const SYM = { '+': ' + ', '-': ' − ', '×': ' × ', '÷': ' ÷ ' };
  const WORD = { '+': [' més ', ' plus '], '-': [' menys ', ' minus '], '×': [' per ', ' times '], '÷': [' dividit per ', ' divided by '] };
  const exprTxt = (o) => o.a + o.ops.map(([s, b]) => SYM[s] + b).join('');
  const sayOp = (o, en) => o.a + o.ops.map(([s, b]) => WORD[s][en ? 1 : 0] + b).join('');

  /* ---------- v2.19: amics del 5 i del 10, nombres grans, càlcul mental, multiplicar i dividir ---------- */
  /** Com se suma o es resta b (1..9) a una columna que té d: 'direct', 'f5' (amic del 5), 'f10' (amic del 10) o 'both'
   *  (amic del 10 i, a dins, amic del 5), amb els moviments que es fan (parts: +5, −1...; ±10 és una bola de la columna de l'esquerra). */
  function tech(d, b, s) {
    const c = 10 - b;
    if (s === '+') {
      if (d + b <= 9) return canAdd(d, b) ? { t: 'direct', parts: [b] } : { t: 'f5', parts: [5, b - 5] };
      return canSub(d, c) ? { t: 'f10', parts: [10, -c] } : { t: 'both', parts: [10, -5, 5 - c] };
    }
    if (d >= b) return canSub(d, b) ? { t: 'direct', parts: [-b] } : { t: 'f5', parts: [-5, 5 - b] };
    return canAdd(d, c) ? { t: 'f10', parts: [-10, c] } : { t: 'both', parts: [-10, 5, c - 5] };
  }
  /** Tècniques que calen per fer a ± b a l'àbac, columna a columna d'esquerra a dreta (comptant les boles que es porten). */
  function kinds(a, b, s) {
    const out = new Set(); let v = a;
    const col = (p, n) => {
      const t = tech(Math.floor(v / p) % 10, n, s).t, sg = s === '+' ? 1 : -1;
      out.add(t);
      if (t === 'f10' || t === 'both') { col(p * 10, 1); v -= sg * (10 - n) * p; } else v += sg * n * p;
    };
    for (let p = 1000; p >= 1; p /= 10) { const n = Math.floor(b / p) % 10; if (n) col(p, n); }
    return out;
  }
  const hard = (a, b, s) => { const k = kinds(a, b, s); return k.has('f5') || k.has('f10') || k.has('both'); };
  /** Parelles (xifra, número) d'una columna que es fan amb la tècnica t. */
  const techOps = (s, t) => { const out = []; for (let d = 0; d <= 9; d++) for (let b = 1; b <= 9; b++) if (tech(d, b, s).t === t) out.push([d, b]); return out; };
  const F5 = { '+': techOps('+', 'f5'), '-': techOps('-', 'f5') }, F10 = { '+': techOps('+', 'f10'), '-': techOps('-', 'f10') }, BOTH = { '+': techOps('+', 'both'), '-': techOps('-', 'both') };
  /** Desena que deixa portar-ne una (o treure'n una) movent una sola bola. */
  const tensFor = (s, L) => U.pick((s === '+' ? [0, 1, 2, 3, 5, 6, 7, 8] : [1, 2, 3, 4, 6, 7, 8, 9]).filter((t) => L >= 3 || t <= (s === '+' ? 3 : 4)));
  function tries(make, ok, fb) { for (let i = 0; i < 200; i++) { const o = make(); if (ok(o)) return o; } return fb; }
  const inRange = (o, max) => { let v = o.a; return v >= 0 && v <= max && o.ops.every(([s, b]) => { v += s === '+' ? b : -b; return v >= 0 && v <= max; }); };
  const anyHard = (o) => { let v = o.a; return o.ops.some(([s, b]) => { const h = hard(v, b, s); v += s === '+' ? b : -b; return h; }); };
  const sign = (L) => (L >= 2 && Math.random() < 0.5 ? '-' : '+');

  const MAKE = {
    'ab-f5add': (L) => { const [d, b] = U.pick(F5['+']); return { a: (L >= 4 ? U.rand(1, 8) * 10 : 0) + d, ops: [['+', b]] }; },
    'ab-f5sub': (L) => { const [d, b] = U.pick(F5['-']); return { a: (L >= 4 ? U.rand(1, 8) * 10 : 0) + d, ops: [['-', b]] }; },
    'ab-f10add': (L) => { const [d, b] = U.pick(F10['+']); return { a: (L <= 1 ? 0 : tensFor('+', L)) * 10 + d, ops: [['+', b]] }; },
    'ab-f10sub': (L) => { const [d, b] = U.pick(F10['-']); return { a: (L <= 1 ? 1 : tensFor('-', L)) * 10 + d, ops: [['-', b]] }; },
    'ab-combo': (L) => { const s = sign(L), [d, b] = U.pick(BOTH[s]); return { a: (L <= 1 ? (s === '+' ? 0 : 1) : tensFor(s, L)) * 10 + d, ops: [[s, b]] }; },
    'ab-big2': (L) => tries(() => ({ a: U.rand(11, 88), ops: [[sign(L), U.rand(11, L <= 2 ? 29 : 78)]] }), (o) => inRange(o, 99) && anyHard(o), { a: 27, ops: [['+', 15]] }),
    'ab-big3': (L) => tries(() => ({ a: U.rand(101, 888), ops: [[sign(L), L <= 2 ? U.rand(11, 99) : U.rand(101, 788)]] }), (o) => inRange(o, 999) && anyHard(o), { a: 248, ops: [['+', 137]] }),
    'ab-long': (L) => { const n = L <= 2 ? 3 : L <= 4 ? 4 : 5;
      return tries(() => ({ a: U.rand(5, 40), ops: Array.from({ length: n }, () => [U.pick(['+', '+', '-']), U.rand(1, L >= 3 ? 19 : 9)]) }), (o) => inRange(o, 99) && anyHard(o) && total(o) !== o.a, { a: 8, ops: [['+', 7], ['-', 6], ['+', 14]].concat(n > 3 ? [['+', 9]] : [], n > 4 ? [['-', 5]] : []) }); },
    'ab-mind1': (L) => tries(() => ({ a: U.rand(1, L <= 2 ? 9 : 30), ops: [[sign(L), U.rand(1, 9)]] }), (o) => inRange(o, 99) && (L <= 1 || anyHard(o)), { a: 6, ops: [['+', 3]] }),
    'ab-mind2': (L) => tries(() => ({ a: U.rand(11, 80), ops: [[sign(L), U.rand(L <= 2 ? 10 : 11, L <= 2 ? 20 : 60)]].concat(L >= 5 ? [[sign(L), U.rand(2, 9)]] : []) }), (o) => inRange(o, 99) && (L <= 2 || anyHard(o)) && total(o) !== o.a, { a: 34, ops: [['+', 12]] }),
    'ab-mul': (L) => (L <= 2 ? { a: U.rand(2, 9), ops: [['×', U.rand(2, 5)]] } : L === 3 ? tries(() => ({ a: U.rand(11, 33), ops: [['×', U.rand(2, 4)]] }), (o) => total(o) <= 99, { a: 23, ops: [['×', 3]] }) : { a: U.rand(12, 49), ops: [['×', U.rand(3, 9)]] }),
    'ab-mul2': (L) => (L <= 2 ? { a: U.rand(21, 99), ops: [['×', U.rand(2, L <= 1 ? 5 : 9)]] } : L <= 4 ? { a: U.rand(111, 499), ops: [['×', U.rand(2, 9)]] } : { a: U.rand(12, 49), ops: [['×', U.rand(11, 29)]] }),
    'ab-decop': (L) => (L >= 4 ? tries(() => ({ a: U.rand(101, 888), ops: [[sign(L), U.rand(11, 99)]] }), (o) => inRange(o, 999) && total(o) > 0, { a: 125, ops: [['+', 34]] })
      : tries(() => ({ a: U.rand(11, 88), ops: [[sign(L), U.rand(11, 55)]] }), (o) => inRange(o, 99) && total(o) > 0 && (L > 1 || !anyHard(o)), { a: 25, ops: [['+', 13]] })),
    'ab-div': (L) => { const b = U.rand(2, L <= 1 ? 5 : 9), q = L <= 2 ? U.rand(2, 9) : L === 3 ? U.rand(11, Math.floor(99 / b)) : U.rand(11, Math.min(99, Math.floor(999 / b))); return { a: q * b, ops: [['÷', b]] }; },
  };
  /** Explica el truc d'un pas d'una columna: «Per sumar 4: suma 5 i treu 1.» (cadena buida si es fa movent boles sense cap truc). */
  const partCa = (x) => (x > 0 ? 'suma ' : 'treu ') + Math.abs(x), partEn = (x) => (x > 0 ? 'add ' : 'take away ') + Math.abs(x);
  const joinCa = (p) => p.map(partCa).join(p.length > 2 ? ', ' : ' i ').replace(/, ([^,]*)$/, ' i $1'), joinEn = (p) => p.map(partEn).join(p.length > 2 ? ', ' : ' and ').replace(/, ([^,]*)$/, ' and $1');
  function trick(o) {
    if (o.ops.length !== 1 || o.ops[0][1] > 9 || !'+-'.includes(o.ops[0][0])) return null;
    const [s, b] = o.ops[0], t = tech(o.a % 10, b, s);
    if (t.t === 'direct') return null;
    return { t, s, b, say: T('Per ' + (s === '+' ? 'sumar ' : 'restar ') + b + ': ' + joinCa(t.parts) + '.', 'To ' + (s === '+' ? 'add ' : 'take away ') + b + ': ' + joinEn(t.parts) + '.') };
  }
  const ruleHtml = (p) => '<span class="abrule">' + p.map((x) => '<b class="' + (x > 0 ? 'abr-up' : 'abr-dn') + '">' + (x > 0 ? '+' : '−') + Math.abs(x) + '</b>').join('') + '</span>';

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
      steps: () => [step(4, 'Amb les quatre boles de baix arribem al 4.', 'With the four beads below we get to 4.'), step(0, 'I per fer el 5? Tornem a zero.', 'And how do we make 5? Back to zero.'), step(5, 'Baixem la bola de dalt: ella sola val 5, com els cinc dits d\'una mà!', 'We move the top bead down: it is worth 5 all by itself, like the five fingers of one hand!')] },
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
    /* --- v2.19. Etapa 3: els amics del 5 --- */
    'ab-f5': { cols: () => 1, friend: 5, n: () => U.rand(1, 4), modes: ['pair', 'pairset', 'pairfind', 'pairerr', 'flash'], turn: { start: 0, ans: 3, say: ['Ara tu! Fes l\'amic del 2.', 'Your turn! Make the friend of 2.'], txt: '2 🤝 ?' },
      tip: ['Dos números són amics del 5 si junts fan 5: 1 i 4, 2 i 3.', 'Two numbers are friends of 5 when together they make 5: 1 and 4, 2 and 3.'],
      steps: () => [step(1, 'Aquest és l\'1.', 'This is 1.'), step(4, 'I aquest és el 4. 1 i 4 fan 5: són amics del 5.', 'And this is 4. 1 and 4 make 5: they are friends of 5.'), step(2, 'Ara el 2.', 'Now 2.'), step(3, 'I el 3. 2 i 3 també fan 5: són amics del 5.', 'And 3. 2 and 3 also make 5: they are friends of 5.')] },
    'ab-f5add': { cols: (L) => (L >= 4 ? 2 : 1), op: true, modes: ['op', 'rule', 'calc', 'errop', 'flash'], turn: { start: 4, ans: 7, expr: { a: 4, ops: [['+', 3]] } },
      tip: ['Si no hi ha prou boles de baix, suma 5 amb la bola de dalt i treu l\'amic del 5.', 'If there are not enough beads below, add 5 with the top bead and take away the friend of 5.'],
      steps: () => [step(3, 'Tenim 3 i hi sumem 4. Però a baix només queda una bola!', 'We have 3 and we add 4. But there is only one bead left below!'), step(8, 'Fem un truc: baixem la bola de dalt, que val 5. N\'hem sumat un de més.', 'Here is a trick: we move the top bead down, worth 5. That is one too many.'), step(7, 'Per això en traiem 1, l\'amic del 4. Sumar 4 és sumar 5 i treure 1. 7!', 'So we take away 1, the friend of 4. Adding 4 is adding 5 and taking away 1. 7!')] },
    'ab-f5sub': { cols: (L) => (L >= 4 ? 2 : 1), op: true, modes: ['op', 'rule', 'calc', 'errop', 'flash'], turn: { start: 6, ans: 3, expr: { a: 6, ops: [['-', 3]] } },
      tip: ['Si no hi ha prou boles de baix per treure, treu 5 amb la bola de dalt i suma l\'amic del 5.', 'If there are not enough beads below to take away, take away 5 with the top bead and add the friend of 5.'],
      steps: () => [step(5, 'Tenim 5 i en traiem 2. Però a baix no hi ha cap bola per treure!', 'We have 5 and we take away 2. But there is no bead below to take away!'), step(0, 'Fem un truc: pugem la bola de dalt. N\'hem tret 5, que són massa.', 'Here is a trick: we move the top bead up. We took away 5, which is too many.'), step(3, 'Per això en tornem 3, l\'amic del 2. Restar 2 és treure 5 i sumar 3. Queden 3!', 'So we give back 3, the friend of 2. Taking away 2 is taking away 5 and adding 3. 3 are left!')] },
    /* --- Etapa 4: els amics del 10 --- */
    'ab-f10': { cols: () => 1, friend: 10, n: () => U.rand(1, 9), modes: ['pair', 'pairset', 'pairfind', 'pairerr', 'flash'], turn: { start: 0, ans: 6, say: ['Ara tu! Fes l\'amic del 4.', 'Your turn! Make the friend of 4.'], txt: '4 🤝 ?' },
      tip: ['Dos números són amics del 10 si junts fan 10: 1 i 9, 2 i 8, 3 i 7, 4 i 6, 5 i 5.', 'Two numbers are friends of 10 when together they make 10: 1 and 9, 2 and 8, 3 and 7, 4 and 6, 5 and 5.'],
      steps: () => [step(1, 'Aquest és l\'1.', 'This is 1.'), step(9, 'I aquest és el 9. 1 i 9 fan 10: són amics del 10.', 'And this is 9. 1 and 9 make 10: they are friends of 10.'), step(3, 'Ara el 3.', 'Now 3.'), step(7, 'I el 7. 3 i 7 fan 10: són amics del 10.', 'And 7. 3 and 7 make 10: they are friends of 10.')] },
    'ab-f10add': { cols: () => 2, op: true, modes: ['op', 'rule', 'calc', 'errop', 'flash'], turn: { start: 8, ans: 15, expr: { a: 8, ops: [['+', 7]] } },
      tip: ['Si no hi cap a la columna, suma 10 amb una bola de l\'esquerra i treu l\'amic del 10.', 'If it does not fit in the column, add 10 with a bead on the left and take away the friend of 10.'],
      steps: () => [step(9, 'Tenim 9 i hi sumem 4. A la columna de les unitats no hi cap!', 'We have 9 and we add 4. It does not fit in the ones column!'), step(19, 'Fem un truc: pugem una bola de les desenes. Hem sumat 10, que són massa.', 'Here is a trick: we move up one bead in the tens. We added 10, which is too many.'), step(13, 'Per això en traiem 6, l\'amic del 4. Sumar 4 és sumar 10 i treure 6. 13!', 'So we take away 6, the friend of 4. Adding 4 is adding 10 and taking away 6. 13!')] },
    'ab-f10sub': { cols: () => 2, op: true, modes: ['op', 'rule', 'calc', 'errop', 'flash'], turn: { start: 12, ans: 9, expr: { a: 12, ops: [['-', 3]] } },
      tip: ['Si no hi ha prou unitats, treu 10 amb una bola de l\'esquerra i suma l\'amic del 10.', 'If there are not enough ones, take away 10 with a bead on the left and add the friend of 10.'],
      steps: () => [step(11, 'Tenim 11 i en traiem 4. A les unitats només n\'hi ha una!', 'We have 11 and we take away 4. There is only one in the ones!'), step(1, 'Fem un truc: baixem una bola de les desenes. N\'hem tret 10, que són massa.', 'Here is a trick: we move down one bead in the tens. We took away 10, which is too many.'), step(7, 'Per això en tornem 6, l\'amic del 4. Restar 4 és treure 10 i sumar 6. Queden 7!', 'So we give back 6, the friend of 4. Taking away 4 is taking away 10 and adding 6. 7 are left!')] },
    'ab-combo': { cols: () => 2, op: true, modes: ['op', 'rule', 'calc', 'errop', 'flash'], turn: { start: 5, ans: 12, expr: { a: 5, ops: [['+', 7]] } },
      tip: ['De vegades calen els dos amics: primer el del 10 i, per moure les unitats, el del 5.', 'Sometimes you need both friends: first the friend of 10 and, to move the ones, the friend of 5.'],
      steps: () => [step(6, 'Tenim 6 i hi sumem 6. No hi cap: sumarem 10 i traurem 4.', 'We have 6 and we add 6. It does not fit: we will add 10 and take away 4.'), step(16, 'Pugem una bola de les desenes: 10 més.', 'We move up one bead in the tens: 10 more.'), step(11, 'Ara hem de treure 4, però a baix només hi ha una bola. Traiem 5 amb la bola de dalt...', 'Now we must take away 4, but there is only one bead below. We take away 5 with the top bead...'), step(12, '...i en tornem 1. 6 i 6 fan 12!', '...and give back 1. 6 and 6 make 12!')] },
    /* --- Etapa 5: nombres grans --- */
    'ab-hund': { cols: () => 3, n: (L) => (L <= 1 ? U.rand(1, 9) * 100 + U.pick([0, 0, U.rand(1, 4) * 10]) : L === 2 ? U.rand(100, 555) : U.rand(100, 999)), modes: ['read', 'set', 'find', 'flash', 'err'], turn: { start: 0, ans: 213 },
      tip: ['D\'esquerra a dreta: centenes, desenes i unitats.', 'From left to right: hundreds, tens and ones.'],
      steps: () => [step(4, 'La columna de la dreta, les unitats: 4.', 'The right column, the ones: 4.'), step(34, 'La del mig, les desenes: 3 desenes són 30.', 'The middle one, the tens: 3 tens are 30.'), step(134, 'I a l\'esquerra, les centenes: cada bola de baix val 100. 134!', 'And on the left, the hundreds: each bead below is worth 100. 134!')] },
    'ab-big2': { cols: () => 2, op: true, modes: ['op', 'calc', 'errop', 'mental', 'flash'], turn: { start: 26, ans: 41, expr: { a: 26, ops: [['+', 15]] } },
      tip: ['Primer les desenes i després les unitats. Si no hi cap, fes servir els amics.', 'Tens first, then ones. If it does not fit, use the friends.'],
      steps: () => [step(38, 'Tenim 38 i hi sumem 24.', 'We have 38 and we add 24.'), step(58, 'Primer les desenes: 2 desenes més.', 'Tens first: 2 more tens.'), step(68, 'Ara les unitats: 4 més no hi caben. Sumem 10...', 'Now the ones: 4 more do not fit. We add 10...'), step(62, '...i traiem 6, l\'amic del 4. 62!', '...and take away 6, the friend of 4. 62!')] },
    'ab-big3': { cols: () => 3, op: true, modes: ['op', 'calc', 'errop', 'mental', 'flash'], turn: { start: 152, ans: 275, expr: { a: 152, ops: [['+', 123]] } },
      tip: ['Sempre d\'esquerra a dreta: centenes, desenes i unitats.', 'Always from left to right: hundreds, tens and ones.'],
      steps: () => [step(247, 'Tenim 247 i hi sumem 135.', 'We have 247 and we add 135.'), step(347, 'Primer les centenes: una més.', 'Hundreds first: one more.'), step(377, 'Després les desenes: tres més.', 'Then the tens: three more.'), step(387, 'I les unitats: 5 més no hi caben. Sumem 10...', 'And the ones: 5 more do not fit. We add 10...'), step(382, '...i traiem 5. 382!', '...and take away 5. 382!')] },
    'ab-long': { cols: () => 2, op: true, modes: ['op', 'calc', 'errop', 'mental', 'flash'], turn: { start: 6, ans: 17, expr: { a: 6, ops: [['+', 7], ['+', 4]] } },
      tip: ['Fes cada pas sense tornar a zero. L\'àbac recorda el número per tu.', 'Do each step without going back to zero. The abacus remembers the number for you.'],
      steps: () => [step(8, 'Comencem amb 8.', 'We start with 8.'), step(15, 'Més 7: sumem 10 i traiem 3. 15.', 'Plus 7: we add 10 and take away 3. 15.'), step(11, 'Menys 4: traiem 5 i tornem 1. 11.', 'Minus 4: we take away 5 and give back 1. 11.'), step(23, 'Més 12: una desena i dues unitats. 23!', 'Plus 12: one ten and two ones. 23!')] },
    /* --- Etapa 6: l'àbac al cap --- */
    'ab-see': { cols: (L) => (L <= 2 ? 2 : 3), n: (L) => (L <= 1 ? U.rand(1, 4) * 10 + U.rand(0, 4) : L === 2 ? U.rand(10, 99) : L === 3 ? U.rand(100, 555) : U.rand(100, 999)), modes: ['flash', 'find', 'read', 'err', 'set'], turn: { start: 0, ans: 27 },
      tip: ['Fes una foto de l\'àbac amb els ulls: mira quines boles toquen la barra.', 'Take a picture of the abacus with your eyes: look at which beads touch the bar.'],
      steps: () => [step(27, 'Mira bé aquest àbac: 2 desenes i 7 unitats.', 'Look carefully at this abacus: 2 tens and 7 ones.'), step(0, 'Ara tanca els ulls. El veus, al teu cap?', 'Now close your eyes. Can you see it in your mind?'), step(27, 'Era així! Els qui en saben molt calculen amb l\'àbac que tenen al cap.', 'It was like this! Experts calculate with the abacus they have in their mind.')] },
    'ab-mind1': { cols: () => 2, op: true, modes: ['mental', 'calc', 'errop', 'op', 'flash'], turn: { start: 0, ans: 9, say: ['Ara tu! Pensa 6 més 3 i posa el resultat a l\'àbac.', 'Your turn! Think 6 plus 3 and show the answer on the abacus.'], txt: '6 + 3' },
      tip: ['Imagina l\'àbac i mou les boles amb el pensament.', 'Imagine the abacus and move the beads in your mind.'],
      steps: () => [step(4, 'Imagina un àbac amb el 4.', 'Imagine an abacus showing 4.'), step(9, 'Hi sumem 5: baixa la bola de dalt. Al teu cap ara hi ha el 9.', 'We add 5: the top bead comes down. In your mind there is 9 now.'), step(7, 'En traiem 2: dues boles de baix se\'n van. Queden 7!', 'We take away 2: two beads below move away. 7 are left!')] },
    'ab-mind2': { cols: () => 2, op: true, modes: ['mental', 'calc', 'errop', 'op', 'flash'], turn: { start: 0, ans: 46, say: ['Ara tu! Pensa 34 més 12 i posa el resultat a l\'àbac.', 'Your turn! Think 34 plus 12 and show the answer on the abacus.'], txt: '34 + 12' },
      tip: ['Al cap, igual que a l\'àbac: primer les desenes i després les unitats.', 'In your mind, just like on the abacus: tens first, then ones.'],
      steps: () => [step(25, 'Imagina el 25. Hi sumarem 13.', 'Imagine 25. We will add 13.'), step(35, 'Primer la desena: 35.', 'The ten first: 35.'), step(38, 'Després les tres unitats: 38!', 'Then the three ones: 38!')] },
    /* --- Etapa 7: multiplicar i dividir --- */
    'ab-mul': { cols: (L) => (L >= 4 ? 3 : 2), op: true, modes: ['op', 'mental', 'calc', 'errop', 'flash'], turn: { start: 0, ans: 48, say: ['Ara tu! Fes 12 per 4 i posa el resultat a l\'àbac.', 'Your turn! Do 12 times 4 and show the answer on the abacus.'], txt: '12 × 4' },
      tip: ['Multiplica a trossos: primer les desenes i després les unitats, i ves-ho sumant a l\'àbac.', 'Multiply in parts: tens first, then ones, adding each part on the abacus.'],
      steps: () => [step(0, 'Fem 23 per 3, a trossos.', 'Let us do 23 times 3, in parts.'), step(60, 'Primer les desenes: 3 per 2 fan 6. Posem 6 desenes.', 'Tens first: 3 times 2 is 6. We show 6 tens.'), step(69, 'Després les unitats: 3 per 3 fan 9. 23 per 3 fan 69!', 'Then the ones: 3 times 3 is 9. 23 times 3 is 69!')] },
    'ab-mul2': { cols: (L) => (L <= 2 ? 3 : 4), op: true, modes: ['op', 'mental', 'calc', 'errop', 'flash'], turn: { start: 0, ans: 108, say: ['Ara tu! Fes 27 per 4 i posa el resultat a l\'àbac.', 'Your turn! Do 27 times 4 and show the answer on the abacus.'], txt: '27 × 4' },
      tip: ['Cada tros se suma a l\'àbac. Si no hi cap, fes servir els amics.', 'Each part is added on the abacus. If it does not fit, use the friends.'],
      steps: () => [step(0, 'Fem 46 per 3.', 'Let us do 46 times 3.'), step(120, 'Les desenes: 3 per 4 fan 12. Són 12 desenes: 120.', 'The tens: 3 times 4 is 12. That is 12 tens: 120.'), step(138, 'Les unitats: 3 per 6 fan 18. Hi sumem 18. 138!', 'The ones: 3 times 6 is 18. We add 18. 138!')] },
    'ab-div': { cols: (L) => (L >= 4 ? 3 : 2), op: true, modes: ['op', 'mental', 'calc', 'errop', 'flash'], turn: { start: 48, ans: 12, expr: { a: 48, ops: [['÷', 4]] } },
      tip: ['Reparteix d\'esquerra a dreta: primer les desenes i després les unitats.', 'Share from left to right: tens first, then ones.'],
      steps: () => [step(84, 'Tenim 84 i ho repartim entre 4.', 'We have 84 and we share it among 4.'), step(24, '8 desenes entre 4: 2 desenes per a cadascú.', '8 tens among 4: 2 tens each.'), step(21, '4 unitats entre 4: 1 per a cadascú. 84 entre 4 fan 21!', '4 ones among 4: 1 each. 84 divided by 4 is 21!')] },
    /* --- v2.20: milers i decimals --- */
    'ab-thou': { cols: () => 4, n: (L) => (L <= 1 ? U.rand(1, 9) * 1000 + U.pick([0, 0, U.rand(1, 4) * 100]) : L === 2 ? U.rand(1000, 5555) : U.rand(1000, 9999)), modes: ['read', 'set', 'find', 'flash', 'err'], turn: { start: 0, ans: 2130 },
      tip: ['D\'esquerra a dreta: milers, centenes, desenes i unitats.', 'From left to right: thousands, hundreds, tens and ones.'],
      steps: () => [step(5, 'Les unitats: 5.', 'The ones: 5.'), step(45, 'Les desenes: 4 desenes són 40.', 'The tens: 4 tens are 40.'), step(345, 'Les centenes: 3 centenes són 300.', 'The hundreds: 3 hundreds are 300.'), step(1345, 'I la quarta columna són els milers: cada bola de baix val mil. Mil tres-cents quaranta-cinc!', 'And the fourth column is the thousands: each bead below is worth one thousand. One thousand three hundred forty-five!')] },
    'ab-dec': { cols: (L) => (L >= 3 ? 3 : 2), dec: 1, n: (L) => (L <= 1 ? U.rand(1, 4) * 10 + U.rand(1, 4) : L === 2 ? U.rand(1, 9) * 10 + U.rand(1, 9) : U.rand(10, 99) * 10 + U.rand(1, 9)), modes: ['decread', 'decset', 'decfind', 'decflash'],
      turn: { start: 0, ans: 25, say: ['Ara tu! Fes el 2,5.', 'Your turn! Make 2.5.'], txt: ['2,5', '2.5'] },
      tip: ['El punt de la barra marca la coma: a la seva dreta hi ha les dècimes.', 'The dot on the bar marks the decimal point: the tenths are on its right.'],
      steps: () => [step(3, 'Mira el punt de la barra: marca la coma. La columna de la dreta ara és la de les dècimes: 0,3.', 'Look at the dot on the bar: it marks the decimal point. The right column is now for tenths: 0.3.'), step(23, 'A l\'esquerra del punt hi ha les unitats: 2. Tenim 2,3.', 'To the left of the dot are the ones: 2. We have 2.3.'), step(28, 'Cinc dècimes més: 2,8!', 'Five more tenths: 2.8!')] },
    'ab-decop': { cols: (L) => (L >= 4 ? 3 : 2), dec: 1, op: true, modes: ['decop', 'deccalc', 'decresult', 'decmental', 'decflash'],
      turn: { start: 12, ans: 36, say: ['Ara tu! Fes 1,2 més 2,4.', 'Your turn! Do 1.2 plus 2.4.'], txt: ['1,2 + 2,4', '1.2 + 2.4'] },
      tip: ['Igual que amb els nombres sencers: primer les unitats i després les dècimes.', 'Just like whole numbers: ones first, then tenths.'],
      steps: () => [step(25, 'Tenim 2,5 i hi sumem 1,3.', 'We have 2.5 and we add 1.3.'), step(35, 'Primer les unitats: una més. 3,5.', 'Ones first: one more. 3.5.'), step(38, 'Després les dècimes: tres més. 3,8!', 'Then the tenths: three more. 3.8!')] },
  };
  // v2.20: parades on cada bola porta escrit el que val (i, amb una sola columna, hi ha el comptador de rodones).
  const EARLY = ['ab-zero', 'ab-one', 'ab-five', 'ab-nine', 'ab-mix', 'ab-tens', 'ab-hund'];

  /* ---------- Opcions ---------- */
  /** Números que es poden confondre amb v en un àbac (una bola de més o de menys, la bola de 5, les xifres girades). */
  function confusions(v, cols, n) {
    const max = Math.pow(10, cols) - 1;
    let c = [v + 1, v - 1, v + 5, v - 5, Math.floor(v / 5) + (v % 5)];
    if (cols > 1) c = c.concat([v + 10, v - 10, v + 50, v - 50, v - (v % 100) + (v % 10) * 10 + Math.floor((v % 100) / 10)]);
    for (let q = 100; q <= max; q *= 10) c = c.concat([v + q, v - q, v + 5 * q, v - 5 * q]);   // v2.19: tres columnes o més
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
      const s0 = o.ops[0][0], k = trick(o);
      if (s0 === '×' || s0 === '÷') {   // v2.19: el resultat es fa a l'àbac (multiplicar, des de zero; dividir, a partir del número que es reparteix)
        return { kind: 'abacus', mode: 'op', variant: 'ab-op', cols: c.cols, start: s0 === '×' ? 0 : o.a, answer: r, showVal: c.L <= 1,
          say: [s0 === '×' ? T('Fes ' + sayOp(o) + ' i posa el resultat a l\'àbac.', 'Do ' + sayOp(o, true) + ' and show the answer on the abacus.') : T('A l\'àbac hi ha el ' + o.a + '. Reparteix-lo entre ' + o.ops[0][1] + ' i deixa-hi el resultat.', 'The abacus shows ' + o.a + '. Share it among ' + o.ops[0][1] + ' and leave the answer on it.')],
          prompt: { html: '<div class="bigq">' + num(exprTxt(o)) + '</div>' }, praise: [T(sayOp(o) + ' fan ' + r + '!', sayOp(o, true) + ' is ' + r + '!')] };
      }
      const put = c.L >= 4 && r > 0;   // als nivells alts també s'ha de posar el primer número (si el resultat no és zero)
      return { kind: 'abacus', mode: 'op', variant: 'ab-op', cols: c.cols, start: put ? 0 : o.a, answer: r, showVal: c.L <= 1, hint: k ? [k.say] : undefined,
        say: [put ? T('Fes a l\'àbac ' + sayOp(o) + '. Comença posant el ' + o.a + '.', 'On the abacus, do ' + sayOp(o, true) + '. Start by showing ' + o.a + '.') : T('A l\'àbac ja hi ha el ' + o.a + '. Fes ' + sayOp(o) + '.', 'The abacus already shows ' + o.a + '. Do ' + sayOp(o, true) + '.')],
        prompt: { html: '<div class="bigq">' + num(exprTxt(o)) + '</div>' }, praise: [T(sayOp(o) + ' fan ' + r + '!', sayOp(o, true) + ' is ' + r + '!')] };
    },
    /** Quant farà? L'àbac mostra el primer número; la resta es pensa. */
    calc(c) {
      const o = c.o, r = total(o);
      return { kind: 'choice', layout: 'nums', say: [T('L\'àbac té el ' + o.a + '. Quant fan ' + sayOp(o) + '?', 'The abacus shows ' + o.a + '. What is ' + sayOp(o, true) + '?')], prompt: { html: '<div class="abcalc">' + pic(o.a, c.cols, 'big') + '<div class="bigq">' + num(exprTxt(o)) + '</div></div>' },
        options: U.shuffle([r].concat(confusions(r, c.cols, nOpts(c.L) - 1))).map((x) => ({ value: x, html: num(x) })), answer: r, hint: trick(o) ? [trick(o).say] : undefined, praise: [T(sayOp(o) + ' fan ' + r + '!', sayOp(o, true) + ' is ' + r + '!')] };
    },
    /* --- v2.19 --- */
    /** Amics del 5 o del 10: quin número falta per arribar-hi? */
    pair(c) {
      const n = c.friend, a = c.v, f = n - a, pool = U.shuffle(Array.from({ length: n + 1 }, (_, i) => i).filter((x) => x !== f)).slice(0, nOpts(c.L) - 1);
      return { kind: 'choice', mode: 'abpair', variant: 'ab-pair', layout: 'nums', say: [T('Quin número és l\'amic del ' + n + ' del ' + a + '? Junts han de fer ' + n + '.', 'Which number is the friend of ' + n + ' for ' + a + '? Together they must make ' + n + '.')],
        prompt: { html: '<div class="abfriend"><div class="abfr n' + n + '">' + Array.from({ length: n }, (_, i) => '<i class="' + (i < a ? 'on' : '') + '"></i>').join('') + '</div><div class="bigq">' + num(a + ' + ? = ' + n) + '</div></div>' },
        options: U.shuffle([f].concat(pool)).map((x) => ({ value: x, html: num(x) })), answer: f,
        hint: [T('Compta les rodones buides: són les que falten per fer ' + n + '.', 'Count the empty circles: they are what is missing to make ' + n + '.')], praise: [T(a + ' i ' + f + ' fan ' + n + ': són amics del ' + n + '!', a + ' and ' + f + ' make ' + n + ': they are friends of ' + n + '!')] };
    },
    pairset(c) {
      const n = c.friend, a = c.v, f = n - a;
      return { kind: 'abacus', mode: 'set', variant: 'ab-set', cols: c.cols, start: 0, answer: f, showVal: c.L <= 1, say: [T('Posa a l\'àbac l\'amic del ' + n + ' del ' + a + '.', 'Show the friend of ' + n + ' for ' + a + ' on the abacus.')],
        prompt: { html: '<div class="bigq">' + num(a) + ' 🤝 ' + num('?') + '</div>' }, praise: [T(a + ' i ' + f + ' fan ' + n + '!', a + ' and ' + f + ' make ' + n + '!')] };
    },
    pairfind(c) {
      const n = c.friend, a = c.v, f = n - a;
      return Object.assign(M.find(c, f), { say: [T('Quin àbac té l\'amic del ' + n + ' del ' + a + '?', 'Which abacus shows the friend of ' + n + ' for ' + a + '?')], prompt: { html: '<div class="bigq">' + num(a) + ' 🤝 ' + num('?') + '</div>' }, praise: [T(a + ' i ' + f + ' fan ' + n + '!', a + ' and ' + f + ' make ' + n + '!')] });
    },
    /** Troba la parella que no és d'amics. */
    pairerr(c) {
      const n = c.friend, k = Math.min(nOpts(c.L), n - 1), xs = U.shuffle(Array.from({ length: n - 1 }, (_, i) => i + 1)).slice(0, k), bad = U.rand(0, k - 1);
      const wrong = (x) => U.pick([n - x - 1, n - x + 1].filter((y) => y >= 1 && y <= n - 1));
      return { kind: 'choice', mode: 'abpairerr', variant: 'ab-pairerr', noVary: true, layout: 'grid', say: [T('Una parella no fa ' + n + '. Quina és?', 'One pair does not make ' + n + '. Which one?')], prompt: { html: '<div class="bigq">' + num(n) + ' 🔎</div>' },
        options: xs.map((x, i) => ({ value: 'o' + i, html: '<span class="abfriends">' + num(x) + ' 🤝 ' + num(i === bad ? wrong(x) : n - x) + '</span>' })), answer: 'o' + bad,
        praise: [T('L\'amic del ' + n + ' del ' + xs[bad] + ' és el ' + (n - xs[bad]) + '.', 'The friend of ' + n + ' for ' + xs[bad] + ' is ' + (n - xs[bad]) + '.')] };
    },
    /** Quin truc toca? (amic del 5, amic del 10 o tots dos) */
    rule(c) {
      const o = c.o, k = trick(o);
      if (!k) return M.calc(c);
      const sg = k.s === '+' ? 1 : -1, b = k.b, good = k.t.parts, seen = new Set([good.join('_')]), wrong = [];
      // Amb els dos amics alhora (tres moviments), les altres opcions també en tenen tres: així no s'endevina pel nombre de moviments.
      const q = Math.abs(good[good.length - 1]), base = good.length === 3 ? [[10, -5, q + 1], [10, -5, q - 1], [10, -5, -q], [10, 5, -q], [5, -10, q]] : [[5, -(5 - b + 1)], [5, -(5 - b - 1)], [10, -(10 - b + 1)], [10, -(10 - b - 1)], [5, 5 - b], [10, 10 - b], [5, -(10 - b)], [10, -(5 - b)]];
      U.shuffle(base.map((p) => p.map((x) => x * sg)))
        .forEach((p) => { const key = p.join('_'); if (p.every((x) => x !== 0 && Math.abs(x) <= 10) && (p.length === 3 || Math.abs(p[1]) <= 9) && p.reduce((x, y) => x + y, 0) !== sg * b && !seen.has(key) && wrong.length < nOpts(c.L) - 1) { seen.add(key); wrong.push(p); } });
      const opt = (p) => ({ value: p.join('_'), say: [T(joinCa(p), joinEn(p))], speaker: true, html: ruleHtml(p) });
      return { kind: 'choice', mode: 'abrule', variant: 'ab-rule', noVary: true, layout: 'grid', say: [T('L\'àbac té el ' + o.a + '. Per fer ' + sayOp(o) + ' no n\'hi ha prou amb moure boles. Quin truc toca?', 'The abacus shows ' + o.a + '. To do ' + sayOp(o, true) + ', moving beads is not enough. Which trick is next?')],
        prompt: { html: '<div class="abcalc">' + pic(o.a, c.cols, 'big') + '<div class="bigq">' + num(exprTxt(o)) + '</div></div>' }, options: U.shuffle([good].concat(wrong)).map(opt), answer: good.join('_'), hint: [k.say], praise: [k.say] };
    },
    /** Càlcul mental: només l'operació, sense cap àbac a la vista. */
    mental(c) {
      const o = c.o, r = total(o);
      return { kind: 'choice', mode: 'abmind', variant: 'ab-mind', layout: 'nums', say: [T('Imagina l\'àbac al teu cap. Quant fan ' + sayOp(o) + '?', 'Imagine the abacus in your mind. What is ' + sayOp(o, true) + '?')], prompt: { html: '<div class="bigq">🧠 ' + num(exprTxt(o)) + '</div>' },
        options: U.shuffle([r].concat(confusions(r, Math.max(c.cols, String(r).length), nOpts(c.L) - 1))).map((x) => ({ value: x, html: num(x) })), answer: r, praise: [T(sayOp(o) + ' fan ' + r + '!', sayOp(o, true) + ' is ' + r + '!')] };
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


  /* ---------- v2.20: decimals (una xifra decimal). Els valors es guarden multiplicats per 10: 35 és el 3,5. ---------- */
  const dfm = (x, en) => { const s = String(x).padStart(2, '0'); return s.slice(0, -1) + (en ? '.' : ',') + s.slice(-1); };
  const dnum = (x) => num(dfm(x, OM.isEn()));
  const dpic = (n, cols, cls) => V.abacus(n, { cols, cls, dec: 1 });
  const dexpr = (o, en) => dfm(o.a, en) + o.ops.map(([s, b]) => SYM[s] + dfm(b, en)).join('');
  const dsay = (o, en) => dfm(o.a, en) + o.ops.map(([s, b]) => WORD[s][en ? 1 : 0] + dfm(b, en)).join('');
  const dopts = (r, c) => U.shuffle([r].concat(confusions(r, c.cols, nOpts(c.L) - 1))).map((x) => ({ value: x, html: dnum(x) }));
  const DEC = {
    decread(c) {
      const v = c.v;
      return { kind: 'choice', mode: 'abdec', variant: 'ab-decread', noVary: true, layout: 'nums', say: [T('Quin número hi ha a l\'àbac? El punt de la barra marca la coma.', 'What number is on the abacus? The dot on the bar marks the decimal point.')],
        prompt: { html: dpic(v, c.cols, 'big') }, options: dopts(v, c), answer: v, praise: [T('És el ' + dfm(v) + '!', 'It is ' + dfm(v, true) + '!')] };
    },
    decset(c) {
      const v = c.v;
      return { kind: 'abacus', mode: 'set', variant: 'ab-set', cols: c.cols, dec: 1, start: 0, answer: v, showVal: c.L <= 1, say: [T('Posa el número ' + dfm(v) + ' a l\'àbac.', 'Show ' + dfm(v, true) + ' on the abacus.')],
        prompt: { html: '<div class="bigq">' + dnum(v) + '</div>' }, praise: [T('Has fet el ' + dfm(v) + '!', 'You made ' + dfm(v, true) + '!')] };
    },
    decfind(c, forced) {
      const v = forced == null ? c.v : forced;
      return { kind: 'choice', mode: 'abfind', variant: 'ab-find', layout: 'grid', say: [T('Quin àbac té el número ' + dfm(v) + '?', 'Which abacus shows ' + dfm(v, true) + '?')], prompt: { html: '<div class="bigq">' + dnum(v) + '</div>' },
        options: U.shuffle([v].concat(confusions(v, c.cols, nOpts(c.L) - 1))).map((x) => ({ value: x, html: dpic(x, c.cols, 'opt-ab') })), answer: v };
    },
    decflash(c) {
      const v = c.o ? total(c.o) || c.o.a : c.v;
      return Object.assign(M.flash(c), { dec: 1, praise: [T('Quina memòria! Era el ' + dfm(v) + '.', 'Great memory! It was ' + dfm(v, true) + '.')] });
    },
    decop(c) {
      const o = c.o, r = total(o);
      return { kind: 'abacus', mode: 'op', variant: 'ab-op', cols: c.cols, dec: 1, start: o.a, answer: r, showVal: c.L <= 1,
        say: [T('A l\'àbac ja hi ha el ' + dfm(o.a) + '. Fes ' + dsay(o) + '.', 'The abacus already shows ' + dfm(o.a, true) + '. Do ' + dsay(o, true) + '.')],
        prompt: { html: '<div class="bigq">' + num(dexpr(o, OM.isEn())) + '</div>' }, praise: [T(dsay(o) + ' fan ' + dfm(r) + '!', dsay(o, true) + ' is ' + dfm(r, true) + '!')] };
    },
    deccalc(c) {
      const o = c.o, r = total(o);
      return { kind: 'choice', mode: 'abdec2', variant: 'ab-deccalc', noVary: true, layout: 'nums', say: [T('L\'àbac té el ' + dfm(o.a) + '. Quant fan ' + dsay(o) + '?', 'The abacus shows ' + dfm(o.a, true) + '. What is ' + dsay(o, true) + '?')],
        prompt: { html: '<div class="abcalc">' + dpic(o.a, c.cols, 'big') + '<div class="bigq">' + num(dexpr(o, OM.isEn())) + '</div></div>' }, options: dopts(r, c), answer: r, praise: [T(dsay(o) + ' fan ' + dfm(r) + '!', dsay(o, true) + ' is ' + dfm(r, true) + '!')] };
    },
    decresult(c) {
      const o = c.o, r = total(o);
      return Object.assign(DEC.decfind(c, r), { say: [T('Quin àbac té el resultat de ' + dsay(o) + '?', 'Which abacus shows ' + dsay(o, true) + '?')], prompt: { html: '<div class="bigq">' + num(dexpr(o, OM.isEn())) + '</div>' }, praise: [T(dsay(o) + ' fan ' + dfm(r) + '!', dsay(o, true) + ' is ' + dfm(r, true) + '!')] });
    },
    decmental(c) {
      const o = c.o, r = total(o);
      return { kind: 'choice', mode: 'abmind', variant: 'ab-mind', noVary: true, layout: 'nums', say: [T('Imagina l\'àbac al teu cap. Quant fan ' + dsay(o) + '?', 'Imagine the abacus in your mind. What is ' + dsay(o, true) + '?')], prompt: { html: '<div class="bigq">🧠 ' + num(dexpr(o, OM.isEn())) + '</div>' },
        options: dopts(r, c), answer: r, praise: [T(dsay(o) + ' fan ' + dfm(r) + '!', dsay(o, true) + ' is ' + dfm(r, true) + '!')] };
    },
  };
  Object.assign(M, DEC);

  /** El tutor: el drac ho ensenya pas a pas i després li toca a l'infant (primer exercici de cada lliçó). */
  function tutor(cf, L, cols) {
    const t = cf.turn, steps = cf.steps();
    return { kind: 'abacus', mode: 'tutor', variant: 'ab-tutor', noVary: true, cols, dec: cf.dec, start: t.start, answer: t.ans, showVal: true, steps, say: [T('Mira com es fa', 'Watch how it works')], prompt: { html: '' },
      turn: t.say ? T(t.say[0], t.say[1]) : t.expr ? T('Ara tu! Fes ' + sayOp(t.expr) + '.', 'Your turn! Do ' + sayOp(t.expr, true) + '.') : T('Ara tu! Fes el ' + t.ans + '.', 'Your turn! Make ' + t.ans + '.'), turnTxt: Array.isArray(t.txt) ? OM.Lt(t.txt[0], t.txt[1]) : t.txt || (t.expr ? exprTxt(t.expr) : String(t.ans)) };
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
      const c = { id, L, cols, num: () => cf.n(L), friend: cf.friend };
      if (cf.op) c.o = fresh(ctx, () => makeOp(id, L), exprTxt); else c.v = fresh(ctx, () => { let v = c.num(); while ((mode === 'set' || mode === 'flash') && !v) v = c.num(); return v; }, String);   // l'àbac ja comença a zero
      ex = M[mode](c);
    }
    if (!ex.hint) ex.hint = [T(cf.tip[0], cf.tip[1])];
    if (ex.kind === 'abacus' && ex.mode !== 'flash' && EARLY.includes(id) && (ex.mode === 'tutor' || L <= 2)) { ex.beadVals = true; ex.meter = ex.cols === 1 && (ex.mode === 'tutor' || L <= 1); }
    return ex;
  };
  OM.gen.abac._test = { CFG, makeOp, total, canAdd, canSub, tech, kinds };
})();
