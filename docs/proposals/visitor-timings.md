# Load time and smoothness from real visitors

**A proposal for the maintainers to decide. Nothing here is built, and no data is collected for it.**

`/dev/metrics` shows load time and smoothness from two computers of our own. They say whether a change made the map slower. They don't say what visitors get on their phones and connections.

## What we could use

| | Vercel Speed Insights | One more PostHog event |
| --- | --- | --- |
| Load time | LCP, FCP and TTFB: when the page's text and pictures show. LCP doesn't count a canvas, so it can't tell when the city shows | The time until the city shows, the same as `open` on `/dev/metrics` |
| Smoothness | INP: how late the page answers a tap. No frame times or frames per second | The time that 1 frame in 20 goes over, measured in the viewer |
| New dependency | `@vercel/speed-insights` | None: `posthog-js` is already there |
| Also receives | Address, network speed, browser, device type, system, country, and an id for the device that changes every 24 hours | What PostHog receives today |
| Cost | Free: 10,000 events in 30 days for the whole team, and only one score. Paid: $10 a month for each project, and $0.65 for every 10,000 events, on a Pro plan | 1 million events a month are free for everything we count together, then about $0.00005 each |

Prices are from both companies' pages in December 2026. Check them again before deciding, because Vercel's were read through a search service.

## What the site sends today

`site/src/lib/analytics.ts` sends PostHog page views, presses on links and buttons, and named events for buildings, tours, ways of getting around, music and new explorers. It uses no cookies, keeps no profile of a person, and turns PostHog's own speed measuring off (`capture_performance: false`). So neither load time nor smoothness is sent now, and the `privacy.count` lines don't mention them. PostHog does learn how long a page stayed open, and how long music played.

## Recommendation

One PostHog event for a sample of visits, for example 1 in 10, sent once after a place has been open for a while. It holds only:

- the place
- the time until the city showed, rounded to 0.1 s
- the time that 1 frame in 20 went over while the view moved, rounded to 5 ms, or nothing if it never moved
- whether it was a phone or a computer, which PostHog receives already

No name of a graphics chip, because a rare one could point to a person. A hidden tab must not count, since browsers stop drawing there. Speed Insights can't measure what makes this site different, so it isn't worth its cost and its extra data.

## What would change on the privacy page

One new line in "What we count", in all 20 languages, before anything is sent. For example: "For some visits, it also counts how long the city took to show and how smoothly it moved, with the name of the place." The other lines stay true. Speed Insights would need more: a second company, the daily id for the device, the network speed and the country.

## To decide

1. Do we want timings from visitors at all?
2. If so, is the PostHog event above right, and for how many visits?
3. May `/dev/metrics` show the result to everyone? It needs a key that reads PostHog, as the number of explorers on the home page does.
