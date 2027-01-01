# Reviewing a new place

For maintainers and their AI agents. The daily work comes first, and what runs by itself is at the end. The rules for a place itself are in [AGENTS.md](../AGENTS.md#the-rules-for-every-new-place).

**Good enough is good enough.** Merge good work quickly and let the next person improve it.

| Always stop for | Never hold a merge for |
| --- | --- |
| Code that is unsafe, or that you haven't read | A height that is somewhat off, or sources that disagree a little |
| Names, addresses or phone numbers of private people | A name that is slightly wrong, or missing in some languages |
| Anything copied or traced from Google, Apple, Bing, Yelp or Tripadvisor, or without an open license | A source that could be better, such as Wikipedia |
| A failed check, or a shared change over the speed limits | A plain shape, an estimated color, a wrong Wikidata number, or a place that opens slowly |
| Anything that breaks other places or the whole site | Something broken only on that place's own page, such as a tower in the air or a false hill. It can be fixed after the merge |

Don't go looking for anything on the right side. If you notice something, mention it in the thank-you as an idea.

- **Never ask a contributor for a change, in any pull request.** Either fix it, test it and merge it yourself, or reject it clearly. That holds for cities, buildings and changes to the whole site, and for speed tests and small privacy issues too. See [Fix it and merge it](#fix-it-and-merge-it).
- **Every pull request follows the newest rules.** Bring good work up to date with `main` yourself, and tell the contributor what you changed.

## Three kinds of pull request

Decide which kind it is before you start. When in doubt, take the slower kind.

| Kind | What it changes | How it is reviewed |
| --- | --- | --- |
| **A building** | One building, landmark model or business in a place that is already live, with no effect on anything else | Most [merge by themselves](#small-changes-merge-by-themselves). The others get [a short review](#the-fast-lane-for-buildings) |
| **A city** | A new place, or a large change to a live one that doesn't merge by itself | A person gives it [the review of a city](#the-review-of-a-city) |
| **The whole site** | Code, or anything else that other places can feel | A person gives it [the full review](#the-full-review), on your own computer, never in a cloud session |

**For a city or a building, nothing runs on your computer,** and a cloud session can review it.

### The review of a city

GitHub's checks have to pass, and [Claude's review](#what-claude-reads) too where Claude reads it, unless it leaves it to a person. A person decides about every new place.

| What it changes | What you do |
| --- | --- |
| Only files in `places/` | Decide from its card on `/dev/approvals-queue` |
| Also its own file for the builder, that file's data, its test or its drawing scripts | Read that code before you approve it, because Claude doesn't. `npm run review -- 31 --train` shows it to you and runs none of it |
| Also [shared code for building maps](#shared-code) | Read every line of it, and clear it with the city when it meets the conditions there |
| Also anything else that other places use, such as the engine | That part gets the full review of a change to the whole site |

- **Always look at** privacy, licenses and copyright, and once at the pictures in the description.
- **Leave out** the tour, a walk, pictures of your own, checks on your own computer, comparing heights and sources, and a look at the live page.
- **A mistake on the city's own page never holds it,** as long as other places stay the same. Fix it after the merge.

### The fast lane for buildings

This is for a building that Claude isn't sure about, one with a detailed 3D model, or one that a person has started on. The checks have to pass as for a city.

- [ ] Read the description, and the names, notes and sources
- [ ] Look once at the pictures in the description, if it has any
- [ ] Approve it on `/dev/approvals-queue`, or [clear it for a train](#clear-one-for-a-train)

Leave out the same things as for a city. A shape that looks odd is no reason to wait.

**One landmark's 3D model counts as a building** when the pull request changes only that landmark: its files in `models/` and `near/`, its own lines in `scene.json`, `facts.json` and `place.json`, and its license notice in `SOURCES.md`. `node site/scripts/scene-check.mjs 31` shows whether only that landmark's blocks left the map.

## Fix it and merge it

For every pull request, by reviewers who may merge it under [Who can merge](#who-can-merge). **A review ends in only two ways:**

1. **We fix it, test it and merge it ourselves.**
2. **A clear rejection,** when it can't be fixed. Say no and why in one friendly comment.

Never ask the contributor to change, split, test or look up anything, never use "Request changes" for it, and never wait for their answer. Only an author who asked us to wait is left alone.

**When you aren't sure, take the doubtful part out and merge the rest.** Anyone can add it back later, with a source.

| What you find | What you do |
| --- | --- |
| A name, phone number or email address that is private, or that may be | Take it out, as in [Fix a small privacy issue](#fix-a-small-privacy-issue) |
| A building or monument that may still be protected | Give it a simple shape, or take the model out so that its plain block stays. Leave a statue or an artwork out |
| A logo, or one model, picture or list without an open license | Take it out, with its credit |
| A landmark that is under the ground, can't be clicked or is in another town | Correct its height, or choose another well-known one that is on the map |
| A wrong number, name or link, such as the population of the whole district | Correct it from an open source. If you find none, take it out where the checks allow that |

**Reject it only for one of these:**

- most of it is copied or traced from a closed map such as Google, or its main data has no open license
- its code is unsafe
- it isn't real. Anybody can build any real place, and improve any place that is already on the map (William, January 1, 2027). If a new folder is a second copy of a place that is there, move its work into the existing one yourself
- it is broken so badly that it has to be built again
- it is a change to the whole site that we decided against, such as a feature that we don't want

When the contributor doesn't allow maintainers to edit the branch, open a pull request of ours with their commits, so they stay the author, and link it in theirs.

**How to fix it**

1. **See whether the contributor has already fixed it,** and start from the newest version.
2. **Change only what is needed.** Take a part out rather than make a new one.
3. **Look at the older commits of the branch too.** If one holds something that may not be in the project, such as private details or something without an open license, [replace the branch](#when-you-replace-the-branch). Otherwise add an ordinary commit.
4. **Push to the contributor's branch.** The new version needs its own checks, and Claude's review where Claude reads it. Then clear it.
5. **Never merge over a failed check or another maintainer's open "changes requested".** When you did what they asked for, show it to them, or to somebody with "Everything", to settle it.

**A reviewer writes only these comments:**

- a clear rejection, with everything that is wrong in one comment
- the note about a replaced branch
- the thank-you with the certificate, which also says what you changed and why, and how they can add it back
- a short reason where this page asks for one, such as for a license decision, or before you clear one that Claude wasn't sure about

**After every merge, of any kind,** check that the contributor is on https://opencities.dev/contributors, usually within an hour, and that the thank-you is posted.

### Fix a small privacy issue

Take it out yourself and merge the rest. When in doubt, take it out too: the building stays on the map.

- **The name of who lives in a home:** follow "Keep private homes out" in [AGENTS.md](../AGENTS.md#keep-private-homes-out), its map id under `private` included. You don't have to search for such names, because authors read the new ones and Claude can't tell them from a shop's. But act on one that you notice.
- **A phone number or an email address:** take out only that, and keep the rest of the address.
- **Never write the name, number or address** in a commit message or a comment. Use the map id.

### When you replace the branch

1. **Leave it alone while the contributor is still working on it,** such as when they pushed or wrote today that more is coming.
2. **Make it one new commit on the newest `main`, with the contributor as its author.** Only your fix and what is new on `main` may differ from before. Keep the old commit on your own computer until the merge, and push with `--force-with-lease`, never with `--force`.
3. **Keep their own pull request open.** Never close it and open one of yours instead while you may edit theirs, because their certificate and credit come from the merged pull request.
4. **Post this note once,** after the push and before you clear it. Name only the kind of detail, never the detail itself:

> Hi @USERNAME, PLACE is nearly ready to merge. An older version on this branch still held KIND OF DETAIL, so we replaced the branch with one clean version. You're still the author, and this is still your pull request, so you'll get your certificate once it's merged and live. There's nothing you need to do. Please don't push your old copy. If you'd like to change more, start from the new version here.

## Who can merge

| Who | What they merge |
| --- | --- |
| **Ben** (`Grimnoth`), **Boxuan** (`zhou-boxuan`), **Rafael** (`kovashikawa`), **AnushkCoder** (`AnushkCoder`), **derlewis** (`derlewis`), **smukh0** (`smukh0`) and **MrBigleg** (`MrBigleg`) | Cities and parks, buildings that can't merge by themselves, and the shared code for building maps that comes with them |
| **Andy** (`andyszy`) | Everything, without asking William: their own pull requests, everybody else's, and changes to how the whole app looks. Andy decides everything that William does, and his yes counts the same, also where this page says to ask William (William, December 27, 2026). He reviews the app-level pull requests about how the map itself looks and feels, such as light, water, trees, facades and ground. Those with new buttons or features go to William's sessions. The checks and every speed limit stay |
| **Sze** (`szewong`) | Everything, with the same rights as Andy: Sze's own pull requests, everybody else's, and changes to the whole site. Sze's yes counts the same as Andy's and William's, also where a page here names only those two (William, December 29, 2026). Sze also looks after Vercel, which builds the site. The checks and every speed limit stay |
| **William** (`william-wei-zhu`) | Everything. Obvious screen changes and new gear go to him, Andy or Sze, and so do close calls that the six principles don't settle. Only he, Andy and Sze decide about secrets, costs and who may merge |

GitHub lets everyone in this table push to `main`, so keeping to it is up to us. Scripts read the table and know people only by their username. So keep its form, with the first words of each row, and change it on the day somebody renames their account or leaves.

**What you may land**

- **Land it yourself when your row allows it,** and don't ask for a second yes. Hand one over only for what your row leaves out, and say which file or question that is. If it is only a drawing script that doesn't start with the place's name, rename it yourself.
- **Never merge your own.** Ask one of the others. Only Andy, Sze and William may.
- **Decide about [licenses and privacy](#licenses-and-privacy) too** in what your row lets you merge.
- **Read every line of code before you run it on your computer or merge it yourself,** because the build of `main` can read the site's secrets. A Go on the [review queue](decision-cards.md#submit-on-the-page) doesn't ask whether you did, and Claude doesn't read a city's own code or shared code, so read it first.
- **If a merge breaks something,** revert it on `main`.

**Whose turn it is**

- **Claim it first.** Assign it to yourself before you start, and skip one that is assigned to somebody else. Leave those that merge by themselves unassigned.
- **A city or a building doesn't have to wait for that person.** Anybody whose row allows it may approve it on `/dev/approvals-queue`. An app-level one stays with whom it is assigned to.
- **To keep one,** start a comment on it with "keeping this". While it is assigned to you, nobody else can approve it on the page then. Before you merge one, check that it is still yours and not approved by somebody else.
- **First-time contributors go first,** where you can: those with nothing merged yet. This changes only the order.

**How many**

- **There is no limit for cities and buildings. Review at most 2 app-level changes a day from one contributor,** counting what all of us reviewed, merged or not. App-level means the engine, the site or other code that every city uses, also when it comes with a city, except shared code for building maps.
  - Their other ones stay unassigned until the next day. If nothing else is left for you, take one of these, from a first-time contributor first. A clear go is merged right away all the same.
  - It doesn't count for Andy or Sze, and William's own sessions may review over it.
  - To count, add the ones that we sent back to what this lists: `gh pr list -R william-wei-zhu/opencities --state merged --author USERNAME --search "merged:>=$(date +%Y-%m-%dT00:00:00%z)"`
- **Nobody holds a big pile.** William's orchestrator moves work about once an hour. You hold about a sixth of what you merged in the last 24 hours, from 2 to 8, without those that wait for their contributor. The rest waits unassigned.
  - After 4 hours without a sign from you on GitHub you get nothing new until you are back. What you haven't started may move to somebody else then, or when you hold too many. A comment or a commit from you shows that you started.
  - What you started stays yours, unless the contributor has waited 24 hours for your answer.

**When it goes live.** While the repository variable `SLIM_RELEASE` is `on`, everything on `main` waits for the next [release](#the-release-branch), and Vercel can take 25 minutes more after a change to shared code. For a merged fix that can't wait, use the `publish-now` skill. Never push to `slim` by hand.

## What you can decide yourself

**If a rule on this page or one of [the six principles](#our-six-principles) answers your question, go ahead without asking.**

- **A clear go is merged, without asking anyone,** also when it changes the whole site. It is clear when its full review passes, other cities stay within every speed limit, nothing on the live site looks or works worse, and reverting one merge undoes it.
- **On a close call,** such as when one of these is missing or two reviewers disagree, decide by the six principles, go with your own recommendation, and tell William afterwards.
- **Ask William only** when that doesn't settle it, for a no go that neither you nor the contributor can fix, and for the next two points.
- **Always ask about** a new dependency, a cost or a large download, secrets, and taking away something people use.
- **Flag for him too, even when every test passes:** an obvious change to what people see on the screen in the whole app, such as a new button or panel, and new gear, such as a vehicle or something to carry or wear.

Andy's and Sze's yes counts the same as William's. Give them, in one place and in plain words: what it is and what changes for live cities, the pros and cons, and your recommendation with the principles you tried. Go on with everything that doesn't depend on the answer.

### Shared code

**Shared code for building maps** turns open map data into places: `packages/opencities/src/builder/`, `src/plants/`, `bin/opencities.mjs`, the tests in `packages/opencities/tests/`, and `BUILDING.md`. Merge it with the city that brings it, without waiting for William, Andy or Sze, when all three are true:

- every live city stays the same until it is built again
- you read every changed line
- a test covers it. A style or an option that only the new city uses needs none

If a test is missing or something small is wrong, fix it yourself. Name the shared change in the thank-you. The viewer in `src/engine/`, the site, the checks and the rules still need somebody with "Everything".

- **A small change that live cities feel now** can go with the city too, when the full review passes, you compared at least one other live city before and after, nothing there is worse, and it stays within every speed limit. Say so in the thank-you.
- **Other shared code is easiest as a small pull request of its own,** with its test, before the city. Never send a city back only for this. That part goes to William's sessions and doesn't count toward the 2 a day.
- **When a city brings more than about 200 new lines** in `packages/opencities/src/engine/`, ask for the city first and the engine part in a second pull request.
- **When two pull requests do the same thing,** keep the one that is faster and works for more cities, and tell both contributors why.

### Licenses and privacy

- **Decide these yourself.** Say in a comment what you decided and why, before you clear or merge it. If you aren't sure, ask another reviewer.
- **Never allowed:** anything from Google, Apple or another closed map, a license that forbids commercial use or changes, and private names, phone numbers or email addresses.
- **CC BY is fine** in any version, for photos, data and 3D models. The credit names the maker, links the license and says what was changed.
- **Photos under CC BY-SA are fine to look at and measure from,** and the model may be MIT, as long as no photo or texture is in it. Data or a 3D model that is itself under CC BY-SA needs a reviewer's decision, because what is made from it has to keep that license.
- **For the whole site, William, Andy and Sze decide,** such as what it stores or sends about visitors, or the project's own licenses.

### Copyright and names

- **When there is a real copyright doubt about a model, it gets a simple shape.** This goes for a recent building and for a monument that may still be protected. If even that would copy a statue or artwork, leave it out. `BUILDING.md` says what we found for each country.
- **A detailed model that is already on the map isn't permission** to add more detail to it, or to make another one like it.
- **A working ship in the UK may have a detailed model,** also when its designer died less than 70 years ago. We checked only UK law.
- **The outside of a place of worship goes ahead like any other building,** also while it is in use, and nobody there has to be asked. If somebody there objects later, it becomes a plain block.
- **No business names or logos on buildings,** except where the signs themselves are the landmark, as "No ads or logos" in [STYLE.md](../STYLE.md) says.

## The full review

This is for a change to the whole site, and for the part of a city that other places feel.

1. **Pick one.** First-time contributors first, then [Claude's order](#the-order-of-app-level-pull-requests), then the oldest: `gh pr list --state open --json number,title,createdAt --jq 'sort_by(.createdAt)'`
2. **Read before you run.** Read the description, and every change outside `places/`. See what changed in the rules since the branch started: `git fetch upstream main && git diff $(git merge-base upstream/main <branch>) upstream/main -- AGENTS.md BUILDING.md`
3. **Run `npm run review -- 31`.** It merges the newest `main` in a worktree of its own, runs every check, measures the speed if something shared changes, takes a picture of each landmark, flies the tour, and writes one report in `.cache/review/31/`. It never pushes, merges or comments. If the pull request changes something that can run, it stops first and lists the files. Read them, then run it again with the `--read` it prints.
4. **Read the report.** It starts with what needs a person: changes that other places can feel, phone numbers and email addresses in the map data, and all pictures on one sheet, `sheet.jpg`. Follow every function that a changed call reaches, because no check builds the other cities again. Fix what `npm run check` refuses. Its warnings and ideas can wait.
5. **Go through [the six principles](#our-six-principles)** for what the command can't judge.
6. **[Land it](#finish-with-one-command).** Push your fixes to the contributor's branch, so the pull request stays theirs.
7. **Finish** as "After a merge" in [AGENTS.md](../AGENTS.md) says. Thank them as soon as the live page and their certificate work, and look at the checks on `main` last.

`upstream` is the main repository. If `git remote -v` doesn't show it, add it: `git remote add upstream https://github.com/william-wei-zhu/opencities.git`. If you merge `main` by hand, use a separate worktree, keep both sides' intent in a conflict, and run `npm ci` there instead of linking another folder's `node_modules`.

**Do each thing once,** but never skip reading code before it runs, the automatic checks, and one look at the pictures.

- Look at a single picture only when something on the sheet looks odd. Open Chrome only if the tour fails, or the change touches the tour or the viewer.
- In a place that is already live, look only at what changed. Open another city only when the contributor's before and after pictures are missing or look wrong.
- Skip the checks before the push if they passed on a `main` from the last hour and the newest `main` merges without conflicts.
- Don't write extra tests for what the pull request's own cover. If something odd happens, try it once more first.

**Keep what the contributor chose.** Simple shapes are fine, so don't model a landmark yourself or add optional extras. Suggest them as the next pull request.

**Compare the map with main:** `node site/scripts/scene-check.mjs 31` lists buildings that are gone, drawn twice, in the air, in the ground, in water or on a road, and landmarks, models, bridges and tracks that look wrong. It runs nothing from the pull request. Look at each finding on the map before you act on it. It can't see how a place looks, a floor less than 1 m off the ground, or the models in `near/`. For a merged one, add `--main` with the commit before the merge.

## Our six principles

They are, in this order: openness, working and breaking nothing, speed, staying true to the real place, simplicity and delight. When two pull against each other, the earlier one wins. [CONTRIBUTING.md](../CONTRIBUTING.md#our-six-principles) explains them. The checks:

- [ ] **Openness:** it follows "Licenses and privacy" and "Copyright and names" above, and every source has its credit
- [ ] No home shows the name of who lives there. An address without a name is fine when it comes from open data, homes included, and never a reason to hold or change a place
- [ ] The contributor's GitHub username is in `by`, and in `maintainers` for a new place. For a 3D model imported from another project, `by` is the owner of the repository in `source`
- [ ] The site [never shows a country](../AGENTS.md#name-places-without-a-country). A place that is [part of a city](../AGENTS.md#is-it-part-of-a-city) says so in `within`, and stands alone if that stays unclear
- [ ] **It works:** you read every changed line of code before it ran, scripts too
- [ ] `npm run check`, `npm run neighbors`, `npm test` and `npm run typecheck -w site` pass, and so do GitHub's checks. For someone's first pull request those wait for an approval: read the change, then approve the run. A failed Vercel check on a fork says nothing. There are no previews, so use `npm run dev` to see a change
- [ ] The tour works up to the badge
- [ ] A shared change leaves the other cities unchanged and a test covers it, or it meets the conditions under [Shared code](#shared-code)
- [ ] **True:** each landmark's picture shows the right building, and nothing is plainly broken
- [ ] Each height sounds plausible and has a source. Open one only when a number looks plainly wrong, such as a church as tall as a skyscraper
- [ ] No facts are filled in ahead of time, as "What a building's page says" in [AGENTS.md](../AGENTS.md) explains. `npm run check` finds them
- [ ] **Simplicity:** the change doesn't overwhelm the screen
- [ ] **Delight:** the opening view shows the best-known landmark, the skyline looks right, and the landmarks of its tour look good, with the most famous first, spread over the map. Suggest what would add more, but don't hold the merge for it

### 3. Speed

The [speed numbers](../README.md#keep-every-place-fast) are goals for a city or a building, and limits for a change to something shared, which stays within every one or gets lighter first.

**A city or a building that changes nothing shared needs no speed test,** however big it is. Never ask for numbers, and never hold it because one is missing or over a goal. The check `places` fails only a place that takes more than 250 MB of graphics memory. A download over 10 MB is a warning.

**For shared code, GitHub's "Speed test needed?" decides** whether to time the opening and in which places. With "No speed test needed", skip both tests below. Neither is the author's job, and don't ask them for a table.

- **Decide by hand** when a place couldn't be counted or the check failed: a change to the drawing code or to what every place is made of needs the tests. `site/scripts/speed-plan.mjs` has the rules.
- **A change to the check can't clear itself.** Decide by hand too when it changes `.github/workflows/frames.yml`, `packages/opencities/src/changed.mjs`, `packages/opencities/src/builder/languages.mjs` or any of these in `site/scripts/`: `frames-bundle.mjs`, `speed-plan.mjs`, `prepare-both.sh`, `lean.mjs`, `check-neighbors.mjs`, `frames.mjs`, `frame-stats.mjs`, `frame-sandbox.mjs` or `new-shaders.mjs`.
- **Run tests on the project's Mac mini,** never on your own computer. What `npm run review` measures there doesn't decide. Anyone may time an opening to investigate, and says why in the pull request.

**Test 1, the comparison with `main`,** runs on the mini by itself and leaves its times in a comment, usually within an hour or two, in the order that [workers.md](workers.md#what-to-do-next) gives. It doesn't check the limits, and the times are advice.

- After a push during the test, the newest version gets its own, and only that counts.
- **For a pull request from a fork,** read the change first, then add the label `speed-test`. It counts only for that version: after a new push, read again, remove the label and add it again.
- If no comment comes, run it by hand there. When the check says "on foot" or "after dark", also run `node site/scripts/frames.mjs` with `WALK=1` or `NIGHT=1`.

**Test 2, the [limits](../BUILDING.md#speed),** is queued on the mini by a maintainer's agent, until the comparison checks them too.

1. In one session, take `main` first and then the change. After switching versions in a folder, run `npm run prepare-data -w site`, or both runs measure the same code.
2. For each, run `npm run speed -- PLACES` for a normal visit and `FIRST=1 npm run speed -- PLACES` for a first visit, with the places that the check named. Run each once, and report one over a limit instead of measuring again.
3. Compare first visit with first visit, and normal with normal. On a first visit only the longest freeze counts, which stays under 200 ms there too.

Portsmouth is over that today. Until it is fixed, a change must not make its first visit worse. Then the limit counts there too, and this line goes.

## The inside of a building

An inside gets a full review of its own under the six principles, not the fast lane. `npm run review -- 31` lists the `.glb` model as a file that can run. Read the rest and go on with `--read`.

- [ ] It follows every rule under "Which buildings" in [docs/interiors.md](interiors.md#which-buildings). If one fails, don't merge
- [ ] You opened the `public` page. It says that anyone may visit this room, and it is the building's own page or an official one
- [ ] Every source may be used and has its credit in `SOURCES.md`, and the model has an open `license`. Plans marked private or confidential are never used
- [ ] `npm run check` passes: 2 MB, 60,000 triangles, 4 lights at one time of day and no pictures. Never raise a limit to let one in. Insides alone need no speed test
- [ ] You walked in, on a computer, and on a phone if you can. **Go inside** shows on every side, the room appears within a few seconds, and walking stays smooth
- [ ] Walls and columns stop people, all three views work, day and night, and **Go outside** brings them back to where they went in
- [ ] It looks like the real room, with nothing plainly wrong

**Ask William** when the building's ownership, history or use is disputed or politically sensitive, or when a place of worship or memorial may not welcome this.

## Finish with one command

**Tell your agent `/land 31`.** It checks that you may merge this one and that everything on this page passed for its newest commit. Then it [clears it for a train](#clear-one-for-a-train) and does the steps after the merge. Cities and buildings always go by train.

While trains don't land, or when one can't take it, `npm run finish -- 31` merges one by hand after a full review. It takes in the newest `main`, checks again if anything changed, merges with `--no-ff` and pushes. Then it checks the live page and the certificate, thanks the contributor and cleans up.

- **Put your fixes in commits in the worktree first.** They go in with the merge.
- **If it stops,** solve what it says and run it again. It goes on from where it was. If the change isn't live yet, wait for about 20 minutes or for the next release.
- **It asks for a new review** when `main` changed code that you read, or a later commit changes a file that can run.
- **Your own words for the thank-you** go in `--thanks FILE`.

**A second review by a model from another family is optional.** If there is one, answer what it found.

**Review several places from one contributor together,** as many as you can read carefully. A change to a function that other places use goes alone.

### Clear one for a train

Choose Go on `/dev/approvals-queue` and press Submit, or use two commands. Neither runs any of the pull request's code.

1. **`npm run review -- 31 --train`** shows the pull request's commit joined with `main`. Where it changes code, it stops until you read the files and add the `--read COMMIT:MAIN` it prints. If a branch is from before the file for each city, its contributor first runs `npm run split`.
2. **`npm run finish -- 31 --train --at COMMIT`** marks that whole commit, all 40 characters, with the status `train`. It waits until places, tests and build each ran and passed. A skipped one doesn't count.

`npm run finish -- 31 --not` takes it back until the train lands it. After it landed, run `npm run finish -- 31` for the rest.

**Who may clear what.** Every train reads the table again on the `main` that it lands on.

- **A row that starts with "Everything"** clears every pull request, also their own.
- **A row that starts with "Cities and parks"** clears only changes to places, and with a place that they change:
  - its own file in `packages/opencities/src/builder/cities/`, and that file's data in `cities/data/`
  - the drawing scripts in `site/scripts/art/` that start with its name
  - its own test in `packages/opencities/tests/`, with its whole name, such as `lyon.test.mjs` or `fr-lyon.test.mjs`. A script or test whose name fits another place just as well doesn't count
  - the [shared code for building maps](#shared-code), but never that code alone
- **Any other row** clears nothing.

**An agent that clears under a standing yes** first comments whose yes it was, the whole commit, and how each condition holds, as the [`land` skill](../.agents/skills/land/SKILL.md) says. Decisions copied from the page go through [`npm run decided`](decision-cards.md#land-what-got-a-go).

**Look again, and clear it again, when:**

- it has a new commit. So push your fixes first, because a train doesn't see your worktree
- a maintainer commented or anyone else wrote a review after the clearing, or changed what they wrote before
- somebody took it off, which any other `train` status does
- `main`, or an earlier one in the same train, changed one of its files since you read it. Read it again, unless `main` now holds the very same file or both edits join cleanly in different parts of it. If two such edits contradict each other, mend that. Files that decide what lands, as `decides` in `site/scripts/kinds.mjs` lists them, are always read again

**What still stops it:** a draft, `hold`, a maintainer who asks for changes, a failed check, a conflict that the train can't solve, or another open pull request with the same newest commit. Only the limits for small changes don't count, because you looked at the files.

**Claude has to be done with that commit,** except in William's own pull requests that he clears himself. Where it "isn't sure, so a person decides", clearing it afterwards is your decision. Where it found something to change, couldn't read it or gave no answer, clearing doesn't help. Get a new answer, or if Claude is wrong, say why in a comment and merge with `npm run finish -- 31`, which needs a plain `npm run review -- 31` first.

### When a cleared one conflicts

A Go counts in spite of a conflict with `main`.

- **The train solves the small ones:** where both sides only added lines at the same spot in code or a guide, it keeps both.
- **For every other conflict, an agent merges `main` into the branch,** keeps both sides' intent, runs the checks it touches and pushes to the contributor's branch, if they allow that. The new commit needs its checks again, and Claude's review where Claude reads it.
- **The Go goes along to that commit** when nothing but the conflict changed. The agent comments whose Go it was, for which commit, and what it solved. If it changed anything else, a person decides again.

## What Claude reads

A job lets Claude read **buildings and small changes to one place**, and shows the answer as the check `claude-review`. It sorts every new version again by all of its files (William, January 1, 2027).

| What a pull request changes | Who looks at it |
| --- | --- |
| Buildings, detailed 3D models, or the map and facts of one place that is already live | Claude, and a person where the kind [asks for one](#when-to-ask-a-person) |
| A new city or park, several places at once, code, the site, guides, `.github/`, or a list of files that GitHub cuts off | A person. No train takes it before somebody cleared it, and then it needs GitHub's checks but no review by Claude |

When somebody chooses that another kind lands by itself, Claude reads that kind too, so nothing ever lands that neither a person nor Claude looked at. To change what Claude looks for, change [.github/claude-review.md](../.github/claude-review.md).

| What the check shows | What it means |
| --- | --- |
| Green tick, "Claude found nothing to stop it" | It passed |
| Green tick, "Not read by Claude, a person decides" | Nobody has looked at it yet. Claude won't, so don't wait for it |
| Red cross, "Claude found something to change" | [Fix it yourself](#fix-it-and-merge-it), or reject it clearly. The contributor may also change it, or answer that Claude is wrong |
| Yellow dot, "Claude isn't sure, so a person decides" | Answer the question in its first finding. The dot stays until there is a new version |
| Yellow dot, "Claude is reading it" or "Two reviews answered at once, so Claude reads it again" | Wait for the next round |
| Red cross, "Claude couldn't …" | A person decides, and merges it with `npm run finish -- 31`. Clearing it for a train doesn't count |

- **You still review and decide.** When Claude is wrong, say so in a comment and go on. It reads only text, and a long pull request in parts, so look at the map yourself, and for mistakes between two parts.
- **A building that it stops comes off your list,** unless you started on it or claimed it. It comes back with a new version that passes, when Claude isn't sure, or when the contributor answers that Claude is wrong.
- **An older answer on a pull request that Claude doesn't read any more** stays on its check, but stops nothing. Read it before you clear that one.
- **`scene-check.mjs` looks at the map of a place** when Claude reads a pull request. For a new place, start it yourself.
- **William's own small ones aren't read either.** They show a yellow dot, "William's own, so Claude doesn't read it and a person decides". None of them lands by itself. He clears them, and for anybody else's Go Claude has to read it first.
- **To let Claude read any pull request,** open "Claude review" under Actions and type the number.
- **It also writes [decision cards](decision-cards.md#cards-by-claude)** for what it reads, while the repository variable `DECISION_CARDS` is `on`. The [deeper reader](deep-reader.md) is off.

### The second read

While `SECOND_READ` is `on`, in the repository's variables and in Vercel, a stronger Claude reads site and map code by people who can merge everything again after the first read, as the check `claude-second-read`. Such code [lands by itself](#when-to-ask-a-person) only when both passed the same version. It costs up to about $0.72 a version, and starts only once somebody has chosen that such code lands by itself, because Claude doesn't read code before that.

## A pull request that waits for its contributor

**Reviewers don't start this any more.** [Fix it and merge it](#fix-it-and-merge-it), or reject it clearly. Don't use `npm run back`, "Send back to author" on `/dev/approvals-queue` or the label `waiting-on-contributor`. The rest of this part is only for pull requests that already have the label. Take those over when you can.

- **Any answer takes the label off,** and so does a push by somebody else. Remove it to stop the clock.
- **After 5 days** a comment reminds them. **After 7 days,** and at least 2 days after the reminder, the pull request is closed with a comment, and the place is free. They can reopen it if nobody else has started.
- **Only a pull request of a city or building is ever closed:** one whose files are all in `places/`, `site/scripts/art/` or `packages/opencities/src/builder/cities/`. When the log says "unsure", a person decides.

`site/scripts/stale.mjs` does this once a day, while the repository variable `STALE` is `on`.

## The order of app-level pull requests

First-time contributors go first, then the oldest. The labels `goes-first` and `goes-later` stopped on January 1, 2027, because Claude set them and no longer reads app-level pull requests. Ignore them where they are still on one.

## Ask GitHub sparingly

Everything that uses your account shares about 5,000 requests an hour.

- **Don't use `gh run watch`.** Look with `gh pr checks NUMBER`, at least a minute apart.
- **Use `gh pr view`, `gh pr list` and `gh pr checks` before `gh api repos/...`,** and ask for everything in one request: `gh pr view NUMBER --json title,state,files,comments`.
- **Read files and history with git,** which doesn't count.
- **When GitHub refuses,** do something else for 10 minutes. `gh api rate_limit` shows what is left and costs nothing.
- **A script that waits** asks at most once every 30 seconds, and stops after a set time.

## Small changes merge by themselves

Single buildings, and small features that touch only one place, go in by themselves once GitHub's checks and Claude's review pass. Nobody looks at them afterwards. A job does it while the repository variable `AUTO_MERGE` is `on`, by [merge train](#merge-trains), or hourly while trains don't land. All of this has to be true:

- It changes only files in `buildings/`, `bridges/` and `businesses/`, `postboxes.json`, `SOURCES.md` or `LESSONS.md`, at most 40, in one place that is already live, and deletes none
- All three checks and Claude's review passed on its newest version, for this very pull request. If two reviews overlapped, ask for [a new one](#what-claude-reads)
- It joins `main` cleanly, and `main` hasn't changed one of its files since it last took in `main`. Taking in the newest `main` clears this
- It isn't a draft and isn't on `hold`. Somebody's first contribution goes in like everyone else's
- Nothing in it links to a closed map or site, has a phone number or an email address, or says that it is a private home
- No reviewer has commented on it, and it has at most 100 comments

**Changes to a live place's map and facts go in by themselves too,** also large ones, because William chose that under [When to ask a person](#when-to-ask-a-person). Everything else waits for a person, also a place's own builder file and drawing scripts, unless somebody chose otherwise for its kind.

**To hold one back,** comment on it, or keep your own in draft until its evidence is ready. Don't add `hold` for drafts, checks, review or speed. It is for an exceptional stop with a [public reason, owner and release condition](decision-cards.md#on-hold). Take back any earlier train approval before releasing it.

**When one turns out wrong,** revert that one merge on `main`, add the label `taken-back`, and tell the contributor kindly what to change. Two taken back among the last ten stop the job, until somebody has improved the rules.

The job thanks everyone once, right after the merge. After a merge by hand, `npm run finish` or `npm run thank -- NUMBER` does it.

## When to ask a person

While the repository variable `RULES` is `on`, more than small changes can land by themselves. Which kinds do is chosen on [When to ask a person](https://opencities.dev/dev/approvals-queue/rules), or with "Don't ask me again" beside a Go. Only people with "Everything" under [Who can merge](#who-can-merge) can let more land by itself. Anybody who can write to this repository can make a kind ask again. Whose Go counts for what stays the same. Until somebody chooses, small changes land by themselves and every other kind asks a person.

| Kind | What it changes |
| --- | --- |
| Small changes to one place | What the rules above allow |
| The site's words by anybody, and guides by people who can merge everything | `site/src/i18n/`, except the lines about privacy, signing in, decisions and the prompts for coding agents. `docs/`, `README.md`, `BUILDING.md` and `STYLE.md`, except the pages that always ask, such as this one |
| Tests and drawing scripts, by people who can merge everything | `tests/` and `site/scripts/art/`, except the tests of whatever decides what lands |
| Detailed 3D models | `models/`, `near/` and `interiors/` of one live place |
| A live place's map and facts | Its other files |
| Site and map code, by people who can merge everything | `site/src/` and the builder in `packages/opencities/src/`. It also needs [the second read](#the-second-read) |
| **Always asks a person:** new places, and guides, tests and code by everyone else | Also licenses, privacy, secrets, costs, new packages, sign-in, the viewer in `packages/opencities/src/engine/`, and whatever decides what lands, such as this page and `site/scripts/` |

- **The kind comes from the list of files.** With several kinds, all have to land by themselves. Deleting or renaming a file, changing two places, or a file that `site/scripts/kinds.mjs` doesn't know asks a person.
- **All other conditions for small changes stay,** except the limit of 40 files. `site/scripts/by-rule.mjs` also looks inside the files, for example for new names in a place, a changed `maintainers` or code that reads the computer's settings.
- **When one is taken back,** its kinds ask again until somebody chooses again, except small changes. Two among the last ten stop everything.
- **"Ask me first"** keeps a single pull request until somebody gives it a Go. **"Only this question"** gives Claude one sentence to remember, never about what always asks. It reads the newest 50.

**To turn it on,** set `RULES` to `on`, and `TRAINS` to `land`. The page can't see when `RULES` is off, so tell the others. To stop a kind at once, choose "asks" for it on the page.

## Merge trains

A merge train joins every small change that is ready, every pull request [whose kind lands by itself](#when-to-ask-a-person) and everything that a maintainer cleared. It checks them together and puts them on `main` with one push, because every push costs money. `site/scripts/train.mjs` and `run-train.mjs` have the exact rules, and `/dev/merge-queue` shows where each train is.

1. **Compose** joins them on the newest `main` and checks each place by itself. One that fails or conflicts stays out.
2. **Check** runs the same three checks as a pull request, except whose name is in `by`.
3. **Land** asks GitHub again about every one, then pushes. If anything changed meanwhile, nothing lands, and the next train leaves without that one.

A pull request stays open until its train lands. Then it gets a comment and the label `merged-by-itself`.

### Two lanes

Scripts sort every pull request by its files, and neither lane waits for the other. The lane never decides whether a person has to approve something.

| | Fast lane | Slow lane |
| --- | --- | --- |
| What rides | Changes of places only, with their own file for the builder, its data, their own test and their drawing scripts | Everything else, also shared code for building maps, and whatever takes a change back |
| When it leaves | As soon as one is ready | When three are ready, or one was cleared an hour ago. One that no person had to clear, or that was in a train before, doesn't wait |

- **The next train leaves at least 2 minutes after the last one landed,** and its checks take about 10 to 15 minutes. The variable `TRAIN_MINUTES` holds the 2. Without it the wait is an hour.
- **When `main` moves during the checks,** the same pull requests still land on the new `main`, and that mix is checked there afterwards. One whose file changed on `main` too waits for the next train.
- **When a train fails,** it is tried again by halves. One that fails alone twice within a day stays out until it has a new commit or that day is over.
- **While the checks on `main` fail,** nothing lands except what [takes back](#when-a-change-breaks-main) the change that broke them.
- **A person merges** what changes `.github/`, adds a symbolic link other than to our own skills, or would land by a rule but conflicts.
- **The repository variable `TRAINS`** set to `land` lets trains update `main`, and `off` stops them. Without it they only report, and `npm run finish -- 31` merges what was cleared. `AUTO_MERGE` stops them too. To try one, start "Fast lane" or "Slow lane" by hand on GitHub.

## The release branch

`release` is the newest version of `main` whose checks passed. The live site follows it only while the repository variable `SLIM_RELEASE` is `on`. Otherwise it follows the newest `main`, passed or not. `site/scripts/release.mjs` has the rules, and [shared-map.md](shared-map.md#publish-only-versions-that-passed) says how to switch it on and back.

- **It moves while the repository variable `RELEASE` is `on`,** at most once every `RELEASE_MINUTES` minutes, or at the times of day in `RELEASE_TIMES` when that is set (such as `07:00,19:00`, in New York), and only forward, to a version that passed. Never push to it by hand. Vercel builds `slim`, a small copy of it.
- **Before each move, "Full check" builds every place from nothing,** in about 20 minutes. To see its result sooner, start it on GitHub by hand.
- **When a version fails,** `release` stays where it is. If nothing passes for an hour, or no full check gives an answer twice, an issue names the first version that failed. Fix or revert that one on `main`, unless the job [does it by itself](#when-a-change-breaks-main). If somebody stopped the check, start it again. If somebody stopped the check, start it again.

## Watching the live site

A job opens the home page and three cities of https://opencities.dev in a real browser after every release and a few times a day, while the repository variable `LIVE_CHECK` is `on`. With `dry` it only reports. `site/scripts/live-check.mjs` has the rules, and how to run it on your computer.

- **While the site is broken there is one open issue,** "The live site is broken", with what failed, the last version that worked and how to go back. Watch this repository's issues to hear of it.
- **It never undoes, merges or deploys anything.** A person goes back, as the issue says.
- **It can be late or miss something,** and it doesn't judge speed.

## When a change breaks main

When the checks of `main` fail, a job looks for the merge that broke it and opens a pull request that undoes all of it, so `release` can go on. `site/scripts/take-back.mjs` has the rules.

- **Leave its pull request alone.** It lands by itself with a merge train, but only exactly as the job made it, text included. If somebody changes it, a person has to finish it.
- **If `main` passes again in the meantime,** nothing is taken back, and a person closes the pull request.
- **Once it has landed,** the job adds the label `taken-back` to the original and tells the contributor what failed and how to bring it back.

**It leaves to a person,** and says why in the issue "The release branch is stuck": a failure that could be the machine's or that the version before has too, a push that isn't a plain merge of one pull request, a change to `.github` or one that takes something back itself, a merge that git can't undo cleanly or that later work may build on, a slowdown, and a third one within a day or a second one while the first is still open.

**To switch it on,** a maintainer does this once:

1. Set the repository variable `RELEASE` to `on`.
2. Make a GitHub App that may write contents and pull requests, and install it only on this repository. Don't let it push past the rules of `main`.
3. Put its id in the repository variable `TAKE_BACK_APP`, and its private key in the secret `TAKE_BACK_KEY` of the environment `merge`.
4. Set the repository variable `TAKE_BACK` to `on`. With any other value it only reports, and no pull request of its own lands. To stop one that is landing already, cancel the running auto-merge run.

**If the check about a shared style that a place leaves is wrong,** set the repository variable `STYLE_CHECK` to `off`, and it only warns. For a fork it always fails.

## What we learned

Mistakes that no check finds. Add what a review teaches you. A new rule counts for every open pull request at once, so add its check to `npm run check` in the same commit, with a message that says how to fix it, and bring the live places up to date with a command.

- **Landmarks:** the weak one is often the one that the pull request doesn't mention, so look at the pictures of all five. Each needs a `name` and a `wikidata` number in `facts.json`, or its page stays empty. Keep them a few hundred meters apart. Minarets and wings can be separate buildings: give each its own shape, and list it under `also`.
- **Links:** a Wikidata link can look right and lead elsewhere.
- **Heights:** a laser scan misses masts, wheels and newer buildings. The building's own site, the city or the [Skyscraper Center](https://www.skyscrapercenter.com) has them. Its height "to tip" counts antennas.
- **Ground:** for a false hill under tall towers, set `bare` in the city's file in `builder/cities/`.
- **After a rebuild,** compare names and heights with the version before, because `npm run new` and `npm run languages` reset some.
- **Pictures:** compare with the live site before you blame the pull request. For a changed building in a live place, use `node site/scripts/shots.mjs OUT_FOLDER us/seattle/w108384951`, and look from above when neighbors hide it.
- **Cloud sessions:** `gh pr view` is refused there. Use `gh api repos/OWNER/REPO/pulls/86`, and do the steps of the commands by hand.
