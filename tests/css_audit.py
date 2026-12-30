"""Detecta classes CSS que el JavaScript fa servir però que no tenen cap estil a css/main.css.
(Així es va trobar que els blocs de desenes i unitats no es veien.) No cal navegador."""
import re, glob, os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
# Classes que no necessiten estil propi: ganxos per a JS, prefixos dinàmics o SVG amb atributs propis.
IGNORE = {'m-', 'nav-item', 'd', 'k-', 'lay-', 'mood-', 'more', 'paid', 'cols', 'play', 'shape', 'coin', 'modal-body', 'm-hat', 'm-head',
          'balloons', 'maze', 'g-rep', 'gate-txt', 'ly-t', 'lg-err', 'pin-err', 'clock', 'ck-bg', 'ck-c', 'ck-h', 'ck-m', 'ck-n', 'ck-t',
          # v2.0: ganxos per a JavaScript (els botons ja tenen l'estil .btn) i prefixos dinàmics
          'b10-t', 'b10-u', 'crun', 'cs-clock', 'fit-placed', 'fit-rot', 'iso', 'mode-', 'n', 'p-', 'pk-go', 'pready', 'sc-found', 'sm-show',
          # v2.30: ganxos del panell de pares (l'estil el porten les altres classes de l'element o els seus fills)
          'cp-err', 'his', 'in-good', 'in-hard', 'in-next', 'wk', 'wr-p'}
css = open(os.path.join(ROOT, 'css/main.css')).read()
sel = set(re.findall(r'\.([a-zA-Z][\w-]*)', css))
miss = {}
for f in glob.glob(os.path.join(ROOT, 'js/**/*.js'), recursive=True):
    if '/vendor/' in f: continue
    for m in re.finditer(r'class="([^"\']+)', open(f).read()):
        for c in m.group(1).split():
            if re.match(r'^[a-zA-Z][\w-]*$', c) and c not in sel and c not in IGNORE:
                miss.setdefault(c, set()).add(os.path.relpath(f, ROOT))
for c, fs in sorted(miss.items()): print('SENSE ESTIL', c, sorted(fs))
print('FAILS', len(miss))
