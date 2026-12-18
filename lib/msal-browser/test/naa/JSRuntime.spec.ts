/**
 * @jest-environment node
 */

import MockBridge from "./MockBridge.js";
import {
    BRIDGE_ERROR_USER_INTERACTION_REQUIRED,
    INIT_CONTEXT_RESPONSE,
    SILENT_TOKEN_RESPONSE,
} from "./BridgeProxyConstants.js";
import { TEST_CONFIG, TEST_TOKENS } from "../utils/StringConstants.js";
import { randomFillSync } from "crypto";
import { TokenClaims } from "@azure/msal-common";
import {
    CacheLookupPolicy,
    createNestablePublicClientApplication,
} from "../../src/index.js";
import { InteractionRequiredAuthError } from "@azure/msal-common";
import { BridgeRequestEnvelope } from "../../src/naa/BridgeRequestEnvelope.js";

/**
 * Tests Nested App Auth for JS Runtime environment
 *
 * JS Runtime environment is simulated, but does not have DOM dependencies and some platform API available.
 * The node environment is the most similar to JS Runtime available to Jest.
 * This is testing E2E Nested App Auth scenario with mock responses.
 */

describe("JS Runtime Nested App Auth", () => {
    let mockBridge: MockBridge;
    const globalObj: any = global;

    function deleteGlobalProperty(name: string) {
        delete globalObj[name];
    }

    beforeAll(() => {
        globalObj.self = globalObj;
        // JS Runtime is not a browser, but does have window defined
        globalObj.window = globalObj;

        // Remove global properties that can be reset after test that don't have full implementations in JS Runtime
        deleteGlobalProperty("crypto");
        deleteGlobalProperty("TextEncoder");
        deleteGlobalProperty("BroadcastChannel");
        deleteGlobalProperty("btoa");
        // Node can expose Web Storage; the simulated NAA runtime cannot.
        deleteGlobalProperty("localStorage");
        deleteGlobalProperty("sessionStorage");

        // Add platform API Nested App Auth depends on
        globalObj["crypto"] = {
            getRandomValues(dataBuffer: any) {
                return randomFillSync(dataBuffer);
            },
        };

        mockBridge = new MockBridge();

        // Delete nestedAppAuthBridge so that it can be restored after test
        deleteGlobalProperty("nestedAppAuthBridge");
        globalObj.nestedAppAuthBridge = mockBridge;
    });

    it("matches NAA configured capabilities on the wire and in cache even with web broker skip inputs", async () => {
        mockBridge.addInitContextResponse(
            "GetInitContext",
            INIT_CONTEXT_RESPONSE
        );
        const pca = await createNestablePublicClientApplication({
            auth: {
                clientId: TEST_CONFIG.MSAL_CLIENT_ID,
                clientCapabilities: ["CP1"],
            },
        });
        const request = {
            scopes: ["User.Read"],
            skipBrokerClaims: true,
            embeddedClientId: "embedded-app",
        };
        mockBridge.addAuthResultResponse("GetToken", SILENT_TOKEN_RESPONSE);
        expect((await pca.acquireTokenSilent(request)).fromCache).toBe(false);
        const bridgeRequest = JSON.parse(
            mockBridge.getBridgeRequests().at(-1)!
        ) as BridgeRequestEnvelope;
        expect(
            JSON.parse(bridgeRequest.tokenParams?.claims || "{}").access_token
                .xms_cc.values
        ).toEqual(["CP1"]);
        expect((await pca.acquireTokenSilent(request)).fromCache).toBe(true);
    });

    it("Nested App Auth access token can be acquired", async () => {
        mockBridge.addInitContextResponse(
            "GetInitContext",
            INIT_CONTEXT_RESPONSE
        );

        const pca = await createNestablePublicClientApplication({
            auth: {
                clientId: TEST_CONFIG.MSAL_CLIENT_ID,
            },
        });

        expect(pca.getActiveAccount()).toBe(null);

        // Validate ssoSilent
        mockBridge.addAuthResultResponse("GetToken", SILENT_TOKEN_RESPONSE);
        {
            const authResult = await pca.ssoSilent({ scopes: ["User.Read"] });
            const idTokenClaims: TokenClaims = authResult.idTokenClaims;
            expect(authResult.account.homeAccountId).toBe(
                "00000000-0000-0000-66f3-3332eca7ea81.3338040d-6c67-4c5b-b112-36a304b66da"
            );
            expect(idTokenClaims.aud).toBe(
                "6cb04018-a3f5-46a7-b995-940c78f5aef3"
            );
            expect(authResult.fromCache).toBe(false);
            expect(authResult.accessToken).toBe(TEST_TOKENS.ACCESS_TOKEN);
        }

        // Validate acquireTokenSilent
        {
            const authResult = await pca.acquireTokenSilent({
                scopes: ["User.Read"],
                cacheLookupPolicy: CacheLookupPolicy.Default,
            });
            const idTokenClaims: TokenClaims = authResult.idTokenClaims;
            expect(authResult.account.homeAccountId).toBe(
                "00000000-0000-0000-66f3-3332eca7ea81.3338040d-6c67-4c5b-b112-36a304b66da"
            );
            expect(idTokenClaims.aud).toBe(
                "6cb04018-a3f5-46a7-b995-940c78f5aef3"
            );
            expect(authResult.fromCache).toBe(true);
            expect(authResult.accessToken).toBe(TEST_TOKENS.ACCESS_TOKEN);
        }

        for (const values of [["CP1"], ["CP2"], ["CP2", "CP1"]]) {
            mockBridge.addAuthResultResponse("GetToken", SILENT_TOKEN_RESPONSE);
            const claims = JSON.stringify({
                access_token: { xms_cc: { values } },
            });
            expect(
                (
                    await pca.acquireTokenSilent({
                        scopes: ["User.Read"],
                        claims,
                    })
                ).fromCache
            ).toBe(false);
            const equivalentClaims = JSON.stringify({
                access_token: { xms_cc: { values: [...values].reverse() } },
            });
            expect(
                (
                    await pca.acquireTokenSilent({
                        scopes: ["User.Read"],
                        claims: equivalentClaims,
                    })
                ).fromCache
            ).toBe(true);
        }
        expect(
            (await pca.acquireTokenSilent({ scopes: ["User.Read"] })).fromCache
        ).toBe(true);

        // Validate claims parameter
        mockBridge.addAuthResultResponse("GetToken", SILENT_TOKEN_RESPONSE);
        {
            const claims = `{"access_token":{"nbf":{"essential":true,"value":"1752302923"}}}`;
            const authResult = await pca.acquireTokenSilent({
                scopes: ["User.Read"],
                claims,
            });
            expect(authResult.fromCache).toBe(false);
            expect(authResult.accessToken).toBe(TEST_TOKENS.ACCESS_TOKEN);
            const bridgeRequest = JSON.parse(
                mockBridge.getBridgeRequests().at(-1)!
            ) as BridgeRequestEnvelope;
            const parsedBridgeClaims = JSON.parse(
                bridgeRequest.tokenParams?.claims || "{}"
            );
            expect(parsedBridgeClaims.access_token).toEqual({
                nbf: { essential: true, value: "1752302923" },
            });
            expect(parsedBridgeClaims.id_token).toEqual({
                signin_state: { essential: false },
                login_hint: { essential: false },
                tenant_region_sub_scope: { essential: false },
            });
        }

        // Validate error scenario
        mockBridge.addErrorResponse(
            "GetToken",
            BRIDGE_ERROR_USER_INTERACTION_REQUIRED
        );
        await expect(() =>
            pca.acquireTokenSilent({
                scopes: ["Files.Read"],
            })
        ).rejects.toThrow(InteractionRequiredAuthError);

        // Validate acquireTokenPopup
        mockBridge.addAuthResultResponse(
            "GetTokenPopup",
            SILENT_TOKEN_RESPONSE
        );
        {
            const authResult = await pca.acquireTokenPopup({
                scopes: ["User.Read"],
            });
            const idTokenClaims: TokenClaims = authResult.idTokenClaims;
            expect(authResult.account.homeAccountId).toBe(
                "00000000-0000-0000-66f3-3332eca7ea81.3338040d-6c67-4c5b-b112-36a304b66da"
            );
            expect(idTokenClaims.aud).toBe(
                "6cb04018-a3f5-46a7-b995-940c78f5aef3"
            );
            expect(authResult.fromCache).toBe(false);
            expect(authResult.accessToken).toBe(TEST_TOKENS.ACCESS_TOKEN);
        }
    });
});
