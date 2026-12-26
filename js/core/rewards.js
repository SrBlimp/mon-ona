/* Recompenses: estrelles, monedes, experiència, medalles i adhesius.
 * v2.12: el drac creix amb els nivells (STAGES), cofres sorpresa (cada 3 activitats, el repte del dia i cada pàgina de l'àlbum),
 * àlbum per pàgines de 12 adhesius (món i curs) i adhesius màgics (MAGIC), que només surten dels cofres.
 * Mai no es resten punts ni es perden ratxes: tot el que s'aconsegueix es conserva. */
(function () {
  'use strict';
  const OM = window.OM;
  const U = OM.util;

  /* ---------- v2.27: economia ----------
   * Tots els números de les monedes són aquí; els preus, a CATALOG i FURN (js/screens/rewards.js). La prova tests/economy_test.py simula
   * mesos de joc i avisa si la botiga es buida massa de pressa. Mai no es treuen monedes: repetir en dona menys, però sempre en dona. */
  const ECO = {
    base: 5, star: 3,         // monedes d'una activitat: base + star × estrelles (+ el `bonus` de contes, cançons, jocs i repte del dia)
    full: 2,                  // cops al dia que una mateixa parada les dona totes; després només si millora les estrelles
    again: 3,                 // monedes a partir d'aleshores (i no compta per al cofre)
    page: 20, week: 30,       // pàgina de l'àlbum plena; 5 reptes del dia en una setmana
    chest: [5, 10, 15],       // monedes que poden sortir d'un cofre
    collect: 0.45, item: 0.2, // probabilitat que hi surti un adhesiu màgic o una carta, o un objecte de la botiga (la resta, monedes)
    giftMax: 40,              // preu màxim d'un objecte regalat
  };

  const MEDALS = [
    { id: 'first', icon: '🌟', name: 'Primera aventura', desc: 'Has acabat la primera activitat.', en: 'First adventure', enDesc: 'You finished your first activity.', test: (s) => s.history.length >= 1 },
    { id: 'ten', icon: '🏅', name: 'Exploradora', nameM: 'Explorador', desc: '10 activitats acabades.', en: 'Explorer', enDesc: '10 activities finished.', test: (s) => s.history.length >= 10 },
    { id: 'fifty', icon: '🏆', name: 'Gran exploradora', nameM: 'Gran explorador', desc: '50 activitats acabades.', en: 'Great explorer', enDesc: '50 activities finished.', test: (s) => s.history.length >= 50 },
    { id: 'hundred', icon: '👑', name: 'Reina de l\'aventura', nameM: 'Rei de l\'aventura', desc: '100 activitats acabades.', en: 'Queen of adventure', enM: 'King of adventure', enDesc: '100 activities finished.', test: (s) => s.history.length >= 100 },
    { id: 'three', icon: '⭐', name: 'Tres estrelles', desc: 'Una activitat amb tres estrelles.', en: 'Three stars', enDesc: 'An activity with three stars.', test: (s) => s.history.some((h) => h.stars === 3) },
    { id: 'en5', icon: '🗽', name: 'Hello, world!', desc: '5 parades del món de l\'anglès.', en: 'Hello, world!', enDesc: '5 stops in the world of English.', test: (s) => Object.keys(s.progress.en).length >= 5 },
    { id: 'math5', icon: '🧮', name: 'Matemàtica', nameM: 'Matemàtic', desc: '5 parades del món dels números.', en: 'Mathematician', enDesc: '5 stops in the world of numbers.', test: (s) => Object.keys(s.progress.math).length >= 5 },
    { id: 'read5', icon: '📚', name: 'Lectora', nameM: 'Lector', desc: '5 parades del món de les lletres.', en: 'Reader', enDesc: '5 stops in the world of letters.', test: (s) => Object.keys(s.progress.read).length >= 5 },
    { id: 'en15', icon: '🦅', name: 'American explorer', desc: '15 parades del món de l\'anglès.', en: 'American explorer', enDesc: '15 stops in the world of English.', test: (s) => Object.keys(s.progress.en).length >= 15 },
    { id: 'math15', icon: '🏔️', name: 'Escaladora de números', nameM: 'Escalador de números', desc: '15 parades del món dels números.', en: 'Number climber', enDesc: '15 stops in the world of numbers.', test: (s) => Object.keys(s.progress.math).length >= 15 },
    { id: 'read15', icon: '🏰', name: 'Guardiana del castell', nameM: 'Guardià del castell', desc: '15 parades del món de les lletres.', en: 'Castle guardian', enDesc: '15 stops in the world of letters.', test: (s) => Object.keys(s.progress.read).length >= 15 },
    { id: 'logic5', icon: '🧩', name: 'Pensadora', nameM: 'Pensador', desc: '5 parades del món de la lògica.', en: 'Thinker', enDesc: '5 stops in the world of logic.', test: (s) => Object.keys(s.progress.logic || {}).length >= 5 },
    { id: 'logic25', icon: '🤖', name: 'Programadora de robots', nameM: 'Programador de robots', desc: '25 parades del món de la lògica.', en: 'Robot programmer', enDesc: '25 stops in the world of logic.', test: (s) => Object.keys(s.progress.logic || {}).length >= 25 },
    { id: 'feel5', icon: '🌱', name: 'Jardinera de les emocions', nameM: 'Jardiner de les emocions', desc: '5 parades del jardí de les emocions.', en: 'Feelings gardener', enDesc: '5 stops in the garden of feelings.', test: (s) => Object.keys(s.progress.feel || {}).length >= 5 },
    { id: 'feel20', icon: '💞', name: 'Cor gran', desc: '20 parades del jardí de les emocions.', en: 'Big heart', enDesc: '20 stops in the garden of feelings.', test: (s) => Object.keys(s.progress.feel || {}).length >= 20 },
    { id: 'sci5', icon: '🔬', name: 'Científica', nameM: 'Científic', desc: '5 parades del laboratori de la natura.', en: 'Scientist', enDesc: '5 stops in the nature lab.', test: (s) => Object.keys(s.progress.sci || {}).length >= 5 },
    { id: 'soc5', icon: '🧭', name: 'Exploradora del barri', nameM: 'Explorador del barri', desc: '5 parades del món de la gent i els llocs.', en: 'Neighborhood explorer', enDesc: '5 stops in the world of people and places.', test: (s) => Object.keys(s.progress.soc || {}).length >= 5 },
    { id: 'robot5', icon: '⚙️', name: 'Enginyera de robots', nameM: 'Enginyer de robots', desc: '5 parades del taller dels robots.', en: 'Robot engineer', enDesc: '5 stops in the robot workshop.', test: (s) => Object.keys(s.progress.robot || {}).length >= 5 },
    { id: 'art5', icon: '🎨', name: 'Artista', desc: '5 parades del taller de l\'art i la música.', en: 'Artist', enDesc: '5 stops in the art and music studio.', test: (s) => Object.keys(s.progress.art || {}).length >= 5 },
    { id: 'abac5', icon: '🧮', name: 'Mans d\'àbac', desc: '5 parades del món de l\'àbac.', en: 'Abacus hands', enDesc: '5 stops in the world of the abacus.', test: (s) => Object.keys(s.progress.abac || {}).length >= 5 },
    { id: 'abacAll', icon: '🏆', name: 'Mestra de l\'àbac', nameM: 'Mestre de l\'àbac', desc: 'Has obert l\'última porta del món de l\'àbac.', en: 'Abacus master', enDesc: 'You opened the last door in the world of the abacus.', test: (s) => !!(s.progress.abac || {})['ab-gate-7'] },
    { id: 'math40', icon: '🏰', name: 'Reina dels números', nameM: 'Rei dels números', desc: '40 parades del món dels números.', en: 'Queen of numbers', enM: 'King of numbers', enDesc: '40 stops in the world of numbers.', test: (s) => Object.keys(s.progress.math).length >= 40 },
    { id: 'read40', icon: '🐲', name: 'Gran lectora', nameM: 'Gran lector', desc: '40 parades del món de les lletres.', en: 'Great reader', enDesc: '40 stops in the world of letters.', test: (s) => Object.keys(s.progress.read).length >= 40 },
    { id: 'en40', icon: '🗽', name: 'Star of New York', desc: '40 parades del món de l\'anglès.', en: 'Star of New York', enDesc: '40 stops in the world of English.', test: (s) => Object.keys(s.progress.en).length >= 40 },
    { id: 'all100', icon: '🌍', name: 'Viatgera dels quatre mons', nameM: 'Viatger dels quatre mons', desc: '100 parades entre tots els mons.', en: 'Traveler of the four worlds', enDesc: '100 stops in all the worlds.', test: (s) => OM.curriculum.AREAS.reduce((t, a) => t + Object.keys(s.progress[a] || {}).length, 0) >= 100 },
    { id: 'stories3', icon: '📖', name: 'Devoradora de contes', nameM: 'Devorador de contes', desc: 'Has escoltat 3 contes.', en: 'Story lover', enDesc: 'You listened to 3 stories.', test: (s) => s.history.filter((h) => h.kind === 'story').length >= 3 },
    { id: 'songs3', icon: '🎤', name: 'Cantant', desc: 'Has cantat 3 cançons.', en: 'Singer', enDesc: 'You sang 3 songs.', test: (s) => s.history.filter((h) => h.kind === 'song').length >= 3 },
    { id: 'gates', icon: '🚪', name: 'Obridora de portes', nameM: 'Obridor de portes', desc: 'Has obert 3 portes del mapa.', en: 'Door opener', enDesc: 'You opened 3 doors on the map.', test: (s) => s.history.filter((h) => h.kind === 'gate').length >= 3 },
    { id: 'games', icon: '🎮', name: 'Jugadora', nameM: 'Jugador', desc: 'Has jugat a 5 minijocs.', en: 'Gamer', enDesc: 'You played 5 mini-games.', test: (s) => s.history.filter((h) => h.kind === 'game').length >= 5 },
    { id: 'days5', icon: '📅', name: 'Cinc dies d\'aventura', desc: 'Has jugat 5 dies diferents.', en: 'Five days of adventure', enDesc: 'You played on 5 different days.', test: (s) => s.meta.days.length >= 5 },
    { id: 'days20', icon: '🗓️', name: 'Vint dies d\'aventura', desc: 'Has jugat 20 dies diferents.', en: 'Twenty days of adventure', enDesc: 'You played on 20 different days.', test: (s) => s.meta.days.length >= 20 },
    { id: 'shop', icon: '🛍️', name: 'Primera compra', desc: 'Has comprat a la botiga.', en: 'First purchase', enDesc: 'You bought something at the store.', test: () => false },   // v2.12: la dona buy() (els objectes dels cofres no són compres)
    { id: 'house', icon: '🏡', name: 'Decoradora', nameM: 'Decorador', desc: 'Has decorat la casa amb 5 objectes.', en: 'Decorator', enDesc: 'You decorated your house with 5 things.', test: (s) => s.inventory.house.items.length >= 5 },
    { id: 'master', icon: '💎', name: 'Experta', nameM: 'Expert', desc: 'Has dominat 5 conceptes.', en: 'Expert', enDesc: 'You mastered 5 skills.', test: (s) => Object.keys(s.mastery).filter((k) => OM.adaptive.status(k) === 'assolit').length >= 5 },
    { id: 'daily', icon: '🎁', name: 'Repte del dia', desc: 'Has fet un repte del dia.', en: 'Daily challenge', enDesc: 'You did a daily challenge.', test: (s) => s.history.some((h) => h.kind === 'daily') },
    // v2.12
    { id: 'chest1', icon: '🗝️', name: 'Caçadora de tresors', nameM: 'Caçador de tresors', desc: 'Has obert el primer cofre sorpresa.', en: 'Treasure hunter', enDesc: 'You opened your first surprise chest.', test: (s) => (s.chest.opened || 0) >= 1 },
    { id: 'chest10', icon: '💰', name: 'Deu cofres', desc: 'Has obert 10 cofres sorpresa.', en: 'Ten chests', enDesc: 'You opened 10 surprise chests.', test: (s) => (s.chest.opened || 0) >= 10 },
    { id: 'page1', icon: '📒', name: 'Pàgina completa', desc: 'Has omplert una pàgina de l\'àlbum.', en: 'Full page', enDesc: 'You filled a page of your album.', test: (s) => Object.keys(s.album || {}).length >= 1 },
    { id: 'page5', icon: '📚', name: 'Col·leccionista', desc: 'Has omplert 5 pàgines de l\'àlbum.', en: 'Collector', enDesc: 'You filled 5 pages of your album.', test: (s) => Object.keys(s.album || {}).length >= 5 },
    { id: 'magic10', icon: '✨', name: 'Adhesius màgics', desc: 'Tens 10 adhesius màgics.', en: 'Magic stickers', enDesc: 'You have 10 magic stickers.', test: (s) => Object.keys(s.magic || {}).length >= 10 },
    { id: 'grow2', icon: '🐉', name: 'Drac jove', desc: 'El teu drac ha crescut fins a ser jove.', en: 'Young dragon', enDesc: 'Your dragon grew up to be a young dragon.', test: (s) => stageOf(levelOf(s.wallet.xp)) >= 2 },
    { id: 'grow4', icon: '🌟', name: 'Drac llegendari', desc: 'El teu drac és llegendari.', en: 'Legendary dragon', enDesc: 'Your dragon is legendary.', test: (s) => stageOf(levelOf(s.wallet.xp)) >= 4 },
    // v2.13
    { id: 'sky3', icon: '🌌', name: 'Caçadora d\'estrelles', nameM: 'Caçador d\'estrelles', desc: 'Has encès 3 constel·lacions.', en: 'Star catcher', enDesc: 'You lit up 3 constellations.', test: (s) => Object.keys(s.sky || {}).length >= 3 },
    { id: 'egg1', icon: '🥚', name: 'Ou sorpresa', desc: 'Ha nascut la primera criatura.', en: 'Surprise egg', enDesc: 'Your first creature hatched.', test: (s) => Object.keys((s.egg || {}).hatched || {}).length >= 1 },
    { id: 'egg8', icon: '🐾', name: 'Cuidadora d\'animals', nameM: 'Cuidador d\'animals', desc: 'Han nascut 8 criatures diferents.', en: 'Animal keeper', enDesc: '8 different creatures hatched.', test: (s) => Object.keys((s.egg || {}).hatched || {}).length >= 8 },
    { id: 'week1', icon: '📅', name: 'Setmana completa', desc: 'Has fet el repte del dia 5 dies d\'una setmana.', en: 'Full week', enDesc: 'You did the daily challenge on 5 days in one week.', test: (s) => Object.keys(s.weeks || {}).length >= 1 },
    { id: 'goal1', icon: '🎯', name: 'Objectiu aconseguit', desc: 'Has arribat a un premi pactat amb la família.', en: 'Goal reached', enDesc: 'You reached a reward you agreed on with your family.', test: (s) => (s.goals || []).some((g) => g.reached) },
    { id: 'weekly3', icon: '🗓️', name: 'Reptes de la setmana', desc: 'Has superat 3 reptes de la setmana.', en: 'Weekly challenges', enDesc: 'You completed 3 weekly challenges.', test: (s) => Object.keys(s.weekly || {}).length >= 3 },
    { id: 'cards10', icon: '🃏', name: 'Col·lecció de cartes', desc: 'Tens 10 cartes de curiositats.', en: 'Card collection', enDesc: 'You have 10 fact cards.', test: (s) => Object.keys(s.cards || {}).length >= 10 },
  ];

  /* ---------- v2.12: el drac creix ---------- */
  // Nivell a partir del qual comença cada etapa (nivell 4 ≈ 15 activitats, 7 ≈ 60, 11 ≈ 170, 16 ≈ 390).
  const STAGES = [
    { lvl: 1, ca: ['dragoneta', 'dragonet'], en: 'baby dragon' },
    { lvl: 4, ca: ['dragona petita', 'drac petit'], en: 'little dragon' },
    { lvl: 7, ca: ['dragona jove', 'drac jove'], en: 'young dragon' },
    { lvl: 11, ca: ['dragona gran', 'drac gran'], en: 'big dragon' },
    { lvl: 16, ca: ['dragona llegendària', 'drac llegendari'], en: 'legendary dragon' },
  ];
  function stageOf(level) { let i = 0; STAGES.forEach((s, k) => { if (level >= s.lvl) i = k; }); return i; }

  /* ---------- v2.12: adhesius màgics (només surten dels cofres) ---------- */
  const MAGIC = [
    ['🦄', 'Unicorn', 'Unicorn'], ['🐉', 'Drac verd', 'Green dragon'], ['🌈', 'Arc de Sant Martí', 'Rainbow'], ['🦋', 'Papallona', 'Butterfly'],
    ['🐙', 'Pop', 'Octopus'], ['🦖', 'Dinosaure', 'Dinosaur'], ['🪐', 'Planeta', 'Planet'], ['🧚', 'Fada', 'Fairy'], ['🌟', 'Estrella brillant', 'Shiny star'],
    ['🍭', 'Piruleta', 'Lollipop'], ['🦚', 'Paó', 'Peacock'], ['🐬', 'Dofí', 'Dolphin'], ['🦜', 'Lloro', 'Parrot'], ['🌺', 'Flor', 'Flower'],
    ['🍄', 'Bolet', 'Mushroom'], ['🐞', 'Marieta', 'Ladybug'], ['🦔', 'Eriçó', 'Hedgehog'], ['🐳', 'Balena', 'Whale'], ['🦩', 'Flamenc', 'Flamingo'],
    ['🐢', 'Tortuga', 'Turtle'], ['🎠', 'Cavallet', 'Carousel horse'], ['🧁', 'Magdalena', 'Cupcake'], ['🦁', 'Lleó', 'Lion'], ['🐼', 'Panda', 'Panda'],
    ['🦊', 'Guineu', 'Fox'], ['🐧', 'Pingüí', 'Penguin'], ['🦉', 'Mussol', 'Owl'], ['🌙', 'Lluna', 'Moon'], ['☄️', 'Cometa', 'Comet'], ['🔮', 'Bola màgica', 'Magic ball'],
  ].map(([icon, name, en], i) => ({ id: 'mg' + i, icon, name, en }));

  /* ---------- v2.12: àlbum per pàgines ---------- */
  const PAGE = 12;   // adhesius per pàgina
  /** Pàgines d'un món i curs: parades del curs (sense les desactivades), en l'ordre del mapa, de 12 en 12. */
  function pages(area, g) {
    const C = OM.curriculum, dis = OM.store.state.settings.disabled || [];
    const list = C.worlds[area].units.filter((u) => u.g === g && !dis.includes(u.id)).sort((a, b) => a.index - b.index);
    const out = [];
    for (let i = 0; i < list.length; i += PAGE) out.push({ key: area + '.' + g + '.' + (i / PAGE), area, g, n: i / PAGE, units: list.slice(i, i + PAGE) });
    return out;
  }
  const pageOf = (u) => pages(u.area, u.g).find((p) => p.units.some((x) => x.id === u.id)) || null;
  const pageFull = (p, st) => p.units.every((u) => st.stickers[u.id]);

  /* ---------- v2.13: cel d'estrelles, ous, setmana del repte del dia, premis pactats, reptes de la setmana i cartes ---------- */
  const RD = () => OM.content.rewards;
  const HATCH = 6;        // activitats perquè es desclogui un ou
  const WEEK_GOAL = 5;    // dies de repte del dia en una setmana (de dilluns a diumenge) per al premi de la setmana
  /** Dilluns de la setmana (AAAA-MM-DD), que fa de clau de la setmana. */
  function weekKey(d) { d = d ? new Date(d) : new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return U.dayKey(d); }
  function weekDays(wk) { const d0 = new Date((wk || weekKey()) + 'T12:00'); return [0, 1, 2, 3, 4, 5, 6].map((i) => { const d = new Date(d0); d.setDate(d0.getDate() + i); return U.dayKey(d); }); }
  /** Cursos de 3r a 6è: reptes de la setmana i cartes. */
  const isBig = () => { const C = OM.curriculum; return C.GRADES.indexOf(C.grade()) >= 5; };
  const WEEKLY = [
    { id: 'acts10', n: 10, icon: '🎯', ca: 'Fes 10 activitats', en: 'Do 10 activities', count: (h) => h.length },
    { id: 'three4', n: 4, icon: '⭐', ca: 'Aconsegueix 3 estrelles en 4 activitats', en: 'Get 3 stars in 4 activities', count: (h) => h.filter((x) => x.stars === 3).length },
    { id: 'worlds3', n: 3, icon: '🗺️', ca: 'Juga en 3 mons diferents', en: 'Play in 3 different worlds', count: (h) => new Set(h.filter((x) => OM.curriculum.AREAS.includes(x.area)).map((x) => x.area)).size },
    { id: 'new2', n: 2, icon: '🆕', ca: 'Fes 2 parades noves', en: 'Play 2 new stops', count: (h, s, days) => Object.values(s.stickers).filter((t) => days.includes(U.dayKey(t))).length },
    { id: 'daily3', n: 3, icon: '🎁', ca: 'Fes el repte del dia 3 dies', en: 'Do the daily challenge on 3 days', count: (h, s, days) => days.filter((d) => s.dailyLog[d]).length },
    { id: 'perfect5', n: 5, icon: '💯', ca: 'Acaba 5 activitats sense cap error', en: 'Finish 5 activities with no mistakes', count: (h) => h.filter((x) => x.n > 0 && !x.errors).length },
  ];
  /** Els 3 reptes d'una setmana (sempre els mateixos per a la mateixa setmana). */
  function weeklyOf(wk) {
    let seed = 0; for (const ch of wk) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0;
    const pool = WEEKLY.slice();
    for (let i = pool.length - 1; i > 0; i--) { seed = (seed * 1103515245 + 12345) >>> 0; const j = seed % (i + 1); [pool[i], pool[j]] = [pool[j], pool[i]]; }
    return pool.slice(0, 3);
  }
  /** Estat dels reptes d'aquesta setmana: [{ch, have, done}]. */
  function weeklyStatus(s, wk) {
    s = s || OM.store.state; wk = wk || weekKey();
    const days = weekDays(wk), h = s.history.filter((x) => days.includes(U.dayKey(x.t)));
    return weeklyOf(wk).map((ch) => ({ ch, have: Math.min(ch.n, ch.count(h, s, days)), done: !!s.weekly[wk + '|' + ch.id] }));
  }
  /** Criatura del pròxim ou: una que encara no hagi nascut (si ja han nascut totes, qualsevol). */
  function nextCreature(st) {
    const all = RD().CREATURES, left = all.filter((c) => !st.egg.hatched[c.id]);
    return U.pick(left.length ? left : all).id;
  }
  const creature = (id) => RD().CREATURES.find((c) => c.id === id) || null;
  /** Progrés d'un premi pactat amb els pares (estrelles guanyades des que es va crear). */
  const goalHave = (g, s) => Math.max(0, Math.min(g.stars, (s || OM.store.state).wallet.stars - (g.base || 0)));

  function levelOf(xp) { return Math.floor(Math.sqrt((xp || 0) / 60)) + 1; }
  function xpForLevel(l) { return (l - 1) * (l - 1) * 60; }

  const R = {
    ECO, MEDALS, STAGES, MAGIC, PAGE, stageOf, pages, pageOf,
    stage: () => stageOf(levelOf(OM.store.state.wallet.xp)),
    HATCH, WEEK_GOAL, WEEKLY, weekKey, weekDays, weeklyOf, weeklyStatus, isBig, creature, goalHave,
    stageName: (i) => OM.Lt(OM.PG(STAGES[i].ca[0], STAGES[i].ca[1]), STAGES[i].en),
    medalName: (m) => OM.G(m.name, m.nameM || m.name),
    medalNameEn: (m) => (OM.isBoy() && m.enM) || m.en || m.name,
    levelOf, xpForLevel,

    stars(n, first) {
      if (!n) return 1;
      const r = first / n;
      return r >= 0.85 ? 3 : r >= 0.55 ? 2 : 1;
    },

    /** Tria i dona el premi d'un cofre. Retorna {type: 'item'|'magic'|'coins', item?, magic?, coins?, medals}. */
    openChest() {
      const s = OM.store.state;
      if (!(s.chest.pending > 0)) return null;
      const lvl = levelOf(s.wallet.xp);
      // Objectes que encara no té, barats i a l'abast del nivell. (v2.27: tampoc es repeteixen els mobles.)
      const items = OM.shop ? OM.shop.CATALOG.filter((it) => it.price > 0 && it.price <= ECO.giftMax && OM.shop.available(it, lvl) && !s.inventory.owned.includes(it.id)) : [];
      const magic = MAGIC.filter((m) => !s.magic[m.id]);
      // v2.13: de 3r a 6è, en lloc d'adhesius màgics hi surten cartes de curiositats (mentre en quedin).
      const cards = isBig() ? RD().CARDS.filter((c) => !s.cards[c.id]) : [];
      const roll = Math.random();
      let prize;
      if (roll < ECO.collect && cards.length) prize = { type: 'card', card: U.pick(cards) };
      else if (roll < ECO.collect && magic.length) prize = { type: 'magic', magic: U.pick(magic) };
      else if (roll >= ECO.collect && roll < ECO.collect + ECO.item && items.length) {
        // Millor una cosa nova per al drac (si n'hi ha) que un moble.
        const pet = items.filter((it) => it.type !== 'furn');
        prize = { type: 'item', item: U.pick(pet.length && Math.random() < 0.6 ? pet : items) };
      } else prize = { type: 'coins', coins: U.pick(ECO.chest) };
      prize.medals = [];
      OM.store.change((st) => {
        st.chest.pending--; st.chest.opened++;
        if (prize.type === 'magic') st.magic[prize.magic.id] = Date.now();
        else if (prize.type === 'card') st.cards[prize.card.id] = Date.now();
        else if (prize.type === 'coins') st.wallet.coins += prize.coins;
        else {
          const it = prize.item;
          if (!st.inventory.owned.includes(it.id)) st.inventory.owned.push(it.id);
          if (it.type === 'furn') st.inventory.house.items.push({ id: it.id, x: 45 + Math.random() * 10, y: 55 + Math.random() * 10, placed: false, r: st.inventory.house.room || 0 });
        }
        MEDALS.forEach((m) => { if (!st.medals[m.id] && m.test(st)) { st.medals[m.id] = Date.now(); prize.medals.push(m); } });
      }, { now: true, reason: 'cofre' });
      return prize;
    },

    /** v2.27: aquesta activitat dona totes les monedes? Sí els primers cops del dia i sempre que es millorin les estrelles. */
    paysFull(res, stars) {
      const s = OM.store.state, key = res.unit ? res.unit.id : res.kind, today = U.dayKey();
      let n = 0;
      for (let i = s.history.length - 1; i >= 0; i--) {
        const h = s.history[i], day = U.dayKey(h.t);
        if (day < today) break;   // les de després d'avui (un dispositiu amb el rellotge avançat) se salten
        if (day === today && h.unit === key && h.area === res.area) n++;   // `area`: practicar i les proves de nivell tenen la mateixa clau a tots els mons
      }
      if (res.kind === 'daily') return n < 1;
      const p = res.unit && (s.progress[res.unit.area] || {})[res.unit.id];
      return n < ECO.full || !!(p && stars > p.stars);
    },

    /** Registra el final d'una activitat i atorga les recompenses. */
    finish(res) {
      const s = OM.store.state;
      const stars = res.stars != null ? res.stars : R.stars(res.n, res.first);
      const full = R.paysFull(res, stars);
      const coins = full ? ECO.base + stars * ECO.star + (res.bonus || 0) : ECO.again;
      const xp = 10 + stars * 5 + (res.first || 0) * 2;
      const before = levelOf(s.wallet.xp);
      const out = { stars, coins, xp, full, medals: [], sticker: null, stickerUnit: null, levelUp: 0, chest: 0, page: null, sky: [], hatched: null, egg: null, week: false, dailyWeek: 0, goals: [], weekly: [] };
      OM.store.change((st) => {
        st.wallet.stars += stars;
        st.wallet.coins += coins;
        st.wallet.xp += xp;
        if (res.unit) {
          if (!st.progress[res.unit.area]) st.progress[res.unit.area] = {};   // àrees noves (v2.3+)
          const p = st.progress[res.unit.area][res.unit.id] || { stars: 0, best: 0, plays: 0 };
          const firstTime = !p.plays;
          p.plays++;
          p.stars = Math.max(p.stars, stars);
          p.last = Date.now();
          st.progress[res.unit.area][res.unit.id] = p;
          if (firstTime && !st.stickers[res.unit.id]) {
            st.stickers[res.unit.id] = Date.now(); out.sticker = res.unit.icon; out.stickerUnit = res.unit.id;   // v2.14: per dibuixar l'heroi o el cromo
            // v2.12: pàgina de l'àlbum completa → monedes (`ECO.page`) i un cofre (un sol cop per pàgina).
            const pg = res.unit.g ? pageOf(res.unit) : null;
            if (pg && !st.album[pg.key] && pageFull(pg, st)) {
              st.album[pg.key] = Date.now(); st.wallet.coins += ECO.page; st.chest.pending++; out.chest++;
              out.page = pg;
            }
          }
        }
        // v2.12: cofre sorpresa cada 3 activitats i amb el primer repte del dia.
        if (full) {
          st.chest.n++;
          if (st.chest.n % 3 === 0) { st.chest.pending++; out.chest++; }
        }
        if (res.kind === 'daily' && !(st.daily.date === U.dayKey() && st.daily.done)) { st.chest.pending++; out.chest++; }
        st.history.push({
          t: Date.now(), area: res.area, unit: res.unit ? res.unit.id : res.kind, kind: res.kind, concept: res.concept || '',
          dur: Math.round(res.dur || 0), n: res.n || 0, first: res.first || 0, hints: res.hints || 0, errors: res.errors || 0, stars,
          lv: res.level || 0,
        });
        if (st.history.length > 4000) st.history.splice(0, st.history.length - 4000);
        const now = Date.now();
        // v2.13 D: constel·lacions. Les que s'encenen amb aquesta activitat donen un cofre; les que ja tocaven d'abans (progrés
        // anterior a la 2.13) s'encenen sense cofre.
        const before = st.wallet.stars - stars;
        RD().SKY.forEach((c) => {
          if (st.sky[c.id] || st.wallet.stars < c.stars) return;
          st.sky[c.id] = now;
          if (before < c.stars) { st.chest.pending++; out.chest++; out.sky.push(c); }
        });
        // v2.13 E: l'ou es desclou cada HATCH activitats; la criatura va a la casa.
        if (!st.egg.cur || !creature(st.egg.cur)) st.egg.cur = nextCreature(st);
        st.egg.n++;
        if (st.egg.n >= HATCH) {
          const c = creature(st.egg.cur);
          if (!st.egg.hatched[c.id]) st.egg.hatched[c.id] = now;
          st.inventory.house.items.push({ id: 'crea-' + c.id, x: 30 + Math.random() * 40, y: 62 + Math.random() * 14, placed: true, r: st.inventory.house.room || 0 });
          out.hatched = c;
          st.egg.cur = nextCreature(st); st.egg.n = 0;
        }
        out.egg = { cur: st.egg.cur, n: st.egg.n };
        // v2.13 G: calendari del repte del dia; 5 dies d'una setmana → monedes (`ECO.week`) i un cofre.
        if (res.kind === 'daily') {
          const today = U.dayKey(), wk = weekKey();
          if (!st.dailyLog[today]) st.dailyLog[today] = now;
          out.dailyWeek = weekDays(wk).filter((d) => st.dailyLog[d]).length;
          if (out.dailyWeek >= WEEK_GOAL && !st.weeks[wk]) { st.weeks[wk] = now; st.wallet.coins += ECO.week; st.chest.pending++; out.chest++; out.week = true; }
        }
        // v2.13 I: premis pactats amb els pares.
        (st.goals || []).forEach((g) => { if (!g.reached && !g.given && goalHave(g, st) >= g.stars) { g.reached = now; out.goals.push(g); } });
        // v2.13 J: reptes de la setmana (3r–6è).
        if (isBig()) {
          const wk = weekKey();
          weeklyStatus(st, wk).forEach((w) => { if (!w.done && w.have >= w.ch.n) { st.weekly[wk + '|' + w.ch.id] = now; st.chest.pending++; out.chest++; out.weekly.push(w.ch); } });
        }
        // v2.10.1: el dia compta quan es fa una activitat (abans només en obrir l'app: si quedava oberta d'un dia per l'altre, no comptava).
        OM.store.markDay();
        const d = OM.store.day();
        d.acts++; d.ex += res.n || 0; d.first += res.first || 0; d.hints += res.hints || 0; d.errors += res.errors || 0;
        MEDALS.forEach((m) => { if (!st.medals[m.id] && m.test(st)) { st.medals[m.id] = Date.now(); out.medals.push(m); } });
      }, { now: true, reason: 'activitat' });
      const after = levelOf(s.wallet.xp);
      if (after > before) out.levelUp = after;
      // Instantània de seguretat com a màxim cada 30 minuts d'ús.
      if (Date.now() - (s.meta.lastSnapshot || 0) > 30 * 60e3) OM.store.snapshot('després d\'una activitat');
      return out;
    },
  };

  OM.rewards = R;
})();
