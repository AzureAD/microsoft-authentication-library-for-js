# Configuration Options

Before you start here, make sure you understand how to [initialize an app object](./initialization.md).

The MSAL library has a set of configuration options that can be used to customize the behavior of your authentication flows. These options can be set either in the constructor of the `PublicClientApplication` object or as part of the [request APIs](./request-response-object.md). Here we describe the configuration object that can be passed into the `PublicClientApplication` constructor.

## Using the config object

The configuration object has the following structure, and can be passed into the `PublicClientApplication` constructor. The only required config parameter is the client ID of the application. Everything else is optional, but may be required depending on your tenant and application model.

```javascript
const msalConfig = {
    auth: {
        clientId: "enter_client_id_here",
        authority: "https://login.microsoftonline.com/common",
        knownAuthorities: [],
        cloudDiscoveryMetadata: "",
        redirectUri: "enter_redirect_uri_here",
        postLogoutRedirectUri: "enter_postlogout_uri_here",
        navigateToLoginRequestUrl: true,
        clientCapabilities: ["CP1"],
    },
    cache: {
        cacheLocation: "sessionStorage",
    },
    system: {
        loggerOptions: {
            loggerCallback: (
                level: LogLevel,
                message: string,
                containsPii: boolean
            ): void => {
                if (containsPii) {
                    return;
                }
                switch (level) {
                    case LogLevel.Error:
                        console.error(message);
                        return;
                    case LogLevel.Info:
                        console.info(message);
                        return;
                    case LogLevel.Verbose:
                        console.debug(message);
                        return;
                    case LogLevel.Warning:
                        console.warn(message);
                        return;
                }
            },
            piiLoggingEnabled: false,
        },
        windowHashTimeout: 60000,
        iframeHashTimeout: 6000,
        loadFrameTimeout: 0,
        protocolMode: "AAD",
        serverTelemetryEnabled: false,
    },
    telemetry: {
        application: {
            appName: "My Application",
            appVersion: "1.0.0",
        },
    },
};

const msalInstance = new PublicClientApplication(msalConfig);
```

## Configuration Options

### Auth Config Options

