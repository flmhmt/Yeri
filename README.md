# Yeri 0.8.0

Android 10 ve üzeri ARM64 cihazlar için kişisel deneme uygulaması. Özgün uygulama koduna açık kaynak lisansı verilmedi. Üçüncü taraf bileşenleri için `assets/NOTICES.txt` dosyasına bak.

## Panorama ve eşya ölçüleri

- **Odalarım → Yeni oda → Panorama · Tam tur** ile başla. İlk duvarın en sol köşesini kadraja al. **Otomatik** seçeneğine, sonra **Çek** düğmesine dokun. Yaklaşık yarım kare ilerle. Eşleşme bulunursa yeni kare kendiliğinden alınır. Dilersen her kareyi elle çek veya **Galeri** ile sırayla seç. Turuncu düğmeden sonra sayaç hemen artar. Sıkıştırma arka planda sürer.
- Her duvarı **Köşeye geldim** ile bitir. İlk kareyi her duvarda kendin al. D duvarından sonra **İncele** ile A–D sırasıyla doğrula. İstersen tur sırasında **Birleştir** ile daha erken incele. Onaylanan yüzeyler oda formuna eklenir. Kalıcı kayıt için **Odayı kaydet ve aç** düğmesini kullan. Önceki dört köşe çekimlerini içeren bir taslakta tam tur başlatırsan, köşeler ancak uyarının ardından kaldırılır.
- Tek duvar için **4 duvar** modunu seç ve duvar kartından **Parçalı çek** seçeneğine gir. Zemin ve tavan kartlarında da aynı araç var. Telefonu yatay tutabilirsin. Çekim içinde yönü koru. Karelerin yaklaşık yarısı örtüşsün. Uygulama önceki karenin izini gösterir. Zeminde ve tavanda telefon yüzeye paralel, görüntünün üstü A duvarına doğru olsun. Sağa, sola, aşağı veya yukarı ilerle. Çok sıralı çekimde sırayı değiştirirken son kareyle ortak ayrıntı bırak.
- **Birleştir** sonrası beyaz çerçeveyi seçtiğin yüzeyin gerçek köşelerine taşı. Turuncu kesik çizgiyle gösterilen kareyi açılır listeden değiştir. Eksik eşleşmede **Hizayı düzelt** ile yatay/dikey kayma, açı veya ölçek ayarla. Gerekirse **Düz diz** ile başla. Eşleşme uyarısını ancak hizadan eminsen **Hizayı onayla** ile kaldır. Bir kez onaylanan yerleşim otomatik ölçüm doğruluğu anlamına gelmez. Boşluk varsa çerçevenin dışında bırak. Düz boya, tekrar eden desenler, yakın mobilyalar, büyük açı değişimi ve hareketli nesneler hata yaratabilir.
- **Eşya tara** seçili yüzeyde çalışır. 3B görünümde hedef başlangıçta zemindir. TV için A–D duvarlarından birine geç, seçili parça varsa **Bırak**. Tarama, orijinal panoramanın karelerinden ve güncel yüzeyden aday üretir. Düzenlemeyle gizlediğin eşyalar eski karelerden tekrar önerilebilir. Sınıf ve sınırları kontrol et. Hatalı veya eksik nesnede görüntüye çapraz sürükleyerek yeni kutu çiz, köşeleri düzelt, ürün türünü seç.
- **Yüzeyden al**, çerçevenin kalibre edilen duvara oranından en ve boy ya da zemin/tavanda en ve derinlik tahmin eder. **Örneği kullan** ürün türüne göre düzenlenebilir hazır değer getirir. Diğer eksen örnektir. Ölçüler cm, TV ekran köşegeni inç olarak gösterilir. TV seçenekleri 16∶9 oranındadır. Çerçeve payını ve gerçek derinliği ayrıca doğrula. Yakın objeler büyük görünebilir. Örnekler azami boy veya pazar istatistiği değildir.
- **Ölçüyü tasarıma ekle**, sonra **Kaydet**. Aynı yüzeyde taramayı açarak önceki ölçülerine dön. TV türü seçiliyken **TV altında ünite ara** ile ekranın altındaki iki yatay kenardan konum önerisi al. Ünite ayrı bir model sınıfı değildir. Kutuyu doğrula. **Kesime geç** ile seçimi maske düzenleyicisinde iyileştir. Kutu içindeki arka planı ayırmak için **Hassas kesim** kullan. Taşınan nesne iki boyutludur.
- Birleştirme ve tarama telefonda yapılır. Bu akışta fotoğraflar dışarı gönderilmez. Yüzey başına sabit kare sınırı yoktur. Bellek ve boş alan belirleyicidir. Çekimler uzun kenarda 1920 piksele kadar saklanır. Birleşik fotoğraf en fazla 5200 piksel ve 6,8 megapikseldir. 3B görünümde yüzey dokusunun uzun kenarı 1600 pikseldir. Fotoğraflar üzerinden otomatik üç boyutlu derinlik taraması yapılmaz.

### Uygulama ve testler

- **src/pano.js** kamera akışını, tam tur sırasını, otomatik çekimi ve kare düzenlemeyi yönetir.
- **assets/stitch8.js** ayrı bir web işçisinde OpenCV.js ile ORB özellikleri, Hamming eşleştirme ve RANSAC dönüşümü kullanır. Birleşik görüntüde her kare için dönüşüm matrisi saklanır.
- **src/detection.js** cihazda EfficientDet Lite0 ile aday bulur. Her kutuyu önce panorama koordinatlarına, sonra seçili dört köşenin ters perspektif dönüşümüyle yüzeye taşır. Çakışan adayları sınıf, ortak alan, güven puanı ve kenara yakınlığa göre eler. Tür örnekleri bu dosyanın başındadır.
- **java/Main.java** kamera turu sırasında ekran yönünü serbest bırakır. Geri dönüldüğünde dikey kullanıma geçilir.
- **assets/objects.tflite** ve **assets/opencv-4.10.js** paket içindedir. Model, yazılım ve lisans bilgileri **assets/NOTICES.txt** dosyasındadır.

