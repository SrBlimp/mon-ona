/* v2.30: administració (superadministrador i administradors), en una pestanya pròpia del panell de pares.
 * Fins a la 2.29 era al final de «Compte i infants», i cada llista s'havia de carregar amb un botó.
 * Què pot veure i fer cadascú ho decideixen la base de dades (RLS) i la funció `admin-users`; aquí només es mostra. */
(function () {
  'use strict';
  const OM = window.OM;
  const U = OM.util;
  const V = OM.parentsView, { NAME, gradeName } = V;
  const DAY = 864e5, PAGE = 25;
  const at = (t) => (t ? Date.parse(t) || 0 : 0);
  /** v2.14.2: els que han jugat fa menys temps, a dalt; els que no han desat mai, al final. */
  const byRecent = (x, y) => at(y.saved_at) - at(x.saved_at) || String(x.name).localeCompare(String(y.name), 'ca');

  /* v2.14.1: resum de la configuració d'un infant per a la llista d'administració (només lectura).
   * `k` = { profile, settings, pet, app } de cloud.adminSettings (undefined si encara no té progrés al núvol). */
  function kidConfig(k, err) {
    if (!k) return '<span class="muted small">' + (err ? 'Configuració no disponible.' : 'Encara no ha desat res al núvol: es fa servir la configuració inicial.') + '</span>';
    const s = k.settings || {}, p = k.pet || {}, A = OM.albumArt;
    const chip = (t, cls, title) => '<span class="chip' + (cls ? ' ' + cls : '') + '"' + (title ? ' title="' + U.esc(title) + '"' : '') + '>' + t + '</span>';
    const out = [];
    // Drac: nom amb l'article (en Marrac, la Flama, l'Ària)
    const pn = String(p.name || 'Marrac');
    const pa = /^[aeiouàèéíòóúh]/i.test(pn) ? 'l\'' + pn : (p.gender === 'f' ? 'la ' : 'en ') + pn;
    out.push(chip('🐉 ' + U.esc(pa) + (p.gender === 'f' ? ' (dragona)' : ''), 'mid', 'Nom de la mascota'));
    // Àlbum (v2.14)
    const th = (A && A.THEMES.includes(s.albumTheme)) ? s.albumTheme : 'classic';
    let alb = { classic: '📒 Àlbum: adhesius', heroes: '🦸 Àlbum: superherois', football: '⚽ Àlbum: futbol' }[th];
    if (th === 'football') {
      const t = A ? A.team(s.team || 'g-green') : null;
      const tn = String(s.teamName || '').trim();
      alb += ' · ' + U.esc(tn ? tn + (t ? ' (' + A.teamLabel(t) + ')' : '') : (t ? A.teamLabel(t) + (t.nick ? ', ' + t.nick : '') : s.team || ''));
    }
    out.push(chip(alb, 'mid', 'Tema de l\'àlbum'));
    // Idioma i lectura
    out.push(chip(s.fumetLang === 'en' ? '💬 El drac parla en anglès' : '💬 El drac parla en català', '', 'Idioma de la mascota'));
    if (s.fumetLang !== 'en') out.push(chip('🗽 Món de l\'anglès: ' + ({ ca: 'instruccions en català', en: 'instruccions en anglès' }[s.enInstr] || 'instruccions automàtiques'), '', 'Idioma de les instruccions al món de l\'anglès'));
    out.push(chip('🔤 ' + ({ upper: 'Lletra de pal', lower: 'Majúscules i minúscules' }[s.letterCase] || 'Lletra automàtica'), '', 'Tipus de lletra'));
    // Cursos i parades (només si no són els valors per defecte)
    const ag = s.areaGrade || {};
    const agl = Object.keys(ag).filter((a) => ag[a] && NAME[a]).map((a) => NAME[a] + ': ' + gradeName(ag[a]));
    if (agl.length) out.push(chip('🎓 ' + U.esc(agl.join(' · ')), 'warn', 'Curs diferent en alguns mons'));
    if (s.showAbac) out.push(chip('🧮 Món de l\'àbac activat', '', 'També a I3 i I4'));
    if (s.showNext) out.push(chip('🚀 Reptes del curs següent', 'warn'));
    if (s.unlockAll) out.push(chip('🔓 Totes les parades obertes', 'warn'));
    if (Array.isArray(s.disabled) && s.disabled.length) out.push(chip('🚫 ' + s.disabled.length + (s.disabled.length === 1 ? ' parada desactivada' : ' parades desactivades'), 'warn'));
    if (+s.maxDailyMinutes > 0) out.push(chip('⏱️ Màxim ' + (+s.maxDailyMinutes) + ' min al dia', 'warn'));
    if (s.autoInstructions === false) out.push(chip('🔇 Sense instruccions automàtiques', 'warn'));
    if (s.speechRecognition) out.push(chip('🎤 Reconeixement de veu', 'warn'));
    if (k.app) out.push(chip('v' + U.esc(String(k.app)), '', 'Versió de l\'aplicació amb què ha desat'));
    return '<div class="chips">' + out.join('') + '</div>';
  }

  /* ---------- Estat de la pantalla (es manté mentre no es tanca l'app) ---------- */
  const ui = { view: 'fam', q: '', fam: 'all', kid: 'all', sort: 'seen', n: PAGE };
  const FAM_F = {
    all: ['Tots els comptes', () => true],
    week: ['Actives (7 dies)', (u) => u.seen > Date.now() - 7 * DAY],
    idle: ['Fa més de 14 dies', (u) => u.seen && u.seen < Date.now() - 14 * DAY],
    never: ['No han entrat mai', (u) => !u.seen],
    off: ['Deshabilitades', (u) => u.disabled],
    adm: ['Administradors', (u) => u.role !== 'family'],
  };
  const KID_F = {
    all: ['Tots', () => true],
    week: ['Han jugat (7 dies)', (c) => at(c.saved_at) > Date.now() - 7 * DAY],
    idle: ['Fa més de 14 dies', (c) => c.saved_at && at(c.saved_at) < Date.now() - 14 * DAY],
    never: ['No han jugat mai', (c) => !c.saved_at],
  };
  const SORT = {
    seen: ['Activitat més recent', (x, y) => y.seen - x.seen],
    old: ['Activitat més antiga', (x, y) => (x.seen || 0) - (y.seen || 0)],
    created: ['Alta més recent', (x, y) => at(y.created_at) - at(x.created_at)],
    email: ['Correu (A–Z)', (x, y) => String(x.email).localeCompare(String(y.email), 'ca')],
  };
  const genPass = () => { const a = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789', r = new Uint32Array(12); crypto.getRandomValues(r); return Array.from(r, (x) => a[x % a.length]).join(''); };
  const warn = (m) => '<p class="cbox small">⚠️ ' + U.esc(m) + '</p>';

  /** El que s'ha de donar a la família: l'adreça, el correu i la contrasenya, a punt per copiar. No s'envia res des d'aquí. */
  async function handOver(title, email, password) {
    const text = 'Hola! Ja podeu entrar a «El món de l\'Ona»:\n' + location.origin + location.pathname.replace(/index\.html$/, '') + '\nCorreu: ' + email + '\nContrasenya: ' + password + '\nLa contrasenya es pot canviar a Pares → Compte i infants.';
    const v = await OM.ui.modal({ title, cls: 'wide hand', parent: true, html: '<p>Doneu aquestes dades a la família. <b>La contrasenya no es podrà tornar a veure.</b></p><textarea class="copybox" readonly rows="6">' + U.esc(text) + '</textarea>', buttons: [{ label: 'Tancar', value: false }, { label: '📋 Copiar el missatge', value: true, cls: 'primary' }], cancelValue: false });
    if (v) await V.copy(text);
  }

  /** Dibuixa l'administració dins de `b`. `ctx.view(estat, etiqueta)` obre el progrés d'un infant en mode consulta. */
  function render(b, ctx) {
    const C = OM.cloud, sup = C.isAdmin;
    let accounts = null, kids = null, cfg = {}, cfgErr = '', reports = null, seenErr = '';
    if (!sup && ui.view === 'kids') ui.view = 'fam';
    const views = [['fam', '👪 Famílies']].concat(sup ? [['kids', '🧒 Infants']] : [], [['rep', '🧭 Informe per parades']]);
    b.innerHTML = '<h2>Administració</h2><p class="muted">' + (sup ? 'Superadministrador: totes les famílies.' : 'Administrador: només els comptes que heu creat.') + '</p>' +
      '<div id="adm-kpis" class="kpis scroll"></div><div class="pbar">' + V.chips('av', views, ui.view) + '<button class="btn sm" id="adm-reload">🔄 Actualitzar</button></div><div id="adm-body"></div>';
    const body = U.$('#adm-body', b), alive = () => b.isConnected && U.$('#adm-body', b) === body;
    const show = (view) => { ui.view = view; ui.q = ''; ui.n = PAGE; render(b, ctx); };
    U.$$('[data-av]', b).forEach((x) => { x.onclick = () => show(x.dataset.av); });
    U.$('#adm-reload', b).onclick = () => render(b, ctx);

    /* ---------- Dades ---------- */
    async function loadAccounts() {
      const r = await C.adminUsers('list');
      // v2.21: `role` i `can_manage` els dona la funció nova; amb la d'abans es dedueixen de `is_admin`.
      accounts = (r.users || []).map((u) => (u.role ? u : Object.assign({ noRoles: true }, u, { role: u.is_admin ? 'super' : 'family', can_manage: !u.is_admin || u.id === C.user.id })));
      joinSeen();
    }
    /** (Un administrador no té la llista d'infants: els desaments surten de l'informe. Si no es pot llegir, només se sap l'últim accés.)
     *  Última activitat d'un compte: l'últim accés o, si és més recent, l'últim cop que un dels seus infants ha desat (la sessió dura mesos sense tornar a entrar). */
    function joinSeen() {
      const last = {};
      (kids || reports || []).forEach((c) => { const e = String(c.parent_email).toLowerCase(); last[e] = Math.max(last[e] || 0, at(c.saved_at)); });
      (accounts || []).forEach((u) => { u.seen = Math.max(at(u.last_sign_in_at), last[String(u.email).toLowerCase()] || 0); });
    }
    const loadKids = async () => { kids = await C.adminList(); joinSeen(); };
    async function loadReports() {
      const list = (await C.progressReports()).sort(byRecent);
      reports = list; joinSeen();
    }
    function drawKpis() {
      const box = U.$('#adm-kpis', b);
      if (!box || !accounts && !kids) return;
      const cell = (l, n, v, f) => '<button class="kpi" data-kv="' + v + '" data-kf="' + f + '"><span>' + l + '</span><b>' + n + '</b></button>', n = (l, f) => l.filter(f[1]).length;
      box.innerHTML = (accounts ? cell('Famílies', accounts.filter((u) => u.role === 'family').length, 'fam', 'all') + cell(seenErr ? 'Han entrat els últims 7 dies' : 'Actives els últims 7 dies', n(accounts, FAM_F.week), 'fam', 'week') + cell('No han entrat mai', n(accounts, FAM_F.never), 'fam', 'never') : '') +
        (kids ? cell('Infants', kids.length, 'kids', 'all') + cell('Han jugat els últims 7 dies', n(kids, KID_F.week), 'kids', 'week') : '') + (accounts && n(accounts, FAM_F.off) ? cell('Deshabilitades', n(accounts, FAM_F.off), 'fam', 'off') : '');
      U.$$('[data-kv]', box).forEach((x) => { x.onclick = () => { ui[x.dataset.kv === 'fam' ? 'fam' : 'kid'] = x.dataset.kf; show(x.dataset.kv); }; });
    }

    /** Barra de cerca, filtres i ordre; en escriure només es refà la llista, i no es perd el cursor. */
    function toolbar(F, key, items, place, sorts) {
      return '<div class="pbar"><input type="search" class="psearch" id="adm-q" placeholder="🔎 ' + place + '" aria-label="' + place + '" value="' + U.esc(ui.q) + '">' +
        (sorts ? '<label class="psort">Ordre <select id="adm-sort">' + Object.keys(SORT).map((k) => '<option value="' + k + '"' + (ui.sort === k ? ' selected' : '') + '>' + SORT[k][0] + '</option>').join('') + '</select></label>' : '') +
        (F ? V.chips('af', Object.keys(F).map((k) => [k, F[k][0], items.filter(F[k][1]).length]).filter(([k, , n]) => k === 'all' || k === ui[key] || n), ui[key]) : '') + '</div>';
    }
    function bindToolbar(key, draw, redraw) {
      U.$('#adm-q', body).oninput = (e) => { ui.q = e.target.value; ui.n = PAGE; draw(); };
      const so = U.$('#adm-sort', body); if (so) so.onchange = () => { ui.sort = so.value; draw(); };
      U.$$('[data-af]', body).forEach((x) => { x.onclick = () => { ui[key] = x.dataset.af; ui.n = PAGE; redraw(); }; });
    }
    const match = (...parts) => { const h = V.norm(parts.join(' ')); return V.norm(ui.q).split(/\s+/).every((w) => h.includes(w)); };
    const none = (n) => '<p class="muted cbox">' + (n ? 'No hi ha res amb aquest filtre.' : 'Encara no n\'hi ha cap.') + '</p>';
    function more(box, total, draw) {
      if (total <= ui.n) return;
      box.insertAdjacentHTML('beforeend', '<p class="more-p"><button class="btn" id="adm-more">Mostrar-ne més (' + (total - ui.n) + ')</button></p>');
      U.$('#adm-more', box).onclick = () => { ui.n += PAGE; draw(); };
    }

    /* ---------- Famílies ---------- */
    let form = false;
    function families() {
      const typed = form && ['aa-email', 'aa-pass'].map((id) => (U.$('#' + id, body) || {}).value);   // un filtre no esborra el que s'estava escrivint
      body.innerHTML = '<details class="cbox more" id="newacc"' + (form ? ' open' : '') + '><summary>➕ Afegir un compte de família</summary><form class="pform" id="addacc"><div class="frow"><label>Correu <input id="aa-email" type="email" autocomplete="off" required></label>' +
        '<label>Contrasenya <input id="aa-pass" type="text" autocomplete="new-password" minlength="8" maxlength="72" required value="' + genPass() + '"></label><button class="btn sm" type="button" id="aa-gen">🎲 Una altra</button></div>' +
        '<button class="btn primary" type="submit" id="aa-go">➕ Crear el compte</button><p class="muted small">Mínim 8 caràcters. En crear-lo sortirà un missatge a punt per copiar i donar a la família.</p></form></details>' +
        (seenErr ? warn('No s\'ha pogut saber quan han jugat els infants (' + seenErr + ') De moment, només es veu l\'últim cop que s\'ha entrat amb cada compte.') : '') + toolbar(FAM_F, 'fam', accounts, 'Cercar un correu o un infant', true) + '<div id="admu"></div>';
      if (typed && typed[1]) { U.$('#aa-email', body).value = typed[0]; U.$('#aa-pass', body).value = typed[1]; }
      U.$('#newacc', body).ontoggle = (e) => { form = e.target.open; };
      U.$('#aa-gen', body).onclick = () => { U.$('#aa-pass', body).value = genPass(); };
      U.$('#addacc', body).onsubmit = (e) => {
        e.preventDefault();
        V.busy(U.$('#aa-go', body), async () => {
          const email = U.$('#aa-email', body).value.trim(), password = U.$('#aa-pass', body).value;
          const r = await C.adminUsers('create', { email, password });
          form = false;
          await handOver('✅ Compte creat', (r.user && r.user.email) || email, password);
          await reload();
        });
      };
      bindToolbar('fam', drawFamilies, families);
      drawFamilies();
    }
    /** Torna a llegir els comptes i redibuixa sense perdre ni el filtre ni la cerca. */
    async function reload() { await loadAccounts(); if (!alive()) return; drawKpis(); if (ui.view === 'fam') families(); }
    const ROLE = { super: ' <span class="chip ok">superadministrador</span>', admin: ' <span class="chip mid">🛡️ administrador</span>' };
    function manage(u) {
      if (!u.can_manage) return '';
      const btn = (k, l, cls) => '<button class="btn sm' + (cls || '') + '" data-u' + k + '="' + U.esc(u.id) + '">' + l + '</button>';
      return '<details class="mng"><summary class="btn sm">⚙️ Gestionar</summary><div class="mng-b">' + btn('pass', '🔑 Canviar la contrasenya') + btn('email', '✉️ Canviar el correu') +
        (u.role === 'super' ? '' : (sup && !u.noRoles ? btn('role', u.role === 'admin' ? '🛡️ Treure el rol d\'administrador' : '🛡️ Fer administrador') : '') +
          (u.disabled ? btn('on', '✅ Tornar a habilitar') : btn('off', '⛔ Deshabilitar')) + (u.role === 'admin' ? '' : btn('del', '🗑️ Esborrar el compte', ' danger'))) + '</div></details>';
    }
    function drawFamilies() {
      const SEEN = seenErr ? 'Últim accés' : 'Última activitat', box = U.$('#admu', body), list = accounts.filter(FAM_F[ui.fam][1]).filter((u) => match(u.email, (u.children || []).join(' '), u.created_by_email || '')).sort(SORT[ui.sort][1]);
      box.innerHTML = !list.length ? none(accounts.length) : '<table class="tbl cards acctbl"><thead><tr><th>Família</th><th>Infants</th><th>' + SEEN + '</th><th>Alta</th><th></th></tr></thead><tbody>' +
        list.slice(0, ui.n).map((u) => '<tr' + (u.disabled ? ' class="off"' : '') + '><td><b>' + U.esc(u.email) + '</b>' + (ROLE[u.role] || '') + (u.disabled ? ' <span class="chip">deshabilitat</span>' : '') + (sup && u.created_by_email && u.created_by_email !== C.user.email ? '<br><span class="muted small">creat per ' + U.esc(u.created_by_email) + '</span>' : '') +
          '</td><td data-l="Infants">' + (u.children && u.children.length ? U.esc(u.children.join(', ')) : '—') + '</td><td data-l="' + SEEN + '"' + (u.seen ? ' title="' + U.fmtDate(u.seen) + '"' : '') + '>' + V.ago(u.seen) + '</td><td data-l="Alta">' + (u.created_at ? new Date(at(u.created_at)).toLocaleDateString('ca-ES', { day: 'numeric', month: 'short', year: 'numeric' }) : '—') + '</td><td class="acts">' + manage(u) + '</td></tr>').join('') + '</tbody></table>';
      more(box, list.length, drawFamilies);
      bindManage(box);
    }
    function bindManage(box) {
      const on = (k, fn) => U.$$('[data-u' + k + ']', box).forEach((y) => { y.onclick = () => { const u = accounts.find((x) => x.id === y.dataset['u' + k]); if (u) fn(u, y); }; });
      const val = (id) => String((OM.ui.modalValues || {})[id] || '');
      const run = (y, action, payload, msg) => V.busy(y, async () => { await C.adminUsers(action, payload); OM.ui.toast(msg, 4000); await reload(); });
      on('email', async (u, y) => {
        const ok = await V.ask('Canviar el correu', '<p>Compte actual: <b>' + U.esc(u.email) + '</b></p><label>Correu nou <input id="ue-email" type="email" autocomplete="off" value="' + U.esc(u.email) + '"></label><p class="muted small">El canvi és immediat i no s\'envia cap correu de confirmació. La família haurà d\'entrar amb el correu nou; la contrasenya no canvia.</p>', 'Desar');
        const email = val('ue-email').trim();
        if (!ok || !email || email.toLowerCase() === String(u.email).toLowerCase()) return;
        run(y, 'update', { id: u.id, email }, 'Correu canviat ✔ ' + email);
      });
      on('pass', async (u, y) => {
        const ok = await V.ask('Canviar la contrasenya', '<p>Compte: <b>' + U.esc(u.email) + '</b></p><label>Contrasenya nova <input id="up-pass" type="text" autocomplete="new-password" minlength="8" maxlength="72" value="' + genPass() + '"></label><p class="muted small">Se n\'ha proposat una a l\'atzar; la podeu canviar (mínim 8 caràcters). Els dispositius on ja s\'havia entrat la demanaran quan caduqui la sessió.</p>', 'Desar');
        if (!ok) return;
        const password = val('up-pass');
        OM.ui.modalValues = {};
        if (password.length < 8) { OM.ui.toast('La contrasenya ha de tenir com a mínim 8 caràcters.', 4000); return; }
        V.busy(y, async () => { await C.adminUsers('update', { id: u.id, password }); await handOver('✅ Contrasenya canviada', u.email, password); });
      });
      on('del', async (u, y) => {
        const kidsTxt = u.children && u.children.length ? '<b>' + U.esc(u.children.join(', ')) + '</b>' : 'cap infant';
        const ok = await V.ask('⚠️ Esborrar el compte?', '<p>S\'esborrarà el compte <b>' + U.esc(u.email) + '</b>, els seus infants (' + kidsTxt + ') i tot el seu progrés del núvol. <b>No es pot desfer.</b> Les dades que hi hagi als dispositius de la família no s\'esborren. Si només voleu que no hi pugui entrar, feu servir «Deshabilitar».</p><p>Escriviu <b>ELIMINAR</b> per confirmar:</p><input id="ud-in" autocomplete="off">', 'Esborrar', 'danger');
        if (!ok) return;
        const typed = val('ud-in').trim().toUpperCase();
        if (typed !== 'ELIMINAR') { OM.ui.toast('No s\'ha esborrat: cal escriure ELIMINAR.', 4000); return; }
        run(y, 'delete', { id: u.id, confirm: typed }, 'Compte esborrat: ' + u.email);
      });
      on('role', async (u, y) => {
        const make = u.role !== 'admin';
        const ok = await (make
          ? V.ask('Fer administrador?', '<p><b>' + U.esc(u.email) + '</b> podrà crear comptes de família des de Pares → Administració, i canviar, deshabilitar o esborrar <b>només els que hagi creat</b>. No veurà els altres comptes ni el progrés dels infants d\'altres famílies.</p><p class="muted small">Li sortirà quan torni a obrir l\'aplicació.</p>', 'Fer administrador')
          : V.ask('Treure el rol d\'administrador?', '<p><b>' + U.esc(u.email) + '</b> tornarà a ser un compte de família normal, amb els seus infants i el seu progrés. Els comptes que ha creat continuen funcionant i els gestionareu vosaltres.</p>', 'Treure el rol'));
        if (!ok) return;
        V.busy(y, async () => { await C.setAccountAdmin(u.id, make); OM.ui.toast((make ? 'Ara és administrador: ' : 'Ja no és administrador: ') + u.email, 4000); await reload(); });
      });
      on('off', async (u, y) => {
        const ok = await V.ask('Deshabilitar el compte?', '<p><b>' + U.esc(u.email) + '</b> no podrà iniciar sessió. No s\'esborra res: els infants i el progrés es conserven i el podeu tornar a habilitar quan vulgueu. Els dispositius on ja s\'havia entrat deixaran de sincronitzar en caducar la sessió (com a molt, una hora).</p>', 'Deshabilitar', 'danger');
        if (ok) run(y, 'disable', { id: u.id }, 'Compte deshabilitat: ' + u.email);
      });
      on('on', (u, y) => run(y, 'enable', { id: u.id }, 'Compte habilitat: ' + u.email));
    }

    /* ---------- Infants (superadministrador) ---------- */
    function children() {
      body.innerHTML = '<p class="muted small">Només lectura.</p>' + (cfgErr ? warn('No s\'ha pogut llegir la configuració dels infants: ' + cfgErr) : '') + toolbar(KID_F, 'kid', kids, 'Cercar un infant o un correu') + '<div id="adm"></div>';
      bindToolbar('kid', drawKids, children);
      drawKids();
    }
    function drawKids() {
      const box = U.$('#adm', body), list = kids.filter(KID_F[ui.kid][1]).filter((c) => match(c.name, c.parent_email)).sort(byRecent);
      box.innerHTML = !list.length ? none(kids.length) : '<table class="tbl cards admtbl"><thead><tr><th>Infant</th><th>Família</th><th>Curs</th><th>Últim desament</th><th></th></tr></thead><tbody>' +
        list.slice(0, ui.n).map((c) => { const k = cfg[c.id]; return '<tr class="adm-kid"><td>' + (c.gender === 'm' ? '👦' : '👧') + ' <b>' + U.esc(c.name) + '</b></td><td data-l="Família">' + U.esc(c.parent_email) + '</td><td data-l="Curs">' + gradeName((k && k.profile.grade) || c.grade) + '</td><td data-l="Últim desament"' + (c.saved_at ? ' title="' + U.fmtDate(at(c.saved_at)) + '"' : '') + '>' + V.ago(at(c.saved_at)) + '</td><td class="acts"><button class="btn sm" data-aview="' + U.esc(c.id) + '"' + (c.saved_at ? '' : ' disabled') + '>👀 Veure progrés</button></td></tr>' +
          '<tr class="adm-cfg"><td colspan="5"><details><summary class="small">Configuració</summary>' + kidConfig(k, cfgErr) + '</details></td></tr>'; }).join('') + '</tbody></table>';
      more(box, list.length, drawKids);
      U.$$('[data-aview]', box).forEach((y) => { y.onclick = () => V.busy(y, async () => { const c = kids.find((x) => x.id === y.dataset.aview), st = await C.fetchForView(c.id); if (!alive() || !y.isConnected) return; if (!st) throw new Error('Sense progrés al núvol.'); ctx.view(st, c.name + ' · ' + c.parent_email); }); });
    }

    /* ---------- Informe per parades (v2.22) ---------- */
    function report() {
      reports.forEach((c) => { if (c.data && !c.reps) c.reps = OM.practice.reports(c.data); });
      body.innerHTML = '<p class="muted small">' + (sup ? 'Què ha fet cada infant a cada parada, de tots els comptes.' : 'Què ha fet a cada parada cada infant dels comptes que heu creat, si la família ho ha permès (Configuració → «Compartir l\'informe per parades»). Només es veuen les dades de joc.') + '</p>' +
        (reports.length ? toolbar(null, '', reports, 'Cercar un infant o un correu') : '') + '<div id="repadm"></div>';
      if (reports.length) bindToolbar('', drawReport, report);
      drawReport();
    }
    function drawReport() {
      const box = U.$('#repadm', body), list = reports.filter((c) => match(c.name, c.parent_email)), shared = list.filter((c) => c.data);
      box.innerHTML = !list.length ? none(reports.length) : list.slice(0, ui.n).map((c) => {
        const head = '<b>' + U.esc(c.name) + '</b> <span class="muted small">' + U.esc(c.parent_email) + (c.grade ? ' · ' + U.esc(OM.curriculum.GRADE_NAME[c.grade] || c.grade) : '') + (c.saved_at ? ' · desat ' + V.ago(at(c.saved_at)) : ' · encara no ha desat') + '</span>';
        if (!c.data) return '<div class="repadm-kid off">' + head + ' <span class="chip">' + (c.saved_at ? 'la família no ho comparteix' : 'sense dades') + '</span></div>';
        const reps = c.reps, n = reps.reduce((a, r) => a + r.total.sess, 0);
        return '<details class="repadm-kid"><summary>' + head + ' <span class="chip ' + (n ? 'ok' : '') + '">' + V.plural(n, 'partida', 'partides') + ' · ' + V.plural(reps.length, 'món', 'mons') + '</span></summary>' +
          (reps.length ? reps.map((r) => '<details class="repadm-w"><summary>' + r.icon + ' <b>' + U.esc(NAME[r.area] || r.title) + '</b> <span class="muted small">' + V.plural(r.total.stops, 'parada', 'parades') + ' · ' + V.plural(r.total.sess, 'partida', 'partides') + ' · ' + OM.practice.pct(r.total) + ' a la primera</span></summary>' + OM.practice.reportHtml(r) + '</details>').join('') : '<p class="muted">Encara no ha jugat.</p>') + '</details>';
      }).join('');
      more(box, list.length, drawReport);
      if (!shared.length) return;
      box.insertAdjacentHTML('beforeend', '<p><button class="btn" id="repadm-csv">⬇️ ' + (ui.q.trim() ? 'Baixar els resultats de la cerca (CSV)' : 'Baixar-ho tot (CSV)') + '</button></p>');
      U.$('#repadm-csv', box).onclick = () => U.download('informe-parades-' + U.dayKey() + '.csv', OM.practice.csv(shared.map((c) => ({ who: c.name + ' (' + c.parent_email + ')', reps: c.reps }))), 'text/csv;charset=utf-8');
    }

    /* ---------- Càrrega: els comptes i els infants alhora; si una llista falla, l'altra surt igualment ---------- */
    (async () => {
      body.innerHTML = '<p class="muted">Carregant…</p>';
      const err = {}, load = (k, p) => p.catch((ex) => { err[k] = ex.message; });
      await Promise.all([load('fam', loadAccounts()), load(sup ? 'kids' : 'rep', sup ? loadKids() : loadReports()), sup && ui.view === 'rep' && load('rep', loadReports())]);
      seenErr = err[sup ? 'kids' : 'rep'] || '';
      if (kids && ui.view === 'kids') try { cfg = await C.adminSettings(kids.filter((c) => c.saved_at).map((c) => c.id)); } catch (ex) { cfgErr = ex.message; }
      if (!alive()) return;
      drawKpis();
      const [data, draw] = { fam: [accounts, families], kids: [kids, children], rep: [reports, report] }[ui.view];
      if (data) draw(); else body.innerHTML = warn(err[ui.view]);
    })();
  }

  OM.admin = { render };
})();
