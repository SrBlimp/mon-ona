"""Tauletes iPad i Android (v2.25): veus del dispositiu, teclat propi, textos per al dit i pantalles que hi caben senceres.

  OM_URL=http://localhost:8001/index.html python3 tablet_test.py      (SHOTS=dir per desar captures)

Les veus són simulades amb el comportament real vist a Chrome per a Android: codis «ca_ES», llista buida fins que el motor arrenca,
i veus que surten a la llista però fallen amb «synthesis-failed» si no s'han baixat.
"""
import asyncio, os, sys
from playwright.async_api import async_playwright

URL = os.environ.get('OM_URL', 'http://localhost:8001/index.html')
BROWSER = {'executable_path': os.environ['CHROME']} if os.environ.get('CHROME') else {'channel': 'chrome'}
SHOTS = os.environ.get('SHOTS')
UA_ANDROID = 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36'
UA_IPAD = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.3 Safari/605.1.15'
UA_MAC = UA_IPAD
FAKE = """(() => {
  const V = (name, lang) => ({ name, lang, localService: true, default: false, voiceURI: name });
  const S = window.__tts = { spoken: [], broken: false, voices: [V('Spanish Spain', 'es_ES'), V('Catalan Spain', 'ca_ES'), V('English United Kingdom', 'en_GB'), V('English United States', 'en_US')] };
  if (%LATE%) { const all = S.voices; S.voices = []; S.arrive = () => { S.voices = all; synth.onvoiceschanged && synth.onvoiceschanged(); }; }
  const synth = { speaking: false, pending: false, onvoiceschanged: null, getVoices: () => S.voices, cancel() {}, resume() {}, pause() {},
    speak(u) { S.spoken.push({ text: u.text, lang: u.lang }); setTimeout(() => (S.broken ? u.onerror && u.onerror({ error: 'synthesis-failed' }) : u.onend && u.onend({})), 5); } };
  Object.defineProperty(window, 'speechSynthesis', { value: synth, configurable: true });
  window.SpeechSynthesisUtterance = function (t) { this.text = t; };
})();"""
PROFILE = "OM.store.change(s => { s.profile.name = 'Ona'; s.profile.gender = 'f'; s.profile.nameSet = true; s.profile.grade = 'p1'; s.profile.gradeSet = true; s.settings.unlockAll = true; }, { now: true })"

fails = []
def check(name, ok, detail=''):
    print(('  ✓ ' if ok else '  ✗ ') + name + ('' if ok else f' → {detail}'))
    if not ok: fails.append(name)


async def page(b, w=1280, h=636, touch=True, ua=UA_ANDROID, late=False, profile=True):
    ctx = await b.new_context(viewport={'width': w, 'height': h}, has_touch=touch, user_agent=ua, reduced_motion='reduce')
    if touch: await ctx.add_init_script("Object.defineProperty(navigator, 'maxTouchPoints', { get: () => 5 })")   # com un iPad o una tauleta de veritat
    await ctx.add_init_script(FAKE.replace('%LATE%', 'true' if late else 'false'))
    pg = await ctx.new_page()
    pg.on('pageerror', lambda e: check('sense errors de pàgina', False, str(e)))
    await pg.goto(URL); await pg.wait_for_selector('#go, #kid-name')
    if profile: await pg.evaluate(PROFILE)
    return pg


