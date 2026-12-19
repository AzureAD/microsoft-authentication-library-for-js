/*
 * Copyright (c) Microsoft Corporation. All rights reserved.
 * Licensed under the MIT License.
 */

import {
    SystemOptions,
    LoggerOptions,
    INetworkModule,
    DEFAULT_SYSTEM_OPTIONS,
    ProtocolMode,
    OIDCOptions,
    LogLevel,
    StubbedNetworkModule,
    AzureCloudInstance,
    AzureCloudOptions,
    ApplicationTelemetry,
    createClientConfigurationError,
    ClientConfigurationErrorCodes,
    IPerformanceClient,
    StubPerformanceClient,
    Logger,
    Constants,
} from "@azure/msal-common/browser";
import { BrowserCacheLocation } from "../utils/BrowserConstants.js";
import { topOpenerIsSameOriginOrAbsent } from "../utils/PopupOriginCheck.js";
import { INavigationClient } from "../navigation/INavigationClient.js";
import { NavigationClient } from "../navigation/NavigationClient.js";
import { FetchClient } from "../network/FetchClient.js";
import { name, version } from "../packageMetadata.js";

// Default timeout for popup windows and iframes in milliseconds
export const DEFAULT_POPUP_TIMEOUT_MS = 60000;
export const DEFAULT_IFRAME_TIMEOUT_MS = 10000;
export const DEFAULT_REDIRECT_TIMEOUT_MS = 30000;
export const DEFAULT_NATIVE_BROKER_HANDSHAKE_TIMEOUT_MS = 2000;

/**
 * Use this to configure the auth options in the Configuration object
 */
export type BrowserAuthOptions = {
    /**
     * Client ID of your app registered with our Application registration portal : https://portal.azure.com/#blade/Microsoft_AAD_IAM/ActiveDirectoryMenuBlade/RegisteredAppsPreview in Microsoft Identity Platform
     */
    clientId: string;
    /**
     * You can configure a specific authority, defaults to " " or "https://login.microsoftonline.com/common"
     */
    authority?: string;
    /**
     * An array of URIs that are known to be valid. Used in B2C scenarios.
     */
    knownAuthorities?: Array<string>;
    /**
     * A string containing the cloud discovery response. Used in AAD scenarios.
     */
    cloudDiscoveryMetadata?: string;
    /**
     * A string containing the .well-known/openid-configuration endpoint response
     */
    authorityMetadata?: string;
    /**
     * The redirect URI where authentication responses can be received by your application. It must exactly match one of the redirect URIs registered in the Azure portal.
     */
    redirectUri?: string;
    /**
     * The redirect URI where the window navigates after a successful logout.
     */
    postLogoutRedirectUri?: string | null;

    /**
     * URI of a first-party, top-level "popup-relay" page used to acquire tokens
     * interactively from inside a cross-origin iframe that an untrusted host has
     * embedded (where third-party storage partitioning and COOP break the normal
     * popup flow). When set, `acquireTokenPopup` opens this page top-level
     * instead of navigating the popup straight to the IdP, and the page must call
     * `runPopupRelay()`. Resolved relative to the app origin, so it must be
     * same-origin as the embedded frame.
     *
     * This is a browser SPA-only mechanism (`PublicClientApplication` in
     * `@azure/msal-browser`): it brokers the standard interactive popup
     * auth-code flow through a same-origin page. It does not apply to native
     * app, platform broker (WAM), Nested App Auth, or confidential-client /
     * server-side scenarios.
     */
    popupRelayUri?: string;

    /**
     * Wire protocol served by popupRelayUri. Defaults to 1 for compatibility
     * with existing relay pages. Version 1 is deprecated due to security
     * concerns: it executes URL-fragment descriptors without authenticating
     * their provenance. Set to 2 with a separately deployed endpoint calling
     * runPopupRelay({ protocolVersion: 2 }) for authenticated handoff, then
     * retire the v1 endpoint. Version 2 never falls back to legacy execution.
     */
    popupRelayProtocolVersion?: 1 | 2;

    /**
     * Array of capabilities which will be added to the claims.access_token.xms_cc request property on every network request.
     */
    clientCapabilities?: Array<string>;
    /**
     * Enum that configures options for the OIDC protocol mode.
     */
    OIDCOptions?: OIDCOptions;
    /**
     * Enum that represents the Azure Cloud to use.
     */
    azureCloudOptions?: AzureCloudOptions;
    /**
     * Callback that will be passed the url that MSAL will navigate to in redirect flows. Returning false in the callback will stop navigation.
     */
    onRedirectNavigate?: (url: string) => boolean | void;
    /**
     * Flag of whether the STS will send back additional parameters to specify where the tokens should be retrieved from.
     */
    instanceAware?: boolean;
    /**
     * Flag on whether a resource parameter is required for token requests. Used for MCP flows.
     */
    isMcp?: boolean;
    /**
     * If set to true, MSAL will make a background SSO verification call after successful interactive authentication.
     * This adds an extra network call, so it is recommended to leave this set to false unless your application has a specific need for it.
     * Additional network calls may occur after interactive authentication flows such as acquireTokenPopup and handleRedirectPromise.
     * This is a boolean flag and defaults to false if not specified.
     */
    verifySSO?: boolean;
    /**
     * Compute whether to send `pocd=1` on authorize and logout requests.
     * Set to `false` to always assert it and accept responsibility for the framing threat model.
     * Defaults to `true`; legacy polling defaults it to `false` unless explicitly set.
     *
     * See [Cross-Origin-Opener-Policy and popup responses](https://github.com/AzureAD/microsoft-authentication-library-for-js/blob/dev/lib/msal-browser/docs/configuration.md#cross-origin-opener-policy-and-popup-responses).
     */
    originCheck?: boolean;
};

