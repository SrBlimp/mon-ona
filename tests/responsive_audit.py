"""Auditoria responsive (v2.10): obre totes les parades i les pantalles principals a mides d'ordinador, iPad i iPhone
i mesura problemes de disposició (desbordament horitzontal, elements fora de pantalla, en Marrac tapant botons,
objectius tàctils massa petits, exercicis que no hi caben sense desplaçar-se).

  OM_URL=http://localhost:8001/index.html python3 responsive_audit.py
  VIEWS=iphone,iphone-l  GRADES=i4,p1  SHOTS=dir  python3 responsive_audit.py

Surt amb el recompte de problemes greus (desbordament, fora de pantalla, Marrac tapant un botó).
"""
import asyncio, json, os, sys
from playwright.async_api import async_playwright

URL = os.environ.get('OM_URL', 'http://localhost:8001/index.html')
BROWSER = {'executable_path': os.environ['CHROME']} if os.environ.get('CHROME') else {'channel': 'chrome'}
SHOTS = os.environ.get('SHOTS')
# Mides: MacBook, iPad (10a gen./Air) en vertical i horitzontal, iPad mini, iPhone 15 i iPhone gran (16/17 Pro Max) en vertical i horitzontal.
ALL_VIEWS = {
    'mac':       dict(w=1512, h=945,  touch=False),
    'mac-s':     dict(w=1280, h=760,  touch=False),
    'ipad':      dict(w=820,  h=1180, touch=True),
    'ipad-l':    dict(w=1180, h=820,  touch=True),
    'ipadmini':  dict(w=744,  h=1133, touch=True),
    # v2.25: tauletes en horitzontal amb la barra del navegador (mides reals: Chrome en una Pixel Tablet, Safari en un iPad)
    'android-l':   dict(w=1280, h=636, touch=True),
    'android':     dict(w=800,  h=1116, touch=True),
    'android-8-l': dict(w=960,  h=528, touch=True),
    'android-8':   dict(w=600,  h=880, touch=True),
    'ipad-saf-l':  dict(w=1180, h=714, touch=True),
    'iphone':    dict(w=393,  h=852,  touch=True, mobile=True),
    'iphone-l':  dict(w=852,  h=393,  touch=True, mobile=True),
    'iphonemax': dict(w=440,  h=956,  touch=True, mobile=True),
    'iphonese':  dict(w=375,  h=667,  touch=True, mobile=True),
}
VIEWS = [v for v in os.environ.get('VIEWS', 'mac,ipad,ipad-l,android-l,iphone,iphone-l').split(',') if v]
GRADES = os.environ.get('GRADES', 'i3,i4,i5,p1,p2,p3,p4,p5,p6').split(',')

EXTRA = int(os.environ.get('EXTRA', '5'))
RENDER_NEXT = r"""() => { const d = OM._dbg; if (!d || !d.sess || d.sess.done) return '';
  const body = document.querySelector('.act-body'); if (!body) return '';
  if (d.w && d.w.destroy) try { d.w.destroy(); } catch (e) {}
  const ex = d.sess.next(); body.innerHTML = ''; body.className = 'act-body kind-' + ex.kind + (ex.mode ? ' mode-' + ex.mode : '');
  const w = OM.widgets[ex.kind](ex, body, { answer() {}, say() {}, sfx() {} }); OM._dbg = { ex, w, sess: d.sess };
  return ex.kind + (ex.mode ? '/' + ex.mode : ''); }"""
