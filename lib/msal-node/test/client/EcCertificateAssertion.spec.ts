/*
 * Copyright (c) Microsoft Corporation. All rights reserved.
 * Licensed under the MIT License.
 */

import {
    createHash,
    createPrivateKey,
    createPublicKey,
    verify,
    X509Certificate,
} from "node:crypto";
import jwt from "jsonwebtoken";
import { ClientAssertion } from "../../src/client/ClientAssertion.js";
import { ConfidentialClientApplication } from "../../src/client/ConfidentialClientApplication.js";
import { CryptoProvider } from "../../src/crypto/CryptoProvider.js";
import { HttpClient } from "../../src/network/HttpClient.js";
import { mockNetworkClient } from "../utils/MockNetworkClient.js";
import { DEFAULT_OPENID_CONFIG_RESPONSE } from "../utils/TestConstants.js";
import {
    AUTHENTICATION_RESULT,
    CONFIDENTIAL_CLIENT_AUTHENTICATION_RESULT,
} from "../test_kit/StringConstants.js";
import { Configuration } from "../../src/config/Configuration.js";
import { fixture } from "./EcCertificateFixtures.js";

const digest = (certificate: string): string =>
    createHash("sha256")
        .update(new X509Certificate(certificate).raw)
        .digest("hex");
const provider = new CryptoProvider();
const authority = "https://login.microsoftonline.com/tenant-id";
const scopes = ["https://graph.microsoft.com/.default"];

