"""Mons nous de la fase 3 (v2.6): 🔬 el laboratori de la natura (sci, I5–2n) i 🗺️ la gent i els llocs (soc, 1r–2n).
Comprova que:
- surten només als cursos que toquen (sci: I5, 1r, 2n; soc: 1r, 2n; cap dels dos a I4, on és l'Ona);
- tots els generadors fan exercicis vàlids als 5 nivells (resposta entre les opcions, opcions sense repetir, caixes i parelles coherents);
- cap text parlat fa servir el verb «voler» i no surten contraccions incorrectes («de el», «a el»);
- es poden jugar a la pantalla (clic a la resposta correcta en els de tipus choice) sense desbordament; captures;
- l'inici amb 8 mons (1r, amb l'art i la música des de la 2.8) cap a les quatre mides de revisió; Pares té un curs per a cada món.
Ús: OM_URL=http://localhost:8001/index.html python3 worlds_test.py (app amb config.js buit)."""
import asyncio, os, re
from playwright.async_api import async_playwright
BROWSER = {'executable_path': os.environ['CHROME']} if os.environ.get('CHROME') else {'channel': 'chrome'}
URL = os.environ.get('OM_URL', 'http://localhost:8001/index.html')
VOLER = re.compile(r"\b(vull|vols|vol|volem|voleu|volen|voler|vulgui|vulguis|volia|voldria|voldries)\b", re.I)
BADCA = re.compile(r"\b(de el|a el|de els|a els)\b", re.I)
fails = []
def check(name, cond, extra=''):
    print(('OK   ' if cond else 'FAIL ') + name, extra)
    if not cond: fails.append(name)

