"""Món de l'àbac (v2.18): camí propi (surt d'I5 a 6è, i a I3–I4 si els pares ho activen), comença sempre per la primera etapa,
exercicis vàlids als 5 nivells en català i anglès (operacions directes de debò, sense «voler»), cap joc més de dues vegades,
amics del 5 i del 10 amb el truc que toca (v2.19),
totes les parades resoltes a la pantalla movent boles amb clics, arrossegar i teclat, tutor, àbac lliure i mides.
Ús: OM_URL=http://localhost:8001/index.html python3 abac_test.py (app amb config.js buit). Captures: SHOTS=dir."""
import asyncio, os, re, sys
from playwright.async_api import async_playwright
BROWSER = {'executable_path': os.environ['CHROME']} if os.environ.get('CHROME') else {'channel': 'chrome'}
URL = os.environ.get('OM_URL', 'http://localhost:8001/index.html')
SHOTS = os.environ.get('SHOTS')
VOLER = re.compile(r"\b(vull|vols|vol|volem|voleu|volen|voler|vulgui|vulguis|volia|voldria|voldries)\b", re.I)
fails = []
def check(name, cond, extra=''):
    print(('OK   ' if cond else 'FAIL ') + name, extra if not cond else '')
    if not cond: fails.append(name)

SWEEP = r"""() => { const C = OM.curriculum, out = { n: 0, errs: [], texts: [], sigs: {} };
  const val = h => { const s = document.createElement('div'); s.innerHTML = h; const a = s.querySelector('svg.abacus'); if (!a) return null; const d = Array(+a.dataset.cols).fill(0);
    a.querySelectorAll('.ab-bead.on').forEach(b => d[+b.dataset.c] += b.dataset.b === '-1' ? 5 : 1); return +d.join(''); };
  for (const u of C.worlds.abac.units) for (let L = 1; L <= 5; L++) for (let r = 0; r < 12; r++) {
    if (u.concept) OM.adaptive.get(u.concept).level = L;
    const s = new OM.Session(u), seen = {};
    while (!s.done) { const ex = s.next(), tag = u.id + ' L' + L + ' ' + (ex.variant || ex.kind), bad = m => out.errs.push(tag + ': ' + m); out.n++;
      const k = OM.variety.sig(ex); seen[k] = (seen[k] || 0) + 1; out.sigs[k] = (out.sigs[k] || 0) + 1;
      if (s.i === 1 && u.kind === 'lesson' && ex.mode !== 'tutor') bad('el primer no és el tutor');
      if ((s.i > 1 || u.kind === 'gate') && ex.mode === 'tutor') bad('tutor fora de lloc');
      if (ex.options) { const v = ex.options.map(o => String(o.value)), h = ex.options.map(o => o.html); if (!v.includes(String(ex.answer))) bad('resposta absent'); if (new Set(v).size !== v.length || new Set(h).size !== h.length) bad('opcions repetides ' + v); }
      if (ex.variant === 'ab-rule') { const p = v => String(v).split('_').map(Number), sm = v => p(v).reduce((a, b) => a + b, 0), w = sm(ex.answer);
        if (ex.options.length < 3 || ex.options.some(o => (sm(o.value) === w) !== (o.value === ex.answer))) bad('trucs ' + ex.options.map(o => o.value)); if (ex.options.some(o => p(o.value).length !== p(ex.answer).length)) bad('la resposta es veu pel nombre de moviments'); }
      if (ex.variant === 'ab-find') ex.options.forEach(o => { if (val(o.html) !== +o.value) bad('dibuix ' + val(o.html) + ' ≠ ' + o.value); });
      if (ex.variant === 'ab-err') ex.options.forEach(o => { const t = +o.html.match(/class="num">(\d+)/)[1]; if ((val(o.html) !== t) !== (o.value === ex.answer)) bad('equivocat mal marcat'); });
      if (ex.kind === 'abacus') { const m = 10 ** ex.cols; if (!(ex.answer >= 0 && ex.answer < m && ex.start >= 0 && ex.start < m)) bad('fora de rang'); if (ex.mode !== 'flash' && ex.start === ex.answer) bad('ja està fet'); }
      if (ex.kind === 'choice' && !ex.variant && ex.prompt.html.includes('svg') && !ex.prompt.html.includes('abcalc') && val(ex.prompt.html) !== ex.answer) bad('read ' + val(ex.prompt.html) + ' ≠ ' + ex.answer);
      [].concat(ex.say || [], ex.hint || [], ex.praise || [], ex.turn || [], ...(ex.steps || []).map(x => x.say), ...(ex.options || []).map(o => o.say || [])).forEach(t => out.texts.push(t.text)); }
    Object.entries(seen).forEach(([k, n]) => { if (n > 2) out.errs.push(u.id + ' L' + L + ': ' + k + ' surt ' + n + ' cops'); }); }
  const T = OM.gen.abac._test;
  for (const id of ['ab-add', 'ab-sub', 'ab-chain', 'ab-two']) for (let L = 1; L <= 5; L++) for (let r = 0; r < 200; r++) { const o = T.makeOp(id, L); let v = o.a;
    for (const [s, b] of o.ops) { const f = s === '+' ? T.canAdd : T.canSub; if (!f(v % 10, b % 10) || !f(Math.floor(v / 10), Math.floor(b / 10))) out.errs.push(id + ' no és directa: ' + JSON.stringify(o)); v += s === '+' ? b : -b; } }
  // v2.19: cada parada dels amics fa servir de debò el seu truc, i els moviments de cada truc sumen el que toca.
  for (const s of ['+', '-']) for (let d = 0; d <= 9; d++) for (let b = 1; b <= 9; b++) { const t = T.tech(d, b, s); if (t.parts.reduce((x, y) => x + y, 0) !== (s === '+' ? b : -b)) out.errs.push('truc mal sumat: ' + d + s + b); if ((t.t === 'direct') !== (s === '+' ? T.canAdd(d, b) : T.canSub(d, b))) out.errs.push('truc mal classificat: ' + d + s + b); }
  const want = { 'ab-f5add': 'f5', 'ab-f5sub': 'f5', 'ab-f10add': 'f10', 'ab-f10sub': 'f10', 'ab-combo': 'both' };
  for (const id in want) for (let L = 1; L <= 5; L++) for (let r = 0; r < 200; r++) { const o = T.makeOp(id, L), [s, b] = o.ops[0], k = [...T.kinds(o.a, b, s)].filter(x => x !== 'direct').join(), v = T.total(o);
    if (k !== want[id] || v < 0 || v >= 10 ** T.CFG[id].cols(L)) out.errs.push(id + ' L' + L + ' no és ' + want[id] + ': ' + JSON.stringify(o) + ' ' + k); }
  for (const id of ['ab-big2', 'ab-big3', 'ab-long', 'ab-mind1', 'ab-mind2', 'ab-mul', 'ab-mul2', 'ab-div']) for (let L = 1; L <= 5; L++) for (let r = 0; r < 200; r++) { const o = T.makeOp(id, L); let v = o.a, ok = Number.isInteger(T.total(o));
    for (const [s, b] of o.ops) { v = T.total({ a: v, ops: [[s, b]] }); if (v < 0 || v >= 10 ** T.CFG[id].cols(L)) ok = false; } if (!ok) out.errs.push(id + ' L' + L + ' fora de rang: ' + JSON.stringify(o)); }
  // v2.20: decimals (valors ×10, una xifra decimal) dins de l'àbac, i les opcions amb coma (o punt en anglès).
  for (let L = 1; L <= 5; L++) for (let r = 0; r < 200; r++) { const o = T.makeOp('ab-decop', L), v = T.total(o); if (!(v > 0 && v < 10 ** T.CFG['ab-decop'].cols(L) && o.a < 10 ** T.CFG['ab-decop'].cols(L))) out.errs.push('ab-decop L' + L + ' fora de rang: ' + JSON.stringify(o)); }
  return out; }"""

