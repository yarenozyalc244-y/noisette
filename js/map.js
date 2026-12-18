/* =========================================================
   Noisette Kahve & Tatlı — Şubeler haritası: kendi 3D maketimiz
   - Samsun kıyısının Three.js ile kodla modellenmiş bir maketi (dışarıdan
     harita servisi ya da model yok): ahşap tabla, dalgalanan Karadeniz,
     kıyı çizgisi, sahil yolu, yüzlerce küçük bina, Doğupark'ın ağaçları,
     liman mendireği ve tekneler, Saathane'nin saat kulesi.
   - Şubeler minyatür kafe binaları; üstlerinde N monogramlı altın iğneler.
     En yakın şubenin çevresinde nabız halkası.
   - Fareyle sürükleyerek döndür/eğ, dokunmatikte yatay kaydır ve iki
     parmakla yakınlaştır; düğmeler ve klavye (ok tuşları, + / −) de çalışır.
     Açılışta yavaşça döner; kullanıcı dokununca durur.
   - Şube adları haritanın üstünde gerçek düğmelerdir: tıklayınca / Enter ile
     bilgi kartı açılır. Listede "Haritada göster" → kamera şubeye uçar.
   - Hareket azaltma açıksa dönüş, dalga ve uçuş yok; görünüm anında değişir.
   - WebGL ya da Three.js yoksa yerine basitleştirilmiş SVG çizim harita
     gösterilir (o da tamamen bu dosyada, internetsiz çalışır).
   Harita ek bir katmandır: aynı bilgilerin hepsi şube listesinde de var.
   ========================================================= */
