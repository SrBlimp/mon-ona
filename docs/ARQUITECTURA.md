# Arquitectura

L'aplicació és un lloc estàtic (HTML + CSS + JavaScript sense frameworks ni passos de compilació).
Els scripts són clàssics (no mòduls ES) i pengen de l'espai de noms global `OM`, de manera que
funcionen igual a GitHub Pages, en un servidor local o instal·lats com a PWA. L'ordre de càrrega és
el d'`index.html`: cada capa només depèn de les anteriors.

## Estructura de fitxers

```
el-mon-de-lona/
├── index.html              Punt d'entrada (carrega els scripts en ordre)
├── manifest.webmanifest    PWA (instal·lació al Mac)
├── sw.js                   Service worker: xarxa primer (fitxers sempre al dia) i memòria cau sense connexió
├── .nojekyll               Evita el processament Jekyll de GitHub Pages
├── css/main.css            Tots els estils (interfície infantil + panell de pares)
├── assets/
│   ├── fonts/              Fredoka (interfície) i Andika (lectura), locals, llicència OFL
│   └── icons/              Icona SVG i PNG generades a partir de la mascota
├── js/
│   ├── core/               NUCLI (sense interfície)
│   │   ├── util.js         Utilitats, bus d'esdeveniments, hash, dates
│   │   ├── schema.js       Esquema de dades versionat, migracions, validació, sanejament
│   │   ├── merge.js        (v2.10.1) Fusió de dues còpies del mateix infant (dos dispositius), a tres bandes amb la base
│   │   ├── storage.js      StorageManager: IndexedDB + mirall localStorage + instantànies + còpies
│   │   ├── store.js        Estat en memòria, desament automàtic, temps d'ús
│   │   ├── ona-voice.js    Veu catalana pròpia «Ona» (baixada opcional, Web Worker a assets/veu/ona-1/)
│   │   ├── speech.js       Servei de veu ca-ES / en-US i reconeixement de veu opcional
│   │   ├── sound.js        Efectes i música sintetitzats amb Web Audio
│   │   ├── adaptive.js     Motor adaptatiu per concepte + repetició espaiada (Leitner)
│   │   └── rewards.js      Estrelles, monedes, XP, medalles, adhesius; etapes del drac, cofres, pàgines d'àlbum, adhesius màgics (v2.12)
│   ├── content/            CONTINGUTS EDUCATIUS (dades pures)
│   │   ├── english.js      16 temes de vocabulari, frases, cançons, converses, contes
│   │   ├── catalan.js      Lletres, dígrafs, paraules amb síl·labes, frases, contes
│   │   ├── math.js         Objectes, figures, monedes, hores en català
│   │   ├── logic.js        v2.0: animals amb característiques, objectes per funció, relacions, analogies, causa-efecte, històries, tangram, escenes
│   │   ├── more.js         v2.0: 3 contes nous, articles, plurals, contraris, famílies, comprensió lectora, temes d'anglès nous, preposicions
│   │   ├── mid.js          v2.7: continguts de 3r–4t (ortografia, gramàtica, comprensió, anglès, ciència, Catalunya, història)
│   │   ├── high.js         v2.8: continguts de 5è–6è i del món de l'art i la música
│   │   ├── plus-inf.js     v2.11: bancs de les parades noves d'infantil (I3–I5), contes i temes nous
│   │   ├── plus-prim.js    v2.11: bancs de les parades noves de 1r–2n
│   │   ├── plus-prim2.js   v2.11: bancs de les parades noves de 3r–4t
│   │   ├── plus-prim3.js   v2.11: bancs de les parades noves de 5è–6è
│   │   └── curriculum.js   Les 479 parades (v2.8) dels 4 mons (unitats) i les regles de desbloqueig
│   ├── engine/             MOTORS DE GENERACIÓ D'EXERCICIS
│   │   ├── gen-english.js  Escoltar i triar, veure i triar, sí/no, memòria, repetir, lletra que falta, escriure, frases
│   │   ├── gen-math.js     17 generadors (comptar, sumes, desenes, rellotge, monedes, problemes...)
│   │   ├── gen-reading.js  Lletres, consciència fonològica, síl·labes, paraules, frases, dictat
│   │   ├── gen-logic.js    v2.0: 38 generadors del món de la lògica
│   │   ├── gen-more.js     v2.0: generadors de les parades noves de números (m2.*), lletres (r2.*) i anglès
│   │   ├── gen-feel.js     v2.3: generadors del món de les emocions (fe.*)
│   │   ├── gen-sci.js      v2.6: món de la ciència (sc.*)
│   │   ├── gen-soc.js      v2.6: món de la gent i els llocs (so.*)
│   │   ├── gen-mid.js      v2.7: cicle mitjà 3r–4t (m3.* números, r3.* lletres, e3.* anglès, sc3.* ciència, so3.* gent i llocs)
│   │   ├── gen-high.js     v2.8: cicle superior 5è–6è (m5.*, r5.*, e5.*, sc5.*, so5.*, ro5.*)
│   │   ├── gen-art.js      v2.8: món de l'art i la música (ar.*)
│   │   ├── gen-plus.js     v2.11: generador genèric de bancs (`px`: pic, quiz, sort, order, pairs) i px.* procedimentals
│   │   ├── gen-abac.js     v2.18: món de l'àbac (àbac japonès: llegir, posar, sumar i restar amb boles, tutor pas a pas)
│   │   ├── gen-robot.js    v2.7: món dels robots (ro.*: programar, caçar l'error, bucles, condicions, sèries, deduccions)
│   │   ├── gen-early.js    v2.5: parades noves d'I3 i I5 (m.size, m.many, m.dice, m.ordinal, m.before, m.days, m.measure, r.vocab, r.long, r.same)
│   │   └── session.js      Sessions curtes amb dificultat ajustada exercici a exercici
│   ├── ui/                 COMPONENTS D'INTERFÍCIE
│   │   ├── core.js         Navegació, barra superior, diàlegs, teclat, pantalla completa, temps
│   │   ├── viz.js          Il·lustracions SVG (figures, rellotge, monedes, blocs base 10) i lletra de pal
│   │   ├── mascot.js       En Marrac (SVG animat i personalitzable) i frases de felicitació
│   │   ├── widgets.js      Components d'exercici: triar, escriure, ordenar, manipular, memòria, monedes, teclat, repetir, fletxes
│   │   ├── widgets2.js     v2.0: classificar, trobar, pintar, sudoku, programar, recorreguts, trencaclosques, tangram, recta, què falta, parelles, llums, base 10, posar l'hora
│   │   ├── readhelp.js     v2.29: «Ajuda'm a llegir» (per síl·labes) als textos que no es diuen
│   │   ├── abacus.js       v2.18: àbac interactiu (tocar, arrossegar, teclat), component `abacus` i pantalla de l'àbac lliure
│   │   └── fx.js           Confeti i efectes
│   ├── screens/            PANTALLES
│   │   ├── home.js         Inici, menú principal, mapa d'aventures, descans
│   │   ├── activity.js     Execució de lliçons, portes i repte diari; resultats
│   │   ├── media.js        Contes narrats, cançons, converses, biblioteca
│   │   ├── rewards.js      Botiga (nivell i temporada), mascota i camí de creixement, casa, trofeus/àlbum, cofres (OM.chestUI)
│   │   ├── bonus.js        (v2.13) Cel d'estrelles, ous, calendari del repte del dia, premis pactats, reptes de la setmana, cartes (OM.bonus)
│   │   ├── practice.js     (v2.22) Prova de nivell, pràctica fora del camí i informe per parades (tots els mons)
│   │   ├── parents-progress.js  v2.30: progrés al panell (resum, conceptes, parades, historial)
│   │   ├── admin.js        v2.30: pestanya «Administració»
│   │   └── parents.js      Panell de pares: menú, configuració, compte i còpies
│   ├── games/minigames.js  Plataformes, globus i laberint
│   └── app.js              Arrencada i registre del service worker
├── docs/                   Aquesta documentació
└── tests/                  Proves automàtiques (Playwright + Chrome)
```