Proje dizininde Playwright ve Chromium ile çalıştırılabilecek ek kontroller aşağıdadır. Gerekirse YERI_CHROME ortam değişkenini Chromium yürütülebilir dosyasına ayarla.

```sh
python tests/check.py tests/worker.py
python tests/check.py tests/live8.py
python tests/check.py tests/panorama.py
python tests/check.py tests/detect.py
python tests/check.py tests/tour8.py
python tests/check.py tests/console8.py
```

Sentetik kareler, yazılım kamerası, örnek sandalye ve çizilmiş TV ile hizalama, tur, tekilleştirme, örnek ölçüler, dosya kaydı ve geri alma kontrol edilir. Bu sonuçlar gerçek telefon hızını veya dağınık bir odadaki ölçü doğruluğunu göstermez.

## Odalarım

**Odalarım → Yeni oda** ile başla. Adı, A–D duvarlarının genişliklerini ve 1–4 köşelerinin yerden tavana yüksekliklerini santimetre cinsinden gir. Karşılıklı eşitle, A ve B enlerini C ve D’ye, 1. köşe yüksekliğini diğer köşelere kopyalar. Dikdörtgen bir salon için örnek ölçüler 400 × 300 cm ve 280 cm yükseklik olabilir. Bu örneğin tabanı 12 m² ve 1–3 köşegeni 500 cm olur.

- **4 köşe** modunda odanın ortasından çek. 1. fotoğrafta solda D duvarının yarısı, sağda A duvarının yarısı olmalı. Sonra A/B, B/C, C/D birleşimlerini çek. Her çekimde iki turuncu noktayı ortak köşenin tavan ve zemin uçlarına taşı. Diğer dört nokta ilgili duvarların orta hizasına gelmeli. Duvarda küçük bir ayrıntıyı iki fotoğrafta aynı sınır olarak kullan. Birleştirme otomatik görsel eşleştirme yapmaz.
- **4 duvar** modunda duvarları saat yönünde tam karşıdan çek. Her fotoğrafta çerçevenin dört köşesini duvarın gerçek köşelerine taşı. Büyük mobilya bir köşe çekimini kapatıyorsa bu yöntem daha elverişli olabilir. İki yöntem arasında geçiş, fotoğrafların işaretlerini başlangıç konumuna döndürür.
- İstersen tavan ve zemin fotoğraflarını da ekle. A duvarı fotoğrafın üstünde olacak şekilde yönlendir. Yüzey fotoğrafı eksikse sade bir görünüm kullanılır. Şekil, dışbükey dört kenarlı bir plan ve dört köşe yüksekliğiyle sınırlıdır. Dört kenar tek başına açıları belirlemez. Dik açıdan sapmalar varsa 1 ile 3 arasını ayrıca ölç. Alan, iki üçgenin toplamıdır.
- **Odayı kaydet ve aç** orijinal odayı saklar. **Kaydet** ile aynı odaya bir tasarım ekle. Mevcut tasarımı açtığında **Bu tasarımı güncelle** veya **Farklı kaydet** ile ilerle. Tasarımda saklanan ürünler, kaplamalar, fotoğraf dolguları ve bakış açısı tekrar yüklenebilir. **Ölçü ve fotoğrafları kopyala** ile yeni bir oda taslağı oluşturulur. Tasarımlar eski odada kalır.
- Dosyalar cihazdaki uygulama verisine kaydedilir. Uygulamayı kaldırmak veya uygulama verisini temizlemek kayıtları silebilir. Odayı silmek ona bağlı tüm tasarımları siler. Sağ üstteki indirme düğmesi o anki bakışın JPEG görüntüsünü kaydeder. Bu görüntü düzenlenebilir proje yedeği içermez.

## Yerleştirme ve kaplama

