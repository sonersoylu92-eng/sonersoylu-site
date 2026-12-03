# Dizi projesi — "KAYIT DIŞI" · ana plan

Son güncelleme: 2 Aralık 2026 · Durum: **4b bitti. 4 (kanalı açmak) ve 5 (ElevenLabs) senden bekliyor.**

## Alınan kararlar (2 Aralık 2026)
| Konu | Karar |
|---|---|
| Tür | Genel gizem/gerilim, kurgu dizi, **yeni kanal** |
| Dizi | "KAYIT DIŞI": kaset restoratörü Defne, 1996'da kaybolan bir gelinin kasetinde kendi adını duyar → `kayit-disi/BIBLE.md` |
| Bölüm | ~10 dk, 16:9, haftada 1 · sezon 8 bölüm |
| Ses | ElevenLabs yapay ses (çok karakterli) |
| Görüntü | Önce **ücretsiz pilot**: hareketli grafik (HyperFrames) + gerçek sesten spektrogram + çizimler. İzlenirse yapay zekâ görüntüye geçilir. |
| Platform | YouTube (ana) + YouTube Shorts + TikTok (tanıtım, dikey parçalar) |

## Eski kanal hakkında itirazım
**The Turbine Tech kanalını silme.** Silme geri alınamaz. sonersoylu.com o kanaldaki videolara bağlantı veriyor
("Son paylaşım"). Kanal, bilirkişilik ve mentorluk hedefine de hizmet ediyor. Yeni kanal aynı Google hesabının
altında ücretsiz açılır; eski kanalı silmek yeni kanala hiçbir şey kazandırmaz. İstemiyorsan yalnız video yüklemeyi
bırak. Eski kanalı yeni diziye çevirmek de olmaz: türbin izleyicisi gizem dizisini izlemez ve bu, algoritmaya kötü
sinyal verir.

## Gerçekçi tablo (önce bunu bil)
- **YouTube eşiği değişiyor.** 1 Şubat 2027'den itibaren yeni başvurularda 1.000 abone + son 365 günde
  **8.000 saat** (ya da son 90 günde 20 milyon Shorts izlenmesi) isteniyor; bugün 4.000 saat. Yeni kanal sıfırdan
  başlıyor ve 2 ayda 4.000 saate yetişmesi gerçekçi değil. Hedefimiz 8.000 saat.
- **Hesap (bana ait, varsayım):** bölüm ~9,5 dk, izleyici ortalama %40 izlerse izlenme başına ~3,8 dk eder.
  8.000 saat için yılda ~126.000 uzun video izlenmesi gerekir, yani **haftada ~2.400**. Bunu yakalayan yeni kanal
  az. O yüzden pilot bölümün 7 günlük verisine bakıp devam ya da değişiklik kararı vereceğiz.
- **Ara eşik:** 500 abone + 3.000 saat (ya da 90 günde 3 milyon Shorts izlenmesi). Bu, kanal üyeliği ve
  Süper Teşekkürler gibi hayran desteği özelliklerini açar.
- **TikTok:** Creator Rewards'ın Türkiye'de açık olup olmadığı belirsiz (resmî liste yok). Açıksa TikTok Studio →
  Creator Tools'ta görünür. TikTok'un asıl işi izleyiciyi YouTube'a taşımak.
- **Kurallar:** YouTube 2025'ten beri seri üretilmiş, şablon içerikten para kazandırmıyor ("inauthentic content").
  Bizim kalkanımız: özgün, insan yönetiminde yazılmış hikâye, her bölümde farklı görsel kurgu, şablon tekrarı yok.
  Her videoda "Bu hikâye kurgudur, seslendirmede yapay zekâ kullanılmıştır" yazacak.

## Maliyet
| Kalem | Aylık | Not |
|---|---|---|
| ElevenLabs Starter | ~6 $ (yıllık ödemede ~5 $) | 30.000 kredi/ay, ticari kullanım hakkı var (ücretsiz planda **yok**). Bölüm 1 ≈ 6.600 karakter; deneme kayıtlarıyla ~10.000. Starter ayda ~3 bölüme yeter; haftalık yayında Creator planına geçmek gerekebilir. Fiyatı üyelikte kontrol et. |
| Görüntü (pilot) | 0 ₺ | HyperFrames + ffmpeg, bu ortamda |
| Müzik ve efekt | 0 ₺ | Telifsiz kitaplık, üretilmiş cızırtı ve drone. Ticari şarkı **yok** (Content ID). |

