/* =========================================================
   Noisette Kahve & Tatlı — Üst menüdeki site araması
   Yazdıkça ürün, sayfa, şube ve çekirdek önerir (ARIA combobox).
   - Ok tuşları önerilerde gezinir, Enter seçileni açar; öneri seçili
     değilse menü sayfasında arama yapılır (menu.html?q=…).
   - Esc önerileri kapatır, ikinci Esc kutuyu temizler.
   JavaScript yoksa form yine menu.html?q=… adresine gider.
   ========================================================= */
(function () {
  'use strict';

  function init() {
    const C = window.CAFE;
    const D = window.CAFE_DATA;
    const form = document.querySelector('.site-search');
    if (!C || !D || !form) return;
    const input = form.querySelector('.site-search-input');
    const norm = (t) => C.normalize(String(t || ''));
    const esc = C.escapeHTML;

    /* ---------- Arama dizini ---------- */
    const cat = Object.fromEntries(D.CATEGORIES.map((c) => [c.id, c.label]));
    const index = [];
    D.MENU.forEach((m) => index.push({
      type: 'Ürün', title: m.name, sub: `${cat[m.cat]} · ${m.price} ₺${m.season ? ' · mevsimlik' : ''}`,
      href: `menu.html?urun=${encodeURIComponent(m.id)}`, img: m.photo,
      hay: norm([m.name, m.desc, m.ingredients, cat[m.cat], m.diet.map((d) => D.DIETS[d].label).join(' ')].join(' ')), w: 3
    }));
    [
      ['Ana sayfa', 'index.html', 'anasayfa giris noisette'],
      ['Menü', 'menu.html', 'menu kahve tatli fiyat liste'],
      ['Çekirdekten fincana', 'yolculuk.html', 'yolculuk cekirdek kavurma hasat demleme koken'],
      ['Hakkımızda', 'hakkimizda.html', 'hakkimizda hikaye ekip biz'],
      ['Şubeler', 'subeler.html', 'sube harita adres konum en yakin 3d maket'],
      ['İletişim', 'iletisim.html', 'iletisim telefon e-posta form siparis'],
      ['Erişilebilirlik beyanı', 'erisilebilirlik.html', 'erisilebilirlik engelsiz ekran okuyucu klavye kontrast']
    ].forEach(([title, href, words]) => index.push({ type: 'Sayfa', title, sub: 'Sayfa', href, hay: norm(title + ' ' + words), w: 2 }));
    D.BRANCHES.forEach((b) => index.push({
      type: 'Şube', title: b.name, sub: `${b.area} · ${b.hours}`, href: `subeler.html?sube=${encodeURIComponent(b.id)}`,
      hay: norm([b.name, b.area, b.address, 'sube samsun'].join(' ')), w: 2
    }));
    D.ORIGINS.forEach((o) => index.push({
      type: 'Çekirdek', title: `${o.name}, ${o.country}`, sub: `${o.roast} · ${o.notes.join(', ')}`, href: `yolculuk.html#koken-${encodeURIComponent(o.id)}`,
      hay: norm([o.name, o.country, o.roast, o.process, o.notes.join(' '), 'cekirdek'].join(' ')), w: 1
    }));

    function search(q) {
      const words = norm(q).split(/\s+/).filter(Boolean);
      if (!words.length) return [];
      return index
        .map((it) => {
          if (!words.every((w) => it.hay.includes(w))) return null;
          const t = norm(it.title);
          const score = it.w + (t.startsWith(words[0]) ? 4 : 0) + (t.includes(words[0]) ? 2 : 0);
          return { it, score };
        })
        .filter(Boolean)
        .sort((a, b) => b.score - a.score || a.it.title.localeCompare(b.it.title, 'tr'))
        .slice(0, 7)
        .map((r) => r.it);
    }

    /* ---------- Combobox ---------- */
    const pop = document.createElement('div');
    pop.className = 'site-search-pop';
    pop.hidden = true;
    pop.innerHTML = '<ul class="site-search-list" id="site-q-list" role="listbox" aria-label="Arama önerileri"></ul><p class="site-search-more"></p>';
    const list = pop.querySelector('ul');
    const more = pop.querySelector('.site-search-more');
    const status = document.createElement('p');
    status.className = 'visually-hidden';
    status.setAttribute('role', 'status');
    form.append(pop, status);
    input.setAttribute('role', 'combobox');
    input.setAttribute('aria-autocomplete', 'list');
    input.setAttribute('aria-expanded', 'false');
    input.setAttribute('aria-controls', 'site-q-list');

    let results = [];
    let active = -1;
    let statusTimer = 0;
    const ICON = {
      'Ürün': '<path d="M5 9h11v4a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5z"/><path d="M16 10h1.5a2.5 2.5 0 0 1 0 5H16"/>',
      'Sayfa': '<path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4"/>',
      'Şube': '<path d="M12 21s-6-5.7-6-11a6 6 0 1 1 12 0c0 5.3-6 11-6 11z"/><circle cx="12" cy="10" r="2.2"/>',
      'Çekirdek': '<ellipse cx="12" cy="12" rx="5.5" ry="8" transform="rotate(30 12 12)"/><path d="M9 6c4 3 2 9 6 12"/>'
    };

    function open(on) {
      pop.hidden = !on;
      input.setAttribute('aria-expanded', String(on));
      form.classList.toggle('is-open', on);
      if (!on) setActive(-1);
    }
    function setActive(i) {
      active = i;
      [...list.children].forEach((li, k) => li.setAttribute('aria-selected', String(k === i)));
      if (i >= 0 && list.children[i]) {
        input.setAttribute('aria-activedescendant', list.children[i].id);
        list.children[i].scrollIntoView({ block: 'nearest' });
      } else input.removeAttribute('aria-activedescendant');
    }
    function update() {
      const q = input.value.trim();
      results = search(q);
      if (!q) { open(false); status.textContent = ''; return; }
      list.innerHTML = results.map((r, i) => `
        <li id="site-q-opt-${i}" class="site-search-opt" role="option" aria-selected="false" data-href="${esc(r.href)}">
          ${r.img ? `<img src="${esc(r.img)}" alt="" width="40" height="40" loading="lazy">` : `<span class="site-search-opt-ico" aria-hidden="true"><svg viewBox="0 0 24 24" focusable="false">${ICON[r.type]}</svg></span>`}
          <span class="site-search-opt-text"><span class="site-search-opt-title">${esc(r.title)}</span><span class="site-search-opt-sub">${esc(r.sub)}</span></span>
          <span class="site-search-opt-type">${esc(r.type)}</span>
        </li>`).join('');
      more.innerHTML = results.length
        ? `Enter: <strong>“${esc(q)}”</strong> için tüm menüde ara`
        : `“${esc(q)}” için öneri yok. Enter ile menüde ara.`;
      open(true);
      setActive(-1);
      clearTimeout(statusTimer);
      statusTimer = setTimeout(() => {
        status.textContent = results.length ? `${results.length} öneri var. Ok tuşlarıyla gez.` : 'Öneri bulunamadı.';
      }, 450);
    }
    function go(i) {
      const r = results[i];
      if (r) location.href = r.href;
    }

    input.addEventListener('input', update);
    input.addEventListener('focus', () => { if (input.value.trim()) update(); });
    input.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        if (pop.hidden) update();
        if (results.length) setActive((active + 1) % results.length);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (results.length) setActive(active <= 0 ? results.length - 1 : active - 1);
      } else if (e.key === 'Enter') {
        if (active >= 0) { e.preventDefault(); go(active); }
        else if (!input.value.trim()) e.preventDefault();
      } else if (e.key === 'Escape') {
        if (!pop.hidden) { e.preventDefault(); e.stopPropagation(); open(false); }
        else if (input.value) { e.preventDefault(); input.value = ''; }
        else input.blur();
      }
    });
    list.addEventListener('mousedown', (e) => e.preventDefault()); // odak kutuda kalsın
    list.addEventListener('click', (e) => {
      const li = e.target.closest('.site-search-opt');
      if (li) location.href = li.dataset.href;
    });
    list.addEventListener('mousemove', (e) => {
      const li = e.target.closest('.site-search-opt');
      if (li) { const i = [...list.children].indexOf(li); if (i !== active) setActive(i); }
    });
    form.addEventListener('focusout', () => setTimeout(() => { if (!form.contains(document.activeElement)) open(false); }, 0));
    input.addEventListener('blur', () => setTimeout(() => { if (!form.contains(document.activeElement)) open(false); }, 0));
    document.addEventListener('pointerdown', (e) => { if (!form.contains(e.target)) open(false); });

    // Menü sayfasında arama kutusu aynı sorguyla dolsun
    const q = new URLSearchParams(location.search).get('q');
    if (q && /menu\.html$/.test(location.pathname)) input.value = q;
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