- 3B, İçeri, Üstten, A–D ve Tavan görünümlerini kullan. Tek parmakla bakışı çevir, iki parmakla yakınlaştır. Bir yüzeye dokun, turuncu hedefi kontrol et ve **Ekle** seç. Hazır nesne, görsel, gömülü dokulu GLB veya Modellerim kaydı eklenebilir. Bir tasarım en çok 36 bağımsız nesne alır. Ağır modellerde kullanılabilir sayı cihaz belleğine bağlıdır.
- Seçili nesneyi basılı tutup sürükle veya **Taşı** ile yeni noktayı işaretle. **Ayarla** içinde ölçüleri, açıyı, merkez konumunu ve yüzeyden mesafeyi değiştir. Yön tuşları 5 mm adımla çalışır. Kaydırma payı sanal odadaki ölçüdür. Bir rafı veya sehpayı seçip **Ekle** ile üzerine ürün koy. Üzerindeki nesneleri taşımadan rafı veya sehpayı silemezsin. **Katman** menüsünden nesneleri gizleyebilir, geri getirebilir ve silebilirsin.
- Fotoğraftaki mevcut eşyaya basılı tut ya da yüzeyi seçip **Eşya ayır** aracını aç. Akıllı seçim için ürüne dokun. **Renkten seç** bitişik renkleri alır. **Hassas kesim** ile dış hattı, boşlukları ve kenarları düzelt. **Seçimi kontrol et** sonrasında boşluğun nasıl doldurulacağını seç. Yakın doku veya düz renk kullanabilir, aynı yerin boş fotoğrafını yükleyip hizalayabilirsin. **Ayır ve taşı** kesilen parçayı bağımsız bir görsele dönüştürür. **Sadece sil** alana dolgu uygular. Dolgu ayrı katmandır.
- Bir fotoğraftaki koltuk veya minder tek başına üç boyutlu taranmış bir nesne değildir. Ayrılan parça iki boyutludur. Başka karede de görünüyorsa o kareyi ayrıca düzenle. Ürünün arkasında kalan doku ve görünmeyen yanları kesin olarak bulunamaz. Yakın doku tahmini iz bırakabilir. Kayıt öncesinde alanı yakınlaştırıp kontrol et.
- **Kapla** ile boyayı, renk kodunu veya kâğıt görselini seç. **Alan çiz** ile içini tut, pencere ve priz gibi boşluklar için içini sil. **Koru** ile bir parçaya dokunarak o alanı boyadan çıkar. Desen eni cm cinsindendir. Örtücülük, ışık, açı ve kaydırma ayarlarını kontrol et. Tam duvarları sırayla kaplayabilir veya bitişik duvarda **Önceki duvardan deseni devam ettir** ile deseni aynı hizadan sürdürebilirsin. Son köşede desenin tam kapanması için oda çevresinin desen tekrarına uyması gerekir. Kamera perspektifi, değişen tavan yüksekliği veya fotoğraf işaretlerinin hatası kenarları etkileyebilir.
- **İlk hali** düğmesine basılı tutarak geçici karşılaştırma yap. Geri ve ileri okları son 28 düzenlemeye kadar oturum içi geçmişi yönetir. Geri alma geçmişi kapatınca temizlenir.

## 0.7.0 kaynakları ve kontroller

| Dosya | İşlev |
| --- | --- |
| src/roomdata.js | Yerel oda ve tasarım kayıtları, plan ölçüleri, perspektif düzeltme |
| src/roomscene.js | 3B oda, yüzeyler, tutup taşıma ve raf bağlantıları |
| src/planner.js | Fotoğraf çekimi, katmanlar, kayıtlar ve kullanıcı işlemleri |
| src/finish.js | Renk seçimi, doku dolgusu, boya ve desen kaplama |

Proje dizininde aşağıdaki kontroller çalıştırılabilir. Önceki işlevlerin testleri belgenin sonundadır.

```sh
python tests/check.py tests/planner.py
python tests/check.py tests/objects.py
python tests/check.py tests/capture.py
python tests/check.py tests/paper.py
```

Telefon boyutunda Chromium, örnek görseller, yapay kamera ve kontrollü geometri kullanılır. Dört köşe eşleme, duvar ve tavan, raf ve ürün, iki ayrı tasarım, maske, minder taşıma, geri alma, GLB ve köşede desenin devamı kontrol edilir. Gerçek Android donanımındaki kare hızı, bellek, lens bozulması, kamera izinleri ve galerideki fotoğrafların tamamı bu testlerle doğrulanamaz. Yüzeylerin uzun kenarı 1600 piksele kadar işlenir. Orijinal görsel dosyaları oda kaydında korunur.

## Sabit üründe ince ayar

**Canlı AR → Sabitle → İnce ayar** yolunu izle. Bu panel örnek odada ve AR’de dört köşeyle sabitlenen görsellerde de kullanılabilir. Ayar sırasında kamera hareket etse bile yeni bir yüzey seçilmez. Yer değiştirme ürünün sabitlendiği konum ve yön üzerinden uygulanır.

- **Konum** her açıldığında 5 mm ile başlar. 10, 20, 50 veya 100 mm de seçebilirsin. Yöne dokununca bir adım kayar. Basılı tutunca aynı adım tekrarlanır ve giderek hızlanır. Parmağını bırakınca veya düğmeden uzaklaştırınca durur. Açı düğmelerinde de aynı hareket çalışır. Tek bir basılı tutmayı **Geri al** ile tek seferde geri alabilirsin. Ortadaki değerler ilk konuma göre toplam değişimi gösterir. Derinlik yönü duvarda içeri ve dışarı, diğer yüzeylerde uzağa ve yakına olarak gösterilir. Dört köşede yerel yönler seçilen alanın kenarlarına bağlıdır.
- **Açı** içinde 0,1°, 0,5°, 1°, 5° veya 15° seç. Sağa veya sola çevir, öne veya arkaya eğ, yana yatır. **Düzleştir** zeminde bakış yönünü koruyarak eğimi ve yana yatmayı sıfırlar. Duvarda ve dört köşede başlangıç yönüne döner. **Sıfırla** üç açıyı da sıfırlar. Dört köşe alanındaki perspektif hatasını düzeltmek için köşeleri yeniden seç.
- **Üste** veya **Alta** ile paneli taşı. **Geri al** son değişikliği, **Vazgeç** paneli açtığından beri yapılan tüm değişiklikleri geri alır. **Uygula** konumu korur. **Çöz** yeni bir yer seçmeni sağlar ve milimetre kaydırmalarını temizler. Yeni ürünle değiştirme sırasında konum ve açı korunur.
- Öteleme sanal sahnede milimetre cinsindendir. ARCore takibi, ilk yüzey tespiti, ışık ve telefon sensörleri nedeniyle gerçek hizalamada kayma olabilir. Montaj ölçülerini fiziksel olarak doğrula. Ürün hareketi çevreyle çarpışma kontrolü yapmaz.

## Duvar veya masa seçimi

