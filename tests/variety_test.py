"""Varietat dins de les parades (v2.9; v2.16: completar amb el teclat, sí o no i cap joc més de 2 vegades per partida).
Comprova:
  1. quants tipus de joc diferents surten a cada parada (mínim 3,5 de mitjana) i que cap tipus es repeteix més de 2 vegades,
  2. que totes les variants de totes les parades són vàlides i es dibuixen sense errors (pista i solució incloses),
  3. que es poden resoldre amb clics/tocs (un error no compta com a bo; la resposta bona sí),
  4. que cap text parlat nou fa servir el verb «voler».
Ús: OM_URL=http://localhost:8001/index.html CHROME=/ruta/chrome python3 variety_test.py"""
import asyncio, os, json, re
from playwright.async_api import async_playwright
BROWSER = {'executable_path': os.environ['CHROME']} if os.environ.get('CHROME') else {'channel': 'chrome'}
URL = os.environ.get('OM_URL', 'http://localhost:8000/index.html')

COUNT = r"""
async (grade) => {
  OM.speech.say = () => Promise.resolve(true);
  OM.store.state.profile.grade = grade; OM.store.state.settings.areaGrade = {};
  const res = [];
  for (const a of OM.curriculum.areas()) {
    for (const u of OM.curriculum.units(a).filter(u => u.kind === 'lesson' && u.g === grade)) {
      let tot = 0, rep = 0;
      for (let s = 0; s < 6; s++) {
        const sess = new OM.Session(u, { length: 6 + (s % 3) });
        const c = {};
        while (!sess.done) { const ex = sess.next(); const k = OM.variety.sig(ex); c[k] = (c[k] || 0) + 1; }
        tot += Object.keys(c).length;
        if (Object.values(c).some(v => v > 2)) { if (sess.length === 6) rep += 100; else rep++; }
      }
      res.push([u.id, tot / 6, rep]);
    }
  }
  return res;
}
"""

