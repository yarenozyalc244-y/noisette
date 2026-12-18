/* =========================================================
   Noisette Kahve & Tatlı — "Çekirdekten fincana" kaydırma hikâyesi
   Yandaki kıvrımlı yol sayfa kaydırıldıkça çizilir; küçük bir
   kahve çekirdeği yol boyunca ilerler ve rengini değiştirir.
   Hareket azaltma açıksa yol tamamen çizili ve sabit durur.
   ========================================================= */
(function () {
  'use strict';

  document.addEventListener('DOMContentLoaded', () => {
    const C = window.CAFE;
    const D = window.CAFE_DATA;
    if (!C || !D) return;
    const { $, $$, escapeHTML } = C;

    /* ---------- Köken kartları: tıklayınca dönüp tadım profilini gösterir ---------- */
    const AXES = [['asidite', 'Asidite'], ['govde', 'Gövde'], ['tatlilik', 'Tatlılık'], ['acilik', 'Acılık'], ['aroma', 'Aroma']];
    const ROAST = [null, ['Açık', '#b9824c'], ['Açık-orta', '#98602f'], ['Orta', '#734322'], ['Orta-koyu', '#52301a'], ['Koyu', '#2f1b0f']];
    const RC = { x: 120, y: 104, r: 66 };
    const pt = (i, v) => {
      const a = -Math.PI / 2 + i * (2 * Math.PI / AXES.length);
      return [RC.x + Math.cos(a) * RC.r * v / 5, RC.y + Math.sin(a) * RC.r * v / 5];
    };
    const poly = (vals) => vals.map((v, i) => pt(i, v).map((n) => n.toFixed(1)).join(',')).join(' ');
    function radarSVG(o) {
      const vals = AXES.map(([k]) => o.profile[k]);
      const grid = [1, 2, 3, 4, 5].map((lv) => `<polygon class="radar-grid" points="${poly(AXES.map(() => lv))}"/>`).join('');
      const spokes = AXES.map((_, i) => { const [x, y] = pt(i, 5); return `<line class="radar-spoke" x1="${RC.x}" y1="${RC.y}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}"/>`; }).join('');
      const labels = AXES.map(([, label], i) => {
        const [x, y] = pt(i, 6.5);
        return `<text class="radar-label" x="${x.toFixed(1)}" y="${(y + 4).toFixed(1)}" text-anchor="middle">${label}</text>`;
      }).join('');
      const dots = vals.map((v, i) => { const [x, y] = pt(i, v); return `<circle class="radar-dot" style="--i:${i}" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3.2"/>`; }).join('');
      return `<svg class="radar" viewBox="0 0 240 210" aria-hidden="true" focusable="false">${grid}${spokes}
        <polygon class="radar-shape" pathLength="1" points="${poly(vals)}"/>${dots}${labels}</svg>`;
    }
    function beanSVG(level) {
      return `<svg class="roast-bean" viewBox="0 0 60 80" aria-hidden="true" focusable="false" style="--roast:${ROAST[level][1]}">
        <ellipse class="roast-bean-body" cx="30" cy="40" rx="22" ry="32" transform="rotate(-14 30 40)"/>
        <path class="roast-bean-crease" d="M27 11c11 12 -6 26 3 38s-2 20 -3 20" transform="rotate(-14 30 40)"/>
        <ellipse class="roast-bean-shine" cx="21" cy="26" rx="5" ry="10" transform="rotate(-24 21 26)"/></svg>`;
    }

    const originList = $('#origin-list');
    if (originList) {
      originList.innerHTML = D.ORIGINS.map((o) => {
        const used = D.MENU.filter((m) => m.origin === o.id);
        const usedHTML = used.length ? `<p class="origin-used-label">Bu çekirdekle hazırlananlar</p>
              <ul class="origin-used">${used.map((m) => `<li><button type="button" class="btn-text" data-item="${m.id}" aria-haspopup="dialog">${escapeHTML(m.name)}</button></li>`).join('')}</ul>` : '';
        const profile = o.profile ? `
            <article class="origin-face origin-back" id="ob-${o.id}" aria-labelledby="ob-t-${o.id}" inert>
              <p class="origin-country">Tadım profili</p>
              <h3 id="ob-t-${o.id}" tabindex="-1">${escapeHTML(o.name)}<span class="visually-hidden"> tadım profili</span></h3>
              <div class="taste">
                ${radarSVG(o)}
                <ul class="taste-list" aria-label="Tat profili, 5 üzerinden">
                  ${AXES.map(([k, label]) => `<li><span class="taste-name">${label}</span><span class="taste-meter" aria-hidden="true">${[1, 2, 3, 4, 5].map((n) => `<i class="${n <= o.profile[k] ? 'on' : ''}"></i>`).join('')}</span><span class="taste-val">${o.profile[k]}/5</span></li>`).join('')}
                </ul>
              </div>
              <div class="roast">
                ${beanSVG(o.roastLevel)}
                <div class="roast-info">
                  <p class="roast-title">Kavrum: <strong>${ROAST[o.roastLevel][0]}</strong></p>
                  <div class="roast-scale" aria-hidden="true">${[1, 2, 3, 4, 5].map((n) => `<i style="--c:${ROAST[n][1]}" class="${n === o.roastLevel ? 'is-here' : ''}"></i>`).join('')}</div>
                  <p class="roast-brew"><span>Demleme önerisi</span> ${escapeHTML(o.brew)}</p>
                </div>
              </div>
              <button type="button" class="origin-flip-btn origin-flip-btn--back" aria-controls="of-${o.id}">
                <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M9 7 4 12l5 5M4 12h11a5 5 0 0 0 0-10h-2"/></svg>Ön yüze dön
              </button>
            </article>` : '';
        return `
          <li class="origin" id="koken-${o.id}" data-reveal>
            <div class="origin-flip">
            <article class="origin-face origin-front" id="of-${o.id}" aria-labelledby="o-${o.id}">
              <p class="origin-country">${escapeHTML(o.country)}</p>
              <h3 id="o-${o.id}" tabindex="-1">${escapeHTML(o.name)}</h3>
              <p>${escapeHTML(o.desc)}</p>
              <dl class="origin-facts">
                <div><dt>Rakım</dt><dd>${escapeHTML(o.altitude)}</dd></div>
                <div><dt>İşleme</dt><dd>${escapeHTML(o.process)}</dd></div>
                <div><dt>Kavrum</dt><dd>${escapeHTML(o.roast)}</dd></div>
              </dl>
              <p class="origin-notes-label">Tat notaları</p>
              <ul class="origin-notes">${o.notes.map((n) => `<li>${escapeHTML(n)}</li>`).join('')}</ul>
              ${usedHTML}
              ${o.profile ? `<button type="button" class="origin-flip-btn" aria-expanded="false" aria-controls="ob-${o.id}">
                Tadım profilini gör<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M15 7l5 5-5 5M20 12H9a5 5 0 0 0 0 10h2"/></svg>
              </button>` : ''}
            </article>${profile}
            </div>
          </li>`;
      }).join('');
      $$('[data-reveal]', originList).forEach((el) => C.observeReveal(el));

      function flip(li, toBack, moveFocus) {
        const front = li.querySelector('.origin-front');
        const back = li.querySelector('.origin-back');
        if (!back) return;
        li.classList.toggle('is-flipped', toBack);
        front.inert = toBack; back.inert = !toBack;
        const btn = front.querySelector('.origin-flip-btn');
        btn.setAttribute('aria-expanded', String(toBack));
        if (moveFocus) {
          const target = toBack ? back.querySelector('h3') : btn;
          // Dönüşün ortasında odakla; görünmeyen yüze odak gitmesin
          setTimeout(() => target.focus({ preventScroll: true }), C.motion.reduced ? 0 : 320);
        }
      }
      originList.addEventListener('click', (e) => {
        const li = e.target.closest('.origin');
        if (!li) return;
        if (e.target.closest('.origin-flip-btn')) { flip(li, !li.classList.contains('is-flipped'), true); return; }
        // Kartın boş bir yerine tıklamak da çevirir (bağlantı, düğme ve metin seçimi hariç)
        if (e.target.closest('button, a, input') || String(window.getSelection() || '')) return;
        if (li.querySelector('.origin-back')) flip(li, !li.classList.contains('is-flipped'), false);
      });
      originList.addEventListener('keydown', (e) => {
        if (e.key !== 'Escape') return;
        const li = e.target.closest('.origin.is-flipped');
        if (li) { e.stopPropagation(); flip(li, false, true); }
      });

      // Menüden "#koken-…" bağlantısıyla gelindiyse ilgili karta git
      const hash = decodeURIComponent(location.hash || '');
      if (hash.startsWith('#koken-')) {
        const target = document.getElementById(hash.slice(1));
        if (target) {
          target.classList.add('is-visible', 'is-target');
          requestAnimationFrame(() => {
            target.scrollIntoView({ block: 'center', behavior: C.motion.reduced ? 'auto' : 'smooth' });
            const h = target.querySelector('h3');
            if (h) h.focus({ preventScroll: true });
          });
        }
      }
    }

    /* ---------- Kaydırma yolu ---------- */
    const journey = $('#journey');
    const track = $('#journey-track');
    if (!journey || !track) return;

    const steps = $$('.journey-step', journey);
    const svg = track.querySelector('svg');
    const bg = track.querySelector('.journey-path-bg');
    const fg = track.querySelector('.journey-path');
    const bean = $('#journey-bean');
    const photos = steps.map((st) => st.querySelector('.step-photo'));
    let length = 0;

    // Fotoğraf yüklenemezse durağın SVG çizimi görünür
    photos.forEach((img) => {
      if (!img) return;
      const broken = () => { img.closest('.step-art').classList.add('is-broken'); img.remove(); };
      if (img.complete && img.naturalWidth === 0 && img.getAttribute('src')) broken();
      else img.addEventListener('error', broken, { once: true });
    });
    let ticking = false;

    function buildPath() {
      const w = track.clientWidth || 60;
      const h = track.clientHeight || 1000;
      svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
      const amp = w * 0.32;
      const mid = w / 2;
      const seg = Math.max(steps.length, 1);
      const segH = h / seg;
      let d = `M${mid} 0`;
      for (let i = 0; i < seg; i++) {
        const y0 = i * segH;
        const dir = i % 2 === 0 ? 1 : -1;
        d += ` C${mid + amp * dir} ${y0 + segH * 0.33}, ${mid - amp * dir} ${y0 + segH * 0.66}, ${mid} ${y0 + segH}`;
      }
      bg.setAttribute('d', d);
      fg.setAttribute('d', d);
      length = fg.getTotalLength();
      fg.style.strokeDasharray = `${length}`;
      update();
    }

    function update() {
      ticking = false;
      const vh = window.innerHeight;
      const rect = track.getBoundingClientRect();
      let p = (vh * 0.55 - rect.top) / rect.height;
      p = Math.min(1, Math.max(0, p));

      if (C.motion.reduced) {
        fg.style.strokeDashoffset = '0';
      } else {
        fg.style.strokeDashoffset = String(length * (1 - p));
        if (bean && length) {
          const at = Math.max(0.5, length * p);
          const pt = fg.getPointAtLength(at);
          const pt2 = fg.getPointAtLength(Math.min(length, at + 1));
          const ang = Math.atan2(pt2.y - pt.y, pt2.x - pt.x) * 180 / Math.PI;
          bean.style.transform = `translate(${pt.x}px, ${pt.y}px) translate(-50%, -50%) rotate(${ang - 90}deg)`;
        }
      }

      // Ekranın ortasına en yakın adımı vurgula
      let active = 0;
      let best = Infinity;
      steps.forEach((s, i) => {
        const r = s.getBoundingClientRect();
        const dist = Math.abs(r.top + r.height / 2 - vh / 2);
        if (dist < best) { best = dist; active = i; }
      });
      steps.forEach((s, i) => s.classList.toggle('is-active', i === active));

      // Fotoğraflar: ekranın ortasına geldikçe 1.12'den 1'e yakınlaşır, hafifçe ters yönde kayar
      photos.forEach((img, i) => {
        if (!img || !img.isConnected) return;
        if (C.motion.reduced) { img.style.removeProperty('--sc'); img.style.removeProperty('--py'); return; }
        const r = steps[i].getBoundingClientRect();
        if (r.bottom < -200 || r.top > vh + 200) return;
        const t = Math.max(-1, Math.min(1, (r.top + r.height / 2 - vh / 2) / vh));
        img.style.setProperty('--sc', (1 + 0.12 * Math.abs(t)).toFixed(4));
        img.style.setProperty('--py', `${(t * -28).toFixed(1)}px`);
      });
      if (bean) bean.dataset.stage = String(Math.min(active, 5));
      journey.style.setProperty('--journey-progress', p.toFixed(3));
    }

    function onScroll() {
      if (!ticking) { ticking = true; requestAnimationFrame(update); }
    }

    function applyMotion() {
      journey.classList.toggle('is-static', C.motion.reduced);
      update();
    }

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', () => requestAnimationFrame(buildPath));
    C.motion.onChange(applyMotion);
    journey.classList.add('is-enhanced');
    applyMotion();
    buildPath();
    // Fontlar yüklenince yükseklik değişebilir
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(buildPath);
  });
})();
