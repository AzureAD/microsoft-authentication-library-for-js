/*
 * Copyright (c) Microsoft Corporation. All rights reserved.
 * Licensed under the MIT License.
 */

import * as Constants from "../../utils/Constants.js";
import { CacheManager } from "../../cache/CacheManager.js";
import { AuthError } from "../../error/AuthError.js";
import { ServerTelemetryRequest } from "./ServerTelemetryRequest.js";
import { ServerTelemetryEntity } from "../../cache/entities/ServerTelemetryEntity.js";
import { RegionDiscoveryMetadata } from "../../authority/RegionDiscoveryMetadata.js";
import * as AuthErrorCodes from "../../error/AuthErrorCodes.js";
import * as CacheErrorCodes from "../../error/CacheErrorCodes.js";
import * as ClientAuthErrorCodes from "../../error/ClientAuthErrorCodes.js";
import * as ClientConfigurationErrorCodes from "../../error/ClientConfigurationErrorCodes.js";
import * as InteractionRequiredAuthErrorCodes from "../../error/InteractionRequiredAuthErrorCodes.js";
import { InteractionRequiredAuthSubErrorMessage } from "../../error/InteractionRequiredAuthError.js";
import * as JoseHeaderErrorCodes from "../../error/JoseHeaderErrorCodes.js";
import { getTelemetryApiId } from "./TelemetryApiId.js";

const diagnosticCodes = [
    ...Object.values(AuthErrorCodes),
    ...Object.values(CacheErrorCodes),
    ...Object.values(ClientAuthErrorCodes),
    ...Object.values(ClientConfigurationErrorCodes),
    ...Object.values(InteractionRequiredAuthErrorCodes),
    ...InteractionRequiredAuthSubErrorMessage,
    ...Object.values(JoseHeaderErrorCodes),
    Constants.INVALID_GRANT_ERROR,
    Constants.CLIENT_MISMATCH_ERROR,
    Constants.AUTHORIZATION_PENDING,
    "access_denied",
    "invalid_client",
    "invalid_request",
    "invalid_scope",
    "invalid_resource",
    "unauthorized_client",
    "unsupported_grant_type",
    "unsupported_response_type",
    "server_error",
    "temporarily_unavailable",
    "expired_token",
    "slow_down",
    "authorization_declined",
    "account_selection_required",
];

const skuGroupSeparator = ",";
const skuValueSeparator = "|";

/** MSER uses an empty correlation field when no dashed provider GUID is available. */
function getTelemetryCorrelationId(value: unknown): string {
    return typeof value === "string" &&
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
            value
        )
        ? value
        : "";
}

type SkuParams = {
    libraryName?: string;
    libraryVersion?: string;
    extensionName?: string;
    extensionVersion?: string;
    skus?: string;
};

function makeExtraSkuString(params: SkuParams): string {
    const {
        skus,
        libraryName,
        libraryVersion,
        extensionName,
        extensionVersion,
    } = params;
    const skuMap: Map<number, (string | undefined)[]> = new Map([
        [0, [libraryName, libraryVersion]],
        [2, [extensionName, extensionVersion]],
    ]);
    let skuArr: string[] = [];

    if (skus?.length) {
        skuArr = skus.split(skuGroupSeparator);

        // Ignore invalid input sku param
        if (skuArr.length < 4) {
            return skus;
        }
    } else {
        skuArr = Array.from({ length: 4 }, () => skuValueSeparator);
    }

    skuMap.forEach((value, key) => {
        if (value.length === 2 && value[0]?.length && value[1]?.length) {
            setSku({
                skuArr,
                index: key,
                skuName: value[0],
                skuVersion: value[1],
            });
        }
    });

    return skuArr.join(skuGroupSeparator);
}

function setSku(params: {
    skuArr: string[];
    index: number;
    skuName: string;
    skuVersion: string;
}): void {
    const { skuArr, index, skuName, skuVersion } = params;
    if (index >= skuArr.length) {
        return;
    }
    skuArr[index] = [skuName, skuVersion].join(skuValueSeparator);
}

