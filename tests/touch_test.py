"""Tocs per a mans petites, ajuda per llegir i res fora de pantalla (v2.29).

  OM_URL=http://localhost:8001/index.html python3 touch_test.py      (SHOTS=dir per desar captures)

Tocar una resposta només la tria i ✔ respon (un toc sense voler no és cap error); la recta i la taula del 100 es poden corregir;
les opcions es diuen en tocar-les si això no dona la resposta; «Ajuda'm a llegir»; «Següent aventura» sempre a la vista.
"""
import asyncio, os, sys
from playwright.async_api import async_playwright

URL = os.environ.get('OM_URL', 'http://localhost:8001/index.html')
BROWSER = {'executable_path': os.environ['CHROME']} if os.environ.get('CHROME') else {'channel': 'chrome'}
SHOTS = os.environ.get('SHOTS')
fails = []


def check(name, ok, detail=''):
    print(('  ✓ ' if ok else '  ✗ ') + name + ('' if ok else f' → {detail}'))
    if not ok: fails.append(name)


PROFILE = """OM.store.change((s) => { s.profile.name = 'Ona'; s.profile.gender = 'f'; s.profile.nameSet = true; s.profile.grade = 'i5'; s.profile.gradeSet = true; s.settings.unlockAll = true; }, { now: true });
window.said = []; OM.speech.say = async (l) => { said.push([].concat(l || []).map((x) => x.text || x).join(' ')); await OM.util.sleep(15); return true; }"""
# Obre una parada amb un exercici del tipus demanat (i que compleixi `f`), com ho fa l'app.
OPEN = """async ([id, level, f]) => {
  const u = OM.curriculum.unit(id), real = OM.Session.prototype.next, ok = new Function('ex', 'return ' + f); window.rec = [];
  OM.Session.prototype.next = function () { this.i++; let e; for (let t = 0; t < 400; t++) { e = OM.gen[u.gen]({ unit: u, concept: u.concept, level, used: new Set(), area: u.area, key: (w) => w.en }); if (ok(e)) break; } if (!ok(e)) throw new Error('cap exercici ' + f); return Object.assign(e, { concept: u.concept, area: u.area, level, srcUnit: u.id }); };
  const r0 = OM.Session.prototype.record; OM.Session.prototype.record = function (e, o) { rec.push(o); return r0.call(this, e, o); };
  OM.ui.startUnit(u); await OM.util.sleep(450); said.length = 0; OM.Session.prototype.next = real; window.undoRec = () => { OM.Session.prototype.record = r0; };
  return OM._dbg.ex.kind; }"""
IDX = "OM._dbg.ex.options.findIndex((o) => String(o.value) === String(OM._dbg.ex.answer))"


async def new(b, w=1180, h=714, touch=True):
    ctx = await b.new_context(viewport={'width': w, 'height': h}, has_touch=touch, is_mobile=touch and w < 700, reduced_motion='reduce'); pg = await ctx.new_page()
    pg.on('pageerror', lambda e: check('sense errors de pàgina', False, str(e)))
    await pg.goto(URL); await pg.wait_for_selector('#go, #kid-name'); await pg.evaluate(PROFILE)
    return pg


async def shot(pg, name):
    if SHOTS: os.makedirs(SHOTS, exist_ok=True); await pg.screenshot(path=os.path.join(SHOTS, name + '.png'))


