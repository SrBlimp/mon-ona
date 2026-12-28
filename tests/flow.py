import asyncio, json, sys, shutil, os
import os
BROWSER = {'executable_path': os.environ['CHROME']} if os.environ.get('CHROME') else {'channel': 'chrome'}
from playwright.async_api import async_playwright
URL=os.environ.get('OM_URL', 'http://localhost:8000/index.html')
PROFILE='/tmp/om-profile'

EXINFO = """() => { const d = OM._dbg; if (!d || !d.ex) return null; const e = d.ex;
  return {kind:e.kind, mode:e.mode||'', answer: e.answer==null?null:String(e.answer), options:(e.options||[]).map(o=>String(o.value)),
          target:(e.target!=null && typeof e.target==='object')?e.target.map(String):e.target, tiles:(e.tiles||[]).map(String), price:e.price||0,
          coins:(e.coins||[]).map(c=>c.v), key:e.key||'', steps:e.steps||[], nt:(e.targets||[]).length, nd:(e.decoys||[]).length, i:d.sess.i, len:d.sess.length, area:e.area, level:e.level} }"""

async def solve(pg, ex, wrong_first=False, use_drag=False):
    k = ex['kind']
    if k == 'choice':
        idx = ex['options'].index(ex['answer'])
        if wrong_first and len(ex['options'])>1:
            w = (idx+1) % len(ex['options'])
            await pg.click(f'.act-body .opt[data-i="{w}"]', timeout=3000); await pg.click('.okfix')
            await pg.wait_for_timeout(300)
        await pg.click(f'.act-body .opt[data-i="{idx}"]', timeout=3000); await pg.click('.okfix')
    elif k == 'type':
        await pg.click('.kid-input')
        if wrong_first:
            await pg.keyboard.type('zz'); await pg.keyboard.press('Enter'); await pg.wait_for_timeout(300)
            await pg.fill('.kid-input','')
        await pg.keyboard.type(ex['answer'], delay=20)
        await pg.keyboard.press('Enter')
    elif k == 'build':
        tiles = ex['tiles']; used=set()
        def norm(s): return s.lower()
        for si, t in enumerate(ex['target']):
            ti = next(i for i,x in enumerate(tiles) if i not in used and norm(x)==norm(t))
            used.add(ti)
            if use_drag and si == 0:
                a = await pg.locator(f'.tile[data-t="{ti}"]').bounding_box()
                bx = await pg.locator(f'.slot[data-s="0"]').bounding_box()
                await pg.mouse.move(a['x']+a['width']/2, a['y']+a['height']/2); await pg.mouse.down()
                for s in range(1,11):
                    await pg.mouse.move(a['x']+a['width']/2 + (bx['x']-a['x'])*s/10, a['y']+a['height']/2 + (bx['y']-a['y'])*s/10)
                await pg.mouse.up()
            else:
                # clic a la fitxa (va al primer lloc buit)
                await pg.click(f'.tile[data-t="{ti}"]')
            await pg.wait_for_timeout(120)
        await pg.click('.okfix')
    elif k == 'tap':
        for _ in range(ex['target']):
            await pg.click('.source'); await pg.wait_for_timeout(40)
        await pg.click('.tapbox [data-ok]')
    elif k == 'memory':
        order = await pg.evaluate("""() => { const e = OM._dbg.ex; const t = document.createElement('div');
          const norm = h => { t.innerHTML = h; return t.innerHTML; };
          const faces = [...document.querySelectorAll('.mcard .face')].map(f => f.innerHTML);
          const seq = []; const used = new Set();
          e.pairs.forEach(p => { const a = faces.findIndex((f,i)=>!used.has(i)&&f===norm(p.a)); used.add(a); const b = faces.findIndex((f,i)=>!used.has(i)&&f===norm(p.b)); used.add(b); seq.push(a,b); });
          return seq; }""")
        for i, ci in enumerate(order):
            await pg.click(f'.mcard[data-i="{ci}"]'); await pg.wait_for_timeout(250 if i%2 else 120)
    elif k == 'coins':
        vals = ex['coins']; price = ex['price']
        best = {0: []}
        for s in range(1, price+1):
            for v in sorted(vals, reverse=True):
                if v <= s and (s-v) in best:
                    best[s] = best[s-v] + [v]; break
        for v in best[price]:
            ci = vals.index(v)
            await pg.click(f'.coinbtn[data-c="{ci}"]'); await pg.wait_for_timeout(40)
        await pg.click('.coinsbox [data-ok]')
    elif k == 'keyfind':
        key = ex['key']
        if wrong_first: await pg.keyboard.press('q' if key!='Q' else 'w'); await pg.wait_for_timeout(300)
        await pg.keyboard.press(key.lower() if key != 'Ç' else 'ç')
    elif k == 'repeat':
        await pg.click('.repeatbox [data-ok]')
    elif k == 'arrows':
        m = {'up':'ArrowUp','down':'ArrowDown','left':'ArrowLeft','right':'ArrowRight'}
        for s in ex['steps']:
            await pg.keyboard.press(m[s]); await pg.wait_for_timeout(120)
    elif k == 'qpop':   # v2.9: bombolles
        idx = ex['options'].index(ex['answer'])
        if wrong_first and len(ex['options'])>1:
            await pg.click(f'.act-body .qbub[data-i="{(idx+1) % len(ex["options"])}"]', timeout=3000, force=True); await pg.click('.okfix'); await pg.wait_for_timeout(300)
        await pg.click(f'.act-body .qbub[data-i="{idx}"]', timeout=3000, force=True); await pg.click('.okfix')
    elif k == 'qmaze':  # v2.9: laberint (tocar una casella hi porta el drac)
        if wrong_first and ex['nd']:
            await pg.click(f'.qmi[data-i="{ex["nt"]}"]', timeout=3000, force=True); await pg.wait_for_timeout(1800)
        for t in range(ex['nt']):
            await pg.click(f'.qmi[data-i="{t}"]', timeout=3000, force=True)
            await pg.wait_for_function(f'() => document.querySelector(\'.qmi[data-i="{t}"]\')?.classList.contains("got") || !document.querySelector(\'.qmi[data-i="{t}"]\')', timeout=6000)
    else:
        raise Exception('unknown kind '+k)

