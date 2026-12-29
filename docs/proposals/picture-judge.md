# A picture judge: what a vision model sees in our review pictures

**In short:** a vision model, shown only our own pictures of the map, often doubts a picture when a fault fills it: a false hill, a grey block in a river, or a slab across a facade. Most faults that maintainers found were not in the picture at all, though: of the 26 faulty targets I looked at, only 7 show their fault plainly. Counted loosely, as "some fault named somewhere on the target", both models flagged 5 of those 7. Counted strictly, as "both models give the same name on the same picture", they flagged 2. Across every target, the loose count flags 27–37% of faulty targets and 20% of fine ones, and the strict count flags 20% of faulty targets and 2% of fine ones. So a picture judge can add a doubt to a pull request, with the picture it doubts. It can't clear a place, and it can't take the place of someone who looks.

This is a trial. Nothing here changes the site, the checks or the review.

## What was tried

1. **Targets.** We went back through merged pull requests to commits where a maintainer had named a fault seen by eye. That gave 122 targets in `picture-judge/targets.json`:
   - 42 **faulty**: the fault, at the commit that had it.
   - 35 **after**: the same spot after its fix.
   - 45 **fine**: landmarks from other places where no fault had been reported. Nobody checked them again, so a flag on one is not always a mistake.
2. **Pictures.** A job in a separate test repository checked out each exact commit, kept only that place, and took two or four framed views of the target at 1024×640, using Linux with software graphics. The job is `picture-judge/shoot.mjs.txt`. It made 226 pictures covering 118 targets:
   - Two targets had no spot on the map at their commit.
   - Two more found their spot, but their screenshots failed without an error.
3. **Blind judging.** The pictures got random names (`blind.py`) and were cut into 12 batches. Each judge was shown nothing but its batch and the rubric in `picture-judge/rubric.md`, which names ten faults and asks for JSON. Two models judged: `gpt-6-sol` and `claude-sonnet-5.6`. Each read every picture three times, and every reading was a new session that had never seen another reading. All answers are in `picture-judge/pictures.json` (by picture) and `picture-judge/results.json` (by target). `picture-judge/score.py` prints every scored table below. The visibility counts are one person's look, recorded in `picture-judge/visibility.json`, and the cost is an estimate.
4. **Looking.** Before trusting any score, I put faulty pictures beside their after pictures and looked at 26 of the 42 faulty targets. `picture-judge/visibility.json` lists them, with what I saw.

## The pictures mostly don't show the fault

This is the main result, and it doesn't depend on the models. It holds for the 26 cases I looked at; the other 16 may differ. Of the 26, the fault is plainly in the picture in 7:
- the false hill under the Tel Aviv towers (below);
- the Turku ship drawn as a grey block in the river;
- the grey slab in front of a church in Rome;
- two blocks in Islamabad, one rising through towers and one a huge flat slab;
- the stubby Rheinturm;
- the flag pattern on the Fremont Street canopy in Las Vegas.

In one more, the fault shows only side by side with the after picture. In the other 18, it isn't in the picture. These are the reasons:

- **Too far away.** The camera frames the whole subject, and the fault is a few metres across. The cases were a trumpet sign in Henderson, a footpath on Fulham bridge, drawn people in Osaka, a stadium in Brasília and a lower road in Rouen.
- **Not at the subject.** The camera aims at a building's map id, and the fault is somewhere else. A viaduct pier in a Paris street and a metro mouth in Stockholm were outside the frame.
- **The framing avoids it.** The Fort Lauderdale fault was a camera inside a tower. The framing search always places the camera outside, so it can't show that fault.
- **It needs knowing what should be there.** In Kansas City and Pathum Thani, the opening view showed a fine-looking scene of the wrong landmark.
- **It shows only on foot, or at night.** Shop windows at the Liberty Bell and gondola lights in Santiago were not visible from the air in daylight.
- **Faulty and after look alike.** The signs in Las Vegas and the dark band at the base of the Bellagio looked the same before and after the fix.

| Fault in the picture (Tel Aviv): flagged 3 of 3 times by each model; its after picture never | Fault not in the picture (Fulham bridge footpath): never flagged |
|---|---|
| ![](picture-judge/caught.jpg) | ![](picture-judge/missed.jpg) |

## What the models said

In the tables of this section, each rate counts targets; the table by fault further down counts readings. In the loose count, a target is flagged when at least two of its three readings named some fault, on any of its pictures and by any name. The column "both" counts a target only when both models flagged it. "Fine" and "after" are targets where no fault had been reported; a flag there is a doubt nobody had, not always a mistake.

