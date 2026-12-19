/*
 * Copyright (c) Microsoft Corporation. All rights reserved.
 * Licensed under the MIT License.
 */

import jwt from "jsonwebtoken";
import { createHash, createPrivateKey, X509Certificate } from "node:crypto";
import {
    TimeUtils,
    createClientAuthError,
    Constants,
} from "@azure/msal-common/node";
import { CryptoProvider } from "../crypto/CryptoProvider.js";
import { EncodingUtils } from "../utils/EncodingUtils.js";
import { JwtConstants } from "../utils/Constants.js";
import * as NodeClientAuthErrorCodes from "../error/ClientAuthErrorCodes.js";

/** A bounded ASN.1 DER element. */
type DerElement = { tag: number; start: number; end: number };

/** Reads one DER element without crossing its parent boundary. */
function readDer(data: Buffer, offset: number, limit: number): DerElement {
    if (offset + 2 > limit) {
        throw new Error("Invalid X.509 certificate DER");
    }
    const tag = data[offset];
    const lengthByte = data[offset + 1];
    const lengthBytes = lengthByte < 0x80 ? 0 : lengthByte & 0x7f;
    if (
        lengthByte === 0x80 ||
        lengthBytes > 4 ||
        offset + 2 + lengthBytes > limit ||
        (lengthBytes > 0 && data[offset + 2] === 0)
    ) {
        throw new Error("Invalid X.509 certificate DER");
    }
    let length = lengthByte < 0x80 ? lengthByte : 0;
    for (let i = 0; i < (lengthByte < 0x80 ? 0 : lengthBytes); i++) {
        length = length * 256 + data[offset + 2 + i];
    }
    if (lengthBytes > 0 && length < 0x80) {
        throw new Error("Invalid X.509 certificate DER");
    }
    const start = offset + 2 + (lengthByte < 0x80 ? 0 : lengthBytes);
    if (start + length > limit) {
        throw new Error("Invalid X.509 certificate DER");
    }
    return { tag, start, end: start + length };
}

/** Returns the immediate children of a DER element. */
function children(data: Buffer, element: DerElement): DerElement[] {
    const result: DerElement[] = [];
    for (let offset = element.start; offset < element.end; ) {
        const child = readDer(data, offset, element.end);
        result.push(child);
        offset = child.end;
    }
    return result;
}

/** Returns the encoded OID as hexadecimal bytes. */
function oid(data: Buffer, element: DerElement): string {
    if (!element || element.tag !== 0x06) {
        throw new Error("Invalid X.509 certificate OID");
    }
    return data.subarray(element.start, element.end).toString("hex");
}

/** Rejects explicit EC parameters in the supplied private key PEM. */
function hasNamedCurveParameters(pem: string): boolean {
    const normalized = pem.startsWith("\uFEFF") ? pem.slice(1) : pem;
    const lines = normalized.split("\n").map((line) => line.trimEnd());
    const begin = lines.findIndex(
        (line) =>
            line === "-----BEGIN PRIVATE KEY-----" ||
            line === "-----BEGIN EC PRIVATE KEY-----"
    );
    if (begin < 0) {
        return false;
    }
    const pkcs8 = lines[begin] === "-----BEGIN PRIVATE KEY-----";
    const end = lines.indexOf(
        pkcs8 ? "-----END PRIVATE KEY-----" : "-----END EC PRIVATE KEY-----",
        begin + 1
    );
    if (end < 0) {
        return false;
    }
    const der = Buffer.from(lines.slice(begin + 1, end).join(""), "base64");
    const root = readDer(der, 0, der.length);
    const fields = children(der, root);
    if (root.tag !== 0x30 || root.end !== der.length) {
        throw new Error("Invalid EC private key DER");
    }
    if (pkcs8) {
        const algorithm = children(der, fields[1]);
        return algorithm[1]?.tag === 0x06;
    }
    const parameters = fields.find((field) => field.tag === 0xa0);
    return (
        !!parameters &&
        readDer(der, parameters.start, parameters.end).tag === 0x06
    );
}