VALID = r"""
async () => {
  OM.speech.say = () => Promise.resolve(true);
  OM.store.state.profile.grade = 'i4';
  const out = { n: 0, kinds: {}, fails: [], voler: [] };
  const host = document.createElement('div'); host.style.cssText = 'position:absolute;left:-5000px;top:0;width:1200px'; document.body.appendChild(host);
  const units = OM.curriculum.AREAS.flatMap(a => OM.curriculum.worlds[a].units.filter(u => u.kind === 'lesson' || u.kind === 'gate'));
  const txt = (say) => (say || []).map(x => typeof x === 'string' ? x : (x && x.text) || '').join(' ');
  for (const u of units) for (const slot of ['maze', 'alt', 'gap', 'tf']) for (const L of [1, 3, 5]) {
    OM.store.state.profile.grade = u.g;   // les portes barregen les parades del seu curs
    if (u.concept) OM.store.state.mastery[u.concept] = Object.assign(OM.adaptive.get(u.concept), { level: L });
    const sess = new OM.Session(u, { length: 4 });
    sess.plan = ['base', slot, slot, slot];
    for (let i = 0; i < 4; i++) {
      let ex;
      try { ex = sess.next(); } catch (e) { out.fails.push(u.id + ' ' + slot + ' gen ' + e.message); continue; }
      if (i === 0 || !ex.variant) continue;
      out.n++; out.kinds[ex.kind + '/' + ex.variant + (ex.exits ? '/exits' : '') + (ex.ordered ? '/ord' : '')] = (out.kinds[ex.kind + '/' + ex.variant + (ex.exits ? '/exits' : '') + (ex.ordered ? '/ord' : '')] || 0) + 1;
      const tag = u.id + ' L' + L + ' ' + ex.kind + '/' + ex.variant + ' (de ' + ex.from + ')';
      if (!ex.say || !ex.say.length) out.fails.push(tag + ': sense say');
      if (!ex.concept || !ex.area) out.fails.push(tag + ': sense concepte');
      if (/(?<!\p{L})(vol(s|en|eu|em|dria|dries)?|voler)(?!\p{L})/iu.test(txt(ex.say))) out.voler.push(tag + ': ' + txt(ex.say));
      if (ex.kind === 'qmaze') {
        if (!ex.targets.length) out.fails.push(tag + ': sense objectius');
        if (!ex.ordered && ex.targets.length !== 1) out.fails.push(tag + ': més d\'un objectiu');
        const vals = ex.targets.map(t => t.value).concat(ex.decoys.map(d => d.value));
        if (!ex.ordered && new Set(vals).size !== vals.length) out.fails.push(tag + ': valors repetits ' + vals);
        if (ex.ordered && ex.decoys.some(d => ex.targets.some(t => t.value === d.value))) out.fails.push(tag + ': parany igual que una peça');
      }
      if (ex.kind === 'gap') {
        if (!ex.gaps.length || ex.gaps.some(g => !g)) out.fails.push(tag + ': forats buits');
        if (!ex.numeric && ex.gaps.join('').split('').some(c => !ex.keys.includes(c))) out.fails.push(tag + ': falta una tecla');
        const tmp = document.createElement('div'); tmp.innerHTML = (ex.prompt.html || '') + (ex.line || '');
        if (tmp.querySelectorAll('.gbox').length !== ex.gaps.length) out.fails.push(tag + ': caselles ≠ forats');
      }
      if (ex.kind === 'qpop' || ex.kind === 'choice') {
        const vals = ex.options.map(o => String(o.value));
        if (!vals.includes(String(ex.answer))) out.fails.push(tag + ': resposta fora de les opcions');
        if (new Set(vals).size !== vals.length) out.fails.push(tag + ': opcions repetides ' + vals);
        if (ex.options.length < 2) out.fails.push(tag + ': <2 opcions');
      }
      try { host.innerHTML = ''; const w = OM.widgets[ex.kind](ex, host, { answer() {}, say() {} }); if (w.hint) { w.hint(1); w.hint(2); w.hint(3); } if (w.reveal) w.reveal(); if (w.destroy) w.destroy(); }
      catch (e) { out.fails.push(tag + ': render ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
      if (/undefined|NaN/.test(JSON.stringify(ex, (k, v) => (k === 'items' ? undefined : v)).replace(/"undefined"/g, ''))) out.fails.push(tag + ': undefined/NaN');
    }
  }
  host.remove();
  return out;
}
"""

