/* Components d'exercici interactius de la v2.0 (lògica i ampliacions dels mons).
 * Mateix contracte que widgets.js: (ex, root, ctl) → { key, hint, reveal, destroy?, noAutoReveal? }.
 * Tots funcionen amb un clic/toc (seleccionar i després col·locar), amb arrossegament opcional
 * (Pointer Events: ratolí, trackpad i dit) i, quan té sentit, amb el teclat. Sense límits de temps. */
(function () {
  'use strict';
  const OM = window.OM;
  const U = OM.util, V = OM.viz;
  const W = OM.widgets;
  const promptBox = (ex, root, ctl) => W._promptBox(ex, root, ctl);
  const draggable = (el, o) => W.draggable(el, o);
  const okBtn = (l) => W._okBtn(l);
  const L = (c, e) => OM.L(c, e);
  const sayL = (c, e) => OM.speech.say([L(c, e)]);
  const flash = (el, cls, ms) => { if (!el) return; el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); setTimeout(() => el.classList.remove(cls), ms || 650); };

  /* =====================================================================
   * CLASSIFICAR: arrossegar o tocar cada element i després la caixa.
   *   ex.bins: [{key, html, say?}], ex.items: [{html, bin, say?}]
   *   ex.mode: 'classify' (cada element té la seva caixa) | 'share' (repartir a parts iguals: ex.per)
   * ===================================================================== */
  W.sort = function (ex, root, ctl) {
    promptBox(ex, root, ctl);
    const share = ex.mode === 'share';
    const wrap = U.h('<div class="sortbox ' + (share ? 'share' : '') + ' nb' + ex.bins.length + '">' +
      '<div class="sort-pool"></div>' +
      '<div class="sort-bins">' + ex.bins.map((b, i) => '<button class="sbin nav-item" data-b="' + i + '"><span class="sbin-head">' + b.html + (ex.bins.length <= 9 ? '<span class="kbd">' + (i + 1) + '</span>' : '') + '</span><span class="sbin-items"></span>' + (share ? '<span class="sbin-n">0</span>' : '') + '</button>').join('') + '</div>' +
      (share ? okBtn() : '') + '</div>');
    root.appendChild(wrap);
    const pool = U.$('.sort-pool', wrap), bins = U.$$('.sbin', wrap);
    const place = ex.items.map(() => -1);
    let sel = null, done = false;
    const els = ex.items.map((it, i) => {
      const b = U.h('<button class="sitem opt" data-i="' + i + '">' + it.html + '</button>');
      pool.appendChild(b);
      b.onclick = () => {
        if (b._suppressClick || done) return;
        if (place[i] >= 0) { if (share && sel == null) move(i, -1); return; }
        sel = sel === i ? null : i;
        els.forEach((e, k) => e.classList.toggle('sel', k === sel));
        OM.sound.play('click');
        if (it.say && sel === i) OM.speech.say(it.say);
      };
      draggable(b, { targets: '.sortbox .sbin', onDrop: (t) => { sel = i; drop(+t.dataset.b); } });
      return b;
    });
    bins.forEach((bn, k) => { bn.onclick = (e) => {
      if (done || (share && sel == null && e.target.closest('.sitem'))) return;
      if (sel != null) { drop(k); return; }
      // v2.29: tocar una caixa sense haver triat res no és cap resposta.
      if (!place.includes(-1)) return;
      els.forEach((x, i) => { if (place[i] < 0) flash(x, 'glow', 900); });
      sayL('Primer toca una cosa i després la seva caixa.', 'First click a thing, then its box.');
    }; });
    function move(i, k) {
      place[i] = k;
      const el = els[i];
      el.classList.remove('sel');
      if (k < 0) pool.appendChild(el); else U.$('.sbin-items', bins[k]).appendChild(el);
      if (share) bins.forEach((bn, j) => { U.$('.sbin-n', bn).textContent = place.filter((p) => p === j).length; });
      OM.sound.play(k < 0 ? 'click' : 'pop');
    }
    function drop(k) {
      if (done || sel == null) return;
      const i = sel; sel = null;
      if (share) { move(i, k); return; }
      if (ex.items[i].bin === ex.bins[k].key) {
        move(i, k);
        flash(bins[k], 'ok-pulse');
        if (!place.includes(-1)) { done = true; wrap.classList.add('solved'); setTimeout(() => ctl.answer(true, { el: wrap }), 250); }
        else { const nx = place.indexOf(-1); if (els[nx]) els[nx].focus({ preventScroll: true }); }
      } else {
        els[i].classList.remove('sel');
        flash(els[i], 'wrong'); flash(bins[k], 'bad');
        ctl.answer(false, { el: els[i], silent: true });
        OM.speech.say(ex.wrongSay ? ex.wrongSay(ex.items[i], ex.bins[k]) : [L('Aquesta caixa no. Prova una altra!', 'Not that box. Try another one!')]);
      }
    }
    if (share) U.$('[data-ok]', wrap).onclick = check;
    function check() {
      if (done) return;
      const counts = ex.bins.map((_, j) => place.filter((p) => p === j).length);
      const left = place.filter((p) => p < 0).length;
      const ok = left === 0 && counts.every((c) => c === counts[0]);
      if (ok) { done = true; wrap.classList.add('solved'); ctl.answer(true, { el: wrap }); return; }
      ctl.answer(false, { el: wrap, silent: true });
      if (left) sayL('Encara queden coses per repartir.', 'There are still things to share.');
      else sayL('Mira els números: tots els plats han de tenir els mateixos.', 'Look at the numbers: every plate must have the same amount.');
    }
    setTimeout(() => els[0] && els[0].focus({ preventScroll: true }), 80);
    return {
      noAutoReveal: true,
      key(e) {
        if (done) return false;
        if (/^[1-9]$/.test(e.key) && +e.key <= bins.length) { if (sel == null) sel = place.indexOf(-1); if (sel >= 0) drop(+e.key - 1); return true; }
        if (e.key === 'Enter' && share) { check(); return true; }
        return false;
      },
      hint() {
        if (share) { const per = ex.items.length / ex.bins.length; sayL('A cada plat n\'hi han d\'anar ' + per + '.', 'Each plate gets ' + per + '.'); return; }
        const i = place.indexOf(-1); if (i < 0) return;
        const k = ex.bins.findIndex((b) => b.key === ex.items[i].bin);
        els.forEach((e) => e.classList.remove('sel')); sel = i; els[i].classList.add('sel');
        bins[k].classList.add('glow'); setTimeout(() => bins[k].classList.remove('glow'), 1800);
      },
      reveal() { done = true; ex.items.forEach((it, i) => { if (place[i] < 0) move(i, ex.bins.findIndex((b) => b.key === it.bin)); }); },
    };
  };

  /* =====================================================================
   * TROBAR: tocar els elements correctes d'una escena (diferències, intrús, amagats, errors).
   *   ex.scene: html amb elements .sp[data-id]; ex.targets: [ids]; ex.need (per defecte tots)
   * ===================================================================== */
  W.spot = function (ex, root, ctl) {
    promptBox(ex, root, ctl);
    const need = ex.need || ex.targets.length;
    const wrap = U.h('<div class="spotbox ' + (ex.spotClass || '') + '">' + ex.scene +
      (need > 1 ? '<div class="spot-count"><span class="sc-found">0</span> / ' + need + ' ' + (ex.countIcon || '🔍') + '</div>' : '') + '</div>');
    root.appendChild(wrap);
    const found = new Set();
    let done = false;
    const sps = U.$$('.sp', wrap);
    // v2.29: tocar marca (i torna a desmarcar) i ✔ respon: un toc desviat es pot corregir.
    const marks = new Set();
    const ok = W._okFix(root, check);
    function toggle(id) {
      if (done || found.has(id)) return;
      if (marks.has(id)) marks.delete(id); else { if (need === 1) marks.clear(); marks.add(id); }
      OM.sound.play('click'); drawMarks();
    }
    function drawMarks() { sps.forEach((x) => x.classList.toggle('sel', marks.has(x.dataset.id))); ok.on(!done && marks.size > 0); }
    function check() {
      const bad = [], ids = [...marks];
      marks.clear();
      ids.forEach((id) => { if (ex.targets.includes(id)) { found.add(id); mark(id); } else bad.push(sps.find((x) => x.dataset.id === id)); });
      const c = U.$('.sc-found', wrap); if (c) c.textContent = found.size;
      const all = found.size >= need;
      if (all) done = true;
      drawMarks();
      if (bad.length) {
        bad.forEach((x) => flash(x, 'wrong'));
        ctl.answer(false, { el: bad[0], silent: true });
        OM.speech.say(ex.wrongSay || [L('Aquí no. Mira-ho bé!', 'Not here. Look carefully!')]);
      } else if (!all) { OM.sound.play('pop'); sayL('Molt bé! Encara en falten.', 'Good! There are more to find.'); }
      if (all) setTimeout(() => ctl.answer(true, { el: wrap }), bad.length ? 1200 : 300);
    }
    sps.forEach((el) => {
      el.setAttribute('role', 'button');
      if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '0');
      el.addEventListener('click', (e) => { e.stopPropagation(); if (ok) toggle(el.dataset.id); else tap(el); });
    });
    function mark(id) { U.$$('.sp[data-id="' + id + '"], .twin[data-id="' + id + '"]', wrap).forEach((x) => x.classList.add('found')); }
    function tap(el) {
      if (done) return;
      const id = el.dataset.id;
      if (found.has(id)) return;
      if (ex.targets.includes(id)) {
        found.add(id); mark(id);
        OM.sound.play('pop');
        OM.fx && OM.fx.burst && (() => { const r = el.getBoundingClientRect(); OM.fx.burst(r.left + r.width / 2, r.top + r.height / 2); })();
        const c = U.$('.sc-found', wrap); if (c) c.textContent = found.size;
        if (found.size >= need) { done = true; setTimeout(() => ctl.answer(true, { el: wrap }), 300); }
      } else {
        flash(el, 'wrong');
        ctl.answer(false, { el, silent: true });
        OM.speech.say(ex.wrongSay || [L('Aquí no. Mira-ho bé!', 'Not here. Look carefully!')]);
      }
    }
    return {
      noAutoReveal: need > 1,
      key(e) {
        const a = document.activeElement;
        if (e.key !== 'Enter' || !a || !a.classList.contains('sp')) return false;
        if (!ok) tap(a); else if (!marks.has(a.dataset.id)) toggle(a.dataset.id); else if (!e.repeat) ok.el.click();
        return true;
      },
      hint(level) {
        const left = ex.targets.filter((t) => !found.has(t));
        if (!left.length) return;
        const el = U.$('.sp[data-id="' + left[0] + '"]', wrap);
        if (el) { el.classList.add('glow'); setTimeout(() => el.classList.remove('glow'), level >= 3 ? 4000 : 1600); }
      },
      reveal() { done = true; ex.targets.forEach(mark); },
    };
  };

  /* =====================================================================
   * PINTAR UNA QUADRÍCULA: copiar mosaics, simetries i construccions de memòria.
   *   ex.w, ex.h, ex.palette: [hex], ex.target: [índex de color o -1], ex.given: [bool]
   *   ex.mode: 'copy' | 'mirror' | 'memory'
   * ===================================================================== */
  W.paint = function (ex, root, ctl) {
    promptBox(ex, root, ctl);
    const n = ex.w * ex.h;
    const cur = ex.target.map((c, i) => (ex.given && ex.given[i] ? c : -1));
    const showModel = ex.mode === 'copy' || ex.mode === 'memory';
    const gridHTML = (cls, cells) => '<div class="pgrid ' + cls + '" style="--w:' + ex.w + ';--h:' + ex.h + '">' + cells.map((c, i) => '<span class="pc' + (ex.given && ex.given[i] ? ' given' : '') + (ex.mode === 'mirror' && (i % ex.w) === ex.w / 2 - 1 && ex.axis !== 'h' ? ' axis-r' : '') + '" data-i="' + i + '" style="--c:' + (c >= 0 ? ex.palette[c] : 'transparent') + '"></span>').join('') + '</div>';
    const wrap = U.h('<div class="paintbox mode-' + ex.mode + '">' +
      '<div class="pboards">' +
      (showModel ? '<div class="pmodel"><div class="plabel">' + OM.Lt('Model', 'Model') + '</div>' + gridHTML('model', ex.target) + (ex.mode === 'memory' ? '<div class="pcover hidden">❓</div>' : '') + '</div>' : '') +
      '<div class="pwork"><div class="plabel">' + OM.Lt(ex.mode === 'mirror' ? 'Completa el mirall' : 'La teva', ex.mode === 'mirror' ? 'Finish the mirror' : 'Yours') + '</div>' + gridHTML('work' + (ex.mode === 'mirror' ? ' mirror ' + (ex.axis === 'h' ? 'ax-h' : ex.axis === 'both' ? 'ax-both' : 'ax-v') : ''), cur) + '</div>' +
      '</div>' +
      '<div class="ppalette">' + ex.palette.map((c, k) => '<button class="pcol nav-item' + (k === 0 ? ' on' : '') + '" data-k="' + k + '" style="--c:' + c + '" aria-label="Color ' + (k + 1) + '"><span class="kbd">' + (k + 1) + '</span></button>').join('') +
      '<button class="pcol eraser nav-item" data-k="-1" aria-label="Esborrar">🧽</button></div>' +
      (ex.mode === 'memory' ? '<button class="btn big nav-item pready">👀 ' + OM.Lt('Ja ho recordo!', 'I remember it!') + '</button>' : '') +
      '</div>');
    root.appendChild(wrap);
    const work = U.$('.pwork .pgrid', wrap), cells = U.$$('.pc', work);
    let color = 0, done = false, painting = false, cursor = 0, hidden = false;
    const cover = U.$('.pcover', wrap), ready = U.$('.pready', wrap);
    if (ex.mode === 'memory') {
      work.classList.add('locked');
      ready.onclick = () => { hidden = true; cover.classList.remove('hidden'); ready.remove(); work.classList.remove('locked'); OM.sound.play('whoosh'); sayL('Ara construeix-lo de memòria. Si ho necessites, prem la pista per tornar-lo a veure.', 'Now build it from memory. If you need to, press the hint to see it again.'); };
    }
    U.$$('.pcol', wrap).forEach((b) => { b.onclick = () => { color = +b.dataset.k; U.$$('.pcol', wrap).forEach((x) => x.classList.toggle('on', x === b)); OM.sound.play('click'); }; });
    function paint(i, toggle) {
      if (done || (ex.given && ex.given[i]) || work.classList.contains('locked')) return;
      const c = toggle && cur[i] === color ? -1 : color;
      if (cur[i] === c) return;
      cur[i] = c;
      cells[i].style.setProperty('--c', c >= 0 ? ex.palette[c] : 'transparent');
      cells[i].classList.toggle('filled', c >= 0);
      OM.sound.play(c >= 0 ? 'pop' : 'click');
      if (cur.every((v, k) => v === ex.target[k])) { done = true; wrap.classList.add('solved'); setTimeout(() => ctl.answer(true, { el: work }), 250); }
    }
    work.addEventListener('pointerdown', (e) => { const c = e.target.closest('.pc'); if (!c) return; e.preventDefault(); painting = true; paint(+c.dataset.i, true); try { work.setPointerCapture(e.pointerId); } catch (er) { /* res */ } });
    work.addEventListener('pointermove', (e) => { if (!painting) return; const el = document.elementFromPoint(e.clientX, e.clientY); const c = el && el.closest && el.closest('.pc'); if (c && c.parentNode === work) paint(+c.dataset.i, false); });
    const stop = () => { painting = false; };
    work.addEventListener('pointerup', stop); work.addEventListener('pointercancel', stop);
    const check = U.h(okBtn('✔ ' + OM.Lt('Comprova', 'Check')));
    wrap.appendChild(check);
    check.onclick = () => {
      if (done) return;
      const bad = cur.map((v, k) => (v !== ex.target[k] ? k : -1)).filter((k) => k >= 0);
      bad.forEach((k) => flash(cells[k], 'bad', 1200));
      ctl.answer(false, { el: work, silent: true });
      sayL(bad.length === 1 ? 'Gairebé! Només hi ha un quadre diferent.' : 'Hi ha ' + bad.length + ' quadres diferents. Els veus parpellejar?', bad.length === 1 ? 'Almost! Only one square is different.' : bad.length + ' squares are different. Can you see them blinking?');
    };
    const moveCur = (d) => { cursor = U.clamp(cursor + d, 0, n - 1); cells.forEach((c, k) => c.classList.toggle('cursor', k === cursor)); };
    return {
      noAutoReveal: true,
      key(e) {
        if (/^[1-9]$/.test(e.key) && +e.key <= ex.palette.length) { U.$$('.pcol', wrap)[+e.key - 1].click(); return true; }
        const m = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -ex.w, ArrowDown: ex.w }[e.key];
        if (m) { moveCur(m); return true; }
        if (e.key === ' ' || e.key === 'Enter') { if (ready && ready.isConnected) ready.click(); else paint(cursor, true); return true; }
        return false;
      },
      hint() {
        if (ex.mode === 'memory' && hidden) { cover.classList.add('hidden'); setTimeout(() => cover.classList.remove('hidden'), 2500); return; }
        const k = cur.findIndex((v, i) => v !== ex.target[i]);
        if (k >= 0) { flash(cells[k], 'glow', 2000); const t = ex.target[k]; if (t >= 0) U.$$('.pcol', wrap)[t].click(); }
      },
      reveal() { done = true; ex.target.forEach((c, i) => { cur[i] = c; cells[i].style.setProperty('--c', c >= 0 ? ex.palette[c] : 'transparent'); }); },
    };
  };

  /* =====================================================================
   * SUDOKU INFANTIL (3×3 o 4×4) amb colors, formes o animals.
   *   ex.n, ex.symbols: [html], ex.solution: [índex], ex.given: [bool], ex.boxes (4×4 → blocs 2×2)
   * ===================================================================== */
  W.sudoku = function (ex, root, ctl) {
    promptBox(ex, root, ctl);
    const n = ex.n;
    const cur = ex.solution.map((v, i) => (ex.given[i] ? v : -1));
    const wrap = U.h('<div class="sudoku n' + n + '">' +
      '<div class="sgrid" style="--n:' + n + '">' + cur.map((v, i) => '<button class="scell nav-item' + (ex.given[i] ? ' given' : '') + (n === 4 && i % 4 === 1 ? ' bx-r' : '') + (n === 4 && Math.floor(i / 4) === 1 ? ' bx-b' : '') + '" data-i="' + i + '">' + (v >= 0 ? ex.symbols[v] : '') + '</button>').join('') + '</div>' +
      '<div class="spal">' + ex.symbols.map((s, k) => '<button class="ssym nav-item' + (k === 0 ? ' on' : '') + '" data-k="' + k + '">' + s + '<span class="kbd">' + (k + 1) + '</span></button>').join('') + '<button class="ssym eraser nav-item" data-k="-1">🧽</button></div></div>');
    root.appendChild(wrap);
    const cells = U.$$('.scell', wrap);
    let sym = 0, done = false, selCell = -1;
    U.$$('.ssym', wrap).forEach((b) => { b.onclick = () => { sym = +b.dataset.k; U.$$('.ssym', wrap).forEach((x) => x.classList.toggle('on', x === b)); OM.sound.play('click'); }; });
    cells.forEach((c, i) => { c.onclick = () => { selCell = i; cells.forEach((x) => x.classList.toggle('sel', x === c)); put(i); }; });
    function put(i) {
      if (done || ex.given[i]) return;
      cur[i] = cur[i] === sym ? -1 : sym;
      cells[i].innerHTML = cur[i] >= 0 ? ex.symbols[cur[i]] : '';
      OM.sound.play('pop');
      if (!cur.includes(-1)) setTimeout(check, 200);
    }
    function conflicts() {
      const bad = new Set();
      const groups = [];
      for (let r = 0; r < n; r++) groups.push(Array.from({ length: n }, (_, c) => r * n + c));
      for (let c = 0; c < n; c++) groups.push(Array.from({ length: n }, (_, r) => r * n + c));
      if (n === 4 && ex.boxes) [[0, 1, 4, 5], [2, 3, 6, 7], [8, 9, 12, 13], [10, 11, 14, 15]].forEach((g) => groups.push(g));
      groups.forEach((g) => { g.forEach((a) => g.forEach((b) => { if (a !== b && cur[a] >= 0 && cur[a] === cur[b]) { if (!ex.given[a]) bad.add(a); if (!ex.given[b]) bad.add(b); } })); });
      return bad;
    }
    function check() {
      if (done) return;
      const bad = conflicts();
      if (!bad.size) { done = true; wrap.classList.add('solved'); ctl.answer(true, { el: wrap }); return; }
      bad.forEach((k) => flash(cells[k], 'bad', 1400));
      ctl.answer(false, { el: wrap, silent: true });
      sayL('Hi ha dibuixos repetits a la mateixa fila o columna. Els veus parpellejar?', 'Some pictures repeat in the same row or column. Can you see them blinking?');
    }
    return {
      noAutoReveal: true,
      key(e) {
        if (/^[1-9]$/.test(e.key) && +e.key <= ex.symbols.length) { U.$$('.ssym', wrap)[+e.key - 1].click(); return true; }
        const m = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -n, ArrowDown: n }[e.key];
        if (m) { selCell = U.clamp((selCell < 0 ? 0 : selCell) + m, 0, n * n - 1); cells.forEach((x, k) => x.classList.toggle('sel', k === selCell)); cells[selCell].focus(); return true; }
        return false;
      },
      hint() {
        const i = cur.findIndex((v, k) => v !== ex.solution[k]);
        if (i < 0) return;
        cur[i] = ex.solution[i]; cells[i].innerHTML = ex.symbols[cur[i]]; flash(cells[i], 'glow', 1500);
        if (!cur.includes(-1)) setTimeout(check, 300);
      },
      reveal() { done = true; ex.solution.forEach((v, i) => { cur[i] = v; cells[i].innerHTML = ex.symbols[v]; }); },
    };
  };

  /* =====================================================================
   * PROGRAMAR UN PERSONATGE amb blocs de fletxes (amb ×2 per a bucles senzills).
   *   ex.w, ex.h, ex.start, ex.goal, ex.walls: [{x,y}], ex.gems: [{x,y}], ex.maxLen, ex.loops
   * ===================================================================== */
  W.code = function (ex, root, ctl) {
    promptBox(ex, root, ctl);
    const ARW = { up: '⬆️', down: '⬇️', left: '⬅️', right: '➡️' };
    const D = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
    const wrap = U.h('<div class="codebox">' +
      '<div class="cgrid" style="--w:' + ex.w + ';--h:' + ex.h + '"></div>' +
      '<div class="cside"><div class="cprog" aria-label="Programa"></div>' +
      '<div class="cmds">' + Object.keys(ARW).map((d) => '<button class="cmd nav-item" data-d="' + d + '">' + ARW[d] + '</button>').join('') +
      (ex.loops ? '<button class="cmd loop nav-item" data-d="x2">×2</button>' : '') +
      '<button class="cmd del nav-item" data-d="del" aria-label="Esborrar">⌫</button></div>' +
      '<button class="btn primary big nav-item crun">▶ ' + OM.Lt('Endavant!', 'Go!') + '</button></div></div>');
    root.appendChild(wrap);
    const grid = U.$('.cgrid', wrap), prog = U.$('.cprog', wrap);
    for (let y = 0; y < ex.h; y++) for (let x = 0; x < ex.w; x++) {
      const wall = ex.walls.some((q) => q.x === x && q.y === y);
      grid.appendChild(U.h('<span class="ccell' + (wall ? ' wall' : '') + '">' + (wall ? (ex.wallIcon || '🪨') : '') + '</span>'));
    }
    const pos = (el, q) => { el.style.setProperty('--x', q.x); el.style.setProperty('--y', q.y); };
    const goal = U.h('<span class="cgoal">' + ex.goalIcon + '</span>'); pos(goal, ex.goal); grid.appendChild(goal);
    const gemEls = (ex.gems || []).map((g) => { const e = U.h('<span class="cgem">' + (ex.gemIcon || '💎') + '</span>'); pos(e, g); grid.appendChild(e); return e; });
    const hero = U.h('<span class="chero">' + ex.hero + '</span>'); pos(hero, ex.start); grid.appendChild(hero);
    const program = [];
    let running = false, done = false;
    function draw() {
      prog.innerHTML = program.map((c, i) => '<span class="cblk' + (c.n > 1 ? ' rep' : '') + '" data-i="' + i + '">' + ARW[c.d] + (c.n > 1 ? '<b>×' + c.n + '</b>' : '') + '</span>').join('') +
        Array.from({ length: Math.max(0, ex.maxLen - program.length) }, () => '<span class="cblk empty"></span>').join('');
      U.$$('.cblk[data-i]', prog).forEach((b) => { b.onclick = () => { if (running || done) return; program.splice(+b.dataset.i, 1); OM.sound.play('click'); draw(); }; });
    }
    draw();
    function add(d) {
      if (running || done) return;
      if (d === 'del') { program.pop(); OM.sound.play('click'); draw(); return; }
      if (d === 'x2') { const last = program[program.length - 1]; if (last && last.n < 3) { last.n++; OM.sound.play('pop'); draw(); } return; }
      if (program.length >= ex.maxLen) { flash(prog, 'bad'); sayL('El programa ja és ple. Prova amb menys blocs.', 'The program is full. Try with fewer blocks.'); return; }
      program.push({ d, n: 1 }); OM.sound.play('pop'); draw();
    }
    U.$$('.cmd', wrap).forEach((b) => { b.onclick = () => add(b.dataset.d); });
    U.$('.crun', wrap).onclick = run;
    async function run() {
      if (running || done || !program.length) { if (!program.length) sayL('Primer posa fletxes al programa.', 'First put some arrows in the program.'); return; }
      running = true; wrap.classList.add('running');
      let p = Object.assign({}, ex.start); pos(hero, p);
      const got = new Set();
      gemEls.forEach((g) => g.classList.remove('got'));
      const steps = program.flatMap((c) => Array.from({ length: c.n }, () => c.d));
      let fail = '';
      const blks = U.$$('.cblk[data-i]', prog);
      let bi = 0, rep = 0;
      for (const d of steps) {
        blks.forEach((b, k) => b.classList.toggle('now', k === bi));
        const q = { x: p.x + D[d][0], y: p.y + D[d][1] };
        if (q.x < 0 || q.y < 0 || q.x >= ex.w || q.y >= ex.h || ex.walls.some((w) => w.x === q.x && w.y === q.y)) { fail = 'wall'; hero.classList.add('bonk'); OM.sound.play('oops'); await U.sleep(450); hero.classList.remove('bonk'); break; }
        p = q; pos(hero, p); OM.sound.play('jump');
        (ex.gems || []).forEach((g, k) => { if (g.x === p.x && g.y === p.y && !got.has(k)) { got.add(k); gemEls[k].classList.add('got'); OM.sound.play('coin'); } });
        await U.sleep(420);
        rep++; if (rep >= program[bi].n) { bi++; rep = 0; }
      }
      blks.forEach((b) => b.classList.remove('now'));
      running = false; wrap.classList.remove('running');
      const atGoal = p.x === ex.goal.x && p.y === ex.goal.y;
      if (!fail && atGoal && got.size === (ex.gems || []).length) { done = true; hero.classList.add('arrived'); ctl.answer(true, { el: hero }); return; }
      ctl.answer(false, { el: hero, silent: true });
      if (fail === 'wall') sayL('Ui, hi ha un obstacle! Canvia alguna fletxa.', 'Oops, there is an obstacle! Change an arrow.');
      else if (atGoal) sayL('Has arribat, però et falten diamants per recollir.', 'You made it, but some gems are still missing.');
      else sayL('Encara no has arribat. Mira on s\'ha quedat i canvia el programa.', 'Not there yet. See where it stopped and change the program.');
      await U.sleep(900);
      pos(hero, ex.start); gemEls.forEach((g) => g.classList.remove('got'));
    }
    return {
      noAutoReveal: true,
      key(e) {
        const m = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' }[e.key];
        if (m) { add(m); return true; }
        if (e.key === 'Backspace') { add('del'); return true; }
        if (e.key === 'Enter') { run(); return true; }
        if (e.key === 'x' || e.key === '2') { if (ex.loops) add('x2'); return true; }
        return false;
      },
      hint() {
        // Mostra el primer pas correcte de la solució.
        const sol = ex.solution || [];
        let k = 0; while (k < program.length && program[k].n === 1 && program[k].d === sol[k]) k++;
        program.length = k;
        if (sol[k]) program.push({ d: sol[k], n: 1 });
        draw(); flash(prog, 'glow', 1500);
      },
      reveal() { done = true; pos(hero, ex.goal); },
    };
  };

  /* =====================================================================
   * RECORREGUTS I LABERINTS: moure el personatge casella a casella (tocant o amb fletxes).
   *   ex.w, ex.h, ex.walls (caselles bloquejades), ex.start, ex.goal, ex.stops: [{x,y,icon}] en ordre
   * ===================================================================== */
  W.route = function (ex, root, ctl) {
    promptBox(ex, root, ctl);
    const wrap = U.h('<div class="routebox"><div class="rgrid" style="--w:' + ex.w + ';--h:' + ex.h + '"></div>' +
      '<div class="apad"><button class="ak nav-item" data-d="up">⬆️</button><div><button class="ak nav-item" data-d="left">⬅️</button><button class="ak nav-item" data-d="down">⬇️</button><button class="ak nav-item" data-d="right">➡️</button></div></div></div>');
    root.appendChild(wrap);
    const grid = U.$('.rgrid', wrap);
    const isWall = (x, y) => ex.walls.some((q) => q.x === x && q.y === y);
    const isDecoy = (x, y) => (ex.decoys || []).some((q) => q.x === x && q.y === y);
    for (let y = 0; y < ex.h; y++) for (let x = 0; x < ex.w; x++) grid.appendChild(U.h('<span class="rcell' + (isWall(x, y) ? ' wall' : '') + '" data-x="' + x + '" data-y="' + y + '">' + (isWall(x, y) ? '<i>' + (ex.wallIcon || '🌳') + '</i>' : '') + '</span>'));
    const cellAt = (x, y) => U.$('.rcell[data-x="' + x + '"][data-y="' + y + '"]', grid);
    const stops = ex.stops || [];
    stops.forEach((s, k) => { const c = cellAt(s.x, s.y); c.classList.add('stop'); c.innerHTML = '<i>' + s.icon + '</i>' + (stops.length > 1 ? '<b class="ord">' + (k + 1) + '</b>' : ''); c.dataset.stop = k; });
    // Caselles «parany» (opcional): es veuen com la meta però no ho són (laberints de dreta i esquerra).
    (ex.decoys || []).forEach((d) => { const c = cellAt(d.x, d.y); c.classList.add('decoy'); c.innerHTML = '<i>' + d.icon + '</i>'; });
    const gc = cellAt(ex.goal.x, ex.goal.y); gc.classList.add('goal'); gc.innerHTML = '<i>' + ex.goalIcon + '</i>';
    const hero = U.h('<span class="rhero">' + ex.hero + '</span>'); grid.appendChild(hero);
    let p = Object.assign({}, ex.start), next = 0, done = false;
    const place = () => { hero.style.setProperty('--x', p.x); hero.style.setProperty('--y', p.y); cellAt(p.x, p.y).classList.add('trail'); };
    place();
    function step(dx, dy) {
      if (done) return;
      const q = { x: p.x + dx, y: p.y + dy };
      if (q.x < 0 || q.y < 0 || q.x >= ex.w || q.y >= ex.h || isWall(q.x, q.y)) { flash(hero, 'bonk', 400); OM.sound.play('click'); return; }
      const c = cellAt(q.x, q.y);
      if (c.dataset.stop != null && +c.dataset.stop !== next && !c.classList.contains('got')) {
        flash(c, 'bad'); ctl.answer(false, { el: c, silent: true });
        sayL('Primer has d\'anar al número ' + (next + 1) + '.', 'First go to number ' + (next + 1) + '.');
        return;
      }
      if (c.classList.contains('decoy')) {
        flash(c, 'bad'); ctl.answer(false, { el: c, silent: true });
        if (ex.decoySay) sayL(ex.decoySay[0], ex.decoySay[1]);
        return;
      }
      if (q.x === ex.goal.x && q.y === ex.goal.y && next < stops.length) { flash(c, 'bad'); sayL('Abans has de passar per totes les parades, en ordre.', 'First visit every stop, in order.'); return; }
      p = q; place(); OM.sound.play('jump');
      if (c.dataset.stop != null && +c.dataset.stop === next) { c.classList.add('got'); next++; OM.sound.play('coin'); }
      if (p.x === ex.goal.x && p.y === ex.goal.y) { done = true; hero.classList.add('arrived'); ctl.answer(true, { el: hero }); }
    }
    grid.addEventListener('click', (e) => {
      const c = e.target.closest('.rcell'); if (!c) return;
      const x = +c.dataset.x, y = +c.dataset.y;
      // Tocar una casella en línia recta fa avançar el personatge fins allà, casella a casella.
      if (x === p.x && y !== p.y) { const s = Math.sign(y - p.y); const go = async () => { for (let k = 0; k < Math.abs(y - p.y) + 1 && !(p.y === y); k++) { const before = p.y; step(0, s); if (p.y === before) break; await U.sleep(120); } }; go(); }
      else if (y === p.y && x !== p.x) { const s = Math.sign(x - p.x); const go = async () => { for (let k = 0; k < 20 && p.x !== x; k++) { const before = p.x; step(s, 0); if (p.x === before) break; await U.sleep(120); } }; go(); }
    });
    U.$$('.ak', wrap).forEach((b) => { b.onclick = () => { const d = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[b.dataset.d]; step(d[0], d[1]); }; });
    return {
      noAutoReveal: true,
      key(e) { const d = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key]; if (d) { step(d[0], d[1]); return true; } return false; },
      hint() {
        // Il·lumina el camí cap al pròxim objectiu (cerca en amplada).
        const tgt = next < stops.length ? stops[next] : ex.goal;
        const prev = {}; const key = (q) => q.x + ',' + q.y; const Q = [p]; prev[key(p)] = null;
        while (Q.length) { const q = Q.shift(); if (q.x === tgt.x && q.y === tgt.y) break; [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dy]) => { const r = { x: q.x + dx, y: q.y + dy }; if (r.x < 0 || r.y < 0 || r.x >= ex.w || r.y >= ex.h || isWall(r.x, r.y) || isDecoy(r.x, r.y) || key(r) in prev) return; prev[key(r)] = q; Q.push(r); }); }
        let c = tgt; const path = [];
        while (c && prev[key(c)] !== undefined) { path.push(c); c = prev[key(c)]; }
        path.slice(-4).forEach((q) => flash(cellAt(q.x, q.y), 'glow', 1800));
      },
      reveal() { done = true; p = ex.goal; place(); },
    };
  };

  /* =====================================================================
   * TRENCACLOSQUES: col·locar peces d'una il·lustració (opcionalment girades).
   *   ex.rows, ex.cols, ex.art (html d'una escena de ex.aw × ex.ah px), ex.rotate
   * ===================================================================== */
  W.puzzle = function (ex, root, ctl) {
    promptBox(ex, root, ctl);
    const R = ex.rows, C = ex.cols, pw = ex.aw / C, ph = ex.ah / R;
    const pieces = [];
    for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) pieces.push({ r, c, rot: ex.rotate ? U.pick([90, 180, 270]) : 0, placed: false });
    const order = U.shuffle(pieces.map((_, i) => i));
    const pieceHTML = (p) => '<span class="pz-in" style="width:' + pw + 'px;height:' + ph + 'px"><span class="pz-art" style="width:' + ex.aw + 'px;height:' + ex.ah + 'px;transform:translate(' + (-p.c * pw) + 'px,' + (-p.r * ph) + 'px)">' + ex.art + '</span></span>';
    // v2.15.1: el dibuix sencer es veu sempre com a model (petit, amb la quadrícula) i, més fluix, de fons al tauler.
    const ghostOp = typeof ex.ghost === 'number' ? ex.ghost : (ex.ghost ? 0.4 : 0);
    const MW = 200, mk = MW / ex.aw;
    const model = ex.model ? '<div class="pz-model"><span class="pz-mlabel">👀 ' + OM.Lt('Model', 'Picture') + '</span>' +
      '<span class="pz-mpic" style="width:' + MW + 'px;height:' + Math.round(ex.ah * mk) + 'px;--gc:' + (100 / C) + '%;--gr:' + (100 / R) + '%">' +
      '<span class="pz-art" style="width:' + ex.aw + 'px;height:' + ex.ah + 'px;transform:scale(' + mk + ');transform-origin:0 0">' + ex.art + '</span><span class="pz-mgrid"></span></span></div>' : '';
    const wrap = U.h('<div class="puzzlebox" style="--pw:' + pw + 'px;--ph:' + ph + 'px">' +
      '<div class="pz-board" style="width:' + ex.aw + 'px;height:' + ex.ah + 'px">' + (ghostOp ? '<span class="pz-ghost" style="opacity:' + ghostOp + '">' + ex.art + '</span>' : '') +
      pieces.map((p, i) => '<button class="pz-slot nav-item" data-s="' + i + '" style="left:' + p.c * pw + 'px;top:' + p.r * ph + 'px;width:' + pw + 'px;height:' + ph + 'px"></button>').join('') + '</div>' +
      '<div class="pz-side">' + model +
      '<div class="pz-tray">' + order.map((i) => '<button class="pz-piece opt" data-p="' + i + '" style="--rot:' + pieces[i].rot + 'deg' + (pieces[i].rot % 180 ? ';margin:' + (pw - ph) / 2 + 'px ' + (ph - pw) / 2 + 'px' : '') + '">' + pieceHTML(pieces[i]) + '</button>').join('') + '</div></div></div>');
    root.appendChild(wrap);
    // Escala el tauler perquè càpiga a pantalles petites.
    const fit = () => {
      const board = U.$('.pz-board', wrap), side = U.$('.pz-side', wrap), H = window.innerHeight;
      const lowTablet = OM.touch() && H > 500 && H <= 760 && window.innerWidth > H;   // tauleta en horitzontal
      const max = Math.min(wrap.clientWidth - 20, 560), maxH = H <= 500 ? H - 150 : lowTablet ? H - 280 : Infinity;
      const k = Math.min(1, max / ex.aw, maxH / ex.ah);
      wrap.style.setProperty('--k', k);
      board.style.transform = 'scale(' + k + ')'; board.style.marginBottom = (ex.ah * (k - 1)) + 'px'; board.style.marginRight = (ex.aw * (k - 1)) + 'px';
      if (!side) return;
      side.style.zoom = k < 1 ? Math.max(0.55, k) : '';
      // Tauleta: les peces de la safata s'encongeixen fins que es veuen totes sense haver de baixar.
      if (OM.touch() && H > 500 && window.innerWidth >= 600) for (let z = Math.min(k, 0.95); z >= 0.5 && wrap.getBoundingClientRect().bottom + window.scrollY > H - 10; z -= 0.05) side.style.zoom = z;
    };
    setTimeout(fit, 0);
    const pEls = U.$$('.pz-piece', wrap), slots = U.$$('.pz-slot', wrap);
    let sel = null, done = false;
    const elOf = (i) => pEls.find((e) => +e.dataset.p === i);
    pEls.forEach((el) => {
      const i = +el.dataset.p;
      el.onclick = () => {
        if (el._suppressClick || done) return;
        const p = pieces[i];
        if (p.placed) { if (p.rot) { p.rot = (p.rot + 90) % 360; el.style.setProperty('--rot', p.rot + 'deg'); OM.sound.play('flip'); if (!p.rot) lock(i); } return; }
        sel = sel === i ? null : i; pEls.forEach((e) => e.classList.toggle('sel', +e.dataset.p === sel)); OM.sound.play('click');
      };
      draggable(el, { targets: '.puzzlebox .pz-slot', onDrop: (t) => { sel = i; drop(+t.dataset.s); } });
    });
    slots.forEach((s) => { s.onclick = () => { if (sel != null) drop(+s.dataset.s); }; });
    function lock(i) {
      const el = elOf(i); el.classList.add('locked'); OM.sound.play('pop');
      if (pieces.every((p) => p.placed && !p.rot)) { done = true; wrap.classList.add('solved'); setTimeout(() => ctl.answer(true, { el: U.$('.pz-board', wrap) }), 350); }
    }
    function drop(si) {
      if (done || sel == null) return;
      const i = sel; sel = null; pEls.forEach((e) => e.classList.remove('sel'));
      const el = elOf(i);
      if (si === i) {
        pieces[i].placed = true; slots[si].appendChild(el); el.classList.add('placed');
        if (pieces[i].rot) { OM.sound.play('pop'); sayL('Molt bé! Ara toca la peça per girar-la fins que quedi bé.', 'Great! Now click the piece to turn it until it fits.'); }
        else lock(i);
      } else {
        flash(el, 'wrong'); flash(slots[si], 'bad');
        ctl.answer(false, { el, silent: true });
        sayL('Aquesta peça no va aquí. Busca el seu dibuix al model.', 'This piece does not go here. Find its picture in the big picture.');
      }
    }
    return {
      noAutoReveal: true,
      key() { return false; },
      hint() { const i = pieces.findIndex((p) => !p.placed); if (i < 0) { const j = pieces.findIndex((p) => p.rot); if (j >= 0) flash(elOf(j), 'glow', 1500); return; } sel = i; pEls.forEach((e) => e.classList.toggle('sel', +e.dataset.p === i)); flash(slots[i], 'glow', 2000); },
      reveal() { done = true; pieces.forEach((p, i) => { p.placed = true; p.rot = 0; const el = elOf(i); el.style.setProperty('--rot', '0deg'); slots[i].appendChild(el); el.classList.add('placed', 'locked'); }); },
    };
  };

  /* =====================================================================
   * TANGRAM: col·locar i girar peces geomètriques dins d'una silueta.
   *   ex.slots: [{shape, x, y, s, rot, color}] (coordenades en una graella de 100×100)
   * ===================================================================== */
  const TAN = {
    tri: (s) => '0,0 ' + s + ',0 0,' + s,
    sq: (s) => '0,0 ' + s + ',0 ' + s + ',' + s + ' 0,' + s,
    rect: (s) => '0,0 ' + s * 2 + ',0 ' + s * 2 + ',' + s + ' 0,' + s,
    par: (s) => (s / 2) + ',0 ' + (s * 1.5) + ',0 ' + s + ',' + s + ' 0,' + s,
  };
  const tanSym = { tri: 360, sq: 90, rect: 180, par: 180 };
  const tanBox = (sh, s) => (sh === 'rect' || sh === 'par' ? [sh === 'par' ? s * 1.5 : s * 2, s] : [s, s]);
  function tanPoly(sl, extra) {
    const [bw, bh] = tanBox(sl.shape, sl.s);
    return '<polygon points="' + TAN[sl.shape](sl.s) + '" transform="translate(' + sl.x + ' ' + sl.y + ') rotate(' + sl.rot + ' ' + bw / 2 + ' ' + bh / 2 + ')" ' + (extra || '') + '/>';
  }
  W.fit = function (ex, root, ctl) {
    promptBox(ex, root, ctl);
    const pieces = U.shuffle(ex.slots.map((sl, i) => ({ i, shape: sl.shape, s: sl.s, color: sl.color, rot: (sl.rot + U.pick([90, 180, 270])) % 360, placed: false })));
    const wrap = U.h('<div class="fitbox">' +
      '<svg class="fit-board" viewBox="-6 -6 112 112">' +
      ex.slots.map((sl, i) => tanPoly(sl, 'class="fit-sil" data-s="' + i + '"')).join('') +
      (ex.outlines ? ex.slots.map((sl) => tanPoly(sl, 'class="fit-line"')).join('') : '') +
      '<g class="fit-placed"></g></svg>' +
      '<div class="fit-tray">' + pieces.map((p, k) => '<button class="fit-piece opt" data-k="' + k + '"><svg viewBox="-4 -4 ' + (tanBox(p.shape, p.s)[0] + 8) + ' ' + (tanBox(p.shape, p.s)[1] + 8) + '"><g style="transform-origin:' + tanBox(p.shape, p.s)[0] / 2 + 'px ' + tanBox(p.shape, p.s)[1] / 2 + 'px;transform:rotate(' + p.rot + 'deg)"><polygon points="' + TAN[p.shape](p.s) + '" fill="' + p.color + '"/></g></svg></button>').join('') + '</div>' +
      '<button class="btn big nav-item fit-rot">🔄 ' + OM.Lt('Girar', 'Turn') + '</button></div>');
    root.appendChild(wrap);
    const pEls = U.$$('.fit-piece', wrap), placedG = U.$('.fit-placed', wrap);
    let sel = null, done = false;
    const redraw = (k) => { const g = U.$('g', pEls[k]); g.style.transform = 'rotate(' + pieces[k].rot + 'deg)'; };
    pEls.forEach((el, k) => {
      el.onclick = () => { if (el._suppressClick || done || pieces[k].placed) return; if (sel === k) { rotate(); return; } sel = k; pEls.forEach((e, j) => e.classList.toggle('sel', j === k)); OM.sound.play('click'); };
      draggable(el, { targets: '.fitbox .fit-sil', onDrop: (t) => { sel = k; drop(+t.dataset.s); } });
    });
    function rotate() { if (sel == null) { sayL('Primer tria una peça.', 'First choose a piece.'); return; } pieces[sel].rot = (pieces[sel].rot + 90) % 360; redraw(sel); OM.sound.play('flip'); }
    U.$('.fit-rot', wrap).onclick = rotate;
    U.$$('.fit-sil', wrap).forEach((sv) => sv.addEventListener('click', () => drop(+sv.dataset.s)));
    function drop(si) {
      if (done || sel == null) return;
      const p = pieces[sel], sl = ex.slots[si];
      if (sl.done) return;
      const sym = tanSym[p.shape];
      if (p.shape !== sl.shape || p.s !== sl.s) {
        flash(pEls[sel], 'wrong'); ctl.answer(false, { el: pEls[sel], silent: true });
        sayL('Aquesta forma no hi cap. Busca un altre lloc.', 'This shape does not fit there. Look for another spot.'); return;
      }
      if (((p.rot - sl.rot) % sym + sym) % sym !== 0) {
        flash(pEls[sel], 'bad');
        sayL('És la forma bona, però l\'has de girar. Prem el botó de girar.', 'It is the right shape, but you have to turn it. Press the turn button.'); return;
      }
      sl.done = true; p.placed = true;
      placedG.insertAdjacentHTML('beforeend', tanPoly(sl, 'fill="' + p.color + '" class="fit-in"'));
      pEls[sel].classList.add('used'); sel = null; OM.sound.play('pop');
      if (ex.slots.every((s) => s.done)) { done = true; wrap.classList.add('solved'); setTimeout(() => ctl.answer(true, { el: wrap }), 300); }
    }
    return {
      noAutoReveal: true,
      key(e) { if (e.key === ' ' || e.key === 'r') { rotate(); return true; } return false; },
      hint() {
        const k = pieces.findIndex((p) => !p.placed); if (k < 0) return;
        sel = k; pEls.forEach((e, j) => e.classList.toggle('sel', j === k));
        const si = ex.slots.findIndex((sl) => !sl.done && sl.shape === pieces[k].shape && sl.s === pieces[k].s);
        const sv = U.$$('.fit-sil', wrap)[si]; if (sv) { sv.classList.add('glow'); setTimeout(() => sv.classList.remove('glow'), 2000); }
      },
      reveal() { done = true; ex.slots.forEach((sl, i) => { if (!sl.done) placedG.insertAdjacentHTML('beforeend', tanPoly(sl, 'fill="' + sl.color + '"')); sl.done = true; }); },
    };
  };

  /* =====================================================================
   * RECTA NUMÈRICA: tocar el lloc d'un número (amb salts opcionals de granota).
   *   ex.min, ex.max, ex.step, ex.labelEvery, ex.target, ex.jumps: {from, by, n}
   * ===================================================================== */
  W.numline = function (ex, root, ctl) {
    promptBox(ex, root, ctl);
    const vals = []; for (let v = ex.min; v <= ex.max; v += ex.step) vals.push(v);
    const pct = (v) => ((v - ex.min) / (ex.max - ex.min)) * 100;
    const lbl = (v) => ex.showAll || v === ex.min || v === ex.max || (ex.labelEvery && (v - ex.min) % ex.labelEvery === 0) || (ex.labels && ex.labels.includes(v));
    let arcs = '';
    if (ex.jumps) for (let k = 0; k < ex.jumps.n; k++) { const a = pct(ex.jumps.from + k * ex.jumps.by), b = pct(ex.jumps.from + (k + 1) * ex.jumps.by); arcs += '<span class="nl-arc" style="left:' + a + '%;width:' + (b - a) + '%;--d:' + k + '"></span>'; }
    const wrap = U.h('<div class="numline"><div class="nl-track">' + arcs +
      (ex.jumps ? '<span class="nl-frog" style="left:' + pct(ex.jumps.from) + '%">🐸</span>' : '') +
      vals.map((v, k) => '<button class="nl-tick nav-item' + (lbl(v) ? ' lab' : '') + '" data-v="' + v + '" data-k="' + k + '" style="left:' + pct(v) + '%"><i></i><b>' + (lbl(v) ? v : '') + '</b></button>').join('') + '<span class="nl-pin hidden">📍</span></div></div>');
    root.appendChild(wrap);
    const ticks = U.$$('.nl-tick', wrap);
    let done = false, cur = 0;
    // v2.29: les ratlletes són massa juntes per a un dit petit. Es pot tocar o arrossegar a qualsevol lloc (agafa la més propera),
    // ◀ ▶ mouen el senyal d'una en una i ✔ respon.
    const pin = U.$('.nl-pin', wrap), track = U.$('.nl-track', wrap);
    let at = null;   // ratlleta assenyalada
    const ok = W._okFix(root, () => { const k = at; point(null); tap(ticks[k]); });
    function point(k) {
      if (done && k != null) return;
      if (k !== at && k != null) OM.sound.play('click');
      at = k; ticks.forEach((t, i) => t.classList.toggle('sel', i === k));
      pin.classList.toggle('hidden', k == null); if (k != null) { pin.style.left = pct(vals[k]) + '%'; cur = k; }
      ok.on(k != null);
    }
    const nearest = (x) => { const r = track.getBoundingClientRect(); return U.clamp(Math.round(((x - r.left) / r.width) * (vals.length - 1)), 0, vals.length - 1); };
    if (ok) {
      const step = U.h('<div class="nl-step"><button class="btn big nav-item" data-d="-1" aria-label="' + OM.Lt('Enrere', 'Back') + '">◀</button><button class="btn big nav-item" data-d="1" aria-label="' + OM.Lt('Endavant', 'Forward') + '">▶</button></div>');
      wrap.appendChild(step);
      U.$$('button', step).forEach((b) => { b.onclick = () => point(at == null ? cur : U.clamp(at + +b.dataset.d, 0, vals.length - 1)); });
      const area = (e) => !e.target.closest('.nl-step');
      wrap.addEventListener('pointerdown', (e) => { if (area(e) && e.isPrimary !== false) point(nearest(e.clientX)); });
      wrap.addEventListener('pointermove', (e) => { if (area(e) && e.buttons === 1) { const k = nearest(e.clientX); if (k !== at) point(k); } });
    }
    if (ex.jumps) { const fr = U.$('.nl-frog', wrap); let k = 0; const hop = () => { if (!fr.isConnected || k >= ex.jumps.n) return; k++; fr.style.left = pct(ex.jumps.from + k * ex.jumps.by) + '%'; OM.sound.play('jump'); setTimeout(hop, 650); }; setTimeout(hop, 900); }
    function tap(el) {
      if (done) return;
      const v = +el.dataset.v;
      if (v === ex.target) { done = true; el.classList.add('right'); el.querySelector('b').textContent = v; ctl.answer(true, { el }); }
      else { el.classList.add('tried'); el.querySelector('b').textContent = v; flash(el, 'wrong'); ctl.answer(false, { el, silent: true }); OM.speech.say([L('Aquí hi ha el ' + v + '. ' + (v < ex.target ? 'Ves més cap a la dreta.' : 'Ves més cap a l\'esquerra.'), 'This is ' + v + '. ' + (v < ex.target ? 'Go further right.' : 'Go further left.'))]); }
    }
    ticks.forEach((t, k) => { t.onclick = (e) => { if (!ok) tap(t); else if (!e.detail) point(k); }; });   // amb el dit o el ratolí ja ho ha fet `pointerdown`
    return {
      key(e) {
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { cur = U.clamp(cur + (e.key === 'ArrowRight' ? 1 : -1), 0, ticks.length - 1); ticks[cur].focus(); if (ok) point(cur); return true; }
        if (e.key === 'Enter' && ok && at != null && (document.activeElement === ticks[at] || document.activeElement.tagName !== 'BUTTON')) { if (!e.repeat) ok.el.click(); return true; }
        if (e.key === 'Enter' && !ok && document.activeElement && document.activeElement.classList.contains('nl-tick')) { tap(document.activeElement); return true; }
        return false;
      },
      hint(level) {
        const near = vals.filter((v) => lbl(v)).reduce((a, v) => (Math.abs(v - ex.target) < Math.abs(a - ex.target) ? v : a), ex.min);
        const el = ticks.find((t) => +t.dataset.v === near); if (el) flash(el, 'glow', 1800);
        if (level >= 2) { const t = ticks.find((x) => +x.dataset.v === ex.target); if (t) flash(t, 'glow', 2400); }
      },
      reveal() { done = true; const t = ticks.find((x) => +x.dataset.v === ex.target); if (t) { t.classList.add('right'); t.querySelector('b').textContent = ex.target; } },
    };
  };

  /* =====================================================================
   * QUÈ HA DESAPAREGUT? Mirar, amagar i trobar el que falta.
   *   ex.items: [{key, html}], ex.gone: key, ex.options: [{value, html}], ex.shuffle2
   * ===================================================================== */
  W.peek = function (ex, root, ctl) {
    promptBox(ex, root, ctl);
    const wrap = U.h('<div class="peekbox"><div class="pk-stage">' + ex.items.map((it) => '<span class="pk-it">' + it.html + '</span>').join('') + '</div>' +
      '<button class="btn primary big nav-item pk-go">👀 ' + OM.Lt('Ja ho he mirat!', 'I looked!') + '</button></div>');
    root.appendChild(wrap);
    const stage = U.$('.pk-stage', wrap);
    let phase = 1, w2 = null;
    const go = () => {
      if (phase !== 1) return;
      phase = 2; OM.sound.play('whoosh');
      stage.classList.add('blink');
      setTimeout(() => {
        const rest = ex.items.filter((it) => it.key !== ex.gone);
        const shown = ex.shuffle2 ? U.shuffle(rest) : rest;
        stage.innerHTML = (ex.shuffle2 ? shown : ex.items).map((it) => '<span class="pk-it' + (it.key === ex.gone ? ' empty' : '') + '">' + (it.key === ex.gone ? '' : it.html) + '</span>').join('');
        stage.classList.remove('blink');
        U.$('.pk-go', wrap).remove();
        const sub = U.h('<div class="pk-q"></div>'); wrap.appendChild(sub);
        w2 = W.choice({ options: ex.options, answer: ex.gone, layout: 'row', prompt: { html: '' } }, sub, ctl);
        OM.speech.say([L('Quin és el que ha desaparegut?', 'Which one disappeared?')]);
      }, 450);
    };
    U.$('.pk-go', wrap).onclick = go;
    return {
      key(e) { if (phase === 1 && (e.key === 'Enter' || e.key === ' ')) { go(); return true; } return w2 ? w2.key(e) : false; },
      hint(level) {
        if (phase === 2) { const old = stage.innerHTML; stage.innerHTML = ex.items.map((it) => '<span class="pk-it">' + it.html + '</span>').join(''); setTimeout(() => { stage.innerHTML = old; }, 1600); if (w2 && level >= 2) w2.hint(level); }
      },
      reveal() { if (w2) w2.reveal(); },
    };
  };

  /* =====================================================================
   * RELACIONAR PARELLES: tocar un element de cada columna (es dibuixa una línia).
   *   ex.left: [{key, html, say?}], ex.right: [{key, html, say?}]
   * ===================================================================== */
  W.pairs = function (ex, root, ctl) {
    promptBox(ex, root, ctl);
    const right = ex.keepRight ? ex.right : U.shuffle(ex.right);
    const wrap = U.h('<div class="pairsbox"><svg class="pr-lines"></svg>' +
      '<div class="pr-col l">' + ex.left.map((it, i) => '<button class="pr-it opt" data-side="l" data-i="' + i + '">' + it.html + '</button>').join('') + '</div>' +
      '<div class="pr-col r">' + right.map((it, i) => '<button class="pr-it opt" data-side="r" data-i="' + i + '">' + it.html + '</button>').join('') + '</div></div>');
    root.appendChild(wrap);
    const svg = U.$('.pr-lines', wrap);
    let selL = null, selR = null, matched = 0, done = false;
    const lEls = U.$$('.pr-it[data-side="l"]', wrap), rEls = U.$$('.pr-it[data-side="r"]', wrap);
    function line(a, b) {
      const W0 = wrap.getBoundingClientRect(), ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect();
      svg.insertAdjacentHTML('beforeend', '<line x1="' + (ra.right - W0.left) + '" y1="' + (ra.top + ra.height / 2 - W0.top) + '" x2="' + (rb.left - W0.left) + '" y2="' + (rb.top + rb.height / 2 - W0.top) + '"/>');
    }
    function tryMatch() {
      if (selL == null || selR == null) return;
      const a = lEls[selL], b = rEls[selR];
      if (ex.left[selL].key === right[selR].key) {
        a.classList.add('match'); b.classList.add('match'); a.disabled = b.disabled = true; line(a, b);
        OM.sound.play('correct'); matched++;
        if (matched === ex.left.length) { done = true; setTimeout(() => ctl.answer(true, { el: wrap }), 300); }
      } else {
        flash(a, 'wrong'); flash(b, 'wrong');
        ctl.answer(false, { el: b, silent: true });
        sayL('Aquests dos no van junts.', 'These two do not go together.');
      }
      selL = selR = null; lEls.concat(rEls).forEach((e) => e.classList.remove('sel'));
    }
    lEls.forEach((el, i) => { el.onclick = () => { if (done) return; selL = i; lEls.forEach((e) => e.classList.toggle('sel', e === el)); OM.sound.play('click'); if (ex.left[i].say) OM.speech.say(ex.left[i].say); tryMatch(); }; });
    rEls.forEach((el, i) => { el.onclick = () => { if (done) return; selR = i; rEls.forEach((e) => e.classList.toggle('sel', e === el)); OM.sound.play('click'); if (right[i].say) OM.speech.say(right[i].say); tryMatch(); }; });
    return {
      noAutoReveal: true,
      key() { return false; },
      hint() { const i = lEls.findIndex((e) => !e.disabled); if (i < 0) return; const j = right.findIndex((r) => r.key === ex.left[i].key); flash(lEls[i], 'glow', 1800); flash(rEls[j], 'glow', 1800); },
      reveal() { done = true; lEls.forEach((a, i) => { if (a.disabled) return; const j = right.findIndex((r) => r.key === ex.left[i].key); a.classList.add('match'); rEls[j].classList.add('match'); line(a, rEls[j]); }); },
    };
  };

  /* =====================================================================
   * LES LLUMS QUE CANTEN (memòria de seqüències, sense pressa).
   *   ex.pads: [{color, icon}], ex.seq: [índex]
   * ===================================================================== */
  const NOTES = [523, 659, 784, 1047, 880, 587];
  W.simon = function (ex, root, ctl) {
    promptBox(ex, root, ctl);
    const wrap = U.h('<div class="simon n' + ex.pads.length + '">' + ex.pads.map((p, i) => '<button class="spad nav-item" data-i="' + i + '" style="--c:' + p.color + '">' + p.icon + '<span class="kbd">' + (i + 1) + '</span></button>').join('') +
      '<div class="sm-ctl"><span class="sm-dots">' + ex.seq.map(() => '<i></i>').join('') + '</span><button class="btn big nav-item sm-show">🔁 ' + OM.Lt('Torna-m\'ho a ensenyar', 'Show me again') + '</button></div></div>');
    root.appendChild(wrap);
    const pads = U.$$('.spad', wrap), dots = U.$$('.sm-dots i', wrap);
    let k = 0, showing = false, done = false, alive = true;
    const light = async (i, ms) => { pads[i].classList.add('lit'); OM.sound.tone ? OM.sound.tone(NOTES[i], 0.32) : OM.sound.play('pop'); await U.sleep(ms); pads[i].classList.remove('lit'); };
    async function show() {
      if (showing || done) return;
      showing = true; wrap.classList.add('showing'); k = 0; dots.forEach((d) => d.classList.remove('on'));
      await U.sleep(500);
      for (const i of ex.seq) { if (!alive) return; await light(i, 520); await U.sleep(230); }
      showing = false; wrap.classList.remove('showing');
    }
    async function tap(i) {
      if (showing || done) return;
      light(i, 260);
      if (i === ex.seq[k]) { dots[k].classList.add('on'); k++; if (k === ex.seq.length) { done = true; await U.sleep(300); ctl.answer(true, { el: wrap }); } }
      else { ctl.answer(false, { el: pads[i], silent: true }); sayL('Uix! Mira-ho una altra vegada.', 'Oops! Watch again.'); await U.sleep(800); show(); }
    }
    pads.forEach((p, i) => { p.onclick = () => tap(i); });
    U.$('.sm-show', wrap).onclick = show;
    setTimeout(show, 1600);
    return {
      noAutoReveal: true,
      key(e) { if (/^[1-9]$/.test(e.key) && +e.key <= pads.length) { tap(+e.key - 1); return true; } return false; },
      hint() { flash(pads[ex.seq[k]], 'glow', 1400); },
      reveal() { done = true; },
      destroy() { alive = false; },
    };
  };

  /* =====================================================================
   * CONSTRUIR UN NÚMERO amb barres de deu i cubs d'unitat.
   *   ex.target (0..99), ex.showNum
   * ===================================================================== */
  W.base10 = function (ex, root, ctl) {
    promptBox(ex, root, ctl);
    const wrap = U.h('<div class="b10box"><div class="b10-src"><button class="btn big nav-item" data-a="t">' + V.base10(1, 0) + '<span>+10</span></button><button class="btn big nav-item" data-a="u">' + V.base10(0, 1) + '<span>+1</span></button></div>' +
      '<div class="b10-mat" aria-label="Taula"></div><div class="b10-sum"><span class="b10-t">0</span> ' + OM.Lt('desenes', 'tens') + ' · <span class="b10-u">0</span> ' + OM.Lt('unitats', 'ones') + ' = <b class="b10-n">0</b></div>' + okBtn() + '</div>');
    root.appendChild(wrap);
    let t = 0, u = 0, done = false;
    const mat = U.$('.b10-mat', wrap);
    function draw() {
      mat.innerHTML = V.base10(t, u);
      U.$$('.b10-bar', mat).forEach((b) => { b.onclick = () => { if (!done && t > 0) { t--; OM.sound.play('click'); draw(); } }; });
      U.$$('.b10-units i', mat).forEach((b) => { b.onclick = () => { if (!done && u > 0) { u--; OM.sound.play('click'); draw(); } }; });
      U.$('.b10-t', wrap).textContent = t; U.$('.b10-u', wrap).textContent = u; U.$('.b10-n', wrap).textContent = t * 10 + u;
      wrap.classList.toggle('shownum', !!ex.showNum);
    }
    draw();
    const add = (k) => { if (done) return; if (k === 't' && t < 9) t++; else if (k === 'u' && u < 9) u++; else { sayL(k === 'u' ? 'Amb deu cubs ja tens una barra de deu!' : 'Ja n\'hi ha prou de barres.', k === 'u' ? 'Ten cubes make one ten bar!' : 'That is enough bars.'); return; } OM.sound.play('pop'); draw(); };
    U.$$('[data-a]', wrap).forEach((b) => { b.onclick = () => add(b.dataset.a); });
    U.$('[data-ok]', wrap).onclick = check;
    function check() {
      if (done) return;
      if (t * 10 + u === ex.target) { done = true; wrap.classList.add('solved'); ctl.answer(true, { el: mat }); return; }
      ctl.answer(false, { el: mat, silent: true });
      const tt = Math.floor(ex.target / 10), uu = ex.target % 10;
      OM.speech.say([L(t !== tt ? (t < tt ? 'Necessites més barres de deu.' : 'Tens massa barres de deu.') : (u < uu ? 'Necessites més cubs.' : 'Tens massa cubs.'), t !== tt ? (t < tt ? 'You need more ten bars.' : 'Too many ten bars.') : (u < uu ? 'You need more cubes.' : 'Too many cubes.'))]);
    }
    return {
      key(e) { if (e.key === 't' || e.key === 'T') { add('t'); return true; } if (e.key === 'u' || e.key === 'U' || e.key === ' ') { add('u'); return true; } if (e.key === 'Enter') { check(); return true; } if (e.key === 'Backspace') { if (u) u--; else if (t) t--; draw(); return true; } return false; },
      hint() { const tt = Math.floor(ex.target / 10), uu = ex.target % 10; OM.speech.say([L(ex.target + ' són ' + tt + (tt === 1 ? ' desena' : ' desenes') + ' i ' + uu + (uu === 1 ? ' unitat.' : ' unitats.'), ex.target + ' is ' + tt + ' tens and ' + uu + ' ones.')]); },
      reveal() { done = true; t = Math.floor(ex.target / 10); u = ex.target % 10; draw(); },
    };
  };

  /* =====================================================================
   * POSAR L'HORA movent les agulles amb botons.
   *   ex.h, ex.m (objectiu), ex.stepM (15 o 5)
   * ===================================================================== */
  W.clockset = function (ex, root, ctl) {
    promptBox(ex, root, ctl);
    let h = U.pick([12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].filter((x) => x !== ex.h)), m = 0, done = false;
    const wrap = U.h('<div class="clockset"><div class="cs-clock"></div><div class="cs-btns">' +
      '<div class="cs-row"><span class="cs-lbl">🕐 ' + OM.Lt('Agulla curta', 'Short hand') + '</span><button class="btn big nav-item" data-a="h-">↺</button><button class="btn big nav-item" data-a="h+">↻</button></div>' +
      '<div class="cs-row"><span class="cs-lbl">🕑 ' + OM.Lt('Agulla llarga', 'Long hand') + '</span><button class="btn big nav-item" data-a="m-">↺</button><button class="btn big nav-item" data-a="m+">↻</button></div></div>' + okBtn() + '</div>');
    root.appendChild(wrap);
    const draw = () => { U.$('.cs-clock', wrap).innerHTML = V.clock(h, m, 260); };
    draw();
    const step = ex.stepM || 15;
    const act = (a) => {
      if (done) return;
      if (a === 'h+') h = h % 12 + 1; if (a === 'h-') h = (h + 10) % 12 + 1;
      if (a === 'm+') { m += step; if (m >= 60) { m -= 60; h = h % 12 + 1; } }
      if (a === 'm-') { m -= step; if (m < 0) { m += 60; h = (h + 10) % 12 + 1; } }
      OM.sound.play('click'); draw();
    };
    U.$$('[data-a]', wrap).forEach((b) => { b.onclick = () => act(b.dataset.a); });
    U.$('[data-ok]', wrap).onclick = check;
    function check() {
      if (done) return;
      if (h === ex.h && m === ex.m) { done = true; wrap.classList.add('solved'); ctl.answer(true, { el: wrap }); return; }
      ctl.answer(false, { el: wrap, silent: true });
      OM.speech.say([L(m !== ex.m ? 'Mira l\'agulla llarga: marca els minuts.' : 'Mira l\'agulla curta: marca l\'hora.', m !== ex.m ? 'Look at the long hand: it shows the minutes.' : 'Look at the short hand: it shows the hour.')]);
    }
    return {
      key(e) { const a = { ArrowUp: 'h+', ArrowDown: 'h-', ArrowRight: 'm+', ArrowLeft: 'm-' }[e.key]; if (a) { act(a); return true; } if (e.key === 'Enter') { check(); return true; } return false; },
      hint() { if (m !== ex.m) { m = ex.m; draw(); } else { h = ex.h; draw(); } },
      reveal() { done = true; h = ex.h; m = ex.m; draw(); },
    };
  };
})();
