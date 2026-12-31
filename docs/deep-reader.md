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

## One test before the trial

Before anybody pays for a key of its own, the reader shows what it can do on 20 old pull requests: ten at a commit with a mistake that a review found later, and ten of the same kind and size without a known one. A maintainer starts the workflow "Deep reader, one test on old pull requests" by hand, first with `first`, which reads one of them, and then with `rest`.

**What the first one showed** (December 31, 2026): #1049 went into the question whole, 288,000 letters, and took $0.45 of the $0.60 that a reading may cost. So Claude could run one command and wasn't sure. Now at most 100,000 letters go into the question, code first, and Claude opens the rest in the container. #1049 is read again at the end of `rest`, within the same $12.

- **It uses `ANTHROPIC_API_KEY`,** the key of Claude's review, only for this test. The list is fixed in `site/scripts/deep-reader-test.mjs`, so nobody can hand it other code. The variable `DEEP_READER` stays off
- **Old code never meets the key.** `readIn` in `site/scripts/deep-reader.mjs` only copies the text of a pull request into the question. Every command goes through `run` in `site/scripts/sandbox.mjs`, into a container with `--network none` that gets none of our settings. The Docker command itself starts with only `PATH` and `HOME`, so the key can't slip along, and a pull request that brings its own `node_modules` is refused
- **It costs $12 at most.** Each part runs once. It stops when the first three readings ran two commands or fewer each, and when what is left may not cover another reading
- **It sees no descriptions,** because one could give a mistake away
- **It is good enough when** it names at least 6 of the 10 mistakes and stops at most 1 of the others. A person compares its findings with the mistake, because a stop for another reason doesn't count
- **The log has each report as Base64,** because GitHub obeys some lines in a log

Remove the workflow, the script and its test once the result is written here.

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