SOLVE = r"""
async () => {
  const sleep = (ms) => new Promise(r => setTimeout(r, ms));
  OM.speech.say = () => Promise.resolve(true);
  OM.store.state.profile.grade = 'i4';
  const out = { ok: 0, fails: [], kinds: {} };
  const host = document.createElement('div'); host.style.cssText = 'position:fixed;left:0;top:0;width:1300px;height:900px;overflow:auto;background:#fff;z-index:999'; document.body.appendChild(host);
  const ids = ['m-add10', 'm-count', 'r-g2', 'r-build', 'r-type', 'r-sortvc', 'en-food', 'en-colors', 'lg-story', 'lg-sortcolor', 'lg-relate', 'lg-diff', 'fe-calm', 'sc-seasons', 'so-transport', 'm-order', 'e3-order', 'ar-colors', 'm3-tables', 'r3-synant'];
  for (const id of ids) for (const slot of ['maze', 'alt', 'gap', 'tf']) for (let rep = 0; rep < 3; rep++) {
    const u = OM.curriculum.unit(id); if (!u) { out.fails.push(id + ': no existeix'); continue; }
    const sess = new OM.Session(u, { length: 2 }); sess.plan = ['base', slot];
    sess.next(); const ex = sess.next();
    if (!ex.variant) continue;
    const tag = id + ' ' + ex.kind + '/' + ex.variant + (ex.exits ? '/exits' : '') + (ex.ordered ? '/ord' : '');
    out.kinds[tag.split(' ')[1]] = (out.kinds[tag.split(' ')[1]] || 0) + 1;
    const res = { right: 0, wrong: 0 };
    host.innerHTML = '';
    let w;
    try { w = OM.widgets[ex.kind](ex, host, { answer: (c) => { if (c) res.right++; else res.wrong++; }, say() {} }); } catch (e) { out.fails.push(tag + ' render ' + e.message); continue; }
    await sleep(30);
    const $$ = (s) => Array.from(host.querySelectorAll(s));
    try {
      if (ex.kind === 'qmaze') {
        const items = $$('.qmi');
        const all = ex.targets.map((t, i) => ({ t: true, i })).concat(ex.decoys.map((d) => ({ t: false })));
        // Error a propòsit: tocar una resposta que no és (o, en un laberint ordenat, una peça fora d'ordre).
        let wrongEl = items.find((el, k) => !all[+el.dataset.i].t);
        if (!wrongEl && ex.ordered && ex.targets.length > 1) wrongEl = items.find((el) => all[+el.dataset.i].i > 0);
        const until = async (f) => { for (let t = 0; t < 80 && !f(); t++) await sleep(50); };
        if (wrongEl) { wrongEl.click(); await until(() => res.wrong > 0); if (!res.wrong) out.fails.push(tag + ': l\'error no compta'); if (res.right) out.fails.push(tag + ': un error compta com a bo'); }
        for (let k = 0; k < ex.targets.length; k++) {
          const el = items.find((e) => all[+e.dataset.i].t && all[+e.dataset.i].i === k);
          el.click(); await until(() => el.classList.contains('got'));
          if (!el.classList.contains('got')) out.fails.push(tag + ': no arriba a la peça ' + k);
        }
        // Teclat: no ha de petar després d'acabar.
        w.key({ key: 'ArrowRight' });
      } else if (ex.kind === 'gap') {
        // Error a propòsit (un caràcter que no és) i després la resposta bona amb el teclat; tocant les tecles també.
        const k = (c) => w.key({ key: c });
        const bad = ex.numeric ? (ex.gaps[0][0] === '9' ? '8' : '9') : (ex.gaps[0][0] === 'z' ? 'x' : 'z');
        k(bad); for (let i = 1; i < ex.gaps.join('').length; i++) k(ex.gaps.join('')[i]);   // el primer caràcter ja és dolent
        k('Enter'); await sleep(50);
        if (!res.wrong) out.fails.push(tag + ': l\'error no compta');
        if (res.right) out.fails.push(tag + ': un error compta com a bo');
        await sleep(350);
        for (const c of ex.gaps.join('')) { const b = $$('.gapkeys .keycap').find(x => x.textContent.toLowerCase() === c); if (b) b.click(); else k(c); }
        if (res.right) out.fails.push(tag + ': ple ja respon'); k('Enter'); await sleep(450);
      } else {
        const bub = $$(ex.kind === 'qpop' ? '.qbub' : '.opt');
        const wi = ex.options.findIndex(o => String(o.value) !== String(ex.answer));
        if (wi >= 0) { bub[wi].click(); if (res.wrong) out.fails.push(tag + ': tocar ja respon'); $$('.okfix')[0].click(); if (!res.wrong) out.fails.push(tag + ': l\'error no compta'); }
        bub[ex.options.findIndex(o => String(o.value) === String(ex.answer))].click(); $$('.okfix')[0].click();
      }
    } catch (e) { out.fails.push(tag + ' resoldre ' + e.message); }
    await sleep(60);
    if (res.right !== 1) out.fails.push(tag + ': resolt ' + res.right + ' vegades'); else out.ok++;
    if (w.destroy) w.destroy();
  }
  host.remove();
  return out;
}
"""

