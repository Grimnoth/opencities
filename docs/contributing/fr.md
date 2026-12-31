# Contribuer

[English](../../CONTRIBUTING.md) | [简体中文](zh.md) | [Español](es.md) | Français | [日本語](ja.md) | [Deutsch](de.md) | [Português (Brasil)](pt.md) | [Italiano](it.md) | [한국어](ko.md) | [हिन्दी](hi.md) | [Polski](pl.md) | [Русский](ru.md) | [עברית](he.md) | [Suomi](fi.md) | [العربية](ar.md) | [Bahasa Indonesia](id.md) | [Türkçe](tr.md) | [Tiếng Việt](vi.md) | [नेपाली](ne.md) | [ไทย](th.md)

Le plus simple est de laisser votre IA tout préparer. Copiez un prompt sur [opencities.dev](https://opencities.dev), ou demandez à votre agent de code de lire [AGENTS.md](../../AGENTS.md). Ce fichier est en anglais, mais votre agent peut vous parler en français.

## Nos six principes

1. **Ouverture.** N'ajoutez rien d'illégal ni de privé. N'ajoutez que ce que tout le monde peut utiliser : votre propre travail, ou des sources sous licence ouverte, en les citant. Ne copiez jamais Google, Apple ou d'autres cartes fermées. En cas de doute sur les droits, laissez-le de côté.
   - **[Ne montrez jamais un pays](../../AGENTS.md#name-places-without-a-country)** sur le site : ni son nom, ni son code, ni son drapeau, ni sa frontière, seulement la ville et son État ou sa province, ou [la ville dont le lieu fait partie](../../AGENTS.md#is-it-part-of-a-city).
2. **Ça marche et ça ne casse rien.** Toutes les vérifications passent, la visite fonctionne et les autres lieux restent tels quels.
3. **Rapidité.** Chaque lieu respecte nos [limites de vitesse](../../README.md#keep-every-place-fast), y compris sur un téléphone. Il n'a pas besoin d'être le plus rapide possible.
4. **Fidélité au lieu réel.** Ne montrez rien de manifestement faux et ne trompez personne volontairement. Les petites erreurs ne sont pas graves, car on peut les corriger plus tard.
5. **Simplicité.** Le changement ne surcharge pas l'écran.
6. **Plaisir.** Une fois les cinq premiers respectés, offrez autant de plaisir que les sources disponibles le permettent : aux développeurs, et aux joueurs qui veulent simplement profiter du lieu, surtout en l'explorant avec un avatar.

## Ce que devient votre pull request

1. **Des contrôles automatiques** vérifient le format, la position, la taille et les sources.
2. **Une personne** regarde le résultat en 3D. Les petits changements dans un seul lieu, comme un bâtiment, sont acceptés automatiquement après les contrôles.
3. Une fois acceptée, elle est en ligne sur opencities.dev, avec votre nom d'utilisateur GitHub à côté.

**Vous pouvez ouvrir autant de pull requests de villes et de bâtiments que vous le souhaitez.** Pour toute l'application, nous en examinons au plus 2 par personne et par jour, et les autres attendent le lendemain. Une pull request concerne toute l'application si elle modifie la visionneuse, le site ou un autre code utilisé par toutes les villes, même si elle arrive avec une ville.

**Pour un changement de toute l'application, indiquez en une ligne lequel de nos cinq indicateurs il améliore :** de nouveaux contributeurs, des contributeurs satisfaits qui reviennent, de nouveaux développeurs, des développeurs satisfaits qui restent, ou la vitesse, la stabilité et la capacité à grandir, y compris par de grandes migrations. Sinon, dites qu'il s'agit d'une autre maintenance. Cela décide seulement de ce que nous relisons en premier. Les villes, les bâtiments et l'aspect de la carte n'en ont pas besoin.

## Pour une première contribution

- Cliquez sur un bâtiment que vous connaissez sur le site, puis sur « Améliorer ce bâtiment ».
- Ajoutez votre ville. Chaque nouveau lieu suit [les mêmes règles](../../AGENTS.md#the-rules-for-every-new-place).
- Créez un monument avec [autant de détails que vous voulez](../../AGENTS.md#add-a-building-or-improve-one). On les voit tous de près, et une version simple de loin.
- Corrigez une hauteur ou un toit qui semble faux.
- Corrigez une traduction, ou ajoutez une langue, dans [`site/src/i18n`](../../site/src/i18n).

Vous n'avez pas à écrire de faits ni d'histoire. [Exa les trouve en direct](../../AGENTS.md#what-a-buildings-page-says) quand quelqu'un ouvre un bâtiment, dans sa langue.

## S'occuper d'une ville

Si vous connaissez bien une ville, vous pouvez en devenir responsable et relire ses modifications. Ouvrez une issue pour le demander.

## Votre travail et les licences

En contribuant, vous acceptez que votre code soit partagé sous [licence MIT](../../LICENSE) et vos données de villes sous [ODbL](../../DATA-LICENSE.md). N'ajoutez que ce que vous avez le droit de partager.

Soyez bienveillant et supposez la bonne foi des autres.
