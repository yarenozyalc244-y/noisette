/* =========================================================
   Noisette Kahve & Tatlı — Değer kartlarındaki canlı 3D nesneler
   Kullanım: <span data-icon3d="cup">yedek SVG</span>
   Türler: cup (fincan + dönen çekirdekler), croissant (kruvasan + kırıntılar),
           table (iki sandalyeli masa + fincan), sprout (saksıda fide),
           refill (kapaklı kupa + dönen ok halkası), heart (atan kalp).
   - Hepsi kodla modellenir (dışarıdan model yok); Three.js hero ile aynı
     sürümden, yalnızca sayfada [data-icon3d] varsa tembel yüklenir.
   - Tek bir WebGL çizici tüm ikonları sırayla çizer, sonucu her ikonun kendi
     küçük tuvaline kopyalar. Yalnızca ekranda görünen ikonlar canlanır.
   - Kart üzerine gelince / odaklanınca nesne zıplar ve hızlı döner.
   - Hareket azaltma ya da "Animasyonu durdur" açıksa tek kare, sabit.
   - WebGL ya da Three.js yoksa içindeki SVG çizim olduğu gibi kalır.
   Dekoratiftir (aria-hidden); anlamı kart başlığı ve metni taşır.
   ========================================================= */
(function () {
  'use strict';

  const URLS = [
    'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js',
    'https://unpkg.com/three@0.160.0/build/three.module.js'
  ];
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const SIZE = 140; // CSS piksel

  let userPaused = false;
  const C = window.CAFE || (window.CAFE = {});
  let onPause = () => {};
  C.icons3d = { setPaused(v) { userPaused = !!v; onPause(); } };

  async function loadThree() {
    let last;
    for (const u of URLS) { try { return await import(u); } catch (e) { last = e; } }
    throw last;
  }

  async function start(hosts) {
    const THREE = await loadThree();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const px = Math.round(SIZE * dpr);
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    renderer.setPixelRatio(1);
    renderer.setSize(px, px, false);
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;

    /* Stüdyo ışığı (hero ile aynı yaklaşım) */
    const scene = new THREE.Scene();
    {
      const env = new THREE.Scene();
      env.add(new THREE.Mesh(new THREE.BoxGeometry(10, 10, 10), new THREE.MeshBasicMaterial({ color: 0x3a2a20, side: THREE.BackSide })));
      const panel = (w, h, x, y, z, c) => {
        const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide }));
        m.position.set(x, y, z); m.lookAt(0, 0, 0); env.add(m);
      };
      panel(6, 2, 0, 4.5, 0, 0xffffff);
      panel(3, 4, -4.5, 1, 2, 0xffd9a8);
      panel(3, 4, 4.5, 0.5, -1, 0xfff4e6);
      const pm = new THREE.PMREMGenerator(renderer);
      scene.environment = pm.fromScene(env, 0.035).texture;
      pm.dispose();
    }
    scene.add(new THREE.HemisphereLight(0xffe7c7, 0x2a140a, 0.7));
    const key = new THREE.DirectionalLight(0xfff1dc, 2.3); key.position.set(3, 5, 6); scene.add(key);
    const rim = new THREE.DirectionalLight(0xffb066, 1.5); rim.position.set(-5, 2, -4); scene.add(rim);

    const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 50);
    camera.position.set(0, 1.2, 4.6);
    camera.lookAt(0, 0.15, 0);

    const phys = (o) => new THREE.MeshPhysicalMaterial(Object.assign({ roughness: 0.4, clearcoat: 0.4, clearcoatRoughness: 0.3 }, o));
    const V2 = (x, y) => new THREE.Vector2(x, y);
    const mesh = (g, m) => { const x = new THREE.Mesh(g, m); return x; };

    /* ---------- Modeller ---------- */
    const porcelain = phys({ color: 0xf6efe6, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.05, side: THREE.DoubleSide });
    const gold = new THREE.MeshStandardMaterial({ color: 0xd9a45b, metalness: 0.85, roughness: 0.25 });
    const coffee = phys({ color: 0x8a5228, roughness: 0.3, clearcoat: 0.8 });
    const beanMat = phys({ color: 0xffffff, vertexColors: true, roughness: 0.42, clearcoat: 0.55, clearcoatRoughness: 0.25 });
    const wood = phys({ color: 0x9a6438, roughness: 0.55, clearcoat: 0.25 });

    /* Kahve çekirdeği: tek parça gövde. Bir yüzü basık, basık yüzün ortasında
       hafif S çizen bir oluk gövdeye oyulur; oluk köşe renkleriyle koyulaşır.
       (Eskiden yarık gövdenin dışında ayrı bir halkaydı ve dışarı taşıyordu.) */
    let beanGeo = null;
    function beanGeometry() {
      if (beanGeo) return beanGeo;
      const geo = new THREE.SphereGeometry(1, 40, 28);
      const pos = geo.attributes.position;
      const colors = new Float32Array(pos.count * 3);
      const base = new THREE.Color(0x6b3a1c), groove = new THREE.Color(0x1e0d05), c = new THREE.Color();
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
        const flat = y > 0 ? 0.5 : 1;                       // üst yüz basık
        const s = 0.16 * Math.sin(z * Math.PI);             // oluğun S eğrisi
        const g = y > 0 ? Math.exp(-Math.pow((x - s) / 0.17, 2)) * (1 - z * z) : 0;
        pos.setXYZ(i, x * 0.15, y * 0.11 * flat - g * 0.045, z * 0.21);
        c.copy(base).lerp(groove, Math.min(1, g * 1.25));
        colors[i * 3] = c.r; colors[i * 3 + 1] = c.g; colors[i * 3 + 2] = c.b;
      }
      geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      geo.computeVertexNormals();
      beanGeo = geo;
      return geo;
    }
    function bean() {
      const g = new THREE.Group();
      g.add(mesh(beanGeometry(), beanMat));
      return g;
    }

    function cup() {
      const g = new THREE.Group();
      const body = mesh(new THREE.LatheGeometry([V2(0, 0), V2(0.42, 0), V2(0.5, 0.06), V2(0.66, 0.55), V2(0.7, 0.82), V2(0.66, 0.82), V2(0.62, 0.58), V2(0.46, 0.1), V2(0, 0.1)], 48), porcelain);
      g.add(body);
      const rimRing = mesh(new THREE.TorusGeometry(0.68, 0.018, 8, 48), gold); rimRing.rotation.x = Math.PI / 2; rimRing.position.y = 0.82; g.add(rimRing);
      const top = mesh(new THREE.CircleGeometry(0.63, 40), coffee); top.rotation.x = -Math.PI / 2; top.position.y = 0.74; g.add(top);
      const crema = mesh(new THREE.TorusGeometry(0.22, 0.04, 8, 32), phys({ color: 0xe2b98a, roughness: 0.35 })); crema.rotation.x = Math.PI / 2; crema.position.y = 0.75; g.add(crema);
      const handle = mesh(new THREE.TorusGeometry(0.19, 0.055, 12, 24, Math.PI * 1.1), porcelain); handle.position.set(0.7, 0.45, 0); handle.rotation.z = -Math.PI / 2 - 0.1; g.add(handle);
      const saucer = mesh(new THREE.LatheGeometry([V2(0, 0), V2(0.9, 0.02), V2(1.05, 0.12), V2(1.0, 0.14), V2(0.5, 0.07), V2(0, 0.07)], 48), porcelain); saucer.position.y = -0.06; g.add(saucer);
      const orbit = new THREE.Group();
      // Yörünge fincan ağzı hizasında ve kadraj içinde: kenarda kesilmez, kulpa değmez
      const R = 0.95, Y = 0.98;
      for (let i = 0; i < 3; i++) { const b = bean(); const a = i * Math.PI * 2 / 3; b.position.set(Math.cos(a) * R, Y, Math.sin(a) * R); b.rotation.set(i * 1.3, i * 2, 0.4); orbit.add(b); }
      g.add(orbit);
      g.position.y = -0.3;
      return { g, update(t, k) { orbit.rotation.y = t * 0.9 * k; orbit.children.forEach((b, i) => { b.rotation.x += 0.02 * k; b.rotation.y += 0.012 * k; b.position.y = Y + Math.sin(t * 2 + i * 2) * 0.1; }); } };
    }

    function croissant() {
      const g = new THREE.Group();
      // Tek parça hilal gövde: hilal eğrisi boyunca bir tüp; kesit ortada kalın, uçlarda sivri.
      // Kesit yarıçapı kat sayısı kadar dalgalanır → enine kat olukları; oluklar ve uçlar koyu.
      const R = 0.8, SPAN = 1.65, BANDS = 7;
      const pts = [];
      for (let i = 0; i <= 40; i++) { const a = (i / 40 * 2 - 1) * SPAN; pts.push(new THREE.Vector3(Math.sin(a) * R, 0, Math.cos(a) * R - 0.45)); }
      const curve = new THREE.CatmullRomCurve3(pts);
      const TS = 160, RS = 28;
      const tube = new THREE.TubeGeometry(curve, TS, 1, RS, false);
      const pos = tube.attributes.position;
      const colors = [];
      const cHi = new THREE.Color(0xf0b968), cMid = new THREE.Color(0xb8732f), cLo = new THREE.Color(0x6a3512);
      const tmp = new THREE.Vector3(), ctr = new THREE.Vector3(), col = new THREE.Color();
      for (let i = 0; i <= TS; i++) {
        const u = i / TS;
        curve.getPointAt(u, ctr);
        const t = u * 2 - 1;
        const w = Math.pow(Math.max(0, 1 - t * t), 0.85);
        const ridge = Math.pow(Math.abs(Math.cos(u * Math.PI * BANDS)), 0.55); // 1 kat ortası, 0 oluk
        const rad = (0.035 + 0.37 * w) * (0.84 + 0.16 * ridge);
        for (let j = 0; j <= RS; j++) {
          const k = i * (RS + 1) + j;
          tmp.fromBufferAttribute(pos, k).sub(ctr);           // birim kesit
          const up = tmp.y;                                    // -1 alt … 1 üst
          tmp.multiplyScalar(rad);
          tmp.y *= up < 0 ? 0.45 : 0.82;                       // altı düz, üstü kubbe
          tmp.add(ctr);
          tmp.y += 0.36 * w * 0.45;
          pos.setXYZ(k, tmp.x, tmp.y, tmp.z);
          // Renk: üst ve kat ortası açık altın, oluk ve uçlar koyu, alt yüz hafif koyu
          col.copy(cMid).lerp(cHi, Math.max(0, up) * 0.9 * ridge).lerp(cLo, Math.min(1, (1 - ridge) * 0.8 + Math.abs(t) * 0.45 + (up < 0 ? 0.2 : 0)));
          colors.push(col.r, col.g, col.b);
        }
      }
      tube.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
      tube.computeVertexNormals();
      const body = mesh(tube, phys({ color: 0xffffff, vertexColors: true, roughness: 0.45, clearcoat: 0.8, clearcoatRoughness: 0.28 }));
      g.add(body);
      const crumbs = new THREE.Group();
      const crumbMat = phys({ color: 0xe6b673, roughness: 0.6 });
      for (let i = 0; i < 7; i++) {
        const c = mesh(new THREE.IcosahedronGeometry(0.06 + Math.random() * 0.04, 0), crumbMat);
        const a = i / 7 * Math.PI * 2;
        c.position.set(Math.cos(a) * 1.35, 0.4 + (i % 3) * 0.25, Math.sin(a) * 1.0);
        crumbs.add(c);
      }
      g.add(crumbs);
      g.rotation.x = 0.6;
      g.position.set(0, -0.05, 0.2);
      g.scale.setScalar(1.12);
      return { g, sway: true, update(t, k) { crumbs.rotation.y = -t * 0.7 * k; crumbs.children.forEach((c, i) => { c.rotation.x = t * 2 + i; c.position.y = 0.45 + Math.sin(t * 1.6 + i) * 0.22; }); } };
    }

    function table() {
      const g = new THREE.Group();
      const top = mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.08, 48), phys({ color: 0xece4da, roughness: 0.25, clearcoat: 1 })); top.position.y = 0.72; g.add(top);
      const edge = mesh(new THREE.TorusGeometry(0.9, 0.025, 8, 48), gold); edge.rotation.x = Math.PI / 2; edge.position.y = 0.72; g.add(edge);
      const leg = mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.72, 16), gold); leg.position.y = 0.36; g.add(leg);
      const base = mesh(new THREE.CylinderGeometry(0.38, 0.42, 0.05, 32), gold); base.position.y = 0.02; g.add(base);
      const chair = (x, ry) => {
        const c = new THREE.Group();
        const seat = mesh(new THREE.BoxGeometry(0.55, 0.07, 0.55), wood); seat.position.y = 0.48; c.add(seat);
        const back = mesh(new THREE.BoxGeometry(0.55, 0.55, 0.06), wood); back.position.set(0, 0.78, -0.25); c.add(back);
        [[-0.23, -0.23], [0.23, -0.23], [-0.23, 0.23], [0.23, 0.23]].forEach(([lx, lz]) => {
          const l = mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.48, 8), wood); l.position.set(lx, 0.24, lz); c.add(l);
        });
        c.position.x = x; c.rotation.y = ry; g.add(c);
      };
      chair(-1.2, Math.PI / 2); chair(1.2, -Math.PI / 2);
      const mini = mesh(new THREE.CylinderGeometry(0.15, 0.11, 0.2, 24), porcelain); mini.position.set(0.15, 0.86, 0.15); g.add(mini);
      const miniTop = mesh(new THREE.CircleGeometry(0.135, 24), coffee); miniTop.rotation.x = -Math.PI / 2; miniTop.position.set(0.15, 0.95, 0.15); g.add(miniTop);
      const steam = new THREE.Group();
      const steamMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.35, depthWrite: false });
      for (let i = 0; i < 3; i++) { const s = mesh(new THREE.SphereGeometry(0.06, 12, 8), steamMat.clone()); steam.add(s); }
      steam.position.set(0.15, 1.0, 0.15); g.add(steam);
      g.position.y = -0.45;
      g.scale.setScalar(0.95);
      return { g, update(t, k) { steam.children.forEach((s, i) => { const p = ((t * 0.5 * k + i / 3) % 1); s.position.set(Math.sin(p * 6 + i) * 0.05, p * 0.7, 0); s.scale.setScalar(0.6 + p * 1.4); s.material.opacity = 0.4 * (1 - p); }); } };
    }

    function sprout() {
      const g = new THREE.Group();
      const pot = mesh(new THREE.LatheGeometry([V2(0, 0), V2(0.42, 0), V2(0.56, 0.62), V2(0.62, 0.66), V2(0.62, 0.74), V2(0.54, 0.74), V2(0.5, 0.64), V2(0, 0.64)], 40), phys({ color: 0xc0703f, roughness: 0.6, clearcoat: 0.2, side: THREE.DoubleSide }));
      g.add(pot);
      const soil = mesh(new THREE.CircleGeometry(0.52, 32), new THREE.MeshStandardMaterial({ color: 0x3a2212, roughness: 1 })); soil.rotation.x = -Math.PI / 2; soil.position.y = 0.66; g.add(soil);
      const plant = new THREE.Group(); plant.position.y = 0.66; g.add(plant);
      const green = phys({ color: 0x6fa548, roughness: 0.45, clearcoat: 0.6, side: THREE.DoubleSide });
      const stem = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.05, 0.35, 0), new THREE.Vector3(-0.03, 0.75, 0)]), 20, 0.04, 8), green);
      plant.add(stem);
      const leafShape = new THREE.Shape(); leafShape.moveTo(0, 0); leafShape.bezierCurveTo(0.2, 0.12, 0.42, 0.14, 0.6, 0); leafShape.bezierCurveTo(0.42, -0.14, 0.2, -0.12, 0, 0);
      const leafGeo = new THREE.ExtrudeGeometry(leafShape, { depth: 0.02, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.015, bevelSegments: 2, curveSegments: 16 });
      const leaves = [];
      [[1, 0.55, 0.5], [-1, 0.68, 0.35]].forEach(([dir, y, tilt]) => {
        const holder = new THREE.Group(); holder.position.set(0, y, 0);
        const l = mesh(leafGeo, green); l.rotation.set(-0.3, dir > 0 ? 0 : Math.PI, tilt); holder.add(l);
        plant.add(holder); leaves.push(holder);
      });
      const cherry = phys({ color: 0xb3262b, roughness: 0.25, clearcoat: 1 });
      [[-0.06, 0.8], [0.08, 0.77]].forEach(([x, y]) => { const c = mesh(new THREE.SphereGeometry(0.075, 16, 12), cherry); c.position.set(x, y, 0.03); plant.add(c); });
      g.position.y = -0.7;
      g.scale.setScalar(1.25);
      return { g, update(t, k) { plant.rotation.z = Math.sin(t * 1.3) * 0.08 * k; leaves.forEach((l, i) => { l.rotation.y = Math.sin(t * 1.8 + i * 1.7) * 0.25 * k; }); } };
    }

    function refill() {
      const g = new THREE.Group();
      const body = mesh(new THREE.LatheGeometry([V2(0, 0), V2(0.38, 0), V2(0.5, 1.05), V2(0, 1.05)], 40), phys({ color: 0xe9dcc9, roughness: 0.3, clearcoat: 0.6 }));
      g.add(body);
      const sleeve = mesh(new THREE.CylinderGeometry(0.47, 0.43, 0.32, 40, 1, true), phys({ color: 0x8a5228, roughness: 0.7, side: THREE.DoubleSide })); sleeve.position.y = 0.55; g.add(sleeve);
      const lid = mesh(new THREE.CylinderGeometry(0.46, 0.53, 0.12, 40), phys({ color: 0x2a170b, roughness: 0.35, clearcoat: 0.7 })); lid.position.y = 1.1; g.add(lid);
      const lidTop = mesh(new THREE.CylinderGeometry(0.3, 0.44, 0.08, 40), phys({ color: 0x2a170b, roughness: 0.35, clearcoat: 0.7 })); lidTop.position.y = 1.2; g.add(lidTop);
      const ringG = new THREE.Group(); ringG.position.y = 0.55; g.add(ringG);
      const arrow = new THREE.Group(); ringG.add(arrow);
      const arcLen = Math.PI * 1.55;
      const arc = mesh(new THREE.TorusGeometry(1.05, 0.05, 10, 64, arcLen), gold); arc.rotation.x = Math.PI / 2; arrow.add(arc);
      const head = mesh(new THREE.ConeGeometry(0.13, 0.28, 16), gold);
      head.position.set(Math.cos(arcLen) * 1.05, 0, -Math.sin(arcLen) * 1.05);
      head.rotation.set(0, -arcLen, -Math.PI / 2); head.rotateX(Math.PI);
      arrow.add(head);
      ringG.rotation.x = 0.35;
      g.position.y = -0.55;
      return { g, update(t, k) { arrow.rotation.y = -t * 1.1 * k; } };
    }

    function heart() {
      const g = new THREE.Group();
      const s = new THREE.Shape();
      s.moveTo(0, -0.55);
      s.bezierCurveTo(-0.15, -0.38, -0.75, -0.05, -0.62, 0.32);
      s.bezierCurveTo(-0.5, 0.65, -0.1, 0.62, 0, 0.32);
      s.bezierCurveTo(0.1, 0.62, 0.5, 0.65, 0.62, 0.32);
      s.bezierCurveTo(0.75, -0.05, 0.15, -0.38, 0, -0.55);
      const geo = new THREE.ExtrudeGeometry(s, { depth: 0.22, bevelEnabled: true, bevelThickness: 0.12, bevelSize: 0.1, bevelSegments: 6, curveSegments: 24 });
      geo.center();
      const main = mesh(geo, phys({ color: 0xd2553f, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.08, sheen: 0.3, sheenColor: 0xffb48a }));
      g.add(main);
      const small = new THREE.Group(); g.add(small);
      for (let i = 0; i < 2; i++) {
        const h = mesh(geo, gold); h.scale.setScalar(0.28); const a = i * Math.PI; h.position.set(Math.cos(a) * 1.05, 0.35 - i * 0.5, Math.sin(a) * 0.6); small.add(h);
      }
      g.position.y = 0.1;
      return { g, main, sway: true, update(t, k) {
        const beat = 1 + (Math.pow(Math.max(0, Math.sin(t * 3.2)), 8) * 0.12 + Math.pow(Math.max(0, Math.sin(t * 3.2 - 0.5)), 8) * 0.06) * k;
        main.scale.setScalar(beat);
        small.rotation.y = t * 0.8 * k;
      } };
    }

    const BUILD = { cup, croissant, table, sprout, refill, heart };

    /* ---------- İkonlar ---------- */
    const icons = [];
    hosts.forEach((host) => {
      const make = BUILD[host.dataset.icon3d];
      if (!make) return;
      const model = make();
      const pivot = new THREE.Group(); pivot.add(model.g); pivot.visible = false;
      scene.add(pivot);
      const cv = document.createElement('canvas');
      cv.className = 'icon3d-canvas'; cv.width = px; cv.height = px;
      cv.setAttribute('aria-hidden', 'true');
      host.appendChild(cv);
      host.classList.add('has-3d');
      const card = host.closest('.feature, li, article') || host;
      const rec = { host, cv, ctx: cv.getContext('2d'), model, pivot, visible: false, hot: 0, hotTarget: 0, spin: Math.random() * Math.PI * 2, t0: Math.random() * 10 };
      const on = () => { rec.hotTarget = 1; kick(); };
      const off = () => { rec.hotTarget = 0; kick(); };
      card.addEventListener('pointerenter', on); card.addEventListener('pointerleave', off);
      card.addEventListener('focusin', on); card.addEventListener('focusout', off);
      icons.push(rec);
    });

    const still = () => reduce.matches || userPaused;

    function draw(rec, t, dt) {
      const k = still() ? 0 : 1;
      rec.hot += (rec.hotTarget - rec.hot) * Math.min(1, dt * 6);
      rec.spin += dt * (0.45 + rec.hot * 3.2) * k;
      const tt = t + rec.t0;
      rec.pivot.rotation.y = still() ? (rec.model.sway ? 0 : -0.5) : (rec.model.sway ? Math.sin(rec.spin) * 0.55 : rec.spin);
      rec.pivot.position.y = (Math.sin(tt * 1.4) * 0.06 + rec.hot * 0.22) * (still() ? 0 : 1);
      rec.pivot.scale.setScalar(1 + rec.hot * 0.08);
      rec.model.update(still() ? 1.2 : tt, k);
      rec.pivot.visible = true;
      renderer.render(scene, camera);
      rec.pivot.visible = false;
      rec.ctx.clearRect(0, 0, px, px);
      rec.ctx.drawImage(renderer.domElement, 0, 0);
    }

    let running = false;
    let last = performance.now();
    function loop(now) {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      const t = now / 1000;
      const vis = icons.filter((r) => r.visible);
      vis.forEach((r) => draw(r, t, dt));
      if (still() || !vis.length || document.hidden) { running = false; return; }
      requestAnimationFrame(loop);
    }
    function kick() {
      if (running) return;
      if (still()) { icons.filter((r) => r.visible).forEach((r) => draw(r, 0, 0)); return; }
      running = true; last = performance.now(); requestAnimationFrame(loop);
    }
    onPause = kick;
    reduce.addEventListener('change', kick);
    document.addEventListener('visibilitychange', kick);

    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        const rec = icons.find((r) => r.host === en.target);
        if (!rec) return;
        rec.visible = en.isIntersecting;
        if (rec.visible) draw(rec, performance.now() / 1000, 0); // ilk kare hemen
      });
      kick();
    }, { rootMargin: '100px 0px' });
    icons.forEach((r) => io.observe(r.host));
  }

  function init() {
    const hosts = Array.from(document.querySelectorAll('[data-icon3d]'));
    if (!hosts.length) return;
    // WebGL yoksa SVG yedek kalır
    try {
      const test = document.createElement('canvas');
      if (!(test.getContext('webgl2') || test.getContext('webgl'))) return;
    } catch (e) { return; }
    // İkonlar sayfanın aşağısında; ilk ekran yüklendikten sonra başla
    const go = () => start(hosts).catch(() => { /* yedek SVG kalır */ });
    if ('IntersectionObserver' in window) {
      const pre = new IntersectionObserver((en) => { if (en.some((e) => e.isIntersecting)) { pre.disconnect(); go(); } }, { rootMargin: '600px 0px' });
      hosts.forEach((h) => pre.observe(h));
    } else go();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