VALIDATE = """(area) => { const out = { texts: [], errs: [], kinds: {} }; const C = OM.curriculum;
  for (const u of C.worlds[area].units.filter(u => u.kind === 'lesson')) for (let lv = 1; lv <= 5; lv++) for (let k = 0; k < 8; k++) {
    let ex; try { ex = OM.gen[u.gen]({ unit: u, concept: u.concept, area, level: lv, used: new Set() }); } catch (e) { out.errs.push(u.id + ' L' + lv + ': ' + e.message); continue; }
    if (!ex || !ex.kind || !ex.say || !ex.say.length) { out.errs.push(u.id + ' L' + lv + ': exercici buit'); continue; }
    out.kinds[ex.kind] = (out.kinds[ex.kind] || 0) + 1;
    if (ex.kind === 'choice') { const vals = ex.options.map(o => String(o.value));
      if (!vals.includes(String(ex.answer))) out.errs.push(u.id + ' L' + lv + ': resposta absent');
      if (new Set(vals).size !== vals.length) out.errs.push(u.id + ' L' + lv + ': opcions repetides ' + vals);
      if (vals.length < 2) out.errs.push(u.id + ' L' + lv + ': poques opcions'); }
    if (ex.kind === 'sort') { const keys = ex.bins.map(b => b.key);
      if (ex.items.length < 2 || ex.items.some(i => !keys.includes(i.bin))) out.errs.push(u.id + ' L' + lv + ': caixes incoherents');
      if (keys.some(k => !ex.items.some(i => i.bin === k))) out.errs.push(u.id + ' L' + lv + ': caixa buida'); }
    if (ex.kind === 'pairs') { if (ex.left.length !== ex.right.length || ex.left.length < 2) out.errs.push(u.id + ' L' + lv + ': parelles'); }
    if (ex.kind === 'build') { if (ex.target.length < 3 || ex.tiles.length < ex.target.length) out.errs.push(u.id + ' L' + lv + ': peces'); }
    const txt = [].concat(ex.say || [], ex.hint || [], ex.praise || [], ...(ex.options || []).map(o => o.say || []), ...(ex.items || []).map(o => o.say || []));
    txt.forEach(t => out.texts.push(typeof t === 'string' ? t : (t && t.text) || ''));
  }
  return out; }"""

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(**BROWSER)
        pg = await b.new_page(viewport={'width': 1512, 'height': 945})
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(URL); await pg.wait_for_selector('#go, #kid-name')
        await pg.evaluate("OM.store.change(s => { s.profile.name = 'Pau'; s.profile.gender = 'm'; s.profile.nameSet = true; s.profile.grade = 'p1'; s.profile.gradeSet = true; }, { now: true })")
        # 1. Cursos
        for g, sci, soc in [('i3', False, False), ('i4', False, False), ('i5', True, False), ('p1', True, True), ('p2', True, True)]:
            a = await pg.evaluate("(g) => { OM.store.state.profile.grade = g; return OM.curriculum.areas(); }", g)
            check(g + ': ciència ' + ('sí' if sci else 'no'), ('sci' in a) == sci, str(a))
            check(g + ': gent i llocs ' + ('sí' if soc else 'no'), ('soc' in a) == soc)
        await pg.evaluate("OM.store.change(s => { s.profile.grade = 'p1'; }, { now: true })")
        # 2. Generadors
        for area in ('sci', 'soc'):
            for lang in ('ca', 'en'):
                await pg.evaluate("(l) => OM.store.change(s => { s.settings.fumetLang = l; }, { now: true })", lang)
                r = await pg.evaluate(VALIDATE, area)
                check(area + ' (' + lang + '): exercicis vàlids ' + str(r['kinds']), not r['errs'], str(r['errs'][:6]))
                if lang == 'ca':
                    bad = [t for t in r['texts'] if VOLER.search(t)]
                    check(area + ': cap text amb «voler» (' + str(len(r['texts'])) + ' textos)', not bad, str(bad[:4]))
                    bad = [t for t in r['texts'] if BADCA.search(t)]
                    check(area + ': sense «de el» ni «a el»', not bad, str(bad[:4]))
        await pg.evaluate("OM.store.change(s => { s.settings.fumetLang = 'ca'; }, { now: true })")
        # 3. Jugar a la pantalla
        await pg.evaluate("OM.ui.go('home')"); await pg.wait_for_selector('.world-card')
        check("1r: 9 mons a l'inici (amb l'àbac, v2.18)", await pg.locator('.world-card').count() == 9, str(await pg.locator('.world-card').count()))
        await pg.wait_for_timeout(300); await pg.screenshot(path='worlds_home_1512.png')
        ids = await pg.evaluate("['sci', 'soc'].flatMap(a => OM.curriculum.worlds[a].units.filter(u => u.kind === 'lesson').map(u => u.id))")
        for uid in ids:
            await pg.evaluate("(id) => OM.ui.startUnit(OM.curriculum.unit(id))", uid)
            await pg.wait_for_function("OM._dbg && OM._dbg.ex"); await pg.wait_for_timeout(300)
            kind = await pg.evaluate("OM._dbg.ex.kind")
            await pg.screenshot(path='worlds_' + uid + '.png')
            if kind == 'choice':
                await pg.evaluate("() => { const ex = OM._dbg.ex; const i = ex.options.findIndex(o => String(o.value) === String(ex.answer)); document.querySelectorAll('.opt')[i].click(); document.querySelector('.okfix').click(); }")
                await pg.wait_for_timeout(250)
                ok = await pg.locator('.opt.right').count() == 1
            else:
                ok = await pg.locator('.act-body').count() == 1
            check(uid + ' (' + kind + '): es mostra i es pot respondre', ok)
            check(uid + ': sense desbordament horitzontal', await pg.evaluate("document.documentElement.scrollWidth <= innerWidth + 1"))
        for area in ('sci', 'soc'):
            await pg.evaluate("(a) => OM.ui.go('world', { area: a })", area); await pg.wait_for_selector('.node'); await pg.wait_for_timeout(500)
            await pg.screenshot(path='worlds_map_' + area + '.png')
            check(area + ': mapa amb parades', await pg.locator('.node').count() >= 9)
        # 4. Pares
        await pg.evaluate("OM.ui.go('parents', { ok: true, tab: 'settings', group: 'all' })"); await pg.wait_for_selector('select[data-agrade]')
        n = await pg.locator('select[data-agrade]').count()
        check('Pares: un curs per a cada món (' + str(n) + ')', n == await pg.evaluate('OM.curriculum.AREAS.filter(a => !OM.curriculum.worlds[a].path).length'))
        await pg.evaluate("OM.ui.go('parents', { ok: true, tab: 'summary' })"); await pg.wait_for_timeout(500)
        check('Pares: el resum es mostra', await pg.locator('.kpis').count() >= 1)
        csv = await pg.evaluate("OM.screens && OM.screens.parents && OM.screens.parents._csv ? OM.screens.parents._csv() : ''")
        for w, h in [(1180, 820), (820, 1180), (390, 844)]:
            await pg.set_viewport_size({'width': w, 'height': h})
            await pg.evaluate("OM.ui.go('home')"); await pg.wait_for_timeout(400)
            await pg.screenshot(path='worlds_home_' + str(w) + '.png')
            check('inici amb 8 mons a ' + str(w) + ' sense desbordament', await pg.evaluate("document.documentElement.scrollWidth <= innerWidth + 1"))
        check('sense errors de pàgina', not errs, str(errs))
        await b.close()
    print('FAILS', len(fails), fails)

if __name__ == '__main__':
    asyncio.run(main())
