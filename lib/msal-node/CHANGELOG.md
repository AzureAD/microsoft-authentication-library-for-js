# Change Log - @azure/msal-node

<!-- This log was last generated on Thu, 17 Dec 2026 22:06:17 GMT and should not be manually modified. -->

<!-- Start content -->

## 7.2.5

Thu, 17 Dec 2026 22:06:17 GMT

### Patches

- Synchronize current upstream source into Proxima [#17](https://msft.ghe.com/security/msal-javascript/pull/17) (shylasummers@microsoft.com)
- Require jsonwebtoken 9.0.3 or later to avoid the Node.js 26 startup crash from older locked JWT dependencies [#9047](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/9047) (apaara@microsoft.com)
- Derive FMI and client-claims cache partitions from requests for both lookup and persistence [#34](https://msft.ghe.com/security/msal-javascript/pull/34) (undefined)
- Bump @azure/msal-common to v16.18.1

## 7.2.4

Wed, 02 Dec 2026 00:30:54 GMT

### Patches

- Bump @azure/msal-common to v16.18.0

## 7.2.3

Wed, 18 Nov 2026 21:34:22 GMT

### Patches

- Bump @azure/msal-common to v16.17.0

## 7.2.2

Thu, 12 Nov 2026 18:58:52 GMT

### Patches

- Sanitize authorization code response payloads consistently across Node clients [#8959](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8959) (nugetaad@microsoft.com)
- Bump @azure/msal-common to v16.16.2

## 7.2.1

Fri, 06 Nov 2026 23:13:16 GMT

### Patches

- Bump @azure/msal-common to v16.16.1

## 7.2.0

Thu, 05 Nov 2026 01:03:50 GMT

### Minor changes

- Bump @azure/msal-common to v16.16.0

### Patches

- Bind interactive browser authorization responses to per-request state [#8952](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8952) (undefined)

## 7.1.2

Tue, 27 Oct 2026 18:15:10 GMT

### Patches

- Bump @azure/msal-common to v16.15.0

## 7.1.1

Wed, 21 Oct 2026 18:37:17 GMT

### Patches

- Bump @azure/msal-common to v16.14.3

## 7.1.0

Tue, 13 Oct 2026 22:26:37 GMT

### Minor changes

- Sanitize authorization code payloads and reject unsupported instance-aware inputs for confidential clients. [#8901](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8901) (hemoral@microsoft.com)

## 7.0.2

Tue, 13 Oct 2026 19:04:36 GMT

### Patches

- Sanitize authorization code payloads and reject unsupported instance-aware inputs for confidential clients. [#8901](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8901) (rginsburg@microsoft.com)

## 7.0.1

Fri, 02 Oct 2026 19:03:42 GMT

### Patches

- Bump @azure/msal-common to v16.14.2

## 7.0.0

Wed, 23 Sep 2026 15:49:44 GMT

### Major changes

- Remove responseMode from acquireTokenInteractive and require form_post for browser-loopback authentication [#8852](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8852) (joarroyo@microsoft.com)

### Minor changes

- Coalesce concurrent non-brokered and native broker silent token requests with matching parameters [#8811](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8811) (kshabelko@microsoft.com)
- Deprecate responseMode for acquireTokenInteractive ahead of its removal in MSAL Node v7 [#8851](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8851) (joarroyo@microsoft.com)

## 6.0.1

Tue, 15 Sep 2026 19:42:08 GMT

### Patches

- Document strict authorization code nonce validation behavior [#8801](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8801) (joarroyo@microsoft.com)
- Bump @azure/msal-common to v16.14.1

## 6.0.0

Fri, 28 Aug 2026 21:29:53 GMT

### Major changes

- [Breaking] Default acquireTokenInteractive responseMode to form_post and remove the deprecated loopbackClient option and ILoopbackClient interface (v6) [#8779](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8779) (joarroyo@microsoft.com)
- Bump @azure/msal-common to v16.14.0

### Minor changes

- Enable support for tenant_region_subscope optional claim [#8765](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8765) (kshabelko@microsoft.com)
- Align node storage with explicit DPoP token-binding key manager wiring [#8735](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8735) (hectormmg@microsoft.com)

### Patches

- Validate Node consumers without DOM typings during type builds [#8784](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8784) (hectormmg@microsoft.com)

## 5.6.0

Tue, 18 Aug 2026 20:10:56 GMT

### Minor changes

- Add Azure Arc user-assigned managed identity support: forward the client_id/object_id/msi_res_id selector and fail closed when the token response does not confirm the requested identity [#8761](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8761) (90415114+gladjohn@users.noreply.github.com)
- Align node token-binding stubs with the keyId-only DPoP key contract [#8708](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8708) (hectormmg@microsoft.com)
- Bump @azure/msal-common to v16.13.0

### Patches

- Validate the ID Token nonce against the nonce supplied on authorization code requests [#8763](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8763) (joarroyo@microsoft.com)

## 5.5.0

Tue, 04 Aug 2026 20:17:38 GMT

### Minor changes

- Add `claimsFromClient` request parameter to forward client-originated claims to IDP  [#8686](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8686) (rginsburg@microsoft.com)
- Bump @azure/msal-common to v16.12.0

### Patches

- Add attribute-tokens support [#8700](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8700) (spingale@microsoft.com)
- Use length-prefix encoding for the additional cache key hash to prevent credential cache-key collisions [#8713](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8713) (nichoudhary@microsoft.com)

## 5.4.3

Wed, 29 Jul 2026 00:26:31 GMT

### Patches

- Bump @azure/msal-common to v16.11.3

## 5.4.2

Tue, 21 Jul 2026 22:25:04 GMT

### Patches

- Upgrade Azure Arc HIMDS token endpoint api-version from 2019-11-01 to 2020-06-01 [#8711](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8711) (gladjohn@microsoft.com)

## 5.4.1

Wed, 15 Jul 2026 22:35:35 GMT

### Patches

- Bump @azure/msal-common to v16.11.2

## 5.4.0

Tue, 07 Jul 2026 22:16:01 GMT

### Minor changes

- Add form_post response mode support, preferredPort option, and deprecate custom loopbackClient [#8694](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8694) (joarroyo@microsoft.com)
- Bump @azure/msal-common to v16.11.1

## 5.3.1

Tue, 30 Jun 2026 21:04:20 GMT

### Patches

- Bump @azure/msal-common to v16.11.0

## 5.3.0

Tue, 23 Jun 2026 22:19:30 GMT

### Minor changes

- Add Federated Managed Identity (FMI) and User Federated Identity Credential (user_fic) grant type support. Also fixes a long-standing bug where the tokenEndpoint field on ClientAssertionConfig was incorrectly populated with resourceRequestUri during client-credential flows; it now correctly contains the AAD token endpoint. [#8614](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8614) (avdunn@microsoft.com)
- Make correlationId a required parameter on NodeAuthError and ManagedIdentityError, [#8609](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8609) (sameera.gajjarapu@microsoft.com)
- Bump @azure/msal-common to v16.10.0

## 5.2.5

Tue, 16 Jun 2026 19:46:35 GMT

### Patches

- Bump @azure/msal-common to v16.9.0

## 5.2.4

Wed, 10 Jun 2026 22:41:34 GMT

### Patches

- Bump @azure/msal-common to v16.8.0

## 5.2.3

Fri, 05 Jun 2026 22:24:22 GMT

### Patches

- bump msal-common to version 16.6.3 [#8622](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8622) (lalimasharda@microsoft.com)
- Bump @azure/msal-common to v16.7.0

## 5.2.2

Tue, 19 May 2026 19:29:14 GMT

### Patches

- Bump @azure/msal-common to v16.6.2

## 5.2.1

Mon, 11 May 2026 21:48:15 GMT

### Patches

- Bump @azure/msal-common to v16.6.1

## 5.2.0

Thu, 07 May 2026 19:01:04 GMT

### Minor changes

- Remove duplicate typings in the build output [#8557](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8557) (thomas.norling@microsoft.com)
- Bump @azure/msal-common to v16.6.0

### Patches

- Add MSAL client metadata headers (x-client-SKU, x-client-VER, x-ms-client-request-id) to IMDS managed identity requests [#8529](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8529) (nicagra@microsoft.com)

## 5.1.5

Tue, 28 Apr 2026 21:30:32 GMT

### Patches

- fix(msal-node): replace uuid with node:crypto to resolve GHSA-w5hq-g745-h8pq (pieter.willaert@colruytgroup.com)
- Preserve authority metadata when calling clear() [#8542](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8542) (shylasummers@microsoft.com)
- Bump @azure/msal-common to v16.5.2

## 5.1.4

Tue, 21 Apr 2026 22:41:19 GMT

### Patches

- Bump @azure/msal-common to v16.5.1

## 5.1.3

Thu, 16 Apr 2026 22:44:53 GMT

### Patches

- Bump @azure/msal-common to v16.5.0

## 5.1.2

Wed, 01 Apr 2026 20:09:00 GMT

### Patches

- Bump @azure/msal-common to v16.4.1

## 5.1.1

Wed, 18 Mar 2026 20:47:24 GMT

### Patches

- Bump @azure/msal-common to v16.4.0
- Bump eslint-config-msal to v0.0.0
- Bump rollup-msal to v0.0.0

## 5.1.0

Fri, 13 Mar 2026 22:36:58 GMT

### Minor changes

- Add MCP Support [#8363](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8363) (shylasummers@microsoft.com)
- Bump @azure/msal-common to v16.3.0
- Bump eslint-config-msal to v0.0.0
- Bump rollup-msal to v0.0.0

## 5.0.6

Mon, 02 Mar 2026 19:25:47 GMT

### Patches

- Bump @azure/msal-common to v16.2.0
- Bump eslint-config-msal to v0.0.0
- Bump rollup-msal to v0.0.0

## 5.0.5

Tue, 24 Feb 2026 21:51:51 GMT

### Patches

- Bump @azure/msal-common to v16.1.0
- Bump eslint-config-msal to v0.0.0
- Bump rollup-msal to v0.0.0

## 5.0.4

Tue, 10 Feb 2026 23:04:28 GMT

### Patches

- restore cryptoProvider export [#8276](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8276) (thomas.norling@microsoft.com)
- Bump @azure/msal-common to v16.0.4
- Bump eslint-config-msal to v0.0.0
- Bump rollup-msal to v0.0.0

## 5.0.3

Wed, 28 Jan 2026 18:43:41 GMT

### Patches

- Store apiId in cache to track which API cached account information [#8236](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8236) (thomas.norling@microsoft.com)
- Bump @azure/msal-common to v16.0.3
- Bump eslint-config-msal to v0.0.0
- Bump rollup-msal to v0.0.0

## 5.0.2

Sat, 17 Jan 2026 03:11:36 GMT

### Major changes

- Re-wrote HttpClient to use NodeJS's native fetch API (#8137) (rginsburg@microsoft.com)
- Remove internal classes from public exports #8119 (thomas.norling@microsoft.com)
- Remove extraQueryParameters and extraParameters fields from Request types [#8136](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8136) (avdunn@microsoft.com)
- Update tests to account for changes in extra param configuration (hemoral@microsoft.com)
- Move requests from MSAL Common to MSAL Node #7790 (joarroyo@microsoft.com)
- Drop support for Node 18 and below, add support for Node 24 (thomas.norling@microsoft.com)
- Remove all requested claims references (hemoral@microsoft.com)
- Remove encodeExtraQueryParams from config #7701 (shylasummers@microsoft.com)
- Remove support for old versions of Node and React #8014 (shylasummers@microsoft.com)
- Configuration changes to NodeAuthOptions #7695 (joarroyo@microsoft.com)
- Remove deprecated functions and parameters (shylasummers@microsoft.com)
- Refactor event types and InteractionStatus to be more concise #8009 (shylasummers@microsoft.com)

### Minor changes

- Instrument data boundary claim #8074 (kshabelko@microsoft.com)
- Add correlationIds to cache APIs #7865 (thomas.norling@microsoft.com)
- Decompose nested constants #7782 (kshabelko@microsoft.com)
- Update AccountInfo construction to include tenant-specific claims #7978 (hemoral@microsoft.com)
- Move auth error messages out of the bundle #7744 (kshabelko@microsoft.com)
- Create eslint rule to check all error codes are documented #7860 (kshabelko@microsoft.com)
- Make correlation id mandatory for Logger calls #8071 (kshabelko@microsoft.com)
- Update internal cache key generation (thomas.norling@microsoft.com)

### Patches

- Bump @azure/msal-common to v16.0.2
- Bump eslint-config-msal to v0.0.0
- Bump rollup-msal to v0.0.0
- Remove beta tag (joarroyo@microsoft.com)
- Enable passing of redirect uri to broker plugin #8153 (akaliugonna@microsoft.com)
- Fixed Minor Type Error in BaseManagedIdentitySource.ts (#8114) (rginsburg@microsoft.com)
- broker redirect uri changes (akaliugonna@microsoft.com)
- Improved Managed Identity JSDocs (#8115) (rginsburg@microsoft.com)
- Refactor AccountEntity into type #7674 (shylasummers@microsoft.com)
- Added support for DEFAULT_IDENTITY_CLIENT_ID environment variable in Machine Learning Managed Identity #7616 (rginsburg@microsoft.com)
- remove access tokens synchronously (thomas.norling@microsoft.com)
- Rename fromNativeBroker to fromPlatformBroker #7940 (shylasummers@microsoft.com)

### Changes

- Mark package for prerelease (beta) (msaljsbuilds@microsoft.com)
- Bump to pre-release alpha (hemoral@microsoft.com)

## 3.8.6

Sat, 17 Jan 2026 01:12:52 GMT

### Patches

- Bump @azure/msal-common to v15.14.1
- Bump eslint-config-msal to v0.0.0
- Bump rollup-msal to v0.0.0

## 3.8.5

Tue, 13 Jan 2026 14:23:32 GMT

### Patches

- Track ApiId when setting/getting accounts (thomas.norling@microsoft.com)
- Bump @azure/msal-common to v15.14.0
- Bump eslint-config-msal to v0.0.0
- Bump rollup-msal to v0.0.0

## 3.8.4

Thu, 04 Dec 2025 05:46:37 GMT

### Patches

- Bump @azure/msal-common to v15.13.3
- Bump eslint-config-msal to v0.0.0
- Bump rollup-msal to v0.0.0

## 3.8.3

Wed, 19 Nov 2025 23:13:11 GMT

### Patches

- Bump @azure/msal-common to v15.13.2
- Bump eslint-config-msal to v0.0.0
- Bump rollup-msal to v0.0.0

## 3.8.2

Tue, 11 Nov 2025 23:19:44 GMT

### Patches

- Added logging to HttpClient (#8101) (rginsburg@microsoft.com)
- Bump eslint-config-msal to v0.0.0
- Bump rollup-msal to v0.0.0

## 3.8.1

Wed, 29 Oct 2025 00:04:33 GMT

### Patches

- Update AccountEntity.getAccountInfo (thomas.norling@microsoft.com)
-  Fixed Minor Type Error in BaseManagedIdentitySource.ts (#8107) (rginsburg@microsoft.com)
-  Improved Managed Identity JSDocs (#8106) (rginsburg@microsoft.com)
- Bump @azure/msal-common to v15.13.1
- Bump eslint-config-msal to v0.0.0
- Bump rollup-msal to v0.0.0

## 3.8.0

Wed, 24 Sep 2025 21:54:45 GMT

### Minor changes

- Instrument data boundary claim #8054 (kshabelko@microsoft.com)
- Bump @azure/msal-common to v15.13.0
- Bump eslint-config-msal to v0.0.0
- Bump rollup-msal to v0.0.0

## 3.7.4

Wed, 17 Sep 2025 09:50:42 GMT

### Patches

- broker redirect uri changes (akaliugonna@microsoft.com)
- Bump eslint-config-msal to v0.0.0
- Bump rollup-msal to v0.0.0

## 3.7.3

Wed, 27 Aug 2025 00:59:59 GMT

### Patches

- enable passing of redirect uri (akaliugonna@microsoft.com)
- Bump eslint-config-msal to v0.0.0
- Bump rollup-msal to v0.0.0

## 3.7.2

Tue, 19 Aug 2025 21:26:21 GMT

### Patches

- Bump @azure/msal-common to v15.12.0
- Bump eslint-config-msal to v0.0.0
- Bump rollup-msal to v0.0.0

## 3.7.1

Tue, 12 Aug 2025 22:53:33 GMT

### Patches

- Bump @azure/msal-common to v15.11.0
- Bump eslint-config-msal to v0.0.0
- Bump rollup-msal to v0.0.0

## 3.7.0

Tue, 05 Aug 2025 20:00:24 GMT

### Minor changes

- Update internal cache key generation (thomas.norling@microsoft.com)
- Update AccountInfo construction to include tenant-specific claims #7949 (hemoral@microsoft.com)
- Bump @azure/msal-common to v15.10.0
- Bump eslint-config-msal to v0.0.0
- Bump rollup-msal to v0.0.0

## 3.6.4

Wed, 23 Jul 2025 14:54:36 GMT

### Patches

- Bump @azure/msal-common to v15.9.0
- Bump eslint-config-msal to v0.0.0
- Bump rollup-msal to v0.0.0

## 3.6.3

Tue, 08 Jul 2025 14:21:12 GMT

### Patches

- Bump @azure/msal-common to v15.8.1
- Bump eslint-config-msal to v0.0.0
- Bump rollup-msal to v0.0.0

## 3.6.2

Tue, 01 Jul 2025 14:23:25 GMT

### Patches

- Add correlationIds to cache APIs #7819 (thomas.norling@microsoft.com)
- Bump @azure/msal-common to v15.8.0
- Bump eslint-config-msal to v0.0.0
- Bump rollup-msal to v0.0.0

## 3.6.1

Wed, 18 Jun 2025 15:21:55 GMT

### Patches

- remove access tokens synchronously (thomas.norling@microsoft.com)
- Added support for DEFAULT_IDENTITY_CLIENT_ID environment variable in Machine Learning Managed Identity #7616 (rginsburg@microsoft.com)
- Bump @azure/msal-common to v15.7.1
- Bump eslint-config-msal to v0.0.0
- Bump rollup-msal to v0.0.0

## 3.6.0

Fri, 30 May 2025 22:36:44 GMT

### Minor changes

-   Added token revocation functionality to Managed Identity's App Service and Service Fabric Sources #7679 (rginsburg@microsoft.com)
-   Bump eslint-config-msal to v0.0.0
-   Bump rollup-msal to v0.0.0

### Patches

-   update common version (shylasummers@microsoft.com)

## 3.5.3

Tue, 06 May 2025 22:47:43 GMT

### Patches

-   Bump @azure/msal-common to v15.6.0
-   Bump eslint-config-msal to v0.0.0
-   Bump rollup-msal to v0.0.0

## 3.5.2

Tue, 29 Apr 2025 20:25:48 GMT

### Patches

-   Fix circular type imports (thomas.norling@microsoft.com)
-   Bump @azure/msal-common to v15.5.2
-   Bump eslint-config-msal to v0.0.0
-   Bump rollup-msal to v0.0.0

## 3.5.1

Tue, 15 Apr 2025 23:34:14 GMT

### Patches

-   Add config option to not encode extra params (shylasummers@microsoft.com)
-   Bump @azure/msal-common to v15.5.1
-   Bump eslint-config-msal to v0.0.0
-   Bump rollup-msal to v0.0.0

## 3.5.0

Tue, 08 Apr 2025 16:56:06 GMT

### Minor changes

-   Implemented a Retry Policy for the IMDS Managed Identity Source #7614 (rginsburg@microsoft.com)
-   Bump @azure/msal-common to v15.5.0
-   Bump eslint-config-msal to v0.0.0
-   Bump rollup-msal to v0.0.0

### Patches

-   Machine Learning Managed Identity now correctly uses MSI's 2017 API instead of the 2019 API #7631 (rginsburg@microsoft.com)

## 3.4.1

Tue, 25 Mar 2025 22:29:34 GMT

### Patches

-   Move addition of extraQueryParameters during request generation (thomas.norling@microsoft.com)
-   Minor updates to Authorize query string generation (thomas.norling@microsoft.com)
-   Bump @azure/msal-common to v15.4.0
-   Bump eslint-config-msal to v0.0.0
-   Bump rollup-msal to v0.0.0

## 3.4.0

Thu, 20 Mar 2025 22:09:04 GMT

### Minor changes

-   Refactor /authorize request generation (thomas.norling@microsoft.com)
-   Bump @azure/msal-common to v15.3.0
-   Bump eslint-config-msal to v0.0.0
-   Bump rollup-msal to v0.0.0

### Patches

-   refactor RequestParameterBuilder (thomas.norling@microsoft.com)

## 3.3.0

Tue, 11 Mar 2025 18:51:25 GMT

### Minor changes

-   Reworked Managed Identity Retry Policy to be per-request, which is based on the Managed Identity source. #7603 (rginsburg@microsoft.com)
-   Bump @azure/msal-common to v15.2.1
-   Bump eslint-config-msal to v0.0.0
-   Bump rollup-msal to v0.0.0

## 3.2.3

Tue, 04 Mar 2025 23:02:15 GMT

## 3.2.3

Tue, 18 Feb 2025 18:51:41 GMT

### Patches

-   Deprecate ROPC flow (shylasummers@microsoft.com)
-   Bump @azure/msal-common to v15.2.0
-   Bump eslint-config-msal to v0.0.0
-   Bump rollup-msal to v0.0.0

## 3.2.2

Tue, 11 Feb 2025 16:09:10 GMT

### Patches

-   ManagedIdentityTokenResponse's expires_in can now be accepted in ISO 8601 date format #7544 (rginsburg@microsoft.com)
-   Bump eslint-config-msal to v0.0.0
-   Bump rollup-msal to v0.0.0

## 3.2.1

Wed, 05 Feb 2025 00:15:19 GMT

### Patches

-   Bump @azure/msal-common to v15.1.1
-   Bump eslint-config-msal to v0.0.0
-   Bump rollup-msal to v0.0.0

## 3.2.0

Mon, 03 Feb 2025 17:48:09 GMT

### Minor changes

-   Search in persistent cache for cached token (shylasummers@microsoft.com)
-   Bump @azure/msal-common to v15.1.0
-   Bump eslint-config-msal to v0.0.0
-   Bump rollup-msal to v0.0.0

### Patches

-   Fixed some test constants and imports #7545 (rginsburg@microsoft.com)

## 3.1.0

Wed, 22 Jan 2025 21:45:31 GMT

### Minor changes

-   Added Machine Learning as a Managed Identity Source #7512 (rginsburg@microsoft.com)
-   Bump @azure/msal-common to v15.0.2
-   Bump eslint-config-msal to v0.0.0
-   Bump rollup-msal to v0.0.0

### Patches

-   Fixed incorrect IMDS resource ID query parameter (rginsburg@microsoft.com)
-   Avoid calling class methods in their own constructors (thomas.norling@microsoft.com)

## 3.0.1

Wed, 15 Jan 2025 05:05:17 GMT

### Breaking Changes

-   NodeStorage is no longer exported

Please see the [migration guide](https://github.com/AzureAD/microsoft-authentication-library-for-js/blob/dev/lib/msal-node/docs/v2-migration.md) for more details.

## 2.16.2

Tue, 19 Nov 2024 17:21:57 GMT

### Patches

-   removeAccount method now clears client cache by retrieving partitionKey when accountEntities are empty (#7329) (luccarebtoledo@gmail.com)
-   Bump eslint-config-msal to v0.0.0
-   Bump rollup-msal to v0.0.0

## 2.16.1

Tue, 12 Nov 2024 15:32:46 GMT

### Patches

-   Fixes bug where getAllAccounts always writes to the cache (shylasummers@microsoft.com)
-   Bump eslint-config-msal to v0.0.0
-   Bump rollup-msal to v0.0.0

## 2.16.0

Tue, 05 Nov 2024 18:58:45 GMT

### Minor changes

-   Add first order broker parameters #7348 (kshabelko@microsoft.com)
-   Make clear synchronous (shylasummers@microsoft.com)
-   Remove NetworkManager class (thomas.norling@microsoft.com)
-   Region auto enable on env variable #7354 (rginsburg@microsoft.com)
-   Bump @azure/msal-common to v14.16.0
-   Bump eslint-config-msal to v0.0.0
-   Bump rollup-msal to v0.0.0

## 2.15.0

Thu, 03 Oct 2024 00:40:42 GMT

### Minor changes

-   Implemented functionality to skip the cache for MI when claims are provided #7207 (rginsburg@microsoft.com)
-   Bump eslint-config-msal to v0.0.0
-   Bump rollup-msal to v0.0.0

### Patches

-   Allow POP Params for brokered requests (thomas.norling@microsoft.com)

## 2.14.0

Thu, 19 Sep 2024 23:48:30 GMT

### Minor changes

-   Fix type resolution when using moduleResolution node16 (thomas.norling@microsoft.com)
-   Bump @azure/msal-common to v14.15.0
-   Bump eslint-config-msal to v0.0.0
-   Bump rollup-msal to v0.0.0

## 2.13.1

Wed, 28 Aug 2024 23:06:01 GMT

### Patches

-   Use '127.0.0.1' for the host when spinning up local loopback server (tyleonha@microsoft.com)
-   Bump @azure/msal-common to v14.14.2
-   Bump eslint-config-msal to v0.0.0

## 2.13.0

Tue, 13 Aug 2024 23:25:05 GMT

### Minor changes

-   Added file-based detection for Azure Arc (rginsburg@microsoft.com)
-   Bump @azure/msal-common to v14.14.1
-   Bump eslint-config-msal to v0.0.0

### Patches

-   Send the error template back when there's an error response (tyleonha@microsoft.com)
-   clientSecret can now (once again) be provided as undefined #7209 (rginsburg@microsoft.com)

## 2.12.0

Tue, 23 Jul 2024 14:19:34 GMT

### Minor changes

-   Track MSAL node SKU for broker flows #7213 (kshabelko@microsoft.com)
-   Bump @azure/msal-common to v14.14.0
-   Bump eslint-config-msal to v0.0.0

## 2.11.1

Tue, 16 Jul 2024 18:22:27 GMT

### Patches

-   SHA-256 thumbprints now use PSS padding #7200 (rginsburg@microsoft.com)
-   Bump @azure/msal-common to v14.13.1
-   Bump eslint-config-msal to v0.0.0

## 2.11.0

Fri, 12 Jul 2024 19:56:47 GMT

### Minor changes

-   Deprecated SHA-1 thumbprint for clientCertificate #7185 (rginsburg@microsoft.com)
-   Bump eslint-config-msal to v0.0.0

## 2.10.0

Mon, 01 Jul 2024 19:18:29 GMT

### Minor changes

-   Add main field to package.json (thomas.norling@microsoft.com)
-   Bump @azure/msal-common to v14.13.0
-   Bump eslint-config-msal to v0.0.0

### Patches

-   Reformatted ManagedIdentityTokenResponse + adjusted unit tests #7167 (rginsburg@microsoft.com)

## 2.9.2

Mon, 10 Jun 2024 22:30:36 GMT

### Patches

-   Fixed msal-node unit tests for PoP token support #7119 (lalimasharda@microsoft.com)
-   Implementation Based on Feature Request #7151 (rginsburg@microsoft.com)
-   Bump @azure/msal-common to v14.12.0
-   Bump eslint-config-msal to v0.0.0

## 2.9.1

Tue, 04 Jun 2024 00:08:57 GMT

### Patches

-   Bump @azure/msal-common to v14.11.0
-   Bump eslint-config-msal to v0.0.0

## 2.9.0

Tue, 28 May 2024 21:37:23 GMT

### Minor changes

-   Added API for Managed Identity to detect the current environment #7093 (rginsburg@microsoft.com)
-   Bump eslint-config-msal to v0.0.0

## 2.8.1

Mon, 13 May 2024 18:03:26 GMT

### Patches

-   Fixed bug where dev-provided certificate was not being attached to client assertion #7088 (rginsburg@microsoft.com)
-   Bump eslint-config-msal to v0.0.0

## 2.8.0

Mon, 06 May 2024 23:48:17 GMT

### Minor changes

-   Client Assertion Implementation now accepts a callback instead of a string argument (rginsburg@microsoft.com)
-   Bump @azure/msal-common to v14.10.0
-   Bump eslint-config-msal to v0.0.0

### Patches

-   Fixed inconsistencies with cancellationToken (timeout) (rginsburg@microsoft.com)
-   ClientCredential and OBO acquireToken requests with claims will now skip the cache (rginsburg@microsoft.com)
-   Managed Identity: ManagedIdentityTokenResponse's expires_in is now calculated correctly (rginsburg@microsoft.com)
-   Removed Managed Identity Resource URI Validation (rginsburg@microsoft.com)

## 2.7.0

Thu, 11 Apr 2024 21:46:57 GMT

### Minor changes

-   Implemented Managed Identity in MSAL-Node (rginsburg@microsoft.com)
-   Bump @azure/msal-common to v14.9.0
-   Bump eslint-config-msal to v0.0.0

## 2.6.6

Wed, 27 Mar 2024 18:41:17 GMT

### Patches

-   Bump @azure/msal-common to v14.8.1
-   Bump eslint-config-msal to v0.0.0

## 2.6.5

Fri, 22 Mar 2024 20:32:39 GMT

### Patches

-   Bump @azure/msal-common to v14.8.0
-   Bump eslint-config-msal to v0.0.0

## 2.6.4

Sat, 17 Feb 2024 01:49:05 GMT

### Patches

-   Add ID Token secret to AccountInfo in all reponses #6903 (hemoral@microsoft.com)
-   Bump @azure/msal-common to v14.7.1
-   Bump eslint-config-msal to v0.0.0

## 2.6.3

Wed, 07 Feb 2024 22:00:37 GMT

### Patches

-   Bump @azure/msal-common to v14.7.0
-   Bump eslint-config-msal to v0.0.0

## 2.6.2

Tue, 23 Jan 2024 00:06:05 GMT

### Patches

-   Fix bug affecting metadata resolution for tenanted authorities (thomas.norling@microsoft.com)
-   Bump @azure/msal-common to v14.6.1

## 2.6.1

Tue, 09 Jan 2024 00:03:25 GMT

### Patches

-   Refactor AuthorityMetadataEntity into type (thomas.norling@microsoft.com)
-   Convert ThrottlingEntity into a Type (thomas.norling@microsoft.com)
-   Set engines field to >=16 (thomas.norling@microsoft.com)
-   Refactor appMetadataEntity into Type (thomas.norling@microsoft.com)
-   Bump @azure/msal-common to v14.6.0

## 2.6.0

Fri, 01 Dec 2023 18:46:06 GMT

### Minor changes

-   Adding logging to make regional scenarios more clear (trwalke@microsoft.com)
-   Add support for Multi-tenant accounts and cross-tenant token caching #6466 (hemoral@microsoft.com)
-   Bump @azure/msal-common to v14.5.0

### Patches

-   Turn on return-await lint rule #6678 (thomas.norling@microsoft.com)

## 2.5.1

Tue, 07 Nov 2023 20:59:07 GMT

### Patches

-   Fix success template not rendering (thomas.norling@microsoft.com)

## 2.5.0

Tue, 07 Nov 2023 00:01:50 GMT

### Minor changes

-   Extend Node support for 16 (thomas.norling@microsoft.com)
-   Convert ServerTelemetryEntity to Type instead of Class #6651 (thomas.norling@microsoft.com)
-   Bump @azure/msal-common to v14.4.0

### Patches

-   Use new query string parser in LoopbackClient #6646 (thomas.norling@microsoft.com)

## 2.4.0

Mon, 30 Oct 2023 21:38:25 GMT

### Minor changes

-   Refactor token cache entities to be defined as Types rather than Classes #6580 (thomas.norling@microsoft.com)
-   Bump @azure/msal-common to v14.3.0

## 2.3.0

Wed, 18 Oct 2023 17:24:19 GMT

### Minor changes

-   Build account objects from cached ID Token #6529 (hemoral@microsoft.com)
-   Bump @azure/msal-common to v14.2.0

## 2.2.0

Thu, 05 Oct 2023 18:06:40 GMT

### Minor changes

-   Fix unhandled rejections & problems getting redirectUri in LoopbackClient #6481 (thomas.norling@microsoft.com)
-   Modified proactive refresh in silent-flow to also return the cached token when the token needs to be refreshed #6397 (rginsburg@microsoft.com)
-   Bump @azure/msal-common to v14.1.0

### Patches

-   expose the api from msal-node imported from common (email not defined)
-   Refactor InteractionRequiredAuthError #6472 (thomas.norling@microsoft.com)
-   Refactor AuthError for reduced size #6497 (thomas.norling@microsoft.com)
-   Refactor ClientAuthError for reduced size #6433 (thomas.norling@microsoft.com)
-   Refactor ClientConfigurationError #6471 (thomas.norling@microsoft.com)

## 2.1.0

Tue, 05 Sep 2023 22:13:47 GMT

### Minor changes

-   feat(msal-node): change all relative imports to .js #6399 (22598347+datner@users.noreply.github.com)
-   Bump @azure/msal-common to v14.0.3

### Patches

-   Make AuthToken methods instead of class #6423 (thomas.norling@microsoft.com)
-   Add a linter rule to avoid floating promises #6421 (sameera.gajjarapu@microsoft.com)
-   Include correlationId on POST API call #6383 (thomas.norling@microsoft.com)
-   Fix for source-map related errors #6398 (lalimasharda@microsoft.com)
-   close loopback server on error #6387 (thomas.norling@microsoft.com)

### Changes

-   Extend proactive token refresh to client_credentials #6102 (rginsburg@microsoft.com)
-   Remove isEmpty helper API (thomas.norling@microsoft.com)

## 2.0.2

Fri, 18 Aug 2023 18:40:02 GMT

### Patches

-   Fixed http(s) imports #6349 (rginsburg@microsoft.com)
-   Fixed jwt import error #6347 (rginsburg@microsoft.com)
-   Bump @azure/msal-common to v14.0.2

## 2.0.1

Fri, 11 Aug 2023 19:00:44 GMT

### Patches

-   Fix msal-node file extensions #6318 (hemoral@microsoft.com)
-   Update dist settings for packages #6322 (hemoral@microsoft.com)
-   Bump @azure/msal-common to v14.0.1

## 2.0.0

Mon, 07 Aug 2023 18:15:15 GMT

### Major changes

-   Move node clients from msal-common to msal-node #5788 (kshabelko@microsoft.com)
-   Migrate from tsdx to use rollup and jest directly for msal-node #5818 (hemoral@microsoft.com)
-   Exception is thrown in acquireTokenByClientCredential if tenantId is missing #5805 (rginsburg@microsoft.com)

### Minor changes

-   Add exports to package.json and update type to module #6194 (thomas.norling@microsoft.com)
-   Omit new storeInCache request parameter from public API surface (thomas.norling@microsoft.com)
-   ClientCredentials: Fixed bug where user-supplied cache is loaded into memory only after network request #6218 (rginsburg@microsoft.com)
-   Update "PerformanceClient" for better usability/extendibility #6270 (kshabelko@microsoft.com)
-   fix: msal-node now references the right index.esm.ja (joshua.head@envoryat.com)
-   Export IdTokenClaims & ServerAuthorizationCodeResponse types (thomas.norling@microsoft.com)
-   Make claims-based caching configurable #6163 (hemoral@microsoft.com)
-   Switch from enums to object literals to reduce the bundle size #6068 (kshabelko@microsoft.com)
-   Revert to common as a regular dependency #5985 (hemoral@microsoft.com)
-   Bundle msal-common into msal-node #5942 (kshabelko@microsoft.com)
-   Export Serializer and Deserializer from msal-node #5931 (kshabelko@microsoft.com)
-   Add CIAM support for v3(#5915) (sameera.gajjarapu@microsoft.com)
-   Fix telemetry typos #5868 (kshabelko@microsoft.com)

### Patches

-   Bump @azure/msal-common to v14.0.0
-   Update MSAL Node compatible versions to include Node v20 and drop v16 #5905 (hemoral@microsoft.com)
-   Remove `null` from `acquireTokenSilent` return type #5912 (thomas.norling@microsoft.com)
-   Fix prepack hook #5967 (kshabelko@microsoft.com)
-   Fix: Legacy authority token dummy aud claim value for requests with scope input by using v2.0 endpoint (kapjain@microsoft.com)
-   Exception is thrown in acquireTokenByClientCredential if tenantId is missing #5805 (rginsburg@microsoft.com)
-   `removeAccount` does not throw if account does not exist in cache #5911 (thomas.norling@microsoft.com)
-   Remove unused enum (thomas.norling@microsoft.com)

## 1.17.2

Mon, 01 May 2023 20:47:44 GMT

### Patches

-   Bump @azure/msal-common to v13.0.0

## 1.17.0

Mon, 03 Apr 2023 21:29:31 GMT

### Minor changes

-   Optimize token lookups in cache #5806 (thomas.norling@microsoft.com)
-   Bump @azure/msal-common to v12.0.0

### Patches

-   Optimize account lookups in cache #5792 (thomas.norling@microsoft.com)

## 1.16.0

Tue, 07 Mar 2023 16:48:52 GMT

### Minor changes

-   Add support for NativeBrokerPlugin #5550 (thomas.norling@microsoft.com)
-   Allow adding custom loopback client in acquireTokenInteractive #5578 (v-derisen@microsoft.com)
-   Bump @azure/msal-common to v11.0.0

### Patches

-   Fixed bug in msal-node's httpClient #5722 (rginsburg@microsoft.com)

## 1.15.0

Mon, 06 Feb 2023 18:51:50 GMT

### Minor changes

-   proxyUrl is now passed to msal-node's httpClient via it's constructor #5599 (rginsburg@microsoft.com)
-   Add support for custom http(s) agents #5472 (rginsburg@microsoft.com)
-   Bump @azure/msal-common to v10.0.0

### Patches

-   tokenQueryParameters are now sent to the /token endpoint for all Confidential Client flows #5573 (rginsburg@microsoft.com)

## 1.14.6

Mon, 09 Jan 2023 22:44:58 GMT

### Patches

-   fix logger undefined error #5355 (bmahal@microsoft.com)
-   Upgrade jsonwebtoken to v9 (thomas.norling@microsoft.com)
-   Bump @azure/msal-common to v9.0.2

## 1.14.5

Wed, 07 Dec 2022 16:53:07 GMT

### Patches

-   Serialize/deserialize access token userAssertionHash property to fix cache persistence issue in OBO flow #5398 (v-derisen@microsoft.com)
-   Bump @azure/msal-common to v9.0.1

## 1.14.4

Mon, 21 Nov 2022 19:14:45 GMT

### Patches

-   Added logging to Authority class (rginsburg@microsoft.com)
-   Fixed msal-node HttpClient server error bug #5342 (rginsburg@microsoft.com)
-   Include original request params on /token request in acquireTokenInteractive #5403 (thomas.norling@microsoft.com)
-   Fix circular dependency #5402 (thomas.norling@microsoft.com)
-   Bump @azure/msal-common to v9.0.0

## 1.14.3

Mon, 07 Nov 2022 22:46:55 GMT

### Patches

-   Bump @azure/msal-common to v8.0.0

## 1.14.2

Mon, 10 Oct 2022 22:27:03 GMT

### Patches

-   Bump @azure/msal-common to v7.6.0

## 1.14.1

Mon, 03 Oct 2022 22:12:27 GMT

### Patches

-   sanitize client credentials request against oidc scopes #4999 (v-derisen@microsoft.com)
-   This PR modifies HttpClient to return apprpropriate underlying error that is handled upstream. #5175 (bmahal@microsoft.com)
-   Bump @azure/msal-common to v7.5.0

## 1.14.0

Mon, 12 Sep 2022 18:19:32 GMT

### Minor changes

-   Add support for the state parameter #4723 (marionminayo@microsoft.com)
-   Bump @azure/msal-common to v7.4.1

## 1.13.0

Fri, 02 Sep 2022 18:06:53 GMT

### Minor changes

-   Add acquireTokenInteractive API #5062 (thomas.norling@microsoft.com)
-   Bump @azure/msal-common to v7.4.0

## 1.12.1

Mon, 01 Aug 2022 22:22:36 GMT

### Patches

-   Bump @azure/msal-common to v7.3.0

## 1.12.0

Mon, 18 Jul 2022 23:26:21 GMT

### Minor changes

-   App Token Provider extensibiliy for AzureSDK (bogavril@microsoft.com)
-   add forceCache property to rt token request (#4844) (v-derisen@microsoft.com)
-   Bump @azure/msal-common to v7.2.0

## 1.11.0

Tue, 05 Jul 2022 22:37:04 GMT

### Minor changes

-   feat: adding authority metadata resiliency #4536 (samuelkamau@microsoft.com)
-   Bump @azure/msal-common to v7.1.0

## 1.10.0

Mon, 13 Jun 2022 22:28:09 GMT

### Minor changes

-   Fix ClientAssertion configuration typing between common and node #4846 (hemoral@microsoft.com)
-   Bump @azure/msal-common to v7.0.0

### Patches

-   Add strict assertion checks for OBO clients (#4691) (bmahal@microsoft.com)

## 1.9.1

Mon, 06 Jun 2022 22:13:00 GMT

### Patches

-   Use native http modules instead of axios for regular and proxied network requests #4744 (rginsburg@microsoft.com)
-   Updated the regex and added a test for detecting public cert for SNI #4790 (email not defined)
-   export AuthorizationCodePayload type from msal-common #4803 (git@hens.by)
-   Bump @azure/msal-common to v6.4.0

## 1.9.0

Mon, 02 May 2022 22:23:33 GMT

### Minor changes

-   Add Node 18 to msal-node supported versions #4727 (13023439+WikiRik@users.noreply.github.com)
-   Bump @azure/msal-common to v6.3.0

## 1.8.0

Mon, 04 Apr 2022 21:12:42 GMT

### Minor changes

-   Add Client Application telemetry parameters to MSAL #4616 (prithviraj.kanherkar@microsoft.com)
-   Bump @azure/msal-common to v6.2.0

### Patches

-   Use IGuidGenerator interface for GuidGenerator class #4570 (janutter@microsoft.com)

## 1.7.0

Mon, 07 Mar 2022 23:28:43 GMT

### Minor changes

-   Added nonce support to MSAL Node #4504 (marionminayo@microsoft.com)

### Patches

-   Fix support for claims-based token caching #4533 (hemoral@microsoft.com)
-   Persist authority in in memory cache #4081 (sameera.gajjarapu@microsoft.com)

## 1.6.0

Tue, 08 Feb 2022 00:41:06 GMT

### Minor changes

-   feat: add the redis distributed cache layer (kamausamuel11@gmail.com)
-   Add AzureCloudInstance to JS libraries (sameera.gajjarapu@microsoft.com)
-   Support proxy in msal-node(#4447) (sameera.gajjarapu@microsoft.com)
-   Bump @azure/msal-common to v6.1.0

## 1.5.0

Tue, 04 Jan 2022 00:20:29 GMT

### Minor changes

-   Bump @azure/msal-common to v6.0.0

## 1.4.0

Tue, 07 Dec 2021 00:17:01 GMT

### Minor changes

-   Add support for hybrid spa flow #3478 (janutter@microsoft.com)
-   Bump @azure/msal-common to v5.2.0

## 1.3.3

Mon, 01 Nov 2021 23:53:22 GMT

### Patches

-   Bump @azure/msal-common to v5.1.0

## 1.3.2

Mon, 04 Oct 2021 23:12:35 GMT

### Patches

-   Export library version #4124 (thomas.norling@microsoft.com)
-   feat: improve the test code coverage for msal-node (samuelkamau@microsoft.com)
-   Consistently export error types and messages for errors thrown by MSAL #4117 (jagore@microsoft.com)
-   Axios upgrade to 0.21.4 to address a high severity vulnerability (sameera.gajjarapu@microsoft.com)
-   Bump @azure/msal-common to v5.0.1

## 1.3.1

Tue, 07 Sep 2021 23:22:24 GMT

### Patches

-   Add removeTokenBindingKey missing method to Node's CryptoProvider #3500 (hemoral@microsoft.com)
-   Add correlationId to errors #3930 (thomas.norling@microsoft.com)
-   Remove non-null assertions #3994 (thomas.norling@microsoft.com)
-   Add correlationId to AuthenticationResult type #3947 (thomas.norling@microsoft.com)
-   Fixes biased code verifier generation #3993 (thomas.norling@microsoft.com)

## 1.3.0

Thu, 22 Jul 2021 22:50:22 GMT

### Minor changes

-   feat: add regional authority telemetry, #3662 (samuelkamau@microsoft.com)
-   ROPC added for Confidential Clients (#3838) (sameera.gajjarapu@microsoft.com)

## 1.2.0

Mon, 28 Jun 2021 23:39:48 GMT

### Minor changes

-   Add correlationId to log messages #3601 (joarroyo@microsoft.com)

### Patches

-   fix: have the log level propagate to msal-common (samuelkamau@microsoft.com)
-   fix: update the client capabilities type in configuration #3678 (samuelkamau@microsoft.com)

## 1.1.0

Wed, 12 May 2021 18:35:03 GMT

### Minor changes

-   Add Node 16 to msal-node supported versions (janutter@microsoft.com)
-   add support for regional authorities (samuelkamau@microsoft.com)

## 1.0.3

Thu, 22 Apr 2021 23:26:08 GMT

### Patches

-   Add .browserslistrc #3471 (thomas.norling@microsoft.com)

## 1.0.2

Wed, 14 Apr 2021 18:39:53 GMT

### Patches

-   feat: fix the device code cancellation flag (samuelkamau@microsoft.com)
-   Add support for AccessToken_With_AuthScheme credential type #3426 (hectormgdev@gmail.com)

## 1.0.0

Thu, 18 Feb 2021 00:34:32 GMT

### Patches

-   update msal-node landing page & samples page (dogan.erisen@gmail.com)

### Changes

-   ADD FAQs (#3038) (sameera.gajjarapu@microsoft.com)
-   Update node version support in package.json(#2998) (sameera.gajjarapu@microsoft.com)

## 1.0.0-beta.6

Tue, 09 Feb 2021 01:48:22 GMT

### Changes

-   Fix version.json import errors (#2993) (thomas.norling@microsoft.com)
-   Ignore OIDC scopes during cache lookup or replacement (#2969) (prkanher@microsoft.com)
-   Set the validateStatus locally than globally for `axios` (#2959) (sameera.gajjarapu@microsoft.com)
-   Add API Extractor for msal-node (sameera.gajjarapu@microsoft.com)

## 1.0.0-beta.5

Tue, 02 Feb 2021 01:56:47 GMT

### Changes

-   Get package version from version.json (#2915) (thomas.norling@microsoft.com)
-   Add interfaces to public APIs in msal-node (#2623) (sameera.gajjarapu@microsoft.com)

## 1.0.0-beta.4

Thu, 21 Jan 2021 21:48:01 GMT

### Changes

-   Authority metadata caching (#2758) (thomas.norling@microsoft.com)

## 1.0.0-beta.3

Tue, 12 Jan 2021 00:51:26 GMT

### Patches

-   change the code challenge encoding to uniform base64 (samuel.kamau@microsoft.com)

### Changes

-   ClientAssertion.parseCertificate - allow newlines in cert (#2721). (email not defined)
-   feat: bump up the axios version on msal-node (samuel.kamau@microsoft.com)
-   Add getKVStore to tokenCache (#2771) (thomas.norling@microsoft.com)

## 1.0.0-beta.2

Mon, 07 Dec 2020 22:19:03 GMT

### Changes

-   Expose idTokenClaims on AccountInfo (#2554) (janutter@microsoft.com)
-   Add null to API response signatures (#2602) (thomas.norling@microsoft.com)
-   Enforce triple equals in eslint (janutter@microsoft.com)
-   Log messages contain package name and version (#2589) (thomas.norling@microsoft.com)
-   Update request types (#2512) (thomas.norling@microsoft.com)

## 1.0.0-beta.1

Wed, 11 Nov 2020 23:33:20 GMT

### Changes

-   Add support for SubjectName/Issuer authentication (#2471). (jamckenn@microsoft.com)

## 1.0.0-alpha.16

Tue, 10 Nov 2020 01:48:44 GMT

### Changes

-   Enhance lookup for IdTokens/AppMetadata (#2530) (sameera.gajjarapu@microsoft.com)

## 1.0.0-alpha.15

Sat, 07 Nov 2020 01:50:14 GMT

### Changes

-   Fixing a bug and adding `localAccountId` in AccountInfo interface (#2516) (sameera.gajjarapu@microsoft.com)
-   Filtered lookup of IdTokens, AppMetadata; Error handling in Node Storage (#2530) (sameera.gajjarapu@microsoft.com)
-   Implement Password Grant Flow (#2204) (sameera.gajjarapu@microsoft.com)

## 1.0.0-alpha.14

Mon, 02 Nov 2020 23:33:39 GMT

### Changes

-   Add getLogger and setLogger to msal-node (#2520) (joarroyo@microsoft.com)
-   Remove `debug` from the `msal-node` library (#2496) (sameera.gajjarapu@microsoft.com)

## 1.0.0-alpha.13

Mon, 26 Oct 2020 21:00:29 GMT

### Changes

-   msal-browser and msal-node cache Interfaces to msal-common updated (#2415) (sameera.gajjarapu@microsoft.com)
-   Export Node Cache Serializer for use in end-to-end testing framework (#2414) (hemoral@microsoft.com)

## 1.0.0-alpha.12

Tue, 20 Oct 2020 23:47:28 GMT

### Changes

-   Adds support for any OIDC-compliant authority (#2389). (jamckenn@microsoft.com)

## 1.0.0-alpha.11

Thu, 15 Oct 2020 00:49:18 GMT

### Changes

-   Export all "Request" types in msal-node (sameera.gajjarapu@microsoft.com)

## 1.0.0-alpha.10

Wed, 14 Oct 2020 23:45:07 GMT

### Changes

-   Docs update for msal-node release (sameera.gajjarapu@microsoft.com)
-   Export error types for msal-node (sameera.gajjarapu@microsoft.com)
-   Add uuid as dependency in msal-node package.json so it is installed with the library (hectormgdev@gmail.com)
-   Update TokenCache interface (#2348) (sameera.gajjarapu@microsoft.com)

## 1.0.0-alpha.9

Fri, 02 Oct 2020 17:42:35 GMT

### Changes

-   Dummy implementation of access token proof-of-possession (prkanher@microsoft.com)

## 1.0.0-alpha.7

Wed, 23 Sep 2020 21:13:48 GMT

### Changes

-   Make network interface public (#2335) (sameera.gajjarapu@microsoft.com)
-   Rename TokenCache.cacheHasChanged to TokenCache.hasChanged (#2332) (sagonzal@microsoft.com)
-   FOCI - Family of Client IDs feature (#2201) (sameera.gajjarapu@microsoft.com)
-   Fix issue with token cache not removing old cache entities (#2304) (sagonzal@microsoft.com)

## 1.0.0-alpha.6

Thu, 17 Sep 2020 23:16:22 GMT

### Changes

-   Address tsdx warnings (#2202) (thomas.norling@microsoft.com)
-   Implement Telemetry in msal-node (#1921) (thomas.norling@microsoft.com)
-   Changes node storage: getItem(), setItem() and removeItem() simplified and no longer need a 'type' (sameera.gajjarapu@microsoft.com)
-   Add support for on-behalf-of flow (sagonzal@microsoft.com)

## 1.0.0-alpha.5

Tue, 25 Aug 2020 00:40:45 GMT

### Changes

-   update APP_META_DATA to APP_METADATA (sameera.gajjarapu@microsoft.com)
-   Client Capabilities Support (#2169) (thomas.norling@microsoft.com)
-   Remove log statement (email not defined)
-   undefined (sagonzal@microsoft.com)

# 1.0.0-alpha.4

-   Add confidential client support (#2023)

# 1.0.0-alpha.3

-   Fix an issue where the types were not defined correctly in the package.json (#2014)

# 1.0.0-alpha.2

-   Fix an issue where the `dist` folder was not published (#2013)

# 1.0.0-alpha.1

-   Add `response` to device code in `msal-node` (#1947)
-   `msal-node` docs update (#1948)
-   Export `AccountInfo` in `msal-node (#2005)

# 1.0.0-alpha.0

-   scaffolding (#1328)
-   Configuration and Client (#1325)
-   Account and Authority (#1330)
-   initial compatibility with other libs (#1342)
-   `msal-node` crypto module (#1368)
-   `msal-node` network module (#1371)
-   `msal-node` lerna support (#1383)
-   `msal-common` and `msal-node` Client applications, authorization code and device code flow (#1409)
-   `msal-node` add DEBUG logging (#1423)
-   `msal-common` authority changes (#1424)
-   `msal-node` and `msal-common` unit tests for changes in #1409 (#1449)
-   `msal-node` switch `strictNullChecks:true` for msal-node (#1478)
-   `msal-node` and `msal-common` Update generation of client info headers (#1482)
-   `msal-node` and `msal-common` Support for acquiring a token with refresh token (#1496)
-   `msal-node` and `msal-common` Move authority generation from common to node (#1537)
-   `msal-node` fix casing issue (#1630)
-   `msal-node` Cache implementation (#1444, #1471, #1519, #1520, #1522, #1622, #1655, #1680)
-   `msal-node` Silent Flow support (#1711)
-   merge cache logic for all platforms (#1762)
-   Utilize ScopeSet across the library (#1770)
-   Update UnifiedCacheManager.ts (#1771)
-   Node cache interface (#1801)
-   SilentFlow node interface (#1809)
-   Update TokenCache name (#1901)