async def answers(b):
    print('Respondre: tocar tria, ✔ respon')
    pg = await new(b)
    ev = pg.evaluate
    st = "[document.querySelectorAll('.opt.sel').length, document.querySelector('.okfix').disabled, document.querySelectorAll('.opt.tried').length, rec.length]"
    await ev(OPEN, ['r-read', 1, "ex.kind === 'choice'"]); good = await ev(IDX); bad = (good + 1) % 3
    check('el ✔ comença apagat', await ev(st) == [0, True, 0, 0], await ev(st))
    await pg.tap(f'.opt[data-i="{bad}"]'); check('un toc equivocat no és cap error', await ev(st) == [1, False, 0, 0], await ev(st))
    await pg.tap(f'.opt[data-i="{good}"]'); check('es pot canviar abans de respondre', await ev(st) == [1, False, 0, 0] and await ev("document.querySelector('.opt.sel').dataset.i") == str(good))
    await pg.tap('.okfix'); r = await ev('rec'); check('✔ respon, a la primera', len(r) == 1 and r[0]['errors'] == 0 and not r[0].get('aided'), r); await ev('undoRec()')
    await ev(OPEN, ['r-read', 1, "ex.kind === 'choice'"]); good = await ev(IDX); bad = (good + 1) % 3
    await pg.tap(f'.opt[data-i="{bad}"]'); await pg.evaluate("document.querySelector('.okfix').click(); document.querySelector('.okfix').click()")
    check('un doble toc al ✔ només és un error', await ev(st) == [0, True, 1, 0], await ev(st))
    await pg.keyboard.press(str(good + 1)); check('teclat: el número tria', await ev(st) == [1, False, 1, 0], await ev(st))
    await pg.keyboard.press('Enter'); r = await ev('rec'); check('teclat: Enter respon', len(r) == 1 and r[0]['errors'] == 1, r); await ev('undoRec()')
    # Construir i completar: tampoc no es comproven soles
    await ev(OPEN, ['r-build', 1, "ex.kind === 'build'"])
    n = await ev("OM._dbg.ex.target.length")
    await ev("(() => { const e = OM._dbg.ex, used = new Set(); e.target.forEach((t) => { const i = e.tiles.findIndex((x, k) => !used.has(k) && x === t); used.add(i); document.querySelector('.tile[data-t=\"' + i + '\"]').click(); }); })()"); await pg.wait_for_timeout(500)
    check('construir: ple però sense respondre', n > 0 and await ev("rec.length === 0 && !document.querySelector('.okfix').disabled"))
    await pg.keyboard.press('Enter'); check('construir: Enter respon', await ev("rec.length === 1 && rec[0].errors === 0"), await ev('rec')); await ev('undoRec()')
    r = await ev("""async () => { const h = document.createElement('div'); document.body.appendChild(h); const a = []; const ctl = { answer: (c) => a.push(c), say() {} };
      const w = OM.widgets.gap({ kind: 'gap', gaps: ['7'], keys: '1234567890'.split(''), numeric: true, prompt: { html: '<span class="gbox" data-g="0"></span>' } }, h, ctl); w.key({ key: '7' }); await OM.util.sleep(500); const n0 = a.length; w.key({ key: 'Enter' });
      h.innerHTML = ''; const q = OM.widgets.qpop({ options: [{ value: 1, html: 'a' }, { value: 2, html: 'b' }], answer: 2 }, h, ctl); q.key({ key: '1' }); const n1 = a.length; q.key({ key: '2' }); h.querySelector('.okfix').click(); q.destroy(); h.remove(); return [n0, n1, a]; }""")
    check('números i bombolles: només amb ✔', r == [0, 1, [True, True]], r)
    r = await ev("""async () => { const h = document.createElement('div'); document.body.appendChild(h); const a = [], ctl = { answer: (c) => a.push(c), say() {} }, q = (s) => [...h.querySelectorAll(s)], out = [];
      OM.widgets.choice({ options: [{ value: 1, html: 'a' }, { value: 2, html: 'b' }], answer: 2 }, h, ctl); q('.opt')[1].click(); q('.okfix')[0].click(); q('.opt')[0].click(); out.push(q('.sel').length, q('.okfix')[0].disabled);
      h.innerHTML = ''; const w = OM.widgets.build({ tiles: ['A', 'B', 'C'], target: ['A', 'B'], lang: 'ca' }, h, ctl); [0, 2].forEach((i) => q('.tile[data-t="' + i + '"]')[0].click()); q('.okfix')[0].click(); w.hint(1); await OM.util.sleep(1100);
      out.push(q('.slot').map((s) => (s.querySelector('.tile') || {}).textContent).join('')); q('.tile[data-t="1"]')[0].click(); q('.tile[data-t="2"]')[0].click(); q('.okfix')[0].click(); w.reveal(); await OM.util.sleep(1100); out.push(q('.slot').map((s) => (s.querySelector('.tile') || {}).textContent).join('')); h.remove(); return out; }""")
    check('encertada, les altres ja no es trien; la fitxa de la pista i la solució no desapareixen', r == [0, True, 'AB', 'AB'], r)
    r = await ev("""() => { const A = OM.adaptive, S = OM.Session.prototype.record, s = { res: { n: 0, first: 0, hints: 0, errors: 0, gaveUp: 0 } }, go = (c, l) => { A.get(c).level = 3; l.forEach((o) => S.call(s, { concept: c }, Object.assign({ errors: 0, hints: 0 }, o))); return A.get(c).level; }, ok = {}, aid = { aided: true };
      return [go('t.a', [ok, ok, ok, aid]), go('t.b', [aid, aid, aid, aid, aid, aid]), go('t.c', [1, 2, 3].map(() => ({ errors: 1, aided: true }))), go('t.d', [ok, ok, ok, ok])]; }""")
    check('l\'ajuda per llegir no puja el nivell ni el baixa', r == [3, 3, 3, 4], r)
    # Conversa en anglès
    await ev("OM.ui.startUnit(OM.curriculum.worlds.en.units.find((u) => u.kind === 'talk'))"); await pg.wait_for_selector('.reply'); await ev('said.length = 0'); n = await pg.locator('.msg').count()
    await pg.locator('.reply').first.tap(); check('conversa: tocar diu la resposta i no la tria', len(await ev('said')) == 1 and await pg.locator('.msg').count() == n and await pg.locator('.okfix:not([disabled])').count() == 1, await ev('said'))
    # Opció dels pares
    await ev("OM.ui.go('parents', { ok: true, tab: 'settings', group: 'all' })"); check('Pares: activat de fàbrica', await pg.is_checked('#s-confirm')); await pg.uncheck('#s-confirm')
    await ev(OPEN, ['r-read', 1, "ex.kind === 'choice'"]); check('desactivat: sense ✔ fix', await pg.locator('.okfix').count() == 0)
    await pg.tap(f'.opt[data-i="{await ev(IDX)}"]'); check('desactivat: un sol toc respon', await ev('rec.length') == 1); await ev('undoRec()')
    r = await ev("""() => { const h = document.createElement('div'); document.body.appendChild(h); const a = []; said.length = 0; const L = (t) => [{ text: t, lang: 'ca' }];
      OM.widgets.choice({ options: [{ value: 1, html: 'a', say: L('u'), speaker: true }, { value: 2, html: 'b', say: L('dos'), speaker: true }], answer: 2, say: [] }, h, { answer: (c) => a.push(c), say() {} });
      const s = h.querySelector('.spk'); s.click(); const n = a.length; h.querySelectorAll('.opt')[1].click(); h.remove(); return [n, said.slice(0, 1), a]; }""")
    check('desactivat: l\'altaveu només diu l\'opció, no respon', r == [0, ['u'], [True]], r)
    await pg.context.close()


