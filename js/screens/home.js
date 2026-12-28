/* Pantalles d'inici, menú principal, mapa d'aventures i descans. */
(function () {
  'use strict';
  const OM = window.OM;
  const U = OM.util;
  const C = () => OM.curriculum;

  const TERRITORIES = {
    abac: ['🧮 Coneixem l\'àbac', '➕ Sumem i restem', '🤝 Els amics del 5', '🙌 Els amics del 10', '🏛️ Nombres grans', '🧠 L\'àbac al cap', '✖️ Multipliquem i dividim'],
    en: ['🌳 El parc de Hello', '🏙️ La gran ciutat', '🚢 El port', '🌌 El cel de les estrelles'],
    math: ['🐄 La granja', '🌉 El riu', '🐉 La cova del drac', '🏔️ El cim', '🧊 El país del gel', '🎪 El circ dels números'],
    read: ['🌼 El prat de les vocals', '🌲 El bosc de les síl·labes', '🏰 El castell de les paraules', '🧙‍♀️ La torre dels contes', '🌊 El riu de les rimes'],
    logic: ['🌈 La vall dels colors', '🌲 El bosc dels misteris', '🤖 Les muntanyes dels robots', '🏴‍☠️ L\'illa dels pirates', '🏰 El castell de les estrelles'],
  };

  /** Drac d'un infant a partir del seu estat (o el de sempre). Els id dels degradats no es poden repetir a la pàgina. */
  function petOf(s, id) {
    const pet = (s && s.inventory && s.inventory.pet) || { color: 'color-green' };
    const n = 'kp-' + String(id).replace(/[^\w-]/g, '') + '-';
    const stage = s ? OM.rewards.stageOf(OM.rewards.levelOf(s.wallet.xp)) : 1;
    return OM.mascot.svg({ mood: 'happy', pet, stage }).replace(/ id="/g, ' id="' + n).replace(/url\(#/g, 'url(#' + n);
  }

  /** v2.26: consell per instal·lar l'app a la tauleta o al mòbil. L'omple i l'actualitza; retorna com deixar d'escoltar. */
  OM.installTip = (box) => {
    const draw = () => {
      const ios = OM.platform() === 'ios', and = OM.platform() === 'android';
      if (OM.installed() || !(ios || and)) { box.innerHTML = ''; return; }
      box.innerHTML = '<div class="inst-tip"><b>📲 Millor amb la icona a la pantalla d\'inici</b><p>' +
        (ios ? 'Toqueu <b>Compartir</b> i després <b>«Afegeix a la pantalla d\'inici»</b>. Obriu l\'app des de la icona i entreu-hi. Si només s\'obre des del navegador, l\'iPad o l\'iPhone poden tancar la sessió quan passen uns quants dies sense jugar.'
          : OM.installPrompt ? 'Es veu més gran i s\'obre amb un sol toc.' : 'Al menú <b>⋮</b> del navegador, trieu <b>«Afegeix a la pantalla d\'inici»</b> o <b>«Instal·la l\'aplicació»</b>. Es veu més gran i s\'obre amb un sol toc.') + '</p>' +
        (and && OM.installPrompt ? '<button type="button" class="btn" data-inst>Instal·lar l\'app</button>' : '') + '</div>';
      const b = U.$('[data-inst]', box);
      if (b) b.onclick = () => { const ev = OM.installPrompt; OM.installPrompt = null; ev.prompt(); draw(); };
    };
    draw();
    const off = OM.bus.on('install', () => { if (box.isConnected) draw(); else off(); });
    return off;
  };

  /* ---------- Pantalla d'inici (desbloqueja l'àudio amb el primer gest) ---------- */
  OM.screens.start = {
    noMascot: true,
    /** p.login: tornar a entrar quan la sessió ha caducat (es pot deixar per a més tard). */
    render(root, p) {
      const st = OM.store.state;
      const CL = OM.cloud;
      const cloudOn = CL.configured;
      const linked = CL.linkedChildId();
      const kids = CL.signedIn ? CL.children : [];
      // Estat de la pantalla
      let mode;
      if (!cloudOn) mode = st.profile.nameSet ? 'play' : 'name';
      else if (!CL.ready) mode = 'wait';
      else if (!CL.signedIn || (CL.expired && ((p && p.login) || (!linked && !kids.length)))) mode = 'login';
      else if (kids.length > 1) mode = 'pick';
      else if (!kids.length && !linked) mode = CL.childrenKnown ? 'name' : 'wait';   // sense la llista no es demana el nom: es crearia un infant repetit
      else mode = 'play';

      let busy = false;
      const sig = () => [OM.cloud.ready, OM.cloud.checking, OM.cloud.signedIn, OM.cloud.expired, OM.cloud.childrenKnown, OM.cloud.children.map((c) => c.id + c.name + c.gender).join('|'), OM.cloud.linkedChildId()].join('#');
      const sig0 = sig();
      const offs = [
        OM.bus.on('cloud', () => { if (!busy && sig() !== sig0) OM.ui.go('start'); }),
        OM.bus.on('replaced', () => { if (!busy) OM.ui.go('start'); }),
      ];
      const destroy = () => offs.forEach((f) => f && f());

      const shownName = mode === 'play' ? (linked || !kids.length ? st.profile.name : kids[0].name) : '';
      let gender = st.profile.gender || 'f';
      const body = {
        wait: '<p class="start-hint" id="st-wait">Un moment…</p>',
        login: '<form class="namebox loginbox" id="loginform" autocomplete="on">' +
          '<p class="nb-q">' + (CL.expired ? '🔑 Cal tornar a entrar' : '👋 Hola!') + '</p><p class="lb-adult">' +
          (CL.blocked ? '<b>Aquest compte està deshabilitat.</b> Parleu amb la persona que us l\'ha creat. El progrés no s\'ha esborrat.'
            : CL.expired ? 'Aquesta part la fa un adult. La sessió d\'aquest dispositiu s\'ha tancat; el que s\'hi ha jugat està guardat aquí.'
              : 'Aquesta part la fa un adult: entreu el correu i la contrasenya de la família.<br>Normalment només cal fer-ho una vegada en cada dispositiu.') + '</p>' +
          '<input id="lg-email" class="nb-input" type="email" autocomplete="username" autocapitalize="none" spellcheck="false" aria-label="Correu electrònic" placeholder="Correu electrònic" value="' + U.esc(CL.expired ? CL.user.email || '' : '') + '" required>' +
          '<span class="lb-pass"><input id="lg-pass" class="nb-input" type="password" autocomplete="current-password" aria-label="Contrasenya" placeholder="Contrasenya" required>' +
          '<button type="button" class="lb-eye" id="lg-eye" aria-pressed="false" aria-label="Mostrar la contrasenya" title="Mostrar la contrasenya">👁️</button></span>' +
          '<p class="lb-err" aria-live="polite"></p>' +
          '<div class="lb-btns">' + (CL.expired && (linked || kids.length) ? '<button class="btn" id="lg-later" type="button">Ara no</button>' : '') + '<button class="btn primary huge" id="lg-go" type="submit">Entrar</button></div>' +
          '<details class="lb-help"><summary>No recordo la contrasenya</summary><p>Demaneu-ne una de nova a la persona que us ha creat el compte. El progrés no es perd.</p></details>' +
          '<div id="lg-inst"></div></form>',
        pick: '<div class="kidpick"><p class="nb-q">Qui juga avui?</p><div class="kp-list">' +
          kids.map((c) => '<button class="kp-kid nav-item' + (c.id === linked ? ' on' : '') + '" data-kid="' + c.id + '"><span class="kp-pet"></span><b>' + U.esc(c.name) + '</b></button>').join('') +
          '</div></div><p class="start-hint">Tria el teu nom</p>',
        name: '<form class="namebox" id="nameform" autocomplete="off">' +
          '<label for="kid-name" class="nb-q">Com et dius?</label>' +
          '<input id="kid-name" class="nb-input" maxlength="30" autocomplete="off" autocorrect="off" spellcheck="false" placeholder="El teu nom" value="">' +
          '<div class="nb-g" role="radiogroup" aria-label="Nen o nena"><button type="button" class="nb-opt nav-item" data-g="f">👧 Sóc una nena</button><button type="button" class="nb-opt nav-item" data-g="m">👦 Sóc un nen</button></div>' +
          '<button class="btn primary huge play" id="go" type="submit">▶ Juguem!</button></form>' +
          '<p class="start-hint">Un adult pot ajudar a escriure el nom. Es pot canviar després a Pares → Configuració.</p>',
        // v2.10.1: en obrir l'app es comprova primer si al núvol hi ha progrés més nou (d'un altre dispositiu).
        play: CL.checking
          ? '<button class="btn primary huge play nav-item" id="go" disabled>☁️ Un moment…</button><p class="start-hint">Mirant si hi ha progrés nou al núvol</p>'
          : '<button class="btn primary huge play nav-item" id="go">▶ Juguem!</button><p class="start-hint">Prem el botó o la tecla Enter</p>',
      }[mode];
      root.innerHTML = '<div class="start">' +
        '<div class="start-sky"><span class="cloud c1">☁️</span><span class="cloud c2">☁️</span><span class="cloud c3">☁️</span></div>' +
        '<h1 class="logo">El món<br><span id="logo-name"></span></h1>' +
        (mode === 'login' || mode === 'pick' ? '' : '<div class="start-mascot">' + OM.mascot.svg({ mood: 'happy' }) + '</div>') + body +
        (CL.expired && mode !== 'login' ? '<button class="voice-warn nav-item" id="relogin">🔑 Per als pares: cal tornar a entrar al compte. Toqueu aquí.</button>' : '') + '</div>';
      if (U.$('#relogin', root)) U.$('#relogin', root).onclick = () => { if (!busy) OM.ui.go('start', { login: true }); };
      const logo = U.$('#logo-name', root);
      // A la pantalla del nom, el gènere triat encara no és al perfil (amb núvol no es desa fins a crear l'infant): el passem explícit.
      const boy = () => (mode === 'name' ? gender === 'm' : mode === 'play' && !linked && kids.length ? kids[0].gender === 'm' : undefined);
      const drawLogo = (nm) => { logo.textContent = (nm || '').trim() ? OM.deName(nm.trim(), boy()) : (mode === 'name' ? OM.deName('…', boy()) : (mode === 'play' ? OM.deName(shownName, boy()) : (mode === 'login' ? '' : 'de…'))); };
      drawLogo(mode === 'play' ? shownName : '');

      const start = () => {
        OM.speech.unlock(); OM.sound.unlock(); OM.sound.play('unlock');
        if (OM.store.state.settings.music) OM.sound.music(true);
        OM.ui._greet = true;
        OM.ui.go('home');
      };
      /** Error en triar infant. Si mentrestant la sessió ha canviat (caducada, compte deshabilitat), cal tornar a pintar la pantalla. */
      const fail = (ex) => { OM.ui.toast(ex.message, 4500); busy = false; if (sig() !== sig0) OM.ui.go('start'); };

      if (mode === 'wait') {
        const w = U.$('#st-wait', root);
        const load = async () => {   // si va bé, l'avís «cloud» torna a pintar la pantalla
          const ok = await Promise.race([CL.refreshChildren().then(() => true, () => false), U.sleep(8000)]);
          if (ok || !w.isConnected) return;
          w.innerHTML = 'No s\'han pogut carregar els infants del compte. Comproveu la connexió a Internet.<br>' +
            '<button class="btn big nav-item" id="st-retry">🔄 Torna-ho a provar</button> <button class="btn big nav-item" id="st-out">Entrar amb un altre compte</button>';
          U.$('#st-retry', w).onclick = () => { w.textContent = 'Un moment…'; load(); };
          U.$('#st-out', w).onclick = async () => { w.textContent = 'Un moment…'; await CL.signOut(); if (w.isConnected) OM.ui.go('start'); };
        };
        if (CL.signedIn) load();
        return { destroy };
      }

      if (mode === 'login') {
        const err = U.$('.lb-err', root), btn = U.$('#lg-go', root);
        const email = U.$('#lg-email', root), pass = U.$('#lg-pass', root), eye = U.$('#lg-eye', root);
        eye.onclick = () => {
          const show = pass.type === 'password';
          pass.type = show ? 'text' : 'password';
          eye.setAttribute('aria-pressed', show);
          eye.title = show ? 'Amagar la contrasenya' : 'Mostrar la contrasenya';
          eye.setAttribute('aria-label', eye.title);
        };
        if (U.$('#lg-later', root)) U.$('#lg-later', root).onclick = () => { if (!busy) OM.ui.go('start'); };
        // Amb la sessió caducada, no: a l'iPad la icona té les dades a part i el que s'ha jugat aquí encara no s'ha pujat.
        if (!CL.expired) offs.push(OM.installTip(U.$('#lg-inst', root)));
        U.$('#loginform', root).onsubmit = async (e) => {
          e.preventDefault();
          if (busy) return;
          busy = true; btn.disabled = true; btn.textContent = 'Entrant…'; err.textContent = '';
          try {
            await CL.signIn(email.value, pass.value);
            await OM.parents.afterLogin();
            busy = false; OM.ui.go('start');
          } catch (ex) {
            busy = false;
            if (CL.blocked && sig() !== sig0) { OM.ui.go('start'); return; }   // el compte que jugava aquí està deshabilitat
            btn.disabled = false; btn.textContent = 'Entrar'; err.textContent = ex.message;
          }
        };
        // Amb el dit no s'enfoca res: s'obriria el teclat i taparia la pantalla abans de llegir-la.
        if (!OM.touch()) setTimeout(() => { const f = email.value ? pass : email; if (f.isConnected) f.focus(); }, 80);
        return { destroy };
      }

      if (mode === 'pick') {
        const btns = U.$$('.kp-kid', root);
        // Cada infant amb el seu drac, si ha jugat en aquest dispositiu; si no, amb el drac de sempre.
        btns.forEach(async (x) => {
          const id = x.dataset.kid;
          const s = id === linked ? st : await OM.store.storage.getChildCache(id).catch(() => null);
          U.$('.kp-pet', x).innerHTML = petOf(s, id);
        });
        btns.forEach((x) => {
          x.onclick = async () => {
            if (busy) return;
            busy = true; OM.speech.unlock(); OM.sound.unlock(); OM.sound.play('click');
            btns.forEach((y) => { y.disabled = true; }); x.classList.add('on', 'wait');
            try { await CL.useChild(x.dataset.kid); OM.setDocTitle(); }
            catch (ex) { fail(ex); x.classList.remove('wait'); btns.forEach((y) => { y.disabled = false; y.classList.toggle('on', y.dataset.kid === linked); }); return; }
            start();
          };
        });
        setTimeout(() => { const g = U.$('.kp-kid.on', root) || btns[0]; if (g && g.isConnected) g.focus(); }, 50);
        return { destroy, key(e) {
          const i = btns.indexOf(document.activeElement);
          if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { (btns[i + 1] || btns[0]).focus(); return true; }
          if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { (btns[i - 1] || btns[btns.length - 1]).focus(); return true; }
          return false;
        } };
      }

      if (mode === 'play') {
        const go = U.$('#go', root);
        const play = async () => {
          if (busy || CL.checking) return;
          if (cloudOn && !CL.linkedChildId() && kids[0]) {
            busy = true; go.disabled = true;
            try { await CL.useChild(kids[0].id); OM.setDocTitle(); } catch (ex) { fail(ex); go.disabled = false; return; }
          }
          start();
        };
        go.onclick = play;
        setTimeout(() => { const g = U.$('#go', root); if (g) g.focus(); }, 50);
        return { destroy, key(e) { if (e.key === 'Enter' || e.key === ' ') { play(); return true; } return false; } };
      }

      // mode === 'name': primer infant (al núvol si està configurat, si no només en aquest dispositiu)
      const input = U.$('#kid-name', root), go = U.$('#go', root);
      const opts = U.$$('.nb-opt', root);
      const paint = () => { opts.forEach((o) => o.classList.toggle('on', o.dataset.g === gender)); go.disabled = busy || !input.value.trim(); };
      opts.forEach((o) => { o.onclick = () => { gender = o.dataset.g; OM.sound.play('click'); if (!cloudOn) OM.store.state.profile.gender = gender; drawLogo(input.value); paint(); input.focus(); }; });
      input.addEventListener('input', () => { drawLogo(input.value); paint(); });
      U.$('#nameform', root).onsubmit = async (e) => {
        e.preventDefault();
        const nm = input.value.replace(/[<>]/g, '').trim().slice(0, 30);
        if (!nm || busy) { input.focus(); return; }
        if (cloudOn) {
          busy = true; paint();
          try { const row = await CL.addChild(nm, gender); await CL.useChild(row.id, row); } catch (ex) { fail(ex); paint(); return; }
        } else {
          OM.store.change((s) => { s.profile.name = nm; s.profile.gender = gender; s.profile.nameSet = true; }, { now: true, reason: 'nom' });
        }
        OM.setDocTitle();
        start();
      };
      paint();
      setTimeout(() => { if (input.isConnected) input.focus(); }, 80);
      return { destroy };
    },
  };

  /* ---------- Triar el curs (v2.2): primer accés i, una vegada, els infants que ja jugaven ---------- */
  OM.screens.grade = {
    noMascot: true,
    render(root) {
      const C2 = C(), st = OM.store.state;
      let sel = C2.grade();
      const AGE = { i3: '3 anys', i4: '4 anys', i5: '5 anys', p1: '6-7 anys', p2: '7-8 anys', p3: '8-9 anys', p4: '9-10 anys', p5: '10-11 anys', p6: '11-12 anys' };
      const btn = (g) => '<button type="button" class="gp-opt nav-item' + (g === sel ? ' on' : '') + '" data-g="' + g + '"><b>' + C2.GRADE_NAME[g] + '</b><small>' + AGE[g] + '</small></button>';
      root.innerHTML = '<div class="start gradepick">' +
        '<div class="start-sky"><span class="cloud c1">☁️</span><span class="cloud c2">☁️</span><span class="cloud c3">☁️</span></div>' +
        '<div class="start-mascot">' + OM.mascot.svg({ mood: 'happy' }) + '</div>' +
        '<p class="nb-q">Quin curs fas a l\'escola?</p>' +
        '<p class="lb-adult">Aquesta part la fa un adult: trieu el curs que fa ' + U.esc(OM.artName(st.profile.name)) + ' aquest any.</p>' +
        '<div class="gp-group"><span class="gp-lbl">Infantil</span><div class="gp-btns">' + ['i3', 'i4', 'i5'].map(btn).join('') + '</div></div>' +
        '<div class="gp-group"><span class="gp-lbl">Primària</span><div class="gp-btns">' + ['p1', 'p2', 'p3', 'p4', 'p5', 'p6'].map(btn).join('') + '</div></div>' +
        '<button class="btn primary huge play nav-item" id="gp-go"' + (sel ? '' : ' disabled') + '>▶ Juguem!</button>' +
        '<p class="start-hint">El curs es pot canviar sempre que calgui a <b>Pares → Configuració</b>.</p></div>';
      const opts = U.$$('.gp-opt', root), go = U.$('#gp-go', root);
      // Com es diu en veu alta (la TTS llegiria «I4» com «i quatre» enganxat).
      const SAY = { i3: 'I tres', i4: 'I quatre', i5: 'I cinc', p1: 'Primer', p2: 'Segon', p3: 'Tercer', p4: 'Quart', p5: 'Cinquè', p6: 'Sisè' };
      opts.forEach((o) => {
        o.onclick = () => {
          sel = o.dataset.g; OM.sound.play('click');
          opts.forEach((x) => x.classList.toggle('on', x === o));
          go.disabled = false;
          OM.speech.say([{ text: SAY[sel], lang: 'ca' }]);
        };
      });
      const done = () => {
        if (!sel) return;
        OM.store.change((s) => C2.setGrade(s, sel), { now: true, reason: 'curs' });
        const id = OM.cloud && OM.cloud.linkedChildId && OM.cloud.linkedChildId();
        if (id && OM.cloud.updateChild) OM.cloud.updateChild(id, { grade: sel }).catch(() => {});
        OM.sound.play('unlock');
        OM.ui._greet = true;
        OM.ui.go('home');
      };
      go.onclick = done;
      OM.ui.say([OM.L('Abans de començar, cal triar el curs que fas a l\'escola. Demana ajuda a un adult. Es pot canviar sempre a l\'espai dels pares, a Configuració.',
        'Before we start, we need to choose your school year. Ask a grown-up to help. It can be changed anytime in the parents\' area, under Settings.')]);
      setTimeout(() => { const f = U.$('.gp-opt.on', root) || opts[0]; if (f && f.isConnected) f.focus(); }, 60);
      return { key(e) { if (e.key === 'Enter' && sel && document.activeElement === go) { done(); return true; } return false; } };
    },
  };

  /** «quatre mons màgics: el món de les lletres, ... i el món de la lògica», segons els mons del curs. */
  function worldList(lang, areas) {
    const NUM = { ca: ['', 'un món màgic', 'dos mons màgics', 'tres mons màgics', 'quatre mons màgics', 'cinc mons màgics', 'sis mons màgics', 'set mons màgics', 'vuit mons màgics', 'nou mons màgics'],
      en: ['', 'one magic world', 'two magic worlds', 'three magic worlds', 'four magic worlds', 'five magic worlds', 'six magic worlds', 'seven magic worlds', 'eight magic worlds', 'nine magic worlds'] }[lang];
    const names = areas.map((a) => (lang === 'en' ? C().worlds[a].titleEn.replace(/^The /, 'the ') : C().worlds[a].title.replace(/^El /, 'el ')));
    const join = names.length > 1 ? names.slice(0, -1).join(', ') + (lang === 'en' ? ' and ' : ' i ') + names[names.length - 1] : names[0] || '';
    return (NUM[names.length] || '') + (names.length > 1 ? ': ' + join : names.length ? ', ' + join : '');
  }

  function worldStats(area) {
    const units = C().units(area);
    const done = units.filter((u) => C().unitProgress(u).plays).length;
    const stars = units.reduce((a, u) => a + (C().unitProgress(u).stars || 0), 0);
    return { done, total: units.length, stars, max: units.length * 3 };
  }

  /** Avís per als pares si falta alguna veu (buit si no en falta cap). */
  function voiceWarn() {
    const vs = OM.speech.status();
    if (vs.ca && vs.en) return '';
    let msg = 'falta la veu d\'anglès americà';
    if (!vs.supported) msg = 'aquest navegador no té síntesi de veu';
    else if (!vs.ca) msg = vs.en ? 'falta la veu catalana' : 'falta la veu catalana i la d\'anglès americà';
    return '<button class="voice-warn nav-item" id="vwarn">⚠️ Per als pares: ' + msg + '. Toqueu aquí.</button>';
  }

  /* ---------- Menú principal ---------- */
  OM.screens.home = {
    render(root) {
      const s = OM.store.state, n = OM.store.name;
      const rec = OM.adaptive.recommend(3)[0];
      const dailyDone = s.daily.date === U.dayKey() && s.daily.done;
      const areas = C().areas();
      const worlds = areas.map((a) => {
        const w = C().worlds[a], st = worldStats(a);
        return '<button class="world-card nav-item ' + w.bg + '" data-area="' + a + '">' +
          '<span class="wc-scene">' + w.deco.slice(0, 5).map((d, i) => '<span class="wd d' + i + '">' + d + '</span>').join('') + '<span class="wc-icon">' + w.icon + '</span></span>' +
          '<span class="wc-title">' + U.esc(w.title) + '</span><span class="wc-sub">' + U.esc(w.sub) + '</span>' +
          '<span class="wc-bar"><i style="width:' + Math.round((st.done / Math.max(1, st.total)) * 100) + '%"></i></span>' +
          '<span class="wc-stars">⭐ ' + st.stars + ' · ' + st.done + '/' + st.total + '</span></button>';
      }).join('');
      root.innerHTML = '<div class="home">' +
        '<div id="vslot">' + voiceWarn() + '</div>' +
        (s.meta.recovered ? '<button class="voice-warn nav-item" id="rwarn">ℹ️ Per als pares: s\'han recuperat dades després d\'un problema. Toqueu aquí.</button>' : '') +
        '<h1 class="hello">Hola, <span>' + U.esc(n) + '</span>! On anem avui?' + (OM.cloud.signedIn && OM.cloud.children.length > 1 ? ' <button class="kid-switch nav-item" id="kswitch">👥 Canviar</button>' : '') + '</h1>' +
        (areas.length ? '<div class="worlds n' + areas.length + '">' + worlds + '</div>' : '<p class="start-hint">Encara estem preparant els mons d\'aquest curs. Mentrestant, els pares poden triar un altre curs a Pares → Configuració.</p>') +
        OM.bonus.homePills() +
        (rec ? '<button class="rec nav-item" id="rec"><span class="rec-ic">' + rec.unit.icon + '</span><span class="rec-tx">' + U.esc(OM.PetArt()) + ' et proposa: <b>' + U.esc(rec.unit.title) + '</b> <small>' + U.esc(C().worlds[rec.area].title) + '</small></span><span class="rec-go">▶</span></button>' : '') +
        OM.chestUI.button('home') +
        '<div class="dock">' +
        '<button class="dock-btn nav-item ' + (dailyDone ? 'done' : 'pulse') + '" data-go="daily"><span>🎁</span><b>Repte del dia</b>' + OM.bonus.weekDots() + '</button>' +
        '<button class="dock-btn nav-item" data-go="library"><span>📚</span><b>Contes i cançons</b></button>' +
        '<button class="dock-btn nav-item" data-go="shop"><span>🛍️</span><b>Botiga</b></button>' +
        '<button class="dock-btn nav-item" data-go="house"><span>🏡</span><b>La meva casa</b></button>' +
        '<button class="dock-btn nav-item" data-go="pet"><span>🐲</span><b>' + U.esc(OM.PetArt()) + '</b></button>' +
        '<button class="dock-btn nav-item" data-go="trophies"><span>🏆</span><b>Trofeus</b></button>' +
        '</div></div>';
      U.$$('.world-card', root).forEach((b) => {
        const a = b.dataset.area;
        b.onclick = () => { OM.sound.play('whoosh'); OM.ui.go('world', { area: a }); };
        U.onHover(b, () => { if (!OM.speech.speaking) OM.speech.say([OM.L(C().worlds[a].title, C().worlds[a].titleEn)]); });
      });
      U.$$('.dock-btn', root).forEach((b) => {
        b.onclick = () => {
          OM.sound.play('click');
          const g = b.dataset.go;
          if (g === 'daily') {
            if (dailyDone) { OM.ui.say([OM.L('Avui ja has fet el repte del dia. Demà n\'hi haurà un altre! Si t\'agrada, el pots tornar a fer.', 'You already did today\'s challenge. There will be a new one tomorrow! You can play it again if you want.')]); }
            const d = OM.dailyUnit();
            if (!d.sources.length) return;
            OM.ui.go('activity', { unit: d.unit, session: new OM.Session(d.unit, { kind: 'daily', sources: d.sources, length: 6 }) });
          } else OM.ui.go(g);
        };
      });
      if (rec) U.$('#rec', root).onclick = () => OM.ui.startUnit(rec.unit);
      if (U.$('#kswitch', root)) U.$('#kswitch', root).onclick = () => { OM.sound.play('click'); OM.ui.go('start'); };
      OM.chestUI.bind(root, 'home');
      OM.bonus.bindHome(root);
      const slot = U.$('#vslot', root);
      slot.onclick = (e) => { if (e.target.closest('#vwarn')) OM.parents.voiceHelp(); };
      // L'avís apareix o desapareix sol quan canvien les veus (p. ex. en tornar de la configuració de la tauleta).
      // Només es toca si canvia: mentre es baixa la veu «Ona» arriben molts avisos i es perdria el toc.
      let warn = voiceWarn();
      const onVoices = () => { const w = voiceWarn(); if (w !== warn) slot.innerHTML = warn = w; };
      OM.bus.on('voices', onVoices);
      if (U.$('#rwarn', root)) U.$('#rwarn', root).onclick = async () => { await OM.ui.modal({ parent: true, title: 'Recuperació de dades', html: '<p>' + U.esc(s.meta.recovered) + '</p><p>Podeu revisar les còpies al panell de pares → Còpies de seguretat.</p>' }); OM.store.change((st) => { st.meta.recovered = ''; }); OM.ui.go('home'); };
      const greet = OM.ui._greet;
      OM.ui._greet = false;
      const lines = greet
        ? (s.history.length === 0
          ? [OM.L('Hola, ' + n + '! Sóc ' + OM.petArt() + ', ' + OM.PG('la teva dragoneta', 'el teu dragonet') + '. Viatjarem junts per ' + worldList('ca', areas) + '. Tria un món!', 'Hi, ' + n + '! I am ' + OM.petName() + ', your little dragon. We will travel together through ' + worldList('en', areas) + '. Choose a world!')]
          : [OM.L('Hola de nou, ' + n + '! Quina alegria tornar-te a veure. On anem avui?', 'Hello again, ' + n + '! I am so happy to see you. Where are we going today?')])
        : [OM.L('On anem ara, ' + n + '?', 'Where do you want to go, ' + n + '?')];
      if (s.chest.pending > 0) lines.push(OM.L(s.chest.pending > 1 ? 'Tens ' + s.chest.pending + ' cofres sorpresa per obrir!' : 'Tens un cofre sorpresa per obrir!', s.chest.pending > 1 ? 'You have ' + s.chest.pending + ' surprise chests to open!' : 'You have a surprise chest to open!'));
      OM.ui.say(lines);
      // v2.12: si el drac ha crescut (p. ex. qui ja jugava abans de la 2.12), es celebra un cop.
      if (!OM.store.readOnly && OM.rewards.stage() > (s.inventory.pet.grown || 0)) {
        setTimeout(() => { if (OM.ui.currentName !== 'home' || U.$('#overlay.on')) return; const g = OM.chestUI.grew(); if (g > 0) OM.chestUI.celebrateGrow(g); }, 1200);
      }
      setTimeout(() => { const f = U.$('.world-card', root); if (f) f.focus({ preventScroll: true }); }, 60);
      return { destroy() { OM.bus.off('voices', onVoices); } };
    },
  };

  /* ---------- Mapa d'aventures de cada món ---------- */
  OM.screens.world = {
    area: (p) => p.area,
    render(root, p) {
      const area = p.area, w = C().worlds[area];
      const units = C().units(area);
      const next = C().nextUnit(area);
      OM.ui.setTitle(w.icon + ' ' + U.esc(w.title));
      const lv = OM.adaptive.areaLevel(area);
      const st = worldStats(area);
      const STEP = 146, TOP = 340;   // v2.29: abans 112; cada parada tapava el nom i les estrelles de l'anterior
      // v2.3: amb curs, espai extra entre regions perquè el rètol del curs no tapi cap parada.
      const GAP = 150, gcur = C().gradeIdx(area);
      let extra = 0;
      const pos = units.map((u, i) => { if (i > 0 && (gcur >= 0 ? units[i - 1].gi !== u.gi : w.path && units[i - 1].kind === 'gate')) extra += GAP; return { x: 50 + 30 * Math.sin(i * 0.78), y: TOP + i * STEP + extra }; });
      const H = TOP + units.length * STEP + extra + 80;
      let terr = 0;
      const pathD = pos.map((q, i) => (i ? 'S' + (q.x - 8 * Math.cos(i * 0.78)) + ' ' + (q.y - STEP / 2) + ' ' : 'M') + q.x + ' ' + q.y).join(' ');
      let html = '<div class="map ' + w.bg + '" style="height:' + H + 'px">' +
        '<div class="map-head"><h1>' + w.icon + ' ' + U.esc(w.title) + '</h1><span class="map-sub">' + U.esc(w.sub) + '</span>' +
        '<span class="map-stats">⭐ ' + st.stars + '/' + st.max + ' · Nivell ' + lv.toFixed(1).replace('.', ',') + '</span>' +
        '<div class="map-tools">' + (area === 'abac' ? '<button class="btn nav-item" id="abfree">🧮 ' + U.esc(OM.Lt('Àbac lliure', 'Free abacus')) + '</button>' : '') +
        '<button class="btn nav-item" id="wprac">🎯 ' + U.esc(OM.Lt('Practiquem', 'Practice')) + '</button>' +   // v2.22
        '</div></div>' +
        '<svg class="map-path" viewBox="0 0 100 ' + H + '" preserveAspectRatio="none"><path d="' + pathD + '" /></svg>';
      // Decoració
      for (let i = 0; i < units.length; i += 2) {
        const side = i % 4 === 0 ? 6 : 94;
        html += '<span class="map-deco" style="left:' + side + '%;top:' + (TOP + i * STEP + 30) + 'px">' + w.deco[(i / 2) % w.deco.length] + '</span>';
      }
      // v2.2: amb curs, una regió per curs (repàs del curs anterior, el curs de l'infant i, si cal, els reptes del següent).
      const gi = C().gradeIdx(area);
      const regionTxt = (u) => {
        const tag = u.gi < gi ? 'Repàs' : u.gi === gi ? 'El teu curs' : 'Reptes per a valents';
        return (C().REGIONS[area][u.gi] || w.icon + ' ' + w.title) + ' <small class="terr-g">' + tag + ' · ' + C().GRADE_NAME[u.g] + '</small>';
      };
      if (gi < 0) html += '<div class="terr" style="top:' + (TOP - 125) + 'px">' + TERRITORIES[area][0] + '</div>';
      else if (units.length) html += '<div class="terr' + (units[0].gi === gi ? ' cur' : '') + '" style="top:' + (TOP - 125) + 'px">' + regionTxt(units[0]) + '</div>';
      units.forEach((u, i) => {
        const pr = C().unitProgress(u), un = C().isUnlocked(u);
        const isNext = next && u.id === next.id && !pr.plays;
        html += '<button class="node nav-item k-' + u.kind + (un ? '' : ' locked') + (pr.plays ? ' done' : '') + (isNext ? ' next' : '') + '" data-u="' + u.id + '" style="left:' + pos[i].x + '%;top:' + pos[i].y + 'px" aria-label="' + U.esc(u.title) + (un ? '' : ' (tancat)') + '">' +
          '<span class="n-ic">' + (un ? u.icon : '🔒') + '</span>' +
          '<span class="n-tt">' + U.esc(u.kind === 'story' ? (C().story(u.story) || {}).title || u.title : u.kind === 'song' ? (C().song(u.song) || {}).title || u.title : u.kind === 'talk' ? (C().talk(u.talk) || {}).title || u.title : u.title) + '</span>' +
          '<span class="n-st">' + [1, 2, 3].map((k) => '<i class="' + (k <= pr.stars ? 'on' : '') + '">★</i>').join('') + '</span>' +
          (isNext ? '<span class="n-now">Ara!</span>' : '') + '</button>';
        if (gi < 0) { if (u.kind === 'gate' && i < units.length - 1) { terr++; html += '<div class="terr" style="top:' + (pos[i].y + (w.path ? 95 : STEP / 2 + 6)) + 'px">' + (TERRITORIES[area][terr] || '') + '</div>'; } }
        else if (i < units.length - 1 && units[i + 1].gi !== u.gi) html += '<div class="terr' + (units[i + 1].gi === gi ? ' cur' : '') + '" style="top:' + (pos[i].y + 95) + 'px">' + regionTxt(units[i + 1]) + '</div>';
      });
      html += '</div>';
      // v2.28: la prova de nivell queda sempre a la vista (el mapa baixa sol fins a la parada d'ara). Botó gros quan s'ofereix; si no, només el birret.
      const can = OM.practice.canPlace(area), offer = can && OM.practice.offerPlace(area), plName = U.esc(OM.Lt('Prova de nivell', 'Placement test'));
      if (can) html += '<button class="btn nav-item placebtn' + (offer ? ' offer' : '') + '" id="wplace" aria-label="' + plName + '" title="' + plName + '">🎓' + (offer ? ' ' + plName : '') + '</button>';
      root.innerHTML = html;
      if (area === 'abac') U.$('#abfree', root).onclick = () => { OM.sound.play('whoosh'); OM.ui.go('abacus'); };
      U.$('#wprac', root).onclick = () => { OM.sound.play('whoosh'); OM.ui.go('practice', { area }); };   // v2.22
      const pl = U.$('#wplace', root); if (pl) pl.onclick = () => { OM.sound.play('whoosh'); OM.practice.placement(area); };
      U.$$('.node', root).forEach((b) => {
        const u = C().unit(b.dataset.u);
        b.onclick = () => {
          if (!C().isUnlocked(u)) {
            b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake');
            OM.sound.play('oops');
            OM.ui.say([OM.L('Aquesta parada encara està tancada. Primer fes la parada anterior!', 'This stop is still locked. Do the stop before it first!')]);
            return;
          }
          OM.ui.startUnit(u);
        };
      });
      const fu = p.focus && C().unit(p.focus);   // v2.22: la pràctica i la prova de nivell no són parades del mapa
      const focusId = fu && !(C().unitProgress(fu).plays && next) ? fu.id : next && next.id;
      const fEl = focusId && U.$('.node[data-u="' + focusId + '"]', root);
      setTimeout(() => { if (fEl) { fEl.scrollIntoView({ block: 'center', behavior: 'smooth' }); fEl.focus({ preventScroll: true }); } }, 120);
      const intro = st.done === 0 ? OM.G('Benvinguda', 'Benvingut') + ' al ' + w.title.replace(/^El /, '') + '! Toca la parada brillant per començar.' : (next ? 'Continuem l\'aventura! La parada brillant és la següent.' : 'Has arribat al final del mapa! Pots repetir qualsevol parada.');
      const enMode = OM.isEn() || (area === 'en' && OM.enLang.mode() === 'en');
      const introEn = st.done === 0 ? 'Welcome to ' + w.titleEn.replace(/^The /, 'the ') + '! Click the shiny stop to start.' : (next ? 'Let\'s keep going! The shiny stop is next.' : 'You reached the end of the map! You can play any stop again.');
      const say = [enMode ? { text: introEn, lang: 'en' } : { text: intro, lang: 'ca' }];
      if (offer) say.push(enMode ? { text: 'If you already know a lot, click the graduation cap and take a little test!', lang: 'en' } : { text: 'Si ja en saps molt, toca el botó del birret i fem una prova!', lang: 'ca' });
      OM.ui.say(say);
      return {};
    },
  };

  /* ---------- Descans quan s'arriba al temps màxim diari ---------- */
  OM.screens.rest = {
    render(root) {
      const n = OM.store.name;
      root.innerHTML = '<div class="rest"><div class="rest-moon">🌙</div><h1>Hora de descansar, ' + U.esc(n) + '!</h1>' +
        '<p>Avui has après moltíssim. ' + U.esc(OM.PetArt()) + ' també està ' + OM.PG('cansada', 'cansat') + ' i vol fer una becaina.</p>' +
        '<div class="rest-ideas"><span>🎨 Dibuixar</span><span>📖 Llegir un conte amb la família</span><span>🌳 Jugar a fora</span></div>' +
        '<button class="btn nav-item" id="unlock">🔒 Pares: continuar</button></div>';
      OM.ui.say([OM.L('Hora de descansar, ' + n + '! Avui has après moltíssim. Demà continuarem l\'aventura.', 'Time to rest, ' + n + '! You learned so much today. We will continue the adventure tomorrow.')]);
      U.$('#unlock', root).onclick = async () => { if (await OM.parents.askPin()) { OM.ui._limitUnlocked = true; OM.ui.go('home'); } };
      return {};
    },
  };
})();
