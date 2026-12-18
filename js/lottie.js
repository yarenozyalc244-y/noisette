/* =========================================================
   Noisette Kahve & Tatlı — LottieFiles animasyonları
   Kullanım: <span data-lottie="lottie/ad.json">yedek içerik</span>
   - lottie-web yalnızca sayfada [data-lottie] varsa, CDN'den tembel yüklenir.
   - Animasyon yüklenince öğeye .has-lottie eklenir; yedek içerik (emoji/SVG)
     CSS ile gizlenir. Yüklenemezse yedek içerik olduğu gibi kalır.
   - Yalnızca ekranda görünürken oynar; sekme gizliyken durur.
   - Hareket azaltma tercihi ya da "Animasyonu durdur" düğmesi açıkken
     animasyon tek bir karede sabit durur (data-lottie-still: 0–1, varsayılan 0.5).
   - data-lottie-loop="false": bir kez oynar (ör. form başarı işareti).
   Animasyonlar dekoratiftir; anlamı her zaman yanındaki metin taşır.
   Kaynaklar: lottie/CREDITS.md
   ========================================================= */
(function () {
  'use strict';

  const URLS = [
    'https://cdn.jsdelivr.net/npm/lottie-web@5.12.2/build/player/lottie_svg.min.js',
    'https://unpkg.com/lottie-web@5.12.2/build/player/lottie_svg.min.js'
  ];
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const records = new Map();
  let userPaused = false;
  let libPromise = null;

  function loadScript(src) {
    return new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = src; s.async = true;
      s.onload = resolve;
      s.onerror = () => { s.remove(); reject(new Error('lottie-web yüklenemedi')); };
      document.head.appendChild(s);
    });
  }
  function loadLib() {
    if (window.lottie) return Promise.resolve(window.lottie);
    if (!libPromise) {
      libPromise = URLS.reduce((p, u) => p.catch(() => loadScript(u)), Promise.reject(new Error('start')))
        .then(() => window.lottie);
    }
    return libPromise;
  }

  const still = () => reduce.matches || userPaused;

  function sync(rec) {
    const a = rec.anim;
    if (!a || !rec.ready) return;
    if (still()) {
      const f = Math.max(0, Math.round((a.totalFrames - 1) * rec.stillAt));
      a.goToAndStop(f, true);
      return;
    }
    if (rec.visible && !document.hidden && !(rec.once && rec.done)) a.play();
    else a.pause();
  }

  function create(rec) {
    if (rec.anim || rec.failed) return;
    rec.failed = true;                       // yeniden denemeyi önler; başarılı olursa aşağıda sıfırlanır
    loadLib().then((lottie) => {
      if (!lottie) return;
      const box = document.createElement('span');
      box.className = 'lottie-canvas';
      box.setAttribute('aria-hidden', 'true');
      rec.el.appendChild(box);
      const anim = lottie.loadAnimation({
        container: box, renderer: 'svg', loop: !rec.once, autoplay: false, path: rec.el.dataset.lottie,
        rendererSettings: { preserveAspectRatio: 'xMidYMid meet', progressiveLoad: true }
      });
      rec.anim = anim;
      rec.failed = false;
      anim.addEventListener('DOMLoaded', () => {
        rec.ready = true;
        rec.el.classList.add('has-lottie');
        const svg = box.querySelector('svg');
        if (svg) { svg.setAttribute('aria-hidden', 'true'); svg.setAttribute('focusable', 'false'); }
        sync(rec);
      });
      anim.addEventListener('complete', () => { rec.done = true; });
      anim.addEventListener('data_failed', () => {
        rec.failed = true;
        anim.destroy();
        box.remove();
        rec.anim = null;
      });
    }).catch(() => { /* CDN yoksa yedek içerik kalır */ });
  }

  const io = 'IntersectionObserver' in window
    ? new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        const rec = records.get(en.target);
        if (!rec) return;
        rec.visible = en.isIntersecting;
        if (rec.visible) create(rec);
        sync(rec);
      });
    }, { rootMargin: '120px 0px' })
    : null;

  function mount(root) {
    (root || document).querySelectorAll('[data-lottie]').forEach((el) => {
      if (records.has(el)) return;
      const rec = {
        el, anim: null, ready: false, visible: false, done: false, failed: false,
        once: el.dataset.lottieLoop === 'false',
        stillAt: Math.min(1, Math.max(0, parseFloat(el.dataset.lottieStill || '0.5')))
      };
      records.set(el, rec);
      if (io) io.observe(el); else { rec.visible = true; create(rec); }
    });
  }

  const syncAll = () => records.forEach(sync);
  reduce.addEventListener('change', syncAll);
  document.addEventListener('visibilitychange', syncAll);

  const api = {
    mount,
    /* Ana sayfadaki "Animasyonu durdur" düğmesi tüm Lottie'leri de durdurur */
    setPaused(p) { userPaused = !!p; syncAll(); },
    /* Bir kez oynayan animasyonu baştan oynat (ör. form her gönderildiğinde) */
    replay(el) {
      const rec = records.get(el);
      if (!rec) return;
      rec.done = false;
      if (rec.anim && rec.ready && !still()) rec.anim.goToAndStop(0, true);
      sync(rec);
    }
  };
  if (window.CAFE) window.CAFE.lottie = api;
  window.CAFE_LOTTIE = api;

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => mount());
  else mount();
})();
