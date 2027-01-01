# Who is waiting?

Merge trains run on GitHub. The Mac mini times one pull request at a time, never a train. Neither count tells you the other.

## On the Mac mini

Two lists take turns: automatic tests and jobs a maintainer's agent adds by hand. In the account that runs the timer, after `site/scripts/mini/setup.sh` has installed the tools, run:

```sh
node /Library/OpenCitiesSpeed/fetch/mini/line.mjs
```

This reads local files only. It shows what is running and the jobs added by hand. **Don't ask GitHub from the mini**: the automatic picker needs its allowance.

For the automatic list, use a computer signed in to GitHub with `gh`, from the same version of the repository as the installed picker. Replace `MINI` with your SSH destination:

```sh
ssh MINI 'node /Library/OpenCitiesSpeed/fetch/mini/line.mjs --snapshot' | node site/scripts/mini/line.mjs --automatic
```

Only the IDs of bundles already tried and the commit being timed come through the pipe. The signed-in computer asks GitHub and uses the picker's own order. If GitHub refuses or you can't read the mini, report the missing count as unknown, never zero.

Give four numbers separately: how many tests are running (zero or one), how many automatic pull request tests can run, how many jobs added by hand remain, and how many automatic tests have to wait, with their reasons.

**Don't count lines in `queue.txt`.** It keeps finished jobs, comments and spacers. A job can belong to a pull request that already merged, and a job added by hand stays on the list until it ends. Don't add the four numbers together. A green **Speed test needed?** on GitHub means the question was answered, not that a test is waiting.

## On GitHub

GitHub keeps only one waiting Slow lane run. When a newer one takes its place, the old one says `cancelled` with no jobs. That's not a failed train.

To see who is aboard, replace `RUN` with the run number from its Actions URL. Find the `databaseId` of `train / compose`, then use it for `ID`:

```sh
gh run view RUN --json jobs
gh api repos/william-wei-zhu/opencities/check-runs/ID/annotations -q '.[].message'
```

Look for the message with `"job":"compose"`. `notes` names the pull requests aboard, `out` gives each number left out and why, and `later` says who waits for another train.
