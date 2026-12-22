"""Prova dels tres nivells d'usuaris al panell de Pares (v2.21), amb Supabase simulat (tests/supabase_mock.js):
el superadministrador nomena un administrador; aquest crea un compte de família i només veu els que ha creat;
la família no veu res d'administració; el superadministrador li treu el rol; i l'app funciona amb la funció antiga.
Els permisos de debò (SQL + Edge Function) es proven a roles_db_test.mjs.
Ús: python3 roles_test.py   (OM_URL, CHROME; captures a SHOTS=...)"""
import asyncio, os, shutil
from playwright.async_api import async_playwright
import admin_accounts as T
SHOTS = os.environ.get('SHOTS')
T.PROFILE = '/tmp/om-roles-profile'
check = T.check


async def shot(pg, name, sel=None):
    if SHOTS:
        os.makedirs(SHOTS, exist_ok=True)
        if sel: await pg.locator(sel).first.scroll_into_view_if_needed()
        await pg.wait_for_timeout(300)
        await pg.screenshot(path=os.path.join(SHOTS, name + '.png'))


async def enter(p, email, pw, kid, size=(1512, 945)):
    ctx, pg, errs = await T.open_ctx(p, *size)
    await pg.goto(T.URL)
    await T.login_new_kid(pg, email, pw, kid)
    await pg.wait_for_selector('.world-card, #go')   # si ja té un infant, surt «Juguem!»
    await T.to_account(pg); await pg.wait_for_selector('#ac-out')
    return ctx, pg, errs


async def leave(ctx, pg):
    await pg.click('#ac-out'); await pg.click('.modal button:has-text("Tancar sessió")')
    await pg.wait_for_selector('#loginform'); await ctx.close()


async def rows(pg):
    return await pg.eval_on_selector_all('.acctbl tbody tr', 'els => els.map(e => e.innerText)')


