import asyncio, json
import os
BROWSER = {'executable_path': os.environ['CHROME']} if os.environ.get('CHROME') else {'channel': 'chrome'}
from playwright.async_api import async_playwright
from flow import solve, run_lesson, EXINFO
URL=os.environ.get('OM_URL', 'http://localhost:8000/index.html')

async def quiz_answer(pg):
    # Respon el qüestionari actiu (contes/cançons) buscant l'opció correcta al DOM via l'estat de l'exercici
    pass

async def skip_name(pg):
    # Primera execució: l'app demana el nom; les proves el donen per fet.
    if await pg.locator('#kid-name').count():
        await pg.evaluate("OM.store.change(s => { s.profile.nameSet = true; s.profile.grade = s.profile.grade || 'i4'; s.profile.gradeSet = true; }, {now: true}); OM.ui.go('start')")
        await pg.wait_for_selector('#go')

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(**BROWSER)
        pg = await b.new_page(viewport={'width':1512,'height':945})
        errs=[]
        pg.on('pageerror', lambda e: errs.append('PAGEERR '+str(e)))
        await pg.goto(URL); await pg.wait_for_selector('#go'); await skip_name(pg)
        if os.environ.get('OM_LANG'): await pg.evaluate("(l) => OM.store.change(s => { s.settings.fumetLang = l; }, {now: true})", os.environ['OM_LANG'])
        # Navegació només amb teclat: Enter per començar, fletxes i Enter per entrar al món
        await pg.keyboard.press('Enter'); await pg.wait_for_selector('.world-card')
        await pg.evaluate("OM.store.change(s => { s.settings.autoInstructions = false; })")
        await pg.wait_for_timeout(200)
        await pg.keyboard.press('ArrowRight'); await pg.keyboard.press('Enter')
        await pg.wait_for_selector('.map'); print('keyboard nav ->', await pg.evaluate("OM.ui.params.area"))
        await pg.wait_for_timeout(300)
        await pg.keyboard.press('Enter'); await pg.wait_for_timeout(500)
        print('enter on focused node ->', await pg.evaluate("document.body.dataset.screen"))
        # Clic sobre una parada tancada
        await pg.evaluate("OM.ui.go('world', {area:'en'})"); await pg.wait_for_timeout(300)
        locked = await pg.locator('.node.locked').count(); await pg.locator('.node.locked').first.click(); await pg.wait_for_timeout(200)
        print('locked nodes', locked, 'still on map:', await pg.evaluate("document.body.dataset.screen"))

        # Hack de prova: les veus no existeixen, per això fem que el text "parli" a l'instant
        await pg.evaluate("OM.speech._utter = (t, l) => { OM.bus.emit('speech:start', {text:t, lang:l}); return Promise.resolve(); }")

        # Conte complet amb preguntes
        await pg.evaluate("OM.ui.startUnit(OM.curriculum.unit('en-story-1'))"); await pg.wait_for_selector('.page')
        for _ in range(6):
            if await pg.locator('.quiz').count(): break
            await pg.keyboard.press('ArrowRight'); await pg.wait_for_timeout(200)
        await pg.wait_for_selector('.quiz')
        await answer_quiz(pg)
        print('story ->', await pg.evaluate("document.body.dataset.screen"), await pg.evaluate("OM.store.state.progress.en['en-story-1']"))
        # Cançó
        await pg.evaluate("OM.ui.startUnit(OM.curriculum.unit('en-song-colors'))"); await pg.wait_for_selector('.song')
        await pg.click('[data-s="play"]'); await pg.wait_for_timeout(1500)
        await pg.click('[data-s="quiz"]', force=True); await pg.wait_for_selector('.quiz')
        await answer_quiz(pg)
        print('song ->', await pg.evaluate("document.body.dataset.screen"))
        # Conversa
        await pg.evaluate("OM.ui.startUnit(OM.curriculum.unit('en-talk-hello'))"); await pg.wait_for_selector('.talk')
        for step in range(8):
            await pg.wait_for_timeout(400)
            if await pg.evaluate("document.body.dataset.screen") == 'result': break
            ok = await pg.evaluate("""() => { const t = OM.curriculum.talk('talk-hello'); const name = OM.store.name;
               const btns = [...document.querySelectorAll('.reply')]; for (const st of t.steps) { const o = st.opts.find(x=>x.ok); const txt = o.en.replace('{name}', name);
               const b = btns.find(b => b.querySelector('.en').textContent === txt); if (b) { b.click(); document.querySelector('.okfix').click(); return txt; } } return null; }""")
        await pg.wait_for_timeout(600)
        print('talk ->', await pg.evaluate("document.body.dataset.screen"))
        # Minijocs
        for uid in ['r-balloons', 'm-maze', 'en-jump']:
            await pg.evaluate(f"OM.ui.startUnit(OM.curriculum.unit('{uid}'))"); await pg.wait_for_timeout(500)
            for _ in range(12):
                if await pg.evaluate("document.body.dataset.screen") == 'result': break
                g = await pg.evaluate("OM._dbg && OM._dbg.game")
                if g == 'balloons':
                    k = await pg.evaluate("OM._dbg.q.options.find(o => o.value === OM._dbg.q.correct).key")
                    await pg.keyboard.press(k.lower() if k != 'Ç' else 'ç')
                elif g == 'maze':
                    path = await pg.evaluate("""() => { const d = OM._dbg; const t = d.items.find(i => i.o.value === d.q.correct); const W = d.cells[0].length, H = d.cells.length;
                      const prev = {}; const q = [[d.hero.x, d.hero.y]]; const key = (x,y)=>x+','+y; prev[key(d.hero.x,d.hero.y)] = null;
                      const others = new Set(d.items.filter(i => i !== t).map(i => key(i.x,i.y)));
                      while (q.length) { const [x,y] = q.shift(); if (x===t.x && y===t.y) break; const c = d.cells[y][x];
                        [[0,-1,'n','ArrowUp'],[0,1,'s','ArrowDown'],[-1,0,'w','ArrowLeft'],[1,0,'e','ArrowRight']].forEach(([dx,dy,w,k]) => { const nx=x+dx, ny=y+dy; if (c[w] || nx<0||ny<0||nx>=W||ny>=H) return; const kk = key(nx,ny); if (kk in prev || others.has(kk)) return; prev[kk] = [key(x,y), k]; q.push([nx,ny]); }); }
                      const out = []; let cur = key(t.x,t.y); while (prev[cur]) { out.unshift(prev[cur][1]); cur = prev[cur][0]; } return out; }""")
                    print('  maze path', len(path), await pg.evaluate('[OM._dbg.hero.x, OM._dbg.hero.y, OM._dbg.cells[0].length, OM._dbg.cells.length]'))
                    for k in path: await pg.keyboard.press(k); await pg.wait_for_timeout(30)
                elif g == 'jump':
                    await pg.evaluate("(() => { const d = OM._dbg; const b = d.bubbles.find(b => b.o.value === d.q.correct && !b.pop); if (b) d.touch(b); })()")
                await pg.wait_for_timeout(900)
            print(uid, '->', await pg.evaluate("document.body.dataset.screen"))
        # Repte diari
        await pg.evaluate("OM.ui.go('home')"); await pg.wait_for_timeout(200)
        await pg.click('[data-go="daily"]', force=True); await pg.wait_for_timeout(300)
        n = await run_lesson(pg, [], drag=False)
        print('daily ->', await pg.evaluate("document.body.dataset.screen"), n, await pg.evaluate("OM.store.state.daily"))
        # Botiga: comprar un barret i una planta; equipar; decorar
        await pg.evaluate("OM.ui.go('shop')"); await pg.wait_for_timeout(300)
        coins0 = await pg.evaluate("OM.store.state.wallet.coins")
        await pg.click('.shopitem[data-id="hat-party"]'); await pg.wait_for_selector('#overlay.on'); await pg.click('#overlay .btn.primary'); await pg.wait_for_timeout(300)
        await pg.click('.tab[data-t="house"]'); await pg.click('.shopitem[data-id="furn-3"]'); await pg.wait_for_selector('#overlay.on'); await pg.keyboard.press('Enter')
        await pg.click('.place-modal .btn[data-i="0"]'); await pg.wait_for_timeout(300)
        print('coins', coins0, '->', await pg.evaluate("OM.store.state.wallet.coins"), 'owned', await pg.evaluate("OM.store.state.inventory.owned"))
        await pg.evaluate("OM.ui.go('pet')"); await pg.wait_for_timeout(200)
        await pg.click('.petopt[data-id="hat-party"]'); print('pet hat', await pg.evaluate("OM.store.state.inventory.pet.hat"))
        await pg.evaluate("OM.ui.go('house')"); await pg.wait_for_timeout(200)
        await pg.click('.furn'); room = await pg.locator('.room').bounding_box(); await pg.mouse.click(room['x']+room['width']*0.3, room['y']+room['height']*0.7)
        print('house item', await pg.evaluate("OM.store.state.inventory.house.items"))
        await pg.screenshot(path='f2_house.png')
        # Límit de temps diari
        await pg.evaluate("OM.store.change(s => { s.settings.maxDailyMinutes = 10; OM.store.day().ms.read = 11*60000; })")
        await pg.evaluate("OM.ui.go('home')"); await pg.wait_for_timeout(300)
        print('limit ->', await pg.evaluate("document.body.dataset.screen"))
        await pg.screenshot(path='f2_rest.png')
        await pg.evaluate("OM.store.change(s => { s.settings.maxDailyMinutes = 0; })")
        print('ERRS', errs)
        await b.close()

async def answer_quiz(pg):
    for _ in range(6):
        await pg.wait_for_timeout(400)
        if await pg.evaluate("document.body.dataset.screen") == 'result': return
        if not await pg.locator('.quiz-b .opt:not(.dim)').count(): continue
        # El valor correcte és l'índex 0 a l'array original; el trobem amb l'estat de l'opció
        clicked = await pg.evaluate("""() => { const q = OM.ui.lastSay; return null; }""")
        # Provem opcions fins encertar (els errors no penalitzen)
        n = await pg.locator('.quiz-b .opt').count()
        for i in range(n):
            if await pg.evaluate("document.body.dataset.screen") == 'result': return
            b = pg.locator(f'.quiz-b .opt[data-i="{i}"]')
            if await b.count() and await b.is_enabled():
                await b.click(force=True); await pg.click('.okfix'); await pg.wait_for_timeout(250)
                if await pg.locator('.quiz-b .opt.right').count(): break
        await pg.wait_for_timeout(500)

asyncio.run(main())
