# El món de l'Ona

> El primer cop que s'obre en un dispositiu, l'app demana el nom i si és un nen o una nena; queda desat i es pot canviar a Pares → Configuració. Així la pot fer servir qualsevol infant.

Aplicació web educativa, gamificada i adaptativa perquè una nena de 5 a 8 anys aprengui
**anglès americà**, **matemàtiques**, **lectura en català** i **raonament lògic** mentre juga. Està pensada
sobretot per a un MacBook (teclat i trackpad), però també es pot fer servir en una tauleta (iPad o Android) i en un mòbil,
i es publica a **GitHub Pages** tal com és:
HTML, CSS i JavaScript sense dependències ni servidor propi. Opcionalment, el progrés es pot sincronitzar amb Supabase.

- **4 mons i 200 parades** (50 per món): lletres, números, anglès i el nou **món de la lògica**, amb portes que s'obren resolent reptes. La llista completa és a [docs/PARADES.md](docs/PARADES.md).
- Exercicis generats dinàmicament a 5 nivells per a 133 conceptes, amb un nivell independent per a cada concepte.
- Activitats manipulatives: arrossegar i classificar, pintar quadrícules, programar un robot amb blocs, laberints, trencaclosques, tangram, sudokus, recta numèrica, construir números amb blocs de base 10, posar l'hora, repartir, relacionar parelles, buscar diferències i objectes amagats, memòria de llums i sons...
- 269 paraules d'anglès en 19 temes, 165 paraules catalanes amb síl·labes, 17 contes originals, 6 cançons i 6 converses.
- Minijocs: plataformes, globus i laberint, amb teclat, ratolí o controls tàctils.
- Veu en català (`ca-ES`) i en anglès americà (`en-US`) amb les veus del dispositiu (Web Speech API): Mac, iPad, Android i Windows. Els pares poden triar si en Marrac parla en català o en anglès a tota l'aplicació.
- Estrelles, monedes, experiència, 27 medalles, àlbum d'adhesius, botiga, mascota personalitzable i casa decorable.
- Progrés desat automàticament (IndexedDB + localStorage), còpies JSON, CSV, instantànies i migració de dades.
- Tipus de lletra configurable a tota l'app (lletra de pal, majúscules i minúscules o automàtic).
- Panell per als pares amb PIN, gràfics, calendari, recomanacions i tota la configuració.
- Funciona sense connexió (PWA) i es pot instal·lar al Mac, a l'iPad o al mòbil. Quan es publica una versió nova, es carrega sencera sense perdre cap dada.
- **Opcional:** sincronització amb Supabase: comptes de família (correu i contrasenya, obligatoris per jugar i recordats a cada ordinador), diversos infants per família, selector «Qui juga avui?» i un compte d'administrador que pot consultar tots els infants. Vegeu [docs/SUPABASE.md](docs/SUPABASE.md).

## Provar-la en local

Cal un servidor web local (els navegadors limiten algunes funcions amb `file://`):

```bash
cd el-mon-de-lona
python3 -m http.server 8000
# obriu http://localhost:8000 a Chrome o Safari
```

## Publicar a GitHub Pages

1. Creeu un repositori nou a GitHub (pot ser privat si el vostre pla ho permet; si és públic, recordeu que el codi serà visible, però **cap dada de l'Ona no s'hi desa mai**).
2. Pugeu-hi el contingut d'aquesta carpeta (no la carpeta contenidora): `index.html` ha de quedar a l'arrel del repositori.
   ```bash
   cd el-mon-de-lona
   git init && git add . && git commit -m "El món de l'Ona"
   git branch -M main
   git remote add origin https://github.com/USUARI/el-mon-de-lona.git
   git push -u origin main
   ```
3. A GitHub: **Settings → Pages → Build and deployment → Source: Deploy from a branch**, branca `main`, carpeta `/ (root)`. Deseu.
4. Al cap d'un minut, l'aplicació serà a `https://USUARI.github.io/el-mon-de-lona/`.
5. El fitxer `.nojekyll` evita que GitHub processi els fitxers amb Jekyll. Totes les rutes són relatives, així que funciona dins de qualsevol subcarpeta.

### Instal·lar-la al Mac i fer-la servir sense connexió

- **Chrome:** obriu l'adreça i trieu *Instal·lar El món de l'Ona* (icona a la barra d'adreces o menú ⋮ → *Desa i comparteix → Instal·la la pàgina com a aplicació*).
- **Safari (macOS 14 o posterior):** *Fitxer → Afegeix al Dock*.
- Després de la primera visita, l'aplicació funciona sense Internet. Les veus de macOS també funcionen sense connexió.

### Instal·lar-la en una tauleta

- **iPad (Safari):** botó *Compartir* → *Afegeix a la pantalla d'inici*.
- **Android (Chrome):** menú ⋮ → *Afegeix a la pantalla d'inici* (o *Instal·la l'aplicació*).
- Es pot jugar en horitzontal i en vertical. Instal·lada, no hi ha la barra del navegador i tot es veu més gran.

### Actualitzar l'aplicació sense perdre el progrés

1. Feu els canvis i **augmenteu `VERSION` a `sw.js`** (per exemple `om-v2.0.1`). El service worker carrega sempre els fitxers nous quan hi ha connexió i, si l'app és oberta, es recarrega sola en tornar a l'inici. GitHub Pages pot trigar fins a 10 minuts a servir els fitxers nous.
2. Si canvieu l'estructura de les dades, augmenteu `SCHEMA_VERSION` a `js/core/schema.js` i afegiu-hi una migració (vegeu [docs/PERSISTENCIA.md](docs/PERSISTENCIA.md)).
3. Feu `git push`. El progrés és al navegador de l'Ona (IndexedDB i localStorage) i no es toca: abans d'actualitzar i abans de migrar es desa una instantània automàtica.