async def run_lesson(pg, log, wrong_every=3, drag=True):
    n = 0
    while True:
        await pg.wait_for_timeout(250)
        scr = await pg.evaluate("document.body.dataset.screen")
        if scr == 'result': return n
        ex = await pg.evaluate(EXINFO)
        if not ex: continue
        i0 = ex['i']
        try:
            await solve(pg, ex, wrong_first=(n % wrong_every == 1), use_drag=drag and n==0)
        except Exception as e:
            log.append(f"solve error {ex['kind']}/{ex['mode']}: {e}")
            return n
        # esperem el següent exercici o el resultat
        for _ in range(60):
            await pg.wait_for_timeout(150)
            scr = await pg.evaluate("document.body.dataset.screen")
            if scr == 'result': return n+1
            j = await pg.evaluate("OM._dbg && OM._dbg.sess.i")
            if j != i0: break
        else:
            log.append(f"stuck on {ex['kind']}/{ex['mode']} answer={ex['answer']}")
            await pg.screenshot(path=f'stuck_{ex["kind"]}.png')
            return n
        n += 1

async def skip_name(pg):
    # Primera execució: l'app demana el nom; les proves el donen per fet.
    if await pg.locator('#kid-name').count():
        await pg.evaluate("OM.store.change(s => { s.profile.nameSet = true; s.profile.grade = s.profile.grade || 'i4'; s.profile.gradeSet = true; }, {now: true}); OM.ui.go('start')")
        await pg.wait_for_selector('#go')

async def main():
    shutil.rmtree(PROFILE, ignore_errors=True)
    async with async_playwright() as p:
        ctx = await p.chromium.launch_persistent_context(PROFILE, **BROWSER, viewport={'width':1512,'height':945})
        pg = ctx.pages[0] if ctx.pages else await ctx.new_page()
        errs=[]; log=[]
        pg.on('pageerror', lambda e: errs.append('PAGEERR '+str(e)))
        pg.on('console', lambda m: errs.append('CONSOLE '+m.text) if m.type=='error' else None)
        await pg.goto(URL); await pg.wait_for_selector('#go'); await skip_name(pg)
        if os.environ.get('OM_LANG'): await pg.evaluate("(l) => OM.store.change(s => { s.settings.fumetLang = l; }, {now: true})", os.environ['OM_LANG'])
        await pg.keyboard.press('Enter')
        await pg.wait_for_selector('.world-card')
        # Prova unitats representatives de cada món (desbloqueig total per arribar-hi)
        await pg.evaluate("OM.store.change(s => { s.settings.unlockAll = true; s.settings.autoInstructions = false; })")
        units = sys.argv[1].split(',') if len(sys.argv)>1 else ['r-vowels','r-keyboard','r-build','r-type','r-sentence','m-count','m-match','m-order','m-money','m-space','m-clock','en-colors','en-numbers','en-days','en-instr','en-arrows','r-gate-1']
        for uid in units:
            await pg.evaluate(f"OM.ui.startUnit(OM.curriculum.unit('{uid}'))")
            n = await run_lesson(pg, log)
            scr = await pg.evaluate("document.body.dataset.screen")
            stars = await pg.evaluate(f"(OM.store.state.progress[OM.curriculum.unit('{uid}').area]['{uid}']||{{}}).stars")
            print(f'{uid}: {n} ex, screen={scr}, stars={stars}')
            if uid == units[0]: await pg.screenshot(path='f_result.png')
        # nivells alts
        await pg.evaluate("['read','math','en'].forEach(a => OM.curriculum.worlds[a].units.forEach(u => { if (u.kind==='lesson') OM.adaptive.get(u.concept).level = 5; }))")
        for uid in ['r-g4','r-wordimg','r-dict','m-add','m-tens','m-money','m-mult','m-problems','en-animals','en-food','en-actions']:
            await pg.evaluate(f"OM.ui.startUnit(OM.curriculum.unit('{uid}'))")
            n = await run_lesson(pg, log, drag=False)
            print(f'{uid} L5: {n} ex, screen={await pg.evaluate("document.body.dataset.screen")}')
        st = await pg.evaluate("({h: OM.store.state.history.length, w: OM.store.state.wallet, medals: Object.keys(OM.store.state.medals)})")
        print('state', st)
        await pg.wait_for_timeout(800)
        await ctx.close()
        # Reobrim el navegador amb el mateix perfil: el progrés ha de continuar
        ctx = await p.chromium.launch_persistent_context(PROFILE, **BROWSER, viewport={'width':1512,'height':945})
        pg = ctx.pages[0] if ctx.pages else await ctx.new_page()
        await pg.goto(URL); await pg.wait_for_selector('#go'); await skip_name(pg)
        st2 = await pg.evaluate("({h: OM.store.state.history.length, w: OM.store.state.wallet, src: OM.store.loadInfo.source, sessions: OM.store.state.meta.sessions})")
        print('after reopen', st2)
        print('PERSIST OK' if st2['h']==st['h'] and st2['w']==st['w'] else 'PERSIST FAIL')
        await ctx.close()
        print('LOG', log)
        print('ERRS', errs[:10])
if __name__ == "__main__": asyncio.run(main())
