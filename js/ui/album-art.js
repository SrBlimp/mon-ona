/* El món de l'Ona — dibuixos dels temes de l'àlbum (v2.14): superherois i cromos de futbol, en SVG propi.
 * Cada adhesiu (parada) es dibuixa segons el tema triat a Pares (settings.albumTheme: 'classic' | 'heroes' | 'football').
 * L'heroi o jugador de cada parada surt de la seva posició dins del món (nom i colors) i del lloc a la pàgina (posició al camp).
 * Tot és inventat: vegeu els comentaris de js/content/album-themes.js.
 */
(function () {
  'use strict';
  const OM = window.OM, U = OM.util;
  const D = () => OM.content.albumThemes;
  const THEMES = ['classic', 'heroes', 'football'];
  const hnum = (str) => parseInt(U.hash(String(str)), 16);   // U.hash torna hexadecimal
  const set = () => (OM.store && OM.store.state && OM.store.state.settings) || {};

  function theme() { const t = set().albumTheme; return THEMES.includes(t) ? t : 'classic'; }
  function team(id) { const T = D().TEAMS; return T.find((t) => t.id === (id || set().team)) || T.find((t) => t.id === 'g-green'); }
  const teamLabel = (t) => t.generic ? 'Colors ' + t.col : t.city + ' · ' + t.col;
  function teamName() { return String(set().teamName || '').trim(); }
  /** Aspecte de l'infant a la carta especial: { skin: 0..3, hair: 'long' | 'short' | 'curly' } ('' = segons si és nena o nen). */
  function look() {
    const l = set().albumLook || {};
    return { skin: Math.max(0, Math.min(3, +l.skin || 0)), hair: ['long', 'short', 'curly'].includes(l.hair) ? l.hair : (OM.isBoy() ? 'short' : 'long') };
  }

  let uid = 0;
  const id = (p) => p + (++uid).toString(36);
  const PET = (x, y, s) => '<g transform="translate(' + x + ',' + y + ') scale(' + s + ')"><ellipse cx="12" cy="20" rx="13" ry="11" fill="#7bd389"/><circle cx="12" cy="6" r="9" fill="#7bd389"/>' +
    '<path d="M5,0 L3,-7 L8,-2Z M19,0 L21,-7 L16,-2Z" fill="#ffb347"/><circle cx="9" cy="5" r="1.6" fill="#2b2147"/><circle cx="15" cy="5" r="1.6" fill="#2b2147"/>' +
    '<path d="M-1,18 L-8,12 L0,13Z" fill="#9be7a8"/><path d="M25,18 L32,12 L24,13Z" fill="#9be7a8"/></g>';

  /* ---------- Superheroi ---------- */
  function heroSvg(o) {
    const g = id('hg'), up = o.pose === 'up', hc = o.hc, s = o.skin;
    const ray = (i) => { const a = i * Math.PI / 6, b = a + 0.25; return '<path d="M60,62 L' + (60 + 90 * Math.cos(a)).toFixed(1) + ',' + (62 + 90 * Math.sin(a)).toFixed(1) + ' L' + (60 + 90 * Math.cos(b)).toFixed(1) + ',' + (62 + 90 * Math.sin(b)).toFixed(1) + 'Z" fill="#fff" opacity=".35"/>'; };
    const hair = o.hair === 'long'
      ? '<path d="M41,36 Q40,12 60,13 Q80,12 79,36 L82,56 Q74,50 74,34 Q60,24 46,34 Q46,50 38,56Z" fill="' + hc + '"/>'
      : o.hair === 'curly'
        ? '<circle cx="44" cy="24" r="9" fill="' + hc + '"/><circle cx="76" cy="24" r="9" fill="' + hc + '"/><path d="M42,32 Q44,14 60,14 Q76,14 78,32 Q68,22 60,24 Q50,22 42,32Z" fill="' + hc + '"/>'
        : '<path d="M42,32 Q42,13 60,14 Q78,13 78,32 Q72,22 64,25 L60,20 L56,25 Q48,22 42,32Z" fill="' + hc + '"/>';
    const sym = U.esc(o.sym);
    return '<svg viewBox="0 0 120 140" aria-hidden="true"><defs><radialGradient id="' + g + '"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="' + o.bg + '"/></radialGradient></defs>' +
      '<rect width="120" height="140" fill="url(#' + g + ')"/>' + [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(ray).join('') +
      '<path d="M42,52 Q30,95 24,128 L96,128 Q90,95 78,52Z" fill="' + o.c2 + '" stroke="rgba(0,0,0,.15)" stroke-width="2"/>' +
      '<rect x="47" y="96" width="11" height="30" rx="5" fill="' + o.c1 + '"/><rect x="62" y="96" width="11" height="30" rx="5" fill="' + o.c1 + '"/>' +
      '<rect x="45" y="120" width="14" height="10" rx="4" fill="' + o.c2 + '"/><rect x="61" y="120" width="14" height="10" rx="4" fill="' + o.c2 + '"/>' +
      (up ? '<path d="M78,62 Q92,48 90,24" stroke="' + o.c1 + '" stroke-width="11" stroke-linecap="round" fill="none"/><circle cx="90" cy="22" r="7" fill="' + o.c2 + '"/>'
        : '<path d="M78,62 Q90,76 86,92" stroke="' + o.c1 + '" stroke-width="11" stroke-linecap="round" fill="none"/><circle cx="86" cy="94" r="6.5" fill="' + o.c2 + '"/>') +
      '<path d="M42,62 Q30,76 34,92" stroke="' + o.c1 + '" stroke-width="11" stroke-linecap="round" fill="none"/><circle cx="34" cy="94" r="6.5" fill="' + o.c2 + '"/>' +
      '<rect x="40" y="50" width="40" height="52" rx="16" fill="' + o.c1 + '" stroke="rgba(0,0,0,.12)" stroke-width="2"/>' +
      '<rect x="41" y="90" width="38" height="7" fill="' + o.c2 + '"/><rect x="55" y="89" width="10" height="9" rx="2" fill="#ffd23f"/>' +
      '<circle cx="60" cy="70" r="13" fill="#fff" stroke="' + o.c2 + '" stroke-width="3"/>' +
      '<text x="60" y="' + (o.sym.length > 2 ? 74 : 76) + '" text-anchor="middle" font-family="Fredoka, sans-serif" font-weight="700" font-size="' + (o.sym.length > 2 ? 9 : o.sym.length > 1 ? 12 : 18) + '" fill="' + o.c2 + '">' + sym + '</text>' +
      '<circle cx="60" cy="34" r="18" fill="' + s + '"/>' + hair +
      '<path d="M43,32 Q60,26 77,32 L76,40 Q60,35 44,40Z" fill="' + o.c2 + '"/>' +
      '<ellipse cx="53" cy="35" rx="4" ry="3.4" fill="#fff"/><ellipse cx="67" cy="35" rx="4" ry="3.4" fill="#fff"/>' +
      '<circle cx="53.5" cy="35.3" r="1.8" fill="#2b2147"/><circle cx="67.5" cy="35.3" r="1.8" fill="#2b2147"/>' +
      '<path d="M53,43 Q60,49 67,43" stroke="#2b2147" stroke-width="2.2" fill="none" stroke-linecap="round"/>' +
      (o.pet ? PET(88, 92, 0.9) : '') + '</svg>';
  }

  /* ---------- Jugador o jugadora ---------- */
  const SHIRT = 'M38,62 Q60,56 82,62 L98,74 L90,88 L82,82 L82,112 L38,112 L38,82 L30,88 L22,74Z';
  function shirtFill(t, clip) {
    let inner = '<rect x="20" y="56" width="80" height="58" fill="' + t.a + '"/>';
    if (t.pat === 'stripes') for (let i = 1; i < 8; i += 2) inner += '<rect x="' + (20 + i * 10) + '" y="56" width="10" height="58" fill="' + t.b + '"/>';
    else if (t.pat === 'band') inner += '<rect x="20" y="74" width="80" height="12" fill="' + t.b + '"/>';
    else if (t.pat === 'sash') inner += '<path d="M30,56 L44,56 L90,114 L76,114Z" fill="' + t.b + '"/>';
    else if (t.pat === 'halves') inner += '<rect x="60" y="56" width="40" height="58" fill="' + t.b + '"/>';
    else if (t.pat === 'tri') inner += '<rect x="47" y="56" width="26" height="58" fill="' + t.b + '"/><rect x="73" y="56" width="27" height="58" fill="' + t.c + '"/>';
    if (t.trim) inner += '<rect x="20" y="56" width="80" height="6" fill="' + t.trim + '"/>';
    return '<g clip-path="url(#' + clip + ')">' + inner + '</g>';
  }
  const light = (c) => ['#ffffff', '#ffe667', '#ffd23f', '#8ac3ee'].includes(c);
  function shirtOnly(t) {
    const c = id('sc');
    return '<svg viewBox="18 54 84 62" aria-hidden="true"><defs><clipPath id="' + c + '"><path d="' + SHIRT + '"/></clipPath></defs>' +
      '<path d="' + SHIRT + '" fill="#fff"/>' + shirtFill(t, c) + '<path d="' + SHIRT + '" fill="none" stroke="rgba(0,0,0,.3)" stroke-width="2"/></svg>';
  }
  function playerSvg(o, t) {
    const c = id('pc'), s = o.skin, hc = o.hc;
    const dark = light(t.a) && (t.pat === 'solid' || t.pat === 'band' || t.pat === 'sash' || light(t.b));
    const hair = o.hair === 'long'
      ? '<path d="M40,40 Q38,16 60,17 Q82,16 80,40 Q74,26 60,26 Q46,26 40,40Z" fill="' + hc + '"/><path d="M78,30 Q92,34 86,52 Q82,44 78,42Z" fill="' + hc + '"/>'
      : o.hair === 'curly' ? [0, 1, 2, 3, 4, 5, 6].map((i) => '<circle cx="' + (43 + i * 5.7).toFixed(1) + '" cy="' + (22 + Math.abs(3 - i) * 2) + '" r="6" fill="' + hc + '"/>').join('')
        : '<path d="M41,36 Q40,17 60,17 Q80,17 79,36 Q72,25 60,27 Q48,25 41,36Z" fill="' + hc + '"/>';
    const coach = o.coach;
    return '<svg viewBox="0 0 120 140" aria-hidden="true"><rect width="120" height="140" fill="#cfeedd"/><rect width="120" height="58" fill="#bfe3ff"/>' +
      '<path d="M0,58 Q60,48 120,58 L120,64 L0,64Z" fill="#8a7bd6" opacity=".35"/>' +
      [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((i) => '<circle cx="' + (6 + i * 10) + '" cy="' + (50 + (i % 2) * 3) + '" r="3" fill="' + ['#ff5d8f', '#ffd23f', '#2f7cf6', '#22b573'][i % 4] + '" opacity=".5"/>').join('') +
      '<rect y="64" width="120" height="76" fill="#7fd09a"/>' + [0, 1, 2, 3].map((i) => '<rect y="' + (64 + i * 20) + '" width="120" height="10" fill="#8edba8"/>').join('') +
      '<path d="M0,118 Q60,105 120,118" stroke="#fff" stroke-width="2" fill="none" opacity=".8"/>' +
      '<defs><clipPath id="' + c + '"><path d="' + SHIRT + '"/></clipPath></defs>' +
      (coach ? '<path d="' + SHIRT + '" fill="#3d3d5c"/><path d="M52,60 L60,76 L68,60" fill="#fff"/><rect x="58" y="66" width="4" height="22" fill="' + t.a + '" stroke="rgba(0,0,0,.2)"/>'
        : '<path d="' + SHIRT + '" fill="#fff"/>' + shirtFill(t, c)) +
      '<path d="' + SHIRT + '" fill="none" stroke="rgba(0,0,0,.25)" stroke-width="2"/>' +
      '<circle cx="27" cy="92" r="5.5" fill="' + s + '"/><circle cx="93" cy="92" r="5.5" fill="' + s + '"/>' +
      (coach ? '<rect x="40" y="110" width="40" height="30" rx="3" fill="#3d3d5c"/>'
        : '<rect x="40" y="110" width="40" height="16" rx="3" fill="' + t.sh + '" stroke="rgba(0,0,0,.2)" stroke-width="1.5"/>' +
          '<rect x="44" y="126" width="12" height="14" fill="' + t.a + '" stroke="rgba(0,0,0,.2)"/><rect x="64" y="126" width="12" height="14" fill="' + t.a + '" stroke="rgba(0,0,0,.2)"/>') +
      '<rect x="51" y="54" width="18" height="10" fill="' + s + '"/><circle cx="60" cy="38" r="19" fill="' + s + '"/>' + hair +
      '<circle cx="53" cy="40" r="2.4" fill="#2b2147"/><circle cx="67" cy="40" r="2.4" fill="#2b2147"/>' +
      '<circle cx="49" cy="46" r="3" fill="#ff8fa8" opacity=".5"/><circle cx="71" cy="46" r="3" fill="#ff8fa8" opacity=".5"/>' +
      '<path d="M53,47 Q60,53 67,47" stroke="#2b2147" stroke-width="2.2" fill="none" stroke-linecap="round"/>' +
      (o.gk ? '<circle cx="27" cy="92" r="7" fill="#ffd23f"/><circle cx="93" cy="92" r="7" fill="#ffd23f"/>' : '') +
      (o.num ? '<text x="60" y="96" text-anchor="middle" font-family="Fredoka, sans-serif" font-weight="700" font-size="20" fill="' + (dark ? '#2b2147' : '#fff') + '" stroke="' + (dark ? 'none' : 'rgba(0,0,0,.35)') + '" stroke-width="1">' + o.num + '</text>' : '') +
      (o.ball ? '<g transform="translate(96,118)"><circle r="9" fill="#fff" stroke="#2b2147" stroke-width="1.5"/><path d="M0,-4 L4,-1 L2.5,4 L-2.5,4 L-4,-1Z" fill="#2b2147"/></g>' : '') +
      (o.pet ? PET(92, 104, 0.8) : '') + '</svg>';
  }

  /* ---------- Qui hi ha a cada parada ---------- */
  const WC = { read: '#1fa36b', math: '#f08c1a', en: '#2f7cf6', logic: '#7c6cff', feel: '#ff5d8f', sci: '#00a6a6', soc: '#c27b2a', robot: '#5c6b80', art: '#c2185b', abac: '#0f766e' };
  /** Posició de la parada dins del seu món (ordre del fitxer de continguts: estable entre versions). */
  function worldIdx(u) { const w = OM.curriculum.worlds[u.area]; return w ? Math.max(0, w.units.indexOf(u)) : 0; }
  /** Lloc de la parada a la seva pàgina de l'àlbum (0..11) o -1. */
  function slotOf(u) { const pg = u.g && OM.rewards.pageOf ? OM.rewards.pageOf(u) : null; return pg ? pg.units.findIndex((x) => x.id === u.id) : -1; }
  const pick = (arr, n) => arr[((n % arr.length) + arr.length) % arr.length];

  function heroOf(u) {
    const d = D(), i = worldIdx(u), list = d.HERO_POWERS[u.area] || d.HERO_POWERS.math;
    const k = Math.floor(i / list.length), pw = list[i % list.length], ti = d.HERO_TITLES[(i + k) % d.HERO_TITLES.length], fem = (i + k) % 2 === 0;
    const col = pick(d.HERO_COLORS, i * 5 + (hnum(u.area) % 7)), h = hnum(u.id);
    const caName = (fem ? ti[0] : ti[1]) + ' ' + pw[0], enName = ti[2] + ' ' + pw[1];
    return { kind: 'hero', ca: caName, en: enName, sub: OM.isEn() ? caName : enName, name: OM.Lt(caName, enName), powCa: pw[3], powEn: pw[4],
      art: { c1: col[0], c2: col[1], bg: '#ffffff', sym: pw[2], skin: pick(d.SKIN, h), hair: pick(['long', 'short', 'curly'], h >> 3), hc: pick(d.HAIR, h >> 5), pose: i % 3 === 0 ? 'up' : '' },
      frame: col[0] };
  }
  function playerOf(u) {
    const d = D(), i = worldIdx(u), f = d.FIRST[i % d.FIRST.length], last = d.LAST[(i * 7 + Math.floor(i / d.FIRST.length)) % d.LAST.length];
    const slot = Math.max(0, slotOf(u)), sl = d.SLOTS[slot % 12], pos = d.POS[sl[0]], fem = f[1] === 'f', h = hnum(u.id);
    const num = sl[1], a = num > 1 ? 1 + (h % (num - 1)) : 0;
    const name = f[0] + ' ' + last, posCa = fem ? pos[1] : pos[2];
    return { kind: 'player', ca: name, en: name, name, sub: pos[0] + ' ' + OM.Lt(posCa, pos[3]), posCa, posEn: pos[3], num, coach: sl[0] === 'co',
      sum: num > 1 ? num + ' = ' + a + ' + ' + (num - a) : '',
      art: { num: num || '', skin: pick(d.SKIN, h), hair: fem ? pick(['long', 'curly', 'long'], h >> 3) : pick(['short', 'curly', 'short'], h >> 3), hc: sl[0] === 'co' ? '#9a9a9a' : pick(d.HAIR, h >> 5), ball: sl[0] === 'fw' || sl[0] === 'mf', gk: sl[0] === 'gk', coach: sl[0] === 'co' },
      frame: WC[u.area] || '#1fa36b' };
  }
  function infoOf(u) { return theme() === 'football' ? playerOf(u) : heroOf(u); }

  /** Carta d'una parada aconseguida (mini: per a la pàgina de l'àlbum). */
  function card(u, mini) {
    const inf = infoOf(u);
    const svg = inf.kind === 'hero' ? heroSvg(Object.assign({}, inf.art, { bg: inf.frame + '33' })) : playerSvg(inf.art, team());
    return '<span class="alcard' + (mini ? ' mini' : '') + '" style="--c1:' + inf.frame + '"><span class="ac-top">' + U.esc(inf.name) + '<small>' + U.esc(inf.sub) + '</small></span>' + svg +
      (mini ? '' : '<span class="ac-bot">' + U.esc(inf.kind === 'hero' ? '⚡ ' + OM.Lt(inf.powCa, inf.powEn) : inf.sum ? OM.Lt('Dorsal ', 'Number ') + inf.num + ' · ' + inf.sum : OM.Lt('L\'entrenadora de l\'equip', 'The team coach')) + '</span>') + '</span>';
  }
  /** Carta especial de pàgina plena: l'infant com a superheroi o amb la samarreta de l'equip, amb el drac al costat. */
  function special(mini) {
    const L = look(), d = D(), name = OM.store.name || 'Tu';
    if (theme() === 'football') {
      const tn = teamName();
      return '<span class="alcard special' + (mini ? ' mini' : '') + '" style="--c1:#ffb347"><span class="ac-top">' + U.esc(name) + '<small>⭐ ' + U.esc(OM.Lt(OM.G('Capitana', 'Capità'), 'Captain')) + '</small></span>' +
        playerSvg({ num: 10, skin: d.SKIN[L.skin], hair: L.hair, hc: d.HAIR[1], pet: true, ball: true }, team()) +
        (mini ? '' : '<span class="ac-bot">' + U.esc(tn ? tn : OM.Lt('Pàgina plena!', 'Full page!')) + '</span>') + '</span>';
    }
    return '<span class="alcard special' + (mini ? ' mini' : '') + '" style="--c1:#ffb347"><span class="ac-top">' + U.esc(OM.Lt('Súper ', 'Super ') + name) + '<small>⭐ ' + U.esc(OM.Lt('Pàgina plena!', 'Full page!')) + '</small></span>' +
      heroSvg({ c1: '#ffb347', c2: '#ff5d8f', bg: '#fff1c9', sym: '★', skin: d.SKIN[L.skin], hair: L.hair, hc: d.HAIR[1], pose: 'up', pet: true }) +
      (mini ? '' : '<span class="ac-bot">' + U.esc(OM.Lt('Amb ' + OM.petArt() + ' de company', 'With ' + OM.petName() + ' by your side')) + '</span>') + '</span>';
  }
  /** Què diu en Marrac en tocar una carta. */
  function sayOf(u) {
    const inf = infoOf(u);
    if (inf.kind === 'hero') return OM.L(inf.ca + '! ' + inf.powCa + '.', inf.en + '! ' + inf.powEn + '.');
    if (inf.coach) return OM.L(inf.ca + ', ' + inf.posCa.toLowerCase() + ' de l\'equip.', inf.en + ', the team ' + inf.posEn.toLowerCase() + '.');
    return OM.L(inf.ca + ', ' + inf.posCa.toLowerCase() + ', dorsal ' + inf.num + '.', inf.en + ', ' + inf.posEn.toLowerCase() + ', number ' + inf.num + '.');
  }
  /** Etiqueta del premi a la pantalla de resultats (adhesiu, heroi o cromo nou). */
  function gainHtml(res) {
    if (!res.sticker) return '';
    const u = res.stickerUnit && OM.curriculum.unit(res.stickerUnit), t = theme();
    if (!u || t === 'classic') return '<span class="gain sticker">' + res.sticker + ' ' + U.esc(OM.Lt('Adhesiu nou!', 'New sticker!')) + '</span>';
    const inf = infoOf(u);
    return '<span class="gain sticker acgain">' + (inf.kind === 'hero' ? heroSvg(Object.assign({}, inf.art, { bg: inf.frame + '33' })) : playerSvg(inf.art, team())) +
      U.esc((t === 'heroes' ? OM.Lt('Heroi nou: ', 'New hero: ') : OM.Lt('Cromo nou: ', 'New card: ')) + inf.name) + '</span>';
  }
  function gainLine(res) {
    const t = theme();
    if (t === 'heroes') return OM.L('I un heroi nou per a l\'àlbum!', 'And a new hero for your album!');
    if (t === 'football') return OM.L('I un cromo nou per a l\'àlbum!', 'And a new player card for your album!');
    return OM.L('I tens un adhesiu nou per a l\'àlbum.', 'And you have a new sticker for your album.');
  }

  /* ---------- Pares → Configuració → Àlbum ---------- */
  function parentsFieldset() {
    const st = set(), t = theme(), L = look(), d = D(), cur = team();
    const opt = (v, l, on) => '<option value="' + v + '"' + (on ? ' selected' : '') + '>' + l + '</option>';
    return '<fieldset class="alb-theme"><legend>Àlbum</legend>' +
      '<label>Tema de l\'àlbum <select id="s-albtheme">' + opt('classic', '📒 Adhesius (clàssic)', t === 'classic') + opt('heroes', '🦸 Superherois', t === 'heroes') + opt('football', '⚽ Futbol', t === 'football') + '</select></label>' +
      '<p class="muted small">Els adhesius ja guanyats es veuen amb el tema nou: canviar de tema no fa perdre res. Tots els herois i jugadors són inventats.</p>' +
      '<div class="at-team"' + (t === 'football' ? '' : ' hidden') + '><p><b>Equip ' + U.esc(OM.deName()) + '</b> <span class="muted small">(colors, ciutat i sobrenom de l\'afició; sense escuts)</span></p>' +
      '<input id="s-teamq" class="at-q" type="search" placeholder="Cerca: ciutat, colors o sobrenom (p. ex. periquitos, bètics, Andorra)" autocomplete="off">' +
      '<div class="at-teams">' + d.TEAMS.map((x) => '<button type="button" class="at-t' + (x.id === cur.id ? ' on' : '') + '" data-team="' + x.id + '" data-q="' + U.esc((x.city + ' ' + x.col + ' ' + (x.nick || '') + (x.generic ? ' colors altres barri escola' : '')).toLowerCase()) + '">' +
        shirtOnly(x) + '<b>' + U.esc(x.generic ? 'Colors' : x.city) + '</b><small>' + U.esc(x.col) + '</small>' + (x.nick ? '<small class="at-nick">' + U.esc(x.nick) + '</small>' : '') + '</button>').join('') + '</div>' +
      '<label>Nom de l\'equip (opcional) <input id="s-teamname" maxlength="24" value="' + U.esc(st.teamName || '') + '" placeholder="Per exemple: el meu equip"></label>' +
      '<p class="muted small">Si no trobeu l\'equip, trieu els colors que s\'hi assemblin i escriviu-ne el nom: queda només a les dades d\'aquest infant.</p></div>' +
      '<div class="at-look"' + (t === 'classic' ? ' hidden' : '') + '><p><b>Carta especial de pàgina plena</b> <span class="muted small">(' + U.esc(OM.artName()) + ' amb ' + U.esc(OM.petArt()) + ')</span></p>' +
      '<label>To de pell <span class="at-skins">' + d.SKIN.map((c, i) => '<button type="button" class="at-skin' + (i === L.skin ? ' on' : '') + '" data-skin="' + i + '" style="background:' + c + '" aria-label="To ' + (i + 1) + '"></button>').join('') + '</span></label>' +
      '<label>Cabells <select id="s-hair">' + opt('long', 'Llargs', L.hair === 'long') + opt('short', 'Curts', L.hair === 'short') + opt('curly', 'Arrissats', L.hair === 'curly') + '</select></label>' +
      '<div class="at-prev">' + (t === 'classic' ? '' : special(false)) + '</div></div></fieldset>';
  }
  function bindParents(b, save) {
    const fs = U.$('.alb-theme', b);
    if (!fs) return;
    const redraw = () => { const n = document.createElement('div'); n.innerHTML = parentsFieldset(); fs.replaceWith(n.firstChild); bindParents(b, save); };
    U.$('#s-albtheme', fs).onchange = (e) => { save((s) => { s.settings.albumTheme = e.target.value; }); redraw(); };
    U.$$('.at-t', fs).forEach((x) => { x.onclick = () => { save((s) => { s.settings.team = x.dataset.team; }); redraw(); }; });
    const q = U.$('#s-teamq', fs);
    if (q) q.oninput = () => { const v = q.value.trim().toLowerCase(); U.$$('.at-t', fs).forEach((x) => { x.hidden = !!v && !x.dataset.q.includes(v); }); };
    const tn = U.$('#s-teamname', fs);
    if (tn) tn.onchange = () => { const v = tn.value.replace(/[<>]/g, '').trim().slice(0, 24); save((s) => { s.settings.teamName = v; }); redraw(); };
    U.$$('.at-skin', fs).forEach((x) => { x.onclick = () => { save((s) => { s.settings.albumLook = Object.assign({}, s.settings.albumLook, { skin: +x.dataset.skin }); }); redraw(); }; });
    const hr = U.$('#s-hair', fs);
    if (hr) hr.onchange = () => { save((s) => { s.settings.albumLook = Object.assign({}, s.settings.albumLook, { hair: hr.value }); }); redraw(); };
  }

  OM.albumArt = { THEMES, theme, team, teamLabel, teamName, look, heroSvg, playerSvg, shirtOnly, heroOf, playerOf, infoOf, card, special, sayOf, gainHtml, gainLine, parentsFieldset, bindParents };
})();
