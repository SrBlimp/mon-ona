/* Generadors de les parades de l'ampliació v2.11 (10 parades més per món a I4 i I5, 5 a la resta de cursos).
 * La majoria de parades noves són «bancs» de contingut (js/content/plus-*.js) que un sol generador, `px`, converteix en
 * exercicis segons el tipus del banc:
 *   pic   → pregunta parlada amb respostes en dibuix (per a infants que encara no llegeixen)
 *   quiz  → pregunta amb respostes escrites (primària)
 *   sort  → classificar targetes en 2–3 caixes
 *   order → ordenar vinyetes (seqüències)
 *   pairs → aparellar dues columnes
 * Tots són de tipus choice/sort/build/pairs, de manera que tenen laberints i bombolles automàticament (variety.js).
 * Els bancs fan servir textos bilingües [català, anglès]; el contingut que s'aprèn en anglès porta `en: true`.
 * També hi ha uns quants generadors procedurals (números, lletres) amb el prefix `px.`. */
(function () {
  'use strict';
  const OM = window.OM;
  const U = OM.util, V = OM.viz;
  const T = (c, e) => OM.L(c, e);
  const BANK = (name) => (OM.content.plus || {})[name];
  const G = {};

  /* ---------- Ajudes ---------- */
  function fresh(ctx, list, tag, keyOf) {
    const k = keyOf || ((x) => JSON.stringify(x).slice(0, 80));
    const f = list.filter((x) => !ctx.used.has(tag + ':' + k(x)));
    const it = U.pick(f.length ? f : list);
    ctx.used.add(tag + ':' + k(it));
    return it;
  }
  const nOpts = (L) => [2, 3, 3, 4, 4][L - 1];
  const lbl = (x) => OM.Lt(x[1], x[2]);
  /** Etiqueta escrita d'una tripleta segons el banc: paraula catalana fixa (b.wca), anglesa (b.en) o bilingüe. */
  const lblB = (x, b) => (b.wca ? OM.text.ca(x[1]) : b.en ? x[2] : lbl(x));
  const effect = (e, txt) => '<span class="effect"><span class="emo">' + e + '</span>' + (txt ? '<small>' + U.esc(txt) + '</small>' : '') + '</span>';
  const binLbl = (e, c, e2) => '<span class="bin-lbl"><span class="emo">' + e + '</span><b>' + U.esc(OM.Lt(c, e2)) + '</b></span>';
  const word = (s, size) => '<span class="letter syl" style="font-size:' + (size || 'clamp(17px, 2.2vw, 26px)') + ';text-transform:none">' + U.esc(s) + '</span>';
  const sent = (s, size) => '<div class="readword" style="font-size:' + (size || 'clamp(18px, 2.4vw, 28px)') + ';max-width:min(900px, 92vw);line-height:1.35;text-transform:none">' + U.esc(s) + '</div>';
  const big = (e) => (e ? '<div class="bigq"><span class="emo" aria-hidden="true" style="font-size:clamp(60px, 11vh, 100px)">' + e + '</span></div>' : '');
  const num = (n) => '<span class="num">' + U.esc(String(n)) + '</span>';
  /** Text parlat d'una tripleta [emoji, ca, en]: en anglès si el banc és de vocabulari anglès. */
  const sayOf = (x, b) => (b.en ? { text: x[2], lang: 'en' } : b.wca ? { text: x[1], lang: 'ca' } : T(x[1], x[2]));
  const hintOf = (b, dflt) => (b.hint ? T(b.hint[0], b.hint[1]) : dflt);

  /* ---------- pic: pregunta parlada, respostes en dibuix ----------
   * item = [emoji de la pregunta, pregunta ca, pregunta en, [emoji, ca, en] correcta, [[emoji, ca, en], ...] incorrectes] */
  function pic(ctx, b) {
    const L = ctx.level;
    const q = fresh(ctx, b.items, 'px', (x) => x[1] + x[3][1]);
    const opts = U.shuffle([q[3]].concat(U.sample(q[4], Math.min(q[4].length, nOpts(L) - 1 + (b.more || 0)))));
    const showTxt = b.noText ? false : b.en ? L >= 3 : true;
    // b.qen: la pregunta és una frase anglesa per llegir (es mostra; la veu només dona la consigna).
    const say = b.qen ? T('Llegeix la frase en anglès i tria el dibuix.', 'Read the sentence and choose the picture.') : b.ca ? { text: q[1], lang: 'ca' } : T(q[1], q[2]);
    return {
      kind: 'choice', layout: opts.length > 3 ? 'grid' : 'row', say: [say],
      prompt: { html: big(q[0]) + (b.qen ? sent(q[2]) : b.showQ ? sent(b.ca ? OM.text.ca(q[1]) : OM.Lt(q[1], q[2])) : '') },
      options: opts.map((o) => ({ value: o[1], html: effect(o[0], showTxt ? lblB(o, b) : ''), say: [sayOf(o, b)] })), answer: q[3][1],
      hint: [q[5] ? T(q[5][0], q[5][1]) : hintOf(b, T('Escolta bé la pregunta i mira tots els dibuixos abans de triar.', 'Listen carefully and look at all the pictures before you choose.'))],
      praise: [b.en ? T('Molt bé! És', 'Great! It is') : T('Molt bé!', 'Well done!')].concat(b.en ? [{ text: q[3][2], lang: 'en' }] : b.wca ? [{ text: q[3][1] + '!', lang: 'ca' }] : [T(q[3][1] + '!', q[3][2] + '!')]),
    };
  }

  /* ---------- quiz: respostes escrites ----------
   * item = [pregunta ca, pregunta en, [bona ca, en], [[dolenta ca, en], ...], emoji, (pista ca, en)] */
  function quiz(ctx, b) {
    const L = ctx.level;
    const K = b.en ? 1 : 0; // b.en: la clau és el text anglès
    const q = fresh(ctx, b.items, 'pq', (x) => x[K]);
    const opts = U.shuffle([q[2]].concat(U.sample(q[3], Math.min(q[3].length, nOpts(L) - 1))));
    // b.en: contingut en anglès (pregunta i respostes); b.ca: contingut de lectura en català (sense traducció).
    const fix = (o) => (b.en ? { text: o[1], lang: 'en' } : b.ca ? { text: o[0], lang: 'ca' } : T(o[0], o[1]));
    const txt = (o) => (b.en ? o[1] : b.ca ? o[0] : OM.Lt(o[0], o[1]));
    return {
      kind: 'choice', layout: 'grid', say: [fix([q[0], q[1]])],
      prompt: { html: big(q[4]) + sent(txt([q[0], q[1]])) },
      options: opts.map((o) => ({ value: o[K], html: word(txt(o)), say: [fix(o)] })), answer: q[2][K],
      hint: [q[5] ? T(q[5][0], q[5][1]) : hintOf(b, T('Llegeix la pregunta a poc a poc i descarta les respostes que segur que no són.', 'Read the question slowly and rule out the answers that are surely wrong.'))],
      praise: [fix([q[2][0] + '!', q[2][1] + '!'])],
    };
  }

  /* ---------- sort: classificar ----------
   * b.bins = [[clau, emoji, ca, en], ...]; b.items = [[emoji, ca, en, clau], ...]
   * b.binsCa: les caixes són paraules catalanes que s'aprenen («el», «la») i sempre es diuen en català */
  function sort(ctx, b) {
    const L = ctx.level;
    const nb = Math.min(b.bins.length, L <= 2 ? 2 : L <= 4 ? 3 : 4);
    const bins = nb < b.bins.length ? U.sample(b.bins, nb) : b.bins;
    const per = nb >= 3 || L <= 3 ? 2 : 3;
    const pick = bins.flatMap((bn) => U.sample(b.items.filter((x) => x[3] === bn[0]), per));
    const showTxt = b.en ? L >= 3 : !b.noText;
    return {
      kind: 'sort', bins: bins.map((bn) => ({ key: bn[0], html: binLbl(bn[1], bn[2], bn[3]), say: b.binsCa ? [{ text: bn[2], lang: 'ca' }] : undefined })),
      items: U.shuffle(pick).map((x) => ({ html: effect(x[0], showTxt ? lblB(x, b) : ''), bin: x[3], say: [sayOf(x, b)] })),
      ask: [T(b.q[0], b.q[1])], say: [T(b.q[0], b.q[1])], hint: [hintOf(b, T('Mira cada targeta i pensa a quina caixa va.', 'Look at each card and think about which box it goes in.'))],
      praise: [b.praise ? T(b.praise[0], b.praise[1]) : T('Ho has classificat tot molt bé!', 'You sorted everything very well!')],
    };
  }

  /* ---------- order: ordenar vinyetes ----------
   * b.items = [{ ca, en, s: [[emoji, ca, en], ...] }, ...] (en ordre) */
  function order(ctx, b) {
    const L = ctx.level;
    const st = fresh(ctx, b.items, 'po', (x) => x.ca);
    const n = Math.min(st.s.length, [3, 3, 4, 4, 5][L - 1] + (b.extra || 0));
    const idx = Array.from(new Set(Array.from({ length: n }, (_, k) => Math.round(k * (st.s.length - 1) / Math.max(1, n - 1)))));
    const steps = idx.map((i) => st.s[i]);
    const keys = steps.map((_, i) => 's' + i);
    let ord = U.shuffle(keys.map((_, i) => i)); let g = 0;
    while (ord.every((v, i) => v === i) && g++ < 10) ord = U.shuffle(ord);
    const card = (s) => '<span class="scard"><span class="emo">' + s[0] + '</span><small>' + U.esc(lbl(s)) + '</small></span>';
    return {
      kind: 'build', style: 'cards', slotNums: true, target: keys, tiles: ord.map((i) => keys[i]), tilesHtml: ord.map((i) => card(steps[i])),
      say: [T((b.q ? b.q[0] : 'Ordena les vinyetes: ') + '«' + st.ca + '».', (b.q ? b.q[1] : 'Put the pictures in order: ') + '"' + st.en + '".')],
      prompt: { html: big(b.icon || '🎞️') },
      hint: [hintOf(b, T('Què passa primer? I després? Què passa al final?', 'What happens first? And then? What happens at the end?'))],
      praise: [T('Molt bé! Ho has posat en ordre.', 'Great! You put it in order.')],
    };
  }

  /* ---------- pairs: aparellar ----------
   * b.items = [[emoji o text esquerra, ca, en, emoji o text dreta, ca, en], ...] */
  function pairs(ctx, b) {
    const L = ctx.level;
    const ws = U.sample(b.items, Math.min(b.items.length, [3, 3, 4, 4, 5][L - 1]));
    // b.text: l'esquerra és una paraula escrita en català (lectura), sense dibuix.
    // b.text === 'en': paraula anglesa escrita.
    const isEn = b.text === 'en';
    const side = (e, c, en) => (b.text ? '<span class="opt-word' + (isEn ? ' en' : '') + '">' + U.esc(isEn ? en : OM.text.ca(c)) + '</span>' : effect(e, b.noText ? '' : OM.Lt(c, en)));
    return {
      kind: 'pairs', left: ws.map((w, i) => ({ key: 'k' + i, html: side(w[0], w[1], w[2]), say: [b.text ? (isEn ? { text: w[2], lang: 'en' } : { text: w[1], lang: 'ca' }) : T(w[1], w[2])] })),
      right: ws.map((w, i) => ({ key: 'k' + i, html: effect(w[3], b.noText ? '' : OM.Lt(w[4], w[5])), say: w[4] || w[5] ? [T(w[4], w[5])] : [] })),
      say: [T(b.q[0], b.q[1])], hint: [hintOf(b, T('Toca una targeta de l\'esquerra i després la seva parella.', 'Click a card on the left and then its partner.'))],
      praise: [T('Totes les parelles fetes!', 'All the pairs are matched!')],
    };
  }

  const KINDS = { pic, quiz, sort, order, pairs };
  /** Generador genèric: la parada porta `bank` (nom del banc a OM.content.plus). Un banc pot ser una llista de bancs
   *  (s'alternen: p. ex. una part de classificar i una de triar). */
  G.px = (ctx) => {
    let b = BANK(ctx.unit.bank);
    if (!b) throw new Error('Banc desconegut: ' + ctx.unit.bank);
    if (Array.isArray(b)) b = b[(ctx.used.size + U.rand(0, 1)) % b.length];
    return KINDS[b.k](ctx, b);
  };

  /* ================= Generadors procedurals ================= */
  const nums = (ans, n, lo, hi) => U.numOptions(ans, n, lo, hi).map((v) => ({ value: v, html: num(v), key: String(v).length === 1 ? String(v) : null }));
  const OBJ = () => OM.content.math.objects;

  /** Compte enrere i comptar endavant des d'un número (I4–I5): ordenar números. */
  G['px.countdown'] = (ctx) => {
    const L = ctx.level, down = ctx.unit.mode === 'down' || (ctx.unit.mode === 'mix' && Math.random() < 0.5);
    const n = [3, 4, 4, 5, 5][L - 1], top = [5, 7, 10, 10, 20][L - 1];
    const start = U.rand(down ? n : 1, top - (down ? 0 : n - 1));
    const seq = Array.from({ length: n }, (_, i) => (down ? start - i : start + i));
    const keys = seq.map(String);
    let ord = U.shuffle(keys.slice()); let g = 0;
    while (ord.join() === keys.join() && g++ < 10) ord = U.shuffle(ord);
    return {
      kind: 'build', style: 'cards', slotNums: true, target: keys, tiles: ord, tilesHtml: ord.map((k) => num(k)),
      say: [down ? T('Compte enrere! Ordena els números del més gran al més petit, com quan s\'enlaira un coet.', 'Countdown! Put the numbers in order from biggest to smallest, like a rocket taking off.')
        : T('Ordena els números del més petit al més gran.', 'Put the numbers in order from smallest to biggest.')],
      prompt: { html: big(down ? '🚀' : '🐛') },
      hint: [down ? T('Comença pel ' + start + ' i ves comptant cap enrere.', 'Start with ' + start + ' and count backwards.') : T('Comença pel ' + start + ' i continua comptant.', 'Start with ' + start + ' and keep counting.')],
      praise: [down ? T('Tres, dos, u... enlairament!', 'Three, two, one... lift-off!') : T('Molt bé! Has comptat endavant.', 'Great! You counted forwards.')],
    };
  };

  /** Quants en falten per arribar a N? (I5: a 5 i a 10, amb dibuixos). */
  G['px.makeN'] = (ctx) => {
    const L = ctx.level, N = ctx.unit.n || (L <= 2 ? 5 : 10);
    const have = U.rand(1, N - 1), o = U.pick(OBJ());
    const html = '<div class="countbox">' + V.group(o.e, have) + V.group('⚪', N - have) + '</div>';
    return {
      kind: 'choice', layout: 'nums', keys: true, say: [T('Hi ha ' + have + ' dibuixos. Quants en falten per arribar a ' + N + '?', 'There are ' + have + ' pictures. How many more to make ' + N + '?')],
      prompt: { html }, options: nums(N - have, nOpts(L) + 1 > 4 ? 4 : nOpts(L) + 1, 0, N), answer: N - have, countable: true,
      hint: [T('Compta els cercles buits.', 'Count the empty circles.')], praise: [T(have + ' i ' + (N - have) + ' fan ' + N + '!', have + ' and ' + (N - have) + ' make ' + N + '!')],
    };
  };

  /** Fitxes de dòmino: quants punts hi ha en total? (I5). */
  G['px.domino'] = (ctx) => {
    const L = ctx.level, hi = [3, 4, 5, 6, 6][L - 1];
    const a = U.rand(0, hi), b = U.rand(1, hi);
    const half = (n) => { const P = { 0: [], 1: [[2, 2]], 2: [[1, 1], [3, 3]], 3: [[1, 1], [2, 2], [3, 3]], 4: [[1, 1], [3, 1], [1, 3], [3, 3]], 5: [[1, 1], [3, 1], [2, 2], [1, 3], [3, 3]], 6: [[1, 1], [3, 1], [1, 2], [3, 2], [1, 3], [3, 3]] }[n]; return P.map(([x, y]) => [x * 25, y * 25]); };
    const svg = '<svg viewBox="0 0 210 105" width="230" height="115" aria-hidden="true"><rect x="2" y="2" width="206" height="101" rx="14" fill="#fff" stroke="#334155" stroke-width="4"/><line x1="105" y1="10" x2="105" y2="95" stroke="#334155" stroke-width="3"/>' +
      half(a).map(([x, y]) => '<circle cx="' + (x + 2) + '" cy="' + (y + 2) + '" r="9" fill="#1e293b"/>').join('') + half(b).map(([x, y]) => '<circle cx="' + (x + 105) + '" cy="' + (y + 2) + '" r="9" fill="#1e293b"/>').join('') + '</svg>';
    return {
      kind: 'choice', layout: 'nums', keys: true, say: [T('Quants punts té aquesta fitxa de dòmino?', 'How many dots are on this domino?')],
      prompt: { html: '<div class="bigq">' + svg + '</div>' }, options: nums(a + b, 4, 0, 12), answer: a + b, countable: true,
      hint: [T('Compta els punts d\'un costat i continua comptant a l\'altre.', 'Count the dots on one side and keep counting on the other.')],
      praise: [T(a + ' i ' + b + ' fan ' + (a + b) + '.', a + ' and ' + b + ' make ' + (a + b) + '.')],
    };
  };

  /** Repartir a parts iguals entre dos o tres amics (I5): quants en toca a cadascú? */
  G['px.share'] = (ctx) => {
    const L = ctx.level, k = L <= 3 ? 2 : U.pick([2, 3]);
    const each = U.rand(1, L <= 2 ? 3 : 5), tot = each * k, o = U.pick(OBJ());
    const kids = ['🧒', '👧', '👦'].slice(0, k).join(' ');
    return {
      kind: 'choice', layout: 'nums', keys: true, say: [T('Repartim ' + tot + ' dibuixos entre ' + k + ' amics. Quants en toca a cadascú?', 'We share ' + tot + ' pictures among ' + k + ' friends. How many does each one get?')],
      prompt: { html: '<div class="countbox">' + V.group(o.e, tot) + '</div><div class="bigq" style="font-size:56px">' + kids + '</div>' }, options: nums(each, 4, 1, 10), answer: each, countable: true,
      hint: [T('Dona\'n un a cada amic, i torna a començar fins que no en quedi cap.', 'Give one to each friend, and start again until there are none left.')],
      praise: [T('Sí! ' + each + ' per a cadascú.', 'Yes! ' + each + ' each.')],
    };
  };

  /** Sumes amb els dits de les mans (I4): quants dits hi ha aixecats? */
  G['px.fingers'] = (ctx) => {
    const L = ctx.level, H = ['', '☝️', '✌️', '🤟', '🖖', '🖐️'];
    const fing = (n) => '<span class="emo" style="font-size:80px">' + (n === 0 ? '✊' : n === 3 ? '🤟' : n === 4 ? '🖖' : H[n]) + '</span>';
    const a = U.rand(1, [3, 5, 5, 5, 5][L - 1]), two = L >= 3, b = two ? U.rand(1, 5) : 0;
    const ans = a + b;
    return {
      kind: 'choice', layout: 'nums', keys: true, say: [two ? T('Quants dits hi ha aixecats entre les dues mans?', 'How many fingers are up on both hands?') : T('Quants dits hi ha aixecats?', 'How many fingers are up?')],
      prompt: { html: '<div class="bigq">' + fing(a) + (two ? fing(b) : '') + '</div>' }, options: nums(ans, nOpts(L) + 1, 1, 10), answer: ans, countable: true,
      hint: [T('Prova de fer-ho amb les teves mans i compta els dits.', 'Try it with your own hands and count the fingers.')],
      praise: [T('Molt bé! Són ' + ans + ' dits.', 'Well done! That is ' + ans + ' fingers.')],
    };
  };

  /** Compta i escriu el número (I5–1r): el número s'escriu amb el teclat. */
  G['px.counttype'] = (ctx) => {
    const L = ctx.level, n = U.rand(L <= 2 ? 3 : 6, [6, 9, 12, 15, 20][L - 1]), o = U.pick(OBJ());
    return {
      kind: 'type', numeric: true, answer: String(n), say: [T('Compta els dibuixos i escriu el número.', 'Count the pictures and type the number.')],
      prompt: { html: '<div class="countbox">' + V.group(o.e, n) + '</div>' },
      hint: [T('Toca cada dibuix amb el dit mentre comptes, sense saltar-ne cap.', 'Point at each picture as you count, without skipping any.')], praise: [T('Són ' + n + '!', 'There are ' + n + '!')],
    };
  };

  /** La lletra del meu nom (I4): troba la primera lletra del nom de l'infant i ordena les lletres del nom. */
  G['px.myname'] = (ctx) => {
    const L = ctx.level;
    const raw = String((OM.store.state.profile || {}).name || 'Ona').trim();
    const name = (raw.split(/\s+/)[0] || 'Ona').toLocaleUpperCase('ca').replace(/[^A-ZÀ-ÚÇÏÜ·]/g, '') || 'ONA';
    const letters = 'ABCDEFGIJLMNOPRSTUVXZ'.split('');
    if (L <= 2 || name.length < 2 || name.length > 7) {
      const first = name[0];
      const opts = U.shuffle([first].concat(U.sample(letters.filter((l) => l !== first), nOpts(L)))).map((l) => ({ value: l, html: '<span class="letter">' + U.esc(OM.text.ca(l)) + '</span>', key: l.toLowerCase(), say: [{ text: l.toLowerCase(), lang: 'ca' }] }));
      return {
        kind: 'choice', layout: 'row', keys: true, lang: 'ca', say: [T('Amb quina lletra comença el teu nom?', 'Which letter does your name start with?')], prompt: { html: big('📛') },
        options: opts, answer: first, hint: [T('Pensa com escrius el teu nom. La primera lletra és la ' + first + '.', 'Think about how you write your name. The first letter is ' + first + '.')],
        praise: [T('Sí! El teu nom comença amb la ' + first + '.', 'Yes! Your name starts with ' + first + '.')],
      };
    }
    const keys = name.split('');
    let ord = U.shuffle(keys.map((_, i) => i)); let g = 0;
    while (ord.every((v, i) => v === i) && g++ < 10) ord = U.shuffle(ord);
    return {
      kind: 'build', target: keys.map((x) => OM.text.ca(x)), tiles: ord.map((i) => OM.text.ca(keys[i])), joiner: '', tileClass: 'let', sayTiles: true,
      say: [T('Escriu el teu nom amb les lletres.', 'Write your name with the letters.')], prompt: { html: big('📛') },
      hint: [T('Comença per la ' + keys[0] + '.', 'Start with ' + keys[0] + '.')], praise: [T('Has escrit el teu nom!', 'You wrote your name!')],
    };
  };

  /** Comencen igual? (I4–I5): de dues o tres paraules, quina comença amb el mateix so que la del model. */
  G['px.sameinit'] = (ctx) => {
    const L = ctx.level, W = OM.content.catalan.words.filter((w) => w.lv <= 3 && w.e && /^[mpltnsdfrbgv]/.test(w.w) && !/^(ce|ci|ge|gi)/.test(w.w));
    const by = {};
    W.forEach((w) => { (by[w.w[0]] = by[w.w[0]] || []).push(w); });
    const ls = Object.keys(by).filter((k) => by[k].length >= 2);
    const l = U.pick(ls);
    const [m, a] = U.sample(by[l], 2);
    const sound = (x) => ({ b: 'bv', v: 'bv' }[x] || x);
    const wrong = U.sample(W.filter((w) => sound(w.w[0]) !== sound(l) && w.e !== m.e && w.e !== a.e), nOpts(L) - 1);
    const opts = U.shuffle([a].concat(wrong)).map((w) => ({ value: w.w, html: effect(w.e, ''), say: [{ text: w.w, lang: 'ca' }] }));
    return {
      kind: 'choice', layout: 'row', say: [T('Quin dibuix comença igual que', 'Which picture starts with the same sound as'), { text: m.w, lang: 'ca' }, T('?', '?')],
      prompt: { html: '<div class="bigq">' + effect(m.e, '') + '</div>' }, options: opts, answer: a.w,
      hint: [T('Digues les paraules en veu alta i escolta el primer so.', 'Say the words out loud and listen to the first sound.')],
      praise: [{ text: m.w, lang: 'ca' }, T('i', 'and'), { text: a.w, lang: 'ca' }, T('comencen igual!', 'start the same!')],
    };
  };

  /* ---------- Primària ---------- */
  /** Més gran, més petit o igual (1r): tria el signe <, > o =. */
  G['px.cmpsign'] = (ctx) => {
    const L = ctx.level, hi = [10, 20, 50, 100, 100][L - 1];
    const a = U.rand(0, hi), b = Math.random() < 0.2 ? a : U.rand(0, hi);
    const ans = a > b ? '>' : a < b ? '<' : '=';
    const nm = { '>': ['més gran que', 'greater than'], '<': ['més petit que', 'less than'], '=': ['igual a', 'equal to'] };
    return {
      kind: 'choice', layout: 'nums', say: [T('Quin signe va entre el ' + a + ' i el ' + b + '?', 'Which sign goes between ' + a + ' and ' + b + '?')],
      prompt: { html: '<div class="bigq">' + num(a) + ' <span class="num" style="color:#94a3b8">?</span> ' + num(b) + '</div>' },
      options: ['<', '=', '>'].map((x) => ({ value: x, html: num(x), say: [T(nm[x][0], nm[x][1])] })), answer: ans,
      hint: [T('El signe obre la boca cap al número més gran, com un cocodril golafre.', 'The sign opens its mouth toward the bigger number, like a hungry crocodile.')],
      praise: [T(a + ' és ' + nm[ans][0] + ' ' + b + '.', a + ' is ' + nm[ans][1] + ' ' + b + '.')],
    };
  };
  /** Completa la sèrie numèrica (1r–2n): salts de 1, 2, 5, 10, endavant o enrere. */
  G['px.numseq'] = (ctx) => {
    const L = ctx.level, step = U.pick([[1, 2], [2, 10], [2, 5, 10], [3, 5, 10, 4], [3, 4, 6, 25]][L - 1]) * (L >= 3 && Math.random() < 0.35 ? -1 : 1);
    const n = 5, hole = U.rand(1, n - 1);
    const lo = step > 0 ? 0 : Math.abs(step) * n, start = U.rand(lo, Math.max(lo, [20, 40, 60, 100, 120][L - 1]));
    const seq = Array.from({ length: n }, (_, i) => start + step * i);
    const ans = seq[hole];
    const html = '<div class="bigq">' + seq.map((v, i) => (i === hole ? '<span class="num" style="color:#f97316">?</span>' : num(v))).join(' , ') + '</div>';
    return {
      kind: 'choice', layout: 'nums', say: [T('Quin número falta a la sèrie?', 'Which number is missing in the pattern?')], prompt: { html },
      options: Array.from(new Set([ans, ans + step, ans - step, ans + 1, ans - 1])).filter((v) => v >= 0).slice(0, 4).sort((x, y) => x - y).map((v) => ({ value: v, html: num(v) })), answer: ans,
      hint: [T('Mira quant augmenta o disminueix d\'un número al següent.', 'Look at how much it goes up or down from one number to the next.')],
      praise: [T('Sí! Va de ' + Math.abs(step) + ' en ' + Math.abs(step) + '.', 'Yes! It goes by ' + Math.abs(step) + 's.')],
    };
  };
  /** El número amagat (2n): ? + b = c, a − ? = c... */
  G['px.missingop'] = (ctx) => {
    const L = ctx.level, hi = [10, 20, 50, 100, 100][L - 1];
    const plus = Math.random() < 0.55, a = U.rand(1, hi), b = U.rand(1, plus ? hi : a);
    const c = plus ? a + b : a - b, where = U.rand(0, 1);
    const q = (x) => (x ? '<span class="num" style="color:#f97316">?</span>' : '');
    const parts = plus ? [where === 0 ? q(1) : num(a), '+', where === 1 ? q(1) : num(b), '=', num(c)] : [where === 0 ? q(1) : num(a), '−', where === 1 ? q(1) : num(b), '=', num(c)];
    const ans = where === 0 ? a : b;
    return {
      kind: 'choice', layout: 'nums', say: [T('Quin número s\'amaga darrere l\'interrogant?', 'Which number is hiding behind the question mark?')],
      prompt: { html: '<div class="bigq">' + parts.map((x) => (x.length === 1 ? '<span class="num">' + x + '</span>' : x)).join(' ') + '</div>' },
      options: U.numOptions(ans, 4, 0, hi * 2).map((v) => ({ value: v, html: num(v) })), answer: ans,
      hint: [plus ? T('Pensa quant li falta al número que tens per arribar al resultat.', 'Think how much you need to add to reach the result.') : T('Prova cada número i comprova si l\'operació surt bé.', 'Try each number and check if the sum works.')],
      praise: [T('Molt bé! Era el ' + ans + '.', 'Well done! It was ' + ans + '.')],
    };
  };

  Object.assign(OM.gen, G);
})();
