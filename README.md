# Noisette Kahve & Tatlı — Şablon 2: Espresso Gecesi

Adını Fransızcada "fındık" anlamına gelen, aynı zamanda bir damla sütle yumuşatılmış espressoya da verilen addan alan, kahve ve fırın tatlıları üzerine bir mahalle kafesi (demo). Sayfa koyu bir radyal gradyan zeminle açılır. Ortada imlece doğru eğilen 3D bir ürün durur, etrafında imleçten kaçan 3D nesneler süzülür. Başlıklar zarif bir serif yazı tipiyle (Fraunces) yazılır, menü cam efektli bir hap çubuktur. Sitede gerçek ürün fotoğrafları (Unsplash) ve LottieFiles animasyonları kullanılır.

## Açılış sahnesi (`index.html` + `js/hero.js`)
- **8 ürün kartı:** Café Noisette, Espresso, Caffè Latte, Türk Kahvesi, Vişneli Cheesecake, Kruvasan, Fıstıklı Baklava, Kahveli Brownie. Kartların üstünde gerçek fotoğraf var; liste yatay kaydırılır, seçilen kart ortaya gelir. Bir karta ya da ← → oklarına basınca:
  1. Arka plan rengi ve arkadaki bulanık ürün fotoğrafı yumuşakça değişir.
  2. Ürün hızlanarak döner ve bulanıklaşır, en hızlı anında yerine yenisi gelir.
  3. Uçuşan nesneler ürünün içine çekilir, değişir ve yeniden saçılır: café noisette'te fındık, diğer kahvelerde çekirdek, cheesecake'te vişne, kruvasanda kırıntı, baklavada Antep fıstığı, brownie'de çikolata parçası.
- **Modeller:** Hepsi kodla üretildi, dışarıdan model dosyası yok.
  - Espresso/latte fincanı ve tabak `LatheGeometry`; cheesecake dilimi `ExtrudeGeometry`.
  - Türk kahvesi: lale biçimli fincan, kakma desenli bakır zarf, altın yaldız, kabarcıklı köpük dokusu, bakır tabakta pudralı lokumlar.
  - Kruvasan: hilal boyunca dizilmiş, ortası kabarık, üstü koyulaşan parlak kıvrımlar.
  - Baklava: kat kat yufka, fıstık iç, şerbetli parlak üst ve fıstık tozu; üç dilim.
  - Brownie: iki kat, çatlak parlak kabuk, ceviz parçaları, çikolata sosu.
- **Yüklenirken:** Ortada dönen bir fincan animasyonu (Lottie) görünür.
- **İki katman, buhar, paralaks:** Önceki sürümdeki gibi; kahvelerde fincandan buhar yükselir.

## Gerçek fotoğraflar (`images/`)
- `images/menu/` 22 menü ürünü + vişneli cheesecake, `images/about/` hakkımızda sayfası, `images/journey/` yolculuğun 6 durağı (1200×960). Hepsi Unsplash'ten indirildi (800 px), sitede yerel dosya olarak durur. Kaynak listesi: `images/CREDITS.md`.
- Menü kartlarında ve ayrıntı penceresinde fotoğraf görünür. Kartta adı zaten başlık söylediği için `alt=""`, ayrıntı penceresinde açıklayıcı bir alternatif metin vardır.
- Bir fotoğraf yüklenemezse aynı ürünün SVG çizimi otomatik olarak yerine geçer (`CAFE.photoHTML`, `js/main.js`).

## Çekirdekten fincana (`yolculuk.html` + `js/journey.js`)
- Her durakta gerçek bir fotoğraf var: tarla, hasat, kurutma yatakları, kavurma, el değirmeni, fincan.
- Sakin hareket: fotoğraf ekranın ortasına yaklaştıkça yavaşça yakınlaşır (1.12 → 1) ve hafifçe ters yönde kayar; ilk görünüşte alttan açılır. Ekranın ortasındaki durak net, diğerleri hafif soluk.
- Fotoğraf yüklenemezse durağın eski SVG çizimi görünür.