async def small(b):
    print('Números petits i junts')
    for name, w, h in (('tauleta', 1180, 714), ('mòbil', 393, 740), ('mòbil girat', 852, 393)):
        pg = await new(b, w, h); ev = pg.evaluate
        await ev(OPEN, ['m-numline', 2, "ex.kind === 'numline'"]); t = await ev("[OM._dbg.ex.target, OM._dbg.ex.step, OM._dbg.ex.max]")
        box = await pg.locator('.nl-track').bounding_box(); gap = box['width'] * t[1] / t[2]; x = box['x'] + box['width'] * t[0] / t[2]
        await pg.touchscreen.tap(x + gap * (0.4 if t[0] < t[2] else -0.4), box['y'] + 34); sel = "(document.querySelector('.nl-tick.sel') || { dataset: {} }).dataset.v"
        check(f'{name}: recta, un toc a prop agafa la ratlleta més propera', await ev(sel) == str(t[0]), [await ev(sel), t])
        check(f'{name}: recta, el senyal no diu el número', await ev("document.querySelector('.nl-tick.sel b').textContent") in ('', str(t[0])) and await ev('rec.length') == 0)
        d = 1 if t[0] < t[2] else -1
        await pg.tap(f'.nl-step [data-d="{d}"]'); check(f'{name}: ◀ ▶ mouen una ratlleta', await ev(sel) == str(t[0] + d * t[1]), await ev(sel)); await pg.tap(f'.nl-step [data-d="{-d}"]')
        await shot(pg, 'recta-' + name.replace(' ', '-')); await pg.tap('.okfix'); r = await ev('rec'); check(f'{name}: recta, ✔ respon', len(r) == 1 and r[0]['errors'] == 0, r); await ev('undoRec()')
        await ev(OPEN, ['m-count100', 3, "ex.targets.length === 1"]); t = await ev("OM._dbg.ex.targets[0]"); o = str(int(t) - 1 if int(t) % 10 != 1 else int(t) + 1)
        await pg.tap(f'.h-c[data-id="{o}"]'); await pg.tap(f'.h-c[data-id="{t}"]', force=True); r = await ev("[[...document.querySelectorAll('.h-c.sel')].map((x) => x.dataset.id), rec.length]")
        check(f'{name}: taula del 100, es corregeix el toc', r == [[t], 0], r)
        r = await ev("document.documentElement.scrollHeight - innerHeight"); check(f'{name}: la taula del 100 hi cap sencera', r <= 4, r); await shot(pg, 'taula-' + name.replace(' ', '-'))
        await pg.tap('.okfix'); await pg.wait_for_timeout(400); check(f'{name}: taula, ✔ respon', await ev("rec.length === 1 && rec[0].errors === 0"), await ev('rec')); await ev('undoRec()')
        await pg.context.close()
    pg = await new(b, 852, 393); ev = pg.evaluate
    await ev(OPEN, ['m-count100', 3, "ex.targets.length === 1"])
    r = await ev("""() => { const g = document.querySelector('.h100'); g.innerHTML = Array.from({ length: 100 }, (x, i) => g.firstElementChild.outerHTML).join('');
      return [...g.children].map((e, i) => { const q = e.getBoundingClientRect(); return [[q.left + 3, q.top + 3], [q.right - 3, q.bottom - 3]].every(([x, y]) => e.contains(document.elementFromPoint(x, y))) ? 0 : i + 1; }).filter(Boolean); }""")
    check('mòbil girat: ni en Marrac ni el ✔ tapen cap número de la taula', r == [], r); await ev('undoRec()')
    await ev(OPEN, ['lg-hidden', 1, "ex.kind === 'spot' && ex.targets.length === 1"])
    r = await ev("""() => { const e = document.querySelector('.sp.hit'), p = () => { const q = e.getBoundingClientRect(); return [q.left, q.top].map(Math.round); }, a = p(); e.click(); return [a, p(), e.classList.contains('sel')]; }""")
    check('objectes amagats: marcar-ne un no el mou de lloc', r[0] == r[1] and r[2], r); await ev('undoRec()'); await pg.context.close()
    pg = await new(b); ev = pg.evaluate
    await ev(OPEN, ['m-count100', 5, "ex.targets.length > 1"])
    r = await ev("""async () => { const ex = OM._dbg.ex, q = (i) => document.querySelector('.h-c[data-id="' + i + '"]').click(), ok = document.querySelector('.okfix'), bad = String(+ex.targets[1] + 1);
      q(ex.targets[0]); ok.click(); const a = [document.querySelector('.sc-found').textContent, rec.length]; ex.targets.slice(1).forEach(q); q(bad); q(bad); ok.click(); await OM.util.sleep(500); return [a, rec.length, rec[0] && rec[0].errors, ex.targets.length]; }""")
    check('taula, trobar-los tots: a mitges no és error, i desmarcar funciona', r[:3] == [['1', 0], 1, 0], r); await ev('undoRec()')
    await ev(OPEN, ['r-keyboard', 1, "ex.kind === 'keyfind'"]); k = await ev('OM._dbg.ex.key')
    await pg.tap(f'.kb-key[data-k="{"A" if k != "A" else "S"}"]'); check('teclat dibuixat: tocar una tecla veïna no és error', await ev('rec.length') == 0 and await pg.locator('.kb-key.sel').count() == 1)
    await pg.tap(f'.kb-key[data-k="{k}"]'); await pg.tap('.okfix'); check('teclat dibuixat: ✔ respon', await ev("rec.length === 1 && rec[0].errors === 0"), await ev('rec')); await ev('undoRec()')
    await pg.context.close()


