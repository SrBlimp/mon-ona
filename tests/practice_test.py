"""Prova de nivell (v2.28: a la vista, es perdona un error per tram i proposta de curs), pràctica i informe per parades (v2.22), a tots els mons: errors trobats en la revisió del PR #4.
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
  window.T = { reset(g) { OM.store.change((s) => { s.mastery = {}; s.history = []; s.srs = {}; s.settings.startAt = {}; s.settings.placeTop = {}; s.settings.disabled = []; s.settings.areaGrade = {};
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
  // v2.28: jugar la prova amb els resultats donats (1 = bé, 0 = amb error)
  const prova = (a, sc = P.placeScript(a)) => new P._test.Placement({ id: 'placement', area: a, kind: 'placement', icon: '', concept: '', title: '' }, sc);
  const run = (a, res) => { const s = prova(a); let k = 0, bad = 0;
    while (!s.done) { const e = s.next(); if (!e || !OM.widgets[e.kind]) bad++; s.record(e, { errors: (typeof res === 'function' ? res(k, s) : res[k]) ? 0 : 1, hints: 0 }); k++; } s.finish(); return { k, bad, passed: s.passed, top: !!s.top }; };
  T.reset('p1'); let g = P.groups('math'); const m = (id) => (S().settings.startAt.math || '') === id;
  const r1 = run('math', [0, 1, 1, 0, 0]); out.miss = [r1.k, r1.passed, m(g[1].lessons[0].id)];           // un error al tram 1 (perdonat) i dos al tram 2
  T.reset('p1'); const r2 = run('math', [1, 0, 0]); out.miss2 = [r2.k, r2.passed, m('')];
  // Amb parades jugades: comença al primer tram no acabat i no torna enrere
  T.reset('p1'); T.play('math', g[0].lessons); out.mid = [P.canPlace('math'), P.offerPlace('math'), P.placeScript('math')[0].group]; const r3 = run('math', [0, 0]); out.mid.push(r3.k, m('')); S().history = []; run('math', [1, 1, 0, 0]); out.mid.push(m(g[2].lessons[0].id), C.nextUnit('math').id === g[2].lessons[0].id);
  T.reset('p1'); g.forEach((x) => T.play('math', x.lessons)); out.full = P.canPlace('math');
  // Tot superat, a tots els cursos i mons: es proposa el curs següent (si n'hi ha) i els pares decideixen
  out.top = {}; out.tops = 0;
  for (const gr of C.GRADES) for (const a of (T.reset(gr), C.areas())) { T.reset(gr); if (!P.canPlace(a)) continue; const ng = P.nextGrade(a), r = run(a, () => 1), n = P.groups(a).length; out.tops++;
    const bad = []; if (r.bad) bad.push('ex'); if (r.top !== !!ng || P.promo(a) !== ng) bad.push('promo ' + r.top + ng); if (S().settings.startAt[a] !== P.groups(a)[n - 1].lessons[0].id) bad.push('start'); if (Object.keys(S().progress[a] || {}).length) bad.push('jugat');
    if (ng) { S().history = []; if (P.canPlace(a)) bad.push('repetir'); P.promote(a, true); if (C.gradeOf(a) !== ng || C.nextUnit(a).g !== ng || P.promo(a) || S().profile.grade !== gr) bad.push('passar'); }
    if (bad.length) out.top[gr + ':' + a] = bad.join(); }
  T.reset('p1'); run('math', () => 1); P.promote('math', false); out.no = [P.promo('math'), C.gradeOf('math')]; run('math', () => 1); S().profile.grade = 'p3'; out.moved = P.promo('math');
  T.reset('p1'); run('math', () => 1); P.promote('math', true); S().settings.areaGrade.read = 'i5'; S().settings.areaGrade.sci = 'p4'; C.setGrade(S(), 'p1'); const ag0 = JSON.stringify(S().settings.areaGrade); C.setGrade(S(), 'p2'); out.catch = [ag0, JSON.stringify(S().settings.areaGrade), C.gradeOf('math')];
  // Un món endarrerit que atrapa el curs general el torna a seguir
  T.reset('p2'); S().settings.areaGrade.math = 'p1'; run('math', () => 1); P.promote('math', true); const cb = C.gradeOf('math'); C.setGrade(S(), 'p3'); out.behind = [cb, C.gradeOf('math')];
  // Parada d'inici desactivada: la prova següent no fa tornar enrere. Tornar de curs després d'una altra prova no tanca res.
  const open = (g) => C.available('math').filter((u) => u.g === g).length;
  T.reset('p1'); P.setFrom('math', 3); const w0 = open('p1'); S().settings.disabled = [S().settings.startAt.math]; const f3 = P.fromGroup('math'), s3 = P.placeScript('math')[0].group; run('math', [1, 1, 0, 0]); out.off = [f3 >= 2, s3 === f3, open('p1') >= w0 - 1];
  T.reset('p1'); run('math', () => 1); const b0 = open('p1'); P.promote('math', true); S().history = []; run('math', [1, 1, 0, 0]); const mid = C.unit(S().settings.startAt.math).g; delete S().settings.areaGrade.math; S().history = []; out.back = [mid, open('p1') >= b0, P.canPlace('math')]; S().settings.startAt = {}; out.back.push(P.canPlace('math'), open('p1'));
  // Dos dispositius: cada món per separat, amb base i sense, i respectant el que s'ha tret
  { const mk = (set) => { const s = OM.schema.defaultState(); Object.assign(s.settings, set); return s; }, st = (m) => ['areaGrade', 'startAt', 'placeTop'].map((k) => JSON.stringify(m.settings[k])).join(' ');
    const z = mk({ placeTop: { en: 'p1' }, areaGrade: { read: 'i5' } }), a = mk({ placeTop: { en: 'p1', math: 'p1' }, startAt: { math: 'm1' }, areaGrade: { read: 'i5' } }), b = mk({ placeTop: { sci: 'p1' }, startAt: { sci: 's1' }, areaGrade: { read: 'i5', en: 'p2' } });
    out.merge = [st(OM.merge(z, a, b)), st(OM.merge(z, b, a)).length === st(OM.merge(z, a, b)).length, Object.keys(OM.merge(null, a, b).settings.placeTop).sort().join()]; }
  { const s = OM.schema.defaultState(); s.settings.startAt = 'x'; s.settings.placeTop = [1]; const c = OM.schema.sanitize(s) || s; out.clean = JSON.stringify([c.settings.startAt, c.settings.placeTop]); }
  // Desfer la proposta acceptada no tanca res del que la prova havia obert
  T.reset('p1'); run('math', () => 1); const op = () => C.available('math').filter((u) => u.g === 'p1').length, o0 = op(); P.promote('math', true); const o1 = op(); delete S().settings.areaGrade.math; out.undo = [o0 > 5, o1 >= o0, op() === o0];
  // Una pista també compta com a error, i «Escolta i repeteix» (sense puntuació) no surt mai a la prova
  T.reset('p1'); { const s = prova('math'); let k = 0; while (!s.done) { s.record(s.next(), { errors: 0, hints: 1 }); k++; } out.hint = [k, s.passed]; }
  out.rep = {}; for (const gr of C.GRADES) for (const a of (T.reset(gr), C.areas())) for (const x of P.placeScript(a)) for (let k = 0; k < 12; k++) { const s = prova(a, [x]); if (s.next().kind === 'repeat') out.rep[gr + ':' + x.u.id] = 1; }
  out.offer = ['i5', 'p1', 'p2', 'p6'].map((x) => { T.reset(x); return P.canPlace('abac') + '/' + P.offerPlace('abac'); });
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
    await pg.evaluate("(a) => OM.ui.go('world', { area: a })", area); await pg.wait_for_timeout(1500)
    vis = "(() => { const e = document.querySelector('#wplace'), r = e.getBoundingClientRect(), h = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth && e.contains(h) && r.height >= 44; })()"
    check(f'{name}: la prova de nivell és a la vista en entrar al món', await pg.evaluate(vis) and await pg.locator('#wplace.offer').count() == 1); await shot('mapa')
    said = await pg.evaluate("(a) => { const say = OM.ui.say; let t = ''; OM.ui.say = (x) => { t = JSON.stringify(x); }; OM.ui.go('world', { area: a }); OM.ui.say = say; return t; }", area); check(f'{name}: en Marrac l\'ofereix', 'birret' in said, said)
    await pg.wait_for_timeout(900); await pg.keyboard.press('ArrowDown'); check(f'{name}: la fletxa avall va a la parada següent, no al botó', await pg.evaluate("document.activeElement.classList.contains('node')"))
    got = False   # amb el teclat: des d'alguna de les primeres parades del curs, una fletxa hi arriba
    for d in ('ArrowRight', 'ArrowLeft'):
        for _ in range(6):
            if got: break
            await pg.keyboard.press(d); got = await pg.evaluate("document.activeElement.id === 'wplace'")
    check(f'{name}: s\'hi arriba amb les fletxes', got); await pg.click('#wplace'); await pg.wait_for_timeout(300)
    n = await solve(pg); check(f'{name}: prova de nivell jugada sencera', n >= 2 and await pg.locator('.placed').count() == 1, str(n))
    await pg.click('.placed [data-k="map"]'); await pg.wait_for_timeout(400); check(f'{name}: del resultat al mapa', await pg.evaluate("document.body.dataset.screen") == 'world')
    # Tot superat: ho proposa als pares i ells decideixen
    ng = await pg.evaluate("(a) => OM.practice.nextGrade(a)", area); await pg.evaluate("OM.ui.go('parents', { ok: true, tab: 'summary' })"); await shot('proposta')
    await pg.evaluate("OM.ui.go('parents', { ok: true, tab: 'settings', group: 'all' })"); check(f'{name}: i a Configuració', await pg.locator(f'[data-promo="{area}"]').count() == 1); await pg.evaluate("OM.ui.go('parents', { ok: true, tab: 'summary' })")
    check(f'{name}: proposta de curs al resum dels pares', await pg.locator(f'[data-promo="{area}"]').count() == 1); await pg.click(f'[data-promo="{area}"]')
    check(f'{name}: en acceptar, el món passa al curs següent i la proposta marxa', await pg.evaluate("(a) => OM.curriculum.gradeOf(a)", area) == ng and await pg.locator('[data-promo]').count() == 0 and await pg.evaluate("OM.store.state.profile.grade") == grade)
    await pg.evaluate("(g) => T.reset(g)", grade)
    # Un error es perdona: hi ha un punt més i la prova continua
    await pg.evaluate("(a) => OM.practice.placement(a)", area); await pg.wait_for_timeout(300); d0 = await pg.locator('.progress i').count(); await pg.evaluate("_ctl.answer(false, { silent: true })"); await pg.evaluate("_ctl.answer(true, {})"); await pg.wait_for_function("OM._dbg.sess.i === 2", timeout=9000)
    check(f'{name}: un error afegeix un exercici', await pg.locator('.progress i').count() == d0 + 1, str(d0))
    await pg.evaluate("(g) => T.reset(g)", grade)
    await pg.evaluate("(a) => { T.play(a, OM.practice.groups(a)[0].lessons.slice(0, 3)); OM.ui.go('practice', { area: a }); }", area); await pg.wait_for_timeout(200)
    check(f'{name}: pantalla de pràctica sense desbordament', await pg.evaluate("document.documentElement.scrollWidth <= innerWidth")); await shot('practica')
    await pg.click('.prac-b[data-k="g1"]'); await pg.wait_for_timeout(300); n = await solve(pg); check(f'{name}: pràctica de 6 exercicis', n == 6, str(n))
    await pg.click('.rbtns [data-a="map"]'); await pg.wait_for_timeout(700)
    check(f'{name}: de la pràctica al mapa, a la parada que toca', await pg.evaluate("(a) => document.body.dataset.screen === 'world' && document.activeElement.dataset.u === OM.curriculum.nextUnit(a).id", area))
    if name == 'ordinador':
        # Dues propostes i un doble clic: només es respon la primera. Canviar el curs d'un món refresca la pantalla. En consulta no hi ha botons.
        await pg.evaluate("OM.store.change((s) => { s.settings.areaGrade = {}; s.settings.startAt = {}; s.settings.placeTop = { read: 'p1', math: 'p1' }; }); OM.ui.go('parents', { ok: true, tab: 'summary' })"); await pg.dblclick('[data-promo="read"]')
        check('doble clic: només s\'accepta una proposta', await pg.evaluate("JSON.stringify([OM.store.state.settings.areaGrade, OM.store.state.settings.placeTop])") == '[{"read":"p2"},{"math":"p1"}]')
        await pg.evaluate("OM.store.view(OM.util.clone(OM.store.state), 'x'); OM.ui.go('parents', { ok: true, tab: 'summary' })"); check('consulta: proposta sense botons', await pg.locator('.promo').count() == 1 and await pg.locator('.promo button').count() == 0); await pg.evaluate("OM.store.endView()")
        await pg.evaluate("OM.ui.go('parents', { ok: true, tab: 'settings', group: 'all' })"); await pg.select_option('[data-agrade="math"]', 'i5')
        check('canviar el curs d\'un món treu la proposta que ja no hi toca', await pg.locator('[data-promo]').count() == 0 and await pg.evaluate("document.activeElement.dataset.agrade") == 'math')
        # Un doble clic a «Ara no» tampoc no prem «Tornar tots els mons al principi» (que puja al seu lloc); el selector no es mou i el PIN a mig escriure es conserva
        await pg.evaluate("OM.practice.setFrom('read', 1); OM.store.change((s) => { s.settings.areaGrade = {}; s.settings.placeTop = { math: 'p1' }; }); OM.ui.go('parents', { ok: true, tab: 'settings', group: 'all' })")
        await pg.evaluate("document.querySelector('[data-promono]').click(); document.querySelector('#s-startreset').click()"); check('doble clic a «Ara no»: no torna els mons al principi', await pg.evaluate("[Object.keys(OM.store.state.settings.startAt).length, Object.keys(OM.store.state.settings.placeTop).length]") == [1, 0])
        await pg.evaluate("OM.store.change((s) => { s.settings.placeTop = { math: 'p1' }; }); OM.ui.go('parents', { ok: true, tab: 'settings', group: 'all' })"); await pg.fill('#s-pin', '98'); top = "Math.round(document.querySelector('[data-agrade=math]').getBoundingClientRect().top)"
        await pg.evaluate("document.querySelector('[data-agrade=math]').scrollIntoView({ block: 'center' })"); t0 = await pg.evaluate(top); await pg.select_option('[data-agrade="math"]', 'i5'); t1 = await pg.evaluate(top)
        check('en canviar el curs, el selector no es mou i el PIN hi és', abs(t0 - t1) <= 2 and await pg.input_value('#s-pin') == '98', str((t0, t1))); await pg.evaluate("OM.store.change((s) => { s.settings.startAt = {}; })")
        await pg.evaluate("OM.store.change((s) => { s.settings.areaGrade = { math: 'p2' }; }); OM.ui.go('grade')"); await pg.click('.gp-opt[data-g="p2"]'); await pg.click('#gp-go'); await pg.wait_for_timeout(300)
        check('pantalla del curs: allibera el món atrapat', await pg.evaluate("JSON.stringify(OM.store.state.settings.areaGrade)") == '{}'); await pg.evaluate("OM.store.change((s) => { s.profile.grade = 'p1'; })")
        # Canviar el curs general des de la pantalla: el món avançat que queda atrapat el torna a seguir. Restablir esborra la proposta.
        await pg.evaluate("OM.store.change((s) => { s.settings.areaGrade = { math: 'p2', read: 'i5' }; s.settings.placeTop = { sci: 'p1' }; }); OM.ui.go('parents', { ok: true, tab: 'settings', group: 'all' })"); await pg.select_option('#s-grade', 'p2')
        check('selector del curs: allibera el món atrapat', await pg.evaluate("JSON.stringify(OM.store.state.settings.areaGrade)") == '{"read":"i5"}')
        hist = await pg.evaluate("JSON.stringify(OM.store.state.history)"); await pg.evaluate("OM.ui.go('parents', { ok: true, tab: 'backup' })"); await pg.click('#b-reset'); await pg.fill('#reset-in', 'ESBORRAR'); await pg.click('.modal .btn.danger'); await pg.wait_for_function("OM.store.state.history.length === 0")
        check('restablir esborra la proposta', await pg.evaluate("JSON.stringify(OM.store.state.settings.placeTop)") == '{}'); await pg.evaluate("(h) => OM.store.change((s) => { s.history = JSON.parse(h); })", hist)
        await pg.evaluate("OM.store.change((s) => { s.history.unshift(Object.assign({}, s.history[0], { unit: 'place', kind: 'place' })); })")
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
    check('prova: un error per tram es perdona i al segon s\'acaba', r['miss'] == [5, 1, True] and r['miss2'] == [3, 0, True], str((r['miss'], r['miss2'])))
    check('prova amb parades jugades: comença al tram que toca, sense oferir-la, i només avança', r['mid'] == [True, False, 1, 2, True, True, True], str(r['mid'])); check('amb tot jugat no hi ha prova', not r['full'])
    check(f'tot superat: proposta del curs següent quan n\'hi ha ({r["tops"]} mons i cursos)', r['tops'] > 40 and not r['top'], str(r['top']))
    check('proposta: es pot dir que no, i caduca en canviar de curs', r['no'] == ['', 'p1'] and r['moved'] == '', str((r['no'], r['moved'])))
    check('en pujar de curs, el món avançat torna a seguir el general (i els altres no canvien)', r['catch'] == ['{"math":"p2","read":"i5","sci":"p4"}', '{"read":"i5","sci":"p4"}', 'p2'], str(r['catch']))
    check('un món endarrerit que atrapa el general el torna a seguir', r['behind'] == ['p2', 'p3'], str(r['behind']))
    check('parada d\'inici desactivada: la prova continua des d\'on era', r['off'] == [True] * 3, str(r['off'])); check('tornar de curs després d\'una altra prova no tanca parades ni en torna a fer una; en posar-ho al principi, sí', r['back'] == ['p2', True, False, True, 1], str(r['back']))
    check('dos dispositius: es conserven les proves de cada món', r['merge'] == ['{"read":"i5","en":"p2"} {"math":"m1","sci":"s1"} {"math":"p1","sci":"p1"}', True, 'en,math,sci'], str(r['merge'])); check('valors malmesos: es netegen', r['clean'] == '[{},{}]', r['clean'])
    check('desfer la proposta acceptada no tanca parades', r['undo'] == [True, True, True], str(r['undo'])); check('una pista compta com un error', r['hint'] == [2, 0], str(r['hint'])); check('cap exercici sense puntuació a la prova', not r['rep'], str(r['rep']))
    check('àbac: s\'ofereix a partir de 2n', r['offer'] == ['true/false', 'true/false', 'true/true', 'true/true'], str(r['offer']))
    check('noms de les sessions fora del camí', r['names'] == ['Prova de nivell', 'Pràctica: tot barrejat', 'Pràctica: el que més costa', 'Pràctica: tram 3', ''], str(r['names']))
    await pg.wait_for_timeout(400); check('informe: dades manipulades del núvol no creen cap element', r['evil'] == [0, True] and not await pg.evaluate("window.__x"), str(r['evil']))

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(**BROWSER)
        await asyncio.gather(logic(b), ui(b, 'ordinador', {'width': 1512, 'height': 945}, 'p1', 'math'), ui(b, 'iphone', {'width': 393, 'height': 852}, 'i4', 'read'), ui(b, 'iphone-girat', {'width': 852, 'height': 393}, 'p3', 'sci'))
        await b.close()
    print('FAILS', len(fails), fails); raise SystemExit(1 if fails else 0)
asyncio.run(main())