| Any fault named (loose) | gpt-6-sol | claude-sonnet-5.6 | both |
|---|---|---|---|
| faulty | 12/41 (29%) | 15/41 (37%) | 11/41 (27%) |
| fine | 9/44 (20%) | 9/44 (20%) | 5/44 (11%) |
| after the fix | 8/33 (24%) | 9/33 (27%) | 7/33 (21%) |

The judges almost never gave a fault its maintainer's name. In single readings, each model named the target's own fault in 7–8% of faulty readings: 9 of 123 for gpt-6-sol and 10 of 123 for claude-sonnet-5.6.

The strict count asks more. Both models, each by a majority of its three readings, must give the same fault name on the same picture:

| Same name, same picture, both models (strict) | targets | names |
|---|---|---|
| faulty | 8/41 (20%) | false hill in Tel Aviv and New York; signs in two Las Vegas targets; something passing through a building in two Paris targets; a broken shape in Rome; the subject out of frame in Santiago |
| fine | 1/44 (2%) | out-of-frame in Wayanad |
| after the fix | 5/33 (15%) | the same doubts as their faulty pictures in Las Vegas (2), Paris and Santiago, and the camera inside the Islamabad towers |

Only two of these name the maintainer's own fault: the Tel Aviv false hill and one Las Vegas sign, which is flagged just as much after its fix. Most strict doubts on after pictures repeat the doubt on the faulty picture, so a before and after comparison might drop them. This trial didn't test judging pairs. Three pairs keep a strict doubt on the faulty picture and lose it after: Tel Aviv, Rome, and the Paris masts.

**Pairs.** 32 targets have both a faulty and an after picture. The framing search runs again at each commit, so the two pictures usually, but not always, show the same view. Counted loosely, each model flagged the faulty target and not its after target 6 times. Both models did so 4 times on their own: Tel Aviv, Rheinturm, Turku and the Islamabad slab. Rome is a fifth if the two models are pooled: gpt-6-sol told it apart, while claude-sonnet-5.6 flagged both pictures. Most of these are the cases a person can see, so when the fault is in the frame, the judges often notice something. They don't often name it the way a maintainer did, though.

The two visible faults they missed:
- The Islamabad block rising through two towers. It looks like one more tower.
- The Fremont Street canopy. Only claude-sonnet-5.6 flagged it, as a wrong colour.

The judges also flagged the after picture more than the faulty one in two pairs:
- In Islamabad, the fix moved the target, and the framing search then put the camera inside the towers.
- In Stockholm, the framing differed between the two commits.

Both are faults of the picture, not the map. A judge is right to flag a picture like that, but it is not the fault the pair was chosen for.

Each model also told one pair apart that a person can't see from the air. claude-sonnet-5.6 flagged the Liberty Bell pavilion in Philadelphia as a broken shape, where the walls change from plain grey to brick and glass between the two commits. gpt-6-sol flagged the Paris street with the viaduct pier, as a false hill three times out of three, while the pier is out of frame.

**By fault.** The tables count readings, three per target. Each cell gives how many readings named any fault, and how many named the target's own fault:

| fault | targets | gpt-6-sol | claude-sonnet-5.6 | Can a picture judge carry it? |
|---|---|---|---|---|
| false-hill | 1 | 3 / 3 of 3 | 3 / 3 of 3 | Yes, when the hill is in frame |
| duplicate (a slab or doubled block) | 3 | 5 / 0 of 9 | 5 / 2 of 9 | Yes, when large |
| other: a block standing in for a model | 8 | 6 / 0 of 24 | 7 / 0 of 24 | Sometimes (the Turku ship); most were small or out of frame |
| floating | 3 | 5 / 1 of 9 | 6 / 0 of 9 | Only a large gap. The Rheinturm was caught as a broken shape |
| sunk | 5 | 4 / 2 of 15 | 6 / 1 of 15 | Weak. Fine places on hillsides set off the same doubt |
| blocks-road-water | 3 | 4 / 0 of 9 | 3 / 1 of 9 | No. The block was out of frame, or a monument that the judge reads as part of the road |
| through | 3 | 1 / 0 of 9 | 0 / 0 of 9 | No. Too small at this distance |
| out-of-frame (wrong opening view) | 6 | 1 / 0 of 18 | 0 / 0 of 18 | No. The picture looks fine; only knowing the landmark says it is wrong |
| wrong-colour | 3 | 4 / 0 of 9 | 3 / 0 of 9 | No. Flags were for other things |
| people-logo-text | 5 | 3 / 3 of 15 | 5 / 3 of 15 | No. Real casino signs and the framing job's own emoji bubble read as text in the fixed pictures too |
| seam at a border | 1 | 3 / 0 of 3 | 3 / 0 of 3 | No. Flagged both before and after |