/** @internal */
export class ServerTelemetryManager {
    private cacheManager: CacheManager;
    private apiId: number | undefined;
    private correlationId: string;
    private telemetryCacheKey: string;
    private wrapperSKU: String;
    private wrapperVer: String;
    private regionUsed: string | undefined;
    private regionSource: Constants.RegionDiscoverySources | undefined;
    private regionOutcome: Constants.RegionDiscoveryOutcomes | undefined;
    private cacheOutcome: Constants.CacheOutcome =
        Constants.CacheOutcome.NOT_APPLICABLE;

    constructor(
        telemetryRequest: ServerTelemetryRequest,
        cacheManager: CacheManager,
        private readonly platformDiagnosticCodes: readonly string[] = [],
        private readonly platform?: "browser" | "node"
    ) {
        this.cacheManager = cacheManager;
        this.apiId = getTelemetryApiId(telemetryRequest.apiId, this.platform);
        this.correlationId = telemetryRequest.correlationId;
        this.wrapperSKU = telemetryRequest.wrapperSKU || "";
        this.wrapperVer = telemetryRequest.wrapperVer || "";

        this.telemetryCacheKey =
            Constants.SERVER_TELEM_CACHE_KEY +
            Constants.CACHE_KEY_SEPARATOR +
            telemetryRequest.clientId;
    }

    /**
     * API to add MSER Telemetry to request
     */
    generateCurrentRequestHeaderValue(): string {
        if (this.apiId === undefined) {
            return "";
        }
        const request = `${this.apiId}${Constants.SERVER_TELEM_VALUE_SEPARATOR}${this.cacheOutcome}`;
        const platformFieldsArr = [this.wrapperSKU, this.wrapperVer];
        const nativeBrokerErrorCode = this.getNativeBrokerErrorCode();
        if (nativeBrokerErrorCode?.length) {
            platformFieldsArr.push(`broker_error=${nativeBrokerErrorCode}`);
        }
        const platformFields = platformFieldsArr.join(
            Constants.SERVER_TELEM_VALUE_SEPARATOR
        );
        const regionDiscoveryFields = this.getRegionDiscoveryFields();
        const requestWithRegionDiscoveryFields = [
            request,
            regionDiscoveryFields,
        ].join(Constants.SERVER_TELEM_VALUE_SEPARATOR);

        return [
            Constants.SERVER_TELEM_SCHEMA_VERSION,
            requestWithRegionDiscoveryFields,
            platformFields,
        ].join(Constants.SERVER_TELEM_CATEGORY_SEPARATOR);
    }

    /**
     * API to add MSER Telemetry for the last failed request
     */
    generateLastRequestHeaderValue(): string {
        const lastRequests = this.getLastRequests();

        const maxErrors = ServerTelemetryManager.maxErrorsToSend(lastRequests);
        const failedRequests = lastRequests.failedRequests
            .slice(0, 2 * maxErrors)
            .join(Constants.SERVER_TELEM_VALUE_SEPARATOR);
        const errors = lastRequests.errors
            .slice(0, maxErrors)
            .join(Constants.SERVER_TELEM_VALUE_SEPARATOR);
        const errorCount = lastRequests.errors.length;

        // Indicate whether this header contains all data or partial data
        const overflow =
            maxErrors < errorCount
                ? Constants.SERVER_TELEM_OVERFLOW_TRUE
                : Constants.SERVER_TELEM_OVERFLOW_FALSE;
        const platformFields = [errorCount, overflow].join(
            Constants.SERVER_TELEM_VALUE_SEPARATOR
        );

        return [
            Constants.SERVER_TELEM_SCHEMA_VERSION,
            lastRequests.cacheHits,
            failedRequests,
            errors,
            platformFields,
        ].join(Constants.SERVER_TELEM_CATEGORY_SEPARATOR);
    }

