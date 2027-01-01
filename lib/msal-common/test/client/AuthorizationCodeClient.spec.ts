import {
    AUTHENTICATION_RESULT,
    DEFAULT_OPENID_CONFIG_RESPONSE,
    TEST_CONFIG,
    TEST_TOKENS,
    TEST_URIS,
    TEST_DATA_CLIENT_INFO,
    RANDOM_TEST_GUID,
    TEST_POP_VALUES,
    POP_AUTHENTICATION_RESULT,
    CORS_SIMPLE_REQUEST_HEADERS,
    TEST_SSH_VALUES,
    AUTHENTICATION_RESULT_WITH_HEADERS,
    CORS_RESPONSE_HEADERS,
    TEST_DPOP_VALUES,
} from "../test_kit/StringConstants.js";
import { ClientConfiguration } from "../../src/config/ClientConfiguration.js";
import * as Constants from "../../src/utils/Constants.js";
import * as AADServerParamKeys from "../../src/constants/AADServerParamKeys.js";
import { ClientTestUtils } from "./ClientTestUtils.js";
import { TestError } from "../test_kit/TestErrors.js";
import { Authority } from "../../src/authority/Authority.js";
import { AuthorizationCodeClient } from "../../src/client/AuthorizationCodeClient.js";
import { TokenClaims } from "../../src/account/TokenClaims.js";
import { CommonAuthorizationCodeRequest } from "../../src/request/CommonAuthorizationCodeRequest.js";
import * as AuthToken from "../../src/account/AuthToken.js";
import {
    ClientAuthErrorCodes,
    createClientAuthError,
} from "../../src/error/ClientAuthError.js";
import {
    CcsCredentialType,
    ClientConfigurationErrorCodes,
    createClientConfigurationError,
    StubPerformanceClient,
} from "../../src/index.js";
import { ProtocolMode } from "../../src/authority/ProtocolMode.js";
import * as TokenProtocol from "../../src/protocol/Token.js";
import * as AuthorityFactory from "../../src/authority/AuthorityFactory.js";
import { ResponseHandler } from "../../src/response/ResponseHandler.js";

const DEFAULT_OPTIONAL_ID_TOKEN_CLAIMS_WITH_TEST_CLAIMS =
    '{"access_token":{"example_claim":{"values":["example_value"]}},"id_token":{"signin_state":{"essential":false},"login_hint":{"essential":false},"tenant_region_sub_scope":{"essential":false}}}';