## Şubeler ve 3D maket (`subeler.html` + `js/location.js` + `js/map.js`)
- Samsun'da 3 şube: Saathane (İlkadım), Atakum Sahil, Doğupark (Canik). Adres ve telefonlar örnektir.
- **Kendi 3D maketimiz:** Three.js ile kodla modellenmiş Samsun kıyısı; dışarıdan harita servisi ya da model yok. Ahşap tabla, dalgalanan Karadeniz, kumsal ve sahil yolu, ışıklı pencereli yüzlerce küçük bina (tek çizim çağrısı), Doğupark'ın ağaçları, liman mendireği ve tekneler, Saathane'nin saat kulesi. Şubeler minyatür kafe binaları (tente, şemsiyeli masalar); üstlerinde N monogramlı altın iğneler, en yakın şubede nabız halkası.
- Gezinme: fareyle sürükleyerek döndür/eğ, dokunmatikte yana kaydır ve iki parmakla yakınlaştır; +/−, sola/sağa döndür, görünümü sıfırla düğmeleri; maket odaktayken ok tuşları ve +/−. Açılışta kamera süzülerek iner ve yavaşça döner; kullanıcı dokununca durur. Kamera yatay ekranda kıyıya dik, dikey ekranda kıyı boyunca bakar.
- Şube adları maketin üstünde gerçek düğmelerdir; tıklayınca / Enter ile bilgi kartı ("Yol tarifi al" bağlantısıyla) açılır, Esc kapatır. Listeden "Haritada göster" → kamera şubeye uçar. Liste kartı üzerine gelince ilgili iğne yükselir. Konum izni verilirse konumun mavi noktayla eklenir.
- Yalnızca ekranda görünürken çizilir. Hareket azaltma açıksa dönüş, dalga ve uçuş yok; görünüm anında değişir.
- WebGL ya da Three.js yoksa site içinde çizilen **basitleştirilmiş SVG Samsun haritası** (kıyı, sahil yolu, semtler, aynı iğneler ve bilgi kartı) gösterilir.

## İletişim (`iletisim.html`)
- Demo "Bize yaz" formu. Solda iletişim kartları (altın ikonlu; e-posta `mailto:`, telefon `tel:` bağlantısı), yanıt süresi notu, kafe fotoğrafı ve açılır "Sık sorulanlar" (`<details>`: pasta siparişi, toplu sipariş, şube erişilebilirliği). Geniş ekranda form sağda kaydırırken yanında kalır; telefonda sıra: iletişim kartları → form → fotoğraf ve sık sorulanlar.
- Altında üç şubenin saatleri ve tıklayınca arayan telefon bağlantıları, "Şubeleri haritada gör" ile şubeler sayfasına geçiş.

## Canlı 3D değer nesneleri (`js/icons3d.js`)
Ana sayfa ve hakkımızdaki değer kartlarında emoji yerine kodla modellenmiş, dönen/süzülen 3D nesneler:
fincan + yörüngede çekirdekler · kruvasan + kırıntılar · iki sandalyeli masa + buharlı fincan · saksıda fide · kapaklı kupa + dönen ok halkası · atan kalp.
- Tek bir WebGL çizici hepsini sırayla çizer; yalnızca ekranda görünenler canlanır. Kart üzerine gelince nesne zıplar ve hızlı döner.
- Hareket azaltma ya da "Animasyonu durdur" açıksa tek kare, sabit. WebGL/Three.js yoksa altın çizgili SVG yedek görünür.
- Menüdeki diyet etiketleri (Vegan, Glutensiz, Laktozsuz) sitenin altın tonunda küçük hareketli çizimler kullanır: sallanan yaprak, üstü çizilen başak, damlayan süt (`CAFE.dietIcon`, `js/main.js`).

