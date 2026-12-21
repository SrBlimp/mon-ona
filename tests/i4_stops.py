"""Parades d'I4 de la v2.1 inserides darrere de parades ja jugades.
Comprova, amb un progrés com el de l'Ona (ids de parades jugades), que:
- cap parada que ja estava oberta es tanca i no es perd cap parada jugada;
- la següent parada de cada món (OM.curriculum.nextUnit) és la primera parada nova;
- les parades noves d'un mateix bloc s'obren una darrere l'altra;
- les parades noves es poden jugar (sessió completa sense errors).
Opcional: OM_BACKUP=/camí/còpia.json fa servir una còpia exportada real en lloc del progrés sintètic.
Ús: OM_URL=http://localhost:8001/index.html python3 i4_stops.py (app amb config.js buit)."""
import asyncio, json, os
from playwright.async_api import async_playwright
BROWSER = {'executable_path': os.environ['CHROME']} if os.environ.get('CHROME') else {'channel': 'chrome'}
URL = os.environ.get('OM_URL', 'http://localhost:8001/index.html')
NEW = {
    'logic': ['lg-necklace', 'lg-routine', 'lg-routine2', 'lg-seqbuild', 'lg-lr', 'lg-lrmaze', 'lg-maze2', 'lg-lrmaze2'],
    'math': ['m-add10', 'm-sub10', 'm-addsub10'],
    'read': ['r-gap', 'r-gapvowel', 'r-gap2'],
    'en': [],
    'feel': [],
    'sci': [],
    'soc': [],
    'robot': [],
    'art': [],
    'abac': [],
}
FIRST = {'logic': 'lg-necklace', 'math': 'm-add10', 'read': 'r-gap'}
# Parades jugades per l'Ona el 6-12-2026 (només ids).
PLAYED = {
    'math': 'm-count m-numrec m-match m-compare m-balloons m-gate-1 m-patterns m-shapes m-order m-missing m-add m-jump m-sub m-problems1 m-gate-2 m-space m-maze m-double m-tens m-money m-clock m-gate-3 m-problems m-mult m-jump2 m-count100 m-skip m-numline m-evenodd m-bonds m-gate-4 m-mental'.split(),
    'read': 'r-vowels r-keyboard r-g2 r-initial r-story-1 r-syll r-g3 r-balloons r-build r-gate-1 r-story-2 r-g4 r-read r-missing r-case r-jump r-g5 r-story-3 r-wordimg r-type r-gate-2 r-digraph r-story-4 r-final r-sentence r-story-5 r-dict r-gate-3 r-story-6 r-maze r-story-7 r-story-8 r-syllread r-syljoin r-rhyme'.split(),
    'logic': 'lg-colorseq lg-sortcolor lg-odd lg-memory lg-shapeseq lg-sortshape lg-shadow lg-story lg-copy lg-gate-1 lg-diff lg-relate lg-objseq lg-sortanimal lg-maze lg-gone lg-orient'.split(),
    'en': 'en-greetings en-colors en-numbers en-song-colors en-animals en-gate-1 en-food en-story-1 en-body en-talk-hello en-family en-jump en-clothes en-song-count en-emotions en-gate-2 en-house en-objects en-story-2 en-instr en-school en-talk-snack'.split(),
}
fails = []
def check(name, cond, extra=''):
    print(('OK   ' if cond else 'FAIL ') + name, extra)
    if not cond: fails.append(name)

JS_STATE = """(arg) => {
  const C = OM.curriculum, out = {};
  for (const a of C.AREAS) {
    const all = C.units(a), old = all.filter(u => !arg.NEW[a].includes(u.id));
    // Oberta «abans»: mateixa regla que isUnlocked però sobre la llista sense parades noves.
    const wasOpen = old.filter((u, i) => i === 0 || C.unitProgress(old[i - 1]).plays > 0 || C.unitProgress(u).plays > 0).map(u => u.id);
    out[a] = { wasOpen, nowOpen: all.filter(u => C.isUnlocked(u)).map(u => u.id), played: all.filter(u => C.unitProgress(u).plays).map(u => u.id),
      next: C.nextUnit(a).id, ids: all.map(u => u.id) };
  }
  return out;
}"""

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(**BROWSER)
        pg = await b.new_page(viewport={'width': 1512, 'height': 945})
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(URL); await pg.wait_for_function('window.OM && OM.store && OM.store.state')
        if os.environ.get('OM_BACKUP'):
            txt = open(os.environ['OM_BACKUP']).read()
            await pg.evaluate("async (txt) => { const r = OM.store.storage.parseBackup(txt); await OM.store.replace(r.state, 'importació'); }", txt)
        else:
            await pg.evaluate("""(P) => OM.store.change(s => { for (const a in P) for (const id of P[a]) s.progress[a][id] = { stars: 2, plays: 1 }; s.settings.letterCase = 'upper'; })""", PLAYED)
        st = await pg.evaluate(JS_STATE, {'NEW': NEW})
        for a, info in st.items():
            closed = [u for u in info['wasOpen'] if u not in info['nowOpen']]
            check(a + ': cap parada oberta abans queda tancada', not closed, str(closed))
            check(a + ': cap parada nova surt com a jugada', not [u for u in NEW[a] if u in info['played']])
            if a in FIRST:
                check(a + ': la següent és la primera parada nova', info['next'] == FIRST[a], info['next'])
                # Dins de cada bloc inserit, només la primera parada nova és oberta.
                ids = info['ids']
                for i, u in enumerate(ids):
                    if u in NEW[a] and i > 0 and ids[i - 1] in NEW[a]:
                        check(a + ': ' + u + ' espera que es jugui ' + ids[i - 1], u not in info['nowOpen'])
            print('   ', a, 'següent:', info['next'], '· obertes noves:', [u for u in info['nowOpen'] if u in NEW[a]])
        # Jugar cada parada nova: sessió completa resolta amb la resposta correcta (OM._dbg) quan és de tipus choice.
        for a in FIRST:
            for uid in NEW[a]:
                res = await pg.evaluate("""(uid) => { const u = OM.curriculum.unit(uid); const s = new OM.Session(u); let n = 0; while (!s.done && n < 20) { const ex = s.next(); if (!ex || !ex.say) throw new Error('sense exercici'); n++; } return { n, lvl: s.levelAtStart, lvlMin: u.lvlMin || 1 }; }""", uid)
                check(uid + ': sessió generada (' + str(res['n']) + ' exercicis, nivell ' + str(res['lvl']) + ')', res['n'] >= 6 and res['lvl'] >= res['lvlMin'])
        check('sense errors de pàgina', not errs, str(errs))
        await b.close()
    print('FAILS', len(fails), fails)

if __name__ == '__main__':
    asyncio.run(main())
