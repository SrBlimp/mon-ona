-- =====================================================================
-- El món de l'Ona · v2.22: informe per parades per a administradors
-- Executeu-ho una vegada a Supabase → SQL Editor → New query → Run.
-- Es pot tornar a executar sense problemes. No esborra ni canvia cap dada. Cal haver executat abans v2.21-administradors.sql.
-- =====================================================================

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
