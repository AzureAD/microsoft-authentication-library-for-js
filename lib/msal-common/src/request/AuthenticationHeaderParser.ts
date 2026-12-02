/*
 * Copyright (c) Microsoft Corporation. All rights reserved.
 * Licensed under the MIT License.
 */

import {
    createClientConfigurationError,
    ClientConfigurationErrorCodes,
} from "../error/ClientConfigurationError.js";
import { HeaderNames } from "../utils/Constants.js";
import {
    getResponseHeader,
    normalizeResponseHeaders,
} from "../network/ResponseHeaders.js";

/**
 * This is a helper class that parses supported HTTP response authentication headers to extract and return
 * header challenge values that can be used outside the basic authorization flows.
 */
export class AuthenticationHeaderParser {
    private headers: Record<string, string>;

    /** Captures a case-insensitive snapshot of the response headers. */
    constructor(headers: Record<string, string>) {
        this.headers = normalizeResponseHeaders(headers);
    }

    /**
     * This method parses the SHR nonce value out of either the Authentication-Info or WWW-Authenticate authentication headers.
     * @returns
     */
    getShrNonce(): string {
        // Attempt to parse nonce from Authentication-Info
        const authenticationInfo = getResponseHeader(
            this.headers,
            HeaderNames.AuthenticationInfo
        );
        if (authenticationInfo) {
            // Also support the legacy PoP-prefixed Authentication-Info form.
            const parameters = this.parseChallenges(
                authenticationInfo.trim().replace(/^PoP[ \t]+/i, "")
            );
            for (const parameter of parameters) {
                const nextNonce = getHeaderParameter(parameter, "nextnonce");
                if (nextNonce) {
                    return nextNonce;
                }
            }
            throw createClientConfigurationError(
                ClientConfigurationErrorCodes.invalidAuthenticationHeader,
                ""
            );
        }

        // Attempt to parse nonce from WWW-Authenticate
        const wwwAuthenticate = getResponseHeader(
            this.headers,
            HeaderNames.WWWAuthenticate
        );
        if (wwwAuthenticate) {
            let isPopChallenge = false;
            for (const parameter of this.parseChallenges(wwwAuthenticate)) {
                const scheme = /^[^ \t=]+/.exec(parameter)?.[0] || "";
                const remainder = parameter.slice(scheme.length).trim();
                let authParameter = parameter;
                // A scheme starts a new challenge; whitespace before '=' does not.
                if (scheme && !remainder.startsWith("=")) {
                    isPopChallenge = scheme.toLowerCase() === "pop";
                    authParameter = remainder;
                }
                if (isPopChallenge) {
                    const nonce = getHeaderParameter(authParameter, "nonce");
                    if (nonce) {
                        return nonce;
                    }
                }
            }
            throw createClientConfigurationError(
                ClientConfigurationErrorCodes.invalidAuthenticationHeader,
                ""
            );
        }

        // If neither header is present, throw missing headers error
        throw createClientConfigurationError(
            ClientConfigurationErrorCodes.missingNonceAuthenticationHeader,
            ""
        );
    }

    /**
     * Splits authentication parameters without splitting commas inside quoted strings.
     * @param header
     * @returns
     */
    private parseChallenges(header: string): string[] {
        const parameters: string[] = [];
        let inQuotes = false;
        let start = 0;
        for (let i = 0; i < header.length; i++) {
            const character = header[i];
            if (inQuotes && character === "\\") {
                i++;
            } else if (character === '"') {
                inQuotes = !inQuotes;
            } else if (character === "," && !inQuotes) {
                parameters.push(header.slice(start, i).trim());
                start = i + 1;
            }
        }
        if (!inQuotes) {
            parameters.push(header.slice(start).trim());
        }

        return parameters;
    }
}

/**
 * Reads a named authentication parameter, removing only HTTP quoted-string syntax.
 * @param parameter - A single authentication parameter.
 * @param name - The parameter name to read.
 * @returns The opaque parameter value, or undefined if the name does not match.
 */
function getHeaderParameter(
    parameter: string,
    name: string
): string | undefined {
    const separator = parameter.indexOf("=");
    if (
        separator === -1 ||
        parameter.slice(0, separator).trim().toLowerCase() !== name
    ) {
        return undefined;
    }

    const value = parameter.slice(separator + 1).trim();
    if (value.startsWith('"') && value.endsWith('"')) {
        return value.slice(1, -1).replace(/\\(.)/g, "$1");
    }
    return value;
}
