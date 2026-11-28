/* Passe Digital · idiomas (como no site da SlidePoint: escolhe-se no menu ou segue a língua do navegador).
   O texto original está em português; cada idioma tem um dicionário i18n/<código>.json.
   Números, datas e preços passam para o marcador {n} e voltam ao lugar depois de traduzir. */
(function () {
  const LANGS = [['pt', 'Português'], ['en', 'English'], ['es', 'Español'], ['fr', 'Français'], ['de', 'Deutsch'], ['it', 'Italiano'], ['pl', 'Polski']];
  const C = (b) => `<svg viewBox="0 0 20 20" aria-hidden="true"><defs><clipPath id="c${Math.random().toString(36).slice(2, 7)}"><circle cx="10" cy="10" r="10"/></clipPath></defs>${b}</svg>`;
  const FLAGS = {
    pt: '<rect width="8" height="20" fill="#046A38"/><rect x="8" width="12" height="20" fill="#DA291C"/><circle cx="8" cy="10" r="3.6" fill="#FFE900"/><circle cx="8" cy="10" r="2.2" fill="#DA291C"/>',
    en: '<rect width="20" height="20" fill="#012169"/><path d="M0 0l20 20M20 0L0 20" stroke="#fff" stroke-width="4"/><path d="M0 0l20 20M20 0L0 20" stroke="#C8102E" stroke-width="1.6"/><path d="M10 0v20M0 10h20" stroke="#fff" stroke-width="6"/><path d="M10 0v20M0 10h20" stroke="#C8102E" stroke-width="3.4"/>',
    es: '<rect width="20" height="20" fill="#AA151B"/><rect y="5" width="20" height="10" fill="#F1BF00"/>',
    fr: '<rect width="7" height="20" fill="#002654"/><rect x="7" width="6" height="20" fill="#fff"/><rect x="13" width="7" height="20" fill="#CE1126"/>',
    it: '<rect width="7" height="20" fill="#009246"/><rect x="7" width="6" height="20" fill="#fff"/><rect x="13" width="7" height="20" fill="#CE2B37"/>',
    pl: '<rect width="20" height="10" fill="#fff"/><rect y="10" width="20" height="10" fill="#DC143C"/>',
    de: '<rect width="20" height="7" fill="#1a1a1a"/><rect y="7" width="20" height="6" fill="#DD0000"/><rect y="13" width="20" height="7" fill="#FFCE00"/>',
  };
  const flag = (l) => { const id = 'f' + l + Math.random().toString(36).slice(2, 6); return `<svg class="lflag" viewBox="0 0 20 20" aria-hidden="true"><defs><clipPath id="${id}"><circle cx="10" cy="10" r="10"/></clipPath></defs><g clip-path="url(#${id})">${FLAGS[l]}</g><circle cx="10" cy="10" r="9.6" fill="none" stroke="rgba(0,0,0,.12)" stroke-width=".8"/></svg>`; };

  const TOK = /£?\d+(?:[.,:/]\d+)*(?:\s?(?:€|zł|%))?/g;
  const ATTRS = ['placeholder', 'aria-label', 'title', 'alt'];
  const base = (document.currentScript && document.currentScript.src || '').replace(/i18n\.js.*$/, '');
  const cache = {};
  /* idiomas com dicionário pronto (os outros não aparecem no menu) */
  const DISPONIVEIS = ['en', 'es', 'fr', 'de', 'it', 'pl'];
  let L = 'pt', D = {};

  function pick() {
    const q = new URLSearchParams(location.search).get('lang');
    let s = null; try { s = localStorage.getItem('pd-lang'); } catch (e) { }
    const nav = (navigator.language || 'pt').slice(0, 2).toLowerCase();
    return [q, s, nav, 'pt'].find(x => x && LANGS.some(l => l[0] === x));
  }

  function tr(t) {
    if (L === 'pt' || !t) return t;
    const k = t.replace(/\s+/g, ' ').trim(); if (!k) return t;
    const one = (x) => {
      if (D[x] != null) return D[x];
      const nums = []; const m = x.replace(TOK, y => { nums.push(y); return '{n}'; });
      const w = D[m]; if (w == null) return null;
      let i = 0; return w.replace(/\{n\}/g, () => nums[i++] ?? '');
    };
    let v = one(k);
    if (v == null) {
      /* frases compostas («Oyster · Londres»): traduz cada parte separada por « · » */
      if (!k.includes(' · ')) return t;
      let any = false;
      v = k.split(' · ').map(p => { const r = one(p); if (r != null) { any = true; return r; } return p; }).join(' · ');
      if (!any) return t;
    }
    const lead = t.match(/^\s*/)[0], trail = t.match(/\s*$/)[0];
    return lead + v + trail;
  }

  /* guarda o original de cada nó para poder mudar de idioma quantas vezes for preciso */
  const ORIG = new WeakMap(), MINE = new WeakMap(), AORIG = new WeakMap();
  function doText(n) {
    const p = n.parentElement; if (!p || p.closest('script,style,svg,[data-noi18n]')) return;
    if (MINE.get(n) !== n.nodeValue) ORIG.set(n, n.nodeValue);
    const o = ORIG.get(n), v = tr(o);
    if (n.nodeValue !== v) n.nodeValue = v;
    MINE.set(n, n.nodeValue);
  }
  function doAttrs(el) {
    if (!el.getAttribute || el.closest('[data-noi18n]')) return;
    let o = AORIG.get(el); if (!o) { o = {}; AORIG.set(el, o); }
    ATTRS.forEach(a => { if (!el.hasAttribute(a)) return; const cur = el.getAttribute(a); if (o['_' + a] !== cur) o[a] = cur; const v = tr(o[a]); if (cur !== v) el.setAttribute(a, v); o['_' + a] = v; });
  }
  function walk(root) {
    if (root.nodeType === 3) return doText(root);
    if (root.nodeType !== 1) return;
    doAttrs(root);
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
    let n; while ((n = w.nextNode())) n.nodeType === 3 ? doText(n) : doAttrs(n);
  }
  const mo = new MutationObserver(ms => {
    for (const m of ms) {
      if (m.type === 'characterData') { if (MINE.get(m.target) !== m.target.nodeValue) doText(m.target); }
      else if (m.type === 'attributes') doAttrs(m.target);
      else m.addedNodes.forEach(walk);
    }
  });

  async function load(l) {
    if (l === 'pt') return {};
    if (!cache[l]) cache[l] = fetch(base + l + '.json').then(r => r.json()).catch(() => ({}));
    return cache[l];
  }
  async function set(l, from) {
    if (l !== 'pt' && !DISPONIVEIS.includes(l)) l = 'pt';
    D = await load(l); if (l !== 'pt' && !Object.keys(D).length) { l = 'pt'; D = {}; } L = l;
    try { localStorage.setItem('pd-lang', l); } catch (e) { }
    document.documentElement.lang = l === 'pt' ? 'pt-PT' : l;
    if (document.body) walk(document.body);
    document.querySelectorAll('[data-lang-current]').forEach(e => e.innerHTML = flag(l) + '<span>' + l.toUpperCase() + '</span>');
    document.querySelectorAll('[data-lang-opt]').forEach(e => e.classList.toggle('on', e.dataset.langOpt === l));
    /* passa o idioma às molduras (protótipo dentro do iPhone) e à página que nos contém */
    document.querySelectorAll('iframe').forEach(f => { try { f.contentWindow.PD_I18N && f.contentWindow.PD_I18N.set(l, 'pai'); } catch (e) { } });
    if (!from && window.parent !== window) { try { window.parent.PD_I18N && window.parent.PD_I18N.set(l, 'filho'); } catch (e) { } }
    window.dispatchEvent(new CustomEvent('pd-lang', { detail: l }));
  }

  /* menu de idiomas: <div data-lang-menu></div> */
  function menu(el) {
    if (!DISPONIVEIS.length) { el.hidden = true; return; }
    el.classList.add('lmenu');
    el.innerHTML = `<button type="button" class="lbtn" data-lang-current aria-haspopup="true" aria-label="Idioma"></button><div class="lpop" role="menu"><div class="lhd">Idioma</div>${LANGS.filter(([c]) => c === 'pt' || DISPONIVEIS.includes(c)).map(([c, n]) => `<button type="button" role="menuitem" data-lang-opt="${c}" data-noi18n>${flag(c)}<span>${n}</span></button>`).join('')}</div>`;
    const b = el.querySelector('.lbtn');
    b.onclick = e => { e.stopPropagation(); el.classList.toggle('open'); };
    el.querySelectorAll('[data-lang-opt]').forEach(o => o.onclick = () => { el.classList.remove('open'); set(o.dataset.langOpt); });
    document.addEventListener('click', () => el.classList.remove('open'));
  }

  window.PD_I18N = { set, tr, flag, LANGS: LANGS.filter(([c]) => c === 'pt' || DISPONIVEIS.includes(c)), get lang() { return L; } };
  const start = () => {
    document.querySelectorAll('[data-lang-menu]').forEach(menu);
    mo.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
    set(pick(), 'inicio');
  };
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', start) : start();
})();
