"""Parades noves d'I3 i I5 (v2.5) als mons de les lletres i dels números.
Comprova que:
- surten a la regió del seu curs (I3: m-size m-many m-dice r-vocab r-long r-same; I5: m-ordinal m-before m-days m-measure);
- amb el progrés de l'Ona (I4) no es tanca cap parada, la següent de cada món no canvia i les d'I3 noves són obertes (repàs);
- un infant d'I3 que ha jugat totes les parades d'I3 antigues té com a següent la primera parada nova;
- es poden resoldre tocant la resposta correcta (choice) i el tren dels dies es mostra;
- cap text parlat fa servir el verb «voler»; captures de cada parada nova.
Ús: OM_URL=http://localhost:8001/index.html python3 early_test.py (app amb config.js buit)."""
import asyncio, os, re
from playwright.async_api import async_playwright
BROWSER = {'executable_path': os.environ['CHROME']} if os.environ.get('CHROME') else {'channel': 'chrome'}
URL = os.environ.get('OM_URL', 'http://localhost:8001/index.html')
NEW = {'math': {'i3': ['m-size', 'm-many', 'm-dice'], 'i5': ['m-ordinal', 'm-before', 'm-days', 'm-measure']},
       'read': {'i3': ['r-vocab', 'r-long', 'r-same'], 'i5': []}}
ALL_NEW = [u for a in NEW.values() for l in a.values() for u in l]
VOLER = re.compile(r"\b(vull|vols|vol|volem|voleu|volen|voler|vulgui|vulguis|volia|voldria|voldries)\b", re.I)
PLAYED = {
    'math': 'm-count m-numrec m-match m-compare m-balloons m-gate-1 m-patterns m-shapes m-order m-missing m-add m-jump m-sub m-problems1 m-gate-2 m-space m-maze m-double m-tens m-money m-clock m-gate-3 m-problems m-mult m-jump2 m-count100 m-skip m-numline m-evenodd m-bonds m-gate-4 m-mental'.split(),
    'read': 'r-vowels r-keyboard r-g2 r-initial r-story-1 r-syll r-g3 r-balloons r-build r-gate-1 r-story-2 r-g4 r-read r-missing r-case r-jump r-g5 r-story-3 r-wordimg r-type r-gate-2 r-digraph r-story-4 r-final r-sentence r-story-5 r-dict r-gate-3 r-story-6 r-maze r-story-7 r-story-8 r-syllread r-syljoin r-rhyme'.split(),
}
fails = []
def check(name, cond, extra=''):
    print(('OK   ' if cond else 'FAIL ') + name, extra)
    if not cond: fails.append(name)

