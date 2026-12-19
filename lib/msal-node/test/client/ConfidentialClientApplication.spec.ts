/*
 * Copyright (c) Microsoft Corporation. All rights reserved.
 * Licensed under the MIT License.
 */

import {
    AuthorizationCodeClient,
    AuthenticationResult,
    Constants as CommonConstants,
    createClientAuthError,
    AccountEntity,
    AccountInfo,
    createInteractionRequiredAuthError,
    InteractionRequiredAuthErrorCodes,
    ClientAssertion,
    AccountEntityUtils,
    INetworkModule,
    ClientAuthErrorCodes,
    AuthorizationCodePayload,
} from "@azure/msal-common";
import {
    DEFAULT_OPENID_CONFIG_RESPONSE,
    ID_TOKEN_CLAIMS,
    TEST_CONSTANTS,
} from "../utils/TestConstants.js";
import {
    ConfidentialClientApplication,
    OnBehalfOfRequest,
    UsernamePasswordRequest,
    ClientCredentialRequest,
    Configuration,
    AuthorizationCodeRequest,
    AuthorizationUrlRequest,
    RefreshTokenRequest,
    SilentFlowRequest,
} from "../../src/index.js";
import {
    CAE_CONSTANTS,
    CONFIDENTIAL_CLIENT_AUTHENTICATION_RESULT,
    TEST_CONFIG,
    TEST_TOKENS,
} from "../test_kit/StringConstants.js";
import { mockNetworkClient } from "../utils/MockNetworkClient.js";
import {
    ClientTestUtils,
    getClientAssertionCallback,
} from "./ClientTestUtils.js";
import { buildAccountFromIdTokenClaims } from "msal-test-utils";
import {
    ApiId,
    Constants,
    MSAL_FORCE_REGION,
} from "../../src/utils/Constants.js";
import jwt from "jsonwebtoken";
import { NodeAuthError } from "../../src/error/NodeAuthError.js";
import { CommonClientCredentialRequest } from "../../src/request/CommonClientCredentialRequest.js";
import * as NodeClientAuthErrorCodes from "../../src/error/ClientAuthErrorCodes.js";
import { ClientApplication } from "../../src/client/ClientApplication.js";
import { ClientCredentialClient } from "../../src/client/ClientCredentialClient.js";
import { NodeStorage } from "../../src/cache/NodeStorage.js";

jest.mock("jsonwebtoken");

function createIdToken(idTokenClaims: Record<string, unknown>): string {
    return [
        Buffer.from(JSON.stringify({ alg: "none" })).toString("base64url"),
        Buffer.from(JSON.stringify(idTokenClaims)).toString("base64url"),
        "signature",
    ].join(".");
}

function createAuthCodeNetworkClient(
    idTokenClaims: Record<string, unknown>
): INetworkModule {
    return mockNetworkClient(DEFAULT_OPENID_CONFIG_RESPONSE.body, {
        ...CONFIDENTIAL_CLIENT_AUTHENTICATION_RESULT,
        body: {
            ...CONFIDENTIAL_CLIENT_AUTHENTICATION_RESULT.body,
            id_token: createIdToken(idTokenClaims),
        },
    });
}