async def review(b):
    print('Explicar el ✔, opcions que parlen, classificar i laberints')
    pg = await new(b); ev = pg.evaluate; await ev("(() => { const say0 = OM.speech.say; window.all = []; OM.speech.say = (l) => { all.push([].concat(l || []).map((x) => x.text || x).join(' ')); return say0(l); }; })()")
    await ev("OM.store.change((s) => { s.history = Array.from({ length: 30 }, () => ({ t: 1, area: 'math', unit: 'm-count', kind: 'lesson', concept: 'math.count', dur: 1, n: 1, first: 1, hints: 0, errors: 0, stars: 1, lv: 1 })); s.meta.okTold = 0; })")
    r = []
    for i in range(4):
        await ev('all.length = 0'); await ev(OPEN, ['m-count', 1, "ex.kind === 'choice'"]); r.append('botó verd' in await ev("all.join(' ')")); await ev('undoRec()')
    n = await ev('OM.store.state.meta.okTold'); check('el ✔ s\'explica també a qui ja jugava, i no per sempre', r[0] and n == 3 and not r[3], [r, n])
    await ev("OM.store.change((s) => { s.meta.okTold = 0; })"); await ev(OPEN, ['m-count', 1, "ex.kind === 'choice'"]); await pg.tap('.opt[data-i="0"]'); await ev('all.length = 0'); await pg.wait_for_timeout(6400)
    check('qui tria i es queda esperant, sent que ha de tocar el botó', await ev('all') == ['Ara toca el botó verd!'], await ev('all')); await ev('undoRec()')
    r = await ev("""() => { const G = OM.widgets._givesAway, L = (t) => [{ text: t, lang: 'ca' }], q = (area, say, good, bad) => G({ area, say: L(say), answer: 1, options: [{ value: 1, say: L(good) }, { value: 2, say: L(bad) }] });
      return [q('math', 'Quan vas néixer: ahir o fa molt de temps?', 'fa molt de temps', 'ahir'), q('art', 'Quina cançó parla de quan plou i fa sol?', 'plou i fa sol', 'el gall'), q('math', 'Toca el set.', 'set', 'nou'), q('read', 'On posa MA?', 'ma', 'me'), q('art', 'On és la trompeta?', 'la trompeta', 'el banjo'), q('art', 'On és la línia corba?', 'línia corba', 'línia recta')]; }""")
    check('només callen les opcions que donarien la resposta', r == [False, False, True, True, True, True], r)
    r = await ev("""async () => { const h = document.createElement('div'); document.body.appendChild(h); const a = [], q = (s) => [...h.querySelectorAll(s)], it = (x, b) => ({ html: x, bin: b });
      OM.widgets.sort({ bins: [{ key: 'a', html: 'A' }, { key: 'b', html: 'B' }], items: [it('1', 'a'), it('2', 'a'), it('3', 'b')] }, h, { answer: (c) => a.push(c), say() {} });
      q('.sbin')[1].click(); const n0 = [a.length, q('.sbin .sitem').length]; q('.sitem')[0].click(); q('.sbin')[0].click(); q('.sitem[data-i="1"]')[0].click(); q('.sbin .sitem')[0].click(); const n1 = [a.length, q('.sbin .sitem').length]; h.remove(); return [n0, n1]; }""")
    check('classificar: una caixa sense res triat no respon, i es pot tocar damunt d\'una peça col·locada', r == [[0, 0], [0, 2]], r)
    r = await ev("""() => { const h = document.createElement('div'); document.body.appendChild(h); const a = [], L = (t) => [{ text: t, lang: 'ca' }], o = (v, t) => ({ value: v, html: '<span class="opt-word">' + t + '</span>', say: L(t) }); said.length = 0;
      const w = OM.widgets.qmaze({ exits: true, area: 'feel', level: 1, prompt: {}, say: L('Què pots fer?'), answer: 1, targets: [o(1, 'explicar-ho a algú de casa')], decoys: [o(2, 'trencar un dibuix')] }, h, { answer: (c) => a.push(c), say() {} });
      h.querySelector('.qmcard').click(); const s = said.slice(), n = a.length; w.destroy(); h.remove(); return [s, n]; }""")
    check('laberint: tocar una resposta escrita la llegeix', r == [['explicar-ho a algú de casa'], 0], r)
    r = await ev("""() => { const bad = [], u0 = Object.values(OM.curriculum.worlds).flatMap((w) => w.units); let n = 0;
      for (const u of u0) for (let k = 0; k < 6; k++) { let e; try { e = OM.gen[u.gen]({ unit: u, concept: u.concept, area: u.area, level: 1 + k % 5, used: new Set(), key: (x) => x.en }); } catch (er) { continue; } if (!e || e.kind !== 'sort' || e.mode === 'share') continue;
        for (let j = 0; j < 6; j++) { const c = OM.variety.apply(Object.assign(e, { area: u.area, concept: u.concept, level: 3, srcUnit: u.id }), 'alt'); if (!c || !c.options) continue; c.options.forEach((o) => (o.say || []).forEach((s) => { n++; if (/&|;|<|[a-z][A-Z]|\\d\\p{L}/u.test(s.text || '')) bad.push(u.id + ': ' + s.text); })); } }
      return [n, [...new Set(bad)].slice(0, 8)]; }""")
    check('les caixes es diuen bé, sense lletres enganxades ni codis', r[0] > 50 and not r[1], r)
    check('mai «la esquerra»', not await ev("""(() => { const bad = []; ['lg-lr', 'lg-lrmaze', 'lg-lrmaze2'].forEach((id) => { for (let L = 1; L <= 5; L++) for (let k = 0; k < 40; k++) { const u = OM.curriculum.unit(id), e = OM.gen[u.gen]({ unit: u, concept: u.concept, area: u.area, level: L, used: new Set() }); if (e && /la esquerra|undefined/.test(JSON.stringify(e))) bad.push(id); } }); return bad.length; })()"""))
    await pg.context.close()
    for name, w, h in (('tauleta', 1180, 714), ('mòbil', 393, 660), ('mòbil girat', 852, 393)):
        pg = await new(b, w, h)
        r = await pg.evaluate("""async () => { const out = [], seen = { qmaze: 0, qpop: 0 }, hit = (l) => l.some((a, i) => l.some((c, j) => j > i && a.left < c.right - 1 && c.left < a.right - 1 && a.top < c.bottom - 1 && c.top < a.bottom - 1));
          for (const slot of ['maze', 'alt']) for (const id of ['fe-magic', 'fe-situation', 'fe-turns', 'lg-clues', 'fe-dilemma']) { const u = OM.curriculum.unit(id); if (!u) continue; let done = 0;
            for (let k = 0; k < 120 && done < 4; k++) { const e0 = Object.assign(OM.gen[u.gen]({ unit: u, concept: u.concept, area: u.area, level: 3, used: new Set(), key: (x) => x.en }), { area: u.area, concept: u.concept, level: 3, srcUnit: u.id }); const e = OM.variety.apply(e0, slot); if (!e || !(e.kind === 'qpop' || (e.kind === 'qmaze' && e.exits))) continue; done++; seen[e.kind]++;
              const real = OM.Session.prototype.next; OM.Session.prototype.next = function () { this.i++; return e; }; OM.ui.startUnit(u); await OM.util.sleep(120); OM.Session.prototype.next = real;
              const els = [...document.querySelectorAll('.qmcard, .qbub')], small = els.map((x) => x.querySelector('small, b, .opt-word, .letter')).filter((x) => x && x.textContent.length > 1).map((x) => parseFloat(getComputedStyle(x).fontSize) * (x.getBoundingClientRect().width / (x.offsetWidth || 1)));
              if (hit(els.map((x) => x.getBoundingClientRect()))) out.push([id, e.kind, 'es tapen']); const wide = [...document.querySelectorAll('.qpopbox.wide .qbub')], move = innerHeight > 500 ? 24 : 16;   // sense comptar el moviment, prou espai perquè no s'arribin a tocar mai
              if (wide.some((a) => wide.some((c) => c.offsetTop >= a.offsetTop + a.offsetHeight / 2 && c.offsetLeft < a.offsetLeft + a.offsetWidth && a.offsetLeft < c.offsetLeft + c.offsetWidth && c.offsetTop - a.offsetTop - a.offsetHeight < move))) out.push([id, e.kind, 'massa juntes']);
              if (Math.min(99, ...small) < 9.5) out.push([id, e.kind, 'lletra', Math.min(...small).toFixed(1), e.options ? '' : els.length]); } } if (!seen.qmaze || !seen.qpop) out.push(['cap joc mirat', seen]); return out; }""")
        check(name + ': laberints i bombolles, cap resposta en tapa una altra i es llegeixen', not r, r); await pg.context.close()
    for name, w, h in (('mòbil', 393, 660), ('mòbil girat', 852, 393)):
        pg = await new(b, w, h)
        r = await pg.evaluate("""async () => { let worst = 0, n = 0; for (const id of ['m-make10', 'm-double', 'm-sub10', 'm-share5']) { const u = OM.curriculum.unit(id); for (let k = 0, d = 0; k < 60 && d < 5; k++) { const e = OM.variety.apply(Object.assign(OM.gen[u.gen]({ unit: u, concept: u.concept, area: u.area, level: 3, used: new Set() }), { area: u.area, concept: u.concept, level: 3, srcUnit: u.id }), 'alt'); if (!e || e.kind !== 'qpop') continue; d++; n++;
          const real = OM.Session.prototype.next; OM.Session.prototype.next = function () { this.i++; return e; }; OM.ui.startUnit(u); await OM.util.sleep(120); OM.Session.prototype.next = real; worst = Math.max(worst, document.documentElement.scrollHeight - innerHeight); } } return [n, worst]; }""")
        check(name + ': les bombolles de números hi caben sense desplaçar', r[0] > 8 and r[1] <= 4, r); await pg.context.close()
    for name, w, h in (('tauleta', 960, 528), ('portàtil', 1280, 720), ('mòbil girat', 852, 393)):
        pg = await new(b, w, h); await pg.evaluate(OPEN, ['m-count100', 5, "ex.targets.length > 1"]); r = await pg.evaluate("document.querySelector('.h100').getBoundingClientRect().bottom - innerHeight"); check(name + ': la taula hi cap amb el comptador', r <= 0, r); await pg.context.close()
    pg = await new(b, 375, 667); ev = pg.evaluate; bad = []
    for u, l in (('r-sentence', 1), ('m-count', 4), ('m-count', 2)):
        await ev(OPEN, [u, l, "ex.kind === 'choice'"]); k = await ev("OM._dbg.ex.options.length")
        for i in range(k):
            await ev(f"document.querySelector('.opt[data-i=\"{i}\"]').click()"); await pg.wait_for_timeout(350)
            if await ev(f"(() => {{ const r = document.querySelector('.opt[data-i=\"{i}\"]').getBoundingClientRect(), k = document.querySelector('.okfix').getBoundingClientRect(); return r.right > k.left && r.bottom > k.top && r.top < k.bottom; }})()"): bad.append([u, l, i])
        await ev('undoRec()')
    check('mòbil petit: el ✔ no tapa la resposta triada', not bad, bad); await pg.context.close()