1. **Yerleştir → Canlı AR → Alanı tara** yolunu aç. Kamerayı yavaşça sağa sola gezdir. **Çerçeve çiz** ile seçim bölgesini sürükleyerek daraltabilirsin. Çerçeve ekrana bağlıdır ve yüzey seçildiğinde kalkar. Telefon konumunu bulabilmek için çevrenin geri kalanını da izler.
2. **Yatay** veya **Duvar** ile diğer türleri gizle. Yeşil alana dokun. Üst üste gelen yüzeyler arasında geçmek için aynı yere tekrar dokun. Turuncu alanı kontrol et. **Tüm yüzey** kameranın o ana kadar algıladığı sınırı kullanır. Duvarın gerçek kenarları otomatik olarak bilinmez.
3. Özellikle raf ve masa üstünde **Sınır çiz** ile sırayla 3–16 köşe seç. Çizgiler birbirini kesmesin. **Geri al** son noktayı kaldırır. **Ürün seç** veya **Alanı kullan** ile devam et.
4. Turuncu alan içinde ürünün temas noktasına dokun veya **Merkeze al** ile kameranın merkezini takip ettir. Seçim dışına dokunursan yeniden geçerli bir nokta seç. **Sabitle** ile konumu kilitle. **Serbest** ile yüzey kısıtını kaldırabilirsin.
5. Kısıt ilk sabitleme noktasına uygulanır. Büyük bir ürünün kenarları sınırdan taşabilir. Sabitleme sonrası ince ayar bilinçli olarak serbesttir. Dönüş veya eğim değiştiğinde sabit modelin en yakın geometrik noktası yüzeyle hizalanır. Duvar kaplamalarında çakışmayı önlemek için 0,5 mm pay bırakılır. Elle verdiğin mesafe bu hizaya eklenir. Fotoğraf olarak eklenen ürünün şeffaf kenarları geometrik sınırın içinde kalabilir.

## Hassas kesim

**3B atölye → Kes / düzenle** içinde önce ürüne dokunarak cihazda ayırmayı dene. Sonra **Hassas kesim** aracını aç.

- **Nokta** ile ürünün çevresine sırayla dokun. Noktalar sürüklenebilir. İlk nokta yeşildir. En az üç nokta koyduğunda çizgi kapanır. Kavisli ile düz çizgi arasında geçiş yapabilirsin. Sürgüyle 10 kata kadar yakınlaştır, **Taşı** ile ayrıntıyı ortaya al.
- **İçini tut** orijinal fotoğraftan çizdiğin bölümü alır, dışını temizler. İlk olarak dış sınırı tamamla. Sonra boşluklar için **İçini sil**, eksik parçalar için **Ekle** kullan. **Temizle** çizim noktalarını kaldırır.
- **Nesne sil** ile örneğin ürünü tutan ele dokun. Cihazdaki seçim modeli nesneyi tanımaya çalışır. İki nesne birbirine değdiğinde ikisi birlikte seçilebilir. **Geri al** ile son duruma dön. **Bölge sil** yalnızca dokunduğun renge benzeyen, bitişik pikselleri temizler. Yaprakların arasında düşük toleransla başla.
- **Silgi** ve **Geri boya** ile ince sapları düzelt. Geri boyama yalnızca fotoğrafta görülen parçaları geri getirir. Elin arkasında kalan görüntü için nesneyi destek üzerine koyup tekrar çek. **Kesimi gör** ile damalı boşlukları kontrol et. **Uygula → Bu görüntüyü kullan** ile o açıya ait seçimi sakla. Orijinal telefon fotoğrafı değişmez.

## Lamba ve bitki

- **Lamba · dönel** dairesel şapka, ince boyun ve yuvarlak taban için tasarlandı. Tam önden başlayıp sağ, arka, sol çekimlerini aynı yükseklikten yap. Üst ve alt fotoğraflar uç yüzlerin dokusu için kullanılır. Yüksek ayarda 360 yükseklik ve her kesitte 128 nokta kullanılır. Dikey görünümlerin renkleri gövde çevresinde kademeli olarak birleşir. Tek yükseklikte birden çok ayrı parçaya sahip mafsallı lambalarda **Dış hatlardan** daha uygundur.
- **Bitki · ince dal** için en fazla yaprağın ayrı göründüğü kareyi ön görünüş yap. Ön kesimdeki delikler korunur. Bir yan görünüş varsa ayrı dalların konumları ve kalınlıkları yaklaşık eşleştirilir. Yuvarlak saksıda **Saksı yüksekliği** çizgisini ağız hizasına getir. Saksı yoksa sıfırda bırak. Her yaprağın gerçek yönü ve gizli dallar birkaç kareden güvenilir biçimde bulunamaz.
- Bu yöntemler fotoğrafların siluetinden şekil tahmini yapar. Çekim noktalarını çözen tam fotogrametri ya da görünmeyen yüzeyleri üreten bir bulut servisi kullanılmaz. Ön, sağ, arka, sol, üst ve alt yönler doğru etiketlenmelidir. Gerçek en, boy ve derinliği gir. Çok büyük ürünleri önce **Dengeli** kalitede dene. Eski GLB modelleri otomatik yeniden oluşturulmaz.

## Giyim ve saat modelleme

**3B model oluştur → Gövde** altında bu seçenekleri kullanabilirsin.

