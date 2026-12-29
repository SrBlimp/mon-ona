"""Prova de la sincronització amb Supabase fent servir una simulació del client (tests/supabase_mock.js).
Comprova: login obligatori a la pantalla d'inici, pujar el progrés local (pregunta sempre), afegir infants,
selector d'infant, pujada automàtica, baixada de la versió més nova, sense connexió, sessió invalidada,
mode consulta (només lectura), administrador i esborrat."""
import asyncio, os, json, shutil
BROWSER = {'executable_path': os.environ['CHROME']} if os.environ.get('CHROME') else {'channel': 'chrome'}
from playwright.async_api import async_playwright
URL = os.environ.get('OM_URL', 'http://localhost:8000/index.html')
PROFILE = '/tmp/om-cloud-profile'
HERE = os.path.dirname(os.path.abspath(__file__))
MOCK = open(os.path.join(HERE, 'supabase_mock.js')).read()
CONFIG_ON = "window.OM_CONFIG = { supabaseUrl: 'https://mock.supabase.co', supabaseAnonKey: 'anon-test' };"
CONFIG_OFF = "window.OM_CONFIG = { supabaseUrl: '', supabaseAnonKey: '' };"
fails = []

def check(name, cond, extra=''):
    print(('OK   ' if cond else 'FAIL ') + name, extra)
    if not cond: fails.append(name)


async def pick_grade(pg):
    """v2.2: després del nom (o en entrar un infant sense curs) cal triar el curs."""
    await pg.wait_for_selector('.gradepick, .world-card')
    if await pg.locator('.gradepick').count():
        await pg.click('.gp-opt[data-g="i4"]'); await pg.click('#gp-go')
    await pg.wait_for_selector('.world-card')

async def db(pg):
    return await pg.evaluate("JSON.parse(localStorage.getItem('MOCKDB'))")

async def open_ctx(p, config=CONFIG_ON):
    ctx = await p.chromium.launch_persistent_context(PROFILE, viewport={'width': 1512, 'height': 945}, **BROWSER)
    await ctx.add_init_script(MOCK + "\nwindow.OM_NO_SW = true;")
    await ctx.route('**/js/config.js*', lambda r: r.fulfill(status=200, content_type='application/javascript', body=config))
    pg = ctx.pages[0]
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    return ctx, pg, errs

async def login(pg, email, pw):
    await pg.wait_for_selector('#loginform')
    await pg.fill('#lg-email', email); await pg.fill('#lg-pass', pw); await pg.click('#lg-go')

async def to_account(pg):
    await pg.evaluate("OM.ui.go('parents', { ok: true, tab: 'account' })")
    await pg.wait_for_selector('.ptabs')

