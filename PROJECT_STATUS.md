# PROJECT_STATUS.md — El món de l'Ona

Estat a **8 de desembre de 2026** · versió **2.10.1** (`sw.js`: `om-v2.10.1`, `OM.VERSION = '2.10.1'`, `SCHEMA_VERSION = 3`).
Repositori: <https://github.com/beprius/mon-ona> (últim commit «new world and steps», 30‑11‑2026). Regles de treball: **CLAUDE.md**.

---

## 1. Objectius

- Que l'**Ona** (gairebé 5 anys, fa I4, començant a llegir) aprengui jugant **lectura en català**, **matemàtiques**, **anglès americà** i **raonament lògic**,
  i que l'app l'acompanyi dels 5 als 8 anys.
- Experiència **gamificada** (mapes d'aventura, recompenses, drac mascota) i **adaptativa** (cada concepte al seu nivell).
- Ús principal en un **MacBook** de casa; també tauleta i mòbil. Publicada gratis a **GitHub Pages**, sense servidor propi.
- Reutilitzable per a **altres infants i famílies** (nom, nen/nena, comptes de família a Supabase).
- **Mai perdre el progrés** de l'Ona entre versions ni entre dispositius.

## 2. Requisits funcionals (acumulats des de l'inici)

### Fases inicials (v1.x)
- Tres mons inicials: **lletres** (lectura en català, síl·labes ortogràfiques, lletra de pal), **números** i **anglès** (vocabulari per temes,
  frases, cançons, converses, contes), amb mapa de parades que es desbloquegen en ordre i **portes** de repàs.
- Exercicis **generats dinàmicament** a 5 nivells per concepte; repetició espaiada; sessions curtes; pistes progressives (veu + visuals),
  solució al 3r error, sense penalitzar ni límit de temps.
- **Veu** en català (`ca-ES`, Montse) i anglès americà (`en-US`, Samantha/Ava) amb Web Speech API de macOS; mai substituir el català per castellà;
  avís si falten veus; selecció de veus al panell. Reconeixement de veu opcional (desactivat per defecte).
- Contes narrats amb ressaltat de paraules i preguntes, cançons, converses, biblioteca. Minijocs: plataformes, globus, laberint.
- Recompenses: estrelles, monedes, XP, medalles, àlbum d'adhesius, botiga, mascota personalitzable (colors, barrets, complements), casa decorable,
  repte diari.
- **Primer accés:** demana nom de l'infant i nen/nena (article correcte a títols i frases); modificable a Pares → Configuració.
- **Panell de pares** amb PIN (1234 inicial; recuperació amb una multiplicació): resum, gràfics, calendari, conceptes assolits/a reforçar,
  recomanacions, historial, ajust de dificultat ±2 per àrea, desactivar parades, desbloquejar-ho tot, límit diari de minuts (pantalla de descans),
  música/efectes, veus i velocitats, tipus de lletra (`auto` / majúscules / minúscules).
- **Idioma d'en Marrac** configurable a tota l'app (català/anglès), independent del contingut que s'aprèn; idioma de les instruccions del món
  de l'anglès (`auto|ca|en`).
- **Persistència robusta:** IndexedDB + localStorage, checksum, instantànies (15), recuperació de dades corruptes, migracions versionades,
  exportació/importació JSON, CSV, restabliment amb «ESBORRAR».
- PWA instal·lable i funcional sense connexió.
- Problemes de sumar i restar amb històries (parada inserida sense tornar a tancar les ja jugades).

### Núvol i comptes (v1.5–v1.6)
- Sincronització amb **Supabase** (com l'app de l'electricista de l'autor): l'autor crea a mà els comptes de família (correu + contrasenya) i en
  reinicia les contrasenyes a Supabase; cada família afegeix/gestiona els seus infants des del panell; el compte de l'autor és **administrador** i
  veu tots els infants **només en lectura** (mode consulta).
- **Login obligatori per jugar** (v1.6.0): la primera pantalla demana correu i contrasenya; la sessió queda **recordada a l'ordinador** perquè no
  la torni a demanar a l'infant. Respostes de l'autor a les preguntes de disseny:
  1–3 ok (login a la pantalla d'inici; sessió persistent; selector «Qui juga avui?» / crear el primer infant);
  **4 b)** si hi ha progrés local previ, **preguntar sempre** si es vol pujar com a infant nou;
  **5 a)** en tancar sessió es **conserven les dades locals** (però no es pot jugar fins a tornar a entrar);
  6–7 ok (tancar sessió només des del panell amb PIN; sense connexió es pot jugar si ja hi havia hagut sessió).
- `js/config.js` es lliura sempre **omplert** amb la URL i la clau *publishable*; mai `service_role`/`secret`.

### Drac i veu (v1.6.3–v1.6.4)
- La mascota es diu **Marrac** (abans Fumet; migració automàtica del nom antic). Nom **i gènere** configurables (Pares → «El drac»).
- Cap text parlat amb el verb **«voler»** («vols» sona «volum» amb la veu catalana).

### Versió 2.0 (especificació completa de l'autor)
- **4 mons × 50 parades = 200**: nou **món de la lògica** (5 regions amb portes: vall dels colors, bosc dels misteris, muntanyes dels robots,
  illa dels pirates, castell de les estrelles); ampliació de números (26–50), lletres (33–50) i anglès (43–50). Llista: `docs/PARADES.md`.
- **Dificultat progressiva**: mecàniques repetides amb `lvlMin` creixent.
- **Responsive**: ordinador sense canvis; tauleta (2×2 mons) i mòbil (avís per girar a les activitats grans); controls tàctils als minijocs;
  tecles tocables a «Lletres al teclat».
- **Veu**: instruccions «toca» en pantalles tàctils; tot bilingüe amb `OM.L`.
- **Panell de pares**: progrés dels 4 mons (X/50, temps 30 dies, encerts), global X/200, evolució setmanal de la lògica, resultats per tipus
  d'activitat lògica i per tipologia, columna CSV `minuts_logica`.
- **Conservar el progrés de l'Ona** (25 parades de números fetes → la 26 oberta), compres, drac, casa, configuració, veus.

## 3. Requisits tècnics

- HTML/CSS/JS vanilla, scripts clàssics, espai de noms `OM`; sense dependències externes en temps d'execució (supabase-js vendoritzat, fonts locals).
- Compatible amb Chrome i Safari 15+ (alternatives `webkit*`); GitHub Pages amb rutes relatives i `.nojekyll`.
- Service worker *xarxa primer*; `?v=2` a `index.html` per al salt des del SW de la 1.6; recàrrega automàtica en canvi de versió.
- `SCHEMA_VERSION` 3; camps nous via `fillDefaults`; instantània abans de migrar o baixar del núvol.
- Supabase: RLS (cada família només les seves files; admin només lectura dels altres), `admin_list_children()`, local‑first; des de la 2.10.1, fusió de les còpies de dos dispositius (`js/core/merge.js`).

## 4. Decisions preses (i per què)

| Decisió | Motiu |
|---|---|
| Sense framework ni build | Publicar directament a GitHub Pages i que l'autor pugui editar fitxers a mà |
| IndexedDB + localStorage + instantànies | Resistència a corrupció i tancaments bruscos |
| Supabase local‑first, opcional | Jugar sense connexió; si `config.js` és buit, tot funciona en local |
| Registre públic desactivat; comptes creats per l'autor | Control total de qui hi accedeix |
| PIN no sincronitzat, ni veus/volum | Són preferències de cada dispositiu |
| Fonemes aïllats no es pronuncien | La TTS no ho fa bé: s'ensenya amb síl·labes i paraules ancoratge |
| Síl·labes ortogràfiques (`gor-ra`, `cot-xe`, `pi-nya`) | Criteri escolar català |
| Clau de configuració `settings.fumetLang` es manté amb el nom antic | Compatibilitat de dades (no reanomenar camps desats) |
| Parades noves sempre al final de cada món; ids immutables | No tancar ni perdre parades ja jugades |
| `SCHEMA_VERSION` no es va pujar a la 2.0 | Una còpia de la 2.0 es pot obrir també amb una 1.6 |
| Xarxa primer al SW + `?v=2` | Evitar barreges de fitxers vells/nous (error real a la 1.6.1) |
| `.pchart` en lloc de `.chart` | Conflicte CSS amb el gràfic SVG del panell |
| Tot exercici es pot fer tocant (sense arrossegar) | Accessibilitat i fiabilitat a tauletes |
| **Cursos (2.2):** l'app es fa per a tot infantil i primària (I3–6è), amb el currículum català (Decrets 21/2023 i 175/2022) | Decisió de l'autor (6‑12‑2026). Proposta i respostes: `/mnt/project-files/ampliacio-cursos/` (fora del repo) |
| Curs obligatori; sense «mode clàssic» | L'autor: «s'ha de poder configurar el curs de l'infant i a partir d'aquí hi pot haver una mica de marge amb el nivell». Internament, `grade: ''` només existeix abans de triar-lo |
| Mapa per regions de curs: curs anterior (repàs, obert) + curs actual (en ordre) + següent només si els pares ho activen | Opció B de la proposta i opció c) per als cursos superiors |
| Curs per àrea (`settings.areaGrade`); **l'ajust ±2 (`areaOffset`) es retira a la 2.3** | L'autor ho va trobar massa complex: «només triant el curs de cada món n'hi hauria prou». El marge el dona el curs de cada món i el nivell adaptatiu. Els valors antics es conserven a l'estat però `adaptive.difficulty` ja no els aplica |
| Canvi de curs només manual (Pares → Configuració) | Decisió de l'autor: sense proposta automàtica al setembre |
| No pujar `SCHEMA_VERSION` per al curs | Només camps nous (`fillDefaults`). Un dispositiu amb la 2.1 a la memòria cau rebutjaria un estat v4 del núvol |
| Columna `grade` a `children` opcional | Si no s'ha executat `supabase/v2.2-curs.sql`, l'app reintenta sense la columna; el curs viatja dins de l'estat |
| Mons nous previstos: emocions (I3–2n), ciència i gent i llocs (1r–6è), robots (3r–6è, s'hi passa la lògica a 4t), art i música; **sense castellà** | Decisions de l'autor |
| Parades d'I4 (2.1) inserides enmig del mapa amb `added` | L'autor volia que fossin les següents de l'Ona; van darrere de parades ja jugades i `isUnlocked` fa que les antigues que ja eren obertes no es tanquin |

## 5. Historial de versions

| Versió | Canvis |
|---|---|
| 1.0–1.4 | 3 mons, adaptatiu, veu, contes, minijocs, recompenses, panell de pares, persistència, nom/gènere, idioma d'en Fumet/Marrac, lletra de pal, problemes |
| 1.5.0 | Sincronització Supabase (famílies, infants, administrador, mode consulta) |
| 1.6.0 | Login obligatori a la pantalla d'inici, sessió recordada |
| 1.6.1 | Corregits blocs de base 10 invisibles («Desenes i unitats») i rellotges negres |
| 1.6.2 | SW: la versió nova quedava amb el CSS antic (memòria cau HTTP) → `cache:'reload'` |
| 1.6.3 | Drac → **Marrac**; textos parlats sense «vols» |
| 1.6.4 | Nom i gènere del drac configurables; migració de «Fumet» corregida (`inventory.pet`) |
| **2.0.0** | 200 parades, món de la lògica, 14 components nous (`widgets2.js`), responsive, panell ampliat, SW xarxa primer |
| 2.0.2 | Pantalla inicial amb núvol: en triar «Nen», el logotip ja diu «d'en Pol» (abans quedava «de la Pol»); `OM.artName`/`deName` accepten el gènere |
| 2.0.3 | Núvol: es puja **de seguida** en amagar o tancar l'app (abans s'esperava 8 s i en segon pla sovint no es pujava fins a tornar-la a obrir); `keepalive` si el cos < 60 KB; canvis fets durant una pujada es pugen tot seguit. **Indicador** discret a la barra (núvol amb ✓ verd / punts blaus si fa >2,5 s que està pendent / ! taronja si falla o no hi ha connexió); tocar-lo sincronitza (a les pantalles de joc només puja). Al mòbil ≤420 px substitueix ⛶. Prova: `tests/cloud_indicator.py` |
| 2.0.4 | Repàs (Leitner): els exercicis de classificar i memòria (`sort`, `peek`...) fan servir `items` per a fitxes-objecte i es desaven al repàs amb la clau «[object Object]». Ara `Session.record` i `srsRecord` només accepten claus de text, i `schema.sanitize` esborra la clau corrupta en carregar, importar o baixar del núvol (no es pot atribuir a cap concepte; la resta del progrés queda igual; sense canvi de `SCHEMA_VERSION`). Prova: `tests/srs_keys.py` |
| 2.16.0 | **Més varietat dins de cada parada** (petició de l'autor: en una parada hi havia 4 activitats de separar vocals i consonants). Ara cap tipus de joc surt més de **2 vegades** per partida (el laberint, 1): el joc propi de la parada hi és 2 vegades i la resta són altres maneres de jugar el mateix contingut. Joc nou **completar amb el teclat** (component `gap`): escriure la lletra o el número que falta en una paraula, una operació (3 + 4 = ▢) o una sèrie, amb el teclat físic o tocant les tecles de la pantalla. Joc nou **sí o no** («És aquesta la resposta?»). Les parades germanes es transformen si el seu joc ja ha sortit prou. ~4 tipus de joc per partida de 6 (abans ~3), ~78 % dels exercicis continuen sent del concepte de la parada. Sense canvis a l'estat. `variety_test.py` comprova també que res es repeteix més de 2 vegades. |
| 2.17.0 | **Dispositius amb la sessió oberta** (petició de l'autor). A Pares → Compte i infants, llista dels ordinadors, tauletes i mòbils on s'ha entrat amb el compte (navegador · sistema, últim ús, entrada; «aquest dispositiu» marcat), amb un botó per tancar-ne un i un altre per tancar-los tots menys aquest (`auth.signOut({ scope: 'others' })`). La llista i el tancament d'un de concret necessiten `supabase/v2.17-sessions.sql` (funcions `my_sessions` i `revoke_my_session`, security definer, només sessions del propi compte; també a `schema.sql`); sense, hi ha un avís i el botó de tancar-los tots funciona igual. Un dispositiu tancat deixa de sincronitzar quan renova la sessió (≤ 1 h) i demana tornar a entrar; les dades locals es mantenen. L'iPad amb Safari es presenta com a Mac (surt «Mac o iPad»). Sense canvis a l'estat. Prova `tests/sessions_test.py`. |
| 2.18.0 | **Món de l'àbac, fase 1** (idea d'un pare que fa servir l'app). Àbac japonès interactiu (tocar, arrossegar o teclat), tutor pas a pas a la primera activitat de cada lliçó, **àbac lliure** (1–7 columnes) i 12 parades en 2 etapes: conèixer l'àbac i sumes i restes directes. Món de camí propi (`path: true`), d'I5 a 6è; a I3–I4 s'activa a Pares (`settings.showAbac`). Material genèric i original, sense res de cap marca d'extraescolars. Cap id existent canviat i `SCHEMA_VERSION` igual (3). Prova: `tests/abac_test.py` |
| 2.19.0 | **Món de l'àbac, fases 2 i 3** (contribució externa). 22 parades noves en 5 etapes (34 parades en 7 etapes): amics del 5, amics del 10 (i tots dos alhora), nombres grans (centenes, dues i tres xifres, cadenes llargues), l'àbac al cap (memòria i càlcul mental) i multiplicar i dividir. Mateix generador (`abac`) i mateix component: jocs nous `pair`, `pairset`, `pairfind`, `pairerr`, `rule` (quin truc toca) i `mental`; `tech`/`kinds` trien operacions que es fan de debò amb el truc de cada parada, i la pista diu el truc («Per sumar 4: suma 5 i treu 1»). Tutor a la primera activitat de cada lliçó, com a la fase 1. Medalla nova en obrir l'última porta. Cap id existent canviat, les parades noves van al final i `SCHEMA_VERSION` igual (3). Prova: `tests/abac_test.py` (34 parades) |
| 2.14.0 | **Temes de l'àlbum** (petició de l'autor). Pares → Configuració → Àlbum: tema per infant `settings.albumTheme` (`classic` adhesius, `heroes` superherois, `football` cromos), equip `settings.team` (20 equips de Primera 2026-27 + Girona i Andorra per **ciutat, colors i sobrenom de l'afició**, amb cercador, i 8 colors genèrics), nom de l'equip opcional `settings.teamName` i aspecte de l'infant a la carta especial `settings.albumLook`. **Drets:** tots els herois i jugadors són inventats (noms combinats i SVG propi); res de Marvel/DC, futbolistes reals, escuts ni noms de club. Els adhesius continuen lligats a les parades: canviar de tema no fa perdre res. Heroi = títol + poder del món (`HERO_POWERS`, noms únics per món); jugador = nom + cognom únics per món i posició segons el lloc a la pàgina (porter… entrenador). Pàgina plena → carta especial de l'infant amb el drac. Resultats: «Heroi nou» / «Cromo nou». Fitxers nous `js/content/album-themes.js` i `js/ui/album-art.js`; prova nova `tests/album_themes_test.py`. Inclou la 2.13.2 (arrossegament que es quedava enganxat a Chrome i botó «Tornar» al cel d'estrelles). |
| 2.14.1 | **Administració: configuració de cada infant** (petició de l'autor). A Pares → Compte i infants → «Administració: tots els infants», sota cada infant surt una fila de xips (només lectura): nom i gènere del drac, tema de l'àlbum (i equip/nom de l'equip si és futbol), idioma del drac i de les instruccions d'anglès, tipus de lletra, cursos diferents per món, reptes del curs següent, parades obertes/desactivades, límit diari, reconeixement de veu i versió de l'app. El curs de la taula és el de l'estat (`profile.grade`) si n'hi ha. `cloud.adminSettings(ids)` llegeix de `progress` només `state->profile`, `state->settings`, `state->inventory->pet` i `state->appVersion` (RLS ja ho permet als administradors): **cap canvi a Supabase**. El mock admet camins JSON a `select`; `cloud_test.py` ho comprova (captura `tests/cloud_admin_list.png`). |
| 2.15.0 | **La casa té habitacions i es pot endreçar** (petició de l'autor: la casa de l'Ona era plena, ~45 objectes amuntegats). 🛋️ La sala, 🛏️ el dormitori i 🌳 el jardí, amb pestanyes i fletxes ◀ ▶; cada habitació té la seva paret i terra (`house.rooms[r]`; la sala continua amb `house.wall/floor`). Els objectes tenen `r` (habitació; sense `r` = sala, per això tot el que ja hi havia queda a la sala) i en tocar-ne un es pot «🚪 Portar» a una altra habitació (cau en un lloc lliure). Les compres i les criatures noves van a l'habitació on s'és (`house.room`). Botons per habitació: **🧹 Endreçar** (files sense solapar-se: els de terra des de baix, els que pengen o volen a dalt, els iguals junts; no tapa la finestra/sol ni en Marrac, que es mesuren a la pantalla), **🎲 Barrejar** (llocs lliures a l'atzar) i **↩️ Desfer** (un pas, s'esborra si es mou res a mà). Amb massa objectes la graella s'atapeeix i en Marrac suggereix portar-ne a una altra habitació; al mòbil els mobles es fan més petits amb més de 10/16 objectes. Prova nova `tests/house_tidy.py` (5 mides). |
| 2.13.1 | **Tió de Nadal dibuixat** (petició de l'autor: l'emoji 🪵 era només un tronc). L'objecte de temporada «Tió» (`furn-s0`) té un SVG propi (`TIO_SVG`: tronc amb cara somrient, barretina, manta i potes) a la botiga, la casa i els cofres (camp `svg` dels objectes, `icoHtml`). |
| 2.13.0 | **Recompenses, fase 2** (D, E, G, H, I, J). **D. El cel d'estrelles** (pantalla `sky`, des de la casa, els trofeus i els resultats): 10 constel·lacions pròpies (`js/content/rewards-data.js`, `SKY`) que s'encenen amb el total d'estrelles (20…850); cada una que s'encén jugant dona un cofre (les que ja tocaven pel progrés anterior s'encenen sense cofre). **E. Ous**: cada 6 activitats neix una criatura (16, `CREATURES`) que va a la casa; l'ou es veu a la casa i als resultats (`state.egg`). **G. Calendari del repte del dia** (`state.dailyLog`, recuperat de l'historial): punts de la setmana al botó de l'inici; 5 dies d'una setmana (dl–dg) = 30 monedes i un cofre (`state.weeks`). **H. Celebració més viva**: monedes i estrelles que volen als comptadors, el drac balla, rètol de nivell nou i espurnes a les medalles. **I. Premis pactats** (Pares → 🎯 Premis, `state.goals`): fins a 3 en marxa, compten les estrelles des que es creen; l'infant en veu el progrés a l'inici i als trofeus i, en arribar-hi, els pares el marquen com a lliurat. **J. 3r–6è**: 3 reptes de la setmana (els mateixos per a tota la setmana, `WEEKLY`) amb un cofre cadascun, i 33 cartes de curiositats (`CARDS`) que surten dels cofres en lloc dels adhesius màgics. Fitxers nous `js/content/rewards-data.js` i `js/screens/bonus.js`. 7 medalles noves. Camps nous a `defaultState`, `sanitize` i `merge.js` (unions; premis per identificador); sense canvi de `SCHEMA_VERSION`. Prova nova `tests/rewards2_test.py`. |
| 2.12.0 | **Recompenses més atractives, fase 1** (pla A–J aprovat per l'autor, «tot, per fases»). **A. El drac creix**: 5 etapes segons el nivell (`OM.rewards.STAGES`: dragonet 1, petit 4, jove 7, gran 11, llegendari 16): mida, cresta, ales grans, banyes d'or i aura; camí de creixement a la pantalla del drac; celebració un sol cop (`inventory.pet.grown`), també per a qui ja jugava. **B. Cofres sorpresa** (`state.chest`): cada 3 activitats, el primer repte del dia i cada pàgina d'àlbum plena; premi aleatori sempre bo (adhesiu màgic, objecte de la botiga ≤60 o monedes); botó a resultats, inici i trofeus. **C. Àlbum** per món i pàgines de 12 parades del curs (en ombra les que falten), pàgina plena = +20 monedes i un cofre (`state.album`); 30 **adhesius màgics** (`state.magic`). **F. Botiga que creix**: 52 objectes nous, la majoria amb nivell mínim (es veuen bloquejats amb «Nivell N») i de temporada (Nadal, Carnaval, Sant Jordi, estiu, Castanyada). 7 medalles noves. Camps nous a `defaultState`, `sanitize` i `merge.js` (comptadors sumats, unions); sense canvi de `SCHEMA_VERSION`. Prova nova `tests/rewards_test.py`. |
| 2.11.1 | **Menys laberints barrejats** (petició de l'autor: «ens hem passat amb els laberints»). Abans de la 2.11.1, 805 de 859 parades barrejaven 1 o 2 laberints a cada partida; ara només **172 parades**, sempre les mateixes i repartides pel mapa (`OM.variety.hasMaze`): **1 de cada 3** a infantil, **1 de cada 6** a 1r–3r i **1 de cada 10** a 4t–6è, amb **un sol** laberint per partida. A la resta de parades, la posició nova `sib` hi posa un exercici d'una altra parada del mateix món i curs amb un altre tipus de joc (`session.js`), i la varietat es manté (2,8–3,0 tipus de joc per parada de I3 a 4t). Les 9 parades que són laberints no canvien. Prova `variety_test.py` actualitzada. |
| 2.11.0 | **Més parades a tots els cursos** (petició de l'autor: l'Ona s'acaba les d'I3–I4 i hi juguen infants d'altres cursos). **385 parades noves**, totes amb `added: '2.11'` al final de cada món (res no es tanca, cap identificador antic canviat): I3 +30, I4 +60, I5 +70 (5/10/10 per món) i 5 per món i curs de 1r a 6è (+225, inclosa la lògica de 3r, que no en tenia cap de pròpia). Generador genèric nou `js/engine/gen-plus.js` (`px` + bancs `pic`, `quiz`, `sort`, `order`, `pairs`; procedimentals `px.countdown`, `px.makeN`, `px.domino`, `px.share`, `px.fingers`, `px.counttype`, `px.myname`, `px.sameinit`, `px.cmpsign`, `px.numseq`, `px.missingop`) i continguts a `js/content/plus-inf.js` (infantil), `plus-prim.js` (1r–2n), `plus-prim2.js` (3r–4t) i `plus-prim3.js` (5è–6è): 9 contes catalans nous (`ca-story-12`…`20`), 6 contes en anglès (`en-story-7`…`12`), temes d'anglès nous. Tot és de tipus choice/sort/build/pairs: laberints i bombolles automàtics (variety.js; `MIX` per a la resta). Prova: rastreig de 25.550 exercicis de les parades noves sense errors. |
| 2.10.1 | **Sincronització segura entre dispositius** (l'autor va veure que el resum d'un infant, consultat com a administrador, només tenia el dia d'avui). Causa: en obrir l'app, `store.init` desa l'estat i en posa `updatedAt` a «ara», i `syncActive` comparava aquesta data amb la del núvol: el local semblava sempre més nou i es pujava sense baixar mai; un segon dispositiu trepitjava la partida del primer (ve de la 2.0, `cloud_test.py` no ho veia perquè posava la data del núvol en el futur). Ara: base de sincronització per infant (`storage.putBase/getBase`), comprovació de `saved_at` abans de cada pujada i fusió a tres bandes (`js/core/merge.js`); l'inici espera la comprovació del núvol (`startupSync`, «☁️ Un moment…», màx. 8 s); a mig joc la fusió s'ajorna fins al mapa; canviar d'infant fusiona la còpia del dispositiu amb la del núvol. També: el dia compta en fer una activitat (abans només en obrir l'app) i un desament lent ja no endarrereix 8 s la pujada d'una activitat. Prova nova `tests/sync_merge.py` (amb la 2.10.0 reprodueix la pèrdua) |
| 2.10.0 | **Interfície adaptable a tauleta i mòbil** (petició de l'autor: jugable a iPad i iPhone, vertical i horitzontal, sense perdre el focus d'ordinador). Només CSS (més 1 línia de `widgets2.js`): a l'ordinador no canvia res (captures abans/després idèntiques a 1512, 1280 i 1920 px). **iPhone en horitzontal** (alçada ≤ 500 px): fa servir les mides compactes del mòbil; barra i capçalera primes; en Marrac en una columna pròpia a l'esquerra (no tapa mai respostes); a les preguntes amb respostes i a les d'escriure, enunciat a l'esquerra i respostes a la dreta; minijocs amb els botons tàctils al costat; contes (dibuix i text de costat), cançons, converses, en Marrac i la casa en dues columnes; inici amb 4 mons per fila més baixos; finestres (PIN) compactes; trencaclosques escalat també per l'alçada. **iPhone vertical**: teclat de «Lletres al teclat», memòria, laberints de dreta i esquerra, números llargs (milers, decimals), «Quina peça falta?» i bucles ja no surten de la pantalla. **iPad**: teclat i memòria a l'iPad mini; files de 6+ respostes en dues files a l'iPad horitzontal. Osca i barra d'inici de l'iPhone (`env(safe-area-inset-*)`), alçada real de pantalla (`100dvh`). També els laberints i les bombolles de la 2.9. Prova nova `tests/responsive_audit.py`: totes les parades i pantalles a 9 mides, 0 problemes |
| 2.9.0 | **Parades variades i laberints** (petició de l'autor: l'Ona s'avorria perquè cada parada era sempre el mateix joc). Capa nova `js/engine/variety.js`: cada sessió barreja el joc propi de la parada amb un **laberint** i unes **bombolles** fetes amb el mateix contingut, concepte i nivell (infantil–4t: ≥3 tipus en 6 exercicis; 5è–6è menys varietat). Laberints de tot: portar el drac fins a la resposta bona (números, lletres, paraules, anglès...), laberint amb **sortides** i targetes quan les respostes són frases, recollir **peces en ordre** (síl·labes, històries, seqüències) i **lletres** d'una paraula (dictats). Els exercicis de classificar/aparellar/ordenar es converteixen en «On va això?», «Quin va amb aquest?» i «Quina peça falta?». Les parades amb jocs que no es poden transformar (escenes, rellotges, codi, sudokus...) barregen exercicis de parades germanes del mateix tema i curs (taula `MIX`); a la lògica, hi surten laberints. Components nous `qmaze` i `qpop` (`js/ui/widgets3.js`): fletxes, clic o toc (tocar una casella hi porta el drac pel camí). El primer exercici de cada parada sempre és el seu joc. Sense canvis a l'estat. Tres frases parlades amb «vol dir» reformulades. Prova nova `tests/variety_test.py` |
| 2.8.1 | Inici: els mons es reparteixen en files equilibrades (6 → 3+3, 7 → 4+3, 8 → 4+4, amb la fila incompleta centrada); a tauleta i mòbil, amb 2 columnes, l'últim món d'un nombre senar surt centrat. Només CSS (petició de l'autor) |
| 2.8.0 | **Fase 5 de l'ampliació (cicle superior, 5è–6è): l'app ja arriba de I3 a 6è.** 73 parades noves de 5è–6è al final de cada món (res no es tanca). 🔢 Números: decimals, sumar fraccions i fraccions equivalents, percentatges i descomptes, múltiples, divisors i primers, polígons i àrea del triangle, probabilitat, milions, nombres negatius (termòmetre), potències i arrels, proporcionalitat, volum amb cubets, coordenades, mitjana i moda. 🔤 Lletres: agudes/planes/esdrúixoles, homòfons (ha/a, perquè/per què, té/te...), dièresi, tipus de text, frases fetes, recursos literaris, subjecte, comprensió de textos llargs. 🗽 Anglès: passat irregular, comparatius i superlatius, *going to*/*will*, lectura de textos. 🔬 Ciència: sistema solar, cèl·lules i nivells d'organització, alimentació, forces, circuits (conductors i aïllants), mescles, fotosíntesi. 🗺️ Gent i llocs: capitals d'Europa, climes, sostenibilitat, economia, història de Catalunya i línia del temps, institucions. 🤖 Robots: codi binari, missatges xifrats, gràfics de barres, laberints llargs. Món nou 🎨 **El taller de l'art i la música** (`art`, I3–6è, 23 parades: colors, línies, instruments, ritmes, notes, barreges de colors, càlids i freds, famílies d'instruments, artistes i tradicions); **surt també a I4** (l'Ona en veurà 6 mons). Fitxers nous `js/content/high.js`, `js/engine/gen-high.js`, `js/engine/gen-art.js`. Medalla `art5`; CSV amb `minuts_art_i_musica`. Prova nova `tests/high_test.py` |
| 2.7.0 | **Fase 4 de l'ampliació (cicle mitjà, 3r–4t).** 87 parades noves, totes amb `g: 'p3'`/`'p4'` al final de cada món (res no es tanca; a I4 no canvia res). 🔢 Números: valor de posició fins al 99.999, arrodonir, sumes i restes portant (en columna), taules, multiplicar, dividir amb residu, fraccions (dibuix, d'una quantitat, comparar), hores i minuts i temps transcorregut, mesures i conversions, angles, perímetre i àrea, problemes de dos passos. 🔤 Lletres: ortografia (r/rr, s/ss, c/ç/qu, b/v, g/j, h, x/tx/ix, l·l), accents, síl·laba tònica, noms/adjectius/verbs, passat/present/futur, sinònims i contraris, famílies de paraules, ordre alfabètic, puntuació, majúscules dels noms propis, concordança i comprensió lectora. 🗽 Anglès: llegir i triar, *spelling*, preguntes i respostes, gramàtica (is/are, has/have, do/does, plurals irregulars, passat), ordenar frases, dies i mesos. 🔬 Ciència fins a 4t: vertebrats i classes, hàbitats, cadena alimentària, energia renovable, màquines simples, aparells del cos. 🗺️ Gent i llocs fins a 4t: punts cardinals, relleu, Catalunya, sectors econòmics, èpoques de la història i línia del temps. Món nou 🤖 **El taller dels robots** (`robot`, des de 4t; la lògica s'acaba a 3r): programar el robot en una quadrícula, caçar l'error, bucles, condicions, sèries amb regla i deduccions. Fitxers nous `js/content/mid.js`, `js/engine/gen-mid.js`, `js/engine/gen-robot.js`. Lletra de pal automàtica: des de 2n, sempre minúscules (abans calia superar «Majúscules i minúscules»). Medalla `robot5`; CSV amb `minuts_robots`. Prova nova `tests/mid_test.py` |
| 2.6.0 | **Fase 3 de l'ampliació (cicle inicial).** Dos mons nous del coneixement del medi (Decret 175/2022): 🔬 **El laboratori de la natura** (`sci`, tast a I5 + 1r–2n, 23 parades: viu o no viu, sentits, estacions, cicles de vida, com es mouen els animals, pèl/plomes/escates, neixen d'un ou?, parts de la planta, què necessiten les plantes, quin temps fa, materials, reciclatge amb els 4 contenidors, què mengen els animals, el cos per dins, estats de l'aigua, sura o s'enfonsa, imants, eines i màquines, dia i nit) i 🗺️ **La gent i els llocs** (`soc`, 1r–2n, 18 parades: família, el barri, oficis i eines, senyals i normes del carrer, transports i transport públic, etapes de la vida, festes de Catalunya i en quin mes, paisatges, natural o construït, abans i ara, mesos de l'any, plànol del barri). Fitxers `js/content/science.js`, `js/content/society.js`, `js/engine/gen-sci.js`, `js/engine/gen-soc.js` (reaprofiten choice, sort, pairs i build). A 1r–2n l'inici té 7 mons (targetes més baixes perquè hi càpiguen al MacBook); a I4 (l'Ona) no canvia res. Medalles `sci5` i `soc5`; CSV amb `minuts_ciencia` i `minuts_gent_i_llocs`. Prova nova: `tests/worlds_test.py`. Corregit: «mico» i «mona» (i «fruita» i «raïm») tenien el mateix dibuix i podien sortir alhora com a opcions |
| 2.5.0 | **Fase 2 de l'ampliació, final.** 10 parades noves (`js/engine/gen-early.js`), al final de la regió del seu curs amb `added: '2.5'` (no tanquen res; l'Ona, a I4, les d'I3 les té obertes per repassar). **I3** · números: Gran o petit? (gran/petit, llarg/curt, alt/baix), Molts o pocs? (molts, pocs, cap), Els daus (quantitats d'un cop d'ull, amb dos daus al nivell 5); lletres: Com es diu? (vocabulari oral), Paraules llargues i curtes (síl·labes), Troba la igual (dibuixos, lletres b/d/p/q, síl·labes i paraules). **I5** · números: Primer, segon, tercer (ordinals), Abans i després, Els dies de la setmana (anterior/posterior, ordenar-los, avui/demà/ahir), Mesurem amb blocs (unitats no convencionals). Prova nova: `tests/early_test.py` |
| 2.4.2 | Comptes de família: botons de cada compte només amb icona (✉️ 🔑 ⛔/✅ 🗑️, amb `title` i `aria-label`), alineats en una fila; més espai entre «Carregar els comptes» i «Afegir un compte de família». |
| 2.4.1 | Edge Function `admin-users`: la comprovació d'administrador i la llista d'infants es fan amb la sessió de l'usuari (RLS i `admin_list_children()`), no amb el rol service_role, que en aquest projecte no té permís sobre les taules («permission denied for table admins»). Cal tornar a enganxar el codi a Supabase. |
| 2.4.0 | **Comptes de família des de l'app.** Pares → Compte i infants → *Administració: comptes de família* (només administradors): llistar els comptes (correu, infants, alta, últim accés), **crear** un compte (correu + contrasenya, amb 🎲 per generar-ne una; ja confirmat), **canviar el correu** (immediat, sense correu de confirmació), **canviar la contrasenya**, **deshabilitar/habilitar** un compte (bloqueja l'inici de sessió sense esborrar res) i **esborrar-lo** (cal escriure ELIMINAR; s'esborren en cascada els seus infants i el progrés; els comptes d'administrador no es poden esborrar, deshabilitar ni modificar, llevat del propi). Ho fa l'Edge Function `supabase/functions/admin-users/index.ts`, que comprova `public.admins` i és l'única que té la clau secreta (mai a l'app ni al repo). Cal desplegar-la a Supabase (docs/SUPABASE.md §7). Prova nova: `tests/admin_accounts.py` |
| 2.3.0 | **Fase 2 de l'ampliació.** Món nou 🌱 **El jardí de les emocions** (`feel`, I3–2n, 29 parades en 5 regions): cares i emocions, el meu cos, què necessito (hàbits), menjar de cada dia / de tant en tant, com et sentiries (situacions), pas a pas (vestir-se, motxilla, quan m'enfado, parar taula, quan m'equivoco, cuidar una planta), està bé? (convivència), dilemes (calma, amics, ajudar a casa), seguretat (semàfor, endolls, cuina, casc, cinturó, piscina, desconeguts) i posa nom a l'emoció. Fitxers `js/content/feel.js` i `js/engine/gen-feel.js` (reaprofiten choice, sort, pairs i build). Inici amb 5 mons en una fila al MacBook (`.worlds.n5`); medalles `feel5` i `feel20`; CSV amb `minuts_emocions`. **Pares → «Curs de cada món»**: un sol desplegable per món (s'ha tret l'ajust ±2). Mapa: més espai entre regions perquè el rètol del curs no tapi cap parada. Corregit: «Què va amb què?» podia posar dues parelles amb l'ou (🐔→🥚 i 🍳→🥚). Prova nova: `tests/feel_test.py` |
| 2.2.0 | **Cursos (fase 1 de l'ampliació a I3–6è).** Pantalla obligatòria «Quin curs fas a l'escola?» (I3–I5, 1r–6è, amb l'edat) al primer accés i, una sola vegada, als infants que ja jugaven; es canvia a Pares → Configuració. Cada parada té curs (`g`, taula `GRADE_OF`: les 214 actuals van d'I3 a 2n); el mapa té una regió per curs (repàs del curs anterior + el curs de l'infant + «Reptes per a valents» si els pares ho activen), la parada següent, les recomanacions i el repte del dia són del curs; les portes només barregen lliçons visibles. Curs per àrea a «Dificultat per assignatura» (l'ajust ±2 es manté). Núvol: el curs es demana en crear un infant, es veu a la llista d'infants i a la de l'administrador; columna opcional `children.grade` (`supabase/v2.2-curs.sql`). Cap parada jugada es tanca ni es perd. Prova nova: `tests/grade_test.py` |
| 2.1.0 | **14 parades adaptades a I4** (informe de nivell del 6‑12), inserides perquè siguin les següents que surten a l'Ona, sense tancar res: lògica — *Fem collarets* i *Continua la sèrie* (continuar sèries col·locant peces), *Hàbits de cada dia* i *Què fem primer?* (vinyetes de rutines: dents, dormir, escola, natació, bany, parc...), *Dreta o esquerra?*, *Laberints de dreta i esquerra*, *Laberints del bosc*, *Les caixes del laberint* (dues caixes iguals, la bona és la del costat que diu en Marrac); números — *Sumes fins al 10*, *Restes fins al 10*, *Suma o resta?* (dibuixos → marc del 10 → números); lletres — *Mira i completa*, *Quina vocal falta?*, *Completa la paraula* (CADIRA i a sota C A _ I R A). Generadors `lg.routine`, `lg.seqbuild`, `lg.lr`, `lg.lrmaze`, `m.add10/sub10/addsub10`, `r.gap`; `route` admet caselles parany (`decoys`). Prova nova: `tests/i4_stops.py` |

## 6. Funcionalitats implementades (v2.0.0)

- 4 mons / 214 parades (200 de la 2.0 + 14 d'I4 a la 2.1); 133 conceptes adaptatius de la 2.0 + 8 de la 2.1; 23 components d'exercici:
  `choice type build tap memory coins keyfind repeat arrows` + `sort spot paint sudoku code route puzzle fit numline peek pairs simon base10 clockset`.
- 269 paraules d'anglès (19 temes), 165 paraules catalanes, 17 contes, 6 cançons, 6 converses, 27 medalles, 3 minijocs.
- Lectura de síl·labes de les làmines del PDF de l'escola (`r2.syllread`: directes, inverses, travades, tancades).
- Panell de pares complet, comptes Supabase, administrador, mode consulta, PWA, còpies i migracions.
- Proves automàtiques: gen_sweep (9.870 exercicis, 0 errors), solve_test (168), migration_v2, cloud_test, flow/flow2, parents_tour, robust,
  name_test, case_problems, instr_lang, said, lang_all, css_audit, sw_update — totes en verd a la v2.0.0.
  (Revisió del 6‑12‑2026: `gen_sweep` pot donar de tant en tant 1 fals positiu a `m-compare` nivell 2, vegeu §8.)

## 7. Pendents

- [x] **Món de l'àbac, fases 2 i 3** (v2.19): amics del 5 i del 10, més columnes, càlcul mental i, a més, multiplicar i dividir (34 parades en 7 etapes).
- [ ] **Món de l'àbac:** escoltar els textos (també els de la v2.19) amb les veus reals i provar-lo en un iPad real. Possibles ampliacions: decimals i divisions amb residu.
- [ ] **Ampliació a I3–6è (decidida el 6‑12‑2026):** fase 1 (curs) feta a la 2.2.0. Falten: fase 2 (infantil complet + món de les emocions),
      (fase 2 feta: món de les emocions a la 2.3.0 i parades noves d'I3 i I5 a la 2.5.0),
      fase 3 feta a la 2.6.0 (mons de ciència i de la gent i els llocs, 1r–2n), fase 4 feta a la 2.7.0 (3r–4t i món dels robots).
      Fase 5 feta a la 2.8.0 (5è–6è i món de l'art i la música): **ampliació completa**. Recomanat: revisió dels continguts per un mestre.
- [ ] **Desplegar l'Edge Function `admin-users`** a Supabase (docs/SUPABASE.md §7) perquè funcioni la gestió de comptes de la 2.4.
- [ ] Executar `supabase/v2.2-curs.sql` al projecte de Supabase (columna `grade` i llista de l'administrador amb el curs). Opcional però recomanat.

- [ ] Escoltar amb les veus reals de macOS els textos nous de la 2.1 (rutines, dreta/esquerra, sumes fins a 10, lletra que falta).

- [ ] **Confirmar el desplegament de la 2.0** a l'ordinador de l'Ona: 4 mons, versió 2.0.0 a Pares → Privacitat, 25 parades de números fetes i la 26
      («La taula del 100») oberta. (Recomanat: exportar JSON abans.) Actualitzar tots els dispositius que facin servir l'app.
- [ ] Afegir al repositori **`.nojekyll`** (buit) i **`.gitignore`** (`tests/*.png`, `tests/__pycache__/`, `__pycache__/`, `.DS_Store`): no hi són.
- [ ] Proves manuals a **iPad, mòbil i Safari** (macOS/iPadOS/iOS), sobretot arrossegar amb el dit, tangram i trencaclosques.
- [ ] Escoltar amb les **veus reals** de macOS els textos nous de la 2.0 (lògica) per detectar pronúncies dolentes (com «vols»).
- [ ] Possibles millores futures (no demanades explícitament): edició per part de l'administrador d'infants d'altres famílies (ara només lectura),
      avís de conflicte si es juga en dos dispositius alhora, més contes/temes, pujar `SCHEMA_VERSION` només si cal.

## 8. Errors i limitacions coneguts

- Tauleta/mòbil provats només amb emulació de Chrome; Safari no s'ha provat automàticament.
- Supabase provat amb un client simulat (`tests/supabase_mock.js`) i l'SQL en un PostgreSQL real; no contra el servidor real des de l'entorn de proves.
- Pla gratuït de Supabase: el projecte es **pausa** després d'una setmana sense ús → l'app juga en local i mostra «No hi ha connexió amb el servidor» (i el núvol de la barra es posa taronja);
  cal *Restore project* al tauler.
- Conflictes entre dispositius (2.10.1): es fusionen. Si els dos dispositius modifiquen alhora el mateix domini d'un concepte o la mateixa casella del repàs, es queda el més recent.
  El que es va perdre al núvol abans de la 2.10.1 només es recupera si el dispositiu que ho tenia s'obre amb la 2.10.1 (fusió sense base).
- La síntesi de veu no pronuncia bé fonemes aïllats; el ressaltat de paraules pot ser aproximat si el navegador no envia `boundary`.
- Reconeixement de veu (opcional) envia àudio a Google/Apple i no avalua pronunciació.
- Dades per navegador (Chrome i Safari separats); esborrar dades del navegador sense Supabase esborra el progrés.
- PIN = barrera infantil, no seguretat. Música senzilla i desactivada per defecte.
- Dins la previsualització de claude.ai no funcionen descàrregues, SW ni Supabase (a GitHub Pages sí).
- `gen_sweep.py` pot fallar de manera intermitent amb «duplicate option visuals ["a","b","="] | m-compare L2»: quan els dos grups
  tenen el mateix objecte i la mateixa quantitat, les dues opcions es veuen iguals (la resposta correcta és «=»). És un fals positiu de la prova,
  no un error de l'app.
- `tests/README.md` està desactualitzat respecte a la 2.0 (diu ~3.700 exercicis a `gen_sweep` i no cita `solve_test.py` ni `migration_v2.py`).

## 9. Desplegament i configuració

1. **Supabase** (ja fet): projecte `dxyacjoyurtdnlpprlbo`; `supabase/schema.sql` executat; comptes creats a Auth (*Auto Confirm*); registre públic
   desactivat; compte de l'autor a `public.admins`. Detall: `docs/SUPABASE.md`. Contrasenyes oblidades: Pares → Compte i infants → comptes de família (v2.4, cal l'Edge Function `admin-users`) o Auth → Users.
2. **`js/config.js`**: URL + clau *publishable* (vegeu CLAUDE.md). Mai `service_role`.
3. **Publicar**: canvis a `main` (arrel) → GitHub Pages. Augmentar `VERSION` a `sw.js` i `OM.VERSION` a `util.js`.
   Esperar fins a ~10 min; l'app es recarrega sola en tornar a l'inici.
4. **Veus macOS**: Configuració del Sistema → Accessibilitat → Contingut parlat → Gestionar veus → Català «Montse» i Anglès (EUA) «Samantha»/«Ava».
5. **Instal·lar**: Chrome → «Instal·la la pàgina com a aplicació»; Safari (macOS 14+) → Fitxer → Afegeix al Dock.
6. Abans d'actualitzacions grans: Pares → Còpies de seguretat → Exportar (JSON) i guardar-lo fora del navegador.

## 10. Lliurament i flux de treball amb l'autor

- L'autor prefereix canvis **petits i incrementals** amb la llista de fitxers modificats (o línies exactes), que aplica ell a GitHub (o deixa fer commit a Claude Code si ho demana).
- Els fitxers que es lliuren fora del repositori es desen en una carpeta local de l'autor (no es publica la ruta).
- Cal demanar abans d'implementar quan hi hagi dubtes de disseny (així es va fer amb el login).
