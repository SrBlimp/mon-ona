"""v2.26: inici de sessió i sessions caducades, amb la llibreria REAL de Supabase i un servidor simulat (rutes de Playwright).
Comprova: sessió caducada o tancada des d'un altre dispositiu → es continua jugant i es puja en tornar a entrar;
compte deshabilitat → no es pot jugar; sense connexió; veure la contrasenya; missatges; PIN oblidat; selector d'infant; consell d'instal·lació.
  OM_URL=http://localhost:8001/index.html SHOTS=dir python3 login_test.py"""
import asyncio, json, os, time
from playwright.async_api import async_playwright
URL = os.environ.get('OM_URL', 'http://localhost:8000/index.html')
BROWSER = {'executable_path': os.environ['CHROME']} if os.environ.get('CHROME') else {'channel': 'chrome'}
SHOTS = os.environ.get('SHOTS')
fails = []
MAIL, PW = 'pares@exemple.cat', 'clau-bona-1'
USER = {'id': '11111111-1111-4111-8111-111111111111', 'email': MAIL, 'aud': 'authenticated', 'role': 'authenticated', 'app_metadata': {}, 'user_metadata': {}, 'created_at': '2026-01-01T00:00:00Z'}
OTHER = {**USER, 'id': '22222222-2222-4222-8222-222222222222', 'email': 'altres@exemple.cat'}   # una segona família
CORS = {'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*'}
IPAD = 'Mozilla/5.0 (iPad; CPU OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1'
ANDROID = 'Mozilla/5.0 (Linux; Android 15; Pixel Tablet) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36'

def check(name, ok, extra=''):
    print(('OK   ' if ok else 'FAIL ') + name, '' if ok else extra)
    if not ok: fails.append(name)

class Server:
    """El mínim de Supabase Auth i PostgREST que fa servir l'app."""
    def __init__(self, kids=2):
        self.refresh, self.down, self.logouts, self.banned = 'ok', False, [], False
        self.kids = [{'id': f'k{i}', 'parent_id': USER['id'], 'name': n, 'gender': g, 'grade': 'i4', 'created_at': f'2026-01-0{i}T00:00:00Z'} for i, (n, g) in enumerate([('Ona', 'f'), ('Pau', 'm')][:kids], 1)]
        self.kids2 = [{'id': 'b1', 'parent_id': OTHER['id'], 'name': 'Biel', 'gender': 'm', 'grade': 'i4', 'created_at': '2026-01-01T00:00:00Z'}]
        self.progress, self.n, self.user, self.slow, self.html, self.rest = {}, 0, USER, 0, False, True
        self.delay = self.fail = lambda r: 0   # segons d'espera i peticions que fallen, segons la petició
    def session(self):
        self.n += 1
        return {'access_token': f'a{self.n}.b.c', 'refresh_token': f'r{self.n}', 'token_type': 'bearer', 'expires_in': 3600, 'expires_at': int(time.time()) + 3600, 'user': self.user}
    async def handle(self, route):
        r = route.request; u = r.url
        async def send(body, status=200): await route.fulfill(status=status, headers=CORS, content_type='application/json', body=json.dumps(body))
        if self.down or (r.method != 'OPTIONS' and self.fail(r)): return await route.abort()
        if r.method != 'OPTIONS' and self.delay(r): await asyncio.sleep(self.delay(r))
        if r.method == 'OPTIONS': return await route.fulfill(status=200, headers=CORS)
        if 'grant_type=password' in u:
            d = json.loads(r.post_data)
            if self.banned and d['email'] == MAIL: return await send({'code': 400, 'error_code': 'user_banned', 'msg': 'User is banned'}, 400)
            if d['password'] != PW: return await send({'code': 400, 'error_code': 'invalid_credentials', 'msg': 'Invalid login credentials'}, 400)
            self.user = OTHER if d['email'] == OTHER['email'] else USER
            return await send(self.session())
        if 'grant_type=refresh_token' in u:
            if self.html: return await route.fulfill(status=403, headers=CORS, content_type='text/html', body='The owner of this website has banned your IP address')
            if self.refresh == 'gone': return await send({'code': 400, 'error_code': 'refresh_token_not_found', 'msg': 'Invalid Refresh Token: Refresh Token Not Found'}, 400)
            if self.refresh == 'banned': return await send({'code': 400, 'error_code': 'user_banned', 'msg': 'Invalid Refresh Token: User Banned'}, 400)
            return await send(self.session())
        if '/logout' in u: self.logouts.append(u); return await route.fulfill(status=204, headers=CORS)
        if '/rest/v1/' in u and not self.rest: return await route.abort()
        one = 'vnd.pgrst.object' in (r.headers.get('accept') or '')
        if '/rest/v1/children' in u: return await send(self.kids2 if OTHER['id'] in u else self.kids)
        if '/rest/v1/progress' in u:
            if self.slow: await asyncio.sleep(self.slow)
            if r.method == 'POST':
                b = json.loads(r.post_data); self.progress[b['child_id']] = b
                return await route.fulfill(status=201, headers=CORS)
            rows = [p for k, p in self.progress.items() if k in u]
            return await send(rows[0] if one and rows else rows)
        return await send([])

async def ctx_of(b, srv, **kw):
    ctx = await b.new_context(**{'viewport': {'width': 1280, 'height': 800}, 'service_workers': 'block', **kw})
    await ctx.route('**/js/config.js*', lambda r: r.fulfill(status=200, content_type='application/javascript', body="window.OM_CONFIG = { supabaseUrl: 'https://mock.supabase.co', supabaseAnonKey: 'anon' };"))
    await ctx.route('https://mock.supabase.co/**', srv.handle)
    pg = await ctx.new_page(); pg.errs = []
    pg.on('pageerror', lambda e: pg.errs.append(str(e)))
    return ctx, pg

async def login(pg, pw=PW, email=MAIL):
    if email: await pg.fill('#lg-email', email)
    await pg.fill('#lg-pass', pw); await pg.click('#lg-go')

async def enter(pg, name='Ona'):
    """Entra per primer cop, tria l'infant i guanya 5 estrelles."""
    await pg.goto(URL); await pg.wait_for_selector('#loginform'); await login(pg)
    await pg.wait_for_selector('.kp-kid, #go:not([disabled])')
    await pg.click(f'.kp-kid:has-text("{name}")' if await pg.locator('.kp-kid').count() else '#go')
    await pg.wait_for_selector('.world-card')
    await stars(pg, 5); await pg.evaluate('OM.cloud.flush()')

stars = lambda pg, n: pg.evaluate("(n) => OM.store.change((s) => { s.wallet.stars = n; }, { now: true, reason: 'activitat' })", n)
expire = lambda pg: pg.evaluate("(() => { const k = 'om-supabase-auth', s = JSON.parse(localStorage.getItem(k)); s.expires_at = 1000; localStorage.setItem(k, JSON.stringify(s)); })()")
screen = lambda pg: pg.evaluate('OM.ui.currentName')
async def shot(pg, n):
    if SHOTS: os.makedirs(SHOTS, exist_ok=True); await pg.wait_for_timeout(500); await pg.screenshot(path=os.path.join(SHOTS, n + '.png'))

