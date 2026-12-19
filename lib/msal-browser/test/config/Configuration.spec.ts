import {
    Configuration,
    buildConfiguration,
    DEFAULT_POPUP_TIMEOUT_MS,
    DEFAULT_IFRAME_TIMEOUT_MS,
} from "../../src/config/Configuration.js";
import { TEST_CONFIG, TEST_URIS } from "../utils/StringConstants.js";
import {
    LogLevel,
    AzureCloudInstance,
    ProtocolMode,
    Logger,
    Constants,
    ClientConfigurationErrorCodes,
    createClientConfigurationError,
} from "@azure/msal-common";
import { BrowserCacheLocation } from "../../src/utils/BrowserConstants.js";

/**
 * Test values for the Configuration Options
 */
const TEST_POPUP_TIMEOUT_MS = 30000;
const TEST_OFFSET = 100;

describe("Configuration.ts Class Unit Tests", () => {
    const testLoggerCallback = (
        level: LogLevel,
        message: string,
        containsPii: boolean
    ): void => {};

    describe("asymmetric EAR experimental option", () => {
        it.each([undefined, false, true])(
            "Preserves EAR protocol selection with enableAsymmetricEar=%s",
            (enabled) => {
                const loggerCallback = jest.fn();
                const config = buildConfiguration(
                    {
                        auth: { clientId: TEST_CONFIG.MSAL_CLIENT_ID },
                        system: {
                            protocolMode: ProtocolMode.EAR,
                            loggerOptions: { loggerCallback },
                        },
                        experimental: { enableAsymmetricEar: enabled },
                    },
                    true
                );
                expect(config.system.protocolMode).toBe(ProtocolMode.EAR);
                expect(config.experimental.enableAsymmetricEar).toBe(
                    enabled === true
                );
                expect(loggerCallback).not.toHaveBeenCalled();
            }
        );

        it.each([undefined, ProtocolMode.AAD, ProtocolMode.OIDC])(
            "Warns and ignores opt-in for resolved non-EAR protocol %s",
            (protocolMode) => {
                const loggerCallback = jest.fn();
                const config = buildConfiguration(
                    {
                        auth: { clientId: TEST_CONFIG.MSAL_CLIENT_ID },
                        system: {
                            ...(protocolMode ? { protocolMode } : {}),
                            loggerOptions: { loggerCallback },
                        },
                        experimental: { enableAsymmetricEar: true },
                    },
                    true
                );
                expect(config.system.protocolMode).toBe(
                    protocolMode ?? ProtocolMode.AAD
                );
                expect(config.experimental.enableAsymmetricEar).toBe(false);
                expect(loggerCallback).toHaveBeenCalledTimes(1);
                expect(loggerCallback).toHaveBeenCalledWith(
                    LogLevel.Warning,
                    expect.stringContaining(
                        "experimental.enableAsymmetricEar is ignored because system.protocolMode is not ProtocolMode.EAR."
                    ),
                    false
                );
            }
        );

        it.each([undefined, false])(
            "Does not warn for non-EAR without opt-in (%s)",
            (enabled) => {
                const loggerCallback = jest.fn();
                buildConfiguration(
                    {
                        auth: { clientId: TEST_CONFIG.MSAL_CLIENT_ID },
                        system: { loggerOptions: { loggerCallback } },
                        experimental: { enableAsymmetricEar: enabled },
                    },
                    true
                );
                expect(loggerCallback).not.toHaveBeenCalled();
            }
        );
    });

    it("buildConfiguration assigns default values", () => {
        // @ts-ignore
        let emptyConfig: Configuration = buildConfiguration(
            // @ts-ignore
            { auth: null },
            true
        );
        // Auth config checks
        expect(emptyConfig.auth).not.toBeNull();
        expect(emptyConfig.auth.clientId).toHaveLength(0);
        expect(emptyConfig.auth.authority).toBe(
            `${Constants.DEFAULT_AUTHORITY}`
        );
        expect(emptyConfig.auth.redirectUri).toBeDefined();
        expect(emptyConfig.auth.postLogoutRedirectUri).toBe("");
        expect(emptyConfig.auth.popupRelayProtocolVersion).toBe(1);
        expect(emptyConfig.auth?.azureCloudOptions?.azureCloudInstance).toBe(
            AzureCloudInstance.None
        );
        expect(emptyConfig.auth?.azureCloudOptions?.tenant).toBe("");
        // Cache config checks
        expect(emptyConfig.cache).toBeDefined();
        expect(emptyConfig.cache?.cacheLocation).toBeDefined();
        expect(emptyConfig.cache?.cacheLocation).toBe("sessionStorage");
        // System config checks
        expect(emptyConfig.system).toBeDefined();
        expect(emptyConfig.system?.loggerOptions).toBeDefined();
        expect(emptyConfig.system?.loggerOptions?.loggerCallback).toBeDefined();
        expect(emptyConfig.system?.loggerOptions?.piiLoggingEnabled).toBe(
            false
        );
        expect(emptyConfig.system?.networkClient).toBeDefined();
        expect(emptyConfig.system?.popupBridgeTimeout).toBeDefined();
        expect(emptyConfig.system?.popupBridgeTimeout).toBe(
            DEFAULT_POPUP_TIMEOUT_MS
        );
        expect(emptyConfig.system?.iframeBridgeTimeout).toBeDefined();
        expect(emptyConfig.system?.iframeBridgeTimeout).toBe(
            DEFAULT_IFRAME_TIMEOUT_MS
        );
        expect(emptyConfig.system?.tokenRenewalOffsetSeconds).toBe(300);
        expect(emptyConfig.system?.navigatePopups).toBe(true);
        expect(emptyConfig.system?.allowPlatformBroker).toBe(true);
    });

    it("preserves an explicitly selected v2 relay endpoint and protocol", () => {
        const config = buildConfiguration(
            {
                auth: {
                    clientId: TEST_CONFIG.MSAL_CLIENT_ID,
                    popupRelayUri: "/relay-v2",
                    popupRelayProtocolVersion: 2,
                },
            },
            true
        );
        expect(config.auth.popupRelayUri).toBe("/relay-v2");
        expect(config.auth.popupRelayProtocolVersion).toBe(2);
    });

    it("serverTelemetryEnabled defaults to false", () => {
        const config = buildConfiguration(
            { auth: { clientId: TEST_CONFIG.MSAL_CLIENT_ID } },
            true
        );
        expect(config.system.serverTelemetryEnabled).toBe(false);
    });

    it("sets serverTelemetryEnabled to passed in true value", () => {
        const config = buildConfiguration(
            {
                auth: { clientId: TEST_CONFIG.MSAL_CLIENT_ID },
                system: { serverTelemetryEnabled: true },
            },
            true
        );
        expect(config.system.serverTelemetryEnabled).toBe(true);
    });

    it.each([undefined, ProtocolMode.AAD, ProtocolMode.EAR, ProtocolMode.OIDC])(
        "defaults allowPlatformBroker based on protocolMode=%s",
        (protocolMode) => {
            const config = buildConfiguration(
                {
                    auth: { clientId: TEST_CONFIG.MSAL_CLIENT_ID },
                    system: { protocolMode },
                },
                true
            );

            expect(config.system.allowPlatformBroker).toBe(
                protocolMode !== ProtocolMode.OIDC
            );
            expect(config.experimental.allowPlatformBrokerWithDOM).toBe(false);
        }
    );

    it.each([undefined, ProtocolMode.AAD, ProtocolMode.EAR, ProtocolMode.OIDC])(
        "defaults an undefined allowPlatformBroker for protocolMode=%s",
        (protocolMode) => {
            const allowPlatformBrokerWithDOM =
                protocolMode !== ProtocolMode.OIDC;
            const config = buildConfiguration(
                {
                    auth: { clientId: TEST_CONFIG.MSAL_CLIENT_ID },
                    system: { protocolMode, allowPlatformBroker: undefined },
                    experimental: { allowPlatformBrokerWithDOM },
                },
                true
            );

            expect(config.system.allowPlatformBroker).toBe(
                protocolMode !== ProtocolMode.OIDC
            );
            expect(config.experimental.allowPlatformBrokerWithDOM).toBe(
                allowPlatformBrokerWithDOM
            );
        }
    );

    it.each([false, true])("preserves allowPlatformBroker=%s", (enabled) => {
        const config: Configuration = buildConfiguration(
            {
                auth: {
                    clientId: TEST_CONFIG.MSAL_CLIENT_ID,
                },
                system: {
                    allowPlatformBroker: enabled,
                },
            },
            true
        );

        expect(config.system?.allowPlatformBroker).toBe(enabled);
    });

    it("rejects explicit platform broker opt-in in OIDC mode", () => {
        expect(() =>
            buildConfiguration(
                {
                    auth: { clientId: TEST_CONFIG.MSAL_CLIENT_ID },
                    system: {
                        protocolMode: ProtocolMode.OIDC,
                        allowPlatformBroker: true,
                    },
                },
                true
            )
        ).toThrow(
            createClientConfigurationError(
                ClientConfigurationErrorCodes.cannotAllowPlatformBroker,
                ""
            )
        );
    });

    it("preserves explicit platform broker opt-out in OIDC mode", () => {
        const config = buildConfiguration(
            {
                auth: { clientId: TEST_CONFIG.MSAL_CLIENT_ID },
                system: {
                    protocolMode: ProtocolMode.OIDC,
                    allowPlatformBroker: false,
                },
            },
            true
        );
        expect(config.system.allowPlatformBroker).toBe(false);
    });

    it("sets bridge timeouts", () => {
        const config: Configuration = buildConfiguration(
            {
                auth: {
                    clientId: TEST_CONFIG.MSAL_CLIENT_ID,
                },
                system: {
                    iframeBridgeTimeout: 5000,
                    popupBridgeTimeout: 50000,
                },
            },
            true
        );

        expect(config.system?.iframeBridgeTimeout).toBe(5000);
        expect(config.system?.popupBridgeTimeout).toBe(50000);
    });

    it("Tests logger", () => {
        const consoleErrorSpy = jest
            .spyOn(console, "error")
            .mockImplementation();
        const consoleInfoSpy = jest.spyOn(console, "info").mockImplementation();
        const consoleDebugSpy = jest
            .spyOn(console, "debug")
            .mockImplementation();
        const consoleWarnSpy = jest.spyOn(console, "warn").mockImplementation();
        const message = "log message";
        let emptyConfig: Configuration = buildConfiguration(
            {
                auth: {
                    clientId: TEST_CONFIG.MSAL_CLIENT_ID,
                },
                system: {
                    loggerOptions: {
                        loggerCallback: (level, message, containsPii) => {
                            if (containsPii) {
                                return;
                            }
                            switch (level) {
                                case LogLevel.Error:
                                    console.error(message);
                                    return;
                                case LogLevel.Info:
                                    console.info(message);
                                    return;
                                case LogLevel.Verbose:
                                    console.debug(message);
                                    return;
                                case LogLevel.Warning:
                                    console.warn(message);
                                    return;
                            }
                        },
                    },
                },
            },
            true
        );
        if (
            !emptyConfig ||
            !emptyConfig.system ||
            !emptyConfig.system.loggerOptions ||
            !emptyConfig.system.loggerOptions.loggerCallback
        ) {
            throw "config not setup correctly";
        }
        emptyConfig.system.loggerOptions.loggerCallback(
            LogLevel.Error,
            message,
            true
        );
        expect(consoleErrorSpy).not.toHaveBeenCalled();
        emptyConfig.system.loggerOptions.loggerCallback(
            LogLevel.Error,
            message,
            false
        );
        expect(consoleErrorSpy).toHaveBeenCalledTimes(1);
        emptyConfig.system.loggerOptions.loggerCallback(
            LogLevel.Info,
            message,
            false
        );
        expect(consoleInfoSpy).toHaveBeenCalledTimes(1);
        emptyConfig.system.loggerOptions.loggerCallback(
            LogLevel.Verbose,
            message,
            false
        );
        expect(consoleDebugSpy).toHaveBeenCalledTimes(1);
        emptyConfig.system.loggerOptions.loggerCallback(
            LogLevel.Warning,
            message,
            false
        );
        expect(consoleWarnSpy).toHaveBeenCalledTimes(1);
    });

    let testProtectedResourceMap = new Map<string, Array<string>>();
    testProtectedResourceMap.set("testResource1", ["resourceUri1"]);
    it("buildConfiguration correctly assigns new values", () => {
        let newConfig: Configuration = buildConfiguration(
            {
                auth: {
                    clientId: TEST_CONFIG.MSAL_CLIENT_ID,
                    authority: TEST_CONFIG.validAuthority,
                    redirectUri: TEST_URIS.TEST_ALTERNATE_REDIR_URI,
                    postLogoutRedirectUri: TEST_URIS.TEST_LOGOUT_URI,
                },
                cache: {
                    cacheLocation: BrowserCacheLocation.LocalStorage,
                },
                system: {
                    popupBridgeTimeout: TEST_POPUP_TIMEOUT_MS,
                    tokenRenewalOffsetSeconds: TEST_OFFSET,
                    loggerOptions: {
                        loggerCallback: testLoggerCallback,
                        piiLoggingEnabled: true,
                    },
                    navigatePopups: false,
                },
            },
            true
        );
        // Auth config checks
        expect(newConfig.auth).not.toBeNull();
        expect(newConfig.auth.clientId).toBe(TEST_CONFIG.MSAL_CLIENT_ID);
        expect(newConfig.auth.authority).toBe(TEST_CONFIG.validAuthority);
        expect(newConfig.auth.redirectUri).toBe(
            TEST_URIS.TEST_ALTERNATE_REDIR_URI
        );
        expect(newConfig.auth.postLogoutRedirectUri).toBe(
            TEST_URIS.TEST_LOGOUT_URI
        );
        // Cache config checks
        expect(newConfig.cache).not.toBeNull();
        expect(newConfig.cache?.cacheLocation).not.toBeNull();
        expect(newConfig.cache?.cacheLocation).toBe("localStorage");
        // System config checks
        expect(newConfig.system).not.toBeNull();
        expect(newConfig.system?.popupBridgeTimeout).not.toBeNull();
        expect(newConfig.system?.popupBridgeTimeout).toBe(
            TEST_POPUP_TIMEOUT_MS
        );
        expect(newConfig.system?.tokenRenewalOffsetSeconds).not.toBeNull();
        expect(newConfig.system?.tokenRenewalOffsetSeconds).toBe(TEST_OFFSET);
        expect(newConfig.system?.loggerOptions).not.toBeNull();
        expect(newConfig.system?.loggerOptions?.loggerCallback).not.toBeNull();
        expect(newConfig.system?.loggerOptions?.piiLoggingEnabled).toBe(true);
        expect(newConfig.system?.navigatePopups).toBe(false);
    });
    it("Setting OIDCOptions when in AAD protocol mode logs a warning", async () => {
        const loggerSpy = jest
            .spyOn(Logger.prototype, "warning")
            .mockImplementation();
        buildConfiguration(
            {
                auth: {
                    clientId: TEST_CONFIG.MSAL_CLIENT_ID,
                    authority: TEST_CONFIG.validAuthority,
                    OIDCOptions: {
                        responseMode: Constants.ResponseMode.QUERY,
                    },
                },
                system: {
                    protocolMode: ProtocolMode.AAD,
                },
            },
            true
        );
        expect(loggerSpy).toBeCalled();
    });
    describe("origin check risk warning", () => {
        const CROSS_ORIGIN_OPENER = {
            get location(): Location {
                // Mirrors the SecurityError a real cross-origin Window throws.
                throw new Error("SecurityError");
            },
        } as unknown as Window;

        let originalOpener: Window | null;

        beforeEach(() => {
            originalOpener = window.opener;
        });

        afterEach(() => {
            window.opener = originalOpener;
            jest.restoreAllMocks();
        });

        const build = (config: Configuration): void => {
            buildConfiguration(config, true);
        };

        const baseAuth = {
            clientId: TEST_CONFIG.MSAL_CLIENT_ID,
            authority: TEST_CONFIG.validAuthority,
        };

        it.each([true, false])(
            "reuses the logger for overlapping configuration warnings with originCheck=%s",
            (originCheck) => {
                window.opener = CROSS_ORIGIN_OPENER;
                const loggerSpy = jest
                    .spyOn(Logger.prototype, "warning")
                    .mockImplementation()
                    .mockClear();

                build({
                    auth: {
                        ...baseAuth,
                        originCheck,
                        OIDCOptions: {
                            responseMode: Constants.ResponseMode.QUERY,
                        },
                    },
                    system: {
                        protocolMode: ProtocolMode.AAD,
                        enableLegacyPolling: true,
                    },
                });

                expect(loggerSpy).toHaveBeenCalledTimes(2);
                expect(loggerSpy.mock.contexts[0]).toBeInstanceOf(Logger);
                expect(loggerSpy.mock.contexts[1]).toBe(
                    loggerSpy.mock.contexts[0]
                );
                expect(loggerSpy).toHaveBeenCalledWith(
                    expect.stringContaining(
                        originCheck
                            ? "auth.originCheck is explicitly true"
                            : "auth.originCheck is disabled"
                    ),
                    ""
                );
            }
        );

        it("uses each configuration build's own logger options", () => {
            window.opener = CROSS_ORIGIN_OPENER;
            const firstCallback = jest.fn();
            const secondCallback = jest.fn();

            for (const loggerCallback of [firstCallback, secondCallback]) {
                build({
                    auth: { ...baseAuth, originCheck: false },
                    system: {
                        loggerOptions: {
                            loggerCallback,
                            logLevel: LogLevel.Warning,
                        },
                    },
                });
            }

            expect(firstCallback).toHaveBeenCalledTimes(1);
            expect(secondCallback).toHaveBeenCalledTimes(1);
        });

        it("warns when the origin check is explicitly disabled and the top-level opener is cross-origin", () => {
            window.opener = CROSS_ORIGIN_OPENER;
            const loggerSpy = jest
                .spyOn(Logger.prototype, "warning")
                .mockImplementation();

            build({ auth: { ...baseAuth, originCheck: false } });

            expect(loggerSpy).toHaveBeenCalledWith(
                expect.stringContaining("auth.originCheck is disabled"),
                ""
            );
        });

        it("warns when legacy polling implicitly disables the origin check", () => {
            window.opener = CROSS_ORIGIN_OPENER;
            const loggerSpy = jest
                .spyOn(Logger.prototype, "warning")
                .mockImplementation();

            build({
                auth: baseAuth,
                system: { enableLegacyPolling: true },
            });

            expect(loggerSpy).toHaveBeenCalledWith(
                expect.stringContaining("auth.originCheck is disabled"),
                ""
            );
        });

        it("does not warn when the origin check is left enabled, even under a cross-origin opener", () => {
            window.opener = CROSS_ORIGIN_OPENER;
            const loggerSpy = jest
                .spyOn(Logger.prototype, "warning")
                .mockImplementation();

            build({ auth: baseAuth });

            expect(loggerSpy).not.toHaveBeenCalledWith(
                expect.stringContaining("auth.originCheck is disabled"),
                ""
            );
        });

        it("does not warn when the origin check is disabled but there is no opener", () => {
            window.opener = null;
            const loggerSpy = jest
                .spyOn(Logger.prototype, "warning")
                .mockImplementation();

            build({ auth: { ...baseAuth, originCheck: false } });

            expect(loggerSpy).not.toHaveBeenCalledWith(
                expect.stringContaining("auth.originCheck is disabled"),
                ""
            );
        });

        it("does not warn when the origin check is disabled and the opener is same-origin", () => {
            window.opener = {
                origin: window.origin,
                location: window.location,
                opener: null,
                get parent() {
                    return this;
                },
                get top() {
                    return this;
                },
            };
            const loggerSpy = jest
                .spyOn(Logger.prototype, "warning")
                .mockImplementation();

            build({ auth: { ...baseAuth, originCheck: false } });

            expect(loggerSpy).not.toHaveBeenCalledWith(
                expect.stringContaining("auth.originCheck is disabled"),
                ""
            );
        });
    });
});