- **Giyim · kumaş** ile önden düz çekilmiş bir kıyafetin zeminini ayır. Yüzey dış hat boyunca yuvarlanır. Fotoğraftaki yerel ton farkları sığ kıvrımlar olarak modellenir. Yazı veya desen gereksiz kabarıyorsa **Yüzey kıvrımı** sürgüsünü azalt.
- **Saat · oval** için kadranı karşıdan, mümkünse kordonu açık halde çek. Yan görünüş kalınlığı belirlemeye yardım eder. Tam dikdörtgen ve opak bir fotoğrafta oval kadran varsayılır. Kordonu korumak için önce **Kes / düzenle** ile arka planı ayır. Modelin eni kayış dahil görüntünün tamamıdır. Kameradaki saat denemesi ayrı bir özelliktir.
- Ön görünüş biçimi belirler. Diğer görünümler yüzey, kalınlık ve renk tahmininde kullanılır. Bu işlem gerçek dikiş, kumaş fiziği, kapalı kordonun iç yapısı veya görünmeyen parçalar için kesin sonuç vermez.
- **Yüksek** ayarı ön ve arka yüzün her birine 1524 × 1524 piksele kadar alan ayırır. **Dengeli** ayarı daha az bellek kullanır. Önizlemede tek parmakla çevir, iki parmakla yaklaş. Küçük veya bulanık fotoğrafta kayıp ayrıntı geri gelmez. Önceden kaydedilmiş modelleri yeni kaliteyle kullanmak için kaynak fotoğraflardan yeniden oluştur.

## Fotoğraflardan 3B model oluşturma

1. Ana ekrandan **3B model oluştur** düğmesini aç. Aynı nesnenin 2–6 farklı yönden, perspektifi mümkün olduğunca az fotoğrafını seç. Her fotoğraf en fazla 25 MB olabilir. Ön görünüş zorunludur. Yönler ilk yüklemede sırayla atanır. Her fotoğrafın altındaki seçimi kontrol et. Sağ görünüşte ürünün önü fotoğrafın solunda, üstten görünüşte altta, alttan görünüşte üstte olsun.
2. Sade zemin otomatik silinebilir. **Kes / düzenle** ekranında ürüne dokunarak cihazdaki MediaPipe modeliyle arka planı ayır. Birden fazla bölüme dokunabilirsin. Düz çizgili bir ürün için **Elle kırp** seç. Turuncu köşelerle iki yönde, kenarların ortasındaki tutamaçlarla tek yönde boyutlandır. Ortasından tutarak taşı. Seçili alanın dışından sürükleyerek yeni bir alan oluşturabilirsin. Parmağını kaldırınca alttaki sonuç yenilenir. **Bu görüntüyü kullan** ile onayla. Sonuç yanlışsa orijinale dön.
3. Kitap, tablo, TV veya telefon için **Kutu / tablo**, vazo veya şişe için **Yuvarlak**, minder veya yumuşak nesneler için **Yumuşak kenar**, diğerleri için **Dış hatlardan** seçeneğini dene. **Otomatik** eksik yüzlerde karşı taraftaki şekil ve komşu kenarların renklerinden yararlanır. **Simetri** karşı yüzün yansımasını, **Kenar dokusu** ön yüzün kenar şeritlerini kullanır.
4. Ürünün gerçek enini santimetre cinsinden yaz. **Oranları al** ön görünüşün en ve boy oranını, sağ veya sol açı varsa derinlik oranını kullanır. Yan görünüş yoksa üst veya alttan yararlanır. Bu açılar da yoksa derinliği kendin gir. Bilinen gerçek ölçüleri en son yaz. Genel başlangıç eni 40 cm, yan ve üst bilgi olmadan varsayılan derinlik 15 cm. Saat için başlangıç eni 4,2 cm, derinlik 1,1 cm. Giyim için başlangıç eni 50 cm, derinlik 4 cm. Bunları ürününe göre düzelt. Örneğin önü ve arkası görünen bir tablo için ikinci resmi **Arka** olarak seç, **Kutu / tablo** modunu kullan ve çerçeve kalınlığını gir.
5. **3B model oluştur** düğmesine dokun. Modeli parmağınla sürükleyerek farklı açılardan incele. **Modellerime kaydet** ile cihazda sakla. **Odada dene** veya **Canlı AR** ile kullan. Açık bir sahnedeyken ürün listesinden de atölyeye veya kayıtlı modellere ulaşabilirsin.
6. **GLB dosyasını indir** seçeneği modeli Android'de İndirilenler/Yeri klasörüne kaydeder. Uygulamayı kaldırmadan veya verisini temizlemeden önce önemli modelleri dışa aktar. Uygulama içi kayıtlar son model, görsel önizleme ve ölçülerden oluşur. Düzenlenebilir fotoğraf projesi saklanmaz.

Modelleme çevrimdışıdır. Genel dış hat modunda her eksende kaliteye göre 72 veya 100 örnek kullanılır ve yüzey Marching Cubes ile çıkarılır. Saat ve giysi seçenekleri ayrı bir yöntemle ön ve arka yüzü fotoğrafın dış hattında birleştirir. Kutu modunda doğrudan dikdörtgen prizma kullanılır. Yapay zekâ ile ayırma fotoğraf üzerindedir. Görünmeyen yüzler geometri ve renk tahminiyle tamamlanır. Üretken bir 3B yapay zekâ hizmetine bağlanılmaz. İnce kablolar, çiçek sapları, delikler, cam, yansıma, kumaş kıvrımları ve farklı pozlarda çekilmiş ürünlerde kayıp veya bozulma olabilir. Altı görünüş de gerçek iç yapıyı belirleyemez. Saat ve giysi deneme ekranları ayrı çalışır.

## Mobilyalı örnek oda

Odanın tabanı 3 × 4 m, yüksekliği 3 m. Çalışma masası, TV ünitesi, koltuk, sehpa, pencere, perde ve bitkiler var. Yedi hazır açı arasında geçiş yap, bakışı değiştirmek için kaydır, iki parmakla yakınlaş veya ileri geri yürü. Duvar, zemin, masa, sehpa, koltuk veya TV ünitesinin üstüne dokunarak ürün seç. **Taşı** ile yeni konuma dokun. **Bakış** ile başka açıya geç. Ürünlerin birbirinin içine girmesini engelleyen otomatik çarpışma kontrolü yoktur. Sağ üstteki simgeyle görüntüyü kaydet. Sahne çıkışta temizlenir.

