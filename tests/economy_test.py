"""Economia (v2.27): monedes per activitat, repeticions, cofres i preus. Simula sis mesos de joc amb les funcions reals de l'app i comprova que
la botiga no es buida massa de pressa ni es regala, que repetir la mateixa parada no surt a compte i que mai no es treuen monedes.
Ús: OM_URL=http://localhost:8001/index.html python3 economy_test.py (app amb config.js buit). Amb SHOW=1 escriu la taula."""
import asyncio, os
from playwright.async_api import async_playwright
BROWSER = {'executable_path': os.environ['CHROME']} if os.environ.get('CHROME') else {'channel': 'chrome'}
URL = os.environ.get('OM_URL', 'http://localhost:8001/index.html')
fails = []
def check(name, cond, extra=''):
    print(('OK   ' if cond else 'FAIL ') + name, extra)
    if not cond: fails.append(name)

SETUP = """() => { const st = OM.store.storage; st.saveNow = async () => true; st.save = () => {}; OM.store.snapshot = async () => {};
  let seed = 7; Math.random = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
  const D = Date; window._now = new D(2027, 1, 1, 17).getTime();   // dilluns
  window.Date = class extends D { constructor(...a) { if (a.length) super(...a); else super(window._now); } static now() { return window._now; } };
  OM.store.state.profile.grade = 'p1'; }"""
# apd: activitats al dia; dw: dies per setmana; acc: activitats amb 3 estrelles; rep: parades repetides; farm: sempre la mateixa
SIM = """(P) => { const s = OM.store.state, R = OM.rewards, C = OM.curriculum, t0 = window._now;
  const units = C.AREAS.flatMap((a) => C.worlds[a].units.filter((u) => u.g === 'p1')), cat = OM.shop.CATALOG.filter((i) => i.price > 0 && !i.season);
  const o = { played: 0, chest: 0, gifts: 0, giftVal: 0, maxGift: 0, dup: 0, chests: 0, acts: 0, firstBuy: 0, all: 0, down: 0, value: cat.reduce((a, i) => a + i.price, 0), n: cat.length }; let k = 0;
  for (let d = 0; d < 182; d++) { window._now = t0 + d * 864e5; if (d % 7 >= P.dw) continue;
    for (let i = 0; i < P.apd; i++) { window._now += 4 * 6e4; o.acts++;
      const c0 = s.wallet.coins, first = Math.random() < P.acc ? 7 : Math.random() < 0.7 ? 5 : 3, daily = i === 0 && !P.farm;
      const u = P.farm ? units[0] : k && (k >= units.length || Math.random() < P.rep) ? units[Math.floor(Math.random() * k)] : units[k++];
      R.finish(daily ? { kind: 'daily', area: 'play', n: 7, first, bonus: 10 } : { unit: u, area: u.area, kind: 'lesson', n: 7, first, errors: 7 - first });
      if (s.wallet.coins <= c0) o.down++;
      o.played += s.wallet.coins - c0;
      while (s.chest.pending > 0) { const own = s.inventory.owned.slice(), p = R.openChest(); o.chests++;
        if (p.type === 'coins') o.chest += p.coins; if (p.type === 'item') { o.gifts++; o.giftVal += p.item.price; o.maxGift = Math.max(o.maxGift, p.item.price); if (own.includes(p.item.id)) o.dup++; } } }
    const lvl = R.levelOf(s.wallet.xp);
    for (;;) { const c = cat.filter((i) => i.lvl <= lvl && !s.inventory.owned.includes(i.id)).sort((a, b) => a.price - b.price)[0];
      if (!c || c.price > s.wallet.coins) { if (!c && !o.all) o.all = d + 1; break; }
      s.wallet.coins -= c.price; s.inventory.owned.push(c.id); o.firstBuy = o.firstBuy || d + 1; } }
  o.have = cat.filter((i) => s.inventory.owned.includes(i.id)).length; return o; }"""

async def fresh(b):
    ctx = await b.new_context(viewport={'width': 1180, 'height': 820}); pg = await ctx.new_page(); pg.errs = []; pg.on('pageerror', lambda e: pg.errs.append(str(e)))
    await pg.goto(URL); await pg.wait_for_selector('#go, #kid-name'); await pg.evaluate(SETUP); return ctx, pg

async def sim(b, name, prof):
    ctx, pg = await fresh(b); r = await pg.evaluate(SIM, prof); await ctx.close()
    if os.environ.get('SHOW'): print('    ', name, r)
    return r

