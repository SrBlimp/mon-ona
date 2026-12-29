# Activar la sincronització amb Supabase (pas a pas)

Amb Supabase, el progrés de cada infant es guarda també al núvol: es pot continuar des d'un altre ordinador,
cada família pot tenir diversos infants i l'administrador pot consultar el progrés de tots.
**Sense configurar res, l'app continua funcionant com sempre, només amb les dades del dispositiu.**

Temps aproximat: 15 minuts.

## 1. Crear el projecte

1. Entreu a <https://supabase.com> i creeu un compte (el pla gratuït és suficient).
2. **New project**. Poseu-li un nom (p. ex. `el-mon-de-lona`), una contrasenya de base de dades llarga (guardeu-la, però l'app no la necessita)
   i trieu una regió de la **Unió Europea** (p. ex. *West EU (Ireland)* o *Central EU (Frankfurt)*).
3. Espereu que el projecte estigui a punt (1-2 minuts).

## 2. Crear les taules i la seguretat

1. Menú esquerre → **SQL Editor** → **New query**.
2. Copieu tot el contingut del fitxer [`supabase/schema.sql`](../supabase/schema.sql), enganxeu-lo i premeu **Run**.
   Ha de dir *Success. No rows returned*.

Això crea les taules `children` (infants), `progress` (progrés de cada infant), `admins` (superadministradors) i `account_admins` (administradors), i activa la seguretat a nivell de fila (RLS):

| Qui | Què pot fer |
|---|---|
| Una família (pare/mare) | Veure, afegir, canviar i esborrar **els seus** infants i el seu progrés |
| Un administrador (v2.21) | El mateix que una família **i crear comptes de família**; només veu i gestiona els que ha creat ell, sense el progrés dels infants |
| El superadministrador | El mateix que una família, **veure (només lectura)** tots els infants, gestionar tots els comptes i nomenar administradors |
| Algú sense sessió | Res |

## 3. Crear els comptes de les famílies

Menú **Authentication → Users → Add user → Create new user**:

- Correu i contrasenya de la família.
- Marqueu **Auto Confirm User** (així no cal confirmar el correu).

Repetiu-ho per a cada família i també per al vostre compte d'administrador.

> Recomanat: a **Authentication → Sign In / Providers** (o *Settings*), desactiveu **Allow new users to sign up**, perquè només
> pugueu crear comptes vosaltres. L'app no té cap pantalla de registre.

## 4. Fer-vos superadministrador

Al **SQL Editor**, executeu (amb el vostre correu):

```sql
insert into public.admins (user_id)
select id from auth.users where email = 'el-vostre-correu@exemple.com'
on conflict do nothing;
```

## 5. Posar la configuració a l'app

1. Menú **Project Settings → API** (o **Data API** / **API Keys**). Copieu:
   - **Project URL** (p. ex. `https://abcdxyz.supabase.co`)
   - La clau **anon public** (o **publishable**, comença per `sb_publishable_` als projectes nous).
2. Editeu `js/config.js` al vostre repositori de GitHub:

```js
window.OM_CONFIG = {
  supabaseUrl: 'https://abcdxyz.supabase.co',
  supabaseAnonKey: 'eyJhbGciOi...   o   sb_publishable_...',
};
```

3. A `sw.js`, pugeu el número de `VERSION` (p. ex. `om-v1.5.1`) perquè els dispositius agafin la versió nova.

> ⚠️ **Mai** poseu la clau `service_role` ni cap clau **secret** a l'app: donaria accés total a totes les dades.
> La clau *anon/publishable* és pública per disseny; la protecció la fan les polítiques RLS del pas 2.

## 6. Fer-la servir

Amb Supabase configurat, **no es pot jugar sense haver iniciat sessió**:

1. La primera pantalla demana el **correu i la contrasenya** de la família (ho fa un adult). La sessió queda guardada en aquell
   ordinador i no es torna a demanar, ni en tancar el navegador ni en reiniciar.
2. Si en aquell ordinador ja hi havia progrés d'abans, l'app **pregunta** si el voleu pujar com a infant nou del compte.
3. Després:
   - compte **sense cap infant** → es demana el nom i si és nen o nena, i l'infant es crea al núvol;
   - compte amb **un infant** → botó «Juguem!»;
   - compte amb **més d'un** → «Qui juga avui?» amb el nom i el drac de cadascun; des de l'inici es canvia amb «👥 Canviar».
4. Des de Pares → **☁️ Compte i infants** us podeu **canviar la contrasenya** (v2.30), i també podeu **afegir més infants**, canviar-los el nom o el gènere, o esborrar-los.
   **Tancar sessió** només es pot fer des d'aquí (amb el PIN): es torna a la pantalla d'inici de sessió i el progrés queda guardat
   al dispositiu i al núvol, però no es pot jugar fins que algú torni a entrar.
- **Sense Internet:** si l'ordinador ja havia iniciat sessió alguna vegada, es pot jugar igualment amb les dades del dispositiu
  i el progrés es puja quan torna la connexió. Sense cap sessió prèvia, cal connexió per entrar la primera vegada.
- **Sessió caducada o tancada des d'un altre dispositiu (v2.26)**, també quan es canvia la contrasenya: l'infant pot continuar jugant amb les
  dades del dispositiu i un avís demana a un adult que torni a entrar. En entrar-hi, es puja el que ha jugat l'infant actiu; el dels germans es puja quan es tornen a triar. Si entra un altre compte, el
  que faltava per pujar queda guardat al dispositiu fins que torni a entrar el primer.
- **Compte deshabilitat (v2.26):** en aquell dispositiu ja no es pot jugar i la pantalla d'inici ho explica; el progrés no s'esborra.
  El dispositiu se n'assabenta en renovar la sessió (com a màxim al cap d'una hora) i li cal connexió: sense Internet, o si la sessió ja havia
  caducat abans, no ho sap fins que un adult prova d'entrar-hi. Un compte **esborrat** es veu igual que una sessió caducada.
