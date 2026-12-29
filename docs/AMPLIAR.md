# Com afegir activitats i continguts

Després de qualsevol canvi, augmenteu `VERSION` a `sw.js` perquè els navegadors baixin els fitxers nous,
i, si voleu, executeu les proves (`tests/README.md`).

## Afegir paraules d'anglès

A `js/content/english.js`, dins del tema corresponent (ortografia americana!):

```js
w('flashlight', 'llanterna', '🔦'),
```

Les paraules s'introdueixen en l'ordre de la llista, així que poseu les més difícils al final. Per a colors,
números o dies podeu fer servir `{ color: '#hex' }`, `{ num: 7 }` o `{ text: 'MON', order: 1 }` en lloc de l'emoji.
També podeu afegir frases al tema: `{ en: 'I have a flashlight.', e: '🔦' }`.

## Afegir un tema d'anglès nou

1. A `english.js`, afegiu `T('music', 'Música', '🎵', [ ...paraules ], [ ...frases ])` a `themes`.
2. A `js/content/curriculum.js`, afegiu una parada al món de l'anglès: `en('en-music', 'music', 'Music', '🎵')`.

El concepte (`en.music`), el seu nivell, la repetició espaiada, el panell de pares i el mapa s'hi afegeixen sols.

## Afegir paraules catalanes

A `js/content/catalan.js`: `W('paraula', 'pa-ra-u-la', '🖼️', nivell)` amb les síl·labes **ortogràfiques**
(recordeu: `gor-ra`, `cot-xe`, `ga-lli-na`, `pi-nya`). El nivell (1-5) indica quan apareix.

## Afegir un conte

A `catalan.js` (`stories`) o `english.js` (`stories`):

```js
{ id: 'ca-story-9', lang: 'ca', level: 3, title: 'El núvol viatger', cover: '☁️',
  pages: [ { t: 'Un núvol petit volia veure el mar.', e: '☁️🌊' }, ... ],
  quiz: [ { q: 'Què volia veure el núvol?', opts: ['El mar', 'La lluna', 'Un tren'], a: 0 } ] }
```

Els contes en anglès porten també `ca` a cada pàgina (traducció) i a cada pregunta. Apareixen sols a la biblioteca;
per posar-los al mapa, afegiu `story('r-story-9', 'ca-story-9', '☁️')` a `curriculum.js`.

Les cançons (`songs`) i les converses (`conversations`) funcionen igual (`song(...)`, `talk(...)`).

## Afegir una unitat al mapa

Cada entrada de `curriculum.js` és una parada. Tipus disponibles:

```js
L('m-fractions', 'Fraccions', '🍕', 'math.fractions', 'm.fractions'),   // lliçó: concepte + generador
gate('m-gate-4', 'El castell del rei', '🏰'),                            // porta: repàs de les lliçons anteriors
game('m-jump3', 'jump', 'Salta i multiplica', '🦘'),                     // minijoc: jump | balloons | maze
story(...), song(...), talk(...)
```

L'ordre de la llista és l'ordre del mapa; cada parada es desbloqueja en acabar l'anterior. Si inseriu una parada nova entre dues que ja s'han jugat, les jugades no es tornen a tancar.

**Inserir parades noves enmig del mapa (perquè siguin les següents).** Afegiu `added: 'X.Y'` a cada parada inserida
(p. ex. `{ added: '2.1' }`) i poseu-les **darrere d'una parada que l'infant ja hagi jugat**. Llavors:
- la primera parada nova queda oberta i `nextUnit` la proposa abans que la resta (és la primera oberta sense jugar del mapa);
- les parades noves del mateix bloc s'obren una darrere l'altra;
- una parada antiga que ve just després del bloc nou mira la parada antiga anterior (`isUnlocked`), de manera que mai es tanca
  una parada que ja era oberta (p. ex. «Trencaclosques» continua oberta encara que davant hi hagi 4 parades noves).
Mai canvieu ni reordeneu els `id` existents. Prova: `tests/i4_stops.py` (també amb una còpia real: `OM_BACKUP=còpia.json`).

