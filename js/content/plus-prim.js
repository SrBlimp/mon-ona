/* Continguts de les parades noves de primària (v2.11): 5 parades més per món i curs (1r–6è).
 * Mateix format de bancs que plus-inf.js (vegeu-ne la capçalera). A més:
 *   quiz → [pregunta ca, pregunta en, [bona ca, en], [[dolenta ca, en], ...], emoji, (pista [ca, en])]
 *   b.en: pregunta i respostes en anglès (contingut que s'aprèn); b.ca: contingut de lectura en català.
 * Textos parlats sense el verb «voler». */
(function () {
  'use strict';
  const OM = window.OM;
  OM.content = OM.content || {};
  const P = OM.content.plus = OM.content.plus || {};
  const EN = OM.content.english;
  const T = (id, ca, icon, words, sentences) => ({ id, ca, icon, words, sentences: sentences || [], intro: '' });
  const w = (en, ca, e) => ({ en, ca, e });

  /* ======================= 1r ======================= */
  EN.themes.push(
    T('kitchen', 'La cuina', '🍳', [w('cup', 'tassa', '☕'), w('plate', 'plat', '🍽️'), w('spoon', 'cullera', '🥄'), w('fork', 'forquilla', '🍴'), w('bowl', 'bol', '🥣'),
      w('pan', 'paella', '🍳'), w('glass', 'got', '🥛'), w('bottle', 'biberó', '🍼'), w('teapot', 'tetera', '🫖'), w('knife', 'ganivet', '🔪'), w('jar', 'pot', '🫙')],
      [{ en: 'I eat soup with a spoon.', e: '🥄' }, { en: 'Put the plate on the table.', e: '🍽️' }]),
    T('camping', 'D\'acampada', '⛺', [w('tent', 'tenda', '⛺'), w('campfire', 'foguera', '🔥'), w('flashlight', 'llanterna', '🔦'), w('backpack', 'motxilla', '🎒'), w('map', 'mapa', '🗺️'),
      w('compass', 'brúixola', '🧭'), w('boots', 'botes', '🥾'), w('mountain', 'muntanya', '⛰️'), w('lake', 'llac', '🏞️'), w('forest', 'bosc', '🌲'), w('stars', 'estrelles', '✨')],
      [{ en: 'We sleep in a tent.', e: '⛺' }, { en: 'I see the stars at night.', e: '✨' }]),
  );
  P['en-read1'] = { k: 'pairs', text: 'en', noText: true, q: ['Llegeix la paraula en anglès i uneix-la amb el dibuix.', 'Read the English word and match it with the picture.'],
    items: [['', 'gat', 'cat', '🐱'], ['', 'gos', 'dog', '🐶'], ['', 'sol', 'sun', '☀️'], ['', 'pastís', 'cake', '🎂'], ['', 'peix', 'fish', '🐟'], ['', 'llibre', 'book', '📖'],
      ['', 'pilota', 'ball', '⚽'], ['', 'arbre', 'tree', '🌳'], ['', 'cotxe', 'car', '🚗'], ['', 'casa', 'house', '🏠']].map((x) => x.concat(['', ''])) };
  P['en-ing'] = { k: 'pic', en: true, items: [
    ['🔎', 'Qui està nedant? Escolta-ho en anglès.', 'Who is swimming?', ['🏊', 'nedant', 'swimming'], [['🚴', 'en bici', 'riding a bike'], ['😴', 'dormint', 'sleeping'], ['🎤', 'cantant', 'singing']]],
    ['🔎', 'Qui està dormint? Escolta-ho en anglès.', 'Who is sleeping?', ['😴', 'dormint', 'sleeping'], [['🏃', 'corrent', 'running'], ['💃', 'ballant', 'dancing'], ['🍽️', 'menjant', 'eating']]],
    ['🔎', 'Qui està ballant? Escolta-ho en anglès.', 'Who is dancing?', ['💃', 'ballant', 'dancing'], [['📖', 'llegint', 'reading'], ['🏊', 'nedant', 'swimming'], ['😴', 'dormint', 'sleeping']]],
    ['🔎', 'Qui està llegint? Escolta-ho en anglès.', 'Who is reading?', ['📖', 'llegint', 'reading'], [['🎤', 'cantant', 'singing'], ['🚴', 'en bici', 'riding a bike'], ['🏃', 'corrent', 'running']]],
    ['🔎', 'Qui està corrent? Escolta-ho en anglès.', 'Who is running?', ['🏃', 'corrent', 'running'], [['😴', 'dormint', 'sleeping'], ['📖', 'llegint', 'reading'], ['🧘', 'fent ioga', 'doing yoga']]],
    ['🔎', 'Qui està cantant? Escolta-ho en anglès.', 'Who is singing?', ['🎤', 'cantant', 'singing'], [['🏊', 'nedant', 'swimming'], ['💃', 'ballant', 'dancing'], ['🧹', 'escombrant', 'sweeping']]],
    ['🔎', 'Qui està menjant? Escolta-ho en anglès.', 'Who is eating?', ['😋', 'menjant', 'eating'], [['🏃', 'corrent', 'running'], ['🎤', 'cantant', 'singing'], ['😴', 'dormint', 'sleeping']]],
    ['🔎', 'Qui està pintant? Escolta-ho en anglès.', 'Who is painting?', ['🧑‍🎨', 'pintant', 'painting'], [['🚴', 'en bici', 'riding a bike'], ['🏊', 'nedant', 'swimming'], ['📖', 'llegint', 'reading']]],
  ] };
  EN.stories.push({ id: 'en-story-11', lang: 'en', level: 3, title: 'The Lost Kitten', cover: '🐱', pages: [
    { t: 'Sam has a little gray kitten called Pip.', e: '👦🐱', ca: 'En Sam té un gatet gris que es diu Pip.' }, { t: 'One morning, Pip is not in his bed.', e: '🛏️❓', ca: 'Un matí, en Pip no és al seu llit.' },
    { t: 'Sam looks under the table and behind the sofa.', e: '🔎🛋️', ca: 'En Sam busca sota la taula i darrere el sofà.' }, { t: 'Then he hears a small meow from the closet.', e: '🚪🐱', ca: 'Llavors sent un mèu petit des de l\'armari.' },
    { t: 'Pip is sleeping in a warm sweater. Silly kitten!', e: '🧶🐱😴', ca: 'En Pip dorm dins d\'un jersei calent. Quin gatet!' } ],
    quiz: [{ q: 'What color is Pip?', ca: 'De quin color és en Pip?', opts: ['gray', 'black', 'orange'], a: 0 }, { q: 'Where is Pip?', ca: 'On és en Pip?', opts: ['in the closet', 'in the garden', 'in the car'], a: 0 }, { q: 'What is Pip doing?', ca: 'Què fa en Pip?', opts: ['sleeping', 'eating', 'playing'], a: 0 }] });

  P['m1-probs'] = { k: 'quiz', items: [
    ['Tinc 5 pomes i en compro 3 més. Quantes en tinc?', 'I have 5 apples and buy 3 more. How many do I have?', ['8', '8'], [['7', '7'], ['9', '9'], ['2', '2']], '🍎'],
    ['Hi ha 9 ocells i se\'n van 4. Quants en queden?', 'There are 9 birds and 4 fly away. How many are left?', ['5', '5'], [['4', '4'], ['6', '6'], ['13', '13']], '🐦'],
    ['La Júlia té 6 cromos i en Biel en té 6. Quants en tenen entre tots dos?', 'Julia has 6 stickers and Biel has 6. How many do they have together?', ['12', '12'], [['10', '10'], ['6', '6'], ['13', '13']], '🃏'],
    ['En una capsa hi ha 15 llapis. Se\'n perden 5. Quants en queden?', 'A box has 15 pencils. 5 get lost. How many are left?', ['10', '10'], [['20', '20'], ['5', '5'], ['11', '11']], '✏️'],
    ['A l\'autobús hi ha 12 persones i en pugen 4. Quantes n\'hi ha ara?', 'There are 12 people on the bus and 4 get on. How many now?', ['16', '16'], [['8', '8'], ['14', '14'], ['15', '15']], '🚌'],
    ['Tinc 10 euros i em gasto 3 euros. Quants me\'n queden?', 'I have 10 euros and spend 3. How many are left?', ['7', '7'], [['13', '13'], ['6', '6'], ['8', '8']], '💶'],
    ['En un plat hi ha 4 galetes i en un altre 7. Quantes galetes hi ha en total?', 'One plate has 4 cookies and another has 7. How many in total?', ['11', '11'], [['10', '10'], ['3', '3'], ['12', '12']], '🍪'],
  ], hint: ['Pensa si n\'hi ha més (sumar) o menys (restar) al final.', 'Think whether there are more (add) or fewer (subtract) at the end.'] };
  P['m1-geo'] = { k: 'quiz', items: [
    ['Quants costats té un triangle?', 'How many sides does a triangle have?', ['3', '3'], [['4', '4'], ['5', '5'], ['0', '0']], '🔺'],
    ['Quants costats té un quadrat?', 'How many sides does a square have?', ['4', '4'], [['3', '3'], ['6', '6'], ['5', '5']], '🟥'],
    ['Quina figura no té cap costat recte?', 'Which shape has no straight sides?', ['el cercle', 'the circle'], [['el quadrat', 'the square'], ['el triangle', 'the triangle'], ['el rectangle', 'the rectangle']], '⚪'],
    ['Quina figura té 4 costats, dos de llargs i dos de curts?', 'Which shape has 4 sides, two long and two short?', ['el rectangle', 'the rectangle'], [['el triangle', 'the triangle'], ['el cercle', 'the circle'], ['l\'hexàgon', 'the hexagon']], '🟫'],
    ['Quants vèrtexs (puntes) té un triangle?', 'How many corners does a triangle have?', ['3', '3'], [['4', '4'], ['2', '2'], ['1', '1']], '🔺'],
    ['Una pilota té forma de...', 'A ball is shaped like a...', ['esfera', 'sphere'], [['cub', 'cube'], ['con', 'cone'], ['piràmide', 'pyramid']], '⚽'],
    ['Quants costats té un hexàgon, com les cel·les del rusc?', 'How many sides does a hexagon have, like honeycomb cells?', ['6', '6'], [['5', '5'], ['8', '8'], ['4', '4']], '🐝'],
  ] };
  P['r1-riddles'] = { k: 'quiz', ca: true, items: [
    ['Té escates, neda i viu al mar. Què és?', '', ['el peix', ''], [['el gat', ''], ['l\'ocell', ''], ['la vaca', '']], '🌊'],
    ['És groc, és rodó i escalfa la Terra. Què és?', '', ['el sol', ''], [['la lluna', ''], ['el núvol', ''], ['la pluja', '']], '🌍'],
    ['Té quatre rodes i porta molta gent. Què és?', '', ['l\'autobús', ''], [['la bici', ''], ['el vaixell', ''], ['el patinet', '']], '🚏'],
    ['Té fulles però no és un arbre: s\'obre i s\'hi llegeix. Què és?', '', ['el llibre', ''], [['la flor', ''], ['la planta', ''], ['el bolet', '']], '📚'],
    ['És blanca, cau del cel quan fa fred. Què és?', '', ['la neu', ''], [['la sorra', ''], ['la llet', ''], ['la farina', '']], '🥶'],
    ['Té agulles però no cus: fa tic-tac. Què és?', '', ['el rellotge', ''], [['l\'eriçó', ''], ['el pi', ''], ['la màquina de cosir', '']], '⏱️'],
    ['Té dents però no menja: serveix per pentinar. Què és?', '', ['la pinta', ''], [['el gos', ''], ['la boca', ''], ['la forquilla', '']], '💇'],
  ], hint: ['Llegeix totes les pistes i pensa què les compleix totes.', 'Read all the clues and think what fits them all.'] };
  P['r1-gender'] = { k: 'sort', wca: true, binsCa: true, q: ['Va amb «el» o amb «la»?', 'Does it go with "el" or "la"?'],
    bins: [['m', '👦', 'el', 'el'], ['f', '👧', 'la', 'la']],
    items: [['🐱', 'gat', 'cat', 'm'], ['🍞', 'pa', 'bread', 'm'], ['☀️', 'sol', 'sun', 'm'], ['🚂', 'tren', 'train', 'm'], ['🍦', 'gelat', 'ice cream', 'm'], ['🐸', 'gripau', 'toad', 'm'],
      ['🌙', 'lluna', 'moon', 'f'], ['🏠', 'casa', 'house', 'f'], ['🍎', 'poma', 'apple', 'f'], ['🐮', 'vaca', 'cow', 'f'], ['⚽', 'pilota', 'ball', 'f'], ['🪑', 'cadira', 'chair', 'f']] };
  P['r1-compound'] = { k: 'quiz', ca: true, items: [
    ['gira + sol =', '', ['gira-sol', ''], [['solgira', ''], ['girasolet', ''], ['sol', '']], '🌻'],
    ['para + caigudes =', '', ['paracaigudes', ''], [['caigudes', ''], ['parapluja', ''], ['paraigua', '']], '🪂'],
    ['para + aigua =', '', ['paraigua', ''], [['aiguapara', ''], ['parasol', ''], ['aiguat', '']], '☂️'],
    ['escura + xemeneies =', '', ['escuraxemeneies', ''], [['xemeneia', ''], ['escurador', ''], ['escuradents', '']], '🧹'],
    ['obre + llaunes =', '', ['obrellaunes', ''], [['llauner', ''], ['obridor', ''], ['llaunetes', '']], '🥫'],
    ['pica + porta =', '', ['picaporta', ''], [['portapica', ''], ['portal', ''], ['picarol', '']], '🚪'],
    ['guarda + roba =', '', ['guarda-roba', ''], [['robatori', ''], ['guardià', ''], ['robeta', '']], '👕'],
  ], hint: ['Ajunta les dues paraules en una de sola.', 'Join the two words into one.'] };
  P['r1-whq'] = { k: 'quiz', ca: true, items: [
    ['Per saber el lloc, preguntem...', '', ['On?', ''], [['Quan?', ''], ['Qui?', ''], ['Què?', '']], '📍'],
    ['Per saber la persona, preguntem...', '', ['Qui?', ''], [['On?', ''], ['Quant?', ''], ['Com?', '']], '🧑'],
    ['Per saber el moment, preguntem...', '', ['Quan?', ''], [['Qui?', ''], ['On?', ''], ['Per què?', '']], '⏰'],
    ['Per saber la causa, preguntem...', '', ['Per què?', ''], [['Quan?', ''], ['On?', ''], ['Qui?', '']], '🤔'],
    ['Per saber quantes coses hi ha, preguntem...', '', ['Quantes?', ''], [['Com?', ''], ['Qui?', ''], ['On?', '']], '🔢'],
    ['«La Laia juga al parc.» On juga la Laia?', '', ['al parc', ''], [['a casa', ''], ['a l\'escola', ''], ['a la platja', '']], '🛝'],
    ['«En Pol menja a les dues.» Quan menja en Pol?', '', ['a les dues', ''], [['al parc', ''], ['amb la mare', ''], ['macarrons', '']], '🍝'],
  ] };
  OM.content.catalan.stories.push({ id: 'ca-story-16', lang: 'ca', level: 3, title: 'El cargol valent', cover: '🐌', pages: [
    { t: 'En Lent era un cargol que somiava a guanyar una cursa.', e: '🐌💭🏁' }, { t: 'Cada dia s\'entrenava una mica més pel camí del jardí.', e: '🐌🌿' },
    { t: 'El dia de la cursa, la llebre va sortir corrent i es va adormir sota un arbre.', e: '🐇😴🌳' }, { t: 'En Lent no es va aturar mai, a poc a poc però sense parar.', e: '🐌➡️➡️' },
    { t: 'Quan la llebre es va despertar, en Lent ja era a la meta!', e: '🐌🏁🎉' } ],
    quiz: [{ q: 'Qui era en Lent?', opts: ['un cargol', 'una llebre', 'un gos'], a: 0 }, { q: 'Què va fer la llebre?', opts: ['es va adormir', 'va guanyar', 'va plorar'], a: 0 }, { q: 'Qui va guanyar la cursa?', opts: ['en Lent', 'la llebre', 'ningú'], a: 0 }] });

  P['lg1-syllog'] = { k: 'quiz', items: [
    ['Tots els gats tenen bigotis. En Mixa és un gat. Té bigotis en Mixa?', 'All cats have whiskers. Mixa is a cat. Does Mixa have whiskers?', ['Sí', 'Yes'], [['No', 'No'], ['No ho podem saber', 'We cannot know']], '🐱'],
    ['Tots els ocells tenen plomes. La Piu té plomes. Segur que és un ocell?', 'All birds have feathers. Piu has feathers. Is Piu surely a bird?', ['Sí', 'Yes'], [['No', 'No'], ['Mai', 'Never']], '🐦'],
    ['Quan plou, el carrer es mulla. El carrer és sec. Plou?', 'When it rains, the street gets wet. The street is dry. Is it raining?', ['No', 'No'], [['Sí', 'Yes'], ['Molt', 'A lot']], '🌧️'],
    ['Si és dilluns, anem a natació. Avui no anem a natació. És dilluns?', 'On Mondays we go swimming. Today we are not going swimming. Is it Monday?', ['No', 'No'], [['Sí', 'Yes'], ['Segur que sí', 'Surely yes']], '🏊'],
    ['Cap peix té potes. La Nemo és un peix. Té potes la Nemo?', 'No fish has legs. Nemo is a fish. Does Nemo have legs?', ['No', 'No'], [['Sí', 'Yes'], ['Dues', 'Two']], '🐟'],
    ['Totes les fruites de la cistella són vermelles. Agafo una fruita de la cistella. De quin color és?', 'All the fruit in the basket is red. I take one. What color is it?', ['vermella', 'red'], [['verda', 'green'], ['groga', 'yellow']], '🧺'],
  ], hint: ['Llegeix la primera frase com una regla que es compleix sempre.', 'Read the first sentence as a rule that is always true.'] };
  P['lg1-compare'] = { k: 'quiz', items: [
    ['La Laia és més alta que en Pau. Qui és més baix?', 'Laia is taller than Pau. Who is shorter?', ['en Pau', 'Pau'], [['la Laia', 'Laia'], ['tots dos igual', 'both the same']], '📏'],
    ['En Marc corre més que l\'Anna, i l\'Anna corre més que en Joan. Qui corre més?', 'Marc runs faster than Anna, and Anna runs faster than Joan. Who is fastest?', ['en Marc', 'Marc'], [['l\'Anna', 'Anna'], ['en Joan', 'Joan']], '🏃'],
    ['El gos pesa més que el gat, i el gat pesa més que el ratolí. Qui pesa menys?', 'The dog weighs more than the cat, and the cat more than the mouse. Who weighs least?', ['el ratolí', 'the mouse'], [['el gat', 'the cat'], ['el gos', 'the dog']]],
    ['La Sara té 7 anys i en Biel en té 5. Qui és més gran?', 'Sara is 7 and Biel is 5. Who is older?', ['la Sara', 'Sara'], [['en Biel', 'Biel'], ['tots dos igual', 'both the same']], '🎂'],
    ['A la cua, la Nora va davant d\'en Pol i en Pol va davant de l\'Eva. Qui va l\'última?', 'In line, Nora is in front of Pol and Pol is in front of Eva. Who is last?', ['l\'Eva', 'Eva'], [['la Nora', 'Nora'], ['en Pol', 'Pol']], '🧍'],
    ['La torre vermella és més alta que la blava. La verda és més baixa que la blava. Quina és la més alta?', 'The red tower is taller than the blue one. The green is shorter than the blue. Which is tallest?', ['la vermella', 'the red one'], [['la blava', 'the blue one'], ['la verda', 'the green one']], '🏰'],
  ].map((x) => (x.length === 4 ? x.concat(['⚖️']) : x)) };
  P['lg1-codes'] = { k: 'quiz', items: [
    ['Si ⭐ = 1 i 🌙 = 2, quant val ⭐⭐🌙?', 'If ⭐ = 1 and 🌙 = 2, what is ⭐⭐🌙 worth?', ['4', '4'], [['3', '3'], ['5', '5'], ['2', '2']], '🔐'],
    ['Si 🍎 = 3 i 🍌 = 1, quant valen 🍎🍌?', 'If 🍎 = 3 and 🍌 = 1, what are 🍎🍌 worth?', ['4', '4'], [['2', '2'], ['3', '3'], ['5', '5']], '🔐'],
    ['Si 🔺 = 5, quant valen 🔺🔺?', 'If 🔺 = 5, what are 🔺🔺 worth?', ['10', '10'], [['5', '5'], ['7', '7'], ['15', '15']], '🔐'],
    ['Si 🐶 = 2 i 🐱 = 3, quant valen 🐶🐱🐱?', 'If 🐶 = 2 and 🐱 = 3, what are 🐶🐱🐱 worth?', ['8', '8'], [['7', '7'], ['5', '5'], ['9', '9']], '🔐'],
    ['Si ❤️ = 4 i 💛 = 1, quant valen ❤️❤️💛?', 'If ❤️ = 4 and 💛 = 1, what are ❤️❤️💛 worth?', ['9', '9'], [['8', '8'], ['6', '6'], ['10', '10']], '🔐'],
    ['Si 🟦 = 10 i 🟥 = 1, quant valen 🟦🟥🟥?', 'If 🟦 = 10 and 🟥 = 1, what are 🟦🟥🟥 worth?', ['12', '12'], [['3', '3'], ['21', '21'], ['11', '11']], '🔐'],
  ], hint: ['Substitueix cada dibuix pel seu número i suma.', 'Replace each picture with its number and add.'] };
  P['lg1-analog'] = { k: 'quiz', items: [
    ['El dia és al sol com la nit és a...', 'Day is to sun as night is to...', ['la lluna', 'the moon'], [['el núvol', 'the cloud'], ['l\'arc de Sant Martí', 'the rainbow'], ['l\'esmorzar', 'breakfast']], '🌙'],
    ['El peu és a la sabata com la mà és a...', 'Foot is to shoe as hand is to...', ['el guant', 'the glove'], [['el barret', 'the hat'], ['el mitjó', 'the sock'], ['la bufanda', 'the scarf']], '🧤'],
    ['L\'ocell és a l\'aire com el peix és a...', 'Bird is to air as fish is to...', ['l\'aigua', 'water'], [['l\'arbre', 'the tree'], ['la terra', 'the ground'], ['el foc', 'fire']], '🐟'],
    ['Petit és a gran com fred és a...', 'Small is to big as cold is to...', ['calent', 'hot'], [['gelat', 'frozen'], ['alt', 'tall'], ['trist', 'sad']], '🔥'],
    ['El llapis és a escriure com les tisores són a...', 'Pencil is to write as scissors are to...', ['retallar', 'cut'], [['pintar', 'paint'], ['llegir', 'read'], ['cantar', 'sing']], '✂️'],
    ['La gallina és al pollet com la vaca és al...', 'Hen is to chick as cow is to...', ['vedell', 'calf'], [['xai', 'lamb'], ['poltre', 'foal'], ['porquet', 'piglet']], '🐄'],
  ] };
  P['lg1-truth'] = { k: 'quiz', items: [
    ['Cert o fals: tots els animals poden volar.', 'True or false: all animals fly.', ['Fals', 'False'], [['Cert', 'True']], '🐘'],
    ['Cert o fals: alguns animals viuen al mar.', 'True or false: some animals live in the sea.', ['Cert', 'True'], [['Fals', 'False']], '🐬'],
    ['Cert o fals: cap quadrat té tres costats.', 'True or false: no square has three sides.', ['Cert', 'True'], [['Fals', 'False']], '🟥'],
    ['Cert o fals: tots els números parells acaben en 0.', 'True or false: all even numbers end in 0.', ['Fals', 'False'], [['Cert', 'True']], '🔢'],
    ['Cert o fals: si és hivern, sempre neva a tot arreu.', 'True or false: in winter it always snows everywhere.', ['Fals', 'False'], [['Cert', 'True']], '⛄'],
    ['Cert o fals: alguns ocells no poden volar.', 'True or false: some birds cannot fly.', ['Cert', 'True'], [['Fals', 'False']], '🐧'],
    ['Cert o fals: totes les fruites són dolces.', 'True or false: all fruits are sweet.', ['Fals', 'False'], [['Cert', 'True']], '🍋'],
  ], hint: ['Si trobes un sol exemple que no ho compleix, la frase «tots» és falsa.', 'If you find one example that does not fit, an "all" sentence is false.'] };

  P['fe1-dilemma'] = { k: 'quiz', items: [
    ['Trobes una cartera a terra al pati. Què fas?', 'You find a wallet on the playground. What do you do?', ['La porto a la mestra', 'Take it to the teacher'], [['Me la quedo', 'Keep it'], ['La llenço', 'Throw it away']], '👛'],
    ['Un company copia el teu dibuix. Què fas?', 'A classmate copies your drawing. What do you do?', ['Li dic com em sento, amb calma', 'Calmly tell them how I feel'], [['Li trenco el dibuix', 'Rip up their drawing'], ['Li dic coses lletges', 'Say mean things']], '🖍️'],
    ['T\'has equivocat i la teva amiga s\'ha enfadat. Què fas?', 'You made a mistake and your friend is upset. What do you do?', ['Li demano perdó', 'Say sorry'], [['Faig veure que no ha passat res', 'Pretend nothing happened'], ['M\'enfado jo també', 'Get angry too']], '😔'],
    ['Veus que algú es riu d\'un nen nou. Què fas?', 'You see someone making fun of a new kid. What do you do?', ['Defenso el nen i ho dic a un adult', 'Stand up for him and tell a grown-up'], [['Ric jo també', 'Laugh too'], ['Marxo i no dic res', 'Walk away and say nothing']], '🧒'],
    ['Has trencat un got sense fer-ho expressament. Què fas?', 'You broke a glass by accident. What do you do?', ['Ho explico i ajudo a recollir', 'Tell someone and help clean up'], [['L\'amago', 'Hide it'], ['Dic que ha estat el gat', 'Blame the cat']], '🥛'],
    ['El teu germà petit no sap cordar-se les sabates. Què fas?', 'Your little brother cannot tie his shoes. What do you do?', ['L\'ajudo i li ensenyo', 'Help and teach him'], [['Me\'n ric', 'Laugh at him'], ['Ho faig jo sempre sense dir res', 'Always do it without saying anything']], '👟'],
  ] };
  P['fe1-need'] = { k: 'sort', q: ['Ho necessitem o és un caprici?', 'Do we need it or is it just a treat?'],
    bins: [['n', '🏠', 'Necessari', 'Need'], ['w', '🎁', 'Caprici', 'Treat']],
    items: [['💧', 'aigua', 'water', 'n'], ['🍞', 'menjar', 'food', 'n'], ['🧥', 'roba d\'abric', 'warm clothes', 'n'], ['🏠', 'una casa', 'a home', 'n'], ['💊', 'medicines', 'medicine', 'n'],
      ['🎮', 'una consola nova', 'a new game console', 'w'], ['🍭', 'llaminadures', 'candy', 'w'], ['🧸', 'un altre peluix', 'another teddy', 'w'], ['👟', 'unes vambes de marca', 'brand sneakers', 'w'], ['📱', 'un mòbil', 'a phone', 'w']] };
  P['fe1-bully'] = { k: 'pic', items: [
    ['😟', 'Algú et diu coses lletges cada dia. Què fas?', 'Someone says mean things to you every day. What do you do?', ['🗣️', 'ho explico a un adult', 'tell a grown-up'], [['🤐', 'no ho dic a ningú', 'tell no one'], ['👊', 'li pego', 'hit them']]],
    ['😢', 'Un amic et diu que el molesten. Què fas?', 'A friend says someone is bothering them. What do you do?', ['🫂', 'l\'escolto i busquem ajuda', 'listen and get help together'], [['😂', 'me\'n ric', 'laugh'], ['🙈', 'faig veure que no ho sé', 'pretend not to know']]],
    ['📱', 'A un joc en línia algú et parla malament. Què fas?', 'In an online game someone is mean to you. What do you do?', ['🛑', 'deixo de jugar i ho dic a casa', 'stop and tell my family'], [['💬', 'li responc pitjor', 'answer back worse'], ['🔒', 'li dono la meva adreça', 'give them my address']]],
    ['🙅', 'Et deixen sempre fora dels jocs. Què pots fer?', 'You are always left out of games. What can you do?', ['🤝', 'buscar altres amics i parlar-ne amb la mestra', 'find other friends and talk to the teacher'], [['😡', 'trencar el seu joc', 'break their game'], ['🏠', 'no tornar mai a l\'escola', 'never go back to school']]],
  ] };
  P['fe1-diverse'] = { k: 'quiz', items: [
    ['Tots els nens i nenes som iguals per fora?', 'Do all children look the same?', ['No, cadascú és diferent', 'No, everyone is different'], [['Sí, tots iguals', 'Yes, all the same']], '🌈'],
    ['Un company parla una altra llengua a casa. Què en penses?', 'A classmate speaks another language at home. What do you think?', ['Que és genial saber més llengües', 'Knowing more languages is great'], [['Que és estrany i no hi jugo', 'It is weird so I won\'t play with them']], '🗣️'],
    ['Una nena va en cadira de rodes. Pot jugar amb nosaltres?', 'A girl uses a wheelchair. Can she play with us?', ['Sí, busquem jocs on hi puguem jugar tots', 'Yes, we find games everyone can play'], [['No, mai', 'No, never']], '🦽'],
    ['Les famílies poden ser diferents?', 'Can families be different?', ['Sí, hi ha moltes maneres de ser família', 'Yes, there are many kinds of families'], [['No, totes són iguals', 'No, they are all the same']], '👪'],
    ['A en Pau li agrada ballar i a la Laia el futbol. Està bé?', 'Pau likes dancing and Laia likes soccer. Is that okay?', ['Sí, cadascú pot triar el que li agrada', 'Yes, everyone can choose what they like'], [['No, és al revés', 'No, it should be the other way around']], '⚽'],
  ] };
  P['fe1-bodyfeel'] = { k: 'pairs', q: ['Uneix cada emoció amb el que notem al cos.', 'Match each feeling with what we notice in our body.'],
    items: [['😨', 'por', 'fear', '💓', 'el cor va molt de pressa', 'heart beats fast'], ['😠', 'ràbia', 'anger', '🔥', 'calor a la cara', 'hot face'], ['😢', 'tristesa', 'sadness', '💧', 'llàgrimes', 'tears'],
      ['😬', 'nervis', 'nerves', '🦋', 'pessigolles a la panxa', 'butterflies in the tummy'], ['😌', 'calma', 'calm', '🌬️', 'respiració lenta', 'slow breathing'], ['😄', 'alegria', 'joy', '😁', 'somriure', 'a smile']] };

  P['sc1-material'] = { k: 'sort', q: ['De quin material és?', 'What material is it made of?'],
    bins: [['w', '🪵', 'Fusta', 'Wood'], ['m', '🔩', 'Metall', 'Metal'], ['p', '🧴', 'Plàstic', 'Plastic'], ['g', '🫙', 'Vidre', 'Glass']],
    items: [['🪑', 'cadira de fusta', 'wooden chair', 'w'], ['✏️', 'llapis', 'pencil', 'w'], ['🪵', 'tronc', 'log', 'w'], ['🔑', 'clau', 'key', 'm'], ['🥄', 'cullera', 'spoon', 'm'], ['🪙', 'moneda', 'coin', 'm'],
      ['🧴', 'ampolla de xampú', 'shampoo bottle', 'p'], ['🪣', 'galleda de platja', 'beach bucket', 'p'], ['🧱', 'peça de construcció', 'toy brick', 'p'], ['🫙', 'pot de vidre', 'glass jar', 'g'], ['🪟', 'finestra', 'window', 'g'], ['🍷', 'copa', 'wine glass', 'g']] };
  P['sc1-diet'] = { k: 'sort', q: ['Què mengen? Plantes, carn o de tot?', 'What do they eat? Plants, meat or both?'],
    bins: [['h', '🌿', 'Herbívors', 'Herbivores'], ['c', '🥩', 'Carnívors', 'Carnivores'], ['o', '🍽️', 'Omnívors', 'Omnivores']],
    items: [['🐄', 'vaca', 'cow', 'h'], ['🐰', 'conill', 'rabbit', 'h'], ['🦒', 'girafa', 'giraffe', 'h'], ['🦁', 'lleó', 'lion', 'c'], ['🦈', 'tauró', 'shark', 'c'], ['🐺', 'llop', 'wolf', 'c'],
      ['🐻', 'ós', 'bear', 'o'], ['🐷', 'porc', 'pig', 'o'], ['🐔', 'gallina', 'hen', 'o']] };
  P['sc1-state'] = { k: 'sort', q: ['És sòlid o líquid?', 'Is it solid or liquid?'],
    bins: [['s', '🧊', 'Sòlid', 'Solid'], ['l', '💧', 'Líquid', 'Liquid']],
    items: [['🧊', 'gel', 'ice', 's'], ['🪨', 'pedra', 'rock', 's'], ['🧱', 'totxo', 'brick', 's'], ['🍎', 'poma', 'apple', 's'], ['🪵', 'fusta', 'wood', 's'],
      ['💧', 'aigua', 'water', 'l'], ['🥛', 'llet', 'milk', 'l'], ['🧃', 'suc', 'juice', 'l'], ['🫒', 'oli', 'oil', 'l'], ['🍯', 'mel', 'honey', 'l']] };
  P['sc1-watercycle'] = { k: 'order', icon: '💧', items: [
    { ca: 'El viatge de l\'aigua', en: 'The water journey', s: [['🌊', 'l\'aigua del mar', 'sea water'], ['☀️', 'el sol l\'escalfa', 'the sun heats it'], ['☁️', 'es fan núvols', 'clouds form'], ['🌧️', 'plou', 'it rains'], ['🏞️', 'els rius la porten al mar', 'rivers carry it to the sea']] },
    { ca: 'De l\'aigua al gel i a l\'aigua', en: 'From water to ice and back', s: [['💧', 'aigua', 'water'], ['❄️', 'fa molt de fred', 'it gets very cold'], ['🧊', 'es fa gel', 'it turns to ice'], ['☀️', 'surt el sol', 'the sun comes out'], ['💧', 'torna a ser aigua', 'it becomes water again']] },
  ] };
  P['sc1-organs'] = { k: 'pairs', q: ['Uneix cada sentit amb la part del cos.', 'Match each sense with its body part.'],
    items: [['👀', 'vista', 'sight', '👁️', 'ulls', 'eyes'], ['🎵', 'oïda', 'hearing', '👂', 'orelles', 'ears'], ['🌸', 'olfacte', 'smell', '👃', 'nas', 'nose'], ['🍋', 'gust', 'taste', '👅', 'llengua', 'tongue'], ['🧸', 'tacte', 'touch', '✋', 'pell i mans', 'skin and hands']] };

  P['so1-transport'] = { k: 'sort', q: ['Per on van: per terra, per mar o per l\'aire?', 'Where do they travel: by land, sea or air?'],
    bins: [['l', '🛣️', 'Terra', 'Land'], ['s', '🌊', 'Mar', 'Sea'], ['a', '☁️', 'Aire', 'Air']],
    items: [['🚗', 'cotxe', 'car', 'l'], ['🚂', 'tren', 'train', 'l'], ['🚲', 'bicicleta', 'bike', 'l'], ['🚌', 'autobús', 'bus', 'l'], ['⛵', 'veler', 'sailboat', 's'], ['🚢', 'vaixell', 'ship', 's'], ['🛶', 'canoa', 'canoe', 's'],
      ['✈️', 'avió', 'airplane', 'a'], ['🚁', 'helicòpter', 'helicopter', 'a'], ['🎈', 'globus aerostàtic', 'hot-air balloon', 'a']] };
  P['so1-shops'] = { k: 'pairs', q: ['On comprem cada cosa? Uneix la botiga amb el producte.', 'Where do we buy each thing? Match the shop with the product.'],
    items: [['🥖', 'fleca', 'bakery', '🍞', 'pa', 'bread'], ['🐟', 'peixateria', 'fish shop', '🦐', 'gambes', 'shrimp'], ['💊', 'farmàcia', 'pharmacy', '🩹', 'tiretes', 'bandages'], ['📚', 'llibreria', 'bookstore', '📖', 'contes', 'storybooks'],
      ['🌷', 'floristeria', 'flower shop', '💐', 'ram de flors', 'bouquet'], ['🍎', 'fruiteria', 'fruit shop', '🍊', 'taronges', 'oranges'], ['👟', 'sabateria', 'shoe store', '👞', 'sabates', 'shoes']] };
  P['so1-services'] = { k: 'quiz', items: [
    ['On anem quan estem malalts?', 'Where do we go when we are sick?', ['al centre de salut', 'to the health center'], [['a la biblioteca', 'to the library'], ['al poliesportiu', 'to the sports center']], '🏥'],
    ['On agafem llibres en préstec?', 'Where do we borrow books?', ['a la biblioteca', 'at the library'], [['al mercat', 'at the market'], ['a l\'estació', 'at the station']], '📚'],
    ['On es reuneix l\'alcalde o alcaldessa?', 'Where does the mayor work?', ['a l\'ajuntament', 'at the town hall'], [['a la piscina', 'at the pool'], ['a la fleca', 'at the bakery']], '🏛️'],
    ['On fem esport al barri?', 'Where do we play sports in the neighborhood?', ['al poliesportiu', 'at the sports center'], [['a la farmàcia', 'at the pharmacy'], ['a correus', 'at the post office']], '🏀'],
    ['On enviem una carta?', 'Where do we send a letter?', ['a correus', 'at the post office'], [['a l\'hospital', 'at the hospital'], ['al parc', 'at the park']], '📮'],
    ['On agafem el tren?', 'Where do we catch the train?', ['a l\'estació', 'at the station'], [['al port', 'at the port'], ['a la biblioteca', 'at the library']], '🚉'],
  ] };
  P['so1-family'] = { k: 'quiz', items: [
    ['La mare de la meva mare és la meva...', 'My mother\'s mother is my...', ['àvia', 'grandmother'], [['tieta', 'aunt'], ['cosina', 'cousin'], ['germana', 'sister']], '👵'],
    ['El germà del meu pare és el meu...', 'My father\'s brother is my...', ['oncle', 'uncle'], [['avi', 'grandfather'], ['cosí', 'cousin'], ['nebot', 'nephew']], '👨'],
    ['La filla de la meva tieta és la meva...', 'My aunt\'s daughter is my...', ['cosina', 'cousin'], [['germana', 'sister'], ['àvia', 'grandmother'], ['neboda', 'niece']], '👧'],
    ['El pare del meu pare és el meu...', 'My father\'s father is my...', ['avi', 'grandfather'], [['oncle', 'uncle'], ['germà', 'brother'], ['cosí', 'cousin']], '👴'],
    ['Per als meus avis, jo sóc el seu...', 'To my grandparents, I am their...', ['nét o néta', 'grandchild'], [['fill', 'child'], ['nebot', 'nephew'], ['cosí', 'cousin']], '🧒'],
    ['Els fills dels meus pares, a part de mi, són els meus...', 'My parents\' other children are my...', ['germans', 'siblings'], [['cosins', 'cousins'], ['oncles', 'uncles'], ['avis', 'grandparents']], '👫'],
  ] };
  P['so1-civic'] = { k: 'sort', q: ['Al carrer i al barri: civisme o incivisme?', 'In the street: good citizen or not?'],
    bins: [['g', '👍', 'Bon veí', 'Good neighbor'], ['b', '👎', 'Mal veí', 'Bad neighbor']],
    items: [['🗑️', 'llençar els papers a la paperera', 'put trash in the bin', 'g'], ['♻️', 'reciclar', 'recycle', 'g'], ['🐕', 'recollir les caques del gos', 'pick up after the dog', 'g'], ['🤫', 'no cridar de nit', 'be quiet at night', 'g'], ['🪑', 'cedir el seient a l\'autobús', 'give up your bus seat', 'g'],
      ['🖍️', 'pintar les parets', 'draw on walls', 'b'], ['🌷', 'arrencar les flors del parc', 'pick the park flowers', 'b'], ['📢', 'fer soroll a la biblioteca', 'make noise in the library', 'b'], ['🍬', 'llençar xiclets a terra', 'drop gum on the ground', 'b'], ['🚲', 'anar en bici per la vorera de pressa', 'ride fast on the sidewalk', 'b']] };

  P['ar1-primary'] = { k: 'quiz', items: [
    ['Quins són els tres colors primaris?', 'What are the three primary colors?', ['vermell, groc i blau', 'red, yellow and blue'], [['verd, lila i taronja', 'green, purple and orange'], ['blanc, negre i gris', 'white, black and gray']], '🎨'],
    ['El verd és un color...', 'Green is a...', ['secundari', 'secondary color'], [['primari', 'primary color'], ['que no existeix', 'color that does not exist']], '🟩'],
    ['Si barregem tots els colors de les pintures, sortirà un color...', 'If we mix all the paint colors, we get a color that is...', ['molt fosc', 'very dark'], [['blanc', 'white'], ['groc clar', 'light yellow']], '🟫'],
    ['Per fer un color més clar, hi afegim...', 'To make a color lighter, we add...', ['blanc', 'white'], [['negre', 'black'], ['marró', 'brown']], '⬜'],
    ['Per fer un color més fosc, hi afegim...', 'To make a color darker, we add...', ['negre', 'black'], [['blanc', 'white'], ['groc', 'yellow']], '⬛'],
    ['El taronja surt de barrejar...', 'Orange comes from mixing...', ['vermell i groc', 'red and yellow'], [['blau i groc', 'blue and yellow'], ['vermell i blau', 'red and blue']], '🟧'],
  ] };
  P['ar1-material'] = { k: 'sort', q: ['De què és l\'instrument: de fusta o de metall?', 'What is the instrument made of: wood or metal?'],
    bins: [['w', '🪵', 'Fusta', 'Wood'], ['m', '🔔', 'Metall', 'Metal']],
    items: [['🎻', 'violí', 'violin', 'w'], ['🎸', 'guitarra', 'guitar', 'w'], ['🪘', 'caixa de fusta', 'wooden drum', 'w'], ['🎹', 'piano', 'piano', 'w'],
      ['🎺', 'trompeta', 'trumpet', 'm'], ['🔔', 'campana', 'bell', 'm'], ['🎷', 'saxòfon', 'saxophone', 'm'], ['🥁', 'plats de bateria', 'cymbals', 'm']] };
  P['ar1-group'] = { k: 'quiz', items: [
    ['Com es diu una persona que canta o toca sola?', 'What do we call one person playing or singing alone?', ['solista', 'soloist'], [['duet', 'duet'], ['cor', 'choir']], '🧑‍🎤'],
    ['Dos músics que toquen junts fan un...', 'Two musicians playing together are a...', ['duet', 'duet'], [['trio', 'trio'], ['quartet', 'quartet']], '👫'],
    ['Tres músics junts fan un...', 'Three musicians together are a...', ['trio', 'trio'], [['duet', 'duet'], ['orquestra', 'orchestra']], '🎶'],
    ['Molts cantants que canten junts fan un...', 'Many singers singing together are a...', ['cor', 'choir'], [['solista', 'soloist'], ['trio', 'trio']], '🎤'],
    ['Molts músics amb instruments diferents i un director fan una...', 'Many musicians with different instruments and a conductor are an...', ['orquestra', 'orchestra'], [['duet', 'duet'], ['solista', 'soloist']], '🎻'],
    ['Quatre músics junts fan un...', 'Four musicians together are a...', ['quartet', 'quartet'], [['trio', 'trio'], ['cor', 'choir']], '🎼'],
  ] };
  P['ar1-museum'] = { k: 'quiz', items: [
    ['Què hi trobem en un museu d\'art?', 'What do we find in an art museum?', ['quadres i escultures', 'paintings and sculptures'], [['fruita i verdura', 'fruit and vegetables'], ['cotxes per comprar', 'cars to buy']], '🏛️'],
    ['Com ens comportem en un museu?', 'How do we behave in a museum?', ['mirem sense tocar i parlem fluix', 'look without touching and speak softly'], [['toquem els quadres', 'touch the paintings'], ['correm i cridem', 'run and shout']], '🤫'],
    ['Una escultura és una obra d\'art...', 'A sculpture is a work of art that is...', ['de tres dimensions, que es pot envoltar', '3D, you can walk around it'], [['pintada en un paper', 'painted on paper'], ['que només se sent', 'that you only hear']], '🗿'],
    ['Com es diu la persona que pinta quadres?', 'What do we call a person who paints pictures?', ['pintor o pintora', 'painter'], [['fuster', 'carpenter'], ['forner', 'baker']], '🧑‍🎨'],
    ['Un quadre que mostra una persona es diu...', 'A painting that shows a person is a...', ['retrat', 'portrait'], [['paisatge', 'landscape'], ['natura morta', 'still life']], '🖼️'],
  ] };
  P['ar1-symbols'] = { k: 'quiz', items: [
    ['On s\'escriuen les notes musicals? Té cinc línies.', 'Where are music notes written? It has five lines.', ['al pentagrama', 'on the staff'], [['a la pissarra', 'on the board'], ['al calendari', 'on the calendar']], '🎼'],
    ['Quantes notes musicals diferents hi ha a l\'escala: do, re, mi...?', 'How many different notes are in the scale: do, re, mi...?', ['set', 'seven'], [['cinc', 'five'], ['deu', 'ten']], '🎵'],
    ['Quina nota ve després de «do»?', 'Which note comes after "do"?', ['re', 're'], [['mi', 'mi'], ['si', 'ti']], '🎶'],
    ['Quina nota ve després de «sol»?', 'Which note comes after "sol"?', ['la', 'la'], [['fa', 'fa'], ['do', 'do']], '🎶'],
    ['Un silenci en música indica...', 'A rest in music means...', ['que no sona res una estona', 'no sound for a moment'], [['que toquem molt fort', 'play very loud'], ['que cantem', 'we sing']], '🤫'],
  ] };

  /* ======================= 2n ======================= */
  EN.themes.push(
    T('city', 'La ciutat', '🏙️', [w('street', 'carrer', '🛣️'), w('traffic light', 'semàfor', '🚦'), w('bridge', 'pont', '🌉'), w('building', 'edifici', '🏢'), w('taxi', 'taxi', '🚕'),
      w('subway', 'metro', '🚇'), w('bus stop', 'parada d\'autobús', '🚏'), w('crosswalk', 'pas de vianants', '🚸'), w('fountain', 'font', '⛲'), w('statue', 'estàtua', '🗽'), w('hotel', 'hotel', '🏨')],
      [{ en: 'Stop at the red light.', e: '🚦' }, { en: 'We take the subway downtown.', e: '🚇' }]),
    T('health', 'La salut', '🩺', [w('doctor', 'metge', '🧑‍⚕️'), w('nurse', 'infermera', '👩‍⚕️'), w('medicine', 'medicament', '💊'), w('bandage', 'tireta', '🩹'), w('thermometer', 'termòmetre', '🌡️'),
      w('tooth', 'dent', '🦷'), w('hospital', 'hospital', '🏥'), w('ambulance', 'ambulància', '🚑'), w('fever', 'febre', '🤒'), w('sneeze', 'esternut', '🤧'), w('wheelchair', 'cadira de rodes', '🦽')],
      [{ en: 'I have a fever.', e: '🤒' }, { en: 'The nurse is very kind.', e: '👩‍⚕️' }]),
  );
  P['en-plural'] = { k: 'quiz', en: true, items: [
    ['', 'one cat, two...', ['', 'cats'], [['', 'cat'], ['', 'cates'], ['', 'caties']], '🐱🐱'],
    ['', 'one box, three...', ['', 'boxes'], [['', 'boxs'], ['', 'box'], ['', 'boxies']], '📦📦📦'],
    ['', 'one baby, two...', ['', 'babies'], [['', 'babys'], ['', 'babyes'], ['', 'baby']], '👶👶'],
    ['', 'one mouse, two...', ['', 'mice'], [['', 'mouses'], ['', 'mouse'], ['', 'mices']], '🐭🐭'],
    ['', 'one child, many...', ['', 'children'], [['', 'childs'], ['', 'childrens'], ['', 'child']], '🧒🧒🧒'],
    ['', 'one foot, two...', ['', 'feet'], [['', 'foots'], ['', 'feets'], ['', 'foot']], '🦶🦶'],
    ['', 'one bus, two...', ['', 'buses'], [['', 'buss'], ['', 'bus'], ['', 'busies']], '🚌🚌'],
  ], hint: ['La majoria afegeixen una -s, però n\'hi ha de diferents.', 'Most add -s, but some are different.'] };
  P['en-read2'] = { k: 'pic', qen: true, noText: true, items: [
    ['', 'The cat is on the bed.', 'The cat is on the bed.', ['🐱🛏️', 'gat al llit', 'cat on bed'], [['🐶🛏️', 'gos al llit', 'dog on bed'], ['🐱🪑', 'gat a la cadira', 'cat on chair']]],
    ['', 'The girl has a red balloon.', 'The girl has a red balloon.', ['👧🎈', 'nena amb globus', 'girl with balloon'], [['👦🎈', 'nen amb globus', 'boy with balloon'], ['👧🪁', 'nena amb estel', 'girl with kite']]],
    ['', 'Two birds are in the tree.', 'Two birds are in the tree.', ['🐦🐦🌳', 'dos ocells a l\'arbre', 'two birds in tree'], [['🐦🌳', 'un ocell', 'one bird'], ['🐦🐦🏠', 'dos ocells a la casa', 'two birds on house']]],
    ['', 'The dog is eating.', 'The dog is eating.', ['🐶🍖', 'gos menjant', 'dog eating'], [['🐶😴', 'gos dormint', 'dog sleeping'], ['🐱🍖', 'gat menjant', 'cat eating']]],
    ['', 'It is raining and cold.', 'It is raining and cold.', ['🌧️🥶', 'plou i fa fred', 'rainy and cold'], [['☀️🥵', 'sol i calor', 'sunny and hot'], ['❄️⛄', 'neu', 'snowy']]],
    ['', 'The boy is riding a bike.', 'The boy is riding a bike.', ['🚴', 'nen en bici', 'boy on bike'], [['🏊', 'nedant', 'swimming'], ['🛹', 'monopatí', 'skateboard']]],
  ] };
  EN.stories.push({ id: 'en-story-12', lang: 'en', level: 3, title: 'Max and the Garden', cover: '🌻', pages: [
    { t: 'Max plants a small seed in the garden.', e: '👦🌰', ca: 'En Max planta una llavor petita al jardí.' }, { t: 'Every day he gives it water.', e: '💧🌱', ca: 'Cada dia la rega.' },
    { t: 'After a week, a green sprout comes out.', e: '🌱', ca: 'Al cap d\'una setmana, surt un brot verd.' }, { t: 'The plant grows taller than Max!', e: '🌻👦', ca: 'La planta creix més alta que en Max!' },
    { t: 'It is a big yellow sunflower. Max is very proud.', e: '🌻😊', ca: 'És un gira-sol groc i gros. En Max està molt orgullós.' } ],
    quiz: [{ q: 'What does Max plant?', ca: 'Què planta en Max?', opts: ['a seed', 'a tree', 'a carrot'], a: 0 }, { q: 'What does he give it every day?', ca: 'Què li dona cada dia?', opts: ['water', 'milk', 'candy'], a: 0 }, { q: 'What color is the flower?', ca: 'De quin color és la flor?', opts: ['yellow', 'blue', 'red'], a: 0 }] });

  P['m2-probs'] = { k: 'quiz', items: [
    ['Una capsa té 24 ous. Se\'n trenquen 6. Quants n\'hi ha de sencers?', 'A box has 24 eggs. 6 break. How many are whole?', ['18', '18'], [['30', '30'], ['16', '16'], ['20', '20']], '🥚'],
    ['Hi ha 3 cotxes amb 4 rodes cadascun. Quantes rodes hi ha?', 'There are 3 cars with 4 wheels each. How many wheels?', ['12', '12'], [['7', '7'], ['10', '10'], ['16', '16']], '🚗'],
    ['En Pol té 35 cromos i en guanya 20. Quants en té ara?', 'Pol has 35 stickers and wins 20. How many now?', ['55', '55'], [['15', '15'], ['45', '45'], ['53', '53']], '🃏'],
    ['Repartim 20 caramels entre 4 amics. Quants en toca a cadascú?', 'We share 20 candies among 4 friends. How many each?', ['5', '5'], [['4', '4'], ['16', '16'], ['6', '6']], '🍬'],
    ['Un llibre té 60 pàgines. N\'he llegit 25. Quantes me\'n falten?', 'A book has 60 pages. I read 25. How many are left?', ['35', '35'], [['85', '85'], ['45', '45'], ['30', '30']], '📖'],
    ['La Marta té 5 bosses amb 2 pomes a cada una. Quantes pomes té?', 'Marta has 5 bags with 2 apples each. How many apples?', ['10', '10'], [['7', '7'], ['12', '12'], ['8', '8']], '🍎'],
  ], hint: ['Pensa: ajuntar és sumar, treure és restar, grups iguals és multiplicar, repartir és dividir.', 'Think: join = add, take away = subtract, equal groups = multiply, share = divide.'] };
  P['m2-time'] = { k: 'quiz', items: [
    ['Quantes hores té un dia sencer?', 'How many hours are in a whole day?', ['24', '24'], [['12', '12'], ['60', '60'], ['7', '7']], '🕛'],
    ['Quants minuts té una hora?', 'How many minutes are in an hour?', ['60', '60'], [['100', '100'], ['24', '24'], ['30', '30']], '⏱️'],
    ['Quants mesos té un any?', 'How many months are in a year?', ['12', '12'], [['10', '10'], ['7', '7'], ['365', '365']], '🗓️'],
    ['Quin mes ve després de març?', 'Which month comes after March?', ['abril', 'April'], [['maig', 'May'], ['febrer', 'February'], ['juny', 'June']], '🗓️'],
    ['Mitja hora són...', 'Half an hour is...', ['30 minuts', '30 minutes'], [['15 minuts', '15 minutes'], ['50 minuts', '50 minutes'], ['60 minuts', '60 minutes']], '🕧'],
    ['Si són les 4 i passen dues hores, quina hora és?', 'If it is 4 o\'clock and two hours pass, what time is it?', ['les 6', '6 o\'clock'], [['les 2', '2 o\'clock'], ['les 5', '5 o\'clock'], ['les 8', '8 o\'clock']], '🕓'],
    ['Quin és el mes de Nadal?', 'Which month is Christmas in?', ['desembre', 'December'], [['gener', 'January'], ['agost', 'August'], ['abril', 'April']], '🎄'],
  ] };
  P['m2-money'] = { k: 'quiz', items: [
    ['Tinc una moneda de 2 € i una d\'1 €. Quants euros tinc?', 'I have a 2 € coin and a 1 € coin. How much?', ['3 €', '3 €'], [['21 €', '21 €'], ['2 €', '2 €'], ['4 €', '4 €']], '🪙'],
    ['Un gelat costa 2 € i pago amb 5 €. Quant em tornen?', 'An ice cream costs 2 € and I pay 5 €. What is my change?', ['3 €', '3 €'], [['7 €', '7 €'], ['2 €', '2 €'], ['5 €', '5 €']], '🍦'],
    ['Quantes monedes de 50 cèntims fan 1 €?', 'How many 50-cent coins make 1 €?', ['2', '2'], [['5', '5'], ['10', '10'], ['50', '50']], '🪙'],
    ['Un bitllet de 10 € i un de 5 € fan...', 'A 10 € bill and a 5 € bill make...', ['15 €', '15 €'], [['105 €', '105 €'], ['5 €', '5 €'], ['20 €', '20 €']], '💶'],
    ['Un llibre costa 8 € i una llibreta 3 €. Quant costen junts?', 'A book costs 8 € and a notebook 3 €. Together?', ['11 €', '11 €'], [['5 €', '5 €'], ['10 €', '10 €'], ['12 €', '12 €']], '📚'],
    ['Quantes monedes de 10 cèntims fan 1 €?', 'How many 10-cent coins make 1 €?', ['10', '10'], [['100', '100'], ['5', '5'], ['2', '2']], '🪙'],
  ] };
  P['r2-adject'] = { k: 'quiz', ca: true, items: [
    ['Quina paraula diu com és la neu?', '', ['freda', ''], [['corre', ''], ['taula', ''], ['menja', '']], '❄️'],
    ['Quina paraula diu com és l\'elefant?', '', ['gros', ''], [['salta', ''], ['llibre', ''], ['dorm', '']], '🐘'],
    ['Quina paraula diu com és el sucre?', '', ['dolç', ''], [['cadira', ''], ['camina', ''], ['finestra', '']], '🍬'],
    ['Quina paraula diu com és el foc?', '', ['calent', ''], [['plou', ''], ['bosc', ''], ['canta', '']], '🔥'],
    ['Quina paraula diu com és la tortuga?', '', ['lenta', ''], [['neda', ''], ['closca', ''], ['menja', '']], '🐢'],
    ['Quina paraula diu com és el cel de nit?', '', ['fosc', ''], [['lluna', ''], ['dorm', ''], ['estrella', '']], '🌃'],
  ], hint: ['Busca la paraula que explica com és, no què fa ni què és.', 'Find the word that describes, not an action or a thing.'] };
  P['r2-synonym'] = { k: 'quiz', ca: true, items: [
    ['Quina paraula significa el mateix que «content»?', '', ['alegre', ''], [['trist', ''], ['cansat', ''], ['gros', '']], '😀'],
    ['Quina paraula significa el mateix que «gran»?', '', ['gros', ''], [['petit', ''], ['curt', ''], ['prim', '']], '🐘'],
    ['Quina paraula significa el mateix que «començar»?', '', ['iniciar', ''], [['acabar', ''], ['dormir', ''], ['menjar', '']], '🏁'],
    ['Quina paraula significa el mateix que «bonic»?', '', ['preciós', ''], [['lleig', ''], ['brut', ''], ['trencat', '']], '🌸'],
    ['Quina paraula significa el mateix que «ràpid»?', '', ['veloç', ''], [['lent', ''], ['quiet', ''], ['pesat', '']], '🐆'],
    ['Quina paraula significa el mateix que «parlar»?', '', ['dir', ''], [['callar', ''], ['córrer', ''], ['mirar', '']], '🗣️'],
  ] };
  P['r2-dimin'] = { k: 'quiz', ca: true, items: [
    ['Un gat petit és un...', '', ['gatet', ''], [['gatàs', ''], ['gatera', ''], ['gatot', '']], '🐱'],
    ['Una casa petita és una...', '', ['caseta', ''], [['casota', ''], ['caserna', ''], ['casal', '']], '🏠'],
    ['Un llibre petit és un...', '', ['llibret', ''], [['llibrot', ''], ['llibreria', ''], ['llibreta', '']], '📖'],
    ['Un ocell petit és un...', '', ['ocellet', ''], [['ocellot', ''], ['oceà', ''], ['ocellada', '']], '🐦'],
    ['Una taula petita és una...', '', ['tauleta', ''], [['taulota', ''], ['tauler', ''], ['taulada', '']], '🪑'],
    ['Un cotxe gros i lleig és un...', '', ['cotxàs', ''], [['cotxet', ''], ['cotxera', ''], ['cotxinet', '']], '🚗'],
  ] };
  P['r2-riddles'] = { k: 'quiz', ca: true, items: [
    ['Blanca per dins, verda per fora: si no saps què és, espera\'t una hora. Què és?', '', ['la pera', ''], [['la poma', ''], ['el meló', ''], ['la síndria', '']], '🍐'],
    ['Té cap i no pensa, té dents i no menja. Què és?', '', ['l\'all', ''], [['el gos', ''], ['la pinta', ''], ['el nen', '']], '🧄'],
    ['Quan més en treus, més gran es fa. Què és?', '', ['un forat', ''], [['una pilota', ''], ['un arbre', ''], ['un gelat', '']], '🕳️'],
    ['Corre i corre i no es cansa, té llit i no s\'hi està mai. Què és?', '', ['el riu', ''], [['el cavall', ''], ['el tren', ''], ['el vent', '']], '🏞️'],
    ['Té ulls i no hi veu, té aigua i no beu. Què és?', '', ['la patata', ''], [['el peix', ''], ['la font', ''], ['el núvol', '']], '🥔'],
    ['Va sempre amb tu, però si no fa sol no el veus. Què és?', '', ['l\'ombra', ''], [['el gos', ''], ['el barret', ''], ['l\'amic', '']], '👤'],
  ], hint: ['Les endevinalles juguen amb el doble sentit de les paraules.', 'Riddles play with words that have two meanings.'] };
  OM.content.catalan.stories.push({ id: 'ca-story-17', lang: 'ca', level: 4, title: 'El far de l\'illa', cover: '🗼', pages: [
    { t: 'A l\'illa petita hi havia un far que cada nit guiava els vaixells.', e: '🏝️🗼🚢' }, { t: 'Una nit de tempesta, la llum del far es va apagar.', e: '⛈️🗼🌑' },
    { t: 'La Mar, la filla del farer, va pujar les cent escales amb una llanterna.', e: '👧🔦🪜' }, { t: 'Va moure la llanterna amunt i avall perquè els mariners la veiessin.', e: '🔦⬆️⬇️' },
    { t: 'El vaixell va arribar sa i estalvi al port, i tothom va aplaudir la Mar.', e: '🚢⚓👏' } ],
    quiz: [{ q: 'Per a què serveix el far?', opts: ['per guiar els vaixells', 'per pescar', 'per dormir'], a: 0 }, { q: 'Què va passar la nit de tempesta?', opts: ['es va apagar la llum', 'va nevar', 'va sortir el sol'], a: 0 }, { q: 'Què va fer servir la Mar?', opts: ['una llanterna', 'una espelma', 'un mirall'], a: 0 }] });

  P['lg2-whowho'] = { k: 'quiz', items: [
    ['L\'Anna, en Pau i la Lia tenen un gos, un gat i un peix. L\'Anna no té el gos. En Pau té el gat. Qui té el gos?', 'Anna, Pau and Lia have a dog, a cat and a fish. Anna does not have the dog. Pau has the cat. Who has the dog?', ['la Lia', 'Lia'], [['l\'Anna', 'Anna'], ['en Pau', 'Pau']], '🐶'],
    ['Tres amics porten samarretes vermella, blava i verda. En Joan no porta la vermella ni la blava. Quina porta en Joan?', 'Three friends wear red, blue and green shirts. Joan does not wear red or blue. Which does Joan wear?', ['la verda', 'green'], [['la vermella', 'red'], ['la blava', 'blue']], '👕'],
    ['En Biel és més gran que la Nora, i la Nora és més gran que en Leo. Qui és el més petit?', 'Biel is older than Nora, and Nora is older than Leo. Who is the youngest?', ['en Leo', 'Leo'], [['en Biel', 'Biel'], ['la Nora', 'Nora']], '🎂'],
    ['Al tren, la Sara seu entre en Marc i l\'Eva. En Marc és a la finestra. On seu l\'Eva?', 'On the train, Sara sits between Marc and Eva. Marc is by the window. Where does Eva sit?', ['a l\'altra punta', 'at the other end'], [['al mig', 'in the middle'], ['a la finestra', 'by the window']], '🚆'],
    ['La caixa vermella pesa més que la blava, i la blava pesa més que la groga. Quina pesa més?', 'The red box is heavier than the blue one, and blue heavier than yellow. Which is heaviest?', ['la vermella', 'red'], [['la blava', 'blue'], ['la groga', 'yellow']], '📦'],
  ], hint: ['Ves descartant possibilitats amb cada pista.', 'Rule out options with each clue.'] };
  P['lg2-numpat'] = { k: 'quiz', items: [
    ['2, 4, 6, 8, ...', '2, 4, 6, 8, ...', ['10', '10'], [['9', '9'], ['12', '12'], ['11', '11']], '🔢'],
    ['5, 10, 15, 20, ...', '5, 10, 15, 20, ...', ['25', '25'], [['30', '30'], ['21', '21'], ['22', '22']], '🔢'],
    ['20, 18, 16, 14, ...', '20, 18, 16, 14, ...', ['12', '12'], [['13', '13'], ['10', '10'], ['16', '16']], '🔢'],
    ['1, 3, 5, 7, ...', '1, 3, 5, 7, ...', ['9', '9'], [['8', '8'], ['10', '10'], ['11', '11']], '🔢'],
    ['1, 2, 4, 8, ...', '1, 2, 4, 8, ...', ['16', '16'], [['10', '10'], ['12', '12'], ['9', '9']], '🔢'],
    ['10, 20, 30, 40, ...', '10, 20, 30, 40, ...', ['50', '50'], [['41', '41'], ['45', '45'], ['60', '60']], '🔢'],
    ['3, 6, 9, 12, ...', '3, 6, 9, 12, ...', ['15', '15'], [['13', '13'], ['14', '14'], ['18', '18']], '🔢'],
  ], hint: ['Mira quant suma o resta cada vegada.', 'Look at how much it adds or subtracts each time.'] };
  P['lg2-truth'] = { k: 'quiz', items: [
    ['Si tots els Blips són verds i en Zuc és un Blip, en Zuc és...', 'If all Blips are green and Zuc is a Blip, Zuc is...', ['verd', 'green'], [['vermell', 'red'], ['no ho sabem', 'we don\'t know']], '👾'],
    ['Si cap Plof sap volar i la Mimi és un Plof, la Mimi...', 'If no Plof can fly and Mimi is a Plof, Mimi...', ['no sap volar', 'cannot fly'], [['sap volar', 'can fly'], ['vola de nit', 'flies at night']], '👽'],
    ['Alguns gossos són petits. Significa això que tots els gossos són petits?', 'Some dogs are small. Does that mean all dogs are small?', ['No', 'No'], [['Sí', 'Yes']], '🐕'],
    ['Si plou, agafo el paraigua. Avui he agafat el paraigua. Segur que plou?', 'If it rains, I take my umbrella. Today I took it. Is it surely raining?', ['No necessàriament', 'Not necessarily'], [['Sí, segur', 'Yes, surely']], '☂️'],
    ['Tots els quadrats són rectangles. Tots els rectangles són quadrats?', 'All squares are rectangles. Are all rectangles squares?', ['No', 'No'], [['Sí', 'Yes']], '🟥'],
  ] };
  P['lg2-oddone'] = { k: 'quiz', items: [
    ['Quin no és de la mateixa família: poma, pera, pastanaga, plàtan?', 'Which one does not belong: apple, pear, carrot, banana?', ['pastanaga', 'carrot'], [['poma', 'apple'], ['pera', 'pear'], ['plàtan', 'banana']], '🥕', ['Tres són fruites.', 'Three are fruits.']],
    ['Quin no és de la mateixa família: 2, 4, 7, 8?', 'Which one does not belong: 2, 4, 7, 8?', ['7', '7'], [['2', '2'], ['4', '4'], ['8', '8']], '🔢', ['Mira si són parells o senars.', 'Check if they are even or odd.']],
    ['Quin no és de la mateixa família: avió, helicòpter, vaixell, globus?', 'Which one does not belong: airplane, helicopter, ship, balloon?', ['vaixell', 'ship'], [['avió', 'airplane'], ['helicòpter', 'helicopter'], ['globus', 'balloon']], '🚢'],
    ['Quin no és de la mateixa família: dilluns, dimarts, gener, divendres?', 'Which one does not belong: Monday, Tuesday, January, Friday?', ['gener', 'January'], [['dilluns', 'Monday'], ['dimarts', 'Tuesday'], ['divendres', 'Friday']], '📅'],
    ['Quin no és de la mateixa família: triangle, quadrat, cercle, cub?', 'Which one does not belong: triangle, square, circle, cube?', ['cub', 'cube'], [['triangle', 'triangle'], ['quadrat', 'square'], ['cercle', 'circle']], '🧊', ['Un és un cos que es pot agafar; els altres són plans.', 'One is a solid; the others are flat.']],
    ['Quin no és de la mateixa família: balena, dofí, tauró, cavall?', 'Which one does not belong: whale, dolphin, shark, horse?', ['cavall', 'horse'], [['balena', 'whale'], ['dofí', 'dolphin'], ['tauró', 'shark']], '🐎'],
    ['Quin no és de la mateixa família: 10, 20, 25, 30?', 'Which one does not belong: 10, 20, 25, 30?', ['25', '25'], [['10', '10'], ['20', '20'], ['30', '30']], '🔟'],
  ] };
  P['lg2-cipher'] = { k: 'quiz', items: [
    ['Si A=1, B=2, C=3... quina paraula és 3-1-19-1?', 'If A=1, B=2, C=3... which word is 3-1-19-1?', ['CASA', 'CASA'], [['CAMA', 'CAMA'], ['CARA', 'CARA'], ['BASA', 'BASA']], '🔐', ['Compta les lletres de l\'abecedari: S és la 19.', 'Count the letters: S is the 19th.']],
    ['Cada lletra es canvia per la següent (A→B). «HBU» és...', 'Each letter is swapped for the next (A→B). "HBU" is...', ['GAT', 'GAT'], [['GOS', 'GOS'], ['HAT', 'HAT'], ['GUT', 'GUT']], '🔐'],
    ['Llegeix-ho al revés: «LOS»', 'Read it backwards: "LOS"', ['SOL', 'SOL'], [['OLS', 'OLS'], ['LSO', 'LSO'], ['SLO', 'SLO']], '🪞'],
    ['Llegeix-ho al revés: «AMOP»', 'Read it backwards: "AMOP"', ['POMA', 'POMA'], [['MAPO', 'MAPO'], ['OPMA', 'OPMA'], ['POAM', 'POAM']], '🪞'],
    ['Si 🔴=1, 🔵=2 i 🟢=3, quin número és 🔵🟢🔴?', 'If 🔴=1, 🔵=2 and 🟢=3, which number is 🔵🟢🔴?', ['231', '231'], [['123', '123'], ['321', '321'], ['213', '213']], '🔐'],
    ['Si A=1, B=2, C=3... quina paraula és 19-15-12?', 'If A=1, B=2, C=3... which word is 19-15-12?', ['SOL', 'SOL'], [['SAL', 'SAL'], ['COL', 'COL'], ['SOM', 'SOM']], '🔐'],
  ] };
  P['fe2-rights'] = { k: 'quiz', items: [
    ['Quin d\'aquests és un dret de tots els infants?', 'Which of these is a right of every child?', ['anar a l\'escola', 'going to school'], [['tenir una consola', 'having a game console'], ['no anar mai a dormir', 'never going to bed']], '🏫'],
    ['Tots els infants tenen dret a...', 'All children have the right to...', ['jugar i descansar', 'play and rest'], [['manar els adults', 'boss adults around'], ['menjar només dolços', 'eat only sweets']], '🛝'],
    ['Si un infant està malalt, té dret a...', 'If a child is sick, they have the right to...', ['que el curin', 'medical care'], [['un regal cada dia', 'a gift every day'], ['no fer res mai més', 'never do anything again']], '🏥'],
    ['Tenir un nom i una família que et cuidi és...', 'Having a name and a family that cares for you is...', ['un dret', 'a right'], [['un caprici', 'a treat'], ['un premi', 'a prize']], '👪'],
    ['Al costat dels drets, tenim responsabilitats. Quina?', 'Along with rights, we have responsibilities. Which one?', ['respectar els altres', 'respecting others'], [['fer el que em doni la gana', 'doing whatever I like'], ['no escoltar ningú', 'not listening to anyone']], '🤝'],
  ] };
  P['fe2-home'] = { k: 'sort', q: ['Tasques de casa: quines pots fer tu?', 'Chores: which ones can you do?'],
    bins: [['k', '🧒', 'Jo puc', 'I can'], ['a', '🧑', 'Un adult', 'A grown-up']],
    items: [['🛏️', 'fer-me el llit', 'make my bed', 'k'], ['🧸', 'endreçar les joguines', 'tidy toys', 'k'], ['🍽️', 'parar taula', 'set the table', 'k'], ['🌱', 'regar les plantes', 'water plants', 'k'], ['🐟', 'donar menjar al peix', 'feed the fish', 'k'],
      ['🔥', 'cuinar al foc', 'cook on the stove', 'a'], ['🚗', 'conduir el cotxe', 'drive the car', 'a'], ['🔌', 'arreglar un endoll', 'fix a socket', 'a'], ['💊', 'donar medicines', 'give medicine', 'a'], ['🔪', 'tallar amb ganivet gros', 'cut with a big knife', 'a']] };
  P['fe2-online'] = { k: 'quiz', items: [
    ['Algú que no coneixes et demana l\'adreça per internet. Què fas?', 'Someone you don\'t know asks for your address online. What do you do?', ['No la dono i ho dic a casa', 'I don\'t give it and tell my family'], [['La dono', 'I give it'], ['Li envio una foto de casa', 'I send a photo of my house']], '🔒'],
    ['Pots dir la teva contrasenya als amics?', 'Can you tell your password to friends?', ['No, és secreta', 'No, it is secret'], [['Sí, a tothom', 'Yes, to everyone']], '🔑'],
    ['Surt un missatge estrany que diu que has guanyat un premi. Què fas?', 'A strange message says you won a prize. What do you do?', ['No hi clico i ho ensenyo a un adult', 'Don\'t click and show a grown-up'], [['Hi clico de pressa', 'Click quickly']], '🎁'],
    ['Quant de temps és bo passar davant de pantalles?', 'How much screen time is good?', ['Una estona, i després a jugar i moure\'s', 'A little, then play and move'], [['Tot el dia', 'All day'], ['Tota la nit', 'All night']], '📱'],
    ['Abans de penjar una foto d\'un amic, què fem?', 'Before posting a friend\'s photo, what do we do?', ['Li demanem permís', 'Ask their permission'], [['La pengem i ja està', 'Just post it']], '📷'],
  ] };
  P['fe2-friend'] = { k: 'sort', q: ['Un bon amic o una bona amiga...', 'A good friend...'],
    bins: [['y', '💚', 'Ho fa', 'Does'], ['n', '🚫', 'No ho fa', 'Doesn\'t']],
    items: [['👂', 't\'escolta', 'listens to you', 'y'], ['🤝', 't\'ajuda', 'helps you', 'y'], ['🎁', 'comparteix', 'shares', 'y'], ['🫂', 't\'anima si estàs trist', 'cheers you up', 'y'], ['🙏', 'et demana perdó', 'says sorry', 'y'],
      ['😝', 'es riu de tu', 'laughs at you', 'n'], ['🙅', 'et deixa sol sempre', 'always leaves you out', 'n'], ['🤥', 'diu mentides de tu', 'lies about you', 'n'], ['😤', 't\'obliga a fer coses', 'forces you to do things', 'n']] };
  P['fe2-feelings'] = { k: 'quiz', items: [
    ['Estàs molt nerviós abans d\'una actuació. Què et pot ajudar?', 'You are very nervous before a show. What can help?', ['respirar a poc a poc', 'breathing slowly'], [['cridar', 'shouting'], ['no menjar res', 'not eating']], '🎭'],
    ['Has perdut un partit i tens ràbia. Què fas?', 'You lost a game and feel angry. What do you do?', ['felicito l\'altre equip i ho parlo', 'congratulate the other team and talk about it'], [['trenco la pilota', 'break the ball'], ['insulto', 'say insults']], '⚽'],
    ['Et sents sol al pati. Què pots fer?', 'You feel lonely at recess. What can you do?', ['apropar-me a algú i proposar un joc', 'go up to someone and suggest a game'], [['amagar-me', 'hide'], ['plorar tot el pati sense dir res', 'cry all recess without telling anyone']], '🛝'],
    ['Tens por d\'un somni dolent. Què fas?', 'You are scared from a bad dream. What do you do?', ['ho explico a algú de casa', 'tell someone at home'], [['no dormo mai més', 'never sleep again'], ['m\'ho guardo', 'keep it to myself']], '🌙'],
    ['Un company està gelós del teu dibuix. Què li pots dir?', 'A classmate is jealous of your drawing. What can you say?', ['t\'ensenyo com ho he fet', 'I can show you how I did it'], [['el teu és lleig', 'yours is ugly'], ['res, me\'n ric', 'nothing, I laugh']], '🖍️'],
  ] };
  P['sc2-body'] = { k: 'quiz', items: [
    ['Quin òrgan bomba la sang per tot el cos?', 'Which organ pumps blood around the body?', ['el cor', 'the heart'], [['l\'estómac', 'the stomach'], ['els pulmons', 'the lungs']], '❤️'],
    ['Amb què respirem?', 'What do we breathe with?', ['els pulmons', 'the lungs'], [['el cor', 'the heart'], ['els ossos', 'the bones']], '🫁'],
    ['Què ens sosté el cos i el fa dret?', 'What holds our body up?', ['l\'esquelet', 'the skeleton'], [['la pell', 'the skin'], ['els cabells', 'the hair']], '🦴'],
    ['Què fa moure els ossos?', 'What makes our bones move?', ['els músculs', 'the muscles'], [['les ungles', 'the nails'], ['les dents', 'the teeth']], '💪'],
    ['On va el menjar després d\'empassar-lo?', 'Where does food go after we swallow?', ['a l\'estómac', 'to the stomach'], [['al cervell', 'to the brain'], ['als pulmons', 'to the lungs']], '🍎'],
    ['Quin òrgan pensa i ho controla tot?', 'Which organ thinks and controls everything?', ['el cervell', 'the brain'], [['el cor', 'the heart'], ['el fetge', 'the liver']], '🧠'],
  ] };
  P['sc2-space'] = { k: 'quiz', items: [
    ['Quina estrella ens dona llum i calor?', 'Which star gives us light and heat?', ['el Sol', 'the Sun'], [['la Lluna', 'the Moon'], ['Mart', 'Mars']], '☀️'],
    ['Com es diu el planeta on vivim?', 'What is the name of the planet we live on?', ['la Terra', 'Earth'], [['Júpiter', 'Jupiter'], ['el Sol', 'the Sun']], '🌍'],
    ['Què dona voltes al voltant de la Terra?', 'What goes around the Earth?', ['la Lluna', 'the Moon'], [['el Sol', 'the Sun'], ['Saturn', 'Saturn']], '🌙'],
    ['Quin planeta té uns anells molt grans?', 'Which planet has very big rings?', ['Saturn', 'Saturn'], [['la Terra', 'Earth'], ['Mercuri', 'Mercury']], '🪐'],
    ['Per què és de dia i de nit?', 'Why is there day and night?', ['perquè la Terra gira', 'because the Earth spins'], [['perquè el Sol s\'apaga', 'because the Sun turns off'], ['perquè la Lluna tapa el Sol cada dia', 'because the Moon covers the Sun every day']], '🌗'],
    ['Quin planeta és vermell?', 'Which planet is red?', ['Mart', 'Mars'], [['Venus', 'Venus'], ['Neptú', 'Neptune']], '🔴'],
  ] };
  P['sc2-sprout'] = { k: 'order', icon: '🌱', items: [
    { ca: 'La germinació d\'una mongeta', en: 'A bean sprouting', s: [['🫘', 'mongeta seca', 'dry bean'], ['💧', 'cotó mullat', 'wet cotton'], ['🌱', 'surt l\'arrel', 'the root comes out'], ['🌿', 'surten les fulles', 'leaves come out'], ['🪴', 'la posem en un test', 'we plant it in a pot']] },
    { ca: 'La vida d\'un arbre fruiter', en: 'A fruit tree\'s life', s: [['🌰', 'llavor', 'seed'], ['🌱', 'plançó', 'seedling'], ['🌳', 'arbre', 'tree'], ['🌸', 'flors', 'blossoms'], ['🍑', 'fruits', 'fruit']] },
  ] };
  P['sc2-forces'] = { k: 'sort', q: ['Empenyem o estirem?', 'Push or pull?'],
    bins: [['p', '👐', 'Empènyer', 'Push'], ['l', '🪢', 'Estirar', 'Pull']],
    items: [['🛒', 'el carro del súper', 'shopping cart', 'p'], ['🚪', 'tancar una porta', 'close a door', 'p'], ['⚽', 'xutar una pilota', 'kick a ball', 'p'], ['🛝', 'gronxar un amic', 'push a friend on a swing', 'p'],
      ['🪁', 'l\'estel amb el fil', 'a kite string', 'l'], ['🧦', 'treure\'s un mitjó', 'take off a sock', 'l'], ['🐕', 'la corretja del gos', 'a dog leash', 'l'], ['🗄️', 'obrir un calaix', 'open a drawer', 'l']] };
  P['sc2-vert'] = { k: 'sort', q: ['Té esquelet d\'ossos per dins (vertebrat) o no (invertebrat)?', 'Does it have a backbone (vertebrate) or not (invertebrate)?'],
    bins: [['v', '🦴', 'Vertebrat', 'Vertebrate'], ['i', '🐛', 'Invertebrat', 'Invertebrate']],
    items: [['🐶', 'gos', 'dog', 'v'], ['🐟', 'peix', 'fish', 'v'], ['🐸', 'granota', 'frog', 'v'], ['🐦', 'ocell', 'bird', 'v'], ['🐍', 'serp', 'snake', 'v'],
      ['🐌', 'cargol', 'snail', 'i'], ['🐙', 'pop', 'octopus', 'i'], ['🦋', 'papallona', 'butterfly', 'i'], ['🕷️', 'aranya', 'spider', 'i'], ['🪱', 'cuc', 'worm', 'i']] };
  P['so2-cat'] = { k: 'quiz', items: [
    ['Quina és la capital de Catalunya?', 'What is the capital of Catalonia?', ['Barcelona', 'Barcelona'], [['Girona', 'Girona'], ['Lleida', 'Lleida'], ['Tarragona', 'Tarragona']], '🏙️'],
    ['Quin riu és el més llarg de Catalunya?', 'Which is the longest river in Catalonia?', ['l\'Ebre', 'the Ebro'], [['el Llobregat', 'the Llobregat'], ['el Ter', 'the Ter']], '🏞️'],
    ['Quina muntanya és el símbol de Catalunya, amb el Canigó i...?', 'Which mountain is a symbol of Catalonia, along with Canigó?', ['Montserrat', 'Montserrat'], [['l\'Everest', 'Everest'], ['el Teide', 'Teide']], '⛰️'],
    ['Quants colors té la senyera?', 'How many colors does the Catalan flag have?', ['dos: groc i vermell', 'two: yellow and red'], [['tres', 'three'], ['un', 'one']], '🟨'],
    ['Quin mar banya Catalunya?', 'Which sea borders Catalonia?', ['el Mediterrani', 'the Mediterranean'], [['el Cantàbric', 'the Cantabrian'], ['el Bàltic', 'the Baltic']], '🌊'],
    ['Quines muntanyes molt altes hi ha al nord de Catalunya?', 'Which very high mountains are in northern Catalonia?', ['els Pirineus', 'the Pyrenees'], [['els Alps', 'the Alps'], ['els Andes', 'the Andes']], '🏔️'],
  ] };
  P['so2-oldnew'] = { k: 'sort', q: ['Era d\'abans o és d\'ara?', 'Is it from long ago or from today?'],
    bins: [['o', '🕰️', 'Abans', 'Long ago'], ['n', '📱', 'Ara', 'Today']],
    items: [['🕯️', 'llum d\'espelma', 'candlelight', 'o'], ['🐴', 'carro amb cavall', 'horse cart', 'o'], ['✉️', 'carta escrita a mà', 'handwritten letter', 'o'], ['📻', 'ràdio antiga', 'old radio', 'o'], ['🪶', 'ploma i tinter', 'quill and ink', 'o'],
      ['📱', 'mòbil', 'smartphone', 'n'], ['💻', 'ordinador', 'computer', 'n'], ['🚄', 'tren d\'alta velocitat', 'high-speed train', 'n'], ['💡', 'bombeta LED', 'LED bulb', 'n'], ['🛴', 'patinet elèctric', 'e-scooter', 'n']] };
  P['so2-plan'] = { k: 'quiz', items: [
    ['On surt el sol cada matí?', 'Where does the sun rise each morning?', ['per l\'est', 'in the east'], [['per l\'oest', 'in the west'], ['pel sud', 'in the south']], '🌅'],
    ['On es pon el sol?', 'Where does the sun set?', ['per l\'oest', 'in the west'], [['per l\'est', 'in the east'], ['pel nord', 'in the north']], '🌇'],
    ['Un dibuix d\'un lloc vist des de dalt es diu...', 'A drawing of a place seen from above is a...', ['plànol', 'map or plan'], [['retrat', 'portrait'], ['conte', 'story']], '🗺️'],
    ['Al mapa, quin color té normalment el mar?', 'On a map, what color is the sea usually?', ['blau', 'blue'], [['vermell', 'red'], ['groc', 'yellow']], '🌊'],
    ['Quin instrument ens indica el nord?', 'Which tool shows us north?', ['la brúixola', 'the compass'], [['el rellotge', 'the clock'], ['el termòmetre', 'the thermometer']], '🧭'],
    ['La part del mapa que explica el significat de cada símbol es diu...', 'The part of a map that explains each symbol is the...', ['llegenda', 'legend'], [['títol', 'title'], ['escala', 'scale']], '📜'],
  ] };
  P['so2-trad'] = { k: 'quiz', items: [
    ['Quan celebrem Sant Jordi?', 'When do we celebrate Saint George\'s Day?', ['el 23 d\'abril', 'April 23'], [['el 25 de desembre', 'December 25'], ['el 6 de gener', 'January 6']], '🌹'],
    ['Quin dia és la Diada de Catalunya?', 'When is Catalonia\'s National Day?', ['l\'11 de setembre', 'September 11'], [['l\'1 de maig', 'May 1'], ['el 24 de juny', 'June 24']], '🎗️'],
    ['Què mengem per la Castanyada?', 'What do we eat at the Chestnut Festival?', ['castanyes i panellets', 'chestnuts and panellets'], [['torrons', 'nougat'], ['mona', 'Easter cake']], '🌰'],
    ['Què regalen els padrins per Pasqua?', 'What do godparents give at Easter?', ['la mona', 'the mona cake'], [['el tió', 'the log'], ['una rosa', 'a rose']], '🥚'],
    ['Què fem la revetlla de Sant Joan?', 'What do we do on Saint John\'s Eve?', ['fogueres i coca', 'bonfires and coca cake'], [['ninots de neu', 'snowmen'], ['disfresses de carbassa', 'pumpkin costumes']], '🔥'],
  ] };
  P['so2-jobs'] = { k: 'sort', q: ['On treballen: a fora o a dins?', 'Where do they work: outdoors or indoors?'],
    bins: [['o', '🌳', 'A fora', 'Outdoors'], ['i', '🏢', 'A dins', 'Indoors']],
    items: [['🧑‍🌾', 'pagès', 'farmer', 'o'], ['🎣', 'pescador', 'fisher', 'o'], ['👷', 'paleta', 'builder', 'o'], ['🚒', 'bombera', 'firefighter', 'o'],
      ['🧑‍🏫', 'mestre', 'teacher', 'i'], ['🧑‍🍳', 'cuinera', 'cook', 'i'], ['🧑‍💻', 'programadora', 'programmer', 'i'], ['💇', 'perruquer', 'hairdresser', 'i']] };
  P['ar2-cobla'] = { k: 'quiz', items: [
    ['Quina música toca la cobla?', 'What music does the cobla play?', ['sardanes', 'sardanes'], [['rock', 'rock'], ['jazz', 'jazz']], '🎶'],
    ['Quin instrument petit de la cobla es toca amb una mà mentre l\'altra pica un tamborí?', 'Which small cobla instrument is played with one hand while the other taps a little drum?', ['el flabiol', 'the flabiol'], [['el piano', 'the piano'], ['la guitarra', 'the guitar']], '🪈'],
    ['La tenora i el tible són instruments de...', 'The tenora and the tible are... instruments', ['vent', 'wind'], [['corda', 'string'], ['percussió', 'percussion']], '🎷'],
    ['Quin instrument gran de corda hi ha a la cobla?', 'Which big string instrument is in the cobla?', ['el contrabaix', 'the double bass'], [['l\'arpa', 'the harp'], ['el violí', 'the violin']], '🎻'],
    ['Com ballem la sardana?', 'How do we dance the sardana?', ['en rotllana, agafats de les mans', 'in a circle, holding hands'], [['sols i saltant', 'alone and jumping'], ['asseguts', 'sitting down']], '💃'],
  ] };
  P['ar2-miro'] = { k: 'quiz', items: [
    ['Joan Miró pintava amb colors...', 'Joan Miró painted with colors that were...', ['vius: vermell, groc, blau i negre', 'bright: red, yellow, blue and black'], [['només grisos', 'only grays'], ['només marrons', 'only browns']], '🎨'],
    ['Què hi trobem sovint als quadres de Miró?', 'What do we often find in Miró\'s paintings?', ['estrelles, llunes i ocells', 'stars, moons and birds'], [['cotxes i trens', 'cars and trains'], ['retrats de reis', 'portraits of kings']], '⭐'],
    ['D\'on era Joan Miró?', 'Where was Joan Miró from?', ['de Barcelona', 'from Barcelona'], [['de París', 'from Paris'], ['de Nova York', 'from New York']], '🏙️'],
    ['Qui va fer el Parc Güell i la Sagrada Família?', 'Who made Park Güell and the Sagrada Família?', ['Antoni Gaudí', 'Antoni Gaudí'], [['Joan Miró', 'Joan Miró'], ['Pau Casals', 'Pau Casals']], '⛪'],
    ['Gaudí decorava amb trossets de rajola de colors. Com es diu aquesta tècnica?', 'Gaudí decorated with bits of colored tile. What is that technique called?', ['trencadís', 'trencadís (mosaic)'], [['aquarel·la', 'watercolor'], ['fotografia', 'photography']], '🦎'],
  ] };
  P['ar2-notes'] = { k: 'quiz', items: [
    ['Quina figura musical dura més: la rodona o la negra?', 'Which note lasts longer: the whole note or the quarter note?', ['la rodona', 'the whole note'], [['la negra', 'the quarter note']], '🎵'],
    ['Quantes negres caben en una blanca?', 'How many quarter notes fit in a half note?', ['dues', 'two'], [['quatre', 'four'], ['una', 'one']], '🎵'],
    ['Quantes negres caben en una rodona?', 'How many quarter notes fit in a whole note?', ['quatre', 'four'], [['dues', 'two'], ['vuit', 'eight']], '🎵'],
    ['Com es diu la figura que és la meitat d\'una negra?', 'What is the note that is half a quarter note?', ['la corxera', 'the eighth note'], [['la rodona', 'the whole note'], ['la blanca', 'the half note']], '🎶'],
    ['El símbol que posem al principi del pentagrama és...', 'The symbol at the start of the staff is the...', ['la clau de sol', 'the treble clef'], [['la clau de casa', 'the house key'], ['el punt final', 'the period']], '🎼'],
  ] };
  P['ar2-theatre'] = { k: 'quiz', items: [
    ['On fan teatre els actors?', 'Where do actors perform?', ['a l\'escenari', 'on the stage'], [['a la cuina', 'in the kitchen'], ['al pàrquing', 'in the parking lot']], '🎭'],
    ['Com es diu la roba especial que porten els actors?', 'What are the special clothes actors wear?', ['vestuari', 'costumes'], [['uniforme escolar', 'school uniform'], ['pijama', 'pajamas']], '👗'],
    ['Què fem quan acaba l\'obra de teatre?', 'What do we do when the play ends?', ['aplaudim', 'clap'], [['cridem «fora!»', 'shout "go away!"'], ['marxem corrent', 'run out']], '👏'],
    ['Com es diuen les figures de drap que es mouen amb la mà?', 'What are the cloth figures moved with a hand called?', ['titelles', 'puppets'], [['estàtues', 'statues'], ['robots', 'robots']], '🧸'],
    ['El text que diuen els actors s\'anomena...', 'The text actors say is called the...', ['guió', 'script'], [['menú', 'menu'], ['recepta', 'recipe']], '📜'],
  ] };
  P['ar2-warmcool'] = { k: 'sort', noText: true, q: ['Colors càlids (com el foc) o freds (com l\'aigua)?', 'Warm colors (like fire) or cool colors (like water)?'],
    bins: [['w', '🔥', 'Càlids', 'Warm'], ['c', '💧', 'Freds', 'Cool']],
    items: [['🟥', 'vermell', 'red', 'w'], ['🟧', 'taronja', 'orange', 'w'], ['🟨', 'groc', 'yellow', 'w'], ['🩷', 'rosa', 'pink', 'w'], ['🟦', 'blau', 'blue', 'c'], ['🟩', 'verd', 'green', 'c'], ['🟪', 'lila', 'purple', 'c'], ['🩵', 'turquesa', 'turquoise', 'c']] };
})();
