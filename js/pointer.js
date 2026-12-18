/* =========================================================
   Noisette Kahve & Tatlı — Fare efektleri
   İmlecin kendisi CSS'tedir (css/features.css): koyu kahve bir çekirdek,
   bağlantı ve düğmelerde altın çekirdek. Tarayıcının kendi
   imleci olduğu için gecikmez; panelde "Normal" ya da "Büyük imleç"
   seçilince yerini onlara bırakır.
   Bu dosya yalnızca imlecin çevresindeki süsleri çizer:
   1. Sıcak ışık: farenin çevresinde koyu zemini yumuşakça aydınlatır.
   2. Kartlarda 3D eğilme + üstünde gezen ışık ve kenar parlaması.
   3. Kahve çekirdeği / buhar izi (tam ekran canvas).
   Yalnızca fare kullanılan cihazlarda, hareket azaltma kapalıyken ve
   panelde "Kafe imleci" seçiliyken çalışır. Hepsi dekoratiftir:
   aria-hidden, tıklamayı engellemez (pointer-events: none).
   Hero'daki "Animasyonu durdur" düğmesi iz ve ışığı da durdurur
   (window.CAFE.pointer.setPaused).
   ========================================================= */
(function () {
  'use strict';

  const fine = window.matchMedia('(hover: hover) and (pointer: fine)');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  let paused = false;
  let clearTrail = () => {};

  const C = window.CAFE || (window.CAFE = {});
  C.pointer = {
    setPaused(v) {
      paused = !!v;
      document.documentElement.classList.toggle('is-motion-paused', paused);
      if (paused) clearTrail();
    }
  };

  if (!fine.matches) return;
  // Süsler yalnızca: fare + hareket azaltma kapalı + panelde "Kafe imleci" (varsayılan)
  const wanted = () => !reduce.matches && (document.documentElement.getAttribute('data-cursor') || 'fancy') === 'fancy';

  const TILT = '.card-inner, .feature, .branch article, .person, .origin, .timeline li, .stat';
  const NO_TRAIL = 'input, textarea, select, .branch-map, dialog';
  const TILT_MAX = 6; // derece

  let inited = false;
  let teardown = () => {};
  function sync() {
    if (wanted()) { if (!inited) init(); }
    else teardown();
  }
  reduce.addEventListener('change', sync);
  document.addEventListener('cafe:prefs', sync);

  function init() {
    inited = true;
    listen = (...a) => pending.push(a);
    const root = document.documentElement;
    root.classList.add('has-fancy-pointer');
    paused = false;

    /* ---------- 1. Sıcak ışık + iz katmanı ---------- */
    const glow = document.createElement('div');
    glow.className = 'cursor-glow';
    glow.setAttribute('aria-hidden', 'true');
    const canvas = document.createElement('canvas');
    canvas.className = 'cursor-trail';
    canvas.setAttribute('aria-hidden', 'true');
    const ctx = canvas.getContext('2d');
    document.body.append(glow, canvas);

    let dpr = 1;
    function resize() {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(innerWidth * dpr);
      canvas.height = Math.round(innerHeight * dpr);
    }
    resize();
    listen(window, 'resize', resize);

    const mouse = { x: innerWidth / 2, y: innerHeight / 2, seen: false };
    const pos = { x: mouse.x, y: mouse.y }; // ışığın yumuşak takip konumu
    const parts = [];
    let travelled = 0;
    let lastX = 0, lastY = 0;
    let kind = 0;
    clearTrail = () => { parts.length = 0; ctx.clearRect(0, 0, canvas.width, canvas.height); };

    /* ---------- 3. Kahve çekirdeği / buhar izi ---------- */
    function spawn(x, y) {
      if (parts.length >= 40) parts.shift();
      kind = (kind + 1) % 3;
      const bean = kind === 0;
      parts.push({
        bean, x, y,
        vx: (Math.random() - 0.5) * (bean ? 1.2 : 0.4),
        vy: bean ? -0.6 - Math.random() * 0.6 : -0.5 - Math.random() * 0.4,
        rot: Math.random() * Math.PI, vr: (Math.random() - 0.5) * 0.18,
        size: bean ? 4 + Math.random() * 2 : 3 + Math.random() * 2,
        born: performance.now(), life: bean ? 900 : 1000,
        tone: Math.random() < 0.5 ? '#7a4524' : '#a8693a'
      });
    }

    function drawParts(now) {
      const light = root.getAttribute('data-mode') === 'light';
      const foam = light ? '122,69,36' : '246,238,228';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, innerWidth, innerHeight);
      for (let i = parts.length - 1; i >= 0; i--) {
        const p = parts[i];
        const k = Math.max(0, (now - p.born) / p.life); // rAF zamanı doğum anından az önce olabilir
        if (k >= 1) { parts.splice(i, 1); continue; }
        const a = 1 - k;
        p.x += p.vx; p.y += p.vy; p.rot += p.vr;
        if (p.bean) p.vy += 0.07; else { p.vy *= 0.985; p.vx += Math.sin(now / 180 + i) * 0.02; }
        ctx.save();
        ctx.translate(p.x, p.y);
        if (p.bean) {
          ctx.rotate(p.rot);
          ctx.globalAlpha = a;
          ctx.fillStyle = p.tone;
          ctx.beginPath(); ctx.ellipse(0, 0, p.size * 0.72, p.size, 0, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = 'rgba(30,14,6,.75)'; ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(-p.size * 0.15, -p.size * 0.8); ctx.quadraticCurveTo(p.size * 0.35, 0, -p.size * 0.15, p.size * 0.8); ctx.stroke();
        } else {
          const r = p.size + k * 12;
          const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
          g.addColorStop(0, `rgba(${foam},${(light ? 0.22 : 0.32) * a})`);
          g.addColorStop(1, `rgba(${foam},0)`);
          ctx.fillStyle = g;
          ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
      }
    }

    /* ---------- 2. Eğilme ---------- */
    let tiltEl = null;
    function tiltReset(el) {
      el.classList.remove('is-tilting');
      el.style.setProperty('--rx', '0deg'); el.style.setProperty('--ry', '0deg');
      el.style.setProperty('--px', '0'); el.style.setProperty('--py', '0');
      el.style.setProperty('--glare', '0');
    }
    function tiltMove(e) {
      const el = e.target.closest && e.target.closest(TILT);
      if (el !== tiltEl) { if (tiltEl) tiltReset(tiltEl); tiltEl = el; }
      if (!el) return;
      if (!el.classList.contains('tilt')) {
        el.classList.add('tilt');
        const glare = document.createElement('span');
        glare.className = 'tilt-glare';
        glare.setAttribute('aria-hidden', 'true');
        el.appendChild(glare);
      }
      const r = el.getBoundingClientRect();
      const px = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
      const py = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height));
      el.classList.add('is-tilting');
      el.style.setProperty('--rx', `${((0.5 - py) * 2 * TILT_MAX).toFixed(2)}deg`);
      el.style.setProperty('--ry', `${((px - 0.5) * 2 * TILT_MAX).toFixed(2)}deg`);
      el.style.setProperty('--px', ((px - 0.5) * 2).toFixed(3));
      el.style.setProperty('--py', ((py - 0.5) * 2).toFixed(3));
      el.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`);
      el.style.setProperty('--my', `${(py * 100).toFixed(1)}%`);
      el.style.setProperty('--glare', '1');
    }

    /* ---------- Döngü: ışık yumuşakça izler, iz çizilir ---------- */
    let running = false;
    let lastMove = 0;
    function tick(now) {
      pos.x += (mouse.x - pos.x) * 0.2;
      pos.y += (mouse.y - pos.y) * 0.2;
      glow.style.transform = `translate3d(${pos.x.toFixed(1)}px, ${pos.y.toFixed(1)}px, 0)`;
      if (parts.length || canvas.dataset.dirty) { drawParts(now); canvas.dataset.dirty = parts.length ? '1' : ''; }
      const settled = Math.abs(mouse.x - pos.x) < 0.3 && Math.abs(mouse.y - pos.y) < 0.3;
      if (!parts.length && settled && now - lastMove > 400) { running = false; return; }
      requestAnimationFrame(tick);
    }
    function wake() {
      if (!running && !document.hidden) { running = true; requestAnimationFrame(tick); }
    }

    listen(document, 'pointermove', (e) => {
      if (e.pointerType && e.pointerType !== 'mouse') return;
      mouse.x = e.clientX; mouse.y = e.clientY;
      if (!mouse.seen) { mouse.seen = true; pos.x = mouse.x; pos.y = mouse.y; lastX = mouse.x; lastY = mouse.y; }
      root.classList.add('cursor-on');
      lastMove = performance.now();
      tiltMove(e);
      if (!paused) {
        travelled += Math.hypot(mouse.x - lastX, mouse.y - lastY);
        lastX = mouse.x; lastY = mouse.y;
        if (travelled > 28) {
          travelled = 0;
          const t = e.target;
          if (!(t.closest && t.closest(NO_TRAIL))) spawn(mouse.x, mouse.y);
        }
      }
      wake();
    }, { passive: true });
    listen(document, 'mouseout', (e) => {
      if (!e.relatedTarget) { root.classList.remove('cursor-on'); if (tiltEl) { tiltReset(tiltEl); tiltEl = null; } }
    });
    listen(document, 'visibilitychange', () => { if (document.hidden) clearTrail(); else wake(); });
    // Kaydırırken eğilmiş kart altından kayıp gitmesin
    listen(window, 'scroll', () => { if (tiltEl) { tiltReset(tiltEl); tiltEl = null; } }, { passive: true });

    // Hareket azaltma ya da panelde normal/büyük imleç seçilirse süsleri kaldır
    const ctl = new AbortController();
    teardown = () => {
      if (!inited) return;
      inited = false;
      ctl.abort();
      root.classList.remove('has-fancy-pointer', 'cursor-on');
      glow.remove(); canvas.remove();
      document.querySelectorAll('.tilt').forEach(tiltReset);
      paused = true; running = false;
      teardown = () => {};
    };
    listen = (target, type, fn, opts) => target.addEventListener(type, fn, Object.assign({ signal: ctl.signal }, opts || {}));
    pending.forEach((a) => listen.apply(null, a)); pending.length = 0;
  }

  // init içindeki dinleyiciler kaldırılabilsin diye AbortController ile eklenir
  const pending = [];
  let listen = (...a) => pending.push(a);

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', sync);
  else sync();
})();
