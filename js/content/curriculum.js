/* Currículum: unitats (parades del mapa) de cada món, en ordre de progressió.
 * Per afegir contingut nou n'hi ha prou d'afegir una entrada aquí (vegeu docs/AMPLIAR.md).
 *
 * Tipus d'unitat (kind):
 *   lesson → sessió curta d'exercicis generats per `gen` amb el concepte `concept`
 *   gate   → porta/obstacle: repàs barrejat de les lliçons anteriors del mateix món
 *   story  → conte narrat amb preguntes de comprensió
 *   song   → cançó original amb lletra ressaltada i preguntes
 *   talk   → conversa interactiva amb un personatge (anglès)
 *   game   → minijoc de teclat (jump = plataformes, balloons = globus, maze = laberint) */
(function () {
  'use strict';
  const OM = window.OM;

  const L = (id, title, icon, concept, gen, extra) => Object.assign({ id, kind: 'lesson', title, icon, concept, gen }, extra || {});
  const gate = (id, title, icon) => ({ id, kind: 'gate', title, icon });
  const story = (id, storyId, icon) => ({ id, kind: 'story', story: storyId, title: 'Conte', icon: icon || '📖' });
  const song = (id, songId, icon) => ({ id, kind: 'song', song: songId, title: 'Cançó', icon: icon || '🎵' });
  const talk = (id, talkId, icon) => ({ id, kind: 'talk', talk: talkId, title: 'Conversa', icon: icon || '💬' });
  const game = (id, g, title, icon) => ({ id, kind: 'game', game: g, title, icon });

  const en = (id, theme, title, icon) => L(id, title, icon, 'en.' + theme, 'en.vocab', { theme });
  // v2.11: constructors de les parades de l'ampliació (bancs de js/content/plus-*.js, contes i temes d'anglès), sempre amb curs i `added`.
  const X = (id, title, icon, g, extra) => L(id, title, icon, 'px.' + id, 'px', Object.assign({ g, bank: id, added: '2.11' }, extra || {}));
  const S = (id, storyId, icon, g) => Object.assign(story(id, storyId, icon), { g, added: '2.11' });
  const E = (id, theme, title, icon, g) => Object.assign(en(id, theme, title, icon), { g, added: '2.11' });

  // v2.18: lliçons del món de l'àbac (g = etapa).
  const A = (id, title, icon, c, g) => L(id, title, icon, 'abac.' + c, 'abac', { g });

  const worlds = {
    en: {
      id: 'en', title: 'El món de l\'anglès', titleEn: 'The world of English', sub: 'American English Adventure', icon: '🗽', color: '#2f7cf6', bg: 'world-en',
      deco: ['🗽', '🌉', '🚕', '🏙️', '🌭', '🎡', '🚢', '🏈', '🌵', '🦅'],
      units: [
        en('en-greetings', 'greetings', 'Hello!', '👋'), en('en-colors', 'colors', 'Colors', '🎨'), en('en-numbers', 'numbers', 'Numbers', '🔢'),
        song('en-song-colors', 'song-colors', '🌈'), en('en-animals', 'animals', 'Animals', '🐶'), gate('en-gate-1', 'El pont de Hello', '🌉'),
        en('en-food', 'food', 'Food', '🍎'), story('en-story-1', 'en-story-1', '⚽'), en('en-body', 'body', 'My Body', '🖐️'),
        talk('en-talk-hello', 'talk-hello', '🦊'), en('en-family', 'family', 'Family', '👨‍👩‍👧'), game('en-jump', 'jump', 'Jump & Catch', '🦘'),
        en('en-clothes', 'clothes', 'Clothes', '👕'), song('en-song-count', 'song-count', '⭐'), en('en-emotions', 'emotions', 'Feelings', '😀'),
        gate('en-gate-2', 'La porta del gratacel', '🏙️'), en('en-house', 'house', 'My House', '🏠'), en('en-objects', 'objects', 'Things', '🧸'),
        story('en-story-2', 'en-story-2', '🐻'), L('en-instr', 'Follow Me!', '🎯', 'en.instructions', 'en.instructions'), en('en-school', 'school', 'School', '🏫'),
        talk('en-talk-snack', 'talk-snack', '🐻'), en('en-transport', 'transport', 'Transportation', '🚗'), song('en-song-animals', 'song-animals', '🐮'),
        en('en-days', 'days', 'Days', '📅'), en('en-weather', 'weather', 'Weather', '🌦️'), L('en-arrows', 'Go Left, Go Right', '🧭', 'en.arrows', 'en.arrows'),
        talk('en-talk-feel', 'talk-feel', '🐰'), en('en-actions', 'actions', 'Actions', '🏃'), gate('en-gate-3', 'El vaixell de Nova York', '🚢'),
        story('en-story-3', 'en-story-3', '🌧️'), song('en-song-hello', 'song-hello', '👋'), talk('en-talk-park', 'talk-park', '🐵'),
        game('en-balloons', 'balloons', 'Word Balloons', '🎈'), story('en-story-4', 'en-story-4', '🚚'), song('en-song-days', 'song-days', '📅'),
        talk('en-talk-store', 'talk-store', '🐧'), story('en-story-5', 'en-story-5', '🎒'), song('en-song-weather', 'song-weather', '🌦️'),
        talk('en-talk-weather', 'talk-weather', '🐸'), game('en-maze', 'maze', 'Maze', '🌀'), story('en-story-6', 'en-story-6', '🚀'),
        // v2.0: noves parades (43-50)
        en('en-toys', 'toys', 'Toys', '🧸'), L('en-sort', 'Sort It!', '🗂️', 'en.sort', 'en.sort'),
        L('en-where', 'Where Is It?', '📦', 'en.prepositions', 'en.prep'), L('en-opposites', 'Big and Small', '🐘', 'en.opposites', 'en.opp'),
        en('en-nature', 'nature', 'Nature', '🌻'), L('en-match', 'Match It!', '🔗', 'en.match', 'en.match'),
        en('en-jobs', 'jobs', 'Jobs', '👩‍🚒'), gate('en-gate-4', 'L\'Estàtua de la Llibertat', '🗽'),
        // v2.7: cicle mitjà (3r–4t): llegir i escriure en anglès
        L('e3-read', 'Read and Choose', '📖', 'en.read3', 'e3.read', { g: 'p3' }), L('e3-spell', 'Spelling Bee', '🐝', 'en.spell3', 'e3.spell', { g: 'p3' }),
        L('e3-qa', 'Questions and Answers', '💬', 'en.qa', 'e3.qa', { g: 'p3' }), L('e3-days', 'Days of the Week', '📅', 'en.calendar', 'e3.calendar', { g: 'p3', mode: 'days' }),
        L('e3-order', 'Build the Sentence', '🧱', 'en.order3', 'e3.order', { g: 'p3' }), L('e3-grammar', 'Is, Are, Has, Have', '🔧', 'en.grammar', 'e3.grammar', { g: 'p3' }),
        Object.assign(gate('en-gate-5', 'El tren de la costa', '🚂'), { g: 'p3' }),
        L('e4-months', 'Months of the Year', '🗓️', 'en.calendar', 'e3.calendar', { g: 'p4', mode: 'months', lvlMin: 3 }), L('e4-spell', 'Spell It!', '✏️', 'en.spell3', 'e3.spell', { g: 'p4', lvlMin: 4 }),
        L('e4-grammar', 'Grammar Detective', '🕵️', 'en.grammar', 'e3.grammar', { g: 'p4', lvlMin: 3 }), L('e4-read', 'Picture Sentences', '🖼️', 'en.read3', 'e3.read', { g: 'p4', lvlMin: 3 }),
        L('e4-qa', 'Talk Time', '🗣️', 'en.qa', 'e3.qa', { g: 'p4', lvlMin: 3 }), L('e4-order', 'Sentence Train', '🚃', 'en.order3', 'e3.order', { g: 'p4', lvlMin: 3 }),
        Object.assign(gate('en-gate-6', 'El desert', '🌵'), { g: 'p4' }),
        // v2.8: cicle superior (5è–6è)
        L('e5-past', 'Past Simple', '⏪', 'en.past', 'e5.past', { g: 'p5' }), L('e5-compare', 'Bigger and Biggest', '🐘', 'en.compare', 'e5.compare', { g: 'p5' }),
        L('e5-read', 'Reading Time', '📖', 'en.read5', 'e5.read', { g: 'p5' }), L('e5-grammar', 'Grammar Review', '🔧', 'en.grammar', 'e3.grammar', { g: 'p5', lvlMin: 4 }),
        Object.assign(gate('en-gate-7', 'Els parcs nacionals', '🏞️'), { g: 'p5' }),
        L('e6-future', 'Going to and Will', '⏩', 'en.future', 'e5.future', { g: 'p6' }), L('e6-past', 'Irregular Verbs', '🔀', 'en.past', 'e5.past', { g: 'p6', lvlMin: 4 }),
        L('e6-read', 'Stories and Facts', '📰', 'en.read5', 'e5.read', { g: 'p6', lvlMin: 3 }), L('e6-qa', 'Conversations', '💬', 'en.qa', 'e3.qa', { g: 'p6', lvlMin: 5 }),
        Object.assign(gate('en-gate-8', 'El cel de les estrelles', '🌌'), { g: 'p6' }),
        // v2.11: més parades d'infantil (I3: 5, I4: 10, I5: 10)
        E('en-shapes', 'shapes', 'Shapes', '🔷', 'i3'), E('en-farm', 'farm', 'On the Farm', '🚜', 'i3'), E('en-bath', 'bath', 'Bath Time', '🛁', 'i3'),
        E('en-bedtime', 'bedtime', 'Bedtime', '🌙', 'i3'), X('en-big', 'Big and Small', '🐘', 'i3'),
        E('en-fruit', 'fruit', 'Fruit', '🍓', 'i4'), E('en-veggies', 'veggies', 'Vegetables', '🥕', 'i4'), E('en-sea', 'sea', 'Under the Sea', '🐙', 'i4'),
        E('en-bugs', 'bugs', 'Bugs', '🐞', 'i4'), E('en-playground', 'playground', 'At the Playground', '🛝', 'i4'), E('en-breakfast', 'breakfast', 'Breakfast', '🥞', 'i4'),
        E('en-birthday', 'birthday', 'Birthday Party', '🎂', 'i4'), S('en-story-7', 'en-story-7', '🐟', 'i4'), S('en-story-8', 'en-story-8', '🎂', 'i4'), X('en-sounds', 'Animal Sounds', '🐮', 'i4'),
        E('en-sports', 'sports', 'Sports', '⚽', 'i5'), E('en-music', 'music', 'Music', '🎸', 'i5'), E('en-places', 'places', 'Places in Town', '🏙️', 'i5'),
        E('en-seasons', 'seasons', 'Seasons', '🍂', 'i5'), E('en-wild', 'wild', 'Wild Animals', '🦓', 'i5'), E('en-space', 'space', 'Outer Space', '🚀', 'i5'),
        S('en-story-9', 'en-story-9', '⛄', 'i5'), S('en-story-10', 'en-story-10', '🦁', 'i5'), X('en-cando', 'I Can!', '💪', 'i5'), X('en-what', 'What Is It?', '❓', 'i5'),
        // v2.11: 5 parades més a 1r i 2n
        E('en-kitchen', 'kitchen', 'In the Kitchen', '🍳', 'p1'), E('en-camping', 'camping', 'Camping Trip', '⛺', 'p1'), X('en-read1', 'Read and Match', '📖', 'p1'),
        X('en-ing', 'What Are They Doing?', '🏊', 'p1'), S('en-story-11', 'en-story-11', '🐱', 'p1'),
        E('en-city', 'city', 'In the City', '🏙️', 'p2'), E('en-health', 'health', 'At the Doctor', '🩺', 'p2'), X('en-plural', 'One and Many', '🐾', 'p2'),
        X('en-read2', 'Read the Sentence', '📗', 'p2'), S('en-story-12', 'en-story-12', '🌻', 'p2'),
        // v2.11: 5 parades més a 3r i 4t
        X('e3-there', 'There Is, There Are', '🏠', 'p3'), X('e3-prep', 'Where Is It?', '📦', 'p3'), X('e3-routine', 'My Day', '⏰', 'p3'),
        X('e3-weather', 'Weather and Seasons', '🌦️', 'p3'), X('e3-have', 'Have and Has', '🐶', 'p3'),
        X('e4-clothes', 'What to Wear', '🧥', 'p4'), X('e4-cancan', 'Can or Can\'t?', '🐧', 'p4'), X('e4-jobs', 'Jobs', '🧑‍🚒', 'p4'),
        X('e4-time', 'What Time Is It?', '🕒', 'p4'), X('e4-likes', 'Likes and Dislikes', '🍦', 'p4'),
        // v2.11: 5 parades més a 5è i 6è
        X('e5-presprog', 'Right Now or Every Day?', '⏳', 'p5'), X('e5-quant', 'Much, Many, Some, Any', '🧮', 'p5'), X('e5-places', 'Around Town', '🏙️', 'p5'),
        X('e5-adverbs', 'How and How Often', '🏃', 'p5'), X('e5-idioms', 'Fun Expressions', '🌧️', 'p5'),
        X('e6-perfect', 'Have You Ever...?', '🌍', 'p6'), X('e6-modals', 'Must, Should, Might', '🪖', 'p6'), X('e6-passive', 'It Was Made By...', '⛪', 'p6'),
        X('e6-connect', 'And, But, So, Because', '🔗', 'p6'), X('e6-vocab', 'Word Power', '📚', 'p6'),
      ],
    },
    math: {
      id: 'math', title: 'El món dels números', titleEn: 'The world of numbers', sub: 'L\'aventura dels números', icon: '🏔️', color: '#f08c1a', bg: 'world-math',
      deco: ['🏔️', '🚂', '🐄', '🌻', '🏪', '🎪', '🧮', '⛺', '🌋', '🎠'],
      units: [
        L('m-count', 'Comptem!', '🍎', 'math.count', 'm.count'), L('m-numrec', 'Els números', '🔢', 'math.numrec', 'm.numrec'),
        L('m-match', 'La granja', '🐄', 'math.match', 'm.match'), L('m-compare', 'Més o menys', '⚖️', 'math.compare', 'm.compare'),
        game('m-balloons', 'balloons', 'Globus de números', '🎈'), gate('m-gate-1', 'El pont del riu', '🌉'),
        L('m-patterns', 'Sèries', '🔴', 'math.patterns', 'm.patterns'), L('m-shapes', 'Figures', '🔺', 'math.shapes', 'm.shapes'),
        L('m-order', 'El tren dels números', '🚂', 'math.order', 'm.order'), L('m-missing', 'Quin falta?', '❓', 'math.missing', 'm.missing'),
        L('m-add', 'Sumes', '➕', 'math.add', 'm.add'), game('m-jump', 'jump', 'Salta i suma', '🦘'),
        L('m-sub', 'Restes', '➖', 'math.sub', 'm.sub'), L('m-problems1', 'Problemes de sumar i restar', '🧺', 'math.problems1', 'm.problems1'),
        // v2.1: sumes i restes fins a 10 (I4), inserides darrere de parades ja jugades
        L('m-add10', 'Sumes fins al 10', '🍎', 'math.add10', 'm.add10', { added: '2.1' }), L('m-sub10', 'Restes fins al 10', '🍪', 'math.sub10', 'm.sub10', { added: '2.1' }),
        L('m-addsub10', 'Suma o resta?', '🔟', 'math.addsub10', 'm.addsub10', { added: '2.1' }),
        gate('m-gate-2', 'La cova del drac', '🐉'),
        L('m-space', 'On és?', '📦', 'math.space', 'm.space'), game('m-maze', 'maze', 'El laberint', '🌀'),
        L('m-double', 'Dobles i meitats', '🦋', 'math.double', 'm.double'), L('m-tens', 'Desenes i unitats', '🧱', 'math.tens', 'm.tens'),
        L('m-money', 'La botiga', '🏪', 'math.money', 'm.money'), L('m-clock', 'El rellotge', '⏰', 'math.clock', 'm.clock'),
        gate('m-gate-3', 'El cim de la muntanya', '🏔️'), L('m-problems', 'Problemes amb història', '📚', 'math.problems', 'm.problems'),
        L('m-mult', 'Grups iguals', '✖️', 'math.mult', 'm.mult'), game('m-jump2', 'jump', 'Salta i calcula', '🚀'),
        // v2.0: noves parades (26-50)
        L('m-count100', 'La taula del 100', '💯', 'math.count100', 'm2.count100'), L('m-skip', 'Salts de 2, 5 i 10', '🐸', 'math.skip', 'm2.skip'),
        L('m-numline', 'La recta numèrica', '📏', 'math.numline', 'm2.numline'), L('m-evenodd', 'Parells i senars', '🧦', 'math.evenodd', 'm2.evenodd'),
        L('m-bonds', 'Amics del 10', '🤝', 'math.bonds', 'm2.bonds'), gate('m-gate-4', 'El llac gelat', '🧊'),
        L('m-mental', 'Càlcul mental', '🧠', 'math.mental', 'm2.mental'), L('m-decomp', 'Descompon números', '🔨', 'math.decomp', 'm2.decomp'),
        L('m-place', 'Construeix el número', '🏗️', 'math.place', 'm2.place'), L('m-add2', 'Sumes grans', '➕', 'math.add2', 'm2.add2'),
        L('m-sub2', 'Restes grans', '➖', 'math.sub2', 'm2.sub2'), L('m-share', 'Repartim!', '🍪', 'math.share', 'm2.share'),
        L('m-groups', 'Files i grups', '🥚', 'math.groups', 'm2.groups'), L('m-length', 'Llarg i curt', '📐', 'math.length', 'm2.length'),
        L('m-weight', 'La balança', '⚖️', 'math.weight', 'm2.weight'), L('m-capacity', 'Quant hi cap?', '🥛', 'math.capacity', 'm2.capacity'),
        gate('m-gate-5', 'El circ dels números', '🎪'),
        L('m-clockset', 'Posa l\'hora', '🕰️', 'math.clockset', 'm2.clockset'), L('m-change', 'El canvi', '💶', 'math.change', 'm2.change'),
        L('m-chart', 'Gràfics', '📊', 'math.chart', 'm2.chart'), L('m-geometry', 'Figures i cossos', '🧊', 'math.geometry', 'm2.geometry'),
        L('m-order2', 'Ordena fins a 100', '🔢', 'math.order2', 'm2.order2'), L('m-problems2', 'Problemes de cada dia', '🛒', 'math.problems2', 'm2.problems2'),
        L('m-mult2', 'Taules del 2, 5 i 10', '✖️', 'math.mult2', 'm2.mult2'), gate('m-gate-6', 'El castell dels números', '🏰'),
        // v2.5: parades noves d'I3 i I5 (van al final de la regió del seu curs; no tanquen res)
        L('m-size', 'Gran o petit?', '🐘', 'math.size', 'm.size', { g: 'i3', added: '2.5' }), L('m-many', 'Molts o pocs?', '🧺', 'math.many', 'm.many', { g: 'i3', added: '2.5' }),
        L('m-dice', 'Els daus', '🎲', 'math.dice', 'm.dice', { g: 'i3', added: '2.5' }),
        L('m-ordinal', 'Primer, segon, tercer', '🚂', 'math.ordinal', 'm.ordinal', { g: 'i5', added: '2.5' }), L('m-before', 'Abans i després', '↔️', 'math.before', 'm.before', { g: 'i5', added: '2.5' }),
        L('m-days', 'Els dies de la setmana', '📅', 'math.days', 'm.days', { g: 'i5', added: '2.5' }), L('m-measure', 'Mesurem amb blocs', '📏', 'math.measure', 'm.measure', { g: 'i5', added: '2.5' }),
        // v2.7: cicle mitjà (3r–4t)
        L('m3-place', 'Milers, centenes, desenes', '🔢', 'math.place3', 'm3.place', { g: 'p3' }), L('m3-addsub', 'Sumes i restes portant', '➕', 'math.addsub3', 'm3.addsub', { g: 'p3' }),
        L('m3-tables', 'Les taules de multiplicar', '✖️', 'math.tables', 'm3.tables', { g: 'p3' }), L('m3-div', 'Repartim: la divisió', '➗', 'math.div', 'm3.div', { g: 'p3' }),
        L('m3-frac', 'Les fraccions', '🍕', 'math.frac', 'm3.frac', { g: 'p3' }), L('m3-time', 'Hores i minuts', '🕒', 'math.time3', 'm3.time', { g: 'p3' }),
        L('m3-measure', 'Metres, quilos i litres', '📏', 'math.measure3', 'm3.measure', { g: 'p3' }), L('m3-round', 'Arrodonim', '🎯', 'math.round', 'm3.round', { g: 'p3' }),
        L('m3-problems', 'Problemes de dos passos', '🧩', 'math.problems3', 'm3.problems', { g: 'p3' }),
        Object.assign(gate('m-gate-7', 'La porta dels milers', '🚪'), { g: 'p3' }),
        L('m4-place', 'Números fins al 99.999', '🔟', 'math.place3', 'm3.place', { g: 'p4', lvlMin: 4 }), L('m4-mult', 'Multipliquem', '🧮', 'math.mult3', 'm3.mult', { g: 'p4' }),
        L('m4-div', 'Divisions amb residu', '🍬', 'math.div', 'm3.div', { g: 'p4', lvlMin: 4 }), L('m4-tables', 'Taules difícils', '⚡', 'math.tables', 'm3.tables', { g: 'p4', lvlMin: 4 }),
        L('m4-frac', 'Fraccions d\'una quantitat', '🍫', 'math.frac', 'm3.frac', { g: 'p4', lvlMin: 4 }), L('m4-fraccmp', 'Quina fracció és més gran?', '⚖️', 'math.fraccmp', 'm3.fraccmp', { g: 'p4' }),
        L('m4-angles', 'Els angles', '📐', 'math.angles', 'm3.angles', { g: 'p4' }), L('m4-perimeter', 'Perímetre i àrea', '⬛', 'math.perimeter', 'm3.perimeter', { g: 'p4' }),
        L('m4-measure', 'Canvis d\'unitats', '⚖️', 'math.measure3', 'm3.measure', { g: 'p4', lvlMin: 4 }), L('m4-time', 'Quant dura?', '⏱️', 'math.time3', 'm3.time', { g: 'p4', lvlMin: 4 }),
        L('m4-problems', 'Grans problemes', '🏆', 'math.problems3', 'm3.problems', { g: 'p4', lvlMin: 4 }),
        Object.assign(gate('m-gate-8', 'La torre de les fraccions', '🗼'), { g: 'p4' }),
        // v2.8: cicle superior (5è–6è)
        L('m5-decimal', 'Els decimals', '🔟', 'math.decimal', 'm5.decimal', { g: 'p5' }), L('m5-fracop', 'Sumem fraccions', '🍰', 'math.fracop', 'm5.fracop', { g: 'p5' }),
        L('m5-percent', 'Percentatges', '💯', 'math.percent', 'm5.percent', { g: 'p5' }), L('m5-divisors', 'Múltiples i divisors', '🔍', 'math.divisors', 'm5.divisors', { g: 'p5' }),
        L('m5-polygon', 'Polígons i àrees', '🔷', 'math.polygon', 'm5.polygon', { g: 'p5' }), L('m5-prob', 'Probabilitat', '🎲', 'math.prob', 'm5.prob', { g: 'p5' }),
        L('m5-bignum', 'Milions', '🌌', 'math.place3', 'm3.place', { g: 'p5', lvlMin: 5 }), L('m5-problems', 'Problemes de diversos passos', '🧩', 'math.problems3', 'm3.problems', { g: 'p5', lvlMin: 5 }),
        Object.assign(gate('m-gate-9', 'El circ dels decimals', '🎪'), { g: 'p5' }),
        L('m6-negative', 'Nombres negatius', '🌡️', 'math.negative', 'm5.negative', { g: 'p6' }), L('m6-power', 'Potències i arrels', '⚡', 'math.power', 'm5.power', { g: 'p6' }),
        L('m6-prop', 'Proporcionalitat', '⚖️', 'math.prop', 'm5.prop', { g: 'p6' }), L('m6-volume', 'El volum', '🧊', 'math.volume', 'm5.volume', { g: 'p6' }),
        L('m6-coords', 'Coordenades', '📍', 'math.coords', 'm5.coords', { g: 'p6' }), L('m6-stats', 'Mitjana i moda', '📊', 'math.stats', 'm5.stats', { g: 'p6' }),
        L('m6-decimal', 'Operacions amb decimals', '🧮', 'math.decimal', 'm5.decimal', { g: 'p6', lvlMin: 4 }), L('m6-percent', 'Descomptes', '🏷️', 'math.percent', 'm5.percent', { g: 'p6', lvlMin: 4 }),
        Object.assign(gate('m-gate-10', 'El coet dels números', '🚀'), { g: 'p6' }),
        // v2.11: més parades d'infantil (I3: 5, I4: 10, I5: 10), al final de la regió del seu curs
        X('m-inout', 'Dins i fora', '📦', 'i3'), X('m-updown', 'A dalt i a baix', '⬆️', 'i3'), X('m-full', 'Ple o buit?', '🥛', 'i3'),
        L('m-fingers3', 'Els dits de la mà', '🖐️', 'math.fingers', 'px.fingers', { g: 'i3', added: '2.11' }), X('m-sortshape', 'Rodones i quadrades', '🔵', 'i3'),
        L('m-countdown', 'Compte enrere', '🚀', 'math.countdown', 'px.countdown', { g: 'i4', mode: 'down', added: '2.11' }), L('m-fingers', 'Dits de les dues mans', '🙌', 'math.fingers2', 'px.fingers', { g: 'i4', lvlMin: 3, added: '2.11' }),
        X('m-heavy', 'Pesa molt o poc?', '⚖️', 'i4'), X('m-daynight', 'De dia o de nit?', '🌗', 'i4'), X('m-front', 'Davant, darrere, a prop i lluny', '🚂', 'i4'),
        X('m-legs', 'Quantes potes?', '🐞', 'i4'), X('m-sortsize', 'Grans i petits', '🐘', 'i4'), X('m-roundthings', 'Formes a tot arreu', '🔺', 'i4'),
        L('m-patterns2', 'Sèries més llargues', '🟡', 'math.patterns2', 'm.patterns', { g: 'i4', lvlMin: 3, added: '2.11' }), L('m-dice2', 'Daus i més daus', '🎲', 'math.dice2', 'm.dice', { g: 'i4', lvlMin: 3, added: '2.11' }),
        L('m-make5', 'Amics del 5', '🖐️', 'math.make5', 'px.makeN', { g: 'i5', n: 5, added: '2.11' }), L('m-domino', 'El dòmino', '🀄', 'math.domino', 'px.domino', { g: 'i5', added: '2.11' }),
        L('m-share5', 'Repartim a parts iguals', '🍪', 'math.share5', 'px.share', { g: 'i5', added: '2.11' }), L('m-counttype', 'Compta i escriu', '⌨️', 'math.counttype', 'px.counttype', { g: 'i5', added: '2.11' }),
        L('m-countup', 'Comptem endavant', '🐛', 'math.countup', 'px.countdown', { g: 'i5', mode: 'up', lvlMin: 3, added: '2.11' }), L('m-make10', 'Fem 10', '🔟', 'math.make10', 'px.makeN', { g: 'i5', n: 10, added: '2.11' }),
        X('m-daytime', 'Matí, tarda i nit', '🌇', 'i5'), X('m-solids', 'Esferes, cubs i cilindres', '🧊', 'i5'), X('m-yesterday', 'Ahir, avui i demà', '📅', 'i5'),
        L('m-countdown2', 'Compte enrere fins a 20', '🛰️', 'math.countdown2', 'px.countdown', { g: 'i5', mode: 'down', lvlMin: 4, added: '2.11' }),
        // v2.11: 5 parades més a 1r i 2n
        X('m1-probs', 'Problemes de sumar i restar', '🧮', 'p1'), X('m1-geo', 'Figures i costats', '🔺', 'p1'),
        L('m1-cmp', 'Més gran, més petit o igual', '🐊', 'math.cmpsign', 'px.cmpsign', { g: 'p1', lvlMin: 2, added: '2.11' }),
        L('m1-seq', 'Sèries de números', '🔢', 'math.numseq', 'px.numseq', { g: 'p1', added: '2.11' }),
        L('m1-double20', 'Dobles fins a 20', '👯', 'math.double20', 'm.double', { g: 'p1', lvlMin: 4, added: '2.11' }),
        X('m2-probs', 'Problemes de cada dia', '🧺', 'p2'), X('m2-time', 'Hores, dies i mesos', '🗓️', 'p2'), X('m2-money', 'Monedes i bitllets', '💶', 'p2'),
        L('m2-missing', 'El número amagat', '🕵️', 'math.missingop', 'px.missingop', { g: 'p2', lvlMin: 2, added: '2.11' }),
        L('m2-seq', 'Sèries de 2, 5 i 10', '🪜', 'math.numseq2', 'px.numseq', { g: 'p2', lvlMin: 3, added: '2.11' }),
        // v2.11: 5 parades més a 3r i 4t
        X('m3-probs2', 'Problemes de dos passos', '🧺', 'p3'), X('m3-evenodd', 'Parells i senars', '👫', 'p3'), X('m3-geo', 'Cossos i polígons', '🧊', 'p3'),
        X('m3-graph', 'Llegim gràfiques', '📊', 'p3'), X('m3-mental', 'Càlcul mental', '🧠', 'p3'),
        X('m4-probs', 'Problemes grans', '🎬', 'p4'), X('m4-roman', 'Xifres romanes', '🏛️', 'p4'), X('m4-mass', 'Quilos i litres', '⚖️', 'p4'),
        X('m4-symmetry', 'La simetria', '🦋', 'p4'), X('m4-estimate', 'Estimem', '🎯', 'p4'),
        // v2.11: 5 parades més a 5è i 6è
        X('m5-probs2', 'Problemes amb decimals', '🏷️', 'p5', { bank: 'm5-probs' }), X('m5-units', 'Canvis d\'unitats', '📏', 'p5'), X('m5-angles', 'Angles i triangles', '📐', 'p5'),
        X('m5-fracdec', 'Fraccions i decimals', '½', 'p5'), X('m5-order', 'Ordenem i arrodonim', '🎯', 'p5'),
        X('m6-probs2', 'Problemes de la vida real', '🗺️', 'p6', { bank: 'm6-probs' }), X('m6-area', 'Àrees i perímetres', '⬡', 'p6'), X('m6-prime', 'Nombres primers', '⭐', 'p6'),
        X('m6-eq', 'Equacions senzilles', '🔣', 'p6'), X('m6-ops', 'Operacions combinades', '🧮', 'p6'),
      ],
    },
    read: {
      id: 'read', title: 'El món de les lletres', titleEn: 'The world of letters', sub: 'El bosc de les lletres', icon: '🌳', color: '#1fa36b', bg: 'world-read',
      deco: ['🌳', '🍄', '🦉', '🏰', '🌲', '🦊', '🌼', '🐿️', '🪵', '🌈'],
      units: [
        L('r-vowels', 'Les vocals', '🅰️', 'read.vowels', 'r.letters', { group: 1 }), L('r-keyboard', 'Lletres al teclat', '⌨️', 'read.keyboard', 'r.keyboard'),
        L('r-g2', 'M, P, L, S', '🐵', 'read.letters2', 'r.letters', { group: 2 }), L('r-initial', 'Com comença?', '👂', 'read.initial', 'r.initial'),
        story('r-story-1', 'ca-story-1', '☀️'), L('r-syll', 'Picar síl·labes', '👏', 'read.syllcount', 'r.syllcount'),
        L('r-g3', 'T, N, D, F', '🔥', 'read.letters3', 'r.letters', { group: 3 }), game('r-balloons', 'balloons', 'Globus de lletres', '🎈'),
        L('r-build', 'Construeix paraules', '🧩', 'read.wordbuild', 'r.wordbuild'), gate('r-gate-1', 'La porta del bosc', '🚪'),
        story('r-story-2', 'ca-story-2', '🐵'), L('r-g4', 'R, B, C, G', '🌹', 'read.letters4', 'r.letters', { group: 4 }),
        L('r-read', 'Llegeix i troba', '👀', 'read.readword', 'r.readword'),
        // v2.1: la lletra que falta (I4), inserides darrere de parades ja jugades
        L('r-gap', 'Mira i completa', '🪑', 'read.gap', 'r.gap', { added: '2.1' }), L('r-gapvowel', 'Quina vocal falta?', '🅾️', 'read.gapvowel', 'r.gap', { vowels: true, added: '2.1' }),
        L('r-gap2', 'Completa la paraula', '✏️', 'read.gap', 'r.gap', { lvlMin: 3, added: '2.1' }), L('r-missing', 'Quina falta?', '❓', 'read.missing', 'r.missing'),
        L('r-case', 'Majúscules i minúscules', '🔠', 'read.case', 'r.case'), game('r-jump', 'jump', 'Salta lletres', '🦘'),
        L('r-g5', 'V, J, X, Z, H, Ç', '🦓', 'read.letters5', 'r.letters', { group: 5 }), story('r-story-3', 'ca-story-3', '🐶'),
        L('r-wordimg', 'Quina paraula és?', '🖼️', 'read.wordimage', 'r.wordimage'), L('r-type', 'Escric amb el teclat', '⌨️', 'read.type', 'r.type'),
        gate('r-gate-2', 'El castell de les lletres', '🏰'), L('r-digraph', 'LL, NY, RR...', '🌙', 'read.digraphs', 'r.digraphs'),
        story('r-story-4', 'ca-story-4', '🐸'), L('r-final', 'Com acaba?', '🔚', 'read.final', 'r.final'),
        L('r-sentence', 'Frases', '📝', 'read.sentence', 'r.sentence'), story('r-story-5', 'ca-story-5', '🐉'),
        L('r-dict', 'Dictat', '🎧', 'read.dictation', 'r.dictation'), gate('r-gate-3', 'La torre de la bruixa', '🧙‍♀️'),
        story('r-story-6', 'ca-story-6', '🌰'), game('r-maze', 'maze', 'El laberint de paraules', '🌀'),
        story('r-story-7', 'ca-story-7', '⛵'), story('r-story-8', 'ca-story-8', '📚'),
        // v2.0: noves parades (33-50)
        L('r-syllread', 'Llegim síl·labes', '🔤', 'read.syllread', 'r2.syllread'), L('r-syljoin', 'Ajunta síl·labes', '🧷', 'read.syljoin', 'r2.syljoin'),
        L('r-rhyme', 'Rimes', '🎶', 'read.rhyme', 'r2.rhyme'), L('r-sortvc', 'Vocals i consonants', '🗂️', 'read.sortvc', 'r2.sortvc'),
        L('r-abc', 'L\'abecedari', '🔡', 'read.abc', 'r2.abc'), gate('r-gate-4', 'El riu de les paraules', '🌊'),
        L('r-article', 'El, la, els, les', '🏷️', 'read.article', 'r2.article'), L('r-plural', 'Un o molts?', '👯', 'read.plural', 'r2.plural'),
        L('r-opposite', 'Contraris', '☯️', 'read.opposite', 'r2.opposite'), L('r-wordsort', 'Paraules per famílies', '🧺', 'read.wordsort', 'r2.wordsort'),
        story('r-story-9', 'ca-story-9', '🦔'), L('r-sentbuild', 'Ordena la frase', '🚃', 'read.sentbuild', 'r2.sentbuild'),
        L('r-truefalse', 'Cert o fals?', '✅', 'read.truefalse', 'r2.truefalse'), L('r-instr', 'Llegeix i fes', '👆', 'read.instr', 'r2.instr'),
        story('r-story-10', 'ca-story-10', '🎈'), L('r-comp', 'Llegeix i respon', '🧐', 'read.comp', 'r2.comp'),
        story('r-story-11', 'ca-story-11', '🌟'), gate('r-gate-5', 'El drac lector', '🐲'),
        // v2.5: parades noves d'I3 (llenguatge oral, consciència fonològica i discriminació visual)
        L('r-vocab', 'Com es diu?', '🗣️', 'read.vocab', 'r.vocab', { g: 'i3', added: '2.5' }), L('r-long', 'Paraules llargues i curtes', '🐍', 'read.long', 'r.long', { g: 'i3', added: '2.5' }),
        L('r-same', 'Troba la igual', '🔎', 'read.same', 'r.same', { g: 'i3', added: '2.5' }),
        // v2.7: cicle mitjà (3r–4t): ortografia, gramàtica, vocabulari i comprensió
        L('r3-spell-rr', 'R o RR? S o SS?', '🌹', 'read.spell3', 'r3.spell', { g: 'p3', mode: 'rr,ss' }), L('r3-stress', 'La síl·laba tònica', '📢', 'read.stress', 'r3.stress', { g: 'p3' }),
        L('r3-gram', 'Noms i verbs', '📦', 'read.gram', 'r3.gram', { g: 'p3' }), L('r3-synant', 'Sinònims i contraris', '↔️', 'read.synant', 'r3.synant', { g: 'p3' }),
        L('r3-alpha', 'Ordre alfabètic', '🔤', 'read.alpha', 'r3.alpha', { g: 'p3' }), L('r3-punct', 'Punt, interrogant o exclamació', '❗', 'read.punct', 'r3.punct', { g: 'p3' }),
        L('r3-caps', 'Noms propis amb majúscula', '🔠', 'read.caps', 'r3.caps', { g: 'p3' }), L('r3-spell-c', 'C, Ç o QU? B o V?', '🧅', 'read.spell3', 'r3.spell', { g: 'p3', mode: 'c,bv' }),
        L('r3-read', 'Llegeixo i entenc', '📖', 'read.comp3', 'r3.read', { g: 'p3' }),
        Object.assign(gate('r-gate-6', 'El riu de les rimes', '🌊'), { g: 'p3' }),
        L('r4-spell', 'G, J, H, X i L·L', '🐔', 'read.spell4', 'r3.spell', { g: 'p4', mode: 'gj,h,x,l' }), L('r4-accent', 'Els accents', '✍️', 'read.accent', 'r3.accent', { g: 'p4' }),
        L('r4-gram', 'Noms, adjectius i verbs', '🎨', 'read.gram', 'r3.gram', { g: 'p4', lvlMin: 3 }), L('r4-tense', 'Passat, present i futur', '⏩', 'read.tense', 'r3.tense', { g: 'p4' }),
        L('r4-family', 'Famílies de paraules', '👨‍👩‍👧', 'read.family', 'r3.family', { g: 'p4' }), L('r4-agree', 'Concordança', '🤝', 'read.agree', 'r3.agree', { g: 'p4' }),
        L('r4-synant', 'Uneix sinònims i contraris', '🔗', 'read.synant', 'r3.synant', { g: 'p4', lvlMin: 4 }), L('r4-alpha', 'Diccionari: ordre alfabètic', '📚', 'read.alpha', 'r3.alpha', { g: 'p4', lvlMin: 4 }),
        L('r4-spell-all', 'Repàs d\'ortografia', '🔍', 'read.spell4', 'r3.spell', { g: 'p4', lvlMin: 3 }), L('r4-read', 'Comprensió lectora', '🧐', 'read.comp3', 'r3.read', { g: 'p4', lvlMin: 3 }),
        Object.assign(gate('r-gate-7', 'La biblioteca màgica', '📜'), { g: 'p4' }),
        // v2.8: cicle superior (5è–6è)
        L('r5-stress', 'Agudes, planes i esdrúixoles', '🔊', 'read.stresstype', 'r5.stresstype', { g: 'p5' }), L('r5-homo', 'Ha o a? Perquè o per què?', '🤔', 'read.homo', 'r5.homo', { g: 'p5' }),
        L('r5-dieresi', 'La dièresi', '🐧', 'read.dieresi', 'r5.dieresi', { g: 'p5' }), L('r5-texttype', 'Tipus de text', '📰', 'read.texttype', 'r5.texttype', { g: 'p5' }),
        L('r5-idioms', 'Frases fetes', '💭', 'read.idioms', 'r5.idioms', { g: 'p5' }), L('r5-read', 'Llegeixo textos llargs', '📚', 'read.comp5', 'r5.read', { g: 'p5' }),
        Object.assign(gate('r-gate-8', 'La cambra dels secrets', '🗝️'), { g: 'p5' }),
        L('r6-figures', 'Recursos literaris', '🪄', 'read.figures', 'r5.figures', { g: 'p6' }), L('r6-syntax', 'Subjecte i predicat', '🧱', 'read.syntax', 'r5.syntax', { g: 'p6' }),
        L('r6-stress', 'Accentuació completa', '✍️', 'read.accent', 'r3.accent', { g: 'p6', lvlMin: 4 }), L('r6-homo', 'Paraules que es confonen', '🔀', 'read.homo', 'r5.homo', { g: 'p6', lvlMin: 4 }),
        L('r6-spell', 'Ortografia completa', '🔍', 'read.spell4', 'r3.spell', { g: 'p6', lvlMin: 5 }), L('r6-read', 'Comprensió crítica', '🧐', 'read.comp5', 'r5.read', { g: 'p6', lvlMin: 4 }),
        Object.assign(gate('r-gate-9', 'La muntanya del drac lector', '🐲'), { g: 'p6' }),
        // v2.11: més parades d'infantil (I3: 5, I4: 10, I5: 10)
        X('r-onomat', 'Qui fa així?', '🔊', 'i3'), X('r-whatfor', 'Per a què serveix?', '🥄', 'i3'), X('r-foodclothes', 'Es menja o es posa?', '🍽️', 'i3'),
        X('r-colorword', 'De quin color és?', '🎨', 'i3'), X('r-verbs', 'Què fa?', '🏃', 'i3'),
        L('r-myname', 'El meu nom', '📛', 'read.myname', 'px.myname', { g: 'i4', added: '2.11' }), L('r-sameinit', 'Comencen igual', '👂', 'read.sameinit', 'px.sameinit', { g: 'i4', added: '2.11' }),
        X('r-riddle-an', 'Endevinalles d\'animals', '🦒', 'i4'), X('r-riddle-home', 'Endevinalles de casa', '🏠', 'i4'), X('r-opp4', 'Gran i petit, ple i buit', '☯️', 'i4'),
        X('r-families', 'Famílies de paraules', '🧺', 'i4'), S('r-story-12', 'ca-story-12', '🐵', 'i4'), S('r-story-13', 'ca-story-13', '☀️', 'i4'),
        X('r-lettnum', 'Lletres o números?', '🔤', 'i4'), X('r-gowith', 'Què va amb què?', '🔗', 'i4'),
        S('r-story-14', 'ca-story-14', '🦔', 'i5'), S('r-story-15', 'ca-story-15', '⛵', 'i5'),
        L('r-sameinit2', 'Comencen igual: repte', '👂', 'read.sameinit2', 'px.sameinit', { g: 'i5', lvlMin: 3, added: '2.11' }), X('r-readpair', 'Llegeix i uneix', '🔗', 'i5'),
        X('r-riddle-forest', 'Endevinalles del bosc', '🦔', 'i5'), X('r-firstsyl', 'La primera síl·laba', '🔤', 'i5'), X('r-jobs', 'Qui ho fa?', '🧑‍🚒', 'i5'),
        X('r-ifthen', 'Si passa això...', '🌧️', 'i5'), X('r-sylsort', 'Una, dues o tres síl·labes', '👏', 'i5'), X('r-readsent', 'Llegeix la frase', '📝', 'i5'),
        // v2.11: 5 parades més a 1r i 2n
        X('r1-riddles', 'Endevinalles per llegir', '❓', 'p1'), X('r1-gender', 'El o la?', '👫', 'p1'), X('r1-compound', 'Paraules compostes', '🌻', 'p1'),
        S('r-story-16', 'ca-story-16', '🐌', 'p1'), X('r1-whq', 'Qui, on, quan?', '❔', 'p1'),
        X('r2-adject', 'Com és?', '✨', 'p2'), X('r2-synonym', 'Paraules sinònimes', '🔁', 'p2'), X('r2-dimin', 'Petits i grossos', '🐣', 'p2'),
        X('r2-riddles', 'Endevinalles populars', '🧩', 'p2'), S('r-story-17', 'ca-story-17', '🗼', 'p2'),
        // v2.11: 5 parades més a 3r i 4t
        X('r3-riddles', 'Endevinalles enginyoses', '🧩', 'p3'), X('r3-sentence', 'Frases ben fetes', '✍️', 'p3'), X('r3-antonym', 'Paraules contràries', '↔️', 'p3'),
        X('r3-poem', 'Rimes i poemes', '📜', 'p3'), S('r-story-18', 'ca-story-18', '📚', 'p3'),
        X('r4-genres', 'Tipus de textos', '📰', 'p4'), X('r4-ortho', 'Ben escrit!', '✔️', 'p4'), X('r4-prefix', 'Prefixos i sufixos', '🧱', 'p4'),
        X('r4-dialogue', 'Diàlegs i signes', '💬', 'p4'), S('r-story-19', 'ca-story-19', '⚙️', 'p4'),
        // v2.11: 5 parades més a 5è i 6è
        X('r5-verbs', 'Temps verbals', '⏳', 'p5'), X('r5-registers', 'Formal o col·loquial?', '🎩', 'p5'), X('r5-sumary', 'Idees principals', '📝', 'p5'),
        X('r5-proverbs', 'Refranys', '🗣️', 'p5'), S('r-story-20', 'ca-story-20', '🕰️', 'p5'),
        X('r6-argument', 'Fets, opinions i arguments', '💭', 'p6'), X('r6-wordclass', 'Classes de paraules', '🏷️', 'p6'), X('r6-authors', 'Autors catalans', '✒️', 'p6'),
        X('r6-press', 'La premsa', '📰', 'p6'), X('r6-figures2', 'Metàfores i comparacions', '✨', 'p6'),
      ],
    },
    logic: {
      id: 'logic', title: 'El món de la lògica', titleEn: 'The world of logic', sub: 'L\'aventura dels trencaclosques', icon: '🧩', color: '#8b5cf6', bg: 'world-logic',
      deco: ['🧩', '🔮', '🗝️', '🤖', '💎', '🧭', '🎲', '🪐', '🏰', '⚙️'],
      units: [
        // 1. La vall dels colors
        L('lg-colorseq', 'Sèries de colors', '🌈', 'logic.seqcolor', 'lg.seqcolor'), L('lg-sortcolor', 'Cada color a la seva caixa', '🎨', 'logic.sortcolor', 'lg.sortcolor'),
        L('lg-odd', 'Qui sobra?', '🙈', 'logic.odd', 'lg.odd'), L('lg-memory', 'Troba les parelles', '🃏', 'logic.memory', 'lg.memory'),
        L('lg-shapeseq', 'Sèries de figures', '🔷', 'logic.seqshape', 'lg.seqshape'),
        // v2.1: parades d'I4 inserides darrere de parades ja jugades (queden obertes i són les següents que surten)
        L('lg-necklace', 'Fem collarets', '📿', 'logic.seqbuild', 'lg.seqbuild', { items: 'beads', added: '2.1' }), L('lg-sortshape', 'Formes i mides', '📦', 'logic.sortshape', 'lg.sortshape'),
        L('lg-shadow', 'Ombres i siluetes', '👤', 'logic.shadow', 'lg.shadow'), L('lg-story', 'Primer, després, al final', '🎞️', 'logic.story', 'lg.story'),
        L('lg-routine', 'Hàbits de cada dia', '🪥', 'logic.routine', 'lg.routine', { added: '2.1' }), L('lg-routine2', 'Què fem primer?', '🛁', 'logic.routine', 'lg.routine', { lvlMin: 3, added: '2.1' }),
        L('lg-copy', 'Copia el mosaic', '🟦', 'logic.copy', 'lg.copy'), gate('lg-gate-1', 'La porta de l\'arc de Sant Martí', '🌈'),
        // 2. El bosc dels misteris
        L('lg-diff', 'Busca les diferències', '🔍', 'logic.diff', 'lg.diff'), L('lg-relate', 'Què va amb què?', '🔗', 'logic.relate', 'lg.relate'),
        L('lg-objseq', 'Sèries d\'animals', '🐾', 'logic.seqobj', 'lg.seqobj'),
        L('lg-seqbuild', 'Continua la sèrie', '🧦', 'logic.seqbuild', 'lg.seqbuild', { added: '2.1' }), L('lg-sortanimal', 'Classifica els animals', '🦁', 'logic.sortanimal', 'lg.sortanimal'),
        L('lg-maze', 'Laberints', '🌀', 'logic.maze', 'lg.maze'), L('lg-gone', 'Què ha desaparegut?', '🎩', 'logic.gone', 'lg.gone'),
        L('lg-orient', 'Dreta, esquerra, dalt i baix', '🧭', 'logic.orient', 'lg.orient'),
        L('lg-lr', 'Dreta o esquerra?', '👐', 'logic.lr', 'lg.lr', { added: '2.1' }), L('lg-lrmaze', 'Laberints de dreta i esquerra', '🎁', 'logic.lrmaze', 'lg.lrmaze', { added: '2.1' }),
        L('lg-maze2', 'Laberints del bosc', '🌲', 'logic.maze', 'lg.maze', { added: '2.1' }), L('lg-lrmaze2', 'Les caixes del laberint', '📦', 'logic.lrmaze', 'lg.lrmaze', { lvlMin: 3, added: '2.1' }), L('lg-puzzle', 'Trencaclosques', '🧩', 'logic.puzzle', 'lg.puzzle'),
        L('lg-sudoku', 'Sudoku de colors', '🟥', 'logic.sudoku', 'lg.sudoku'), gate('lg-gate-2', 'El pont penjant', '🌉'),
        // 3. Les muntanyes dels robots
        L('lg-code', 'Programa el robot', '🤖', 'logic.code', 'lg.code'), L('lg-symmetry', 'El mirall màgic', '🪞', 'logic.symmetry', 'lg.symmetry'),
        L('lg-oddrule', 'Endevina la regla', '🕵️', 'logic.oddrule', 'lg.oddrule'), L('lg-story2', 'Històries més llargues', '📽️', 'logic.story', 'lg.story', { lvlMin: 3 }),
        L('lg-rotate', 'Figures que giren', '🔄', 'logic.rotate', 'lg.rotate'), L('lg-simon', 'Les llums que canten', '🎹', 'logic.simon', 'lg.simon'),
        L('lg-analogy', 'Analogies', '🔀', 'logic.analogy', 'lg.analogy'), L('lg-hidden', 'Objectes amagats', '🫣', 'logic.hidden', 'lg.hidden'),
        L('lg-sort2', 'Dos criteris alhora', '🧮', 'logic.sort2', 'lg.sort2'), gate('lg-gate-3', 'La torre dels engranatges', '⚙️'),
        // 4. L'illa dels pirates
        L('lg-code2', 'El robot explorador', '💎', 'logic.code', 'lg.code', { lvlMin: 3 }), L('lg-tangram', 'Tangram', '🔺', 'logic.tangram', 'lg.tangram'),
        L('lg-seqerror', 'Troba l\'error', '❌', 'logic.seqerror', 'lg.seqerror'), L('lg-diff2', 'Més diferències', '🔎', 'logic.diff', 'lg.diff', { lvlMin: 3 }),
        L('lg-deduce', 'Petits detectius', '🔦', 'logic.deduce', 'lg.deduce'), L('lg-copymem', 'Mira, recorda i construeix', '🧱', 'logic.copymem', 'lg.copymem'),
        L('lg-function', 'Per a què serveix?', '🧰', 'logic.function', 'lg.function'), L('lg-cause', 'Causa i efecte', '🌧️', 'logic.cause', 'lg.cause'),
        L('lg-sudoku2', 'Sudoku d\'animals', '🐼', 'logic.sudoku', 'lg.sudoku', { lvlMin: 3 }), gate('lg-gate-4', 'El vaixell pirata', '🏴‍☠️'),
        // 5. El castell de les estrelles
        L('lg-route', 'Planifica el recorregut', '🗺️', 'logic.route', 'lg.route'), L('lg-seqmix', 'Patrons combinats', '🎭', 'logic.seqmix', 'lg.seqmix'),
        L('lg-piece', 'La peça que falta', '🧷', 'logic.piece', 'lg.piece'), L('lg-story3', 'Grans històries', '🎬', 'logic.story', 'lg.story', { lvlMin: 4 }),
        L('lg-cubes', 'Torres de cubs', '🧊', 'logic.cubes', 'lg.cubes'), L('lg-matrix', 'La taula màgica', '🔲', 'logic.matrix', 'lg.matrix'),
        L('lg-code3', 'Robots amb bucles', '🔁', 'logic.code', 'lg.code', { lvlMin: 4 }), L('lg-memory2', 'Memòria de campió', '🏆', 'logic.memory', 'lg.memory', { lvlMin: 4 }),
        L('lg-symmetry2', 'Mosaics simètrics', '❄️', 'logic.symmetry', 'lg.symmetry', { lvlMin: 4 }), gate('lg-gate-5', 'El cim de les estrelles', '⭐'),
        // v2.11: més parades d'infantil (I3: 5, I4: 10, I5: 10)
        X('lg-twin', 'Busca la parella', '🃏', 'i3'), X('lg-samecolor', 'Del mateix color', '🍓', 'i3'), X('lg-notone', 'Quin no hi va?', '🙈', 'i3'),
        X('lg-grow3', 'Primer i després', '🐣', 'i3'), X('lg-hotcold', 'Calent o fred', '🔥', 'i3'),
        X('lg-odd4', 'Tots menys un', '🦋', 'i4'), X('lg-order4', 'Històries de quatre', '🎞️', 'i4'), X('lg-jobs', 'Oficis i eines', '🧑‍🍳', 'i4'),
        X('lg-fly', 'Vola o no vola?', '🪽', 'i4'), X('lg-landsea', 'Terra o aigua?', '🌊', 'i4'), X('lg-next', 'Què ve ara?', '❓', 'i4'),
        X('lg-clues', 'Segueix les pistes', '🔍', 'i4'), X('lg-cause4', 'Què passarà?', '🧊', 'i4'),
        L('lg-maze3', 'Laberints llargs', '🌀', 'logic.maze3', 'lg.maze', { g: 'i4', lvlMin: 3, added: '2.11' }), L('lg-gone2', 'Què ha desaparegut ara?', '🎩', 'logic.gone2', 'lg.gone', { g: 'i4', lvlMin: 3, added: '2.11' }),
        X('lg-analog5', 'Això va amb això', '🔀', 'i5'), X('lg-order5', 'Històries de cinc', '🎬', 'i5'), X('lg-pattern5', 'Sèries de tres', '🔴', 'i5'),
        X('lg-roll', 'Roda o no roda?', '🛞', 'i5'), X('lg-whois', 'Qui és qui?', '🕵️', 'i5'), X('lg-sizeorder', 'Del més petit al més gran', '📏', 'i5'),
        X('lg-samecount', 'Els mateixos', '🍎', 'i5'), X('lg-rooms', 'Cada cosa al seu lloc', '🏠', 'i5'),
        L('lg-puzzle2', 'Trencaclosques grans', '🧩', 'logic.puzzle2', 'lg.puzzle', { g: 'i5', lvlMin: 3, added: '2.11' }), L('lg-simon2', 'Llums més llargues', '🎹', 'logic.simon2', 'lg.simon', { g: 'i5', lvlMin: 3, added: '2.11' }),
        // v2.11: 5 parades més a 1r i 2n
        X('lg1-syllog', 'Si passa això...', '💡', 'p1'), X('lg1-compare', 'Qui és més...?', '📏', 'p1'), X('lg1-codes', 'Dibuixos que valen números', '🔐', 'p1'),
        X('lg1-analog', 'Analogies', '🔗', 'p1'), X('lg1-truth', 'Cert o fals?', '✅', 'p1'),
        X('lg2-whowho', 'Detectius', '🕵️', 'p2'), X('lg2-numpat', 'Sèries amb truc', '🔢', 'p2'), X('lg2-truth', 'Pensa-ho bé', '🤔', 'p2'),
        X('lg2-oddone', 'L\'intrús', '🙃', 'p2'), X('lg2-cipher', 'Missatges secrets', '✉️', 'p2'),
        // v2.11: 5 parades més a 3r
        X('lg3-sudoku', 'Sudokus petits', '🔢', 'p3'), X('lg3-balance', 'Balances', '⚖️', 'p3'), X('lg3-deduce', 'Deduccions', '🕵️', 'p3'),
        X('lg3-matches', 'Llumins i figures', '🔥', 'p3'), X('lg3-pattern', 'Sèries difícils', '🐚', 'p3'),
      ],
    },
    // v2.3: el jardí de les emocions (I3–2n): «Creixement en harmonia» (infantil) i valors (cicle inicial)
    feel: {
      id: 'feel', title: 'El jardí de les emocions', titleEn: 'The garden of feelings', sub: 'Emocions, hàbits i amics', icon: '🌱', color: '#0fa39a', bg: 'world-feel',
      deco: ['🌷', '🦋', '🌈', '🐞', '🌻', '🍓', '🐝', '☀️', '🌳', '💐'],
      units: [
        // I3
        L('fe-faces', 'Cares i emocions', '😊', 'feel.faces', 'fe.faces', { g: 'i3' }), L('fe-body', 'El meu cos', '👃', 'feel.body', 'fe.body', { g: 'i3' }),
        L('fe-needs', 'Què necessito?', '🧼', 'feel.needs', 'fe.needs', { g: 'i3' }), L('fe-food', 'Menjar de cada dia', '🍎', 'feel.food', 'fe.food', { g: 'i3' }),
        Object.assign(gate('fe-gate-1', 'El pont de les papallones', '🦋'), { g: 'i3' }),
        // I4
        L('fe-faces2', 'Totes les cares', '🎭', 'feel.faces', 'fe.faces', { g: 'i4', lvlMin: 3 }), L('fe-situation', 'Com et sentiries?', '🎂', 'feel.situation', 'fe.situation', { g: 'i4' }),
        L('fe-seq', 'Pas a pas', '🧦', 'feel.seq', 'fe.seq', { g: 'i4' }), L('fe-good', 'Està bé?', '🤝', 'feel.good', 'fe.good', { g: 'i4' }),
        L('fe-calm', 'Quan m\'enfado', '🌬️', 'feel.calm', 'fe.dilemma', { g: 'i4', grp: 'calm' }), L('fe-safety', 'Amb compte!', '🚦', 'feel.safety', 'fe.safety', { g: 'i4' }),
        Object.assign(gate('fe-gate-2', 'La casa de l\'arbre', '🌳'), { g: 'i4' }),
        // I5
        L('fe-name', 'Posa nom a l\'emoció', '🏷️', 'feel.name', 'fe.name', { g: 'i5' }), L('fe-situation2', 'Què sents?', '💭', 'feel.situation', 'fe.situation', { g: 'i5', lvlMin: 3 }),
        L('fe-friends', 'Bons amics', '👫', 'feel.friends', 'fe.dilemma', { g: 'i5', grp: 'friends' }), L('fe-help', 'Ajudem a casa', '🧺', 'feel.help', 'fe.dilemma', { g: 'i5', grp: 'help' }),
        L('fe-seq2', 'Més pas a pas', '🎒', 'feel.seq', 'fe.seq', { g: 'i5', lvlMin: 3 }), L('fe-food2', 'Mengem bé', '🥦', 'feel.food', 'fe.food', { g: 'i5', lvlMin: 3 }),
        Object.assign(gate('fe-gate-3', 'El jardí secret', '🌷'), { g: 'i5' }),
        // 1r
        L('fe-dilemma', 'Què faries?', '🤔', 'feel.dilemma', 'fe.dilemma', { g: 'p1', lvlMin: 3 }), L('fe-safety2', 'Anem segurs', '⛑️', 'feel.safety', 'fe.safety', { g: 'p1', lvlMin: 3 }),
        L('fe-good2', 'Bons companys', '💞', 'feel.good', 'fe.good', { g: 'p1', lvlMin: 4 }), L('fe-name2', 'Paraules de les emocions', '📖', 'feel.name', 'fe.name', { g: 'p1', lvlMin: 4 }),
        L('fe-needs2', 'Em cuido', '🩹', 'feel.needs', 'fe.needs', { g: 'p1', lvlMin: 4 }),
        Object.assign(gate('fe-gate-4', 'El pont de l\'arc de Sant Martí', '🌈'), { g: 'p1' }),
        // 2n
        L('fe-dilemma2', 'Grans decisions', '⭐', 'feel.dilemma', 'fe.dilemma', { g: 'p2', lvlMin: 5 }), L('fe-safety3', 'Experts en seguretat', '🦺', 'feel.safety', 'fe.safety', { g: 'p2', lvlMin: 5 }),
        L('fe-situation3', 'Emocions dels altres', '💬', 'feel.situation', 'fe.situation', { g: 'p2', lvlMin: 5 }), L('fe-calm2', 'Calma i pau', '🕊️', 'feel.calm', 'fe.dilemma', { g: 'p2', grp: 'calm', lvlMin: 4 }),
        Object.assign(gate('fe-gate-5', 'El cim de les emocions', '🏔️'), { g: 'p2' }),
        // v2.11: més parades d'infantil (I3: 5, I4: 10, I5: 10)
        X('fe-wash', 'Mans i dents netes', '🧼', 'i3'), X('fe-sleep3', 'A dormir', '🌙', 'i3'), X('fe-greet', 'Hola, gràcies i adéu', '👋', 'i3'),
        X('fe-okno', 'Està bé?', '👍', 'i3'), X('fe-happysad', 'Content o trist?', '😀', 'i3'),
        X('fe-magic', 'Paraules màgiques', '🪄', 'i4'), X('fe-dress', 'Em vesteixo', '👕', 'i4'), X('fe-tidy', 'Endrecem', '🧺', 'i4'),
        X('fe-why', 'Com se sent?', '🎈', 'i4'), X('fe-care', 'Cuido el meu cos', '🦷', 'i4'), X('fe-calm3', 'Em calmo', '🌬️', 'i4'),
        X('fe-whohelps', 'Qui m\'ajuda?', '🆘', 'i4'), X('fe-danger', 'Segur o perillós?', '⚠️', 'i4'), X('fe-play', 'Juguem junts', '🤝', 'i4'), X('fe-feelpairs', 'Cada cara amb la seva', '🎭', 'i4'),
        X('fe-turns', 'Esperem el torn', '⏳', 'i5'), X('fe-proud', 'Ho he aconseguit!', '🏅', 'i5'), X('fe-nicefeel', 'Emocions agradables i desagradables', '🌦️', 'i5'),
        X('fe-morning', 'El meu dia', '🌅', 'i5'), X('fe-rules', 'Les normes de la classe', '📋', 'i5'), X('fe-nature', 'Cuidem la natura', '🌸', 'i5'),
        X('fe-street', 'Pel carrer', '🚦', 'i5'), X('fe-habits', 'Hàbits saludables', '💚', 'i5'), X('fe-conflict', 'Fem les paus', '🕊️', 'i5'), X('fe-empathy', 'Em poso al seu lloc', '💞', 'i5'),
        // v2.11: 5 parades més a 1r i 2n
        X('fe1-dilemma', 'Què faries?', '🤔', 'p1'), X('fe1-need', 'Necessitat o caprici?', '🎁', 'p1'), X('fe1-bully', 'Ningú no ha de patir', '🛡️', 'p1'),
        X('fe1-diverse', 'Tots som diferents', '🌈', 'p1'), X('fe1-bodyfeel', 'Les emocions al cos', '💓', 'p1'),
        X('fe2-rights', 'Els drets dels infants', '📜', 'p2'), X('fe2-home', 'Ajudo a casa', '🏠', 'p2'), X('fe2-online', 'Segurs a internet', '🔒', 'p2'),
        X('fe2-friend', 'Què fa un bon amic?', '🤝', 'p2'), X('fe2-feelings', 'Emocions difícils', '🌦️', 'p2'),
      ],
    },
    // v2.6: el món de la ciència (tast a I5, 1r–2n): coneixement del medi natural del cicle inicial
    sci: {
      id: 'sci', title: 'El laboratori de la natura', titleEn: 'The nature lab', sub: 'Ciència i tecnologia', icon: '🔬', color: '#0891b2', bg: 'world-sci',
      deco: ['🔬', '🌱', '🐞', '🧲', '💧', '🌍', '🦋', '⚙️', '🌡️', '🍄'],
      units: [
        // I5 (tast)
        L('sc-living', 'Viu o no viu?', '🌱', 'sci.living', 'sc.living', { g: 'i5' }), L('sc-senses', 'Els cinc sentits', '👃', 'sci.senses', 'sc.senses', { g: 'i5' }),
        L('sc-seasons', 'Les estacions', '🍂', 'sci.seasons', 'sc.seasons', { g: 'i5' }), L('sc-cycle', 'De petit a gran', '🐛', 'sci.cycle', 'sc.cycle', { g: 'i5' }),
        Object.assign(gate('sc-gate-1', 'La porta de l\'hort', '🌻'), { g: 'i5' }),
        // 1r
        L('sc-living2', 'Éssers vius', '🔎', 'sci.living', 'sc.living', { g: 'p1', lvlMin: 3 }), L('sc-animals', 'Com es mouen els animals?', '🐾', 'sci.animals', 'sc.animals', { g: 'p1', mode: 'move' }),
        L('sc-skin', 'Pèl, plomes o escates', '🪶', 'sci.skin', 'sc.animals', { g: 'p1', mode: 'skin' }), L('sc-babies', 'Neixen d\'un ou?', '🥚', 'sci.babies', 'sc.animals', { g: 'p1', mode: 'egg' }),
        L('sc-plant', 'Les parts de la planta', '🌷', 'sci.plant', 'sc.plant', { g: 'p1' }), L('sc-needs', 'Què necessiten les plantes?', '💧', 'sci.needs', 'sc.needs', { g: 'p1' }),
        L('sc-weather', 'Quin temps fa?', '🌦️', 'sci.weather', 'sc.weather', { g: 'p1' }), L('sc-materials', 'De què és fet?', '🪵', 'sci.materials', 'sc.materials', { g: 'p1' }),
        L('sc-recycle', 'Reciclem!', '♻️', 'sci.recycle', 'sc.recycle', { g: 'p1' }),
        Object.assign(gate('sc-gate-2', 'El bosc dels científics', '🌳'), { g: 'p1' }),
        // 2n
        L('sc-food', 'Què mengen els animals?', '🦁', 'sci.food', 'sc.animals', { g: 'p2', mode: 'food' }), L('sc-body', 'El cos per dins', '🫀', 'sci.body', 'sc.body', { g: 'p2' }),
        L('sc-water', 'Gel, aigua i vapor', '🧊', 'sci.water', 'sc.water', { g: 'p2' }), L('sc-float', 'Sura o s\'enfonsa?', '🛟', 'sci.float', 'sc.float', { g: 'p2' }),
        L('sc-magnet', 'L\'imant', '🧲', 'sci.magnet', 'sc.magnet', { g: 'p2' }), L('sc-tools', 'Eines i màquines', '⚙️', 'sci.tools', 'sc.tools', { g: 'p2' }),
        L('sc-daynight', 'El dia i la nit', '🌙', 'sci.weather', 'sc.weather', { g: 'p2', lvlMin: 4 }), L('sc-cycle2', 'Cicles de vida', '🦋', 'sci.cycle', 'sc.cycle', { g: 'p2', lvlMin: 4 }),
        L('sc-recycle2', 'Els quatre contenidors', '🗑️', 'sci.recycle', 'sc.recycle', { g: 'p2', lvlMin: 4 }),
        Object.assign(gate('sc-gate-3', 'El gran laboratori', '🔬'), { g: 'p2' }),
        // v2.7: cicle mitjà (3r–4t)
        L('sc3-animals', 'Vertebrats i invertebrats', '🦴', 'sci.vert', 'sc3.animals', { g: 'p3' }), L('sc3-habitat', 'Cada animal al seu hàbitat', '🏜️', 'sci.habitat', 'sc3.habitat', { g: 'p3' }),
        L('sc3-chain', 'La cadena alimentària', '🦊', 'sci.chain', 'sc3.chain', { g: 'p3' }), L('sc3-energy', 'Fonts d\'energia', '⚡', 'sci.energy', 'sc3.energy', { g: 'p3' }),
        Object.assign(gate('sc-gate-4', 'La reserva natural', '🦌'), { g: 'p3' }),
        L('sc4-classes', 'Mamífers, ocells, peixos...', '🐬', 'sci.vert', 'sc3.animals', { g: 'p4', lvlMin: 3 }), L('sc4-body', 'Els aparells del cos', '🫁', 'sci.systems', 'sc3.body', { g: 'p4' }),
        L('sc4-machines', 'Màquines simples', '⚙️', 'sci.machines', 'sc3.machines', { g: 'p4' }), L('sc4-chain', 'Qui es menja qui?', '🦉', 'sci.chain', 'sc3.chain', { g: 'p4', lvlMin: 3 }),
        L('sc4-habitat', 'Ecosistemes', '🌍', 'sci.habitat', 'sc3.habitat', { g: 'p4', lvlMin: 3 }),
        Object.assign(gate('sc-gate-5', 'El taller de l\'inventor', '🛠️'), { g: 'p4' }),
        // v2.8: cicle superior (5è–6è)
        L('sc5-planets', 'El sistema solar', '🪐', 'sci.space', 'sc5.planets', { g: 'p5' }), L('sc5-cells', 'Cèl·lules i òrgans', '🦠', 'sci.cells', 'sc5.cells', { g: 'p5' }),
        L('sc5-food', 'Una dieta equilibrada', '🥗', 'sci.food', 'sc5.food', { g: 'p5' }), L('sc5-forces', 'Les forces', '🍎', 'sci.forces', 'sc5.quiz', { g: 'p5', mode: 'force' }),
        Object.assign(gate('sc-gate-6', 'L\'observatori', '🔭'), { g: 'p5' }),
        L('sc6-circuit', 'Circuits elèctrics', '💡', 'sci.circuit', 'sc5.circuit', { g: 'p6' }), L('sc6-mix', 'Mescles i separacions', '🧪', 'sci.mix', 'sc5.quiz', { g: 'p6', mode: 'mix' }),
        L('sc6-life', 'La vida i la fotosíntesi', '🌿', 'sci.life', 'sc5.quiz', { g: 'p6', mode: 'life' }), L('sc6-planets', 'Ordena els planetes', '🌍', 'sci.space', 'sc5.planets', { g: 'p6', lvlMin: 4 }),
        Object.assign(gate('sc-gate-7', 'El laboratori secret', '⚗️'), { g: 'p6' }),
        // v2.11: 10 parades més d'I5
        X('sc-home5', 'On viuen?', '🪺', 'i5'), X('sc-eat5', 'Què mengen?', '🥕', 'i5'), X('sc-cover', 'Pèl, plomes o escates', '🪶', 'i5'),
        X('sc-move', 'Volant, nedant o caminant', '🐾', 'i5'), X('sc-plantparts', 'Les parts de la planta', '🌻', 'i5'), X('sc-light', 'Fa llum?', '💡', 'i5'),
        X('sc-water5', 'L\'aigua', '💧', 'i5'), X('sc-egg', 'Neixen d\'un ou?', '🥚', 'i5'), X('sc-wear', 'Quina roba em poso?', '🧥', 'i5'), X('sc-bugs5', 'Bestioles', '🐜', 'i5'),
        // v2.11: 5 parades més a 1r i 2n
        X('sc1-material', 'De què està fet?', '🪵', 'p1'), X('sc1-diet', 'Què mengen els animals?', '🦁', 'p1'), X('sc1-state', 'Sòlids i líquids', '🧊', 'p1'),
        X('sc1-watercycle', 'El viatge de l\'aigua', '💧', 'p1'), X('sc1-organs', 'Els cinc sentits', '👂', 'p1'),
        X('sc2-body', 'Per dins del cos', '❤️', 'p2'), X('sc2-space', 'El Sol, la Terra i la Lluna', '🌍', 'p2'), X('sc2-sprout', 'De llavor a planta', '🌱', 'p2'),
        X('sc2-forces', 'Empènyer i estirar', '👐', 'p2'), X('sc2-vert', 'Amb ossos o sense', '🦴', 'p2'),
        // v2.11: 5 parades més a 3r i 4t
        X('sc3-rocks', 'Roques i minerals', '🪨', 'p3'), X('sc3-plants', 'Les parts de la planta', '🌿', 'p3'), X('sc3-magnet', 'Els imants', '🧲', 'p3'),
        X('sc3-light', 'La llum', '💡', 'p3'), X('sc3-recycle', 'Reciclem', '♻️', 'p3'),
        X('sc4-energy', 'Fonts d\'energia', '🌬️', 'p4'), X('sc4-states', 'Canvis d\'estat', '♨️', 'p4'), X('sc4-inventions', 'Grans invents', '💡', 'p4'),
        X('sc4-health', 'Hàbits saludables', '🥗', 'p4'), X('sc4-earth', 'La Terra es mou', '🌍', 'p4'),
        // v2.11: 5 parades més a 5è i 6è
        X('sc5-ecosys', 'Productors i consumidors', '🍄', 'p5'), X('sc5-skeleton', 'L\'esquelet', '💀', 'p5'), X('sc5-sound', 'El so', '🔊', 'p5'),
        X('sc5-scimethod', 'El mètode científic', '🔬', 'p5'), X('sc5-nutri', 'Els nutrients', '🥚', 'p5'),
        X('sc6-reprod', 'La reproducció', '🐸', 'p6'), X('sc6-climate', 'El canvi climàtic', '🌡️', 'p6'), X('sc6-matter', 'La matèria', '⚛️', 'p6'),
        X('sc6-scientists', 'Grans científics', '🍎', 'p6'), X('sc6-tech', 'Tecnologia i electricitat', '🔆', 'p6'),
      ],
    },
    // v2.6: el món de la gent i els llocs (1r–2n): coneixement del medi social i cultural del cicle inicial
    soc: {
      id: 'soc', title: 'La gent i els llocs', titleEn: 'People and places', sub: 'El barri, el temps i les festes', icon: '🗺️', color: '#c2410c', bg: 'world-soc',
      deco: ['🗺️', '🏘️', '🚌', '🎄', '🌹', '🏰', '🚦', '⛲', '🧭', '🏛️'],
      units: [
        // 1r
        L('so-family', 'La meva família', '👨‍👩‍👧', 'soc.family', 'so.family', { g: 'p1' }), L('so-places', 'El meu barri', '🏘️', 'soc.places', 'so.places', { g: 'p1' }),
        L('so-jobs', 'Els oficis', '🧑‍🚒', 'soc.jobs', 'so.jobs', { g: 'p1' }), L('so-signs', 'Senyals del carrer', '🚦', 'soc.signs', 'so.signs', { g: 'p1' }),
        L('so-transport', 'Els transports', '🚌', 'soc.transport', 'so.transport', { g: 'p1' }), L('so-life', 'Ens fem grans', '👶', 'soc.life', 'so.life', { g: 'p1' }),
        L('so-festes', 'Les festes', '🌹', 'soc.festes', 'so.festes', { g: 'p1' }), L('so-landscape', 'Platja, muntanya o ciutat?', '🏖️', 'soc.landscape', 'so.landscape', { g: 'p1' }),
        Object.assign(gate('so-gate-1', 'La plaça del poble', '⛲'), { g: 'p1' }),
        // 2n
        L('so-past', 'Abans i ara', '⏳', 'soc.past', 'so.past', { g: 'p2' }), L('so-months', 'Els mesos de l\'any', '🗓️', 'soc.months', 'so.months', { g: 'p2' }),
        L('so-map', 'El plànol del barri', '🧭', 'soc.map', 'so.map', { g: 'p2' }), L('so-tools', 'Cada ofici, la seva eina', '🧰', 'soc.tools', 'so.jobs', { g: 'p2', mode: 'tools' }),
        L('so-public', 'Transport públic', '🎫', 'soc.public', 'so.transport', { g: 'p2', mode: 'public' }), L('so-natural', 'Natural o construït?', '🌉', 'soc.natural', 'so.landscape', { g: 'p2', mode: 'natural' }),
        L('so-street', 'Pel carrer, amb compte', '🦓', 'soc.signs', 'so.signs', { g: 'p2', lvlMin: 4 }), L('so-festes2', 'Festes de tot l\'any', '🎭', 'soc.festes', 'so.festes', { g: 'p2', lvlMin: 4 }),
        Object.assign(gate('so-gate-2', 'L\'ajuntament', '🏛️'), { g: 'p2' }),
        // v2.7: cicle mitjà (3r–4t)
        L('so3-compass', 'Els punts cardinals', '🧭', 'soc.compass', 'so3.compass', { g: 'p3' }), L('so3-relief', 'Muntanyes, valls i planes', '⛰️', 'soc.relief', 'so3.relief', { g: 'p3' }),
        L('so3-cat', 'Catalunya', '🏞️', 'soc.cat', 'so3.cat', { g: 'p3' }), L('so3-sectors', 'Les feines i els sectors', '🏭', 'soc.sectors', 'so3.sectors', { g: 'p3' }),
        Object.assign(gate('so-gate-3', 'La rosa dels vents', '🧭'), { g: 'p3' }),
        L('so4-history', 'Les èpoques de la història', '🏰', 'soc.history', 'so3.history', { g: 'p4' }), L('so4-timeline', 'La línia del temps', '⏳', 'soc.history', 'so3.history', { g: 'p4', lvlMin: 4 }),
        L('so4-cat', 'Coneixem Catalunya', '🎗️', 'soc.cat', 'so3.cat', { g: 'p4', lvlMin: 3 }), L('so4-compass', 'Orientem-nos', '🌅', 'soc.compass', 'so3.compass', { g: 'p4', lvlMin: 4 }),
        L('so4-relief', 'El relleu', '🌋', 'soc.relief', 'so3.relief', { g: 'p4', lvlMin: 3 }),
        Object.assign(gate('so-gate-4', 'El castell medieval', '🏰'), { g: 'p4' }),
        // v2.8: cicle superior (5è–6è)
        L('so5-europe', 'Capitals d\'Europa', '🇪🇺', 'soc.europe', 'so5.quiz', { g: 'p5', mode: 'eu' }), L('so5-climate', 'Els climes', '🌤️', 'soc.climate', 'so5.quiz', { g: 'p5', mode: 'clim' }),
        L('so5-eco', 'Cuidem el planeta', '🌍', 'soc.eco', 'so5.eco', { g: 'p5' }), L('so5-sectors', 'L\'economia', '🏭', 'soc.sectors', 'so3.sectors', { g: 'p5', lvlMin: 4 }),
        Object.assign(gate('so-gate-5', 'El viatge per Europa', '🚆'), { g: 'p5' }),
        L('so6-hist', 'Història de Catalunya', '🛡️', 'soc.hist', 'so5.quiz', { g: 'p6', mode: 'hist' }), L('so6-timeline', 'Línia del temps de Catalunya', '⏳', 'soc.timeline', 'so5.timeline', { g: 'p6' }),
        L('so6-inst', 'Les institucions', '🏛️', 'soc.inst', 'so5.quiz', { g: 'p6', mode: 'inst' }), L('so6-eras', 'Les edats de la història', '🏰', 'soc.history', 'so3.history', { g: 'p6', lvlMin: 5 }),
        Object.assign(gate('so-gate-6', 'El Parlament', '🏛️'), { g: 'p6' }),
        // v2.11: 5 parades més a 1r i 2n
        X('so1-transport', 'Per terra, mar i aire', '✈️', 'p1'), X('so1-shops', 'Les botigues', '🏪', 'p1'), X('so1-services', 'Els serveis del poble', '🏛️', 'p1'),
        X('so1-family', 'La meva família', '👪', 'p1'), X('so1-civic', 'Bons veïns', '🏘️', 'p1'),
        X('so2-cat', 'Catalunya', '🗺️', 'p2'), X('so2-oldnew', 'Abans i ara', '🕰️', 'p2'), X('so2-plan', 'Plànols i punts cardinals', '🧭', 'p2'),
        X('so2-trad', 'Festes i tradicions', '🌹', 'p2'), X('so2-jobs', 'On treballen?', '👷', 'p2'),
        // v2.11: 5 parades més a 3r i 4t
        X('so3-comarca', 'Comarques i municipis', '🗺️', 'p3'), X('so3-landscape', 'Paisatge natural i humà', '🌉', 'p3'), X('so3-prehist', 'La Prehistòria', '🦣', 'p3'),
        X('so3-water', 'Rius, mars i aigua', '🏞️', 'p3'), X('so3-vote', 'Decidim entre tots', '🗳️', 'p3'),
        X('so4-romans', 'Els romans', '🏛️', 'p4'), X('so4-middle', 'L\'edat mitjana', '🏰', 'p4'), X('so4-economy', 'Els sectors de la feina', '🏭', 'p4'),
        X('so4-europe', 'Capitals d\'Europa', '🗼', 'p4'), X('so4-climate', 'El temps i el clima', '🌡️', 'p4'),
        // v2.11: 5 parades més a 5è i 6è
        X('so5-spain', 'Institucions i territori', '📜', 'p5'), X('so5-modern', 'De Colom als Jocs Olímpics', '⛵', 'p5'), X('so5-continents', 'Els continents', '🌍', 'p5'),
        X('so5-population', 'La població', '👥', 'p5'), X('so5-money', 'Diners i consum responsable', '🐷', 'p5'),
        X('so6-democ', 'La democràcia', '🗳️', 'p6'), X('so6-20c', 'El segle XX', '🌕', 'p6'), X('so6-eu', 'La Unió Europea', '🇪🇺', 'p6'),
        X('so6-sdg', 'Un món sostenible', '🌱', 'p6'), X('so6-maps', 'Paral·lels i meridians', '🌐', 'p6'),
      ],
    },
    // v2.7: el món dels robots (des de 4t): pensament computacional i lògica (hi passa el món de la lògica)
    robot: {
      id: 'robot', title: 'El taller dels robots', titleEn: 'The robot workshop', sub: 'Programa, prova i descobreix', icon: '🤖', color: '#4f46e5', bg: 'world-robot',
      deco: ['🤖', '⚙️', '🔋', '💡', '🛰️', '🔧', '🧲', '💻', '🕹️', '📡'],
      units: [
        // 4t
        L('ro-code', 'Programa el robot', '🤖', 'robot.code', 'ro.code', { g: 'p4' }), L('ro-series', 'Sèries amb regla', '🔢', 'robot.series', 'ro.series', { g: 'p4' }),
        L('ro-loop', 'Bucles: repeteix!', '🔁', 'robot.loop', 'ro.loop', { g: 'p4' }), L('ro-cond', 'Si passa això...', '🚦', 'robot.cond', 'ro.cond', { g: 'p4' }),
        L('ro-debug', 'Caça l\'error', '🐞', 'robot.debug', 'ro.debug', { g: 'p4' }), L('ro-deduce', 'Detectius', '🕵️', 'robot.deduce', 'ro.deduce', { g: 'p4' }),
        L('ro-code2', 'Camins amb roques', '🪨', 'robot.code', 'ro.code', { g: 'p4', lvlMin: 3 }),
        Object.assign(gate('ro-gate-1', 'La fàbrica de robots', '🏭'), { g: 'p4' }),
        // v2.8: 5è–6è
        L('ro5-binary', 'El codi binari', '💡', 'robot.binary', 'ro5.binary', { g: 'p5' }), L('ro5-cipher', 'Missatges secrets', '🔐', 'robot.cipher', 'ro5.cipher', { g: 'p5' }),
        L('ro5-data', 'Llegim gràfics', '📊', 'robot.data', 'ro5.data', { g: 'p5' }), L('ro5-code', 'Laberints llargs', '🗺️', 'robot.code', 'ro.code', { g: 'p5', lvlMin: 4 }),
        Object.assign(gate('ro-gate-2', 'La sala dels ordinadors', '💻'), { g: 'p5' }),
        L('ro6-debug', 'Depura el programa', '🐞', 'robot.debug', 'ro.debug', { g: 'p6', lvlMin: 4 }), L('ro6-loop', 'Bucles dobles', '🔁', 'robot.loop', 'ro.loop', { g: 'p6', lvlMin: 4 }),
        L('ro6-binary', 'Binari de 4 bits', '🔢', 'robot.binary', 'ro5.binary', { g: 'p6', lvlMin: 4 }), L('ro6-deduce', 'Grans detectius', '🕵️', 'robot.deduce', 'ro.deduce', { g: 'p6', lvlMin: 4 }),
        Object.assign(gate('ro-gate-3', 'El satèl·lit', '🛰️'), { g: 'p6' }),
        // v2.11: 5 parades més a 4t
        X('ro4-algo', 'Algorismes de cada dia', '🪜', 'p4'), X('ro4-words', 'Paraules de programar', '📖', 'p4'), X('ro4-ifthen', 'Si... aleshores', '🔀', 'p4'),
        X('ro4-grid', 'El robot a la quadrícula', '🗺️', 'p4'), X('ro4-safe', 'Segurs a l\'ordinador', '🔐', 'p4'),
        // v2.11: 5 parades més a 5è i 6è
        X('ro5-scratch', 'Programem figures', '🟥', 'p5'), X('ro5-hardware', 'Maquinari i programari', '🖥️', 'p5'), X('ro5-internet', 'Com funciona internet', '🌐', 'p5'),
        X('ro5-sensors', 'Sensors', '🌡️', 'p5'), X('ro5-debug', 'Caçadors d\'errors', '🐞', 'p5'),
        X('ro6-bits', 'Bits i bytes', '💻', 'p6'), X('ro6-ai', 'La intel·ligència artificial', '🤖', 'p6'), X('ro6-logic', 'I, O, NO', '🔀', 'p6'),
        X('ro6-data', 'Dades i fulls de càlcul', '📈', 'p6'), X('ro6-robots', 'Robots del món real', '🦾', 'p6'),
      ],
    },
    // v2.18: el món de l'àbac (àbac japonès d'ús general). `path: true` = camí propi, igual per a tots els cursos: es comença
    // sempre per la primera etapa. `g` hi fa només d'etapa (pàgina de l'àlbum), no de curs. Generador: gen-abac.js.
    abac: {
      id: 'abac', path: true, title: 'El món de l\'àbac', titleEn: 'The world of the abacus', sub: 'Càlcul amb les mans i amb el cap', icon: '🧮', color: '#0f766e', bg: 'world-abac',
      deco: ['🔴', '🟢', '➕', '🪵', '🔢', '➖', '💡', '🟠'],
      units: [
        // Etapa 1: coneixem l'àbac
        A('ab-zero', 'Hola, àbac!', '👋', 'zero', 'i5'), A('ab-one', 'De l\'1 al 4', '🟢', 'one', 'i5'), A('ab-five', 'La bola del 5', '🖐️', 'five', 'i5'),
        A('ab-nine', 'Del 6 al 9', '🔴', 'nine', 'i5'), A('ab-mix', 'Del 0 al 9', '🔢', 'mix', 'i5'), A('ab-tens', 'Desenes i unitats', '🔟', 'tens', 'i5'),
        Object.assign(gate('ab-gate-1', 'La porta de les boles', '🚪'), { g: 'i5' }),
        // Etapa 2: sumes i restes directes (sense amics del 5 ni del 10)
        A('ab-add', 'Sumem amb boles', '➕', 'add', 'p1'), A('ab-sub', 'Restem amb boles', '➖', 'sub', 'p1'), A('ab-chain', 'Una darrere l\'altra', '🔗', 'chain', 'p1'),
        A('ab-two', 'Dues columnes', '🏛️', 'two', 'p1'),
        Object.assign(gate('ab-gate-2', 'El pont de les columnes', '🌉'), { g: 'p1' }),
        // v2.19. Etapa 3: els amics del 5 (sumar o restar quan no hi ha prou boles de baix)
        A('ab-f5', 'Els amics del 5', '🤝', 'f5', 'p2'), A('ab-f5add', 'Sumem amb l\'amic del 5', '🖐️', 'f5add', 'p2'), A('ab-f5sub', 'Restem amb l\'amic del 5', '👋', 'f5sub', 'p2'),
        Object.assign(gate('ab-gate-3', 'La porta dels cinc amics', '🚪'), { g: 'p2' }),
        // Etapa 4: els amics del 10 (quan no hi cap a la columna)
        A('ab-f10', 'Els amics del 10', '🙌', 'f10', 'p3'), A('ab-f10add', 'Sumem amb l\'amic del 10', '🔟', 'f10add', 'p3'), A('ab-f10sub', 'Restem amb l\'amic del 10', '↩️', 'f10sub', 'p3'),
        A('ab-combo', 'Els dos amics alhora', '🎩', 'combo', 'p3'),
        Object.assign(gate('ab-gate-4', 'El pont dels deu amics', '🌉'), { g: 'p3' }),
        // Etapa 5: nombres grans (més columnes, amb tots els trucs)
        A('ab-hund', 'Les centenes', '💯', 'hund', 'p4'), Object.assign(A('ab-thou', 'Els milers', '🏔️', 'thou', 'p4'), { added: '2.20' }), A('ab-big2', 'Sumes i restes de dues xifres', '✌️', 'big2', 'p4'), A('ab-big3', 'Nombres de tres xifres', '🎯', 'big3', 'p4'),
        A('ab-long', 'Cadenes llargues', '⛓️', 'long', 'p4'),
        Object.assign(gate('ab-gate-5', 'La porta dels nombres grans', '🚪'), { g: 'p4' }),
        // Etapa 6: l'àbac al cap (càlcul mental imaginant l'àbac)
        A('ab-see', 'Fotos de l\'àbac', '📸', 'see', 'p5'), A('ab-mind1', 'L\'àbac imaginari', '🧠', 'mind1', 'p5'), A('ab-mind2', 'Càlcul mental', '⚡', 'mind2', 'p5'),
        Object.assign(gate('ab-gate-6', 'El pont del pensament', '🌉'), { g: 'p5' }),
        // Etapa 7: multiplicar i dividir
        A('ab-mul', 'Multipliquem a trossos', '✖️', 'mul', 'p6'), A('ab-mul2', 'Multiplicacions grans', '🚀', 'mul2', 'p6'), A('ab-div', 'Repartim amb l\'àbac', '➗', 'div', 'p6'),
        Object.assign(A('ab-dec', 'Els decimals', '🔹', 'dec', 'p6'), { added: '2.20' }), Object.assign(A('ab-decop', 'Sumem i restem decimals', '💧', 'decop', 'p6'), { added: '2.20' }),   // v2.20
        Object.assign(gate('ab-gate-7', 'La porta dels mestres', '🏆'), { g: 'p6' }),
      ],
    },
    // v2.8: el món de l'art i la música (I3–6è)
    art: {
      id: 'art', title: 'El taller de l\'art i la música', titleEn: 'The art and music studio', sub: 'Colors, línies, instruments i ritmes', icon: '🎨', color: '#db2777', bg: 'world-art',
      deco: ['🎨', '🖌️', '🎻', '🥁', '🎺', '🖍️', '🎶', '🖼️', '🎹', '✏️'],
      units: [
        L('ar-colors', 'Els colors', '🖍️', 'art.colors', 'ar.colors', { g: 'i3' }), L('ar-instr', 'Instruments', '🥁', 'art.instr', 'ar.instr', { g: 'i3' }),
        L('ar-lines', 'Línies', '✏️', 'art.lines', 'ar.lines', { g: 'i4' }), L('ar-rhythm', 'Seguim el ritme', '👏', 'art.rhythm', 'ar.rhythm', { g: 'i4' }),
        Object.assign(gate('ar-gate-1', 'El taller de pintura', '🖌️'), { g: 'i4' }),
        L('ar-notes', 'Do, re, mi', '🎵', 'art.notes', 'ar.notes', { g: 'i5' }), L('ar-colors2', 'Més colors', '🌈', 'art.colors', 'ar.colors', { g: 'i5', lvlMin: 3 }),
        L('ar-mix', 'Barregem colors', '🎨', 'art.mix', 'ar.mix', { g: 'p1' }), L('ar-lines2', 'Línies i formes', '〰️', 'art.lines', 'ar.lines', { g: 'p1', lvlMin: 3 }),
        Object.assign(gate('ar-gate-2', 'L\'escenari', '🎭'), { g: 'p1' }),
        L('ar-warm', 'Colors càlids i freds', '🔥', 'art.warm', 'ar.warm', { g: 'p2' }), L('ar-rhythm2', 'Ritmes amb el cos', '🦶', 'art.rhythm', 'ar.rhythm', { g: 'p2', lvlMin: 3 }),
        L('ar-fam', 'Corda, vent i percussió', '🎻', 'art.families', 'ar.instr', { g: 'p3', mode: 'fam', lvlMin: 3 }), L('ar-notes2', 'L\'escala musical', '🎼', 'art.notes', 'ar.notes', { g: 'p3', lvlMin: 3 }),
        Object.assign(gate('ar-gate-3', 'La cobla', '🎶'), { g: 'p3' }),
        L('ar-quiz', 'Artistes i tradicions', '🖼️', 'art.quiz', 'ar.quiz', { g: 'p4' }), L('ar-mix2', 'Barreges difícils', '🧪', 'art.mix', 'ar.mix', { g: 'p4', lvlMin: 4 }),
        L('ar-fam2', 'L\'orquestra', '🎺', 'art.families', 'ar.instr', { g: 'p5', mode: 'fam', lvlMin: 4 }), L('ar-quiz2', 'Gaudí, Miró i Casals', '⛪', 'art.quiz', 'ar.quiz', { g: 'p5', lvlMin: 3 }),
        Object.assign(gate('ar-gate-4', 'El museu', '🏛️'), { g: 'p5' }),
        L('ar-notes3', 'Totes les notes', '🎹', 'art.notes', 'ar.notes', { g: 'p6', lvlMin: 5 }), L('ar-quiz3', 'Gran concurs d\'art', '🏆', 'art.quiz', 'ar.quiz', { g: 'p6', lvlMin: 4 }),
        Object.assign(gate('ar-gate-5', 'La gran exposició', '🌟'), { g: 'p6' }),
        // v2.11: més parades d'infantil (I3: 5, I4: 10, I5: 10)
        X('ar-loud', 'Fort o fluix', '🔊', 'i3'), X('ar-tools', 'Per pintar i dibuixar', '🖌️', 'i3'), X('ar-fastslow', 'Ràpid o lent', '🐇', 'i3'),
        X('ar-colorpairs', 'Colors i coses', '🟥', 'i3'), X('ar-natsounds', 'Sons de la natura', '🌧️', 'i3'),
        X('ar-shapes4', 'Formes per dibuixar', '🔺', 'i4'), X('ar-natcolors', 'Colors de la natura', '🌿', 'i4'), X('ar-blowhit', 'Bufar o picar', '🎺', 'i4'),
        X('ar-highlow', 'Agut o greu', '🐦', 'i4'), X('ar-longshort', 'Sons llargs i curts', '〰️', 'i4'), X('ar-artists', 'Artistes i eines', '🧑‍🎨', 'i4'),
        X('ar-rhythmpat', 'Ritmes que es repeteixen', '👏', 'i4'), X('ar-festes', 'Festes de l\'any', '🌹', 'i4'), X('ar-pictures', 'Mirem quadres', '🖼️', 'i4'),
        L('ar-rhythm3', 'Ritmes més llargs', '🥁', 'art.rhythm3', 'ar.rhythm', { g: 'i4', lvlMin: 3, added: '2.11' }),
        X('ar-mix5', 'Barregem colors', '🎨', 'i5'), X('ar-fam5', 'Famílies d\'instruments', '🎻', 'i5'), X('ar-lightdark', 'Clars i foscos', '🌗', 'i5'),
        X('ar-dances', 'Danses i festes', '💃', 'i5'), X('ar-texture', 'Suau o aspre', '🧸', 'i5'), X('ar-orch', 'Coneixem instruments', '🎹', 'i5'),
        X('ar-paintorder', 'Pas a pas', '🖌️', 'i5'), L('ar-mosaic', 'Copia el mosaic de colors', '🟦', 'art.mosaic', 'lg.copy', { g: 'i5', lvlMin: 2, added: '2.11' }),
        X('ar-artjobs', 'Oficis de l\'art', '🎭', 'i5'), X('ar-songs', 'Cançons populars', '🎵', 'i5'),
        // v2.11: 5 parades més a 1r i 2n
        X('ar1-primary', 'Colors primaris', '🎨', 'p1'), X('ar1-material', 'Instruments de fusta i de metall', '🎺', 'p1'), X('ar1-group', 'Solistes, duets i cors', '🎤', 'p1'),
        X('ar1-museum', 'Anem al museu', '🖼️', 'p1'), X('ar1-symbols', 'Notes i pentagrama', '🎼', 'p1'),
        X('ar2-cobla', 'La cobla i la sardana', '🎶', 'p2'), X('ar2-miro', 'Miró i Gaudí', '⭐', 'p2'), X('ar2-notes', 'Rodones, blanques i negres', '🎵', 'p2'),
        X('ar2-theatre', 'Fem teatre', '🎭', 'p2'), X('ar2-warmcool', 'Colors càlids i freds', '🔥', 'p2'),
        // v2.11: 5 parades més a 3r i 4t
        X('ar3-instr', 'Corda, vent i percussió', '🎻', 'p3'), X('ar3-painters', 'Pintors famosos', '🖼️', 'p3'), X('ar3-tempo', 'Ràpid, lent, fort i fluix', '🎚️', 'p3'),
        X('ar3-lines', 'Tipus de línies', '〰️', 'p3'), X('ar3-world', 'Músiques del món', '🌍', 'p3'),
        X('ar4-perspective', 'Lluny i a prop', '🏔️', 'p4'), X('ar4-orch', 'L\'orquestra', '🎺', 'p4'), X('ar4-photo', 'Foto i cinema', '📷', 'p4'),
        X('ar4-songs', 'Cançons populars', '🎤', 'p4'), X('ar4-design', 'Eines de l\'artista', '✂️', 'p4'),
        // v2.11: 5 parades més a 5è i 6è
        X('ar5-styles', 'Estils artístics', '⛪', 'p5'), X('ar5-composers', 'Grans compositors', '🎹', 'p5'), X('ar5-rhythm', 'Compassos i figures', '🎼', 'p5'),
        X('ar5-color', 'Colors complementaris', '🟪', 'p5'), X('ar5-media', 'Imatges i publicitat', '📺', 'p5'),
        X('ar6-cinema', 'El cinema', '🎬', 'p6'), X('ar6-architects', 'Arquitectes', '🏛️', 'p6'), X('ar6-genres', 'Clàssica i moderna', '🎸', 'p6'),
        X('ar6-dance', 'Danses i castells', '🩰', 'p6'), X('ar6-project', 'Fem un projecte artístic', '🎨', 'p6'),
      ],
    },
  };
  Object.values(worlds).forEach((w) => w.units.forEach((u, i) => { u.area = w.id; u.index = i; if (!u.concept) u.concept = w.id + '.' + (u.kind === 'game' ? 'games' : u.kind === 'gate' ? 'review' : u.kind === 'talk' ? 'talk' : 'stories'); }));

  /* ---------- Cursos (v2.2) ----------
   * Cada parada pertany a un curs (`g`), que és la regió del mapa on surt. Els ids no canvien mai:
   * el curs només decideix QUINES parades veu cada infant. Les parades noves poden portar `g` al constructor
   * (p. ex. L('m-frac', ..., { g: 'p3' })); les de la 2.0–2.1 el tenen en aquesta taula (orientativa, Decrets 21/2023 i 175/2022). */
  const GRADES = ['i3', 'i4', 'i5', 'p1', 'p2', 'p3', 'p4', 'p5', 'p6'];
  const GRADE_NAME = { i3: 'I3', i4: 'I4', i5: 'I5', p1: '1r', p2: '2n', p3: '3r', p4: '4t', p5: '5è', p6: '6è' };
  const GRADE_LONG = { i3: 'I3 (infantil, 3 anys)', i4: 'I4 (infantil, 4 anys)', i5: 'I5 (infantil, 5 anys)', p1: '1r de primària', p2: '2n de primària', p3: '3r de primària', p4: '4t de primària', p5: '5è de primària', p6: '6è de primària' };
  const GRADE_OF = {
    i3: 'm-count m-match m-compare m-shapes ' +
      'r-vowels r-story-1 r-syll r-rhyme r-story-2 ' +
      'en-greetings en-colors en-numbers en-song-colors en-animals en-gate-1 en-song-hello ' +
      'lg-colorseq lg-sortcolor lg-odd lg-memory lg-sortshape lg-shadow',
    i4: 'm-numrec m-balloons m-gate-1 m-patterns m-order m-missing m-add10 m-sub10 m-addsub10 m-space m-maze ' +
      'r-keyboard r-g2 r-initial r-g3 r-balloons r-build r-gate-1 r-g4 r-gap r-gapvowel r-story-3 r-final r-syljoin r-sortvc ' +
      'en-food en-story-1 en-body en-talk-hello en-family en-jump en-clothes en-song-count en-emotions en-gate-2 en-toys en-song-animals ' +
      'lg-shapeseq lg-necklace lg-story lg-routine lg-routine2 lg-copy lg-gate-1 lg-diff lg-relate lg-objseq lg-seqbuild lg-sortanimal lg-maze lg-gone lg-orient lg-lr lg-lrmaze lg-maze2 lg-lrmaze2 lg-puzzle lg-sudoku lg-gate-2',
    i5: 'm-add m-jump m-sub m-problems1 m-gate-2 m-double m-bonds ' +
      'r-read r-gap2 r-missing r-case r-jump r-g5 r-wordimg r-type r-gate-2 r-story-4 r-sentence r-story-5 r-syllread r-abc r-gate-4 ' +
      'en-house en-objects en-story-2 en-instr en-school en-talk-snack en-transport en-days en-weather en-arrows en-talk-feel en-actions en-gate-3 en-song-days en-song-weather en-opposites en-nature ' +
      'lg-code lg-symmetry lg-oddrule lg-story2 lg-rotate lg-simon lg-analogy lg-hidden lg-sort2 lg-gate-3',
    p1: 'm-tens m-money m-clock m-gate-3 m-count100 m-skip m-numline m-evenodd m-gate-4 m-mental m-decomp m-place m-length m-geometry m-order2 ' +
      'r-digraph r-dict r-gate-3 r-story-6 r-maze r-story-7 r-story-8 r-article r-plural r-opposite r-wordsort r-story-9 ' +
      'en-story-3 en-talk-park en-balloons en-story-4 en-talk-store en-maze en-where ' +
      'lg-code2 lg-tangram lg-seqerror lg-diff2 lg-deduce lg-copymem lg-function lg-cause lg-sudoku2 lg-gate-4',
    p2: 'm-problems m-mult m-jump2 m-add2 m-sub2 m-share m-groups m-weight m-capacity m-gate-5 m-clockset m-change m-chart m-problems2 m-mult2 m-gate-6 ' +
      'r-sentbuild r-truefalse r-instr r-story-10 r-comp r-story-11 r-gate-5 ' +
      'en-story-5 en-talk-weather en-story-6 en-sort en-match en-jobs en-gate-4 ' +
      'lg-route lg-seqmix lg-piece lg-story3 lg-cubes lg-matrix lg-code3 lg-memory2 lg-symmetry2 lg-gate-5',
  };
  const gOf = {};
  Object.entries(GRADE_OF).forEach(([g, ids]) => ids.split(/\s+/).filter(Boolean).forEach((id) => { gOf[id] = g; }));
  Object.values(worlds).forEach((w) => w.units.forEach((u) => {
    if (!u.g) u.g = gOf[u.id] || 'i3';
    u.gi = GRADES.indexOf(u.g);
  }));
  // Cursos on surt cada món (el de la lògica passa al món dels robots a partir de 4t).
  const WORLD_GRADES = { en: ['i3', 'p6'], math: ['i3', 'p6'], read: ['i3', 'p6'], logic: ['i3', 'p3'], feel: ['i3', 'p2'], sci: ['i5', 'p6'], soc: ['p1', 'p6'], robot: ['p4', 'p6'], art: ['i3', 'p6'], abac: ['i5', 'p6'] };
  Object.entries(WORLD_GRADES).forEach(([a, r]) => { worlds[a].from = r[0]; worlds[a].to = r[1]; });
  // Nom de la regió del mapa de cada curs.
  const REGIONS = {
    abac: ['', '', '🧮 Coneixem l\'àbac', '➕ Sumem i restem', '🤝 Els amics del 5', '🙌 Els amics del 10', '🏛️ Nombres grans', '🧠 L\'àbac al cap', '✖️ Multipliquem i dividim'],   // per etapes (àlbum)
    math: ['🐣 El niu dels números', '🐄 La granja', '🌉 El riu', '🐉 La cova del drac', '🏔️ El cim', '🧊 El país del gel', '🎪 El circ dels números', '🏰 El castell dels números', '🚀 Els números de l\'espai'],
    read: ['🌼 El prat de les vocals', '🌲 El bosc de les síl·labes', '🍄 El camí de les paraules', '🏰 El castell de les paraules', '🧙‍♀️ La torre dels contes', '🌊 El riu de les rimes', '📜 La biblioteca màgica', '🗝️ La cambra dels secrets', '🐲 La muntanya del drac lector'],
    en: ['🌳 El parc de Hello', '🏡 El barri', '🏙️ La gran ciutat', '🚢 El port', '🌉 El gran pont', '🚂 El tren de la costa', '🌵 El desert', '🏞️ Els parcs nacionals', '🌌 El cel de les estrelles'],
    sci: ['', '', '🌻 L\'hort', '🌳 El bosc dels científics', '🔬 El gran laboratori', '🦌 La reserva natural', '🛠️ El taller de l\'inventor', '🔭 L\'observatori', '⚗️ El laboratori secret'],
    soc: ['', '', '', '🏘️ El meu barri', '🚉 La ciutat', '🏞️ La comarca', '🏰 El país i la història', '🇪🇺 Europa', '🏛️ El Parlament'],
    feel: ['🌷 El prat de les cares', '🌳 La casa de l\'arbre', '🦋 El jardí secret', '🌈 El pont dels amics', '🏔️ El cim de les emocions', '', '', '', ''],
    robot: ['', '', '', '', '', '', '⚙️ El taller', '💻 La sala dels ordinadors', '🛰️ L\'estació espacial'],
    art: ['🖍️ Les ceres', '✏️ El quadern de dibuix', '🎵 La caixa de música', '🎨 La paleta', '🌈 L\'arc de Sant Martí', '🎶 La cobla', '🖼️ La galeria', '🏛️ El museu', '🌟 La gran exposició'],
    logic: ['🌈 La vall dels colors', '🌲 El bosc dels misteris', '🤖 Les muntanyes dels robots', '🏴‍☠️ L\'illa dels pirates', '🏰 El castell de les estrelles', '🔮 La torre dels enigmes', '', '', ''],
  };

  const C = {
    worlds,
    areaOf: (u) => u.area,
    unit(id) { for (const w of Object.values(worlds)) { const u = w.units.find((x) => x.id === id); if (u) return u; } return null; },
    GRADES, GRADE_NAME, GRADE_LONG, REGIONS,
    /** Curs de l'infant ('' si encara no l'ha triat). */
    grade() { const g = OM.store.state.profile.grade; return GRADES.includes(g) ? g : ''; },
    /** v2.28: canvia el curs general. Un món que anava més endavant (per la prova de nivell o els pares) i que el curs nou ja atrapa, el torna a seguir. */
    setGrade(st, g) {
      const ix = (x) => GRADES.indexOf(x), old = ix(st.profile.grade), ag = st.settings.areaGrade;
      if (old >= 0) Object.keys(ag).forEach((a) => { if (ix(ag[a]) > old && ix(ag[a]) <= ix(g)) delete ag[a]; });
      st.profile.grade = g; st.profile.gradeSet = true;
    },
    /** Curs que s'aplica a una àrea: el de l'àrea si els pares n'han triat un, si no el general. */
    // Als mons de camí propi (`path`) no hi ha curs: '' (i gradeIdx, -1).
    gradeOf(area) { if (worlds[area] && worlds[area].path) return ''; const g = (OM.store.state.settings.areaGrade || {})[area]; return GRADES.includes(g) ? g : C.grade(); },
    gradeIdx(area) { return GRADES.indexOf(C.gradeOf(area)); },
    /** Mons que surten amb el curs actual (només els que tenen parades per a aquest curs). */
    areas() { return C.AREAS.filter((a) => { const w = worlds[a], gi = C.gradeIdx(a); if (w.path) return C.pathOn(a); return gi < 0 || (gi >= GRADES.indexOf(w.from) && gi <= GRADES.indexOf(w.to) && C.units(a).length > 0); }); },
    /** Un món de camí propi surt a partir del seu primer curs, o abans si els pares ho activen (`settings.showAbac`). */
    pathOn(area) { const g = GRADES.indexOf(C.grade()); return (g < 0 || g >= GRADES.indexOf(worlds[area].from) || !!OM.store.state.settings.showAbac) && C.units(area).length > 0; },
    /** Parades visibles del món: curs anterior (repàs) + curs actual (+ el següent si els pares ho activen),
     *  ordenades per curs. Sense curs triat (abans de triar-lo o en mode consulta d'un infant antic): totes, en l'ordre de sempre. */
    units(area) {
      const st = OM.store.state.settings;
      const list = worlds[area].units.filter((u) => !st.disabled.includes(u.id));
      const gi = C.gradeIdx(area);
      if (gi < 0) return list;
      const hi = gi + (st.showNext ? 1 : 0);
      return list.filter((u) => u.gi >= gi - 1 && u.gi <= hi).sort((a, b) => a.gi - b.gi || a.index - b.index);
    },
    /** v2.22: posició, dins de la llista del món, de la parada on comença el camí (`settings.startAt[món]`); -1 si comença pel principi. */
    startIdx(area, list) {
      const st = OM.store.state.settings, id = (st.startAt || {})[area], u = id && C.unit(id);
      if (!u) return -1;
      list = list || C.units(area);
      const i = list.indexOf(u);
      // Si els pares han desactivat aquella parada, la següent del mateix camí (o curs).
      return i >= 0 || !st.disabled.includes(id) ? i : list.findIndex((x) => x.index > u.index && (worlds[area].path || x.gi === u.gi));
    },
    /** v2.28: ja començava més endavant en un curs superior i ha tornat a aquest? Aleshores té tot el curs obert (no es tanca res del que ja tenia). */
    startsAbove(area) {
      const gi = C.gradeIdx(area), u = C.unit((OM.store.state.settings.startAt || {})[area]);
      return gi >= 0 && !!u && u.area === area && u.gi > gi;
    },
    unitProgress(u) { return (OM.store.state.progress[u.area] || {})[u.id] || { stars: 0, plays: 0 }; },
    isUnlocked(u) {
      if (OM.store.state.settings.unlockAll) return true;
      if (C.unitProgress(u).plays > 0) return true;   // una parada jugada no es torna a tancar mai
      const list = C.units(u.area);
      const i = list.indexOf(u);
      if (i < 0) return false;
      if (i === 0) return true;
      // v2.22: la prova de nivell (o els pares) pot obrir el camí d'un món fins a una parada (`settings.startAt`), sense marcar res com a jugat.
      if (i <= C.startIdx(u.area, list)) return true;
      const gi = C.gradeIdx(u.area);
      if (u.gi <= gi && C.startsAbove(u.area)) return true;
      if (gi >= 0) {
        if (u.gi < gi) return true;                    // regió del curs anterior: tot obert per repassar
        if (list[i - 1].gi !== u.gi) return true;      // primera parada de la regió del curs
      }
      if (C.unitProgress(list[i - 1]).plays > 0) return true;
      // Parades inserides en una versió posterior (`added`): no tanquen les parades antigues que ja eren obertes.
      // Una parada antiga mira la parada antiga anterior (de la mateixa regió); les noves s'obren una darrere l'altra.
      if (!u.added && list[i - 1].added) {
        let j = i - 1;
        while (j >= 0 && list[j].added && (gi < 0 || list[j].gi === u.gi)) j--;
        if (j < 0 || (gi >= 0 && list[j].gi !== u.gi)) return true;
        return C.unitProgress(list[j]).plays > 0;
      }
      return false;
    },
    available(area) { return C.units(area).filter((u) => C.isUnlocked(u)); },
    /** Parada següent: primer la del curs actual, després la del curs següent (si es mostra) i, si no, la de repàs. */
    nextUnit(area) {
      const list = C.units(area), gi = C.gradeIdx(area);
      const free = (u) => C.isUnlocked(u) && !C.unitProgress(u).plays;
      const from = C.startIdx(area, list), ahead = from > 0 && (gi < 0 || list[from].gi === gi) ? list.slice(from).find(free) : null;   // v2.22: després de la prova de nivell (només la del curs d'ara)
      if (ahead) return ahead;
      if (gi >= 0) {
        const pick = list.find((u) => u.gi === gi && free(u)) || list.find((u) => u.gi > gi && free(u)) || list.find(free);
        return pick || list.filter((u) => u.gi === gi && C.isUnlocked(u)).pop() || list.filter((u) => C.isUnlocked(u)).pop();
      }
      return list.find(free) || list.filter((u) => C.isUnlocked(u)).pop();
    },
    /** Conceptes de lliçó d'una àrea (per al panell de pares). */
    concepts(area) {
      const seen = new Map();
      worlds[area].units.forEach((u) => { if (u.kind === 'lesson' && !seen.has(u.concept)) seen.set(u.concept, u); });
      return Array.from(seen.values());
    },
    areaName: { en: 'Anglès', math: 'Matemàtiques', read: 'Lectura', logic: 'Lògica', feel: 'Emocions', sci: 'Ciència', soc: 'Gent i llocs', robot: 'Robots', art: 'Art i música', abac: 'Àbac' },
    AREAS: ['read', 'math', 'en', 'logic', 'feel', 'sci', 'soc', 'robot', 'art', 'abac'],
    stories() {
      const S = [].concat(OM.content.catalan.stories, OM.content.english.stories);
      return S.sort((a, b) => a.level - b.level);
    },
    story(id) { return C.stories().find((s) => s.id === id); },
    song(id) { return OM.content.english.songs.find((s) => s.id === id); },
    talk(id) { return OM.content.english.conversations.find((s) => s.id === id); },
  };

  OM.curriculum = C;
})();