async def voices(b):
    print('Veus')
    pg = await page(b)
    st = await pg.evaluate('OM.speech.status()')
    check('reconeix «ca_ES» i «en_US» (Android)', st['ca'] and st['en'] and st['caName'] == 'Catalan Spain' and st['enName'] == 'English United States', st)
    await pg.evaluate("__tts.voices.forEach(v => { v.lang = { ca_ES: 'cat-ESP', en_US: 'eng-USA', en_GB: 'eng-GBR', es_ES: 'spa-ESP' }[v.lang]; }); OM.speech.refresh()")
    st = await pg.evaluate('OM.speech.status()')
    check('reconeix els codis de tres lletres i no agafa l\'anglès britànic', st['caName'] == 'Catalan Spain' and st['enList'] == ['English United States'], st)
    await pg.evaluate("OM.ui.go('home')")
    check('amb veus no surt cap avís a l\'inici', await pg.locator('#vwarn').count() == 0)
    await pg.evaluate("__tts.broken = true; OM.speech.ca('Hola')"); await pg.wait_for_timeout(200)
    st = await pg.evaluate('OM.speech.status()')
    check('una veu que falla (no baixada) es dona per no disponible', not st['ca'] and st['en'], st)
    check('i l\'avís apareix sol a l\'inici', 'catalana' in (await pg.locator('#vwarn').text_content() or '') if await pg.locator('#vwarn').count() else False)
    check('en Marrac ensenya el text encara que la veu falli', await pg.evaluate("OM.mascot.bubble.textContent.includes('Hola') && !!OM.mascot.bubble.querySelector('.novoice')"))
    r = await pg.evaluate("""() => { const w = document.querySelector('#vwarn'); OM.bus.emit('ona'); return w === document.querySelector('#vwarn'); }""")
    check("mentre es baixa la veu «Ona», l'avís no es refà (no es perd el toc)", r)
    await pg.tap('#vwarn'); await pg.wait_for_selector('.vh-steps')
    check('l\'ajuda obre primer els passos d\'Android', await pg.locator('.vh-tabs .primary').text_content() == 'Tauleta o mòbil Android')
    check('i diu que la veu no funciona', 'no funciona' in await pg.locator('[data-vs="ca"]').text_content())
    if SHOTS: await pg.screenshot(path=os.path.join(SHOTS, 'ajuda_android.png'))
    await pg.evaluate('__tts.broken = false'); await pg.tap('[data-test="ca"]'); await pg.wait_for_timeout(300)
    check('«Provar» la torna a donar per bona quan ja sona', '✅' in await pg.locator('[data-vs="ca"]').text_content())
    # Veu «Ona» (sense baixar-la de debò): progrés, marca de la pestanya i sortir de l'app
    r = await pg.evaluate("""async () => { const o = OM.onaVoice, q = (x) => document.querySelector(x); OM.ui.go('parents', { ok: true, tab: 'voices' }); await OM.util.sleep(300);
      o.progress = 0.1; OM.bus.emit('ona'); const stop = q('#v-ona-stop'); o.progress = 0.5; OM.bus.emit('ona');
      const same = !!stop && stop === q('#v-ona-stop'), txt = q('#v-ona b').textContent, bar = q('#v-ona progress').value; o.progress = null; OM.bus.emit('ona');
      let stops = 0; const real = o.stop; o.stop = () => { stops++; }; Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true });
      document.dispatchEvent(new Event('visibilitychange')); delete document.visibilityState; o.stop = real;
      return [same, txt.includes('50%'), bar, !!q('#v-ona-get'), stops]; }""")
    check('veu «Ona»: el botó d\'aturar no es refà amb cada avís de progrés, i calla en sortir de l\'app', r == [True, True, 0.5, True, 1], r)
    await pg.context.close()

    pg = await page(b, late=True)
    await pg.evaluate("OM.ui.go('home')"); await pg.wait_for_timeout(5200)   # més que l'espera inicial de les veus (4,5 s)
    had = await pg.locator('#vwarn').count()
    await pg.evaluate('__tts.arrive()')
    check('veus que arriben tard: l\'avís surt i després desapareix sol', had == 1 and await pg.locator('#vwarn').count() == 0, had)
    await pg.context.close()

    pg = await page(b, 820, 1094, ua=UA_IPAD)
    check('l\'iPad (que es presenta com un Mac) es reconeix', await pg.evaluate('OM.platform()') == 'ios')
    await pg.evaluate('void OM.parents.voiceHelp()'); await pg.wait_for_selector('.vh-steps')
    check('l\'ajuda obre primer els passos de l\'iPad', 'Lectura i veu' in await pg.locator('.vh-steps').text_content())
    r = await pg.evaluate("[document.querySelector('.modal').scrollWidth, document.querySelector('.modal').clientWidth]")
    check('l\'ajuda no surt per la dreta', r[0] <= r[1] + 1, r)
    if SHOTS: await pg.screenshot(path=os.path.join(SHOTS, 'ajuda_ipad.png'))
    for plat in ('android', 'mac', 'windows'):
        await pg.tap(f'[data-plat="{plat}"]')
        check('pestanya ' + plat, await pg.locator('.vh-steps li').count() >= 3)
    await pg.context.close()


