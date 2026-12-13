import { Authority } from "../../src/authority/Authority.js";
import { AuthOptions } from "../../src/config/ClientConfiguration.js";
import { CommonAuthorizationUrlRequest } from "../../src/request/CommonAuthorizationUrlRequest.js";
import * as Constants from "../../src/utils/Constants.js";
import { getDiscoveredAuthority } from "../client/ClientTestUtils.js";
import {
    DEFAULT_OPENID_CONFIG_RESPONSE,
    RANDOM_TEST_GUID,
    TEST_ACCOUNT_INFO,
    TEST_CONFIG,
    TEST_DATA_CLIENT_INFO,
    TEST_STATE_VALUES,
    TEST_URIS,
} from "../test_kit/StringConstants.js";
import * as AADServerParamKeys from "../../src/constants/AADServerParamKeys.js";
import * as AuthorizeProtocol from "../../src/protocol/Authorize.js";
import * as UrlUtils from "../../src/utils/UrlUtils.js";
import { MockPerformanceClient } from "../telemetry/PerformanceClient.spec.js";
import { TokenClaims } from "../../src/account/TokenClaims.js";
import { Logger } from "../../src/logger/Logger.js";
import { AuthError } from "../../src/error/AuthError.js";
import { ServerError } from "../../src/error/ServerError.js";
import { AuthorizeResponse } from "../../src/response/AuthorizeResponse.js";
import { InteractionRequiredAuthError } from "../../src/error/InteractionRequiredAuthError.js";
import {
    ClientAuthError,
    ClientAuthErrorCodes,
} from "../../src/error/ClientAuthError.js";
import * as RequestParameterBuilder from "../../src/request/RequestParameterBuilder.js";

const DEFAULT_OPTIONAL_ID_TOKEN_CLAIMS_WITH_TEST_CLAIMS =
    '{"access_token":{"example_claim":{"values":["example_value"]}},"id_token":{"signin_state":{"essential":false},"login_hint":{"essential":false},"tenant_region_sub_scope":{"essential":false}}}';

