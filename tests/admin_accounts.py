"""Prova de la gestió de comptes de família des del panell de Pares (v2.4), amb el client de Supabase simulat
(tests/supabase_mock.js, que imita l'Edge Function admin-users). Comprova: l'administrador veu els comptes,
en crea un (amb contrasenya generada), en canvia el correu i la contrasenya, el deshabilita i habilita, l'esborra (escrivint ELIMINAR,
i en cascada els infants i el progrés), que la família nova pot entrar, que una família no veu la secció
i que, si la funció no està desplegada, l'error s'explica.
Ús: python3 admin_accounts.py   (OM_URL: per defecte http://localhost:8000/index.html; intercepta **/js/config.js*)"""
import asyncio, os, shutil
BROWSER = {'executable_path': os.environ['CHROME']} if os.environ.get('CHROME') else {'channel': 'chrome'}
from playwright.async_api import async_playwright
URL = os.environ.get('OM_URL', 'http://localhost:8000/index.html')
PROFILE = '/tmp/om-admacc-profile'
HERE = os.path.dirname(os.path.abspath(__file__))
MOCK = open(os.path.join(HERE, 'supabase_mock.js')).read()
CONFIG_ON = "window.OM_CONFIG = { supabaseUrl: 'https://mock.supabase.co', supabaseAnonKey: 'anon-test' };"
fails = []


def check(name, cond, extra=''):
    print(('OK   ' if cond else 'FAIL ') + name, extra)
    if not cond: fails.append(name)


async def db(pg):
    return await pg.evaluate("JSON.parse(localStorage.getItem('MOCKDB'))")


async def open_ctx(p, w=1512, h=945):
    ctx = await p.chromium.launch_persistent_context(PROFILE, viewport={'width': w, 'height': h}, **BROWSER)
    await ctx.add_init_script(MOCK + "\nwindow.OM_NO_SW = true;")
    await ctx.route('**/js/config.js*', lambda r: r.fulfill(status=200, content_type='application/javascript', body=CONFIG_ON))
    pg = ctx.pages[0]
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    return ctx, pg, errs


async def login_new_kid(pg, email, pw, kid):
    await pg.wait_for_selector('#loginform')
    await pg.fill('#lg-email', email); await pg.fill('#lg-pass', pw); await pg.click('#lg-go')
    await pg.wait_for_selector('#kid-name, #go, .modal')
    if await pg.locator('.modal button:has-text("No")').count():
        await pg.click('.modal button:has-text("No")')
    if await pg.locator('#kid-name').count():
        await pg.fill('#kid-name', kid); await pg.click('#go')
        await pg.wait_for_selector('.gradepick, .world-card')
        if await pg.locator('.gradepick').count():
            await pg.click('.gp-opt[data-g="i4"]'); await pg.click('#gp-go')


async def to_account(pg):
    await pg.evaluate("OM.ui.go('parents', { ok: true, tab: 'account' })")
    await pg.wait_for_selector('.ptabs')


async def to_admin(pg, view='fam'):
    """(v2.30) L'administració té pestanya pròpia i es carrega sola."""
    await pg.evaluate("OM.ui.go('parents', { ok: true, tab: 'admin' })")
    if view != 'fam' or not await pg.locator('[data-av="fam"].on').count(): await pg.click('[data-av="' + view + '"]')
    await pg.wait_for_selector({'fam': '#admu', 'kids': '#adm', 'rep': '#repadm'}[view])


async def act(pg, sel):
    """Obre «Gestionar» de la fila i toca el botó."""
    await pg.eval_on_selector(sel, "(e) => { e.closest('details').open = true; }"); await pg.click(sel)


async def new_account(pg, email, pw=None):
    """Obre el formulari, l'omple i crea el compte. Retorna la contrasenya."""
    if not await pg.locator('#newacc[open]').count(): await pg.click('#newacc > summary')
    await pg.fill('#aa-email', email)
    if pw: await pg.fill('#aa-pass', pw)
    pw = await pg.input_value('#aa-pass'); await pg.click('#aa-go')
    return pw