## Telefonda ilk deneme

1. APK’yı açıp **Güncelle** seçeneğine dokun. Önceki sürümle aynı paket adı ve deneme imzası kullanıldı. Daha önce kurmadıysan **Yükle** ile devam et.
2. **Yerleştir → Önce ürün seç** yoluyla kamera açılmadan ürününü hazırla. Açık HTTPS adresi, ürün görseli, GLB veya örnek model kullan. Hazır ürün ölçüleri yaklaşık başlangıç değerleridir. Gerekiyorsa **Ölçüler** ile değiştir.
3. Önizleme kamerayla hareket eder. Yatay yerleştirmede turuncu işaret tabanda, dikey yerleştirmede merkezdedir. **Sabitle** ile konumu kilitle. Önizleme kadraja sığdırılır. Sabitleme anında gerçek uzaklığa ve ürünün cm cinsinden ölçüsüne geçildiğinden ekrandaki boyut değişebilir. Kilitliyken dokunmak konumu değiştirmez. **İnce ayar** ile küçük düzeltmeler yap. **Çöz** ile yeniden taşı. İki parmağı açıp kapatarak ölçekle, çevirerek döndür, birlikte kaydırarak eğ. Kilitliyken önce **Ayarla** bölümünü aç. **Ekle** ikinci ürünü sahneye getirir.
4. Önce ortamı tanımak istersen **Yerleştir → Canlı AR → Alanı tara**. Telefonu farklı açılarda yavaşça gezdir. Algılanan yüzeyler renkli sınırlarla gösterilir. Bu oturumluk taramadır. Kalıcı oda haritası çıkarılmaz. Yüzey algılanmadığında **Otomatik** düğmesine dokunarak kameraya göre tahmini mesafeyi elle gir. AR takibinin çalışması yine gerekir. Kayma veya hatalı ölçek mümkündür.
5. **Aralık ölç** ile A ve B noktalarına dokun. İkinci dokunuştan önceki kesikli çizgi kılavuzdur. Sonrasında düz çizgiyi kontrol et. Tekrar dokunarak B konumunu değiştir. **Tamam** ile çık. Elle verilen uzaklıktan çıkan değer gerçek bir mesafe ölçümü değildir. Montaj kararını fiziksel ölçümle kontrol et.
6. **Saat → Bileğe oturt** ile önce ekranda bileğin sol kenarına, ardından karşı kenarına dokun. Seçim süresince kamera görüntüsü duraklatılır. Seçim bitince veya vazgeçince video tekrar başlar. Kordon genişliği iki nokta arasındaki aralığa göre sabitlenir. **Geri al** ile ilk noktayı düzeltebilirsin. Kadranı kendi görselinden seçebilirsin. Kasa ve kordon temsilidir.
7. **Giyim** ekranında **Üstü hizala**, **Altı hizala** veya **Otomatik** seç. Canlı kamera yerine **Fotoğraf** ile kendi görüntünü açabilirsin.

## Bilek ve kıyafet hizalama

- Bilek takibi iki ele kadar arar. Noktalarına yakın bir el görülürse saatin konum ve açı farkını bu bileğe göre hesaplar. Eşleşme yoksa elle yerleştirdiğin bölgede kalır. Takip kesildiğinde son konum ekranda korunur. **Gizle** ile kaldırabilirsin. Yeniden hizalamak için **Bileğe oturt** seç. Hızlı dönüşlerde, el kadrajdan çıktığında ve iki el üst üste geldiğinde takip hatalı olabilir.
- Giyimde sağ ve sol ekrana göredir. **Üstü hizala** için sırayla iki omuz ucunu, belin iki kenarını, boynun göğüsle birleştiği yeri ve çenenin alt ucunu seç. **Altı hizala** için belin iki kenarını, iki diz kapağını ve iki ayak bileğini seç. Her çiftte önce soldaki noktaya dokun. Altı işareti parmağınla düzeltebilir, **Geri al** ile son noktayı silebilirsin. **Uygula** ile tamamla.
- **Ürün** ile bir giysi seç. Önden çekilmiş, düzgün duruşlu, çevresi yakın kırpılmış şeffaf PNG en iyi sonucu verir. Tekrar konumlandırmak için **Hizala** kullan. **Üst** ve **Alt** ile parçaları ayrı ayrı ayarla. İkinci parça eklendiğinde **Birlikte** ile ikisini aynı anda göster. Giysiyi sürükleyebilir, iki parmakla boyutlandırabilir veya döndürebilirsin. Yeni bir vücut fotoğrafı açmak sahneyi yeniler.
- **İç katman** varsayılan olarak açık. Gövde altında opak atlet, bel ve kalça altında kısa şort biçiminde bir örtü ekler. Orijinal kareden giysileri fiziksel olarak silmez. Ten veya görünmeyen vücut ayrıntıları üretmez. Eski giysinin taşan kolları, paçaları ve diğer kenarları görünebilir. Kolların önünden geçiş, bol kumaş ve gerçek beden uyumu simüle edilmez.
- **Ölçüler** içinde boy, kilo, göğüs veya bel çevresi ve ürünün düz serilmiş en ve boyunu düzenleyebilirsin. Kilo not olarak saklanır. Noktalarla elle hizalamada girilen konumlar esas alınır. Takip kurulamadığında son hizalama ekranda sabit kalır. Takip için tüm ilgili bölgeleri kadraja alıp yeniden hizala.

## Klavye ve tablo için dört köşe

