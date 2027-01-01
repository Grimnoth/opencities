# Macs that test OpenCities

Andy wants no one person to be indispensable. Other maintainers must be able
to release the worker. This is the plan as of January 1, 2027. Update it as
decisions change or work lands. A merge does not update an installed Mac.

## What works today

GitHub builds the [pull request](../.github/workflows/frames.yml) and
[daily](../.github/workflows/daily-round.yml) bundles. On Andy's Mac mini,
[the timer](../site/scripts/mini/fetch.mjs) looks every ten minutes for a
pull request, then for a daily round of `main`. The signed-in account brings
the files. [A separate account](../site/scripts/mini/run.mjs) unpacks them
and runs sandboxed Chromium. [Speed result](../.github/workflows/speed-result.yml)
posts numbers on the pull request or saves the daily round for
[/dev/metrics](https://opencities.dev/dev/metrics).

Only a Mac administrator can change the installation. The test account is
not an administrator. A hand-run queue outside git has its own runner and
shares the timer's lock. `LEFT.md` in that Mac's tools folder lists the
instructions and outstanding jobs. Until workers share claims, do not
start a second timer.

## What to do next

The picker from [#1951](https://github.com/william-wei-zhu/opencities/pull/1951)
is on `main`. It waits ten minutes from the newest bundle for a head.
It skips conflicts and unknown mergeability for that turn. Ready pull
requests go before drafts, with `hold` last. Within each group `goes-first`
leads, then oldest first. Putting the daily round first is a separate change.

Also on `main`: [#1952](https://github.com/william-wei-zhu/opencities/pull/1952)
documents [the speed rule](reviewing.md#3-speed).
[#1957](https://github.com/william-wei-zhu/opencities/pull/1957) added step 1:
requests and [opening decisions](../site/scripts/mini/timing.mjs), not dispatch.

Two pull requests are **open**:

| Pull request | What it changes |
| --- | --- |
| [#1940](https://github.com/william-wei-zhu/opencities/pull/1940) | Post results for an earlier commit without replacing current results. |
| [#1958](https://github.com/william-wei-zhu/opencities/pull/1958) | Step 2, independent of step 1: install in standby. Keep the picker and pagination from `main`. |

1. **Step 1a: supply the record step 1 already checks.** Land this before
   using either answer to dispatch or skip an opening in the new queue.
   Have the `answer` job in
   [frames.yml](../.github/workflows/frames.yml) emit the “Speed comparison”
   notice described below. Keep artifact output from creating notices,
   validate the planned place IDs and test that duplicate notices are
   rejected. The change edits the check and cannot vouch for itself.
   A maintainer merges it by hand.
2. **Rehearse #1958 offline on a second Mac** before rolling out standby.
3. **Share claims and show who is working.** Bring in #1940.
   Test two workers racing, sleeping and losing replies. Drain the old
   timer and reconcile delivered bundle IDs before enabling shared polling.
   Drain claims before rolling back.
4. **Immediately bring up a second standing worker** on William's or
   another maintainer's Mac. Prove it can take a pull request while the
   first is away. Qualify it separately for daily results and rehearse a
   handover. Do this before adding more kinds of work.
5. **Catch slowdowns** as below, starting with automatic opening limits.
6. **Make worker releases repeatable.** Then add manual bundles, pictures
   and frame tests in order. Compare results before retiring the hand-run queue.

## How to join and take over

**Andy chose** portable tools in git and a join command for trusted
developers, starting with repository writers. The planned `/dev/workers`
page does not exist yet. The goal is one command copied from that page,
or a simple app, to check the Mac, ask once for administrator permission,
install, verify and print status. Nothing to edit. Eventually one versioned
bundle with pinned Node should work without a checkout.

**Do not install or upgrade until #1958 merges and its
[second-Mac rehearsal](https://github.com/william-wei-zhu/opencities/blob/f7d1a1baf3dafdc54041fd204f01c60edb6cabd3/docs/worker-install.md)
passes.** Leave the original Mac alone during rehearsal. Never install
from a pull request or use the old installer on another Mac.

After both steps, #1958 will use a clean checkout of reviewed, current
`main` on a plugged-in Apple silicon Mac with 8 GB free and your own `gh`
2 or later sign-in with write access. Preflight will only read. Fix blockers
and get the owner's consent before joining. Replace `cedar` with a unique
public alias, not a host name.

```sh
bash site/scripts/mini/worker.sh preflight
bash site/scripts/mini/worker.sh join cedar
bash site/scripts/mini/worker.sh status --json
```

Join will supply Node and the pinned browser and check the no-login account,
home isolation and Metal under launchd. Andy agreed to fetch
`https://opencities.dev/avatars/a.glb` and `/avatars/clips/{idle,run,jump}.glb`
from the same site. Never commit them. A new Mac will register locally and
stand by without polling. Before sleep, `bash site/scripts/mini/worker.sh leave`
will drain the current turn. Check for **offline** and rejoin with the same
alias. No remote login or shared key.

**After claims land**, register the alias and owner, enable the standing
role through a reviewed roster and confirm a claim and a posted result.
Volunteers can take overflow. Both sides of a comparison stay on one Mac.
If the first worker disappears, wait for its claim to expire before taking
the job. A stale status alone is not enough.

**Daily qualification (proposed rule).** Andy chose his mini as the first
reference and William's Mac once calibrated against it. The published
[timings.json](https://github.com/william-wei-zhu/opencities/blob/measurements/timings.json)
on `measurements` gives the date, machine, commit and times, but not the
harness or Chromium versions. First publish both versions and the quiet
and AC checks with each round. Then use the full `commit` to run a separate
trial on the same bundle with matching versions and both Macs quiet on AC.
Use fresh pairs where records are incomplete. No access to the reference
Mac is needed.

Pair five rounds on five distinct days. For Warsaw, Paris and London compare
each [round](../site/scripts/round.mjs)'s `value` for `open`, `freeze` and
`frame`. For each of the nine series take the median of the five absolute
paired differences. It must be at most 10% of the median reference value,
with a minimum allowance of 2 ms. Publish the pairs and verdict. Require all
nine to pass; repeat after hardware or browser changes.

[The daily writer](../site/scripts/round-result.mjs) currently rejects
every ID except `mac-mini`. Replace that check with a reviewed reference
roster and verify the sender owns the ID and the current daily claim.
On failure of the primary, let the qualified standby claim the unfinished
round after release or expiry. Keep distinct IDs and histories, never rename
or pool them. Without a qualified replacement leave a visible gap. On return,
check for a completed round before resuming.

## How slowdowns are caught

**Agreed by Andy on January 1, 2027. Not built yet.**

- **Before merge**, for every pull request where “Speed test needed?” says
  yes, compare with `main` and check the limits.
- **Daily**, compare the release candidate with the live version in one
  session on one Mac. Test Warsaw, Paris, London and every city named by
  that day's checks. Check limits for each city and view. Report only for
  the first few days. Then a failure holds the release so visitors keep
  the last version. Search the merges on `main` to find the pull request.
- **Weekly**, build and time three versions of `main` in one session on one
  Mac: today, a week ago and a month ago. Ten changes of 2% each could
  pass both earlier checks.

We don't yet know the smallest slowdown we can detect. Set thresholds from
the variation when testing `main` against itself on the London phone profile.

## How to share the work (proposed)

Keep requests, claims and results on a data-only `workers` branch. Use the
existing picker. Key claims by bundle ID, daily date and commit, or request
and job. Claim against the expected branch tip with a unique lease ID.
Only the winner starts. By GitHub's clock renew a 30-minute lease every
20 minutes. Check lost replies by ID; stop before expiry if renewal fails.
Accept only the current owner's results. Retry delivery, not measurement,
until GitHub confirms it. Show failures and expired bundles.

For `/dev/workers`, show one verified writer's own status comment per Mac
on a pinned issue. Refresh on changes and every five minutes; mark stale
after twelve. Show alias, role, capabilities, version, job, phase, waiting
reason and result links. Never take instructions or ownership from comments.
Keep paths, logs, host names and personal details off the page.

## What a worker may run

**Already enforced on `main`:** for automatic fork tests the
[picker](../site/scripts/mini/fetch.mjs) requires `speed-test` after the
newest push. The [launcher](../site/scripts/mini/setup.sh) uses an isolated
no-login account and [Frames](../site/scripts/frames.mjs) enables Chromium's
sandbox.

**Proposed policy, not in force unless Andy or William confirms it.**
The agent coordinating this work for Andy drafted it on January 1, 2027.

- GitHub builds pinned commits in disposable jobs without secrets or write
  access. Verify the run, attempt, inputs and bundle digest. Only the
  isolated account opens the bundle. Use installed, reviewed test programs,
  bounded files and time, local serving and no outside network in Chromium.
  No arbitrary scripts, self-hosted Actions runner or automatic fallback to
  a local build. A fork needs `speed-test` added by a maintainer **after
  the newest push**, even for a manual request.
- A writer names two full commits, normally compared as they are. Build a
  requested merge on GitHub or report a conflict. Never move the request
  to a newer head. Accept only bounded jobs and camera data. Keep private
  investigations owner-only under the same lock: show only `local busy`,
  accept no remote commands and publish no result as pull request evidence.
  Never send failed shared jobs to the private queue automatically.
- Require real graphics for all work and a quiet Mac on AC for timings.
  Discard interrupted timings. Pictures can run under load. The Mac's owner
  reviews and posts them, not the worker.

For **openings in the proposed queue**, no honest run writes the record
today. Until 1a lands, every opening needs explicit places and a public
reason from a writer.

After 1a, wait for the newest Frames run. Attempt numbers order
only retries of the same run ID. Before accepting either answer, #1957
requires exactly one “Speed comparison” notice from the `answer` job.
It must match the pull request number, `main`, the independently resolved
merge base of `main` and the head, and the head commit itself.

On yes use the check's places, walk and night settings. On a verified no,
skip with a link only for a branch in this repository. **Forks still cannot
be skipped after 1a.** Tied newest runs, a newer notice for a since-closed
pull request, missing or mismatched evidence and changes to the check itself
need explicit places and a public reason from a writer. Never fall back to
an older answer. A reason never waives fork approval or isolation.

Report the warm desktop comparison and slowed-phone limits separately.
For normal and first visits name each value over its limit, even if no
worse than the other side. Missing numbers never pass. Before switching
from `next dev` compare the same maps and neighbors, viewport, compression,
shader state and slowdown on one Mac. Start new series if methods differ.
Then support named day and night shots, routes, steady frames and walk
starts. Add repeatable new probes by reviewed pull request, not by dispatch.

**Current review practice** ([3. Speed](reviewing.md#3-speed)): until
automatic tests report limits, a maintainer's agent queues the limits run
on the mini for the places the check names.

## Releases and later work

**Proposal awaiting Andy's or William's confirmation.** Neither the worker
release workflow nor its build attestations exist yet. Let more than one
maintainer start a release, limited to those whose row in
[Who can merge](reviewing.md#who-can-merge) allows everything, not those
who merge only cities and parks.

Build and attest the worker on `main`. Before install or self-update, the worker
must use `gh attestation verify` on the download with `--repo william-wei-zhu/opencities`,
`--signer-workflow` set to the exact release workflow, `--source-ref refs/heads/main`
and `--source-digest` set to the reviewed commit. Reject a mismatch. Drain
before switching, keep state and restore the previous version if checks fail.
An Apple-signed app or installer is optional, never required for updates.

**Andy's later ideas:** run a short fixed workload before and after each
timing against that Mac's own baseline. Attach a quality figure to every
result, discard noisy runs and retry. A small local status app could show
the owner what is making the Mac noisy.

## What still depends on one person

| Today | How to remove the dependency |
| --- | --- |
| One Mac's administrator | Have a second owner install and exercise their own Mac. Never share administrator access. |
| Local paths and habits | Discover paths, ship the quiet check and lock in git, and make joining, draining and recovery part of the worker skill. |
| Manual upgrades | Have a second maintainer release, update and roll back using GitHub attestations alone. |
| One timing history | Publish paired evidence, review the roster and test failover with the first Mac offline. |
| Hand-run queue and local history | List outstanding work in GitHub, recheck commits, re-enter only wanted jobs and link public results. Do not import private patches or logs. |
| Decisions in messages | Record the decision, who made it and its pull request here before handing off. |

## Still to decide

Andy or William needs to confirm what workers may run and who may start a
worker release. Neither proposal grants permission.

Who reviews roster changes and how does a worker prove its owner at sign-up?
How long should a daily round wait behind pull requests? What pack size,
retention and retry limits fit the Actions budget? What quality score and
cutoff predict a bad timing on each Mac?
