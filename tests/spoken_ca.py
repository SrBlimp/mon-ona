"""(v2.23.1) Veu catalana: la «l·l» es diu com una «l» (la pantalla no canvia) i les històries del cel van a poc a poc i amb pauses.
Ús: OM_URL=http://localhost:8001/index.html CHROME=/ruta/chrome python3 spoken_ca.py  → Problemes: 0"""
import asyncio, os, sys
from playwright.async_api import async_playwright
URL = os.environ.get('OM_URL', 'http://localhost:8001/index.html')
BROWSER = {'executable_path': os.environ['CHROME']} if os.environ.get('CHROME') else {'channel': 'chrome'}
# Sintetitzador simulat: desa què se li envia, a quina velocitat i quan.
FAKE = """(() => { window.__u = [];
  const v = [{ name: 'Montse', lang: 'ca-ES', localService: true }, { name: 'Google US English', lang: 'en-US' }];
  window.SpeechSynthesisUtterance = function (t) { this.text = t; };
  Object.defineProperty(window, 'speechSynthesis', { value: { getVoices: () => v, cancel() {}, resume() {}, speaking: false, pending: false,
    speak(u) { if (!u.text.trim()) return; __u.push({ text: u.text, lang: u.lang, rate: u.rate, t: Date.now() }); setTimeout(() => u.onend && u.onend(), 20); } } }); })()"""
async def main():
    bad = []
    def check(name, ok, extra=''):
        print(('OK   ' if ok else 'FAIL ') + name, extra)
        if not ok: bad.append(name)
    async with async_playwright() as p:
        br = await p.chromium.launch(**BROWSER)
        c = await br.new_context(service_workers='block'); pg = await c.new_page()
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.add_init_script(FAKE); await pg.goto(URL); await pg.wait_for_selector('#go, #kid-name')
        r = await pg.evaluate("""() => ['La pel·lícula', 'CÈL·LULES', 'tranquil·la i il·lusió', 'amb l·l', 'cap'].map(t => OM.speech.spokenCa(t).text)""")
        check('«l·l» → «l»', r == ['La película', 'CÈLULES', 'tranquila i ilusió', 'amb ela geminada', 'cap'], str(r))
        r = await pg.evaluate("""() => { const t = 'una pel·lícula, dues cel·les i prou', s = OM.speech.spokenCa(t); return ['una', 'dues', 'i prou', 'prou'].every(w => s.at(s.text.indexOf(w)) === t.indexOf(w)); }""")
        check('posicions de les paraules (contes)', r)
        await pg.evaluate("""OM.store.change(s => { s.profile.name = 'Ona'; s.profile.nameSet = true; s.profile.grade = 'i4'; s.profile.gradeSet = true; s.wallet.stars = 5300; }, { now: true }); OM.ui.go('sky')""")
        base = await pg.evaluate("OM.store.state.settings.rateCa")
        for lang, rate in (('ca', base), ('en', await pg.evaluate("OM.store.state.settings.rateEn"))):
            await pg.evaluate("(l) => OM.store.change(s => { s.settings.fumetLang = l; }, { now: true })", lang)
            await pg.wait_for_timeout(100); await pg.evaluate("OM.ui.go('sky')"); await pg.wait_for_timeout(600); await pg.evaluate("OM.speech.cancel(); __u.length = 0")
            await pg.click('.cst[data-c=boat]'); await pg.wait_for_timeout(3600)
            u = await pg.evaluate("__u"); gaps = [b['t'] - a['t'] for a, b in zip(u, u[1:])]
            check('història a poc a poc i amb pauses (' + lang + ')', len(u) == 4 and all(abs(x['rate'] - rate * 0.78) < 0.01 and x['lang'].startswith(lang) for x in u) and min(gaps) >= 740, str([round(x['rate'], 2) for x in u]) + str(gaps))
            await pg.click('.cst-modal .btn.primary'); n = await pg.evaluate("__u.length"); await pg.wait_for_timeout(1000)
            check('en tancar la fitxa, calla (' + lang + ')', await pg.evaluate("__u.length") == n)
        await pg.evaluate("__u.length = 0; OM.speech.ca('Hola!')"); await pg.wait_for_timeout(300)
        check('la resta de textos, a la velocitat de sempre', abs(await pg.evaluate("__u[0].rate") - base) < 0.01)
        r = await pg.evaluate("OM.content.rewards.SKY.filter(c => /l·l/i.test(c.my + c.ca)).map(c => c.id)")
        check('històries sense «l·l»', r == [], str(r))
        check('sense errors de pàgina', not errs, str(errs[:2]))
        await br.close()
    print('Problemes:', bad or 0); sys.exit(1 if bad else 0)
asyncio.run(main())