## Animasyonlar ve efektler
- **Sayfalar arası geçiş (Noisette imzası):** site içi bir bağlantıya basınca üstte soldan sağa altın bir ışık çizgisi akar, içerik hafifçe bulanıklaşıp yukarı süzülerek solar ve ekranın ortasında altın ışıltılı Noisette logosu (işaret + yazı) belirir (~0,6 sn). Yeni sayfada logo yukarı süzülüp söner, çizgi sağa doğru kaybolur, bölümler sırayla aşağıdan, bulanıktan netleşerek gelir (~1 sn). Örtü yoktur; sitenin zemini hep görünür. Kod: `js/main.js` → `initPageTransition`, `js/prefs.js` (girişte sayfa boyanmadan `data-pt-in`), stiller `css/base.css`. Yeni sekme, Ctrl/Shift+tık, `tel:`/`mailto:`, sayfa içi `#` bağlantıları ile hareket azaltma / "Animasyonları durdur" açıkken geçiş olmaz; Geri tuşunda ve yenilemede de olmaz. Yüksek kontrastta çizgi ve logo yazısı düz beyazdır.
- **Kaydırınca beliren bölümler:** başlıklar, kartlar, şubeler, rakamlar sırayla gelir (`[data-reveal]`, `js/main.js`).
- **Sayaçlar:** hakkımızda'daki rakamlar görünür olunca sayarak artar; gerçek değer ekran okuyucu için baştan yazılıdır.
- **Menü kartları:** üzerine gelince fotoğraf yakınlaşır, sıcak içeceklerde buhar yükselir; filtre değişince kartlar yeni yerlerine kayar (FLIP).
- **İmleç ve fare efektleri (`css/features.css`, `js/pointer.js`):** imleç tarayıcının kendi imleci olarak CSS'te tanımlı: koyu kahve çekirdek, altın kenar (sol üstteki sivri uç tıklama noktası); bağlantı ve düğmelerde altın çekirdek. Gecikmez, hareket azaltmada da kalır; yazı alanlarında metin imleci, 3D makette tutma eli. `js/pointer.js` yalnızca süsleri çizer: farenin çevresinde sıcak ışık, kartlarda 3D eğilme ve kenar parlaması, arkada kahve çekirdeği / buhar izi. Süsler yalnızca fareli cihazlarda ve hareket azaltma kapalıyken çalışır; erişilebilirlik panelinden normal ya da büyük imlece dönülebilir.
- Hepsi `prefers-reduced-motion` açıkken kapanır.

## Karekod ve 3D kitap menü (`menu.html` + `js/book.js` + `css/book.css`)
- **Karekod:** Menü sayfasının en altında "Menü cebinde" bölümü: LottieFiles karekod tarama animasyonu, karekod, bağlantı ve "3D menüyü aç" düğmesi. Karekod sayfanın kendi adresini (`…/menu.html?kitap=1`) taşır, açılışta `qrcode-generator` ile SVG olarak çizilir (jsDelivr → unpkg). Kütüphane yüklenemezse karekod yerine açıklama görünür; bağlantı ve düğme çalışır.
- **Telefonda deneme:** `localhost` adresi telefonda açılmaz; site yerelde açıkken bölümde bu not görünür. Telefonla denemek için siteyi aynı ağdaki bilgisayarın IP adresiyle aç (`python -m http.server 8000 --bind 0.0.0.0`, ardından `http://<bilgisayar-ip>:8000/menu.html`); karekod o adresi kullanır. Yayında alan adıyla kendiliğinden çalışır.
- **3D kitap:** `?kitap=1` ile ya da düğmeyle açılan pencerede deri kapaklı bir menü kitabı. Kapak 3D olarak açılır; sayfalar sırtından döner. İçerik `CAFE_DATA`'dan üretilir: iç kapakta hoş geldin, içindekiler (tıklayınca o bölüme gider) ve diyet ikonlarının anlamı; her kategoride sayfa başına 4 ürün (fotoğraf, ad, açıklama, fiyat, diyet ikonları, mevsimlik etiketi); arka kapakta şube saatleri ve telefonlar. Ürün adına basınca menünün ayrıntı penceresi açılır.
- **Gezinme:** Önceki/Sonraki düğmeleri, ← → (ve PageUp/PageDown), Home/End, sayfaya tıklama (sağ sayfa ileri, sol sayfa geri), dokunmatikte yana kaydırma. 720 px altında tek sayfa düzeni.
- **Erişilebilirlik:** Yalnızca açık duran sayfalar erişilebilir (diğerleri `inert`); sayfa değişimi `role="status"` ile duyurulur ("Sayfa 3–4 / 8: …"); odak pencerede kalır, Esc kapatır, odak açan düğmeye döner. Hareket azaltma açıksa kitap doğrudan ilk sayfada açılır, sayfalar anında değişir. Kitap her temada aynı (krem sayfa, koyu masa); yüksek kontrastta siyah sayfa, beyaz yazı.

