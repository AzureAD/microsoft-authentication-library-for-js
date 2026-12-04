# MSAL Angular documentation

> **Support policy:** MSAL Angular v6 is current and v5 is in maintenance; both major versions are supported. Use v6 for Angular 22 and v5 for Angular 19, 20, or 21. **All versions v4 and below are deprecated, no longer supported, and must not be used for security reasons.** We recommend updating and patching to the latest release of the compatible supported major. Fixes, including security fixes, are provided for both supported majors, not for unsupported versions. See the [version support policy](../README.md#version-support).

[All MSAL.js documentation](../../../docs/README.md) | [Package overview and installation](../README.md)

MSAL Angular wraps MSAL Browser. Use these guides for Angular integration and the [Browser index](../../msal-browser/docs/README.md) for shared authentication concepts.

## Get started and integrate

- [Initialize MSAL Angular](./initialization.md) and [configure the application](./configuration.md).
- [Handle redirects](./redirects.md) and [protect routes with MsalGuard](./msal-guard.md).
- [Attach tokens with MsalInterceptor](./msal-interceptor.md) and understand the [public APIs](./public-apis.md).
- [Handle events](./events.md), [use silent SSO](./ssosilent.md), and [configure multiple tenants](./multi-tenant.md).
- [Angular Universal and server-side rendering](./angular-universal.md).

## Troubleshooting, security, and performance

- [Errors](./errors.md), [known issues](./known-issues.md), and [logging](./logging.md).
- [Security](./security.md) and [performance](./performance.md).
- Shared [SSO scenarios](../../msal-browser/docs/single-sign-on.md), [prompt behavior](../../msal-browser/docs/prompt-behavior.md), and [browser restrictions](../../msal-browser/docs/browser-specific-guidance.md).

## Migrations

- [0.x to 1.x](./v0-v1-upgrade-guide.md).
- [1.x to 2.x](./v1-v2-upgrade-guide.md).
- [2.x to 3.x](./v2-v3-upgrade-guide.md).
- [3.x to 4.x](./v3-v4-upgrade-guide.md).
- [4.x to 5.x](./v4-v5-upgrade-guide.md).
- [5.x to 6.x](./v5-v6-upgrade-guide.md).

Older migration guides are historical references only, not recommendations to use unsupported versions. Continue migrations through to v5 or v6, choosing the major compatible with your Angular framework. We recommend patching to its latest release. Use the current package README for framework compatibility and the current redirect guide rather than copying legacy bootstrapping examples.
