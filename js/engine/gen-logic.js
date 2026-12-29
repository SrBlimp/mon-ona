/* Generadors del món de la lògica. Cada exercici és nou cada vegada (posicions, objectes, colors
 * i patrons aleatoris) i s'escala amb el nivell 1..5 del motor adaptatiu.
 * Textos en català i anglès americà (OM.L): en Marrac parla en l'idioma triat pels pares. */
(function () {
  'use strict';
  const OM = window.OM;
  const U = OM.util, V = OM.viz;
  const LG = () => OM.content.logic;
  const T = (c, e) => OM.L(c, e);
  const isEn = () => OM.isEn();
  const nm = (o) => (isEn() ? o.en : o.ca);
  const art = (o) => (o.g === 'f' ? (/^[aeiouàèéíòóúh]/i.test(o.ca) ? 'l\'' : 'la ') : (/^[aeiouàèéíòóúh]/i.test(o.ca) ? 'l\'' : 'el ')) + o.ca;
  const G = {};

  /* ---------- Il·lustracions ---------- */
  const SHAPES = ['circle', 'square', 'triangle', 'star', 'heart', 'rhombus'];
  const shapeName = { circle: ['cercle', 'circle'], square: ['quadrat', 'square'], triangle: ['triangle', 'triangle'], star: ['estrella', 'star'], heart: ['cor', 'heart'], rhombus: ['rombe', 'diamond'], hexagon: ['hexàgon', 'hexagon'] };
  const sh = (id, hex, size) => V.shape(id, hex, size || 70);
  const dot = (hex, size) => '<span class="cdot" style="--c:' + hex + ';--s:' + (size || 56) + 'px"></span>';
  const emo = (e, cls) => V.emo(e, cls);
  const pal = (n) => U.sample(LG().palette, n);

  /** Dibuix per a trencaclosques (v2.15.1): un personatge o objecte amb parts clares (pictures de logic.js), a w×h px. */
  function pictureArt(pic, w, h) {
    return '<span class="scene-art" style="width:' + w + 'px;height:' + h + 'px;background:' + pic.bg + '">' +
      '<svg viewBox="0 0 480 360" width="' + w + '" height="' + h + '" style="display:block">' + pic.svg + '</svg></span>';
  }

  /* ---------- Sèries ---------- */
  const PATTERNS = { 1: ['AB', 'AAB'], 2: ['AB', 'AAB', 'ABB', 'ABC'], 3: ['AAB', 'ABB', 'ABC', 'AABB'], 4: ['ABC', 'AABB', 'ABCC', 'ABAC'], 5: ['AABB', 'ABCC', 'ABAC', 'ABCD', 'AABC'] };
  function makeSeq(L, items) {
    const pat = U.pick(PATTERNS[L]);
    const keys = Array.from(new Set(pat.split('')));
    const map = {}; keys.forEach((k, i) => { map[k] = items[i]; });
    const len = Math.min(12, pat.length * (L <= 2 ? 2 : 3) + U.rand(0, pat.length - 1));
    const seq = Array.from({ length: len }, (_, i) => map[pat[i % pat.length]]);
    const missingAt = L >= 3 && Math.random() < 0.5 ? U.rand(pat.length, len - 2) : len - 1;
    return { seq, missingAt, keys, map, pat };
  }
  function seqEx(ctx, items, render, sayWhat) {
    const L = ctx.level;
    const s = makeSeq(L, items);
    const ans = s.seq[s.missingAt];
    const show = s.missingAt === s.seq.length - 1 ? s.seq : s.seq;
    const row = show.map((it, i) => (i === s.missingAt ? '<span class="seq-q">?</span>' : '<span class="seq-it">' + render(it) + '</span>')).join('');
    const opts = U.shuffle(Array.from(new Set(items.slice(0, Math.max(s.keys.length + 1, L <= 1 ? 3 : 4))))).slice(0, L <= 1 ? 3 : 4);
    if (!opts.includes(ans)) opts[0] = ans;
    const mid = s.missingAt !== s.seq.length - 1;
    return {
      kind: 'choice', layout: 'row',
      say: [T(mid ? 'Falta una peça enmig de la sèrie. Quina hi va?' : 'Mira la sèrie. Quin ve ara?', mid ? 'A piece is missing in the middle of the pattern. Which one goes there?' : 'Look at the pattern. What comes next?')],
      prompt: { html: '<div class="seqrow">' + row + '</div>' },
      options: U.shuffle(opts).map((o) => ({ value: o, html: render(o) })), answer: ans,
      hint: [T('Busca el tros que es repeteix: són ' + s.pat.length + ' peces i després torna a començar.', 'Find the part that repeats: it is ' + s.pat.length + ' pieces long and then starts again.')],
      praise: [T('Has trobat el patró!', 'You found the pattern!')],
    };
  }
  G['lg.seqcolor'] = (ctx) => { const p = pal(5); return seqEx(ctx, p.map((c) => c.hex), (h) => dot(h, ctx.level >= 4 ? 46 : 56)); };
  G['lg.seqshape'] = (ctx) => {
    const L = ctx.level;
    const hex = U.pick(LG().palette).hex;
    const shapes = U.sample(SHAPES, 5);
    return seqEx(ctx, shapes, (s) => sh(s, L <= 2 ? LG().palette[SHAPES.indexOf(s) % 6].hex : hex, 58));
  };
  G['lg.seqobj'] = (ctx) => seqEx(ctx, U.sample(LG().seqObjs, 5), (e) => emo(e));
  /* Repetir patrons (I4): es mostra la sèrie dues vegades i l'infant hi posa les peces que continuen.
   * La unitat pot ser de collarets de boles de colors (unit.items === 'beads') o d'objectes de cada dia. */
  const SEQ_BUILD = { 1: ['AB'], 2: ['AB', 'AAB', 'ABB'], 3: ['AAB', 'ABB', 'ABC'], 4: ['ABC', 'AABB', 'ABCC'], 5: ['AABB', 'ABCC', 'ABAC', 'AABC'] };
  const DAILY_PAIRS = [['🧦', '👟'], ['🍎', '🍌'], ['⭐', '🌙'], ['🚗', '🚌'], ['🌸', '🍃'], ['🥛', '🍪'], ['🧸', '⚽'], ['☀️', '☁️'], ['🐶', '🐱'], ['🍓', '🍐']];
  G['lg.seqbuild'] = (ctx) => {
    const L = ctx.level;
    const beads = ctx.unit.items === 'beads';
    const pat = U.pick(SEQ_BUILD[L]);
    const keys = Array.from(new Set(pat.split('')));
    let pool, render;
    if (beads) {
      const p = pal(keys.length + 1);
      pool = p.map((c) => c.id);
      const hex = {}; p.forEach((c) => { hex[c.id] = c.hex; });
      render = (id) => '<span class="cdot bead" style="--c:' + hex[id] + ';--s:50px"></span>';
    } else {
      const pair = U.pick(DAILY_PAIRS);
      pool = pair.concat(U.sample(LG().seqObjs.filter((e) => !pair.includes(e)), Math.max(0, keys.length + 1 - pair.length)));
      if (keys.length <= 2 && Math.random() < 0.5) pool = [pair[1], pair[0]].concat(pool.slice(2));
      render = (e) => emo(e);
    }
    const map = {}; keys.forEach((k, i) => { map[k] = pool[i]; });
    const shown = Array.from({ length: pat.length * 2 }, (_, i) => map[pat[i % pat.length]]);
    const nFill = Math.min(6, L <= 2 ? pat.length : pat.length + 1);
    const target = Array.from({ length: nFill }, (_, i) => map[pat[i % pat.length]]);
    // Peces: les justes i una o dues de més (perquè calgui pensar quina va).
    const extra = L <= 1 ? [U.pick(keys.map((k) => map[k]))] : [U.pick(keys.map((k) => map[k])), pool[keys.length]];
    const tiles = U.shuffle(target.concat(extra));
    return {
      kind: 'build', slotNums: false, target, tiles, tilesHtml: tiles.map(render),
      say: [beads ? T('Fem un collaret! Mira com van les boles de colors i continua la sèrie.', 'Let\'s make a necklace! Look at the colored beads and continue the pattern.') : T('Mira la sèrie i continua-la: posa les peces que venen ara, en ordre.', 'Look at the pattern and continue it: put the next pieces in order.')],
      prompt: { html: '<div class="seqrow' + (beads ? ' necklace' : '') + '">' + shown.map((it) => '<span class="seq-it">' + render(it) + '</span>').join('') + '<span class="seq-q">?</span></div>' },
      hint: [T('Digues la sèrie en veu alta: es repeteixen ' + pat.length + ' peces i torna a començar.', 'Say the pattern out loud: ' + pat.length + ' pieces repeat and then it starts again.')],
      praise: [beads ? T('Quin collaret més bonic!', 'What a pretty necklace!') : T('Has continuat la sèrie!', 'You continued the pattern!')],
    };
  };
  G['lg.seqmix'] = (ctx) => {
    // Dos atributs canvien alhora amb ritmes diferents (color cada 2, forma cada 1...).
    const L = ctx.level;
    const cols = pal(L >= 4 ? 3 : 2).map((c) => c.hex), shps = U.sample(SHAPES, L >= 5 ? 3 : 2);
    const len = 8 + (L >= 4 ? 1 : 0);
    const cp = L <= 3 ? 1 : 2;
    const items = Array.from({ length: len }, (_, i) => ({ c: cols[Math.floor(i / cp) % cols.length], s: shps[i % shps.length] }));
    const key = (o) => o.c + '|' + o.s;
    const ans = items[len - 1];
    const pool = []; cols.forEach((c) => shps.forEach((s) => pool.push({ c, s })));
    const opts = U.shuffle([ans].concat(U.sample(pool.filter((o) => key(o) !== key(ans)), 3)));
    return {
      kind: 'choice', layout: 'row',
      say: [T('Aquesta sèrie canvia de color i de forma. Quina peça ve ara?', 'This pattern changes color and shape. Which piece comes next?')],
      prompt: { html: '<div class="seqrow">' + items.slice(0, -1).map((o) => '<span class="seq-it">' + sh(o.s, o.c, 52) + '</span>').join('') + '<span class="seq-q">?</span></div>' },
      options: opts.map((o) => ({ value: key(o), html: sh(o.s, o.c, 70) })), answer: key(ans),
      hint: [T('Primer mira només els colors. Després mira només les formes.', 'First look only at the colors. Then look only at the shapes.')],
      praise: [T('Ets una màquina de patrons!', 'You are a pattern machine!')],
    };
  };
  G['lg.seqerror'] = (ctx) => {
    const L = ctx.level;
    const useShapes = Math.random() < 0.5;
    const items = useShapes ? U.sample(SHAPES, 4) : U.sample(LG().seqObjs, 4);
    const s = makeSeq(Math.max(2, L), items);
    const bad = U.rand(2, s.seq.length - 1);
    const wrongItem = U.pick(items.filter((x) => x !== s.seq[bad]));
    const hex = U.pick(LG().palette).hex;
    const render = (it) => (useShapes ? sh(it, hex, 54) : emo(it));
    const scene = '<div class="seqrow">' + s.seq.map((it, i) => '<span class="seq-it sp" data-id="' + i + '">' + render(i === bad ? wrongItem : it) + '</span>').join('') + '</div>';
    return {
      kind: 'spot', scene, targets: [String(bad)],
      say: [T('En aquesta sèrie hi ha un error. Toca el que no segueix el patró.', 'There is a mistake in this pattern. Click the one that does not follow it.')],
      hint: [T('Busca el tros que es repeteix i compara\'l amb tots els altres.', 'Find the part that repeats and compare it with the others.')],
      praise: [T('Has trobat l\'error!', 'You found the mistake!')],
    };
  };

  /* ---------- Classificar ---------- */
  G['lg.sortcolor'] = (ctx) => {
    const L = ctx.level;
    const nb = L <= 1 ? 2 : L <= 3 ? 3 : 4;
    const cols = pal(nb);
    const nItems = [4, 6, 7, 8, 10][L - 1];
    let items;
    if (L >= 3) {
      const fruits = LG().coloredFruit.filter((f) => cols.some((c) => c.id === f.c));
      items = U.sample(fruits, Math.min(nItems, fruits.length)).map((f) => ({ html: emo(f.e), bin: f.c }));
      if (items.length < 4 || new Set(items.map((i) => i.bin)).size < 2) items = null;
    }
    if (!items) items = Array.from({ length: nItems }, () => { const c = U.pick(cols); return { html: sh(U.pick(SHAPES), c.hex, 54), bin: c.id }; });
    const used = cols.filter((c) => items.some((i) => i.bin === c.id));
    return {
      kind: 'sort', bins: used.map((c) => ({ key: c.id, html: '<span class="bin-col" style="--c:' + c.hex + '"></span>' })), items,
      say: [T('Posa cada cosa a la caixa del seu color. Toca una cosa i després la caixa, o arrossega-la.', 'Put each thing in the box of its color. Click a thing and then the box, or drag it.')],
      hint: [T('Mira el color de cada cosa i busca la caixa igual.', 'Look at the color of each thing and find the matching box.')],
      praise: [T('Tot ordenat per colors!', 'Everything sorted by color!')],
    };
  };
  G['lg.sortshape'] = (ctx) => {
    const L = ctx.level;
    if (L >= 2 && Math.random() < 0.4) {
      // Per mides: gran / petit (i mitjà als nivells alts).
      const sizes = L >= 4 ? [['big', 92, 'Grans', 'Big'], ['mid', 64, 'Mitjans', 'Medium'], ['small', 38, 'Petits', 'Small']] : [['big', 88, 'Grans', 'Big'], ['small', 40, 'Petits', 'Small']];
      const e = U.pick(LG().seqObjs);
      const items = Array.from({ length: L >= 4 ? 8 : 6 }, () => { const z = U.pick(sizes); return { html: '<span class="emo" style="font-size:' + z[1] + 'px">' + e + '</span>', bin: z[0] }; });
      sizes.forEach((z, i) => { if (!items.some((it) => it.bin === z[0])) items[i].bin = z[0], items[i].html = '<span class="emo" style="font-size:' + z[1] + 'px">' + e + '</span>'; });
      return {
        kind: 'sort', bins: sizes.map((z) => ({ key: z[0], html: '<span class="bin-lbl">' + '<span style="font-size:' + Math.round(z[1] * 0.5) + 'px" class="emo">📦</span><b>' + OM.Lt(z[2], z[3]) + '</b></span>' })), items,
        say: [T('Classifica per mides: els grans en una caixa i els petits en una altra.', 'Sort by size: the big ones in one box and the small ones in another.')],
        hint: [T('Compara cada dibuix amb els altres. És dels grans o dels petits?', 'Compare each picture with the others. Is it big or small?')],
        praise: [T('Molt bé! Grans i petits!', 'Great! Big and small!')],
      };
    }
    const shapes = U.sample(SHAPES, L <= 1 ? 2 : L <= 3 ? 3 : 4);
    const items = Array.from({ length: [4, 6, 7, 8, 9][L - 1] }, (_, i) => { const s = shapes[i % shapes.length]; return { html: sh(s, U.pick(LG().palette).hex, 54), bin: s }; });
    return {
      kind: 'sort', bins: shapes.map((s) => ({ key: s, html: '<span class="bin-shape">' + sh(s, 'transparent', 54).replace('stroke="rgba(0,0,0,.25)"', 'stroke="#4b3f8a" stroke-dasharray="6 5"') + '</span>' })), items: U.shuffle(items),
      say: [T('Posa cada figura a la caixa de la seva forma. El color no importa!', 'Put each shape in the box with the same shape. The color does not matter!')],
      hint: [T('Fixa\'t en la forma, no en el color.', 'Look at the shape, not the color.')],
      praise: [T('Totes les formes al seu lloc!', 'All the shapes in place!')],
    };
  };
  G['lg.sortanimal'] = (ctx) => {
    const L = ctx.level;
    const crit = L <= 2 ? 'home' : U.pick(['home', 'legs', 'cover', 'fly']);
    let bins, key;
    const A = LG().animals;
    if (crit === 'home') { const hs = U.sample(Object.keys(LG().homes), L <= 1 ? 2 : 3); bins = hs.map((h) => ({ key: h, html: '<span class="bin-lbl"><span class="emo">' + LG().homes[h].e + '</span><b>' + OM.Lt(LG().homes[h].label, LG().homes[h].enLabel) + '</b></span>' })); key = (a) => a.home; }
    else if (crit === 'legs') { bins = [{ key: '0', html: '<span class="bin-lbl"><b>0</b><span>' + OM.Lt('potes', 'legs') + '</span></span>' }, { key: '2', html: '<span class="bin-lbl"><b>2</b><span>' + OM.Lt('potes', 'legs') + '</span></span>' }, { key: '4', html: '<span class="bin-lbl"><b>4</b><span>' + OM.Lt('potes', 'legs') + '</span></span>' }]; key = (a) => String(a.legs); }
    else if (crit === 'cover') { bins = Object.keys(LG().covers).map((c) => ({ key: c, html: '<span class="bin-lbl"><span class="emo">' + LG().covers[c].e + '</span><b>' + OM.Lt(LG().covers[c].ca, LG().covers[c].en) + '</b></span>' })); key = (a) => a.cover; }
    else { bins = [{ key: 'y', html: '<span class="bin-lbl"><span class="emo">🪽</span><b>' + OM.Lt('Poden volar', 'Can fly') + '</b></span>' }, { key: 'n', html: '<span class="bin-lbl"><span class="emo">🦶</span><b>' + OM.Lt('No poden volar', 'Cannot fly') + '</b></span>' }]; key = (a) => (a.fly ? 'y' : 'n'); }
    const pool = A.filter((a) => bins.some((b) => b.key === key(a)));
    let pick = [];
    bins.forEach((b) => { pick = pick.concat(U.sample(pool.filter((a) => key(a) === b.key), 2)); });
    pick = pick.concat(U.sample(pool.filter((a) => !pick.includes(a)), Math.max(0, [4, 6, 6, 7, 8][L - 1] - pick.length)));
    const sayQ = { home: T('On viu cada animal? Posa\'l a la seva casa.', 'Where does each animal live? Put it in its home.'), legs: T('Classifica els animals segons quantes potes tenen.', 'Sort the animals by how many legs they have.'), cover: T('Té pèl, plomes o escates? Classifica cada animal.', 'Does it have fur, feathers or scales? Sort each animal.'), fly: T('Quins animals poden volar i quins no?', 'Which animals can fly and which cannot?') }[crit];
    return {
      kind: 'sort', bins, items: U.shuffle(pick).map((a) => ({ html: emo(a.e), bin: key(a), say: [isEn() ? { text: a.en, lang: 'en' } : { text: a.ca, lang: 'ca' }] })),
      say: [sayQ],
      hint: [T('Toca un animal i escolta com es diu. Després pensa on va.', 'Click an animal to hear its name. Then think where it goes.')],
      praise: [T('Ets una experta en animals!', 'You are an animal expert!')],
    };
  };
  G['lg.function'] = (ctx) => {
    const L = ctx.level;
    const cs = U.sample(Object.keys(LG().cats), L <= 1 ? 2 : L <= 3 ? 3 : 4);
    let items = [];
    cs.forEach((c) => { items = items.concat(U.sample(LG().objects.filter((o) => o.cat === c), L <= 2 ? 2 : 3)); });
    return {
      kind: 'sort', bins: cs.map((c) => ({ key: c, html: '<span class="bin-lbl"><span class="emo">' + LG().cats[c].e + '</span><b>' + OM.Lt(LG().cats[c].ca, LG().cats[c].en) + '</b></span>' })),
      items: U.shuffle(items).map((o) => ({ html: emo(o.e), bin: o.cat, say: [isEn() ? { text: o.en, lang: 'en' } : { text: o.ca, lang: 'ca' }] })),
      say: [T('Per a què serveix cada cosa? Posa-la a la caixa que toca.', 'What is each thing for? Put it in the right box.')],
      hint: [T('Pensa: això es menja, es posa, serveix per jugar...?', 'Think: do you eat it, wear it, play with it...?')],
      praise: [T('Ho has endreçat tot!', 'You tidied everything up!')],
    };
  };
  G['lg.sort2'] = (ctx) => {
    const L = ctx.level;
    const cols = pal(2), shps = U.sample(SHAPES, 2);
    const bins = []; cols.forEach((c) => shps.forEach((s) => bins.push({ key: c.id + s, html: sh(s, c.hex, 48) })));
    const items = [];
    bins.forEach((b) => { const c = cols.find((x) => b.key.startsWith(x.id)); const s = shps.find((x) => b.key.endsWith(x)); for (let k = 0; k < (L >= 4 ? 2 : 1) + (Math.random() < 0.5 ? 1 : 0); k++) items.push({ html: sh(s, c.hex, L >= 3 ? U.pick([40, 56, 70]) : 56), bin: b.key }); });
    return {
      kind: 'sort', bins, items: U.shuffle(items),
      say: [T('Ara has de mirar dues coses alhora: el color i la forma. Cada figura va a la caixa que té el mateix color i la mateixa forma.', 'Now look at two things at once: color and shape. Each piece goes in the box with the same color and the same shape.')],
      hint: [T('Primer busca les caixes del seu color. Després tria la de la seva forma.', 'First find the boxes with its color. Then choose the one with its shape.')],
      praise: [T('Dos criteris alhora! Increïble!', 'Two rules at once! Amazing!')],
    };
  };

  /* ---------- L'intrús ---------- */
  function oddEx(ctx, group, odd, render, sayQ, why) {
    const all = U.shuffle(group.concat([odd]));
    return {
      kind: 'choice', layout: 'row',
      say: [sayQ || T('Quin no va amb els altres?', 'Which one does not belong?')],
      prompt: { html: '' },
      options: all.map((o, i) => ({ value: o === odd ? 'odd' : 'n' + i, html: render(o) })), answer: 'odd',
      hint: [T('Què tenen en comú quasi tots?', 'What do almost all of them have in common?')],
      praise: why ? [why] : [T('Exacte, aquest és diferent!', 'Exactly, that one is different!')],
    };
  }
  G['lg.odd'] = (ctx) => {
    const L = ctx.level;
    const n = L <= 1 ? 2 : L <= 3 ? 3 : 4;
    const kind = L <= 2 ? U.pick(['cat', 'cat', 'color']) : U.pick(['cat', 'home', 'color', 'shape']);
    if (kind === 'cat') {
      const [a, b] = U.sample(Object.keys(LG().cats), 2);
      const g = U.sample(LG().objects.filter((o) => o.cat === a), n), odd = U.pick(LG().objects.filter((o) => o.cat === b));
      return oddEx(ctx, g, odd, (o) => emo(o.e), null, T(U.cap(art(odd)) + ' no és ' + LG().cats[a].q.replace(/^per /, 'per ') + '.', 'The ' + odd.en + ' is not ' + LG().cats[a].qe + '.'));
    }
    if (kind === 'home') {
      const [a, b] = U.sample(Object.keys(LG().homes), 2);
      const g = U.sample(LG().animals.filter((x) => x.home === a), n), odd = U.pick(LG().animals.filter((x) => x.home === b));
      return oddEx(ctx, g, odd, (o) => emo(o.e), null, T(U.cap(art(odd)) + ' no viu a ' + LG().homes[a].ca + '.', 'The ' + odd.en + ' does not live in ' + LG().homes[a].en + '.'));
    }
    if (kind === 'color') {
      const [c, d] = pal(2); const ss = U.sample(SHAPES, n + 1);
      return oddEx(ctx, ss.slice(0, n).map((x) => ({ s: x, c: c.hex })), { s: ss[n], c: d.hex }, (o) => sh(o.s, o.c, 64), null, T('És d\'un altre color!', 'It is a different color!'));
    }
    const [s1, s2] = U.sample(SHAPES, 2);
    const cc = pal(n + 1);
    return oddEx(ctx, cc.slice(0, n).map((c) => ({ s: s1, c: c.hex })), { s: s2, c: cc[n].hex }, (o) => sh(o.s, o.c, 64), null, T('És una altra forma!', 'It is a different shape!'));
  };
  G['lg.oddrule'] = (ctx) => {
    // El criteri no es diu: l'Ona l'ha de descobrir (potes, volar, coberta, mida, nombre).
    const L = ctx.level;
    const n = L <= 2 ? 3 : 4;
    const rules = ['legs', 'fly', 'cover', 'count', 'size'];
    const r = U.pick(L <= 2 ? ['count', 'size', 'fly'] : rules);
    const A = LG().animals;
    if (r === 'legs') { const g = U.sample(A.filter((a) => a.legs === 4), n), odd = U.pick(A.filter((a) => a.legs === 2)); return oddEx(ctx, g, odd, (o) => emo(o.e), T('Un d\'aquests és diferent dels altres. Quin és? Pensa per què!', 'One of these is different. Which one? Think why!'), T('Té dues potes i els altres en tenen quatre!', 'It has two legs and the others have four!')); }
    if (r === 'fly') { const g = U.sample(A.filter((a) => a.fly), n), odd = U.pick(A.filter((a) => !a.fly && a.home !== 'sea')); return oddEx(ctx, g, odd, (o) => emo(o.e), T('Un d\'aquests és diferent dels altres. Quin és? Pensa per què!', 'One of these is different. Which one? Think why!'), T('No pot volar, i tots els altres sí!', 'It cannot fly, and all the others can!')); }
    if (r === 'cover') { const g = U.sample(A.filter((a) => a.cover === 'feathers'), n), odd = U.pick(A.filter((a) => a.cover === 'fur')); return oddEx(ctx, g, odd, (o) => emo(o.e), T('Un d\'aquests és diferent dels altres. Quin és? Pensa per què!', 'One of these is different. Which one? Think why!'), T('Té pèl i els altres tenen plomes!', 'It has fur and the others have feathers!')); }
    if (r === 'count') { const k = U.rand(2, 4), e = U.pick(LG().seqObjs); const grp = U.sample(LG().seqObjs, n).map((x) => ({ e: x, k })); return oddEx(ctx, grp, { e, k: k + U.pick([-1, 1]) }, (o) => '<span class="oddcount">' + Array.from({ length: o.k }, () => o.e).join('') + '</span>', T('Un d\'aquests grups és diferent. Quin és? Compta!', 'One of these groups is different. Which one? Count!'), T('Té un nombre diferent de dibuixos!', 'It has a different number of pictures!')); }
    const es = U.sample(LG().seqObjs, n + 1);
    return oddEx(ctx, es.slice(0, n).map((e) => ({ e, z: 80 })), { e: es[n], z: 36 }, (o) => '<span class="emo" style="font-size:' + o.z + 'px">' + o.e + '</span>', T('Un d\'aquests és diferent. Quin és?', 'One of these is different. Which one?'), T('És més petit que els altres!', 'It is smaller than the others!'));
  };

  /* ---------- Memòria i parelles ---------- */
  /** Parelles relacionades sense repetir cap dibuix (p. ex. 🐔→🥚 i 🍳→🥚 no poden sortir juntes: v2.3). */
  function relPairs(n) {
    const out = [], seen = new Set();
    for (const p of U.shuffle(LG().relate.slice())) { if (seen.has(p[0]) || seen.has(p[1])) continue; out.push(p); seen.add(p[0]); seen.add(p[1]); if (out.length >= n) break; }
    return out;
  }
  G['lg.memory'] = (ctx) => {
    const L = ctx.level;
    const n = [3, 4, 5, 6, 8][L - 1];
    if (L >= 3 && Math.random() < 0.5) {
      // Parelles relacionades (no idèntiques).
      const pairs = relPairs(n);
      return { kind: 'memory', say: [T('Troba les parelles que van juntes: la clau amb el pany, l\'abella amb la mel...', 'Find the pairs that go together: the key with the lock, the bee with the honey...')], pairs: pairs.map(([a, b], i) => ({ key: 'p' + i, a: emo(a), b: emo(b) })), hint: [T('Recorda on era cada carta.', 'Remember where each card was.')], praise: [T('Quina memòria!', 'What a memory!')] };
    }
    const es = U.sample(LG().seqObjs.concat(LG().hidden), n);
    return { kind: 'memory', say: [T('Gira les cartes de dues en dues i troba les parelles iguals.', 'Turn the cards two at a time and find the matching pairs.')], pairs: es.map((e, i) => ({ key: 'p' + i, a: emo(e), b: emo(e) })), hint: [T('Recorda on era cada dibuix.', 'Remember where each picture was.')], praise: [T('Totes les parelles!', 'All the pairs!')] };
  };
  G['lg.relate'] = (ctx) => {
    const L = ctx.level;
    const n = [3, 3, 4, 5, 5][L - 1];
    const pairs = relPairs(n);
    return {
      kind: 'pairs', left: pairs.map(([a], i) => ({ key: 'k' + i, html: emo(a) })), right: pairs.map(([, b], i) => ({ key: 'k' + i, html: emo(b) })),
      say: [T('Uneix cada cosa amb la que va amb ella. Toca una de l\'esquerra i després una de la dreta.', 'Match each thing with the one that goes with it. Click one on the left and then one on the right.')],
      hint: [T('Pensa: per a què serveix? Amb què l\'utilitzem?', 'Think: what is it for? What do we use it with?')],
      praise: [T('Totes unides!', 'All matched!')],
    };
  };
  G['lg.gone'] = (ctx) => {
    const L = ctx.level;
    const n = [3, 4, 5, 6, 7][L - 1];
    const es = U.sample(LG().seqObjs.concat(LG().hidden), n);
    const gone = U.pick(es);
    const opts = U.shuffle([gone].concat(U.sample(es.filter((e) => e !== gone), Math.min(3, n - 1))));
    return {
      kind: 'peek', items: es.map((e) => ({ key: e, html: emo(e) })), gone, shuffle2: L >= 4,
      options: opts.map((e) => ({ value: e, html: emo(e) })),
      say: [T('Mira bé tots els dibuixos i recorda\'ls. Quan estiguis a punt, prem el botó.', 'Look carefully at all the pictures and remember them. When you are ready, press the button.')],
      hint: [T('Torna-ho a mirar un moment.', 'Look again for a moment.')],
      praise: [T('Molt bona memòria!', 'Great memory!')],
    };
  };
  G['lg.simon'] = (ctx) => {
    const L = ctx.level;
    const pads = [{ color: '#ef4444', icon: '🐞' }, { color: '#3b82f6', icon: '🐳' }, { color: '#22c55e', icon: '🐸' }, { color: '#facc15', icon: '🐥' }].slice(0, L <= 2 ? 3 : 4);
    const len = [2, 3, 3, 4, 5][L - 1];
    const seq = []; while (seq.length < len) { const k = U.rand(0, pads.length - 1); if (seq.length && seq[seq.length - 1] === k && Math.random() < 0.6) continue; seq.push(k); }
    return {
      kind: 'simon', pads, seq,
      say: [T('Mira i escolta quines llums s\'encenen. Després toca-les en el mateix ordre. No hi ha pressa!', 'Watch and listen to which lights turn on. Then click them in the same order. No rush!')],
      hint: [T('La llum que brilla ara és la següent.', 'The glowing light is the next one.')],
      praise: [T('Has repetit la cançó de llums!', 'You repeated the light song!')],
    };
  };

  /* ---------- Ombres, girs, analogies ---------- */
  G['lg.shadow'] = (ctx) => {
    const L = ctx.level;
    const pool = U.sample(LG().animals.map((a) => a.e).concat(LG().objects.map((o) => o.e)), L <= 2 ? 3 : 4);
    const ans = pool[0];
    const reverse = L >= 3 && Math.random() < 0.5;
    return {
      kind: 'choice', layout: 'row',
      say: [reverse ? T('De qui és aquesta ombra?', 'Whose shadow is this?') : T('Quina és l\'ombra d\'aquest dibuix?', 'Which one is the shadow of this picture?')],
      prompt: { html: '<div class="bigq">' + (reverse ? emo(ans, 'xl silhouette') : emo(ans, 'xl')) + '</div>' },
      options: U.shuffle(pool).map((e) => ({ value: e, html: reverse ? emo(e) : emo(e, 'silhouette' + (L >= 4 ? ' flipx' : '')) })), answer: ans,
      hint: [T('Fixa\'t en la forma de les orelles, les potes i la cua.', 'Look at the shape of the ears, legs and tail.')],
      praise: [T('L\'has reconeguda!', 'You recognized it!')],
    };
  };
  // Polinomis (peces de quadrets) asimètrics per als girs.
  const POLYS = [[[0, 0], [0, 1], [0, 2], [1, 2]], [[0, 0], [1, 0], [1, 1], [2, 1]], [[0, 0], [0, 1], [1, 1], [0, 2]], [[0, 0], [1, 0], [2, 0], [2, 1], [0, 1]], [[0, 0], [1, 0], [1, 1], [1, 2], [2, 2]], [[1, 0], [0, 1], [1, 1], [1, 2], [2, 2]]];
  const rotP = (cells, r) => { let c = cells; for (let k = 0; k < r; k++) c = c.map(([x, y]) => [-y, x]); const mx = Math.min(...c.map((p) => p[0])), my = Math.min(...c.map((p) => p[1])); return c.map(([x, y]) => [x - mx, y - my]); };
  const mirP = (cells) => { const c = cells.map(([x, y]) => [-x, y]); const mx = Math.min(...c.map((p) => p[0])); return c.map(([x, y]) => [x - mx, y]); };
  const keyP = (cells) => cells.map((p) => p.join(',')).sort().join(';');
  const polySVG = (cells, hex, size) => { const s = 24; const W0 = (Math.max(...cells.map((p) => p[0])) + 1) * s, H0 = (Math.max(...cells.map((p) => p[1])) + 1) * s; return '<svg class="poly" viewBox="-4 -4 ' + (Math.max(W0, H0) + 8) + ' ' + (Math.max(W0, H0) + 8) + '" width="' + (size || 90) + '" height="' + (size || 90) + '">' + cells.map(([x, y]) => '<rect x="' + x * s + '" y="' + y * s + '" width="' + s + '" height="' + s + '" rx="4" fill="' + hex + '" stroke="rgba(0,0,0,.3)" stroke-width="2"/>').join('') + '</svg>'; };
  G['lg.rotate'] = (ctx) => {
    const L = ctx.level;
    const base = U.pick(POLYS), hex = U.pick(LG().palette).hex;
    const r = L <= 1 ? 1 : U.rand(1, 3);
    const ans = rotP(base, r);
    const seen = new Set([keyP(ans)]);
    const distract = [];
    const tryAdd = (c) => { const k = keyP(c); if (!seen.has(k)) { seen.add(k); distract.push(c); } };
    if (L >= 3) { for (let k = 0; k < 4 && distract.length < 2; k++) tryAdd(rotP(mirP(base), k)); }
    U.shuffle(POLYS.filter((p) => p !== base)).forEach((p) => { if (distract.length < (L <= 2 ? 2 : 3)) tryAdd(rotP(p, U.rand(0, 3))); });
    const opts = U.shuffle([{ v: 'ok', c: ans }].concat(distract.map((c, i) => ({ v: 'd' + i, c }))));
    return {
      kind: 'choice', layout: 'row',
      say: [T('Quina d\'aquestes és la mateixa peça, però girada?', 'Which of these is the same piece, just turned?')],
      prompt: { html: '<div class="bigq">' + polySVG(base, hex, 130) + '</div>' },
      options: opts.map((o) => ({ value: o.v, html: polySVG(o.c, hex, 96) })), answer: 'ok',
      hint: [T('Imagina que gires la peça com el volant d\'un cotxe. Compta els quadrets de cada costat.', 'Imagine turning the piece like a steering wheel. Count the squares on each side.')],
      praise: [T('Molt bona vista!', 'Great eye!')],
    };
  };
  G['lg.analogy'] = (ctx) => {
    const L = ctx.level;
    const rel = U.pick(LG().relations);
    const [p1, p2] = U.sample(rel.pairs, 2);
    const others = U.sample(Array.from(new Set(LG().relations.filter((r) => r !== rel).flatMap((r) => r.pairs.map((p) => p[1])))).filter((e) => e !== p2[1] && e !== p1[1]), L <= 2 ? 2 : 3);
    const opts = U.shuffle([p2[1]].concat(others.filter((o) => o !== p2[1]))).slice(0, L <= 2 ? 3 : 4);
    if (!opts.includes(p2[1])) opts[0] = p2[1];
    return {
      kind: 'choice', layout: 'row',
      say: [T(rel.ca + ' Aquest va amb aquest. I aquest, amb quin va?', rel.en + ' This one goes with this one. And this one goes with which?')],
      prompt: { html: '<div class="analogy"><span class="an-pair">' + emo(p1[0]) + '<b>→</b>' + emo(p1[1]) + '</span><span class="an-sep">·</span><span class="an-pair">' + emo(p2[0]) + '<b>→</b><span class="seq-q">?</span></span></div>' },
      options: U.shuffle(opts).map((e) => ({ value: e, html: emo(e) })), answer: p2[1],
      hint: [T('Pensa què tenen en comú la primera parella.', 'Think about what links the first pair.')],
      praise: [T('Has entès la relació!', 'You understood the link!')],
    };
  };

  /* ---------- Històries, causa i efecte, detectius ---------- */
  G['lg.story'] = (ctx) => { const ex = storyEx(ctx, LG().stories, [3, 3, 4, 5, 6][ctx.level - 1]); delete ex._st; return ex; };
  // Hàbits de cada dia (I4): menys vinyetes i rutines conegudes.
  G['lg.routine'] = (ctx) => {
    const ex = storyEx(ctx, LG().routines, [3, 3, 4, 4, 5][ctx.level - 1]);
    ex.say = [T('Què fem primer? Ordena les vinyetes de «' + ex._st.ca + '».', 'What do we do first? Put the pictures of "' + ex._st.en + '" in order.')];
    ex.hint = [T('Pensa què fas tu cada dia: què va primer i què va al final?', 'Think about what you do every day: what comes first and what comes last?')];
    ex.praise = [T('Molt bé! Així ho fem cada dia.', 'Great! That is how we do it every day.')];
    delete ex._st;
    return ex;
  };
  function storyEx(ctx, list, n) {
    const cand = list.filter((s) => s.steps.length >= n);
    // Dins d'una sessió, primer les històries que encara no han sortit.
    const fresh = cand.filter((s) => !ctx.used.has('st:' + s.id));
    const st = U.pick(fresh.length ? fresh : cand);
    ctx.used.add('st:' + st.id);
    // Agafem n vinyetes repartides al llarg de la història, en ordre.
    const idx = Array.from({ length: n }, (_, k) => Math.round(k * (st.steps.length - 1) / (n - 1)));
    const steps = Array.from(new Set(idx)).map((i) => st.steps[i]);
    const keys = steps.map((_, i) => 's' + i);
    const order = U.shuffle(keys.map((_, i) => i));
    if (order.every((v, i) => v === i)) order.reverse();
    const card = (s) => '<span class="scard"><span class="emo">' + s.e + '</span><small>' + U.esc(isEn() ? s.en : s.ca) + '</small></span>';
    return {
      kind: 'build', style: 'cards', slotNums: true,
      target: keys, tiles: order.map((i) => keys[i]), tilesHtml: order.map((i) => card(steps[i])),
      say: [T('Ordena la història «' + st.ca + '». Què passa primer, què passa després i què passa al final?', 'Put the story "' + st.en + '" in order. What happens first, next and last?')],
      hint: [T('Toca cada vinyeta i pensa: això pot passar abans o després?', 'Look at each picture and think: does this happen before or after?')],
      praise: [T('Has ordenat la història!', 'You put the story in order!')],
      _st: st,
    };
  }
  G['lg.cause'] = (ctx) => {
    const L = ctx.level;
    const c = U.pick(LG().causes);
    const others = U.sample(LG().causes.filter((x) => x !== c), L <= 2 ? 2 : 3);
    const opts = U.shuffle([c].concat(others));
    return {
      kind: 'choice', layout: L >= 3 ? 'list' : 'row',
      say: [T(c.ca + ' Què passarà?', c.en + ' What will happen?')],
      prompt: { html: '<div class="bigq cause"><span class="emo xl">' + c.e + '</span><span class="cause-arrow">➡️</span><span class="seq-q">?</span></div>' },
      options: opts.map((o) => ({ value: o.fe + o.fca, html: '<span class="effect"><span class="emo">' + o.fe + '</span>' + (L >= 3 ? '<small>' + U.esc(isEn() ? o.fen : o.fca) + '</small>' : '') + '</span>', say: [T(o.fca, o.fen)], speaker: L >= 3 })), answer: c.fe + c.fca,
      hint: [T('Imagina-ho. Què passaria de veritat?', 'Imagine it. What would really happen?')],
      praise: [T(c.fca, c.fen)],
    };
  };
  G['lg.deduce'] = (ctx) => {
    const L = ctx.level;
    const nClues = L <= 1 ? 1 : L <= 3 ? 2 : 3;
    const nOpts = [3, 4, 4, 5, 6][L - 1];
    const A = LG().animals;
    for (let tries = 0; tries < 60; tries++) {
      const opts = U.sample(A, nOpts);
      const ans = opts[0];
      const clues = U.shuffle([
        { ok: (a) => a.home === ans.home, ca: 'Viu a ' + LG().homes[ans.home].ca + '.', en: 'It lives in ' + LG().homes[ans.home].en + '.' },
        { ok: (a) => a.legs === ans.legs, ca: ans.legs ? 'Té ' + ans.legs + ' potes.' : 'No té potes.', en: ans.legs ? 'It has ' + ans.legs + ' legs.' : 'It has no legs.' },
        { ok: (a) => a.fly === ans.fly, ca: ans.fly ? 'Pot volar.' : 'No pot volar.', en: ans.fly ? 'It can fly.' : 'It cannot fly.' },
        ans.cover in LG().covers ? { ok: (a) => a.cover === ans.cover, ca: 'Té ' + LG().covers[ans.cover].ca + '.', en: 'It has ' + LG().covers[ans.cover].en + '.' } : null,
      ].filter(Boolean));
      // Busquem un conjunt de pistes que deixi una sola resposta.
      for (let k = 0; k + nClues <= clues.length; k++) {
        const cs = clues.slice(k, k + nClues);
        const left = opts.filter((a) => cs.every((c) => c.ok(a)));
        if (left.length === 1 && (nClues === 1 || opts.filter((a) => cs.slice(0, -1).every((c) => c.ok(a))).length > 1)) {
          return {
            kind: 'choice', layout: 'row',
            say: [T('Endevina quin animal és. Escolta les pistes: ' + cs.map((c) => c.ca).join(' '), 'Guess which animal it is. Listen to the clues: ' + cs.map((c) => c.en).join(' '))],
            prompt: { html: '<div class="clues">' + cs.map((c) => '<span class="clue">🔎 ' + U.esc(isEn() ? c.en : c.ca) + '</span>').join('') + '</div>' },
            options: U.shuffle(opts).map((a) => ({ value: a.e, html: emo(a.e), say: [isEn() ? { text: a.en, lang: 'en' } : { text: a.ca, lang: 'ca' }] })), answer: ans.e,
            hint: [T('Fes servir les pistes una a una per descartar animals.', 'Use the clues one by one to rule out animals.')],
            praise: [T('Era ' + art(ans) + '! Has resolt el misteri!', 'It was the ' + ans.en + '! You solved the mystery!')],
          };
        }
      }
    }
    return G['lg.odd'](ctx);
  };

  /* ---------- Orientació espacial ---------- */
  G['lg.orient'] = (ctx) => {
    const L = ctx.level;
    if (L >= 3 && Math.random() < 0.35) {
      // Cua per entrar: davant / darrere.
      const ks = U.sample(LG().animals.filter((a) => a.legs === 4 || a.legs === 2), 4);
      const i = U.rand(1, 2), front = Math.random() < 0.5;
      const ans = front ? ks[i - 1] : ks[i + 1];
      return {
        kind: 'choice', layout: 'row',
        say: [T('Els animals fan cua per entrar a la casa. Qui hi ha ' + (front ? 'davant ' : 'darrere ') + (ks[i].g === 'f' ? 'de la ' : 'del ') + ks[i].ca + '?', 'The animals are in line to go into the house. Who is ' + (front ? 'in front of' : 'behind') + ' the ' + ks[i].en + '?')],
        prompt: { html: '<div class="queue"><span class="emo q-door">🏠</span>' + ks.map((a) => '<span class="emo q-it">' + a.e + '</span>').join('') + '</div>' },
        options: U.shuffle(ks.filter((a) => a !== ks[i])).map((a) => ({ value: a.e, html: emo(a.e) })), answer: ans.e,
        hint: [T('El que és davant és més a prop de la porta.', 'The one in front is closer to the door.')],
        praise: [T('Molt bé!', 'Great!')],
      };
    }
    const dirs = L <= 1 ? ['up', 'down'] : L <= 2 ? ['left', 'right'] : ['left', 'right', 'up', 'down'];
    const d = U.pick(dirs);
    const center = U.pick(['🌳', '🏠', '🎁', '🛋️']);
    const items = U.sample(LG().seqObjs, 4);
    const pos = { up: items[0], down: items[1], left: items[2], right: items[3] };
    const word = { up: ['a sobre', 'on top of'], down: ['a sota', 'under'], left: ['a l\'esquerra', 'to the left of'], right: ['a la dreta', 'to the right of'] }[d];
    const cname = { '🌳': ['de l\'arbre', 'the tree'], '🏠': ['de la casa', 'the house'], '🎁': ['del regal', 'the present'], '🛋️': ['del sofà', 'the sofa'] }[center];
    const ask = Math.random() < 0.5 || L <= 2;
    return {
      kind: 'choice', layout: 'row',
      say: [ask ? T('Què hi ha ' + word[0] + ' ' + cname[0] + '?', 'What is ' + word[1] + ' ' + cname[1] + '?') : T('Què hi ha ' + word[0] + ' ' + cname[0] + '? Recorda: l\'esquerra és la mà que no fa servir per dibuixar la majoria de gent.', 'What is ' + word[1] + ' ' + cname[1] + '?')],
      prompt: { html: '<div class="cross"><span class="cr-up emo">' + pos.up + '</span><span class="cr-left emo">' + pos.left + '</span><span class="cr-c emo xl">' + center + '</span><span class="cr-right emo">' + pos.right + '</span><span class="cr-down emo">' + pos.down + '</span></div>' },
      options: U.shuffle(items).map((e) => ({ value: e, html: emo(e) })), answer: pos[d],
      hint: [d === 'left' || d === 'right' ? T('Aixeca la mà ' + (d === 'left' ? 'esquerra' : 'dreta') + ' i mira cap a on queda.', 'Raise your ' + (d === 'left' ? 'left' : 'right') + ' hand and see which side it is.') : T(d === 'up' ? 'A sobre és més amunt.' : 'A sota és més avall.', d === 'up' ? 'On top means higher up.' : 'Under means lower down.')],
      praise: [T('Ben orientada!', 'Well done!')],
    };
  };

  /* ---------- Dreta i esquerra (I4) ---------- */
  const LR_FRIENDS = [
    { e: '🐰', f: '🥕', ca: 'el conill', fca: 'la pastanaga', en: 'the bunny', fen: 'the carrot' },
    { e: '🐭', f: '🧀', ca: 'el ratolí', fca: 'el formatge', en: 'the mouse', fen: 'the cheese' },
    { e: '🐶', f: '🦴', ca: 'el gos', fca: 'l\'os', en: 'the dog', fen: 'the bone' },
    { e: '🐝', f: '🌻', ca: 'l\'abella', fca: 'la flor', en: 'the bee', fen: 'the flower' },
    { e: '🐵', f: '🍌', ca: 'el mico', fca: 'el plàtan', en: 'the monkey', fen: 'the banana' },
    { e: '🐱', f: '🐟', ca: 'el gat', fca: 'el peix', en: 'the cat', fen: 'the fish' },
    { e: '🐿️', f: '🌰', ca: 'l\'esquirol', fca: 'la castanya', en: 'the squirrel', fen: 'the chestnut' },
    { e: '🐧', f: '🐟', ca: 'el pingüí', fca: 'el peix', en: 'the penguin', fen: 'the fish' },
  ];
  const SIDE = { left: ['esquerra', 'left', '⬅️', 'l\'esquerra'], right: ['dreta', 'right', '➡️', 'la dreta'] };
  const sideOpts = () => ['left', 'right'].map((d) => ({ value: d, html: (d === 'left' ? emo(SIDE[d][2]) : '') + '<span class="opt-word">' + U.esc(OM.Lt(SIDE[d][0], SIDE[d][1])) + '</span>' + (d === 'right' ? emo(SIDE[d][2]) : ''), say: [T(SIDE[d][0], SIDE[d][1])] }));
  const lrHint = (d) => T('Aixeca la mà ' + SIDE[d][0] + ' i mira cap a quin costat queda.', 'Raise your ' + SIDE[d][1] + ' hand and see which side it is on.');
  const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);
  // Barra de referència: ⬅️ ESQUERRA ······ DRETA ➡️
  const lrBar = () => '<div class="lrrow">' + emo('⬅️') + '<span class="lr-word">' + U.esc(OM.Lt('esquerra', 'left')) + '</span><span class="lr-mid"></span><span class="lr-word">' + U.esc(OM.Lt('dreta', 'right')) + '</span>' + emo('➡️') + '</div>';
  G['lg.lr'] = (ctx) => {
    const L = ctx.level;
    const mode = U.pick(L <= 1 ? ['find'] : L <= 2 ? ['find', 'side'] : L <= 3 ? ['find', 'side', 'row'] : ['side', 'row', 'row']);
    if (mode === 'row') {
      // Fila d'objectes: quin és a la punta de la dreta / de l'esquerra (o el segon, als nivells alts).
      const n = L <= 3 ? 3 : 4;
      const items = U.sample(LG().seqObjs, n);
      const d = U.pick(['left', 'right']);
      const second = L >= 5 && Math.random() < 0.5;
      const pos = d === 'left' ? (second ? 1 : 0) : (second ? n - 2 : n - 1);
      return {
        kind: 'choice', layout: 'row', mode: 'lr-row',
        say: [second ? T('Quin és el segon de la fila, començant per ' + SIDE[d][3] + '?', 'Which one is second in the row, starting from the ' + SIDE[d][1] + '?') : T('Toca el que és a la punta de ' + SIDE[d][3] + ' de la fila.', 'Click the one at the ' + SIDE[d][1] + ' end of the row.')],
        prompt: { html: lrBar() },
        options: items.map((e) => ({ value: e, html: emo(e) })), answer: items[pos],
        hint: [lrHint(d)], praise: [T('Molt bé! Ho has trobat.', 'Great! You found it.')],
      };
    }
    if (mode === 'side') {
      // Un objecte al costat d'un arbre o d'una casa: és a la dreta o a l'esquerra?
      const c = U.pick([['🌳', 'de l\'arbre', 'the tree'], ['🏠', 'de la casa', 'the house'], ['🛝', 'del tobogan', 'the slide'], ['🚗', 'del cotxe', 'the car']]);
      const o = U.pick([['⚽', 'la pilota', 'the ball'], ['🎈', 'el globus', 'the balloon'], ['🧸', 'l\'osset', 'the teddy bear'], ['🌸', 'la flor', 'the flower'], ['🐶', 'el gos', 'the dog'], ['🪣', 'la galleda', 'the bucket']]);
      const d = U.pick(['left', 'right']);
      const scene = '<div class="lrscene"><span class="lr-slot">' + (d === 'left' ? emo(o[0]) : '') + '</span>' + emo(c[0], 'xl') + '<span class="lr-slot">' + (d === 'right' ? emo(o[0]) : '') + '</span></div>';
      return {
        kind: 'choice', layout: 'row', mode: 'lr-side',
        say: [T('On és ' + o[1] + ': a la dreta o a l\'esquerra ' + c[1] + '?', 'Where is ' + o[2] + ': to the right or to the left of ' + c[2] + '?')],
        prompt: { html: scene }, options: sideOpts(), answer: d,
        hint: [lrHint(d)], praise: [T(cap(o[1]) + ' és a ' + SIDE[d][3] + '!', cap(o[2]) + ' is on the ' + SIDE[d][1] + '!')],
      };
    }
    // Cap a on ha d'anar l'animal per trobar el seu menjar?
    const f = U.pick(LR_FRIENDS);
    const d = U.pick(['left', 'right']);
    const decoy = U.pick(['🪨', '🌵', '🍂', '🪵']);
    const far = L >= 2 && Math.random() < 0.5;
    const cells = ['', '', emo(f.e, 'xl'), '', ''];
    const fi = d === 'left' ? (far ? 0 : 1) : (far ? 4 : 3);
    cells[fi] = emo(f.f);
    cells[4 - fi] = emo(decoy);
    return {
      kind: 'choice', layout: 'row', mode: 'lr-find',
      say: [T('Cap a on ha d\'anar ' + f.ca + ' per trobar ' + f.fca + ': cap a la dreta o cap a l\'esquerra?', 'Which way does ' + f.en + ' go to find ' + f.fen + ': right or left?')],
      prompt: { html: '<div class="lrscene">' + cells.map((c) => '<span class="lr-slot">' + c + '</span>').join('') + '</div>' },
      options: sideOpts(), answer: d,
      hint: [lrHint(d)], praise: [T('Cap a ' + SIDE[d][3] + '! Molt bé!', 'To the ' + SIDE[d][1] + '! Well done!')],
    };
  };

  /* ---------- Copiar, simetria, construccions de memòria ---------- */
  function randomGrid(w, h, ncol, fill) {
    const t = Array.from({ length: w * h }, () => (Math.random() < fill ? U.rand(0, ncol - 1) : -1));
    if (t.every((v) => v < 0)) t[0] = 0;
    return t;
  }
  const PAINT_COLS = ['#ef4444', '#3b82f6', '#facc15', '#22c55e', '#a855f7'];
  G['lg.copy'] = (ctx) => {
    const L = ctx.level;
    const [w, h, nc] = [[2, 2, 2], [3, 3, 2], [3, 3, 3], [4, 4, 3], [5, 4, 4]][L - 1];
    const palette = U.sample(PAINT_COLS, nc);
    const target = randomGrid(w, h, nc, L <= 2 ? 0.7 : 0.6);
    const given = L <= 2 ? target.map(() => Math.random() < 0.35) : null;
    if (given) { const free = target.map((v, i) => (v >= 0 && given[i] ? i : -1)).filter((i) => i >= 0); while (target.filter((v, i) => v >= 0 && !given[i]).length < 2 && free.length) given[free.pop()] = false; if (target.filter((v, i) => v >= 0 && !given[i]).length < 1) { target[target.length - 1] = 0; given[target.length - 1] = false; } }
    return {
      kind: 'paint', mode: 'copy', w, h, palette, target, given,
      say: [T('Copia el mosaic. Tria un color i toca els quadres per pintar-los igual que el model.', 'Copy the mosaic. Choose a color and click the squares to paint them like the model.')],
      hint: [T('Ves fila per fila, començant per dalt.', 'Go row by row, starting at the top.')],
      praise: [T('Una còpia perfecta!', 'A perfect copy!')],
    };
  };
  G['lg.copymem'] = (ctx) => {
    const L = ctx.level;
    const [w, h, nc] = [[2, 2, 2], [3, 2, 2], [3, 3, 2], [3, 3, 3], [4, 3, 3]][L - 1];
    const palette = U.sample(PAINT_COLS, nc);
    return {
      kind: 'paint', mode: 'memory', w, h, palette, target: randomGrid(w, h, nc, 0.55),
      say: [T('Mira el model tota l\'estona que vulguis. Quan el recordis, prem el botó i construeix-lo de memòria.', 'Look at the model for as long as you like. When you remember it, press the button and build it from memory.')],
      hint: [T('Torna a mirar el model.', 'Look at the model again.')],
      praise: [T('Quina memòria tan bona!', 'What a good memory!')],
    };
  };
  G['lg.symmetry'] = (ctx) => {
    const L = ctx.level;
    const axis = L >= 5 ? 'both' : L >= 4 && Math.random() < 0.5 ? 'h' : 'v';
    const [w, h] = axis === 'both' ? [4, 4] : axis === 'h' ? [3 + (L >= 4 ? 1 : 0), 4] : [[4, 2], [4, 3], [4, 4], [6, 4], [6, 5]][L - 1];
    const nc = L <= 2 ? 1 : 2;
    const palette = U.sample(PAINT_COLS, nc);
    const target = Array(w * h).fill(-1);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const sx = axis === 'h' ? x : Math.min(x, w - 1 - x), sy = axis === 'v' ? y : Math.min(y, h - 1 - y);
      const seed = (sx * 7 + sy * 13 + w * 3) % 11;
      target[y * w + x] = -2 - seed; // marcador temporal
    }
    // Assignem colors aleatoris a cada classe de simetria.
    const cls = {}; target.forEach((v, i) => { if (!(v in cls)) cls[v] = Math.random() < 0.55 ? U.rand(0, nc - 1) : -1; });
    const fin = target.map((v) => cls[v]);
    if (fin.every((v) => v < 0)) fin[0] = fin[w - 1] = 0;
    // Simetria exacta (el càlcul de classes amb seed pot col·lidir: forcem el mirall).
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const sx = axis === 'h' ? x : Math.min(x, w - 1 - x), sy = axis === 'v' ? y : Math.min(y, h - 1 - y);
      fin[y * w + x] = fin[sy * w + sx];
    }
    const given = fin.map((_, i) => { const x = i % w, y = Math.floor(i / w); return (axis === 'h' ? true : x < w / 2) && (axis === 'v' ? true : y < h / 2); });
    if (fin.every((v, i) => !given[i] || v < 0)) { fin[0] = 0; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const sx = axis === 'h' ? x : Math.min(x, w - 1 - x), sy = axis === 'v' ? y : Math.min(y, h - 1 - y); fin[y * w + x] = fin[sy * w + sx]; } }
    return {
      kind: 'paint', mode: 'mirror', axis, w, h, palette, target: fin, given,
      say: [T(axis === 'both' ? 'Aquest mosaic té dos miralls. Completa les parts que falten perquè quedi igual a cada costat.' : 'Hi ha un mirall màgic al mig. Pinta l\'altra meitat perquè quedi igual, com si fos un reflex.', axis === 'both' ? 'This mosaic has two mirrors. Fill in the missing parts so it matches on every side.' : 'There is a magic mirror in the middle. Paint the other half so it looks the same, like a reflection.')],
      hint: [T('El quadre que toca el mirall té el mateix color a l\'altre costat.', 'A square next to the mirror has the same color on the other side.')],
      praise: [T('Un mirall perfecte!', 'A perfect mirror!')],
    };
  };

  /* ---------- Diferències i objectes amagats ---------- */
  G['lg.diff'] = (ctx) => {
    const L = ctx.level;
    const [cols, rows, nd] = [[3, 2, 1], [3, 3, 2], [4, 3, 3], [4, 3, 4], [5, 3, 5]][L - 1];
    const n = cols * rows;
    const pool = U.sample(LG().seqObjs.concat(LG().hidden), n);
    const types = L <= 1 ? ['gone', 'swap'] : L <= 2 ? ['gone', 'swap', 'color'] : ['gone', 'swap', 'color', 'size', 'flip'];
    const diffAt = U.sample(Array.from({ length: n }, (_, i) => i), nd);
    const mods = {}; diffAt.forEach((i) => { mods[i] = U.pick(types); });
    const cell = (i, side) => {
      const m = side === 'b' ? mods[i] : null;
      let inner = pool[i], cls = '';
      if (m === 'gone') inner = '';
      if (m === 'swap') inner = U.pick(LG().hidden.filter((e) => !pool.includes(e))) || '❓';
      if (m === 'color') cls = ' hue';
      if (m === 'size') cls = ' small';
      if (m === 'flip') cls = ' flipx';
      return '<span class="dcell sp' + cls + '" data-id="' + i + '">' + (inner ? '<span class="emo">' + inner + '</span>' : '') + '</span>';
    };
    // Una escena fixa per partida (les diferències canvien cada vegada).
    const grid = (side) => '<div class="dscene" style="--c:' + cols + '">' + Array.from({ length: n }, (_, i) => cell(i, side)).join('') + '</div>';
    return {
      kind: 'spot', spotClass: 'diffs', scene: '<div class="dpair">' + grid('a') + grid('b') + '</div>', targets: diffAt.map(String), countIcon: '🔍',
      say: [T('Aquests dos dibuixos semblen iguals, però hi ha ' + nd + (nd === 1 ? ' diferència' : ' diferències') + '. Toca-les!', 'These two pictures look the same, but there ' + (nd === 1 ? 'is 1 difference' : 'are ' + nd + ' differences') + '. Click them!')],
      wrongSay: [T('Aquí és igual. Busca una altra cosa.', 'This part is the same. Look for something else.')],
      hint: [T('Compara un quadre de l\'esquerra amb el mateix quadre de la dreta, un per un.', 'Compare each square on the left with the same square on the right, one by one.')],
      praise: [T('Les has trobat totes!', 'You found them all!')],
    };
  };
  G['lg.hidden'] = (ctx) => {
    const L = ctx.level;
    const nT = [1, 2, 2, 3, 3][L - 1];
    const nFill = [8, 12, 16, 22, 28][L - 1];
    const targets = U.sample(LG().hidden, nT);
    const fill = U.sample(LG().seqObjs.concat(LG().hidden).filter((e) => !targets.includes(e)), Math.min(nFill, 30));
    const all = U.shuffle(targets.map((e, k) => ({ e, id: 't' + k })).concat(fill.map((e, k) => ({ e, id: 'f' + k }))));
    // Posicions aleatòries sense que es tapin gaire (graella amb petit desplaçament).
    const C = Math.ceil(Math.sqrt(all.length * 1.6)), R = Math.ceil(all.length / C);
    const slots = U.shuffle(Array.from({ length: C * R }, (_, i) => i)).slice(0, all.length);
    const scene = '<div class="hscene" style="--bg:' + U.pick(['#e9f7ef', '#fff4e6', '#eef2ff', '#fdf2f8']) + '">' + all.map((it, k) => { const s = slots[k]; const x = ((s % C) + 0.5 + (Math.random() - 0.5) * 0.5) / C * 100, y = (Math.floor(s / C) + 0.5 + (Math.random() - 0.5) * 0.4) / R * 100; return '<span class="hit sp" data-id="' + it.id + '" style="left:' + x + '%;top:' + y + '%;transform:translate(-50%,-50%) rotate(' + U.rand(-25, 25) + 'deg);font-size:' + U.rand(L >= 4 ? 30 : 38, 52) + 'px">' + it.e + '</span>'; }).join('') + '</div>';
    return {
      kind: 'spot', spotClass: 'hidden-obj', scene: '<div class="hfind">' + OM.Lt('Busca:', 'Find:') + ' ' + targets.map((e) => '<span class="emo">' + e + '</span>').join(' ') + '</div>' + scene,
      targets: targets.map((_, k) => 't' + k), countIcon: '👀',
      say: [T('Busca aquestes coses amagades a l\'escena i toca-les.', 'Find these hidden things in the picture and click them.')],
      wrongSay: [T('Això no és el que busquem. Mira la llista de dalt.', 'That is not what we are looking for. Check the list at the top.')],
      hint: [T('Mira l\'escena a poc a poc, d\'esquerra a dreta.', 'Look at the picture slowly, from left to right.')],
      praise: [T('Tens ulls de mussol!', 'You have owl eyes!')],
    };
  };

  /* ---------- Laberints, recorreguts i robots ---------- */
  function mazeWalls(w, h) {
    // Laberint perfecte a una graella de caselles (parets = caselles). w, h senars.
    const open = new Set(); const key = (x, y) => x + ',' + y;
    const stack = [[0, 0]]; open.add(key(0, 0));
    while (stack.length) {
      const [x, y] = stack[stack.length - 1];
      const nb = U.shuffle([[2, 0], [-2, 0], [0, 2], [0, -2]]).map(([dx, dy]) => [x + dx, y + dy, x + dx / 2, y + dy / 2]).filter(([nx, ny]) => nx >= 0 && ny >= 0 && nx < w && ny < h && !open.has(key(nx, ny)));
      if (!nb.length) { stack.pop(); continue; }
      const [nx, ny, mx, my] = nb[0];
      open.add(key(mx, my)); open.add(key(nx, ny)); stack.push([nx, ny]);
    }
    const walls = [];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!open.has(key(x, y))) walls.push({ x, y });
    return walls;
  }
  const THEMES = [{ hero: '🐭', goal: '🧀', wall: '🌳' }, { hero: '🐰', goal: '🥕', wall: '🌵' }, { hero: '🐝', goal: '🌻', wall: '🍄' }, { hero: '🐶', goal: '🦴', wall: '🪨' }, { hero: '🐧', goal: '🐟', wall: '🧊' }];
  G['lg.maze'] = (ctx) => {
    const L = ctx.level;
    const [w, h] = [[5, 5], [7, 5], [7, 7], [9, 7], [11, 7]][L - 1];
    const th = U.pick(THEMES);
    let walls = mazeWalls(w, h);
    if (L <= 1) walls = walls.filter(() => Math.random() < 0.7); // més obert al principi
    return {
      kind: 'route', w, h, walls, start: { x: 0, y: 0 }, goal: { x: w - 1, y: h - 1 }, hero: th.hero, goalIcon: th.goal, wallIcon: th.wall,
      say: [T('Ajuda el nostre amic a arribar fins al premi. Fes servir les fletxes o toca el camí.', 'Help our friend reach the prize. Use the arrows or click the path.')],
      hint: [T('Si et quedes encallada, torna enrere i prova un altre camí.', 'If you get stuck, go back and try another way.')],
      praise: [T('Has sortit del laberint!', 'You got out of the maze!')],
    };
  };
  /* Laberints de dreta i esquerra: dues caixes iguals, una a cada costat; la bona és la del costat que diu en Marrac. */
  G['lg.lrmaze'] = (ctx) => {
    const L = ctx.level;
    const f = U.pick(LR_FRIENDS);
    const box = U.pick(['🎁', '📦', '🧺']);
    const d = U.pick(['left', 'right']);
    for (let t = 0; t < 60; t++) {
      let w, h, walls = [], start, left, right;
      if (L <= 1) { w = 7; h = 1; start = { x: 3, y: 0 }; left = { x: 0, y: 0 }; right = { x: 6, y: 0 }; }
      else if (L <= 2) {
        // Forma de T: baixar i, a baix, triar costat.
        w = 7; h = 3; start = { x: 3, y: 0 }; left = { x: 0, y: 2 }; right = { x: 6, y: 2 };
        for (let y = 0; y < 2; y++) for (let x = 0; x < w; x++) if (x !== 3) walls.push({ x, y });
      } else {
        [w, h] = [[5, 5], [9, 5], [9, 7]][L - 3];
        walls = mazeWalls(w, h);
        start = { x: (w - 1) / 2, y: 0 }; left = { x: 0, y: h - 1 }; right = { x: w - 1, y: h - 1 };
      }
      const goal = d === 'left' ? left : right, decoy = d === 'left' ? right : left;
      // El camí bo no pot passar per la caixa del costat equivocat.
      const p = bfs(w, h, walls.concat([decoy]), start, goal);
      if (!p || !p.length) continue;
      const other = d === 'left' ? 'right' : 'left';
      return {
        kind: 'route', mode: 'lr-maze', w, h, walls, start, goal, prompt: { html: lrBar() }, hero: f.e, goalIcon: box, wallIcon: U.pick(['🌳', '🌲', '🌵']),
        decoys: [Object.assign({ icon: box }, decoy)],
        decoySay: ['Aquesta caixa és a ' + SIDE[other][3] + '. Busca la de ' + SIDE[d][3] + '!', 'This box is on the ' + SIDE[other][1] + '. Find the one on the ' + SIDE[d][1] + '!'],
        say: [T('Hi ha dues caixes iguals. ' + cap(f.fca) + ' és a la caixa de ' + SIDE[d][3] + '. Porta ' + f.ca + ' fins a la caixa de ' + SIDE[d][3] + '.', 'There are two boxes that look the same. ' + cap(f.fen) + ' is in the box on the ' + SIDE[d][1] + '. Take ' + f.en + ' to the box on the ' + SIDE[d][1] + '.')],
        hint: [lrHint(d)],
        praise: [T('Has trobat ' + f.fca + '! Era a ' + SIDE[d][3] + '.', 'You found ' + f.fen + '! It was on the ' + SIDE[d][1] + '.')],
      };
    }
    return G['lg.maze'](ctx);
  };
  function bfs(w, h, walls, a, b) {
    const key = (q) => q.x + ',' + q.y; const prev = {}; prev[key(a)] = null; const Q = [a];
    const isW = (x, y) => walls.some((q) => q.x === x && q.y === y);
    while (Q.length) { const q = Q.shift(); if (q.x === b.x && q.y === b.y) break; [[1, 0, 'right'], [-1, 0, 'left'], [0, 1, 'down'], [0, -1, 'up']].forEach(([dx, dy, d]) => { const r = { x: q.x + dx, y: q.y + dy, d }; if (r.x < 0 || r.y < 0 || r.x >= w || r.y >= h || isW(r.x, r.y) || key(r) in prev) return; prev[key(r)] = q; Q.push(r); }); }
    if (!(key(b) in prev)) return null;
    const path = []; let c = Object.assign({}, b);
    while (prev[key(c)]) { const p = prev[key(c)]; const d = c.x > p.x ? 'right' : c.x < p.x ? 'left' : c.y > p.y ? 'down' : 'up'; path.unshift(d); c = p; }
    return path;
  }
  G['lg.route'] = (ctx) => {
    const L = ctx.level;
    const [w, h, nStops, nWalls] = [[5, 4, 1, 3], [5, 5, 2, 5], [6, 5, 2, 7], [7, 5, 3, 9], [7, 6, 3, 11]][L - 1];
    const icons = U.sample(['🍎', '🥕', '🍓', '🧀', '🍄', '🌰', '💎', '⭐'], nStops);
    for (let t = 0; t < 80; t++) {
      const cells = U.shuffle(Array.from({ length: w * h }, (_, i) => ({ x: i % w, y: Math.floor(i / w) })));
      const start = cells[0], goal = cells[1], stops = cells.slice(2, 2 + nStops).map((c, k) => Object.assign({ icon: icons[k] }, c));
      const walls = cells.slice(2 + nStops, 2 + nStops + nWalls);
      const pts = [start].concat(stops, [goal]);
      let ok = true, len = 0;
      // Cada tram s'ha de poder fer sense trepitjar les parades següents ni la casa.
      for (let k = 0; k < pts.length - 1; k++) { const block = walls.concat(pts.slice(k + 2)); const p = bfs(w, h, block, pts[k], pts[k + 1]); if (!p || !p.length) { ok = false; break; } len += p.length; }
      if (!ok || len < 4) continue;
      const th = U.pick(THEMES);
      return {
        kind: 'route', w, h, walls, start, goal, stops, hero: th.hero, goalIcon: '🏠', wallIcon: '🌳',
        say: [T('Recull les coses en ordre, seguint els números, i després torna a casa.', 'Collect the things in order, following the numbers, and then go home.')],
        hint: [T('Primer ves al número 1. Pensa el camí més curt.', 'First go to number 1. Think of the shortest way.')],
        praise: [T('Recorregut perfecte!', 'Perfect route!')],
      };
    }
    return G['lg.maze'](ctx);
  };
  G['lg.code'] = (ctx) => {
    const L = ctx.level;
    const [w, h, nWalls, nGems, loops] = [[4, 1, 0, 0, false], [4, 3, 0, 0, false], [5, 4, 3, 0, false], [5, 4, 3, 2, true], [6, 5, 5, 2, true]][L - 1];
    const th = U.pick([{ hero: '🤖', goal: '🔋' }, { hero: '🚀', goal: '🪐' }, { hero: '🐢', goal: '🥬' }, { hero: '🐞', goal: '🌼' }]);
    for (let t = 0; t < 120; t++) {
      const cells = U.shuffle(Array.from({ length: w * h }, (_, i) => ({ x: i % w, y: Math.floor(i / w) })));
      const start = L <= 1 ? { x: 0, y: 0 } : cells[0];
      const goal = L <= 1 ? { x: U.rand(2, 3), y: 0 } : cells[1];
      if (start.x === goal.x && start.y === goal.y) continue;
      const free = cells.filter((c) => !(c.x === start.x && c.y === start.y) && !(c.x === goal.x && c.y === goal.y));
      const gems = free.slice(0, nGems), walls = free.slice(nGems, nGems + nWalls);
      const pts = [start].concat(gems, [goal]);
      let sol = [], ok = true;
      for (let k = 0; k < pts.length - 1; k++) { const p = bfs(w, h, walls, pts[k], pts[k + 1]); if (!p || !p.length) { ok = false; break; } sol = sol.concat(p); }
      if (!ok || sol.length < (L <= 1 ? 2 : 3) || sol.length > 10) continue;
      const blocks = loops ? sol.reduce((a, d) => { const l = a[a.length - 1]; if (l && l.d === d && l.n < 3) l.n++; else a.push({ d, n: 1 }); return a; }, []).length : sol.length;
      return {
        kind: 'code', w, h, start, goal, walls, gems, loops, solution: sol, maxLen: blocks + (L <= 2 ? 3 : 1), hero: th.hero, goalIcon: th.goal,
        say: [loops ? T('Programa el robot! Posa fletxes en ordre. El botó per dos fa que la fletxa es repeteixi. Recull els diamants i arriba a la meta. Quan acabis, prem Endavant.', 'Program the robot! Put arrows in order. The times two button repeats an arrow. Collect the gems and reach the goal. When you finish, press Go.') : T('Programa el teu amic: posa les fletxes en ordre per arribar a la meta i després prem Endavant.', 'Program your friend: put the arrows in order to reach the goal and then press Go.')],
        hint: [T('Compta les caselles que ha de caminar en cada direcció.', 'Count the squares it has to walk in each direction.')],
        praise: [T('Programa perfecte!', 'Perfect program!')],
      };
    }
    return G['lg.maze'](ctx);
  };

  /* ---------- Sudoku ---------- */
  G['lg.sudoku'] = (ctx) => {
    const L = ctx.level;
    const n = L <= 2 ? 3 : 4;
    const animals = ctx.unit && ctx.unit.id === 'lg-sudoku2';
    let sol;
    if (n === 3) { const b = [[0, 1, 2], [1, 2, 0], [2, 0, 1]]; const rp = U.shuffle([0, 1, 2]), cp = U.shuffle([0, 1, 2]), sp = U.shuffle([0, 1, 2]); sol = []; for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) sol.push(sp[b[rp[r]][cp[c]]]); }
    else {
      const b = [[0, 1, 2, 3], [2, 3, 0, 1], [1, 0, 3, 2], [3, 2, 1, 0]];
      const band = U.shuffle([0, 1]), stack = U.shuffle([0, 1]);
      const rows = band.flatMap((bb) => U.shuffle([0, 1]).map((r) => bb * 2 + r)), cols = stack.flatMap((ss) => U.shuffle([0, 1]).map((c) => ss * 2 + c));
      const sp = U.shuffle([0, 1, 2, 3]); sol = []; for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) sol.push(sp[b[rows[r]][cols[c]]]);
    }
    const empties = [2, 4, 6, 8, 10][L - 1];
    const holes = new Set(U.sample(Array.from({ length: n * n }, (_, i) => i), empties));
    const symbols = animals ? U.sample(['🐼', '🐸', '🦊', '🐷', '🐱', '🐵'], n).map((e) => '<span class="emo">' + e + '</span>') : (Math.random() < 0.5 || L <= 2 ? pal(n).map((c) => dot(c.hex, 46)) : U.sample(SHAPES, n).map((s, i) => sh(s, LG().palette[i].hex, 46)));
    return {
      kind: 'sudoku', n, symbols, solution: sol, given: sol.map((_, i) => !holes.has(i)), boxes: n === 4 && L >= 4,
      say: [T('Sudoku! A cada fila i a cada columna hi ha d\'haver un de cada, sense repetir' + (n === 4 && L >= 4 ? ', i també a cada quadrat de quatre' : '') + '. Tria un dibuix i toca on va.', 'Sudoku! Each row and each column needs one of each, with no repeats' + (n === 4 && L >= 4 ? ', and each box of four too' : '') + '. Choose a picture and click where it goes.')],
      hint: [T('Busca una fila on només falti un dibuix.', 'Find a row where only one picture is missing.')],
      praise: [T('Sudoku resolt!', 'Sudoku solved!')],
    };
  };

  /* ---------- Trencaclosques, peça que falta, tangram ---------- */
  G['lg.puzzle'] = (ctx) => {
    const L = ctx.level;
    const [rows, cols] = [[2, 2], [2, 3], [3, 3], [3, 4], [4, 4]][L - 1];
    const fresh = LG().pictures.filter((p) => !(ctx.used && ctx.used.has('pz:' + p.id)));
    const pic = U.pick(fresh.length ? fresh : LG().pictures);
    if (ctx.used) ctx.used.add('pz:' + pic.id);
    const aw = 480, ah = 360;
    // v2.15.1: sempre hi ha el dibuix de model i el dibuix de fons al tauler (més fluix com més nivell).
    return {
      kind: 'puzzle', rows, cols, aw, ah, art: pictureArt(pic, aw, ah), ghost: [0.5, 0.42, 0.34, 0.27, 0.22][L - 1], model: true, rotate: L >= 5,
      say: [T('Fes el trencaclosques! Mira el dibuix de model. Toca una peça i després el lloc on va, o arrossega-la.', 'Do the puzzle! Look at the picture. Click a piece and then where it goes, or drag it.')],
      hint: [T('Mira quina part del dibuix és la peça: un ull, la boca, una roda... i busca-la al model.', 'Look at which part of the picture the piece shows: an eye, the mouth, a wheel... and find it in the model.')],
      praise: [T('Trencaclosques acabat!', 'Puzzle finished!')],
    };
  };
  G['lg.piece'] = (ctx) => {
    const L = ctx.level;
    const [rows, cols] = [[2, 2], [2, 3], [3, 3], [3, 3], [3, 4]][L - 1];
    const pic = U.pick(LG().pictures);
    const aw = 360, ah = 270, pw = aw / cols, ph = ah / rows;
    const art = pictureArt(pic, aw, ah);
    const hole = U.rand(0, rows * cols - 1);
    const piece = (i, rot) => '<span class="pz-opt" style="width:' + pw + 'px;height:' + ph + 'px;transform:rotate(' + (rot || 0) + 'deg)"><span class="pz-art" style="width:' + aw + 'px;height:' + ah + 'px;transform:translate(' + (-(i % cols) * pw) + 'px,' + (-Math.floor(i / cols) * ph) + 'px)">' + art + '</span></span>';
    const others = U.sample(Array.from({ length: rows * cols }, (_, i) => i).filter((i) => i !== hole), L <= 2 ? 2 : 3);
    const opts = U.shuffle([{ v: 'ok', h: piece(hole) }].concat(others.map((i, k) => ({ v: 'd' + k, h: piece(i) }))).concat(L >= 4 ? [{ v: 'r', h: piece(hole, 180) }] : []));
    return {
      kind: 'choice', layout: 'row',
      say: [T('Al dibuix li falta una peça. Quina és la que hi encaixa?', 'A piece is missing from the picture. Which one fits?')],
      prompt: { html: '<div class="pz-hole" style="width:' + aw + 'px;height:' + ah + 'px">' + art + '<span class="pz-gap" style="left:' + (hole % cols) * pw + 'px;top:' + Math.floor(hole / cols) * ph + 'px;width:' + pw + 'px;height:' + ph + 'px"></span></div>' },
      options: opts.map((o) => ({ value: o.v, html: o.h })), answer: 'ok',
      hint: [T('Mira què hi ha al voltant del forat: quins colors i dibuixos continuen?', 'Look around the hole: which colors and pictures continue?')],
      praise: [T('Encaixa perfectament!', 'It fits perfectly!')],
    };
  };
  G['lg.tangram'] = (ctx) => {
    const L = ctx.level;
    const figs = LG().tangram;
    const fig = U.pick(L <= 1 ? figs.slice(0, 2) : L <= 2 ? figs.slice(0, 3) : L <= 3 ? figs.slice(1, 4) : figs.slice(2));
    return {
      kind: 'fit', slots: U.clone(fig.slots), outlines: L <= 3,
      say: [T('Tangram! Construeix ' + fig.ca + ' amb les peces. Tria una peça, gira-la si cal i toca el lloc on va.', 'Tangram! Build ' + fig.en + ' with the pieces. Choose a piece, turn it if needed, and click where it goes.')],
      hint: [T('Comença per la peça més gran.', 'Start with the biggest piece.')],
      praise: [T('Has construït ' + fig.ca + '!', 'You built ' + fig.en + '!')],
    };
  };

  /* ---------- Cubs i taules lògiques ---------- */
  function isoSVG(heights, cols) {
    // Torres de cubs en perspectiva isomètrica (files de davant a darrere).
    const s = 26, dx = s * 0.87, dy = s * 0.5;
    const rows = Math.ceil(heights.length / cols);
    const cube = (x, y, z) => {
      const cx = 160 + (x - y) * dx, cy = 210 + (x + y) * dy - z * s;
      const top = [[cx, cy - s], [cx + dx, cy - s + dy], [cx, cy - s + 2 * dy], [cx - dx, cy - s + dy]];
      const left = [[cx - dx, cy - s + dy], [cx, cy - s + 2 * dy], [cx, cy + 2 * dy], [cx - dx, cy + dy]];
      const right = [[cx + dx, cy - s + dy], [cx, cy - s + 2 * dy], [cx, cy + 2 * dy], [cx + dx, cy + dy]];
      const P = (pts, f) => '<polygon points="' + pts.map((p) => p.join(',')).join(' ') + '" fill="' + f + '" stroke="#3b2f7a" stroke-width="1.5"/>';
      return P(top, '#a5b4fc') + P(left, '#6366f1') + P(right, '#818cf8');
    };
    const cubes = [];
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) for (let z = 0; z < (heights[y * cols + x] || 0); z++) cubes.push([x, y, z]);
    cubes.sort((a, b) => (a[0] + a[1]) - (b[0] + b[1]) || a[2] - b[2]);
    return '<svg class="iso" viewBox="0 0 320 300" width="320" height="300">' + cubes.map(([x, y, z]) => cube(x, y, z)).join('') + '</svg>';
  }
  G['lg.cubes'] = (ctx) => {
    const L = ctx.level;
    const [cols, rows, maxH] = [[1, 1, 4], [3, 1, 3], [3, 1, 4], [2, 2, 3], [3, 2, 3]][L - 1];
    // Les torres de darrere són iguals o més altes, perquè es vegin tots els cubs.
    const heights = [];
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) heights.push(U.rand(1, maxH));
    if (rows > 1) for (let x = 0; x < cols; x++) { if (heights[x] < heights[cols + x]) { const t = heights[x]; heights[x] = heights[cols + x]; heights[cols + x] = t; } }
    const total = heights.reduce((a, b) => a + b, 0);
    return {
      kind: 'choice', layout: 'nums',
      say: [T('Quants cubs hi ha en total? Recorda que els de sota també compten.', 'How many cubes are there in total? Remember the ones underneath count too.')],
      prompt: { html: '<div class="isobox">' + isoSVG(heights, cols) + '</div>' },
      options: U.numOptions(total, 4, 1, total + 4).map((v) => ({ value: v, html: '<span class="num">' + v + '</span>', key: String(v).length === 1 ? String(v) : null })), answer: total, keys: true,
      hint: [T('Compta torre per torre: quants cubs té cada torre?', 'Count tower by tower: how many cubes does each tower have?')],
      praise: [T('N\'hi ha ' + total + '!', 'There are ' + total + '!')],
    };
  };
  G['lg.matrix'] = (ctx) => {
    const L = ctx.level;
    const n = L <= 2 ? 2 : 3;
    const cols = pal(n).map((c) => c.hex), shps = U.sample(SHAPES, n);
    const cell = (r, c) => (L >= 5 ? { s: shps[c], c: cols[r], k: c + 1 } : { s: shps[c], c: cols[r], k: 1 });
    const hole = [U.rand(0, n - 1), U.rand(0, n - 1)];
    const render = (o, size) => '<span class="mx-c">' + Array.from({ length: o.k }, () => sh(o.s, o.c, size / (o.k > 1 ? 1.6 : 1))).join('') + '</span>';
    const key = (o) => o.s + o.c + o.k;
    const ans = cell(hole[0], hole[1]);
    const pool = []; for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) pool.push(cell(r, c));
    const extra = { s: U.pick(SHAPES.filter((s) => !shps.includes(s))), c: cols[hole[0]], k: ans.k };
    const opts = U.shuffle([ans].concat(U.sample(pool.filter((o) => key(o) !== key(ans)), L <= 2 ? 2 : 2), [extra])).slice(0, 4);
    if (!opts.some((o) => key(o) === key(ans))) opts[0] = ans;
    let grid = '<div class="matrix" style="--n:' + n + '">';
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) grid += r === hole[0] && c === hole[1] ? '<span class="mx-cell q">?</span>' : '<span class="mx-cell">' + render(cell(r, c), 54) + '</span>';
    grid += '</div>';
    return {
      kind: 'choice', layout: 'row',
      say: [T('A cada fila tot té el mateix color i a cada columna, la mateixa forma. Quina peça falta?', 'In each row everything has the same color, and in each column the same shape. Which piece is missing?')],
      prompt: { html: grid },
      options: U.shuffle(opts).map((o) => ({ value: key(o), html: render(o, 64) })), answer: key(ans),
      hint: [T('Mira la fila: quin color ha de ser? Mira la columna: quina forma ha de tenir?', 'Look at the row: what color? Look at the column: what shape?')],
      praise: [T('Taula completa!', 'Table complete!')],
    };
  };

  Object.assign(OM.gen, G);
})();
