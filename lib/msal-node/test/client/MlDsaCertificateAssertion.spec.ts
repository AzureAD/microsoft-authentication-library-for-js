/*
 * Copyright (c) Microsoft Corporation. All rights reserved.
 * Licensed under the MIT License.
 */

import crypto, {
    createHash,
    generateKeyPairSync,
    KeyObject,
    verify,
    X509Certificate,
} from "node:crypto";
import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { ClientAssertion } from "../../src/client/ClientAssertion.js";
import { ConfidentialClientApplication } from "../../src/client/ConfidentialClientApplication.js";
import { CryptoProvider } from "../../src/crypto/CryptoProvider.js";
import { needsCompanion } from "../../src/crypto/MlDsaCompanion.js";
import { fixture, rsaIssuedCertificate } from "./EcCertificateFixtures.js";
import { mockNetworkClient } from "../utils/MockNetworkClient.js";
import { DEFAULT_OPENID_CONFIG_RESPONSE } from "../utils/TestConstants.js";
import { CONFIDENTIAL_CLIENT_AUTHENTICATION_RESULT } from "../test_kit/StringConstants.js";

// Keep compilation against the SDK's supported Node 20 types.
const generate = generateKeyPairSync as (type: string) => {
    privateKey: KeyObject;
};
function privatePem(type: string): string {
    return generate(type)
        .privateKey.export({ type: "pkcs8", format: "pem" })
        .toString();
}

const required = process.env.MSAL_REQUIRE_MLDSA === "1";
function capable(): boolean {
    try {
        generate("ml-dsa-44");
        return true;
    } catch {
        return false;
    }
}
const describeNative = required || capable() ? describe : describe.skip;

(/^(20|22)\./.test(process.versions.node) ? test : test.skip)(
    "does not route provider errors or FIPS mode to the companion",
    () => {
        const denied = Object.assign(new Error("provider policy"), {
            code: "ERR_OSSL_EVP_UNSUPPORTED",
        });
        const generate = jest
            .spyOn(crypto, "generateKeyPairSync")
            .mockImplementation(() => {
                throw denied;
            });
        const fips = jest.spyOn(crypto, "getFips").mockReturnValue(0);
        try {
            expect(() => needsCompanion("ML-DSA-44")).toThrow(denied);
            const invalidOption = Object.assign(
                new TypeError("Invalid provider option"),
                { code: "ERR_INVALID_ARG_VALUE" }
            );
            generate.mockImplementationOnce(() => {
                throw invalidOption;
            });
            expect(() => needsCompanion("ML-DSA-44")).toThrow(invalidOption);
            fips.mockReturnValue(1);
            expect(needsCompanion("ML-DSA-44")).toBe(false);
            expect(generate).toHaveBeenCalledTimes(2);
        } finally {
            generate.mockRestore();
            fips.mockRestore();
        }
    }
);

test("reports the native key import failure for an unimportable ML-DSA PKCS#8", () => {
    // Valid ML-DSA-44 AlgorithmIdentifier, but missing private material.
    const der = Buffer.from("3012020100300b06096086480165030403110400", "hex");
    const pem = `-----BEGIN PRIVATE KEY-----\n${der.toString(
        "base64"
    )}\n-----END PRIVATE KEY-----`;
    expect(() =>
        ClientAssertion.fromCertificateWithSha256Thumbprint(
            "00".repeat(32),
            pem
        )
    ).toThrow("Cannot load ML-DSA private key");
});

