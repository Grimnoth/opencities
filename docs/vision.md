# Our vision

**Build our 3D world together.**

OpenCities is an open-source project. This page says why we build it, and what comes first when we have to choose.

## Vision

A real, open copy of the whole world that anyone can own.

## Mission

Build the world in 3D, together, and keep it free and true.

## Four priorities

When we decide where to put our effort, these come in this order.

1. **Community.** The people who add places, and the trusted people who review them, are what makes the map grow. We protect their time and their trust. First-time contributors go first, and every merge puts the contributor on the [contributors page](https://opencities.dev/contributors) with a thank-you.
2. **Truth and openness.** Real places, built only from open sources. The code is [MIT](../LICENSE) and the city data is [ODbL](../DATA-LICENSE.md), so the map stays open for anyone to use, copy and improve.
3. **Speed.** Every place opens fast, also on a phone and on someone's first visit, and [our speed numbers](../README.md#keep-every-place-fast) say how fast. They are goals for a city or a building, which can go live first and get faster later, and limits for code that every place uses. We never make a place look worse to make it faster. Pull requests go live fast too, and [small changes to one place merge by themselves](reviewing.md#small-changes-merge-by-themselves) once the checks and Claude's review pass.
4. **Developers.** Anyone can build with our cities, with no key and no sign-up. Show a city on a page with one script, build your own 3D world with the [`opencities` package](../packages/opencities/npm/README.md), or connect an AI agent to the map with the site's "Connect your app" server.

## Priorities and principles

The [six principles](../CONTRIBUTING.md#our-six-principles) decide what goes into each pull request. They are openness, working and breaking nothing, speed, staying true to the real place, simplicity and delight, in that order. The four priorities above decide where the project spends its time. Both point the same way.

Three of the priorities also have KPIs. For community and developers, they are how many people come, and how many stay and are happy. For speed, it is a site that stays fast and dependable, and can grow. They only set [the order in which we review app-level pull requests](reviewing.md#the-order-of-app-level-pull-requests).

## Speed and accuracy

For now, speed comes before exact accuracy. A building that passes the checks goes in by itself, even with a simple shape or a small mistake, because anyone can correct it later. What we never accept is a place that misleads on purpose. As more places get sources and more people review them, we will raise the bar on accuracy.