## Capes i responsabilitats

```
 Continguts (content/*)  ──►  Generadors (engine/gen-*)  ──►  Exercici (objecte JSON)
                                     ▲                                │
                     nivell per concepte                              ▼
 Motor adaptatiu (core/adaptive) ◄── resultat ◄── Components (ui/widgets) ◄── Pantalla (screens/activity)
          │                                                           │
          ▼                                                           ▼
     Estat (core/store) ──► StorageManager (core/storage) ──► IndexedDB + localStorage ──► OM.cloud (Supabase, opcional)
```

- **Els continguts** són dades: afegir paraules o contes no requereix tocar cap altra capa.
- **Els generadors** reben `{unit, concept, level, used}` i retornen un objecte d'exercici independent de la interfície
  (`kind`, `say`, `prompt`, `options`, `answer`, `hint`...). Això permet provar-los de manera automàtica.
- **Els components** (`OM.widgets[kind]`) pinten l'exercici i informen de l'encert o l'error al controlador. Tots admeten clic, arrossegament opcional i teclat.
- **La pantalla d'activitat** compta errors i pistes, mostra pistes automàtiques al segon error i la resposta al tercer (sense penalitzar), i envia el resultat al motor adaptatiu.
- **La persistència** està aïllada darrere de `StorageManager`; la resta de l'app només crida `OM.store.change(fn)`.

