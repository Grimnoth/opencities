# Fix-it cards

Someone who sees a mistake on the map can tell us without words. "Something looks wrong?" takes a picture of the spot and turns it into a postcard. Up to three tags go on what looks wrong, and the card flies to the maintainers.

## What happens

1. The button is the last one beside the map, and it is there while people roam too. The picture shows the city without anybody in it, with the credit that the map licenses require
2. People drag a tag onto the picture, or tap a tag and then the spot. With a keyboard, Enter puts a tag in the middle, the arrow keys move it and Delete removes it. A mark can't stay in the sky, because nothing is there
3. "Send" gives the card to our server. The plane flies only after the server said yes. If something fails, the card stays with its marks, and "Try again" sends the same card, so it can never arrive twice
4. A maintainer reads the cards with `npm run fix-its`

## What is stored

| List | What it holds |
| --- | --- |
| `fixits` | The place, where the picture was taken from, the marks and the version of the site. A mark is a tag, its spot on the picture, the map id of what is there, and where that is on Earth |
| `fixpictures` | The picture, a JPEG of at most 1,280 pixels, under the same id. It is a list of its own so that reading the cards stays light |
| `limits` | How often a connection sent a card, under a code made from its address. It is shared with the [city requests](city-requests.md) and deleted after a day |

Cards and pictures are deleted after 180 days, by the same daily job as old city requests.

## Limits

One connection can send 10 cards in an hour, and everybody together 200 in a day. A card that arrives twice counts once. It counts before it is stored, so whoever reads "sent" has a card that stays. A picture can be at most 700 KB as text. The numbers are in `site/src/lib/fix-its.ts` and `site/src/lib/fix-it.ts`.

## Where things are

| Part | File |
| --- | --- |
| The picture, and what is at each spot of it | `still` in `packages/opencities/src/engine/view.ts`, and `still.ts` beside it |
| The tags, and how a card is read and checked | `site/src/lib/fix-it.ts` |
| Placing, moving and removing marks, and sending again | `site/src/lib/fix-it-card.ts` |
| The card on the screen | `site/src/components/fix-it.tsx` and `fix-it.css`, loaded only after someone presses the button |
| Taking, listing and deleting cards | `site/src/lib/fix-its.ts` and `site/src/app/api/fix-its` |
| The database and the sign-in at Google | `site/src/lib/database.ts` |
| The page for maintainers | `site/scripts/fix-its.mjs` |

## What to keep

- **Nobody can type on a card.** Everything on it comes from a list, or is a number or a map id. Whatever else is sent is left out
- **The pictures are never public.** Anyone can send any JPEG, so only maintainers look at them, on a page on their own computer
- **Nobody is in the picture.** Whatever moves with a person must be added with `addTraveler` in `packages/opencities/src/engine/beside.ts`, which is what hides it
- **We don't keep who sent a card,** and nothing about one goes into logs
- **The browser never talks to the database.** `firestore.rules` refuses everyone

## Settings

Without all of these the button and the part on the privacy page are hidden, and the server takes nothing. That is decided in `site/next.config.ts` when the site is built, so build it again after a change. Forks and local copies need none of them.

| Name | What it is |
| --- | --- |
| `NEXT_PUBLIC_FIX_IT` | `1` shows the button and the part on the privacy page, and lets the server take cards |
| `FIRESTORE_PROJECT`, `GOOGLE_AUDIENCE`, `GOOGLE_ACCOUNT` | The database, as for the [city requests](city-requests.md#settings). Emails aren't needed. With the emulator, `FIRESTORE_HOST` stands in for the last two |

## Reading the cards

You need access to the project with the database, and Google's `gcloud` command:

```sh
FIRESTORE_PROJECT=the-project GOOGLE_TOKEN=$(gcloud auth print-access-token) npm run fix-its
```

It writes the newest 25 cards to `.cache/fix-it-cards.html`, each with its picture, numbered marks, map ids and a link that opens the spot. Add `-- 100` for more, up to 300. Delete the page when you are done, and don't share it.

## Trying it without real services

Start the Firestore emulator, then the site with these settings:

```sh
gcloud emulators firestore start --host-port=127.0.0.1:8085
NEXT_PUBLIC_FIX_IT=1 FIRESTORE_PROJECT=demo-test FIRESTORE_HOST=http://127.0.0.1:8085 npm run dev
```

Send a card, then read it with `FIRESTORE_PROJECT=demo-test FIRESTORE_HOST=http://127.0.0.1:8085 npm run fix-its`. Without the emulator, every card fails with "Try again", which shows that part.
