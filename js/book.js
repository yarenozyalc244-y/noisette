/* =========================================================
   Noisette Kahve & Tatlı — Menü karekodu ve 3D kitap menü
   - Karekod: sayfanın kendi adresi + ?kitap=1. qrcode-generator CDN'den
     (jsDelivr → unpkg) tembel yüklenir, SVG olarak çizilir. Yüklenemezse
     yalnızca bağlantı ve "3D menüyü aç" düğmesi kalır.
   - 3D kitap: CSS 3D ile kapağı açılan, sayfaları çevrilen menü. İçerik
     CAFE_DATA'dan üretilir. Geniş ekranda çift sayfa, dar ekranda tek sayfa.
   - Erişilebilirlik: yalnızca görünen sayfalar erişilebilir (diğerleri
     inert), sayfa değişimi role="status" ile duyurulur, ←/→/Home/End,
     dokunmatikte kaydırma. Hareket azaltma açıksa sayfa anında değişir.
   ========================================================= */
(function () {
  'use strict';

  const QR_URLS = [
    'https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.js',
    'https://unpkg.com/qrcode-generator@1.4.4/qrcode.js'
  ];
  const PER_PAGE = 4;         // bir sayfadaki ürün sayısı
  const TURN_MS = 900;        // sayfa çevirme süresi (CSS ile aynı)

  function loadScript(src) {
    return new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = src; s.async = true;
      s.onload = resolve;
      s.onerror = () => { s.remove(); reject(new Error('qrcode-generator yüklenemedi')); };
      document.head.appendChild(s);
    });
  }
  let qrLib = null;
  function loadQR() {
    if (window.qrcode) return Promise.resolve(window.qrcode);
    if (!qrLib) {
      qrLib = QR_URLS.reduce((p, u) => p.catch(() => loadScript(u)), Promise.reject(new Error('start')))
        .then(() => window.qrcode);
    }
    return qrLib;
  }

  document.addEventListener('DOMContentLoaded', () => {
    const C = window.CAFE;
    const D = window.CAFE_DATA;
    if (!C || !D) return;
    const { $, $$, escapeHTML, formatPrice, photoHTML } = C;

    /* =====================================================
       1. Karekod
       ===================================================== */
    const bookURL = location.origin + location.pathname + '?kitap=1';
    const qrBox = $('#qr-code');
    const qrLink = $('#qr-link');
    if (qrLink) { qrLink.href = bookURL; qrLink.textContent = bookURL.replace(/^https?:\/\//, ''); }

    // localhost adresi telefonda açılmaz: yalnızca yerelde küçük bir not göster
    const localNote = $('#qr-local-note');
    if (localNote && /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname)) localNote.hidden = false;

    function drawQR(qrcode) {
      if (!qrBox || !qrcode) return;
      const qr = qrcode(0, 'M');
      qr.addData(bookURL);
      qr.make();
      const n = qr.getModuleCount();
      const m = 4;                                   // sessiz bölge (4 modül)
      let d = '';
      for (let r = 0; r < n; r++) {
        for (let c = 0; c < n; c++) if (qr.isDark(r, c)) d += `M${c + m} ${r + m}h1v1h-1z`;
      }
      const size = n + m * 2;
      qrBox.innerHTML = `<svg viewBox="0 0 ${size} ${size}" role="img" aria-label="Karekod: telefonunla okutunca 3D menü açılır" shape-rendering="crispEdges"><rect width="${size}" height="${size}" fill="#fff"/><path d="${d}" fill="#1A0E06"/></svg>`;
      qrBox.classList.add('is-ready');
    }
    if (qrBox) {
      const start = () => loadQR().then(drawQR).catch(() => { qrBox.classList.add('is-failed'); });
      // Bölüm ekrana yaklaşınca yükle
      if ('IntersectionObserver' in window && !new URLSearchParams(location.search).has('kitap')) {
        const io = new IntersectionObserver((en) => {
          if (en.some((e) => e.isIntersecting)) { io.disconnect(); start(); }
        }, { rootMargin: '400px 0px' });
        io.observe(qrBox);
      } else start();
    }

    /* =====================================================
       2. 3D kitap menü
       ===================================================== */
    const dialog = $('#book-dialog');
    const stage = $('#book-stage');
    const book = $('#book');
    const btnPrev = $('#book-prev');
    const btnNext = $('#book-next');
    const status = $('#book-status');
    if (!dialog || !book || !stage) return;

    const season = D.SEASONS && D.SEASONS[D.SEASON];
    const logoSVG = (() => {
      const mark = document.querySelector('.site-header .logo-mark');
      return mark ? mark.outerHTML.replace('class="logo-mark"', 'class="book-logo"') : '';
    })();

    /* ---------- Sayfa içerikleri (mantıksal sayfalar) ---------- */
    function itemHTML(item) {
      const diet = item.diet.map((k) => `<span class="book-diet" title="${escapeHTML(D.DIETS[k].label)}">${C.dietIcon(D.DIETS[k].icon)}<span class="visually-hidden">${escapeHTML(D.DIETS[k].label)}</span></span>`).join('');
      return `
        <li class="book-item">
          <span class="book-item-photo">${photoHTML(item.photo, '', item.art)}</span>
          <span class="book-item-text">
            <span class="book-item-head">
              <button type="button" class="book-item-name" data-item="${escapeHTML(item.id)}" aria-haspopup="dialog">${escapeHTML(item.name)}</button>
              <span class="book-dots" aria-hidden="true"></span>
              <span class="book-price"><span class="visually-hidden">Fiyat: </span>${formatPrice(item.price)}</span>
            </span>
            <span class="book-item-desc">${escapeHTML(item.desc)}</span>
            ${diet || item.season ? `<span class="book-item-tags">${item.season ? '<span class="book-season">mevsimlik</span>' : ''}${diet}</span>` : ''}
          </span>
        </li>`;
    }

    const pages = [];
    pages.push({
      kind: 'cover', label: 'Ön kapak',
      html: `
        <div class="book-cover-inner">
          ${logoSVG}
          <p class="book-cover-brand"><span lang="fr">Noisette</span></p>
          <p class="book-cover-sub">kahve &amp; tatlı</p>
          <p class="book-cover-title">Menü</p>
          ${season ? `<p class="book-cover-season">${escapeHTML(season.label)} · ${new Date().getFullYear()}</p>` : ''}
        </div>`
    });

    // Kategoriler: her biri bir ya da birkaç sayfa
    const catPages = [];
    D.CATEGORIES.forEach((cat) => {
      const items = D.MENU.filter((m) => m.cat === cat.id).sort((a, b) => b.popular - a.popular || a.name.localeCompare(b.name, 'tr'));
      for (let i = 0; i < items.length; i += PER_PAGE) {
        const part = Math.floor(i / PER_PAGE) + 1;
        const total = Math.ceil(items.length / PER_PAGE);
        catPages.push({
          kind: 'content', cat: cat.id, first: i === 0,
          label: cat.label + (total > 1 ? ` (${part}/${total})` : ''),
          html: `
            <header class="book-page-head">
              <p class="book-kicker">${i === 0 ? 'Bölüm' : 'devamı'}</p>
              <h3 class="book-cat">${escapeHTML(cat.label)}</h3>
            </header>
            <ul class="book-items">${items.slice(i, i + PER_PAGE).map(itemHTML).join('')}</ul>`
        });
      }
    });

    // İç kapak: hoş geldin + içindekiler (sayfa numarası sonradan yazılır)
    const intro = {
      kind: 'intro', label: 'Hoş geldin ve içindekiler',
      html: () => `
        <p class="book-kicker">Hoş geldin</p>
        <h3 class="book-cat">Bugün ne içelim?</h3>
        <p class="book-intro">Çekirdeklerimizi haftada iki kez kavuruyor, tatlılarımızı her sabah fırından çıkarıyoruz. Bir ürünün adına dokununca içindekiler, kafein ve alerjen bilgisi açılır.</p>
        <h4 class="book-toc-title">İçindekiler</h4>
        <ol class="book-toc">${D.CATEGORIES.map((cat) => {
          const p = pages.findIndex((pg) => pg.cat === cat.id && pg.first);
          return `<li><button type="button" class="book-toc-link" data-goto="${p}"><span>${escapeHTML(cat.label)}</span><span class="book-dots" aria-hidden="true"></span><span><span class="visually-hidden">sayfa </span>${p}</span></button></li>`;
        }).join('')}</ol>
        <p class="book-legend"><span>${C.dietIcon('vegan')} Vegan</span><span>${C.dietIcon('glutensiz')} Glutensiz</span><span>${C.dietIcon('laktozsuz')} Laktozsuz seçenek</span></p>`
    };
    pages.push(intro);
    catPages.forEach((p) => pages.push(p));

    const backCover = {
      kind: 'backcover', label: 'Arka kapak',
      html: `
        <div class="book-cover-inner book-back-inner">
          <p class="book-cover-title book-cover-title--sm">Afiyet olsun</p>
          <ul class="book-branches">${(D.BRANCHES || []).map((b) => `<li><strong>${escapeHTML(b.name)}</strong><span>${escapeHTML(b.hours)}</span><span>${escapeHTML(b.phone)}</span></li>`).join('')}</ul>
          <p class="book-cover-sub">Fiyatlara KDV dahildir · Alerjen bilgisi için bize sorabilirsin.</p>
        </div>`
    };
    // Çift sayfa düzeninde arka kapak son yaprağın arka yüzüne düşmeli:
    // toplam sayfa sayısı çift olsun diye gerekirse bir not sayfası eklenir
    if (pages.length % 2 === 0) {
      pages.push({
        kind: 'note', label: 'Not sayfası',
        html: `
          <div class="book-note">
            ${logoSVG}
            <p>Kahveni sütsüz, yulaf ya da badem sütüyle isteyebilirsin. Şekeri biz değil, sen eklersin.</p>
          </div>`
      });
    }
    pages.push(backCover);

    // Kapak ve arka kapak dışındaki sayfalara numara
    pages.forEach((p, i) => { p.no = (p.kind === 'cover' || p.kind === 'backcover') ? null : i; });

    /* ---------- Yapraklar ---------- */
    const mq = window.matchMedia('(max-width: 719px)');
    let single = mq.matches;
    let leaves = [];          // [{ el, front, back, pages: [önIndex, arkaIndex] }]
    let cur = 0;              // çevrilmiş yaprak sayısı
    let busy = null;

    function faceHTML(idx) {
      if (idx == null || idx < 0 || !pages[idx]) return { cls: 'book-face--blank', html: '', label: '' };
      const p = pages[idx];
      const html = typeof p.html === 'function' ? p.html() : p.html;
      const num = p.no != null ? `<p class="book-num" aria-hidden="true">${p.no}</p>` : '';
      return { cls: `book-face--${p.kind}${p.cat ? ' book-face--' + p.cat : ''}`, html: html + num, label: p.no != null ? `Sayfa ${p.no}: ${p.label}` : p.label, idx };
    }

    function build() {
      const pairs = [];
      if (single) pages.forEach((_, i) => pairs.push([i, null]));
      else for (let i = 0; i < pages.length; i += 2) pairs.push([i, i + 1]);
      book.classList.toggle('is-single', single);
      book.innerHTML = pairs.map((pair, i) => {
        const f = faceHTML(pair[0]);
        const b = faceHTML(pair[1]);
        const sect = (face, side) => face.html
          ? `<section class="book-face book-face--${side} ${face.cls}" aria-label="${escapeHTML(face.label)}" data-page="${face.idx}">${face.html}</section>`
          : `<div class="book-face book-face--${side} ${face.cls}" aria-hidden="true"></div>`;
        return `<div class="book-leaf" data-leaf="${i}">${sect(f, 'front')}${sect(b, 'back')}</div>`;
      }).join('');
      leaves = $$('.book-leaf', book).map((el, i) => ({ el, pages: pairs[i] }));
    }

    // Mantıksal sayfadan, o sayfayı gösteren "çevrilmiş yaprak sayısı"na
    function curForPage(idx) {
      if (single) return idx;
      return idx % 2 === 0 ? idx / 2 : (idx + 1) / 2;
    }
    function visiblePages() {
      if (single) return cur < leaves.length ? [leaves[cur].pages[0]] : [];
      const out = [];
      if (cur > 0) out.push(leaves[cur - 1].pages[1]);
      if (cur < leaves.length) out.push(leaves[cur].pages[0]);
      return out;
    }
    const maxCur = () => (single ? leaves.length - 1 : leaves.length);

    function layout(turning) {
      const n = leaves.length;
      leaves.forEach((lf, i) => {
        const flipped = i < cur;
        lf.el.classList.toggle('is-flipped', flipped);
        lf.el.style.zIndex = i === turning ? String(n + 5) : String(flipped ? i + 1 : n - i);
      });
      // Kapalıyken kitabı ortala (çift sayfa düzeni)
      book.classList.toggle('is-closed-front', !single && cur === 0);
      book.classList.toggle('is-closed-back', !single && cur === n);
      // Erişilebilirlik: yalnızca görünen yüzler
      const vis = new Set(visiblePages());
      $$('.book-face', book).forEach((f) => {
        const on = f.dataset.page != null && vis.has(Number(f.dataset.page));
        f.inert = !on;
        if (on) f.removeAttribute('aria-hidden'); else f.setAttribute('aria-hidden', 'true');
      });
      $$('.book-leaf', book).forEach((l, i) => l.classList.toggle('is-next', i === cur));
      btnPrev.disabled = cur <= 0;
      btnNext.disabled = cur >= maxCur();
      const ae = document.activeElement;
      if (dialog.open && (!ae || ae === document.body || ae.closest('[inert]') || (ae.disabled && ae.closest('.book-controls')))) {
        (btnNext.disabled ? btnPrev : btnNext).focus();
      }
      const txt = statusText();
      if (status.textContent !== txt) status.textContent = txt;
    }

    function statusText() {
      const vis = visiblePages().map((i) => pages[i]);
      if (!vis.length) return '';
      const nums = vis.map((p) => p.no).filter((x) => x != null);
      const names = vis.filter((p) => p.kind !== 'note').map((p) => p.label);
      const where = nums.length ? `Sayfa ${nums.join('–')} / ${pages.length - 2}` : '';
      return [where, names.join(' · ')].filter(Boolean).join(': ');
    }

    /* Tek yaprak çevrilirken o yaprak en üstte döner. Dönüş sürerken gelen
       istek sıraya alınır (iki yaprak aynı anda dönerse katman sırası bozulur).
       Birden çok sayfa atlanınca (içindekiler, Home/End) kitap kısa bir
       solma ile doğrudan o sayfaya geçer. */
    let pending = null;
    function go(target, opts) {
      const t = Math.max(0, Math.min(maxCur(), target));
      if (busy) { pending = t; return; }
      if (t === cur) return;
      const steps = Math.abs(t - cur);
      const instant = C.motion.reduced || !!(opts && opts.instant);
      if (instant || steps > 1) {
        book.classList.add('is-instant');
        cur = t;
        layout();
        if (!instant && typeof book.animate === 'function') {
          book.animate([{ opacity: .35, filter: 'blur(2px)' }, { opacity: 1, filter: 'none' }], { duration: 380, easing: 'ease-out' });
        }
        return;
      }
      book.classList.remove('is-instant');
      const turning = t > cur ? cur : cur - 1;
      cur = t;
      layout(turning);
      busy = setTimeout(() => {
        busy = null;
        layout();
        if (pending != null) { const p = pending; pending = null; go(p); }
      }, TURN_MS);
    }
    function stopTurning() { clearTimeout(busy); busy = null; pending = null; }
    const next = () => go((pending != null ? pending : cur) + 1);
    const prev = () => go((pending != null ? pending : cur) - 1);

    btnNext.addEventListener('click', next);
    btnPrev.addEventListener('click', prev);

    // İçindekiler bağlantıları ve ürün ayrıntısı
    book.addEventListener('click', (e) => {
      const toc = e.target.closest('[data-goto]');
      if (toc) { go(curForPage(Number(toc.dataset.goto))); return; }
      if (e.target.closest('button, a')) return;
      // Sayfaya tıklayınca çevir: sağ taraf ileri, sol taraf geri
      const face = e.target.closest('.book-face');
      if (!face) return;
      if (single) { next(); return; }
      if (face.classList.contains('book-face--front')) next(); else prev();
    });
    // Ürün adına basınca menünün ayrıntı penceresi (menu.js, document click) açılır;
    // kitap penceresi arkada açık kalır, ayrıntı kapanınca kitaba dönülür.

    dialog.addEventListener('keydown', (e) => {
      if (e.target.closest('input, select, textarea')) return;
      if (e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); next(); }
      else if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); prev(); }
      else if (e.key === 'Home') { e.preventDefault(); go(0); }
      else if (e.key === 'End') { e.preventDefault(); go(maxCur()); }
    });

    // Dokunmatik / kalem ile yana kaydırma
    let sx = null, sy = null;
    stage.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') { sx = e.clientX; sy = e.clientY; } });
    stage.addEventListener('pointerup', (e) => {
      if (sx == null) return;
      const dx = e.clientX - sx, dy = e.clientY - sy;
      sx = sy = null;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.3) (dx < 0 ? next : prev)();
    });
    stage.addEventListener('pointercancel', () => { sx = sy = null; });

    // Ekran genişliği değişince düzeni yeniden kur, aynı sayfada kal
    mq.addEventListener('change', () => {
      const first = visiblePages();
      const page = first.length ? first[first.length - 1] : 0;
      stopTurning();
      single = mq.matches;
      build();
      cur = Math.min(maxCur(), curForPage(page));
      book.classList.add('is-instant');
      layout();
    });

    let openTimer = null;
    function openBook(opener) {
      stopTurning();
      clearTimeout(openTimer);
      single = mq.matches;
      build();
      cur = 0;
      book.classList.add('is-instant');
      layout();
      C.openDialog(dialog, opener);
      // Kapak 3D olarak açılır (hareket azaltmada doğrudan ilk sayfa)
      if (C.motion.reduced) { go(1, { instant: true }); return; }
      openTimer = setTimeout(() => go(1), 650);
    }

    $$('[data-book-open]').forEach((b) => b.addEventListener('click', () => openBook(b)));
    dialog.addEventListener('close', () => { clearTimeout(openTimer); stopTurning(); });

    // Karekoddan gelindiyse (?kitap=1) kitabı hemen aç
    if (new URLSearchParams(location.search).has('kitap')) openBook($('[data-book-open]'));
  });
})();
