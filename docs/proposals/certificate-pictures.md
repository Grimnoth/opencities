# Certificate pictures: a postcard of what each pull request made

A proposal, with the code that needs no secret already in this pull request. With nothing switched on, every
certificate looks as it does today, except that a card with a map now prints the map's credit.

## What a certificate shows today

Each merged pull request has a page at `/contributors/USER/NUMBER` and a card at `/certificates/USER/NUMBER.jpg`,
drawn by `site/src/lib/certificate.tsx`. The page's `og:image` and `twitter:image` are that card. Its words come
from `tell()` in `site/src/lib/pull.ts`, from the list of changed files. Its picture is the changed place's
`preview.jpg`, its opening view, or the logo when many places or only code changed. So the certificate of the
Bishop Museum ([#985](https://opencities.dev/contributors/andyszy/985)) shows all of Honolulu, and the credit line
that the map data's license asks for was cut off at the card's edge.

## What changes

**A postcard: a picture of the live site, of the thing the headline names.** After a deploy, a job on a Mac opens
the live site like a visitor, frames the building or place, and keeps one picture. The certificate uses it when
there is one, and otherwise draws what it draws today.

```mermaid
flowchart LR
  M[Merge to main] --> D[Vercel deploys]
  D --> W["postcards.yml on macos-15, main's code only"]
  H[Every hour] --> W
  W -->|"/api/version has the merge?"| L[opencities.dev, like a visitor]
  W -->|"no key"| A[Artifact of the run]
  A --> S["send job: environment postcards, main only, the only key"]
  S --> R[("postcards bucket: NUMBER.VERSION.jpg and .json, then NUMBER.json")]
  R --> C["/certificates/USER/NUMBER.pVERSION.jpg"]
  C --> P["page, og:image, twitter:image, share button"]
```

### The taking side: `site/scripts/postcard.mjs`

- **Only once the change is live.** It reads the merge commit from GitHub and asks the site's `/api/version`
  whether that commit is in what is deployed, with `isLive()` from `site/scripts/pull-request.mjs`. If not, or if it
  can't tell, it takes nothing and says why. The hourly run tries again. It notes the deployed commit before and
  after the picture, and drops the picture if they differ, as after a new deploy or a rollback.
- **Only while the picture still shows that change.** If anything in the place's folder that a picture can show
  changed after the merge (another building or model, the map, the aerial photo, a new place's later fix), it takes
  nothing, because the picture would show the later work too. Only the files the picture can't show are left out:
  `facts.json`, `about.json`, `road-facts.json`, `LESSONS.md`, `SOURCES.md` and the preview pictures.
- **The words first, then the camera.** It reads the certificate's headline and what it should show from
  `/certificates/USER/NUMBER.json`, which this pull request adds. Until that is deployed, it works them out with the
  site's own `tell()`, from GitHub's list of files and the live `works.json` and `index.json`.
- **The camera follows the headline:**

  | The headline names | The camera |
  | --- | --- |
  | A building or 3D model | The tour's framing, `city.show()`: at the building's own height, from a side that nothing hides, with no outline or label. Opening its page instead, `city.select()`, frames it for the panel beside it, and on a slope that left it at the bottom edge under a yellow outline |
  | A bridge with a clickable shape | The same |
  | A new place | Its opening view, `view` in `place.json` |
  | A business, a bridge without a shape | Nothing: no postcard |
  | An improved place, many places, or code | Nothing: no postcard |

- **Several things, one picture.** When the headline counts several buildings, such as "built 3 buildings in
  Honolulu", or names several new places, the camera frames the first one named, the most detailed. The subtitle
  names it first too. The headline counts them and doesn't say that the picture shows all of them.
- **Nothing to picture means no postcard.** The certificate keeps today's picture: the place's preview, or the
  logo. That is the honest answer for [#736](https://opencities.dev/contributors/andyszy/736), which changed the
  street signs of 29 places. Its words name no place, the signs are small, and they show only to a walker. The
  spike's best street shot had a wall over a third of it. So #736 keeps its logo card.
- **A good picture or none.** It waits until four looks in a row agree and refuses an empty map, with `isStill()`
  and `isBlank()` from #805. It hides the viewer's credit before the picture and keeps its words, because the card
  prints them.
- **What it writes:** `NUMBER.VERSION.jpg` (1200 x 1260 at twice the pixels) and `NUMBER.VERSION.json` with the
  place, the credit, the headline, subtitle and subject it was taken for, and the time, which is the version. Neither
  ever changes. `NUMBER.json`, a copy of the newest, names it. `NUMBER.log.json` has the plan and why.
- **Nothing to picture is kept too,** as `NUMBER.none.json`, but only when the words name nothing that one picture
  can show, so the hourly run doesn't try that pull request again. A site that isn't up to date, a work that isn't
  live yet, or a view that never stands still is tried again in the next run.
- `node site/scripts/postcard.mjs OUT due` takes the 20 newest pull requests merged in the last three days that have
  neither a postcard nor that note. The next hour takes the rest. `--due` only prints their numbers. A postcard counts as taken only once `NUMBER.json` is there, so one that was only
  half sent is taken again. `node site/scripts/postcard.mjs --send OUT` sends a folder to R2 under `postcards/`:
  the picture, then its `.json`, and `NUMBER.json` last. It sends only a picture that decodes in full at 1200 × 1260,
  with both descriptions the same and readable by the site; anything else stays unsent, so the next run takes it again. It uses the `R2_*` key names of
  `site/scripts/maps.mjs`. Without a key it does nothing and says so.

The workflow is in [`postcards.yml.txt`](postcards.yml.txt), not in `.github/`. A minute on Linux lists what is due,
and a Mac starts only when something is. Every job checks out `main` and has `contents: read`, and the jobs that
open a browser have no key. A third job, on Linux, sends the artifact. It is the only one with a key, and it runs in
an environment named `postcards` that only `main` may use. The key can write only to a bucket of its own, never to
the maps' bucket. Without the key, the postcards stay as an artifact of the run.

### The page side

- `site/src/lib/postcard.ts` reads `POSTCARDS_URL/NUMBER.json`, or `public/postcards/NUMBER.json` when that is not
  set, as on forks and local copies, where it is empty. **A postcard is used only while the certificate's headline,
  subtitle and subject are the ones it was taken for,** so words and picture can't disagree. If any of them changes,
  the certificate falls back to today's picture.
- **The same picture everywhere.** The page's `<img>`, `og:image`, `twitter:image` and the share button use one
  address, `/certificates/USER/NUMBER.pVERSION.jpg`, where the version is the postcard's time. The page and its
  metadata ask for the postcard once. A new postcard gets a new address, which allows X and LinkedIn to fetch it
  again; whether they do is up to them. Nothing redirects. The address without a version is today's card, as before.
  An address with a version shows that version's picture, whose files never change, or today's card if that picture
  is gone, can't be read, or the words changed since.
- **The credit is on every card with a map,** in a band at the bottom right. A card can't be clicked, so it starts
  with the line that `ATTRIBUTION.md` gives for media without links: OpenCities, OpenStreetMap's copyright address and
  the ODbL. Then the same sources as the viewer's own credit in the corner, exactly as each wrote its name: the viewer
  leaves out sources in the public domain (`packages/opencities/src/engine/view.ts:263`) and names a source once
  (`cite`, `view.ts:251–253`), and so does the band. A line break in a credit becomes a space. A credit in Greek,
  Cyrillic, Chinese, Japanese, Korean, Hebrew, Arabic, Devanagari or Thai letters gets the Noto font for them,
  already in the repository. The logo card has no map, so no credit.
- **A country in a source's name stays.** The band prints every source exactly as it wrote its name, as the viewer's
  corner does, because the credit is a licence matter, and agency names may stay on share cards. So 12 source names
  that contain a country show on the cards of 32 places, such as "Natural Resources Canada" (10 places), "Historic
  England" (6) and "GSI Japan photos" (4). Each is an agency's or a dataset's own name, not the site naming a country.
- **The band takes at most a third of the card,** the bottom 210 of 630 units, so the headline, the upper two thirds
  of the picture and the contributor's face stay clear. It wraps, breaks a word longer than a line, and shrinks its
  letters for a long credit, down to 7 units (14 pixels at full size). Its height is measured, not guessed: it is
  drawn on its own, and its pixels say how tall it came out. A credit that doesn't fit even at 7 units keeps the
  notice and as much after it as fits, cut at a word, and ends in "…". No place's credit comes near that: the
  longest, Vagamon's 540 letters, fits at the full size.
- **Today's card never gets more fragile than before.** If the place's `place.json` can't be read, isn't JSON or lists
  its sources wrongly, the band names OpenCities and OpenStreetMap alone. If a Noto font can't be read, the band is
  drawn without it, and those letters show as boxes. If the band can't be drawn at all, the card shows no map, as a
  card for code does, rather than a map without its credit (`withCredit` in `postcard.ts`). The card itself is drawn once, as before; only reading a postcard is tried again. The 20-megapixel
  limit on a picture applies to postcards only, so a preview that worked before still works.
- **What the band costs.** Drawn on Linux in this sandbox, eight times each with the GitHub picture left out, a card
  without a postcard took 672 → 733 ms for Honolulu, 713 → 807 ms for Vagamon and 691 → 871 ms for Fengyuan, whose
  Chinese font is large: 9 to 26% more than `main`. A made-up credit eight times longer than any place's, which has
  to be cut, takes about 3 s, because the band is drawn about twelve times to find the last word that fits. Each card is drawn once an
  hour at most.
- Nothing loads the 3D viewer. The card is drawn as before, with `next/og` and `sharp`.
- `/certificates/USER/NUMBER.json` gives the headline, the sentence and what to show, for the taker.

## The pictures

Taken from the live site by `postcard.mjs`, and drawn into cards by this pull request's `certificate()`, in the lab
repository on GitHub's `ubuntu-24.04` runners with software drawing (runs 52423232888 and 52425961117). Run 52430986172
made the same pictures with the versioned files and ran the send job in an environment without a key. The words
are the site's own headline, as no suggested headline is read yet. Each "today" card is today's picture with a
credit band. These cards were drawn before the band took the ODbL notice and every source's full name: the band now
looks as in the five cards after this table.

| Pull request | Today | With a postcard | The postcard |
| --- | --- | --- | --- |
| [#989](https://opencities.dev/contributors/tbrecheisen/989), a 3D model | ![](certificate-pictures/today-989.jpg) | ![](certificate-pictures/card-989.jpg) | ![](certificate-pictures/989.jpg) |
| [#987](https://opencities.dev/contributors/tbrecheisen/987), a new place | ![](certificate-pictures/today-987.jpg) | ![](certificate-pictures/card-987.jpg) | ![](certificate-pictures/987.jpg) |
| [#985](https://opencities.dev/contributors/andyszy/985), a building | ![](certificate-pictures/today-985.jpg) | ![](certificate-pictures/card-985.jpg) | ![](certificate-pictures/985.jpg) |
| [#736](https://opencities.dev/contributors/andyszy/736), 29 places | ![](certificate-pictures/today-736.jpg) | The same: nothing to picture | |

The band at its limits, drawn by `certificate()` on Linux: the longest credit among the places (Vagamon, 540
letters, today's card), a made-up credit of 120 sources and about 5,000 letters on a postcard, which stops at a third
of the card with "…" after the notice, 1,400 letters of the widest kind, credits in Chinese, Japanese, Korean and
Greek, and Fengyuan's card with its Chinese font missing, which still draws, with boxes for those letters.

| Longest place credit | 120 sources, cut | Widest letters | Other scripts | A font missing |
| --- | --- | --- | --- | --- |
| ![](certificate-pictures/band-longest.jpg) | ![](certificate-pictures/band-long.jpg) | ![](certificate-pictures/band-wide.jpg) | ![](certificate-pictures/band-scripts.jpg) | ![](certificate-pictures/band-nofont.jpg) |

The same card for #985, without a postcard, as `main` draws it and as this change does, at full size and at the half
size most sites show; and with the band made to fail, when it shows no map.

| `main`, full size | This change, full size | `main`, half size | This change, half size | Band failed |
| --- | --- | --- | --- | --- |
| ![](certificate-pictures/band-985-main.jpg) | ![](certificate-pictures/band-985.jpg) | ![](certificate-pictures/band-985-main-half.jpg) | ![](certificate-pictures/band-985-half.jpg) | ![](certificate-pictures/band-none.jpg) |

#989 and #987 are what this is for. In #985 Hawaiian Hall is in the picture, but low, with taller neighbors in front
of it: the tour's framing is better than the panel's, and still not as good as a hand-picked view.

## The headline

A separate pull request lets the review suggest a headline, and keeps it only when the code's checks pass:
it starts with the username, is at most 60 characters, names at least one place, building, bridge or model that the
pull request changes (never a business, and the names are checked too), and every other word is from a short fixed
list of verbs, small words and parts of buildings. So it can't name a person, a business or a country. Any error
means no headline, and the review is posted as before. The review keeps it in a hidden line of its own comment. On
41 merged pull requests, 29 suggestions passed, 7 were dropped and 5 were empty. The suggestions in that trial were
made offline with the same instructions, not by the review's own call, which needs its key. Reading it on the
certificate is a later step, and it would also require the headline to name what the postcard shows.

## When it fails

| What goes wrong | What people see |
| --- | --- |
| No postcard yet, an old pull request, or no `POSTCARDS_URL` | Today's card |
| Nothing to picture | Today's card |
| The change isn't live yet | Nothing yet. The hourly run tries again |
| The view never stands still, or is empty | No postcard. The next run tries again |
| R2 doesn't answer, refuses (403) or is slow | Storage is read with Node's own client, outside Next.js's fetch cache, so the time and size limits hold, and up to three redirects are followed, only within the configured address's own origin (scheme, host and port). The page waits at most 1.5 seconds for the `.json`, then names today's card. A postcard's own address asks twice, both within 6 seconds, then fails with an error that isn't kept, so the next visitor asks again. Only a postcard that is gone, or whose words changed, keeps today's card at its address |
| R2 sends something too large or not a postcard | A `.json` over 16 KB or a picture over 3 MB is not read to its end. On the page it counts as no postcard. At a postcard's own address it is an error that isn't kept, like a slow answer, and so is a `.json` that isn't a postcard or names another time than its address, or a picture that can't be read or isn't 1200 x 1260, so today's card is never kept under a postcard's address for these. The page reads only the `.json`, so if storage held a broken picture, the page would name an address that fails until the `.json` is gone; the taker sends a picture only after it reads in full at 1200 x 1260, within the same 3 MB and 16 KB that the site reads (`MOST` in `postcard.ts`, saving the picture softer, at quality 72 or 62, when a busy view needs it), and sends it before the `.json`. A postcard for another place than the certificate's, or whose credit doesn't name OpenStreetMap, counts as none |
| The change was reverted, or what it pictures changed again, before the picture | Today's card: nothing to picture. For a building, bridge or model: its own file, the 3D models that stand for it with their detailed versions in `near/`, at the merge or now, or the place's map. For a new place it is anything in the place's folder |
| An older run is sent again | Its files are stored, but the newer postcard stays the one named |
| The picture can't be read | Today's card |
| The headline changed after the postcard | Today's card, until a new postcard |
| A bad picture | A maintainer deletes `postcards/NUMBER.json` and the files of its version. The page shows today's card within 5 minutes, and a shared card within an hour |

## To switch it on

| Step | Who | Cost |
| --- | --- | --- |
| 1. Merge this pull request | A maintainer | Nothing changes yet, but the credit on cards, which now shows in full, with the ODbL notice |
| 2. Make an R2 bucket for postcards only, give it the public domain `postcards.opencities.dev`, and make a key with "Object Read & Write" on that bucket alone | William, in Cloudflare | Free |
| 3. Make an environment named `postcards` in the repository's settings, allow only `main` to deploy to it, and add the key there as `POSTCARDS_R2_ENDPOINT` (the bucket's S3 address), `POSTCARDS_R2_ACCESS_KEY_ID` and `POSTCARDS_R2_SECRET_ACCESS_KEY` | William | Free |
| 4. Copy `docs/proposals/postcards.yml.txt` to `.github/workflows/postcards.yml` | A maintainer, with William's yes | A minute of Linux each hour and after each deploy, and a Mac only when something is due: about 3 minutes plus 1 for each postcard. Free for a public repository, but the Mac shares the queue with the review pictures |
| 5. Run it once by hand with `numbers: 985` and look at the artifact and at `postcards.opencities.dev/postcards/985.json` | A maintainer | |
| 6. Add `POSTCARDS_URL=https://postcards.opencities.dev/postcards` in Vercel for production | William | It takes effect at the next deploy. No new builds |

Storage: a postcard is about 200 to 400 KB, so 1,000 are under 0.4 GB, within R2's free 10 GB. Serving costs
nothing on R2, and sending is three writes per postcard, within its free million a month. The site asks for a postcard's `.json` at most every 5 minutes for each certificate, and draws a card
at most once an hour, well within R2's free 10 million reads a month. To switch it off, remove `POSTCARDS_URL`.

## What isn't proven

- **A Vercel build.** The page side passes the type check and the tests, and its cards were drawn by the real
  `certificate()` in the lab, but not by a deployed site reading a real `POSTCARDS_URL`.
- **The trigger and the upload.** `deployment_status` from Vercel, and the send to R2 with a real key. The send job
  ran in the lab, in an environment without a key, and left the postcards as an artifact, as it should.
- **The deploy before and after the picture** are compared in the code, but no deploy happened during a run.
- **The Linux job that lists what is due** ran here, not in a workflow.
- **A Mac.** This round's pictures were drawn on Linux, in software, because the lab's Mac queue was full. They
  look right, but the proposal takes them on a Mac.
- **Social previews.** No card was checked with X's or LinkedIn's validators.
- **Framing on a crowded block.** #985 shows that the tour's framing can leave a building behind its neighbors.
- **Many places.** #736 gets no postcard. A picture for a change across many places needs its own design.
- **Other languages.** The certificate's words are in English, as today.
- **The headline on the certificate.** The review's suggestion is kept in its comment, but nothing reads it yet,
  and it was tried only in English.
