"""(v2.24) Veu catalana pròpia «Ona»: mides dels fitxers, baixada des de Pares → Veus, parlar, «ny», cancel·lar,
sense connexió, memòria cau a part, avaria (torna a la veu del sistema) i esborrar-la. Captures a SHOTS=..."""
import asyncio, os, re
BROWSER = {'executable_path': os.environ['CHROME']} if os.environ.get('CHROME') else {'channel': 'chrome'}
from playwright.async_api import async_playwright
URL = os.environ.get('OM_URL', 'http://localhost:8001/index.html')
SHOTS = os.environ.get('SHOTS', '')
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
fails = []
def check(name, ok, extra=''):
    print(('✔ ' if ok else '✘ ') + name, extra if not ok else '')
    if not ok: fails.append(name)

async def voices_tab(pg):
    await pg.wait_for_function('() => !!(OM.ui.view || document.body.dataset.screen)')
    await pg.evaluate("OM.ui.go('parents', { ok: true, tab: 'voices' })")
    await pg.wait_for_selector('#v-ona')

async def main():
    src = open(os.path.join(ROOT, 'js/core/ona-voice.js'), encoding='utf-8').read()
    sizes = dict((f, int(n)) for f, n in re.findall(r"'([\w.-]+)': (\d+)", src.split('const FILES = ')[1].split('\n')[0]))
    real = {f: os.path.getsize(os.path.join(ROOT, 'assets/veu/ona-1', f)) for f in sizes}
    check('mides dels fitxers', len(sizes) == 7 and sizes == real, str((sizes, real)))
    async with async_playwright() as p:
        b = await p.chromium.launch(**BROWSER)
        cx = await b.new_context(viewport={'width': 1512, 'height': 945}, device_scale_factor=2 if SHOTS else 1)
        pg = await cx.new_page()
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(URL); await pg.wait_for_selector('#kid-name, #go')
        await pg.evaluate("OM.store.change(s => { s.profile.nameSet = true; s.profile.grade = 'i4'; s.profile.gradeSet = true; }, {now: true}); OM.ui.go('start')")
        await pg.evaluate('navigator.serviceWorker.ready.then(() => 1)')
        await pg.mouse.click(5, 5)
        check('per defecte no es baixa res', await pg.evaluate("caches.has('veu-ona-1').then(async (h) => !h || !(await (await caches.open('veu-ona-1')).keys()).length)"))
        await voices_tab(pg)
        if SHOTS: await pg.screenshot(path=SHOTS + '/1-baixar.png')
        await pg.evaluate("window.__p = []; void OM.bus.on('ona', () => __p.push(OM.onaVoice.progress))")
        await pg.click('#v-ona-get')
        await pg.wait_for_function('() => OM.onaVoice.ready', timeout=40000)
        await pg.wait_for_timeout(200)
        check('ha avisat del progrés', await pg.evaluate('__p.some((x) => x > 0 && x < 1)'))
        check('triada en acabar', await pg.evaluate("OM.onaVoice.active() && document.querySelector('#v-ca').value === OM.onaVoice.NAME"))
        if SHOTS:
            await pg.screenshot(path=SHOTS + '/2-baixada.png')
        # Parla de debò, amb les paraules marcades en ordre
        r = await pg.evaluate("""async () => { const w = []; const t = performance.now();
          const ok = await OM.speech.say([{ text: 'Hola, Ona! Quantes pomes hi ha?', lang: 'ca' }], { onBoundary: (i) => w.push(i) });
          return { ok, ms: performance.now() - t, w, err: OM.onaVoice.error }; }""")
        check('parla', r['ok'] and r['ms'] > 1500 and len(r['w']) == 6 and not r['err'], str(r))
        ph = await pg.evaluate("""async () => { const o = {}; for (const t of ['Set menys dos.', 'Té sis anys.', 'La muntanya.', "l'11 de maig"]) o[t] = (await OM.onaVoice.prepare(t, 0.92)).ph; return o; }""")
        check('«menys» i «anys» amb ny clara', all('ɲjs' in ph[k] for k in ['Set menys dos.', 'Té sis anys.']) and 'ɲə' in ph['La muntanya.'], str(ph))
        check('«l\'11» → «l\'onze»', 'ˈonzə' in ph["l'11 de maig"] and 'elə' not in ph["l'11 de maig"], str(ph))
        ms = await pg.evaluate("async () => { const t = performance.now(); const q = OM.speech.ca('Una frase ben llarga per poder-la aturar a mig dir, abans que s\\'acabi.'); setTimeout(() => OM.speech.cancel(), 900); await q; return performance.now() - t; }")
        check('cancel·lar atura a l\'instant', ms < 1300, str(ms))
        slow = await pg.evaluate("async () => { const a = await OM.onaVoice.prepare('Una poma vermella.', 0.92), b = await OM.onaVoice.prepare('Una poma vermella.', 0.57); return b.dur / a.dur; }")
        check('la tortuga va més lenta', slow > 1.3, str(slow))
        check('memòria cau a part', await pg.evaluate("(async () => { for (const k of await caches.keys()) if (k !== 'veu-ona-1') for (const r of await (await caches.open(k)).keys()) if (r.url.includes('/assets/veu/')) return false; return true; })()"))
        # Sense connexió, tornant a obrir l'app
        await cx.set_offline(True)
        await pg.reload(); await pg.wait_for_function('() => window.OM && OM.onaVoice && OM.onaVoice.ready', timeout=20000)
        check('sense connexió parla igual', await pg.evaluate("OM.onaVoice.prepare('Bon dia!', 0.92).then((a) => a.dur > 0.3)"))
        await cx.set_offline(False)
        # Avaria: ha de tornar a la veu del sistema i no bloquejar l'app
        r = await pg.evaluate("""async () => { const sys = []; OM.speech._utterSystem = (t) => { sys.push(t); return Promise.resolve(); };
          OM.onaVoice.prepare = () => Promise.reject(new Error('prova')); await OM.speech.ca('Una. Dues. Tres.'); return { sys, ready: OM.onaVoice.ready }; }""")
        check('si falla, parla el sistema', r == {'sys': ['Una.', 'Dues.', 'Tres.'], 'ready': False}, str(r))
        await pg.reload(); await pg.wait_for_function('() => window.OM && OM.onaVoice && OM.onaVoice.ready', timeout=20000)
        await voices_tab(pg); await pg.click('#v-ona-del'); await pg.wait_for_selector('#v-ona-get')
        check('esborrar-la', await pg.evaluate("caches.has('veu-ona-1').then((h) => !h && !OM.onaVoice.installed && OM.store.state.settings.voiceCa === '')"))
        # Baixada aturada
        await pg.evaluate("""() => { const f = window.fetch; window.fetch = (u, o) => String(u).includes('ort.wasm')
          ? Promise.resolve(new Response(new ReadableStream({ start(c) { c.enqueue(new Uint8Array(3e6)); o.signal.addEventListener('abort', () => c.error(new DOMException('x', 'AbortError'))); } }))) : f(u, o); }""")
        await pg.evaluate("void OM.onaVoice.download().then((v) => { window.__d = v; })"); await pg.wait_for_function('() => OM.onaVoice.progress > 0.68')
        if SHOTS: await pg.screenshot(path=SHOTS + '/3-baixant.png')
        await pg.evaluate('OM.onaVoice.cancelDownload()'); await pg.wait_for_function('() => window.__d === false')
        check('aturar la baixada', await pg.evaluate('OM.onaVoice.progress === null && !OM.onaVoice.installed && !OM.onaVoice.error'))
        check('sense errors de JavaScript', not errs, str(errs))
        await b.close()
    print('OK' if not fails else 'FALLA: ' + ', '.join(fails))
    raise SystemExit(1 if fails else 0)
asyncio.run(main())
