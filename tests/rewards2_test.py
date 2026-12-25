"""Recompenses v2.13 (fase 2): cel d'estrelles, ous i criatures, calendari setmanal del repte del dia, premis pactats amb els pares,
reptes de la setmana i cartes (3r–6è), celebració més viva; dades antigues i fusió. Captures a SHOTS (per defecte tests/).
Ús: OM_URL=http://localhost:8001/index.html python3 rewards2_test.py (app amb config.js buit)."""
import asyncio, os, re
from playwright.async_api import async_playwright
BROWSER = {'executable_path': os.environ['CHROME']} if os.environ.get('CHROME') else {'channel': 'chrome'}
URL = os.environ.get('OM_URL', 'http://localhost:8001/index.html')
OUT = os.environ.get('SHOTS', os.path.dirname(os.path.abspath(__file__)))
fails = []
def check(name, cond, extra=''):
    print(('OK   ' if cond else 'FAIL ') + name, extra)
    if not cond: fails.append(name)

VOLER = re.compile(r"\b(vull|vols|vol|volem|voleu|volen|voler|vulgui|vulguis|volia|volien|volies)\b", re.I)
FINISH = """(a) => { const u = OM.curriculum.unit(a[0]); const res = OM.rewards.finish({ unit: u, area: u.area, kind: a[1] || 'lesson', concept: u.concept, n: 6, first: a[2] == null ? 6 : a[2] });
  OM.ui.go('result', { res, unit: u }); return res; }"""

async def shot(pg, name):
    await pg.screenshot(path=os.path.join(OUT, 'rewards2_' + name + '.png'))