**Curs de cada parada (v2.2).** Cada parada pertany a un curs (`g`: `i3 i4 i5 p1 ... p6`), que és la regió del mapa on surt.
Les parades de la 2.0–2.1 el tenen a la taula `GRADE_OF` de `curriculum.js`; les noves el porten al constructor:
`L('m-frac', 'Fraccions', '🍕', 'math.frac', 'm3.frac', { g: 'p3' })`. L'infant veu el curs anterior (repàs, tot obert),
el seu curs (s'obre en ordre; la primera parada de la regió sempre és oberta) i, si els pares ho activen, el següent
(«Reptes per a valents»). Dins de cada regió l'ordre és el de la llista del món, així que una parada nova d'un curs pot anar
al final del món sense tocar res més. Un món només surt en els cursos `from`–`to` (`WORLD_GRADES`) i si té parades visibles.
Prova: `tests/grade_test.py`.

## Afegir un generador d'exercicis

Afegiu una funció a `OM.gen` (per exemple a `js/engine/gen-math.js`). Rep `ctx = { unit, concept, level, used }`
i retorna un exercici amb un dels components existents:

```js
G['m.fractions'] = (ctx) => {
  const n = ctx.level <= 2 ? 2 : 4;
  return {
    kind: 'choice',
    say: [{ text: 'Quina pizza està partida en ' + n + ' trossos iguals?', lang: 'ca' }],
    prompt: { html: '' },
    options: [ { value: 'a', html: '...' }, { value: 'b', html: '...' } ],
    answer: 'a',
    hint: [{ text: 'Compta els trossos.', lang: 'ca' }],
  };
};
```

Components disponibles (`kind`): `choice`, `type`, `build`, `tap`, `memory`, `coins`, `keyfind`, `repeat`, `arrows`.
Els camps de cadascun són a `js/ui/widgets.js`. Feu servir `ctx.level` (1-5) per graduar la dificultat i
`OM.adaptive.pickItems()` si el generador treballa amb elements concrets (paraules, lletres) i voleu repetició espaiada
(poseu-ne la clau a `item`).

### Textos d'en Marrac en dues llengües

Tot el que diu en Marrac es fa amb `OM.L('text en català', 'text in English')`, que tria la llengua segons l'opció dels pares.
El contingut que s'aprèn s'escriu amb la seva llengua fixa: `{ text: 'mama', lang: 'ca' }` per a lectura i
`{ text: 'apple', lang: 'en' }` per a anglès. Exemple: `say: [OM.L('Quina lletra falta a', 'Which letter is missing in'), { text: 'gat', lang: 'ca' }]`.
Si no poseu la versió anglesa, en Marrac dirà la frase en català.

## Parades de banc sense programar (v2.11)

La manera més ràpida d'afegir una parada és escriure un **banc** a `js/content/plus-*.js` (`OM.content.plus['id']`) i afegir
`X('id', 'Títol', '🎯', 'p3')` al final del món a `curriculum.js` (posa `g` i `added` sols). Tipus de banc (`k`):

- `pic`: `[emoji, pregunta ca, pregunta en, [e, ca, en] bona, [[e, ca, en], ...] dolentes]` · `en` (opcions dites en anglès), `qen` (frase anglesa per llegir), `wca`, `noText`, `showQ`.
- `quiz`: `[pregunta ca, pregunta en, [bona ca, en], [[dolenta ca, en], ...], emoji, (pista [ca, en])]` · `en` (tot en anglès: omple la 2a posició), `ca` (lectura en català: omple la 1a).
- `sort`: `{ q:[ca,en], bins:[[clau, e, ca, en]], items:[[e, ca, en, clau]] }`.
- `order`: `{ items:[{ ca, en, s:[[e, ca, en], ...] }] }` (els passos en ordre).
- `pairs`: `{ q, items:[[e, ca, en, e2, ca2, en2]] }` · `text: true` (paraula catalana escrita) o `'en'` (paraula anglesa escrita).

Un banc es pot reaprofitar amb un altre id: `X('m5-probs2', ..., { bank: 'm5-probs' })`. Tots aquests tipus tenen laberints i bombolles automàtics.
Recorda: textos parlats sense «voler» (fes servir «significa», «poden volar»...).

## Varietat dins de les parades (v2.9)

Cada sessió barreja el joc de la parada amb un laberint i unes bombolles del mateix contingut (`js/engine/variety.js`).
- Generadors de tipus `choice`, `sort`, `pairs`, `build` o `type`: tenen varietat automàticament (cal que les opcions tinguin `html` i `value`).
- Opcions molt grans (escenes, grups d'objectes) no hi caben: aleshores es fa servir la taula `MIX` (parades germanes del mateix tema i curs).
- Un generador d'un altre tipus (escenes, rellotges, codi...): afegeix la parada a `MIX` amb 1–2 parades germanes.
- Per desactivar-la en una sessió concreta: `new OM.Session(unit, { noVariety: true })`.
- Prova: `tests/variety_test.py`.


v2.11.1: el laberint barrejat només surt a les parades que retorna `OM.variety.hasMaze(unit)` (1 de cada 3 a infantil, 1 de cada 6 a 1r–3r, 1 de cada 10 a 4t–6è, comptades per món i curs en l'ordre del mapa; `MAZE_EVERY` a `variety.js`). A les altres, la posició `sib` fa servir un exercici d'una parada germana del mateix món i curs amb un altre tipus de joc.

v2.16: **cap tipus de joc més de 2 vegades per partida** (el laberint, 1). `plan()` posa el joc propi de la parada a la posició 0 i a una altra; la resta són `var`, i `Session.next` hi prova, per ordre de menys usades, `gap` (completar amb el teclat la lletra o el número que falta: component `gap` de `widgets3.js`), `tf` (sí o no: «És aquesta la resposta?»), `alt` (bombolles o pregunta), `sib` (parada germana, transformada si el seu joc ja ha sortit 2 vegades) i `maze` (només a les parades de `hasMaze`). El tipus de joc el dona `OM.variety.sig(ex)`. `gap` surt d'opcions numèriques, d'operacions i sèries amb un forat `<span class="... gap">?</span>`, de paraules (es treuen 1–2 lletres sense accent) i de `type` numèrics.

## Afegir un component d'exercici nou

Afegiu `OM.widgets.nomNou = function (ex, root, ctl) { ...; return { key(e), hint(level), reveal() }; }`.

v2.29: si el component té respostes per triar, no crideu `ctl.answer` en tocar: feu servir `OM.widgets._chooser` (tocar tria, ✔ respon) perquè un toc sense voler no compti com a error.
Crideu `ctl.answer(true|false, { el })` quan l'Ona respongui. La pantalla d'activitat s'encarrega de les pistes,
dels missatges, de la puntuació i del pas al següent exercici.

## Afegir una assignatura nova

1. Creeu `js/content/ciencies.js` i `js/engine/gen-ciencies.js` i afegiu-los a `index.html` i a `sw.js`.
2. A `curriculum.js`, afegiu un món a `worlds` (`id`, `title`, `icon`, `color`, `bg`, `deco`, `units`).
3. Afegiu l'àrea a `AREAS` de `curriculum.js` (des de la 2.3, `parents.js` i les medalles el reutilitzen; la resta fa servir `C.areas()`), un nom a
   `areaName`/`NAME`, un color a `COL`, els cursos a `WORLD_GRADES`, les regions a `REGIONS` i un estil `.world-ciencies` al CSS.
4. A `schema.js`, afegiu l'àrea a `progress` i a `areaOffset` (no cal migració: `fillDefaults` ho afegeix).
5. Afegiu una medalla del món a `rewards.js`, la columna de minuts al CSV de `parents-progress.js`, l'àrea a `ms` de `store.js` (resum del dia)
   i el món a `NEW` de `tests/i4_stops.py`. Exemple complet: el món 🌱 de les emocions (v2.3, `feel.js` + `gen-feel.js`, prova `tests/feel_test.py`).
   A l'inici, `.worlds.nN` reparteix N mons en una fila al MacBook.

## Ampliar el món de l'àbac (v2.18)

El món `abac` té `path: true`: un camí propi, igual per a tots els cursos, que sempre es comença per la primera etapa.

- Parada nova: `A('ab-xxx', 'Títol', 'emoji', 'concepte', 'p2')` **al final** del món (el curs hi fa només d'etapa: pàgina de l'àlbum) i una entrada
  amb el mateix id a `CFG` de `js/engine/gen-abac.js`: `cols` (columnes), rang de nombres, `modes` (`read`, `find`, `findzero`, `err`, `set`, `clear`,
  `flash`, `op`, `calc`, `move`, `errop`), `tip` (pista) i `steps` (passos del tutor, el primer exercici de la parada).
- Les sumes i restes directes (sense amics del 5 ni del 10) es comproven amb `canAdd`/`canSub`.
- (v2.19) Jocs nous: `pair`, `pairset`, `pairfind`, `pairerr` (amics del 5 o del 10; la parada porta `friend: 5` o `10`), `rule` (quin truc toca: `+5 −1`)
  i `mental` (només l'operació, sense àbac). Les operacions de les parades noves surten de `MAKE[id](L)`; `tech(d, b, s)` diu amb quin truc se suma
  o es resta `b` a una columna que té `d` (`direct`, `f5`, `f10`, `both`) i `kinds(a, b, s)`, els trucs d'una operació sencera. Una operació pot ser
  `['×', n]` o `['÷', n]`. El torn del tutor pot portar text propi (`turn.say`, `turn.txt`).
- (v2.22) Prova de nivell i pràctica (`js/screens/practice.js`): no cal fer res en afegir parades. Els trams surten sols (`OM.practice.groups(món)`: les etapes fins a cada porta
  als mons de camí propi; les lliçons del curs en trams a la resta) i només hi entren les lliçons amb generador (`kind: 'lesson'`) i no desactivada. Les sessions especials hereten
  d'`OM.Session` i poden tenir `after(res)` (pantalla final pròpia) i `again()` («Una altra vegada»), que `activity.js` crida si hi són.
- (v2.28) La prova fa les dues últimes lliçons de cada tram, des del primer que no s'ha acabat (`placeScript`). L'últim tram només hi entra si el món té curs següent (`nextGrade`),
  perquè superar-lo només serveix per proposar-lo als pares. `offerPlace` diu quan s'ofereix de paraula i amb el botó gros. Prova: `tests/practice_test.py`.
- (v2.20) Decimals: la parada porta `dec: 1` i fa servir els jocs `dec...` (`decread`, `decset`, `decfind`, `decflash`, `decop`, `deccalc`, `decresult`, `decmental`);
  els valors es guarden multiplicats per 10 (35 és el 3,5). A les primeres parades (`EARLY`), cada bola porta escrit el que val (`ex.beadVals`) i, amb una
  columna, hi ha el comptador de rodones (`ex.meter`). L'aspecte clàssic (`settings.abacLook = 'wood'`) només canvia colors, amb CSS (`.abacus.wood`).
- Cada nivell necessita prou modes perquè cap joc surti més de 2 cops per partida. Prova: `tests/abac_test.py`.

## Afegir articles a la botiga

A `js/screens/rewards.js`, afegiu entrades a `CATALOG` (o a `FURN` per als mobles). Per a barrets i complements
nous de la mascota, dibuixeu-los en SVG a `HATS`/`ACCS` de `js/ui/mascot.js`.

**Preus (v2.27).** Una activitat dona entre 8 i 14 monedes (`ECO`, a `js/core/rewards.js`). Qui en fa cinc al dia en guanya unes 100, amb els cofres i els premis. Orientació: 10–20, una
o dues activitats; 40–60, mig dia de joc; 80–120, un dia; 200 o més, objectes de nivell alt. Els cofres només regalen objectes de fins a `ECO.giftMax` monedes que encara no es tinguin.
Els de temporada són més barats perquè només es poden comprar unes setmanes. Després de canviar-ne algun, passeu `tests/economy_test.py`.

## Afegir medalles

A `js/core/rewards.js` → `MEDALS`: `{ id, icon, name, desc, test: (estat) => booleà }`.


## Novetats de la v2.0 per ampliar

- **Un món nou** és una entrada més a `worlds` de `js/content/curriculum.js` i el seu identificador a `AREAS`. Cal afegir-hi també
  el color i el nom al panell (`COL` i `NAME` a `js/screens/parents-progress.js`), els territoris (`TERRITORIES` a `js/screens/home.js`) i un fons
  (`.world-<id>` a `css/main.css`). Les dades antigues s'omplen soles gràcies a `fillDefaults` (no cal migració).
- **Repetir una mecànica amb més dificultat**: afegiu `{ lvlMin: 3 }` a la unitat; la sessió farà servir com a mínim aquest nivell.
- **Components nous** (`js/ui/widgets2.js`): `sort`, `spot`, `paint`, `sudoku`, `code`, `route`, `puzzle`, `fit`, `numline`, `peek`, `pairs`,
  `simon`, `base10`, `clockset`. Un generador només ha de retornar un objecte amb `kind` i les dades del component (vegeu exemples a
  `js/engine/gen-logic.js` i `js/engine/gen-more.js`), més `say`, `hint` i `praise` en català i anglès amb `OM.L(ca, en)`.
- Les proves `tests/gen_sweep.py` i `tests/solve_test.py` validen i resolen automàticament tots els generadors nous.