async def t_expired(b):
    srv = Server(); ctx, pg = await ctx_of(b, srv); await enter(pg)
    check('progrés al núvol abans', srv.progress.get('k1', {}).get('state', {}).get('wallet', {}).get('stars') == 5)
    # Caduca a mig joc
    srv.refresh = 'gone'; await expire(pg)
    await pg.evaluate("OM.ui.go('world', { area: 'math' })")
    await pg.evaluate('OM.cloud.client.auth.getSession()')
    await pg.wait_for_function('OM.cloud.expired', timeout=8000)
    await pg.evaluate("OM.ui.go('home')")
    check('caducada a mig joc: continua jugant', await screen(pg) == 'home')
    await stars(pg, 9); await pg.wait_for_timeout(1500)
    check('mentrestant no puja res', srv.progress['k1']['state']['wallet']['stars'] == 5)
    check('el núvol avisa', await pg.get_attribute('#btn-cloud', 'data-state') == 'error' and 'adult' in await pg.get_attribute('#btn-cloud', 'title'))
    # Es torna a obrir l'app
    await pg.reload(); await pg.wait_for_selector('.kp-kid')
    check('en reobrir es pot jugar i hi ha l\'avís', await pg.locator('#relogin').count() == 1 and await pg.locator('#loginform').count() == 0)
    await shot(pg, 'caducada')
    await pg.click('.kp-kid:has-text("Pau")'); await pg.wait_for_timeout(400)
    check('un germà sense dades aquí no comença de zero', await screen(pg) == 'start' and await pg.evaluate('OM.store.state.profile.name') == 'Ona')
    await pg.click('.kp-kid:has-text("Ona")'); await pg.wait_for_selector('.world-card')
    check('juga amb les seves estrelles', await pg.evaluate('OM.store.state.wallet.stars') == 9)
    # Torna a entrar des del núvol de la barra
    await pg.click('#btn-cloud'); await pg.wait_for_selector('#loginform')
    check('correu ja escrit', await pg.input_value('#lg-email') == MAIL); await shot(pg, 'tornar_a_entrar')
    await pg.click('#lg-later'); await pg.wait_for_selector('.kp-kid')
    check('«Ara no» torna enrere', True)
    await pg.click('#relogin'); await pg.wait_for_selector('#loginform')
    srv.refresh = 'ok'; await login(pg, email=None); await pg.wait_for_selector('.kp-kid')
    await pg.wait_for_function("OM.cloud.status.state === 'idle'", timeout=8000)
    check('en entrar es puja el que s\'havia jugat', srv.progress['k1']['state']['wallet']['stars'] == 9, str(srv.progress['k1']['state']['wallet']))
    check('ja no hi ha avís', await pg.locator('#relogin').count() == 0 and not await pg.evaluate('OM.cloud.expired || OM.cloud.offline'))
    # Panell de pares amb la sessió caducada
    srv.refresh = 'gone'; await expire(pg); await pg.reload(); await pg.wait_for_selector('#relogin')
    await pg.evaluate("OM.ui.go('parents', { ok: true, tab: 'account' })"); await pg.wait_for_selector('#login')
    srv.refresh = 'ok'; await login(pg, email=None); await pg.wait_for_selector('#ac-out')
    check('es pot tornar a entrar des de Pares', not await pg.evaluate('OM.cloud.expired'))
    # Tancar la sessió expressament sí que demana entrar, també després de recarregar
    await pg.click('#ac-out'); await pg.click('.modal .btn.primary'); await pg.wait_for_selector('#loginform')
    await pg.evaluate("OM.ui.go('home')"); check('sessió tancada a posta: no es juga', await screen(pg) == 'start')
    await pg.reload(); await pg.wait_for_selector('#loginform'); check('ni en recarregar', await pg.locator('#lg-later').count() == 0)
    check('sense errors (caducada)', not pg.errs, str(pg.errs)); await ctx.close()

async def t_banned(b):
    srv = Server(); ctx, pg = await ctx_of(b, srv); await enter(pg)
    srv.refresh = 'banned'; srv.banned = True; await expire(pg)
    await pg.evaluate('OM.cloud.client.auth.getSession()'); await pg.wait_for_function('OM.cloud.blocked', timeout=8000)
    await pg.evaluate("OM.ui.go('home')"); await pg.wait_for_selector('#loginform')
    check('deshabilitat a mig joc: no juga', await screen(pg) == 'start' and 'deshabilitat' in await pg.inner_text('.lb-adult')); await shot(pg, 'deshabilitat')
    await login(pg); await pg.wait_for_function("document.querySelector('.lb-err').textContent")
    check('entrar també ho diu', 'deshabilitat' in await pg.inner_text('.lb-err'))
    await pg.reload(); await pg.wait_for_selector('#loginform'); check('ni en recarregar', await pg.locator('#lg-later').count() == 0)
    srv.refresh, srv.banned = 'ok', False; await login(pg); await pg.wait_for_selector('.kp-kid')
    check('en habilitar-lo tot torna, amb el progrés', await pg.evaluate('OM.store.state.wallet.stars') == 5)
    # Deshabilitat amb l'app tancada
    srv.refresh = 'banned'; await expire(pg); await pg.reload(); await pg.wait_for_selector('#loginform')
    check('deshabilitat en obrir: no juga', 'deshabilitat' in await pg.inner_text('.lb-adult'))
    check('sense errors (deshabilitat)', not pg.errs, str(pg.errs)); await ctx.close()

async def t_offline_tabs(b):
    srv = Server(); ctx, pg = await ctx_of(b, srv); await enter(pg)
    srv.down = True; await expire(pg); await pg.reload(); await pg.wait_for_selector('.kp-kid', timeout=15000)
    check('sense connexió: es juga i no diu que ha caducat', await pg.locator('#relogin').count() == 0 and await pg.evaluate('OM.cloud.offline && !OM.cloud.expired'))
    srv.down = False; await pg.reload(); await pg.wait_for_function('!OM.cloud.offline && OM.cloud.user', timeout=15000)
    # Dues pestanyes: tancar la sessió en una la tanca a l'altra
    p2 = await ctx.new_page(); await p2.goto(URL); await p2.wait_for_selector('.kp-kid')
    await pg.evaluate('OM.cloud.signOut()'); await p2.wait_for_function('!OM.cloud.user', timeout=5000)
    check('tancar la sessió val per a totes les pestanyes', not await p2.evaluate('OM.cloud.expired')); await ctx.close()

async def lose(pg, srv, how='gone'):
    srv.refresh = how; await expire(pg); await pg.evaluate('OM.cloud.client.auth.getSession()'); await pg.wait_for_function('OM.cloud.expired || OM.cloud.blocked', timeout=8000)

