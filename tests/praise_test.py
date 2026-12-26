"""Elogis d'en Marrac (v2.26): femení i masculí, ca/en, propis de cada món, sense «voler» i sense repetir-se de seguida.
Ús: OM_URL=http://localhost:8001/index.html python3 praise_test.py (app amb config.js buit)."""
import asyncio, os, re
from playwright.async_api import async_playwright
BROWSER = {'executable_path': os.environ['CHROME']} if os.environ.get('CHROME') else {'channel': 'chrome'}
URL = os.environ.get('OM_URL', 'http://localhost:8001/index.html')
JS = """([g, en, area]) => { const p = OM.store.state.profile; p.gender = g; p.name = 'Pau$&';
  return Array.from({ length: 900 }, () => OM.mascot.praise(en, area)); }"""

async def main():
    fails = []
    def check(n, ok, extra=''):
        print('OK  ' if ok else 'FAIL', n, '' if ok else extra)
        if not ok: fails.append(n)
    async with async_playwright() as p:
        b = await p.chromium.launch(**BROWSER); pg = await b.new_page()
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(URL); await pg.wait_for_function('window.OM && OM.store && OM.store.state && OM.mascot')
        areas = await pg.evaluate('OM.curriculum.AREAS')
        base = {}
        for g in 'fm':
            for en in (False, True):
                base[g, en] = {x['text'] for x in await pg.evaluate(JS, [g, en, None])}
        check('catala: 32 frases', len(base['f', False]) == 32, str(len(base['f', False])))
        check('angles: 24 frases', len(base['f', True]) == 24, str(len(base['f', True])))
        every = set().union(*base.values())
        for a in areas:
            for g in 'fm':
                for en in (False, True):
                    r = await pg.evaluate(JS, [g, en, a]); t = [x['text'] for x in r]; every |= set(t)
                    if len(set(t) - base[g, en]) != 2: check(f'{a} {g} en={en}: dues frases propies', False, str(set(t) - base[g, en]))
                    if any(t[i] in t[max(0, i - 12):i] for i in range(len(t))): check(f'{a}: no es repeteix de seguida', False)
                    if any(x['lang'] != ('en' if en else 'ca') for x in r): check(f'{a}: llengua', False)
        sh = [x['text'] for x in await pg.evaluate(JS.replace('(en, area)', '(en, area, true)'), ['f', False, 'math'])]
        check('curts quan després s\'explica la resposta', max(map(len, sh)) <= 22 and len(set(sh)) > 12)
        check('nena / nen', 'Ets una gran investigadora!' in base['f', False] and 'Ets un gran investigador!' in base['m', False]
              and not any('una gran' in x for x in base['m', False]) and 'Ets una gran detectiva!' in every)
        check('cap marca sense substituir', not [x for x in every if re.search(r'[{}|]', x)])
        check('el nom surt tal com es', any('Pau$&' in x for x in every))
        check('sense «voler»', not [x for x in every if re.search(r'\b(vols?|voler|vull|volem)\b', x, re.I)])
        check('frases curtes', max(map(len, every)) <= 42, max(every, key=len))
        check('cap error', not errs, str(errs))
        await b.close()
    print('FAILS', len(fails), fails)
    raise SystemExit(bool(fails))
asyncio.run(main())
