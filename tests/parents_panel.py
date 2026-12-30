"""(v2.30) Panell de pares i administració: resum en frases, filtres i cerca, canvi d'infant, contrasenya pròpia,
administració amb cerca i filtres, i cap desbordament a cap mida.
Ús: OM_URL=http://localhost:8001/index.html CHROME=/ruta/chrome python3 parents_panel.py  → FAILS 0
SHOTS=carpeta desa una captura de cada pestanya i mida."""
import asyncio, os
from playwright.async_api import async_playwright
URL = os.environ.get('OM_URL', 'http://localhost:8001/index.html')
BROWSER = {'executable_path': os.environ['CHROME']} if os.environ.get('CHROME') else {'channel': 'chrome'}
SHOTS, HERE = os.environ.get('SHOTS'), os.path.dirname(os.path.abspath(__file__))
MOCK = open(os.path.join(HERE, 'supabase_mock.js')).read()
CONFIG_ON = "window.OM_CONFIG = { supabaseUrl: 'https://mock.supabase.co', supabaseAnonKey: 'anon-test' };"
VIEWS = [(1440, 900), (1180, 820), (820, 1180), (393, 852), (852, 393)]
fails = []
def check(name, cond, extra=''):
    print(('OK   ' if cond else 'FAIL ') + name, '' if cond else extra)
    if not cond: fails.append(name)
# Dues setmanes de joc: a mates molt bé, a lectura li costa.
SEED = """() => { const C = OM.curriculum, U = OM.util; OM.store.change((s) => {
  for (let d = 12; d >= 0; d -= 2) { const t = Date.now() - d * 864e5, day = { ms: {}, acts: 0, ex: 0, first: 0, hints: 0, errors: 0 };
    [['math', 7], ['read', 2]].forEach(([a, f]) => { const u = C.units(a).filter((x) => x.kind === 'lesson')[d % 4]; day.ms[a] = 300000; day.acts++; day.ex += 7; day.first += f;
      s.history.push({ t, area: a, unit: u.id, kind: 'lesson', concept: u.concept, dur: 300000, n: 7, first: f, hints: 0, errors: 7 - f, stars: 2, lv: 1 }); s.progress[a][u.id] = { stars: 2, best: 0, plays: 1, last: t };
      s.mastery[u.concept] = { p: f / 7, level: 2, n: 7, first: f, hinted: 0, fails: 7 - f, recent: [], needs: a === 'read', lastSeen: t }; });
    s.stats.daily[U.dayKey(t)] = day; s.meta.days.push(U.dayKey(t)); } }, { now: true }); }"""
FAMILIES = """() => { const d = JSON.parse(localStorage.MOCKDB), st = OM.util.clone(OM.store.state); d.users.find((u) => u.id === 'u-parent1').pw = 'clau1';
  for (let i = 0; i < 40; i++) { const u = 'u-f' + i; d.users.push({ id: u, email: 'familia' + i + (i === 1 ? '-amb-un-correu-llarguissim-que-no-hi-cap-enlloc-de-cap-manera' : '') + '@exemple.cat', pw: 'x', created_at: '2026-11-05T00:00:00Z', disabled: i === 5 }); d.children.push({ id: 'kk' + i, parent_id: u, name: i === 7 ? 'Núria' : 'Pau', gender: 'f', grade: 'p1' });
    if (i % 4) d.progress.push({ child_id: 'kk' + i, saved_at: new Date(Date.now() - i * 864e5).toISOString(), schema_version: 3, checksum: '', state: st }); } localStorage.MOCKDB = JSON.stringify(d); }"""
async def enter(br, email, pw, size):
    ctx = await br.new_context(viewport={'width': size[0], 'height': size[1]}); await ctx.add_init_script(MOCK + "\nwindow.OM_NO_SW = true;")
    await ctx.route('**/js/config.js*', lambda r: r.fulfill(status=200, content_type='application/javascript', body=CONFIG_ON)); pg = await ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e))); await pg.goto(URL); await pg.wait_for_selector('#loginform'); await pg.fill('#lg-email', email); await pg.fill('#lg-pass', pw); await pg.click('#lg-go')
    await pg.wait_for_selector('#kid-name'); await pg.fill('#kid-name', 'Júlia'); await pg.click('#go'); await pg.wait_for_selector('.gradepick'); await pg.click('.gp-opt[data-g="i5"]'); await pg.click('#gp-go'); await pg.wait_for_selector('.world-card'); await pg.evaluate(SEED)
    return ctx, pg, errs