async def relogin(pg, srv, email=MAIL):
    srv.refresh = 'ok'; await pg.evaluate("OM.ui.go('start', { login: true })")
    await pg.wait_for_function("document.activeElement.id.startsWith('lg-')")   # el focus automàtic no ha de caure a mig escriure
    await login(pg, email=email)

async def t_accounts(b):
    srv = Server(1); ctx, pg = await ctx_of(b, srv); await enter(pg)
    # Caduca, es juga sense pujar i hi entra una altra família: el que faltava per pujar no es perd
    await lose(pg, srv); await stars(pg, 77); await relogin(pg, srv, OTHER['email']); await pg.wait_for_selector('#go:not([disabled])')
    check('un altre compte veu el seu infant', await pg.evaluate('OM.cloud.children.map((c) => c.name).join()') == 'Biel'); await pg.click('#go'); await pg.wait_for_selector('.world-card')
    check('i no el progrés de l\'altre', await pg.evaluate('OM.store.state.wallet.stars') == 0 and srv.progress['k1']['state']['wallet']['stars'] == 5)
    await stars(pg, 3); await pg.evaluate('OM.cloud.signOut()'); await pg.evaluate("OM.ui.go('start')"); await login(pg)
    await pg.wait_for_selector('#go:not([disabled])'); await pg.click('#go'); await pg.wait_for_selector('.world-card'); await pg.evaluate('OM.cloud.flush()')
    check('en tornar el primer compte, hi és tot i es puja', await pg.evaluate('OM.store.state.wallet.stars') == 77 and srv.progress['k1']['state']['wallet']['stars'] == 77 and srv.progress['b1']['state']['wallet']['stars'] == 3)
    # Deshabilitat quan la sessió ja havia caducat: se sap en provar d'entrar
    await lose(pg, srv); srv.banned = True; await relogin(pg, srv); await pg.wait_for_function('OM.cloud.blocked', timeout=8000); await pg.wait_for_timeout(300)
    check('deshabilitat en tornar a entrar: ja no juga', await pg.locator('#lg-later').count() == 0 and 'deshabilitat' in await pg.inner_text('.lb-adult'))
    srv.banned = False; await login(pg); await pg.wait_for_selector('#go:not([disabled])'); check('i en habilitar-lo, sí', not await pg.evaluate('OM.cloud.blocked'))
    # Hi entra un altre compte i just després falla la connexió: no es veuen els infants del primer
    await lose(pg, srv); srv.rest = False; await relogin(pg, srv, OTHER['email']); await pg.wait_for_selector('#st-retry', timeout=60000)
    check('sense connexió, no es veuen els infants d\'un altre compte', await pg.evaluate('OM.cloud.children.length') == 0 and 'ONA' not in (await pg.inner_text('.logo')).upper() and await pg.locator('#go').count() == 0); await shot(pg, 'sense_infants')
    srv.rest = True; await pg.click('#st-retry'); await pg.wait_for_selector('#go:not([disabled])'); check('i en tornar-ho a provar, surt el seu', await pg.evaluate('OM.cloud.children[0].name') == 'Biel'); await pg.evaluate('OM.cloud.signOut()'); await pg.evaluate("OM.ui.go('start')"); await login(pg); await pg.wait_for_selector('#go:not([disabled])')
    # Un filtre de xarxa que diu «banned» no és un compte deshabilitat
    await pg.click('#go'); await pg.wait_for_selector('.world-card'); srv.html = True; await expire(pg); await pg.evaluate('OM.cloud.client.auth.getSession()'); await pg.wait_for_timeout(300); await pg.evaluate("OM.ui.go('home')")
    check('«banned» d\'un filtre de xarxa: continua jugant', await screen(pg) == 'home' and not await pg.evaluate('OM.cloud.blocked'))
    check('sense errors (comptes)', not pg.errs, str(pg.errs)); await ctx.close()

async def t_edges(b):
    srv = Server(); ctx, pg = await ctx_of(b, srv)
    await pg.add_init_script("Object.defineProperty(navigator, 'onLine', { get: () => !localStorage.getItem('OFF'), configurable: true })"); await enter(pg)
    # Ja caducada, s'obre sense connexió: també ha de demanar que hi entri un adult
    await lose(pg, srv); await pg.evaluate("localStorage.setItem('OFF', '1')"); srv.down = True; await pg.reload(); await pg.wait_for_selector('.kp-kid')
    check('caducada i sense connexió: hi ha l\'avís', await pg.locator('#relogin').count() == 1)
    srv.down = False; await pg.evaluate("localStorage.removeItem('OFF')"); await relogin(pg, srv); await pg.wait_for_selector('.kp-kid')
    # Es deshabilita mentre es tria infant
    for how, sel in (('gone', '#relogin'), ('banned', '#loginform')):
        srv.slow = 2.5; await pg.click('.kp-kid:has-text("Pau")'); await pg.wait_for_timeout(200); await lose(pg, srv, how); await pg.wait_for_selector(sel, timeout=20000)
        check(f'sessió perduda mentre es tria infant ({how})', 'null' not in await pg.inner_text('#toast')); srv.slow = 0
        await relogin(pg, srv); await pg.wait_for_selector('.kp-kid')
    # Tancar la sessió a posta quan toca renovar-la: a l'altra pestanya no és una sessió caducada
    p2 = await ctx.new_page(); await p2.goto(URL); await p2.wait_for_selector('.kp-kid'); await expire(pg)
    await pg.evaluate('OM.cloud.signOut()'); await p2.wait_for_function('!OM.cloud.user || OM.cloud.expired', timeout=8000)
    check('tancada a posta amb renovació: tampoc es juga a l\'altra', not await p2.evaluate('OM.cloud.user')); await p2.close()
    # Tancar-la sense connexió: en recarregar no torna a sortir oberta
    await pg.evaluate("OM.ui.go('start')"); await login(pg); await pg.wait_for_selector('.kp-kid'); srv.down = True; await pg.evaluate('OM.cloud.signOut()'); srv.down = False
    await pg.reload(); await pg.wait_for_selector('#loginform, .kp-kid'); check('tancada sense connexió: queda tancada', await pg.locator('#loginform').count() == 1 and not await pg.evaluate('OM.cloud.user'))
    # Igual, però amb la sessió per renovar i recarregant abans que acabi de tancar-se; i després una caducitat de debò no bloqueja l'infant
    await login(pg); await pg.wait_for_selector('.kp-kid'); await expire(pg); srv.down = True
    await pg.evaluate('void OM.cloud.signOut()'); await pg.wait_for_timeout(600); await pg.reload(); srv.down = False
    await pg.wait_for_selector('#loginform'); await pg.wait_for_timeout(1500)
    check('tancament interromput: no es torna a obrir sola', not await pg.evaluate("OM.cloud.user || localStorage.getItem('om-supabase-auth')"))
    await login(pg, 'dolenta'); await pg.wait_for_function("document.querySelector('.lb-err').textContent"); await login(pg); await pg.wait_for_selector('.kp-kid')
    await lose(pg, srv); check('i una caducitat posterior deixa jugar', await pg.evaluate('OM.cloud.expired')); await relogin(pg, srv); await pg.wait_for_selector('.kp-kid')
    # Dues pestanyes i el compte es deshabilita: no es juga a cap
    p2 = await ctx.new_page(); await p2.goto(URL); await p2.wait_for_selector('.kp-kid'); srv.banned = True
    await pg.evaluate("([m, p]) => OM.cloud.checkPassword(m, p).catch(() => {})", [MAIL, PW]); await p2.wait_for_timeout(800)
    check('deshabilitat: a l\'altra pestanya tampoc', not await p2.evaluate('OM.cloud.user') and not await pg.evaluate('OM.cloud.user')); await p2.close()
    check('sense errors (casos límit)', not pg.errs, str(pg.errs)); await ctx.close()

