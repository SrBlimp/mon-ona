"""Temes de l'àlbum (v2.14): clàssic, superherois i futbol; tria d'equip (cercador amb sobrenoms, Andorra), carta especial de
pàgina plena, resultat amb heroi/cromo nou, noms únics per món, dades antigues i fusió; sense «voler»; captures a SHOTS.
Ús: OM_URL=http://localhost:8001/index.html python3 album_themes_test.py (app amb config.js buit)."""
import asyncio, os, re
from playwright.async_api import async_playwright
BROWSER = {'executable_path': os.environ['CHROME']} if os.environ.get('CHROME') else {'channel': 'chrome'}
URL = os.environ.get('OM_URL', 'http://localhost:8001/index.html')
OUT = os.environ.get('SHOTS', os.path.dirname(os.path.abspath(__file__)))
fails = []
def check(name, cond, extra=''):
    print(('OK   ' if cond else 'FAIL ') + name, extra)
    if not cond: fails.append(name)

VOLER = re.compile(r"\b(vull|vols|vol|volem|voleu|volen|voler|vulgui|vulguis)\b", re.I)
FINISH = """(id) => { const u = OM.curriculum.unit(id); const res = OM.rewards.finish({ unit: u, area: u.area, kind: 'lesson', concept: u.concept, n: 6, first: 6 });
  OM.ui.go('result', { res, unit: u }); return { sticker: res.sticker, stickerUnit: res.stickerUnit }; }"""