- **PIN oblidat (v2.26):** a la pantalla del PIN, «No recordo el PIN» → contrasenya del compte i PIN nou (cal connexió).
- **A l'iPad i a Android** convé instal·lar l'app a la pantalla d'inici: l'app explica com es fa.
- Si `js/config.js` és buit, l'app funciona com abans, sense comptes i només amb les dades del dispositiu.
5. El superadministrador té la pestanya **🛡️ Administració → Infants** (v2.30): *Veure el progrés* obre el resum,
   els conceptes i l'historial d'aquell infant en **mode consulta** (no es pot modificar res). *Sortir de la consulta* torna a les vostres dades.
   Sota cada infant hi ha també la seva configuració principal (drac, tema de l'àlbum, idioma, lletra, cursos per món...), llegida del progrés al núvol (v2.14.1).

## 7. Comptes de família des de l'app (opcional, v2.4)

Amb aquest pas, el superadministrador i els administradors poden **crear comptes de família, canviar-ne el correu i la contrasenya, deshabilitar-los i esborrar-los** des de
Pares → 🛡️ Administració → *Famílies*, sense entrar a Supabase. Ho fa una **Edge Function** (un petit programa
que s'executa als servidors de Supabase): és l'única peça que té la clau secreta, que Supabase hi posa automàticament.
**No cal copiar cap clau enlloc.** Abans de fer res, la funció comprova a la base de dades què pot fer qui ho demana.

1. Al tauler de Supabase, menú esquerre → **Edge Functions** → **Deploy a new function** → **Via Editor**.
2. Nom de la funció: **`admin-users`** (exactament així).
3. Esborreu el codi d'exemple i enganxeu-hi tot el contingut de
   [`supabase/functions/admin-users/index.ts`](../supabase/functions/admin-users/index.ts). Premeu **Deploy function**.
4. Deixeu activada l'opció **Verify JWT** (o *Enforce JWT verification*), que ja ve activada per defecte.
5. Proveu-ho: a l'app, entreu amb el compte d'administrador → Pares → **🛡️ Administració**: la llista de famílies es carrega sola.
   Si diu «Encara no s'ha desplegat la funció», reviseu que el nom sigui `admin-users`.

| Acció | Què passa |
|---|---|
| Crear | Compte ja confirmat (no s'envia cap correu). Contrasenya de 8 caràcters com a mínim; en acabar surt un missatge amb l'adreça, el correu i la contrasenya, a punt per copiar i enviar a la família. |
| Canviar el correu | Immediat, sense correu de confirmació. La família entra amb el correu nou i la mateixa contrasenya. |
| Canviar la contrasenya | Els dispositius on ja s'havia entrat la demanaran quan caduqui la sessió; mentrestant s'hi pot continuar jugant. |
| Deshabilitar / Habilitar | El compte no pot iniciar sessió, però no s'esborra res (infants i progrés es conserven). Els dispositius on ja s'havia entrat deixen de sincronitzar i de deixar jugar en renovar la sessió (≤ 1 hora, amb connexió). Es torna a habilitar amb un clic. |
| Esborrar | Cal escriure **ELIMINAR**. S'esborren també els seus infants i tot el seu progrés del núvol. **No es pot desfer.** |

### Administradors (v2.21)

**Si ja teníeu l'app en marxa**, feu aquests dos passos, en aquest ordre:

1. **SQL Editor** → **New query** → enganxeu [`supabase/v2.21-administradors.sql`](../supabase/v2.21-administradors.sql) → **Run**.
2. **Edge Functions** → `admin-users` → **Code** → substituïu-ho tot pel contingut nou de
   [`supabase/functions/admin-users/index.ts`](../supabase/functions/admin-users/index.ts) → **Deploy**.

Mentre no es facin, l'app funciona igual que abans, però no surt el botó 🛡️.

- A la llista de comptes, el superadministrador té, a **Gestionar**, el botó per fer administrador un compte o treure-li el rol.
- Un administrador veu a Pares → 🛡️ Administració les famílies, **només amb els comptes que ha creat ell**:
  els pot canviar el correu i la contrasenya, deshabilitar o esborrar. No pot tocar cap altre administrador ni nomenar-ne.
- Els comptes creats abans de la 2.21 (o a mà a Supabase) només els gestiona el superadministrador.
- Si es treu el rol a un administrador o es deshabilita, els comptes que havia creat continuen funcionant i els gestiona el superadministrador.
- Per esborrar el compte d'un administrador, abans cal treure-li el rol. El compte del superadministrador no es pot deshabilitar ni esborrar des de l'app.

Si actualitzeu l'app i aquest fitxer canvia,
torneu a enganxar el codi a la funció (Edge Functions → `admin-users` → *Code* → *Deploy*).

### Informe per parades per a administradors (v2.22)

Perquè un administrador pugui veure què fan a cada parada els infants dels comptes que ha creat (per exemple, per provar l'app amb un grup de famílies):

1. **SQL Editor** → **New query** → enganxeu [`supabase/v2.22-informe.sql`](../supabase/v2.22-informe.sql) → **Run**. No cal tornar a desplegar cap Edge Function.
2. Cada família ho ha de permetre al seu panell: **Pares → Configuració → «Compartir l'informe per parades amb qui ha creat aquest compte»** (desactivat per defecte).
3. L'administrador ho troba a **Pares → 🛡️ Administració → Informe per parades**, amb un botó per baixar-ho tot en CSV.

Només surten les dades de joc (partides, encerts a la primera, pistes, errors i temps de cada parada, i el nivell de cada concepte): ni el perfil,
ni la configuració, ni la casa. Sense el permís de la família, l'administrador veu el nom de l'infant i «la família no ho comparteix».
El superadministrador veu l'informe de tots els infants.

## Com funciona la sincronització

- **Primer el dispositiu, després el núvol.** Tot es desa primer localment (IndexedDB + localStorage) i es puja al núvol uns segons després
  (1-2 s en acabar una activitat o una compra, ~8 s per a la resta). Sense Internet es continua jugant i es puja quan torna la connexió.
- **En obrir l'app**, si al núvol hi ha una versió més nova (p. ex. s'ha jugat en un altre ordinador), es baixa automàticament.
  Abans de substituir les dades locals es fa una **instantània** (Pares → Còpies de seguretat), per si de cas.
- **Si es juga en dos dispositius** (v2.10.1), abans de pujar es mira si el núvol ha canviat i, si cal, es fusionen les dues còpies:
  no es perd cap activitat ni cap minut. En obrir l'app, l'inici espera aquesta comprovació abans de deixar jugar.
- **No se sincronitzen**: les veus triades, el volum, la velocitat de veu, la música/efectes ni el **PIN** (són de cada dispositiu).
- **Tancar sessió** no esborra res del dispositiu; només deixa de sincronitzar.

## Coses a saber

- **Contrasenyes oblidades:** l'administrador les canvia des de l'app (apartat 7) o a *Authentication → Users → (usuari) → Reset password / Update user*.
- **Pla gratuït:** Supabase **pausa** els projectes gratuïts després d'una setmana sense activitat. Si passa, l'app continua funcionant amb
  les dades locals i mostra «No hi ha connexió amb el servidor»; reactiveu-lo des del tauler de Supabase (*Restore project*).
- **Previsualització dins de Claude:** dins la vista prèvia de claude.ai el navegador no deixa connectar amb Supabase; proveu-ho a GitHub Pages.
- **Privacitat:** al núvol només hi ha el nom de pila, nen/nena i el progrés del joc. No es guarden àudios, fotos ni dades de navegació.
- **Esborrar-ho tot:** esborrar un infant des de l'app elimina també el seu progrés del núvol; esborrar un usuari a *Authentication* elimina
  els seus infants (en cascada).
