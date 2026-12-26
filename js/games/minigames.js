/* Minijocs controlats amb el teclat: plataformes (fletxes + espai), globus (trobar tecles)
 * i laberint (fletxes). Tots integren una pregunta educativa: per avançar cal encertar-la.
 * No hi ha temporitzadors ni vides: els errors només donen una pista. */
(function () {
  'use strict';
  const OM = window.OM;
  const U = OM.util;
  const ca = (text) => ({ text, lang: 'ca' });
  const en = (text) => ({ text, lang: 'en' });

  /* ---------- Proveïdors de preguntes per àrea ---------- */
  function provider(area) {
    const lvl = Math.round(U.clamp(OM.adaptive.areaLevel(area), 1, 5));
    if (area === 'read') {
      const groups = Math.min(5, 1 + lvl);
      const letters = OM.content.catalan.letters.filter((l) => l.g <= groups && l.l.length === 1);
      return () => {
        const t = U.pick(letters);
        const opts = U.shuffle([t.l].concat(U.sample(letters.filter((x) => x !== t).map((x) => x.l), 3)));
        return { say: [OM.L('Agafa la', 'Catch the letter'), ca(t.name + '!')], text: OM.text.ca(t.l), correct: t.l, options: opts.map((o) => ({ label: OM.text.ca(o), value: o, key: o })), lvl, nameOf: (v) => (OM.content.catalan.letter(v) || { name: v }).name };
      };
    }
    if (area === 'math') {
      return () => {
        const max = [5, 9, 9, 9, 9][lvl - 1];
        const op = lvl >= 3 && Math.random() < 0.5 ? '-' : '+';
        let a, b;
        if (op === '+') { a = U.rand(0, max - 1); b = U.rand(1, max - a); } else { a = U.rand(1, max); b = U.rand(0, a); }
        const r = op === '+' ? a + b : a - b;
        const opts = U.numOptions(r, 4, 0, 9);
        return { say: [OM.L(a + (op === '+' ? ' més ' : ' menys ') + b + '. Quant fa?', a + (op === '+' ? ' plus ' : ' minus ') + b + '. How much is it?')], text: a + (op === '+' ? ' + ' : ' − ') + b + ' = ?', correct: String(r), options: opts.map((o) => ({ label: String(o), value: String(o), key: String(o) })), lvl, nameOf: (v) => v };
      };
    }
    // Anglès: temes de les unitats desbloquejades.
    const themes = OM.curriculum.available('en').filter((u) => u.theme && !['days', 'greetings'].includes(u.theme)).map((u) => OM.content.english.theme(u.theme));
    const pool = (themes.length ? themes : [OM.content.english.theme('animals')]).flatMap((t) => t.words.slice(0, 8)).filter((w) => w.e);
    return () => {
      const t = U.pick(pool);
      const others = U.sample(pool.filter((x) => x.e !== t.e), 3);
      const opts = U.shuffle([t].concat(others));
      return { say: (OM.enLang.mode() === 'en' ? [en('Catch the')] : [ca('Agafa:')]).concat([en(t.en)]), text: '🔊', correct: t.en, options: opts.map((o, i) => ({ label: o.e, value: o.en, key: String(i + 1), emoji: true })), lvl, nameOf: (v) => v, sayEn: t.en };
    };
  }

  /** Missatge suau quan s'agafa una resposta que no és la correcta (sense penalitzar). */
  function wrongMsg(area, q, value, game) {
    const L = OM.L;
    if (area === 'en') return game === 'maze' ? [L('Aquí no. Busca:', 'Not here. Find:'), en(q.sayEn)] : [L('Aquest no. Escolta:', 'Not that one. Listen:'), en(q.sayEn)];
    if (area === 'read') {
      const tail = game === 'maze' ? L('Busca l\'altre camí!', 'Try another path!') : L('Busca\'n una altra!', 'Find another one!');
      return [L(game === 'maze' ? 'Aquí hi ha la' : 'Aquesta és la', game === 'maze' ? 'Here is' : 'That is'), ca(q.nameOf(value)), tail].concat(game === 'balloons' ? q.say : []);
    }
    return [game === 'maze' ? L('Aquí hi ha el ' + value + '. Busca l\'altre camí!', 'Here is ' + value + '. Try another path!') : L('Aquest és el ' + value + '. Busca\'n un altre!', 'That is ' + value + '. Find another one!')].concat(game === 'balloons' ? q.say : []);
  }

  /* ---------- Joc de plataformes ---------- */
  function jumpGame(root, area, done, intro) {
    const next = provider(area);
    root.innerHTML = '<div class="game jump"><div class="g-q"><span class="g-qt"></span><button class="btn sm nav-item g-rep">🔊</button><span class="g-score"></span></div>' +
      '<canvas width="960" height="520" aria-label="Joc: mou-te amb les fletxes i salta amb l\'espai"></canvas>' +
      '<div class="g-help">⬅️ ➡️ per caminar · <b>espai</b> per saltar</div></div>';
    const cv = U.$('canvas', root), g = cv.getContext('2d');
    const W = 960, H = 520, GROUND = 470;
    const img = new Image();
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(OM.mascot.svg({ mood: 'happy' }).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" '));
    const plats = [{ x: 150, y: 360, w: 170 }, { x: 420, y: 290, w: 160 }, { x: 680, y: 360, w: 170 }, { x: 330, y: 190, w: 120 }, { x: 600, y: 170, w: 120 }];
    const hero = { x: 230, y: GROUND - 70, vx: 0, vy: 0, w: 66, h: 70, onGround: true, face: 1 };
    const keys = {};
    let q, bubbles = [], score = 0, goal = 5, wrongs = 0, firstRounds = 0, roundWrong = 0, raf = 0, alive = true, flash = null;
    function newQ() {
      q = next(); roundWrong = 0;
      U.$('.g-qt', root).textContent = q.text;
      U.$('.g-score', root).textContent = '⭐ ' + score + '/' + goal;
      const spots = U.shuffle([{ x: 235, y: 300 }, { x: 500, y: 230 }, { x: 765, y: 300 }, { x: 390, y: 130 }, { x: 660, y: 110 }, { x: 880, y: 400 }, { x: 60, y: 260 }]);
      bubbles = q.options.map((o, i) => ({ o, x: spots[i].x, y: spots[i].y, by: spots[i].y, r: 40, t: Math.random() * 6, pop: 0 }));
      OM._dbg = { game: 'jump', q, bubbles, touch };
      OM.ui.lastSay = q.say;
      OM.speech.say(intro ? [typeof intro === 'string' ? ca(intro) : intro].concat(q.say) : q.say);
      intro = null;
    }
    const down = (e) => {
      const k = e.key;
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', ' ', 'ArrowDown'].includes(k)) { keys[k] = true; if ((k === ' ' || k === 'ArrowUp') && hero.onGround) { hero.vy = -15.5; hero.onGround = false; OM.sound.play('jump'); } return true; }
      return false;
    };
    const up = (e) => { keys[e.key] = false; };
    document.addEventListener('keyup', up);
    cv.addEventListener('click', (e) => {
      const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) * (W / r.width), y = (e.clientY - r.top) * (H / r.height);
      const b = bubbles.find((b) => !b.pop && Math.hypot(b.x - x, b.y - y) < b.r + 8);
      if (b) touch(b);
    });
    function touch(b) {
      if (b.pop) return;
      if (b.o.value === q.correct) {
        b.pop = 1; score++; if (!roundWrong) firstRounds++;
        OM.sound.play('star'); OM.fx.burst(cv.getBoundingClientRect().left + b.x * cv.clientWidth / W, cv.getBoundingClientRect().top + b.y * cv.clientHeight / H, '⭐');
        OM.mascot.mood('cheer', 900);
        flash = { t: 30, ok: true };
        if (score >= goal) { setTimeout(() => finish(), 900); return; }
        OM.speech.say([OM.mascot.praise(area === 'en' && OM.enLang.mode() !== 'ca', area)]).then(() => { if (alive) setTimeout(newQ, 300); });
      } else {
        b.pop = -1; wrongs++; roundWrong++;
        OM.sound.play('oops');
        flash = { t: 20, ok: false };
        OM.speech.say(wrongMsg(area, q, b.o.value, 'jump'));
        setTimeout(() => { b.pop = 0; b.x = U.rand(80, 880); b.by = U.rand(120, 400); }, 900);
      }
    }
    function step() {
      if (!alive) return;
      if (keys.ArrowLeft) { hero.vx = Math.max(hero.vx - 1.2, -7); hero.face = -1; }
      else if (keys.ArrowRight) { hero.vx = Math.min(hero.vx + 1.2, 7); hero.face = 1; }
      else hero.vx *= 0.8;
      hero.vy += 0.75;
      hero.x = U.clamp(hero.x + hero.vx, 0, W - hero.w);
      const prevBottom = hero.y + hero.h;
      hero.y += hero.vy;
      hero.onGround = false;
      if (hero.y + hero.h >= GROUND) { hero.y = GROUND - hero.h; hero.vy = 0; hero.onGround = true; }
      plats.forEach((p) => {
        if (hero.vy >= 0 && prevBottom <= p.y + 2 && hero.y + hero.h >= p.y && hero.x + hero.w * 0.7 > p.x && hero.x + hero.w * 0.3 < p.x + p.w) { hero.y = p.y - hero.h; hero.vy = 0; hero.onGround = true; }
      });
      bubbles.forEach((b) => {
        b.t += 0.03; if (!b.pop) b.y = b.by + Math.sin(b.t) * 10;
        if (!b.pop && Math.hypot(b.x - (hero.x + hero.w / 2), b.y - (hero.y + hero.h / 2)) < b.r + 30) touch(b);
      });
      draw();
      raf = requestAnimationFrame(step);
    }
    function draw() {
      const sky = g.createLinearGradient(0, 0, 0, H);
      sky.addColorStop(0, area === 'en' ? '#8fd3ff' : area === 'math' ? '#ffe2a8' : '#b9f0c9'); sky.addColorStop(1, '#ffffff');
      g.fillStyle = sky; g.fillRect(0, 0, W, H);
      g.font = '46px serif'; g.globalAlpha = 0.8; g.fillText('☁️', 120, 80); g.fillText('☁️', 700, 60); g.fillText('☀️', 860, 70); g.globalAlpha = 1;
      g.fillStyle = '#5cc46b'; g.fillRect(0, GROUND, W, H - GROUND);
      g.fillStyle = '#3e9e4d'; g.fillRect(0, GROUND, W, 8);
      plats.forEach((p) => { g.fillStyle = '#b77a45'; roundRect(p.x, p.y, p.w, 22, 10); g.fill(); g.fillStyle = '#6fd07b'; roundRect(p.x, p.y - 6, p.w, 12, 6); g.fill(); });
      bubbles.forEach((b) => {
        if (b.pop === 1) return;
        g.save(); g.globalAlpha = b.pop === -1 ? 0.35 : 1;
        g.beginPath(); g.arc(b.x, b.y, b.r, 0, Math.PI * 2); g.fillStyle = 'rgba(255,255,255,.85)'; g.fill();
        g.lineWidth = 4; g.strokeStyle = '#7c6cff'; g.stroke();
        g.fillStyle = '#2b1d55'; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.font = b.o.emoji ? '44px serif' : 'bold 40px Fredoka, "Arial Rounded MT Bold", sans-serif';
        g.fillText(b.o.label, b.x, b.y + 2);
        g.restore();
      });
      g.save();
      if (hero.face < 0) { g.translate(hero.x + hero.w, hero.y); g.scale(-1, 1); g.drawImage(img, 0, -6, hero.w, hero.h + 6); }
      else g.drawImage(img, hero.x, hero.y - 6, hero.w, hero.h + 6);
      g.restore();
      if (flash && flash.t-- > 0) { g.fillStyle = flash.ok ? 'rgba(80,220,120,.12)' : 'rgba(255,170,60,.10)'; g.fillRect(0, 0, W, H); }
    }
    function roundRect(x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
    function finish() { alive = false; cancelAnimationFrame(raf); done({ n: goal, first: firstRounds, errors: wrongs }); }
    U.$('.g-rep', root).onclick = () => OM.speech.say(q.say);
    newQ(); step();
    return { key: down, destroy() { alive = false; cancelAnimationFrame(raf); document.removeEventListener('keyup', up); }, repeat: () => OM.speech.say(q.say) };
  }

  /* ---------- Globus: trobar la tecla ---------- */
  function balloonGame(root, area, done, intro) {
    const next = provider(area);
    root.innerHTML = '<div class="game balloons"><div class="g-q"><span class="g-qt"></span><button class="btn sm nav-item g-rep">🔊</button><span class="g-score"></span></div><div class="sky"></div>' +
      '<div class="g-help">' + (area === 'en' ? 'Prem el <b>número</b> del globus correcte, o fes-hi clic' : 'Prem la <b>tecla</b> correcta al teclat, o fes clic al globus') + '</div></div>';
    const sky = U.$('.sky', root);
    let q, score = 0, goal = 6, wrongs = 0, first = 0, roundWrong = 0, alive = true;
    const COLS = ['#ff5d8f', '#ffd23f', '#3ccf91', '#4aa3ff', '#9b6bff', '#ff9f43'];
    function newQ() {
      q = next(); roundWrong = 0;
      U.$('.g-qt', root).textContent = q.text;
      U.$('.g-score', root).textContent = '🎈 ' + score + '/' + goal;
      sky.innerHTML = '';
      q.options.forEach((o, i) => {
        const b = U.h('<button class="balloon" style="--c:' + COLS[i % 6] + ';--x:' + (8 + i * 23) + '%;--dur:' + (9 + Math.random() * 4) + 's;--delay:-' + (Math.random() * 8).toFixed(1) + 's"><span class="b-l">' + U.esc(o.label) + '</span>' + (o.emoji ? '<span class="b-k">' + o.key + '</span>' : '') + '<i class="string"></i></button>');
        b.onclick = () => pop(o, b);
        sky.appendChild(b);
      });
      OM.ui.lastSay = q.say;
      OM.speech.say(intro ? [typeof intro === 'string' ? ca(intro) : intro].concat(q.say) : q.say);
      intro = null;
      OM._dbg = { game: 'balloons', q };
    }
    function pop(o, b) {
      if (!alive || b.classList.contains('popped')) return;
      if (o.value === q.correct) {
        b.classList.add('popped'); score++; if (!roundWrong) first++;
        OM.sound.play('pop'); OM.sound.play('star');
        const r = b.getBoundingClientRect(); OM.fx.burst(r.left + r.width / 2, r.top + r.height / 2, '✨');
        if (score >= goal) { alive = false; setTimeout(() => done({ n: goal, first, errors: wrongs }), 900); return; }
        OM.speech.say([OM.mascot.praise(area === 'en' && OM.enLang.mode() !== 'ca', area)]).then(() => { if (alive) newQ(); });
      } else {
        wrongs++; roundWrong++;
        b.classList.add('nope'); setTimeout(() => b.classList.remove('nope'), 500);
        OM.sound.play('oops');
        OM.speech.say(wrongMsg(area, q, o.value, 'balloons'));
      }
    }
    U.$('.g-rep', root).onclick = () => OM.speech.say(q.say);
    newQ();
    return {
      key(e) {
        if (e.key.length !== 1 || e.metaKey || e.ctrlKey) return false;
        const k = e.key.toLocaleUpperCase('ca');
        const i = q.options.findIndex((o) => String(o.key).toUpperCase() === k);
        if (i >= 0) { pop(q.options[i], U.$$('.balloon', sky)[i]); return true; }
        if (/^[A-ZÇÑ0-9]$/.test(k)) {
          wrongs++; roundWrong++; OM.sound.play('oops');
          OM.speech.say(area === 'read' ? [OM.L('Has premut la', 'You pressed'), ca(q.nameOf(k))].concat(q.say) : q.say);
          return true;
        }
        return false;
      },
      destroy() { alive = false; },
      repeat: () => OM.speech.say(q.say),
    };
  }

  /* ---------- Laberint ---------- */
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
    // Obrim alguns passadissos extra perquè no sigui frustrant.
    for (let i = 0; i < Math.floor(w * h / 6); i++) {
      const x = U.rand(0, w - 2), y = U.rand(0, h - 1);
      cells[y][x].e = 0; cells[y][x + 1].w = 0;
    }
    return cells;
  }
  function reachable(cells, target, blocked) {
    const W = cells[0].length, H = cells.length, key = (x, y) => x + ',' + y;
    const block = new Set(blocked.filter((b) => b !== target).map((b) => key(b[0], b[1])));
    const seen = new Set([key(0, 0)]), q = [[0, 0]];
    while (q.length) {
      const [x, y] = q.shift();
      if (x === target[0] && y === target[1]) return true;
      const c = cells[y][x];
      [[0, -1, 'n'], [0, 1, 's'], [-1, 0, 'w'], [1, 0, 'e']].forEach(([dx, dy, w]) => {
        const nx = x + dx, ny = y + dy, k = key(nx, ny);
        if (c[w] || nx < 0 || ny < 0 || nx >= W || ny >= H || seen.has(k) || block.has(k)) return;
        seen.add(k); q.push([nx, ny]);
      });
    }
    return false;
  }
  function mazeGame(root, area, done, intro) {
    const next = provider(area);
    const lvl = Math.round(U.clamp(OM.adaptive.areaLevel(area), 1, 5));
    const W = 5 + lvl, H = 4 + Math.ceil(lvl / 2);
    root.innerHTML = '<div class="game maze"><div class="g-q"><span class="g-qt"></span><button class="btn sm nav-item g-rep">🔊</button><span class="g-score"></span></div><div class="mz" style="--w:' + W + ';--h:' + H + '"></div><div class="g-help">Mou-te amb les <b>fletxes</b> ⬆️⬇️⬅️➡️</div></div>';
    const mz = U.$('.mz', root);
    let q, cells, hero, items, rounds = 0, goal = 3, wrongs = 0, first = 0, roundWrong = 0, alive = true;
    function newRound() {
      q = next(); roundWrong = 0;
      // Les respostes es col·loquen preferentment en carrerons sense sortida, i es comprova que
      // cadascuna es pugui assolir sense haver de passar per sobre d'una altra.
      let spots = null, last = null;
      for (let tries = 0; tries < 40 && !spots; tries++) {
        cells = makeMaze(W, H);
        const dead = [], other = [];
        cells.forEach((row, y) => row.forEach((c, x) => { if (x + y < 2) return; ((c.n + c.s + c.e + c.w) === 3 ? dead : other).push([x, y]); }));
        const cand = U.shuffle(dead).concat(U.shuffle(other)).slice(0, q.options.length);
        last = cand;
        if (cand.length === q.options.length && cand.every((sp) => reachable(cells, sp, cand))) spots = cand;
      }
      if (!spots) { spots = last; q.options = q.options.slice(0, spots.length); }
      hero = { x: 0, y: 0 };
      items = q.options.map((o, i) => ({ o, x: spots[i][0], y: spots[i][1] }));
      U.$('.g-qt', root).textContent = q.text;
      U.$('.g-score', root).textContent = '🏁 ' + rounds + '/' + goal;
      draw();
      OM._dbg = { game: 'maze', q, cells, hero, items };
      OM.ui.lastSay = q.say;
      OM.speech.say(intro ? [typeof intro === 'string' ? ca(intro) : intro].concat(q.say) : q.say);
      intro = null;
    }
    function draw() {
      mz.innerHTML = '';
      cells.forEach((row, y) => row.forEach((c, x) => {
        mz.appendChild(U.h('<span class="mc' + (c.n ? ' bn' : '') + (c.s ? ' bs' : '') + (c.e ? ' be' : '') + (c.w ? ' bw' : '') + '" style="--x:' + x + ';--y:' + y + '"></span>'));
      }));
      items.forEach((it) => mz.appendChild(U.h('<span class="mi" style="--x:' + it.x + ';--y:' + it.y + '">' + U.esc(it.o.label) + '</span>')));
      const he = U.h('<span class="mh" style="--x:' + hero.x + ';--y:' + hero.y + '">' + OM.mascot.svg() + '</span>');
      mz.appendChild(he);
    }
    function move(dx, dy, wall) {
      if (!alive) return;
      const c = cells[hero.y][hero.x];
      if (c[wall]) { OM.sound.play('click'); const h = U.$('.mh', mz); h.classList.remove('bonk'); void h.offsetWidth; h.classList.add('bonk'); return; }
      hero.x += dx; hero.y += dy;
      OM.sound.play('flip');
      const he = U.$('.mh', mz); he.style.setProperty('--x', hero.x); he.style.setProperty('--y', hero.y);
      const it = items.find((i) => i.x === hero.x && i.y === hero.y);
      if (it) {
        if (it.o.value === q.correct) {
          rounds++; if (!roundWrong) first++;
          OM.sound.play('star'); OM.mascot.mood('cheer', 900);
          const r = he.getBoundingClientRect(); OM.fx.burst(r.left + r.width / 2, r.top, '⭐');
          if (rounds >= goal) { alive = false; setTimeout(() => done({ n: goal, first, errors: wrongs }), 900); return; }
          OM.speech.say([OM.mascot.praise(area === 'en' && OM.enLang.mode() !== 'ca', area)]).then(() => { if (alive) newRound(); });
        } else {
          wrongs++; roundWrong++;
          OM.sound.play('oops');
          OM.speech.say(wrongMsg(area, q, it.o.value, 'maze'));
        }
      }
    }
    U.$('.g-rep', root).onclick = () => OM.speech.say(q.say);
    newRound();
    return {
      key(e) {
        const m = { ArrowUp: [0, -1, 'n'], ArrowDown: [0, 1, 's'], ArrowLeft: [-1, 0, 'w'], ArrowRight: [1, 0, 'e'] }[e.key];
        if (m) { move(m[0], m[1], m[2]); return true; }
        return false;
      },
      destroy() { alive = false; },
      repeat: () => OM.speech.say(q.say),
    };
  }

  OM.games = { jump: jumpGame, balloons: balloonGame, maze: mazeGame, provider };

  OM.screens.game = {
    area: (p) => p.unit.area,
    render(root, p) {
      const unit = p.unit;
      const t0 = Date.now();
      OM.ui.setTitle(U.esc(unit.icon + ' ' + unit.title));
      const intro = { jump: 'Mou-te amb les fletxes i salta amb l\'espai per agafar la bombolla correcta!', balloons: 'Rebenta el globus correcte prement la tecla del teclat!', maze: 'Mou-te pel laberint amb les fletxes i troba la resposta correcta!' }[unit.game];
      let ctl = null;
      const stage = U.h('<div class="game-stage"></div>');
      root.appendChild(stage);
      const enIntro = { jump: 'Use the arrow keys to move and the space bar to jump. Catch the right bubble!', balloons: 'Pop the right balloon with your keyboard!', maze: 'Use the arrow keys and find the right answer!' }[unit.game];
      const coarse = OM.touch();
      const touchCa = { jump: 'Mou-te amb els botons de les fletxes i salta amb el botó de saltar. També pots tocar la bombolla!', balloons: 'Toca el globus correcte!', maze: 'Mou-te pel laberint amb els botons de les fletxes i troba la resposta correcta!' }[unit.game];
      const touchEn = { jump: 'Use the arrow buttons to move and the jump button to jump. You can also tap the bubble!', balloons: 'Tap the right balloon!', maze: 'Use the arrow buttons and find the right answer!' }[unit.game];
      const enMode = OM.isEn() || (unit.area === 'en' && OM.enLang.mode() === 'en');
      const introSay = coarse ? (enMode ? en(touchEn) : ca(touchCa)) : (enMode ? en(enIntro) : ca(intro));
      ctl = OM.games[unit.game](stage, unit.area, (r) => {
        const res = OM.rewards.finish({ unit, area: unit.area, kind: 'game', concept: unit.concept, n: r.n, first: r.first, errors: r.errors, dur: Date.now() - t0, bonus: 4 });
        OM.ui.go('result', { res, unit });
      }, introSay);
      // Controls tàctils (tauleta i mòbil): botons que fan el mateix que les tecles.
      if (unit.game !== 'balloons') {
        const keys = unit.game === 'jump' ? [['ArrowLeft', '⬅️'], [' ', '⤴️'], ['ArrowRight', '➡️']] : [['ArrowLeft', '⬅️'], ['ArrowUp', '⬆️'], ['ArrowDown', '⬇️'], ['ArrowRight', '➡️']];
        const pad = U.h('<div class="gpad ' + unit.game + '">' + keys.map(([k, ic]) => '<button class="gk" data-k="' + U.esc(k) + '" aria-label="' + (k === ' ' ? 'Saltar' : k) + '">' + ic + '</button>').join('') + '</div>');
        stage.appendChild(pad);
        U.$$('.gk', pad).forEach((b) => {
          const k = b.dataset.k;
          const press = (e) => { e.preventDefault(); b.classList.add('on'); if (ctl) ctl.key({ key: k, preventDefault() {} }); if (unit.game === 'maze' || k === ' ') return; };
          const release = (e) => { e.preventDefault(); b.classList.remove('on'); document.dispatchEvent(new KeyboardEvent('keyup', { key: k })); };
          b.addEventListener('pointerdown', press);
          b.addEventListener('pointerup', release); b.addEventListener('pointercancel', release); b.addEventListener('pointerleave', release);
        });
      }
      return {
        key: (e) => (ctl ? ctl.key(e) : false),
        repeat: () => (ctl && ctl.repeat ? ctl.repeat() : OM.speech.say([introSay])),
        destroy: () => ctl && ctl.destroy && ctl.destroy(),
      };
    },
  };
})();