/** Runs the public application against a recording, entirely local transport. */
function mockApplication(
    credential: Partial<Configuration["auth"]>,
    response = CONFIDENTIAL_CLIENT_AUTHENTICATION_RESULT
) {
    const network = mockNetworkClient(DEFAULT_OPENID_CONFIG_RESPONSE, response);
    const post = jest.spyOn(network, "sendPostRequestAsync");
    const client = new ConfidentialClientApplication({
        auth: { clientId: "app-id", authority, ...credential },
        system: { networkClient: network },
    });
    return { client, post };
}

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
            jest.setSystemTime(new Date("2026-01-01T00:10:00Z"));
            const sign = jest.spyOn(jwt, "sign").mockImplementationOnce(() => {
                throw new Error("signing failed");
            });
            expect(() =>
                assertion.getJwt(provider, "app-id", "audience")
            ).toThrow("signing failed");
            const renewed = assertion.getJwt(provider, "app-id", "audience");
            expect(renewed).not.toBe(first);
            expect(sign).toHaveBeenCalledTimes(2);
            expect(jwt.decode(renewed, { complete: true })?.header.alg).toBe(
                "ES256"
            );
        } finally {
            jest.restoreAllMocks();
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

    test("retries a failed audience switch without reusing the old signed assertion", async () => {
        const pem = fixture("p256.pem");
        const { client, post } = mockApplication({
            clientCertificate: {
                privateKey: fixture("p256.key"),
                thumbprintSha256: digest(pem),
            },
        });
        const request = { scopes, skipCache: true };
        const other = {
            ...request,
            authority: "https://login.microsoftonline.com/other-tenant",
        };
        const sent = (index: number) =>
            new URLSearchParams(post.mock.calls[index][1]?.body).get(
                "client_assertion"
            )!;
        await client.acquireTokenByClientCredential(request);
        const first = sent(0);
        const sign = jest.spyOn(jwt, "sign").mockImplementationOnce(() => {
            throw new Error("signing failed");
        });
        try {
            await expect(
                client.acquireTokenByClientCredential(other)
            ).rejects.toThrow("signing failed");
            expect(post).toHaveBeenCalledTimes(1);
            await client.acquireTokenByClientCredential(request);
            expect(sent(1)).toBe(first);
            expect(sign).toHaveBeenCalledTimes(1);
            await client.acquireTokenByClientCredential(other);
            const second = sent(2);
            expect(second).not.toBe(first);
            const endpoint = `${other.authority}/oauth2/v2.0/token`;
            expect(post.mock.calls[2][0].split("?")[0]).toBe(endpoint);
            expect(
                jwt.verify(second, new X509Certificate(pem).publicKey, {
                    algorithms: ["ES256"],
                    audience: endpoint,
                    clockTolerance: 1,
                })
            ).toMatchObject({ aud: endpoint });
            expect(sign).toHaveBeenCalledTimes(2);
        } finally {
            sign.mockRestore();
        }
    });

    describe.each([
        ["p256", "ES256", "sha256", 64],
        ["p384", "ES384", "sha384", 96],
        ["p521", "ES512", "sha512", 132],
    ] as const)("%s public clientCertificate", (curve, alg, hash, width) => {
        test.each([
            "client_credentials",
            "urn:ietf:params:oauth:grant-type:jwt-bearer",
            "authorization_code",
            "refresh_token",
        ])("signs the assertion sent for %s", async (grant) => {
            const pem = fixture(`${curve}.pem`);
            const x5c = curve === "p256" ? pem : undefined;
            const thumbprint = digest(pem);
            const response =
                grant === "client_credentials"
                    ? CONFIDENTIAL_CLIENT_AUTHENTICATION_RESULT
                    : AUTHENTICATION_RESULT;
            const { client, post } = mockApplication(
                {
                    clientCertificate: {
                        privateKey: fixture(`${curve}.key`),
                        thumbprint: "ignored-when-sha256-is-present",
                        thumbprintSha256: thumbprint,
                        x5c,
                    },
                },
                response
            );
            let result;
            switch (grant) {
                case "client_credentials":
                    result = await client.acquireTokenByClientCredential({
                        scopes,
                    });
                    expect(
                        (
                            await client.acquireTokenByClientCredential({
                                scopes,
                            })
                        )?.fromCache
                    ).toBe(true);
                    break;
                case "authorization_code":
                    result = await client.acquireTokenByCode({
                        scopes,
                        code: "one-time-code",
                        nonce: "123523",
                        redirectUri: "https://app.example/callback",
                    });
                    break;
                case "refresh_token":
                    result = await client.acquireTokenByRefreshToken({
                        scopes,
                        refreshToken: "user-refresh-token",
                    });
                    break;
                default:
                    result = await client.acquireTokenOnBehalfOf({
                        scopes,
                        oboAssertion: "user-assertion",
                    });
            }
            expect(result?.accessToken).toBe(response.body.access_token);
            expect(post).toHaveBeenCalledTimes(1);
            const [url, options] = post.mock.calls[0];
            const body = new URLSearchParams(options?.body);
            expect(body.get("grant_type")).toBe(grant);
            if (grant === "authorization_code")
                expect(body.get("code")).toBe("one-time-code");
            if (grant === "refresh_token")
                expect(body.get("refresh_token")).toBe("user-refresh-token");
            if (grant.endsWith("jwt-bearer")) {
                expect(body.get("assertion")).toBe("user-assertion");
                expect(body.get("requested_token_use")).toBe("on_behalf_of");
            }
            expect(body.get("client_assertion_type")).toBe(
                "urn:ietf:params:oauth:client-assertion-type:jwt-bearer"
            );
            const assertion = body.get("client_assertion")!;
            const [header, payload, signature] = assertion.split(".");
            const publicKey = new X509Certificate(pem).publicKey;
            const claims = jwt.verify(assertion, publicKey, {
                algorithms: [alg],
                clockTolerance: 1,
            }) as jwt.JwtPayload;
            expect(jwt.decode(assertion, { complete: true })?.header).toEqual({
                typ: "JWT",
                alg,
                "x5t#S256": Buffer.from(thumbprint, "hex").toString(
                    "base64url"
                ),
                ...(x5c && {
                    x5c: [new X509Certificate(pem).raw.toString("base64")],
                }),
            });
            const endpoint = `${authority}/oauth2/v2.0/token`;
            expect(url.split("?")[0]).toBe(endpoint);
            expect(claims).toMatchObject({
                aud: endpoint,
                iss: "app-id",
                sub: "app-id",
                iat: expect.any(Number),
                nbf: expect.any(Number),
                jti: expect.stringMatching(/^[0-9a-f-]{36}$/i),
            });
            expect(claims.exp).toBe(claims.nbf! + 600);
            const bytes = Buffer.from(signature, "base64url");
            expect(bytes).toHaveLength(width);
            expect(
                verify(
                    hash,
                    Buffer.from(`${header}.${payload}`),
                    { key: publicKey, dsaEncoding: "ieee-p1363" },
                    bytes
                )
            ).toBe(true);
        });
    });

    test.each(["PS256", "RS256"] as const)(
        "public RSA credential retains %s signing",
        async (alg) => {
            const pem = fixture("ec-issued-rsa.pem");
            const cert = new X509Certificate(pem);
            const sha256 = alg === "PS256";
            const thumb = createHash(sha256 ? "sha256" : "sha1")
                .update(cert.raw)
                .digest();
            const { client, post } = mockApplication({
                clientCertificate: {
                    privateKey: fixture("rsa-leaf.key"),
                    [sha256 ? "thumbprintSha256" : "thumbprint"]:
                        thumb.toString("hex"),
                },
            });
            await client.acquireTokenByClientCredential({ scopes });
            const token = new URLSearchParams(post.mock.calls[0][1]?.body).get(
                "client_assertion"
            )!;
            expect(jwt.decode(token, { complete: true })?.header).toEqual({
                typ: "JWT",
                alg,
                [sha256 ? "x5t#S256" : "x5t"]: thumb.toString("base64url"),
            });
            expect(
                jwt.verify(token, cert.publicKey, {
                    algorithms: [alg],
                    clockTolerance: 1,
                })
            ).toMatchObject({ sub: "app-id" });
        }
    );

    test("forwards the caller's custom assertion unchanged", async () => {
        const { client, post } = mockApplication({
            clientAssertion: "external.signed.assertion",
        });
        await client.acquireTokenByClientCredential({ scopes });
        expect(
            new URLSearchParams(post.mock.calls[0][1]?.body).get(
                "client_assertion"
            )
        ).toBe("external.signed.assertion");
    });

    test.each([
        ["a".repeat(63), undefined, "64 hexadecimal digits"],
        ["g".repeat(64), undefined, "64 hexadecimal digits"],
        [
            "a".repeat(64),
            "not a PEM certificate",
            "Invalid leaf X.509 certificate",
        ],
    ])(
        "rejects malformed EC credential inputs",
        (thumbprintSha256, x5c, error) => {
            expect(() =>
                mockApplication({
                    clientCertificate: {
                        privateKey: fixture("p256.key"),
                        thumbprintSha256,
                        x5c,
                    },
                })
            ).toThrow(error);
        }
    );

    test("checks SHA-256 against the leaf when both thumbprints are supplied", () => {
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
