/*
 * Copyright (c) Microsoft Corporation. All rights reserved.
 * Licensed under the MIT License.
 */

import * as path from "path";
import { spawn, ChildProcess } from "child_process";
import * as puppeteer from "puppeteer";
import {
    AuthenticationResult,
    EventType,
    InteractionType,
    IPublicClientApplication,
} from "@azure/msal-browser";
import {
    BrowserCacheUtils,
    Screenshot,
    verifyKmsiFromResponse,
    createPlatformBrokerProfile,
    launchPlatformBrokerBrowser,
    PLATFORM_LOGIN_TIMEOUT,
    PlatformBrokerProfile,
    removePlatformBrokerProfile,
    verifyPlatformBrokerAccount,
    verifyPlatformBrokerTokenStore,
} from "e2e-test-utils";

// eslint-disable-next-line @typescript-eslint/no-var-requires
const serverUtils = require("../../../e2eTestUtils/jest-puppeteer-utils/serverUtils");

const SCREENSHOT_BASE_FOLDER_NAME = `${__dirname}/screenshots/platformBrokerKmsi`;
const EXPRESS_SAMPLE_ROOT = path.join(__dirname, "..");
const SERVER_PORT = 3443;
const SERVER_START_CMD = "npm run start:ear-kmsi:e2e";
const PLATFORM_BROKER_URL = `https://localhost:${SERVER_PORT}/?platformBroker=true`;
const CACHE_LOCATION = "localStorage";

type ObservedAuthenticationResult = Pick<
    AuthenticationResult,
    "fromPlatformBroker" | "fromCache"
> & {
    account: Pick<
        AuthenticationResult["account"],
        "homeAccountId" | "nativeAccountId"
    >;
};

type AuthModule = {
    msalInstance: IPublicClientApplication;
};

function verifyBrokerResult(
    result: ObservedAuthenticationResult | null,
    interactionType: InteractionType
): ObservedAuthenticationResult {
    expect(result).not.toBeNull();
    if (!result) {
        throw new Error("The requested MSAL operation did not return a result");
    }
    expect(result.account.nativeAccountId).toBeTruthy();
    expect(result.account.homeAccountId).toBeTruthy();
    if (interactionType === InteractionType.Silent) {
        expect(result.fromPlatformBroker || result.fromCache).toBe(true);
    } else {
        expect(result.fromPlatformBroker).toBe(true);
    }
    return result;
}

async function verifyPlatformBrokerRedirect(
    page: puppeteer.Page
): Promise<ObservedAuthenticationResult> {
    // Keep native import() in the browser rather than transpiling it to require().
    const auth = await page.evaluateHandle<[], () => Promise<AuthModule>>(
        "import('/js/auth.js')"
    );
    try {
        const result = await auth.evaluate((module: AuthModule) =>
            module.msalInstance.handleRedirectPromise().then((response) =>
                response
                    ? {
                          fromPlatformBroker: response.fromPlatformBroker,
                          fromCache: response.fromCache,
                          account: {
                              homeAccountId: response.account.homeAccountId,
                              nativeAccountId: response.account.nativeAccountId,
                          },
                      }
                    : null
            )
        );
        return verifyBrokerResult(result, InteractionType.Redirect);
    } finally {
        await auth.dispose();
    }
}

async function verifyPlatformBrokerOperation(
    page: puppeteer.Page,
    interactionType: InteractionType,
    action: () => Promise<void>
): Promise<ObservedAuthenticationResult> {
    const auth = await page.evaluateHandle<[], () => Promise<AuthModule>>(
        "import('/js/auth.js')"
    );
    let observation:
        | puppeteer.JSHandle<{
              result: ObservedAuthenticationResult | null;
              callbackId: string | null;
          }>
        | undefined;
    try {
        observation = await auth.evaluateHandle(
            (module: AuthModule, eventType, interaction) => {
                const state: {
                    result: ObservedAuthenticationResult | null;
                    callbackId: string | null;
                } = { result: null, callbackId: null };
                state.callbackId = module.msalInstance.addEventCallback(
                    (message) => {
                        if (
                            message.eventType === eventType &&
                            message.interactionType === interaction &&
                            message.payload &&
                            "accessToken" in message.payload &&
                            !state.result
                        ) {
                            const response = message.payload;
                            state.result = {
                                fromPlatformBroker: response.fromPlatformBroker,
                                fromCache: response.fromCache,
                                account: {
                                    homeAccountId:
                                        response.account.homeAccountId,
                                    nativeAccountId:
                                        response.account.nativeAccountId,
                                },
                            };
                        }
                    }
                );
                if (!state.callbackId) {
                    throw new Error(
                        "MSAL result observation could not be installed"
                    );
                }
                return state;
            },
            EventType.ACQUIRE_TOKEN_SUCCESS,
            interactionType
        );
        await action();
        return verifyBrokerResult(
            await observation.evaluate((state) => state.result),
            interactionType
        );
    } finally {
        try {
            if (observation) {
                await auth.evaluate((module: AuthModule, state) => {
                    if (state.callbackId) {
                        module.msalInstance.removeEventCallback(
                            state.callbackId
                        );
                    }
                }, observation);
            }
        } finally {
            await observation?.dispose();
            await auth.dispose();
        }
    }
}

