# msal-angular Instructions

## Version Support Policy

- `@azure/msal-angular` v6 is current and v5 is in maintenance; both major versions are supported, not only their latest patch releases. Use v6 for Angular 22 and v5 for Angular 19, 20, or 21; v6 cannot be used with those earlier Angular versions.
- Fixes, including security fixes, are provided for both supported majors, not for unsupported versions.
- All versions v4 and below are deprecated, no longer supported, and must not be used for security reasons.
- Do not recommend, install, or generate new integrations targeting v4 or earlier. When updating an existing integration, migrate it to the latest major release and recommend patching to the latest release. Upgrade the Angular framework alongside MSAL Angular as required.
- MSAL Angular v5 receives very minimal maintenance. Recommend upgrading to MSAL Angular v6 and Angular 22 as soon as possible.
- Older documentation, samples, and migration guides are historical references, not evidence of continued support. Continue migrations through to a supported version.

## Supported Environments

- msal-angular supports all modern mainstream browsers (Chrome, Firefox, Safari, Edge)
- This source branch targets MSAL Angular v6 and Angular 22. Supported MSAL Angular v5 deployments are compatible with Angular 19, 20, and 21; that does not make v6 source APIs compatible with earlier frameworks.

Never use or suggest APIs or features that are not supported by the environments listed above.