def remote(srv, kid, n):
    """Un altre dispositiu ha desat `n` estrelles."""
    p = srv.progress[kid]; p['state']['wallet']['stars'] = n; srv.n += 1; p['saved_at'] = f'2099-01-{srv.n:02d}T00:00:00.000Z'   # cada cop més tard

async def t_sync(b):
    rest = lambda r: '/rest/' in r.url
    srv = Server(); ctx, pg = await ctx_of(b, srv); await enter(pg)
    use = lambda k: pg.evaluate("(k) => OM.cloud.useChild(k).then(() => OM.cloud.flush())", k)
    both = lambda: pg.evaluate('OM.cloud.flush().then(() => OM.store.state.wallet.stars)')
    await use('k2'); await use('k1')
    # 4 estrelles aquí sense pujar i 5 en un altre dispositiu: es canvia d'infant i es torna
    srv.fail = rest; await stars(pg, 9); await use('k2'); srv.fail = lambda r: 0; remote(srv, 'k1', 10)
    await use('k1'); n = await both(); check('fusió en triar infant: no compta res dos cops', (n, srv.progress['k1']['state']['wallet']['stars']) == (14, 14), str(n))
    # La fusió es fa però la pujada falla: en tornar-hi tampoc
    await stars(pg, 18); remote(srv, 'k1', 19); srv.fail = lambda r: rest(r) and r.method == 'POST'; await both(); srv.fail = lambda r: 0
    n = await both(); check('ni si la pujada falla a mig fer', n == 23 == srv.progress['k1']['state']['wallet']['stars'], str(n))
    # Es canvia d'infant quan encara cal baixar coses d'un altre dispositiu
    await use('k2'); await use('k1'); n = await both(); remote(srv, 'k1', n + 15); await stars(pg, n + 1)
    await use('k2'); await use('k1'); m = await both(); check('canviar d\'infant no perd estrelles', (m, srv.progress['k1']['state']['wallet']['stars']) == (n + 16, n + 16), f'{n} -> {m}')
    # Una altra pestanya amb el mateix infant i dades velles: en tornar-hi no trepitja el núvol
    await pg.evaluate("OM.ui.go('start')"); p2 = await ctx.new_page(); await p2.goto(URL); await p2.wait_for_selector('.kp-kid'); await p2.wait_for_function('!OM.cloud.checking'); await p2.evaluate('OM.cloud.syncActive()')
    n = await both(); await stars(pg, n + 7); await both(); await p2.evaluate('OM.cloud.startupSync()')
    check('dues pestanyes: la vella no trepitja la nova', srv.progress['k1']['state']['wallet']['stars'] == n + 7 == await p2.evaluate('OM.store.state.wallet.stars'), str(srv.progress['k1']['state']['wallet'])); await p2.close()
    # L'app es tanca just després de fusionar, abans de desar la base
    n = await both(); remote(srv, 'k1', n + 10); await stars(pg, n + 1)
    await pg.evaluate('OM.store.storage.putBase = () => new Promise(() => {}); void OM.cloud.syncActive()'); await pg.wait_for_function('(n) => OM.store.state.wallet.stars === n', arg=n + 11); await pg.wait_for_timeout(300)
    await pg.reload(); await pg.wait_for_selector('.kp-kid'); await pg.wait_for_function('!OM.cloud.checking'); m = await both(); check('tancar l\'app a mitja fusió no suma dos cops', m == n + 11, f'{n} -> {m}')
    # Restaurar una còpia antiga mana sobre el núvol
    await pg.evaluate("(async () => { const c = OM.util.clone(OM.store.state); await OM.store.change((s) => { s.wallet.stars += 5; }, { now: true, reason: 'activitat' }); await OM.cloud.flush(); await OM.store.replace(c, 'restauració'); await OM.cloud.flush(); })()")
    check('restaurar una còpia: el núvol queda com la còpia', (await both(), srv.progress['k1']['state']['wallet']['stars']) == (m, m), str(srv.progress['k1']['state']['wallet']))
    # Mentre es baixa un germà, un reintent fusiona el progrés de qui jugava
    n = m; await pg.evaluate("OM.ui.go('start')"); remote(srv, 'k1', n + 15); k = lambda q, c: '/progress' in q.url and c in q.url + (q.post_data or '')
    srv.fail = lambda q: k(q, 'k1'); srv.delay = lambda q: 4 if k(q, 'k2') else 0; await stars(pg, n + 1)
    await pg.evaluate("void (window.sw = OM.cloud.useChild('k2'))"); await pg.wait_for_timeout(2000); srv.fail = lambda q: 0; await both(); await pg.evaluate('window.sw'); srv.delay = lambda q: 0
    await use('k1'); m = await both(); check('un reintent mentre es canvia d\'infant no perd res', (m, srv.progress['k1']['state']['wallet']['stars']) == (n + 16, n + 16), f'{n} -> {m}')
    # La llista d'infants arriba tard, quan ja ha entrat una altra família
    srv.delay = lambda r: 3 if '/children' in r.url and USER['id'] in r.url else 0
    await pg.evaluate("void OM.cloud.refreshChildren().catch(() => {})"); await pg.evaluate('OM.cloud.signOut()'); await relogin(pg, srv, OTHER['email'])
    await pg.wait_for_selector('#go:not([disabled])'); await pg.wait_for_timeout(3500)
    check('una llista que arriba tard no barreja famílies', await pg.evaluate('OM.cloud.children.map((c) => c.name).join()') == 'Biel')
    check('sense errors (sincronització)', not pg.errs, str(pg.errs)); await ctx.close()