## Format d'un exercici

```js
{
  kind: 'choice',                    // choice | type | build | tap | memory | coins | keyfind | repeat | arrows
  concept: 'en.animals', item: 'en:animals:cat',   // concepte (nivell) i element (repetició espaiada)
  say: [{ text: 'Escolta i toca el dibuix correcte.', lang: 'ca' }, { text: 'cat', lang: 'en' }],
  slow: [{ text: 'cat', lang: 'en', slow: true }], // botó 🐢
  prompt: { html: '...', sayBtn: [...] },
  options: [{ value: 'cat', html: '...', say: [...], key: null }], answer: 'cat',
  hint: [{ text: 'Pista: en català és gat.', lang: 'ca' }],
  praise: [{ text: 'cat', lang: 'en' }]
}
```

## Interacció amb teclat i trackpad

| Acció | Com |
|---|---|
| Triar una resposta | Clic, tecla numèrica (1-9) o la lletra/número de l'opció |
| Moure's entre botons | Fletxes del teclat (navegació espacial) i Tab |
| Confirmar | Enter |
| Ordenar fitxes | Clic a la fitxa (va al primer lloc buit), clic al lloc i després a la fitxa, o arrossegar; teclejar la lletra; Retrocés per desfer |
| Manipular objectes | Clic al munt o espai per afegir, clic a l'objecte o Retrocés per treure |
| Plataformes | ⬅️ ➡️ caminar, espai o ⬆️ saltar |
| Globus | Prémer la tecla de la lletra o el número |
| Laberint / direccions | Fletxes |
| Repetir instrucció | Botó 🔊 de la barra o clic a en Marrac |

L'arrossegament té un llindar de 10 px i zones de deixada ampliades 30 px, per no exigir precisió.

## Àudio

- `OM.speech.say([{text, lang}])` posa en cua frases, les divideix per evitar el tall de 15 s de Chrome,
  baixa la música mentre parla i té una xarxa de seguretat si el navegador no dispara `onend`.
- El primer clic («▶ Juguem!») desbloqueja l'àudio per complir les restriccions d'autoreproducció.
- `OM.L(català, anglès)` (a `util.js`) retorna cada frase d'en Marrac en l'idioma triat pels pares (`settings.fumetLang`); el contingut que s'aprèn es manté sempre en la seva llengua.
- `OM.enLang` (a `gen-english.js`) decideix l'idioma de les instruccions del món de l'anglès segons l'opció dels pares (`settings.enInstr`).
- Si no hi ha veu per a una llengua, el text es mostra a la bombolla d'en Marrac amb la icona 🔇 i no es parla.

## Compatibilitat

Provat amb Google Chrome (Chromium) en proves automàtiques. Per a Safari de macOS s'han evitat API no suportades
o s'han afegit alternatives: `webkitRequestFullscreen`, `webkitAudioContext`, `webkitSpeechRecognition`,
`-webkit-backdrop-filter`, `Intl.Segmenter` amb alternativa. Requereix Safari 15 o posterior (macOS Monterey+).
