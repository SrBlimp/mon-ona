"""Món de les emocions (v2.3): surt a I3–2n i no a 3r; les parades es poden jugar resolent-les amb la resposta correcta;
cap text parlat del món fa servir el verb «voler»; captures de l'inici, el mapa, alguns exercicis i Pares → Curs de cada món.
Ús: OM_URL=http://localhost:8001/index.html python3 feel_test.py (app amb config.js buit)."""
import asyncio, os, re
from playwright.async_api import async_playwright
BROWSER = {'executable_path': os.environ['CHROME']} if os.environ.get('CHROME') else {'channel': 'chrome'}
URL = os.environ.get('OM_URL', 'http://localhost:8001/index.html')
fails = []
def check(name, cond, extra=''):
    print(('OK   ' if cond else 'FAIL ') + name, extra)
    if not cond: fails.append(name)

VOLER = re.compile(r"\b(vull|vols|vol|volem|voleu|volen|voler|vulgui|vulguis|volia|voldria|voldries)\b", re.I)

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(**BROWSER)
        pg = await b.new_page(viewport={'width': 1512, 'height': 945})
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(URL); await pg.wait_for_selector('#go, #kid-name')
        await pg.evaluate("OM.store.change(s => { s.profile.name = 'Ona'; s.profile.nameSet = true; s.profile.grade = 'i4'; s.profile.gradeSet = true; }, { now: true }); OM.ui.go('home')")
        await pg.wait_for_selector('.world-card')
        check('I4: el jardí de les emocions surt a l\'inici', await pg.locator('.world-card[data-area="feel"]').count() == 1)
        await pg.wait_for_timeout(300); await pg.screenshot(path='feel_home_1512.png')
        for g, exp in [('i3', True), ('i5', True), ('p1', True), ('p2', True), ('p3', False)]:
            has = await pg.evaluate("(g) => { OM.store.state.profile.grade = g; return OM.curriculum.areas().includes('feel'); }", g)
            check('emocions a ' + g + (' sí' if exp else ' no'), has == exp)
        await pg.evaluate("OM.store.change(s => { s.profile.grade = 'i4'; }, { now: true }); OM.ui.go('world', { area: 'feel' })")
        await pg.wait_for_selector('.node'); await pg.wait_for_timeout(500); await pg.screenshot(path='feel_map.png')
        # Tots els textos parlats de 300 exercicis del món: sense «voler»
        said = await pg.evaluate("""() => { const out = []; const C = OM.curriculum;
          for (const u of C.worlds.feel.units.filter(u => u.kind === 'lesson')) for (let lv = 1; lv <= 5; lv++) for (let k = 0; k < 3; k++) {
            const ex = OM.gen[u.gen]({ unit: u, concept: u.concept, area: 'feel', level: lv, used: new Set() });
            const txt = [].concat(ex.say || [], ex.hint || [], ex.praise || [], ...(ex.options || []).map(o => o.say || []), ...(ex.items || []).map(o => o.say || []));
            txt.forEach(t => out.push(typeof t === 'string' ? t : t.text)); }
          return out; }""")
        bad = [t for t in said if VOLER.search(t or '')]
        check('cap text parlat amb el verb «voler» (' + str(len(said)) + ' textos)', not bad, str(bad[:5]))
        # Jugar una parada de cada tipus resolent amb la resposta correcta (només choice: clic a l'opció bona)
        for uid in ['fe-faces', 'fe-body', 'fe-situation', 'fe-calm', 'fe-safety', 'fe-name']:
            await pg.evaluate("(id) => OM.ui.startUnit(OM.curriculum.unit(id))", uid)
            await pg.wait_for_selector('.opt'); await pg.wait_for_timeout(250)
            if uid in ('fe-situation', 'fe-calm'): await pg.screenshot(path='feel_' + uid + '.png')
            ok = await pg.evaluate("""() => { const ex = OM._dbg && OM._dbg.ex; if (!ex || ex.kind !== 'choice') return null;
              const i = ex.options.findIndex(o => String(o.value) === String(ex.answer)); const btn = document.querySelectorAll('.opt')[i]; btn.click(); document.querySelector('.okfix').click(); return true; }""")
            await pg.wait_for_timeout(300)
            check(uid + ': resposta correcta acceptada', ok and await pg.locator('.opt.right').count() == 1)
        for uid in ['fe-good', 'fe-needs', 'fe-seq']:
            await pg.evaluate("(id) => OM.ui.startUnit(OM.curriculum.unit(id))", uid)
            await pg.wait_for_timeout(600); await pg.screenshot(path='feel_' + uid + '.png')
            check(uid + ': l\'exercici es mostra', await pg.evaluate("!!(OM._dbg && OM._dbg.ex)"))
        # Pares: curs de cada món
        await pg.evaluate("OM.ui.go('parents', { ok: true, tab: 'settings', group: 'all' })"); await pg.wait_for_selector('select[data-agrade]')
        await pg.locator('select[data-agrade="read"]').scroll_into_view_if_needed(); await pg.wait_for_timeout(200)
        await pg.screenshot(path='feel_parents_worlds.png')
        for w, h in [(1180, 820), (820, 1180), (390, 844)]:
            await pg.set_viewport_size({'width': w, 'height': h})
            await pg.evaluate("OM.ui.go('home')"); await pg.wait_for_timeout(400)
            await pg.screenshot(path='feel_home_' + str(w) + '.png')
            check('inici amb 5 mons a ' + str(w) + ' sense desbordament horitzontal', await pg.evaluate("document.documentElement.scrollWidth <= innerWidth + 1"))
        check('sense errors de pàgina', not errs, str(errs))
        await b.close()
    print('FAILS', len(fails), fails)

if __name__ == '__main__':
    asyncio.run(main())
