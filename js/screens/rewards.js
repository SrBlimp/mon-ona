/* Botiga virtual (sense diners reals), personalització de la mascota, casa decorable i trofeus. */
(function () {
  'use strict';
  const OM = window.OM;
  const U = OM.util;

  const I = (id, type, name, price, icon) => ({ id, type, name, price, icon });
  const CATALOG = [
    I('color-green', 'color', 'Verd', 0), I('color-blue', 'color', 'Blau', 15), I('color-purple', 'color', 'Lila', 15), I('color-pink', 'color', 'Rosa', 15),
    I('color-orange', 'color', 'Taronja', 20), I('color-yellow', 'color', 'Groc', 20), I('color-red', 'color', 'Vermell', 20), I('color-teal', 'color', 'Turquesa', 40), I('color-rainbow', 'color', 'Arc de Sant Martí', 200),
    I('hat-party', 'hat', 'Barret de festa', 20), I('hat-cap', 'hat', 'Gorra', 40), I('hat-bow', 'hat', 'Llaç', 20), I('hat-flower', 'hat', 'Corona de flors', 55),
    I('hat-crown', 'hat', 'Corona', 100), I('hat-wizard', 'hat', 'Barret de mag', 90), I('hat-top', 'hat', 'Barret de copa', 80), I('hat-headphones', 'hat', 'Auriculars', 80), I('hat-astro', 'hat', 'Casc d\'astronauta', 175),
    I('acc-scarf', 'acc', 'Bufanda', 20), I('acc-glasses', 'acc', 'Ulleres', 40), I('acc-bowtie', 'acc', 'Corbatí', 20), I('acc-necklace', 'acc', 'Collaret', 45),
    I('acc-wand', 'acc', 'Vareta màgica', 80), I('acc-cape', 'acc', 'Capa de superheroïna', 100), I('acc-medal', 'acc', 'Medalla d\'or', 120),
    I('wall-sky', 'wall', 'Cel blau', 0), I('wall-pink', 'wall', 'Rosa', 15), I('wall-mint', 'wall', 'Menta', 15), I('wall-lemon', 'wall', 'Llimona', 15), I('wall-stars', 'wall', 'Estrelles', 80), I('wall-stripes', 'wall', 'Ratlles', 45), I('wall-night', 'wall', 'Nit', 55),
    I('floor-wood', 'floor', 'Fusta', 0), I('floor-grass', 'floor', 'Gespa', 20), I('floor-tiles', 'floor', 'Rajoles', 20), I('floor-carpet', 'floor', 'Catifa', 40),
  ];
  const FURN = [['🛋️', 'Sofà', 45], ['🛏️', 'Llit', 45], ['🪑', 'Cadira', 15], ['🪴', 'Planta', 15], ['🧸', 'Ós de peluix', 20], ['🖼️', 'Quadre', 20], ['📚', 'Llibres', 15],
    ['💡', 'Làmpada', 15], ['🎹', 'Piano', 90], ['🐠', 'Peixet', 45], ['🌈', 'Arc de Sant Martí', 55], ['⏰', 'Rellotge', 15], ['🚀', 'Coet de joguina', 80], ['🦄', 'Unicorn', 100],
    ['🎈', 'Globus', 10], ['🪁', 'Estel', 20], ['🎨', 'Cavallet de pintar', 40], ['⚽', 'Pilota', 10], ['🧁', 'Pastisset', 10], ['🌻', 'Gira-sol', 15], ['🐱', 'Gatet', 120], ['🐶', 'Gosset', 120],
    ['⛺', 'Tenda', 80], ['🪀', 'Io-io', 10], ['🏰', 'Castell de joguina', 110], ['🎄', 'Arbre de Nadal', 45], ['🛝', 'Tobogan', 120], ['🧩', 'Trencaclosques', 15], ['🎁', 'Regal', 20], ['🌙', 'Llum de lluna', 40]];
  FURN.forEach(([e, n, p], i) => CATALOG.push({ id: 'furn-' + i, type: 'furn', name: n, price: p, icon: e }));
  // Noms en anglès (quan en Marrac parla en anglès).
  const EN_NAMES = { 'color-green': 'Green', 'color-blue': 'Blue', 'color-purple': 'Purple', 'color-pink': 'Pink', 'color-orange': 'Orange', 'color-yellow': 'Yellow', 'color-red': 'Red', 'color-teal': 'Teal', 'color-rainbow': 'Rainbow',
    'hat-party': 'Party hat', 'hat-cap': 'Cap', 'hat-bow': 'Bow', 'hat-flower': 'Flower crown', 'hat-crown': 'Crown', 'hat-wizard': 'Wizard hat', 'hat-top': 'Top hat', 'hat-headphones': 'Headphones', 'hat-astro': 'Astronaut helmet',
    'acc-scarf': 'Scarf', 'acc-glasses': 'Glasses', 'acc-bowtie': 'Bow tie', 'acc-necklace': 'Necklace', 'acc-wand': 'Magic wand', 'acc-cape': 'Superhero cape', 'acc-medal': 'Gold medal',
    'wall-sky': 'Blue sky', 'wall-pink': 'Pink', 'wall-mint': 'Mint', 'wall-lemon': 'Lemon', 'wall-stars': 'Stars', 'wall-stripes': 'Stripes', 'wall-night': 'Night',
    'floor-wood': 'Wood', 'floor-grass': 'Grass', 'floor-tiles': 'Tiles', 'floor-carpet': 'Carpet' };
  const FURN_EN = ['Couch', 'Bed', 'Chair', 'Plant', 'Teddy bear', 'Picture', 'Books', 'Lamp', 'Piano', 'Fish', 'Rainbow', 'Clock', 'Toy rocket', 'Unicorn', 'Balloons', 'Kite', 'Easel', 'Ball', 'Cupcake', 'Sunflower', 'Kitten', 'Puppy', 'Tent', 'Yo-yo', 'Toy castle', 'Christmas tree', 'Slide', 'Puzzle', 'Gift', 'Moon light'];
  CATALOG.forEach((it) => { it.en = it.type === 'furn' ? FURN_EN[+it.id.split('-')[1]] : EN_NAMES[it.id]; });

  /* v2.12: la botiga creix. Objectes que s'obren amb el nivell (lvl) i objectes de temporada (season), que només es poden
   * comprar en aquelles dates (un cop comprats, són per sempre). Els identificadors nous no toquen els antics. */
  const SEASONS = {
    nadal: { from: '12-01', to: '01-07', icon: '🎄', ca: 'Nadal', en: 'Christmas' },
    carnaval: { from: '02-01', to: '03-08', icon: '🎭', ca: 'Carnaval', en: 'Carnival' },
    santjordi: { from: '04-10', to: '04-30', icon: '🌹', ca: 'Sant Jordi', en: 'Saint George\'s Day' },
    estiu: { from: '06-21', to: '09-10', icon: '☀️', ca: 'l\'estiu', en: 'summer' },
    castanyada: { from: '10-20', to: '11-11', icon: '🌰', ca: 'la Castanyada', en: 'the Chestnut Festival' },
  };
  function inSeason(key, d) {
    const S = SEASONS[key]; if (!S) return false;
    d = d || new Date();
    const md = String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    return S.from <= S.to ? md >= S.from && md <= S.to : md >= S.from || md <= S.to;
  }
  /* v2.13.1: el tió de Nadal dibuixat (l'emoji 🪵 és només un tronc): tronc amb cara somrient, barretina, manta i potes. */
  const TIO_SVG = '<svg class="ico-svg" viewBox="0 0 100 84" aria-hidden="true">' +
    '<ellipse cx="54" cy="79" rx="40" ry="4" fill="rgba(0,0,0,.15)"/>' +
    '<path d="M30,62 L27,78 M40,63 L38,78" stroke="#6b4423" stroke-width="5" stroke-linecap="round"/>' +
    '<rect x="24" y="32" width="66" height="34" rx="16" fill="#9c6a3a" stroke="#6b4423" stroke-width="3"/>' +
    '<path d="M44,40 Q56,38 66,41 M48,57 Q60,59 72,56" stroke="#6b4423" stroke-width="2" fill="none" stroke-linecap="round"/>' +
    '<path d="M56,30 Q74,26 92,32 L94,62 Q86,70 76,64 Q66,71 58,64 Z" fill="#d62839" stroke="#9e1b2a" stroke-width="2.5" stroke-linejoin="round"/>' +
    '<path d="M60,40 L92,40 M59,50 L93,50 M60,59 L90,58" stroke="#fff" stroke-width="2.5" opacity=".85"/>' +
    '<ellipse cx="26" cy="49" rx="14" ry="17" fill="#e9c48c" stroke="#6b4423" stroke-width="3"/>' +
    '<ellipse cx="26" cy="49" rx="8" ry="10" fill="none" stroke="#c9995a" stroke-width="1.5"/>' +
    '<circle cx="21" cy="45" r="2.6" fill="#2b1d10"/><circle cx="31" cy="45" r="2.6" fill="#2b1d10"/>' +
    '<circle cx="18" cy="51" r="2.6" fill="#ff8fa3" opacity=".8"/><circle cx="34" cy="51" r="2.6" fill="#ff8fa3" opacity=".8"/>' +
    '<path d="M20,53 Q26,59 32,53" stroke="#2b1d10" stroke-width="2.2" fill="none" stroke-linecap="round"/>' +
    '<path d="M12,38 Q14,26 28,24 Q42,23 48,14 Q50,24 44,30 Q40,34 40,38 Q26,33 12,38 Z" fill="#e53935" stroke="#a51c1c" stroke-width="2.5" stroke-linejoin="round"/>' +
    '<path d="M12,38 Q26,33 40,38" stroke="#a51c1c" stroke-width="3" fill="none"/></svg>';
  const X = (id, type, name, en, price, lvl, season, icon) => CATALOG.push({ id, type, name, en, price, lvl: lvl || 1, season: season || '', icon });
  X('color-gold', 'color', 'Or', 'Gold', 360, 10); X('color-galaxy', 'color', 'Galàxia', 'Galaxy', 450, 14); X('color-snow', 'color', 'Neu', 'Snow', 60, 1, 'nadal');
  X('hat-chef', 'hat', 'Barret de cuiner', 'Chef hat', 80, 3); X('hat-pirate', 'hat', 'Barret de pirata', 'Pirate hat', 120, 6); X('hat-grad', 'hat', 'Birret', 'Graduation cap', 225, 12);
  X('hat-santa', 'hat', 'Barret de Nadal', 'Santa hat', 40, 1, 'nadal'); X('hat-sun', 'hat', 'Barret de palla', 'Straw hat', 35, 1, 'estiu');
  X('acc-balloon', 'acc', 'Globus', 'Balloon', 55, 4); X('acc-guitar', 'acc', 'Guitarra', 'Guitar', 175, 8);
  X('acc-rose', 'acc', 'Rosa', 'Rose', 30, 1, 'santjordi'); X('acc-mask', 'acc', 'Antifaç', 'Mask', 30, 1, 'carnaval'); X('acc-paperina', 'acc', 'Paperina de castanyes', 'Bag of chestnuts', 30, 1, 'castanyada');
  X('wall-forest', 'wall', 'Bosc', 'Forest', 80, 3); X('wall-sea', 'wall', 'Mar', 'Sea', 100, 5); X('wall-space', 'wall', 'Espai', 'Space', 200, 9); X('wall-castle', 'wall', 'Castell', 'Castle', 250, 12); X('wall-snow', 'wall', 'Nevada', 'Snowfall', 40, 1, 'nadal');
  X('floor-sand', 'floor', 'Sorra', 'Sand', 55, 4); X('floor-cloud', 'floor', 'Núvols', 'Clouds', 175, 8); X('floor-stone', 'floor', 'Pedra', 'Stone', 225, 12); X('floor-snow', 'floor', 'Neu', 'Snow', 35, 1, 'nadal');
  [['🦆', 'Ànec de goma', 'Rubber duck', 15, 2], ['🥁', 'Tambor', 'Drum', 20, 2], ['🎸', 'Guitarra', 'Guitar', 55, 3], ['🪐', 'Planeta', 'Planet', 80, 3],
    ['🐢', 'Tortuga', 'Turtle', 90, 4], ['🛹', 'Monopatí', 'Skateboard', 45, 4], ['🦖', 'Dinosaure', 'Dinosaur', 120, 5], ['🎠', 'Cavallet', 'Carousel', 175, 5],
    ['🐙', 'Pop', 'Octopus', 100, 6], ['🛶', 'Canoa', 'Canoe', 110, 6], ['🚂', 'Tren', 'Train', 165, 7], ['🌋', 'Volcà', 'Volcano', 175, 7],
    ['🛸', 'Plat volador', 'Flying saucer', 200, 8], ['🐬', 'Dofí', 'Dolphin', 190, 8], ['🎡', 'Sínia', 'Ferris wheel', 225, 9], ['🐉', 'Drac de peluix', 'Toy dragon', 200, 9],
    ['🏆', 'Copa', 'Trophy', 250, 10], ['🦚', 'Paó', 'Peacock', 225, 10], ['🏯', 'Palau', 'Palace', 360, 12], ['🦩', 'Flamenc', 'Flamingo', 225, 12],
    ['🚁', 'Helicòpter', 'Helicopter', 330, 14], ['🦁', 'Lleó', 'Lion', 360, 14], ['💎', 'Diamant', 'Diamond', 450, 16], ['👑', 'Corona d\'or', 'Golden crown', 450, 16],
    ['🌠', 'Estel fugaç', 'Shooting star', 600, 18], ['🐲', 'Drac llegendari', 'Legendary dragon', 600, 20],
  ].forEach(([e, n, en, p, l], i) => X('furn-l' + i, 'furn', n, en, p, l, '', e));
  [['🪵', 'Tió', 'Christmas log', 30, 'nadal'], ['⛄', 'Ninot de neu', 'Snowman', 30, 'nadal'], ['🕯️', 'Espelma', 'Candle', 15, 'nadal'], ['🌟', 'Estrella de Nadal', 'Christmas star', 25, 'nadal'],
    ['🎭', 'Màscares', 'Masks', 25, 'carnaval'], ['🪇', 'Maraques', 'Maracas', 20, 'carnaval'], ['🌹', 'Rosa', 'Rose', 20, 'santjordi'], ['📖', 'Llibre de contes', 'Storybook', 15, 'santjordi'],
    ['⛱️', 'Para-sol', 'Beach umbrella', 30, 'estiu'], ['🍉', 'Síndria', 'Watermelon', 15, 'estiu'], ['🐚', 'Petxina', 'Seashell', 15, 'estiu'],
    ['🌰', 'Castanyes', 'Chestnuts', 15, 'castanyada'], ['🍠', 'Moniato', 'Sweet potato', 15, 'castanyada'], ['🍂', 'Fulles de tardor', 'Autumn leaves', 15, 'castanyada'], ['🎃', 'Carbassa', 'Pumpkin', 25, 'castanyada'],
  ].forEach(([e, n, en, p, s], i) => X('furn-s' + i, 'furn', n, en, p, 1, s, e));
  // v2.13: criatures dels ous (no es venen; viuen a la casa).
  OM.content.rewards.CREATURES.forEach((c) => CATALOG.push({ id: 'crea-' + c.id, type: 'crea', name: c.ca.replace(/^una? /, ''), en: c.en.replace(/^an? /, ''), price: 0, icon: c.icon }));
  CATALOG.find((it) => it.id === 'furn-s0').svg = TIO_SVG;   // el tió
  CATALOG.forEach((it) => { if (!it.lvl) it.lvl = 1; if (!it.season) it.season = ''; });
  /** Icona d'un objecte: el dibuix propi si en té, si no l'emoji. */
  const icoHtml = (it) => (it && it.svg ? it.svg : (it && it.icon) || '');
  /** Es pot comprar ara (nivell i temporada)? */
  const available = (it, lvl) => it.lvl <= (lvl || 1) && (!it.season || inSeason(it.season));
  const nameOf = (it) => OM.Lt(it.name, it.en);

  const WALLS = { 'wall-sky': 'linear-gradient(#bfe6ff,#e8f6ff)', 'wall-pink': 'linear-gradient(#ffd6e8,#fff0f7)', 'wall-mint': 'linear-gradient(#c9f5e1,#eefcf5)', 'wall-lemon': 'linear-gradient(#fff3b0,#fffbe3)',
    'wall-stars': 'radial-gradient(circle at 20% 30%,#fff 2px,transparent 3px),radial-gradient(circle at 70% 20%,#fff 2px,transparent 3px),radial-gradient(circle at 50% 60%,#fff6 2px,transparent 3px),linear-gradient(#6b5bdb,#9b8cff)',
    'wall-stripes': 'repeating-linear-gradient(90deg,#ffe0ef 0 30px,#fff 30px 60px)', 'wall-night': 'linear-gradient(#20235a,#3b3f8f)',
    // v2.12
    'wall-forest': 'radial-gradient(ellipse 60px 90px at 15% 100%,#3f9d4e 98%,transparent),radial-gradient(ellipse 70px 110px at 50% 100%,#2f8a3f 98%,transparent),radial-gradient(ellipse 60px 90px at 85% 100%,#3f9d4e 98%,transparent),linear-gradient(#cdeffd,#e9f9e4)',
    'wall-sea': 'repeating-radial-gradient(circle at 50% 120%,#5ec2ff 0 18px,#8fd6ff 18px 36px)',
    'wall-space': 'radial-gradient(circle at 15% 25%,#fff 1.5px,transparent 2.5px),radial-gradient(circle at 80% 15%,#fff 2px,transparent 3px),radial-gradient(circle at 60% 55%,#fff9 1.5px,transparent 2.5px),radial-gradient(circle at 75% 70%,#ffb86b 22px,transparent 23px),linear-gradient(#0d0b2e,#2a1f6a)',
    'wall-castle': 'repeating-linear-gradient(0deg,#9aa3b5 0 2px,transparent 2px 34px),repeating-linear-gradient(90deg,#9aa3b5 0 2px,transparent 2px 60px),linear-gradient(#cfd5e2,#b9c1d3)',
    'wall-snow': 'radial-gradient(circle at 20% 30%,#fff 3px,transparent 4px),radial-gradient(circle at 70% 20%,#fff 4px,transparent 5px),radial-gradient(circle at 45% 65%,#fff 3px,transparent 4px),radial-gradient(circle at 85% 55%,#fff 3px,transparent 4px),linear-gradient(#8fb4e8,#cfe2fb)' };
  const FLOORS = { 'floor-wood': 'repeating-linear-gradient(90deg,#c98b52 0 60px,#b97a44 60px 62px)', 'floor-grass': 'linear-gradient(#7ad27f,#53b15c)', 'floor-tiles': 'repeating-conic-gradient(#f2f2f2 0 25%,#d9e3ee 0 50%) 0 0/50px 50px', 'floor-carpet': 'radial-gradient(#7fb6ff 30%,#5d95f0)',
    // v2.12
    'floor-sand': 'radial-gradient(circle at 30% 40%,#e9c77d 2px,transparent 3px) 0 0/22px 22px,linear-gradient(#f8dc9b,#efcb7d)', 'floor-cloud': 'radial-gradient(circle at 25% 60%,#fff 30px,transparent 31px),radial-gradient(circle at 70% 40%,#fff 36px,transparent 37px),linear-gradient(#d9ecff,#bcdcff)',
    'floor-stone': 'repeating-conic-gradient(#b3b9c6 0 25%,#9ea5b4 0 50%) 0 0/70px 40px', 'floor-snow': 'linear-gradient(#ffffff,#e3eefc)' };

  const item = (id) => CATALOG.find((x) => x.id === id);
  const owned = (id) => OM.store.state.inventory.owned.includes(id);

  function preview(it) {
    if (it.type === 'color') return '<span class="pv-pet">' + OM.mascot.svg({ pet: { color: it.id } }) + '</span>';
    if (it.type === 'hat') return '<span class="pv-pet">' + OM.mascot.svg({ pet: { color: OM.store.state.inventory.pet.color, hat: it.id } }) + '</span>';
    if (it.type === 'acc') return '<span class="pv-pet">' + OM.mascot.svg({ pet: { color: OM.store.state.inventory.pet.color, acc: it.id } }) + '</span>';
    if (it.type === 'wall') return '<span class="pv-sw" style="background:' + WALLS[it.id] + '"></span>';
    if (it.type === 'floor') return '<span class="pv-sw" style="background:' + FLOORS[it.id] + '"></span>';
    return '<span class="emo' + (it.svg ? ' svgi' : '') + '">' + icoHtml(it) + '</span>';
  }

  async function buy(it) {
    const s = OM.store.state;
    if (owned(it.id) && it.type !== 'furn') return true;
    if (s.wallet.coins < it.price) {
      OM.sound.play('oops');
      OM.ui.say([OM.L('Et falten ' + (it.price - s.wallet.coins) + ' monedes. Juga una mica més i tornaràs!', 'You need ' + (it.price - s.wallet.coins) + ' more coins. Play a little more and come back!')]);
      return false;
    }
    OM.ui.say([OM.L('T\'agradaria comprar ' + it.name + ' per ' + it.price + ' monedes?', 'Do you want to buy the ' + it.en.toLowerCase() + ' for ' + it.price + ' coins?')]);
    const ok = await OM.ui.modal({ title: OM.Lt('Comprar?', 'Buy it?'), html: '<div class="buy-pv">' + preview(it) + '</div><p class="buy-t">' + U.esc(nameOf(it)) + '<br><b>🪙 ' + it.price + '</b></p>', buttons: [{ label: '❌ No', value: false }, { label: OM.Lt('✔ Sí!', '✔ Yes!'), value: true, cls: 'primary' }], cancelValue: false });
    if (!ok) return false;
    OM.store.change((st) => {
      st.wallet.coins -= it.price;
      if (it.type === 'furn') { st.inventory.house.items.push({ id: it.id, x: 45 + Math.random() * 10, y: 55 + Math.random() * 10, placed: false, r: st.inventory.house.room || 0 }); if (!st.inventory.owned.includes(it.id)) st.inventory.owned.push(it.id); }
      else st.inventory.owned.push(it.id);
      if (!st.medals.shop) st.medals.shop = Date.now();
    }, { now: true, reason: 'compra' });
    OM.sound.play('coin'); OM.fx.confetti(60, { emoji: it.svg ? '🎄' : it.icon || '✨' });
    if (it.type === 'furn') return placeNew(it);
    OM.ui.say([OM.L('Ja és teu! Molt bé, ' + OM.store.name + '!', 'It\'s yours! Great job, ' + OM.store.name + '!')]);
    return true;
  }

  /** v2.29: on va el moble acabat de comprar. Abans anava, petit i sense dir-ho, a l'última habitació visitada, i semblava que no hi era.
   *  Es tria l'habitació i s'hi va; si es tanca la finestra, es queda on és i es continua a la botiga. */
  async function placeNew(it) {
    const its = () => OM.store.state.inventory.house.items, mine = its()[its().length - 1];   // el que s'acaba d'afegir
    OM.ui.say([OM.L('Ja és teu! A quina habitació el posem?', 'It\'s yours! Which room should we put it in?')]);
    const k = await OM.ui.modal({
      cls: 'place-modal', title: OM.Lt('On el posem?', 'Where should it go?'), html: '<div class="buy-pv">' + preview(it) + '</div>',
      buttons: ROOMS.map((R, r) => ({ label: R.ico + ' ' + U.esc(OM.Lt(R.ca, R.en)), value: r, cls: r === roomOf(mine) ? 'primary' : '' })), cancelValue: -1,
    });
    // Amb la finestra oberta pot haver arribat la còpia del núvol: es torna a buscar el moble.
    const i = its().findIndex((o) => o.id === mine.id && o.x === mine.x && o.y === mine.y);
    if (k < 0 || i < 0) return true;
    OM.store.change((st) => {
      const h = st.inventory.house, p = freeSpot(h.items.filter((o, j) => j !== i && roomOf(o) === k), 9, 15);
      Object.assign(h.items[i], { r: k, x: p.x, y: p.y, placed: true });
      h.room = k;
    }, { now: true });
    OM.ui.go('house', { fresh: i });
    return false;   // ja no s'és a la botiga
  }

  /* ---------- Botiga ---------- */
  OM.screens.shop = {
    render(root, p) {
      let tab = (p && p.tab) || 'pet';
      OM.ui.setTitle('🛍️ La botiga');
      function draw() {
        const s = OM.store.state, lvl = OM.rewards.levelOf(s.wallet.xp);
        const types = tab === 'pet' ? ['color', 'hat', 'acc'] : ['furn', 'wall', 'floor'];
        const list = CATALOG.filter((x) => types.includes(x.type) && x.price > 0);
        // v2.12: primer els de temporada, després els que es poden comprar i al final els que s'obriran amb el nivell.
        const season = list.filter((x) => x.season && inSeason(x.season));
        const open = list.filter((x) => !x.season && x.lvl <= lvl);
        const locked = list.filter((x) => !x.season && x.lvl > lvl).sort((a, b) => a.lvl - b.lvl || a.price - b.price);
        const ownedSeason = list.filter((x) => x.season && !inSeason(x.season) && owned(x.id) && x.type !== 'furn');
        const card = (it, lock) => {
          const own = owned(it.id) && it.type !== 'furn';
          const afford = s.wallet.coins >= it.price;
          const isNew = !own && !lock && !it.season && it.lvl > 1 && it.lvl >= lvl - 1;
          return '<button class="shopitem nav-item ' + (lock ? 'locked' : own ? 'owned' : afford ? '' : 'pricey') + (it.season ? ' seasonal' : '') + '" data-id="' + it.id + '">' +
            (isNew ? '<span class="si-new">' + OM.Lt('Nou!', 'New!') + '</span>' : '') + (it.season ? '<span class="si-season">' + SEASONS[it.season].icon + '</span>' : '') +
            preview(it) + '<span class="si-n">' + U.esc(nameOf(it)) + '</span><span class="si-p">' + (lock ? '🔒 ' + OM.Lt('Nivell ', 'Level ') + it.lvl : own ? '✔ És teu' : '🪙 ' + it.price) + '</span></button>';
        };
        const sk = Object.keys(SEASONS).find((k) => inSeason(k));
        root.innerHTML = '<div class="shop"><div class="shop-head"><div class="tabs"><button class="tab nav-item ' + (tab === 'pet' ? 'on' : '') + '" data-t="pet">🐲 ' + U.esc(OM.perPet().replace(/^p/, 'P')) + '</button><button class="tab nav-item ' + (tab === 'house' ? 'on' : '') + '" data-t="house">🏡 Per a la casa</button></div>' +
          '<span class="wallet">🪙 ' + s.wallet.coins + '</span></div>' +
          (season.length ? '<h3 class="shop-sec season">' + SEASONS[sk].icon + ' ' + U.esc(OM.Lt('Només per ' + SEASONS[sk].ca, 'Only for ' + SEASONS[sk].en)) + '</h3><div class="shopgrid">' + season.map((it) => card(it)).join('') + '</div>' : '') +
          (season.length ? '<h3 class="shop-sec">🛍️ ' + OM.Lt('Tota la botiga', 'The whole store') + '</h3>' : '') +
          '<div class="shopgrid">' + open.concat(ownedSeason).map((it) => card(it)).join('') + '</div>' +
          (locked.length ? '<h3 class="shop-sec locked">🔒 ' + U.esc(OM.Lt('Arribaran quan pugis de nivell', 'Coming when you level up')) + ' <small>' + OM.Lt('Ara ets al nivell ', 'You are at level ') + lvl + '</small></h3><div class="shopgrid">' + locked.map((it) => card(it, true)).join('') + '</div>' : '') +
          '<p class="shop-note">Les monedes s\'aconsegueixen jugant. Aquí no es fan servir diners de veritat.</p></div>';
        U.$$('.tab', root).forEach((b) => { b.onclick = () => { tab = b.dataset.t; OM.sound.play('click'); draw(); }; });
        U.$$('.shopitem', root).forEach((b) => {
          const it = item(b.dataset.id);
          const lock = b.classList.contains('locked');
          U.onHover(b, () => { if (!OM.speech.speaking) OM.speech.say([lock ? OM.L(it.name + ', al nivell ' + it.lvl, it.en + ', at level ' + it.lvl) : OM.L(it.name + (owned(it.id) && it.type !== 'furn' ? '' : ', ' + it.price + ' monedes'), it.en + (owned(it.id) && it.type !== 'furn' ? '' : ', ' + it.price + ' coins'))]); });
          b.onclick = async () => {
            if (lock) { OM.sound.play('oops'); OM.ui.say([OM.L('Això arribarà a la botiga quan siguis al nivell ' + it.lvl + '. Continua jugant!', 'This will come to the store when you reach level ' + it.lvl + '. Keep playing!')]); return; }
            if (owned(it.id) && it.type !== 'furn') { OM.ui.go(['color', 'hat', 'acc'].includes(it.type) ? 'pet' : 'house'); return; }
            if (await buy(it)) draw();
          };
        });
      }
      draw();
      OM.ui.say([OM.L(OM.G('Benvinguda', 'Benvingut') + ' a la botiga! Amb les monedes que guanyes pots comprar coses ' + OM.perPet() + ' i per a la teva casa.', 'Welcome to the store! With the coins you win, you can buy things for ' + OM.petName() + ' and for your house.')]);
      return {};
    },
  };

  /* ---------- v2.12: el drac creix ---------- */
  /** Camí de creixement: les cinc etapes (les que encara no han arribat, en silueta) i la barra fins a la següent. */
  function growPath() {
    const R = OM.rewards, xp = OM.store.state.wallet.xp, lvl = R.levelOf(xp), cur = R.stage();
    const nx = R.STAGES[cur + 1];
    let bar = '';
    if (nx) {
      const a = R.xpForLevel(R.STAGES[cur].lvl), b = R.xpForLevel(nx.lvl);
      bar = '<div class="xpbar grow-bar"><span style="width:' + Math.round(U.clamp((xp - a) / (b - a), 0, 1) * 100) + '%"></span><b>' + U.esc(OM.Lt('Creix al nivell ', 'Grows at level ') + nx.lvl + ' · ' + OM.Lt('ara ', 'now ') + lvl) + '</b></div>';
    }
    return '<h3>🌱 ' + U.esc(OM.Lt('Com creix ', 'How ') + (OM.isEn() ? OM.petName() + ' grows' : OM.petArt())) + '</h3><button class="grow-path nav-item">' +
      R.STAGES.map((S, i) => '<span class="grow-st ' + (i < cur ? 'past' : i === cur ? 'cur' : 'next') + '">' + OM.mascot.svg({ stage: i }) +
        '<b>' + (i <= cur ? U.esc(R.stageName(i)) : '❔') + '</b><small>' + OM.Lt('Nivell ', 'Level ') + S.lvl + '</small></span>').join('') +
      '</button>' + bar;
  }
  function growLine() {
    const R = OM.rewards, cur = R.stage(), nx = R.STAGES[cur + 1];
    return nx ? OM.L(OM.PetArt() + ' creixerà quan arribis al nivell ' + nx.lvl + '. Cada activitat l\'ajuda a créixer!', OM.petName() + ' will grow when you reach level ' + nx.lvl + '. Every activity helps!')
      : OM.L(OM.PetArt() + ' ja és ' + OM.PG('una dragona llegendària', 'un drac llegendari') + '!', OM.petName() + ' is already a legendary dragon!');
  }
  /** Si el drac ha crescut des de l'última celebració, ho marca i retorna la nova etapa (si no, -1). */
  function grew() {
    const cur = OM.rewards.stage(), pet = OM.store.state.inventory.pet;
    if (cur <= (pet.grown || 0) || OM.store.readOnly) return -1;
    OM.store.change((st) => { st.inventory.pet.grown = cur; }, { now: true });
    return cur;
  }
  const grewLine = (i) => OM.L(OM.PetArt() + ' ha crescut! Ara és ' + OM.PG('una ', 'un ') + OM.PG(OM.rewards.STAGES[i].ca[0], OM.rewards.STAGES[i].ca[1]) + '!',
    OM.petName() + ' grew up! Now ' + (OM.pet().fem ? 'she' : 'he') + ' is a ' + OM.rewards.STAGES[i].en + '!');
  const grewHtml = (i) => '<div class="grow-new"><span class="gn-old">' + OM.mascot.svg({ stage: i - 1 }) + '</span><span class="gn-arrow">➜</span><span class="gn-cur">' + OM.mascot.svg({ stage: i, mood: 'cheer' }) + '</span></div>';
  /** Celebració en una finestra (a l'inici, per a qui ja havia crescut abans de la 2.12 o hi torna). */
  async function celebrateGrow(i) {
    setTimeout(() => { OM.sound.play('fanfare'); OM.fx.confetti(140, { emoji: '✨' }); }, 200);
    OM.ui.say([grewLine(i)]);
    await OM.ui.modal({ cls: 'grow-modal', title: '🌱 ' + OM.Lt('Ha crescut!', 'Growing up!'), html: grewHtml(i) + '<p class="gn-name">' + U.esc(OM.rewards.stageName(i)) + '</p>', buttons: [{ label: OM.Lt('✔ Visca!', '✔ Hooray!'), value: true, cls: 'primary' }], cancelValue: true });
  }

  /* ---------- v2.12: cofres sorpresa ---------- */
  const chestSvg = () => '<svg class="chest-svg" viewBox="0 0 120 100" aria-hidden="true">' +
    '<ellipse cx="60" cy="94" rx="46" ry="5" fill="rgba(0,0,0,.15)"/>' +
    '<rect x="12" y="44" width="96" height="48" rx="8" fill="#c27a3a" stroke="#7a4518" stroke-width="4"/>' +
    '<rect x="12" y="58" width="96" height="8" fill="#ffd23f" stroke="#c99a17" stroke-width="2"/><rect x="28" y="44" width="8" height="48" fill="#ffd23f"/><rect x="84" y="44" width="8" height="48" fill="#ffd23f"/>' +
    '<g class="chest-shine"><circle cx="60" cy="44" r="18" fill="#fff6a8" opacity=".9"/></g>' +
    '<g class="chest-lid"><path d="M12,46 L12,32 Q12,10 60,10 Q108,10 108,32 L108,46 Z" fill="#d98a45" stroke="#7a4518" stroke-width="4" stroke-linejoin="round"/>' +
    '<rect x="28" y="12" width="8" height="34" fill="#ffd23f"/><rect x="84" y="12" width="8" height="34" fill="#ffd23f"/></g>' +
    '<rect x="50" y="50" width="20" height="18" rx="4" fill="#ffd23f" stroke="#c99a17" stroke-width="3"/><circle cx="60" cy="58" r="3" fill="#7a4518"/></svg>';

  /** Obre un cofre (si n'hi ha cap per obrir): animació, premi i on anar després ('pet', 'house', 'album' o res). */
  async function openChest() {
    const prize = OM.rewards.openChest();
    if (!prize) return null;
    let html, line, go = null, goLabel = '';
    if (prize.type === 'magic') {
      const m = prize.magic;
      html = '<span class="cp-big magic">' + m.icon + '</span><b>' + U.esc(OM.Lt('Adhesiu màgic: ', 'Magic sticker: ') + OM.Lt(m.name, m.en)) + '</b>';
      line = OM.L('Un adhesiu màgic: ' + m.name + '! El trobaràs a l\'àlbum.', 'A magic sticker: ' + m.en + '! You can find it in your album.');
      go = 'album'; goLabel = '📒 ' + OM.Lt('Àlbum', 'Album');
    } else if (prize.type === 'item') {
      const it = prize.item;
      html = '<span class="cp-big">' + preview(it) + '</span><b>' + U.esc(nameOf(it)) + '</b>';
      if (it.type === 'furn' || it.type === 'wall' || it.type === 'floor') {
        line = OM.L('Una sorpresa per a la teva casa: ' + it.name + '!', 'A surprise for your house: ' + it.en.toLowerCase() + '!');
        go = 'house'; goLabel = '🏡 ' + OM.Lt('A la casa', 'To the house');
      } else {
        line = OM.L('Una sorpresa ' + OM.perPet() + ': ' + it.name + '!', 'A surprise for ' + OM.petName() + ': ' + it.en.toLowerCase() + '!');
        go = 'pet'; goLabel = '🐲 ' + OM.Lt('Provar-ho', 'Try it on');
      }
    } else if (prize.type === 'card') {
      const c = prize.card;
      html = OM.bonus.cardHtml(c);
      line = OM.L('Una carta de curiositats: ' + c.ca + '. ' + c.fca, 'A fact card: ' + c.en + '. ' + c.fen);
      go = 'cards'; goLabel = '🃏 ' + OM.Lt('Cartes', 'Cards');
    } else {
      html = '<span class="cp-big">🪙</span><b>+' + prize.coins + ' ' + OM.Lt('monedes', 'coins') + '</b>';
      line = OM.L('Has trobat ' + prize.coins + ' monedes!', 'You found ' + prize.coins + ' coins!');
    }
    OM.sound.play('pop');
    const v = await OM.ui.modal({
      cls: 'chest-modal', title: '🎁 ' + OM.Lt('Cofre sorpresa', 'Surprise chest'),
      html: '<div class="chest-open">' + chestSvg() + '<div class="chest-prize">' + html + '</div></div>',
      buttons: [{ label: OM.Lt('✔ Genial!', '✔ Great!'), value: 'ok', cls: 'primary' }].concat(go ? [{ label: goLabel, value: go }] : []),
      cancelValue: 'ok',
      onOpen(ov) {
        const box = U.$('.chest-open', ov);
        setTimeout(() => { box.classList.add('open'); OM.sound.play('unlock'); }, 450);
        setTimeout(() => { box.classList.add('show'); OM.fx.confetti(90, { emoji: prize.type === 'magic' ? prize.magic.icon : prize.type === 'card' ? prize.card.icon : prize.type === 'item' ? (prize.item.svg ? '🎄' : prize.item.icon || '✨') : '🪙' }); OM.ui.say([line]); OM.mascot.mood('cheer', 1500); }, 900);
      },
    });
    prize.medals.forEach((m, i) => setTimeout(() => OM.ui.toast(m.icon + ' ' + OM.Lt('Medalla nova: ', 'New medal: ') + OM.rewards.medalName(m), 3200), 300 + i * 3300));
    if (v === 'album') OM.ui.go('trophies', { tab: 'album', world: 'magic' });
    else if (v === 'cards') OM.ui.go('trophies', { tab: 'album', world: 'cards' });
    else if (v === 'pet' || v === 'house') OM.ui.go(v);
    return v;
  }

  /** Botó del cofre (pantalla de resultats i inici). Retorna l'HTML o '' si no n'hi ha cap per obrir. */
  function chestButton(cls) {
    const n = OM.store.state.chest.pending;
    if (!(n > 0)) return '';
    return '<button class="chest-btn nav-item ' + (cls || '') + '" id="chest-btn">' + chestSvg() + '<span class="cb-t">' +
      U.esc(n > 1 ? OM.Lt('Tens ' + n + ' cofres sorpresa!', 'You have ' + n + ' surprise chests!') : OM.Lt('Cofre sorpresa!', 'Surprise chest!')) + '<small>' + U.esc(OM.Lt('Toca per obrir-lo', 'Tap to open it')) + '</small></span>' +
      (n > 1 ? '<i class="cb-n">' + n + '</i>' : '') + '</button>';
  }
  /** Connecta el botó: en obrir un cofre es torna a dibuixar (o desapareix). */
  function bindChest(root, cls) {
    const b = U.$('#chest-btn', root);
    if (!b) return;
    b.onclick = async () => {
      const v = await openChest();
      if (v && v !== 'ok') return;
      const h = chestButton(cls);
      if (!h) { b.remove(); return; }
      const tmp = document.createElement('div'); tmp.innerHTML = h;
      b.replaceWith(tmp.firstChild);
      bindChest(root, cls);
    };
  }

  /* ---------- Personalitzar en Marrac ---------- */
  OM.screens.pet = {
    render(root) {
      OM.ui.setTitle('🐲 ' + OM.PetArt());
      function draw() {
        const pet = OM.store.state.inventory.pet;
        const group = (type, title) => {
          const its = CATALOG.filter((x) => x.type === type && owned(x.id));
          return '<h3>' + title + '</h3><div class="petrow">' + (type !== 'color' ? '<button class="petopt nav-item ' + (!pet[type] ? 'on' : '') + '" data-type="' + type + '" data-id="">🚫<small>Res</small></button>' : '') +
            its.map((it) => '<button class="petopt nav-item ' + (pet[type] === it.id ? 'on' : '') + '" data-type="' + type + '" data-id="' + it.id + '">' + preview(it) + '<small>' + U.esc(nameOf(it)) + '</small></button>').join('') +
            '<button class="petopt more nav-item" data-shop="1">🛍️<small>Botiga</small></button></div>';
        };
        root.innerHTML = '<div class="petscr"><div class="pet-stage">' + OM.mascot.svg({ mood: 'happy' }) + '<div class="pet-name">' + U.esc(pet.name) + '</div>' +
          '<div class="pet-stg">' + U.esc(OM.rewards.stageName(OM.rewards.stage())) + '</div></div>' +
          '<div class="pet-opts">' + growPath() + group('color', '🎨 Color') + group('hat', '🎩 Barrets') + group('acc', '✨ Complements') + '</div></div>';
        const gb = U.$('.grow-path', root);
        if (gb) gb.onclick = () => OM.speech.say([growLine()]);
        U.$$('.petopt', root).forEach((b) => {
          b.onclick = () => {
            if (b.dataset.shop) { OM.ui.go('shop', { tab: 'pet' }); return; }
            const type = b.dataset.type === 'color' ? 'color' : b.dataset.type;
            OM.store.change((st) => { st.inventory.pet[type] = b.dataset.id; }, { now: true });
            OM.sound.play('pop'); OM.mascot.mood('cheer', 900);
            draw();
          };
        });
      }
      draw();
      OM.ui.say([OM.L('Aquí pots vestir ' + OM.petArt() + ' amb les coses que has comprat.', 'Here you can dress up ' + OM.petName() + ' with the things you bought.')]);
      return {};
    },
  };

  /* v2.13: l'ou que s'està covant i les criatures que hi han nascut. */
  function eggBox() {
    const e = OM.bonus.eggNow(), s = OM.store.state, all = OM.content.rewards.CREATURES, born = all.filter((c) => s.egg.hatched[c.id]).length;
    return '<button class="house-egg nav-item">' + OM.bonus.eggSvg(e.color, e.n) + '<span><b>🥚 ' + e.n + '/' + OM.rewards.HATCH + '</b><small>' + U.esc(OM.Lt('Criatures: ', 'Creatures: ') + born + '/' + all.length) + '</small></span></button>';
  }

  /* v2.15: la casa té habitacions; cadascuna amb la seva paret i el seu terra (la sala fa servir house.wall/floor). */
  const ROOMS = [
    { ico: '🛋️', ca: 'La sala', en: 'Living room', to: 'a la sala', toEn: 'to the living room', wall: 'wall-sky', floor: 'floor-wood', win: '🪟' },
    { ico: '🛏️', ca: 'El dormitori', en: 'Bedroom', to: 'al dormitori', toEn: 'to the bedroom', wall: 'wall-lemon', floor: 'floor-carpet', win: '🪟' },
    { ico: '🌳', ca: 'El jardí', en: 'Garden', to: 'al jardí', toEn: 'to the garden', wall: 'wall-sky', floor: 'floor-grass', win: '☀️' },
  ];
  const roomOf = (it) => U.clamp(+it.r || 0, 0, ROOMS.length - 1);
  /** Paret i terra de l'habitació r. */
  function roomLook(h, r) {
    if (!r) return { wall: h.wall, floor: h.floor };
    const o = (h.rooms || {})[r] || {};
    return { wall: o.wall || ROOMS[r].wall, floor: o.floor || ROOMS[r].floor };
  }
  /* Objectes que «pengen» o volen: en endreçar van a la paret; la resta, al terra. */
  const WALL_ICONS = ['🪐', '🛸', '🚁', '🌠', '🌟', '🎭', '🦋', '🦉', '🦜', '🖼️', '🌈', '🌙', '⭐', '💡', '⏰', '🎈'];
  /**
   * Llocs on es pot posar un objecte (en % de l'habitació): una graella de files de baix a dalt que no tapa
   * la finestra ni en Marrac. w i h són la mida d'un objecte en % de l'habitació (es mesura a la pantalla).
   * Si no n'hi caben n, la graella es fa més atapeïda (fins a un cert punt).
   */
  function houseSlots(n, w, h, avoid) {
    avoid = avoid || [[10, 12, 15, 20], [74, 56, 22, 40]];
    const hits = (x, y, cw, ch) => avoid.some(([rx, ry, rw, rh]) => x < rx + rw && x + cw > rx && y < ry + rh && y + ch > ry);
    for (let f = 1; ; f *= 0.9) {
      const cw = w * f + 1.5, ch = h * f + 1, slots = [];
      for (let y = 94 - ch; y >= 3; y -= ch) for (let x = 3; x + cw <= 98; x += cw) if (!hits(x, y, cw, ch)) slots.push({ x, y });
      if (slots.length >= n || f <= 0.4) { slots.cw = cw; slots.ch = ch; slots.tight = f < 1; return slots; }
    }
  }
  const spare = () => ({ x: 3 + Math.random() * 70, y: 60 + Math.random() * 25 });
  const fix = (p) => ({ x: Math.round(U.clamp(p.x, 2, 92) * 10) / 10, y: Math.round(U.clamp(p.y, 4, 88) * 10) / 10 });
  /** Endreçar: els objectes iguals junts; els de terra des de baix i els de paret des de dalt. */
  function tidyLayout(items, w, h, avoid) {
    const order = (id) => { const k = CATALOG.findIndex((c) => c.id === id); return k < 0 ? 999 : k; };
    const idx = items.map((_, i) => i).sort((a, b) => order(items[a].id) - order(items[b].id) || a - b);
    const isWall = (i) => WALL_ICONS.includes((item(items[i].id) || {}).icon);
    const slots = houseSlots(items.length, w, h, avoid), out = [];
    idx.filter((i) => !isWall(i)).forEach((i) => { out[i] = slots.shift() || spare(); });
    slots.sort((p, q) => p.y - q.y || p.x - q.x);
    idx.filter(isWall).forEach((i) => { out[i] = slots.shift() || spare(); });
    const res = out.map(fix); res.tight = slots.tight; return res;
  }
  /** Barrejar: cada objecte a un lloc lliure qualsevol de la graella (sense trepitjar-se). */
  function shuffleLayout(items, w, h, avoid) {
    const all = houseSlots(items.length, w, h, avoid), slots = U.shuffle(all);
    const res = items.map(() => fix(slots.shift() || spare())); res.tight = all.tight; return res;
  }
  /** Un lloc lliure per a un objecte que arriba d'una altra habitació. */
  function freeSpot(others, w, h, avoid) {
    const s = houseSlots(others.length + 1, w, h, avoid);
    return fix(s.find((p) => !others.some((o) => Math.abs(o.x - p.x) < s.cw * 0.8 && Math.abs(o.y - p.y) < s.ch * 0.8)) || spare());
  }

  /* ---------- Casa decorable (clicar objecte i després clicar on posar-lo) ---------- */
  OM.screens.house = {
    render(root, p) {
      OM.ui.setTitle('🏡 La meva casa');
      const fresh = p && p.fresh != null ? OM.store.state.inventory.house.items[p.fresh] : null;   // v2.29: el moble que s'acaba de comprar
      let selected = fresh ? p.fresh : null;   // surt triat: es veu quin és i es pot tocar on ha d'anar
      let undo = null;   // v2.15: com era l'habitació abans d'endreçar o barrejar (per a «Desfer»)
      const cur = () => U.clamp(+OM.store.state.inventory.house.room || 0, 0, ROOMS.length - 1);
      function draw() {
        const h = OM.store.state.inventory.house, r = cur(), look = roomLook(h, r), R = ROOMS[r];
        const mine = h.items.map((it, i) => [it, i]).filter(([it]) => roomOf(it) === r);
        const walls = CATALOG.filter((x) => x.type === 'wall' && (owned(x.id) || x.id === R.wall)), floors = CATALOG.filter((x) => x.type === 'floor' && (owned(x.id) || x.id === R.floor));
        const count = (k) => h.items.filter((it) => roomOf(it) === k).length;
        root.innerHTML = '<div class="house"><div class="house-main">' +
          '<div class="room-nav"><button class="rn-arrow nav-item" id="rn-prev" aria-label="' + U.esc(OM.Lt('Habitació anterior', 'Previous room')) + '">◀</button>' +
          ROOMS.map((x, k) => '<button class="rn-tab nav-item' + (k === r ? ' on' : '') + '" data-room="' + k + '"><i>' + x.ico + '</i><span>' + U.esc(OM.Lt(x.ca, x.en)) + '</span><small>' + count(k) + '</small></button>').join('') +
          '<button class="rn-arrow nav-item" id="rn-next" aria-label="' + U.esc(OM.Lt('Habitació següent', 'Next room')) + '">▶</button></div>' +
          '<div class="room' + (mine.length > 10 ? ' crowd' : '') + (mine.length > 16 ? ' crowd2' : '') + '" data-room="' + r + '" style="--wall:' + WALLS[look.wall] + ';--floor:' + FLOORS[look.floor] + '"><div class="r-wall"><span class="r-win">' + R.win + '</span></div><div class="r-floor"></div>' +
          mine.map(([it, i]) => '<button class="furn ' + (selected === i ? 'sel' : '') + (it.placed ? '' : ' unplaced') + '" data-i="' + i + '" style="left:' + it.x + '%;top:' + it.y + '%">' + icoHtml(item(it.id)) + '</button>').join('') +
          '<div class="r-mascot">' + OM.mascot.svg() + '</div></div></div>' +
          '<div class="house-side"><p class="house-help">' + (h.items.length ? (selected != null ? '👉 Ara toca el lloc on el posaràs.' : '👆 Toca un objecte i després toca el lloc on el posaràs.') : 'Encara no tens mobles. Compra\'n a la botiga!') + '</p>' +
          (selected != null ? '<button class="btn nav-item" id="store-it">📦 Guardar a la capsa</button>' +
            '<div class="house-move"><b>🚪 ' + OM.Lt('Portar-lo', 'Move it') + '</b>' + ROOMS.map((x, k) => k === r ? '' : '<button class="btn nav-item" data-to="' + k + '">' + x.ico + ' ' + U.esc(OM.Lt(x.ca, x.en)) + '</button>').join('') + '</div>' : '') +
          (mine.length ? '<div class="house-tidy"><button class="btn nav-item" id="tidy">🧹 ' + OM.Lt('Endreçar', 'Tidy up') + '</button><button class="btn nav-item" id="mix">🎲 ' + OM.Lt('Barrejar', 'Shuffle') + '</button>' +
            (undo ? '<button class="btn nav-item" id="untidy">↩️ ' + OM.Lt('Desfer', 'Undo') + '</button>' : '') + '</div>' : '') +
          eggBox() +
          '<h3>Paret</h3><div class="swrow">' + walls.map((w) => '<button class="sw nav-item ' + (look.wall === w.id ? 'on' : '') + '" data-wall="' + w.id + '" style="background:' + WALLS[w.id] + '" aria-label="' + U.esc(w.name) + '"></button>').join('') + '</div>' +
          '<h3>Terra</h3><div class="swrow">' + floors.map((w) => '<button class="sw nav-item ' + (look.floor === w.id ? 'on' : '') + '" data-floor="' + w.id + '" style="background:' + FLOORS[w.id] + '" aria-label="' + U.esc(w.name) + '"></button>').join('') + '</div>' +
          '<button class="btn primary big nav-item" id="to-shop">🛍️ Botiga</button><button class="btn big nav-item" id="to-sky">🌌 ' + OM.Lt('El cel d\'estrelles', 'The starry sky') + '</button></div></div>';
        const room = U.$('.room', root);
        /** Zones que no s'han de tapar (finestra o sol, i en Marrac), en % de l'habitació, mesurades a la pantalla. */
        const avoid = () => {
          const rr = room.getBoundingClientRect();
          return ['.r-win', '.r-mascot'].map((q) => { const b = U.$(q, room).getBoundingClientRect(); return [(b.left - rr.left) / rr.width * 100 - 1, (b.top - rr.top) / rr.height * 100 - 1, b.width / rr.width * 100 + 2, b.height / rr.height * 100 + 2]; });
        };
        /** Mida del moble més gran que hi ha a la vista (amplada i alçada en % de l'habitació). */
        const itemSize = () => {
          const rr = room.getBoundingClientRect(), list = U.$$('.furn:not(.unplaced)', room), bs = (list.length ? list : U.$$('.furn', room)).map((b) => b.getBoundingClientRect());
          if (!bs.length) return [9, 15];
          return [Math.max(...bs.map((b) => b.width)) / rr.width * 100, Math.max(...bs.map((b) => b.height)) / rr.height * 100];
        };
        U.$$('.furn', root).forEach((b) => {
          b.onclick = (e) => { e.stopPropagation(); if (b._suppressClick) return; selected = selected === +b.dataset.i ? null : +b.dataset.i; OM.sound.play('click'); draw(); };
          // També es pot arrossegar.
          let start = null;
          b.addEventListener('pointerdown', (e) => { start = { x: e.clientX, y: e.clientY }; b.setPointerCapture(e.pointerId); });
          b.addEventListener('pointermove', (e) => {
            if (!start || Math.hypot(e.clientX - start.x, e.clientY - start.y) < 10) return;
            const rr = room.getBoundingClientRect();
            b.style.left = U.clamp(((e.clientX - rr.left) / rr.width) * 100, 3, 92) + '%'; b.style.top = U.clamp(((e.clientY - rr.top) / rr.height) * 100, 5, 88) + '%';
            b._moved = true;
          });
          b.addEventListener('pointerup', () => {
            if (b._moved) { const i = +b.dataset.i; const had = undo; undo = null; OM.store.change((st) => { const it = st.inventory.house.items[i]; it.x = parseFloat(b.style.left); it.y = parseFloat(b.style.top); it.placed = true; }); b._suppressClick = true; setTimeout(() => { b._suppressClick = false; }, 50); OM.sound.play('pop'); if (had) U.$('#untidy', root) && U.$('#untidy', root).remove(); }
            start = null; b._moved = false;
          });
        });
        room.onclick = (e) => {
          if (selected == null) return;
          const rr = room.getBoundingClientRect();
          const x = U.clamp(((e.clientX - rr.left) / rr.width) * 100 - 3, 2, 92), y = U.clamp(((e.clientY - rr.top) / rr.height) * 100 - 5, 4, 88);
          undo = null; OM.store.change((st) => { const it = st.inventory.house.items[selected]; it.x = x; it.y = y; it.placed = true; }, { now: true });
          selected = null; OM.sound.play('pop'); draw();
        };
        // Paret i terra de l'habitació on s'és.
        const setLook = (k, v) => OM.store.change((st) => {
          const hh = st.inventory.house, rr = cur();
          if (!rr) hh[k] = v; else { hh.rooms = hh.rooms || {}; hh.rooms[rr] = Object.assign({}, hh.rooms[rr], { [k]: v }); }
        }, { now: true });
        U.$$('[data-wall]', root).forEach((b) => { b.onclick = () => { setLook('wall', b.dataset.wall); draw(); }; });
        U.$$('[data-floor]', root).forEach((b) => { b.onclick = () => { setLook('floor', b.dataset.floor); draw(); }; });
        // Canviar d'habitació (pestanyes i fletxes).
        const goRoom = (k) => {
          k = (k + ROOMS.length) % ROOMS.length; if (k === cur()) return;
          OM.store.change((st) => { st.inventory.house.room = k; }, { now: true });
          selected = null; undo = null; OM.sound.play('click'); draw();
          OM.speech.say([OM.L(ROOMS[k].ca, ROOMS[k].en)]);
        };
        U.$$('[data-room]', root).forEach((b) => { if (b.classList.contains('rn-tab')) b.onclick = () => goRoom(+b.dataset.room); });
        U.$('#rn-prev', root).onclick = () => goRoom(cur() - 1);
        U.$('#rn-next', root).onclick = () => goRoom(cur() + 1);
        // Portar l'objecte triat a una altra habitació.
        U.$$('[data-to]', root).forEach((b) => {
          b.onclick = () => {
            const k = +b.dataset.to, items = OM.store.state.inventory.house.items, sz = itemSize();
            const p = freeSpot(items.filter((it, i) => i !== selected && roomOf(it) === k && it.placed), sz[0], sz[1], avoid());
            const nm = item(items[selected].id);
            undo = null; OM.store.change((st) => { Object.assign(st.inventory.house.items[selected], { r: k, x: p.x, y: p.y, placed: true }); }, { now: true });
            selected = null; OM.sound.play('pop'); draw();
            OM.speech.say([OM.L('Molt bé! ' + (nm ? nm.name : 'Ho') + ' ja és ' + ROOMS[k].to + '.', 'Great! ' + (nm ? nm.en : 'It') + ' is now in ' + ROOMS[k].toEn.replace(/^to /, '') + '.')]);
          };
        });
        U.$('#to-shop', root).onclick = () => OM.ui.go('shop', { tab: 'house' });
        U.$('#to-sky', root).onclick = () => OM.ui.go('sky', { from: 'house' });
        const eg = U.$('.house-egg', root);
        if (eg) eg.onclick = () => { const left = OM.rewards.HATCH - (OM.store.state.egg.n || 0); OM.sound.play('pop'); OM.speech.say([OM.L('Quan facis ' + left + (left === 1 ? ' activitat' : ' activitats') + ' més, naixerà una criatura d\'aquest ou.', 'After ' + left + ' more ' + (left === 1 ? 'activity' : 'activities') + ', a creature will hatch from this egg.')]); };
        // v2.15: endreçar, barrejar i desfer (només l'habitació on s'és), amb animació.
        const move = (pos, line) => {
          room.classList.add('tidying');
          U.$$('.furn', room).forEach((b) => { const p = pos[+b.dataset.i]; if (p) { b.style.left = p.x + '%'; b.style.top = p.y + '%'; b.classList.remove('unplaced', 'sel'); } });
          OM.speech.say([line]);
          setTimeout(() => { if (root.isConnected && U.$('.room.tidying', root)) draw(); }, 650);
        };
        const arrange = (layout, ca, en) => {
          const all = OM.store.state.inventory.house.items, ids = all.map((_, i) => i).filter((i) => roomOf(all[i]) === cur());
          const sz = itemSize(), got = layout(ids.map((i) => all[i]), sz[0], sz[1], avoid()), pos = {};
          ids.forEach((i, k) => { pos[i] = got[k]; });
          undo = {}; ids.forEach((i) => { undo[i] = { x: all[i].x, y: all[i].y, placed: all[i].placed }; });
          OM.store.change((st) => { ids.forEach((i) => Object.assign(st.inventory.house.items[i], pos[i], { placed: true })); }, { now: true });
          selected = null; OM.sound.play('pop');
          // Si no hi caben bé, en Marrac suggereix fer servir les altres habitacions.
          move(pos, got.tight ? OM.L(ca + ' Hi ha moltes coses: en pots portar algunes a una altra habitació.', en + ' There are lots of things here: you can move some to another room.') : OM.L(ca, en));
        };
        const td = U.$('#tidy', root);
        if (td) td.onclick = () => arrange(tidyLayout, 'Ja està! Tot endreçat i ben posat.', 'All done! Everything is nice and tidy.');
        const mx = U.$('#mix', root);
        if (mx) mx.onclick = () => arrange(shuffleLayout, 'Tatxan! Tot canviat de lloc.', 'Ta-da! Everything moved around.');
        const ut = U.$('#untidy', root);
        if (ut) ut.onclick = () => {
          const prev = undo; undo = null;
          OM.store.change((st) => { Object.keys(prev).forEach((i) => { if (st.inventory.house.items[i]) Object.assign(st.inventory.house.items[i], prev[i]); }); }, { now: true });
          selected = null; OM.sound.play('click');
          move(prev, OM.L('Tot torna a ser com abans.', 'Everything is back the way it was.'));
        };
        const si = U.$('#store-it', root);
        if (si) si.onclick = () => { undo = null; OM.store.change((st) => { const it = st.inventory.house.items[selected]; it.placed = false; it.x = 4 + (selected % 8) * 5; it.y = 90; }, { now: true }); selected = null; draw(); };
      }
      draw();
      if (fresh) setTimeout(() => { const f = U.$('.furn.sel', root); if (f) f.scrollIntoView({ block: 'center' }); }, 60);   // al mòbil girat, el terra queda per sota de la pantalla
      if (fresh) OM.ui.say([OM.L('Mira, ja és ' + ROOMS[roomOf(fresh)].to + '! Per canviar-lo de lloc, toca on ha d\'anar.', 'Look, here it is! If you want it somewhere else, tap the spot.')]);
      else OM.ui.say([OM.L('Aquesta és la teva casa. La pots decorar al teu gust!', 'This is your house. You can decorate it any way you like!')]);
      return {};
    },
  };

  /* ---------- Trofeus, medalles i àlbum d'adhesius ---------- */
  // v2.12: l'àlbum va per mons i pàgines de 12 adhesius (les parades del curs, en l'ordre del mapa); els que falten
  // es veuen en ombra (per saber què s'ha d'anar a buscar). Pàgina plena → 20 monedes i un cofre. Més els adhesius màgics.
  OM.screens.trophies = {
    render(root, p) {
      OM.ui.setTitle('🏆 Trofeus');
      const C = OM.curriculum, R = OM.rewards;
      let tab = (p && p.tab) || 'album';
      const worldsList = (C.grade() ? C.areas() : C.AREAS).filter((a) => C.units(a).length);
      let world = (p && p.world) || worldsList[0] || 'magic';
      function albumHtml(s) {
        const tabs = '<div class="alb-tabs">' + worldsList.map((a) => '<button class="alb-tab nav-item ' + (world === a ? 'on' : '') + '" data-w="' + a + '" title="' + U.esc(C.worlds[a].title) + '">' + C.worlds[a].icon + '</button>').join('') +
          '<button class="alb-tab nav-item magic ' + (world === 'magic' ? 'on' : '') + '" data-w="magic" title="' + U.esc(OM.Lt('Adhesius màgics', 'Magic stickers')) + '">✨</button>' +
          (OM.bonus.showCards() ? '<button class="alb-tab nav-item cards ' + (world === 'cards' ? 'on' : '') + '" data-w="cards" title="' + U.esc(OM.Lt('Cartes', 'Cards')) + '">🃏</button>' : '') + '</div>';
        if (world === 'cards') return tabs + OM.bonus.cardsPanel();
        if (world === 'magic') {
          const got = R.MAGIC.filter((m) => s.magic[m.id]).length;
          return tabs + '<div class="alb-page magic"><h3>✨ ' + U.esc(OM.Lt('Adhesius màgics', 'Magic stickers')) + ' <small>' + got + '/' + R.MAGIC.length + '</small></h3>' +
            '<p class="alb-help">' + U.esc(OM.Lt('Surten dels cofres sorpresa.', 'They come out of surprise chests.')) + '</p><div class="album">' +
            R.MAGIC.map((m) => '<button class="stk nav-item ' + (s.magic[m.id] ? 'got magic' : '') + '" data-m="' + m.id + '">' + (s.magic[m.id] ? m.icon : '❔') + '</button>').join('') + '</div></div>';
        }
        const A = OM.albumArt, th = A.theme();
        const grades = [...new Set(C.units(world).map((u) => u.g))];
        const pgs = grades.flatMap((g) => R.pages(world, g));
        const total = pgs.reduce((a, pg) => a + pg.units.length, 0), got = pgs.reduce((a, pg) => a + pg.units.filter((u) => s.stickers[u.id]).length, 0);
        const reg = (g, n, of) => {
          const r = (C.REGIONS[world] || [])[C.GRADES.indexOf(g)];
          return U.esc((r || C.worlds[world].title) + (of > 1 ? ' · ' + (n + 1) + '/' + of : ''));
        };
        const shownIds = new Set(pgs.flatMap((pg) => pg.units.map((u) => u.id)));
        const others = Object.keys(s.stickers).filter((id) => !shownIds.has(id)).length;
        return tabs + '<p class="alb-sum">' + C.worlds[world].icon + ' <b>' + U.esc(C.worlds[world].title) + '</b> · ' + got + '/' + total + '</p>' +
          pgs.map((pg) => {
            const of = R.pages(world, pg.g).length, full = pg.units.every((u) => s.stickers[u.id]), n = pg.units.filter((u) => s.stickers[u.id]).length;
            // v2.14: amb el tema de superherois o de futbol, cada adhesiu és una carta i la pàgina plena en dona una d'especial.
            const cards = th !== 'classic';
            return '<div class="alb-page ' + (full ? 'full' : '') + '"><h3>' + reg(pg.g, pg.n, of) + ' <small>' + (full ? '⭐ ' + OM.Lt('Completa!', 'Complete!') : n + '/' + pg.units.length) + '</small></h3><div class="album' + (cards ? ' cards' : '') + '">' +
              pg.units.map((u) => cards
                ? (s.stickers[u.id] ? '<button class="stk acb nav-item got" data-u="' + u.id + '">' + A.card(u, true) + '</button>'
                  : '<button class="stk acb nav-item ghost" data-u="' + u.id + '"><span class="ac-ghost"><b>?</b><i>' + u.icon + '</i>' + U.esc(OM.Lt('Parada per jugar', 'Stop to play')) + '</span></button>')
                : '<button class="stk nav-item ' + (s.stickers[u.id] ? 'got' : 'ghost') + '" data-u="' + u.id + '">' + u.icon + '</button>').join('') +
              (cards ? (full ? '<button class="stk acb nav-item got sp" data-sp="1">' + A.special(true) + '</button>'
                : '<span class="stk acb ghost sp"><span class="ac-ghost"><b>🌟</b>' + U.esc(OM.Lt('Pàgina plena: carta especial!', 'Full page: special card!')) + '</span></span>') : '') + '</div></div>';
          }).join('') +
          (others ? '<p class="alb-help">' + U.esc(OM.Lt('I ' + others + (others === 1 ? ' adhesiu' : ' adhesius') + ' d\'altres mons o cursos.', 'And ' + others + (others === 1 ? ' sticker' : ' stickers') + ' from other worlds or school years.')) + '</p>' : '');
      }
      function draw() {
        const s = OM.store.state;
        const lvl = R.levelOf(s.wallet.xp);
        root.innerHTML = '<div class="trophies"><div class="tr-top"><div class="tr-lvl"><span>Nivell</span><b>' + lvl + '</b></div>' +
          '<div class="tr-sum"><span>⭐ ' + s.wallet.stars + ' estrelles</span><span>🪙 ' + s.wallet.coins + ' monedes</span><span>✨ ' + s.wallet.xp + ' XP</span><span>🏅 ' + Object.keys(s.medals).length + '/' + R.MEDALS.length + ' medalles</span><span>📒 ' + Object.keys(s.stickers).length + ' ' + OM.Lt('adhesius', 'stickers') + '</span></div></div>' +
          chestButton('tr') +
          '<div class="tabs tr-tabs"><button class="tab nav-item ' + (tab === 'album' ? 'on' : '') + '" data-t="album">📒 ' + OM.Lt('Àlbum', 'Album') + '</button><button class="tab nav-item ' + (tab === 'medals' ? 'on' : '') + '" data-t="medals">🏅 ' + OM.Lt('Medalles', 'Medals') + '</button>' +
          '<button class="tab nav-item ' + (tab === 'week' ? 'on' : '') + '" data-t="week">🗓️ ' + OM.Lt('Setmana', 'Week') + '</button><button class="tab nav-item" data-t="sky">🌌 ' + OM.Lt('El cel', 'The sky') + '</button></div>' +
          (tab === 'week' ? OM.bonus.weekPanel() : tab === 'medals'
            ? '<div class="medals">' + R.MEDALS.map((m) => '<button class="medal nav-item ' + (s.medals[m.id] ? 'got' : 'no') + '" data-id="' + m.id + '"><span>' + (s.medals[m.id] ? m.icon : '❔') + '</span><b>' + U.esc(R.medalName(m)) + '</b></button>').join('') + '</div>'
            : albumHtml(s)) + '</div>';
        U.$$('.tr-tabs .tab', root).forEach((b) => { b.onclick = () => { if (b.dataset.t === 'sky') { OM.ui.go('sky', { from: 'trophies', back: { tab, world } }); return; } tab = b.dataset.t; OM.sound.play('click'); draw(); }; });
        OM.bonus.bindCards(root); OM.bonus.bindGoals(root);
        U.$$('.alb-tab', root).forEach((b) => { b.onclick = () => { world = b.dataset.w; OM.sound.play('flip'); draw(); }; });
        U.$$('.medal', root).forEach((b) => { b.onclick = () => { const m = R.MEDALS.find((x) => x.id === b.dataset.id); OM.speech.say([OM.L(R.medalName(m) + '. ' + m.desc, R.medalNameEn(m) + '. ' + (m.enDesc || m.desc))]); }; });
        U.$$('.stk[data-u]', root).forEach((b) => {
          b.onclick = () => {
            const u = C.unit(b.dataset.u), has = s.stickers[u.id];
            OM.sound.play(has ? 'pop' : 'click');
            // Els títols de les parades són en català: es diuen amb la veu catalana.
            OM.speech.say([has ? (OM.albumArt.theme() !== 'classic' ? OM.albumArt.sayOf(u) : { text: u.title, lang: 'ca' }) : OM.L('Aquest adhesiu s\'aconsegueix a la parada ' + u.title + '.', 'You get this sticker by playing a stop on the map.')]);
          };
        });
        U.$$('.stk[data-sp]', root).forEach((b) => {
          b.onclick = () => { OM.sound.play('pop'); OM.speech.say([OM.L('Ets tu! Has omplert tota la pàgina, ' + OM.store.name + '!', 'It\'s you! You filled the whole page, ' + OM.store.name + '!')]); };
        });
        U.$$('.stk[data-m]', root).forEach((b) => {
          b.onclick = () => {
            const m = R.MAGIC.find((x) => x.id === b.dataset.m);
            OM.speech.say([s.magic[m.id] ? OM.L(m.name, m.en) : OM.L('Encara no l\'has trobat. Potser surt d\'un cofre sorpresa!', 'You haven\'t found it yet. Maybe it will come out of a surprise chest!')]);
          };
        });
        bindChest(root, 'tr');
      }
      draw();
      OM.ui.say([OM.L('Aquests són els teus trofeus, ' + OM.store.name + '. ' + OM.G('Ets una gran exploradora!', 'Ets un gran explorador!'), 'These are your trophies, ' + OM.store.name + '. You are a great explorer!')]);
      return {};
    },
  };

  OM.shop = { CATALOG, WALLS, FLOORS, SEASONS, item, available, inSeason, preview, nameOf };
  OM.chestUI = { svg: chestSvg, open: openChest, button: chestButton, bind: bindChest, grew, grewLine, grewHtml, celebrateGrow, growLine };
})();
