/* Components d'exercici reutilitzables. Cada component rep l'exercici generat, el contenidor
 * i un controlador `ctl` amb { answer(correcte, info), say(llista), sfx(nom) } i retorna
 * { key(e) → bool, hint(nivell), reveal(), destroy() }.
 *
 * Interacció pensada per a trackpad sense pantalla tàctil:
 *   - tot es pot fer amb un clic (seleccionar origen i després destinació),
 *   - v2.29: a les preguntes, tocar tria (i diu l'opció) i el botó ✔ respon: un toc sense voler no compta com a error,
 *   - arrossegar és opcional i tolerant (zones de deixada grans),
 *   - teclat: números/lletres per triar, fletxes per moure's, Enter per confirmar, Retrocés per desfer. */
(function () {
  'use strict';
  const OM = window.OM;
  const U = OM.util, V = OM.viz;
  const W = {};

  /* ---------- Utilitats comunes ---------- */
  function promptBox(ex, root, ctl) {
    const p = U.h('<div class="prompt">' + ((ex.prompt && ex.prompt.html) || '') + '</div>');
    root.appendChild(p);
    U.$$('[data-say]', p).forEach((b) => { b.onclick = () => { OM.sound.play('pop'); ctl.say(ex.prompt.sayBtn || ex.say); }; });
    if (ex.countable) {
      let count = 0;
      U.$$('.obj', p).forEach((o) => {
        o.setAttribute('role', 'button');
        o.onclick = () => {
          if (o.classList.contains('counted')) return;
          o.classList.add('counted');
          count++;
          o.dataset.n = count;
          OM.speech.say([OM.L(String(count), String(count))]);
        };
      });
      root._resetCount = () => { count = 0; U.$$('.obj', p).forEach((o) => { o.classList.remove('counted'); delete o.dataset.n; }); };
    }
    return p;
  }

  /** Arrossegament amb el trackpad, el ratolí o el dit (Pointer Events), amb llindar per no confondre'l amb un clic.
   *  v2.13.2: robust perquè la peça no es quedi mai «enganxada» al mig de la pantalla. Els moviments i la deixada
   *  s'escolten a `window` (fase de captura), no a l'element: si l'element es mou o es redibuixa a mig arrossegament
   *  (Chrome hi perd la captura del punter), l'arrossegament continua i acaba bé. Només n'hi ha un alhora (el segon dit
   *  s'ignora) i qualsevol cosa estranya (pointercancel, finestra que perd el focus, pestanya amagada, canvi d'exercici
   *  o de pantalla, nou pointerdown amb un de penjat) l'anul·la i esborra la peça flotant. */
  let dragCur = null;
  function dragCancel() {
    if (dragCur) { try { dragCur.cancel(); } catch (e) { /* res */ } }
    dragCur = null;
    U.$$('.drag-ghost').forEach((g) => g.remove());
    U.$$('.dragging').forEach((x) => x.classList.remove('dragging'));
    U.$$('.drop-hover').forEach((x) => x.classList.remove('drop-hover'));
  }
  function draggable(el, opts) {
    // Evita l'arrossegament natiu del navegador (imatges, SVG, text), que a Chrome talla els Pointer Events.
    el.addEventListener('dragstart', (e) => e.preventDefault());
    el.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || e.isPrimary === false) return;
      if (dragCur) dragCancel();   // si n'hi havia un de penjat, fora
      let ghost = null, moved = false, hover = null;
      const sx = e.clientX, sy = e.clientY, id = e.pointerId;
      const setHover = (t) => { if (hover === t) return; if (hover) hover.classList.remove('drop-hover'); hover = t; if (t) t.classList.add('drop-hover'); };
      const stop = () => {
        window.removeEventListener('pointermove', onMove, true);
        window.removeEventListener('pointerup', onUp, true);
        window.removeEventListener('pointercancel', onCancel, true);
        window.removeEventListener('blur', onCancel);
        document.removeEventListener('visibilitychange', onCancel);
        setHover(null);
        if (ghost) ghost.remove();
        ghost = null;
        el.classList.remove('dragging');
        if (dragCur === me) dragCur = null;
      };
      const onMove = (ev) => {
        if (ev.pointerId !== id) return;
        if (!el.isConnected) { stop(); return; }
        const dx = ev.clientX - sx, dy = ev.clientY - sy;
        if (!moved && Math.hypot(dx, dy) > 10) {
          moved = true;
          const r = el.getBoundingClientRect();
          ghost = el.cloneNode(true);
          ghost.classList.add('drag-ghost');
          ghost.classList.remove('sel', 'dragging', 'drop-hover');
          ghost.removeAttribute('id');
          ghost.style.width = r.width + 'px'; ghost.style.height = r.height + 'px';
          ghost.style.left = r.left + 'px'; ghost.style.top = r.top + 'px';
          document.body.appendChild(ghost);
          el.classList.add('dragging');
        }
        if (moved && ghost) {
          ghost.style.transform = 'translate(' + dx + 'px,' + dy + 'px) rotate(3deg)';
          setHover(hit(ev.clientX, ev.clientY, opts.targets));
        }
      };
      const onUp = (ev) => {
        if (ev.pointerId !== id) return;
        const wasMoved = moved && el.isConnected;
        const tgt = wasMoved ? hit(ev.clientX, ev.clientY, opts.targets) : null;
        stop();
        if (wasMoved) {
          el._suppressClick = true;
          setTimeout(() => { el._suppressClick = false; }, 50);
          if (tgt) opts.onDrop(tgt);
        }
      };
      const onCancel = (ev) => { if (ev && ev.type === 'pointercancel' && ev.pointerId !== id) return; stop(); };
      const me = { cancel: stop };
      dragCur = me;
      window.addEventListener('pointermove', onMove, true);
      window.addEventListener('pointerup', onUp, true);
      window.addEventListener('pointercancel', onCancel, true);
      window.addEventListener('blur', onCancel);
      document.addEventListener('visibilitychange', onCancel);
      try { el.setPointerCapture(id); } catch (er) { /* res */ }
    });
  }
  function hit(x, y, sel) {
    // Zona de deixada generosa: 30 px al voltant de cada destí.
    let best = null, bd = 1e9;
    U.$$(sel).forEach((t) => {
      const r = t.getBoundingClientRect();
      const m = 30;
      if (x >= r.left - m && x <= r.right + m && y >= r.top - m && y <= r.bottom + m) {
        const d = Math.hypot(x - (r.left + r.width / 2), y - (r.top + r.height / 2));
        if (d < bd) { bd = d; best = t; }
      }
    });
    return best;
  }
  const okBtn = (label) => '<button class="btn ok big nav-item" data-ok>' + (label || '✔ Fet') + '</button>';

  /* v2.29: una sola manera de respondre. A les preguntes, tocar una resposta només la tria; ✔ (sempre al mateix lloc,
   * a baix a la dreta) o Enter la donen per bona. Es pot desactivar a Pares → Configuració (`settings.confirmTap`). */
  /** Botó ✔ fix, o null si els pares han triat respondre amb un sol toc. */
  function okFix(root, fn) {
    if (OM.store.state.settings.confirmTap === false) return null;
    const b = U.h('<button class="btn ok okfix nav-item" data-ok disabled aria-label="' + OM.Lt('Comprovar', 'Check') + '">✔</button>');
    let timer = null;
    const remind = () => {
      if (!b.isConnected || b.disabled) return;
      if (OM.speech.speaking) timer = setTimeout(remind, 3000);   // no talla el que s'estigui dient
      else OM.speech.say([OM.L('Ara toca el botó verd!', 'Now click the green button!')]);
    };
    b.onclick = () => { clearTimeout(timer); fn(); };
    root.appendChild(b);
    return {
      el: b,
      /** S'encén quan hi ha una resposta triada (`picked`: el seu element, que no pot quedar sota el botó). */
      on(v, picked) {
        b.disabled = !v; clearTimeout(timer);
        if (!v) return;
        if (picked) uncover(picked, b);
        // Qui encara no hi està avesat i es queda esperant: se li recorda.
        if (OM.store.state.settings.autoInstructions && okNew()) timer = setTimeout(remind, 6000);
      },
    };
  }
  /** Encara s'ha d'explicar el ✔: les tres primeres partides en què surt. */
  const okNew = () => (+OM.store.state.meta.okTold || 0) < 3;
  /** Si `el` queda sota el botó fix (mòbils petits), mou la pantalla perquè es vegi sencer. */
  function uncover(el, b) {
    const r = el.getBoundingClientRect(), k = b.getBoundingClientRect();
    if (r.right > k.left && r.left < k.right && r.bottom > k.top && r.top < k.bottom) window.scrollBy({ top: r.bottom - k.top + 14, behavior: 'smooth' });
  }
  /** Tria d'una resposta entre els botons `els`, comuna a tots els components: tocar tria, ✔ o Enter responen.
   *  opts: { say(i): què es diu en triar, answer(i, el), locked(): ja està resolt } */
  function chooser(root, els, opts) {
    let sel = null;
    const set = (i) => {
      sel = i;
      els.forEach((x, k) => { x.classList.toggle('sel', k === i); x.setAttribute('aria-pressed', String(k === i)); });
      ok.on(i != null, els[i]);
    };
    const ok = okFix(root, () => { const i = sel; set(null); opts.answer(i, els[i]); });
    return {
      /** `e`: el clic, si n'hi ha. Amb un sol toc, l'altaveu de l'opció només la diu. */
      pick(i, e) {
        if (els[i].disabled || (opts.locked && opts.locked())) return;
        const say = opts.say && opts.say(i);
        if (!ok) { if (say && e && e.target.classList.contains('spk')) OM.speech.say(say); else opts.answer(i, els[i]); return; }
        set(i); els[i].focus({ preventScroll: true });
        if (say) OM.speech.say(say); else OM.sound.play('click');
      },
      /** Enter respon si la resposta triada és la que té el focus (si no, el navegador fa clic al botó enfocat). */
      enter(e) {
        const a = document.activeElement;
        if (e.key !== 'Enter' || !ok || sel == null || (a && a.tagName === 'BUTTON' && a !== els[sel])) return false;
        if (!e.repeat) ok.el.click();
        return true;
      },
      /** Una pista ha tret l'opció `el`: si era la triada, es deixa anar. */
      drop(el) { if (els[sel] === el) set(null); },
    };
  }
  const plainWords = (s) => ' ' + U.norm(s).replace(/[^a-z0-9ç]+/g, ' ').trim() + ' ';
  /** Tot el que l'enunciat diu en veu alta (instruccions i botó 🔊), a punt per buscar-hi paraules senceres. */
  const spoken = (ex) => plainWords([].concat(ex.say || [], (ex.prompt && ex.prompt.sayBtn) || []).map((x) => (x && x.text) || '').join(' '));
  /** L'enunciat ja diu la resposta («On posa MA?»)? Aleshores, dir les opcions en veu alta resoldria l'exercici. */
  function saysAnswer(ex, text) {
    const t = plainWords(text);
    return t.length > 2 && spoken(ex).includes(t);
  }
  /** Què es diu en tocar una opció, o null si no se n'ha de dir res. */
  function optionSay(ex, o) {
    if (o.hear) return o.hear;   // «Ajuda'm a llegir» (readhelp.js)
    if (!o.say) return null;
    return o.speaker || !givesAway(ex) ? o.say : null;
  }
  /** Dir les opcions resoldria l'exercici? Sí si l'enunciat diu la bona i es tracta de trobar-la escrita («On posa MA?»,
   *  «Toca el set»). Fora de lectura i anglès, no si té més de dues paraules (sense comptar l'article) o si l'enunciat també en diu una altra («ahir o avui?»). */
  function givesAway(ex) {
    const text = (o) => (o.say || []).map((x) => x.text).join(' ').replace(/^(?:l'|(?:el|la|els|les|un|una|the|an?) )/i, '');
    const good = ex.options.find((x) => String(x.value) === String(ex.answer));
    if (!good || !good.say || !saysAnswer(ex, text(good))) return false;
    if (ex.area === 'read' || ex.area === 'en') return true;
    return plainWords(text(good)).trim().split(' ').length <= 2 && !ex.options.some((o) => o !== good && o.say && saysAnswer(ex, text(o)));
  }

  /* ---------- Triar una opció ---------- */
  W.choice = function (ex, root, ctl) {
    promptBox(ex, root, ctl);
    const layout = ex.layout || 'grid';
    const box = U.h('<div class="options lay-' + layout + ' n' + ex.options.length + '"></div>');
    let locked = false;
    const useIndexKeys = !ex.options.some((o) => o.key) || !ex.keys;
    ex.options.forEach((o, i) => {
      const b = U.h('<button class="opt" data-i="' + i + '">' + o.html + (useIndexKeys && ex.options.length <= 9 ? '<span class="kbd">' + (i + 1) + '</span>' : '') + (o.speaker ? '<span class="spk" role="button" aria-label="Escolta" title="Escolta">🔊</span>' : '') + '</button>');
      b.onclick = (e) => ch.pick(i, e);   // l'altaveu fa el mateix que tocar l'opció: la diu i la tria
      box.appendChild(b);
    });
    root.appendChild(box);
    const btns = U.$$('.opt', box);
    const ch = chooser(root, btns, { say: (i) => optionSay(ex, ex.options[i]), answer: choose, locked: () => locked });
    function choose(i, b) {
      if (locked || b.disabled) return;
      const o = ex.options[i];
      if (String(o.value) === String(ex.answer)) {
        locked = true;
        b.classList.add('right');
        btns.forEach((x) => { if (x !== b) x.classList.add('dim'); });
        ctl.answer(true, { el: b });
      } else {
        b.classList.add('wrong'); b.disabled = true;
        setTimeout(() => b.classList.remove('wrong'), 600);
        b.classList.add('tried');
        if (o.say) OM.speech.say(o.say);
        ctl.answer(false, { el: b });
      }
    }
    const correctBtn = () => btns[ex.options.findIndex((o) => String(o.value) === String(ex.answer))];
    setTimeout(() => { if (btns[0] && !document.activeElement.closest?.('.modal')) btns[0].focus({ preventScroll: true }); }, 60);
    return {
      key(e) {
        if (locked) return false;
        if (ch.enter(e)) return true;
        const k = e.key;
        if (!useIndexKeys) {
          const i = ex.options.findIndex((o) => o.key && o.key.toUpperCase() === k.toUpperCase());
          if (i >= 0 && k.length === 1) { ch.pick(i); return true; }
        } else if (/^[1-9]$/.test(k) && +k <= btns.length) { ch.pick(+k - 1); return true; }
        return false;
      },
      hint(level) {
        if (level >= 2) {
          const wrong = btns.filter((b, i) => String(ex.options[i].value) !== String(ex.answer) && !b.disabled);
          if (wrong.length > 1) { const w = U.pick(wrong); ch.drop(w); w.disabled = true; w.classList.add('gone'); }
        }
        if (level >= 3) correctBtn().classList.add('glow');
      },
      reveal() { const c = correctBtn(); locked = true; c.classList.add('right', 'reveal'); },
    };
  };

  /* ---------- Escriure amb el teclat ---------- */
  /* v2.25: teclat propi per a tauletes i mòbils. El del sistema taparia mitja pantalla (i a l'iPad no surt sol), a més de
   * proposar paraules i corregir. Lletres amb accent només en català. */
  const PAD = {
    ca: 'qwertyuiop' + 'asdfghjklç' + 'zxcvbnm·' + 'àèéíòóúïü',
    en: 'qwertyuiop' + 'asdfghjkl\'' + 'zxcvbnm',
  };
  W.type = function (ex, root, ctl) {
    promptBox(ex, root, ctl);
    const touch = OM.touch();
    const upper = ex.lang === 'ca' && OM.text.mode() === 'upper' && !ex.numeric;
    const shown = (s) => (upper ? s.toLocaleUpperCase('ca') : s);
    const wrap = U.h('<div class="typebox' + (ex.numeric ? ' numeric' : '') + '">' +
      (ex.model ? '<div class="model ' + (ex.lang === 'en' ? 'en' : '') + '">' + U.esc(shown(ex.answer)) + '</div>' : '') +
      '<input class="kid-input ' + (upper ? 'upper' : '') + (ex.lang === 'en' ? ' en' : '') + '" type="text" inputmode="' + (touch ? 'none' : ex.numeric ? 'numeric' : 'text') + '" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" maxlength="40" aria-label="Escriu aquí">' +
      '<div class="diff"></div>' +
      '<div class="typebtns"></div>' + okBtn(touch ? '' : '✔ Enter') + '</div>');
    root.appendChild(wrap);
    const input = U.$('input', wrap), diff = U.$('.diff', wrap), btns = U.$('.typebtns', wrap);
    let done = false;
    if (ex.showLetters || ex.numeric || touch) {
      let letters;
      // Tot el que surt a la resposta ha de tenir tecla (coma decimal, signe menys, apòstrof...).
      const withAnswer = (keys) => keys.concat(Array.from(new Set(String(ex.answer).toLowerCase())).filter((c) => c !== ' ' && !keys.includes(c)));
      if (ex.numeric) letters = withAnswer('1234567890'.split(''));
      else if (!ex.showLetters) {
        wrap.classList.add('fullpad');
        letters = withAnswer(PAD[ex.lang === 'en' ? 'en' : 'ca'].split(''));
      } else {
        const base = Array.from(new Set(Array.from(ex.answer.toLowerCase()).filter((c) => c !== ' ')));
        const extra = U.sample('aeioumpstlnrc'.split('').filter((c) => !base.includes(c)), Math.min(3, 8 - Math.min(base.length, 8)));
        letters = U.shuffle(base.concat(extra));
      }
      if (!ex.numeric && ex.answer.includes(' ')) letters.push(' ');
      letters.forEach((c) => {
        const b = U.h('<button class="keycap nav-item">' + (c === ' ' ? '␣' : U.esc(shown(c))) + '</button>');
        b.onclick = () => { if (done) return; input.value += c; OM.sound.play('click'); input.focus(); };
        btns.appendChild(b);
      });
      const bs = U.h('<button class="keycap wide nav-item" aria-label="Esborrar">⌫</button>');
      bs.onclick = () => { input.value = input.value.slice(0, -1); input.focus(); };
      btns.appendChild(bs);
    }
    U.$('[data-ok]', wrap).onclick = check;
    setTimeout(() => input.focus(), 80);
    function check() {
      if (done) return;
      const v = input.value;
      if (!v.trim()) { input.focus(); return; }
      const good = ex.numeric ? v.trim() === String(ex.answer) : U.norm(v, ex.strict) === U.norm(ex.answer, ex.strict);
      if (good) {
        done = true; input.classList.add('right'); input.readOnly = true;
        diff.innerHTML = '';
        ctl.answer(true, { el: input });
      } else {
        input.classList.add('wrong'); setTimeout(() => input.classList.remove('wrong'), 600);
        // Mostrem quines lletres ja són correctes.
        const a = Array.from(U.norm(ex.answer, true)), b = Array.from(U.norm(v, true));
        diff.innerHTML = b.map((c, i) => '<span class="' + (U.norm(c) === U.norm(a[i] || '') ? 'ok' : 'ko') + '">' + U.esc(shown(c)) + '</span>').join('');
        ctl.answer(false, { el: input });
        input.focus();
      }
    }
    return {
      key(e) { if (e.key === 'Enter') { check(); return true; } if (document.activeElement !== input && e.key.length === 1 && !done) { input.focus(); } return false; },
      hint(level) { const pre = ex.answer.slice(0, Math.min(ex.answer.length, level)); input.value = pre; input.focus(); },
      reveal() { done = true; input.value = ex.answer; input.classList.add('reveal'); input.readOnly = true; },
    };
  };

  /* ---------- Ordenar fitxes (paraules, síl·labes, números) ---------- */
  W.build = function (ex, root, ctl) {
    promptBox(ex, root, ctl);
    const train = ex.style === 'train';
    const wrap = U.h('<div class="build ' + (train ? 'train' : '') + (ex.style && ex.style !== 'train' ? ' ' + ex.style : '') + '">' +
      '<div class="slots">' + (train ? '<span class="loco">🚂</span>' : '') + ex.target.map((_, i) => '<button class="slot nav-item" data-s="' + i + '" aria-label="Lloc ' + (i + 1) + '">' + (ex.slotNums ? '<span class="slotnum">' + (i + 1) + '</span>' : '') + '</button>').join('') + '</div>' +
      '<div class="pool">' + ex.tiles.map((t, i) => '<button class="tile opt ' + (ex.tileClass || '') + '" data-t="' + i + '">' + (ex.tilesHtml ? ex.tilesHtml[i] : U.esc(t)) + '</button>').join('') + '</div>' +
      '</div>');
    root.appendChild(wrap);
    const slots = U.$$('.slot', wrap), tiles = U.$$('.tile', wrap), pool = U.$('.pool', wrap);
    const state = ex.target.map(() => null);
    let sel = null, done = false;
    const ok = okFix(root, check);
    function render() {
      if (ok) ok.on(!done && !state.includes(null));
      slots.forEach((s, i) => {
        s.classList.toggle('sel', sel === i);
        const t = state[i];
        if (t != null && tiles[t].parentNode !== s) s.appendChild(tiles[t]);
        s.classList.toggle('filled', t != null);
      });
      tiles.forEach((t, i) => { if (!state.includes(i) && t.parentNode !== pool) pool.appendChild(t); });
    }
    function place(ti, si) {
      if (done) return;
      const cur = state.indexOf(ti);
      if (cur >= 0) state[cur] = null;
      if (si == null) si = sel != null && state[sel] == null ? sel : state.indexOf(null);
      if (si < 0) return;
      state[si] = ti;
      sel = null;
      OM.sound.play('pop');
      if (ex.sayTiles) OM.speech.say([{ text: ex.tiles[ti].toLowerCase(), lang: ex.lang || 'ca' }]);
      render();
      if (!ok && !state.includes(null)) setTimeout(check, 250);
    }
    function unplace(ti) { const i = state.indexOf(ti); if (i >= 0 && !done) { state[i] = null; OM.sound.play('click'); render(); } }
    tiles.forEach((t, i) => {
      t.onclick = () => { if (t._suppressClick) return; if (state.includes(i)) unplace(i); else place(i); };
      draggable(t, { targets: '.build .slot, .build .pool', onDrop: (tgt) => { if (tgt.classList.contains('slot')) place(i, +tgt.dataset.s); else unplace(i); } });
    });
    slots.forEach((s, i) => { s.onclick = (e) => { if (e.target !== s) return; sel = sel === i ? null : i; render(); }; });
    function check() {
      if (done || state.includes(null)) return;
      if (ok) ok.on(false);
      const got = state.map((t) => ex.tiles[t]);
      if (got.every((g, i) => U.norm(g, true) === U.norm(ex.target[i], true))) { done = true; wrap.classList.add('solved'); ctl.answer(true, { el: wrap }); return; }
      const bad = state.map((t, i) => [i, t]).filter(([i]) => U.norm(got[i], true) !== U.norm(ex.target[i], true));
      bad.forEach(([i]) => slots[i].classList.add('bad'));
      ctl.answer(false, { el: wrap });
      setTimeout(() => {
        if (done) return;
        // Només es treu la fitxa equivocada: mentrestant, una pista pot haver-hi posat la bona.
        bad.forEach(([i, t]) => { slots[i].classList.remove('bad'); if (state[i] === t) state[i] = null; });
        render();
      }, 900);
    }
    setTimeout(() => tiles[0] && tiles[0].focus({ preventScroll: true }), 80);
    return {
      key(e) {
        if (done) return false;
        const a = document.activeElement;
        if (e.key === 'Enter' && ok && !ok.el.disabled && (a.tagName !== 'BUTTON' || wrap.contains(a))) { if (!e.repeat) ok.el.click(); return true; }
        if (e.key === 'Backspace') { for (let i = state.length - 1; i >= 0; i--) if (state[i] != null) { unplace(state[i]); break; } return true; }
        if (e.key.length === 1 && /\S/.test(e.key) && !/^[1-9]$/.test(e.key) || (/^[0-9]$/.test(e.key) && ex.style === 'train')) {
          const k = e.key.toLowerCase();
          const cand = tiles.findIndex((t, i) => !state.includes(i) && ex.tiles[i].toLowerCase().startsWith(k));
          if (cand >= 0) { place(cand); return true; }
        }
        return false;
      },
      hint() {
        const i = state.findIndex((t, k) => t == null || U.norm(ex.tiles[t], true) !== U.norm(ex.target[k], true));
        if (i < 0) return;
        if (state[i] != null) state[i] = null;
        const ti = tiles.findIndex((t, k) => !state.includes(k) && U.norm(ex.tiles[k], true) === U.norm(ex.target[i], true));
        if (ti >= 0) { slots[i].classList.remove('bad'); sel = i; place(ti, i); }
      },
      reveal() {
        done = true;
        const used = new Set();
        ex.target.forEach((tg, i) => { const ti = ex.tiles.findIndex((t, k) => !used.has(k) && U.norm(t, true) === U.norm(tg, true)); used.add(ti); state[i] = ti; });
        slots.forEach((s) => s.classList.remove('bad')); render(); wrap.classList.add('solved');
      },
    };
  };

  /* ---------- Posar i treure objectes (manipulatiu) ---------- */
  W.tap = function (ex, root, ctl) {
    promptBox(ex, root, ctl);
    const wrap = U.h('<div class="tapbox">' +
      '<button class="source nav-item" aria-label="Afegir">' + V.emo(ex.emoji) + '<span class="plus">+</span></button>' +
      '<div class="basket" aria-label="Cistella"><div class="basket-items"></div><span class="basket-icon">🧺</span></div>' +
      okBtn() + '</div>');
    root.appendChild(wrap);
    const items = U.$('.basket-items', wrap), basket = U.$('.basket', wrap), src = U.$('.source', wrap);
    let n = 0, done = false;
    function draw() {
      items.innerHTML = '';
      for (let i = 0; i < n; i++) {
        const b = U.h('<button class="bobj" aria-label="Treure">' + ex.emoji + '</button>');
        b.onclick = () => remove();
        items.appendChild(b);
      }
    }
    function add() { if (done || n >= ex.max) return; n++; draw(); OM.sound.play('pop'); OM.speech.say([OM.L(String(n), String(n))]); const last = items.lastElementChild; if (last) last.classList.add('popin'); }
    function remove() { if (done || n <= 0) return; n--; draw(); OM.sound.play('click'); OM.speech.say([OM.L(String(n), String(n))]); }
    src.onclick = () => { if (!src._suppressClick) add(); };
    draggable(src, { targets: '.tapbox .basket', onDrop: add });
    U.$('[data-ok]', wrap).onclick = check;
    function check() {
      if (done) return;
      if (n === ex.target) { done = true; basket.classList.add('solved'); ctl.answer(true, { el: basket }); }
      else {
        basket.classList.add('wrong'); setTimeout(() => basket.classList.remove('wrong'), 600);
        ctl.answer(false, { el: basket });
        OM.speech.say([n > ex.target ? OM.L('N\'hi ha massa. Treu-ne alguna.', 'Too many. Take some out.') : OM.L('En falten. Posa\'n més.', 'Not enough. Add some more.')], { queue: true });
      }
    }
    setTimeout(() => src.focus({ preventScroll: true }), 80);
    return {
      key(e) {
        if (e.key === ' ' || e.key === '+') { add(); return true; }
        if (e.key === 'Backspace' || e.key === '-') { remove(); return true; }
        if (e.key === 'Enter' && document.activeElement !== src) { check(); return true; }
        return false;
      },
      hint() { OM.speech.say([OM.L('Ara n\'hi ha ' + n + '. N\'has de posar ' + ex.target + '.', 'Now there are ' + n + '. You need ' + ex.target + '.')]); },
      reveal() { n = ex.target; draw(); done = true; basket.classList.add('solved'); },
    };
  };

  /* ---------- Joc de memòria ---------- */
  W.memory = function (ex, root, ctl) {
    const cards = U.shuffle(ex.pairs.flatMap((p) => [{ key: p.key, html: p.a, say: p.say }, { key: p.key, html: p.b, say: p.say }]));
    const cols = cards.length <= 6 ? 3 : 4;
    const grid = U.h('<div class="memory cols' + cols + '">' + cards.map((c, i) => '<button class="mcard opt" data-i="' + i + '" aria-label="Carta ' + (i + 1) + '"><span class="back">❓</span><span class="face">' + c.html + '</span></button>').join('') + '</div>');
    root.appendChild(grid);
    const els = U.$$('.mcard', grid);
    let open = [], matched = 0, mism = 0, busy = false;
    els.forEach((el, i) => {
      el.onclick = () => {
        if (busy || el.classList.contains('up')) return;
        el.classList.add('up'); OM.sound.play('flip');
        if (cards[i].say) OM.speech.say(cards[i].say);
        open.push(i);
        if (open.length === 2) {
          const [a, b] = open; open = [];
          if (cards[a].key === cards[b].key) {
            els[a].classList.add('match'); els[b].classList.add('match');
            OM.sound.play('correct');
            matched++;
            if (matched === ex.pairs.length) setTimeout(() => ctl.answer(true, { el: grid, extraErrors: Math.min(2, Math.floor(mism / Math.max(2, ex.pairs.length))) }), 500);
          } else {
            mism++; busy = true;
            setTimeout(() => { els[a].classList.remove('up'); els[b].classList.remove('up'); busy = false; }, 1000);
          }
        }
      };
    });
    setTimeout(() => els[0].focus({ preventScroll: true }), 80);
    return {
      key(e) { if (/^[1-9]$/.test(e.key) && +e.key <= els.length) { els[+e.key - 1].click(); return true; } return false; },
      hint() { busy = true; els.forEach((e) => e.classList.add('peek')); setTimeout(() => { els.forEach((e) => e.classList.remove('peek')); busy = false; }, 1500); },
      reveal() { els.forEach((e) => e.classList.add('up', 'match')); },
      noAutoReveal: true,
    };
  };

  /* ---------- Pagar amb monedes ---------- */
  W.coins = function (ex, root, ctl) {
    promptBox(ex, root, ctl);
    const wrap = U.h('<div class="coinsbox"><div class="purse">' + ex.coins.map((c, i) => '<button class="coinbtn opt" data-c="' + i + '" aria-label="' + c.label + '">' + V.coin(c, 84) + '</button>').join('') + '</div>' +
      '<div class="tray" aria-label="Safata"><div class="tray-items"></div><span class="total hidden"></span></div>' + okBtn('✔ Pagar') + '</div>');
    root.appendChild(wrap);
    const tray = U.$('.tray-items', wrap), total = U.$('.total', wrap);
    const paid = [];
    let done = false;
    const sum = () => paid.reduce((a, c) => a + c.v, 0);
    const fmt = (v) => (v >= 100 ? (v / 100).toFixed(2).replace('.', ',') + ' €' : v + ' c');
    function draw() {
      tray.innerHTML = '';
      paid.forEach((c, i) => { const b = U.h('<button class="paid">' + V.coin(c, 60) + '</button>'); b.onclick = () => { if (done) return; paid.splice(i, 1); OM.sound.play('click'); draw(); }; tray.appendChild(b); });
      total.textContent = fmt(sum());
    }
    U.$$('.coinbtn', wrap).forEach((b) => {
      const c = ex.coins[+b.dataset.c];
      const add = () => { if (done || paid.length >= 20) return; paid.push(c); OM.sound.play('coin'); draw(); };
      b.onclick = () => { if (!b._suppressClick) add(); };
      draggable(b, { targets: '.coinsbox .tray', onDrop: add });
    });
    U.$('[data-ok]', wrap).onclick = check;
    function check() {
      if (done) return;
      const s = sum();
      if (s === ex.price) { done = true; total.classList.remove('hidden'); ctl.answer(true, { el: wrap }); }
      else {
        ctl.answer(false, { el: wrap });
        OM.speech.say([s > ex.price ? OM.L('T\'has passat. Treu alguna moneda tocant-la.', 'That is too much. Click a coin to take it out.') : OM.L('Encara en falta. Afegeix més monedes.', 'Not enough yet. Add more coins.')], { queue: true });
      }
    }
    return {
      key(e) { if (e.key === 'Backspace') { if (paid.length && !done) { paid.pop(); draw(); } return true; } if (e.key === 'Enter' && !document.activeElement.classList.contains('coinbtn')) { check(); return true; } return false; },
      hint() { total.classList.remove('hidden'); const v = sum(); OM.speech.say([OM.L('Ara tens ' + (v >= 100 ? fmt(v).replace(',', ' amb ') : v + ' cèntims') + '.', 'Now you have ' + (v >= 100 ? Math.floor(v / 100) + ' euros and ' + (v % 100) + ' cents' : v + ' cents') + '.')]); },
      reveal() { done = true; total.classList.remove('hidden'); total.textContent = fmt(ex.price); },
    };
  };

  /* ---------- Trobar una tecla al teclat físic ---------- */
  const KB_ROWS = [['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'], ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L', 'Ñ', 'Ç'], ['Z', 'X', 'C', 'V', 'B', 'N', 'M']];
  function keyboardHTML() {
    return '<div class="kb">' + KB_ROWS.map((r, i) => '<div class="kb-row r' + i + '">' + r.map((k) => '<span class="kb-key" data-k="' + k + '">' + k + '</span>').join('') + '</div>').join('') + '<div class="kb-row"><span class="kb-key space" data-k=" ">espai</span></div></div>';
  }
  W.keyboardHTML = keyboardHTML;
  W.keyfind = function (ex, root, ctl) {
    const L = OM.content.catalan.letter(ex.key);
    const wrap = U.h('<div class="keyfind"><div class="bigletter">' + U.esc(OM.text.ca(ex.key)) + '</div>' + keyboardHTML() + '</div>');
    root.appendChild(wrap);
    // A tauletes i mòbils (sense teclat físic) les tecles del dibuix es poden tocar des del principi.
    let done = false, clickable = false, cur = null, ok = null;
    /** Tecles petites i juntes: tocar tria, ✔ respon. */
    const enable = () => { if (clickable) return; clickable = true; ok = okFix(root, () => { const k = cur; mark(null); press(k); }); };
    if (OM.touch()) enable();
    const mark = (k) => { cur = k; U.$$('.kb-key', wrap).forEach((x) => x.classList.toggle('sel', x.dataset.k === k)); ok.on(!!k); };
    const keyEl = (k) => U.$('.kb-key[data-k="' + k + '"]', wrap);
    U.$$('.kb-key', wrap).forEach((el) => { el.onclick = () => { if (done || !clickable) return; if (ok) { OM.sound.play('click'); mark(el.dataset.k); } else press(el.dataset.k); }; });
    function press(k) {
      if (done) return;
      const el = keyEl(k);
      if (k === ex.key) {
        done = true;
        if (el) el.classList.add('right');
        ctl.answer(true, { el: el || wrap });
      } else {
        if (el) { el.classList.add('wrong'); setTimeout(() => el.classList.remove('wrong'), 700); }
        const other = OM.content.catalan.letter(k);
        ctl.answer(false, { el: el || wrap, silent: true });
        OM.speech.say((other ? [OM.L('Aquesta és la', 'That is'), { text: other.name, lang: 'ca' }] : []).concat([OM.L('Busca la', 'Find'), { text: L ? L.name : ex.key, lang: 'ca' }]));
      }
    }
    return {
      key(e) {
        if (e.metaKey || e.ctrlKey || e.altKey || e.key.length !== 1) return false;
        press(e.key.toLocaleUpperCase('ca'));
        return true;
      },
      hint(level) { const el = keyEl(ex.key); if (el) el.classList.add('glow'); if (level >= 2) enable(); },
      reveal() { const el = keyEl(ex.key); if (el) el.classList.add('right'); done = true; },
    };
  };

  /* ---------- Escolta i repeteix (pronunciació, sense avaluació) ---------- */
  W.repeat = function (ex, root, ctl) {
    ex.noScore = true;
    promptBox(ex, root, ctl);
    const sr = OM.store.state.settings.speechRecognition && OM.listen.supported;
    const wrap = U.h('<div class="repeatbox">' +
      '<div class="rp-row"><button class="btn big nav-item" data-l="n">🔊 ' + OM.Lt('Escolta', 'Listen') + '</button><button class="btn big nav-item" data-l="s">🐢 ' + OM.Lt('A poc a poc', 'Slowly') + '</button></div>' +
      (sr ? '<button class="btn mic big nav-item" data-mic>🎤 ' + OM.Lt('Ara tu!', 'Your turn!') + '</button><div class="heard"></div>' : '<div class="saytxt">🗣️ ' + OM.Lt('Ara digues-ho tu en veu alta!', 'Now you say it out loud!') + '</div>') +
      okBtn('✔ ' + OM.Lt('Ho he dit!', 'I said it!')) + '</div>');
    root.appendChild(wrap);
    const say = [{ text: ex.text, lang: ex.lang }];
    U.$('[data-l="n"]', wrap).onclick = () => OM.speech.say(say);
    U.$('[data-l="s"]', wrap).onclick = () => OM.speech.say([{ text: ex.text, lang: ex.lang, slow: true }]);
    let done = false;
    const finish = () => { if (done) return; done = true; ctl.answer(true, { el: wrap }); };
    U.$('[data-ok]', wrap).onclick = finish;
    if (sr) {
      const mic = U.$('[data-mic]', wrap), heard = U.$('.heard', wrap);
      mic.onclick = async () => {
        OM.speech.cancel();
        mic.classList.add('listening'); mic.textContent = '👂 T\'escolto...';
        const r = await OM.listen.once(ex.lang, 6000);
        mic.classList.remove('listening'); mic.textContent = '🎤 Ara tu!';
        if (!r.ok) { heard.textContent = r.reason === 'not-allowed' ? 'Cal donar permís al micròfon (ho han de fer els pares).' : 'No t\'he sentit bé. Torna-ho a provar!'; return; }
        const target = U.norm(ex.text).replace(/[^a-z ]/g, '');
        const match = r.alts.some((a) => { const n = U.norm(a).replace(/[^a-z ]/g, ''); return n === target || n.includes(target) || target.includes(n) && n.length > 2; });
        heard.innerHTML = 'He entès: <b class="en">«' + U.esc(r.alts[0] || '') + '»</b>' + (match ? ' 👏' : '<br><small>No passa res, el reconeixement de veu no sempre ho entén. Torna-ho a provar o prem «Ho he dit».</small>');
        if (match) setTimeout(finish, 900);
      };
    }
    return { key(e) { if (e.key === 'Enter') { finish(); return true; } return false; }, hint() { OM.speech.say([{ text: ex.text, lang: ex.lang, slow: true }]); }, reveal() {} };
  };

  /* ---------- Moure un personatge amb les fletxes ---------- */
  W.arrows = function (ex, root, ctl) {
    const icons = { up: '⬆️', down: '⬇️', left: '⬅️', right: '➡️' };
    const wrap = U.h('<div class="arrowsbox"><div class="instr"><span class="ins-ic"></span><span class="ins-tx ' + (ex.lang === 'en' ? 'en' : '') + '"></span></div><div class="agrid" style="--w:' + ex.w + ';--h:' + ex.h + '"></div>' +
      '<div class="apad"><button class="ak nav-item" data-d="up">⬆️</button><div><button class="ak nav-item" data-d="left">⬅️</button><button class="ak nav-item" data-d="down">⬇️</button><button class="ak nav-item" data-d="right">➡️</button></div></div></div>');
    root.appendChild(wrap);
    const grid = U.$('.agrid', wrap);
    for (let y = 0; y < ex.h; y++) for (let x = 0; x < ex.w; x++) grid.appendChild(U.h('<span class="acell" data-x="' + x + '" data-y="' + y + '"></span>'));
    const hero = U.h('<span class="hero">' + ex.hero + '</span>');
    const goal = U.h('<span class="goal">' + ex.target + '</span>');
    grid.appendChild(goal); grid.appendChild(hero);
    let p = Object.assign({}, ex.start), k = 0, done = false;
    const place = (el, q) => { el.style.setProperty('--x', q.x); el.style.setProperty('--y', q.y); };
    place(hero, p); place(goal, ex.goal);
    const showLvl = (ex.level || 1) <= 2;
    function showInstr() {
      const d = ex.steps[k];
      U.$('.ins-ic', wrap).textContent = showLvl ? icons[d] : '❓';
      U.$('.ins-tx', wrap).textContent = ex.words[d];
      U.$$('.acell', grid).forEach((c) => c.classList.remove('trail'));
    }
    showInstr();
    const D = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
    function move(d) {
      if (done) return;
      if (d === ex.steps[k]) {
        p = { x: p.x + D[d][0], y: p.y + D[d][1] };
        place(hero, p); OM.sound.play('jump');
        k++;
        if (k >= ex.steps.length) { done = true; hero.classList.add('arrived'); ctl.answer(true, { el: hero }); return; }
        showInstr();
        OM.speech.say([{ text: ex.words[ex.steps[k]], lang: ex.lang }]);
      } else {
        hero.classList.add('bonk'); setTimeout(() => hero.classList.remove('bonk'), 400);
        ctl.answer(false, { el: hero, silent: true });
        OM.speech.say([{ text: ex.lang === 'en' ? 'Oops! ' + ex.words[ex.steps[k]] : 'Ui! Escolta: ' + ex.words[ex.steps[k]], lang: ex.lang }]);
      }
    }
    U.$$('.ak', wrap).forEach((b) => { b.onclick = () => move(b.dataset.d); });
    return {
      key(e) { const m = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' }[e.key]; if (m) { move(m); return true; } return false; },
      repeatSay() { return [{ text: ex.words[ex.steps[k]], lang: ex.lang }]; },
      hint() { U.$('.ins-ic', wrap).textContent = icons[ex.steps[k]]; U.$('.ak[data-d="' + ex.steps[k] + '"]', wrap).classList.add('glow'); },
      reveal() { done = true; p = ex.goal; place(hero, p); hero.classList.add('arrived'); },
    };
  };

  OM.widgets = W;
  OM.widgets.draggable = draggable;
  OM.widgets.dragCancel = dragCancel;
  OM.widgets._promptBox = promptBox;
  OM.widgets._hit = hit;
  OM.widgets._okBtn = okBtn;
  Object.assign(OM.widgets, { _okFix: okFix, _okNew: okNew, _chooser: chooser, _optionSay: optionSay, _givesAway: givesAway, _saysAnswer: saysAnswer, _spoken: spoken, _plainWords: plainWords });
})();