INFO = """(NEWIDS) => { const C = OM.curriculum, out = {};
  for (const a of ['math', 'read']) { const all = C.units(a);
    out[a] = { ids: all.map(u => u.id), g: Object.fromEntries(all.map(u => [u.id, u.g])), open: all.filter(u => C.isUnlocked(u)).map(u => u.id),
      openOld: C.units(a).filter(u => !NEWIDS.includes(u.id)).filter(u => C.isUnlocked(u)).map(u => u.id), next: C.nextUnit(a).id }; }
  return out; }"""

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(**BROWSER)
        pg = await b.new_page(viewport={'width': 1512, 'height': 945})
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(URL); await pg.wait_for_selector('#go, #kid-name')
        await pg.evaluate("OM.store.change(s => { s.profile.name = 'Ona'; s.profile.nameSet = true; s.profile.grade = 'i4'; s.profile.gradeSet = true; s.settings.letterCase = 'upper'; }, { now: true })")
        # 1. Curs de cada parada nova
        gs = await pg.evaluate("(ids) => Object.fromEntries(ids.map(id => [id, OM.curriculum.unit(id).g]))", ALL_NEW)
        for a, by in NEW.items():
            for g, ids in by.items():
                for uid in ids: check(uid + ' és de ' + g, gs[uid] == g, gs[uid])
        # 2. Progrés de l'Ona (I4): res tancat, la següent no canvia, I3 noves obertes
        before = await pg.evaluate(INFO, [])
        await pg.evaluate("(P) => OM.store.change(s => { for (const a in P) for (const id of P[a]) s.progress[a][id] = { stars: 2, plays: 1 }; }, { now: true })", PLAYED)
        st = await pg.evaluate(INFO, ALL_NEW)
        # Referència sense les parades noves: mateixa llista filtrada
        ref = await pg.evaluate("""(NEWIDS) => { const C = OM.curriculum, out = {};
          for (const a of ['math', 'read']) { const old = C.units(a).filter(u => !NEWIDS.includes(u.id)); const gi = C.gradeIdx(a);
            out[a] = old.filter((u, i) => i === 0 || u.gi < gi || old[i - 1].gi !== u.gi || C.unitProgress(u).plays > 0 || C.unitProgress(old[i - 1]).plays > 0).map(u => u.id); }
          return out; }""", ALL_NEW)
        for a in ('math', 'read'):
            closed = [u for u in ref[a] if u not in st[a]['open']]
            check(a + ' (Ona, I4): cap parada oberta abans queda tancada', not closed, str(closed))
            check(a + ' (Ona, I4): la següent no és cap parada nova d\'I3', st[a]['next'] not in NEW[a]['i3'], st[a]['next'])
            for uid in NEW[a]['i3']: check(a + ' (Ona, I4): ' + uid + ' oberta per repassar', uid in st[a]['open'])
        # 3. Infant d'I3 que ha acabat les parades d'I3 antigues
        await pg.evaluate("""(NEWIDS) => OM.store.change(s => { s.progress.math = {}; s.progress.read = {}; s.profile.grade = 'i3';
            for (const a of ['math', 'read']) for (const u of OM.curriculum.worlds[a].units) if (u.g === 'i3' && !NEWIDS.includes(u.id)) s.progress[a][u.id] = { stars: 3, plays: 1 }; }, { now: true })""", ALL_NEW)
        st3 = await pg.evaluate(INFO, ALL_NEW)
        for a in ('math', 'read'):
            first = NEW[a]['i3'][0]
            check(a + ' (I3): la següent és ' + first, st3[a]['next'] == first, st3[a]['next'])
            later = await pg.evaluate("(a) => OM.curriculum.worlds[a].units.filter(u => u.added === '2.11').map(u => u.id)", a)
            ids = [u for u in st3[a]['ids'] if u not in later]; news = [ids.index(u) for u in NEW[a]['i3']]  # (v2.11) les parades posteriors van darrere
            check(a + ' (I3): les noves van al final de la regió d\'I3', all(st3[a]['g'][ids[i]] == 'i3' for i in range(max(news) + 1)) and (max(news) + 1 == len(ids) or st3[a]['g'][ids[max(news) + 1]] != 'i3'))
            check(a + ' (I3): ' + NEW[a]['i3'][1] + ' espera la primera nova', NEW[a]['i3'][1] not in st3[a]['open'])
        # 4. I5: surten a la regió d'I5
        await pg.evaluate("OM.store.change(s => { s.profile.grade = 'i5'; }, { now: true })")
        st5 = await pg.evaluate(INFO, ALL_NEW)
        for uid in NEW['math']['i5']: check('I5: ' + uid + ' surt al mapa', uid in st5['math']['ids'])
        # 5. Textos parlats sense «voler» i generació a tots els nivells
        said = await pg.evaluate("""(ids) => { const out = []; const C = OM.curriculum;
          for (const id of ids) { const u = C.unit(id); for (let lv = 1; lv <= 5; lv++) for (let k = 0; k < 6; k++) {
            const ex = OM.gen[u.gen]({ unit: u, concept: u.concept, area: u.area, level: lv, used: new Set() });
            if (!ex || !ex.kind) throw new Error('sense exercici ' + id);
            if (ex.kind === 'choice') { if (!ex.options.some(o => String(o.value) === String(ex.answer))) throw new Error('resposta absent ' + id + ' L' + lv);
              const vals = ex.options.map(o => String(o.value)); if (new Set(vals).size !== vals.length) throw new Error('opcions repetides ' + id + ' L' + lv + ' ' + vals); }
            const txt = [].concat(ex.say || [], ex.hint || [], ex.praise || [], ...(ex.options || []).map(o => o.say || []));
            txt.forEach(t => out.push(typeof t === 'string' ? t : t.text)); } }
          return out; }""", ALL_NEW)
        bad = [t for t in said if VOLER.search(re.sub(r'nú[.,\s]+vol', '', t or ''))]  # «nú... vol» = síl·labes de «núvol»
        check('cap text parlat amb el verb «voler» (' + str(len(said)) + ' textos)', not bad, str(bad[:5]))
        # 6. Jugar-les: clic a la resposta correcta
        await pg.evaluate("OM.ui.go('home')")
        for uid in ALL_NEW:
            await pg.evaluate("(id) => OM.ui.startUnit(OM.curriculum.unit(id))", uid)
            await pg.wait_for_function("OM._dbg && OM._dbg.ex"); await pg.wait_for_timeout(350)
            kind = await pg.evaluate("OM._dbg.ex.kind")
            await pg.screenshot(path='early_' + uid + '.png')
            if kind == 'choice':
                await pg.evaluate("""() => { const ex = OM._dbg.ex; const i = ex.options.findIndex(o => String(o.value) === String(ex.answer)); document.querySelectorAll('.opt')[i].click(); document.querySelector('.okfix').click(); }""")
                await pg.wait_for_timeout(300)
                check(uid + ': resposta correcta acceptada', await pg.locator('.opt.right').count() == 1)
            else:
                check(uid + ': l\'exercici (' + kind + ') es mostra', await pg.locator('.build').count() == 1)
            check(uid + ': sense desbordament horitzontal', await pg.evaluate("document.documentElement.scrollWidth <= innerWidth + 1"))
        await pg.evaluate("OM.ui.go('world', { area: 'math' })"); await pg.wait_for_selector('.node'); await pg.wait_for_timeout(500)
        await pg.screenshot(path='early_map_i5.png')
        check('sense errors de pàgina', not errs, str(errs))
        await b.close()
    print('FAILS', len(fails), fails)

if __name__ == '__main__':
    asyncio.run(main())
