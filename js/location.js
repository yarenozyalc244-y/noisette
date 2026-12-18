/* =========================================================
   Noisette Kahve & Tatlı — Şubeler, konum izni ve demo iletişim formu
   Konum izni istemeden önce kullanıcıya açıkça sorulur.
   Konum yalnızca bu sayfada mesafe hesaplamak için kullanılır.
   ========================================================= */
(function () {
  'use strict';

  document.addEventListener('DOMContentLoaded', () => {
    const C = window.CAFE;
    const D = window.CAFE_DATA;
    if (!C || !D) return;
    const { $, escapeHTML } = C;

    /* ---------- Şubeler ---------- */
    const list = $('#branch-list');
    const status = $('#location-status');
    const current = $('#current-location');
    let origin = { lat: D.SAMPLE_LOCATION.lat, lng: D.SAMPLE_LOCATION.lng };
    let located = false; // gerçek konum mu, örnek mi (harita kullanıcı noktasını buna göre gösterir)

    function distanceKm(a, b) {
      const R = 6371;
      const toRad = (x) => (x * Math.PI) / 180;
      const dLat = toRad(b.lat - a.lat);
      const dLng = toRad(b.lng - a.lng);
      const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
      return 2 * R * Math.asin(Math.sqrt(h));
    }
    const kmFmt = new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 1 });

    function renderBranches() {
      if (!list) return;
      const items = D.BRANCHES
        .map((b) => ({ ...b, km: distanceKm(origin, b) }))
        .sort((a, b) => a.km - b.km);
      list.innerHTML = items.map((b, i) => `
        <li class="branch${i === 0 ? ' is-nearest' : ''}" data-branch="${b.id}" data-reveal style="--i:${i}">
          <article aria-labelledby="b-${b.id}">
            ${i === 0 ? '<p class="branch-badge">En yakın şube</p>' : ''}
            <h3 id="b-${b.id}">${escapeHTML(b.name)} <span class="branch-area">· ${escapeHTML(b.area)}</span></h3>
            <p class="branch-distance"><strong>${kmFmt.format(b.km)} km</strong> uzaklıkta</p>
            <dl class="branch-facts">
              <div><dt>Adres</dt><dd>${escapeHTML(b.address)}</dd></div>
              <div><dt>Saatler</dt><dd>${escapeHTML(b.hours)}</dd></div>
              <div><dt>Telefon</dt><dd>${escapeHTML(b.phone)}</dd></div>
              <div><dt>Erişilebilirlik</dt><dd><span class="access ${b.accessible ? 'access-yes' : 'access-no'}"><span aria-hidden="true">${b.accessible ? '✓' : '!'}</span> ${b.accessible ? 'Engelsiz giriş var' : 'Engelsiz giriş yok'}</span> — ${escapeHTML(b.accessNote)}</dd></div>
            </dl>
            <button type="button" class="btn-text branch-map-btn" data-show-branch="${b.id}" aria-controls="branch-map">Haritada göster<span class="visually-hidden">: ${escapeHTML(b.name)}</span></button>
          </article>
        </li>`).join('');
      list.querySelectorAll('[data-reveal]').forEach((el) => C.observeReveal(el));
      // Harita (js/map.js) bu olayı dinler: sıralama, en yakın şube ve kullanıcı konumu
      C.branchState = { items, origin, located }; // harita sonradan başlarsa buradan okur
      document.dispatchEvent(new CustomEvent('cafe:branches', { detail: C.branchState }));
    }

    if (list) {
      list.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-show-branch]');
        if (btn) document.dispatchEvent(new CustomEvent('cafe:showbranch', { detail: { id: btn.dataset.showBranch, from: btn } }));
      });
      // Kart üzerine gelince ya da odaklanınca haritadaki iğne vurgulanır
      const hover = (e, on) => {
        const li = e.target.closest('[data-branch]');
        if (li) document.dispatchEvent(new CustomEvent('cafe:hoverbranch', { detail: { id: li.dataset.branch, on } }));
      };
      list.addEventListener('mouseover', (e) => hover(e, true));
      list.addEventListener('mouseout', (e) => hover(e, false));
      list.addEventListener('focusin', (e) => hover(e, true));
      list.addEventListener('focusout', (e) => hover(e, false));
    }

    function setStatus(msg) { if (status) status.textContent = msg; }

    function useSample(reason) {
      origin = { lat: D.SAMPLE_LOCATION.lat, lng: D.SAMPLE_LOCATION.lng };
      located = false;
      if (current) current.textContent = D.SAMPLE_LOCATION.label;
      renderBranches();
      setStatus(reason + ' Şubeler şehir merkezine (Cumhuriyet Meydanı, İlkadım) göre sıralandı.');
    }

    const locBtn = $('#locate-btn');
    const locDialog = $('#location-dialog');
    if (locBtn && locDialog) {
      locBtn.addEventListener('click', () => C.openDialog(locDialog, locBtn));
      $('#location-deny').addEventListener('click', () => {
        C.closeDialog(locDialog);
        useSample('Konumunu kullanmadık.');
      });
      $('#location-allow').addEventListener('click', () => {
        C.closeDialog(locDialog);
        if (!('geolocation' in navigator)) {
          useSample('Tarayıcın konum özelliğini desteklemiyor.');
          return;
        }
        setStatus('Konumun alınıyor…');
        locBtn.disabled = true;
        navigator.geolocation.getCurrentPosition((pos) => {
          locBtn.disabled = false;
          origin = { lat: pos.coords.latitude, lng: pos.coords.longitude };
          located = true;
          if (current) current.textContent = 'Şu anki konumun';
          renderBranches();
          const first = list && list.querySelector('h3');
          setStatus(`Şubeler konumuna göre sıralandı. En yakını: ${first ? first.textContent.replace(/\s+/g, ' ').trim() : ''}.`);
        }, (err) => {
          locBtn.disabled = false;
          const why = err && err.code === 1 ? 'Konum izni verilmedi.' : 'Konumun alınamadı.';
          useSample(why);
        }, { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 });
      });
    }
    if (list) renderBranches();

    // Arama ya da alt bilgiden "?sube=…" ile gelindiyse o şubenin kafesine gir
    const subeParam = new URLSearchParams(location.search).get('sube');
    if (subeParam && D.BRANCHES.some((b) => b.id === subeParam) && document.getElementById('branch-map')) {
      setTimeout(() => document.dispatchEvent(new CustomEvent('cafe:showbranch', { detail: { id: subeParam } })), 60);
    }

    /* ---------- İletişim sayfası: şubeleri doğrudan ara ---------- */
    const mini = $('#branch-mini');
    if (mini) {
      mini.innerHTML = D.BRANCHES.map((b, i) => `
        <li class="branch-mini-card" data-reveal style="--i:${i}">
          <h3>${escapeHTML(b.name)} <span class="branch-area">· ${escapeHTML(b.area)}</span></h3>
          <p class="branch-mini-hours">${escapeHTML(b.hours)}</p>
          <a class="branch-mini-phone" href="tel:${escapeHTML(b.phone.replace(/\s+/g, ''))}">${escapeHTML(b.phone)}<span class="visually-hidden"> numarasını ara</span></a>
        </li>`).join('');
      mini.querySelectorAll('[data-reveal]').forEach((el) => C.observeReveal(el));
    }

    /* ---------- Demo iletişim formu ---------- */
    const form = $('#contact-form');
    if (!form) return;
    const result = $('#form-result');
    const resultText = $('#form-result-text') || result;
    const resultAnim = $('#form-result-anim') || document.createElement('span');
    const fields = [
      { input: $('#c-name'), err: $('#c-name-err'), check: (v) => v.trim().length >= 2 ? '' : 'Lütfen adını yaz (en az 2 harf).' },
      { input: $('#c-email'), err: $('#c-email-err'), check: (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()) ? '' : 'Geçerli bir e-posta adresi yaz. Örnek: ad@ornek.com' },
      { input: $('#c-message'), err: $('#c-message-err'), check: (v) => v.trim().length >= 10 ? '' : 'Mesajın en az 10 karakter olmalı.' }
    ];

    function validate(f) {
      const msg = f.check(f.input.value);
      f.err.textContent = msg;
      f.err.hidden = !msg;
      f.input.setAttribute('aria-invalid', msg ? 'true' : 'false');
      return !msg;
    }

    fields.forEach((f) => f.input.addEventListener('blur', () => { if (f.input.value) validate(f); }));

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const firstBad = fields.find((f) => !validate(f));
      if (firstBad) {
        result.className = 'notice notice-error';
        resultAnim.hidden = true;
        resultText.textContent = 'Formda düzeltilmesi gereken alanlar var.';
        result.hidden = false;
        firstBad.input.focus();
        return;
      }
      result.className = 'notice notice-success';
      resultText.textContent = 'Teşekkürler! Mesajın için sağ ol, en kısa sürede dönüş yapacağız.';
      result.hidden = false;
      resultAnim.hidden = false;
      if (window.CAFE.lottie) window.CAFE.lottie.replay(resultAnim);
      form.reset();
      fields.forEach((f) => f.input.removeAttribute('aria-invalid'));
      result.focus();
    });
  });
})();
