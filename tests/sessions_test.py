"""(v2.17) Dispositius amb la sessió oberta (Pares → Compte i infants), amb Supabase simulat (supabase_mock.js).
Comprova: la llista mostra aquest dispositiu i els altres amb un nom entenedor, tancar-ne un de concret,
tancar tots els altres (aquest continua connectat), que un dispositiu tancat demana tornar a entrar sense perdre
les dades locals, i que sense les funcions SQL (supabase/v2.17-sessions.sql) hi ha un avís i el botó continua funcionant.
Captures a SHOTS=... (per defecte, aquesta carpeta)."""
import asyncio, os, shutil
BROWSER = {'executable_path': os.environ['CHROME']} if os.environ.get('CHROME') else {'channel': 'chrome'}
from playwright.async_api import async_playwright
URL = os.environ.get('OM_URL', 'http://localhost:8000/index.html')
PROFILE = '/tmp/om-sessions-profile'
HERE = os.path.dirname(os.path.abspath(__file__))
SHOTS = os.environ.get('SHOTS', HERE)
MOCK = open(os.path.join(HERE, 'supabase_mock.js')).read()
CONFIG_ON = "window.OM_CONFIG = { supabaseUrl: 'https://mock.supabase.co', supabaseAnonKey: 'anon-test' };"
IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1'
WIN = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0'
fails = []


def check(name, cond, extra=''):
    print(('OK   ' if cond else 'FAIL ') + name, extra)
    if not cond: fails.append(name)


ADD_OTHERS = """(([a, b]) => { const d = JSON.parse(localStorage.getItem('MOCKDB'));
  d.sessions.push({ id: 's-iphone', user_id: 'u-parent1', created_at: '2026-12-01T09:00:00Z', last_seen: '2026-12-19T19:30:00Z', user_agent: a });
  d.sessions.push({ id: 's-win', user_id: 'u-parent1', created_at: '2026-11-20T09:00:00Z', last_seen: '2026-12-10T08:00:00Z', user_agent: b });
  d.sessions.push({ id: 's-alien', user_id: 'u-parent2', created_at: '2026-11-20T09:00:00Z', last_seen: '2026-12-18T08:00:00Z', user_agent: b });
  localStorage.setItem('MOCKDB', JSON.stringify(d)); })"""


async def to_account(pg):
    await pg.evaluate("OM.ui.go('parents', { ok: true, tab: 'account' })")
    await pg.wait_for_selector('#ac-others')


async def rows(pg):
    await pg.wait_for_selector('#sess table, #sess .cbox')
    return await pg.eval_on_selector_all('#sess tbody tr', 'els => els.map(e => e.innerText.replace(/\\s+/g, " ").trim())')


async def confirm(pg):
    await pg.wait_for_selector('.modal')
    await pg.click('.modal button.primary')


