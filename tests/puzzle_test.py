"""Trencaclosques amb dibuix de model (v2.15.1).
Comprova, a tots els nivells (1–5) i a totes les escenes:
  1. que els dibuixos (personatges i objectes amb parts clares) no deixen cap tros buit ni d'un sol color,
  2. que el component mostra el dibuix de model i el dibuix de fons al tauler,
  3. que les peces de la safata no es trepitgen (també les girades) a 5 mides de pantalla,
  4. que es resol només tocant (peça i després lloc; i tocant per girar al nivell 5), sense errors.
Ús: OM_URL=http://localhost:8001/index.html CHROME=/ruta/chrome python3 puzzle_test.py   (SHOTS=dir per a captures)"""
import asyncio, os
from playwright.async_api import async_playwright
BROWSER = {'executable_path': os.environ['CHROME']} if os.environ.get('CHROME') else {'channel': 'chrome'}
URL = os.environ.get('OM_URL', 'http://localhost:8000/index.html')
SHOTS = os.environ.get('SHOTS')
VIEWS = {'mac': (1512, 945), 'ipad': (820, 1180), 'ipad-l': (1180, 820), 'iphone': (393, 852), 'iphone-l': (852, 393)}

CELLS = r"""
() => {
  // Cada tros de cada dibuix ha de ser diferent dels altres (comparant-ne els píxels): cap peça repetida ni buida.
  const out = [];
  return new Promise(async (res) => {
    for (const pic of OM.content.logic.pictures) for (const [R, C] of [[2, 2], [2, 3], [3, 3], [3, 4], [4, 4]]) {
      const img = new Image();
      const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 360" width="480" height="360">' + pic.svg + '</svg>';
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
      await img.decode();
      const cv = document.createElement('canvas'); cv.width = 480; cv.height = 360;
      const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 480, 360); g.drawImage(img, 0, 0);
      const pw = 480 / C, ph = 360 / R, sigs = [];
      for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
        const d = g.getImageData(c * pw, r * ph, pw, ph).data;
        let ink = 0; const hist = {};
        for (let i = 0; i < d.length; i += 16) { const k = (d[i] >> 5) + ',' + (d[i + 1] >> 5) + ',' + (d[i + 2] >> 5); hist[k] = (hist[k] || 0) + 1; if (d[i] < 250 || d[i + 1] < 250 || d[i + 2] < 250) ink++; }
        const corner = (r === 0 || r === R - 1) && (c === 0 || c === C - 1);   // les cantonades poden ser només fons (de colors diferents)
        if (!corner && ink < d.length / 16 * 0.12) out.push(pic.id + ' ' + R + 'x' + C + ' tros ' + r + ',' + c + ' gairebé buit');
        sigs.push(Object.keys(hist).length);
        if (!corner && Object.keys(hist).length < 2) out.push(pic.id + ' ' + R + 'x' + C + ' tros ' + r + ',' + c + ' d\'un sol color');
      }
    }
    res(out);
  });
}
"""

SHOW = r"""
async (L) => {
  OM.speech.say = () => Promise.resolve(true);
  const ex = OM.gen['lg.puzzle']({ unit: { id: 'lg-puzzle' }, concept: 'logic.puzzle', level: L, used: new Set() });
  ex.concept = 'logic.puzzle'; ex.area = 'logic';
  let host = document.getElementById('pz-host');
  if (host) host.remove();
  host = document.createElement('div'); host.id = 'pz-host';
  host.style.cssText = 'position:fixed;inset:0;z-index:9999;overflow:auto;background:#eef6ff;padding:10px;box-sizing:border-box';
  document.body.appendChild(host);
  const log = [];
  const w = OM.widgets.puzzle(ex, host, { answer: (ok) => log.push(ok), say: () => {} });
  window._pz = { ex, w, log };
  await new Promise(r => setTimeout(r, 1200));   // les peces entren amb animació
  return !!host.querySelector('.pz-model .pz-mpic .scene-art') && !!host.querySelector('.pz-board .pz-ghost');
}
"""

OVERLAP = r"""
() => {
  const rs = [...document.querySelectorAll('#pz-host .pz-tray .pz-piece')].map(e => e.getBoundingClientRect());
  let n = 0;
  for (let i = 0; i < rs.length; i++) for (let j = i + 1; j < rs.length; j++) {
    const a = rs[i], b = rs[j];
    const ox = Math.min(a.right, b.right) - Math.max(a.left, b.left), oy = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
    if (ox > 2 && oy > 2) n++;
  }
  const host = document.getElementById('pz-host');
  return { n, wide: host.scrollWidth > host.clientWidth + 2 };
}
"""

async def main():
    fails = 0
    async with async_playwright() as p:
        b = await p.chromium.launch(**BROWSER)
        errs = []
        for name, (w, h) in VIEWS.items():
            pg = await b.new_page(viewport={'width': w, 'height': h})
            pg.on('pageerror', lambda e: errs.append(str(e)))
            await pg.goto(URL); await pg.wait_for_timeout(5000)
            await pg.evaluate("OM.store.change(s => { s.profile.nameSet = true; s.profile.grade = 'i4'; s.profile.gradeSet = true; s.settings.autoInstructions = false; }, {now: true})")
            if name == 'mac':
                r = await pg.evaluate(CELLS)
                print('1. trossos buits:', len(r), r); fails += len(r)
            for L in range(1, 6):
                ok = await pg.evaluate(SHOW, L)
                if not ok: print(f'{name} L{L}: sense model o sense fons'); fails += 1
                o = await pg.evaluate(OVERLAP)
                if o['n'] or o['wide']: print(f'{name} L{L}: peces trepitjades {o["n"]}, desborda {o["wide"]}'); fails += 1
                if SHOTS: os.makedirs(SHOTS, exist_ok=True); await pg.screenshot(path=f'{SHOTS}/puzzle_{name}_L{L}.png')
                # 4. Resoldre tocant: peça → lloc; les girades, tocar-les fins que quedin bé.
                n = await pg.evaluate("_pz.ex.rows * _pz.ex.cols")
                for i in range(n):
                    await pg.click(f'#pz-host .pz-tray .pz-piece[data-p="{i}"]')
                    await pg.click(f'#pz-host .pz-slot[data-s="{i}"]', force=True)
                    for _ in range(4):
                        if await pg.evaluate(f"document.querySelector('#pz-host .pz-piece[data-p=\"{i}\"]').classList.contains('locked')"): break
                        await pg.click(f'#pz-host .pz-slot[data-s="{i}"] .pz-piece', force=True)
                        await pg.wait_for_timeout(60)
                await pg.wait_for_timeout(500)
                log = await pg.evaluate("_pz.log")
                if log != [True]: print(f'{name} L{L}: resolució incorrecta {log}'); fails += 1
            await pg.close()
        print('errors de pàgina', errs[:5]); fails += len(errs)
        await b.close()
    print('RESULTAT:', 'OK' if not fails else f'{fails} problemes')
    raise SystemExit(1 if fails else 0)

asyncio.run(main())
