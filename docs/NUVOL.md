# Sincronització al núvol (arquitectura)

La sincronització amb **Supabase** ja està implementada i és **opcional**: si `js/config.js` és buit, l'app funciona
només amb les dades locals. Per activar-la, seguiu [SUPABASE.md](SUPABASE.md).

## Peces

| Fitxer | Paper |
|---|---|
| `js/config.js` | URL del projecte i clau pública (*anon/publishable*). Mai la `service_role`. |
| `js/vendor/supabase.js` | Llibreria oficial `@supabase/supabase-js` v2 (UMD), inclosa al repositori perquè funcioni sense CDN i sense connexió. Llicència MIT a `LICENSE-supabase-js.txt`. |
| `js/core/cloud.js` | `OM.cloud`: sessió, llista d'infants, pujar/baixar progrés, mode administrador. |
| `supabase/schema.sql` | Taules, polítiques RLS i funció `admin_list_children()`. |
| `supabase/v2.22-informe.sql` | (v2.22) `admin_progress_report()`: informe per parades per al superadministrador (tots els infants) i per a l'administrador (infants dels comptes que ha creat, només si la família té `settings.shareProgress`). Retorna només `progress`, `history`, `mastery` i `settings.startAt`. |

## Model de dades

- `children(id, parent_id, name, gender, created_at)`: un registre per infant; `parent_id` és l'usuari de la família.
- `progress(child_id, saved_at, schema_version, checksum, state jsonb, updated_at)`: l'estat complet de l'infant (el mateix JSON que la còpia de seguretat, sense el PIN).
- `admins(user_id)`: superadministradors, que poden consultar-ho tot. `is_admin()` (security definer) s'usa a les polítiques.
- `account_admins(user_id, granted_by, granted_at)` (v2.21): administradors, que només gestionen els comptes que han creat. És una taula a part
  perquè les polítiques i les versions antigues de l'Edge Function, que miren `admins`, no els donin mai permisos de superadministrador.
  Qui ha creat cada compte es desa a `auth.users.raw_app_meta_data.created_by` (només l'escriu l'Edge Function). `admin_list_accounts()` decideix
  quins comptes veu i pot gestionar cadascú; `set_account_admin()` nomena o treu administradors.

## Flux

1. `StorageManager` desa sempre en local; després crida `remote.push(envelope)` (punt d'extensió `setRemote`).
2. `OM.cloud.schedule()` espera 1,2 s (activitats, compres, canvis de nom, importacions) o 8 s (la resta; no endarrereix una pujada ràpida ja programada).
   Si falla, queda marcat com a pendent (`om:cloud:pending`) i es reintenta cada 30 s, en tornar la connexió i en obrir l'app.
3. **Abans de cada pujada** (v2.10.1, `cloud._sync`) es llegeix el `saved_at` del núvol i es compara amb la **base**: l'estat del núvol de l'última
   vegada que aquest dispositiu hi va pujar o en va baixar (`storage.putBase/getBase`, a IndexedDB). Si coincideixen, es puja. Si no, un altre
   dispositiu hi ha desat: es baixa la seva còpia i es **fusiona** amb la local (`OM.merge(base, local, núvol)`, `js/core/merge.js`): historial unit,
   temps i activitats de cada dia, estrelles, monedes i partides sumant els increments de cada banda, dies/medalles/objectes units, i la resta
   (configuració, mascota...) el valor que ha canviat. Si es juga una activitat en aquell moment, la fusió s'espera a tornar al mapa.
   (v2.27) Si en una banda s'ha restablert, restaurat o importat el progrés (`meta.epoch` més nou), no es fusiona: aquella còpia mana.
   `meta.up` guarda l'última pujada de cada dispositiu, per saber si una pujada sense resposta va arribar.
   Fins a la 2.10.0 es comparava amb `updatedAt` local, que es posa a «ara» en obrir l'app: el local semblava sempre més nou i un segon dispositiu
   trepitjava el progrés del primer.
   En arrencar (`app.js`) i en tornar a la pestanya, `startupSync()` fa aquesta comprovació i la pantalla d'inici no deixa jugar fins que acaba (màx. 8 s).
4. Cada dispositiu guarda en una memòria cau local (IndexedDB) l'estat de cada infant que hi ha jugat, per poder canviar d'infant sense connexió.
5. El **mode consulta** (`OM.store.view()`) mostra l'estat d'un altre infant al panell de pares sense desar res: `store.change()` no fa res,
   `storage` bloqueja qualsevol desament d'aquest estat i la sincronització en segon pla queda aturada fins a `endView()`.

## Seguretat

- La clau del navegador és pública; la protecció la fan les polítiques RLS (cada família només veu les seves files;
  l'administrador només pot **llegir** les dels altres).
- No es pugen preferències del dispositiu (veus, volum, PIN).
- Les dades d'un dispositiu vinculat a un compte no es pugen mai a un altre compte que hi iniciï sessió.