BEADS = r"""(ans) => { const s = document.querySelector('.abacus.live'), n = +s.dataset.cols, w = String(ans).padStart(n, '0').split('').map(Number), out = [];
  w.forEach((t, c) => { const on = [...s.querySelectorAll('.ab-bead.on[data-c="' + c + '"]')].map(b => +b.dataset.b), h = on.includes(-1), e = on.filter(b => b >= 0).length;
    if (h !== t >= 5) out.push([c, -1]); if (t % 5 > e) out.push([c, t % 5 - 1]); if (t % 5 < e) out.push([c, t % 5]); }); return out; }"""

async def pos(pg, c, b):
    r = await pg.locator(f'.abacus.live .ab-bead[data-c="{c}"][data-b="{b}"]').bounding_box()
    return r['x'] + r['width'] / 2, r['y'] + r['height'] / 2

async def play_beads(pg, ans):
    for c, b in await pg.evaluate(BEADS, ans):
        x, y = await pos(pg, c, b); await pg.mouse.click(x, y); await pg.wait_for_timeout(200)

async def solve_one(pg, wrong=False):
    """Resol (o falla un cop) l'exercici actual d'una sessió de l'àbac; retorna False si ja som fora de l'activitat."""
    await pg.wait_for_function("document.body.dataset.screen !== 'activity' || (OM._dbg && !document.querySelector('.abbox.right') && !document.querySelector('.opt.right'))", timeout=12000)
    if await pg.evaluate("document.body.dataset.screen") != 'activity': return False
    await pg.wait_for_timeout(250)
    d = await pg.evaluate("({ i: OM._dbg.sess.i, k: OM._dbg.ex.kind, m: OM._dbg.ex.mode || '', a: OM._dbg.ex.answer })")
    if d['k'] == 'abacus':
        if d['m'] == 'flash' and await pg.locator('.ab-hide').count(): await pg.click('.ab-hide'); await pg.wait_for_timeout(300)
        if not wrong: await play_beads(pg, d['a'])
        await pg.click('.ab-btns .ok')
    else:
        await pg.evaluate("""(wrong) => { const { ex, w } = OM._dbg, ok = (o) => String(o.value) === String(ex.answer), pick = (list) => list[ex.options.findIndex((o) => ok(o) !== wrong)].click();
          if (ex.kind === 'choice') pick(document.querySelectorAll('.act-body .opt')); else if (ex.kind === 'qpop') pick(document.querySelectorAll('.qbub'));
          else if (ex.kind === 'gap') { (wrong ? ['0'] : ex.gaps.join('').split('')).forEach(k => w.key({ key: k })); w.key({ key: 'Enter' }); } else document.querySelector('.qmi[data-i="0"]').click(); const b = document.querySelector('.okfix'); if (b) b.click(); }""", wrong)
    if wrong: await pg.wait_for_timeout(500)
    else:
        try: await pg.wait_for_function("(p) => document.body.dataset.screen !== 'activity' || OM._dbg.sess.i !== p || document.querySelector('.progress i:nth-child(' + p + ').star, .progress i:nth-child(' + p + ').ok')", arg=d['i'], timeout=6000)
        except Exception: check('exercici resolt', False, str(d)); return False
        await pg.wait_for_function("(p) => document.body.dataset.screen !== 'activity' || OM._dbg.sess.i !== p", arg=d['i'], timeout=12000)
    return True

