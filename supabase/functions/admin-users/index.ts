// =====================================================================
// El món de l'Ona — Edge Function «admin-users» (gestió de comptes de família)
//
// La poden fer servir (v2.21, cal supabase/v2.21-administradors.sql):
//   · el superadministrador (taula public.admins): tots els comptes
//   · els administradors (taula public.account_admins): només els comptes de família que han creat ells
// Accions (cos JSON { action, ... }):
//   list                         → llista dels comptes (correu, infants, dates)
//   create { email, password }   → crea un compte de família ja confirmat i apunta qui l'ha creat (app_metadata.created_by)
//   update { id, email?, password? } → canvia el correu i/o la contrasenya d'un compte
//   disable { id } / enable { id } → deshabilita (no pot entrar) o torna a habilitar un compte, sense esborrar res
//   delete { id, confirm: 'ELIMINAR' } → esborra un compte de família (i, en cascada, els seus infants i el progrés)
// Un compte d'administrador no es pot esborrar: abans el superadministrador li ha de treure el rol.
// Qui pot veure i tocar cada compte ho decideix la base de dades (admin_list_accounts()), amb la sessió de qui ho demana.
// Nomenar administradors no passa per aquí: ho fa la funció SQL set_account_admin().
//
// La clau secreta (service_role / secret) la posa Supabase automàticament a l'entorn
// de la funció: MAI s'ha de copiar a l'app ni al repositori.
// Desplegament: vegeu docs/SUPABASE.md, apartat «Comptes de família des de l'app».
// =====================================================================
import { createClient } from 'npm:@supabase/supabase-js@2';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });
const fail = (status: number, error: string) => json({ error }, status);

/** Clau secreta: format nou (SUPABASE_SECRET_KEYS, JSON) o antic (SUPABASE_SERVICE_ROLE_KEY). */
function secretKey(): string {
  try {
    const keys = JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') || '{}');
    if (keys && typeof keys === 'object') {
      const k = keys.default || Object.values(keys)[0];
      if (typeof k === 'string' && k) return k;
    }
  } catch (_e) { /* format antic */ }
  return Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';
}

