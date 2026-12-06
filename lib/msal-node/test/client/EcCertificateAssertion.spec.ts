/*
 * Copyright (c) Microsoft Corporation. All rights reserved.
 * Licensed under the MIT License.
 */

import {
    createHash,
    createPrivateKey,
    createPublicKey,
    X509Certificate,
} from "node:crypto";
import jwt from "jsonwebtoken";
import { ClientAssertion } from "../../src/client/ClientAssertion.js";
import { ConfidentialClientApplication } from "../../src/client/ConfidentialClientApplication.js";
import { CryptoProvider } from "../../src/crypto/CryptoProvider.js";
import { HttpClient } from "../../src/network/HttpClient.js";
import { mockNetworkClient } from "../utils/MockNetworkClient.js";
import { DEFAULT_OPENID_CONFIG_RESPONSE } from "../utils/TestConstants.js";
import { CONFIDENTIAL_CLIENT_AUTHENTICATION_RESULT } from "../test_kit/StringConstants.js";
import { fixture } from "./EcCertificateFixtures.js";

const digest = (certificate: string): string =>
    createHash("sha256")
        .update(new X509Certificate(certificate).raw)
        .digest("hex");
const provider = new CryptoProvider();

describe("EC certificate assertions", () => {
    test.each([
        ["p256", "ES256", 64],
        ["p384", "ES384", 96],
        ["p521", "ES512", 132],
    ])("%s produces a verifiable JOSE assertion", (curve, algorithm, size) => {
        const key = fixture(`${curve}.key`);
        const certificate = fixture(`${curve}.pem`);
        const thumbprint = digest(certificate);
        const assertion = ClientAssertion.fromCertificateWithSha256Thumbprint(
            thumbprint,
            key,
            certificate
        );
        const token = assertion.getJwt(
            provider,
            "app-id",
            "https://login.example/token"
        );
        const decoded = jwt.decode(token, { complete: true });
        expect(decoded?.header).toMatchObject({
            alg: algorithm,
            "x5t#S256": Buffer.from(thumbprint, "hex").toString("base64url"),
            x5c: ClientAssertion.parseCertificate(certificate),
        });

        expect(Buffer.from(token.split(".")[2], "base64url")).toHaveLength(
            size
        );
        expect(
            jwt.verify(token, createPublicKey(key), {
                algorithms: [algorithm as jwt.Algorithm],
                clockTolerance: 2,
                audience: "https://login.example/token",
                issuer: "app-id",
                subject: "app-id",
            })
        ).toBeTruthy();
        expect(
            assertion.getJwt(provider, "app-id", "https://login.example/token")
        ).toBe(token);
        expect(assertion.getJwt(provider, "app-id", "other")).not.toBe(token);
        const legacyDigest = ClientAssertion.fromCertificate(
            "ignored",
            key,
            certificate
        );
        expect(
            jwt.decode(legacyDigest.getJwt(provider, "app-id", "other"), {
                complete: true,
            })?.header
        ).toMatchObject({
            alg: algorithm,
            "x5t#S256": Buffer.from(thumbprint, "hex").toString("base64url"),
        });
    });

    test.each(["pkcs8", "sec1"] as const)(
        "signs with a %s private key starting with a UTF-8 BOM",
        (type) => {
            const key = createPrivateKey(fixture("p256.key"));
            const pem = "\uFEFF" + key.export({ format: "pem", type });
            const token = ClientAssertion.fromCertificateWithSha256Thumbprint(
                digest(fixture("p256.pem")),
                pem
            ).getJwt(provider, "app-id", "audience");
            expect(
                jwt.verify(token, createPublicKey(key), {
                    algorithms: ["ES256"],
                    clockTolerance: 1,
                })
            ).toBeTruthy();
        }
    );

    test("matches a compressed point in a named P-256 certificate", () => {
        const certificate = fixture("p256-compressed.pem");
        const token = ClientAssertion.fromCertificateWithSha256Thumbprint(
            digest(certificate),
            fixture("p256.key"),
            certificate
        ).getJwt(provider, "app-id", "audience");
        expect(
            jwt.verify(token, new X509Certificate(certificate).publicKey, {
                algorithms: ["ES256"],
                clockTolerance: 1,
            })
        ).toBeTruthy();
    });

    test.each(["pkcs8", "sec1"] as const)(
        "ignores repeated inline markers in the %s PEM preamble",
        (type) => {
            const label = type === "pkcs8" ? "PRIVATE KEY" : "EC PRIVATE KEY";
            const preamble = `Comment: ${`-----BEGIN ${label}----- `.repeat(
                4
            )}\n`;
            const keyPem = (name: string) =>
                preamble +
                createPrivateKey(fixture(name)).export({ format: "pem", type });
            const thumbprint = digest(fixture("p256.pem"));
            const token = ClientAssertion.fromCertificateWithSha256Thumbprint(
                thumbprint,
                keyPem("p256.key")
            ).getJwt(provider, "app-id", "audience");
            expect(
                jwt.verify(token, createPublicKey(fixture("p256.key")), {
                    algorithms: ["ES256"],
                    clockTolerance: 1,
                })
            ).toBeTruthy();
            expect(() =>
                ClientAssertion.fromCertificateWithSha256Thumbprint(
                    thumbprint,
                    keyPem("explicit.key")
                )
            ).toThrow("named curve parameters");
        }
    );

    const live = {
        clientId: process.env.MSAL_EC_TEST_CLIENT_ID,
        tenantId: process.env.MSAL_EC_TEST_TENANT_ID,
        privateKey: process.env.MSAL_EC_TEST_PRIVATE_KEY,
        thumbprintSha256: process.env.MSAL_EC_TEST_THUMBPRINT_SHA256,
    };

    (Object.values(live).every((value) => !value) ? test.skip : test)(
        "registered P-256 certificate obtains and caches a live token",
        async () => {
            if (Object.values(live).some((value) => !value)) {
                throw new Error(
                    "Set all four MSAL_EC_TEST_* variables for the live test"
                );
            }
            const transport = new HttpClient();
            const originalPost = transport.sendPostRequestAsync.bind(transport);
            let posts = 0;
            let assertion = "";
            transport.sendPostRequestAsync = (url, options) => {
                posts++;
                assertion =
                    new URLSearchParams(options?.body || "").get(
                        "client_assertion"
                    ) || "";
                return originalPost(url, options);
            };
            const client = new ConfidentialClientApplication({
                auth: {
                    clientId: live.clientId!,
                    authority: `https://login.microsoftonline.com/${live.tenantId}`,
                    clientCertificate: {
                        privateKey: live.privateKey!,
                        thumbprintSha256: live.thumbprintSha256!,
                    },
                },
                system: { networkClient: transport },
            });
            const request = {
                scopes: ["https://graph.microsoft.com/.default"],
            };
            const first = await client.acquireTokenByClientCredential(request);
            expect(first?.accessToken).toBeTruthy();
            expect(
                jwt.decode(assertion, { complete: true })?.header
            ).toMatchObject({
                alg: "ES256",
                "x5t#S256": Buffer.from(live.thumbprintSha256!, "hex").toString(
                    "base64url"
                ),
            });
            expect(
                jwt.verify(assertion, createPublicKey(live.privateKey!), {
                    algorithms: ["ES256"],
                    clockTolerance: 2,
                })
            ).toBeTruthy();
            const second = await client.acquireTokenByClientCredential(request);
            expect(second?.accessToken).toBe(first?.accessToken);
            expect(posts).toBe(1);
        }
    );

    test("SHA-256 thumbprint without x5c signs without including the chain", () => {
        const token = ClientAssertion.fromCertificateWithSha256Thumbprint(
            digest(fixture("p256.pem")),
            fixture("p256.key")
        ).getJwt(provider, "app-id", "audience");
        const header = jwt.decode(token, { complete: true })?.header;
        expect(header?.alg).toBe("ES256");
        expect(header).not.toHaveProperty("x5c");
    });

    test("renews assertions when the ten-minute lifetime expires", () => {
        jest.useFakeTimers().setSystemTime(new Date("2026-01-01T00:00:00Z"));
        try {
            const assertion =
                ClientAssertion.fromCertificateWithSha256Thumbprint(
                    digest(fixture("p256.pem")),
                    fixture("p256.key")
                );
            const first = assertion.getJwt(provider, "app-id", "audience");
            jest.setSystemTime(new Date("2026-01-01T00:10:01Z"));
            const renewed = assertion.getJwt(provider, "app-id", "audience");
            expect(renewed).not.toBe(first);
            expect(jwt.decode(renewed, { complete: true })?.header.alg).toBe(
                "ES256"
            );
        } finally {
            jest.useRealTimers();
        }
    });

    test("selects the leaf curve rather than the RSA issuer algorithm", () => {
        const chain = fixture("rsa-issued-ec.pem") + fixture("rsa-issuer.pem");
        const token = ClientAssertion.fromCertificate(
            "legacy-sha1",
            fixture("p256.key"),
            chain
        ).getJwt(provider, "app-id", "audience");
        expect(jwt.decode(token, { complete: true })?.header).toMatchObject({
            alg: "ES256",
            x5c: ClientAssertion.parseCertificate(chain),
            "x5t#S256": Buffer.from(
                digest(fixture("rsa-issued-ec.pem")),
                "hex"
            ).toString("base64url"),
        });
    });

    test("preserves RSA PS256 with an EC issuer", () => {
        const chain = fixture("ec-issued-rsa.pem") + fixture("p256.pem");
        const token = ClientAssertion.fromCertificateWithSha256Thumbprint(
            digest(fixture("ec-issued-rsa.pem")),
            fixture("rsa-leaf.key"),
            chain
        ).getJwt(provider, "app-id", "audience");
        expect(jwt.decode(token, { complete: true })?.header.alg).toBe("PS256");
        expect(
            jwt.verify(token, createPublicKey(fixture("rsa-leaf.key")), {
                algorithms: ["PS256"],
                clockTolerance: 2,
            })
        ).toBeTruthy();
    });

    test.each(["key-encipherment", "content-commitment"])(
        "accepts EC leaf with %s-only KeyUsage",
        (usage) => {
            const certificate = fixture(`${usage}.pem`);
            const token = ClientAssertion.fromCertificateWithSha256Thumbprint(
                digest(certificate),
                fixture("p256.key"),
                certificate
            ).getJwt(provider, "app-id", "audience");
            expect(
                jwt.verify(token, createPublicKey(fixture("p256.key")), {
                    algorithms: ["ES256"],
                    clockTolerance: 2,
                })
            ).toBeTruthy();
        }
    );

    test("rejects SHA-1 only, wrong digest, wrong key, unsupported curve and ECDH-only usage", () => {
        expect(() =>
            ClientAssertion.fromCertificate("old", fixture("p256.key"))
        ).toThrow("thumbprintSha256 or x5c");
        expect(() =>
            ClientAssertion.fromCertificateWithSha256Thumbprint(
                "00",
                fixture("p256.key"),
                fixture("p256.pem")
            )
        ).toThrow("SHA-256 thumbprint");
        expect(
            () =>
                new ConfidentialClientApplication({
                    auth: {
                        clientId: "app-id",
                        clientCertificate: {
                            privateKey: fixture("p256.key"),
                            x5c: fixture("p256.pem"),
                        },
                    },
                })
        ).toThrow();
        expect(() =>
            ClientAssertion.fromCertificateWithSha256Thumbprint(
                digest(fixture("p256.pem")),
                fixture("ecdh.key"),
                fixture("p256.pem")
            )
        ).toThrow("EC private key does not match");
        expect(() =>
            ClientAssertion.fromCertificateWithSha256Thumbprint(
                digest(fixture("k1.pem")),
                fixture("k1.key"),
                fixture("k1.pem")
            )
        ).toThrow("Unsupported EC private key named curve");
        expect(() =>
            ClientAssertion.fromCertificateWithSha256Thumbprint(
                digest(fixture("k1.pem")),
                fixture("p256.key"),
                fixture("k1.pem")
            )
        ).toThrow("Unsupported EC certificate named curve");
        expect(() =>
            ClientAssertion.fromCertificateWithSha256Thumbprint(
                digest(fixture("p256.pem")),
                fixture("explicit.key")
            )
        ).toThrow("named curve parameters");
        expect(() =>
            ClientAssertion.fromCertificateWithSha256Thumbprint(
                digest(fixture("explicit.pem")),
                fixture("p256.key"),
                fixture("explicit.pem")
            )
        ).toThrow("X.509 certificate OID");
        expect(() =>
            ClientAssertion.fromCertificateWithSha256Thumbprint(
                digest(fixture("ecdh.pem")),
                fixture("ecdh.key"),
                fixture("ecdh.pem")
            )
        ).toThrow("KeyUsage");
    });

    test("unchanged public config submits an ES256 client assertion", async () => {
        let sentAssertion = "";
        const network = mockNetworkClient(
            DEFAULT_OPENID_CONFIG_RESPONSE.body,
            CONFIDENTIAL_CLIENT_AUTHENTICATION_RESULT
        );
        const send = network.sendPostRequestAsync.bind(network);
        network.sendPostRequestAsync = async (url, options) => {
            sentAssertion =
                new URLSearchParams(options?.body || "").get(
                    "client_assertion"
                ) || "";
            return send(url, options);
        };
        const client = new ConfidentialClientApplication({
            auth: {
                clientId: "app-id",
                authority: "https://login.microsoftonline.com/tenant-id",
                clientCertificate: {
                    privateKey: fixture("p256.key"),
                    thumbprint: "legacy-sha1",
                    thumbprintSha256: digest(fixture("p256.pem")),
                    x5c: fixture("p256.pem"),
                },
            },
            system: { networkClient: network },
        });
        await client.acquireTokenByClientCredential({
            scopes: ["https://graph.microsoft.com/.default"],
        });
        expect(sentAssertion).toBeTruthy();
        expect(
            jwt.decode(sentAssertion, { complete: true })?.header
        ).toMatchObject({
            alg: "ES256",
            "x5t#S256": Buffer.from(
                digest(fixture("p256.pem")),
                "hex"
            ).toString("base64url"),
            x5c: ClientAssertion.parseCertificate(fixture("p256.pem")),
        });
        expect(
            () =>
                new ConfidentialClientApplication({
                    auth: {
                        clientId: "app-id",
                        clientCertificate: {
                            privateKey: fixture("p256.key"),
                            thumbprint: "legacy-sha1",
                            thumbprintSha256: "bad",
                            x5c: fixture("p256.pem"),
                        },
                    },
                })
        ).toThrow("SHA-256 thumbprint");
    });
});