async def tab(pg, k): await pg.evaluate("(t) => OM.ui.go('parents', { ok: true, tab: t })", k); await pg.wait_for_selector('.pbody h2'); await pg.wait_for_timeout(250)
async def fits(pg, name, size, tabs):
    for k in tabs:
        await tab(pg, k)
        r = await pg.evaluate("""() => { const vis = (e) => { const b = e.getBoundingClientRect(); return b.width && b.height && e.checkVisibility(); };
          const out = [...document.querySelectorAll('.parents button, .parents input, .parents select, .parents summary, .parents td')].filter((e) => vis(e) && !e.closest('.scroll') && (e.getBoundingClientRect().right > innerWidth + 1 || e.getBoundingClientRect().left < -1)).map((e) => e.outerHTML.slice(0, 80));
          const small = [...document.querySelectorAll('.parents button')].filter((e) => vis(e) && e.getBoundingClientRect().height < 38).map((e) => e.outerHTML.slice(0, 80)); return { over: document.documentElement.scrollWidth - innerWidth, out, small }; }""")
        check('%s %dx%d: res fora de pantalla ni massa petit' % (k, *size), r['over'] <= 0 and not r['out'] and not r['small'], r)
        if SHOTS: await pg.screenshot(path=os.path.join(SHOTS, '%s_%s_%dx%d.png' % (name, k, *size)), full_page=True)
async def family(br, size, full):
    ctx, pg, errs = await enter(br, 'pares1@exemple.cat', 'clau1', size)
    await fits(pg, 'familia', size, ['summary', 'concepts', 'stops', 'history', 'settings', 'goals', 'account', 'voices', 'backup', 'about'])
    if size[0] < 1100:
        await tab(pg, 'summary'); check('menú plegat', not await pg.locator('.ptab[data-t="settings"]').is_visible()); await pg.click('.pt-cur'); await pg.click('.ptab[data-t="settings"]')
        check('el menú porta a la pestanya i es plega', await pg.inner_text('.pbody h2') == 'Configuració' and not await pg.locator('.pt-list').is_visible())
    if not full: check('sense errors', not errs, errs); return await ctx.close()
    await tab(pg, 'summary'); t = await pg.inner_text('.pbody')
    check('resum: la setmana en una frase', 'La Júlia ha jugat 4 dies dels últims 7: 40 min i 8 activitats' in t, t[:300]); check('resum: què va bé i què costa', 'Matemàtiques · 100%' in await pg.inner_text('.in-good') and 'Lectura · 29%' in await pg.inner_text('.in-hard') and 'A casa' in t, t)
    check('resum per enviar', await pg.evaluate("(async () => { let x = ''; Object.defineProperty(navigator, 'clipboard', { value: { writeText: async (v) => { x = v; } }, configurable: true }); document.querySelector('#sum-share').click(); await OM.util.sleep(50); return x.includes('Li costa:') && x.includes('Júlia'); })()"))
    await pg.click('[data-world="math"]'); check('un món porta al seu informe', await pg.locator('[data-rep="math"].primary').count() == 1)
    await tab(pg, 'summary'); await pg.click('.in-hard [data-play]'); await pg.wait_for_timeout(300); check('«Practicar» obre la parada', await pg.evaluate("document.body.dataset.screen") == 'activity')
    await tab(pg, 'concepts'); check('conceptes: només els treballats', await pg.locator('#con-list tbody tr').count() == 4, await pg.locator('#con-list tbody tr').count()); await pg.click('[data-con="reforçar"]'); check('conceptes: a reforçar', await pg.locator('#con-list tbody tr').count() == 2)
    await pg.type('#con-q', 'matematiques'); check('cerca sense accents i sense perdre el cursor', await pg.locator('#con-list tbody tr').count() > 5 and await pg.evaluate("document.activeElement.id") == 'con-q')
    await tab(pg, 'history'); check('historial per dies', await pg.locator('.his-d').count() == 7); await pg.click('[data-his="read"]'); check('historial per món', await pg.locator('.his tbody tr:not(.his-d)').count() == 7)
    await tab(pg, 'settings'); check('configuració: un grup alhora', await pg.locator('#s-name').is_visible() and not await pg.locator('#s-max').is_visible()); await pg.fill('#s-q', 'musica'); check('cercar un ajust', await pg.locator('#s-music').is_visible() and not await pg.locator('#s-name').is_visible())
    await pg.fill('#s-q', ''); await pg.click('[data-sg="play"]'); await pg.select_option('#s-max', '20'); check('es desa', await pg.evaluate("OM.store.state.settings.maxDailyMinutes") == 20); await pg.select_option('#s-max', '0')
    # Un segon infant: es passa de l'un a l'altre sense anar al compte.
    await tab(pg, 'account'); await pg.click('#addkid-d > summary'); await pg.fill('#ak-name', 'Pau'); await pg.select_option('#ak-g', 'm'); await pg.select_option('#ak-grade', 'p1'); await pg.click('#addkid button[type=submit]'); await pg.wait_for_selector('.kidcard:has-text("Pau")')
    await pg.evaluate("(() => { const d = JSON.parse(localStorage.MOCKDB), k = d.children.find((c) => c.name === 'Pau'), s = OM.schema.defaultState(); s.profile.name = 'Pau'; s.wallet.stars = 7; d.progress = d.progress.filter((x) => x.child_id !== k.id); d.progress.push({ child_id: k.id, saved_at: new Date().toISOString(), schema_version: 3, checksum: '', state: s }); localStorage.MOCKDB = JSON.stringify(d); })()")
    await tab(pg, 'history'); await pg.click('[data-kid]:has-text("Pau")'); await pg.wait_for_selector('.viewbanner'); check('canvi d\'infant: només lectura', await pg.evaluate("OM.store.readOnly && OM.store.state.wallet.stars === 7") and await pg.locator('[data-play]').count() == 0)
    await pg.click('[data-kid]:has-text("Júlia")'); await pg.wait_for_timeout(200); check('i es torna a qui juga', await pg.evaluate("!OM.store.readOnly && OM.store.state.profile.name === 'Júlia'"))
    # Contrasenya pròpia
    kept = []
    async def change(old, new, rep):
        await tab(pg, 'account'); await pg.click('#ac-pass'); await pg.fill('#cp-old', old); await pg.fill('#cp-new', new); await pg.fill('#cp-rep', rep); await pg.click('.modal .btn.primary'); await pg.wait_for_timeout(400); t = await pg.inner_text('.cp-err') if await pg.locator('.cp-err').count() else await pg.inner_text('#toast')
        if await pg.locator('.cp-err').count(): kept.append(await pg.input_value('#cp-new') == new); await pg.click('.modal .btn:not(.primary)')
        return t
    pw = "JSON.parse(localStorage.MOCKDB).users.find((u) => u.id === 'u-parent1').pw"
    check('contrasenya: l\'actual ha de ser bona', 'incorrecta' in await change('dolenta', 'nova-clau-1', 'nova-clau-1')); check('contrasenya: les dues iguals', 'iguals' in await change('clau1', 'nova-clau-1', 'nova-clau-2'))
    check('contrasenya: mínim 8', '8' in await change('clau1', 'curta', 'curta')); check('i no ha canviat', await pg.evaluate(pw) == 'clau1'); check('contrasenya canviada', 'canviada' in await change('clau1', 'nova-clau-1', 'nova-clau-1') and await pg.evaluate(pw) == 'nova-clau-1'); check('la sessió continua oberta', await pg.evaluate('!!OM.cloud.user'))
    check('si no és bona, la finestra es queda amb el que s\'havia escrit', kept == [True] * 3, kept)
    check('família: sense errors', not errs, errs); await ctx.close()
