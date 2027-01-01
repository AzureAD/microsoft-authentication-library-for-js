# Change Log - @azure/msal-common

<!-- This log was last generated on Fri, 01 Jan 2027 01:15:29 GMT and should not be manually modified. -->

<!-- Start content -->

## 16.18.2

Fri, 01 Jan 2027 01:15:29 GMT

### Patches

- Align silent cache selection with the requested resource.
- Validate endpoint URLs in authority discovery.

## 16.18.1

Fri, 18 Dec 2026 07:21:19 GMT

### Patches

- Require successful, origin-bound discovery responses before trusting custom authority metadata [#24](https://msft.ghe.com/security/msal-javascript/pull/24)
- Synchronize current upstream source into Proxima [#17](https://msft.ghe.com/security/msal-javascript/pull/17)
- Support clientCapabilities provided on claims request parameter [#34](https://msft.ghe.com/security/msal-javascript/pull/34) (undefined)
- Harden authority URI validation, instance discovery error handling, and cloud instance hostname validation
- Enforce popKid key-binding in PoP access token cache lookups and include popKid in RequestThumbprint [#31](https://msft.ghe.com/security/msal-javascript/pull/31)
- Validate cloud_instance_host_name against trusted cloud metadata and configured authorities before updating token endpoint authority

## 16.18.0

Wed, 02 Dec 2026 00:30:54 GMT

### Minor changes

- Add opaque DPoP nonce forwarding and version-aware resource proof support (AB#3677519) [#8819](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8819)

### Patches

- Preserve opaque nonce values and correctly parse authentication header parameters and PoP challenge boundaries. [#9015](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/9015)

## 16.17.0

Wed, 18 Nov 2026 21:34:22 GMT

### Minor changes

- Support asymmetric EAR request metadata [#8970](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8970)
- Declare popupRelayProtocolVersion as a top-level integer performance telemetry field [#8984](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8984)

## 16.16.2

Thu, 12 Nov 2026 18:58:52 GMT

### Patches

- Respect PII logging settings for performance wrapper exception details [#8982](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8982)
- Omit raw state values from authorization response validation errors [#8955](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8955) (undefined)
- Validate authority and region inputs and honor instance-aware configuration during authorization code redemption [#8959](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8959)

## 16.16.1

Fri, 06 Nov 2026 23:13:15 GMT

### Patches

- Preserve ID tokens during account-context cleanup and remove them on full account removal [#8971](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8971)

## 16.16.0

Thu, 05 Nov 2026 01:03:50 GMT

### Minor changes

- Export the DPoP proof generator from the browser entry point [#8789](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8789)

## 16.15.0

Tue, 27 Oct 2026 18:15:10 GMT

### Minor changes

- Add the pocd (popup origin check done) parameter to authorize and end-session requests, preserving computed parameter precedence [#8793](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8793)

### Patches

- Handle response headers case-insensitively [#8916](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8916)
- Avoid interpreting application routes as authorization responses [#8918](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8918)

## 16.14.3

Wed, 21 Oct 2026 18:37:17 GMT

### Patches

- Add a bridge type field to performance telemetry [#8864](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8864)

## 16.14.2

Fri, 02 Oct 2026 19:03:42 GMT

### Patches

- Include the resource parameter in refresh token requests [#8861](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8861)
- Add typed performance fields for platform broker observability [#8824](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8824)

## 16.14.1

Tue, 15 Sep 2026 19:42:08 GMT

### Patches

- Enforce bidirectional nonce validation for authorization code token responses [#8801](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8801)

## 16.14.0

Fri, 28 Aug 2026 21:29:53 GMT

### Minor changes

- Remove legacy environment metadata and legacy authority support [#8794](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8794)
- Enable support for tenant_region_subscope optional claim [#8765](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8765)
- Enable public L1 PCA DPoP request, cache, and AuthenticationResult support [#8735](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8735)

### Patches

- Remove the DOM type dependency from public declarations [#8784](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8784)

## 16.13.0

Tue, 18 Aug 2026 20:10:56 GMT

### Minor changes

- Add internal keyId-bound contracts for DPoP proof generation [#8708](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8708)

### Patches

- Fix hardcoded China authority metadata to use the preferred partner host [#8762](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8762)

## 16.12.0

Tue, 04 Aug 2026 20:17:38 GMT

### Minor changes

- Add attribute-tokens support [#8700](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8700)
- Support merging client-originated claims into request claims via `addClaims`/`buildMergedClaims` [#8686](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8686)

## 16.11.3

Wed, 29 Jul 2026 00:26:31 GMT

### Patches

- Add optional correlationId and performanceClient to NetworkRequestOptions; add fetchRetryCount to PerformanceEvent [#8732](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8732)

## 16.11.2

Wed, 15 Jul 2026 22:35:35 GMT

### Patches

- Add internal DPoP proof payload builder (DpopProofGenerator) with RFC 9449 token-endpoint and resource-endpoint claim helpers [#8683](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8683)

## 16.11.1

Tue, 07 Jul 2026 22:16:01 GMT

### Patches

- Add invalid_response_mode ClientConfigurationError code [#8694](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8694)

## 16.11.0

Tue, 30 Jun 2026 21:04:20 GMT

### Minor changes

- Add addGlobalFields method to PerformanceClient [#8688](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8688)

### Patches

- Include resource in the silent request thumbprint so concurrent MCP token requests for different resources are not deduplicated [#8680](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8680)

## 16.10.0

Tue, 23 Jun 2026 22:19:29 GMT

### Minor changes

- Deprecate the max_age request parameter and stop validating the auth_time of returned tokens. maxAge is now a no-op; the unused checkMaxAge helper and the auth_time_not_found/max_age_transpired error codes have been removed [#8664](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8664)
- Make correlationId a required parameter on AuthError and all derived error classes [#8609](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8609)
- Add default idToken claims (signin_state, login_hint) and kmsi on AccountInfo [#8656](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8656)
- Add FMI cache key isolation and FIC grant type support (constants, cache infrastructure, assertion context) [#8614](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8614)
- Add NativeAccountId property to TenantProfile and deprecate top-level AccountEntity property [#8649](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8649)

### Patches

- Migrate region auto-discovery to the IMDS /compute JSON endpoint (api-version 2021-02-01), reading the location field [#8660](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8660)

## 16.9.0

Tue, 16 Jun 2026 19:46:34 GMT

### Minor changes

- Add package metadata to loggers and fix SKU name [#8647](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8647)
- Enhance logging functionality by injecting runtime variables into decoded messages [#8644](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8644)

### Patches

- Update API Extractor warning policy and tag internal APIs with @internal [#8653](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8653)

## 16.8.0

Wed, 10 Jun 2026 22:41:33 GMT

### Minor changes

- Add per-type migration telemetry counter fields to PerformanceEvent [#8628](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8628)
- Disable ServerTelemetryManager by default [#8600](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8600)

### Patches

- Fix logger correlation cache LRU eviction when the empty string correlation ID is least recently used [#8627](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8627)
- Use in-built URL API to perform URL comparisons adhering to correct MDN and RFC standards [#8625](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8625)

## 16.7.0

Fri, 05 Jun 2026 22:24:22 GMT

### Minor changes

- Rename uxNotAllowed error code to uiNotAllowed [#8608](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8608)

### Patches

- Fix inverted boolean in tenantProfileMatchesFilter username check [#8621](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8621)

## 16.6.3

Thu, 28 May 2026 20:48:56 GMT

### Patches

- Add issuer validation Rule 5: accept issuer hosts explicitly listed in knownAuthorities. Fixes Entra External ID (CIAM) regression where a GUID-based issuer is returned for a name-based authority [#8592](https://github.com/AzureAD/microsoft-authentication-library-for-js/issues/8592)

## 16.6.2

Tue, 19 May 2026 19:29:14 GMT

### Patches

- Add invalidPlatformBrokerConfiguration error code for DOM-based platform brokering [#8589](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8589)

## 16.6.1

Mon, 11 May 2026 21:48:15 GMT

### Patches

- Add issuer validation check on OIDC discovery from network [#8570](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8570)

## 16.6.0

Thu, 07 May 2026 19:01:04 GMT

### Minor changes

- Remove duplicate typings in the build output [#8557](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8557)

## 16.5.2

Tue, 28 Apr 2026 21:30:32 GMT

### Patches

- Fix unstable sort that can result in returning guest account instead of home account [#8477](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8477)

## 16.5.1

Tue, 21 Apr 2026 22:41:19 GMT

### Patches

- Improved account filtering when login hint is provided [#8478](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8478)

## 16.5.0

Thu, 16 Apr 2026 22:44:53 GMT

### Minor changes

- Add support for client data telemetry with CLI_DATA parameter [#8378](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8378)
- Add Platform broker telemetry [#8488](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8488)

### Patches

- Add ssoCapable field to PerformanceEvent type for SSO capability telemetry.
- Add skipBrokerClaims parameter for brokered authentication flows [#8419](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8419)

## 16.4.1

Wed, 01 Apr 2026 20:09:00 GMT

### Patches

- Experimental iframe timeout debugging telemetry [#8470](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8470)
- Track online/offline status change [#8411](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8411)
- Fix tenant profile loss in cross-tenant B2B scenarios by replacing broken startsWith cache key lookup with entity-level matching via getAccountsFilteredBy [#8471](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8471)

## 16.4.0

Wed, 18 Mar 2026 20:47:24 GMT

### Minor changes

- Add support for client data telemetry with CLI_DATA parameter [#8378](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8378)
- Bump eslint-config-msal to v0.0.0
- Bump msal-test-utils to v0.0.1
- Bump rollup-msal to v0.0.0

### Patches

- bugfix - added filter validity check in getAccountInfoFilteredBy() [#8105](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8105)

## 16.3.0

Fri, 13 Mar 2026 22:36:58 GMT

### Minor changes

- Add MCP Support [#8363](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8363)
- Bump eslint-config-msal to v0.0.0
- Bump msal-test-utils to v0.0.1
- Bump rollup-msal to v0.0.0

### Patches

- Additional telemetry for monitor_window_timeout errors [#8385](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8385)

## 16.2.0

Mon, 02 Mar 2026 19:25:47 GMT

### Minor changes

- Nest dynamic telemetry events [#8357](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8357)
- Bump eslint-config-msal to v0.0.0
- Bump msal-test-utils to v0.0.1
- Bump rollup-msal to v0.0.0

## 16.1.0

Tue, 24 Feb 2026 21:51:51 GMT

### Minor changes

- Remove matchPattern from StringUtils [#8355](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8355)
- Add silentRefreshReason telemetry field to PerformanceEvent #8336
- Bump eslint-config-msal to v0.0.0
- Bump msal-test-utils to v0.0.1
- Bump rollup-msal to v0.0.0

### Patches

- Add interrupted_user to InteractionRequired Error list (#8322)

## 16.0.4

Tue, 10 Feb 2026 23:04:28 GMT

### Patches

- Fix INetworkModule Typedocs [#8277](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8277)
- [v5] Add new authority metadata [#8310](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8310)
- Bump eslint-config-msal to v0.0.0
- Bump msal-test-utils to v0.0.1
- Bump rollup-msal to v0.0.0

## 16.0.3

Wed, 28 Jan 2026 18:43:41 GMT

### Patches

- loadExternalTokens fixes [#8259](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8259)
- Add cachedByApiId field to AccountEntity for telemetry tracking [#8236](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8236)
- Bump eslint-config-msal to v0.0.0
- Bump msal-test-utils to v0.0.1
- Bump rollup-msal to v0.0.0

## 16.0.2

Sat, 17 Jan 2026 03:11:36 GMT

### Major changes

- Remove encodeExtraQueryParams from config #7701
- Configuration changes to AuthOptions #7695
- Move requests from MSAL Common to MSAL Node #7790
- Remove deprecated functions and parameters
- Refactor AccountEntity into type #7674
- Remove all requested claims references
- Refactor event types and InteractionStatus to be more concise #8009
- Rename fromNativeBroker to fromPlatformBroker #7940

### Minor changes

- Remove redundant perf client logging #8079
- Implement redirect bridge to support COOP [#8118](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8118)
- Minify logging strings with rollup plugin #8000
- Refactor BaseClient into Token Protocol #8119
- Add support for authorize call using method POST#7997
- Instrument data boundary claim #8074
- Cache upgrade & rollback support
- Decompose nested telemetry events #7818
- Decompose nested constants #7782
- Create eslint rule to check all error codes are documented #7860
- Make correlation id mandatory for Logger calls #8071
- Deprecate claimsBasedCachingEnabled as part of Configuration change #7697
- Remove queue time instrumentation #7747
- Add correlationIds to cache APIs #7865
- Update AccountInfo construction to include tenant-specific claims #7978
- Instrument timed out and cancelled redirects #7989
- Move auth error messages out of the bundle #7744
- Format logging strings for future minification #7999

### Patches

- Add dist-browser to msal-common files
- Remove beta tag
- Add telemetry for refresh token expiration (cache/network) and offset [#8230](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8230)
- Use cross-env for environment variable management in build scripts #8191
- Bump eslint-config-msal to v0.0.0
- Bump msal-test-utils to v0.0.1
- Bump rollup-msal to v0.0.0
- error surfacing changes
- Add new cloud instances to authority metadata #8121
- Remove RequestValidator class
- Adding new UX_NOT_ALLOWED suberror under InteractionRequired error type #7844
- Add normalizeUrlForComparison utility function to handle URL encoding consistently (#7636)
- Upgrade/rollback telemetry #7738
- Fix cache not used for getting token if scopes are empty (PR #7121)
- Fix v4 merge errors #7726
- remove access tokens synchronously

### Changes

- Mark package for prerelease (beta)
- Bump to pre-release alpha
- Remove unused AccountEntity Util function [#8122](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8122)
- KMSI Support #8123

## 15.14.1

Sat, 17 Jan 2026 01:12:52 GMT

### Patches

- loadExternalTokens fixes [#8242](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8242)
- Bump eslint-config-msal to v0.0.0
- Bump msal-test-utils to v0.0.1
- Bump rollup-msal to v0.0.0

## 15.14.0

Tue, 13 Jan 2026 14:23:32 GMT

### Minor changes

- Add telemetry support for loading external tokens and related events #8231
- Bump eslint-config-msal to v0.0.0
- Bump msal-test-utils to v0.0.1
- Bump rollup-msal to v0.0.0

### Patches

- Add telemetry for RT expiration [#8224](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8224)
- Track ApiId when setting/getting accounts

## 15.13.3

Thu, 04 Dec 2025 05:46:36 GMT

### Patches

- Add DOM API configuration, #8171
- Bump eslint-config-msal to v0.0.0
- Bump msal-test-utils to v0.0.1
- Bump rollup-msal to v0.0.0

## 15.13.2

Wed, 19 Nov 2025 23:13:10 GMT

### Patches

- error surfacing changes
- Bump eslint-config-msal to v0.0.0
- Bump msal-test-utils to v0.0.1
- Bump rollup-msal to v0.0.0

## 15.13.1

Wed, 29 Oct 2025 00:04:33 GMT

### Patches

- Respect KMSI
- Bump eslint-config-msal to v0.0.0
- Bump msal-test-utils to v0.0.1
- Bump rollup-msal to v0.0.0

## 15.13.0

Wed, 24 Sep 2025 21:54:45 GMT

### Minor changes

- Instrument data boundary claim #8054
- Bump eslint-config-msal to v0.0.0
- Bump msal-test-utils to v0.0.1
- Bump rollup-msal to v0.0.0

## 15.12.0

Tue, 19 Aug 2025 21:26:21 GMT

### Minor changes

- Add Platform Telemetry (PR #7991)
- Bump eslint-config-msal to v0.0.0
- Bump msal-test-utils to v0.0.1
- Bump rollup-msal to v0.0.0

### Patches

- Fix cache not used for getting token if scopes are empty (PR #7121)
- Add normalizeUrlForComparison utility function to handle URL encoding consistently (#7636)

## 15.11.0

Tue, 12 Aug 2025 22:53:32 GMT

### Minor changes

- Instrument timed out or cancelled pre-redirect requests #7984
- Bump eslint-config-msal to v0.0.0
- Bump msal-test-utils to v0.0.1
- Bump rollup-msal to v0.0.0

### Patches

- fixed bug in getAccountFilteredBy API to return null if account filter passed in does not have truthy values #7960

## 15.10.0

Tue, 05 Aug 2025 20:00:24 GMT

### Minor changes

- Update AccountInfo construction to include tenant-specific claims #7949
- Cache upgrade & rollback support
- Bump eslint-config-msal to v0.0.0
- Bump msal-test-utils to v0.0.1
- Bump rollup-msal to v0.0.0

## 15.9.0

Wed, 23 Jul 2025 14:54:36 GMT

### Minor changes

- Add support for authorize call using method POST #7920
- Bump eslint-config-msal to v0.0.0
- Bump msal-test-utils to v0.0.1
- Bump rollup-msal to v0.0.0

## 15.8.1

Tue, 08 Jul 2025 14:21:12 GMT

### Patches

- Remove RequestValidator class
- Bump eslint-config-msal to v0.0.0
- Bump msal-test-utils to v0.0.1
- Bump rollup-msal to v0.0.0

## 15.8.0

Tue, 01 Jul 2025 14:23:25 GMT

### Minor changes

- Add correlationIds to cache APIs #7819
- Bump eslint-config-msal to v0.0.0
- Bump msal-test-utils to v0.0.1
- Bump rollup-msal to v0.0.0

### Patches

- Add lastUpdatedAt to cache entities

## 15.7.1

Wed, 18 Jun 2025 15:21:55 GMT

### Patches

- remove access tokens synchronously
- added UX_NOT_ALLOWED suberror to InteractionRequired error type #7834
- Bump eslint-config-msal to v0.0.0
- Bump msal-test-utils to v0.0.1
- Bump rollup-msal to v0.0.0

## 15.7.0

Fri, 30 May 2025 17:59:15 GMT

### Minor changes

-   Added token revocation functionality to Managed Identity's App Service and Service Fabric Sources #7679
-   Bump eslint-config-msal to v0.0.0
-   Bump msal-test-utils to v0.0.1
-   Bump rollup-msal to v0.0.0

### Patches

-   Upgrade/rollback telemetry #7738

## 15.6.0

Tue, 06 May 2025 22:47:43 GMT

### Minor changes

-   Multi-instance detection
-   Bump eslint-config-msal to v0.0.0
-   Bump msal-test-utils to v0.0.1
-   Bump rollup-msal to v0.0.0

## 15.5.2

Tue, 29 Apr 2025 20:25:47 GMT

### Patches

-   Add optional parameter to NetworkError for error specifics #7721
-   Fix circular type imports
-   Deprecate cache options #7707
-   Bump eslint-config-msal to v0.0.0
-   Bump msal-test-utils to v0.0.1
-   Bump rollup-msal to v0.0.0

## 15.5.1

Tue, 15 Apr 2025 23:34:14 GMT

### Patches

-   Add config option to not encode extra params
-   Bump eslint-config-msal to v0.0.0
-   Bump msal-test-utils to v0.0.1
-   Bump rollup-msal to v0.0.0

## 15.5.0

Tue, 08 Apr 2025 16:56:06 GMT

### Minor changes

-   Implemented a Retry Policy for the IMDS Managed Identity Source #7614
-   Bump eslint-config-msal to v0.0.0
-   Bump msal-test-utils to v0.0.1
-   Bump rollup-msal to v0.0.0

## 15.4.0

Tue, 25 Mar 2025 22:29:34 GMT

### Minor changes

-   EAR protocol request support
-   Bump eslint-config-msal to v0.0.0
-   Bump msal-test-utils to v0.0.1
-   Bump rollup-msal to v0.0.0

### Patches

-   Additional PerformanceEvents

## 15.3.0

Thu, 20 Mar 2025 22:09:04 GMT

### Minor changes

-   Refactor /authorize request generation
-   refactor RequestParameterBuilder
-   Bump eslint-config-msal to v0.0.0
-   Bump msal-test-utils to v0.0.1
-   Bump rollup-msal to v0.0.0

### Patches

-   encodeURIComponent during QS generation

## 15.2.1

Tue, 11 Mar 2025 18:51:25 GMT

### Patches

-   Add embeddedClientId to RequestThumbprint
-   Add TimeUtils for time/date conversions #7613
-   Bump eslint-config-msal to v0.0.0
-   Bump msal-test-utils to v0.0.1
-   Bump rollup-msal to v0.0.0

## 15.2.0

Tue, 18 Feb 2025 18:51:40 GMT

### Minor changes

-   Pre-generate PKCE for async popup flow to blocked async popups in Safari #7568
-   Bump eslint-config-msal to v0.0.0
-   Bump msal-test-utils to v0.0.1
-   Bump rollup-msal to v0.0.0

## 15.1.1

Wed, 05 Feb 2025 00:15:19 GMT

### Patches

-   Additional telemetry event #7550
-   Bump eslint-config-msal to v0.0.0
-   Bump msal-test-utils to v0.0.1
-   Bump rollup-msal to v0.0.0

## 15.1.0

Mon, 03 Feb 2025 17:48:08 GMT

### Minor changes

-   Search in persistent cache for cached token
-   Instrument additional data points #7543
-   Bump eslint-config-msal to v0.0.0
-   Bump msal-test-utils to v0.0.1
-   Bump rollup-msal to v0.0.0

### Patches

-   Fixed some test constants and imports #7545

## 15.0.2

Wed, 22 Jan 2025 21:45:31 GMT

### Patches

-   Avoid calling class methods in their own constructors
-   Bump eslint-config-msal to v0.0.0
-   Bump msal-test-utils to v0.0.1
-   Bump rollup-msal to v0.0.0

## 15.0.1

Wed, 15 Jan 2025 05:05:17 GMT

### Patches

-   Rename `native` to `platformBroker` in public API and docs
-   Asynchronous cache writes
-   Bump eslint-config-msal to v0.0.0
-   Bump msal-test-utils to v0.0.1
-   Bump rollup-msal to v0.0.0

## 14.16.0

Tue, 05 Nov 2024 18:58:46 GMT

### Minor changes

-   Remove NetworkManager class
-   Add first order broker parameters #7348
-   Make clear synchronous for msal.node
-   Additional network failure telemetry
-   Validate crypto.subtle is available during initialization
-   Bump eslint-config-msal to v0.0.0
-   Bump msal-test-utils to v0.0.1
-   Bump rollup-msal to v0.0.0

### Patches

-   Move correlationId to query string on /token calls

## 14.15.0

Thu, 19 Sep 2024 23:48:30 GMT

### Minor changes

-   Fix type resolution when using moduleResolution node16
-   Add optional "instanceAware" config auth param #7259
-   Bump eslint-config-msal to v0.0.0
-   Bump msal-test-utils to v0.0.1
-   Bump rollup-msal to v0.0.0

## 14.14.2

Wed, 28 Aug 2024 23:06:01 GMT

### Patches

-   Remove PerformanceEvent for PopupTokenHelper #7270
-   Bump eslint-config-msal to v0.0.0
-   Bump msal-test-utils to v0.0.1

## 14.14.1

Tue, 13 Aug 2024 23:25:08 GMT

### Patches

-   Add retryError to PerformanceEvent #7216
-   Add PerformanceEvent for PopupTokenHelper #7216
-   Bump eslint-config-msal to v0.0.0
-   Bump msal-test-utils to v0.0.1

## 14.14.0

Tue, 23 Jul 2024 14:19:34 GMT

### Minor changes

-   Track MSAL SKU for broker flows #7182
-   Track MSAL node SKU for broker flows #7213
-   Bump eslint-config-msal to v0.0.0
-   Bump msal-test-utils to v0.0.1

## 14.13.1

Tue, 16 Jul 2024 18:22:27 GMT

### Patches

-   Generate tenantProfile even without idTokenClaims
-   Bump eslint-config-msal to v0.0.0
-   Bump msal-test-utils to v0.0.1

## 14.13.0

Mon, 01 Jul 2024 19:18:29 GMT

### Minor changes

-   Add main field to package.json
-   Bump eslint-config-msal to v0.0.0
-   Bump msal-test-utils to v0.0.1

### Patches

-   Reformatted ManagedIdentityTokenResponse + adjusted unit tests #7167
-   Fix extraQueryParameters being dropped from request
-   Make idTokenClaims optional when creating AccountEntity

## 14.12.0

Mon, 10 Jun 2024 22:30:36 GMT

### Minor changes

-   Add support for apps to set their own `reqCnf` and correct native flows cnf format #6357
-   Bump eslint-config-msal to v0.0.0
-   Bump msal-test-utils to v0.0.1

## 14.11.0

Tue, 04 Jun 2024 00:08:57 GMT

### Minor changes

-   Instrument pre-redirect flow #7134
-   Bump eslint-config-msal to v0.0.0
-   Bump msal-test-utils to v0.0.1

## 14.10.0

Mon, 06 May 2024 23:48:17 GMT

### Minor changes

-   Instrument scenario id for tracking custom user prompts #7043
-   Instrument account type #7049
-   Instrument server error number #7036
-   Do not register duplicate performance callbacks #7069
-   Client Assertion Implementation now accepts a callback instead of a string argument
-   Make performanceClient.discardMeasurements() flush aux cache data in addition to measurements #7061
-   Bump eslint-config-msal to v0.0.0
-   Bump msal-test-utils to v0.0.1

### Patches

-   Fixed inconsistencies with cancellationToken (timeout)

## 14.9.0

Thu, 11 Apr 2024 21:46:57 GMT

### Minor changes

-   Capture and instrument cache errors #7021
-   Implemented Managed Identity in MSAL-Node
-   Bump eslint-config-msal to v0.0.0
-   Bump msal-test-utils to v0.0.1

### Patches

-   Skip login_hint opaque claim if domainHint param is set #7008
-   New performance event for awaiting parallel iframe calls #6962

## 14.8.1

Wed, 27 Mar 2024 18:41:17 GMT

### Patches

-   Stringify telemetry context #6984
-   Bump eslint-config-msal to v0.0.0
-   Bump msal-test-utils to v0.0.1

## 14.8.0

Fri, 22 Mar 2024 20:32:39 GMT

### Minor changes

-   Capture telemetry event tree #6948
-   Instrument non-auth error name and stack #6937
-   Bump eslint-config-msal to v0.0.0
-   Bump msal-test-utils to v0.0.1

### Patches

-   Minor cache cleanup
-   Append default scopes for the cache lookup #6909

## 14.7.1

Sat, 17 Feb 2024 01:49:05 GMT

### Patches

-   Add ID Token secret to AccountInfo in all reponses #6903
-   fix: Prevents error thrown when Authority URL contains no path segments.
-   Bump eslint-config-msal to v0.0.0
-   Bump msal-test-utils to v0.0.1

## 14.7.0

Wed, 07 Feb 2024 22:00:37 GMT

### Minor changes

-   Instrument handleRedirectPromise() #6861
-   Track number of times an API is invoked in a single request
-   Optimize TimeUtils for smaller bundle size #6837
-   Bump eslint-config-msal to v0.0.0
-   Bump msal-test-utils to v0.0.1

### Patches

-   Ensure cached access token has a defined realm property in certain OIDC scenarios.

## 14.6.1

Tue, 23 Jan 2024 00:06:05 GMT

### Patches

-   Fix bug affecting metadata resolution for tenanted authorities

## 14.6.0

Tue, 09 Jan 2024 00:03:25 GMT

### Minor changes

-   Dynamically load BrowserPerformanceMeasurement to capture browser perf measurements if session storage flag is set #6748

### Patches

-   Don't lookup tokens until they are needed
-   Handle bad_token by removing bad refresh token from cache #6757
-   Convert ThrottlingEntity into a Type
-   Refactor AuthorityMetadataEntity into type
-   Refactor appMetadataEntity into Type
-   Check RT expiration before attempting to redeem it #6703
-   Fix external account loading #6744
-   Fix token refreshes with relative redirectUri #6761

## 14.5.0

Fri, 01 Dec 2023 18:46:06 GMT

### Minor changes

-   Add support for Multi-tenant accounts and cross-tenant token caching #6466

### Patches

-   Turn on return-await lint rule #6678
-   Move AADServerParamKeys to individual exports #6701

## 14.4.0

Tue, 07 Nov 2023 00:01:50 GMT

### Minor changes

-   Convert ServerTelemetryEntity to Type instead of Class #6651
-   Make SHR header configurable #6654
-   Instrument functions that drop multiple matched tokens #6647
-   Update hash/query parsing to use runtime provided APIs #6646

### Patches

-   Removing allowestsrnonmsi query parameter
-   Update cache outcome log message #6644

## 14.3.0

Mon, 30 Oct 2023 21:38:25 GMT

### Minor changes

-   Refactor token cache entities to be defined as Types rather than Classes #6580

### Patches

-   Don't use temporary cache for silent & popup flows #6586
-   Fix hardcoded metadata fetching for tenanted authorities #6622

## 14.2.0

Wed, 18 Oct 2023 17:24:19 GMT

### Minor changes

-   Build account objects from cached ID Token #6529

### Patches

-   Added some new error codes/messages for NestedAppAuth. #6359
-   Add new PerformanceEvents for create/remove hidden iframe #6533
-   Additional ATS instrumentation #6562

## 14.1.0

Thu, 05 Oct 2023 18:06:41 GMT

### Minor changes

-   Add getAccount and enhance account filtering #6499
-   Modified proactive refresh in silent-flow to also return the cached token when the token needs to be refreshed #6397

### Patches

-   Refactor ClientAuthError for reduced size #6433
-   Refactor JoseHeaderError and AuthError for reduced size #6497
-   Do not add v2.0 to authority endpoint if already exists #6457
-   Instrument Crypto APIs #6512
-   Refactor ClientConfigurationError #6471
-   Add tokenBodyParameters support in RefreshTokenClient #6504
-   Refactor InteractionRequiredAuthError #6472
-   use invoke for telem measurements #6486
-   Add missing queue measurement instrumentation #6480

## 14.0.3

Tue, 05 Sep 2023 22:13:47 GMT

### Patches

-   Clear claims from cache when config is not set #6430
-   Make AuthToken methods instead of class #6423
-   Add a linter rule to avoid floating promises #6421
-   Fix for source-map related errors #6398
-   Make `eventName` of type string for `BrowserPerformanceClient` and `PerformanceClient` #6386
-   Add invoke and invokeAsync to wrap functions with logging/telemetry #6383

### Changes

-   Extend proactive token refresh to client_credentials #6102
-   Remove isEmpty helper API

## 14.0.2

Fri, 18 Aug 2023 18:40:02 GMT

### Patches

-   Fix authority endpoint version for B2C authorities #6342

## 14.0.1

Fri, 11 Aug 2023 19:00:44 GMT

### Patches

-   Update dist settings for packages #6322
-   Replaces `multiple matched tokens error` with a log message, removing matching tokens from cache #6311

### Changes

-   Pick up broker extra query params #6286

## 14.0.0

Mon, 07 Aug 2023 18:15:15 GMT

### Major changes

-   Add CIAM Authority Support(#5865)
-   Prioritize hardcoded metadata over network-sourced metadata #6231

### Minor changes

-   Catch errors thrown by "decodeURIComponent" #6226
-   Add storeInCache request parameter to control which tokens are persisted to the cache
-   Append v2 to endpoint when using a Microsoft authority under OIDC protocol mode
-   Update "PerformanceClient" for better usability/extendibility #6270
-   Simplify account generation #6271
-   Update comments to address Policheck rules
-   Added OIDCOptions parameter to config
-   Disable telemetry parameters in the token request when using OIDC protocol mode
-   Add exports to package.json and update type to module #6194
-   Make claims-based caching configurable #6163
-   Fix performance bug with regional authority detection #6139
-   Switch from enums to object literals to reduce the bundle size #6056
-   Remove unused params in msal-common #6122
-   Support tenant switching for tenant domain names #6022
-   Add logging to Authority.getEndpointMetadataFromNetwork() #5973

### Patches

-   Added new ClientConfigurationError type for authority mismatch in login request #6002
-   Fix bugs in CIAM Authority Support (#5917)
-   Update polycheck version (#5901)
-   Fix: Legacy authority token dummy aud claim value for requests with scope input by using v2.0 endpoint
-   Exception is thrown in acquireTokenByClientCredential if tenantId is missing #5805
-   `removeAccount` does not throw if account does not exist in cache #5911
-   Remove unused enum

## 13.0.0

Mon, 01 May 2023 20:47:41 GMT

### Major changes

-   Add CIAM Authority Support(#5865)

### Patches

-   Fix bugs in CIAM Authority Support (#5917)
-   Update polycheck version (#5901)

## 12.0.0

Mon, 03 Apr 2023 21:29:31 GMT

### Major changes

-   Optimize token lookups in cache #5806
-   Optimize account lookups in cache #5792

### Patches

-   Added tenant_region_scope and tenant_region_sub_scope to TokenClaims #5789

## 11.0.0

Tue, 07 Mar 2023 16:48:51 GMT

### Major changes

-   Remove deprecated telemetry event "flushMeasurement()" function #5718
-   Reduce telemetry RAM footprint and improve usability/readability #5676

### Minor changes

-   Handle new spa_accountid parameter from server #5759
-   Capture native bridge telemetry data points #5698
-   Expose native broker types and interfaces #5485

### Patches

-   Reduce preQueueTimeByCorrelationId RAM footprint #5681
-   Fixed bug in msal-node's httpClient #5722
-   Fix SHR typ header to pop value #5751
-   Accomodate suffixes in credential regex #5728
-   fixing get account entity from cache using native account id #5695

## 10.0.0

Mon, 06 Feb 2023 18:51:50 GMT

### Major changes

-   proxyUrl is now passed to msal-node's httpClient via it's constructor #5599

### Minor changes

-   tokenQueryParameters are now sent to the /token endpoint for all Confidential Client flows #5573
-   Add JS Queue Measurements #5352
-   Truncate integral telemetry fields #5627
-   Track manually completed sub-measurements #5614

### Patches

-   Update discardCache in PerformanceClient #5645
-   Optimize credential regular expressions #5621
-   Added missing fields to InteractionRequiredAuthError #5566

## 9.1.1

Thu, 19 Jan 2023 23:50:24 GMT

### Patches

-   Update startMeasurement in PerformanceClient #5589
-   Add broker timeouts #5580

## 9.1.0

Wed, 18 Jan 2023 00:33:04 GMT

### Minor changes

-   Adding page visibility change event for silent calls like AcquireTokenSilent #5555

### Patches

-   Add startPerformanceMeasurement to IPerformanceClient #5583
-   Revert typo changes #5582
-   Match long domain names #5581
-   -   Remove `lookBehind` regex as not compatible with Safari browser. #5551
-   add claims to request body in OBO class #5493

## 9.0.2

Mon, 09 Jan 2023 22:44:58 GMT

### Patches

-   Fix cache credential look-up (#5484)
-   fix logger explicitly set to undefined error #5355
-   http version telemetry data #5211
-   fix typos #5531

## 9.0.1

Wed, 07 Dec 2022 16:53:07 GMT

### Patches

-   Fixed Typo in Authority Logs #5430
-   Improvement to Cloud Instance Discovery #5448

## 9.0.0

Mon, 21 Nov 2022 19:14:45 GMT

### Major changes

-   Added logging to Authority class

## 8.0.0

Mon, 07 Nov 2022 22:46:55 GMT

### Major changes

-   Add static fields to telemetry #5224

### Patches

-   Add MATS fields to telemetry #5308

## 7.6.0

Mon, 10 Oct 2022 22:27:03 GMT

### Minor changes

-   Include refresh token in ExternalTokenResponse #5233

### Patches

-   Fixed broken homeAccountId check in CacheManager #5246

## 7.5.0

Mon, 03 Oct 2022 22:12:26 GMT

### Minor changes

-   Add x-ms-request-id to perf telemetry logging #5244
-   Added 'no_session' to prompt enum #5131
-   Added Support for the OIDC max_age parameter #5125
-   Add initial support for legacy authorities in MSAL Common #5212

### Patches

-   Implemented Cache Lookup Policy for acquireTokenSilent #5014
-   Include Refresh token size in perf telemetry data #5250

## 7.4.1

Mon, 12 Sep 2022 18:19:32 GMT

### Patches

-   Exporting constants #5189

## 7.4.0

Fri, 02 Sep 2022 18:06:53 GMT

### Minor changes

-   Exposed raw id token on account info objects #5036
-   Export ClientInfo APIs #6886
-   Add query string parsing helpers #5062

## 7.3.0

Mon, 01 Aug 2022 22:22:35 GMT

### Minor changes

-   adding network performance measurement #4834

### Patches

-   Add error handling for server errors in device-code (#5033)
-   Send login_hint claim instead of sid if available #4990

## 7.2.0

Mon, 18 Jul 2022 23:26:21 GMT

### Minor changes

-   Add local cache support for JS-WAM bridge #4971
-   Added new token size field in perf telemetry data #4973
-   support caching rt flow response in migration scenarios (#4844)
-   App Token Provider extensibiliy for AzureSDK

### Patches

-   Fix bug with activeAccount when two accounts have same local account id #5004

## 7.1.0

Tue, 05 Jul 2022 22:37:04 GMT

### Minor changes

-   feat: adding authority metadata resiliency #4536
-   Add jwks_uri to Authority, OpenIdConfigResponse, and AuthorityMetadataEntity #4905

### Patches

-   Add InteractionRequired error for native account unavailable #4951

## 7.0.0

Mon, 13 Jun 2022 22:28:09 GMT

### Major changes

-   Add strict assertion checks for OBO (#4691)

### Minor changes

-   Fix ClientAssertion configuration typing between common and node #4846
-   Add errorCode and subErrorCode to performance telemetry events (#4863)

## 6.4.0

Mon, 06 Jun 2022 22:13:00 GMT

### Minor changes

-   Add PoP support for Encrypted Access Tokens #4730
-   Add ability to set Client Assertion on a per-request basis #4806

### Patches

-   Fix password encoding on UsernamePassword flow #4807
-   Add keyId to SHR header and make x5c_ca claim type string array #4729

## 6.3.0

Mon, 02 May 2022 22:23:33 GMT

### Minor changes

-   fix: Allow direct access to Identity Token Claims #4680
-   Add support for acquiring tokens from the native broker #4531

### Patches

-   acquireTokenByUsernamePassword will now return an id_token in Azure AD B2C #4694

## 6.2.0

Mon, 04 Apr 2022 21:12:42 GMT

### Minor changes

-   Add performance telemetry API #4570
-   Add Client Application telemetry parameters to MSAL #4616

### Patches

-   removed debug dependency from msal-common #4665

## 6.1.0

Tue, 08 Feb 2022 00:41:06 GMT

### Minor changes

-   Support proxy in msal-node(#4447)
-   Add support for logout_hint #4450

### Patches

-   Add AzureCloudInstance to JS libraries

## 6.0.0

Tue, 04 Jan 2022 00:20:29 GMT

### Major changes

-   Add support for requested claims in silent token acquisition #4296

### Minor changes

-   Gracefully handle tokenType set as bearer for ADFS #4318

## 5.2.0

Tue, 07 Dec 2021 00:17:01 GMT

### Minor changes

-   Add APIs needed for hybrid spa flow #3978

### Patches

-   Fix circular dependencies in AuthenticationHeaderParser and AsyncMemoryStorage #4235

## 5.1.0

Mon, 01 Nov 2021 23:53:21 GMT

### Minor changes

-   Add support for ephemeral SSH certificate acquisition #4178
-   Add support for SHR nonce #3999

### Patches

-   Log reason for cache miss #4199
-   Update authority metadata error messages
-   Gracefully handle B2C ROPC policies not setting end_session_endpoint property #4173

## 5.0.1

Mon, 04 Oct 2021 23:12:35 GMT

### Patches

-   Export library version #4124
-   Consistently export error types and messages for errors thrown by MSAL #4117
-   Make no_tokens_found error an InteractionRequiredAuthError #4089

## 5.0.0

Tue, 07 Sep 2021 23:22:24 GMT

### Major changes

-   Add pop params to request thumbprint #3973
-   Remove token binding key from key store when refreshing pop token #3500

### Minor changes

-   Adds state param to logout url #3909
-   Add SignedHttpRequest class #3058

### Patches

-   Add correlationId property to AuthError #3930
-   Fix logger constructor #3899
-   Add correlationId to AuthenticationResult type #3947
-   Fix accesstoken_with_authscheme implementation #3910
-   Add external token server response type #3895
-   Fixes unescaped backslash and inefficient regex patterns #3993

## 4.5.1

Mon, 02 Aug 2021 23:19:21 GMT

### Patches

-   Fix double encoding state #3903

## 4.5.0

Thu, 22 Jul 2021 22:50:22 GMT

### Minor changes

-   Adding ROPC for confidential client apps (#3838)
-   feat: add regional authority telemetry #3662
-   Add support for prompt=create #3773

### Patches

-   Add constant for active account cache key #3755
-   Fix double query string for logout endpoint #3814

## 4.4.0

Mon, 28 Jun 2021 23:39:48 GMT

### Minor changes

-   Add CCS parameters to headers or form_data #3636
-   Add correlationId to log messages #3601

### Patches

-   Export ServerAuthorizationTokenResponse type #3657
-   Discard tokens cached after current time #3786
-   Remove input params from Empty Scopes error constructors #3654
-   feat: modify the access token filter #3375
-   fix: fix device code polling bug

## 4.3.0

Wed, 12 May 2021 18:35:03 GMT

### Minor changes

-   add support for regional authorities

### Patches

-   Fix double query string when authority endpoints contain query strings #3620
-   change msal-browser/msal-common to preserveModules to enable treeshaking #3300
-   Revert expiresOn type to make it nullable #3557
-   Add logLevel Trace to Logger #3589
-   Throw untrustedAuthority error if discovery endpoint returns error in response body #3572
-   Add claims comparison to accountInfoIsEqual function #3527
-   Add check for empty object string in claims request parameter #3579

## 4.2.1

Thu, 22 Apr 2021 23:26:08 GMT

### Patches

-   Fix typing for expiresOn field (#2994)
-   Move /token headers to POST body to avoid OPTIONS request (#3094)
-   Change "ts" type from string to number in SignedHttpRequest #3474
-   Add .browserslistrc #3471

## 4.2.0

Wed, 14 Apr 2021 18:39:53 GMT

### Minor changes

-   Adding the refresh_in feature for msal.js #3005
-   Add support for AccessToken_With_AuthScheme credential type #3426

### Patches

-   Make SHR parameters optional #3320

## 4.1.1

Wed, 31 Mar 2021 22:25:57 GMT

### Patches

-   Update StringUtils.matchPattern to account for queries in string #3307
-   Adds tokenQueryParameters request param #3309
-   Ignore account hints when prompt=select_account #3315

## 4.1.0

Wed, 24 Mar 2021 22:55:46 GMT

### Minor changes

-   Add client claims support for SHRs (#3089)

### Patches

-   Properly handle expiration timestamps when returned as strings
-   Add null as possible type for account on EndSessionRequest #3044

## 4.0.3

Mon, 15 Mar 2021 23:45:17 GMT

### Patches

-   Use sid from account when available #3147
-   Add network error for failed requests (#3146)

## 4.0.2

Wed, 03 Mar 2021 21:47:05 GMT

### Patches

-   Fix OIDC Scopes Caching Issue (#3065)

## 4.0.1

Thu, 18 Feb 2021 00:34:32 GMT

### Patches

-   Clarify Device Code Timeout units (#3031)

## 4.0.0

Tue, 09 Feb 2021 01:48:22 GMT

### Major changes

-   Add API Extractor for msal-node

### Patches

-   Fix version.json import errors (#2993)
-   Setting postLogoutRedirectUri as null will disable post logout redirect
-   Ignore OIDC scopes during cache lookup or replacement (#2969)

## 3.1.0

Tue, 02 Feb 2021 01:56:47 GMT

### Minor changes

-   Add wrapper SKU and version to current telemetry header (#2845)

### Patches

-   Fix token timestamp calculation
-   Fix B2C policy switching (#2949)
-   Get package version from version.json (#2915)

## 3.0.0

Thu, 21 Jan 2021 21:48:01 GMT

### Major changes

-   Authority metadata caching (#2758)

## 2.1.0

Tue, 12 Jan 2021 00:51:26 GMT

### Minor changes

-   Add interface stubs (#2792)

### Patches

-   Adding account info equality check function (#2728)
-   Adding device code timeout to the device code request(#2656)

## 2.0.0

Mon, 07 Dec 2020 22:19:03 GMT

### Major changes

-   Enable StrictNullChecks (#2602)
-   Rename request types and change required fields (#2512)

### Minor changes

-   Add clone to Logger (#2670)
-   Enable the instance_aware flow (#1804)
-   Support id_token_hint on logout request (#2587)

### Patches

-   Fix login loop with empty query string (#2707)
-   Expose idTokenClaims on AccountInfo (#2554)
-   Add matchPattern string util for wildcard matching for urls (#2678)
-   fix: added missing async (AzureAD/microsoft-authentication-library-for-js#2652)
-   Log messages contain package name and version (#2589)

## 1.7.2

Wed, 11 Nov 2020 23:33:20 GMT

### Patches

-   Add getAbsolutePath helper function to UrlString class (#2560)

## 1.7.1

Tue, 10 Nov 2020 01:48:44 GMT

### Patches

-   Enhance lookup for IdTokens/AppMetadata (#2530)
-   Add LocalAccountId for ADFS usecases (#2573)

## 1.7.0

Sat, 07 Nov 2020 01:50:14 GMT

### Minor changes

-   Implement Password Grant Flow (#2204)
-   Fixing a bug and adding `localAccountId` in AccountInfo interface (#2516)

### Patches

-   Mandate localAccount in AccountInfo
-   Filtered lookup of IdTokens, AppMetadata; Error handling in Node Storage (#2530)

## 1.6.3

Mon, 26 Oct 2020 21:00:29 GMT

### Patches

-   Fix ServerTelemetry maxErrorToSend bug (#2491)
-   Add missing default headers to device code
-   msal-browser and msal-node cache Interfaces to msal-common updated (#2415)

## 1.6.2

Tue, 20 Oct 2020 23:47:28 GMT

### Patches

-   Adds support for any OIDC-compliant authority (#2389).

## 1.6.1

Thu, 15 Oct 2020 00:49:18 GMT

### Patches

-   Removing unused errors in msal-common and fixing possible build errors in @azure/msal-common@1.6.0 (#2432)

## 1.6.0

Wed, 14 Oct 2020 23:45:07 GMT

### Minor changes

-   Add support for persistence cache plugin (#2348)

### Patches

-   Add Telemetry header size limit (#2223)

## 1.5.0

Fri, 02 Oct 2020 17:42:35 GMT

### Minor changes

-   Implementation of Access Token Proof-of-Possession Flow (#2151, #2153, #2154, #2209, #2289)

## 1.4.0

Wed, 23 Sep 2020 21:13:48 GMT

### Minor changes

-   FOCI - Family of Client IDs feature (#2201)

### Patches

-   Remove null in function return types to be compatible with ICacheManager.ts (#2335)
-   Scopes stored case sensitive, compared case insensitive (#2302)

## 1.3.0

Thu, 17 Sep 2020 23:16:22 GMT

### Minor changes

-   Add support for On-behalf-of flow (#2157)
-   ValidCacheType adds ServerTelemetryEntity
-   Added client-side throttling to enhance server stability (#1907)

### Patches

-   Add name field to AccountInfo (#2288)
-   Realm should fallback to an empty string for non AAD scenarios
-   Add default scopes in all requests and ignore in cache lookups (#2267)
-   Move refreshToken API to RefreshTokenClient (#2264)
-   Track Suberrors in Telemetry (#1921)
-   Separate cache lookup from token refresh (#2189)

## 1.2.0

Tue, 25 Aug 2020 00:40:45 GMT

### Minor changes

-   Client Capabilities Support (#2169)
-   Add support for acquiring tokens with client credentials grant

### Patches

-   ignore offline_access in scopes lookup
-   Adds checks for cache entities
-   Add claims request to /token calls (#2138)
-   Fix Telemetry cacheHit Bug (#2170)
-   Get username from emails claim in B2C scenarios (#2114)
-   Update POST header to type Record (#2128)

## 1.1.1

Thu, 13 Aug 2020 02:20:48 GMT

### Patches

-   knownAuthorities enhancements (#2106)
-   Update typing of IdTokenClaims (#2105)
-   Fix hash parsing issue from #2118 and back button cache clearing (#2129)

# 1.1.0

## Breaking Changes

-   None

## Features and Fixes

-   Decode state from URI Encoding before comparing (#2049)
-   getAllAccounts() returns empty array instead of `null` (#2059)
-   Updated the `UrlString.canonicalizeUri()` API to be static (#2078)
-   Add sid to `AuthorizationUrlRequest` and as part of request parameters sent to server (#2030)
-   Enable server telemetry headers to be formatted and sent in every request (#1917)
-   Enable platform level state information to be sent and read through the request state (#2045)
-   Add the confidential client flow (#2023)

# 1.0.0

## Breaking Changes

-   None

## Features and Fixes

-   Fixed an issue where scopes were being made lower case before being sent to the service (#1961)
-   Fix an issue where token values were replaced with undefined if not sent by server (#1946)
-   Fix an issue where cache lookup for accounts was not working correctly (#1919)
-   Removed TelemetryOptions from msal-common since they were unused (#1983)
-   Add a response handler for the device code flow (#1947)

# 1.0.0-beta.4

## Breaking Changes

-   None

## Features and Fixes

-   Fix an issue where state may be encoded twice on the server-side (#1852)
-   Fix an issue where extraScopesToConsent was not appending scopes correctly (#1854)
-   Fix an issue where the expiration was not being calculated correctly (#1860)
-   Add correlationId to all requests (#1868)

# 1.0.0-beta.3

## Breaking Changes

-   `Request` update in msal-common (#1682, #1771)
-   AccountInfo interface (#1789)
-   Removal of SPA Client (#1793)
-   Unified Cache support (#1444, #1471, #1519, #1520, #1522, #1609, #1622, #1624, #1655, #1680, #1762)

## Features and Fixes

-   Initialization of B2cTrustedHostList (#1646)
-   SilentFlow support (#1711)
-   Utilize `Scopeset` across all libraries (#1770)
-   `state` support in msal-common (#1790)
-   EndSessionRequest (#1802)

# 1.0.0-beta.2

-   Fixed an issue where types were not being exported from the correct location (#1613)
-   Fixed an issue where system configuration values were being overwritten with `undefined` (#1631)
-   Added support for sub-error codes from the eSTS service (#1533)

# 1.0.0-beta.1

-   Fixed an issue where types are not exported correctly (#1517)
-   Logger class is now exported (#1486)
-   Added knownAuthorities to support B2C authorities (#1416)
-   Refactored authority classes for B2C use cases (#1424)
-   Synced all classes and objects to work for both @azure/msal-browser and @azure/msal-node (#1552)
-   Merged configuration for node and browser classes (#1575)
-   Fixed issue with caching for multiple resources (#1553)
-   Adding support for node classes
    -   Refresh token client (#1496)
    -   Device code client (#1550, #1434)
    -   Authorization Code Client (#1434)

# 1.0.0-beta.0

-   Fully functioning project completed
-   Build and test pipelines in place
-   Added bug fixes from unit testing
-   Added docs and samples

# 0.0.1

-   Created library with initial files for repo structure, build and package dependencies
