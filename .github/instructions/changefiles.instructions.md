---
applyTo: "**/change/**"
---

# Changefiles

Change type should always be either `patch` or `minor` for any changes to files in the `src` directory or changes that may impact the build output. Pull requests that only make changes to `docs` and/or `test` should always have a change type of `none`.

Describe the change for public release notes. Include a PR link only if it is publicly accessible. For private Proxima PRs, use the description alone or a plain-text PR number, not a link. Do not include `msft.ghe.com` links.

Example without a public PR: `Fix documentation`

Example with a private PR number: `Fix documentation (#1234)`

Omit `author` and `email` fields from public changefile JSON. Run `npm run beachball:change` from this public source directory to generate author-free changefiles. Public version bumps also remove author attribution from generated JSON and Markdown changelogs. The parent repository's internal changefiles are unaffected.

## When reviewing pull requests

Use GitHub's code suggestion feature (i.e., suggestion code blocks) instead of plain text descriptions whenever possible.
