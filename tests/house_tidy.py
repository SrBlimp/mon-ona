"""(v2.15) La casa: habitacions (sala, dormitori, jardí), «🧹 Endreçar» (en files, sense solapar-se ni tapar en Marrac),
«🎲 Barrejar», «↩️ Desfer» i portar un objecte a una altra habitació.
Ús: OM_URL=http://localhost:8001/index.html CHROME=/ruta/chrome python3 house_tidy.py  → Problemes: 0
SHOTS=carpeta desa captures abans/després a cada mida."""
import asyncio, os, sys
from playwright.async_api import async_playwright
URL = os.environ.get('OM_URL', 'http://localhost:8001/index.html')
BROWSER = {'executable_path': os.environ['CHROME']} if os.environ.get('CHROME') else {'channel': 'chrome'}
SHOTS = os.environ.get('SHOTS')
VIEWS = [(1512, 945), (1180, 820), (820, 1180), (393, 852), (852, 393)]
# Objectes amuntegats al mig (com quan es compren): mobles de terra, de paret, repetits, criatures i algun a la capsa.
SETUP = """(n) => OM.store.change(s => { s.profile.nameSet = true; s.profile.grade = 'i4'; s.profile.gradeSet = true; s.settings.autoInstructions = false;
  const ids = ['furn-l0','furn-l3','furn-l6','furn-l12','furn-l3','furn-s1','furn-s0','crea-cr9','crea-cr1','furn-l9','furn-l18','furn-l20','furn-s14','furn-l0','furn-l24','crea-cr5','furn-l15','furn-l7','furn-l11','furn-l22'];
  s.inventory.house.room = 0; s.inventory.house.rooms = {}; s.inventory.house.items = ids.slice(0, n).map((id, i) => ({ id, x: 45 + (i % 5), y: 55 + (i % 4), placed: i % 3 !== 0 }));
}, {now: true})"""
RECTS = """() => { const r = document.querySelector('.room').getBoundingClientRect();
  const furn = [...document.querySelectorAll('.room .furn')].map(b => { const q = b.getBoundingClientRect(); return [q.left, q.top, q.right, q.bottom]; });
  const m = document.querySelector('.r-mascot').getBoundingClientRect();
  return { room: [r.left, r.top, r.right, r.bottom], furn, mascot: [m.left, m.top, m.right, m.bottom] }; }"""
def inter(a, b):
    w = min(a[2], b[2]) - max(a[0], b[0]); h = min(a[3], b[3]) - max(a[1], b[1])
    return max(0, w) * max(0, h)
