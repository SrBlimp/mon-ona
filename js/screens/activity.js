/* Execució d'activitats (lliçons, portes i repte diari) i pantalla de resultats. */
(function () {
  'use strict';
  const OM = window.OM;
  const U = OM.util;

  /** Obre una unitat del mapa a la pantalla adequada segons el seu tipus. */
  OM.ui.startUnit = function (unit, opts) {
    OM.sound.play('whoosh');
    const map = { lesson: 'activity', gate: 'activity', story: 'story', song: 'song', talk: 'talk', game: 'game' };
    OM.ui.go(map[unit.kind] || 'activity', Object.assign({ unit }, opts || {}));
  };

  OM.screens.activity = {
    area: (p) => (p.unit.area === 'play' ? 'play' : p.unit.area),
    render(root, p) {
      const unit = p.unit;
      const sess = p.session || new OM.Session(unit, p.opts || {});
      OM.ui.setTitle(U.esc(unit.icon + ' ' + unit.title));
      root.innerHTML = '<div class="act ' + (unit.kind === 'gate' ? 'is-gate' : '') + ' area-' + unit.area + '">' +
        '<div class="act-top"><div class="progress">' + Array.from({ length: sess.length }, () => '<i></i>').join('') + '</div>' +
        '<button class="btn hintbtn nav-item" aria-label="Pista">💡 Pista</button></div>' +
        (unit.kind === 'gate' ? '<div class="gatebar"><span class="gate-door">🚪</span><span class="gate-txt">Resol els reptes per obrir la porta!</span></div>' : '') +
        '<div class="act-body"></div></div>';
      const body = U.$('.act-body', root), dots = U.$$('.progress i', root);
      let ex = null, w = null, st = null, busy = false, alive = true, help = null, told = false, okTold = false;

      const ctl = {
        say: (items) => OM.ui.say(items),
        answer(correct, info) {
          info = info || {};
          if (busy || !alive) return;
          if (help) help.stop();
          if (correct) {
            busy = true;
            OM.sound.play('correct');
            const r = info.el && info.el.getBoundingClientRect ? info.el.getBoundingClientRect() : null;
            if (r) OM.fx.burst(r.left + r.width / 2, r.top + r.height / 2, st.errors || st.hints ? null : '⭐');
            OM.mascot.mood('cheer', 1400);
            dots[sess.i - 1] && dots[sess.i - 1].classList.add(st.errors || st.hints ? 'ok' : 'star');
            const errors = st.errors + (info.extraErrors || 0);
            if (!ex.noScore) sess.record(ex, { errors, hints: st.hints, aided: st.aided });
            const english = ex.area === 'en' && OM.enLang.english(ex.level);
            const praise = [OM.mascot.praise(english, ex.area, !!(ex.praise || []).length)].concat(ex.praise || []);
            const t0 = Date.now();
            Promise.race([OM.speech.say(praise), U.sleep(3200)]).then(() => {
              const wait = Math.max(0, 700 - (Date.now() - t0));
              setTimeout(() => { if (alive) next(); }, wait);
            });
          } else {
            st.errors++;
            if (help) help.nudge();
            OM.sound.play('oops');
            OM.mascot.mood('soft', 1200);
            if (st.errors >= 3 && !(w && w.noAutoReveal)) {
              busy = true;
              if (w && w.reveal) w.reveal();
              if (!ex.noScore) sess.record(ex, { errors: st.errors, hints: st.hints, gaveUp: true });
              dots[sess.i - 1] && dots[sess.i - 1].classList.add('seen');
              OM.speech.say([OM.L('Mira, era aquesta. Ja ho aprendrem ' + OM.G('juntes', 'junts') + '!', 'Look, this was the answer. We will learn it together!')].concat(ex.praise || []))
                .then(() => U.sleep(600)).then(() => { if (alive) next(); });
              return;
            }
            if (!info.silent) OM.speech.say([OM.mascot.encourage()]);
            if (st.errors === 2 && w && w.hint) { st.hintLevel = Math.max(st.hintLevel + 1, 2); w.hint(st.hintLevel); if (ex.hint) OM.speech.say(ex.hint, { queue: true }); }
          }
        },
      };

      function next() {
        if (sess.done) return finish();
        busy = false;
        st = { errors: 0, hints: 0, hintLevel: 0 };
        ex = sess.next();
        if (w && w.destroy) { try { w.destroy(); } catch (e) { /* res */ } }
        if (OM.widgets.dragCancel) OM.widgets.dragCancel();   // cap peça arrossegada penjada d'un exercici anterior
        body.innerHTML = '';
        body.className = 'act-body kind-' + ex.kind + (ex.mode ? ' mode-' + ex.mode : '');
        while (dots.length < sess.length) dots.push(U.$('.progress', root).appendChild(document.createElement('i')));   // v2.28: la prova de nivell pot afegir un exercici
        dots.forEach((d, i) => d.classList.toggle('cur', i === sess.i - 1));
        try { w = OM.widgets[ex.kind](ex, body, ctl); }
        catch (e) { console.error(e); return next(); }
        OM.ui.setSlow(ex.slow || null);
        help = unit.kind === 'placement' ? null : OM.readHelp.attach(ex, body, () => { st.aided = true; });   // v2.29
        // En Marrac explica un cop per partida com es respon i, si n'hi ha, el botó d'ajuda per llegir.
        let say = ex.say;
        if (!told && help) { told = true; say = [].concat(say || [], OM.L('Si et costa, toca l\'orella i t\'ajudo a llegir.', 'If it is hard, click the ear and I will help you read.')); }
        if (!okTold && OM.store.state.settings.autoInstructions && OM.widgets._okNew() && U.$('.okfix', body)) {
          okTold = true;
          say = [].concat(say || [], OM.L('Toca la resposta i després el botó verd.', 'Click the answer, then the green button.'));
          OM.store.change((s) => { s.meta.okTold = (+s.meta.okTold || 0) + 1; });
        }
        OM.ui.lastSay = ex.say;
        OM._dbg = { ex, w, sess };   // ganxo per a les proves automàtiques
        if (OM.store.state.settings.autoInstructions) OM.speech.say(say);
        // Al mòbil en vertical, algunes activitats es veuen millor en horitzontal: ho recomanem un cop.
        if (['paint', 'code', 'puzzle', 'route', 'fit', 'sudoku'].includes(ex.kind) && !OM.ui._rotTip && window.matchMedia && window.matchMedia('(max-width: 760px) and (orientation: portrait)').matches) {
          OM.ui._rotTip = true;
          OM.ui.toast('📱↻ Aquesta activitat es veu millor amb el mòbil en horitzontal o en una tauleta.', 5000);
        }
      }

      async function finish() {
        alive = false;
        const res = sess.finish(unit.kind === 'daily' || unit.id === 'daily' ? { kind: 'daily', bonus: 10 } : {});
        if (unit.id === 'daily') OM.store.change((s) => { s.daily = { date: U.dayKey(), done: true }; }, { now: true });
        if (sess.after) return sess.after(res);   // v2.22: sessions amb pantalla final pròpia (prova de nivell)
        OM.ui.go('result', { res, unit, sess });
      }

      U.$('.hintbtn', root).onclick = () => {
        if (!ex || busy) return;
        st.hints++; st.hintLevel++;
        OM.sound.play('pop');
        if (help) help.stop();
        if (w && w.hint) w.hint(st.hintLevel);
        if (ex.hint) OM.speech.say(ex.hint);
      };

      next();
      return {
        key(e) { if (w && w.key && !busy) return w.key(e); return false; },
        repeat() { OM.speech.say((w && w.repeatSay && w.repeatSay()) || (ex && ex.say) || []); },
        destroy() { alive = false; if (w && w.destroy) { try { w.destroy(); } catch (e) { /* res */ } } },
      };
    },
  };

  /* ---------------- Resultats i celebració ---------------- */
  OM.screens.result = {
    render(root, p) {
      const { res, unit } = p;
      const n = OM.store.name;
      const lvl = OM.rewards.levelOf(OM.store.state.wallet.xp);
      const xpA = OM.rewards.xpForLevel(lvl), xpB = OM.rewards.xpForLevel(lvl + 1);
      const pct = Math.round(((OM.store.state.wallet.xp - xpA) / (xpB - xpA)) * 100);
      const nextU = unit.area && unit.area !== 'play' ? OM.curriculum.nextUnit(unit.area) : null;
      const isGate = unit.kind === 'gate';
      const grewTo = OM.chestUI.grew();   // v2.12: el drac ha crescut amb aquesta activitat?
      let lessCoins = null;   // v2.27: es mostra i es diu
      if (res.full === false) lessCoins = unit.id === 'daily'
        ? OM.L('Avui ja tens el premi del repte del dia. En una altra activitat guanyaràs més monedes!', 'You already got today\'s daily challenge prize. Try another activity to win more coins!')
        : OM.L('Avui ja has jugat molt a aquesta activitat. En una altra guanyaràs més monedes!', 'You already played this one a lot today. Try another one to win more coins!');
      root.innerHTML = '<div class="result">' +
        (isGate ? '<div class="gate-open">🚪✨</div>' : '') +
        '<h1>' + (res.stars === 3 ? 'Fantàstic, ' : res.stars === 2 ? 'Molt bé, ' : 'Ho has aconseguit, ') + U.esc(n) + '!</h1>' +
        '<div class="rstars">' + [1, 2, 3].map((i) => '<span class="rstar ' + (i <= res.stars ? 'on' : '') + '" style="--d:' + i + '">★</span>').join('') + '</div>' +
        '<div class="rgains"><span class="gain">🪙 +' + res.coins + '</span><span class="gain">✨ +' + res.xp + ' XP</span>' + OM.albumArt.gainHtml(res) + OM.bonus.eggGain(res) + '</div>' +
        OM.chestUI.button() +   // v2.29: amunt, perquè els botons de baix no el tapin
        '<div class="xpbar" title="Experiència"><span style="width:' + pct + '%"></span><b>Nivell ' + lvl + '</b></div>' +
        (lessCoins ? '<p class="alb-help">' + U.esc(lessCoins.text) + '</p>' : '') +
        (res.page ? '<div class="rpage">📒 ' + U.esc(OM.Lt('Pàgina de l\'àlbum completa!', 'Album page complete!')) + ' <b>🪙 +' + OM.rewards.ECO.page + '</b></div>' : '') +
        (grewTo > 0 ? '<div class="rgrow">' + OM.chestUI.grewHtml(grewTo) + '<b>' + U.esc(OM.Lt('Ha crescut! Ara és ' + OM.PG('una ', 'un ') + OM.rewards.stageName(grewTo), 'Growing up! Now a ' + OM.rewards.stageName(grewTo))) + '</b></div>' : '') +
        OM.bonus.resultHtml(res) +
        (res.medals.length ? '<div class="rmedals">' + res.medals.map((m) => '<div class="medal new"><span>' + m.icon + '</span><b>' + U.esc(OM.rewards.medalName(m)) + '</b></div>').join('') + '</div>' : '') +
        '<div class="rbtns stick">' +   // v2.29: enganxats a baix, sempre a la vista
        (nextU && nextU.id !== unit.id ? '<button class="btn primary huge nav-item" data-a="next">▶ Següent aventura <span class="ni">' + nextU.icon + '</span></button>' : '') +
        '<button class="btn big nav-item" data-a="again">🔁 Una altra vegada</button>' +
        (unit.area && unit.area !== 'play' ? '<button class="btn big nav-item" data-a="map">🗺️ Mapa</button>' : '<button class="btn big nav-item" data-a="home">🏠 Inici</button>') +
        '</div></div>';
      setTimeout(() => { OM.sound.play('fanfare'); OM.fx.confetti(res.stars * 50 + 40, { emoji: '⭐' }); }, 150);
      [1, 2, 3].forEach((i) => { if (i <= res.stars) setTimeout(() => OM.sound.play('star'), 300 + i * 350); });
      const lines = [OM.L((res.stars === 3 ? 'Fantàstic, ' : 'Molt bé, ') + n + '! Has guanyat ' + res.stars + (res.stars === 1 ? ' estrella' : ' estrelles') + ' i ' + res.coins + ' monedes.', (res.stars === 3 ? 'Fantastic, ' : 'Great job, ') + n + '! You won ' + res.stars + (res.stars === 1 ? ' star' : ' stars') + ' and ' + res.coins + ' coins.')];
      if (lessCoins) lines.push(lessCoins);
      if (isGate) lines.unshift(OM.L('Has obert la porta!', 'You opened the door!'));
      if (res.levelUp) lines.push(OM.L('Has pujat al nivell ' + res.levelUp + '! ' + OM.G('Ets una gran exploradora!', 'Ets un gran explorador!'), 'You reached level ' + res.levelUp + '! You are a great explorer!'));
      res.medals.forEach((m) => lines.push(OM.L('Medalla nova: ' + OM.rewards.medalName(m) + '!', 'New medal: ' + OM.rewards.medalNameEn(m) + '!')));
      if (res.sticker) lines.push(OM.albumArt.gainLine(res));
      if (res.page) lines.push(OM.L('Has omplert una pàgina de l\'àlbum!', 'You filled a page of your album!'));
      if (grewTo > 0) lines.push(OM.chestUI.grewLine(grewTo));
      if (res.levelUp && OM.shop.CATALOG.some((it) => it.lvl === res.levelUp)) lines.push(OM.L('A la botiga hi ha coses noves!', 'There are new things in the store!'));
      OM.bonus.resultLines(res).forEach((l) => lines.push(l));
      if (OM.store.state.chest.pending > 0) lines.push(OM.L('Tens un cofre sorpresa! Toca\'l per obrir-lo.', 'You have a surprise chest! Tap it to open it.'));
      OM.ui.say(lines);
      U.$$('.rbtns .btn', root).forEach((b) => {
        b.onclick = () => {
          const a = b.dataset.a;
          if (a === 'next') OM.ui.startUnit(nextU);
          else if (a === 'again') { if (p.sess && p.sess.again) p.sess.again(); else if (unit.id === 'daily') OM.ui.go('activity', { unit, session: new OM.Session(unit, { kind: 'daily', sources: p.sess.sources, length: 6 }) }); else OM.ui.startUnit(unit); }
          else if (a === 'map') OM.ui.go('world', { area: unit.area, focus: unit.id });
          else OM.ui.go('home');
        };
      });
      OM.chestUI.bind(root);
      OM.bonus.celebrate(root, res);
      setTimeout(() => { const f = U.$('#chest-btn', root) || U.$('.rbtns .btn', root); if (f) f.focus({ preventScroll: true }); }, 100);
      return {};
    },
  };
})();
