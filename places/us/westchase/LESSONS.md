# What Westchase taught us

- **The heights come from the public laser scan.** The town is so flat that `npm run measure` only works with `hilly: true` in `packages/opencities/src/builder/cities/us-westchase.mjs`.
- **It overlaps Citrus Park,** and both use that file, so a change there means building both again.
