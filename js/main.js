/* =========================================================
   Noisette Kahve & Tatlı — Ortak kodlar
   Menü düğmesi, aktif sayfa, kaydırınca beliren içerik,
   hareket tercihi, dialog yardımcıları, ürün çizimleri.
   ========================================================= */
(function () {
  'use strict';

  const reduceMQ = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* ---------- Yardımcılar ---------- */
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));

  function escapeHTML(str) {
    return String(str).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  // Türkçe büyük/küçük harf ve aksan duyarsız arama için sadeleştirme
  function normalize(str) {
    return String(str)
      .toLocaleLowerCase('tr')
      .replace(/ı/g, 'i').replace(/ğ/g, 'g').replace(/ü/g, 'u')
      .replace(/ş/g, 's').replace(/ö/g, 'o').replace(/ç/g, 'c').replace(/â/g, 'a')
      .normalize('NFD').replace(/[̀-ͯ]/g, '')
      .trim();
  }

  const priceFmt = new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY', maximumFractionDigits: 0 });
  const formatPrice = (n) => priceFmt.format(n);

  /* ---------- Dialog: açan öğeye odak geri döner ---------- */
  function openDialog(dialog, opener) {
    if (!dialog) return;
    dialog._opener = opener || document.activeElement;
    if (typeof dialog.showModal === 'function') {
      dialog.showModal();
    } else {
      dialog.setAttribute('open', '');
    }
    document.documentElement.classList.add('has-dialog');
  }

  function closeDialog(dialog) {
    if (!dialog) return;
    if (typeof dialog.close === 'function' && dialog.open) dialog.close();
    else dialog.removeAttribute('open');
  }

  function initDialogs() {
    $$('dialog').forEach((dialog) => {
      dialog.addEventListener('close', () => {
        document.documentElement.classList.remove('has-dialog');
        const opener = dialog._opener;
        if (opener && document.contains(opener) && typeof opener.focus === 'function') opener.focus();
      });
      // Arka plana (backdrop) tıklayınca kapat
      dialog.addEventListener('click', (e) => {
        if (e.target === dialog) closeDialog(dialog);
      });
      $$('[data-close-dialog]', dialog).forEach((btn) => btn.addEventListener('click', () => closeDialog(dialog)));
      // showModal desteklemeyen eski tarayıcılar için Escape
      dialog.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && typeof dialog.showModal !== 'function') closeDialog(dialog);
      });
    });
  }

  /* ---------- Mobil menü ---------- */
  function initNav() {
    const toggle = $('#nav-toggle');
    const nav = $('#site-nav');
    if (!toggle || !nav) return;
    const setOpen = (open) => {
      toggle.setAttribute('aria-expanded', String(open));
      toggle.querySelector('.nav-toggle-text').textContent = open ? 'Menüyü kapat' : 'Menüyü aç';
      nav.classList.toggle('is-open', open);
    };
    toggle.addEventListener('click', () => setOpen(toggle.getAttribute('aria-expanded') !== 'true'));
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
        setOpen(false);
        toggle.focus();
      }
    });
    window.matchMedia('(min-width: 861px)').addEventListener('change', (e) => { if (e.matches) setOpen(false); });
  }

  /* ---------- Aktif sayfa ---------- */
  function markCurrentPage() {
    const file = (location.pathname.split('/').pop() || 'index.html').toLowerCase() || 'index.html';
    $$('#site-nav a').forEach((a) => {
      const href = (a.getAttribute('href') || '').toLowerCase();
      if (href === file || (file === '' && href === 'index.html')) a.setAttribute('aria-current', 'page');
    });
  }

  /* ---------- Kaydırınca beliren içerik ---------- */
  // Ayrıca işaretlemeye gerek kalmadan beliren ortak öğeler
  const AUTO_REVEAL = [
    '.page-hero .container > *', '.section-head', '.section > .container > h2',
    '.features > li', '.teaser-steps > li', '.journey-step', '.contact-form',
    '.branch-map-col', '.stats > li', '.team-list > li', '.cta-inner'
  ].join(',');

  function initReveal() {
    $$(AUTO_REVEAL).forEach((el) => { if (!el.closest('.hero-stage')) el.setAttribute('data-reveal', ''); });
    // Kardeşler sırayla gelsin: aynı ebeveyndeki sıraya göre gecikme
    $$('[data-reveal]').forEach((el) => {
      if (el.style.getPropertyValue('--i')) return;
      const sibs = Array.prototype.filter.call(el.parentElement ? el.parentElement.children : [], (c) => c.hasAttribute('data-reveal'));
      el.style.setProperty('--i', String(Math.min(sibs.indexOf(el), 6)));
    });
    const items = $$('[data-reveal]');
    if (!items.length) { initCounters(); return; }
    if (!('IntersectionObserver' in window) || reduceMQ.matches) {
      items.forEach((el) => el.classList.add('is-visible'));
      initCounters();
      return;
    }
    document.documentElement.classList.add('reveal-ready');
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) {
          en.target.classList.add('is-visible');
          io.unobserve(en.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    items.forEach((el) => io.observe(el));
    initCounters();
    // Dinamik olarak eklenen içerik için
    window.CAFE.observeReveal = (el) => {
      if (reduceMQ.matches) el.classList.add('is-visible'); else io.observe(el);
    };
  }

  /* ---------- Üst menü: kaydırınca koyu bant ---------- */
  function initHeaderScroll() {
    const header = $('.site-header');
    if (!header) return;
    let ticking = false;
    const update = () => { ticking = false; header.classList.toggle('is-scrolled', window.scrollY > 24); };
    window.addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
    update();
  }

  /* ---------- Sayaçlar: görünür olunca sıfırdan (ya da data-count-from'dan) sayar ----------
     Gerçek değer ekran okuyucu için ayrı, görünmez bir metin olarak hep yerinde durur;
     sayan rakam yalnızca görseldir (aria-hidden). */
  function initCounters() {
    const els = $$('[data-count]');
    if (!els.length) return;
    // Menüdeki ürün sayısı veriden okunur (görünmez metin de güncellenir)
    els.forEach((el) => {
      if (el.hasAttribute('data-count-menu') && window.CAFE_DATA) {
        const n = window.CAFE_DATA.MENU.length;
        el.dataset.count = String(n);
        const sr = el.previousElementSibling;
        if (sr && sr.classList.contains('visually-hidden')) sr.textContent = String(n);
      }
    });
    const fmt = new Intl.NumberFormat('tr-TR');
    const fmtYear = (n) => String(n);
    const show = (el, v) => { el.textContent = (el.dataset.countFormat === 'year' ? fmtYear : fmt.format)(Math.round(v)) + (el.dataset.countSuffix || ''); };
    const run = (el) => {
      const to = Number(el.dataset.count);
      const from = Number(el.dataset.countFrom || 0);
      if (reduceMQ.matches) { show(el, to); return; }
      const dur = 1400;
      const t0 = performance.now();
      const step = (t) => {
        const k = Math.min(1, (t - t0) / dur);
        show(el, from + (to - from) * (1 - Math.pow(1 - k, 3)));
        if (k < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    };
    els.forEach((el) => show(el, reduceMQ.matches ? Number(el.dataset.count) : Number(el.dataset.countFrom || 0)));
    if (!('IntersectionObserver' in window)) { els.forEach(run); return; }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => { if (en.isIntersecting) { io.unobserve(en.target); run(en.target); } });
    }, { threshold: 0.6 });
    els.forEach((el) => io.observe(el));
  }

  /* ---------- Ürün çizimleri (inline SVG, renkler CSS değişkenlerinden) ---------- */
  const PLATE = '<ellipse class="art-plate" cx="60" cy="98" rx="46" ry="9"/>';
  const STEAM = '<path class="art-steam" d="M52 40c-4-6 4-9 0-16"/><path class="art-steam" d="M64 38c-4-6 4-9 0-16"/>';
  const ART = {
    espresso: PLATE + STEAM +
      '<path class="art-cup" d="M36 60h48v8a24 24 0 0 1-48 0z"/><path class="art-cup-stroke" d="M84 64a9 9 0 0 1 0 16"/>' +
      '<ellipse class="art-coffee" cx="60" cy="60" rx="24" ry="5"/><ellipse class="art-crema" cx="60" cy="60" rx="17" ry="3"/>',
    latte: PLATE + STEAM +
      '<path class="art-cup" d="M26 50h68v10a34 34 0 0 1-68 0z"/><path class="art-cup-stroke" d="M94 56a12 12 0 0 1-3 22"/>' +
      '<ellipse class="art-coffee" cx="60" cy="50" rx="34" ry="7"/>' +
      '<path class="art-milk" d="M60 57c-9-5-12-11-7-13 3-1 6 1 7 4 1-3 4-5 7-4 5 2 2 8-7 13z"/>',
    turk: PLATE +
      '<path class="art-cup" d="M42 54h36l-4 32a7 7 0 0 1-7 6H53a7 7 0 0 1-7-6z"/><rect class="art-accent" x="44" y="62" width="32" height="5" rx="2"/>' +
      '<path class="art-cup-stroke" d="M78 60c8 0 8 12-2 12"/><ellipse class="art-crema" cx="60" cy="54" rx="18" ry="4"/>' +
      '<rect class="art-accent2" x="88" y="84" width="12" height="10" rx="2"/><rect class="art-accent2" x="20" y="86" width="10" height="8" rx="2"/>',
    filter: PLATE +
      '<path class="art-cup" d="M30 30h60l-16 28H46z"/><rect class="art-cup" x="40" y="58" width="40" height="5" rx="2"/>' +
      '<circle class="art-coffee" cx="60" cy="68" r="2.5"/>' +
      '<path class="art-dark" d="M40 74h40v6a20 20 0 0 1-40 0z"/><ellipse class="art-coffee" cx="60" cy="74" rx="20" ry="4"/>',
    coldbrew: PLATE +
      '<path class="art-glass" d="M36 28h48l-6 62a6 6 0 0 1-6 6H48a6 6 0 0 1-6-6z"/>' +
      '<path class="art-coffee" d="M39 46h42l-4 43a4 4 0 0 1-4 4H47a4 4 0 0 1-4-4z"/>' +
      '<rect class="art-ice" x="46" y="48" width="13" height="13" rx="3" transform="rotate(-12 52 54)"/><rect class="art-ice" x="62" y="56" width="12" height="12" rx="3" transform="rotate(14 68 62)"/>' +
      '<path class="art-accent-stroke" d="M70 18l-6 60"/>',
    icedlatte: PLATE +
      '<path class="art-glass" d="M36 28h48l-6 62a6 6 0 0 1-6 6H48a6 6 0 0 1-6-6z"/>' +
      '<path class="art-milk" d="M40 62h40l-3 27a4 4 0 0 1-4 4H47a4 4 0 0 1-4-4z"/><path class="art-coffee" d="M39 44h42l-2 18H41z"/>' +
      '<rect class="art-ice" x="46" y="40" width="13" height="13" rx="3" transform="rotate(-12 52 46)"/><rect class="art-ice" x="62" y="48" width="12" height="12" rx="3" transform="rotate(14 68 54)"/>' +
      '<path class="art-accent-stroke" d="M70 18l-6 60"/>',
    tonic: PLATE +
      '<path class="art-glass" d="M40 22h40l-4 70a6 6 0 0 1-6 6H50a6 6 0 0 1-6-6z"/>' +
      '<path class="art-ice" d="M43 56h34l-2 34a4 4 0 0 1-4 4H49a4 4 0 0 1-4-4z"/><path class="art-coffee" d="M42 36h36l-1 20H43z"/>' +
      '<circle class="art-lemon" cx="80" cy="30" r="11"/><circle class="art-cream" cx="80" cy="30" r="7"/>',
    affogato: PLATE +
      '<path class="art-glass" d="M32 52h56l-6 34a10 10 0 0 1-10 8H48a10 10 0 0 1-10-8z"/>' +
      '<circle class="art-cream" cx="60" cy="52" r="18"/><path class="art-coffee" d="M44 56c6 8 26 8 32 0 2 10-4 20-16 20s-18-10-16-20z"/>' +
      '<rect class="art-coffee" x="58" y="16" width="4" height="22" rx="2"/><circle class="art-coffee" cx="60" cy="40" r="3"/>',
    cheesecake: PLATE +
      '<path class="art-cake-shade" d="M22 60l12 16v18L22 78z"/><path class="art-cake" d="M34 76l66-14v18L34 94z"/>' +
      '<path class="art-choc-shade" d="M22 60l64-14 14 16-66 14z"/><circle class="art-dark" cx="48" cy="60" r="4"/><circle class="art-dark" cx="70" cy="56" r="3"/><circle class="art-dark" cx="84" cy="62" r="3.5"/>',
    tiramisu: PLATE +
      '<rect class="art-cake" x="28" y="50" width="64" height="12"/><rect class="art-cream" x="28" y="62" width="64" height="10"/>' +
      '<rect class="art-coffee" x="28" y="72" width="64" height="10"/><rect class="art-cream" x="28" y="82" width="64" height="10"/>' +
      '<rect class="art-dark" x="28" y="44" width="64" height="7" rx="2"/>',
    baklava: PLATE +
      '<path class="art-cake" d="M20 84l16-22 16 22-16 10z"/><path class="art-cake" d="M44 84l16-22 16 22-16 10z"/><path class="art-cake" d="M68 84l16-22 16 22-16 10z"/>' +
      '<path class="art-green" d="M30 70l6-8 6 8z"/><path class="art-green" d="M54 70l6-8 6 8z"/><path class="art-green" d="M78 70l6-8 6 8z"/>' +
      '<path class="art-cake" d="M32 62l16-22 16 22-16 10z" opacity=".9"/><path class="art-green" d="M42 48l6-8 6 8z"/>',
    chococake: PLATE +
      '<path class="art-choc-shade" d="M22 56l12 16v22L22 78z"/><path class="art-choc" d="M34 72l66-14v22L34 94z"/>' +
      '<path class="art-dark" d="M22 56l64-14 14 16-66 14z"/><path class="art-cream" d="M34 82l66-14v3L34 85z"/>',
    cookie: PLATE +
      '<circle class="art-cake" cx="44" cy="76" r="20"/><circle class="art-cake-shade" cx="76" cy="80" r="16"/><circle class="art-cake" cx="62" cy="58" r="16"/>' +
      '<ellipse class="art-accent" cx="40" cy="72" rx="4" ry="2.5"/><ellipse class="art-accent" cx="50" cy="82" rx="4" ry="2.5"/><ellipse class="art-accent" cx="62" cy="56" rx="4" ry="2.5"/><ellipse class="art-accent" cx="78" cy="78" rx="4" ry="2.5"/>',
    trilece: PLATE +
      '<rect class="art-cake" x="26" y="58" width="68" height="34" rx="4"/><rect class="art-cream" x="26" y="58" width="68" height="10" rx="3"/>' +
      '<path class="art-accent" d="M26 58h68v6c-8 6-12-2-18 4s-12-4-18 2-12-2-18 4-8-2-14 0z"/>',
    croissant: PLATE +
      '<path class="art-cake" d="M18 78c8-24 30-36 42-36s34 12 42 36c-10-6-18-6-22-2-8-10-32-10-40 0-4-4-12-4-22 2z"/>' +
      '<path class="art-line" d="M44 46c-2 10 0 20 4 30M60 42v34M76 46c2 10 0 20-4 30"/>',
    brownie: PLATE +
      '<path class="art-choc-shade" d="M26 56l10-10h56l-10 10z"/><rect class="art-choc" x="26" y="56" width="56" height="34"/><path class="art-dark" d="M82 56l10-10v34l-10 10z"/>' +
      '<ellipse class="art-cake" cx="46" cy="52" rx="5" ry="3"/><ellipse class="art-cake" cx="64" cy="50" rx="5" ry="3"/>',
    tart: PLATE +
      '<ellipse class="art-cake" cx="60" cy="80" rx="40" ry="14"/><ellipse class="art-lemon" cx="60" cy="74" rx="34" ry="10"/>' +
      '<path class="art-cream" d="M40 72c0-10 10-10 10-2 0-10 10-10 10-2 0-10 10-10 10-2 0-10 10-10 10 2-8 6-32 6-40 4z"/>'
  };

  function artSVG(type, label) {
    const body = ART[type] || ART.latte;
    const a11y = label ? `role="img" aria-label="${escapeHTML(label)}"` : 'aria-hidden="true" focusable="false"';
    return `<svg class="art" viewBox="0 0 120 120" ${a11y}>${body}</svg>`;
  }

  /* ---------- Gerçek fotoğraflar ----------
     Görsel yüklenemezse aynı ürünün SVG çizimi yerine geçer. */
  function photoHTML(src, alt, art, cls) {
    return `<img class="photo${cls ? ' ' + cls : ''}" src="${escapeHTML(src)}" alt="${escapeHTML(alt || '')}" width="800" height="800" loading="lazy" decoding="async"${art ? ` data-fallback-art="${escapeHTML(art)}"` : ''}>`;
  }
  document.addEventListener('error', (e) => {
    const img = e.target;
    if (!(img instanceof HTMLImageElement) || !img.dataset.fallbackArt) return;
    const wrap = document.createElement('span');
    wrap.innerHTML = artSVG(img.dataset.fallbackArt, img.alt || undefined);
    img.replaceWith(wrap.firstChild);
  }, true);

  /* ---------- Diyet ikonları: sitenin altın tonunda küçük hareketli çizimler ----------
     Hareket CSS'te (.diet-ico); hareket azaltma açıksa sabit durur. */
  const DIET_SVG = {
    vegan: '<g class="di-sway"><path d="M5 19.5C5 11 10 5.5 19.5 4.5 18.5 14 13 19.5 5 19.5Z"/><path d="M5 19.5c3-4.5 6.5-8 11-11"/></g>',
    glutensiz: '<g class="di-sway"><path d="M12 21.5V8"/><path d="M12 9.5c-2.6-.5-3.8-2.6-3.8-4.8 2.6.5 3.8 2.6 3.8 4.8ZM12 9.5c2.6-.5 3.8-2.6 3.8-4.8-2.6.5-3.8 2.6-3.8 4.8ZM12 15c-2.6-.5-3.8-2.6-3.8-4.8 2.6.5 3.8 2.6 3.8 4.8ZM12 15c2.6-.5 3.8-2.6 3.8-4.8-2.6.5-3.8 2.6-3.8 4.8Z"/></g><path class="di-slash" pathLength="1" d="M4.5 4.5l15 15"/>',
    laktozsuz: '<path class="di-drop" d="M12 3.5c3 4 6 7.4 6 10.8a6 6 0 0 1-12 0c0-3.4 3-6.8 6-10.8Z"/><path class="di-shine" d="M9.6 14.6a2.6 2.6 0 0 0 2 2.4"/><circle class="di-drip" cx="12" cy="22" r="1"/>'
  };
  function dietIcon(key) {
    const body = DIET_SVG[key];
    return body ? `<svg class="diet-ico diet-ico--${key}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${body}</svg>` : '';
  }
  document.addEventListener('DOMContentLoaded', () => {
    $$('[data-diet-icon]').forEach((el) => { el.outerHTML = dietIcon(el.dataset.dietIcon); });
  });

  /* ---------- Sayfalar arası geçiş: Noisette imzası ----------
     Site içi bir bağlantıya basınca üstte soldan sağa altın bir ışık çizgisi akar,
     içerik hafifçe bulanıklaşıp yukarı süzülerek solar ve ekranın ortasında Noisette
     logosu belirir; sonra yeni sayfaya gidilir. Yeni sayfada (js/prefs.js + CSS) logo
     yukarı süzülüp söner, bölümler sırayla aşağıdan netleşerek gelir (css/base.css).
     Örtü yok: sayfa ve sitenin zemini hep görünür.
     Geçiş yalnızca sıradan sol tıkta olur: yeni sekme, indirme, tel:/mailto:,
     aynı sayfadaki #bağlantılar ("İçeriğe geç", "Başa dön") ve hareket azaltma
     tercihi açıkken bağlantı her zamanki gibi çalışır. */
  function initPageTransition() {
    const root = document.documentElement;
    // Giriş animasyonu bittikten sonra işareti temizle
    if (root.dataset.ptIn) setTimeout(() => root.removeAttribute('data-pt-in'), 1400);

    let leaving = false;
    document.addEventListener('click', (e) => {
      if (leaving || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = e.target.closest('a[href]');
      if (!a || a.hasAttribute('download') || (a.target && a.target !== '_self')) return;
      let url;
      try { url = new URL(a.href, location.href); } catch (err) { return; }
      if (!/^https?:$|^file:$/.test(url.protocol) || url.origin !== location.origin) return;
      // Yalnızca #parça farkı olan aynı sayfa bağlantısı: tarayıcı kaydırsın
      if (url.pathname === location.pathname && url.search === location.search && url.hash) return;
      if (reduceMQ.matches || root.classList.contains('force-still')) return;

      e.preventDefault();
      leaving = true;
      try { sessionStorage.setItem('noisette-pt', JSON.stringify({ t: Date.now() })); } catch (err) { /* gizli mod */ }
      // Yakınlaşmanın merkezi ekranın ortası olsun: her parçaya kendi içindeki yüksekliği
      const parts = document.querySelectorAll('body > main, body > .site-footer');
      parts.forEach((el) => el.style.setProperty('--pt-oy', Math.round(innerHeight / 2 - el.getBoundingClientRect().top) + 'px'));
      const line = document.createElement('div');
      line.className = 'pt-line';
      line.setAttribute('aria-hidden', 'true');
      document.body.appendChild(line);
      root.dataset.ptOut = '1';
      let gone = false;
      const go = () => { if (gone) return; gone = true; location.href = url.href; };
      // İçerik solunca, logo tam görünsün diye kısa bir an daha bekleyip git
      const main = document.querySelector('body > main');
      if (main) main.addEventListener('animationend', (ev) => { if (ev.target === main) setTimeout(go, 240); });
      setTimeout(go, 800);                               // animationend gelmezse
      // Sayfa açılamazsa (ör. bağlantı kesik) sayfa görünmez kalmasın
      setTimeout(() => {
        root.removeAttribute('data-pt-out'); line.remove();
        parts.forEach((el) => el.style.removeProperty('--pt-oy'));
        leaving = false;
      }, 4000);
    });

    // Geri/İleri önbelleğinden dönülünce sayfayı eski hâline getir
    window.addEventListener('pageshow', (e) => {
      if (!e.persisted) return;
      document.querySelectorAll('.pt-line').forEach((l) => l.remove());
      root.removeAttribute('data-pt-out');
      root.removeAttribute('data-pt-in');
      leaving = false;
    });
  }

  /* ---------- Hareket tercihi ---------- */
  const motion = {
    reduced: reduceMQ.matches,
    onChange(fn) { reduceMQ.addEventListener('change', (e) => { motion.reduced = e.matches; fn(e.matches); }); }
  };

  window.CAFE = { $, $$, escapeHTML, normalize, formatPrice, openDialog, closeDialog, artSVG, photoHTML, dietIcon, motion, observeReveal: (el) => el.classList.add('is-visible') };

  document.addEventListener('DOMContentLoaded', () => {
    document.documentElement.classList.add('js');
    initNav();
    markCurrentPage();
    initDialogs();
    initReveal();
    initHeaderScroll();
    initPageTransition();
    const year = $('#year');
    if (year) year.textContent = new Date().getFullYear();
  });
})();
