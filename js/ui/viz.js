/* Il·lustracions generades: emoji grans, mostres de color, figures SVG, rellotge, monedes,
 * blocs de desenes i unitats. Tot és SVG/HTML propi (sense imatges externes). */
(function () {
  'use strict';
  const OM = window.OM;
  const U = OM.util;

  /* v2.18: mides del dibuix de l'àbac japonès (1 bola de 5 a dalt, barra, 4 boles d'1 a baix). b = -1 la de dalt; 0..3 les de baix. */
  const ABAC = {
    pad: 12, cw: 62, bh: 27, beam: 76,
    x(c) { return this.pad + c * this.cw + this.cw / 2; },
    y(b, on) { return b < 0 ? (on ? 47 : 16) : 86 + (on ? b : b + 1) * 28; },
  };
  // v2.20: aspecte clàssic (marc negre i boles taronja, com un àbac de debò) si els pares el trien; només canvia colors, amb CSS.
  const abSkin = () => (OM.store && OM.store.state && OM.store.state.settings.abacLook === 'wood' ? ' wood' : '');
  const bead = (five) => '<path class="ab-b" d="M-10,0 H10 L27,13.5 L10,27 H-10 L-27,13.5 Z" fill="' + (five ? '#ff7a59' : '#2bb3a3') + '" stroke="' + (five ? '#c2452a' : '#137a70') + '" stroke-width="2.5" stroke-linejoin="round"/><path d="M-9,6 H8" stroke="#fff" stroke-width="3.5" stroke-linecap="round" opacity=".55"/>';

  const V = {
    ABAC,
    /** Àbac amb el número n. opts: cols, cls, live (amb zones i xifres per al component que es toca),
     *  bv (v2.20: escriu a cada bola el que val: 5 i 1, 50 i 10...) i dec (xifres decimals: marca la coma a la barra). */
    abacus(n, opts) {
      const G = ABAC, cols = opts.cols || 1, dec = opts.dec || 0, w = G.pad * 2 + cols * G.cw, ds = String(n).padStart(cols, '0').slice(-cols).split('').map(Number);
      let s = '<svg class="abacus ' + (opts.live ? 'live' : opts.cls || '') + abSkin() + '" data-cols="' + cols + '" style="--ar:' + (w / (opts.live ? 270 : 236)).toFixed(3) + '" viewBox="0 0 ' + w + ' ' + (opts.live ? 270 : 236) + '" aria-hidden="true">' +
        '<rect class="ab-frame" x="3" y="3" width="' + (w - 6) + '" height="230" rx="16" fill="#fff8e7" stroke="#7c5cbf" stroke-width="6"/>';
      ds.forEach((d, c) => {
        if (opts.live) s += '<rect class="ab-col" data-c="' + c + '" x="' + (G.pad + c * G.cw + 1) + '" y="8" width="' + (G.cw - 2) + '" height="220" rx="10"/>';
        s += '<path class="ab-rod" d="M' + G.x(c) + ',8 V228" stroke="#b9a7dd" stroke-width="5"/>';
      });
      s += '<rect class="ab-beam" x="6" y="' + G.beam + '" width="' + (w - 12) + '" height="9" fill="#7c5cbf"/>';
      if (dec) s += '<circle class="ab-point" cx="' + (G.pad + (cols - dec) * G.cw) + '" cy="' + (G.beam + 4.5) + '" r="6.5"/>';
      ds.forEach((d, c) => {
        const one = opts.bv && !dec && cols - 1 - c <= 2 ? Math.pow(10, cols - 1 - c) : 0;
        for (let b = -1; b < 4; b++) {
          const on = b < 0 ? d >= 5 : b < d % 5;
          s += '<g class="ab-bead' + (on ? ' on' : '') + '" data-c="' + c + '" data-b="' + b + '" style="transform:translate(' + G.x(c) + 'px,' + G.y(b, on) + 'px)">' + bead(b < 0) + (one ? '<text class="ab-bv" y="19" text-anchor="middle">' + (b < 0 ? 5 * one : one) + '</text>' : '') + '</g>';
        }
        if (opts.live) s += '<text class="ab-val" data-c="' + c + '" x="' + G.x(c) + '" y="262" text-anchor="middle">' + d + '</text>';
      });
      if (opts.live && dec) s += '<text class="ab-val ab-comma" x="' + (G.pad + (cols - dec) * G.cw) + '" y="262" text-anchor="middle">' + (OM.isEn() ? '.' : ',') + '</text>';
      return s + '</svg>';
    },
    /** k boles soltes (per als moviments). */
    beads(k, five) { return Array.from({ length: k }, () => '<svg class="ab-loose' + abSkin() + '" viewBox="-30 -2 60 31" aria-hidden="true">' + bead(five) + '</svg>').join(''); },
    emo(e, cls) { return '<span class="emo ' + (cls || '') + '" aria-hidden="true">' + e + '</span>'; },
    swatch(hex) { return '<span class="swatch" style="--c:' + hex + '"></span>'; },
    card(text, cls) { return '<span class="txtcard ' + (cls || '') + '">' + U.esc(text) + '</span>'; },

    /** n objectes agrupats de 5 en 5 (com un marc de deu) per facilitar el recompte. */
    group(e, n, cls) {
      let out = '<span class="objgroup ' + (n <= 6 ? 'few ' : '') + (cls || '') + '">';
      for (let i = 0; i < n; i++) {
        if (i && i % 5 === 0) out += '<span class="gsep"></span>';
        out += '<span class="obj" style="--i:' + i + '">' + e + '</span>';
      }
      return out + '</span>';
    },
    dots(n) {
      let s = '<span class="dots">';
      for (let i = 0; i < n; i++) s += '<i></i>';
      return s + '</span>';
    },

    shapePath(id) {
      switch (id) {
        case 'circle': return '<circle cx="50" cy="50" r="40"/>';
        case 'square': return '<rect x="12" y="12" width="76" height="76" rx="6"/>';
        case 'triangle': return '<polygon points="50,10 92,88 8,88"/>';
        case 'rectangle': return '<rect x="5" y="25" width="90" height="50" rx="6"/>';
        case 'star': return '<polygon points="50,6 61,38 95,38 67,58 78,91 50,71 22,91 33,58 5,38 39,38"/>';
        case 'heart': return '<path d="M50 88 C10 60 4 38 18 22 C30 9 46 14 50 28 C54 14 70 9 82 22 C96 38 90 60 50 88Z"/>';
        case 'oval': return '<ellipse cx="50" cy="50" rx="44" ry="30"/>';
        case 'rhombus': return '<polygon points="50,6 92,50 50,94 8,50"/>';
        case 'pentagon': return '<polygon points="50,6 94,38 77,90 23,90 6,38"/>';
        case 'hexagon': return '<polygon points="27,10 73,10 96,50 73,90 27,90 4,50"/>';
        default: return '';
      }
    },
    shape(id, hex, size) {
      return '<svg class="shape" viewBox="0 0 100 100" width="' + (size || 90) + '" height="' + (size || 90) + '" aria-hidden="true">' +
        '<g fill="' + hex + '" stroke="rgba(0,0,0,.25)" stroke-width="3" stroke-linejoin="round">' + V.shapePath(id) + '</g></svg>';
    },

    /** Rellotge analògic. */
    clock(h, m, size) {
      size = size || 220;
      let ticks = '';
      for (let i = 1; i <= 12; i++) {
        const a = (i * 30 - 90) * Math.PI / 180;
        ticks += '<text x="' + (100 + Math.cos(a) * 74).toFixed(1) + '" y="' + (100 + Math.sin(a) * 74 + 7).toFixed(1) + '" text-anchor="middle" class="ck-n" fill="#2b2350" font-size="20" font-weight="700" font-family="Fredoka, Andika, sans-serif">' + i + '</text>';
      }
      for (let i = 0; i < 60; i++) {
        const a = (i * 6) * Math.PI / 180, r1 = i % 5 ? 88 : 84;
        ticks += '<line x1="' + (100 + Math.cos(a) * r1).toFixed(1) + '" y1="' + (100 + Math.sin(a) * r1).toFixed(1) + '" x2="' + (100 + Math.cos(a) * 92).toFixed(1) + '" y2="' + (100 + Math.sin(a) * 92).toFixed(1) + '" class="ck-t" stroke="' + (i % 5 ? '#b9b3d9' : '#5b5287') + '" stroke-width="' + (i % 5 ? 1.5 : 3) + '" stroke-linecap="round"/>';
      }
      const ha = ((h % 12) + m / 60) * 30, ma = m * 6;
      return '<svg class="clock" viewBox="0 0 200 200" width="' + size + '" height="' + size + '" aria-hidden="true">' +
        '<circle cx="100" cy="100" r="96" class="ck-bg" fill="#ffffff" stroke="#7b6cf6" stroke-width="6"/>' + ticks +
        '<line x1="100" y1="100" x2="100" y2="58" class="ck-h" stroke="#2b2350" stroke-width="8" stroke-linecap="round" transform="rotate(' + ha + ' 100 100)"/>' +
        '<line x1="100" y1="100" x2="100" y2="36" class="ck-m" stroke="#ff5d8f" stroke-width="5" stroke-linecap="round" transform="rotate(' + ma + ' 100 100)"/>' +
        '<circle cx="100" cy="100" r="6" class="ck-c" fill="#2b2350"/></svg>';
    },

    /** Moneda genèrica d'euro (no reprodueix el disseny oficial). */
    coin(c, size) {
      size = size || 72;
      const fills = { copper: ['#e08e45', '#b8612a'], gold: ['#f6cf4a', '#c99a17'], bi: ['#f6cf4a', '#c0c4cc'], bi2: ['#c0c4cc', '#f6cf4a'] }[c.kind];
      const r = c.v >= 100 ? 46 : c.v >= 10 ? 42 : 36;
      const inner = c.kind.startsWith('bi') ? '<circle cx="50" cy="50" r="' + (r - 12) + '" fill="' + fills[1] + '"/>' : '';
      return '<svg class="coin" viewBox="0 0 100 100" width="' + size + '" height="' + size + '" aria-hidden="true">' +
        '<circle cx="50" cy="52" r="' + r + '" fill="rgba(0,0,0,.18)"/>' +
        '<circle cx="50" cy="50" r="' + r + '" fill="' + (c.kind.startsWith('bi') ? fills[0] : fills[0]) + '" stroke="' + fills[1] + '" stroke-width="4"/>' + inner +
        '<text x="50" y="' + (c.v >= 100 ? 60 : 58) + '" text-anchor="middle" class="coin-t" font-size="' + (c.v >= 100 ? 30 : 24) + '">' + c.label + '</text></svg>';
    },

    /** Blocs de base 10: barres de deu i cubs d'unitat. */
    base10(t, u) {
      let s = '<span class="b10">';
      for (let i = 0; i < t; i++) { s += '<span class="b10-bar">'; for (let k = 0; k < 10; k++) s += '<i></i>'; s += '</span>'; }
      s += '<span class="b10-units">';
      for (let i = 0; i < u; i++) s += '<i></i>';
      return s + '</span></span>';
    },

    /** Il·lustració d'una paraula d'anglès segons el seu tipus. */
    enItem(wd, big) {
      if (wd.color) return V.swatch(wd.color);
      if (wd.num) return '<span class="numcard"><b>' + wd.num + '</b>' + (wd.num <= 10 ? V.dots(wd.num) : '') + '</span>';
      if (wd.text) return V.card(wd.text, 'daycard d' + wd.order);
      return V.emo(wd.e, big ? 'xl' : '');
    },
    enKey(wd) { return wd.color || (wd.num ? 'n' + wd.num : '') || wd.text || wd.e; },
  };

  /* Presentació del text de lectura: lletra de pal (majúscules) al principi i minúscules després. */
  OM.text = {
    mode() {
      const st = OM.store.state;
      const pref = st.settings.letterCase;
      if (pref === 'upper' || pref === 'lower') return pref;
      // Automàtic: lletra de pal fins que superi la parada «Majúscules i minúscules» (des de 2n, sempre minúscules).
      const C = OM.curriculum;
      if (C && C.GRADES && C.GRADES.indexOf(C.gradeOf('read')) >= C.GRADES.indexOf('p2')) return 'lower';
      const p = st.progress.read['r-case'];
      return p && p.stars > 0 ? 'lower' : 'upper';
    },
    /** Aplica la lletra de pal (majúscules) a tot el que veu l'infant, amb una classe al <body>. */
    apply() { try { document.body.classList.toggle('case-upper', OM.text.mode() === 'upper'); } catch (e) { /* res */ } },
    ca(s, forceMode) {
      const m = forceMode || OM.text.mode();
      return m === 'upper' ? String(s).toLocaleUpperCase('ca') : String(s);
    },
  };

  OM.viz = V;
})();
