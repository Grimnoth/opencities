# Reviewing a new place

For maintainers and their AI agents. This is the order that worked, so a review takes one pass. The rules themselves are in "The rules for every new place" in [AGENTS.md](../AGENTS.md), and this page never repeats their limits.

**Good enough is good enough.** We are not the filter for small mistakes. Everyone can see the map and fix it, so merge good work quickly and let the next person improve it.

| Always stop for | Never hold a merge for |
| --- | --- |
| Code that is unsafe, or that you haven't read | A height that is somewhat off, or sources that disagree a little |
| Names, addresses or phone numbers of private people | A name that is slightly wrong, or missing in some languages |
| Anything copied or traced from Google, Apple, Bing, Yelp or Tripadvisor, or without an open license | A source that could be better, such as Wikipedia |
| A failed check, or a shared change over the speed limits | A plain shape, an estimated color, a wrong Wikidata number, or a place that opens slowly |
| Something plainly broken on the map, such as a tower in the air or a false hill | Anything else that a contributor can fix later |

If you happen to notice something from the right side, mention it in the thank-you comment as an idea. Don't go looking for it, and don't fix it first.

Every pull request is merged under the newest rules. Main moves quickly, so if the work is good, bring it up to date yourself and tell the contributor what you changed.

**In a city or a building, fix it yourself and merge it** (William, December 31, 2026). Send it back only for a clear rejection. [Fix it and merge it](#fix-it-and-merge-it) says how, and what still goes back.

**In a change to the whole site, ask the contributor to fix what doesn't meet a requirement.** Say in one comment what to change and why, and let them handle it. Bringing it up to date with `main` stays your job.

## Our six principles

**Have a question? Try these first,** whether you are a person or an AI agent. If a rule on this page or one of these principles answers it, go ahead without asking. Ask William only when it is still unclear, and say which principles you tried and what you suggest. What "Always ask William" lists below still goes to him. [CONTRIBUTING.md](../CONTRIBUTING.md#our-six-principles) has them for contributors.

The order matters: when two of them pull against each other, the higher one wins. Every check in a review serves one of them, so each is listed under its principle. Copy them into your notes for each review. [A city](#the-review-of-a-city) needs only a few of them. `npm run review` does most of them for you.

### 1. Openness

**Is it legal, free of anything private, and may everyone use it, with the right credit?** If not, leave it out, or use a simple shape.

- [ ] No names or phone numbers of private people, and no home shown with the name of who lives there
- [ ] An address without a person's name is fine when it comes from OpenStreetMap or other open data, homes included. It is no reason to hold or change a place, however many there are
- [ ] Every source has an open license and its credit
- [ ] Nothing is copied or traced from Google, Apple, Bing, Yelp or Tripadvisor
- [ ] No business names or logos on buildings, except where the signs themselves are the landmark, as "No ads or logos" in [STYLE.md](../STYLE.md) says
- [ ] A model with a real copyright doubt is a simple shape. See "Copyright and names" below
- [ ] The credit matches the author of the pull request: their GitHub username is in `by`, and in `maintainers` for a new place. For a 3D model imported from another project, `by` is the owner of the repository in `source`
- [ ] The site [never shows a country](../AGENTS.md#name-places-without-a-country): no name, code, flag or border, only the city and its state or province, or the city that it is part of
- [ ] A place that is [part of a city](../AGENTS.md#is-it-part-of-a-city) says so in `within`. On a borderline case, decide by the rule there. If it stays unclear, the place stands alone

### 2. It works and breaks nothing

**Does everything work, here and in every other place?** If not, it isn't merged until it does.

- [ ] You read every changed line of code before it ran, scripts too, because they are someone else's code
- [ ] `npm run check`, `npm run neighbors`, `npm test` and `npm run typecheck -w site` pass. They don't depend on each other. For a city or a building, GitHub runs them, and nothing has to run on your computer
- [ ] The checks on GitHub pass. For someone's first pull request they wait for an approval: read the change, then approve the run on GitHub. The Vercel check on a fork fails until someone authorizes it, and that says nothing about the code; there is no Vercel check on a pull request, because Vercel builds only `slim`. To see a change live, run it locally with `npm run dev`
- [ ] The tour works up to the badge. For a city, the contributor's own tour before the pull request is enough
- [ ] A shared change leaves the other cities unchanged, and a test covers it. "What you can decide yourself" below says when a small improvement that other cities feel is fine too

### 3. Speed

**Does it leave the other cities as fast as they were?** For a city or a building, the [speed numbers](../README.md#keep-every-place-fast) are goals. For a change to something shared, they are limits: it stays within every one, or gets lighter first.

- [ ] A city or a building that changes nothing shared needs no speed test, however big it is: not from you, and not from the contributor. A slow city slows nobody else down, and anyone can make it faster later
  - Never ask for numbers, and never hold a merge or send it back because one is missing or over a goal
  - If it also changes something shared, such as the engine or the builder, the next point counts
  - The check `places` says how large each changed place is, how much of that the change adds, and what is allowed. A place that takes more than 250 MB of graphics memory fails, because a phone's browser can reload the page then. A download over 10 MB is only a warning
- [ ] **For shared code, GitHub's "Speed test needed?" decides whether to time the opening and in which places, whoever wrote the change.** Only those places get both the comparison with `main` and the check of the limits. With "No speed test needed", skip both. Neither is the author's job. Don't ask for a table: times from different computers or under different loads aren't comparable
  - **A change to the check can't clear itself.** GitHub runs the pull request's own copy. Decide by hand instead of counting its "No speed test needed" if it changes `.github/workflows/frames.yml`, `packages/opencities/src/changed.mjs`, `packages/opencities/src/builder/languages.mjs` or any of these files in `site/scripts/`: `frames-bundle.mjs`, `speed-plan.mjs`, `prepare-both.sh`, `lean.mjs`, `check-neighbors.mjs`, `frames.mjs`, `frame-stats.mjs`, `frame-sandbox.mjs` or `new-shaders.mjs`
  - Anyone can still time an opening to investigate a problem. Say in the pull request what you're investigating and why you need the extra run
  - GitHub counts what each version draws. The counts are the same every time, but they can't see a slower shader, so a change to the drawing code always needs the test. `site/scripts/speed-plan.mjs` has the rules, and where each part of the viewer can be seen
  - **The automatic comparison with `main` doesn't check the limits.** It runs `frames.mjs` at computer size, without slowing the processor or measuring a first visit. "No slowdown found" doesn't mean the change is within the limits
  - The Mac mini runs that test by itself and leaves its times in a comment, usually within an hour or two. After a push during the test, the comment says that it is about an earlier version. It no longer counts, and the newest version gets its own test. For a pull request from a fork, read the change first and then add the label `speed-test`. It counts only for the version that is there at that moment: after a new push, read again, then remove the label and add it again. If no comment comes, run the test by hand on the Mac mini, not on your own computer. The times are advice: a page can fake its own

    The mini waits at least ten minutes after GitHub packs a test. If a pull request conflicts with `main` or GitHub can't say yet, the mini skips it and checks again next turn. It takes ready pull requests before drafts and those on `hold` last. In each group, `goes-first` comes first, then the oldest waiting test.
  - It says "on foot" or "after dark" when that is where the change shows. Then also run `node site/scripts/frames.mjs` with `WALK=1` or `NIGHT=1` on the Mac mini, not on your own computer
  - If a place couldn't be counted, or the check failed, decide by hand: a change to the drawing code or to what every place is made of needs the test
- [ ] **Until the automatic comparison checks the [limits](../BUILDING.md#speed) too, a maintainer's agent queues `npm run speed` on the project's Mac mini**, not on the reviewer's computer. It measures at phone size with a slow processor, including memory for shapes and the page
  - **No extra runs.** On the idle mini, run `npm run speed -- PLACES` for a normal visit and `FIRST=1 npm run speed -- PLACES` for a first visit. Replace `PLACES` with the places the check named, separated by spaces. Do both on `main`, then both on the change in the same order. Report a run over a limit instead of measuring again
  - **Compare like with like:** the first visit before with the first visit after, and the normal one with the normal one. A first visit usually freezes for longer, so comparing it with a normal one says nothing. Measure before and after in one session on the Mac, one right after the other, because the same version can differ a lot from one hour to the next
  - **The longest freeze stays under 200 ms on a first visit too.** The other limits are for a normal visit. The command checks all of them every time, so on a first visit look only at the freeze
  - **After switching versions in a folder, run `npm run prepare-data -w site`** before you measure. The speed test loads the engine that it built, so without it "before" and "after" are the same code. The test warns when the built engine is older than the source
  - One of the five cities we measured is over that today: Portsmouth with 213 and 229 ms (2026-12-27). Warsaw had 164 and 157, Paris 172 and 162, Oelde 111 and 106, and New York 76 and 77. First-visit numbers from before the correction of `FIRST=1` that day don't count. Until that is fixed, a change must not make its first visit worse. After that, the limit counts for it too, and this line goes
- [ ] The place is within the size limits, which `npm run check` measures

### 4. True to the real place

**Is it free of anything obviously false, or misleading on purpose?** Fix what is obviously false. Leave small mistakes for later, and don't be strict about them.

- [ ] Each landmark's picture shows the right building
- [ ] Nothing is plainly broken, such as a tower in the air or a false hill
- [ ] Each height sounds plausible and has a source. Open a source only when a number looks plainly wrong, such as a church as tall as a skyscraper
- [ ] No facts are filled in ahead of time. `npm run check` finds them. See "What a building's page says" in [AGENTS.md](../AGENTS.md)

### 5. Simplicity

**Does the screen stay clear?** If not, find a simpler way, or leave it out.

- [ ] The change doesn't overwhelm the screen

### 6. Delight

**Does it give as much delight as the available sources allow,** to developers and to players, above all when exploring as an avatar? Once the first five are met, go for as much as you can. Suggest what would add more, but don't hold the merge for it.

- [ ] The opening view shows the best-known landmark
- [ ] The skyline looks right
- [ ] The five landmarks look good, with the most famous first, and are spread over the map

## Who can merge

| Who | What they merge |
| --- | --- |
| **Ben** (`Grimnoth`), **Boxuan** (`zhou-boxuan`), **Rafael** (`kovashikawa`), **AnushkCoder** (`AnushkCoder`), **derlewis** (`derlewis`), **smukh0** (`smukh0`) and **MrBigleg** (`MrBigleg`) | Cities and parks, buildings that can't merge by themselves, and the shared code for building maps that comes with them |
| **Andy** (`andyszy`) | Everything, without asking William: their own pull requests, everybody else's, and changes to how the whole app looks. Andy decides everything that William does, and his yes counts the same, also where this page says to ask William (William, December 27, 2026). He reviews the app-level pull requests about how the map itself looks and feels, such as light, water, trees, facades and ground. Those with new buttons or features go to William's sessions. The checks and every speed limit stay |
| **Sze** (`szewong`) | Everything, with the same rights as Andy: Sze's own pull requests, everybody else's, and changes to the whole site. Sze's yes counts the same as Andy's and William's, also where a page here names only those two (William, December 29, 2026). Sze also looks after Vercel, which builds the site. The checks and every speed limit stay |
| **William** (`william-wei-zhu`) | Everything. Obvious screen changes and new gear go to him, Andy or Sze, and so do close calls that the six principles don't settle. Only he, Andy and Sze decide about secrets, costs and who may merge |

- **The scripts know people only by their username.** Trains and `npm run finish` read the usernames in this table, not GitHub's number for each account. If someone renames their account, or a deleted name is taken by somebody else, the table would count the wrong person. Change the table on the day somebody renames their account or leaves. The limit is small, because putting a status on a pull request needs write access to the repository, which GitHub gives to an account, not to a name.
- **Ben, Boxuan, Rafael, AnushkCoder, szewong and derlewis take cities and parks, and the few changes to a live place that still need a person** (William, December 27, 2026), such as one that Claude isn't sure about, or one with a detailed 3D model. All others [merge by themselves](#small-changes-merge-by-themselves), so leave them unassigned.
- **Claim it first.** Assign the pull request to yourself on GitHub before you start, so nobody reviews the same one twice. Skip one that is assigned to somebody else. **A city or a building doesn't have to wait for that person, though:** anybody whose row lets them clear it may approve it on `/dev/approvals-queue`, which shows whom it is assigned to. An app-level one stays with whom it is assigned to.
- **Everybody in this table decides about licenses and privacy,** in any pull request that their row lets them merge (William, December 31, 2026). "Licenses and privacy" below says how.
- **When you may land it, land it yourself** (Andy, December 31, 2026). Clear it for a train or press Go on `/dev/approvals-queue`, and don't ask Andy, Sze or William for a second yes. That includes a place that brings shared code for building maps (William, December 31, 2026). Hand one over only for what your row leaves out, and say which file or question that is. If it is only a drawing script that doesn't start with the place's name, rename it yourself.
- **Never merge your own.** Ask one of the others. Only Andy, Sze and William may.
- **First-time contributors go first.** Where you can, take a pull request from somebody with nothing merged yet before the others. This changes only the order: every rule on this page still applies. Among app-level ones, [Claude's order](#the-order-of-app-level-pull-requests) comes after this.
- **There is no limit for cities and buildings** (William, December 27, 2026). **Review at most 2 app-level changes a day from one contributor,** counting what all of us reviewed, merged or not, so everyone gets a turn.
  - **City:** a new place, or a change to a whole place, such as its streets.
  - **Building:** only buildings, landmark models or businesses in a place that is already live.
  - **App-level:** it changes the engine, the site or other code that every city uses, also when it comes with a city. Shared code for building maps that comes with a place doesn't count.
  - **When somebody has reached the limit,** their other app-level pull requests stay unassigned until the next day. That says nothing about their quality.
  - **Never sit idle because of the limit.** If nothing else is left for you, take one that is over, from a first-time contributor first. The limit doesn't hold back its merge either: a clear go is merged right away, without waiting for the next day.
  - **The limit doesn't count for Andy or Sze,** and William's own sessions may review over it. It is for contributors' turns, and he decides how many his sessions on his Mac take.
  - **To count,** this lists what somebody had merged today. Add the ones that we sent back with questions:

    ```sh
    gh pr list -R william-wei-zhu/opencities --state merged --author USERNAME --search "merged:>=$(date +%Y-%m-%dT00:00:00%z)"
    ```
- **Nobody holds a big pile.** William's orchestrator checks about once an hour while it runs, and moves work to whoever has time:
  - **How many you hold** follows your last 24 hours: about a sixth of what you merged, at least 2 and at most 8. What waits for its contributor doesn't count. The rest waits unassigned, and you get the next one when you finish one.
  - **No sign from you on GitHub for 4 hours,** such as a merge, a comment or a push: you get nothing new until you are back. That's fine, and you don't have to explain it.
  - **What you haven't started may move** to somebody else when you hold too many, or after 4 quiet hours. A comment or a commit from you shows that you started.
  - **What you started stays yours,** unless the contributor has waited 24 hours for your answer. Then somebody else goes on from your notes.
  - **To keep one,** comment "keeping this" on it. While it is assigned to you, nobody else can approve it on the page then. Start the comment with these words.
  - **Before you merge, check that it is still assigned to you,** and that nobody else has approved it.
- **Shared code, copyright and names** have rules of their own, in "What you can decide yourself" below.
- **Read every line of code before you run it on your computer or merge it yourself.** A Go on the [review queue](decision-cards.md#submit-on-the-page) relies on Claude's review instead. Whatever is on `main` runs when the site is built, and that build can read the site's secrets.
- **Everything on `main` goes live by itself,** but not at once. While the repository variable `SLIM_RELEASE` is `on`, the live site waits for the next [release](#the-release-branch), which comes at most every `RELEASE_MINUTES` minutes and after a full check. A change to shared code can take Vercel 25 minutes more. For a merged fix that can't wait, use the `publish-now` skill. You don't need an account or a key for Vercel or Cloudflare: the build sends the map files to Cloudflare by itself. A job makes a small copy of the version that goes live on the branch `slim`, and Vercel builds the site from that, so never push to `slim` by hand. [docs/shared-map.md](shared-map.md#storage-and-hosting) says how. If a merge breaks something, revert it on `main`, and the site goes back.

GitHub can't tell these kinds of change apart, so it lets everyone in this table push to `main`. Keeping to this is up to us.

## What you can decide yourself

**A clear go is merged, without asking anyone.** When a pull request passes every check and your recommendation is clearly go, merge it right away with the usual credit and thank-you, also when it changes the whole site. Every check stays: this saves only the wait for a yes. Bring William only:

- a no go. In a city or a building, first [fix what you can](#fix-it-and-merge-it). Otherwise ask the contributor right away for what they can fix, without waiting for him
- what "Always ask William" and "Flag these for William too" list below

**On a close call, decide by the six principles,** go with your own recommendation, and tell William afterwards. Ask him only when the principles don't settle it. Example: the Royal Yacht Britannia (#289).

Contributors shouldn't wait for an answer that you can give. These rules come from questions that reviewers asked William, so the same ones don't have to wait again.

**Shared code**

- **Merge it with the city, without waiting for William, Andy or Sze** (William, December 31, 2026), when all three are true: every live city stays the same until it is built again, you read every changed line, and a test covers it. A style or an option that only the new city uses needs no test. If a test is missing or something small is wrong, [fix it yourself](#fix-it-and-merge-it). Name the shared change in the thank-you. This is the code that turns open map data into places: `packages/opencities/src/builder/`, `src/plants/`, `bin/opencities.mjs`, the tests in `packages/opencities/tests/`, and `BUILDING.md`. The viewer in `src/engine/`, the site, the checks and the rules still need somebody with "Everything". Examples: trees that stay off sports pitches (#134), and where trees stand on wide town maps (#160).
- **A small change that live cities feel now** can go with the city too, when the full review passes, you compared at least one other live city before and after, nothing there looks or works worse, and it stays within every speed limit. Say in the thank-you what changed for every city. Examples: how people walk inside a courtyard (#129), and faster floors in sunken squares (#174).
- **Protect the speed.** A place that gets much more detail may open later. A shared change must keep the other cities within every limit. If one speed run fails, follow "Do each thing once" before you decide.
- **When two pull requests do the same thing,** compare them, keep the one that is faster and works for more cities, and tell both contributors why.
- **It is very clear** when the full review passes, other cities stay within every speed limit, nothing on the live site looks or works worse, and it can be undone by reverting one merge. If one of these is missing, or two reviewers disagree, it is a close call.
- **Always ask William** about a new dependency, a cost or a large download, secrets, and taking away something people use. Example: a new package for reading scans (#131).
- **Flag these for William too, even when every test passes:** an obvious change to what people see on the screen in the whole app, such as a new button or panel, because it can crowd the screen. And any new equipment or gear, such as a vehicle or something to carry or wear.
- **Something for one city only,** such as its night lights, goes ahead when every test passes and the recommendation is clear.
- **Shared code first, then the city** (William, December 27, 2026). When a new city brings a change to code that other places use, it is easiest to review that part as a small pull request of its own, with its test, merged before the city. Never send a city back only for this. A style or an option that only the new city uses comes with it, and so may a fix of a few lines that meets the three points above. The first part goes to William's sessions and doesn't count toward the limit of 2 app-level changes a day. A city that was open before this rule doesn't have to be split: go on as before, or split it when several cities clash over the same code. Example: the five English cities that all wait for the road heights in Birmingham (#599).
- **Split large engine work without asking.** When a city brings more than about 200 new lines in `packages/opencities/src/engine/`, ask the contributor to open a pull request for the city first, and one for the engine part, which gets its own review as a change to the whole site. Examples: Las Vegas (#97) and Copenhagen (#149).

**Licenses and privacy**

- **Decide these yourself,** in any pull request that ["Who can merge"](#who-can-merge) lets you merge, without asking William (William, December 31, 2026). Say in a comment what you decided and why, before you clear or merge it. If you aren't sure, ask another reviewer.
- **What is never allowed stays that way:** anything from Google, Apple or another closed map, a license that forbids commercial use or changes, and private names, phone numbers or email addresses.
- **A change to the whole site stays with William, Andy and Sze,** such as what it stores or sends about visitors, or the project's own licenses.

**Copyright and names**

- **When there is a real copyright doubt about a model, it gets a simple shape,** without asking William. This goes for a recent building and for a monument that may still be protected. In a city or a building you [make it simple yourself](#fix-it-and-merge-it). If even a simple shape would copy a statue or artwork, leave it out. `BUILDING.md` says what we found for each country. Examples: the Wawel Dragon (#174), and the Elisabeth Bridge and Liberty Statue (#164).
- **A detailed model that is already on the map isn't permission** to add more detail to it, or to make another one like it. Example: The Shard (#228).
- **A working ship in the UK may have a detailed model,** also when its designer died less than 70 years ago, because we read UK law as treating the shape of a useful object differently from a building. We checked only UK law. Example: the Royal Yacht Britannia (#289).
- **The outside of a place of worship goes ahead like any other building,** also while it is in use, without asking William or anybody there (William, December 30, 2026). If somebody there objects later, it becomes a plain block. Examples: Kodungallur (#1116) and Ponnani (#1117). Only [the inside](#the-inside-of-a-building) of one that may not welcome this goes to William.
- **CC BY is fine without asking,** in any version, for photos, data and 3D models. The credit names the maker, links the license and says what was changed. Example: Buenos Aires under CC BY 2.5 AR (#1004).
- **Photos under CC BY-SA are fine to look at and measure from,** and the model may be MIT, as long as no photo or texture is in it (William, December 30, 2026). Example: Mexicali (#1484). Data or a 3D model that is itself under CC BY-SA needs a decision from a reviewer, because what is made from it has to keep that license.
- **No business names or logos on buildings,** except where the signs themselves are the landmark, as "No ads or logos" in [STYLE.md](../STYLE.md) says.

**When something still has to go to William,** always give him all three, in plain words and in one place:

1. **Context:** what it is, with its name and number, and what changes for live cities
2. **Pros and cons:** what speaks for it and what against it
3. **Your recommendation**

Go on with everything that doesn't depend on the answer.

## Three kinds of pull request

Decide which kind it is before you start, because each has its own review.

| Kind | What it changes | How it is reviewed |
| --- | --- | --- |
| **A building** | One building, landmark model or business in a place that is already live, with no effect on anything else | Most [merge by themselves](#small-changes-merge-by-themselves), and nobody has to do anything. The others get [a short review](#the-fast-lane-for-buildings): read the change and clear it. Nothing runs on your computer. A cloud session can do it |
| **A city** | A new place, or a large change to a live one that doesn't [merge by itself](#small-changes-merge-by-themselves) | [Claude reads it first](#claude-reads-every-pull-request). Then [the review of a city](#the-review-of-a-city), which is short. Nothing runs on your computer. A cloud session can do it |
| **The whole site** | Code, or anything else that other places can feel | Claude reads it too. Every check under the six principles, on your own computer. Merge it when the recommendation is very clear, as "What you can decide yourself" says. Never review or merge it in a cloud session |

**Only a city or a building needs nothing run on your computer** (William, December 31, 2026). A change to the whole site keeps every check in the table, and so does the part of a city that other places use, except shared code for building maps.

When in doubt, take the slower kind.

### The review of a city

GitHub's checks and Claude's review, which looks at the map of a new place too, have to pass or leave it to a person, as for every pull request. A person still decides about every new place.

| What it changes | What you do |
| --- | --- |
| Only files in `places/` | Decide from its card on `/dev/approvals-queue`. It needs no session |
| Also the city's own files: its file for the builder, that file's data, its test or its drawing scripts | Read the new code, then approve it. Without a card, use `npm run review -- 31 --train`, which runs none of it |
| Also shared code for building maps | Read every line of it. When every live place stays the same until it is built again and a test covers it, clear it with the city. Nothing runs on your computer |
| Also anything else that other places use, such as the engine | That part gets the full review and the speed limits of a change to the whole site |

- **Always look at** privacy, licenses and copyright, and once at the pictures in the description.
- **Leave out** the tour, a walk, pictures of your own, the checks on your own computer, comparing heights and sources, and a look at the live page.
- **A small mistake on the map never sends a city back.** Merge it as it is. Something plainly broken, as in "Always stop for" above, has to be fixed first, and [you fix it](#fix-it-and-merge-it).

### Fix it and merge it

For cities and buildings, by reviewers who may merge them under [Who can merge](#who-can-merge). The goal is as little back and forth as possible: anyone can add something back later, with a source.

**When you aren't sure, take the doubtful part out and merge the rest.** Don't ask the contributor to find out.

| What you find | What you do |
| --- | --- |
| A name, phone number or email address that is private, or that may be | Take it out, as in [Fix a small privacy issue](#fix-a-small-privacy-issue) |
| A building or monument that may still be protected | Give it a simple shape, or take the model out so that its plain block stays. Leave a statue or an artwork out |
| A logo, or one model, picture or list without an open license | Take it out, with its credit |
| A landmark that is under the ground, can't be clicked or is in another town | Correct its height, or choose another well-known one that is on the map |
| A wrong number, name or link, such as the population of the whole district | Correct it from an open source. If you find none, take it out where the checks allow that |

**Send it back only for a clear rejection:**

- most of it is copied or traced from Google, Apple, Bing, Yelp or Tripadvisor, or its main data has no open license
- its code is unsafe
- it doesn't qualify as a place, or it is already on the map
- it is broken so badly that it has to be built again
- the contributor doesn't allow maintainers to edit the branch. Then ask for everything in one comment

**How to fix it**

1. **Look whether the contributor has already fixed it,** and start from the newest version.
2. **Change only what is needed.** Take a part out rather than make a new one.
3. **What may not be in the project may not be in its history either,** such as private details or something without an open license. If an older commit of the branch holds it, make one new commit, as in step 3 of [Fix a small privacy issue](#fix-a-small-privacy-issue). For anything else, add an ordinary commit.
4. **Don't comment on an ordinary fix.** The thank-you says what you changed and why, and how they can add it back. Only [a replaced branch](#when-you-replace-the-branch) gets a note before that.
5. **The new version needs its own checks and Claude's review.** Then clear it. Never merge over a failed check or another maintainer's open "changes requested". When you did what that maintainer asked for, show it to them, or to somebody with "Everything", to settle it.

**After every merge, of any kind:** check that the contributor is on https://opencities.dev/contributors, and that the thank-you comment is on the pull request. `npm run finish` posts it. Neither is ever skipped. The page updates itself, usually within an hour.

**A city or a building gets only these comments from a reviewer** (William, December 31, 2026):

- a clear rejection, with everything that is wrong in one comment
- the note about a replaced branch, below
- the thank-you with the certificate
- a short reason where this page or GitHub asks for one, such as for a license decision, or before you clear one that Claude wasn't sure about

#### When you replace the branch

This is for a branch whose older commits hold something that may not be in the project, so that it becomes one new commit.

- **Leave it alone while the contributor is still working on it,** such as when they pushed or wrote today that more is coming.
- **Keep them as the author, and keep their own pull request open.** Never close it and open one of yours instead: their certificate and their place on the contributors page come from the merged pull request.
- **Post this note once,** after the push and before you clear it, because a maintainer's comment afterwards takes the clearing back. Name only the kind of detail, never the detail itself:

> Hi @USERNAME, PLACE is nearly ready to merge. An older version on this branch still held KIND OF DETAIL, so we replaced the branch with one clean version. You're still the author, and this is still your pull request, so you'll get your certificate once it's merged and live. There's nothing you need to do. Please don't push your old copy. If you'd like to change more, start from the new version here.

## Start with one command

A city or a building needs this only with `--train`, or not at all: see [the review of a city](#the-review-of-a-city) and [of a building](#the-fast-lane-for-buildings). For the rest, `npm run review -- 31` does most of the checks: it makes a worktree in `../opencities-pr-31`, merges the newest main, runs every check, measures the speed if something shared changes, takes a picture of each landmark, flies the tour up to the badge, and writes one report in `.cache/review/31/`. It never pushes, merges or comments.

The report starts with what needs a person:

- **Shared by every city:** changes that other places can feel. "What you can decide yourself" says which ones you may merge. For a close call, decide by the six principles and tell William afterwards. Follow every function that a changed call reaches, because no check builds the other cities again
- **Phone numbers and email addresses** that mappers typed into a name, an address or a website
- **One sheet** with all the pictures, `sheet.jpg`

- **Data lane:** the pull request changes only places and documents. Read the report, look at its pictures, and merge.
- **Code lane:** it changes something that can run. The command stops before running anything and lists the files. Read them, then run it again with the `--read` it prints, which names the pull request's commit and the `main` you were shown. If `main` changed one of its files since, it shows them again and prints a new one. If the code would be useful without the place, suggest a pull request of its own next time.

**Compare the map with main:** `node site/scripts/scene-check.mjs 31` reads the place's `scene.json` at the pull request's commit and on main, and lists buildings that are gone, drawn twice, in the air, in the ground, in water or on a road, models that never reached the map, heights it doesn't draw, landmarks under the ground, bridges beside their road and steps in a track. It needs no worktree and runs nothing from the pull request. Look at each error and warning on the map before you send one back. It can't see how a place looks, a floor less than 1 m off the ground, or the detailed models in `near/`, so nothing found doesn't mean nothing is wrong. For a merged pull request, add `--main` with the commit before the merge.

**Keep what the contributor chose.** If the checks pass and nothing is wrong on the map, merge it as it is. Don't add optional extras, such as a missing Wikidata number, and don't hold a merge for them.

**Simple shapes are fine.** Don't model a landmark yourself or hold a merge because one is still a plain block. Fix a shape only when the map shows something wrong, such as a tower floating in the air. Suggest the rest as the contributor's next pull request.

## Finish with one command

**Tell your agent `/land 31`.** It checks that you may merge this one and that everything on this page passed for its newest commit. Then it clears it for the next [merge train](#clear-one-for-a-train) with `npm run finish -- 31 --train --at COMMIT`, or merges it with the command below while trains don't land yet, and does the steps after the merge.

**A second review by a model from another family is optional** (William, December 28, 2026), such as GPT for code that Claude wrote. It can help with a large or risky change, but nobody needs one to clear or merge. If there is one, read it and answer what it found.

When it is good, `npm run finish -- 31` does the rest. It merges the newest `main` in, checks again if anything changed since the review, merges with `--no-ff` and pushes. Then it waits until the live site has the merge, which the site says at `/api/version`, checks the live page and the certificate, waits for the checks on `main`, and removes the worktree, the branch and the report. If the site names a commit without the merge for 8 minutes, it stops, and you run it again later. That is normal while the live site waits for the checks on `main`: run it again about 20 minutes after the merge. If the site names no commit at all, it goes by the deploy and the live pages instead.

- Put your fixes in commits in the worktree first. They go in with the merge
- It thanks the contributor by itself once the live pages work, with links to their work and their certificate. `--thanks FILE` posts your own words instead, which is nicer when you changed something or have an idea for what they could do next
- `--trailer "Key: value"` adds a line to the end of the merge's message
- If it stops halfway, solve what it says and run it again. It goes on from where it was

It uses the address that git knows for the main repository, whatever you call it, so it also works beside your own fork.

It works for one full review at a time. Cities and buildings go [by train](#clear-one-for-a-train) instead.

## Several places together

Review several places from one contributor together. Take only as many as you can read carefully in one go. A change to a function that other places use goes alone.

Commands by hand on this page use `upstream` for the main repository, `https://github.com/william-wei-zhu/opencities`, because `origin` can be your fork. `git remote -v` shows its name. If it has none, add it once: `git remote add upstream https://github.com/william-wei-zhu/opencities.git`.

1. **Read every one first:** its description, comments, code, licenses, and anything private. If one has a problem, [fix it](#fix-it-and-merge-it). If it has to go back, leave it out and go on with the rest
2. **Clear each one** [for a train](#clear-one-for-a-train), or approve it on `/dev/approvals-queue`. The train joins them on the newest `main`, checks them together and leaves out one that fails, so nothing has to run on your computer
3. **After they landed,** see that the checks on `main` pass

## Small changes merge by themselves

William decided this on December 27, 2026: single buildings, and small features that touch only one place, go in by themselves once GitHub's checks and Claude's review pass. Nobody looks at them afterwards, and a shape that looks odd is no reason to. A job on GitHub does it while the repository variable `AUTO_MERGE` is `on`.

**They go in together, by [merge train](#merge-trains),** at least 2 minutes after the last one landed (William, December 28, 2026). Every push to `main` builds the site, and builds cost money, so all that are ready share one push. The job looks every 20 minutes, whenever `main` changes and whenever checks or a review finish, but no train leaves before the wait is over. While trains don't land, small changes go in without one, at most once an hour.

**It goes in by itself** when all of this is true:

- It changes only files in `buildings/`, `bridges/` and `businesses/`, `postboxes.json`, `SOURCES.md` or `LESSONS.md`, at most 40, in one place that is already live
- All three checks and Claude's review passed on its newest version, and it joins `main` cleanly. Another run of the same check that failed or isn't finished holds it back, and checks that ran for another pull request don't count. Neither do checks from before it was opened, checks from when it or another pull request of the same branch was meant for another branch than `main`, or a yes from Claude while two reviews of it overlapped. Ask for [a new review](#claude-reads-every-pull-request) then
- `main` hasn't changed, moved or renamed a file that it changes since it last took in `main`, not even for a while. Taking in the newest `main` clears this
- Joining it to `main` changes only files that GitHub lists for it, and deletes none. Only a pull request that takes back a merge may delete the files that merge added, when it is checked to be exactly that undo and goes alone
- It isn't a draft. Somebody's first contribution goes in like everyone else's (William, December 27, 2026)
- Nothing in it links to a closed map or site, has a phone number or an email address, or says that it is a private home
- No reviewer has commented on it, and it has at most 100 comments, so that the job can read them all

**Changes to a live place's map and facts go in by themselves too,** also large ones (William, December 31, 2026), once GitHub's checks and Claude's review pass. He chose that under [When to ask a person](#when-to-ask-a-person), which has the exact rules, and the page there shows whether it is still so.

**Everything else waits for a person:** new places, detailed 3D models and all code, also a place's own builder file and drawing scripts, unless [somebody chose otherwise for its kind](#when-to-ask-a-person). A maintainer's comment also holds a pull request back. Keep unfinished work in draft until its evidence is ready. Don't add `hold` for drafts, CI, review or speed. Reserve it for an exceptional stop with a [public reason, owner and release condition](decision-cards.md#on-hold). Take back any earlier train approval before releasing it.

**Afterwards:**

- **When somebody reports that something is wrong,** revert that one merge on `main`. Every pull request in a batch has its own merge commit, so the others stay. Then add the label `taken-back`, and tell the contributor kindly what to change
- **Two taken back among the last ten** stop the job, until somebody has improved the rules
- **The job thanks everyone right after the merge,** with a link to their certificate, before the change is live. The comment says that the links work soon, usually within the hour. When posting fails, a later round does it. It never thanks twice, and never for a change that was taken back. For every other merge, `npm run finish` or `npm run thank -- NUMBER` thanks people. They say that a change is live only when the live site has it, and otherwise that it will be soon

## When to ask a person

While the repository variable `RULES` is `on`, more than small changes can land by themselves. Which kinds do is chosen on [When to ask a person](https://opencities.dev/dev/approvals-queue/rules), or with "Don't ask me again" beside a Go on `/dev/approvals-queue`. **Only people who have "Everything" under [Who can merge](#who-can-merge) can let more land by itself,** or give Claude a sentence. Anybody who can write to this repository on GitHub can do the opposite: make a kind ask again, use "Ask me first", or take a sentence away. GitHub takes these from anybody who can write here, also without our page, so whatever reads the choices looks at who made each one. It doesn't change whose Go counts for what.

| Kind | What it changes | Until somebody chooses |
| --- | --- | --- |
| Small changes to one place | What the rules above allow | Lands by itself |
| The site's words by anybody, and guides by people who can merge everything | `site/src/i18n/`, except the lines about privacy, signing in, decisions and the prompts for coding agents. `docs/`, `README.md`, `BUILDING.md` and `STYLE.md`, except the pages that always ask, such as this one | Asks a person |
| Tests and drawing scripts, by people who can merge everything | `tests/` and `site/scripts/art/`, except the tests of whatever decides what lands | Asks a person |
| Detailed 3D models | `models/`, `near/` and `interiors/` of one live place | Asks a person |
| A live place's map and facts | Its other files | Asks a person |
| Site and map code, by people who can merge everything | `site/src/` and the builder in `packages/opencities/src/`. It also needs [the second read](#the-second-read) | Asks a person |
| New places, guides, tests and code by everyone else, and whatever always asks | Licenses, privacy, secrets, costs, new packages, sign-in, the viewer in `packages/opencities/src/engine/` (see [Speed](#3-speed)), and whatever decides what lands, such as this page and `site/scripts/` | Always asks a person |

- **The kind comes from the list of files,** never from the title or the description. One of several kinds needs all of them to land by themselves. One that deletes or renames a file or changes two places asks, and so does any file that `site/scripts/kinds.mjs` doesn't know
- **Everything else stays as for small changes:** GitHub's checks, Claude's review, `hold`, and that no maintainer has written on it. Only the limit of 40 files doesn't count. `site/scripts/by-rule.mjs` also looks inside: a link to a closed map, a phone number, an email address, a private home, a name or other text that `main` doesn't have in that place, a place's `maintainers` or code that reads the computer's settings asks a person. The page doesn't read files, so such a pull request is under "Automatic" for an hour, and then under "Needs a person"
- **New places always ask,** because no exact rule finds what goes wrong in them. In a trial on 160 merged places from December 25 to 28, 2026, 55 matched every exact rule once Claude's review, older rules on `main` and the place's own code were left out, and 18 of those still needed a change for copyright, privacy, looks, credit or facts
- **Guides, tests and code land by themselves only when their author can merge everything,** because people and coding agents run them, or do what they say, on their own computers. For the same reason, a change to a line of the site's texts whose name starts with `prompt` asks, whoever made it
- **When one is taken back,** its kinds ask again until somebody chooses again. Small changes don't, as before. Two among the last ten stop everything, as above
- **"Ask me first"** keeps a single pull request until somebody gives it a Go
- **"Only this question"** gives Claude one sentence, such as "A road that moves less than a meter is fine." Claude reads the newest 50 with every pull request. They never change what always asks
- **With `RULES` on, only [merge trains](#merge-trains) land anything by itself,** so `TRAINS` has to be `land`
- **Choices are kept as commit statuses** on the first commit of `main`, with who chose and when, because the site's app may write those and nothing else that fits. Nobody can edit or delete one. The newest counts, and one that isn't by a person, is by somebody who may not make it, or says anything unexpected means "ask". So do all of them when "Who can merge" can't be read, or when whoever chose is no longer in it

**To turn it on,** set `RULES` to `on` in the repository's variables. Vercel needs nothing: the page works wherever the site has its sign-in with GitHub. Any other value turns it off: everything lands as it does without them, and the choices are kept. The page can't read that variable, so it goes on showing the choices, and whoever turns it off has to tell the others. A train that has already started keeps the value it started with, so to stop a kind at once, choose "asks" for it on the page. Trains read that again right before they land anything.

## Merge trains

A merge train joins every small change that is ready, every pull request [whose kind lands by itself](#when-to-ask-a-person) and everything that a maintainer cleared, checks them together, and puts them on `main` with one push. It leaves with whatever is ready, even a single one. `site/scripts/train.mjs` holds the rules, and `site/scripts/run-train.mjs` runs them in three jobs. The first two are in `.github/workflows/train.yml`, and the last is in `fast-lane.yml` and `slow-lane.yml`:

1. **Compose** joins them on the newest `main`, one merge commit each. Each city or park is then checked by itself on that `main`, by `main`'s own code, and one that fails stays out, so a rule that is newer than its own checks doesn't stop the others. It waits while the checks on `main` itself fail, except for the one pull request that [takes back](#when-a-change-breaks-main) what broke them
2. **Check** builds the same train again and runs the same three checks as a pull request, except whose name is in `by`, because each pull request's own checks have said that. It is the only job that runs anything from a pull request, so it has no secrets. When a pull request or a whole train changes only guides, which are the `.md` files in the main folder, `docs` and `.agents`, the check `build` passes at once, because the site never reads those. `site/scripts/only-text.mjs` decides that. The other two checks still run, and [every place is built in full](#the-release-branch) before a release
3. **Land** asks GitHub again about every one of them, then pushes. `main` skips its own checks for the very version that a train checked, because they would only repeat it. The last line of the train's newest commit says so. If a check, a review, a label or a comment changed meanwhile, nothing lands, and the next train leaves without that one. It never forces, and it pushes only when `main` is still where it was while it asked

### Two lanes

Trains leave in two lanes, and neither waits for the other or starts over because of it (Andy, December 31, 2026). Scripts sort every pull request by what joining it changes. Nobody picks a lane, and the lane never decides whether a person has to approve something.

| | Fast lane | Slow lane |
| --- | --- | --- |
| What rides | Changes of places only, with their own file for the builder, its data, their own test and their drawing scripts. Shared code for building maps goes in the slow lane, also when a city reviewer cleared it | Everything else, and whatever takes a change back |
| What is built | The places that it changes, and one of each kind, as for a pull request | Every place |
| When it leaves | As soon as one is ready | When three are ready, or one was cleared an hour ago. One that no person had to clear, or that was in a train before, doesn't wait |

When one lane lands while the other is still checking, the second joins the new `main`, as described below. If it is done less than 2 minutes after the other one landed, it waits for those and then lands. Every place is still built in full [before a release](#the-release-branch).

### The rules

**The repository variable `TRAINS` decides what they do.** `land` lets them update `main`, `off` stops them, and without it they only report in the summary of each run what they would have landed. Until trains land, small changes still go in as described above, without a train. `AUTO_MERGE` stops both. To try one, start "Fast lane" or "Slow lane" by hand on GitHub: until trains land, that never pushes anything.

- **When `main` moves during the checks,** the same pull requests join the new `main` and still land, if they fit and every rule still holds (Andy, December 28, 2026). That exact mix is then checked on `main` afterwards, not before, just as when the job merged without trains. A bad mix could be live until somebody fixes it. One that no longer joins stays out, and so does one with a file that changed on `main` too or would come out differently than it was checked. The others land without it, and the next train checks the two edits together. Any other reason to wait, such as a new commit or the label `hold`, still stops the whole train
- **While the checks on `main` fail,** no train leaves or lands. The newest clear answer counts, also that of the full check before a release, because the newest commit is usually still being checked, or its checks were skipped. Only one train may go then: the pull request that takes back the merge blamed for this very failure, alone, and only while `TAKE_BACK` is `on`. Switching it off also stops one that is already open. It is checked like any train, and asked again right before the push. The App in `TAKE_BACK_APP` opened it, by GitHub's own record of the author. The checks of `main` are read again, and they still blame the merge that it takes back, for the same failed check and the same attempt of it. It is still the one commit that undoes that merge and nothing else. It lands only on the very version of `main` it was checked on, so if `main` moved, the next train checks it again. Only what these checks let through in the same try may land while `main` fails, never what a pull request's own text says, because anybody can edit that. Last of all, right before the push, the failed check is read once more: it must still be the same attempt, finished and failed. The pull request must still have the head that was checked, and the newest clear answer of the checks on `main` must still fail, because a newer version may have passed meanwhile. Fewer than two others may have landed within a day, counted by when they landed, or still be open. The list of checks on `main` is read last, after `main` and its pushes, and the answer comes from it alone. In that same last list, the failed check must still be the first failure after the newest version of `main` that passed, in the order of `main` and at the same attempt. Every push since that pass needs a finished, failed check. So a rerun started meanwhile, or a newer version that passed, stops it even when a later version fails too. Every other train needs that answer to pass. If anything is unclear, nothing lands
- **The next train leaves at least 2 minutes after the last one landed,** which is the owner's limit from above. Its checks then take about 10 to 15 minutes, so expect at most about four an hour in each lane. A direct merge doesn't start the wait again. The repository variable `TRAIN_MINUTES` holds the 2. Without it the wait is an hour, and `0` means no wait. Where the live site follows `release`, most landings still build the site once their checks pass, so keep the wait
- **When a train fails,** the others go on together, and the failed one is tried again by halves. When one of it gets a new commit or isn't cleared any more, the rest go with everybody again. Only one that fails alone twice within a day stays out, until it has a new commit or that day is over. A check that stopped or gave no answer never counts against anyone. When `main` itself breaks twice in a day before its own checks say so, a good one can stay out by mistake until that day is over
- **A pull request stays open until its train lands.** Then GitHub shows all of them as merged at about the same moment, and they are live a few minutes later, or once the full check passes if the live site [follows `release`](#the-release-branch). One that didn't make it stays open
- **One that conflicts** stays out of this train, and the others go on, unless a person cleared it and [the train can solve it](#when-a-cleared-one-conflicts). One that would land by a rule always stays out, and a person decides about it
- **A train never changes `.github/`, and never adds a symbolic link,** also not one that a person cleared. A person merges that. The one exception is a link from `.claude/skills/NAME` to `../../.agents/skills/NAME`, which puts our own skill where Claude Code looks for it. What a cleared one changes, and so who may clear it, comes from git, which lists every file and where a renamed one was
- **Every landed pull request gets a comment** that says a train landed it, and the label `merged-by-itself`. The rules above for changes that were taken back stay the same

### Clear one for a train

First `npm run review -- 31 --train` prepares everything to read, as the usual review does, but runs none of the pull request's code: no install, checks, site or pictures. What you read is the pull request's own commit joined with `main` by git alone. It refuses a worktree with changes or commits of its own, and a branch from before the file for each city, which its contributor brings up to date with `npm run split` first, since a train never moves those lines. Where it changes code, it lists the files and stops until you read them and add the `--read COMMIT:MAIN` it prints, the pull request's commit and the `main` it was shown with. When `main` has changed one of its files since, it shows them again and asks for a new one. It records which commit you read. Then `npm run finish -- 31 --train --at COMMIT` pushes nothing and runs none of its code either. `COMMIT` is the whole commit, all 40 characters, that you said yes to, and it refuses if the pull request is at another one, or if the review recorded another one. It checks that the files in the worktree are still the ones you read, and waits until the jobs places, tests and build of GitHub's own checks each ran and passed on that commit. One that was skipped or is missing doesn't count. A plain `npm run finish -- 31` never takes that record, because nothing ran: it needs `npm run review -- 31`. It marks that exact commit with the status `train`, which names #31, its address and the first 12 characters of the `main` you read it on, and the next train takes it, also when it is a city or code. `npm run finish -- 31 --not` takes that back until the train lands it.

- **Only people in "Who can merge" count,** and only those whose row starts with "Everything" for their own. Those whose row starts with "Cities and parks" clear only pull requests that change places, and for a place that they change, its own file in `packages/opencities/src/builder/cities/`, that file's data in `cities/data/`, and the drawing scripts in `site/scripts/art/` that start with its name (William, December 30, 2026). The place's own test in `packages/opencities/tests/` counts too: it has the place's whole name, such as `lyon.test.mjs` or `fr-lyon.test.mjs`, and tests that place's own file for the builder. A drawing script or a test whose name also fits another place just as well doesn't count. With a place they also clear the shared code for building maps, which "What you can decide yourself" lists, but never that code alone (William, December 31, 2026). Other docs, other scripts, the engine, workflows and anything else need somebody with "Everything". A row that starts with other words clears nothing. Every train reads the table again on the exact `main` that it pushes onto, so keep its form: the name in bold, then the username in code, and those first words
- **When an agent clears it under a standing yes,** without asking about this very commit, the pull request has to say so, because nobody else can see that conversation (Andy, December 29, 2026). Right before it clears, the agent comments whose yes it was, the whole commit, and how each condition of that yes holds for it. The [`land` skill](../.agents/skills/land/SKILL.md) says how
- **To clear one from the page,** sign in on `/dev/approvals-queue`, choose Go and press Submit. It sets the same mark in your name, for the same people and by the same rules below, but it doesn't ask for `npm run review` or whether anybody read the change (Andy, December 30, 2026). See ["Submit on the page"](decision-cards.md#submit-on-the-page)
- **To have an agent clear several that got a Go there,** save the copied JSON and run `npm run decided -- decisions.json`. It says which of them may be cleared, which you have to read first and which it leaves alone, and with `--go 31@COMMIT` for each one that you mean, it says on the pull request whose Go it was, runs the same `finish` command, and takes its own mark back if somebody stepped in meanwhile. It changes none of the rules here. See "Land what got a Go" in [decision-cards.md](decision-cards.md#land-what-got-a-go)
- **A mark counts only for the pull request that it names,** and only on a commit that no other open pull request has as its newest. `npm run finish` refuses to clear such a commit
- **Any other `train` status takes it off the train,** whoever set it. Anyone who may write statuses could take one off this way, but never put one on, so that is the safe side
- **What you read stops counting once `main` changes one of its files.** That is asked when you clear it, when a train leaves and when it lands, also for a change on `main` that was taken back. A branch that only took in the newest `main` before it landed didn't change those files, so it doesn't count. Its files include those that joining it changes: where `main` renamed a file it edits, git carries the edit along, and the new name counts too. It then waits with "main has changed FILE since someone read it". Review it again with `--train`, and clear it again. A mark without the `main` that was read, or one that names no single commit on `main`, counts as no mark
- **Two kinds of change on `main` ask for no second reading** (Andy, December 30 and 31, 2026). `main` now holds the very same file as the pull request, as when two of them share a script. Or `main` changed another part of the file: the two edits join cleanly, and the pull request still adds and takes away exactly the lines that were read. The train runs its checks on the result. Two such edits could still contradict each other or look wrong together, so mend that when you see it. Files that decide what lands and who may land it are always read again: every page in `docs`, the workflows, the skills, the scripts except the drawing ones, the site's tests, sign-in and the pages of `/dev`. `decides` in `site/scripts/kinds.mjs` has the list
- **One that someone read waits when an earlier one in the same train changes one of its files,** since landing after it would change what was read. That is asked when the train leaves and again when it lands. It goes in a later train, and is then read again. The two kinds above don't make it wait
- **A new commit isn't cleared.** Neither is one where a maintainer commented, or anyone else wrote a review, after the clearing, or changed what they wrote before. Look at it, then clear it again. The label `hold` stops it too
- **All the other rules stay:** it is open, no draft, has no conflict that the train can't solve, no maintainer still asks for changes, and its checks passed. Only the limits for small changes don't count, because you looked at the files
- **Claude has to be done with that commit,** except in William's own pull requests that he clears himself (William, December 31, 2026). Those need GitHub's checks and every other rule here, but don't wait for Claude's review. For all others, only where it read everything and said "Claude isn't sure, so a person decides" is clearing it afterwards your decision. Where it found something to change, couldn't read or review it, or gave no answer, clearing doesn't help. Get a new answer from Claude, or if it is wrong, say why in a comment and merge with `npm run finish -- 31`
- **Your fixes have to be in the pull request.** A train doesn't see commits in the worktree, so the command refuses until you push them to its branch
- **While `TRAINS` isn't `land`,** a cleared one only shows up in the report. `npm run finish -- 31` still merges it
- **Code that goes by train needn't run on your computer.** GitHub's checks and the train's own check run it in a container, so `--train` reads its diff and runs nothing. Run it yourself only after reading it
- **After a review with `--train`,** the worktree holds what you read, without a branch. `npm run review -- 31` puts it back on `review-31` at the pull request's commit, unless it holds changes or commits of its own. Git never overwrites a file that it ignores there, and the command stops instead
- **After it landed,** run `npm run finish -- 31` for the rest
- **Without `--train`,** `npm run finish -- 31` also stops when `main` has changed one of the files of code that you read, and asks for a new review. It does the same when a commit made after the review adds or changes a file that can run, also after a review of data alone. Neither the review nor finish lets git overwrite a file that is ignored or not yet added, or the folder that holds one: they stop before the merge instead. Only build output in `packages/opencities/dist/` may go

### When a cleared one conflicts

A Go counts in spite of a conflict with `main` (Andy, December 30, 2026). Most are small: two cities each add their own line to the same list. `solved` in `site/scripts/train.mjs` joins those, and the checks of the train then run on what comes out.

- **It keeps both sides, `main`'s first,** and only where both added lines at the same spot. An edited or removed line, two lines that name the same thing, and every file other than code and guides stay out, because a map or a list in JSON can be readable and still wrong
- **For every other conflict, an agent merges `main` into the branch,** keeps both sides' intent, runs the checks it touches and pushes to the contributor's branch, if they allow edits by maintainers. That is a new commit, so it needs its checks and Claude's review again
- **The Go goes along to that commit** when nothing but the conflict changed. The agent clears it as under a standing yes: it comments whose Go it was, for which commit, and what it solved. If it changed anything else, a person decides again

## The release branch

`release` is the newest version of `main` whose checks passed: its "last known good" version. Everything lands on `main`, and a job moves `release` forward after the full check. [Chromium](https://chromium.googlesource.com/infra/infra/+/main/infra/services/lkgr_finder/__main__.py) keeps such a branch, and [Mozilla](https://wiki.mozilla.org/Tree_Rules) and [Google](https://abseil.io/resources/swe-book/html/ch23.html) work in a similar way. **The live site follows it only while the repository variable `SLIM_RELEASE` is `on`.** Otherwise it follows the newest `main`, passed or not.

- **It runs while the repository variable `RELEASE` is `on`.** Otherwise it only says in the summary of its run what it would do. `site/scripts/release.mjs` has the rules, and `node site/scripts/release.mjs` shows the same on your computer
- **One full check for each release.** Merge trains check what they put on `main`, but only the places that they change, and they reuse the places that Vercel made. So 25 minutes before `release` may move, the job asks for the workflow "Full check" on the newest version. That checks every place and builds all of them from nothing, in about 20 minutes. A version that no train had checked, such as a merge by hand, gets the same checks right after its push, so it can go out without another one. A mistake that only the full check finds shows up at the next release, not after its merge. The job asks for it at once when `main` fails and something newer landed, because trains wait until `main` passes. To look sooner, start "Full check" on GitHub by hand
- **It only goes forward,** to a version that is on `main` and whose own checks there passed. A check that was skipped, stopped or gave no answer isn't a pass. Never push to `release` by hand
- **Vercel never builds `release` itself.** It builds `slim`, a small copy, and `site/vercel.json` turns builds of `release` off. With `SLIM_RELEASE` on, the same job copies `release` to `slim` after moving it. [How to switch that on, and back](shared-map.md#publish-only-versions-that-passed). To make it move less often, set the repository variable `RELEASE_MINUTES` to the least number of minutes between two moves. With it set, nothing moves until GitHub's list of pushes shows the last move. A job that comes up to 8 minutes early waits and then looks again. Without it, or with `0`, nothing waits
- **When a version fails,** `release` stays where it is until a newer one passes. If nothing passes for an hour after a failure, or no full check gives an answer twice, the job opens an issue that names the first version that failed. Fix or revert that one on `main`, unless the job [does it by itself](#when-a-change-breaks-main). The issue closes by itself once `release` has moved. A check that somebody stopped blames no version: start "Full check" again

## Watching the live site

Merge trains don't open the live site, so a job does. It opens https://opencities.dev in a real browser after a new version is live, which [/api/version](https://opencities.dev/api/version) names, and a few times a day. `site/scripts/live-check.mjs` has the rules.

- **It runs only while the repository variable `LIVE_CHECK` is `on` or `dry`.** With `dry` it only says in the summary of its run what it found. To switch it off, delete the variable
- **It looks at the home page and three cities,** one of them without hills. Each page has to answer, throw no error, load the map's files and draw a picture that isn't blank. It clicks nothing and never judges speed, because GitHub's machines have no graphics card
- **A page is broken only when two looks say so.** A crashed browser, a lost network or being turned away is GitHub's problem, not the site's, and then nothing is written. After three runs in a row that couldn't judge the site, the run fails
- **While the site is broken there is one open issue,** "The live site is broken", with the live version, the last version that worked, what failed and how to go back. It closes by itself once the site works again. To hear of it, watch this repository's issues
- **It never undoes, merges or deploys anything.** A person goes back, as the issue says
- **It isn't counted as a visitor.** The browser asks only for the site's own pages and files and for the places, never `/api/` or the visitor counter
- **It starts after every "Release",** and waits up to 46 minutes for that version to go live, because Vercel stops a build after 45. If it doesn't come, the run shows a warning. Without `SLIM_RELEASE` it doesn't wait
- **It can be late or miss something.** When nothing new goes live, only its timer starts it, and GitHub often starts timers hours late. A version that was live for only a short time may never be looked at
- **To run it on your computer:** `node site/scripts/live-check.mjs`, with `--site http://localhost:3517` for a local copy and `CHANNEL=chrome` to use your own Chrome

## When a place leaves a shared style

A pull request that gives a place its own style can leave one other place alone on the old shared style. The checks on `main` would then fail for that other place, not for this one. So the pull request's own check fails first and says what to do. If that check is wrong, set the repository variable `STYLE_CHECK` to `off`, and it only warns. GitHub gives no variables to a pull request from a fork, so there it always fails.

## When a change breaks main

When the checks of `main` fail, a job looks for the merge that broke it and takes that back, so `release` can go on. `site/scripts/take-back.mjs` has the rules. It looks after every check of `main`, also the full one before a release, and twice an hour, and does one step each time.

**How it finds the merge:**

1. **It starts the failed checks once more.** Only clear signs that the code failed count, the same ones twice on the same version: a test whose own assertion or plain error failed and whose report is complete, the errors that `npm run check` and `npm run neighbors` print, and errors of the compiler. It reads them in the logs. Any job that was stopped or ran out of time, a report that was cut off, an error line from the runner anywhere in the log, a test that was killed or ran out of time or memory, a network error, a runner that went away, or anything else blames nobody, and a person looks
2. **If several merges landed between two checks,** as between two full ones, it tests the one in the middle with the workflow "Check one version", until one is left. That workflow has other check names, no keys and no cache, so it can't let a pull request in or change what `main` uses. Only the runs that this job asked for, for this attempt of the failed check, count
3. **It tests the version before once more.** If that fails now too, something outside the change broke
4. **If a newer version passes in the meantime,** nothing is taken back

**Then it opens a pull request that undoes the whole merge.** That gets the same checks as any other, and it lands only with a merge train, never one by one. Once the checks on `main` pass again, because a later attempt passed or the failure went away, nothing needs taking back: it stays out of every train, and a person closes it. The job never pushes to `main`, and it looks at `main` once more just before it opens the pull request. Once it has landed, the job adds the label `taken-back` to the original and tells the contributor kindly what failed and how to bring it back, naming the commit that took it back. If someone changed the pull request, it does neither and asks a person. If someone edited the first line of its text, which says what it took back, so that it is missing, incomplete or names another pull request than its branch `take-back/<number>`, the job never guesses: it asks a person once in a comment on that pull request itself, and nothing more is taken back until a person has looked. Such a pull request doesn't land by itself either: it has to stay the one commit that the job made, with a text that nobody edited. Just before it lands by itself, later work on `main` is looked at once more, as below.

**It leaves these to a person,** and says why in the issue "The release branch is stuck":

- A push that isn't a plain merge of one pull request, such as a direct commit or a branch that was brought up to date and pushed as `main`
- A change to `.github`, and anything that takes something back itself
- Any later version of `main`, unless the merge changed only one place's own folder and the later ones only the folders of places whose maps don't overlap it, as `npm run neighbors` decides. It compares the maps on `main` and after the take-back, because taking a change back can make a map larger again. Later work may build on it. A place that it can't read counts as overlapping
- A merge that git can't undo cleanly, or one whose files later work changed, moved or removed
- A list of runs that it couldn't read in full
- A third one within a day, counted by when the others landed, or a second one while the first is still open. Only the App and the branch `take-back/<number>` in this repository say which ones count, because anybody can edit the text of a pull request. This is asked again right before one lands
- A confirmed slowdown, once the timing can show one: it will be reported, and a person decides

**To switch it on,** a maintainer does this once:

1. **Set `RELEASE` to `on`,** because the job reports in the issue that the release job opens
2. **Make a GitHub App** that may write contents and pull requests, and install it only on this repository. GitHub holds back the checks of a pull request that a job opens with its ordinary key, so the job needs its own. Don't let the App push past the rules of `main`
3. **Put its id in the repository variable `TAKE_BACK_APP`,** which also tells the merge trains whose pull request may mend a failing `main`, and its private key in the secret `TAKE_BACK_KEY` of the environment `merge`
4. **Set the repository variable `TAKE_BACK` to `on`.** Any other value switches it off: then it only says in the summary of its run what it would do, and no pull request that takes something back lands, also one that is open already. A job reads it when it starts, like `TRAINS` and `AUTO_MERGE`, because the workflow's own key can't read the repository's variables: turning it off stops the next job, and cancelling the running auto-merge run stops one that is landing already. Without the App, it still finds the merge and asks a person to take it back

## Claude reads every pull request

Every ten minutes and whenever `main` changes, a job on GitHub lets Claude read the new versions and shows the answer as the check `claude-review`. [.github/claude-review.md](../.github/claude-review.md) says what it looks for, with a part of its own for small changes, for cities and for the whole site. To change what it looks for, change that page. Haiku reads all of them, to keep the cost low. It only gives a first direction on changes to the whole site, because those also get a full review on William's Mac or by Andy.

**The map of a new place is looked at too,** by `site/scripts/scene-check.mjs`, which costs nothing. What is most likely a fault, such as a landmark under the ground or a crane in the air, stops the pull request and goes back to the contributor. Its warnings stand in the same comment under "For the reviewer", because many good places have some. On the 75 places that merged from December 29 to 31, 2026, it found no such fault and gave warnings on about half. If it couldn't run, the comment says so, and you start it yourself.

A second, deeper reader that also runs the code is a trial, and it is off. It changes nothing on GitHub. See [deep-reader.md](deep-reader.md).

| What the check shows | What it means |
| --- | --- |
| Green tick | Claude found nothing to stop it |
| Red cross, "Claude found something to change" | The contributor changes it, or answers that Claude is wrong. In a city or a building that you are on, [fix it yourself](#fix-it-and-merge-it) |
| Yellow dot, "Claude isn't sure, so a person decides" | A person answers the question in its first finding, such as a source without a license. A phone number or an email address in the map data shows up here too, and [the reviewer takes it out](#fix-a-small-privacy-issue). Size, a walk that nobody took yet or "somebody should look" is no such question. Don't wait for the dot to change, because it stays until there is a new version |
| Yellow dot, "Claude is reading it" | Wait a few minutes |
| Yellow dot, "Two reviews answered at once, so Claude reads it again" | Wait for the next round. Nobody has to start it |
| Red cross, "Claude couldn't …" | Claude couldn't read some files or gave no answer, so a person decides. Clearing it for a train doesn't count then: a person merges it with `npm run finish -- 31` |

- **Small changes to one place** go live by themselves only when it passes
- **When it stops a city or a building, you don't need to look at it.** Claude's comment tells the contributor what to change, and the pull request comes off your list, unless you started on it or claimed it. It comes back when a new version passes, when Claude isn't sure, or when the contributor answers that Claude is wrong. It is never closed for this
- **When it passes or isn't sure, it is a second pair of eyes.** You still review it, and you decide. When Claude is wrong, say so in a comment and go on
- **It reads a long pull request in parts,** of about 85,000 tokens at most, because above 100,000 every token costs five times as much. It passes only when every part does. A mistake that shows only when two parts are read together can slip through, so look for those yourself
- **It reads text only,** so it never replaces a look at the map
- **It also says which app-level pull requests go first.** See [the order of app-level pull requests](#the-order-of-app-level-pull-requests)
- **It can write a decision card too,** for pull requests that a person decides about, while the repository variable `DECISION_CARDS` is `on`. The card is marked as Claude's on `/dev/approvals-queue` and changes nothing about the check or what may merge. See [decision-cards.md](decision-cards.md#cards-by-claude)
- **To run it again,** open "Claude review" under Actions and type the number
- **When it can't answer,** nothing breaks: the pull request waits for a person

### The second read

While the repository variable `SECOND_READ` is `on`, a stronger Claude, Sonnet, reads some code again once the first read has passed, and shows its answer as the check `claude-second-read`. Site and map code [lands by itself](#when-to-ask-a-person) only when both passed the same version. Anything but a pass leaves it to a person, who can still give it a Go.

- **It reads only what could land by itself:** site and map code by somebody who can merge everything, in a pull request that is open and no draft. It does so also while nobody has chosen that site and map code lands by itself, so turn it on only when you want that
- **It costs up to about $0.72 for each version,** with at most 10 in one round. We expect about $50 to $100 a month
- **It needs `on` in the repository's variables and in Vercel,** where the page reads it. Without it, the page says that site and map code asks a person

### The names of homes

Claude doesn't look for private homes, because it can't tell a family's name from a shop's or a building's. "Keep private homes out" in [AGENTS.md](../AGENTS.md#keep-private-homes-out) stays the rule: authors read the new names that `npm run ready` lists, and a reviewer who sees a home that says who lives there takes it out, as below.

### Fix a small privacy issue

This is for cities and buildings, by reviewers who may merge them under [Who can merge](#who-can-merge). If you aren't sure whether something is private, take it out: the building stays on the map, and anyone can add its name back with a source that shows it is public. Ask the contributor only when they don't allow maintainers to edit the branch.

1. **See whether the contributor has already fixed it,** and start from the newest version.
2. **Take it out of the files.** For a home, follow "Keep private homes out" in [AGENTS.md](../AGENTS.md#keep-private-homes-out), its map id under `private` included. For a phone number or an email address, take out only that and keep the rest of the address.
3. **Look at the older commits of the branch too.** If one of them holds it, a merge would keep it in the project for good. Then make the branch one new commit on the newest `main`, with the contributor as its author. Compare it with the version before: only your fix and what is new on `main` may differ. Keep the old commit on your own computer until the merge, and push with `--force-with-lease`, never with `--force`.
4. **Never write the name, number or address** in a commit message or a comment. Use the map id.
5. **Say in the thank-you what you changed.** If you made the branch one new commit, post [the note about a replaced branch](#when-you-replace-the-branch) before you clear it.
6. **The new version needs its own checks and Claude's review,** like any other new commit. It merges only when the whole review is good.

[Fix it and merge it](#fix-it-and-merge-it) says what to do about a license, a copyright doubt or anything else.

## The fast lane for buildings

**This is only for buildings that didn't [merge by themselves](#small-changes-merge-by-themselves):** one that Claude isn't sure about, one with a detailed 3D model, or one that a person has started on. If Claude found something to change, wait for the contributor instead.

**Nothing runs on your computer** (William, December 31, 2026: "I just don't want any local run"). GitHub's checks and Claude's review have to pass, or leave it to a person. Then you read the change and clear it, and the [merge train](#merge-trains) checks everything on board once more.

- [ ] Read the description, and the names, notes and sources. "Always stop for" above still counts
- [ ] Look once at the pictures in the description, if it has any
- [ ] When something is wrong, [fix it yourself](#fix-it-and-merge-it)
- [ ] Approve it on `/dev/approvals-queue`, or [clear it for a train](#clear-one-for-a-train): `npm run review -- 31 --train`, then `npm run finish -- 31 --train --at COMMIT`

Leave out the speed test, the tests on your own computer, pictures of your own, opening the site, and a look at the live page. A shape that looks odd is no reason to wait.

**One landmark's 3D model counts as a building** when the pull request changes only that landmark: its files in `models/` and `near/`, its own lines in `scene.json`, `facts.json` and `place.json`, and its license notice in `SOURCES.md`. Compare `scene.json` with `main` too, to see that only that landmark's blocks left. `node site/scripts/scene-check.mjs 31` does that and runs nothing from the pull request.

`npm run review -- buildings` still checks all the waiting ones together on your own computer, with pictures. Nobody has to use it.

## The inside of a building

An inside is reviewed like the outside, under the [six principles](#our-six-principles). Give each one its own review, not the fast lane. `npm run review -- 31` lists the `.glb` model as a file that can run, because it isn't one of the data files it knows. `npm run check` reads it, so read the rest and go on with `--read`. [docs/interiors.md](interiors.md) has the rules for contributors.

**Law, privacy and politics.** If one of these fails, don't merge.

- [ ] Open the `public` page. It says that anyone may visit this room, and it is the building's own page or an official one
- [ ] Not a home, hotel room, staff or service area, police station, prison, embassy or military building
- [ ] Nothing shows security: guard posts, cameras, safes, secure rooms or escape routes
- [ ] No flags, national emblems, party symbols, slogans, portraits of leaders or country names
- [ ] No art that may still be protected, and no logos, ads or people's names
- [ ] Every source may be used, has its credit in `SOURCES.md`, and the model has an open `license`. Plans marked private or confidential are never used
- [ ] No pictures were copied or traced from Google, Apple, Bing, Yelp or Tripadvisor

**Speed.** `npm run check` holds each inside to 2 MB, 60,000 triangles and 4 lights at one time of day, with no pictures. Never raise a limit to let one in. It loads only when someone goes in, so a pull request with only insides needs no speed test.

**Walk in,** on a computer, and on a phone if you can:

- [ ] **Go inside** shows on every side of the building, the room appears within a few seconds, and walking stays smooth
- [ ] Walls and columns stop people, all three views work, day and night, and **Go outside** brings them back to where they went in
- [ ] It looks like the real room, with nothing plainly wrong

**Ask William** when the building's ownership, history or use is disputed or politically sensitive, or when a place of worship or memorial may not welcome this. A question about a license or privacy is [yours to decide](#what-you-can-decide-yourself).

## A pull request that waits for its contributor

A place stays claimed while its pull request is open, so one that stands still keeps everyone else from it.

- **First see whether you can [fix it yourself](#fix-it-and-merge-it)** in a city or a building. Most of the time you can.
- **When the next step is the contributor's,** write what you need in a file outside the project and run `npm run back -- 31 note.md`. It works from the cloud too. It writes a review that asks for changes and adds the label `waiting-on-contributor`, which starts the week. "Send back to author" on `/dev/approvals-queue` asks for changes too, without the label.
- **Never only write a comment.** To the queue it is only an answer, so the pull request stays under "Needs a person".
- **Don't send it back while the next step is yours,** such as a speed test or a look at the map.
- **Any answer takes the label off:** a comment, a review reply, a push, an edit of what they wrote before, or opening the pull request again. Once it is your turn to wait again, add it again, and the week starts over.
- **A push by somebody else counts too,** so add the label again after you push to their branch.
- **After 5 days** without an answer, a comment reminds them. **After 7 days,** and never less than 2 days after the reminder, the pull request is closed with a comment, and the place is free. Nothing is deleted, and they can reopen it if nobody else has started.
- **It only closes a pull request of a city or building:** one whose files are all in `places/`, `site/scripts/art/` or `packages/opencities/src/builder/cities/`.
- **When GitHub doesn't say when the newest commit was pushed,** as with a push while the branch conflicts with `main`, it never closes by itself. The log of the run says "unsure", and a person decides.
- **To stop the clock,** remove the label.

`site/scripts/stale.mjs` does this once a day, while the repository variable `STALE` is `on`. Otherwise it only says in the log of its run what it would do, and `node site/scripts/stale.mjs` shows the same on your computer.

## Do each thing once

Don't repeat what the command already did:

| Step | How much, except for a city, whose [review](#the-review-of-a-city) is shorter |
| --- | --- |
| The pictures in the report | Look once at the sheet, and at a single picture only when something on it looks odd. The command flies the tour, so open Chrome only if it fails, or the change touches the tour or the viewer |
| Speed | Follow ["Speed test needed?"](#3-speed) for opening times. One run over a limit on the project's Mac mini counts. Report it, don't repeat it until it passes. A run on someone's own computer, including one by `npm run review`, doesn't decide |
| Checks before the push | Skip them if they passed on a `main` from the last hour and the newest `main` merges without conflicts. GitHub runs them again on `main` after a push by hand |
| Names of private people | Act on one you notice, and [fix it yourself](#fix-a-small-privacy-issue). Don't search the files for them. The command finds phone numbers and email addresses |

Never skip these: reading code before it runs, the automatic checks, and one look at the pictures.

## Ask GitHub sparingly

GitHub answers about 5,000 requests an hour for each account, and fewer when many come at once. Every session and script that uses your account shares that. On December 27, 2026, five sessions together asked so much that GitHub refused some of them, and merges had to wait.

- **Don't use `gh run watch`.** It asks every 3 seconds. Look with `gh pr checks NUMBER`, and wait at least a minute between two looks
- **Use `gh pr view`, `gh pr list` and `gh pr checks` before `gh api repos/...`.** They mostly use a second counter, which is nearly always free
- **Ask for everything in one request,** such as `gh pr view NUMBER --json title,state,files,comments`, instead of one request for each thing
- **Read files and history with git:** `git fetch` once, then `git show` and `git log`. That doesn't count
- **When GitHub refuses,** do something else for 10 minutes. Don't try again in a loop. `gh api rate_limit` shows what is left and costs nothing
- **A script that waits for something** asks at most once every 30 seconds, and stops after a set time

## The order of app-level pull requests

An app-level pull request says which of [our five KPIs](../CONTRIBUTING.md#what-happens-to-your-pull-request) it moves, or that it is other maintenance. Claude checks that against the change, puts a label on it and gives the reason in its comment. Take them in this order, the oldest first in each group:

| Label | What it is |
| --- | --- |
| `goes-first` | It clearly moves a KPI, repairs something that is broken for people now, or closes a security or privacy gap |
| No label | Other maintenance, and everything that Claude hasn't read yet |
| `goes-later` | It moves the KPIs only in passing or not at all, or has many problems or risks. A big migration isn't a risk only because it is big. A repair, security or privacy never lands here |

- **First-time contributors still go first,** whatever the label. Among several of them, the label decides
- **It changes only the order.** The check `claude-review`, what may merge and the limit of 2 a day stay as they are. A missing or wrong claim never stops a pull request, and naming more KPIs doesn't help, because the change itself decides
- **Cities, buildings and changes to how the map itself looks or works** get no label. Andy takes the look of the map, as before
- **To see them:** `gh pr list -R william-wei-zhu/opencities --label goes-first`
- **When Claude is wrong,** change the label. It stays until Claude reads a new version

## The order of work

The checks themselves are under "Our six principles".

1. **Pick one.** First-time contributors first, then [Claude's order](#the-order-of-app-level-pull-requests) for app-level ones, then the oldest open pull request: `gh pr list --state open --json number,title,createdAt --jq 'sort_by(.createdAt)'`
2. **Read before you run.** Read the description, and every change outside `places/`. See what changed in the rules since the branch started: `git fetch upstream main && git diff $(git merge-base upstream/main <branch>) upstream/main -- AGENTS.md BUILDING.md`
3. **Merge `main` into it, in a separate worktree.** Fix conflicts by keeping both sides' intent. Run `npm ci` in the worktree, because a link to another folder's `node_modules` tests that folder's code instead
4. **Run the checks and look at the pictures.** For a city or a building, do only [its own review](#the-review-of-a-city), also instead of step 3. Bring it up to today's rules where `npm run check` fails. Its warnings and ideas can wait
   - If the pull request improves a place that is already live, look only at what it changed
   - The contributor's before and after pictures show that a shared change leaves other places as they were. Open another city yourself only when they are missing or look wrong
   - Don't write extra tests for something the pull request's own tests cover. If something odd happens, try it once more first
   - An inside is of a public place: open its `public` page, and see that it says anyone may visit. The model shows no staff, security or private rooms. See [interiors.md](interiors.md)
5. **Merge.** Push the fixes to the contributor's branch, so the pull request stays theirs. Only the people in "Who can merge" can update `main`. Use `/land` or `npm run finish`, or merge locally with `--no-ff` and push from your own account
6. **Finish.** Follow "After a merge" in [AGENTS.md](../AGENTS.md): check the live site, thank the contributor and clean up. Thank them as soon as the live page and their certificate work. The check on `main` takes about 3 minutes and repeats what already passed, so look at it last, before you clean up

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