TYPE_ALL = r"""async () => {
  // Totes les parades que poden demanar d'escriure: la resposta s'ha de poder fer només amb les tecles de la pantalla.
  const host = document.createElement('div'); document.body.appendChild(host);
  const out = { n: 0, full: 0, bad: [] };
  const C = OM.curriculum;
  for (const a of C.AREAS) for (const u of C.worlds[a].units.filter((x) => x.kind === 'lesson')) for (const L of [1, 3, 5]) for (let t = 0; t < 4; t++) {
    let ex; try { ex = OM.gen[u.gen]({ unit: u, concept: u.concept, level: L, used: new Set(), area: a, key: (w) => w.en }); } catch (e) { continue; }
    if (!ex || ex.kind !== 'type') continue;
    host.innerHTML = ''; let right = 0;
    OM.widgets.type(ex, host, { answer: (c) => { if (c) right++; }, say() {} });
    const keys = {}; host.querySelectorAll('.typebtns .keycap:not(.wide)').forEach((b) => { keys[b.textContent === '␣' ? ' ' : b.textContent.toLowerCase()] = b; });
    if (host.querySelector('.fullpad')) out.full++;
    const input = host.querySelector('input');
    if (input.inputMode !== 'none') out.bad.push(u.id + ' inputmode ' + input.inputMode);
    for (const c of String(ex.answer).toLowerCase()) { if (!keys[c]) out.bad.push(u.id + ' L' + L + ' sense tecla «' + c + '» per a ' + ex.answer); else keys[c].click(); }
    host.querySelector('[data-ok]').click();
    if (!right) out.bad.push(u.id + ' L' + L + ' no es dona per bo: ' + ex.answer);
    out.n++;
  }
  host.remove(); out.bad = Array.from(new Set(out.bad)).slice(0, 8); return out;
}"""

HIDE = """(h) => {
  Object.defineProperty(document, 'hidden', { value: h, configurable: true });
  Object.defineProperty(document, 'visibilityState', { value: h ? 'hidden' : 'visible', configurable: true });
  document.dispatchEvent(new Event('visibilitychange'));
}"""
# Notes creades en engegar la música, amb l'app amagada (cap, tampoc d'efectes) i en tornar-hi
NOTES = """() => {
  let n = 0, tick = null;
  const P = (window.AudioContext || window.webkitAudioContext).prototype, create = P.createOscillator, interval = window.setInterval;
  P.createOscillator = function () { n++; return create.call(this); };
  window.setInterval = (f, ms) => (ms === 4000 ? ((tick = f), 0) : interval(f, ms));
  OM.sound.unlock(); OM.sound.music(true); window.setInterval = interval;
  const first = n; Object.defineProperty(document, 'hidden', { value: true, configurable: true }); tick(); tick();
  OM.sound.play('beat'); OM.sound.tone(440);   // el ritme d'una cançó tampoc no sona amb l'app amagada
  const hidden = n - first; Object.defineProperty(document, 'hidden', { value: false, configurable: true }); tick();
  P.createOscillator = create; OM.sound.music(false);
  return [first > 0, hidden, n - first - hidden > 0];
}"""

async def touch(b):
    print('Teclat, textos i tocs')
    pg = await page(b)
    r = await pg.evaluate(TYPE_ALL)
    check(f"escriure amb les tecles de la pantalla ({r['n']} exercicis, {r['full']} amb teclat sencer)", r['n'] > 50 and r['full'] > 5 and not r['bad'], r)
    check('en anglès, «Tap» i no «Click»', await pg.evaluate("(() => { OM.store.state.settings.fumetLang = 'en'; const t = OM.L('Toca', 'Click the picture. Then click it again.').text; OM.store.state.settings.fumetLang = 'ca'; return t; })()") == 'Tap the picture. Then tap it again.')
    await pg.evaluate("__tts.spoken.length = 0; OM.speech.say([{ text: 'Click the first stop to start.', lang: 'en' }])"); await pg.wait_for_timeout(200)
    check('i també en el que es diu sense passar per OM.L', await pg.evaluate("__tts.spoken.map((s) => s.text).join()") == 'Tap the first stop to start.')
    await pg.evaluate(HIDE, True); await pg.evaluate("__tts.spoken.length = 0; void OM.speech.ca('Segona frase')"); await pg.wait_for_timeout(200)
    quiet = await pg.evaluate('__tts.spoken.length'); await pg.evaluate(HIDE, False); await pg.wait_for_timeout(300)
    check('amb l\'app amagada en Marrac calla, i continua en tornar-hi', [quiet, await pg.evaluate('__tts.spoken.length')] == [0, 1])
    r = await pg.evaluate(NOTES)
    check('ni la música ni els efectes sonen amb l\'app amagada', r == [True, 0, True], r)
    # Un sol toc obre el món (sense que «passar-hi per sobre» parli abans)
    await pg.evaluate("OM.ui.go('home')"); await pg.evaluate('__tts.spoken.length = 0')
    await pg.tap('.world-card'); await pg.wait_for_timeout(150)
    check('un sol toc obre un món', await pg.evaluate('OM.ui.currentName') == 'world')
    await pg.context.close()

    pg = await page(b, 1512, 945, touch=False, ua=UA_MAC)
    r = await pg.evaluate("""(() => { const h = document.createElement('div'); document.body.appendChild(h);
      OM.widgets.type({ kind: 'type', lang: 'ca', answer: 'gat', prompt: { html: '' }, showLetters: false }, h, { answer() {}, say() {} });
      const r = [OM.touch(), OM.platform(), h.querySelector('input').inputMode, h.querySelectorAll('.keycap').length, h.querySelector('[data-ok]').textContent, OM.tapText('Click it')]; h.remove(); return r; })()""")
    check('a l\'ordinador no canvia res (teclat físic, Enter, «Click»)', r == [False, 'mac', 'text', 0, '✔ Enter', 'Click it'], r)
    await pg.evaluate("OM.ui.go('home')"); await pg.wait_for_timeout(300); await pg.evaluate('__tts.spoken.length = 0')
    await pg.hover('.world-card >> nth=2'); await pg.wait_for_timeout(200)
    check('amb el ratolí, passar per sobre d\'un món en diu el nom', await pg.evaluate('__tts.spoken.length') > 0)
    await pg.context.close()


