# Reviewing a new place

For maintainers and their AI agents. This is the order that worked, so a review takes one pass. The rules themselves are in "The rules for every new place" in [AGENTS.md](../AGENTS.md), and this page never repeats their limits.

**Good enough is good enough.** We are not the filter for small mistakes. Everyone can see the map and fix it, so merge good work quickly and let the next person improve it.

| Always stop for | Never hold a merge for |
| --- | --- |
| Code that is unsafe, or that you haven't read | A height that is somewhat off, or sources that disagree a little |
| Names, addresses or phone numbers of private people | A name that is slightly wrong, or missing in some languages |
| Anything copied or traced from Google, Apple, Bing, Yelp or Tripadvisor, or without an open license | A source that could be better, such as Wikipedia |
| A failed check, a place over the speed limits, or a tour that doesn't work | A plain shape, an estimated color, or a wrong Wikidata number |
| Something plainly broken on the map, such as a tower in the air or a false hill | Anything else that a contributor can fix later |

If you happen to notice something from the right side, mention it in the thank-you comment as an idea. Don't go looking for it, and don't fix it first.

Every pull request is merged under the newest rules. Main moves quickly, so if the work is good, bring it up to date yourself and tell the contributor what you changed. Don't send it back for something you can fix in a few minutes.

## Our five principles