async def main():
    shutil.rmtree(T.PROFILE, ignore_errors=True)
    async with async_playwright() as p:
        # 1) Superadministrador: nomena pares1
        ctx, pg, errs = await enter(p, 'admin@exemple.cat', 'clauA', 'Pol')
        check('super role shown', 'Superadministrador' in await pg.inner_text('.kpis'))
        check('super sees children list', await pg.locator('#adm-load').count() == 1)
        await pg.click('#admu-load'); await pg.wait_for_selector('.acctbl')
        check('no role button on super', await pg.locator('[data-urole="u-admin"]').count() == 0)
        await pg.click('[data-urole="u-parent1"]'); await pg.wait_for_selector('.modal')
        await shot(pg, '1-fer-administrador')
        await pg.click('.modal button:has-text("Fer administrador")')
        await pg.wait_for_selector('.acctbl tr:has-text("pares1"):has-text("administrador")')
        check('admin saved', [a['user_id'] for a in (await T.db(pg))['account_admins']] == ['u-parent1'])
        check('admin cannot be deleted', await pg.locator('[data-udel="u-parent1"]').count() == 0)
        await leave(ctx, pg)

        # 2) Administrador: llista buida, crea un compte i el veu
        ctx, pg, e2 = await enter(p, 'pares1@exemple.cat', 'clau1', 'Laia'); errs += e2
        check('manager role shown', 'Administrador' in await pg.inner_text('.kpis') and 'Super' not in await pg.inner_text('.kpis'))
        check('manager has no list of all children', await pg.locator('#adm-load').count() == 0)
        await pg.click('#admu-load'); await pg.wait_for_selector('.acctbl')
        check('manager list starts empty', 'No hi ha cap compte' in (await rows(pg))[0], str(await rows(pg)))
        await pg.fill('#aa-email', 'nova@exemple.cat'); await pg.fill('#aa-pass', 'clau-nova-1'); await pg.click('#aa-go')
        await pg.wait_for_selector('.acctbl tr:has-text("nova@exemple.cat")')
        check('manager sees only created account', len(await rows(pg)) == 1)
        check('manager can edit, disable, delete; not promote', [await pg.locator(s).count() for s in ('[data-uemail]', '[data-upass]', '[data-uoff]', '[data-udel]', '[data-urole]')] == [1, 1, 1, 1, 0])
        r = await pg.evaluate("OM.cloud.adminUsers('update', { id: 'u-parent2', password: 'xxxxxxxxx' }).then(() => 'ok', (e) => e.message)")
        check('manager refused on other account', 'no el podeu gestionar' in r, r)
        r = await pg.evaluate("OM.cloud.setAccountAdmin('u-parent2', true).then(() => 'ok', (e) => e.message)")
        check('manager cannot promote', 'superadministrador' in r, r)
        r = await pg.evaluate('OM.cloud.adminList().then((l) => l.length)')
        check('manager gets no children of others', r == 0, str(r))
        await shot(pg, '2-administrador', '#admu')
        await pg.reload(); await pg.wait_for_function('OM.cloud.ready')
        check('manager role kept after reload', await pg.evaluate('OM.cloud.isManager && !OM.cloud.isAdmin'))
        await pg.set_viewport_size({'width': 393, 'height': 852})
        await pg.wait_for_function("OM.ui.currentName === 'start' && !OM.cloud.checking")
        await T.to_account(pg); await pg.click('#admu-load'); await pg.wait_for_selector('.acctbl')
        await shot(pg, '3-administrador-iphone', '#admu')
        over = await pg.evaluate('document.documentElement.scrollWidth - innerWidth')
        check('no horizontal overflow on phone', over <= 0, str(over))
        await leave(ctx, pg)

        # 3) La família creada: cap opció d'administració
        ctx, pg, e2 = await enter(p, 'nova@exemple.cat', 'clau-nova-1', 'Jan'); errs += e2
        check('family has no admin UI', await pg.locator('#adm-load, #admu-load, #addacc, #repadm-load').count() == 0 and 'Rol' not in await pg.inner_text('.kpis'))
        await pg.click('#ac-sync'); await pg.wait_for_timeout(800)
        await leave(ctx, pg)

        # 3b) v2.22, informe per parades: sense permís de la família l'administrador no en veu cap dada; amb permís, només l'àbac
        async def abrep(email, pw, kid):
            ctx, pg, e = await enter(p, email, pw, kid)
            await pg.click('#repadm-load'); await pg.wait_for_selector('.repadm-kid')
            return ctx, pg, e
        ctx, pg, e2 = await abrep('pares1@exemple.cat', 'clau1', 'Laia'); errs += e2
        t = await pg.inner_text('#repadm')
        check('stops report: not shared, no data', 'Jan' in t and 'la família no ho comparteix' in t and await pg.locator('#repadm > details').count() == 0 and await pg.locator('#repadm-csv').count() == 0, t)
        await leave(ctx, pg)
        ctx, pg, e2 = await enter(p, 'nova@exemple.cat', 'clau-nova-1', 'Jan'); errs += e2
        await pg.evaluate("""() => OM.store.change((s) => { s.progress.abac['ab-zero'] = { stars: 3, best: 0, plays: 2, last: Date.now() };
            s.history.push({ t: Date.now(), area: 'abac', unit: 'ab-zero', kind: 'lesson', concept: 'abac.zero', dur: 120000, n: 6, first: 5, hints: 1, errors: 2, stars: 3, lv: 1 });
            s.history.push({ t: Date.now(), area: 'math', unit: 'm-add10', kind: 'lesson', concept: 'math.add10', dur: 60000, n: 6, first: 6, hints: 0, errors: 0, stars: 3, lv: 1 }); }, { now: true })""")
        await pg.click('.ptab[data-t="settings"]'); await pg.check('#s-share')
        await pg.click('.ptab[data-t="stops"]'); await pg.click('[data-rep="abac"]'); await pg.wait_for_selector('.rep')
        check('stops tab: per-stop report', await pg.locator('[data-rep]').count() == 2 and '1 de 37 parades' in await pg.inner_text('.rep-sum') and '83 %' in await pg.inner_text('.rep tbody tr:nth-child(2)'), await pg.inner_text('.rep-sum'))
        await shot(pg, '3b-informe-pares', '.pbody')
        await pg.click('.ptab[data-t="account"]'); await pg.wait_for_selector('#ac-sync'); await pg.click('#ac-sync'); await pg.wait_for_timeout(1200)
        await leave(ctx, pg)
        ctx, pg, e2 = await abrep('pares1@exemple.cat', 'clau1', 'Laia'); errs += e2
        await pg.wait_for_selector('#repadm > details'); await pg.click('#repadm > details > summary'); await pg.click('.repadm-w:has-text("Àbac") > summary')
        t = await pg.inner_text('#repadm')
        check('stops report: shared, per-world reports', 'Jan' in t and '1 parades' in t and 'Hola, àbac!' in t and 'Matemàtiques' in t and 'Espurna' not in t and await pg.locator('#repadm-csv').count() == 1, t[:400])
        check('stops report: only accounts the administrator created', 'Pol' not in t and 'Ona' not in t, t[:400])
        await shot(pg, '3b-informe-administrador', '#repadm')
        await pg.evaluate("localStorage.setItem('MOCK_REPORT', 'missing')"); await pg.click('.ptab[data-t="settings"]'); await pg.click('.ptab[data-t="account"]'); await pg.click('#repadm-load'); await pg.wait_for_timeout(500)
        check('stops report: SQL not run yet, clear message', 'v2.22-informe.sql' in await pg.inner_text('body'))
        await pg.evaluate("localStorage.removeItem('MOCK_REPORT')")
        await pg.wait_for_timeout(4200)   # el missatge marxa sol
        await leave(ctx, pg)

        # 4) El superadministrador ho veu tot i treu el rol
        ctx, pg, e2 = await enter(p, 'admin@exemple.cat', 'clauA', 'Pol'); errs += e2
        await pg.click('#admu-load'); await pg.wait_for_selector('.acctbl')
        check('super sees who created it', any('nova@' in r and 'creat per pares1@exemple.cat' in r and 'Jan' in r for r in await rows(pg)), str(await rows(pg)))
        await shot(pg, '4-superadministrador', '#admu')
        await pg.click('[data-urole="u-parent1"]'); await pg.click('.modal button:has-text("Treure el rol")')
        await pg.wait_for_selector('[data-udel="u-parent1"]')
        check('role removed', (await T.db(pg))['account_admins'] == [])

        # 5) Abans dels passos a Supabase (funció antiga i sense la taula): tot com fins ara i sense botó de rol
        await pg.evaluate("""() => { const f = OM.cloud.client.functions, o = f.invoke.bind(f);
            f.invoke = async (...a) => { const r = await o(...a); ((r.data || {}).users || []).forEach((u) => { delete u.role; delete u.can_manage; delete u.created_by_email; }); return r; }; }""")
        await pg.click('#ac-sync'); await pg.wait_for_selector('#admu-load')
        await pg.click('#admu-load'); await pg.wait_for_selector('.acctbl')
        check('old function: list works, no role buttons', len(await rows(pg)) == 4 and await pg.locator('[data-urole]').count() == 0 and await pg.locator('[data-udel]').count() == 3)
        await leave(ctx, pg)
        ctx, pg, e2 = await T.open_ctx(p); errs += e2
        await pg.goto(T.URL); await pg.evaluate("() => { const d = JSON.parse(localStorage.MOCKDB); delete d.account_admins; localStorage.MOCKDB = JSON.stringify(d); }")
        await T.login_new_kid(pg, 'pares1@exemple.cat', 'clau1', 'Laia'); await pg.wait_for_selector('.world-card, #go')
        check('missing table: normal family', await pg.evaluate('!!OM.cloud.user && !OM.cloud.isManager && !OM.cloud.isAdmin'))
        check('no page errors', not errs, str(errs))
        await ctx.close()
    print('FAILS', len(T.fails), T.fails)

if __name__ == '__main__':
    asyncio.run(main())
