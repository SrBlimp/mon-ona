/* Dades de les recompenses de la v2.13 (dades pures): criatures dels ous,
 * cartes col·leccionables (3r–6è) i icones dels premis pactats amb els pares. Els identificadors no s'han de canviar mai
 * (es desen al progrés). */
(function () {
  'use strict';
  const OM = window.OM;
  OM.content = OM.content || {};

  /* Criatures que surten dels ous (viuen a la casa). [icona, nom amb article, name with article, color de l'ou] */
  const CREATURES = [
    ['🐣', 'un pollet', 'a chick', '#ffe066'], ['🐰', 'un conill', 'a bunny', '#ffc9de'], ['🐢', 'una tortuga', 'a turtle', '#8ce99a'],
    ['🦔', 'un eriçó', 'a hedgehog', '#e0c097'], ['🐧', 'un pingüí', 'a penguin', '#a5d8ff'], ['🦊', 'una guineu', 'a fox', '#ffa94d'],
    ['🐼', 'un panda', 'a panda', '#e9ecef'], ['🐨', 'un coala', 'a koala', '#ced4da'], ['🦉', 'un mussol', 'an owl', '#d2b48c'],
    ['🦋', 'una papallona', 'a butterfly', '#d0bfff'], ['🐙', 'un pop', 'an octopus', '#ff8787'], ['🦕', 'un dinosaure', 'a dinosaur', '#69db7c'],
    ['🦄', 'un unicorn', 'a unicorn', '#fcc2d7'], ['🐲', 'un dragonet', 'a baby dragon', '#63e6be'], ['🦜', 'un lloro', 'a parrot', '#74c0fc'],
    ['🦦', 'una llúdriga', 'an otter', '#b197fc'],
  ].map(([icon, ca, en, egg], i) => ({ id: 'cr' + i, icon, ca, en, egg }));

  /* Cartes col·leccionables (cursos de 3r a 6è): una curiositat en català i en anglès. */
  const C = (id, icon, cat, ca, en, fca, fen) => ({ id, icon, cat, ca, en, fca, fen });
  const CARDS = [
    C('octopus', '🐙', 'animals', 'El pop', 'The octopus', 'Té tres cors i la sang blava.', 'It has three hearts and blue blood.'),
    C('hummingbird', '🐦', 'animals', 'El colibrí', 'The hummingbird', 'És l\'únic ocell que pot volar enrere.', 'It is the only bird that can fly backward.'),
    C('bluewhale', '🐋', 'animals', 'La balena blava', 'The blue whale', 'És l\'animal més gran que ha existit mai.', 'It is the largest animal that has ever lived.'),
    C('cheetah', '🐆', 'animals', 'El guepard', 'The cheetah', 'És l\'animal de terra més ràpid: pot córrer a uns 100 km/h.', 'It is the fastest land animal: it can run about 60 miles per hour.'),
    C('penguin', '🐧', 'animals', 'El pingüí emperador', 'The emperor penguin', 'El pare cova l\'ou damunt les potes durant l\'hivern de l\'Antàrtida.', 'The father keeps the egg warm on his feet during the Antarctic winter.'),
    C('polarbear', '🐻‍❄️', 'animals', 'L\'ós polar', 'The polar bear', 'Sota el pelatge blanc, té la pell negra.', 'Under its white fur, its skin is black.'),
    C('ant', '🐜', 'animals', 'La formiga', 'The ant', 'Pot aixecar molts cops el seu propi pes.', 'It can lift many times its own weight.'),
    C('giraffe', '🦒', 'animals', 'La girafa', 'The giraffe', 'Té set vèrtebres al coll, les mateixes que nosaltres.', 'It has seven bones in its neck, the same as we do.'),
    C('starfish', '⭐', 'animals', 'L\'estrella de mar', 'The sea star', 'Si perd un braç, li torna a créixer.', 'If it loses an arm, it can grow it back.'),
    C('bat', '🦇', 'animals', 'El ratpenat', 'The bat', 'És l\'únic mamífer que pot volar de debò.', 'It is the only mammal that can really fly.'),
    C('sun', '☀️', 'space', 'El Sol', 'The Sun', 'És una estrella. Hi cabrien més d\'un milió de Terres.', 'It is a star. More than a million Earths could fit inside it.'),
    C('moon', '🌙', 'space', 'La Lluna', 'The Moon', 'Dotze persones hi han caminat.', 'Twelve people have walked on it.'),
    C('jupiter', '🪐', 'space', 'Júpiter', 'Jupiter', 'És el planeta més gran del sistema solar.', 'It is the biggest planet in the solar system.'),
    C('saturn', '💫', 'space', 'Els anells de Saturn', 'Saturn\'s rings', 'Són fets de trossos de gel i de roca.', 'They are made of pieces of ice and rock.'),
    C('mars', '🔴', 'space', 'Mart', 'Mars', 'És vermell perquè el seu terra té òxid de ferro, com el rovell.', 'It is red because its ground has iron oxide, like rust.'),
    C('milkyway', '🌌', 'space', 'La Via Làctia', 'The Milky Way', 'La nostra galàxia té milers de milions d\'estrelles.', 'Our galaxy has billions of stars.'),
    C('wheel', '🛞', 'science', 'La roda', 'The wheel', 'Es va inventar fa uns 5.500 anys.', 'It was invented about 5,500 years ago.'),
    C('printing', '📜', 'science', 'La impremta', 'The printing press', 'Cap al 1450, Gutenberg en va fer una amb lletres mòbils.', 'Around 1450, Gutenberg built one with movable letters.'),
    C('water', '💧', 'science', 'L\'aigua', 'Water', 'Bull a 100 graus i es glaça a 0 graus.', 'It boils at 212 degrees Fahrenheit and freezes at 32.'),
    C('lightning', '⚡', 'science', 'El llamp', 'Lightning', 'És més calent que la superfície del Sol.', 'It is hotter than the surface of the Sun.'),
    C('rainbow', '🌈', 'science', 'L\'arc de Sant Martí', 'The rainbow', 'Surt quan la llum del sol travessa gotes d\'aigua i es separa en colors.', 'It appears when sunlight goes through water drops and splits into colors.'),
    C('heart', '❤️', 'science', 'El cor', 'The heart', 'Batega unes cent mil vegades cada dia.', 'It beats about one hundred thousand times a day.'),
    C('bones', '🦴', 'science', 'Els ossos', 'Bones', 'Una persona adulta en té 206.', 'A grown-up has 206 bones.'),
    C('sagrada', '⛪', 'places', 'La Sagrada Família', 'The Sagrada Família', 'Antoni Gaudí s\'hi va dedicar des del 1883 fins al final de la seva vida.', 'Antoni Gaudí worked on it from 1883 until the end of his life.'),
    C('montserrat', '⛰️', 'places', 'Montserrat', 'Montserrat', 'Les seves roques són de conglomerat: còdols i sorra enganxats.', 'Its rocks are conglomerate: pebbles and sand stuck together.'),
    C('ebre', '🦩', 'places', 'El delta de l\'Ebre', 'The Ebro Delta', 'Hi ha camps d\'arròs i moltes aus, com els flamencs.', 'It has rice fields and many birds, like flamingos.'),
    C('estats', '🏔️', 'places', 'La Pica d\'Estats', 'Pica d\'Estats', 'És el cim més alt de Catalunya: 3.143 metres.', 'It is the highest peak in Catalonia: 3,143 meters.'),
    C('everest', '🗻', 'places', 'L\'Everest', 'Mount Everest', 'És la muntanya més alta del món: 8.849 metres.', 'It is the highest mountain in the world: 8,849 meters.'),
    C('amazon', '🌳', 'places', 'L\'Amazònia', 'The Amazon', 'És la selva tropical més gran del món.', 'It is the largest rainforest in the world.'),
    C('sahara', '🏜️', 'places', 'El Sàhara', 'The Sahara', 'És el desert calent més gran del món.', 'It is the largest hot desert in the world.'),
    C('miro', '🎨', 'art', 'Joan Miró', 'Joan Miró', 'Pintava estrelles, llunes i ocells amb colors vius.', 'He painted stars, moons and birds in bright colors.'),
    C('mozart', '🎹', 'art', 'Mozart', 'Mozart', 'Ja componia música quan tenia cinc anys.', 'He was already writing music when he was five.'),
    C('castellers', '🤸', 'art', 'Els castellers', 'Human towers', 'Els castells són Patrimoni de la Humanitat des del 2010.', 'Human towers have been World Heritage since 2010.'),
  ];

  const GOAL_EMOJI = ['🎁', '🛝', '🍦', '🎬', '📚', '🧸', '🎨', '🚲', '🏊', '🍕', '🎡', '🌳', '🎮', '🍿'];

  OM.content.rewards = { SKY: OM.content.SKY /* constellations.js */, CREATURES, CARDS, GOAL_EMOJI };
})();
