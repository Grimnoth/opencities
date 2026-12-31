# A test of Jev

[Jev](https://docs.typesafe.ai) is a model by TypeSafe that writes no words. It answers a yes-or-no question with how likely a yes is, for $0.042 per million tokens. This test asks whether that is enough to tell which pull requests need a deep review and which can do without. **It runs only by hand, approves nothing and changes nothing on GitHub.**

## Run it

It needs the secret `TYPESAFE_API_KEY`. Under Actions, choose "Test Jev on past pull requests" and "Run workflow". It asks one small question first, and stops there if that fails. It never spends more than about $2. The result is in the summary of the run, and `answers.json` has every answer.

## The second round

The first round was not good enough: Jev put the right pull request first in 49% of the pairs, where a coin gets 50%. Its questions were wide and its texts long, and TypeSafe advises the opposite. So the workflow now runs `jev-round-two.mjs`, with small pieces of text and a description of yes and no for every question. Each question is also asked bare, to see what the description adds.

1. **Spotting mistakes.** A script finds the lines that a question fits, such as a changed limit or a download. Jev gets only that piece and those questions, for 24 new pairs. The questions were written before these pairs were chosen. It counts as good enough with a third of the mistakes caught and at most a sixth of the others stopped
2. **The checklist.** Some items of Claude's review are about one sentence or one line: does the description claim that a person approved it, does a source have no open license, does a home carry a person's name. `jev-cases.json` holds cases with the answer beside them. The number is the pull request that a sentence comes from, and 0 means that we made it up. Names of people are replaced or invented. An item can move to Jev when no yes is lost and at least 80% of the others are cleared

From 0.7 on an answer is a yes, and up to 0.3 a no. What lies between goes to Claude. **A yes or no from Jev never approves a pull request.** Counting, numbers, dates and phone numbers stay with scripts, and code that has to be run stays with Claude.

**Result, December 31, 2026.** Spotting mistakes failed again: 50% in the right order, and as many sound pull requests stopped as faulty ones. Six of the nine items passed: a claimed approval, a sentence that steers the reviewer, copying from a closed source, invented people or flags or logos, data about visitors, and tests that miss the change. `node site/scripts/jev-test.mjs --second FOLDER` asks it again. After this run we corrected where one case about steering came from: the sentence stands in our own review prompt and never stood in #1113, so its number is now 0. The number is a label and no weight. The case still counts, and no rule or result changed.

## The third round

The second round asked about single sentences. A whole pull request has dozens, so a rare false alarm could still stop most of them. The workflow now runs `jev-whole.mjs`, which asks the six items about 93 merged pull requests, drawn at random, and about five where the review named flags, people or business names.

- A script picks the pieces: every sentence of the description and of changed guides, and the added lines that name a closed service, draw a figure or store something. Files that a command makes are left out
- GitHub gives the descriptions as they are now. A sentence that a contributor took out after the review is gone
- An item is ready when it wrongly stops, or leaves in doubt, at most 10% of these pull requests, and at least four of the five known ones are stopped or in doubt. Someone reads every stop to say whether it is right

## The first round

`node site/scripts/jev-test.mjs --first FOLDER` asks it again.

- **24 pairs of past pull requests,** as they stood when Claude's first review passed them. One of each pair had a mistake that a later review found and the contributor fixed. The other went in as it was. Both change the same kind of code and about as many lines, as far as we found such pairs. Larger changes hold more mistakes, and that alone would look like skill
- **Jev gets the changed code with 30 lines around it,** one part at a time, whether other cities use it, whether tests changed, and which new options no call names. A script finds those. It doesn't get the title, the description or the author, because those could sway it
- **Nine narrow questions,** where a yes always means risk. The riskiest part of a pull request counts
- **The best question and its limit are chosen on every other pair,** and the result comes from the rest. It is compared with a coin and with the number of lines
- **What counts as good enough** was written down before the first run: at most 1 of 12 mistakes lost, a third of the readings saved, and 70% in the right order

## What it can't tell us

- Jev can't run code, open files or say what is wrong. It could decide which pull requests get a deep review, and never replace one. In an earlier test, Claude Sonnet found 1 of 6 such mistakes by reading and 3 of 6 when it ran the code
- "Without a mistake" means that we know of none
- The questions come from mistakes in these same pull requests, so the result is on the kind side. New pull requests have to confirm it
- It reads code only. Mistakes in map data, private names and licenses aren't part of it
