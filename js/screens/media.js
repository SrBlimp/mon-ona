/* Contes narrats amb ressaltat de paraules, cançons, converses i biblioteca. */
(function () {
  'use strict';
  const OM = window.OM;
  const U = OM.util, V = OM.viz;
  const C = () => OM.curriculum;
  const unitFor = (field, id) => { for (const a of OM.curriculum.AREAS) { const u = C().worlds[a].units.find((x) => x[field] === id); if (u) return u; } return null; };

  /** Narra un text ressaltant cada paraula. Usa els esdeveniments de límit de paraula si el navegador
   *  els ofereix; si no, fa una estimació temporal. */
  async function narrate(textEl, text, lang, opts) {
    opts = opts || {};
    const spans = U.$$('.w', textEl);
    spans.forEach((s) => s.classList.remove('hl', 'read'));
    // Índex de caràcters → paraula
    const starts = []; let pos = 0;
    // El text es mostra en lletra de pal però es pronuncia amb la grafia original (les majúscules
    // a vegades es lletregen com a sigles); les posicions coincideixen.
    const src = U.speakable(opts.speak && opts.speak.length === text.length ? opts.speak : text);
    const low = text.toLowerCase();
    spans.forEach((s) => { const t = s.dataset.t.toLowerCase(); const i = low.indexOf(t, pos); starts.push(i < 0 ? pos : i); pos = (i < 0 ? pos : i) + t.length; });
    let gotBoundary = false, timer = null;
    const mark = (k) => spans.forEach((s, i) => { s.classList.toggle('hl', i === k); s.classList.toggle('read', i < k); });
    const chunks = OM.speech.chunks(src);
    let offset = 0;
    const st = OM.store.state.settings;
    const rate = (lang === 'en' ? st.rateEn : st.rateCa) * (opts.slow ? 0.62 : 1);
    const token = (narrate._t = (narrate._t || 0) + 1);
    for (const ch of chunks) {
      if (token !== narrate._t) return;
      const base = src.indexOf(ch, offset); offset = base + ch.length;
      const myWords = spans.map((s, i) => i).filter((i) => starts[i] >= base && starts[i] < base + ch.length);
      let w = 0;
      clearInterval(timer);
      const per = Math.max(260, (ch.length / Math.max(1, myWords.length)) * 78 / rate);
      if (myWords.length) mark(myWords[0]);
      timer = setInterval(() => { if (gotBoundary) return; w = Math.min(w + 1, myWords.length - 1); mark(myWords[w]); }, per);
      await OM.speech.say([{ text: ch, lang, slow: opts.slow }], {
        queue: true,
        onBoundary: (ci) => { gotBoundary = true; const abs = base + ci; let k = 0; starts.forEach((s, i) => { if (s <= abs) k = i; }); mark(k); },
      });
      clearInterval(timer);
    }
    clearInterval(timer);
    if (token === narrate._t) spans.forEach((s) => { s.classList.remove('hl'); s.classList.add('read'); });
  }
  narrate.stop = () => { narrate._t = (narrate._t || 0) + 1; OM.speech.cancel(); };

  /** Divideix una cadena d'emojis en caràcters visibles (respecta emojis compostos). */
  function graphemes(str) {
    try { if (window.Intl && Intl.Segmenter) return Array.from(new Intl.Segmenter('ca', { granularity: 'grapheme' }).segment(str), (x) => x.segment).filter((x) => x.trim()); } catch (e) { /* res */ }
    return [str];
  }

  function wordsHTML(text, cls) {
    return text.split(/(\s+)/).map((t) => (/^\s+$/.test(t) ? t : '<span class="w ' + (cls || '') + '" data-t="' + U.esc(t) + '">' + U.esc(t) + '</span>')).join('');
  }

  /** Executa un petit qüestionari amb el component de triar opció i retorna els resultats. */
  function runQuiz(root, questions, area, concept, done) {
    let i = 0, first = 0, errors = 0, hints = 0;
    const body = U.h('<div class="quiz"><div class="quiz-h">🤔 Preguntes</div><div class="quiz-b"></div></div>');
    root.innerHTML = ''; root.appendChild(body);
    const qb = U.$('.quiz-b', body);
    let cur = null;
    function ask() {
      if (i >= questions.length) return done({ n: questions.length, first, errors, hints });
      const q = questions[i];
      let err = 0, busy = false;
      qb.innerHTML = '';
      const ex = q;
      cur = OM.widgets.choice(ex, qb, {
        say: (it) => OM.ui.say(it),
        answer(ok, info) {
          if (busy) return;
          if (ok) {
            busy = true;
            OM.sound.play('correct'); OM.mascot.mood('cheer', 1000);
            if (!err) first++;
            OM.adaptive.record(concept, { errors: err });
            OM.speech.say([OM.mascot.praise(area === 'en' && OM.enLang.mode() !== 'ca', area)]).then(() => { i++; ask(); });
          } else {
            err++; errors++; OM.sound.play('oops');
            if (err >= 2 && q.hint) OM.speech.say(q.hint); else OM.speech.say([OM.mascot.encourage()]);
            if (err >= 3) { busy = true; cur.reveal(); OM.adaptive.record(concept, { errors: err, gaveUp: true }); setTimeout(() => { i++; ask(); }, 1800); }
          }
        },
      });
      OM.ui.lastSay = ex.say;
      OM.speech.say(ex.say);
    }
    ask();
    return { key: (e) => (cur && cur.key ? cur.key(e) : false) };
  }
  const isEmojiOnly = (s) => !/[a-zà-ú0-9]/i.test(s);

  /* ---------------- Contes ---------------- */
  OM.screens.story = {
    area: (p) => { const s = C().story(p.unit ? p.unit.story : p.story); return s && s.lang === 'en' ? 'en' : 'read'; },
    render(root, p) {
      const story = C().story(p.unit ? p.unit.story : p.story);
      const unit = p.unit || unitFor('story', story.id);
      const lang = story.lang;
      const area = lang === 'en' ? 'en' : 'read';
      const t0 = Date.now();
      let page = 0, quizCtl = null, alive = true;
      OM.ui.setTitle('📖 ' + U.esc(story.title));
      root.innerHTML = '<div class="book ' + (lang === 'en' ? 'lang-en' : 'lang-ca') + '"><div class="page"></div>' +
        '<div class="book-nav"><button class="btn big nav-item" data-b="prev" aria-label="Pàgina anterior">◀</button><span class="pdots"></span>' +
        '<button class="btn big nav-item" data-b="read" aria-label="Llegeix">🔊</button>' + (lang === 'en' ? '<button class="btn big nav-item" data-b="slow" aria-label="A poc a poc">🐢</button><button class="btn big nav-item" data-b="ca" aria-label="En català">💬 Català</button>' : '') +
        '<button class="btn primary big nav-item" data-b="next" aria-label="Pàgina següent">▶</button></div></div>';
      const pageEl = U.$('.page', root), dotsEl = U.$('.pdots', root), book = U.$('.book', root);
      const T = (s) => (lang === 'ca' ? OM.text.ca(s) : s);
      function show(noNarr) {
        if (!alive) return;
        narrate.stop();
        const pg = story.pages[page];
        pageEl.innerHTML = '<div class="pg-ill">' + graphemes(pg.e).map((e, i) => '<span class="ill" style="--i:' + i + '">' + e + '</span>').join('') + '</div>' +
          '<p class="pg-text ' + (lang === 'en' ? 'en' : '') + '">' + wordsHTML(T(pg.t)) + '</p>';
        dotsEl.innerHTML = story.pages.map((_, i) => '<i class="' + (i === page ? 'on' : i < page ? 'seen' : '') + '"></i>').join('');
        U.$$('.w', pageEl).forEach((s) => { s.onclick = () => { narrate.stop(); OM.speech.say([{ text: s.dataset.t.replace(/[.,!?:;«»"]/g, '').toLowerCase(), lang }]); }; });
        U.$('[data-b="prev"]', root).disabled = page === 0;
        OM.ui.lastSay = [{ text: pg.t, lang }];
        if (OM.store.state.settings.autoInstructions && !noNarr) setTimeout(() => { if (alive) narrate(U.$('.pg-text', pageEl), T(pg.t), lang, { speak: pg.t }); }, 350);
      }
      function nextPage() {
        if (page < story.pages.length - 1) { page++; OM.sound.play('flip'); show(); }
        else startQuiz();
      }
      function startQuiz() {
        narrate.stop();
        const qs = story.quiz.map((q) => {
          const emo = q.opts.every(isEmojiOnly);
          const say = lang === 'en' ? [{ text: q.q, lang: 'en' }].concat(OM.enLang.withCa(OM.adaptive.difficulty(unit.concept, 'en')) ? [{ text: q.ca, lang: 'ca' }] : []) : [{ text: q.q, lang: 'ca' }];
          return {
            kind: 'choice', layout: emo ? 'grid' : 'words', say,
            prompt: { html: '<div class="q-text ' + (lang === 'en' ? 'en' : '') + '">' + U.esc(T(q.q)) + '</div>' },
            options: U.shuffle(q.opts.map((o, i) => ({ value: i, html: emo ? '<span class="opt-pic">' + V.emo(o) + '</span>' : '<span class="opt-word ' + (lang === 'en' ? 'en' : '') + '">' + U.esc(T(o)) + '</span>', say: emo ? null : [{ text: o, lang }], speaker: !emo }))),
            answer: q.a, hint: lang === 'en' ? [{ text: q.ca, lang: 'ca' }] : [OM.L('Recorda el conte...', 'Remember the story...')],
          };
        });
        book.classList.add('quizmode');
        quizCtl = runQuiz(pageEl, qs, area, unit.concept, (r) => {
          const res = OM.rewards.finish({ unit, area, kind: 'story', concept: unit.concept, n: r.n, first: r.first, errors: r.errors, dur: Date.now() - t0, bonus: 3 });
          OM.ui.go('result', { res, unit });
        });
        U.$('.book-nav', root).style.display = 'none';
      }
      U.$('[data-b="next"]', root).onclick = nextPage;
      U.$('[data-b="prev"]', root).onclick = () => { if (page > 0) { page--; show(); } };
      U.$('[data-b="read"]', root).onclick = () => narrate(U.$('.pg-text', pageEl), T(story.pages[page].t), lang, { speak: story.pages[page].t });
      if (lang === 'en') {
        U.$('[data-b="slow"]', root).onclick = () => narrate(U.$('.pg-text', pageEl), story.pages[page].t, lang, { slow: true });
        U.$('[data-b="ca"]', root).onclick = () => { narrate.stop(); OM.speech.say([{ text: story.pages[page].ca, lang: 'ca' }]); };
      }
      show(true);
      OM.speech.say(lang === 'en' ? OM.enLang.intro('Un conte en anglès! Escolta bé.', 'Story time! Listen carefully.') : [OM.L('Comença el conte! Escolta i segueix les paraules.', 'Story time! Listen and follow the words.')]).then(() => { if (alive && page === 0 && OM.store.state.settings.autoInstructions) narrate(U.$('.pg-text', pageEl), T(story.pages[0].t), lang, { speak: story.pages[0].t }); });
      return {
        key(e) {
          if (quizCtl) return quizCtl.key(e);
          if (e.key === 'ArrowRight') { nextPage(); return true; }
          if (e.key === 'ArrowLeft') { if (page > 0) { page--; show(); } return true; }
          if (e.key === ' ') { narrate(U.$('.pg-text', pageEl), T(story.pages[page].t), lang, { speak: story.pages[page].t }); return true; }
          return false;
        },
        repeat() { if (!quizCtl) narrate(U.$('.pg-text', pageEl), T(story.pages[page].t), lang, { speak: story.pages[page].t }); else OM.speech.say(OM.ui.lastSay); },
        destroy() { alive = false; narrate.stop(); },
      };
    },
  };

  /* ---------------- Cançons ---------------- */
  OM.screens.song = {
    area: 'en',
    render(root, p) {
      const song = C().song(p.unit ? p.unit.song : p.song);
      const unit = p.unit || unitFor('song', song.id);
      const t0 = Date.now();
      let playing = false, beat = null, quizCtl = null;
      OM.ui.setTitle('🎵 ' + U.esc(song.title));
      root.innerHTML = '<div class="song"><div class="song-stage"><div class="song-pic">' + song.icon + '</div></div>' +
        '<ol class="lyrics en">' + song.lines.map((l, i) => '<li data-i="' + i + '"><span class="ly-e">' + l.e + '</span><span class="ly-t">' + wordsHTML(l.en) + '</span></li>').join('') + '</ol>' +
        '<div class="song-btns"><button class="btn primary huge nav-item" data-s="play">▶ Cantem!</button><button class="btn big nav-item" data-s="slow">🐢 A poc a poc</button><button class="btn big nav-item" data-s="quiz">🎯 Jugar</button></div></div>';
      const pic = U.$('.song-pic', root);
      async function sing(slow) {
        if (playing) return;
        playing = true;
        root.classList.add('singing');
        beat = setInterval(() => OM.sound.play('beat'), slow ? 900 : 600);
        for (let i = 0; i < song.lines.length; i++) {
          if (!playing) break;
          const li = U.$('.lyrics li[data-i="' + i + '"]', root);
          U.$$('.lyrics li', root).forEach((x) => x.classList.toggle('on', x === li));
          pic.textContent = song.lines[i].e;
          pic.classList.remove('bop'); void pic.offsetWidth; pic.classList.add('bop');
          li.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
          await narrate(U.$('.ly-t', li), song.lines[i].en, 'en', { slow });
          await U.sleep(200);
        }
        clearInterval(beat); playing = false; root.classList.remove('singing');
        U.$$('.lyrics li', root).forEach((x) => x.classList.remove('on'));
        OM.speech.say(OM.enLang.intro('Molt bé! Ara juguem amb la cançó.', 'Great singing! Now let\'s play.'));
        U.$('[data-s="quiz"]', root).classList.add('pulse');
      }
      function quiz() {
        playing = false; clearInterval(beat); narrate.stop();
        const lines = U.sample(song.lines, 3);
        const qs = lines.map((l) => {
          const others = U.sample(song.lines.filter((x) => x !== l && x.e !== l.e), 2);
          return { kind: 'choice', say: OM.enLang.intro('Escolta i tria el dibuix.', 'Listen. Which picture?').concat([{ text: l.en, lang: 'en' }]), prompt: { html: '<button class="bigsay" data-say="1">🔊</button>', sayBtn: [{ text: l.en, lang: 'en' }] }, options: U.shuffle([l].concat(others)).map((x) => ({ value: x.en, html: '<span class="opt-pic">' + V.emo(x.e) + '</span>' })), answer: l.en, hint: [{ text: l.en, lang: 'en', slow: true }] };
        });
        const stage = U.h('<div class="song-quiz"></div>');
        root.innerHTML = ''; root.appendChild(stage);
        quizCtl = runQuiz(stage, qs, 'en', unit.concept, (r) => {
          const res = OM.rewards.finish({ unit, area: 'en', kind: 'song', concept: unit.concept, n: r.n, first: r.first, errors: r.errors, dur: Date.now() - t0, bonus: 2 });
          OM.ui.go('result', { res, unit });
        });
      }
      U.$('[data-s="play"]', root).onclick = () => sing(false);
      U.$('[data-s="slow"]', root).onclick = () => sing(true);
      U.$('[data-s="quiz"]', root).onclick = quiz;
      OM.ui.say(OM.enLang.intro('Una cançó en anglès! Prem Cantem i canta amb mi.', 'Let\'s sing a song! Press the green button and sing with me.'));
      return {
        key(e) { if (quizCtl) return quizCtl.key(e); if (e.key === ' ') { sing(false); return true; } return false; },
        destroy() { playing = false; clearInterval(beat); narrate.stop(); },
      };
    },
  };

  /* ---------------- Converses ---------------- */
  OM.screens.talk = {
    area: 'en',
    render(root, p) {
      const talk = C().talk(p.unit ? p.unit.talk : p.talk);
      const unit = p.unit || unitFor('talk', talk.id);
      const t0 = Date.now();
      const name = OM.store.name;
      const lvl = OM.adaptive.difficulty('en.talk', 'en');
      let step = 0, err = 0, first = 0, errors = 0, busy = false, choice = null;
      OM.ui.setTitle('💬 ' + U.esc(talk.title));
      root.innerHTML = '<div class="talk"><div class="talk-chars"><div class="char npc"><span class="char-face">' + talk.who + '</span><b>' + U.esc(talk.name) + '</b></div>' +
        '<div class="char me"><span class="char-face">👧</span><b>' + U.esc(name) + '</b></div></div>' +
        '<div class="chat" aria-live="polite"></div><div class="replies"></div></div>';
      const chat = U.$('.chat', root), replies = U.$('.replies', root);
      const fill = (s) => s.replace('{name}', name);
      function bubble(who, text, lang) {
        const b = U.h('<div class="msg ' + who + '"><span class="' + (lang === 'en' ? 'en' : '') + '">' + U.esc(text) + '</span><button class="spk" aria-label="Escolta">🔊</button></div>');
        U.$('.spk', b).onclick = () => OM.speech.say([{ text, lang }]);
        chat.appendChild(b); b.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      }
      async function ask() {
        if (step >= talk.steps.length) return end();
        const s = talk.steps[step];
        err = 0; busy = false;
        replies.innerHTML = '';
        U.$('.npc', root).classList.add('speaking');
        bubble('npc', s.say, 'en');
        const say = [{ text: s.say, lang: 'en' }].concat(OM.enLang.withCa(lvl, 2) ? [{ text: s.ca, lang: 'ca', pause: 100 }] : []);
        OM.ui.lastSay = say;
        await OM.speech.say(say);
        if (!alive) return;
        U.$('.npc', root).classList.remove('speaking');
        const opts = U.shuffle(s.opts), btns = [];
        opts.forEach((o, i) => {
          const b = U.h('<button class="opt reply nav-item"><span class="kbd">' + (i + 1) + '</span><span class="en">' + U.esc(fill(o.en)) + '</span><span class="spk" role="button" aria-label="Escolta">🔊</span></button>');
          b.onclick = (e) => choice.pick(i, e);
          replies.appendChild(b); btns.push(b);
        });
        choice = OM.widgets._chooser(replies, btns, { say: (i) => [{ text: fill(opts[i].en), lang: 'en' }], answer: (i, b) => pick(opts[i], b) });   // v2.29: tocar l'escolta i la tria; ✔ respon
        if (!replies.dataset.hinted) { replies.dataset.hinted = 1; OM.speech.say(OM.store.state.settings.confirmTap === false ? OM.enLang.intro('Toca l\'altaveu per escoltar cada resposta, i després tria la millor.', 'Listen to each answer, then pick the best one.') : OM.enLang.intro('Toca cada resposta per escoltar-la. Quan tinguis la millor, toca el botó verd.', 'Click each answer to hear it. When you have the best one, click the green button.'), { queue: true }); }
        U.$('.reply', replies).focus({ preventScroll: true });
      }
      async function pick(o, b) {
        if (busy) return;
        if (o.ok) {
          busy = true;
          if (!err) first++;
          OM.adaptive.record('en.talk', { errors: err });
          OM.sound.play('correct');
          replies.innerHTML = '';
          bubble('me', fill(o.en), 'en');
          U.$('.me', root).classList.add('speaking');
          await OM.speech.say([{ text: fill(o.en), lang: 'en', pitch: 1.3 }]);
          U.$('.me', root).classList.remove('speaking');
          step++;
          setTimeout(ask, 400);
        } else {
          err++; errors++;
          b.classList.add('wrong'); b.disabled = true;
          OM.sound.play('oops');
          OM.speech.say([{ text: 'Hmm?', lang: 'en' }, OM.L('Pista:', 'Hint, in Catalan:'), { text: talk.steps[step].ca, lang: 'ca' }]);
        }
      }
      function end() {
        const res = OM.rewards.finish({ unit, area: 'en', kind: 'talk', concept: 'en.talk', n: talk.steps.length, first, errors, dur: Date.now() - t0 });
        OM.ui.go('result', { res, unit });
      }
      let alive = true;
      OM.speech.say(OM.enLang.intro('Parlem en anglès amb ' + talk.name + '!', 'Let\'s talk with ' + talk.name + '!')).then(() => { if (alive) ask(); });
      return {
        key(e) { if (choice && choice.enter(e)) return true; if (/^[1-9]$/.test(e.key)) { const r = U.$$('.reply', replies)[+e.key - 1]; if (r) { r.click(); return true; } } return false; },
        destroy() { alive = false; },
      };
    },
  };

  /* ---------------- Biblioteca ---------------- */
  OM.screens.library = {
    render(root) {
      OM.ui.setTitle('📚 Contes i cançons');
      const card = (kind, id, icon, title, lvl, done, lang) => '<button class="libcard nav-item" data-k="' + kind + '" data-id="' + id + '"><span class="lc-ic">' + icon + '</span><span class="lc-t ' + (lang === 'en' ? 'en' : '') + '">' + U.esc(title) + '</span>' + (lvl ? '<span class="lc-l">' + '●'.repeat(lvl) + '</span>' : '') + (done ? '<span class="lc-done">✔</span>' : '') + '</button>';
      const prog = (u) => u && C().unitProgress(u).plays;
      const ca = C().stories().filter((s) => s.lang === 'ca'), en = C().stories().filter((s) => s.lang === 'en');
      root.innerHTML = '<div class="library">' +
        '<h2>📖 Contes en català</h2><div class="libgrid">' + ca.map((s) => card('story', s.id, s.cover, OM.text.ca(s.title), s.level, prog(unitFor('story', s.id)), 'ca')).join('') + '</div>' +
        '<h2>🇺🇸 Stories in English</h2><div class="libgrid">' + en.map((s) => card('story', s.id, s.cover, s.title, s.level, prog(unitFor('story', s.id)), 'en')).join('') + '</div>' +
        '<h2>🎵 Songs</h2><div class="libgrid">' + OM.content.english.songs.map((s) => card('song', s.id, s.icon, s.title, 0, prog(unitFor('song', s.id)), 'en')).join('') + '</div>' +
        '<h2>💬 Conversations</h2><div class="libgrid">' + OM.content.english.conversations.map((s) => card('talk', s.id, s.who, s.title, s.level, prog(unitFor('talk', s.id)), 'en')).join('') + '</div></div>';
      U.$$('.libcard', root).forEach((b) => {
        b.onclick = () => { const k = b.dataset.k; OM.ui.go(k, k === 'story' ? { story: b.dataset.id } : k === 'song' ? { song: b.dataset.id } : { talk: b.dataset.id }); };
        U.onHover(b, () => { if (!OM.speech.speaking) OM.speech.say([{ text: U.speakable(U.$('.lc-t', b).textContent), lang: U.$('.lc-t', b).classList.contains('en') ? 'en' : 'ca' }]); });
      });
      OM.ui.say([OM.L('Aquesta és la biblioteca. Tria un conte, una cançó o una conversa.', 'This is the library. Choose a story, a song or a conversation.')]);
      return {};
    },
  };

  OM.narrate = narrate;
})();