def area(a): return (a[2] - a[0]) * (a[3] - a[1])
async def main():
    bad = []
    async with async_playwright() as p:
        br = await p.chromium.launch(**BROWSER)
        for w, h in VIEWS:
            for n in (8, 20):
                pg = await br.new_page(viewport={'width': w, 'height': h})
                await pg.goto(URL); await pg.wait_for_timeout(4000)
                await pg.evaluate(SETUP, n); await pg.evaluate("OM.ui.go('house')"); await pg.wait_for_timeout(400)
                tag = '%dx%d_%d' % (w, h, n)
                before = await pg.evaluate("JSON.stringify(OM.store.state.inventory.house.items)")
                if await pg.locator('#untidy').count(): bad.append((tag, 'desfer abans d\'endreçar'))
                if SHOTS: await pg.screenshot(path=os.path.join(SHOTS, 'tidy_%s_a.png' % tag))
                await pg.click('#tidy'); await pg.wait_for_timeout(900)
                st = await pg.evaluate("OM.store.state.inventory.house.items")
                if len(st) != n or not all(i['placed'] for i in st): bad.append((tag, 'no tots posats', len(st)))
                g = await pg.evaluate(RECTS)
                for i, a in enumerate(g['furn']):
                    if a[0] < g['room'][0] - 4 or a[2] > g['room'][2] + 4 or a[1] < g['room'][1] - 4 or a[3] > g['room'][3] + 4: bad.append((tag, 'fora', i))
                    if inter(a, g['mascot']) > 0.25 * area(a): bad.append((tag, 'tapa el drac', i))
                    for j in range(i):
                        if inter(a, g['furn'][j]) > 0.2 * area(a): bad.append((tag, 'solapats', j, i))
                if SHOTS: await pg.screenshot(path=os.path.join(SHOTS, 'tidy_%s_b.png' % tag))
                if not await pg.locator('#untidy').count(): bad.append((tag, 'sense desfer'))
                # Desfer torna exactament a com era, i el botó desapareix (un sol pas).
                once = await pg.evaluate("JSON.stringify(OM.store.state.inventory.house.items)")
                await pg.click('#untidy'); await pg.wait_for_timeout(900)
                if await pg.evaluate("JSON.stringify(OM.store.state.inventory.house.items)") != before: bad.append((tag, 'desfer'))
                if await pg.locator('#untidy').count(): bad.append((tag, 'desfer encara hi és'))
                # Tornar a endreçar dona el mateix (és estable).
                await pg.click('#tidy'); await pg.wait_for_timeout(900)
                if await pg.evaluate("JSON.stringify(OM.store.state.inventory.house.items)") != once: bad.append((tag, 'no estable'))
                # Guardar un objecte a la capsa treu el «Desfer».
                await pg.click('.room .furn[data-i="0"]'); await pg.click('#store-it'); await pg.wait_for_timeout(300)
                if await pg.locator('#untidy').count(): bad.append((tag, 'desfer després de moure'))
                # Barrejar: tots dins, sense trepitjar-se ni tapar el drac.
                await pg.click('#mix'); await pg.wait_for_timeout(900)
                g = await pg.evaluate(RECTS)
                for i, a in enumerate(g['furn']):
                    if inter(a, g['mascot']) > 0.25 * area(a): bad.append((tag, 'barrejar tapa el drac', i))
                    for j in range(i):
                        if inter(a, g['furn'][j]) > 0.2 * area(a): bad.append((tag, 'barrejar solapats', j, i))
                # Portar un objecte al dormitori: hi és, i a la sala n'hi ha un menys.
                await pg.click('.room .furn[data-i="1"]'); await pg.click('[data-to="1"]'); await pg.wait_for_timeout(300)
                if await pg.evaluate("OM.store.state.inventory.house.items[1].r") != 1: bad.append((tag, 'portar'))
                if await pg.locator('.room .furn').count() != n - 1: bad.append((tag, 'sala després de portar'))
                await pg.click('#rn-next'); await pg.wait_for_timeout(300)
                st = await pg.evaluate("[OM.store.state.inventory.house.room, document.querySelectorAll('.room .furn').length, !!document.querySelector('.room .furn[data-i=\"1\"]')]")
                if st != [1, 1, True]: bad.append((tag, 'dormitori', st))
                # La paret del dormitori és seva: la sala no canvia.
                await pg.click('[data-wall="wall-sky"]'); await pg.wait_for_timeout(200)
                st = await pg.evaluate("[OM.store.state.inventory.house.wall, OM.store.state.inventory.house.rooms[1].wall]")
                if st != ['wall-sky', 'wall-sky']: bad.append((tag, 'paret', st))
                await pg.click('#rn-prev'); await pg.click('#rn-prev'); await pg.wait_for_timeout(300)
                if await pg.evaluate("OM.store.state.inventory.house.room") != 2: bad.append((tag, 'fletxes'))
                if SHOTS: await pg.screenshot(path=os.path.join(SHOTS, 'tidy_%s_c.png' % tag))
                # Res perdut: el total d'objectes és el mateix.
                if await pg.evaluate("OM.store.state.inventory.house.items.length") != n: bad.append((tag, 'objectes perduts'))
                await pg.close()
        await br.close()
    print('Problemes:', bad or 0)
    sys.exit(1 if bad else 0)
asyncio.run(main())