async def close_modal(pg):
    if await pg.locator('#overlay.on .modal-btns .btn.primary').count():
        await pg.click('#overlay.on .modal-btns .btn.primary'); await pg.wait_for_timeout(200)

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(**BROWSER)
        pg = await b.new_page(viewport={'width': 1512, 'height': 945})
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(URL); await pg.wait_for_selector('#go, #kid-name')
        await pg.evaluate("""OM.store.change(s => { s.profile.name = 'Ona'; s.profile.nameSet = true; s.profile.grade = 'i4'; s.profile.gradeSet = true; }, { now: true });
          OM.bus.on('speech:start', d => (window._said = window._said || []).push(d.text)); OM.ui.go('home')""")
        await pg.wait_for_selector('.world-card')
        units = await pg.evaluate("OM.curriculum.units('math').filter(u => u.g === 'i4').map(u => u.id)")

        # --- E. Ous ---
        for i in range(5):
            r = await pg.evaluate(FINISH, [units[i]])
        check('5 activitats: l\'ou encara no ha nascut', r['hatched'] is None and r['egg']['n'] == 5)
        await pg.wait_for_selector('.gain.egg'); check('resultats: xip de l\'ou', True)
        await pg.wait_for_timeout(1200)
        check('H: el drac balla', await pg.locator('#mascot.dance').count() == 1)
        check('H: les monedes volen fins al comptador', await pg.locator('.flyer').count() > 0)
        await shot(pg, 'result_egg_1512')
        r = await pg.evaluate(FINISH, [units[5]])
        await pg.wait_for_selector('.rhatch')
        st = await pg.evaluate("({ h: Object.keys(OM.store.state.egg.hatched), n: OM.store.state.egg.n, items: OM.store.state.inventory.house.items.filter(i => i.id.startsWith('crea-')).length })")
        check('6a activitat: neix una criatura i va a la casa', r['hatched'] is not None and len(st['h']) == 1 and st['n'] == 0 and st['items'] == 1, str(st))
        await pg.wait_for_timeout(900); await shot(pg, 'result_hatch_1512')
        await pg.evaluate("OM.ui.go('house')"); await pg.wait_for_selector('.house-egg')
        check('casa: la criatura hi és i l\'ou nou es veu', await pg.locator('.furn').count() >= 1)
        await shot(pg, 'house_1512')

        # --- D. Cel d'estrelles ---
        await pg.evaluate("OM.store.change(s => { s.wallet.stars = 18; s.chest.pending = 0; }, { now: true })")
        r = await pg.evaluate(FINISH, [units[6]])
        check('passar de 20 estrelles encén l\'Ossa Major i dona un cofre', [c['id'] for c in r['sky']] == ['snail'] and r['chest'] >= 1, str([c['id'] for c in r['sky']]))
        await pg.wait_for_selector('.rsky'); await pg.wait_for_timeout(400); await shot(pg, 'result_sky_1512')
        await pg.wait_for_function("(window._said || []).join(' ').includes('nimfa del bosc')", timeout=60000); check('en aparèixer, s\'explica la història', True)
        await pg.evaluate("window._said = []"); await pg.click('.rsky'); await pg.wait_for_selector('.cst-modal .cst-my')
        await pg.wait_for_function("(window._said || []).join(' ').includes('nimfa del bosc')", timeout=60000); check('tocant-la als resultats es torna a sentir', True)
        await shot(pg, 'story_1512')
        await pg.evaluate("window._said = []"); await pg.click('.cst-big')
        await pg.wait_for_function("(window._said || []).join(' ').includes('nimfa del bosc')", timeout=60000); check('tocant el dibuix es repeteix', True)
        await pg.click('.cst-modal .modal-btns .btn:not(.primary)'); await pg.wait_for_selector('.sky-grid')
        check('cel: 1 constel·lació encesa i la pròxima marcada', await pg.locator('.cst.lit').count() == 1 and await pg.locator('.cst.next').count() == 1)
        await pg.evaluate("OM.store.change(s => { s.wallet.stars = 420; s.sky = {}; s.chest.pending = 0; }, { now: true })")
        r = await pg.evaluate(FINISH, [units[7]])
        check('progrés d\'abans: s\'encenen sense cofres', len(r['sky']) == 0 and await pg.evaluate("Object.keys(OM.store.state.sky).length") == 7)
        await pg.evaluate("OM.ui.go('sky')"); await pg.wait_for_selector('.sky-grid'); await pg.wait_for_timeout(300); await shot(pg, 'sky_1512')
        await pg.click('.cst[data-c=boat]'); await pg.wait_for_selector('.cst-modal'); check('al cel, tocar Orió obre la història', 'gegant' in (await pg.inner_text('.cst-my')).lower()); await close_modal(pg)
        await pg.click('.cst.off >> nth=0'); await pg.wait_for_timeout(200); check('una d\'apagada no obre res', await pg.locator('.cst-modal').count() == 0)
        # Progrés molt avançat abans de l'actualització: les noves ja es veuen enceses, sense restes negatives.
        await pg.evaluate("OM.store.change(s => { s.wallet.stars = 1300; }, { now: true }); OM.ui.go('sky')"); await pg.wait_for_timeout(200)
        check('1300 estrelles: 12 enceses i la pròxima a 1500', await pg.locator('.cst.lit').count() == 12 and '1500' in await pg.inner_text('.cst.next'))
        d = await pg.evaluate('''() => { const S = OM.content.rewards.SKY; return { n: S.length, ids: new Set(S.map(c => c.id)).size, up: S.every((c, i) => !i || c.stars > S[i - 1].stars),
          old: S.slice(0, 10).map(c => c.id + c.stars).join(), ok: S.every(c => c.my && c.myEn && c.lines.every(l => l.every(i => c.pts[i])) && c.pts.every(p => p[0] >= 0 && p[0] <= 100 && p[1] >= 0 && p[1] <= 100)) }; }''')
        check('24 constel·lacions vàlides; les 10 antigues conserven id i estrelles', d['n'] == d['ids'] == 24 and d['up'] and d['ok'] and d['old'] == 'snail20,fish50,boat90,cat140,rocket200,whale280,dragon380,crown500,butterfly650,castle850', str(d))
        await shot(pg, 'sky_1300')

        # --- G. Calendari del repte del dia ---
        await pg.evaluate("""() => OM.store.change(s => { const t = OM.util.dayKey(); s.dailyLog = {}; s.daily = { date: '', done: false };
          OM.rewards.weekDays().filter(d => d !== t).slice(0, 4).forEach(d => { s.dailyLog[d] = Date.now(); }); s.chest.pending = 0; }, { now: true })""")
        c0 = await pg.evaluate("OM.store.state.wallet.coins")
        r = await pg.evaluate("() => { const res = OM.rewards.finish({ kind: 'daily', area: 'play', n: 6, first: 6 }); OM.ui.go('result', { res, unit: { id: 'daily', kind: 'daily', icon: '🎁', title: 'Repte' } }); return res; }")
        c1 = await pg.evaluate("OM.store.state.wallet.coins")
        check('5 dies de repte del dia: setmana completa, +30 monedes i cofre', r['week'] and r['dailyWeek'] == 5 and c1 - c0 == r['coins'] + 30, f"{r['dailyWeek']} {c1 - c0}")
        await pg.wait_for_selector('.rweek .wk-strip.full'); await pg.wait_for_timeout(400); await shot(pg, 'result_week_1512')
        r2 = await pg.evaluate("() => OM.rewards.finish({ kind: 'daily', area: 'play', n: 6, first: 6 }).week")
        check('la setmana no es premia dos cops', not r2)
        await pg.evaluate("OM.ui.go('home')"); await pg.wait_for_selector('.wk-dots')
        check('inici: punts de la setmana al repte del dia', await pg.locator('.wk-dots i.on').count() == 5)

        # --- I. Premis pactats ---
        await pg.evaluate("OM.ui.go('parents', { ok: true, tab: 'goals' })"); await pg.wait_for_selector('#g-add')
        await pg.click('.g-emo[data-e="🛝"]'); await pg.fill('#g-text', 'Anar al parc'); await pg.select_option('#g-stars', '15'); await pg.click('#g-add')
        await pg.wait_for_selector('.pgoal')
        g = await pg.evaluate("OM.store.state.goals[0]")
        check('pares: premi creat amb la base d\'estrelles d\'ara', g['text'] == 'Anar al parc' and g['emoji'] == '🛝' and g['stars'] == 15 and g['base'] == await pg.evaluate("OM.store.state.wallet.stars"))
        await shot(pg, 'parents_goals_1512')
        await pg.evaluate("OM.ui.go('home')"); await pg.wait_for_selector('.home-pills .goal-card')
        await pg.wait_for_timeout(300); await shot(pg, 'home_goal_1512')
        await pg.evaluate("OM.store.change(s => { s.wallet.stars = s.goals[0].base + 13; }, { now: true })")
        r = await pg.evaluate(FINISH, [units[8]])
        check('premi aconseguit en arribar a les estrelles', len(r['goals']) == 1 and await pg.evaluate("!!OM.store.state.goals[0].reached"))
        await pg.wait_for_selector('.rgoal'); await pg.wait_for_timeout(400); await shot(pg, 'result_goal_1512')
        await pg.evaluate("OM.ui.go('parents', { ok: true, tab: 'goals' })"); await pg.wait_for_selector('[data-give]')
        await pg.click('[data-give]'); await pg.wait_for_timeout(200)
        check('pares: marcar-lo com a lliurat', await pg.evaluate("!!OM.store.state.goals[0].given"))
        await pg.evaluate("OM.ui.go('home')"); await pg.wait_for_timeout(300)
        check('un premi lliurat ja no surt a l\'inici', await pg.locator('.home-pills .goal-card').count() == 0)

        # --- J. Reptes de la setmana i cartes (3r) ---
        await pg.evaluate("OM.store.change(s => { s.profile.grade = 'p3'; s.chest.pending = 0; }, { now: true }); OM.ui.go('home')")
        await pg.wait_for_selector('#week-pill')
        ws = await pg.evaluate("OM.rewards.weeklyStatus().map(w => w.ch.id)")
        check('3 reptes diferents aquesta setmana', len(set(ws)) == 3, str(ws))
        await pg.evaluate("""() => OM.store.change(s => { const days = OM.rewards.weekDays(), t = Date.now();
          ['math', 'read', 'en', 'sci'].forEach((a, i) => { for (let k = 0; k < 3; k++) s.history.push({ t: t - 1000 * (i * 3 + k + 1), area: a, unit: 'x', kind: 'lesson', n: 6, first: 6, errors: 0, stars: 3 }); });
          const u = OM.curriculum.units('math').slice(0, 2); u.forEach(x => { s.stickers[x.id] = t; });
          days.slice(0, 3).forEach(d => { s.dailyLog[d] = t; }); s.weekly = {}; }, { now: true })""")
        r = await pg.evaluate(FINISH, [units[9]])
        check('reptes de la setmana superats: 3 cofres', len(r['weekly']) == 3 and r['chest'] >= 3, str([c['id'] for c in r['weekly']]))
        await pg.wait_for_selector('.rweekly'); await pg.wait_for_timeout(300); await shot(pg, 'result_weekly_1512')
        await pg.evaluate("OM.store.change(s => { s.chest.pending = 1; }, { now: true }); OM.ui.go('home')"); await pg.wait_for_selector('#chest-btn')
        await pg.evaluate("window._r = Math.random; Math.random = () => 0.1")
        await pg.click('#chest-btn'); await pg.wait_for_selector('.chest-open.show'); await pg.evaluate("Math.random = window._r")
        check('3r: el cofre dona una carta de curiositats', await pg.evaluate("Object.keys(OM.store.state.cards).length") == 1)
        await pg.wait_for_timeout(300); await shot(pg, 'chest_card_1512')
        await close_modal(pg)
        await pg.evaluate("OM.ui.go('trophies', { world: 'cards' })"); await pg.wait_for_selector('.cardgrid')
        check('àlbum: pestanya de cartes', await pg.locator('.fcard[data-card]').count() == 1)
        await shot(pg, 'cards_1512')
        await pg.evaluate("OM.ui.go('trophies', { tab: 'week' })"); await pg.wait_for_selector('.week-panel')
        check('trofeus: setmana amb calendari i 3 reptes fets', await pg.locator('.week-panel .wk-strip').count() == 1 and await pg.locator('.wk-ch.done').count() == 3)
        await shot(pg, 'week_1512')

        # --- Textos ---
        txt = await pg.evaluate("window._said || []")
        bad = [t for t in txt if VOLER.search(t or '')]
        check('textos parlats sense «voler» (' + str(len(txt)) + ')', not bad, str(bad[:4]))
        allt = await pg.evaluate("""() => { const R = OM.content.rewards; return [].concat(R.SKY.flatMap(c => [c.ca, c.my]), R.CREATURES.map(c => c.ca), R.CARDS.flatMap(c => [c.ca, c.fca]), OM.rewards.WEEKLY.map(w => w.ca)); }""")
        bad = [t for t in allt if VOLER.search(t)]
        check('dades sense «voler»', not bad, str(bad))

        # --- Dades antigues i fusió ---
        old = await pg.evaluate("""() => { const s = OM.util.clone(OM.store.state); ['sky', 'egg', 'dailyLog', 'weeks', 'goals', 'weekly', 'cards'].forEach(k => delete s[k]);
          s.history.push({ t: new Date('2026-11-03T10:00').getTime(), area: 'play', unit: 'daily', kind: 'daily', n: 6, first: 6, stars: 3 });
          const m = OM.schema.sanitize(OM.schema.migrate(s).state); return { sky: m.sky, egg: m.egg, goals: m.goals, dl: !!m.dailyLog['2026-11-03'] }; }""")
        check('estat antic: camps nous i dies del repte recuperats de l\'historial', old['sky'] == {} and old['egg'] == {'cur': '', 'n': 0, 'hatched': {}} and old['goals'] == [] and old['dl'], str(old))
        mg = await pg.evaluate("""() => { const base = OM.util.clone(OM.store.state); base.sky = { snail: 1 }; base.egg = { cur: 'cr1', n: 2, hatched: { cr0: 1 } }; base.goals = [{ id: 'g1', emoji: '🎁', text: 'x', stars: 10, base: 0, t: 1, reached: 0, given: 0 }]; base.dailyLog = {};
          const a = OM.util.clone(base), b = OM.util.clone(base);
          a.sky.fish = 2; a.egg = { cur: 'cr2', n: 0, hatched: { cr0: 1, cr1: 5 } }; a.dailyLog['2026-12-01'] = 3; a.goals[0].reached = 9;
          b.sky.boat = 3; b.egg = { cur: 'cr1', n: 3, hatched: { cr0: 1 } }; b.dailyLog['2026-12-02'] = 4; b.goals.push({ id: 'g2', emoji: '🍦', text: 'y', stars: 20, base: 5, t: 2, reached: 0, given: 0 });
          const o = OM.merge(base, a, b); return { sky: Object.keys(o.sky).sort(), h: Object.keys(o.egg.hatched).sort(), dl: Object.keys(o.dailyLog).length, g: o.goals.map(g => g.id + ':' + (g.reached ? 1 : 0)).sort() }; }""")
        check('fusió: cel, criatures, dies i premis units', mg['sky'] == ['boat', 'fish', 'snail'] and mg['h'] == ['cr0', 'cr1'] and mg['dl'] == 2 and mg['g'] == ['g1:1', 'g2:0'], str(mg))

        # --- Mides de tauleta i mòbil ---
        for w, h, tag in [(1180, 820, '1180'), (820, 1180, '820'), (393, 852, '393'), (852, 393, '852h')]:
            await pg.set_viewport_size({'width': w, 'height': h})
            ok = True
            for scr, prm in [('home', None), ('sky', None), ('house', None), ('trophies', {'tab': 'week'}), ('trophies', {'world': 'cards'}), ('parents', {'ok': True, 'tab': 'goals'})]:
                await pg.evaluate("(a) => OM.ui.go(a[0], a[1] || undefined)", [scr, prm]); await pg.wait_for_timeout(400)
                nm = scr + ('_' + (prm.get('tab') or prm.get('world')) if prm and scr == 'trophies' else '')
                if tag in ('393', '852h') or scr in ('sky', 'house'): await shot(pg, nm + '_' + tag)
                o2 = await pg.evaluate("document.documentElement.scrollWidth <= innerWidth + 1")
                if not o2: print('  desborda:', nm, tag)
                ok = ok and o2
            await pg.evaluate("OM.store.change(s => { s.egg.n = 5; }, { now: true })")
            await pg.evaluate(FINISH, [units[10]]); await pg.wait_for_selector('.rhatch'); await pg.wait_for_timeout(500)
            await shot(pg, 'result_hatch_' + tag)
            ok = ok and await pg.evaluate("document.documentElement.scrollWidth <= innerWidth + 1")
            check('sense desbordament horitzontal a ' + tag, ok)
        check('sense errors de pàgina', not errs, str(errs[:3]))
        await b.close()
    print('FAILS', len(fails), fails)

if __name__ == '__main__':
    asyncio.run(main())