async def skip_name(pg):
    await pg.evaluate("OM.store.change(s => { s.profile.nameSet = true; s.profile.grade = s.profile.grade || 'i4'; s.profile.gradeSet = true; s.settings.autoInstructions = false; }, {now: true})")

async def main():
    fails = 0
    async with async_playwright() as p:
        b = await p.chromium.launch(**BROWSER)
        pg = await b.new_page(viewport={'width': 1400, 'height': 900})
        errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(URL); await pg.wait_for_selector('#go'); await skip_name(pg)

        print('== 1. Tipus de joc per parada (6 sessions de 6 exercicis) ==')
        for g in ['i3', 'i4', 'i5', 'p1', 'p2', 'p3', 'p4', 'p5', 'p6']:
            r = await pg.evaluate(COUNT, g)
            if not r: continue
            avg = sum(x[1] for x in r) / len(r)
            low = [x for x in r if x[1] < 2.5]
            strict = [x[0] for x in r if x[2] >= 100]
            reps = [x[0] for x in r if x[2]]
            print(f'  parades amb un joc repetit més de 2 vegades: {len(reps)} {reps[:10]} (en partides de 6: {len(strict)})')
            # Partides de 6 (nivells 1–2): mai cap joc més de 2 vegades. Partides de 7–8 (nivells alts) a parades on totes les germanes
            # són del mateix tipus (p. ex. I3, tot d'opcions): hi pot sortir un 3r cop; falla si passa a més d'un 30 % de les parades
            # (40 % a I3 des de la v2.29: comptar i calcular ja no es barregen amb temps i mesura, i hi ha menys jocs per triar).
            if strict: print('  FALLA: repetició en partides de 6'); fails += len(strict)
            if len(reps) > len(r) * (0.4 if g == 'i3' else 0.3): print('  FALLA: massa repeticions'); fails += 1
            if avg < 3.5: print('  FALLA: mitjana < 3,5'); fails += 1
            print(f'{g}: {len(r)} parades, mitjana {avg:.2f} tipus, amb <2,5: {len(low)} {[(a, round(v, 2)) for a, v in low][:12]}')
            # v2.11.1: menys laberints (1/3 infantil, 1/6 1r–3r, 1/10 4t–6è); la varietat la mantenen les bombolles i les parades germanes.
            if g in ('i3', 'i4', 'i5', 'p1', 'p2') and avg < 2.7: print('  FALLA: mitjana < 2,7'); fails += 1
            if g in ('p3', 'p4') and avg < 2.5: print('  FALLA: mitjana < 2,5'); fails += 1
            if g == 'i4' and len(low) > len(r) // 10: print('  FALLA: a I4, més d\'un 10 % de parades amb <2,5'); fails += 1
            # Laberints barrejats: només a les parades triades.
            nm = await pg.evaluate("(g) => OM.curriculum.worlds ? OM.curriculum.AREAS.flatMap(a => OM.curriculum.worlds[a].units).filter(u => u.g === g && OM.variety.hasMaze(u)).length : 0", g)
            print(f'  parades amb laberint barrejat: {nm}')

        print('== 2. Variants vàlides a totes les parades ==')
        r = await pg.evaluate(VALID)
        print('variants:', r['n'], r['kinds'])
        print('FALLADES', len(r['fails']), r['fails'][:15])
        print('«voler»', r['voler'][:5])
        fails += len(r['fails']) + len(r['voler'])

        print('== 3. Resoldre-les amb clics ==')
        r = await pg.evaluate(SOLVE)
        print('resolts', r['ok'], r['kinds'])
        print('FALLADES', len(r['fails']), r['fails'][:15])
        fails += len(r['fails'])

        print('errors de pàgina', errs[:5]); fails += len(errs)
        await b.close()
    print('RESULTAT:', 'OK' if not fails else f'{fails} problemes')
    raise SystemExit(1 if fails else 0)

asyncio.run(main())
