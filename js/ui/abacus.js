/* Món de l'àbac (v2.18): l'àbac que es toca (component `abacus`) i l'àbac lliure (pantalla `abacus`).
 * Mateix contracte que widgets.js: (ex, root, ctl) → { key, hint, reveal, destroy?, repeatSay? }.
 *   ex.mode: 'set' posa un número · 'clear' posa'l a zero · 'op' fes l'operació · 'flash' mira'l i recorda'l · 'tutor' pas a pas
 *   ex.cols columnes · ex.start valor inicial · ex.answer valor final · ex.showVal ensenya el número a sota
 *   (v2.20) ex.beadVals valor escrit a cada bola · ex.meter comptador de rodones al costat (una columna) · ex.dec xifres decimals
 * Tocar una bola la mou amb les que té entremig (com en un àbac de debò); també es pot arrossegar amunt o avall.
 * Teclat: ← → canvien de columna, ↑ ↓ mouen boles d'1, 5 o espai la bola de 5, Retrocés torna a l'inici, Enter comprova. */
(function () {
  'use strict';
  const OM = window.OM;
  const U = OM.util, V = OM.viz, W = OM.widgets;
  const T = (c, e) => OM.L(c, e);
  const G = V.ABAC;   // mides del dibuix

  /** Àbac interactiu dins de `host`. Retorna { get, set, lock, showVal, glow, key, el }. */
  function live(host, opts) {
    let cols = opts.cols, d = [], locked = false, sel = -1, showVal = !!opts.showVal;
    const box = U.h('<div class="abx"><div class="abx-svg"></div></div>');
    host.appendChild(box);
    let svg;
    const digits = (v) => String(Math.max(0, v)).padStart(cols, '0').slice(-cols).split('').map(Number);
    function build(v) {
      U.$('.abx-svg', box).innerHTML = V.abacus(v, { cols, live: true, bv: opts.beadVals, dec: opts.dec });
      svg = U.$('svg', box); d = digits(v); draw(); bind();
    }
    function draw() {
      d.forEach((n, c) => {
        const h = n >= 5 ? 1 : 0, e = n % 5;
        U.$$('.ab-bead[data-c="' + c + '"]', svg).forEach((b) => {
          const i = +b.dataset.b, on = i < 0 ? !!h : i < e;
          b.style.transform = 'translate(' + G.x(c) + 'px,' + G.y(i, on) + 'px)';
          b.classList.toggle('on', on);
        });
        const t = U.$('.ab-val[data-c="' + c + '"]', svg);
        if (t) t.textContent = n;
      });
      svg.classList.toggle('vals', showVal);
      if (opts.onDraw) opts.onDraw(Number(d.join('')));
      U.$$('.ab-col', svg).forEach((r) => r.classList.toggle('sel', +r.dataset.c === sel));
    }
    const get = () => Number(d.join(''));
    function put(c, n) { if (n === d[c]) return; d[c] = n; OM.sound.play('click'); clearGlow(); draw(); if (opts.onChange) opts.onChange(get()); }
    /** Posa la bola b de la columna c tocant (o no) la barra, arrossegant les que té entremig. */
    function move(c, b, on) {
      const h = d[c] >= 5 ? 5 : 0, e = d[c] % 5;
      if (b < 0) put(c, (on ? 5 : 0) + e);
      else put(c, h + (on ? Math.max(e, b + 1) : Math.min(e, b)));
    }
    const isOn = (c, b) => (b < 0 ? d[c] >= 5 : b < d[c] % 5);
    function at(ev) {
      const m = svg.getScreenCTM(); if (!m) return null;
      const p = new DOMPoint(ev.clientX, ev.clientY).matrixTransform(m.inverse());
      const c = U.clamp(Math.floor((p.x - G.pad) / G.cw), 0, cols - 1);
      if (p.y < G.beam + 4) return { c, b: -1, y: p.y };
      let b = 0, bd = 1e9;
      for (let i = 0; i < 4; i++) { const q = Math.abs(p.y - (G.y(i, isOn(c, i)) + G.bh / 2)); if (q < bd) { bd = q; b = i; } }
      return { c, b, y: p.y };
    }
    function bind() {
      let cur = null;
      svg.addEventListener('pointerdown', (ev) => {
        if (locked || ev.button !== 0 || ev.isPrimary === false) return;
        const p = at(ev); if (!p) return;
        ev.preventDefault(); sel = -1; cur = Object.assign(p, { id: ev.pointerId, moved: false });
        try { svg.setPointerCapture(ev.pointerId); } catch (e) { /* res */ }
      });
      svg.addEventListener('pointermove', (ev) => {
        if (!cur || ev.pointerId !== cur.id || locked) return;
        const p = at(ev); if (!p || Math.abs(p.y - cur.y) < 9) return;
        const down = p.y > cur.y;
        cur.moved = true; cur.y = p.y;
        move(cur.c, cur.b, cur.b < 0 ? down : !down);
      });
      svg.addEventListener('pointerup', (ev) => {
        if (!cur || ev.pointerId !== cur.id) return;
        const c = cur; cur = null;
        if (!c.moved && !locked) move(c.c, c.b, !isOn(c.c, c.b));
      });
      svg.addEventListener('pointercancel', () => { cur = null; });
    }
    const clearGlow = () => U.$$('.ab-bead.glow', svg).forEach((b) => b.classList.remove('glow'));
    build(opts.start || 0);
    return {
      el: box, get,
      set(v) { d = digits(v); clearGlow(); draw(); },
      lock(on) { locked = on; box.classList.toggle('locked', on); },
      showVal(on) { showVal = on; draw(); },
      cols(n) { const v = get(); cols = n; sel = -1; build(v % Math.pow(10, n)); },
      /** Fa brillar les boles que s'han de moure per arribar a v. */
      glow(v) {
        clearGlow();
        digits(v).forEach((n, c) => U.$$('.ab-bead[data-c="' + c + '"]', svg).forEach((b) => {
          const i = +b.dataset.b, on = i < 0 ? n >= 5 : i < n % 5;
          if (on !== isOn(c, i)) b.classList.add('glow');
        }));
      },
      key(e) {
        if (locked) return false;
        const c = sel < 0 ? cols - 1 : sel, k = e.key;
        if (k === 'ArrowLeft' || k === 'ArrowRight') { sel = sel < 0 ? cols - 1 : U.clamp(sel + (k === 'ArrowLeft' ? -1 : 1), 0, cols - 1); draw(); return true; }
        if (k === 'ArrowUp') { sel = c; if (d[c] % 5 < 4) put(c, d[c] + 1); else draw(); return true; }
        if (k === 'ArrowDown') { sel = c; if (d[c] % 5 > 0) put(c, d[c] - 1); else draw(); return true; }
        if (k === '5' || k === ' ') { sel = c; move(c, -1, d[c] < 5); return true; }
        return false;
      },
    };
  }

  /** Quin dit fa el moviment de `a` a `b` (el gest habitual): polze per pujar boles d'1, índex per a la resta. */
  function finger(a, b, cols) {
    const p = (v) => String(v).padStart(cols, '0').split('').map(Number), x = p(a), y = p(b);
    const c = x.findIndex((n, i) => n !== y[i]);
    if (c < 0) return '';
    const up = y[c] % 5 > x[c] % 5, five = (x[c] >= 5) !== (y[c] >= 5);
    const f = [];
    if (five) f.push('☝️ ' + OM.Lt('Índex', 'Index finger') + (y[c] >= 5 ? ' ⬇️' : ' ⬆️'));
    if (x[c] % 5 !== y[c] % 5) f.push(up ? '👍 ' + OM.Lt('Polze', 'Thumb') + ' ⬆️' : '☝️ ' + OM.Lt('Índex', 'Index finger') + ' ⬇️');
    return f.join(' · ');
  }

  W.abacus = function (ex, root, ctl) {
    W._promptBox(ex, root, ctl);
    const wrap = U.h('<div class="abbox m-' + ex.mode + '"><div class="ab-cap" aria-live="polite"></div><div class="ab-host' + (ex.meter ? ' has-meter' : '') + '"></div><div class="ab-btns"></div></div>');
    root.appendChild(wrap);
    const cap = U.$('.ab-cap', wrap), btns = U.$('.ab-btns', wrap);
    let done = false, alive = true, phase = 'play', mine = 0, last = ex.say, skip = null;
    /* v2.20. Comptador (ex.meter, una columna): ensenya què val el que hi ha a l'àbac amb rodones que es poden comptar.
     * La bola de dalt és un grup de cinc; cada bola de baix, una rodona. En moure una bola surt «+1», «−5»... */
    const meter = ex.meter ? U.h('<div class="ab-meter" aria-hidden="true"></div>') : null;
    let shown = null;
    function paintMeter(v) {
      if (!meter || v === shown) return;
      const five = v >= 5, n = v % 5, dot = '<i class="abm-one"></i>', delta = shown == null ? 0 : v - shown;
      shown = v;
      meter.innerHTML = '<div class="abm-dots">' + (five ? '<span class="abm-five">' + dot.repeat(5) + '<b>5</b></span>' : '') + (n ? '<span class="abm-ones">' + dot.repeat(n) + '</span>' : '') + (v ? '' : '<span class="abm-none">' + U.esc(OM.Lt('Cap bola toca la barra', 'No bead touches the bar')) + '</span>') + '</div>' +
        '<div class="abm-eq">' + (five && n ? '<span>5 + ' + n + ' =</span>' : '') + '<b class="abm-n">' + v + '</b></div>' +
        (delta ? '<span class="abm-delta ' + (delta > 0 ? 'up' : 'dn') + '">' + (delta > 0 ? '+' : '−') + Math.abs(delta) + '</span>' : '');
    }
    const ab = live(U.$('.ab-host', wrap), { cols: ex.cols, start: ex.start, showVal: ex.showVal, beadVals: ex.beadVals, dec: ex.dec, onDraw: paintMeter });
    if (meter) U.$('.ab-host', wrap).appendChild(meter);
    const caption = (t, f) => { cap.innerHTML = t ? '<b>' + U.esc(t) + '</b>' + (f ? '<span class="ab-fing">' + f + '</span>' : '') : ''; cap.classList.toggle('on', !!t); };
    const btn = (label, cls, fn) => { const b = U.h('<button class="btn big nav-item ' + cls + '" type="button">' + label + '</button>'); b.onclick = fn; btns.appendChild(b); return b; };

    function check() {
      if (done || phase !== 'play') return;
      if (ab.get() === ex.answer) {
        done = true; ab.lock(true); ab.showVal(true); wrap.classList.add('right');
        ctl.answer(true, { el: ab.el });
      } else {
        ab.el.classList.remove('shake'); void ab.el.offsetWidth; ab.el.classList.add('shake');
        ctl.answer(false, { el: ab.el });
      }
    }
    function playBtns() {
      btns.innerHTML = '';
      if (ex.mode === 'flash') btn('👀 ' + OM.Lt('Torna\'l a mirar', 'Look again'), 'ab-peek', peek);
      else if (ex.mode !== 'clear') btn('↺ ' + OM.Lt('Torna a començar', 'Start over'), 'ab-reset', () => { if (!done) { ab.set(ex.start); OM.sound.play('click'); } });
      btn('✔ ' + OM.Lt('Fet', 'Done'), 'ok primary', check);
    }

    /* Mira'l i recorda'l: sense rellotge; s'amaga quan l'infant ho diu i es pot tornar a mirar. */
    function peek() {
      if (done) return;
      mine = phase === 'play' ? ab.get() : 0;
      phase = 'look'; ab.set(ex.answer); ab.lock(true); wrap.classList.add('looking');
      btns.innerHTML = '';
      btn('🙈 ' + OM.Lt('Ja el recordo!', 'I remember it!'), 'ab-hide primary', hide);
    }
    function hide() {
      if (phase !== 'look') return;
      phase = 'play'; ab.set(mine); ab.lock(false); wrap.classList.remove('looking'); playBtns();
      last = [T('Ara fes-lo tu, igual que era.', 'Now make it yourself, just like it was.')];
      OM.speech.say(last);
    }

    /* Tutor: el drac mou les boles i ho explica; després li toca a l'infant. */
    const speak = (it) => (OM.store.state.settings.autoInstructions ? OM.speech.say([it], { queue: true }) : U.sleep(900));
    async function lesson() {
      phase = 'tutor'; ab.lock(true); btns.innerHTML = '';
      let stop = false;
      skip = () => { if (stop || phase !== 'tutor') return; stop = true; OM.speech.cancel(); turn(); };
      btn('⏭ ' + OM.Lt('Ara jo!', 'My turn!'), 'ab-skip', skip);
      let v = ex.steps[0].v;
      ab.set(v);
      await U.sleep(80);
      for (const st of ex.steps) {
        if (!alive || stop) return;
        const f = finger(v, st.v, ex.cols);
        v = st.v; ab.set(v); if (f) OM.sound.play('click');
        caption(st.say.text, f); last = [st.say];
        await Promise.all([speak(st.say), U.sleep(1500)]);
        await U.sleep(250);
      }
      if (alive && !stop) { stop = true; turn(); }
    }
    function turn() {
      phase = 'play'; ab.set(ex.start); ab.lock(false); caption(ex.turnTxt); cap.classList.add('turn');
      playBtns();
      btns.insertBefore(btn('🐲 ' + OM.Lt('Torna-m\'ho a ensenyar', 'Show me again'), 'ab-again', () => { if (!done) { cap.classList.remove('turn'); lesson(); } }), btns.firstChild);
      last = [ex.turn]; OM.speech.say(last);
    }

    if (ex.mode === 'tutor') lesson(); else if (ex.mode === 'flash') peek(); else playBtns();
    return {
      key(e) {
        if (done) return false;
        if (e.key === 'Enter') {
          // Enter damunt d'un botó fa el botó; si no, l'acció principal.
          if (document.activeElement && btns.contains(document.activeElement)) return false;
          if (phase === 'tutor') skip(); else if (phase === 'look') hide(); else check();
          return true;
        }
        if (phase !== 'play') return false;
        if (e.key === 'Backspace') { if (ex.mode !== 'clear') ab.set(ex.start); return true; }
        if (e.key === ' ' && document.activeElement && btns.contains(document.activeElement)) return false;
        return ab.key(e);
      },
      repeatSay: () => last,
      hint(level) {
        if (phase === 'tutor') return;
        if (ex.mode === 'flash') { if (phase === 'play' && level < 3) peek(); else if (phase === 'play') ab.glow(ex.answer); return; }
        ab.showVal(true);
        if (level >= 2) ab.glow(ex.answer);
      },
      reveal() { done = true; phase = 'play'; wrap.classList.remove('looking'); ab.lock(true); ab.set(ex.answer); ab.showVal(true); },
      destroy() { alive = false; },
      _ab: ab,
    };
  };

  /* ---------- Àbac lliure: sense preguntes, per practicar o fer els deures ---------- */
  OM.screens.abacus = {
    area: 'abac',
    render(root) {
      OM.ui.setTitle('🧮 ' + U.esc(OM.Lt('Àbac lliure', 'Free abacus')));
      const small = window.innerWidth < 700 && window.innerHeight > window.innerWidth;
      let cols = small ? 3 : 5, vals = true;
      root.innerHTML = '<div class="abfree"><div class="abfree-n" aria-live="polite">0</div><div class="ab-host"></div><div class="ab-btns">' +
        '<button class="btn nav-item" data-a="less" aria-label="Menys columnes">➖ ' + U.esc(OM.Lt('Columna', 'Column')) + '</button><button class="btn nav-item" data-a="more" aria-label="Més columnes">➕ ' + U.esc(OM.Lt('Columna', 'Column')) + '</button>' +
        '<button class="btn nav-item" data-a="vals">👁️ ' + U.esc(OM.Lt('Número', 'Number')) + '</button><button class="btn nav-item" data-a="say">🔊 ' + U.esc(OM.Lt('Digues-lo', 'Say it')) + '</button>' +
        '<button class="btn primary nav-item" data-a="zero">↺ ' + U.esc(OM.Lt('A zero', 'To zero')) + '</button><button class="btn nav-item" data-a="map">🗺️ ' + U.esc(OM.Lt('Mapa', 'Map')) + '</button></div></div>';
      const n = U.$('.abfree-n', root);
      const show = () => { n.textContent = vals ? ab.get().toLocaleString('de-DE') : '?'; };
      const ab = live(U.$('.ab-host', root), { cols, start: 0, showVal: true, onChange: () => show() });
      const size = () => { ab.cols(cols); ab.showVal(vals); show(); U.$('[data-a="less"]', root).disabled = cols <= 1; U.$('[data-a="more"]', root).disabled = cols >= 7; };
      const act = {
        less() { cols = Math.max(1, cols - 1); size(); }, more() { cols = Math.min(7, cols + 1); size(); },
        vals() { vals = !vals; ab.showVal(vals); show(); }, zero() { ab.set(0); show(); },
        say() { const v = ab.get(); OM.speech.say([T(String(v), String(v))]); }, map() { OM.ui.go('world', { area: 'abac' }); },
      };
      U.$$('[data-a]', root).forEach((b) => { b.onclick = () => { OM.sound.play('click'); act[b.dataset.a](); }; });
      size();
      OM.ui.say([T('Aquest àbac és per practicar. Mou les boles com t\'agradi!', 'This abacus is for practice. Move the beads any way you like!')]);
      return { key(e) { if ([' ', 'Enter'].includes(e.key) && document.activeElement && document.activeElement.tagName === 'BUTTON') return false; if (e.key === 'Backspace') { act.zero(); return true; } return ab.key(e); } };
    },
  };
})();
