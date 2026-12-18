/* =========================================================
   Noisette Kahve & Tatlı — Demo verisi
   Tüm ürünler, fiyatlar, kökenler ve şubeler tasarım amaçlı
   ÖRNEK veridir; gerçek bir işletmeye ait değildir.
   ========================================================= */
(function () {
  'use strict';

  const CATEGORIES = [
    { id: 'sicak', label: 'Sıcak kahveler', short: 'Sıcak kahve' },
    { id: 'soguk', label: 'Soğuk kahveler', short: 'Soğuk kahve' },
    { id: 'tatli', label: 'Tatlılar ve fırın', short: 'Tatlı' }
  ];

  const DIETS = {
    vegan: { label: 'Vegan', icon: 'vegan' },
    glutensiz: { label: 'Glutensiz', icon: 'glutensiz' },
    laktozsuz: { label: 'Laktozsuz seçenek', icon: 'laktozsuz' }
  };

  const CAFFEINE = {
    yok: 'Kafeinsiz',
    dusuk: 'Düşük kafein',
    orta: 'Orta kafein',
    yuksek: 'Yüksek kafein'
  };

  const MENU = [
    { id: 'espresso', name: 'Espresso', cat: 'sicak', price: 95, popular: 8, art: 'espresso',
      desc: 'Fındık ve bitter çikolata notalı, kalın kremalı tek shot.',
      ingredients: 'Taze çekilmiş espresso harmanı (18 g), su.',
      caffeine: 'yuksek', diet: ['vegan', 'glutensiz', 'laktozsuz'], allergens: [], origin: 'brezilya' },
    { id: 'turk-kahvesi', name: 'Türk Kahvesi', cat: 'sicak', price: 90, popular: 10, art: 'turk',
      desc: 'Bakır cezvede, közde pişen bol köpüklü klasik; yanında lokumla.',
      ingredients: 'İnce çekilmiş Türk kahvesi, su; yanında gül lokumu.',
      caffeine: 'yuksek', diet: ['vegan', 'laktozsuz'], allergens: ['Lokumda nişasta ve şeker'], origin: 'brezilya' },
    { id: 'flat-white', name: 'Flat White', cat: 'sicak', price: 140, popular: 9, art: 'latte',
      desc: 'Çift shot ristretto ve ipeksi, ince köpüklü süt.',
      ingredients: 'Çift ristretto, buharda ısıtılmış süt.',
      caffeine: 'yuksek', diet: ['glutensiz', 'laktozsuz'], allergens: ['Süt'], note: 'Yulaf sütüyle laktozsuz hazırlanabilir.', origin: 'guatemala' },
    { id: 'cortado', name: 'Cortado', cat: 'sicak', price: 120, popular: 5, art: 'espresso',
      desc: 'Espresso ve az miktarda sıcak süt; dengeli ve yoğun.',
      ingredients: 'Espresso, eşit oranda sıcak süt.',
      caffeine: 'yuksek', diet: ['glutensiz', 'laktozsuz'], allergens: ['Süt'], note: 'Badem ya da yulaf sütüyle laktozsuz hazırlanabilir.', origin: 'guatemala' },
    { id: 'cafe-noisette', name: 'Café Noisette', cat: 'sicak', price: 110, popular: 10, art: 'espresso',
      desc: 'Evimizin kahvesi: espressoya bir damla sıcak süt; rengi ve tadı fındık gibi.',
      ingredients: 'Tek shot espresso, bir kaşık buharda ısıtılmış süt.',
      caffeine: 'yuksek', diet: ['glutensiz', 'laktozsuz'], allergens: ['Süt'], note: 'Adımızı bu kahveden aldık. Yulaf sütüyle laktozsuz hazırlanabilir.', origin: 'brezilya' },
    { id: 'latte', name: 'Caffè Latte', cat: 'sicak', price: 145, popular: 9, art: 'latte',
      desc: 'Bol sütlü, yumuşak içimli; üstünde latte art kalbi.',
      ingredients: 'Espresso, buharda ısıtılmış süt, ince süt köpüğü.',
      caffeine: 'orta', diet: ['glutensiz', 'laktozsuz'], allergens: ['Süt'], note: 'Yulaf sütüyle laktozsuz hazırlanabilir.', origin: 'guatemala' },
    { id: 'cappuccino', name: 'Cappuccino', cat: 'sicak', price: 140, popular: 7, art: 'latte',
      desc: 'Espresso, süt ve kalın, kadifemsi köpük; üstüne kakao.',
      ingredients: 'Espresso, süt, süt köpüğü, kakao tozu.',
      caffeine: 'orta', diet: ['glutensiz', 'laktozsuz'], allergens: ['Süt'], note: 'Yulaf sütüyle laktozsuz hazırlanabilir.', origin: 'guatemala' },
    { id: 'v60', name: 'V60 Filtre — Etiyopya', cat: 'sicak', price: 165, popular: 6, art: 'filter',
      desc: 'Elle demlenen tek kökenli kahve; yasemin ve limon notaları.',
      ingredients: 'Etiyopya Yirgacheffe (yıkanmış), 92 °C su.',
      caffeine: 'orta', diet: ['vegan', 'glutensiz', 'laktozsuz'], allergens: [], origin: 'etiyopya' },
    { id: 'dibek', name: 'Dibek Kahvesi', cat: 'sicak', price: 100, popular: 4, art: 'turk',
      desc: 'Taş dibekte dövülmüş, sütle pişen yumuşak ve kremsi kahve.',
      ingredients: 'Dibek kahvesi, süt, şeker isteğe göre.',
      caffeine: 'orta', diet: ['glutensiz'], allergens: ['Süt'], origin: 'brezilya' },
    { id: 'cold-brew', name: 'Cold Brew', cat: 'soguk', price: 150, popular: 8, art: 'coldbrew',
      desc: '18 saat soğuk demlenmiş; karamel tatlılığında, düşük asitli.',
      ingredients: 'Kolombiya Huila, soğuk su, buz.',
      caffeine: 'yuksek', diet: ['vegan', 'glutensiz', 'laktozsuz'], allergens: [], origin: 'kolombiya' },
    { id: 'iced-latte', name: 'Buzlu Latte', cat: 'soguk', price: 150, popular: 9, art: 'icedlatte',
      desc: 'Soğuk süt ve buz üzerine çift shot espresso.',
      ingredients: 'Espresso, soğuk süt, buz.',
      caffeine: 'orta', diet: ['glutensiz', 'laktozsuz'], allergens: ['Süt'], note: 'Yulaf sütüyle laktozsuz hazırlanabilir.', origin: 'guatemala' },
    { id: 'espresso-tonic', name: 'Espresso Tonik', cat: 'soguk', price: 160, popular: 6, art: 'tonic',
      desc: 'Tonik ve buz üzerinde katman katman espresso; bir dilim limon.',
      ingredients: 'Espresso, tonik, buz, limon.',
      caffeine: 'yuksek', diet: ['vegan', 'glutensiz', 'laktozsuz'], allergens: [], origin: 'kenya' },
    { id: 'affogato', name: 'Affogato', cat: 'soguk', price: 155, popular: 5, art: 'affogato',
      desc: 'Bir top vanilyalı dondurmanın üzerine sıcak espresso.',
      ingredients: 'Vanilyalı dondurma, espresso.',
      caffeine: 'orta', diet: ['glutensiz'], allergens: ['Süt', 'Yumurta'], origin: 'brezilya' },
    { id: 'san-sebastian', name: 'San Sebastian Cheesecake', cat: 'tatli', price: 210, popular: 10, art: 'cheesecake',
      desc: 'Yanık yüzeyli, içi akışkan; üstünde ev yapımı vişne sosu.',
      ingredients: 'Krem peynir, krema, yumurta, şeker, az un; vişne sosu.',
      caffeine: 'yok', diet: [], allergens: ['Süt', 'Yumurta', 'Gluten'] },
    { id: 'tiramisu', name: 'Tiramisu', cat: 'tatli', price: 190, popular: 9, art: 'tiramisu',
      desc: 'Espressoya batırılmış kedi dili, mascarpone kreması, kakao.',
      ingredients: 'Mascarpone, yumurta, kedi dili bisküvi, espresso, kakao.',
      caffeine: 'dusuk', diet: [], allergens: ['Süt', 'Yumurta', 'Gluten'], origin: 'brezilya' },
    { id: 'fistikli-baklava', name: 'Fıstıklı Baklava', cat: 'tatli', price: 240, popular: 8, art: 'baklava',
      desc: 'İnce açılmış 40 kat yufka, bol Antep fıstığı; 4 dilim.',
      ingredients: 'Yufka, tereyağı, Antep fıstığı, şerbet.',
      caffeine: 'yok', diet: [], allergens: ['Gluten', 'Süt', 'Kuruyemiş'] },
    { id: 'vegan-kek', name: 'Vegan Çikolatalı Kek', cat: 'tatli', price: 170, popular: 6, art: 'chococake',
      desc: 'Hindistan cevizi yağıyla, bitter çikolata ganajlı nemli kek.',
      ingredients: 'Un, kakao, hindistan cevizi yağı, yulaf sütü, bitter çikolata.',
      caffeine: 'dusuk', diet: ['vegan', 'laktozsuz'], allergens: ['Gluten'] },
    { id: 'bademli-kurabiye', name: 'Glutensiz Bademli Kurabiye', cat: 'tatli', price: 85, popular: 5, art: 'cookie',
      desc: 'Badem unuyla, dışı çıtır içi yumuşak; 3 adet.',
      ingredients: 'Badem unu, yumurta akı, şeker, vanilya.',
      caffeine: 'yok', diet: ['glutensiz', 'laktozsuz'], allergens: ['Kuruyemiş', 'Yumurta'] },
    { id: 'trilece', name: 'Trileçe', cat: 'tatli', price: 160, popular: 7, art: 'trilece',
      desc: 'Üç sütle ıslanmış pandispanya, üstünde karamel.',
      ingredients: 'Un, yumurta, süt, krema, kondanse süt, karamel.',
      caffeine: 'yok', diet: [], allergens: ['Süt', 'Yumurta', 'Gluten'] },
    { id: 'kruvasan', name: 'Tereyağlı Kruvasan', cat: 'tatli', price: 110, popular: 7, art: 'croissant',
      desc: 'Her sabah fırından; kat kat, çıtır ve tereyağı kokulu.',
      ingredients: 'Un, tereyağı, süt, maya, şeker.',
      caffeine: 'yok', diet: [], allergens: ['Gluten', 'Süt'] },
    { id: 'brownie', name: 'Kahveli Brownie', cat: 'tatli', price: 150, popular: 8, art: 'brownie',
      desc: 'Espressolu, cevizli, içi yoğun ve yumuşak.',
      ingredients: 'Bitter çikolata, tereyağı, yumurta, un, ceviz, espresso.',
      caffeine: 'dusuk', diet: [], allergens: ['Süt', 'Yumurta', 'Gluten', 'Kuruyemiş'], origin: 'brezilya' },
    { id: 'limonlu-tart', name: 'Limonlu Tart', cat: 'tatli', price: 175, popular: 6, art: 'tart',
      desc: 'Tereyağlı tart hamuru, ekşi limon kreması ve yakılmış beze.',
      ingredients: 'Un, tereyağı, limon, yumurta, şeker.',
      caffeine: 'yok', diet: [], allergens: ['Gluten', 'Süt', 'Yumurta'] },

    /* ---------- Mevsimlik ürünler: yalnızca kendi mevsiminde menüde ---------- */
    { id: 'kestaneli-latte', name: 'Kestaneli Latte', cat: 'sicak', price: 165, popular: 9, art: 'latte', season: ['yilbasi', 'kis'],
      desc: 'Közde kestane püreli, tarçın dokunuşlu kadifemsi latte.',
      ingredients: 'Espresso, süt, ev yapımı kestane püresi, tarçın.',
      caffeine: 'orta', diet: ['glutensiz', 'laktozsuz'], allergens: ['Süt'], note: 'Yulaf sütüyle laktozsuz hazırlanabilir.', origin: 'brezilya' },
    { id: 'tarcinli-yildiz', name: 'Tarçınlı Yıldız Kurabiye', cat: 'tatli', price: 85, popular: 8, art: 'cookie', season: ['yilbasi'],
      desc: 'Yeni yıl masasının yıldızı: tarçın, zencefil ve bal kokulu, kremalı süslemeli.',
      ingredients: 'Un, tereyağı, bal, tarçın, zencefil, karanfil, pudra şekeri.',
      caffeine: 'yok', diet: [], allergens: ['Gluten', 'Süt'] },
    { id: 'salep', name: 'Tarçınlı Salep', cat: 'sicak', price: 130, popular: 8, art: 'latte', season: ['yilbasi', 'kis'],
      desc: 'Kış akşamlarının klasiği: koyu kıvamlı, üstü bol tarçınlı salep.',
      ingredients: 'Süt, salep, şeker, tarçın.',
      caffeine: 'yok', diet: ['glutensiz'], allergens: ['Süt'] },
    { id: 'cilekli-tart', name: 'Çilekli Tart', cat: 'tatli', price: 185, popular: 8, art: 'tart', season: ['ilkbahar'],
      desc: 'Bahar çilekleri, vanilyalı krema ve çıtır tart hamuru.',
      ingredients: 'Un, tereyağı, yumurta, süt, vanilya, taze çilek.',
      caffeine: 'yok', diet: [], allergens: ['Gluten', 'Süt', 'Yumurta'] },
    { id: 'lavantali-latte', name: 'Lavantalı Latte', cat: 'sicak', price: 155, popular: 7, art: 'latte', season: ['ilkbahar'],
      desc: 'Ev yapımı lavanta şurubuyla çiçeksi, hafif tatlı bir latte.',
      ingredients: 'Espresso, süt, lavanta şurubu.',
      caffeine: 'orta', diet: ['glutensiz', 'laktozsuz'], allergens: ['Süt'], note: 'Yulaf sütüyle laktozsuz hazırlanabilir.', origin: 'guatemala' },
    { id: 'limonlu-cold-brew', name: 'Limonlu Cold Brew', cat: 'soguk', price: 160, popular: 8, art: 'coldbrew', season: ['yaz'],
      desc: 'Soğuk demleme kahve, taze limon ve bol buz: yaz öğlenlerine.',
      ingredients: 'Kenya Nyeri soğuk demleme, limon, buz, az bal.',
      caffeine: 'yuksek', diet: ['vegan', 'glutensiz', 'laktozsuz'], allergens: [], origin: 'kenya' },
    { id: 'seftalili-cold-brew', name: 'Şeftalili Soğuk Demleme', cat: 'soguk', price: 160, popular: 7, art: 'coldbrew', season: ['yaz'],
      desc: 'Bursa şeftalisiyle demlenmiş, meyveli ve ferah soğuk kahve.',
      ingredients: 'Etiyopya Yirgacheffe soğuk demleme, şeftali, buz.',
      caffeine: 'orta', diet: ['vegan', 'glutensiz', 'laktozsuz'], allergens: [], origin: 'etiyopya' },
    { id: 'balkabakli-latte', name: 'Balkabaklı Latte', cat: 'sicak', price: 160, popular: 9, art: 'latte', season: ['sonbahar'],
      desc: 'Fırınlanmış balkabağı, tarçın, muskat ve karanfil: sonbaharın fincanı.',
      ingredients: 'Espresso, süt, balkabağı püresi, baharat karışımı.',
      caffeine: 'orta', diet: ['glutensiz', 'laktozsuz'], allergens: ['Süt'], note: 'Yulaf sütüyle laktozsuz hazırlanabilir.', origin: 'kolombiya' },
    { id: 'elmali-turta', name: 'Elmalı Turta', cat: 'tatli', price: 170, popular: 8, art: 'tart', season: ['sonbahar'],
      desc: 'Amasya elmalı, tarçınlı, kafes hamurlu ev turtası.',
      ingredients: 'Un, tereyağı, Amasya elması, tarçın, esmer şeker.',
      caffeine: 'yok', diet: [], allergens: ['Gluten', 'Süt'] }
  ];

  /* ---------- Mevsimler: tarih değişince site kendiliğinden güncellenir (js/prefs.js) ---------- */
  const SEASONS = {
    yilbasi: { label: 'Yılbaşı', icon: 'snow', badge: 'Yeni yıl menüsü yayında',
      title: 'Yeni yıla sıcak bir fincanla', intro: 'Kestaneli latte, tarçınlı yıldız kurabiye ve salep: yalnızca yılbaşı haftalarında.',
      ribbon: 'Yeni yıl menüsü geldi: kestaneli latte, tarçınlı yıldız kurabiye ve salep.' },
    kis: { label: 'Kış', icon: 'snow', badge: 'Kış menüsü yayında',
      title: 'Kışın sıcak tarafı', intro: 'Soğuk günler için kestaneli latte ve bol tarçınlı salep.',
      ribbon: 'Kış menüsü: kestaneli latte ve tarçınlı salep geldi.' },
    ilkbahar: { label: 'İlkbahar', icon: 'flower', badge: 'Bahar menüsü yayında',
      title: 'Baharın ilk lezzetleri', intro: 'Taze çilekli tart ve çiçeksi lavantalı latte.',
      ribbon: 'Bahar menüsü: çilekli tart ve lavantalı latte geldi.' },
    yaz: { label: 'Yaz', icon: 'sun', badge: 'Yaz menüsü yayında',
      title: 'Serin bir yaz molası', intro: 'Limonlu cold brew ve şeftalili soğuk demleme, bol buzla.',
      ribbon: 'Yaz menüsü: limonlu cold brew ve şeftalili soğuk demleme geldi.' },
    sonbahar: { label: 'Sonbahar', icon: 'leaf', badge: 'Sonbahar menüsü yayında',
      title: 'Sonbaharın baharatlı tadı', intro: 'Balkabaklı latte ve Amasya elmalı turta.',
      ribbon: 'Sonbahar menüsü: balkabaklı latte ve elmalı turta geldi.' }
  };
  const SEASON = (window.CAFE_SEASON && SEASONS[window.CAFE_SEASON.id]) ? window.CAFE_SEASON.id : 'yilbasi';

  const ORIGINS = [
    { id: 'etiyopya', name: 'Yirgacheffe', country: 'Etiyopya', altitude: '1.900–2.200 m',
      process: 'Yıkanmış', roast: 'Açık kavrum', notes: ['Yasemin', 'Limon', 'Bergamot'],
      desc: 'Kahvenin anavatanı. Küçük aile bahçelerinde, gölge ağaçlarının altında yetişir.' ,
      profile: { asidite: 5, govde: 2, tatlilik: 3, acilik: 1, aroma: 5 }, roastLevel: 1, brew: 'V60 · 94 °C · 1:16 · 3 dk' },
    { id: 'kolombiya', name: 'Huila', country: 'Kolombiya', altitude: '1.500–1.800 m',
      process: 'Yıkanmış', roast: 'Orta kavrum', notes: ['Karamel', 'Kırmızı elma', 'Kakao'],
      desc: 'And Dağları\'nın volkanik toprağı tatlı ve dengeli bir fincan verir.' ,
      profile: { asidite: 3, govde: 3, tatlilik: 4, acilik: 2, aroma: 3 }, roastLevel: 3, brew: 'Chemex · 93 °C · 1:15 · 4 dk' },
    { id: 'brezilya', name: 'Cerrado', country: 'Brezilya', altitude: '900–1.200 m',
      process: 'Doğal (kurutulmuş)', roast: 'Orta-koyu kavrum', notes: ['Fındık', 'Bitter çikolata', 'Esmer şeker'],
      desc: 'Geniş platolarda güneşte kurutulur; espresso harmanımızın gövdesi.' ,
      profile: { asidite: 2, govde: 5, tatlilik: 4, acilik: 4, aroma: 3 }, roastLevel: 4, brew: 'Espresso · 18 g → 36 g · 28 sn' },
    { id: 'guatemala', name: 'Antigua', country: 'Guatemala', altitude: '1.500–1.700 m',
      process: 'Yıkanmış', roast: 'Orta kavrum', notes: ['Süt çikolatası', 'Portakal', 'Baharat'],
      desc: 'Üç yanardağ arasındaki vadide yetişir; sütle harika uyum sağlar.' ,
      profile: { asidite: 3, govde: 4, tatlilik: 4, acilik: 3, aroma: 4 }, roastLevel: 3, brew: 'French press · 94 °C · 1:14 · 4 dk' },
    { id: 'kenya', name: 'Nyeri', country: 'Kenya', altitude: '1.700–1.900 m',
      process: 'Yıkanmış', roast: 'Açık kavrum', notes: ['Frenk üzümü', 'Greyfurt', 'Domates yaprağı'],
      desc: 'Canlı asiditesiyle bilinir; tonikle ferah bir eşleşme yapar.' ,
      profile: { asidite: 5, govde: 3, tatlilik: 3, acilik: 2, aroma: 4 }, roastLevel: 1, brew: 'Aeropress · 90 °C · 1:13 · 2 dk' }
  ];

  const STATIONS = [
    { id: 'tarla', name: 'Tarla', short: 'Kahve fidanları gölgede, yüksek rakımda büyür.',
      detail: 'Kahve aslında bir meyvenin çekirdeğidir. Fidanlar 3–4 yılda ilk kırmızı meyvelerini (kiraz) verir.' },
    { id: 'hasat', name: 'Hasat ve kurutma', short: 'Olgun kirazlar elle toplanıp güneşte kurutulur.',
      detail: 'Yalnızca kıpkırmızı olgun kirazlar seçilir. Yataklarda 2–3 hafta kurutulur, ardından yeşil çekirdek ayrılır.' },
    { id: 'kavurma', name: 'Kavurma', short: 'Yeşil çekirdek, tamburda kahverengiye döner.',
      detail: 'Yaklaşık 200 °C’de 10–14 dakika. Çekirdek "çatlar", şekerler karamelleşir ve aroma burada doğar.' },
    { id: 'ogutme', name: 'Öğütme', short: 'Demleme yöntemine göre ince ya da kalın öğütülür.',
      detail: 'Türk kahvesi un kıvamında, espresso ince, filtre kahve orta kalınlıkta öğütülür. Hep demlemeden hemen önce.' },
    { id: 'fincan', name: 'Fincan', short: 'Barista dokunuşuyla fincanınızda.',
      detail: 'Doğru su sıcaklığı (90–96 °C) ve oran ile yolculuk tamamlanır. Afiyet olsun!' }
  ];

  const BRANCHES = [
    { id: 'saathane', name: 'Saathane Şubesi', area: 'İlkadım', address: 'Saathane Meydanı, Kale Mah. No: 8',
      lat: 41.2879, lng: 36.3353, hours: 'Her gün 08:00–22:00', accessible: false,
      accessNote: 'Eski çarşı binası; girişte 2 basamak var, kapıdaki zile basarsanız taşınabilir rampa getiriyoruz.', phone: '0362 000 00 01' },
    { id: 'atakum', name: 'Atakum Sahil Şubesi', area: 'Atakum', address: 'Atatürk Bulvarı, sahil yolu No: 214',
      lat: 41.3335, lng: 36.2678, hours: 'Her gün 09:00–00:00', accessible: true,
      accessNote: 'Düz giriş, deniz tarafında geniş teras, engelli tuvaleti.', phone: '0362 000 00 02' },
    { id: 'dogupark', name: 'Doğupark Şubesi', area: 'Canik', address: 'Doğupark içi, sahil yürüyüş yolu',
      lat: 41.2645, lng: 36.3648, hours: 'Hafta içi 08:00–21:00 · Hafta sonu 09:00–22:00', accessible: true,
      accessNote: 'Bahçe katı, rampalı giriş, masalar arası geniş, çocuk sandalyesi var.', phone: '0362 000 00 03' }
  ];

  const SAMPLE_LOCATION = { lat: 41.2867, lng: 36.3300, label: 'Cumhuriyet Meydanı, İlkadım' };

  /* Gerçek fotoğraflar (Unsplash, images/CREDITS.md) — dosya adı ürün kimliğiyle aynı */
  const PHOTO_ALT = {
    'espresso': 'Ahşap masada, tabağının üstünde kalın kremalı bir espresso',
    'turk-kahvesi': 'Desenli bakır zarfın içinde köpüklü Türk kahvesi, yanında lokum',
    'flat-white': 'Koyu fincanda kalp desenli flat white',
    'cortado': 'Küçük cam bardakta, peçete üstünde cortado',
    'cafe-noisette': 'Beyaz fincanda, bir damla sütle açılmış fındık renginde espresso',
    'latte': 'Tabağında yaprak desenli caffè latte',
    'cappuccino': 'Üstüne kakao serpilmiş, köpüklü cappuccino',
    'v60': 'Beyaz V60 demlikte, terazinin üstünde elle demlenen filtre kahve',
    'dibek': 'Beyaz fincanda kremsi, köpüklü dibek kahvesi',
    'cold-brew': 'Güneşli masada uzun bardakta koyu cold brew',
    'iced-latte': 'Pipetli uzun bardakta katman katman buzlu latte',
    'espresso-tonic': 'Buzlu tonik üzerinde katman oluşturan espresso',
    'affogato': 'Vanilyalı dondurmanın üzerine dökülen sıcak espresso',
    'san-sebastian': 'Yüzeyi yanık, içi kremsi San Sebastian cheesecake',
    'tiramisu': 'Tabakta üstü kakaolu bir dilim tiramisu',
    'fistikli-baklava': 'Beyaz tabakta bol Antep fıstıklı iki dilim baklava',
    'vegan-kek': 'Tabakta katmanlı bir dilim çikolatalı kek',
    'bademli-kurabiye': 'Üstü badem dilimli kakaolu kurabiyeler',
    'trilece': 'Ahududularla servis edilen, sütle ıslanmış bir dilim kek',
    'kruvasan': 'Mantar altlıkta altın rengi, katmanlı tereyağlı kruvasan',
    'brownie': 'Üst üste dizilmiş, parlak kabuklu brownie dilimleri',
    'limonlu-tart': 'Yaban mersinli limonlu tart dilimleri',
    'kestaneli-latte': 'Beyaz fincanda kalp desenli, köpüklü kestaneli latte',
    'tarcinli-yildiz': 'Beyaz krema süslemeli yıldız biçimli tarçınlı kurabiyeler',
    'salep': 'Koyu fincanda üstü tarçınlı köpüklü sıcak içecek',
    'cilekli-tart': 'Taze çileklerle dolu bütün bir çilekli tart',
    'lavantali-latte': 'Pembe-mor tonlu köpüklü lavantalı latte',
    'limonlu-cold-brew': 'Limon dilimli, buzlu bardakta soğuk kahve',
    'seftalili-cold-brew': 'Şeftali dilimleri ve buzla dolu bardakta soğuk içecek',
    'balkabakli-latte': 'Balkabağı ve tarçın çubuklarının yanında yaprak desenli latte',
    'elmali-turta': 'Tabakta bir dilim elmalı turta'
  };
  const ALL_MENU = MENU;
  ALL_MENU.forEach((m) => { m.photo = `images/menu/${m.id}.jpg`; m.photoAlt = PHOTO_ALT[m.id] || m.name; });
  // Menüde: kalıcı ürünler + yalnızca bu mevsimin mevsimlik ürünleri
  const CURRENT_MENU = ALL_MENU.filter((m) => !m.season || m.season.includes(SEASON));

  window.CAFE_DATA = { CATEGORIES, DIETS, CAFFEINE, MENU: CURRENT_MENU, ALL_MENU, SEASONS, SEASON, ORIGINS, STATIONS, BRANCHES, SAMPLE_LOCATION };
})();
