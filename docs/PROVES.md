# Proves realitzades i limitacions

Les proves s'han fet amb Google Chrome (Chromium) en mode automàtic amb Playwright, a 1512×945 px (MacBook Pro 14").
Els scripts són a `tests/` i es poden tornar a executar.

## Resultats

| Àmbit | Prova | Resultat |
|---|---|---|
| Generadors | 3.710 exercicis: les 53 lliçons × 5 nivells × 14. Resposta present a les opcions, opcions úniques i amb il·lustració diferent, fitxes suficients, preus pagables amb les monedes, sense `undefined`/`NaN`; renderitzat, pistes 1-3 i revelació de cada exercici | ✅ 0 errors (s'han corregit 3 preus impagables al nivell 5 de monedes) |
| Jocs i lliçons | 28 lliçons completes (17 al nivell 1 i 11 al nivell 5) de les tres àrees, amb clics reals, teclat (lletres, números, Enter, fletxes), arrossegament amb el ratolí i errors intencionats | ✅ Totes acaben a la pantalla de resultats amb estrelles |
| Tipus d'exercici | Triar, escriure, ordenar (clic i arrossegar), posar/treure objectes, memòria, monedes, trobar tecla, repetir, fletxes | ✅ |
| Navegació | Inici amb Enter, món amb fletxes + Enter, parada amb Enter, parades tancades, botó d'inici | ✅ |
| Contes, cançons i converses | Conte amb pàgines (fletxes) i preguntes, cançó i joc, conversa completa | ✅ |
| Minijocs | Globus (tecles), laberint (fletxes, 3 rondes), plataformes | ✅ (s'ha corregit un cas en què una resposta del laberint quedava tapada per una altra) |
| Recompenses | Estrelles, monedes, XP, medalles, adhesius, repte del dia, compra a la botiga, equipar la mascota, col·locar mobles | ✅ |
| Adaptació | 30 encerts seguits: nivell 1→5; errors reiterats: 5→1 i marca «a reforçar»; 1 error de cada 3: pujada més lenta; intervals Leitner 1-2-4-7-14-30 dies; prioritat dels repassos pendents; ajust manual dels pares | ✅ |
| Persistència | Tancar el navegador i reobrir-lo amb el mateix perfil: historial, estrelles, monedes i XP idèntics | ✅ |
| Actualització | Migració automàtica d'un estat v1 a v3 conservant estrelles, monedes, progrés i temps; instantània «abans de migrar» | ✅ |
| Corrupció | IndexedDB i localStorage il·legibles → recuperació des de la instantània més recent i avís als pares | ✅ |
| Còpies | Exportació JSON (descàrrega), CSV, restabliment amb confirmació, importació amb resum, rebuig d'un fitxer que no és una còpia | ✅ |
| PIN | PIN correcte entra; incorrecte torna a l'inici | ✅ |
| Límit diari | En superar el límit es mostra la pantalla de descans | ✅ |
| Veus | Amb veus simulades (es-ES, en-GB, en-US de joguina i normals, ca-ES): tria Montse i Samantha, descarta en-GB i les veus de joguina; **sense veu catalana no es parla res en castellà**; frases dividides | ✅ |
| Problemes de sumar i restar | Parada nova després de les restes: 8 tipus d'història (donar, trobar, comprar, arribar, menjar, perdre, regalar, gastar), números fins a 5/10/20 segons el nivell, dibuixos als nivells 1-3, en català i en anglès; una parada inserida no torna a tancar les ja jugades | ✅ |
| Tipus de lletra | Lletra de pal a botons, menús, bombolla, exercicis, contes i anglès; el panell de pares i els avisos per als pares no canvien; les minúscules dels exercicis de majúscules/minúscules es mantenen; mode automàtic canvia en superar la parada | ✅ |
| Nom i nen/nena | Primer accés: demana el nom (botó desactivat si és buit) i nen/nena; títol i logotip amb l'article correcte (de l'Ona, de la Martina, d'en Pol); no es torna a demanar en reobrir el navegador; canvi des de Configuració; les instal·lacions antigues amb progrés no tornen a demanar el nom; frases, medalles i traduccions d'emocions en masculí per a un nen | ✅ |
| Idioma d'en Marrac | En anglès: 3.700 exercicis revisats (en matemàtiques no queda cap frase en català; a lectura, en català només hi ha lletres, síl·labes, paraules i frases que s'aprenen); 28 lliçons, contes, cançons, converses, minijocs, botiga, repte i resultats jugats amb en Marrac en anglès; en català, tot igual que abans | ✅ |
| Idioma de les instruccions | Modes automàtic, català i anglès en els 5 nivells de totes les lliçons d'anglès; presentacions de conversa, conte, cançó i jocs en anglès; l'opció es desa i persisteix després de recarregar | ✅ |
| Il·lustracions de matemàtiques | Blocs de desenes i unitats i rellotges revisats visualment a les parades «Desenes i unitats» i «El rellotge»; `tests/css_audit.py` comprova que no quedi cap classe sense estil | ✅ (s'hi han corregit els blocs de base 10, que no es veien, i els rellotges, que sortien negres) |
| v2.0 · Generadors | `gen_sweep.py`: 9.870 exercicis de les 200 parades (14 per nivell, 5 nivells) validats i renderitzats: respostes possibles, sense duplicats, classificacions coherents, simetries exactes, sudokus vàlids, programes i recorreguts resolubles, objectius dins l'escena | ✅ 0 errors |
| v2.0 · Resolució real | `solve_test.py`: 168 exercicis dels components nous resolts amb clics simulats (classificar, pintar, sudoku, programar, laberint, trencaclosques, tangram, recta, parelles, llums, base 10, rellotge...), incloent-hi errors a propòsit | ✅ 0 errors |
| v2.0 · Compatibilitat | `migration_v2.py`: progrés creat amb la 1.6.4 (25 parades de números, compres, drac, veus, PIN...) → publicació de la 2.0 al mateix lloc → es conserva tot, les 25 parades surten fetes i la següent és la 26; importació d'una còpia JSON de la 1.6.4 | ✅ |
| v2.0 · Idioma | `lang_all.py`: en mode català no hi ha cap frase en anglès al món de la lògica, i en mode anglès cap en català | ✅ |
| v2.0 · Pantalles | Revisió visual de les 101 parades noves a 1512×945 (MacBook), 1180×820 i 820×1180 (iPad) i 390×844 (mòbil) | ✅ |
| v2.25 · Tauletes | `tablet_test.py` (veus que arriben tard, codis `ca_ES`, veus que fallen, teclat propi, «Tap», pantalles que hi caben) i `responsive_audit.py` amb mides reals d'Android i d'iPad amb la barra del navegador. Chrome d'Android emulat: veus catalana i anglesa, un sol toc, escriure sense el teclat del sistema, arrossegar peces, girar la pantalla. Safari del simulador d'iPad: veus detectades, teclat i ajuda (sense tocs) | ✅ |
| Regles de seguretat (RLS) | `supabase/schema.sql` executat en un PostgreSQL 16 real amb rols `anon`/`authenticated`: cada família només veu i modifica els seus infants; una altra família no pot llegir, canviar, esborrar ni crear dades d'altri; l'administrador ho llegeix tot però no pot modificar res d'altri; sense sessió no s'hi pot accedir | ✅ |
| Núvol (Supabase) | Amb un client de Supabase simulat que aplica les mateixes regles RLS: el login és la primera pantalla i no es pot jugar ni entrar al panell sense sessió; la sessió es recorda en reobrir el navegador; servidor inaccessible en obrir l'app → es juga amb les dades del dispositiu; sessió invalidada → es continua jugant i un avís demana tornar a entrar (v2.26); tancar sessió torna al login sense esborrar dades; compte sense infants → es crea el primer infant a la pantalla d'inici; contrasenya errònia, pujar el progrés local com a infant nou (sense el PIN), afegir/canviar/esborrar infants (cal escriure ESBORRAR), canvi de nom des del Perfil, selector «Qui juga avui?», canvi d'infant conservant el progrés de cadascun, pujada automàtica en acabar una activitat, baixada d'una versió més nova, sense connexió (es desa en local i es puja en tornar), mode consulta només lectura, sortida automàtica del mode consulta, administrador veu totes les famílies sense modificar-les, un dispositiu d'una altra família no es puja al compte de l'administrador | ✅ (no s'ha provat contra un servidor Supabase real des de l'entorn de proves) |
| Actualitzacions | Amb un servidor que imita GitHub Pages (memòria cau de 10 minuts): en publicar una versió nova, el service worker baixa els fitxers nous i no els de la memòria cau del navegador (`tests/sw_update.py`) | ✅ (corregit a la v1.6.2: abans la versió nova podia quedar amb el CSS antic) |
| PWA | Service worker controla la pàgina; recàrrega sense connexió funcional, incloses les tipografies | ✅ |
| GitHub Pages | Rutes relatives, `.nojekyll`, sense dependències externes ni peticions a tercers | ✅ (servit des de servidor estàtic local) |
| Errors JavaScript | Cap error de pàgina durant totes les proves | ✅ |

## Limitacions detectades

- **Tauleta i mòbil:** des de la v2.25 s'ha provat amb el Chrome d'una tauleta Android emulada (Android 15, tocs i arrossegaments del sistema)
  i amb el Safari del simulador d'iPad. No s'ha provat en cap aparell físic, ni en una tauleta Samsung: hi cal una prova manual.
- **Arrossegar amb el dit** es basa en Pointer Events (com al trackpad); les proves automàtiques fan servir el mode «tocar i
  col·locar», que funciona igual a tots els dispositius.

- **Supabase real:** l'entorn de proves no té accés a Internet; la lògica s'ha provat amb un client simulat (`tests/supabase_mock.js`).
  L'esquema SQL s'ha revisat però cal executar-lo al vostre projecte (vegeu [SUPABASE.md](SUPABASE.md)).

- **Safari no s'ha pogut provar automàticament** (l'entorn de proves no permetia baixar WebKit). S'han revisat les API
  i s'han afegit alternatives `webkit*`; cal fer una prova manual a Safari 15+ abans de donar-ho per bo.
- **Les veus reals no s'han pogut escoltar** a l'entorn de proves (no hi ha veus instal·lades): s'ha provat la lògica amb
  veus simulades. La qualitat de la pronunciació depèn de les veus de macOS; Montse (ca-ES) i Samantha/Ava (en-US) funcionen bé.
- **Fonemes aïllats:** la síntesi de veu no els pronuncia bé; per això el so de les lletres s'ensenya amb síl·labes i paraules
  ancoratge, i els exercicis de so final es basen en la lletra escrita.
- **Ressaltat de paraules:** si el navegador no envia els esdeveniments de límit de paraula, el ressaltat és una estimació temporal.
- **Reconeixement de veu** (opcional): a Chrome envia l'àudio a Google i a Safari a Apple; reconeix paraules, no avalua la pronunciació.
  Desactivat per defecte.
- **Il·lustracions:** són emoji del sistema més SVG propis; l'aspecte final depèn de la tipografia d'emoji de macOS (Apple Color Emoji).
- **Descàrregues dins de la previsualització de claude.ai:** estan bloquejades; el panell ofereix el text per copiar.
  A GitHub Pages o en local la descàrrega funciona normalment. Tampoc hi funciona el service worker (marc aïllat).
- **Dades per navegador:** Chrome i Safari tenen progressos separats; esborrar les dades del navegador esborra el progrés
  (es recomana exportar una còpia mensual).
- **El PIN** és una barrera infantil, no seguretat real.
- **La música** és una melodia generada senzilla i està desactivada per defecte.
