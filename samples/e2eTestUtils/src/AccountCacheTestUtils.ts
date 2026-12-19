/**
 * Reads current-schema account keys without accepting stale legacy entries.
 */
export function getAccountKeysFromStorage(
    storage: Record<string, string>
): Array<string> | null {
    const accountKeys = storage["msal.4.account.keys"];
    return accountKeys ? (JSON.parse(accountKeys) as Array<string>) : null;
}