async def rules(b):
    ctx, pg = await fresh(b)
    fin = lambda first, i=0: pg.evaluate("([f, i]) => { const u = OM.curriculum.units('math').filter((x) => x.g === 'p1')[i]; const r = OM.rewards.finish({ unit: u, area: 'math', kind: 'lesson', n: 6, first: f }); window._u = u; window._r = r; return r; }", [first, i])
    r = [await fin(3), await fin(3), await fin(3)]
    check('la mateixa parada: dos cops sencera i després menys', [x['coins'] for x in r] == [8, 8, 3] if r[0]['stars'] == 1 else [x['coins'] for x in r] == [11, 11, 3], str([x['coins'] for x in r]))
    check('repetir dona les mateixes estrelles i experiència', r[2]['stars'] == r[0]['stars'] and r[2]['xp'] == r[0]['xp'])
    n = await pg.evaluate('OM.store.state.chest.n'); check('la que ja no dona totes les monedes no compta per al cofre', n == 2, str(n))
    await pg.evaluate("OM.ui.go('result', { res: window._r, unit: window._u })"); await pg.wait_for_selector('.result'); check('i s\'explica', 'guanyaràs més monedes' in (await pg.inner_text('.result')).lower())
    r = await fin(6); check('si es milloren les estrelles, torna a donar-les totes', r['coins'] == 14, str(r['coins']))
    r = await fin(6, 1); check('una altra parada, totes', r['coins'] == 14)
    d = await pg.evaluate("[1, 2].map(() => OM.rewards.finish({ kind: 'daily', area: 'play', n: 6, first: 6, bonus: 10 }).coins)"); check('repte del dia: el premi gros, un cop al dia', d == [24, 3], str(d))
    c = await pg.evaluate("['math', 'math', 'read', 'en', 'math'].map((area) => OM.rewards.finish({ kind: 'prac-all', area, n: 6, first: 6 }).coins)"); check('practicar: el límit és per a cada món', c == [14, 14, 14, 14, 3], str(c))
    await pg.evaluate("OM.store.state.history.push({ t: window._now + 5 * 864e5, unit: 'x', kind: 'k', area: 'math' })"); r = await fin(6, 1); r = await fin(6, 1); check('una data del futur a l\'historial no treu el límit', r['coins'] == 3, str(r['coins']))
    await pg.evaluate('OM.store.state.history = OM.store.state.history.filter((h) => h.unit !== "x"); window._now += 864e5'); r = await fin(3); check('l\'endemà torna a comptar des de zero', r['coins'] > 3, str(r['coins']))
    check('sense errors', not pg.errs, str(pg.errs)); await ctx.close()

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(**BROWSER)
        await rules(b)
        light = await sim(b, 'suau', {'apd': 3, 'dw': 4, 'acc': .6, 'rep': .3}); normal = await sim(b, 'habitual', {'apd': 5, 'dw': 5, 'acc': .65, 'rep': .4})
        heavy = await sim(b, 'molt', {'apd': 12, 'dw': 7, 'acc': .7, 'rep': .5}); farm = await sim(b, 'la mateixa', {'apd': 12, 'dw': 7, 'acc': 1, 'rep': 1, 'farm': 1})
        for name, r in (('suau', light), ('habitual', normal), ('molt', heavy)):
            check(f'{name}: el primer dia ja pot comprar alguna cosa', r['firstBuy'] == 1, str(r['firstBuy']))
            check(f'{name}: els cofres regalen poc i mai repetit', r['dup'] == 0 and r['maxGift'] <= 40 and r['giftVal'] < r['value'] * .1, f"{r['gifts']} objectes, {r['giftVal']} de {r['value']}")
            check(f'{name}: la major part de les monedes es guanyen jugant', r['chest'] < r['played'] * .5, f"{r['chest']} / {r['played']}")
            check(f'{name}: cada activitat suma', r['down'] == 0)
        check('habitual: la botiga dura més de quatre mesos', not normal['all'] or normal['all'] > 120, str(normal['all']))
        check('habitual: en sis mesos en té la major part', normal['have'] > normal['n'] * .8, f"{normal['have']}/{normal['n']}")
        check('molt: la botiga dura més de sis setmanes', not heavy['all'] or heavy['all'] > 42, str(heavy['all']))
        check('repetir sempre la mateixa dona menys de la meitat', farm['played'] < heavy['played'] * .5, f"{farm['played']} / {heavy['played']}")
        await b.close()
    print('FAILS', len(fails), fails)

asyncio.run(main())
