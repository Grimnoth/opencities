# Nasıl katkıda bulunulur

[English](../../CONTRIBUTING.md) | [简体中文](zh.md) | [Español](es.md) | [Français](fr.md) | [日本語](ja.md) | [Deutsch](de.md) | [Português (Brasil)](pt.md) | [Italiano](it.md) | [한국어](ko.md) | [हिन्दी](hi.md) | [Polski](pl.md) | [Русский](ru.md) | [עברית](he.md) | [Suomi](fi.md) | [العربية](ar.md) | [Bahasa Indonesia](id.md) | Türkçe | [Tiếng Việt](vi.md) | [नेपाली](ne.md) | [ไทย](th.md)

En kolay yol, hazırlığı yapay zekâna bırakmaktır. [opencities.dev](https://opencities.dev/tr) adresinden bir istem kopyala veya kodlama aracından [AGENTS.md](../../AGENTS.md) dosyasını okumasını iste.

## Altı ilkemiz

1. **Açıklık.** Yasa dışı veya özel hiçbir şey ekleme. Yalnızca herkesin kullanabileceği şeyleri ekle: kendi çalışmanı ya da kaynağını belirterek açık lisanslı kaynakları. Google, Apple veya diğer kapalı haritalardan asla kopyalama. Haklardan emin değilsen ekleme.
   - Sitede **[asla bir ülke gösterme](../../AGENTS.md#name-places-without-a-country)**: adını, kodunu, bayrağını veya sınırını değil, yalnızca şehri ve eyaletini ya da ilini, veya [parçası olduğu şehri](../../AGENTS.md#is-it-part-of-a-city) göster.
2. **Çalışır ve hiçbir şeyi bozmaz.** Tüm kontroller geçer, tur çalışır ve diğer yerler olduğu gibi kalır.
3. **Hız.** Her yer, telefonda da [hız sınırlarımızın](../../README.md#keep-every-place-fast) içinde kalır. Mümkün olan en hızlı olması gerekmez.
4. **Gerçek yere sadakat.** Açıkça yanlış olan hiçbir şeyi gösterme ve kimseyi bilerek yanıltma. Küçük hatalar sorun değil, çünkü sonradan düzeltilebilir.
5. **Sadelik.** Değişiklik ekranı boğmaz.
6. **Keyif.** İlk beşi sağlandığında, eldeki kaynakların izin verdiği kadar keyifli yap: hem geliştiriciler için hem de sadece yerin tadını çıkarmak isteyen oyuncular için, özellikle avatarla gezerken.

## Pull request'ine ne olur

1. **Otomatik kontroller** biçimi, konumu, boyutu ve kaynakları inceler.
2. **Bir kişi** sonuca 3D olarak bakar. Tek bir yerdeki küçük değişiklikler, örneğin bir bina, kontrollerden geçince otomatik olarak birleştirilir.
3. Birleştirildikten sonra değişikliğin opencities.dev'de yayımlanır ve GitHub kullanıcı adın katkıda bulunanlar sayfasına eklenir.

**İstediğin kadar şehir ve bina pull requesti açabilirsin.** Tüm uygulamayla ilgili olanlardan kişi başına günde en fazla 2 tanesini inceliyoruz, kalanlar ertesi günü bekler. Görüntüleyiciyi, siteyi veya bütün şehirlerin kullandığı başka bir kodu değiştiren her şey, bir şehirle birlikte gelse bile tüm uygulama sayılır.

**Değişiklik uygulamanın tamamıyla ilgiliyse, beş göstergemizden hangisini iyileştirdiğini tek satırda yazın:** yeni katkıcılar, memnun kalıp geri dönen katkıcılar, yeni geliştiriciler, memnun kalıp devam eden geliştiriciler ya da büyük geçişler dahil hız, kararlılık ve ölçeklenebilirlik. Hiçbiri değilse başka bir bakım olduğunu yazın. Bu yalnızca neyi önce inceleyeceğimizi belirler. Şehirler, binalar ve haritanın görünümü için gerekmez.

## İyi ilk katkılar

- Sitede bildiğin bir binaya, ardından “Bu binayı geliştir” düğmesine tıkla.
- Şehrini ekle. Her yeni yer [aynı kurallara](../../AGENTS.md#the-rules-for-every-new-place) uyar.
- Simge bir yapıyı [istediğin kadar ayrıntılı](../../AGENTS.md#add-a-building-or-improve-one) inşa et. Yakından tüm ayrıntılar, uzaktan sade bir sürüm görünür.
- Yanlış görünen bir yüksekliği veya çatıyı düzelt.
- [`site/src/i18n`](../../site/src/i18n) klasöründe bir çeviriyi düzelt veya yeni bir dil ekle.

Bilgi veya tarihçe yazman gerekmez. Biri bir binayı açtığında [Exa bunları](../../AGENTS.md#what-a-buildings-page-says) o kişinin dilinde bulur.

## Bir şehre bakmak

Bir şehri iyi tanıyorsan onun sorumlusu olabilir ve değişiklikleri inceleyebilirsin. Bunun için bir issue aç.

## Çalışman ve lisanslar

Katkıda bulunarak kodunu [MIT lisansıyla](../../LICENSE), şehir verilerini [ODbL lisansıyla](../../DATA-LICENSE.md) paylaşmayı kabul edersin. Yalnızca paylaşma hakkın olan şeyleri ekle.

Nazik ol ve herkesin iyi niyetli olduğunu varsay.
