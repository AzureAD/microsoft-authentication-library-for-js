/*
 * Copyright (c) Microsoft Corporation. All rights reserved.
 * Licensed under the MIT License.
 */

import {
    AzureCloudInstance,
    Constants,
    Logger,
    StubPerformanceClient,
    getRequestThumbprint,
} from "@azure/msal-common/browser";
import { PlatformAuthDOMHandler } from "../../src/broker/nativeBroker/PlatformAuthDOMHandler.js";
import { PlatformAuthExtensionHandler } from "../../src/broker/nativeBroker/PlatformAuthExtensionHandler.js";
import { buildConfiguration } from "../../src/config/Configuration.js";
import {
    preparePlatformSilentRequest,
    prepareWebSilentRequest,
    resolveSilentRequestPreparation,
} from "../../src/request/SilentRequestHelpers.js";
import type { SilentRequestPreparationInput } from "../../src/request/SilentRequestHelpers.js";
import type { SilentRequest } from "../../src/request/SilentRequest.js";
import { CacheLookupPolicy } from "../../src/utils/BrowserConstants.js";
import { TEST_CONFIG } from "../utils/StringConstants.js";

describe("silent request preparation", () => {
    let input: SilentRequestPreparationInput;
    let logger: Logger;
    let performanceClient: StubPerformanceClient;
    let provider: PlatformAuthExtensionHandler;

    beforeEach(() => {
        logger = new Logger({});
        performanceClient = new StubPerformanceClient();
        provider = new PlatformAuthExtensionHandler(
            logger,
            2000,
            performanceClient,
            "test-extension"
        );
        input = {
            config: buildConfiguration(
                {
                    auth: { clientId: TEST_CONFIG.MSAL_CLIENT_ID },
                    system: { allowPlatformBroker: true },
                },
                true
            ),
            request: { scopes: ["User.Read"] },
            account: {
                homeAccountId: "home-account",
                localAccountId: "local-account",
                tenantId: "tenant",
                environment: "login.microsoftonline.com",
                username: "user@contoso.com",
                nativeAccountId: "native-account",
            },
            correlationId: "caller",
        };
    });

    it("extends the web key while preserving request/account identities", () => {
        input.request = {
            scopes: [" Mail.Read ", "User.Read", "Mail.Read"],
            forceRefresh: true,
            extraParameters: { custom: "value" },
        };
        const prepared = prepareWebSilentRequest(input);
        const originalThumbprint = getRequestThumbprint(
            input.config.auth.clientId,
            {
                ...input.request,
                authority: input.config.auth.authority,
                correlationId: input.correlationId,
            },
            input.account.homeAccountId
        );
        expect(JSON.parse(prepared.key!)).toEqual({
            ...originalThumbprint,
            accountTenantId: input.account.tenantId,
            accountEnvironment: input.account.environment,
            skipBrokerClaims: false,
            forceRefresh: true,
            cacheLookupPolicy: CacheLookupPolicy.Default,
            extraParameters: [["custom", "value"]],
            extraQueryParameters: [],
        });
        expect(prepared.request).toBe(input.request);
        expect(prepared.account).toBe(input.account);
        expect(input.request.account).toBeUndefined();
        expect(input.request.correlationId).toBeUndefined();
    });

    it("distinguishes web requests for different account tenants", () => {
        const baseline = prepareWebSilentRequest(input);
        const prepared = prepareWebSilentRequest({
            ...input,
            account: {
                ...input.account,
                tenantId: "guest-tenant",
            },
        });

        expect(prepared.key).not.toBe(baseline.key);
    });

    it.each([
        ["embedded client", { embeddedClientId: "embedded-client" }],
        [
            "broker client parameter",
            { extraParameters: { brk_client_id: "embedded-client" } },
        ],
    ] satisfies Array<[string, Partial<SilentRequest>]>)(
        "distinguishes web broker-claims settings for an %s",
        (_name, broker) => {
            const prepare = (skipBrokerClaims?: boolean) =>
                prepareWebSilentRequest({
                    ...input,
                    request: {
                        ...input.request,
                        ...broker,
                        skipBrokerClaims,
                    },
                }).key;

            expect(prepare(true)).not.toBe(prepare(false));
            expect(prepare()).toBe(prepare(false));
        }
    );

    it("ignores unused web proof and broker-claims options", () => {
        const baseline = prepareWebSilentRequest(input);
        const prepared = prepareWebSilentRequest({
            ...input,
            request: {
                ...input.request,
                shrNonce: "unused",
                shrOptions: { header: { alg: "RS256" } },
                skipBrokerClaims: true,
            },
        });

        expect(prepared.key).toBe(baseline.key);
    });

    it("does not include DPoP nonce state in the web request key", () => {
        input.request = {
            scopes: ["User.Read"],
            authenticationScheme: Constants.AuthenticationScheme.DPOP,
            resourceRequestMethod: "GET",
            resourceRequestUri: "https://api.contoso.com/resource",
        };

        const prepared = prepareWebSilentRequest(input);

        expect(JSON.parse(prepared.key!)).not.toHaveProperty(
            "dpopNonceGeneration"
        );
        expect(prepared.key).not.toContain("opaque-nonce");
    });

    it.each([
        ["force refresh", { forceRefresh: true }],
        [
            "access token only",
            { cacheLookupPolicy: CacheLookupPolicy.AccessToken },
        ],
        [
            "access and refresh token",
            { cacheLookupPolicy: CacheLookupPolicy.AccessTokenAndRefreshToken },
        ],
        [
            "refresh token only",
            { cacheLookupPolicy: CacheLookupPolicy.RefreshToken },
        ],
        [
            "refresh token and network",
            { cacheLookupPolicy: CacheLookupPolicy.RefreshTokenAndNetwork },
        ],
        ["skip cache", { cacheLookupPolicy: CacheLookupPolicy.Skip }],
        ["extra parameters", { extraParameters: { custom: "value" } }],
        [
            "extra query parameters",
            { extraQueryParameters: { custom: "value" } },
        ],
    ] satisfies Array<[string, Partial<SilentRequest>]>)(
        "distinguishes web requests with different %s",
        (_name, difference) => {
            const baseline = prepareWebSilentRequest(input);
            const prepared = prepareWebSilentRequest({
                ...input,
                request: { ...input.request, ...difference },
            });
            expect(prepared.key).not.toBe(baseline.key);
        }
    );

    it("normalizes omitted web refresh options and empty parameter dictionaries", () => {
        const baseline = prepareWebSilentRequest(input);
        const prepared = prepareWebSilentRequest({
            ...input,
            request: {
                ...input.request,
                forceRefresh: false,
                cacheLookupPolicy: CacheLookupPolicy.Default,
                extraParameters: {},
                extraQueryParameters: {},
            },
        });
        expect(prepared.key).toBe(baseline.key);
    });

    it.each(["extraParameters", "extraQueryParameters"] as const)(
        "canonicalizes web %s without changing keys or values",
        (field) => {
            const prepare = (parameters: Record<string, string>) =>
                prepareWebSilentRequest({
                    ...input,
                    request: { ...input.request, [field]: parameters },
                }).key;
            const parameters = { z: "Value", a: "a=b&c" };
            const key = prepare(parameters);
            expect(key).toBe(prepare({ a: "a=b&c", z: "Value" }));
            expect(key).not.toBe(prepare({ a: "a=b&c", z: "value" }));
            expect(key).not.toBe(prepare({ a: "a=b&c", Z: "Value" }));
            expect(key).not.toBe(prepare({ a: "a=b", c: "", z: "Value" }));
            expect(Object.keys(parameters)).toEqual(["z", "a"]);
        }
    );

    it("prepares a single consistent broker key, request snapshot, and account", () => {
        input.request = {
            scopes: [" Mail.Read ", "User.Read", "User.Read"],
            attributeTokens: ["attribute"],
            extraParameters: { custom: "original" },
            extraQueryParameters: { custom: "original" },
            azureCloudOptions: {
                azureCloudInstance: AzureCloudInstance.AzurePublic,
                tenant: "original",
            },
            storeInCache: { accessToken: false },
        };
        const prepared = preparePlatformSilentRequest(input);
        expect(prepared.key!.startsWith("platform:")).toBe(true);
        const key = JSON.parse(prepared.key!.slice("platform:".length));
        expect(key).toMatchObject({
            accountId: input.account.nativeAccountId,
            homeAccountIdentifier: input.account.homeAccountId,
            cloudTenantId: "original",
            extraParameters: [["custom", "original"]],
            extraQueryParameters: [["custom", "original"]],
        });
        expect(key).not.toHaveProperty("storeAccessToken");
        expect(key).not.toHaveProperty("storeIdToken");
        expect(key).not.toHaveProperty("storeRefreshToken");
        expect(key.scopes).toEqual(
            ["Mail.Read", "User.Read", ...Constants.OIDC_DEFAULT_SCOPES].sort()
        );
        expect(prepared.request).not.toBe(input.request);
        expect(prepared.account).not.toBe(input.account);
        expect(prepared.account).toBe(prepared.request.account);
        expect(prepared.request.scopes).toEqual(input.request.scopes);
        expect(prepared.request.scopes).not.toBe(input.request.scopes);

        input.account.nativeAccountId = "changed";
        input.request.scopes[0] = "changed";
        input.request.attributeTokens![0] = "changed";
        input.request.extraParameters!.custom = "changed";
        input.request.extraQueryParameters!.custom = "changed";
        input.request.azureCloudOptions!.tenant = "changed";
        input.request.storeInCache!.accessToken = true;

        expect(prepared.account.nativeAccountId).toBe("native-account");
        expect(prepared.request).toMatchObject({
            scopes: [" Mail.Read ", "User.Read", "User.Read"],
            attributeTokens: ["attribute"],
            extraParameters: { custom: "original" },
            extraQueryParameters: { custom: "original" },
            azureCloudOptions: { tenant: "original" },
            storeInCache: { accessToken: false },
        });
    });

    it.each([
        { accessToken: false },
        { idToken: false },
        { refreshToken: false },
    ])(
        "excludes storage preferences %j from broker request identity",
        (preferences) => {
            const defaultRequest = preparePlatformSilentRequest(input);
            const request = {
                ...input.request,
                storeInCache: preferences,
            };
            const prepared = preparePlatformSilentRequest({
                ...input,
                request,
            });
            expect(prepared.key).toBe(defaultRequest.key);
            expect(prepared.request.storeInCache).toEqual(preferences);
            expect(prepared.request.storeInCache).not.toBe(preferences);
        }
    );

    it("uses the resolved account rather than a different account on the input request", () => {
        input.request.account = {
            ...input.account,
            homeAccountId: "other-home",
            nativeAccountId: "other-native",
        };
        const prepared = preparePlatformSilentRequest(input);
        expect(prepared.account).toEqual(input.account);
        expect(prepared.request.account).toEqual(input.account);
        expect(prepared.key).toContain('"accountId":"native-account"');
        expect(input.request.account.nativeAccountId).toBe("other-native");
    });

    it.each([
        undefined,
        Constants.AuthenticationScheme.BEARER,
        Constants.AuthenticationScheme.POP,
    ])("selects broker preparation for supported scheme %s", (scheme) => {
        input.request.authenticationScheme = scheme;
        const prepared = resolveSilentRequestPreparation(
            input,
            provider,
            logger,
            performanceClient
        );
        expect(prepared.key!.startsWith("platform:")).toBe(true);
        expect(prepared.request).not.toBe(input.request);
        expect(prepared.account).toBe(prepared.request.account);
    });

    it("does not create a deduplication key for platform DPoP", () => {
        input.request.authenticationScheme =
            Constants.AuthenticationScheme.DPOP;
        const prepared = resolveSilentRequestPreparation(
            input,
            provider,
            logger,
            performanceClient
        );
        expect(prepared.key).toBeUndefined();
        expect(prepared.request).not.toBe(input.request);
        expect(prepared.account).toBe(prepared.request.account);
    });

    it("selects broker DPoP preparation when the DOM provider is active", () => {
        input.request.authenticationScheme =
            Constants.AuthenticationScheme.DPOP;
        const prepared = resolveSilentRequestPreparation(
            input,
            new PlatformAuthDOMHandler(
                logger,
                performanceClient,
                "test-correlation-id"
            ),
            logger,
            performanceClient
        );
        expect(prepared.key).toBeUndefined();
        expect(prepared.request).not.toBe(input.request);
        expect(prepared.account).toBe(prepared.request.account);
    });

    it("keeps web preparation for unsupported broker scheme SSH", () => {
        input.request.authenticationScheme = Constants.AuthenticationScheme.SSH;
        const prepared = resolveSilentRequestPreparation(
            input,
            provider,
            logger,
            performanceClient
        );
        expect(prepared).toEqual(prepareWebSilentRequest(input));
        expect(prepared.request).toBe(input.request);
        expect(prepared.account).toBe(input.account);
    });

    it("keeps web preparation when the application disables the broker", () => {
        input.config.system.allowPlatformBroker = false;
        const prepared = resolveSilentRequestPreparation(
            input,
            provider,
            logger,
            performanceClient
        );
        expect(prepared).toEqual(prepareWebSilentRequest(input));
        expect(prepared.request).toBe(input.request);
        expect(prepared.account).toBe(input.account);
    });

    it("keeps web preparation for accounts without a native account ID", () => {
        input.account.nativeAccountId = undefined;
        const prepared = resolveSilentRequestPreparation(
            input,
            provider,
            logger,
            performanceClient
        );
        expect(prepared).toEqual(prepareWebSilentRequest(input));
        expect(prepared.request).toBe(input.request);
        expect(prepared.account).toBe(input.account);
    });

    it("reselects preparation when broker availability changes between requests", () => {
        const broker = resolveSilentRequestPreparation(
            input,
            provider,
            logger,
            performanceClient
        );
        const web = resolveSilentRequestPreparation(
            input,
            undefined,
            logger,
            performanceClient
        );
        const reconnected = resolveSilentRequestPreparation(
            input,
            provider,
            logger,
            performanceClient
        );
        expect(broker.key!.startsWith("platform:")).toBe(true);
        expect(web).toEqual(prepareWebSilentRequest(input));
        expect(web.request).toBe(input.request);
        expect(web.account).toBe(input.account);
        expect(reconnected.key).toBe(broker.key);
        expect(reconnected.request).not.toBe(broker.request);
    });
});
