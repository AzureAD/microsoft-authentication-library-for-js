// Copyright (c) Microsoft Corporation. Licensed under the MIT License.
import assert from "node:assert/strict";
import { generateKeyPairSync, verify, X509Certificate } from "node:crypto";
import { spawnSync } from "node:child_process";
import { readFileSync, renameSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fixture, rsaIssuedCertificate } from "./EcCertificateFixtures.ts";

const require = createRequire(import.meta.url);
const vectors = { issuer: fixture("rsa-issuer.pem") };
for (const algorithm of ["ML-DSA-44", "ML-DSA-65", "ML-DSA-87"]) {
    const generate = () =>
        generateKeyPairSync(algorithm.toLowerCase()).privateKey.export({
            format: "pem",
            type: "pkcs8",
        });
    const key = generate();
    const invalid = Buffer.from(
        key.split("\n").slice(1, -2).join(""),
        "base64"
    );
    invalid[invalid.length - 34] = 0x81;
    vectors[algorithm] = {
        key,
        other: generate(),
        pem: rsaIssuedCertificate(key),
        badUsage: rsaIssuedCertificate(key, Buffer.from([8])),
        malformed: `-----BEGIN PRIVATE KEY-----\n${invalid.toString(
            "base64"
        )}\n-----END PRIVATE KEY-----`,
    };
}
const gapRuntimes = [
    ["20.19.5", process.env.MSAL_BASELINE_NODE],
    ["22.23.5", process.env.MSAL_NODE22],
];
for (const [algorithm, vector] of Object.entries(vectors)) {
    if (algorithm === "issuer") continue;
    const floor = spawnSync(
        process.env.MSAL_FLOOR_NODE,
        [
            "-e",
            `
        if (process.version !== 'v20.0.0') process.exit(1);
        const {ClientAssertion} = require('@azure/msal-node');
        const key = require('node:fs').readFileSync(0,'utf8');
        const signer = ClientAssertion.fromCertificateWithSha256Thumbprint('ab'.repeat(32), key);
        process.stdout.write(signer.getJwt({createNewGuid:require('node:crypto').randomUUID},'test','test'));
    `,
        ],
        { input: vector.key, encoding: "utf8" }
    );
    assert.equal(floor.status, 0, "Node 20.0.0 assertion signing failed");
    const [header, payload, signature] = floor.stdout.split(".");
    assert.equal(JSON.parse(Buffer.from(header, "base64url")).alg, algorithm);
    assert.ok(
        verify(
            null,
            Buffer.from(`${header}.${payload}`),
            new X509Certificate(vector.pem).publicKey,
            Buffer.from(signature, "base64url")
        )
    );
}
console.log("Minimum Node 20.0.0: 3 signatures verified");
for (const [version, runtime] of gapRuntimes) {
    console.log(`Packed companion on Node ${version}`);
    const test = spawnSync(
        runtime,
        ["--test-reporter=tap", "packed-mldsa.mjs"],
        {
            env: { ...process.env, MSAL_TEST_COMPANION: version },
            input: JSON.stringify(vectors),
            stdio: ["pipe", "inherit", "inherit"],
            timeout: 240000,
        }
    );
    assert.equal(
        test.status,
        0,
        `Packed Node ${version} companion suite failed`
    );
    // Change OpenSSL policy only in a dedicated child, never in the test driver or host.
    const fips = spawnSync(
        runtime,
        ["--test-reporter=tap", "packed-mldsa.mjs"],
        {
            env: {
                ...process.env,
                MSAL_TEST_COMPANION: version,
                MSAL_TEST_FIPS_ONLY: "1",
            },
            input: JSON.stringify(vectors),
            stdio: ["pipe", "inherit", "inherit"],
            timeout: 240000,
        }
    );
    assert.equal(
        fips.status,
        0,
        `Packed Node ${version} FIPS policy transitions failed`
    );
}

// Each probe uses a fresh process: neither require.cache nor a loaded DLL can mask damage.
const dir = dirname(require.resolve("@azure/msal-node-symcrypt"));
const assets = join(dir, "prebuild", `${process.platform}-x64`);
const library =
    process.platform === "win32" ? "symcrypt.dll" : "libsymcrypt.so.103.13.0";
for (const file of [library, "signer.node"]) {
    const path = join(assets, file);
    for (const damage of ["missing", "corrupt"]) {
        renameSync(path, path + ".original");
        try {
            if (damage === "corrupt") {
                const bytes = readFileSync(path + ".original");
                bytes[bytes.length - 1] ^= 1;
                writeFileSync(path, bytes);
            }
            for (const format of ["module", "commonjs"]) {
                const source = `
                    const load = ${
                        format === "module"
                            ? "await import('@azure/msal-node')"
                            : "require('@azure/msal-node')"
                    };
                    const fs = ${
                        format === "module"
                            ? "await import('node:fs')"
                            : "require('node:fs')"
                    };
                    const key = fs.readFileSync(0,'utf8');
                    let posts = 0;
                    try {
                        new load.ConfidentialClientApplication({
                            auth: {clientId:'test', clientCertificate:{privateKey:key, thumbprintSha256:'ab'.repeat(32)}},
                            system: {networkClient:{sendPostRequestAsync(){posts++; throw Error('unexpected POST')}}}
                        });
                    } catch (e) {
                        if (!posts && /incompatible SymCrypt companion/.test(e.message) &&
                            ${
                                damage === "missing"
                                    ? "e.cause?.code === 'ENOENT'"
                                    : "/digest mismatch/.test(e.cause?.message)"
                            }) process.exit(0);
                        throw e;
                    }
                    process.exit(1);`;
                for (const [version, runtime] of gapRuntimes) {
                    const child = spawnSync(
                        runtime,
                        [`--input-type=${format}`, "-e", source],
                        {
                            input: vectors["ML-DSA-44"].key,
                            stdio: ["pipe", "inherit", "inherit"],
                            timeout: 10000,
                        }
                    );
                    assert.equal(
                        child.status,
                        0,
                        `${version} ${file} ${damage} ${format}`
                    );
                }
            }
            if (file === library && damage === "corrupt") {
                const native = spawnSync(
                    process.execPath,
                    ["--test", "--test-reporter=tap", "packed-mldsa.mjs"],
                    {
                        env: {
                            ...process.env,
                            MSAL_TEST_BROKEN_COMPANION: "1",
                        },
                        stdio: "inherit",
                        timeout: 240000,
                    }
                );
                assert.equal(
                    native.status,
                    0,
                    "Native runtime must ignore the installed damaged companion"
                );
            }
        } finally {
            renameSync(path + ".original", path);
        }
    }
}
console.log(
    "Asset failures: 16/16 before transport (Node 20/22; ESM/CJS; missing/corrupt addon and library)"
);
