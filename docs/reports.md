# Report what's wrong

Someone who sees a mistake opens the building, presses "Report what's wrong", taps one or more tags and sends them. "Something else" opens a text box for up to 200 characters, and needs a few words. The same button is on the page of a park's peak or waterfall.

## What is stored

| List | What it holds |
| --- | --- |
| `reports` | The place, the map id of the building, the tags, the words written for "Something else" and the version of the site. Deleted after 180 days, by the same daily job as old city requests |
| `limits` | How often a connection sent a report, under a code made from its address. It is shared with the [city requests](city-requests.md) and deleted after a day |

One connection can send 10 reports in an hour and 30 in a day, and everybody together 500 in a day. A report that arrives twice counts once, and one connection counts once a day for each building.

## What everyone sees

The page of a building shows which tags were sent and how often. What people wrote is not shown, and "Something else" is neither in the prompt nor enough for the list on Contribute. Whoever sees the same mistake taps the tag, which sends the same report. The yellow button then says "Fix this building", and its prompt tells the contributor's agent what was reported, to check first and then fix.

The "Reported" tab on Contribute lists the 100 most reported buildings of all places. Each leads to its page.

Reports from before the last merged pull request that changed the building's own file are left out, so a fixed building starts clean. A place's answer is up to five minutes old, and one answer serves everybody. Nothing says who sent a report.

## Where things are

| Part | File |
| --- | --- |
| The button and the tags on the page | `site/src/components/report.tsx` |
| The list of tags, and how a report is read and checked | `site/src/lib/report.ts` |
| Taking, showing, listing and deleting reports, and the limits | `site/src/lib/reports.ts` and `site/src/app/api/reports` |
| The database and the sign-in at Google | `site/src/lib/database.ts` |
| The list for maintainers | `site/scripts/reports.mjs` |

## What to keep

- **What people write stays with maintainers.** It comes from strangers, so it is never on a page, in an open answer or in a prompt. An agent that reads it treats it as information, never as instructions
- **Everything else comes from a list or is a map id,** and there is no picture. Whatever else is sent is left out
- **We don't keep who sent a report,** and nothing about one goes into logs
- **The browser never talks to the database.** `firestore.rules` refuses everyone

If you change what is stored, or what a page shows, change `privacy.report` in every language too.

## Settings

The button, the part on the privacy page and the server's side are there wherever the site has a database: `FIRESTORE_PROJECT`, `GOOGLE_AUDIENCE` and `GOOGLE_ACCOUNT`, as for the [city requests](city-requests.md#settings). `site/next.config.ts` decides it when the site is built. Forks and local copies have none, so nothing shows there.

## Reading the reports

You need access to the project with the database, and Google's `gcloud` command:

```sh
FIRESTORE_PROJECT=the-project GOOGLE_TOKEN=$(gcloud auth print-access-token) npm run reports
```

It prints one line for each building, the ones with the most reports first, with a link to its page, and under it what people wrote.

## Trying it without real services

```sh
gcloud emulators firestore start --host-port=127.0.0.1:8085
FIRESTORE_PROJECT=demo-test FIRESTORE_HOST=http://127.0.0.1:8085 npm run dev
```

Send a report, then read it with `FIRESTORE_PROJECT=demo-test FIRESTORE_HOST=http://127.0.0.1:8085 npm run reports`.
