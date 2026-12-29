/* Simulació mínima de supabase-js per a les proves (no és la llibreria real).
 * Desa la "base de dades" a localStorage (clau MOCKDB) perquè sobrevisqui a les recàrregues.
 * Emula les polítiques RLS de supabase/schema.sql: cada família veu els seus infants; l'administrador ho veu tot. */
(function () {
  const USERS = [
    { id: 'u-parent1', email: 'pares1@exemple.cat', pw: 'clau1' },
    { id: 'u-parent2', email: 'pares2@exemple.cat', pw: 'clau2' },
    { id: 'u-admin', email: 'admin@exemple.cat', pw: 'clauA' },
  ];
  const load = () => JSON.parse(localStorage.getItem('MOCKDB') || 'null') || {
    children: [{ id: 'k-seed', parent_id: 'u-parent2', name: 'Martí', gender: 'm', created_at: '2026-01-01T00:00:00Z' }],
    progress: [{ child_id: 'k-seed', saved_at: '2026-11-01T10:00:00Z', schema_version: 3, checksum: '', state: null }],
    admins: [{ user_id: 'u-admin' }],
    account_admins: [],
    users: USERS.map((u) => ({ ...u, created_at: '2026-01-01T00:00:00Z' })),
    calls: 0,
  };
  const users = (db) => db.users || USERS;
  const save = (db) => localStorage.setItem('MOCKDB', JSON.stringify(db));
  const sess = () => JSON.parse(localStorage.getItem('MOCKSESSION') || 'null');
  let uuid = 0;

  function query(table, me) {
    let op = 'select', payload = null, filters = [], single = null, cols = null;
    const isAdmin = (db) => db.admins.some((a) => a.user_id === me());
    const ownsChild = (db, cid) => db.children.some((c) => c.id === cid && c.parent_id === me());
    const visible = (db, row) => {
      if (!me()) return false;
      if (table === 'children') return row.parent_id === me() || isAdmin(db);
      if (table === 'progress') return ownsChild(db, row.child_id) || isAdmin(db);
      if (table === 'admins' || table === 'account_admins') return row.user_id === me();
      return false;
    };
    const run = () => {
      const db = load(); db.calls++;
      if (window.MOCK_OFFLINE) return { data: null, error: { message: 'Failed to fetch' } };
      if (!db[table]) return { data: null, error: { code: 'PGRST205', message: "Could not find the table 'public." + table + "' in the schema cache" } };
      let rows = db[table].filter((r) => visible(db, r)).filter((r) => filters.every((f) => f(r)));
      let out = null, error = null;
      if (op === 'select') out = rows.map((r) => ({ ...r }));
      // v2.14.1: camins JSON de PostgREST a select ('alias:col->a->b'), com fa cloud.adminSettings
      if (op === 'select' && cols && cols.includes('->')) out = out.map((r) => {
        const o = {};
        cols.split(',').map((x) => x.trim()).forEach((c) => {
          const m = c.match(/^(?:(\w+):)?(\w+)((?:->\w+)*)$/);
          if (!m) return;
          let v = r[m[2]];
          m[3].split('->').filter(Boolean).forEach((k) => { v = v == null ? null : (v[k] === undefined ? null : v[k]); });
          o[m[1] || (m[3] ? m[3].split('->').pop() : m[2])] = v;
        });
        return o;
      });
      else if (op === 'insert') {
        const r = { id: 'k-' + Date.now().toString(36) + (uuid++), created_at: new Date().toISOString(), ...payload };
        if (r.parent_id !== me()) error = { message: 'new row violates row-level security policy' };
        else { db.children.push(r); out = [r]; }
      } else if (op === 'update') {
        rows.forEach((r) => { if (table === 'children' && r.parent_id !== me()) { error = { message: 'row-level security' }; return; } Object.assign(r, payload); });
        out = rows;
      } else if (op === 'delete') {
        rows.forEach((r) => {
          if (table === 'children' && r.parent_id !== me()) return;
          db[table].splice(db[table].indexOf(r), 1);
          if (table === 'children') db.progress = db.progress.filter((p) => p.child_id !== r.id);
        });
      } else if (op === 'upsert') {
        if (!ownsChild(db, payload.child_id)) error = { message: 'new row violates row-level security policy' };
        else { const i = db.progress.findIndex((p) => p.child_id === payload.child_id); if (i >= 0) db.progress[i] = { ...payload }; else db.progress.push({ ...payload }); }
      }
      save(db);
      if (error) return { data: null, error };
      if (single === 'maybe') return { data: out && out[0] ? out[0] : null, error: null };
      if (single === 'one') return out && out[0] ? { data: out[0], error: null } : { data: null, error: { message: 'no rows' } };
      return { data: out, error: null };
    };
    const b = {
      select(c) { if (op === 'select') cols = c; return b; },
      insert(p) { op = 'insert'; payload = p; return b; },
      update(p) { op = 'update'; payload = p; return b; },
      delete() { op = 'delete'; return b; },
      upsert(p) { op = 'upsert'; payload = p; return b; },
      eq(k, v) { filters.push((r) => r[k] === v); return b; },
      in(k, vs) { filters.push((r) => vs.includes(r[k])); return b; },
      order() { return b; },
      maybeSingle() { single = 'maybe'; return b; },
      single() { single = 'one'; return b; },
      then(res, rej) { return new Promise((r) => setTimeout(r, 30)).then(run).then(res, rej); },
    };
    return b;
  }

  window.supabase = {
    createClient(url, key, opts) {
      // v2.26: client d'un sol ús per comprovar la contrasenya (cloud.checkPassword): no toca la sessió desada.
      const once = !!(opts && opts.auth && opts.auth.persistSession === false);
      const listeners = [];
      const me = () => { const s = sess(); return s ? s.user.id : null; };
      return {
        auth: {
          async getSession() {
            // MOCK_AUTH=down: el servidor no respon (la sessió queda desada però no es pot renovar)
            // MOCK_AUTH=invalid: la sessió ja no és vàlida (p. ex. contrasenya canviada)
            const m = localStorage.getItem('MOCK_AUTH');
            if (m === 'down') return { data: { session: null }, error: { name: 'AuthRetryableFetchError', status: 0, message: 'Failed to fetch' } };
            const cur = sess();
            // v2.17: sessió tancada des d'un altre dispositiu → la renovació falla com a Supabase.
            const revoked = cur && cur.sid && !(load().sessions || []).some((x) => x.id === cur.sid);
            if (m === 'invalid' || revoked) { localStorage.removeItem('MOCKSESSION'); return { data: { session: null }, error: { name: 'AuthApiError', status: 400, message: 'Invalid Refresh Token' } }; }
            return { data: { session: cur } };
          },
          onAuthStateChange(fn) { listeners.push(fn); return { data: { subscription: { unsubscribe() {} } } }; },
          async signInWithPassword({ email, password }) {
            const u = users(load()).find((x) => x.email === email && x.pw === password);
            if (!u) return { data: {}, error: { message: 'Invalid login credentials' } };
            if (u.disabled) return { data: {}, error: { message: 'User is banned' } };
            if (once) return { data: { user: { id: u.id, email: u.email } }, error: null };
            // v2.17: cada entrada crea una sessió (com auth.sessions), amb el navegador que l'ha oberta.
            const db = load(); db.sessions = db.sessions || [];
            const now = new Date().toISOString();
            const s = { user: { id: u.id, email: u.email }, sid: 's-' + Date.now().toString(36) + '-' + (++uuid) };
            db.sessions.push({ id: s.sid, user_id: u.id, created_at: now, last_seen: now, user_agent: navigator.userAgent });
            save(db);
            localStorage.setItem('MOCKSESSION', JSON.stringify(s));
            listeners.forEach((f) => f('SIGNED_IN', s));
            return { data: { user: s.user, session: s }, error: null };
          },
          // v2.30: canviar la contrasenya del compte; com Supabase, tanca les altres sessions.
          async updateUser({ password }) {
            const cur = sess(), db = load(); if (!cur) return { data: {}, error: { message: 'Auth session missing!' } };
            db.users = users(db); const u = db.users.find((x) => x.id === cur.user.id);
            if (u.pw === password) return { data: {}, error: { message: 'New password should be different from the old password.' } };
            u.pw = password; db.sessions = (db.sessions || []).filter((x) => x.user_id !== u.id || x.id === cur.sid); save(db);
            return { data: { user: { id: u.id, email: u.email } }, error: null };
          },
          async signOut(opts) {
            if (once) return { error: null };
            const cur = sess(), db = load(), scope = (opts && opts.scope) || 'global';
            if (cur && db.sessions) {
              db.sessions = db.sessions.filter((x) => x.user_id !== cur.user.id || (scope === 'others' && x.id === cur.sid) || (scope === 'local' && x.id !== cur.sid));
              save(db);
            }
            if (scope === 'others') return { error: null };
            localStorage.removeItem('MOCKSESSION'); listeners.forEach((f) => f('SIGNED_OUT', null)); return { error: null };
          },
        },
        from(t) { return query(t, me); },
        // Edge Function admin-users (supabase/functions/admin-users/index.ts). MOCK_FN=missing → 404 (no desplegada).
        functions: {
          async invoke(name, { body }) {
            await new Promise((r) => setTimeout(r, 30));
            const err = (status, error) => ({ data: null, error: { name: 'FunctionsHttpError', message: 'Edge Function returned a non-2xx status code', context: new Response(JSON.stringify({ error }), { status }) } });
            if (name !== 'admin-users' || localStorage.getItem('MOCK_FN') === 'missing') return err(404, 'Requested function was not found');
            const db = load(); db.users = users(db);
            if (!me()) return err(401, 'Cal iniciar sessió.');
            // v2.21: superadministrador (tots els comptes) o administrador (només els que ha creat ell).
            const mgrs = (db.account_admins || []).map((a) => a.user_id);
            const roleOf = (u) => (db.admins.some((a) => a.user_id === u.id) ? 'super' : mgrs.includes(u.id) ? 'admin' : 'family');
            const isSuper = db.admins.some((a) => a.user_id === me());
            if (!isSuper && !mgrs.includes(me())) return err(403, 'Només un administrador pot gestionar els comptes.');
            const visible = db.users.filter((u) => isSuper || (u.created_by === me() && u.id !== me()));
            const canManage = (u) => (isSuper ? roleOf(u) !== 'super' || u.id === me() : roleOf(u) === 'family');
            const ok = (data) => { save(db); return { data, error: null }; };
            const validEmail = (e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);
            if (body.action === 'list') return ok({ users: visible.map((u) => ({ id: u.id, email: u.email, created_at: u.created_at || null, last_sign_in_at: null, is_admin: roleOf(u) !== 'family', role: roleOf(u), can_manage: canManage(u), created_by_email: (db.users.find((x) => x.id === u.created_by) || {}).email || null, disabled: !!u.disabled, children: db.children.filter((c) => c.parent_id === u.id).map((c) => c.name).sort() })).sort((a, b) => a.email.localeCompare(b.email)) });
            if (body.action === 'create') {
              const email = String(body.email || '').trim().toLowerCase();
              if (!validEmail(email)) return err(400, 'El correu no és vàlid.');
              if (String(body.password || '').length < 8) return err(400, 'La contrasenya ha de tenir com a mínim 8 caràcters.');
              if (db.users.some((u) => u.email === email)) return err(400, 'Ja hi ha un compte amb aquest correu.');
              const u = { id: 'u-' + Date.now().toString(36), email, pw: body.password, created_at: new Date().toISOString(), created_by: me() };
              db.users.push(u); return ok({ user: { id: u.id, email } });
            }
            const u = visible.find((x) => x.id === body.id);
            if (!u || !canManage(u)) return err(403, 'Aquest compte no existeix o no el podeu gestionar.');
            if (body.action === 'update') {
              if (body.email) { const e = String(body.email).trim().toLowerCase(); if (!validEmail(e)) return err(400, 'El correu no és vàlid.'); if (db.users.some((x) => x.email === e && x !== u)) return err(400, 'Ja hi ha un compte amb aquest correu.'); u.email = e; }
              if (body.password) { if (String(body.password).length < 8) return err(400, 'La contrasenya ha de tenir com a mínim 8 caràcters.'); u.pw = body.password; }
              return ok({ user: { id: u.id, email: u.email } });
            }
            if (body.action === 'delete') {
              if (roleOf(u) !== 'family') return err(403, "No es pot esborrar un compte d'administrador.");
              if (String(body.confirm || '').trim().toUpperCase() !== 'ELIMINAR') return err(400, 'Cal escriure ELIMINAR per confirmar.');
              db.users = db.users.filter((x) => x !== u);
              const kids = db.children.filter((c) => c.parent_id === u.id).map((c) => c.id);
              db.children = db.children.filter((c) => c.parent_id !== u.id);
              db.progress = db.progress.filter((p) => !kids.includes(p.child_id));
              return ok({ deleted: u.id });
            }
            if (body.action === 'disable' || body.action === 'enable') {
              if (roleOf(u) === 'super') return err(403, 'No es pot deshabilitar el compte del superadministrador.');
              u.disabled = body.action === 'disable'; return ok({ id: u.id, disabled: u.disabled });
            }
            return err(400, 'Acció desconeguda.');
          },
        },
        async rpc(name, args) {
          const db = load();
          // v2.17: funcions de supabase/v2.17-sessions.sql. MOCK_RPC=missing → encara no s'han creat.
          if (name === 'my_sessions' || name === 'revoke_my_session') {
            await new Promise((r) => setTimeout(r, 30));
            if (localStorage.getItem('MOCK_RPC') === 'missing') return { data: null, error: { code: 'PGRST202', message: 'Could not find the function public.' + name + ' without parameters in the schema cache' } };
            const cur = sess(); db.sessions = db.sessions || [];
            if (!cur) return { data: null, error: { message: 'JWT expired' } };
            if (name === 'my_sessions') return { data: db.sessions.filter((x) => x.user_id === cur.user.id).map((x) => ({ id: x.id, created_at: x.created_at, last_seen: x.last_seen, user_agent: x.user_agent, is_current: x.id === cur.sid })).sort((a, b) => b.last_seen.localeCompare(a.last_seen)), error: null };
            const n = db.sessions.length;
            db.sessions = db.sessions.filter((x) => !(x.id === args.sid && x.user_id === cur.user.id));
            save(db); return { data: db.sessions.length < n, error: null };
          }
          // v2.21: nomenar o treure administradors (set_account_admin de supabase/v2.21-administradors.sql).
          if (name === 'set_account_admin') {
            if (!db.admins.some((a) => a.user_id === me())) return { data: null, error: { code: '42501', message: 'Només el superadministrador pot nomenar o treure administradors.' } };
            db.account_admins = (db.account_admins || []).filter((a) => a.user_id !== args.target);
            if (args.make) db.account_admins.push({ user_id: args.target });
            save(db); return { data: args.make, error: null };
          }
          // v2.22: informe per parades (admin_progress_report de supabase/v2.22-informe.sql). MOCK_REPORT=missing → encara no s'ha creat.
          if (name === 'admin_progress_report') {
            if (localStorage.getItem('MOCK_REPORT') === 'missing') return { data: null, error: { code: 'PGRST202', message: 'Could not find the function public.admin_progress_report without parameters in the schema cache' } };
            const sup = db.admins.some((x) => x.user_id === me()), adm = (db.account_admins || []).some((x) => x.user_id === me()), us = users(db);
            return { error: null, data: db.children.filter((c) => { const u = us.find((x) => x.id === c.parent_id); return sup || (adm && u && u.created_by === me() && u.id !== me()); }).map((c) => {
              const pr = db.progress.find((x) => x.child_id === c.id), st = pr && pr.state, ok = st && (sup || (st.settings || {}).shareProgress === true);
              return { child_id: c.id, name: c.name, grade: c.grade || null, parent_email: us.find((u) => u.id === c.parent_id).email, saved_at: pr ? pr.saved_at : null,
                data: ok ? { progress: st.progress || {}, history: st.history || [], mastery: st.mastery || {}, settings: { startAt: (st.settings || {}).startAt || {} } } : null };
            }) };
          }
          if (name !== 'admin_list_children' || !db.admins.some((a) => a.user_id === me())) return { data: [], error: null };
          return { data: db.children.map((c) => { const p = db.progress.find((x) => x.child_id === c.id); return { id: c.id, name: c.name, gender: c.gender, parent_email: users(db).find((u) => u.id === c.parent_id).email, saved_at: p ? p.saved_at : null, created_at: c.created_at }; }), error: null };
        },
      };
    },
  };
})();
