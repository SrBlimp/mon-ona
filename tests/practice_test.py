"""Prova de nivell, pràctica i informe per parades (v2.22), a tots els mons: errors trobats en la revisió del PR #4.
Ús: OM_URL=http://localhost:8001/index.html python3 practice_test.py   (CHROME; captures a SHOTS=...)"""
import asyncio, os
from playwright.async_api import async_playwright
BROWSER = {'executable_path': os.environ['CHROME']} if os.environ.get('CHROME') else {'channel': 'chrome'}
URL = os.environ.get('OM_URL', 'http://localhost:8001/index.html')
SHOTS = os.environ.get('SHOTS')
fails = []
def check(name, ok, extra=''):
    print('OK  ' if ok else 'FAIL', name, '' if ok else extra)
    if not ok: fails.append(name)

SETUP = """() => { OM.speech.say = () => Promise.resolve(true);
  window.T = { reset(g) { OM.store.change((s) => { s.mastery = {}; s.history = []; s.srs = {}; s.settings.startAt = {}; s.settings.disabled = []; s.settings.areaGrade = {};
      Object.keys(s.progress).forEach((a) => { s.progress[a] = {}; }); s.profile.nameSet = s.profile.gradeSet = true; s.profile.grade = g; }); },
    play(area, us) { OM.store.change((s) => { us.forEach((u) => { (s.progress[area] = s.progress[area] || {})[u.id] = { stars: 3, plays: 1, best: 0 }; }); }); } };
  Object.keys(OM.widgets).forEach((k) => { const f = OM.widgets[k]; if (typeof f === 'function' && k[0] !== '_' && k !== 'dragCancel') OM.widgets[k] = function (e, r, c) { if (c && c.answer) window._ctl = c; return f.apply(this, arguments); }; }); }"""

LOGIC = r"""() => { const C = OM.curriculum, P = OM.practice, S = () => OM.store.state, out = { prac: {}, sess: 0 };
  // Pràctica: només parades jugades, a tots els cursos i mons
  for (const g of C.GRADES) for (const a of (T.reset(g), C.areas())) { T.reset(g);
    const ls = C.units(a).filter((u) => u.kind === 'lesson' && (C.worlds[a].path || u.gi === C.gradeIdx(a))).slice(0, 2); if (ls.length < 2) continue; T.play(a, ls);
    for (let k = 0; k < 8; k++) { const s = new P._test.Practice({ id: 'practice', area: a, kind: 'practice', icon: '', concept: '', title: '' }, { kind: 'practice', sources: ls, length: 6 }); out.sess++;
      while (!s.done) { const e = s.next(); if (!e || !OM.widgets[e.kind] || !ls.some((u) => u.id === e.srcUnit)) out.prac[g + ':' + a] = e && e.srcUnit; } } }
  // Canvi de curs: la parada següent és la del curs nou
  T.reset('p1'); P.setFrom('math', 1); const a1 = C.nextUnit('math'); S().profile.grade = 'p2'; const a2 = C.nextUnit('math'); out.grade = [a1.g, a1.id === S().settings.startAt.math, a2.g];
  // Etapa de l'àbac amb la primera parada desactivada (abans i després de triar-la)
  T.reset('p1'); const ids = P.groups('abac')[1].lessons.map((u) => u.id); S().settings.disabled = [ids[0]]; P.setFrom('abac', 1); const d1 = C.nextUnit('abac').id;
  T.reset('p1'); P.setFrom('abac', 1); S().settings.disabled = [ids[0]]; out.dis = [d1 === ids[1], C.nextUnit('abac').id === ids[1]];
  // Tota una etapa desactivada: els números d'etapa no ballen
  T.reset('p1'); S().settings.disabled = P.groups('abac')[1].units.map((u) => u.id); out.stage = P.groups('abac').map((g) => [g.i, g.no]).slice(0, 3).join('|');
  // Un cop al dia
  T.reset('p1'); const c0 = P.canPlace('math'); S().history.push({ t: Date.now(), area: 'math', unit: 'place' }); const c1 = P.canPlace('math'), c2 = P.canPlace('sci'); S().history[0].t -= 864e5; out.day = [c0, c1, c2, P.canPlace('math')];
  // Noms i dades manipulades
  out.names = ['place', 'prac-all', 'prac-hard', 'prac-3', 'm-add10'].map(P.extraName);
  const X = '<img src=x onerror="window.__x=1">', h = { area: 'math', unit: 'm-add10', t: X, n: X, first: X, hints: X, errors: X, dur: X };
  const evil = { progress: { math: { 'm-add10': { plays: X, stars: -4 }, 'm-count5': { plays: 2, stars: 1e9 } } }, history: [h, Object.assign({}, h, { unit: 'prac-' + X, n: 5 })], mastery: { [C.unit('m-add10').concept]: { level: X } }, settings: { startAt: { math: X } } };
  const div = document.createElement('div'); div.innerHTML = P.reports(evil).map(P.reportHtml).join(''); out.evil = [div.querySelectorAll('img').length, div.querySelectorAll('tr').length > 1];
  T.reset('p1'); return out; }"""

