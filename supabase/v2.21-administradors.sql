-- =====================================================================
-- El món de l'Ona · v2.21: tres nivells d'usuaris (superadministrador, administrador i família)
-- Executeu-ho una vegada a Supabase → SQL Editor → New query → Run.
-- Es pot tornar a executar sense problemes. No esborra ni canvia cap dada.
-- Qui ara és a la taula `admins` passa a dir-se superadministrador i conserva tots els permisos.
-- Després, torneu a desplegar l'Edge Function `admin-users` (docs/SUPABASE.md, apartat 7).
-- =====================================================================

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
