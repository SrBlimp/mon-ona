/* Panell per als pares: menú, configuració, compte i infants, veus, còpies de seguretat i privacitat.
 * El progrés de l'infant és a parents-progress.js i l'administració, a admin.js (v2.30).
 * El PIN és una barrera infantil, no un mecanisme de seguretat. */
(function () {
  'use strict';
  const OM = window.OM;
  const U = OM.util;
  const C = () => OM.curriculum;
  const AREAS = OM.curriculum.AREAS;
  const V = OM.parentsView, { NAME, gradeOptions, gradeName, kpi, busy, ask, chips, norm, ago, offerText, buildCSV } = V;
  /* ---------- Accés amb PIN ---------- */
  async function askPin() {
    const st = OM.store.state.settings;
    const a = U.rand(3, 9), b = U.rand(2, 9);
    const account = OM.cloud.configured && OM.cloud.signedIn;
    const ok = await OM.ui.modal({
      title: '🔒 Zona per als pares', cls: 'pin',
      html: '<p>Introduïu el PIN per entrar.</p><input id="pin-in" class="pin-input" type="password" inputmode="numeric" maxlength="8" autocomplete="off" aria-label="PIN">' +
        (!st.pinChanged ? '<p class="muted">PIN inicial: <b>1234</b>. Canvieu-lo a Configuració.</p>' : '') +
        // v2.26: amb compte, el PIN es recupera amb la contrasenya (un infant de 3r ja sap multiplicar).
        (account ? '' : '<p class="muted small">Si no recordeu el PIN, resoleu: ' + a + ' × ' + b + ' = <input id="pin-math" class="pin-math" inputmode="numeric" maxlength="3" aria-label="Resultat"></p>'),
      buttons: [{ label: 'Cancel·lar', value: false }].concat(account ? [{ label: 'No recordo el PIN', value: 'forgot' }] : [], { label: 'Entrar', value: 'try', cls: 'primary' }), cancelValue: false,
    });
    if (!ok) return false;
    if (ok === 'forgot') return recoverPin();
    return checkPin(null, a * b);
  }
  /** v2.26: PIN oblidat: es demana la contrasenya del compte i se'n posa un de nou. */
  async function recoverPin() {
    const C = OM.cloud, email = C.user.email;   // si la sessió es tanca mentrestant, C.user desapareix
    let err = '';
    for (;;) {
      const ok = await OM.ui.modal({
        title: '🔑 PIN oblidat', cls: 'pin',
        html: '<p>Escriviu la contrasenya del compte <b>' + U.esc(email) + '</b> i un PIN nou.</p>' +
          '<label class="pin-lab">Contrasenya <input id="rp-pass" type="password" autocomplete="new-password"></label>' +
          '<label class="pin-lab">PIN nou (de 4 a 8 xifres) <input id="rp-pin" type="password" inputmode="numeric" maxlength="8" autocomplete="off"></label>' +
          '<p class="pin-err" role="alert">' + U.esc(err) + '</p>',
        buttons: [{ label: 'Cancel·lar', value: false }, { label: 'Desar i entrar', value: true, cls: 'primary' }], cancelValue: false,
      });
      if (!ok) return false;
      const v = OM.ui.modalValues, pin = v['rp-pin'].replace(/\D/g, '');
      if (pin.length < 4) { err = 'El PIN ha de tenir com a mínim 4 xifres.'; continue; }
      try { await C.checkPassword(email, v['rp-pass']); } catch (ex) {
        if (C.blocked) { OM.ui.toast(ex.message, 4500); OM.ui.go('start'); return false; }
        err = ex.message; continue;
      }
      OM.store.change((s) => { s.settings.pin = pin; s.settings.pinChanged = true; }, { now: true });
      OM.ui.toast('PIN canviat ✔');
      return true;
    }
  }
  function checkPin(_, prod) {
    const st = OM.store.state.settings;
    const v = OM.ui.modalValues || {};
    const pin = v['pin-in'] || '', m = v['pin-math'] || '';
    if (pin === st.pin || (m && +m === prod)) return true;
    OM.ui.toast('PIN incorrecte');
    return false;
  }

  /* ---------- Ajuda per configurar les veus (v2.25: iPad i iPhone, Android, Mac i Windows) ----------
   * Els noms dels menús surten en català i, entre parèntesis, en castellà: moltes tauletes hi estan configurades. */
  const mn = (ca, es) => '<b>' + ca + '</b> <span class="muted">(' + es + ')</span>';
  const VOICE_HELP = {
    ios: {
      name: 'iPad i iPhone',
      steps: [
        'Obriu ' + mn('Configuració', 'Ajustes') + ' → ' + mn('Accessibilitat', 'Accesibilidad') + ' → ' + mn('Lectura i veu', 'Lectura y voz') + '. Abans de l\'iOS 26 aquest menú es diu ' + mn('Contingut parlat', 'Contenido leído') + '.',
        'Toqueu ' + mn('Veus', 'Voces') + ' → ' + mn('Català', 'Catalán') + ' i baixeu <b>Montse</b>.',
        'Torneu a ' + mn('Veus', 'Voces') + ' → ' + mn('Anglès', 'Inglés') + ' i baixeu una veu dels <b>Estats Units</b>, per exemple <b>Samantha</b>. Eviteu les del Regne Unit.',
        'Torneu aquí i premeu <b>Provar</b>. Si la veu encara no hi surt, tanqueu del tot el navegador (o l\'app) i torneu-lo a obrir.',
      ],
      notes: ['L\'iPad ja acostuma a portar <b>Montse</b> i <b>Samantha</b>: si aquí dalt surten amb ✅, no cal fer res més.', 'Safari i Chrome fan servir les mateixes veus: les de l\'iPad.', 'Si una veu «millorada» no surt a la llista, baixeu també la normal: el navegador no sempre ensenya totes les veus.'],
    },
    android: {
      name: 'Tauleta o mòbil Android',
      steps: [
        'Instal·leu o actualitzeu l\'aplicació gratuïta ' + mn('Reconeixement i síntesi de parla de Google', 'Reconocimiento y síntesis de voz de Google') + ' (a la botiga pot sortir com a «Speech Recognition &amp; Synthesis»): <a href="https://play.google.com/store/apps/details?id=com.google.android.tts" target="_blank" rel="noopener noreferrer">obrir-la a Google Play</a>. Moltes tauletes ja la porten.',
        'Obriu la configuració de la tauleta i, a la lupa 🔍, busqueu ' + mn('text a parla', 'texto a voz') + '. S\'obrirà ' + mn('Sortida de text a parla', 'Salida de conversión de texto a voz') + '.',
        'A ' + mn('Motor preferent', 'Motor preferido') + ' trieu el de <b>Google</b>. Les tauletes Samsung en porten un de propi que pot no tenir català.',
        'Toqueu la rodeta ⚙️ del costat del motor → ' + mn('Instal·la dades de veu', 'Instalar datos de voz') + ' i baixeu ' + mn('català (Espanya)', 'catalán (España)') + ' i ' + mn('anglès (Estats Units)', 'inglés (Estados Unidos)') + '.',
        'Tanqueu del tot el navegador (o l\'app), torneu-lo a obrir i premeu <b>Provar</b> aquí mateix.',
      ],
      notes: ['A Android una llengua pot sortir amb ✅ encara que no s\'hagi baixat. L\'única manera segura de saber si funciona és <b>provar-la</b>, si pot ser també sense wifi.', 'Us recomanem Google Chrome. Les tauletes sense Google Play (per exemple, Amazon Fire) poden no tenir cap veu catalana.'],
    },
    mac: {
      name: 'Mac',
      steps: [
        'Obriu ' + mn('Configuració del Sistema', 'Ajustes del Sistema') + ' → ' + mn('Accessibilitat', 'Accesibilidad') + ' → ' + mn('Lectura i veu', 'Lectura y voz') + '. En versions anteriors de macOS aquest menú es diu ' + mn('Contingut parlat', 'Contenido leído') + '.',
        'A <b>Veu del sistema</b>, trieu ' + mn('Gestiona les veus…', 'Gestionar voces…') + '.',
        'Busqueu <b>Català</b> i baixeu <b>Montse</b> (si hi és, la versió «millorada»).',
        'Busqueu <b>Anglès (Estats Units)</b> i baixeu, per exemple, <b>Samantha</b> o <b>Ava (millorada)</b>. Eviteu les veus del Regne Unit.',
        'Tanqueu i torneu a obrir el navegador.',
      ],
      notes: ['A Chrome per a Mac apareixen les veus del sistema i algunes de Google; Safari utilitza les veus del sistema.'],
    },
    windows: {
      name: 'Windows',
      steps: [
        'Obriu la <b>Configuració</b> de Windows → <b>Hora i idioma</b> → <b>Veu</b>.',
        'A l\'apartat de veus, afegiu <b>Català</b> i <b>Anglès (Estats Units)</b>.',
        'Tanqueu i torneu a obrir el navegador.',
      ],
      notes: [],
    },
  };
  const testCa = () => OM.speech.ca('Hola, ' + OM.store.name + '! Avui aprendrem lletres, números i paraules noves.');
  const testEn = () => OM.speech.en('Hello, ' + OM.store.name + '! Let\'s play with colors, animals and trucks.');

  /** Estat d'una veu, per als pares: trobada, trobada però que no funciona, o no trobada. */
  function voiceStatus(vs, lang) {
    if (vs[lang]) return '✅ ' + U.esc(vs[lang + 'Name']);
    return OM.speech.failed[lang] ? '⚠️ La veu surt a la llista però no funciona: cal baixar-la' : '❌ No s\'ha trobat cap veu';
  }

  function voiceHelp() {
    OM.speech.refresh();
    const own = OM.platform();
    let onVoices = null;
    return OM.ui.modal({
      parent: true,
      title: '🗣️ Veus de l\'aplicació', cls: 'wide',
      html: '<p class="vh-row"><span data-vs="ca"></span><button class="btn" data-test="ca">▶ Provar el català</button></p>' +
        '<p class="vh-row"><span data-vs="en"></span><button class="btn" data-test="en">▶ Provar l\'anglès</button></p>' +
        (OM.speech.supported ? '' : '<p class="warnbox">Aquest navegador no ofereix síntesi de veu. Feu servir Safari (iPad, iPhone, Mac) o Google Chrome (Android, Mac, Windows).</p>') +
        (OM.onaVoice.supported ? '<p>💡 <b>El més fàcil per al català:</b> baixeu la veu pròpia de l\'aplicació, «Ona», a <b>Pares → Veus</b>. L\'anglès fa servir sempre la veu del dispositiu.</p>' : '') +
        '<p>Les veus del dispositiu són gratuïtes, s\'instal·len un sol cop i després funcionen sense Internet. Quan en falta una, l\'aplicació <b>no</b> la substitueix per una altra llengua: mostra el text a la bombolla de la mascota.</p>' +
        '<h3>Com instal·lar-les</h3><div class="vh-tabs">' + Object.keys(VOICE_HELP).map((k) => '<button class="btn sm" data-plat="' + k + '">' + VOICE_HELP[k].name + '</button>').join('') + '</div><div class="vh-steps"></div>' +
        '<p class="muted"><b>No se sent res?</b> Apugeu el volum amb els botons del dispositiu, traieu el mode silenciós i comproveu el volum a Pares → Configuració.</p>',
      onOpen: (ov) => {
        onVoices = () => {
          const vs = OM.speech.status();
          U.$('[data-vs="ca"]', ov).innerHTML = '<b>Català:</b> ' + voiceStatus(vs, 'ca');
          U.$('[data-vs="en"]', ov).innerHTML = '<b>Anglès americà:</b> ' + voiceStatus(vs, 'en');
        };
        const show = (plat) => {
          const p = VOICE_HELP[plat];
          U.$$('[data-plat]', ov).forEach((b) => { const on = b.dataset.plat === plat; b.classList.toggle('primary', on); b.setAttribute('aria-pressed', String(on)); });
          U.$('.vh-steps', ov).innerHTML = '<ol>' + p.steps.map((x) => '<li>' + x + '</li>').join('') + '</ol>' + p.notes.map((x) => '<p class="muted">ℹ️ ' + x + '</p>').join('');
        };
        U.$$('[data-plat]', ov).forEach((b) => { b.onclick = () => show(b.dataset.plat); });
        U.$('[data-test="ca"]', ov).onclick = testCa;
        U.$('[data-test="en"]', ov).onclick = testEn;
        OM.bus.on('voices', onVoices);
        onVoices(); show(VOICE_HELP[own] ? own : 'windows');
      },
    }).then((r) => { OM.bus.off('voices', onVoices); OM.speech.cancel(); return r; });
  }

  /** Després d'iniciar sessió: proposa pujar el progrés local si no està vinculat a cap infant del compte. */
  async function afterLogin() {
    const C = OM.cloud, s = OM.store.state;
    if (C.linkedChildId()) { await C.syncActive(); return; }
    const hasLocal = s.history.length > 0 || s.profile.nameSet;
    if (hasLocal && !C.foreignLink()) {
      const same = C.children.find((c) => c.name.toLowerCase() === String(s.profile.name).toLowerCase());
      const choice = await OM.ui.modal({ title: '☁️ Progrés d\'aquest dispositiu', html: '<p>En aquest dispositiu hi ha el progrés de <b>' + U.esc(s.profile.name) + '</b> (' + s.history.length + ' activitats, ' + s.wallet.stars + ' estrelles).</p><p>Voleu pujar-lo al núvol com un infant nou del compte?</p>' + (same ? '<p class="warnbox">Al compte ja hi ha un infant que es diu ' + U.esc(same.name) + '. Si és el mateix infant, trieu «No» i després el seu nom: es farà servir la versió més recent.</p>' : ''), parent: true, buttons: [{ label: 'No', value: false }, { label: '☁️ Sí, pujar-lo', value: true, cls: 'primary' }], cancelValue: false });
      if (choice) { await C.uploadLocalAsNew(); OM.ui.toast('Progrés pujat al núvol ✔'); }
    }
  }

  /* ---------- Panell ---------- */
  let viewFrom = null;   // v2.30: mentre es consulta un infant, d'on es venia i qui és (si és del compte)
  let setG = 'kid', setQ = '';   // grup obert de la Configuració i text cercat (es mantenen si un canvi la redibuixa)
  OM.screens.parents = {
    noMascot: true,
    render(root, p) {
      if (!p.ok) {
        root.innerHTML = '<div class="parents-lock"><p>🔒</p></div>';
        askPin().then((ok) => { if (ok) OM.ui.go('parents', { ok: true, tab: p.tab }); else OM.ui.go('home'); });
        return {};
      }
      let tab = p.tab || 'summary'; setQ = '';
      OM.ui.setTitle('👪 Panell per als pares');
      const viewing = OM.store.readOnly, cl = OM.cloud;
      if (!viewing) viewFrom = null;
      const manages = !viewing && cl.configured && cl.signedIn && !cl.expired && (cl.isAdmin || cl.isManager);
      // v2.30: el menú, per grups. L'administració té pestanya pròpia.
      const GROUPS = [['Progrés', [['summary', '📊 Resum'], ['concepts', '🧠 Conceptes'], ['stops', '🧭 Parades'], ['history', '🗓️ Historial']]]].concat(viewing ? [] : [
        ['Ajustos', [['settings', '⚙️ Configuració'], ['goals', '🎯 Premis'], ['voices', '🗣️ Veus']]],
        ['Família', [['account', '☁️ Compte i infants'], ['backup', '💾 Còpies de seguretat'], ['about', 'ℹ️ Privacitat']]],
      ], manages ? [['Administració', [['admin', '🛡️ Administració']]]] : []);
      const TABS = GROUPS.flatMap(([, l]) => l);
      if (!TABS.some(([k]) => k === tab)) tab = viewing || tab !== 'admin' ? 'summary' : 'account';
      let offCloud = null;
      /** Obre el progrés d'un infant només per mirar-lo; en sortir es torna a la pestanya d'on es venia. */
      const view = (state, label, id) => { viewFrom = { tab: viewing && viewFrom ? viewFrom.tab : tab, id: id || '' }; V.reset(); OM.store.view(state, label); OM.ui.go('parents', { ok: true, tab: 'summary' }); };
      const endView = (to) => { const back = to || (viewFrom && viewFrom.tab) || 'account'; OM.store.endView(); V.reset(); OM.ui.go('parents', { ok: true, tab: back }); };
      let asked = 0;
      const viewChild = async (id) => {
        const kid = cl.children.find((c) => c.id === id), here = root.firstElementChild, my = ++asked, st = await cl.fetchForView(id);
        if (!here.isConnected || my !== asked) return;   // mentre es baixava s'ha anat a una altra pestanya, al joc o a un altre infant
        if (!st) throw new Error('Aquest infant encara no té progrés al núvol.');
        view(st, kid.name, id);
      };
      /** Els infants del compte, per passar d'un a l'altre des de qualsevol pestanya de progrés. */
      function kidBar() {
        const kids = cl.configured && cl.signedIn ? cl.children : [], linked = cl.linkedChildId(), cur = viewing ? viewFrom && viewFrom.id : linked;
        if (kids.length < 2 || !kids.some((c) => c.id === cur) || !GROUPS[0][1].some(([k]) => k === tab)) return '';
        return chips('kid', kids.map((c) => [c.id, (c.gender === 'm' ? '👦 ' : '👧 ') + U.esc(c.name)]), cur);
      }
      function draw() {
        const btn = ([k, l]) => '<button class="ptab ' + (k === tab ? 'on' : '') + '" data-t="' + k + '"' + (k === tab ? ' aria-current="page"' : '') + '>' + l + '</button>';
        root.innerHTML = '<div class="parents"><nav class="ptabs" aria-label="Panell per als pares"><button class="pt-cur" aria-expanded="false"><span>' + TABS.find(([k]) => k === tab)[1] + '</span><span>☰ Menú</span></button><div class="pt-list">' +
          GROUPS.map(([g, l]) => '<div class="pt-g">' + (l.length > 1 ? '<h4>' + g + '</h4>' : '') + l.map(btn).join('') + '</div>').join('') + '</div>' +
          (viewing ? '<button class="ptab exit" data-t="endview">↩ Sortir de la consulta</button>' : '<button class="ptab exit" data-t="exit">↩ Tornar al joc</button>') + '</nav><section class="pbody"></section></div>';
        const nav = U.$('.ptabs', root), cur = U.$('.pt-cur', nav);
        cur.onclick = () => cur.setAttribute('aria-expanded', String(nav.classList.toggle('open')));
        U.$$('.ptab', root).forEach((b) => { b.onclick = () => {
          if (b.dataset.t === 'exit') return OM.ui.go('home');
          if (b.dataset.t === 'endview') return endView();
          go(b.dataset.t);
        }; });
        const body = U.$('.pbody', root);
        // En triar un filtre es redibuixa la llista: el focus torna al mateix botó.
        root.firstElementChild.addEventListener('click', (e) => {
          const c = e.target.closest('.pchip'); if (!c) return;
          const k = Object.keys(c.dataset)[0], v = c.dataset[k];
          setTimeout(() => { if (document.activeElement === document.body) { const n = U.$$('.pchip', root).find((x) => x.dataset[k] === v); if (n) n.focus({ preventScroll: true }); } }, 0);
        });
        if (offCloud) { offCloud(); offCloud = null; }
        const ctx = { promoBox, bindPromo, go, view };
        ({ summary: V.summary, concepts: V.concepts, stops: V.stops, history: V.history, settings, goals: OM.bonus.parentsGoals, account, voices, backup, about, admin: OM.admin.render })[tab](body, ctx);
        const bar = document.createElement('div');   // fora de `body`: les pestanyes que es redibuixen soles no l'esborren
        bar.className = 'pkids';
        bar.innerHTML = kidBar() + (viewing ? '<p class="viewbanner">👀 Consulta (només lectura): <b>' + U.esc(OM.store.viewLabel) + '</b></p>' : '');
        body.before(bar);
        U.$$('[data-kid]', bar).forEach((x) => { x.onclick = () => {
          if (x.classList.contains('on')) return;
          if (x.dataset.kid === cl.linkedChildId()) endView(tab); else busy(x, () => viewChild(x.dataset.kid));
        }; });
      }
      function go(t) {
        tab = t; setQ = ''; draw(); window.scrollTo(0, 0);
        const on = U.$('.ptab.on', root), f = on && on.offsetParent ? on : U.$('.pt-cur', root);   // amb teclat, no es torna a començar des de dalt
        if (f) f.focus({ preventScroll: true });
      }

      /* v2.28: propostes de curs dels mons on s'ha superat tota la prova de nivell */
      const promoBox = () => AREAS.filter((a) => OM.practice.promo(a)).map((a) => {
        const g = C().GRADE_NAME[OM.practice.promo(a)];
        return '<div class="warnbox promo"><p>🎓 ' + U.esc(U.cap(OM.artName())) + ' ha superat tota la prova de nivell de <b>' + C().GRADE_NAME[C().gradeOf(a)] + '</b> a ' + C().worlds[a].icon + ' <b>' + NAME[a] + '</b>. Hi pot fer ' + g + ' només en aquest món. El que ja ha jugat no es perd, i es pot tornar a canviar a Configuració.</p>' +
          (OM.store.readOnly ? '' : '<button class="btn sm primary" data-promo="' + a + '">Passar a ' + g + '</button> <button class="btn sm" data-promono="' + a + '">Ara no</button>') + '</div>';
      }).join('');
      let promoT = 0;   // en respondre'n una, la següent puja al seu lloc: un doble clic no l'ha de respondre també (ni prémer «Tornar tots els mons al principi»)
      const bindPromo = (b) => {
        const answer = (area, yes) => {
          if (Date.now() - promoT < 700) return;
          promoT = Date.now();
          OM.practice.promote(area, yes); OM.ui.toast('✅ Desat'); draw();
        };
        U.$$('[data-promo]', b).forEach((x) => { x.onclick = () => answer(x.dataset.promo, true); });
        U.$$('[data-promono]', b).forEach((x) => { x.onclick = () => answer(x.dataset.promono, false); });
      };

      /** El que es pot buscar a Configuració i és en una altra pestanya. */
      const ELSE = [['account', 'contrasenya correu compte sessio dispositiu dispositius infant infants afegir esborrar sincronitzar nuvol'], ['goals', 'premi premis objectiu objectius'], ['voices', 'veu veus'],
        ['backup', 'copia copies exportar importar restaurar restablir csv'], ['about', 'privacitat dades'], ['admin', 'administracio administrador familia families']];
      function settings(b) {
        if (p.group) { setG = p.group; p.group = ''; }
        const ahead = AREAS.filter((a) => OM.practice.fromGroup(a) > 0 || C().startsAbove(a));   // mons que comencen més endavant, o amb tot el curs obert
        const st = OM.store.state.settings;
        b.innerHTML = '<h2>Configuració</h2><p class="muted">Ajustos ' + U.esc(OM.deName()) + '. Es desen sols en canviar-los.</p><div class="pbar">' +
          chips('sg', [['kid', '👧 Infant i curs'], ['play', '🎮 Joc'], ['pet', '🐲 Drac i àlbum'], ['sound', '🔊 So i idioma'], ['pin', '🔒 PIN i privacitat'], ['all', 'Tot']], setG) +
          '<input type="search" class="psearch" id="s-q" placeholder="🔎 Cercar un ajust" aria-label="Cercar un ajust" value="' + U.esc(setQ) + '"></div><form class="pform" onsubmit="return false">' +
          '<div class="sg" data-g="kid">' +
          '<fieldset><legend>Perfil</legend><label>Nom <input id="s-name" maxlength="30" value="' + U.esc(OM.store.state.profile.name) + '"></label>' +
          '<label>És <select id="s-gender"><option value="f"' + (OM.store.state.profile.gender !== 'm' ? ' selected' : '') + '>una nena</option><option value="m"' + (OM.store.state.profile.gender === 'm' ? ' selected' : '') + '>un nen</option></select></label>' +
          '<p class="muted small">' + U.esc(OM.PetArt()) + ' ho fa servir per dir, per exemple, «exploradora» o «explorador».</p></fieldset>' +
          '<fieldset><legend>Curs</legend><label>Curs que fa ' + U.esc(OM.artName()) + ' <select id="s-grade">' + gradeOptions(OM.store.state.profile.grade, OM.store.state.profile.grade ? null : ['', 'Sense triar']) + '</select></label>' +
          chk('s-next', 'Mostrar també les parades del curs següent («Reptes per a valents»)', st.showNext) +
          '<p class="muted small">El curs decideix quins mons i quines parades surten al mapa: les del curs i, per repassar, les del curs anterior. El progrés no es perd mai: les parades fetes d\'altres cursos es conserven i tornen a sortir quan toquen. A «Curs de cada món», aquí sota, es pot posar un curs diferent per a un món.</p>' +
          chk('s-abac', 'Mostrar el món de l\'àbac també a I3 i I4', st.showAbac) +
          chk('s-abwood', 'Àbac amb aspecte clàssic (marc negre i boles taronja, com un àbac de debò)', st.abacLook === 'wood') +
          '<label>El camí de l\'àbac comença a <select id="s-abfrom">' + OM.practice.groups('abac').map((x) => '<option value="' + x.i + '"' + (x.i === OM.practice.fromGroup('abac') ? ' selected' : '') + '>' + (x.i ? 'l\'etapa ' + x.no + ': ' + U.esc(x.name) : 'el principi') + '</option>').join('') + '</select></label>' +
          '<p class="muted small">Qui ja sap fer servir l\'àbac pot començar més endavant. Les parades d\'abans queden obertes; no es marca res com a jugat.</p>' +
          '<p class="muted small">El món de l\'àbac surt sempre d\'I5 a 6è i té un camí propi: tothom comença per la primera etapa, faci el curs que faci.</p></fieldset>' +
          '<fieldset><legend>Curs de cada món</legend><p class="muted small">Cada món segueix el curs general. Si un món li costa o li va massa fàcil, trieu-hi un altre curs. Si hi va avançat, tornarà a seguir el curs general quan aquest l\'atrapi. Dins de cada curs, la dificultat dels exercicis s\'adapta sola.</p>' +
          '<div class="gmons">' + AREAS.filter((a) => !C().worlds[a].path).map((a) => '<label>' + C().worlds[a].icon + ' ' + NAME[a] + ' <select data-agrade="' + a + '">' + gradeOptions((st.areaGrade || {})[a] || '', ['', 'Com el curs general' + (OM.store.state.profile.grade ? ' (' + C().GRADE_NAME[OM.store.state.profile.grade] + ')' : '')]) + '</select></label>').join('') + '</div></fieldset>' +
          '<fieldset><legend>Prova de nivell</legend>' + promoBox() +
          '<p class="muted small">Al mapa de cada món, el botó 🎓 fa una prova de nivell: un cop al dia, mentre quedin temes del curs per començar. No hi és si aquell món té poques lliçons d\'aquest curs, si ja el té tot obert o si hi ha una proposta per respondre. Si surt bé, el camí comença més endavant. A cada tema es perdona un error o una pista. Si se supera tota i aquell món té curs següent, aquí es proposa passar-hi. ' +
          (ahead.length ? 'Ara comencen més endavant: <b>' + ahead.map((a) => NAME[a]).join(', ') + '</b>. <button class="btn sm" id="s-startreset">↺ Tornar tots els mons al principi</button>' : 'Ara tots els mons comencen pel principi.') + '</p></fieldset>' +
          '</div>' +
          '<div class="sg" data-g="play">' +
          '<fieldset><legend>Temps de joc</legend><label>Temps màxim diari <select id="s-max">' + [0, 10, 15, 20, 30, 45, 60, 90].map((m) => '<option value="' + m + '"' + (st.maxDailyMinutes === m ? ' selected' : '') + '>' + (m ? m + ' minuts' : 'Sense límit') + '</option>').join('') + '</select></label><p class="muted small">En arribar al límit, quan acabi l\'activitat en curs, ' + U.esc(OM.petArt()) + ' proposa descansar.</p></fieldset>' +
          '<fieldset><legend>Respondre</legend>' + chk('s-confirm', 'Confirmar cada resposta amb el botó ✔', st.confirmTap !== false) +
          '<p class="muted small">Tocar una resposta la tria (i la diu en veu alta, si això no dona la solució) i ✔ la dona per bona: un toc sense voler no compta com a error. Si es desactiva, les preguntes es responen amb un sol toc.</p></fieldset>' +
          '<fieldset><legend>Tipus de lletra</legend><label>Lletra <select id="s-case">' +
          [['auto', 'Automàtic: lletra de pal fins a superar la parada «Majúscules i minúscules»'], ['upper', 'Lletra de pal (MAJÚSCULES)'], ['lower', 'Majúscules i minúscules']].map(([v, l]) => '<option value="' + v + '"' + (st.letterCase === v ? ' selected' : '') + '>' + l + '</option>').join('') + '</select></label>' +
          '<p class="muted small">S\'aplica a tot el que veu l\'infant: botons, menús, la bombolla ' + U.esc(OM.dePet()) + ', exercicis, contes i paraules en anglès. Aquest panell no canvia. Els exercicis que ensenyen les minúscules les continuen mostrant.</p></fieldset>' +
          '<fieldset><legend>Mapa</legend>' + chk('s-unlock', 'Desbloquejar totes les parades del mapa', st.unlockAll) + '</fieldset>' +
          '<fieldset><legend>Activitats actives</legend><p class="muted small">Desmarqueu les parades que no vulgueu que apareguin al mapa.</p>' +
          AREAS.map((a) => '<details><summary>' + C().worlds[a].icon + ' ' + NAME[a] + '</summary><div class="unitlist">' + C().worlds[a].units.slice().sort((x, y) => x.gi - y.gi || x.index - y.index).map((u) => '<label class="ul"><input type="checkbox" data-unit="' + u.id + '"' + (st.disabled.includes(u.id) ? '' : ' checked') + '> ' + (C().worlds[a].path ? '' : '<small class="ul-g">' + gradeName(u.g) + '</small> ') + u.icon + ' ' + U.esc(u.title) + (u.kind !== 'lesson' ? ' <small>(' + u.kind + ')</small>' : '') + '</label>').join('') + '</div></details>').join('') + '</fieldset>' +
          '</div>' +
          '<div class="sg" data-g="pet">' +
          '<fieldset><legend>El drac</legend><label>Nom del drac <input id="s-petname" maxlength="20" value="' + U.esc(OM.petName()) + '"></label>' +
          '<label>És <select id="s-petgender"><option value="m"' + (!OM.pet().fem ? ' selected' : '') + '>un drac (en ' + U.esc(OM.petName()) + ')</option><option value="f"' + (OM.pet().fem ? ' selected' : '') + '>una dragona (la ' + U.esc(OM.petName()) + ')</option></select></label>' +
          '<p class="muted small">El nom surt a la pantalla del drac, a la botiga i en el que diu. Si el nom comença per vocal es diu «l\'…».</p></fieldset>' +
          OM.albumArt.parentsFieldset() +   // v2.14: tema de l'àlbum, equip i carta especial
          '</div>' +
          '<div class="sg" data-g="sound">' +
          '<fieldset><legend>Idioma ' + U.esc(OM.dePet()) + '</legend>' +
          '<label>' + U.esc(OM.PetArt()) + ' parla en <select id="s-fumetlang"><option value="ca"' + (st.fumetLang !== 'en' ? ' selected' : '') + '>Català</option><option value="en"' + (st.fumetLang === 'en' ? ' selected' : '') + '>Anglès americà (English)</option></select></label>' +
          '<label>Al món de l\'anglès <select id="s-eninstr"' + (st.fumetLang === 'en' ? ' disabled' : '') + '>' + [['auto', 'Automàtic: més anglès a mesura que avança (recomanat)'], ['ca', 'Sempre en català'], ['en', 'Sempre en anglès (les pistes, en català)']].map(([v, l]) => '<option value="' + v + '"' + (st.enInstr === v ? ' selected' : '') + '>' + l + '</option>').join('') + '</select></label>' +
          '<p class="muted small">L\'idioma ' + U.esc(OM.dePet()) + ' canvia les instruccions, pistes, felicitacions i missatges de tota l\'aplicació (lletres, números, anglès, botiga i jocs). El que s\'aprèn no canvia: les lletres, paraules i contes de lectura continuen en català, i el vocabulari d\'anglès, en anglès. Els menús i aquest panell es mantenen en català. Quan parla en anglès, el món de l\'anglès també és sempre en anglès.</p>' +
          '<button class="btn sm" id="s-lang-test" type="button">▶ Escoltar un exemple</button></fieldset>' +
          '<fieldset><legend>So</legend>' + chk('s-sfx', 'Efectes sonors', st.sfx) + chk('s-music', 'Música ambiental', st.music) + chk('s-auto', 'Llegir les instruccions automàticament', st.autoInstructions) +
          range('s-vol', 'Volum', st.volume, 0, 1, 0.05) + range('s-rca', 'Velocitat de la veu catalana', st.rateCa, 0.6, 1.3, 0.02) + range('s-ren', 'Velocitat de la veu anglesa', st.rateEn, 0.6, 1.3, 0.02) + '</fieldset>' +
          '<fieldset><legend>Reconeixement de veu (opcional)</legend>' + chk('s-sr', 'Activar el micròfon a «Escolta i repeteix»', st.speechRecognition) +
          '<p class="muted small">' + (OM.listen.supported ? 'Disponible en aquest navegador.' : 'Aquest navegador no ofereix reconeixement de veu.') + ' Atenció: a Chrome l\'àudio s\'envia als servidors de Google per transcriure\'l, i a Safari als d\'Apple. L\'aplicació no grava ni desa la veu, i el resultat <b>no</b> és una avaluació fiable de la pronunciació.</p></fieldset>' +
          '</div>' +
          '<div class="sg" data-g="pin">' +
          '<fieldset><legend>PIN dels pares</legend><label>PIN nou (4-8 xifres) <input id="s-pin" inputmode="numeric" maxlength="8" placeholder="••••"></label><button class="btn" id="s-pin-save">Desar PIN</button></fieldset>' +
          '<fieldset><legend>Compartir l\'informe</legend>' + chk('s-share', 'Compartir l\'informe per parades amb qui ha creat aquest compte', st.shareProgress) +
          '<p class="muted small">Només les dades de joc de cada parada (partides, encerts, pistes, errors i temps), per millorar l\'aplicació. Ni la configuració, ni la casa, ni res més. Es pot desactivar quan es vulgui.</p></fieldset>' +
          '</div>' +
          '</form><p class="muted cbox hidden" id="s-none">No s\'ha trobat cap ajust.</p>';
        // Enter en un camp desa aquell camp i prou. Sense això premia el primer botó del formulari, encara que fos amagat («Tornar tots els mons al principi»).
        U.$$('.pform button:not([type])', b).forEach((x) => { x.type = 'button'; });
        U.$('.pform', b).onkeydown = (e) => {
          if (e.key !== 'Enter' || e.target.tagName !== 'INPUT') return;
          e.preventDefault();
          if (e.target.id === 's-pin') U.$('#s-pin-save', b).click(); else e.target.blur();
        };
        // Un grup alhora («Tot» els ensenya tots); en cercar es miren tots i només queden els que hi coincideixen.
        const showG = () => {
          const q = norm(U.$('#s-q', b).value.trim()); let any = false;
          U.$$('.sg', b).forEach((g) => {
            let n = 0; const all = q && norm(U.$('[data-sg="' + g.dataset.g + '"]', b).textContent).includes(q);   // el nom del grup també compta
            U.$$('fieldset', g).forEach((f) => { const ok = !q || all || norm(f.textContent).includes(q); f.classList.toggle('hidden', !ok); if (ok) n++; });
            g.classList.toggle('hidden', q ? !n : setG !== 'all' && setG !== g.dataset.g); any = any || !!n;
          });
          const els = q.length < 3 ? [] : ELSE.filter(([k, words]) => TABS.some(([t]) => t === k) && words.split(' ').some((w) => w.startsWith(q) || q.split(/\s+/).includes(w)));
          const none = U.$('#s-none', b);
          none.classList.toggle('hidden', any && !els.length);
          none.innerHTML = (any ? '' : 'No s\'ha trobat cap ajust. ') + (els.length ? 'També ho podeu mirar a: ' + els.map(([k]) => '<button class="btn sm" data-else="' + k + '">' + TABS.find(([t]) => t === k)[1] + '</button>').join(' ') : '');
          U.$$('[data-else]', none).forEach((x) => { x.onclick = () => go(x.dataset.else); });
        };
        U.$('#s-q', b).oninput = (e) => { setQ = e.target.value; showG(); };
        U.$$('[data-sg]', b).forEach((x) => { x.onclick = () => { setG = x.dataset.sg; U.$('#s-q', b).value = setQ = ''; U.$$('[data-sg]', b).forEach((y) => { y.classList.toggle('on', y === x); y.setAttribute('aria-pressed', String(y === x)); }); showG(); }; });
        showG();
        const save = (fn) => { OM.store.change(fn, { now: true, reason: 'configuració' }); OM.ui.toast('Desat ✔'); };
        OM.albumArt.bindParents(b, save);
        const syncChild = () => { const id = OM.cloud.linkedChildId(); if (id) OM.cloud.updateChild(id, { name: OM.store.state.profile.name, gender: OM.store.state.profile.gender }).catch((er) => OM.ui.toast(er.message)); };
        U.$('#s-name', b).onchange = (e) => { save((s) => { s.profile.name = e.target.value.replace(/[<>]/g, '').trim().slice(0, 30) || 'Ona'; s.profile.nameSet = true; }); OM.setDocTitle(); syncChild(); };
        U.$('#s-gender', b).onchange = (e) => { save((s) => { s.profile.gender = e.target.value; }); OM.setDocTitle(); syncChild(); };
        U.$('#s-petname', b).onchange = (e) => { save((s) => { s.inventory.pet.name = e.target.value.replace(/[<>]/g, '').trim().slice(0, 20) || 'Marrac'; }); draw(); };
        U.$('#s-petgender', b).onchange = (e) => { save((s) => { s.inventory.pet.gender = e.target.value; }); draw(); };
        U.$('#s-pin-save', b).onclick = () => { const v = U.$('#s-pin', b).value.replace(/\D/g, ''); if (v.length < 4) return OM.ui.toast('El PIN ha de tenir com a mínim 4 xifres'); save((s) => { s.settings.pin = v; s.settings.pinChanged = true; }); U.$('#s-pin', b).value = ''; };
        U.$('#s-max', b).onchange = (e) => save((s) => { s.settings.maxDailyMinutes = +e.target.value; });
        U.$('#s-sfx', b).onchange = (e) => save((s) => { s.settings.sfx = e.target.checked; });
        U.$('#s-music', b).onchange = (e) => { save((s) => { s.settings.music = e.target.checked; }); OM.sound.music(e.target.checked); };
        U.$('#s-confirm', b).onchange = (e) => save((s) => { s.settings.confirmTap = e.target.checked; });
        U.$('#s-auto', b).onchange = (e) => save((s) => { s.settings.autoInstructions = e.target.checked; });
        U.$('#s-vol', b).onchange = (e) => save((s) => { s.settings.volume = +e.target.value; });
        U.$('#s-rca', b).onchange = (e) => { save((s) => { s.settings.rateCa = +e.target.value; }); OM.speech.ca('Hola, ' + OM.store.name + '! Així parlo en català.'); };
        U.$('#s-ren', b).onchange = (e) => { save((s) => { s.settings.rateEn = +e.target.value; }); OM.speech.en('Hello! This is how I speak English.'); };
        U.$('#s-case', b).onchange = (e) => { save((s) => { s.settings.letterCase = e.target.value; }); OM.text.apply(); };
        const langSample = () => {
          const L = Math.round(OM.adaptive.areaLevel('en'));
          OM.speech.say([OM.L('Hola, ' + OM.store.name + '! Quantes pomes hi ha?', 'Hi, ' + OM.store.name + '! How many apples are there?')]
            .concat(OM.gen._enInstr(L, 'Escolta i toca el dibuix correcte.', 'Listen and find it.'), [{ text: 'apple', lang: 'en' }, OM.mascot.praise(OM.enLang.english(L))]));
        };
        U.$('#s-fumetlang', b).onchange = (e) => { save((s) => { s.settings.fumetLang = e.target.value; }); U.$('#s-eninstr', b).disabled = e.target.value === 'en'; langSample(); };
        U.$('#s-eninstr', b).onchange = (e) => { save((s) => { s.settings.enInstr = e.target.value; }); langSample(); };
        U.$('#s-lang-test', b).onclick = langSample;
        U.$('#s-unlock', b).onchange = (e) => save((s) => { s.settings.unlockAll = e.target.checked; });
        U.$('#s-sr', b).onchange = (e) => save((s) => { s.settings.speechRecognition = e.target.checked; });
        U.$$('[data-agrade]', b).forEach((sel) => { 
          const area = sel.dataset.agrade;
          sel.onchange = () => {
            save((s) => { if (sel.value) s.settings.areaGrade[area] = sel.value; else delete s.settings.areaGrade[area]; });
            // Les propostes i els mons que comencen més endavant depenen del curs: es torna a dibuixar sense moure el selector ni perdre un PIN a mig escriure.
            const y = sel.getBoundingClientRect().top, pin = U.$('#s-pin', b).value;
            settings(b);
            U.$('#s-pin', b).value = pin;
            const now = U.$('[data-agrade="' + area + '"]', b);
            now.focus({ preventScroll: true }); window.scrollBy(0, now.getBoundingClientRect().top - y);
          };
        });
        U.$('#s-grade', b).onchange = (e) => {
          if (!e.target.value) return;
          save((s) => C().setGrade(s, e.target.value));
          const id = OM.cloud.linkedChildId(); if (id) OM.cloud.updateChild(id, { grade: e.target.value }).catch(() => {});
          draw();
        };
        U.$('#s-abac', b).onchange = (e) => save((s) => { s.settings.showAbac = e.target.checked; });
        U.$('#s-abwood', b).onchange = (e) => save((s) => { s.settings.abacLook = e.target.checked ? 'wood' : 'color'; });
        U.$('#s-abfrom', b).onchange = (e) => { OM.practice.setFrom('abac', Number(e.target.value)); OM.ui.toast('✅ Desat'); };
        U.$('#s-share', b).onchange = (e) => save((s) => { s.settings.shareProgress = e.target.checked; });
        bindPromo(b);
        const sr = U.$('#s-startreset', b); if (sr) sr.onclick = () => { if (Date.now() - promoT < 700) return; OM.store.change((s) => { s.settings.startAt = {}; }, { now: true }); OM.ui.toast('✅ Desat'); settings(b); };
        U.$('#s-next', b).onchange = (e) => save((s) => { s.settings.showNext = e.target.checked; });
        U.$$('[data-unit]', b).forEach((c) => { c.onchange = () => save((s) => { const id = c.dataset.unit; s.settings.disabled = s.settings.disabled.filter((x) => x !== id); if (!c.checked) s.settings.disabled.push(id); }); });
      }
      const chk = (id, l, v) => '<label class="chk"><input type="checkbox" id="' + id + '"' + (v ? ' checked' : '') + '> ' + l + '</label>';
      const range = (id, l, v, a, b2, s) => '<label>' + l + ' <input type="range" id="' + id + '" min="' + a + '" max="' + b2 + '" step="' + s + '" value="' + v + '"></label>';

      function voices(b) {
        const vs = OM.speech.refresh();
        const st = OM.store.state.settings;
        const opts = (list, cur) => '<option value="">Automàtica (la millor disponible)</option>' + list.map((n) => '<option' + (n === cur ? ' selected' : '') + '>' + U.esc(n) + '</option>').join('');
        const ona = OM.onaVoice;
        const caNames = (ona.installed ? [ona.NAME] : []).concat(vs.caList);
        b.innerHTML = '<h2>Veus</h2>' +
          '<div class="vgrid"><div class="cbox"><h3>Català (ca-ES) <span data-vok="ca"></span></h3>' + (caNames.length ? '<label>Veu <select id="v-ca">' + opts(caNames, st.voiceCa) + '</select></label>' : '<p>No s\'ha trobat cap veu catalana al dispositiu. Podeu baixar la veu «Ona» aquí sota; si no, l\'aplicació mostrarà el text en pantalla i no farà servir cap veu d\'una altra llengua.</p>') + '<button class="btn" id="t-ca">▶ Provar</button><div id="v-ona"></div></div>' +
          '<div class="cbox"><h3>Anglès americà (en-US) <span data-vok="en"></span></h3>' + (vs.enList.length ? '<label>Veu <select id="v-en">' + opts(vs.enList, st.voiceEn) + '</select></label>' : '<p>No s\'ha trobat cap veu en-US.</p>') + '<button class="btn" id="t-en">▶ Provar</button> <button class="btn" id="t-en-s">🐢 Provar lent</button></div></div>' +
          '<p class="kc-b"><button class="btn" id="v-refresh">🔄 Tornar a buscar veus</button> <button class="btn primary" id="v-help">❓ Com instal·lar les veus (iPad, Android, Mac, Windows)</button></p>' +
          '<p class="muted">La pronunciació depèn de la veu del sistema. La síntesi de veu no pronuncia bé fonemes aïllats; per això l\'aplicació ensenya el so de les lletres amb síl·labes i paraules.</p>';
        // Veu «Ona»: es baixa un sol cop, en segon pla, i es pot continuar fent servir l'app mentrestant.
        const mb = Math.round(ona.TOTAL / 1e6) + ' MB';
        const drawOna = () => {
          const o = U.$('#v-ona', b);
          if (!o) return;
          // Mentre baixa només canvia el progrés: si es refés el botó, a la tauleta es perdria el toc d'«Aturar».
          if (ona.progress !== null && U.$('#v-ona-stop', o)) { U.$('b span', o).textContent = Math.round(ona.progress * 100); U.$('progress', o).value = ona.progress; return; }
          const bad = ona.error ? '<p class="small">⚠️ No ha funcionat: ' + U.esc(ona.error) + '. Mentrestant parla la veu del dispositiu.</p>' : '';
          if (!ona.supported) o.innerHTML = '';
          else if (ona.progress !== null) o.innerHTML = '<p><b>⬇️ Baixant la veu «Ona»… <span>' + Math.round(ona.progress * 100) + '</span>%</b><br><progress max="1" value="' + ona.progress + '"></progress></p><p class="muted small">Podeu sortir d\'aquí i continuar jugant; no tanqueu l\'aplicació. Mentrestant parla la veu de sempre.</p><button class="btn sm" id="v-ona-stop">Aturar la baixada</button>';
          else if (ona.installed) o.innerHTML = bad + '<p class="muted small">Veu «Ona» baixada (' + mb + '). ' + (!ona.chosen() ? 'Trieu-la a la llista per fer-la servir.' : ona.ready ? 'És la que parla ara, també sense connexió.' : ona.error ? '' : 'S\'està preparant…') + '</p><button class="btn sm" id="v-ona-del">🗑️ Esborrar-la d\'aquest dispositiu</button>';
          else o.innerHTML = bad + '<p>L\'aplicació té una veu catalana pròpia, la veu <b>«Ona»</b>. Es baixa un sol cop a cada dispositiu i després funciona sense connexió.</p><button class="btn primary" id="v-ona-get">⬇️ Baixar la veu «Ona» (' + mb + ')</button><p class="muted small">Millor amb Wi-Fi. No s\'envia res enlloc: la veu es fa dins del dispositiu. Veu lliure de Piper, amb dades de la UPC i FestCat (CC BY-SA 3.0 ES).</p>';
          const on = (id, fn) => { const x = U.$('#' + id, o); if (x) x.onclick = fn; };
          on('v-ona-get', async () => {
            if (!(await ona.download())) return;
            sv('voiceCa', ona.NAME); ona.unlock();
            OM.ui.toast('La veu «Ona» ja és a punt ✔');
            if (b.isConnected && U.$('#v-ona', b)) voices(b);
            await ona.load().catch(() => {});
          });
          on('v-ona-stop', () => ona.cancelDownload());
          on('v-ona-del', async () => { OM.speech.cancel(); sv('voiceCa', ''); await ona.remove(); voices(b); });
        };
        drawOna();
        if (voices.off) voices.off();
        voices.off = OM.bus.on('ona', () => { if (b.isConnected && U.$('#v-ona', b)) drawOna(); else { voices.off(); voices.off = null; } });
        const sv = (k, v) => OM.store.change((s) => { s.settings[k] = v; }, { now: true });
        if (U.$('#v-ca', b)) U.$('#v-ca', b).onchange = async (e) => { sv('voiceCa', e.target.value); marks(); if (ona.chosen()) { ona.unlock(); drawOna(); await ona.load().catch(() => {}); } OM.speech.ca('Hola, ' + OM.store.name + '! Sóc ' + OM.petArt() + '.'); };
        if (U.$('#v-en', b)) U.$('#v-en', b).onchange = (e) => { sv('voiceEn', e.target.value); OM.speech.en('Hello, ' + OM.store.name + '! My favorite color is purple.'); };
        // «Provar» pot descobrir que una veu falla o que ja funciona: la marca canvia sola mentre la pestanya és oberta.
        const marks = () => {
          const els = U.$$('[data-vok]', b);
          if (!els.length || !b.isConnected) { OM.bus.off('voices', marks); return; }
          const now = OM.speech.status();
          els.forEach((el) => { el.textContent = now[el.dataset.vok] ? '✅' : '❌'; });
        };
        OM.bus.on('voices', marks); marks();
        U.$('#t-ca', b).onclick = testCa;
        U.$('#t-en', b).onclick = testEn;
        U.$('#t-en-s', b).onclick = () => OM.speech.say([{ text: 'elevator, candy, soccer', lang: 'en', slow: true }]);
        U.$('#v-refresh', b).onclick = () => { OM.speech.refresh(); draw(); };
        U.$('#v-help', b).onclick = voiceHelp;
      }

      async function backup(b) {
        const s = OM.store.state, sm = OM.store.storage;
        const snaps = await sm.listSnapshots();
        const est = await sm.estimate();
        const link = s.cloud || {}, strange = (childId) => !!link.childId && childId !== link.childId;   // v2.27: la còpia no és de qui juga ara
        // Una còpia d'un altre infant del compte no pot substituir el progrés de qui juga ara (ni el seu al núvol).
        const ofOther = (id) => strange(id) && !!OM.cloud && (!OM.cloud.childrenKnown || OM.cloud.children.some((c) => c.id === id));
        // Una còpia que no és seva (un fitxer d'un altre infant, feta abans de tenir compte o d'un infant que ja no hi és) passa a ser de qui juga: continua vinculat i amb el seu nom.
        const adopt = (st) => {
          if (!link.childId) st.cloud = { childId: '', parentId: '' };   // encara no s'ha triat qui juga: no ha de tocar el núvol de ningú
          else if (strange((st.cloud || {}).childId)) { st.cloud = { childId: link.childId, parentId: link.parentId }; st.profile = U.clone(s.profile); }
          return st;
        };
        const unsaved = () => OM.ui.modal({ title: '⚠️ No s\'ha pogut desar la instantània', html: '<p>Potser no queda espai en aquest dispositiu. Si continueu, no podreu recuperar el progrés que té ara <b>' + U.esc(s.profile.name) + '</b>. És millor exportar-ne abans una còpia.</p>', buttons: [{ label: 'Cancel·lar', value: false }, { label: 'Continuar sense còpia', value: true, cls: 'danger' }], cancelValue: false });
        const strangeNote = (name, childId) => !childId ? '<p class="warnbox">Aquesta còpia es va fer sense cap infant del compte triat. Comproveu que és de <b>' + U.esc(s.profile.name) + '</b>: el progrés que té ara se substituirà.</p>' : '<p class="warnbox">Aquesta còpia no és d\'aquest infant. El progrés de <b>' + U.esc(name) + '</b> passarà a ser el de <b>' + U.esc(s.profile.name) + '</b>, i el que té ara ' + U.esc(s.profile.name) + ' se substituirà.</p>';
        b.innerHTML = '<h2>Còpies de seguretat</h2>' +
          '<div class="kpis">' + kpi('Magatzem principal', sm.primary + (sm.ls.ok ? ' + mirall localStorage' : '')) + kpi('Emmagatzematge persistent', sm.persisted ? 'Sí' : 'No garantit') +
          kpi('Últim desament', U.fmtDate(sm.lastSaved)) + kpi('Última còpia exportada', s.meta.lastExport ? U.fmtDate(s.meta.lastExport) : '⚠️ Mai') + kpi('Versió de dades', 'v' + s.schemaVersion + ' (app ' + OM.VERSION + ')') + (est ? kpi('Espai utilitzat', (est.usage / 1024).toFixed(0) + ' KB') : '') + '</div>' +
          (!s.meta.lastExport || Date.now() - s.meta.lastExport > 30 * 864e5 ? '<p class="warnbox">Us recomanem exportar una còpia com a mínim un cop al mes i guardar-la fora de l\'ordinador (per exemple, al núvol personal). Esborrar les dades del navegador també esborra el progrés.</p>' : '') +
          '<div class="bkbtns"><button class="btn primary big" id="b-exp">⬇️ Exportar progrés (JSON)</button><button class="btn big" id="b-imp">⬆️ Importar còpia</button><input type="file" id="b-file" accept=".json,application/json" hidden>' +
          '<button class="btn big" id="b-csv">📈 Exportar estadístiques (CSV)</button><button class="btn big" id="b-snap">📸 Crear instantània ara</button></div>' +
          '<h3>Instantànies locals automàtiques</h3><p class="muted small">Es creen en obrir l\'app, després d\'activitats (com a màxim cada 30 min), abans d\'importar, de restablir i de migrar dades. Es conserven les 15 últimes.</p>' +
          '<table class="tbl cards"><thead><tr><th>Data</th><th>Infant</th><th>Motiu</th><th class="r">Mida</th><th></th></tr></thead><tbody>' +
          (snaps.length ? snaps.map((x) => '<tr><td>' + U.fmtDate(x.t) + '</td><td data-l="Infant">' + U.esc(x.name || '—') + '</td><td data-l="Motiu">' + U.esc(x.reason) + '</td><td class="r" data-l="Mida">' + (x.size / 1024).toFixed(1) + ' KB</td><td>' + (ofOther(x.childId) ? '<small class="muted">Trieu primer: ' + U.esc(x.name) + '</small>' : '<button class="btn sm" data-snap="' + x.id + '">Restaurar</button>') + '</td></tr>').join('') : '<tr><td colspan="5" class="muted">Encara no n\'hi ha.</td></tr>') + '</tbody></table>' +
          '<h3>Sincronització al núvol</h3><p class="muted">' + (link.childId ? 'El progrés de ' + U.esc(s.profile.name) + ' també es guarda al núvol.' : 'Ara mateix el progrés només es guarda en aquest dispositiu.') + ' Es gestiona a «☁️ Compte i infants».</p>' +
          '<h3>Zona perillosa</h3><button class="btn danger" id="b-reset">🗑️ Restablir tot el progrés</button>';
        U.$('#b-exp', b).onclick = async () => {
          const txt = sm.exportBackup(s);
          const name = 'el-mon-de-lona-' + U.dayKey() + '.json';
          const ok = U.download(name, txt, 'application/json');
          OM.store.change((st) => { st.meta.lastExport = Date.now(); }, { now: true });
          OM.ui.toast(ok ? 'Còpia exportada ✔' : 'No s\'ha pogut descarregar');
          if (window.self !== window.top || !ok) await offerText('Còpia de seguretat', txt, name);
          draw();
        };
        U.$('#b-csv', b).onclick = async () => {
          const txt = buildCSV(); const name = 'el-mon-de-lona-estadistiques-' + U.dayKey() + '.csv';
          const ok = U.download(name, txt, 'text/csv;charset=utf-8');
          OM.ui.toast(ok ? 'CSV exportat ✔' : 'No s\'ha pogut descarregar');
          if (window.self !== window.top || !ok) await offerText('Estadístiques (CSV)', txt, name);
        };
        U.$('#b-imp', b).onclick = () => U.$('#b-file', b).click();
        U.$('#b-file', b).onchange = async (e) => {
          const f = e.target.files[0]; if (!f) return;
          if (f.size > 20 * 1024 * 1024) return OM.ui.toast('El fitxer és massa gran');
          const text = await f.text();
          let parsed;
          try { parsed = sm.parseBackup(text); } catch (err) { await OM.ui.modal({ title: '❌ No s\'ha pogut importar', html: '<p>' + U.esc(err.message) + '</p>' }); return; }
          const ps = parsed.state;
          const cloudNote = link.childId ? '<p>També se substituirà al núvol i als altres dispositius.</p>' : '';
          const ok = await OM.ui.modal({ title: 'Importar còpia?', html: '<p>Nom: <b>' + U.esc(ps.profile.name) + '</b><br>Activitats: <b>' + ps.history.length + '</b> · Estrelles: <b>' + ps.wallet.stars + '</b><br>Creada: ' + U.fmtDate(ps.createdAt) + ' · Desada: ' + U.fmtDate(ps.updatedAt) + '</p>' + (!link.childId && OM.cloud && OM.cloud.user ? '<p class="warnbox">Encara no heu triat qui juga. Si la còpia és per a un infant del compte, trieu-lo primer.</p>' : '') + (strange((ps.cloud || {}).childId) ? strangeNote(ps.profile.name, ps.cloud && ps.cloud.childId) : '') + (parsed.warnings.length ? '<p class="warnbox">' + parsed.warnings.map(U.esc).join('<br>') + '</p>' : '') + '<p>El progrés actual es substituirà. Abans es desarà una instantània per poder tornar enrere.</p>' + cloudNote, buttons: [{ label: 'Cancel·lar', value: false }, { label: 'Importar', value: true, cls: 'primary' }], cancelValue: false });
          if (!ok) return;
          if (!await OM.store.replace(adopt(ps), 'importació', unsaved)) return;
          OM.ui.toast('Còpia importada ✔');
          draw();
        };
        U.$('#b-snap', b).onclick = async () => { OM.ui.toast(await OM.store.snapshot('manual') ? 'Instantània creada ✔' : '⚠️ No s\'ha pogut desar la instantània. Exporteu una còpia.', 4000); draw(); };
        U.$$('[data-snap]', b).forEach((x) => {
          x.onclick = async () => {
            const sn = snaps.find((y) => y.id === +x.dataset.snap) || {};
            const ok = await OM.ui.modal({ title: 'Restaurar instantània?', html: (strange(sn.childId) ? strangeNote(sn.name || '—', sn.childId) : '') + '<p>El progrés actual es substituirà per aquesta instantània (abans se\'n desarà una del moment actual).' + (link.childId ? ' També se substituirà el progrés de ' + U.esc(s.profile.name) + ' al núvol i als altres dispositius.' : '') + '</p>', buttons: [{ label: 'Cancel·lar', value: false }, { label: 'Restaurar', value: true, cls: 'primary' }], cancelValue: false });
            if (!ok) return;
            try { const st = await sm.restoreSnapshot(+x.dataset.snap); if (!await OM.store.replace(adopt(st), 'restauració', unsaved)) return; OM.ui.toast('Restaurat ✔'); draw(); }
            catch (err) { OM.ui.modal({ title: 'Error', html: '<p>' + U.esc(err.message) + '</p>' }); }
          };
        });
        U.$('#b-reset', b).onclick = async () => {
          const ok = await OM.ui.modal({ title: '⚠️ Restablir el progrés', html: '<p>S\'esborraran estrelles, monedes, nivells, historial i compres. La configuració i el nom es mantindran. Abans es desarà una instantània.' + (link.childId ? ' També s\'esborrarà al núvol i als altres dispositius.' : '') + '</p><p>Escriviu <b>ESBORRAR</b> per confirmar:</p><input id="reset-in" autocomplete="off">', buttons: [{ label: 'Cancel·lar', value: false }, { label: 'Restablir', value: true, cls: 'danger' }], cancelValue: false });
          if (!ok || String((OM.ui.modalValues || {})['reset-in'] || '').trim().toUpperCase() !== 'ESBORRAR') { if (ok) OM.ui.toast('No s\'ha restablert: cal escriure ESBORRAR'); return; }
          const fresh = OM.schema.defaultState();
          fresh.settings = U.clone(s.settings); fresh.settings.placeTop = {}; fresh.profile = U.clone(s.profile); fresh.meta.lastExport = s.meta.lastExport;
          fresh.cloud = { childId: link.childId || '', parentId: link.parentId || '' };   // v2.27: continua sent el mateix infant del compte
          if (!await OM.store.replace(fresh, 'restabliment', unsaved)) return;
          OM.ui.toast('Progrés restablert');
          draw();
        };
      }

      /* ---------- Compte i infants (Supabase) ---------- */
      function account(b) {
        const C = OM.cloud;
        if (!C.configured) {
          b.innerHTML = '<h2>Compte i infants</h2><p>La sincronització al núvol no està configurada. L\'app funciona amb les dades d\'aquest dispositiu.</p>' +
            '<p>Per activar-la, ompliu <code>js/config.js</code> amb la URL i la clau pública del vostre projecte de Supabase. Les instruccions són a <code>docs/SUPABASE.md</code>.</p>' +
            (C.status.state === 'error' ? '<p class="warnbox">' + U.esc(C.status.msg) + '</p>' : '');
          return;
        }
        if (!C.signedIn || C.expired) {
          b.innerHTML = '<h2>Compte i infants</h2>' + (C.expired ? '<p class="warnbox">' + U.esc(C.offlineMsg()) + '</p>' : '') + '<p>Inicieu sessió amb el correu i la contrasenya del compte de la família per guardar el progrés al núvol i consultar-lo des de qualsevol dispositiu.</p>' +
            '<form class="pform loginform" id="login"><fieldset><legend>Iniciar sessió</legend>' +
            '<label>Correu <input id="lg-email" type="email" autocomplete="username" value="' + U.esc(C.expired ? C.user.email || '' : '') + '" required></label>' +
            '<label>Contrasenya <input id="lg-pass" type="password" autocomplete="current-password" required></label>' +
            '<button class="btn primary" type="submit" id="lg-go">Entrar</button><p class="lg-err warnbox hidden" aria-live="polite"></p></fieldset></form>' +
            '<p class="muted small">Els comptes els crea l\'administrador. Si no recordeu la contrasenya, demaneu-li que la canviï.</p>';
          U.$('#login', b).onsubmit = async (e) => {
            e.preventDefault();
            const btn = U.$('#lg-go', b), err = U.$('.lg-err', b);
            btn.disabled = true; btn.textContent = 'Entrant…'; err.classList.add('hidden');
            try {
              await C.signIn(U.$('#lg-email', b).value, U.$('#lg-pass', b).value);
              await afterLogin();
              if (b.isConnected) OM.ui.go('parents', { ok: true, tab: 'account' });   // de nou: amb la sessió oberta, el menú pot tenir l'administració
            } catch (ex) {
              if (C.blocked && !C.user) { OM.ui.toast(ex.message, 4500); OM.ui.go('start'); return; }
              err.textContent = ex.message; err.classList.remove('hidden'); btn.disabled = false; btn.textContent = 'Entrar';
            }
          };
          return;
        }
        const s = OM.store.state, linked = C.linkedChildId();
        const st = C.status;
        const statusTxt = { idle: '✅ Sincronitzat' + (st.at ? ' ' + (U.dayKey(st.at) === U.dayKey() ? 'a les ' + new Date(st.at).toLocaleTimeString('ca-ES', { hour: '2-digit', minute: '2-digit' }) : ago(st.at)) : ''), pending: '⏳ Pendent de pujar', error: '⚠️ ' + (st.msg || 'Error de sincronització'), signedout: '', off: '' }[st.state] || '';
        const when = (c) => { const x = Date.parse(c.saved_at) || 0; return x ? 'Últim desament al núvol: ' + ago(x) : 'Encara no ha desat res al núvol'; };
        b.innerHTML = '<h2>Compte i infants</h2>' +
          (C.foreignLink() ? '<p class="warnbox">El progrés d\'aquest dispositiu (' + U.esc(s.profile.name) + ') pertany a un altre compte. No es puja ni es modifica en aquest compte.</p>' : '') +
          (!linked && !C.foreignLink() && (s.history.length || s.profile.nameSet) ? '<p class="warnbox">El progrés d\'aquest dispositiu (' + U.esc(s.profile.name) + ', ' + s.history.length + ' activitats) no està al núvol. <button class="btn sm" id="ac-upload">☁️ Pujar-lo com a infant nou</button></p>' : '') +
          '<h3>Infants</h3><div class="kidcards">' + (C.children.length ? C.children.map((c) => '<div class="cbox kidcard"><div class="kc-h"><span class="kc-i">' + (c.gender === 'm' ? '👦' : '👧') + '</span><span><b>' + U.esc(c.name) + '</b>' + (c.id === linked ? ' <span class="chip ok">juga aquí</span>' : '') + '<small>' + gradeName(c.id === linked ? s.profile.grade || c.grade : c.grade) + ' · ' + when(c) + '</small></span></div><div class="kc-b">' +
            (c.id !== linked ? '<button class="btn sm primary" data-use="' + c.id + '">▶ Jugar en aquest dispositiu</button><button class="btn sm" data-view="' + c.id + '">👀 Veure progrés</button>' : '<button class="btn sm" data-own="1">📊 Veure progrés</button>') +
            '<button class="btn sm" data-ren="' + c.id + '">✏️ Canviar</button><button class="btn sm danger" data-del="' + c.id + '" title="Esborrar l\'infant" aria-label="Esborrar ' + U.esc(c.name) + '">🗑️</button></div></div>').join('') : '<p class="muted">Encara no hi ha cap infant en aquest compte.</p>') + '</div>' +
          '<details class="cbox more" id="addkid-d"' + (C.children.length ? '' : ' open') + '><summary>➕ Afegir un infant</summary><form class="pform" id="addkid"><div class="frow"><label>Nom <input id="ak-name" maxlength="30" required></label>' +
          '<label>És <select id="ak-g"><option value="f">una nena</option><option value="m">un nen</option></select></label><label>Curs <select id="ak-grade" required>' + gradeOptions('', ['', 'Trieu el curs…']) + '</select></label></div><button class="btn primary" type="submit">➕ Afegir</button></form></details>' +
          '<h3>Compte</h3><div class="kpis">' + kpi('Compte', C.user.email) + kpi('En aquest dispositiu juga', linked ? s.profile.name : (C.foreignLink() ? s.profile.name + ' (d\'un altre compte)' : 'Cap infant del compte (dades locals)')) + '<div class="kpi"><span>Estat</span><b id="ac-st">' + U.esc(linked ? statusTxt : '—') + '</b></div>' + (C.isAdmin ? kpi('Rol', 'Superadministrador') : C.isManager ? kpi('Rol', 'Administrador') : '') + '</div>' +
          '<div id="ac-inst"></div><div class="bkbtns"><button class="btn" id="ac-sync">🔄 Sincronitzar ara</button><button class="btn" id="ac-pass">🔑 Canviar la contrasenya</button><button class="btn" id="ac-out">Tancar sessió</button></div>' +
          '<h3>Dispositius amb la sessió oberta</h3><p class="muted small">Ordinadors, tauletes i mòbils on s\'ha entrat amb aquest compte. Si en tanqueu un, deixarà de sincronitzar en menys d\'una hora. L\'infant hi podrà continuar jugant, però el progrés no es pujarà fins que un adult hi torni a entrar.</p>' +
          '<div id="sess"><p class="muted">Carregant…</p></div><div class="bkbtns"><button class="btn" id="ac-others">🚪 Tancar la sessió en tots els altres dispositius</button></div>' +
          (manages ? '<p class="cbox">🛡️ Els comptes de família, tots els infants i l\'informe per parades ara són a <button class="btn sm" id="ac-adm">Administració</button></p>' : '');
        OM.installTip(U.$('#ac-inst', b));
        const ga = U.$('#ac-adm', b); if (ga) ga.onclick = () => go('admin');
        U.$$('[data-own]', b).forEach((x) => { x.onclick = () => go('summary'); });
        U.$('#ac-pass', b).onclick = changePass;
        U.$('#ac-sync', b).onclick = (e) => busy(e.target, async () => { await C.refreshChildren(); const r = await C.syncActive(); await C.flush(); OM.ui.toast({ pulled: 'S\'ha baixat la versió més nova del núvol', pushed: 'Progrés pujat al núvol', same: 'Ja estava sincronitzat', skip: 'Res a sincronitzar', error: C.status.msg }[r] || 'Fet'); draw(); });
        U.$('#ac-out', b).onclick = async () => { const ok = await OM.ui.modal({ title: 'Tancar sessió?', html: '<p>Caldrà tornar a entrar el correu i la contrasenya per jugar en aquest dispositiu. El progrés es manté guardat al dispositiu i al núvol.</p>', buttons: [{ label: 'Cancel·lar', value: false }, { label: 'Tancar sessió', value: true, cls: 'primary' }], cancelValue: false }); if (ok) { await C.signOut(); OM.ui.go('start'); } };
        // v2.17: dispositius amb la sessió oberta (supabase/v2.17-sessions.sql). Si les funcions no hi són, només queda el botó de tancar-les totes.
        const sessBox = U.$('#sess', b);
        const drawSessions = async () => {
          let list;
          try { list = await C.listSessions(); } catch (ex) {
            sessBox.innerHTML = '<p class="cbox small">' + (ex.missing ? 'Per veure la llista de dispositius, cal executar una vegada <b>supabase/v2.17-sessions.sql</b> a Supabase (SQL Editor). Mentrestant, podeu tancar la sessió en tots els altres dispositius alhora.' : '⚠️ No s\'ha pogut carregar la llista: ' + U.esc(ex.message)) + '</p>';
            return;
          }
          if (!sessBox.isConnected) return;
          sessBox.innerHTML = '<table class="tbl cards"><thead><tr><th>Dispositiu</th><th>Últim ús</th><th>Entrada</th><th></th></tr></thead><tbody>' +
            list.map((x) => '<tr><td>' + x.device.icon + ' <b>' + U.esc(x.device.name) + '</b>' + (x.is_current ? ' <span class="chip ok">aquest dispositiu</span>' : '') + '</td><td data-l="Últim ús">' + (x.last_seen ? U.fmtDate(Date.parse(x.last_seen)) : '—') + '</td><td data-l="Entrada">' + (x.created_at ? U.fmtDate(Date.parse(x.created_at)) : '—') + '</td><td class="acts">' +
              (x.is_current ? '' : '<button class="btn sm" data-sout="' + U.esc(x.id) + '">🚪 Tancar</button>') + '</td></tr>').join('') +
            (list.length ? '' : '<tr><td colspan="4" class="muted">No hi ha cap sessió oberta.</td></tr>') + '</tbody></table>';
          U.$$('[data-sout]', sessBox).forEach((y) => {
            y.onclick = async () => {
              const x = list.find((z) => z.id === y.dataset.sout);
              const ok = await OM.ui.modal({ title: 'Tancar la sessió?', html: '<p>Es tancarà la sessió a <b>' + U.esc(x.device.name) + '</b>. En menys d\'una hora deixarà de sincronitzar. S\'hi podrà continuar jugant, però el progrés no es pujarà fins que un adult hi torni a entrar.</p>', buttons: [{ label: 'Cancel·lar', value: false }, { label: 'Tancar la sessió', value: true, cls: 'primary' }], cancelValue: false });
              if (!ok) return;
              busy(y, async () => { await C.revokeSession(x.id); OM.ui.toast('Sessió tancada: ' + x.device.name, 4000); await drawSessions(); });
            };
          });
        };
        drawSessions();
        U.$('#ac-others', b).onclick = async (e) => {
          const btn = e.currentTarget;
          const ok = await OM.ui.modal({ title: 'Tancar la sessió en els altres dispositius?', html: '<p>Aquest dispositiu continuarà connectat. Els altres deixaran de sincronitzar en menys d\'una hora. S\'hi podrà continuar jugant, però el progrés no es pujarà fins que un adult hi torni a entrar.</p>', buttons: [{ label: 'Cancel·lar', value: false }, { label: 'Tancar-les', value: true, cls: 'primary' }], cancelValue: false });
          if (!ok) return;
          busy(btn, async () => { await C.signOutOthers(); OM.ui.toast('Sessió tancada en els altres dispositius ✔', 4000); await drawSessions(); });
        };
        U.$('#addkid', b).onsubmit = (e) => { e.preventDefault(); busy(e.submitter || U.$('#addkid button', b), async () => { const r = await C.addChild(U.$('#ak-name', b).value, U.$('#ak-g', b).value, U.$('#ak-grade', b).value); OM.ui.toast(r.name + (r.gender === 'm' ? ' afegit ✔' : ' afegida ✔')); draw(); }); };
        const up = U.$('#ac-upload', b);
        if (up) up.onclick = (e) => busy(e.target, async () => { await C.uploadLocalAsNew(); OM.ui.toast('Progrés pujat al núvol ✔'); draw(); });
        U.$$('[data-use]', b).forEach((x) => { x.onclick = () => busy(x, async () => { await C.useChild(x.dataset.use); V.reset(); OM.ui.toast('Ara juga ' + OM.store.state.profile.name + ' en aquest dispositiu'); draw(); }); });
        U.$$('[data-view]', b).forEach((x) => { x.onclick = () => busy(x, () => viewChild(x.dataset.view)); });
        U.$$('[data-ren]', b).forEach((x) => {
          x.onclick = async () => {
            const kid = C.children.find((c) => c.id === x.dataset.ren);
            const ok = await OM.ui.modal({ title: 'Canviar les dades', html: '<label>Nom <input id="rn-name" maxlength="30" value="' + U.esc(kid.name) + '"></label><p><label>És <select id="rn-g"><option value="f"' + (kid.gender !== 'm' ? ' selected' : '') + '>una nena</option><option value="m"' + (kid.gender === 'm' ? ' selected' : '') + '>un nen</option></select></label></p><p><label>Curs <select id="rn-grade">' + gradeOptions(kid.id === linked ? OM.store.state.profile.grade || kid.grade : kid.grade, ['', 'Sense triar']) + '</select></label></p>', buttons: [{ label: 'Cancel·lar', value: false }, { label: 'Desar', value: true, cls: 'primary' }], cancelValue: false });
            if (!ok) return;
            const v = OM.ui.modalValues || {};
            busy(x, async () => { await C.updateChild(kid.id, { name: v['rn-name'], gender: v['rn-g'], grade: v['rn-grade'] || undefined }); OM.setDocTitle(); draw(); });
          };
        });
        U.$$('[data-del]', b).forEach((x) => {
          x.onclick = async () => {
            const kid = C.children.find((c) => c.id === x.dataset.del);
            const ok = await OM.ui.modal({ title: '⚠️ Esborrar ' + U.esc(kid.name) + '?', html: '<p>S\'esborrarà l\'infant i tot el seu progrés del núvol. No es pot desfer. Si ara juga en aquest dispositiu, les dades locals es mantindran però deixaran d\'estar vinculades.</p><p>Escriviu <b>ESBORRAR</b> per confirmar:</p><input id="del-in" autocomplete="off">', buttons: [{ label: 'Cancel·lar', value: false }, { label: 'Esborrar', value: true, cls: 'danger' }], cancelValue: false });
            if (!ok || String((OM.ui.modalValues || {})['del-in'] || '').trim().toUpperCase() !== 'ESBORRAR') { if (ok) OM.ui.toast('No s\'ha esborrat: cal escriure ESBORRAR'); return; }
            busy(x, async () => { await C.deleteChild(kid.id); OM.ui.toast(kid.name + (kid.gender === 'm' ? ' esborrat' : ' esborrada')); draw(); });
          };
        });
        offCloud = OM.bus.on('cloud', () => { const k = U.$('#ac-st', b); if (k && C.linkedChildId()) k.textContent = ({ idle: '✅ Sincronitzat', pending: '⏳ Pendent de pujar', error: '⚠️ ' + (C.status.msg || 'Error') })[C.status.state] || '—'; });
      }

      /** v2.30: la família es pot canviar la contrasenya (fins ara ho havia de demanar a l'administrador). */
      async function changePass() {
        const field = (id, label, auto, v) => '<p><label>' + label + ' <input id="' + id + '" type="password" autocomplete="' + auto + '" maxlength="72" value="' + U.esc(v || '') + '"></label></p>';
        const email = cl.user.email;   // la sessió es pot tancar des d'una altra pestanya mentre la finestra és oberta
        let v = {}, err = '';
        for (;;) {   // si alguna cosa no és bona, la finestra torna a sortir amb el que s'havia escrit i el motiu
          const ok = await ask('🔑 Canviar la contrasenya', '<p>Compte: <b>' + U.esc(email) + '</b></p>' + (err ? '<p class="warnbox cp-err" role="alert">' + U.esc(err) + '</p>' : '') +
            field('cp-old', 'Contrasenya actual', 'current-password', v['cp-old']) + field('cp-new', 'Contrasenya nova', 'new-password', v['cp-new']) + field('cp-rep', 'Un altre cop la nova', 'new-password', v['cp-rep']) +
            '<p class="muted small">Mínim 8 caràcters. Als altres dispositius s\'haurà de tornar a entrar amb la nova.</p>', 'Canviar-la');
          v = OM.ui.modalValues || {};
          OM.ui.modalValues = {};   // que les contrasenyes no hi quedin
          if (!ok) return;
          const nw = v['cp-new'] || '';
          err = nw.length < 8 ? 'La contrasenya nova ha de tenir com a mínim 8 caràcters.' : nw !== v['cp-rep'] ? 'Les dues contrasenyes noves no són iguals.' : '';
          if (err) continue;
          const btn = U.$('#ac-pass', root);
          if (btn) btn.disabled = true;
          try { await cl.changePassword(v['cp-old'] || '', nw); OM.ui.toast('Contrasenya canviada ✔', 4000); return; } catch (ex) { err = ex.message; } finally { if (btn) btn.disabled = false; }
          const here = root.querySelector('.parents');
          if (!cl.user && (here || cl.blocked)) { OM.ui.toast(err, 5000); OM.ui.go('start'); return; }   // compte deshabilitat o sessió tancada des d'una altra pestanya
          if (!here) { OM.ui.toast(err, 5000); return; }
          if (cl.expired) { OM.ui.toast(err, 5000); go('account'); return; }   // hi surt el formulari per tornar a entrar
        }
      }

      function about(b) {
        const C = OM.cloud;
        const li = (t) => '<li>' + t + '</li>';
        // Estat actual d'aquest dispositiu (només informatiu)
        let estat;
        if (!C || !C.configured) estat = 'Aquesta instal·lació no té el núvol configurat: tot queda <b>només en aquest navegador</b>.';
        else if (!C.user) estat = 'No hi ha cap compte de família connectat en aquest navegador: el progrés es desa només aquí.';
        else if (!C.linkedChildId()) estat = 'Compte connectat (<b>' + U.esc(C.user.email || '') + '</b>), però aquest navegador encara no té cap infant enllaçat.';
        else estat = 'Compte connectat (<b>' + U.esc(C.user.email || '') + '</b>): el progrés d\'aquest infant es desa aquí i se sincronitza amb el núvol.';
        b.innerHTML = '<h2>Privacitat i seguretat</h2>' +
          '<p class="cbox">' + estat + '</p>' +
          '<h3>On es desa el progrés</h3><ul class="plist">' +
          li('Primer sempre <b>en aquest navegador</b> (IndexedDB amb còpia a localStorage i instantànies automàtiques). L\'aplicació funciona igual sense connexió.') +
          li('Si s\'inicia sessió amb un <b>compte de família</b>, el progrés de l\'infant enllaçat també es puja a una base de dades privada (Supabase) uns segons després de cada activitat. Si no hi ha connexió, queda pendent i es torna a provar sol. Si s\'ha jugat en dos dispositius, s\'ajunta el que s\'ha fet a tots dos.') +
          li('Al núvol hi va: el nom i si és nen o nena, el progrés i les estadístiques d\'aprenentatge, les recompenses i la configuració pedagògica. <b>No hi va</b>: el PIN, les veus triades, la velocitat de la veu, el volum ni els sons i la música (són de cada dispositiu).') +
          li('Els comptes de família els crea un administrador (des d\'aquest panell o a Supabase); no hi ha registre públic. El correu i la contrasenya els gestiona el servei d\'autenticació de Supabase; l\'aplicació no desa la contrasenya.') +
          '</ul><h3>Qui ho pot veure</h3><ul class="plist">' +
          li('Cada família només pot llegir i modificar els seus infants: ho imposa la base de dades amb regles d\'accés per fila (RLS), no només l\'aplicació.') +
          li('El superadministrador del projecte pot <b>consultar</b> (només lectura) la llista d\'infants amb el correu de la família i el seu progrés; no el pot modificar. També pot crear comptes de família, canviar-ne el correu i la contrasenya, deshabilitar-los i esborrar-los (amb els seus infants i el progrés), i nomenar administradors.') +
          li('Un administrador només gestiona els comptes de família que ha creat ell: en veu el correu, els noms dels infants i les dates d\'alta i d\'últim accés, i en pot canviar el correu i la contrasenya, deshabilitar-los o esborrar-los. La llista no mostra el progrés dels infants; l\'informe per parades, només si la família el comparteix (Configuració → PIN i privacitat).') +
          li('Podeu esborrar un infant del núvol des de «Compte i infants», i exportar-ne una còpia (JSON o CSV) des de «Còpies de seguretat».') +
          '</ul><h3>Què no fa l\'aplicació</h3><ul class="plist">' +
          li('No hi ha publicitat, rastrejadors, analítica, galetes de tercers, compres, subscripcions ni funcions socials.') +
          li('No es demana cap dada personal més enllà del nom de l\'infant (i el correu del compte de família, si en feu servir).') +
          li('Les tipografies, les il·lustracions i la llibreria de Supabase són locals: l\'única connexió externa és la del núvol, i només amb un compte de família.') +
          li('La veu de l\'infant no es grava ni es desa. El reconeixement de veu és opcional i està desactivat per defecte (vegeu Configuració); si s\'activa, el fa el navegador, que pot enviar l\'àudio al seu propi servei (p. ex. Chrome a Google).') +
          li('El PIN és una barrera infantil, no una protecció de seguretat.') +
          '</ul><p class="muted">El món de l\'Ona · versió ' + OM.VERSION + ' · esquema de dades v' + OM.schema.SCHEMA_VERSION + '</p>';
      }

      draw();
      return { destroy() { if (offCloud) offCloud(); } };
    },
  };

  OM.parents = { askPin, voiceHelp, buildCSV, afterLogin };
})();
