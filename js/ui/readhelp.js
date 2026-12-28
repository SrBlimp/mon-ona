/* «Ajuda'm a llegir» (v2.29). Per a qui encara no en sap del tot: als exercicis amb text escrit que ningú no diu en veu alta,
 * un botó 👂 llegeix la paraula síl·laba a síl·laba (la frase, paraula a paraula), marcant cada tros. Després, tocar un tros
 * el torna a dir, i tocar una opció escrita també. No dona mai la resposta: la paraula sencera l'ha d'ajuntar l'infant.
 * Fins a 2n; no surt a la prova de nivell. Fer-lo servir no treu estrelles, però el nivell del concepte no puja (session.js). */
(function () {
  'use strict';
  const OM = window.OM;
  const U = OM.util;
  const GRADES = ['', 'i3', 'i4', 'i5', 'p1', 'p2'];
  const TEXTS = '.readword, .readsentence, .readsent, .readinstr, .sylcar';
  const written = (s) => /[a-zà-ÿ]{2}/i.test(s);
  const langOf = (el, ex) => (el.closest('.en') || el.querySelector('.en') || ex.area === 'en' ? 'en' : 'ca');

  /** Trossos d'un text escrit: les síl·labes si és una sola paraula coneguda; si no, les paraules. */
  function split(text, lang) {
    const word = !/\s/.test(text) && lang === 'ca' && OM.content.catalan.words.find((w) => w.w.toLowerCase() === text.toLowerCase());
    if (!word) return text.split(/\s+/).filter(Boolean);
    let at = 0;
    return word.s.map((s) => text.slice(at, at += s.length));
  }

  OM.readHelp = {
    /** Hi posa el botó si l'exercici ho necessita. Retorna { stop(), nudge() } o null. */
    attach(ex, root, onUse) {
      if (!GRADES.includes(OM.curriculum.gradeOf(ex.area))) return null;
      const W = OM.widgets, said = W._spoken(ex);
      const texts = U.$$(TEXTS, root).filter((el) => !el.closest('.opt, .qbub') && !el.children.length && written(el.textContent) && !said.includes(W._plainWords(el.textContent)));
      // Opcions escrites que no es diuen en tocar-les, si l'enunciat no en diu ja la bona (aleshores triar-la és llegir).
      const btns = U.$$('.options .opt, .qbub', root), good = (ex.options || []).findIndex((o) => String(o.value) === String(ex.answer));
      const label = (i) => { const el = btns[i].querySelector('.opt-word, .letter, .qtile'); return el ? el.textContent.trim() : ''; };
      const mute = btns.length && good >= 0 && !W._saysAnswer(ex, label(good)) ? ex.options.map((o, i) => i).filter((i) => !ex.options[i].say && written(label(i))) : [];
      if (!texts.length && !mute.length) return null;

      const b = U.h('<button class="btn readhelp nav-item">👂 ' + U.esc(OM.Lt('Ajuda\'m a llegir', 'Help me read')) + '</button>');
      const host = texts.length ? texts[texts.length - 1].closest('.syltrain') || texts[texts.length - 1] : U.$('.prompt', root) || root.firstElementChild;
      if (host.classList.contains('prompt')) host.appendChild(b); else host.after(b);
      let parts = null, token = 0;
      const say = (p) => OM.speech.say([{ text: p.text, lang: p.lang, slow: true }]);
      const mark = (p) => { (parts || []).forEach((x) => x.el.classList.toggle('on', x === p)); };
      function open() {
        parts = texts.flatMap((el) => {
          const lang = langOf(el, ex), text = el.textContent.trim();
          const list = el.classList.contains('sylcar') ? [text] : split(text, lang), sep = list.join('') === text ? '' : ' ';
          el.innerHTML = list.map((t) => '<span class="rh-part">' + U.esc(t) + '</span>').join(sep);
          return U.$$('.rh-part', el).map((x, i) => ({ el: x, text: list[i].toLowerCase(), lang }));
        });
        parts.forEach((p) => { p.el.onclick = async () => { const t = ++token; mark(p); await say(p); if (t === token) mark(null); }; });
        mute.forEach((i) => { ex.options[i].hear = [{ text: label(i).toLowerCase(), lang: langOf(btns[i], ex) }]; btns[i].classList.add('hear'); });
      }
      b.onclick = async () => {
        if (!parts) open();
        b.classList.remove('pulse');
        onUse();
        const t = ++token;
        for (const p of parts) {
          if (t !== token || !p.el.isConnected) return;
          mark(p);
          if (!(await say(p))) { if (t === token) mark(null); return; }   // una altra veu l'ha interromput
          await U.sleep(140);
        }
        if (t !== token || !b.isConnected) return;
        mark(null);
        if (mute.length) OM.speech.say([OM.L('Toca cada resposta i te la llegeixo.', 'Click each answer and I will read it to you.')]);
      };
      return { stop() { token++; mark(null); }, nudge() { b.classList.add('pulse'); } };
    },
  };
})();
