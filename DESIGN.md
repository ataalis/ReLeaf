---
version: alpha
name: Releaf
description: Releaf, Türkiye'deki çöp sorununa odaklanan bir çevre istihbarat platformu. Görsel dil koyu orman yeşili (#1B4332) üzerine kurulu, sakin ve güven veren bir doğa paleti kullanır; zemin hafif yeşile çalan kırık beyazdır (#F3F6F3), metinler yeşil-siyah mürekkep tonundadır. Parlak, "neon" yeşil kullanılmaz, marka rengi bir uyarı ışığı değil, ormanın kendisidir. Renkli vurgular veriye ayrılmıştır; kirlilik ısı haritası sarıdan bordoya giden sıcak bir skala, geri dönüştürülebilirlik oranı ise yeşil skaladır. Mobil (Expo) ve web (React + Tailwind) aynı token setini paylaşır.

colors:
  # Marka: orman skalası (forest). 800 ana renk, mobildeki colors.green ile aynı.
  forest-50: "#F1F8F3"
  forest-100: "#E5F0E8"
  forest-200: "#B7E4C7"
  forest-300: "#95D5B2"
  forest-400: "#74C69D"
  forest-500: "#52B788"
  forest-600: "#40916C"
  forest-700: "#2D6A4F"
  forest-800: "#1B4332"
  forest-900: "#10291E"
  forest-950: "#081C15"

  # Rol tokenları (uygulama kodu bunları kullanır, skalayı değil)
  primary: "{colors.forest-800}"
  primary-pressed: "{colors.forest-900}"
  primary-hover: "{colors.forest-700}"
  primary-soft: "{colors.forest-100}"
  on-primary: "#FFFFFF"
  link: "{colors.forest-700}"
  focus-ring: "{colors.forest-500}"

  # Yüzeyler
  canvas: "#F3F6F3"
  surface: "#FFFFFF"
  surface-muted: "#EEF1EF"
  skeleton: "#E1E7E3"
  surface-inverse: "{colors.forest-950}"
  scrim: "rgba(8, 28, 21, 0.55)"

  # Metin
  ink: "#1C2822"
  ink-muted: "#5E6E66"
  ink-subtle: "#8A9790"
  on-dark: "#FFFFFF"

  # Çizgiler
  line: "#D7E2DA"
  line-strong: "#B9C8BE"

  # Anlamsal durumlar (her biri: metin/ikon rengi + açık zemin)
  success: "{colors.forest-700}"
  success-bg: "{colors.forest-100}"
  warning: "#7A4A12"
  warning-bg: "#FBEFD9"
  warning-accent: "#C27C0E"
  danger: "#A63D3D"
  danger-bg: "#FDF1EF"
  danger-solid: "#A63D3D"
  info: "#1E5A63"
  info-bg: "#E3F0F2"
  notice-bg: "#F4EDE3"

  # Etkinlik türleri (etiket metni / etiket zemini / harita pini)
  event-cleanup: "#1E5A63"
  event-cleanup-bg: "#E3F0F2"
  event-planting: "{colors.forest-800}"
  event-planting-bg: "{colors.forest-100}"
  event-education: "#5B3A6B"
  event-education-bg: "#F1EAF4"
  event-recycling: "#7A4A12"
  event-recycling-bg: "#FBEFD9"
  event-other: "#3E4A44"
  event-other-bg: "#EEF1EF"

  # Kirlilik yoğunluğu (ısı haritası, 5 kademe, sıralı skala)
  pollution-1: "#F6E7A1"
  pollution-2: "#F2C14E"
  pollution-3: "#E8893A"
  pollution-4: "#C8513A"
  pollution-5: "#8E2C3B"

  # Harita
  map-pin-event: "{colors.forest-700}"
  map-pin-selection: "#C27C0E"
  map-cluster: "{colors.forest-800}"
  map-cluster-halo: "rgba(27, 67, 50, 0.25)"

