import asyncio, os, json, shutil
BROWSER = {'executable_path': os.environ['CHROME']} if os.environ.get('CHROME') else {'channel': 'chrome'}
from playwright.async_api import async_playwright
URL = os.environ.get('OM_URL', 'http://localhost:8000/index.html')
PROFILE = '/tmp/om-name-profile'

async def pick_grade(pg):
    """v2.2: després del nom (o en entrar un infant sense curs) cal triar el curs."""
    await pg.wait_for_selector('.gradepick, .world-card')
    if await pg.locator('.gradepick').count():
        await pg.click('.gp-opt[data-g="i4"]'); await pg.click('#gp-go')
    await pg.wait_for_selector('.world-card')

async def main():
    shutil.rmtree(PROFILE, ignore_errors=True)
    async with async_playwright() as p:
        ctx = await p.chromium.launch_persistent_context(PROFILE, viewport={'width':1512,'height':945}, **BROWSER)
        pg = ctx.pages[0]
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(URL); await pg.wait_for_selector('#kid-name')
        print('go disabled while empty:', await pg.is_disabled('#go'))
        await pg.keyboard.type('Pol'); await pg.click('.nb-opt[data-g="m"]')
        print('logo:', await pg.inner_text('#logo-name'))
        await pg.screenshot(path='name_first.png')
        await pg.evaluate("OM.speech._utter = (t, l) => { (window.__said = window.__said || []).push(t); return Promise.resolve(); }")
        await pg.click('#kid-name'); await pg.keyboard.press('Enter')
        await pick_grade(pg); await pg.wait_for_timeout(300)
        print('title:', await pg.title(), '| profile:', await pg.evaluate("OM.store.state.profile"))
        print('greeting:', await pg.evaluate("JSON.stringify(window.__said)"))
        print('masc phrases:', await pg.evaluate("[OM.G('Benvinguda','Benvingut'), OM.rewards.medalName(OM.rewards.MEDALS.find(m=>m.id==='ten')), OM.mascot.praise(false).text]"))
        await ctx.close()
        ctx = await p.chromium.launch_persistent_context(PROFILE, viewport={'width':1512,'height':945}, **BROWSER)
        pg = ctx.pages[0]
        await pg.goto(URL); await pg.wait_for_selector('#go')
        print('second visit asks name again:', await pg.locator('#kid-name').count() > 0, '| logo:', await pg.inner_text('#logo-name'), '| title:', await pg.title())
        await pg.screenshot(path='name_second.png')
        # Canvi des de Configuració
        await pg.keyboard.press('Enter'); await pick_grade(pg)
        await pg.click('#btn-parents'); await pg.wait_for_selector('#pin-in'); await pg.wait_for_timeout(150)
        await pg.keyboard.type('1234'); await pg.keyboard.press('Enter'); await pg.wait_for_selector('.ptabs')
        await pg.click('.ptab[data-t="settings"]'); await pg.click('[data-sg="all"]'); await pg.wait_for_selector('#s-name')
        await pg.fill('#s-name', 'Martina'); await pg.press('#s-name', 'Tab'); await pg.select_option('#s-gender', 'f'); await pg.wait_for_timeout(400)
        await pg.screenshot(path='name_settings.png')
        print('after settings:', await pg.evaluate("OM.store.state.profile"), await pg.title())
        await pg.reload(); await pg.wait_for_selector('#go')
        print('logo after reload:', await pg.inner_text('#logo-name'))
        # Estat antic amb progrés sense nameSet → no s'ha de demanar el nom
        print('legacy:', await pg.evaluate("(() => { const s = OM.schema.defaultState(); delete s.profile.nameSet; s.history = [{t:1}]; return OM.schema.migrate(s).state.profile.nameSet; })()"))
        print('errors', errs)
        await ctx.close()
asyncio.run(main())