describe("Authorize Protocol Tests", () => {
    let authOptions: AuthOptions;
    let authority: Authority;

    beforeEach(async () => {
        jest.spyOn(
            Authority.prototype,
            <any>"getEndpointMetadataFromNetwork"
        ).mockResolvedValue(DEFAULT_OPENID_CONFIG_RESPONSE.body);
        authority = await getDiscoveredAuthority();
        authOptions = {
            clientId: TEST_CONFIG.MSAL_CLIENT_ID,
            authority: authority,
            redirectUri: "https://localhost",
        };
    });

    afterEach(() => {
        jest.restoreAllMocks();
    });

    it("returns the response issuer for OAuth 2.1 profile authorities", () => {
        expect(
            AuthorizeProtocol.getAuthorizationResponseIssuer(authority)
        ).toBe(authority.selfSignedJwtAudience);
    });

    describe("Authorization url creation", () => {
        const basePocdRequest = (): CommonAuthorizationUrlRequest => ({
            authority: TEST_CONFIG.validAuthority,
            responseMode: Constants.ResponseMode.QUERY,
            redirectUri: TEST_URIS.TEST_REDIRECT_URI_LOCALHOST,
            nonce: RANDOM_TEST_GUID,
            state: TEST_CONFIG.STATE,
            scopes: TEST_CONFIG.DEFAULT_SCOPES,
            codeChallenge: TEST_CONFIG.TEST_CHALLENGE,
            codeChallengeMethod: Constants.S256_CODE_CHALLENGE_METHOD,
            correlationId: RANDOM_TEST_GUID,
            authenticationScheme: Constants.AuthenticationScheme.BEARER,
        });

        it("adds pocd=1 when popupOriginCheckDone is set", async () => {
            const params =
                AuthorizeProtocol.getStandardAuthorizeRequestParameters(
                    authOptions,
                    { ...basePocdRequest(), popupOriginCheckDone: true },
                    new Logger({})
                );
            const loginUrl = AuthorizeProtocol.getAuthorizeUrl(
                authority,
                params
            );
            expect(
                loginUrl.includes(
                    `${AADServerParamKeys.POPUP_ORIGIN_CHECK_DONE}=1`
                )
            ).toBe(true);
        });

        it.each([false, undefined])(
            "omits pocd entirely when popupOriginCheckDone is %s",
            async (popupOriginCheckDone) => {
                const params =
                    AuthorizeProtocol.getStandardAuthorizeRequestParameters(
                        authOptions,
                        { ...basePocdRequest(), popupOriginCheckDone },
                        new Logger({})
                    );
                const loginUrl = AuthorizeProtocol.getAuthorizeUrl(
                    authority,
                    params
                );
                /*
                 * A negative result is signalled by omission, not pocd=0, so
                 * the STS default (apply COOP) applies and older library
                 * versions stay compatible.
                 */
                expect(
                    loginUrl.includes(
                        AADServerParamKeys.POPUP_ORIGIN_CHECK_DONE
                    )
                ).toBe(false);
            }
        );

        it("Creates an authorization url with default parameters", async () => {
            const authCodeUrlRequest: CommonAuthorizationUrlRequest = {
                authority: TEST_CONFIG.validAuthority,
                responseMode: Constants.ResponseMode.QUERY,
                redirectUri: TEST_URIS.TEST_REDIRECT_URI_LOCALHOST,
                nonce: RANDOM_TEST_GUID,
                state: TEST_CONFIG.STATE,
                scopes: TEST_CONFIG.DEFAULT_SCOPES,
                codeChallenge: TEST_CONFIG.TEST_CHALLENGE,
                codeChallengeMethod: Constants.S256_CODE_CHALLENGE_METHOD,
                correlationId: RANDOM_TEST_GUID,
                authenticationScheme: Constants.AuthenticationScheme.BEARER,
            };
            const params =
                AuthorizeProtocol.getStandardAuthorizeRequestParameters(
                    authOptions,
                    authCodeUrlRequest,
                    new Logger({})
                );
            const loginUrl = AuthorizeProtocol.getAuthorizeUrl(
                authority,
                params
            );
            expect(loginUrl.includes(Constants.DEFAULT_AUTHORITY)).toBe(true);
            expect(loginUrl.includes(authority.authorizationEndpoint)).toBe(
                true
            );
            expect(
                loginUrl.includes(
                    `${AADServerParamKeys.SCOPE}=${Constants.OPENID_SCOPE}%20${Constants.PROFILE_SCOPE}%20${Constants.OFFLINE_ACCESS_SCOPE}`
                )
            ).toBe(true);
            expect(
                loginUrl.includes(
                    `${AADServerParamKeys.CLIENT_ID}=${TEST_CONFIG.MSAL_CLIENT_ID}`
                )
            ).toBe(true);
            expect(
                loginUrl.includes(
                    `${AADServerParamKeys.REDIRECT_URI}=${encodeURIComponent(
                        TEST_URIS.TEST_REDIRECT_URI_LOCALHOST
                    )}`
                )
            ).toBe(true);
            expect(
                loginUrl.includes(
                    `${AADServerParamKeys.RESPONSE_MODE}=${encodeURIComponent(
                        Constants.ResponseMode.QUERY
                    )}`
                )
            ).toBe(true);
            expect(loginUrl.includes(`${AADServerParamKeys.CLI_DATA}=1`)).toBe(
                true
            );
        });

        it("Creates an authorization url passing in optional parameters", async () => {
            const authCodeUrlRequest: CommonAuthorizationUrlRequest = {
                redirectUri: TEST_URIS.TEST_REDIRECT_URI_LOCALHOST,
                scopes: [
                    ...TEST_CONFIG.DEFAULT_GRAPH_SCOPE,
                    ...TEST_CONFIG.DEFAULT_SCOPES,
                ],
                authority: TEST_CONFIG.validAuthority,
                responseMode: Constants.ResponseMode.FORM_POST,
                codeChallenge: TEST_CONFIG.TEST_CHALLENGE,
                codeChallengeMethod: TEST_CONFIG.CODE_CHALLENGE_METHOD,
                state: TEST_CONFIG.STATE,
                prompt: Constants.PromptValue.LOGIN,
                loginHint: TEST_CONFIG.LOGIN_HINT,
                domainHint: TEST_CONFIG.DOMAIN_HINT,
                claims: TEST_CONFIG.CLAIMS,
                nonce: TEST_CONFIG.NONCE,
                correlationId: RANDOM_TEST_GUID,
                authenticationScheme: Constants.AuthenticationScheme.BEARER,
            };
            const params =
                AuthorizeProtocol.getStandardAuthorizeRequestParameters(
                    authOptions,
                    authCodeUrlRequest,
                    new Logger({})
                );
            const loginUrl = AuthorizeProtocol.getAuthorizeUrl(
                authority,
                params
            );
            expect(loginUrl.includes(TEST_CONFIG.validAuthority)).toBe(true);
            expect(loginUrl.includes(authority.authorizationEndpoint)).toBe(
                true
            );
            expect(
                loginUrl.includes(
                    `${AADServerParamKeys.SCOPE}=${TEST_CONFIG.DEFAULT_GRAPH_SCOPE}%20${Constants.OPENID_SCOPE}%20${Constants.PROFILE_SCOPE}%20${Constants.OFFLINE_ACCESS_SCOPE}`
                )
            ).toBe(true);
            expect(
                loginUrl.includes(
                    `${AADServerParamKeys.CLIENT_ID}=${TEST_CONFIG.MSAL_CLIENT_ID}`
                )
            ).toBe(true);
            expect(
                loginUrl.includes(
                    `${AADServerParamKeys.REDIRECT_URI}=${encodeURIComponent(
                        TEST_URIS.TEST_REDIRECT_URI_LOCALHOST
                    )}`
                )
            ).toBe(true);
            expect(
                loginUrl.includes(
                    `${AADServerParamKeys.RESPONSE_MODE}=${encodeURIComponent(
                        Constants.ResponseMode.FORM_POST
                    )}`
                )
            ).toBe(true);
            expect(
                loginUrl.includes(
                    `${AADServerParamKeys.STATE}=${encodeURIComponent(
                        TEST_CONFIG.STATE
                    )}`
                )
            ).toBe(true);
            expect(
                loginUrl.includes(
                    `${AADServerParamKeys.PROMPT}=${Constants.PromptValue.LOGIN}`
                )
            ).toBe(true);
            expect(
                loginUrl.includes(
                    `${AADServerParamKeys.NONCE}=${encodeURIComponent(
                        TEST_CONFIG.NONCE
                    )}`
                )
            ).toBe(true);
            expect(
                loginUrl.includes(
                    `${AADServerParamKeys.LOGIN_HINT}=${encodeURIComponent(
                        TEST_CONFIG.LOGIN_HINT
                    )}`
                )
            ).toBe(true);
            expect(
                loginUrl.includes(
                    `${AADServerParamKeys.DOMAIN_HINT}=${encodeURIComponent(
                        TEST_CONFIG.DOMAIN_HINT
                    )}`
                )
            ).toBe(true);
            expect(
                loginUrl.includes(
                    `${AADServerParamKeys.CLAIMS}=${encodeURIComponent(
                        DEFAULT_OPTIONAL_ID_TOKEN_CLAIMS_WITH_TEST_CLAIMS
                    )}`
                )
            ).toBe(true);
        });

        it("Adds CCS entry if loginHint is provided", async () => {
            const mockPerfClient = new MockPerformanceClient();
            let resEvents;
            mockPerfClient.addPerformanceCallback((events) => {
                resEvents = events;
            });

            const authCodeUrlRequest: CommonAuthorizationUrlRequest = {
                redirectUri: TEST_URIS.TEST_REDIRECT_URI_LOCALHOST,
                scopes: [
                    ...TEST_CONFIG.DEFAULT_GRAPH_SCOPE,
                    ...TEST_CONFIG.DEFAULT_SCOPES,
                ],
                nonce: RANDOM_TEST_GUID,
                state: TEST_CONFIG.STATE,
                loginHint: TEST_CONFIG.LOGIN_HINT,
                prompt: Constants.PromptValue.LOGIN,
                correlationId: RANDOM_TEST_GUID,
                authenticationScheme: Constants.AuthenticationScheme.BEARER,
                authority: TEST_CONFIG.validAuthority,
                responseMode: Constants.ResponseMode.FRAGMENT,
            };
            const rootMeasurement = mockPerfClient.startMeasurement(
                "root-measurement",
                authCodeUrlRequest.correlationId
            );
            const params =
                AuthorizeProtocol.getStandardAuthorizeRequestParameters(
                    authOptions,
                    authCodeUrlRequest,
                    new Logger({}),
                    mockPerfClient
                );
            const loginUrl = AuthorizeProtocol.getAuthorizeUrl(
                authority,
                params
            );
            expect(
                loginUrl.includes(
                    `${AADServerParamKeys.LOGIN_HINT}=${encodeURIComponent(
                        TEST_CONFIG.LOGIN_HINT
                    )}`
                )
            ).toBe(true);
            expect(
                loginUrl.includes(
                    `${Constants.HeaderNames.CCS_HEADER}=${encodeURIComponent(
                        `UPN:${TEST_CONFIG.LOGIN_HINT}`
                    )}`
                )
            ).toBe(true);
            rootMeasurement.end({ success: true });
            // @ts-ignore
            const event = resEvents[0];
            expect(event.loginHintFromRequest).toBeTruthy();
            expect(event.loginHintFromUpn).toBeFalsy();
            expect(event.loginHintFromClaim).toBeFalsy();
        });

        it("Adds CCS entry if account is provided", async () => {
            const testAccount = TEST_ACCOUNT_INFO;
            // @ts-ignore
            const testTokenClaims: Required<
                Omit<
                    TokenClaims,
                    | "home_oid"
                    | "upn"
                    | "cloud_instance_host_name"
                    | "cnf"
                    | "emails"
                    | "login_hint"
                >
            > = {
                ver: "2.0",
                iss: `${TEST_URIS.DEFAULT_INSTANCE}9188040d-6c67-4c5b-b112-36a304b66dad/v2.0`,
                sub: "AAAAAAAAAAAAAAAAAAAAAIkzqFVrSaSaFHy782bbtaQ",
                exp: 1536361411,
                name: "Abe Lincoln",
                preferred_username: "AbeLi@microsoft.com",
                oid: "00000000-0000-0000-66f3-3332eca7ea81",
                tid: "3338040d-6c67-4c5b-b112-36a304b66dad",
                nonce: "123523",
                sid: "testSid",
            };

            const accountInfoNoLoginHint = {
                ...testAccount,
                loginHint: undefined,
                idTokenClaims: testTokenClaims,
            };

            const authCodeUrlRequest: CommonAuthorizationUrlRequest = {
                redirectUri: TEST_URIS.TEST_REDIRECT_URI_LOCALHOST,
                scopes: [
                    ...TEST_CONFIG.DEFAULT_GRAPH_SCOPE,
                    ...TEST_CONFIG.DEFAULT_SCOPES,
                ],
                account: accountInfoNoLoginHint,
                nonce: RANDOM_TEST_GUID,
                state: TEST_CONFIG.STATE,
                prompt: Constants.PromptValue.NONE,
                correlationId: RANDOM_TEST_GUID,
                authenticationScheme: Constants.AuthenticationScheme.BEARER,
                authority: TEST_CONFIG.validAuthority,
                responseMode: Constants.ResponseMode.FRAGMENT,
            };
            const params =
                AuthorizeProtocol.getStandardAuthorizeRequestParameters(
                    authOptions,
                    authCodeUrlRequest,
                    new Logger({})
                );
            const loginUrl = AuthorizeProtocol.getAuthorizeUrl(
                authority,
                params
            );
            expect(
                loginUrl.includes(
                    `${AADServerParamKeys.SID}=${encodeURIComponent(
                        testTokenClaims.sid
                    )}`
                )
            ).toBe(true);
            expect(
                loginUrl.includes(
                    `${Constants.HeaderNames.CCS_HEADER}=${encodeURIComponent(
                        `Oid:${TEST_DATA_CLIENT_INFO.TEST_UID}@${TEST_DATA_CLIENT_INFO.TEST_UTID}`
                    )}`
                )
            ).toBe(true);
        });

        it("prefers login_hint claim over sid/upn if both provided", async () => {
            const mockPerfClient = new MockPerformanceClient();
            let resEvents;
            mockPerfClient.addPerformanceCallback((events) => {
                resEvents = events;
            });
            const testAccount = {
                ...TEST_ACCOUNT_INFO,
                loginHint: "opaque-login-hint-claim",
            };
            // @ts-ignore
            const testTokenClaims: Required<
                Omit<
                    TokenClaims,
                    | "home_oid"
                    | "upn"
                    | "cloud_instance_host_name"
                    | "cnf"
                    | "emails"
                >
            > = {
                ver: "2.0",
                iss: `${TEST_URIS.DEFAULT_INSTANCE}9188040d-6c67-4c5b-b112-36a304b66dad/v2.0`,
                sub: "AAAAAAAAAAAAAAAAAAAAAIkzqFVrSaSaFHy782bbtaQ",
                exp: 1536361411,
                name: "Abe Lincoln",
                preferred_username: "AbeLi@microsoft.com",
                oid: "00000000-0000-0000-66f3-3332eca7ea81",
                tid: "3338040d-6c67-4c5b-b112-36a304b66dad",
                nonce: "123523",
                sid: "testSid",
                login_hint: "opaque-login-hint-claim",
            };

            const authCodeUrlRequest: CommonAuthorizationUrlRequest = {
                redirectUri: TEST_URIS.TEST_REDIRECT_URI_LOCALHOST,
                scopes: [
                    ...TEST_CONFIG.DEFAULT_GRAPH_SCOPE,
                    ...TEST_CONFIG.DEFAULT_SCOPES,
                ],
                account: {
                    ...testAccount,
                    idTokenClaims: testTokenClaims,
                },
                nonce: RANDOM_TEST_GUID,
                state: TEST_CONFIG.STATE,
                prompt: Constants.PromptValue.NONE,
                correlationId: RANDOM_TEST_GUID,
                authenticationScheme: Constants.AuthenticationScheme.BEARER,
                authority: TEST_CONFIG.validAuthority,
                responseMode: Constants.ResponseMode.FRAGMENT,
            };
            const rootMeasurement = mockPerfClient.startMeasurement(
                "root-measurement",
                authCodeUrlRequest.correlationId
            );
            const params =
                AuthorizeProtocol.getStandardAuthorizeRequestParameters(
                    authOptions,
                    authCodeUrlRequest,
                    new Logger({}),
                    mockPerfClient
                );
            const loginUrl = AuthorizeProtocol.getAuthorizeUrl(
                authority,
                params
            );
            expect(
                loginUrl.includes(
                    `${AADServerParamKeys.SID}=${encodeURIComponent(
                        testTokenClaims.sid
                    )}`
                )
            ).toBe(false);
            expect(
                loginUrl.includes(
                    `${AADServerParamKeys.LOGIN_HINT}=${encodeURIComponent(
                        testTokenClaims.login_hint
                    )}`
                )
            ).toBe(true);
            expect(
                loginUrl.includes(
                    `${Constants.HeaderNames.CCS_HEADER}=${encodeURIComponent(
                        `Oid:${TEST_DATA_CLIENT_INFO.TEST_UID}@${TEST_DATA_CLIENT_INFO.TEST_UTID}`
                    )}`
                )
            ).toBe(true);

            rootMeasurement.end({ success: true });
            // @ts-ignore
            const event = resEvents[0];
            expect(event.loginHintFromUpn).toBeFalsy();
            expect(event.loginHintFromClaim).toBeTruthy();
            expect(event.loginHintFromRequest).toBeFalsy();
            expect(event.domainHintFromRequest).toBeFalsy();
            expect(event.sidFromClaim).toBeFalsy();
            expect(event.sidFromRequest).toBeFalsy();
        });

        it("skips login_hint claim if domainHint param is set", async () => {
            const mockPerfClient = new MockPerformanceClient();
            let resEvents;
            mockPerfClient.addPerformanceCallback((events) => {
                resEvents = events;
            });
            const testAccount = TEST_ACCOUNT_INFO;
            // @ts-ignore
            const testTokenClaims: Required<
                Omit<
                    TokenClaims,
                    | "home_oid"
                    | "upn"
                    | "cloud_instance_host_name"
                    | "cnf"
                    | "emails"
                >
            > = {
                ver: "2.0",
                iss: `${TEST_URIS.DEFAULT_INSTANCE}9188040d-6c67-4c5b-b112-36a304b66dad/v2.0`,
                sub: "AAAAAAAAAAAAAAAAAAAAAIkzqFVrSaSaFHy782bbtaQ",
                exp: 1536361411,
                name: "Abe Lincoln",
                preferred_username: "AbeLi@microsoft.com",
                oid: "00000000-0000-0000-66f3-3332eca7ea81",
                tid: "3338040d-6c67-4c5b-b112-36a304b66dad",
                nonce: "123523",
                sid: "testSid",
                login_hint: "opaque-login-hint-claim",
            };

            const authCodeUrlRequest: CommonAuthorizationUrlRequest = {
                redirectUri: TEST_URIS.TEST_REDIRECT_URI_LOCALHOST,
                scopes: [
                    ...TEST_CONFIG.DEFAULT_GRAPH_SCOPE,
                    ...TEST_CONFIG.DEFAULT_SCOPES,
                ],
                account: {
                    ...testAccount,
                    idTokenClaims: testTokenClaims,
                },
                nonce: RANDOM_TEST_GUID,
                state: TEST_CONFIG.STATE,
                correlationId: RANDOM_TEST_GUID,
                authenticationScheme: Constants.AuthenticationScheme.BEARER,
                authority: TEST_CONFIG.validAuthority,
                responseMode: Constants.ResponseMode.FRAGMENT,
                domainHint: TEST_CONFIG.DOMAIN_HINT,
            };
            const rootMeasurement = mockPerfClient.startMeasurement(
                "root-measurement",
                authCodeUrlRequest.correlationId
            );
            const params =
                AuthorizeProtocol.getStandardAuthorizeRequestParameters(
                    authOptions,
                    authCodeUrlRequest,
                    new Logger({}),
                    mockPerfClient
                );
            const loginUrl = AuthorizeProtocol.getAuthorizeUrl(
                authority,
                params
            );
            expect(
                loginUrl.includes(
                    `${AADServerParamKeys.SID}=${encodeURIComponent(
                        testTokenClaims.sid
                    )}`
                )
            ).toBe(false);
            expect(
                loginUrl.includes(
                    `${AADServerParamKeys.LOGIN_HINT}=${encodeURIComponent(
                        testAccount.username
                    )}`
                )
            ).toBe(true);
            expect(
                loginUrl.includes(
                    `${AADServerParamKeys.DOMAIN_HINT}=${encodeURIComponent(
                        TEST_CONFIG.DOMAIN_HINT
                    )}`
                )
            ).toBe(true);
            expect(
                loginUrl.includes(
                    `${Constants.HeaderNames.CCS_HEADER}=${encodeURIComponent(
                        `Oid:${TEST_DATA_CLIENT_INFO.TEST_UID}@${TEST_DATA_CLIENT_INFO.TEST_UTID}`
                    )}`
                )
            ).toBe(true);

            rootMeasurement.end({ success: true });
            // @ts-ignore
            const event = resEvents[0];
            expect(event.loginHintFromUpn).toBeTruthy();
            expect(event.loginHintFromClaim).toBeFalsy();
            expect(event.loginHintFromRequest).toBeFalsy();
            expect(event.domainHintFromRequest).toBeTruthy();
            expect(event.sidFromClaim).toBeFalsy();
            expect(event.sidFromRequest).toBeFalsy();
        });

        it("picks up both loginHint and domainHint params", async () => {
            const testAccount = TEST_ACCOUNT_INFO;
            // @ts-ignore
            const testTokenClaims: Required<
                Omit<
                    TokenClaims,
                    | "home_oid"
                    | "upn"
                    | "cloud_instance_host_name"
                    | "cnf"
                    | "emails"
                >
            > = {
                ver: "2.0",
                iss: `${TEST_URIS.DEFAULT_INSTANCE}9188040d-6c67-4c5b-b112-36a304b66dad/v2.0`,
                sub: "AAAAAAAAAAAAAAAAAAAAAIkzqFVrSaSaFHy782bbtaQ",
                exp: 1536361411,
                name: "Abe Lincoln",
                preferred_username: "AbeLi@microsoft.com",
                oid: "00000000-0000-0000-66f3-3332eca7ea81",
                tid: "3338040d-6c67-4c5b-b112-36a304b66dad",
                nonce: "123523",
                sid: "testSid",
                login_hint: "opaque-login-hint-claim",
            };

            const authCodeUrlRequest: CommonAuthorizationUrlRequest = {
                redirectUri: TEST_URIS.TEST_REDIRECT_URI_LOCALHOST,
                scopes: [
                    ...TEST_CONFIG.DEFAULT_GRAPH_SCOPE,
                    ...TEST_CONFIG.DEFAULT_SCOPES,
                ],
                account: {
                    ...testAccount,
                    idTokenClaims: testTokenClaims,
                },
                nonce: RANDOM_TEST_GUID,
                state: TEST_CONFIG.STATE,
                correlationId: RANDOM_TEST_GUID,
                authenticationScheme: Constants.AuthenticationScheme.BEARER,
                authority: TEST_CONFIG.validAuthority,
                responseMode: Constants.ResponseMode.FRAGMENT,
                domainHint: TEST_CONFIG.DOMAIN_HINT,
                loginHint: TEST_CONFIG.LOGIN_HINT,
            };
            const params =
                AuthorizeProtocol.getStandardAuthorizeRequestParameters(
                    authOptions,
                    authCodeUrlRequest,
                    new Logger({})
                );
            const loginUrl = AuthorizeProtocol.getAuthorizeUrl(
                authority,
                params
            );
            expect(
                loginUrl.includes(
                    `${AADServerParamKeys.SID}=${encodeURIComponent(
                        testTokenClaims.sid
                    )}`
                )
            ).toBe(false);
            expect(
                loginUrl.includes(
                    `${AADServerParamKeys.LOGIN_HINT}=${encodeURIComponent(
                        TEST_CONFIG.LOGIN_HINT
                    )}`
                )
            ).toBe(true);
            expect(
                loginUrl.includes(
                    `${AADServerParamKeys.DOMAIN_HINT}=${encodeURIComponent(
                        TEST_CONFIG.DOMAIN_HINT
                    )}`
                )
            ).toBe(true);
        });

        it("Prefers sid over loginHint if both provided and prompt=None", async () => {
            const mockPerfClient = new MockPerformanceClient();
            let resEvents;
            mockPerfClient.addPerformanceCallback((events) => {
                resEvents = events;
            });

            const authCodeUrlRequest: CommonAuthorizationUrlRequest = {
                redirectUri: TEST_URIS.TEST_REDIRECT_URI_LOCALHOST,
                scopes: [
                    ...TEST_CONFIG.DEFAULT_GRAPH_SCOPE,
                    ...TEST_CONFIG.DEFAULT_SCOPES,
                ],
                nonce: RANDOM_TEST_GUID,
                state: TEST_CONFIG.STATE,
                loginHint: TEST_CONFIG.LOGIN_HINT,
                prompt: Constants.PromptValue.NONE,
                sid: TEST_CONFIG.SID,
                correlationId: RANDOM_TEST_GUID,
                authenticationScheme: Constants.AuthenticationScheme.BEARER,
                authority: TEST_CONFIG.validAuthority,
                responseMode: Constants.ResponseMode.FRAGMENT,
            };
            const rootMeasurement = mockPerfClient.startMeasurement(
                "root-measurement",
                authCodeUrlRequest.correlationId
            );
            const params =
                AuthorizeProtocol.getStandardAuthorizeRequestParameters(
                    authOptions,
                    authCodeUrlRequest,
                    new Logger({}),
                    mockPerfClient
                );
            const loginUrl = AuthorizeProtocol.getAuthorizeUrl(
                authority,
                params
            );
            expect(loginUrl).toEqual(
                expect.not.arrayContaining([
                    `${AADServerParamKeys.LOGIN_HINT}=`,
                ])
            );
            expect(
                loginUrl.includes(
                    `${AADServerParamKeys.SID}=${encodeURIComponent(
                        TEST_CONFIG.SID
                    )}`
                )
            ).toBe(true);

            rootMeasurement.end({ success: true });
            // @ts-ignore
            const event = resEvents[0];
            expect(event.loginHintFromRequest).toBeFalsy();
            expect(event.loginHintFromClaim).toBeFalsy();
            expect(event.loginHintFromUpn).toBeFalsy();
            expect(event.domainHintFromRequest).toBeFalsy();
            expect(event.sidFromRequest).toBeTruthy();
            expect(event.prompt).toEqual(Constants.PromptValue.NONE);
        });

        it("Prefers loginHint over sid if both provided and prompt!=None", async () => {
            const authCodeUrlRequest: CommonAuthorizationUrlRequest = {
                redirectUri: TEST_URIS.TEST_REDIRECT_URI_LOCALHOST,
                scopes: [
                    ...TEST_CONFIG.DEFAULT_GRAPH_SCOPE,
                    ...TEST_CONFIG.DEFAULT_SCOPES,
                ],
                nonce: RANDOM_TEST_GUID,
                state: TEST_CONFIG.STATE,
                loginHint: TEST_CONFIG.LOGIN_HINT,
                prompt: Constants.PromptValue.LOGIN,
                sid: TEST_CONFIG.SID,
                correlationId: RANDOM_TEST_GUID,
                authenticationScheme: Constants.AuthenticationScheme.BEARER,
                authority: TEST_CONFIG.validAuthority,
                responseMode: Constants.ResponseMode.FRAGMENT,
            };
            const params =
                AuthorizeProtocol.getStandardAuthorizeRequestParameters(
                    authOptions,
                    authCodeUrlRequest,
                    new Logger({})
                );
            const loginUrl = AuthorizeProtocol.getAuthorizeUrl(
                authority,
                params
            );
            expect(
                loginUrl.includes(
                    `${AADServerParamKeys.LOGIN_HINT}=${encodeURIComponent(
                        TEST_CONFIG.LOGIN_HINT
                    )}`
                )
            ).toBe(true);
            expect(loginUrl.includes(`${AADServerParamKeys.SID}=`)).toBe(false);
        });

        it("Ignores sid if prompt!=None", async () => {
            const mockPerfClient = new MockPerformanceClient();
            let resEvents;
            mockPerfClient.addPerformanceCallback((events) => {
                resEvents = events;
            });

            const authCodeUrlRequest: CommonAuthorizationUrlRequest = {
                redirectUri: TEST_URIS.TEST_REDIRECT_URI_LOCALHOST,
                scopes: [
                    ...TEST_CONFIG.DEFAULT_GRAPH_SCOPE,
                    ...TEST_CONFIG.DEFAULT_SCOPES,
                ],
                nonce: RANDOM_TEST_GUID,
                state: TEST_CONFIG.STATE,
                prompt: Constants.PromptValue.LOGIN,
                sid: TEST_CONFIG.SID,
                correlationId: RANDOM_TEST_GUID,
                authenticationScheme: Constants.AuthenticationScheme.BEARER,
                authority: TEST_CONFIG.validAuthority,
                responseMode: Constants.ResponseMode.FRAGMENT,
            };
            const rootMeasurement = mockPerfClient.startMeasurement(
                "root-measurement",
                authCodeUrlRequest.correlationId
            );
            const params =
                AuthorizeProtocol.getStandardAuthorizeRequestParameters(
                    authOptions,
                    authCodeUrlRequest,
                    new Logger({}),
                    mockPerfClient
                );
            const loginUrl = AuthorizeProtocol.getAuthorizeUrl(
                authority,
                params
            );
            expect(loginUrl.includes(`${AADServerParamKeys.LOGIN_HINT}=`)).toBe(
                false
            );
            expect(loginUrl.includes(`${AADServerParamKeys.SID}=`)).toBe(false);

            rootMeasurement.end({ success: true });
            // @ts-ignore
            const event = resEvents[0];
            expect(event.loginHintFromUpn).toBeFalsy();
            expect(event.loginHintFromClaim).toBeFalsy();
            expect(event.loginHintFromRequest).toBeFalsy();
            expect(event.domainHintFromRequest).toBeFalsy();
            expect(event.sidFromClaim).toBeFalsy();
            expect(event.sidFromRequest).toBeFalsy();
            expect(event.prompt).toEqual(Constants.PromptValue.LOGIN);
        });

        it("Prefers loginHint over Account if both provided and account does not have token claims", async () => {
            const authCodeUrlRequest: CommonAuthorizationUrlRequest = {
                redirectUri: TEST_URIS.TEST_REDIRECT_URI_LOCALHOST,
                scopes: [
                    ...TEST_CONFIG.DEFAULT_GRAPH_SCOPE,
                    ...TEST_CONFIG.DEFAULT_SCOPES,
                ],
                nonce: RANDOM_TEST_GUID,
                state: TEST_CONFIG.STATE,
                loginHint: TEST_CONFIG.LOGIN_HINT,
                account: { ...TEST_ACCOUNT_INFO, loginHint: undefined },
                correlationId: RANDOM_TEST_GUID,
                authenticationScheme: Constants.AuthenticationScheme.BEARER,
                authority: TEST_CONFIG.validAuthority,
                responseMode: Constants.ResponseMode.FRAGMENT,
            };
            const params =
                AuthorizeProtocol.getStandardAuthorizeRequestParameters(
                    authOptions,
                    authCodeUrlRequest,
                    new Logger({})
                );
            const loginUrl = AuthorizeProtocol.getAuthorizeUrl(
                authority,
                params
            );
            expect(
                loginUrl.includes(
                    `${AADServerParamKeys.LOGIN_HINT}=${encodeURIComponent(
                        TEST_CONFIG.LOGIN_HINT
                    )}`
                )
            ).toBe(true);
            expect(
                loginUrl.includes(
                    `${AADServerParamKeys.LOGIN_HINT}=${encodeURIComponent(
                        TEST_ACCOUNT_INFO.username
                    )}`
                )
            ).toBe(false);
            expect(loginUrl.includes(`${AADServerParamKeys.SID}=`)).toBe(false);
        });

        it("Uses sid from account if not provided in request and prompt=None, overrides login_hint parameter", async () => {
            const testAccount = { ...TEST_ACCOUNT_INFO, loginHint: undefined };
            // @ts-ignore
            const testTokenClaims: Required<
                Omit<
                    TokenClaims,
                    | "home_oid"
                    | "upn"
                    | "cloud_instance_host_name"
                    | "cnf"
                    | "emails"
                >
            > = {
                ver: "2.0",
                iss: `${TEST_URIS.DEFAULT_INSTANCE}9188040d-6c67-4c5b-b112-36a304b66dad/v2.0`,
                sub: "AAAAAAAAAAAAAAAAAAAAAIkzqFVrSaSaFHy782bbtaQ",
                exp: 1536361411,
                name: "Abe Lincoln",
                preferred_username: "AbeLi@microsoft.com",
                oid: "00000000-0000-0000-66f3-3332eca7ea81",
                tid: "3338040d-6c67-4c5b-b112-36a304b66dad",
                nonce: "123523",
                sid: "testSid",
            };

            const authCodeUrlRequest: CommonAuthorizationUrlRequest = {
                redirectUri: TEST_URIS.TEST_REDIRECT_URI_LOCALHOST,
                scopes: [
                    ...TEST_CONFIG.DEFAULT_GRAPH_SCOPE,
                    ...TEST_CONFIG.DEFAULT_SCOPES,
                ],
                account: {
                    ...testAccount,
                    idTokenClaims: testTokenClaims,
                },
                nonce: RANDOM_TEST_GUID,
                state: TEST_CONFIG.STATE,
                loginHint: TEST_CONFIG.LOGIN_HINT,
                prompt: Constants.PromptValue.NONE,
                correlationId: RANDOM_TEST_GUID,
                authenticationScheme: Constants.AuthenticationScheme.BEARER,
                authority: TEST_CONFIG.validAuthority,
                responseMode: Constants.ResponseMode.FRAGMENT,
            };
            const params =
                AuthorizeProtocol.getStandardAuthorizeRequestParameters(
                    authOptions,
                    authCodeUrlRequest,
                    new Logger({})
                );
            const loginUrl = AuthorizeProtocol.getAuthorizeUrl(
                authority,
                params
            );
            expect(
                loginUrl.includes(
                    `${AADServerParamKeys.SID}=${encodeURIComponent(
                        testTokenClaims.sid
                    )}`
                )
            ).toBe(true);
            expect(loginUrl.includes(`${AADServerParamKeys.LOGIN_HINT}=`)).toBe(
                false
            );
        });

        it("Uses loginHint param instead of sid from account prompt!=None when account does not include loginHint", async () => {
            const testAccount = { ...TEST_ACCOUNT_INFO, loginHint: undefined };
            const testTokenClaims: TokenClaims = {
                ver: "2.0",
                iss: `${TEST_URIS.DEFAULT_INSTANCE}9188040d-6c67-4c5b-b112-36a304b66dad/v2.0`,
                sub: "AAAAAAAAAAAAAAAAAAAAAIkzqFVrSaSaFHy782bbtaQ",
                exp: 1536361411,
                name: "Abe Lincoln",
                preferred_username: "AbeLi@microsoft.com",
                oid: "00000000-0000-0000-66f3-3332eca7ea81",
                tid: "3338040d-6c67-4c5b-b112-36a304b66dad",
                nonce: "123523",
                sid: "testSid",
                tenant_region_scope: "test_tenant_region_scope",
                tenant_region_sub_scope: "test_tenant_region_sub_scope",
            };

            const authCodeUrlRequest: CommonAuthorizationUrlRequest = {
                redirectUri: TEST_URIS.TEST_REDIRECT_URI_LOCALHOST,
                scopes: [
                    ...TEST_CONFIG.DEFAULT_GRAPH_SCOPE,
                    ...TEST_CONFIG.DEFAULT_SCOPES,
                ],
                account: {
                    ...testAccount,
                    idTokenClaims: testTokenClaims,
                },
                nonce: RANDOM_TEST_GUID,
                state: TEST_CONFIG.STATE,
                loginHint: TEST_CONFIG.LOGIN_HINT,
                prompt: Constants.PromptValue.LOGIN,
                correlationId: RANDOM_TEST_GUID,
                authenticationScheme: Constants.AuthenticationScheme.BEARER,
                authority: TEST_CONFIG.validAuthority,
                responseMode: Constants.ResponseMode.FRAGMENT,
            };
            const params =
                AuthorizeProtocol.getStandardAuthorizeRequestParameters(
                    authOptions,
                    authCodeUrlRequest,
                    new Logger({})
                );
            const loginUrl = AuthorizeProtocol.getAuthorizeUrl(
                authority,
                params
            );
            expect(loginUrl.includes(`${AADServerParamKeys.SID}=`)).toBe(false);
            expect(
                loginUrl.includes(
                    `${AADServerParamKeys.LOGIN_HINT}=${encodeURIComponent(
                        TEST_CONFIG.LOGIN_HINT
                    )}`
                )
            ).toBe(true);
        });

        it("Uses login_hint param instead of username if sid is not present in token claims for account or request and account does not have loginHint", async () => {
            const testAccount = { ...TEST_ACCOUNT_INFO, loginHint: undefined };
            const testTokenClaims: TokenClaims = {
                ver: "2.0",
                iss: `${TEST_URIS.DEFAULT_INSTANCE}9188040d-6c67-4c5b-b112-36a304b66dad/v2.0`,
                sub: "AAAAAAAAAAAAAAAAAAAAAIkzqFVrSaSaFHy782bbtaQ",
                exp: 1536361411,
                name: "Abe Lincoln",
                preferred_username: "AbeLi@microsoft.com",
                oid: "00000000-0000-0000-66f3-3332eca7ea81",
                tid: "3338040d-6c67-4c5b-b112-36a304b66dad",
                nonce: "123523",
                tenant_region_scope: "test_tenant_region_scope",
                tenant_region_sub_scope: "test_tenant_region_sub_scope",
            };

            const authCodeUrlRequest: CommonAuthorizationUrlRequest = {
                redirectUri: TEST_URIS.TEST_REDIRECT_URI_LOCALHOST,
                scopes: [
                    ...TEST_CONFIG.DEFAULT_GRAPH_SCOPE,
                    ...TEST_CONFIG.DEFAULT_SCOPES,
                ],
                account: {
                    ...testAccount,
                    idTokenClaims: testTokenClaims,
                },
                nonce: RANDOM_TEST_GUID,
                state: TEST_CONFIG.STATE,
                loginHint: TEST_CONFIG.LOGIN_HINT,
                correlationId: RANDOM_TEST_GUID,
                authenticationScheme: Constants.AuthenticationScheme.BEARER,
                authority: TEST_CONFIG.validAuthority,
                responseMode: Constants.ResponseMode.FRAGMENT,
            };
            const params =
                AuthorizeProtocol.getStandardAuthorizeRequestParameters(
                    authOptions,
                    authCodeUrlRequest,
                    new Logger({})
                );
            const loginUrl = AuthorizeProtocol.getAuthorizeUrl(
                authority,
                params
            );
            expect(
                loginUrl.includes(
                    `${AADServerParamKeys.LOGIN_HINT}=${encodeURIComponent(
                        TEST_CONFIG.LOGIN_HINT
                    )}`
                )
            ).toBe(true);
            expect(loginUrl.includes(`${AADServerParamKeys.SID}=`)).toBe(false);
        });

        it("Sets login_hint to Account.username if login_hint and sid are not provided", async () => {
            const authCodeUrlRequest: CommonAuthorizationUrlRequest = {
                redirectUri: TEST_URIS.TEST_REDIRECT_URI_LOCALHOST,
                scopes: [
                    ...TEST_CONFIG.DEFAULT_GRAPH_SCOPE,
                    ...TEST_CONFIG.DEFAULT_SCOPES,
                ],
                nonce: RANDOM_TEST_GUID,
                state: TEST_CONFIG.STATE,
                account: { ...TEST_ACCOUNT_INFO, loginHint: undefined },
                correlationId: RANDOM_TEST_GUID,
                authenticationScheme: Constants.AuthenticationScheme.BEARER,
                authority: TEST_CONFIG.validAuthority,
                responseMode: Constants.ResponseMode.FRAGMENT,
            };
            const params =
                AuthorizeProtocol.getStandardAuthorizeRequestParameters(
                    authOptions,
                    authCodeUrlRequest,
                    new Logger({})
                );
            const loginUrl = AuthorizeProtocol.getAuthorizeUrl(
                authority,
                params
            );
            expect(
                loginUrl.includes(
                    `${AADServerParamKeys.LOGIN_HINT}=${encodeURIComponent(
                        TEST_ACCOUNT_INFO.username
                    )}`
                )
            ).toBe(true);
            expect(loginUrl.includes(`${AADServerParamKeys.SID}=`)).toBe(false);
        });

        it("Ignores Account if prompt is select_account", async () => {
            const authCodeUrlRequest: CommonAuthorizationUrlRequest = {
                redirectUri: TEST_URIS.TEST_REDIRECT_URI_LOCALHOST,
                scopes: [
                    ...TEST_CONFIG.DEFAULT_GRAPH_SCOPE,
                    ...TEST_CONFIG.DEFAULT_SCOPES,
                ],
                nonce: RANDOM_TEST_GUID,
                state: TEST_CONFIG.STATE,
                account: TEST_ACCOUNT_INFO,
                prompt: "select_account",
                correlationId: RANDOM_TEST_GUID,
                authenticationScheme: Constants.AuthenticationScheme.BEARER,
                authority: TEST_CONFIG.validAuthority,
                responseMode: Constants.ResponseMode.FRAGMENT,
            };
            const params =
                AuthorizeProtocol.getStandardAuthorizeRequestParameters(
                    authOptions,
                    authCodeUrlRequest,
                    new Logger({})
                );
            const loginUrl = AuthorizeProtocol.getAuthorizeUrl(
                authority,
                params
            );
            expect(loginUrl.includes(`${AADServerParamKeys.LOGIN_HINT}=`)).toBe(
                false
            );
            expect(loginUrl.includes(`${AADServerParamKeys.SID}=`)).toBe(false);
        });

        it("Ignores loginHint if prompt is select_account", async () => {
            const authCodeUrlRequest: CommonAuthorizationUrlRequest = {
                redirectUri: TEST_URIS.TEST_REDIRECT_URI_LOCALHOST,
                scopes: [
                    ...TEST_CONFIG.DEFAULT_GRAPH_SCOPE,
                    ...TEST_CONFIG.DEFAULT_SCOPES,
                ],
                nonce: RANDOM_TEST_GUID,
                state: TEST_CONFIG.STATE,
                loginHint: "testaccount@microsoft.com",
                prompt: "select_account",
                correlationId: RANDOM_TEST_GUID,
                authenticationScheme: Constants.AuthenticationScheme.BEARER,
                authority: TEST_CONFIG.validAuthority,
                responseMode: Constants.ResponseMode.FRAGMENT,
            };
            const params =
                AuthorizeProtocol.getStandardAuthorizeRequestParameters(
                    authOptions,
                    authCodeUrlRequest,
                    new Logger({})
                );
            const loginUrl = AuthorizeProtocol.getAuthorizeUrl(
                authority,
                params
            );
            expect(loginUrl.includes(`${AADServerParamKeys.LOGIN_HINT}=`)).toBe(
                false
            );
            expect(loginUrl.includes(`${AADServerParamKeys.SID}=`)).toBe(false);
        });

        it("Ignores sid if prompt is select_account", async () => {
            const authCodeUrlRequest: CommonAuthorizationUrlRequest = {
                redirectUri: TEST_URIS.TEST_REDIRECT_URI_LOCALHOST,
                scopes: [
                    ...TEST_CONFIG.DEFAULT_GRAPH_SCOPE,
                    ...TEST_CONFIG.DEFAULT_SCOPES,
                ],
                nonce: RANDOM_TEST_GUID,
                state: TEST_CONFIG.STATE,
                sid: "testsid",
                prompt: "select_account",
                correlationId: RANDOM_TEST_GUID,
                authenticationScheme: Constants.AuthenticationScheme.BEARER,
                authority: TEST_CONFIG.validAuthority,
                responseMode: Constants.ResponseMode.FRAGMENT,
            };
            const params =
                AuthorizeProtocol.getStandardAuthorizeRequestParameters(
                    authOptions,
                    authCodeUrlRequest,
                    new Logger({})
                );
            const loginUrl = AuthorizeProtocol.getAuthorizeUrl(
                authority,
                params
            );
            expect(loginUrl.includes(`${AADServerParamKeys.LOGIN_HINT}=`)).toBe(
                false
            );
            expect(loginUrl.includes(`${AADServerParamKeys.SID}=`)).toBe(false);
        });

        it("Creates a login URL with scopes from given token request", async () => {
            const testScope1 = "testscope1";
            const testScope2 = "testscope2";
            const loginRequest: CommonAuthorizationUrlRequest = {
                redirectUri: TEST_URIS.TEST_REDIR_URI,
                scopes: [testScope1, testScope2],
                nonce: RANDOM_TEST_GUID,
                state: TEST_CONFIG.STATE,
                codeChallenge: TEST_CONFIG.TEST_CHALLENGE,
                codeChallengeMethod: Constants.S256_CODE_CHALLENGE_METHOD,
                correlationId: RANDOM_TEST_GUID,
                authenticationScheme: Constants.AuthenticationScheme.BEARER,
                authority: TEST_CONFIG.validAuthority,
                responseMode: Constants.ResponseMode.FRAGMENT,
            };

            const params =
                AuthorizeProtocol.getStandardAuthorizeRequestParameters(
                    authOptions,
                    loginRequest,
                    new Logger({})
                );
            const loginUrl = AuthorizeProtocol.getAuthorizeUrl(
                authority,
                params
            );
            expect(
                loginUrl.includes(
                    `${AADServerParamKeys.SCOPE}=${encodeURIComponent(
                        `${testScope1} ${testScope2}`
                    )}`
                )
            ).toBe(true);
        });
    });

    describe("createAuthCodeUrlQueryString tests", () => {
        it("pick up default client_id", async () => {
            const request: CommonAuthorizationUrlRequest = {
                scopes: ["User.Read"],
                nonce: RANDOM_TEST_GUID,
                state: TEST_CONFIG.STATE,
                authority: TEST_CONFIG.validAuthority,
                correlationId: RANDOM_TEST_GUID,
                responseMode: Constants.ResponseMode.FRAGMENT,
                prompt: Constants.PromptValue.LOGIN,
                redirectUri: "localhost",
            };

            const params =
                AuthorizeProtocol.getStandardAuthorizeRequestParameters(
                    authOptions,
                    request,
                    new Logger({})
                );
            const queryString = UrlUtils.mapToQueryString(params);

            expect(queryString).toContain(
                `client_id=${TEST_CONFIG.MSAL_CLIENT_ID}`
            );
        });

        it("pick up extra query client_id param", async () => {
            const request: CommonAuthorizationUrlRequest = {
                scopes: ["User.Read"],
                nonce: RANDOM_TEST_GUID,
                state: TEST_CONFIG.STATE,
                authority: TEST_CONFIG.validAuthority,
                correlationId: RANDOM_TEST_GUID,
                responseMode: Constants.ResponseMode.FRAGMENT,
                prompt: Constants.PromptValue.LOGIN,
                redirectUri: "localhost",
                extraQueryParameters: {
                    client_id: "child_client_id",
                },
            };
            const params =
                AuthorizeProtocol.getStandardAuthorizeRequestParameters(
                    authOptions,
                    request,
                    new Logger({})
                );
            const queryString = UrlUtils.mapToQueryString(params);

            expect(queryString).toContain(`client_id=child_client_id`);
        });

        it("pick up instance_aware config param when set to true", async () => {
            authOptions.instanceAware = true;

            const request: CommonAuthorizationUrlRequest = {
                scopes: ["User.Read"],
                nonce: RANDOM_TEST_GUID,
                state: TEST_CONFIG.STATE,
                authority: TEST_CONFIG.validAuthority,
                correlationId: RANDOM_TEST_GUID,
                responseMode: Constants.ResponseMode.FRAGMENT,
                prompt: Constants.PromptValue.LOGIN,
                redirectUri: "localhost",
            };

            const params =
                AuthorizeProtocol.getStandardAuthorizeRequestParameters(
                    authOptions,
                    request,
                    new Logger({})
                );
            const queryString = UrlUtils.mapToQueryString(params);

            expect(queryString).toContain(`instance_aware=true`);
        });

        it("do not pick up instance_aware config param when set to false", async () => {
            authOptions.instanceAware = false;

            const request: CommonAuthorizationUrlRequest = {
                scopes: ["User.Read"],
                nonce: RANDOM_TEST_GUID,
                state: TEST_CONFIG.STATE,
                authority: TEST_CONFIG.validAuthority,
                correlationId: RANDOM_TEST_GUID,
                responseMode: Constants.ResponseMode.FRAGMENT,
                prompt: Constants.PromptValue.LOGIN,
                redirectUri: "localhost",
            };
            const params =
                AuthorizeProtocol.getStandardAuthorizeRequestParameters(
                    authOptions,
                    request,
                    new Logger({})
                );
            const queryString = UrlUtils.mapToQueryString(params);

            expect(queryString.includes("instance_aware")).toBeFalsy();
        });

        it("pick up instance_aware EQ param when config is set to false", async () => {
            authOptions.instanceAware = false;

            const request: CommonAuthorizationUrlRequest = {
                scopes: ["User.Read"],
                nonce: RANDOM_TEST_GUID,
                state: TEST_CONFIG.STATE,
                authority: TEST_CONFIG.validAuthority,
                correlationId: RANDOM_TEST_GUID,
                responseMode: Constants.ResponseMode.FRAGMENT,
                prompt: Constants.PromptValue.LOGIN,
                redirectUri: "localhost",
                extraQueryParameters: {
                    instance_aware: "true",
                },
            };
            const params =
                AuthorizeProtocol.getStandardAuthorizeRequestParameters(
                    authOptions,
                    request,
                    new Logger({})
                );
            RequestParameterBuilder.addExtraParameters(
                params,
                request.extraQueryParameters!
            );
            const queryString = UrlUtils.mapToQueryString(params);

            expect(queryString).toContain(`instance_aware=true`);
        });

        it("pick up instance_aware EQ param when config is set to true", async () => {
            authOptions.instanceAware = true;

            const request: CommonAuthorizationUrlRequest = {
                scopes: ["User.Read"],
                nonce: RANDOM_TEST_GUID,
                state: TEST_CONFIG.STATE,
                authority: TEST_CONFIG.validAuthority,
                correlationId: RANDOM_TEST_GUID,
                responseMode: Constants.ResponseMode.FRAGMENT,
                prompt: Constants.PromptValue.LOGIN,
                redirectUri: "localhost",
                extraQueryParameters: {
                    instance_aware: "false",
                },
            };

            const params =
                AuthorizeProtocol.getStandardAuthorizeRequestParameters(
                    authOptions,
                    request,
                    new Logger({})
                );
            RequestParameterBuilder.addExtraParameters(
                params,
                request.extraQueryParameters!
            );
            const queryString = UrlUtils.mapToQueryString(params);

            expect(queryString).toContain(`instance_aware=false`);
        });

        it("pick up broker params", async () => {
            const request: CommonAuthorizationUrlRequest = {
                scopes: ["User.Read"],
                nonce: RANDOM_TEST_GUID,
                state: TEST_CONFIG.STATE,
                authority: TEST_CONFIG.validAuthority,
                correlationId: RANDOM_TEST_GUID,
                responseMode: Constants.ResponseMode.FRAGMENT,
                redirectUri: "localhost",
                embeddedClientId: "child_client_id_1",
            };

            const params =
                AuthorizeProtocol.getStandardAuthorizeRequestParameters(
                    authOptions,
                    request,
                    new Logger({})
                );
            const queryString = UrlUtils.mapToQueryString(params);
            expect(queryString).toContain(`client_id=child_client_id_1`);
            expect(queryString).toContain(
                `brk_client_id=${TEST_CONFIG.MSAL_CLIENT_ID}`
            );
            expect(queryString).toContain(
                `brk_redirect_uri=${encodeURIComponent("https://localhost")}`
            );
        });

        it("broker params take precedence over extra query params", async () => {
            const request: CommonAuthorizationUrlRequest = {
                scopes: ["User.Read"],
                nonce: RANDOM_TEST_GUID,
                state: TEST_CONFIG.STATE,
                authority: TEST_CONFIG.validAuthority,
                correlationId: RANDOM_TEST_GUID,
                responseMode: Constants.ResponseMode.FRAGMENT,
                redirectUri: "localhost",
                embeddedClientId: "child_client_id_1",
                extraQueryParameters: {
                    client_id: "child_client_id_2",
                    brk_client_id: "broker_client_id_2",
                    brk_redirect_uri: "broker_redirect_uri_2",
                },
            };

            const params =
                AuthorizeProtocol.getStandardAuthorizeRequestParameters(
                    authOptions,
                    request,
                    new Logger({})
                );
            RequestParameterBuilder.addExtraParameters(
                params,
                request.extraQueryParameters!
            );
            const queryString = UrlUtils.mapToQueryString(params);
            expect(queryString).toContain(`client_id=child_client_id_1`);
            expect(queryString).toContain(
                `brk_client_id=${TEST_CONFIG.MSAL_CLIENT_ID}`
            );
            expect(queryString).toContain(
                `brk_redirect_uri=${encodeURIComponent("https://localhost")}`
            );
        });

        it("includes clientCapabilities from config when BROKER_CLIENT_ID is present but skipBrokerClaims is not set", async () => {
            const authOptionsWithCapabilities: AuthOptions = {
                ...authOptions,
                clientCapabilities: ["CP1", "CP2"],
            };

            const request: CommonAuthorizationUrlRequest = {
                scopes: ["User.Read"],
                nonce: RANDOM_TEST_GUID,
                state: TEST_CONFIG.STATE,
                authority: TEST_CONFIG.validAuthority,
                correlationId: RANDOM_TEST_GUID,
                responseMode: Constants.ResponseMode.FRAGMENT,
                redirectUri: "localhost",
                embeddedClientId: "child_client_id_1",
                claims: JSON.stringify({ userinfo: { given_name: null } }),
            };

            const params =
                AuthorizeProtocol.getStandardAuthorizeRequestParameters(
                    authOptionsWithCapabilities,
                    request,
                    new Logger({})
                );
            const queryString = UrlUtils.mapToQueryString(params);

            // Verify embeddedClientId is used as client_id and brk_client_id is present
            expect(queryString).toContain(`client_id=child_client_id_1`);
            expect(params.has(AADServerParamKeys.BROKER_CLIENT_ID)).toBe(true);

            // Verify claims are present and DO include access_token.xms_cc (clientCapabilities)
            // because skipBrokerClaims is not set, BROKER_CLIENT_ID alone does not skip capabilities
            const claimsParam = params.get(AADServerParamKeys.CLAIMS);
            expect(claimsParam).toBeDefined();
            const parsedClaims = JSON.parse(claimsParam!);
            expect(parsedClaims.userinfo).toBeDefined();
            expect(parsedClaims.access_token?.xms_cc?.values).toEqual([
                "CP1",
                "CP2",
            ]);
        });

        it("includes clientCapabilities from config when BROKER_CLIENT_ID is NOT present", async () => {
            const authOptionsWithCapabilities: AuthOptions = {
                ...authOptions,
                clientCapabilities: ["CP1", "CP2"],
            };

            const request: CommonAuthorizationUrlRequest = {
                scopes: ["User.Read"],
                nonce: RANDOM_TEST_GUID,
                state: TEST_CONFIG.STATE,
                authority: TEST_CONFIG.validAuthority,
                correlationId: RANDOM_TEST_GUID,
                responseMode: Constants.ResponseMode.FRAGMENT,
                redirectUri: "localhost",
                claims: JSON.stringify({ userinfo: { given_name: null } }),
            };

            const params =
                AuthorizeProtocol.getStandardAuthorizeRequestParameters(
                    authOptionsWithCapabilities,
                    request,
                    new Logger({})
                );

            // Verify claims are present and DO include access_token.xms_cc (clientCapabilities)
            const claimsParam = params.get(AADServerParamKeys.CLAIMS);
            expect(claimsParam).toBeDefined();
            const parsedClaims = JSON.parse(claimsParam!);
            expect(parsedClaims.userinfo).toBeDefined();
            expect(parsedClaims.access_token?.xms_cc?.values).toEqual([
                "CP1",
                "CP2",
            ]);
        });

        it("includes clientCapabilities from config when skipBrokerClaims is true but BROKER_CLIENT_ID is NOT present", async () => {
            const authOptionsWithCapabilities: AuthOptions = {
                ...authOptions,
                clientCapabilities: ["CP1", "CP2"],
            };

            const request: CommonAuthorizationUrlRequest = {
                scopes: ["User.Read"],
                nonce: RANDOM_TEST_GUID,
                state: TEST_CONFIG.STATE,
                authority: TEST_CONFIG.validAuthority,
                correlationId: RANDOM_TEST_GUID,
                responseMode: Constants.ResponseMode.FRAGMENT,
                redirectUri: "localhost",
                claims: JSON.stringify({ userinfo: { given_name: null } }),
                skipBrokerClaims: true,
            };

            const params =
                AuthorizeProtocol.getStandardAuthorizeRequestParameters(
                    authOptionsWithCapabilities,
                    request,
                    new Logger({})
                );

            // Verify claims are present and DO include access_token.xms_cc (clientCapabilities)
            // because BROKER_CLIENT_ID is not present, skipBrokerClaims alone does not skip capabilities
            const claimsParam = params.get(AADServerParamKeys.CLAIMS);
            expect(claimsParam).toBeDefined();
            const parsedClaims = JSON.parse(claimsParam!);
            expect(parsedClaims.userinfo).toBeDefined();
            expect(parsedClaims.access_token?.xms_cc?.values).toEqual([
                "CP1",
                "CP2",
            ]);
        });

        it("ignores clientCapabilities from config when both skipBrokerClaims is true and BROKER_CLIENT_ID is present", async () => {
            const authOptionsWithCapabilities: AuthOptions = {
                ...authOptions,
                clientCapabilities: ["CP1", "CP2"],
            };

            const request: CommonAuthorizationUrlRequest = {
                scopes: ["User.Read"],
                nonce: RANDOM_TEST_GUID,
                state: TEST_CONFIG.STATE,
                authority: TEST_CONFIG.validAuthority,
                correlationId: RANDOM_TEST_GUID,
                responseMode: Constants.ResponseMode.FRAGMENT,
                redirectUri: "localhost",
                embeddedClientId: "child_client_id_1",
                claims: JSON.stringify({ userinfo: { given_name: null } }),
                skipBrokerClaims: true,
            };

            const params =
                AuthorizeProtocol.getStandardAuthorizeRequestParameters(
                    authOptionsWithCapabilities,
                    request,
                    new Logger({})
                );
            const queryString = UrlUtils.mapToQueryString(params);

            // Verify embeddedClientId is used as client_id and brk_client_id is present
            expect(queryString).toContain(`client_id=child_client_id_1`);
            expect(params.has(AADServerParamKeys.BROKER_CLIENT_ID)).toBe(true);

            // Verify claims are present but do NOT include access_token.xms_cc (clientCapabilities)
            // because both skipBrokerClaims is true AND BROKER_CLIENT_ID is present
            const claimsParam = params.get(AADServerParamKeys.CLAIMS);
            expect(claimsParam).toBeDefined();
            const parsedClaims = JSON.parse(claimsParam!);
            expect(parsedClaims.userinfo).toBeDefined();
            expect(parsedClaims.access_token?.xms_cc).toBeUndefined();
        });
    });

    describe("getAuthorizationCodePayload", () => {
        it("returns valid server code response", () => {
            const authCodePayload =
                AuthorizeProtocol.getAuthorizationCodePayload(
                    {
                        code: "thisIsATestCode",
                        state: TEST_STATE_VALUES.ENCODED_LIB_STATE,
                        client_info: TEST_DATA_CLIENT_INFO.TEST_RAW_CLIENT_INFO,
                    },
                    TEST_STATE_VALUES.ENCODED_LIB_STATE,
                    ""
                );
            expect(authCodePayload.code).toBe("thisIsATestCode");
            expect(authCodePayload.state).toBe(
                TEST_STATE_VALUES.ENCODED_LIB_STATE
            );
        });

        it("throws server error when error is in hash", () => {
            let error: AuthError | null = null;
            try {
                AuthorizeProtocol.getAuthorizationCodePayload(
                    {
                        error: "error_code",
                        error_description: "msal error description",
                        state: TEST_STATE_VALUES.ENCODED_LIB_STATE,
                    },
                    TEST_STATE_VALUES.ENCODED_LIB_STATE,
                    ""
                );
            } catch (e) {
                error = e as AuthError;
            }
            expect(error).toBeInstanceOf(ServerError);
            expect(error?.errorCode).toEqual("error_code");
            expect(error?.errorMessage).toEqual("msal error description");
        });
    });

    describe("validateAuthorizationResponse", () => {
        const expectedIssuer =
            "https://login.microsoftonline.com/common/oauth21/2026-08";

        it("accepts an exact authorization response issuer match", () => {
            AuthorizeProtocol.validateAuthorizationResponse(
                {
                    code: "testCode",
                    state: TEST_STATE_VALUES.URI_ENCODED_LIB_STATE,
                    iss: expectedIssuer,
                },
                TEST_STATE_VALUES.URI_ENCODED_LIB_STATE,
                "",
                expectedIssuer
            );
        });

        it("throws issuer not found when the authorization response issuer is missing", () => {
            expect(() =>
                AuthorizeProtocol.validateAuthorizationResponse(
                    {
                        code: "testCode",
                        state: TEST_STATE_VALUES.URI_ENCODED_LIB_STATE,
                    },
                    TEST_STATE_VALUES.URI_ENCODED_LIB_STATE,
                    "",
                    expectedIssuer
                )
            ).toThrow(ClientAuthErrorCodes.issuerNotFound);
        });

        it("throws issuer mismatch before translating a server error", () => {
            const mismatchedIssuer =
                "https://login.microsoftonline.com/organizations/oauth21/2026-08";

            try {
                AuthorizeProtocol.validateAuthorizationResponse(
                    {
                        error: "interaction_required",
                        state: TEST_STATE_VALUES.URI_ENCODED_LIB_STATE,
                        iss: mismatchedIssuer,
                    },
                    TEST_STATE_VALUES.URI_ENCODED_LIB_STATE,
                    "",
                    expectedIssuer
                );
                fail("Expected issuer validation to fail");
            } catch (e) {
                expect(e).toBeInstanceOf(ClientAuthError);
                const error = e as ClientAuthError;
                expect(error.errorCode).toBe(
                    ClientAuthErrorCodes.issuerMismatch
                );
                expect(error.errorMessage).not.toContain(expectedIssuer);
                expect(error.errorMessage).not.toContain(mismatchedIssuer);
            }
        });

        it("throws state mismatch before issuer mismatch", () => {
            expect(() =>
                AuthorizeProtocol.validateAuthorizationResponse(
                    {
                        code: "testCode",
                        state: TEST_STATE_VALUES.URI_ENCODED_LIB_STATE,
                        iss: "https://invalid.example.com/issuer",
                    },
                    "differentState",
                    "",
                    expectedIssuer
                )
            ).toThrow(ClientAuthErrorCodes.stateMismatch);
        });

        it("throws state mismatch error", (done) => {
            const testServerCodeResponse: AuthorizeResponse = {
                code: "testCode",
                client_info: TEST_DATA_CLIENT_INFO.TEST_RAW_CLIENT_INFO,
                state: TEST_STATE_VALUES.URI_ENCODED_LIB_STATE,
            };

            try {
                AuthorizeProtocol.validateAuthorizationResponse(
                    testServerCodeResponse,
                    "differentState",
                    ""
                );
            } catch (e) {
                expect(e).toBeInstanceOf(ClientAuthError);
                // @ts-ignore
                expect(e.errorCode).toBe(ClientAuthErrorCodes.stateMismatch);
                done();
            }
        });

        it("Does not throw state mismatch error when states match", () => {
            const testServerCodeResponse: AuthorizeResponse = {
                code: "testCode",
                client_info: TEST_DATA_CLIENT_INFO.TEST_RAW_CLIENT_INFO,
                state: TEST_STATE_VALUES.URI_ENCODED_LIB_STATE,
            };

            AuthorizeProtocol.validateAuthorizationResponse(
                testServerCodeResponse,
                TEST_STATE_VALUES.URI_ENCODED_LIB_STATE,
                ""
            );
        });

        it("Does not throw state mismatch error when Uri encoded characters have different casing", () => {
            const testServerCodeResponse: AuthorizeResponse = {
                code: "testCode",
                client_info: TEST_DATA_CLIENT_INFO.TEST_RAW_CLIENT_INFO,
                state: TEST_STATE_VALUES.URI_ENCODED_LIB_STATE,
            };

            const testAltState =
                "eyJpZCI6IjExNTUzYTliLTcxMTYtNDhiMS05ZDQ4LWY2ZDRhOGZmODM3MSIsInRzIjoxNTkyODQ2NDgyfQ%3d%3d";

            AuthorizeProtocol.validateAuthorizationResponse(
                testServerCodeResponse,
                testAltState,
                ""
            );
        });

        it("throws interactionRequiredError", (done) => {
            const testServerCodeResponse: AuthorizeResponse = {
                code: "testCode",
                client_info: TEST_DATA_CLIENT_INFO.TEST_RAW_CLIENT_INFO,
                state: TEST_STATE_VALUES.URI_ENCODED_LIB_STATE,
                error: "interaction_required",
            };

            try {
                AuthorizeProtocol.validateAuthorizationResponse(
                    testServerCodeResponse,
                    TEST_STATE_VALUES.URI_ENCODED_LIB_STATE,
                    ""
                );
            } catch (e) {
                expect(e).toBeInstanceOf(InteractionRequiredAuthError);
                done();
            }
        });

        it("thows ServerError if error in response", (done) => {
            const testServerCodeResponse: AuthorizeResponse = {
                code: "testCode",
                client_info: TEST_DATA_CLIENT_INFO.TEST_RAW_CLIENT_INFO,
                state: TEST_STATE_VALUES.URI_ENCODED_LIB_STATE,
                error: "test_error",
            };

            try {
                AuthorizeProtocol.validateAuthorizationResponse(
                    testServerCodeResponse,
                    TEST_STATE_VALUES.URI_ENCODED_LIB_STATE,
                    ""
                );
            } catch (e) {
                expect(e).toBeInstanceOf(ServerError);
                done();
            }
        });

        it("throws ServerError if error_description in response", (done) => {
            const testServerCodeResponse: AuthorizeResponse = {
                code: "testCode",
                client_info: TEST_DATA_CLIENT_INFO.TEST_RAW_CLIENT_INFO,
                state: TEST_STATE_VALUES.URI_ENCODED_LIB_STATE,
                error_description: "test_error",
            };

            try {
                AuthorizeProtocol.validateAuthorizationResponse(
                    testServerCodeResponse,
                    TEST_STATE_VALUES.URI_ENCODED_LIB_STATE,
                    ""
                );
            } catch (e) {
                expect(e).toBeInstanceOf(ServerError);
                done();
            }
        });

        it("throws ServerError if suberror in response", (done) => {
            const testServerCodeResponse: AuthorizeResponse = {
                code: "testCode",
                client_info: TEST_DATA_CLIENT_INFO.TEST_RAW_CLIENT_INFO,
                state: TEST_STATE_VALUES.URI_ENCODED_LIB_STATE,
                suberror: "test_error",
            };

            try {
                AuthorizeProtocol.validateAuthorizationResponse(
                    testServerCodeResponse,
                    TEST_STATE_VALUES.URI_ENCODED_LIB_STATE,
                    ""
                );
            } catch (e) {
                expect(e).toBeInstanceOf(ServerError);
                done();
            }
        });

        const validState = `${TEST_STATE_VALUES.URI_ENCODED_LIB_STATE}|<span>untrusted-state</span>`;
        const malformedState = `${validState}%zz`;

        it.each([
            {
                name: "malformed response state",
                response: { code: "testCode", state: malformedState },
                cachedState: validState,
            },
            {
                name: "malformed response state on an error response",
                response: {
                    error: "access_denied",
                    error_description: "Request denied",
                    state: malformedState,
                },
                cachedState: validState,
            },
            {
                name: "malformed cached state",
                response: { code: "testCode", state: validState },
                cachedState: malformedState,
            },
            {
                name: "matching malformed response and cached states",
                response: { code: "testCode", state: malformedState },
                cachedState: malformedState,
            },
        ])(
            "throws invalid_state without reflecting state for $name",
            ({ response, cachedState }) => {
                const expectedError = new ClientAuthError(
                    ClientAuthErrorCodes.invalidState,
                    RANDOM_TEST_GUID
                );
                const validateResponse = () =>
                    AuthorizeProtocol.validateAuthorizationResponse(
                        response,
                        cachedState,
                        RANDOM_TEST_GUID
                    );

                expect(validateResponse).toThrow(ClientAuthError);
                expect(validateResponse).toThrow(
                    expect.objectContaining({
                        errorCode: ClientAuthErrorCodes.invalidState,
                        correlationId: RANDOM_TEST_GUID,
                        message: expectedError.message,
                        errorMessage: expectedError.errorMessage,
                    })
                );
            }
        );

        it("throws ServerError and parser error no", (done) => {
            const testServerCodeResponse: AuthorizeResponse = {
                code: "testCode",
                client_info: TEST_DATA_CLIENT_INFO.TEST_RAW_CLIENT_INFO,
                state: TEST_STATE_VALUES.URI_ENCODED_LIB_STATE,
                error: "test_error",
                error_uri:
                    "https://login.microsoftonline.com/error_code=500011",
            };

            try {
                AuthorizeProtocol.validateAuthorizationResponse(
                    testServerCodeResponse,
                    TEST_STATE_VALUES.URI_ENCODED_LIB_STATE,
                    ""
                );
            } catch (e) {
                expect(e).toBeInstanceOf(ServerError);
                const serverError = e as ServerError;
                expect(serverError.errorNo).toEqual("500011");
                done();
            }
        });

        it("throws InteractionRequiredAuthError and parser error no", (done) => {
            const testServerCodeResponse: AuthorizeResponse = {
                code: "testCode",
                client_info: TEST_DATA_CLIENT_INFO.TEST_RAW_CLIENT_INFO,
                state: TEST_STATE_VALUES.URI_ENCODED_LIB_STATE,
                error: "interaction_required",
                error_uri:
                    "https://login.microsoftonline.com/error_code=500011",
            };

            try {
                AuthorizeProtocol.validateAuthorizationResponse(
                    testServerCodeResponse,
                    TEST_STATE_VALUES.URI_ENCODED_LIB_STATE,
                    ""
                );
            } catch (e) {
                expect(e).toBeInstanceOf(InteractionRequiredAuthError);
                const serverError = e as InteractionRequiredAuthError;
                expect(serverError.errorNo).toEqual("500011");
                done();
            }
        });

        it("throws ServerError and skips invalid error uri", (done) => {
            const testServerCodeResponse: AuthorizeResponse = {
                code: "testCode",
                client_info: TEST_DATA_CLIENT_INFO.TEST_RAW_CLIENT_INFO,
                state: TEST_STATE_VALUES.URI_ENCODED_LIB_STATE,
                error: "test_error",
                error_uri: "https://login.microsoftonline.com/500011",
            };

            try {
                AuthorizeProtocol.validateAuthorizationResponse(
                    testServerCodeResponse,
                    TEST_STATE_VALUES.URI_ENCODED_LIB_STATE,
                    ""
                );
            } catch (e) {
                expect(e).toBeInstanceOf(ServerError);
                const serverError = e as ServerError;
                expect(serverError.errorNo).toBeUndefined();
                done();
            }
        });

        it("throws ServerError and skips undefined error uri", (done) => {
            const testServerCodeResponse: AuthorizeResponse = {
                code: "testCode",
                client_info: TEST_DATA_CLIENT_INFO.TEST_RAW_CLIENT_INFO,
                state: TEST_STATE_VALUES.URI_ENCODED_LIB_STATE,
                error: "test_error",
                error_uri: undefined,
            };

            try {
                AuthorizeProtocol.validateAuthorizationResponse(
                    testServerCodeResponse,
                    TEST_STATE_VALUES.URI_ENCODED_LIB_STATE,
                    ""
                );
            } catch (e) {
                expect(e).toBeInstanceOf(ServerError);
                const serverError = e as ServerError;
                expect(serverError.errorNo).toBeUndefined();
                done();
            }
        });

        it("throws ServerError and skips empty error uri", (done) => {
            const testServerCodeResponse: AuthorizeResponse = {
                code: "testCode",
                client_info: TEST_DATA_CLIENT_INFO.TEST_RAW_CLIENT_INFO,
                state: TEST_STATE_VALUES.URI_ENCODED_LIB_STATE,
                error: "test_error",
                error_uri: "",
            };

            try {
                AuthorizeProtocol.validateAuthorizationResponse(
                    testServerCodeResponse,
                    TEST_STATE_VALUES.URI_ENCODED_LIB_STATE,
                    ""
                );
            } catch (e) {
                expect(e).toBeInstanceOf(ServerError);
                const serverError = e as ServerError;
                expect(serverError.errorNo).toBeUndefined();
                done();
            }
        });
    });
});