SEED = "window.__s = 1; Math.random = () => { window.__s = (window.__s * 16807) % 2147483647; return window.__s / 2147483647; }"   # exercicis repetibles

async def layout(b):
    print('Pantalles que caben senceres')
    for name, w, h in (('Android 11"', 1280, 636), ('Android 8"', 960, 528), ('iPad mini', 1133, 638), ('iPad', 1180, 714), ('Android vertical', 800, 1116), ('iPad vertical', 820, 1094)):
        pg = await page(b, w, h, profile=False)
        await pg.evaluate(SEED)
        r = await pg.evaluate("[document.querySelector('.logo').getBoundingClientRect().top, document.querySelector('#go').getBoundingClientRect().bottom, innerHeight]")
        check(f'{name}: el títol i «Juguem!» es veuen sense baixar', r[0] >= 0 and r[1] <= r[2], r)
        await pg.evaluate(PROFILE)
        bad = []
        for uid, seed in [(u, s) for u in ('lg-gate-5', 'lg-gate-2', 'm-mult', 'm2-seq', 'r-dict', 'en-gate-3') for s in range(1, 9)]:
            await pg.evaluate("([id, s]) => { window.__s = s * 7919; const u = OM.curriculum.unit(id); OM.store.state.profile.grade = u.g || 'i4'; if (u.concept) OM.adaptive.get(u.concept).level = 1 + s % 5; OM.ui.startUnit(u); }", [uid, seed]); await pg.wait_for_function('OM._dbg && OM._dbg.ex'); await pg.wait_for_timeout(80)
            r = await pg.evaluate("""() => { const b = document.querySelector('.act-body').getBoundingClientRect();
              const f = Array.from(document.querySelectorAll('.act-body > * > *')).map((e) => e.getBoundingClientRect()).filter((r) => r.width > 4 && r.height > 4);
              let over = 0; f.forEach((x, i) => f.slice(i + 1).forEach((y) => { const w = Math.min(x.right, y.right) - Math.max(x.left, y.left), h = Math.min(x.bottom, y.bottom) - Math.max(x.top, y.top); if (w > 12 && h > 12) over++; }));
              return { kind: OM._dbg.ex.kind, bottom: Math.round(b.bottom + scrollY - innerHeight), side: document.documentElement.scrollWidth - innerWidth, over }; }""")
            if r['bottom'] > 60 or r['side'] > 1 or r['over']: bad.append((uid, seed, r))
        check(f'{name}: 48 exercicis hi caben sencers', not bad, bad[:3])
        await pg.context.close()


async def main():
    if SHOTS: os.makedirs(SHOTS, exist_ok=True)
    async with async_playwright() as p:
        b = await p.chromium.launch(**BROWSER)
        await voices(b); await touch(b); await layout(b)
        await b.close()
    print('FAILS', len(fails))

asyncio.run(main())
sys.exit(1 if fails else 0)
