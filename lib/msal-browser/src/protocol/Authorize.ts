/*
 * Copyright (c) Microsoft Corporation. All rights reserved.
 * Licensed under the MIT License.
 */

import {
    Authority,
    AuthorizeProtocol,
    ClientConfigurationErrorCodes,
    CommonAuthorizationUrlRequest,
    createClientConfigurationError,
    invokeAsync,
    IPerformanceClient,
    Logger,
    PerformanceEvents,
    ProtocolMode,
    RequestParameterBuilder,
    CommonAuthorizationCodeRequest,
    AuthorizationCodeClient,
    ProtocolUtils,
    ThrottlingUtils,
    AuthorizeResponse,
    ResponseHandler,
    TimeUtils,
    AuthorizationCodePayload,
    ServerAuthorizationTokenResponse,
    Constants,
    AADServerParamKeys,
    ITokenBindingKeyManager,
    AuthError,
} from "@azure/msal-common/browser";
import * as BrowserPerformanceEvents from "../telemetry/BrowserPerformanceEvents.js";
import { BrowserConfiguration } from "../config/Configuration.js";
import { computePocd } from "../utils/PopupOriginCheck.js";
import { ApiId, BrowserConstants } from "../utils/BrowserConstants.js";
import { version } from "../packageMetadata.js";
import { CryptoOps } from "../crypto/CryptoOps.js";
import {
    BrowserAuthErrorCodes,
    createBrowserAuthError,
} from "../error/BrowserAuthError.js";
import { AuthenticationResult } from "../response/AuthenticationResult.js";
import { InteractionHandler } from "../interaction_handler/InteractionHandler.js";
import { BrowserCacheManager } from "../cache/BrowserCacheManager.js";
import { PlatformAuthInteractionClient } from "../interaction_client/PlatformAuthInteractionClient.js";
import { EventHandler } from "../event/EventHandler.js";
import {
    decryptAsymmetricEarResponse,
    decryptEarResponse,
    generateAsymmetricEarApv,
    generateAsymmetricEarKey,
    generateEarKey,
} from "../crypto/BrowserCrypto.js";
import { base64Encode } from "../encode/Base64Encode.js";
import { AsymmetricEarSubErrors } from "../error/AsymmetricEarSubErrors.js";
import { IPlatformAuthHandler } from "../broker/nativeBroker/IPlatformAuthHandler.js";
import { TokenBindingKeyManager } from "../crypto/TokenBindingKeyManager.js";
import { removeTokenBindingKeyOnFailure } from "../request/RequestHelpers.js";

/**
 * Parsed representation of the clientdata response parameter from the /authorize endpoint.
 *
 * Format: urlencoded(account_type|error|sub_error|cloud_instance|caller_data_boundary)
 */
type ClientData = {
    /** Account type: MSA, AAD */
    accountType: string;
    /** Error code string (e.g. "0x8004345C" for MSA) */
    error: string;
    /** Sub-error code string (e.g. "0x80043588" for MSA) */
    subError: string;
    /** Cloud instance hostname (e.g. "login.microsoftonline.com") */
    cloudInstance: string;
    /** Caller data boundary (e.g. "none" for MSA) */
    callerDataBoundary: string;
};

const clientDataAccountTypeMapping = new Map([
    ["e", "AAD"],
    ["m", "MSA"],
]);

/**
 * Parses the clientdata response parameter from the /authorize endpoint.
 *
 * Logically, the clientdata value is URL-encoded and pipe-delimited:
 *   urlencoded(account_type | error | sub_error | cloud_instance | caller_data_boundary)
 *
 * In normal browser flows, this value may already have been URL-decoded
 * (e.g. by URLSearchParams). This function will only apply decodeURIComponent
 * when the string appears to contain percent-encoded sequences to avoid
 * double-decoding.
 *
 * @param clientdata - The raw clientdata string from the authorize response
 * @returns Parsed ClientData object, or null if the input is empty/invalid
 */