    /**
     * API to cache token failures for MSER data capture
     * @param error
     */
    cacheFailedRequest(error: unknown): void {
        try {
            const lastRequests = this.getLastRequests();
            if (this.apiId !== undefined) {
                if (
                    lastRequests.errors.length >=
                    Constants.SERVER_TELEM_MAX_CACHED_ERRORS
                ) {
                    // Remove a cached error to make room, first in first out
                    lastRequests.failedRequests.splice(0, 2);
                    lastRequests.errors.shift();
                }

                lastRequests.failedRequests.push(
                    this.apiId,
                    getTelemetryCorrelationId(this.correlationId)
                );
                lastRequests.errors.push(
                    this.getDiagnosticCode(
                        error instanceof AuthError
                            ? error.subError || error.errorCode
                            : undefined
                    )
                );
            }

            this.cacheManager.setServerTelemetry(
                this.telemetryCacheKey,
                lastRequests,
                this.correlationId
            );
        } catch {
            // Ignore telemetry cache failures to avoid masking the original auth error path.
        }

        return;
    }

    /**
     * Update server telemetry cache entry by incrementing cache hit counter
     */
    incrementCacheHits(): number {
        const lastRequests = this.getLastRequests();
        if (lastRequests.cacheHits < Number.MAX_SAFE_INTEGER) {
            lastRequests.cacheHits += 1;
        }

        this.cacheManager.setServerTelemetry(
            this.telemetryCacheKey,
            lastRequests,
            this.correlationId
        );
        return lastRequests.cacheHits;
    }

    /**
     * Get the server telemetry entity from cache or initialize a new one
     */
    getLastRequests(): ServerTelemetryEntity {
        const initialValue: ServerTelemetryEntity = {
            failedRequests: [],
            errors: [],
            cacheHits: 0,
        };
        const lastRequests = this.cacheManager.getServerTelemetry(
            this.telemetryCacheKey,
            this.correlationId
        ) as ServerTelemetryEntity;

        if (
            !lastRequests ||
            !Array.isArray(lastRequests.errors) ||
            !Array.isArray(lastRequests.failedRequests)
        ) {
            return initialValue;
        }

        // Normalize legacy telemetry before sizing headers, sending, or re-persisting.
        const { cacheHits } = lastRequests;
        const normalized: ServerTelemetryEntity = {
            failedRequests: [],
            cacheHits: Number.isSafeInteger(cacheHits)
                ? Math.max(0, cacheHits)
                : 0,
            errors: [],
            nativeBrokerErrorCode: lastRequests.nativeBrokerErrorCode
                ? this.getDiagnosticCode(lastRequests.nativeBrokerErrorCode)
                : undefined,
        };
        // Each error corresponds to exactly two fields at the same record index.
        const count = Math.min(
            lastRequests.errors.length,
            Math.floor(lastRequests.failedRequests.length / 2)
        );
        for (let i = 0; i < count; i++) {
            const apiId = getTelemetryApiId(
                lastRequests.failedRequests[2 * i],
                this.platform
            );
            if (apiId !== undefined) {
                normalized.failedRequests.push(
                    apiId,
                    getTelemetryCorrelationId(
                        lastRequests.failedRequests[2 * i + 1]
                    )
                );
                normalized.errors.push(
                    this.getDiagnosticCode(lastRequests.errors[i])
                );
            }
        }
        return normalized;
    }

    /** Return the library-owned constant, never the incoming error text. */
    private getDiagnosticCode(value: unknown): string {
        return (
            diagnosticCodes.find((code) => code === value) ||
            this.platformDiagnosticCodes.find((code) => code === value) ||
            Constants.SERVER_TELEM_UNKNOWN_ERROR
        );
    }

    /**
     * Remove server telemetry cache entry
     */
    clearTelemetryCache(): void {
        const lastRequests = this.getLastRequests();
        const numErrorsFlushed =
            ServerTelemetryManager.maxErrorsToSend(lastRequests);
        const errorCount = lastRequests.errors.length;
        if (numErrorsFlushed === errorCount) {
            // All errors were sent on last request, clear Telemetry cache
            this.cacheManager.removeItem(
                this.telemetryCacheKey,
                this.correlationId
            );
        } else {
            // Partial data was flushed to server, construct a new telemetry cache item with errors that were not flushed
            const serverTelemEntity: ServerTelemetryEntity = {
                failedRequests: lastRequests.failedRequests.slice(
                    numErrorsFlushed * 2
                ), // failedRequests contains 2 items for each error
                errors: lastRequests.errors.slice(numErrorsFlushed),
                cacheHits: 0,
            };

            this.cacheManager.setServerTelemetry(
                this.telemetryCacheKey,
                serverTelemEntity,
                this.correlationId
            );
        }
    }