/** @internal */
export type InternalAuthOptions = Omit<
    Required<BrowserAuthOptions>,
    "onRedirectNavigate"
> & {
    OIDCOptions: Required<OIDCOptions>;
    onRedirectNavigate?: (url: string) => boolean | void;
};

/**
 * Use this to configure the below cache configuration options:
 */
export type CacheOptions = {
    /**
     * Used to specify the cacheLocation user wants to set. Valid values are "localStorage", "sessionStorage" and "memoryStorage".
     */
    cacheLocation?: BrowserCacheLocation | string;
    /**
     * Used to specify the number of days cache entries written by previous versions of MSAL.js should be retained in the browser. Defaults to 5 days.
     */
    cacheRetentionDays?: number;
};

export type BrowserSystemOptions = SystemOptions & {
    /**
     * Used to initialize the Logger object (See ClientConfiguration.ts)
     */
    loggerOptions?: LoggerOptions;
    /**
     * Network interface implementation
     */
    networkClient?: INetworkModule;
    /**
     * Override the methods used to navigate to other webpages. Particularly useful if you are using a client-side router
     */
    navigationClient?: INavigationClient;
    /**
     * Sets the timeout for waiting for response from a popup using BroadcastChannel
     */
    popupBridgeTimeout?: number;
    /**
     * Sets the timeout for waiting for response from an iframe using BroadcastChannel
     */
    iframeBridgeTimeout?: number;
    /**
     * Use same-origin URL polling instead of the redirect bridge for popup and silent iframe responses.
     * Requires a passive same-origin callback and a COOP-compatible popup round-trip.
     * Defaults to `false`. When enabled, {@link BrowserAuthOptions.originCheck} defaults to `false`.
     *
     * See [Cross-Origin-Opener-Policy and popup responses](https://github.com/AzureAD/microsoft-authentication-library-for-js/blob/dev/lib/msal-browser/docs/configuration.md#cross-origin-opener-policy-and-popup-responses).
     */
    enableLegacyPolling?: boolean;
    /**
     * Time to wait for redirection to occur before resolving promise
     */
    redirectNavigationTimeout?: number;
    /**
     * Sets whether popups are opened and navigated to later. By default, this flag is set to true. When set to true, blank popups are opened and navigates to login domain. When set to false, popups are opened directly to the login domain.
     */
    navigatePopups?: boolean;
    /**
     * Flag to enable redirect opertaions when the app is rendered in an iframe (to support scenarios such as embedded B2C login).
     */
    allowRedirectInIframe?: boolean;
    /**
     * Flag to enable native broker support (e.g. acquiring tokens from WAM on Windows, MacBroker on Mac).
     * Defaults to true except in OIDC protocol mode. Set to false to disable platform brokering.
     */
    allowPlatformBroker?: boolean;
    /**
     * Sets the timeout for waiting for the native broker handshake to resolve
     */
    nativeBrokerHandshakeTimeout?: number;
    /**
     * Enum that represents the protocol that msal follows. Used for configuring proper endpoints.
     */
    protocolMode?: ProtocolMode;
    /**
     * @deprecated This option will be removed in a future release.
     * Flag to enable emitting telemetry to the STS. When disabled, failed requests are not cached to browser storage and x-client-current-telemetry, x-client-last-telemetry parameters are not sent to the STS. Defaults to false.
     */
    serverTelemetryEnabled?: boolean;
};

