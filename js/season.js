/* =========================================================
   Noisette Kahve & Tatlı — Mevsim teması
   Mevsim js/prefs.js'te belirlenir (tarih / kayıtlı seçim / ?mevsim=).
   Bu dosya:
   - tam ekran, tıklanamaz parçacık tuvali: yılbaşı/kış kar, ilkbahar çiçek
     yaprakları, sonbahar düşen yapraklar, yaz hafif ışık parıltıları;
   - sağ altta kapatılabilir mevsim duyurusu;
   - üst menüde, aramanın yanında mevsim seçici (Otomatik / beş mevsim);
   - ana sayfa hero rozeti ve "Mevsimin lezzetleri" başlıkları.
   Parçacıklar dekoratiftir (aria-hidden). Hareket azaltmada, sekme gizliyken,
   "Animasyonu durdur"da ve panelde "Mevsim efektlerini gizle" ile durur.
   ========================================================= */
(function () {
  'use strict';
  const C = window.CAFE || (window.CAFE = {});
  const D = window.CAFE_DATA;
  const S = window.CAFE_SEASON;
  const P = window.CAFE_PREFS;
  if (!D || !S) return;
  const id = S.id;
  const info = D.SEASONS[id];

  /* ---------- Mevsim ikonları (SVG, emoji yok) ---------- */
  const ICONS = {
    snow: '<path d="M12 2v20M4.5 6.5l15 11M19.5 6.5l-15 11"/><path d="M9.5 3.5 12 6l2.5-2.5M9.5 20.5 12 18l2.5 2.5M3.6 10l3.4-.9-.9-3.4M20.4 14l-3.4.9.9 3.4M20.4 10 17 9.1l.9-3.4M3.6 14l3.4.9-.9 3.4"/>',
    flower: '<circle cx="12" cy="12" r="2.6"/><path d="M12 9.4C10 6 10.6 3 12 3s2 3 0 6.4ZM12 14.6c2 3.4 1.4 6.4 0 6.4s-2-3 0-6.4ZM9.4 12C6 14 3 13.4 3 12s3-2 6.4 0ZM14.6 12c3.4-2 6.4-1.4 6.4 0s-3 2-6.4 0Z"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8"/>',
    leaf: '<path d="M5 19C4 11 9 5 19.5 4.5 20 15 14 20 5 19Z"/><path d="M5 19c3-5 6.5-8 10-10"/>'
  };
  const seasonIcon = (sid, cls) => `<svg class="season-ico ${cls || ''}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${ICONS[D.SEASONS[sid || id].icon]}</svg>`;
  C.seasonIcon = seasonIcon;

  /* ---------- Parçacıklar ---------- */
  const reduceMQ = window.matchMedia('(prefers-reduced-motion: reduce)');
  let userPaused = false;
  let canvas = null, ctx = null, parts = [], raf = 0, last = 0, W = 0, H = 0, dpr = 1;
  const KIND = { yilbasi: 'snow', kis: 'snow', ilkbahar: 'petal', yaz: 'glint', sonbahar: 'leaf' }[id];
  const fxOff = () => reduceMQ.matches || userPaused || (P && P.get('seasonFx') === false) || document.hidden;

  function resize() {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    const target = Math.round(Math.min(KIND === 'snow' ? 80 : KIND === 'glint' ? 22 : 30, (W * H) / (KIND === 'snow' ? 17000 : 42000)));
    while (parts.length < target) parts.push(spawn(true));
    parts.length = target;
  }
  function spawn(anywhere) {
    const r = Math.random;
    const p = { x: r() * W, y: anywhere ? r() * H : -20, ph: r() * 6.28, rot: r() * 6.28 };
    if (KIND === 'snow') Object.assign(p, { s: 1 + r() * 2.6, vy: 18 + r() * 38, sway: 10 + r() * 24, a: 0.35 + r() * 0.5 });
    else if (KIND === 'petal') Object.assign(p, { s: 4 + r() * 4, vy: 16 + r() * 22, sway: 30 + r() * 40, vr: (r() - 0.5) * 2, a: 0.55 + r() * 0.35, hue: r() < 0.5 ? '#f6b7c8' : '#fbd3dd' });
    else if (KIND === 'leaf') Object.assign(p, { s: 6 + r() * 6, vy: 22 + r() * 26, sway: 40 + r() * 50, vr: (r() - 0.5) * 2.4, a: 0.6 + r() * 0.3, hue: ['#d9822b', '#b5462a', '#e0a33a', '#8e3b1f'][Math.floor(r() * 4)] });
    else Object.assign(p, { y: anywhere ? r() * H : H + 10, s: 1.5 + r() * 2.5, vy: -(6 + r() * 12), sway: 14, a: 0.25 + r() * 0.35 });
    return p;
  }
  function drawLeaf(p) {
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
    ctx.fillStyle = p.hue; ctx.globalAlpha = p.a;
    ctx.beginPath(); ctx.moveTo(0, -p.s); ctx.quadraticCurveTo(p.s * 0.9, 0, 0, p.s); ctx.quadraticCurveTo(-p.s * 0.9, 0, 0, -p.s); ctx.fill();
    ctx.restore();
  }
  function frame(now) {
    raf = 0;
    if (fxOff()) { clear(); return; }
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    for (let i = 0; i < parts.length; i++) {
      const p = parts[i];
      p.ph += dt * 0.9;
      p.y += p.vy * dt;
      const x = p.x + Math.sin(p.ph) * p.sway;
      if (KIND === 'snow') {
        ctx.globalAlpha = p.a; ctx.fillStyle = document.documentElement.getAttribute('data-mode') === 'light' ? '#8fa6c0' : '#fffaf2';
        ctx.beginPath(); ctx.arc(x, p.y, p.s, 0, 6.283); ctx.fill();
      } else if (KIND === 'glint') {
        ctx.globalAlpha = p.a * (0.6 + 0.4 * Math.sin(p.ph * 3)); ctx.fillStyle = document.documentElement.getAttribute('data-mode') === 'light' ? '#c98a4b' : '#ffd98a';
        ctx.beginPath(); ctx.arc(x, p.y, p.s, 0, 6.283); ctx.fill();
      } else {
        p.rot += p.vr * dt;
        drawLeaf({ ...p, x });
      }
      if (p.y > H + 20 || p.y < -30) parts[i] = spawn(false);
    }
    ctx.globalAlpha = 1;
    raf = requestAnimationFrame(frame);
  }
  function clear() { if (ctx) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height); } }
  function kick() { if (!raf && canvas && !fxOff()) { last = performance.now(); raf = requestAnimationFrame(frame); } }
  function stop() { if (raf) cancelAnimationFrame(raf); raf = 0; clear(); }
  C.season = { id, setPaused(v) { userPaused = !!v; if (userPaused) stop(); else kick(); } };

  function initParticles() {
    canvas = document.createElement('canvas');
    canvas.className = 'season-fx';
    canvas.setAttribute('aria-hidden', 'true');
    document.body.appendChild(canvas);
    ctx = canvas.getContext('2d');
    resize();
    window.addEventListener('resize', () => { resize(); });
    document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); else kick(); });
    reduceMQ.addEventListener('change', () => { if (fxOff()) stop(); else kick(); });
    document.addEventListener('cafe:prefs', () => { if (fxOff()) stop(); else kick(); });
    kick();
  }

  /* ---------- Sağ altta mevsim duyurusu ---------- */
  function initPill() {
    const key = 'noisette-pill-' + id;
    try { if (localStorage.getItem(key)) return; } catch (e) { /* yok say */ }
    if (/menu\.html$/.test(location.pathname)) return; // menüde zaten görünüyor
    const pill = document.createElement('aside');
    pill.className = 'season-pill';
    pill.setAttribute('aria-label', `${info.label} duyurusu`);
    pill.innerHTML = `${seasonIcon(id, 'season-pill-ico')}<p>${info.ribbon} <a href="menu.html">Menüye bak</a></p><button type="button" class="season-pill-close" aria-label="Duyuruyu kapat"><span aria-hidden="true">×</span></button>`;
    document.body.appendChild(pill);
    pill.querySelector('.season-pill-close').addEventListener('click', () => {
      try { localStorage.setItem(key, '1'); } catch (e) { /* yok say */ }
      pill.remove();
    });
    requestAnimationFrame(() => setTimeout(() => pill.classList.add('is-in'), 900));
  }

  /* ---------- Açık / koyu tema düğmesi (mevsim seçicinin yanında) ---------- */
  const SUN = '<svg class="mode-ico mode-ico-sun" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6"/></svg>';
  const MOON = '<svg class="mode-ico mode-ico-moon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M20 14.6A8.2 8.2 0 0 1 9.4 4a8.2 8.2 0 1 0 10.6 10.6z"/></svg>';
  function initModeToggle(tools) {
    const P = window.CAFE_PREFS;
    if (!P) return;
    const root = document.documentElement;
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'mode-switch-btn';
    b.innerHTML = SUN + MOON + '<span class="visually-hidden">Açık tema</span>';
    const sync = () => {
      const light = root.getAttribute('data-mode') === 'light';
      b.setAttribute('aria-pressed', String(light));
      b.title = light ? 'Koyu temaya geç' : 'Açık temaya geç';
    };
    sync();
    b.addEventListener('click', () => {
      const light = root.getAttribute('data-mode') !== 'light';
      if (!C.motion || !C.motion.reduced) {
        root.classList.add('mode-anim');
        clearTimeout(b._t);
        b._t = setTimeout(() => root.classList.remove('mode-anim'), 600);
      }
      P.set('mode', light ? 'light' : 'dark');
      sync();
    });
    document.addEventListener('cafe:prefs', sync);
    tools.appendChild(b);
  }

  /* ---------- Üst menüde, aramanın yanında mevsim seçici: yuvarlak düğme + açılır liste ---------- */
  function initPicker() {
    const tools = document.querySelector('.header-tools');
    if (!tools) return;
    const current = S.chosen || 'auto';
    const items = [{ v: 'auto', label: `Otomatik`, note: D.SEASONS[S.auto].label, ico: S.auto }]
      .concat(S.ids.map((s) => ({ v: s, label: D.SEASONS[s].label, note: '', ico: s })));
    const wrap = document.createElement('div');
    wrap.className = 'season-switch';
    wrap.innerHTML = `
      <button type="button" class="season-switch-btn" id="season-btn" aria-haspopup="menu" aria-expanded="false" aria-controls="season-menu" title="Mevsim teması: ${info.label}">
        ${seasonIcon(id, 'season-switch-ico')}<span class="visually-hidden">Mevsim teması: ${info.label}${S.chosen ? '' : ' (otomatik)'}</span>
      </button>
      <ul class="season-menu" id="season-menu" role="menu" aria-labelledby="season-btn" hidden>
        <li role="presentation" class="season-menu-title" aria-hidden="true">Mevsim teması</li>
        ${items.map((it) => `<li role="presentation"><button type="button" role="menuitemradio" aria-checked="${it.v === current}" data-season="${it.v}" tabindex="-1">
          ${seasonIcon(it.ico, 'season-menu-ico')}<span>${it.label}${it.note ? ` <small>(${it.note})</small>` : ''}</span>
          <svg class="season-menu-check" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M3 8.5l3.2 3L13 4.5"/></svg></button></li>`).join('')}
      </ul>`;
    tools.appendChild(wrap);
    initModeToggle(tools);
    const btn = wrap.querySelector('.season-switch-btn');
    const menu = wrap.querySelector('.season-menu');
    const opts = [...menu.querySelectorAll('[role="menuitemradio"]')];

    function openMenu(focusIdx) {
      menu.hidden = false;
      btn.setAttribute('aria-expanded', 'true');
      wrap.classList.add('is-open');
      const i = focusIdx != null ? focusIdx : Math.max(0, opts.findIndex((o) => o.getAttribute('aria-checked') === 'true'));
      opts[i].focus();
    }
    function closeMenu(focusBtn) {
      if (menu.hidden) return;
      menu.hidden = true;
      btn.setAttribute('aria-expanded', 'false');
      wrap.classList.remove('is-open');
      if (focusBtn) btn.focus();
    }
    btn.addEventListener('click', () => (menu.hidden ? openMenu() : closeMenu(false)));
    btn.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); openMenu(e.key === 'ArrowUp' ? opts.length - 1 : null); }
    });
    menu.addEventListener('keydown', (e) => {
      const i = opts.indexOf(document.activeElement);
      if (e.key === 'ArrowDown') { e.preventDefault(); opts[(i + 1) % opts.length].focus(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); opts[(i - 1 + opts.length) % opts.length].focus(); }
      else if (e.key === 'Home') { e.preventDefault(); opts[0].focus(); }
      else if (e.key === 'End') { e.preventDefault(); opts[opts.length - 1].focus(); }
      else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeMenu(true); }
      else if (e.key === 'Tab') closeMenu(false);
    });
    menu.addEventListener('click', (e) => {
      const o = e.target.closest('[role="menuitemradio"]');
      if (!o) return;
      if (o.dataset.season === current) { closeMenu(true); return; }
      S.set(o.dataset.season); // kaydeder ve sayfayı yeni temayla yeniler
    });
    document.addEventListener('pointerdown', (e) => { if (!wrap.contains(e.target)) closeMenu(false); });
    wrap.addEventListener('focusout', () => setTimeout(() => { if (!wrap.contains(document.activeElement)) closeMenu(false); }, 0));
  }

  /* ---------- Ana sayfa: hero rozeti ve mevsim bölümü başlıkları ---------- */
  function initHome() {
    const award = document.querySelector('.award-badge');
    if (award) {
      const icon = award.querySelector('.award-icon');
      if (icon) icon.innerHTML = seasonIcon(id);
      const t = award.querySelector('.award-title');
      if (t) t.textContent = info.badge.toLocaleUpperCase('tr-TR');
    }
    const title = document.querySelector('[data-season-title]');
    if (title) title.textContent = info.title;
    const intro = document.querySelector('[data-season-intro]');
    if (intro) intro.textContent = info.intro;
    const eyebrow = document.querySelector('[data-season-eyebrow]');
    if (eyebrow) eyebrow.textContent = `${info.label} · yalnızca bu mevsim`;
  }

  document.addEventListener('DOMContentLoaded', () => {
    initHome();
    initPicker();
    initPill();
    initParticles();
  });
})();
