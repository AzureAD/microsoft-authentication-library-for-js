/*
 * Copyright (c) Microsoft Corporation. All rights reserved.
 * Licensed under the MIT License.
 */

import {
    createPrivateKey,
    createPublicKey,
    ECDH,
    generateKeyPairSync,
    sign,
    X509Certificate,
} from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";

function der(tag: number, content: Buffer): Buffer {
    const length = content.length;
    const encodedLength =
        length < 128
            ? Buffer.from([length])
            : length < 256
            ? Buffer.from([0x81, length])
            : Buffer.from([0x82, length >> 8, length & 0xff]);
    return Buffer.concat([Buffer.from([tag]), encodedLength, content]);
}

function sequence(...parts: Buffer[]): Buffer {
    return der(0x30, Buffer.concat(parts));
}

function oid(hex: string): Buffer {
    return der(0x06, Buffer.from(hex, "hex"));
}

function name(cn: string): Buffer {
    return sequence(
        der(0x31, sequence(oid("550403"), der(0x0c, Buffer.from(cn, "utf8"))))
    );
}

function pem(type: string, data: Buffer): string {
    const lines = data.toString("base64").match(/.{1,64}/g) || [];
    return `-----BEGIN ${type}-----\n${lines.join(
        "\n"
    )}\n-----END ${type}-----\n`;
}

const keys: Record<string, string> = {};
function key(name: string): string {
    if (!keys[name]) {
        const curve: Record<string, string> = {
            p256: "prime256v1",
            p384: "secp384r1",
            p521: "secp521r1",
            k1: "secp256k1",
            ecdh: "prime256v1",
        };
        if (curve[name]) {
            keys[name] = generateKeyPairSync("ec", {
                namedCurve: curve[name],
                privateKeyEncoding: { format: "pem", type: "pkcs8" },
                publicKeyEncoding: { format: "pem", type: "spki" },
            }).privateKey;
        } else {
            keys[name] = generateKeyPairSync("rsa", {
                modulusLength: 2048,
                privateKeyEncoding: { format: "pem", type: "pkcs8" },
                publicKeyEncoding: { format: "pem", type: "spki" },
            }).privateKey;
        }
    }
    return keys[name];
}

function certificate(
    subjectKey: string,
    issuerKey: string,
    subjectName: string,
    issuerName: string,
    usage?: number | Buffer,
    spki = createPublicKey(subjectKey).export({ format: "der", type: "spki" })
): string {
    const rsaIssuer = createPrivateKey(issuerKey).asymmetricKeyType === "rsa";
    const algorithm = rsaIssuer
        ? sequence(oid("2a864886f70d01010b"), der(0x05, Buffer.alloc(0)))
        : sequence(oid("2a8648ce3d040302"));
    const usageBytes = Buffer.isBuffer(usage)
        ? usage
        : Buffer.from([usage ?? 0]);
    const last = usageBytes[usageBytes.length - 1];
    const extensions =
        usage === undefined
            ? []
            : [
                  der(
                      0xa3,
                      sequence(
                          sequence(
                              oid("551d0f"),
                              der(
                                  0x04,
                                  der(
                                      0x03,
                                      Buffer.from([
                                          last
                                              ? 31 - Math.clz32(last & -last)
                                              : 0,
                                          ...usageBytes,
                                      ])
                                  )
                              )
                          )
                      )
                  ),
              ];
    const body = sequence(
        der(0xa0, der(0x02, Buffer.from([2]))),
        der(0x02, Buffer.from([1])),
        algorithm,
        name(issuerName),
        sequence(
            der(0x17, Buffer.from("260101000000Z")),
            der(0x17, Buffer.from("360101000000Z"))
        ),
        name(subjectName),
        spki,
        ...extensions
    );
    const signature = sign("sha256", body, issuerKey);
    return pem(
        "CERTIFICATE",
        sequence(
            body,
            algorithm,
            der(0x03, Buffer.concat([Buffer.from([0]), signature]))
        )
    );
}

