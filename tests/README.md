# Proves automàtiques

Proves end-to-end amb [Playwright](https://playwright.dev/python/) sobre Google Chrome. No formen part de l'aplicació
(GitHub Pages les ignora; si voleu, podeu esborrar aquesta carpeta del repositori).

```bash
pip install playwright
cd el-mon-de-lona && python3 -m http.server 8000 &     # servidor local
cd tests
python3 gen_sweep.py      # genera ~3.700 exercicis (totes les lliçons × 5 nivells) i en valida l'estructura i el renderitzat
python3 flow.py           # juga 28 lliçons amb clics, teclat i arrossegament reals; tanca i reobre el navegador
python3 flow2.py          # teclat, contes, cançons, converses, minijocs, repte diari, botiga, casa, límit de temps
python3 parents_tour.py   # PIN, panell, exportació JSON/CSV, restabliment, importació, fitxer invàlid
python3 robust.py         # selecció de veus (sense substituir el català), migració v1→v3, dades corruptes, mode sense connexió
python3 adapt.py          # comportament del motor adaptatiu i de la repetició espaiada
python3 srs_keys.py       # claus del repàs: mai «[object Object]»; neteja de la clau corrupta en importar i en carregar (v2.0.4)
python3 i4_stops.py       # parades d'I4 (v2.1) inserides: cap parada oberta es tanca, la següent és la primera nova, s'obren en cadena (OM_BACKUP=còpia.json opcional)
python3 responsive_audit.py  # (v2.10) totes les parades i pantalles a mides d'ordinador, iPad i iPhone (vertical i horitzontal): desbordaments, fora de pantalla, en Marrac tapant botons; VIEWS=iphone,iphone-l GRADES=i4 SHOTS=dir
python3 tablet_test.py    # (v2.25) tauletes iPad i Android: veus (codis d'Android, tardanes, que fallen), ajuda de les veus, teclat propi, tocs i pantalles que hi caben senceres; SHOTS=dir
python3 high_test.py      # cicle superior (v2.8): parades de 5è–6è i món de l'art i la música (a tots els cursos); GRADES=i3,i4,... i ONLY=art per triar
python3 mid_test.py       # cicle mitjà (v2.7): parades de 3r–4t a tots els mons i món dels robots; lògica fins a 3r i robots des de 4t; exercicis vàlids ca/en; sense «voler»; jugar-los; mòbil
python3 worlds_test.py    # mons nous de la fase 3 (v2.6): cursos on surten, exercicis vàlids als 5 nivells i en les dues llengües, sense «voler» ni «de el», jugar-los, inici amb 7 mons a 4 mides, Pares
python3 early_test.py     # parades noves d'I3 i I5 (v2.5): curs de cada parada, progrés de l'Ona intacte, ordre d'obertura, resolució, sense «voler», captures
python3 feel_test.py      # món de les emocions (v2.3): surt a I3–2n, parades resoltes, cap text parlat amb «voler», captures (inici 5 mons, mapa, exercicis, Pares)
python3 grade_test.py     # cursos (v2.2): pantalla obligatòria del curs, regions del mapa, curs per àrea, reptes del curs següent, canvis de curs sense tancar res (OM_BACKUP=còpia.json opcional)
python3 instr_lang.py     # opcions d'idioma d'en Marrac i del món de l'anglès
python3 lang_all.py       # revisa en quina llengua surt cada frase de tots els generadors
python3 case_problems.py  # problemes de sumar i restar, desbloqueig i lletra de pal a tota l'app
python3 name_test.py      # nom i nen/nena al primer accés, persistència i canvi a Configuració
python3 sw_update.py      # en publicar una versió nova, el service worker agafa els fitxers nous (imita la memòria cau de GitHub Pages)
python3 css_audit.py      # classes que el codi fa servir però que no tenen estil (sense navegador)
python3 cloud_test.py     # sincronització amb Supabase (client simulat a supabase_mock.js): famílies, infants, administrador, mode consulta
python3 praise_test.py    # (v2.26) elogis d'en Marrac: femení/masculí, ca/en, propis de cada món, sense repetir-se de seguida
python3 login_test.py     # (v2.26) inici de sessió amb la llibreria real de Supabase i un servidor simulat: sessió caducada, compte deshabilitat, sense connexió, PIN oblidat, triar infant; SHOTS=dir
python3 sync_merge.py     # (v2.10.1) dos dispositius amb el mateix infant (dos perfils de navegador): res es perd, es fusiona; OM.merge
python3 admin_accounts.py  # comptes de família (v2.4): crear, canviar correu/contrasenya, esborrar (Edge Function simulada a supabase_mock.js)
python3 practice_test.py  # (v2.22) prova de nivell, pràctica i informe per parades a tots els mons
python3 touch_test.py     # (v2.29) tocs per a mans petites (tocar tria, ✔ respon), ajuda per llegir i res fora de pantalla
python3 house_buy.py      # (v2.29) el moble comprat hi és sempre: triar habitació, fusió de dos dispositius i recuperació dels perduts
python3 parents_panel.py  # (v2.30) panell de pares i administració: resum, filtres i cerca, canvi d'infant, contrasenya pròpia i cinc mides de pantalla
python3 roles_test.py     # (v2.21) tres nivells d'usuaris al panell: superadministrador, administrador i família (v2.22: informe per parades amb permís de la família)
node --experimental-strip-types roles_db_test.mjs  # (v2.21) permisos de debò: schema.sql en un PostgreSQL local + codi real de l'Edge Function (cal psql i Node 22)
python3 cloud_indicator.py # indicador del núvol a la barra (estats, tocar = sincronitzar, mides) i pujada immediata en amagar l'app
python3 said.py           # què diu en Marrac a cada pantalla quan parla en anglès
# OM_LANG=en python3 flow.py  → mateixes proves de joc amb en Marrac en anglès
```

**Important:** les proves de joc funcionen en mode local. Si `js/config.js` té les dades de Supabase, serviu una còpia amb el `config.js` buit
(o canvieu-lo temporalment) i indiqueu-ne l'adreça amb `OM_URL`. `cloud_test.py` no en depèn: substitueix el `config.js` i el client de Supabase.

Variables: `OM_URL` (per defecte `http://localhost:8000/index.html`) i `CHROME` (ruta de l'executable; per defecte el canal `chrome`).
L'aplicació exposa `OM._dbg` amb l'exercici actual perquè les proves sàpiguen quina és la resposta correcta.
- `rewards_test.py` (v2.12): el drac creix, cofres sorpresa, àlbum per pàgines i adhesius màgics, botiga per nivell i temporada, dades antigues i fusió. Captures a `SHOTS`.
- `rewards2_test.py` (v2.13): cel d'estrelles, ous i criatures, calendari del repte del dia, premis pactats amb els pares, reptes de la setmana i cartes (3r–6è), celebració, dades antigues i fusió.
- `economy_test.py` (v2.27): simula sis mesos de joc (poc, habitual, molt i sempre la mateixa parada) i comprova quant dura la botiga, què regalen els cofres i que repetir no surt a compte. Amb `SHOW=1` escriu la taula.
- `abac_test.py` (v2.18): món de l'àbac: a quins cursos surt, exercicis vàlids a tots els nivells (ca/en), jugar les 37 parades (v2.19, v2.20), àbac lliure, pistes i solució, pares i 4 mides. Captures a `SHOTS`.
