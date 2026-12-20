-- =====================================================================
-- El món de l'Ona · v2.17: veure i tancar les sessions obertes en altres dispositius
-- Executeu-ho una vegada a Supabase → SQL Editor → New query → Run.
-- Es pot tornar a executar sense problemes. No esborra ni canvia cap dada.
-- Si no s'executa, l'app funciona igual: a Pares → Compte i infants només hi haurà
-- el botó per tancar la sessió en tots els altres dispositius alhora.
-- =====================================================================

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
