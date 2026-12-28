"""Cicle superior (fase 5, v2.8): parades de 5è i 6è a tots els mons i el món de l'art i la música (I3–6è).
Comprova que:
- les parades de 3r i 4t surten a la regió del seu curs i no a cursos anteriors (sense «reptes del curs següent»);
- tots els generadors fan exercicis vàlids als 5 nivells i en les dues llengües d'en Marrac (resposta entre les opcions, opcions sense repetir,
  caixes i parelles coherents, peces suficients, respostes escrites numèriques correctes);
- cap text parlat fa servir el verb «voler» ni contraccions incorrectes («de el», «a el»);
- es poden jugar a la pantalla (clic a la resposta correcta o escriure-la) sense desbordament; captures.
Ús: OM_URL=http://localhost:8001/index.html python3 high_test.py (GRADES=i3,i4 per provar les parades d'art d'infantil) (app amb config.js buit)."""
import asyncio, os, re
from playwright.async_api import async_playwright
BROWSER = {'executable_path': os.environ['CHROME']} if os.environ.get('CHROME') else {'channel': 'chrome'}
URL = os.environ.get('OM_URL', 'http://localhost:8001/index.html')
GRADES = tuple(os.environ.get('GRADES', 'p5,p6').split(','))
VOLER = re.compile(r"\b(vull|vols|vol|volem|voleu|volen|voler|vulgui|vulguis|volia|voldria|voldries)\b", re.I)
BADCA = re.compile(r"\b(de el|a el|de els|a els)\b", re.I)
fails = []
def check(name, cond, extra=''):
    print(('OK   ' if cond else 'FAIL ') + name, extra)
    if not cond: fails.append(name)

