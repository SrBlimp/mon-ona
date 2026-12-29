# CLAUDE.md — El món de l'Ona

Instruccions per a Claude Code. Llegeix també **PROJECT_STATUS.md** (estat, historial de decisions, pendents i errors coneguts)
i, segons la tasca, els documents de `docs/`.

## Què és

Aplicació web educativa, gamificada i adaptativa perquè l'**Ona** (filla de l'autor, gairebé 5 anys el desembre del 2026, fa I4, començant a llegir)
aprengui **lectura en català**, **matemàtiques**, **anglès americà** i **raonament lògic** jugant, durant els propers anys (5–8 anys).
Ha de servir també per a altres infants (nom i nen/nena configurables). Publicada a GitHub Pages: <https://github.com/beprius/mon-ona>.

Autor/propietari: Josep Rius (usuari GitHub `beprius`). Idioma de treball: **català** (respostes, comentaris del codi, documentació i textos de l'app).

## Regles de treball (obligatòries)

1. **Respon en català.** Comentaris i documentació també en català.
2. **Canvis incrementals:** modifica només el que cal. No regeneris el projecte sencer. En acabar, llista exactament els fitxers modificats/nous.
3. **A cada canvi publicable, augmenta `VERSION` a `sw.js`** (format `om-vX.Y.Z`) **i `OM.VERSION` a `js/core/util.js`** (`'X.Y.Z'`, el que mostra Pares → Privacitat).
   Si afegeixes un fitxer JS/CSS: afegeix-lo a `index.html` (amb `?v=2`, en l'ordre de capes) **i** a `ASSETS` de `sw.js`.
4. **No es pot perdre mai el progrés de l'Ona.** No canviïs ni reordenis identificadors d'unitats (`id` a `curriculum.js`); les parades noves van al final
   de cada món, o bé s'insereixen enmig amb `added: 'X.Y'` (vegeu `docs/AMPLIAR.md`) perquè siguin les següents sense tancar-ne cap. Camps nous a l'estat → afegeix-los a `defaultState()` (`fillDefaults` els omple). Canvis d'estructura → augmenta `SCHEMA_VERSION`
   (ara **3**) i afegeix una migració `n → n+1` a `js/core/schema.js` (es fa instantània abans de migrar). Prova-ho (`tests/migration_v2.py` com a model).
5. **Seguretat Supabase:** a `js/config.js` només hi va la clau **publishable/anon**. **Mai** la `service_role` ni cap clau `secret`, enlloc.
   `js/config.js` es lliura **sempre ja omplert** amb les dades del projecte (vegeu més avall).
6. **Veu en català:** no facis servir el verb **«voler»** («vols», «vol»...) als textos parlats: la veu catalana de macOS llegeix «vols» com «volum».
   La **«l·l»** també es llegeix malament: evita-la als textos parlats nous (les que queden, `speech.spokenCa` les diu com una «l» sense canviar la pantalla).
   Reformula («Fem...?», «T'agradaria...?», «Prem... per...», «Si et ve de gust...»). El mateix per a qualsevol paraula que la TTS pronunciï malament.
7. **Textos d'en Marrac (el drac)** sempre bilingües amb `OM.L('català', 'English')`. El contingut que s'aprèn té llengua fixa
   (`{text:'gat', lang:'ca'}`, `{text:'cat', lang:'en'}`). Anglès **americà** (ortografia i veu en-US, mai en-GB). Sense veu catalana no es parla mai en castellà.
8. El nom i el gènere del drac són configurables: no escriguis «Marrac» ni «Fumet» a mà; fes servir els helpers d'`util.js`
   (`OM.pet`, `petName`, `petArt`/`PetArt` → «en Marrac»/«la ...», `dePet`, `perPet`, `PG`). El mateix per al nom i gènere de l'infant
   (article correcte: «de l'Ona», «d'en Pol», «de la Martina»).
9. Commits/push: només quan l'usuari ho demani. Si fas commit, missatge en català i amb la versió (p. ex. `v2.0.1: ...`).
10. Després de canvis rellevants, executa les proves que toquin (vegeu «Proves») i explica què s'ha provat i què no.

## Arquitectura (resum)

- **Sense frameworks ni compilació:** HTML + CSS + JavaScript vanilla, **scripts clàssics** (no mòduls ES) penjats de l'espai de noms global `OM`.
  L'ordre de càrrega d'`index.html` defineix les capes: `core (amb config.js abans de cloud.js) → content → ui/viz → engine → ui → screens → games → app.js`
  (`viz.js` es carrega abans dels generadors perquè aquests en fan servir les il·lustracions).
- **PWA** amb `sw.js`: *xarxa primer* (`fetch(req, {cache:'no-cache'})`), memòria cau només sense connexió (`caches.match(req, {ignoreSearch:true})`);
  instal·lació amb `new Request(u, {cache:'reload'})`, `skipWaiting` + `clients.claim`. `app.js` recarrega sola en `controllerchange`
  si la pantalla és `start`, `home` o `world`, i fa `reg.update()` en `visibilitychange`. Els `?v=2` d'`index.html` **no s'han de tocar**.
- **Persistència:** `StorageManager` (IndexedDB principal + mirall localStorage, sobre amb checksum FNV‑1a, 15 instantànies, còpia JSON/CSV).
  La resta de l'app només fa `OM.store.change(fn)`. Mode consulta: `OM.store.view()`/`endView()` (només lectura).
- **Veu «Ona» (v2.24):** `js/core/ona-voice.js` (`OM.onaVoice`), opcional i baixada pels pares; `speech.js` l'usa si està triada (`settings.voiceCa === OM.onaVoice.NAME`) i a punt.
  Els fitxers d'`assets/veu/` **no van a `ASSETS`** de `sw.js`. Pronúncies a corregir: taules `WORDS` (paraules) i `SOUNDS` (fonemes) de `js/core/ona-worker.js`, que s'actualitza amb l'app sense tornar a baixar la veu; si canvia un fitxer d'`assets/veu/`, carpeta nova (`ona-2`).
- **Núvol (Supabase, opcional si `config.js` és buit):** `js/core/cloud.js` (`OM.cloud`), supabase-js v2 UMD vendoritzat a `js/vendor/`,
  taules `children`, `progress`, `admins`, `account_admins` amb RLS a `supabase/schema.sql`, funcions `admin_list_children()` i `admin_progress_report()` (v2.22: informe per parades; l'administrador només el veu si la família té `settings.shareProgress`).
  Tres nivells (v2.21): superadministrador (`admins`, `cloud.isAdmin`), administrador (`account_admins`, `cloud.isManager`: només els comptes que ha creat) i família. *Local-first*: es desa en local i es puja
  (1,2 s després d'activitats, 8 s la resta; reintent cada 30 s). v2.10.1: abans de pujar es mira `saved_at` del núvol; si un altre dispositiu
  hi ha desat des de l'última sincronització (base a IndexedDB, `storage.getBase`), es fusionen les dues còpies (`js/core/merge.js`, a tres bandes);
  en obrir l'app, l'inici espera la comprovació (`cloud.startupSync`, màx. 8 s). No se sincronitzen veus, volum ni PIN.
- **Cursos (v2.2):** `profile.grade` (`i3`…`i5`, `p1`…`p6`) obligatori (pantalla `grade`; `ui.go` hi porta si falta). Cada parada té `g`
  (taula `GRADE_OF` de `curriculum.js` o `{ g: 'p3' }` al constructor); `C.units(area)` retorna curs anterior + curs + (opcional) següent;
  `C.areas()` els mons del curs; `settings.areaGrade` curs de cada món (Pares → «Curs de cada món»), `settings.showNext` reptes del curs següent.
  Mai es tanca una parada jugada. Mons: `read math en logic feel sci soc robot art` (v2.3: 🌱 el jardí de les emocions, I3–2n; v2.6: 🔬 ciència i 🗺️ la gent i els llocs; v2.7: 3r–4t a tots els mons i 🤖 el taller dels robots des de 4t, on passa la lògica; v2.8: 5è–6è i 🎨 l'art i la música, I3–6è; v2.18: 🧮 `abac`, l'àbac, I5–6è).
  Un món amb `path: true` (`abac`) és un **camí propi**: igual per a tots els cursos, sempre des de la primera etapa; `C.gradeOf` hi retorna `''`
  i no surt a «Curs de cada món». A I3–I4 només surt si els pares l'activen (`settings.showAbac`).
- **Prova de nivell i pràctica (v2.22):** `js/screens/practice.js` (`OM.practice`), a tots els mons. La prova de nivell només obre parades (`settings.startAt[món]`,
  que `C.isUnlocked`/`C.nextUnit` respecten) i no marca res com a jugat; la pràctica barreja lliçons ja jugades i no toca el progrés del camí.
  (v2.28) El botó 🎓 és fix al mapa (`#wplace`); es perdona un error per tram, es pot fer amb parades ja jugades i, si se supera tota, `settings.placeTop[món]`
  fa que Pares proposi el curs següent d'aquell món (`P.promo`/`P.promote` → `settings.areaGrade`). Mai no es canvia de curs sense un adult.
  El curs general es canvia sempre amb `C.setGrade(st, curs)`: un món avançat que el curs nou atrapa el torna a seguir.
  L'informe per parades (Pares → 🧭 Parades) llegeix `progress`, `history` i `mastery`: no desa res de nou.
- **Motor adaptatiu** (`js/core/adaptive.js`): model per concepte, nivells 1–5, Leitner (caixes de 0‑1‑2‑4‑7‑14‑30‑60 dies, `LEITNER_DAYS`). Una unitat pot tenir `lvlMin`;
  la sessió fa servir `max(dificultat, lvlMin)`. L'ajust ±2 per àrea (`settings.areaOffset`) es va retirar a la 2.3 (es conserva a l'estat, no s'aplica).
- **Generadors** (`OM.gen[...]`, a `js/engine/gen-*.js`) reben `{unit, concept, level, used}` i retornen un exercici JSON
  (`kind`, `say`, `prompt`, `options`, `answer`, `hint`, `praise`...). **Components** `OM.widgets[kind](ex, root, ctl)` → `{key, hint, reveal, destroy?, noAutoReveal?}`;
  criden `ctl.answer(correct, {el, silent})`. Helpers exportats de `widgets.js`: `_promptBox`, `_hit`, `_okBtn`.
- **Respondre (v2.29):** tocar tria i ✔ respon. Tot component amb respostes per triar fa servir `W._chooser(root, els, {say, answer})` (o `W._okFix(root, fn)` si ja té selecció pròpia); mai `ctl.answer` directament en tocar. Només són directes els jocs pas a pas (classificar, parelles, memòria, laberints, trencaclosques, pintar, fletxes).
  `W._optionSay` diu l'opció tocada tret que doni la resposta (`_givesAway`). Amb `settings.confirmTap === false` es respon en tocar.
- **Ajuda per llegir (v2.29):** `js/ui/readhelp.js` (`OM.readHelp.attach`) posa el botó als textos que en Marrac no diu, fins a 2n. Les opcions amb `say` es diuen en tocar-les, tret que això resolgui l'exercici (`givesAway` a widgets.js). `aided` a `Session.record`: estrella sí, pujar de nivell no.
- **Varietat a «Els números» (v2.29):** una parada nova de temps, mesura, posició o formes s'ha d'afegir a `NOT_NUM` (`variety.js`), o sortirà enmig de les sumes.
- **Panell de pares (v2.30):** `parents.js` té el menú (`GROUPS`), la configuració (`setG` + `.sg[data-g]`: un ajust nou va dins d'un grup), el compte i les còpies; `parents-progress.js` (`OM.parentsView`), les quatre pestanyes de progrés; `admin.js` (`OM.admin`), l'administració. Tot el que ve d'un altre compte s'ha d'escapar (`U.esc`) o passar per número. Les taules amb classe `cards` surten com a targetes al mòbil: cada `td` necessita `data-l`.
- **La casa (v2.29):** `merge.js` ajunta `house.items` peça a peça i `schema.js` (`recoverHouse`) hi torna el que consta a `owned`/`egg.hatched` i no hi és. Per això de la casa no se'n treu mai res: si algun dia es poden vendre o llençar mobles, s'han de canviar totes dues coses.
- **Varietat (v2.9):** `js/engine/variety.js` fa el pla de cada sessió (`base`/`maze`/`alt`) i transforma exercicis en laberint (`qmaze`)
  o bombolles (`qpop`) amb el mateix concepte; taula `MIX` de parades germanes per als jocs no transformables. Un generador nou de tipus
  `choice`, `sort`, `pairs`, `build` o `type` en té varietat automàticament; si n'és d'un altre tipus, afegeix-lo a `MIX`.
- **Interacció:** clic/toc, teclat (números, lletres, fletxes, Enter) i arrossegament amb **Pointer Events** (`touch-action:none`, llindar 10 px,
  zones +30 px). Tot exercici s'ha de poder fer **tocant** (triar i col·locar), sense arrossegar. Sense límits de temps; els errors no penalitzen
  (pista al 2n error, solució al 3r).

Mapa de fitxers detallat: `docs/ARQUITECTURA.md`. Com ampliar continguts, unitats, generadors, components, mons: `docs/AMPLIAR.md`.

```
index.html  sw.js  manifest.webmanifest  README.md  CLAUDE.md  PROJECT_STATUS.md  css/main.css
.nojekyll  .gitignore                                            (pendents d'afegir: vegeu PROJECT_STATUS.md §7)
js/core/     util schema merge storage store cloud ona-voice ona-worker speech sound adaptive rewards
js/content/  english catalan math logic more feel science society mid high plus-inf plus-prim plus-prim2 plus-prim3 constellations rewards-data album-themes curriculum   (dades pures)
js/engine/   gen-english gen-math gen-reading gen-logic gen-more gen-feel gen-early gen-sci gen-soc gen-mid gen-robot gen-high gen-art gen-plus gen-abac session variety
js/ui/       viz mascot fx core widgets widgets2 widgets3 readhelp abacus album-art
js/screens/  activity home media rewards bonus practice parents-progress admin parents
js/games/    minigames.js       js/app.js       js/config.js     js/vendor/supabase.js
assets/fonts/  assets/icons/  assets/veu/ona-1/
supabase/schema.sql   docs/*.md   tests/*.py  tests/supabase_mock.js  tests/README.md
```

## Configuració Supabase (valor actual de `js/config.js`)

```js
window.OM_CONFIG = {
  supabaseUrl: 'https://dxyacjoyurtdnlpprlbo.supabase.co',
  supabaseAnonKey: 'sb_publishable_p0giNGrExoRgOVdZJ9B1PQ_EMql6JBC',
};
```

Clau pública per disseny (la protecció la fa RLS). Els comptes de família els crea l'autor a mà a Supabase (Auth → Add user, *Auto Confirm*);
el registre públic està desactivat; el compte de l'autor és a `admins`.

## Proves

Playwright (Python) amb Chrome. Les proves de joc necessiten l'app **sense** Supabase: serveix una còpia amb `config.js` buit.

```bash
pip install playwright && playwright install chrome   # o CHROME=/ruta/a/chrome
python3 -m http.server 8000 &                         # projecte real (cloud_test, sw_update)
rm -rf /tmp/omlocal && cp -r . /tmp/omlocal && \
  printf "window.OM_CONFIG = { supabaseUrl: '', supabaseAnonKey: '' };\n" > /tmp/omlocal/js/config.js
(cd /tmp/omlocal && python3 -m http.server 8001 &)
cd tests
OM_URL=http://localhost:8001/index.html python3 gen_sweep.py     # exercicis de totes les parades (479 a la 2.8) → 0 errors
OM_URL=http://localhost:8001/index.html python3 solve_test.py    # 190 exercicis resolts amb clics
OLD_DIR=/camí/versió-anterior NEW_DIR=.. python3 migration_v2.py  # progrés de la versió anterior conservat (OLD_DIR: p. ex. `git worktree` d'un commit antic)
python3 sw_update.py       # imita la memòria cau de GitHub Pages (servidor propi al port 8010)
python3 cloud_test.py      # Supabase simulat (supabase_mock.js); intercepta **/js/config.js*
python3 sync_merge.py      # (v2.10.1) dos dispositius amb el mateix infant: res es perd, es fusiona; OM.merge amb i sense base
python3 css_audit.py       # classes sense estil (sense navegador)
OM_URL=http://localhost:8001/index.html python3 i4_stops.py      # parades inserides (v2.1): no es tanca res i la següent és la nova
OM_URL=http://localhost:8001/index.html python3 grade_test.py    # cursos (v2.2): pantalla del curs, regions, canvis de curs sense tancar res
OM_URL=http://localhost:8001/index.html python3 feel_test.py     # món de les emocions (v2.3): cursos, resolució, sense «voler», captures
OM_URL=http://localhost:8001/index.html python3 early_test.py    # parades noves d'I3 i I5 (v2.5): regió del curs, res tancat, resolució, captures
OM_URL=http://localhost:8001/index.html python3 worlds_test.py   # mons de ciència i gent i llocs (v2.6): cursos, exercicis vàlids, sense «voler», inici amb 7 mons
OM_URL=http://localhost:8001/index.html python3 mid_test.py      # cicle mitjà i robots (v2.7): cursos, exercicis vàlids ca/en, sense «voler», jugar-los, mòbil
OM_URL=http://localhost:8001/index.html python3 high_test.py     # cicle superior i art (v2.8); GRADES=i3,i4 ONLY=art per a les parades d'art d'infantil
OM_URL=http://localhost:8001/index.html python3 variety_test.py  # varietat de les parades (v2.9): tipus per parada, variants vàlides, resoldre laberints i bombolles
OM_URL=http://localhost:8001/index.html python3 plus_sweep.py   # (v2.11) parades noves de banc (385): exercicis vàlids a tots els nivells → 0 errors
OM_URL=http://localhost:8001/index.html python3 rewards_test.py  # (v2.12) drac que creix, cofres, àlbum per pàgines, botiga per nivell i temporada, fusió; captures a SHOTS=...
OM_URL=http://localhost:8001/index.html python3 rewards2_test.py # (v2.13) cel d'estrelles, ous, calendari del repte del dia, premis pactats, reptes de la setmana i cartes, fusió
OM_URL=http://localhost:8001/index.html python3 economy_test.py  # (v2.27) monedes, cofres i preus: simula sis mesos de joc; cal passar-la en canviar `ECO` (js/core/rewards.js) o els preus; SHOW=1 escriu la taula
OM_URL=http://localhost:8001/index.html python3 responsive_audit.py  # (v2.10) totes les parades a 6 mides (14 de disponibles amb VIEWS: ordinador, iPad, Android, iPhone; vertical/horitzontal) → 0 problemes; VIEWS=... GRADES=...
OM_URL=http://localhost:8001/index.html python3 tablet_test.py   # (v2.25) iPad i Android: veus, ajuda, teclat propi, tocs i pantalles que hi caben senceres
OM_URL=http://localhost:8001/index.html python3 drag_stuck.py    # (v2.13.2) arrossegar: cap peça flotant enganxada (DOM mogut, multitoc, blur, canvi de pantalla, fora de la finestra)
OM_URL=http://localhost:8001/index.html python3 sky_back.py      # (v2.13.2) el cel d'estrelles té «Tornar» (Trofeus amb la mateixa pestanya, casa) i no hereta .sky dels globus
OM_URL=http://localhost:8001/index.html python3 album_themes_test.py  # (v2.14) temes de l'àlbum (clàssic, superherois, futbol), tria d'equip, carta especial, fusió; captures a SHOTS=...
OM_URL=http://localhost:8001/index.html python3 house_tidy.py  # (v2.15) casa amb habitacions: endreçar, barrejar, desfer, portar a una altra habitació, paret per habitació (5 mides); captures a SHOTS=...
OM_URL=http://localhost:8001/index.html python3 ona_voice.py    # (v2.24) veu «Ona»: baixar-la, parlar, «ny», sense connexió, avaria, esborrar-la; captures a SHOTS=...
OM_URL=http://localhost:8001/index.html python3 spoken_ca.py   # (v2.23.1) «l·l» dita com «l» i històries del cel a la velocitat de sempre i amb silencis entre frases (sintetitzador simulat)
OM_URL=http://localhost:8001/index.html python3 login_test.py    # (v2.26) sessió caducada (l'infant continua jugant), compte deshabilitat, PIN oblidat, triar infant; llibreria real de Supabase, servidor simulat; captures a SHOTS=...
OM_URL=http://localhost:8001/index.html python3 praise_test.py   # (v2.26) elogis d'en Marrac: femení/masculí, ca/en, per món, sense «voler», sense repetir-se de seguida
python3 sessions_test.py   # (v2.17) dispositius amb la sessió oberta: llista, tancar-ne un, tancar els altres, sense SQL; Supabase simulat
OM_URL=http://localhost:8001/index.html python3 abac_test.py    # (v2.18) món de l'àbac: cursos, exercicis vàlids ca/en, jugar les 37 parades (v2.19: amics del 5 i del 10, nombres grans, càlcul mental, multiplicar i dividir; v2.20: milers, decimals, valor a les boles, comptador i aspecte clàssic), prova de nivell i pràctica (v2.22, també la lògica a la resta de mons), informe per parades, àbac lliure, pistes, pares; captures a SHOTS=...
OM_URL=http://localhost:8001/index.html python3 practice_test.py # (v2.22) prova de nivell, pràctica (només parades jugades) i informe a tots els mons; captures a SHOTS=...
OM_URL=http://localhost:8001/index.html python3 touch_test.py    # (v2.29) tocar tria i ✔ respon, recta i taula del 100, ajuda per llegir, «Següent aventura» a la vista; captures a SHOTS=...
OM_URL=http://localhost:8001/index.html python3 house_buy.py     # (v2.29) comprar un moble i triar habitació, ajuntar dos dispositius sense perdre'n cap, recuperar els perduts; captures a SHOTS=...
OM_URL=http://localhost:8001/index.html python3 parents_panel.py  # (v2.30) panell de pares i administració a cinc mides: resum, filtres, cerca, canvi d'infant i de contrasenya; captures a SHOTS=...
python3 roles_test.py       # (v2.21) superadministrador, administrador i família al panell; informe per parades per a l'administrador (v2.22); Supabase simulat
node --experimental-strip-types roles_db_test.mjs  # (v2.21) permisos: SQL en un PostgreSQL local (PGHOST...) + Edge Function real
# també: flow.py flow2.py parents_tour.py robust.py adapt.py instr_lang.py lang_all.py said.py case_problems.py name_test.py
```

`OM._dbg` exposa l'exercici actual (resposta correcta) per a les proves. Si afegeixes classes CSS que només fa servir el JS com a «ganxo»,
afegeix-les a `IGNORE` de `css_audit.py`. Mides de revisió visual: 1512×945 (MacBook, principal), 1180×820 i 820×1180 (iPad), 393×852 i 852×393 (iPhone vertical i horitzontal).
Responsive (v2.10): l'ordinador no ha de canviar mai; les regles de pantalla petita van dins de `@media (max-width: 1100px)`, `(max-width: 700px)` o `(max-height: 500px) and (orientation: landscape)` (iPhone girat).
Tauletes (v2.25): en horitzontal, regles dins de `(pointer: coarse) and (orientation: landscape) and (min-height: 501px) and (max-height: 760px)`. Al JS, `OM.touch()` i `OM.platform()`
(l'iPad es presenta com un Mac: no miris mai el `userAgent` sol), `util.onHover` en lloc de `mouseenter` (a l'iPad obligaria a tocar dues vegades) i `OM.tapText` per als textos «Click» que no passen per `OM.L`.

## Desplegament

GitHub Pages des de la branca `main`, carpeta arrel (`index.html` a l'arrel). Rutes relatives; `.nojekyll` a l'arrel.
Després de publicar, GitHub Pages pot trigar fins a ~10 min (memòria cau de 10 min). Recomanar sempre exportar una còpia JSON abans d'una actualització gran.

## Preferències de disseny i usabilitat

- Pensada primer per a **MacBook** (teclat + trackpad, Chrome o Safari 15+); també iPad i mòbil (a l'ordinador no ha de canviar res per culpa del responsive).
- Interfície infantil gran, colorida i clara; tipografies locals Fredoka (UI) i Andika (lectura). **Lletra de pal** (majúscules) configurable: `settings.letterCase` `auto|upper|lower`.
- Tot es pot fer sense saber llegir: instruccions parlades, botó 🔊 per repetir, 🐢 per a veu lenta, clic a en Marrac.
- Errors sense penalització, sense pressió de temps, sessions curtes, felicitacions variades.
- Privacitat: sense publicitat, analítica, rastrejadors, compres reals ni funcions socials; cap petició a tercers (fonts locals, supabase-js vendoritzat).
- Panell de pares protegit amb PIN (inicial 1234; barrera infantil, no seguretat).
- Les il·lustracions són emoji del sistema + SVG propis (mai imatges amb copyright ni personatges coneguts).