## Configurar les veus

**Català, el més fàcil:** a **Pares → Veus** podeu baixar la veu pròpia de l'aplicació, «Ona» (49 MB, un sol cop per dispositiu; després funciona sense connexió).

Si no la baixeu, i sempre per a l'anglès, l'aplicació utilitza les veus del sistema. Si falten, ho avisa a la pantalla d'inici i **no** les substitueix per una altra llengua.
Els mateixos passos són dins de l'aplicació, amb botons per provar cada veu: **Pares → Veus → «Com instal·lar les veus»** (o tocant l'avís de la pantalla d'inici).

### iPad i iPhone

1. **Configuració → Accessibilitat → Lectura i veu → Veus** (abans de l'iOS 26: **Contingut parlat → Veus**).
2. **Català → Montse** i **Anglès → Estats Units → Samantha** (o una altra dels Estats Units).
3. Torneu a l'aplicació. Si la veu encara no surt, tanqueu del tot el navegador i torneu-lo a obrir.

### Tauleta o mòbil Android

1. Instal·leu o actualitzeu [Reconeixement i síntesi de parla de Google](https://play.google.com/store/apps/details?id=com.google.android.tts) (gratuïta; a la botiga pot sortir com a «Speech Recognition & Synthesis»; moltes tauletes ja la porten).
2. A la configuració de la tauleta, busqueu **text a parla** i obriu **Sortida de text a parla**. A **Motor preferent**, trieu el de Google (el motor propi d'algunes marques, com Samsung, pot no tenir català).
3. Rodeta ⚙️ del costat del motor → **Instal·la dades de veu** → baixeu **català (Espanya)** i **anglès (Estats Units)**.
4. Torneu a l'aplicació i premeu **Provar**. A Android una veu pot sortir a la llista sense estar baixada: si falla, l'aplicació ho avisa.

### macOS

1. **Configuració del Sistema → Accessibilitat → Lectura i veu → Veu del sistema → Gestiona les veus…** (abans del macOS 26: **Contingut parlat**)
2. Baixeu **Català → Montse** (millor si hi ha la versió «millorada»).
3. Baixeu una veu d'**Anglès (Estats Units)**, per exemple **Samantha** o **Ava (millorada)**. Eviteu les del Regne Unit.
4. Tanqueu i torneu a obrir el navegador. Al panell de pares → **Veus** podeu triar-les i provar-les.

## Panell per als pares

Botó **Pares** a dalt a la dreta. PIN inicial: **1234** (canvieu-lo a Configuració). És una barrera infantil, no una mesura de seguretat;
si l'oblideu, premeu «No recordo el PIN» i poseu-ne un de nou amb la contrasenya del compte (sense Supabase, el diàleg accepta el resultat d'una multiplicació).

Recomanació important: **exporteu una còpia de seguretat (JSON) un cop al mes** i guardeu-la fora de l'ordinador.
Esborrar les dades del navegador esborra el progrés (si teniu Supabase activat, es pot recuperar iniciant sessió de nou).

## Documentació

| Document | Contingut |
|---|---|
| [docs/NOVETATS-2.0.md](docs/NOVETATS-2.0.md) | **Novetats de la versió 2.0**, compatibilitat amb el progrés anterior i fitxers canviats |
| [docs/PARADES.md](docs/PARADES.md) | Les 200 parades dels 4 mons, amb una breu descripció de cada una |
| [docs/ARQUITECTURA.md](docs/ARQUITECTURA.md) | Estructura de fitxers, capes i flux de l'aplicació |
| [docs/ADAPTATIU.md](docs/ADAPTATIU.md) | Algoritme d'aprenentatge adaptatiu i repetició espaiada |
| [docs/PERSISTENCIA.md](docs/PERSISTENCIA.md) | Sistema de desament, còpies, migracions i recuperació |
| [docs/AMPLIAR.md](docs/AMPLIAR.md) | Com afegir activitats, paraules, contes, unitats i assignatures |
| [docs/SUPABASE.md](docs/SUPABASE.md) | **Pas a pas** per activar la sincronització amb Supabase (famílies, infants, administrador) |
| [docs/NUVOL.md](docs/NUVOL.md) | Com funciona la sincronització al núvol per dins |
| [docs/PROVES.md](docs/PROVES.md) | Proves realitzades i limitacions detectades |

## Privacitat

Sense publicitat, rastrejadors, analítica, compres ni funcions socials. Cap petició a tercers (les tipografies són locals).
La veu de l'Ona no es grava. Per defecte tota la informació queda al dispositiu. Si activeu Supabase, el progrés (nom de pila, nen/nena i
dades del joc, sense el PIN) es guarda també al vostre projecte de Supabase, protegit per correu i contrasenya i per polítiques RLS.

## Llicències

Posicions i brillantor de les estrelles de les constel·lacions (`js/content/constellations.js`): derivades de d3-celestial, llicència BSD
(`js/content/LICENSE-d3-celestial.txt`).

Codi, contes, cançons, personatges i il·lustracions SVG: originals d'aquest projecte. Tipografies Fredoka i Andika: SIL Open Font License
(`assets/fonts/OFL-*.txt`). Les il·lustracions emoji es mostren amb la tipografia d'emoji del sistema (Apple Color Emoji a macOS).