## Adımlar
| # | Adım | Kim | Durum |
|---|---|---|---|
| 1 | Kararlar: tür, ses, bütçe, kanal | Sen | ✅ |
| 2 | Hikâye bibliası + 8 bölümlük sezon planı → `kayit-disi/BIBLE.md` | Ben | ✅ |
| 3 | Bölüm 1 senaryosu (959 kelime, tahmini 9–10 dk) → `kayit-disi/bolum-01/senaryo.md` | Ben | ✅ onaylandı (2 Ara) |
| 4 | Yeni kanalı aç: ad **Gece Arşivi** (2 Ara kararı) → `kanal/KANAL.md` | Sen | sırada |
| 4b | Logo, kapak görseli, açıklama, anahtar kelimeler → `kanal/` | Ben | ✅ |
| 5 | ElevenLabs Starter üyeliği. Ödeme tuşu sende. Bitince "hazır" de; anahtarı güvenli bir formla isterim, sohbete yapıştırma. | Sen → Ben | sırada |
| 6 | Sesleri seç (Defne, Nermin, Selma, Ozan, anonsçu), seslendir, Whisper ile geri yazdırıp kontrol et | Ben | |
| 7 | Ses tasarımı: bant cızırtısı, kaset filtresi, yağmur, telefon, drone müzik | Ben | |
| 8 | Görseller (1920×1080): kaset, spektrogram, etiketler, harita, gazete, zarf + her sahneden kare kontrolü | Ben | 🟡 10 karelik görsel kit hazır (`kayit-disi/gorsel/kit.html`, önizleme `pano.jpg`); hareket ve spektrogram sesten sonra |
| 9 | Render + .srt altyazı + 1280×720 kapak + bölüm zaman damgaları | Ben | |
| 10 | Yayın paketi: başlık (≤60 karakter), açıklama, etiketler, oynatma listesi, kurgu/yapay zekâ beyanı | Ben | |
| 11 | YouTube'a yükle (paket kopyala-yapıştır hazır, Cuma 20.00 prömiyer) | Sen | |
| 12 | 3 YouTube Shorts + TikTok için dikey parçalar (büyük altyazı, "devamı YouTube'da") | Ben | |
| 12b | TikTok hesabını bir kez bağla, sonra yayını ben yaparım (Higgsfield TikTok bağlantısı) | Sen → Ben | |
| 13 | 7. gün ölçümü: tıklama oranı, ortalama izleme süresi, 30. saniyede kalan izleyici → Bölüm 2 ayarı | Ben (sen Studio ekran görüntüsü atarsın) | |

## Adım 4 — Yeni kanal (sen, ~2 dk, telefondan olur)
1. Tarayıcıda (telefonda da olur) **youtube.com/channel_switcher** adresini aç → **"Kanal oluştur"**.
   Bu, aynı Google hesabının altında ayrı bir kanal (marka hesabı) açar; eski kanala dokunmaz.
2. Kanal adı önerilerim (birini seç; kulp/handle müsait mi YouTube kendisi gösterir):
   - **Gece Arşivi** — @gecearsivi (önerim: ileride başka diziler de sığar)
   - **Kayıt Dışı** — @kayitdisi (dizinin adı, tek diziye bağlar)
   - **Karanlık Kaset** — @karanlikkaset
3. Bitince bana kanal adını ve kulpunu yaz. Logo, kapak görseli ve açıklamayı ben hazırlarım.

## Yayın takvimi (pilot sonrası)
- **Cuma 20.00:** yeni bölüm (prömiyer)
- **Salı / Çarşamba / Perşembe:** o bölümden 1 Short + 1 TikTok (en gerilimli 30–60 sn)
- Her bölüm bir öncekinin sonuna "sonraki bölüm" kartıyla bağlanır; hepsi tek oynatma listesinde.

## Dosyalar
- `PLAN.md` — bu dosya
- `kanal/` — logo (SVG + 800 px PNG), kapak görseli (2560×1440 JPG, kaynağı `banner.html`), `KANAL.md` metin paketi
- `kayit-disi/BIBLE.md` — karakterler, sezon sırrı, 8 bölüm planı, ses kadrosu
- `kayit-disi/bolum-01/senaryo.md` — Bölüm 1 senaryosu (zaman, ses, görsel notları)
- `kayit-disi/gorsel/` — görsel kit (jenerik, kaset, etiketler, harita, baskı izi, gazete, zarf, yağmur, son ekran, stüdyo tabelası)

## Düzeltme notları
- 2 Ara: 27 Kasım 2026 cuma → senaryoda "son perşembesiydi" yerine "son cumasıydı".
- 2 Ara: Yelkıran'ın yeri Karaburun değil, Dikili kıyısı (Karaburun'un karşısı Sakız; Midilli Dikili/Ayvalık karşısı).

## Kaynaklar
- YouTube 2027 eşik değişikliği: blog.youtube "youtube-partner-program-updates-2027-new-opportunities-earn";
  thenextweb.com "youtube-partner-program-doubles-entry-requirements-2027"
- Inauthentic content: tubefilter.com 2026/07/13; techrepublic.com "youtube-ai-video-monetization-rules"
- TikTok Creator Rewards ülkeleri: multilogin.com blog (Nisan 2026, Türkiye "belirsiz")
- ElevenLabs fiyat: elevenlabs.io/pricing