async def t_base(b):
    # Cada estat ha de saber quina versió del núvol té a dins, també quan l'app es tanca de cop
    wallet = lambda pg: pg.evaluate('OM.cloud.flush().then(() => [OM.store.state.wallet.stars, OM.store.state.wallet.coins])')
    cloud = lambda srv: [srv.progress['k1']['state']['wallet'][k] for k in ('stars', 'coins')]
    put = lambda pg, a, c: pg.evaluate("([a, c]) => OM.store.change((s) => { s.wallet.stars = a; s.wallet.coins = c; }, { now: true, reason: 'activitat' })", [a, c])
    # S'amaga (desa i després puja) i el sistema la tanca; mentrestant un altre dispositiu guanya 5 estrelles i gasta 40 monedes
    srv = Server(1); ctx, pg = await ctx_of(b, srv); await enter(pg); await put(pg, 20, 100)
    await pg.evaluate("Object.defineProperty(document, 'visibilityState', { get: () => 'hidden', configurable: true }); document.dispatchEvent(new Event('visibilitychange'))"); await pg.wait_for_timeout(2500)
    check('en amagar-se ho puja', cloud(srv) == [20, 100], str(cloud(srv)))
    await pg.evaluate('(() => { const S = OM.store.storage; S.saveSync = () => false; S.saveNow = async () => false; S.save = () => {}; })()')
    remote(srv, 'k1', 25); srv.progress['k1']['state']['wallet']['coins'] = 60
    await pg.reload(); await pg.wait_for_selector('.kp-kid, #go:not([disabled])'); await pg.wait_for_function('!OM.cloud.checking'); await pg.evaluate('OM.cloud.syncActive()'); w = await wallet(pg)
    check('tancada en segon pla: les monedes gastades no tornen', w == cloud(srv) == [25, 60], str(w))
    # La pujada arriba al servidor però se'n perd la resposta
    def lost(r):
        if r.method != 'POST' or '/progress' not in r.url: return False
        d = json.loads(r.post_data); srv.progress[d['child_id']] = d; return True
    await put(pg, 29, 64); srv.fail = lost; await wallet(pg); srv.fail = lambda r: 0; check('la pujada sense resposta ha arribat', cloud(srv) == [29, 64], str(cloud(srv)))
    await put(pg, 31, 66); w = await wallet(pg); check('resposta perduda: no compta res dos cops', w == cloud(srv) == [31, 66], str(w)); await ctx.close()
    # El mateix, però abans de saber-ho es canvia d'infant i es torna sense connexió
    srv = Server(); ctx, pg = await ctx_of(b, srv); await enter(pg); use = lambda k: pg.evaluate('(k) => OM.cloud.useChild(k)', k)
    await use('k2'); await wallet(pg); await use('k1'); await wallet(pg)
    srv.fail = lambda r: lost(r) or '/progress' in r.url and r.method == 'GET' and srv.lost; srv.lost = False; await put(pg, 9, 10); await wallet(pg); srv.lost = True
    await use('k2'); await use('k1'); srv.fail = lambda r: 0; await put(pg, 11, 12); w = await wallet(pg)
    check('ni si es torna a l\'infant sense connexió', w == cloud(srv) == [11, 12], str(w)); await ctx.close()
    # Primera vegada després d'actualitzar (estat sense `baseAt`) i dues pestanyes
    srv = Server(1); ctx, pg = await ctx_of(b, srv); await enter(pg)
    await pg.evaluate("(async () => { const st = OM.store.state; delete st.cloud.baseAt; delete st.cloud.sentAt; await OM.store.storage.saveNow(st, 'inici'); OM.store.storage.saveSync = () => false; })()"); await pg.reload()
    p2 = await ctx.new_page(); await p2.goto(URL)
    for p in (pg, p2): await p.wait_for_selector('#go:not([disabled])'); await p.wait_for_function('!OM.cloud.checking')
    await p2.wait_for_timeout(1000); await put(pg, 12, 12); await wallet(pg); await p2.evaluate('OM.cloud.startupSync()')
    check('acabada d\'actualitzar, la pestanya vella no trepitja el núvol', cloud(srv) == [12, 12], str(cloud(srv)))
    check('sense errors (base)', not pg.errs, str(pg.errs)); await ctx.close()

