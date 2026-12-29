# A lane for places: a trial

`site/scripts/place-lane.mjs` says, for a pull request that adds a place or changes one place, whether it matches a set of trial rules for merging without a person, and every reason it doesn't. It is a trial. It merges nothing, clears nothing, sets no status or label and writes no comment. `.github/workflows/place-lane.yml` runs it every six hours on main's own code and writes only its job summary. It fetches a pull request's files as data and reads them with git, never checking them out or running them, with no secrets and only read permission, as `claude-review.yml` does.

```sh
node site/scripts/place-lane.mjs 1048 1052   # these pull requests, as they are now
node site/scripts/place-lane.mjs --open      # every open one
node site/scripts/place-lane.mjs --history 1048 --json   # for the backtest: the first version that matched the rules, and what happened after it
```

## The rules it applies

Each comes from AGENTS.md, BUILDING.md or docs/reviewing.md. "Exact" means a machine decides it the same way every time from what GitHub records and its runners measure, not from timings or judgement. "Partly" means the rule is a heuristic: it catches what it looks for, and a person still has to read for the rest.

| Rule | How | Exact |
| --- | --- | --- |
| Only files of one place, plus a new `builder/cities/<country>-<place>.mjs` and new `site/scripts/art/<place>*.mjs` | The changed files | Yes |
| Nothing outside the place is modified, and nothing in a live place is deleted | The changed files | Yes |
| A new builder file's `box` holds its place and touches no other city's box | The box, read as text with a pattern, and only the place's center tested against it | Partly |
| Every file in the place is one that `npm run check` reads | A list taken from `checkPlace` | Yes |
| The checks "places", "tests" and "build" passed on that exact commit, from `check.yml`, and none failed | GitHub's checks. For open pull requests it also asks `ownRuns` and `ownReview` from `auto-merge.mjs` whether those runs and Claude's answer were for this very pull request | Yes for open ones. In the backtest the checks are read per commit, so a run for another pull request with the same commit would count |
| `npm run check` for the place, including the 10 MB and graphics memory limits, landmarks, sources and the shared map, and `npm run neighbors` | Inside "places" | Yes |
| Other places' `npm run check` results are unchanged | Follows from the rules above for most checks. Some checks compare places with each other, such as their addresses and shared styles, and "places" checks only the changed ones. It sends a change of a live place's style to a person, and leaves the rest to the checks on main | Partly |
| Main's rules didn't change since the pull request branched: no file that `npm run check` or `npm run neighbors` imports, nor `check.yml`, the package files, the JSON beside the code or `examples/links.json` | The import closure and that list, read with git | Yes, for what it lists |
| Claude's review is green, not "unsure" and not missing | The `claude-review` status and its words | Yes, for the status. What Claude reads for is judgement |
| Not a draft, no `hold`, GitHub says it joins main cleanly (not just that it doesn't conflict), meant for main, and no review asks for changes | GitHub | Yes for open ones. The backtest can't see past drafts, labels or reviews, so it skips these |
| `maintainers` of a new place is its author, and `by` in each building, bridge, business and model too | The changed files | Partly: a `by` that is left out isn't asked for |
| `place.json` lists five landmarks | The file | Yes. Whether each opens is not |
| No phone number or email in a name or address, nothing that says it is a private home | The changed JSON's text | Partly: it finds what is written, not which buildings are homes or whose names are private |
| No link to Google, Apple, Bing, Yelp or Tripadvisor outside the files made by commands | The files' text | Partly: a shape traced by eye leaves no link |
| No country's name as the place's own translation | `names` in place.json | Partly: for the countries it can name |
| Own code, a builder file or drawing script | Always sends it to a person | - |

`Sizes` only informs and never fails, so the lane doesn't count on it.

**What a machine can't decide today**, so a person still has to, listed as `CANT` in the script:

- how the place looks: floating, sunk or misplaced buildings, blocks across roads or in water, trains or roads through buildings, wrong colours, gaps at a border
- whether the sources are right, and whether a height matches its source
- whether the opening view and the walk start show the best-known landmark
- whether the five landmarks are the ones visitors know best, and whether each page opens and names the right building
- whether a detailed model is drawn from an open source and shows nothing invented, such as people or logos
- speed in a browser: timings differ from run to run, so no limit on them can be exact
- whether a name on a building or in shop data is a private person's
- whether a recent building or statue is protected by copyright where the place is, so it must stay plain
- whether a name or a Wikidata number is the right one, and not a neighbouring place's

## The backtest

It ran over the 160 newest merged pull requests that added a place, merged from 25 to 28 December 2026. For each one, every version that had checks was judged against main as it was just before the pull request merged, and the first version that matched the rules was kept. Then a model read the reviews, comments and later commits of each pull request that matched, and said whether a change was asked for, or made, after that version. A person can check each of these: the numbers are listed below.

It can't see a pull request's past drafts, labels or review states, so those rules are left out of the backtest, and checks are read per commit. The sample is the newest merged places, not every one. For each, it reports what people asked or changed after the first version that matched with all three waived.

The live lane has its own limits. A file it can't read, or labels and reviews too many to read, take a pull request out of the lane. It counts main as stale only when main's rules or code changed. If a neighbouring map changed on main after the checks ran, `npm run neighbors` isn't run again until the place's checks are.

| What it ignores | Matched | Of those, a change was still asked for |
| --- | --- | --- |
| Nothing: the lane as written | **0** | 0 |
| Stale rules (a merge train reruns the checks on newest main) | 1 | 0 |
| Claude's review missing or unsure | 1 | 0 |
| The place's own code | 1 | 1 |
| Claude, and stale rules | 8 | 1, and 2 minor |
| Own code, and stale rules | 5 | 2, and 1 minor |
| Claude, and own code | 9 | 2 |
| All three | 55 | **18**, and 5 minor |

The `claude-review` status exists only since 27 December, so most of these pull requests never had one: a missing status alone sends 142 of the 160 last versions to a person. So the rows with Claude's review waived are the only ones with a sample of any size, and the rows between 1 and 9 are too small to give a rate. The other common reasons on the last version: main's rules changed since it branched (130), the place's own code (126), files outside the place (91), checks missing or failed (64), and private data (16).

**What was caught after a version that matched the loosest lane**, none of which a rule here catches. The 18: 1048, 934, 932, 791, 789, 787, 621, 511, 319, 298, 294, 290, 280, 269, 231, 229, 140, 135.

- **Copyright:** recent temples, halls and statues, in nine Thai places, that had to be made plain or taken out
- **Privacy:** a home's name with its address; names of people in shop data (three pull requests). Four more, 435, 431, 413 and 198, only had addresses of possible homes taken out. docs/reviewing.md now says an address without a person's name is fine, so they aren't counted
- **How it looks:** a stadium roof floating over its stands; hills cut flat at 50 m across two maps
- **Facts:** the neighbouring city's Wikidata number; a height that didn't match its source
- **The view:** an opening view inside a building
- **Sources:** detail traced from photos without a license; a license link that didn't show the license; a missing credit for a laser scan

Earlier reviews caught other faults of the same kinds: metro trains through solid stone, invented people drawn into a model, a private phone number in shop data, and a country's name used as a translation. The lane catches an email address anywhere, a phone number typed into a name or address, and the country's name. It doesn't catch the trains or the people.

**Open pull requests**, on 29 December: 60 open, 38 about one place, none matching the rules, and none that couldn't be read. The most common reasons are `claude-review` unsure (17), main's rules changed since it branched, changes outside the place, the place's own code, and conflicts with main.

## What this suggests

- Most new places use their own drawing scripts or builder code, and a person has to read code. A lane that excludes code reaches few places.
- With Claude's review, stale rules and own code all waived, 18 of 55 places that matched (about one in three) still needed a change for copyright, privacy, looks, credit or facts. That says what the exact rules alone miss. It doesn't say how a lane with Claude's review would do: the `claude-review` status has existed for two days, so its rate of misses on places isn't known yet.
- Two of the misses could become exact rules: a Wikidata number whose label doesn't match the name, and a license link that the checks open. The rest need a person, or a judge that looks at pictures.

Possible wording for docs/reviewing.md, if the trial is kept: "A pull request that only adds a place, with no code of its own, passes every check on newest main, and has a green review from Claude, is listed as *matching the place lane* in the trial's summary. A person still merges it, after looking at its pictures and taking the tour."
