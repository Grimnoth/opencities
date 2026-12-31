# A/B tests

An A/B test shows two versions of something to two halves of our visitors, and counts which one works better. We use PostHog's experiments for it. Only a maintainer starts one, and only one runs at a time.

## Run one

1. **Write down first** what changes, the one number that decides, and the day it ends. Don't stop early because it looks good.
2. **Make the experiment in PostHog** as a draft, with the versions `control` (the site as it is today) and `test`, half each.
3. **Add its flag's key** to `RUNNING` in `site/src/lib/versions.ts`.
4. **Ask for the version** with `versionOf("the-key")` from `site/src/lib/analytics.ts`, right when someone is about to see it. Show the new version only for `"test"`. Everything else, `null` too, is the site as it is today.
5. **Merge, then start the experiment** in PostHog.
6. **When it ends,** keep the better version, and take out the other one, the key and the question.

For the very first test, make both versions the same and let it run for a few days. The halves should be about equal, and the numbers too.

## What works here

- **Something that people see once, on their first visit.** We keep nothing in the browser and PostHog knows nobody from one day to the next, so someone who comes back tomorrow may get the other version.
- **Something that appears after the page has loaded,** such as a hint. Pages are the same file for everyone, and the answer comes later, so a changed headline would flicker.
- **Something many people do.** A change in how many start avatar mode shows within two weeks. A button that 1 in 100 press needs far longer. PostHog's running time calculator says how long.

## Limits

- PostHog can't recognize bots by their address without cookies, so leave bot visits out of the numbers yourself. William has the rule for it.
- Each page load asks PostHog once while a test runs. A million questions a month are free. Every counted visitor is also one more event.
- The privacy page says that we do this, in `privacy.count.versions`. If a test sends anything else, change that line in every language.