describe("ConfidentialClientApplication", () => {
    beforeAll(() => {
        jest.spyOn(jwt, <any>"sign").mockReturnValue("fake_jwt_string");
    });

    const networkClient: INetworkModule = mockNetworkClient(
        DEFAULT_OPENID_CONFIG_RESPONSE.body,
        CONFIDENTIAL_CLIENT_AUTHENTICATION_RESULT
    );

    let config: Configuration;
    beforeEach(async () => {
        config =
            await ClientTestUtils.createTestConfidentialClientConfiguration(
                undefined,
                networkClient
            );
    });

    afterEach(() => {
        jest.restoreAllMocks();
    });

    test("exports a class", () => {
        const client: ConfidentialClientApplication =
            new ConfidentialClientApplication(config);
        expect(client).toBeInstanceOf(ConfidentialClientApplication);
    });

    test("optional NodeAuthOptions values that are passed in as undefined will not break the application", () => {
        let client: ConfidentialClientApplication;

        // clientCertificate is already set, by default
        config.auth.clientSecret = undefined;
        client = new ConfidentialClientApplication(config);
        expect(client).toBeInstanceOf(ConfidentialClientApplication);

        config.auth.clientSecret = "secret";
        config.auth.clientCertificate = undefined;
        client = new ConfidentialClientApplication(config);
        expect(client).toBeInstanceOf(ConfidentialClientApplication);

        // clientSecret defined above
        config.auth.clientAssertion = undefined;
        client = new ConfidentialClientApplication(config);
        expect(client).toBeInstanceOf(ConfidentialClientApplication);
    });

    test("rejects instance-aware configuration", () => {
        Object.assign(config.auth, { instanceAware: true });

        expect(() => new ConfidentialClientApplication(config)).toThrow(
            expect.objectContaining({
                errorCode: "unsupported_cca_instance_aware",
            })
        );
    });

    describe("auth code flow", () => {
        test("acquireTokenByAuthorizationCode", async () => {
            const acquireTokenByCodeSpy: jest.SpyInstance = jest.spyOn(
                ClientApplication.prototype,
                <any>"acquireTokenByCode"
            );
            const { nonce: _nonce, ...claimsWithoutNonce } = ID_TOKEN_CLAIMS;
            const configWithoutNonce =
                await ClientTestUtils.createTestConfidentialClientConfiguration(
                    undefined,
                    createAuthCodeNetworkClient(claimsWithoutNonce)
                );

            const request: AuthorizationCodeRequest = {
                scopes: TEST_CONSTANTS.DEFAULT_GRAPH_SCOPE,
                redirectUri: TEST_CONSTANTS.REDIRECT_URI,
                code: TEST_CONSTANTS.AUTHORIZATION_CODE,
            };

            const client: ConfidentialClientApplication =
                new ConfidentialClientApplication(configWithoutNonce);

            const authResult = (await client.acquireTokenByCode(
                request
            )) as AuthenticationResult;
            expect(authResult.accessToken).toEqual(
                CONFIDENTIAL_CLIENT_AUTHENTICATION_RESULT.body.access_token
            );
            expect(acquireTokenByCodeSpy).toHaveBeenCalledTimes(1);
        });

        test("sanitizes the authorization code payload before delegation", async () => {
            const request: AuthorizationCodeRequest = {
                scopes: TEST_CONSTANTS.DEFAULT_GRAPH_SCOPE,
                redirectUri: TEST_CONSTANTS.REDIRECT_URI,
                code: TEST_CONSTANTS.AUTHORIZATION_CODE,
                nonce: "request-nonce",
            };
            const client = new ConfidentialClientApplication(config);
            const acquireTokenByCodeSpy = jest
                .spyOn(ClientApplication.prototype, "acquireTokenByCode")
                .mockResolvedValue({} as AuthenticationResult);
            const authCodePayload: AuthorizationCodePayload = {
                code: "payload-code",
                state: "returned-state",
                nonce: "payload-nonce",
                cloud_instance_host_name: "malicious.example.com",
                cloud_instance_name: "malicious-cloud",
                cloud_graph_host_name: "malicious-graph.example.com",
                msgraph_host: "malicious-msgraph.example.com",
                client_info: "malicious-client-info",
            };

            await client.acquireTokenByCode(request, authCodePayload);

            expect(acquireTokenByCodeSpy).toHaveBeenCalledWith(request, {
                code: TEST_CONSTANTS.AUTHORIZATION_CODE,
                state: "returned-state",
                nonce: "request-nonce",
            });
        });

        test("validates returned state from the authorization code payload", async () => {
            const request: AuthorizationCodeRequest = {
                scopes: TEST_CONSTANTS.DEFAULT_GRAPH_SCOPE,
                redirectUri: TEST_CONSTANTS.REDIRECT_URI,
                code: TEST_CONSTANTS.AUTHORIZATION_CODE,
                state: "expected-state",
            };
            const client = new ConfidentialClientApplication(config);

            await expect(
                client.acquireTokenByCode(request, {
                    code: "payload-code",
                    state: "returned-state",
                })
            ).rejects.toMatchObject(
                createClientAuthError(ClientAuthErrorCodes.stateMismatch, "")
            );
        });

        test.each(["true", "false", ""])(
            "rejects instance_aware extra query parameter value %p",
            async (instanceAware) => {
                const request: AuthorizationUrlRequest = {
                    scopes: TEST_CONSTANTS.DEFAULT_GRAPH_SCOPE,
                    redirectUri: TEST_CONSTANTS.REDIRECT_URI,
                    extraQueryParameters: {
                        instance_aware: instanceAware,
                    },
                };
                const client = new ConfidentialClientApplication(config);

                await expect(
                    client.getAuthCodeUrl(request)
                ).rejects.toMatchObject({
                    errorCode: "unsupported_cca_instance_aware",
                });
            }
        );

        test.each([undefined, ""])(
            "acquireTokenByCode rejects ID Token nonce when request nonce is %p",
            async (nonce) => {
                const configWithNonce =
                    await ClientTestUtils.createTestConfidentialClientConfiguration(
                        undefined,
                        createAuthCodeNetworkClient(ID_TOKEN_CLAIMS)
                    );
                const request: AuthorizationCodeRequest = {
                    scopes: TEST_CONSTANTS.DEFAULT_GRAPH_SCOPE,
                    redirectUri: TEST_CONSTANTS.REDIRECT_URI,
                    code: TEST_CONSTANTS.AUTHORIZATION_CODE,
                    nonce,
                };
                const client = new ConfidentialClientApplication(
                    configWithNonce
                );

                await expect(
                    client.acquireTokenByCode(request)
                ).rejects.toMatchObject({
                    errorCode: ClientAuthErrorCodes.nonceMismatch,
                });
            }
        );

        test("acquireTokenByAuthorizationCode validates matching request nonce", async () => {
            const matchingConfig =
                await ClientTestUtils.createTestConfidentialClientConfiguration(
                    undefined,
                    createAuthCodeNetworkClient(ID_TOKEN_CLAIMS)
                );
            const request: AuthorizationCodeRequest = {
                scopes: TEST_CONSTANTS.DEFAULT_GRAPH_SCOPE,
                redirectUri: TEST_CONSTANTS.REDIRECT_URI,
                code: TEST_CONSTANTS.AUTHORIZATION_CODE,
                nonce: ID_TOKEN_CLAIMS.nonce,
            };
            const client = new ConfidentialClientApplication(matchingConfig);

            const authResult = await client.acquireTokenByCode(request);

            expect(authResult.accessToken).toEqual(
                CONFIDENTIAL_CLIENT_AUTHENTICATION_RESULT.body.access_token
            );
        });

        test("acquireTokenByAuthorizationCode rejects mismatched request nonce", async () => {
            const mismatchedConfig =
                await ClientTestUtils.createTestConfidentialClientConfiguration(
                    undefined,
                    createAuthCodeNetworkClient(ID_TOKEN_CLAIMS)
                );
            const request: AuthorizationCodeRequest = {
                scopes: TEST_CONSTANTS.DEFAULT_GRAPH_SCOPE,
                redirectUri: TEST_CONSTANTS.REDIRECT_URI,
                code: TEST_CONSTANTS.AUTHORIZATION_CODE,
                nonce: "different-nonce",
            };
            const client = new ConfidentialClientApplication(mismatchedConfig);

            await expect(
                client.acquireTokenByCode(request)
            ).rejects.toMatchObject({
                errorCode: ClientAuthErrorCodes.nonceMismatch,
            });
        });

        test("acquireTokenByAuthorizationCode rejects missing ID Token nonce when request nonce is provided", async () => {
            const { nonce: _nonce, ...claimsWithoutNonce } = ID_TOKEN_CLAIMS;
            const configWithoutNonce =
                await ClientTestUtils.createTestConfidentialClientConfiguration(
                    undefined,
                    createAuthCodeNetworkClient(claimsWithoutNonce)
                );
            const request: AuthorizationCodeRequest = {
                scopes: TEST_CONSTANTS.DEFAULT_GRAPH_SCOPE,
                redirectUri: TEST_CONSTANTS.REDIRECT_URI,
                code: TEST_CONSTANTS.AUTHORIZATION_CODE,
                nonce: ID_TOKEN_CLAIMS.nonce,
            };
            const client = new ConfidentialClientApplication(
                configWithoutNonce
            );

            await expect(
                client.acquireTokenByCode(request)
            ).rejects.toMatchObject({
                errorCode: ClientAuthErrorCodes.nonceMismatch,
            });
        });

        describe("CAE, claims and client capabilities", () => {
            let createTokenRequestBodySpy: jest.SpyInstance;
            let client: ConfidentialClientApplication;
            let authorizationCodeRequest: AuthorizationCodeRequest;
            beforeEach(async () => {
                createTokenRequestBodySpy = jest.spyOn(
                    AuthorizationCodeClient.prototype,
                    <any>"createTokenRequestBody"
                );

                const config: Configuration =
                    await ClientTestUtils.createTestConfidentialClientConfiguration(
                        CAE_CONSTANTS.CLIENT_CAPABILITIES,
                        mockNetworkClient(
                            {}, // not needed
                            CONFIDENTIAL_CLIENT_AUTHENTICATION_RESULT
                        )
                    );
                client = new ConfidentialClientApplication(config);

                authorizationCodeRequest = {
                    scopes: TEST_CONSTANTS.DEFAULT_GRAPH_SCOPE,
                    redirectUri: TEST_CONSTANTS.REDIRECT_URI,
                    code: TEST_CONSTANTS.AUTHORIZATION_CODE,
                };
            });

            it.each([
                [CAE_CONSTANTS.EMPTY_CLAIMS, CAE_CONSTANTS.MERGED_EMPTY_CLAIMS],
                [
                    CAE_CONSTANTS.CLAIMS_WITH_ADDITIONAL_CLAIMS,
                    CAE_CONSTANTS.MERGED_CLAIMS_WITH_ADDITIONAL_CLAIMS,
                ],
                [
                    CAE_CONSTANTS.CLAIMS_WITH_ADDITIONAL_KEY,
                    CAE_CONSTANTS.MERGED_CLAIMS_WITH_ADDITIONAL_KEY,
                ],
                [
                    CAE_CONSTANTS.CLAIM_WITH_ADDITIONAL_KEY_AND_ACCESS_KEY,
                    CAE_CONSTANTS.MERGED_CLAIM_WITH_ADDITIONAL_KEY_AND_ACCESS_KEY,
                ],
            ])(
                "Validates that claims and client capabilities are correctly merged",
                async (claims, mergedClaims) => {
                    // acquire a token with a client that has client capabilities, but no claims in the request
                    // verify that it comes from the IDP
                    const authResult = (await client.acquireTokenByCode(
                        authorizationCodeRequest
                    )) as AuthenticationResult;
                    expect(authResult.accessToken).toEqual(
                        CONFIDENTIAL_CLIENT_AUTHENTICATION_RESULT.body
                            .access_token
                    );
                    expect(authResult.fromCache).toBe(false);

                    // verify that the client capabilities have been merged with the (empty) claims
                    const returnVal: string = (await createTokenRequestBodySpy
                        .mock.results[0].value) as string;
                    expect(
                        decodeURIComponent(
                            returnVal
                                .split("&")
                                .filter((key: string) =>
                                    key.includes("claims=")
                                )[0]
                                .split("claims=")[1]
                        )
                    ).toEqual(CAE_CONSTANTS.MERGED_EMPTY_CLAIMS);

                    // skip cache lookup verification because acquireTokenByCode does not pull elements from the cache

                    // acquire a token with a client that has client capabilities, and has claims in the request
                    // verify that it comes from the IDP
                    authorizationCodeRequest.claims = claims;
                    const authResult2 = (await client.acquireTokenByCode(
                        authorizationCodeRequest
                    )) as AuthenticationResult;
                    expect(authResult2.accessToken).toEqual(
                        CONFIDENTIAL_CLIENT_AUTHENTICATION_RESULT.body
                            .access_token
                    );
                    expect(authResult2.fromCache).toBe(false);

                    // verify that the client capabilities have been merged with the claims
                    const returnVal2: string = (await createTokenRequestBodySpy
                        .mock.results[1].value) as string;
                    expect(
                        decodeURIComponent(
                            returnVal2
                                .split("&")
                                .filter((key: string) =>
                                    key.includes("claims=")
                                )[0]
                                .split("claims=")[1]
                        )
                    ).toEqual(mergedClaims);
                }
            );
        });
    });

    test("acquireTokenBySilentFlow", async () => {
        const acquireTokenSilentSpy: jest.SpyInstance = jest.spyOn(
            ClientApplication.prototype,
            <any>"acquireTokenSilent"
        );

        const testAccountEntity: AccountEntity =
            buildAccountFromIdTokenClaims(ID_TOKEN_CLAIMS);

        const testAccount: AccountInfo = {
            ...AccountEntityUtils.getAccountInfo(testAccountEntity),
            idTokenClaims: ID_TOKEN_CLAIMS,
            idToken: TEST_TOKENS.IDTOKEN_V2,
        };

        const request: SilentFlowRequest = {
            scopes: TEST_CONFIG.DEFAULT_GRAPH_SCOPE,
            account: testAccount,
            authority: TEST_CONFIG.validAuthority,
            correlationId: TEST_CONFIG.CORRELATION_ID,
            forceRefresh: false,
        };

        const client: ConfidentialClientApplication =
            new ConfidentialClientApplication(config);

        await expect(client.acquireTokenSilent(request)).rejects.toMatchObject(
            createInteractionRequiredAuthError(
                InteractionRequiredAuthErrorCodes.noTokensFound,
                ""
            )
        );
        expect(acquireTokenSilentSpy).toHaveBeenCalledTimes(1);
    });

    test("does not coalesce silent requests with different redirect URIs", async () => {
        let releaseRequest: (result: AuthenticationResult) => void = () => {};
        const requestGate = new Promise<AuthenticationResult>((resolve) => {
            releaseRequest = resolve;
        });
        const acquireTokenSilentAsyncSpy = jest
            .spyOn(ClientApplication.prototype, <any>"acquireTokenSilentAsync")
            .mockReturnValue(requestGate);
        const testAccountEntity: AccountEntity =
            buildAccountFromIdTokenClaims(ID_TOKEN_CLAIMS);
        const testAccount: AccountInfo = {
            ...AccountEntityUtils.getAccountInfo(testAccountEntity),
            idTokenClaims: ID_TOKEN_CLAIMS,
            idToken: TEST_TOKENS.IDTOKEN_V2,
        };
        const client = new ConfidentialClientApplication(config);
        const request: SilentFlowRequest = {
            scopes: TEST_CONFIG.DEFAULT_GRAPH_SCOPE,
            account: testAccount,
            authority: TEST_CONFIG.validAuthority,
        };

        const firstRequest = client.acquireTokenSilent({
            ...request,
            redirectUri: "http://localhost:3000/first",
        });
        const secondRequest = client.acquireTokenSilent({
            ...request,
            redirectUri: "http://localhost:3000/second",
        });

        await new Promise<void>((resolve) => setImmediate(resolve));
        expect(acquireTokenSilentAsyncSpy).toHaveBeenCalledTimes(2);

        releaseRequest({ correlationId: "" } as AuthenticationResult);
        await Promise.all([firstRequest, secondRequest]);
    });

    test("acquireTokenByRefreshToken", async () => {
        const acquireTokenByRefreshTokenSpy: jest.SpyInstance = jest.spyOn(
            ClientApplication.prototype,
            <any>"acquireTokenByRefreshToken"
        );

        const request: RefreshTokenRequest = {
            scopes: TEST_CONSTANTS.DEFAULT_GRAPH_SCOPE,
            refreshToken: TEST_CONSTANTS.REFRESH_TOKEN,
        };

        const client: ConfidentialClientApplication =
            new ConfidentialClientApplication(config);

        const authResult = (await client.acquireTokenByRefreshToken(
            request
        )) as AuthenticationResult;
        expect(authResult.accessToken).toEqual(
            CONFIDENTIAL_CLIENT_AUTHENTICATION_RESULT.body.access_token
        );
        expect(acquireTokenByRefreshTokenSpy).toHaveBeenCalledTimes(1);
    });

    describe("client credential flow", () => {
        test("acquireTokenByClientCredential", async () => {
            const acquireTokenByClientCredentialSpy: jest.SpyInstance =
                jest.spyOn(
                    ConfidentialClientApplication.prototype,
                    <any>"acquireTokenByClientCredential"
                );

            const request: ClientCredentialRequest = {
                scopes: TEST_CONSTANTS.DEFAULT_GRAPH_SCOPE,
                skipCache: false,
            };

            const client: ConfidentialClientApplication =
                new ConfidentialClientApplication(config);

            const authResult = (await client.acquireTokenByClientCredential(
                request
            )) as AuthenticationResult;
            expect(authResult.accessToken).toEqual(
                CONFIDENTIAL_CLIENT_AUTHENTICATION_RESULT.body.access_token
            );
            expect(acquireTokenByClientCredentialSpy).toHaveBeenCalledTimes(1);
        });

        describe("clientAssertion is used to acquire a token after being provided in the request", () => {
            beforeEach(() => {
                jest.spyOn(
                    ClientCredentialClient.prototype,
                    "acquireToken"
                ).mockImplementation(
                    (request: CommonClientCredentialRequest) => {
                        expect(request.clientAssertion).not.toBe(undefined);
                        expect(request.clientAssertion?.assertion).toBe(
                            TEST_CONFIG.TEST_REQUEST_ASSERTION
                        );
                        expect(request.clientAssertion?.assertionType).toBe(
                            Constants.JWT_BEARER_ASSERTION_TYPE
                        );
                        return Promise.resolve(null);
                    }
                );
            });

            it.each([
                TEST_CONFIG.TEST_REQUEST_ASSERTION,
                getClientAssertionCallback(TEST_CONFIG.TEST_REQUEST_ASSERTION),
            ])(
                "acquireTokenByClientCredential with client assertion",
                async (clientAssertion) => {
                    const request: ClientCredentialRequest = {
                        scopes: TEST_CONSTANTS.DEFAULT_GRAPH_SCOPE,
                        skipCache: false,
                        clientAssertion: clientAssertion,
                    };

                    const client: ConfidentialClientApplication =
                        new ConfidentialClientApplication(config);
                    await client.acquireTokenByClientCredential(request);
                }
            );
        });

        describe("region is determined correctly", () => {
            const checkRegion = (
                endpointFromSpy: string,
                expectedRegion: string
            ) => {
                const endpoint: string = endpointFromSpy;
                const regionMatch: Array<string> | null = endpoint.match(
                    "https://(.*).login.microsoft.com/tenantid/oauth2/v2.0/token/"
                );
                expect(regionMatch && regionMatch.length).toEqual(2);
                expect(regionMatch && regionMatch[1]).toEqual(expectedRegion);
            };

            let acquireTokenByClientCredentialSpy: jest.SpyInstance;
            let createAuthoritySpy: jest.SpyInstance;
            let sendPostRequestAsyncSpy: jest.SpyInstance;
            let client: ConfidentialClientApplication;
            let request: ClientCredentialRequest;
            beforeEach(() => {
                acquireTokenByClientCredentialSpy = jest.spyOn(
                    ConfidentialClientApplication.prototype,
                    <any>"acquireTokenByClientCredential"
                );

                createAuthoritySpy = jest.spyOn(
                    ConfidentialClientApplication.prototype,
                    <any>"createAuthority"
                );

                sendPostRequestAsyncSpy = jest.spyOn(
                    networkClient,
                    <any>"sendPostRequestAsync"
                );

                client = new ConfidentialClientApplication(config);

                request = {
                    scopes: TEST_CONSTANTS.DEFAULT_GRAPH_SCOPE,
                    skipCache: false,
                };

                process.env[MSAL_FORCE_REGION] = "eastus";
            });

            afterEach(() => {
                delete process.env[MSAL_FORCE_REGION];
            });

            test("region is not passed in through the request, the MSAL_FORCE_REGION environment variable is used", async () => {
                const authResult = (await client.acquireTokenByClientCredential(
                    request
                )) as AuthenticationResult;
                expect(authResult.accessToken).toEqual(
                    CONFIDENTIAL_CLIENT_AUTHENTICATION_RESULT.body.access_token
                );
                expect(acquireTokenByClientCredentialSpy).toHaveBeenCalledTimes(
                    1
                );
                expect(createAuthoritySpy.mock.lastCall[2].azureRegion).toEqual(
                    process.env[MSAL_FORCE_REGION]
                );

                checkRegion(
                    sendPostRequestAsyncSpy.mock.lastCall[0],
                    process.env[MSAL_FORCE_REGION] as string
                );
            });

            test("region is passed in through the request, the MSAL_FORCE_REGION environment variable is not used", async () => {
                const region = "westus";

                const authResult = (await client.acquireTokenByClientCredential(
                    { ...request, azureRegion: region }
                )) as AuthenticationResult;
                expect(authResult.accessToken).toEqual(
                    CONFIDENTIAL_CLIENT_AUTHENTICATION_RESULT.body.access_token
                );
                expect(acquireTokenByClientCredentialSpy).toHaveBeenCalledTimes(
                    1
                );
                expect(createAuthoritySpy.mock.lastCall[2].azureRegion).toEqual(
                    region
                );

                checkRegion(sendPostRequestAsyncSpy.mock.lastCall[0], region);
            });

            test.each(["example.com\\", "example.com@", "westus/other"])(
                "does not send credentials for invalid configured region %p",
                async (azureRegion) => {
                    await expect(
                        client.acquireTokenByClientCredential({
                            ...request,
                            azureRegion,
                            skipCache: true,
                        })
                    ).rejects.toMatchObject({
                        errorCode: "endpoints_resolution_error",
                    });
                    expect(sendPostRequestAsyncSpy).not.toHaveBeenCalled();
                }
            );

            test('region is not passed in through the request, the MSAL_FORCE_REGION environment variable is set to "DisableMsalForceRegion"', async () => {
                const authResult = (await client.acquireTokenByClientCredential(
                    { ...request, azureRegion: "DisableMsalForceRegion" }
                )) as AuthenticationResult;
                expect(authResult.accessToken).toEqual(
                    CONFIDENTIAL_CLIENT_AUTHENTICATION_RESULT.body.access_token
                );
                expect(acquireTokenByClientCredentialSpy).toHaveBeenCalledTimes(
                    1
                );
                expect(
                    createAuthoritySpy.mock.lastCall[2].azureRegion
                ).toBeUndefined();

                const endpoint: string =
                    sendPostRequestAsyncSpy.mock.lastCall[0];
                const regionMatch: Array<string> | null = endpoint.match(
                    "https://(.*).login.microsoft.com/tenantid/oauth2/v2.0/token/"
                );
                expect(regionMatch).toBeNull();
            });
        });

        test.each([
            [new Error("harmless_telemetry_sentinel"), "unknown_error"],
            [
                new NodeAuthError(
                    "invalid_assertion",
                    "",
                    "harmless_telemetry_sentinel"
                ),
                "invalid_assertion",
            ],
        ] as const)(
            "rethrows the original exception but caches only its diagnostic code",
            async (error, code) => {
                const correlationId = "app-supplied-non-guid";
                jest.spyOn(
                    NodeStorage.prototype,
                    "getServerTelemetry"
                ).mockReturnValue({
                    failedRequests: [862, "", "772", "", 9999999, ""],
                    errors: [
                        "invalid_client",
                        "invalid_grant",
                        "invalid_scope",
                    ],
                    cacheHits: 0,
                });
                const write = jest.spyOn(
                    NodeStorage.prototype,
                    "setServerTelemetry"
                );
                const acquire = jest
                    .spyOn(ClientCredentialClient.prototype, "acquireToken")
                    .mockRejectedValue(error);
                const client = new ConfidentialClientApplication(config);
                await expect(
                    client.acquireTokenByClientCredential({
                        scopes: TEST_CONSTANTS.DEFAULT_GRAPH_SCOPE,
                        correlationId,
                    })
                ).rejects.toBe(error);
                expect(acquire).toHaveBeenCalledWith(
                    expect.objectContaining({ correlationId })
                );
                expect(error.message).toContain("harmless_telemetry_sentinel");
                expect(write.mock.lastCall?.[1].failedRequests).toEqual([
                    ApiId.acquireTokenByOBO,
                    "",
                    ApiId.acquireTokenByClientCredential,
                    "",
                ]);
                expect(write.mock.lastCall?.[1].errors).toEqual([
                    "invalid_grant",
                    code,
                ]);
                expect(JSON.stringify(write.mock.calls)).not.toContain(
                    "harmless_telemetry_sentinel"
                );
            }
        );

        test("acquireTokenByClientCredential request does not contain OIDC scopes", async () => {
            const request: ClientCredentialRequest = {
                scopes: TEST_CONSTANTS.DEFAULT_GRAPH_SCOPE,
                skipCache: false,
            };

            jest.spyOn(
                ClientCredentialClient.prototype,
                "acquireToken"
            ).mockImplementation((request: CommonClientCredentialRequest) => {
                CommonConstants.OIDC_DEFAULT_SCOPES.forEach((scope: string) => {
                    expect(request.scopes).not.toContain(scope);
                });
                return Promise.resolve(null);
            });

            const client: ConfidentialClientApplication =
                new ConfidentialClientApplication(config);

            // this request will fail because ClientCredentialClient's acquireToken is mocked
            // so that the scopes can be examined
            await client.acquireTokenByClientCredential(request);
        });

        test('acquireTokenByClientCredential throws missingTenantIdError if "common", ""organization", or "consumers" was provided as the tenant id', async () => {
            const request: ClientCredentialRequest = {
                scopes: TEST_CONSTANTS.DEFAULT_GRAPH_SCOPE,
                skipCache: false,
            };

            config.auth.authority = TEST_CONSTANTS.DEFAULT_AUTHORITY; // contains "common"
            const client: ConfidentialClientApplication =
                new ConfidentialClientApplication(config);

            await expect(
                client.acquireTokenByClientCredential(request)
            ).rejects.toMatchObject(
                createClientAuthError(
                    NodeClientAuthErrorCodes.missingTenantIdError,
                    ""
                )
            );
        });

        test("ensures that developer-provided certificate can be provided with a SHA-256 thumbprint, and is attached to client assertion", async () => {
            const getClientAssertionSpy: jest.SpyInstance = jest.spyOn(
                ClientApplication.prototype,
                <any>"getClientAssertion"
            );

            const client: ConfidentialClientApplication =
                new ConfidentialClientApplication(config);

            const request: ClientCredentialRequest = {
                scopes: TEST_CONSTANTS.DEFAULT_GRAPH_SCOPE,
                skipCache: false,
            };

            const authResult = (await client.acquireTokenByClientCredential(
                request
            )) as AuthenticationResult;
            expect(authResult.accessToken).toEqual(
                CONFIDENTIAL_CLIENT_AUTHENTICATION_RESULT.body.access_token
            );

            const clientAssertion: ClientAssertion = await getClientAssertionSpy
                .mock.results[0].value;
            expect(clientAssertion.assertion.length).toBeGreaterThan(1);
            expect(clientAssertion.assertionType).toBe(
                Constants.JWT_BEARER_ASSERTION_TYPE
            );
        });

        test("ensures that developer-provided certificate can be provided with a SHA-1 thumbprint", async () => {
            delete config.auth.clientCertificate?.thumbprintSha256;

            const client: ConfidentialClientApplication =
                new ConfidentialClientApplication(config);

            const request: ClientCredentialRequest = {
                scopes: TEST_CONSTANTS.DEFAULT_GRAPH_SCOPE,
                skipCache: false,
            };

            const authResult = (await client.acquireTokenByClientCredential(
                request
            )) as AuthenticationResult;
            expect(authResult.accessToken).toEqual(
                CONFIDENTIAL_CLIENT_AUTHENTICATION_RESULT.body.access_token
            );
        });

        test("ensures that developer-provided certificate must be provided with a SHA-1 or SHA-2 thumbprint", async () => {
            delete config.auth.clientCertificate?.thumbprint;
            delete config.auth.clientCertificate?.thumbprintSha256;

            expect(() => {
                new ConfidentialClientApplication(config);
            }).toThrow(NodeAuthError.createStateNotFoundError());
        });
    });

    test("acquireTokenOnBehalfOf", async () => {
        const acquireTokenOnBehalfOfSpy: jest.SpyInstance = jest.spyOn(
            ConfidentialClientApplication.prototype,
            <any>"acquireTokenOnBehalfOf"
        );

        const request: OnBehalfOfRequest = {
            scopes: TEST_CONSTANTS.DEFAULT_GRAPH_SCOPE,
            oboAssertion: TEST_CONSTANTS.ACCESS_TOKEN,
        };

        const client: ConfidentialClientApplication =
            new ConfidentialClientApplication(config);

        const authResult = (await client.acquireTokenOnBehalfOf(
            request
        )) as AuthenticationResult;
        expect(authResult.accessToken).toEqual(
            CONFIDENTIAL_CLIENT_AUTHENTICATION_RESULT.body.access_token
        );
        expect(acquireTokenOnBehalfOfSpy).toHaveBeenCalledTimes(1);
    });

    test("acquireTokenByUsernamePassword", async () => {
        const acquireTokenByUsernamePasswordSpy: jest.SpyInstance = jest.spyOn(
            ClientApplication.prototype,
            <any>"acquireTokenByUsernamePassword"
        );

        const request: UsernamePasswordRequest = {
            scopes: TEST_CONSTANTS.DEFAULT_GRAPH_SCOPE,
            username: TEST_CONSTANTS.USERNAME,
            password: TEST_CONSTANTS.PASSWORD,
        };

        const client: ConfidentialClientApplication =
            new ConfidentialClientApplication(config);

        const authResult = (await client.acquireTokenByUsernamePassword(
            request
        )) as AuthenticationResult;
        expect(authResult.accessToken).toEqual(
            CONFIDENTIAL_CLIENT_AUTHENTICATION_RESULT.body.access_token
        );
        expect(acquireTokenByUsernamePasswordSpy).toHaveBeenCalledTimes(1);
    });
});