/** Clau pública (publishable/anon): per fer consultes amb els permisos de l'usuari que crida (RLS). */
function publicKey(req: Request): string {
  try {
    const keys = JSON.parse(Deno.env.get('SUPABASE_PUBLISHABLE_KEYS') || '{}');
    if (keys && typeof keys === 'object') {
      const k = keys.default || Object.values(keys)[0];
      if (typeof k === 'string' && k) return k;
    }
  } catch (_e) { /* format antic */ }
  return Deno.env.get('SUPABASE_ANON_KEY') || req.headers.get('apikey') || '';
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const cleanEmail = (e: unknown) => String(e || '').trim().toLowerCase();
function checkPassword(p: unknown): string | null {
  const s = String(p || '');
  if (s.length < 8) return 'La contrasenya ha de tenir com a mínim 8 caràcters.';
  if (s.length > 72) return 'La contrasenya és massa llarga (màxim 72 caràcters).';
  return null;
}
function authError(e: { message?: string } | null): string {
  const m = String((e && e.message) || e || '');
  if (/already been registered|already registered|email_exists|already exists/i.test(m)) return 'Ja hi ha un compte amb aquest correu.';
  if (/weak|password/i.test(m)) return 'La contrasenya no és vàlida: ' + m;
  if (/email/i.test(m)) return 'El correu no és vàlid: ' + m;
  return m || 'Error desconegut.';
}

type Account = { id: string; email: string; role: 'super' | 'admin' | 'family'; can_manage: boolean };
const NOT_YOURS = 'Aquest compte no existeix o no el podeu gestionar.';
function sqlError(e: { code?: string; message?: string }): string {
  return e.code === 'PGRST202' ? 'Cal executar supabase/v2.21-administradors.sql a Supabase (vegeu docs/SUPABASE.md, apartat 7).' : (e.message || 'Error desconegut.');
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return fail(405, 'Mètode no permès.');

  const url = Deno.env.get('SUPABASE_URL') || '';
  const key = secretKey();
  if (!url || !key) return fail(500, 'La funció no troba la configuració de Supabase.');
  const admin = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });

  // 1) Qui fa la petició? (testimoni de sessió de l'usuari que envia l'app)
  const token = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
  if (!token) return fail(401, 'Cal iniciar sessió.');
  const { data: who, error: whoErr } = await admin.auth.getUser(token);
  if (whoErr || !who || !who.user) return fail(401, 'La sessió ha caducat. Torneu a iniciar sessió.');
  const me = who.user;

  // 2) És superadministrador o administrador? Es consulta amb la sessió de l'usuari (rol `authenticated`), igual que fa
  //    l'app: no depèn dels permisos que el rol service_role tingui sobre les taules
  //    (v2.4.1: amb `admin.from('admins')` sortia «permission denied for table admins»).
  const asUser = createClient(url, publicKey(req), {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: 'Bearer ' + token } },
  });
  const { data: isSuper, error: supErr } = await asUser.rpc('is_admin');
  if (supErr) return fail(500, supErr.message);
  const { data: isAdm, error: admErr } = await asUser.rpc('is_account_admin');
  if (admErr) return fail(500, sqlError(admErr));
  if (isSuper !== true && isAdm !== true) return fail(403, 'Només un administrador pot gestionar els comptes.');

  /** Compte sobre el qual es vol actuar: null si qui ho demana no el pot veure. */
  const target = async (id: string): Promise<Account | null> => {
    const { data, error } = await asUser.rpc('admin_list_accounts').eq('id', id).maybeSingle();
    if (error) throw new Error(sqlError(error));
    return data as Account | null;
  };

  let body: Record<string, unknown> = {};
  try { body = await req.json(); } catch (_e) { return fail(400, 'Petició incorrecta.'); }
  const action = String(body.action || '');

  if (action === 'list') {
    const { data, error } = await asUser.rpc('admin_list_accounts');
    if (error) return fail(500, sqlError(error));
    // `is_admin` es manté per a les versions de l'app anteriors a la 2.21.
    return json({ users: (data || []).map((u: Account) => ({ ...u, is_admin: u.role !== 'family' })) });
  }

  if (action === 'create') {
    const email = cleanEmail(body.email);
    if (!EMAIL_RE.test(email)) return fail(400, 'El correu no és vàlid.');
    const pe = checkPassword(body.password);
    if (pe) return fail(400, pe);
    const { data, error } = await admin.auth.admin.createUser({ email, password: String(body.password), email_confirm: true, app_metadata: { created_by: me.id } });
    if (error) return fail(400, authError(error));
    return json({ user: { id: data.user?.id, email: data.user?.email } });
  }

  if (!['update', 'disable', 'enable', 'delete'].includes(action)) return fail(400, 'Acció desconeguda.');

  // La resta d'accions són sobre un compte que qui ho demana ha de poder gestionar.
  const id = String(body.id || '');
  if (!id) return fail(400, 'Falta el compte.');
  let acc: Account | null = null;
  try { acc = await target(id); } catch (e) { return fail(500, (e as Error).message); }
  if (!acc || acc.can_manage !== true) return fail(403, NOT_YOURS);

  if (action === 'update') {
    const attrs: Record<string, unknown> = {};
    if (body.email != null && body.email !== '') {
      const email = cleanEmail(body.email);
      if (!EMAIL_RE.test(email)) return fail(400, 'El correu no és vàlid.');
      attrs.email = email;
      attrs.email_confirm = true;   // sense correu de confirmació: el canvi és immediat
    }
    if (body.password != null && body.password !== '') {
      const pe = checkPassword(body.password);
      if (pe) return fail(400, pe);
      attrs.password = String(body.password);
    }
    if (!Object.keys(attrs).length) return fail(400, 'No hi ha res a canviar.');
    const { data, error } = await admin.auth.admin.updateUserById(id, attrs);
    if (error) return fail(400, authError(error));
    return json({ user: { id: data.user?.id, email: data.user?.email } });
  }

  if (action === 'disable' || action === 'enable') {
    if (acc.role === 'super' || id === me.id) return fail(403, 'No es pot deshabilitar el compte del superadministrador.');
    // Deshabilitar = bloquejar l'inici de sessió (ban) per ~100 anys; habilitar = treure el bloqueig. No s'esborra res.
    const { error } = await admin.auth.admin.updateUserById(id, { ban_duration: action === 'disable' ? '876000h' : 'none' });
    if (error) return fail(400, authError(error));
    return json({ id, disabled: action === 'disable' });
  }

  // action === 'delete'
  if (id === me.id || acc.role !== 'family') return fail(403, 'No es pot esborrar un compte d\'administrador. Abans cal treure-li el rol.');
  // Confirmació escrita (també es comprova aquí, no només a l'app).
  if (String(body.confirm || '').trim().toUpperCase() !== 'ELIMINAR') return fail(400, 'Cal escriure ELIMINAR per confirmar.');
  // Els infants i el progrés s'esborren en cascada (children.parent_id → auth.users on delete cascade).
  const { error } = await admin.auth.admin.deleteUser(id);
  if (error) return fail(400, authError(error));
  return json({ deleted: id });
});
