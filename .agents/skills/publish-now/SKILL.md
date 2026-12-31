---
name: publish-now
description: For OpenCities maintainers. Put the newest version of main on the live site right away, without waiting for its checks, then turn the waiting back on. Use when a maintainer says publish now, or that a fix that is already merged can't wait. To merge a pull request, use land.
---

# Publish without waiting for the checks

Normally opencities.dev gets a version only after its full check on `main` passed, once for each release. This skips that wait once. The background is in `docs/shared-map.md`, "Publish only versions that passed". Read this page as it is on the newest `main`, never from a pull request.

**It merges nothing.** The fix must be on `main` already. If it isn't, use the `land` skill first.

In the commands, write `william-wei-zhu/opencities` for `REPO`.

## 1. See what would go live

1. **Is the person allowed?** `gh api user -q .login` says who is signed in. Their row in "Who can merge" in `docs/reviewing.md` must start with "Everything".
2. **Is the waiting on?** `gh variable list --repo REPO` must show `SLIM`, `RELEASE` and `SLIM_RELEASE` all `on`. If `SLIM` isn't `on`, stop and say so, because this can't publish then. If one of the other two isn't, nothing waits and the newest `main` goes live by itself. Say so and go to step 3 without changing anything.
3. **What is new?** `curl -s https://opencities.dev/api/version` names the live commit. List what `main` has beyond it with `gh api repos/REPO/compare/LIVE...main -q '.commits[].commit.message'`. The fix must be there. If it is live already, say so and stop.
4. **What do the checks say so far?** `gh run list --repo REPO --workflow check.yml --branch main --limit 5`, and the same with `full-check.yml`. "skipped" means that a merge train had checked that very version. If one failed, say which and why, because that is what would go live.

Tell the maintainer in a few plain lines what would go live, whose work it is besides the fix, and what the checks say. **Go on only after they say yes to that.**

## 2. Publish it

```sh
gh variable set SLIM_RELEASE --body off --repo REPO
gh workflow run slim.yml --ref main --repo REPO
gh run list --repo REPO --workflow slim.yml --event workflow_dispatch --limit 1   # its number, after a few seconds
gh run watch NUMBER --repo REPO --exit-status
gh variable set SLIM_RELEASE --body on --repo REPO
```

- **Wait for the run to end before the last line.** The job reads the setting when it starts, and with `on` it does nothing.
- **Always run the last line,** also when something before it failed, and check it with `gh variable list --repo REPO`. Otherwise every merge goes live unchecked from then on.
- If the run was cancelled or skipped, look at whether a newer "Slim copy" run did the work before you start another one.

## 3. See that it is live

Ask `https://opencities.dev/api/version` every 30 seconds, for up to 15 minutes. The fix is live when `gh api repos/REPO/compare/FIX...LIVE -q .status` says `ahead` or `identical`. Then open the page that was broken and look at it.

If it isn't live by then, look at the newest deployment on GitHub and say what failed. Don't publish again before you know.

## 4. Afterwards

- Start the full check of that version with `gh workflow run full-check.yml --ref main --repo REPO`, unless a check of it is running already. If it fails, say so at once, with the commit. What is live stays until a newer version passes, so fix or revert it on `main`, with the `land` skill.
- The live site never goes back by itself. It waits until a version that passed is as new as this one, and then follows those again.
- Report in three lines: what is live, that the waiting is on again, and how the checks ended.