Yeni tuşların üstten görünüşünü veya tablo görselini yükle. **4 köşe** ile sol üst, sağ üst, sağ alt ve sol alt köşelere sırayla dokun. Numaralı noktalar ve renkli alanı kontrol et. **Geri al** ile son noktayı düzelt. **Alanı uygula** ile resmi bu alana yay. Bu işlem görselin orijinal oranlarını değiştirebilir. Tek tek tuşlar otomatik tanınmaz. **Çöz** ile serbest önizlemeye dön.

Kamera takibi zayıfsa **Fotoğraf seç** ile sabit bir fotoğrafta aynı dört köşe işlemini deneyebilirsin. 2B kamera modunda ürün ekrana göre hareket eder. Fotoğraf ölçeğini ayarlamak için bilinen uzunluğun iki ucuna dokun. Oda ölçüleri yalnızca boyut karşılaştırması sağlar.

## Sorun giderme

Kesik görüntüye karşı derinlikle örtme varsayılan olarak kapalıdır. Denemek için **Ölçüler** içindeki derinlik seçeneğini aç. Kamera akışı kesilirse uygulama oturumu devam ettirmeyi dener. Gerekirse **Yenile** veya **Kamera** ile akışı yeniden başlat. Sonucu sağ üstten galeriye kaydet. Çıkınca sahne silinir.

## Ürün ekleme

- Fotoğraf için JPEG veya PNG önerilir. Karmaşık arka planlarda ürüne dokun. Eksik bölüm varsa **Parça ekle** ile ikinci parçayı seç. Sonuç iyi değilse **Geri al** ile baştan başla. Tek renk zeminlerde sürgüyü dene.
- Doğrudan eklenen tek ürün fotoğrafı düz görünür. Görünmeyen yüzleri farklı açılardan incelemek için GLB 2.0 gerekir. Harici dosyasız, Draco, KTX2 veya Meshopt sıkıştırması olmayan, Y ekseni yukarı yönlü ve metre cinsinden modeller kullan. Dosya limiti 25 MB. Çok yoğun geometriler cihazı yavaşlatabilir. Aynı sahnede sekiz ürüne kadar eklenebilir.
- Bağlantılar HTTPS olmalı. Doğrudan görsel veya GLB dosyaları ve herkese açık bazı ürün sayfaları desteklenir. Sayfada Open Graph görseli veya Product türü JSON-LD aranır. Birimli yapılandırılmış en ve boy değerleri kullanılabilir. Giriş isteyen, otomatik erişimi engelleyen veya yalnızca JavaScript ile yüklenen mağazalarda fotoğrafı elle seç. Görsel ölçülerinin varsayılan değerlerini kontrol et.
- Kamera ve işaretleme modelleri cihazda çalışır. Ürün bağlantısı kullanıldığında ilgili site ve görsel sunucusuyla bağlantı kurulur. Canlı AR, Google Play AR Hizmetleri'ni kullanır. Google, sensör verileri gibi bilgileri işleyebilir. [Google gizlilik politikası](https://policies.google.com/privacy?hl=tr)
- Kişisel ölçüler uygulamanın yerel alanında tutulur. Yardım içindeki gizlilik bölümünden silebilirsin. Kaydedilen galeri görselleri ayrıca silinmelidir.

## Geliştirme

Arşivi çıkar ve bu klasörü Android Studio'da aç. Gradle 8.9, Android Gradle Plugin 8.7.3, JDK 17 ve Android SDK 35 yapılandırıldı. İlk senkronizasyonda internet bağlantısı gerekir. Hazır ön yüz ve üç yerel model pakete dahil. Yalnız Android kodu değişecekse Node.js kurulumu gerekmez.

Windows PowerShell ile geliştirme sürümünü derlemek için proje klasöründe çalıştır.

```powershell
.\gradlew.bat assembleDebug
```

Arayüz kodunu değiştirdiğinde önce Node.js 20 veya üzeriyle aşağıdaki komutları çalıştır.

```powershell
npm.cmd ci
npm.cmd run build
.\gradlew.bat assembleDebug
```

macOS veya Linux üzerinde `npm ci`, `npm run build` ve `./gradlew assembleDebug` kullan. Debug APK, `build/outputs/apk/debug` altında oluşur. Kullanılan uygulama kimliği `tr.yeri.studio.dev` olduğu için verilen APK'nın yanına ayrı yüklenir. İki sürüm aynı Yeri adını taşır. İlk APK bir test anahtarıyla imzalandı. Bu anahtar arşive konmadı. Kendi kalıcı imzanla aynı paket kimliğine geçeceksen önce deneme sürümünü kaldırman gerekir.

| Dosya | İşlev |
| --- | --- |
| java/Main.java | Activity, yerel WebView, kamera izni, galeri ve dosya seçimi |
| java/Space.java | ARCore kamera görüntüsü, yüzeyler, konum takibi ve derinlik |
| java/Product.java | HTTPS ürün ve görsel içe aktarma |
| src/surface.js | Yüzey seçimi, kamera ışını, sınır çokgeni ve hedef kontrolü |
| src/contact.mjs | Zemine ve duvara temas uzaklığının hesabı |
| src/mask.js | Kavisli kesim, nesne silme, fırça ve geri alma |
| src/profile.js | Dönel yüzey ve çevresel renk geçişleri |
| src/precision.js | Kilitli ürüne yerel milimetre ve açı değişiklikleri |
| src/contour.js | Kıyafet ve saat dış hatları, eğri yüzeyler ve kenar birleşimleri |
| src/crop.js | Dokunarak kırpma, görsel piksel koordinatları ve tutamaçlar |
| src/garment.js | Gövde ve bacak noktaları, iki parçalı giyim ve opak iç katman |
| src/studio.js | Fotoğraf düzenleme, önizleme, yerel model arşivi ve dışa aktarma |
| src/hull.js | Siluetlerden hacim, yüzey dokuları ve GLB oluşturma |
| src/room.js | Mobilyalı oda, kamera ve yerleştirme yüzeyleri |
| src/main.js | Yerleşim, dokunma hareketleri, ölçüler ve arayüz |
| src/models.js | 3B örnekler, saat, GLB yükleyici ve aydınlatma |
| src/vision.js | MediaPipe el ve gövde takibi, nesne ayırma |
| assets/index.html, assets/style.css | Türkçe arayüz ve görsel düzen |