async def t_copies(b):
    # v2.27: restablir, restaurar i importar amb més d'un infant i més d'un dispositiu
    srv = Server(); ctx, pg = await ctx_of(b, srv); await enter(pg); ctx2, p2 = await ctx_of(b, srv); await enter(p2)
    cloud = lambda k='k1': srv.progress[k]['state']; sync = lambda p: p.evaluate('OM.cloud.syncActive().then(() => OM.cloud.flush())')
    play = lambda p, n: p.evaluate("(n) => OM.store.change((s) => { s.wallet.stars += n; s.stickers['x' + n] = 1; s.history.push({ t: Date.now(), unit: 'x' + n, kind: 'k', n, first: 1 }); }, { now: true, reason: 'activitat' })", n)
    await pg.evaluate("OM.ui.go('start')"); await p2.evaluate("OM.ui.go('start')"); await play(pg, 3); await sync(pg); await sync(p2)
    snaps = lambda p: p.evaluate("(async () => { OM.ui.go('parents', { ok: true, tab: 'backup' }); })()")
    await pg.evaluate("OM.store.snapshot('meva')")
    # Una instantània d'un altre infant no es pot restaurar a sobre de qui juga
    await pg.evaluate("OM.cloud.useChild('k2').then(() => OM.cloud.flush())"); await snaps(pg); row = pg.locator('tr:has-text("meva")'); await row.wait_for()
    check('instantània d\'un altre infant: es veu de qui és i no es pot restaurar', 'Ona' in await row.inner_text() and 'Trieu primer: Ona' in await row.inner_text() and await row.locator('[data-snap]').count() == 0, await row.inner_text())
    await shot(pg, 'copies')
    # Importar un fitxer d'un altre infant: ho avisa i no toca l'altre
    before = json.dumps(cloud('k1'), sort_keys=True); txt = await pg.evaluate("OM.store.storage.getChildCache('k1').then((s) => OM.store.storage.exportBackup(s))")
    await pg.set_input_files('#b-file', {'name': 'ona.json', 'mimeType': 'application/json', 'buffer': txt.encode()}); await pg.wait_for_selector('.modal .btn.primary')
    check('importar la còpia d\'un altre: ho avisa', 'no és d\'aquest infant' in await pg.inner_text('.modal')); await pg.click('.modal .btn.primary'); await pg.wait_for_function("OM.store.state.wallet.stars === 8"); await pg.evaluate('OM.cloud.flush()')
    check('importar: va a qui juga i l\'altre queda igual', cloud('k2')['wallet']['stars'] == 8 and cloud('k2')['profile']['name'] == 'Pau' and json.dumps(cloud('k1'), sort_keys=True) == before)
    # Restablir: també el núvol i l'altre dispositiu, encara que aquest tingués coses per pujar
    await pg.evaluate("OM.cloud.useChild('k1').then(() => OM.cloud.flush())"); await play(p2, 2); await sync(p2); await play(pg, 1); await snaps(pg); await pg.wait_for_selector('#b-reset'); await pg.click('#b-reset'); await pg.fill('#reset-in', 'ESBORRAR')
    check('restablir: diu que també és al núvol', 'núvol' in await pg.inner_text('.modal')); await pg.click('.modal .btn.danger'); await pg.wait_for_function('OM.store.state.wallet.stars === 0'); await pg.evaluate('OM.cloud.flush()')
    check('restablir arriba al núvol', cloud()['wallet']['stars'] == 0 and not cloud()['stickers'] and not cloud()['history'], str(cloud()['wallet'])); check('i continua sent la mateixa', await pg.evaluate('OM.cloud.linkedChildId()') == 'k1' and cloud()['profile']['name'] == 'Ona')
    await sync(p2); check('l\'altre dispositiu també es restableix i no ho torna a pujar', await p2.evaluate('[OM.store.state.wallet.stars, OM.store.state.history.length]') == [0, 0] and cloud()['wallet']['stars'] == 0 and not cloud()['stickers'])
    await play(p2, 4); await sync(p2); await play(pg, 2); await sync(pg); check('després es torna a sumar com sempre', cloud()['wallet']['stars'] == 6 == await pg.evaluate('OM.store.state.wallet.stars'), str(cloud()['wallet'])); await sync(p2)
    # Restaurar una còpia antiga de la mateixa: mana a tot arreu
    await snaps(pg); await pg.locator('tr:has-text("meva") [data-snap]').click(); await pg.click('.modal .btn.primary'); await pg.wait_for_function('OM.store.state.wallet.stars === 8'); await pg.evaluate('OM.cloud.flush()'); await sync(p2)
    check('restaurar la pròpia còpia arriba a tot arreu', cloud()['wallet']['stars'] == 8 == await p2.evaluate('OM.store.state.wallet.stars'), str(cloud()['wallet']))
    # Una instantània de quan encara no hi havia compte: no desvincula l'infant
    await pg.evaluate("(async () => { const c = OM.util.clone(OM.store.state); c.cloud = { childId: '', parentId: '' }; c.wallet.stars = 7; c.profile.name = 'Local'; await OM.store.storage.snapshot(c, 'sense compte'); })()"); await snaps(pg)
    await pg.locator('tr:has-text("sense compte") [data-snap]').click(); await pg.click('.modal .btn.primary'); await pg.wait_for_function('OM.store.state.wallet.stars === 7'); await pg.evaluate('OM.cloud.flush()'); await sync(p2)
    check('restaurar una còpia sense compte: continua vinculat i arriba al núvol', await pg.evaluate('OM.cloud.linkedChildId()') == 'k1' and cloud()['wallet']['stars'] == 7 and cloud()['profile']['name'] == 'Ona', str(cloud()['wallet']))
    # Es perd la resposta d'una pujada i un altre dispositiu en fa una altra a sobre
    def lost(r):
        if r.method != 'POST' or '/progress' not in r.url: return False
        d = json.loads(r.post_data); srv.progress[d['child_id']] = d; return True
    await pg.evaluate("OM.ui.go('start')"); await sync(pg); await play(pg, 2); srv.fail = lost; await pg.evaluate('OM.cloud.flush()'); srv.fail = lambda r: 0; check('la pujada havia arribat', cloud()['wallet']['stars'] == 9)
    await play(p2, 3); await sync(p2); await play(pg, 1); await sync(pg); check('resposta perduda i un altre dispositiu a sobre: suma exacta', cloud()['wallet']['stars'] == 13 == await pg.evaluate('OM.store.state.wallet.stars'), str(cloud()['wallet']))
    # Es perd la resposta d'una pujada, la següent falla i un altre dispositiu puja: suma exacta
    await sync(p2); n = cloud()['wallet']['stars']; await play(pg, 2); srv.fail = lost; await pg.evaluate('OM.cloud.flush()'); srv.fail = lambda r: r.method == 'POST' and '/progress' in r.url; await play(pg, 4); await pg.evaluate('OM.cloud.flush()'); srv.fail = lambda r: 0
    await play(p2, 3); await sync(p2); await sync(pg); check('resposta perduda i la següent falla: suma exacta', cloud()['wallet']['stars'] == n + 9, f"{n} -> {cloud()['wallet']['stars']}")
    # Dues pestanyes: la pujada d'una falla de debò i l'altra puja després. No es pot perdre res.
    t2 = await ctx.new_page(); await t2.goto(URL); await t2.wait_for_selector('.kp-kid'); await t2.wait_for_function('!OM.cloud.checking'); await pg.evaluate("OM.ui.go('start')"); await sync(t2); await sync(pg); n = cloud()['wallet']['stars']
    srv.fail = lambda r: r.method == 'POST' and '/progress' in r.url; await play(pg, 2); await pg.evaluate('OM.cloud.flush()'); srv.fail = lambda r: 0; await play(t2, 3); await sync(t2); await sync(pg)
    check('dues pestanyes i una pujada que falla: no es perd res', cloud()['wallet']['stars'] == n + 5, f"{n} -> {cloud()['wallet']['stars']}"); await t2.close()
    # Un infant esborrat i tornat a crear: la seva instantània es pot restaurar a sobre del nou
    await pg.evaluate("(async () => { const c = OM.util.clone(OM.store.state); c.cloud.childId = 'k-esborrat'; c.wallet.stars = 21; await OM.store.storage.snapshot(c, 'antiga'); })()"); await snaps(pg)
    await pg.locator('tr:has-text("antiga") [data-snap]').click(); await pg.wait_for_selector('.modal .btn.primary'); check('i ho avisa', 'no és d\'aquest infant' in await pg.inner_text('.modal')); await pg.click('.modal .btn.primary'); await pg.wait_for_function('OM.store.state.wallet.stars === 21'); await pg.evaluate('OM.cloud.flush()')
    check('instantània d\'un infant que ja no hi és: es pot restaurar', cloud()['wallet']['stars'] == 21 and await pg.evaluate('OM.cloud.linkedChildId()') == 'k1', str(cloud()['wallet']))
    # La instantània d'abans no es pot desar (sense espai): ho pregunta i, si es cancel·la, no s'esborra res enlloc
    await pg.evaluate("OM.store.storage.idb.addSnapshot = () => Promise.reject(new DOMException('ple', 'QuotaExceededError')); 0")
    async def reset():
        await snaps(pg); await pg.wait_for_selector('#b-reset'); await pg.click('#b-reset'); await pg.fill('#reset-in', 'ESBORRAR'); await pg.click('.modal .btn.danger'); await pg.wait_for_selector('.modal:has-text("No s\'ha pogut desar")')
    await reset(); await shot(pg, 'sense_copia'); await pg.click('.modal .btn:not(.danger)'); await pg.wait_for_timeout(500); await pg.evaluate('OM.cloud.flush()')
    check('sense instantània i es cancel·la: no s\'esborra res', await pg.evaluate('OM.store.state.wallet.stars') == 21 == cloud()['wallet']['stars'], str(cloud()['wallet']))
    await snaps(pg); await pg.click('#b-snap'); await pg.wait_for_function("/instantània/i.test(document.querySelector('#toast.on')?.textContent || '')"); check('la instantània manual també ho diu', 'No s\'ha pogut desar' in await pg.inner_text('#toast'))
    # Dispositiu nou, sense haver triat qui juga: importar no toca el núvol
    ctx3, p3 = await ctx_of(b, srv); await p3.goto(URL); await p3.wait_for_selector('#loginform'); await login(p3); await p3.wait_for_selector('.kp-kid'); await snaps(p3)
    await p3.set_input_files('#b-file', {'name': 'ona.json', 'mimeType': 'application/json', 'buffer': txt.encode()}); await p3.wait_for_selector('.modal .btn.primary'); check('importar sense haver triat infant: ho avisa', 'trieu-lo primer' in await p3.inner_text('.modal')); await p3.click('.modal .btn.primary'); await p3.wait_for_function('OM.store.state.wallet.stars === 8'); await p3.evaluate('OM.cloud.flush()')
    check('importar sense haver triat infant: el núvol queda igual', cloud()['wallet']['stars'] == 21 and await p3.evaluate('OM.cloud.linkedChildId()') == '', str(cloud()['wallet'])); await ctx3.close()
    check('sense errors (còpies)', not pg.errs and not p2.errs, str(pg.errs + p2.errs)); await ctx.close(); await ctx2.close()

