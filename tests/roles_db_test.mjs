/* Prova dels tres nivells d'usuaris (v2.21) amb la base de dades i l'Edge Function de debò.
 * Executa supabase/schema.sql en un PostgreSQL local (amb un esquema `auth` mínim) i el codi real de
 * supabase/functions/admin-users/index.ts, substituint només el client de Supabase per consultes psql fetes
 * amb el rol `authenticated` i la identitat de cada usuari (RLS inclosa).
 * Cal: Node 22+, psql i un PostgreSQL de proves on es pugui crear i esborrar la base de dades `omroles`.
 * Ús: PGHOST=... PGUSER=... node --experimental-strip-types roles_db_test.mjs */
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
const ROOT = join(import.meta.dirname, '..');
const psql = (db, sql) => execFileSync('psql', ['-X', '-q', '-A', '-t', '-v', 'ON_ERROR_STOP=1', '-v', 'VERBOSITY=verbose', '-d', db], { input: sql, encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'] }).trim();
const run = (sql) => psql('omroles', sql);
const q = (v) => (v == null ? 'null' : typeof v === 'boolean' ? String(v) : "'" + String(v).replace(/'/g, "''") + "'");
let fails = 0;
const check = (name, ok, extra = '') => { console.log((ok ? 'OK   ' : 'FAIL ') + name, ok ? '' : extra); if (!ok) fails++; };

psql('postgres', 'drop database if exists omroles;');
psql('postgres', 'create database omroles;');
run(`do $$ begin create role anon; exception when duplicate_object then null; end $$;
do $$ begin create role authenticated; exception when duplicate_object then null; end $$;
create schema auth; grant usage on schema auth, public to anon, authenticated;
create table auth.users (id uuid primary key default gen_random_uuid(), email text unique, role text, created_at timestamptz default now(),
  last_sign_in_at timestamptz, banned_until timestamptz, raw_app_meta_data jsonb default '{}');
create table auth.sessions (id uuid primary key, user_id uuid, created_at timestamptz, updated_at timestamptz, refreshed_at timestamp, not_after timestamptz, user_agent text);
create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(current_setting('request.jwt.claims', true), '{}')::jsonb $$;
create function auth.uid() returns uuid language sql stable as $$ select (auth.jwt() ->> 'sub')::uuid $$;
grant execute on all functions in schema auth to anon, authenticated;
-- Com a Supabase: per defecte, les taules noves de public donen permisos a tothom (la protecció és cosa de l'SQL).
alter default privileges in schema public grant all on tables to anon, authenticated;`);
const schema = readFileSync(join(ROOT, 'supabase/schema.sql'), 'utf8');
run(schema); run(schema);
run(readFileSync(join(ROOT, 'supabase/v2.21-administradors.sql'), 'utf8'));
check('schema.sql i v2.21 es poden repetir', true);

const newUser = (email, meta = {}) => run(`insert into auth.users (email, raw_app_meta_data) values (${q(email)}, ${q(JSON.stringify(meta))}) returning id;`);
const S = newUser('super@x.cat'), A = newUser('admin.a@x.cat'), B = newUser('admin.b@x.cat'), F = newUser('familia@x.cat');
run(`insert into public.admins values (${q(S)});`);

/** Consulta com un usuari de l'app: { data, error }. */
function as(uid, sql, role = 'authenticated') {
  try {
    const out = run(`begin; set local role ${role}; set local request.jwt.claims = ${q(JSON.stringify(uid ? { sub: uid } : {}))};
      with r as (${sql}) select coalesce(json_agg(r), '[]') from r; commit;`);
    return { data: JSON.parse(out), error: null };
  } catch (e) { const m = /ERROR:\s+(\w{5}): (.*)/.exec(String(e.stderr)) || []; return { data: null, error: { code: m[1], message: m[2] || String(e.stderr) } }; }
}
const exec = (uid, sql) => { try { run(`begin; set local role authenticated; set local request.jwt.claims = ${q(JSON.stringify({ sub: uid }))}; ${sql}; commit;`); return null; } catch (e) { return String(e.stderr); } };

// ---- Edge Function real, amb un client de Supabase mínim ----
const rowUser = (id) => run(`select json_build_object('id', id, 'email', email) from auth.users where id = ${q(id)};`);
globalThis.__createClient = (_url, _key, opts) => {
  const uid = ((opts.global || {}).headers || {}).Authorization?.replace('Bearer ', '');
  const wrap = (f) => { try { return { data: f(), error: null }; } catch (e) { return { data: {}, error: { message: /duplicate key/.test(String(e.stderr)) ? 'already been registered' : String(e.stderr || e) } }; } };
  return {
    auth: {
      getUser: async (t) => { const r = rowUser(t); return r ? { data: { user: JSON.parse(r) }, error: null } : { data: null, error: { message: 'no' } }; },
      admin: {
        createUser: async (a) => wrap(() => ({ user: JSON.parse(rowUser(newUser(a.email, { provider: 'email', ...a.app_metadata }))) })),
        updateUserById: async (id, a) => wrap(() => {
          if (a.email) run(`update auth.users set email = ${q(a.email)} where id = ${q(id)};`);
          if (a.ban_duration) run(`update auth.users set banned_until = ${a.ban_duration === 'none' ? 'null' : "now() + interval '100 years'"} where id = ${q(id)};`);
          return { user: JSON.parse(rowUser(id)) };
        }),
        deleteUser: async (id) => wrap(() => { run(`delete from auth.users where id = ${q(id)};`); return {}; }),
      },
    },
    rpc(name) {
      const table = name === 'admin_list_accounts';
      let where = '', one = false;
      const b = {
        eq(k, v) { where = ` where ${k} = ${q(v)}`; return b; },
        maybeSingle() { one = true; return b; },
        then(ok, ko) {
          const r = as(uid, table ? `select * from public.${name}()${where}` : `select public.${name}() as v`);
          if (r.data) r.data = table ? (one ? r.data[0] || null : r.data) : r.data[0].v;
          return Promise.resolve(r).then(ok, ko);
        },
      };
      return b;
    },
  };
};
let handler;
globalThis.Deno = { env: { get: (k) => ({ SUPABASE_URL: 'http://x', SUPABASE_SERVICE_ROLE_KEY: 'secret', SUPABASE_ANON_KEY: 'anon' })[k] }, serve: (h) => { handler = h; } };
const src = readFileSync(join(ROOT, 'supabase/functions/admin-users/index.ts'), 'utf8').replace(/^import \{ createClient \}.*$/m, 'const createClient = (globalThis as any).__createClient;');
const tmp = join(mkdtempSync(join(tmpdir(), 'om-edge-')), 'index.mts');
writeFileSync(tmp, src);
await import(pathToFileURL(tmp).href);
async function call(uid, action, payload = {}) {
  const r = await handler(new Request('http://x', { method: 'POST', headers: uid ? { Authorization: 'Bearer ' + uid } : {}, body: JSON.stringify({ action, ...payload }) }));
  return { status: r.status, ...(await r.json()) };
}
const emails = (r) => (r.users || []).map((u) => u.email).join(',');
const PW = 'contrasenya-1';

// ---- Nomenar administradors ----
check('una família no pot nomenar administradors', /superadministrador/.test(as(F, `select public.set_account_admin(${q(F)}, true)`).error?.message));
check('una família no pot escriure a account_admins', !!exec(F, `insert into public.account_admins (user_id) values (${q(F)})`));
check('una família no pot escriure a admins', !!exec(F, `insert into public.admins (user_id) values (${q(F)})`));
check('el superadministrador nomena A i B', !as(S, `select public.set_account_admin(${q(A)}, true)`).error && !as(S, `select public.set_account_admin(${q(B)}, true)`).error);
check('un administrador no pot nomenar-ne', !!as(A, `select public.set_account_admin(${q(F)}, true)`).error);
check('un administrador no es pot fer superadministrador', !!exec(A, `insert into public.admins (user_id) values (${q(A)})`));
check('el superadministrador no es pot convertir en administrador', !!as(S, `select public.set_account_admin(${q(S)}, true)`).error);
check('anònim: sense accés a res', ['select * from public.admin_list_accounts()', 'select * from public.account_admins', 'select public.is_account_admin()'].every((x) => as(null, x, 'anon').error));

// ---- Edge Function ----
check('sense sessió → 401', (await call(null, 'list')).status === 401);
check('família → 403 (list i create)', (await call(F, 'list')).status === 403 && (await call(F, 'create', { email: 'z@x.cat', password: PW })).status === 403);
const a1 = await call(A, 'create', { email: 'a1@x.cat', password: PW }), b1 = await call(B, 'create', { email: 'b1@x.cat', password: PW });
check('A i B creen un compte cadascun', a1.status === 200 && b1.status === 200, JSON.stringify([a1, b1]));
const A1 = a1.user.id, B1 = b1.user.id;
check('A només veu el que ha creat', emails(await call(A, 'list')) === 'a1@x.cat', emails(await call(A, 'list')));
check('B només veu el que ha creat', emails(await call(B, 'list')) === 'b1@x.cat');
const all = await call(S, 'list');
check('el superadministrador ho veu tot, amb rols i qui ha creat què', all.users.length === 6 && all.users.find((u) => u.id === A).role === 'admin' && all.users.find((u) => u.id === S).role === 'super' && all.users.find((u) => u.id === A1).created_by_email === 'admin.a@x.cat', JSON.stringify(all));
for (const [who, id] of [['un compte de B', B1], ['una família antiga', F], ['B', B], ['el superadministrador', S], ['ell mateix per aquesta via', A]]) {
  const st = [];
  for (const [ac, p] of [['update', { password: PW }], ['update', { email: 'robat@x.cat' }], ['disable', {}], ['enable', {}], ['delete', { confirm: 'ELIMINAR' }]]) st.push((await call(A, ac, { id, ...p })).status);
  check('A no pot tocar ' + who, st.every((x) => x === 403), st.join());
}
check('A canvia, deshabilita i habilita el seu', (await call(A, 'update', { id: A1, email: 'a1b@x.cat', password: PW })).status === 200 && (await call(A, 'disable', { id: A1 })).disabled === true && (await call(A, 'enable', { id: A1 })).disabled === false);

// Un compte creat per A que passa a ser administrador queda fora del seu abast
as(S, `select public.set_account_admin(${q(A1)}, true)`);
check('A ja no pot tocar un compte seu que ara és administrador', (await call(A, 'update', { id: A1, password: PW })).status === 403 && (await call(A, 'delete', { id: A1, confirm: 'ELIMINAR' })).status === 403 && (await call(A, 'list')).users[0].can_manage === false);
check('el superadministrador no esborra un administrador sense treure-li el rol', (await call(S, 'delete', { id: A1, confirm: 'ELIMINAR' })).status === 403);
as(S, `select public.set_account_admin(${q(A1)}, false)`);

// Progrés dels infants
exec(A1, `insert into public.children (name) values ('Pau')`); exec(F, `insert into public.children (name) values ('Ona')`);
run(`insert into public.progress (child_id, saved_at, schema_version, checksum, state) select id, now(), 3, '', '{}' from public.children;`);
check('A veu el nom dels infants dels seus comptes', (await call(A, 'list')).users[0].children.join() === 'Pau');
check('A no pot llegir infants ni progrés de ningú més', as(A, 'select * from public.children').data.length === 0 && as(A, 'select * from public.progress').data.length === 0 && as(A, 'select * from public.admin_list_children()').data.length === 0);
check('el superadministrador els llegeix tots', as(S, 'select * from public.progress').data.length === 2 && as(S, 'select * from public.admin_list_children()').data.length === 2);

// Deshabilitar o treure el rol
check('el superadministrador deshabilita B', (await call(S, 'disable', { id: B })).status === 200);
check('un administrador deshabilitat ja no pot fer res', (await call(B, 'list')).status === 403);
check('esborrar demana ELIMINAR', (await call(A, 'delete', { id: A1, confirm: 'x' })).status === 400);
check('A esborra el seu, amb els infants', (await call(A, 'delete', { id: A1, confirm: 'eliminar' })).status === 200 && run('select count(*) from public.children;') === '1');
as(S, `select public.set_account_admin(${q(A)}, false)`);
check('sense el rol, A torna a ser família', (await call(A, 'list')).status === 403);
check('el compte del superadministrador no es pot deshabilitar ni esborrar', (await call(S, 'disable', { id: S })).status === 403 && (await call(S, 'delete', { id: S, confirm: 'ELIMINAR' })).status === 403);
check('B1 continua existint i el gestiona el superadministrador', (await call(S, 'update', { id: B1, password: PW })).status === 200);

// ---- v2.22: informe per parades (admin_progress_report) ----
run(readFileSync(join(ROOT, 'supabase/v2.22-informe.sql'), 'utf8')); run(readFileSync(join(ROOT, 'supabase/v2.22-informe.sql'), 'utf8'));
const X = newUser('admin.x@x.cat'), Y = newUser('admin.y@x.cat');
run(`insert into public.account_admins (user_id) values (${q(X)}), (${q(Y)});`);
const F1 = newUser('f1@x.cat', { created_by: X }), F2 = newUser('f2@x.cat', { created_by: X }), F3 = newUser('f3@x.cat', { created_by: Y });
const kid = (parent, name, state) => { const id = run(`insert into public.children (parent_id, name) values (${q(parent)}, ${q(name)}) returning id;`);
  if (state) run(`insert into public.progress (child_id, saved_at, schema_version, checksum, state) values (${q(id)}, now(), 3, 'x', ${q(JSON.stringify(state))}::jsonb);`); return id; };
const st = (share) => ({ settings: { shareProgress: share, startAt: { abac: 'ab-f5' }, pin: '9999', voiceCa: 'Montse' }, profile: { name: 'secret' }, wallet: { stars: 7 }, inventory: { pet: { name: 'Espurna' } },
  progress: { abac: { 'ab-zero': { plays: 2, stars: 3 } }, math: { 'm-add10': { plays: 5 } } }, mastery: { 'abac.zero': { level: 2 }, 'math.add10': { level: 4 } },
  history: [{ t: 1, area: 'math', unit: 'm-add10', n: 6 }, { t: 2, area: 'abac', unit: 'ab-zero', n: 6, first: 5 }, { t: 3, area: 'abac', unit: 'place', n: 4 }] });
kid(F1, 'Comparteix', st(true)); kid(F2, 'No comparteix', st(false)); kid(F2, 'Sense dades', null); kid(F3, 'D\'un altre', st(true));
const repX = as(X, 'select * from public.admin_progress_report()').data, shared = repX.find((r) => r.name === 'Comparteix');
check('informe: l\'administrador només veu els infants dels comptes que ha creat', repX.length === 3 && !repX.some((r) => r.name === 'D\'un altre'), JSON.stringify(repX));
check('informe: sense permís de la família (o sense dades), cap dada', repX.filter((r) => r.name !== 'Comparteix').every((r) => r.data === null), JSON.stringify(repX));
check('informe: amb permís, només les dades de joc', shared && JSON.stringify(Object.keys(shared.data).sort()) === '["history","mastery","progress","settings"]' &&
  shared.data.progress.math['m-add10'].plays === 5 && shared.data.history.length === 3 && shared.data.mastery['abac.zero'].level === 2 && JSON.stringify(shared.data.settings) === '{"startAt":{"abac":"ab-f5"}}' &&
  !/secret|9999|Montse|Espurna|wallet/.test(JSON.stringify(shared.data)), JSON.stringify(shared));
const repS = as(S, 'select * from public.admin_progress_report()').data;
check('informe: el superadministrador veu tots els infants amb dades', ['Comparteix', 'No comparteix', 'D\'un altre'].every((n) => repS.some((r) => r.name === n && r.data)) && repS.some((r) => r.name === 'Sense dades' && r.data === null), JSON.stringify(repS.map((r) => [r.name, !!r.data])));
check('informe: una família no veu res', as(F1, 'select * from public.admin_progress_report()').data.length === 0);
check('informe: sense sessió no es pot cridar', as(null, 'select * from public.admin_progress_report()', 'anon').error !== null);
run(`update auth.users set banned_until = now() + interval '1 day' where id = ${q(X)};`);
check('informe: un administrador deshabilitat no veu res', as(X, 'select * from public.admin_progress_report()').data.length === 0);

// SQL encara no executat
run('drop function public.is_account_admin() cascade;');
const miss = await call(S, 'list');
check('sense l\'SQL de la v2.21 no es fa res', miss.status === 500, JSON.stringify(miss));
psql('postgres', 'drop database omroles;');
console.log(fails ? 'FAILS ' + fails : 'TOT BÉ');
process.exit(fails ? 1 : 0);