async def reading(b):
    print('Ajuda per llegir')
    pg = await new(b); ev = pg.evaluate
    await ev(OPEN, ['r-read', 1, "ex.kind === 'choice' && ex.answer.length > 3"]); word = await ev("OM._dbg.ex.answer.toLowerCase()"); lv = await ev("OM.adaptive.get(OM._dbg.ex.concept).hinted")
    check('llegir una paraula: hi ha el botó', await pg.locator('.readhelp').count() == 1); await pg.tap('.readhelp'); await pg.wait_for_function("said.length >= document.querySelectorAll('.rh-part').length"); await pg.wait_for_timeout(200)
    r = await ev('said'); syl = await ev("(w) => OM.content.catalan.words.find((x) => x.w.toLowerCase() === w).s.map((s) => s.toLowerCase())", word)
    check('es llegeix per síl·labes, sense dir la paraula sencera', r == syl and len(r) > 1 and word not in r, [r, syl]); await shot(pg, 'llegir')
    await ev('said.length = 0'); await pg.locator('.rh-part').first.tap(); await pg.wait_for_timeout(60); check('tocar una síl·laba la torna a dir', await ev('said') == syl[:1], await ev('said'))
    await pg.tap(f'.opt[data-i="{await ev(IDX)}"]'); await pg.tap('.okfix'); r = await ev("[rec[0].errors, rec[0].hints, rec[0].aided, OM._dbg.sess.res.first, OM.adaptive.get(OM._dbg.ex.concept).hinted]")
    check('amb ajuda: estrella sí, pujar de nivell no', r == [0, 0, True, 1, lv + 1], r); await ev('undoRec()')
    await ev(OPEN, ['r-wordimg', 1, "ex.kind === 'choice'"]); await pg.tap('.opt[data-i="0"]'); check('triar la paraula escrita: tocar no la llegeix', await ev('said') == [], await ev('said'))
    await pg.tap('.readhelp'); await pg.wait_for_timeout(100); await ev('said.length = 0'); await pg.tap('.opt[data-i="0"]'); check('amb ajuda, sí', await ev('said') == [await ev("String(OM._dbg.ex.options[0].value).toLowerCase()")], await ev('said')); await ev('undoRec()')
    await ev(OPEN, ['r-syllread', 1, "ex.kind === 'choice' && ex.mode !== 'audio'"]); await pg.tap('.opt[data-i="0"]')
    check('«On posa MA?»: ni es llegeixen les opcions ni hi ha ajuda (seria la resposta)', await ev('said') == [] and await pg.locator('.readhelp').count() == 0, await ev('said')); await ev('undoRec()')
    await ev(OPEN, ['r-riddle-forest', 1, "ex.kind === 'choice'"]); await pg.tap('.opt[data-i="0"]'); check('endevinalla: tocar diu l\'opció', len(await ev('said')) == 1, await ev('said')); await ev('undoRec()')
    await ev("OM.store.change((s) => { s.profile.grade = 'p4'; })"); await ev(OPEN, ['r-read', 1, "ex.kind === 'choice'"]); check('a partir de 3r no surt', await pg.locator('.readhelp').count() == 0); await ev('undoRec()')
    r = await ev("""() => { const bad = {}, C = OM.curriculum; for (const g of ['i3', 'i4']) { OM.store.change((s) => { s.profile.grade = g; });
      for (const u of C.worlds.en.units.filter((x) => x.kind === 'lesson' && x.g === g)) for (const L of [3, 4, 5]) { OM.adaptive.get(u.concept).level = L; for (let t = 0; t < 4; t++) { const s = new OM.Session(u); while (!s.done) { const e = s.next(); if (e.area === 'en' && ((e.kind === 'gap' && !e.numeric) || e.kind === 'type' || e.mode === 'missing')) bad[u.id + ' ' + e.kind] = 1; } } } } return Object.keys(bad); }""")
    check('I3–I4: en anglès no s\'escriu ni es completen paraules', r == [], r[:6])
    r = await ev("""() => { const u = OM.curriculum.unit('m-daytime'), out = []; for (let t = 0; t < 20; t++) { const e = OM.gen[u.gen]({ unit: u, concept: u.concept, level: 1, used: new Set(), area: 'math' }); const c = OM.variety.asChoice(e); if (c) out.push(c.say[0].text); } return [...new Set(out)]; }""")
    check('«On va això?» diu abans de què va (matí, tarda o nit)', len(r) == 1 and 'matí' in r[0], r)
    r = await ev("""() => { const C = OM.curriculum, N = OM.variety.NOT_NUM, bad = {}, all = C.worlds.math.units.filter((x) => x.kind === 'lesson');
      const ghost = [...N].filter((id) => !C.unit(id)); if (ghost.length) return ghost;
      for (const u of all) for (let t = 0; t < 6; t++) { const s = new OM.Session(u); while (!s.done) { const e = s.next(); if (N.has(e.srcUnit) !== N.has(u.id)) bad[u.id + ' < ' + e.srcUnit] = 1; } } return Object.keys(bad); }""")
    check('comptar i calcular no es barreja amb temps, mesura i formes', r == [], r[:6])
    await pg.context.close()