/** Resolves the subject curve and signing KeyUsage from the leaf certificate. */
function certificateCurveAndUsage(cert: X509Certificate): string {
    const der = cert.raw;
    const outer = readDer(der, 0, der.length);
    if (outer.tag !== 0x30 || outer.end !== der.length) {
        throw new Error("Invalid X.509 certificate DER");
    }
    const tbs = children(der, outer)[0];
    if (!tbs || tbs.tag !== 0x30) {
        throw new Error("Invalid X.509 certificate DER");
    }
    const fields = children(der, tbs);
    const version = fields[0]?.tag === 0xa0 ? 1 : 0;
    const spki = fields[version + 5];
    if (!spki || spki.tag !== 0x30) {
        throw new Error("Invalid X.509 public key");
    }
    const algorithm = children(der, children(der, spki)[0]);
    if (oid(der, algorithm[0]) !== "2a8648ce3d0201") {
        throw new Error("EC certificate must have an EC subject public key");
    }
    const curve = oid(der, algorithm[1]);
    const curves: Record<string, string> = {
        "2a8648ce3d030107": "ES256",
        "2b81040022": "ES384",
        "2b81040023": "ES512",
    };
    if (!curves[curve]) {
        throw new Error("Unsupported EC certificate named curve");
    }

    const extensions = fields.find((field) => field.tag === 0xa3);
    if (extensions) {
        const extensionSequence = children(der, extensions)[0];
        for (const extension of children(der, extensionSequence)) {
            const parts = children(der, extension);
            if (oid(der, parts[0]) !== "551d0f") {
                continue;
            }
            const value = parts[parts.length - 1];
            if (value.tag !== 0x04) {
                throw new Error("Invalid certificate KeyUsage");
            }
            const bits = readDer(der, value.start, value.end);
            if (
                bits.tag !== 0x03 ||
                bits.end !== value.end ||
                bits.end - bits.start < 2 ||
                ((der[bits.start + 1] & 0x08) !== 0 &&
                    (der[bits.start + 1] & 0xc0) === 0)
            ) {
                throw new Error(
                    "EC certificate KeyUsage cannot be keyAgreement-only"
                );
            }
        }
    }
    return curves[curve];
}

/**
 * Client assertion of type jwt-bearer used in confidential client flows
 * @public
 */
export class ClientAssertion {
    private jwt: string;
    private privateKey: string;
    private thumbprint: string;
    private useSha256: boolean;
    private expirationTime: number;
    private issuer: string;
    private jwtAudience: string;
    private publicCertificate: Array<string>;
    private ecAlgorithm?: string;

    /**
     * Initialize the ClientAssertion class from the clientAssertion passed by the user
     * @param assertion - refer https://tools.ietf.org/html/rfc7521
     */
    public static fromAssertion(assertion: string): ClientAssertion {
        const clientAssertion = new ClientAssertion();
        clientAssertion.jwt = assertion;
        return clientAssertion;
    }

    /**
     * @deprecated Use fromCertificateWithSha256Thumbprint instead, with a SHA-256 thumprint
     * Initialize the ClientAssertion class from the certificate passed by the user
     * @param thumbprint - identifier of a certificate
     * @param privateKey - secret key
     * @param publicCertificate - electronic document provided to prove the ownership of the public key
     */
    public static fromCertificate(
        thumbprint: string,
        privateKey: string,
        publicCertificate?: string
    ): ClientAssertion {
        const clientAssertion = new ClientAssertion();
        clientAssertion.privateKey = privateKey;
        clientAssertion.thumbprint = thumbprint;
        clientAssertion.useSha256 = false;
        if (publicCertificate) {
            clientAssertion.publicCertificate =
                this.parseCertificate(publicCertificate);
        }
        clientAssertion.configureEc();
        return clientAssertion;
    }

    /**
     * Initialize the ClientAssertion class from the certificate passed by the user
     * @param thumbprint - identifier of a certificate
     * @param privateKey - secret key
     * @param publicCertificate - electronic document provided to prove the ownership of the public key
     */
    public static fromCertificateWithSha256Thumbprint(
        thumbprint: string,
        privateKey: string,
        publicCertificate?: string
    ): ClientAssertion {
        const clientAssertion = new ClientAssertion();
        clientAssertion.privateKey = privateKey;
        clientAssertion.thumbprint = thumbprint;
        clientAssertion.useSha256 = true;
        if (publicCertificate) {
            clientAssertion.publicCertificate =
                this.parseCertificate(publicCertificate);
        }
        clientAssertion.configureEc();
        return clientAssertion;
    }

    /** Selects the EC signing algorithm and validates an optional leaf certificate. */
    private configureEc(): void {
        let key;
        try {
            key = createPrivateKey(this.privateKey);
        } catch {
            // Keep the RSA signing path's existing error behavior for invalid keys.
            return;
        }
        if (key.asymmetricKeyType !== "ec") {
            return;
        }
        if (!hasNamedCurveParameters(this.privateKey)) {
            throw new Error("EC private key must use named curve parameters");
        }
        const curves: Record<string, string> = {
            prime256v1: "ES256",
            secp384r1: "ES384",
            secp521r1: "ES512",
        };
        const algorithm = curves[key.asymmetricKeyDetails?.namedCurve || ""];
        if (!algorithm) {
            throw new Error("Unsupported EC private key named curve");
        }
        if (this.publicCertificate) {
            if (!this.publicCertificate.length) {
                throw new Error("Invalid leaf X.509 certificate");
            }
            let cert: X509Certificate;
            try {
                cert = new X509Certificate(
                    Buffer.from(this.publicCertificate[0], "base64")
                );
            } catch {
                throw new Error("Invalid leaf X.509 certificate");
            }
            if (
                certificateCurveAndUsage(cert) !== algorithm ||
                !cert.checkPrivateKey(key)
            ) {
                throw new Error(
                    "EC private key does not match the leaf certificate"
                );
            }
            const digest = createHash("sha256").update(cert.raw).digest("hex");
            if (this.useSha256 && this.thumbprint.toLowerCase() !== digest) {
                throw new Error(
                    "SHA-256 thumbprint does not match the leaf certificate"
                );
            }
            this.thumbprint = digest;
        } else if (!this.useSha256) {
            throw new Error(
                "EC certificate assertions require thumbprintSha256 or x5c with a leaf certificate"
            );
        } else if (
            this.thumbprint.length !== 64 ||
            /[^0-9a-f]/i.test(this.thumbprint)
        ) {
            throw new Error("SHA-256 thumbprint must be 64 hexadecimal digits");
        }
        this.useSha256 = true;
        this.ecAlgorithm = algorithm;
    }