async def solve(pg):
    n = 0
    while await pg.evaluate("document.body.dataset.screen") == 'activity' and n < 20:
        i = await pg.evaluate("OM._dbg.sess.i"); await pg.evaluate("_ctl.answer(true, {})"); n += 1
        await pg.wait_for_function("(i) => document.body.dataset.screen !== 'activity' || OM._dbg.sess.i !== i", arg=i, timeout=9000); await pg.wait_for_timeout(100)
    return n

async def ui(b, name, vp, grade, area):
    pg = await b.new_page(viewport=vp); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    await pg.goto(URL); await pg.wait_for_selector('#go, .world-card'); await pg.evaluate(SETUP); await pg.evaluate("(g) => T.reset(g)", grade)
    async def shot(k):
        if SHOTS: os.makedirs(SHOTS, exist_ok=True); await pg.wait_for_timeout(2500); await pg.screenshot(path=os.path.join(SHOTS, f'{name}-{k}.png'))
    await pg.evaluate("(a) => OM.ui.go('world', { area: a })", area); await pg.click('#wplace'); await pg.wait_for_timeout(300)
    n = await solve(pg); check(f'{name}: prova de nivell jugada sencera', n >= 2 and await pg.locator('.placed').count() == 1, str(n))
    await pg.click('.placed [data-k="map"]'); await pg.wait_for_timeout(400); check(f'{name}: del resultat al mapa', await pg.evaluate("document.body.dataset.screen") == 'world')
    await pg.evaluate("(a) => { T.play(a, OM.practice.groups(a)[0].lessons.slice(0, 3)); OM.ui.go('practice', { area: a }); }", area); await pg.wait_for_timeout(200)
    check(f'{name}: pantalla de pràctica sense desbordament', await pg.evaluate("document.documentElement.scrollWidth <= innerWidth")); await shot('practica')
    await pg.click('.prac-b[data-k="g1"]'); await pg.wait_for_timeout(300); n = await solve(pg); check(f'{name}: pràctica de 6 exercicis', n == 6, str(n))
    await pg.click('.rbtns [data-a="map"]'); await pg.wait_for_timeout(700)
    check(f'{name}: de la pràctica al mapa, a la parada que toca', await pg.evaluate("(a) => document.body.dataset.screen === 'world' && document.activeElement.dataset.u === OM.curriculum.nextUnit(a).id", area))
    if name == 'ordinador':
        await pg.evaluate("OM.ui.go('parents', { ok: true, tab: 'history' })"); t = await pg.inner_text('.pbody')
        check('historial: noms llegibles', 'prova de nivell' in t.lower() and 'pràctica: tram 1' in t.lower() and 'prac-' not in t.lower(), t[-300:])
        check('CSV: noms llegibles', await pg.evaluate("(() => { const c = OM.parents.buildCSV(); return c.includes('Pràctica: tram 1') && !c.includes(';prac-1;prac-1;'); })()"))
    check(f'{name}: sense errors de pàgina', not errs, str(errs)); await pg.close()

async def logic(b):
    pg = await b.new_page(viewport={'width': 1180, 'height': 820}); await pg.goto(URL); await pg.wait_for_selector('#go, .world-card'); await pg.evaluate(SETUP)
    r = await pg.evaluate(LOGIC)
    check(f'pràctica: només parades jugades ({r["sess"]} partides)', not r['prac'], str(r['prac']))
    check('canvi de curs després de la prova: toca el curs nou', r['grade'] == ['p1', True, 'p2'], str(r['grade']))
    check('àbac: començar en una etapa amb la primera parada desactivada', r['dis'] == [True, True], str(r['dis']))
    check('àbac: una etapa desactivada no canvia el número de les altres', r['stage'] == '0,1|1,3|2,4', r['stage'])
    check('prova de nivell: un cop al dia per món', r['day'] == [True, False, True, True], str(r['day']))
    check('noms de les sessions fora del camí', r['names'] == ['Prova de nivell', 'Pràctica: tot barrejat', 'Pràctica: el que més costa', 'Pràctica: tram 3', ''], str(r['names']))
    await pg.wait_for_timeout(400); check('informe: dades manipulades del núvol no creen cap element', r['evil'] == [0, True] and not await pg.evaluate("window.__x"), str(r['evil']))

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(**BROWSER)
        await asyncio.gather(logic(b), ui(b, 'ordinador', {'width': 1512, 'height': 945}, 'p1', 'math'), ui(b, 'iphone', {'width': 393, 'height': 852}, 'i4', 'read'), ui(b, 'iphone-girat', {'width': 852, 'height': 393}, 'p3', 'sci'))
        await b.close()
    print('FAILS', len(fails), fails); raise SystemExit(1 if fails else 0)
asyncio.run(main())
