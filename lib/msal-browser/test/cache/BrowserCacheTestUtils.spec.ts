import * as BrowserCacheUtils from "../../../../samples/e2eTestUtils/src/AccountCacheTestUtils";

describe("BrowserCacheUtils account keys", () => {
    it("reads schema 4 accounts", () => {
        expect(
            BrowserCacheUtils.getAccountKeysFromStorage({
                "msal.4.account.keys": JSON.stringify(["current-account"]),
            })
        ).toEqual(["current-account"]);
    });

    it("does not accept schema 3 accounts when schema 4 is missing", () => {
        expect(
            BrowserCacheUtils.getAccountKeysFromStorage({
                "msal.3.account.keys": JSON.stringify(["legacy-account"]),
            })
        ).toBeNull();
    });

    it("prefers current accounts to stale legacy accounts", () => {
        expect(
            BrowserCacheUtils.getAccountKeysFromStorage({
                "msal.4.account.keys": JSON.stringify(["current-account"]),
                "msal.3.account.keys": JSON.stringify(["legacy-account"]),
            })
        ).toEqual(["current-account"]);
    });

    it("does not restore legacy accounts when the current list is empty", () => {
        expect(
            BrowserCacheUtils.getAccountKeysFromStorage({
                "msal.4.account.keys": "[]",
                "msal.3.account.keys": JSON.stringify(["legacy-account"]),
            })
        ).toEqual([]);
    });

    it("returns null when neither account list exists", () => {
        expect(BrowserCacheUtils.getAccountKeysFromStorage({})).toBeNull();
    });

    it("does not hide malformed current accounts with legacy accounts", () => {
        expect(() =>
            BrowserCacheUtils.getAccountKeysFromStorage({
                "msal.4.account.keys": "invalid-json",
                "msal.3.account.keys": JSON.stringify(["legacy-account"]),
            })
        ).toThrow(SyntaxError);
    });
});