export function parseClientData(clientdata?: string): ClientData | null {
    if (!clientdata) {
        return null;
    }

    try {
        // Only decode when the string appears to contain percent-encoded sequences
        const shouldDecode = /%(?:[0-9A-Fa-f]{2})/.test(clientdata);
        const decoded = shouldDecode
            ? decodeURIComponent(clientdata)
            : clientdata;
        const parts = decoded.split("|");

        if (parts.length < 5) {
            return null;
        }

        return {
            accountType:
                clientDataAccountTypeMapping.get(parts[0]?.trim() || "") || "",
            error: parts[1]?.trim() || "",
            subError: parts[2]?.trim() || "",
            cloudInstance: parts[3]?.trim() || "",
            callerDataBoundary: parts[4]?.trim() || "",
        };
    } catch {
        return null;
    }
}

/**
 * Instruments account type, error, and suberror from clientdata
 */
function instrumentClientData(
    response: AuthorizeResponse,
    correlationId: string,
    performanceClient: IPerformanceClient
): void {
    const parsed = parseClientData(response.clientdata);
    parsed?.accountType &&
        performanceClient.addFields(
            { accountType: parsed.accountType },
            correlationId
        );
    parsed?.error &&
        performanceClient.addFields(
            { serverErrorNo: parsed.error },
            correlationId
        );
    parsed?.subError &&
        performanceClient.addFields(
            { serverSubErrorNo: parsed.subError },
            correlationId
        );
}

/**
 * Returns map of parameters that are applicable to all calls to /authorize whether using PKCE or EAR
 * @param config
 * @param authority
 * @param request
 * @param logger
 * @param performanceClient
 * @returns
 */
async function getStandardParameters(
    config: BrowserConfiguration,
    authority: Authority,
    request: CommonAuthorizationUrlRequest,
    logger: Logger,
    performanceClient: IPerformanceClient
): Promise<Map<string, string>> {
    const parameters = AuthorizeProtocol.getStandardAuthorizeRequestParameters(
        { ...config.auth, authority: authority },
        {
            ...request,
            /*
             * Computed here rather than per flow so every authorize request
             * carries it — GET, POST and EAR, interactive and silent alike.
             * A request may assert it instead when the topology, rather than
             * the current window, is what makes the popup unreachable.
             */
            popupOriginCheckDone:
                request.popupOriginCheckDone ?? computePocd(config) === 1,
        },
        logger,
        performanceClient
    );
    RequestParameterBuilder.addLibraryInfo(parameters, {
        sku: BrowserConstants.MSAL_SKU,
        version: version,
        os: "",
        cpu: "",
    });
    if (config.system.protocolMode !== ProtocolMode.OIDC) {
        RequestParameterBuilder.addApplicationTelemetry(
            parameters,
            config.telemetry.application
        );
    }

    if (request.platformBroker) {
        // signal ests that this is a WAM call
        RequestParameterBuilder.addNativeBroker(parameters);

        // instrument JS-platform bridge specific fields
        performanceClient.addFields(
            {
                isPlatformAuthorizeRequest: true,
            },
            request.correlationId
        );

        // pass the req_cnf for POP
        if (
            request.authenticationScheme ===
                Constants.AuthenticationScheme.POP &&
            request.reqCnf
        ) {
            RequestParameterBuilder.addPopToken(parameters, request.reqCnf);
        }
    }

    if (
        request.authenticationScheme === Constants.AuthenticationScheme.DPOP &&
        !request.platformBroker &&
        request.dpopJkt
    ) {
        parameters.set(AADServerParamKeys.DPOP_JKT, request.dpopJkt);
    }

    RequestParameterBuilder.instrumentBrokerParams(
        parameters,
        request.correlationId,
        performanceClient
    );

    return parameters;
}

/**
 * Gets the full /authorize URL with request parameters when using Auth Code + PKCE
 * @param config
 * @param authority
 * @param request
 * @param logger
 * @param performanceClient
 * @returns
 */
export async function getAuthCodeRequestUrl(
    config: BrowserConfiguration,
    authority: Authority,
    request: CommonAuthorizationUrlRequest,
    logger: Logger,
    performanceClient: IPerformanceClient
): Promise<string> {
    if (!request.codeChallenge) {
        throw createClientConfigurationError(
            ClientConfigurationErrorCodes.pkceParamsMissing,
            request.correlationId
        );
    }

    const parameters = await invokeAsync(
        getStandardParameters,
        BrowserPerformanceEvents.GetStandardParams,
        logger,
        performanceClient,
        request.correlationId
    )(config, authority, request, logger, performanceClient);
    RequestParameterBuilder.addResponseType(
        parameters,
        Constants.OAuthResponseType.CODE
    );

    RequestParameterBuilder.addCodeChallengeParams(
        parameters,
        request.codeChallenge,
        Constants.S256_CODE_CHALLENGE_METHOD
    );

    // Merge extraQueryParameters and extraParameters to be appended to request URL
    RequestParameterBuilder.addExtraParameters(parameters, {
        ...request.extraQueryParameters,
        ...request.extraParameters,
    });

    return AuthorizeProtocol.getAuthorizeUrl(authority, parameters);
}

