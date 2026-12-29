"""Cursos (v2.2): pantalla obligatòria per triar el curs, mapa per regions de curs, curs per àrea, reptes del curs següent.
Comprova, també amb un progrés com el de l'Ona (parades jugades fins al 6-12-2026), que:
- un infant nou passa per nom → curs → mons; un infant que ja jugava rep la pantalla del curs una sola vegada;
- amb curs I4 surten els mons i les parades d'I3 (repàs) i I4; la següent parada és del curs de l'infant;
- cap parada jugada queda tancada, i canviar de curs (I4 → 2n → I4) no tanca res del que era obert;
- el curs per àrea i «Reptes per a valents» canvien les parades visibles; les portes barregen només lliçons visibles;
- un curs sense contingut encara no dona errors; el curs es desa i es manté en recarregar; Pares → Configuració el canvia.
Ús: OM_URL=http://localhost:8001/index.html python3 grade_test.py (app amb config.js buit).
Opcional: OM_BACKUP=/camí/còpia.json fa servir una còpia exportada real."""
import asyncio, os
from playwright.async_api import async_playwright
BROWSER = {'executable_path': os.environ['CHROME']} if os.environ.get('CHROME') else {'channel': 'chrome'}
URL = os.environ.get('OM_URL', 'http://localhost:8001/index.html')
PLAYED = {
    'math': 'm-count m-numrec m-match m-compare m-balloons m-gate-1 m-patterns m-shapes m-order m-missing m-add m-jump m-sub m-problems1 m-gate-2 m-space m-maze m-double m-tens m-money m-clock m-gate-3 m-problems m-mult m-jump2 m-count100 m-skip m-numline m-evenodd m-bonds m-gate-4 m-mental'.split(),
    'read': 'r-vowels r-keyboard r-g2 r-initial r-story-1 r-syll r-g3 r-balloons r-build r-gate-1 r-story-2 r-g4 r-read r-missing r-case r-jump r-g5 r-story-3 r-wordimg r-type r-gate-2 r-digraph r-story-4 r-final r-sentence r-story-5 r-dict r-gate-3 r-story-6 r-maze r-story-7 r-story-8 r-syllread r-syljoin r-rhyme'.split(),
    'logic': 'lg-colorseq lg-sortcolor lg-odd lg-memory lg-shapeseq lg-sortshape lg-shadow lg-story lg-copy lg-gate-1 lg-diff lg-relate lg-objseq lg-sortanimal lg-maze lg-gone lg-orient'.split(),
    'en': 'en-greetings en-colors en-numbers en-song-colors en-animals en-gate-1 en-food en-story-1 en-body en-talk-hello en-family en-jump en-clothes en-song-count en-emotions en-gate-2 en-house en-objects en-story-2 en-instr en-school en-talk-snack'.split(),
}
fails = []
def check(name, cond, extra=''):
    print(('OK   ' if cond else 'FAIL ') + name, extra)
    if not cond: fails.append(name)

