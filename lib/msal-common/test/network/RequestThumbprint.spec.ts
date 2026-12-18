/*
 * Copyright (c) Microsoft Corporation. All rights reserved.
 * Licensed under the MIT License.
 */

import { getRequestThumbprint } from "../../src/network/RequestThumbprint.js";
import { BaseAuthRequest } from "../../src/request/BaseAuthRequest.js";
import { TEST_CONFIG, RANDOM_TEST_GUID } from "../test_kit/StringConstants.js";

describe("RequestThumbprint.ts Unit Tests", () => {
    const baseRequest: BaseAuthRequest = {
        authority: TEST_CONFIG.validAuthority,
        correlationId: RANDOM_TEST_GUID,
        scopes: ["mcp.invoke"],
    };

    it("includes the resource value in the thumbprint", () => {
        const resource = "https://resource-a.example/mcp";
        const thumbprint = getRequestThumbprint(
            TEST_CONFIG.MSAL_CLIENT_ID,
            { ...baseRequest, resource },
            "uid.utid"
        );

        expect(thumbprint.resource).toBe(resource);
    });

    it("leaves resource undefined when not provided on the request", () => {
        const thumbprint = getRequestThumbprint(
            TEST_CONFIG.MSAL_CLIENT_ID,
            baseRequest,
            "uid.utid"
        );

        expect(thumbprint.resource).toBeUndefined();
    });

    it("produces distinct thumbprints for requests that differ only by resource (prevents MCP cross-resource dedup)", () => {
        const thumbprintA = getRequestThumbprint(
            TEST_CONFIG.MSAL_CLIENT_ID,
            { ...baseRequest, resource: "https://resource-a.example/mcp" },
            "uid.utid"
        );
        const thumbprintB = getRequestThumbprint(
            TEST_CONFIG.MSAL_CLIENT_ID,
            { ...baseRequest, resource: "https://resource-b.example/mcp" },
            "uid.utid"
        );

        // The deduplication key is the serialized thumbprint (see
        // StandardController.acquireTokenSilentDeduped). Differing resources
        // must not collide, otherwise a concurrent silent request for one MCP
        // resource could receive the token acquired for another.
        expect(JSON.stringify(thumbprintA)).not.toEqual(
            JSON.stringify(thumbprintB)
        );
    });

    it("produces identical thumbprints for requests with the same resource", () => {
        const resource = "https://resource-a.example/mcp";
        const thumbprintOne = getRequestThumbprint(
            TEST_CONFIG.MSAL_CLIENT_ID,
            { ...baseRequest, resource },
            "uid.utid"
        );
        const thumbprintTwo = getRequestThumbprint(
            TEST_CONFIG.MSAL_CLIENT_ID,
            { ...baseRequest, resource },
            "uid.utid"
        );

        expect(JSON.stringify(thumbprintOne)).toEqual(
            JSON.stringify(thumbprintTwo)
        );
    });

    it("normalizes attribute token ordering and isolates distinct attribute token sets", () => {
        const sameSetDifferentOrderA = getRequestThumbprint(
            TEST_CONFIG.MSAL_CLIENT_ID,
            {
                ...baseRequest,
                attributeTokens: ["zeta", "alpha"],
            },
            "uid.utid"
        );
        const sameSetDifferentOrderB = getRequestThumbprint(
            TEST_CONFIG.MSAL_CLIENT_ID,
            {
                ...baseRequest,
                attributeTokens: ["alpha", "zeta"],
            },
            "uid.utid"
        );
        const differentSet = getRequestThumbprint(
            TEST_CONFIG.MSAL_CLIENT_ID,
            {
                ...baseRequest,
                attributeTokens: ["alpha", "mike"],
            },
            "uid.utid"
        );

        expect(JSON.stringify(sameSetDifferentOrderA)).toEqual(
            JSON.stringify(sameSetDifferentOrderB)
        );
        expect(JSON.stringify(sameSetDifferentOrderA)).not.toEqual(
            JSON.stringify(differentSet)
        );
    });

    it("isolates distinct popKid values and preserves thumbprint when popKid is omitted", () => {
        const popKidOneA = getRequestThumbprint(
            TEST_CONFIG.MSAL_CLIENT_ID,
            {
                ...baseRequest,
                popKid: "pop-kid-1",
            },
            "uid.utid"
        );
        const popKidOneB = getRequestThumbprint(
            TEST_CONFIG.MSAL_CLIENT_ID,
            {
                ...baseRequest,
                popKid: "pop-kid-1",
            },
            "uid.utid"
        );
        const popKidTwo = getRequestThumbprint(
            TEST_CONFIG.MSAL_CLIENT_ID,
            {
                ...baseRequest,
                popKid: "pop-kid-2",
            },
            "uid.utid"
        );
        const withoutPopKid = getRequestThumbprint(
            TEST_CONFIG.MSAL_CLIENT_ID,
            {
                ...baseRequest,
            },
            "uid.utid"
        );
        const withUndefinedPopKid = getRequestThumbprint(
            TEST_CONFIG.MSAL_CLIENT_ID,
            {
                ...baseRequest,
                popKid: undefined,
            },
            "uid.utid"
        );

        expect(JSON.stringify(popKidOneA)).toEqual(JSON.stringify(popKidOneB));
        expect(JSON.stringify(popKidOneA)).not.toEqual(
            JSON.stringify(popKidTwo)
        );
        expect(JSON.stringify(withoutPopKid)).toEqual(
            JSON.stringify(withUndefinedPopKid)
        );
    });
});