MEASURE = r"""() => {
  const W = innerWidth, H = innerHeight, out = { hover: 0, off: [], cover: [], small: [], scrollH: 0 };
  const de = document.documentElement;
  out.hover = de.scrollWidth - W;
  const vis = el => { const s = getComputedStyle(el); if (s.visibility === 'hidden' || s.display === 'none' || +s.opacity === 0) return false; const r = el.getBoundingClientRect(); return r.width > 2 && r.height > 2; };
  const name = el => el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + (el.classList.length ? '.' + Array.from(el.classList).slice(0, 2).join('.') : '');
  // Elements fora de pantalla (horitzontal) que no són dins d'un contenidor amb desplaçament o retallat
  const clipped = el => { for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) { const s = getComputedStyle(p); if (/(auto|scroll|hidden|clip)/.test(s.overflowX)) { const r = p.getBoundingClientRect(); if (r.right <= W + 2 && r.left >= -2) return true; } } return false; };
  const root = document.getElementById('screen');
  const seen = new Set();
  root.querySelectorAll('*').forEach(el => {
    if (!vis(el)) return; const r = el.getBoundingClientRect();
    if ((r.right > W + 2 || r.left < -2) && !clipped(el)) { const n = name(el); if (!seen.has(n)) { seen.add(n); out.off.push(n + ' [' + Math.round(r.left) + '..' + Math.round(r.right) + ']'); } }
  });
  // Botons i fitxes
  const inter = Array.from(root.querySelectorAll('button, .opt, .tile, .slot, .gk, .cmd, .sitem, .pk-it, .pr-it, .rcell, .ccell, .h-c, .nl-tick, input, [data-v], .node')).filter(vis);
  const touch = matchMedia('(pointer: coarse)').matches;
  if (touch) inter.forEach(el => { const r = el.getBoundingClientRect(); if ((r.width < 34 || r.height < 34) && !el.closest('.dock, .ptabs, .parents, .map-legend')) { const n = name(el) + ' ' + Math.round(r.width) + 'x' + Math.round(r.height); if (out.small.length < 6 && !out.small.includes(n)) out.small.push(n); } });
  // En Marrac i la bombolla tapant botons: es mira amb la pàgina desplaçada al final (on queda el contingut de baix)
  const dock = document.getElementById('mascot-dock');
  if (dock && vis(dock) && !document.body.classList.contains('no-mascot')) {
    const scroller = document.scrollingElement; const y0 = scroller.scrollTop; scroller.scrollTop = scroller.scrollHeight;
    const m = dock.querySelector('.mascot'); const mr = m ? m.getBoundingClientRect() : null;
    if (mr) inter.forEach(el => { const r = el.getBoundingClientRect(); const ix = Math.min(r.right, mr.right - 12) - Math.max(r.left, mr.left + 12), iy = Math.min(r.bottom, mr.bottom - 8) - Math.max(r.top, mr.top + 14); if (ix > 10 && iy > 10) { const n = name(el); if (out.cover.length < 4 && !out.cover.includes(n)) out.cover.push(n); } });
    scroller.scrollTop = y0;
  }
  // v2.29: el botó ✔ fix no pot tapar cap resposta amb la pàgina a baix de tot (mai no s'hi podria arribar)
  const ok = root.querySelector('.okfix');
  if (ok) {
    const sc = document.scrollingElement, y0 = sc.scrollTop; sc.scrollTop = sc.scrollHeight; const o = ok.getBoundingClientRect();
    inter.filter(el => el !== ok).forEach(el => { const r = el.getBoundingClientRect(); if (Math.min(r.right, o.right) - Math.max(r.left, o.left) > 12 && Math.min(r.bottom, o.bottom) - Math.max(r.top, o.top) > 12) { const n = '✔ sobre ' + name(el); if (!out.cover.includes(n)) out.cover.push(n); } });
    sc.scrollTop = y0;
    if (o.bottom > H + 1 || o.right > W + 1) out.off.push('✔');
  }
  // Alçada: quant s'ha de desplaçar per veure l'exercici sencer (només el cos de l'activitat)
  const body = root.querySelector('.act-body, .map, .worlds, .gamebox, .story, .song, .talk') ;
  if (body) { const r = body.getBoundingClientRect(); out.scrollH = Math.round(r.bottom + scrollY - H); }
  return out;
}"""