## Üst menü: arama ve mevsim teması
- **Site araması (`js/search.js`):** "En yakın şube" düğmesinin yerinde. Yazdıkça ürün, sayfa, şube ve çekirdek önerir (ARIA combobox: ok tuşları, Enter, Esc). Öneri seçilmezse `menu.html?q=…` ile menüde arar. Ürün önerisi `menu.html?urun=<id>` ile ürün ayrıntısını, şube önerisi `subeler.html?sube=<id>` ile 3D makette o kafenin içini açar. 1360 px altında yalnız büyüteç simgesidir, tıklayınca açılır; telefonda açılınca üst çubuğu kaplar.
- **Mevsim teması (`js/season.js`, `js/prefs.js`):** aramanın yanında yuvarlak düğme; tıklayınca Otomatik / Yılbaşı / Kış / İlkbahar / Yaz / Sonbahar listesi açılır (ok tuşları, Esc). Seçim kaydedilir ve sayfa yeni temayla yenilenir. Adres çubuğunda `?mevsim=yaz` gibi denenebilir. Otomatik mod tarihe göre: 1 Ara–6 Oca yılbaşı, 7 Oca–Şub kış, Mar–May ilkbahar, Haz–Ağu yaz, Eyl–Kas sonbahar.

- **Açık / koyu tema (`css/light.css`):** mevsim düğmesinin yanındaki güneş/ay düğmesi. Koyu tema varsayılan; açık tema krem zemin ve koyu kahve yazıyla gelir, açılış sahnesinin ürüne göre değişen rengi krem tonlara açılır. Seçim `localStorage`'da saklanır ve `js/prefs.js` sayfa boyanmadan önce `html[data-mode]` olarak uygular. Alt bilgi ve 3D Samsun maketi her iki temada da koyu kalır; yüksek kontrast açıksa koyu yüksek kontrast kazanır.

## Alt bilgi
Dört sütun: marka ve kısa tanıtım, sayfalar, şube saatleri (her biri makette o kafeye götürür), iletişim. Altta telif notu, erişilebilirlik beyanı ve "Başa dön".

## LottieFiles animasyonları (`lottie/` + `js/lottie.js`)
| Yer | Animasyon |
|---|---|
| 3D sahne yüklenirken | dolan kahve fincanı |
| Menüde sonuç yoksa | boş arama |
| Form gönderilince | onay işareti (bir kez oynar) |
| Menünün altında, karekodun yanında | karekod tarama (sitenin altın/kahve tonlarına boyandı) |
- `lottie-web` CDN'den yalnızca gerekince yüklenir; yalnızca ekranda görünürken oynar; hareket azaltma ya da "Animasyonu durdur" açıksa sabit durur. Kaynaklar: `lottie/CREDITS.md`.