/** Action URL + POST-body fields for a /authorize form submission. */
export type AuthorizeFormData = {
    action: string;
    fields: Record<string, string>;
};

function getAuthorizeFormAction(
    authority: Authority,
    request: CommonAuthorizationUrlRequest,
    parameters: Map<string, string>
): string {
    const queryParams = new Map<string, string>();
    RequestParameterBuilder.addExtraParameters(
        queryParams,
        request.extraQueryParameters || {}
    );
    if (parameters.has(AADServerParamKeys.POPUP_ORIGIN_CHECK_DONE)) {
        queryParams.delete(AADServerParamKeys.POPUP_ORIGIN_CHECK_DONE);
    }
    RequestParameterBuilder.addCorrelationId(
        queryParams,
        request.correlationId
    );
    return AuthorizeProtocol.getAuthorizeUrl(authority, queryParams);
}

/**
 * Prepares the selected EAR construction.
 * @internal
 */
export async function initializeEarRequest(
    config: BrowserConfiguration,
    request: CommonAuthorizationUrlRequest,
    logger: Logger,
    performanceClient: IPerformanceClient
): Promise<CommonAuthorizationUrlRequest> {
    if (!config.experimental.enableAsymmetricEar) {
        const earJwk = await invokeAsync(
            generateEarKey,
            BrowserPerformanceEvents.GenerateEarKey,
            logger,
            performanceClient,
            request.correlationId
        )();
        return {
            ...request,
            earJwk,
            asymmetricEar: undefined,
        };
    }
    try {
        const { privateJwk, publicJwk } = await invokeAsync(
            generateAsymmetricEarKey,
            BrowserPerformanceEvents.GenerateAsymmetricEarKey,
            logger,
            performanceClient,
            request.correlationId
        )();
        const apv = generateAsymmetricEarApv(publicJwk);
        const earJwk = base64Encode(JSON.stringify(publicJwk));
        return {
            ...request,
            earJwk,
            asymmetricEar: { privateJwk, apv },
        };
    } catch (error) {
        if (error instanceof AuthError) {
            throw error;
        }
        throw createBrowserAuthError(
            BrowserAuthErrorCodes.asymmetricEarKeyError,
            request.correlationId,
            AsymmetricEarSubErrors.RequestInitializationFailed
        );
    }
}

/**
 * Builds the action URL + POST-body fields for the EAR /authorize form.
 */
export async function getEARFormData(
    config: BrowserConfiguration,
    authority: Authority,
    request: CommonAuthorizationUrlRequest,
    logger: Logger,
    performanceClient: IPerformanceClient
): Promise<AuthorizeFormData> {
    if (!request.earJwk) {
        throw createBrowserAuthError(
            BrowserAuthErrorCodes.earJwkEmpty,
            request.correlationId
        );
    }

    const parameters = await getStandardParameters(
        config,
        authority,
        request,
        logger,
        performanceClient
    );

    RequestParameterBuilder.addResponseType(
        parameters,
        Constants.OAuthResponseType.IDTOKEN_TOKEN_REFRESHTOKEN
    );
    try {
        RequestParameterBuilder.addEARParameters(
            parameters,
            request.earJwk,
            request.asymmetricEar
                ? base64Encode(
                      JSON.stringify({
                          alg: "ECDH-ES",
                          enc: "A256GCM",
                          apv: request.asymmetricEar.apv,
                      })
                  )
                : undefined
        );
    } catch {
        throw createBrowserAuthError(
            BrowserAuthErrorCodes.asymmetricEarKeyError,
            request.correlationId,
            AsymmetricEarSubErrors.RequestEncodingFailed
        );
    }

    // Also add codeChallenge as backup in case EAR is not supported
    RequestParameterBuilder.addCodeChallengeParams(
        parameters,
        request.codeChallenge,
        Constants.S256_CODE_CHALLENGE_METHOD
    );

    RequestParameterBuilder.addExtraParameters(parameters, {
        ...request.extraParameters,
    });

    const action = getAuthorizeFormAction(authority, request, parameters);

    return { action, fields: Object.fromEntries(parameters) };
}

