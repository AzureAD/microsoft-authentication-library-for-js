# Security Policy

## Supported versions

**Support applies to major-version release lines, not only to their latest patch releases.** We support the latest major version of each MSAL.js library. MSAL Angular v6 is current and v5 is in maintenance; both are supported for framework compatibility. v6 requires Angular 22, while v5 is compatible with Angular 19, 20, and 21.

We recommend that developers update and patch to the latest release of the latest major version as soon as they are able to stay current with security updates. Angular applications should use the latest release of the supported major compatible with their Angular framework. Unsupported versions and their dependencies can contain security vulnerabilities.

**Fixes, including security fixes, are provided only for explicitly supported major versions, including both MSAL Angular v5 and v6. Fixes will not be backported to unsupported versions.** No other older major release lines receive LTS or maintenance support. Older documentation, samples, migration guides, and branches with `lts` in their names are historical references, not commitments to continued support.

See the [library version support status](./README.md#library-version-support-status) for supported major versions and the [Angular version support policy](./lib/msal-angular/README.md#version-support) for framework compatibility. MSAL Angular v4 and below are deprecated, unsupported, and must not be used for security reasons.

## Reporting a Vulnerability

If you find a security issue with our libraries or services [please report it to the Microsoft Security Response Center (MSRC)](https://aka.ms/report-security-issue) with as much detail as possible. Your submission may be eligible for a bounty through the [Microsoft Bounty](http://aka.ms/bugbounty) program. Please do not post security issues to GitHub Issues or any other public site. We will contact you shortly upon receiving the information. We encourage you to get notifications of when security incidents occur by visiting [this page](https://www.microsoft.com/msrc/technical-security-notifications) and subscribing to Security Advisory Alerts.