async def admin(br, size, full):
    ctx, pg, errs = await enter(br, 'admin@exemple.cat', 'clauA', size); await pg.evaluate(FAMILIES); await tab(pg, 'admin'); await pg.wait_for_selector('.acctbl')
    n = lambda: pg.locator('.acctbl tbody tr').count()
    await fits(pg, 'admin', size, ['admin']); await pg.click('.mng > summary'); check('admin %dx%d: «Gestionar» s\'obre i hi cap' % size, await pg.evaluate("[...document.querySelectorAll('.mng[open] .btn')].every((b) => b.getBoundingClientRect().right <= innerWidth)"))
    if full:
        check('de 25 en 25', await n() == 25); await pg.click('#adm-more'); check('mostrar-ne més', await n() == 43, await n())
        await pg.type('#adm-q', 'nuria'); check('cerca per infant, sense accents', await n() == 1 and 'familia7@' in await pg.inner_text('.acctbl')); await pg.fill('#adm-q', ''); await pg.click('[data-af="off"]'); check('filtre: deshabilitades', await n() == 1 and 'familia5@' in await pg.inner_text('.acctbl'))
        await pg.click('[data-af="never"]'); t = await pg.inner_text('.acctbl'); check('filtre: no han entrat mai', 'familia8@' in t and 'familia9@' not in t); await pg.click('[data-kv="kids"][data-kf="week"]'); await pg.wait_for_selector('#adm tbody'); check('una xifra porta a la llista filtrada', await pg.locator('.adm-kid').count() == 6, await pg.locator('.adm-kid').count())
        await pg.click('[data-aview]'); await pg.wait_for_selector('.viewbanner'); await pg.click('.ptab[data-t="endview"]'); await pg.wait_for_selector('#adm'); check('en sortir de la consulta es torna a la llista', await pg.locator('.adm-kid').count() == 6)
        await pg.click('[data-av="rep"]'); await pg.wait_for_selector('.repadm-kid'); check('informe carregat sol', await pg.locator('.repadm-kid').count() == 25)
    check('admin: sense errors', not errs, errs); await ctx.close()
