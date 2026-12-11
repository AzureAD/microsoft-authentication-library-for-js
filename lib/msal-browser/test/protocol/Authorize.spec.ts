import {
    AADServerParamKeys,
    Authority,
    AuthorityFactory,
    AuthorityOptions,
    ClientAuthError,
    ClientAuthErrorCodes,
    CommonAuthorizationUrlRequest,
    InteractionRequiredAuthError,
    Logger,
    ProtocolMode,
    ResponseHandler,
    Constants,
    StubPerformanceClient,
    ITokenBindingKeyManager,
} from "@azure/msal-common/browser";
import * as Authorize from "../../src/protocol/Authorize.js";
import { buildConfiguration } from "../../src/config/Configuration.js";
import {
    generateValidEarJWE,
    ID_TOKEN_CLAIMS,
    getTestAuthenticationResult,
    TEST_CONFIG,
    TEST_STATE_VALUES,
    validEarJWE,
    validEarJWK,
} from "../utils/StringConstants.js";
import { BrowserCacheManager } from "../../src/cache/BrowserCacheManager.js";
import { CryptoOps } from "../../src/crypto/CryptoOps.js";
import { EventHandler } from "../../src/event/EventHandler.js";
import { ApiId, BrowserConstants } from "../../src/utils/BrowserConstants.js";
import { version } from "../../src/packageMetadata.js";
import {
    BrowserAuthError,
    BrowserAuthErrorCodes,
    createBrowserAuthError,
} from "../../src/error/BrowserAuthError.js";
import { PlatformAuthExtensionHandler } from "../../src/broker/nativeBroker/PlatformAuthExtensionHandler.js";
import { PlatformAuthInteractionClient } from "../../src/interaction_client/PlatformAuthInteractionClient.js";
import * as BrowserCrypto from "../../src/crypto/BrowserCrypto.js";
import { base64Decode } from "../../src/encode/Base64Decode.js";
import * as Base64Encode from "../../src/encode/Base64Encode.js";

