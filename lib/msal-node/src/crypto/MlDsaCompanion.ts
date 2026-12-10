/*
 * Copyright (c) Microsoft Corporation. All rights reserved.
 * Licensed under the MIT License.
 */

import {
    fromBER,
    Sequence,
    Integer,
    OctetString,
    ObjectIdentifier,
    BitString,
} from "asn1js";
import { generateKeyPairSync, getFips } from "node:crypto";
import { loadCompanion } from "#symcrypt-loader";
import {
    createAuthError,
    INetworkModule,
    NetworkRequestOptions,
} from "@azure/msal-common/node";
import type { ClientAssertion } from "../client/ClientAssertion.js";
import { invalidClientCredential } from "../error/ClientAuthErrorCodes.js";

/** Tracks only credentials whose signer is the validation companion. */
export const companionCredentials = new WeakSet<ClientAssertion>();
const fipsPolicyError =
    "SymCrypt companion assertions are disabled while Node FIPS mode is active";

/** FIPS policy is mutable; it must not be captured at credential import. */
export function assertCompanionAllowed(): void {
    if (getFips())
        throw createAuthError(invalidClientCredential, "", fipsPolicyError);
}

/** Check again after asynchronous request preparation, before handing this JWT to transport. */
export function guardCompanionTransport(
    network: INetworkModule,
    credential: ClientAssertion | undefined,
    jwt: unknown
): INetworkModule {
    if (
        !credential ||
        !companionCredentials.has(credential) ||
        typeof jwt !== "string"
    )
        return network;
    return {
        sendGetRequestAsync: network.sendGetRequestAsync.bind(network),
        async sendPostRequestAsync<T>(
            url: string,
            options?: NetworkRequestOptions
        ) {
            if (
                getFips() &&
                new URLSearchParams(options?.body).get("client_assertion") ===
                    jwt
            ) {
                throw createAuthError(
                    invalidClientCredential,
                    options?.correlationId || "",
                    fipsPolicyError
                );
            }
            return network.sendPostRequestAsync<T>(url, options);
        },
    };
}

/** Match the leaf subject bits without asking an incapable provider to create a KeyObject. */
export function matchesCompanionLeaf(der: Buffer, publicKey: Buffer): boolean {
    const root = fromBER(der).result;
    const tbs = root instanceof Sequence && root.valueBlock.value[0];
    if (!(tbs instanceof Sequence)) return false;
    const fields = tbs.valueBlock.value;
    const versioned =
        fields[0]?.idBlock.tagClass === 3 && fields[0].idBlock.tagNumber === 0;
    const spki = fields[versioned ? 6 : 5];
    if (!(spki instanceof Sequence) || spki.valueBlock.value.length !== 2)
        return false;
    const [identifier, bits] = spki.valueBlock.value;
    return (
        identifier instanceof Sequence &&
        identifier.valueBlock.value.length === 1 &&
        bits instanceof BitString &&
        !bits.idBlock.isConstructed &&
        bits.valueBlock.unusedBits === 0 &&
        publicKey.equals(bits.valueBlock.valueHexView)
    );
}

/** Only these Node release lines have a validated companion path. */
export const canProbeMlDsaCompanion = /^(20|22)\./.test(process.versions.node);

/** Route only a known algorithm dispatch gap, never an import or signing error. */
export function needsCompanion(algorithm: string): boolean {
    if (!canProbeMlDsaCompanion || getFips()) return false;
    const type = algorithm.toLowerCase();
    try {
        (generateKeyPairSync as (type: string) => unknown)(type);
        return false;
    } catch (error) {
        const cause = error as NodeJS.ErrnoException;
        if (
            cause?.code === "ERR_INVALID_ARG_VALUE" &&
            cause.name === "TypeError" &&
            cause.message ===
                `The argument 'type' must be a supported key type. Received '${type}'`
        )
            return true;
        throw error;
    }
}

/** Import the RFC 9881 seed form only, before attempting Node's KeyObject import. */
export function importCompanionKey(
    pem: string,
    algorithm: string
): {
    publicKey: Buffer;
    sign(input: Buffer): Buffer;
} {
    const invalid = () =>
        new Error(
            "Cannot load ML-DSA private key: expected a canonical RFC 9881 seed-only PKCS#8 PEM"
        );
    const match =
        /^-----BEGIN PRIVATE KEY-----\r?\n([A-Za-z0-9+/=\r\n]+)\r?\n-----END PRIVATE KEY-----$/.exec(
            pem.trim()
        );
    if (!match) throw invalid();
    const b64 = match[1].replace(/[\r\n]/g, "");
    const der = Buffer.from(b64, "base64");
    try {
        // All three seed-only PrivateKeyInfo variants have the same DER size.
        if (der.length !== 54 || der.toString("base64") !== b64)
            throw invalid();
        const parsed = fromBER(der);
        if (
            !(parsed.result instanceof Sequence) ||
            parsed.offset !== der.length
        )
            throw invalid();
        const [version, alg, octets] = parsed.result.valueBlock.value;
        const parameter =
            ["ML-DSA-44", "ML-DSA-65", "ML-DSA-87"].indexOf(algorithm) + 1;
        const id = alg instanceof Sequence && alg.valueBlock.value[0];
        if (
            !parameter ||
            !(version instanceof Integer) ||
            version.valueBlock.valueHexView.length !== 1 ||
            version.valueBlock.valueDec !== 0 ||
            !(id instanceof ObjectIdentifier) ||
            parsed.result.valueBlock.value.length !== 3 ||
            !(alg instanceof Sequence) ||
            alg.valueBlock.value.length !== 1 ||
            id.valueBlock.toString() !==
                `2.16.840.1.101.3.4.3.${16 + parameter}` ||
            !(octets instanceof OctetString) ||
            octets.idBlock.isConstructed
        )
            throw invalid();
        const inner = fromBER(octets.valueBlock.valueHexView);
        if (
            inner.offset !== 34 ||
            inner.result.idBlock.tagClass !== 3 ||
            inner.result.idBlock.tagNumber !== 0 ||
            inner.result.idBlock.isConstructed ||
            inner.result.valueBeforeDecodeView.length !== 34 ||
            inner.result.valueBeforeDecodeView[1] !== 32
        )
            throw invalid();
        // Exact size + minimal required fields leaves no room for optional fields or BER lengths.
        const seed = Buffer.from(
            inner.result.valueBeforeDecodeView.subarray(2)
        );
        try {
            const signer = loadCompanion().importSeed(parameter, seed);
            return {
                publicKey: signer.publicKey,
                sign(input: Buffer): Buffer {
                    assertCompanionAllowed();
                    return signer.sign(input);
                },
            };
        } finally {
            seed.fill(0);
        }
    } finally {
        der.fill(0);
    }
}