describeNative("native ML-DSA assertions", () => {
    const issuer = "app-id";
    const provider = new CryptoProvider();
    test.each([
        ["ML-DSA-44", 2420],
        ["ML-DSA-65", 3309],
        ["ML-DSA-87", 4627],
    ] as const)(
        "%s signs the assertion submitted by ordinary token acquisition",
        async (algorithm, size) => {
            const key = privatePem(algorithm.toLowerCase());
            const leaf = rsaIssuedCertificate(key);
            const chain = leaf + fixture("rsa-issuer.pem");
            const cert = new X509Certificate(leaf);
            const hash = createHash("sha256").update(cert.raw).digest();
            const network = mockNetworkClient(
                DEFAULT_OPENID_CONFIG_RESPONSE.body,
                CONFIDENTIAL_CLIENT_AUTHENTICATION_RESULT
            );
            const send = network.sendPostRequestAsync.bind(network);
            let posts = 0;
            const submitted: { jti: string; exp: number }[] = [];
            network.sendPostRequestAsync = (url, options) => {
                posts++;
                const body = new URLSearchParams(options?.body);
                expect(body.get("client_assertion_type")).toBe(
                    "urn:ietf:params:oauth:client-assertion-type:jwt-bearer"
                );
                const assertion = body.get("client_assertion")!;
                const [header, payload, encoded] = assertion.split(".");
                const parse = (s: string) =>
                    JSON.parse(Buffer.from(s, "base64url").toString("utf8"));
                expect(parse(header)).toEqual({
                    typ: "JWT",
                    alg: algorithm,
                    "x5t#S256": hash.toString("base64url"),
                    x5c: ClientAssertion.parseCertificate(chain),
                });
                const claims = parse(payload);
                submitted.push({ jti: claims.jti, exp: claims.exp });
                expect(claims).toEqual({
                    aud: url.split("?")[0],
                    iss: issuer,
                    sub: issuer,
                    exp: claims.nbf + 600,
                    nbf: expect.any(Number),
                    iat: expect.any(Number),
                    jti: expect.any(String),
                });
                expect(Math.abs(claims.iat - claims.nbf)).toBeLessThanOrEqual(
                    1
                );
                const input = Buffer.from(`${header}.${payload}`, "ascii");
                const sig = Buffer.from(encoded, "base64url");
                expect(sig.length).toBe(size);
                expect(sig.toString("base64url")).toBe(encoded);
                expect(verify(null, input, cert.publicKey, sig)).toBe(true);
                input[0] ^= 1;
                expect(verify(null, input, cert.publicKey, sig)).toBe(false);
                input[0] ^= 1;
                sig[0] ^= 1;
                expect(verify(null, input, cert.publicKey, sig)).toBe(false);
                if (required || process.env.MSAL_MLDSA_JAVA) {
                    // Independent JDK provider, only ever given generated test data.
                    const result = spawnSync(
                        process.env.MSAL_MLDSA_JAVA || "java",
                        [join(__dirname, "VerifyMlDsa.java"), algorithm],
                        {
                            input: `${cert.raw.toString(
                                "base64"
                            )}\n${assertion}\n`,
                            encoding: "utf8",
                            timeout: 30000,
                        }
                    );
                    expect(result.status).toBe(0);
                }
                return send(url, options);
            };
            const client = new ConfidentialClientApplication({
                auth: {
                    clientId: issuer,
                    authority: "https://login.microsoftonline.com/tenant-id",
                    clientCertificate: {
                        privateKey: key,
                        thumbprint: "legacy-sha1",
                        x5c: chain,
                    },
                },
                system: { networkClient: network },
            });
            const request = {
                scopes: ["https://graph.microsoft.com/.default"],
            };
            const first = await client.acquireTokenByClientCredential(request);
            expect(first?.accessToken).toBeTruthy();
            expect(
                (await client.acquireTokenByClientCredential(request))
                    ?.fromCache
            ).toBe(true);
            expect(posts).toBe(1);
            jest.useFakeTimers();
            try {
                for (const second of [submitted[0].exp - 1, submitted[0].exp]) {
                    jest.setSystemTime(second * 1000);
                    await client.acquireTokenByClientCredential({
                        ...request,
                        skipCache: true,
                    });
                }
                expect(posts).toBe(3);
                expect(submitted[1]).toEqual(submitted[0]);
                expect(submitted[2].jti).not.toBe(submitted[0].jti);
                expect(submitted[2].exp).toBe(submitted[0].exp + 600);
            } finally {
                jest.useRealTimers();
            }
        },
        45000
    );

    describe.each(["ml-dsa-44", "ml-dsa-65", "ml-dsa-87"])(
        "%s leaf KeyUsage",
        (algorithm) => {
            const signing = [
                ["digitalSignature", 0x80],
                ["contentCommitment", 0x40],
                ["keyCertSign", 0x04],
                ["cRLSign", 0x02],
                ["all signing", 0xc6],
            ] as const;
            const prohibited = [
                ["keyEncipherment", 0x20, 0],
                ["dataEncipherment", 0x10, 0],
                ["keyAgreement", 0x08, 0],
                ["encipherOnly", 0x01, 0],
                ["decipherOnly", 0, 0x80],
            ] as const;
            const cases: [string, Buffer | undefined, boolean][] = [
                ["absent", undefined, true],
                ["empty", Buffer.alloc(0), false],
                ...signing.map(([name, bits]): [string, Buffer, boolean] => [
                    name,
                    Buffer.from([bits]),
                    true,
                ]),
            ];
            for (const [name, first, second] of prohibited) {
                for (const allowed of [0, 0xc6]) {
                    cases.push([
                        `${name} ${allowed ? "with signing" : "alone"}`,
                        Buffer.from(
                            second
                                ? [first | allowed, second]
                                : [first | allowed]
                        ),
                        false,
                    ]);
                }
            }
            test.each(cases)("%s", async (_label, usage, accepted) => {
                const key = privatePem(algorithm);
                const leaf = rsaIssuedCertificate(key, usage);
                const network = mockNetworkClient(
                    DEFAULT_OPENID_CONFIG_RESPONSE.body,
                    CONFIDENTIAL_CLIENT_AUTHENTICATION_RESULT
                );
                const post = jest.spyOn(network, "sendPostRequestAsync");
                const acquire = async () =>
                    new ConfidentialClientApplication({
                        auth: {
                            clientId: issuer,
                            authority:
                                "https://login.microsoftonline.com/tenant-id",
                            clientCertificate: {
                                privateKey: key,
                                x5c: leaf,
                                thumbprintSha256: createHash("sha256")
                                    .update(new X509Certificate(leaf).raw)
                                    .digest("hex"),
                            },
                        },
                        system: { networkClient: network },
                    }).acquireTokenByClientCredential({
                        scopes: ["https://graph.microsoft.com/.default"],
                    });
                if (accepted) {
                    await expect(acquire()).resolves.toHaveProperty(
                        "accessToken"
                    );
                    expect(post).toHaveBeenCalledTimes(1);
                } else {
                    await expect(acquire()).rejects.toThrow("KeyUsage");
                    expect(post).not.toHaveBeenCalled();
                }
            });
        }
    );

    test("digest-only route preserves cache identity, expiration and omitted x5c", () => {
        const key = privatePem("ml-dsa-65");
        const cert = new X509Certificate(rsaIssuedCertificate(key));
        const hash = createHash("sha256").update(cert.raw).digest();
        const signer = ClientAssertion.fromCertificateWithSha256Thumbprint(
            hash.toString("hex").toUpperCase(),
            key
        );
        const get = (iss = issuer, aud = "aud") =>
            signer.getJwt(provider, iss, aud);
        jest.useFakeTimers().setSystemTime(new Date("2026-01-01T00:00:00Z"));
        try {
            const token = get();
            expect(get()).toBe(token);
            const [h, p, s] = token.split(".");
            expect(JSON.parse(Buffer.from(h, "base64url").toString())).toEqual({
                typ: "JWT",
                alg: "ML-DSA-65",
                "x5t#S256": hash.toString("base64url"),
            });
            expect(
                verify(
                    null,
                    Buffer.from(`${h}.${p}`),
                    cert.publicKey,
                    Buffer.from(s, "base64url")
                )
            ).toBe(true);
            const failed = jest
                .spyOn(crypto, "sign")
                .mockImplementationOnce(() => {
                    throw new Error("provider denied signing");
                });
            try {
                expect(() => get(issuer, "other")).toThrow(
                    "Native ML-DSA-65 assertion signing failed"
                );
            } finally {
                failed.mockRestore();
            }
            expect(get()).toBe(token);
            const changed = get(issuer, "other");
            expect(changed).not.toBe(token);
            const reissued = get("another", "other");
            expect(reissued).not.toBe(changed);
            jest.advanceTimersByTime(601000);
            expect(get("another", "other")).not.toBe(reissued);
        } finally {
            jest.useRealTimers();
        }
    });

    test("rejects malformed, missing, mismatched and SHA-1-only credentials", () => {
        const key = privatePem("ml-dsa-44");
        const leaf = rsaIssuedCertificate(key);
        const hash = createHash("sha256")
            .update(new X509Certificate(leaf).raw)
            .digest("hex");
        const configure = (
            privateKey: string,
            thumbprintSha256: string,
            x5c?: string
        ) =>
            new ConfidentialClientApplication({
                auth: {
                    clientId: issuer,
                    clientCertificate: { privateKey, thumbprintSha256, x5c },
                },
            });
        expect(() => configure("", hash, leaf)).toThrow();
        expect(() => configure("bad", hash, leaf)).toThrow(
            "the private key must use a supported, unencrypted PKCS#8 PEM encoding"
        );
        expect(() => configure(key, hash, "invalid")).toThrow("Invalid leaf");
        expect(() => configure(key, "00".repeat(32), leaf)).toThrow(
            "SHA-256 thumbprint"
        );
        expect(() => configure(key, "gg".repeat(32))).toThrow("64-digit");
        expect(() => ClientAssertion.fromCertificate("legacy", key)).toThrow(
            "thumbprintSha256 or x5c"
        );
        for (const other of [
            privatePem("ml-dsa-44"),
            privatePem("ml-dsa-87"),
            fixture("rsa-issuer.key"),
        ]) {
            expect(() => configure(other, hash, leaf)).toThrow(
                "does not match"
            );
        }
        expect(() => configure(key, hash, fixture("rsa-issuer.pem"))).toThrow(
            "does not match"
        );
        expect(() => configure(key, hash, leaf)).not.toThrow();
    });
});