typography:
  display:
    fontFamily: "Inter, -apple-system, system-ui, Roboto, sans-serif"
    fontSize: 32px
    fontWeight: 700
    lineHeight: 1.15
    letterSpacing: -0.5px
  title-lg:
    fontFamily: "Inter, sans-serif"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: -0.3px
  title-md:
    fontFamily: "Inter, sans-serif"
    fontSize: 20px
    fontWeight: 600
    lineHeight: 1.3
    letterSpacing: 0
  title-sm:
    fontFamily: "Inter, sans-serif"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 1.35
    letterSpacing: 0
  body:
    fontFamily: "Inter, sans-serif"
    fontSize: 15px
    fontWeight: 400
    lineHeight: 1.45
    letterSpacing: 0
  body-sm:
    fontFamily: "Inter, sans-serif"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 1.4
    letterSpacing: 0
  label:
    fontFamily: "Inter, sans-serif"
    fontSize: 13px
    fontWeight: 600
    lineHeight: 1.3
    letterSpacing: 0
  caption:
    fontFamily: "Inter, sans-serif"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 1.3
    letterSpacing: 0
  badge:
    fontFamily: "Inter, sans-serif"
    fontSize: 11px
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: 0.2px
  metric:
    fontFamily: "Inter, sans-serif"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 1.1
    letterSpacing: -0.3px
    fontVariant: tabular-nums
  button:
    fontFamily: "Inter, sans-serif"
    fontSize: 15px
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: 0

spacing:
  xxs: 2px
  xs: 4px
  sm: 8px
  md: 12px
  lg: 16px
  xl: 24px
  xxl: 32px
  xxxl: 48px
  screen: 16px
  card: 14px

rounded:
  sm: 8px
  md: 12px
  lg: 16px
  xl: 24px
  full: 9999px

shadows:
  none: none
  card: "0 1px 2px rgba(16, 41, 30, 0.06)"
  raised: "0 4px 12px rgba(16, 41, 30, 0.10)"
  overlay: "0 12px 32px rgba(16, 41, 30, 0.18)"

motion:
  fast: 150ms
  base: 250ms
  slow: 400ms

components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.button}"
    rounded: "{rounded.md}"
    padding: 14px 20px
    height: 48px
  button-secondary:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.primary}"
    borderColor: "{colors.line-strong}"
    typography: "{typography.button}"
    rounded: "{rounded.md}"
    height: 48px
  button-ghost:
    backgroundColor: transparent
    textColor: "{colors.link}"
    typography: "{typography.button}"
  button-danger:
    backgroundColor: "{colors.danger-solid}"
    textColor: "{colors.on-primary}"
    typography: "{typography.button}"
    rounded: "{rounded.md}"
    height: 48px
  text-input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    borderColor: "{colors.line}"
    typography: "{typography.body}"
    rounded: "{rounded.md}"
    padding: 12px
    height: 48px
  card:
    backgroundColor: "{colors.surface}"
    borderColor: "{colors.line}"
    rounded: "{rounded.lg}"
    padding: "{spacing.card}"
    shadow: "{shadows.none}"
  notice:
    backgroundColor: "{colors.notice-bg}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: 12px
  status-badge:
    typography: "{typography.badge}"
    rounded: "{rounded.full}"
    padding: 3px 10px
  event-type-tag:
    typography: "{typography.badge}"
    rounded: "{rounded.full}"
    padding: 3px 10px
  event-card:
    backgroundColor: "{colors.surface}"
    borderColor: "{colors.line}"
    rounded: "{rounded.lg}"
    coverHeight: 140px
    padding: "{spacing.card}"
  map-popup-card:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.md}"
    width: 240px
    shadow: "{shadows.overlay}"
  heatmap-legend:
    backgroundColor: "{colors.surface}"
    typography: "{typography.caption}"
    rounded: "{rounded.md}"
    shadow: "{shadows.raised}"
  recyclability-meter:
    trackColor: "{colors.surface-muted}"
    fillColor: "{colors.forest-600}"
    rounded: "{rounded.full}"
    height: 8px
  kpi-tile:
    backgroundColor: "{colors.surface}"
    borderColor: "{colors.line}"
    typography: "{typography.metric}"
    rounded: "{rounded.lg}"
    padding: 16px
  rating-stars:
    filledColor: "{colors.warning-accent}"
    emptyColor: "{colors.line-strong}"
    size: 18px
  tab-bar:
    backgroundColor: "{colors.surface}"
    activeColor: "{colors.primary}"
    inactiveColor: "{colors.ink-muted}"
    borderColor: "{colors.line}"
    height: 62px
  top-nav:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    borderColor: "{colors.line}"
    height: 64px
---

# Releaf Tasarım Sistemi

Bu dosya Releaf'in mobil uygulaması (`MobileApp/`, Expo), web sürümü (`WebApp/`, React + Tailwind) ve ileride gelecek belediye paneli için tek görsel kaynaktır. Yukarıdaki YAML ön bölümü makinenin okuyacağı token setidir; aşağıdaki bölümler bu tokenların ne zaman ve nasıl kullanılacağını anlatır. Yeni bir ekran ya da bileşen yazan herkes (insan veya yapay zeka ajanı) önce bu dosyayı okumalıdır.