## Dosyalar
| Dosya | İçerik |
|---|---|
| `index.html` | Tam ekran açılış, öne çıkanlar, yolculuk tanıtımı, değerler |
| `menu.html` | Menü: arama, kategori/diyet/fiyat filtreleri (yapışkan cam kenar çubuğu), sıralama, Liste ↔ Vitrin, ayrıntı penceresi, karekod ve 3D kitap menü |
| `yolculuk.html` | Kaydırdıkça ilerleyen 6 adımlı hikâye ve köken kartları |
| `hakkimizda.html` | Hikâye, sayaçlar, dikey zaman çizelgesi, ekip, değerler |
| `subeler.html` | Şubeler: 3D Samsun maketi, en yakın şubeyi bul, saatler, erişilebilirlik bilgisi |
| `iletisim.html` | Demo iletişim formu, iletişim bilgileri, şube telefonları |
| `css/base.css` | Ortak yapı ve bileşenler |
| `css/theme.css` | Bu şablonun renkleri, fontları, cam yüzeyleri ve açılış düzeni |
| `js/hero.js` | Three.js açılış sahnesi, 7 ürün modeli, değiştirme koreografisi, buhar |
| `js/lottie.js` | LottieFiles oynatıcısı: tembel yükleme, görünürken oynatma, hareket tercihi |
| `js/book.js` · `css/book.css` | Menü karekodu ve 3D kitap menü |
| `js/icons3d.js` | Değer kartlarındaki canlı 3D nesneler |
| `js/map.js` | Kendi 3D Samsun maketi (Three.js) + SVG yedek harita |
| `js/pointer.js` | Fare süsleri: sıcak ışık, kartlarda eğilme, çekirdek izi |
| `js/search.js` | Üst menüdeki site araması ve öneriler |
| `js/season.js` | Mevsim efektleri, mevsim seçici, mevsim duyurusu |
| `js/prefs.js` | Erişilebilirlik tercihleri ve mevsim, sayfa boyanmadan önce uygulanır |
| `js/a11y.js` | Erişilebilirlik paneli |
| `css/features.css` | Mevsim, erişilebilirlik, arama, imleç ve alt bilgi stilleri |
| `css/light.css` | Açık tema |
| `erisilebilirlik.html` | Erişilebilirlik beyanı |
| `js/data.js` | Demo veri: 22 sürekli + 9 mevsimlik ürün (fotoğraflarıyla), 5 köken (tadım profiliyle), 3 şube, mevsimler |
| `js/main.js` | Mobil menü, aktif sayfa, beliren içerik, dialog yardımcıları, ürün fotoğrafları ve SVG çizimleri |
| `js/menu.js` · `js/journey.js` · `js/location.js` | Menü, kaydırma hikâyesi, konum ve form |

## Nasıl açılır?
```bash
cd 2
python -m http.server 8000
```
Ardından tarayıcıda `http://localhost:8000` adresini aç. CSS/JS bağlantıları sürüm eki taşır (`css/base.css?v=10`); dosyaları değiştirince bu sayıyı artır ki tarayıcı eski sürümü önbellekten göstermesin. Lottie animasyonları yerel JSON dosyalarından okunduğu için sayfa bir sunucu üzerinden açılmalı; `index.html` dosyasına çift tıklayınca site çalışır ama Lottie animasyonları görünmez. Three.js ve lottie-web internetten yüklenir: önce jsDelivr denenir, olmazsa unpkg. İnternet yoksa ya da WebGL desteklenmiyorsa 3D sahne yerine ürün fotoğrafı ve açıklayıcı bir mesaj görünür. Bu durumda da kartlar, renk değişimi ve diğer sayfalar çalışmaya devam eder.