async def shot(pg, name):
    if SHOTS: os.makedirs(SHOTS, exist_ok=True); await pg.wait_for_timeout(350); await pg.screenshot(path=os.path.join(SHOTS, name + '.png'))

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(**BROWSER)
        pg = await b.new_page(viewport={'width': 1512, 'height': 945}, device_scale_factor=2 if SHOTS else 1)
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(URL); await pg.wait_for_selector('#go, #kid-name'); await pg.wait_for_timeout(4000)
        await pg.evaluate("OM.store.change(s => { s.profile.name = 'Pau'; s.profile.gender = 'm'; s.profile.nameSet = true; s.profile.grade = 'p1'; s.profile.gradeSet = true; }, { now: true }); OM.speech.say = () => Promise.resolve(true)")
        # 1. Cursos i camí propi
        for g, exp in [('i3', False), ('i4', False), ('i5', True), ('p1', True), ('p4', True), ('p6', True)]:
            r = await pg.evaluate("(g) => { OM.store.state.profile.grade = g; const u = OM.curriculum.units('abac'); return [OM.curriculum.areas().includes('abac'), u.length, OM.curriculum.available('abac').map(x => x.id), OM.curriculum.nextUnit('abac').id]; }", g)
            check(f'{g}: ' + ('surt' if exp else 'no surt'), r[0] == exp)
            check(f'{g}: 37 parades, només la primera oberta', r[1:] == [37, ['ab-zero'], 'ab-zero'], str(r))
        check('I4 amb l\'opció dels pares: surt', await pg.evaluate("(() => { OM.store.state.profile.grade = 'i4'; OM.store.state.settings.showAbac = true; const r = OM.curriculum.areas().includes('abac'); OM.store.state.settings.showAbac = false; OM.store.state.profile.grade = 'p1'; return r; })()"))
        check('el repte del dia no hi posa lliçons no fetes', await pg.evaluate("Array.from({ length: 30 }, () => OM.dailyUnit().sources).flat().every(u => u.area !== 'abac')"))
        # 2. Exercicis
        for lang in ('ca', 'en'):
            await pg.evaluate("(l) => OM.store.change(s => { s.settings.fumetLang = l; }, { now: true })", lang)
            r = await pg.evaluate(SWEEP)
            check(f'{r["n"]} exercicis vàlids ({lang}) {r["sigs"]}', not r['errs'], str(len(r['errs'])) + ' ' + str(r['errs'][:6])); print('     ', r['sigs'])
            if lang == 'ca': check('sense «voler»', not [t for t in r['texts'] if VOLER.search(t)])
        await pg.evaluate("OM.store.change(s => { s.settings.fumetLang = 'ca'; s.mastery = {}; }, { now: true })")
        # 3. Pantalles
        await pg.evaluate("OM.ui.go('home')"); await pg.wait_for_selector('.world-card'); check("1r: 9 mons a l'inici", await pg.locator('.world-card').count() == 9); await shot(pg, 'inici-1r')
        await pg.evaluate("OM.ui.go('world', { area: 'abac' })"); await pg.wait_for_selector('.node'); await pg.wait_for_timeout(700); await pg.evaluate('window.scrollTo(0, 0)'); await shot(pg, 'mapa')
        # 3b. v2.22: prova de nivell i camí que comença més endavant (sense marcar res com a jugat)
        check('mapa nou: botons de practicar i de prova de nivell', await pg.locator('#wprac').count() == 1 and await pg.locator('#wplace').count() == 1)
        await pg.click('#wprac'); await pg.wait_for_selector('.prac-b')
        check('pràctica sense res jugat: tot tancat', await pg.locator('.prac-b:not([disabled])').count() == 0 and await pg.locator('.prac-b').count() == 7); await shot(pg, 'practica-buida')
        state = "(() => { const C = OM.curriculum, s = OM.store.state; return { from: (s.settings.startAt || {}).abac || '', open: C.available('abac').map(u => u.id), next: C.nextUnit('abac').id, played: Object.keys(s.progress.abac), hist: s.history.filter(h => h.area === 'abac').map(h => h.unit) }; })()"
        await pg.evaluate("OM.ui.go('world', { area: 'abac' })"); await pg.click('#wplace')
        n = 0
        while await solve_one(pg): n += 1
        await pg.wait_for_selector('.placed'); r = await pg.evaluate(state)
        check('prova de nivell tota bé: 12 exercicis i comença a l\'etapa 7', n == 12 and r['from'] == 'ab-mul' and r['next'] == 'ab-mul' and r['open'][-1] == 'ab-mul' and len(r['open']) == 32, str((n, r)))
        check('prova de nivell: res marcat com a jugat i queda a l\'historial', r['played'] == [] and r['hist'] == ['place'], str(r))
        check('prova de nivell: pantalla final', 'etapa 7' in (await pg.inner_text('.placed')).lower() and 'multipliquem a trossos' in (await pg.inner_text('.placed .rbtns')).lower()); await shot(pg, 'prova-nivell-final')
        await pg.evaluate("OM.practice.setFrom('abac', 0); OM.store.change(s => { s.mastery = {}; }, { now: true }); OM.practice.placement('abac')")
        await solve_one(pg); await solve_one(pg); await shot(pg, 'prova-nivell'); await solve_one(pg, True); await solve_one(pg); await solve_one(pg, True); await solve_one(pg)
        await pg.wait_for_selector('.placed'); r = await pg.evaluate(state)
        check('prova de nivell amb dos errors a l\'etapa 2: s\'acaba i comença a l\'etapa 2', r['from'] == 'ab-add' and r['next'] == 'ab-add' and r['open'][-1] == 'ab-add' and len(r['open']) == 8, str(r))
        await pg.evaluate("OM.practice.setFrom('abac', 0); OM.practice.placement('abac')"); await solve_one(pg, True); await solve_one(pg); await solve_one(pg, True); await solve_one(pg)
        await pg.wait_for_selector('.placed'); r = await pg.evaluate(state)
        check('prova de nivell fallada al principi: res canvia', r['from'] == '' and r['open'] == ['ab-zero'] and 'principi' in (await pg.inner_text('.placed')).lower(), str(r))
        await pg.evaluate("OM.ui.go('parents', { ok: true, tab: 'settings', group: 'all' })"); await pg.select_option('#s-abfrom', '3')
        r = await pg.evaluate(state); check('pares: el camí comença a l\'etapa 4', r['from'] == 'ab-f10' and r['next'] == 'ab-f10', str(r))
        await pg.select_option('#s-abfrom', '0'); r = await pg.evaluate(state); check('pares: torna al principi', r['from'] == '' and r['open'] == ['ab-zero'], str(r))
        await pg.evaluate("OM.store.change(s => { s.mastery = {}; s.history = []; }, { now: true })")
        r = await pg.evaluate("""(() => { const P = OM.practice, C = OM.curriculum, out = {};
          for (const area of C.areas().filter(a => a !== 'abac')) {
            const gs = P.groups(area), reg = C.units(area).filter(u => u.gi === C.gradeIdx(area)), o = { n: gs.length, can: P.canPlace(area), cover: gs.reduce((a, g) => a + g.units.length, 0) === reg.length };
            if (o.can) {
              const script = P.placeScript(area), first = gs[0].lessons.slice(-2).length;
              const s = new P._test.Placement({ id: 'placement', area, kind: 'placement', icon: '', concept: '', title: '' }, script); let k = 0, bad = 0;
              while (!s.done) { const ex = s.next(); if (!ex || !ex.kind || !OM.widgets[ex.kind]) bad++; s.record(ex, { errors: k >= first ? 1 : 0, hints: 0 }); k++; }
              s.finish(); const list = C.units(area), from = C.startIdx(area, list);
              Object.assign(o, { asked: k === first + 2, bad, start: OM.store.state.settings.startAt[area] === gs[1].lessons[0].id, open: list.every((u, i) => C.isUnlocked(u) === (u.gi < C.gradeIdx(area) || i <= from)), next: C.nextUnit(area).id === gs[1].lessons[0].id,
                played: reg.some(u => C.unitProgress(u).plays), hist: OM.store.state.history.filter(h => h.area === area).map(h => h.unit).join() });
              P.setFrom(area, 0); o.reset = !(area in OM.store.state.settings.startAt) && C.nextUnit(area).id === reg[0].id;
            }
            out[area] = o;
          }
          OM.store.change(s => { s.mastery = {}; s.history = []; s.srs = {}; }, { now: true }); return out; })()""")
        for a, o in r.items():
            check(f'{a}: trams del curs ({o["n"]}) que cobreixen totes les parades', o['n'] >= 1 and o['cover'], str(o))
            if o['can']: check(f'{a}: prova de nivell amb dos errors al segon tram: s\'acaba, exercicis vàlids, comença al tram 2, res jugat, i es pot desfer',
                               o['asked'] and not o['bad'] and o['start'] and o['open'] and o['next'] and not o['played'] and o['hist'] == 'place' and o['reset'], str(o))
        check('prova de nivell disponible a la majoria de mons de 1r', sum(1 for o in r.values() if o['can']) >= 5, str({a: o['can'] for a, o in r.items()}))
        # 4. Jugar-ho tot
        shots = set()
        for uid in await pg.evaluate("OM.curriculum.worlds.abac.units.map(u => u.id)"):
            check(uid + ': oberta quan toca', await pg.evaluate("(id) => OM.curriculum.isUnlocked(OM.curriculum.unit(id))", uid))
            await pg.evaluate("(id) => { OM._dbg = null; OM.ui.startUnit(OM.curriculum.unit(id)); }", uid)
            n, prev = 0, None
            while n < 12:
                await pg.wait_for_function("(p) => document.body.dataset.screen === 'result' || (OM._dbg && OM._dbg.sess.i !== p)", arg=prev, timeout=12000)
                if await pg.evaluate("document.body.dataset.screen") == 'result': break
                d = await pg.evaluate("({ i: OM._dbg.sess.i, k: OM._dbg.ex.kind, m: OM._dbg.ex.mode || '', v: OM.variety.sig(OM._dbg.ex), a: OM._dbg.ex.answer })"); prev = d['i']; n += 1
                key = d['v'] + ('-op' if uid in ('ab-add', 'ab-two') else '')
                if d['k'] == 'abacus':
                    if d['m'] == 'tutor':
                        if uid in ('ab-five', 'ab-two'): await pg.wait_for_timeout(3300); await shot(pg, 'tutor-' + uid)
                        await pg.click('.ab-skip'); await pg.wait_for_timeout(600)   # l'àbac torna a l'inici
                    if d['m'] == 'flash' and await pg.locator('.ab-hide').count(): await pg.click('.ab-hide'); await pg.wait_for_timeout(300)   # que acabin de moure's les boles
                    if key not in shots: shots.add(key); await shot(pg, 'joc-' + key)
                    await play_beads(pg, d['a']); await pg.click('.ab-btns .ok')
                    if not await pg.locator('.abbox.right').count(): check(f'{uid} {d["v"]}: resolt movent boles', False, str(d))
                else:
                    if key not in shots: shots.add(key); await shot(pg, 'joc-' + key)
                    await pg.evaluate("""() => { const { ex, w } = OM._dbg; if (ex.kind === 'choice') document.querySelectorAll('.act-body .opt')[ex.options.findIndex(o => String(o.value) === String(ex.answer))].click();
                      else if (ex.kind === 'gap') { ex.gaps.join('').split('').forEach(k => w.key({ key: k })); w.key({ key: 'Enter' }); }
                      else { const c = document.querySelectorAll('.qbub'); if (ex.kind === 'qpop') c[ex.options.findIndex(o => String(o.value) === String(ex.answer))].click(); else { const it = document.querySelector('.qmi[data-i="0"]'); it.click(); } }
                      const b = document.querySelector('.okfix'); if (b) b.click(); }""")
                    try: await pg.wait_for_function("(p) => document.body.dataset.screen === 'result' || OM._dbg.sess.i !== p || document.querySelector('.progress i:nth-child(' + p + ').star')", arg=prev, timeout=4000)
                    except Exception: check(f'{uid} {d["v"]}: resolt', False, str(d)); break
            check(f'{uid}: partida acabada ({n} exercicis) amb 3 estrelles', await pg.evaluate("(id) => document.body.dataset.screen === 'result' && OM.store.state.progress.abac[id].stars === 3", uid))
        check('medalla de l\'àbac', await pg.evaluate("!!OM.store.state.medals.abac5"))
        # 4b. v2.22: pràctica per etapes i informe
        await pg.evaluate("OM.ui.go('world', { area: 'abac' })"); await pg.wait_for_selector('#wprac')
        check('amb tot jugat, ja no hi ha prova de nivell', await pg.locator('#wplace').count() == 0)
        await pg.click('#wprac'); await pg.wait_for_selector('.prac-b')
        check('pràctica: 7 etapes i «tot barrejat»', await pg.locator('.prac-b:not([disabled])').count() == 8); await shot(pg, 'practica')
        await pg.click('.prac-b[data-k="g3"]'); n, src, tut = 0, set(), False
        while True:
            d = await pg.evaluate("document.body.dataset.screen === 'activity' && OM._dbg ? { u: OM._dbg.ex.srcUnit, m: OM._dbg.ex.mode } : null")
            if d: src.add(d['u']); tut = tut or d['m'] == 'tutor'
            if not await solve_one(pg): break
            n += 1
        r = await pg.evaluate("(() => { const s = OM.store.state; return [document.body.dataset.screen, s.history[s.history.length - 1].unit, 'practice' in s.progress.abac, Object.keys(s.progress.abac).length]; })()")
        check('pràctica de l\'etapa 3: 6 exercicis dels amics del 5, sense tutor', n == 6 and src <= {'ab-f5', 'ab-f5add', 'ab-f5sub'} and not tut, str((n, src, tut)))
        check('pràctica: queda a l\'historial i no toca el progrés del camí', r == ['result', 'prac-3', False, 37], str(r))
        await pg.click('.rbtns [data-a="again"]'); await pg.wait_for_function("document.body.dataset.screen === 'activity' && OM._dbg && OM._dbg.sess.pk === 'g3'")
        check('pràctica: «una altra vegada» torna a practicar', True)
        r = await pg.evaluate("(() => { const r = OM.practice.report(OM.store.state, 'abac'); return [r.rows.length, r.total.stops, OM.practice.reports(OM.store.state).map(x => x.area), r.rows.filter(x => x.kind === 'extra').map(x => x.id), r.rows[0].n > 0 && r.rows[0].first <= r.rows[0].n, OM.practice.csv([{ who: 'Pau', reps: [r] }]).split('\\n').length]; })()")
        check('informe: 37 parades, la pràctica a part, només mons amb activitat i CSV', r == [38, 37, ['abac'], ['prac-3'], True, 39], str(r))
        await pg.evaluate("OM.ui.go('parents', { ok: true, tab: 'stops' })"); await pg.wait_for_selector('.rep'); await shot(pg, 'informe-pares')
        check('pares: pestanya de l\'àbac amb les 7 etapes', await pg.locator('.rep .rep-g').count() == 8)
        check('minuts i CSV amb l\'àbac', 'minuts_abac' in await pg.evaluate("OM.parents.buildCSV()"))
        # 5. Àbac lliure: clic, arrossegar, teclat
        await pg.evaluate("OM.ui.go('world', { area: 'abac' })"); await pg.click('#abfree'); await pg.wait_for_selector('.abfree')
        val = lambda: pg.evaluate("document.querySelector('.abfree-n').textContent")
        x, y = await pos(pg, 4, 2); await pg.mouse.click(x, y); await pg.wait_for_timeout(250); check('clic a la tercera bola: 3', await val() == '3', await val())
        x, y = await pos(pg, 4, -1); await pg.mouse.move(x, y); await pg.mouse.down(); await pg.mouse.move(x, y + 45, steps=6); await pg.mouse.up(); await pg.wait_for_timeout(250); check('arrossegar la bola de dalt avall: 8', await val() == '8', await val())
        x, y = await pos(pg, 4, 1); await pg.mouse.move(x, y); await pg.mouse.down(); await pg.mouse.move(x, y + 45, steps=6); await pg.mouse.up(); await pg.wait_for_timeout(250); check('arrossegar la segona bola avall: 6', await val() == '6', await val())
        await pg.evaluate("document.activeElement.blur()")
        for k in ('ArrowLeft', 'ArrowLeft', 'ArrowUp', 'ArrowUp', '5'): await pg.keyboard.press(k)
        check('teclat: 76 a dues columnes', await val() == '76', await val())
        await shot(pg, 'abac-lliure'); await pg.click('[data-a="zero"]'); check('a zero', await val() == '0')
        # 5b. v2.20: parades inserides (milers, decimals) sense tancar res; valor a les boles, comptador, coma i aspecte clàssic
        r = await pg.evaluate("""(() => { const C = OM.curriculum, us = C.worlds.abac.units; return { locked: us.filter(u => !C.isUnlocked(u)).map(u => u.id), ids: ['ab-thou', 'ab-dec', 'ab-decop'].map(id => us.findIndex(u => u.id === id)), hund: us.findIndex(u => u.id === 'ab-hund'), gate: us.findIndex(u => u.id === 'ab-gate-7') }; })()""")
        check('milers darrere de les centenes i decimals abans de l\'última porta', r['ids'][0] == r['hund'] + 1 and r['ids'][1] == r['gate'] - 2 and r['ids'][2] == r['gate'] - 1, str(r))
        check('amb tot jugat, cap parada tancada', not r['locked'], str(r['locked']))
        await pg.evaluate("OM.store.change(s => { s.mastery = {}; }, { now: true }); OM.ui.startUnit(OM.curriculum.unit('ab-five'))"); await pg.wait_for_selector('.ab-meter')
        check('tutor de les primeres parades: valor a cada bola (5 i 1)', await pg.evaluate("[...document.querySelectorAll('.abacus.live .ab-bv')].map(t => t.textContent).join('')") == '51111')
        await pg.click('.ab-skip'); await pg.wait_for_timeout(700)
        x, y = await pos(pg, 0, 1); await pg.mouse.click(x, y); await pg.wait_for_timeout(250)
        check('comptador: 2 boles de baix → 2 rodones i «+2»', await pg.evaluate("[document.querySelectorAll('.ab-meter .abm-ones .abm-one').length, document.querySelector('.abm-n').textContent, document.querySelector('.abm-delta').textContent]") == [2, '2', '+2'])
        x, y = await pos(pg, 0, -1); await pg.mouse.click(x, y); await pg.wait_for_timeout(250)
        check('comptador: amb la bola de dalt, grup de cinc i «5 + 2 = 7»', await pg.evaluate("[document.querySelectorAll('.ab-meter .abm-five').length, document.querySelector('.abm-eq').textContent.replace(/\\s+/g, ' ')]") == [1, '5 + 2 =7'], str(await pg.evaluate("document.querySelector('.abm-eq').textContent")))
        await shot(pg, 'comptador')
        await pg.evaluate("OM.ui.startUnit(OM.curriculum.unit('ab-dec'))"); await pg.wait_for_selector('.abacus.live .ab-point')
        check('decimals: punt a la barra i coma a sota', await pg.locator('.abacus.live .ab-comma').count() == 1)
        await pg.wait_for_timeout(2500); await shot(pg, 'tutor-decimals')
        await pg.evaluate("OM.store.change(s => { s.settings.fumetLang = 'en'; }, { now: true }); OM.ui.startUnit(OM.curriculum.unit('ab-dec'))"); await pg.wait_for_selector('.abacus.live .ab-comma')
        check('decimals en anglès: punt a sota', await pg.locator('.abacus.live .ab-comma').text_content() == '.')
        await pg.evaluate("OM.store.change(s => { s.settings.fumetLang = 'ca'; }, { now: true })")
        check('aspecte de colors per defecte', await pg.locator('.abacus.wood').count() == 0)
        await pg.evaluate("OM.store.change(s => { s.settings.abacLook = 'wood'; }, { now: true }); OM.ui.startUnit(OM.curriculum.unit('ab-two'))"); await pg.wait_for_selector('.abacus.live.wood')
        check('aspecte clàssic: boles taronja i marc negre', await pg.evaluate("[getComputedStyle(document.querySelector('.abacus.wood .ab-b')).fill, getComputedStyle(document.querySelector('.abacus.wood .ab-frame')).fill]") == ['rgb(242, 162, 92)', 'rgb(58, 58, 66)'])
        await pg.wait_for_timeout(2500); await shot(pg, 'classic'); await pg.evaluate("OM.ui.go('abacus')"); await shot(pg, 'classic-lliure')
        await pg.evaluate("OM.store.change(s => { s.settings.abacLook = 'color'; }, { now: true })")
        # 6. Errors: pista al 2n i solució al 3r
        await pg.evaluate("OM.ui.startUnit(OM.curriculum.unit('ab-one'))"); await pg.click('.ab-skip')
        for k in range(2): await pg.click('.ab-btns .ok')
        check('2n error: brillen les boles', await pg.locator('.ab-bead.glow').count() > 0)
        await pg.click('.ab-btns .ok'); check('3r error: es mostra la solució', await pg.evaluate("OM._dbg.w._ab.get() === OM._dbg.ex.answer"))
        # 7. Pares
        await pg.evaluate("OM.store.change(s => { s.profile.grade = 'i4'; }); OM.ui.go('parents', { ok: true, tab: 'settings', group: 'all' })"); await pg.check('#s-abac')
        check('Pares: l\'opció activa l\'àbac a I4', await pg.evaluate("OM.curriculum.areas().includes('abac')"))
        check('Pares: sense curs per a l\'àbac', await pg.locator('select[data-agrade="abac"]').count() == 0)
        await pg.evaluate("OM.ui.go('trophies', { world: 'abac' })"); await pg.wait_for_timeout(300); check('àlbum: set pàgines plenes', await pg.locator('.alb-page.full').count() == 7, str(await pg.locator('.alb-page.full').count()))
        # 8. Mides
        await pg.evaluate("OM.store.change(s => { s.profile.grade = 'p1'; }, { now: true })")
        for w, h in [(1180, 820), (820, 1180), (393, 852), (852, 393)]:
            await pg.set_viewport_size({'width': w, 'height': h})
            for name, js in [('inici', "OM.ui.go('home')"), ('mapa', "OM.ui.go('world', { area: 'abac' })"), ('lliure', "OM.ui.go('abacus')"), ('tutor', "OM.ui.startUnit(OM.curriculum.unit('ab-two'))")]:
                await pg.evaluate(js); await pg.wait_for_timeout(2300 if name == 'tutor' else 400)
                check(f'{name} {w}×{h}: sense desbordament', await pg.evaluate("document.documentElement.scrollWidth <= innerWidth + 1"))
                await shot(pg, f'{name}-{w}x{h}')
        check('sense errors de pàgina', not errs, str(errs[:3]))
        await b.close()
    print('FAILS', len(fails), fails)

if __name__ == '__main__':
    asyncio.run(main()); sys.exit(1 if fails else 0)