async def t_old(b):
    # Una tauleta que encara té la 2.26 (fusiona sense mirar `epoch`): després de restablir i de restaurar, el que s'hi juga no es perd
    srv = Server(1); ctx, pg = await ctx_of(b, srv); ctx2, p2 = await ctx_of(b, srv)
    src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'js', 'core', 'merge.js'), encoding='utf-8').read(); rule = 'if (ea !== eb) return'
    check('la regla de `epoch` és on toca', src.count(rule) == 1)
    await ctx2.route('**/js/core/merge.js*', lambda r: r.fulfill(status=200, content_type='application/javascript', body=src.replace(rule, 'if (false) return')))
    await enter(pg); await enter(p2)
    sync = lambda p: p.evaluate("(async () => { OM.ui.go('start'); await OM.cloud.syncActive(); await OM.cloud.flush(); })()")
    play = lambda p, n: p.evaluate("(n) => OM.store.change((s) => { s.wallet.stars += n; s.history.push({ t: Date.now(), unit: 'x' + n, kind: 'k', n, first: 1 }); }, { now: true, reason: 'activitat' })", n)
    await play(pg, 12); await sync(pg); await sync(p2); await pg.evaluate("OM.store.snapshot('meva')")
    await pg.evaluate("(async () => { const f = OM.schema.defaultState(); f.cloud = OM.util.clone(OM.store.state.cloud); f.profile = OM.util.clone(OM.store.state.profile); await OM.store.replace(f, 'restabliment'); await OM.cloud.flush(); })()"); await sync(p2); await sync(pg)
    await pg.evaluate("(async () => { const S = OM.store.storage, x = (await S.listSnapshots()).find((y) => y.reason === 'meva'); await OM.store.replace(await S.restoreSnapshot(x.id), 'restauració'); await OM.cloud.flush(); })()"); await sync(p2); await sync(pg)
    n = srv.progress['k1']['state']['wallet']['stars']; check('restaurat', n == 17, str(n))
    for i in (10, 11): await play(p2, i); await sync(p2); await sync(pg); await sync(p2)
    got = [srv.progress['k1']['state']['wallet']['stars'], await pg.evaluate('OM.store.state.wallet.stars'), await p2.evaluate('OM.store.state.wallet.stars')]
    check('un dispositiu amb la 2.26 no perd el que hi juga', got == [n + 21] * 3, f'{n} -> {got}')
    check('sense errors (2.26)', not pg.errs and not p2.errs, str(pg.errs + p2.errs)); await ctx.close(); await ctx2.close()

async def t_late(b):
    # La llibreria reintenta renovar la sessió vella mig minut: no pot acabar tancant la de qui ha entrat després (ni la dels altres dispositius)
    srv = Server(1); ctx, pg = await ctx_of(b, srv); await enter(pg); await expire(pg); srv.delay = lambda r: 8 if 'refresh_token' in r.url else 0
    await pg.evaluate('OM.cloud.signOut()'); await pg.evaluate("OM.ui.go('start')"); await login(pg); await pg.wait_for_selector('#go:not([disabled])'); await pg.wait_for_timeout(35000)
    check('mig minut després hi continua', not srv.logouts and not await pg.evaluate("OM.cloud.expired || !localStorage.getItem('om-supabase-auth')"), str(srv.logouts))
    await pg.evaluate('OM.cloud.signOut()'); check('i encara es pot tancar bé', len(srv.logouts) == 1 and await pg.evaluate("!localStorage.getItem('om-supabase-auth')"), str(srv.logouts)); await ctx.close()

async def t_slow(b):
    # Tancar la sessió va molt lent i algú torna a entrar: el tancament vell no li pot treure la sessió
    for what in ('/logout', 'refresh_token'):
        srv = Server(1); ctx, pg = await ctx_of(b, srv); await enter(pg)
        if what != '/logout': await expire(pg)
        srv.delay = lambda r: 7.5 if what in r.url else 0
        await pg.evaluate('OM.cloud.signOut()'); await pg.evaluate("OM.ui.go('start')"); await login(pg); await pg.wait_for_selector('#go:not([disabled])'); await pg.wait_for_timeout(5000)
        check(f'tancament lent ({what}): qui entra després hi continua', not await pg.evaluate("OM.cloud.expired || !localStorage.getItem('om-supabase-auth')")); await ctx.close()
    # La llista d'infants no arriba ni falla: hi ha sortida
    srv = Server(1); ctx, pg = await ctx_of(b, srv); srv.delay = lambda r: 25 if '/children' in r.url else 0
    await pg.goto(URL); await pg.wait_for_selector('#loginform'); await pg.evaluate("void OM.cloud.signIn('%s', '%s')" % (MAIL, PW)); await pg.wait_for_selector('#st-out', timeout=15000)
    srv.delay = lambda r: 0; await pg.click('#st-out'); await pg.wait_for_selector('#loginform', timeout=15000); check('llista que no arriba: es pot tornar a provar o sortir', True)
    # L'administrador canvia el correu del compte: el PIN oblidat fa servir el nou
    await login(pg); await pg.wait_for_selector('#go:not([disabled])'); srv.user = {**USER, 'email': 'nou@exemple.cat'}; await expire(pg); await pg.evaluate('OM.cloud.client.auth.getSession()')
    check('correu canviat per l\'administrador', await pg.evaluate('OM.cloud.user.email') == 'nou@exemple.cat'); await ctx.close()