**Have a question? Try these first,** whether you are a person or an AI agent. If a rule on this page or one of these principles answers it, go ahead without asking. Ask William only when it is still unclear, and say which principles you tried and what you suggest. What "Always ask William" lists below still goes to him. [CONTRIBUTING.md](../CONTRIBUTING.md#our-five-principles) has them for contributors.

| Principle | Ask yourself | If not |
| --- | --- | --- |
| **1. Openness** | May everyone use it, with the right credit? | Leave it out, or use a simple shape |
| **2. Speed** | Does it stay within every [speed limit](../README.md#keep-every-place-fast), and do the other cities too? It doesn't have to be as fast as possible | Make it lighter first |
| **3. True to the real place** | Does it look like the real one, and does it say what is estimated? | Mark the estimate. Fix only what is plainly wrong |
| **4. Simplicity** | Is the screen as calm as before, and is it still easy to use? | Find a simpler way, or leave it out |
| **5. Delight** | Is it interesting, and does it make the city better for a visitor? | Leave it for later |

The order matters: when two of them pull against each other, the higher one wins. When none stands in the way, say yes to a detail that delights people.

## Who can merge

| Who | What they merge |
| --- | --- |
| **Ben** (`Grimnoth`), **Boxuan** (`zhou-boxuan`) and **Rafael** (`kovashikawa`) | Buildings and cities, and shared changes when the recommendation is very clear |
| **William** (`william-wei-zhu`) | Everything. Close calls about the whole site go to him, and he alone decides about licenses, privacy, secrets, costs and who may merge |

- **Claim it first.** Assign the pull request to yourself on GitHub before you start, so nobody reviews the same one twice. Skip one that is assigned to somebody else.
- **Never merge your own.** Ask one of the others.
- **Review at most 5 a day from one contributor,** counting what all of us reviewed, merged or not, so everyone gets a turn. The rest wait for the next day, and that says nothing about their quality. This lists what somebody had merged today. Add the ones that we sent back with questions:

  ```sh
  gh pr list -R william-wei-zhu/opencities --state merged --author USERNAME --search "merged:>=$(date +%Y-%m-%dT00:00:00%z)"
  ```
- **Shared code, copyright and names** have rules of their own, in "What you can decide yourself" below.
- **Read every line of code before you run or merge it.** Whatever is on `main` runs when the site is built, and that build can read the site's secrets.
- **Everything on `main` goes live by itself.** You don't need an account or a key for Vercel or Cloudflare: the build sends the map files to Cloudflare by itself. If a merge breaks something, revert it on `main`, and the site goes back.

GitHub can't tell these kinds of change apart, so it lets all four push to `main`. Keeping to this is up to us.

## What you can decide yourself

**Decide as much as you can, and go with your own recommendation.** When it is very clear, act on it without waiting for William, also for a change to the whole site. When it is a close call, bring it to him with what you suggest. Contributors shouldn't wait for an answer that you can give. These rules come from questions that reviewers asked William, so the same ones don't have to wait again.

**Shared code**

- **Merge it with the city** when all three are true: every live city stays the same until it is built again, you read every changed line, and a test covers it. A style or an option that only the new city uses needs no test. Name the shared change in the thank-you. Examples: trees that stay off sports pitches (#134), and where trees stand on wide town maps (#160).
- **A small change that live cities feel now** is yours to merge too, when the full review passes, you compared at least one other live city before and after, nothing there looks or works worse, and it stays within every speed limit. Say in the thank-you what changed for every city. Examples: how people walk inside a courtyard (#129), and faster floors in sunken squares (#174).
- **Protect the speed.** A place that gets much more detail may open a little later, within every limit. A shared change must keep the other cities within every limit too. If one speed run fails, follow "Do each thing once" before you decide.
- **When two pull requests do the same thing,** compare them, keep the one that is faster and works for more cities, and tell both contributors why.
- **It is very clear** when the full review passes, other cities stay within every speed limit, nothing on the live site looks or works worse, and it can be undone by reverting one merge. If one of these is missing, or two reviewers disagree, it is a close call.
- **Always ask William** about a new dependency, a cost or a large download, a license, privacy, secrets, and taking away something people use. Example: a new package for reading scans (#131).
- **Split large engine work without asking.** When a city brings more than about 200 new lines in `packages/opencities/src/engine/`, ask the contributor to open a pull request for the city first, and one for the engine part, which gets its own review as a change to the whole site. Examples: Las Vegas (#97) and Copenhagen (#149).

**Copyright and names**

- **When the rights are unclear, take the safe version without asking.** A recent building gets simple sections, and a recent statue or artwork stays out. `BUILDING.md` says what we found for each country. Examples: the Wawel Dragon (#174), and the Elisabeth Bridge and Liberty Statue (#164).
- **A detailed model that is already on the map isn't permission** to add more detail to it, or to make another one like it. Example: The Shard (#228).
- **No business names or logos on buildings,** except where the signs themselves are the landmark, as "No ads or logos" in [STYLE.md](../STYLE.md) says.

**When you do ask,** write in one place: the number, what changes for live cities, and what you suggest. Go on with everything that doesn't depend on the answer.

## Three kinds of pull request

Decide which kind it is before you start, because each has its own review.

| Kind | What it changes | How it is reviewed |
| --- | --- | --- |
| **A building** | One building, landmark model or business in a place that is already live, with no effect on anything else | The fast lane below. No speed test, no live check and two pictures. Several are reviewed and merged together. A cloud session can do it |
| **A city** | A new place, or a large change to one | The full checklist. One pull request in one session at a time. A cloud session can do it |
| **The whole site** | Code, or anything else that other places can feel | The full checklist, on your own computer. Merge it when the recommendation is very clear, as "What you can decide yourself" says, and bring William the close calls. Never review or merge it in a cloud session |

When in doubt, take the slower kind.

**After every merge, of any kind:** check that the contributor is on https://opencities.dev/contributors, and that the thank-you comment is on the pull request. `npm run finish` posts it. Neither is ever skipped. The page updates itself, usually within an hour.

## Start with one command

`npm run review -- 31` does steps 1 and 2 below: it makes a worktree in `../opencities-pr-31`, merges the newest main, runs every check, measures the speed, takes a picture of each landmark, flies the tour up to the badge, and writes one report in `.cache/review/31/`. It never pushes, merges or comments.

The report starts with what needs a person:

- **Shared by every city:** changes that other places can feel. "What you can decide yourself" says which ones you may merge. For a close call, give a recommendation and ask William first. Follow every function that a changed call reaches, because no check builds the other cities again
- **Phone numbers and email addresses** that mappers typed into a name, an address or a website
- **One sheet** with all the pictures, `sheet.jpg`

- **Data lane:** the pull request changes only places and documents. Read the report, look at its pictures, and merge.
- **Code lane:** it changes something that can run. The command stops before running anything and lists the files. Read them, then run it again with the `--read` it prints. If the code would be useful without the place, suggest a pull request of its own next time.

**Keep what the contributor chose.** If the checks pass and nothing is wrong on the map, merge it as it is. Don't add optional extras, such as a missing Wikidata number, and don't hold a merge for them.

**Simple shapes are fine.** Don't model a landmark yourself or hold a merge because one is still a plain block. Fix a shape only when the map shows something wrong, such as a tower floating in the air. Suggest the rest as the contributor's next pull request.

## Finish with one command

When it is good, `npm run finish -- 31` does the rest of step 6. It merges the newest `main` in, checks again if anything changed since the review, merges with `--no-ff` and pushes. Then it waits for the deploy, checks the live page and the certificate, waits for the checks on `main`, and removes the worktree, the branch and the report.

- Put your fixes in commits in the worktree first. They go in with the merge
- It thanks the contributor by itself once the live pages work, with links to their work and their certificate. `--thanks FILE` posts your own words instead, which is nicer when you changed something or have an idea for what they could do next
- `--trailer "Key: value"` adds a line to the end of the merge's message
- If it stops halfway, solve what it says and run it again. It goes on from where it was

It works for one full review at a time. Several pull requests that only change buildings are merged by hand, as below.

## The fast lane for buildings

A pull request that only adds or changes files in `buildings/` can't break the site, so it skips most of the checklist. Do all the waiting ones together, in a minute or two:

```sh
npm run review -- buildings      # every open one
npm run review -- 56 59 63       # only these
```

It puts them on top of the newest main in one folder that is kept, `../opencities-review`, and checks each one. One that fails is taken out, so the others can go on. Then it takes three pictures of every changed building, and writes one report in `.cache/review/buildings/`. The rest of the list is named as needing a full review.

| Skipped | Why |
| --- | --- |
| Speed test | `npm run check` already limits a building's triangles and the place's download and graphics memory |
| Tests, typecheck and neighbors | No code, ground, road or bridge changes. The check on `main` runs them after the merge |
| The tour, and opening the site in Chrome | The report has pictures of what changed. Open the site only when they leave a doubt |
| The live check after the merge | A building can't break the page. `npm run thank` sends the contributor the link to the building and to their certificate |

What is left for you:

- [ ] Read each description, and the names, notes and sources in the report. "Always stop for" above still counts
- [ ] Look at two pictures of each building: one from the side and the one from above. In a dense city a neighbor can hide it from the side, and then the one from above is enough
- [ ] Merge the good ones, one `--no-ff` merge for each pull request, and push them together, so the site deploys once:

```sh
cd ../opencities-review && git fetch origin main && git checkout --detach origin/main
git merge --no-ff COMMIT -m "Merge pull request #56 from USERNAME/BRANCH" -m "TITLE"
git push origin HEAD:main
```

Use the commit that the report names, and run the review again if the pull request has a newer one. If `main` moved, check again only when the command that the review printed lists a file. Then thank everyone at once with `npm run thank -- 56 59 63`. It waits until each certificate works, and never thanks anyone twice. Keep the folder for next time.

**One landmark's 3D model counts as a building** when the pull request changes only that landmark: its files in `models/` and `near/`, its own lines in `scene.json`, `facts.json` and `place.json`, and its license notice in `SOURCES.md`. `npm run review -- buildings` doesn't take these yet, so do the same by hand: merge the newest `main` in a worktree, run `npm run check -- places/sg/singapore` and `npm test`, compare `scene.json` with `main` to see that only that landmark's blocks left, and take the two pictures. Lau Pa Sat (#86) was the first.

## Do each thing once

Don't repeat what the command already did:

| Step | How much |
| --- | --- |
| The pictures in the report | Look once at the sheet, and at a single picture only when something on it looks odd. The command flies the tour, so open Chrome only if it fails, or the change touches the tour or the viewer |
| Speed | Only for a city or the whole site, never for a building. The one run in the report. If it is over a limit, run it again when the computer is less busy, three runs at most, and without London |
| Checks before the push | Skip them if they passed on a `main` from the last hour and the newest `main` merges without conflicts. GitHub runs them again on `main` |
| Names of private people | Act on one you notice. Don't search the files for them. The command finds phone numbers and email addresses |
| Tunes | No new ones before January 17, 2027. See step 7 |

Never skip these: reading code before it runs, the automatic checks, and one look at the pictures.

## Checklist

Copy this into your notes for each review.

**1. Read before you run**

- [ ] Take the oldest open pull request first: `gh pr list --state open --json number,title,createdAt --jq 'sort_by(.createdAt)'`
- [ ] Read the description, and every change outside `places/`. Read scripts before you run them, because they are someone else's code
- [ ] See what changed in the rules since the branch started: `git diff $(git merge-base origin/main <branch>) origin/main -- AGENTS.md BUILDING.md`

**2. Merge main into it, in a separate worktree**

- [ ] Fix conflicts by keeping both sides' intent
- [ ] Run `npm ci` in the worktree. A link to another folder's `node_modules` tests that folder's code instead
- [ ] Run `npm run check`, `npm run neighbors`, `npm test` and `npm run typecheck -w site`. They don't depend on each other
- [ ] A change to shared code leaves the other places as they were. The contributor's before and after pictures show this, so open another city yourself only when they are missing or look wrong

**3. Bring it up to today's rules**

- [ ] Five landmarks, the most famous first, spread over the map
- [ ] Anything `npm run check` fails on. Its warnings and ideas can wait

**4. Glance at the shapes and heights**

A few minutes at most. The report lists them all.

- [ ] Each height sounds plausible, and has a source. Open a source only when a number looks plainly wrong, such as a church as tall as a skyscraper
- [ ] No facts are filled in ahead of time. `npm run check` finds them. See "What a building's page says" in [AGENTS.md](../AGENTS.md)

**5. Look at the pictures**

- [ ] The opening view shows the best-known landmark, and the skyline looks right
- [ ] Each landmark's picture shows the right building, with nothing plainly broken. If the pull request improves a place that is already live, look only at what it changed
- [ ] Don't write extra tests for something the pull request's own tests cover. If something odd happens, try it once more first
- [ ] The speed in the report is within every limit

**6. Merge and finish**

- [ ] Push the fixes to the contributor's branch, so the pull request stays theirs
- [ ] Merge once the checks on GitHub pass. For someone's first pull request they wait for an approval, so the same checks passing in your worktree are enough, and `main` runs them again. The Vercel check on a fork fails until someone authorizes it, and that says nothing about the code. Only the four people in "Who can merge" can update `main`. Use `npm run finish`, or merge locally with `--no-ff` and push from your own account
- [ ] Follow "After a merge" in [AGENTS.md](../AGENTS.md): check the live site, thank the contributor and clean up. Thank them as soon as the live page and their certificate work. The check on `main` takes about 3 minutes and repeats what already passed, so look at it last, before you clean up

**7. Give it a tune**

**No new music before January 17, 2027.** The Higgsfield credits ran out on December 25, 2026, and should renew around that day. Skip this step until then. A place without one plays the shared tracks. Only a tune that a contributor made can still go in. From January 17, check that the credits are back, then remove this note.

**Only for places the whole world knows,** such as Rome or the Grand Canyon. `THEMES` in `site/src/lib/music.ts` lists them. Every other place plays the shared tracks. On December 26, 2026, William took out the tunes of 13 smaller places, so don't make those again.

Do this after the merge, for several places at once if more are waiting.

Music is optional for contributors, so never ask for it or hold a merge for it. Until a place has its own tune, it plays the shared tracks. **Put the tune live without asking William first.** Then tell him the style and send him the file, so he can ask for another.

- [ ] If the contributor suggested one, check it against "Suggest a tune" in [AGENTS.md](../AGENTS.md), above all the rights, and listen to all of it
- [ ] If there is none, or it doesn't fit, make one with Higgsfield, about 120 seconds long. Choose a style the place is known for, with a tempo, meter and instruments that no other place has. Slow is always fine, but never go above 120 beats per minute, and name the tempo in the prompt
- [ ] Run `npm run tune -- it/rome tune.mp3` in a folder with the newest `main`. It sets the loudness and format (-22 LUFS, AAC in stereo at 44.1 kHz and 112 kbps), checks the length and looks for silence, uploads the file, and adds the place to `THEMES`. `--dry` only makes the file. Don't wait for approval
- [ ] The file belongs in the music store, never in this repository. To replace a tune, add `--replace`, which gives it a new name, because browsers keep the old file for a year
- [ ] Commit `site/src/lib/music.ts`, push it, and check that the live file answers
- [ ] If a contributor made it, credit them, and add its terms to "Not included: the music" in [DATA-LICENSE.md](../DATA-LICENSE.md)

## Sources

A review doesn't need this. Use it when you correct a height that is plainly wrong, or build something yourself. Wikipedia and Wikidata are fine from a contributor. For a better page, search with Exa in this order:

1. The building's own site, its owner, developer or architect
2. The city, or the country's heritage register, such as zabytek.pl in Poland
3. For towers, the [Skyscraper Center](https://www.skyscrapercenter.com). It lists the height "to tip" separately from the architectural height, which leaves out antennas
4. Engineers, builders and the trade press

In Warsaw this replaced every Wikipedia link on 12 buildings, and showed that one tower was finished in 2025, not 2026.

## Changing a rule

A new rule counts for every open pull request at once. So add its check to `npm run check` in the same commit, with a message that says how to fix it, and bring the places already on the map up to date with a command, not by hand.

## What slowed us down

Add to this list when a review teaches you something.

- **Warsaw (#21):** it was opened before the landmark tour existed, so the only failed check was the missing list. Eight of Wikidata's names needed correcting.
- **Astana (#22):** every cited fact was right, but two of the five landmarks weren't among the improved buildings, and the map drew them wrong: a mosque as a 24 m box, and a pyramid as a tall block with a small point. Look at all five up close, not only the ones in the pull request. Minarets can be separate buildings on the map, so give each its own shape and list them under `also`.
- **Düsseldorf (#27):** the contributor's 14 models were excellent, but the city's most famous landmark, the Rhine Tower, wasn't among them, and the map drew only its pod and antenna, floating in the air. Nine models cited unrelated Wikidata pages, so open every link, even when it looks right. The files credited a different GitHub account from the one that opened the pull request. Compare `by` and `maintainers` with the pull request's author.
- **Mumbai (#23):** most tower facts cited one Wikipedia list. The Skyscraper Center's list for the whole country covered nearly all of them in one page, and seven towers differed. A landmark can also be several outlines on the map: Haji Ali Dargah's islet, tomb, mosque and sanatorium each had a guessed height of 22 to 25 m, so each needed its own shape. When a shape gets a dome, check that the page doesn't still show the old guessed height from `facts.json`.
- **Exa needs a name to look up.** Two of Bariloche's landmarks had no name on the map, so their pages stayed empty after the merge. Give each landmark a `name` and a `wikidata` number in `facts.json`.
- **Bariloche (#28):** the Museo de la Patagonia is a wing of the Centro Cívico, so arriving at one landmark checked off both. Keep the five at least a few hundred meters apart, and list the wings under `also`. A hilltop landmark can also hide behind a neighbor with a guessed height, so give the neighbor its real shape too.
- **Turku (#31):** the city's own laser scan made the heights excellent, so the weak spot was what a scan can't show: a museum ship without its three masts. When a landmark is a ship, a wheel or a crane, look for its published measurements and an old side view. Check each photo too, because the first "Suomen Joutsen" on Wikimedia Commons is a playground with the same name.
- **Tel Aviv and Kfar Saba (#24, #25):** the Azrieli Center, the first stop of the tour, stood on a false hill of 112 m that no check caught. Look at the ground around the tallest towers, and set `bare` in the city's file in `builder/cities/` if it swells. A rebuild with `npm run new` resets names and heights in `facts.json`, and `npm run languages` replaces landmark names, so compare both with the version before. When one person opens two places, put the second on top of the first and check them once.
- **Itahari (#38):** the Chowk monument stood 17 m from its roundabout, with cars driving through it, because OpenStreetMap's point for a junction isn't its middle. Compare a monument's spot with the roundabout around it. OpenStreetMap had also named private homes after the people who live there. Look through the names in `facts.json`, and leave those out, with their addresses in `about.json`.
- **Honolulu (#41):** the laser scan was from 2020, and two towers kept heights guessed from their floors, about 20 m too tall. After a scan, look up the tallest buildings it didn't measure. A height alone changes only the page, so add one section with the map's outline too. Many homes carried people's names, and nearly all were on the state's register of historic places, which makes the name public. Compare the names with that register, and leave out the others with their addresses.
- **Warsaw again (#52):** the links to two rebuilt landmarks opened with the camera right against a neighboring building, which looked like a fault in the new shapes. The live site did the same before the merge. Compare with the live site before you blame the pull request, and turn the map with Shift and the arrow keys to see the landmark.
- **Baghdad and Karbala (#60, #62):** some mappers in Iraq type a phone number into the house number, or an email address into the website, so about 70 shops and buildings showed one as their address. `npm run review` now lists these, so leave them out.
- **Geisenfeld and Rome (#66, #67):** both passed the map's buildings to every city's `sections` in `builder/records.mjs`, and Rio's own function read them as its height limit. No check failed, because nothing is built again in a review. When a shared call gets a new argument, look at every function it calls.
- **Rocky Steps (#73):** `main` moved after the review, so `npm run finish` merged it into the branch first. GitHub then named that commit as the pull request's merge, and the command waited for a deploy and checks that never came. It now finds the merge on `main` by itself.
- **Seattle (#84):** the report took pictures of the tour's five landmarks, and none of the three that the pull request changed. For a place that is already live, take those yourself, with the site running from the worktree: `node site/scripts/shots.mjs OUT_FOLDER us/seattle/w108384951`. `SITE=http://localhost:3584` in front uses another port.
- **Lau Pa Sat (#86):** a low market hall among towers was hidden in all four side pictures, and only the one from above showed it. The speed test took longer than the rest of the review and could say nothing about one model that loads up close. So a building now skips it, and the live check too. In a cloud session `npm run review` and `npm run finish` stop at `gh pr view`, which is refused there. Use `gh api repos/OWNER/REPO/pulls/86` for the facts, and do the steps by hand.
- **Oklahoma City (#187):** the flight to Devon Energy Center passed First National Center and checked off both, and the tour check failed because it waited for "2 of 5" and saw "3 of 5". It now waits for the count to go up, and still has to reach the badge.