/**
 * Gets the form that will be posted to /authorize with request parameters when using EAR
 */
export async function getEARForm(
    frame: Document,
    config: BrowserConfiguration,
    authority: Authority,
    request: CommonAuthorizationUrlRequest,
    logger: Logger,
    performanceClient: IPerformanceClient
): Promise<HTMLFormElement> {
    const { action, fields } = await getEARFormData(
        config,
        authority,
        request,
        logger,
        performanceClient
    );
    return createForm(frame, action, fields);
}

/**
 * Builds the action URL + POST-body fields for the auth-code /authorize form.
 */
export async function getCodeFormData(
    config: BrowserConfiguration,
    authority: Authority,
    request: CommonAuthorizationUrlRequest,
    logger: Logger,
    performanceClient: IPerformanceClient
): Promise<AuthorizeFormData> {
    const parameters = await getStandardParameters(
        config,
        authority,
        request,
        logger,
        performanceClient
    );

    RequestParameterBuilder.addResponseType(
        parameters,
        Constants.OAuthResponseType.CODE
    );

    RequestParameterBuilder.addCodeChallengeParams(
        parameters,
        request.codeChallenge,
        request.codeChallengeMethod || Constants.S256_CODE_CHALLENGE_METHOD
    );

    // Add extraParameters to the request body
    RequestParameterBuilder.addExtraParameters(parameters, {
        ...request.extraParameters,
    });

    const action = getAuthorizeFormAction(authority, request, parameters);

    return { action, fields: Object.fromEntries(parameters) };
}

/**
 * Gets the form that will be posted to /authorize with request parameters when using POST method
 */
export async function getCodeForm(
    frame: Document,
    config: BrowserConfiguration,
    authority: Authority,
    request: CommonAuthorizationUrlRequest,
    logger: Logger,
    performanceClient: IPerformanceClient
): Promise<HTMLFormElement> {
    const { action, fields } = await getCodeFormData(
        config,
        authority,
        request,
        logger,
        performanceClient
    );
    return createForm(frame, action, fields);
}

/**
 * Creates a POST `<form>` in the provided document with the given auth
 * parameters as hidden inputs, targeting `action`. Shared by the popup auth
 * flows (`getEARForm` / `getCodeForm`) and the popup-relay page
 * (`runPopupRelay`) so the form is built one way only.
 *
 * @param frame - document to create the form in
 * @param action - form action (the /authorize URL)
 * @param fields - POST-body fields
 * @internal
 */
export function createForm(
    frame: Document,
    action: string,
    fields: Record<string, string>
): HTMLFormElement {
    const form = frame.createElement("form");
    form.method = "post";
    form.action = action;

    Object.keys(fields).forEach((name) => {
        const input = frame.createElement("input");
        input.hidden = true;
        input.name = name;
        input.value = fields[name];
        form.appendChild(input);
    });

    frame.body.appendChild(form);
    return form;
}

/**
 * Response handler when server returns accountId on the /authorize request
 * @param request
 * @param accountId
 * @param apiId
 * @param config
 * @param browserStorage
 * @param nativeStorage
 * @param eventHandler
 * @param logger
 * @param performanceClient
 * @param nativeMessageHandler
 * @returns
 */
