# A test of Jev

[Jev](https://docs.typesafe.ai) is a model by TypeSafe that writes no words. It answers a yes-or-no question with how likely a yes is, for $0.042 per million tokens. This test asks whether that is enough to tell which pull requests need a deep review and which can do without. **It runs only by hand, approves nothing and changes nothing on GitHub.**

## Run it

It needs the secret `TYPESAFE_API_KEY`. Under Actions, choose "Test Jev on past pull requests" and "Run workflow". It asks one small question first, and stops there if that fails. It never spends more than about $2. The result is in the summary of the run, and `answers.json` has every answer.

## What it does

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
