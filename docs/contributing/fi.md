# Näin osallistut

[English](../../CONTRIBUTING.md) | [简体中文](zh.md) | [Español](es.md) | [Français](fr.md) | [日本語](ja.md) | [Deutsch](de.md) | [Português (Brasil)](pt.md) | [Italiano](it.md) | [한국어](ko.md) | [हिन्दी](hi.md) | [Polski](pl.md) | [Русский](ru.md) | [עברית](he.md) | Suomi | [العربية](ar.md) | [Bahasa Indonesia](id.md) | [Türkçe](tr.md) | [Tiếng Việt](vi.md) | [नेपाली](ne.md) | [ไทย](th.md)

Helpointa on antaa tekoälysi hoitaa valmistelut. Kopioi kehote osoitteesta [opencities.dev](https://opencities.dev/fi) tai pyydä koodausagenttiasi lukemaan [AGENTS.md](../../AGENTS.md).

## Kuusi periaatettamme

1. **Avoimuus.** Älä lisää mitään laitonta tai yksityistä. Lisää vain sellaista, mitä kaikki saavat käyttää: omaa työtäsi tai avoimesti lisensoituja lähteitä, jotka mainitset. Älä koskaan kopioi Googlen, Applen tai muiden suljettuja karttoja. Jos et ole varma oikeuksista, jätä se pois.
   - **[Älä koskaan näytä maata](../../AGENTS.md#name-places-without-a-country)** sivustolla: ei nimeä, koodia, lippua eikä rajaa, vain kaupunki ja sen osavaltio tai maakunta, tai [kaupunki, jonka osa paikka on](../../AGENTS.md#is-it-part-of-a-city).
2. **Se toimii eikä riko mitään.** Kaikki tarkistukset menevät läpi, kierros toimii ja muut paikat pysyvät ennallaan.
3. **Nopeus.** Jokainen paikka pysyy [nopeusrajoissamme](../../README.md#keep-every-place-fast), myös puhelimella. Sen ei tarvitse olla mahdollisimman nopea.
4. **Uskollisuus oikealle paikalle.** Älä näytä mitään selvästi väärää äläkä johda ketään tahallaan harhaan. Pienet virheet eivät haittaa, sillä ne voi korjata myöhemmin.
5. **Yksinkertaisuus.** Muutos ei kuormita näyttöä.
6. **Ilo.** Kun viisi ensimmäistä täyttyvät, tee kokemuksesta niin ilahduttava kuin saatavilla olevat lähteet sallivat: kehittäjille ja pelaajille, jotka haluavat vain nauttia paikasta, etenkin avatarina liikkuessaan.

## Mitä pull requestillesi tapahtuu

1. **Automaattiset tarkistukset** käyvät läpi muodon, sijainnin, koon ja lähteet.
2. **Ihminen** katsoo tulosta 3D:nä. Pienet muutokset yhteen paikkaan, kuten yksi rakennus, yhdistetään automaattisesti tarkistusten jälkeen.
3. Yhdistämisen jälkeen muutos julkaistaan osoitteessa opencities.dev, ja GitHub-käyttäjänimesi lisätään tekijöiden sivulle.

**Voit avata niin monta kaupunkeja ja rakennuksia koskevaa pull requestia kuin haluat.** Koko sovellusta koskevia käymme läpi enintään 2 henkilöä kohti päivässä, ja loput odottavat seuraavaan päivään. Koko sovellusta koskee muutos katseluohjelmaan, sivustoon tai muuhun koodiin, jota kaikki kaupungit käyttävät, myös silloin kun se tulee kaupungin mukana.

**Jos muutos koskee koko sovellusta, kerro yhdellä rivillä, mitä viidestä mittaristamme se parantaa:** uudet tekijät, tyytyväiset tekijät, jotka palaavat, uudet kehittäjät, tyytyväiset kehittäjät, jotka pysyvät mukana, tai nopeus, vakaus ja skaalautuvuus, myös suurten siirtojen avulla. Jos ei mitään niistä, kerro, että kyse on muusta ylläpidosta. Se vaikuttaa vain siihen, mitä tarkistamme ensin. Kaupungit, rakennukset ja kartan ulkoasu eivät tarvitse sitä.

## Hyviä ensimmäisiä töitä

- Napsauta sivustolla tuntemaasi rakennusta ja sitten ”Paranna tätä rakennusta”.
- Lisää kotikaupunkisi. Jokainen uusi paikka noudattaa [samoja sääntöjä](../../AGENTS.md#the-rules-for-every-new-place).
- Rakenna maamerkki [niin yksityiskohtaisesti kuin haluat](../../AGENTS.md#add-a-building-or-improve-one). Läheltä näkyvät kaikki yksityiskohdat, kaukaa yksinkertainen versio.
- Korjaa korkeus tai katto, joka näyttää väärältä.
- Korjaa käännös tai lisää kieli kansioon [`site/src/i18n`](../../site/src/i18n).

Sinun ei tarvitse kirjoittaa tietoja tai historiaa. [Exa hakee ne](../../AGENTS.md#what-a-buildings-page-says), kun joku avaa rakennuksen, hänen omalla kielellään.

## Kaupungin ylläpito

Jos tunnet jonkin kaupungin hyvin, voit ryhtyä sen ylläpitäjäksi ja arvioida siihen tehtäviä muutoksia. Pyydä sitä avaamalla issue.

## Työsi ja lisenssit

Osallistumalla hyväksyt, että koodisi jaetaan [MIT-lisenssillä](../../LICENSE) ja kaupunkidatasi [ODbL-lisenssillä](../../DATA-LICENSE.md). Lisää vain sellaista, mitä sinulla on oikeus jakaa.

Ole ystävällinen ja oleta muiden tarkoittavan hyvää.
