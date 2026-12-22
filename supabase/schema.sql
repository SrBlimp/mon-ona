-- =====================================================================
-- El món de l'Ona — base de dades de Supabase
-- Executeu aquest fitxer sencer a Supabase → SQL Editor → New query → Run.
-- Es pot tornar a executar sense perill (no esborra dades).
-- =====================================================================

-- Infants: cada infant pertany a un compte de pare/mare (usuari de Supabase Auth).
create table if not exists public.children (
  id          uuid primary key default gen_random_uuid(),
  parent_id   uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name        text not null check (char_length(name) between 1 and 30),
  gender      text not null default 'f' check (gender in ('f', 'm')),
  created_at  timestamptz not null default now()
);
create index if not exists children_parent_idx on public.children(parent_id);

-- Progrés: l'estat complet de l'app de cada infant (un document JSON versionat).
create table if not exists public.progress (
  child_id        uuid primary key references public.children(id) on delete cascade,
  saved_at        timestamptz not null,
  schema_version  int not null,
  checksum        text not null,
  state           jsonb not null check (pg_column_size(state) < 5000000),
  updated_at      timestamptz not null default now()
);

-- Superadministradors: poden CONSULTAR (només lectura) tots els infants i gestionar tots els comptes.
-- (Els administradors de la v2.21, que només gestionen els comptes que creen, són a `account_admins`.)
create table if not exists public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);

-- Funció auxiliar: l'usuari actual és superadministrador?
create or replace function public.is_admin()
returns boolean
language sql stable security definer
set search_path = public
as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;

-- ---------------------------------------------------------------------
-- Seguretat a nivell de fila (RLS)
-- ---------------------------------------------------------------------
alter table public.children enable row level security;
alter table public.progress enable row level security;
alter table public.admins   enable row level security;

-- Ningú sense sessió no pot accedir a res.
revoke all on public.children, public.progress, public.admins from anon;
grant select, insert, update, delete on public.children, public.progress to authenticated;
grant select on public.admins to authenticated;

-- children: els pares gestionen els seus infants; els administradors només els poden veure.
drop policy if exists children_select on public.children;
create policy children_select on public.children for select to authenticated
  using (parent_id = auth.uid() or public.is_admin());
drop policy if exists children_insert on public.children;
create policy children_insert on public.children for insert to authenticated
  with check (parent_id = auth.uid());
drop policy if exists children_update on public.children;
create policy children_update on public.children for update to authenticated
  using (parent_id = auth.uid()) with check (parent_id = auth.uid());
drop policy if exists children_delete on public.children;
create policy children_delete on public.children for delete to authenticated
  using (parent_id = auth.uid());

-- progress: només el pare/mare de l'infant pot escriure; els administradors només poden llegir.
drop policy if exists progress_select on public.progress;
create policy progress_select on public.progress for select to authenticated
  using (exists (select 1 from public.children c where c.id = child_id and (c.parent_id = auth.uid() or public.is_admin())));
drop policy if exists progress_insert on public.progress;
create policy progress_insert on public.progress for insert to authenticated
  with check (exists (select 1 from public.children c where c.id = child_id and c.parent_id = auth.uid()));
drop policy if exists progress_update on public.progress;
create policy progress_update on public.progress for update to authenticated
  using (exists (select 1 from public.children c where c.id = child_id and c.parent_id = auth.uid()))
  with check (exists (select 1 from public.children c where c.id = child_id and c.parent_id = auth.uid()));
drop policy if exists progress_delete on public.progress;
create policy progress_delete on public.progress for delete to authenticated
  using (exists (select 1 from public.children c where c.id = child_id and c.parent_id = auth.uid()));

-- admins: cada usuari només pot comprovar si ell mateix és administrador. No s'hi pot escriure des de l'app.
drop policy if exists admins_self on public.admins;
create policy admins_self on public.admins for select to authenticated
  using (user_id = auth.uid());

-- ---------------------------------------------------------------------
-- Llista de tots els infants amb el correu de la família (només per a administradors)
-- ---------------------------------------------------------------------
-- v2.2: curs de l'infant (opcional; l'estat també el porta). Cal esborrar la funció perquè canvia el que retorna.
alter table public.children add column if not exists grade text
  check (grade is null or grade in ('i3', 'i4', 'i5', 'p1', 'p2', 'p3', 'p4', 'p5', 'p6'));
drop function if exists public.admin_list_children();
create or replace function public.admin_list_children()
returns table (id uuid, name text, gender text, grade text, parent_email text, saved_at timestamptz, created_at timestamptz)
language sql stable security definer
set search_path = public
as $$
  select c.id, c.name, c.gender, c.grade, u.email::text, p.saved_at, c.created_at
  from public.children c
  join auth.users u on u.id = c.parent_id
  left join public.progress p on p.child_id = c.id
  where public.is_admin()
  order by u.email, c.name;