/** Wraps an ephemeral subject key in a certificate issued by the fixture RSA CA. */
export function rsaIssuedCertificate(
    subjectKey: string,
    usage?: Buffer
): string {
    return certificate(
        subjectKey,
        key("rsa-issuer"),
        "leaf",
        "RSA issuer",
        usage
    );
}

function derValue(element: Buffer): Buffer {
    const count = element[1] < 0x80 ? 0 : element[1] & 0x7f;
    return element.subarray(2 + count);
}

function derParts(content: Buffer): Buffer[] {
    const parts: Buffer[] = [];
    let offset = 0;
    while (offset < content.length) {
        const size = content[offset + 1];
        const count = size < 0x80 ? 0 : size & 0x7f;
        let length = count ? 0 : size;
        for (let i = 0; i < count; i++) {
            length = length * 256 + content[offset + 2 + i];
        }
        const end = offset + 2 + count + length;
        parts.push(content.subarray(offset, end));
        offset = end;
    }
    return parts;
}

function explicitKey(): string {
    const certificate = new X509Certificate(fixture("explicit.pem"));
    const spki = certificate.publicKey.export({ format: "der", type: "spki" });
    const algorithm = derParts(derValue(derParts(derValue(spki))[0]));
    const parameters = algorithm[1];
    const original = createPrivateKey(key("p256")).export({
        format: "der",
        type: "pkcs8",
    });
    const parts = derParts(derValue(original));
    parts[1] = sequence(oid("2a8648ce3d0201"), parameters);
    return pem("PRIVATE KEY", sequence(...parts));
}

const certificates: Record<string, string> = {};

/** Creates disposable private keys and corresponding certificates in memory only. */
export function fixture(name: string): string {
    if (name === "explicit.pem") {
        return readFileSync(join(__dirname, "fixtures", "ec", name), "utf8");
    }
    if (name === "explicit.key") {
        return explicitKey();
    }
    if (name.endsWith(".key")) {
        return key(name.slice(0, -4));
    }
    if (!name.endsWith(".pem")) {
        throw new Error("Unknown certificate fixture");
    }
    if (!certificates[name]) {
        const subject = name.slice(0, -4);
        switch (subject) {
            case "p256-compressed": {
                const subjectKey = key("p256");
                const spki = createPublicKey(subjectKey).export({
                    format: "der",
                    type: "spki",
                });
                const [algorithm, bits] = derParts(derValue(spki));
                const point = ECDH.convertKey(
                    derValue(bits).subarray(1),
                    "prime256v1",
                    undefined,
                    undefined,
                    "compressed"
                ) as Buffer;
                certificates[name] = certificate(
                    subjectKey,
                    subjectKey,
                    subject,
                    subject,
                    undefined,
                    sequence(
                        algorithm,
                        der(0x03, Buffer.concat([Buffer.from([0]), point]))
                    )
                );
                break;
            }
            case "rsa-issuer":
                certificates[name] = certificate(
                    key("rsa-issuer"),
                    key("rsa-issuer"),
                    "RSA issuer",
                    "RSA issuer"
                );
                break;
            case "rsa-issued-ec":
                certificates[name] = certificate(
                    key("p256"),
                    key("rsa-issuer"),
                    "EC leaf",
                    "RSA issuer"
                );
                break;
            case "ec-issued-rsa":
                certificates[name] = certificate(
                    key("rsa-leaf"),
                    key("p256"),
                    "RSA leaf",
                    "p256"
                );
                break;
            default: {
                const usages: Record<string, number> = {
                    ecdh: 0x08,
                    "key-encipherment": 0x20,
                    "content-commitment": 0x40,
                };
                const subjectKey =
                    usages[subject] === undefined
                        ? key(subject)
                        : key(subject === "ecdh" ? "ecdh" : "p256");
                certificates[name] = certificate(
                    subjectKey,
                    subjectKey,
                    subject,
                    subject,
                    usages[subject]
                );
            }
        }
    }
    return certificates[name];
}
