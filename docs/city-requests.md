# "Tell me when my city is here"

Someone who searches for a city that isn't on the map can ask for one email on the day it goes live. The number of people who wait for each city shows contributors what to build next.

## What happens

1. The search doesn't find a city, but the list of the world's cities knows it. Beside "Build it", the button "Add to Wish List" opens the email field, which offers an email
2. The first email asks to confirm. Until then nothing else is sent
3. The site looks for cities that went live, at most once an hour, when someone opens the search or the Contribute page. A daily job does the same, so old addresses are deleted even when nobody visits. It opens the city's page and its map first, and writes only when both answer
4. After that email the address is deleted from our list. Unconfirmed addresses are deleted after 7 days

Once a day, by New York time, the first round also sends PostHog one event, `email totals`, with two numbers: `weekly_subscribers` and `waiting_for_city`. They count confirmed entries only, so someone who waits for two cities counts twice. Nothing else about the lists ever goes there. It needs the site's PostHog settings, so forks send nothing.

## Where things are

| Part | File |
| --- | --- |
| The rules: asking, confirming, stopping, sending, deleting | `site/src/lib/wishes.ts` |
| The database, over plain web requests | `site/src/lib/firestore.ts` |
| The sign-in at Google, shared with the [Fix-it cards](fix-it-cards.md) | `site/src/lib/database.ts` |
| How often one connection may ask, shared with them too | `site/src/lib/limits.ts` |
| The settings and Resend | `site/src/lib/wish-desk.ts` |
| The daily totals for PostHog | `site/src/lib/totals.ts` |
| The words and look of the emails | `site/src/lib/mail.ts`, and `mail.` in `site/src/i18n` |
| The form and the most wanted cities | `site/src/components/wish.tsx` |
| The page that the emails lead to | `site/src/app/wish` |
| The world's cities, from Natural Earth (public domain), with the large ones and well-known towns it lacks, and other names, from Wikidata (CC0) | `site/assets/cities`, made by `site/scripts/world-cities.mjs` |

## What to keep

- **The browser never talks to the database.** `firestore.rules` refuses everyone, and the site's server has its own access
- **The public list has a number for each city,** and nothing about anyone. Only cities from the world list can be on it, so nobody can write on it
- **Opening a link changes nothing.** Some mail programs open every link by themselves, so confirming takes a press on a button
- **The answer is the same** whether an address is on the list already or not
- **The emails have pictures from our own site only,** and no link or picture that belongs to one reader except the button and the way off the list. Resend's tracking of opens and clicks stays off
- **Addresses never go into logs,** and the page behind the emails isn't counted, because its link has a key
- **The world list loads only** when someone searches for a city that isn't here

## Settings

The feature is off unless all of these are set on the server. Forks and local copies need none of them.

| Name | What it is |
| --- | --- |
| `NEXT_PUBLIC_WISHES` | `1` shows the form and the list |
| `FIRESTORE_PROJECT` | The Google Cloud project with the database |
| `GOOGLE_AUDIENCE` | The provider that trusts Vercel: `//iam.googleapis.com/projects/NUMBER/locations/global/workloadIdentityPools/POOL/providers/PROVIDER` |
| `GOOGLE_ACCOUNT` | The service account that may use this one database |
| `NEXT_PUBLIC_WEEKLY` | `1` offers OpenCities Weekly: the form on the home screen, signing up, and its line on the privacy page |
| `WEEKLY_SEND` | `1` sends OpenCities Weekly, on Saturdays from 14:00 UTC |
| `RESEND_API_KEY` | A key that can only send, and only from opencities.dev |

The secret that signs the links in the emails is made by the site itself and kept in its database (`own/secret`). Deleting it breaks the links in emails already sent.

There is no key for Google anywhere: Vercel vouches for the site, and Google gives it a pass for an hour.

To try it without real services, set `FIRESTORE_HOST` to the Firestore emulator, `RESEND_HOST` to a small server that takes `POST /emails`, and `WISH_SITE` to the local address.

## Trying OpenCities Weekly

While `WEEKLY_SEND` is off, nobody gets it, except an entry in the list `weekly` whose `trial` is `1`. Only someone who can write to the database can set that. The next round sends it once and sets `trial` back to `0`.
