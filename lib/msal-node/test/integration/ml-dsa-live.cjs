/*
 * Copyright (c) Microsoft Corporation. All rights reserved.
 * Licensed under the MIT License.
 */

// Run manually on a trusted host with a reviewed build and protected credential files.
const { ConfidentialClientApplication } = require("../../lib/msal-node.cjs");
const {
    createHash,
    createPrivateKey,
    verify,
    X509Certificate,
} = require("node:crypto");
const { spawnSync } = require("node:child_process");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");

let stage = "configuration";
function requireCheck(ok) {
    if (!ok) throw new Error();
}
async function main() {
    const algorithm = process.argv[2];
    requireCheck(["ML-DSA-44", "ML-DSA-65", "ML-DSA-87"].includes(algorithm));
    const clientId = process.env.MSAL_MLDSA_CLIENT_ID;
    const tenantId = process.env.MSAL_MLDSA_TENANT_ID;
    const guid = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
    requireCheck(guid.test(clientId) && guid.test(tenantId));
    const authority = `https://login.microsoftonline.com/${tenantId}`;
    const endpoint = `${authority}/oauth2/v2.0/token`;
    stage = "certificate loading";
    const pem = readFileSync(process.env.MSAL_MLDSA_CERT_PATH, "utf8");
    const cert = new X509Certificate(pem);
    requireCheck(cert.publicKey.asymmetricKeyType.toUpperCase() === algorithm);
    console.log("PASS certificate loading");
    stage = "private-key access";
    const key = readFileSync(process.env.MSAL_MLDSA_KEY_PATH, "utf8");
    requireCheck(cert.checkPrivateKey(createPrivateKey(key)));
    console.log("PASS private-key access");
    const digest = createHash("sha256").update(cert.raw).digest();
    const sendChain = process.env.MSAL_MLDSA_SEND_X5C === "1";
    let posts = 0;
    async function request(url, options, method) {
        requireCheck(
            new URL(url).origin === "https://login.microsoftonline.com"
        );
        const response = await fetch(url, {
            method,
            headers: options?.headers,
            body: options?.body,
            redirect: "error",
            signal: AbortSignal.timeout(30000),
        });
        return {
            status: response.status,
            headers: Object.fromEntries(response.headers),
            body: await response.json(),
        };
    }
    const client = new ConfidentialClientApplication({
        auth: {
            clientId,
            authority,
            clientCertificate: {
                thumbprintSha256: digest.toString("hex"),
                privateKey: key,
                x5c: sendChain ? pem : undefined,
            },
        },
        system: {
            networkClient: {
                sendGetRequestAsync: (url, opts) => request(url, opts, "GET"),
                sendPostRequestAsync: async (url, opts) => {
                    requireCheck(
                        url.split("?")[0] === endpoint && ++posts === 1
                    );
                    const jws = new URLSearchParams(opts.body).get(
                        "client_assertion"
                    );
                    const [h, p, s] = jws.split(".");
                    const header = JSON.parse(
                        Buffer.from(h, "base64url").toString("utf8")
                    );
                    requireCheck(
                        header.alg === algorithm &&
                            header["x5t#S256"] === digest.toString("base64url")
                    );
                    requireCheck(
                        sendChain
                            ? header.x5c?.[0] === cert.raw.toString("base64")
                            : header.x5c === undefined
                    );
                    requireCheck(
                        verify(
                            null,
                            Buffer.from(`${h}.${p}`, "ascii"),
                            cert.publicKey,
                            Buffer.from(s, "base64url")
                        )
                    );
                    console.log(
                        "PASS native assertion signing and verification"
                    );
                    stage = "independent JDK verification";
                    // Trusted local child only; never log the assertion or put it on the command line.
                    const result = spawnSync(
                        process.env.MSAL_MLDSA_JAVA || "java",
                        [
                            join(__dirname, "../client/VerifyMlDsa.java"),
                            algorithm,
                        ],
                        {
                            input: `${cert.raw.toString("base64")}\n${jws}\n`,
                            timeout: 30000,
                            stdio: ["pipe", "ignore", "ignore"],
                        }
                    );
                    requireCheck(result.status === 0);
                    console.log("PASS independent JDK verification");
                    stage = "ESTS token exchange";
                    return request(url, opts, "POST");
                },
            },
        },
    });
    stage = "discovery and native assertion signing";
    const req = { scopes: ["https://graph.microsoft.com/.default"] };
    const first = await client.acquireTokenByClientCredential(req);
    requireCheck(posts === 1 && first?.accessToken && !first.fromCache);
    console.log("PASS ESTS token acquisition");
    stage = "cache reuse";
    const second = await client.acquireTokenByClientCredential(req);
    requireCheck(
        posts === 1 &&
            second?.fromCache &&
            first.accessToken === second.accessToken
    );
    console.log("PASS token cache reuse");
}
main().catch(() => {
    console.error(`FAIL ${stage}`);
    process.exitCode = 1;
});