$$;
revoke all on function public.admin_list_children() from public, anon;
grant execute on function public.admin_list_children() to authenticated;
revoke all on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

-- ---------------------------------------------------------------------
-- v2.17: dispositius amb la sessió oberta (Pares → Compte i infants)
-- ---------------------------------------------------------------------
-- Cada família només pot veure i tancar les sessions del seu propi compte.
-- Supabase Auth guarda una fila a auth.sessions per cada dispositiu on s'ha entrat.
-- Tancar-ne una esborra la fila (i, en cascada, els seus refresh tokens): aquell dispositiu
-- deixa de sincronitzar quan ha de renovar la sessió (com a molt 1 h) i demana tornar a entrar.
create or replace function public.my_sessions()
returns table (id uuid, created_at timestamptz, last_seen timestamptz, user_agent text, is_current boolean)
language sql stable security definer
set search_path = public
as $$
  select s.id, s.created_at,
         greatest(s.updated_at, s.refreshed_at at time zone 'UTC', s.created_at),
         s.user_agent,
         s.id::text = coalesce(auth.jwt() ->> 'session_id', '')
  from auth.sessions s
  where s.user_id = auth.uid()
    and (s.not_after is null or s.not_after > now())
  order by 3 desc nulls last;
$$;
revoke all on function public.my_sessions() from public, anon;
grant execute on function public.my_sessions() to authenticated;

create or replace function public.revoke_my_session(sid uuid)
returns boolean
language plpgsql volatile security definer
set search_path = public
as $$
declare n int;
begin
  if auth.uid() is null then return false; end if;
  delete from auth.sessions where id = sid and user_id = auth.uid();
  get diagnostics n = row_count;
  return n > 0;
end;
$$;
revoke all on function public.revoke_my_session(uuid) from public, anon;
grant execute on function public.revoke_my_session(uuid) to authenticated;

-- ---------------------------------------------------------------------
-- v2.21: tres nivells d'usuaris (superadministrador, administrador i família)
-- ---------------------------------------------------------------------
-- Tres nivells:
--   · Superadministrador (taula `admins`): consulta tots els infants, gestiona tots els comptes i nomena administradors.
--   · Administrador (taula `account_admins`): crea comptes de família i només veu i gestiona els que ha creat ell.
--     No pot consultar el progrés dels infants d'altres famílies.
--   · Família: la resta de comptes. Només els seus infants.
-- Qui ha creat cada compte es desa a auth.users.raw_app_meta_data ->> 'created_by'. Només ho pot escriure
-- l'Edge Function `admin-users` (clau secreta): un usuari no pot canviar les seves app_metadata.
create table if not exists public.account_admins (
  user_id     uuid primary key references auth.users(id) on delete cascade,
  granted_by  uuid references auth.users(id) on delete set null,
  granted_at  timestamptz not null default now()
);
alter table public.account_admins enable row level security;
revoke all on public.account_admins from anon, authenticated;
grant select on public.account_admins to authenticated;
-- Cada usuari només pot comprovar si ell mateix n'és. S'hi escriu només amb set_account_admin().
drop policy if exists account_admins_self on public.account_admins;
create policy account_admins_self on public.account_admins for select to authenticated
  using (user_id = auth.uid());

-- L'usuari actual és administrador (no superadministrador)? Un compte deshabilitat deixa de ser-ho a l'instant.
create or replace function public.is_account_admin()
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.account_admins a join auth.users u on u.id = a.user_id
    where a.user_id = auth.uid() and (u.banned_until is null or u.banned_until <= now()));
$$;
revoke all on function public.is_account_admin() from public, anon;
grant execute on function public.is_account_admin() to authenticated;

-- Comptes que pot veure qui ho demana: tots (superadministrador), els que ha creat (administrador) o cap (família).
-- `can_manage`: pot canviar-ne el correu i la contrasenya. Un administrador no pot tocar mai un altre administrador,
-- encara que n'hagi creat el compte; el compte d'un superadministrador només el pot canviar ell mateix.
create or replace function public.admin_list_accounts()
returns table (id uuid, email text, created_at timestamptz, last_sign_in_at timestamptz, disabled boolean,
               role text, created_by_email text, can_manage boolean, children text[])
