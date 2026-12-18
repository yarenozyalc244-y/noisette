/* =========================================================
   Noisette Kahve & Tatlı — Şablon 2: Tam ekran açılış sahnesi
   - Ortada imlece doğru eğilen 3D ürün: café noisette / espresso / latte fincanı, Türk kahvesi
     ve lokum, vişneli cheesecake, kruvasan, baklava ya da brownie
   - Etrafında süzülen, imleçten kaçan 3D nesneler: fındık, kahve çekirdeği, vişne,
     kruvasan kırıntısı, Antep fıstığı, çikolata parçası
     (açılışta ürünün içinden saçılarak "gelirler")
   - Arkada seçili ürünün bulanık gerçek fotoğrafı, alttan yükselen buhar
   - Ürün kartına tıklayınca: arka plan rengi ve fotoğraf değişir, ürün
     bulanıklaşarak döner ve en hızlı anında değişir; nesneler merkeze
     çekilip yeniden saçılır.
   Three.js CDN'den yüklenir; WebGL yoksa ürün fotoğrafı görünür.
   Hareket azaltma tercihine uyar; "Animasyonu durdur" düğmesi her zaman var.
   ========================================================= */
(function () {
  'use strict';

  const THREE_URLS = [
    'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js',
    'https://unpkg.com/three@0.160.0/build/three.module.js'
  ];

  /* Ürünler: arka plan renkleri, ürün tipi, uçuşan nesne tipi */
  const FLAVORS = {
    noisette: {
      label: 'Café Noisette', art: 'espresso', photo: 'images/menu/cafe-noisette.jpg',
      bg: { inner: '#9C6230', mid: '#45260F', outer: '#110803' },
      product: 'cup', steam: true, cup: 0xf6efe6, rim: 0xd9a45b, surface: 'noisette', object: 'hazelnut'
    },
    espresso: {
      label: 'Espresso', art: 'espresso', photo: 'images/menu/espresso.jpg',
      bg: { inner: '#7A4316', mid: '#341A08', outer: '#0D0603' },
      product: 'cup', steam: true, cup: 0x1e1512, rim: 0xd9a45b, surface: 'crema', object: 'bean', bean: 0x4a2814
    },
    latte: {
      label: 'Caffè Latte', art: 'latte', photo: 'images/menu/latte.jpg',
      bg: { inner: '#A8692C', mid: '#4C2A0F', outer: '#130A04' },
      product: 'cup', steam: true, cup: 0xf4ece1, rim: 0xf4ece1, surface: 'heart', object: 'bean', bean: 0x6e4122
    },
    turk: {
      label: 'Türk Kahvesi', art: 'turk', photo: 'images/menu/turk-kahvesi.jpg',
      bg: { inner: '#8C4A1C', mid: '#3D1B09', outer: '#100603' },
      product: 'turk', steam: true, object: 'bean', bean: 0x3a1f0e
    },
    cheesecake: {
      label: 'Vişneli Cheesecake', art: 'cheesecake', photo: 'images/menu/visneli-cheesecake.jpg',
      bg: { inner: '#8E1F3D', mid: '#430F1F', outer: '#120308' },
      product: 'cake', object: 'cherry'
    },
    croissant: {
      label: 'Kruvasan', art: 'croissant', photo: 'images/menu/kruvasan.jpg',
      bg: { inner: '#B5802E', mid: '#4F3111', outer: '#140C04' },
      product: 'croissant', object: 'crumb'
    },
    baklava: {
      label: 'Fıstıklı Baklava', art: 'baklava', photo: 'images/menu/fistikli-baklava.jpg',
      bg: { inner: '#5F7A27', mid: '#27320E', outer: '#090C03' },
      product: 'baklava', object: 'pistachio'
    },
    brownie: {
      label: 'Kahveli Brownie', art: 'brownie', photo: 'images/menu/brownie.jpg',
      bg: { inner: '#6A3520', mid: '#2C140A', outer: '#0A0403' },
      product: 'brownie', object: 'choco'
    }
  };
  const ORDER = ['noisette', 'espresso', 'latte', 'turk', 'cheesecake', 'croissant', 'baklava', 'brownie'];

  /* Nesnelerin ekrandaki (normalize) başlangıç yerleri — örnek şablondaki b1…b9 gibi */
  const FG_SPOTS = [[0.36, 0.30, 0.34], [0.40, 0.80, 0.26], [0.62, 0.22, 0.24], [0.64, 0.72, 0.32], [0.52, 0.94, 0.22], [0.30, 0.94, 0.2], [0.74, 0.92, 0.22]];
  const BG_SPOTS = [[0.42, 0.14, 0.34], [0.60, 0.50, 0.3], [0.34, 0.66, 0.3], [0.08, 0.40, 0.32], [0.95, 0.10, 0.28], [0.86, 0.58, 0.36], [0.20, 0.08, 0.26], [0.70, 0.34, 0.26]];

  document.addEventListener('DOMContentLoaded', () => {
    const C = window.CAFE;
    const hero = document.getElementById('hero');
    if (!C || !hero) return;
    const { $, $$ } = C;

    const el = {
      bgHost: $('#hero-canvas-bg'),
      fgHost: $('#hero-canvas-fg'),
      anchor: $('#hero-anchor'),
      steam: $('#steam-container'),
      cards: $$('.flavor-card'),
      arrows: $$('.nav-arrow'),
      anim: $('#anim-toggle'),
      status: $('#hero-status'),
      flavorStatus: $('#flavor-status'),
      fallback: $('#fallback-product'),
      list: $('#carousel-cards'),
      photos: $$('#hero-photo img')
    };

    const state = { flavor: ORDER[0], playing: !C.motion.reduced, switching: false };
    let api = null;

    /* ---------- Kart görselleri (gerçek fotoğraf; yüklenemezse SVG çizim) ---------- */
    $$('.flavor-img').forEach((span) => {
      span.innerHTML = span.dataset.photo ? C.photoHTML(span.dataset.photo, '', span.dataset.art) : C.artSVG(span.dataset.art);
    });
    const fallbackHTML = (f) => C.photoHTML(f.photo, '', f.art);
    el.fallback.innerHTML = fallbackHTML(FLAVORS[ORDER[0]]);

    /* ---------- Arkadaki bulanık fotoğraf: iki katman arasında çapraz geçiş ---------- */
    let photoIdx = 0;
    function applyPhoto(f) {
      if (el.photos.length < 2) return;
      const next = el.photos[1 - photoIdx];
      const show = () => {
        el.photos[photoIdx].classList.remove('is-on');
        next.classList.add('is-on');
        photoIdx = 1 - photoIdx;
      };
      if (next.getAttribute('src') === f.photo && next.complete) { show(); return; }
      next.onload = show;
      next.onerror = () => { el.photos.forEach((p) => p.classList.remove('is-on')); };
      next.src = f.photo;
    }

    /* ---------- Aktif kartı yatay listede ortala (sayfayı kaydırmadan) ---------- */
    function centerCard(card) {
      const list = el.list;
      if (!list || list.scrollWidth <= list.clientWidth) return;
      const li = card.closest('li') || card;
      const left = li.offsetLeft - (list.clientWidth - li.offsetWidth) / 2;
      list.scrollTo({ left, behavior: state.playing ? 'smooth' : 'auto' });
    }

    /* ---------- Arka plan renkleri ---------- */
    function applyBg(f) {
      hero.style.setProperty('--bg-inner', f.bg.inner);
      hero.style.setProperty('--bg-mid', f.bg.mid);
      hero.style.setProperty('--bg-outer', f.bg.outer);
    }
    applyBg(FLAVORS[ORDER[0]]);

    /* ---------- Ürün seçimi ---------- */
    function selectFlavor(key) {
      if (key === state.flavor || state.switching) return;
      const f = FLAVORS[key];
      state.flavor = key;
      el.cards.forEach((c) => {
        const on = c.dataset.flavor === key;
        c.classList.toggle('is-active', on);
        c.setAttribute('aria-pressed', String(on));
        if (on) centerCard(c);
      });
      hero.dataset.flavor = key;
      applyBg(f);
      applyPhoto(f);
      el.flavorStatus.textContent = `Seçili ürün: ${f.label}.`;
      const swapText = () => {
        el.fallback.innerHTML = fallbackHTML(f);
      };
      if (api) api.switchTo(key, swapText); else swapText();
    }

    el.cards.forEach((c) => c.addEventListener('click', () => selectFlavor(c.dataset.flavor)));
    el.arrows.forEach((a) => a.addEventListener('click', () => {
      if (state.switching) return;
      const i = ORDER.indexOf(state.flavor);
      const next = ORDER[(i + Number(a.dataset.dir) + ORDER.length) % ORDER.length];
      selectFlavor(next);
    }));

    /* ---------- Animasyon düğmesi ---------- */
    function syncAnim() {
      el.anim.textContent = state.playing ? 'Animasyonu durdur' : 'Animasyonu başlat';
      hero.classList.toggle('is-paused', !state.playing);
      if (state.playing) startSteam(); else stopSteam();
      if (C.lottie) C.lottie.setPaused(!state.playing);
      if (C.pointer) C.pointer.setPaused(!state.playing);
      if (C.icons3d) C.icons3d.setPaused(!state.playing);
      if (C.season) C.season.setPaused(!state.playing);
      if (api) api.wake();
    }
    el.anim.addEventListener('click', () => { state.playing = !state.playing; syncAnim(); });
    C.motion.onChange((reduced) => { state.playing = !reduced; syncAnim(); });

    /* ---------- Yükselen buhar parçacıkları (örnekteki kabarcıklar) ---------- */
    let steamTimer = 0;
    function spawnSteam() {
      if (document.hidden || el.steam.childElementCount > 26) return;
      const p = document.createElement('span');
      p.className = 'steam-dot';
      const size = 8 + Math.random() * 34;
      p.style.width = p.style.height = size + 'px';
      p.style.left = Math.random() * 100 + '%';
      p.style.animationDuration = (7 + Math.random() * 8) + 's';
      p.style.setProperty('--drift', (Math.random() * 60 - 30) + 'px');
      el.steam.appendChild(p);
      p.addEventListener('animationend', () => p.remove());
    }
    function startSteam() {
      if (steamTimer) return;
      steamTimer = setInterval(spawnSteam, 450);
    }
    function stopSteam() {
      clearInterval(steamTimer);
      steamTimer = 0;
    }
    syncAnim();

    /* ---------- Yükleme ---------- */
    function setStatus(msg) { el.status.textContent = msg; el.status.hidden = !msg; }
    function fail(msg) {
      hero.classList.remove('is-loading', 'is-3d');
      hero.classList.add('is-fallback');
      setStatus(msg);
      if (api) { api.dispose(); api = null; }
    }
    function hasWebGL() {
      try {
        const c = document.createElement('canvas');
        return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
      } catch (e) { return false; }
    }
    async function loadThree() {
      let last;
      for (const u of THREE_URLS) { try { return await import(u); } catch (e) { last = e; } }
      throw last;
    }

    (async function init() {
      hero.classList.add('is-loading');
      if (!hasWebGL()) { fail('Tarayıcın 3D (WebGL) desteklemiyor; ürünün fotoğrafı gösteriliyor.'); return; }
      let THREE;
      try { THREE = await loadThree(); } catch (e) { fail('3D sahne yüklenemedi (internet bağlantısı gerekebilir); ürünün fotoğrafı gösteriliyor.'); return; }
      try {
        api = build(THREE);
        hero.classList.remove('is-loading');
        hero.classList.add('is-3d');
      } catch (e) {
        console.error(e);
        fail('3D sahne başlatılamadı; ürünün fotoğrafı gösteriliyor.');
      }
    })();

    /* =====================================================
       3D sahne
       ===================================================== */
    function build(THREE) {
      const low = window.matchMedia('(max-width: 720px)').matches || (navigator.hardwareConcurrency || 8) <= 4;
      const disposables = [];
      const track = (x) => { disposables.push(x); return x; };

      /* İki katman: arka (ürün + uzak çekirdekler) ve ön (yazının üstünde süzülen çekirdekler) */
      function makeRenderer(host) {
        const r = new THREE.WebGLRenderer({ antialias: !low, alpha: true, powerPreference: 'high-performance' });
        r.setPixelRatio(Math.min(window.devicePixelRatio || 1, low ? 1.25 : 2));
        r.outputColorSpace = THREE.SRGBColorSpace;
        r.toneMapping = THREE.ACESFilmicToneMapping;
        r.toneMappingExposure = 1.15;
        r.setClearColor(0x000000, 0);
        host.appendChild(r.domElement);
        return r;
      }
      const rBg = makeRenderer(el.bgHost);
      const rFg = makeRenderer(el.fgHost);

      /* Basit stüdyo ortamı: parlak yüzeylere yansıma vermek için */
      function studioEnv(renderer) {
        const env = new THREE.Scene();
        const room = new THREE.Mesh(new THREE.BoxGeometry(10, 10, 10), new THREE.MeshBasicMaterial({ color: 0x3a2a20, side: THREE.BackSide }));
        env.add(room);
        const panel = (w, h, x, y, z, c, ry) => {
          const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide }));
          m.position.set(x, y, z); m.lookAt(0, 0, 0); if (ry) m.rotation.z = ry;
          env.add(m);
        };
        panel(6, 2, 0, 4.5, 0, 0xffffff);
        panel(3, 4, -4.5, 1, 2, 0xffd9a8);
        panel(3, 4, 4.5, 0.5, -1, 0xfff4e6);
        panel(4, 1.5, 0, -1, 4.5, 0x8a6040);
        const pm = new THREE.PMREMGenerator(renderer);
        const tex = pm.fromScene(env, 0.035).texture;
        pm.dispose();
        room.geometry.dispose();
        return track(tex);
      }

      function makeScene(renderer) {
        const s = new THREE.Scene();
        s.environment = studioEnv(renderer);
        s.add(new THREE.HemisphereLight(0xffe7c7, 0x2a140a, 0.6));
        const key = new THREE.DirectionalLight(0xfff1dc, 2.2);
        key.position.set(4, 6, 8);
        s.add(key);
        const rim = new THREE.DirectionalLight(0xffb066, 1.6);
        rim.position.set(-6, 3, -5);
        s.add(rim);
        return s;
      }
      const sBg = makeScene(rBg);
      const sFg = makeScene(rFg);

      const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
      camera.position.set(0, 0, 12);

      /* ---------- Geometriler ---------- */
      function beanGeometry() {
        const g = new THREE.SphereGeometry(1, low ? 24 : 40, low ? 18 : 28);
        const p = g.attributes.position;
        const v = new THREE.Vector3();
        const colors = [];
        for (let i = 0; i < p.count; i++) {
          v.fromBufferAttribute(p, i);
          const s = 0.16 * Math.sin(v.z * 2.4);                 // S biçimli yarık
          const d = Math.exp(-Math.pow((v.x - s) / 0.12, 2));
          let shade = 1;
          if (v.y > 0) { v.y -= d * 0.55 * v.y; shade = 1 - d * 0.65 * Math.min(1, v.y * 3 + 0.3); }
          v.set(v.x * 0.95, v.y * 0.62, v.z * 1.32);
          p.setXYZ(i, v.x, v.y, v.z);
          colors.push(shade, shade, shade);
        }
        g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
        g.computeVertexNormals();
        return track(g);
      }
      /* Basit, tekrarlanabilir gürültü: yüzeylere doğal düzensizlik vermek için */
      const hash = (x, y, z) => {
        const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
        return s - Math.floor(s);
      };
      /* Köşe renkleri sRGB olarak yazılır, Three.js'in beklediği doğrusal uzaya çevrilir */
      const tmpC = new THREE.Color();
      const pushRGB = (arr, r, g, b) => { tmpC.setRGB(r, g, b, THREE.SRGBColorSpace); arr.push(tmpC.r, tmpC.g, tmpC.b); };
      const noise3 = (x, y, z) => Math.sin(x * 3.1 + Math.sin(z * 2.3)) * Math.sin(y * 2.7 + x * 1.3) * Math.cos(z * 3.7 - y * 1.1);

      /* Antep fıstığı: uzunca çekirdek, bir yanı yeşil, bir yanı mor-kahve zarlı */
      function pistachioGeometry() {
        const g = new THREE.SphereGeometry(1, low ? 18 : 28, low ? 12 : 20);
        const p = g.attributes.position;
        const v = new THREE.Vector3();
        const colors = [];
        for (let i = 0; i < p.count; i++) {
          v.fromBufferAttribute(p, i);
          const k = 1 + 0.06 * noise3(v.x * 3, v.y * 3, v.z * 3);
          const taper = 1 - 0.25 * Math.max(0, v.z);          // bir ucu daha sivri
          p.setXYZ(i, v.x * 0.7 * k * taper, v.y * 0.58 * k * taper, v.z * 1.15 * k);
          const skin = THREE.MathUtils.smoothstep(v.x + 0.25 * noise3(v.y * 4, v.z * 4, 0), 0.3, 0.75);
          pushRGB(colors, 0.52 - 0.08 * skin, 0.7 - 0.4 * skin, 0.18 + 0.1 * skin);
        }
        g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
        g.computeVertexNormals();
        return track(g);
      }
      /* Çikolata parçası: köşeleri hafif kırık, düzensiz bir blok */
      function chocoGeometry() {
        const g = new THREE.BoxGeometry(1.5, 0.7, 1.05, 3, 2, 3);
        const p = g.attributes.position;
        const v = new THREE.Vector3();
        for (let i = 0; i < p.count; i++) {
          v.fromBufferAttribute(p, i);
          const j = 0.1;
          p.setXYZ(i, v.x + (hash(v.x, v.y, v.z) - 0.5) * j, v.y + (hash(v.y, v.z, v.x) - 0.5) * j, v.z + (hash(v.z, v.x, v.y) - 0.5) * j);
        }
        g.computeVertexNormals();
        return track(g);
      }
      /* Kruvasan kırıntısı: altın-kahve tonlu, düzensiz küçük parça */
      function crumbGeometry() {
        const g = new THREE.SphereGeometry(1, 12, 9);
        const p = g.attributes.position;
        const v = new THREE.Vector3();
        const colors = [];
        for (let i = 0; i < p.count; i++) {
          v.fromBufferAttribute(p, i);
          const k = 0.72 + hash(Math.round(v.x * 50), Math.round(v.y * 50), Math.round(v.z * 50)) * 0.5;
          p.setXYZ(i, v.x * k * 1.1, v.y * k * 0.55, v.z * k * 0.85);
          const top = THREE.MathUtils.smoothstep(v.y, -0.2, 0.8);
          pushRGB(colors, 0.93 - 0.33 * top, 0.66 - 0.36 * top, 0.3 - 0.22 * top);
        }
        g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
        g.computeVertexNormals();
        return track(g);
      }

      /* Fındık: yuvarlak gövde, sivri uç, altta açık renkli pürüzlü taban */
      function hazelnutGeometry() {
        const g = new THREE.SphereGeometry(1, low ? 20 : 32, low ? 16 : 24);
        const p = g.attributes.position;
        const v = new THREE.Vector3();
        const colors = [];
        for (let i = 0; i < p.count; i++) {
          v.fromBufferAttribute(p, i);
          const up = Math.max(0, v.y);
          const pinch = 1 - 0.42 * Math.pow(up, 2.2);              // üste doğru sivrilir
          const flat = v.y < -0.6 ? -0.6 + (v.y + 0.6) * 0.25 : v.y; // taban hafif düz
          p.setXYZ(i, v.x * pinch, flat * 1.05 + 0.12 * Math.pow(up, 3), v.z * pinch);
          const base = THREE.MathUtils.smoothstep(-v.y, 0.48, 0.62);
          const streak = 0.06 * Math.sin(Math.atan2(v.x, v.z) * 14 + v.y * 3);
          pushRGB(colors,
            THREE.MathUtils.lerp(0.56 + streak, 0.86, base),
            THREE.MathUtils.lerp(0.32 + streak * 0.7, 0.74, base),
            THREE.MathUtils.lerp(0.15 + streak * 0.4, 0.55, base));
        }
        g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
        g.computeVertexNormals();
        return track(g);
      }

      const G = {
        bean: beanGeometry(),
        cherry: track(new THREE.SphereGeometry(1, low ? 20 : 32, low ? 14 : 24)),
        stem: track(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(
          new THREE.Vector3(0, 0.85, 0), new THREE.Vector3(0.15, 1.5, 0), new THREE.Vector3(0.6, 1.9, 0)), 12, 0.06, 6, false)),
        leaf: track(new THREE.SphereGeometry(1, 12, 8)),
        pistachio: pistachioGeometry(),
        choco: chocoGeometry(),
        crumb: crumbGeometry(),
        hazelnut: hazelnutGeometry()
      };
      const M = {
        beanFg: track(new THREE.MeshPhysicalMaterial({ color: FLAVORS.espresso.bean, vertexColors: true, roughness: 0.55, clearcoat: 0.35, clearcoatRoughness: 0.45, sheen: 0.4, sheenColor: 0x8a5a36 })),
        beanBg: track(new THREE.MeshPhysicalMaterial({ color: FLAVORS.espresso.bean, vertexColors: true, roughness: 0.55, clearcoat: 0.35, clearcoatRoughness: 0.45, sheen: 0.4, sheenColor: 0x8a5a36 })),
        cherry: track(new THREE.MeshPhysicalMaterial({ color: 0xa30f2b, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.08 })),
        stem: track(new THREE.MeshStandardMaterial({ color: 0x5c7a2c, roughness: 0.6 })),
        leaf: track(new THREE.MeshStandardMaterial({ color: 0x3f7a35, roughness: 0.5 })),
        pistachio: track(new THREE.MeshPhysicalMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.55, sheen: 0.5, sheenColor: 0xc8e08a })),
        choco: track(new THREE.MeshPhysicalMaterial({ color: 0x3a1c0e, roughness: 0.32, clearcoat: 0.5, clearcoatRoughness: 0.35 })),
        crumb: track(new THREE.MeshPhysicalMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.6, clearcoat: 0.3, clearcoatRoughness: 0.5 })),
        hazelnut: track(new THREE.MeshPhysicalMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.42, clearcoat: 0.55, clearcoatRoughness: 0.35 }))
      };

      /* ---------- Uçuşan nesneler ---------- */
      function makeFloater(isFg, spot, i) {
        const g = new THREE.Group();
        const bean = new THREE.Mesh(G.bean, isFg ? M.beanFg : M.beanBg);
        const cherry = new THREE.Group();
        const ball = new THREE.Mesh(G.cherry, M.cherry);
        ball.scale.set(0.9, 0.85, 0.9);
        cherry.add(ball, new THREE.Mesh(G.stem, M.stem));
        const leaf = new THREE.Mesh(G.leaf, M.leaf);
        leaf.scale.set(0.38, 0.06, 0.18);
        leaf.position.set(0.75, 1.85, 0.05);
        leaf.rotation.z = 0.5;
        cherry.add(leaf);
        cherry.scale.setScalar(0.62);
        cherry.position.y = -0.35;
        cherry.visible = false;
        const pistachio = new THREE.Mesh(G.pistachio, M.pistachio);
        const choco = new THREE.Mesh(G.choco, M.choco);
        choco.scale.setScalar(0.82);
        const crumb = new THREE.Mesh(G.crumb, M.crumb);
        crumb.scale.setScalar(0.7 + (i % 3) * 0.12);
        const hazelnut = new THREE.Mesh(G.hazelnut, M.hazelnut);
        hazelnut.scale.setScalar(0.92);
        [pistachio, choco, crumb, hazelnut].forEach((m) => { m.visible = false; });
        g.add(bean, cherry, pistachio, choco, crumb, hazelnut);
        g.userData = {
          u: spot[0], v: spot[1], size: spot[2] * (isFg ? 1 : 0.8), z: isFg ? 2.2 + (i % 3) * 0.8 : -3 - (i % 4) * 1.2,
          rx: 0, ry: 0, angle: Math.random() * Math.PI * 2, spin: new THREE.Vector3(Math.random(), Math.random(), Math.random()).normalize(),
          dur: [5, 7, 6, 8, 5.5, 6.5, 9, 11, 10][i % 9], phase: i * 0.7, intro: 0, swap: null, isFg,
          kinds: { bean, cherry, pistachio, choco, crumb, hazelnut }
        };
        g.rotation.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
        (isFg ? sFg : sBg).add(g);
        return g;
      }
      const fgSpots = low ? FG_SPOTS.slice(0, 4) : FG_SPOTS;
      const bgSpots = low ? BG_SPOTS.slice(0, 5) : BG_SPOTS;
      const floaters = fgSpots.map((s, i) => makeFloater(true, s, i)).concat(bgSpots.map((s, i) => makeFloater(false, s, i + 10)));
      const fgGroupOffset = new THREE.Vector2();

      /* ---------- Fincan ---------- */
      function canvasTexture(draw) {
        const cv = document.createElement('canvas');
        cv.width = cv.height = 512;
        draw(cv.getContext('2d'));
        const t = new THREE.CanvasTexture(cv);
        t.colorSpace = THREE.SRGBColorSpace;
        t.anisotropy = 4;
        return track(t);
      }
      const cremaTex = canvasTexture((c) => {
        const g = c.createRadialGradient(256, 256, 20, 256, 256, 256);
        g.addColorStop(0, '#d79a5c'); g.addColorStop(0.55, '#b06a32'); g.addColorStop(0.85, '#7a3f18'); g.addColorStop(1, '#4a2410');
        c.fillStyle = g; c.fillRect(0, 0, 512, 512);
        for (let i = 0; i < 900; i++) {           // kaplan desenli krema benekleri
          const a = Math.random() * Math.PI * 2; const r = Math.random() * 240;
          c.fillStyle = `rgba(${Math.random() < 0.5 ? '90,40,15' : '240,190,130'},${0.08 + Math.random() * 0.12})`;
          c.beginPath(); c.ellipse(256 + Math.cos(a) * r, 256 + Math.sin(a) * r, 3 + Math.random() * 8, 1.5 + Math.random() * 3, a, 0, Math.PI * 2); c.fill();
        }
      });
      const heartTex = canvasTexture((c) => {
        const g = c.createRadialGradient(256, 256, 40, 256, 256, 256);
        g.addColorStop(0, '#c98a50'); g.addColorStop(0.8, '#9a5a2a'); g.addColorStop(1, '#6a3618');
        c.fillStyle = g; c.fillRect(0, 0, 512, 512);
        c.fillStyle = '#fbf1e2';
        c.beginPath();                              // latte art kalbi
        c.moveTo(256, 380);
        c.bezierCurveTo(120, 300, 110, 170, 200, 160);
        c.bezierCurveTo(240, 156, 256, 190, 256, 215);
        c.bezierCurveTo(256, 190, 272, 156, 312, 160);
        c.bezierCurveTo(402, 170, 392, 300, 256, 380);
        c.fill();
        c.strokeStyle = 'rgba(160,100,50,.55)'; c.lineWidth = 6;
        c.beginPath(); c.moveTo(256, 120); c.lineTo(256, 380); c.stroke();
      });

      const noisetteTex = canvasTexture((c) => {     // fındık rengi yüzey, ortada bir damla süt
        const g = c.createRadialGradient(256, 256, 10, 256, 256, 256);
        g.addColorStop(0, '#e9c9a0'); g.addColorStop(0.28, '#c99662'); g.addColorStop(0.7, '#a06a38'); g.addColorStop(1, '#6e4220');
        c.fillStyle = g; c.fillRect(0, 0, 512, 512);
        for (let i = 0; i < 700; i++) {
          const a = Math.random() * Math.PI * 2; const r = 60 + Math.random() * 190;
          c.fillStyle = `rgba(${Math.random() < 0.5 ? '120,70,30' : '245,215,175'},${0.06 + Math.random() * 0.1})`;
          c.beginPath(); c.ellipse(256 + Math.cos(a) * r, 256 + Math.sin(a) * r, 2 + Math.random() * 6, 1 + Math.random() * 2, a, 0, Math.PI * 2); c.fill();
        }
        c.strokeStyle = 'rgba(250,232,205,.5)'; c.lineWidth = 7;
        c.beginPath(); c.ellipse(256, 256, 58, 52, 0.3, 0, Math.PI * 2); c.stroke();
      });

      const product = new THREE.Group();
      sBg.add(product);

      const cupGroup = new THREE.Group();
      const cupMat = track(new THREE.MeshPhysicalMaterial({ color: FLAVORS.espresso.cup, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.06, side: THREE.DoubleSide }));
      const rimMat = track(new THREE.MeshStandardMaterial({ color: FLAVORS.espresso.rim, metalness: 0.85, roughness: 0.25 }));
      const saucerMat = track(new THREE.MeshPhysicalMaterial({ color: 0xf2e9dc, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.08, side: THREE.DoubleSide }));
      const V2 = (x, y) => new THREE.Vector2(x, y);
      const seg = low ? 40 : 72;
      const cupProfile = [V2(0, 0), V2(0.58, 0), V2(0.62, 0.05), V2(0.64, 0.12), V2(0.8, 0.34), V2(0.93, 0.64), V2(1.0, 0.94), V2(1.03, 1.12), V2(1.05, 1.17),
        V2(1.0, 1.17), V2(0.97, 1.1), V2(0.9, 0.8), V2(0.78, 0.46), V2(0.58, 0.2), V2(0, 0.18)];
      cupGroup.add(new THREE.Mesh(track(new THREE.LatheGeometry(cupProfile, seg)), cupMat));
      const rim = new THREE.Mesh(track(new THREE.TorusGeometry(1.025, 0.028, 10, seg)), rimMat);
      rim.rotation.x = Math.PI / 2; rim.position.y = 1.17;
      cupGroup.add(rim);
      const surfaceMat = track(new THREE.MeshStandardMaterial({ map: cremaTex, roughness: 0.35 }));
      const surface = new THREE.Mesh(track(new THREE.CircleGeometry(0.95, seg)), surfaceMat);
      surface.rotation.x = -Math.PI / 2; surface.position.y = 1.02;
      cupGroup.add(surface);
      const handle = new THREE.Mesh(track(new THREE.TorusGeometry(0.3, 0.075, 12, 28, Math.PI * 1.25)), cupMat);
      handle.position.set(1.0, 0.66, 0); handle.rotation.z = -Math.PI * 0.62;
      cupGroup.add(handle);
      const saucerProfile = [V2(0, 0), V2(0.9, 0.01), V2(1.35, 0.06), V2(1.55, 0.16), V2(1.6, 0.2), V2(1.52, 0.19), V2(1.3, 0.11), V2(0.75, 0.07), V2(0, 0.07)];
      const saucer = new THREE.Mesh(track(new THREE.LatheGeometry(saucerProfile, seg)), saucerMat);
      saucer.position.y = -0.07;
      cupGroup.add(saucer);
      cupGroup.position.y = -0.55;
      product.add(cupGroup);

      /* ---------- Pasta dilimi (vişneli cheesecake) ---------- */
      const cakeGroup = new THREE.Group();
      function sector(r, a) {
        const sh = new THREE.Shape();
        sh.moveTo(0, 0); sh.lineTo(r, 0); sh.absarc(0, 0, r, 0, a, false); sh.lineTo(0, 0);
        return sh;
      }
      const ang = Math.PI / 3.2;
      const layer = (r, depth, color, y, extra) => {
        const geo = track(new THREE.ExtrudeGeometry(sector(r, ang), { depth, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 3, curveSegments: 24 }));
        const m = new THREE.Mesh(geo, track(new THREE.MeshPhysicalMaterial(Object.assign({ color, roughness: 0.6 }, extra || {}))));
        m.rotation.x = -Math.PI / 2; m.position.y = y;
        cakeGroup.add(m);
        return m;
      };
      layer(1.6, 0.16, 0x8a5428, 0);                                    // bisküvi taban
      layer(1.6, 0.78, 0xf3e3c3, 0.17);                                 // krem peynir
      layer(1.62, 0.05, 0x5a2a14, 0.96, { roughness: 0.8 });            // yanık yüzey
      layer(1.5, 0.1, 0x8e0d27, 1.02, { roughness: 0.12, clearcoat: 1 }); // vişne sosu
      const cakeCherries = [];
      [[0.55, 0.32], [0.95, 0.5]].forEach(([x, z]) => {
        const c = new THREE.Group();
        const b = new THREE.Mesh(G.cherry, M.cherry); b.scale.setScalar(0.85);
        c.add(b, new THREE.Mesh(G.stem, M.stem));
        c.scale.setScalar(0.17);
        c.position.set(x, 1.26, -z);
        cakeGroup.add(c);
        cakeCherries.push(c);
      });
      const plate = new THREE.Mesh(saucer.geometry, saucerMat);
      plate.scale.set(1.25, 1, 1.25);
      plate.position.set(0.7, -0.07, -0.35);
      cakeGroup.add(plate);
      const cakeWrap = new THREE.Group();
      cakeGroup.position.set(-0.7, -0.6, 0.35);
      cakeWrap.add(cakeGroup);
      cakeWrap.visible = false;
      product.add(cakeWrap);

      /* Ortak yardımcılar: köşeleri yuvarlatılmış dikdörtgen ve onu yukarı doğru uzatan katman */
      function roundedRect(w, h, r) {
        const s = new THREE.Shape();
        const x = -w / 2, y = -h / 2;
        s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
        s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
        s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
        s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
        return s;
      }
      function slab(shape, depth, bevel) {
        const g = track(new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 3, curveSegments: 8 }));
        g.rotateX(-Math.PI / 2);                     // kalınlık +y yönünde
        return g;
      }
      const phys = (o) => track(new THREE.MeshPhysicalMaterial(o));

      /* ---------- Türk kahvesi: lale fincan, bakır zarf, köpük, lokum ---------- */
      const turkGroup = new THREE.Group();
      const porcelainMat = phys({ color: 0xf7f1e8, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.06, side: THREE.DoubleSide });
      const copperTex = canvasTexture((c) => {
        c.fillStyle = '#b8743a'; c.fillRect(0, 0, 512, 512);
        c.strokeStyle = 'rgba(70,30,10,.55)'; c.lineWidth = 5;
        for (let x = -512; x < 1024; x += 64) {               // kakma desen: çapraz baklava dilimleri
          c.beginPath(); c.moveTo(x, 0); c.lineTo(x + 512, 512); c.stroke();
          c.beginPath(); c.moveTo(x + 512, 0); c.lineTo(x, 512); c.stroke();
        }
        c.fillStyle = 'rgba(255,215,160,.35)';
        for (let i = 0; i < 64; i++) { c.beginPath(); c.arc((i % 8) * 64 + 32, Math.floor(i / 8) * 64 + 32, 7, 0, Math.PI * 2); c.fill(); }
      });
      copperTex.wrapS = copperTex.wrapT = THREE.RepeatWrapping;
      copperTex.repeat.set(3, 1);
      const copperMat = track(new THREE.MeshStandardMaterial({ color: 0xffffff, map: copperTex, metalness: 0.85, roughness: 0.32 }));
      const goldMat = track(new THREE.MeshStandardMaterial({ color: 0xd9a45b, metalness: 0.9, roughness: 0.25 }));
      const foamTex = canvasTexture((c) => {
        const g = c.createRadialGradient(256, 256, 10, 256, 256, 256);
        g.addColorStop(0, '#b67a45'); g.addColorStop(0.7, '#94582c'); g.addColorStop(1, '#5c3015');
        c.fillStyle = g; c.fillRect(0, 0, 512, 512);
        for (let i = 0; i < 1400; i++) {                     // ince köpük kabarcıkları
          const a = Math.random() * Math.PI * 2; const r = Math.sqrt(Math.random()) * 250; const s = 1 + Math.random() * 5;
          c.strokeStyle = `rgba(230,190,140,${0.12 + Math.random() * 0.25})`; c.lineWidth = 1.2;
          c.beginPath(); c.arc(256 + Math.cos(a) * r, 256 + Math.sin(a) * r, s, 0, Math.PI * 2); c.stroke();
        }
      });
      const turkProfile = [V2(0, 0), V2(0.36, 0), V2(0.4, 0.05), V2(0.42, 0.18), V2(0.5, 0.55), V2(0.6, 0.95), V2(0.66, 1.2), V2(0.68, 1.28),
        V2(0.64, 1.28), V2(0.62, 1.2), V2(0.56, 0.95), V2(0.46, 0.55), V2(0.38, 0.22), V2(0, 0.2)];
      turkGroup.add(new THREE.Mesh(track(new THREE.LatheGeometry(turkProfile, seg)), porcelainMat));
      const band = new THREE.Mesh(track(new THREE.CylinderGeometry(0.588, 0.5, 0.36, seg, 1, true)), copperMat);
      band.position.y = 0.68;
      turkGroup.add(band);
      [0.5, 0.86].forEach((y, i) => {
        const t = new THREE.Mesh(track(new THREE.TorusGeometry(i ? 0.59 : 0.502, 0.018, 8, seg)), goldMat);
        t.rotation.x = Math.PI / 2; t.position.y = y;
        turkGroup.add(t);
      });
      const turkRim = new THREE.Mesh(track(new THREE.TorusGeometry(0.665, 0.02, 8, seg)), goldMat);
      turkRim.rotation.x = Math.PI / 2; turkRim.position.y = 1.28;
      turkGroup.add(turkRim);
      const foam = new THREE.Mesh(track(new THREE.CircleGeometry(0.625, seg)), track(new THREE.MeshStandardMaterial({ map: foamTex, roughness: 0.55 })));
      foam.rotation.x = -Math.PI / 2; foam.position.y = 1.2;
      turkGroup.add(foam);
      const turkHandle = new THREE.Mesh(track(new THREE.TorusGeometry(0.2, 0.05, 10, 24, Math.PI * 1.25)), porcelainMat);
      turkHandle.position.set(0.63, 0.82, 0); turkHandle.rotation.z = -Math.PI * 0.62;
      turkGroup.add(turkHandle);
      const turkSaucer = new THREE.Mesh(saucer.geometry, copperMat);
      turkSaucer.scale.set(0.88, 1, 0.88); turkSaucer.position.y = -0.07;
      turkGroup.add(turkSaucer);
      const lokumGeo = slab(roundedRect(0.3, 0.3, 0.06), 0.24, 0.04);
      const lokumMat = phys({ color: 0xf3b3c4, roughness: 0.92, sheen: 1, sheenColor: 0xffffff, sheenRoughness: 0.7 });
      [[0.92, 0.42, 0.4], [0.62, 0.86, -0.3]].forEach(([x, z, r]) => {
        const l = new THREE.Mesh(lokumGeo, lokumMat);
        l.position.set(x, 0, z); l.rotation.y = r;
        turkGroup.add(l);
      });
      turkGroup.position.y = -0.6;
      product.add(turkGroup);

      /* ---------- Kruvasan: hilal boyunca dizilmiş, ortası kabarık kıvrımlar ---------- */
      const croissantGroup = new THREE.Group();
      const croSegGeo = (() => {
        const g = new THREE.SphereGeometry(1, low ? 20 : 32, low ? 14 : 22);
        const p = g.attributes.position;
        const v = new THREE.Vector3();
        const colors = [];
        for (let i = 0; i < p.count; i++) {
          v.fromBufferAttribute(p, i);
          const k = 1 + 0.035 * noise3(v.x * 5, v.y * 5, v.z * 5);  // tereyağlı katmanların pürüzü
          p.setXYZ(i, v.x * k, v.y * k, v.z * k);
          const top = THREE.MathUtils.smoothstep(v.y, -0.4, 0.9);
          pushRGB(colors, 0.94 - 0.36 * top, 0.68 - 0.42 * top, 0.3 - 0.24 * top);
        }
        g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
        g.computeVertexNormals();
        return track(g);
      })();
      const croMat = phys({ color: 0xffffff, vertexColors: true, roughness: 0.4, clearcoat: 0.6, clearcoatRoughness: 0.3, sheen: 0.5, sheenColor: 0xffc77a });
      const croN = low ? 9 : 13;
      const croR = 0.95;
      for (let i = 0; i < croN; i++) {
        const t = i / (croN - 1);
        const a = -1.55 + 3.1 * t;                               // daha kapalı bir hilal
        const bulge = Math.pow(Math.sin(Math.PI * t), 1.35);
        const w = 0.09 + 0.5 * bulge;                            // uçlar ince ve sivri
        const m = new THREE.Mesh(croSegGeo, croMat);
        m.scale.set(0.17 + 0.07 * bulge, w * 0.82, w * 1.08);
        m.position.set(Math.sin(a) * croR * 1.12, w * 0.7 + 0.03, (-Math.cos(a) + 0.45) * croR);
        // kıvrımlar ortadan uçlara doğru "V" biçiminde çapraz durur
        m.rotation.set(0, -a + (t < 0.5 ? 0.32 : -0.32) * (1 - bulge * 0.6), 0);
        croissantGroup.add(m);
      }
      const croPlate = new THREE.Mesh(saucer.geometry, saucerMat);
      croPlate.scale.set(1.05, 1, 1.05); croPlate.position.y = -0.07;
      croissantGroup.add(croPlate);
      croissantGroup.position.y = -0.4;
      product.add(croissantGroup);

      /* ---------- Baklava: ince yufka katları, fıstık iç, şerbetli üst ---------- */
      const baklavaGroup = new THREE.Group();
      const sliceShape = roundedRect(0.78, 0.78, 0.05);
      const thinGeo = slab(sliceShape, 0.035, 0.012);
      const fillGeo = slab(sliceShape, 0.13, 0.015);
      const topGeo = slab(sliceShape, 0.05, 0.02);
      const yufkaA = phys({ color: 0xd99a3c, roughness: 0.55, clearcoat: 0.5, clearcoatRoughness: 0.3 });
      const yufkaB = phys({ color: 0xeec67e, roughness: 0.6 });
      const fillMat = phys({ color: 0x6f9a22, roughness: 0.9 });
      const syrupMat = phys({ color: 0xc8832a, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.05 });
      const pistMat = phys({ color: 0x86b032, roughness: 0.95 });
      const moundGeo = (() => {
        const g = new THREE.SphereGeometry(1, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2);
        const p = g.attributes.position;
        const v = new THREE.Vector3();
        for (let i = 0; i < p.count; i++) {
          v.fromBufferAttribute(p, i);
          const k = 1 + 0.18 * (hash(v.x, v.y, v.z) - 0.5);
          p.setXYZ(i, v.x * k, v.y * k, v.z * k);
        }
        g.computeVertexNormals();
        return track(g);
      })();
      const slice = new THREE.Group();
      let yy = 0;
      const addLayer = (geo, mat, h, inset) => {
        const m = new THREE.Mesh(geo, mat);
        m.position.y = yy; m.scale.set(inset, 1, inset);
        slice.add(m);
        yy += h;
      };
      for (let i = 0; i < 5; i++) addLayer(thinGeo, i % 2 ? yufkaB : yufkaA, 0.05, i % 2 ? 0.975 : 1);
      addLayer(fillGeo, fillMat, 0.16, 0.985);
      for (let i = 0; i < 4; i++) addLayer(thinGeo, i % 2 ? yufkaA : yufkaB, 0.05, i % 2 ? 1 : 0.975);
      addLayer(topGeo, syrupMat, 0.08, 1);
      const mound = new THREE.Mesh(moundGeo, pistMat);
      mound.scale.set(0.24, 0.08, 0.24); mound.position.y = yy - 0.005;
      slice.add(mound);
      for (let i = 0; i < 7; i++) {                            // dökülmüş fıstık tozu
        const c = new THREE.Mesh(G.crumb, pistMat);
        const a = i * 0.9; const r = 0.12 + (i % 3) * 0.06;
        c.scale.setScalar(0.025 + (i % 2) * 0.01);
        c.position.set(Math.cos(a) * r, yy + 0.02, Math.sin(a) * r);
        slice.add(c);
      }
      [[-0.46, 0.34, 0.2], [0.48, 0.36, -0.15], [0.02, -0.44, Math.PI / 4]].forEach(([x, z, r]) => {
        const s = slice.clone();
        s.position.set(x, 0.04, z); s.rotation.y = r;
        baklavaGroup.add(s);
      });
      const bakPlate = new THREE.Mesh(saucer.geometry, saucerMat);
      bakPlate.scale.set(1.15, 1, 1.15); bakPlate.position.y = -0.07;
      baklavaGroup.add(bakPlate);
      baklavaGroup.position.y = -0.45;
      product.add(baklavaGroup);

      /* ---------- Brownie: iki kat, çatlak parlak kabuk, ceviz, çikolata sosu ---------- */
      const brownieGroup = new THREE.Group();
      const brBodyGeo = slab(roundedRect(1.1, 1.1, 0.06), 0.44, 0.04);
      const brBodyMat = track(new THREE.MeshStandardMaterial({ color: 0x3b1d10, roughness: 0.9 }));
      const crustGeo = (() => {
        const n = low ? 24 : 40;
        const g = new THREE.PlaneGeometry(1.1, 1.1, n, n);
        g.rotateX(-Math.PI / 2);
        const p = g.attributes.position;
        const colors = [];
        for (let i = 0; i < p.count; i++) {
          const x = p.getX(i), z = p.getZ(i);
          const c = Math.abs(Math.sin(x * 9 + Math.sin(z * 7) * 1.5) * Math.sin(z * 8 + Math.sin(x * 6) * 1.2));
          const crack = 1 - THREE.MathUtils.smoothstep(c, 0, 0.18);
          const edge = Math.max(Math.abs(x), Math.abs(z)) / 0.55;
          p.setY(i, 0.025 * noise3(x * 4, 0, z * 4) - 0.03 * crack - 0.03 * Math.pow(edge, 6));
          pushRGB(colors, 0.33 - 0.2 * crack, 0.19 - 0.12 * crack, 0.12 - 0.08 * crack);
        }
        g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
        g.computeVertexNormals();
        return track(g);
      })();
      const crustMat = phys({ color: 0xffffff, vertexColors: true, roughness: 0.38, clearcoat: 0.8, clearcoatRoughness: 0.25 });
      const walnutMat = phys({ color: 0x9a6a35, roughness: 0.75 });
      function brownie() {
        const b = new THREE.Group();
        b.add(new THREE.Mesh(brBodyGeo, brBodyMat));
        const crust = new THREE.Mesh(crustGeo, crustMat);
        crust.position.y = 0.49;
        b.add(crust);
        return b;
      }
      const brLow = brownie();
      const brTop = brownie();
      brTop.position.set(0.06, 0.53, -0.04); brTop.rotation.y = 0.38;
      [[0.18, 0.22], [-0.25, -0.12], [0.05, -0.3]].forEach(([x, z], i) => {
        const w = new THREE.Mesh(G.crumb, walnutMat);
        w.scale.set(0.12, 0.09, 0.1); w.position.set(x, 0.52, z); w.rotation.y = i;
        brTop.add(w);
      });
      const drizzlePts = [];
      for (let i = 0; i <= 8; i++) drizzlePts.push(new THREE.Vector3(-0.5 + i * 0.125, 0.53, (i % 2 ? 0.38 : -0.38) + Math.sin(i) * 0.05));
      const drizzle = new THREE.Mesh(track(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(drizzlePts), 64, 0.022, 6, false)), M.choco);
      brTop.add(drizzle);
      brownieGroup.add(brLow, brTop);
      const brPlate = new THREE.Mesh(saucer.geometry, saucerMat);
      brPlate.scale.set(1.1, 1, 1.1); brPlate.position.y = -0.07;
      brownieGroup.add(brPlate);
      brownieGroup.position.y = -0.55;
      product.add(brownieGroup);

      const productGroups = { cup: cupGroup, cake: cakeWrap, turk: turkGroup, croissant: croissantGroup, baklava: baklavaGroup, brownie: brownieGroup };

      /* ---------- Fincandan yükselen buhar ---------- */
      const steamTex = canvasTexture((c) => {
        const g = c.createRadialGradient(256, 256, 0, 256, 256, 256);
        g.addColorStop(0, 'rgba(255,245,230,.55)'); g.addColorStop(1, 'rgba(255,245,230,0)');
        c.fillStyle = g; c.fillRect(0, 0, 512, 512);
      });
      const steamGroup = new THREE.Group();
      steamGroup.position.y = -0.55;
      product.add(steamGroup);
      const puffs = [];
      for (let i = 0; i < (low ? 6 : 12); i++) {
        const sm = track(new THREE.SpriteMaterial({ map: steamTex, transparent: true, depthWrite: false, opacity: 0 }));
        const sp = new THREE.Sprite(sm);
        sp.userData.phase = i / (low ? 6 : 12);
        steamGroup.add(sp);
        puffs.push(sp);
      }

      /* ---------- Ürün görünümünü değiştir ---------- */
      function applyProduct(key) {
        const f = FLAVORS[key];
        Object.keys(productGroups).forEach((k) => { productGroups[k].visible = k === f.product; });
        steamGroup.visible = !!f.steam;
        if (f.product === 'cup') {
          cupMat.color.setHex(f.cup);
          rimMat.color.setHex(f.rim);
          rimMat.metalness = f.rim === 0xd9a45b ? 0.85 : 0.1;
          surfaceMat.map = f.surface === 'heart' ? heartTex : f.surface === 'noisette' ? noisetteTex : cremaTex;
          surfaceMat.needsUpdate = true;
        }
      }
      function applyObjects(key) {
        const f = FLAVORS[key];
        floaters.forEach((g) => {
          const kinds = g.userData.kinds;
          Object.keys(kinds).forEach((k) => { kinds[k].visible = k === f.object; });
        });
        if (f.bean) { M.beanFg.color.setHex(f.bean); M.beanBg.color.setHex(f.bean); }
      }

      /* ---------- Fare / dokunma ---------- */
      const mouse = { x: 0, y: 0, px: -9999, py: -9999 };
      const cur = { x: 0, y: 0 };
      const onMove = (e) => {
        const r = hero.getBoundingClientRect();
        mouse.x = (e.clientX - r.left) / r.width - 0.5;
        mouse.y = (e.clientY - r.top) / r.height - 0.5;
        mouse.px = e.clientX - r.left;
        mouse.py = e.clientY - r.top;
        wake();
      };
      hero.addEventListener('pointermove', onMove);
      hero.addEventListener('pointerleave', () => { mouse.px = mouse.py = -9999; mouse.x = mouse.y = 0; });

      /* ---------- Boyut ve yerleşim ---------- */
      let W = 1, H = 1;
      const anchor = { x: 0, y: 0, scale: 1 };
      const tmpV = new THREE.Vector3();
      const visibleH = (z) => 2 * Math.tan((camera.fov * Math.PI) / 360) * (camera.position.z - z);

      function layout() {
        const r = hero.getBoundingClientRect();
        W = Math.max(1, r.width); H = Math.max(1, r.height);
        [rBg, rFg].forEach((rr) => rr.setSize(W, H, false));
        camera.aspect = W / H;
        camera.updateProjectionMatrix();
        // Ürün, #hero-anchor kutusunun ortasına yerleşir
        const a = el.anchor.getBoundingClientRect();
        const cx = (a.left - r.left + a.width / 2) / W - 0.5;
        const cy = (a.top - r.top + a.height / 2) / H - 0.5;
        const vh0 = visibleH(0);
        const pxPerUnit = H / vh0;
        anchor.x = cx * vh0 * camera.aspect;
        anchor.y = -cy * vh0;
        anchor.scale = Math.min(a.height * 0.9, a.width * 1.0) / (pxPerUnit * 3.1);
        floaters.forEach((g) => {
          const d = g.userData;
          const vh = visibleH(d.z);
          d.baseX = (d.u - 0.5) * vh * camera.aspect;
          d.baseY = (0.5 - d.v) * vh;
          d.ppu = H / vh;
          // piksel cinsinden boyut masaüstüyle orantılı kalsın; dar ekranda küçülsün
          const k = Math.min(1.2, Math.max(0.42, Math.min(W / 1440, H / 900)));
          const s = d.size * (900 / H) * k;
          d.scale = s;
        });
        renderAll();
      }
      const ro = new ResizeObserver(layout);
      ro.observe(hero);
      ro.observe(el.anchor);

      /* ---------- Basit tween (GSAP yerine) ---------- */
      const tweens = new Set();
      const ease = {
        in: (p) => p * p * p,
        inOut: (p) => (p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2),
        backOut: (p, s = 1.4) => 1 + (s + 1) * Math.pow(p - 1, 3) + s * Math.pow(p - 1, 2)
      };
      function tween(dur, fn, update, done, delay) {
        tweens.add({ t0: performance.now() + (delay || 0) * 1000, dur: dur * 1000, fn, update, done });
        wake();
      }

      /* ---------- Açılış: çekirdekler fincandan saçılarak gelir ---------- */
      function intro() {
        floaters.forEach((g, i) => {
          const d = g.userData;
          if (!state.playing) { d.intro = 1; return; }
          d.intro = 0;
          tween(1.4, ease.backOut, (p) => { d.intro = p; }, null, 0.2 + i * 0.06);
        });
      }

      /* ---------- Ürün değiştirme koreografisi ---------- */
      let spin = 0;
      function switchTo(key, onPeak) {
        const instant = !state.playing;
        if (instant) {
          applyProduct(key); applyObjects(key); onPeak();
          floaters.forEach((g) => { g.userData.u = clamp(g.userData.u + (Math.random() - 0.5) * 0.12); g.userData.v = clamp(g.userData.v + (Math.random() - 0.5) * 0.12); });
          layout();
          return;
        }
        state.switching = true;
        hero.classList.add('is-switching');
        // 1) Ürün hızlanarak döner ve bulanıklaşır
        tween(0.6, ease.in, (p) => { spin = p * Math.PI * 2; el.bgHost.style.filter = `blur(${p * 12}px)`; }, () => {
          // 2) En hızlı anında ürün değişir
          applyProduct(key);
          onPeak();
          tween(1.5, (p) => ease.backOut(p, 0.7), (p) => { spin = Math.PI * 2 + p * Math.PI * 2; el.bgHost.style.filter = `blur(${(1 - p) * 12}px)`; }, () => {
            spin = 0;
            el.bgHost.style.filter = '';
          });
        });
        // 3) Nesneler merkeze çekilir, değişir, yeniden saçılır
        let finished = 0;
        floaters.forEach((g) => {
          const d = g.userData;
          d.swap = { k: 0 };
          tween(0.5, ease.in, (p) => { d.swap.k = p; }, () => {
            if (d === floaters[0].userData) applyObjects(key);
            d.u = clamp(d.u + (Math.random() - 0.5) * 0.16);
            d.v = clamp(d.v + (Math.random() - 0.5) * 0.16);
            const vh = visibleH(d.z);
            d.baseX = (d.u - 0.5) * vh * camera.aspect;
            d.baseY = (0.5 - d.v) * vh;
            tween(0.9, (p) => ease.backOut(p, 1.5), (p) => { d.swap.k = 1 - p; }, () => {
              d.swap = null;
              if (++finished === floaters.length) {
                state.switching = false;
                hero.classList.remove('is-switching');
              }
            });
          });
        });
      }
      const clamp = (v) => Math.min(0.94, Math.max(0.06, v));

      /* ---------- Döngü ---------- */
      let raf = 0;
      let last = performance.now();
      let time = 0;
      let inView = true;

      function renderAll() {
        rBg.render(sBg, camera);
        rFg.render(sFg, camera);
      }

      function frame(now) {
        raf = 0;
        const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
        last = now;
        const playing = state.playing;
        if (playing) time += dt;

        // Tweens
        tweens.forEach((t) => {
          if (now < t.t0) return;
          const p = Math.min(1, (now - t.t0) / t.dur);
          t.update(t.fn(p));
          if (p >= 1) { tweens.delete(t); if (t.done) t.done(); }
        });

        // İmleç yumuşatma
        cur.x += (mouse.x - cur.x) * 0.05;
        cur.y += (mouse.y - cur.y) * 0.05;

        // Ürün: imlece doğru eğilir + değiştirme dönüşü + hafif süzülme
        product.position.set(anchor.x, anchor.y + (playing ? Math.sin(time * (Math.PI * 2 / 6)) * 0.12 : 0), 0);
        product.scale.setScalar(anchor.scale);
        product.rotation.set(0.42 + cur.y * 0.35, -0.5 + cur.x * 0.9 + spin, 0.06);

        // Buhar
        puffs.forEach((s) => {
          const f = (s.userData.phase + time * 0.18) % 1;
          s.position.set(Math.sin(f * 6 + s.userData.phase * 9) * 0.25, 1.25 + f * 2.2, Math.cos(f * 4) * 0.15);
          s.scale.setScalar(0.5 + f * 1.4);
          s.material.opacity = playing ? 0.55 * Math.sin(Math.PI * f) : 0.18 * Math.sin(Math.PI * f);
        });

        // Paralaks
        fgGroupOffset.set(cur.x * 0.45, -cur.y * 0.45);

        // Uçuşan nesneler: süzülme + imleçten kaçma
        floaters.forEach((g) => {
          const d = g.userData;
          const vh = visibleH(d.z);
          const ppu = H / vh;
          const par = d.isFg ? fgGroupOffset : { x: -cur.x * 0.25, y: cur.y * 0.25 };
          // ekrandaki konumu
          const sx = W / 2 + (d.baseX + par.x) * ppu;
          const sy = H / 2 - (d.baseY + par.y) * ppu;
          let tx = 0, ty = 0, speed = 1;
          if (playing && !state.switching) {
            const dx = mouse.px - sx, dy = mouse.py - sy;
            const dist = Math.hypot(dx, dy);
            if (dist < 400 && dist > 0.001) {
              const force = (400 - dist) / 400;
              tx = (dx / dist) * force * -110;
              ty = (dy / dist) * force * -110;
              speed = 1 + force * 5;
            }
          }
          d.rx += (tx - d.rx) * 0.1;
          d.ry += (ty - d.ry) * 0.1;
          if (playing) d.angle += 0.004 * speed;

          const phase = (time + d.phase) * (Math.PI * 2 / d.dur);
          const floatY = playing ? Math.sin(phase) * 15 : 0;
          let x = d.baseX + par.x + d.rx / ppu;
          let y = d.baseY + par.y - (d.ry + floatY) / ppu;
          let s = d.scale;

          // açılış ve değiştirme: ürünün merkezine doğru çekilme
          const pull = Math.max(d.swap ? d.swap.k : 0, 1 - d.intro);
          if (pull > 0) {
            x += (anchor.x - x) * pull;
            y += (anchor.y - y) * pull;
            s *= Math.max(0.05, 1 - pull * 0.95);
          }
          g.position.set(x, y, d.z);
          g.scale.setScalar(s);
          tmpV.copy(d.spin).multiplyScalar(d.angle);
          g.rotation.set(tmpV.x + Math.cos(phase) * 0.1, tmpV.y, tmpV.z);
        });

        renderAll();

        const busy = tweens.size > 0 || Math.abs(mouse.x - cur.x) > 0.001 || Math.abs(mouse.y - cur.y) > 0.001;
        if ((playing || busy) && inView && !document.hidden) raf = requestAnimationFrame(frame);
      }

      function wake() {
        if (!raf && inView && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(frame); }
      }

      const io = new IntersectionObserver((en) => { inView = en[0].isIntersecting; if (inView) wake(); });
      io.observe(hero);
      const onVis = () => { if (!document.hidden) wake(); };
      document.addEventListener('visibilitychange', onVis);

      applyProduct(state.flavor);
      applyObjects(state.flavor);
      layout();
      intro();
      wake();

      return {
        wake,
        switchTo,
        dispose() {
          cancelAnimationFrame(raf);
          ro.disconnect(); io.disconnect();
          document.removeEventListener('visibilitychange', onVis);
          disposables.forEach((x) => x.dispose && x.dispose());
          [rBg, rFg].forEach((r) => { r.dispose(); r.domElement.remove(); });
        }
      };
    }
  });
})();
