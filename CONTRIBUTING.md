# Contributing

English | [简体中文](docs/contributing/zh.md) | [Español](docs/contributing/es.md) | [Français](docs/contributing/fr.md) | [日本語](docs/contributing/ja.md) | [Deutsch](docs/contributing/de.md) | [Português (Brasil)](docs/contributing/pt.md) | [Italiano](docs/contributing/it.md) | [한국어](docs/contributing/ko.md) | [हिन्दी](docs/contributing/hi.md) | [Polski](docs/contributing/pl.md) | [Русский](docs/contributing/ru.md) | [עברית](docs/contributing/he.md) | [Suomi](docs/contributing/fi.md) | [العربية](docs/contributing/ar.md) | [Bahasa Indonesia](docs/contributing/id.md) | [Türkçe](docs/contributing/tr.md) | [Tiếng Việt](docs/contributing/vi.md) | [नेपाली](docs/contributing/ne.md) | [ไทย](docs/contributing/th.md)

The easiest way is to let your AI do the setup. Copy a prompt from [opencities.dev](https://opencities.dev), or tell your coding agent to read [AGENTS.md](AGENTS.md). For a new city, it starts with [seven steps](AGENTS.md#add-a-city-in-seven-steps), and `npm run ready` checks the result before you send it.

## Our six principles

They help you decide what to add, and help us decide what to merge. The most important comes first.

1. **Openness.** Add nothing illegal and nothing private. Use only what everyone may use: your own work, or openly licensed sources with their credit. Never copy from Google, Apple or other closed maps. If you aren't sure about the rights, leave it out. A street address from OpenStreetMap or other open data is fine, homes included, as long as no person's name is on it. Never name the people who live in a house.
   - **[Never show a country](AGENTS.md#name-places-without-a-country)** on the site: not its name, code, flag or border, only the city and its state or province, or [the city that it is part of](AGENTS.md#is-it-part-of-a-city).
2. **It works and breaks nothing.** Every check passes, the tour works, and the other places stay as they are.
3. **Speed.** A city or a building needs no speed test. Our [speed numbers](README.md#keep-every-place-fast) are goals for it, and anyone can make it faster later. `npm run check` only refuses a place that takes more graphics memory than a phone has to spare. A change to shared code must stay within every limit. [GitHub's "Speed test needed?"](docs/reviewing.md#3-speed) decides whether to time the opening and where. The project's Mac mini posts a comparison with `main`, not a check of the limits. Until it checks those too, a maintainer's agent queues `npm run speed` there to measure at phone size, including a first visit and memory use. Neither test is yours to run. With "No speed test needed", skip both. If you need an extra run to investigate a problem, say why.
4. **True to the real place.** Show nothing that is obviously false, and never mislead on purpose. Small mistakes are fine, because anyone can correct them later.
5. **Simplicity.** The change doesn't overwhelm the screen.
6. **Delight.** Once the first five are met, make it as delightful as the available sources allow: for developers, and for players who just want to enjoy the place, above all when they explore it as an avatar.

## What happens to your pull request

**When your work is ready, tell your agent `/submit-pr`,** or just "submit this as a pull request". It runs the checks, writes the description, opens the pull request and tells you what happens next. If somebody asks for a change, tell it to have a look, and it fixes and answers it.

1. **Automatic checks** look at the format, position, size and sources.
2. **A person** looks at the result in 3D. Small mistakes don't hold it up, because anyone can fix them later.
   - **Small changes to one place merge by themselves,** such as a building, a bridge or a shop, and so do changes to the map and facts of a place that is already live, once the checks and Claude's review pass. They go in together, usually within an hour. Yours stays open until then, and is live about 20 minutes after it shows as merged, once the checks on `main` pass too. That goes for your first contribution too. [The exact rules](docs/reviewing.md#small-changes-merge-by-themselves)
   - **Claude, an AI, reads buildings and small changes to one place,** every new version, and leaves one comment with what it found, also when everything is fine. If something has to change, fix it, and it reads the new version by itself. If it is wrong, say so in a comment, and a person decides. A person reads everything else, such as a new city or code
3. Once it is merged, it goes live on opencities.dev, and your GitHub username goes on the contributors page.

**Open as many city and building pull requests as you like.** Of app-level ones we review at most 2 per person per day, so everyone gets a turn, and the rest wait for the next day. App-level means that it changes the viewer, the site or other code that every city uses, also when it comes with a city.

**In an app-level pull request, say which of our five KPIs it moves,** and how, in one line of the description. We use it to [decide what to review first](docs/reviewing.md#the-order-of-app-level-pull-requests), never whether to merge it. Cities, buildings and changes to how the map itself looks or works don't need it.

- **Contributor acquisition:** more people add something for the first time
- **Contributor retention and satisfaction:** they come back, and enjoy it
- **Developer acquisition:** more developers start to build with OpenCities
- **Developer retention and satisfaction:** they keep building with it, and it works well for them
- **Speed, stability and scalability:** the site stays fast and dependable, and can grow. Big migrations that help it grow count too
- **None of them?** Say that it is other maintenance. That is welcome too

## Good first contributions

- Click a building you know on the site, then "Refine this building".
- Add your hometown. Every new place follows [the same rules](AGENTS.md#the-rules-for-every-new-place).
- Build a landmark in [as much detail as you like](AGENTS.md#add-a-building-or-improve-one). People see it up close, and a simple version from far away.
- Fix a height or a roof that looks wrong.
- Fix a translation, or add a language, in [`site/src/i18n`](site/src/i18n).

You don't have to write facts or history. [Exa finds them live](AGENTS.md#what-a-buildings-page-says) when someone opens a building, in their language.

## Maintaining a city

If you know a city well, you can become its maintainer and review changes to it. Open an issue to ask.

## Your work and licenses

By contributing, you agree that your code is shared under the [MIT License](LICENSE) and your city data under the [ODbL](DATA-LICENSE.md). Only add what you have the right to share.

Be kind, and assume good intent.
