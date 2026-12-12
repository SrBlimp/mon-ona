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

Això crea les taules `children` (infants), `progress` (progrés de cada infant) i `admins`, i activa la seguretat a nivell de fila (RLS):

| Qui | Què pot fer |
|---|---|
| Una família (pare/mare) | Veure, afegir, canviar i esborrar **els seus** infants i el seu progrés |
| L'administrador | Tot l'anterior amb els seus propis infants **i veure (només lectura)** tots els infants de totes les famílies |
| Algú sense sessió | Res |

## 3. Crear els comptes de les famílies

Menú **Authentication → Users → Add user → Create new user**:

- Correu i contrasenya de la família.
- Marqueu **Auto Confirm User** (així no cal confirmar el correu).

Repetiu-ho per a cada família i també per al vostre compte d'administrador.

> Recomanat: a **Authentication → Sign In / Providers** (o *Settings*), desactiveu **Allow new users to sign up**, perquè només
> pugueu crear comptes vosaltres. L'app no té cap pantalla de registre.

## 4. Fer-vos administrador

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
   - compte amb **més d'un** → «Qui juga avui?» amb els noms.
4. Des de Pares → **☁️ Compte i infants** podeu **afegir més infants**, canviar-los el nom o el gènere, o esborrar-los.
   **Tancar sessió** només es pot fer des d'aquí (amb el PIN): es torna a la pantalla d'inici de sessió i el progrés queda guardat
   al dispositiu i al núvol, però no es pot jugar fins que algú torni a entrar.
- **Sense Internet:** si l'ordinador ja havia iniciat sessió alguna vegada, es pot jugar igualment amb les dades del dispositiu
  i el progrés es puja quan torna la connexió. Sense cap sessió prèvia, cal connexió per entrar la primera vegada.
- Si canvieu la contrasenya d'una família a Supabase, els seus dispositius tornaran a demanar-la la propera vegada que s'obrin amb connexió.
- Si `js/config.js` és buit, l'app funciona com abans, sense comptes i només amb les dades del dispositiu.
5. L'administrador veu, a la mateixa pestanya, la secció **Administració: tots els infants** → *Veure progrés* obre el resum,
   els conceptes i l'historial d'aquell infant en **mode consulta** (no es pot modificar res). *Sortir de la consulta* torna a les vostres dades.
   Sota cada infant hi ha també la seva configuració principal (drac, tema de l'àlbum, idioma, lletra, cursos per món...), llegida del progrés al núvol (v2.14.1).

## 7. Comptes de família des de l'app (opcional, v2.4)

Amb aquest pas, l'administrador pot **crear comptes de família, canviar-ne el correu i la contrasenya, deshabilitar-los i esborrar-los** des de
Pares → ☁️ Compte i infants → *Administració: comptes de família*, sense entrar a Supabase. Ho fa una **Edge Function** (un petit programa
que s'executa als servidors de Supabase): és l'única peça que té la clau secreta, que Supabase hi posa automàticament.
**No cal copiar cap clau enlloc.** Abans de fer res, la funció comprova que qui ho demana és a la taula `admins`.

1. Al tauler de Supabase, menú esquerre → **Edge Functions** → **Deploy a new function** → **Via Editor**.
2. Nom de la funció: **`admin-users`** (exactament així).
3. Esborreu el codi d'exemple i enganxeu-hi tot el contingut de
   [`supabase/functions/admin-users/index.ts`](../supabase/functions/admin-users/index.ts). Premeu **Deploy function**.
4. Deixeu activada l'opció **Verify JWT** (o *Enforce JWT verification*), que ja ve activada per defecte.
5. Proveu-ho: a l'app, entreu amb el compte d'administrador → Pares → Compte i infants → **👥 Carregar els comptes**.
   Si diu «Encara no s'ha desplegat la funció», reviseu que el nom sigui `admin-users`.

| Acció | Què passa |
|---|---|
| Crear | Compte ja confirmat (no s'envia cap correu). Contrasenya de 8 caràcters com a mínim; apunteu-la per donar-la a la família. |
| Canviar el correu | Immediat, sense correu de confirmació. La família entra amb el correu nou i la mateixa contrasenya. |
| Canviar la contrasenya | Els dispositius on ja s'havia entrat la demanaran quan caduqui la sessió. |
| Deshabilitar / Habilitar | El compte no pot iniciar sessió, però no s'esborra res (infants i progrés es conserven). Els dispositius on ja s'havia entrat deixen de sincronitzar en caducar la sessió (≤ 1 hora). Es torna a habilitar amb un clic. |
| Esborrar | Cal escriure **ELIMINAR**. S'esborren també els seus infants i tot el seu progrés del núvol. **No es pot desfer.** |

Els comptes d'administrador no es poden esborrar ni deshabilitar des de l'app, ni modificar (llevat del vostre). Si actualitzeu l'app i aquest fitxer canvia,
torneu a enganxar el codi a la funció (Edge Functions → `admin-users` → *Code* → *Deploy*).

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