async def main():
    shutil.rmtree(PROFILE, ignore_errors=True)
    async with async_playwright() as p:
        # 0) Instal·lació antiga sense núvol: l'Ona ja té progrés en aquest ordinador
        ctx, pg, errs = await open_ctx(p, CONFIG_OFF)
        await pg.goto(URL); await pg.wait_for_selector('#kid-name')
        await pg.fill('#kid-name', 'Ona'); await pg.click('#go'); await pick_grade(pg)
        await pg.evaluate("OM.store.change((s) => { s.wallet.stars = 7; }, { now: true, reason: 'prova' })")
        await ctx.close()

        # 1) Ara amb Supabase configurat: primer cal iniciar sessió
        ctx, pg, errs2 = await open_ctx(p); errs += errs2
        await pg.goto(URL); await pg.wait_for_selector('#loginform')
        check('login is the first screen', await pg.locator('#kid-name').count() == 0 and await pg.locator('#go').count() == 0)
        await pg.screenshot(path=os.path.join(HERE, 'cloud_login.png'))
        await pg.evaluate("OM.ui.go('home')")
        check('cannot play without login', await pg.evaluate('OM.ui.currentName') == 'start')
        await pg.evaluate("OM.ui.go('parents', { ok: true })")
        check('no parents panel without login', await pg.evaluate('OM.ui.currentName') == 'start')
        await login(pg, 'pares1@exemple.cat', 'malament')
        await pg.wait_for_function("document.querySelector('.lb-err') && document.querySelector('.lb-err').textContent.length > 0")
        check('wrong password message', 'contrasenya' in (await pg.inner_text('.lb-err')).lower(), await pg.inner_text('.lb-err'))
        await pg.fill('#lg-pass', 'clau1'); await pg.click('#lg-go')
        await pg.wait_for_selector('.modal button:has-text("Sí, pujar-lo")')
        await pg.screenshot(path=os.path.join(HERE, 'cloud_upload_offer.png'))
        await pg.click('.modal button:has-text("Sí, pujar-lo")')
        await pg.wait_for_selector('#go'); await pg.wait_for_timeout(300)
        d = await db(pg)
        ona = [c for c in d['children'] if c['name'] == 'Ona']
        check('local progress uploaded as new child', len(ona) == 1 and ona[0]['parent_id'] == 'u-parent1')
        prog = [x for x in d['progress'] if ona and x['child_id'] == ona[0]['id']]
        check('progress row with stars', bool(prog) and prog[0]['state']['wallet']['stars'] == 7)
        check('pin not uploaded', bool(prog) and 'pin' not in prog[0]['state']['settings'])
        check('one child -> play button', 'Ona' in await pg.text_content('#logo-name'))
        await pg.click('#go'); await pick_grade(pg)
        check('can play after login', await pg.evaluate('OM.ui.currentName') == 'home')
        # Afegir un infant des del panell
        await to_account(pg)
        await pg.click('#addkid-d > summary'); await pg.fill('#ak-name', 'Pau'); await pg.select_option('#ak-g', 'm'); await pg.select_option('#ak-grade', 'p1'); await pg.click('#addkid button[type=submit]')
        await pg.wait_for_selector('.kidcard:has-text("Pau")')
        await pg.screenshot(path=os.path.join(HERE, 'cloud_account.png'))
        d = await db(pg)
        check('child added', any(c['name'] == 'Pau' and c['gender'] == 'm' for c in d['children']))
        check('v2.2: child added with its course (grade column)', any(c['name'] == 'Pau' and c.get('grade') == 'p1' for c in d['children']))
        await pg.click('.ptab[data-t="settings"]'); await pg.click('[data-sg="all"]'); await pg.wait_for_selector('#s-name')
        await pg.fill('#s-name', 'Ona R'); await pg.press('#s-name', 'Tab'); await pg.wait_for_timeout(600)
        d = await db(pg)
        check('profile rename synced', any(c['name'] == 'Ona R' for c in d['children']))
        await ctx.close()

        # 2) Recàrrega: la sessió es recorda i surt el selector
        ctx, pg, errs2 = await open_ctx(p); errs += errs2
        await pg.goto(URL); await pg.wait_for_selector('.kp-kid')
        names = await pg.eval_on_selector_all('.kp-kid', 'els => els.map(e => e.textContent.trim())')
        check('session remembered + picker', len(names) == 2 and any('Pau' in n for n in names), str(names))
        check('linked child highlighted', await pg.locator('.kp-kid.on').count() == 1 and 'Ona R' in await pg.text_content('.kp-kid.on'))
        await pg.screenshot(path=os.path.join(HERE, 'cloud_picker.png'))
        await pg.click('.kp-kid:has-text("Pau")'); await pick_grade(pg); await pg.wait_for_timeout(300)
        prof = await pg.evaluate('OM.store.state.profile')
        check('switched to Pau', prof['name'] == 'Pau' and prof['gender'] == 'm', str(prof))
        check('v2.2: Pau takes his course from the account (no course screen)', prof.get('grade') == 'p1' and prof.get('gradeSet') is True, str(prof))
        check('Pau starts fresh', await pg.evaluate('OM.store.state.wallet.stars') == 0)
        await pg.evaluate("OM.store.change((s) => { s.wallet.stars = 11; }, { now: true, reason: 'activitat' })")
        await pg.wait_for_timeout(1800)
        d = await db(pg)
        pau = [c for c in d['children'] if c['name'] == 'Pau'][0]
        pp = [x for x in d['progress'] if x['child_id'] == pau['id']]
        check('auto push after activity', bool(pp) and pp[0]['state']['wallet']['stars'] == 11)
        await pg.evaluate("OM.ui.go('start')"); await pg.wait_for_selector('.kp-kid')
        await pg.click('.kp-kid:has-text("Ona")'); await pick_grade(pg); await pg.wait_for_timeout(300)
        check('back to Ona with her stars', await pg.evaluate('OM.store.state.wallet.stars') == 7)
        await pg.evaluate("""(() => { const d = JSON.parse(localStorage.getItem('MOCKDB')); const id = OM.cloud.linkedChildId();
            const p = d.progress.find(x => x.child_id === id); p.state.wallet.stars = 99; p.saved_at = new Date(Date.now() + 60000).toISOString();
            localStorage.setItem('MOCKDB', JSON.stringify(d)); })()""")
        r = await pg.evaluate('OM.cloud.syncActive()')
        check('newer remote pulled', r == 'pulled' and await pg.evaluate('OM.store.state.wallet.stars') == 99, r)
        await pg.evaluate("window.MOCK_OFFLINE = true; OM.store.change((s) => { s.wallet.stars = 100; }, { now: true, reason: 'activitat' })")
        await pg.wait_for_timeout(1700)
        check('offline -> error/pending status', await pg.evaluate('OM.cloud.status.state') in ('error', 'pending'))
        await pg.evaluate("window.MOCK_OFFLINE = false"); ok = await pg.evaluate('OM.cloud.flush()')
        d = await db(pg)
        check('pending pushed when back online', ok and [x for x in d['progress'] if x['child_id'] == ona[0]['id']][0]['state']['wallet']['stars'] == 100)
        await ctx.close()

        # 3) Servidor inaccessible en obrir l'app: es pot jugar amb les dades del dispositiu
        ctx, pg, errs2 = await open_ctx(p); errs += errs2
        await pg.add_init_script("localStorage.setItem('MOCK_AUTH', 'down')")
        await pg.goto(URL); await pg.wait_for_selector('.kp-kid, #go')
        check('offline start still allows play', await pg.evaluate('OM.cloud.signedIn && OM.cloud.offline'), await pg.evaluate('JSON.stringify(OM.cloud.status)'))
        await pg.click('.kp-kid.on'); await pick_grade(pg)
        check('offline: playing Ona with local data', await pg.evaluate('OM.store.state.wallet.stars') == 100)
        await ctx.close()

        # 4) Mode consulta, esborrar, tancar sessió
        ctx, pg, errs2 = await open_ctx(p); errs += errs2
        await pg.add_init_script("localStorage.removeItem('MOCK_AUTH')")
        await pg.goto(URL); await pg.wait_for_selector('.kp-kid')
        await pg.click('.kp-kid.on'); await pick_grade(pg)
        await to_account(pg); await pg.wait_for_selector('[data-view]')
        await pg.click('[data-view]'); await pg.wait_for_selector('.viewbanner')
        tabs = await pg.eval_on_selector_all('.ptab', 'els => els.map(e => e.dataset.t)')
        check('viewer tabs limited', tabs == ['summary', 'concepts', 'stops', 'history', 'endview'], str(tabs))
        check('viewer shows Pau data', await pg.evaluate('OM.store.state.wallet.stars') == 11 and await pg.evaluate('OM.store.readOnly'))
        changed = await pg.evaluate("OM.store.change((s) => { s.wallet.stars = 5000; })")
        check('viewer cannot change', changed is False and await pg.evaluate('OM.store.state.wallet.stars') == 11)
        await pg.screenshot(path=os.path.join(HERE, 'cloud_viewer.png'))
        await pg.click('.ptab[data-t="endview"]'); await pg.wait_for_selector('#addkid-d')
        check('end view restores Ona', not await pg.evaluate('OM.store.readOnly') and await pg.evaluate('OM.store.state.wallet.stars') == 100)
        n_before = len((await db(pg))['children'])
        await pg.click('.kidcard:has-text("Pau") [data-del]'); await pg.wait_for_selector('#del-in')
        await pg.fill('#del-in', 'esborrar'); await pg.click('.modal button:has-text("Esborrar")'); await pg.wait_for_timeout(700)
        d = await db(pg)
        check('child deleted with confirmation', len(d['children']) == n_before - 1 and not any(c['name'] == 'Pau' for c in d['children']))
        await pg.click('#ac-out'); await pg.click('.modal button:has-text("Tancar sessió")'); await pg.wait_for_selector('#loginform')
        check('sign out -> login screen', await pg.evaluate('OM.ui.currentName') == 'start')
        await pg.evaluate("OM.ui.go('home')")
        check('cannot play after sign out', await pg.evaluate('OM.ui.currentName') == 'start')
        check('local data kept after sign out', await pg.evaluate('OM.store.state.wallet.stars') == 100)
        # 5) Administrador (sense infants propis): crea el seu infant a la pantalla d'inici i consulta-ho tot
        await pg.evaluate("""(() => { const d = JSON.parse(localStorage.getItem('MOCKDB')); const s = OM.schema.defaultState();
            s.profile = { name: 'Martí', gender: 'm', nameSet: true, grade: 'p2' }; s.wallet.stars = 42; s.settings.albumTheme = 'football'; s.settings.team = 'gir'; s.settings.areaGrade = { math: 'p3' }; s.settings.letterCase = 'upper'; s.inventory.pet = Object.assign(s.inventory.pet, { name: 'Flama', gender: 'f' }); d.progress.find(x => x.child_id === 'k-seed').state = s;
            localStorage.setItem('MOCKDB', JSON.stringify(d)); })()""")
        await login(pg, 'admin@exemple.cat', 'clauA')
        await pg.wait_for_selector('#kid-name')
        check('no upload offer for other family data', await pg.locator('.modal').count() == 0)
        await pg.fill('#kid-name', 'Pol'); await pg.click('.nb-opt[data-g="m"]')
        check('boy article on start screen (cloud)', await pg.text_content('#logo-name') == "d'en Pol", await pg.text_content('#logo-name'))
        await pg.click('.nb-opt[data-g="f"]')
        check('girl article on start screen (cloud)', await pg.text_content('#logo-name') == 'de la Pol', await pg.text_content('#logo-name'))
        await pg.click('.nb-opt[data-g="m"]'); await pg.click('#go'); await pick_grade(pg); await pg.wait_for_timeout(400)
        d = await db(pg)
        check('admin first child created in cloud', any(c['name'] == 'Pol' and c['gender'] == 'm' and c['parent_id'] == 'u-admin' for c in d['children']))
        check('boy profile and title after creating', await pg.evaluate("OM.store.state.profile.gender") == 'm' and "d'en Pol" in await pg.title(), await pg.title())
        check('Pol starts fresh (Ona data not mixed)', await pg.evaluate('OM.store.state.wallet.stars') == 0)
        await pg.evaluate("OM.ui.go('parents', { ok: true, tab: 'admin' })"); await pg.click('[data-av="kids"]'); await pg.wait_for_selector('[data-aview]')
        rows = await pg.eval_on_selector_all('#adm tbody tr.adm-kid', 'els => els.map(e => e.innerText)')
        check('admin sees all families', len(rows) == 3 and any('pares2' in r for r in rows) and any('pares1' in r for r in rows), str(rows))
        # v2.14.2: ordenats per últim desament, el més recent a dalt (sense desament, al final)
        order = await pg.evaluate("""OM.cloud.adminList().then(l => l.map(c => c.saved_at ? Date.parse(c.saved_at) : 0))""")
        names = await pg.eval_on_selector_all('#adm tbody tr.adm-kid td:nth-child(1) b', 'els => els.map(e => e.textContent)')
        byname = await pg.evaluate("""OM.cloud.adminList().then(l => Object.fromEntries(l.map(c => [c.name, c.saved_at ? Date.parse(c.saved_at) : 0])))""")
        shown = [byname[n] for n in names]
        check('admin list sorted by last save (newest first)', shown == sorted(shown, reverse=True) and len(set(order)) > 1, str(list(zip(names, shown))))
        # v2.14.1: configuració de cada infant sota la seva fila (mascota, àlbum, curs, lletra...)
        await pg.click('tr.adm-kid:has-text("Martí") + tr.adm-cfg summary')
        cfg = await pg.inner_text('tr.adm-kid:has-text("Martí") + tr.adm-cfg')
        check('admin sees child config (pet, album, team)', 'la Flama' in cfg and 'futbol' in cfg and 'Girona' in cfg, cfg)
        check('admin sees child config (grades, letter case)', 'Matemàtiques: 3r' in cfg and 'Lletra de pal' in cfg, cfg)
        check('admin grade column uses state grade', '2n' in await pg.inner_text('tr.adm-kid:has-text("Martí")'))
        check('admin config only loads parts of state', await pg.evaluate("OM.cloud.adminSettings(['k-seed']).then(r => !('wallet' in r['k-seed']) && r['k-seed'].pet.name === 'Flama')"))
        await pg.screenshot(path=os.path.join(HERE, 'cloud_admin.png'))
        await pg.locator('#adm').screenshot(path=os.path.join(HERE, 'cloud_admin_list.png'))
        # v2.22.1: un compte manipulat no pot posar HTML a cap pantalla de la consulta
        await pg.evaluate("""(() => { const d = JSON.parse(localStorage.getItem('MOCKDB')), p = d.progress.find((x) => x.child_id === 'k-seed'); localStorage.setItem('MOCK_OLD', JSON.stringify(p.state));
            const X = '<img src=x class=evil onerror="window.__evil=1">', s = p.state = JSON.parse(JSON.stringify(p.state || OM.schema.defaultState()));
            const h = { t: Date.now(), area: X, unit: X, kind: X, concept: X, dur: X, n: X, first: X, hints: X, errors: X, stars: 3, lv: X };
            s.history = [h, Object.assign({}, h, { area: 'math', unit: 'm-add10', kind: 'lesson' }), Object.assign({}, h, { area: 'logic', stars: -5 })];
            s.mastery = { 'math.add10': { p: 0.5, level: X, n: X, first: X, hinted: X, fails: X, recent: [], lastSeen: 1 }, ['math.' + X]: { p: 0.2, level: X, n: 9, first: 1, hinted: X, fails: 1, recent: [], needs: true, lastSeen: X } };
            s.progress = { math: { 'm-add10': { plays: X, stars: X, last: X } } }; s.srs = { ['en:' + X]: { seen: X, box: X, due: X } };
            s.settings = Object.assign(s.settings || {}, { team: X, teamName: X, albumTheme: 'football', maxDailyMinutes: X, disabled: [X], areaGrade: { math: X } }); s.profile = { name: X, grade: X }; s.appVersion = X;
            const day = OM.util.dayKey(); s.stats = { daily: { [day]: { ms: { math: X, [X]: 5 }, acts: X, ex: X, first: X, hints: X, errors: X } } };
            localStorage.setItem('MOCKDB', JSON.stringify(d)); })()""")
        bad = []
        await pg.click('.ptab[data-t="settings"]'); await pg.click('.ptab[data-t="admin"]'); await pg.wait_for_selector('[data-aview]')
        if await pg.locator('.evil').count(): bad.append('llista')
        await pg.click('tr:has-text("Martí") [data-aview]'); await pg.wait_for_selector('.viewbanner')
        for t in ('summary', 'concepts', 'stops', 'history'):
            await pg.click(f'.ptab[data-t="{t}"]'); await pg.wait_for_timeout(200)
            if await pg.locator('.evil').count() or not await pg.locator('.pbody h2').count(): bad.append(t)
        check('tampered cloud data cannot inject HTML in any view tab', not bad and not await pg.evaluate('window.__evil'), str(bad))
        msg = await pg.evaluate("""(async () => { const d = JSON.parse(localStorage.getItem('MOCKDB')), p = d.progress.find((x) => x.child_id === 'k-seed'); p.state.mastery = { '<b class=evil>': { p: 9 } }; localStorage.setItem('MOCKDB', JSON.stringify(d));
            try { await OM.cloud.fetchForView('k-seed'); return ''; } catch (e) { return e.message; } })()""")
        check('tampered keys are cleaned in error messages', 'mastery' in msg and '<' not in msg, msg)
        await pg.evaluate("""(() => { const d = JSON.parse(localStorage.getItem('MOCKDB')); d.progress.find((x) => x.child_id === 'k-seed').state = JSON.parse(localStorage.getItem('MOCK_OLD')); localStorage.setItem('MOCKDB', JSON.stringify(d)); })()""")
        await pg.click('.ptab[data-t="endview"]'); await pg.wait_for_selector('[data-aview]')
        await pg.click('tr:has-text("Martí") [data-aview]'); await pg.wait_for_selector('.viewbanner')
        check('admin views other family child', await pg.evaluate('OM.store.state.wallet.stars') == 42 and 'pares2' in await pg.inner_text('.viewbanner'))
        await pg.click('.ptab[data-t="endview"]'); await pg.wait_for_selector('#adm')
        d = await db(pg)
        check('admin did not modify others', [x for x in d['progress'] if x['child_id'] == 'k-seed'][0]['state']['wallet']['stars'] == 42)
        await ctx.close()

        # 6) Sessió invalidada (contrasenya canviada a Supabase): es continua jugant i un avís demana tornar a entrar (v2.26)
        ctx, pg, errs2 = await open_ctx(p); errs += errs2
        await pg.add_init_script("if (!sessionStorage.getItem('x')) { sessionStorage.setItem('x', 1); localStorage.setItem('MOCK_AUTH', 'invalid'); }")
        await pg.goto(URL); await pg.wait_for_selector('#relogin')
        check('invalid session -> keeps playing, asks to sign in', await pg.evaluate('OM.cloud.signedIn && OM.cloud.expired'))
        check('no page errors', not errs, str(errs))
        await ctx.close()
    print('FAILS', len(fails), fails)

if __name__ == '__main__':
    asyncio.run(main())
