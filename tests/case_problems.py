import asyncio, os, json
BROWSER = {'executable_path': os.environ['CHROME']} if os.environ.get('CHROME') else {'channel': 'chrome'}
from playwright.async_api import async_playwright
URL = os.environ.get('OM_URL', 'http://localhost:8000/index.html')
async def skip_name(pg):
    if await pg.locator('#kid-name').count():
        await pg.evaluate("OM.store.change(s => { s.profile.nameSet = true; s.profile.grade = s.profile.grade || 'i4'; s.profile.gradeSet = true; }, {now: true}); OM.ui.go('start')")
        await pg.wait_for_selector('#go')
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(**BROWSER)
        pg = await b.new_page(viewport={'width':1512,'height':945})
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(URL); await pg.wait_for_selector('#go'); await skip_name(pg)
        # Problemes: exemples per nivell i llengua
        for lang in ['ca', 'en']:
            r = await pg.evaluate("""(lang) => { OM.store.state.settings.fumetLang = lang; const u = OM.curriculum.unit('m-problems1'); const out = [];
              for (let L = 1; L <= 5; L++) { OM.adaptive.get(u.concept).level = L; const s = new OM.Session(u); for (let i = 0; i < 2; i++) { const ex = s.next(); s.i = 0; out.push('L' + L + ' [' + ex.kind + '] ' + ex.say[0].text + '  → ' + ex.answer + (ex.prompt.html.includes('objgroup') ? '  (dibuixos)' : '')); } }
              return out; }""", lang)
            print('\n'.join(r))
        await pg.evaluate("OM.store.state.settings.fumetLang = 'ca'")
        # Desbloqueig: parada nova inserida davant d'una ja jugada
        r = await pg.evaluate("""() => { const s = OM.store.state; s.progress.math['m-sub'] = {stars:2, plays:1}; s.progress.math['m-gate-2'] = {stars:2, plays:1};
          const C = OM.curriculum; return { newStop: C.isUnlocked(C.unit('m-problems1')), gate2StillOpen: C.isUnlocked(C.unit('m-gate-2')), afterGate: C.isUnlocked(C.unit('m-space')) }; }""")
        print('unlock', r)
        # Lletra: majúscules a tota l'app excepte el panell de pares
        await pg.keyboard.press('Enter'); await pg.wait_for_selector('.world-card')
        await pg.evaluate("OM.store.change(s => { s.settings.letterCase = 'upper'; s.settings.autoInstructions = false; })")
        async def tt(sel): return await pg.evaluate(f"(() => {{ const e = document.querySelector('{sel}'); return e ? getComputedStyle(e).textTransform + ' | ' + e.textContent.trim().slice(0,30) : 'missing'; }})()")
        await pg.evaluate("OM.ui.go('home')"); await pg.wait_for_timeout(300)
        print('upper home title:', await tt('.wc-title'), '| dock:', await tt('.dock-btn b'), '| topbar btn:', await tt('#btn-parents'))
        await pg.screenshot(path='case_home_upper.png')
        await pg.evaluate("OM.adaptive.get('en.animals').level = 3; OM.ui.startUnit(OM.curriculum.unit('en-animals'))"); await pg.wait_for_timeout(500)
        await pg.screenshot(path='case_en_upper.png'); print('upper english option:', await tt('.act-body .opt'), await pg.evaluate('document.body.dataset.screen'))
        await pg.evaluate("OM.adaptive.get('read.case').level = 3; OM.ui.startUnit(OM.curriculum.unit('r-case'))"); await pg.wait_for_timeout(500)
        print('r-case lowercase kept:', await tt('.lower'))
        await pg.evaluate("OM.ui.startUnit(OM.curriculum.unit('m-problems1'))"); await pg.wait_for_timeout(500)
        await pg.screenshot(path='case_problem_upper.png')
        await pg.evaluate("OM.ui.go('parents', {ok: true, tab: 'settings', group: 'all'})"); await pg.wait_for_timeout(400)
        print('parents panel:', await tt('.pbody h2'), '| topbar title:', await tt('#tb-title'))
        await pg.screenshot(path='case_parents.png')
        await pg.evaluate("OM.store.change(s => { s.settings.letterCase = 'lower'; }); OM.ui.go('home')"); await pg.wait_for_timeout(300)
        print('lower home title:', await tt('.wc-title'))
        await pg.evaluate("OM.ui.startUnit(OM.curriculum.unit('r-story-1'))"); await pg.wait_for_timeout(500)
        print('lower story:', await tt('.pg-text'))
        await pg.evaluate("OM.store.change(s => { s.settings.letterCase = 'auto'; delete s.progress.read['r-case']; }); OM.ui.go('home')"); await pg.wait_for_timeout(200)
        print('auto before r-case:', await pg.evaluate("document.body.classList.contains('case-upper')"))
        await pg.evaluate("OM.store.change(s => { s.progress.read['r-case'] = {stars: 2, plays: 1}; })"); await pg.wait_for_timeout(100)
        print('auto after r-case:', await pg.evaluate("document.body.classList.contains('case-upper')"))
        print('errors', errs)
        await b.close()
asyncio.run(main())