export async function handleResponsePlatformBroker(
    request: CommonAuthorizationUrlRequest,
    accountId: string,
    apiId: ApiId,
    config: BrowserConfiguration,
    browserStorage: BrowserCacheManager,
    nativeStorage: BrowserCacheManager,
    eventHandler: EventHandler,
    logger: Logger,
    performanceClient: IPerformanceClient,
    platformAuthProvider?: IPlatformAuthHandler,
    tokenBindingKeyManager: ITokenBindingKeyManager = new TokenBindingKeyManager(
        logger,
        performanceClient
    )
): Promise<AuthenticationResult> {
    logger.verbose(
        "Account id found, calling WAM for token",
        request.correlationId
    );

    if (!platformAuthProvider) {
        throw createBrowserAuthError(
            BrowserAuthErrorCodes.nativeConnectionNotEstablished,
            request.correlationId
        );
    }
    const browserCrypto = new CryptoOps(logger, performanceClient);
    const nativeInteractionClient = new PlatformAuthInteractionClient(
        config,
        browserStorage,
        browserCrypto,
        logger,
        eventHandler,
        config.system.navigationClient,
        apiId,
        performanceClient,
        platformAuthProvider,
        accountId,
        nativeStorage,
        request.correlationId,
        tokenBindingKeyManager
    );
    const { userRequestState } = ProtocolUtils.parseRequestState(
        browserCrypto.base64Decode,
        request.state,
        request.correlationId
    );
    const brokerRequest = {
        ...request,
        state: userRequestState,
        prompt: undefined, // Server should handle the prompt, ideally native broker can do this part silently
    };
    delete brokerRequest.asymmetricEar;
    try {
        return await invokeAsync(
            nativeInteractionClient.acquireToken.bind(nativeInteractionClient),
            BrowserPerformanceEvents.NativeInteractionClientAcquireToken,
            logger,
            performanceClient,
            request.correlationId
        )(brokerRequest);
    } catch (e) {
        await removeTokenBindingKeyOnFailure(
            request,
            tokenBindingKeyManager,
            logger,
            performanceClient
        );
        throw e;
    }
}

/**
 * Response handler when server returns code on the /authorize request
 * @param request
 * @param response
 * @param codeVerifier
 * @param authClient
 * @param browserStorage
 * @param logger
 * @param performanceClient
 * @returns
 */
export async function handleResponseCode(
    request: CommonAuthorizationUrlRequest,
    response: AuthorizeResponse,
    codeVerifier: string,
    apiId: ApiId,
    config: BrowserConfiguration,
    authClient: AuthorizationCodeClient,
    browserStorage: BrowserCacheManager,
    nativeStorage: BrowserCacheManager,
    eventHandler: EventHandler,
    logger: Logger,
    performanceClient: IPerformanceClient,
    platformAuthProvider?: IPlatformAuthHandler,
    tokenBindingKeyManager: ITokenBindingKeyManager = new TokenBindingKeyManager(
        logger,
        performanceClient
    )
): Promise<AuthenticationResult> {
    // Remove throttle if it exists
    ThrottlingUtils.removeThrottle(
        browserStorage,
        config.auth.clientId,
        request
    );

    // Instrument clientdata telemetry fields from the authorize response
    instrumentClientData(response, request.correlationId, performanceClient);

    AuthorizeProtocol.validateAuthorizationResponse(
        response,
        request.state,
        request.correlationId,
        request.expectedIssuer
    );
    logger.info("iss validation successful", request.correlationId);

    if (response.accountId) {
        AuthorizeProtocol.validateAuthorizationResponse(
            response,
            request.state,
            request.correlationId
        );
        return invokeAsync(
            handleResponsePlatformBroker,
            BrowserPerformanceEvents.HandleResponsePlatformBroker,
            logger,
            performanceClient,
            request.correlationId
        )(
            request,
            response.accountId,
            apiId,
            config,
            browserStorage,
            nativeStorage,
            eventHandler,
            logger,
            performanceClient,
            platformAuthProvider,
            tokenBindingKeyManager
        );
    }
    const authCodeRequest: CommonAuthorizationCodeRequest = {
        ...request,
        code: response.code || "",
        codeVerifier: codeVerifier,
    };
    // Create popup interaction handler.
    const interactionHandler = new InteractionHandler(
        authClient,
        browserStorage,
        authCodeRequest,
        logger,
        performanceClient
    );
    // Handle response from hash string.
    const result = await invokeAsync(
        interactionHandler.handleCodeResponse.bind(interactionHandler),
        BrowserPerformanceEvents.HandleCodeResponse,
        logger,
        performanceClient,
        request.correlationId
    )(response, request, apiId);

    return result;
}

/**
 * Response handler when server returns ear_jwe on the /authorize request
 * @param request
 * @param response
 * @param apiId
 * @param config
 * @param authority
 * @param browserStorage
 * @param nativeStorage
 * @param eventHandler
 * @param logger
 * @param performanceClient
 * @param nativeMessageHandler
 * @returns
 */