VIEWS = [('1512', 1512, 945), ('820', 820, 1180), ('393', 393, 852), ('852', 852, 393)]

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(**BROWSER)
        pg = await b.new_page(viewport={'width': 1512, 'height': 945})
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(URL); await pg.wait_for_selector('#go, #kid-name')
        await pg.evaluate("""OM.store.change(s => { s.profile.name = 'Ona'; s.profile.nameSet = true; s.profile.grade = 'i4'; s.profile.gradeSet = true; }, { now: true });
          OM.bus.on('speech:start', d => (window._said = window._said || []).push(d.text)); OM.ui.go('home')""")
        await pg.wait_for_selector('.world-card')
        st = await pg.evaluate("OM.store.state.settings")
        check('valors per defecte: clàssic, equip verd', st.get('albumTheme') == 'classic' and st.get('team') == 'g-green' and st.get('teamName') == '', str({k: st.get(k) for k in ('albumTheme', 'team', 'teamName', 'albumLook')}))

        # Noms únics dins de cada món (herois i jugadors)
        dup = await pg.evaluate("""(() => { const A = OM.albumArt, C = OM.curriculum, out = [];
          C.AREAS.forEach(a => { const us = C.worlds[a].units; const h = new Set(us.map(u => A.heroOf(u).ca)), f = new Set(us.map(u => A.playerOf(u).name));
            if (h.size < Math.min(us.length, 160)) out.push(a + ' herois ' + h.size + '/' + us.length); if (f.size < us.length) out.push(a + ' jugadors ' + f.size + '/' + us.length); }); return out; })()""")
        check('noms d\'herois i jugadors únics dins de cada món', not dup, str(dup))

        # Adhesius: 7 de la 1a pàgina de matemàtiques i la 1a pàgina de lectura plena
        ids = await pg.evaluate("""(() => { const R = OM.rewards; const m = R.pages('math', 'i4')[0].units.map(u => u.id), r = R.pages('read', 'i4')[0].units.map(u => u.id);
          return { m, r }; })()""")
        res = await pg.evaluate(FINISH, ids['m'][0])
        await pg.wait_for_selector('.result')
        check('clàssic: resultat amb «Adhesiu nou!»', 'adhesiu nou' in (await pg.inner_text('.rgains')).lower() and await pg.locator('.acgain').count() == 0)
        check('resultat: stickerUnit', res['stickerUnit'] == ids['m'][0], str(res))
        await pg.evaluate("""(ids) => OM.store.change(s => { ids.m.slice(1, 7).forEach(i => s.stickers[i] = Date.now()); ids.r.forEach(i => s.stickers[i] = Date.now()); }, { now: true })""", ids)
        await pg.evaluate("OM.ui.go('trophies', { tab: 'album', world: 'math' })"); await pg.wait_for_selector('.alb-page')
        check('clàssic: àlbum d\'adhesius com abans', await pg.locator('.stk.acb').count() == 0 and await pg.locator('.stk.got').count() >= 7)

        # Superherois
        await pg.evaluate("OM.store.change(s => { s.settings.albumTheme = 'heroes'; }, { now: true }); OM.ui.go('trophies', { tab: 'album', world: 'math' })")
        await pg.wait_for_selector('.album.cards')
        first = pg.locator('.alb-page', has=pg.locator('[data-u="' + ids['m'][0] + '"]'))
        n_cards = await first.locator('.stk.acb.got .alcard').count(); n_ghost = await first.locator('.stk.acb.ghost').count()
        check('herois: 7 cartes i la resta en ombra + carta especial pendent', n_cards == 7 and n_ghost == len(ids['m']) - 7 + 1, f'{n_cards} {n_ghost}')
        await first.scroll_into_view_if_needed(); await pg.wait_for_timeout(300); await pg.screenshot(path=os.path.join(OUT, 'album_heroes_1512.png'))
        await first.locator('.stk.acb.got').first.click(); await pg.wait_for_timeout(200)
        said = await pg.evaluate("(window._said || []).slice(-1)[0] || ''")
        check('herois: tocar una carta diu el nom i el poder', '!' in said and len(said) > 10, said)
        await pg.evaluate("OM.ui.go('trophies', { tab: 'album', world: 'read' })"); await pg.wait_for_selector('.album.cards')
        check('herois: pàgina plena → carta especial de l\'infant', await pg.locator('.alb-page.full .stk.sp .alcard.special').count() == 1)
        await pg.locator('.alb-page.full').first.scroll_into_view_if_needed(); await pg.wait_for_timeout(200)
        await pg.screenshot(path=os.path.join(OUT, 'album_heroes_full_1512.png'))
        nxt = await pg.evaluate("OM.rewards.pages('math', 'i4')[0].units[7].id")
        await pg.evaluate(FINISH, nxt); await pg.wait_for_selector('.result')
        check('herois: resultat amb «Heroi nou»', await pg.locator('.acgain svg').count() == 1 and 'heroi nou' in (await pg.inner_text('.rgains')).lower())
        await pg.wait_for_timeout(300); await pg.screenshot(path=os.path.join(OUT, 'album_result_hero_1512.png'))

        # Futbol
        await pg.evaluate("OM.store.change(s => { s.settings.albumTheme = 'football'; s.settings.team = 'sev-gw'; }, { now: true }); OM.ui.go('trophies', { tab: 'album', world: 'math' })")
        await pg.wait_for_selector('.album.cards')
        pos = await pg.evaluate("OM.rewards.pages('math', 'i4')[0].units.map(u => OM.albumArt.playerOf(u).posEn)")
        check('futbol: porter primer, entrenador/a últim', pos[0] == 'Goalkeeper' and (len(pos) < 12 or pos[11] == 'Coach'), str(pos))
        check('futbol: cromos dibuixats amb l\'equipació', await pg.locator('.alb-page', has=pg.locator('[data-u="' + ids['m'][0] + '"]')).locator('.alcard svg').count() >= 8)
        await pg.locator('.alb-page', has=pg.locator('[data-u="' + ids['m'][0] + '"]')).scroll_into_view_if_needed(); await pg.wait_for_timeout(300); await pg.screenshot(path=os.path.join(OUT, 'album_football_1512.png'))
        await pg.evaluate("OM.ui.go('trophies', { tab: 'album', world: 'read' })"); await pg.wait_for_selector('.album.cards')
        await pg.locator('.alb-page.full').first.scroll_into_view_if_needed(); await pg.wait_for_timeout(200)
        await pg.screenshot(path=os.path.join(OUT, 'album_football_full_1512.png'))
        for name, w, h in VIEWS[1:]:
            await pg.set_viewport_size({'width': w, 'height': h}); await pg.wait_for_timeout(250)
            ov = await pg.evaluate("document.documentElement.scrollWidth > innerWidth + 1")
            check(f'futbol {name}: sense desbordament horitzontal', not ov)
            await pg.screenshot(path=os.path.join(OUT, f'album_football_{name}.png'))
        await pg.set_viewport_size({'width': 1512, 'height': 945})

        # Pares → Configuració → Àlbum
        await pg.evaluate("OM.ui.go('parents', { ok: true, tab: 'settings', group: 'all' })"); await pg.wait_for_selector('.alb-theme')
        check('pares: hi ha el camp «Àlbum» amb tema futbol', await pg.input_value('#s-albtheme') == 'football' and await pg.locator('.at-team:not([hidden])').count() == 1)
        for q, exp in (('periquitos', 'bcn-wb'), ('bètics', 'sev-gw'), ('andorra', 'and'), ('matalassers', 'mad-rw')):
            await pg.fill('#s-teamq', q); await pg.wait_for_timeout(80)
            vis = await pg.evaluate("[...document.querySelectorAll('.at-t')].filter(x => !x.hidden).map(x => x.dataset.team)")
            check(f'pares: cerca «{q}» troba l\'equip', vis == [exp], str(vis))
        await pg.fill('#s-teamq', ''); await pg.wait_for_timeout(80)
        await pg.click('.at-t[data-team="and"]'); await pg.wait_for_timeout(150)
        check('pares: tria Andorra desada', await pg.evaluate("OM.store.state.settings.team") == 'and')
        await pg.fill('#s-teamname', 'Els <b>Dracs</b> del barri'); await pg.press('#s-teamname', 'Tab'); await pg.wait_for_timeout(150)
        tn = await pg.evaluate("OM.store.state.settings.teamName"); check('pares: nom de l\'equip net (sense < >)', tn == 'Els bDracs/b del bar', tn)
        await pg.click('.at-skin[data-skin="2"]'); await pg.wait_for_timeout(100); await pg.select_option('#s-hair', 'curly'); await pg.wait_for_timeout(150)
        check('pares: aspecte de la carta especial desat', await pg.evaluate("OM.store.state.settings.albumLook") == {'skin': 2, 'hair': 'curly'})
        await pg.locator('.alb-theme').scroll_into_view_if_needed(); await pg.wait_for_timeout(200)
        await pg.locator('.alb-theme').screenshot(path=os.path.join(OUT, 'album_parents_1512.png'))
        await pg.select_option('#s-albtheme', 'heroes'); await pg.wait_for_timeout(150)
        check('pares: tema herois amaga la tria d\'equip', await pg.locator('.at-team[hidden]').count() == 1 and await pg.evaluate("OM.store.state.settings.albumTheme") == 'heroes')
        await pg.select_option('#s-albtheme', 'classic'); await pg.wait_for_timeout(150)
        check('pares: tornar a clàssic no esborra adhesius', await pg.evaluate("Object.keys(OM.store.state.stickers).length") >= 8 + len(ids['r']) - 1)

        # Dades antigues (sense camps nous) i fusió
        r = await pg.evaluate("""(() => { const S = OM.schema; const old = S.defaultState(); delete old.settings.albumTheme; delete old.settings.team; delete old.settings.albumLook;
          OM.util.fillDefaults(old, S.defaultState()); return { t: old.settings.albumTheme, team: old.settings.team }; })()""")
        check('dades antigues: s\'omplen els camps nous', r['t'] == 'classic' and r['team'] == 'g-green', str(r))
        m = await pg.evaluate("""(() => { const S = OM.schema; const base = S.defaultState(); const a = JSON.parse(JSON.stringify(base)), b2 = JSON.parse(JSON.stringify(base));
          a.settings.albumTheme = 'football'; a.settings.team = 'and'; b2.stickers.x = 1; const out = OM.merge(base, a, b2); return { t: out.settings.albumTheme, team: out.settings.team, st: !!out.stickers.x }; })()""")
        check('fusió: es conserva el tema i l\'equip d\'un dispositiu', m == {'t': 'football', 'team': 'and', 'st': True}, str(m))

        said = await pg.evaluate("(window._said || []).join(' | ')")
        check('cap «voler» als textos parlats', not VOLER.search(said), (VOLER.search(said) or [''])[0])
        txt = await pg.evaluate("JSON.stringify(OM.content.albumThemes)")
        check('cap «voler» als textos dels temes', not VOLER.search(txt), (VOLER.search(txt) or [''])[0])
        check('sense errors de JavaScript', not errs, str(errs[:3]))
        await b.close()
    print('\n' + ('TOT CORRECTE' if not fails else f'{len(fails)} ERRORS: ' + ', '.join(fails)))

asyncio.run(main())
