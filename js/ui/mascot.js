/* En Marrac, el dragonet: mascota original personalitzable (color, barret i complement).
 * v2.12: creix amb els nivells (OM.rewards.STAGES): més petit al principi, cresta, ales grans, banyes d'or i aura llegendària. */
(function () {
  'use strict';
  const OM = window.OM;
  const U = OM.util;

  const COLORS = {
    'color-green': ['#3ccf91', '#22a86f'], 'color-blue': ['#4aa3ff', '#2a7de0'], 'color-purple': ['#9b6bff', '#7446e0'],
    'color-pink': ['#ff86bd', '#e45c9a'], 'color-orange': ['#ffa24a', '#e57b1c'], 'color-yellow': ['#ffd447', '#e0ad12'],
    'color-red': ['#ff6464', '#d93c3c'], 'color-teal': ['#2fd1c6', '#159d94'], 'color-rainbow': ['url(#rb)', '#7446e0'],
    // v2.12
    'color-gold': ['url(#gd)', '#c99a17'], 'color-galaxy': ['url(#gx)', '#3b2fa8'], 'color-snow': ['#f4f8ff', '#9fb4d6'],
  };

  const HATS = {
    'hat-crown': '<g transform="translate(100 38)"><polygon points="-30,10 -30,-18 -15,-4 0,-26 15,-4 30,-18 30,10" fill="#ffd23f" stroke="#c99a17" stroke-width="3" stroke-linejoin="round"/><circle cx="0" cy="-2" r="5" fill="#ff5d8f"/><circle cx="-18" cy="2" r="3.5" fill="#4aa3ff"/><circle cx="18" cy="2" r="3.5" fill="#3ccf91"/></g>',
    'hat-party': '<g transform="translate(100 34)"><polygon points="0,-44 -24,10 24,10" fill="#ff7fb6" stroke="#d94f8c" stroke-width="3" stroke-linejoin="round"/><path d="M-16,-8 L14,-14 M-20,2 L20,-4" stroke="#ffe066" stroke-width="5"/><circle cx="0" cy="-46" r="7" fill="#ffd23f"/></g>',
    'hat-cap': '<g transform="translate(100 40)"><path d="M-34,6 C-34,-30 34,-30 34,6 Z" fill="#ff5d5d" stroke="#c93c3c" stroke-width="3"/><path d="M24,4 L62,10 L60,16 L22,12 Z" fill="#c93c3c"/><circle cx="0" cy="-22" r="4" fill="#fff"/></g>',
    'hat-flower': '<g transform="translate(100 34)">' + [-30, -15, 0, 15, 30].map((x, i) => '<g transform="translate(' + x + ' ' + (Math.abs(x) / 4) + ')">' + [0, 72, 144, 216, 288].map((a) => '<ellipse cx="0" cy="-7" rx="5" ry="7" fill="' + ['#ff86bd', '#ffd447', '#9b6bff', '#4aa3ff', '#ff9f43'][i] + '" transform="rotate(' + a + ')"/>').join('') + '<circle r="4" fill="#fff6c2"/></g>').join('') + '</g>',
    'hat-wizard': '<g transform="translate(100 36)"><path d="M-36,10 Q0,0 36,10 L4,-54 Z" fill="#5b4bdb" stroke="#3b2fa8" stroke-width="3" stroke-linejoin="round"/><text x="-6" y="-8" font-size="16" fill="#ffe066">★</text><text x="-14" y="6" font-size="10" fill="#ffe066">✦</text><ellipse cx="0" cy="10" rx="40" ry="7" fill="#3b2fa8"/></g>',
    'hat-bow': '<g transform="translate(130 36)"><path d="M0,0 L-20,-14 L-20,14 Z M0,0 L20,-14 L20,14 Z" fill="#ff5d8f" stroke="#c93c6c" stroke-width="3" stroke-linejoin="round"/><circle r="6" fill="#ff86ad"/></g>',
    'hat-top': '<g transform="translate(100 34)"><rect x="-22" y="-40" width="44" height="44" rx="4" fill="#2b2b3a"/><rect x="-22" y="-12" width="44" height="8" fill="#ff5d5d"/><ellipse cx="0" cy="4" rx="38" ry="7" fill="#2b2b3a"/></g>',
    'hat-headphones': '<g transform="translate(100 70)"><path d="M-58,0 C-58,-62 58,-62 58,0" fill="none" stroke="#33334a" stroke-width="9"/><rect x="-68" y="-8" width="20" height="30" rx="8" fill="#4aa3ff"/><rect x="48" y="-8" width="20" height="30" rx="8" fill="#4aa3ff"/></g>',
    'hat-astro': '<g transform="translate(100 92)"><circle r="78" fill="rgba(200,230,255,.35)" stroke="#dfe8f5" stroke-width="7"/><path d="M-50,-40 Q-40,-60 -18,-66" stroke="#fff" stroke-width="7" fill="none" stroke-linecap="round" opacity=".8"/></g>',
  };
  // v2.12: barrets nous (de nivell i de temporada).
  Object.assign(HATS, {
    'hat-santa': '<g transform="translate(100 36)"><path d="M-34,8 Q-10,-50 30,-30 Q44,-22 40,-2 Z" fill="#e53935" stroke="#b71c1c" stroke-width="3" stroke-linejoin="round"/><circle cx="40" cy="0" r="9" fill="#fff"/><rect x="-38" y="2" width="76" height="13" rx="6.5" fill="#fff"/></g>',
    'hat-pirate': '<g transform="translate(100 36)"><path d="M-44,8 Q-36,-30 0,-34 Q36,-30 44,8 Q0,-4 -44,8 Z" fill="#2b2b3a" stroke="#111" stroke-width="3" stroke-linejoin="round"/><circle cx="0" cy="-14" r="8" fill="#fff"/><circle cx="-3" cy="-15" r="2" fill="#2b2b3a"/><circle cx="3" cy="-15" r="2" fill="#2b2b3a"/><path d="M-30,4 Q0,-6 30,4" stroke="#ffd23f" stroke-width="3" fill="none"/></g>',
    'hat-chef': '<g transform="translate(100 34)"><rect x="-24" y="-8" width="48" height="16" rx="3" fill="#fff" stroke="#cfd6e4" stroke-width="3"/><circle cx="-16" cy="-20" r="15" fill="#fff" stroke="#cfd6e4" stroke-width="3"/><circle cx="16" cy="-20" r="15" fill="#fff" stroke="#cfd6e4" stroke-width="3"/><circle cx="0" cy="-30" r="17" fill="#fff" stroke="#cfd6e4" stroke-width="3"/><rect x="-21" y="-14" width="42" height="12" fill="#fff"/></g>',
    'hat-grad': '<g transform="translate(100 34)"><path d="M-22,-4 L-22,10 Q0,18 22,10 L22,-4 Z" fill="#2b2b3a"/><polygon points="0,-22 -46,-6 0,8 46,-6" fill="#3a3a55" stroke="#111" stroke-width="2" stroke-linejoin="round"/><path d="M30,-4 L34,22" stroke="#ffd23f" stroke-width="3"/><circle cx="34" cy="24" r="5" fill="#ffd23f"/></g>',
    'hat-sun': '<g transform="translate(100 38)"><ellipse cx="0" cy="6" rx="56" ry="11" fill="#f6d77a" stroke="#c99a17" stroke-width="3"/><path d="M-26,6 Q-26,-30 0,-30 Q26,-30 26,6 Z" fill="#f6d77a" stroke="#c99a17" stroke-width="3"/><path d="M-26,-2 Q0,4 26,-2" stroke="#ff5d8f" stroke-width="6" fill="none"/></g>',
  });
  const ACCS = {
    'acc-scarf': '<g><path d="M62,128 Q100,146 138,128 L136,142 Q100,160 64,142 Z" fill="#ff5d5d"/><path d="M118,138 L126,176 L110,176 L106,142 Z" fill="#e04848"/><path d="M70,134 L130,134" stroke="#fff" stroke-width="3" stroke-dasharray="6 6"/></g>',
    'acc-glasses': '<g fill="rgba(255,255,255,.25)" stroke="#2b2b3a" stroke-width="5"><circle cx="78" cy="88" r="17"/><circle cx="122" cy="88" r="17"/><path d="M95,88 L105,88" fill="none"/></g>',
    'acc-bowtie': '<g transform="translate(100 134)"><path d="M0,0 L-18,-11 L-18,11 Z M0,0 L18,-11 L18,11 Z" fill="#4aa3ff" stroke="#2a7de0" stroke-width="3" stroke-linejoin="round"/><circle r="5" fill="#2a7de0"/></g>',
    'acc-necklace': '<g>' + [0, 1, 2, 3, 4, 5, 6].map((i) => '<circle cx="' + (70 + i * 10) + '" cy="' + (132 + Math.sin(i / 6 * Math.PI) * 10) + '" r="5" fill="' + ['#ff86bd', '#ffd447', '#9b6bff', '#4aa3ff', '#3ccf91', '#ff9f43', '#ff5d5d'][i] + '"/>').join('') + '</g>',
    'acc-wand': '<g transform="translate(160 150) rotate(-25)"><rect x="-3" y="-4" width="6" height="44" rx="3" fill="#8b5a2b"/><text x="-15" y="-2" font-size="30" fill="#ffd23f">★</text></g>',
    'acc-cape': '<path d="M58,118 Q30,170 46,198 L154,198 Q170,170 142,118 Z" fill="#9b6bff" opacity=".85"/>',
    'acc-rose': '<g transform="translate(150 150) rotate(20)"><path d="M0,0 L0,46" stroke="#2e9d4f" stroke-width="5"/><path d="M0,22 Q14,14 18,24 Q8,30 0,26" fill="#3ccf91"/><circle cx="0" cy="-4" r="13" fill="#e53950"/><path d="M-7,-6 Q0,-16 7,-6 Q0,2 -7,-6" fill="#ff7a8c"/></g>',
    'acc-mask': '<g><path d="M56,76 Q78,64 100,78 Q122,64 144,76 Q146,100 124,100 Q108,100 100,90 Q92,100 76,100 Q54,100 56,76 Z" fill="#9b6bff" stroke="#5b3fbf" stroke-width="3"/><ellipse cx="78" cy="84" rx="10" ry="8" fill="#2b1d33"/><ellipse cx="122" cy="84" rx="10" ry="8" fill="#2b1d33"/><circle cx="81" cy="81" r="3" fill="#fff"/><circle cx="125" cy="81" r="3" fill="#fff"/><text x="94" y="72" font-size="14" fill="#ffd23f">★</text></g>',
    'acc-guitar': '<g transform="translate(152 160) rotate(-30)"><rect x="-3" y="-52" width="6" height="40" fill="#8b5a2b"/><ellipse cx="0" cy="0" rx="17" ry="20" fill="#ff9f43" stroke="#c96a12" stroke-width="3"/><circle cx="0" cy="-2" r="5" fill="#5a3a1a"/><rect x="-6" y="-58" width="12" height="9" rx="2" fill="#5a3a1a"/></g>',
    'acc-balloon': '<g><path d="M162,150 Q170,110 172,60" stroke="#888" stroke-width="2" fill="none"/><ellipse cx="174" cy="38" rx="20" ry="24" fill="#ff5d8f"/><ellipse cx="167" cy="30" rx="5" ry="8" fill="#fff" opacity=".5"/><polygon points="170,62 178,62 174,56" fill="#ff5d8f"/></g>',
    'acc-paperina': '<g transform="translate(152 158) rotate(15)"><polygon points="-16,-14 16,-14 0,30" fill="#f2e0b6" stroke="#b08b4a" stroke-width="3" stroke-linejoin="round"/><circle cx="-7" cy="-16" r="6" fill="#7a4a24"/><circle cx="5" cy="-18" r="6" fill="#8b5a2b"/><circle cx="0" cy="-10" r="5" fill="#6b3d1c"/></g>',
    'acc-medal': '<g transform="translate(100 150)"><path d="M-8,-22 L0,-4 L8,-22" stroke="#4aa3ff" stroke-width="6" fill="none"/><circle r="12" fill="#ffd23f" stroke="#c99a17" stroke-width="3"/><text x="-5" y="5" font-size="13" fill="#c99a17">1</text></g>',
  };

  const c2Of = (pet) => (COLORS[pet.color] || COLORS['color-green'])[1];

  /** Retorna l'SVG de la mascota. opts.stage (0–4) força l'etapa de creixement (si no, la del nivell). mood: happy | talk | think | cheer | sad-soft */
  function svg(opts) {
    opts = opts || {};
    const pet = opts.pet || (OM.store.state ? OM.store.state.inventory.pet : { color: 'color-green' });
    const stage = opts.stage != null ? opts.stage : (OM.rewards && OM.store.state ? OM.rewards.stage() : 2);
    const k = [0.8, 0.9, 1, 1, 1][stage] || 1;
    const wingT = stage >= 2 ? ' transform="translate(XX 120) scale(1.22) translate(-XX -120)"' : '';
    const crest = stage >= 1 ? '<g class="m-crest" fill="' + c2Of(pet) + '"><polygon points="84,44 89,22 97,40"/><polygon points="94,40 100,14 106,40"/><polygon points="103,40 111,22 116,44"/></g>' : '';
    const horns = stage >= 3
      ? '<polygon points="66,42 50,0 84,32" fill="#ffd447" stroke="#d89a00" stroke-width="3" stroke-linejoin="round"/><polygon points="134,42 150,0 116,32" fill="#ffd447" stroke="#d89a00" stroke-width="3" stroke-linejoin="round"/>'
      : '<polygon points="66,40 58,12 82,32" fill="#ffd447" stroke="#e0ad12" stroke-width="3" stroke-linejoin="round"/><polygon points="134,40 142,12 118,32" fill="#ffd447" stroke="#e0ad12" stroke-width="3" stroke-linejoin="round"/>';
    const spots = stage >= 3 ? '<circle cx="36" cy="82" r="4" fill="#fff6a8"/><circle cx="46" cy="98" r="3" fill="#fff6a8"/><circle cx="164" cy="82" r="4" fill="#fff6a8"/><circle cx="154" cy="98" r="3" fill="#fff6a8"/>' : '';
    const tailSpikes = stage >= 2 ? '<polygon points="160,168 166,156 170,170" fill="#ffd447"/><polygon points="174,160 182,150 182,166" fill="#ffd447"/>' : '';
    const aura = stage >= 4 ? '<circle class="m-aura" cx="100" cy="118" r="96" fill="url(#aura)"/>' : '';
    const sparks = stage >= 4 ? '<g class="m-sparks" fill="#ffc400"><text x="8" y="40" font-size="22">✦</text><text x="176" y="58" font-size="18">✦</text><text x="18" y="176" font-size="16">✦</text><text x="182" y="190" font-size="20">✦</text></g>' : '';
    const [c1, c2] = COLORS[pet.color] || COLORS['color-green'];
    const mood = opts.mood || 'happy';
    const mouth = mood === 'think' ? '<path d="M90,112 Q100,108 110,112" stroke="#3a2340" stroke-width="4" fill="none" stroke-linecap="round"/>'
      : mood === 'soft' ? '<path d="M88,114 Q100,108 112,114" stroke="#3a2340" stroke-width="4" fill="none" stroke-linecap="round"/>'
      : '<path class="m-mouth" d="M84,106 Q100,124 116,106 Z" fill="#7a2840"/><path d="M92,114 Q100,120 108,114" fill="#ff8fab"/>';
    const accBack = pet.acc === 'acc-cape' ? ACCS['acc-cape'] : '';
    const accFront = pet.acc && pet.acc !== 'acc-cape' ? (ACCS[pet.acc] || '') : '';
    return '<svg class="mascot-svg mood-' + mood + ' stage-' + stage + '" viewBox="0 -24 200 234" aria-hidden="true">' +
      '<defs><linearGradient id="rb" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff6b6b"/><stop offset=".35" stop-color="#ffd447"/><stop offset=".65" stop-color="#3ccf91"/><stop offset="1" stop-color="#4aa3ff"/></linearGradient>' +
      '<radialGradient id="shine" cx=".35" cy=".3" r=".7"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>' +
      '<linearGradient id="gd" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff1a8"/><stop offset=".5" stop-color="#ffd23f"/><stop offset="1" stop-color="#e0a800"/></linearGradient>' +
      '<linearGradient id="gx" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2a1f7a"/><stop offset=".5" stop-color="#6b4bdb"/><stop offset="1" stop-color="#d36bff"/></linearGradient>' +
      '<radialGradient id="aura"><stop offset=".55" stop-color="#ffe680" stop-opacity=".7"/><stop offset="1" stop-color="#ffe680" stop-opacity="0"/></radialGradient></defs>' +
      aura + sparks + '<g class="m-grow"' + (k !== 1 ? ' transform="translate(100 202) scale(' + k + ') translate(-100 -202)"' : '') + '>' +
      '<ellipse cx="100" cy="202" rx="52" ry="7" fill="rgba(0,0,0,.15)"/>' + accBack +
      '<g class="m-tail"><path d="M140,170 Q182,168 186,138 Q192,150 184,162 Q176,184 140,182 Z" fill="' + c1 + '" stroke="' + c2 + '" stroke-width="3"/><polygon points="184,136 196,128 190,146" fill="#ffd447"/>' + tailSpikes + '</g>' +
      '<g class="m-wing l"><path d="M56,120 Q14,96 22,64 Q38,86 60,92 Z" fill="#ffd9f0" stroke="' + c2 + '" stroke-width="3" stroke-linejoin="round"' + wingT.replace(/XX/g, '56') + '/>' + (spots ? spots.split('/>').slice(0, 2).join('/>') + '/>' : '') + '</g>' +
      '<g class="m-wing r"><path d="M144,120 Q186,96 178,64 Q162,86 140,92 Z" fill="#ffd9f0" stroke="' + c2 + '" stroke-width="3" stroke-linejoin="round"' + wingT.replace(/XX/g, '144') + '/>' + (spots ? spots.split('/>').slice(2, 4).join('/>') + '/>' : '') + '</g>' +
      '<g class="m-body">' +
      '<ellipse cx="100" cy="150" rx="50" ry="46" fill="' + c1 + '" stroke="' + c2 + '" stroke-width="3"/>' +
      '<ellipse cx="100" cy="160" rx="30" ry="30" fill="#fff4c9"/>' +
      '<path d="M84,150 Q100,154 116,150 M84,162 Q100,166 116,162 M86,174 Q100,178 114,174" stroke="#f0d98a" stroke-width="3" fill="none"/>' +
      '<ellipse cx="72" cy="192" rx="14" ry="9" fill="' + c1 + '" stroke="' + c2 + '" stroke-width="3"/><ellipse cx="128" cy="192" rx="14" ry="9" fill="' + c1 + '" stroke="' + c2 + '" stroke-width="3"/>' +
      '<g class="m-head">' + crest + horns +
      '<ellipse cx="100" cy="86" rx="58" ry="50" fill="' + c1 + '" stroke="' + c2 + '" stroke-width="3"/>' +
      '<ellipse cx="100" cy="86" rx="58" ry="50" fill="url(#shine)"/>' +
      '<g class="m-eyes"><ellipse cx="78" cy="84" rx="11" ry="13" fill="#2b1d33"/><ellipse cx="122" cy="84" rx="11" ry="13" fill="#2b1d33"/>' +
      '<circle cx="82" cy="79" r="4.5" fill="#fff"/><circle cx="126" cy="79" r="4.5" fill="#fff"/><circle cx="75" cy="89" r="2" fill="#fff"/><circle cx="119" cy="89" r="2" fill="#fff"/></g>' +
      '<ellipse cx="62" cy="104" rx="9" ry="6" fill="#ff9ab8" opacity=".7"/><ellipse cx="138" cy="104" rx="9" ry="6" fill="#ff9ab8" opacity=".7"/>' +
      '<circle cx="94" cy="98" r="2" fill="' + c2 + '"/><circle cx="106" cy="98" r="2" fill="' + c2 + '"/>' +
      mouth + '</g>' + accFront + '</g>' +
      (pet.hat ? '<g class="m-hat">' + (HATS[pet.hat] || '') + '</g>' : '') +
      '</g></svg>';
  }

  /* Elogis (v2.26). «{nena|nen}» tria la forma segons el perfil. Curts: se senten després de cada encert i no han de frenar el joc. */
  const PRAISE_CA = ['Molt bé, {n}!', 'Ho has aconseguit!', 'Fantàstic, {n}!', 'Genial!', 'Bravo, {n}!', 'Que bé ho fas!', 'Increïble!', 'Perfecte!', 'Molt ben fet!',
    'Magnífic!', 'Espectacular!', 'Així es fa, {n}!', 'Visca, {n}!', 'Ho has clavat!', 'Quina bona feina!', 'Ho fas de meravella!', 'Quin talent, {n}!', 'Ets una passada, {n}!',
    'Cada dia en saps més!', 'Que bé que ho has pensat!', 'Quin cap més despert!', 'Ja ho tens!', 'Xoca-la, {n}!', 'Quin equip que fem!',
    'Ets {una gran exploradora|un gran explorador}!', 'Ets {una gran investigadora|un gran investigador}!', 'Ets {una gran inventora|un gran inventor}!', 'Ets {una gran aventurera|un gran aventurer}!',
    'Ets {una campiona|un campió}!', 'Ets {una heroïna|un heroi}!', 'Ets un crac, {n}!', 'Que {llesta|llest} que ets!'];
  const PRAISE_EN = ['Great job, {n}!', 'Awesome!', 'You did it!', 'Excellent!', 'Super!', 'Well done, {n}!', 'Fantastic!', 'Way to go!',
    'Amazing!', 'Wonderful!', 'Brilliant!', 'You nailed it!', 'Good thinking!', 'Nice work, {n}!', 'You rock, {n}!', 'High five, {n}!', 'You got it!', 'You learn more every day!', 'We make a great team!',
    'You\'re a great explorer!', 'You\'re a great inventor!', 'You\'re a great investigator!', 'You\'re a champion!', 'You\'re a hero, {n}!'];
  /** Elogis propis de cada món: [català, anglès]. */
  const PRAISE_AREA = {
    read: [['Ets {una gran lectora|un gran lector}!', 'Les lletres són amigues teves!'], ['You\'re a great reader!', 'Letters are your friends!']],
    math: [['Els números són amics teus!', 'Quin cap per als números!'], ['Numbers are your friends!', 'You\'re a math star!']],
    en: [['Quin bon anglès!', 'Que bé que entens l\'anglès!'], ['Your English is great!', 'You\'re an English star!']],
    logic: [['Ets {una gran detectiva|un gran detectiu}!', 'Cap misteri se\'t resisteix!'], ['You\'re a great detective!', 'No mystery can stop you!']],
    feel: [['Quin cor més gran que tens!', 'Que bé que entens els altres!'], ['You have a big heart!', 'You understand others so well!']],
    sci: [['Ets {una gran científica|un gran científic}!', 'Que bé que observes!'], ['You\'re a great scientist!', 'You notice everything!']],
    soc: [['Que bé que coneixes el món!', 'Ets {una gran viatgera|un gran viatger}!'], ['You know the world so well!', 'You\'re a great traveler!']],
    art: [['Ets {una|un} gran artista!', 'Quin ull d\'artista!'], ['You\'re a great artist!', 'You have an artist\'s eye!']],
    robot: [['Ets {una gran programadora|un gran programador}!', 'Penses com {una enginyera|un enginyer}!'], ['You\'re a great programmer!', 'You think like an engineer!']],
    abac: [['Ets {una mestra|un mestre} de l\'àbac!', 'Com domines l\'àbac!'], ['You\'re an abacus master!', 'You rock at the abacus!']],
  };
  const ENCOURAGE = ['Gairebé! Torna-ho a provar.', 'Pensa-hi una mica més, {n}.', 'Ups! Prova una altra vegada.', 'No passa res, tornem-hi!', 'Quasi, quasi! Una altra vegada.', 'Tu pots, {n}!'];
  const ENCOURAGE_EN = ['Almost! Try again.', 'Think a little more, {n}.', 'Oops! Try one more time.', 'That\'s okay, let\'s try again!', 'So close! One more time.', 'You can do it, {n}!'];
  const fill = (s) => s.replace(/\{([^{}|]*)\|([^{}|]*)\}/g, (_, fem, masc) => OM.G(fem, masc)).replace('{n}', () => OM.store.name);
  /** Una frase a l'atzar que no hagi sortit entre les últimes 12. */
  const recent = [];
  const pickNew = (list) => { const t = U.pick(list.filter((x) => !recent.includes(x))); recent.push(t); if (recent.length > 12) recent.shift(); return t; };

  const mascot = {
    COLORS, HATS, ACCS, svg,
    el: null, bubble: null, _hideT: null,
    mount(dock) {
      this.dock = dock;
      dock.innerHTML = '<div class="mascot" id="mascot" role="button" tabindex="0" aria-label="' + U.esc(OM.PetArt()) + ': torna a dir la instrucció">' + svg() + '</div><div class="bubble" id="bubble" aria-live="polite"></div>';
      this.el = dock.querySelector('.mascot');
      this.bubble = dock.querySelector('.bubble');
      this.el.addEventListener('click', () => { OM.ui.repeat(); this.mood('cheer', 900); });
      OM.bus.on('speech:start', (d) => this.show(d.text, d.lang, d.missing));
      OM.bus.on('speech:end', () => { this.el.classList.remove('talking'); this._hideT = setTimeout(() => this.bubble.classList.remove('on'), 3500); });
      OM.bus.on('state', () => this.refresh());
    },
    refresh() { if (this.el) { const m = (this.el.querySelector('svg').className.baseVal.match(/mood-(\w+)/) || [])[1]; this.el.innerHTML = svg({ mood: m || 'happy' }); } },
    show(text, lang, missing) {
      if (!this.bubble) return;
      clearTimeout(this._hideT);
      this.bubble.innerHTML = '<span class="' + (lang === 'en' ? 'en' : '') + '">' + U.esc(text) + '</span>' + (missing ? '<small class="novoice">🔇</small>' : '');
      this.bubble.classList.add('on');
      this.el.classList.add('talking');
    },
    mood(m, ms) {
      if (!this.el) return;
      this.el.innerHTML = svg({ mood: m });
      this.el.classList.remove('jump'); void this.el.offsetWidth;
      if (m === 'cheer') this.el.classList.add('jump');
      clearTimeout(this._moodT);
      if (ms) this._moodT = setTimeout(() => { this.el.innerHTML = svg({ mood: 'happy' }); this.el.classList.remove('jump'); }, ms);
    },
    /** v2.13: el drac balla una estona (celebracions). */
    dance(ms) {
      if (!this.el) return;
      this.mood('cheer', ms || 2400);
      this.el.classList.remove('dance'); void this.el.offsetWidth; this.el.classList.add('dance');
      clearTimeout(this._danceT); this._danceT = setTimeout(() => this.el.classList.remove('dance'), ms || 2400);
    },
    /** Elogi després d'un encert. `area` (opcional): també poden sortir els del seu món. `short`: només els curts, si després se n'explica la resposta. */
    praise(english, area, short) {
      english = english || OM.isEn();
      const own = PRAISE_AREA[area];
      const all = (english ? PRAISE_EN : PRAISE_CA).concat(own ? own[english ? 1 : 0] : []).map(fill);
      return { text: pickNew(short ? all.filter((t) => t.length <= 22) : all), lang: english ? 'en' : 'ca' };
    },
    encourage() { const e = OM.isEn(); return { text: fill(U.pick(e ? ENCOURAGE_EN : ENCOURAGE)), lang: e ? 'en' : 'ca' }; },
  };

  OM.mascot = mascot;
})();
