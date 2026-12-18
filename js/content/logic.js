/* Continguts del món de la lògica: animals amb característiques, objectes per funció,
 * relacions, analogies, causa i efecte, històries per ordenar, figures de tangram i escenes.
 * Els exercicis es generen dinàmicament a js/engine/gen-logic.js. */
(function () {
  'use strict';
  const OM = window.OM;
  OM.content = OM.content || {};

  // Animals: hàbitat, potes i coberta del cos (per classificar i per als detectius).
  const A = (e, ca, en, g, home, legs, cover, fly) => ({ e, ca, en, g, home, legs, cover, fly: !!fly });
  const animals = [
    A('🐶', 'gos', 'dog', 'm', 'farm', 4, 'fur'), A('🐱', 'gat', 'cat', 'm', 'farm', 4, 'fur'), A('🐄', 'vaca', 'cow', 'f', 'farm', 4, 'fur'),
    A('🐷', 'porc', 'pig', 'm', 'farm', 4, 'fur'), A('🐑', 'ovella', 'sheep', 'f', 'farm', 4, 'fur'), A('🐴', 'cavall', 'horse', 'm', 'farm', 4, 'fur'),
    A('🐔', 'gallina', 'hen', 'f', 'farm', 2, 'feathers'), A('🦆', 'ànec', 'duck', 'm', 'farm', 2, 'feathers', true), A('🐰', 'conill', 'rabbit', 'm', 'farm', 4, 'fur'),
    A('🐟', 'peix', 'fish', 'm', 'sea', 0, 'scales'), A('🐙', 'pop', 'octopus', 'm', 'sea', 8, 'skin'), A('🦀', 'cranc', 'crab', 'm', 'sea', 10, 'shell'),
    A('🐬', 'dofí', 'dolphin', 'm', 'sea', 0, 'skin'), A('🐳', 'balena', 'whale', 'f', 'sea', 0, 'skin'), A('🦈', 'tauró', 'shark', 'm', 'sea', 0, 'skin'),
    A('🐠', 'peix tropical', 'tropical fish', 'm', 'sea', 0, 'scales'), A('🦭', 'foca', 'seal', 'f', 'sea', 0, 'fur'),
    A('🦁', 'lleó', 'lion', 'm', 'jungle', 4, 'fur'), A('🐘', 'elefant', 'elephant', 'm', 'jungle', 4, 'skin'), A('🦒', 'girafa', 'giraffe', 'f', 'jungle', 4, 'fur'),
    A('🐒', 'mona', 'monkey', 'f', 'jungle', 2, 'fur'), A('🐯', 'tigre', 'tiger', 'm', 'jungle', 4, 'fur'), A('🦓', 'zebra', 'zebra', 'f', 'jungle', 4, 'fur'),
    A('🐍', 'serp', 'snake', 'f', 'jungle', 0, 'scales'), A('🦜', 'lloro', 'parrot', 'm', 'jungle', 2, 'feathers', true), A('🐊', 'cocodril', 'crocodile', 'm', 'jungle', 4, 'scales'),
    A('🦉', 'mussol', 'owl', 'm', 'forest', 2, 'feathers', true), A('🐦', 'ocell', 'bird', 'm', 'forest', 2, 'feathers', true), A('🦊', 'guineu', 'fox', 'f', 'forest', 4, 'fur'),
    A('🐿️', 'esquirol', 'squirrel', 'm', 'forest', 4, 'fur'), A('🦔', 'eriçó', 'hedgehog', 'm', 'forest', 4, 'fur'), A('🐻', 'ós', 'bear', 'm', 'forest', 4, 'fur'),
    A('🦋', 'papallona', 'butterfly', 'f', 'forest', 6, 'insect', true), A('🐝', 'abella', 'bee', 'f', 'forest', 6, 'insect', true), A('🐞', 'marieta', 'ladybug', 'f', 'forest', 6, 'insect', true),
    A('🐜', 'formiga', 'ant', 'f', 'forest', 6, 'insect'), A('🕷️', 'aranya', 'spider', 'f', 'forest', 8, 'insect'),
  ];
  const homes = {
    farm: { ca: 'la granja', en: 'the farm', e: '🏡', label: 'Granja', enLabel: 'Farm' },
    sea: { ca: 'el mar', en: 'the sea', e: '🌊', label: 'Mar', enLabel: 'Sea' },
    jungle: { ca: 'la selva', en: 'the jungle', e: '🌴', label: 'Selva', enLabel: 'Jungle' },
    forest: { ca: 'el bosc', en: 'the forest', e: '🌲', label: 'Bosc', enLabel: 'Forest' },
  };
  const covers = {
    fur: { ca: 'pèl', en: 'fur', e: '🧸' }, feathers: { ca: 'plomes', en: 'feathers', e: '🪶' }, scales: { ca: 'escates', en: 'scales', e: '🐉' },
  };

  // Objectes classificats per la seva funció.
  const O = (e, ca, en, g, cat) => ({ e, ca, en, g, cat });
  const objects = [
    O('🍎', 'poma', 'apple', 'f', 'food'), O('🍌', 'plàtan', 'banana', 'm', 'food'), O('🥕', 'pastanaga', 'carrot', 'f', 'food'), O('🧀', 'formatge', 'cheese', 'm', 'food'), O('🍞', 'pa', 'bread', 'm', 'food'), O('🍇', 'raïm', 'grapes', 'm', 'food'), O('🥦', 'bròquil', 'broccoli', 'm', 'food'),
    O('👕', 'samarreta', 'T-shirt', 'f', 'clothes'), O('👖', 'pantalons', 'pants', 'm', 'clothes'), O('🧦', 'mitjons', 'socks', 'm', 'clothes'), O('🧢', 'gorra', 'cap', 'f', 'clothes'), O('👗', 'vestit', 'dress', 'm', 'clothes'), O('🧤', 'guants', 'gloves', 'm', 'clothes'), O('👟', 'sabatilles', 'sneakers', 'f', 'clothes'),
    O('🔨', 'martell', 'hammer', 'm', 'tools'), O('🪛', 'tornavís', 'screwdriver', 'm', 'tools'), O('🪚', 'serra', 'saw', 'f', 'tools'), O('🔧', 'clau anglesa', 'wrench', 'f', 'tools'), O('📏', 'regle', 'ruler', 'm', 'school'),
    O('✏️', 'llapis', 'pencil', 'm', 'school'), O('📚', 'llibres', 'books', 'm', 'school'), O('🎒', 'motxilla', 'backpack', 'f', 'school'), O('✂️', 'tisores', 'scissors', 'f', 'school'), O('🖍️', 'cera', 'crayon', 'f', 'school'),
    O('🧸', 'ós de peluix', 'teddy bear', 'm', 'toys'), O('🪀', 'io-io', 'yo-yo', 'm', 'toys'), O('🎲', 'dau', 'die', 'm', 'toys'), O('🪁', 'estel', 'kite', 'm', 'toys'), O('⚽', 'pilota', 'ball', 'f', 'toys'), O('🧩', 'trencaclosques', 'puzzle', 'm', 'toys'),
    O('🚗', 'cotxe', 'car', 'm', 'transport'), O('🚌', 'autobús', 'bus', 'm', 'transport'), O('🚲', 'bicicleta', 'bike', 'f', 'transport'), O('✈️', 'avió', 'airplane', 'm', 'transport'), O('🚂', 'tren', 'train', 'm', 'transport'), O('⛵', 'vaixell', 'boat', 'm', 'transport'),
    O('🎸', 'guitarra', 'guitar', 'f', 'music'), O('🥁', 'tambor', 'drum', 'm', 'music'), O('🎺', 'trompeta', 'trumpet', 'f', 'music'), O('🎻', 'violí', 'violin', 'm', 'music'), O('🎹', 'piano', 'piano', 'm', 'music'),
    O('🪥', 'raspall de dents', 'toothbrush', 'm', 'bath'), O('🧼', 'sabó', 'soap', 'm', 'bath'), O('🧽', 'esponja', 'sponge', 'f', 'bath'), O('🛁', 'banyera', 'bathtub', 'f', 'bath'), O('🧻', 'paper', 'toilet paper', 'm', 'bath'),
  ];
  const cats = {
    food: { ca: 'menjar', en: 'food', e: '🍽️', q: 'per menjar', qe: 'for eating' },
    clothes: { ca: 'roba', en: 'clothes', e: '👚', q: 'per vestir-se', qe: 'for wearing' },
    tools: { ca: 'eines', en: 'tools', e: '🧰', q: 'per arreglar coses', qe: 'for fixing things' },
    school: { ca: 'escola', en: 'school', e: '🏫', q: 'per a l\'escola', qe: 'for school' },
    toys: { ca: 'joguines', en: 'toys', e: '🎠', q: 'per jugar', qe: 'for playing' },
    transport: { ca: 'transports', en: 'vehicles', e: '🛣️', q: 'per viatjar', qe: 'for traveling' },
    music: { ca: 'música', en: 'music', e: '🎼', q: 'per fer música', qe: 'for making music' },
    bath: { ca: 'bany', en: 'bathroom', e: '🚿', q: 'per rentar-se', qe: 'for washing' },
  };

  // Coses que van juntes (relacions) i analogies agrupades per tipus de relació.
  const relations = [
    { id: 'food', ca: 'Què menja?', en: 'What does it eat?', pairs: [['🐰', '🥕'], ['🐒', '🍌'], ['🐶', '🦴'], ['🐱', '🐟'], ['🐼', '🎋'], ['🐝', '🌸'], ['🐿️', '🌰'], ['🐭', '🧀']] },
    { id: 'product', ca: 'Què ens dona?', en: 'What does it give us?', pairs: [['🐄', '🥛'], ['🐔', '🥚'], ['🐝', '🍯'], ['🐑', '🧶'], ['🌳', '🍎'], ['🌾', '🍞']] },
    { id: 'baby', ca: 'Qui és el petit?', en: 'Who is the baby?', pairs: [['🐔', '🐣'], ['🐸', '🐛'], ['🦋', '🐛'], ['🐶', '🐕'], ['🌳', '🌱'], ['🐄', '🐮']] },
    { id: 'tool', ca: 'Amb què es fa?', en: 'What do you use?', pairs: [['📄', '✏️'], ['🪵', '🪚'], ['🦷', '🪥'], ['🍲', '🥄'], ['🔒', '🔑'], ['✉️', '📮'], ['🎨', '🖌️'], ['🐟', '🎣']] },
    { id: 'weather', ca: 'Què et poses?', en: 'What do you need?', pairs: [['🌧️', '☂️'], ['☀️', '🕶️'], ['❄️', '🧤'], ['🌊', '🩱'], ['🌙', '🛏️']] },
    { id: 'place', ca: 'Per on va?', en: 'Where does it go?', pairs: [['🚗', '🛣️'], ['⛵', '🌊'], ['✈️', '☁️'], ['🚂', '🛤️'], ['🚀', '🌌']] },
  ];
  // Per a «Què va amb què?»: parelles soltes, fàcils d'entendre.
  const relate = [['🔑', '🔒'], ['🐝', '🍯'], ['🐄', '🥛'], ['🐔', '🥚'], ['🌧️', '☂️'], ['🦷', '🪥'], ['✉️', '📮'], ['🐶', '🦴'], ['🐰', '🥕'], ['⚽', '🥅'],
    ['✏️', '📄'], ['🧦', '👟'], ['🌱', '🚿'], ['🎂', '🕯️'], ['👑', '🏰'], ['🐟', '🎣'], ['🎨', '🖌️'], ['🌙', '🛏️'], ['🍳', '🥚'], ['🚗', '⛽'], ['🔦', '🔋'], ['🎸', '🎵'], ['🍦', '🍨'], ['🪁', '🌬️']];

  // Causa i efecte.
  const C = (e, ca, en, fe, fca, fen) => ({ e, ca, en, fe, fca, fen });
  const causes = [
    C('🧊☀️', 'Deixem un glaçó al sol.', 'We leave an ice cube in the sun.', '💧', 'Es fon i queda aigua.', 'It melts into water.'),
    C('🌱💧', 'Reguem una planta cada dia.', 'We water a plant every day.', '🌻', 'Creix i fa una flor.', 'It grows a flower.'),
    C('🎈📌', 'Punxem un globus.', 'We poke a balloon.', '💥', 'El globus esclata.', 'The balloon pops.'),
    C('🥚🍳', 'Posem un ou a la paella calenta.', 'We put an egg in a hot pan.', '🍳', 'Es fa un ou ferrat.', 'It becomes a fried egg.'),
    C('🍦☀️', 'Deixem un gelat al sol.', 'We leave an ice cream in the sun.', '🫠', 'El gelat es desfà.', 'The ice cream melts.'),
    C('⚽🪟', 'La pilota xoca contra el vidre.', 'The ball hits the window.', '💔', 'El vidre es trenca.', 'The glass breaks.'),
    C('🌬️🪁', 'Bufa molt de vent.', 'The wind blows hard.', '🪁', 'L\'estel vola ben amunt.', 'The kite flies up high.'),
    C('❄️❄️', 'Neva tota la nit.', 'It snows all night.', '⛄', 'Podem fer un ninot de neu.', 'We can make a snowman.'),
    C('🌧️☀️', 'Plou i alhora surt el sol.', 'It rains and the sun comes out.', '🌈', 'Surt l\'arc de Sant Martí.', 'A rainbow appears.'),
    C('🏃‍♀️🏃', 'Correm molta estona.', 'We run for a long time.', '🥵', 'Estem cansats i suats.', 'We are tired and sweaty.'),
    C('🌙🥱', 'És molt tard i tenim son.', 'It is very late and we are sleepy.', '😴', 'Ens n\'anem a dormir.', 'We go to sleep.'),
    C('🍪🍪🍪', 'Ens mengem moltes galetes.', 'We eat lots of cookies.', '🤢', 'Ens fa mal la panxa.', 'Our tummy hurts.'),
    C('🧼👐', 'Ens rentem les mans amb sabó.', 'We wash our hands with soap.', '✨', 'Tenim les mans netes.', 'Our hands are clean.'),
    C('🔌📱', 'Carreguem el telèfon.', 'We charge the phone.', '🔋', 'La bateria s\'omple.', 'The battery fills up.'),
    C('🐣🥚', 'L\'ou es trenca.', 'The egg cracks.', '🐥', 'Surt un pollet.', 'A chick comes out.'),
    C('🍂🍁', 'Arriba la tardor.', 'Autumn arrives.', '🌳', 'Les fulles cauen dels arbres.', 'Leaves fall from the trees.'),
  ];

  // Històries per ordenar (de més curtes a més llargues). Cada vinyeta: emoji i frase curta.
  const S = (id, ca, en, steps) => ({ id, ca, en, steps: steps.map(([e, c, n]) => ({ e, ca: c, en: n })) });
  const stories = [
    S('chick', 'El pollet', 'The chick', [['🥚', 'Hi ha un ou.', 'There is an egg.'], ['🐣', 'L\'ou es trenca.', 'The egg cracks.'], ['🐥', 'Surt un pollet.', 'A chick comes out.'], ['🐔', 'Es fa gran.', 'It grows up.']]),
    S('rain', 'La pluja', 'The rain', [['☁️', 'Arriben els núvols.', 'Clouds come.'], ['🌧️', 'Plou molt.', 'It rains a lot.'], ['🌦️', 'Surt el sol.', 'The sun comes out.'], ['🌈', 'Surt l\'arc de Sant Martí.', 'A rainbow appears.']]),
    S('sandwich', 'L\'entrepà', 'The sandwich', [['🍞', 'Agafem el pa.', 'We take the bread.'], ['🧈', 'Hi untem mantega.', 'We spread butter.'], ['🧀', 'Hi posem formatge.', 'We add cheese.'], ['🥪', 'Tanquem l\'entrepà.', 'We close the sandwich.'], ['😋', 'Ens el mengem!', 'We eat it!']]),
    S('plant', 'La planta', 'The plant', [['🌰', 'Plantem una llavor.', 'We plant a seed.'], ['💧', 'La reguem.', 'We water it.'], ['🌱', 'Surt un brot.', 'A sprout comes up.'], ['🌿', 'Creix i creix.', 'It grows and grows.'], ['🌷', 'Fa una flor.', 'It makes a flower.']]),
    S('snowman', 'El ninot de neu', 'The snowman', [['🌨️', 'Neva molt.', 'It snows a lot.'], ['⚪', 'Fem una bola gran.', 'We make a big ball.'], ['⛄', 'Hi posem el cap.', 'We add the head.'], ['🥕', 'Li posem el nas.', 'We give it a nose.'], ['🧣', 'I una bufanda!', 'And a scarf!']]),
    S('butterfly', 'La papallona', 'The butterfly', [['🥚', 'Un ou damunt d\'una fulla.', 'An egg on a leaf.'], ['🐛', 'Surt una eruga.', 'A caterpillar comes out.'], ['🍃', 'L\'eruga menja fulles.', 'It eats leaves.'], ['🫛', 'Es fa una crisàlide.', 'It makes a cocoon.'], ['🦋', 'Surt una papallona!', 'A butterfly comes out!']]),
    S('hands', 'Ens rentem les mans', 'Washing hands', [['🚰', 'Obrim l\'aixeta.', 'We turn on the tap.'], ['🧼', 'Agafem sabó.', 'We take soap.'], ['👐', 'Ens freguem les mans.', 'We rub our hands.'], ['💧', 'Les esbandim.', 'We rinse them.'], ['🧻', 'Ens les eixuguem.', 'We dry them.']]),
    S('cake', 'El pastís', 'The cake', [['🥚', 'Trenquem els ous.', 'We crack the eggs.'], ['🥣', 'Ho barregem tot.', 'We mix everything.'], ['🔥', 'Ho posem al forn.', 'We bake it.'], ['🎂', 'Ja tenim el pastís.', 'The cake is ready.'], ['🕯️', 'Hi posem espelmes.', 'We add candles.'], ['🥳', 'Per molts anys!', 'Happy birthday!']]),
    S('day', 'Un dia sencer', 'A whole day', [['⏰', 'Ens despertem.', 'We wake up.'], ['🥣', 'Esmorzem.', 'We have breakfast.'], ['🏫', 'Anem a l\'escola.', 'We go to school.'], ['🛝', 'Juguem al parc.', 'We play at the park.'], ['🛁', 'Ens banyem.', 'We take a bath.'], ['😴', 'Ens n\'anem a dormir.', 'We go to sleep.']]),
    S('house', 'Construïm una casa', 'Building a house', [['📐', 'Dibuixem el plànol.', 'We draw the plan.'], ['🧱', 'Fem els fonaments.', 'We lay the foundation.'], ['🏗️', 'Aixequem les parets.', 'We build the walls.'], ['🪟', 'Posem les finestres.', 'We put in the windows.'], ['🏠', 'Fem la teulada.', 'We make the roof.'], ['🎉', 'Ja hi podem viure!', 'We can live in it!']]),
    S('letter', 'La carta', 'The letter', [['✍️', 'Escrivim una carta.', 'We write a letter.'], ['✉️', 'La posem al sobre.', 'We put it in an envelope.'], ['📮', 'La tirem a la bústia.', 'We mail it.'], ['🚚', 'El carter la porta.', 'The mail carrier brings it.'], ['📬', 'Arriba a casa de l\'àvia.', 'It arrives at Grandma\'s house.'], ['😊', 'L\'àvia la llegeix contenta.', 'Grandma reads it happily.']]),
  ];

  // Hàbits de cada dia per ordenar en vinyetes (I4): rutines que l'infant viu a casa i a l'escola.
  // Cada història té un ordre clar (sense passos que es puguin fer indistintament abans o després).
  const routines = [
    S('teeth', 'Ens rentem les dents', 'Brushing our teeth', [['🪥', 'Agafem el raspall.', 'We take the toothbrush.'], ['🧴', 'Hi posem pasta de dents.', 'We put toothpaste on it.'], ['😁', 'Ens raspallem les dents.', 'We brush our teeth.'], ['🚰', 'Ens esbandim la boca.', 'We rinse our mouth.'], ['✨', 'Quines dents més netes!', 'Such clean teeth!']]),
    S('bed', 'Anem a dormir', 'Bedtime', [['🛁', 'Ens banyem.', 'We take a bath.'], ['👚', 'Ens posem el pijama.', 'We put on our pajamas.'], ['🛏️', 'Ens fiquem al llit.', 'We get into bed.'], ['📖', 'Ens expliquen un conte.', 'We listen to a story.'], ['😴', 'Ens adormim.', 'We fall asleep.']]),
    S('school', 'Ens llevem i anem a l\'escola', 'Getting up for school', [['⏰', 'Sona el despertador.', 'The alarm clock rings.'], ['🥱', 'Ens llevem del llit.', 'We get out of bed.'], ['🥣', 'Esmorzem.', 'We have breakfast.'], ['🎒', 'Agafem la motxilla.', 'We grab our backpack.'], ['🏫', 'Arribem a l\'escola.', 'We get to school.']]),
    S('swim', 'Anem a natació', 'Swimming lessons', [['🎒', 'Preparem la bossa.', 'We pack our bag.'], ['🩱', 'Ens posem el banyador.', 'We put on our swimsuit.'], ['🏊‍♀️', 'Nedem a la piscina.', 'We swim in the pool.'], ['🚿', 'Ens dutxem.', 'We take a shower.'], ['👕', 'Ens tornem a vestir.', 'We get dressed again.'], ['🏠', 'Tornem cap a casa.', 'We go back home.']]),
    S('bath', 'L\'hora del bany', 'Bath time', [['🚰', 'Omplim la banyera.', 'We fill the bathtub.'], ['🛁', 'Ens fiquem a l\'aigua.', 'We get into the water.'], ['🧼', 'Ens ensabonem.', 'We soap up.'], ['💦', 'Ens esbandim.', 'We rinse off.'], ['😊', 'Ja estem ben nets!', 'We are nice and clean!']]),
    S('park', 'Anem al parc', 'Going to the park', [['👟', 'Ens posem les sabates.', 'We put on our shoes.'], ['🚪', 'Sortim de casa.', 'We leave the house.'], ['🌳', 'Arribem al parc.', 'We get to the park.'], ['🛝', 'Baixem pel tobogan.', 'We go down the slide.'], ['🏠', 'Tornem a casa.', 'We go back home.']]),
    S('lunch', 'Dinem', 'Lunchtime', [['🍽️', 'Parem la taula.', 'We set the table.'], ['🍝', 'Mengem macarrons.', 'We eat pasta.'], ['🍏', 'De postres, una poma.', 'An apple for dessert.'], ['🧽', 'Rentem els plats.', 'We wash the dishes.']]),
    S('shop', 'Anem a comprar', 'Going shopping', [['📝', 'Fem la llista.', 'We make a list.'], ['🛒', 'Anem al mercat.', 'We go to the market.'], ['🍎', 'Triem la fruita.', 'We pick the fruit.'], ['🪙', 'Paguem.', 'We pay.'], ['🏠', 'Ho guardem a casa.', 'We put it away at home.']]),
    S('rain', 'Un dia de pluja', 'A rainy day', [['🌧️', 'Comença a ploure.', 'It starts to rain.'], ['☂️', 'Obrim el paraigua.', 'We open the umbrella.'], ['💦', 'Saltem als bassals.', 'We jump in puddles.'], ['🏠', 'Arribem a casa molls.', 'We get home all wet.']]),
    S('hands2', 'Ens rentem les mans', 'Washing our hands', [['🚰', 'Obrim l\'aixeta.', 'We turn on the tap.'], ['🧼', 'Agafem sabó.', 'We take some soap.'], ['👐', 'Ens freguem les mans.', 'We rub our hands.'], ['💧', 'Les esbandim.', 'We rinse them.'], ['🧻', 'Ens les eixuguem.', 'We dry them.']]),
  ];

  // Escenes per als trencaclosques: fons i elements (emoji) en posicions relatives (%).
  const scenes = [
    { bg: 'linear-gradient(#8fd3ff 60%, #7ed957 60%)', items: [['☀️', 82, 14, 64], ['🏠', 30, 48, 120], ['🌳', 74, 50, 110], ['🐶', 50, 78, 60], ['🌷', 12, 82, 44], ['☁️', 40, 12, 56]] },
    { bg: 'linear-gradient(#ffd6a5 55%, #4cc9f0 55%)', items: [['🌞', 18, 16, 64], ['⛵', 60, 48, 100], ['🐬', 26, 74, 70], ['🐠', 76, 80, 50], ['🏝️', 84, 40, 90], ['🦀', 50, 90, 40]] },
    { bg: 'linear-gradient(#1b1f4b 70%, #3a3f7a 70%)', items: [['🌙', 80, 16, 64], ['⭐', 20, 12, 36], ['🚀', 46, 44, 110], ['🪐', 18, 52, 80], ['👽', 76, 78, 64], ['✨', 60, 18, 40]] },
    { bg: 'linear-gradient(#c7f9cc 0%, #80ed99 100%)', items: [['🦁', 30, 40, 100], ['🦒', 76, 40, 120], ['🌴', 10, 30, 90], ['🐒', 56, 74, 70], ['🦜', 86, 14, 50], ['🐍', 20, 84, 50]] },
    { bg: 'linear-gradient(#fff1e6 0%, #ffd6e0 100%)', items: [['🎂', 50, 56, 120], ['🎈', 16, 26, 70], ['🎁', 82, 70, 70], ['🎉', 82, 18, 56], ['🧁', 18, 80, 56], ['⭐', 50, 14, 40]] },
    { bg: 'linear-gradient(#bde0fe 50%, #f1faee 50%)', items: [['⛄', 50, 58, 120], ['🌲', 14, 44, 100], ['🌲', 86, 50, 90], ['❄️', 30, 14, 40], ['❄️', 70, 20, 32], ['🦊', 80, 86, 50]] },
  ];

  // (v2.15.1) Dibuixos per als trencaclosques: un sol personatge o objecte que omple tot el dibuix (480×360),
  // amb parts ben diferents (ulls, boca, rodes...) i un fons que canvia de color d'un costat a l'altre,
  // perquè cada peça es pugui reconèixer i situar.
  const pictures = [
    { id: 'girl', bg: 'linear-gradient(135deg, #ffe29a 0%, #ffa8c5 50%, #a0c4ff 100%)', svg: '<ellipse cx="240" cy="190" rx="160" ry="170" fill="#7a4a2a"/><path d="M80 360 Q95 295 180 285 L300 285 Q385 295 400 360Z" fill="#4f9dff"/><path d="M205 285 L240 325 L275 285Z" fill="#fff"/><circle cx="240" cy="340" r="7" fill="#ffd23f"/><rect x="215" y="240" width="50" height="55" fill="#f2c29b"/><circle cx="118" cy="182" r="24" fill="#f5c9a6"/><circle cx="362" cy="182" r="24" fill="#f5c9a6"/><circle cx="114" cy="210" r="8" fill="#ffd23f"/><ellipse cx="240" cy="175" rx="122" ry="132" fill="#ffdcbc"/><path d="M116 160 Q120 38 240 36 Q360 38 364 160 Q330 92 250 100 Q180 88 116 160Z" fill="#7a4a2a"/><polygon points="345,58 300,30 300,86" fill="#ff4d8d"/><polygon points="345,58 390,30 390,86" fill="#ff4d8d"/><circle cx="345" cy="58" r="12" fill="#d6246e"/><path d="M168 138 Q195 122 222 136" stroke="#5a3418" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M258 136 Q285 122 312 138" stroke="#5a3418" stroke-width="7" fill="none" stroke-linecap="round"/><ellipse cx="195" cy="172" rx="22" ry="26" fill="#fff"/><circle cx="197" cy="176" r="13" fill="#3b2a1a"/><circle cx="202" cy="170" r="4" fill="#fff"/><ellipse cx="285" cy="172" rx="22" ry="26" fill="#fff"/><circle cx="283" cy="176" r="13" fill="#3b2a1a"/><circle cx="288" cy="170" r="4" fill="#fff"/><path d="M240 190 Q228 218 246 220" stroke="#d99a72" stroke-width="6" fill="none" stroke-linecap="round"/><circle cx="165" cy="218" r="20" fill="#ff8fab" opacity=".55"/><circle cx="315" cy="218" r="20" fill="#ff8fab" opacity=".55"/><circle cx="150" cy="205" r="3" fill="#c98a5e"/><circle cx="160" cy="196" r="3" fill="#c98a5e"/><circle cx="170" cy="207" r="3" fill="#c98a5e"/><path d="M195 242 Q240 290 285 242 Q240 262 195 242Z" fill="#e0455e"/><path d="M220 262 Q240 280 260 262 Q240 270 220 262Z" fill="#ff8fa3"/>' },
    { id: 'lion', bg: 'linear-gradient(160deg, #c7f9cc 0%, #fff3b0 55%, #ffd6a5 100%)', svg: '<circle cx="390" cy="190" r="48" fill="#ea580c"/><circle cx="379" cy="247" r="48" fill="#c2410c"/><circle cx="346" cy="296" r="48" fill="#ea580c"/><circle cx="297" cy="329" r="48" fill="#c2410c"/><circle cx="240" cy="340" r="48" fill="#ea580c"/><circle cx="183" cy="329" r="48" fill="#c2410c"/><circle cx="134" cy="296" r="48" fill="#ea580c"/><circle cx="101" cy="247" r="48" fill="#c2410c"/><circle cx="90" cy="190" r="48" fill="#ea580c"/><circle cx="101" cy="133" r="48" fill="#c2410c"/><circle cx="134" cy="84" r="48" fill="#ea580c"/><circle cx="183" cy="51" r="48" fill="#c2410c"/><circle cx="240" cy="40" r="48" fill="#ea580c"/><circle cx="297" cy="51" r="48" fill="#c2410c"/><circle cx="346" cy="84" r="48" fill="#ea580c"/><circle cx="379" cy="133" r="48" fill="#c2410c"/><circle cx="240" cy="190" r="150" fill="#ea580c"/><circle cx="150" cy="88" r="34" fill="#f59e0b"/><circle cx="150" cy="88" r="18" fill="#fcd34d"/><circle cx="330" cy="88" r="34" fill="#f59e0b"/><circle cx="330" cy="88" r="18" fill="#fcd34d"/><circle cx="240" cy="195" r="118" fill="#fbbf24"/><circle cx="110" cy="250" r="14" fill="#ff6fb5"/><circle cx="96" cy="262" r="14" fill="#ff6fb5"/><circle cx="124" cy="262" r="14" fill="#ff6fb5"/><circle cx="110" cy="276" r="14" fill="#ff6fb5"/><circle cx="110" cy="263" r="9" fill="#ffe14d"/><ellipse cx="195" cy="165" rx="20" ry="23" fill="#fff"/><circle cx="197" cy="168" r="12" fill="#3f2a14"/><ellipse cx="285" cy="165" rx="20" ry="23" fill="#fff"/><circle cx="283" cy="168" r="12" fill="#3f2a14"/><ellipse cx="240" cy="245" rx="72" ry="52" fill="#fde68a"/><path d="M212 212 L268 212 L240 244Z" fill="#7c2d12"/><path d="M240 244 L240 262 M240 262 Q220 282 200 266 M240 262 Q260 282 280 266" stroke="#7c2d12" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M175 245 L120 235 M175 258 L118 262 M305 245 L360 235 M305 258 L362 262" stroke="#7c2d12" stroke-width="4" stroke-linecap="round"/><circle cx="205" cy="250" r="3" fill="#7c2d12"/><circle cx="275" cy="250" r="3" fill="#7c2d12"/>' },
    { id: 'robot', bg: 'linear-gradient(135deg, #a0e7ff 0%, #cdb4ff 60%, #ffc8dd 100%)', svg: '<circle cx="58" cy="62" r="34" fill="none" stroke="#f59e0b" stroke-width="16" stroke-dasharray="11 7"/><circle cx="58" cy="62" r="14" fill="#f59e0b"/>' +
      '<rect x="26" y="146" width="58" height="30" rx="6" fill="#16a34a"/><rect x="84" y="154" width="8" height="14" fill="#16a34a"/><rect x="32" y="152" width="30" height="18" fill="#86efac"/>' +
      '<polygon points="430,20 400,70 422,70 408,110 452,56 428,56 446,20" fill="#facc15"/>' +
      '<line x1="240" y1="14" x2="240" y2="52" stroke="#475569" stroke-width="8"/><circle cx="240" cy="16" r="14" fill="#ef4444"/><rect x="108" y="88" width="26" height="46" rx="8" fill="#f97316"/><rect x="346" y="88" width="26" height="46" rx="8" fill="#22c55e"/><rect x="130" y="50" width="220" height="130" rx="26" fill="#94a3b8"/><circle cx="190" cy="108" r="28" fill="#fff"/><circle cx="190" cy="108" r="15" fill="#06b6d4"/><rect x="262" y="84" width="56" height="48" rx="10" fill="#fff"/><circle cx="290" cy="108" r="15" fill="#a855f7"/><rect x="185" y="145" width="110" height="24" rx="6" fill="#334155"/><path d="M207 145 V169 M229 145 V169 M251 145 V169 M273 145 V169" stroke="#cbd5e1" stroke-width="3"/><rect x="222" y="180" width="36" height="18" fill="#64748b"/><path d="M126 236 L52 292" stroke="#94a3b8" stroke-width="30" stroke-linecap="round"/><circle cx="46" cy="300" r="24" fill="#f97316"/><path d="M352 230 L420 180" stroke="#94a3b8" stroke-width="30" stroke-linecap="round"/><circle cx="428" cy="170" r="24" fill="#22c55e"/><rect x="120" y="196" width="240" height="164" rx="22" fill="#64748b"/><rect x="165" y="216" width="150" height="74" rx="12" fill="#0f172a"/><path d="M240 276 L212 248 A15 15 0 0 1 240 232 A15 15 0 0 1 268 248Z" fill="#f43f5e"/><circle cx="170" cy="325" r="15" fill="#ef4444"/><circle cx="212" cy="325" r="15" fill="#facc15"/><circle cx="254" cy="325" r="15" fill="#22c55e"/><circle cx="306" cy="322" r="20" fill="#e2e8f0"/><line x1="306" y1="322" x2="318" y2="310" stroke="#334155" stroke-width="5"/>' +
      '<path d="M392 340 L452 280" stroke="#64748b" stroke-width="14" stroke-linecap="round"/><circle cx="458" cy="274" r="18" fill="#64748b"/><rect x="452" y="256" width="12" height="18" fill="#cdb4ff" transform="rotate(45 458 265)"/>' },
    { id: 'house', bg: 'linear-gradient(180deg, #8fd3ff 0%, #d8f3ff 72%, #7ed957 72%, #57b33e 100%)', svg: '<circle cx="58" cy="52" r="34" fill="#ffd23f"/><path d="M58 4 V14 M58 90 V100 M10 52 H20 M96 52 H106 M24 18 L31 25 M85 79 L92 86 M92 18 L85 25 M31 79 L24 86" stroke="#ffb703" stroke-width="5" stroke-linecap="round"/><ellipse cx="420" cy="50" rx="44" ry="18" fill="#fff"/><ellipse cx="398" cy="40" rx="22" ry="18" fill="#fff"/><rect x="318" y="50" width="36" height="70" fill="#8d5524"/><circle cx="336" cy="36" r="12" fill="#e5e7eb"/><circle cx="350" cy="20" r="9" fill="#e5e7eb"/><path d="M20 140 Q32 128 44 140 Q56 128 68 140" stroke="#334155" stroke-width="4" fill="none"/><path d="M420 130 Q432 118 444 130 Q456 118 468 130" stroke="#334155" stroke-width="4" fill="none"/>' +
      '<polygon points="80,155 240,32 400,155" fill="#e63946"/><polygon points="215,90 265,90 240,70" fill="#ffd166"/><rect x="100" y="152" width="280" height="168" fill="#ffe8c2"/><rect x="122" y="180" width="64" height="58" fill="#a0d8ff" stroke="#fff" stroke-width="6"/><path d="M154 180 V238 M122 209 H186" stroke="#fff" stroke-width="5"/><circle cx="328" cy="210" r="32" fill="#a0d8ff" stroke="#fff" stroke-width="6"/><circle cx="328" cy="214" r="12" fill="#ff9f1c"/><polygon points="318,205 322,193 328,203" fill="#ff9f1c"/><polygon points="338,205 334,193 328,203" fill="#ff9f1c"/><rect x="210" y="225" width="60" height="95" rx="8" fill="#8d5524"/><circle cx="258" cy="275" r="5" fill="#ffd166"/><polygon points="200,360 280,360 270,320 210,320" fill="#d6c7a1"/><circle cx="60" cy="300" r="12" fill="#ff4d6d"/><circle cx="90" cy="318" r="12" fill="#ffd60a"/><circle cx="40" cy="330" r="12" fill="#9b5de5"/><path d="M60 312 V345 M90 330 V350 M40 342 V358" stroke="#2d6a4f" stroke-width="4"/><rect x="420" y="230" width="18" height="110" fill="#8d5524"/><circle cx="429" cy="215" r="44" fill="#2d9a3e"/><circle cx="415" cy="205" r="7" fill="#e63946"/><circle cx="440" cy="225" r="7" fill="#e63946"/>' },
    { id: 'car', bg: 'linear-gradient(180deg, #bde0fe 0%, #e7f4ff 62%, #6b7280 62%, #6b7280 82%, #9ca3af 82%)', svg: '<ellipse cx="90" cy="50" rx="50" ry="20" fill="#fff"/><ellipse cx="70" cy="40" rx="24" ry="18" fill="#fff"/><circle cx="190" cy="44" r="30" fill="#ffd23f"/><ellipse cx="305" cy="40" rx="18" ry="22" fill="#a855f7"/><path d="M305 62 Q300 75 308 88" stroke="#6b7280" stroke-width="2" fill="none"/><path d="M400 50 Q410 40 420 50 Q430 40 440 50" stroke="#334155" stroke-width="4" fill="none"/>' +
      '<rect x="44" y="110" width="14" height="70" fill="#8d5524"/><circle cx="51" cy="105" r="36" fill="#2d9a3e"/>' +
      '<rect x="452" y="110" width="8" height="70" fill="#475569"/><circle cx="456" cy="106" r="22" fill="#fff" stroke="#e11d48" stroke-width="7"/><path d="M446 106 H466" stroke="#1f2937" stroke-width="5"/><path d="M118 175 L170 88 L330 88 L392 175Z" fill="#dc2626"/><polygon points="140,170 182,104 248,104 248,170" fill="#bfe3ff"/><polygon points="262,104 322,104 366,170 262,170" fill="#bfe3ff"/><circle cx="215" cy="140" r="18" fill="#f2c29b"/><path d="M197 136 Q215 110 233 136Z" fill="#7a4a2a"/><rect x="36" y="168" width="410" height="104" rx="32" fill="#ef4444"/><rect x="36" y="186" width="16" height="30" rx="5" fill="#fb923c"/><circle cx="430" cy="198" r="16" fill="#fde047"/><polygon points="446,190 480,175 480,222 446,206" fill="#fef9c3" opacity=".8"/><path d="M255 172 V270" stroke="#b91c1c" stroke-width="4"/><rect x="215" y="196" width="28" height="8" rx="4" fill="#7f1d1d"/><rect x="270" y="196" width="28" height="8" rx="4" fill="#7f1d1d"/><circle cx="130" cy="272" r="46" fill="#1f2937"/><circle cx="130" cy="272" r="20" fill="#d1d5db"/><circle cx="350" cy="272" r="46" fill="#1f2937"/><circle cx="350" cy="272" r="20" fill="#d1d5db"/><path d="M20 340 H70 M150 340 H200 M280 340 H330 M410 340 H460" stroke="#fff" stroke-width="6"/>' },
    { id: 'cat', bg: 'linear-gradient(135deg, #ffd6e0 0%, #f4f1de 50%, #bee1e6 100%)', svg: '<polygon points="106,150 132,18 222,92" fill="#9ca3af"/><polygon points="124,128 138,52 190,96" fill="#fbcfe8"/><polygon points="258,92 348,18 374,150" fill="#9ca3af"/><polygon points="290,96 342,52 356,128" fill="#fbcfe8"/><polygon points="330,30 345,18 348,42" fill="#f4f1de"/><ellipse cx="240" cy="200" rx="152" ry="130" fill="#b0b7c3"/><path d="M220 80 V115 M240 74 V118 M260 80 V115" stroke="#6b7280" stroke-width="7" stroke-linecap="round"/><ellipse cx="178" cy="178" rx="52" ry="46" fill="#f59e0b" opacity=".75"/><ellipse cx="180" cy="182" rx="28" ry="32" fill="#84cc16"/><ellipse cx="180" cy="182" rx="7" ry="24" fill="#111"/><ellipse cx="300" cy="182" rx="28" ry="32" fill="#84cc16"/><ellipse cx="300" cy="182" rx="7" ry="24" fill="#111"/><path d="M226 228 L254 228 L240 246Z" fill="#f472b6"/><path d="M240 246 Q228 266 212 254 M240 246 Q252 266 268 254" stroke="#374151" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M190 240 L40 210 M190 252 L36 262 M290 240 L440 210 M290 252 L444 262" stroke="#374151" stroke-width="3.5" stroke-linecap="round"/>' +
      '<circle cx="52" cy="312" r="34" fill="#60a5fa"/><path d="M26 296 Q52 320 78 296 M22 318 Q52 340 82 318 M40 280 Q60 312 44 344" stroke="#dbeafe" stroke-width="4" fill="none"/><path d="M84 320 Q110 350 140 345" stroke="#60a5fa" stroke-width="4" fill="none"/>' +
      '<ellipse cx="420" cy="318" rx="34" ry="16" fill="#fb923c"/>' +
      '<ellipse cx="44" cy="128" rx="16" ry="20" fill="#f472b6"/><ellipse cx="72" cy="128" rx="16" ry="20" fill="#f472b6"/><ellipse cx="46" cy="152" rx="11" ry="13" fill="#c084fc"/><ellipse cx="70" cy="152" rx="11" ry="13" fill="#c084fc"/><rect x="55" y="118" width="6" height="44" rx="3" fill="#374151"/><polygon points="450,318 474,302 474,334" fill="#fb923c"/><circle cx="404" cy="314" r="4" fill="#1f2937"/><path d="M110 300 Q240 350 370 300 L376 320 Q240 372 104 320Z" fill="#ef4444"/><circle cx="240" cy="345" r="15" fill="#facc15"/><path d="M232 345 H248" stroke="#a16207" stroke-width="3"/>' },
  ];

  // Figures del tangram (coordenades en una quadrícula de 100×100).
  const tangram = [
    { id: 'house', ca: 'una casa', en: 'a house', slots: [{ shape: 'sq', x: 30, y: 50, s: 40, rot: 0, color: '#f97316' }, { shape: 'tri', x: 30, y: 30, s: 20, rot: 180, color: '#ef4444' }, { shape: 'tri', x: 50, y: 30, s: 20, rot: 270, color: '#dc2626' }] },
    { id: 'boat', ca: 'un vaixell', en: 'a boat', slots: [{ shape: 'rect', x: 26, y: 68, s: 24, rot: 0, color: '#92400e' }, { shape: 'tri', x: 40, y: 22, s: 40, rot: 270, color: '#3b82f6' }, { shape: 'tri', x: 20, y: 42, s: 20, rot: 180, color: '#60a5fa' }] },
    { id: 'tree', ca: 'un arbre', en: 'a tree', slots: [{ shape: 'tri', x: 20, y: 20, s: 30, rot: 180, color: '#16a34a' }, { shape: 'tri', x: 50, y: 20, s: 30, rot: 270, color: '#22c55e' }, { shape: 'sq', x: 40, y: 50, s: 20, rot: 0, color: '#92400e' }, { shape: 'sq', x: 40, y: 70, s: 20, rot: 0, color: '#78350f' }] },
    { id: 'castle', ca: 'un castell', en: 'a castle', slots: [{ shape: 'sq', x: 20, y: 50, s: 30, rot: 0, color: '#a855f7' }, { shape: 'sq', x: 50, y: 50, s: 30, rot: 0, color: '#9333ea' }, { shape: 'tri', x: 20, y: 35, s: 15, rot: 180, color: '#ef4444' }, { shape: 'tri', x: 35, y: 35, s: 15, rot: 270, color: '#dc2626' }, { shape: 'tri', x: 50, y: 35, s: 15, rot: 180, color: '#f97316' }, { shape: 'tri', x: 65, y: 35, s: 15, rot: 270, color: '#ea580c' }] },
    { id: 'rocket', ca: 'un coet', en: 'a rocket', slots: [{ shape: 'sq', x: 40, y: 40, s: 20, rot: 0, color: '#e5e7eb' }, { shape: 'sq', x: 40, y: 60, s: 20, rot: 0, color: '#d1d5db' }, { shape: 'tri', x: 40, y: 20, s: 10, rot: 180, color: '#ef4444' }, { shape: 'tri', x: 50, y: 20, s: 10, rot: 270, color: '#dc2626' }, { shape: 'tri', x: 30, y: 70, s: 10, rot: 90, color: '#3b82f6' }, { shape: 'tri', x: 60, y: 70, s: 10, rot: 0, color: '#2563eb' }] },
  ];
  // El nas del coet: dos triangles petits damunt d'una peça quadrada (corregim la posició vertical).
  tangram[4].slots[2].y = 30; tangram[4].slots[3].y = 30;

  // Formes amb color i mida per a sèries, classificacions i taules.
  const palette = [
    { id: 'red', hex: '#ef4444', ca: 'vermell', caf: 'vermella', en: 'red' }, { id: 'blue', hex: '#3b82f6', ca: 'blau', caf: 'blava', en: 'blue' },
    { id: 'yellow', hex: '#facc15', ca: 'groc', caf: 'groga', en: 'yellow' }, { id: 'green', hex: '#22c55e', ca: 'verd', caf: 'verda', en: 'green' },
    { id: 'purple', hex: '#a855f7', ca: 'lila', caf: 'lila', en: 'purple' }, { id: 'orange', hex: '#f97316', ca: 'taronja', caf: 'taronja', en: 'orange' },
  ];
  const coloredFruit = [
    { e: '🍎', c: 'red' }, { e: '🍓', c: 'red' }, { e: '🍒', c: 'red' }, { e: '🍌', c: 'yellow' }, { e: '🍋', c: 'yellow' }, { e: '🌽', c: 'yellow' },
    { e: '🥦', c: 'green' }, { e: '🥒', c: 'green' }, { e: '🍐', c: 'green' }, { e: '🍇', c: 'purple' }, { e: '🍆', c: 'purple' }, { e: '🍊', c: 'orange' }, { e: '🥕', c: 'orange' }, { e: '🫐', c: 'blue' },
  ];
  // Objectes per amagar en escenes i per a sèries.
  const hidden = ['🔑', '🍄', '🐞', '🎈', '⭐', '🍪', '🧦', '🐟', '🔔', '🎲', '🦋', '🍓', '🐌', '🪶', '💎', '🧲', '🎀', '🪙', '🐸', '🌰'];
  const seqObjs = ['🐶', '🐱', '🐰', '🐸', '🐵', '🐼', '🦊', '🐯', '🐮', '🐷', '🐔', '🐧', '🍎', '🍌', '🍓', '🚗', '🚀', '⚽', '⭐', '🌸', '🍄', '🎈'];

  OM.content.logic = { animals, homes, covers, objects, cats, relations, relate, causes, stories, routines, scenes, pictures, tangram, palette, coloredFruit, hidden, seqObjs };
})();