VALIDATE = """(G) => { const out = { texts: [], errs: [], kinds: {}, n: 0 }; const C = OM.curriculum;
  for (const a of C.AREAS.filter(a => !window.ONLY || a === window.ONLY)) for (const u of C.worlds[a].units.filter(u => u.kind === 'lesson' && G.includes(u.g))) for (let lv = Math.max(1, u.lvlMin || 1); lv <= 5; lv++) for (let k = 0; k < 10; k++) {
    let ex; try { ex = OM.gen[u.gen]({ unit: u, concept: u.concept, area: a, level: lv, used: new Set() }); } catch (e) { out.errs.push(u.id + ' L' + lv + ': ' + e.message); continue; }
    out.n++;
    if (!ex || !ex.kind || !ex.say || !ex.say.length) { out.errs.push(u.id + ' L' + lv + ': exercici buit'); continue; }
    out.kinds[ex.kind] = (out.kinds[ex.kind] || 0) + 1;
    if (ex.kind === 'choice') { const vals = ex.options.map(o => String(o.value));
      if (!vals.includes(String(ex.answer))) out.errs.push(u.id + ' L' + lv + ': resposta absent ' + ex.answer + ' / ' + vals);
      if (new Set(vals).size !== vals.length) out.errs.push(u.id + ' L' + lv + ': opcions repetides ' + vals);
      const vis = ex.options.map(o => o.html); if (new Set(vis).size !== vis.length) out.errs.push(u.id + ' L' + lv + ': opcions iguals a la vista');
      if (vals.length < 2) out.errs.push(u.id + ' L' + lv + ': poques opcions'); }
    if (ex.kind === 'type') { if (ex.answer == null || String(ex.answer) === '' || (ex.numeric && !/^\\d+$/.test(String(ex.answer)))) out.errs.push(u.id + ' L' + lv + ': resposta escrita ' + ex.answer); }
    if (ex.kind === 'sort') { const keys = ex.bins.map(b => b.key);
      if (ex.items.length < 2 || ex.items.some(i => !keys.includes(i.bin))) out.errs.push(u.id + ' L' + lv + ': caixes incoherents');
      if (keys.some(k => !ex.items.some(i => i.bin === k))) out.errs.push(u.id + ' L' + lv + ': caixa buida'); }
    if (ex.kind === 'pairs') { if (ex.left.length !== ex.right.length || ex.left.length < 2) out.errs.push(u.id + ' L' + lv + ': parelles'); }
    if (ex.kind === 'build') { if (ex.target.length < 2 || ex.tiles.length < ex.target.length) out.errs.push(u.id + ' L' + lv + ': peces'); }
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
        if os.environ.get('ONLY'): await pg.evaluate("(a) => { window.ONLY = a; }", os.environ['ONLY'])
        await pg.evaluate("OM.store.change(s => { s.profile.name = 'Laia'; s.profile.gender = 'f'; s.profile.nameSet = true; s.profile.grade = 'p6'; s.profile.gradeSet = true; }, { now: true })")
        # 1. Cursos
        info = await pg.evaluate("""(G) => { const C = OM.curriculum, out = {};
          for (const g of ['p3', 'p5', 'p6']) { OM.store.state.profile.grade = g; out[g] = {};
            for (const a of C.AREAS) out[g][a] = C.units(a).filter(u => G.includes(u.g)).map(u => u.g); }
          OM.store.state.profile.grade = 'p6'; return out; }""", list(GRADES))
        for g in info: info[g].pop('abac', None)   # camí propi (v2.18): `g` hi fa d'etapa, no de curs, i surt sencer a tots els cursos
        for a, gs in info['p3'].items(): check('3r: ' + a + ' sense parades de 5è–6è', not (set(gs) & {'p5', 'p6'}), str(gs))
        for a, gs in info['p5'].items(): check('5è: ' + a + ' sense parades de 6è', 'p6' not in gs, str(set(gs)))
        new_areas = [a for a, gs in info['p6'].items() if gs]
        wa = await pg.evaluate("() => { const o = {}; for (const g of OM.curriculum.GRADES) { OM.store.state.profile.grade = g; o[g] = OM.curriculum.areas(); } OM.store.state.profile.grade = 'p6'; return o; }")
        for g, ar in wa.items(): check(g + ': món de l\'art i la música', 'art' in ar, str(ar))
        check('6è: mons de 6è', set(wa['p6']) == {'read', 'math', 'en', 'sci', 'soc', 'robot', 'art', 'abac'}, str(wa['p6']))
        check('com a molt 9 mons a cada curs', all(len(v) <= 9 for v in wa.values()), str({k: len(v) for k, v in wa.items()}))
        print('    mons amb parades dels cursos provats:', new_areas)
        # 2. Generadors
        for lang in ('ca', 'en'):
            await pg.evaluate("(l) => OM.store.change(s => { s.settings.fumetLang = l; }, { now: true })", lang)
            r = await pg.evaluate(VALIDATE, list(GRADES))
            check('(' + lang + ') ' + str(r['n']) + ' exercicis vàlids ' + str(r['kinds']), not r['errs'], str(r['errs'][:8]))
            if lang == 'ca':
                bad = [t for t in r['texts'] if VOLER.search(t)]
                check('cap text amb «voler» (' + str(len(r['texts'])) + ' textos)', not bad, str(bad[:4]))
                bad = [t for t in r['texts'] if BADCA.search(t)]
                check('sense «de el» ni «a el»', not bad, str(bad[:4]))
        await pg.evaluate("OM.store.change(s => { s.settings.fumetLang = 'ca'; }, { now: true })")
        # 3. Jugar
        await pg.evaluate("OM.ui.go('home')"); await pg.wait_for_selector('.world-card')
        await pg.screenshot(path='high_home_1512.png')
        ids = await pg.evaluate("(G) => OM.curriculum.AREAS.filter(a => !window.ONLY || a === window.ONLY).flatMap(a => OM.curriculum.worlds[a].units.filter(u => u.kind === 'lesson' && G.includes(u.g)).map(u => u.id))", list(GRADES))
        for uid in ids:
            await pg.evaluate("(id) => OM.ui.startUnit(OM.curriculum.unit(id))", uid)
            await pg.wait_for_function("OM._dbg && OM._dbg.ex"); await pg.wait_for_timeout(300)
            kind = await pg.evaluate("OM._dbg.ex.kind")
            await pg.screenshot(path='high_' + uid + '.png')
            if kind == 'choice':
                await pg.evaluate("() => { const ex = OM._dbg.ex; const i = ex.options.findIndex(o => String(o.value) === String(ex.answer)); document.querySelectorAll('.opt')[i].click(); document.querySelector('.okfix').click(); }")
                await pg.wait_for_timeout(250); ok = await pg.locator('.opt.right').count() == 1
            elif kind == 'type':
                ans = await pg.evaluate("OM._dbg.ex.answer"); await pg.click('.kid-input'); await pg.keyboard.type(str(ans)); await pg.keyboard.press('Enter')
                await pg.wait_for_timeout(400); ok = await pg.evaluate("OM._dbg.sess.i") >= 1 or await pg.locator('.kid-input.right, .right').count() >= 1
            else:
                ok = await pg.locator('.act-body').count() == 1
            check(uid + ' (' + kind + '): es mostra i es pot respondre', ok)
            check(uid + ': sense desbordament horitzontal', await pg.evaluate("document.documentElement.scrollWidth <= innerWidth + 1"))
        for a in new_areas:
            await pg.evaluate("(a) => OM.ui.go('world', { area: a })", a); await pg.wait_for_selector('.node'); await pg.wait_for_timeout(400)
            await pg.screenshot(path='high_map_' + a + '.png')
        await pg.set_viewport_size({'width': 390, 'height': 844})
        for uid in ids[:: max(1, len(ids) // 8)]:
            await pg.evaluate("(id) => OM.ui.startUnit(OM.curriculum.unit(id))", uid); await pg.wait_for_timeout(400)
            check('mòbil: ' + uid + ' sense desbordament', await pg.evaluate("document.documentElement.scrollWidth <= innerWidth + 1"))
        check('sense errors de pàgina', not errs, str(errs))
        await b.close()
    print('FAILS', len(fails), fails)

if __name__ == '__main__':
    asyncio.run(main())