/**
 * Options for configuring experimental features. These features do not follow
 * semver and may be changed or removed without a major version bump. Use with caution.
 * @public
 */
export type BrowserExperimentalOptions = {
    /**
     * Opts EAR requests into asymmetric encryption. Defaults to false.
     * Requires system.protocolMode to be ProtocolMode.EAR.
     */
    enableAsymmetricEar?: boolean;
    /**
     * Enables iframe timeout telemetry experiment for silent iframe bridge monitoring.
     */
    iframeTimeoutTelemetry?: boolean;
    /**
     * Flag to enable native broker support through DOM APIs in Edge
     */
    allowPlatformBrokerWithDOM?: boolean;
};

/**
 * Telemetry Options
 */
export type BrowserTelemetryOptions = {
    /**
     * Telemetry information sent on request
     * - appName: Unique string name of an application
     * - appVersion: Version of the application using MSAL
     */
    application?: ApplicationTelemetry;

    client?: IPerformanceClient;
};

/**
 * This object allows you to configure important elements of MSAL functionality and is passed into the constructor of PublicClientApplication
 */
export type Configuration = {
    /**
     * This is where you configure auth elements like clientID, authority used for authenticating against the Microsoft Identity Platform
     */
    auth: BrowserAuthOptions;
    /**
     * This is where you configure cache location and whether to store cache in cookies
     */
    cache?: CacheOptions;
    /**
     * This is where you can configure the network client, logger, token renewal offset
     */
    system?: BrowserSystemOptions;
    /**
     * This is where you can configure experimental features. These do not follow semver and may be changed or removed without a major version bump. Use with caution.
     */
    experimental?: BrowserExperimentalOptions;
    /**
     * This is where you can configure telemetry data and options
     */
    telemetry?: BrowserTelemetryOptions;
};

/** @internal */
export type BrowserConfiguration = {
    auth: InternalAuthOptions;
    cache: Required<CacheOptions>;
    system: Required<BrowserSystemOptions>;
    experimental: Required<BrowserExperimentalOptions>;
    telemetry: Required<BrowserTelemetryOptions>;
};

/**
 * MSAL function that sets the default options when not explicitly configured from app developer
 *
 * @param auth
 * @param cache
 * @param system
 *
 * @returns Configuration object
 */