SNAP = """() => { const C = OM.curriculum, out = {};
  for (const a of C.AREAS) { const l = C.units(a);
    out[a] = { ids: l.map(u => u.id), gis: l.map(u => u.gi), open: l.filter(u => C.isUnlocked(u)).map(u => u.id),
      played: l.filter(u => C.unitProgress(u).plays).map(u => u.id), next: (C.nextUnit(a) || {}).id, nextGi: (C.nextUnit(a) || {}).gi }; }
  return { areas: C.areas(), gi: C.GRADES.indexOf(C.grade()), out }; }"""

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(**BROWSER)
        ctx = await b.new_context(viewport={'width': 1512, 'height': 945})
        pg = await ctx.new_page()
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        # 1) Infant nou: nom → curs → mons
        await pg.goto(URL); await pg.wait_for_selector('#kid-name')
        await pg.fill('#kid-name', 'Pol'); await pg.click('.nb-opt[data-g="m"]'); await pg.click('#go')
        await pg.wait_for_selector('.gradepick')
        check('infant nou: després del nom surt la pantalla del curs', True)
        check('el botó de jugar està desactivat fins a triar', await pg.locator('#gp-go').is_disabled())
        check('la pantalla diu que es pot canviar a Pares → Configuració', 'pares → configuració' in (await pg.inner_text('.gradepick')).lower())
        check('el text per a l\'adult porta l\'article («d\'en Pol» / «en Pol»)', 'en pol' in (await pg.inner_text('.gradepick')).lower())
        await pg.evaluate("OM.ui.go('home')"); await pg.wait_for_timeout(150)
        check('sense curs no es pot anar als mons', await pg.evaluate('OM.ui.currentName') == 'grade')
        await pg.click('.gp-opt[data-g="i4"]'); await pg.click('#gp-go'); await pg.wait_for_selector('.world-card')
        st = await pg.evaluate("OM.store.state.profile")
        check('curs desat (i4, gradeSet)', st['grade'] == 'i4' and st['gradeSet'], str(st))
        check('I4: 6 mons a l\'inici (amb les emocions i l\'art i la música)', await pg.locator('.world-card').count() == 6)
        await pg.screenshot(path='grade_home_i4.png')
        await pg.reload(); await pg.wait_for_selector('#go'); await pg.click('#go'); await pg.wait_for_selector('.world-card')
        check('en recarregar no torna a demanar el curs', await pg.evaluate("OM.store.state.profile.grade") == 'i4')

        # 2) Infant que ja jugava (com l'Ona): curs sense triar → pantalla del curs una vegada
        if os.environ.get('OM_BACKUP'):
            txt = open(os.environ['OM_BACKUP']).read()
            await pg.evaluate("async (txt) => { const r = OM.store.storage.parseBackup(txt); await OM.store.replace(r.state, 'importació'); }", txt)
        else:
            await pg.evaluate("""(P) => OM.store.change(s => { s.progress = { en: {}, math: {}, read: {}, logic: {}, feel: {} }; for (const a in P) for (const id of P[a]) s.progress[a][id] = { stars: 2, plays: 1 };
              s.profile.name = 'Ona'; s.profile.gender = 'f'; s.profile.nameSet = true; s.profile.grade = ''; s.profile.gradeSet = false; }, { now: true })""", PLAYED)
        before = await pg.evaluate(SNAP)   # sense curs: totes les parades, ordre de sempre
        await pg.evaluate("OM.ui.go('home')"); await pg.wait_for_timeout(150)
        check('infant actual sense curs: surt la pantalla del curs', await pg.evaluate('OM.ui.currentName') == 'grade')
        await pg.click('.gp-opt[data-g="i4"]'); await pg.click('#gp-go'); await pg.wait_for_selector('.world-card')
        i4 = await pg.evaluate(SNAP)
        check('Ona I4: surten els 6 mons', i4['areas'] == ['read', 'math', 'en', 'logic', 'feel', 'art'], str(i4['areas']))
        for a, info in i4['out'].items():
            if a not in i4['areas']: continue   # mons que no surten a I4 (ciència, gent i llocs)
            check(a + ': només parades d\'I3 i I4', set(info['gis']) <= {0, 1}, str(set(info['gis'])))
            check(a + ': ordenades per curs', info['gis'] == sorted(info['gis']))
            check(a + ': cap parada jugada tancada', set(info['played']) <= set(info['open']))
            check(a + ': les obertes abans (visibles) continuen obertes', not [u for u in before['out'][a]['open'] if u in info['ids'] and u not in info['open']])
            check(a + ': la següent és del curs I4', info['nextGi'] == 1, info['next'])
            print('    ', a, 'següent:', info['next'], '·', len(info['ids']), 'parades,', len(info['open']), 'obertes')
        check('Ona I4: números → la següent és «Sumes fins al 10»', i4['out']['math']['next'] == 'm-add10', i4['out']['math']['next'])
        check('Ona I4: lògica → la següent és «Fem collarets»', i4['out']['logic']['next'] == 'lg-necklace', i4['out']['logic']['next'])
        check('Ona I4: lletres → la següent és «Mira i completa»', i4['out']['read']['next'] == 'r-gap', i4['out']['read']['next'])
        played_all = await pg.evaluate("Object.values(OM.store.state.progress).reduce((t, o) => t + Object.keys(o).length, 0)")
        check('cap progrés perdut (parades jugades desades)', played_all == sum(len(v) for v in PLAYED.values()) or os.environ.get('OM_BACKUP'), str(played_all))

        # 3) Mapa per regions
        await pg.evaluate("OM.ui.go('world', { area: 'math' })"); await pg.wait_for_selector('.node')
        nodes = await pg.locator('.node').count()
        check('mapa de números: una parada per node', nodes == len(i4['out']['math']['ids']), str(nodes))
        terr = await pg.locator('.terr').all_inner_texts()
        check('mapa: regió de repàs I3 i regió del curs I4', len(terr) == 2 and 'Repàs' in terr[0] and 'El teu curs' in terr[1], str(terr))
        await pg.wait_for_timeout(500); await pg.screenshot(path='grade_map_i4.png')

        # 4) Canvi de curs I4 → 2n → I4: res no es tanca
        await pg.evaluate("OM.store.change(s => { s.profile.grade = 'p2'; }, { now: true })")
        p2 = await pg.evaluate(SNAP)
        for a, info in p2['out'].items():
            if a == 'abac': continue   # camí propi, igual per a tots els cursos (v2.18)
            check(a + ' (2n): només parades d\'1r i 2n', set(info['gis']) <= {3, 4}, str(set(info['gis'])))
            check(a + ' (2n): cap parada jugada tancada', set(info['played']) <= set(info['open']))
        await pg.evaluate("OM.store.change(s => { s.profile.grade = 'i4'; }, { now: true })")
        back = await pg.evaluate(SNAP)
        for a in back['out']:
            check(a + ': tornar a I4 deixa les mateixes parades obertes', back['out'][a]['open'] == i4['out'][a]['open'])

        # 5) Curs per àrea i reptes del curs següent
        await pg.evaluate("OM.store.change(s => { s.settings.areaGrade.math = 'i5'; }, { now: true })")
        m5 = await pg.evaluate(SNAP)
        check('curs per àrea: números d\'I5 (I4 + I5)', set(m5['out']['math']['gis']) == {1, 2}, str(set(m5['out']['math']['gis'])))
        check('curs per àrea: la resta continua a I4', m5['out']['read']['ids'] == i4['out']['read']['ids'])
        await pg.evaluate("OM.store.change(s => { delete s.settings.areaGrade.math; s.settings.showNext = true; }, { now: true })")
        nx = await pg.evaluate(SNAP)
        for a, info in nx['out'].items():
            if a not in nx['areas']: continue   # mons que no surten a I4 (ciència, gent i llocs)
            check(a + ': reptes del curs següent (I5) visibles', 2 in info['gis'])
            first5 = info['ids'][info['gis'].index(2)]
            check(a + ': la primera parada d\'I5 és oberta', first5 in info['open'], first5)
            check(a + ': la següent continua sent d\'I4', info['nextGi'] == 1, info['next'])
        await pg.evaluate("OM.store.change(s => { s.settings.showNext = false; }, { now: true })")

        # 6) Portes: barregen només lliçons visibles; sessions generades
        src = await pg.evaluate("""() => { const C = OM.curriculum, out = [];
          for (const a of C.AREAS) for (const u of C.units(a).filter(u => u.kind === 'gate')) { const s = new OM.Session(u); for (let i = 0; i < s.length; i++) s.next();
            out.push({ id: u.id, src: s.sources.map(x => x.id), bad: s.sources.filter(x => !C.units(a).includes(x)).map(x => x.id) }); }
          return out; }""")
        check('portes d\'I3–I4: només lliçons visibles', all(not g['bad'] for g in src), str([g for g in src if g['bad']]))

        # 7) Recomanació i repte del dia: només parades visibles
        rec = await pg.evaluate("OM.adaptive.recommend(6).map(r => [r.area, r.unit.id, r.unit.gi])")
        check('recomanacions: només I3–I4', all(r[2] <= 1 for r in rec), str(rec))
        daily = await pg.evaluate("OM.dailyUnit().sources.map(u => u.gi)")
        check('repte del dia: només I3–I4', daily and max(daily) <= 1, str(daily))

        # 8) 6è (v2.8: ja té mons): l'inici es mostra sense avís de «preparant»
        await pg.evaluate("OM.store.change(s => { s.profile.grade = 'p6'; }, { now: true }); OM.ui.go('home')"); await pg.wait_for_timeout(300)
        check('6è: l\'inici mostra els 8 mons de 6è (amb l\'àbac, v2.18)', await pg.locator('.world-card').count() == 8 and 'preparant' not in await pg.inner_text('#screen'))
        await pg.evaluate("OM.store.change(s => { s.profile.grade = 'p3'; }, { now: true }); OM.ui.go('home')"); await pg.wait_for_timeout(300)
        cards = await pg.evaluate("OM.curriculum.areas()")
        check('3r: surten els mons amb parades de 2n per repassar (no el de les emocions, que acaba a 2n)', cards == ['read', 'math', 'en', 'logic', 'sci', 'soc', 'art', 'abac'], str(cards))

        # 9) Pares → Configuració: canviar el curs
        await pg.evaluate("OM.ui.go('parents', { ok: true, tab: 'settings', group: 'all' })"); await pg.wait_for_selector('#s-grade')
        await pg.select_option('#s-grade', 'i5'); await pg.wait_for_timeout(300)
        check('Pares: el curs es canvia a I5', await pg.evaluate("OM.store.state.profile.grade") == 'i5')
        await pg.select_option('select[data-agrade="math"]', 'p1'); await pg.wait_for_timeout(200)
        check('Pares: curs de números = 1r', await pg.evaluate("OM.store.state.settings.areaGrade.math") == 'p1')
        await pg.select_option('select[data-agrade="math"]', ''); await pg.wait_for_timeout(200)
        check('Pares: curs de números torna al general', 'math' not in await pg.evaluate("OM.store.state.settings.areaGrade"))
        check('Pares (v2.3): un sol desplegable de curs per món, sense ajust', await pg.locator('select[data-off]').count() == 0 and await pg.locator('select[data-agrade]').count() == await pg.evaluate('OM.curriculum.AREAS.filter(a => !OM.curriculum.worlds[a].path).length'))
        check('Pares (v2.3): els ajustos antics es conserven a l\'estat', await pg.evaluate("(() => { OM.store.change(s => { s.settings.areaOffset.math = -1; }, { now: true }); return OM.store.state.settings.areaOffset.math; })()") == -1)
        await pg.screenshot(path='grade_parents.png', full_page=False)

        # 10) Mides de revisió: pantalla del curs
        await pg.evaluate("OM.store.change(s => { s.profile.gradeSet = false; }, { now: true }); OM.ui.go('home')"); await pg.wait_for_selector('.gradepick')
        for w, h in [(1512, 945), (1180, 820), (820, 1180), (390, 844)]:
            await pg.set_viewport_size({'width': w, 'height': h}); await pg.wait_for_timeout(200)
            ok = await pg.evaluate("() => { const b = document.getElementById('gp-go').getBoundingClientRect(); return b.width > 0 && b.bottom <= document.documentElement.scrollHeight; }")
            check('pantalla del curs a ' + str(w) + '×' + str(h), ok)
            await pg.screenshot(path='grade_pick_' + str(w) + '.png')
        check('sense errors de pàgina', not errs, str(errs))
        await b.close()
    print('FAILS', len(fails), fails)

if __name__ == '__main__':
    asyncio.run(main())