async def t_form(b):
    srv = Server(1); ctx, pg = await ctx_of(b, srv)
    await pg.goto(URL); await pg.wait_for_selector('#loginform')
    check('ordinador: correu enfocat i sense consell', await pg.evaluate("new Promise(r => setTimeout(() => r(document.activeElement.id), 300))") == 'lg-email' and await pg.locator('.inst-tip').count() == 0)
    await pg.fill('#lg-pass', 'abc'); await pg.click('#lg-eye'); check('es veu la contrasenya', await pg.get_attribute('#lg-pass', 'type') == 'text')
    await pg.click('#lg-eye'); check('i es torna a amagar', await pg.get_attribute('#lg-pass', 'type') == 'password')
    await login(pg, 'dolenta'); await pg.wait_for_function("document.querySelector('.lb-err').textContent"); check('contrasenya incorrecta', 'incorrectes' in await pg.inner_text('.lb-err'))
    srv.down = True; await pg.click('#lg-go'); await pg.wait_for_function("/Internet/.test(document.querySelector('.lb-err').textContent)", timeout=15000)
    check('sense connexió ho diu bé', 'jugant' not in await pg.inner_text('.lb-err')); srv.down = False
    await pg.click('.lb-help summary'); check('ajuda de la contrasenya', await pg.locator('.lb-help p').is_visible())
    await login(pg); await pg.wait_for_selector('#go:not([disabled])'); await pg.click('#go'); await pg.wait_for_selector('.world-card')
    check('un sol infant: sense botó de canviar', await pg.locator('#kswitch').count() == 0)
    # PIN oblidat
    ask = lambda: pg.click('#btn-parents')
    await ask(); await pg.wait_for_selector('#pin-in'); check('sense multiplicació', await pg.locator('#pin-math').count() == 0); await shot(pg, 'pin')
    tok = await pg.evaluate("localStorage.getItem('om-supabase-auth')")
    await pg.click('.modal .btn:has-text("No recordo")'); await pg.wait_for_selector('#rp-pass')
    await pg.fill('#rp-pass', 'dolenta'); await pg.fill('#rp-pin', '7788'); await pg.click('.modal .btn.primary')
    await pg.wait_for_function("(document.querySelector('.pin-err') || {}).textContent"); check('contrasenya dolenta: no entra', 'incorrecta' in await pg.inner_text('.pin-err') and await pg.locator('.ptabs').count() == 0); await shot(pg, 'pin_oblidat')
    await pg.fill('#rp-pass', PW); await pg.fill('#rp-pin', '7788'); await pg.click('.modal .btn.primary'); await pg.wait_for_selector('.ptabs')
    check('PIN nou desat', await pg.evaluate('OM.store.state.settings.pin') == '7788')
    await pg.wait_for_timeout(300)
    check('la sessió oberta no es toca', await pg.evaluate("localStorage.getItem('om-supabase-auth')") == tok and len(srv.logouts) == 1 and 'scope=local' in srv.logouts[0], str(srv.logouts))
    await pg.evaluate("OM.ui.go('home')"); await ask(); await pg.wait_for_selector('#pin-in'); await pg.fill('#pin-in', '1234'); await pg.keyboard.press('Enter'); await pg.wait_for_timeout(300)
    check('el PIN vell ja no val', await pg.locator('.ptabs').count() == 0)
    check('sense errors (formulari)', not pg.errs, str(pg.errs)); await ctx.close()

async def t_kids(b):
    srv = Server(); srv.kids[1]['name'] = 'Maria Montserrat de tots els Sants'[:30]
    ctx, pg = await ctx_of(b, srv); await enter(pg)
    await pg.evaluate("OM.store.change((s) => { s.inventory.pet.color = 'color-blue'; s.wallet.xp = 20000; }, { now: true })")
    await pg.click('#kswitch'); await pg.wait_for_selector('.kp-kid:nth-child(2) svg'); await pg.wait_for_selector('.kp-kid:nth-child(1) svg.stage-4')
    ids = await pg.evaluate("Array.from(document.querySelectorAll('.kp-kid [id]')).map(e => e.id)"); check('id dels dibuixos sense repetir', len(ids) == len(set(ids)))
    for n, (w, h) in {'pc': (1280, 800), 'tauleta': (1180, 714), 'mobil': (375, 667)}.items():
        await pg.set_viewport_size({'width': w, 'height': h}); await pg.wait_for_timeout(200); await shot(pg, 'infants_' + n)
        check('selector hi cap ' + n, await pg.evaluate('document.documentElement.scrollWidth <= innerWidth + 1'))
    await pg.click('.kp-kid:nth-child(2)'); await pg.wait_for_selector('.world-card')
    check('canvi d\'infant sense passar per Pares', (await pg.evaluate('OM.store.state.profile.name')).startswith('Maria') and await pg.evaluate('OM.store.state.wallet.stars') == 0)
    await pg.set_viewport_size({'width': 1280, 'height': 800}); await shot(pg, 'inici')
    await pg.click('#kswitch'); await pg.click('.kp-kid:nth-child(1)'); await pg.wait_for_selector('.world-card')
    check('i torna amb tot', await pg.evaluate('OM.store.state.wallet.stars') == 5)
    check('sense errors (infants)', not pg.errs, str(pg.errs)); await ctx.close()

async def t_touch(b):
    for n, ua, sizes in (('ipad', IPAD, [(1180, 714), (820, 1106), (393, 700)]), ('android', ANDROID, [(1280, 636), (960, 528), (600, 880)])):
        for w, h in sizes:
            ctx, pg = await ctx_of(b, Server(), viewport={'width': w, 'height': h}, has_touch=True, user_agent=ua)
            await pg.goto(URL); await pg.wait_for_selector('.inst-tip'); await pg.wait_for_timeout(300)
            check(f'{n} {w}: consell, sense obrir el teclat', await pg.evaluate("!/INPUT/.test(document.activeElement.tagName)") and ('Compartir' if n == 'ipad' else '⋮') in await pg.inner_text('.inst-tip'))
            m = await pg.evaluate("({ w: document.documentElement.scrollWidth - innerWidth, go: Math.round(document.querySelector('#lg-go').getBoundingClientRect().bottom - innerHeight) })")
            check(f'{n} {w}×{h}: el formulari hi cap', m['w'] <= 1 and m['go'] <= 0, str(m)); await shot(pg, f'login_{n}_{w}')
            if n == 'android' and w == 1280:
                await pg.evaluate("(() => { const e = new Event('beforeinstallprompt'); e.prompt = () => { window.asked = 1; }; window.dispatchEvent(e); })()")
                await pg.click('[data-inst]'); check('botó d\'instal·lar', await pg.evaluate('window.asked') == 1 and await pg.locator('[data-inst]').count() == 0)
            check('sense errors (tàctil)', not pg.errs, str(pg.errs)); await ctx.close()

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(**BROWSER)
        rs = await asyncio.gather(*(f(b) for f in (t_expired, t_banned, t_offline_tabs, t_accounts, t_edges, t_sync, t_base, t_copies, t_old, t_slow, t_late, t_form, t_kids, t_touch)), return_exceptions=True)
        for r in rs:
            if isinstance(r, Exception): fails.append('excepció'); print('FAIL', repr(r)[:700])
        await b.close()
    print('FAILS', len(fails), fails)

if __name__ == '__main__':
    asyncio.run(main()); raise SystemExit(1 if fails else 0)