export async function handleResponseEAR(
    request: CommonAuthorizationUrlRequest,
    response: AuthorizeResponse,
    apiId: ApiId,
    config: BrowserConfiguration,
    authority: Authority,
    browserStorage: BrowserCacheManager,
    nativeStorage: BrowserCacheManager,
    eventHandler: EventHandler,
    logger: Logger,
    performanceClient: IPerformanceClient,
    platformAuthProvider?: IPlatformAuthHandler,
    tokenBindingKeyManager: ITokenBindingKeyManager = new TokenBindingKeyManager(
        logger,
        performanceClient
    )
): Promise<AuthenticationResult> {
    // Remove throttle if it exists
    ThrottlingUtils.removeThrottle(
        browserStorage,
        config.auth.clientId,
        request
    );

    // Instrument clientdata telemetry fields from the authorize response
    instrumentClientData(response, request.correlationId, performanceClient);

    // Validate state & check response for errors
    AuthorizeProtocol.validateAuthorizationResponse(
        response,
        request.state,
        request.correlationId,
        request.expectedIssuer
    );

    if (!response.ear_jwe) {
        throw createBrowserAuthError(
            BrowserAuthErrorCodes.earJweEmpty,
            request.correlationId
        );
    }

    if (!request.earJwk) {
        throw createBrowserAuthError(
            BrowserAuthErrorCodes.earJwkEmpty,
            request.correlationId
        );
    }

    let plaintext: string;
    if (request.asymmetricEar) {
        plaintext = await invokeAsync(
            decryptAsymmetricEarResponse,
            BrowserPerformanceEvents.DecryptEarResponse,
            logger,
            performanceClient,
            request.correlationId
        )(
            request.asymmetricEar.privateJwk,
            request.asymmetricEar.apv,
            response.ear_jwe,
            request.asymmetricEar.apv,
            { logger, performanceClient, correlationId: request.correlationId }
        );
    } else {
        plaintext = await invokeAsync(
            decryptEarResponse,
            BrowserPerformanceEvents.DecryptEarResponse,
            logger,
            performanceClient,
            request.correlationId
        )(request.earJwk, response.ear_jwe);
    }
    let decryptedData: AuthorizeResponse & ServerAuthorizationTokenResponse;
    try {
        decryptedData = JSON.parse(plaintext);
    } catch {
        throw createBrowserAuthError(
            BrowserAuthErrorCodes.failedToDecryptEarResponse,
            request.correlationId,
            AsymmetricEarSubErrors.InvalidDecryptedResponsePayload
        );
    }

    if (decryptedData.accountId) {
        return invokeAsync(
            handleResponsePlatformBroker,
            BrowserPerformanceEvents.HandleResponsePlatformBroker,
            logger,
            performanceClient,
            request.correlationId
        )(
            request,
            decryptedData.accountId,
            apiId,
            config,
            browserStorage,
            nativeStorage,
            eventHandler,
            logger,
            performanceClient,
            platformAuthProvider,
            tokenBindingKeyManager
        );
    }

    const responseHandler = new ResponseHandler(
        config.auth.clientId,
        browserStorage,
        new CryptoOps(logger, performanceClient),
        logger,
        performanceClient,
        null,
        null,
        tokenBindingKeyManager
    );

    // Validate response. This function throws a server error if an error is returned by the server.
    responseHandler.validateTokenResponse(decryptedData, request.correlationId);

    // Temporary until response handler is refactored to be more flow agnostic.
    const additionalData: AuthorizationCodePayload = {
        code: "",
        state: request.state,
        nonce: request.nonce,
        client_info: decryptedData.client_info,
        cloud_graph_host_name: decryptedData.cloud_graph_host_name,
        cloud_instance_host_name: decryptedData.cloud_instance_host_name,
        cloud_instance_name: decryptedData.cloud_instance_name,
        msgraph_host: decryptedData.msgraph_host,
    };

    return (await invokeAsync(
        responseHandler.handleServerTokenResponse.bind(responseHandler),
        PerformanceEvents.HandleServerTokenResponse,
        logger,
        performanceClient,
        request.correlationId
    )(
        decryptedData,
        authority,
        TimeUtils.nowSeconds(),
        request,
        apiId,
        additionalData,
        undefined,
        undefined,
        undefined,
        undefined
    )) as AuthenticationResult;
}