async def main():
    fails, notes = [], {}
    async with async_playwright() as p:
        b = await p.chromium.launch(**BROWSER)
        for vname in VIEWS:
            v = ALL_VIEWS[vname]
            ctx = await b.new_context(viewport={'width': v['w'], 'height': v['h']}, has_touch=v['touch'], is_mobile=v.get('mobile', False), device_scale_factor=1)
            pg = await ctx.new_page()
            errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
            await pg.goto(URL); await pg.wait_for_selector('#go, #kid-name')
            await pg.evaluate("OM.store.change(s => { s.profile.name = 'Ona'; s.profile.gender = 'f'; s.profile.nameSet = true; s.profile.grade = 'i4'; s.profile.gradeSet = true; s.settings.unlockAll = true; }, { now: true }); OM.speech.say = () => Promise.resolve(true);")
            prob = lambda what, tag, det: fails.append(f'{vname} {tag}: {what} {det}')

            async def check(tag, serious=True):
                m = await pg.evaluate(MEASURE)
                bad = False
                if m['hover'] > 1: prob('desbordament horitzontal', tag, m['hover']); bad = True
                if m['off']: prob('fora de pantalla', tag, m['off'][:4]); bad = True
                if m['cover']: prob('tapat', tag, m['cover']); bad = True
                if m['small']: notes.setdefault(vname + ' petits', []).append(tag + ' ' + str(m['small'][:3]))
                if m['scrollH'] > 40: notes.setdefault(vname + ' desplaçar', []).append((tag, m['scrollH']))
                if bad and SHOTS:
                    os.makedirs(SHOTS, exist_ok=True); await pg.screenshot(path=os.path.join(SHOTS, f'{vname}_{tag}.png'.replace('/', '-')))
                return m

            # Pantalles generals
            for g in ('i4', 'p1', 'p6'):
                await pg.evaluate("(g) => OM.store.change(s => { s.profile.grade = g; }, { now: true })", g)
                await pg.evaluate("OM.ui.go('home')"); await pg.wait_for_selector('.world-card'); await pg.wait_for_timeout(250)
                await check('home-' + g)
                for a in await pg.evaluate("OM.curriculum.areas()"):
                    await pg.evaluate("(a) => OM.ui.go('world', { area: a })", a); await pg.wait_for_selector('.node'); await pg.wait_for_timeout(150)
                    await check(f'map-{g}-{a}')
            await pg.evaluate("OM.store.change(s => { s.profile.grade = 'i4'; }, { now: true })")
            for scr in ('start', 'grade', 'shop', 'pet', 'house', 'trophies', 'library'):
                try:
                    await pg.evaluate("(s) => OM.ui.go(s)", scr); await pg.wait_for_timeout(300); await check('scr-' + scr)
                except Exception as e: prob('error', 'scr-' + scr, str(e)[:80])
            # Parades (totes les lliçons i portes dels cursos triats; contes, cançons, converses i jocs, una de cada)
            units = await pg.evaluate("""(G) => { const C = OM.curriculum, out = [], kinds = {};
              for (const a of C.AREAS) for (const u of C.worlds[a].units) {
                if (u.kind === 'lesson' || u.kind === 'gate') { if (G.includes(u.g)) out.push(u.id); }
                else if (!kinds[u.kind + (u.game || '')]) { kinds[u.kind + (u.game || '')] = 1; out.push(u.id); } }
              return out; }""", GRADES)
            for uid in units:
                try:
                    k = await pg.evaluate("(id) => { const u = OM.curriculum.unit(id); OM.store.state.profile.grade = u.g || 'i4'; OM._dbg && (OM._dbg.ex = null); OM.ui.startUnit(u); return u.kind; }", uid)
                    if k in ('lesson', 'gate'): await pg.wait_for_function("OM._dbg && OM._dbg.ex", timeout=4000)
                    await pg.wait_for_timeout(250)
                    kind = await pg.evaluate("OM._dbg && OM._dbg.ex ? OM._dbg.ex.kind + (OM._dbg.ex.mode ? '/' + OM._dbg.ex.mode : '') : ''")
                    await check(f'{uid}({kind or k})')
                    # Més exercicis de la mateixa parada (una parada barreja tipus): es dibuixen al mateix lloc que ho fa l'activitat
                    seen = {kind}
                    for _ in range(EXTRA if k in ('lesson', 'gate') else 0):
                        kind2 = await pg.evaluate(RENDER_NEXT)
                        if not kind2 or kind2 in seen: continue
                        seen.add(kind2); await pg.wait_for_timeout(120); await check(f'{uid}({kind2})')
                except Exception as e: prob('error', uid, str(e)[:100])
            if errs: prob('errors de pàgina', '', errs[:3])
            await ctx.close()
        await b.close()
    for f in fails: print('  ✗', f)
    for k, vv in notes.items():
        print(f'  · {k}: {len(vv)}'); [print('      ', x) for x in vv[:12]]
    print('PROBLEMES', len(fails))
    with open(os.environ.get('OUT', '/tmp/responsive_audit.json'), 'w') as fh: json.dump({'fails': fails, 'notes': notes}, fh, ensure_ascii=False, indent=1)
    return len(fails)

if __name__ == '__main__':
    sys.exit(1 if asyncio.run(main()) else 0)
