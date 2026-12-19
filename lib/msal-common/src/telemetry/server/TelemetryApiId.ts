/*
 * Copyright (c) Microsoft Corporation. All rights reserved.
 * Licensed under the MIT License.
 */

import { CustomAuthApiId } from "./CustomAuthApiId.js";

/** Registered browser API IDs. @internal */
export const BrowserApiId = {
    acquireTokenRedirect: 861,
    acquireTokenPopup: 862,
    ssoSilent: 863,
    acquireTokenSilent_authCode: 864,
    handleRedirectPromise: 865,
    acquireTokenByCode: 866,
    acquireTokenSilent_silentFlow: 61,
    logout: 961,
    logoutPopup: 962,
    hydrateCache: 963,
    loadExternalTokens: 964,
} as const;

/** Registered Node API IDs. @internal */
export const NodeApiId = {
    acquireTokenSilent: 62,
    acquireTokenByUsernamePassword: 371,
    acquireTokenByDeviceCode: 671,
    acquireTokenByClientCredential: 771,
    acquireTokenByOBO: 772,
    acquireTokenWithManagedIdentity: 773,
    acquireTokenByUserFederatedIdentityCredential: 774,
    acquireTokenByCode: 871,
    acquireTokenByRefreshToken: 872,
};

// Older browser releases used 100083 for JIT_SUBMIT_CHALLENGE (MSAL.js #8110).
const browser = [
    ...Object.values(BrowserApiId),
    ...Object.values(CustomAuthApiId),
    100083,
];
const node = Object.values(NodeApiId);
const all = [...browser, ...node];

/** Return the registered SDK constant for a numeric ID or its legacy decimal string. */
export function getTelemetryApiId(
    value: unknown,
    platform?: "browser" | "node"
): number | undefined {
    const numeric =
        typeof value === "string" && /^\d+$/.test(value)
            ? Number(value)
            : value;
    const supported =
        platform === "browser" ? browser : platform === "node" ? node : all;
    return supported.find((id) => id === numeric);
}