## Erişilebilirlik ve performans
- Ürün kartları gerçek `<button>` öğeleridir. Seçili kart `aria-pressed="true"` ve ✓ işaretiyle gösterilir; seçim ekran okuyucuya `role="status"` ile duyurulur.
- 3D katmanlar `aria-hidden` ve `pointer-events: none` olduğu için tıklamaları ve okumayı engellemez. Sahnenin metin açıklaması da sayfada bulunur.
- `prefers-reduced-motion` açıksa sahne hareketsiz başlar, ürün değişimi animasyonsuz ve anında olur. "Animasyonu başlat/durdur" düğmesi her zaman görünür.
- Sahne ekran dışındayken ya da sekme gizliyken çizim durur. Mobilde daha az nesne çizilir, piksel oranı düşürülür ve nesneler ekran boyutuna göre küçülür.
- Sitenin geri kalanı da erişilebilirlik kurallarına uyar: "İçeriğe geç" bağlantısı, `aria-current`, `<dialog>` içinde tutulan odak, form hataları için `aria-describedby`, konum izni öncesi açıklama.

## Kontrol listesi (test edildi)
- [x] Masaüstü (1440 px) ve mobil (390 px) açılış
- [x] 7 ürün arasında geçişler: renk, fotoğraf, dönüş ve uçuşan nesne değişimi
- [x] Hareket azaltma açıkken sahne sabit, düğme "Animasyonu başlat" yazıyor
- [x] CDN engelliyken fotoğraf yedeği, SVG ikon yedekleri, harita notu ve uyarı mesajı görünüyor
- [x] Harita: 3 iğne, en yakın şube vurgusu, "Haritada göster" uçuşu ve bilgi kartı
- [x] Fare efektleri (halka, eğilme, mıknatıs, iz), sayaçlar, menü FLIP geçişi, sayfa geçişi
- [x] Hareket azaltmada efektler kapalı, 3D nesneler ve sayaçlar sabit; mobilde yatay taşma yok
- [x] Menü, Yolculuk, Hakkımızda ve İletişim sayfaları yeni temayla görünüyor; konsolda hata yok

> Tüm ürünler, fiyatlar, kökenler, şubeler ve kişiler tasarım amaçlı örnek veridir.

## Figma için stil rehberi
| Token | Değer |
|---|---|
| Açılış gradyanı: Espresso | `#7A4316` → `#341A08` → `#0D0603` |
| Açılış gradyanı: Latte | `#A8692C` → `#4C2A0F` → `#130A04` |
| Açılış gradyanı: Cheesecake | `#8E1F3D` → `#430F1F` → `#120308` |
| Sayfa zemini | `#0D0603` |
| Cam yüzey | `rgba(255,255,255,.06)`, kenar `rgba(255,255,255,.14)`, blur 10–20 px |
| Metin / ikincil metin | `#F6EEE4` / `rgba(246,238,228,.74)` |
| Vurgu (altın) | `#E6B673`, vurgu üstü metin `#1A0E06` |
| Koyu düğme | `rgba(0,0,0,.5)` |
| Odak halkası | `#8FD3FF` |

- **Yazı:** Başlıklar **Fraunces** 500–650 (açılışta `clamp(3.4rem, 7vw, 8.2rem)`, vurgu kelimesi italik altın) · Metin ve küçük başlıklar **DM Sans** 400–800
- **Biçim:** Kartlar 28 px köşe · hap düğmeler 100 px · ürün kartı 128 px genişlikte, görseli kartın üstünden taşar
- **Düzen:** Açılışta 3 sütun (metin / ürün / kartlar), 980 px altında tek sütun; içerik genişliği 1280 px

## Logo

`images/logo/` klasöründe: yatay ve dikey logo (koyu ve açık zemin için), tek başına işaret (koyu, açık, tek renk). Sekme simgesi `favicon.svg`. İşaret bir **N monogram**: eğik duran bir kahve çekirdeği ovalinin içinde Fraunces'in yüksek kontrastlı "N" harfi; harfin kalın çaprazından geçen ince kıvrım kahve çekirdeğinin yarığı. Küçük boyutlarda (başlık, favicon) harfin daha kalın gövdeli optik sürümü kullanılır. Yazılar vektöre çevrildi, font yüklü olmadan da aynı görünür.
