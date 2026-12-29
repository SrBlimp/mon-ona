/* Components de la varietat de les parades (v2.9): laberint de respostes i bombolles.
 * Mateix contracte que widgets.js: (ex, root, ctl) → { key, hint, reveal, destroy? }.
 * Es poden fer amb les fletxes, amb clics o tocant (tocar una casella hi porta el drac pel camí). Sense límit de temps. */
(function () {
  'use strict';
  const OM = window.OM;
  const U = OM.util;
  const W = OM.widgets;
  const promptBox = (ex, root, ctl) => W._promptBox(ex, root, ctl);
  const L = (c, e) => OM.L(c, e);
  const sayL = (c, e) => OM.speech.say([L(c, e)]);
  const flash = (el, cls, ms) => { if (!el) return; el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); setTimeout(() => el.classList.remove(cls), ms || 650); };

  /** Escala el contingut d'una opció perquè càpiga dins de la seva caixa (casella o bombolla). */
  function fitInside(el, box, boxH) {
    const inner = el.firstElementChild;
    if (!inner) return;
    const w = inner.offsetWidth || 1, h = inner.offsetHeight || 1;   // offsetWidth no depèn de la transformació
    const s = Math.min(1, box / w, (boxH || box) / h);
    inner.style.transform = 'translate(-50%, -50%) scale(' + s.toFixed(3) + ')';
  }

  /* =====================================================================
   * LABERINT DE RESPOSTES
   *   ex.targets: [{html, value}] (una sola = resposta bona; diverses + ex.ordered = recollir-les en ordre)
   *   ex.decoys: [{html, value, say?}] (respostes que no són)
   * ===================================================================== */
  function makeMaze(w, h) {
    const cells = Array.from({ length: h }, () => Array.from({ length: w }, () => ({ n: 1, s: 1, e: 1, w: 1, v: 0 })));
    const stack = [[0, 0]]; cells[0][0].v = 1;
    while (stack.length) {
      const [x, y] = stack[stack.length - 1];
      const nb = [[x, y - 1, 'n', 's'], [x + 1, y, 'e', 'w'], [x, y + 1, 's', 'n'], [x - 1, y, 'w', 'e']].filter(([a, b]) => a >= 0 && b >= 0 && a < w && b < h && !cells[b][a].v);
      if (!nb.length) { stack.pop(); continue; }
      const [a, b, d, o] = U.pick(nb);
      cells[y][x][d] = 0; cells[b][a][o] = 0; cells[b][a].v = 1;
      stack.push([a, b]);
    }
    // Alguns passadissos extra perquè no sigui frustrant.
    for (let i = 0; i < Math.floor(w * h / 7); i++) {
      const x = U.rand(0, w - 2), y = U.rand(0, h - 1);
      cells[y][x].e = 0; cells[y][x + 1].w = 0;
    }
    return cells;
  }
  const DIRS = [[0, -1, 'n'], [0, 1, 's'], [-1, 0, 'w'], [1, 0, 'e']];
  /** Camí (llista de caselles) de a fins a b sense passar per les caselles bloquejades. */
  function path(cells, a, b, blocked) {
    const Wd = cells[0].length, Hd = cells.length, key = (x, y) => x + ',' + y;
    const prev = {}; prev[key(a.x, a.y)] = null; const Q = [a];
    while (Q.length) {
      const q = Q.shift();
      if (q.x === b.x && q.y === b.y) break;
      const c = cells[q.y][q.x];
      DIRS.forEach(([dx, dy, wl]) => {
        const r = { x: q.x + dx, y: q.y + dy }, k = key(r.x, r.y);
        if (c[wl] || r.x < 0 || r.y < 0 || r.x >= Wd || r.y >= Hd || k in prev) return;
        if (blocked && blocked.has(k) && !(r.x === b.x && r.y === b.y)) return;
        prev[k] = q; Q.push(r);
      });
    }
    if (!(key(b.x, b.y) in prev)) return null;
    const out = []; let c = b;
    while (c && !(c.x === a.x && c.y === a.y)) { out.unshift({ x: c.x, y: c.y }); c = prev[key(c.x, c.y)]; }
    return out;
  }

  W.qmaze = function (ex, root, ctl) {
    promptBox(ex, root, ctl);
    const all = ex.targets.map((t, i) => ({ o: t, target: true, ord: i })).concat((ex.decoys || []).map((d) => ({ o: d, target: false })));
    const n = all.length;
    const lvl = ex.level || 1;
    let [w, h] = [[5, 3], [5, 4], [6, 4], [7, 4], [7, 5]][U.clamp(lvl, 1, 5) - 1];
    const exits = !!ex.exits;
    if (exits) { h = Math.max(h, n <= 2 ? 3 : n + 1); w = Math.max(4, w - 1); }
    else while (w * h < n * (ex.ordered ? 4 : 3) + 5) { if (w <= h + 2) w++; else h++; }
    // Col·locació: carrerons sense sortida primer; cada element s'ha de poder assolir sense trepitjar-ne cap altre.
    // Amb sortides (respostes llargues), les respostes són targetes a la dreta i cada una té una porta a l'última columna.
    const doorRows = exits ? Array.from({ length: n }, (_, i) => Math.round((i + 0.5) * h / n - 0.5)) : null;
    const order = U.shuffle(all.map((_, i) => i));
    let cells = null, spots = null;
    for (let t = 0; t < 120 && !spots; t++) {
      cells = makeMaze(w, h);
      let cand;
      if (exits) cand = doorRows.map((y) => ({ x: w - 1, y }));
      else {
        const dead = [], other = [];
        cells.forEach((row, y) => row.forEach((c, x) => { if (x + y < 2) return; ((c.n + c.s + c.e + c.w) === 3 ? dead : other).push({ x, y }); }));
        cand = U.shuffle(dead).concat(U.shuffle(other)).slice(0, n);
      }
      if (cand.length < n) continue;
      const blocked = new Set(cand.map((q) => q.x + ',' + q.y));
      if (cand.every((q) => path(cells, { x: 0, y: 0 }, q, blocked))) spots = cand;
    }
    if (!spots) {   // sense parets interiors: sempre es pot
      cells = cells.map((row, y) => row.map((_, x) => ({ n: y === 0 ? 1 : 0, s: y === h - 1 ? 1 : 0, w: x === 0 ? 1 : 0, e: x === w - 1 ? 1 : 0 })));
      spots = exits ? doorRows.map((y) => ({ x: w - 1, y })) : U.shuffle(cells.flatMap((row, y) => row.map((_, x) => ({ x, y })))).filter((q) => q.x + q.y >= 2).slice(0, n);
    }
    if (exits) spots.forEach((q) => { cells[q.y][q.x].e = 0; });
    all.forEach((it, i) => { const sp = spots[order[i]]; it.x = sp.x; it.y = sp.y; it.state = ''; });

    const wrap = U.h('<div class="qmazebox"><div class="qmz" style="--w:' + w + ';--h:' + h + '"></div>' +
      '<div class="apad"><button class="ak nav-item" data-d="up" aria-label="Amunt">⬆️</button><div><button class="ak nav-item" data-d="left" aria-label="Esquerra">⬅️</button><button class="ak nav-item" data-d="down" aria-label="Avall">⬇️</button><button class="ak nav-item" data-d="right" aria-label="Dreta">➡️</button></div></div></div>');
    root.appendChild(wrap);
    const grid = U.$('.qmz', wrap);
    cells.forEach((row, y) => row.forEach((c, x) => {
      grid.appendChild(U.h('<span class="qmc' + (c.n ? ' bn' : '') + (c.s ? ' bs' : '') + (c.e ? ' be' : '') + (c.w ? ' bw' : '') + '" data-x="' + x + '" data-y="' + y + '" style="--x:' + x + ';--y:' + y + '"></span>'));
    }));
    all.forEach((it, i) => {
      if (exits) {
        it.el = U.h('<span class="qmi door" data-i="' + i + '" data-x="' + it.x + '" data-y="' + it.y + '" style="--x:' + it.x + ';--y:' + it.y + '"><span class="qo-in">🚪</span></span>');
        it.card = U.h('<span class="qmcard" data-i="' + i + '" data-x="' + it.x + '" data-y="' + it.y + '" style="--y:' + ((doorRows.indexOf(it.y) + 0.5) * h / n - 0.5) + '"><span class="qo-in">' + it.o.html + '</span></span>');   // repartides per igual: les portes poden ser en files seguides, i les targetes es taparien
        grid.appendChild(it.card);
      } else it.el = U.h('<span class="qmi" data-i="' + i + '" data-x="' + it.x + '" data-y="' + it.y + '" style="--x:' + it.x + ';--y:' + it.y + '"><span class="qo-in">' + it.o.html + '</span></span>');
      grid.appendChild(it.el);
    });
    const mark = (it, cls) => { it.el.classList.add(cls); if (it.card) it.card.classList.add(cls); };
    const fl = (it, cls, ms) => { flash(it.el, cls, ms); if (it.card) flash(it.card, cls, ms); };
    grid.appendChild(U.h('<span class="qmgoal" style="--x:0;--y:0">🚩</span>'));
    const hero = U.h('<span class="qmh">' + OM.mascot.svg() + '</span>');
    grid.appendChild(hero);
    let p = { x: 0, y: 0 }, next = 0, done = false, walking = 0;
    const place = () => { hero.style.setProperty('--x', p.x); hero.style.setProperty('--y', p.y); };
    place();

    // Mida de les caselles segons l'espai disponible (ordinador, tauleta o mòbil).
    function layout() {
      const wide = window.innerWidth >= 900 && window.innerWidth > window.innerHeight * 1.05;
      const rw = (root.clientWidth || wrap.clientWidth || 800) - (wide ? 270 : 16);
      const cardW = exits ? Math.round(U.clamp(rw * 0.36, 120, 300)) : 0;
      const top = grid.getBoundingClientRect().top;
      const avH = Math.max(150, window.innerHeight - Math.max(0, top) - 24 - (wide ? 0 : 176));
      const c = Math.round(U.clamp(Math.min((rw - (exits ? cardW + 16 : 0)) / w, avH / h), 40, 96));
      grid.style.setProperty('--c', c + 'px');
      if (exits) {
        const cardH = c * h / n - 8;
        grid.style.setProperty('--cw', cardW + 'px'); grid.style.setProperty('--ch', Math.round(cardH) + 'px');
        grid.style.marginRight = (cardW + 16) + 'px';
        all.forEach((it) => { fitInside(it.el, c * 0.5); fitInside(it.card, cardW - 16, cardH - 10); });
      } else all.forEach((it) => fitInside(it.el, c - 12));
    }
    layout();
    requestAnimationFrame(layout);
    const onResize = () => layout();
    window.addEventListener('resize', onResize);

    const itemAt = (x, y) => all.find((it) => it.x === x && it.y === y && it.state !== 'got' && it.state !== 'tried');
    function bonk() { hero.classList.remove('bonk'); void hero.offsetWidth; hero.classList.add('bonk'); OM.sound.play('click'); }
    /** Intenta entrar a la casella q. Retorna false si s'ha d'aturar (paret o element). */
    function enter(q) {
      const it = itemAt(q.x, q.y);
      if (it) {
        const ok = it.target && (!ex.ordered || it.ord === next);
        if (!ok) {
          if (it.target) {   // peça bona però encara no li toca
            fl(it, 'bad');
            ctl.answer(false, { el: it.el, silent: true });
            sayL('Aquesta encara no. Quina va abans?', 'Not this one yet. Which one comes first?');
          } else {
            it.state = 'tried'; mark(it, 'tried');
            fl(it, 'bad');
            if (it.o.say) OM.speech.say(it.o.say);
            ctl.answer(false, { el: it.el, silent: !!it.o.say });
          }
          return false;
        }
        p = q; place(); OM.sound.play('coin');
        it.state = 'got'; mark(it, 'got');
        next++;
        if (!ex.ordered || next >= ex.targets.length) { done = true; hero.classList.add('arrived'); ctl.answer(true, { el: it.el }); }
        else if (it.o.say) OM.speech.say(it.o.say);
        return false;
      }
      p = q; place(); OM.sound.play('jump');
      return true;
    }
    function step(dx, dy, wl) {
      if (done) return false;
      if (cells[p.y][p.x][wl]) { bonk(); return false; }
      const q = { x: p.x + dx, y: p.y + dy };
      if (q.x < 0 || q.y < 0 || q.x >= w || q.y >= h) { bonk(); return false; }
      return enter(q);
    }
    async function walkTo(tx, ty) {
      if (done) return;
      const my = ++walking;
      const blocked = new Set(all.filter((it) => it.state !== 'got' && it.state !== 'tried').map((it) => it.x + ',' + it.y));
      const route = path(cells, p, { x: tx, y: ty }, blocked);
      if (!route) { bonk(); return; }
      for (const q of route) {
        if (my !== walking || done) return;
        const d = DIRS.find(([dx, dy]) => q.x - p.x === dx && q.y - p.y === dy);
        if (!d || !step(d[0], d[1], d[2])) return;
        await U.sleep(110);
      }
    }
    const quiet = exits && W._givesAway({ area: ex.area, say: ex.say, prompt: ex.prompt, answer: ex.answer, options: all.map((it) => it.o) });
    grid.addEventListener('click', (e) => {
      const t = e.target.closest('.qmc, .qmi, .qmcard');
      if (!t) return;
      const c = t.classList.contains('qmcard') && all[+t.dataset.i];
      if (c && c.o.say && !c.heard && !quiet && !done) { c.heard = true; fl(c, 'glow', 900); OM.speech.say(c.o.say); return; }   // v2.29: el primer toc llegeix la resposta; el segon hi va
      walkTo(+t.dataset.x, +t.dataset.y);
    });
    U.$$('.ak', wrap).forEach((b) => { b.onclick = () => { walking++; const d = { up: DIRS[0], down: DIRS[1], left: DIRS[2], right: DIRS[3] }[b.dataset.d]; step(d[0], d[1], d[2]); }; });
    const goalItem = () => all.find((it) => it.target && it.state !== 'got' && (!ex.ordered || it.ord === next));
    return {
      key(e) {
        const d = { ArrowUp: DIRS[0], ArrowDown: DIRS[1], ArrowLeft: DIRS[2], ArrowRight: DIRS[3] }[e.key];
        if (d) { walking++; step(d[0], d[1], d[2]); return true; }
        return false;
      },
      hint(level) {
        const g = goalItem(); if (!g) return;
        const blocked = new Set(all.filter((it) => it !== g && it.state !== 'got' && it.state !== 'tried').map((it) => it.x + ',' + it.y));
        const r = path(cells, p, g, blocked) || [];
        r.slice(0, (level || 1) >= 3 ? 99 : 4).forEach((q) => flash(U.$('.qmc[data-x="' + q.x + '"][data-y="' + q.y + '"]', grid), 'glow', 1800));
        if ((level || 1) >= 2) fl(g, 'glow', 1800);
      },
      reveal() {
        done = true;
        all.filter((it) => it.target).forEach((it) => { it.state = 'got'; mark(it, 'got'); mark(it, 'reveal'); });
        const last = all.filter((it) => it.target).pop(); p = { x: last.x, y: last.y }; place();
      },
      destroy() { done = true; window.removeEventListener('resize', onResize); },
      _solve: () => { const g = goalItem(); return g ? walkTo(g.x, g.y) : null; },   // per a les proves
    };
  };

  /* =====================================================================
   * BOMBOLLES: les respostes suren dins de bombolles; cal rebentar la bona.
   *   ex.options: [{html, value, say?}], ex.answer
   * ===================================================================== */
  W.qpop = function (ex, root, ctl) {
    promptBox(ex, root, ctl);
    const n = ex.options.length;
    const written = ex.options.some((o) => /\p{L}{3}/u.test(o.html.replace(/<[^>]+>/g, '')));   // respostes escrites: bombolles allargades com globus de còmic
    const wrap = U.h('<div class="qpopbox n' + n + (written ? ' wide' : '') + '"></div>');
    root.appendChild(wrap);
    let locked = false;
    const bubbles = ex.options.map((o, i) => {
      const b = U.h('<button class="qbub nav-item" data-i="' + i + '" style="--d:' + (2.6 + Math.random() * 1.6).toFixed(2) + 's;--dl:-' + (Math.random() * 2).toFixed(2) + 's;--dy:' + (written ? U.rand(-4, 4) : U.rand(-18, 18)) + 'px">' +
        '<span class="qo-in">' + o.html + '</span>' + (n <= 9 ? '<span class="kbd">' + (i + 1) + '</span>' : '') + '</button>');
      b.onclick = () => ch.pick(i);
      wrap.appendChild(b);
      return b;
    });
    const ch = W._chooser(root, bubbles, { say: (i) => W._optionSay(ex, ex.options[i]), answer: choose, locked: () => locked });
    const nat = bubbles.map((b) => { const i = b.firstElementChild; return { w: i.offsetWidth, h: i.offsetHeight }; });
    if (nat.some((q) => q.w > 170 || q.w > q.h * 1.6)) wrap.classList.add('wide');
    const size = () => bubbles.forEach((bb) => { const wide = wrap.classList.contains('wide'); fitInside(bb, bb.clientWidth * (wide ? 0.84 : 0.66), bb.clientHeight * (wide ? 0.62 : 0.66)); });
    size(); requestAnimationFrame(size);
    window.addEventListener('resize', size);
    function choose(i) {
      const b = bubbles[i];
      if (locked || b.disabled) return;
      const o = ex.options[i];
      if (String(o.value) === String(ex.answer)) {
        locked = true;
        b.classList.add('popped');
        OM.sound.play('pop');
        bubbles.forEach((x) => { if (x !== b) x.classList.add('dim'); });
        ctl.answer(true, { el: b });
      } else {
        b.disabled = true; b.classList.add('tried');
        flash(b, 'wrong', 600);
        if (o.say) OM.speech.say(o.say);
        ctl.answer(false, { el: b });
      }
    }
    const correct = () => bubbles[ex.options.findIndex((o) => String(o.value) === String(ex.answer))];
    setTimeout(() => { if (bubbles[0] && !document.activeElement.closest?.('.modal')) bubbles[0].focus({ preventScroll: true }); }, 60);
    return {
      key(e) { if (locked) return false; if (ch.enter(e)) return true; if (/^[1-9]$/.test(e.key) && +e.key <= n) { ch.pick(+e.key - 1); return true; } return false; },
      hint(level) {
        if (level >= 2) { const wr = bubbles.filter((b, i) => String(ex.options[i].value) !== String(ex.answer) && !b.disabled); if (wr.length > 1) { const x = U.pick(wr); ch.drop(x); x.disabled = true; x.classList.add('gone'); } }
        if (level >= 3) correct().classList.add('glow');
      },
      reveal() { locked = true; correct().classList.add('glow', 'reveal'); },
      destroy() { locked = true; window.removeEventListener('resize', size); },
    };
  };

  /* =====================================================================
   * COMPLETAR AMB EL TECLAT (v2.16): lletres o números que falten en una paraula o en una operació.
   *   ex.gaps: ['a', '12'...] (una casella .gbox per forat, en ordre data-g), ex.keys: tecles de pantalla,
   *   ex.line: línia opcional sota l'enunciat (p. ex. la paraula amb forats), ex.numeric, ex.lang.
   * Es pot fer amb el teclat físic o tocant les tecles de la pantalla; ⌫ esborra i ✔ (o Enter) comprova.
   * ===================================================================== */
  W.gap = function (ex, root, ctl) {
    promptBox(ex, root, ctl);
    if (ex.line) root.appendChild(U.h('<div class="gapline">' + ex.line + '</div>'));
    const upper = ex.lang === 'ca' && !ex.numeric && OM.text && OM.text.mode() === 'upper';
    const shown = (c) => (upper ? String(c).toLocaleUpperCase('ca') : String(c));
    const boxes = U.$$('.gbox', root).sort((a, b) => +a.dataset.g - +b.dataset.g);
    const vals = ex.gaps.map(() => '');
    boxes.forEach((b, i) => { b.style.setProperty('--n', ex.gaps[i].length); b.setAttribute('role', 'textbox'); b.setAttribute('aria-label', OM.Lt('Forat ' + (i + 1), 'Gap ' + (i + 1))); });
    const kb = U.h('<div class="gapkeys' + (ex.numeric ? ' numeric' : '') + '"><div class="typebtns"></div><div class="gapact">' +
      '<button class="keycap wide nav-item" data-bs aria-label="Esborrar">⌫</button>' + W._okBtn(OM.touch() ? '' : '✔ Enter') + '</div></div>');
    root.appendChild(kb);
    const keyBtns = {};
    ex.keys.forEach((c) => {
      const b = U.h('<button class="keycap nav-item">' + U.esc(shown(c)) + '</button>');
      b.onclick = () => { OM.sound.play('click'); put(c); };
      U.$('.typebtns', kb).appendChild(b);
      keyBtns[c] = b;
    });
    U.$('[data-bs]', kb).onclick = back;
    U.$('[data-ok]', kb).onclick = check;
    let done = false, timer = null;
    const cur = () => vals.findIndex((v, i) => v.length < ex.gaps[i].length);
    function draw() {
      const c = cur();
      boxes.forEach((b, i) => { b.textContent = shown(vals[i]); b.classList.toggle('cur', i === c && !done); b.classList.toggle('filled', !!vals[i]); });
    }
    function put(c) {
      if (done) return;
      const i = cur();
      if (i < 0) return;
      vals[i] += c;
      draw();
      clearTimeout(timer);
      if (cur() < 0 && OM.store.state.settings.confirmTap === false) timer = setTimeout(check, 350);   // tot ple: es comprova sol (v2.29: només si es respon amb un sol toc)
    }
    function back() {
      if (done) return;
      clearTimeout(timer);
      for (let i = vals.length - 1; i >= 0; i--) if (vals[i]) { vals[i] = vals[i].slice(0, -1); break; }
      draw();
    }
    const same = (a, b) => (ex.numeric ? String(a) === String(b) : U.norm(a) === U.norm(b));
    function check() {
      clearTimeout(timer);
      if (done) return;
      if (cur() >= 0) { flash(boxes[cur()], 'wrong', 500); return; }
      const bad = ex.gaps.map((g, i) => !same(vals[i], g));
      if (!bad.some(Boolean)) {
        done = true; draw();
        boxes.forEach((b) => b.classList.add('right'));
        ctl.answer(true, { el: boxes[0] });
        return;
      }
      bad.forEach((x, i) => { if (x) { flash(boxes[i], 'wrong', 600); vals[i] = ''; } });
      ctl.answer(false, { el: boxes[bad.indexOf(true)] });
      setTimeout(draw, 300);
    }
    draw();
    return {
      key(e) {
        if (done || e.metaKey || e.ctrlKey || e.altKey) return false;
        if (e.key === 'Enter') { check(); return true; }
        if (e.key === 'Backspace') { back(); return true; }
        if (e.key.length === 1 && (ex.numeric ? /\d/.test(e.key) : /[\p{L}·]/u.test(e.key))) { put(e.key.toLocaleLowerCase('ca')); return true; }
        return false;
      },
      hint(level) {
        const i = Math.max(0, cur());
        const want = ex.gaps[i] ? ex.gaps[i].charAt(vals[i].length) : '';
        if (level >= 2 && keyBtns[want]) keyBtns[want].classList.add('glow');
        if (level >= 3 && cur() >= 0) { vals[i] = ex.gaps[i].slice(0, Math.max(1, vals[i].length + 1)); draw(); }
      },
      reveal() { done = true; clearTimeout(timer); ex.gaps.forEach((g, i) => { vals[i] = g; }); draw(); boxes.forEach((b) => b.classList.add('reveal')); },
      destroy() { done = true; clearTimeout(timer); },
    };
  };
})();