async def review(br):
    """Casos trobats en la revisió: canvis de pestanya mentre es baixa, cerca que es manté, sessió caducada, administrador que no és super..."""
    ctx, pg, errs = await enter(br, 'admin@exemple.cat', 'clauA', (1180, 820)); ev = pg.evaluate
    await tab(pg, 'account'); await ev("OM.cloud.expired = true"); await tab(pg, 'account'); await pg.fill('#lg-email', 'admin@exemple.cat'); await pg.fill('#lg-pass', 'clauA'); await pg.click('#lg-go'); await pg.wait_for_selector('#ac-out')
    check('tornar a entrar des del panell: surt l\'administració', await pg.locator('.ptab[data-t="admin"]').count() == 1)
    await tab(pg, 'settings'); await pg.fill('#s-q', 'curs de cada'); await pg.select_option('[data-agrade="math"]', 'p1'); check('un canvi no esborra la cerca d\'ajustos', await pg.input_value('#s-q') == 'curs de cada' and await pg.locator('[data-agrade="math"]').is_visible())
    await pg.click('.ptab[data-t="history"]'); await pg.click('.ptab[data-t="settings"]'); check('en tornar-hi, sense cerca', await pg.input_value('#s-q') == '')
    await ev("(() => { const u = OM.curriculum.worlds.abac.units[0]; OM.store.change((s) => { s.profile.grade = 'i3'; s.settings.showAbac = false; s.history.push({ t: Date.now(), area: 'abac', unit: u.id, kind: 'lesson', concept: '__proto__', dur: 1000, n: 5, first: 5, hints: 0, errors: 0, stars: 3, lv: 1 }, { t: Date.now(), area: 'constructor', unit: 'x', kind: 'lesson', concept: 'constructor', n: 9, first: 9 }); }); })()")
    await tab(pg, 'summary'); check('resum: surt un món jugat que no és al seu curs, i les dades estranyes no el fan petar', await pg.locator('[data-world="abac"]').count() == 1 and await ev("({}).n === undefined"))
    await ev("OM.store.change((s) => { s.settings.startAt = { math: OM.curriculum.units('math')[3].id }; s.settings.placeTop = {}; })"); await tab(pg, 'settings'); await pg.fill('#s-name', 'Júlia M'); await pg.press('#s-name', 'Enter')
    check('Enter al nom només desa el nom', await ev("OM.store.state.profile.name === 'Júlia M' && !!OM.store.state.settings.startAt.math")); await pg.fill('#s-q', 'contrasenya'); await pg.click('[data-else="account"]'); check('la cerca porta a la pestanya on és', await pg.locator('#ac-pass').count() == 1)
    await pg.click('.ptab[data-t="concepts"]'); check('el focus es queda al menú', await ev("document.activeElement.dataset.t") == 'concepts'); await pg.click('.ptab[data-t="history"]'); await pg.focus('[data-his="abac"]'); await pg.keyboard.press('Enter'); await pg.wait_for_timeout(50); check('i al filtre triat, amb el teclat', await ev("document.activeElement.dataset.his") == 'abac')
    # Baixar el progrés d'un infant és lent: si mentrestant es va al joc, no es torna al panell
    await ev("(() => { const f = OM.cloud.fetchForView.bind(OM.cloud); OM.cloud.fetchForView = async (id) => { await OM.util.sleep(700); return f(id); }; })()")
    await tab(pg, 'admin'); await pg.click('[data-av="kids"]'); await pg.wait_for_selector('[data-aview]:not([disabled])'); await pg.click('[data-aview]:not([disabled])'); await pg.click('.ptab[data-t="exit"]'); await pg.wait_for_timeout(1100)
    check('una consulta lenta no torna a obrir el panell', await ev("OM.ui.currentName") == 'home' and not await ev('OM.store.readOnly'), await ev("OM.ui.currentName"))
    await tab(pg, 'admin'); await pg.click('[data-av="fam"]'); await pg.wait_for_selector('.acctbl'); await pg.click('#newacc > summary'); await pg.fill('#aa-email', 'mig@escrit.cat'); await pg.click('[data-af="week"]'); check('un filtre no esborra el compte a mig escriure', await pg.input_value('#aa-email') == 'mig@escrit.cat')
    await pg.click('[data-av="rep"]'); await pg.wait_for_selector('#adm-q'); a = await pg.inner_text('#repadm-csv') if await pg.locator('#repadm-csv').count() else ''; await pg.type('#adm-q', 'a'); z = await pg.inner_text('#repadm-csv') if await pg.locator('#repadm-csv').count() else ''
    check('el CSV diu si només és la cerca', ('tot' in a and 'cerca' in z) or not z, [a, z])
    check('la sessió perduda s\'explica en català', await ev("(async () => { const c = OM.cloud.client.auth, o = c.updateUser; c.updateUser = async () => ({ error: { message: 'Auth session missing!' } }); try { await OM.cloud.changePassword('clauA', 'nova-clau-1'); } catch (e) { return e.message; } finally { c.updateUser = o; } })()") == 'La sessió ha caducat. Torneu a iniciar sessió.')
    check('revisió: sense errors', not errs, errs); await ctx.close()
    # La sessió es perd amb la finestra de la contrasenya oberta: caducada → formulari per tornar a entrar; tancada en una altra pestanya → inici
    for how in ('caducada', 'tancada'):
        ctx, pg, errs = await enter(br, 'pares1@exemple.cat', 'clau1', (1180, 820)); await tab(pg, 'account'); await pg.click('#ac-pass')
        for k, v in (('old', 'clau1'), ('new', 'nova-clau-1'), ('rep', 'nova-clau-1')): await pg.fill('#cp-' + k, v)
        if how == 'caducada': await pg.evaluate("OM.cloud.client.auth.updateUser = async () => ({ error: { message: 'Auth session missing!' } })")
        else: await pg.evaluate("(() => { const k = Object.keys(localStorage).find((x) => { try { const v = JSON.parse(localStorage[x]); return v && v.email && v.id && !v.users; } catch (e) { return false; } }); localStorage.removeItem(k); window.dispatchEvent(new StorageEvent('storage', { key: k, newValue: null })); })()")
        await pg.click('.modal .btn.primary'); await pg.wait_for_timeout(500); t = await pg.inner_text('#toast'); r = await pg.evaluate("[document.querySelectorAll('#cp-old').length, !!OM.cloud.user, OM.cloud.expired, OM.ui.currentName, !!document.querySelector('.parents #lg-pass')]")
        check('contrasenya amb la sessió ' + how, 'la sessió' in t.lower() and (r == [0, True, True, 'parents', True] if how == 'caducada' else r[:3] == [0, False, False] and r[3] != 'parents'), [t, r]); check('sessió ' + how + ': sense errors', not errs, errs); await ctx.close()
    # Un administrador (no super): l'activitat és quan han jugat, no quan han entrat
    ctx, pg, errs = await enter(br, 'pares1@exemple.cat', 'clau1', (1180, 820)); ev = pg.evaluate
    await ev("""() => { OM.cloud.isManager = true; const old = new Date(Date.now() - 40 * 864e5).toISOString(); OM.cloud.adminUsers = async () => ({ users: [{ id: 'u9', email: 'f9@exemple.cat', role: 'family', can_manage: true, created_at: old, last_sign_in_at: old, children: ['Pep'] }] });
      OM.cloud.progressReports = async () => { if (window.noSql) throw new Error('Falta un pas.'); return [{ child_id: 'k9', name: 'Pep', grade: 'p1', parent_email: 'f9@exemple.cat', saved_at: new Date().toISOString(), data: null }]; }; }""")
    await tab(pg, 'admin'); await pg.wait_for_selector('.acctbl'); check('administrador: última activitat, quan ha jugat', 'avui' in await pg.inner_text('.acctbl tbody'), await pg.inner_text('.acctbl'))
    await ev("window.noSql = true"); await pg.click('#adm-reload'); await pg.wait_for_selector('.acctbl'); t = await pg.inner_text('#adm-body'); check('sense aquesta dada, ho diu', 'Últim accés' in t and 'Falta un pas' in t and 'Última activitat' not in t, t)
    check('administrador: sense errors', not errs, errs); await ctx.close()
async def main():
    async with async_playwright() as p:
        br = await p.chromium.launch(**BROWSER)
        await asyncio.gather(*[f(br, v, i == 0) for f in (family, admin) for i, v in enumerate(VIEWS)], review(br)); await br.close()
    print('FAILS', len(fails), fails)
asyncio.run(main())
