/*
 * Copyright (c) Microsoft Corporation. All rights reserved.
 * Licensed under the MIT License.
 */

// CI copies this test and its two fixture helpers into an external npm consumer.
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { spawnSync } from "node:child_process";
import { createRequire, syncBuiltinESMExports } from "node:module";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
const companion = process.env.MSAL_TEST_COMPANION;
if (companion) {
    assert.equal(process.versions.node, companion);
    for (const type of ["ml-dsa-44", "ml-dsa-65", "ml-dsa-87"]) {
        assert.throws(() => crypto.generateKeyPairSync(type), {
            code: "ERR_INVALID_ARG_VALUE",
        });
    }
}
const vectors = companion ? JSON.parse(readFileSync(0, "utf8")) : undefined;
const { fixture, rsaIssuedCertificate } = companion
    ? {}
    : await import("./EcCertificateFixtures.ts");
const issuerPem = vectors?.issuer || fixture("rsa-issuer.pem");

const require = createRequire(import.meta.url);
assert.notEqual(
    fileURLToPath(import.meta.resolve("@azure/msal-node")),
    require.resolve("@azure/msal-node")
);
assert.equal(
    require("@azure/msal-common/package.json").version,
    require("@azure/msal-node/package.json").dependencies["@azure/msal-common"]
);
const verifier = fileURLToPath(new URL("./VerifyMlDsa.java", import.meta.url));
const issuer = "packed-test-client";
const tenant = "00000000-0000-0000-0000-000000000001";
const authority = `https://login.microsoftonline.com/${tenant}`;
const endpoint = `${authority}/oauth2/v2.0/token`;
const request = { scopes: ["https://graph.microsoft.com/.default"] };
const obo = "urn:ietf:params:oauth:grant-type:jwt-bearer";
const encode = (value) =>
    Buffer.from(JSON.stringify(value)).toString("base64url");
const parse = (value) => JSON.parse(Buffer.from(value, "base64url"));
const metadata = JSON.stringify({
    issuer: authority,
    token_endpoint: endpoint,
    authorization_endpoint: `${authority}/oauth2/v2.0/authorize`,
    end_session_endpoint: `${authority}/logout`,
});
const idToken = `${encode({ typ: "JWT" })}.${encode({
    aud: issuer,
    tid: tenant,
    oid: "user",
    sub: "user",
})}.synthetic`;

function application(CCA, credential, posts = []) {
    const client = new CCA({
        auth: {
            clientId: issuer,
            authority,
            knownAuthorities: ["login.microsoftonline.com"],
            authorityMetadata: metadata,
            clientCertificate: credential,
        },
        system: {
            networkClient: {
                sendGetRequestAsync: async () => {
                    throw new Error("Unexpected discovery request");
                },
                sendPostRequestAsync: async (url, opts) => {
                    assert.equal(url.split("?")[0], endpoint);
                    const form = new URLSearchParams(opts.body);
                    posts.push(form);
                    return {
                        status: 200,
                        headers: {},
                        body: {
                            token_type: "Bearer",
                            expires_in: 3600,
                            access_token: "synthetic",
                            ...(form.get("grant_type") !==
                                "client_credentials" && {
                                id_token: idToken,
                                client_info: encode({
                                    uid: "user",
                                    utid: tenant,
                                }),
                            }),
                        },
                    };
                },
            },
        },
    });
    return { client, posts };
}

function check(body, grant, algorithm, leaf, thumb, sendChain, size) {
    assert.equal(body.get("grant_type"), grant);
    assert.equal(
        body.get("client_assertion_type"),
        "urn:ietf:params:oauth:client-assertion-type:jwt-bearer"
    );
    const token = body.get("client_assertion");
    const [h, p, s] = token.split(".");
    const header = parse(h),
        claims = parse(p);
    assert.deepEqual(header, {
        typ: "JWT",
        alg: algorithm,
        "x5t#S256": thumb.toString("base64url"),
        ...(sendChain && {
            x5c: [
                leaf.raw.toString("base64"),
                new crypto.X509Certificate(issuerPem).raw.toString("base64"),
            ],
        }),
    });
    assert.equal(claims.aud, endpoint);
    assert.equal(claims.iss, issuer);
    assert.equal(claims.sub, issuer);
    assert.equal(claims.exp, claims.nbf + 600);
    assert.ok(Math.abs(claims.iat - claims.nbf) <= 1 && claims.jti);
    assert.equal(Buffer.from(s, "base64url").length, size);
    const independent = spawnSync(
        process.env.MSAL_MLDSA_JAVA || "java",
        [verifier, algorithm],
        {
            input: `${leaf.raw.toString("base64")}\n${token}\n`,
            stdio: ["pipe", "ignore", "ignore"],
            timeout: 30000,
        }
    );
    assert.equal(
        independent.status,
        0,
        "Independent signature verification failed"
    );
    return claims;
}

