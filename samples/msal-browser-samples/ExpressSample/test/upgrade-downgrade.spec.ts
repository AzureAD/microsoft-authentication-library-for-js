import * as puppeteer from "puppeteer";
import {
    Screenshot,
    setupCredentials,
    LabClient,
    LabApiQueryParams,
    AzureEnvironments,
    AppTypes,
    BrowserCacheUtils,
} from "e2e-test-utils";
import {
    forceRefreshAndVerifyTokenCountsDoNotChange,
    switchToVersion,
    switchToVersionAndVerifyCacheWasUsed,
    switchToVersionAndVerifyRefreshWasUsed,
    signIn,
} from "./test-helpers";

const SCREENSHOT_BASE_FOLDER_NAME = `${__dirname}/screenshots/upgrade-downgrade-tests`;
const SCHEMA_3_BASELINE = "5.31.2";
const LOCAL_TOKEN_SCHEMA = 4;
const TOKEN_INDEX_SUFFIX = ".token.keys.0845a021-afdf-4126-abdd-099c5e6948e1";

describe("Upgrade/Downgrade Tests", () => {
    let browser: puppeteer.Browser;
    let context: puppeteer.BrowserContext;
    let page: puppeteer.Page;
    let port: number;
    let username: string;
    let accountPwd: string;
    let BrowserCache: BrowserCacheUtils;

    async function getSignedInTokenSchema(): Promise<number> {
        const storage = await BrowserCache.getWindowStorage();
        const indexes = Object.keys(storage).filter(
            (key) =>
                key.startsWith("msal.") &&
                key.endsWith(TOKEN_INDEX_SUFFIX) &&
                JSON.parse(storage[key] || "null")?.accessToken?.length > 0
        );
        if (indexes.length !== 1) {
            throw new Error(
                `Expected one populated token index, found ${indexes.length}`
            );
        }
        const schema = indexes[0].slice("msal.".length, -TOKEN_INDEX_SUFFIX.length);
        if (schema !== "3" && schema !== "4") {
            throw new Error(`Unrecognized token cache schema: ${schema}`);
        }
        return Number(schema);
    }

    beforeAll(async () => {
        // @ts-ignore
        browser = await global.__BROWSER__;
        // @ts-ignore
        port = global.__PORT__;

        const labApiParams: LabApiQueryParams = {
            azureEnvironment: AzureEnvironments.CLOUD,
            appType: AppTypes.CLOUD,
        };

        const labClient = new LabClient();
        const envResponse = await labClient.getVarsByCloudEnvironment(
            labApiParams
        );

        [username, accountPwd] = await setupCredentials(
            envResponse[0],
            labClient
        );
    });

    beforeEach(async () => {
        context = await browser.createBrowserContext();
        page = await context.newPage();
        BrowserCache = new BrowserCacheUtils(page, "localStorage");
        await page.goto(`http://localhost:${port}`, { timeout: 10000 });
    });

    afterEach(async () => {
        await page.close();
        await context.close();
    });

    /**
     * This test verifies that this test file is up to date with the latest changes to the cache schema. After incrementing the cache schema version in the library this test will fail.
     * When this test fails please add new test cases to cover upgrading to the new version and downgrading back to each of the previous versions, then update the schema version constants in the test below.
     */
    test("Verify Schema Version", async () => {
        // DO NOT UPDATE THESE CONSTANTS UNTIL TESTS HAVE BEEN ADDED!!
        const currentAccountSchemaVersion = 4;

        const testName = "schemaVersion";
        const screenshot = new Screenshot(
            `${SCREENSHOT_BASE_FOLDER_NAME}/${testName}`
        );
        await screenshot.takeScreenshot(page, "Page loaded");

        await switchToVersion("local", page, screenshot);

        await signIn(page, screenshot, username, accountPwd);

        // Check the cache
        const storage = await BrowserCache.getWindowStorage();
        const accountKeys = storage[`msal.${currentAccountSchemaVersion}.account.keys`];
        expect(accountKeys).toBeTruthy();
        expect(JSON.parse(accountKeys!)).toHaveLength(1);
        const tokenKeys = storage[`msal.${LOCAL_TOKEN_SCHEMA}${TOKEN_INDEX_SUFFIX}`];
        expect(tokenKeys).toBeTruthy();
        expect(JSON.parse(tokenKeys!).idToken).toHaveLength(1);
        expect(JSON.parse(tokenKeys!).accessToken).toHaveLength(1);
        expect(JSON.parse(tokenKeys!).refreshToken).toHaveLength(1);
    });

    test("acquireTokenSilent returns schema 4 tokens from the cache", async () => {
        const screenshot = new Screenshot(
            `${SCREENSHOT_BASE_FOLDER_NAME}/schema4CacheHit`
        );
        await switchToVersion("local", page, screenshot);
        await signIn(page, screenshot, username, accountPwd);
        await switchToVersionAndVerifyCacheWasUsed(
            "local",
            page,
            screenshot
        );
    });

    test("acquireTokenSilent follows the token schema across latest, local and latest", async () => {
        const screenshot = new Screenshot(
            `${SCREENSHOT_BASE_FOLDER_NAME}/latestLocalRoundTrip`
        );
        await switchToVersion("latest", page, screenshot);
        await signIn(page, screenshot, username, accountPwd);
        const latestSchema = await getSignedInTokenSchema();
        if (latestSchema === LOCAL_TOKEN_SCHEMA) {
            await switchToVersionAndVerifyCacheWasUsed("local", page, screenshot);
        } else if (latestSchema === 3 && LOCAL_TOKEN_SCHEMA === 4) {
            await switchToVersionAndVerifyRefreshWasUsed(
                "local",
                page,
                screenshot
            );
        } else {
            throw new Error(
                `No migration expectation for schema ${latestSchema} to ${LOCAL_TOKEN_SCHEMA}`
            );
        }
        await switchToVersionAndVerifyCacheWasUsed("latest", page, screenshot);
    });

    /**
     * Upgrade test flow should be:
     * 1. Sign-in using the old version to populate the cache
     * 2. Upgrade to the local version
     * 3. Verify the access token is renewed using the shared refresh token
     */
    describe("Upgrade tests", () => {
        test("acquireTokenSilent renews tokens after upgrading from cache schema v3", async () => {
            const testName = "upgradeSchema3";
            const screenshot = new Screenshot(
                `${SCREENSHOT_BASE_FOLDER_NAME}/${testName}`
            );
            await screenshot.takeScreenshot(page, "Page loaded");

            await switchToVersion(SCHEMA_3_BASELINE, page, screenshot);
            await signIn(page, screenshot, username, accountPwd);
            expect(await getSignedInTokenSchema()).toBe(3);
            await switchToVersionAndVerifyRefreshWasUsed(
                "local",
                page,
                screenshot
            );
            await forceRefreshAndVerifyTokenCountsDoNotChange(
                page,
                screenshot,
                BrowserCache
            );
        });

        test("acquireTokenSilent renews tokens after upgrading from the latest v4 version", async () => {
            const testName = "upgradeLatestV4";
            const screenshot = new Screenshot(
                `${SCREENSHOT_BASE_FOLDER_NAME}/${testName}`
            );
            await screenshot.takeScreenshot(page, "Page loaded");

            await switchToVersion("latest-v4", page, screenshot);
            await signIn(page, screenshot, username, accountPwd);
            await switchToVersionAndVerifyRefreshWasUsed(
                "local",
                page,
                screenshot
            );
            await forceRefreshAndVerifyTokenCountsDoNotChange(
                page,
                screenshot,
                BrowserCache
            );
        });

        test("acquireTokenSilent renews tokens after upgrading from 5.7.0 (cache schema v2)", async () => {
            const testName = "upgradeV5-7-0";
            const screenshot = new Screenshot(
                `${SCREENSHOT_BASE_FOLDER_NAME}/${testName}`
            );
            await screenshot.takeScreenshot(page, "Page loaded");

            await switchToVersion("5.7.0", page, screenshot);
            await signIn(page, screenshot, username, accountPwd);
            await switchToVersionAndVerifyRefreshWasUsed(
                "local",
                page,
                screenshot
            );
            await forceRefreshAndVerifyTokenCountsDoNotChange(
                page,
                screenshot,
                BrowserCache
            );
        });

        test("acquireTokenSilent renews tokens after upgrading from 4.25.0 (cache schema v1)", async () => {
            const testName = "upgradeV4-25-0";
            const screenshot = new Screenshot(
                `${SCREENSHOT_BASE_FOLDER_NAME}/${testName}`
            );
            await screenshot.takeScreenshot(page, "Page loaded");

            await switchToVersion("4.25.0", page, screenshot);
            await signIn(page, screenshot, username, accountPwd);
            await switchToVersionAndVerifyRefreshWasUsed(
                "local",
                page,
                screenshot
            );
            await forceRefreshAndVerifyTokenCountsDoNotChange(
                page,
                screenshot,
                BrowserCache
            );
        });

        test("acquireTokenSilent renews tokens after upgrading from 4.18.0 (cache schema v0)", async () => {
            const testName = "upgradeV4-18-0";
            const screenshot = new Screenshot(
                `${SCREENSHOT_BASE_FOLDER_NAME}/${testName}`
            );
            await screenshot.takeScreenshot(page, "Page loaded");

            await switchToVersion("4.18.0", page, screenshot);
            await signIn(page, screenshot, username, accountPwd);
            await switchToVersionAndVerifyRefreshWasUsed(
                "local",
                page,
                screenshot
            );
            await forceRefreshAndVerifyTokenCountsDoNotChange(
                page,
                screenshot,
                BrowserCache
            );
        });

        test("acquireTokenSilent returns cached tokens after downgrading to v3 and renews tokens when upgrading back to local", async () => {
            const testName = "upgradeV3";
            const screenshot = new Screenshot(
                `${SCREENSHOT_BASE_FOLDER_NAME}/${testName}`
            );
            await screenshot.takeScreenshot(page, "Page loaded");

            await switchToVersion("local", page, screenshot);
            await signIn(page, screenshot, username, accountPwd);

            await switchToVersionAndVerifyCacheWasUsed(
                "latest-v3",
                page,
                screenshot
            );

            await switchToVersionAndVerifyRefreshWasUsed(
                "local",
                page,
                screenshot
            );

            await forceRefreshAndVerifyTokenCountsDoNotChange(
                page,
                screenshot,
                BrowserCache
            );
        });
    });

    /**
     * Since older versions can't read new cache these tests should verify that the old cache is still there when downgrading back to an older version
     * The general flow should be: 
     * 1. Sign-in using the old version to populate the cache 
     * 2. Upgrade to the local version, sign-in if needed (major version changes only)
     * 3. Downgrade back to the old version
     * 4. Verify tokens can be pulled from the cache
     */
    describe("Downgrade tests", () => {
        test("acquireTokenSilent returns cached tokens after downgrading to cache schema v3", async () => {
            const testName = "downgradeSchema3";
            const screenshot = new Screenshot(
                `${SCREENSHOT_BASE_FOLDER_NAME}/${testName}`
            );
            await screenshot.takeScreenshot(page, "Page loaded");

            await switchToVersion(SCHEMA_3_BASELINE, page, screenshot);
            await signIn(page, screenshot, username, accountPwd);
            expect(await getSignedInTokenSchema()).toBe(3);

            await switchToVersionAndVerifyRefreshWasUsed(
                "local",
                page,
                screenshot
            );
            await switchToVersionAndVerifyCacheWasUsed(
                SCHEMA_3_BASELINE,
                page,
                screenshot
            );
        });

        test("acquireTokenSilent can return tokens from the cache after downgrading back to v4", async () => {
            const testName = "downgradeLocalToLatest";
            const screenshot = new Screenshot(
                `${SCREENSHOT_BASE_FOLDER_NAME}/${testName}`
            );
            await screenshot.takeScreenshot(page, "Page loaded");

            await switchToVersion("latest-v4", page, screenshot);
            await signIn(page, screenshot, username, accountPwd);

            await switchToVersionAndVerifyRefreshWasUsed(
                "local",
                page,
                screenshot
            );
            await switchToVersionAndVerifyCacheWasUsed(
                "latest-v4",
                page,
                screenshot
            );
        });

        test("acquireTokenSilent can return tokens from the cache after downgrading back to 5.7.0 (cache schema v2)", async () => {
            const testName = "downgradeLatestTo5-7-0";
            const screenshot = new Screenshot(
                `${SCREENSHOT_BASE_FOLDER_NAME}/${testName}`
            );
            await screenshot.takeScreenshot(page, "Page loaded");

            await switchToVersion("5.7.0", page, screenshot);
            await signIn(page, screenshot, username, accountPwd);

            await switchToVersionAndVerifyRefreshWasUsed(
                "local",
                page,
                screenshot
            );
            await switchToVersionAndVerifyCacheWasUsed(
                "5.7.0",
                page,
                screenshot
            );
        });

        test("acquireTokenSilent can return tokens from the cache after downgrading back to 4.25.0 (cache schema v1)", async () => {
            const testName = "downgradeLatestTo4-25-0";
            const screenshot = new Screenshot(
                `${SCREENSHOT_BASE_FOLDER_NAME}/${testName}`
            );
            await screenshot.takeScreenshot(page, "Page loaded");

            await switchToVersion("4.25.0", page, screenshot);
            await signIn(page, screenshot, username, accountPwd);

            await switchToVersionAndVerifyRefreshWasUsed(
                "local",
                page,
                screenshot
            );
            await switchToVersionAndVerifyCacheWasUsed(
                "4.25.0",
                page,
                screenshot
            );
        });

        test("acquireTokenSilent can return tokens from the cache after downgrading back to 4.18.0 (cache schema v0)", async () => {
            const testName = "downgradeLatestTo4-18-0";
            const screenshot = new Screenshot(
                `${SCREENSHOT_BASE_FOLDER_NAME}/${testName}`
            );
            await screenshot.takeScreenshot(page, "Page loaded");

            await switchToVersion("4.18.0", page, screenshot);
            await signIn(page, screenshot, username, accountPwd);

            await switchToVersionAndVerifyRefreshWasUsed(
                "local",
                page,
                screenshot
            );
            await switchToVersionAndVerifyCacheWasUsed(
                "4.18.0",
                page,
                screenshot
            );
        });

        test("acquireTokenSilent can return tokens from the cache after downgrading back to v3", async () => {
            const testName = "downgradeLatestToV3";
            const screenshot = new Screenshot(
                `${SCREENSHOT_BASE_FOLDER_NAME}/${testName}`
            );
            await screenshot.takeScreenshot(page, "Page loaded");

            await switchToVersion("latest-v3", page, screenshot);
            await signIn(page, screenshot, username, accountPwd);

            await switchToVersionAndVerifyRefreshWasUsed(
                "local",
                page,
                screenshot
            );
            await switchToVersionAndVerifyCacheWasUsed(
                "latest-v3",
                page,
                screenshot
            );
        });
    });
});
