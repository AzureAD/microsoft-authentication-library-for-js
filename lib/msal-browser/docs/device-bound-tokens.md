# Acquiring Device Bound Tokens using platform brokers

MSAL.js supports acquiring tokens from the platform broker, say Web Account Manager (WAM) on Windows and Mac Broker on Mac. These tokens are bound to the device they were acquired on and are not cached in the browser's localStorage or sessionStorage.

## Supported Environment

This feature is currently only supported in the following environment:

-   A machine running a Windows build that supports the feature (more to come on this) or a Company Portal managed Mac with a specific Mac OS version (more to come on this).
-   Chrome and Edge browsers or Teams
-   [Windows Accounts extension](https://chrome.google.com/webstore/detail/windows-accounts/ppnbnpeolgkicgegkbkbjmhlideopiji) (version 1.0.5 or higher) is installed if using Chrome or Edge, unless using the [Edge DOM API preview](#acquiring-device-bound-tokens-using-dom-api)
-   App must be hosted on `https`

Additionally, this feature is currently only supported for Work and School Accounts

## Enable the feature in MSAL.js

Platform broker support is enabled by default for compatible protocols. No explicit opt-in is required. To disable it and use only web-based flows, set `system.allowPlatformBroker` to `false`:

```javascript
const msalConfig = {
    auth: {
        clientId: "insert-clientId",
    },
    system: {
        allowPlatformBroker: false,
    },
};
```

Platform brokering is disabled by default in OIDC protocol mode, where explicitly setting `allowPlatformBroker` to `true` is not supported. The experimental DOM API transport still requires a separate opt-in as described [below](#acquiring-device-bound-tokens-using-dom-api).

Call and await the `initialize` API before invoking any other MSAL.js API:

```javascript
const pca = new PublicClientApplication(msalConfig);

// Initialize discovers the available platform-broker transport
await pca.initialize();

// Call handleRedirectPromise, after initialization is complete
await pca.handleRedirectPromise();

// After initialize and handleRedirectPromise have completed, you may call any of the other APIs as you would without this feature
pca.acquireTokenSilent();
```

With platform brokering enabled, users accessing your app from a supported environment can acquire device bound tokens. Users in non-supported environments continue to acquire tokens through the traditional web-based flows.

## Differences when using Platform Broker to acquire tokens

There are a few things that may behave a little differently when acquiring tokens through the platform broker.

-   All cache related configuration applies only to MSAL's local cache. The platform broker controls its own, more secure, cache which is used instead of browser storage and it does not support configuration of its cache behavior. This means you may receive a cached token regardless of the value of request parameters such as: `forceRefresh`, `cacheLookupPolicy` or `storeInCache`. In addition, tokens received from the platform broker are _not_ stored in local or session storage regardless of what you have configured on PublicClientApplication.
-   If the platform broker needs to prompt the user for interaction a system prompt will be opened. This prompt looks a bit different from the browser popup windows you may be used to.
-   Switching your account in the platform broker prompt is not supported and MSAL.js will throw an error (Error Code: user_switch) if this happens. It is your app's responsibility to catch this error and handle it in a way that makes sense for your scenarios (e.g. Show an error page, retry with the new account, retry with the original account, etc.)

For platform-broker requests, only `acquireTokenSilent` checks MSAL's internal access-token cache, according to `cacheLookupPolicy` in its request. `RefreshTokenAndNetwork` and `Skip` bypass that lookup and call the platform broker. Popup, SSO, redirect, and authorization-code exchange flows call the platform broker without looking up cached tokens first. The platform broker may still return a token from its own cache. Web-based and nested-app authentication flows are unchanged.

### DPoP with the platform broker

> [!WARNING]
> Although MSAL Browser contains the client implementation, end-to-end platform-broker DPoP is not generally available today.
>
> It requires all of the following:
>
> -   A Windows build with broker DPoP support. Such builds are not currently available through public Windows releases.
> -   A Microsoft Entra-joined device configured for platform-broker authentication.
> -   Either the Windows Accounts extension or an explicitly enabled Edge Platform Authentication DOM API preview.
> -   Server-side DPoP support and enablement in the Microsoft Entra token service and target resource.
>
> Unless your environment has been explicitly enabled for a coordinated preview, treat platform-broker DPoP as unavailable and do not depend on it for production use. APIs and behavior may change.

#### Availability and provider selection

Within an explicitly enabled preview environment, DPoP broker support is available through the Windows Accounts extension or the Edge Platform Authentication DOM API. To use the DOM API, enable the configuration described [below](#acquiring-device-bound-tokens-using-dom-api). Applications use the same DPoP request and result APIs with either transport; no transport-specific DPoP settings are required.

#### Broker binding outcomes

Through either broker transport, MSAL asks the platform broker to use broker-attested binding as a best-effort security improvement. With an L1 outcome, the token is bound to an MSAL-generated browser key and MSAL creates the resource proof locally. With an L3 outcome, the platform broker supplies the resource proof. Token issuance and Conditional Access determine whether the available binding satisfies tenant policy; applications receive and use the resulting DPoP token in the same way regardless of the binding mechanism.

MSAL rejects invalid or inconsistent broker responses instead of returning an unbound token. Application-managed DPoP keys are not supported through either broker transport.

#### Redirect key persistence

For L1 outcomes through either broker transport, `acquireTokenRedirect()` requires [IndexedDB](https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API) to retain the MSAL-generated key until the request resumes through `handleRedirectPromise()`. The request fails if the key cannot be persisted. L3 outcomes use a broker-generated proof and do not require browser-key persistence.

#### Request requirements and limitations

DPoP requests must include the resource method and URI used to build the proof.

#### Resource-server nonce challenges

Applications can provide a resource-server nonce through `loadDpopNonce`. For an L1 outcome, MSAL includes the nonce when it generates the resource proof locally. For an L3 outcome, MSAL forwards the nonce to the platform broker, which includes it in the broker-generated proof. Applications must not pass `pop_nonce` through `extraParameters`.

For the complete request shape, proof usage, and nonce-challenge retry flow, see [DPoP for PublicClientApplication](./access-token-proof-of-possession.md#dpop-for-publicclientapplication) and [Resource-server nonce challenges](./access-token-proof-of-possession.md#resource-server-nonce-challenges).

## Acquiring Device Bound Tokens using DOM API

MSAL.js also supports acquiring tokens from the platform broker using DOM APIs in Edge. Instead of using a browser extension to communicate with the platform broker, MSAL.js can directly call a DOM API in the Edge browser, which in turn invokes the platform broker to acquire tokens.

-   This feature is currently only supported in the Edge browser and all other OS requirements mentioned above still apply. (more details to come).
-   This feature is currently only in private-preview and requires special enablement.

To enable this feature, set the `allowPlatformBrokerWithDOM` flag to true in the `experimental` section of your configuration object like so:

```javascript
const msalConfig = {
    auth: {
        clientId: "insert-clientId",
    },
    system: {
        allowPlatformBroker: true,
    },
    experimental: {
        allowPlatformBrokerWithDOM: true,
    },
};
```

Note: The `allowPlatformBroker` flag must also resolve to true (the default for compatible protocols) to use this feature. There will be a configuration error - `invalid_platform_broker_configuration` if `allowPlatformBrokerWithDOM` is set to true while `allowPlatformBroker` is false.

Eventually, in a future major version, this flag will be merged with `allowPlatformBroker` and MSAL.js will make the decision to use either the browser extension or DOM APIs based on the environment automatically. The behavior and availability of `experimental` flags is subject to change at any time, without following semver rules.