**Flags on fine places.** gpt-6-sol most often said out-of-frame (11 readings), usually for a subject hidden by trees or one too small to see. claude-sonnet-5.6 most often said sunk (9), for buildings on hillsides in Munnar, Bariloche and Chai Nat. Some of these doubts are fair. In Wayanad, a flat pond lies on a slope. But no maintainer had called any of them a fault.

**Repeated readings.** Each picture was read three times by each model. These are the pictures whose readings disagreed:

| model | fault or none differs | the set of names differs |
|---|---|---|
| gpt-6-sol | 36 of 226 pictures (16%) | 42 (19%) |
| claude-sonnet-5.6 | 20 of 226 (9%) | 29 (13%) |

A single reading is noisy enough that a majority of three, or two models agreeing, is worth its cost. In the loose count, requiring both models cut flags on fine targets from 20% to 11%, and caught one faulty target fewer than gpt-6-sol alone and four fewer than claude-sonnet-5.6 alone. In the strict count, the flags fell to 1 of 44.

## What a picture judge can't carry

- **A fault the picture doesn't show.** This is most of them. A judge sees only the frame it is given, so what it catches depends more on the framing than on the model.
- **Whether a view shows the right landmark.** Without being told what should be there, a wrong but tidy view looks fine.
- **Signs, logos and drawn people.** In the Las Vegas cases, the judges flagged the fixed pictures as often as the faulty ones, because real signs and the drawn people look much the same at this size.
- **Subtle colour, a seam at a border, and anything that shows only at night or on foot.**
- **Clearing anything.** When both models must agree, even the loose count misses 30 of 41 faulty targets (73%), and each model alone misses 26 to 29. So its silence says nothing.

## A proposal: a doubt on the pull request

If the project wants it, a picture judge could sit after the pictures that `npm run ready` and `npm run review` already take. It would only advise, and it would never block or clear:

1. **Read each review picture.** Use two models, each three times, with `rubric.md`. A doubt counts only under the strict rule above: both models, each by a majority, give the same name on the same picture. That rule flagged 1 of 44 fine targets. A looser rule flags a fifth of them.
2. **Post the doubt.** It goes in one comment on the pull request, with the picture it is about, the fault's name, and the few words that say where. For example: "`false-hill`, around the base of the central towers", with that picture. A person decides whether it is real. Without a doubt, the comment says so, and adds that a clean reading clears nothing.
3. **Let the pull request steer it.** Most of what this trial missed was framing, not judging:
   - **A spot to look at.** A pull request could name the spots that its change touches, as `[lat, lon]` and a facing. The framing job would then take a close picture of each, as it now does for landmarks. That puts a pier, a metro mouth or a footpath in the frame.
   - **Before and after.** For a change to an existing place, the job can take the same view at the base commit and at the head, and show the judge both. Judging a pair may be easier than judging one picture, and it may drop most of the hillside and signage flags, because those look the same in both. This trial judged single pictures only, so that needs its own test.
   - **What should be there.** The opening view and the five landmarks are in `place.json`. Giving the judge their names lets it say "this doesn't show Union Station", which no picture can say by itself.
   - **A note to the judge.** A line in the pull request, such as "the casino signs are real", could be passed to the judge. It should only lower a doubt, never raise one, and the comment would say that it did.
4. **Measure it again** with these targets after any change to the rubric or the framing. `score.py` reproduces the tables.

**Cost.** One picture at 1024×640 is about 800–900 input tokens, plus a share of the rubric. Say 1,100 tokens a reading. A place's review has about 6–10 pictures: the opening view, five landmarks and a few more. With two models reading each picture three times, that is about 60,000 input tokens and a few thousand output tokens for one pull request. At list prices of a few dollars per million input tokens, that is roughly $0.10–$0.40 a pull request. This trial ran on agent sessions rather than direct API calls, so its own bill is not a good guide. The estimate counts only the images and the rubric.

## Limits of this trial

- **The counts are small.** Several faults have one to three targets, so the rates by fault are anecdotes, not rates.
- **I looked at 26 of the 42 faulty cases**, not all of them, and no second person checked what I saw.
- **The pictures came from the test framing job, not from `site/scripts/shots.mjs` or the review pictures.** Those frame differently, which may matter more than anything measured here.
- **The software graphics** draw no night lights, and a few pictures show a harness emoji bubble.
- **Two pictures of one target can differ between commits,** because the framing search runs again each time.
- **Two targets had no pictures** (London's opening view and Chester Terrace), and two more lost theirs without an error (`after-10` in New York and `fine-49` in Utrecht).