    /**
     * Update JWT for certificate based clientAssertion, if passed by the user, uses it as is
     * @param cryptoProvider - library's crypto helper
     * @param issuer - iss claim
     * @param jwtAudience - aud claim
     */
    public getJwt(
        cryptoProvider: CryptoProvider,
        issuer: string,
        jwtAudience: string
    ): string {
        // if assertion was created from certificate, check if jwt is expired and create new one.
        if (this.privateKey && this.thumbprint) {
            if (
                this.jwt &&
                !this.isExpired() &&
                issuer === this.issuer &&
                jwtAudience === this.jwtAudience
            ) {
                return this.jwt;
            }

            return this.createJwt(cryptoProvider, issuer, jwtAudience);
        }

        /*
         * if assertion was created by caller, then we just append it. It is up to the caller to
         * ensure that it contains necessary claims and that it is not expired.
         */
        if (this.jwt) {
            return this.jwt;
        }

        throw createClientAuthError(
            NodeClientAuthErrorCodes.invalidAssertion,
            ""
        );
    }

    /**
     * JWT format and required claims specified: https://tools.ietf.org/html/rfc7523#section-3
     */
    private createJwt(
        cryptoProvider: CryptoProvider,
        issuer: string,
        jwtAudience: string
    ): string {
        const issuedAt = TimeUtils.nowSeconds();
        const expirationTime = issuedAt + 600;

        const algorithm =
            this.ecAlgorithm ||
            (this.useSha256 ? JwtConstants.PSS_256 : JwtConstants.RSA_256);
        const header: jwt.JwtHeader = {
            alg: algorithm,
        };

        const thumbprintHeader = this.useSha256
            ? JwtConstants.X5T_256
            : JwtConstants.X5T;
        Object.assign(header, {
            [thumbprintHeader]: EncodingUtils.base64EncodeUrl(
                this.thumbprint,
                Constants.EncodingTypes.HEX
            ),
        } as Partial<jwt.JwtHeader>);

        if (this.publicCertificate) {
            Object.assign(header, {
                [JwtConstants.X5C]: this.publicCertificate,
            } as Partial<jwt.JwtHeader>);
        }

        const payload = {
            [JwtConstants.AUDIENCE]: jwtAudience,
            [JwtConstants.EXPIRATION_TIME]: expirationTime,
            [JwtConstants.ISSUER]: issuer,
            [JwtConstants.SUBJECT]: issuer,
            [JwtConstants.NOT_BEFORE]: issuedAt,
            [JwtConstants.JWT_ID]: cryptoProvider.createNewGuid(),
        };

        this.jwt = jwt.sign(payload, this.privateKey, { header });
        this.issuer = issuer;
        this.jwtAudience = jwtAudience;
        this.expirationTime = expirationTime;
        return this.jwt;
    }

    /**
     * Utility API to check expiration
     */
    private isExpired(): boolean {
        return this.expirationTime <= TimeUtils.nowSeconds();
    }

    /**
     * Extracts the raw certs from a given certificate string and returns them in an array.
     * @param publicCertificate - electronic document provided to prove the ownership of the public key
     */
    public static parseCertificate(publicCertificate: string): Array<string> {
        /**
         * This is regex to identify the certs in a given certificate string.
         * We want to look for the contents between the BEGIN and END certificate strings, without the associated newlines.
         * The information in parens "(.+?)" is the capture group to represent the cert we want isolated.
         * "." means any string character, "+" means match 1 or more times, and "?" means the shortest match.
         * The "g" at the end of the regex means search the string globally, and the "s" enables the "." to match newlines.
         */
        const regexToFindCerts =
            /-----BEGIN CERTIFICATE-----\r*\n(.+?)\r*\n-----END CERTIFICATE-----/gs;
        const certs: string[] = [];

        let matches;
        while ((matches = regexToFindCerts.exec(publicCertificate)) !== null) {
            // matches[1] represents the first parens capture group in the regex.
            certs.push(matches[1].replace(/\r*\n/g, ""));
        }

        return certs;
    }
}