describe("Authorize Protocol Tests", () => {
    describe("EAR Protocol Tests", () => {
        const config = buildConfiguration(
            { auth: { clientId: TEST_CONFIG.MSAL_CLIENT_ID } },
            true
        );
        const logger = new Logger({});
        const performanceClient = new StubPerformanceClient();
        const authorityOptions: AuthorityOptions = {
            protocolMode: ProtocolMode.EAR,
            knownAuthorities: [],
            cloudDiscoveryMetadata: "",
            authorityMetadata: "",
        };
        const eventHandler = new EventHandler();
        const cacheManager = new BrowserCacheManager(
            TEST_CONFIG.MSAL_CLIENT_ID,
            config.cache,
            new CryptoOps(logger, performanceClient),
            logger,
            performanceClient,
            eventHandler
        );
        let authority: Authority;
        const validRequest: CommonAuthorizationUrlRequest = {
            authority: TEST_CONFIG.validAuthority,
            scopes: ["openid", "profile", "offline_access"],
            correlationId: TEST_CONFIG.CORRELATION_ID,
            redirectUri: window.location.href,
            state: TEST_STATE_VALUES.TEST_STATE_REDIRECT,
            nonce: ID_TOKEN_CLAIMS.nonce,
            responseMode: Constants.ResponseMode.FRAGMENT,
            earJwk: validEarJWK,
            codeChallenge: "code-challenge",
            extraQueryParameters: {
                extraKey1: "extraVal1",
                extraKey2: "extraVal2",
            },
        };

        beforeAll(async () => {
            jest.useFakeTimers();
            authority = await AuthorityFactory.createDiscoveredInstance(
                TEST_CONFIG.validAuthority,
                config.system.networkClient,
                cacheManager,
                authorityOptions,
                logger,
                TEST_CONFIG.CORRELATION_ID,
                performanceClient
            );
        });

        afterAll(() => {
            jest.useRealTimers();
        });

        afterEach(() => {
            jest.restoreAllMocks();
            window.sessionStorage.clear();
        });

        describe("asymmetric EAR selection", () => {
            const asymmetricConfig = buildConfiguration(
                {
                    auth: { clientId: TEST_CONFIG.MSAL_CLIENT_ID },
                    system: { protocolMode: ProtocolMode.EAR },
                    experimental: { enableAsymmetricEar: true },
                },
                true
            );

            it.each([false, true])(
                "Sends only the public key and APV while retaining private context locally (platformBroker=%s)",
                async (platformBroker) => {
                    const request = await Authorize.initializeEarRequest(
                        asymmetricConfig,
                        { ...validRequest, platformBroker },
                        logger,
                        performanceClient
                    );
                    expect(request?.asymmetricEar).toBeDefined();
                    const publicJwk = JSON.parse(
                        base64Decode(request!.earJwk!)
                    );
                    expect(publicJwk).toMatchObject({
                        kty: "EC",
                        crv: "P-384",
                    });
                    expect(publicJwk.d).toBeUndefined();
                    const context = request.asymmetricEar!;
                    expect(context.privateJwk.d).toBeDefined();
                    expect(window.sessionStorage.length).toBe(0);
                    const form = await Authorize.getEARFormData(
                        asymmetricConfig,
                        authority,
                        request!,
                        logger,
                        performanceClient
                    );
                    expect(
                        JSON.parse(base64Decode(form.fields.ear_jwe_crypto))
                    ).toEqual({
                        alg: "ECDH-ES",
                        enc: "A256GCM",
                        apv: context.apv,
                    });
                    expect(JSON.stringify(form)).not.toContain(
                        context.privateJwk.d
                    );
                }
            );

            it.each([false, true])(
                "Propagates asymmetric key-generation errors without falling back (platformBroker=%s)",
                async (platformBroker) => {
                    const error = new Error("P-384 unavailable");
                    jest.spyOn(
                        BrowserCrypto,
                        "generateAsymmetricEarKey"
                    ).mockRejectedValue(error);
                    const symmetricSpy = jest.spyOn(
                        BrowserCrypto,
                        "generateEarKey"
                    );
                    await expect(
                        Authorize.initializeEarRequest(
                            asymmetricConfig,
                            { ...validRequest, platformBroker },
                            logger,
                            performanceClient
                        )
                    ).rejects.toMatchObject({
                        errorCode: BrowserAuthErrorCodes.asymmetricEarKeyError,
                        correlationId: validRequest.correlationId,
                        subError: "request_initialization_failed",
                    });
                    expect(symmetricSpy).not.toHaveBeenCalled();
                }
            );

            it("Preserves defined asymmetric EAR setup errors", async () => {
                const error = createBrowserAuthError(
                    BrowserAuthErrorCodes.asymmetricEarKeyError,
                    validRequest.correlationId,
                    "invalid_public_key_coordinates"
                );
                jest.spyOn(
                    BrowserCrypto,
                    "generateAsymmetricEarApv"
                ).mockImplementation(() => {
                    throw error;
                });
                await expect(
                    Authorize.initializeEarRequest(
                        asymmetricConfig,
                        validRequest,
                        logger,
                        performanceClient
                    )
                ).rejects.toBe(error);
            });

            it("Throws an AuthError when public key serialization fails", async () => {
                const key = await BrowserCrypto.generateAsymmetricEarKey();
                jest.spyOn(
                    BrowserCrypto,
                    "generateAsymmetricEarKey"
                ).mockResolvedValue(key);
                const error = new Error(
                    `Unexpected failure with key ${key.privateJwk.d}`
                );
                jest.spyOn(JSON, "stringify").mockImplementationOnce(() => {
                    throw error;
                });
                const result = Authorize.initializeEarRequest(
                    asymmetricConfig,
                    validRequest,
                    logger,
                    performanceClient
                );
                await expect(result).rejects.toBeInstanceOf(BrowserAuthError);
                await expect(result).rejects.toMatchObject({
                    errorCode: BrowserAuthErrorCodes.asymmetricEarKeyError,
                    correlationId: validRequest.correlationId,
                    subError: "request_initialization_failed",
                });
                await expect(result).rejects.not.toThrow(key.privateJwk.d!);
            });

            it("Throws an AuthError when public key encoding fails", async () => {
                const key = await BrowserCrypto.generateAsymmetricEarKey();
                jest.spyOn(
                    BrowserCrypto,
                    "generateAsymmetricEarKey"
                ).mockResolvedValue(key);
                const error = new Error(
                    `Unexpected failure with key ${key.privateJwk.d}`
                );
                jest.spyOn(Base64Encode, "base64Encode").mockImplementationOnce(
                    () => {
                        throw error;
                    }
                );
                const result = Authorize.initializeEarRequest(
                    asymmetricConfig,
                    validRequest,
                    logger,
                    performanceClient
                );
                await expect(result).rejects.toBeInstanceOf(BrowserAuthError);
                await expect(result).rejects.toMatchObject({
                    errorCode: BrowserAuthErrorCodes.asymmetricEarKeyError,
                    correlationId: validRequest.correlationId,
                    subError: "request_initialization_failed",
                });
                await expect(result).rejects.not.toThrow(key.privateJwk.d!);
            });

            it("Throws an AuthError when EAR metadata serialization fails", async () => {
                const request = await Authorize.initializeEarRequest(
                    asymmetricConfig,
                    validRequest,
                    logger,
                    performanceClient
                );
                const error = new Error("Unable to serialize EAR metadata");
                const stringify = JSON.stringify;
                jest.spyOn(JSON, "stringify").mockImplementation(
                    (value, ...args) => {
                        if (value?.alg === "ECDH-ES") {
                            throw error;
                        }
                        return stringify(value, ...args);
                    }
                );
                const result = Authorize.getEARFormData(
                    asymmetricConfig,
                    authority,
                    request,
                    logger,
                    performanceClient
                );
                await expect(result).rejects.toBeInstanceOf(BrowserAuthError);
                await expect(result).rejects.toMatchObject({
                    errorCode: BrowserAuthErrorCodes.asymmetricEarKeyError,
                    correlationId: request.correlationId,
                    subError: "request_encoding_failed",
                });
            });

            it("Throws an AuthError when EAR metadata encoding fails", async () => {
                const request = await Authorize.initializeEarRequest(
                    asymmetricConfig,
                    validRequest,
                    logger,
                    performanceClient
                );
                jest.spyOn(Base64Encode, "base64Encode").mockImplementationOnce(
                    () => {
                        throw new Error("Unable to encode EAR metadata");
                    }
                );
                const result = Authorize.getEARFormData(
                    asymmetricConfig,
                    authority,
                    request,
                    logger,
                    performanceClient
                );
                await expect(result).rejects.toBeInstanceOf(BrowserAuthError);
                await expect(result).rejects.toMatchObject({
                    errorCode: BrowserAuthErrorCodes.asymmetricEarKeyError,
                    correlationId: request.correlationId,
                    subError: "request_encoding_failed",
                });
            });

            it("Preserves symmetric broker EAR when the experimental flag is disabled", async () => {
                const asymmetricSpy = jest.spyOn(
                    BrowserCrypto,
                    "generateAsymmetricEarKey"
                );
                const request = await Authorize.initializeEarRequest(
                    config,
                    {
                        ...validRequest,
                        platformBroker: true,
                    },
                    logger,
                    performanceClient
                );
                expect(request?.asymmetricEar).toBeUndefined();
                expect(JSON.parse(base64Decode(request!.earJwk!)).kty).toBe(
                    "oct"
                );
                expect(asymmetricSpy).not.toHaveBeenCalled();
            });

            it("Decrypts asymmetric EAR before handing the account ID to the platform broker", async () => {
                const request = await Authorize.initializeEarRequest(
                    asymmetricConfig,
                    { ...validRequest, platformBroker: true },
                    logger,
                    performanceClient
                );
                const context = request.asymmetricEar!;
                const asymmetricSpy = jest
                    .spyOn(BrowserCrypto, "decryptAsymmetricEarResponse")
                    .mockResolvedValue(
                        JSON.stringify({ accountId: "testAccountId" })
                    );
                const symmetricSpy = jest.spyOn(
                    BrowserCrypto,
                    "decryptEarResponse"
                );
                const platformBrokerSpy = jest
                    .spyOn(
                        PlatformAuthInteractionClient.prototype,
                        "acquireToken"
                    )
                    .mockResolvedValue(getTestAuthenticationResult());
                const result = await Authorize.handleResponseEAR(
                    request!,
                    { ear_jwe: validEarJWE, state: validRequest.state },
                    ApiId.acquireTokenPopup,
                    asymmetricConfig,
                    authority,
                    cacheManager,
                    cacheManager,
                    eventHandler,
                    logger,
                    performanceClient,
                    new PlatformAuthExtensionHandler(
                        logger,
                        2000,
                        performanceClient
                    )
                );
                expect(asymmetricSpy).toHaveBeenCalledWith(
                    context.privateJwk,
                    context.apv,
                    validEarJWE,
                    request!.asymmetricEar!.apv,
                    {
                        logger,
                        performanceClient,
                        correlationId: validRequest.correlationId,
                    }
                );
                expect(symmetricSpy).not.toHaveBeenCalled();
                expect(platformBrokerSpy).toHaveBeenCalledWith(
                    expect.objectContaining({ platformBroker: true })
                );
                expect(
                    JSON.stringify(platformBrokerSpy.mock.calls)
                ).not.toContain(context.privateJwk.d);
                expect(result).toEqual(getTestAuthenticationResult());
                cacheManager.resetRequestCache(request!.correlationId);
            });

            it.each([1, 2])(
                "Uses the initiating request's construction when the current flag is disabled (request version %s)",
                async (version) => {
                    const request = await Authorize.initializeEarRequest(
                        asymmetricConfig,
                        validRequest,
                        logger,
                        performanceClient
                    );
                    Object.assign(request!.asymmetricEar!, { version });
                    await Authorize.getEARFormData(
                        config,
                        authority,
                        request!,
                        logger,
                        performanceClient
                    );
                    const plaintext = await BrowserCrypto.decryptEarResponse(
                        validEarJWK,
                        validEarJWE
                    );
                    const asymmetricSpy = jest
                        .spyOn(BrowserCrypto, "decryptAsymmetricEarResponse")
                        .mockResolvedValue(plaintext);
                    const symmetricSpy = jest.spyOn(
                        BrowserCrypto,
                        "decryptEarResponse"
                    );
                    const result = await Authorize.handleResponseEAR(
                        request!,
                        { ear_jwe: validEarJWE, state: validRequest.state },
                        ApiId.acquireTokenPopup,
                        config,
                        authority,
                        cacheManager,
                        cacheManager,
                        eventHandler,
                        logger,
                        performanceClient
                    );
                    expect(result).toEqual(getTestAuthenticationResult());
                    expect(asymmetricSpy).toHaveBeenCalled();
                    expect(symmetricSpy).not.toHaveBeenCalled();
                    cacheManager.resetRequestCache(request!.correlationId);
                }
            );

            it("Does not downgrade to symmetric EAR when asymmetric decryption fails", async () => {
                const request = await Authorize.initializeEarRequest(
                    asymmetricConfig,
                    validRequest,
                    logger,
                    performanceClient
                );
                const error = createBrowserAuthError(
                    BrowserAuthErrorCodes.failedToDecryptEarResponse,
                    request.correlationId,
                    "jwe_decryption_failed"
                );
                jest.spyOn(
                    BrowserCrypto,
                    "decryptAsymmetricEarResponse"
                ).mockRejectedValue(error);
                const symmetricSpy = jest.spyOn(
                    BrowserCrypto,
                    "decryptEarResponse"
                );
                await expect(
                    Authorize.handleResponseEAR(
                        request!,
                        { ear_jwe: validEarJWE, state: validRequest.state },
                        ApiId.acquireTokenPopup,
                        config,
                        authority,
                        cacheManager,
                        cacheManager,
                        eventHandler,
                        logger,
                        performanceClient
                    )
                ).rejects.toBe(error);
                expect(symmetricSpy).not.toHaveBeenCalled();
                cacheManager.resetRequestCache(request!.correlationId);
            });
        });

        describe("getEARForm tests", () => {
            it("Throws earJwkEmpty when no EAR key is provided", async () => {
                const { earJwk, ...request }: CommonAuthorizationUrlRequest =
                    validRequest;

                await expect(
                    Authorize.getEARForm(
                        document,
                        config,
                        authority,
                        request,
                        logger,
                        performanceClient
                    )
                ).rejects.toMatchObject({
                    errorCode: BrowserAuthErrorCodes.earJwkEmpty,
                    correlationId: request.correlationId,
                });
            });

            it("Returns HTMLFormElement", async () => {
                const form = await Authorize.getEARForm(
                    document,
                    config,
                    authority,
                    validRequest,
                    logger,
                    performanceClient
                );
                const checkInputProperties = (
                    key: string,
                    expectedValue: string
                ): void => {
                    expect(
                        (form.elements.namedItem(key) as HTMLInputElement).value
                    ).toEqual(expectedValue);
                    expect(
                        (form.elements.namedItem(key) as HTMLInputElement)
                            .hidden
                    ).toEqual(true);
                };
                checkInputProperties(
                    AADServerParamKeys.CLIENT_ID,
                    TEST_CONFIG.MSAL_CLIENT_ID
                );
                checkInputProperties(
                    AADServerParamKeys.REDIRECT_URI,
                    validRequest.redirectUri
                );
                checkInputProperties(
                    AADServerParamKeys.SCOPE,
                    validRequest.scopes.join(" ")
                );
                checkInputProperties(
                    AADServerParamKeys.CLIENT_REQUEST_ID,
                    validRequest.correlationId
                );
                checkInputProperties(
                    AADServerParamKeys.STATE,
                    validRequest.state
                );
                checkInputProperties(
                    AADServerParamKeys.NONCE,
                    validRequest.nonce
                );
                checkInputProperties(
                    AADServerParamKeys.RESPONSE_MODE,
                    validRequest.responseMode
                );
                checkInputProperties(
                    AADServerParamKeys.RESPONSE_TYPE,
                    Constants.OAuthResponseType.IDTOKEN_TOKEN_REFRESHTOKEN
                );
                checkInputProperties(
                    AADServerParamKeys.EAR_JWK,
                    validRequest.earJwk!
                );
                checkInputProperties(
                    AADServerParamKeys.EAR_JWE_CRYPTO,
                    "eyJhbGciOiJkaXIiLCJlbmMiOiJBMjU2R0NNIn0"
                );
                checkInputProperties(
                    AADServerParamKeys.CODE_CHALLENGE,
                    validRequest.codeChallenge!
                );
                checkInputProperties(
                    AADServerParamKeys.CODE_CHALLENGE_METHOD,
                    "S256"
                );
                checkInputProperties(
                    AADServerParamKeys.X_CLIENT_SKU,
                    BrowserConstants.MSAL_SKU
                );
                checkInputProperties(AADServerParamKeys.X_CLIENT_VER, version);
                checkInputProperties(AADServerParamKeys.CLI_DATA, "1");

                // Verify correlationId is present in authorize URL query params
                const actionUrl = new URL(form.action);
                expect(
                    actionUrl.searchParams.get(
                        AADServerParamKeys.CLIENT_REQUEST_ID
                    )
                ).toEqual(validRequest.correlationId);
            });
        });

        describe("handleResponseEAR Tests", () => {
            const validResponse = {
                ear_jwe: validEarJWE,
                state: validRequest.state,
            };

            it("Throws if earJWK in request is empty", (done) => {
                const { earJwk, ...request }: CommonAuthorizationUrlRequest =
                    validRequest;
                Authorize.handleResponseEAR(
                    request,
                    validResponse,
                    ApiId.acquireTokenPopup,
                    config,
                    authority,
                    cacheManager,
                    cacheManager,
                    eventHandler,
                    logger,
                    performanceClient
                ).catch((e) => {
                    expect(e).toBeInstanceOf(BrowserAuthError);
                    expect(e.errorCode).toEqual(
                        BrowserAuthErrorCodes.earJwkEmpty
                    );
                    done();
                });
            });

            it("Throws if ear_jwe in server response is empty", (done) => {
                const { ear_jwe, ...response } = validResponse;
                Authorize.handleResponseEAR(
                    validRequest,
                    response,
                    ApiId.acquireTokenPopup,
                    config,
                    authority,
                    cacheManager,
                    cacheManager,
                    eventHandler,
                    logger,
                    performanceClient
                ).catch((e) => {
                    expect(e).toBeInstanceOf(BrowserAuthError);
                    expect(e.errorCode).toEqual(
                        BrowserAuthErrorCodes.earJweEmpty
                    );
                    done();
                });
            });

            it("Throws if request state doesn't match response state", (done) => {
                const response = { ...validResponse, state: "different-state" };
                Authorize.handleResponseEAR(
                    validRequest,
                    response,
                    ApiId.acquireTokenPopup,
                    config,
                    authority,
                    cacheManager,
                    cacheManager,
                    eventHandler,
                    logger,
                    performanceClient
                ).catch((e) => {
                    expect(e).toBeInstanceOf(ClientAuthError);
                    expect(e.errorCode).toEqual(
                        ClientAuthErrorCodes.stateMismatch
                    );
                    done();
                });
            });

            it("Throws if response contains an error", (done) => {
                const response = {
                    state: validRequest.state,
                    error: "interaction_required",
                    error_description: "Interaction is required",
                };
                Authorize.handleResponseEAR(
                    validRequest,
                    response,
                    ApiId.acquireTokenPopup,
                    config,
                    authority,
                    cacheManager,
                    cacheManager,
                    eventHandler,
                    logger,
                    performanceClient
                ).catch((e) => {
                    expect(e).toBeInstanceOf(InteractionRequiredAuthError);
                    expect(e.errorCode).toEqual(response.error);
                    done();
                });
            });

            it("If decrypted data contains accountId invoke handleResponsePlatformBroker", async () => {
                const decryptedServerResponse = {
                    accountId: "testAccountId",
                };
                const jwe = await generateValidEarJWE(
                    JSON.stringify(decryptedServerResponse),
                    validEarJWK
                );
                const response = { ...validResponse, ear_jwe: jwe };

                const nativeMessageHandler = new PlatformAuthExtensionHandler(
                    logger,
                    2000,
                    performanceClient
                );
                const platformBrokerSpy = jest
                    .spyOn(
                        PlatformAuthInteractionClient.prototype,
                        "acquireToken"
                    )
                    .mockResolvedValue(getTestAuthenticationResult());

                const authResult = await Authorize.handleResponseEAR(
                    validRequest,
                    response,
                    ApiId.acquireTokenPopup,
                    config,
                    authority,
                    cacheManager,
                    cacheManager,
                    eventHandler,
                    logger,
                    performanceClient,
                    nativeMessageHandler
                );
                expect(platformBrokerSpy).toHaveBeenCalled();
                expect(authResult).toEqual(getTestAuthenticationResult());
            });

            it("If decrypted data contains error, throw it", async () => {
                const decryptedServerResponse = {
                    error: "interaction_required",
                    error_description: "Interaction is required",
                };
                const jwe = await generateValidEarJWE(
                    JSON.stringify(decryptedServerResponse),
                    validEarJWK
                );
                const response = { ...validResponse, ear_jwe: jwe };
                try {
                    await Authorize.handleResponseEAR(
                        validRequest,
                        response,
                        ApiId.acquireTokenPopup,
                        config,
                        authority,
                        cacheManager,
                        cacheManager,
                        eventHandler,
                        logger,
                        performanceClient
                    );
                    throw "This is unexpected! This should throw!";
                } catch (e) {
                    expect(e).toBeInstanceOf(InteractionRequiredAuthError);
                    expect(
                        (e as InteractionRequiredAuthError).errorCode
                    ).toEqual("interaction_required");
                }
            });

            it("If decrypted data contains successful response cache tokens & account & return AuthenticationResult", async () => {
                const response = await Authorize.handleResponseEAR(
                    validRequest,
                    validResponse,
                    ApiId.acquireTokenPopup,
                    config,
                    authority,
                    cacheManager,
                    cacheManager,
                    eventHandler,
                    logger,
                    performanceClient
                );
                expect(response).toEqual(getTestAuthenticationResult());
            });

            it("uses the supplied token-binding key manager for a successful EAR response", async () => {
                const tokenBindingKeyManager: ITokenBindingKeyManager = {
                    provisionTokenBindingKey: jest.fn(),
                    removeTokenBindingKey: jest.fn(),
                    getTokenBindingPublicKeyJwk: jest.fn(),
                };
                let responseHandlerKeyManager:
                    | ITokenBindingKeyManager
                    | undefined;
                jest.spyOn(
                    ResponseHandler.prototype,
                    "handleServerTokenResponse"
                ).mockImplementation(function (this: ResponseHandler) {
                    responseHandlerKeyManager = (
                        this as unknown as {
                            tokenBindingKeyManager: ITokenBindingKeyManager;
                        }
                    ).tokenBindingKeyManager;
                    return Promise.resolve(getTestAuthenticationResult());
                });

                await Authorize.handleResponseEAR(
                    validRequest,
                    validResponse,
                    ApiId.acquireTokenPopup,
                    config,
                    authority,
                    cacheManager,
                    cacheManager,
                    eventHandler,
                    logger,
                    performanceClient,
                    undefined,
                    tokenBindingKeyManager
                );

                expect(responseHandlerKeyManager).toBe(tokenBindingKeyManager);
            });
        });
    });

    describe("getCodeForm tests", () => {
        const config = buildConfiguration(
            { auth: { clientId: TEST_CONFIG.MSAL_CLIENT_ID } },
            true
        );
        const logger = new Logger({});
        const performanceClient = new StubPerformanceClient();
        const authorityOptions: AuthorityOptions = {
            protocolMode: ProtocolMode.AAD,
            knownAuthorities: [],
            cloudDiscoveryMetadata: "",
            authorityMetadata: "",
        };
        const eventHandler = new EventHandler();
        const cacheManager = new BrowserCacheManager(
            TEST_CONFIG.MSAL_CLIENT_ID,
            config.cache,
            new CryptoOps(logger, performanceClient),
            logger,
            performanceClient,
            eventHandler
        );
        let authority: Authority;
        const validRequest: CommonAuthorizationUrlRequest = {
            authority: TEST_CONFIG.validAuthority,
            scopes: ["openid", "profile"],
            correlationId: TEST_CONFIG.CORRELATION_ID,
            redirectUri: window.location.href,
            state: TEST_STATE_VALUES.TEST_STATE_REDIRECT,
            nonce: ID_TOKEN_CLAIMS.nonce,
            responseMode: Constants.ResponseMode.FRAGMENT,
            codeChallenge: "code-challenge",
        };

        beforeAll(async () => {
            jest.useFakeTimers();
            authority = await AuthorityFactory.createDiscoveredInstance(
                TEST_CONFIG.validAuthority,
                config.system.networkClient,
                cacheManager,
                authorityOptions,
                logger,
                TEST_CONFIG.CORRELATION_ID,
                performanceClient
            );
        });

        afterAll(() => {
            jest.useRealTimers();
        });

        it("Adds correlationId to both post body and query params", async () => {
            const form = await Authorize.getCodeForm(
                document,
                config,
                authority,
                validRequest,
                logger,
                performanceClient
            );

            // Post body check
            const clientRequestIdInput = form.elements.namedItem(
                AADServerParamKeys.CLIENT_REQUEST_ID
            ) as HTMLInputElement;
            expect(clientRequestIdInput).toBeTruthy();
            expect(clientRequestIdInput.value).toEqual(
                validRequest.correlationId
            );

            // Query param check
            const actionUrl = new URL(form.action);
            expect(
                actionUrl.searchParams.get(AADServerParamKeys.CLIENT_REQUEST_ID)
            ).toEqual(validRequest.correlationId);
        });

        it("Includes clidata=1 in form post body", async () => {
            const form = await Authorize.getCodeForm(
                document,
                config,
                authority,
                validRequest,
                logger,
                performanceClient
            );

            const cliDataInput = form.elements.namedItem(
                AADServerParamKeys.CLI_DATA
            ) as HTMLInputElement;
            expect(cliDataInput).toBeTruthy();
            expect(cliDataInput.value).toEqual("1");
        });

        it("Includes dpop_jkt and omits req_cnf for DPoP authorization URLs", async () => {
            const url = await Authorize.getAuthCodeRequestUrl(
                config,
                authority,
                {
                    ...validRequest,
                    authenticationScheme: Constants.AuthenticationScheme.DPOP,
                    dpopJkt: "test-dpop-jkt",
                    resourceRequestMethod: "GET",
                    resourceRequestUri: "https://graph.microsoft.com/v1.0/me",
                },
                logger,
                performanceClient
            );

            const authUrl = new URL(url);
            expect(authUrl.searchParams.get(AADServerParamKeys.DPOP_JKT)).toBe(
                "test-dpop-jkt"
            );
            expect(authUrl.searchParams.has(AADServerParamKeys.REQ_CNF)).toBe(
                false
            );
            expect(
                authUrl.searchParams.has(AADServerParamKeys.TOKEN_TYPE)
            ).toBe(false);
        });

        it("Omits dpop_jkt from platform broker DPoP authorization URLs", async () => {
            const url = await Authorize.getAuthCodeRequestUrl(
                config,
                authority,
                {
                    ...validRequest,
                    authenticationScheme: Constants.AuthenticationScheme.DPOP,
                    platformBroker: true,
                    dpopJkt: "test-dpop-jkt",
                    resourceRequestMethod: "GET",
                    resourceRequestUri: "https://graph.microsoft.com/v1.0/me",
                },
                logger,
                performanceClient
            );

            const authUrl = new URL(url);
            expect(authUrl.searchParams.has(AADServerParamKeys.DPOP_JKT)).toBe(
                false
            );
        });

        it("Includes precomputed req_cnf for platform broker PoP authorization URLs", async () => {
            const url = await Authorize.getAuthCodeRequestUrl(
                config,
                authority,
                {
                    ...validRequest,
                    authenticationScheme: Constants.AuthenticationScheme.POP,
                    platformBroker: true,
                    reqCnf: "test-req-cnf",
                },
                logger,
                performanceClient
            );

            const authUrl = new URL(url);
            expect(authUrl.searchParams.get(AADServerParamKeys.REQ_CNF)).toBe(
                "test-req-cnf"
            );
            expect(authUrl.searchParams.has(AADServerParamKeys.DPOP_JKT)).toBe(
                false
            );
        });
    });

    describe("instrumentClientData Tests", () => {
        const config = buildConfiguration(
            { auth: { clientId: TEST_CONFIG.MSAL_CLIENT_ID } },
            true
        );
        const logger = new Logger({});
        const performanceClient = new StubPerformanceClient();
        const authorityOptions: AuthorityOptions = {
            protocolMode: ProtocolMode.EAR,
            knownAuthorities: [],
            cloudDiscoveryMetadata: "",
            authorityMetadata: "",
        };
        const eventHandler = new EventHandler();
        const cacheManager = new BrowserCacheManager(
            TEST_CONFIG.MSAL_CLIENT_ID,
            config.cache,
            new CryptoOps(logger, performanceClient),
            logger,
            performanceClient,
            eventHandler
        );
        let authority: Authority;
        const validRequest: CommonAuthorizationUrlRequest = {
            authority: TEST_CONFIG.validAuthority,
            scopes: ["openid", "profile"],
            correlationId: TEST_CONFIG.CORRELATION_ID,
            redirectUri: window.location.href,
            state: TEST_STATE_VALUES.TEST_STATE_REDIRECT,
            nonce: ID_TOKEN_CLAIMS.nonce,
            responseMode: Constants.ResponseMode.FRAGMENT,
            codeChallenge: "code-challenge",
            earJwk: validEarJWK,
        };

        beforeAll(async () => {
            jest.useFakeTimers();
            authority = await AuthorityFactory.createDiscoveredInstance(
                TEST_CONFIG.validAuthority,
                config.system.networkClient,
                cacheManager,
                authorityOptions,
                logger,
                TEST_CONFIG.CORRELATION_ID,
                performanceClient
            );
        });

        afterAll(() => {
            jest.useRealTimers();
        });

        it("handleResponseEAR instruments clientdata telemetry when clientdata is present", async () => {
            const addFieldsSpy = jest.spyOn(performanceClient, "addFields");
            // clientdata: m|0x8004345C|0x80047857|none|login.microsoftonline.com
            const clientdata =
                "m%7C0x8004345C%7C0x80047857%7Cnone%7Clogin.microsoftonline.com";
            const response = {
                ear_jwe: validEarJWE,
                state: validRequest.state,
                clientdata,
            };

            await Authorize.handleResponseEAR(
                validRequest,
                response,
                ApiId.acquireTokenPopup,
                config,
                authority,
                cacheManager,
                cacheManager,
                eventHandler,
                logger,
                performanceClient
            );

            expect(addFieldsSpy).toHaveBeenCalledWith(
                expect.objectContaining({
                    accountType: "MSA",
                }),
                validRequest.correlationId
            );
            expect(addFieldsSpy).toHaveBeenCalledWith(
                expect.objectContaining({
                    serverErrorNo: "0x8004345C",
                }),
                validRequest.correlationId
            );
            expect(addFieldsSpy).toHaveBeenCalledWith(
                expect.objectContaining({
                    serverSubErrorNo: "0x80047857",
                }),
                validRequest.correlationId
            );
            addFieldsSpy.mockRestore();
        });

        it("handleResponseEAR does not instrument clientdata when clientdata is absent", async () => {
            const addFieldsSpy = jest.spyOn(performanceClient, "addFields");
            addFieldsSpy.mockClear();
            const response = {
                ear_jwe: validEarJWE,
                state: validRequest.state,
            };

            await Authorize.handleResponseEAR(
                validRequest,
                response,
                ApiId.acquireTokenPopup,
                config,
                authority,
                cacheManager,
                cacheManager,
                eventHandler,
                logger,
                performanceClient
            );

            // addFields may be called for other reasons, but NOT with clientData fields
            const clientDataCalls = addFieldsSpy.mock.calls.filter(
                (call: unknown[]) => {
                    const fields = call[0] as
                        | Record<string, unknown>
                        | undefined;
                    return fields && "serverErrorNo" in fields;
                }
            );
            expect(clientDataCalls).toHaveLength(0);
            addFieldsSpy.mockRestore();
        });

        it("handleResponseEAR instruments Entra (AAD) account type from clientdata", async () => {
            const addFieldsSpy = jest.spyOn(performanceClient, "addFields");
            // clientdata: e|AADSTS50076|basic_action|login.microsoftonline.com|none
            const clientdata =
                "e%7CAADSTS50076%7Cbasic_action%7Clogin.microsoftonline.com%7Cnone";
            const response = {
                ear_jwe: validEarJWE,
                state: validRequest.state,
                clientdata,
            };

            await Authorize.handleResponseEAR(
                validRequest,
                response,
                ApiId.acquireTokenPopup,
                config,
                authority,
                cacheManager,
                cacheManager,
                eventHandler,
                logger,
                performanceClient
            );

            expect(addFieldsSpy).toHaveBeenCalledWith(
                expect.objectContaining({
                    accountType: "AAD",
                }),
                validRequest.correlationId
            );
            expect(addFieldsSpy).toHaveBeenCalledWith(
                expect.objectContaining({
                    serverErrorNo: "AADSTS50076",
                }),
                validRequest.correlationId
            );
            expect(addFieldsSpy).toHaveBeenCalledWith(
                expect.objectContaining({
                    serverSubErrorNo: "basic_action",
                }),
                validRequest.correlationId
            );
            addFieldsSpy.mockRestore();
        });

        it("rejects a broker response with mismatched state before requesting a token", async () => {
            const broker = jest.spyOn(
                PlatformAuthInteractionClient.prototype,
                "acquireToken"
            );
            await expect(
                Authorize.handleResponseCode(
                    validRequest,
                    { accountId: "test-account-id", state: "other-state" },
                    "test-code-verifier",
                    ApiId.acquireTokenRedirect,
                    config,
                    {} as any,
                    cacheManager,
                    cacheManager,
                    eventHandler,
                    logger,
                    performanceClient,
                    new PlatformAuthExtensionHandler(
                        logger,
                        2000,
                        performanceClient
                    )
                )
            ).rejects.toMatchObject({
                errorCode: ClientAuthErrorCodes.stateMismatch,
            });
            expect(broker).not.toHaveBeenCalled();
        });

        it("rejects a broker response with a mismatched issuer before requesting a token", async () => {
            const broker = jest.spyOn(
                PlatformAuthInteractionClient.prototype,
                "acquireToken"
            );
            await expect(
                Authorize.handleResponseCode(
                    {
                        ...validRequest,
                        expectedIssuer:
                            "https://login.microsoftonline.com/common/oauth21/2026-08",
                    },
                    {
                        accountId: "test-account-id",
                        state: validRequest.state,
                        iss: "https://login.microsoftonline.com/other/oauth21/2026-08",
                    },
                    "test-code-verifier",
                    ApiId.acquireTokenRedirect,
                    config,
                    {} as any,
                    cacheManager,
                    cacheManager,
                    eventHandler,
                    logger,
                    performanceClient,
                    new PlatformAuthExtensionHandler(
                        logger,
                        2000,
                        performanceClient
                    )
                )
            ).rejects.toMatchObject({
                errorCode: ClientAuthErrorCodes.issuerMismatch,
            });
            expect(broker).not.toHaveBeenCalled();
        });

        it("translates user_cancelled server errors for ordinary code responses", async () => {
            await expect(
                Authorize.handleResponseCode(
                    validRequest,
                    {
                        error: "access_denied",
                        suberror: BrowserAuthErrorCodes.userCancelled,
                        state: validRequest.state,
                    },
                    "test-code-verifier",
                    ApiId.acquireTokenRedirect,
                    config,
                    {} as any,
                    cacheManager,
                    cacheManager,
                    eventHandler,
                    logger,
                    performanceClient
                )
            ).rejects.toMatchObject({
                errorCode: BrowserAuthErrorCodes.userCancelled,
            });
        });

        it("handleResponseCode instruments clientdata telemetry before processing response", async () => {
            const addFieldsSpy = jest.spyOn(performanceClient, "addFields");
            // clientdata: e|AADSTS65001|consent_required|login.microsoftonline.com|none
            const clientdata =
                "e%7CAADSTS65001%7Cconsent_required%7Clogin.microsoftonline.com%7Cnone";
            const response = {
                // Use accountId so it hits the platformBroker path, which throws without a provider
                accountId: "test-account-id",
                state: validRequest.state,
                clientdata,
            };

            try {
                await Authorize.handleResponseCode(
                    validRequest,
                    response,
                    "code-verifier",
                    ApiId.acquireTokenPopup,
                    config,
                    {} as any, // authClient not needed — accountId path is taken
                    cacheManager,
                    cacheManager,
                    eventHandler,
                    logger,
                    performanceClient
                    // no platformAuthProvider → throws nativeConnectionNotEstablished
                );
            } catch {
                // Expected: nativeConnectionNotEstablished
            }

            // instrumentClientData ran before the throw
            expect(addFieldsSpy).toHaveBeenCalledWith(
                expect.objectContaining({
                    accountType: "AAD",
                }),
                validRequest.correlationId
            );
            expect(addFieldsSpy).toHaveBeenCalledWith(
                expect.objectContaining({
                    serverErrorNo: "AADSTS65001",
                }),
                validRequest.correlationId
            );
            expect(addFieldsSpy).toHaveBeenCalledWith(
                expect.objectContaining({
                    serverSubErrorNo: "consent_required",
                }),
                validRequest.correlationId
            );
            addFieldsSpy.mockRestore();
        });

        it("handleResponseCode preserves the DPoP fallback key for a platform broker attempt", async () => {
            const acquireTokenSpy = jest
                .fn()
                .mockResolvedValue(getTestAuthenticationResult());
            const removeTokenBindingKey = jest
                .fn()
                .mockResolvedValue(undefined);
            const dpopRequest: CommonAuthorizationUrlRequest = {
                ...validRequest,
                authenticationScheme: Constants.AuthenticationScheme.DPOP,
                platformBroker: true,
                dpopJkt: "test-dpop-jkt",
            };

            const result = await Authorize.handleResponseCode(
                dpopRequest,
                {
                    code: "thisIsATestCode",
                    state: dpopRequest.state,
                },
                "test-code-verifier",
                ApiId.acquireTokenPopup,
                config,
                { acquireToken: acquireTokenSpy } as any,
                cacheManager,
                cacheManager,
                eventHandler,
                logger,
                performanceClient,
                undefined,
                { removeTokenBindingKey } as any
            );

            expect(result).toEqual(getTestAuthenticationResult());
            expect(removeTokenBindingKey).not.toHaveBeenCalled();
            expect(acquireTokenSpy).toHaveBeenCalledWith(
                expect.objectContaining({
                    authenticationScheme: Constants.AuthenticationScheme.DPOP,
                    dpopJkt: "test-dpop-jkt",
                    code: "thisIsATestCode",
                    codeVerifier: "test-code-verifier",
                }),
                ApiId.acquireTokenPopup,
                expect.objectContaining({
                    code: "thisIsATestCode",
                })
            );
        });

        it("handleResponseCode passes the DPoP candidate key to the platform broker path", async () => {
            const platformBrokerSpy = jest
                .spyOn(PlatformAuthInteractionClient.prototype, "acquireToken")
                .mockResolvedValue(getTestAuthenticationResult());
            const removeTokenBindingKey = jest
                .fn()
                .mockResolvedValue(undefined);
            const dpopRequest: CommonAuthorizationUrlRequest = {
                ...validRequest,
                authenticationScheme: Constants.AuthenticationScheme.DPOP,
                platformBroker: true,
                dpopJkt: "test-dpop-jkt",
            };
            const nativeMessageHandler = new PlatformAuthExtensionHandler(
                logger,
                2000,
                performanceClient
            );

            const result = await Authorize.handleResponseCode(
                dpopRequest,
                {
                    accountId: "test-account-id",
                    state: dpopRequest.state,
                },
                "test-code-verifier",
                ApiId.acquireTokenPopup,
                config,
                {} as any,
                cacheManager,
                cacheManager,
                eventHandler,
                logger,
                performanceClient,
                nativeMessageHandler,
                { removeTokenBindingKey } as any
            );

            expect(result).toEqual(getTestAuthenticationResult());
            expect(platformBrokerSpy).toHaveBeenCalledWith(
                expect.objectContaining({
                    authenticationScheme: Constants.AuthenticationScheme.DPOP,
                    dpopJkt: "test-dpop-jkt",
                })
            );
            expect(removeTokenBindingKey).not.toHaveBeenCalled();
        });

        it("handleResponseCode removes a generated DPoP key when the platform broker fails", async () => {
            jest.spyOn(
                PlatformAuthInteractionClient.prototype,
                "acquireToken"
            ).mockRejectedValue(new Error("platform broker failure"));
            const removeTokenBindingKey = jest
                .fn()
                .mockResolvedValue(undefined);
            const dpopRequest = {
                ...validRequest,
                authenticationScheme: Constants.AuthenticationScheme.DPOP,
                platformBroker: true,
                dpopJkt: "generated-dpop-jkt",
            };

            await expect(
                Authorize.handleResponseCode(
                    dpopRequest,
                    {
                        accountId: "test-account-id",
                        state: dpopRequest.state,
                    },
                    "test-code-verifier",
                    ApiId.acquireTokenPopup,
                    config,
                    {} as any,
                    cacheManager,
                    cacheManager,
                    eventHandler,
                    logger,
                    performanceClient,
                    new PlatformAuthExtensionHandler(
                        logger,
                        2000,
                        performanceClient
                    ),
                    { removeTokenBindingKey } as any
                )
            ).rejects.toThrow("platform broker failure");

            expect(removeTokenBindingKey).toHaveBeenCalledWith(
                "generated-dpop-jkt",
                dpopRequest.correlationId
            );
        });
    });
    describe("pocd coverage across flows", () => {
        const logger = new Logger({});
        const performanceClient = new StubPerformanceClient();
        const authorityOptions: AuthorityOptions = {
            protocolMode: ProtocolMode.AAD,
            knownAuthorities: [],
            cloudDiscoveryMetadata: "",
            authorityMetadata: "",
        };
        const baseConfig = buildConfiguration(
            { auth: { clientId: TEST_CONFIG.MSAL_CLIENT_ID } },
            true
        );
        const eventHandler = new EventHandler();
        const cacheManager = new BrowserCacheManager(
            TEST_CONFIG.MSAL_CLIENT_ID,
            baseConfig.cache,
            new CryptoOps(logger, performanceClient),
            logger,
            performanceClient,
            eventHandler
        );
        let authority: Authority;

        const validRequest: CommonAuthorizationUrlRequest = {
            authority: TEST_CONFIG.validAuthority,
            scopes: ["openid", "profile"],
            correlationId: TEST_CONFIG.CORRELATION_ID,
            redirectUri: window.location.href,
            state: TEST_STATE_VALUES.TEST_STATE_REDIRECT,
            nonce: ID_TOKEN_CLAIMS.nonce,
            responseMode: Constants.ResponseMode.FRAGMENT,
            codeChallenge: "code-challenge",
            earJwk: validEarJWK,
        };

        const POCD = AADServerParamKeys.POPUP_ORIGIN_CHECK_DONE;

        const formValue = (
            form: HTMLFormElement,
            key: string
        ): string | undefined =>
            (form.elements.namedItem(key) as HTMLInputElement | null)?.value;

        beforeAll(async () => {
            authority = await AuthorityFactory.createDiscoveredInstance(
                TEST_CONFIG.validAuthority,
                baseConfig.system.networkClient,
                cacheManager,
                authorityOptions,
                logger,
                TEST_CONFIG.CORRELATION_ID,
                performanceClient
            );
        });

        it("emits pocd=1 on the authorize URL (redirect, popup and silent iframe share this builder)", async () => {
            const url = await Authorize.getAuthCodeRequestUrl(
                baseConfig,
                authority,
                validRequest,
                logger,
                performanceClient
            );
            expect(new URL(url).searchParams.get(POCD)).toBe("1");
        });

        it("emits pocd=1 on the auth-code form post", async () => {
            const form = await Authorize.getCodeForm(
                document,
                baseConfig,
                authority,
                {
                    ...validRequest,
                    extraQueryParameters: { [POCD]: "0" },
                },
                logger,
                performanceClient
            );
            expect(formValue(form, POCD)).toBe("1");
            expect(new URL(form.action).searchParams.has(POCD)).toBe(false);
        });

        it("emits pocd=1 on the EAR form post", async () => {
            const form = await Authorize.getEARForm(
                document,
                baseConfig,
                authority,
                {
                    ...validRequest,
                    extraQueryParameters: { [POCD]: "0" },
                },
                logger,
                performanceClient
            );
            expect(formValue(form, POCD)).toBe("1");
            expect(new URL(form.action).searchParams.has(POCD)).toBe(false);
        });

        it("emits pocd=1 when the app opts out of the origin check", async () => {
            const config = buildConfiguration(
                {
                    auth: {
                        clientId: TEST_CONFIG.MSAL_CLIENT_ID,
                        originCheck: false,
                    },
                },
                true
            );
            const url = await Authorize.getAuthCodeRequestUrl(
                config,
                authority,
                validRequest,
                logger,
                performanceClient
            );
            expect(new URL(url).searchParams.get(POCD)).toBe("1");
        });

        it("omits pocd when the top window has a cross-origin opener", async () => {
            const originalOpener = window.opener;
            window.opener = {
                get location(): Location {
                    throw new Error("SecurityError");
                },
            } as unknown as Window;

            try {
                const url = await Authorize.getAuthCodeRequestUrl(
                    baseConfig,
                    authority,
                    validRequest,
                    logger,
                    performanceClient
                );
                expect(new URL(url).searchParams.has(POCD)).toBe(false);
            } finally {
                window.opener = originalOpener;
            }
        });

        it("honors an explicit request assertion over the computed value", async () => {
            const originalOpener = window.opener;
            window.opener = {
                get location(): Location {
                    throw new Error("SecurityError");
                },
            } as unknown as Window;

            try {
                const url = await Authorize.getAuthCodeRequestUrl(
                    baseConfig,
                    authority,
                    { ...validRequest, popupOriginCheckDone: true },
                    logger,
                    performanceClient
                );
                expect(new URL(url).searchParams.get(POCD)).toBe("1");
            } finally {
                window.opener = originalOpener;
            }
        });
    });
});