    /**
     * Returns the maximum number of errors that can be flushed to the server in the next network request
     * @param serverTelemetryEntity
     */
    static maxErrorsToSend(
        serverTelemetryEntity: ServerTelemetryEntity
    ): number {
        let i;
        let maxErrors = 0;
        let dataSize = 0;
        const errorCount = serverTelemetryEntity.errors.length;
        for (i = 0; i < errorCount; i++) {
            // failedRequests parameter contains pairs of apiId and correlationId, multiply index by 2 to preserve pairs
            const apiId = serverTelemetryEntity.failedRequests[2 * i] || "";
            const correlationId =
                serverTelemetryEntity.failedRequests[2 * i + 1] || "";
            const errorCode = serverTelemetryEntity.errors[i] || "";

            // Count number of characters that would be added to header, each character is 1 byte. Add 3 at the end to account for separators
            dataSize +=
                apiId.toString().length +
                correlationId.toString().length +
                errorCode.length +
                3;

            if (dataSize < Constants.SERVER_TELEM_MAX_LAST_HEADER_BYTES) {
                // Adding this entry to the header would still keep header size below the limit
                maxErrors += 1;
            } else {
                break;
            }
        }

        return maxErrors;
    }

    /**
     * Get the region discovery fields
     *
     * @returns string
     */
    getRegionDiscoveryFields(): string {
        const regionDiscoveryFields: string[] = [];

        regionDiscoveryFields.push(this.regionUsed || "");
        regionDiscoveryFields.push(this.regionSource || "");
        regionDiscoveryFields.push(this.regionOutcome || "");

        return regionDiscoveryFields.join(",");
    }

    /**
     * Update the region discovery metadata
     *
     * @param regionDiscoveryMetadata
     * @returns void
     */
    updateRegionDiscoveryMetadata(
        regionDiscoveryMetadata: RegionDiscoveryMetadata
    ): void {
        this.regionUsed = regionDiscoveryMetadata.region_used;
        this.regionSource = regionDiscoveryMetadata.region_source;
        this.regionOutcome = regionDiscoveryMetadata.region_outcome;
    }

    /**
     * Set cache outcome
     */
    setCacheOutcome(cacheOutcome: Constants.CacheOutcome): void {
        this.cacheOutcome = cacheOutcome;
    }

    setNativeBrokerErrorCode(errorCode: string): void {
        const lastRequests = this.getLastRequests();
        lastRequests.nativeBrokerErrorCode = errorCode
            ? this.getDiagnosticCode(errorCode)
            : undefined;
        this.cacheManager.setServerTelemetry(
            this.telemetryCacheKey,
            lastRequests,
            this.correlationId
        );
    }

    getNativeBrokerErrorCode(): string | undefined {
        return this.getLastRequests().nativeBrokerErrorCode;
    }

    clearNativeBrokerErrorCode(): void {
        const lastRequests = this.getLastRequests();
        delete lastRequests.nativeBrokerErrorCode;
        this.cacheManager.setServerTelemetry(
            this.telemetryCacheKey,
            lastRequests,
            this.correlationId
        );
    }

    static makeExtraSkuString(params: SkuParams): string {
        return makeExtraSkuString(params);
    }
}

/** @internal */
export class StubServerTelemetryManager extends ServerTelemetryManager {
    constructor() {
        super(
            { clientId: "", apiId: 0, correlationId: "", forceRefresh: false },
            {} as unknown as CacheManager
        );
    }

    generateCurrentRequestHeaderValue(): string {
        return "";
    }

    generateLastRequestHeaderValue(): string {
        return "";
    }

    cacheFailedRequest(): void {}

    incrementCacheHits(): number {
        return 0;
    }

    clearTelemetryCache(): void {}

    getRegionDiscoveryFields(): string {
        return "";
    }

    updateRegionDiscoveryMetadata(): void {}

    setCacheOutcome(): void {}

    setNativeBrokerErrorCode(): void {}

    getNativeBrokerErrorCode(): string | undefined {
        return undefined;
    }

    clearNativeBrokerErrorCode(): void {}
}