language sql stable security definer
set search_path = ''
as $$
  with me as (select auth.uid() as uid, public.is_admin() as sup, public.is_account_admin() as adm),
  acc as (
    select u.*, u.raw_app_meta_data ->> 'created_by' as creator,
           case when exists (select 1 from public.admins a where a.user_id = u.id) then 'super'
                when exists (select 1 from public.account_admins a where a.user_id = u.id) then 'admin'
                else 'family' end as acc_role
    from auth.users u)
  select acc.id, acc.email::text, acc.created_at, acc.last_sign_in_at,
         coalesce(acc.banned_until > now(), false),
         acc.acc_role, c.email::text,
         case when me.sup then acc.acc_role <> 'super' or acc.id = me.uid else acc.acc_role = 'family' end,
         array(select k.name from public.children k where k.parent_id = acc.id order by k.name)
  from me cross join acc
  left join auth.users c on c.id::text = acc.creator
  where me.sup or (me.adm and acc.creator = me.uid::text and acc.id <> me.uid)
  order by acc.email;
$$;
revoke all on function public.admin_list_accounts() from public, anon;
grant execute on function public.admin_list_accounts() to authenticated;

-- Nomenar o treure un administrador: només el superadministrador.
create or replace function public.set_account_admin(target uuid, make boolean)
returns boolean
language plpgsql volatile security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Només el superadministrador pot nomenar o treure administradors.' using errcode = '42501';
  end if;
  if exists (select 1 from public.admins where user_id = target) then
    raise exception 'Aquest compte ja és superadministrador.';
  end if;
  if not exists (select 1 from auth.users where id = target) then
    raise exception 'Aquest compte ja no existeix.';
  end if;
  if make then
    insert into public.account_admins (user_id, granted_by) values (target, auth.uid()) on conflict (user_id) do nothing;
  else
    delete from public.account_admins where user_id = target;
  end if;
  return coalesce(make, false);
end;
$$;
revoke all on function public.set_account_admin(uuid, boolean) from public, anon;
grant execute on function public.set_account_admin(uuid, boolean) to authenticated;

-- =====================================================================
-- PER FER-VOS SUPERADMINISTRADOR (executeu-ho després de crear el vostre usuari,
-- canviant el correu pel vostre):
--
--   insert into public.admins (user_id)
--   select id from auth.users where email = 'el-vostre-correu@exemple.com'
--   on conflict do nothing;
-- =====================================================================

-- ---------------------------------------------------------------------
-- v2.22: informe per parades per a administradors (vegeu v2.22-informe.sql)
-- ---------------------------------------------------------------------
-- Qui ho demana veu l'INFORME PER PARADES (i res més de l'estat) d'aquests infants:
--   · Superadministrador: tots (ja pot consultar tot el progrés).
--   · Administrador: els dels comptes que ha creat ell, i només si la família ho ha permès
--     (Pares → Configuració → «Compartir l'informe per parades», `settings.shareProgress`). Si no, la fila surt amb `data` nul.
--   · Família: cap fila.
-- `data` porta només: progress (parades jugades i estrelles), history (partides: exercicis, encerts, pistes, errors i temps),
-- mastery (nivell de cada concepte) i settings.startAt. No porta el perfil, la configuració, el PIN, la casa, el drac ni les monedes.
create or replace function public.admin_progress_report()
returns table (child_id uuid, name text, grade text, parent_email text, saved_at timestamptz, data jsonb)
language sql stable security definer
set search_path = ''
as $$
  with me as (select auth.uid() as uid, public.is_admin() as sup, public.is_account_admin() as adm)
  select c.id, c.name, c.grade, u.email::text, p.saved_at,
         case when p.state is not null and (me.sup or coalesce(p.state -> 'settings' ->> 'shareProgress', 'false') = 'true') then
           jsonb_build_object(
             'progress', case when jsonb_typeof(p.state -> 'progress') = 'object' then p.state -> 'progress' else '{}'::jsonb end,
             'history', case when jsonb_typeof(p.state -> 'history') = 'array' then p.state -> 'history' else '[]'::jsonb end,
             'mastery', case when jsonb_typeof(p.state -> 'mastery') = 'object' then p.state -> 'mastery' else '{}'::jsonb end,
             'settings', jsonb_build_object('startAt', coalesce(p.state -> 'settings' -> 'startAt', '{}'::jsonb)))
         end
  from me cross join public.children c
  join auth.users u on u.id = c.parent_id
  left join public.progress p on p.child_id = c.id
  where me.sup or (me.adm and u.raw_app_meta_data ->> 'created_by' = me.uid::text and u.id <> me.uid)
  order by u.email, c.name;
$$;
revoke all on function public.admin_progress_report() from public, anon;
grant execute on function public.admin_progress_report() to authenticated;
