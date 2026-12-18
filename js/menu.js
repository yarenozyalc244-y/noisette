/* =========================================================
   Noisette Kahve & Tatlı — Menü: arama, filtreler, sıralama,
   Liste ↔ Vitrin görünümü ve ayrıntı penceresi.
   Ana sayfadaki "Öne çıkanlar" da bu dosyayı kullanır.
   ========================================================= */
(function () {
  'use strict';

  document.addEventListener('DOMContentLoaded', () => {
    const C = window.CAFE;
    const D = window.CAFE_DATA;
    if (!C || !D) return;
    const { $, $$, escapeHTML, normalize, formatPrice, photoHTML } = C;

    const catById = Object.fromEntries(D.CATEGORIES.map((c) => [c.id, c]));
    const originById = Object.fromEntries(D.ORIGINS.map((o) => [o.id, o]));
    const itemById = Object.fromEntries(D.MENU.map((m) => [m.id, m]));

    /* ---------- Kart ---------- */
    function tagsHTML(item) {
      const tags = [];
      // Mevsimlik ürün: yalnızca bu mevsim menüde (js/data.js, js/prefs.js)
      if (item.season && D.SEASONS) {
        const s = D.SEASONS[D.SEASON];
        tags.push(`<li class="tag tag-season">${C.seasonIcon ? C.seasonIcon(D.SEASON) : ''} ${escapeHTML(s.label)} · mevsimlik</li>`);
      }
      item.diet.forEach((d) => {
        const info = D.DIETS[d];
        tags.push(`<li class="tag tag-${d}">${icon3d(info.icon)} ${escapeHTML(info.label)}</li>`);
      });
      return tags.length ? '<ul class="tags" aria-label="Ürün etiketleri">' + tags.join('') + '</ul>' : '';
    }

    // Diyet etiketlerindeki küçük hareketli ikon (dekoratif; anlamı yanındaki metin taşır)
    const icon3d = (key) => C.dietIcon(key);

    function cardHTML(item, headingLevel) {
      const h = headingLevel || 3;
      const cat = catById[item.cat];
      return `
        <li class="card card-${item.cat}" data-reveal data-id="${item.id}">
          <article class="card-inner" aria-labelledby="t-${item.id}">
            <div class="card-art card-art--photo">${photoHTML(item.photo, '', item.art)}${item.cat === 'sicak' ? '<span class="card-steam" aria-hidden="true"><i></i><i></i><i></i></span>' : ''}</div>
            <div class="card-body">
              <p class="card-cat">${escapeHTML(cat.short)}</p>
              <h${h} class="card-title" id="t-${item.id}">
                <button type="button" class="card-open" data-item="${item.id}" aria-haspopup="dialog">${escapeHTML(item.name)}</button>
              </h${h}>
              <p class="card-desc">${escapeHTML(item.desc)}</p>
              ${tagsHTML(item)}
              <p class="card-meta">
                <span class="price"><span class="visually-hidden">Fiyat: </span>${formatPrice(item.price)}</span>
                <span class="caffeine caffeine-${item.caffeine}">${escapeHTML(D.CAFFEINE[item.caffeine])}</span>
              </p>
            </div>
          </article>
        </li>`;
    }

    /* ---------- Ayrıntı penceresi ---------- */
    const dialog = $('#detail-dialog');
    const detail = $('#detail-content');

    function openDetail(id, opener) {
      const item = itemById[id];
      if (!item || !dialog || !detail) return;
      const cat = catById[item.cat];
      const origin = item.origin ? originById[item.origin] : null;
      const diet = item.diet.length
        ? item.diet.map((d) => `${icon3d(D.DIETS[d].icon)} ${escapeHTML(D.DIETS[d].label)}`).join(' · ')
        : 'Özel diyet etiketi yok';
      detail.innerHTML = `
        <div class="detail-art detail-art--photo">${photoHTML(item.photo, item.photoAlt, item.art)}</div>
        <div class="detail-text">
          <p class="detail-cat">${escapeHTML(cat.short)}</p>
          <h2 id="detail-title" class="detail-title">${escapeHTML(item.name)}</h2>
          <p class="detail-price"><span class="visually-hidden">Fiyat: </span>${formatPrice(item.price)}</p>
          <p class="detail-desc">${escapeHTML(item.desc)}</p>
          <dl class="detail-facts">
            <div><dt>İçindekiler</dt><dd>${escapeHTML(item.ingredients)}</dd></div>
            <div><dt>Kafein</dt><dd>${escapeHTML(D.CAFFEINE[item.caffeine])}</dd></div>
            <div><dt>Alerjenler</dt><dd>${item.allergens.length ? escapeHTML(item.allergens.join(', ')) : 'Bilinen alerjen yok'}</dd></div>
            <div><dt>Diyet</dt><dd>${diet}</dd></div>
          </dl>
          ${item.note ? `<p class="detail-note">${escapeHTML(item.note)}</p>` : ''}
          ${origin ? `<p class="detail-origin">Bu ${item.cat === 'tatli' ? 'tatlıdaki kahve' : 'kahve'} hangi çekirdekten? <a href="yolculuk.html#koken-${origin.id}">${escapeHTML(origin.country)} ${escapeHTML(origin.name)}</a></p>` : ''}
        </div>`;
      C.openDialog(dialog, opener);
    }

    document.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-item]');
      if (btn) openDetail(btn.getAttribute('data-item'), btn);
    });

    // Kartın herhangi bir yerine tıklamak da açsın (fare kullanıcıları için kolaylık)
    document.addEventListener('click', (e) => {
      const card = e.target.closest('.card-inner');
      if (!card || e.target.closest('button, a')) return;
      const btn = card.querySelector('[data-item]');
      if (btn) btn.click();
    });

    /* ---------- Ana sayfa: Öne çıkanlar ---------- */
    const featured = $('#featured-list');
    if (featured) {
      const picks = ['cafe-noisette', 'turk-kahvesi', 'san-sebastian', 'fistikli-baklava'].map((id) => itemById[id]);
      featured.innerHTML = picks.map((it) => cardHTML(it, 3)).join('');
      $$('[data-reveal]', featured).forEach((el) => C.observeReveal(el));
    }

    /* ---------- Ana sayfa: Mevsimin lezzetleri ---------- */
    const seasonal = $('#season-list');
    if (seasonal) {
      const picks = D.MENU.filter((m) => m.season);
      seasonal.innerHTML = picks.map((it) => cardHTML(it, 3)).join('');
      $$('[data-reveal]', seasonal).forEach((el) => C.observeReveal(el));
    }

    /* ---------- Menü sayfası ---------- */
    const app = $('#menu-app');
    if (!app) return;

    const el = {
      form: $('#filter-form'),
      q: $('#f-query'),
      chips: $('#category-chips'),
      price: $('#f-price'),
      sort: $('#f-sort'),
      diets: $$('input[name="diet"]'),
      reset: $('#filters-reset'),
      emptyReset: $('#empty-reset'),
      list: $('#menu-list'),
      count: $('#results-count'),
      empty: $('#results-empty'),
      error: $('#results-error'),
      viewBtns: $$('[data-view]')
    };

    const state = { q: '', cat: 'all', diets: new Set(), price: 'all', sort: 'popular', view: 'list' };

    // Kategori çipleri
    const chipData = [{ id: 'all', label: 'Tümü' }].concat(D.CATEGORIES.map((c) => ({ id: c.id, label: c.label })));
    el.chips.innerHTML = chipData.map((c) =>
      `<button type="button" class="chip" data-cat="${c.id}" aria-pressed="${c.id === 'all'}">${escapeHTML(c.label)}</button>`).join('');

    // Adres çubuğundan gelen arama (ana sayfadaki arama formu)
    const params = new URLSearchParams(location.search);
    if (params.get('q')) { state.q = params.get('q'); el.q.value = state.q; }
    if (params.get('kategori') && catById[params.get('kategori')]) state.cat = params.get('kategori');
    try { const v = sessionStorage.getItem('menuView'); if (v === 'list' || v === 'showcase') state.view = v; } catch (e) { /* yok say */ }

    function matches(item) {
      if (state.cat !== 'all' && item.cat !== state.cat) return false;
      for (const d of state.diets) if (!item.diet.includes(d)) return false;
      if (state.price === 'low' && item.price > 100) return false;
      if (state.price === 'mid' && (item.price <= 100 || item.price > 150)) return false;
      if (state.price === 'high' && item.price <= 150) return false;
      if (state.q) {
        const hay = normalize([item.name, item.desc, item.ingredients, catById[item.cat].label,
          item.diet.map((d) => D.DIETS[d].label).join(' '),
          item.origin ? originById[item.origin].country : ''].join(' '));
        const words = normalize(state.q).split(/\s+/).filter(Boolean);
        if (!words.every((w) => hay.includes(w))) return false;
      }
      return true;
    }

    function sortItems(items) {
      const arr = items.slice();
      const byName = (a, b) => a.name.localeCompare(b.name, 'tr');
      if (state.sort === 'price-asc') arr.sort((a, b) => a.price - b.price || byName(a, b));
      else if (state.sort === 'price-desc') arr.sort((a, b) => b.price - a.price || byName(a, b));
      else if (state.sort === 'name') arr.sort(byName);
      else arr.sort((a, b) => b.popular - a.popular || byName(a, b));
      return arr;
    }

    function syncControls() {
      $$('.chip', el.chips).forEach((c) => c.setAttribute('aria-pressed', String(c.dataset.cat === state.cat)));
      el.viewBtns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.view === state.view)));
      el.list.classList.toggle('cards--list', state.view === 'list');
      el.list.classList.toggle('cards--showcase', state.view === 'showcase');
    }

    let countTimer;
    function render() {
      try {
        el.error.hidden = true;
        const items = sortItems(D.MENU.filter(matches));
        syncControls();
        // FLIP: kartların eski yerlerini kaydet, yeni sırayla çiz, eski yerden yeniye kaydır
        const before = new Map();
        const canAnimate = !C.motion.reduced && typeof Element.prototype.animate === 'function' && el.list.children.length > 0 && !el.list.hidden;
        if (canAnimate) $$('[data-id]', el.list).forEach((n) => before.set(n.dataset.id, n.getBoundingClientRect()));
        el.list.innerHTML = items.map((it) => cardHTML(it, 3)).join('');
        $$('[data-reveal]', el.list).forEach((n) => n.classList.add('is-visible'));
        if (canAnimate) {
          $$('[data-id]', el.list).forEach((n, i) => {
            const old = before.get(n.dataset.id);
            if (old) {
              const now = n.getBoundingClientRect();
              const dx = old.left - now.left;
              const dy = old.top - now.top;
              if (Math.abs(dx) + Math.abs(dy) > 1) n.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }], { duration: 480, easing: 'cubic-bezier(.2,.8,.2,1)' });
            } else {
              n.animate([{ opacity: 0, transform: 'scale(.94) translateY(12px)' }, { opacity: 1, transform: 'none' }], { duration: 420, delay: Math.min(i, 8) * 35, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' });
            }
          });
        }
        el.empty.hidden = items.length > 0;
        el.list.hidden = items.length === 0;
        // Ekran okuyucuya yazarken her tuşta değil, kısa bir bekleme sonrası duyur
        clearTimeout(countTimer);
        countTimer = setTimeout(() => {
          el.count.textContent = items.length
            ? `${items.length} ürün gösteriliyor (toplam ${D.MENU.length}).`
            : 'Hiç ürün bulunamadı.';
        }, 350);
      } catch (err) {
        console.error(err);
        el.list.innerHTML = '';
        el.error.hidden = false;
      }
    }

    function resetFilters() {
      state.q = ''; state.cat = 'all'; state.diets.clear(); state.price = 'all'; state.sort = 'popular';
      el.form.reset();
      render();
      el.q.focus();
    }

    el.form.addEventListener('submit', (e) => e.preventDefault());
    el.q.addEventListener('input', () => { state.q = el.q.value; render(); });
    el.price.addEventListener('change', () => { state.price = el.price.value; render(); });
    el.sort.addEventListener('change', () => { state.sort = el.sort.value; render(); });
    el.diets.forEach((cb) => cb.addEventListener('change', () => {
      if (cb.checked) state.diets.add(cb.value); else state.diets.delete(cb.value);
      render();
    }));
    el.chips.addEventListener('click', (e) => {
      const chip = e.target.closest('.chip');
      if (!chip) return;
      state.cat = chip.dataset.cat;
      render();
    });
    el.viewBtns.forEach((b) => b.addEventListener('click', () => {
      state.view = b.dataset.view;
      try { sessionStorage.setItem('menuView', state.view); } catch (e) { /* yok say */ }
      render();
    }));
    el.reset.addEventListener('click', resetFilters);
    el.emptyReset.addEventListener('click', resetFilters);

    render();

    // Site aramasından "?urun=…" ile gelindiyse ürünün ayrıntısını aç
    const urun = params.get('urun');
    if (urun && itemById[urun]) {
      const card = el.list.querySelector(`[data-id="${urun}"]`);
      if (card) card.scrollIntoView({ block: 'center' });
      openDetail(urun, card ? card.querySelector('.card-open') : null);
    }
  });
})();