Biçim, [Google Stitch DESIGN.md](https://stitch.withgoogle.com/docs/design-md/specification/) yapısını ve [awesome-design-md](https://github.com/voltagent/awesome-design-md) koleksiyonundaki 9 bölümlü düzeni izler. İçerik tamamen Releaf'e aittir.

## 1. Görsel Tema ve Atmosfer

Releaf bir yandan gönüllülerin etkinliğe katıldığı sıcak bir topluluk uygulaması, öbür yandan belediyelere veri satan ciddi bir analiz aracıdır. Tasarım bu iki yüzü tek bir dilde buluşturur:

- **Orman, neon değil.** Ana renk koyu orman yeşili `#1B4332`. Doygun, parlak yeşiller (Tailwind `green-500/600` gibi) kullanılmaz; çevre temalı ürünlerin çoğu o tonları kullandığı için ayırt edici değildir ve beyaz metinle zayıf kontrast verir.
- **Sakin zemin, yoğun veri.** Arayüz kromu (zemin, kart, çizgi) bilerek düşük kontrastlı ve yeşile çalan nötrlerdir. Göz alıcı renkler yalnızca veride görünür: kirlilik ısı haritası, geri dönüşüm oranı, durum rozetleri.
- **Fotoğraf merkezli.** Vatandaş fotoğrafları ve etkinlik kapakları içeriğin kendisidir. Kartlar fotoğrafı kırpmadan, köşeleri yuvarlatılmış bir çerçeve içinde öne çıkarır; üstüne gereksiz gradyan ya da gölge eklenmez.
- **Yoğunluk:** Mobil ve vatandaş web arayüzü ferah (16px ekran kenarı, 12px öğe aralığı). Belediye paneli daha yoğun (tablo satırları 40px, 8px aralık) ama aynı renk ve tipografi kurallarını kullanır.
- **Dil:** Arayüzün dili Türkçedir. Ham İngilizce değerler (`Pending`, `Completed`, enum adları) hiçbir zaman kullanıcıya gösterilmez; her zaman bölüm 4'teki Türkçe etiketlere çevrilir.

## 2. Renk Paleti ve Rolleri

### Marka (forest skalası)

| Token | Hex | Rol |
|---|---|---|
| `forest-800` / `primary` | `#1B4332` | Birincil buton, aktif sekme, başlık vurgusu, küme balonu. Beyaz metinle 11:1 kontrast. |
| `forest-700` / `primary-hover`, `link` | `#2D6A4F` | Hover, metin bağlantıları, etkinlik pini. Beyaz üzerinde 6.4:1. |
| `forest-600` | `#40916C` | Yalnızca dolgu: ilerleme çubuğu, grafik. **Üzerine küçük beyaz metin konmaz** (3.8:1). |
| `forest-500` / `focus-ring` | `#52B788` | Odak halkası, koyu zeminde vurgu. |
| `forest-100` / `primary-soft` | `#E5F0E8` | Seçili satır, yumuşak rozet zemini, avatar zemini. |
| `forest-50` | `#F1F8F3` | Bölüm arka planı, hover zemini. |
| `forest-900` / `forest-950` | `#10291E` / `#081C15` | Basılı durum, koyu hero bandı, footer. |

### Yüzey, metin ve çizgi

| Token | Hex | Rol |
|---|---|---|
| `canvas` | `#F3F6F3` | Uygulama zemini (mobil ve web `body`). Saf beyaz zemin kullanılmaz. |
| `surface` | `#FFFFFF` | Kart, input, sekme çubuğu, navbar. |
| `surface-muted` | `#EEF1EF` | Pasif alan, ilerleme izi. |
| `skeleton` | `#E1E7E3` | Yüklenirken içeriğin yerini tutan taslak parçaları; üzerinden açık bir ışık geçer. |
| `ink` | `#1C2822` | Ana metin (canvas üzerinde 14:1). |
| `ink-muted` | `#5E6E66` | İkincil metin, meta bilgisi, pasif sekme (4.9:1, AA geçer). |
| `ink-subtle` | `#8A9790` | Yalnızca placeholder ve devre dışı metin. Bilgi taşıyan metinde kullanılmaz. |
| `line` | `#D7E2DA` | Kart kenarı, ayraç, input kenarı. |
| `line-strong` | `#B9C8BE` | İkincil buton kenarı, boş yıldız. |

### Anlamsal durumlar

Her durumun bir metin rengi ve bir açık zemini vardır; rozetler ve uyarı kutuları bu ikiliyi kullanır. Tüm metin/zemin çiftleri en az 5.5:1 kontrast verir.

| Durum | Metin | Zemin | Kullanım |
|---|---|---|---|
| success | `#2D6A4F` | `#E5F0E8` | Analiz tamamlandı, katıldın, kaydedildi |
| warning | `#7A4A12` | `#FBEFD9` | Analiz bekliyor, konum doğruluğu düşük |
| danger | `#A63D3D` | `#FDF1EF` | Hata, silme onayı, analiz başarısız |
| info | `#1E5A63` | `#E3F0F2` | Bilgilendirme, yaklaşan etkinlik |
| notice | `ink` | `#F4EDE3` | Nötr açıklama kutusu (mobil `Notice`) |

`warning-accent` (`#C27C0E`) yalnızca ikon, yıldız ve harita seçim pini içindir; metin rengi olarak kullanılmaz (beyaz üzerinde 3.4:1).

### Etkinlik türleri

Web'deki mavi/mor/sarı Tailwind etiketleri yerine doğa tonlarında, birbirinden ayırt edilebilir bir set:

| Tür (`eventType`) | Etiket | Metin | Zemin |
|---|---|---|---|
| `temizlik` | Çevre Temizliği | `#1E5A63` (deniz) | `#E3F0F2` |
| `agaclandirma` | Ağaçlandırma | `#1B4332` (orman) | `#E5F0E8` |
| `egitim` | Çevre Eğitimi | `#5B3A6B` (erik) | `#F1EAF4` |
| `geridonusum` | Geri Dönüşüm | `#7A4A12` (toprak) | `#FBEFD9` |
| `diger` | Diğer | `#3E4A44` | `#EEF1EF` |

Sahil temizliği gibi yeni türler eklenirse önce bu tabloya bir satır eklenir; renk, mevcut beşinden açıkça ayrışmalıdır.

### Kirlilik ısı haritası skalası

Sıralı (sequential) bir skala: açık sarıdan koyu bordoya, parlaklık her kademede tek yönde düşer. Bu sayede renk körlüğünde ve gri tonlamada da sıralama okunur. Yeşil bu skalada **yoktur**; marka rengiyle "temiz" anlamı karışmasın diye temiz bölge boyanmaz, harita altlığı görünür kalır.

| Kademe | Token | Hex | Anlam (önerilen eşik, 1 km² başına doğrulanmış gözlem) |
|---|---|---|---|
| 1 | `pollution-1` | `#F6E7A1` | Düşük (1–2) |
| 2 | `pollution-2` | `#F2C14E` | Orta (3–5) |
| 3 | `pollution-3` | `#E8893A` | Yüksek (6–10) |
| 4 | `pollution-4` | `#C8513A` | Çok yüksek (11–20) |
| 5 | `pollution-5` | `#8E2C3B` | Kritik (20+) |

Isı katmanı haritanın üstünde %55–70 opaklıkla çizilir. Eşikler ürün kararıdır ve veri geldikçe güncellenir; renkler sabittir. 4 ve 5. kademe üzerine metin yazılacaksa beyaz kullanılır, 1–3 üzerinde `ink`.

### Geri dönüştürülebilirlik oranı (yapay zeka çıktısı)

Fotoğraftaki geri dönüştürülebilir malzeme oranı (%0–100) `recyclability-meter` ile gösterilir. Dolgu `forest-600`, iz `surface-muted`. Oranın yanında her zaman sayı yazılır (`%62 geri dönüştürülebilir`); renk tek başına bilgi taşımaz. Malzeme kırılımı (plastik, cam, metal, kağıt, organik, diğer) grafiklerde gösterilecekse kategorik renkler için `dataviz` kurallarıyla ayrı bir palet tanımlanır ve bu bölüme eklenir.

## 3. Tipografi Kuralları

- **Yazı tipi:** Inter, iki platformda da. Web'de zaten Tailwind `fontFamily.sans` olarak tanımlı. Mobilde `@expo-google-fonts/inter` ile yüklenir; ağırlık `fontFamily` adıyla verilir (`Inter_600SemiBold`), `fontWeight` ile sentezlenmez. Yüklenemezse sistem fontuna düşülür.
- **Rakamlar:** Puan, katılımcı sayısı, yüzdeler ve belediye panelindeki tüm metrikler `tabular-nums` kullanır.

| Stil | Boyut / Ağırlık | Kullanım |
|---|---|---|
| `display` | 32 / 700 | Web hero başlığı, panelde sayfa başlığı |
| `title-lg` | 28 / 700 | Mobil ekran başlığı (`AppScreen` başlığı, renk `primary`) |
| `title-md` | 20 / 600 | Bölüm başlığı, etkinlik detay başlığı |
| `title-sm` | 16 / 600 | Kart başlığı, liste öğesi başlığı |
| `body` | 15 / 400 | Gövde metni, input |
| `body-sm` | 13 / 400 | Kart açıklaması, meta bilgi |
| `label` | 13 / 600 | Form etiketi, tablo başlığı |
| `caption` | 12 / 500 | Tarih, konum, harita lejantı |
| `badge` | 11 / 600 | Durum rozeti, etkinlik türü etiketi |
| `metric` | 28 / 700 | KPI kutusundaki büyük sayı |
| `button` | 15 / 600 | Tüm butonlar |

İlkeler: Bir ekranda en fazla üç tipografi kademesi. Tamamı büyük harf yalnızca `badge` içinde ve kısa (tek kelime) etiketlerde kabul edilir; Türkçe büyük harf dönüşümü `tr-TR` yerel ayarıyla yapılır (`i → İ`).

## 4. Bileşen Stilleri

Mobilde bileşenler `MobileApp/src/components/` altında, web'de `WebApp/src/components/ui/` altında yaşar. İki tarafta da aynı ad, aynı varyant ve aynı durumlar kullanılır.

### Butonlar

- **`button-primary`**: `primary` dolgu, beyaz metin, 12px köşe, 48px yükseklik. Ekranda tek bir ana eylem ("Etkinliğe katıl", "Gözlemi kaydet"). Basılı: `primary-pressed`. Web hover: `primary-hover`.
- **`button-secondary`**: beyaz zemin, `primary` metin, `line-strong` kenar. "Vazgeç", "Etkinlikten ayrıl".
- **`button-ghost`**: zeminsiz `link` rengi metin. "Tümünü gör", ikincil bağlantılar.
- **`button-danger`**: `danger-solid` dolgu. Yalnızca onay diyaloğundaki yıkıcı eylem ("Etkinliği sil").
- **Devre dışı:** zemin `surface-muted`, metin `ink-subtle`. Opaklık hilesiyle soluklaştırılmaz.
- **Yükleniyor:** buton genişliği korunur, etiket "Kaydediliyor…" gibi bir fiile döner ya da yerinde bir spinner gösterilir; buton devre dışı olur.
- Boyutlar: `sm` 36px (kartların içinde, harita popup'ında), `md` 48px (varsayılan). Dokunma alanı hiçbir zaman 44px'in altına inmez.

### Form alanları

`text-input`: beyaz zemin, 1px `line` kenar, 12px köşe, 48px yükseklik, placeholder `ink-subtle`. Odakta kenar `forest-700` olur ve 3px `focus-ring` halkası (web) eklenir. Hatada kenar `danger` olur, altında `caption` boyutunda `danger` renkli açıklama yazılır. Etiket alanın üstündedir (`label`), placeholder etiketin yerine geçmez.

### Kart ve bilgi kutuları

- **`card`**: beyaz, 1px `line` kenar, 16px köşe, 14px iç boşluk, gölgesiz. Web'deki `shadow-md` kart alışkanlığı bırakılır; ayrım kenar çizgisiyle sağlanır.
- **`notice`**: `notice-bg` zemin, 12px köşe. Nötr açıklama. Durum bildiren kutular (başarı/hata) `success-bg` / `danger-bg` ile aynı şekli kullanır ve solda bir ikon taşır.

### Durum rozetleri (`status-badge`)

Kapsül şekli, `badge` tipografisi, durum renginin metin + zemin ikilisi. Ham backend değeri asla gösterilmez:

| Alan | Backend değeri | Rozet metni | Durum rengi |
|---|---|---|---|
| Gözlem analizi | `Pending` | Analiz bekliyor | warning |
| Gözlem analizi | `Completed` | Analiz edildi | success |
| Gözlem analizi | `Failed` | Analiz edilemedi | danger |
| Etkinlik | gelecek tarih | Yaklaşıyor | info |
| Etkinlik | `isCompleted: true` | Tamamlandı | nötr (`surface-muted` / `ink-muted`) |
| Katılım | katıldı | Katılıyorsun | success |

Eşleme her iki istemcide tek bir yardımcı fonksiyonda tutulur; bilinmeyen değer "Bilinmiyor" olarak, nötr renkte gösterilir.

### Etkinlik kartı (`event-card`)

Releaf'in en sık görülen bileşeni. Yapı yukarıdan aşağıya:

1. Kapak fotoğrafı, 140px yükseklik, üst köşeler kartla aynı yuvarlaklıkta. Fotoğraf yoksa `forest-50` zemin üzerine ortada etkinlik türü ikonu.
2. `event-type-tag` (sol üstte, fotoğrafın altında).
3. Başlık (`title-sm`, en fazla 2 satır).
4. Meta satırları (`caption`, `ink-muted`, her birinin solunda 14px ikon): tarih ve saat (`tr-TR`, "12 Aralık 2026, 10:00"), konum (tek satır, kesilir), katılımcı sayısı ("24 katılımcı").
5. Varsa durum rozeti (Tamamlandı / Katılıyorsun).
6. Liste görünümünde tüm kart dokunulabilir; ayrı "Detayları gör" butonu yalnızca harita popup'ında (`map-popup-card`, 240px genişlik, `sm` buton) bulunur.

### Harita bileşenleri

- **Etkinlik pini:** mevcut yaprak içeren damla SVG'si (`mapIcons.js`), dolgu `map-pin-event`. Etkinlik türüne göre pin rengi değiştirilmez; harita sade kalır, tür popup'ta okunur.
- **Seçim pini:** aynı şekil, %25 büyük, `map-pin-selection` (amber).
- **Küme balonu:** `map-cluster` dolgu, beyaz sayı, 6px `map-cluster-halo` halesi. Boyutlar mevcut 36 / 44 / 52px.
- **Kirlilik ısı katmanı:** bölüm 2'deki 5 kademe. Isı katmanı ve etkinlik pinleri aynı anda açıkken pinler üstte çizilir.
- **`heatmap-legend`:** haritanın sol altında beyaz kart, `raised` gölge. 5 renk karesi yan yana, altında "Düşük" ve "Kritik" uç etiketleri, üstünde "Kirlilik yoğunluğu" başlığı ve verinin tarih aralığı ("Son 30 gün").
- **Gözlem noktası** (ısı katmanı yerine tek tek gösterilirken): 10px daire, kademe rengi, 2px beyaz kenar.

### Gözlem ve yapay zeka sonucu

Fotoğraf yükleme sonrası gösterilen kart: fotoğraf küçük resmi (12px köşe), durum rozeti, analiz tamamlandıysa `recyclability-meter` ve altında "%62 geri dönüştürülebilir" metni. Analiz bekliyorsa ölçer yerine `warning` renkli "Analiz bekliyor" rozeti ve "Sonuç hazır olunca burada görünecek." açıklaması.

### Belediye paneli (SaaS, web)

- **Düzen:** solda 240px sabit kenar menüsü (`surface`, `line` sağ kenar), üstte 64px başlık çubuğu, içerik `canvas` zemininde. Menü öğesi aktifken `primary-soft` zemin ve `primary` metin.
- **`kpi-tile`:** beyaz kart, üstte `label` (`ink-muted`, ör. "Bu ay gelen bildirim"), altta `metric` sayı, yanında değişim oranı ("▲ %12" değil, ikonla: artış kirlilik için kötüyse `danger`, iyiyse `success`). Bir satırda 3–4 kutu.
- **Bölge tablosu:** 40px satır, `line` ayraç, başlıklar `label`. Kirlilik sütunu sayıyı ve yanında 10px kademe rengi noktasını gösterir. Satır hover `forest-50`.
- **Rota ve araç önerisi kartı:** harita küçük resmi + öneri metni ("Kadıköy 3. bölge: haftada 2 yerine 4 toplama önerilir") + `button-secondary` "Rotayı gör". Öneriler kesin hüküm değil, öneri dilinde yazılır.
- Grafikler için `dataviz` becerisinin kuralları geçerlidir; marka rengi tek seri grafiklerde `forest-700`, kirlilik verisinde bölüm 2'deki skala kullanılır.

### Belediye değerlendirmesi (`rating-stars`)

1–5 yıldız, dolu yıldız `warning-accent`, boş yıldız `line-strong`, 18px (özet) veya 32px (puan verme ekranı). Her zaman yanında sayısal ortalama ve oy sayısı yazılır ("4,2 · 318 değerlendirme", ondalık ayırıcı virgül). Puan verme ekranında yıldızlar 44px dokunma alanına sahiptir.

### Navigasyon ve ikonlar

- **İkon seti: Feather**, iki platformda da. Web zaten `react-icons/fi` kullanıyor; mobilde `@expo/vector-icons` içindeki `Feather` kullanılır. Unicode karakterlerle (`◎ ▣ ◐ ◯`) ikon taklidi yapılmaz.
- **Mobil sekme çubuğu (`tab-bar`):** Harita `map`, Etkinlikler `calendar`, Çekim `camera`, Profil `user`. 24px ikon, aktif `primary`, pasif `ink-muted`, etiket her zaman görünür.
- **Web navbar (`top-nav`):** beyaz, 64px, alt kenarda 1px `line` (gölge yerine). Aktif bağlantı `primary-soft` zemin + `primary` metin.
- İkon boyutları: 14px (meta satırı), 20px (buton içi), 24px (navigasyon).

## 5. Yerleşim İlkeleri

- **Aralık skalası (4 tabanlı):** 2, 4, 8, 12, 16, 24, 32, 48. Arada bir değer gerekirse en yakın kademe seçilir.
- **Ekran kenarı:** mobilde 16px (`spacing.screen`). Web içerik genişliği en fazla 1200px, yan boşluk 16px (mobil) / 24px (masaüstü).
- **Dikey ritim:** aynı gruptaki öğeler arası 8–12px, gruplar arası 24px. React Native'de `gap` tercih edilir, `margin` değil.
- **Izgara:** web'de etkinlik kartları 1 / 2 / 3 sütun (mobil / tablet / masaüstü), 16px aralık. Panelde KPI satırı 4 sütun.
- **Harita ekranları** tam ekran açılır; kontroller (arama, katman seçimi, lejant) haritanın üstünde yüzen kartlardır ve kenarlardan 12px içeridedir.

## 6. Derinlik ve Yükselti

Releaf çoğunlukla düzdür; derinlik kenar çizgisiyle verilir. Üç gölge kademesi vardır, gölge rengi siyah değil koyu orman tonudur:

| Token | Değer | Kullanım |
|---|---|---|
| `none` | – | Kartlar, liste, navbar (kenar çizgisiyle ayrılır) |
| `card` | `0 1px 2px rgba(16,41,30,.06)` | Web'de dokunulabilir kartın hover durumu |
| `raised` | `0 4px 12px rgba(16,41,30,.10)` | Harita üstü yüzen kontroller, lejant, açılır menü |
| `overlay` | `0 12px 32px rgba(16,41,30,.18)` | Diyalog, harita popup'ı, alt sayfa (bottom sheet) |

Modal arka planı `scrim`. Mobilde gölgeler `boxShadow` dizesiyle verilir, eski `shadow*` / `elevation` özellikleri kullanılmaz.

Köşe yuvarlaklığı: 8px (rozet dışı küçük öğeler, küçük resim), 12px (buton, input, popup, bilgi kutusu), 16px (kart), 24px (alt sayfa üst köşeleri), tam (rozet, avatar, küme balonu). Mobilde kapsül dışındaki her yuvarlak köşeye `borderCurve: "continuous"` eklenir.

## 7. Yapılacaklar ve Yapılmayacaklar

**Yap**

- Rengi rol tokenıyla ver (`primary`, `ink-muted`), skala adımıyla değil (`forest-800`) ve asla ham hex ile değil.
- Her durumu Türkçe, insan diliyle göster; ham enum değerlerini çevir.
- Renkle verilen her bilgiyi metin ya da ikonla tekrarla (ısı haritası lejantı, oran yüzdesi, değişim oku).
- Tarih, saat ve sayıları `tr-TR` ile biçimlendir (ondalık virgül, "12 Aralık 2026").
- Fotoğrafa alan ver; kartın en büyük öğesi fotoğraftır.
- Boş durumlarda ne yapılacağını söyle: "Yakında etkinlik yok. İlk etkinliği sen oluştur." + buton.

**Yapma**

- Tailwind'in varsayılan `green-*`, `blue-*`, `purple-*`, `yellow-*`, `gray-*` sınıflarını kullanma; Releaf tokenlarına eşlenmiş sınıfları kullan.
- `forest-600` ve daha açık yeşillerin üzerine beyaz küçük metin koyma.
- Kirlilik verisini yeşille gösterme; yeşil marka ve "iyi" anlamına ayrılmıştır.
- Unicode simgeleri ya da emojiyi ikon yerine kullanma.
- Kartlara hem kenar hem belirgin gölge verme; birini seç (varsayılan: kenar).
- Bir ekrana birden fazla `button-primary` koyma.
- Gradyanı veri ya da metin zemini olarak kullanma. Tek istisna: web ana sayfa hero bandında `forest-900 → forest-700` dikey geçiş.

## 8. Duyarlı Davranış

| Kırılma noktası | Genişlik | Davranış |
|---|---|---|
| mobil | < 640px | Tek sütun, navbar hamburger menüye döner, harita tam genişlik |
| tablet | 640–1023px | Etkinlik kartları 2 sütun, panel kenar menüsü ikona daralır (64px) |
| masaüstü | ≥ 1024px | 3 sütun kart, panel kenar menüsü 240px açık |

Bu değerler Tailwind'in `sm` (640) ve `lg` (1024) kırılma noktalarıyla aynıdır.

- **Dokunma alanı:** en az 44×44px (buton, sekme, yıldız, harita kontrolleri).
- **Katlanma stratejisi:** etkinlik detayında masaüstünde iki sütun (sol: fotoğraf ve açıklama, sağ: tarih/konum/katılım kartı ve harita), mobilde tek sütunda bu sırayla alt alta. Belediye panelindeki tablolar mobilde kart listesine döner.
- Isı haritası lejantı dar ekranda tek satır yatay şerit olarak haritanın altına yapışır.

## 9. Ajan İçin Prompt Rehberi

### Hızlı renk referansı

```
Birincil:       #1B4332 (primary)      hover #2D6A4F   basılı #10291E
Zemin:          #F3F6F3 (canvas)       kart  #FFFFFF
Metin:          #1C2822 (ink)          ikincil #5E6E66
Çizgi:          #D7E2DA (line)
Başarı/Uyarı/Hata/Bilgi metni: #2D6A4F / #7A4A12 / #A63D3D / #1E5A63
Kirlilik 1→5:   #F6E7A1 #F2C14E #E8893A #C8513A #8E2C3B
Yazı tipi:      Inter    İkonlar: Feather
```

### Mevcut koddan token eşlemesi

Mobil `MobileApp/src/theme.ts` mevcut adları korunur, yeni rol tokenları eklenir:

| Mevcut | Yeni rol |
|---|---|
| `colors.green` `#1B4332` | `primary` |
| `colors.greenSoft` `#2D6A4F` | `primary-hover` / `link` |
| `colors.background` | `canvas` |
| `colors.card` | `surface` |
| `colors.text` | `ink` |
| `colors.muted` | `ink-muted` |
| `colors.line` | `line` |
| `colors.danger` `#8C3A3A` | `danger` `#A63D3D` (yeni değer) |
| `colors.notice` | `notice-bg` |

Web `tailwind.config.js` içindeki `brand` skalası `forest` değerleriyle değiştirilir. Kod tabanındaki en sık kullanımlar şöyle taşınır: `brand-600` (birincil buton) → `primary` (`#1B4332`), `brand-700` (hover) → `primary-hover`, `brand-500` (ikon/vurgu) → `forest-700`, `brand-50/100` → `forest-50/100`. `gray-*` sınıfları `ink`, `ink-muted`, `line`, `surface-muted` tokenlarına; `red-*` sınıfları `danger` ailesine; `index.css` içindeki küme rengi `#16a34a` ve `mapIcons.js` içindeki pin renkleri `map-*` tokenlarına eşlenir.

### Hazır promptlar

- "Releaf DESIGN.md'ye göre mobil etkinlik listesi ekranı yap: `canvas` zemin, `title-lg` başlık, `event-card` bileşenleri 12px aralıkla, boş durumda Türkçe açıklama ve `button-primary`."
- "Belediye paneli için genel bakış sayfası oluştur: 4 `kpi-tile`, altında kirlilik ısı haritası ve `heatmap-legend`, sağda en kirli 10 bölgenin tablosu. Renkleri yalnızca DESIGN.md tokenlarından al."
- "Gözlem sonuç kartı yap: fotoğraf küçük resmi, `status-badge` (Analiz bekliyor / Analiz edildi), tamamlandıysa `recyclability-meter` ve yüzde metni."
- "Belediye değerlendirme ekranı: belediye adı, `rating-stars` ile ortalama, 5 kategori için 32px yıldızla puan verme, isteğe bağlı yorum alanı ve `button-primary` 'Değerlendirmeyi gönder'."

## Bilinen Boşluklar

- **Koyu tema** henüz tanımlı değil. Eklendiğinde her rol tokenına koyu karşılık verilecek; skala adları değişmeyecek.
- **Malzeme kırılımı grafik paleti** (plastik, cam, metal vb.) yapay zeka modeli çıktısı netleşince tanımlanacak.
- **Isı haritası eşikleri** örnek değerlerdir; gerçek veri dağılımına göre kalibre edilmeli.
- **Logo ve illüstrasyon** kuralları bu dosyanın kapsamı dışında.
- Bu dosya hedefi tanımlar; tokenların koda uygulanması (theme.ts genişletmesi, Tailwind config, ikon değişimi, durum çevirileri) ayrı bir iştir.