export function buildConfiguration(
    {
        auth: userInputAuth,
        cache: userInputCache,
        system: userInputSystem,
        experimental: userInputExperimental,
        telemetry: userInputTelemetry,
    }: Configuration,
    isBrowserEnvironment: boolean
): BrowserConfiguration {
    // Default auth options for browser
    const DEFAULT_AUTH_OPTIONS: InternalAuthOptions = {
        clientId: "",
        authority: `${Constants.DEFAULT_AUTHORITY}`,
        knownAuthorities: [],
        cloudDiscoveryMetadata: "",
        authorityMetadata: "",
        redirectUri:
            typeof window !== "undefined" && window.location
                ? window.location.href.split("?")[0].split("#")[0]
                : "",
        postLogoutRedirectUri: "",
        popupRelayUri: "",
        popupRelayProtocolVersion: 1,
        clientCapabilities: [],
        OIDCOptions: {
            responseMode: Constants.ResponseMode.FRAGMENT,
            defaultScopes: [
                Constants.OPENID_SCOPE,
                Constants.PROFILE_SCOPE,
                Constants.OFFLINE_ACCESS_SCOPE,
            ],
        },
        azureCloudOptions: {
            azureCloudInstance: AzureCloudInstance.None,
            tenant: "",
        },
        instanceAware: false,
        isMcp: false,
        verifySSO: false,
        // Legacy polling needs COOP omitted, so it implies asserting pocd=1.
        originCheck: !userInputSystem?.enableLegacyPolling,
    };

    // Default cache options for browser
    const DEFAULT_CACHE_OPTIONS: Required<CacheOptions> = {
        cacheLocation: BrowserCacheLocation.SessionStorage,
        cacheRetentionDays: 5,
    };

    // Default logger options for browser
    const DEFAULT_LOGGER_OPTIONS: LoggerOptions = {
        // eslint-disable-next-line @typescript-eslint/no-empty-function
        loggerCallback: (): void => {
            // allow users to not set logger call back
        },
        logLevel: LogLevel.Info,
        piiLoggingEnabled: false,
    };

    // Default system options for browser
    const DEFAULT_BROWSER_SYSTEM_OPTIONS: Required<BrowserSystemOptions> = {
        ...DEFAULT_SYSTEM_OPTIONS,
        loggerOptions: DEFAULT_LOGGER_OPTIONS,
        networkClient: isBrowserEnvironment
            ? new FetchClient()
            : StubbedNetworkModule,
        navigationClient: new NavigationClient(),
        popupBridgeTimeout:
            userInputSystem?.popupBridgeTimeout || DEFAULT_POPUP_TIMEOUT_MS,
        iframeBridgeTimeout:
            userInputSystem?.iframeBridgeTimeout || DEFAULT_IFRAME_TIMEOUT_MS,
        redirectNavigationTimeout: DEFAULT_REDIRECT_TIMEOUT_MS,
        allowRedirectInIframe: false,
        navigatePopups: true,
        allowPlatformBroker:
            userInputSystem?.protocolMode !== ProtocolMode.OIDC,
        nativeBrokerHandshakeTimeout:
            userInputSystem?.nativeBrokerHandshakeTimeout ||
            DEFAULT_NATIVE_BROKER_HANDSHAKE_TIMEOUT_MS,
        protocolMode: ProtocolMode.AAD,
        serverTelemetryEnabled: false,
        enableLegacyPolling: false,
    };

    const providedSystemOptions: Required<BrowserSystemOptions> = {
        ...DEFAULT_BROWSER_SYSTEM_OPTIONS,
        ...userInputSystem,
        allowPlatformBroker:
            userInputSystem?.allowPlatformBroker ??
            DEFAULT_BROWSER_SYSTEM_OPTIONS.allowPlatformBroker,
        loggerOptions: userInputSystem?.loggerOptions || DEFAULT_LOGGER_OPTIONS,
    };

    const DEFAULT_TELEMETRY_OPTIONS: Required<BrowserTelemetryOptions> = {
        application: {
            appName: "",
            appVersion: "",
        },
        client: new StubPerformanceClient(),
    };

    const DEFAULT_EXPERIMENTAL_OPTIONS: Required<BrowserExperimentalOptions> = {
        enableAsymmetricEar: false,
        iframeTimeoutTelemetry: false,
        allowPlatformBrokerWithDOM: false,
    };

    let logger: Logger | undefined;
    const getLogger = (): Logger => {
        if (!logger) {
            logger = new Logger(
                providedSystemOptions.loggerOptions,
                name,
                version
            );
        }
        return logger;
    };

    // Throw an error if user has set OIDCOptions without being in OIDC protocol mode
    if (
        userInputSystem?.protocolMode !== ProtocolMode.OIDC &&
        userInputAuth?.OIDCOptions
    ) {
        getLogger().warning(
            JSON.stringify(
                createClientConfigurationError(
                    ClientConfigurationErrorCodes.cannotSetOIDCOptions,
                    ""
                )
            ),
            ""
        );
    }

    // Throw an error if user has set allowPlatformBroker to true with OIDC protocol mode
    if (
        userInputSystem?.protocolMode &&
        userInputSystem.protocolMode === ProtocolMode.OIDC &&
        providedSystemOptions?.allowPlatformBroker
    ) {
        throw createClientConfigurationError(
            ClientConfigurationErrorCodes.cannotAllowPlatformBroker,
            ""
        );
    }

    /*
     * The origin check computes 0 in the embedded contexts legacy polling
     * serves, so re-enabling it there breaks the flow. Honor it, but warn.
     */
    if (
        userInputSystem?.enableLegacyPolling &&
        userInputAuth?.originCheck === true
    ) {
        getLogger().warning(
            "buildConfiguration: system.enableLegacyPolling is true and auth.originCheck is explicitly true. Legacy polling requires pocd=1, which the origin check will not produce in an embedded context. Unset auth.originCheck to let legacy polling assert it.",
            ""
        );
    }

    /*
     * Opting out is a deliberate risk transfer, not an error — but the app
     * cannot know at config time that the risky topology is actually present.
     */
    if (
        (userInputAuth?.originCheck ?? DEFAULT_AUTH_OPTIONS.originCheck) ===
            false &&
        typeof window !== "undefined" &&
        !topOpenerIsSameOriginOrAbsent(window)
    ) {
        getLogger().warning(
            "buildConfiguration: auth.originCheck is disabled and the top-level window has a cross-origin opener. MSAL will assert pocd=1, so the STS omits Cross-Origin-Opener-Policy and that opener can reach the auth popup. The application is responsible for this risk.",
            ""
        );
    }

    const overlayedConfig: BrowserConfiguration = {
        auth: {
            ...DEFAULT_AUTH_OPTIONS,
            ...userInputAuth,
            OIDCOptions: {
                ...DEFAULT_AUTH_OPTIONS.OIDCOptions,
                ...userInputAuth?.OIDCOptions,
            },
        },
        cache: { ...DEFAULT_CACHE_OPTIONS, ...userInputCache },
        system: providedSystemOptions,
        experimental: {
            ...DEFAULT_EXPERIMENTAL_OPTIONS,
            ...userInputExperimental,
            enableAsymmetricEar:
                userInputExperimental?.enableAsymmetricEar ?? false,
        },
        telemetry: { ...DEFAULT_TELEMETRY_OPTIONS, ...userInputTelemetry },
    };

    if (
        overlayedConfig.experimental.enableAsymmetricEar &&
        overlayedConfig.system.protocolMode !== ProtocolMode.EAR
    ) {
        const logger = new Logger(
            providedSystemOptions.loggerOptions,
            name,
            version
        );
        logger.warning(
            "experimental.enableAsymmetricEar is ignored because system.protocolMode is not ProtocolMode.EAR.",
            ""
        );
        overlayedConfig.experimental.enableAsymmetricEar = false;
    }

    return overlayedConfig;
}
