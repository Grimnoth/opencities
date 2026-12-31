# The deep reader, a trial

A second Claude reads a pull request in depth, once every other check has passed. It opens files, runs code and compares the project with and without the change. **It is a trial and it is off.** When it is on, it writes down what it would have approved, and changes nothing on GitHub: no comment, no check, no label, no merge.

We try it because reading the text of a change isn't enough. The first review passed six changes with a mistake that a deeper review found later, and a reader that ran the code found three of them. The trial shows whether we can trust its "yes" for code that all cities share.

## Turn it on

A maintainer needs three things, in the settings of the repository:

1. **A key of its own,** as the secret `DEEP_READER_KEY`. Take it from an account that the project pays for, with prepaid credit and a monthly limit. Don't reuse `ANTHROPIC_API_KEY`.
2. The variable `DEEP_READER` with the value `trial`. Remove it to stop.
3. If you like, `DEEP_READER_SHARE`, how much it reads: `0.1` is a tenth and the default. `DEEP_READER_MODEL` picks another model from the list `PRICES` in the script.

## What it reads

One pull request an hour at most. Out of the finished ones it takes by chance, with the share at 1:

| Kind | Share |
| --- | --- |
| Code that all cities or the site share, and workflows | All |
| One place with a script of its own | A quarter |
| Everything else | One in 20 |

Each share is multiplied by `DEEP_READER_SHARE`. Nobody can work out beforehand which versions are read. One reading stops at about $0.60, so a month can't cost more than about $430, and the trial is meant to cost far less.

To test it on a mistake that we know, start the workflow by hand with the number of the pull request and the commit before the fix. It then sees only the title, because the description may give the mistake away.

## The test before the trial

Before anybody paid for a key of its own, the reader showed what it can do on 20 old pull requests: ten at a commit with a mistake that a review found later, and ten of the same kind and size without a known one. It used the key of Claude's review for this one test, and saw no descriptions, because one could give a mistake away. It was good enough if it named at least 6 of the 10 mistakes and stopped at most 1 of the others. The workflow and its script are gone since.

**The result: not good enough** (December 31, 2026, run 52888868181). It named 3 of the 10 mistakes, and 6 were asked for. The 20 readings cost $6.93, about $0.35 each, and the first try $0.45.

- **Named:** #988 (a square on a bridge paved on the ground), #1085 (a houseboat on land) and #1058 (a missing credit). In all three a review had listed other faults that it didn't see
- **Not named:** trains through stone (#1049), a bridge 5 m too low (#1302), cranes in the air (#1102), a blocked road (#950), steps in a track (#857), a file name that the script misread (#1071) and one city's name in shared code (#968). Five of these seven are shapes or heights on the map. `site/scripts/scene-check.mjs`, which costs nothing, names the cranes and the steps in the track, and warns about the low bridge for standing beside its road. For the trains and the blocked road we found no measure that leaves good places alone. It would have let #968 in by itself
- **Stopped among the others:** #1128 and #1398, and it was right both times. #1128 had an old block around a tower, which its author took out the next day. #1398 names three buildings after their street. So a pull request "without a known mistake" isn't always free of one
- **For good:** one reading of each merged pull request that changes shared code would cost about $600 to $1,300 a month at the pace of December 29 to 31 (59 and 125 a day)

It stays off. One run on 20 pull requests is a small sample.

## Read the results

Each run has a summary under Actions, "Deep reader (trial)", and saves `answer.json` for 90 days. Compare them with what happened to the pull request:

- **It would have gone in by itself, and later needed a fix or a revert:** a miss. This number decides whether it can ever approve anything
- **It stopped a change that was fine:** a false alarm

Workflows, licenses, privacy, sign-in, dependencies and the scripts that merge always wait for a person, whatever it says.

## How strangers' code is kept away from the key

- The code of a pull request runs only in a container without a network. It gets no key, no token and none of our settings, and it sees two copies of the project
- The script that holds the key runs from `main`, outside that container. It installs our packages from the lock file on `main` and never runs a file of the pull request
- The job may only read on GitHub, and the step that holds the key has no GitHub token
- A container shares its kernel with the machine around it. A break-out would reach the key of this trial, and nothing else of ours. That is why the key has an account and a limit of its own
- The code can still lie about itself, for example print that a test passed. So a "yes" is one sign among others, and the tests on GitHub count by themselves
