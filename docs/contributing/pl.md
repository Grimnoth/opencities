# Jak współtworzyć projekt

[English](../../CONTRIBUTING.md) | [简体中文](zh.md) | [Español](es.md) | [Français](fr.md) | [日本語](ja.md) | [Deutsch](de.md) | [Português (Brasil)](pt.md) | [Italiano](it.md) | [한국어](ko.md) | [हिन्दी](hi.md) | Polski | [Русский](ru.md) | [עברית](he.md) | [Suomi](fi.md) | [العربية](ar.md) | [Bahasa Indonesia](id.md) | [Türkçe](tr.md) | [Tiếng Việt](vi.md) | [नेपाली](ne.md) | [ไทย](th.md)

Najłatwiej pozwolić, aby Twoja AI zajęła się przygotowaniem. Skopiuj polecenie z [opencities.dev](https://opencities.dev/pl) albo powiedz swojemu agentowi, aby przeczytał [AGENTS.md](../../AGENTS.md).

## Nasze sześć zasad

1. **Otwartość.** Nie dodawaj niczego nielegalnego ani prywatnego. Dodawaj tylko to, z czego każdy może korzystać: własną pracę albo źródła na otwartej licencji, z ich podaniem. Nigdy nie kopiuj z map Google, Apple ani innych zamkniętych map. Jeśli nie masz pewności co do praw, pomiń to.
   - **[Nigdy nie pokazuj kraju](../../AGENTS.md#name-places-without-a-country)** na stronie: ani nazwy, kodu, flagi, ani granicy, tylko miasto i jego stan lub prowincję albo [miasto, którego częścią jest dane miejsce](../../AGENTS.md#is-it-part-of-a-city).
2. **Działa i niczego nie psuje.** Wszystkie testy przechodzą, wycieczka działa, a inne miejsca pozostają bez zmian.
3. **Szybkość.** Każde miejsce mieści się w naszych [limitach szybkości](../../README.md#keep-every-place-fast), także na telefonie. Nie musi być tak szybkie, jak to możliwe.
4. **Wierność prawdziwemu miejscu.** Nie pokazuj niczego oczywiście fałszywego i nikogo celowo nie wprowadzaj w błąd. Drobne pomyłki nie szkodzą, bo można je później poprawić.
5. **Prostota.** Zmiana nie przytłacza ekranu.
6. **Radość.** Gdy pierwsze pięć jest spełnionych, daj tyle radości, na ile pozwalają dostępne źródła: twórcom oraz graczom, którzy chcą po prostu cieszyć się miejscem, zwłaszcza gdy zwiedzają je jako awatar.

## Co dzieje się z pull requestem

1. **Automatyczna kontrola** sprawdza format, położenie, rozmiar i źródła.
2. **Człowiek** ogląda wynik w 3D. Małe zmiany w jednym miejscu, na przykład budynek, są scalane automatycznie po przejściu kontroli.
3. Po scaleniu zmiana trafia na opencities.dev, a Twoja nazwa użytkownika z GitHuba na stronę współtwórców.

**Pull requestów z miastami i budynkami możesz otworzyć, ile chcesz.** Tych dotyczących całej aplikacji sprawdzamy najwyżej 2 dziennie od jednej osoby, a reszta czeka do następnego dnia. Całej aplikacji dotyczy zmiana w przeglądarce map, na stronie lub w innym kodzie, z którego korzystają wszystkie miasta, także gdy przychodzi razem z miastem.

**Jeśli zmiana dotyczy całej aplikacji, napisz w jednym wierszu, który z naszych pięciu wskaźników poprawia:** nowi współtwórcy, zadowoleni współtwórcy, którzy wracają, nowi programiści, zadowoleni programiści, którzy zostają, albo szybkość, stabilność i skalowalność, także dzięki dużym migracjom. Jeśli żaden, napisz, że to inna konserwacja. Decyduje to tylko o tym, co sprawdzamy najpierw. Miasta, budynki i wygląd mapy tego nie potrzebują.

## Dobre pomysły na początek

- Kliknij na stronie budynek, który znasz, a potem „Ulepsz ten budynek”.
- Dodaj swoje rodzinne miasto. Każde nowe miejsce spełnia [te same zasady](../../AGENTS.md#the-rules-for-every-new-place).
- Zbuduj znany obiekt [tak szczegółowo, jak chcesz](../../AGENTS.md#add-a-building-or-improve-one). Z bliska widać wszystkie szczegóły, a z daleka prostą wersję.
- Popraw wysokość lub dach, które wyglądają źle.
- Popraw tłumaczenie albo dodaj język w [`site/src/i18n`](../../site/src/i18n).

Nie musisz pisać faktów ani historii. [Exa znajduje je na bieżąco](../../AGENTS.md#what-a-buildings-page-says), gdy ktoś otwiera budynek, w języku tej osoby.

## Opieka nad miastem

Jeśli dobrze znasz jakieś miasto, możesz zostać jego opiekunem i oceniać dotyczące go zmiany. Zgłoś się, otwierając issue.

## Twoja praca i licencje

Współtworząc projekt, zgadzasz się udostępnić swój kod na [licencji MIT](../../LICENSE), a dane miast na licencji [ODbL](../../DATA-LICENSE.md). Dodawaj tylko to, co masz prawo udostępniać.

Bądź uprzejmy i zakładaj dobre intencje.
