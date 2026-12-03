# MSAL.js for Express Sample - Authorization Code Flow in Single-Page Applications

## About this sample

This developer sample demonstrates how to use MSAL.js with an Express.js server to implement authentication and authorization in a single-page application.

## Notable files and what they demonstrate

### Core Application Files
1. `./server.js` - Express server setup with routes and static file serving
1. `./public/js/app.js` - Main application entry point
1. `./public/js/authConfig.js` - Configuration options for `PublicClientApplication` and token requests
1. `./public/js/auth.js` - **Authentication module** - MSAL instance management, login/logout flows, token handling
1. `./public/js/ui.js` - **UI module** - UI updates, dropdown management, authentication state display
1. `./public/js/account.js` - **Account module** - Account picker modal, account switching functionality
1. `./public/js/navigation.js` - **Navigation module** - SPA routing, protected route handling, page transitions
1. `./public/js/utils.js` - **Utility module** - Error handling, success messages, common utilities
1. `./public/js/graph.js` - MS Graph API calls with access token handling

## How to run the sample

### Pre-requisites

- Ensure [all pre-requisites](../../../lib/msal-browser/README.md#prerequisites) have been completed to run `@azure/msal-browser`.
- Install node.js if needed (<https://nodejs.org/en/>).

### Configure the application

- Create a `.env` file in this directory and add the following variables:
  ```
  CLIENT_ID=ENTER_CLIENT_ID_HERE
  AUTHORITY=https://login.microsoftonline.com/ENTER_TENANT_ID_HERE
  REDIRECT_URI=http://localhost:3000
  POST_LOGOUT_REDIRECT_URI=http://localhost:3000
  CACHE_LOCATION=localStorage
  ```

- Replace `ENTER_CLIENT_ID_HERE` with the Application (client) ID from the portal registration.
- Replace `ENTER_TENANT_ID_HERE` with the tenant ID from the portal registration.
- Optionally, you may replace any of the other parameters, or you can remove them and use the default values.

#### Install npm dependencies for sample

```bash
# Install dev dependencies for msal-browser from root of repo
npm install

# Change directory to sample directory
cd samples/msal-browser-samples/ExpressSample

# Install sample dependencies
npm install

# Build packages locally
npm run build:package
```

#### Running the sample development server

1. In a command prompt, run `npm start` or `npm run dev` (for auto-restart on changes).
1. Open [http://localhost:3000](http://localhost:3000) to view it in the browser.
1. Open [http://localhost:3000/profile](http://localhost:3000/profile) to see an example of a protected route. If you are not yet signed in, signin will be invoked automatically.

#### Using the sample

- In the web page, click on the "Sign In" button in the navigation to begin the auth flow.
- You can choose between popup or redirect authentication methods.
- Once authenticated, navigate to different pages to see how authentication state is preserved.
- **Use the account switcher** by clicking the user account dropdown and selecting "Switch Account" to see the account picker modal.
- The Profile page will automatically fetch and display your user information from MS Graph.
- Navigating to the `http://localhost:3000/playground` route will take you to the MSAL.js playground where you can experiment with different configurations and requests

### Switching MSAL versions

The version switcher supports the latest release, the latest v4 and v3 releases, and exact custom versions. Published versions are downloaded on demand using `npm pack` and served from this sample's local server, rather than a public CDN. Each exact version is cached in memory for the lifetime of the server; concurrent requests share a download.

The server uses the configured npm registry and credentials. In CI, it honors `MSAL_NPM_INSTALL_REGISTRY` and inherits `NPM_CONFIG_USERCONFIG`. Configure access to the required versions before starting the sample. The system `tar` utility must also be on `PATH` to extract the bundle. Package lifecycle scripts are disabled.

A version switch completes only after its bundle is available. If downloading fails, the current version is retained and an error is displayed; retrying attempts the download again. The locally built versions continue to use the repository build without downloading a package.

Refreshing the available versions leaves the selected bundle and its displayed version unchanged.

## Running the e2e tests

Optionally run `npm run test:setup` for focused regressions covering invalid versions, download failures and retries, missing bundles, and version-selection state during metadata updates. These checks use a local test registry and mocked metadata without sign-in credentials. They run separately from the browser e2e tests and are not required to start them.

The Puppeteer e2e tests live in [`./test`](./test). The EAR (Encrypted Authorize Response) web-flow suite is in [`./test/ear-basic.spec.ts`](./test/ear-basic.spec.ts).

### Symmetric and asymmetric EAR

The existing EAR configuration uses an EAR-approved test application and disables the platform broker. Start its HTTPS server with `npm run start:ear:e2e`, then open:

- `https://localhost:3443/?ear=true` for symmetric EAR.
- `https://localhost:3443/?ear=true&asymmetricEar=true` for experimental asymmetric EAR (`experimental.enableAsymmetricEar`).

Both symmetric and asymmetric EAR use POST only. Authorization request parameters are sent in the form body.

Run symmetric and asymmetric POST through redirect, popup, silent sign-in and refresh-token acquisition using the existing lab credentials and HTTPS test prerequisites:

```powershell
npm run test:e2e -- --runInBand ear-basic
```

Platform-broker suites import their profile, browser-launch, token-cache, account, and response assertions from `e2e-test-utils`. The account and response assertions read the sample's Profile page; the account assertion checks broker linkage, while the response assertion also requires `fromPlatformBroker: true`.

The [`./test/kmsi-basic.spec.ts`](./test/kmsi-basic.spec.ts) suite verifies that both standard web and Encrypted Authorize Response sign-ins with KMSI persist across a complete browser restart:

```powershell
npm run test:e2e:kmsi
```

These web-flow KMSI scenarios are enabled in the 3P e2e pipeline.

A separate [`./test/ear-platform-broker.spec.ts`](./test/ear-platform-broker.spec.ts) suite exercises symmetric and asymmetric EAR combined with the platform broker through redirect, popup, silent sign-in and broker token renewal. It is excluded from CI (the pipeline `testFilter` runs only `ear-basic`) because the platform broker is only available locally. To run it locally, set `SSO_EXTENSION_PATH` to the unpacked "Microsoft Single Sign On" extension directory (the folder containing its `manifest.json`):

```powershell
# PowerShell — set before running the EAR tests
$env:SSO_EXTENSION_PATH = "C:\Users\<you>\AppData\Local\Microsoft\Edge\User Data\Default\Extensions\ppnbnpeolgkicgegkbkbjmhlideopiji\<version>"
npm run test:e2e -- --runInBand --runTestsByPath test\ear-platform-broker.spec.ts
```

The path is machine-specific (Edge version subfolder and user profile vary). If the platform-broker suite is run without this variable set, it fails fast with a clear error.

The local-only [`./test/platform-broker-kmsi.spec.ts`](./test/platform-broker-kmsi.spec.ts) suite verifies the expected behavior that a platform-broker sign-in returns the KMSI claim and can be restored silently after restarting the browser with the same profile. It is intentionally excluded from the pipeline because WAM and the native broker environment are unavailable there:

```powershell
npm run test:e2e:platform-broker-kmsi
```

The local-only [`./test/ear-platform-broker-kmsi.spec.ts`](./test/ear-platform-broker-kmsi.spec.ts) suite covers the combined KMSI + EAR + platform-broker scenario using `?ear=true&platformBroker=true`. It verifies EAR processing, broker provenance and cache behavior, then closes the entire browser and silently restores the same account from the persistent profile:

```powershell
npm run test:e2e:ear-platform-broker-kmsi
```

This combined suite requires a WAM-enabled Windows machine, the Microsoft SSO extension configured through `SSO_EXTENSION_PATH`, and `com.microsoft.browsercore` registered for Chrome for Testing. It fails with an actionable prerequisite error instead of falling back to a web flow. Keep it local/self-hosted-only until the e2e pipeline has a suitable WAM-enabled Windows agent.

## Learn more

- [MSAL.js documentation](../../../lib/msal-browser/README.md)
- [Express.js documentation](https://expressjs.com/)
- [Microsoft Graph documentation](https://docs.microsoft.com/en-us/graph/)