(function () {
  'use strict';

  const THREE_URLS = [
    'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js',
    'https://unpkg.com/three@0.160.0/build/three.module.js'
  ];
  const reduceMQ = window.matchMedia('(prefers-reduced-motion: reduce)');
  const directionsURL = (b) => `https://www.google.com/maps/dir/?api=1&destination=${b.lat},${b.lng}`;

  /* ---------- Kıyı verisi (yaklaşık gerçek koordinatlar) ----------
     Samsun kıyısı batıdan doğuya: Atakum → Kurupelit → Baruthane → liman →
     İlkadım → Canik → Doğupark. Hem 3D maket hem SVG yedek bunu kullanır. */
  const COAST = [
    [41.420, 35.900], [41.400, 36.000], [41.385, 36.100], [41.372, 36.160], [41.365, 36.190],
    [41.356, 36.220], [41.346, 36.245], [41.338, 36.270], [41.331, 36.292], [41.322, 36.308],
    [41.310, 36.318], [41.300, 36.328], [41.293, 36.337],
    [41.297, 36.341], [41.301, 36.346], [41.300, 36.348], [41.295, 36.346],   // liman mendireği
    [41.287, 36.349], [41.279, 36.356], [41.270, 36.363], [41.262, 36.372], [41.255, 36.388],
    [41.248, 36.405], [41.240, 36.430], [41.232, 36.470], [41.225, 36.520], [41.218, 36.600],
    [41.205, 36.700]
  ];
  const SHORE = COAST.filter((p) => p[1] < 36.336 || p[1] > 36.349); // mendireksiz kıyı
  const LABELS = [
    { text: 'Karadeniz', lat: 41.318, lng: 36.372, cls: 'smap-sea' },
    { text: 'Atakum', lat: 41.323, lng: 36.250, cls: 'smap-district' },
    { text: 'İlkadım', lat: 41.276, lng: 36.312, cls: 'smap-district' },
    { text: 'Canik', lat: 41.259, lng: 36.338, cls: 'smap-district' }
  ];
  const KX = Math.cos(41.3 * Math.PI / 180); // boylamı enlemle aynı ölçeğe getirir

  document.addEventListener('DOMContentLoaded', () => {
    const C = window.CAFE;
    const D = window.CAFE_DATA;
    const box = document.getElementById('branch-map');
    if (!C || !D || !box) return;
    const esc = C.escapeHTML;

    // İğnede kullanılan monogram: sayfa başlığındaki logodan alınır
    const logo = document.querySelector('.logo-mark');
    const markSVG = logo ? `<svg viewBox="0 0 64 64" aria-hidden="true" focusable="false">${logo.innerHTML}</svg>` : '';

    let mode = 'loading';            // 'loading' | '3d' | 'svg'
    let state = C.branchState || null; // son 'cafe:branches' ayrıntısı
    let pendingShow = null;
    const hint = document.querySelector('.map-hint');

    const nearestId = () => (state && state.items[0] && state.items[0].id) || null;
    const pinLabel = (b, nearest) => `${b.name}, ${b.area}${nearest ? ' (en yakın şube)' : ''}: bilgi kartını aç`;
    const byId = (id) => D.BRANCHES.find((x) => x.id === id);

    function popupHTML(b) {
      return `
        <div class="map-popup">
          <p class="map-popup-area">${esc(b.area)}</p>
          <h3>${esc(b.name)}</h3>
          <p>${esc(b.address)}</p>
          <p><strong>Saatler:</strong> ${esc(b.hours)}</p>
          <p class="access ${b.accessible ? 'access-yes' : 'access-no'}"><span aria-hidden="true">${b.accessible ? '✓' : '!'}</span> ${b.accessible ? 'Engelsiz giriş var' : 'Engelsiz giriş yok'}</p>
          <a class="map-popup-link" href="${directionsURL(b)}" target="_blank" rel="noopener">Yol tarifi al<span class="visually-hidden"> (yeni sekmede açılır)</span></a>
        </div>`;
    }

    function revealMap() {
      const r = box.getBoundingClientRect();
      if (r.bottom < 80 || r.top > window.innerHeight - 80) {
        box.scrollIntoView({ behavior: reduceMQ.matches ? 'auto' : 'smooth', block: 'center' });
      }
    }

    /* =====================================================
       Ortak bilgi kartı (3D maket ve SVG harita kullanır)
       ===================================================== */
    const ui = { card: null, pins: new Map(), openId: null, onOpen: null };

    function mountCard() {
      ui.card = document.createElement('div');
      ui.card.className = 'smap-card';
      ui.card.id = 'smap-card';
      ui.card.setAttribute('role', 'group');
      ui.card.setAttribute('aria-label', 'Şube bilgi kartı');
      ui.card.hidden = true;
      box.appendChild(ui.card);
      ui.card.addEventListener('click', (e) => { if (e.target.closest('.smap-close')) closeCard(true); });
      box.addEventListener('keydown', (e) => { if (e.key === 'Escape' && ui.openId) { e.stopPropagation(); e.preventDefault(); closeCard(true); } });
    }

    function openCard(id, focusCard) {
      const b = byId(id);
      if (!b || !ui.card) return;
      ui.openId = id;
      ui.card.innerHTML = `<button type="button" class="smap-close" aria-label="Bilgi kartını kapat"><span aria-hidden="true">×</span></button>${popupHTML(b)}`;
      ui.card.hidden = false;
      ui.pins.forEach((btn, k) => { btn.setAttribute('aria-expanded', String(k === id)); btn.classList.toggle('is-selected', k === id); });
      if (focusCard) {
        const h = ui.card.querySelector('h3');
        h.setAttribute('tabindex', '-1');
        h.focus({ preventScroll: true });
      }
      if (ui.onOpen) ui.onOpen(id);
    }

    function closeCard(returnFocus) {
      if (!ui.openId) return;
      const id = ui.openId;
      ui.openId = null;
      ui.card.hidden = true;
      ui.pins.forEach((btn) => { btn.setAttribute('aria-expanded', 'false'); btn.classList.remove('is-selected'); });
      if (ui.onOpen) ui.onOpen(null);
      if (returnFocus && ui.pins.get(id)) ui.pins.get(id).focus();
    }

    const toggleCard = (id) => { if (ui.openId === id) closeCard(true); else openCard(id, true); };

    /* =====================================================
       1) Kendi 3D maketimiz (Three.js)
       ===================================================== */
    const m3 = {};   // 3D maket durumu: setState, show, hot

    async function loadThree() {
      let last;
      for (const u of THREE_URLS) { try { return await import(u); } catch (e) { last = e; } }
      throw last;
    }

    function hasWebGL() {
      try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { return false; }
    }

    // Tekrarlanabilir rastgele (her açılışta aynı şehir)
    function rng(seed) {
      let s = seed >>> 0;
      return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    }

    async function start3D() {
      if (!hasWebGL()) throw new Error('WebGL yok');
      const THREE = await loadThree();
      const small = window.matchMedia('(max-width: 700px)').matches;
      const SEASON = (window.CAFE_SEASON && window.CAFE_SEASON.id) || 'yilbasi';
      const WINTER = SEASON === 'yilbasi' || SEASON === 'kis';

      /* ---------- Ölçek: tabla 14 × 10 birim ---------- */
      const W = 14, DPT = 10;
      const LNG0 = 36.315, LAT0 = 41.298;
      const K = W / (0.19 * KX);                       // derece → birim
      const toXZ = (lat, lng) => [(lng - LNG0) * KX * K, (LAT0 - lat) * K];
      const HALF_W = W / 2, HALF_D = DPT / 2;
      const LAND_Y = 0.32;                             // kara yüzeyi
      const SEA_Y = 0.17;                              // deniz yüzeyi

      // Kara çokgeni: kıyı + güneydeki uzak köşeler, tablaya kırpılır (Sutherland–Hodgman)
      const shoreXZ = SHORE.map(([la, ln]) => toXZ(la, ln));
      let poly = shoreXZ.concat([[shoreXZ[shoreXZ.length - 1][0], 60], [shoreXZ[0][0], 60]]);
      const clipEdge = (pts, inside, cut) => {
        const out = [];
        for (let i = 0; i < pts.length; i++) {
          const a = pts[i], b = pts[(i + 1) % pts.length];
          const ia = inside(a), ib = inside(b);
          if (ia) out.push(a);
          if (ia !== ib) out.push(cut(a, b));
        }
        return out;
      };
      const lerpX = (a, b, x) => { const t = (x - a[0]) / (b[0] - a[0]); return [x, a[1] + (b[1] - a[1]) * t]; };
      const lerpZ = (a, b, z) => { const t = (z - a[1]) / (b[1] - a[1]); return [a[0] + (b[0] - a[0]) * t, z]; };
      poly = clipEdge(poly, (p) => p[0] >= -HALF_W, (a, b) => lerpX(a, b, -HALF_W));
      poly = clipEdge(poly, (p) => p[0] <= HALF_W, (a, b) => lerpX(a, b, HALF_W));
      poly = clipEdge(poly, (p) => p[1] >= -HALF_D, (a, b) => lerpZ(a, b, -HALF_D));
      poly = clipEdge(poly, (p) => p[1] <= HALF_D, (a, b) => lerpZ(a, b, HALF_D));

      const isLand = (x, z) => {
        let inside = false;
        for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
          const [xi, zi] = poly[i], [xj, zj] = poly[j];
          if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
        }
        return inside;
      };
      // Kıyıya en yakın nokta: uzaklık ve kıyının o noktadaki yönü
      const coastInfo = (x, z) => {
        let best = Infinity, ang = 0;
        for (let i = 0; i < shoreXZ.length - 1; i++) {
          const [ax, az] = shoreXZ[i], [bx, bz] = shoreXZ[i + 1];
          const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz;
          const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2));
          const px = ax + dx * t, pz = az + dz * t;
          const d = Math.hypot(x - px, z - pz);
          if (d < best) { best = d; ang = Math.atan2(dz, dx); }
        }
        return { d: best, ang };
      };
      // Kıyıya paralel, içeride bir çizgi (sahil yolu, kumsal)
      const offsetLine = (pts, off) => pts.map((p, i) => {
        const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
        const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1;
        return [p[0] - (dz / l) * off, p[1] + (dx / l) * off];
      });

      /* ---------- Çizici, sahne, ışık ---------- */
      const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
      renderer.setPixelRatio(Math.min(small ? 1.5 : 1.75, window.devicePixelRatio || 1));
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.05;
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      const canvas = renderer.domElement;
      canvas.className = 'm3-canvas';
      canvas.setAttribute('tabindex', '0');
      canvas.setAttribute('role', 'img');
      canvas.setAttribute('aria-label', 'Samsun kıyısının 3 boyutlu maketi ve üç şube. Ok tuşlarıyla döndür ve eğ, artı ve eksi ile yakınlaştır.');

      const scene = new THREE.Scene();
      const BG = 0x140d08;
      scene.background = new THREE.Color(BG);
      scene.fog = new THREE.Fog(BG, 22, 42);
      {
        // Gün batımı stüdyosu: yansımalar için ortam ışığı
        const env = new THREE.Scene();
        env.add(new THREE.Mesh(new THREE.BoxGeometry(10, 10, 10), new THREE.MeshBasicMaterial({ color: 0x2a1d16, side: THREE.BackSide })));
        const panel = (w, h, x, y, z, c) => {
          const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide }));
          m.position.set(x, y, z); m.lookAt(0, 0, 0); env.add(m);
        };
        panel(8, 2, 0, 4.5, 0, 0xffe2bf);
        panel(5, 3, -4.5, 1.2, 1, 0xffb36b);
        panel(4, 3, 4.5, 1, -2, 0x8fb3d9);
        const pm = new THREE.PMREMGenerator(renderer);
        scene.environment = pm.fromScene(env, 0.04).texture;
        pm.dispose();
      }
      scene.add(new THREE.HemisphereLight(0xffe2bd, 0x2a160b, 0.55));
      const sun = new THREE.DirectionalLight(0xffcf98, 2.4);
      sun.position.set(-9, 11, 5);
      sun.castShadow = true;
      sun.shadow.mapSize.set(small ? 1024 : 2048, small ? 1024 : 2048);
      Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 7, bottom: -7, near: 1, far: 40 });
      sun.shadow.bias = -0.0006;
      sun.shadow.normalBias = 0.02;
      scene.add(sun);
      const dusk = new THREE.DirectionalLight(0x8fb3ff, 0.25);
      dusk.position.set(8, 6, -6);
      scene.add(dusk);

      const std = (o) => new THREE.MeshStandardMaterial(Object.assign({ roughness: 0.8, metalness: 0 }, o));
      const gold = new THREE.MeshStandardMaterial({ color: 0xd9a45b, metalness: 0.85, roughness: 0.28 });
      const root = new THREE.Group();
      scene.add(root);

      /* ---------- Ahşap tabla ---------- */
      {
        const base = new THREE.Mesh(new THREE.BoxGeometry(W + 0.6, 0.5, DPT + 0.6), std({ color: 0x3b2414, roughness: 0.55 }));
        base.position.y = -0.25;
        base.receiveShadow = true;
        root.add(base);
        const trim = new THREE.Mesh(new THREE.BoxGeometry(W + 0.64, 0.04, DPT + 0.64), gold);
        trim.position.y = -0.04;
        root.add(trim);
        const floor = new THREE.Mesh(new THREE.BoxGeometry(W, 0.1, DPT), std({ color: 0x0f1d22 }));
        floor.position.y = 0.05;
        root.add(floor);
      }

      /* ---------- Deniz: hafif dalgalanan yüzey ---------- */
      const seaGeo = new THREE.PlaneGeometry(W, DPT, small ? 70 : 110, small ? 50 : 80);
      seaGeo.rotateX(-Math.PI / 2);
      const seaBase = Float32Array.from(seaGeo.attributes.position.array);
      const sea = new THREE.Mesh(seaGeo, new THREE.MeshPhysicalMaterial({
        color: 0x1f4650, roughness: 0.42, metalness: 0.05, clearcoat: 0.25, clearcoatRoughness: 0.5, envMapIntensity: 0.25, transparent: true, opacity: 0.95
      }));
      sea.position.y = SEA_Y;
      sea.receiveShadow = true;
      root.add(sea);
      function waves(t) {
        const p = seaGeo.attributes.position.array;
        for (let i = 0; i < p.length; i += 3) {
          const x = seaBase[i], z = seaBase[i + 2];
          p[i + 1] = Math.sin(x * 1.7 + t * 1.1) * 0.018 + Math.sin(z * 2.3 - t * 0.8) * 0.014 + Math.sin((x + z) * 4.1 + t * 1.7) * 0.006;
        }
        seaGeo.attributes.position.needsUpdate = true;
        seaGeo.computeVertexNormals();
      }
      waves(0);

      /* ---------- Kara: kıyı biçiminde yükseltilmiş levha ---------- */
      {
        const shape = new THREE.Shape(poly.map(([x, z]) => new THREE.Vector2(x, -z)));
        const geo = new THREE.ExtrudeGeometry(shape, { depth: LAND_Y - 0.1, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.03, bevelSegments: 2, curveSegments: 4 });
        geo.rotateX(-Math.PI / 2);
        geo.translate(0, 0.08, 0);             // üst yüz (eğim dahil) tam LAND_Y'de
        const land = new THREE.Mesh(geo, [std({ color: 0x2e2015, roughness: 0.92 }), std({ color: 0x6b4a2c, roughness: 0.85 })]);
        land.receiveShadow = true;
        land.castShadow = true;
        root.add(land);
      }

      // Kıyıya paralel düz şerit (kumsal, sahil yolu)
      function ribbon(pts, w, y, mat) {
        const pos = [], idx = [];
        pts.forEach((p, i) => {
          const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
          const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1;
          const nx = -dz / l * w / 2, nz = dx / l * w / 2;
          pos.push(p[0] + nx, y, p[1] + nz, p[0] - nx, y, p[1] - nz);
          if (i) { const k = i * 2; idx.push(k - 2, k - 1, k, k - 1, k + 1, k); }
        });
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        g.setIndex(idx);
        g.computeVertexNormals();
        const m = new THREE.Mesh(g, mat);
        m.receiveShadow = true;
        root.add(m);
        return m;
      }
      const clipToBoard = (pts) => pts.filter(([x, z]) => Math.abs(x) <= HALF_W - 0.05 && Math.abs(z) <= HALF_D - 0.05);
      const densify = (pts, step) => {
        const out = [];
        for (let i = 0; i < pts.length - 1; i++) {
          const [ax, az] = pts[i], [bx, bz] = pts[i + 1];
          const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / step));
          for (let k = 0; k < n; k++) out.push([ax + (bx - ax) * k / n, az + (bz - az) * k / n]);
        }
        out.push(pts[pts.length - 1]);
        return out;
      };
      const shoreDense = densify(shoreXZ, 0.25);
      const sandMat = std({ color: 0xc9a77a, roughness: 0.95, side: THREE.DoubleSide });
      const roadMat = std({ color: 0xc98a3e, roughness: 0.5, metalness: 0.2, emissive: 0x3a2008, side: THREE.DoubleSide });
      const sandLine = clipToBoard(offsetLine(shoreDense, 0.1));
      ribbon(sandLine, 0.14, LAND_Y + 0.004, sandMat);
      const roadLine = clipToBoard(offsetLine(shoreDense, 0.32));
      ribbon(roadLine, 0.07, LAND_Y + 0.006, roadMat);
      ribbon(clipToBoard(offsetLine(shoreDense, 1.5)), 0.05, LAND_Y + 0.006, std({ color: 0x9a6a32, roughness: 0.6, emissive: 0x241205, side: THREE.DoubleSide }));

      /* ---------- Şubelerin yerleri ---------- */
      const sites = D.BRANCHES.map((b) => {
        const [x, z] = toXZ(b.lat, b.lng);
        const { ang } = coastInfo(x, z);
        return { b, x, z, ang };
      });
      const nearSite = (x, z, r) => sites.some((s) => Math.hypot(s.x - x, s.z - z) < r);
      const [tx, tz] = (() => { const s = sites.find((q) => q.b.id === 'saathane') || sites[0]; return [s.x + 0.35, s.z + 0.05]; })(); // saat kulesi
      const parkCenter = (() => { const s = sites.find((q) => q.b.id === 'dogupark'); return s ? [s.x + 0.15, s.z - 0.05] : null; })();

      /* ---------- Şehir: yüzlerce küçük bina (tek çizim çağrısı) ---------- */
      {
        const rand = rng(7);
        const winTex = (() => {
          const c = document.createElement('canvas'); c.width = 64; c.height = 64;
          const g = c.getContext('2d');
          g.fillStyle = '#000'; g.fillRect(0, 0, 64, 64);
          for (let y = 6; y < 60; y += 12) for (let x = 6; x < 60; x += 14) {
            const on = Math.random() < 0.55;
            g.fillStyle = on ? '#ffc979' : '#1a1008';
            g.fillRect(x, y, 7, 6);
          }
          const t = new THREE.CanvasTexture(c);
          t.colorSpace = THREE.SRGBColorSpace;
          return t;
        })();
        const palette = [0xe9dcc6, 0xd8c09a, 0xc79a6b, 0xb5643c, 0x8e4a2e, 0xa39584, 0xefe6d6].map((c) => new THREE.Color(c));
        const spots = [];
        const roofs = [];
        for (let x = -HALF_W + 0.2; x < HALF_W - 0.2; x += 0.21) {
          for (let z = -HALF_D + 0.2; z < HALF_D - 0.2; z += 0.21) {
            const jx = x + (rand() - 0.5) * 0.08, jz = z + (rand() - 0.5) * 0.08;
            if (!isLand(jx, jz)) continue;
            const { d, ang } = coastInfo(jx, jz);
            if (d < 0.45 || d > 3.6) continue;
            if (Math.abs(d - 1.5) < 0.12) continue;                  // iç yol
            if (nearSite(jx, jz, 0.42) || Math.hypot(jx - tx, jz - tz) < 0.25) continue;
            if (parkCenter && Math.hypot(jx - parkCenter[0], jz - parkCenter[1]) < 0.85) continue;
            const core = sites.reduce((m, s) => Math.min(m, Math.hypot(s.x - jx, s.z - jz)), 9);
            const density = Math.exp(-(d - 0.45) / 1.6) * (0.55 + 0.45 * Math.exp(-core / 2.2));
            if (rand() > density * 1.15) continue;
            spots.push({ x: jx, z: jz, ang, d, density });
          }
        }
        const geo = new THREE.BoxGeometry(1, 1, 1);
        geo.translate(0, 0.5, 0);
        const mat = std({ color: 0xffffff, roughness: 0.75, emissive: 0xffb45a, emissiveMap: winTex, emissiveIntensity: 0.55 });
        const inst = new THREE.InstancedMesh(geo, mat, spots.length);
        const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), ps = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
        spots.forEach((s, i) => {
          const w = 0.09 + rand() * 0.08, dd = 0.09 + rand() * 0.08;
          const h = 0.06 + Math.pow(rand(), 2) * 0.42 * (0.4 + s.density) + (s.d < 1 ? 0.05 : 0);
          const ra = -s.ang + (rand() < 0.15 ? 0.3 : 0);
          q.setFromAxisAngle(up, ra);
          ps.set(s.x, LAND_Y, s.z);
          sc.set(w, h, dd);
          m4.compose(ps, q, sc);
          inst.setMatrixAt(i, m4);
          inst.setColorAt(i, palette[Math.floor(rand() * palette.length)]);
          roofs.push([s.x, s.z, w, h, dd, ra]);
        });
        inst.castShadow = true;
        inst.receiveShadow = true;
        root.add(inst);
        // Kışın çatılarda ince kar örtüsü
        if (WINTER) {
          const sg = new THREE.BoxGeometry(1, 1, 1);
          sg.translate(0, 0.5, 0);
          const cover = new THREE.InstancedMesh(sg, std({ color: 0xf5f8fb, roughness: 0.85 }), roofs.length);
          roofs.forEach(([x, z, w, h, d, a], i) => {
            q.setFromAxisAngle(up, a); ps.set(x, LAND_Y + h, z); sc.set(w * 1.07, 0.014, d * 1.07);
            m4.compose(ps, q, sc); cover.setMatrixAt(i, m4);
          });
          cover.receiveShadow = true;
          root.add(cover);
        }
      }

      /* ---------- Ağaçlar: Doğupark, sahil boyu ve güneydeki tepeler ---------- */
      {
        const rand = rng(11);
        const spots = [];
        if (parkCenter) {
          for (let i = 0; i < 70; i++) {
            const a = rand() * Math.PI * 2, r = Math.sqrt(rand()) * 0.8;
            const x = parkCenter[0] + Math.cos(a) * r, z = parkCenter[1] + Math.sin(a) * r * 0.75;
            if (isLand(x, z) && coastInfo(x, z).d > 0.18 && !nearSite(x, z, 0.3)) spots.push([x, z, 0.8 + rand() * 0.5]);
          }
        }
        roadLine.forEach((p, i) => { if (i % 2 === 0 && !nearSite(p[0], p[1], 0.35)) spots.push([p[0] + 0.0, p[1] + 0.07, 0.55]); });
        for (let i = 0; i < 260; i++) {
          const x = (rand() - 0.5) * W, z = (rand() - 0.5) * DPT;
          if (!isLand(x, z)) continue;
          const d = coastInfo(x, z).d;
          if (d > 3.8 || (d > 2.6 && rand() < 0.5)) spots.push([x, z, 0.9 + rand() * 0.9]);
        }
        const geo = new THREE.IcosahedronGeometry(0.06, 0);
        geo.translate(0, 0.07, 0);
        const inst = new THREE.InstancedMesh(geo, std({ color: 0xffffff, roughness: 0.9, flatShading: true }), spots.length);
        const TREES = {
          yilbasi: [0x3f4a22, 0x2f3d1c, 0xe9eef1, 0x4f5a2a], kis: [0x3f4a22, 0xe9eef1, 0x2f3d1c, 0xdfe6e8],
          ilkbahar: [0x5d6a31, 0xf3b6c8, 0x6b7a35, 0xf7cdd9], yaz: [0x4f6a22, 0x5d7a2a, 0x3f5a1e, 0x6b8a30],
          sonbahar: [0xc8742a, 0xa8401f, 0xd9a03a, 0x6b6a2e]
        };
        const greens = (TREES[SEASON] || TREES.yaz).map((c) => new THREE.Color(c));
        const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), ps = new THREE.Vector3();
        spots.forEach(([x, z, s], i) => {
          ps.set(x, LAND_Y, z); sc.set(s, s * (0.9 + rand() * 0.5), s);
          m4.compose(ps, q, sc);
          inst.setMatrixAt(i, m4);
          inst.setColorAt(i, greens[i % greens.length]);
        });
        inst.castShadow = true;
        root.add(inst);
      }

      /* ---------- Liman mendireği ve tekneler ---------- */
      const boats = [];
      {
        const [ax, az] = toXZ(41.295, 36.339), [bx, bz] = toXZ(41.3015, 36.347);
        const len = Math.hypot(bx - ax, bz - az);
        const pier = new THREE.Mesh(new THREE.BoxGeometry(len, 0.12, 0.1), std({ color: 0x8c7b68, roughness: 0.9 }));
        pier.position.set((ax + bx) / 2, SEA_Y + 0.04, (az + bz) / 2);
        pier.rotation.y = -Math.atan2(bz - az, bx - ax);
        pier.castShadow = pier.receiveShadow = true;
        root.add(pier);
        const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.22, 10), std({ color: 0xc0392b, emissive: 0x551510 }));
        lamp.position.set(bx, SEA_Y + 0.15, bz);
        root.add(lamp);
        const hullMat = std({ color: 0xf2ece2, roughness: 0.5 }), cabMat = std({ color: 0xb5643c, roughness: 0.6 });
        [[toXZ(41.309, 36.360), 0.6], [toXZ(41.322, 36.336), 2.2], [toXZ(41.286, 36.380), 1.2]].forEach(([[x, z], r], i) => {
          const g = new THREE.Group();
          const hull = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.06, 0.1), hullMat);
          const cab = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.06, 0.08), cabMat);
          cab.position.set(-0.04, 0.06, 0);
          hull.castShadow = cab.castShadow = true;
          g.add(hull, cab);
          g.position.set(x, SEA_Y + 0.03, z);
          g.rotation.y = r;
          root.add(g);
          boats.push({ g, x, z, r, ph: i * 1.7 });
        });
      }

      /* ---------- Saathane'nin saat kulesi ---------- */
      {
        const g = new THREE.Group();
        const stone = std({ color: 0xe8dcc8, roughness: 0.7 });
        const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.62, 0.1), stone);
        shaft.position.y = 0.31;
        const top = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.14, 4), gold);
        top.position.y = 0.69; top.rotation.y = Math.PI / 4;
        const face = new THREE.Mesh(new THREE.CircleGeometry(0.035, 20), std({ color: 0xfff6e0, emissive: 0xffd9a0, emissiveIntensity: 0.6 }));
        face.position.set(0, 0.52, 0.051);
        g.add(shaft, top, face);
        g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
        g.position.set(tx, LAND_Y, tz);
        root.add(g);
      }

      /* ---------- Mevsim süsleri ---------- */
      let snow = null, snowBase = null;
      /* ---------- Kafenin içi: tezgâh, espresso makinesi, vitrin, masalar ---------- */
      const canvasTex = (w, h, draw) => {
        const c = document.createElement('canvas'); c.width = w; c.height = h;
        draw(c.getContext('2d'), w, h);
        const t = new THREE.CanvasTexture(c);
        t.colorSpace = THREE.SRGBColorSpace;
        t.anisotropy = 4;
        return t;
      };
      const floorTex = canvasTex(256, 256, (g) => {
        const tones = ['#6b4026', '#5d361f', '#77492b', '#633b22'];
        for (let i = 0; i < 16; i++) {
          g.fillStyle = tones[i % 4]; g.fillRect(0, i * 16, 256, 16);
          g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, i * 16 + 15, 256, 1);
          const cut = (i * 97) % 256; g.fillRect(cut, i * 16, 1, 16);
        }
      });
      const wallTex = canvasTex(64, 128, (g) => {
        g.fillStyle = '#ecdcc3'; g.fillRect(0, 0, 64, 128);
        g.fillStyle = '#5a3520'; g.fillRect(0, 80, 64, 48);
        g.fillStyle = '#d9a45b'; g.fillRect(0, 78, 64, 3);
        g.fillStyle = 'rgba(0,0,0,.18)'; for (let x = 0; x < 64; x += 16) g.fillRect(x, 84, 1, 44);
      });
      const boardTex = canvasTex(512, 224, (g, w, h) => {
        g.fillStyle = '#1b120c'; g.fillRect(0, 0, w, h);
        g.strokeStyle = '#d9a45b'; g.lineWidth = 8; g.strokeRect(6, 6, w - 12, h - 12);
        g.fillStyle = '#E6B673'; g.textAlign = 'center';
        g.font = 'italic 600 62px Fraunces, Georgia, serif'; g.fillText('Noisette', w / 2, 72);
        g.font = '600 24px "DM Sans", Arial, sans-serif'; g.fillStyle = '#F6EEE4';
        const items = [D.MENU.find((m) => m.id === 'cafe-noisette')].concat(D.MENU.filter((m) => m.season).slice(0, 2)).filter(Boolean);
        items.forEach((m, i) => {
          const y = 122 + i * 34;
          g.textAlign = 'left'; g.fillText(m.name, 44, y);
          g.textAlign = 'right'; g.fillText(`${m.price} ₺`, w - 44, y);
        });
      });
      const signTex = canvasTex(256, 64, (g, w, h) => {
        g.fillStyle = '#1A0E06'; g.fillRect(0, 0, w, h);
        g.strokeStyle = '#d9a45b'; g.lineWidth = 4; g.strokeRect(3, 3, w - 6, h - 6);
        g.fillStyle = '#E6B673'; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.font = 'italic 600 40px Fraunces, Georgia, serif'; g.fillText('Noisette', w / 2, h / 2 + 2);
      });
      const IM = {
        wall: std({ map: wallTex, side: THREE.BackSide, roughness: 0.85 }),
        ceil: std({ color: 0xe6d6bd, side: THREE.BackSide, roughness: 0.9 }),
        floor: std({ map: floorTex, side: THREE.BackSide, roughness: 0.6 }),
        wood: std({ color: 0x4a2a17, roughness: 0.6 }),
        marble: std({ color: 0xf1ebe2, roughness: 0.25 }),
        chrome: new THREE.MeshStandardMaterial({ color: 0xdedede, metalness: 1, roughness: 0.16 }),
        black: std({ color: 0x1a1512, roughness: 0.4 }),
        porcelain: std({ color: 0xfbf7f0, roughness: 0.3 }),
        glass: new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.16, roughness: 0.05, metalness: 0.2, depthWrite: false }),
        bulb: new THREE.MeshStandardMaterial({ color: 0xfff1d6, emissive: 0xffc77a, emissiveIntensity: 2.4 }),
        window: new THREE.MeshStandardMaterial({ color: 0x0c1824, emissive: 0x2f5878, emissiveIntensity: 0.9, roughness: 0.2 }),
        board: new THREE.MeshBasicMaterial({ map: boardTex }),
        plant: std({ color: 0x4f6a2a, roughness: 0.8, flatShading: true }),
        pot: std({ color: 0xb5643c, roughness: 0.7 }),
        cake: std({ color: 0xf3e3c3, roughness: 0.6 }),
        cakeTop: std({ color: 0x7a1f2b, roughness: 0.4 }),
        pastry: std({ color: 0xd08a3c, roughness: 0.55 }),
        mac: [0xf3a6b8, 0xb9d68a, 0xc8b2e6, 0xf6d28a].map((c) => std({ color: c, roughness: 0.6 })),
        tree: std({ color: 0x1f4d2b, roughness: 0.8, flatShading: true })
      };
      const LIGHT_COLORS = [0xffcf6b, 0xff6f5e, 0x9be7a2, 0x9fd3ff].map((c) => new THREE.MeshBasicMaterial({ color: c }));
      const box3 = (w, h, d, mat, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); return m; };
      const cyl = (rt, rb, h, mat, x, y, z, seg) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg || 16), mat); m.position.set(x, y, z); return m; };

      function xmasTree(scale, lights) {
        const t = new THREE.Group();
        [[0.5, 0.42, 0.22], [0.38, 0.34, 0.48], [0.26, 0.28, 0.72]].forEach(([r, h, y]) => {
          const c = new THREE.Mesh(new THREE.ConeGeometry(r, h, 9), IM.tree); c.position.y = y; t.add(c);
        });
        const trunk = cyl(0.06, 0.08, 0.14, IM.wood, 0, 0.07, 0); t.add(trunk);
        const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.08), new THREE.MeshStandardMaterial({ color: 0xffd36b, emissive: 0xffb02e, emissiveIntensity: 1.6, metalness: 0.4, roughness: 0.3 }));
        star.position.y = 0.9; t.add(star);
        const sg = new THREE.SphereGeometry(0.035, 8, 6);
        for (let i = 0; i < lights; i++) {
          const a = i * 2.39, y = 0.12 + (i / lights) * 0.66, r = 0.46 * (1 - (y - 0.06) / 0.86) + 0.03;
          const b = new THREE.Mesh(sg, LIGHT_COLORS[i % 4]);
          b.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
          t.add(b);
        }
        t.scale.setScalar(scale);
        return t;
      }

      function buildInterior(g) {
        const room = new THREE.Group();
        // Oda: içten görünen kutu (dışarıdan bakınca ön duvar görünmez, içi açılır)
        const shell = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.19, 0.22), [IM.wall, IM.wall, IM.ceil, IM.floor, IM.wall, IM.wall]);
        shell.position.y = 0.096;
        shell.castShadow = true; shell.receiveShadow = true;
        room.add(shell);
        // Tezgâh + mermer üst
        room.add(box3(0.2, 0.05, 0.035, IM.wood, 0.01, 0.026, 0.082), box3(0.212, 0.005, 0.043, IM.marble, 0.01, 0.0535, 0.08));
        // Espresso makinesi
        const em = new THREE.Group();
        em.add(box3(0.05, 0.03, 0.026, IM.chrome, 0, 0.015, 0), box3(0.052, 0.002, 0.028, IM.black, 0, 0.031, 0));
        [-0.012, 0.012].forEach((x) => { em.add(cyl(0.004, 0.004, 0.007, IM.black, x, 0.008, -0.015)); em.add(cyl(0.0035, 0.0028, 0.005, IM.porcelain, x, -0.0005 + 0.0025, -0.016)); });
        [-0.014, 0, 0.014].forEach((x) => em.add(cyl(0.0035, 0.003, 0.0045, IM.porcelain, x, 0.0345, 0.004)));
        em.add(cyl(0.0012, 0.0012, 0.012, IM.chrome, 0.022, 0.03, -0.01));
        em.position.set(-0.045, 0.056, 0.084);
        room.add(em);
        // Tatlı vitrini
        const vit = new THREE.Group();
        vit.add(box3(0.075, 0.004, 0.036, IM.wood, 0, 0.002, 0), box3(0.075, 0.034, 0.036, IM.glass, 0, 0.021, 0), box3(0.071, 0.002, 0.032, IM.marble, 0, 0.019, 0));
        const cake = new THREE.Group();
        cake.add(new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.008, 18, 1, false, 0, 1.3), IM.cake));
        const top = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.0018, 18, 1, false, 0, 1.3), IM.cakeTop); top.position.y = 0.0048; cake.add(top);
        cake.position.set(-0.022, 0.0085, 0); vit.add(cake);
        const cr = new THREE.Mesh(new THREE.TorusGeometry(0.007, 0.0035, 6, 12, Math.PI * 1.1), IM.pastry);
        cr.rotation.x = -Math.PI / 2; cr.position.set(0.006, 0.0075, 0.002); vit.add(cr);
        IM.mac.forEach((m, i) => { const mc = cyl(0.0042, 0.0042, 0.0032, m, 0.022 + (i % 2) * 0.01, 0.0058 + 0.0175 * 0, -0.008 + Math.floor(i / 2) * 0.012); vit.add(mc); });
        IM.mac.forEach((m, i) => vit.add(cyl(0.0042, 0.0042, 0.0032, m, -0.024 + i * 0.012, 0.0215, 0)));
        vit.position.set(0.066, 0.056, 0.08);
        room.add(vit);
        // Arka duvarda raf ve kavanozlar
        room.add(box3(0.2, 0.004, 0.016, IM.wood, 0.01, 0.112, 0.101));
        for (let i = 0; i < 8; i++) room.add(cyl(0.0055, 0.0055, 0.014, i % 3 ? IM.pot : IM.porcelain, -0.075 + i * 0.022, 0.121, 0.102, 10));
        // Menü panosu
        const board = new THREE.Mesh(new THREE.PlaneGeometry(0.13, 0.057), IM.board);
        board.position.set(0.01, 0.152, 0.1088); board.rotation.y = Math.PI;
        room.add(board);
        // Sarkıt lambalar
        [-0.105, 0.12].forEach((x) => {
          room.add(cyl(0.0007, 0.0007, 0.045, IM.black, x, 0.168, 0.055, 6));
          const shade = new THREE.Mesh(new THREE.ConeGeometry(0.013, 0.012, 16, 1, true), gold);
          shade.position.set(x, 0.143, 0.055); room.add(shade);
          const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.0055, 12, 8), IM.bulb); bulb.position.set(x, 0.136, 0.055); room.add(bulb);
        });
        // Masalar ve sandalyeler
        [[-0.095, -0.03], [0.095, -0.035]].forEach(([x, z]) => {
          room.add(cyl(0.022, 0.022, 0.003, IM.marble, x, 0.043, z, 24), cyl(0.0018, 0.0018, 0.04, gold, x, 0.022, z, 8), cyl(0.01, 0.012, 0.002, gold, x, 0.001, z, 16));
          room.add(cyl(0.0042, 0.0035, 0.0055, IM.porcelain, x + 0.006, 0.0472, z), cyl(0.0075, 0.0075, 0.001, IM.porcelain, x + 0.006, 0.0448, z));
          [-1, 1].forEach((k) => {
            const ch = new THREE.Group();
            ch.add(box3(0.017, 0.003, 0.017, IM.wood, 0, 0.026, 0), box3(0.017, 0.022, 0.003, IM.wood, 0, 0.038, 0.008));
            [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => ch.add(box3(0.002, 0.025, 0.002, IM.wood, a * 0.007, 0.0125, b * 0.007)));
            ch.position.set(x + k * 0.03, 0, z); ch.rotation.y = k > 0 ? -Math.PI / 2 : Math.PI / 2;
            room.add(ch);
          });
        });
        // Bitki ve pencereler
        room.add(cyl(0.01, 0.008, 0.016, IM.pot, -0.142, 0.008, 0.088));
        const leaves = new THREE.Mesh(new THREE.IcosahedronGeometry(0.019, 0), IM.plant); leaves.position.set(-0.142, 0.032, 0.088); leaves.scale.y = 1.3; room.add(leaves);
        [[0.1595, -Math.PI / 2], [-0.1595, Math.PI / 2]].forEach(([x, r]) => {
          const w = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.06), IM.window); w.position.set(x, 0.112, -0.03); w.rotation.y = r; room.add(w);
          const sill = box3(0.006, 0.003, 0.104, IM.wood, x - Math.sign(x) * 0.002, 0.081, -0.03); room.add(sill);
        });
        // Yılbaşı: köşede ışıklı ağaç ve duvar boyunca ışık zinciri
        if (SEASON === 'yilbasi') {
          const t = xmasTree(0.075, 18); t.position.set(0.138, 0, 0.082); room.add(t);
          for (let i = 0; i < 15; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.0022, 6, 4), LIGHT_COLORS[i % 4]); b.position.set(-0.14 + i * 0.02, 0.18 - Math.abs(Math.sin(i * 1.1)) * 0.006, 0.108); room.add(b); }
        } else if (SEASON === 'sonbahar') {
          for (let i = 0; i < 3; i++) room.add(new THREE.Mesh(new THREE.SphereGeometry(0.006 + i * 0.001, 10, 8), std({ color: 0xd9822b, roughness: 0.6 })).translateX(-0.12 + i * 0.012).translateY(0.007).translateZ(0.1));
        }
        const light = new THREE.PointLight(0xffc98a, 0, 0.7, 2);
        light.position.set(0.01, 0.15, 0.02);
        room.add(light);
        g.add(room);
        return { room, light };
      }
      if (SEASON === 'yilbasi') {
        // Saathane meydanında ışıklı yılbaşı ağacı
        let [ax, az] = [tx, tz + 0.24];
        if (!isLand(ax, az) || coastInfo(ax, az).d < 0.25) [ax, az] = [tx - 0.24, tz + 0.1];
        const t = xmasTree(0.42, 26);
        t.position.set(ax, LAND_Y, az);
        t.traverse((o) => { if (o.isMesh) o.castShadow = true; });
        root.add(t);
      }
      if (SEASON === 'yaz') {
        // Kumsalda renkli şemsiyeler
        const pts = sandLine.filter((p, i) => i % 2 === 0 && !nearSite(p[0], p[1], 0.3));
        const cone = new THREE.ConeGeometry(0.05, 0.03, 10); cone.translate(0, 0.085, 0);
        const pole = new THREE.CylinderGeometry(0.003, 0.003, 0.085, 5); pole.translate(0, 0.0425, 0);
        const um = new THREE.InstancedMesh(cone, std({ color: 0xffffff, roughness: 0.6 }), pts.length);
        const pl = new THREE.InstancedMesh(pole, std({ color: 0xf2ece2 }), pts.length);
        const cols = [0xe85d4a, 0xf2ece2, 0x3a8fb7, 0xf3c14b].map((c) => new THREE.Color(c));
        const m4 = new THREE.Matrix4();
        pts.forEach(([x, z], i) => { m4.makeTranslation(x, LAND_Y, z); um.setMatrixAt(i, m4); pl.setMatrixAt(i, m4); um.setColorAt(i, cols[i % 4]); });
        um.castShadow = pl.castShadow = true;
        root.add(um, pl);
      }
      if (WINTER) {
        // Maketin üstünde yavaşça yağan kar
        const N = small ? 380 : 760;
        const pos = new Float32Array(N * 3);
        const r = rng(23);
        for (let i = 0; i < N; i++) { pos[i * 3] = (r() - 0.5) * W; pos[i * 3 + 1] = LAND_Y + r() * 4; pos[i * 3 + 2] = (r() - 0.5) * DPT; }
        snowBase = Float32Array.from(pos);
        const sg = new THREE.BufferGeometry();
        sg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
        const dotTex = canvasTex(32, 32, (g) => { const gr = g.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 32, 32); });
        snow = new THREE.Points(sg, new THREE.PointsMaterial({ size: 0.06, map: dotTex, transparent: true, opacity: 0.85, depthWrite: false, color: 0xffffff }));
        root.add(snow);
      }

      /* ---------- Şube kafeleri ve iğneler ---------- */
      const headTex = (() => {
        const c = document.createElement('canvas'); c.width = c.height = 128;
        const g = c.getContext('2d');
        g.beginPath(); g.arc(64, 64, 58, 0, Math.PI * 2); g.fillStyle = '#1A0E06'; g.fill();
        g.lineWidth = 8; g.strokeStyle = '#E6B673'; g.stroke();
        const n = document.querySelector('.logo-mark .logo-n');
        if (n && window.Path2D) {
          g.save(); g.translate(64 - 58 * 0.95, 64 - 58 * 0.95); g.scale(116 * 0.95 / 64, 116 * 0.95 / 64);
          g.fillStyle = '#E6B673'; g.fill(new Path2D(n.getAttribute('d')));
          g.restore();
        } else {
          g.fillStyle = '#E6B673'; g.font = '700 72px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('N', 64, 68);
        }
        const t = new THREE.CanvasTexture(c);
        t.colorSpace = THREE.SRGBColorSpace;
        return t;
      })();
      const awningTex = (() => {
        const c = document.createElement('canvas'); c.width = 64; c.height = 8;
        const g = c.getContext('2d');
        for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#f3ead9' : '#d9a45b'; g.fillRect(i * 8, 0, 8, 8); }
        const t = new THREE.CanvasTexture(c);
        t.colorSpace = THREE.SRGBColorSpace;
        return t;
      })();
      const pinProfile = [];
      for (let i = 0; i <= 16; i++) { const t = i / 16; pinProfile.push(new THREE.Vector2(Math.sin(t * Math.PI) * 0.09 * (0.4 + t * 0.6), t * 0.34)); }
      const pinGeo = new THREE.LatheGeometry(pinProfile, 24);
      const ringMat = new THREE.MeshBasicMaterial({ color: 0xE6B673, transparent: true, opacity: 0.6, side: THREE.DoubleSide, depthWrite: false });

      sites.forEach((s, i) => {
        const g = new THREE.Group();
        g.position.set(s.x, LAND_Y, s.z);
        g.rotation.y = -s.ang;                    // ön cephe denize bakar
        // Kafe binası
        const walls = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.2, 0.24), std({ color: 0xf3ead9, roughness: 0.6 }));
        walls.castShadow = false;
        walls.position.y = 0.1;
        const roofShape = new THREE.Shape([new THREE.Vector2(-0.2, 0), new THREE.Vector2(0.2, 0), new THREE.Vector2(0, 0.12)]);
        const roofGeo = new THREE.ExtrudeGeometry(roofShape, { depth: 0.3, bevelEnabled: false });
        roofGeo.translate(0, 0, -0.15);
        roofGeo.rotateY(Math.PI / 2);
        const roof = new THREE.Mesh(roofGeo, std({ color: 0x4a2a17, roughness: 0.7 }));
        roof.position.y = 0.2;
        roof.scale.set(0.95, 1, 0.95);
        const glow = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.09), std({ color: 0x3a2412, emissive: 0xffc06a, emissiveIntensity: 1.3 }));
        glow.position.set(0, 0.09, -0.121); glow.rotation.y = Math.PI;
        const awn = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.012, 0.09), std({ map: awningTex, roughness: 0.7 }));
        awn.position.set(0, 0.16, -0.16); awn.rotation.x = -0.35;
        const sign = new THREE.Mesh(new THREE.PlaneGeometry(0.15, 0.0375), new THREE.MeshBasicMaterial({ map: signTex }));
        sign.position.set(0, 0.215, -0.123); sign.rotation.y = Math.PI;
        g.add(walls, roof, glow, awn, sign);
        const extras = [];
        if (SEASON === 'yilbasi') {
          // Ön cephede ışık zinciri
          for (let k = 0; k < 12; k++) {
            const b = new THREE.Mesh(new THREE.SphereGeometry(0.008, 6, 4), LIGHT_COLORS[k % 4]);
            b.position.set(-0.165 + k * 0.03, 0.196 - Math.abs(Math.sin(k * 0.9)) * 0.01, -0.125);
            g.add(b); extras.push(b);
          }
        }
        // Masa ve şemsiyeler
        for (let k = -1; k <= 1; k += 2) {
          const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.09, 6), gold);
          pole.position.set(k * 0.1, 0.045, -0.27);
          const um = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.03, 10), std({ color: 0xE6B673, roughness: 0.6 }));
          um.position.set(k * 0.1, 0.1, -0.27);
          g.add(pole, um);
          extras.push(pole, um);
        }
        g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
        walls.castShadow = false;   // içerideki oda kendi gölgesini verir
        const inner = buildInterior(g);
        root.add(g);
        g.updateMatrixWorld(true);
        Object.assign(s, { group: g, shell: [walls, roof, glow, awn, sign], roof, extras, light: inner.light });

        // Altın iğne (ters damla) + N monogramlı baş
        const pin = new THREE.Group();
        const body = new THREE.Mesh(pinGeo, gold);
        body.rotation.x = Math.PI;               // sivri ucu aşağı
        body.position.y = 0.34;
        body.castShadow = true;
        const head = new THREE.Sprite(new THREE.SpriteMaterial({ map: headTex, depthTest: true }));
        head.scale.set(0.24, 0.24, 1);
        head.position.y = 0.5;
        pin.add(body, head);
        pin.position.set(s.x, LAND_Y + 0.45, s.z);
        root.add(pin);
        // En yakın şube halkası
        const ring = new THREE.Mesh(new THREE.RingGeometry(0.28, 0.33, 48), ringMat.clone());
        ring.rotation.x = -Math.PI / 2;
        ring.position.set(s.x, LAND_Y + 0.01, s.z);
        ring.visible = false;
        root.add(ring);
        Object.assign(s, { pin, ring, i, hot: 0 });
      });

      /* ---------- Kullanıcı / örnek konum ---------- */
      const origin = new THREE.Group();
      {
        const dot = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.03, 24), std({ color: 0x4C9BFF, emissive: 0x1d5fd1, emissiveIntensity: 0.8 }));
        const halo = new THREE.Mesh(new THREE.RingGeometry(0.08, 0.16, 32), new THREE.MeshBasicMaterial({ color: 0x4C9BFF, transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false }));
        halo.rotation.x = -Math.PI / 2; halo.position.y = 0.002;
        origin.add(dot, halo);
        origin.visible = false;
        root.add(origin);
      }

      /* ---------- HTML katmanı: şube düğmeleri, semt adları, kontroller ---------- */
      box.innerHTML = '';
      box.classList.remove('is-loading');
      box.classList.add('is-ready', 'is-3d');
      box.appendChild(canvas);
      const overlay = document.createElement('div');
      overlay.className = 'm3-overlay';
      overlay.innerHTML = LABELS.map((l) => `<span class="m3-label ${l.cls === 'smap-sea' ? 'm3-label--sea' : ''}" aria-hidden="true">${esc(l.text)}</span>`).join('') +
        '<span class="m3-label m3-label--origin" aria-hidden="true"></span>' +
        sites.map((s) => `<button type="button" class="m3-chip" data-id="${esc(s.b.id)}" aria-controls="smap-card" aria-expanded="false" aria-label="${esc(pinLabel(s.b, false))}"><span class="m3-chip-dot" aria-hidden="true"></span>${esc(s.b.name.replace(/ Şubesi$/, ''))}</button>`).join('');
      box.appendChild(overlay);
      const labelEls = [...overlay.querySelectorAll('.m3-label')];
      const originLabel = overlay.querySelector('.m3-label--origin');
      const labelPos = LABELS.map((l) => { const [x, z] = toXZ(l.lat, l.lng); return new THREE.Vector3(x, l.cls === 'smap-sea' ? SEA_Y + 0.05 : LAND_Y + 0.05, z); });
      sites.forEach((s) => { s.chip = overlay.querySelector(`.m3-chip[data-id="${s.b.id}"]`); ui.pins.set(s.b.id, s.chip); });
      overlay.addEventListener('click', (e) => { const btn = e.target.closest('.m3-chip'); if (btn) m3.enter(btn.dataset.id, true); });

      const icons = {
        plus: '<path d="M12 5v14M5 12h14"/>',
        minus: '<path d="M5 12h14"/>',
        left: '<path d="M4 12a8 8 0 1 0 2.3-5.6"/><path d="M4 4v4.5h4.5"/>',
        right: '<path d="M20 12a8 8 0 1 1-2.3-5.6"/><path d="M20 4v4.5h-4.5"/>',
        home: '<path d="M4 11 12 4l8 7"/><path d="M6.5 9.5V20h11V9.5"/>'
      };
      const ctrl = document.createElement('div');
      ctrl.className = 'm3-ctrl';
      ctrl.setAttribute('role', 'group');
      ctrl.setAttribute('aria-label', 'Harita görünümü');
      ctrl.innerHTML = [['zoomIn', 'plus', 'Yakınlaştır'], ['zoomOut', 'minus', 'Uzaklaştır'], ['rotL', 'left', 'Sola döndür'], ['rotR', 'right', 'Sağa döndür'], ['reset', 'home', 'Görünümü sıfırla']]
        .map(([act, ic, label]) => `<button type="button" data-act="${act}" aria-label="${label}" title="${label}"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">${icons[ic]}</svg></button>`).join('');
      box.appendChild(ctrl);
      mountCard();
      if (hint) hint.textContent = 'Fareyle sürükleyerek döndür ve eğ (telefonda yana kaydır, iki parmakla yakınlaştır). Düğmeler ve ok tuşları da çalışır. Şube adına tıklayınca kamera o kafenin içine girer; “Dışarı çık” ya da Esc ile geri dönersin.';

      /* ---------- Kamera: hedef etrafında yörünge ---------- */
      const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 80);
      const center = sites.reduce((a, s) => [a[0] + s.x / sites.length, a[1] + s.z / sites.length], [0, 0]);
      // Kıyı kabaca kuzeybatı–güneydoğu uzanır. Yatay ekranda kıyıya dik (deniz üstte),
      // dikey ekranda kıyı boyunca bakılır; uzaklık görüş açısına göre hesaplanır.
      const HOME = () => {
        const w = box.clientWidth || 800, h = box.clientHeight || 560;
        const tanH = Math.tan(17 * Math.PI / 180) * (w / h);
        const portrait = w / h < 0.95;
        const half = portrait ? 2.6 : 7.0;
        return { tx: center[0] + (portrait ? 0.4 : -0.1), tz: center[1] + (portrait ? 0.4 : -0.35), r: Math.min(24, Math.max(8, (half / tanH) * 0.95)), th: portrait ? 0.62 : -0.72, ph: portrait ? 0.92 : 0.88 };
      };
      const cam = HOME();
      const R_MIN = 2.4, R_MAX = 26, PH_MIN = 0.32, PH_MAX = 1.3;
      let tween = null;
      let autoRotate = !reduceMQ.matches;
      let needsRender = true;

      function placeCamera() {
        if (view !== 'orbit') {
          camera.position.copy(pose.pos);
          if (view === 'inside') {
            dirTmp.subVectors(pose.look, pose.pos).normalize();
            const yaw = Math.atan2(dirTmp.x, dirTmp.z) + fp.yaw, pitch = Math.asin(dirTmp.y) + fp.pitch;
            lookTmp.set(pose.pos.x + Math.sin(yaw) * Math.cos(pitch), pose.pos.y + Math.sin(pitch), pose.pos.z + Math.cos(yaw) * Math.cos(pitch));
            camera.lookAt(lookTmp);
          } else camera.lookAt(pose.look);
          if (Math.abs(camera.fov - pose.fov) > 0.01) { camera.fov = pose.fov; camera.updateProjectionMatrix(); }
          return;
        }
        const { tx: x, tz: z, r, th, ph } = cam;
        camera.position.set(x + r * Math.sin(ph) * Math.sin(th), LAND_Y + r * Math.cos(ph), z + r * Math.sin(ph) * Math.cos(th));
        camera.lookAt(x, LAND_Y + 0.3, z);
      }
      function goTo(target, duration) {
        autoRotate = false;
        if (reduceMQ.matches || !duration) { Object.assign(cam, target); tween = null; needsRender = true; return Promise.resolve(); }
        // en kısa yoldan dön
        const from = { ...cam };
        let dth = (target.th === undefined ? from.th : target.th) - from.th;
        dth = Math.atan2(Math.sin(dth), Math.cos(dth));
        const to = { ...from, ...target, th: from.th + dth };
        return new Promise((resolve) => { tween = { from, to, t0: performance.now(), dur: duration, resolve }; });
      }
      const stopAuto = () => { autoRotate = false; tween = null; };

      function resize() {
        const w = box.clientWidth, h = box.clientHeight;
        if (!w || !h) return;
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        needsRender = true;
      }
      if ('ResizeObserver' in window) new ResizeObserver(() => { resize(); kick(); }).observe(box); else window.addEventListener('resize', () => { resize(); kick(); });
      resize();

      /* ---------- Etkileşim ---------- */
      const pointers = new Map();
      let pinchD = 0;
      canvas.addEventListener('pointerdown', (e) => {
        stopAuto();
        pointers.set(e.pointerId, { x: e.clientX, y: e.clientY, type: e.pointerType });
        canvas.setPointerCapture(e.pointerId);
        if (pointers.size === 2) { const [a, b] = [...pointers.values()]; pinchD = Math.hypot(a.x - b.x, a.y - b.y); }
      });
      canvas.addEventListener('pointermove', (e) => {
        const p = pointers.get(e.pointerId);
        if (!p) return;
        if (view === 'moving') { p.x = e.clientX; p.y = e.clientY; return; }
        if (view === 'inside') {
          if (pointers.size === 2) {
            p.x = e.clientX; p.y = e.clientY;
            const [a, b] = [...pointers.values()];
            const d = Math.hypot(a.x - b.x, a.y - b.y);
            if (pinchD) pose.fov = Math.min(75, Math.max(38, pose.fov * pinchD / d));
            pinchD = d;
          } else {
            fp.yaw = Math.max(-1.3, Math.min(1.3, fp.yaw + (e.clientX - p.x) * 0.004));
            fp.pitch = Math.max(-0.55, Math.min(0.5, fp.pitch + (e.clientY - p.y) * 0.003));
            p.x = e.clientX; p.y = e.clientY;
          }
          needsRender = true;
          return;
        }
        if (pointers.size === 2) {
          p.x = e.clientX; p.y = e.clientY;
          const [a, b] = [...pointers.values()];
          const d = Math.hypot(a.x - b.x, a.y - b.y);
          if (pinchD) cam.r = Math.min(R_MAX, Math.max(R_MIN, cam.r * pinchD / d));
          pinchD = d;
        } else {
          const dx = e.clientX - p.x, dy = e.clientY - p.y;
          cam.th -= dx * 0.006;
          if (p.type === 'mouse' || p.type === 'pen') cam.ph = Math.min(PH_MAX, Math.max(PH_MIN, cam.ph - dy * 0.004));
          p.x = e.clientX; p.y = e.clientY;
        }
        needsRender = true;
      });
      const up = (e) => { pointers.delete(e.pointerId); if (pointers.size < 2) pinchD = 0; };
      canvas.addEventListener('pointerup', up);
      canvas.addEventListener('pointercancel', up);
      canvas.addEventListener('dblclick', () => { if (view !== 'orbit') return; stopAuto(); goTo({ r: Math.max(R_MIN, cam.r * 0.7) }, 600); });

      const look = (dy, dp) => { fp.yaw = Math.max(-1.3, Math.min(1.3, fp.yaw + dy)); fp.pitch = Math.max(-0.55, Math.min(0.5, fp.pitch + dp)); needsRender = true; kick(); };
      const act = {
        zoomIn: () => (view === 'inside' ? (pose.fov = Math.max(38, pose.fov - 8), needsRender = true, kick()) : goTo({ r: Math.max(R_MIN, cam.r * 0.75) }, 500)),
        zoomOut: () => (view === 'inside' ? (pose.fov = Math.min(75, pose.fov + 8), needsRender = true, kick()) : goTo({ r: Math.min(R_MAX, cam.r / 0.75) }, 500)),
        rotL: () => (view === 'inside' ? look(0.4, 0) : goTo({ th: cam.th + 0.5 }, 600)),
        rotR: () => (view === 'inside' ? look(-0.4, 0) : goTo({ th: cam.th - 0.5 }, 600)),
        reset: () => { if (view === 'inside') { exit(true).then(() => goTo(HOME(), 1200)); return; } closeCard(false); goTo(HOME(), 1200); }
      };
      ctrl.addEventListener('click', (e) => { const b = e.target.closest('[data-act]'); if (b && view !== 'moving') { stopAuto(); act[b.dataset.act](); } });
      canvas.addEventListener('keydown', (e) => {
        if (view === 'moving') return;
        if (view === 'inside') {
          const k = { ArrowLeft: () => look(0.2, 0), ArrowRight: () => look(-0.2, 0), ArrowUp: () => look(0, 0.12), ArrowDown: () => look(0, -0.12), '+': act.zoomIn, '=': act.zoomIn, '-': act.zoomOut, Home: () => exit(false) }[e.key];
          if (k) { e.preventDefault(); k(); }
          return;
        }
        const keys = {
          ArrowLeft: () => goTo({ th: cam.th + 0.25 }, 250), ArrowRight: () => goTo({ th: cam.th - 0.25 }, 250),
          ArrowUp: () => goTo({ ph: Math.max(PH_MIN, cam.ph - 0.12) }, 250), ArrowDown: () => goTo({ ph: Math.min(PH_MAX, cam.ph + 0.12) }, 250),
          '+': act.zoomIn, '=': act.zoomIn, '-': act.zoomOut, Home: act.reset
        };
        if (keys[e.key]) { e.preventDefault(); stopAuto(); keys[e.key](); }
      });

      // 3D iğneye tıklama (ışın testi)
      const ray = new THREE.Raycaster();
      let downAt = null;
      canvas.addEventListener('pointerdown', (e) => { downAt = [e.clientX, e.clientY]; });
      canvas.addEventListener('click', (e) => {
        if (view !== 'orbit' || !downAt || Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 5) return;
        const r = canvas.getBoundingClientRect();
        ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), camera);
        const hit = sites.find((s) => ray.intersectObject(s.pin, true).length);
        if (hit) m3.enter(hit.b.id, true);
      });

      /* ---------- Durum: en yakın şube, konum, seçili şube ---------- */
      let selected = null;
      ui.onOpen = (id) => { selected = id; needsRender = true; };
      m3.hot = (id, on) => { const s = sites.find((q) => q.b.id === id); if (s) { s.hotOn = on; s.chip.classList.toggle('is-hot', on); needsRender = true; } };
      m3.setState = (st) => {
        const near = st.items[0] && st.items[0].id;
        sites.forEach((s) => {
          s.ring.visible = s.b.id === near;
          s.chip.classList.toggle('is-nearest', s.b.id === near);
          s.chip.setAttribute('aria-label', pinLabel(s.b, s.b.id === near));
        });
        const [ox, oz] = toXZ(st.origin.lat, st.origin.lng);
        origin.visible = Math.abs(ox) < HALF_W - 0.2 && Math.abs(oz) < HALF_D - 0.2 && isLand(ox, oz);
        origin.position.set(ox, LAND_Y + 0.015, oz);
        originLabel.textContent = st.located ? 'Konumun' : 'Şehir merkezi';
        if (st.located && origin.visible) goTo({ tx: (ox + center[0]) / 2, tz: (oz + center[1]) / 2 + 0.4, r: HOME().r }, 1400);
        needsRender = true;
      };
      m3.show = (id) => enter(id, false);
      m3.enter = (id, focus) => enter(id, focus);

      /* ---------- Kafeye giriş: ön cepheye uç, çatı kalkar, kapıdan içeri gir ---------- */
      const LIGHT_IN = 0.014;
      let view = 'orbit';               // 'orbit' | 'moving' | 'inside'
      let insideSite = null;
      let busy = false;
      const pose = { pos: new THREE.Vector3(), look: new THREE.Vector3(), fov: 34 };
      const fp = { yaw: 0, pitch: 0 };
      let poseTween = null;
      const lookTmp = new THREE.Vector3(), dirTmp = new THREE.Vector3();
      const local = (s, x, y, z) => s.group.localToWorld(new THREE.Vector3(x, y, z));
      const quick = () => reduceMQ.matches;

      const exitBtn = document.createElement('button');
      exitBtn.type = 'button';
      exitBtn.className = 'm3-exit';
      exitBtn.hidden = true;
      exitBtn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M14 4h5v16h-5"/><path d="M10 8l-4 4 4 4M6 12h10"/></svg><span>Dışarı çık</span>';
      box.appendChild(exitBtn);
      const insideNote = document.createElement('p');
      insideNote.className = 'm3-inside-note';
      insideNote.hidden = true;
      box.appendChild(insideNote);
      const liveMsg = document.createElement('p');
      liveMsg.className = 'visually-hidden';
      liveMsg.setAttribute('role', 'status');
      box.appendChild(liveMsg);
      const CANVAS_LABEL = canvas.getAttribute('aria-label');

      function setShell(s, o) {
        s.shell.forEach((m) => {
          const mat = m.material;
          const wantT = o < 0.999;
          if (mat.transparent !== wantT) { mat.transparent = wantT; mat.depthWrite = !wantT; mat.needsUpdate = true; }
          mat.opacity = o;
          m.visible = o > 0.01;
        });
        s.roof.position.y = 0.2 + (1 - o) * 0.22;
        s.extras.forEach((m) => { m.visible = o > 0.5; });
      }
      function poseTo(to, dur, onStep) {
        const from = { pos: pose.pos.clone(), look: pose.look.clone(), fov: pose.fov };
        if (quick() || !dur) {
          pose.pos.copy(to.pos); pose.look.copy(to.look); pose.fov = to.fov;
          if (onStep) onStep(1);
          needsRender = true; kick();
          return Promise.resolve();
        }
        return new Promise((resolve) => { poseTween = { from, to, t0: performance.now(), dur, onStep, resolve }; kick(); });
      }
      function orbitPose() {
        const { tx: x, tz: z, r, th, ph } = cam;
        return {
          pos: new THREE.Vector3(x + r * Math.sin(ph) * Math.sin(th), LAND_Y + r * Math.cos(ph), z + r * Math.sin(ph) * Math.cos(th)),
          look: new THREE.Vector3(x, LAND_Y + 0.3, z), fov: 34
        };
      }
      function setNear(inside) {
        camera.near = inside ? 0.003 : 0.1;
        camera.far = inside ? 40 : 80;
        camera.updateProjectionMatrix();
      }

      async function enter(id, focus) {
        const s = sites.find((q) => q.b.id === id);
        if (!s || busy) return;
        if (view === 'inside') {
          if (insideSite === s) { openCard(id, focus); return; }
          await exit(true);
        }
        busy = true;
        stopAuto();
        closeCard(false);
        box.classList.add('is-moving');
        liveMsg.textContent = `${s.b.name}: kafeye giriliyor.`;
        await goTo({ tx: s.x, tz: s.z, r: 1.15, ph: 1.05, th: Math.PI - s.ang }, 1500);
        const start = orbitPose();
        pose.pos.copy(start.pos); pose.look.copy(start.look); pose.fov = 34;
        view = 'moving';
        setNear(true);
        await poseTo({ pos: local(s, 0, 0.1, -0.36), look: local(s, 0, 0.075, 0.06), fov: 42 }, 1000, (e) => setShell(s, 1 - e));
        await poseTo({ pos: local(s, 0, 0.084, -0.093), look: local(s, 0, 0.07, 0.11), fov: 64 }, 1300, (e) => { s.light.intensity = LIGHT_IN * e; });
        fp.yaw = 0; fp.pitch = 0;
        view = 'inside';
        insideSite = s;
        if (snow) snow.visible = false;
        box.classList.remove('is-moving');
        box.classList.add('is-inside');
        exitBtn.hidden = false;
        insideNote.hidden = false;
        insideNote.textContent = `${s.b.name} · içeride: sürükleyerek etrafına bak`;
        canvas.setAttribute('aria-label', `${s.b.name} iç mekânı: tezgâh, espresso makinesi, tatlı vitrini, menü panosu, sarkıt lambalar ve iki masa. Ok tuşlarıyla etrafına bak; Esc ya da "Dışarı çık" ile maket görünümüne dön.`);
        liveMsg.textContent = `${s.b.name} içindesin. Bilgi kartı açıldı.`;
        busy = false;
        openCard(id, focus);
      }

      async function exit(chained) {
        if (view !== 'inside' || busy) return;
        busy = true;
        const s = insideSite;
        closeCard(false);
        exitBtn.hidden = true;
        insideNote.hidden = true;
        box.classList.remove('is-inside');
        box.classList.add('is-moving');
        // Bakılan yönden başla (sıçrama olmasın)
        placeCamera();
        camera.getWorldDirection(dirTmp);
        pose.look.copy(pose.pos).addScaledVector(dirTmp, 0.2);
        view = 'moving';
        await poseTo({ pos: local(s, 0, 0.1, -0.36), look: local(s, 0, 0.075, 0.06), fov: 42 }, 1100, (e) => { s.light.intensity = LIGHT_IN * (1 - e); setShell(s, e); });
        setShell(s, 1);
        await poseTo(orbitPose(), 900);
        setNear(false);
        camera.fov = 34; camera.updateProjectionMatrix();
        view = 'orbit';
        insideSite = null;
        if (snow) snow.visible = true;
        canvas.setAttribute('aria-label', CANVAS_LABEL);
        box.classList.remove('is-moving');
        busy = false;
        if (!chained) {
          liveMsg.textContent = 'Maket görünümüne dönüldü.';
          goTo({ r: box.clientWidth < box.clientHeight ? 6 : 4.6, ph: 0.9 }, 900).then(() => { if (s.chip) s.chip.focus({ preventScroll: true }); });
        }
      }
      exitBtn.addEventListener('click', () => exit(false));
      box.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && view === 'inside' && !e.defaultPrevented) { e.preventDefault(); exit(false); }
      });


      /* ---------- Döngü: yalnızca görünürken ---------- */
      let visible = true;
      if ('IntersectionObserver' in window) new IntersectionObserver((es) => { visible = es[0].isIntersecting; if (visible) kick(); }).observe(box);
      document.addEventListener('visibilitychange', () => { if (!document.hidden) kick(); });
      reduceMQ.addEventListener && reduceMQ.addEventListener('change', () => { if (reduceMQ.matches) autoRotate = false; needsRender = true; kick(); });

      const v3 = new THREE.Vector3();
      const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
      let raf = 0, last = performance.now(), clock = 0;
      function project(el, pos, dy) {
        v3.copy(pos); v3.y += dy || 0;
        v3.project(camera);
        const hidden = v3.z > 1 || v3.x < -1.1 || v3.x > 1.1 || v3.y < -1.1 || v3.y > 1.1;
        el.style.visibility = hidden ? 'hidden' : '';
        el.style.transform = `translate(${((v3.x + 1) / 2) * box.clientWidth}px, ${((1 - v3.y) / 2) * box.clientHeight}px) translate(-50%, -100%)`;
      }
      function frame(now) {
        raf = 0;
        const dt = Math.min(0.05, (now - last) / 1000);
        last = now;
        const still = reduceMQ.matches;
        if (!still) clock += dt;
        if (tween) {
          const k = Math.max(0, Math.min(1, (now - tween.t0) / tween.dur)), e = ease(k);
          for (const key of ['tx', 'tz', 'r', 'th', 'ph']) cam[key] = tween.from[key] + (tween.to[key] - tween.from[key]) * e;
          if (k >= 1) { const done = tween.resolve; tween = null; done(); }
        } else if (autoRotate && !still && view === 'orbit') cam.th += dt * 0.05;
        if (poseTween) {
          const k = Math.max(0, Math.min(1, (now - poseTween.t0) / poseTween.dur)), e = ease(k);
          pose.pos.lerpVectors(poseTween.from.pos, poseTween.to.pos, e);
          pose.look.lerpVectors(poseTween.from.look, poseTween.to.look, e);
          pose.fov = poseTween.from.fov + (poseTween.to.fov - poseTween.from.fov) * e;
          if (poseTween.onStep) poseTween.onStep(e);
          if (k >= 1) { const done = poseTween.resolve; poseTween = null; done(); }
        }
        placeCamera();
        if (snow && snow.visible && !still) {
          const a = snow.geometry.attributes.position.array;
          for (let i = 0; i < a.length; i += 3) {
            a[i + 1] -= dt * (0.18 + (i % 7) * 0.02);
            if (a[i + 1] < LAND_Y) a[i + 1] += 4;
            a[i] = snowBase[i] + Math.sin(clock * 0.6 + i) * 0.08;
          }
          snow.geometry.attributes.position.needsUpdate = true;
        }
        if (!still) {
          waves(clock);
          boats.forEach((b) => { b.g.position.y = SEA_Y + 0.03 + Math.sin(clock * 1.4 + b.ph) * 0.012; b.g.rotation.z = Math.sin(clock * 1.1 + b.ph) * 0.05; });
        }
        sites.forEach((s) => {
          const focus = (s.hotOn || selected === s.b.id) ? 1 : 0;
          s.hot += (focus - s.hot) * Math.min(1, dt * 10 || 1);
          const bob = still ? 0 : Math.sin(clock * 2 + s.i) * 0.035;
          s.pin.position.y = LAND_Y + 0.45 + bob + s.hot * 0.08;
          s.pin.scale.setScalar(1 + s.hot * 0.25 + (s.ring.visible ? 0.1 : 0));
          s.pin.children[0].rotation.y = still ? 0 : clock * 1.2;
          if (s.ring.visible) {
            const p = still ? 0.5 : (clock * 0.6) % 1;
            s.ring.scale.setScalar(1 + p * 1.3);
            s.ring.material.opacity = view !== 'orbit' ? 0 : (still ? 0.5 : 0.65 * (1 - p));
          }
          project(s.chip, s.pin.position, 0.72 * s.pin.scale.y);
        });
        labelEls.forEach((el, i) => { if (i < labelPos.length) project(el, labelPos[i], 0); });
        if (origin.visible) project(originLabel, origin.position, 0.05); else originLabel.style.visibility = 'hidden';
        renderer.render(scene, camera);
        needsRender = false;
        const animating = !still || tween || poseTween;
        if (visible && !document.hidden && (animating || needsRender)) raf = requestAnimationFrame(frame);
      }
      function kick() { if (!raf && visible && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(frame); } }
      // Etkileşimde yeniden çiz (hareket azaltmada döngü durur)
      ['pointermove', 'pointerdown', 'keydown', 'click'].forEach((ev) => box.addEventListener(ev, () => { needsRender = true; kick(); }));
      const origGoTo = goTo;
      goTo = (t, d) => { const p = origGoTo(t, d); needsRender = true; kick(); return p; }; // eslint-disable-line no-func-assign

      mode = '3d';
      if (state) m3.setState(state);
      // Açılış: yukarıdan aşağı süzülen kamera
      if (!reduceMQ.matches && !pendingShow) {
        Object.assign(cam, { ...HOME(), r: HOME().r * 1.5, ph: 0.45, th: -1.1 });
        origGoTo(HOME(), 2600).then(() => { autoRotate = true; kick(); });
        autoRotate = false;
      }
      kick();
      if (pendingShow) { const id = pendingShow; pendingShow = null; m3.show(id); }
    }

    /* =====================================================
       2) Çizim harita (SVG) — WebGL yoksa yedek
       ===================================================== */
    let smap = null; // { svg, pinsWrap }

    function toSVG(reason) {
      if (mode === 'svg') return;
      mode = 'svg';
      box.classList.remove('is-loading', 'is-3d');
      box.classList.add('is-ready', 'is-svgmap');
      box.innerHTML = `
        <svg class="smap-svg" aria-hidden="true" focusable="false"></svg>
        <div class="smap-pins"></div>
        <p class="smap-note"><span>Basitleştirilmiş harita.</span> ${esc(reason)}
          <a href="https://www.openstreetmap.org/#map=13/41.300/36.315" target="_blank" rel="noopener">OpenStreetMap'te aç<span class="visually-hidden"> (yeni sekmede açılır)</span></a></p>`;
      smap = { svg: box.querySelector('.smap-svg'), pinsWrap: box.querySelector('.smap-pins') };
      smap.pinsWrap.innerHTML = D.BRANCHES.map((b, i) =>
        `<button type="button" class="smap-pin" data-id="${esc(b.id)}" aria-controls="smap-card" aria-expanded="false" aria-label="${esc(pinLabel(b, false))}"><span class="map-pin" style="--i:${i}"><span class="map-pin-head">${markSVG}</span></span></button>`
      ).join('');
      smap.pinsWrap.querySelectorAll('.smap-pin').forEach((btn) => ui.pins.set(btn.dataset.id, btn));
      smap.pinsWrap.addEventListener('click', (e) => { const btn = e.target.closest('.smap-pin'); if (btn) toggleCard(btn.dataset.id); });
      mountCard();
      if (hint) hint.textContent = 'Bilgi kartını açmak için bir şube iğnesine tıkla ya da Tab ile iğneye gelip Enter\'a bas. Esc kartı kapatır.';
      drawSVG();
      if ('ResizeObserver' in window) new ResizeObserver(() => drawSVG()).observe(box);
      else window.addEventListener('resize', drawSVG);
      if (state) applySVGState(state);
      if (pendingShow) { openCard(pendingShow, false); pendingShow = null; }
    }

    // Kutuya sığdırma: şubeler (+ konum) kenarlardan boşluk bırakarak ortalanır
    function projector(W, H) {
      const pts = D.BRANCHES.map((b) => [b.lat, b.lng]);
      if (state && state.origin) pts.push([state.origin.lat, state.origin.lng]);
      const xs = pts.map((p) => p[1] * KX);
      const ys = pts.map((p) => -p[0]);
      let minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
      const minSpanX = 0.11 * KX, minSpanY = 0.06;
      if (maxX - minX < minSpanX) { const c = (minX + maxX) / 2; minX = c - minSpanX / 2; maxX = c + minSpanX / 2; }
      if (maxY - minY < minSpanY) { const c = (minY + maxY) / 2; minY = c - minSpanY / 2; maxY = c + minSpanY / 2; }
      const padX = Math.min(90, W * 0.18), padTop = Math.min(110, H * 0.22), padBottom = Math.min(80, H * 0.16);
      const s = Math.min((W - 2 * padX) / (maxX - minX), (H - padTop - padBottom) / (maxY - minY));
      const cx = (minX + maxX) / 2, cy = (minY + maxY) / 2;
      const ox = W / 2, oy = padTop + (H - padTop - padBottom) / 2;
      return (lat, lng) => [ox + (lng * KX - cx) * s, oy + (-lat - cy) * s];
    }

    function drawSVG() {
      if (!smap) return;
      const W = box.clientWidth, H = box.clientHeight;
      if (!W || !H) return;
      const P = projector(W, H);
      const line = (pts, dLat) => pts.map(([la, ln], i) => {
        const [x, y] = P(la + (dLat || 0), ln);
        return `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`;
      }).join(' ');
      const coast = line(COAST);
      const [, yLow] = P(40.6, 36.3);
      const [xW] = P(41, 35.6), [xE] = P(41, 37.0);
      const land = `${coast} L${xE.toFixed(1)} ${yLow.toFixed(1)} L${xW.toFixed(1)} ${yLow.toFixed(1)} Z`;
      const contours = [0.012, 0.026, 0.045, 0.07].map((d, k) =>
        `<path d="${line(SHORE, -d)}" class="smap-contour" style="opacity:${(0.5 - k * 0.1).toFixed(2)}"/>`).join('');
      const road = `<path d="${line(SHORE, -0.0035)}" class="smap-road"/>`;
      const labels = LABELS.map((l) => {
        let [x, y] = P(l.lat, l.lng);
        const half = l.text.length * (l.cls === 'smap-sea' ? 7.5 : 5.5) + 8;
        x = Math.min(Math.max(x, half), W - half);
        return `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" class="${l.cls}">${esc(l.text)}</text>`;
      }).join('');
      let origin = '';
      if (state && state.origin) {
        const [x, y] = P(state.origin.lat, state.origin.lng);
        origin = `<g class="smap-origin"><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="14" class="smap-origin-halo"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="7" class="smap-origin-dot"/>
          <text x="${(x + 14).toFixed(1)}" y="${(y + 4).toFixed(1)}" class="smap-origin-label">${state.located ? 'Konumunuz' : 'Şehir merkezi'}</text></g>`;
      }
      smap.svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
      smap.svg.innerHTML = `
        <defs>
          <linearGradient id="smap-sea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#16242a"/><stop offset="1" stop-color="#1d2f33"/></linearGradient>
          <linearGradient id="smap-land" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a1c12"/><stop offset="1" stop-color="#1a110b"/></linearGradient>
          <pattern id="smap-city" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(-32)"><rect width="9" height="6" rx="1.5" fill="#E6B673" fill-opacity=".06"/></pattern>
          <clipPath id="smap-landclip"><path d="${land}"/></clipPath>
        </defs>
        <rect width="${W}" height="${H}" fill="url(#smap-sea)"/>
        <path d="${land}" fill="url(#smap-land)"/>
        <path d="${line(SHORE, 0)} ${line(SHORE.slice().reverse(), -0.03).replace('M', 'L')} Z" fill="url(#smap-city)" clip-path="url(#smap-landclip)"/>
        ${contours}
        <path d="${coast}" class="smap-coast"/>
        ${road}
        ${labels}
        ${origin}`;
      smap.pinsWrap.querySelectorAll('.smap-pin').forEach((btn) => {
        const b = byId(btn.dataset.id);
        const [x, y] = P(b.lat, b.lng);
        btn.style.left = `${x}px`;
        btn.style.top = `${y}px`;
      });
    }

    function applySVGState(s) {
      const near = s.items[0] && s.items[0].id;
      smap.pinsWrap.querySelectorAll('.smap-pin').forEach((btn) => {
        const b = byId(btn.dataset.id);
        const isNear = b.id === near;
        const pin = btn.querySelector('.map-pin');
        pin.classList.toggle('is-nearest', isNear);
        const pulse = pin.querySelector('.map-pin-pulse');
        if (isNear && !pulse) pin.insertAdjacentHTML('afterbegin', '<span class="map-pin-pulse"></span>');
        if (!isNear && pulse) pulse.remove();
        btn.setAttribute('aria-label', pinLabel(b, isNear));
      });
      drawSVG();
    }

    /* =====================================================
       Ortak: olaylar ve başlatma
       ===================================================== */
    function show(id) {
      if (mode === '3d') m3.show(id);
      else if (mode === 'svg') openCard(id, false);
      else pendingShow = id;
      revealMap();
    }

    document.addEventListener('cafe:branches', (e) => {
      state = e.detail;
      if (mode === '3d') m3.setState(state);
      else if (mode === 'svg') applySVGState(state);
    });
    document.addEventListener('cafe:showbranch', (e) => show(e.detail.id));
    document.addEventListener('cafe:hoverbranch', (e) => {
      if (mode === '3d') m3.hot(e.detail.id, e.detail.on);
      else if (mode === 'svg') { const el = ui.pins.get(e.detail.id); if (el) el.classList.toggle('is-hot', e.detail.on); }
    });

    box.classList.add('is-loading');
    start3D().catch(() => toSVG('3 boyutlu harita bu tarayıcıda açılamadı.'));
  });
})();
