/*
 * Copyright (c) Microsoft Corporation. All rights reserved.
 * Licensed under the MIT License.
 */

import crypto from "crypto";
import { execFileSync } from "child_process";
import jwt from "jsonwebtoken";
import { ClientAssertion } from "../../src/client/ClientAssertion.js";
import { CryptoProvider } from "../../src/crypto/CryptoProvider.js";
import { TEST_CONSTANTS } from "../utils/TestConstants.js";

describe("Client assertion signing with the installed JWT dependency", () => {
    const cryptoProvider = new CryptoProvider();
    const issuer = "client_id";
    const audience =
        "https://login.microsoftonline.com/tenant/oauth2/v2.0/token";
    const { privateKey, publicKey } = crypto.generateKeyPairSync("rsa", {
        modulusLength: 2048,
        privateKeyEncoding: { type: "pkcs8", format: "pem" },
        publicKeyEncoding: { type: "spki", format: "pem" },
    });

    beforeEach(() => {
        jest.useFakeTimers().setSystemTime(1700000000000);
    });

    afterEach(() => {
        jest.useRealTimers();
    });

    test.each([
        "require(process.argv[1])",
        "import(require('url').pathToFileURL(process.argv[1]).href)",
    ])(
        "loads the JWT dependency without SlowBuffer using %s",
        (loadDependency) => {
            expect(() =>
                execFileSync(process.execPath, [
                    "-e",
                    `require('buffer').SlowBuffer = undefined; ${loadDependency};`,
                    require.resolve("jsonwebtoken"),
                ])
            ).not.toThrow();
        }
    );

    test.each([
        {
            algorithm: "RS256" as const,
            thumbprintHeader: "x5t",
            thumbprint: TEST_CONSTANTS.THUMBPRINT,
            createAssertion: ClientAssertion.fromCertificate,
            padding: crypto.constants.RSA_PKCS1_PADDING,
        },
        {
            algorithm: "PS256" as const,
            thumbprintHeader: "x5t#S256",
            thumbprint: TEST_CONSTANTS.THUMBPRINT256,
            createAssertion:
                ClientAssertion.fromCertificateWithSha256Thumbprint,
            padding: crypto.constants.RSA_PKCS1_PSS_PADDING,
        },
    ])(
        "signs and verifies $algorithm assertions without mocking jsonwebtoken",
        ({
            algorithm,
            thumbprintHeader,
            thumbprint,
            createAssertion,
            padding,
        }) => {
            const assertion = createAssertion.call(
                ClientAssertion,
                thumbprint,
                privateKey,
                TEST_CONSTANTS.PUBLIC_CERTIFICATE
            );
            const token = assertion.getJwt(cryptoProvider, issuer, audience);
            const [header, payload, signature] = token.split(".");
            const claims = JSON.parse(
                Buffer.from(payload, "base64url").toString("utf8")
            );

            expect(
                JSON.parse(Buffer.from(header, "base64url").toString("utf8"))
            ).toEqual({
                alg: algorithm,
                typ: "JWT",
                [thumbprintHeader]: Buffer.from(thumbprint, "hex").toString(
                    "base64url"
                ),
                x5c: TEST_CONSTANTS.X5C_FROM_PUBLIC_CERTIFICATE,
            });
            expect(claims).toEqual({
                aud: audience,
                iss: issuer,
                sub: issuer,
                nbf: 1700000000,
                iat: 1700000000,
                exp: 1700000600,
                jti: expect.any(String),
            });
            expect(claims.jti).toMatch(
                /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
            );
            expect(
                crypto.verify(
                    "sha256",
                    Buffer.from(`${header}.${payload}`),
                    {
                        key: publicKey,
                        padding,
                        saltLength: crypto.constants.RSA_PSS_SALTLEN_DIGEST,
                    },
                    Buffer.from(signature, "base64url")
                )
            ).toBe(true);
            expect(
                jwt.verify(token, publicKey, {
                    algorithms: [algorithm],
                    issuer,
                    audience,
                })
            ).toEqual(claims);
            expect(assertion.getJwt(cryptoProvider, issuer, audience)).toBe(
                token
            );
        }
    );
});