| Option                      | Description                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | Format                                                                                                                                       | Default Value                                                               |
| --------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| `clientId`                  | App ID of your application. Can be found in your [portal registration](../README.md#prerequisites).                                                                                                                                                                                                                                                                                                                                                                                                                           | UUID/GUID                                                                                                                                    | None. This parameter is required in order for MSAL to perform any actions.  |
| `authority`                 | URI of the tenant to authenticate and authorize with. Usually takes the form of `https://{uri}/{tenantid}` (see [Authority](../../msal-common/docs/authority.md))                                                                                                                                                                                                                                                                                                                                                          | String in URI format with tenant - `https://{uri}/{tenantid}`                                                                                | `https://login.microsoftonline.com/common`                                  |
| `knownAuthorities`          | An array of known authority URIs. Used in B2C and CIAM scenarios. For CIAM with Entra External ID, include the GUID-based issuer host if it differs from the authority host (see [Authority - CIAM](../../msal-common/docs/authority.md#ciam-issuer-validation-and-knownauthorities)).                                                                                                                                                                                                                                     | Array of strings in URI format                                                                                                               | Empty array `[]`                                                            |
| `cloudDiscoveryMetadata`    | A string containing the cloud discovery response. Used in AAD scenarios. See [Performance](../../msal-common/docs/performance.md) for more info                                                                                                                                                                                                                                                                                                                                                                            | string                                                                                                                                       | Empty string `""`                                                           |
| `authorityMetadata`         | A string containing the .well-known/openid-configuration endpoint response. See [Performance](../../msal-common/docs/performance.md) for more info                                                                                                                                                                                                                                                                                                                                                                         | string                                                                                                                                       | Empty string `""`                                                           |
| `redirectUri`               | URI where the authorization code response is sent back to. Whatever location is specified here must have the MSAL library available to handle the response.                                                                                                                                                                                                                                                                                                                                                                | String in absolute or relative URI format                                                                                                    | Login request page (`window.location.href` of page which made auth request) |
| `postLogoutRedirectUri`     | URI that is redirected to after a logout() call is made.                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | String in absolute or relative URI format. Pass `null` to disable post logout redirect.                                                      | Login request page (`window.location.href` of page which made auth request) |
| `popupRelayUri`             | URI of a first-party, top-level "popup-relay" page used to acquire tokens (and log out) interactively from inside a cross-origin iframe, where third-party storage partitioning and COOP would otherwise break the popup flow. When set, `acquireTokenPopup`/`logoutPopup` open this page top-level and relay the flow through it. Must be same-origin as the app. See [Popup relay for cross-origin iframes](#popup-relay-for-cross-origin-iframes).                                                                      | String in absolute or relative (same-origin) URI format.                                                                                     | Empty string `""` (disabled)                                                |
| `popupRelayProtocolVersion` | Wire protocol served by `popupRelayUri`. `1` is **deprecated due to security concerns** and retained only for compatibility with previous relay bundles. `2` requires an endpoint calling `runPopupRelay({ protocolVersion: 2 })` and authenticates navigation through a one-time opener handoff. No automatic downgrade occurs. See [Popup relay migrating and retiring v1](#popup-relay-migrating-and-retiring-v1). | `1` or `2` | `1` |
| `navigateToLoginRequestUrl` | If `true`, will navigate back to the original request location before processing the authorization code response. If the `redirectUri` is the same as the original request location, this flag should be set to false.                                                                                                                                                                                                                                                                                                     | boolean                                                                                                                                      | `true`                                                                      |
| `clientCapabilities`        | Array of capabilities to be added to all network requests as part of the `xms_cc` claims request (see: [Client capability in MSAL](../../msal-common/docs/client-capability.md))                                                                                                                                                                                                                                                                                                                                           | Array of strings                                                                                                                             | `[]`                                                                        |
| `azureCloudOptions`         | A defined set of azure cloud options for developers to default to their specific cloud authorities, for specific clouds supported please refer to the [AzureCloudInstance](https://aka.ms/msaljs/azure_cloud_instance)                                                                                                                                                                                                                                                                                                     | [AzureCloudOptions](https://azuread.github.io/microsoft-authentication-library-for-js/ref/modules/_azure_msal_common.html#azurecloudoptions) | [AzureCloudInstance.None](https://aka.ms/msaljs/azure_cloud_instance)                      |
| `onRedirectNavigate`        | A callback that will be passed the url that MSAL will navigate to in redirect flows. Returning false in the callback will stop navigation.                                                                                                                                                                                                                                                                                                                                                                                 | `(url: string) => boolean \| void`                                                                                                           | `undefined`                                                                 |
| `instanceAware`             | A flag of whether the STS will send back additional parameters to specify where the tokens should be retrieved from.                                                                                                                                                                                                                                                                                                                                                                                                       | boolean                                                                                                                                      | `false`                                                                     |
| `isMcp`                     | If true, a `resource` parameter is required on all token requests. Used for MCP flows. See [MCP documentation](mcp.md) for more details.                                                                                                                                                                                                                                                                                                                                                                                   | boolean                                                                                                                                      | `false`                                                                     |
| `originCheck`               | Whether MSAL computes the origin check behind the `pocd` authorize parameter, which tells Entra it may omit the `Cross-Origin-Opener-Policy` response header. Applies to every authorize and end-session request — popup, redirect and silent, in GET, POST and EAR form. Set to `false` to skip the check and always send `pocd=1`, taking responsibility for the framing threat model. Implied `false` by `system.enableLegacyPolling`. See [COOP and popup responses](#cross-origin-opener-policy-and-popup-responses). | boolean                                                                                                                                      | `true`                                                                      |

#### Popup relay for cross-origin iframes

`popupRelayUri` lets `acquireTokenPopup` (and `logoutPopup`) work when your app runs inside an untrusted, cross-origin iframe — a context where third-party storage partitioning and COOP normally break the popup flow. When set, MSAL opens the relay page top-level (on your own origin) instead of navigating the popup straight to the identity provider, and that page relays the response back to the embedded frame. No tokens, PKCE verifier, or EAR key cross the window boundary.

Setup:

-   Host a same-origin page at `popupRelayUri` that calls `runPopupRelay()` from the `@azure/msal-browser/popup-relay` sub-export. It opens the IdP child popup, so call it from a user gesture (e.g. a "Continue" button click) so popup blockers don't block it. For new deployments, explicitly select protocol `2` in both the app and relay page as shown below.
-   `allowedAuthorityOrigins` remains optional in both protocols. Pins restrict destinations but are not a prerequisite for v1 compatibility or the v2 authenticated handoff. See [Securing the relay page](#securing-the-relay-page).
-   Point your `redirectUri` (and, for logout, `postLogoutRedirectUri`) at a page that calls `broadcastResponseToMainFrame()` from the `@azure/msal-browser/redirect-bridge` sub-export.

Caveats:

-   The relay is a browser **SPA-only** mechanism (`PublicClientApplication` in `@azure/msal-browser`). It brokers the standard interactive popup auth-code flow through a same-origin page and is **not** intended for native app, platform broker (WAM), Nested App Auth, or confidential-client / server-side scenarios.
-   `popupRelayUri` must resolve to the **same origin** as the app; a cross-origin value throws `popup_relay_unsupported_flow` with sub-error `popup_relay_cross_origin` (see [errors](../../../docs/errors.md#popup_relay_unsupported_flow)).
-   The relay page opens the IdP popup, so it must be triggered by a user gesture.
-   The auth-code (GET), `form_post`, and EAR response modes are all supported.
-   Compatibility is determined by the selected wire protocol, not identical MSAL package versions. Existing apps and relay pages continue using v1 by default. V2 endpoints reject v1 descriptors, and v2 clients never fall back to v1.

##### Popup relay migrating and retiring v1

**Popup relay v1 is deprecated due to security concerns.** It executes URL-fragment descriptors without authenticating their provenance and retains arbitrary HTTPS navigation/form-submission risk when origins are not pinned. V1 remains the default only for compatibility during migration; use v2 for new deployments and retire existing v1 endpoints. Upgrading the package alone does not remove that exposure. Keeping an unpinned v1 endpoint during migration is temporary risk acceptance, not full remediation.

The endpoint paths here are examples hosted by the application; MSAL does not create server routes or schedule retirement.

1. Deploy a separate `/relay-v2` page first. Keep `/relay` on its existing v1 handler so previous bundles and already-open app tabs continue working. In each page's Continue-click handler:

    ```javascript
    // Existing /relay page: deprecated v1, retained only during migration.
    runPopupRelay();

    // Separate /relay-v2 page: fixed to v2 by its deployed code.
    runPopupRelay({ protocolVersion: 2 });
    ```

    These are alternative handlers for different pages, not two calls on the same page. Do not select the endpoint's protocol from URL parameters: an attacker must not be able to downgrade `/relay-v2`.

2. Deploy updated apps pointing to the new endpoint and explicitly selecting v2:

    ```javascript
    const msalConfig = {
        auth: {
            clientId: "your-client-id",
            popupRelayUri: "/relay-v2",
            popupRelayProtocolVersion: 2,
        },
    };
    ```

    V2 keeps the navigation descriptor in the app's pending request and sends only the id in the relay URL. Both GET and POST/EAR requests, as well as popup logout, use the selected protocol. Request performance events include the top-level `popupRelayProtocolVersion` field declared in msal-common's `PerformanceEvent`; v2 also records `ext.popupRelayRequestSent` after posting the descriptor. That field does not prove receipt or completed authentication. These fields do not introduce a telemetry uploader.

3. After the application's agreed transition window, explicitly retire `/relay` and every alias serving its v1 handler. Replace it with an inert upgrade/reload page that does not call `runPopupRelay()`, or replace its handler with v2-only behavior and display reload guidance when `popup_relay_protocol_mismatch` is thrown. A v2-only handler rejects legacy descriptors before opening a child or submitting a form. Already-open v1 app tabs must reload after retirement; do not silently redirect their descriptors to v2.

    Account for CDN, browser, and service-worker caches when retiring the page. A rollback must not restore an unrestricted v1 endpoint. There is no automatic cutoff in the SDK, and retaining the legacy endpoint indefinitely retains the risk.

| App | Relay endpoint | Result |
| --- | --- | --- |
| Previous SDK, or updated SDK with default protocol `1` | Previous or updated v1 handler | Deprecated legacy flow; optional pins and legacy risk are unchanged. |
| Updated SDK with protocol `2` | Updated v2 handler | Authenticated handoff, with optional destination pins. |
| V1 caller | Updated v2-only handler | Rejected before navigation; relay page can display reload guidance. |
| V2 caller | Updated v1-only handler | Rejected with `popup_relay_protocol_mismatch`; no fallback. |
| V2 caller | Previous v1 bundle | Cannot complete v2; may time out because that bundle cannot report a protocol mismatch. |

##### Securing the relay page

Both protocols validate request shape and require absolute HTTPS targets without embedded credentials. Active and local schemes (`javascript:`, `data:`, `blob:`, `file:`) are rejected.

Only v2 authenticates the navigation request:

-   The app retains the actual navigation in memory. The relay reserves a fresh blank child popup during the user gesture, then obtains the navigation through a `postMessage` handoff. Both sides check the message origin, sending window, and request id. A per-document nonce binds the one-time handoff to the current relay document. A v2 endpoint never executes a navigation descriptor from its URL, even after a timeout.
-   The opener must be the same-origin app frame, but that frame may itself be embedded by a cross-origin host. The handoff does not use shared storage or a cross-partition `BroadcastChannel`.
-   `allowedAuthorityOrigins` additionally pins acceptable destinations in either protocol. An explicitly empty array rejects every destination. Omitting it does not restrict HTTPS origins; in v2 an authenticated app request is still mandatory. Entries are compared by origin, so a full configured authority such as `https://login.microsoftonline.com/common` also works. This preserves B2C, CIAM, sovereign-cloud, and custom-authority support.

As defense in depth, serve the relay page with a Content Security Policy that blocks `javascript:` URLs (for example a `script-src` directive without `unsafe-inline`, and a restrictive `default-src`).

#### Cross-Origin-Opener-Policy and popup responses

Entra sends a `Cross-Origin-Opener-Policy` (COOP) response header on `/authorize`. COOP severs the link between a popup and its opener, which stops a malicious opener from reading the popup's `location` — and also stops the opener from observing `popupWindow.closed`. The severance is irreversible: it persists even after the popup navigates back to your origin.

MSAL therefore delivers popup responses over a `BroadcastChannel` "redirect bridge" rather than by reading the popup's URL. This is the default and needs no configuration.

##### Choosing a response mechanism

| Your app runs...                                     | Use                                                           |
| ---------------------------------------------------- | ------------------------------------------------------------- |
| Top-level, or framed by same-origin ancestors        | Default redirect bridge — nothing to configure                |
| Inside a cross-origin iframe                         | [`auth.popupRelayUri`](#popup-relay-for-cross-origin-iframes) |
| Inside a cross-origin iframe, no relay page possible | `system.enableLegacyPolling` (see caveats below)              |

The bridge fails in a cross-site iframe because third-party storage partitioning gives the frame a different `BroadcastChannel` partition than the popup, so the response never arrives. Different ports on the same hostname are cross-origin but still same-site and do not, by themselves, create this partition mismatch. `popupRelayUri` solves the cross-site case by routing the flow through a top-level page on your own origin; legacy polling solves it by not using the channel at all.

##### The `pocd` parameter

See [PocdSample](../../../samples/msal-browser-samples/PocdSample/README.md) for a runnable example of trusted and untrusted opener scenarios, with GET/POST sign-in, logout, and negative-response E2E coverage.

When MSAL can show that no untrusted window is able to reach the window driving the request, it sends `pocd=1` ("popup origin check done") on the request, and Entra may then omit the COOP header. MSAL sends the parameter only when it computes `1`; it is never sent as `0`.

The check is evaluated per request and covers **every** flow — `acquireTokenPopup`, `acquireTokenRedirect`, `ssoSilent`, `acquireTokenSilent`, `logoutPopup` and `logoutRedirect` — in the auth-code (GET), form-post and EAR response modes alike. It checks the app's hosting environment, not the authentication popup after navigation. Direct popup requests that supply a different `popupWindowParent` also require that window's hosting environment to pass; a trusted app must not assert safety on behalf of a parent with untrusted ancestors or an untrusted opener.

The check passes when **both** hold:

-   every ancestor frame is same-origin with the app, and
-   every transitive top-level opener and its ancestor frames are same-origin, until a window without an opener is reached.

Reading the opener from the top-level window matters: a framed document always reports `window.opener === null`, so checking only the current frame would pass while an untrusted opener still held a handle on the top window.

Popup relays use the same check; configuring a relay does not establish isolation from untrusted ancestors or openers. Both relay protocols open a fresh unnamed child window. In an untrusted topology, the relay uses the redirect bridge without asserting `pocd=1`.

-   **Legacy polling** — polling cannot work while COOP is enforced, so enabling it implies `auth.originCheck: false` and always asserts `pocd=1`.

##### Legacy polling callback and COOP requirements

With `system.enableLegacyPolling: true`, point `redirectUri` and
`postLogoutRedirectUri` at a same-origin callback page that leaves the response
query/fragment intact. Do **not** run `broadcastResponseToMainFrame()`,
`handleRedirectPromise()`, an app router, or other response-processing code on
that page: the opener's popup/iframe poller must read the response first. An
otherwise empty callback page with a meaningful title is sufficient. See the
[legacy callback setup](../../../samples/msal-browser-samples/LegacyPollingSample/README.md#callback-page).

Legacy popup polling requires the opener connection to survive the **entire**
round-trip. Strict `Cross-Origin-Opener-Policy: same-origin` on the app is
incompatible with cross-origin sign-in. `same-origin-allow-popups` on the app can
retain popups whose cross-origin responses omit COOP or use `unsafe-none`; do not
remove that compatible policy solely to enable polling. An enforcing policy on
any cross-origin document in the popup's navigation chain can still sever the
connection. The callback must also preserve that connection. Prefer the default
redirect bridge or popup relay when possible.

##### Opting out

Set `auth.originCheck: false` when your app cannot use the bridge or the relay and you accept the risk. MSAL then sends `pocd=1` without verifying anything, so COOP is omitted and an untrusted opener of the top-level window can reach the auth popup. MSAL logs a warning when this option is disabled **and** the risky topology is actually present.

Protection against auth-code theft in this mode rests on PKCE, the `redirect_uri` allow-list on the app registration, and single-use short-lived auth codes. Only opt out where the threat model excludes arbitrary cross-origin top-level openers — for example Office Add-ins or trusted WebView hosts.

### Cache Config Options

| Option          | Description                         | Format                                                                                                  | Default Value    |
| --------------- | ----------------------------------- | ------------------------------------------------------------------------------------------------------- | ---------------- |
| `cacheLocation` | Location of token cache in browser. | String value that must be one of the following: `"sessionStorage"`, `"localStorage"`, `"memoryStorage"` | `sessionStorage` |

See [Caching in MSAL](./caching.md) for more.

### System Config Options

Platform broker support (`system.allowPlatformBroker`) is enabled by default for compatible protocols. Set it to `false` to use only web-based flows. It defaults to `false` in OIDC mode, where enabling it explicitly is not supported. The experimental `allowPlatformBrokerWithDOM` option remains disabled by default. See [device-bound tokens](./device-bound-tokens.md) for supported environments and initialization requirements.

| Option                   | Description                                                                                                                                                                                                                                                                                                                                                                                                 | Format                               | Default Value                        |
| ------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------ | ------------------------------------ |
| `loggerOptions`          | Config object for logger.                                                                                                                                                                                                                                                                                                                                                                                   | See [below](#logger-config-options). | See [below](#logger-config-options). |
| `navigatePopups`         | Sets whether popups are opened and navigated to later. By default, this flag is set to true. When set to true, blank popups are opened and navigates to login domain. When set to false, popups are opened directly to the login domain. This can be set to false for scenarios where `about:blank` is not supported, e.g. desktop apps or progressive web apps.                                            | boolean                              | `true`                               |
| `allowRedirectInIframe`  | By default, MSAL will not allow redirect operations to be initiated when the application is inside an iframe. Set this flag to `true` to remove this check.                                                                                                                                                                                                                                                 | boolean                              | `false`                              |
| `cryptoOptions`          | Config object for crypto operations in the browser.                                                                                                                                                                                                                                                                                                                                                         | See [below](#crypto-config-options) | See [below](#crypto-config-options) |
| `popupBridgeTimeout`     | Timeout in milliseconds to wait for the popup to send its response via BroadcastChannel. If the user closes the popup without completing authentication, `loginPopup` or `acquireTokenPopup` will reject with a `timed_out` error after this timeout. See [Popup closure detection](./login-user.md#popup-closure-detection-and-interactionstatus).                                                         | integer (milliseconds)               | `60000`                              |
| `iframeBridgeTimeout`    | Timeout in milliseconds to wait for a hidden iframe to send its response via BroadcastChannel during silent token acquisition (`ssoSilent`, `acquireTokenSilent`). If the iframe does not respond within this time, the call will reject with a `timed_out` error.                                                                                                                                          | integer (milliseconds)               | `10000`                              |
| `protocolMode`           | Enum representing the protocol mode to use. If `"AAD"`, will function on the OIDC-compliant AAD v2 endpoints; if `"OIDC"`, will function on other OIDC-compliant endpoints.                                                                                                                                                                                                                                 | string                               | `"AAD"`                              |
| `serverTelemetryEnabled` | Enables MSER server telemetry headers and browser cache writes for failed requests. When `false`, MSAL does not send MSER headers and does not persist server telemetry data to browser storage. This option is deprecated and will be removed in a future release.                                                                                                                                         | boolean                              | `false`                              |
| `enableLegacyPolling`    | Opt in to legacy hash polling for `acquireTokenPopup`, `logoutPopup` and `ssoSilent`. Requires a passive same-origin callback (no redirect bridge) and a COOP-compatible popup round-trip. The app may use `same-origin-allow-popups` when cross-origin responses omit enforcing COOP. Prefer `auth.popupRelayUri` where possible. See [legacy callback and COOP requirements](#legacy-polling-callback-and-coop-requirements). | boolean                              | `false`                              |

#### Logger Config Options

| Option              | Description                                                             | Format                                                                                      | Default Value                          |
| ------------------- | ----------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- | -------------------------------------- |
| `loggerCallback`    | Callback function which handles the logging of MSAL statements.         | Function - `loggerCallback: (level: LogLevel, message: string, containsPii: boolean): void` | See [above](#using-the-config-object). |
| `piiLoggingEnabled` | If true, personally identifiable information (PII) is included in logs. | boolean                                                                                     | `false`                                |

#### Crypto Config Options

| Option         | Description                                                                                                                                                                         | Format       | Default Value |
| -------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------ | ------------- |
| `useMsrCrypto` | Whether to use [MSR Crypto](https://github.com/microsoft/MSR-JavaScript-Crypto) if available in the browser (and other crypto interfaces are not available).                        | boolean      | `false`       |
| `entropy`      | Cryptographically strong random values used to seed MSR Crypto (e.g. `crypto.randomBytes(48)` from Node). 48 bits of entropy is recommended. Required if `useMsrCrypto` is enabled. | `Uint8Array` | `undefined`   |

### Telemetry Config Options

| Option        | Description                                      | Format                                                                                  | Default Value                                                                                 |
| ------------- | ------------------------------------------------ | --------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| `application` | Telemetry options for applications using MSAL.js | See [below](#application-telemetry)                                                     | See [below](#application-telemetry)                                                           |
| `client`      | Telemetry performance client instance            | [IPerformanceClient](../../msal-common/src/telemetry/performance/IPerformanceClient.ts) | [StubPerformanceClient](../../msal-common/src/telemetry/performance/StubPerformanceClient.ts) |

#### Application Telemetry

| Option       | Description                           | Format | Default Value   |
| ------------ | ------------------------------------- | ------ | --------------- |
| `appName`    | Unique string name of an application  | string | Empty string "" |
| `appVersion` | Version of the application using MSAL | string | Empty string "" |
