"""(v2.29) El que es compra per a la casa hi és sempre: comprar i triar habitació, ajuntar dos dispositius sense perdre cap moble
i recuperar els que s'havien perdut amb versions anteriors.
Ús: OM_URL=http://localhost:8001/index.html CHROME=/ruta/chrome python3 house_buy.py  → FAILS 0
SHOTS=carpeta desa captures de la compra a cada mida."""
import asyncio, os
from playwright.async_api import async_playwright
URL = os.environ.get('OM_URL', 'http://localhost:8001/index.html')
BROWSER = {'executable_path': os.environ['CHROME']} if os.environ.get('CHROME') else {'channel': 'chrome'}
SHOTS = os.environ.get('SHOTS')
VIEWS = [(1512, 945), (1180, 820), (820, 1180), (393, 852), (852, 393)]
fails = []
def check(name, cond, extra=''):
    print(('OK   ' if cond else 'FAIL ') + name, '' if cond else extra)
    if not cond: fails.append(name)
MERGE = """() => {
  const U = OM.util, S = OM.schema, M = OM.merge, z = S.defaultState(); z.wallet.coins = 200;
  const it = (id, x, r) => ({ id, x, y: 60, placed: true, r: r || 0 });
  z.inventory.owned.push('furn-3'); z.inventory.house.items = [it('furn-3', 10)];
  const buy = (s, id, x, r) => { s.wallet.coins -= 45; if (!s.inventory.owned.includes(id)) s.inventory.owned.push(id); s.inventory.house.items.push(it(id, x, r)); return s; };
  const ids = (s) => s.inventory.house.items.map((i) => i.id).sort().join();
  const room = U.clone(z); room.inventory.house.room = 2;
  const sofa = buy(U.clone(z), 'furn-0', 50, 1), bed = buy(U.clone(z), 'furn-1', 30, 1), sofa2 = buy(U.clone(z), 'furn-0', 20, 0);
  const moved = U.clone(z); moved.inventory.house.items[0].x = 77;
  const walls = U.clone(z), floors = U.clone(z); walls.inventory.house.rooms = { 1: { wall: 'wall-sea' } }; floors.inventory.house.rooms = { 2: { floor: 'floor-sand' } };
  const lost = S.defaultState(); lost.inventory.owned.push('furn-0', 'furn-l3', 'hat-party'); lost.egg.hatched = { cr1: 5 };
  const rec = S.sanitize(U.clone(lost)), again = S.sanitize(U.clone(rec)), both = M(null, S.sanitize(U.clone(lost)), S.sanitize(U.clone(lost)));
  // Dos dispositius que compren coses diferents i sincronitzen per torns: s'han d'estabilitzar.
  const dev = [z, z].map((s) => ({ s: U.clone(s), base: U.clone(z) })); let cloud = U.clone(z), ups = 0;
  buy(dev[0].s, 'furn-3', 33); buy(dev[0].s, 'furn-0', 50, 1); buy(dev[1].s, 'furn-1', 30, 1); buy(dev[1].s, 'furn-3', 44);
  for (let i = 0; i < 12; i++) { const d = dev[i % 2]; d.s = M(d.base, d.s, cloud); if (!M.equal(d.s.inventory, cloud.inventory)) { cloud = U.clone(d.s); if (i > 3) ups++; } d.base = U.clone(cloud); }
  const c1 = U.clone(z), c2 = U.clone(z); c1.inventory.house.items.push(it('crea-cr1', 40)); c2.inventory.house.items.push(it('crea-cr1', 60));
  const odd = S.defaultState(); odd.egg.hatched = [1, 2]; const oddN = S.sanitize(odd).inventory.house.items.length;
  return { ups, turns: ids(cloud), egg: ids(M(z, c1, c2)), oddN, room: [ids(M(z, room, sofa)), ids(M(z, sofa, room)), M(z, room, sofa).wallet.coins], two: ids(M(z, sofa, bed)), same: ids(M(z, sofa, sofa2)),
    nobase: ids(M(null, sofa, bed)), moved: [M(z, moved, sofa), M(z, sofa, moved)].map((m) => m.inventory.house.items.find((i) => i.id === 'furn-3').x),
    idem: M.equal(M(z, z, sofa).inventory, sofa.inventory) && M.equal(M(z, sofa, z).inventory, sofa.inventory), rooms: Object.keys(M(z, walls, floors).inventory.house.rooms).join(),
    rec: ids(rec), again: M.equal(rec.inventory, again.inventory), both: ids(both), clean: S.sanitize(U.clone(sofa)).inventory.house.items.length }; }"""
SETUP = """() => OM.store.change(s => { s.profile.nameSet = true; s.profile.grade = 'i4'; s.profile.gradeSet = true; s.settings.autoInstructions = false; s.wallet.coins = 300;
  s.inventory.house.room = 2; s.inventory.house.items = ['furn-3','furn-4','furn-6'].map((id, i) => ({ id, x: 45 + i, y: 55 + i, placed: true, r: 1 })); if (!s.inventory.owned.includes('furn-3')) s.inventory.owned.push('furn-3', 'furn-4', 'furn-6'); }, { now: true })"""
