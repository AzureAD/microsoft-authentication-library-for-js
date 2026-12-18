# Change Log - @azure/msal-browser

<!-- This log was last generated on Thu, 17 Dec 2026 22:06:18 GMT and should not be manually modified. -->

<!-- Start content -->

## 5.32.0

Thu, 17 Dec 2026 22:06:18 GMT

### Minor changes

- Enable platform broker support by default while preserving explicit opt-out and OIDC compatibility [#59](https://msft.ghe.com/security/msal-javascript/pull/59) (sameera.gajjarapu@microsoft.com)
- Bump @azure/msal-common to v16.18.1

### Patches

- Synchronize current upstream source into Proxima [#17](https://msft.ghe.com/security/msal-javascript/pull/17) (shylasummers@microsoft.com)
- Reject pending Nested App Authentication requests when a bridge reports disconnection or disposal. [#39](https://msft.ghe.com/security/msal-javascript/pull/39) (spingale@microsoft.com)
- Support clientCapabilities provided on claims request parameter [#34](https://msft.ghe.com/security/msal-javascript/pull/34) (undefined)
- Validate transitive popup origins, use fresh relay windows, and preserve relay responses after COOP isolation [#25](https://msft.ghe.com/security/msal-javascript/pull/25) (shylasummers@microsoft.com)
- Preserve the request authority tenant when resolving an existing account's cloud [#9052](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/9052) (shylasummers@microsoft.com)

## 5.31.2

Fri, 11 Dec 2026 16:33:59 GMT

### Patches

- Bump @azure/msal-browser to match @azure/msal-browser-1p (msaljsbuilds@microsoft.com)

## 5.31.1

Mon, 07 Dec 2026 19:36:26 GMT

### Patches

- Bump @azure/msal-browser to match @azure/msal-browser-1p (msaljsbuilds@microsoft.com)

## 5.31.0

Wed, 02 Dec 2026 00:30:54 GMT

### Minor changes

- Add optional standardPcaFactory fallback to createNestablePublicClientApplication and wrap NestedAppAuthController.initialize in an InitializeClientApplication root measurement [#9017](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/9017) (kshabelko@microsoft.com)
- Add IPublicClientApplication.loadDpopNonce with origin-scoped PCA-memory state and WAM forwarding (AB#3677519) [#8981](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8981) (hemoral@microsoft.com)
- Support platform-broker DPoP outcomes through the existing DOM API transport [#8968](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8968) (hectormmg@microsoft.com)
- Bump @azure/msal-common to v16.18.0

### Patches

- Clarify trusted destinations for redirectStartPage and mainWindowRedirectUri. [#9006](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/9006) (lalima.sharda@gmail.com)
- Validate broker authorization response state and enforce full-length authentication tags for symmetric encrypted authorization responses. [#9002](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/9002) (thomas.norling@microsoft.com)
- Normalize the Native Auth authority trailing slash before CIAM tenant transformation. [#8996](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8996) (undefined)
- Align Native Auth V2 existing-account sign-up with sign-in scenarios and automatic completion after JIT or MFA. (223556219+Copilot@users.noreply.github.com)
- Preserve server-provided paths and queries for Native Auth V2 HAL and authorize-challenge continuation links, including absolute links, while retaining the configured origin. Record distinct telemetry API IDs for sign-up password and attribute submission. [#8996](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8996) (undefined)
- Remove experimental API warnings from Native Auth APIs [#9005](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/9005) (yongdiwang@microsoft.com)

## 5.30.0

Wed, 18 Nov 2026 21:34:22 GMT

### Minor changes

- Add experimental support for P-384 asymmetric encryption in EAR flows [#8970](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8970) (shylasummers@microsoft.com)
- Add opt-in authenticated popup-relay protocol v2 and explicit protocol mismatch errors; deprecate v1 due to security concerns while preserving compatibility for staged migration and retirement [#8984](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8984) (nugetaad@microsoft.com)
- Bump @azure/msal-common to v16.17.0

### Patches

- Prevent silent web requests for different account tenants from sharing an in-flight token acquisition. [#8989](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8989) (hemoral@microsoft.com)

## 5.29.1

Thu, 12 Nov 2026 18:58:52 GMT

### Patches

- Forward browser instance-aware configuration and redirect request overrides during authorization code redemption [#8959](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8959) (nugetaad@microsoft.com)
- Bump @azure/msal-common to v16.16.2

## 5.29.0

Fri, 06 Nov 2026 23:13:15 GMT

### Minor changes

- Mark Native Auth V2 entry APIs as experimental and require sign-in passwords to be submitted through the requested password state. [#8960](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8960) ()
- Align Native Auth V2 sign-up start with the API. [#8940](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8940) Simplify V2 inputs and resend results. [#8941](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8941) Share V2 password state and results between sign-in and sign-up, validating retained profile attributes before password collection. [#8942](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8942) Support server-directed, multi-step V2 sign-up attribute and password collection. [#8943](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8943) (undefined)
- Support server-directed MFA after Native Auth V2 password reset, including automatic sign-in after MFA. (ydi.w127@gmail.com)
- Bump @azure/msal-common to v16.16.1

### Patches

- Correct Native Auth V2 browser, user-not-found, password, and local-username error classification, add general attribute and MFA/JIT challenge classifiers, and remove obsolete error helpers. [#8961](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8961) (undefined)
- Limit native token-cache lookup to acquireTokenSilent, honor silent cache policies, and preserve ID tokens during platform-broker account updates [#8971](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8971) (lalima.sharda@gmail.com)
- Defer Native Auth V2 sign-in after reset MFA and sign-up/reset JIT [#8973](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8973) (yongdiwang@microsoft.com)

## 5.28.0

Thu, 05 Nov 2026 01:03:50 GMT

### Minor changes

- Support Native Auth V2 JIT email and SMS enrollment during sign-in, sign-up, and password reset. [#8927](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8927) (undefined)
- Implement extension-only WAM DPoP routing outcomes, MSAL-managed request keys, and proof cache policy [#8789](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8789) (hectormmg@microsoft.com)
- Bump @azure/msal-common to v16.16.0

## 5.27.0

Tue, 27 Oct 2026 18:15:10 GMT

### Minor changes

- Add the pocd (popup origin check done) parameter to authorize and end-session requests, preserving computed parameter precedence [#8793](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8793) (kshabelko@microsoft.com)
- Bump @azure/msal-common to v16.15.0

### Patches

- Improve redirect response URL cleanup [#8918](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8918) (lalima.sharda@gmail.com)

## 5.26.0

Wed, 21 Oct 2026 18:37:16 GMT

### Minor changes

- Add Native Auth V2 authorization inputs and challenge validation fixes [#8898](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8898) (yongdiwang@microsoft.com)
- Unify Native Auth V2 authentication method selection [#8899](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8899) (yongdiwang@microsoft.com)
- Expose required and invalid Native Auth V2 attribute IDs [#8900](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8900) (yongdiwang@microsoft.com)
- Bump @azure/msal-common to v16.14.3

### Patches

- Fall back from EAR to authorization code flow with PKCE in Safari [#8903](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8903) (shylasummers@microsoft.com)
- Improve consistency of concurrent silent token requests [#8919](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8919) (sameera.gajjarapu@microsoft.com)
- Identify Nested App Auth performance events with the NAA bridge type [#8864](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8864) (Sameera.Gajjarapu@microsoft.com)

## 5.25.1

Tue, 13 Oct 2026 19:04:35 GMT

### Patches

- Bump @azure/msal-browser to match @azure/msal-browser-1p (msaljsbuilds@microsoft.com)

## 5.25.0

Tue, 06 Oct 2026 20:48:41 GMT

### Minor changes

- Coalesce concurrent platform-broker acquireTokenSilent requests [#8886](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8886) (kshabelko@microsoft.com)

## 5.24.0

Fri, 02 Oct 2026 19:03:42 GMT

### Minor changes

- Bump @azure/msal-browser to match @azure/msal-browser-1p (msaljsbuilds@microsoft.com)
- Bump @azure/msal-common to v16.14.2

### Patches

- Validate cache broadcast context and reload values from persistent storage [#8869](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8869) (spingale@microsoft.com)
- Add observability across extension and DOM platform broker flows [#8824](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8824) (lalimasharda@microsoft.com)
- Allow platform broker token requests with empty scopes [#8863](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8863) (lalima.sharda@gmail.com)

## 5.23.0

Wed, 23 Sep 2026 15:49:43 GMT

### Minor changes

- Add Native Auth V2 password reset, sign-in, sign-up, and SMS MFA flows. [#8830](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8830) (yongdiwang@microsoft.com)
- Add platform broker DPoP request and response contract support [#8772](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8772) (hectormmg@microsoft.com)
- Export shared web broker bridge performance event names. [#8832](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8832) (shylasummers@microsoft.com)

### Patches

- Treat bfcache restoration during redirects as user cancellation [#8839](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8839) (thomas.norling@microsoft.com)
- Preserve the requested resource when caching platform broker access tokens [#8848](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8848) (nugetaad@microsoft.com)

## 5.22.0

Tue, 15 Sep 2026 19:42:08 GMT

### Minor changes

- Export shared web broker bridge runtime utilities from the package root. [#8792](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8792) (shylasummers@microsoft.com)
- Bump @azure/msal-common to v16.14.1

### Patches

- Fix flaky timestamp validation in unit tests [#8796](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8796) (kshabelko@microsoft.com)

## 5.21.0

Wed, 02 Sep 2026 21:15:30 GMT

### Minor changes

- Validate the relayed request in runPopupRelay before navigating and add an optional allowedAuthorityOrigins pin [#8800](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8800) (kshabelko@microsoft.com)

## 5.20.0

Fri, 28 Aug 2026 21:29:53 GMT

### Minor changes

- Enable browser-native PublicClientApplication DPoP acquisition flows [#8735](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8735) (hectormmg@microsoft.com)
- Export IWebBrokerBridgeMessage from the msal-browser package root [#8780](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8780) (shylasummers@microsoft.com)
- Bump @azure/msal-common to v16.14.0

### Patches

- Discard local storage events from another client ids [#8795](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8795) (kshabelko@microsoft.com)
- Relocate the cross-version request adapter into the shared webBrokerBridge module without changing request transformation behavior [#8771](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8771) (shylasummers@microsoft.com)

## 5.19.0

Tue, 18 Aug 2026 20:10:56 GMT

### Minor changes

- Add browser token-binding key lifecycle support for keyId-bound ES256 DPoP keys [#8708](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8708) (hectormmg@microsoft.com)
- Bump @azure/msal-common to v16.13.0

### Patches

- Route NAA BridgeProxy through the shared webBrokerBridge PendingRequestRegistry and consolidate NestedAppAuthAdapter.fromBridgeError through the shared WebBrokerBridgeErrorMap — internal-only, no NAA public API or on-wire changes [#8748](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8748) (shylasummers@microsoft.com)

## 5.18.0

Tue, 04 Aug 2026 20:17:38 GMT

### Minor changes

- Add attribute-tokens support [#8700](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8700) (spingale@microsoft.com)
- Bump @azure/msal-common to v16.12.0

### Patches

- Add internal webBrokerBridge scaffold (shared message interfaces, error taxonomy, pending-request registry) — no callers yet, no public API surface change [#8729](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8729) (shylasummers@microsoft.com)

## 5.17.3

Wed, 29 Jul 2026 00:26:30 GMT

### Patches

- Add single retry with 100ms backoff for token POST transport failures [#8732](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8732) (thomas.norling@microsoft.com)
- Streamline the platform broker request to only include the MSAL JS acquire-token parameters defined in the platform broker contract and params required on the ESTS /token call [#8714](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8714) (lalima.sharda@gmail.com)
- Fill telemetry gaps in platform brokering flow with extension [#8699](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8699) (lalima.sharda@gmail.com)
- Bump @azure/msal-common to v16.11.3

## 5.17.2

Thu, 23 Jul 2026 02:42:29 GMT

## 5.17.1

Wed, 15 Jul 2026 22:35:35 GMT

### Patches

- Add internal ES256/P-256 DPoP crypto support to BrowserCrypto [#8683](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8683) (hectormmg@microsoft.com)
- Bump @azure/msal-common to v16.11.2

## 5.17.0

Tue, 07 Jul 2026 22:16:01 GMT

### Minor changes

- Add auth.popupRelayUri: a double-popup option for apps that customize COOP/storage-partitioning, relaying acquireTokenPopup/logoutPopup through a top-level same-origin relay page (runPopupRelay) so tokens can be acquired from an untrusted cross-origin iframe. [#8687](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8687) (kshabelko@microsoft.com)
- Bump @azure/msal-common to v16.11.1

### Patches

- Fix decode logs script for the standalone mode [#8697](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8697) (kshabelko@microsoft.com)

## 5.16.0

Tue, 30 Jun 2026 21:04:19 GMT

### Minor changes

- Bump @azure/msal-browser to match @azure/msal-browser-1p (msaljsbuilds@microsoft.com)
- Bump @azure/msal-common to v16.11.0

### Patches

- Add previousLibraryVersion to all telemetry events [#8688](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8688) (thomas.norling@microsoft.com)

## 5.15.0

Tue, 23 Jun 2026 22:19:29 GMT

### Minor changes

- Request idToken claims (signin_state, login_hint) by default and add kmsi on AccountInfo [#8656](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8656) (thnorlin@microsoft.com)
- Make correlationId a required parameter on AuthError and all derived error classes [#8609](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8609) (sameera.gajjarapu@microsoft.com)
- Add NativeAccountId property to TenantProfile and deprecate top-level AccountEntity property [#8649](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8649) (lalimasharda@microsoft.com)
- Bump @azure/msal-common to v16.10.0

## 5.14.0

Tue, 16 Jun 2026 19:46:34 GMT

### Minor changes

- Enhance logging functionality by injecting runtime variables into decoded messages [#8644](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8644) (kshabelko@microsoft.com)
- Add package metadata to loggers and fix SKU name [#8647](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8647) (kshabelko@microsoft.com)
- Bump @azure/msal-common to v16.9.0

### Patches

- Initialize BrowserCacheManager in loadExternalTokens for localStorage cache usage [#8642](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8642) (198982749+Copilot@users.noreply.github.com)
- Update API Extractor warning policy and tag internal APIs with @internal [#8653](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8653) (thomas.norling@microsoft.com)

## 5.13.0

Wed, 10 Jun 2026 22:41:33 GMT

### Minor changes

- Add per-type migration telemetry counters for cache migration [#8628](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8628) (thomas.norling@microsoft.com)
- Disable ServerTelemetryManager by default [#8600](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8600) (thomas.norling@microsoft.com)
- Bump @azure/msal-common to v16.8.0

### Patches

- Fix duplicate redirect flows clearing in-flight interaction state [#8637](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8637) (thomas.norling@microsoft.com)
- add logging support for normalizeUrlForComparison when executing handleRedirectPromise [#8625](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8625/) (lalimasharda@microsoft.com)
- Fix silent iframe redirect-bridge listener race condition by registering the response listener before navigating the iframe [#8636](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8636) (thomas.norling@microsoft.com)

## 5.12.0

Fri, 05 Jun 2026 22:24:22 GMT

### Minor changes

- Rename uxNotAllowed error code to uiNotAllowed [#8608](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8608) (198982749+Copilot@users.noreply.github.com)
- Bump @azure/msal-common to v16.7.0

### Patches

- Set document.title during authentication redirects for accessibility and UX [#8624](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8624) (sameera.gajjarapu@microsoft.com)
- Respect redirectStartPage in PlatformAuthInteractionClient.acquireTokenRedirect [#8604](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8604) (lalimasharda@microsoft.com)
- Add PCA functions for custom authentication response handling [#8590](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8590) (kshabelko@microsoft.com)
- Clear old-schema cache entries when encryption key is expired [#8619](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8619) (thomas.norling@microsoft.com)
- bump msal-common to version 16.6.3 [#8622](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8622) (lalimasharda@microsoft.com)

## 5.11.0

Tue, 19 May 2026 19:29:14 GMT

### Minor changes

- Add allowPlatformBrokerWithDOM experimental config flag for DOM-based platform brokering [#8589](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8589) (lalimasharda@microsoft.com)
- Custom Auth: add `requestInterceptor` configuration option that lets apps attach additional `x-*` headers to custom-auth backend requests (e.g., for fraud/bot-detection vendors). Headers without the `x-` prefix and headers starting with reserved prefixes (`x-client-`, `x-ms-`, `x-broker-`, `x-app-`) are filtered out. [#8587](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8587) (shen.jian@live.com)
- Bump @azure/msal-common to v16.6.2

### Patches

- Fix logoutHint to check account loginHint before falling back to idTokenClaims [#8591](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8591) (lalimasharda@microsoft.com)

## 5.10.1

Mon, 11 May 2026 21:48:15 GMT

### Patches

- Bump @azure/msal-common to v16.6.1

## 5.10.0

Thu, 07 May 2026 19:01:04 GMT

### Minor changes

- Add native auth e2e sample app (yongdiwang@microsoft.com)
- Remove duplicate typings in the build output [#8557](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8557) (thomas.norling@microsoft.com)
- Bump @azure/msal-common to v16.6.0

### Patches

- Stop looking in localStorage for temporary cache [#8579](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8579) (-g)

## 5.9.0

Tue, 28 Apr 2026 21:30:31 GMT

### Minor changes

- Bump @azure/msal-browser to match @azure/msal-browser-1p (msaljsbuilds@microsoft.com)
- Bump @azure/msal-common to v16.5.2

### Patches

- Use client_info="1" string value in native auth token requests [#8562](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8562) (jiashen@microsoft.com)
- Fix CookieStorage.getItem and getKeys throwing URIError when unrelated cookies contain invalid percent-encoded sequences [#7531](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/7531) (198982749+Copilot@users.noreply.github.com)

## 5.8.0

Tue, 21 Apr 2026 22:41:19 GMT

### Minor changes

- Add CJS build for redirect-bridge subpath export [#8541](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8541) (kshabelko@microsoft.com)
- Bump @azure/msal-common to v16.5.1

### Patches

- Add flat username (alias) attribute support in sign-up flow [#8536](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8536) (yongdiwang@microsoft.com)
- Update cache schema version to fix bug when upgrading from v4 to v5 [#8545](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8545) (thomas.norling@microsoft.com)
- Improved account filtering when login hint is provided [#8478](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8478) (lalimasharda@microsoft.com)

## 5.7.0

Thu, 16 Apr 2026 22:44:53 GMT

### Minor changes

- Implement redirect bridge for logout flows and update postLogoutRedirectUri in samples [#8489](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8489) (kshabelko@microsoft.com)
- Add support for client data telemetry with CLI_DATA parameter [#8378](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8378) (kshabelko@microsoft.com)
- Bump @azure/msal-common to v16.5.0

### Patches

- Verify if an app is SSO Capable with 24h TTL cached. Add SsoCapable performance event. (sameera.gajjarapu@microsoft.com)
- Fix MsalAuthenticationTemplate passing in undefined SsoSilentRequest [#8520](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8520) (lalimasharda@microsoft.com)
- Attach cached ssoCapable value to ssoSilent and acquireTokenSilent telemetry. Refactor verifySsoCapability to accept request instead of account. (sameera.gajjarapu@microsoft.com)
- Add Platform broker telemetry [#8488](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8488) (lalimasharda@microsoft.com)
- Enable waitForBridgeLateResponse Telemetry [#8509](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8509) (thomas.norling@microsoft.com)
- Add missing client capabilities in platform broker flows [#8428](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8428) (lalimasharda@microsoft.com)

## 5.6.3

Wed, 01 Apr 2026 20:08:59 GMT

### Patches

- Track online/offline status change [#8411](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8411) (thomas.norling@microsoft.com)
- Experimental iframe timeout debugging telemetry [#8470](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8470) (thomas.norling@microsoft.com)
- Thread performanceClient through buildAccountToCache callers for telemetry [#8471](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8471) (ruijungao@microsoft.com)
- Bump @azure/msal-common to v16.4.1

## 5.6.2

Fri, 27 Mar 2026 16:35:28 GMT

### Patches

- Remove hidden iframe after receiving response from the redirect bridge [#8459](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8459) (kshabelko@microsoft.com)
- Cache auth response in sessionStorage and navigate to origin URL without appending auth parameters [#8467](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8467) (kshabelko@microsoft.com)

## 5.6.1

Thu, 19 Mar 2026 23:46:44 GMT

### Patches

- Set correlation ID after initialization for NAA [#8447](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8447) (shylasummers@microsoft.com)
- Bump eslint-config-msal to v0.0.0
- Bump msal-test-utils to v0.0.1
- Bump rollup-msal to v0.0.0

## 5.6.0

Wed, 18 Mar 2026 20:47:24 GMT

### Minor changes

- Add support for client data telemetry with CLI_DATA parameter [#8378](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8378) (kshabelko@microsoft.com)
- Bump @azure/msal-common to v16.4.0
- Bump eslint-config-msal to v0.0.0
- Bump msal-test-utils to v0.0.1
- Bump rollup-msal to v0.0.0

### Patches

- getNativeAccountId() bugfix for v5 [#8105](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8105) (lalimasharda@microsoft.com)

## 5.5.0

Fri, 13 Mar 2026 22:36:58 GMT

### Minor changes

- Add MCP Support [#8363](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8363) (shylasummers@microsoft.com)
- Bump @azure/msal-common to v16.3.0
- Bump eslint-config-msal to v0.0.0
- Bump msal-test-utils to v0.0.1
- Bump rollup-msal to v0.0.0

### Patches

- Additional telemetry for monitor_window_timeout errors [#8385](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8385) (thomas.norling@microsoft.com)
- Fix JSON object conversion in PlatformDOMRequest [#8348](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8348) (lalimasharda@microsoft.com)

## 5.4.0

Mon, 02 Mar 2026 19:25:47 GMT

### Minor changes

- Bump @azure/msal-browser to match @azure/msal-browser-1p (msaljsbuilds@microsoft.com)
- Bump @azure/msal-common to v16.2.0
- Bump eslint-config-msal to v0.0.0
- Bump msal-test-utils to v0.0.1
- Bump rollup-msal to v0.0.0

## 5.3.0

Tue, 24 Feb 2026 21:51:51 GMT

### Minor changes

- Add silentRefreshReason telemetry field to PerformanceEvent #8336 (kshabelko@microsoft.com)
- Bump @azure/msal-common to v16.1.0
- Bump eslint-config-msal to v0.0.0
- Bump msal-test-utils to v0.0.1
- Bump rollup-msal to v0.0.0

### Patches

- Fix syntax error in sessionStorage key for interaction status #8346 (kshabelko@microsoft.com)

## 5.2.0

Tue, 10 Feb 2026 23:04:27 GMT

### Minor changes

- Add correlationId to events [#8288](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8288) (thomas.norling@microsoft.com)
- Bump @azure/msal-common to v16.0.4
- Bump eslint-config-msal to v0.0.0
- Bump msal-test-utils to v0.0.1
- Bump rollup-msal to v0.0.0

### Patches

- Add correlationId to POST authorize request query params [#8309](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8309) (hemoral@microsoft.com)
- Validate NAA broker response account [#8286](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8286) (hemoral@microsoft.com)

## 5.1.0

Wed, 28 Jan 2026 18:43:41 GMT

### Minor changes

- Bump @azure/msal-browser to match @azure/msal-browser-1p (msaljsbuilds@microsoft.com)
- Bump @azure/msal-common to v16.0.3
- Bump eslint-config-msal to v0.0.0
- Bump msal-test-utils to v0.0.1
- Bump rollup-msal to v0.0.0

### Patches

- loadExternalTokens fixes [#8259](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8259) (thomas.norling@microsoft.com)
- Store apiId in cache to track which API cached account information [#8236](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8236) (thomas.norling@microsoft.com)

## 5.0.2

Sat, 17 Jan 2026 03:11:36 GMT

### Major changes

- Remove onRedirectNavigate from endSessionRequest #8066 (shylasummers@microsoft.com)
- Remove getAccountBy APIs at controller level #7807 (hemoral@microsoft.com)
- Refactor event types and InteractionStatus to be more concise #8009 (shylasummers@microsoft.com)
- Changes `asyncPopups` to `navigatePopups` in Configuration #7812 (joarroyo@microsoft.com)
- Move navigateToLoginRequestUrl to request config (hemoral@microsoft.com)
- Remove encodeExtraQueryParams from config #7701 (shylasummers@microsoft.com)
- Remove claims-based caching cleanup code (hemoral@microsoft.com)
- Move loadExternalTokens out of PCA. #7828 (shylasummers@microsoft.com)
- Configuration changes to CacheOptions #7697 (joarroyo@microsoft.com)
- Configuration changes to BrowserAuthOptions #7695 (joarroyo@microsoft.com)
- Remove deprecated functions and parameters (shylasummers@microsoft.com)

### Minor changes

- Remove redundant perf client logging #8079 (kshabelko@microsoft.com)
- Minify logging strings with rollup plugin #8000 (kshabelko@microsoft.com)
- Implement redirect bridge to support COOP [#8118](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8118) (kshabelko@microsoft.com)
- Add support for authorize call using method POST #7997 (hemoral@microsoft.com)
- Add changes in network and interaction client layers to support MFA (shen.jian@live.com)
- Instrument data boundary claim #8074 (kshabelko@microsoft.com)
- [Native Auth] Add MFA related state and results (shen.jian@live.com)
- [Native Auth] Enable the MFA and JIT (SMS) in the public interfaces #8069 (shen.jian@live.com)
- Add PCAFactory and correlation id optional params to createNestablePublicClientApplication #8093 (kshabelko@microsoft.com)
- Move auth error messages out of the bundle #7744 (kshabelko@microsoft.com)
- Pass "forceRefresh" param to NAA bridge #8052 (kshabelko@microsoft.com)
- Instrument timed out and cancelled redirects #7989 (kshabelko@microsoft.com)
- Cache upgrade & rollback support (thomas.norling@microsoft.com)
- Remove queue time instrumentation #7747 (kshabelko@microsoft.com)
- Update AccountInfo construction to include tenant-specific claims #7978 (hemoral@microsoft.com)
- Format logging strings for future minification #7999 (kshabelko@microsoft.com)
- Add support for custom claims and password change required error, #7955 (yongdiwang@microsoft.com)
- Decompose nested telemetry events #7818 (kshabelko@microsoft.com)
- Remove access tokens when cache quota is exceeded #7865 (thomas.norling@microsoft.com)
- Support authentication method registration during Sign-In, #8007 (shen.jian@live.com)
- Decompose nested constants #7782 (kshabelko@microsoft.com)
- Refactor AccountEntity into type #7674 (shylasummers@microsoft.com)
- Add native authentication feaetures for the external ID (shen.jian@live.com)
- Make correlation id mandatory for Logger calls #8071 (kshabelko@microsoft.com)
- Add extraQueryParams for api calls #7974 (yongdiwang@microsoft.com)

### Patches

- Bump @azure/msal-browser to match @azure/msal-browser-1p (msaljsbuilds@microsoft.com)
- Bump @azure/msal-common to v16.0.2
- Add telemetry support for loading external tokens and related events [#8221](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8221) (kshabelko@microsoft.com)
- Use cross-env for environment variable management in build scripts #8191 (kshabelko@microsoft.com)
- Remove beta tag (joarroyo@microsoft.com)
- Bump eslint-config-msal to v0.0.0
- Bump msal-test-utils to v0.0.1
- Bump rollup-msal to v0.0.0
- Update the logic for detecting phone blocked error #8087 (shen.jian@live.com)
- EAR flow falls back to auth code when /authorize returns code [#8156](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8156) (thomas.norling@microsoft.com)
- [Native Auth] Fix the correlation id issue #8078 (shen.jian@live.com)
- Refactor BaseClient usage #8119 (thomas.norling@microsoft.com)
- Introduce the stateType property in state classes for the type detection #8090 (shen.jian@live.com)
- Add pageException to native fatal errors (#8065) (sameera.gajjarapu@microsoft.com)
- Add allow="local-network-access *" attribute to iframe for Chrome 142 compatibility [#8132](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8132) (198982749+Copilot@users.noreply.github.com)
- Export client capabilities helper (thomas.norling@microsoft.com)
- Upgrade/rollback telemetry #7738 (thomas.norling@microsoft.com)
- remove access tokens synchronously (thomas.norling@microsoft.com)
- Adding new UX_NOT_ALLOWED suberror under InteractionRequired error type #7844 (lalimasharda@microsoft.com)
- Clean up BroadcastChannel resources to fix hanging tests #8045 (kshabelko@microsoft.com)
- Add BrokerConnectionEvent to exports (thomas.norling@microsoft.com)
- Throw timeout error in acquireTokenRedirect if the redirect doesn't happen #7867 (thomas.norling@microsoft.com)
- add brokered_request_success event type (shylasummers@microsoft.com)
- Fix exception when using claims with Nested App Auth in JS Runtime environment (#8053) (dasau@microsoft.com)
- Fix redirect loop when URLs contain encoded apostrophes in MSAL Angular standalone components (#7636) (copilot@github.com)
- Rename fromNativeBroker to fromPlatformBroker #7940 (shylasummers@microsoft.com)
- Logger statements updated #7825 (lalimasharda@microsoft.com)
- Backward compatibility support #7962 (yongdiwang@microsoft.com)
- Standalone functions in PCA #7810 (hemoral@microsoft.com)
- Fix v4 merge errors #7726 (joarroyo@microsoft.com)
- Address standalone function refactoring feedback #7992 (hemoral@microsoft.com)

### Changes

- Mark package for prerelease (beta) (msaljsbuilds@microsoft.com)
- Stop exporting PublicClientNext, UrlString, StringUtils, AccountEntity and AccountEntityUtils [#8122](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8122) (thomas.norling@microsoft.com)
- KMSI Support #8123 (thomas.norling@microsoft.com)
- Bump to pre-release alpha (hemoral@microsoft.com)

## 4.28.1

Sat, 17 Jan 2026 01:12:51 GMT

### Patches

- loadExternalTokens fixes [#8242](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8242) (thomas.norling@microsoft.com)
- Bump @azure/msal-common to v15.14.1
- Bump eslint-config-msal to v0.0.0
- Bump msal-test-utils to v0.0.1
- Bump rollup-msal to v0.0.0

## 4.28.0

Tue, 13 Jan 2026 14:23:32 GMT

### Minor changes

- Add native auth e2e sample app (yongdiwang@microsoft.com)
- Add telemetry support for loading external tokens and related events #8231 (kshabelko@microsoft.com)
- Bump @azure/msal-common to v15.14.0
- Bump eslint-config-msal to v0.0.0
- Bump msal-test-utils to v0.0.1
- Bump rollup-msal to v0.0.0

### Patches

- Track ApiId when setting/getting accounts (thomas.norling@microsoft.com)

## 4.27.0

Thu, 04 Dec 2025 05:46:36 GMT

### Minor changes

- Add DOM API configuration, #8171 (sameera.gajjarapu@microsoft.com)
- Bump @azure/msal-common to v15.13.3
- Bump eslint-config-msal to v0.0.0
- Bump msal-test-utils to v0.0.1
- Bump rollup-msal to v0.0.0

## 4.26.2

Wed, 19 Nov 2025 23:13:10 GMT

### Patches

- EAR flow falls back to auth code when /authorize returns code #8111 (thomas.norling@microsoft.com)
- [Native Auth] Remove preview warning and typo fix (shen.jian@live.com)
- Bump @azure/msal-common to v15.13.2
- Bump eslint-config-msal to v0.0.0
- Bump msal-test-utils to v0.0.1
- Bump rollup-msal to v0.0.0

## 4.26.1

Thu, 06 Nov 2025 00:32:05 GMT

### Patches

- Add allow="local-network-access *" attribute to iframe for Chrome 142 compatibility (198982749+Copilot@users.noreply.github.com)
- Bump eslint-config-msal to v0.0.0
- Bump msal-test-utils to v0.0.1
- Bump rollup-msal to v0.0.0

## 4.26.0

Wed, 29 Oct 2025 00:04:33 GMT

### Minor changes

- Don't encrypt localStorage when KMSI returned in idToken (thomas.norling@microsoft.com)
- Bump @azure/msal-common to v15.13.1
- Bump eslint-config-msal to v0.0.0
- Bump msal-test-utils to v0.0.1
- Bump rollup-msal to v0.0.0

## 4.25.1

Fri, 17 Oct 2025 17:09:06 GMT

### Patches

- Introduce the stateType property in state classes for the type detection #8090 (shen.jian@live.com)
- Bump eslint-config-msal to v0.0.0
- Bump msal-test-utils to v0.0.1
- Bump rollup-msal to v0.0.0

## 4.25.0

Thu, 09 Oct 2025 00:57:39 GMT

### Minor changes

- [Native Auth] Enable the MFA and JIT (SMS) in the public interfaces #8069 (shen.jian@live.com)
- Bump eslint-config-msal to v0.0.0
- Bump msal-test-utils to v0.0.1
- Bump rollup-msal to v0.0.0

### Patches

- Update the logic for detecting phone blocked error #8087 (shen.jian@live.com)

## 4.24.1

Tue, 30 Sep 2025 22:02:06 GMT

### Patches

- Add prompt=select_account for native flows (#8062) (sameera.gajjarapu@microsoft.com)
- Add support for "pageException" error to fallback to web (#8064) (sameera.gajjarapu@microsoft.com)
- Bump eslint-config-msal to v0.0.0
- Bump msal-test-utils to v0.0.1
- Bump rollup-msal to v0.0.0

## 4.24.0

Wed, 24 Sep 2025 21:54:45 GMT

### Minor changes

- [Native Auth] Add MFA related state and results (shen.jian@live.com)
- Add changes in network and interaction client layers to support MFA (shen.jian@live.com)
- Instrument data boundary claim #8054 (kshabelko@microsoft.com)
- Bump @azure/msal-common to v15.13.0
- Bump eslint-config-msal to v0.0.0
- Bump msal-test-utils to v0.0.1
- Bump rollup-msal to v0.0.0

## 4.23.0

Wed, 17 Sep 2025 09:50:42 GMT

### Minor changes

- Support authentication method registration during Sign-In, #8007 (shen.jian@live.com)
- Bump eslint-config-msal to v0.0.0
- Bump msal-test-utils to v0.0.1
- Bump rollup-msal to v0.0.0

### Patches

- Pass forceRefresh param to NAA bridge #8042 (kshabelko@microsoft.com)
- Clean up BroadcastChannel resources to fix hanging tests #8044 (kshabelko@microsoft.com)

## 4.22.1

Tue, 09 Sep 2025 20:27:59 GMT

### Patches

- Export client capabilities helper (thomas.norling@microsoft.com)
- Bump eslint-config-msal to v0.0.0
- Bump msal-test-utils to v0.0.1
- Bump rollup-msal to v0.0.0

## 4.22.0

Wed, 03 Sep 2025 21:47:34 GMT

### Minor changes

- Add extraQueryParams for api calls #7974 (yongdiwang@microsoft.com)
- Bump eslint-config-msal to v0.0.0
- Bump msal-test-utils to v0.0.1
- Bump rollup-msal to v0.0.0

## 4.21.1

Wed, 27 Aug 2025 00:59:59 GMT

### Patches

- Backward compatibility support #7962 (yongdiwang@microsoft.com)
- Bump eslint-config-msal to v0.0.0
- Bump msal-test-utils to v0.0.1
- Bump rollup-msal to v0.0.0

## 4.21.0

Tue, 19 Aug 2025 21:26:21 GMT

### Minor changes

- Add Platform Telemetry (PR #7991) (sameera.gajjarapu@microsoft.com)
- Bump @azure/msal-common to v15.12.0
- Bump eslint-config-msal to v0.0.0
- Bump msal-test-utils to v0.0.1
- Bump rollup-msal to v0.0.0

### Patches

- Fix redirect loop when URLs contain encoded apostrophes in MSAL Angular standalone components (#7636) (copilot@github.com)

## 4.20.0

Tue, 12 Aug 2025 22:53:32 GMT

### Minor changes

- Instrument timed out or cancelled pre-redirect requests #7984 (kshabelko@microsoft.com)
- Bump @azure/msal-common to v15.11.0
- Bump eslint-config-msal to v0.0.0
- Bump msal-test-utils to v0.0.1
- Bump rollup-msal to v0.0.0

### Patches

- fixed getNativeAccountId API bug to correctly return current active account if loginhint or sid is not provided #7960 (lalimasharda@microsoft.com)

## 4.19.0

Tue, 05 Aug 2025 20:00:24 GMT

### Minor changes

- Cache upgrade & rollback support (thomas.norling@microsoft.com)
- Update AccountInfo construction to include tenant-specific claims #7949 (hemoral@microsoft.com)
- Bump @azure/msal-common to v15.10.0
- Bump eslint-config-msal to v0.0.0
- Bump msal-test-utils to v0.0.1
- Bump rollup-msal to v0.0.0

## 4.18.0

Wed, 30 Jul 2025 18:23:45 GMT

### Minor changes

- Add support for custom claims and password change required error, #7948 (ydi.w127@gmail.com)
- Bump eslint-config-msal to v0.0.0
- Bump msal-test-utils to v0.0.1
- Bump rollup-msal to v0.0.0

### Patches

- Bump @azure/msal-browser to v4.17.1 (shylasummers@microsoft.com)

## 4.16.0

Wed, 23 Jul 2025 14:54:36 GMT

### Minor changes

- Add support for authorize call using method POST #7920 (hemoral@microsoft.com)
- Bump @azure/msal-common to v15.9.0
- Bump eslint-config-msal to v0.0.0
- Bump msal-test-utils to v0.0.1
- Bump rollup-msal to v0.0.0

### Patches

- Fix exception when using claims with Nested App Auth in JS Runtime environment (#7926) (dasau@microsoft.com)

## 4.15.0

Tue, 08 Jul 2025 14:21:12 GMT

### Minor changes

- Bump @azure/msal-browser to match @azure/msal-browser-1p (msaljsbuilds@microsoft.com)
- Bump @azure/msal-common to v15.8.1
- Bump eslint-config-msal to v0.0.0
- Bump msal-test-utils to v0.0.1
- Bump rollup-msal to v0.0.0

## 4.14.0

Tue, 01 Jul 2025 14:23:25 GMT

### Minor changes

- Add native authentication feaetures for the external ID (shen.jian@live.com)
- Remove access tokens when cache quota is exceeded #7819 (thomas.norling@microsoft.com)
- Bump @azure/msal-common to v15.8.0
- Bump eslint-config-msal to v0.0.0
- Bump msal-test-utils to v0.0.1
- Bump rollup-msal to v0.0.0

### Patches

- Track cache lastUpdatedAt timestamp and stop removing cache entries in get calls (thomas.norling@microsoft.com)
- Throw timeout error in acquireTokenRedirect if the redirect doesn't happen (thomas.norling@microsoft.com)

## 4.13.2

Wed, 18 Jun 2025 15:21:55 GMT

### Patches

- added UX_NOT_ALLOWED suberror to InteractionRequired error type #7834 (lalimasharda@microsoft.com)
- remove access tokens synchronously (thomas.norling@microsoft.com)
- Bump @azure/msal-common to v15.7.1
- Bump eslint-config-msal to v0.0.0
- Bump msal-test-utils to v0.0.1
- Bump rollup-msal to v0.0.0

## 4.13.1

Tue, 10 Jun 2025 20:38:38 GMT

### Patches

-   Suppress false-positive CodeQL finding in NavigationClient #7814 (kshabelko@microsoft.com)
-   Bump eslint-config-msal to v0.0.0
-   Bump msal-test-utils to v0.0.1
-   Bump rollup-msal to v0.0.0

## 4.13.0

Fri, 30 May 2025 22:36:44 GMT

### Minor changes

-   Add support for new platform broker flow via DOM API #7632 (lalimasharda@microsoft.com)
-   Bump eslint-config-msal to v0.0.0
-   Bump msal-test-utils to v0.0.1
-   Bump rollup-msal to v0.0.0

### Patches

-   update common version (shylasummers@microsoft.com)
-   Add BrokerConnectionEvent to exports (thomas.norling@microsoft.com)
-   Upgrade/rollback telemetry #7738 (thomas.norling@microsoft.com)
-   updated naming for PlatformAuth request and response objects and added new type for DOM extraParameters #7759 (lalimasharda@microsoft.com)

## 4.12.0

Tue, 06 May 2025 22:47:42 GMT

### Minor changes

-   Multi-instance detection (shylasummers@microsoft.com)
-   Bump @azure/msal-common to v15.6.0
-   Bump eslint-config-msal to v0.0.0
-   Bump msal-test-utils to v0.0.1
-   Bump rollup-msal to v0.0.0

### Patches

-   Gracefully handle old interaction format #7731 (kshabelko@microsoft.com)

## 4.11.1

Tue, 29 Apr 2025 20:25:47 GMT

### Patches

-   Fix throw when attempting to getAccount before initialization #7720 (thomas.norling@microsoft.com)
-   Add error messaging and change type for get/post failures #7721 (sameera.gajjarapu@microsoft.com)
-   Fix circular type imports (thomas.norling@microsoft.com)
-   Deprecate cache options #7707 (joarroyo@microsoft.com)
-   Bump @azure/msal-common to v15.5.2
-   Bump eslint-config-msal to v0.0.0
-   Bump msal-test-utils to v0.0.1
-   Bump rollup-msal to v0.0.0

## 4.11.0

Tue, 15 Apr 2025 23:34:14 GMT

### Minor changes

-   Bump @azure/msal-browser to match @azure/msal-browser-1p (msaljsbuilds@microsoft.com)
-   Bump @azure/msal-common to v15.5.1
-   Bump eslint-config-msal to v0.0.0
-   Bump msal-test-utils to v0.0.1
-   Bump rollup-msal to v0.0.0

### Patches

-   Add config option to not encode extra params (shylasummers@microsoft.com)

## 4.10.0

Tue, 08 Apr 2025 16:56:05 GMT

### Minor changes

-   Fix a bug in handleRedirectPromise when invoked after logoutRedirect #7680 (kshabelko@microsoft.com)
-   Bump @azure/msal-common to v15.5.0
-   Bump eslint-config-msal to v0.0.0
-   Bump msal-test-utils to v0.0.1
-   Bump rollup-msal to v0.0.0

### Patches

-   Export additional function internally for use in tests (thomas.norling@microsoft.com)
-   update cache miss to warning from error (sameera.gajjarapu@microsoft.com)

## 4.9.1

Wed, 26 Mar 2025 17:56:52 GMT

### Patches

-   remove EAR override (thomas.norling@microsoft.com)
-   Bump eslint-config-msal to v0.0.0
-   Bump msal-test-utils to v0.0.1
-   Bump rollup-msal to v0.0.0

## 4.9.0

Tue, 25 Mar 2025 22:29:34 GMT

### Minor changes

-   EAR Protocol response handling (thomas.norling@microsoft.com)
-   EAR protocol request support (thomas.norling@microsoft.com)
-   refactor redirect request caching (thomas.norling@microsoft.com)
-   Bump @azure/msal-common to v15.4.0
-   Bump eslint-config-msal to v0.0.0
-   Bump msal-test-utils to v0.0.1
-   Bump rollup-msal to v0.0.0

## 4.8.0

Thu, 20 Mar 2025 22:09:04 GMT

### Minor changes

-   Refactor /authorize request generation (thomas.norling@microsoft.com)
-   Bump @azure/msal-common to v15.3.0
-   Bump eslint-config-msal to v0.0.0
-   Bump msal-test-utils to v0.0.1
-   Bump rollup-msal to v0.0.0

### Patches

-   Fix expires_in format & double brokering errors #7646 (sameera.gajjarapu@microsoft.com)
-   refactor RequestParameterBuilder (thomas.norling@microsoft.com)

## 4.7.0

Tue, 11 Mar 2025 18:51:24 GMT

### Minor changes

-   Bump msal-browser to 4.6.0 #7628 (kshabelko@microsoft.com)
-   Bump @azure/msal-common to v15.2.1
-   Bump eslint-config-msal to v0.0.0
-   Bump msal-test-utils to v0.0.1
-   Bump rollup-msal to v0.0.0

### Patches

-   Fix exception when BroadcastChannel is not available in JS Runtime (#7569) (dasau@microsoft.com)
-   Use TimeUtils for time/date conversions #7613 (joarroyo@microsoft.com)
-   Fix acquireTokenSilent deduplication for pairwise broker requests (thomas.norling@microsoft.com)

## 4.5.1

Tue, 04 Mar 2025 23:02:15 GMT

### Patches

-   Fix double brokering bug: Native flow should not be triggered for cache only look up (sameera.gajjarapu@microsoft.com)
-   Bump eslint-config-msal to v0.0.0
-   Bump msal-test-utils to v0.0.1
-   Bump rollup-msal to v0.0.0

## 4.5.0

Wed, 26 Feb 2025 01:12:33 GMT

### Minor changes

-   Bump @azure/msal-browser (lalimasharda@microsoft.com)
-   Bump eslint-config-msal to v0.0.0
-   Bump msal-test-utils to v0.0.1
-   Bump rollup-msal to v0.0.0

## 4.4.0

Wed, 19 Feb 2025 23:57:02 GMT

### Minor changes

-   Bump @azure/msal-browser to 4.4.0 (shylasummers@microsoft.com)
-   Bump eslint-config-msal to v0.0.0
-   Bump msal-test-utils to v0.0.1
-   Bump rollup-msal to v0.0.0

## 4.3.0

Tue, 18 Feb 2025 18:51:40 GMT

### Minor changes

-   Pre-generate PKCE for async popup flow to blocked async popups in Safari #7568 (kshabelko@microsoft.com)
-   Bump @azure/msal-common to v15.2.0
-   Bump eslint-config-msal to v0.0.0
-   Bump msal-test-utils to v0.0.1
-   Bump rollup-msal to v0.0.0

## 4.2.1

Tue, 11 Feb 2025 16:09:10 GMT

### Patches

-   Rethrow MSAL AuthErrors in NAA flow (chris@paslawski.me)
-   Bump eslint-config-msal to v0.0.0
-   Bump msal-test-utils to v0.0.1
-   Bump rollup-msal to v0.0.0

## 4.2.0

Wed, 05 Feb 2025 00:15:18 GMT

### Minor changes

-   Notify open tabs of localStorage updates #7550 (thomas.norling@microsoft.com)
-   Bump @azure/msal-common to v15.1.1
-   Bump eslint-config-msal to v0.0.0
-   Bump msal-test-utils to v0.0.1
-   Bump rollup-msal to v0.0.0

### Patches

-   Set SameSite=None on localStorage encryption cookie #7549 (thomas.norling@microsoft.com)

## 4.1.0

Mon, 03 Feb 2025 17:48:08 GMT

### Minor changes

-   Instrument additional data points #7543 (kshabelko@microsoft.com)
-   Bump @azure/msal-common to v15.1.0
-   Bump eslint-config-msal to v0.0.0
-   Bump msal-test-utils to v0.0.1
-   Bump rollup-msal to v0.0.0

## 4.0.2

Wed, 22 Jan 2025 21:45:31 GMT

### Patches

-   Add support for forceRefresh and set default cache policy in NAA flows (sameera.gajjarapu@microsoft.com)
-   Update current account and active account behavior in NAA apps (sameera.gajjarapu@microsoft.com)
-   Fix 'Cannot read properties of undefined (reading 'incrementFields')' error (thomas.norling@microsoft.com)
-   Bump @azure/msal-common to v15.0.2
-   Bump eslint-config-msal to v0.0.0
-   Bump msal-test-utils to v0.0.1
-   Bump rollup-msal to v0.0.0

## 4.0.1

Wed, 15 Jan 2025 05:05:17 GMT

### Breaking Changes

-   Rename `native` to `platformBroker` in public API and docs (sameera.gajjarapu@microsoft.com)
-   Encrypt localStorage to reduce persistence to browser session lifetime (thomas.norling@microsoft.com)
-   Bump @azure/msal-common to v15.0.1 (beachball)

Please see the [migration guide](https://github.com/AzureAD/microsoft-authentication-library-for-js/blob/dev/lib/msal-browser/docs/v3-migration.md) for more details.

## 3.28.1

Tue, 14 Jan 2025 22:59:33 GMT

### Patches

-   Fix unhandled exception in NAA JS Runtime scenario (#7475) (dasau@microsoft.com)
-   Bump eslint-config-msal to v0.0.0
-   Bump msal-test-utils to v0.0.1
-   Bump rollup-msal to v0.0.0

## 3.28.0

Thu, 12 Dec 2024 19:24:54 GMT

### Minor changes

-   Refactor storage implementations #7446 (thomas.norling@microsoft.com)
-   Bump eslint-config-msal to v0.0.0
-   Bump msal-test-utils to v0.0.1
-   Bump rollup-msal to v0.0.0

### Patches

-   Prioritize loginHint and session id over active account for authorization request #7449 (kshabelko@microsoft.com)

## 3.27.0

Tue, 05 Nov 2024 18:58:45 GMT

### Minor changes

-   Capture runtime errors in telemetry for submeasures (thomas.norling@microsoft.com)
-   Additional network failure telemetry (thomas.norling@microsoft.com)
-   Add first order broker parameters #7348 (kshabelko@microsoft.com)
-   Bump @azure/msal-common to v14.16.0
-   Bump eslint-config-msal to v0.0.0
-   Bump msal-test-utils to v0.0.1
-   Bump rollup-msal to v0.0.0

### Patches

-   Move requestId telemetry collection (thomas.norling@microsoft.com)

## 3.26.1

Tue, 08 Oct 2024 20:45:26 GMT

### Patches

-   Respect cache policy and claims set in the request #7363 (sameera.gajjarapu@microsoft.com)
-   Bump eslint-config-msal to v0.0.0
-   Bump msal-test-utils to v0.0.1
-   Bump rollup-msal to v0.0.0

## 3.26.0

Tue, 08 Oct 2024 16:51:05 GMT

### Minor changes

-   Add optional event type filter to addEventCallback #7351 (thomas.norling@microsoft.com)
-   Bump eslint-config-msal to v0.0.0
-   Bump msal-test-utils to v0.0.1
-   Bump rollup-msal to v0.0.0

### Patches

-   Bug fixes for windowless PCA (shylasummers@microsoft.com)

## 3.25.0

Thu, 03 Oct 2024 00:40:42 GMT

### Minor changes

-   Mute no_server_response error when back navigation is detected #7342 (kshabelko@microsoft.com)
-   Bump eslint-config-msal to v0.0.0
-   Bump msal-test-utils to v0.0.1
-   Bump rollup-msal to v0.0.0

## 3.24.0

Thu, 19 Sep 2024 23:48:30 GMT

### Minor changes

-   Fix type resolution when using moduleResolution node16 (thomas.norling@microsoft.com)
-   Allow passing popup parent for multi-window flows (chrp@microsoft.com)
-   Add 'instance_aware' auth config param #7259 (kshabelko@microsoft.com)
-   Bump @azure/msal-common to v14.15.0
-   Bump eslint-config-msal to v0.0.0
-   Bump msal-test-utils to v0.0.1
-   Bump rollup-msal to v0.0.0

### Patches

-   Add clientLibrary and clientLibraryVersion parameters to NAA Request (#7297) (dasau@microsoft.com)
-   Add \_\_initializeNestedAppAuth function for Nested App Auth (#7289) (dasau@microsoft.com)

## 3.23.0

Tue, 03 Sep 2024 21:57:24 GMT

### Minor changes

-   Bump version (hemoral@microsoft.com)
-   Bump eslint-config-msal to v0.0.0
-   Bump msal-test-utils to v0.0.1

## 3.22.1

Tue, 03 Sep 2024 21:30:55 GMT

### Patches

-   Bump version (hemoral@microsoft.com)
-   Bump eslint-config-msal to v0.0.0
-   Bump msal-test-utils to v0.0.1

## 3.22.0

Wed, 28 Aug 2024 23:06:01 GMT

### Minor changes

-   Remove retry for popup and redirect #7270 (joarroyo@microsoft.com)
-   Revert 'Use high precision TS for NAA message time (#7243)' (kshabelko@microsoft.com)
-   Bump @azure/msal-common to v14.14.2
-   Bump eslint-config-msal to v0.0.0
-   Bump msal-test-utils to v0.0.1

## 3.21.0

Tue, 13 Aug 2024 23:25:07 GMT

### Minor changes

-   Retry in RedirectClient for invalid_grant errors #7231 (joarroyo@microsoft.com)
-   Retry in SilentIframeClient for invalid_grant errors #7218 (joarroyo@microsoft.com)
-   Retry in PopupClient for invalid_grant errors #7216 (joarroyo@microsoft.com)
-   Bump @azure/msal-common to v14.14.1
-   Bump eslint-config-msal to v0.0.0
-   Bump msal-test-utils to v0.0.1

### Patches

-   Update request retry for invalid_grant #7249 (joarroyo@microsoft.com)
-   onRedirectNavigate deprecation fix #7251 (joarroyo@microsoft.com)
-   Use high precision TS for NAA message time #7243 (kshabelko@microsoft.com)

## 3.20.0

Tue, 23 Jul 2024 14:19:34 GMT

### Minor changes

-   Track MSAL node SKU for broker flows #7213 (kshabelko@microsoft.com)
-   Track MSAL SKU for broker flows #7182 (kshabelko@microsoft.com)
-   Bump @azure/msal-common to v14.14.0
-   Bump eslint-config-msal to v0.0.0
-   Bump msal-test-utils to v0.0.1

## 3.19.1

Tue, 16 Jul 2024 18:22:27 GMT

### Patches

-   Generate tenantProfile even without idTokenClaims (thomas.norling@microsoft.com)
-   Bump @azure/msal-common to v14.13.1
-   Bump eslint-config-msal to v0.0.0
-   Bump msal-test-utils to v0.0.1

## 3.19.0

Fri, 12 Jul 2024 19:56:47 GMT

### Minor changes

-   Add missing param to PCA.initialize #7194 (kshabelko@microsoft.com)
-   Add correlation id param to initialize and clearTokensAndKeysWithClaims APIs to streamline telemetry data analysis #7190 (kshabelko@microsoft.com)
-   Bump eslint-config-msal to v0.0.0
-   Bump msal-test-utils to v0.0.1

### Patches

-   Remove onRedirectNative call back function in native ATRedirect calls #7193 (lalimasharda@microsoft.com)

## 3.18.0

Mon, 01 Jul 2024 19:18:29 GMT

### Minor changes

-   Add main field to package.json (thomas.norling@microsoft.com)
-   Relax loadExternalTokens requirements to allow loading access or refresh tokens without id_token (thomas.norling@microsoft.com)
-   Bump @azure/msal-common to v14.13.0
-   Bump eslint-config-msal to v0.0.0
-   Bump msal-test-utils to v0.0.1

### Patches

-   fix : msal-browser acquireTokenSilentAsync memory leak (127046736+shaouari-Dev@users.noreply.github.com)
-   Update error message typo in NAA errors (sameera.gajjarapu@microsoft.com)

## 3.17.0

Mon, 10 Jun 2024 22:30:36 GMT

### Minor changes

-   Add support for apps to set their own `reqCnf` and correct native flows cnf format #6357 (sameera.gajjarapu@microsoft.com)
-   Bump @azure/msal-common to v14.12.0
-   Bump eslint-config-msal to v0.0.0
-   Bump msal-test-utils to v0.0.1

## 3.16.0

Tue, 04 Jun 2024 00:08:57 GMT

### Minor changes

-   Instrument pre-redirect flow #7134 (kshabelko@microsoft.com)
-   Bump @azure/msal-common to v14.11.0
-   Bump eslint-config-msal to v0.0.0
-   Bump msal-test-utils to v0.0.1

## 3.15.0

Tue, 28 May 2024 21:37:23 GMT

### Minor changes

-   Add createNestablePublicClientApplication() (sameera.gajjarapu@microsoft.com)
-   Instrument preflight check errors #7113 (kshabelko@microsoft.com)
-   Support cache in NAA apps #7072 (sameera.gajjarapu@microsoft.com)
-   Bump eslint-config-msal to v0.0.0
-   Bump msal-test-utils to v0.0.1

### Patches

-   Fix miscalculation of expiresIn in hydrateCache() API (sameera.gajjarapu@microsoft.com)

## 3.14.0

Mon, 06 May 2024 23:48:17 GMT

### Minor changes

-   Instrument scenario id for tracking custom user prompts #7043 (kshabelko@microsoft.com)
-   Discard empty redirect telemetry events with no error codes #7058 (kshabelko@microsoft.com)
-   Export invoke and invokeAsync functions #7065 (kshabelko@microsoft.com)
-   Instrument account type #7049 (kshabelko@microsoft.com)
-   Bump @azure/msal-common to v14.10.0
-   Bump eslint-config-msal to v0.0.0
-   Bump msal-test-utils to v0.0.1

### Patches

-   Add getAccount API to IPublicClientApplication (#7019) (dasau@microsoft.com)
-   Fix uncaught exceptions in acquireTokenSilent #7073 (thomas.norling@microsoft.com)
-   Add additional logging for Nested App Auth initialization errors (#7064) (dasau@microsoft.com)

## 3.13.0

Thu, 11 Apr 2024 21:46:57 GMT

### Minor changes

-   Capture and instrument cache errors #7021 (kshabelko@microsoft.com)
-   Bump @azure/msal-common to v14.9.0
-   Bump eslint-config-msal to v0.0.0
-   Bump msal-test-utils to v0.0.1

### Patches

-   Nested App Auth: allow empty parameters for loginPopup (#6941) (dasau@microsoft.com)
-   Improve perf and reliability of parallel acquireTokenSilent calls that must fallback to iframes #6962 (thomas.norling@microsoft.com)
-   fix handleRedirectPromise memoization #6998 (thomas.norling@microsoft.com)
-   Add classname to silent token renewal iframe HTML element #6985 (lalimasharda@microsoft.com)

## 3.11.1

Wed, 27 Mar 2024 18:41:17 GMT

### Patches

-   Bump @azure/msal-common to v14.8.1
-   Bump eslint-config-msal to v0.0.0
-   Bump msal-test-utils to v0.0.1

## 3.11.0

Fri, 22 Mar 2024 20:32:39 GMT

### Minor changes

-   Instrument non-auth error name and stack #6937 (kshabelko@microsoft.com)
-   Capture telemetry event tree #6948 (kshabelko@microsoft.com)
-   Move preflightBrowserEnvironmentCheck to BrowserUtils (thomas.norling@microsoft.com)
-   Bump @azure/msal-common to v14.8.0
-   Bump eslint-config-msal to v0.0.0
-   Bump msal-test-utils to v0.0.1

### Patches

-   Fix AcquireTokenSilentAsync sub-measurement instrumentation #6947 (kshabelko@microsoft.com)
-   Export IPerformanceClient and StubPerformanceClient (thomas.norling@microsoft.com)
-   move build request functions (thomas.norling@microsoft.com)
-   Internal refactor of async storage (thomas.norling@microsoft.com)
-   Fix compatibility issue with Nested App Auth and msal-react (#6892) (dasau@microsoft.com)
-   Minor cache cleanup (thomas.norling@microsoft.com)

## 3.10.0

Sat, 17 Feb 2024 01:49:05 GMT

### Minor changes

-   Export createGuid function #6868 (kshabelko@microsoft.com)
-   Use UUIDv7 in PerformanceClient #6866 (kshabelko@microsoft.com)
-   Bump @azure/msal-common to v14.7.1
-   Bump eslint-config-msal to v0.0.0
-   Bump msal-test-utils to v0.0.1

### Patches

-   Add ID Token secret to AccountInfo in all reponses #6903 (hemoral@microsoft.com)
-   Bug fix for user switch error and broker app's native account id being stored in embedded app cache #6846 (lalimasharda@microsoft.com)
-   Remove invalid prompt for silent request instead of throwing an error #6895 (kshabelko@microsoft.com)

## 3.9.0

Wed, 07 Feb 2024 22:00:37 GMT

### Minor changes

-   Instrument handleRedirectPromise() #6861 (kshabelko@microsoft.com)
-   Make BrowserCrypto generate UUID v7 by default #6841 (kshabelko@microsoft.com)
-   Add active account update event #6854 (hemoral@microsoft.com)
-   Bump @azure/msal-common to v14.7.0
-   Bump eslint-config-msal to v0.0.0
-   Bump msal-test-utils to v0.0.1

### Patches

-   reduce number of calls to resolveEndpoints (thomas.norling@microsoft.com)

## 3.7.1

Tue, 23 Jan 2024 00:06:05 GMT

### Patches

-   Support state on acquireTokenSilent (thomas.norling@microsoft.com)
-   Fix bug affecting metadata resolution for tenanted authorities (thomas.norling@microsoft.com)
-   Bump @azure/msal-common to v14.6.1

## 3.7.0

Tue, 09 Jan 2024 00:03:25 GMT

### Minor changes

-   Dynamically load BrowserPerformanceMeasurement to capture browser perf measurements if session storage flag is set #6748 (kshabelko@microsoft.com)
-   Check RT expiration before attempting to redeem it #6703 (thomas.norling@microsoft.com)
-   Bump @azure/msal-common to v14.6.0

### Patches

-   Fix token refreshes with relative redirectUri #6761 (thomas.norling@microsoft.com)
-   Change Nested App Auth internal schema (#6737) (dasau@microsoft.com)
-   Allow overriding log level and PII setting with session storage key-values #6704 (kshabelko@microsoft.com)
-   Fix external account loading #6744 (hemoral@microsoft.com)
-   Handle bad_token by removing bad refresh token from cache #6757 (hemoral@microsoft.com)
-   Convert ThrottlingEntity into a Type (thomas.norling@microsoft.com)
-   Refactor AuthorityMetadataEntity into type (thomas.norling@microsoft.com)
-   Refactor appMetadataEntity into Type (thomas.norling@microsoft.com)

## 3.6.0

Fri, 01 Dec 2023 18:46:06 GMT

### Minor changes

-   Increase default iframe timout to 10s #6700 (hemoral@microsoft.com)
-   Add support for Multi-tenant accounts and cross-tenant token caching #6466 (hemoral@microsoft.com)
-   Bump @azure/msal-common to v14.5.0

### Patches

-   Nested App Auth minor fixes (#6672) (dasau@microsoft.com)
-   Performance optimization when creating hidden iframe (thomas.norling@microsoft.com)
-   Nested App Auth fix for Android response (#6707) (dasau@microsoft.com)
-   Fix logoutPopup request type (thomas.norling@microsoft.com)
-   Fix bug causing temporary cache not to be cleared #6676 (thomas.norling@microsoft.com)

## 3.5.0

Tue, 07 Nov 2023 00:01:50 GMT

### Minor changes

-   Optimize response parsing & address bugs related to query response type #6646 (thomas.norling@microsoft.com)
-   Convert ServerTelemetryEntity to Type instead of Class #6651 (thomas.norling@microsoft.com)
-   Make SHR header configurable #6654 (hemoral@microsoft.com)
-   Bump @azure/msal-common to v14.4.0

### Patches

-   Generate one correlation id across a flow #6650 (sameera.gajjarapu@microsoft.com)
-   Fix race condition which may cause popups not to close #6652 (thomas.norling@microsoft.com)

## 3.4.0

Mon, 30 Oct 2023 21:38:24 GMT

### Minor changes

-   Don't use temporary cache for silent & popup flows #6586 (thomas.norling@microsoft.com)
-   Refactor token cache entities to be defined as Types rather than Classes #6580 (thomas.norling@microsoft.com)
-   Bump @azure/msal-common to v14.3.0

### Patches

-   Fix iframe fallback when RT is not found in cache (thomas.norling@microsoft.com)
-   Use invokeAsync in popup/redirect flows (thomas.norling@microsoft.com)
-   Add inlineDynamicImports to rollup config to fix CJS build. Make factory methods basic functions #6615 (kshabelko@microsoft.com)

## 3.3.0

Wed, 18 Oct 2023 17:24:19 GMT

### Minor changes

-   Build account objects from cached ID Token #6529 (hemoral@microsoft.com)
-   Added new PublicClientNext and additional Operating Contexts and associated Controllers; Initially to address NestedAppAuth. #6359 (email not defined)
-   Replace custom encoder with TextEncoder in code challenge generator #6560 (thomas.norling@microsoft.com)
-   Preconnect to authority to speed up /token calls #6550 (thomas.norling@microsoft.com)
-   Bump @azure/msal-common to v14.2.0

### Patches

-   Instrument create/remove hidden iframe & refactor monitorIframeForHash #6533 (thomas.norling@microsoft.com)
-   Additional ATS instrumentation #6562 (thomas.norling@microsoft.com)
-   addressing rollup issue based on combined configuration (email not defined)

## 3.2.0

Thu, 05 Oct 2023 18:06:42 GMT

### Minor changes

-   Modified proactive refresh in silent-flow to also return the cached token when the token needs to be refreshed #6397. (rginsburg@microsoft.com)
-   Refactor BrowserConfigurationAuthError #6473 (thomas.norling@microsoft.com)
-   Add getAccount and enhance account filtering #6499 (hemoral@microsoft.com)
-   Bump @azure/msal-common to v14.1.0

### Patches

-   doc: JSDoc for deprecated BrowserAuthErrorMessage (renaud.aste@ocea-sb.com)
-   Instrument Crypto APIs #6512 (thomas.norling@microsoft.com)
-   Refactor ClientAuthError for reduced size #6433 (thomas.norling@microsoft.com)
-   Fix monitorIframeForHash telemetry event name (thomas.norling@microsoft.com)
-   Use the proper algo name for `window.crypto.subtle.digest()` #6521 (kshabelko@microsoft.com)
-   use invoke for telem measurements #6486 (thomas.norling@microsoft.com)
-   Refactor NativeAuthError, JoseHeaderError and AuthError for reduced size #6497 (thomas.norling@microsoft.com)
-   Update telemetry measurements to use invoke #6484 (thomas.norling@microsoft.com)
-   Add tokenBodyParameters support in RefreshTokenClient #6504 (sameera.gajjarapu@microsoft.com)
-   Refactor ClientConfigurationError #6471 (thomas.norling@microsoft.com)
-   Refactor InteractionRequiredAuthError #6472 (thomas.norling@microsoft.com)
-   Bug fix: id token Base64 decoding #6535 (lalimasharda@microsoft.com)
-   Add missing queue measurement instrumentation #6480 (kshabelko@microsoft.com)

## 3.1.0

Tue, 05 Sep 2023 22:13:47 GMT

### Minor changes

-   Remove legacy code (IE11 Detection, XHRClient and custom GUID Generator) (thomas.norling@microsoft.com)
-   Remove redundant controller internal methods and classes from internals #6413 (kshabelko@microsoft.com)
-   New API to silently clear cache #6374 (lalimasharda@microsoft.com)
-   Remove browser internals #6420 (kshabelko@microsoft.com)
-   Bump @azure/msal-common to v14.0.3

### Patches

-   Clear claims from cache when config is not set #6430 (sameera.gajjarapu@microsoft.com)
-   Add a linter rule to avoid floating promises #6421 (sameera.gajjarapu@microsoft.com)
-   Make AuthToken methods instead of class #6423 (thomas.norling@microsoft.com)
-   Make `eventName` of type string for `BrowserPerformanceClient` and `PerformanceClient` #6386 (kshabelko@microsoft.com)
-   Refactor BrowserAuthError to reduce size (thomas.norling@microsoft.com)
-   Make base64 encoder and decoder methods instead of classes #6416 (thomas.norling@microsoft.com)
-   Instrument ssoSilent #6383 (thomas.norling@microsoft.com)
-   Fix for source-map related errors #6398 (lalimasharda@microsoft.com)

### Changes

-   Remove isEmpty helper API (thomas.norling@microsoft.com)

## 3.0.2

Fri, 18 Aug 2023 18:40:03 GMT

### Patches

-   Fix input parameter type for addEventCallback (thomas.norling@microsoft.com)
-   Extend hydrateCache request type to include ssoSilentRequest, PopupRequest and RedirectRequest #6329 (thomas.norling@microsoft.com)
-   Bump @azure/msal-common to v14.0.2

## 3.0.1

Fri, 11 Aug 2023 19:00:44 GMT

### Patches

-   Update dist settings for packages #6322 (hemoral@microsoft.com)
-   Add `tokenBodyParameters` to silent and interaction request types #6325 (kshabelko@microsoft.com)
-   Bump @azure/msal-common to v14.0.1

### Changes

-   Pick up broker extra query params #6286 (kshabelko@microsoft.com)

## 3.0.0

Mon, 07 Aug 2023 18:15:15 GMT

### Major Changes

-   Revert allowNativeBroker default to false #6280 (hemoral@microsoft.com)
-   Throw when initialize has not been called #6233 (hemoral@microsoft.com)
-   `allowNativeBroker` configuration defaults to `true` #5616 (hemoral@microsoft.com)
-   Fix telemetry typos #5868 (kshabelko@microsoft.com)

### Minor Changes

-   Expose CacheRecord as part of internals API #6291 (kshabelko@microsoft.com)
-   Add exports to package.json and update type to module #6194 (thomas.norling@microsoft.com)
-   Added OIDCOptions parameter to config (shylasummers@users.noreply.github.com)
-   Expose `BrowserPerformanceClient` and `BrowserPerformanceMeasurement` artifacts as public #6273 (kshabelko@microsoft.com)
-   Update "PerformanceClient" for better usability/extendibility #6270 (kshabelko@microsoft.com)
-   Add hydrateCache API #6271 (thomas.norling@microsoft.com)
-   Add storeInCache request parameter to control which tokens are persisted to the cache (thomas.norling@microsoft.com)
-   Make claims-based caching configurable #6163 (hemoral@microsoft.com)
-   Update string conversion function (thomas.norling@microsoft.com)
-   Make account info mandatory for AuthenticationResult and CacheRecord types #6156 (kshabelko@microsoft.com)
-   Export IdTokenClaims & PromptValue types (thomas.norling@microsoft.com)
-   Switch from enums to object literals to reduce the bundle size #6056 (kshabelko@microsoft.com)
-   Fix inProgress state reset when page restored from bfCache #6037 (thomas.norling@microsoft.com)
-   Remove legacy MsCrypto and MsrCrypto polyfill to reduce the bundle size #6086 (kshabelko@microsoft.com)
-   Update bundled files to be included in published package #5997 (hemoral@microsoft.com)
-   Revert to common as a regular dependency #5985 (hemoral@microsoft.com)
-   Add CIAM support for v3(#5915) (sameera.gajjarapu@microsoft.com)
-   Add temporaryCacheLocation to Cache Options #5725 (nicolas.zawada@gmail.com)
-   Randomize native extension response identifiers to facilitate concurrency #5903 (kshabelko@microsoft.com)

### Patches

-   Bump @azure/msal-common to v14.0.0
-   Treat invalid_method as a fatal error for WAM #6094 (thomas.norling@microsoft.com)
-   Added authority check for native and silent flows #6002 (lalimasharda@microsoft.com)
-   Fix silent cache lookup bugs for native flows #6067 (sameera.gajjarapu@microsoft.com)
-   ignore native broker initialize check if application is not top-frame #6129 (lalimasharda@microsoft.com)
-   Fix prepack hook #5967 (kshabelko@microsoft.com)
-   Bundle local version of msal-common into msal-browser #5953 (kshabelko@microsoft.com)
-   Fix missing idToken in response after refresh #5871 (thomas.norling@microsoft.com)
-   Improve iframe error detection #5891 (thomas.norling@microsoft.com)
-   Fix: Legacy authority token dummy aud claim value for requests with scope input by using v2.0 endpoint (kapjain@microsoft.com)
-   Exception is thrown in acquireTokenByClientCredential if tenantId is missing #5805 (rginsburg@microsoft.com)
-   `removeAccount` does not throw if account does not exist in cache #5911 (thomas.norling@microsoft.com)
-   Remove unused enum (thomas.norling@microsoft.com)

## 2.37.0

Mon, 01 May 2023 20:47:44 GMT

### Minor changes

-   Add temporaryCacheLocation to Cache Options #5725 (nicolas.zawada@gmail.com)
-   Bump @azure/msal-common to v13.0.0

### Patches

-   Fix missing idToken in response after refresh #5870 (thomas.norling@microsoft.com)

## 2.35.0

Mon, 03 Apr 2023 21:29:32 GMT

### Minor changes

-   Optimize account lookups in cache #5792 (thomas.norling@microsoft.com)
-   Optimize token lookups in cache #5806 (thomas.norling@microsoft.com)
-   Bump @azure/msal-common to v12.0.0

### Patches

-   Fix missing telemetry queue information #5809 (kshabelko@microsoft.com)
-   Dup code removal in NativeInteractionClient (#5768) (sameera.gajjarapu@microsoft.com)

## 2.34.0

Tue, 07 Mar 2023 16:48:51 GMT

### Minor changes

-   Reduce telemetry RAM footprint and improve usability/readability #5676 (kshabelko@microsoft.com)
-   Capture native bridge telemetry data points #5698 (kshabelko@microsoft.com)
-   Bump @azure/msal-common to v11.0.0

### Patches

-   Reduce preQueueTimeByCorrelationId RAM footprint #5681 (kshabelko@microsoft.com)
-   exporting native classes as internals and separating out native telemetry #5692 (lalimasharda@microsoft.com)
-   Remove deprecated telemetry `flushMeasurements()` function from unit tests #5718 (kshabelko@microsoft.com)
-   Refactor handleNativeResponse (#5757) (sameera.gajjarapu@microsoft.com)
-   Add support for hybrid flow with native bridge enabled #5759 (lalimasharda@microsoft.com)

## 2.33.0

Mon, 06 Feb 2023 18:51:51 GMT

### Minor changes

-   Add JS Queue Measurements to acquireTokenSilent #5352 (joarroyo@microsoft.com)
-   proxyUrl is now passed to msal-node's httpClient via it's constructor #5599 (rginsburg@microsoft.com)
-   Bump @azure/msal-common to v10.0.0

### Patches

-   Removed tokenQueryParameters from Public Client flows because they don't use the /token endpoint. #5573 (rginsburg@microsoft.com)
-   Export browser telemetry classes #5641 (kshabelko@microsoft.com)
-   Adding page visibility change event for silent calls like AcquireTokenSilent #5555 (kshabelko@microsoft.com)
-   Revert typo changes #5582 (joarroyo@microsoft.com)

## 2.32.2

Mon, 09 Jan 2023 22:44:57 GMT

### Patches

-   Export CryptoOps and NativeAuthError for internal use #5482 (lalimasharda@microsoft.com)
-   added http version changes #5211 (bmahal@microsoft.com)
-   fix typos #5531 (bmahal@microsoft.com)
-   fix logger explicitly set to undefined error #5355 (bmahal@microsoft.com)
-   Log number of accounts in trace mode. #5529 (kshabelko@microsoft.com)
-   Bump @azure/msal-common to v9.0.2

## 2.32.1

Wed, 07 Dec 2022 16:53:07 GMT

### Patches

-   Added caching methods to set or get redirect context of application during redirect flow. #5411 (lalimasharda@microsoft.com)
-   Bump @azure/msal-common to v9.0.1

## 2.32.0

Mon, 21 Nov 2022 19:14:45 GMT

### Minor changes

-   Added logging to Authority class (rginsburg@microsoft.com)
-   Bump @azure/msal-common to v9.0.0

### Patches

-   Export popup attributes #5364 (hemoral@microsoft.com)

## 2.31.0

Mon, 07 Nov 2022 22:46:55 GMT

### Minor changes

-   Add static fields to telemetry #5224 (thomas.norling@microsoft.com)
-   Bump @azure/msal-common to v8.0.0

### Patches

-   Add MATS fields to telemetry #5308 (thomas.norling@microsoft.com)
-   Fix double prompt in native broker redirect flow #5239 (thomas.norling@microsoft.com)

## 2.30.0

Mon, 10 Oct 2022 22:27:02 GMT

### Minor changes

-   Extend msal-browser TokenCache to load refresh tokens #5233 (louisv@microsoft.com)
-   Make popup poll interval configurable #5276 (hemoral@microsoft.com)
-   Bump @azure/msal-common to v7.6.0

## 2.29.0

Mon, 03 Oct 2022 22:12:26 GMT

### Minor changes

-   Implemented Cache Lookup Policy for acquireTokenSilent #5014 (rginsburg@microsoft.com)
-   Add support for MSR Crypto #3826 (janutter@microsoft.com)
-   Add x-ms-request-id to perf telemetry logging #5244 (joarroyo@microsoft.com)
-   Added 'no_session' to prompt enum #5131 (rginsburg@microsoft.com)
-   Bump @azure/msal-common to v7.5.0

### Patches

-   Include Refresh token size in perf telemetry data #5250 (bmahal@microsoft.com)

## 2.28.3

Mon, 12 Sep 2022 18:19:32 GMT

### Patches

-   Fix keystore clearing on Firefox #5112 (hemoral@microsoft.com)
-   Restore error codes for acquireTokenSilent telemetry #5190 (janutter@microsoft.com)
-   Bump @azure/msal-common to v7.4.1

## 2.28.2

Fri, 02 Sep 2022 18:06:53 GMT

### Patches

-   Bump @azure/msal-common to v7.4.0

## 2.28.1

Mon, 01 Aug 2022 22:22:35 GMT

### Patches

-   Rename native request property scopes to scope #5043 (thomas.norling@microsoft.com)
-   adding network performance measurement #4834 (ellymakuba@microsoft.com)
-   Send login_hint claim instead of sid if available #4990 (janutter@microsoft.com)
-   Bump @azure/msal-common to v7.3.0

## 2.28.0

Mon, 18 Jul 2022 23:26:21 GMT

### Minor changes

-   Added new token size field in the perf telemetry data #4973 (bmahal@microsoft.com)
-   Add local cache support for JS-WAM bridge #4971 (sameera.gajjarapu@microsoft.com)
-   Bump @azure/msal-common to v7.2.0

### Patches

-   Fix bug with activeAccount when two accounts have same local account id #5004 (t-ssummers@microsoft.com)

## 2.27.0

Tue, 05 Jul 2022 22:37:04 GMT

### Minor changes

-   feat: adding authority metadata resiliency #4536 (samuelkamau@microsoft.com)
-   Bump @azure/msal-common to v7.1.0

### Patches

-   Fix prompt behavior for native broker requests #4949 (thomas.norling@microsoft.com)
-   Non-fatal native broker errors should clear interaction in progress flag #4950 (thomas.norling@microsoft.com)
-   Mark temporary cache cookies as SameSite lax #4957 (janutter@microsoft.com)
-   Handle ACCOUNT_UNAVAILABLE error status from native broker #4951 (thomas.norling@microsoft.com)

## 2.26.0

Mon, 13 Jun 2022 22:28:09 GMT

### Minor changes

-   Add errorCode and subErrorCode to client telemetry events (#4863) (sameera.gajjarapu@microsoft.com)
-   Bump @azure/msal-common to v7.0.0

### Patches

-   Add strict assertion checks for OBO clients (#4691) (bmahal@microsoft.com)
-   Update redirect_in_iframe message to include messaging for embedded applications #4895 (janutter@microsoft.com)
-   preflightBrowserEnvironmentCheck should not always set interaction in progress #4893 (janutter@microsoft.com)
-   Return correct fromCache value when tokens are acquired from native broker #4880 (thomas.norling@microsoft.com)

## 2.25.0

Mon, 06 Jun 2022 22:13:00 GMT

### Minor changes

-   Fix empty hash errors in popups #4793 (thomas.norling@microsoft.com)
-   Add PoP support for Encrypted Access Tokens #4730 (hemoral@microsoft.com)
-   Bump @azure/msal-common to v6.4.0

### Patches

-   Add keyId to SHR header and make x5c_ca claim type string array #4729 (hemoral@microsoft.com)
-   Fixes assignment of expiresOn inside loadExternalTokens to fix issue where all access tokens appear expired during E2E #4711 (paulrsauer@gmail.com)
-   SHR params renamed as per MSAL JS's naming convention #4794 (sameera.gajjarapu@microsoft.com)
-   Fallback to web flow when native broker throws 'DISABLED' status #4837 (thomas.norling@microsoft.com)
-   Change log message level in initialize from warning to info #4820 (thomas.norling@microsoft.com)

## 2.24.0

Mon, 02 May 2022 22:23:33 GMT

### Minor changes

-   Move internals needed for msal-browser-1p to separate export #4742 (janutter@microsoft.com)
-   Add support for acquiring tokens from the native broker #4531 (thomas.norling@microsoft.com)
-   Bump @azure/msal-common to v6.3.0

### Patches

-   Fix for WAM window parenting #4755 (thomas.norling@microsoft.com)
-   Ensure interaction status is properly set during logout with onRedirectNavigate #4719 (janutter@microsoft.com)

## 2.23.0

Mon, 04 Apr 2022 21:12:42 GMT

### Minor changes

-   Add performance telemetry API #4570 (janutter@microsoft.com)
-   Add Client Application telemetry parameters to MSAL #4616 (prithviraj.kanherkar@microsoft.com)
-   Bump @azure/msal-common to v6.2.0

### Patches

-   Fix persistent key store deletion on logout #4617 (hemoral@microsoft.com)

## 2.22.1

Mon, 07 Mar 2022 23:28:43 GMT

### Patches

-   Clear temporary cache when back button is clicked during redirect flow #4513 (thomas.norling@microsoft.com)
-   Don't reassign request object properties #4563 (thomas.norling@microsoft.com)

## 2.22.0

Tue, 08 Feb 2022 00:41:06 GMT

### Minor changes

-   Add support for logout_hint #4450 (hemoral@microsoft.com)
-   Add AzureCloudInstance to JS libraries (sameera.gajjarapu@microsoft.com)
-   Bump @azure/msal-common to v6.1.0

### Patches

-   Expose OIDC_DEFAULT_SCOPES constant #4280 (thomas.norling@microsoft.com)
-   Improve reliability of interaction_in_progress #4460 (thomas.norling@microsoft.com)
-   Clear hash only if it contains known response properties #4415 (thomas.norling@microsoft.com)
-   Adding exports and other changes for extensibility #4459 (prkanher@microsoft.com)

## 2.21.0

Tue, 04 Jan 2022 00:20:29 GMT

### Minor changes

-   Add support for requested claims in silent token acquisition #4296 (hemoral@microsoft.com)
-   Bump @azure/msal-common to v6.0.0

### Patches

-   Clear interaction status even if there is no ongoing request #4314 (janutter@microsoft.com)

## 2.20.0

Tue, 07 Dec 2021 00:17:01 GMT

### Minor changes

-   Add acquireTokenByCode API for hybrid spa flow #3978 (janutter@microsoft.com)
-   Bump @azure/msal-common to v5.2.0

### Patches

-   Fix circular dependencies in AuthenticationHeaderParser and AsyncMemoryStorage #4235 (hemoral@microsoft.com)

## 2.19.0

Mon, 01 Nov 2021 23:53:21 GMT

### Minor changes

-   Add support for in-memory storage of token binding keys #4183 (hemoral@microsoft.com)
-   Add support for ephemeral SSH certificate acquisition #4178 (hemoral@microsoft.com)
-   Add support for in-memory storage of token binding keys #4183 (hemoral@microsoft.com)
-   Add support for SHR nonce #3999 (hemoral@microsoft.com)
-   Bump @azure/msal-common to v5.1.0

### Patches

-   Add support for different key types in IndexedDB storage #4052 (hemoral@microsoft.com)
-   Ensure correlation is passed to all interaction clients in acquireTokenSilent #4186 (janutter@microsoft.com)
-   Fix typo in noTokenRequestCacheError (#4136) (Michael.Currie@rjwgroup.com)
-   Fix redirect processing when allowRedirectInIframe: true #4142 (thomas.norling@microsoft.com)

## 2.18.0

Mon, 04 Oct 2021 23:12:35 GMT

### Minor changes

-   Emit event when user logs in or out from a different tab or window #3981 (thomas.norling@microsoft.com)
-   Remove requirement of user hint on ssoSilent API #4123 (prkanher@microsoft.com)
-   Bump @azure/msal-common to v5.0.1

### Patches

-   Consistently export error types and messages for errors thrown by MSAL #4117 (jagore@microsoft.com)
-   Move helper functions up to BaseInteractionClient #4049 (thomas.norling@microsoft.com)
-   Export library version #4124 (thomas.norling@microsoft.com)

## 2.17.0

Tue, 07 Sep 2021 23:22:24 GMT

### Minor changes

-   Add configuration for popup window size and placement #3946 (joarroyo@microsoft.com)
-   Add API to sideload tokens to msal-browser #3895 (joarroyo@microsoft.com)
-   Add SignedHttpRequest class #3058 (janutter@microsoft.com)
-   Refactor acquireToken logic into InteractionClients #3871 (thomas.norling@microsoft.com)

### Patches

-   Clear cache before constructing logout url #3982 (thomas.norling@microsoft.com)
-   Add pop params to request thumbprint #3973 (hemoral@microsoft.com)
-   Update ADAL to MSAL SSO logic to use preferred_username instead of upn by default #3945 (ellymakuba@microsoft.com)
-   Populate msal v2 loginHint from cached msal v1 id token #4027 (janutter@microsoft.com)
-   Throw interaction in progress if any msal instance has interaction in progress #4014 (thomas.norling@microsoft.com)
-   Only emit handleRedirect start event on first invocation of handleRedirectPromise #4013 (thomas.norling@microsoft.com)
-   Add correlationId to AuthenticationResult type #3947 (thomas.norling@microsoft.com)
-   Remove token binding key from key store when refreshing pop token #3500 (hemoral@microsoft.com)
-   Fix clearing active account on logout #3948 (hemoral@microsoft.com)
-   Add correlationId to errors thrown #3930 (thomas.norling@microsoft.com)

## 2.16.0

Thu, 22 Jul 2021 22:50:22 GMT

### Minor changes

-   Msal-Browser supports parallel silent requests #3837 (joarroyo@microsoft.com)
-   Persist active account #3755 (thomas.norling@microsoft.com)

### Patches

-   Add fix for loginRedirect failure when angular index.html base href is different from the origin (#3875) (rishanthakumar@gmail.com)
-   fix: fixing the npm audit issues (samuelkamau@microsoft.com)
-   Expose isInPopup helper function #3825 (thomas.norling@microsoft.com)

## 2.15.0

Mon, 28 Jun 2021 23:39:48 GMT

### Minor changes

-   Add correlationId to log messages #3601 (joarroyo@microsoft.com)
-   Add CCS parameters to headers or form_data #3636 (prkanher@microsoft.com)

### Patches

-   Update monitor_window_timeout error message with link to error docs #3783 (thomas.norling@microsoft.com)
-   Refactor event APIs into EventHandler class #3770 (thomas.norling@microsoft.com)
-   Fix logoutPopup parameter type on IPublicClientApplication #3663 (thomas.norling@microsoft.com)

## 2.14.2

Wed, 12 May 2021 18:35:03 GMT

### Patches

-   Adjust log messages #3589 (joarroyo@microsoft.com)
-   Fix hash removal from URL and browser history after interactive request #3609 (hemoral@microsoft.com)
-   Update account equality check #3527 (thomas.norling@microsoft.com)
-   Close popup if error is thrown before popup window navigation occurs #3572 (thomas.norling@microsoft.com)
-   change msal-browser/msal-common to preserveModules to enable tree-shaking #3300 (oo.thomas96@gmail.com)

## 2.14.1

Thu, 22 Apr 2021 23:26:08 GMT

### Patches

-   Add .browserslistrc #3471 (thomas.norling@microsoft.com)
-   Look for temp cache items in local storage as fallback #3509 (janutter@microsoft.com)

## 2.14.0

Wed, 14 Apr 2021 18:39:53 GMT

### Minor changes

-   Add support for AccessToken_With_AuthScheme credential type #3426 (hectormgdev@gmail.com)

### Patches

-   Make SHR parameters optional (#3320) (hemoral@microsoft.com)

## 2.13.1

Wed, 31 Mar 2021 22:25:57 GMT

### Patches

-   Export PopupEvent #3360 (joarroyo@microsoft.com)

## 2.13.0

Wed, 24 Mar 2021 22:55:46 GMT

### Minor changes

-   Add logoutPopup API #3044 (thomas.norling@microsoft.com)

### Patches

-   Fix errors thrown on cache lookups when reading non-msal cache values #3245 (thomas.norling@microsoft.com)
-   Update blockReloadInIframe error message with link to error doc #3294 (thomas.norling@microsoft.com)
-   Block nested popups #3249 (thomas.norling@microsoft.com)

## 2.12.1

Mon, 15 Mar 2021 23:45:17 GMT

### Patches

-   Clear temporary cache cookies on page load #3129 (prkanher@microsoft.com)
-   Throw BrowserAuthError when fetch fails #3146 (thomas.norling@microsoft.com)

## 2.12.0

Wed, 03 Mar 2021 21:47:05 GMT

### Minor changes

-   Add option to make MSAL browser cookies secure (#3001) (hemoral@microsoft.com)
-   Add setNavigationClient API and expose INavigationClient interface (#2985) (thomas.norling@microsoft.com)

### Patches

-   Separate telemetry for ssoSilent and ATS iframe renewal (#3064) (thomas.norling@microsoft.com)
-   Add instrumentation to msal-browser (#3004) (joarroyo@microsoft.com)
-   Memoize multiple calls to handleRedirectPromise (#3072) (thomas.norling@microsoft.com)

## 2.11.2

Thu, 18 Feb 2021 00:34:32 GMT

### Patches

-   Ensure scrollbars are enabled for popups in browser (janutter@microsoft.com)

## 2.11.1

Tue, 09 Feb 2021 01:48:22 GMT

### Patches

-   Fix version.json import errors (#2993) (thomas.norling@microsoft.com)
-   Add missing network types to browser exports (#2995) (prkanher@microsoft.com)
-   Ignore OIDC scopes during cache lookup or replacement (#2969) (prkanher@microsoft.com)
-   Allow apps to not use the current page as default postLogoutRedirectUri in MSAL Browser (#2789) (janutter@microsoft.com)
-   Fix PCA stub errors (#2963) (thomas.norling@microsoft.com)

## 2.11.0

Tue, 02 Feb 2021 01:56:47 GMT

### Minor changes

-   Add initializeWrapperLibrary API (#2845) (thomas.norling@microsoft.com)
-   Add getInteractionStatusFromEvent to msal-browser (#2885) (joarroyo@microsoft.com)

### Patches

-   Fix temp cache cleanup when using localStorage (#2935) (thomas.norling@microsoft.com)
-   Get package version from version.json (#2915) (thomas.norling@microsoft.com)

## 2.10.0

Thu, 21 Jan 2021 21:48:01 GMT

### Minor changes

-   Authority metadata caching (#2758) (thomas.norling@microsoft.com)

### Patches

-   Fix handling of multiple popup windows (#2842) (janutter@microsoft.com)
-   redirectStartPage supports relative URIs (#2866) (thomas.norling@microsoft.com)

## 2.9.0

Tue, 12 Jan 2021 00:51:26 GMT

### Minor changes

-   Adding an active account API to PublicClientApplication (#2728) (prkanher@microsoft.com)
-   Add internal in-memory storage to BrowserCacheManager (#2765) (thomas.norling@microsoft.com)
-   Enable strict TypeScript option (#2792) (thomas.norling@microsoft.com)

## 2.8.0

Mon, 07 Dec 2020 22:19:03 GMT

### Minor changes

-   Enable the instance_aware flow (#1804) (prkanher@microsoft.com)

### Patches

-   Fix clearing of temporary cache items (#2696) (thomas.norling@microsoft.com)
-   Add exports to index.ts (#2680) (joarroyo@microsoft.com)
-   Expose idTokenClaims on AccountInfo (#2554) (janutter@microsoft.com)
-   Add onRedirectNavigate to redirect operations in browser (#2669) (janutter@microsoft.com)
-   Update Internal PCA Configuration (#2602) (thomas.norling@microsoft.com)
-   Add allowRedirectInIframe flag to browser (#2593) (janutter@microsoft.com)
-   Log messages contain package name and version (#2589) (thomas.norling@microsoft.com)
-   Update request types (#2512) (thomas.norling@microsoft.com)

## 2.7.0

Wed, 11 Nov 2020 23:33:20 GMT

### Minor changes

-   Support relative paths on redirectUri parameter (#2560) (thomas.norling@microsoft.com)

### Patches

-   Adds getAccountByLocalId to PCA Interface (#2588) (thomas.norling@microsoft.com)
-   Add navigateFrameWait and change loadFrameTimeout to browser to match core behavior (#2545) (janutter@microsoft.com)

## 2.6.1

Tue, 10 Nov 2020 01:48:44 GMT

### Patches

-   Export stubbed PCA instance (#2540) (thomas.norling@microsoft.com)

## 2.6.0

Sat, 07 Nov 2020 01:50:14 GMT

### Minor changes

-   Fixing a bug and adding `localAccountId` in AccountInfo interface (#2516) (sameera.gajjarapu@microsoft.com)

## 2.5.2

Mon, 02 Nov 2020 23:33:39 GMT

### Patches

-   Fix JSON.parse issue and cache value validation (#2527) (prkanher@microsoft.com)

## 2.5.1

Fri, 30 Oct 2020 00:52:19 GMT

### Patches

-   Restore string to cacheLocation type (#2523) (janutter@microsoft.com)

## 2.5.0

Thu, 29 Oct 2020 20:36:48 GMT

### Minor changes

-   Add getLogger and setLogger to msal-browser (#2513) (joarroyo@microsoft.com)
-   Adding memory storage option for cache location (#2481) (prkanher@microsoft.com)

### Patches

-   Add handleRedirect End Event (#2518) (thomas.norling@microsoft.com)
-   Ensure history.replaceState is a function (janutter@microsoft.com)
-   Allow hash to be passed into handleRedirectPromise, reset non-msal after processing (janutter@microsoft.com)

## 2.4.1

Mon, 26 Oct 2020 21:00:29 GMT

### Patches

-   msal-browser and msal-node cache Interfaces to msal-common updated (#2415) (sameera.gajjarapu@microsoft.com)

## 2.4.0

Tue, 20 Oct 2020 23:47:28 GMT

### Minor changes

-   Add removeEventCallback API (#2462) (thomas.norling@microsoft.com)
-   Add event api to msal-browser (#2394) (joarroyo@microsoft.com)

### Patches

-   Use history API to clear hash for msal-browser (janutter@microsoft.com)
-   Export InteractionType (#2438) (thomas.norling@microsoft.com)
-   Add extraQueryParameters to acquireTokenSilent in msal-browser (janutter@microsoft.com)
-   Fix unexpected interaction_required error in redirect flow (#2404) (thomas.norling@microsoft.com)
-   Adds support for any OIDC-compliant authority (#2389). (jamckenn@microsoft.com)

## 2.3.1

Wed, 14 Oct 2020 23:45:07 GMT

### Patches

-   Remove rogue console.log() in the BrowserCrypto.ts file and add a lint rule to prevent future issues (#2410) (prkanher@microsoft.com)
-   Check for Headers class when configuring network client (janutter@microsoft.com)
-   Update getItem to return ServerTelemetryEntity (#2223) (thomas.norling@microsoft.com)

## 2.3.0

Fri, 02 Oct 2020 17:42:35 GMT

### Minor changes

-   Implementation of Access Token Proof-of-Possession Flow (#2151, #2153, #2154, #2209, #2289) (prkanher@microsoft.com)

## 2.2.1

Wed, 30 Sep 2020 17:58:33 GMT

### Patches

-   Support SSR in msal-browser (#2073) (thomas.norling@microsoft.com)

## 2.2.0

Thu, 17 Sep 2020 23:16:22 GMT

### Minor changes

-   Added client-side throttling to enhance server stability (#1907) (jamckenn@microsoft.com)

### Patches

-   Fix issue with base64 encoding of spaces (#2248) (prkanher@microsoft.com)
-   Properly support multiple concurrent RT requests (#2290) (janutter@microsoft.com)
-   Default scope addition done in msal-common (#2267) (thomas.norling@microsoft.com)
-   acquireTokenSilent calls ssoSilent (#2264) (thomas.norling@microsoft.com)
-   Check for interaction in progress when processing redirect hash (#2183) (thomas.norling@microsoft.com)
-   Creating ClientApplication.ts subclass (#2199) (prkanher@microsoft.com)
-   Add SsoSilentRequest for ssoSilent, update tests and samples (joarroyo@microsoft.com)
-   Add Angular 10 browser sample, update documentation (joarroyo@microsoft.com)

## 2.1.0

Tue, 25 Aug 2020 00:40:45 GMT

### Minor changes

-   Client Capabilities Support (#2169) (thomas.norling@microsoft.com)

### Patches

-   update APP_META_DATA to APP_METADATA (sameera.gajjarapu@microsoft.com)
-   Add getAccountByHomeId API (#2114) (thomas.norling@microsoft.com)
-   Change msal-browser loginPopup and openPopup, add ability to configure popup delay (#2132) (joarroyo@microsoft.com)
-   Update POST header to type Record (#2128) (thomas.norling@microsoft.com)

## 2.0.2

Thu, 13 Aug 2020 02:20:48 GMT

### Patches

-   Fix hash parsing issue from #2118 and back button cache clearing (#2129) (prkanher@microsoft.com)

# 2.0.1

## Breaking Changes

-   None

## Features and Fixes

-   Make request object optional for login APIs in PublicClientApplication (#2061)
-   Fix `getAccountByUsername()` API signatures to return null (#2059)
-   (#2078) Fix issues with `handleRedirectPromise()` where:
    -   state mismatches occur if `handleRedirectPromise()` is called multiple times.
    -   `currentUrl` and `loginRequestUrl` being evaluated as not equal if one has a trailing slash and the other does not
    -   When `loginRequestUrl` is not in the cache, msal redirects to the homepage but would not process the hash
-   Add `sid` from `AuthorizationUrlRequest` to SSO check in `ssoSilent()` (#2030)
-   Add interaction type to platform state and check before processing hash (#2045)
-   Implements telemetry error calculation and caching for server telemetry information in browser scenarios (#1918)
-   Fix promise handling in PublicClientApplication (#2091)

# 2.0.0

## Breaking Changes

-   None

## Features and Fixes

-   Fix an issue where logout was not clearing all accounts (#1919)
-   Typescript sample for browser (#1920)
-   Add SilentRequest.ts object (#1964)
-   Fix an issue where popup window position value did not have a floor (#1981)
-   Fix an issue where getAccountByUsername was case-sensitive for the given username (#1982)
-   Fix an issue where `openid` and `profile` were being added to silent requests (#1962)
-   Fix an issue where the hash was not handled if `navigateToLoginRequestUrl`=`false` (#1973)
-   Fix an error that occurs when the request object is not provided to login and the redirectStartPage is expected (#1998)

# 2.0.0-beta.4

## Breaking Changes

-   Updated all APIs to send `openid` and `profile` by default in all requests (#1868)

## Features and Fixes

-   add interface for PublicClientApplication (#1870)
-   Update `monitorIframeForHash` to be purely time-based (#1873)
-   Instantiate Logger instance for PublicClientApplication (#1882)
-   Fix an issue with encoding in cookies and state values (#1852)
-   Fix issue where cache isn't being cleaned correctly (#1856)
-   Fix issue where expiration isn't calculated correctly (#1860)
-   Fix an issue where the crypto APIs were not truly random (#1872)
-   Remove all non-application specific initialization from PublicClientApplication constructor (#1885, #1886)
-   Added support for IE11 (#1883, #1884)
-   Added support for redirection to pages with custom hashes or query params (#1862)
-   Remove deprecated `handleRedirectCallback()` API (#1863)
-   Remove function typings for `redirectUri` and `postLogoutRedirectUri` (#1861).
-   Add support for Instance Discovery, combine all authority classes into a single generic class (#1811)

# 2.0.0-beta.3

## Breaking Changes

-   `@azure/msal-browser` now follows a unified cache schema similar to other MSAL libraries (#1624, #1655, #1680, #1711, #1762, #1771)
-   Updated browser library to follow common format for request, response, and client configurations (#1682, #1711, #1762, #1770, #1771, #1793)
-   Account interface updated to AccountInfo.ts (#1789)

## Features and Fixes

-   add `setKnownAuthorities` to constructor call for B2C Authority scenarios (#1646)
-   Library state is now sent as a encoded JSON object (#1790)
-   Added a request object for logout APIs, made logout async (#1802)

# 2.0.0-beta.2

-   Fixed an issue where the system config values were being overwritten with `undefined` (#1631)

# 2.0.0-beta.1

## Features

-   Added a silent iframe flow in the @azure/msal-browser package (#1451)
    -   Includes an ssoSilent() API to acquire tokens silently with a user context (loginHint)

## Bugs

-   Fixed an issue where TokenResponse is not exported

## Enhancements

-   handleRedirectCallback flow was modified, will be deprecated in favor of handleRedirectPromise(), added log message (#1490, #1543)

# 2.0.0-beta.0

## Features

-   Removed client_secret from config and added docs for new registration experience (#1421)

## Enhancements

-   Test pipelines in place. (#1393)
-   Added docs and samples. (#1421, #1321)

## Bugs

-   Minor bug fixes from unit testing. (#1236)
-   navigateToLoginRequestUrl works correctly (#1320)

# 2.0.0-alpha.0

## Features

-   Added Rollup as build tool (#1108)
-   Added APIs and major type files (#1109)
-   Added tests and code coverage (#1127)
-   Added Authority and protocol classes (#1133)
-   Added browser storage implementation (#1140)
-   Added implementation of crypto for browser (#1141)
-   Added fetch client (#1144)
-   Creating of login url (#1149)
-   Added logger class (#1155)
-   Added redirect handling code (#1164)
-   Successful token exchange (#1181)
-   Response handling code (#1183)
-   Token caching (#1185)
-   Popup handling (#1190)
-   Silent renewal using refresh tokens and logout (#1208)
-   SSO fixes for login_hint (#1211)

# 0.0.1

-   Created library with initial files for repo structure, build and package dependencies
