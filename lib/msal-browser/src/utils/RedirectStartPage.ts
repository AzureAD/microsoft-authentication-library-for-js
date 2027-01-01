/*
 * Copyright (c) Microsoft Corporation. All rights reserved.
 * Licensed under the MIT License.
 */

import {
    ClientConfigurationErrorCodes,
    createClientConfigurationError,
    UrlString,
} from "@azure/msal-common/browser";
import { getCurrentUri } from "./BrowserUtils.js";

export function resolveRedirectStartPage(
    page: string,
    correlationId = ""
): string {
    const absoluteUrl = UrlString.getAbsoluteUrl(
        page,
        getCurrentUri(),
        correlationId
    );
    let protocol: string;
    try {
        protocol = new URL(absoluteUrl).protocol;
    } catch {
        throw createClientConfigurationError(
            ClientConfigurationErrorCodes.urlParseError,
            correlationId
        );
    }
    if (protocol !== "https:" && protocol !== "http:") {
        throw createClientConfigurationError(
            ClientConfigurationErrorCodes.urlParseError,
            correlationId
        );
    }
    return absoluteUrl;
}