async def buy(pg):
    await pg.evaluate("OM.ui.go('shop', { tab: 'house' })"); await pg.wait_for_timeout(300)
    await pg.click('.shopitem[data-id="furn-0"]'); await pg.click('#overlay .btn.primary'); await pg.wait_for_selector('.place-modal')
async def main():
    async with async_playwright() as p:
        br = await p.chromium.launch(**BROWSER)
        for n, (w, h) in enumerate(VIEWS):
            t = '%dx%d: ' % (w, h); errs = []
            pg = await br.new_page(viewport={'width': w, 'height': h}); pg.on('pageerror', lambda e: errs.append(str(e)))
            await pg.goto(URL); await pg.wait_for_function("window.OM && OM.store && OM.store.state && OM.ui.currentName"); await pg.wait_for_timeout(1500)
            if not n:
                r = await pg.evaluate(MERGE)
                check('fusió: un canvia d\'habitació i l\'altre compra', r['room'] == ['furn-0,furn-3', 'furn-0,furn-3', 155], r['room'])
                check('fusió: cadascun compra una cosa', r['two'] == 'furn-0,furn-1,furn-3', r['two'])
                check('fusió: tots dos compren el mateix', r['same'] == 'furn-0,furn-0,furn-3', r['same'])
                check('fusió sense base', r['nobase'] == 'furn-0,furn-1,furn-3', r['nobase'])
                check('fusió: es respecta el que s\'ha mogut', r['moved'] == [77, 77], r['moved'])
                check('per torns, deixa de pujar i no es perd res', r['ups'] == 0 and r['turns'] == 'furn-0,furn-1,furn-3,furn-3,furn-3', (r['ups'], r['turns']))
                check('la criatura del mateix ou no es repeteix', r['egg'] == 'crea-cr1,furn-3', r['egg']); check('dades malmeses no inventen criatures', r['oddN'] == 0, r['oddN'])
                check('fusió idempotent', r['idem']); check('fusió: parets i terres de cada habitació', r['rooms'] == '1,2', r['rooms'])
                check('es recupera el que s\'havia perdut', r['rec'] == 'crea-cr1,furn-0,furn-l3', r['rec'])
                check('recuperar dos cops no duplica', r['again'] and r['both'] == r['rec'] and r['clean'] == 2, r)
            await pg.evaluate(SETUP); await buy(pg)
            if SHOTS: await pg.screenshot(path=os.path.join(SHOTS, 'buy_%dx%d_a.png' % (w, h)))
            check(t + 'les tres habitacions es veuen senceres', await pg.evaluate("[...document.querySelectorAll('.place-modal .modal-btns .btn')].filter(b => { const r = b.getBoundingClientRect(); return r.top >= 0 && r.left >= 0 && r.bottom <= innerHeight && r.right <= innerWidth; }).length") == 3)
            await pg.click('.place-modal .btn[data-i="1"]'); await pg.wait_for_timeout(500)
            s = await pg.evaluate("({ sc: document.body.dataset.screen, h: OM.store.state.inventory.house, c: OM.store.state.wallet.coins })")
            it = s['h']['items'][-1]
            check(t + 'va al dormitori i s\'hi va', s['sc'] == 'house' and s['h']['room'] == 1 and it['id'] == 'furn-0' and it['r'] == 1 and it['placed'] and s['c'] == 255, s)
            check(t + 'el sofà es veu, triat i sense res a sobre', await pg.evaluate("(() => { const b = document.querySelector('.furn.sel'), a = b && b.getBoundingClientRect(), q = document.querySelector('.room').getBoundingClientRect(); if (!b || a.left < q.left - 4 || a.right > q.right + 4 || a.top < q.top - 4 || a.bottom > q.bottom + 4) return false; const c = b.getBoundingClientRect(); return c.top >= 0 && c.bottom <= innerHeight && b.contains(document.elementFromPoint(c.left + c.width / 2, c.top + c.height / 2)); })()"))
            if SHOTS: await pg.screenshot(path=os.path.join(SHOTS, 'buy_%dx%d_b.png' % (w, h)))
            # Tancar la finestra: el moble ja és comprat i es continua a la botiga.
            await buy(pg); await pg.keyboard.press('Escape'); await pg.wait_for_timeout(300)
            s = await pg.evaluate("({ sc: document.body.dataset.screen, n: OM.store.state.inventory.house.items.length, c: OM.store.state.wallet.coins, t: document.querySelector('.wallet').textContent })")
            check(t + 'tancar la finestra no perd el moble', s['sc'] == 'shop' and s['n'] == 5 and s['c'] == 210 and '210' in s['t'], s)
            # Arriba una altra còpia del núvol amb la finestra oberta: no es mou un moble que no toca.
            await buy(pg); await pg.evaluate("OM.store.state.inventory.house.items.splice(3)"); await pg.click('.place-modal .btn[data-i="2"]'); await pg.wait_for_timeout(300)
            check(t + 'la còpia canvia amb la finestra oberta', await pg.evaluate("document.body.dataset.screen === 'shop' && OM.store.state.inventory.house.items.every((i) => i.r === 1)"))
            check(t + 'sense errors', not errs, errs); await pg.close()
        await br.close()
    print('FAILS', len(fails), fails)
asyncio.run(main())