async def screens(b):
    print('Pantalles')
    for w, h in ((1512, 945), (1280, 720), (1366, 625), (820, 1180), (1180, 820), (1180, 714), (960, 528), (600, 880), (393, 852), (393, 660), (852, 393), (375, 667)):
        pg = await new(b, w, h, touch=w not in (1512, 1280, 1366)); r = await pg.evaluate("""async () => {
          const u = OM.curriculum.units('math')[0]; OM.store.state.wallet.xp = OM.rewards.xpForLevel(4) - 1; const x = new OM.Session(u, {}); while (!x.done) { const e = x.next(); if (!e.noScore) x.record(e, { errors: 0, hints: 0 }); }
          const res = x.finish({}); OM.store.state.chest.pending = 1; res.full = false; OM.ui.go('result', { res, unit: u, sess: x }); await OM.util.sleep(500);
          const box = (q) => { const r = document.querySelector(q).getBoundingClientRect(); return r.top >= 40 && r.bottom <= innerHeight + 1 && r.left >= 0 && r.right <= innerWidth + 1; }, c = document.querySelector('#chest-btn').getBoundingClientRect(), n = document.querySelector('.rbtns').getBoundingClientRect();
          const out = [box('[data-a="next"]'), scrollY, c.bottom <= n.top + 24]; OM.ui.go('world', { area: 'math' }); await OM.util.sleep(700);
          const nodes = [...document.querySelectorAll('.node')].map((e) => e.getBoundingClientRect()), ic = [...document.querySelectorAll('.node .n-ic')].map((e) => e.getBoundingClientRect()), tt = [...document.querySelectorAll('.node .n-tt')].map((e) => e.getBoundingClientRect());
          out.push(tt.filter((a, i) => ic[i + 1] && Math.min(a.right, ic[i + 1].right) - Math.max(a.left, ic[i + 1].left) > 6 && Math.min(a.bottom, ic[i + 1].bottom) - Math.max(a.top, ic[i + 1].top) > 6).length); return out; }""")
        check(f'{w}×{h}: «Següent aventura» i el cofre a la vista; al mapa cap parada tapa el nom d\'una altra', r == [True, 0, True, 0], r)
        await pg.context.close()


async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(**BROWSER)
        await asyncio.gather(answers(b), small(b), review(b), reading(b), screens(b)); await b.close()
    print('FAILS', len(fails), fails); return len(fails)

if __name__ == '__main__':
    sys.exit(1 if asyncio.run(main()) else 0)
