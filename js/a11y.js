/* =========================================================
   Noisette Kahve & Tatlı — Erişilebilirlik paneli
   Tüm sayfalarda sol altta sabit "Erişilebilirlik" düğmesi; açılan
   pencerede yazı boyutu, aralık, okunaklı yazı tipi, yüksek kontrast,
   bağlantı altı çizgisi, hareket ve imleç seçenekleri.
   Tercihler js/prefs.js ile kaydedilir ve sayfa çizilmeden uygulanır.
   ========================================================= */
(function () {
  'use strict';
  const P = window.CAFE_PREFS;
  if (!P) return;

  const ICON = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="12" cy="4.2" r="2.1"/><path d="M4.5 8.2c2.4.8 4.9 1.2 7.5 1.2s5.1-.4 7.5-1.2M12 9.4v5.1m0 0-3 6.6m3-6.6 3 6.6"/></svg>';

  const radio = (name, value, label, hint) => `
    <label class="a11y-opt"><input type="radio" name="${name}" value="${value}"><span class="a11y-opt-box"><span class="a11y-opt-label">${label}</span>${hint ? `<span class="a11y-opt-hint">${hint}</span>` : ''}</span></label>`;
  const toggle = (name, label, hint) => `
    <label class="a11y-switch"><input type="checkbox" name="${name}" role="switch"><span class="a11y-switch-track" aria-hidden="true"><span></span></span><span class="a11y-switch-text"><span class="a11y-opt-label">${label}</span>${hint ? `<span class="a11y-opt-hint">${hint}</span>` : ''}</span></label>`;

  function build() {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'a11y-fab';
    btn.setAttribute('aria-haspopup', 'dialog');
    btn.innerHTML = `${ICON}<span class="a11y-fab-text">Erişilebilirlik ayarları</span>`;
    btn.title = 'Erişilebilirlik ayarları';

    const dlg = document.createElement('dialog');
    dlg.className = 'dialog a11y-dialog';
    dlg.id = 'a11y-dialog';
    dlg.setAttribute('aria-labelledby', 'a11y-title');
    dlg.innerHTML = `
      <div class="dialog-inner">
        <button type="button" class="dialog-close" data-a11y-close aria-label="Erişilebilirlik ayarlarını kapat"><span aria-hidden="true">×</span></button>
        <h2 id="a11y-title" class="detail-title">Erişilebilirlik ayarları</h2>
        <p class="a11y-lead">Seçimlerin hemen uygulanır ve bu tarayıcıda hatırlanır.</p>
        <form class="a11y-form" novalidate>
          <fieldset>
            <legend>Yazı boyutu</legend>
            <div class="a11y-row">
              ${radio('text', '', 'Normal')}${radio('text', 'l', 'Büyük')}${radio('text', 'xl', 'Çok büyük')}${radio('text', 'xxl', 'En büyük')}
            </div>
          </fieldset>
          <fieldset>
            <legend>Okuma</legend>
            ${toggle('spacing', 'Satır ve harf aralığını artır', 'Satırlar, harfler ve paragraflar arasında daha çok boşluk.')}
            ${toggle('font', 'Okunaklı yazı tipi', 'Az gören okurlar için tasarlanmış Atkinson Hyperlegible.')}
          </fieldset>
          <fieldset>
            <legend>Renk ve bağlantılar</legend>
            ${toggle('contrast', 'Yüksek kontrast', 'Saydamlık ve bulanıklık kalkar; yazılar ve çerçeveler belirginleşir, odak çerçevesi kalınlaşır.')}
            ${toggle('underline', 'Bağlantıların altını çiz', 'Bağlantılar yalnızca renkle değil, alt çizgiyle de ayrılır.')}
          </fieldset>
          <fieldset>
            <legend>Hareket</legend>
            <div class="a11y-row a11y-row--2">
              ${radio('motion', '', 'Sistem ayarına uy', 'Cihazında “hareketi azalt” açıksa animasyonlar zaten durur.')}
              ${radio('motion', 'reduce', 'Tüm animasyonları durdur', '3D sahneler, kar, geçişler ve beliren içerikler durur.')}
            </div>
            ${toggle('seasonFx', 'Mevsim efektleri', 'Ekranda süzülen kar taneleri, çiçek yaprakları ya da sonbahar yaprakları.')}
          </fieldset>
          <fieldset>
            <legend>İmleç</legend>
            <div class="a11y-row">
              ${radio('cursor', 'fancy', 'Kafe imleci', 'Kahve çekirdeği; bağlantıda altına döner.')}
              ${radio('cursor', 'normal', 'Normal imleç', 'Sistemin kendi imleci.')}
              ${radio('cursor', 'large', 'Büyük imleç', 'Kalın çerçeveli, iri ok.')}
            </div>
          </fieldset>
          <div class="a11y-actions">
            <button type="button" class="btn btn-ghost" data-a11y-reset>Varsayılana dön</button>
            <a class="btn-text" href="erisilebilirlik.html">Erişilebilirlik beyanı</a>
          </div>
          <p class="visually-hidden" role="status" aria-live="polite" data-a11y-status></p>
        </form>
      </div>`;

    document.body.append(btn, dlg);
    const form = dlg.querySelector('form');
    const status = dlg.querySelector('[data-a11y-status]');

    function fill() {
      const pr = P.all();
      form.querySelector(`input[name="text"][value="${pr.text || ''}"]`).checked = true;
      form.querySelector(`input[name="motion"][value="${pr.motion || ''}"]`).checked = true;
      form.querySelector(`input[name="cursor"][value="${pr.cursor || 'fancy'}"]`).checked = true;
      form.spacing.checked = !!pr.spacing;
      form.font.checked = !!pr.font;
      form.contrast.checked = !!pr.contrast;
      form.underline.checked = !!pr.underline;
      form.seasonFx.checked = pr.seasonFx !== false;
    }

    const SAY = {
      text: (v) => `Yazı boyutu: ${{ '': 'normal', l: 'büyük', xl: 'çok büyük', xxl: 'en büyük' }[v]}.`,
      spacing: (v) => `Geniş aralık ${v ? 'açık' : 'kapalı'}.`,
      font: (v) => `Okunaklı yazı tipi ${v ? 'açık' : 'kapalı'}.`,
      contrast: (v) => `Yüksek kontrast ${v ? 'açık' : 'kapalı'}.`,
      underline: (v) => `Bağlantı alt çizgisi ${v ? 'açık' : 'kapalı'}.`,
      motion: (v) => (v ? 'Tüm animasyonlar durduruldu.' : 'Hareket sistem ayarına bırakıldı.'),
      seasonFx: (v) => `Mevsim efektleri ${v ? 'açık' : 'kapalı'}.`,
      cursor: (v) => `İmleç: ${{ fancy: 'kafe imleci', normal: 'normal', large: 'büyük' }[v]}.`
    };
    form.addEventListener('change', (e) => {
      const el = e.target;
      const name = el.name;
      let v;
      if (el.type === 'checkbox') v = el.checked;
      else v = el.value;
      if (name === 'seasonFx') P.set('seasonFx', v ? null : false);
      else if (name === 'cursor') P.set('cursor', v === 'fancy' ? null : v);
      else P.set(name, v);
      status.textContent = SAY[name] ? SAY[name](v) : 'Ayar kaydedildi.';
    });
    form.addEventListener('submit', (e) => e.preventDefault());
    dlg.querySelector('[data-a11y-reset]').addEventListener('click', () => {
      P.reset(); fill();
      status.textContent = 'Tüm erişilebilirlik ayarları varsayılana döndü.';
    });

    let opener = btn;
    function open(from) {
      opener = from || btn;
      fill();
      if (window.CAFE && window.CAFE.openDialog) window.CAFE.openDialog(dlg, opener);
      else dlg.showModal();
      const first = form.querySelector('input:checked');
      if (first) first.focus();
    }
    btn.addEventListener('click', () => open(btn));
    // Sayfa içindeki "ayarları aç" düğmeleri (erişilebilirlik beyanı)
    document.querySelectorAll('[data-open-a11y]').forEach((b) => b.addEventListener('click', () => open(b)));
    const close = () => { if (dlg.open) dlg.close(); };
    dlg.querySelector('[data-a11y-close]').addEventListener('click', close);
    dlg.addEventListener('click', (e) => { if (e.target === dlg) close(); });
    dlg.addEventListener('close', () => {
      document.documentElement.classList.remove('has-dialog');
      if (document.contains(opener)) opener.focus();
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build);
  else build();
})();