describe("Platform Broker + Keep Me Signed In Tests", () => {
    let browser: puppeteer.Browser | undefined;
    let profile: PlatformBrokerProfile | undefined;
    let serverProcess: ChildProcess | undefined;

    beforeAll(async () => {
        profile = createPlatformBrokerProfile();
        serverProcess = spawn(SERVER_START_CMD, {
            shell: true,
            cwd: EXPRESS_SAMPLE_ROOT,
            stdio: ["ignore", "inherit", "inherit"],
        });

        const serverUp = await serverUtils.isServerUp(SERVER_PORT, 60000);
        if (!serverUp) {
            throw new Error(
                `ExpressSample HTTPS server did not start on port ${SERVER_PORT}`
            );
        }
    });

    afterAll(async () => {
        if (browser) {
            await browser.close().catch(() => {});
        }
        await serverUtils.killServer(SERVER_PORT);
        await new Promise<void>((resolve) => {
            if (!serverProcess || serverProcess.exitCode !== null) {
                resolve();
                return;
            }
            serverProcess.once("exit", () => resolve());
            serverProcess.kill();
            setTimeout(() => resolve(), 5000);
        });
        removePlatformBrokerProfile(profile);
    });

    it("persists a KMSI platform-broker sign-in across browser sessions", async () => {
        if (!profile) {
            throw new Error("Platform-broker browser profile was not created");
        }

        const screenshot = new Screenshot(SCREENSHOT_BASE_FOLDER_NAME);

        browser = await launchPlatformBrokerBrowser(profile);
        let page = await browser.newPage();
        let browserCache = new BrowserCacheUtils(page, CACHE_LOCATION);

        await page.goto(PLATFORM_BROKER_URL, { timeout: 10000 });
        await page.locator("button#signInButton").click();
        await page.locator("a#signInRedirect").click();
        await page.waitForSelector("a#viewProfileButton", {
            visible: true,
            timeout: PLATFORM_LOGIN_TIMEOUT,
        });
        await screenshot.takeScreenshot(page, "Initial broker sign-in");

        const signInResult = await verifyPlatformBrokerRedirect(page);
        const initialAccount = await verifyPlatformBrokerAccount(page);
        expect(initialAccount).toEqual(signInResult.account);
        await verifyPlatformBrokerTokenStore(browserCache);
        await verifyKmsiFromResponse(page);
        const initialAccountKeys = await browserCache.getAccountFromCache();
        expect(initialAccountKeys).toHaveLength(1);

        await browser.close();
        browser = undefined;

        browser = await launchPlatformBrokerBrowser(profile);
        page = await browser.newPage();
        browserCache = new BrowserCacheUtils(page, CACHE_LOCATION);

        await page.goto(PLATFORM_BROKER_URL, { timeout: 10000 });
        let popupOpened = false;
        page.once("popup", () => {
            popupOpened = true;
        });
        const silentResult = await verifyPlatformBrokerOperation(
            page,
            InteractionType.Silent,
            async () => {
                await page.locator("button#ssoSilentButton").click();
                await page.waitForSelector(
                    'div#silentStatus[data-status="ssoSilent:success"]',
                    { timeout: PLATFORM_LOGIN_TIMEOUT }
                );
            }
        );
        await page.waitForSelector("a#viewProfileButton", {
            visible: true,
            timeout: PLATFORM_LOGIN_TIMEOUT,
        });
        await screenshot.takeScreenshot(page, "Silent broker sign-in restored");

        expect(popupOpened).toBe(false);
        expect(silentResult.account.nativeAccountId).toBe(
            initialAccount.nativeAccountId
        );
        expect(silentResult.account.homeAccountId).toBe(
            initialAccount.homeAccountId
        );
        expect(await verifyPlatformBrokerAccount(page)).toEqual(initialAccount);
        await verifyPlatformBrokerTokenStore(browserCache);
        await verifyKmsiFromResponse(page);
        expect(await browserCache.getAccountFromCache()).toEqual(
            initialAccountKeys
        );
    }, 300000);
});
