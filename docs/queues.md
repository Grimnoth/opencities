# Who is waiting?

Merge trains run on GitHub. The Mac mini times one pull request at a time, never a train. Neither count tells you the other.

## On the Mac mini

Two lists take turns: automatic tests and jobs a maintainer's agent adds by hand. **A job's place among the unfinished lines of `queue.txt` isn't its place in line.** An agent added a job, counted every line without a `done/` file and reported “currently 38th in line”. That included spacers, its own job and jobs for merged, draft, held and conflicting pull requests. None of those lines is a merge train.

After `site/scripts/mini/setup.sh` installs the tools, run this as the account that runs the timer. It owns the tools folder and `state/done.json`:

```sh
/opt/homebrew/bin/node /Library/OpenCitiesSpeed/fetch/mini/line.mjs
```

This reads local files only. It shows what is running and the jobs added by hand. The timer's session is signed in to GitHub (5,000 requests an hour). A plain SSH or `sudo` shell there isn't. It shares the anonymous limit of 60 requests an hour per address.

For the automatic list, use a computer signed in to GitHub with `gh`, from the same version of the repository as the installed picker. Replace `MINI` with your SSH destination. If you log in as the timer account:

```sh
ssh MINI '/opt/homebrew/bin/node /Library/OpenCitiesSpeed/fetch/mini/line.mjs --snapshot' | node site/scripts/mini/line.mjs --automatic
```

If you log in as another administrator, replace `OPERATOR` with the timer account:

```sh
ssh MINI 'sudo -H -u OPERATOR /opt/homebrew/bin/node /Library/OpenCitiesSpeed/fetch/mini/line.mjs --snapshot' | node site/scripts/mini/line.mjs --automatic
```

Only the IDs of bundles already tried and the commit being timed come through the pipe. The signed-in computer asks GitHub and uses the picker's own order. If GitHub refuses or you can't read the mini, report the missing count as unknown, never zero.

Give four numbers separately: how many tests are running (zero or one), how many automatic pull request tests can run, how many jobs added by hand remain, and how many automatic tests have to wait, with their reasons.

Don't add the four numbers together. A job added by hand stays on the list until it ends. Its label doesn't tell you whether a pull request is open. A green **Speed test needed?** on GitHub means the question was answered, not that a test is waiting.

## On GitHub

GitHub keeps only one waiting Slow lane run. When a newer one takes its place, the old one says `cancelled` with no jobs. That's not a failed train.

To see who is aboard, replace `RUN` with the run ID from its Actions URL, not the `#` number on the page. Find the `databaseId` of `train / compose`, then use it for `ID`:

```sh
gh run view RUN --repo william-wei-zhu/opencities --json jobs
gh api repos/william-wei-zhu/opencities/check-runs/ID/annotations -q '.[].message'
```

Look for the message with `"job":"compose"`. `notes` names the pull requests aboard, `out` gives each number left out and why, and `later` says who waits for another train.