async def main():
    shutil.rmtree(PROFILE, ignore_errors=True)
    async with async_playwright() as p:
        ctx = await p.chromium.launch_persistent_context(PROFILE, viewport={'width': 1512, 'height': 945}, **BROWSER)
        await ctx.add_init_script(MOCK + "\nwindow.OM_NO_SW = true;")
        await ctx.route('**/js/config.js*', lambda r: r.fulfill(status=200, content_type='application/javascript', body=CONFIG_ON))
        pg = ctx.pages[0]
        errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))

        # Entrar i crear l'infant
        await pg.goto(URL); await pg.wait_for_selector('#loginform')
        await pg.fill('#lg-email', 'pares1@exemple.cat'); await pg.fill('#lg-pass', 'clau1'); await pg.click('#lg-go')
        await pg.wait_for_selector('#kid-name')
        await pg.fill('#kid-name', 'Ona'); await pg.click('#go')
        await pg.wait_for_selector('.gradepick, .world-card')
        if await pg.locator('.gradepick').count():
            await pg.click('.gp-opt[data-g="i4"]'); await pg.click('#gp-go')
        await pg.wait_for_selector('.world-card')
        await pg.evaluate("OM.store.change((s) => { s.wallet.stars = 9; }, { now: true, reason: 'prova' })")
        await pg.evaluate(ADD_OTHERS, [IPHONE, WIN])

        # 1) Llista: aquest dispositiu + 2 més del mateix compte (no el d'una altra família)
        await to_account(pg)
        r = await rows(pg)
        check('list shows 3 sessions of this account', len(r) == 3, str(r))
        check('current device marked', any('aquest dispositiu' in x for x in r), str(r))
        check('iPhone named', any('Safari · iPhone' in x for x in r), str(r))
        check('Windows Edge named', any('Edge · Windows' in x for x in r), str(r))
        check('no close button on current device', await pg.locator('#sess [data-sout]').count() == 2)
        check('most recent first (current, then iPhone)', 'aquest dispositiu' in r[0] and 'iPhone' in r[1], str(r))
        await pg.screenshot(path=os.path.join(SHOTS, 'sessions_list.png'), full_page=False)

        # 2) Tancar-ne un de concret (amb confirmació)
        await pg.click('[data-sout="s-iphone"]')
        await pg.wait_for_selector('.modal')
        check('confirm names the device', 'iPhone' in await pg.text_content('.modal'))
        await pg.screenshot(path=os.path.join(SHOTS, 'sessions_confirm.png'))
        await pg.click('.modal button.primary')
        await pg.wait_for_function("!document.querySelector('[data-sout=\"s-iphone\"]')")
        r = await rows(pg)
        check('iPhone session closed', len(r) == 2 and not any('iPhone' in x for x in r), str(r))
        d = await pg.evaluate("JSON.parse(localStorage.getItem('MOCKDB')).sessions.map(s => s.id)")
        check('other family session untouched', 's-alien' in d, str(d))
        check('cannot close another family session', await pg.evaluate("OM.cloud.revokeSession('s-alien').then(() => false, () => true)"))

        # 3) Tancar tots els altres: aquest continua connectat
        await pg.click('#ac-others'); await confirm(pg)
        await pg.wait_for_function("document.querySelectorAll('#sess tbody tr').length === 1")
        r = await rows(pg)
        check('only current device left', len(r) == 1 and 'aquest dispositiu' in r[0], str(r))
        check('still signed in here', await pg.evaluate('!!OM.cloud.user') and await pg.locator('#ac-others').count() == 1)

        # 4) Aquest dispositiu tancat des d'un altre: en tornar a obrir es pot jugar i un avís demana entrar (v2.26); les dades locals es mantenen
        await pg.evaluate("""(() => { const d = JSON.parse(localStorage.getItem('MOCKDB')); const me = JSON.parse(localStorage.getItem('MOCKSESSION')).sid;
            d.sessions = d.sessions.filter(s => s.id !== me); localStorage.setItem('MOCKDB', JSON.stringify(d)); })()""")
        await pg.goto(URL); await pg.wait_for_selector('#relogin')
        check('revoked device asks to sign in', await pg.evaluate('OM.cloud.signedIn && OM.cloud.expired'))
        check('local progress kept after remote close', await pg.evaluate('OM.store.state.wallet.stars') == 9)
        await pg.click('#relogin'); await pg.wait_for_selector('#loginform')

        # 5) Sense les funcions SQL: avís i el botó de tancar els altres funciona igualment
        await pg.fill('#lg-email', 'pares1@exemple.cat'); await pg.fill('#lg-pass', 'clau1'); await pg.click('#lg-go')
        await pg.wait_for_function("OM.cloud.user && !document.querySelector('#loginform')", timeout=10000)
        await pg.evaluate("localStorage.setItem('MOCK_RPC', 'missing')")
        await pg.evaluate(ADD_OTHERS, [IPHONE, WIN])
        await to_account(pg)
        await pg.wait_for_selector('#sess .cbox')
        check('missing SQL warning', 'v2.17-sessions.sql' in await pg.text_content('#sess'))
        await pg.click('#ac-others'); await confirm(pg)
        await pg.wait_for_function("JSON.parse(localStorage.getItem('MOCKDB')).sessions.filter(s => s.user_id === 'u-parent1').length === 1")
        check('sign out others works without SQL', True)
        await pg.evaluate("localStorage.removeItem('MOCK_RPC')")

        # 6) Mòbil: la taula cap a la pantalla
        await pg.set_viewport_size({'width': 393, 'height': 852})
        await pg.evaluate(ADD_OTHERS, [IPHONE, WIN])
        await to_account(pg); await rows(pg)
        over = await pg.evaluate("document.documentElement.scrollWidth > window.innerWidth + 1")
        check('no horizontal overflow on iPhone', not over)
        await pg.locator('#sess').scroll_into_view_if_needed()
        await pg.screenshot(path=os.path.join(SHOTS, 'sessions_iphone.png'))

        check('no page errors', not errs, str(errs))
        await ctx.close()
    print('\n' + ('TOT OK' if not fails else 'FALLADES: ' + ', '.join(fails)))


asyncio.run(main())
