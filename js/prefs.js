/* =========================================================
   Noisette Kahve & Tatlı — Tercihler ve mevsim (sayfa çizilmeden önce)
   <head> içinde, CSS'ten hemen sonra eşzamanlı yüklenir; böylece yazı
   boyutu, kontrast ya da mevsim teması "yanıp sönmeden" uygulanır.
   - Erişilebilirlik tercihleri localStorage'da saklanır (js/a11y.js paneli).
   - "Animasyonları durdur" seçiliyse sitenin tüm betikleri hareketi azaltılmış
     görsün diye prefers-reduced-motion sorgusu sarmalanır.
   - Mevsim: ?mevsim=… → kayıtlı seçim → tarih (1 Ara–6 Oca yılbaşı,
     7 Oca–Şub kış, Mar–May ilkbahar, Haz–Ağu yaz, Eyl–Kas sonbahar).
   ========================================================= */
(function () {
  'use strict';
  var KEY = 'noisette-prefs';
  var root = document.documentElement;
  var prefs = {};
  try { prefs = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { prefs = {}; }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(prefs)); } catch (e) { /* gizli mod */ } }

  /* ---------- Mevsim ---------- */
  var SEASON_IDS = ['yilbasi', 'kis', 'ilkbahar', 'yaz', 'sonbahar'];
  function seasonFor(d) {
    var m = d.getMonth(), day = d.getDate();
    if (m === 11 || (m === 0 && day <= 6)) return 'yilbasi';
    if (m <= 1) return 'kis';
    if (m <= 4) return 'ilkbahar';
    if (m <= 7) return 'yaz';
    return 'sonbahar';
  }
  var auto = seasonFor(new Date());
  var fromUrl = null;
  try { fromUrl = new URLSearchParams(location.search).get('mevsim'); } catch (e) { /* eski tarayıcı */ }
  var chosen = SEASON_IDS.indexOf(fromUrl) >= 0 ? fromUrl : (SEASON_IDS.indexOf(prefs.season) >= 0 ? prefs.season : null);
  var season = chosen || auto;

  /* ---------- Tercihleri <html>'e uygula ---------- */
  var FONT_URL = 'https://fonts.googleapis.com/css2?family=Atkinson+Hyperlegible:ital,wght@0,400;0,700;1,400&display=swap';
  function apply() {
    SEASON_IDS.forEach(function (id) { root.classList.remove('season-' + id); });
    root.classList.add('season-' + season);
    var text = prefs.text || '';
    if (text) root.setAttribute('data-text', text); else root.removeAttribute('data-text');
    root.classList.toggle('a11y-spacing', !!prefs.spacing);
    root.classList.toggle('a11y-font', !!prefs.font);
    root.classList.toggle('a11y-contrast', !!prefs.contrast);
    root.classList.toggle('a11y-underline', !!prefs.underline);
    root.classList.toggle('force-still', prefs.motion === 'reduce');
    root.classList.toggle('no-season-fx', prefs.seasonFx === false);
    root.setAttribute('data-cursor', prefs.cursor || 'fancy');
    root.setAttribute('data-mode', prefs.mode === 'light' ? 'light' : 'dark');
    if (prefs.font && !document.getElementById('a11y-font-css')) {
      var l = document.createElement('link');
      l.id = 'a11y-font-css'; l.rel = 'stylesheet'; l.href = FONT_URL;
      document.head.appendChild(l);
    }
  }
  apply();

  /* ---------- Sayfalar arası geçiş: Noisette imzası (girişi) ----------
     Site içi bir bağlantıyla gelindiyse (js/main.js son 5 sn içinde işaret bırakır)
     sayfa, ortada logo ve üstte altın çizgiyle boyanır; logo söner, bölümler sırayla
     belirir (css/base.css, html[data-pt-in]). Yenileme ve Geri ile gelişte işaret
     olmadığından geçiş olmaz. */
  try {
    var pt = JSON.parse(sessionStorage.getItem('noisette-pt') || 'null');
    sessionStorage.removeItem('noisette-pt');
    var ptAt = typeof pt === 'number' ? pt : (pt && pt.t) || 0;
    var ptStill = prefs.motion === 'reduce' || (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    if (ptAt && Date.now() - ptAt < 5000 && !ptStill) {
      root.setAttribute('data-pt-in', '1');
      // Güvenlik: main.js çalışmazsa da işaret kalksın
      setTimeout(function () { root.removeAttribute('data-pt-in'); }, 2000);
    }
  } catch (e) { /* sessionStorage yoksa geçiş de yok */ }

  /* ---------- Hareket tercihi: prefers-reduced-motion sarmalayıcısı ---------- */
  var shims = [];
  var origMM = window.matchMedia ? window.matchMedia.bind(window) : null;
  if (origMM) {
    window.matchMedia = function (q) {
      var mql = origMM(q);
      if (!/prefers-reduced-motion\s*:\s*reduce/.test(String(q))) return mql;
      var listeners = [];
      var shim = {
        media: mql.media,
        onchange: null,
        get matches() { return prefs.motion === 'reduce' || mql.matches; },
        addEventListener: function (type, fn) {
          if (type !== 'change') return;
          listeners.push(fn);
          mql.addEventListener('change', function () { fn({ matches: shim.matches, media: shim.media }); });
        },
        removeEventListener: function (type, fn) { listeners = listeners.filter(function (f) { return f !== fn; }); },
        addListener: function (fn) { shim.addEventListener('change', fn); },
        removeListener: function (fn) { shim.removeEventListener('change', fn); },
        dispatchEvent: function () { return true; },
        _fire: function () {
          var ev = { matches: shim.matches, media: shim.media };
          listeners.forEach(function (f) { try { f(ev); } catch (e) { /* bir dinleyici hata verse de diğerleri çalışsın */ } });
          if (typeof shim.onchange === 'function') shim.onchange(ev);
        }
      };
      shims.push(shim);
      return shim;
    };
  }

  /* ---------- Dışarıya açılan arayüz ---------- */
  window.CAFE_PREFS = {
    get: function (k) { return prefs[k]; },
    all: function () { var o = {}; for (var k in prefs) o[k] = prefs[k]; return o; },
    set: function (k, v) {
      if (v === undefined || v === null || v === '' || v === false) delete prefs[k]; else prefs[k] = v;
      if (k === 'seasonFx' && v === false) prefs.seasonFx = false;
      save(); apply();
      if (k === 'motion') shims.forEach(function (s) { s._fire(); });
      document.dispatchEvent(new CustomEvent('cafe:prefs', { detail: { key: k, value: v } }));
    },
    reset: function () {
      var keepSeason = prefs.season;
      var hadMotion = prefs.motion;
      prefs = keepSeason ? { season: keepSeason } : {};
      save(); apply();
      if (hadMotion) shims.forEach(function (s) { s._fire(); });
      document.dispatchEvent(new CustomEvent('cafe:prefs', { detail: { key: '*', value: null } }));
    }
  };

  window.CAFE_SEASON = {
    id: season,
    auto: auto,
    chosen: chosen,
    ids: SEASON_IDS,
    fromUrl: SEASON_IDS.indexOf(fromUrl) >= 0,
    // Seçim kaydedilir ve sayfa yeniden yüklenir (menü mevsime göre yeniden kurulur)
    set: function (id) {
      if (SEASON_IDS.indexOf(id) >= 0) prefs.season = id; else delete prefs.season;
      save();
      var url = location.pathname + location.hash;
      location.replace(url);
    }
  };
})();