async def modal_fill_ok(pg, sel, value, btn):
    await pg.wait_for_selector('.modal ' + sel)
    await pg.fill('.modal ' + sel, value)
    await pg.click('.modal button:has-text("' + btn + '")')


async def main():
    shutil.rmtree(PROFILE, ignore_errors=True)
    async with async_playwright() as p:
        ctx, pg, errs = await open_ctx(p)
        await pg.goto(URL)
        await login_new_kid(pg, 'admin@exemple.cat', 'clauA', 'Pol')
        await pg.wait_for_selector('.world-card')

        # Funció no desplegada → missatge entenedor
        await pg.evaluate("localStorage.setItem('MOCK_FN', 'missing')")
        await pg.evaluate("OM.ui.go('parents', { ok: true, tab: 'admin' })"); await pg.wait_for_selector('#adm-body .cbox', timeout=5000)
        t = await pg.inner_text('#adm-body')
        check('missing function explained', 'admin-users' in t, t)
        await pg.evaluate("localStorage.removeItem('MOCK_FN')"); await pg.wait_for_timeout(300)

        await to_admin(pg); await pg.wait_for_selector('.acctbl')
        rows = await pg.eval_on_selector_all('.acctbl tbody tr', 'els => els.map(e => e.innerText)')
        check('lists all accounts', len(rows) == 3 and any('pares2' in r and 'Martí' in r for r in rows), str(rows))
        check('admin row has no delete', await pg.locator('[data-udel="u-admin"]').count() == 0)

        # Crear: contrasenya curta rebutjada pel navegador/funció, generar-ne una
        await pg.click('#newacc > summary'); p0 = await pg.input_value('#aa-pass'); await pg.click('#aa-gen')
        pw = await pg.input_value('#aa-pass')
        check('generated password', len(pw) == 12 and len(p0) == 12 and pw != p0, pw)
        await pg.screenshot(path=os.path.join(HERE, 'admin_accounts.png'), full_page=True)
        await new_account(pg, 'Nova.Familia@exemple.cat'); await pg.wait_for_selector('.modal.hand')
        msg = await pg.input_value('.modal.hand textarea')
        check('message to hand over: address, email and password', 'nova.familia@exemple.cat' in msg and pw in msg and 'http' in msg, msg)
        await pg.click('.modal button:has-text("Tancar")'); await pg.wait_for_selector('.acctbl tr:has-text("nova.familia@exemple.cat")')
        d = await db(pg)
        nu = [u for u in d['users'] if u['email'] == 'nova.familia@exemple.cat']
        check('account created', len(nu) == 1 and nu[0]['pw'] == pw)
        await new_account(pg, 'pares1@exemple.cat', 'abcdefgh1')
        await pg.wait_for_timeout(300)
        t = await pg.inner_text('#toast')
        check('duplicate email refused', 'Ja hi ha un compte' in t, t)
        uid = nu[0]['id'] if nu else ''

        # Canviar el correu
        await act(pg, '[data-uemail="' + uid + '"]')
        await modal_fill_ok(pg, '#ue-email', 'familia.nova@exemple.cat', 'Desar')
        await pg.wait_for_selector('.acctbl tr:has-text("familia.nova@exemple.cat")')
        d = await db(pg)
        check('email changed', any(u['id'] == uid and u['email'] == 'familia.nova@exemple.cat' for u in d['users']))

        # Canviar la contrasenya (proposada a l'atzar; la canviem)
        await act(pg, '[data-upass="' + uid + '"]')
        await pg.wait_for_selector('.modal #up-pass')
        check('password proposed', len(await pg.input_value('.modal #up-pass')) == 12)
        await pg.screenshot(path=os.path.join(HERE, 'admin_accounts_pass.png'))
        await modal_fill_ok(pg, '#up-pass', 'nova-clau-123', 'Desar')
        await pg.wait_for_selector('.modal.hand'); check('new password in the message', 'nova-clau-123' in await pg.input_value('.modal.hand textarea')); await pg.click('.modal button:has-text("Tancar")')
        await pg.wait_for_timeout(400)
        d = await db(pg)
        check('password changed', any(u['id'] == uid and u['pw'] == 'nova-clau-123' for u in d['users']))

        # Deshabilitar i tornar a habilitar pares1 (no s'esborra res)
        await act(pg, '[data-uoff="u-parent1"]')
        await pg.click('.modal button:has-text("Deshabilitar")')
        await pg.wait_for_selector('[data-uon="u-parent1"]', state='attached')
        d = await db(pg)
        check('account disabled', any(u['id'] == 'u-parent1' and u.get('disabled') for u in d['users']))
        check('disabled row marked', 'deshabilitat' in await pg.inner_text('.acctbl tr.off'))
        await pg.screenshot(path=os.path.join(HERE, 'admin_accounts_disabled.png'))
        r = await pg.evaluate("supabase.createClient().auth.signInWithPassword({ email: 'pares1@exemple.cat', password: 'clau1' }).then((x) => x.error ? OM.cloud.friendlyError(x.error) : 'entra')")
        check('disabled account cannot sign in', 'deshabilitat' in r, r)
        await act(pg, '[data-uon="u-parent1"]')
        await pg.wait_for_selector('[data-uoff="u-parent1"]', state='attached')
        d = await db(pg)
        check('account enabled again', any(u['id'] == 'u-parent1' and not u.get('disabled') for u in d['users']))

        # Esborrar pares2 (amb el Martí i el seu progrés): primer sense ELIMINAR, després bé
        await act(pg, '[data-udel="u-parent2"]')
        await pg.wait_for_selector('.modal #ud-in')
        check('delete warns about children', 'Martí' in await pg.inner_text('.modal'))
        await pg.screenshot(path=os.path.join(HERE, 'admin_accounts_delete.png'))
        await modal_fill_ok(pg, '#ud-in', 'pares2@exemple.cat', 'Esborrar')
        await pg.wait_for_timeout(400)
        d = await db(pg)
        check('wrong confirmation does not delete', any(u['id'] == 'u-parent2' for u in d['users']))
        await pg.wait_for_timeout(300)
        await act(pg, '[data-udel="u-parent2"]')
        await modal_fill_ok(pg, '#ud-in', 'eliminar', 'Esborrar')
        await pg.wait_for_function("!document.querySelector('[data-udel=\"u-parent2\"]')")
        d = await db(pg)
        check('account deleted with children and progress', not any(u['id'] == 'u-parent2' for u in d['users'])
              and not any(c['parent_id'] == 'u-parent2' for c in d['children'])
              and not any(x['child_id'] == 'k-seed' for x in d['progress']))
        await pg.set_viewport_size({'width': 390, 'height': 844})
        await pg.screenshot(path=os.path.join(HERE, 'admin_accounts_390.png'), full_page=True)
        await to_account(pg); await pg.click('#ac-out'); await pg.click('.modal button:has-text("Tancar sessió")')
        await ctx.close()

        # La família nova entra amb el correu i la contrasenya nous; no veu la secció d'administració
        ctx, pg, errs2 = await open_ctx(p); errs += errs2
        await pg.goto(URL)
        await login_new_kid(pg, 'familia.nova@exemple.cat', 'nova-clau-123', 'Laia')
        await pg.wait_for_selector('.world-card')
        check('new family can sign in', await pg.evaluate('OM.cloud.user && OM.cloud.user.email') == 'familia.nova@exemple.cat')
        await to_account(pg); await pg.wait_for_selector('#ac-out')
        check('family has no account admin', await pg.locator('.ptab[data-t="admin"], #addacc, #ac-adm').count() == 0)
        r = await pg.evaluate("OM.cloud.adminUsers('delete', { id: 'u-parent1', confirm: 'ELIMINAR' }).then(() => 'ok', (e) => e.message)")
        check('function refuses delete by non-admin', 'administrador' in r, r)
        r = await pg.evaluate("OM.cloud.adminUsers('list').then(() => 'ok', (e) => e.message)")
        check('function refuses non-admin', 'administrador' in r, r)
        check('no page errors', not errs, str(errs))
        await ctx.close()
    print('FAILS', len(fails), fails)

if __name__ == '__main__':
    asyncio.run(main())
