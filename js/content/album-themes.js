/* El món de l'Ona — temes de l'àlbum (v2.14): dades pures.
 * L'àlbum es pot veure com a adhesius (clàssic), com a superherois o com a cromos de futbol (Pares → Configuració → Àlbum).
 * Els adhesius continuen lligats a les parades (state.stickers): el tema només canvia com es dibuixen.
 * Drets: TOTS els herois i jugadors són inventats (noms propis, dibuix SVG propi). Res de personatges de Marvel/DC
 * ni de futbolistes reals; els equips es trien pels colors i la ciutat, sense escuts ni noms de club (marques registrades).
 */
(function () {
  'use strict';
  const OM = (window.OM = window.OM || {});
  OM.content = OM.content || {};

  // Títols dels herois: [català femení, català masculí, anglès].
  const HERO_TITLES = [
    ['Capitana', 'Capità', 'Captain'], ['Doctora', 'Doctor', 'Doctor'], ['Súper', 'Súper', 'Super'], ['Mestra', 'Mestre', 'Master'],
    ['Agent', 'Agent', 'Agent'], ['Professora', 'Professor', 'Professor'], ['Mega', 'Mega', 'Mega'], ['Guardiana', 'Guardià', 'Guardian'],
    ['Comandant', 'Comandant', 'Commander'], ['Exploradora', 'Explorador', 'Explorer'],
  ];

  // Noms de poder per món: [nom català, nom anglès, símbol del pit, poder en català, poder en anglès].
  // El nom de l'heroi és títol + nom de poder («Capitana Suma» / «Captain Plus»).
  const HERO_POWERS = {
    read: [
      ['Lletra', 'Letter', 'A', 'Coneix totes les lletres', 'Knows every letter'],
      ['Síl·laba', 'Syllable', 'pa', 'Uneix síl·labes com un trencaclosques', 'Puts syllables together like a puzzle'],
      ['Paraula', 'Word', 'Aa', 'Llegeix paraules en un llampec', 'Reads words in a flash'],
      ['Conte', 'Story', '❝', 'Explica contes que fan volar', 'Tells stories that make you fly'],
      ['Rima', 'Rhyme', '~', 'Troba paraules que rimen', 'Finds words that rhyme'],
      ['Llibre', 'Book', '▤', 'Obre llibres màgics', 'Opens magic books'],
      ['Accent', 'Accent', 'à', 'Posa els accents al seu lloc', 'Puts accents in the right place'],
      ['Interrogant', 'Question', '?', 'Sempre troba la pregunta bona', 'Always finds the right question'],
      ['Majúscula', 'Capital', 'M', 'Escriu lletres gegants', 'Writes giant letters'],
      ['Alfabet', 'Alphabet', 'ABC', 'Diu l\'abecedari d\'una tirada', 'Says the alphabet in one go'],
      ['Frase', 'Sentence', '¶', 'Construeix frases llarguíssimes', 'Builds very long sentences'],
      ['Poema', 'Poem', '♪', 'Fa poemes amb música', 'Makes poems with music'],
      ['Diccionari', 'Dictionary', 'D', 'Sap què signifiquen les paraules', 'Knows what words mean'],
      ['Punt', 'Dot', '.', 'Para les frases al moment just', 'Stops sentences at the right moment'],
      ['Lupa', 'Lens', 'L', 'Veu les lletres més petites', 'Sees the tiniest letters'],
      ['Tinta', 'Ink', 'T', 'Escriu sense cansar-se mai', 'Writes without ever getting tired'],
    ],
    math: [
      ['Suma', 'Plus', '+', 'Suma més ràpid que el vent', 'Adds faster than the wind'],
      ['Resta', 'Minus', '−', 'Resta sense equivocar-se', 'Subtracts without mistakes'],
      ['Deu', 'Ten', '10', 'Compta de deu en deu', 'Counts by tens'],
      ['Forma', 'Shape', '▲', 'Veu triangles i cercles pertot', 'Sees triangles and circles everywhere'],
      ['Mesura', 'Measure', '↔', 'Ho mesura tot d\'un cop d\'ull', 'Measures anything at a glance'],
      ['Doble', 'Double', '×2', 'Ho fa tot el doble de gran', 'Makes everything twice as big'],
      ['Meitat', 'Half', '½', 'Ho parteix tot en dues parts iguals', 'Splits anything into two equal parts'],
      ['Sèrie', 'Pattern', '◆', 'Endevina què ve després', 'Guesses what comes next'],
      ['Comptadora', 'Counter', '123', 'Compta fins a l\'infinit', 'Counts to infinity'],
      ['Hora', 'Clock', '12', 'Sap sempre quina hora és', 'Always knows the time'],
      ['Zero', 'Zero', '0', 'Fa desaparèixer números', 'Makes numbers vanish'],
      ['Cent', 'Hundred', '100', 'Arriba a cent en un salt', 'Jumps to a hundred'],
      ['Igual', 'Equal', '=', 'Equilibra totes les balances', 'Balances every scale'],
      ['Taula', 'Times', '×', 'Multiplica com un llampec', 'Multiplies like lightning'],
      ['Reparteix', 'Divide', '÷', 'Reparteix a parts iguals', 'Shares things out fairly'],
      ['Fracció', 'Fraction', '¾', 'Talla pastissos perfectes', 'Cuts perfect cakes'],
    ],
    en: [
      ['Hello', 'Hello', 'Hi', 'Parla anglès amb tothom', 'Speaks English with everyone'],
      ['Color', 'Color', '●', 'Diu tots els colors en anglès', 'Names every color'],
      ['Number', 'Number', '1 2', 'Compta en anglès fins a cent', 'Counts to a hundred'],
      ['Animal', 'Animal', 'Zoo', 'Parla amb els animals', 'Talks with animals'],
      ['Food', 'Food', 'Yum', 'Sap el nom de tots els menjars', 'Knows the name of every food'],
      ['Family', 'Family', 'Fam', 'Presenta tota la família', 'Introduces the whole family'],
      ['Weather', 'Weather', '☀', 'Sap si plourà o farà sol', 'Knows if it will rain or shine'],
      ['Body', 'Body', 'Me', 'Coneix cada part del cos', 'Knows every part of the body'],
      ['Song', 'Song', '♪', 'Canta cançons en anglès', 'Sings songs in English'],
      ['Story', 'Story', '❝', 'Llegeix contes en anglès', 'Reads stories in English'],
      ['Word', 'Word', 'W', 'Aprèn una paraula nova cada dia', 'Learns a new word every day'],
      ['Spell', 'Spell', 'ABC', 'Lletreja sense errors', 'Spells without mistakes'],
      ['Talk', 'Talk', 'Talk', 'Fa amics a tot el món', 'Makes friends all over the world'],
      ['Friend', 'Friend', '♥', 'Ajuda els amics a parlar', 'Helps friends to talk'],
      ['Play', 'Play', 'Go!', 'Juga en anglès', 'Plays in English'],
      ['Sound', 'Sound', '))', 'Pronuncia com un campió', 'Pronounces like a champion'],
    ],
    logic: [
      ['Enigma', 'Riddle', '?', 'Resol qualsevol endevinalla', 'Solves any riddle'],
      ['Pista', 'Clue', '!', 'Troba pistes amagades', 'Finds hidden clues'],
      ['Laberint', 'Maze', '⌗', 'Surt de tots els laberints', 'Escapes every maze'],
      ['Puzle', 'Puzzle', '◩', 'Encaixa totes les peces', 'Fits every piece'],
      ['Ordre', 'Order', '1→2', 'Ho posa tot en ordre', 'Puts everything in order'],
      ['Parella', 'Pair', '= =', 'Troba totes les parelles', 'Finds every pair'],
      ['Diferència', 'Difference', '≠', 'Veu totes les diferències', 'Spots every difference'],
      ['Clau', 'Key', 'K', 'Obre tots els panys', 'Opens every lock'],
      ['Codi', 'Code', '01', 'Desxifra missatges secrets', 'Cracks secret messages'],
      ['Mirall', 'Mirror', '◐', 'Ho veu tot del revés', 'Sees everything reversed'],
      ['Ombra', 'Shadow', '●', 'Endevina de qui és cada ombra', 'Guesses whose shadow it is'],
      ['Camí', 'Path', '→', 'Troba el camí més curt', 'Finds the shortest path'],
      ['Grup', 'Group', '▦', 'Classifica qualsevol cosa', 'Sorts anything into groups'],
      ['Intrús', 'Odd One', '✗', 'Caça l\'intrús de seguida', 'Catches the odd one out'],
      ['Simetria', 'Symmetry', '|', 'Fa dibuixos com un mirall', 'Draws like a mirror'],
      ['Detectiva', 'Detective', 'D', 'Pensa abans d\'actuar', 'Thinks before acting'],
    ],
    feel: [
      ['Cor', 'Heart', '♥', 'Entén com se senten els altres', 'Understands how others feel'],
      ['Calma', 'Calm', '~', 'Respira i es calma', 'Breathes and calms down'],
      ['Somriure', 'Smile', '☺', 'Encomana somriures', 'Spreads smiles'],
      ['Abraçada', 'Hug', '♡', 'Fa les millors abraçades', 'Gives the best hugs'],
      ['Amistat', 'Friendship', '∞', 'Fa amics de seguida', 'Makes friends right away'],
      ['Valentia', 'Courage', '★', 'S\'atreveix a provar coses noves', 'Dares to try new things'],
      ['Alegria', 'Joy', '☀', 'Alegra els dies grisos', 'Brightens grey days'],
      ['Paciència', 'Patience', '…', 'Sap esperar el seu torn', 'Waits for their turn'],
      ['Respir', 'Breath', '○', 'Respira com un globus', 'Breathes like a balloon'],
      ['Gràcies', 'Thanks', '✓', 'Sempre dona les gràcies', 'Always says thank you'],
      ['Ajuda', 'Help', '+', 'Ajuda qui ho necessita', 'Helps those in need'],
      ['Empatia', 'Empathy', '♡♡', 'Es posa al lloc dels altres', 'Walks in others\' shoes'],
      ['Somni', 'Dream', '☾', 'Té somnis bonics', 'Has lovely dreams'],
      ['Escolta', 'Listen', '))', 'Escolta amb atenció', 'Listens carefully'],
      ['Pau', 'Peace', '✿', 'Fa les paus després d\'una baralla', 'Makes peace after a fight'],
      ['Ànim', 'Cheer', '!', 'Anima tothom a no rendir-se', 'Cheers everyone on'],
    ],
    sci: [
      ['Lupa', 'Lens', '◎', 'Veu el que és petitíssim', 'Sees tiny things'],
      ['Imant', 'Magnet', 'U', 'Atrau tot el que és de ferro', 'Attracts everything made of iron'],
      ['Planeta', 'Planet', '●', 'Viatja pel sistema solar', 'Travels the solar system'],
      ['Llavor', 'Seed', '✿', 'Fa créixer plantes', 'Makes plants grow'],
      ['Aigua', 'Water', '≈', 'Coneix el cicle de l\'aigua', 'Knows the water cycle'],
      ['Volcà', 'Volcano', '▲', 'Sap com és la Terra per dins', 'Knows what is inside the Earth'],
      ['Llum', 'Light', '☀', 'Il·lumina la foscor', 'Lights up the dark'],
      ['Àtom', 'Atom', '⚛', 'Coneix les peces de tot', 'Knows what everything is made of'],
      ['Bitxo', 'Bug', '✱', 'Parla amb els insectes', 'Talks with insects'],
      ['Núvol', 'Cloud', '☁', 'Endevina el temps que farà', 'Predicts the weather'],
      ['Gel', 'Ice', '❄', 'Ho congela tot', 'Freezes everything'],
      ['Arrel', 'Root', 'Y', 'Cuida els arbres', 'Takes care of trees'],
      ['Energia', 'Energy', 'ϟ', 'Té energia per a tot el dia', 'Has energy all day'],
      ['Estel', 'Star', '★', 'Coneix totes les estrelles', 'Knows every star'],
      ['Pila', 'Battery', '±', 'Encén qualsevol aparell', 'Powers any machine'],
      ['Fulla', 'Leaf', '❦', 'Cuida el planeta', 'Protects the planet'],
    ],
    soc: [
      ['Brúixola', 'Compass', 'N', 'Mai es perd', 'Never gets lost'],
      ['Mapa', 'Map', '✕', 'Troba qualsevol lloc', 'Finds any place'],
      ['Muntanya', 'Mountain', '▲', 'Puja als cims més alts', 'Climbs the highest peaks'],
      ['Riu', 'River', '≈', 'Segueix els rius fins al mar', 'Follows rivers to the sea'],
      ['Ciutat', 'City', '▥', 'Coneix tots els carrers', 'Knows every street'],
      ['Història', 'History', '⌛', 'Viatja al passat', 'Travels to the past'],
      ['Poble', 'Village', '⌂', 'Coneix tots els veïns', 'Knows all the neighbors'],
      ['Festa', 'Party', '✦', 'Sap totes les festes de l\'any', 'Knows every festival of the year'],
      ['Tren', 'Train', '═', 'Viatja a tot arreu', 'Travels everywhere'],
      ['Pont', 'Bridge', '∩', 'Uneix pobles i persones', 'Connects towns and people'],
      ['Castell', 'Castle', '♜', 'Guarda els secrets antics', 'Keeps ancient secrets'],
      ['Mar', 'Sea', '~', 'Navega per tots els mars', 'Sails every sea'],
      ['Món', 'World', '◍', 'Coneix tots els països', 'Knows every country'],
      ['Calendari', 'Calendar', '31', 'Sap tots els dies i els mesos', 'Knows every day and month'],
      ['Veïna', 'Neighbor', '☺', 'Cuida el barri', 'Looks after the neighborhood'],
      ['Ruta', 'Route', '➜', 'Planifica totes les excursions', 'Plans every trip'],
    ],
    abac: [
      ['Àbac', 'Abacus', '⊟', 'Calcula movent boles', 'Calculates by moving beads'],
      ['Bola', 'Bead', '◆', 'Mou les boles com el vent', 'Moves beads like the wind'],
      ['Barra', 'Bar', '━', 'Sap quines boles compten', 'Knows which beads count'],
      ['Cinc', 'Five', '5', 'Val per cinc amics', 'Is worth five friends'],
      ['Desena', 'Ten', '10', 'Fa equips de deu', 'Makes teams of ten'],
      ['Columna', 'Column', '▥', 'Posa cada xifra al seu lloc', 'Puts every digit in its place'],
      ['Polze', 'Thumb', '↑', 'Puja boles a tota velocitat', 'Pushes beads up at full speed'],
      ['Índex', 'Index', '↓', 'Baixa boles amb un sol dit', 'Moves beads with one finger'],
      ['Memòria', 'Memory', '✦', 'Veu l\'àbac amb els ulls tancats', 'Sees the abacus with closed eyes'],
      ['Zero', 'Zero', '0', 'Sempre deixa l\'àbac net', 'Always clears the abacus'],
      ['Cadena', 'Chain', '∞', 'Encadena sumes i restes', 'Chains sums together'],
      ['Compte', 'Count', '#', 'No es descompta mai', 'Never loses count'],
    ],
    robot: [
      ['Codi', 'Code', '</>', 'Programa qualsevol robot', 'Programs any robot'],
      ['Bucle', 'Loop', '↻', 'Repeteix sense cansar-se', 'Repeats without getting tired'],
      ['Bit', 'Bit', '01', 'Parla en zeros i uns', 'Speaks in zeros and ones'],
      ['Engranatge', 'Gear', '⚙', 'Fa girar totes les màquines', 'Makes every machine turn'],
      ['Robot', 'Robot', '▣', 'Construeix robots amics', 'Builds friendly robots'],
      ['Sensor', 'Sensor', '))', 'Ho detecta tot', 'Detects everything'],
      ['Algorisme', 'Algorithm', '≡', 'Ordena els passos', 'Puts steps in order'],
      ['Pas', 'Step', '→', 'Avança pas a pas', 'Moves step by step'],
      ['Depura', 'Debug', '✓', 'Caça tots els errors', 'Catches every bug'],
      ['Circuit', 'Circuit', '⏚', 'Connecta tots els cables', 'Connects every wire'],
      ['Píxel', 'Pixel', '▦', 'Dibuixa amb quadradets', 'Draws with tiny squares'],
      ['Bateria', 'Battery', '▮', 'Mai es queda sense energia', 'Never runs out of power'],
      ['Senyal', 'Signal', '⇄', 'Envia missatges lluny', 'Sends messages far away'],
      ['Condició', 'If', 'if', 'Sap què fer en cada cas', 'Knows what to do in every case'],
      ['Xip', 'Chip', '▤', 'Pensa molt de pressa', 'Thinks super fast'],
      ['Antena', 'Antenna', 'Y', 'Capta tots els senyals', 'Picks up every signal'],
    ],
    art: [
      ['Pinzell', 'Brush', '✎', 'Pinta amb tots els colors', 'Paints with every color'],
      ['Color', 'Color', '●', 'Barreja colors nous', 'Mixes new colors'],
      ['Nota', 'Note', '♪', 'Canta totes les notes', 'Sings every note'],
      ['Ritme', 'Rhythm', '♩♩', 'Mai perd el ritme', 'Never loses the beat'],
      ['Dansa', 'Dance', '✧', 'Balla com ningú', 'Dances like nobody else'],
      ['Tambor', 'Drum', '◍', 'Toca el tambor amb força', 'Plays the drum loudly'],
      ['Escultura', 'Sculpture', '♙', 'Fa figures de fang', 'Makes clay figures'],
      ['Paleta', 'Palette', '◔', 'Té tots els colors a mà', 'Has every color at hand'],
      ['Melodia', 'Melody', '♫', 'Inventa cançons', 'Makes up songs'],
      ['Retrat', 'Portrait', '☺', 'Dibuixa cares que somriuen', 'Draws smiling faces'],
      ['Teatre', 'Theater', '☻', 'Fa riure tot el públic', 'Makes the audience laugh'],
      ['Guitarra', 'Guitar', '♬', 'Toca la guitarra', 'Plays the guitar'],
      ['Llapis', 'Pencil', '✐', 'Dibuixa sense parar', 'Draws nonstop'],
      ['Cançó', 'Song', '♪♪', 'Canta a cor', 'Sings in a choir'],
      ['Mosaic', 'Mosaic', '▦', 'Fa mosaics de colors', 'Makes colorful mosaics'],
      ['Tinta', 'Ink', '●', 'Dibuixa amb tinta màgica', 'Draws with magic ink'],
    ],
  };

  // Parelles de colors (cos, capa i màscara) dels herois.
  const HERO_COLORS = [
    ['#f08c1a', '#7c6cff'], ['#1fa36b', '#ffd23f'], ['#2f7cf6', '#ff5d8f'], ['#7c6cff', '#22b573'], ['#ff5d8f', '#2b2147'],
    ['#5c6b80', '#ffd23f'], ['#e0533c', '#2b2147'], ['#22b573', '#f08c1a'], ['#2f7cf6', '#ffd23f'], ['#7c6cff', '#ff5d8f'],
    ['#1fa36b', '#7c6cff'], ['#ff8a3d', '#2f7cf6'], ['#c2185b', '#ffd23f'], ['#00a6a6', '#ff5d8f'],
  ];
  const SKIN = ['#f6d2b0', '#e8b48c', '#c98d62', '#8d5a3b'];
  const HAIR = ['#3b2a1a', '#7a4a2a', '#2b2147', '#d9a441', '#1d1530', '#a0522d'];

  // Jugadors i jugadores inventats: nom (amb gènere) × cognom; cap combinació es repeteix dins d'un món.
  const FIRST = [
    ['Pau', 'm'], ['Laia', 'f'], ['Nil', 'm'], ['Aina', 'f'], ['Àlex', 'm'], ['Jana', 'f'], ['Iker', 'm'], ['Martina', 'f'],
    ['Marc', 'm'], ['Júlia', 'f'], ['Biel', 'm'], ['Abril', 'f'], ['Jan', 'm'], ['Noa', 'f'], ['Hugo', 'm'], ['Carla', 'f'],
    ['Leo', 'm'], ['Emma', 'f'], ['Pol', 'm'], ['Mia', 'f'], ['Arnau', 'm'], ['Lucía', 'f'], ['Oriol', 'm'], ['Paula', 'f'],
    ['Adam', 'm'], ['Berta', 'f'], ['Roc', 'm'], ['Irene', 'f'], ['Èric', 'm'], ['Mar', 'f'], ['Gerard', 'm'], ['Sara', 'f'],
    ['Joel', 'm'], ['Nora', 'f'], ['Max', 'm'], ['Ariadna', 'f'], ['Dani', 'm'], ['Clàudia', 'f'], ['Unai', 'm'], ['Alba', 'f'],
  ];
  const LAST = [
    'Roca', 'Costa', 'Ferrer', 'Vidal', 'Bosch', 'Soler', 'Pla', 'Pons', 'Sala', 'Puig', 'Serra', 'Font', 'Riera', 'Mas', 'Vila',
    'Casals', 'Camps', 'Prat', 'Bonet', 'Rovira', 'Mora', 'Torres', 'Gil', 'Navarro', 'Ribas', 'Valls', 'Comas', 'Sanz', 'Duran',
    'Marín', 'Oliver', 'Coll', 'Llobet', 'Badia', 'Arnau', 'Grau', 'Pujol', 'Cases', 'Miró', 'Segura',
  ];
  // Posició de cada lloc de la pàgina (plantilla de 12): porter, 4 defenses, 3 migcampistes, 3 davanters i entrenador.
  const SLOTS = [
    ['gk', 1], ['df', 2], ['df', 3], ['df', 4], ['df', 5], ['mf', 6], ['mf', 8], ['mf', 10], ['fw', 7], ['fw', 9], ['fw', 11], ['co', 0],
  ];
  const POS = {
    gk: ['🧤', 'Portera', 'Porter', 'Goalkeeper'], df: ['🛡️', 'Defensa', 'Defensa', 'Defender'], mf: ['🎯', 'Migcampista', 'Migcampista', 'Midfielder'],
    fw: ['⚡', 'Davantera', 'Davanter', 'Forward'], co: ['📋', 'Entrenadora', 'Entrenador', 'Coach'],
  };

  // Equipacions: ciutat, colors i el sobrenom popular de l'afició (sense escut ni nom del club): així els equips que comparteixen
  // ciutat (dos a Barcelona, tres a Madrid, dos a Sevilla i a València) es distingeixen. Primera 2026-27, Girona, Andorra i colors genèrics.
  // pat: 'tri' (tres franges verticals), 'stripes' (franges verticals), 'solid', 'band' (franja horitzontal), 'sash' (banda en diagonal), 'halves' (meitats).
  const TEAMS = [
    { id: 'bcn-bg', nick: 'culers', city: 'Barcelona', col: 'blaugrana', pat: 'stripes', a: '#a50044', b: '#004d98', sh: '#004d98' },
    { id: 'bcn-wb', nick: 'periquitos', city: 'Barcelona', col: 'blanc i blau', pat: 'stripes', a: '#ffffff', b: '#1d6ab3', sh: '#1d6ab3' },
    { id: 'mad-w', nick: 'merengues', city: 'Madrid', col: 'blanc', pat: 'solid', a: '#ffffff', b: '#ffffff', sh: '#ffffff', trim: '#c8a84b' },
    { id: 'mad-rw', nick: 'matalassers', city: 'Madrid', col: 'vermell i blanc', pat: 'stripes', a: '#cb2e2e', b: '#ffffff', sh: '#1b3a6b' },
    { id: 'mad-sash', nick: 'franja vermella', city: 'Madrid', col: 'blanc amb banda vermella', pat: 'sash', a: '#ffffff', b: '#e3001b', sh: '#ffffff' },
    { id: 'get', nick: 'azulones', city: 'Getafe', col: 'blau', pat: 'solid', a: '#1f5fbf', b: '#1f5fbf', sh: '#1f5fbf' },
    { id: 'bil', nick: 'lleons', city: 'Bilbao', col: 'vermell i blanc', pat: 'stripes', a: '#e3001b', b: '#ffffff', sh: '#111111' },
    { id: 'ss', nick: 'txuri-urdin', city: 'Sant Sebastià', col: 'blau i blanc', pat: 'stripes', a: '#ffffff', b: '#0067b1', sh: '#ffffff' },
    { id: 'vit', nick: 'babazorros', city: 'Vitòria', col: 'blau i blanc', pat: 'stripes', a: '#ffffff', b: '#0a4fa3', sh: '#0a4fa3' },
    { id: 'pam', nick: 'vermells', city: 'Pamplona', col: 'vermell', pat: 'solid', a: '#d0021b', b: '#d0021b', sh: '#0d2240' },
    { id: 'san', nick: 'racinguistes', city: 'Santander', col: 'blanc i verd', pat: 'solid', a: '#ffffff', b: '#ffffff', sh: '#111111', trim: '#009a44' },
    { id: 'cor', nick: 'blanc-i-blaus de Riazor', city: 'A Corunya', col: 'blau i blanc', pat: 'stripes', a: '#ffffff', b: '#1d58b8', sh: '#1d58b8' },
    { id: 'vigo', nick: 'cèltics', city: 'Vigo', col: 'blau cel', pat: 'solid', a: '#8ac3ee', b: '#8ac3ee', sh: '#ffffff' },
    { id: 'vlc-wb', nick: 'ratpenats', city: 'València', col: 'blanc i negre', pat: 'solid', a: '#ffffff', b: '#ffffff', sh: '#111111', trim: '#f39200' },
    { id: 'vlc-bg', nick: 'granotes', city: 'València', col: 'blaugrana', pat: 'stripes', a: '#a50a2c', b: '#1d3e91', sh: '#1d3e91' },
    { id: 'vil', nick: 'submarí groc', city: 'Vila-real', col: 'groc', pat: 'solid', a: '#ffe667', b: '#ffe667', sh: '#ffe667', trim: '#005187' },
    { id: 'elx', nick: 'franjiverds', city: 'Elx', col: 'blanc i verd', pat: 'band', a: '#ffffff', b: '#05843e', sh: '#ffffff' },
    { id: 'sev-w', nick: 'sevillistes', city: 'Sevilla', col: 'blanc i vermell', pat: 'solid', a: '#ffffff', b: '#ffffff', sh: '#ffffff', trim: '#d71920' },
    { id: 'sev-gw', nick: 'bètics', city: 'Sevilla', col: 'verd i blanc', pat: 'stripes', a: '#0bb363', b: '#ffffff', sh: '#ffffff' },
    { id: 'gir', nick: 'gironins', city: 'Girona', col: 'vermell i blanc', pat: 'stripes', a: '#d61f26', b: '#ffffff', sh: '#d61f26' },
    { id: 'and', nick: 'tricolors', city: 'Andorra', col: 'blau, groc i vermell', pat: 'tri', a: '#1f3f8f', b: '#ffd100', c: '#d0103a', sh: '#1f3f8f' },
    { id: 'mal', nick: 'boquerons', city: 'Màlaga', col: 'blau i blanc', pat: 'stripes', a: '#ffffff', b: '#2a73c9', sh: '#2a73c9' },
    // Colors genèrics (l'equip del barri o de l'escola): els pares poden escriure'n el nom.
    { id: 'g-green', city: '', col: 'verd', pat: 'solid', a: '#1fa36b', b: '#1fa36b', sh: '#ffffff', generic: true },
    { id: 'g-orange', city: '', col: 'taronja', pat: 'solid', a: '#f08c1a', b: '#f08c1a', sh: '#2b2147', generic: true },
    { id: 'g-violet', city: '', col: 'lila', pat: 'solid', a: '#7c6cff', b: '#7c6cff', sh: '#ffffff', generic: true },
    { id: 'g-black', city: '', col: 'negre', pat: 'solid', a: '#2b2b2b', b: '#2b2b2b', sh: '#2b2b2b', trim: '#ffd23f', generic: true },
    { id: 'g-yb', city: '', col: 'groc i blau', pat: 'halves', a: '#ffd23f', b: '#2f7cf6', sh: '#2f7cf6', generic: true },
    { id: 'g-rb', city: '', col: 'vermell i blau', pat: 'halves', a: '#e0533c', b: '#2f7cf6', sh: '#ffffff', generic: true },
    { id: 'g-pink', city: '', col: 'rosa', pat: 'solid', a: '#ff5d8f', b: '#ff5d8f', sh: '#ffffff', generic: true },
    { id: 'g-sky', city: '', col: 'blanc i blau cel', pat: 'stripes', a: '#ffffff', b: '#5bb7f0', sh: '#2b2147', generic: true },
  ];

  OM.content.albumThemes = { HERO_TITLES, HERO_POWERS, HERO_COLORS, SKIN, HAIR, FIRST, LAST, SLOTS, POS, TEAMS };
})();