## Doğrulama kapsamı

Teslim edilen APK Android SDK araçları, Eclipse Java derleyicisi, D8 ve apksigner kullanılarak oluşturuldu. Gradle yapılandırması ayrıca geliştirici kullanımı için eklendi ve Android Studio içinde çalıştırılmadı. APK imzası ve ZIP bütünlüğü doğrulandı.

Telefon boyutundaki Chromium testlerinde örnek oda, görsel yükleme, ürün ekleme ve değiştirme, ölçülendirme, arka plan ayırma, elle hizalama ve örnek fotoğraflarda el ve vücut tanıma denendi. Dört köşe, kilit, elle uzaklık ve ölçüm çizgisi simüle edilmiş kamera verileriyle sınandı. Kaydedilmiş IKEA sayfasında ürün görseli adresinin çıkarılması doğrulandı. Simüle edilmiş konum verileriyle 45 cm aralık ve 20 × 33 × 28 cm GLB ölçüleri kontrol edildi. Fiziksel Android cihazda kurulum, sensörlerle konum kararlılığı, derinlik kesişimleri, gerçek mağaza bağlantıları, kare hızı ve galeriye yazma henüz doğrulanmadı.

### Arayüz testlerini yineleme

Python ve Playwright kurulu bir bilgisayarda Chromium tarayıcısını Playwright ile yükle. Proje kökünde `python tests/check.py tests/testnew.py` ve `python tests/check.py tests/quad.py` çalıştır. İlk test sanal kamera akışını ve sabitleme, ölçüm ve saat ekranlarını, ikincisi dört köşe seçimini dener. Gerçek ARCore oturumu yerine örnek matrisler kullanılır.

Ek testler için aynı klasörden aşağıdaki komutları çalıştır.

```sh
python tests/check.py tests/geometry.py
python tests/check.py tests/hulltest.py
python tests/check.py tests/roomcheck.py
```

İlk test, farklı yönler için oluşturulan sentetik görüntülerde arka planı, iki ve altı açıdan model üretimini, GLB dokusunu ve 40 × 30 × 5,5 cm ölçüsünü denetler. İkinci test, örnek görsellerle fotoğraf sayısı sınırı, kırpma, kayıt, yeniden yükleme, indirme ve odada deneme adımlarını çalıştırır. Son test yedi oda açısını ve sehpa üzerine ürün yerleştirmeyi dener. Görüntüler test-output altında oluşur. Bu kontroller fiziksel telefonda çoklu dosya seçimini, Android indirme klasörüne yazmayı veya gerçek nesnelerle model doğruluğunu ölçmez.


0.4.0 için `python tests/check.py tests/fit.py` çalıştır. Test dokunmatik sürüklemeyle kırpmayı, saatin iki nokta arasında görünmesini, gizle ve göster işlemlerini, ürün menüsünden vazgeçmeyi, iki giysiyi ayrı ayrı hizalayıp birlikte görüntülemeyi ve alt giyimi doğrudan açmayı sınar. Sanal kamera ve Chromium kullanılır. Telefon donanımı ve vücut ölçülerine göre gerçek oturuş ayrıca denenmelidir.


İnce ayar ve giyim testleri için proje kökünden aşağıdaki komutları çalıştır.

```sh
python tests/check.py tests/precision.py
python tests/check.py tests/curves.py
```

İlk test sanal kamera matrisleri ile sağa 5 mm ve aşağı 5 mm değişikliği, geri almayı, kamera hareketi ve takip kesintisini, ürün değişimini ve örnek odadaki ayarı denetler. İkinci test örnek fotoğrafları ön ve arka için tekrarlayarak yüzey biçimini, dışa aktarılan dosyanın doku çözünürlüğünü, ölçülerini ve yeniden açılmasını sınar. Fiziksel telefonda ölçüm hassasiyeti ve fotoğraf benzerliği bu testlerle belirlenemez.


### 0.6.0 kontrolleri

Proje kökünde bağımlılıklar kurulduktan sonra çalıştır.

```sh
node tests/contact.mjs
python tests/check.py tests/scan.py
python tests/check.py tests/mask.py
python tests/check.py tests/smart.py
python tests/check.py tests/model6.py
python tests/check.py tests/quad.py
```

Sanal yüzeylerde çerçeve, yatay yüzey ve duvar seçimi, sınırlı alan, yüzey birleşmesi, kayıp takip, alan dışında sabitlemenin engellenmesi ve basılı tutmayı geri alma kontrol edilir. Görsel testlerinde sentetik şekiller, iki nesneli sahne ve örnek modeller kullanılır. Lamba ve bitki için GLB boyutları, kopukluk, gövde çapı veya boşluklar denetlenir. Temas testi farklı açılarda 144 geometri kontrolü içerir. Fiziksel cihazda denemek için önce bilinen ölçüde bir model ve düz bir masa kullan. Telefonu hareket ettirdikten sonra kayma, gerçek ölçek ve masaya temas noktasını gözle kontrol et.
