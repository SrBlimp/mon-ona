import asyncio, os, json
BROWSER = {'executable_path': os.environ['CHROME']} if os.environ.get('CHROME') else {'channel': 'chrome'}
from playwright.async_api import async_playwright
URL = os.environ.get('OM_URL', 'http://localhost:8000/index.html')
JS = r"""(mode) => {
  OM.store.state.settings.enInstr = mode;
  const units = OM.curriculum.worlds.en.units.filter(u => u.kind === 'lesson');
  const res = {};
  for (let L = 1; L <= 5; L++) {
    const langs = new Set();
    units.forEach(u => { OM.adaptive.get(u.concept).level = L; const s = new OM.Session(u); for (let i = 0; i < 10; i++) { const ex = s.next(); s.i = 0;
      const first = ex.say[0]; if (ex.kind !== 'keyfind' && ex.mode !== 'instructions') langs.add(first.lang); } });
    res['L' + L] = [...langs].sort().join('+') + ' | elogi:' + (OM.enLang.english(L) ? 'en' : 'ca');
  }
  return res; }"""
async def skip_name(pg):
    # Primera execució: l'app demana el nom; les proves el donen per fet.
    if await pg.locator('#kid-name').count():
        await pg.evaluate("OM.store.change(s => { s.profile.nameSet = true; s.profile.grade = s.profile.grade || 'i4'; s.profile.gradeSet = true; }, {now: true}); OM.ui.go('start')")
        await pg.wait_for_selector('#go')

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(**BROWSER)
        pg = await b.new_page(viewport={'width':1512,'height':945})
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(URL); await pg.wait_for_selector('#go'); await skip_name(pg)
        print('default setting:', await pg.evaluate("OM.store.state.settings.enInstr"))
        for m in ['auto', 'ca', 'en']:
            print(m, json.dumps(await pg.evaluate(JS, m), ensure_ascii=False))
        # Panell: canviar l'opció i comprovar que es desa i que persisteix
        await pg.keyboard.press('Enter'); await pg.wait_for_selector('.world-card')
        await pg.evaluate("OM.store.change(s => { s.settings.enInstr = 'auto'; })")
        await pg.click('#btn-parents'); await pg.wait_for_selector('#pin-in'); await pg.wait_for_timeout(150)
        await pg.keyboard.type('1234'); await pg.keyboard.press('Enter'); await pg.wait_for_selector('.ptabs')
        await pg.click('.ptab[data-t="settings"]'); await pg.click('[data-sg="all"]'); await pg.wait_for_selector('#s-eninstr')
        await pg.select_option('#s-eninstr', 'en'); await pg.wait_for_timeout(300); await pg.select_option('#s-fumetlang', 'en'); await pg.wait_for_timeout(400)
        print('eninstr disabled when Marrac speaks English:', await pg.is_disabled('#s-eninstr'))
        await pg.locator('#s-fumetlang').scroll_into_view_if_needed(); await pg.screenshot(path='instr_setting.png')
        await pg.reload(); await pg.wait_for_selector('#go'); await skip_name(pg)
        print('after reload:', await pg.evaluate("[OM.store.state.settings.enInstr, OM.store.state.settings.fumetLang]"))
        # Conversa, conte i joc en mode anglès: presentació en anglès
        await pg.evaluate("OM.speech._utter = (t, l) => { (window.__said = window.__said || []).push(l + ':' + t); return Promise.resolve(); }")
        await pg.keyboard.press('Enter'); await pg.wait_for_selector('.world-card')
        for uid in ['en-talk-hello', 'en-story-1', 'en-song-colors', 'en-jump', 'en-arrows']:
            await pg.evaluate("window.__said = []"); await pg.evaluate(f"OM.ui.startUnit(OM.curriculum.unit('{uid}'))"); await pg.wait_for_timeout(900)
            print(uid, (await pg.evaluate("window.__said"))[:2])
        print('errors', errs)
        await b.close()
asyncio.run(main())