for (const mode of ["esm", "cjs"]) {
    const load =
        mode === "esm"
            ? "await import('@azure/msal-node')"
            : "require('@azure/msal-node')";
    const { ConfidentialClientApplication: CCA, ClientAssertion } =
        mode === "esm"
            ? await import("@azure/msal-node")
            : require("@azure/msal-node");
    for (const [algorithm, size] of [
        ["ML-DSA-44", 2420],
        ["ML-DSA-65", 3309],
        ["ML-DSA-87", 4627],
    ]) {
        const vector = vectors?.[algorithm];
        const keyPem = () =>
            vector?.other ||
            crypto
                .generateKeyPairSync(algorithm.toLowerCase())
                .privateKey.export({ format: "pem", type: "pkcs8" });
        const key = vector?.key || keyPem(),
            pem = vector?.pem || rsaIssuedCertificate(key);
        const leaf = new crypto.X509Certificate(pem);
        const thumb = crypto.createHash("sha256").update(leaf.raw).digest();
        const credential = {
            privateKey: key,
            thumbprintSha256: thumb.toString("hex"),
            x5c: pem + issuerPem,
        };
        const label = `${mode} ${algorithm}`;
        if (process.env.MSAL_TEST_FIPS_ONLY === "1") {
            for (const phase of [
                "first",
                "reuse",
                "renewal",
                "before-sign",
                "after-sign",
            ]) {
                test(`${label} process-local FIPS transition: ${phase}`, async (t) => {
                    assert.equal(crypto.getFips(), 0);
                    t.after(() => crypto.setFips(0));
                    t.mock.timers.enable({ apis: ["Date"], now: Date.now() });
                    let signs = 0,
                        armAfterSign = phase === "after-sign";
                    const addon = require("@azure/msal-node-symcrypt");
                    const importSeed = addon.importSeed;
                    t.mock.method(addon, "importSeed", (...args) => {
                        const signer = importSeed(...args);
                        return {
                            ...signer,
                            sign(input) {
                                signs++;
                                const signature = signer.sign(input);
                                if (armAfterSign) crypto.setFips(1);
                                return signature;
                            },
                        };
                    });
                    const { client, posts } = application(CCA, credential);
                    const acquire = () =>
                        client.acquireTokenByClientCredential({
                            ...request,
                            skipCache: true,
                        });
                    const denied =
                        /SymCrypt companion assertions are disabled while Node FIPS mode is active/;
                    if (phase === "before-sign") {
                        const assertion =
                            ClientAssertion.fromCertificateWithSha256Thumbprint(
                                credential.thumbprintSha256,
                                key
                            );
                        assert.throws(
                            () =>
                                assertion.getJwt(
                                    {
                                        createNewGuid() {
                                            crypto.setFips(1);
                                            return "test-id";
                                        },
                                    },
                                    issuer,
                                    endpoint
                                ),
                            (error) => denied.test(error.cause?.message)
                        );
                        assert.equal(signs, 0);
                    } else {
                        if (phase === "reuse" || phase === "renewal") {
                            await acquire();
                            assert.equal(signs, 1);
                            assert.equal(posts.length, 1);
                            const claims = parse(
                                posts[0].get("client_assertion").split(".")[1]
                            );
                            t.mock.timers.setTime(
                                (claims.exp - (phase === "reuse" ? 1 : 0)) *
                                    1000
                            );
                        }
                        const previousPosts = posts.length,
                            previousSigns = signs;
                        if (!armAfterSign) crypto.setFips(1);
                        await assert.rejects(acquire(), denied);
                        assert.equal(posts.length, previousPosts);
                        assert.equal(
                            signs,
                            previousSigns + (armAfterSign ? 1 : 0)
                        );
                    }
                    assert.equal(crypto.getFips(), 1);
                    crypto.setFips(0);
                    armAfterSign = false;
                    const before = posts.length;
                    await acquire();
                    assert.equal(posts.length, before + 1);
                    check(
                        posts[before],
                        "client_credentials",
                        algorithm,
                        leaf,
                        thumb,
                        true,
                        size
                    );
                });
            }
            continue;
        }
        for (const grant of [
            "client_credentials",
            "authorization_code",
            "refresh_token",
            obo,
        ]) {
            test(`${label} ${grant}`, async () => {
                const sendChain = grant !== "refresh_token";
                const { client, posts } = application(CCA, {
                    ...credential,
                    x5c: sendChain ? credential.x5c : undefined,
                });
                const result = await {
                    client_credentials: () =>
                        client.acquireTokenByClientCredential(request),
                    authorization_code: () =>
                        client.acquireTokenByCode({
                            ...request,
                            code: "synthetic-code",
                            redirectUri: "https://app.example/callback",
                        }),
                    refresh_token: () =>
                        client.acquireTokenByRefreshToken({
                            ...request,
                            refreshToken: "synthetic-refresh",
                        }),
                    [obo]: () =>
                        client.acquireTokenOnBehalfOf({
                            ...request,
                            oboAssertion: "synthetic-obo",
                        }),
                }[grant]();
                assert.ok(result?.accessToken && posts.length === 1);
                check(posts[0], grant, algorithm, leaf, thumb, sendChain, size);
            });
        }
        test(`${label} cache hit, reuse and renewal at exact exp`, async (t) => {
            t.mock.timers.enable({ apis: ["Date"], now: Date.now() });
            const { client, posts } = application(CCA, credential);
            await client.acquireTokenByClientCredential(request);
            assert.ok(
                (await client.acquireTokenByClientCredential(request))
                    .fromCache && posts.length === 1
            );
            const first = check(
                posts[0],
                "client_credentials",
                algorithm,
                leaf,
                thumb,
                true,
                size
            );
            t.mock.timers.setTime((first.exp - 1) * 1000);
            await client.acquireTokenByClientCredential({
                ...request,
                skipCache: true,
            });
            assert.ok(
                posts.length === 2 &&
                    posts[0].get("client_assertion") ===
                        posts[1].get("client_assertion"),
                "Expected the same assertion before exp"
            );
            t.mock.timers.setTime(first.exp * 1000);
            await client.acquireTokenByClientCredential({
                ...request,
                skipCache: true,
            });
            assert.equal(posts.length, 3);
            const renewed = check(
                posts[2],
                "client_credentials",
                algorithm,
                leaf,
                thumb,
                true,
                size
            );
            assert.ok(renewed.jti !== first.jti && renewed.nbf === first.exp);
        });
        test(`${label} mismatched key fails before transport`, () => {
            const posts = [];
            assert.throws(
                () =>
                    application(
                        CCA,
                        { ...credential, privateKey: keyPem() },
                        posts
                    ),
                /does not match/
            );
            assert.equal(posts.length, 0);
        });
        test(`${label} signer failure does not POST or cache a failed assertion`, async (t) => {
            let deny = true;
            if (companion) {
                const addon = require("@azure/msal-node-symcrypt");
                const original = addon.importSeed;
                t.mock.method(addon, "importSeed", (...args) => {
                    const signer = original(...args);
                    return {
                        ...signer,
                        sign: (msg) => {
                            if (deny)
                                throw new Error("provider denied signing");
                            return signer.sign(msg);
                        },
                    };
                });
            }
            const { client, posts } = application(CCA, credential);
            const sign = t.mock.method(crypto, "sign", () => {
                throw new Error("provider denied signing");
            });
            syncBuiltinESMExports();
            try {
                await assert.rejects(
                    client.acquireTokenByClientCredential(request),
                    /assertion signing failed/
                );
                assert.equal(posts.length, 0);
            } finally {
                deny = false;
                sign.mock.restore();
                syncBuiltinESMExports();
            }
            await client.acquireTokenByClientCredential(request);
            assert.equal(posts.length, 1);
            check(
                posts[0],
                "client_credentials",
                algorithm,
                leaf,
                thumb,
                true,
                size
            );
        });
        if (companion) {
            test(`${label} malformed seed, KeyUsage, leaf and thumbprint fail before POST`, () => {
                const posts = [];
                for (const [invalid, error] of [
                    [{ privateKey: vector.malformed }, /seed-only PKCS#8/],
                    [{ x5c: vector.badUsage }, /KeyUsage/],
                    [{ x5c: "invalid" }, /Invalid leaf/],
                    [{ thumbprintSha256: "00".repeat(32) }, /thumbprint/],
                ]) {
                    assert.throws(
                        () =>
                            application(
                                CCA,
                                { ...credential, ...invalid },
                                posts
                            ),
                        error
                    );
                }
                assert.equal(posts.length, 0);
            });
        } else
            test(`${label} unsupported Node 20/22 providers fail at credential setup`, () => {
                // Same installed tarball, same disposable PEM; no secret is written or passed in argv.
                const source = `${
                    mode === "esm"
                        ? "import fs from 'node:fs';"
                        : "const fs = require('node:fs');"
                }
                const {ConfidentialClientApplication} = ${load};
                const cert = JSON.parse(fs.readFileSync(0,'utf8'));
                try { new ConfidentialClientApplication({auth:{clientId:'test',clientCertificate:cert}}); }
                catch (e) { if (process.env.MSAL_TEST_BROKEN_COMPANION === '1'
                    ? /incompatible SymCrypt companion/.test(e.message) && /digest mismatch/.test(e.cause?.message)
                    : e.message.includes('optional SymCrypt companion is not installed')) process.exit(0); } process.exit(1);`;
                for (const runtime of [
                    process.env.MSAL_BASELINE_NODE,
                    process.env.MSAL_NODE22,
                ]) {
                    const result = spawnSync(
                        runtime,
                        [
                            `--input-type=${
                                mode === "esm" ? "module" : "commonjs"
                            }`,
                            "-e",
                            source,
                        ],
                        {
                            input: JSON.stringify(credential),
                            stdio: ["pipe", "ignore", "ignore"],
                            timeout: 10000,
                        }
                    );
                    assert.equal(result.status, 0);
                }
            });
    }
}
