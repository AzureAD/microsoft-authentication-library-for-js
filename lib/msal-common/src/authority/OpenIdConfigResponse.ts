/*
 * Copyright (c) Microsoft Corporation. All rights reserved.
 * Licensed under the MIT License.
 */

/**
 * Tenant Discovery Response which contains the relevant OAuth endpoints and data needed for authentication and authorization.
 */
export type OpenIdConfigResponse = {
    authorization_endpoint: string;
    token_endpoint: string;
    end_session_endpoint?: string;
    issuer: string;
    jwks_uri: string;
};

/** Checks the structure of an untrusted discovery response. */
export function isOpenIdConfigResponse(response: unknown): boolean {
    return (
        typeof response === "object" &&
        response !== null &&
        Object.prototype.hasOwnProperty.call(
            response,
            "authorization_endpoint"
        ) &&
        Object.prototype.hasOwnProperty.call(response, "token_endpoint") &&
        Object.prototype.hasOwnProperty.call(response, "issuer") &&
        Object.prototype.hasOwnProperty.call(response, "jwks_uri")
    );
}

/** Validates an endpoint without normalizing its original path or query. */
export function parseDiscoveredEndpoint(value: unknown): {
    origin: string;
    prefix: string;
    path: string;
    query: string;
} | null {
    if (
        typeof value !== "string" ||
        value.includes("\\") ||
        value.includes("#")
    ) {
        return null;
    }
    for (let i = 0; i < value.length; i++) {
        const code = value.charCodeAt(i);
        if (code <= 32 || code === 127) {
            return null;
        }
    }

    const prefix = /^https:\/\/[^/?#]+/i.exec(value)?.[0];
    if (!prefix || /[@%]/.test(prefix) || prefix.endsWith(":")) {
        return null;
    }
    try {
        const url = new URL(value);
        if (url.protocol !== "https:" || !url.hostname) {
            return null;
        }
        const resource = value.slice(prefix.length);
        const queryStart = resource.indexOf("?");
        return {
            origin: url.origin,
            prefix,
            path: queryStart < 0 ? resource : resource.slice(0, queryStart),
            query: queryStart < 0 ? "" : resource.slice(queryStart),
        };
    } catch {
        return null;
    }
}

/** Applies the same endpoint policy to fresh and cached network metadata. */
export function hasValidDiscoveredEndpoints(
    metadata: OpenIdConfigResponse
): boolean {
    return (
        parseDiscoveredEndpoint(metadata.authorization_endpoint) !== null &&
        parseDiscoveredEndpoint(metadata.token_endpoint) !== null &&
        parseDiscoveredEndpoint(metadata.jwks_uri) !== null &&
        (metadata.end_session_endpoint === undefined ||
            parseDiscoveredEndpoint(metadata.end_session_endpoint) !== null)
    );
}