describe("AuthorizationCodeClient unit tests", () => {
    let stubPerformanceClient: StubPerformanceClient;
    beforeEach(async () => {
        stubPerformanceClient = new StubPerformanceClient();
    });

    afterEach(() => {
        jest.restoreAllMocks();
    });

    describe("Constructor", () => {
        it("creates a AuthorizationCodeClient that extends BaseClient", async () => {
            jest.spyOn(
                Authority.prototype,
                <any>"getEndpointMetadataFromNetwork"
            ).mockResolvedValue(DEFAULT_OPENID_CONFIG_RESPONSE.body);
            const config: ClientConfiguration =
                await ClientTestUtils.createTestClientConfiguration();
            const client = new AuthorizationCodeClient(
                config,
                stubPerformanceClient
            );
            expect(client).not.toBeNull();
            expect(client instanceof AuthorizationCodeClient).toBe(true);
        });
    });

    describe("Acquire a token", () => {
        let config: ClientConfiguration;
        beforeEach(async () => {
            config = await ClientTestUtils.createTestClientConfiguration();
        });

        it("Throws error if null code request is passed", async () => {
            jest.spyOn(
                Authority.prototype,
                <any>"getEndpointMetadataFromNetwork"
            ).mockResolvedValue(DEFAULT_OPENID_CONFIG_RESPONSE.body);

            const client = new AuthorizationCodeClient(
                config,
                stubPerformanceClient
            );

            await expect(
                // @ts-ignore
                client.acquireToken({ code: null }, null)
            ).rejects.toMatchObject(
                createClientAuthError(
                    ClientAuthErrorCodes.requestCannotBeMade,
                    ""
                )
            );
            // @ts-ignore
            expect(config.storageInterface.getKeys().length).toBe(1);

            expect(
                // @ts-ignore
                config.storageInterface.getAuthorityMetadataKeys().length
            ).toBe(1);
        });

        it("Throws error if code response does not contain authorization code", async () => {
            jest.spyOn(
                Authority.prototype,
                <any>"getEndpointMetadataFromNetwork"
            ).mockResolvedValue(DEFAULT_OPENID_CONFIG_RESPONSE.body);

            if (!config.storageInterface) {
                throw TestError.createTestSetupError(
                    "configuration storageInterface not initialized correctly."
                );
            }
            const client = new AuthorizationCodeClient(
                config,
                stubPerformanceClient
            );

            const codeRequest: CommonAuthorizationCodeRequest = {
                redirectUri: TEST_URIS.TEST_REDIR_URI,
                scopes: ["scope"],
                code: "",
                correlationId: RANDOM_TEST_GUID,
                authenticationScheme: Constants.AuthenticationScheme.BEARER,
                authority: TEST_CONFIG.validAuthority,
            };

            await expect(
                // @ts-ignore
                client.acquireToken(codeRequest, null)
            ).rejects.toMatchObject(
                createClientAuthError(
                    ClientAuthErrorCodes.requestCannotBeMade,
                    ""
                )
            );
            // @ts-ignore
            expect(config.storageInterface.getKeys().length).toBe(1);
            // @ts-ignore
            expect(
                config.storageInterface.getAuthorityMetadataKeys().length
            ).toBe(1);
        });

        it("preventCorsPreflight=true does not add headers other than simpleRequest headers", async () => {
            // For more information about this test see: https://developer.mozilla.org/en-US/docs/Web/HTTP/CORS
            jest.spyOn(
                Authority.prototype,
                <any>"getEndpointMetadataFromNetwork"
            ).mockResolvedValue(DEFAULT_OPENID_CONFIG_RESPONSE.body);
            const executePostToTokenEndpointSpy: jest.SpyInstance = jest
                .spyOn(TokenProtocol, "executePostToTokenEndpoint")
                .mockImplementation(
                    (
                        tokenEndpoint: string,
                        queryString: string,
                        headers: Record<string, string>
                    ) => {
                        const headerNames = Object.keys(headers);
                        headerNames.forEach((name) => {
                            expect(CORS_SIMPLE_REQUEST_HEADERS).toEqual(
                                expect.arrayContaining([name.toLowerCase()])
                            );
                        });

                        return Promise.resolve(AUTHENTICATION_RESULT);
                    }
                );

            if (!config.cryptoInterface || !config.systemOptions) {
                throw TestError.createTestSetupError(
                    "configuration cryptoInterface or systemOptions not initialized correctly."
                );
            }
            config.systemOptions.preventCorsPreflight = true;

            // Set up required objects and mocked return values
            const testState = `eyAiaWQiOiAidGVzdGlkIiwgInRzIjogMTU5Mjg0NjQ4MiB9${Constants.RESOURCE_DELIM}userState`;
            const decodedLibState = '{ "id": "testid", "ts": 1592846482 }';

            jest.spyOn(
                config.cryptoInterface,
                "base64Decode"
            ).mockImplementation((input) => {
                switch (input) {
                    case TEST_POP_VALUES.ENCODED_REQ_CNF:
                        return TEST_POP_VALUES.DECODED_REQ_CNF;
                    case TEST_DATA_CLIENT_INFO.TEST_RAW_CLIENT_INFO:
                        return TEST_DATA_CLIENT_INFO.TEST_DECODED_CLIENT_INFO;
                    case "eyAiaWQiOiAidGVzdGlkIiwgInRzIjogMTU5Mjg0NjQ4MiB9":
                        return decodedLibState;
                    default:
                        return input;
                }
            });

            jest.spyOn(
                config.cryptoInterface,
                "base64Encode"
            ).mockImplementation((input) => {
                switch (input) {
                    case TEST_POP_VALUES.DECODED_REQ_CNF:
                        return TEST_POP_VALUES.ENCODED_REQ_CNF;
                    case "123-test-uid":
                        return "MTIzLXRlc3QtdWlk";
                    case "456-test-utid":
                        return "NDU2LXRlc3QtdXRpZA==";
                    case TEST_DATA_CLIENT_INFO.TEST_RAW_CLIENT_INFO:
                        return TEST_DATA_CLIENT_INFO.TEST_DECODED_CLIENT_INFO;
                    default:
                        return input;
                }
            });

            // Set up stubs
            const idTokenClaims = {
                ver: "2.0",
                iss: `${TEST_URIS.DEFAULT_INSTANCE}9188040d-6c67-4c5b-b112-36a304b66dad/v2.0`,
                sub: "AAAAAAAAAAAAAAAAAAAAAIkzqFVrSaSaFHy782bbtaQ",
                exp: 1536361411,
                name: "Abe Lincoln",
                preferred_username: "AbeLi@microsoft.com",
                oid: "00000000-0000-0000-66f3-3332eca7ea81",
                tid: "3338040d-6c67-4c5b-b112-36a304b66dad",
                nonce: "123523",
            };
            jest.spyOn(AuthToken, "extractTokenClaims").mockReturnValue(
                idTokenClaims
            );
            const client = new AuthorizationCodeClient(
                config,
                stubPerformanceClient
            );
            const authCodeRequest: CommonAuthorizationCodeRequest = {
                authority: Constants.DEFAULT_AUTHORITY,
                scopes: [
                    ...TEST_CONFIG.DEFAULT_GRAPH_SCOPE,
                    ...TEST_CONFIG.DEFAULT_SCOPES,
                ],
                redirectUri: TEST_URIS.TEST_REDIRECT_URI_LOCALHOST,
                code: TEST_TOKENS.AUTHORIZATION_CODE,
                codeVerifier: TEST_CONFIG.TEST_VERIFIER,
                claims: TEST_CONFIG.CLAIMS,
                correlationId: RANDOM_TEST_GUID,
                authenticationScheme: Constants.AuthenticationScheme.BEARER,
                ccsCredential: {
                    credential: idTokenClaims.preferred_username,
                    type: CcsCredentialType.UPN,
                },
            };

            await client.acquireToken(authCodeRequest, 0, {
                code: authCodeRequest.code,
                nonce: idTokenClaims.nonce,
                state: testState,
            });

            expect(executePostToTokenEndpointSpy).toHaveBeenCalled();
        });

        it("preventCorsPreflight=false adds headers to request", async () => {
            // For more information about this test see: https://developer.mozilla.org/en-US/docs/Web/HTTP/CORS
            jest.spyOn(
                Authority.prototype,
                <any>"getEndpointMetadataFromNetwork"
            ).mockResolvedValue(DEFAULT_OPENID_CONFIG_RESPONSE.body);
            const reqHeaders = [
                ...CORS_SIMPLE_REQUEST_HEADERS,
                Constants.HeaderNames.CCS_HEADER.toLowerCase(),
            ];
            const executePostToTokenEndpointSpy: jest.SpyInstance = jest
                .spyOn(TokenProtocol, "executePostToTokenEndpoint")
                .mockImplementation(
                    (
                        tokenEndpoint: string,
                        queryString: string,
                        headers: Record<string, string>
                    ) => {
                        const headerNames = Object.keys(headers);
                        headerNames.forEach((name) => {
                            expect(reqHeaders).toEqual(
                                expect.arrayContaining([name.toLowerCase()])
                            );
                        });

                        return Promise.resolve(AUTHENTICATION_RESULT);
                    }
                );

            if (!config.cryptoInterface || !config.systemOptions) {
                throw TestError.createTestSetupError(
                    "configuration cryptoInterface or systemOptions not initialized correctly."
                );
            }
            config.systemOptions.preventCorsPreflight = false;

            // Set up required objects and mocked return values
            const testState = `eyAiaWQiOiAidGVzdGlkIiwgInRzIjogMTU5Mjg0NjQ4MiB9${Constants.RESOURCE_DELIM}userState`;
            const decodedLibState = '{ "id": "testid", "ts": 1592846482 }';

            jest.spyOn(
                config.cryptoInterface,
                "base64Decode"
            ).mockImplementation((input) => {
                switch (input) {
                    case TEST_POP_VALUES.ENCODED_REQ_CNF:
                        return TEST_POP_VALUES.DECODED_REQ_CNF;
                    case TEST_DATA_CLIENT_INFO.TEST_RAW_CLIENT_INFO:
                        return TEST_DATA_CLIENT_INFO.TEST_DECODED_CLIENT_INFO;
                    case "eyAiaWQiOiAidGVzdGlkIiwgInRzIjogMTU5Mjg0NjQ4MiB9":
                        return decodedLibState;
                    default:
                        return input;
                }
            });

            jest.spyOn(
                config.cryptoInterface,
                "base64Encode"
            ).mockImplementation((input) => {
                switch (input) {
                    case TEST_POP_VALUES.DECODED_REQ_CNF:
                        return TEST_POP_VALUES.ENCODED_REQ_CNF;
                    case "123-test-uid":
                        return "MTIzLXRlc3QtdWlk";
                    case "456-test-utid":
                        return "NDU2LXRlc3QtdXRpZA==";
                    case TEST_DATA_CLIENT_INFO.TEST_RAW_CLIENT_INFO:
                        return TEST_DATA_CLIENT_INFO.TEST_DECODED_CLIENT_INFO;
                    default:
                        return input;
                }
            });

            // Set up stubs
            const idTokenClaims = {
                ver: "2.0",
                iss: `${TEST_URIS.DEFAULT_INSTANCE}9188040d-6c67-4c5b-b112-36a304b66dad/v2.0`,
                sub: "AAAAAAAAAAAAAAAAAAAAAIkzqFVrSaSaFHy782bbtaQ",
                exp: 1536361411,
                name: "Abe Lincoln",
                preferred_username: "AbeLi@microsoft.com",
                oid: "00000000-0000-0000-66f3-3332eca7ea81",
                tid: "3338040d-6c67-4c5b-b112-36a304b66dad",
                nonce: "123523",
            };
            jest.spyOn(AuthToken, "extractTokenClaims").mockReturnValue(
                idTokenClaims
            );
            const client = new AuthorizationCodeClient(
                config,
                stubPerformanceClient
            );
            const authCodeRequest: CommonAuthorizationCodeRequest = {
                authority: Constants.DEFAULT_AUTHORITY,
                scopes: [
                    ...TEST_CONFIG.DEFAULT_GRAPH_SCOPE,
                    ...TEST_CONFIG.DEFAULT_SCOPES,
                ],
                redirectUri: TEST_URIS.TEST_REDIRECT_URI_LOCALHOST,
                code: TEST_TOKENS.AUTHORIZATION_CODE,
                codeVerifier: TEST_CONFIG.TEST_VERIFIER,
                claims: TEST_CONFIG.CLAIMS,
                correlationId: RANDOM_TEST_GUID,
                authenticationScheme: Constants.AuthenticationScheme.BEARER,
                ccsCredential: {
                    credential: idTokenClaims.preferred_username,
                    type: CcsCredentialType.UPN,
                },
            };

            await client.acquireToken(authCodeRequest, 0, {
                code: authCodeRequest.code,
                nonce: idTokenClaims.nonce,
                state: testState,
            });

            expect(executePostToTokenEndpointSpy).toHaveBeenCalled();
        });

        it("sends DPoP proof header and omits POP body params for authorization code requests", async () => {
            jest.spyOn(
                Authority.prototype,
                <any>"getEndpointMetadataFromNetwork"
            ).mockResolvedValue(DEFAULT_OPENID_CONFIG_RESPONSE.body);
            jest.spyOn(AuthToken, "extractTokenClaims").mockReturnValue({
                ver: "2.0",
                iss: `${TEST_URIS.DEFAULT_INSTANCE}9188040d-6c67-4c5b-b112-36a304b66dad/v2.0`,
                sub: "AAAAAAAAAAAAAAAAAAAAAIkzqFVrSaSaFHy782bbtaQ",
                exp: 1536361411,
                name: "Abe Lincoln",
                preferred_username: "AbeLi@microsoft.com",
                oid: "00000000-0000-0000-66f3-3332eca7ea81",
                tid: "3338040d-6c67-4c5b-b112-36a304b66dad",
                nonce: "123523",
            });
            jest.spyOn(
                config.cryptoInterface!,
                "signTokenBindingJwt"
            ).mockResolvedValue(TEST_DPOP_VALUES.DPOP_PROOF);
            const executePostToTokenEndpointSpy = jest
                .spyOn(TokenProtocol, "executePostToTokenEndpoint")
                .mockImplementation(
                    (
                        tokenEndpoint: string,
                        queryString: string,
                        headers: Record<string, string>
                    ) => {
                        expect(headers[Constants.HeaderNames.DPOP]).toBe(
                            TEST_DPOP_VALUES.DPOP_PROOF
                        );
                        const params = new URLSearchParams(queryString);
                        expect(params.has(AADServerParamKeys.REQ_CNF)).toBe(
                            false
                        );
                        expect(params.has(AADServerParamKeys.TOKEN_TYPE)).toBe(
                            false
                        );

                        return Promise.resolve({
                            ...AUTHENTICATION_RESULT_WITH_HEADERS,
                            body: {
                                ...AUTHENTICATION_RESULT_WITH_HEADERS.body,
                                token_type: Constants.AuthenticationScheme.DPOP,
                            },
                        });
                    }
                );
            const client = new AuthorizationCodeClient(
                config,
                stubPerformanceClient
            );
            const authCodeRequest: CommonAuthorizationCodeRequest = {
                authority: Constants.DEFAULT_AUTHORITY,
                scopes: [
                    ...TEST_CONFIG.DEFAULT_GRAPH_SCOPE,
                    ...TEST_CONFIG.DEFAULT_SCOPES,
                ],
                redirectUri: TEST_URIS.TEST_REDIRECT_URI_LOCALHOST,
                code: TEST_TOKENS.AUTHORIZATION_CODE,
                codeVerifier: TEST_CONFIG.TEST_VERIFIER,
                correlationId: RANDOM_TEST_GUID,
                authenticationScheme: Constants.AuthenticationScheme.DPOP,
                dpopJkt: TEST_DPOP_VALUES.ACCESS_TOKEN_JKT,
                resourceRequestMethod: "GET",
                resourceRequestUri: TEST_URIS.TEST_RESOURCE_ENDPT_WITH_PARAMS,
            };

            await client.acquireToken(authCodeRequest, 0, {
                code: authCodeRequest.code,
                nonce: "123523",
            });

            expect(executePostToTokenEndpointSpy).toHaveBeenCalled();
        });

        it("throws before token request when DPoP key id is missing", async () => {
            jest.spyOn(
                Authority.prototype,
                <any>"getEndpointMetadataFromNetwork"
            ).mockResolvedValue(DEFAULT_OPENID_CONFIG_RESPONSE.body);
            const executePostToTokenEndpointSpy = jest.spyOn(
                TokenProtocol,
                "executePostToTokenEndpoint"
            );
            const client = new AuthorizationCodeClient(
                config,
                stubPerformanceClient
            );
            const authCodeRequest: CommonAuthorizationCodeRequest = {
                authority: Constants.DEFAULT_AUTHORITY,
                scopes: [
                    ...TEST_CONFIG.DEFAULT_GRAPH_SCOPE,
                    ...TEST_CONFIG.DEFAULT_SCOPES,
                ],
                redirectUri: TEST_URIS.TEST_REDIRECT_URI_LOCALHOST,
                code: TEST_TOKENS.AUTHORIZATION_CODE,
                codeVerifier: TEST_CONFIG.TEST_VERIFIER,
                correlationId: RANDOM_TEST_GUID,
                authenticationScheme: Constants.AuthenticationScheme.DPOP,
                resourceRequestMethod: "GET",
                resourceRequestUri: TEST_URIS.TEST_RESOURCE_ENDPT_WITH_PARAMS,
            };

            await expect(
                client.acquireToken(authCodeRequest, 0, {
                    code: authCodeRequest.code,
                    nonce: "123523",
                })
            ).rejects.toMatchObject({
                errorCode: ClientAuthErrorCodes.keyIdMissing,
            });
            expect(executePostToTokenEndpointSpy).not.toHaveBeenCalled();
        });

        it("Does not add headers that do not qualify for a simple request", async () => {
            // For more information about this test see: https://developer.mozilla.org/en-US/docs/Web/HTTP/CORS
            jest.spyOn(
                Authority.prototype,
                <any>"getEndpointMetadataFromNetwork"
            ).mockResolvedValue(DEFAULT_OPENID_CONFIG_RESPONSE.body);
            const executePostToTokenEndpointSpy: jest.SpyInstance = jest
                .spyOn(TokenProtocol, "executePostToTokenEndpoint")
                .mockImplementation(
                    (
                        tokenEndpoint: string,
                        queryString: string,
                        headers: Record<string, string>
                    ) => {
                        const headerNames = Object.keys(headers);
                        headerNames.forEach((name) => {
                            expect(CORS_SIMPLE_REQUEST_HEADERS).toEqual(
                                expect.arrayContaining([name.toLowerCase()])
                            );
                        });

                        return Promise.resolve(AUTHENTICATION_RESULT);
                    }
                );

            if (!config.cryptoInterface) {
                throw TestError.createTestSetupError(
                    "configuration cryptoInterface not initialized correctly."
                );
            }

            // Set up required objects and mocked return values
            const testState = `eyAiaWQiOiAidGVzdGlkIiwgInRzIjogMTU5Mjg0NjQ4MiB9${Constants.RESOURCE_DELIM}userState`;
            const decodedLibState = '{ "id": "testid", "ts": 1592846482 }';

            jest.spyOn(
                config.cryptoInterface,
                "base64Decode"
            ).mockImplementation((input) => {
                switch (input) {
                    case TEST_POP_VALUES.ENCODED_REQ_CNF:
                        return TEST_POP_VALUES.DECODED_REQ_CNF;
                    case TEST_DATA_CLIENT_INFO.TEST_RAW_CLIENT_INFO:
                        return TEST_DATA_CLIENT_INFO.TEST_DECODED_CLIENT_INFO;
                    case "eyAiaWQiOiAidGVzdGlkIiwgInRzIjogMTU5Mjg0NjQ4MiB9":
                        return decodedLibState;
                    default:
                        return input;
                }
            });

            jest.spyOn(
                config.cryptoInterface,
                "base64Encode"
            ).mockImplementation((input) => {
                switch (input) {
                    case TEST_POP_VALUES.DECODED_REQ_CNF:
                        return TEST_POP_VALUES.ENCODED_REQ_CNF;
                    case "123-test-uid":
                        return "MTIzLXRlc3QtdWlk";
                    case "456-test-utid":
                        return "NDU2LXRlc3QtdXRpZA==";
                    case TEST_DATA_CLIENT_INFO.TEST_RAW_CLIENT_INFO:
                        return TEST_DATA_CLIENT_INFO.TEST_DECODED_CLIENT_INFO;
                    default:
                        return input;
                }
            });

            // Set up stubs
            const idTokenClaims = {
                ver: "2.0",
                iss: `${TEST_URIS.DEFAULT_INSTANCE}9188040d-6c67-4c5b-b112-36a304b66dad/v2.0`,
                sub: "AAAAAAAAAAAAAAAAAAAAAIkzqFVrSaSaFHy782bbtaQ",
                exp: 1536361411,
                name: "Abe Lincoln",
                preferred_username: "AbeLi@microsoft.com",
                oid: "00000000-0000-0000-66f3-3332eca7ea81",
                tid: "3338040d-6c67-4c5b-b112-36a304b66dad",
                nonce: "123523",
            };
            jest.spyOn(AuthToken, "extractTokenClaims").mockReturnValue(
                idTokenClaims
            );
            const client = new AuthorizationCodeClient(
                config,
                stubPerformanceClient
            );
            const authCodeRequest: CommonAuthorizationCodeRequest = {
                authority: Constants.DEFAULT_AUTHORITY,
                scopes: [
                    ...TEST_CONFIG.DEFAULT_GRAPH_SCOPE,
                    ...TEST_CONFIG.DEFAULT_SCOPES,
                ],
                redirectUri: TEST_URIS.TEST_REDIRECT_URI_LOCALHOST,
                code: TEST_TOKENS.AUTHORIZATION_CODE,
                codeVerifier: TEST_CONFIG.TEST_VERIFIER,
                claims: TEST_CONFIG.CLAIMS,
                correlationId: RANDOM_TEST_GUID,
                authenticationScheme: Constants.AuthenticationScheme.BEARER,
            };

            await client.acquireToken(authCodeRequest, 0, {
                code: authCodeRequest.code,
                nonce: idTokenClaims.nonce,
                state: testState,
            });

            expect(executePostToTokenEndpointSpy).toHaveBeenCalled();
        });

        it("Acquires a token successfully", async () => {
            jest.spyOn(
                Authority.prototype,
                <any>"getEndpointMetadataFromNetwork"
            ).mockResolvedValue(DEFAULT_OPENID_CONFIG_RESPONSE.body);
            jest.spyOn(
                TokenProtocol,
                "executePostToTokenEndpoint"
            ).mockResolvedValue(AUTHENTICATION_RESULT);
            const createTokenRequestBodySpy = jest.spyOn(
                AuthorizationCodeClient.prototype,
                <any>"createTokenRequestBody"
            );
            if (!config.cryptoInterface) {
                throw TestError.createTestSetupError(
                    "configuration cryptoInterface not initialized correctly."
                );
            }

            // Set up required objects and mocked return values
            const testState = `eyAiaWQiOiAidGVzdGlkIiwgInRzIjogMTU5Mjg0NjQ4MiB9${Constants.RESOURCE_DELIM}userState`;
            const decodedLibState = '{ "id": "testid", "ts": 1592846482 }';

            jest.spyOn(
                config.cryptoInterface,
                "base64Decode"
            ).mockImplementation((input) => {
                switch (input) {
                    case TEST_POP_VALUES.ENCODED_REQ_CNF:
                        return TEST_POP_VALUES.DECODED_REQ_CNF;
                    case TEST_DATA_CLIENT_INFO.TEST_RAW_CLIENT_INFO:
                        return TEST_DATA_CLIENT_INFO.TEST_DECODED_CLIENT_INFO;
                    case "eyAiaWQiOiAidGVzdGlkIiwgInRzIjogMTU5Mjg0NjQ4MiB9":
                        return decodedLibState;
                    default:
                        return input;
                }
            });

            jest.spyOn(
                config.cryptoInterface,
                "base64Encode"
            ).mockImplementation((input) => {
                switch (input) {
                    case TEST_POP_VALUES.DECODED_REQ_CNF:
                        return TEST_POP_VALUES.ENCODED_REQ_CNF;
                    case "123-test-uid":
                        return "MTIzLXRlc3QtdWlk";
                    case "456-test-utid":
                        return "NDU2LXRlc3QtdXRpZA==";
                    case TEST_DATA_CLIENT_INFO.TEST_RAW_CLIENT_INFO:
                        return TEST_DATA_CLIENT_INFO.TEST_DECODED_CLIENT_INFO;
                    default:
                        return input;
                }
            });

            // Set up stubs
            const idTokenClaims = {
                ver: "2.0",
                iss: `${TEST_URIS.DEFAULT_INSTANCE}9188040d-6c67-4c5b-b112-36a304b66dad/v2.0`,
                sub: "AAAAAAAAAAAAAAAAAAAAAIkzqFVrSaSaFHy782bbtaQ",
                exp: 1536361411,
                name: "Abe Lincoln",
                preferred_username: "AbeLi@microsoft.com",
                oid: "00000000-0000-0000-66f3-3332eca7ea81",
                tid: "3338040d-6c67-4c5b-b112-36a304b66dad",
                nonce: "123523",
            };
            jest.spyOn(AuthToken, "extractTokenClaims").mockReturnValue(
                idTokenClaims
            );
            const client = new AuthorizationCodeClient(
                config,
                stubPerformanceClient
            );
            const authCodeRequest: CommonAuthorizationCodeRequest = {
                authority: Constants.DEFAULT_AUTHORITY,
                scopes: [
                    ...TEST_CONFIG.DEFAULT_GRAPH_SCOPE,
                    ...TEST_CONFIG.DEFAULT_SCOPES,
                ],
                redirectUri: TEST_URIS.TEST_REDIRECT_URI_LOCALHOST,
                code: TEST_TOKENS.AUTHORIZATION_CODE,
                codeVerifier: TEST_CONFIG.TEST_VERIFIER,
                claims: TEST_CONFIG.CLAIMS,
                correlationId: RANDOM_TEST_GUID,
                authenticationScheme: Constants.AuthenticationScheme.BEARER,
            };

            const authenticationResult = await client.acquireToken(
                authCodeRequest,
                0,
                {
                    code: authCodeRequest.code,
                    nonce: idTokenClaims.nonce,
                    state: testState,
                }
            );
            if (!authenticationResult.expiresOn) {
                throw TestError.createTestSetupError(
                    "mockedAccountInfo does not have a value"
                );
            }

            expect(authenticationResult.accessToken).toEqual(
                AUTHENTICATION_RESULT.body.access_token
            );
            // @ts-ignore
            expect(
                Date.now() + AUTHENTICATION_RESULT.body.expires_in * 1000 >=
                    authenticationResult.expiresOn.getMilliseconds()
            ).toBe(true);
            expect(createTokenRequestBodySpy).toHaveBeenCalledWith(
                authCodeRequest
            );

            const returnVal = (await createTokenRequestBodySpy.mock.results[0]
                .value) as string;
            expect(
                returnVal.includes(
                    `${AADServerParamKeys.SCOPE}=${TEST_CONFIG.DEFAULT_GRAPH_SCOPE}%20${Constants.OPENID_SCOPE}%20${Constants.PROFILE_SCOPE}%20${Constants.OFFLINE_ACCESS_SCOPE}`
                )
            ).toBe(true);
            expect(
                returnVal.includes(
                    `${AADServerParamKeys.CLIENT_ID}=${TEST_CONFIG.MSAL_CLIENT_ID}`
                )
            ).toBe(true);
            expect(
                returnVal.includes(
                    `${AADServerParamKeys.REDIRECT_URI}=${encodeURIComponent(
                        TEST_URIS.TEST_REDIRECT_URI_LOCALHOST
                    )}`
                )
            ).toBe(true);
            expect(
                returnVal.includes(
                    `${AADServerParamKeys.CODE}=${TEST_TOKENS.AUTHORIZATION_CODE}`
                )
            ).toBe(true);
            expect(
                returnVal.includes(
                    `${AADServerParamKeys.GRANT_TYPE}=${Constants.CODE_GRANT_TYPE}`
                )
            ).toBe(true);
            expect(
                returnVal.includes(
                    `${AADServerParamKeys.CODE_VERIFIER}=${TEST_CONFIG.TEST_VERIFIER}`
                )
            ).toBe(true);
            expect(
                returnVal.includes(
                    `${AADServerParamKeys.CLIENT_SECRET}=${TEST_CONFIG.MSAL_CLIENT_SECRET}`
                )
            ).toBe(true);
            expect(
                returnVal.includes(
                    `${AADServerParamKeys.X_CLIENT_SKU}=${Constants.SKU}`
                )
            ).toBe(true);
            expect(
                returnVal.includes(
                    `${AADServerParamKeys.X_CLIENT_VER}=${TEST_CONFIG.TEST_VERSION}`
                )
            ).toBe(true);
            expect(
                returnVal.includes(
                    `${AADServerParamKeys.X_CLIENT_OS}=${TEST_CONFIG.TEST_OS}`
                )
            ).toBe(true);
            expect(
                returnVal.includes(
                    `${AADServerParamKeys.X_CLIENT_CPU}=${TEST_CONFIG.TEST_CPU}`
                )
            ).toBe(true);
            expect(
                returnVal.includes(
                    `${
                        AADServerParamKeys.X_MS_LIB_CAPABILITY
                    }=${encodeURIComponent(
                        Constants.X_MS_LIB_CAPABILITY_VALUE
                    )}`
                )
            ).toBe(true);
        });

        it("Adds correlationId to the /token query string", (done) => {
            jest.spyOn(
                Authority.prototype,
                <any>"getEndpointMetadataFromNetwork"
            ).mockResolvedValue(DEFAULT_OPENID_CONFIG_RESPONSE.body);
            jest.spyOn(
                TokenProtocol,
                "executePostToTokenEndpoint"
                // @ts-expect-error
            ).mockImplementation((url: string) => {
                try {
                    expect(url).toContain(
                        `client-request-id=${RANDOM_TEST_GUID}`
                    );
                    done();
                } catch (error) {
                    done(error);
                }
            });

            const client = new AuthorizationCodeClient(
                config,
                stubPerformanceClient
            );
            const authorizationCodeRequest: CommonAuthorizationCodeRequest = {
                authority: Constants.DEFAULT_AUTHORITY,
                scopes: [
                    ...TEST_CONFIG.DEFAULT_GRAPH_SCOPE,
                    ...TEST_CONFIG.DEFAULT_SCOPES,
                ],
                redirectUri: TEST_URIS.TEST_REDIRECT_URI_LOCALHOST,
                code: TEST_TOKENS.AUTHORIZATION_CODE,
                codeVerifier: TEST_CONFIG.TEST_VERIFIER,
                claims: TEST_CONFIG.CLAIMS,
                correlationId: RANDOM_TEST_GUID,
                authenticationScheme: Constants.AuthenticationScheme.BEARER,
            };

            client.acquireToken(authorizationCodeRequest, 0).catch((error) => {
                // Catch errors thrown after the function call this test is testing
            });
        });

        it("Adds extraQueryParameters to the /token request", (done) => {
            jest.spyOn(
                Authority.prototype,
                <any>"getEndpointMetadataFromNetwork"
            ).mockResolvedValue(DEFAULT_OPENID_CONFIG_RESPONSE.body);
            jest.spyOn(
                TokenProtocol,
                "executePostToTokenEndpoint"
                // @ts-expect-error
            ).mockImplementation((url: string) => {
                try {
                    expect(
                        url.includes(
                            "/token?testParam1=testValue1&testParam3=testValue3"
                        )
                    ).toBeTruthy();
                    expect(!url.includes("/token?testParam2=")).toBeTruthy();
                    done();
                } catch (error) {
                    done(error);
                }
            });

            const client = new AuthorizationCodeClient(
                config,
                stubPerformanceClient
            );
            const authorizationCodeRequest: CommonAuthorizationCodeRequest = {
                authority: Constants.DEFAULT_AUTHORITY,
                scopes: [
                    ...TEST_CONFIG.DEFAULT_GRAPH_SCOPE,
                    ...TEST_CONFIG.DEFAULT_SCOPES,
                ],
                redirectUri: TEST_URIS.TEST_REDIRECT_URI_LOCALHOST,
                code: TEST_TOKENS.AUTHORIZATION_CODE,
                codeVerifier: TEST_CONFIG.TEST_VERIFIER,
                claims: TEST_CONFIG.CLAIMS,
                correlationId: RANDOM_TEST_GUID,
                authenticationScheme: Constants.AuthenticationScheme.BEARER,
                extraQueryParameters: {
                    testParam1: "testValue1",
                    testParam2: "",
                    testParam3: "testValue3",
                },
            };

            client.acquireToken(authorizationCodeRequest, 0).catch((error) => {
                // Catch errors thrown after the function call this test is testing
            });
        });

        it("Adds extraParameters to the /token request", (done) => {
            jest.spyOn(
                Authority.prototype,
                <any>"getEndpointMetadataFromNetwork"
            ).mockResolvedValue(DEFAULT_OPENID_CONFIG_RESPONSE.body);
            jest.spyOn(
                TokenProtocol,
                "executePostToTokenEndpoint"
                // @ts-expect-error
            ).mockImplementation((url: string, body: string) => {
                expect(body).toContain("extra_body_parameter=true");
                done();
            });

            if (!config.cryptoInterface || !config.systemOptions) {
                throw TestError.createTestSetupError(
                    "configuration cryptoInterface or systemOptions not initialized correctly."
                );
            }
            const client = new AuthorizationCodeClient(
                config,
                stubPerformanceClient
            );

            const authCodeRequest: CommonAuthorizationCodeRequest = {
                authority: Constants.DEFAULT_AUTHORITY,
                scopes: [
                    ...TEST_CONFIG.DEFAULT_GRAPH_SCOPE,
                    ...TEST_CONFIG.DEFAULT_SCOPES,
                ],
                redirectUri: TEST_URIS.TEST_REDIRECT_URI_LOCALHOST,
                code: TEST_TOKENS.AUTHORIZATION_CODE,
                codeVerifier: TEST_CONFIG.TEST_VERIFIER,
                claims: TEST_CONFIG.CLAIMS,
                correlationId: RANDOM_TEST_GUID,
                authenticationScheme: Constants.AuthenticationScheme.BEARER,
                extraParameters: {
                    extra_body_parameter: "true",
                },
            };

            client.acquireToken(authCodeRequest, 0).catch((error) => {
                // Catch errors thrown after the function call this test is testing
            });
        });

        it("Adds sorted attribute_tokens to the /token request body", (done) => {
            jest.spyOn(
                Authority.prototype,
                <any>"getEndpointMetadataFromNetwork"
            ).mockResolvedValue(DEFAULT_OPENID_CONFIG_RESPONSE.body);
            jest.spyOn(
                TokenProtocol,
                "executePostToTokenEndpoint"
                // @ts-expect-error
            ).mockImplementation((url: string, body: string) => {
                try {
                    expect(body).toContain(
                        "attribute_tokens=alpha%20mike%20zeta"
                    );
                    done();
                } catch (error) {
                    done(error);
                }
            });

            const client = new AuthorizationCodeClient(
                config,
                stubPerformanceClient
            );
            const authorizationCodeRequest: CommonAuthorizationCodeRequest = {
                authority: Constants.DEFAULT_AUTHORITY,
                scopes: [
                    ...TEST_CONFIG.DEFAULT_GRAPH_SCOPE,
                    ...TEST_CONFIG.DEFAULT_SCOPES,
                ],
                redirectUri: TEST_URIS.TEST_REDIRECT_URI_LOCALHOST,
                code: TEST_TOKENS.AUTHORIZATION_CODE,
                codeVerifier: TEST_CONFIG.TEST_VERIFIER,
                claims: TEST_CONFIG.CLAIMS,
                correlationId: RANDOM_TEST_GUID,
                authenticationScheme: Constants.AuthenticationScheme.BEARER,
                attributeTokens: ["zeta", "alpha", "mike"],
            };

            client.acquireToken(authorizationCodeRequest, 0).catch((error) => {
                // Catch errors thrown after the function call this test is testing
            });
        });

        it("passes attribute token cache components to ResponseHandler during auth code redemption", async () => {
            jest.spyOn(
                Authority.prototype,
                <any>"getEndpointMetadataFromNetwork"
            ).mockResolvedValue(DEFAULT_OPENID_CONFIG_RESPONSE.body);
            jest.spyOn(
                TokenProtocol,
                "executePostToTokenEndpoint"
            ).mockResolvedValue(AUTHENTICATION_RESULT as any);

            const validateTokenResponseSpy = jest
                .spyOn(ResponseHandler.prototype, "validateTokenResponse")
                .mockImplementation(() => undefined);
            const handleServerTokenResponseSpy = jest
                .spyOn(ResponseHandler.prototype, "handleServerTokenResponse")
                .mockResolvedValue(AUTHENTICATION_RESULT as any);

            const client = new AuthorizationCodeClient(
                config,
                stubPerformanceClient
            );
            const authorizationCodeRequest: CommonAuthorizationCodeRequest = {
                authority: Constants.DEFAULT_AUTHORITY,
                scopes: [
                    ...TEST_CONFIG.DEFAULT_GRAPH_SCOPE,
                    ...TEST_CONFIG.DEFAULT_SCOPES,
                ],
                redirectUri: TEST_URIS.TEST_REDIRECT_URI_LOCALHOST,
                code: TEST_TOKENS.AUTHORIZATION_CODE,
                codeVerifier: TEST_CONFIG.TEST_VERIFIER,
                claims: TEST_CONFIG.CLAIMS,
                correlationId: RANDOM_TEST_GUID,
                authenticationScheme: Constants.AuthenticationScheme.BEARER,
                attributeTokens: ["zeta", "alpha", "mike"],
            };

            await client.acquireToken(authorizationCodeRequest, 0, {
                code: authorizationCodeRequest.code,
                state: "test-state",
            });

            expect(validateTokenResponseSpy).toHaveBeenCalled();
            expect(handleServerTokenResponseSpy).toHaveBeenCalledWith(
                AUTHENTICATION_RESULT.body,
                expect.anything(),
                expect.any(Number),
                authorizationCodeRequest,
                0,
                expect.objectContaining({ state: "test-state" }),
                undefined,
                undefined,
                undefined,
                undefined
            );
        });

        it("emits hasAttributeTokens telemetry during auth code redemption", async () => {
            jest.spyOn(
                Authority.prototype,
                <any>"getEndpointMetadataFromNetwork"
            ).mockResolvedValue(DEFAULT_OPENID_CONFIG_RESPONSE.body);
            jest.spyOn(
                TokenProtocol,
                "executePostToTokenEndpoint"
            ).mockResolvedValue(AUTHENTICATION_RESULT as any);
            jest.spyOn(
                ResponseHandler.prototype,
                "validateTokenResponse"
            ).mockImplementation(() => undefined);
            jest.spyOn(
                ResponseHandler.prototype,
                "handleServerTokenResponse"
            ).mockResolvedValue(AUTHENTICATION_RESULT as any);

            const addFieldsSpy = jest.spyOn(stubPerformanceClient, "addFields");

            const client = new AuthorizationCodeClient(
                config,
                stubPerformanceClient
            );
            const authorizationCodeRequest: CommonAuthorizationCodeRequest = {
                authority: Constants.DEFAULT_AUTHORITY,
                scopes: [
                    ...TEST_CONFIG.DEFAULT_GRAPH_SCOPE,
                    ...TEST_CONFIG.DEFAULT_SCOPES,
                ],
                redirectUri: TEST_URIS.TEST_REDIRECT_URI_LOCALHOST,
                code: TEST_TOKENS.AUTHORIZATION_CODE,
                codeVerifier: TEST_CONFIG.TEST_VERIFIER,
                claims: TEST_CONFIG.CLAIMS,
                correlationId: RANDOM_TEST_GUID,
                authenticationScheme: Constants.AuthenticationScheme.BEARER,
                attributeTokens: ["zeta", "alpha"],
            };

            await client.acquireToken(authorizationCodeRequest, 0, {
                code: authorizationCodeRequest.code,
                state: "test-state",
            });

            const hasAttributeTokensCalls = (
                addFieldsSpy.mock.calls as any[]
            ).filter(
                (args: any[]) =>
                    typeof args[0]?.hasAttributeTokens !== "undefined"
            );
            expect(hasAttributeTokensCalls.length).toBeGreaterThanOrEqual(1);
            expect(hasAttributeTokensCalls[0][0]).toMatchObject({
                hasAttributeTokens: true,
            });
        });

        it("Adds both extraQueryParameters and extraParameters to the /token request", (done) => {
            jest.spyOn(
                Authority.prototype,
                <any>"getEndpointMetadataFromNetwork"
            ).mockResolvedValue(DEFAULT_OPENID_CONFIG_RESPONSE.body);
            jest.spyOn(
                TokenProtocol,
                "executePostToTokenEndpoint"
                // @ts-expect-error
            ).mockImplementation((url: string, body: string) => {
                try {
                    // Verify extraQueryParameters are in the URL
                    expect(
                        url.includes(
                            "/token?queryParam1=queryValue1&queryParam2=queryValue2"
                        )
                    ).toBeTruthy();
                    // Verify extraParameters are in the body
                    expect(body).toContain("bodyParam1=bodyValue1");
                    expect(body).toContain("bodyParam2=bodyValue2");
                    done();
                } catch (error) {
                    done(error);
                }
            });

            if (!config.cryptoInterface || !config.systemOptions) {
                throw TestError.createTestSetupError(
                    "configuration cryptoInterface or systemOptions not initialized correctly."
                );
            }
            const client = new AuthorizationCodeClient(
                config,
                stubPerformanceClient
            );

            const authCodeRequest: CommonAuthorizationCodeRequest = {
                authority: Constants.DEFAULT_AUTHORITY,
                scopes: [
                    ...TEST_CONFIG.DEFAULT_GRAPH_SCOPE,
                    ...TEST_CONFIG.DEFAULT_SCOPES,
                ],
                redirectUri: TEST_URIS.TEST_REDIRECT_URI_LOCALHOST,
                code: TEST_TOKENS.AUTHORIZATION_CODE,
                codeVerifier: TEST_CONFIG.TEST_VERIFIER,
                claims: TEST_CONFIG.CLAIMS,
                correlationId: RANDOM_TEST_GUID,
                authenticationScheme: Constants.AuthenticationScheme.BEARER,
                extraQueryParameters: {
                    queryParam1: "queryValue1",
                    queryParam2: "queryValue2",
                },
                extraParameters: {
                    bodyParam1: "bodyValue1",
                    bodyParam2: "bodyValue2",
                },
            };

            client.acquireToken(authCodeRequest, 0).catch((error) => {
                // Catch errors thrown after the function call this test is testing
            });
        });

        it("Does not overwrite extraQueryParameters with extraParameters in /token request when they have the same parameter name", (done) => {
            jest.spyOn(
                Authority.prototype,
                <any>"getEndpointMetadataFromNetwork"
            ).mockResolvedValue(DEFAULT_OPENID_CONFIG_RESPONSE.body);
            jest.spyOn(
                TokenProtocol,
                "executePostToTokenEndpoint"
                // @ts-expect-error
            ).mockImplementation((url: string, body: string) => {
                try {
                    // Verify extraQueryParameters value is in the URL (not overwritten)
                    expect(url.includes("sharedParam=queryValue")).toBeTruthy();
                    expect(!url.includes("sharedParam=bodyValue")).toBeTruthy();
                    // Verify extraParameters value is in the body
                    expect(body).toContain("sharedParam=bodyValue");
                    // Verify the body doesn't contain the query value
                    expect(
                        !body.includes("sharedParam=queryValue")
                    ).toBeTruthy();
                    done();
                } catch (error) {
                    done(error);
                }
            });

            if (!config.cryptoInterface || !config.systemOptions) {
                throw TestError.createTestSetupError(
                    "configuration cryptoInterface or systemOptions not initialized correctly."
                );
            }
            const client = new AuthorizationCodeClient(
                config,
                stubPerformanceClient
            );

            const authCodeRequest: CommonAuthorizationCodeRequest = {
                authority: Constants.DEFAULT_AUTHORITY,
                scopes: [
                    ...TEST_CONFIG.DEFAULT_GRAPH_SCOPE,
                    ...TEST_CONFIG.DEFAULT_SCOPES,
                ],
                redirectUri: TEST_URIS.TEST_REDIRECT_URI_LOCALHOST,
                code: TEST_TOKENS.AUTHORIZATION_CODE,
                codeVerifier: TEST_CONFIG.TEST_VERIFIER,
                claims: TEST_CONFIG.CLAIMS,
                correlationId: RANDOM_TEST_GUID,
                authenticationScheme: Constants.AuthenticationScheme.BEARER,
                extraQueryParameters: {
                    sharedParam: "queryValue",
                    uniqueQueryParam: "uniqueQueryValue",
                },
                extraParameters: {
                    sharedParam: "bodyValue",
                    uniqueBodyParam: "uniqueBodyValue",
                },
            };

            client.acquireToken(authCodeRequest, 0).catch((error) => {
                // Catch errors thrown after the function call this test is testing
            });
        });

        it("Adds return_spa_code=1 to body when enableSpaAuthCode is set", (done) => {
            jest.spyOn(
                Authority.prototype,
                <any>"getEndpointMetadataFromNetwork"
            ).mockResolvedValue(DEFAULT_OPENID_CONFIG_RESPONSE.body);
            jest.spyOn(
                TokenProtocol,
                "executePostToTokenEndpoint"
                // @ts-expect-error
            ).mockImplementation((url: string, body: string) => {
                expect(body).toContain("return_spa_code=1");
                done();
            });

            if (!config.cryptoInterface || !config.systemOptions) {
                throw TestError.createTestSetupError(
                    "configuration cryptoInterface or systemOptions not initialized correctly."
                );
            }
            const client = new AuthorizationCodeClient(
                config,
                stubPerformanceClient
            );

            const authCodeRequest: CommonAuthorizationCodeRequest = {
                authority: Constants.DEFAULT_AUTHORITY,
                scopes: [
                    ...TEST_CONFIG.DEFAULT_GRAPH_SCOPE,
                    ...TEST_CONFIG.DEFAULT_SCOPES,
                ],
                redirectUri: TEST_URIS.TEST_REDIRECT_URI_LOCALHOST,
                code: TEST_TOKENS.AUTHORIZATION_CODE,
                codeVerifier: TEST_CONFIG.TEST_VERIFIER,
                claims: TEST_CONFIG.CLAIMS,
                correlationId: RANDOM_TEST_GUID,
                authenticationScheme: Constants.AuthenticationScheme.BEARER,
                enableSpaAuthorizationCode: true,
            };

            client.acquireToken(authCodeRequest, 0).catch((error) => {
                // Catch errors thrown after the function call this test is testing
            });
        });

        it("Doesnt add redirect_uri when hybridSpa flag is set", (done) => {
            class TestAuthorizationCodeClient extends AuthorizationCodeClient {
                constructor(config: ClientConfiguration) {
                    super(config, stubPerformanceClient);
                    this.includeRedirectUri = false;
                }
            }
            jest.spyOn(
                Authority.prototype,
                <any>"getEndpointMetadataFromNetwork"
            ).mockResolvedValue(DEFAULT_OPENID_CONFIG_RESPONSE.body);
            jest.spyOn(
                TokenProtocol,
                "executePostToTokenEndpoint"
                // @ts-expect-error
            ).mockImplementation((url: string, body: string) => {
                expect(body).not.toContain("redirect_uri=");
                done();
            });

            if (!config.cryptoInterface || !config.systemOptions) {
                throw TestError.createTestSetupError(
                    "configuration cryptoInterface or systemOptions not initialized correctly."
                );
            }
            const client = new TestAuthorizationCodeClient(config);

            const authCodeRequest: CommonAuthorizationCodeRequest = {
                authority: Constants.DEFAULT_AUTHORITY,
                scopes: [
                    ...TEST_CONFIG.DEFAULT_GRAPH_SCOPE,
                    ...TEST_CONFIG.DEFAULT_SCOPES,
                ],
                redirectUri: TEST_URIS.TEST_REDIRECT_URI_LOCALHOST,
                code: TEST_TOKENS.AUTHORIZATION_CODE,
                codeVerifier: TEST_CONFIG.TEST_VERIFIER,
                claims: TEST_CONFIG.CLAIMS,
                correlationId: RANDOM_TEST_GUID,
                authenticationScheme: Constants.AuthenticationScheme.BEARER,
                extraParameters: {
                    extra_body_parameter: "true",
                },
            };

            client.acquireToken(authCodeRequest, 0).catch((error) => {
                // Catch errors thrown after the function call this test is testing
            });
        });

        it("Sends the required parameters when a pop token is requested", async () => {
            jest.spyOn(
                Authority.prototype,
                <any>"getEndpointMetadataFromNetwork"
            ).mockResolvedValue(DEFAULT_OPENID_CONFIG_RESPONSE.body);
            jest.spyOn(
                TokenProtocol,
                "executePostToTokenEndpoint"
            ).mockResolvedValue(POP_AUTHENTICATION_RESULT);
            const createTokenRequestBodySpy = jest.spyOn(
                AuthorizationCodeClient.prototype,
                <any>"createTokenRequestBody"
            );
            if (!config.cryptoInterface) {
                throw TestError.createTestSetupError(
                    "configuration cryptoInterface not initialized correctly."
                );
            }

            // Set up required objects and mocked return values
            const testState = `eyAiaWQiOiAidGVzdGlkIiwgInRzIjogMTU5Mjg0NjQ4MiB9${Constants.RESOURCE_DELIM}userState`;
            const decodedLibState = '{ "id": "testid", "ts": 1592846482 }';

            jest.spyOn(
                config.cryptoInterface,
                "base64Decode"
            ).mockImplementation((input) => {
                switch (input) {
                    case TEST_POP_VALUES.ENCODED_REQ_CNF:
                        return TEST_POP_VALUES.DECODED_REQ_CNF;
                    case TEST_DATA_CLIENT_INFO.TEST_RAW_CLIENT_INFO:
                        return TEST_DATA_CLIENT_INFO.TEST_DECODED_CLIENT_INFO;
                    case "eyAiaWQiOiAidGVzdGlkIiwgInRzIjogMTU5Mjg0NjQ4MiB9":
                        return decodedLibState;
                    default:
                        return input;
                }
            });

            jest.spyOn(
                config.cryptoInterface,
                "base64Encode"
            ).mockImplementation((input) => {
                switch (input) {
                    case TEST_POP_VALUES.DECODED_REQ_CNF:
                        return TEST_POP_VALUES.ENCODED_REQ_CNF;
                    case "123-test-uid":
                        return "MTIzLXRlc3QtdWlk";
                    case "456-test-utid":
                        return "NDU2LXRlc3QtdXRpZA==";
                    case TEST_DATA_CLIENT_INFO.TEST_RAW_CLIENT_INFO:
                        return TEST_DATA_CLIENT_INFO.TEST_DECODED_CLIENT_INFO;
                    default:
                        return input;
                }
            });

            const signedJwt =
                "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyLCJjbmYiOnsia2lkIjoiTnpiTHNYaDh1RENjZC02TU53WEY0V183bm9XWEZaQWZIa3hac1JHQzlYcyJ9fQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c";

            jest.spyOn(
                config.cryptoInterface,
                "signTokenBindingJwt"
            ).mockImplementation(async (header, payload, kid) => {
                expect((payload as { at?: string }).at).toBe(
                    POP_AUTHENTICATION_RESULT.body.access_token
                );
                expect(kid).toBe(TEST_POP_VALUES.KID);
                return signedJwt;
            });
            // Set up stubs
            const idTokenClaims = {
                ver: "2.0",
                iss: `${TEST_URIS.DEFAULT_INSTANCE}9188040d-6c67-4c5b-b112-36a304b66dad/v2.0`,
                sub: "AAAAAAAAAAAAAAAAAAAAAIkzqFVrSaSaFHy782bbtaQ",
                exp: 1536361411,
                name: "Abe Lincoln",
                preferred_username: "AbeLi@microsoft.com",
                oid: "00000000-0000-0000-66f3-3332eca7ea81",
                tid: "3338040d-6c67-4c5b-b112-36a304b66dad",
                nonce: "123523",
            };
            jest.spyOn(AuthToken, "extractTokenClaims").mockImplementation(
                (
                    encodedToken: string,
                    base64Decode: (val: string) => string
                ): TokenClaims => {
                    switch (encodedToken) {
                        case POP_AUTHENTICATION_RESULT.body.id_token:
                            return idTokenClaims as TokenClaims;
                        case POP_AUTHENTICATION_RESULT.body.access_token:
                            return {
                                cnf: {
                                    kid: TEST_POP_VALUES.KID,
                                },
                            };
                        default:
                            return {};
                    }
                }
            );
            const client = new AuthorizationCodeClient(
                config,
                stubPerformanceClient
            );
            const authCodeRequest: CommonAuthorizationCodeRequest = {
                authenticationScheme: Constants.AuthenticationScheme.POP,
                authority: Constants.DEFAULT_AUTHORITY,
                scopes: [
                    ...TEST_CONFIG.DEFAULT_GRAPH_SCOPE,
                    ...TEST_CONFIG.DEFAULT_SCOPES,
                ],
                redirectUri: TEST_URIS.TEST_REDIRECT_URI_LOCALHOST,
                code: TEST_TOKENS.AUTHORIZATION_CODE,
                codeVerifier: TEST_CONFIG.TEST_VERIFIER,
                resourceRequestMethod: "POST",
                resourceRequestUri: TEST_URIS.TEST_RESOURCE_ENDPT_WITH_PARAMS,
                claims: TEST_CONFIG.CLAIMS,
                correlationId: RANDOM_TEST_GUID,
            };

            const authenticationResult = await client.acquireToken(
                authCodeRequest,
                0,
                {
                    code: authCodeRequest.code,
                    nonce: idTokenClaims.nonce,
                    state: testState,
                }
            );

            expect(authenticationResult.accessToken).toBe(signedJwt);

            expect(
                Date.now() + POP_AUTHENTICATION_RESULT.body.expires_in * 1000 >=
                    // @ts-ignore
                    authenticationResult.expiresOn.getMilliseconds()
            ).toBe(true);
            expect(createTokenRequestBodySpy).toHaveBeenCalledWith(
                authCodeRequest
            );
            const returnVal = (await createTokenRequestBodySpy.mock.results[0]
                .value) as string;
            expect(
                returnVal.includes(
                    `${AADServerParamKeys.SCOPE}=${TEST_CONFIG.DEFAULT_GRAPH_SCOPE}%20${Constants.OPENID_SCOPE}%20${Constants.PROFILE_SCOPE}%20${Constants.OFFLINE_ACCESS_SCOPE}`
                )
            ).toBe(true);
            expect(
                returnVal.includes(
                    `${AADServerParamKeys.CLIENT_ID}=${TEST_CONFIG.MSAL_CLIENT_ID}`
                )
            ).toBe(true);
            expect(
                returnVal.includes(
                    `${AADServerParamKeys.REDIRECT_URI}=${encodeURIComponent(
                        TEST_URIS.TEST_REDIRECT_URI_LOCALHOST
                    )}`
                )
            ).toBe(true);
            expect(
                returnVal.includes(
                    `${AADServerParamKeys.CODE}=${TEST_TOKENS.AUTHORIZATION_CODE}`
                )
            ).toBe(true);
            expect(
                returnVal.includes(
                    `${AADServerParamKeys.GRANT_TYPE}=${Constants.CODE_GRANT_TYPE}`
                )
            ).toBe(true);
            expect(
                returnVal.includes(
                    `${AADServerParamKeys.CODE_VERIFIER}=${TEST_CONFIG.TEST_VERIFIER}`
                )
            ).toBe(true);
            expect(
                returnVal.includes(
                    `${AADServerParamKeys.CLIENT_SECRET}=${TEST_CONFIG.MSAL_CLIENT_SECRET}`
                )
            ).toBe(true);
            expect(
                returnVal.includes(
                    `${AADServerParamKeys.TOKEN_TYPE}=${Constants.AuthenticationScheme.POP}`
                )
            ).toBe(true);
            expect(
                returnVal.includes(
                    `${AADServerParamKeys.REQ_CNF}=${TEST_POP_VALUES.ENCODED_REQ_CNF}`
                )
            ).toBe(true);
            expect(
                returnVal.includes(
                    `${AADServerParamKeys.CLAIMS}=${encodeURIComponent(
                        DEFAULT_OPTIONAL_ID_TOKEN_CLAIMS_WITH_TEST_CLAIMS
                    )}`
                )
            ).toBe(true);
        });

        it("Sends the required parameters when a SSH certificate is requested", async () => {
            jest.spyOn(
                Authority.prototype,
                <any>"getEndpointMetadataFromNetwork"
            ).mockResolvedValue(DEFAULT_OPENID_CONFIG_RESPONSE.body);
            jest.spyOn(
                TokenProtocol,
                "executePostToTokenEndpoint"
            ).mockResolvedValue(POP_AUTHENTICATION_RESULT);
            const createTokenRequestBodySpy = jest.spyOn(
                AuthorizationCodeClient.prototype,
                <any>"createTokenRequestBody"
            );
            if (!config.cryptoInterface) {
                throw TestError.createTestSetupError(
                    "configuration cryptoInterface not initialized correctly."
                );
            }

            // Set up required objects and mocked return values
            const testState = `eyAiaWQiOiAidGVzdGlkIiwgInRzIjogMTU5Mjg0NjQ4MiB9${Constants.RESOURCE_DELIM}userState`;
            const decodedLibState = '{ "id": "testid", "ts": 1592846482 }';

            config.cryptoInterface.base64Decode = (input: string): string => {
                switch (input) {
                    case TEST_POP_VALUES.ENCODED_REQ_CNF:
                        return TEST_POP_VALUES.DECODED_REQ_CNF;
                    case TEST_DATA_CLIENT_INFO.TEST_RAW_CLIENT_INFO:
                        return TEST_DATA_CLIENT_INFO.TEST_DECODED_CLIENT_INFO;
                    case "eyAiaWQiOiAidGVzdGlkIiwgInRzIjogMTU5Mjg0NjQ4MiB9":
                        return decodedLibState;
                    default:
                        return input;
                }
            };

            // @ts-ignore
            config.cryptoInterface.base64Encode = (input: string): string => {
                switch (input) {
                    case TEST_POP_VALUES.DECODED_REQ_CNF:
                        return TEST_POP_VALUES.ENCODED_REQ_CNF;
                    case "123-test-uid":
                        return "MTIzLXRlc3QtdWlk";
                    case "456-test-utid":
                        return "NDU2LXRlc3QtdXRpZA==";
                    case TEST_DATA_CLIENT_INFO.TEST_RAW_CLIENT_INFO:
                        return TEST_DATA_CLIENT_INFO.TEST_DECODED_CLIENT_INFO;
                    default:
                        return input;
                }
            };
            const signedJwt =
                "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyLCJjbmYiOnsia2lkIjoiTnpiTHNYaDh1RENjZC02TU53WEY0V183bm9XWEZaQWZIa3hac1JHQzlYcyJ9fQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c";

            jest.spyOn(
                config.cryptoInterface,
                "signTokenBindingJwt"
            ).mockImplementation(async (header, payload, kid) => {
                expect((payload as { at?: string }).at).toBe(
                    POP_AUTHENTICATION_RESULT.body.access_token
                );
                expect(kid).toBe(TEST_POP_VALUES.KID);
                return signedJwt;
            });
            // Set up stubs
            const idTokenClaims = {
                ver: "2.0",
                iss: `${TEST_URIS.DEFAULT_INSTANCE}9188040d-6c67-4c5b-b112-36a304b66dad/v2.0`,
                sub: "AAAAAAAAAAAAAAAAAAAAAIkzqFVrSaSaFHy782bbtaQ",
                exp: 1536361411,
                name: "Abe Lincoln",
                preferred_username: "AbeLi@microsoft.com",
                oid: "00000000-0000-0000-66f3-3332eca7ea81",
                tid: "3338040d-6c67-4c5b-b112-36a304b66dad",
                nonce: "123523",
            };
            jest.spyOn(AuthToken, "extractTokenClaims").mockImplementation(
                (
                    encodedToken: string,
                    base64Decode: (val: string) => string
                ): TokenClaims => {
                    switch (encodedToken) {
                        case POP_AUTHENTICATION_RESULT.body.id_token:
                            return idTokenClaims as TokenClaims;
                        case POP_AUTHENTICATION_RESULT.body.access_token:
                            return {
                                cnf: {
                                    kid: TEST_POP_VALUES.KID,
                                },
                            };
                        default:
                            return {};
                    }
                }
            );
            const client = new AuthorizationCodeClient(
                config,
                stubPerformanceClient
            );
            const authCodeRequest: CommonAuthorizationCodeRequest = {
                authenticationScheme: Constants.AuthenticationScheme.SSH,
                authority: Constants.DEFAULT_AUTHORITY,
                scopes: [
                    ...TEST_CONFIG.DEFAULT_GRAPH_SCOPE,
                    ...TEST_CONFIG.DEFAULT_SCOPES,
                ],
                redirectUri: TEST_URIS.TEST_REDIRECT_URI_LOCALHOST,
                code: TEST_TOKENS.AUTHORIZATION_CODE,
                codeVerifier: TEST_CONFIG.TEST_VERIFIER,
                claims: TEST_CONFIG.CLAIMS,
                correlationId: RANDOM_TEST_GUID,
                sshJwk: TEST_SSH_VALUES.SSH_JWK,
                sshKid: TEST_SSH_VALUES.SSH_KID,
            };

            const authenticationResult = await client.acquireToken(
                authCodeRequest,
                0,
                {
                    code: authCodeRequest.code,
                    nonce: idTokenClaims.nonce,
                    state: testState,
                }
            );

            expect(authenticationResult.accessToken).toBe(signedJwt);
            expect(
                Date.now() + POP_AUTHENTICATION_RESULT.body.expires_in * 1000 >=
                    // @ts-ignore
                    authenticationResult.expiresOn.getMilliseconds()
            ).toBe(true);
            expect(createTokenRequestBodySpy).toHaveBeenCalledWith(
                authCodeRequest
            );
            const returnVal = (await createTokenRequestBodySpy.mock.results[0]
                .value) as string;
            expect(
                returnVal.includes(
                    `${AADServerParamKeys.SCOPE}=${TEST_CONFIG.DEFAULT_GRAPH_SCOPE}%20${Constants.OPENID_SCOPE}%20${Constants.PROFILE_SCOPE}%20${Constants.OFFLINE_ACCESS_SCOPE}`
                )
            ).toBe(true);
            expect(
                returnVal.includes(
                    `${AADServerParamKeys.CLIENT_ID}=${TEST_CONFIG.MSAL_CLIENT_ID}`
                )
            ).toBe(true);
            expect(
                returnVal.includes(
                    `${AADServerParamKeys.REDIRECT_URI}=${encodeURIComponent(
                        TEST_URIS.TEST_REDIRECT_URI_LOCALHOST
                    )}`
                )
            ).toBe(true);
            expect(
                returnVal.includes(
                    `${AADServerParamKeys.CODE}=${TEST_TOKENS.AUTHORIZATION_CODE}`
                )
            ).toBe(true);
            expect(
                returnVal.includes(
                    `${AADServerParamKeys.GRANT_TYPE}=${Constants.CODE_GRANT_TYPE}`
                )
            ).toBe(true);
            expect(
                returnVal.includes(
                    `${AADServerParamKeys.CODE_VERIFIER}=${TEST_CONFIG.TEST_VERIFIER}`
                )
            ).toBe(true);
            expect(
                returnVal.includes(
                    `${AADServerParamKeys.CLIENT_SECRET}=${TEST_CONFIG.MSAL_CLIENT_SECRET}`
                )
            ).toBe(true);
            expect(
                returnVal.includes(
                    `${AADServerParamKeys.TOKEN_TYPE}=${Constants.AuthenticationScheme.SSH}`
                )
            ).toBe(true);
            expect(
                returnVal.includes(
                    `${AADServerParamKeys.REQ_CNF}=${TEST_SSH_VALUES.ENCODED_SSH_JWK}`
                )
            ).toBe(true);
            expect(
                returnVal.includes(
                    `${AADServerParamKeys.CLAIMS}=${encodeURIComponent(
                        DEFAULT_OPTIONAL_ID_TOKEN_CLAIMS_WITH_TEST_CLAIMS
                    )}`
                )
            ).toBe(true);
        });

        it("Throws missing SSH JWK error when the token request has Authentication Scheme set to SSH and SSH JWK is missing", async () => {
            jest.spyOn(
                Authority.prototype,
                <any>"getEndpointMetadataFromNetwork"
            ).mockResolvedValue(DEFAULT_OPENID_CONFIG_RESPONSE.body);
            jest.spyOn(
                TokenProtocol,
                "executePostToTokenEndpoint"
            ).mockResolvedValue(POP_AUTHENTICATION_RESULT);

            if (!config.cryptoInterface) {
                throw TestError.createTestSetupError(
                    "configuration cryptoInterface not initialized correctly."
                );
            }

            // Set up required objects and mocked return values
            const testState = `eyAiaWQiOiAidGVzdGlkIiwgInRzIjogMTU5Mjg0NjQ4MiB9${Constants.RESOURCE_DELIM}userState`;
            const decodedLibState = '{ "id": "testid", "ts": 1592846482 }';

            config.cryptoInterface.base64Decode = (input: string): string => {
                switch (input) {
                    case TEST_POP_VALUES.ENCODED_REQ_CNF:
                        return TEST_POP_VALUES.DECODED_REQ_CNF;
                    case TEST_DATA_CLIENT_INFO.TEST_RAW_CLIENT_INFO:
                        return TEST_DATA_CLIENT_INFO.TEST_DECODED_CLIENT_INFO;
                    case "eyAiaWQiOiAidGVzdGlkIiwgInRzIjogMTU5Mjg0NjQ4MiB9":
                        return decodedLibState;
                    default:
                        return input;
                }
            };

            // @ts-ignore
            config.cryptoInterface.base64Encode = (input: string): string => {
                switch (input) {
                    case TEST_POP_VALUES.DECODED_REQ_CNF:
                        return TEST_POP_VALUES.ENCODED_REQ_CNF;
                    case "123-test-uid":
                        return "MTIzLXRlc3QtdWlk";
                    case "456-test-utid":
                        return "NDU2LXRlc3QtdXRpZA==";
                    case TEST_DATA_CLIENT_INFO.TEST_RAW_CLIENT_INFO:
                        return TEST_DATA_CLIENT_INFO.TEST_DECODED_CLIENT_INFO;
                    default:
                        return input;
                }
            };
            const signedJwt = "signedJwt";

            jest.spyOn(
                config.cryptoInterface,
                "signTokenBindingJwt"
            ).mockImplementation(async (header, payload, kid) => {
                expect((payload as { at?: string }).at).toBe(
                    POP_AUTHENTICATION_RESULT.body.access_token
                );
                expect(kid).toBe(TEST_POP_VALUES.KID);
                return signedJwt;
            });
            // Set up stubs
            const idTokenClaims = {
                ver: "2.0",
                iss: `${TEST_URIS.DEFAULT_INSTANCE}9188040d-6c67-4c5b-b112-36a304b66dad/v2.0`,
                sub: "AAAAAAAAAAAAAAAAAAAAAIkzqFVrSaSaFHy782bbtaQ",
                exp: 1536361411,
                name: "Abe Lincoln",
                preferred_username: "AbeLi@microsoft.com",
                oid: "00000000-0000-0000-66f3-3332eca7ea81",
                tid: "3338040d-6c67-4c5b-b112-36a304b66dad",
                nonce: "123523",
            };
            jest.spyOn(AuthToken, "extractTokenClaims").mockImplementation(
                (
                    encodedToken: string,
                    base64Decode: (val: string) => string
                ): TokenClaims => {
                    switch (encodedToken) {
                        case POP_AUTHENTICATION_RESULT.body.id_token:
                            return idTokenClaims as TokenClaims;
                        case POP_AUTHENTICATION_RESULT.body.access_token:
                            return {
                                cnf: {
                                    kid: TEST_POP_VALUES.KID,
                                },
                            };
                        default:
                            return {};
                    }
                }
            );
            const client = new AuthorizationCodeClient(
                config,
                stubPerformanceClient
            );
            const authCodeRequest: CommonAuthorizationCodeRequest = {
                authenticationScheme: Constants.AuthenticationScheme.SSH,
                authority: Constants.DEFAULT_AUTHORITY,
                scopes: [
                    ...TEST_CONFIG.DEFAULT_GRAPH_SCOPE,
                    ...TEST_CONFIG.DEFAULT_SCOPES,
                ],
                redirectUri: TEST_URIS.TEST_REDIRECT_URI_LOCALHOST,
                code: TEST_TOKENS.AUTHORIZATION_CODE,
                codeVerifier: TEST_CONFIG.TEST_VERIFIER,
                claims: TEST_CONFIG.CLAIMS,
                correlationId: RANDOM_TEST_GUID,
            };

            expect(
                client.acquireToken(authCodeRequest, 0, {
                    code: authCodeRequest.code,
                    nonce: idTokenClaims.nonce,
                    state: testState,
                })
            ).rejects.toThrow(
                createClientConfigurationError(
                    ClientConfigurationErrorCodes.missingSshJwk,
                    ""
                )
            );
        });

        it("throws before token request when SSH key id is missing", async () => {
            jest.spyOn(
                Authority.prototype,
                <any>"getEndpointMetadataFromNetwork"
            ).mockResolvedValue(DEFAULT_OPENID_CONFIG_RESPONSE.body);
            const executePostToTokenEndpointSpy = jest.spyOn(
                TokenProtocol,
                "executePostToTokenEndpoint"
            );
            const client = new AuthorizationCodeClient(
                config,
                stubPerformanceClient
            );
            const authCodeRequest: CommonAuthorizationCodeRequest = {
                authenticationScheme: Constants.AuthenticationScheme.SSH,
                authority: Constants.DEFAULT_AUTHORITY,
                scopes: [
                    ...TEST_CONFIG.DEFAULT_GRAPH_SCOPE,
                    ...TEST_CONFIG.DEFAULT_SCOPES,
                ],
                redirectUri: TEST_URIS.TEST_REDIRECT_URI_LOCALHOST,
                code: TEST_TOKENS.AUTHORIZATION_CODE,
                codeVerifier: TEST_CONFIG.TEST_VERIFIER,
                correlationId: RANDOM_TEST_GUID,
                sshJwk: TEST_SSH_VALUES.SSH_JWK,
            };

            await expect(
                client.acquireToken(authCodeRequest, 0, {
                    code: authCodeRequest.code,
                    nonce: "123523",
                })
            ).rejects.toMatchObject({
                errorCode: ClientConfigurationErrorCodes.missingSshKid,
            });
            expect(executePostToTokenEndpointSpy).not.toHaveBeenCalled();
        });

        it("properly handles expiration timestamps as strings", async () => {
            jest.spyOn(
                Authority.prototype,
                <any>"getEndpointMetadataFromNetwork"
            ).mockResolvedValue(DEFAULT_OPENID_CONFIG_RESPONSE.body);
            jest.spyOn(
                TokenProtocol,
                "executePostToTokenEndpoint"
            ).mockResolvedValue({
                ...AUTHENTICATION_RESULT,
                body: {
                    ...AUTHENTICATION_RESULT.body,
                    expires_in: 3599,
                    ext_expires_in: 3599,
                },
            });
            jest.spyOn(
                AuthorizationCodeClient.prototype,
                <any>"createTokenRequestBody"
            );

            if (!config.cryptoInterface) {
                throw TestError.createTestSetupError(
                    "configuration cryptoInterface not initialized correctly."
                );
            }
            // Set up required objects and mocked return values
            const testState = `eyAiaWQiOiAidGVzdGlkIiwgInRzIjogMTU5Mjg0NjQ4MiB9${Constants.RESOURCE_DELIM}userState`;
            const decodedLibState = '{ "id": "testid", "ts": 1592846482 }';

            jest.spyOn(
                config.cryptoInterface,
                "base64Decode"
            ).mockImplementation((input) => {
                switch (input) {
                    case TEST_POP_VALUES.ENCODED_REQ_CNF:
                        return TEST_POP_VALUES.DECODED_REQ_CNF;
                    case TEST_DATA_CLIENT_INFO.TEST_RAW_CLIENT_INFO:
                        return TEST_DATA_CLIENT_INFO.TEST_DECODED_CLIENT_INFO;
                    case "eyAiaWQiOiAidGVzdGlkIiwgInRzIjogMTU5Mjg0NjQ4MiB9":
                        return decodedLibState;
                    default:
                        return input;
                }
            });

            jest.spyOn(
                config.cryptoInterface,
                "base64Encode"
            ).mockImplementation((input) => {
                switch (input) {
                    case TEST_POP_VALUES.DECODED_REQ_CNF:
                        return TEST_POP_VALUES.ENCODED_REQ_CNF;
                    case "123-test-uid":
                        return "MTIzLXRlc3QtdWlk";
                    case "456-test-utid":
                        return "NDU2LXRlc3QtdXRpZA==";
                    case TEST_DATA_CLIENT_INFO.TEST_RAW_CLIENT_INFO:
                        return TEST_DATA_CLIENT_INFO.TEST_DECODED_CLIENT_INFO;
                    default:
                        return input;
                }
            });

            // Set up stubs
            const idTokenClaims = {
                ver: "2.0",
                iss: `${TEST_URIS.DEFAULT_INSTANCE}9188040d-6c67-4c5b-b112-36a304b66dad/v2.0`,
                sub: "AAAAAAAAAAAAAAAAAAAAAIkzqFVrSaSaFHy782bbtaQ",
                exp: 1536361411,
                name: "Abe Lincoln",
                preferred_username: "AbeLi@microsoft.com",
                oid: "00000000-0000-0000-66f3-3332eca7ea81",
                tid: "3338040d-6c67-4c5b-b112-36a304b66dad",
                nonce: "123523",
            };
            jest.spyOn(AuthToken, "extractTokenClaims").mockReturnValue(
                idTokenClaims
            );
            const client = new AuthorizationCodeClient(
                config,
                stubPerformanceClient
            );
            const authCodeRequest: CommonAuthorizationCodeRequest = {
                authority: Constants.DEFAULT_AUTHORITY,
                scopes: [
                    ...TEST_CONFIG.DEFAULT_GRAPH_SCOPE,
                    ...TEST_CONFIG.DEFAULT_SCOPES,
                ],
                redirectUri: TEST_URIS.TEST_REDIRECT_URI_LOCALHOST,
                code: TEST_TOKENS.AUTHORIZATION_CODE,
                codeVerifier: TEST_CONFIG.TEST_VERIFIER,
                claims: TEST_CONFIG.CLAIMS,
                correlationId: RANDOM_TEST_GUID,
                authenticationScheme: Constants.AuthenticationScheme.BEARER,
            };

            const authenticationResult = await client.acquireToken(
                authCodeRequest,
                0,
                {
                    code: authCodeRequest.code,
                    nonce: idTokenClaims.nonce,
                    state: testState,
                }
            );

            expect(authenticationResult.expiresOn?.toString()).not.toBe(
                "Invalid Date"
            );
        });

        it("Saves refresh_in correctly to the cache", async () => {
            jest.spyOn(
                Authority.prototype,
                <any>"getEndpointMetadataFromNetwork"
            ).mockResolvedValue(DEFAULT_OPENID_CONFIG_RESPONSE.body);
            const authResult = {
                ...AUTHENTICATION_RESULT,
                body: {
                    ...AUTHENTICATION_RESULT.body,
                    refresh_in: 1000,
                },
            };
            jest.spyOn(
                TokenProtocol,
                "executePostToTokenEndpoint"
            ).mockResolvedValue(authResult);
            const createTokenRequestBodySpy = jest.spyOn(
                AuthorizationCodeClient.prototype,
                <any>"createTokenRequestBody"
            );
            if (!config.cryptoInterface) {
                throw TestError.createTestSetupError(
                    "configuration cryptoInterface not initialized correctly."
                );
            }
            // Set up required objects and mocked return values
            const testState = `eyAiaWQiOiAidGVzdGlkIiwgInRzIjogMTU5Mjg0NjQ4MiB9${Constants.RESOURCE_DELIM}userState`;
            const decodedLibState = '{ "id": "testid", "ts": 1592846482 }';

            jest.spyOn(
                config.cryptoInterface,
                "base64Decode"
            ).mockImplementation((input) => {
                switch (input) {
                    case TEST_POP_VALUES.ENCODED_REQ_CNF:
                        return TEST_POP_VALUES.DECODED_REQ_CNF;
                    case TEST_DATA_CLIENT_INFO.TEST_RAW_CLIENT_INFO:
                        return TEST_DATA_CLIENT_INFO.TEST_DECODED_CLIENT_INFO;
                    case "eyAiaWQiOiAidGVzdGlkIiwgInRzIjogMTU5Mjg0NjQ4MiB9":
                        return decodedLibState;
                    default:
                        return input;
                }
            });

            jest.spyOn(
                config.cryptoInterface,
                "base64Encode"
            ).mockImplementation((input) => {
                switch (input) {
                    case TEST_POP_VALUES.DECODED_REQ_CNF:
                        return TEST_POP_VALUES.ENCODED_REQ_CNF;
                    case "123-test-uid":
                        return "MTIzLXRlc3QtdWlk";
                    case "456-test-utid":
                        return "NDU2LXRlc3QtdXRpZA==";
                    case TEST_DATA_CLIENT_INFO.TEST_RAW_CLIENT_INFO:
                        return TEST_DATA_CLIENT_INFO.TEST_DECODED_CLIENT_INFO;
                    default:
                        return input;
                }
            });

            // Set up stubs
            const idTokenClaims = {
                ver: "2.0",
                iss: `${TEST_URIS.DEFAULT_INSTANCE}9188040d-6c67-4c5b-b112-36a304b66dad/v2.0`,
                sub: "AAAAAAAAAAAAAAAAAAAAAIkzqFVrSaSaFHy782bbtaQ",
                exp: 1536361411,
                name: "Abe Lincoln",
                preferred_username: "AbeLi@microsoft.com",
                oid: "00000000-0000-0000-66f3-3332eca7ea81",
                tid: "3338040d-6c67-4c5b-b112-36a304b66dad",
                nonce: "123523",
            };
            jest.spyOn(AuthToken, "extractTokenClaims").mockReturnValue(
                idTokenClaims
            );
            const client = new AuthorizationCodeClient(
                config,
                stubPerformanceClient
            );
            const authCodeRequest: CommonAuthorizationCodeRequest = {
                authority: Constants.DEFAULT_AUTHORITY,
                scopes: [
                    ...TEST_CONFIG.DEFAULT_GRAPH_SCOPE,
                    ...TEST_CONFIG.DEFAULT_SCOPES,
                ],
                redirectUri: TEST_URIS.TEST_REDIRECT_URI_LOCALHOST,
                code: TEST_TOKENS.AUTHORIZATION_CODE,
                codeVerifier: TEST_CONFIG.TEST_VERIFIER,
                claims: TEST_CONFIG.CLAIMS,
                correlationId: RANDOM_TEST_GUID,
                authenticationScheme: Constants.AuthenticationScheme.BEARER,
            };

            const authenticationResult = await client.acquireToken(
                authCodeRequest,
                0,
                {
                    code: authCodeRequest.code,
                    nonce: idTokenClaims.nonce,
                    state: testState,
                }
            );
            const accessTokenKey = config.storageInterface
                ?.getKeys()
                .find((value) => value.indexOf("accesstoken") >= 0);
            const accessTokenCacheItem = accessTokenKey
                ? config.storageInterface?.getAccessTokenCredential(
                      accessTokenKey,
                      RANDOM_TEST_GUID
                  )
                : null;

            expect(authenticationResult.accessToken).toEqual(
                AUTHENTICATION_RESULT.body.access_token
            );
            expect(
                authenticationResult.expiresOn &&
                    Date.now() + AUTHENTICATION_RESULT.body.expires_in * 1000 >=
                        authenticationResult.expiresOn.getMilliseconds()
            ).toBe(true);
            expect(createTokenRequestBodySpy).toHaveBeenCalledWith(
                authCodeRequest
            );
            expect(
                accessTokenCacheItem &&
                    accessTokenCacheItem.refreshOn &&
                    accessTokenCacheItem.refreshOn ===
                        accessTokenCacheItem.cachedAt +
                            authResult.body.refresh_in
            );
        });

        it("includes the requestId in the result when received in server response", async () => {
            jest.spyOn(
                Authority.prototype,
                <any>"getEndpointMetadataFromNetwork"
            ).mockResolvedValue(DEFAULT_OPENID_CONFIG_RESPONSE.body);
            jest.spyOn(
                TokenProtocol,
                "executePostToTokenEndpoint"
            ).mockResolvedValue(AUTHENTICATION_RESULT_WITH_HEADERS);

            if (!config.cryptoInterface) {
                throw TestError.createTestSetupError(
                    "configuration cryptoInterface not initialized correctly."
                );
            }

            // Set up stubs
            const idTokenClaims = {
                ver: "2.0",
                iss: `${TEST_URIS.DEFAULT_INSTANCE}9188040d-6c67-4c5b-b112-36a304b66dad/v2.0`,
                sub: "AAAAAAAAAAAAAAAAAAAAAIkzqFVrSaSaFHy782bbtaQ",
                exp: 1536361411,
                name: "Abe Lincoln",
                preferred_username: "AbeLi@microsoft.com",
                oid: "00000000-0000-0000-66f3-3332eca7ea81",
                tid: "3338040d-6c67-4c5b-b112-36a304b66dad",
                nonce: "123523",
            };
            jest.spyOn(AuthToken, "extractTokenClaims").mockReturnValue(
                idTokenClaims
            );
            const client = new AuthorizationCodeClient(
                config,
                stubPerformanceClient
            );
            const authCodeRequest: CommonAuthorizationCodeRequest = {
                authority: Constants.DEFAULT_AUTHORITY,
                scopes: [
                    ...TEST_CONFIG.DEFAULT_GRAPH_SCOPE,
                    ...TEST_CONFIG.DEFAULT_SCOPES,
                ],
                redirectUri: TEST_URIS.TEST_REDIRECT_URI_LOCALHOST,
                code: TEST_TOKENS.AUTHORIZATION_CODE,
                codeVerifier: TEST_CONFIG.TEST_VERIFIER,
                claims: TEST_CONFIG.CLAIMS,
                correlationId: RANDOM_TEST_GUID,
                authenticationScheme: Constants.AuthenticationScheme.BEARER,
            };

            const authenticationResult = await client.acquireToken(
                authCodeRequest,
                0,
                {
                    code: authCodeRequest.code,
                    nonce: idTokenClaims.nonce,
                }
            );
            if (!authenticationResult.expiresOn) {
                throw TestError.createTestSetupError(
                    "mockedAccountInfo does not have a value"
                );
            }

            expect(authenticationResult.requestId).toBeTruthy;
            expect(authenticationResult.requestId).toEqual(
                CORS_RESPONSE_HEADERS.xMsRequestId
            );
        });

        it("does not include the requestId in the result when none in server response", async () => {
            jest.spyOn(
                Authority.prototype,
                <any>"getEndpointMetadataFromNetwork"
            ).mockResolvedValue(DEFAULT_OPENID_CONFIG_RESPONSE.body);
            jest.spyOn(
                TokenProtocol,
                "executePostToTokenEndpoint"
            ).mockResolvedValue(AUTHENTICATION_RESULT);

            if (!config.cryptoInterface) {
                throw TestError.createTestSetupError(
                    "configuration cryptoInterface not initialized correctly."
                );
            }
            // Set up stubs
            const idTokenClaims = {
                ver: "2.0",
                iss: `${TEST_URIS.DEFAULT_INSTANCE}9188040d-6c67-4c5b-b112-36a304b66dad/v2.0`,
                sub: "AAAAAAAAAAAAAAAAAAAAAIkzqFVrSaSaFHy782bbtaQ",
                exp: 1536361411,
                name: "Abe Lincoln",
                preferred_username: "AbeLi@microsoft.com",
                oid: "00000000-0000-0000-66f3-3332eca7ea81",
                tid: "3338040d-6c67-4c5b-b112-36a304b66dad",
                nonce: "123523",
            };
            jest.spyOn(AuthToken, "extractTokenClaims").mockReturnValue(
                idTokenClaims
            );
            const client = new AuthorizationCodeClient(
                config,
                stubPerformanceClient
            );
            const authCodeRequest: CommonAuthorizationCodeRequest = {
                authority: Constants.DEFAULT_AUTHORITY,
                scopes: [
                    ...TEST_CONFIG.DEFAULT_GRAPH_SCOPE,
                    ...TEST_CONFIG.DEFAULT_SCOPES,
                ],
                redirectUri: TEST_URIS.TEST_REDIRECT_URI_LOCALHOST,
                code: TEST_TOKENS.AUTHORIZATION_CODE,
                codeVerifier: TEST_CONFIG.TEST_VERIFIER,
                claims: TEST_CONFIG.CLAIMS,
                correlationId: RANDOM_TEST_GUID,
                authenticationScheme: Constants.AuthenticationScheme.BEARER,
            };

            const authenticationResult = await client.acquireToken(
                authCodeRequest,
                0,
                {
                    code: authCodeRequest.code,
                    nonce: idTokenClaims.nonce,
                }
            );
            if (!authenticationResult.expiresOn) {
                throw TestError.createTestSetupError(
                    "mockedAccountInfo does not have a value"
                );
            }

            expect(authenticationResult.requestId).toBeFalsy;
            expect(authenticationResult.requestId).toEqual("");
        });

        it("includes the http version in Authorization code client measurement(AT) when received in server response", async () => {
            const addFieldsSpy = jest.spyOn(stubPerformanceClient, "addFields");
            const client = new AuthorizationCodeClient(
                config,
                stubPerformanceClient
            );
            jest.spyOn(
                Authority.prototype,
                <any>"getEndpointMetadataFromNetwork"
            ).mockResolvedValue(DEFAULT_OPENID_CONFIG_RESPONSE.body);
            jest.spyOn(
                // @ts-ignore
                client.networkClient,
                "sendPostRequestAsync"
            ).mockResolvedValue(AUTHENTICATION_RESULT_WITH_HEADERS);

            if (!config.cryptoInterface) {
                throw TestError.createTestSetupError(
                    "configuration cryptoInterface not initialized correctly."
                );
            }
            // Set up stubs
            const idTokenClaims = {
                ver: "2.0",
                iss: `${TEST_URIS.DEFAULT_INSTANCE}9188040d-6c67-4c5b-b112-36a304b66dad/v2.0`,
                sub: "AAAAAAAAAAAAAAAAAAAAAIkzqFVrSaSaFHy782bbtaQ",
                exp: 1536361411,
                name: "Abe Lincoln",
                preferred_username: "AbeLi@microsoft.com",
                oid: "00000000-0000-0000-66f3-3332eca7ea81",
                tid: "3338040d-6c67-4c5b-b112-36a304b66dad",
                nonce: "123523",
            };
            jest.spyOn(AuthToken, "extractTokenClaims").mockReturnValue(
                idTokenClaims
            );

            const authCodeRequest: CommonAuthorizationCodeRequest = {
                authority: Constants.DEFAULT_AUTHORITY,
                scopes: [
                    ...TEST_CONFIG.DEFAULT_GRAPH_SCOPE,
                    ...TEST_CONFIG.DEFAULT_SCOPES,
                ],
                redirectUri: TEST_URIS.TEST_REDIRECT_URI_LOCALHOST,
                code: TEST_TOKENS.AUTHORIZATION_CODE,
                codeVerifier: TEST_CONFIG.TEST_VERIFIER,
                claims: TEST_CONFIG.CLAIMS,
                correlationId: RANDOM_TEST_GUID,
                authenticationScheme: Constants.AuthenticationScheme.BEARER,
            };
            await client.acquireToken(authCodeRequest, 0, {
                code: authCodeRequest.code,
                nonce: idTokenClaims.nonce,
            });

            expect(addFieldsSpy).toHaveBeenCalledWith(
                {
                    httpVerToken: "xMsHttpVer",
                    refreshTokenSize:
                        AUTHENTICATION_RESULT_WITH_HEADERS.body.refresh_token
                            ?.length,
                    requestId: "xMsRequestId",
                },
                RANDOM_TEST_GUID
            );
        });

        it("does not add http version to the measurement when not received in server response", async () => {
            const addFieldsSpy = jest.spyOn(stubPerformanceClient, "addFields");
            const client = new AuthorizationCodeClient(
                config,
                stubPerformanceClient
            );
            jest.spyOn(
                Authority.prototype,
                <any>"getEndpointMetadataFromNetwork"
            ).mockResolvedValue(DEFAULT_OPENID_CONFIG_RESPONSE.body);
            jest.spyOn(
                // @ts-ignore
                client.networkClient,
                "sendPostRequestAsync"
            ).mockResolvedValue({ ...AUTHENTICATION_RESULT, headers: {} });

            if (!config.cryptoInterface) {
                throw TestError.createTestSetupError(
                    "configuration cryptoInterface not initialized correctly."
                );
            }
            // Set up stubs
            const idTokenClaims = {
                ver: "2.0",
                iss: `${TEST_URIS.DEFAULT_INSTANCE}9188040d-6c67-4c5b-b112-36a304b66dad/v2.0`,
                sub: "AAAAAAAAAAAAAAAAAAAAAIkzqFVrSaSaFHy782bbtaQ",
                exp: 1536361411,
                name: "Abe Lincoln",
                preferred_username: "AbeLi@microsoft.com",
                oid: "00000000-0000-0000-66f3-3332eca7ea81",
                tid: "3338040d-6c67-4c5b-b112-36a304b66dad",
                nonce: "123523",
            };
            jest.spyOn(AuthToken, "extractTokenClaims").mockReturnValue(
                idTokenClaims
            );

            const authCodeRequest: CommonAuthorizationCodeRequest = {
                authority: Constants.DEFAULT_AUTHORITY,
                scopes: [
                    ...TEST_CONFIG.DEFAULT_GRAPH_SCOPE,
                    ...TEST_CONFIG.DEFAULT_SCOPES,
                ],
                redirectUri: TEST_URIS.TEST_REDIRECT_URI_LOCALHOST,
                code: TEST_TOKENS.AUTHORIZATION_CODE,
                codeVerifier: TEST_CONFIG.TEST_VERIFIER,
                claims: TEST_CONFIG.CLAIMS,
                correlationId: RANDOM_TEST_GUID,
                authenticationScheme: Constants.AuthenticationScheme.BEARER,
            };
            await client.acquireToken(authCodeRequest, 0, {
                code: authCodeRequest.code,
                nonce: idTokenClaims.nonce,
            });

            expect(addFieldsSpy).toHaveBeenCalledWith(
                {
                    httpVerToken: "",
                    refreshTokenSize:
                        AUTHENTICATION_RESULT.body.refresh_token?.length,
                    requestId: "",
                },
                RANDOM_TEST_GUID
            );
        });

        it.each([true, false, undefined])(
            "only uses cloud_instance_host_name when instanceAware is enabled (%p)",
            async (instanceAware) => {
                config.authOptions.instanceAware = instanceAware;
                const client = new AuthorizationCodeClient(
                    config,
                    stubPerformanceClient
                );
                jest.spyOn(
                    Authority.prototype,
                    <any>"getEndpointMetadataFromNetwork"
                ).mockResolvedValue(DEFAULT_OPENID_CONFIG_RESPONSE.body);
                jest.spyOn(
                    // @ts-ignore
                    client.networkClient,
                    "sendPostRequestAsync"
                ).mockResolvedValue({ ...AUTHENTICATION_RESULT, headers: {} });

                if (!config.cryptoInterface) {
                    throw TestError.createTestSetupError(
                        "configuration cryptoInterface not initialized correctly."
                    );
                }
                // Set up stubs
                const idTokenClaims = {
                    ver: "2.0",
                    iss: `${TEST_URIS.DEFAULT_INSTANCE}9188040d-6c67-4c5b-b112-36a304b66dad/v2.0`,
                    sub: "AAAAAAAAAAAAAAAAAAAAAIkzqFVrSaSaFHy782bbtaQ",
                    exp: 1536361411,
                    name: "Abe Lincoln",
                    preferred_username: "AbeLi@microsoft.com",
                    oid: "00000000-0000-0000-66f3-3332eca7ea81",
                    tid: "3338040d-6c67-4c5b-b112-36a304b66dad",
                    nonce: "123523",
                };
                jest.spyOn(AuthToken, "extractTokenClaims").mockReturnValue(
                    idTokenClaims
                );

                const authoritySpy = jest.spyOn(
                    AuthorityFactory,
                    "createDiscoveredInstance"
                );

                const authCodeRequest: CommonAuthorizationCodeRequest = {
                    authority: Constants.DEFAULT_AUTHORITY,
                    scopes: [
                        ...TEST_CONFIG.DEFAULT_GRAPH_SCOPE,
                        ...TEST_CONFIG.DEFAULT_SCOPES,
                    ],
                    redirectUri: TEST_URIS.TEST_REDIRECT_URI_LOCALHOST,
                    code: TEST_TOKENS.AUTHORIZATION_CODE,
                    codeVerifier: TEST_CONFIG.TEST_VERIFIER,
                    claims: TEST_CONFIG.CLAIMS,
                    correlationId: RANDOM_TEST_GUID,
                    authenticationScheme: Constants.AuthenticationScheme.BEARER,
                };
                await client.acquireToken(authCodeRequest, 0, {
                    code: authCodeRequest.code,
                    nonce: idTokenClaims.nonce,
                    cloud_instance_host_name: "login.windows.net",
                });
                if (!instanceAware) {
                    expect(authoritySpy).not.toHaveBeenCalled();
                    return;
                }
                expect(authoritySpy).toHaveBeenCalledWith(
                    "https://login.windows.net/common/",
                    // @ts-ignore
                    client.networkClient,
                    expect.objectContaining({
                        setAuthorityMetadata: expect.any(Function),
                    }),
                    client.authority.options,
                    client.logger,
                    RANDOM_TEST_GUID,
                    // @ts-ignore
                    client.performanceClient
                );
                expect(
                    Object.getPrototypeOf(authoritySpy.mock.calls[0][2])
                ).toBe((client as any).cacheManager);
            }
        );
    });

    describe("Telemetry protocol mode tests", () => {
        it("Adds telemetry headers to token request in AAD protocol mode", async () => {
            let config = await ClientTestUtils.createTestClientConfiguration(
                true
            );
            jest.spyOn(
                Authority.prototype,
                <any>"getEndpointMetadataFromNetwork"
            ).mockResolvedValue(DEFAULT_OPENID_CONFIG_RESPONSE.body);
            const createTokenRequestBodySpy = jest.spyOn(
                AuthorizationCodeClient.prototype,
                <any>"createTokenRequestBody"
            );
            if (!config.cryptoInterface) {
                throw TestError.createTestSetupError(
                    "configuration cryptoInterface not initialized correctly."
                );
            }
            // Set up stubs
            const idTokenClaims = {
                ver: "2.0",
                iss: `${TEST_URIS.DEFAULT_INSTANCE}9188040d-6c67-4c5b-b112-36a304b66dad/v2.0`,
                sub: "AAAAAAAAAAAAAAAAAAAAAIkzqFVrSaSaFHy782bbtaQ",
                exp: 1536361411,
                name: "Abe Lincoln",
                preferred_username: "AbeLi@microsoft.com",
                oid: "00000000-0000-0000-66f3-3332eca7ea81",
                tid: "3338040d-6c67-4c5b-b112-36a304b66dad",
                nonce: "123523",
            };
            jest.spyOn(AuthToken, "extractTokenClaims").mockReturnValue(
                idTokenClaims
            );
            const performanceClient = {
                startMeasurement: jest.fn(),
                endMeasurement: jest.fn(),
                addFields: jest.fn(),
                addGlobalFields: jest.fn(),
                incrementFields: jest.fn(),
                discardMeasurements: jest.fn(),
                removePerformanceCallback: jest.fn(),
                addPerformanceCallback: jest.fn(),
                emitEvents: jest.fn(),
                generateId: jest.fn(),
                calculateQueuedTime: jest.fn(),
                addQueueMeasurement: jest.fn(),
                setPreQueueTime: jest.fn(),
            };
            performanceClient.startMeasurement.mockImplementation(() => {
                return {
                    add: (fields: { [key: string]: {} | undefined }) =>
                        performanceClient.addFields(
                            fields,
                            TEST_CONFIG.CORRELATION_ID
                        ),
                    increment: jest.fn(),
                    end: jest.fn(),
                };
            });
            const client = new AuthorizationCodeClient(
                config,
                performanceClient
            );
            const authCodeRequest: CommonAuthorizationCodeRequest = {
                authority: Constants.DEFAULT_AUTHORITY,
                scopes: [
                    ...TEST_CONFIG.DEFAULT_GRAPH_SCOPE,
                    ...TEST_CONFIG.DEFAULT_SCOPES,
                ],
                redirectUri: TEST_URIS.TEST_REDIRECT_URI_LOCALHOST,
                code: TEST_TOKENS.AUTHORIZATION_CODE,
                codeVerifier: TEST_CONFIG.TEST_VERIFIER,
                claims: TEST_CONFIG.CLAIMS,
                correlationId: RANDOM_TEST_GUID,
                authenticationScheme: Constants.AuthenticationScheme.BEARER,
            };
            try {
                await client.acquireToken(authCodeRequest, 0, {
                    code: authCodeRequest.code,
                    nonce: idTokenClaims.nonce,
                });
            } catch {}
            expect(createTokenRequestBodySpy).toHaveBeenCalledWith(
                authCodeRequest
            );

            const returnVal = (await createTokenRequestBodySpy.mock.results[0]
                .value) as string;
            expect(
                returnVal.includes(`${AADServerParamKeys.X_CLIENT_CURR_TELEM}`)
            ).toBe(true);
            expect(
                returnVal.includes(`${AADServerParamKeys.X_CLIENT_LAST_TELEM}`)
            ).toBe(true);
        });
        it("Does not add telemetry headers to token request in OIDC protocol mode", async () => {
            let config = await ClientTestUtils.createTestClientConfiguration(
                true,
                ProtocolMode.OIDC
            );
            jest.spyOn(
                Authority.prototype,
                <any>"getEndpointMetadataFromNetwork"
            ).mockResolvedValue(DEFAULT_OPENID_CONFIG_RESPONSE.body);
            const createTokenRequestBodySpy = jest.spyOn(
                AuthorizationCodeClient.prototype,
                <any>"createTokenRequestBody"
            );
            if (!config.cryptoInterface) {
                throw TestError.createTestSetupError(
                    "configuration cryptoInterface not initialized correctly."
                );
            }
            // Set up stubs
            const idTokenClaims = {
                ver: "2.0",
                iss: `${TEST_URIS.DEFAULT_INSTANCE}9188040d-6c67-4c5b-b112-36a304b66dad/v2.0`,
                sub: "AAAAAAAAAAAAAAAAAAAAAIkzqFVrSaSaFHy782bbtaQ",
                exp: 1536361411,
                name: "Abe Lincoln",
                preferred_username: "AbeLi@microsoft.com",
                oid: "00000000-0000-0000-66f3-3332eca7ea81",
                tid: "3338040d-6c67-4c5b-b112-36a304b66dad",
                nonce: "123523",
            };
            jest.spyOn(AuthToken, "extractTokenClaims").mockReturnValue(
                idTokenClaims
            );
            const performanceClient = {
                startMeasurement: jest.fn(),
                endMeasurement: jest.fn(),
                addFields: jest.fn(),
                addGlobalFields: jest.fn(),
                incrementFields: jest.fn(),
                discardMeasurements: jest.fn(),
                removePerformanceCallback: jest.fn(),
                addPerformanceCallback: jest.fn(),
                emitEvents: jest.fn(),
                generateId: jest.fn(),
                calculateQueuedTime: jest.fn(),
                addQueueMeasurement: jest.fn(),
                setPreQueueTime: jest.fn(),
            };
            performanceClient.startMeasurement.mockImplementation(() => {
                return {
                    add: (fields: { [key: string]: {} | undefined }) =>
                        performanceClient.addFields(
                            fields,
                            TEST_CONFIG.CORRELATION_ID
                        ),
                    increment: jest.fn(),
                    end: jest.fn(),
                };
            });
            const client = new AuthorizationCodeClient(
                config,
                performanceClient
            );
            const authCodeRequest: CommonAuthorizationCodeRequest = {
                authority: Constants.DEFAULT_AUTHORITY,
                scopes: [
                    ...TEST_CONFIG.DEFAULT_GRAPH_SCOPE,
                    ...TEST_CONFIG.DEFAULT_SCOPES,
                ],
                redirectUri: TEST_URIS.TEST_REDIRECT_URI_LOCALHOST,
                code: TEST_TOKENS.AUTHORIZATION_CODE,
                codeVerifier: TEST_CONFIG.TEST_VERIFIER,
                claims: TEST_CONFIG.CLAIMS,
                correlationId: RANDOM_TEST_GUID,
                authenticationScheme: Constants.AuthenticationScheme.BEARER,
            };
            try {
                await client.acquireToken(authCodeRequest, 0, {
                    code: authCodeRequest.code,
                    nonce: idTokenClaims.nonce,
                });
            } catch {}
            expect(createTokenRequestBodySpy).toHaveBeenCalledWith(
                authCodeRequest
            );

            const returnVal = (await createTokenRequestBodySpy.mock.results[0]
                .value) as string;
            expect(
                returnVal.includes(`${AADServerParamKeys.X_CLIENT_CURR_TELEM}`)
            ).toBe(false);
            expect(
                returnVal.includes(`${AADServerParamKeys.X_CLIENT_LAST_TELEM}`)
            ).toBe(false);
        });
    });

    describe("getLogoutUri()", () => {
        it("Returns a uri", async () => {
            jest.spyOn(
                Authority.prototype,
                <any>"getEndpointMetadataFromNetwork"
            ).mockResolvedValue(DEFAULT_OPENID_CONFIG_RESPONSE.body);
            const config: ClientConfiguration =
                await ClientTestUtils.createTestClientConfiguration();
            const client = new AuthorizationCodeClient(
                config,
                stubPerformanceClient
            );

            const logoutUri = client.getLogoutUri({
                account: null,
                correlationId: RANDOM_TEST_GUID,
            });

            expect(logoutUri).toBe(
                `${DEFAULT_OPENID_CONFIG_RESPONSE.body.end_session_endpoint.replace(
                    "{tenant}",
                    "common"
                )}?${AADServerParamKeys.CLIENT_REQUEST_ID}=${RANDOM_TEST_GUID}`
            );
        });

        it.each([
            ["emits pocd=1 when the request sets it", true, "1"],
            ["omits pocd when the request does not set it", false, null],
            [
                "omits pocd when the request leaves it undefined",
                undefined,
                null,
            ],
        ])("%s", async (_name, popupOriginCheckDone, expected) => {
            jest.spyOn(
                Authority.prototype,
                <any>"getEndpointMetadataFromNetwork"
            ).mockResolvedValue(DEFAULT_OPENID_CONFIG_RESPONSE.body);
            const config: ClientConfiguration =
                await ClientTestUtils.createTestClientConfiguration();
            const client = new AuthorizationCodeClient(
                config,
                stubPerformanceClient
            );

            const logoutUri = client.getLogoutUri({
                account: null,
                correlationId: RANDOM_TEST_GUID,
                popupOriginCheckDone,
            });

            expect(
                new URL(logoutUri).searchParams.get(
                    AADServerParamKeys.POPUP_ORIGIN_CHECK_DONE
                )
            ).toBe(expected);
        });

        it.each([
            [true, "0", "1"],
            [true, "1", "1"],
            [false, "0", "0"],
            [false, "1", "1"],
            [undefined, "0", "0"],
        ])(
            "resolves computed POCD %s and custom POCD %s to %s",
            async (popupOriginCheckDone, pocd, expected) => {
                jest.spyOn(
                    Authority.prototype,
                    <any>"getEndpointMetadataFromNetwork"
                ).mockResolvedValue(DEFAULT_OPENID_CONFIG_RESPONSE.body);
                const config: ClientConfiguration =
                    await ClientTestUtils.createTestClientConfiguration();
                const client = new AuthorizationCodeClient(
                    config,
                    stubPerformanceClient
                );

                const parameters = new URL(
                    client.getLogoutUri({
                        correlationId: RANDOM_TEST_GUID,
                        popupOriginCheckDone,
                        extraQueryParameters: { pocd, custom: "preserved" },
                    })
                ).searchParams;

                expect(
                    parameters.getAll(
                        AADServerParamKeys.POPUP_ORIGIN_CHECK_DONE
                    )
                ).toEqual([expected]);
                expect(parameters.get("custom")).toBe("preserved");
            }
        );

        it("Returns a uri with given parameters", async () => {
            jest.spyOn(
                Authority.prototype,
                <any>"getEndpointMetadataFromNetwork"
            ).mockResolvedValue(DEFAULT_OPENID_CONFIG_RESPONSE.body);
            const config: ClientConfiguration =
                await ClientTestUtils.createTestClientConfiguration();
            const client = new AuthorizationCodeClient(
                config,
                stubPerformanceClient
            );

            const logoutUri = client.getLogoutUri({
                correlationId: RANDOM_TEST_GUID,
                postLogoutRedirectUri: TEST_URIS.TEST_LOGOUT_URI,
                idTokenHint: "id_token_hint",
                state: "test_state",
            });

            const testLogoutUriWithParams = `${DEFAULT_OPENID_CONFIG_RESPONSE.body.end_session_endpoint.replace(
                "{tenant}",
                "common"
            )}?${AADServerParamKeys.POST_LOGOUT_URI}=${encodeURIComponent(
                TEST_URIS.TEST_LOGOUT_URI
            )}&${AADServerParamKeys.CLIENT_REQUEST_ID}=${encodeURIComponent(
                RANDOM_TEST_GUID
            )}&${AADServerParamKeys.ID_TOKEN_HINT}=id_token_hint&${
                AADServerParamKeys.STATE
            }=test_state`;
            expect(logoutUri).toBe(testLogoutUriWithParams);
        });

        it("Does not append an extra '?' when the end session endpoint already contains a query string", async () => {
            jest.spyOn(
                Authority.prototype,
                <any>"getEndpointMetadataFromHardcodedValues"
            ).mockReturnValue({
                token_endpoint:
                    "https://login.windows.net/common/oauth2/v2.0/token?param1=value1",
                issuer: "https://login.windows.net/{tenantid}/v2.0",
                userinfo_endpoint: "https://graph.microsoft.com/oidc/userinfo",
                authorization_endpoint:
                    "https://login.windows.net/common/oauth2/v2.0/authorize?param1=value1",
                end_session_endpoint:
                    "https://login.windows.net/common/oauth2/v2.0/logout?param1=value1",
            });
            const config: ClientConfiguration =
                await ClientTestUtils.createTestClientConfiguration();
            const client = new AuthorizationCodeClient(
                config,
                stubPerformanceClient
            );

            const logoutUri = client.getLogoutUri({
                correlationId: RANDOM_TEST_GUID,
                postLogoutRedirectUri: TEST_URIS.TEST_LOGOUT_URI,
                idTokenHint: "id_token_hint",
                state: "test_state",
                extraQueryParameters: {
                    testParam: "test_val",
                },
            });

            const testLogoutUriWithParams = `https://login.windows.net/common/oauth2/v2.0/logout?param1=value1&${
                AADServerParamKeys.POST_LOGOUT_URI
            }=${encodeURIComponent(TEST_URIS.TEST_LOGOUT_URI)}&${
                AADServerParamKeys.CLIENT_REQUEST_ID
            }=${encodeURIComponent(RANDOM_TEST_GUID)}&${
                AADServerParamKeys.ID_TOKEN_HINT
            }=id_token_hint&${
                AADServerParamKeys.STATE
            }=test_state&testParam=test_val`;
            expect(logoutUri).toBe(testLogoutUriWithParams);
        });
    });

    describe("createTokenRequestBody tests", () => {
        it("pick up default client_id", async () => {
            const config: ClientConfiguration =
                await ClientTestUtils.createTestClientConfiguration();
            const client = new AuthorizationCodeClient(
                config,
                stubPerformanceClient
            );

            const queryString =
                // @ts-ignore
                await client.createTokenRequestBody({
                    scopes: ["User.Read"],
                    redirectUri: "localhost",
                });

            expect(queryString).toContain(
                `client_id=${TEST_CONFIG.MSAL_CLIENT_ID}`
            );
        });

        it("pick up extra query client_id param", async () => {
            const config: ClientConfiguration =
                await ClientTestUtils.createTestClientConfiguration();
            const client = new AuthorizationCodeClient(
                config,
                stubPerformanceClient
            );

            const queryString =
                // @ts-ignore
                await client.createTokenRequestBody({
                    scopes: ["User.Read"],
                    redirectUri: "localhost",
                    extraParameters: {
                        client_id: "child_client_id",
                    },
                });

            expect(queryString).toContain(`client_id=child_client_id`);
        });

        it("pick up broker params", async () => {
            const config: ClientConfiguration =
                await ClientTestUtils.createTestClientConfiguration();
            const client = new AuthorizationCodeClient(
                config,
                stubPerformanceClient
            );

            const queryString =
                // @ts-ignore
                await client.createTokenRequestBody({
                    scopes: ["User.Read"],
                    redirectUri: "localhost",
                    embeddedClientId: "child_client_id_1",
                });

            expect(queryString).toContain(`client_id=child_client_id_1`);
            expect(queryString).toContain(
                `brk_client_id=${config.authOptions.clientId}`
            );
            expect(queryString).toContain(
                `brk_redirect_uri=${encodeURIComponent("https://localhost")}`
            );
        });

        it("broker params take precedence over token body params", async () => {
            const config: ClientConfiguration =
                await ClientTestUtils.createTestClientConfiguration();
            const client = new AuthorizationCodeClient(
                config,
                stubPerformanceClient
            );

            const queryString =
                // @ts-ignore
                await client.createTokenRequestBody({
                    scopes: ["User.Read"],
                    redirectUri: "localhost",
                    embeddedClientId: "child_client_id_1",
                    extraParameters: {
                        client_id: "child_client_id_2",
                        brk_client_id: "broker_client_id_2",
                        brk_redirect_uri: "broker_redirect_uri_2",
                    },
                });

            expect(queryString).toContain(`client_id=child_client_id_1`);
            expect(queryString).toContain(
                `brk_client_id=${config.authOptions.clientId}`
            );
            expect(queryString).toContain(
                `brk_redirect_uri=${encodeURIComponent("https://localhost")}`
            );
        });

        it("includes clientCapabilities from config when BROKER_CLIENT_ID is present but skipBrokerClaims is not set", async () => {
            const config: ClientConfiguration =
                await ClientTestUtils.createTestClientConfiguration();
            // Add clientCapabilities to the config
            config.authOptions.clientCapabilities = ["CP1", "CP2"];
            const client = new AuthorizationCodeClient(
                config,
                stubPerformanceClient
            );

            const queryString =
                // @ts-ignore
                await client.createTokenRequestBody({
                    scopes: ["User.Read"],
                    redirectUri: "localhost",
                    embeddedClientId: "child_client_id_1",
                    claims: JSON.stringify({ userinfo: { given_name: null } }),
                });

            // Verify embeddedClientId is used as client_id and brk_client_id (BROKER_CLIENT_ID) is present
            expect(queryString).toContain(`client_id=child_client_id_1`);
            expect(queryString).toContain(
                `brk_client_id=${config.authOptions.clientId}`
            );

            // Verify claims are present and DO include access_token.xms_cc (clientCapabilities)
            // because skipBrokerClaims is not set, BROKER_CLIENT_ID alone does not skip capabilities
            const claimsMatch = queryString.match(/claims=([^&]+)/);
            expect(claimsMatch).not.toBeNull();
            const parsedClaims = JSON.parse(
                decodeURIComponent(claimsMatch![1])
            );
            expect(parsedClaims.userinfo).toBeDefined();
            expect(parsedClaims.access_token?.xms_cc?.values).toEqual([
                "CP1",
                "CP2",
            ]);
        });

        it("includes clientCapabilities from config when BROKER_CLIENT_ID is NOT present", async () => {
            const config: ClientConfiguration =
                await ClientTestUtils.createTestClientConfiguration();
            // Add clientCapabilities to the config
            config.authOptions.clientCapabilities = ["CP1", "CP2"];
            const client = new AuthorizationCodeClient(
                config,
                stubPerformanceClient
            );

            const queryString =
                // @ts-ignore
                await client.createTokenRequestBody({
                    scopes: ["User.Read"],
                    redirectUri: "localhost",
                    claims: JSON.stringify({ userinfo: { given_name: null } }),
                });

            // Verify standard client_id is used (from config)
            expect(queryString).toContain(
                `client_id=${config.authOptions.clientId}`
            );
            // Verify brk_client_id (BROKER_CLIENT_ID) is NOT present
            expect(queryString).not.toContain(`brk_client_id=`);

            // Verify claims are present and DO include access_token.xms_cc (clientCapabilities)
            const claimsMatch = queryString.match(/claims=([^&]+)/);
            expect(claimsMatch).not.toBeNull();
            const parsedClaims = JSON.parse(
                decodeURIComponent(claimsMatch![1])
            );
            expect(parsedClaims.userinfo).toBeDefined();
            expect(parsedClaims.access_token?.xms_cc?.values).toEqual([
                "CP1",
                "CP2",
            ]);
        });

        it("includes clientCapabilities from config when skipBrokerClaims is true but BROKER_CLIENT_ID is NOT present", async () => {
            const config: ClientConfiguration =
                await ClientTestUtils.createTestClientConfiguration();
            // Add clientCapabilities to the config
            config.authOptions.clientCapabilities = ["CP1", "CP2"];
            const client = new AuthorizationCodeClient(
                config,
                stubPerformanceClient
            );

            const queryString =
                // @ts-ignore
                await client.createTokenRequestBody({
                    scopes: ["User.Read"],
                    redirectUri: "localhost",
                    claims: JSON.stringify({ userinfo: { given_name: null } }),
                    skipBrokerClaims: true,
                });

            // Verify standard client_id is used (from config)
            expect(queryString).toContain(
                `client_id=${config.authOptions.clientId}`
            );
            // Verify brk_client_id is NOT present (not a brokered flow)
            expect(queryString).not.toContain(`brk_client_id=`);

            // Verify claims are present and DO include access_token.xms_cc (clientCapabilities)
            // because BROKER_CLIENT_ID is not present, skipBrokerClaims alone does not skip capabilities
            const claimsMatch = queryString.match(/claims=([^&]+)/);
            expect(claimsMatch).not.toBeNull();
            const parsedClaims = JSON.parse(
                decodeURIComponent(claimsMatch![1])
            );
            expect(parsedClaims.userinfo).toBeDefined();
            expect(parsedClaims.access_token?.xms_cc?.values).toEqual([
                "CP1",
                "CP2",
            ]);
        });

        it("ignores clientCapabilities from config when both skipBrokerClaims is true and BROKER_CLIENT_ID is present", async () => {
            const config: ClientConfiguration =
                await ClientTestUtils.createTestClientConfiguration();
            // Add clientCapabilities to the config
            config.authOptions.clientCapabilities = ["CP1", "CP2"];
            const client = new AuthorizationCodeClient(
                config,
                stubPerformanceClient
            );

            const queryString =
                // @ts-ignore
                await client.createTokenRequestBody({
                    scopes: ["User.Read"],
                    redirectUri: "localhost",
                    embeddedClientId: "child_client_id_1",
                    claims: JSON.stringify({ userinfo: { given_name: null } }),
                    skipBrokerClaims: true,
                });

            // Verify embeddedClientId is used as client_id and brk_client_id (BROKER_CLIENT_ID) is present
            expect(queryString).toContain(`client_id=child_client_id_1`);
            expect(queryString).toContain(
                `brk_client_id=${config.authOptions.clientId}`
            );

            // Verify claims are present but do NOT include access_token.xms_cc (clientCapabilities)
            // because both skipBrokerClaims is true AND BROKER_CLIENT_ID is present
            const claimsMatch = queryString.match(/claims=([^&]+)/);
            expect(claimsMatch).not.toBeNull();
            const parsedClaims = JSON.parse(
                decodeURIComponent(claimsMatch![1])
            );
            expect(parsedClaims.userinfo).toBeDefined();
            expect(parsedClaims.access_token?.xms_cc).toBeUndefined();
        });
    });

    describe("updateTokenEndpointAuthority", () => {
        it.each([
            ["login.microsoftonline.us", "login.microsoftonline.us"],
            ["login.chinacloudapi.cn", "login.chinacloudapi.cn"],
            ["LOGIN.MICROSOFTONLINE.US", "login.microsoftonline.us"],
            ["login-us.microsoftonline.com", "login-us.microsoftonline.com"],
            ["login.sovcloud-identity.fr", "login.sovcloud-identity.fr"],
        ])(
            "accepts valid trusted Microsoft cloud hostname %p and updates authority and token endpoint",
            async (validHost, normalizedHost) => {
                const config: ClientConfiguration =
                    await ClientTestUtils.createTestClientConfiguration();
                const client = new AuthorizationCodeClient(
                    config,
                    stubPerformanceClient
                );
                const originalTenant = client.authority.tenant;
                const expectedAuthorityUri = `https://${normalizedHost}/${originalTenant}/`;
                const expectedTokenEndpoint = `${expectedAuthorityUri}oauth2/v2.0/token`;
                const mockDiscoveredAuthority = {
                    canonicalAuthority: expectedAuthorityUri,
                    tenant: originalTenant,
                    tokenEndpoint: expectedTokenEndpoint,
                } as unknown as Authority;
                const createDiscoveredInstanceSpy = jest
                    .spyOn(AuthorityFactory, "createDiscoveredInstance")
                    .mockResolvedValue(mockDiscoveredAuthority);

                await (client as any).updateTokenEndpointAuthority(
                    validHost,
                    "test-correlation-id"
                );

                expect(createDiscoveredInstanceSpy).toHaveBeenCalledWith(
                    expectedAuthorityUri,
                    expect.anything(),
                    expect.anything(),
                    expect.anything(),
                    expect.anything(),
                    "test-correlation-id",
                    expect.anything()
                );
                expect(client.authority).toBe(mockDiscoveredAuthority);
                expect(client.authority.tokenEndpoint).toBe(
                    expectedTokenEndpoint
                );
            }
        );

        it("accepts trusted cloud discovery alias resolving to its canonical preferred_network host and explicit default port 443", async () => {
            const config: ClientConfiguration =
                await ClientTestUtils.createTestClientConfiguration();
            const client = new AuthorizationCodeClient(
                config,
                stubPerformanceClient
            );
            const originalTenant = client.authority.tenant;
            const canonicalTokenEndpoint = `https://login.microsoftonline.com:443/${originalTenant}/oauth2/v2.0/token`;
            const mockDiscoveredAuthority = {
                canonicalAuthority: `https://login.microsoftonline.com/${originalTenant}/`,
                tenant: originalTenant,
                tokenEndpoint: canonicalTokenEndpoint,
            } as unknown as Authority;
            jest.spyOn(
                AuthorityFactory,
                "createDiscoveredInstance"
            ).mockResolvedValue(mockDiscoveredAuthority);

            await (client as any).updateTokenEndpointAuthority(
                "login.windows.net",
                "test-correlation-id"
            );

            expect(client.authority).toBe(mockDiscoveredAuthority);
        });

        it("accepts isolated cloud host and alias configured via cloudDiscoveryMetadata", async () => {
            const config: ClientConfiguration =
                await ClientTestUtils.createTestClientConfiguration();
            config.authOptions.authority.options.cloudDiscoveryMetadata =
                JSON.stringify({
                    tenant_discovery_endpoint:
                        "https://login.microsoftonline.microsoft.scloud/common/v2.0/.well-known/openid-configuration",
                    metadata: [
                        {
                            preferred_network:
                                "login.microsoftonline.microsoft.scloud",
                            preferred_cache:
                                "login.microsoftonline.microsoft.scloud",
                            aliases: [
                                "login.microsoftonline.microsoft.scloud",
                                "login.microsoft.scloud",
                            ],
                        },
                    ],
                });
            const client = new AuthorizationCodeClient(
                config,
                stubPerformanceClient
            );
            const originalTenant = client.authority.tenant;
            const mockDiscoveredAuthority = {
                canonicalAuthority: `https://login.microsoftonline.microsoft.scloud/${originalTenant}/`,
                tenant: originalTenant,
                tokenEndpoint: `https://login.microsoftonline.microsoft.scloud/${originalTenant}/oauth2/v2.0/token`,
            } as unknown as Authority;
            jest.spyOn(
                AuthorityFactory,
                "createDiscoveredInstance"
            ).mockResolvedValue(mockDiscoveredAuthority);

            await (client as any).updateTokenEndpointAuthority(
                "login.microsoft.scloud",
                "test-correlation-id"
            );

            expect(client.authority).toBe(mockDiscoveredAuthority);
        });

        it("rejects cross-cloud tokenEndpoint mismatch for host configured via cloudDiscoveryMetadata", async () => {
            const config: ClientConfiguration =
                await ClientTestUtils.createTestClientConfiguration();
            config.authOptions.authority.options.cloudDiscoveryMetadata =
                JSON.stringify({
                    tenant_discovery_endpoint:
                        "https://login.microsoftonline.microsoft.scloud/common/v2.0/.well-known/openid-configuration",
                    metadata: [
                        {
                            preferred_network:
                                "login.microsoftonline.microsoft.scloud",
                            preferred_cache:
                                "login.microsoftonline.microsoft.scloud",
                            aliases: [
                                "login.microsoftonline.microsoft.scloud",
                                "login.microsoft.scloud",
                            ],
                        },
                    ],
                });
            const client = new AuthorizationCodeClient(
                config,
                stubPerformanceClient
            );
            const originalAuthority = client.authority;
            const mockDiscoveredAuthority = {
                canonicalAuthority: `https://login.microsoftonline.microsoft.scloud/${originalAuthority.tenant}/`,
                tenant: originalAuthority.tenant,
                tokenEndpoint: `https://login.microsoftonline.com/${originalAuthority.tenant}/oauth2/v2.0/token`,
            } as unknown as Authority;
            jest.spyOn(
                AuthorityFactory,
                "createDiscoveredInstance"
            ).mockResolvedValue(mockDiscoveredAuthority);

            await expect(
                (client as any).updateTokenEndpointAuthority(
                    "login.microsoft.scloud",
                    "test-correlation-id"
                )
            ).rejects.toMatchObject({
                errorCode: ClientAuthErrorCodes.endpointResolutionError,
                correlationId: "test-correlation-id",
            });
            expect(client.authority).toBe(originalAuthority);
        });

        it.each([
            [
                "login.microsoftonline.eaglex.ic.gov",
                "login.microsoftonline.eaglex.ic.gov",
            ],
            ["https://login.isolated.gov/common/", "login.isolated.gov"],
        ])(
            "accepts isolated cloud host configured via knownAuthorities (%p)",
            async (knownAuthorityEntry, hostName) => {
                const config: ClientConfiguration =
                    await ClientTestUtils.createTestClientConfiguration();
                config.authOptions.authority.options.knownAuthorities = [
                    knownAuthorityEntry,
                ];
                const client = new AuthorizationCodeClient(
                    config,
                    stubPerformanceClient
                );
                const originalTenant = client.authority.tenant;
                const mockDiscoveredAuthority = {
                    canonicalAuthority: `https://${hostName}/${originalTenant}/`,
                    tenant: originalTenant,
                    tokenEndpoint: `https://${hostName}/${originalTenant}/oauth2/v2.0/token`,
                } as unknown as Authority;
                jest.spyOn(
                    AuthorityFactory,
                    "createDiscoveredInstance"
                ).mockResolvedValue(mockDiscoveredAuthority);

                await (client as any).updateTokenEndpointAuthority(
                    hostName,
                    "test-correlation-id"
                );

                expect(client.authority).toBe(mockDiscoveredAuthority);
            }
        );

        it.each([
            ["http://login.isolated.gov", "login.isolated.gov"],
            ["https://login.isolated.gov:8443", "login.isolated.gov"],
        ])(
            "ignores insecure or non-443 knownAuthorities entry %p",
            async (knownAuthorityEntry, hostName) => {
                const config: ClientConfiguration =
                    await ClientTestUtils.createTestClientConfiguration();
                config.authOptions.authority.options.knownAuthorities = [
                    knownAuthorityEntry,
                ];
                const client = new AuthorizationCodeClient(
                    config,
                    stubPerformanceClient
                );
                const createDiscoveredInstanceSpy = jest.spyOn(
                    AuthorityFactory,
                    "createDiscoveredInstance"
                );

                await expect(
                    (client as any).updateTokenEndpointAuthority(
                        hostName,
                        "test-correlation-id"
                    )
                ).rejects.toMatchObject({
                    errorCode: ClientAuthErrorCodes.endpointResolutionError,
                    correlationId: "test-correlation-id",
                });
                expect(createDiscoveredInstanceSpy).not.toHaveBeenCalled();
            }
        );

        it("accepts isolated cloud host matching the initial authority or its discovered aliases even when listed in knownAuthorities", async () => {
            const config: ClientConfiguration =
                await ClientTestUtils.createTestClientConfiguration();
            config.authOptions.authority.options.knownAuthorities = [
                "login.isolated.gov",
                "login-alias.isolated.gov",
            ];
            const client = new AuthorizationCodeClient(
                config,
                stubPerformanceClient
            );
            const originalTenant = client.authority.tenant;
            (client as any).authority = {
                canonicalAuthority: `https://login.isolated.gov/${originalTenant}/`,
                hostnameAndPort: "login.isolated.gov",
                tenant: originalTenant,
                options: config.authOptions.authority.options,
                discoveryComplete: () => true,
                isAlias: (host: string) =>
                    host === "login.isolated.gov" ||
                    host === "login-alias.isolated.gov",
            } as unknown as Authority;
            const mockDiscoveredAuthority = {
                canonicalAuthority: `https://login.isolated.gov/${originalTenant}/`,
                tenant: originalTenant,
                tokenEndpoint: `https://login.isolated.gov/${originalTenant}/oauth2/v2.0/token`,
            } as unknown as Authority;
            jest.spyOn(
                AuthorityFactory,
                "createDiscoveredInstance"
            ).mockResolvedValue(mockDiscoveredAuthority);

            await (client as any).updateTokenEndpointAuthority(
                "login-alias.isolated.gov",
                "test-correlation-id"
            );

            expect(client.authority).toBe(mockDiscoveredAuthority);
        });

        it("does not cache or allow reuse of rejected network-discovered token endpoints", async () => {
            const config: ClientConfiguration =
                await ClientTestUtils.createTestClientConfiguration();
            config.authOptions.authority.options.knownAuthorities = [
                "login.isolated.gov",
            ];
            const client = new AuthorizationCodeClient(
                config,
                stubPerformanceClient
            );
            const originalAuthority = client.authority;
            const originalTenant = originalAuthority.tenant;
            const networkInterface = config.networkInterface!;
            const storageInterface = config.storageInterface!;
            const sendGetRequestSpy = jest
                .spyOn(networkInterface, "sendGetRequestAsync")
                .mockResolvedValueOnce({
                    headers: {},
                    status: 200,
                    body: {
                        token_endpoint:
                            "https://evil.com/{tenantid}/oauth2/v2.0/token",
                        jwks_uri:
                            "https://login.isolated.gov/{tenantid}/discovery/v2.0/keys",
                        issuer: "https://login.isolated.gov/{tenantid}/v2.0",
                        authorization_endpoint:
                            "https://login.isolated.gov/{tenantid}/oauth2/v2.0/authorize",
                        end_session_endpoint:
                            "https://login.isolated.gov/{tenantid}/oauth2/v2.0/logout",
                    },
                })
                .mockResolvedValueOnce({
                    headers: {},
                    status: 200,
                    body: {
                        token_endpoint:
                            "https://login.isolated.gov/{tenantid}/oauth2/v2.0/token",
                        jwks_uri:
                            "https://login.isolated.gov/{tenantid}/discovery/v2.0/keys",
                        issuer: "https://login.isolated.gov/{tenantid}/v2.0",
                        authorization_endpoint:
                            "https://login.isolated.gov/{tenantid}/oauth2/v2.0/authorize",
                        end_session_endpoint:
                            "https://login.isolated.gov/{tenantid}/oauth2/v2.0/logout",
                    },
                });

            await expect(
                (client as any).updateTokenEndpointAuthority(
                    "login.isolated.gov",
                    "test-correlation-id"
                )
            ).rejects.toMatchObject({
                errorCode: ClientAuthErrorCodes.endpointResolutionError,
                correlationId: "test-correlation-id",
            });

            expect(client.authority).toBe(originalAuthority);
            expect(
                storageInterface.getAuthorityMetadataByAlias(
                    "login.isolated.gov",
                    "test-correlation-id"
                )
            ).toBeNull();

            // A subsequent non-instance-aware discovery must not reuse the rejected endpoint from cache
            const subsequentAuthority =
                await AuthorityFactory.createDiscoveredInstance(
                    `https://login.isolated.gov/${originalTenant}/`,
                    networkInterface,
                    storageInterface,
                    config.authOptions.authority.options,
                    client.logger,
                    "test-correlation-id-2",
                    stubPerformanceClient
                );
            expect(sendGetRequestSpy).toHaveBeenCalledTimes(2);
            expect(subsequentAuthority.tokenEndpoint).toBe(
                `https://login.isolated.gov/${originalTenant}/oauth2/v2.0/token`
            );
        });

        it("commits network-discovered authority metadata to shared cache after validation succeeds", async () => {
            const config: ClientConfiguration =
                await ClientTestUtils.createTestClientConfiguration();
            config.authOptions.authority.options.knownAuthorities = [
                "login.isolated.gov",
            ];
            const client = new AuthorizationCodeClient(
                config,
                stubPerformanceClient
            );
            const originalTenant = client.authority.tenant;
            const networkInterface = config.networkInterface!;
            const storageInterface = config.storageInterface!;
            jest.spyOn(
                networkInterface,
                "sendGetRequestAsync"
            ).mockResolvedValueOnce({
                headers: {},
                status: 200,
                body: {
                    token_endpoint:
                        "https://login.isolated.gov/{tenantid}/oauth2/v2.0/token",
                    jwks_uri:
                        "https://login.isolated.gov/{tenantid}/discovery/v2.0/keys",
                    issuer: "https://login.isolated.gov/{tenantid}/v2.0",
                    authorization_endpoint:
                        "https://login.isolated.gov/{tenantid}/oauth2/v2.0/authorize",
                    end_session_endpoint:
                        "https://login.isolated.gov/{tenantid}/oauth2/v2.0/logout",
                },
            });

            await (client as any).updateTokenEndpointAuthority(
                "login.isolated.gov",
                "test-correlation-id"
            );

            expect(client.authority.tokenEndpoint).toBe(
                `https://login.isolated.gov/${originalTenant}/oauth2/v2.0/token`
            );
            const cachedMetadata = storageInterface.getAuthorityMetadataByAlias(
                "login.isolated.gov",
                "test-correlation-id"
            );
            expect(cachedMetadata?.token_endpoint).toBe(
                "https://login.isolated.gov/{tenantid}/oauth2/v2.0/token"
            );
        });

        it("fails closed for untrusted host when cloudDiscoveryMetadata is malformed JSON", async () => {
            const config: ClientConfiguration =
                await ClientTestUtils.createTestClientConfiguration();
            config.authOptions.authority.options.cloudDiscoveryMetadata =
                "{not-valid-json";
            const client = new AuthorizationCodeClient(
                config,
                stubPerformanceClient
            );
            const createDiscoveredInstanceSpy = jest.spyOn(
                AuthorityFactory,
                "createDiscoveredInstance"
            );

            await expect(
                (client as any).updateTokenEndpointAuthority(
                    "evil.com",
                    "test-correlation-id"
                )
            ).rejects.toMatchObject({
                errorCode: ClientAuthErrorCodes.endpointResolutionError,
                correlationId: "test-correlation-id",
            });
            expect(createDiscoveredInstanceSpy).not.toHaveBeenCalled();
        });

        it.each([
            "evil.com",
            "evil-login.microsoftonline.com",
            "login.microsoftonline.com.evil.com",
            "https://login.microsoftonline.us",
            "https://login.microsoftonline.us:443",
        ])(
            "rejects untrusted or spoofed cloudInstanceHostName %p without invoking createDiscoveredInstance or mutating authority",
            async (untrustedHost) => {
                const config: ClientConfiguration =
                    await ClientTestUtils.createTestClientConfiguration();
                const client = new AuthorizationCodeClient(
                    config,
                    stubPerformanceClient
                );
                const originalAuthority = client.authority;
                const createDiscoveredInstanceSpy = jest.spyOn(
                    AuthorityFactory,
                    "createDiscoveredInstance"
                );
                await expect(
                    (client as any).updateTokenEndpointAuthority(
                        untrustedHost,
                        "test-correlation-id"
                    )
                ).rejects.toMatchObject({
                    errorCode: ClientAuthErrorCodes.endpointResolutionError,
                    correlationId: "test-correlation-id",
                });
                expect(createDiscoveredInstanceSpy).not.toHaveBeenCalled();
                expect(client.authority).toBe(originalAuthority);
            }
        );

        it.each([
            "https://evil.com/common/oauth2/v2.0/token",
            "http://login.microsoftonline.us/common/oauth2/v2.0/token",
            "https://login.microsoftonline.us:8443/common/oauth2/v2.0/token",
            "https://login.microsoftonline.com/common/oauth2/v2.0/token",
        ])(
            "rejects invalid or mismatched resolved tokenEndpoint %p without mutating authority",
            async (badTokenEndpoint) => {
                const config: ClientConfiguration =
                    await ClientTestUtils.createTestClientConfiguration();
                const client = new AuthorizationCodeClient(
                    config,
                    stubPerformanceClient
                );
                const originalAuthority = client.authority;
                const mockDiscoveredAuthority = {
                    canonicalAuthority:
                        "https://login.microsoftonline.us/common/",
                    tenant: originalAuthority.tenant,
                    tokenEndpoint: badTokenEndpoint,
                } as unknown as Authority;
                jest.spyOn(
                    AuthorityFactory,
                    "createDiscoveredInstance"
                ).mockResolvedValue(mockDiscoveredAuthority);

                await expect(
                    (client as any).updateTokenEndpointAuthority(
                        "login.microsoftonline.us",
                        "test-correlation-id"
                    )
                ).rejects.toMatchObject({
                    errorCode: ClientAuthErrorCodes.endpointResolutionError,
                    correlationId: "test-correlation-id",
                });
                expect(client.authority).toBe(originalAuthority);
            }
        );

        it("fails closed when global URL parser is unavailable", async () => {
            const config: ClientConfiguration =
                await ClientTestUtils.createTestClientConfiguration();
            const client = new AuthorizationCodeClient(
                config,
                stubPerformanceClient
            );
            const originalUrl = globalThis.URL;
            const createDiscoveredInstanceSpy = jest.spyOn(
                AuthorityFactory,
                "createDiscoveredInstance"
            );
            try {
                (globalThis as any).URL = undefined;
                await expect(
                    (client as any).updateTokenEndpointAuthority(
                        "login.microsoftonline.us",
                        "test-correlation-id"
                    )
                ).rejects.toMatchObject({
                    errorCode: ClientAuthErrorCodes.endpointResolutionError,
                    correlationId: "test-correlation-id",
                });
                expect(createDiscoveredInstanceSpy).not.toHaveBeenCalled();
            } finally {
                globalThis.URL = originalUrl;
            }
        });

        it("rejects untrusted cloud_instance_host_name in acquireToken without sending token POST", async () => {
            const config: ClientConfiguration =
                await ClientTestUtils.createTestClientConfiguration();
            config.authOptions.instanceAware = true;
            const client = new AuthorizationCodeClient(
                config,
                stubPerformanceClient
            );
            const createDiscoveredInstanceSpy = jest.spyOn(
                AuthorityFactory,
                "createDiscoveredInstance"
            );
            const executePostSpy = jest.spyOn(
                TokenProtocol,
                "executePostToTokenEndpoint"
            );

            await expect(
                client.acquireToken(
                    {
                        redirectUri: TEST_URIS.TEST_REDIR_URI,
                        scopes: ["User.Read"],
                        code: "secret-auth-code",
                        codeVerifier: "secret-pkce-verifier",
                        correlationId: RANDOM_TEST_GUID,
                        authenticationScheme:
                            Constants.AuthenticationScheme.BEARER,
                        authority: TEST_CONFIG.validAuthority,
                    },
                    0,
                    {
                        code: "secret-auth-code",
                        cloud_instance_host_name:
                            "login.microsoftonline.com.evil.com",
                    }
                )
            ).rejects.toMatchObject({
                errorCode: ClientAuthErrorCodes.endpointResolutionError,
                correlationId: RANDOM_TEST_GUID,
            });
            expect(createDiscoveredInstanceSpy).not.toHaveBeenCalled();
            expect(executePostSpy).not.toHaveBeenCalled();
        });

        it.each([
            "",
            "   ",
            "evil.com/path",
            "evil.com\\path",
            "evil.com?foo=bar",
            "evil.com#frag",
            "user@evil.com",
            "evil.com:443",
            "evil.com%2fpath",
            "evil.com%3ffoo",
            "evil.com%23frag",
            "evil.com%40host",
            "evil .com",
            "127.0.0.1",
            "0x7f000001",
            "0x100000000",
            "[::1]",
        ])(
            "rejects invalid cloudInstanceHostName %p without invoking createDiscoveredInstance",
            async (invalidHost) => {
                const config: ClientConfiguration =
                    await ClientTestUtils.createTestClientConfiguration();
                const client = new AuthorizationCodeClient(
                    config,
                    stubPerformanceClient
                );
                const createDiscoveredInstanceSpy = jest.spyOn(
                    AuthorityFactory,
                    "createDiscoveredInstance"
                );
                await expect(
                    (client as any).updateTokenEndpointAuthority(
                        invalidHost,
                        "test-correlation-id"
                    )
                ).rejects.toMatchObject({
                    errorCode: ClientAuthErrorCodes.endpointResolutionError,
                    correlationId: "test-correlation-id",
                });
                expect(createDiscoveredInstanceSpy).not.toHaveBeenCalled();
            }
        );
    });
});
