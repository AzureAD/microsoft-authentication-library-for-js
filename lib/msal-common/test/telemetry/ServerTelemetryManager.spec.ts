/*
 * Copyright (c) Microsoft Corporation. All rights reserved.
 * Licensed under the MIT License.
 */

import { TEST_CONFIG } from "../test_kit/StringConstants.js";
import { MockStorageClass, mockCrypto } from "../client/ClientTestUtils.js";
import { ServerTelemetryRequest } from "../../src/telemetry/server/ServerTelemetryRequest.js";
import { ServerTelemetryManager } from "../../src/telemetry/server/ServerTelemetryManager.js";
import { AuthError } from "../../src/error/AuthError.js";
import { ServerTelemetryEntity } from "../../src/cache/entities/ServerTelemetryEntity.js";
import {
    CacheOutcome,
    SERVER_TELEM_MAX_CACHED_ERRORS,
} from "../../src/utils/Constants.js";
import { Logger } from "../../src/logger/Logger.js";
import { StubPerformanceClient } from "../../src/telemetry/performance/StubPerformanceClient.js";

const testCacheManager = new MockStorageClass(
    TEST_CONFIG.MSAL_CLIENT_ID,
    mockCrypto,
    new Logger({}),
    new StubPerformanceClient()
);
const testApiCode = 862;
const testError = "interaction_required";
const testCorrelationId = "01974ca1-6fd5-72eb-b647-32bd6b8f26be";
const cacheKey = `server-telemetry-${TEST_CONFIG.MSAL_CLIENT_ID}`;

const testTelemetryPayload: ServerTelemetryRequest = {
    apiId: testApiCode,
    correlationId: testCorrelationId,
    clientId: TEST_CONFIG.MSAL_CLIENT_ID,
};

describe("ServerTelemetryManager.ts", () => {
    afterEach(() => {
        testCacheManager.store = {};
        jest.restoreAllMocks();
    });

    describe("cacheFailedRequest", () => {
        it("Caches error", () => {
            const telemetryManager = new ServerTelemetryManager(
                testTelemetryPayload,
                testCacheManager
            );
            telemetryManager.cacheFailedRequest(
                new AuthError(testError, testError)
            );

            const failures = {
                failedRequests: [testApiCode, testCorrelationId],
                errors: [testError],
                cacheHits: 0,
            };

            const cacheValue = testCacheManager.getServerTelemetry(
                cacheKey
            ) as ServerTelemetryEntity;
            expect(cacheValue).toEqual(failures);
        });

        it("Adds error if a previous error already exists in cache", () => {
            const telemetryManager = new ServerTelemetryManager(
                testTelemetryPayload,
                testCacheManager
            );
            telemetryManager.cacheFailedRequest(
                new AuthError(testError, testError)
            );
            telemetryManager.cacheFailedRequest(
                new AuthError(testError, testError)
            );

            const failures = {
                failedRequests: [
                    testApiCode,
                    testCorrelationId,
                    testApiCode,
                    testCorrelationId,
                ],
                errors: [testError, testError],
                cacheHits: 0,
            };

            const cacheValue = testCacheManager.getServerTelemetry(
                cacheKey
            ) as ServerTelemetryEntity;
            expect(cacheValue).toEqual(failures);
        });

        it("Adds suberror if present on the error object", () => {
            const telemetryManager = new ServerTelemetryManager(
                testTelemetryPayload,
                testCacheManager
            );
            telemetryManager.cacheFailedRequest(
                new AuthError(testError, "", testError, "basic_action")
            );

            const failures = {
                failedRequests: [testApiCode, testCorrelationId],
                errors: ["basic_action"],
                cacheHits: 0,
            };

            const cacheValue = testCacheManager.getServerTelemetry(
                cacheKey
            ) as ServerTelemetryEntity;
            expect(cacheValue).toEqual(failures);
        });

        it("Counts generic errors without stringifying them", () => {
            const telemetryManager = new ServerTelemetryManager(
                testTelemetryPayload,
                testCacheManager
            );
            try {
                throw new Error("test_error");
            } catch (e) {
                telemetryManager.cacheFailedRequest(e as AuthError);
            }

            const failures = {
                failedRequests: [testApiCode, testCorrelationId],
                errors: ["unknown_error"],
                cacheHits: 0,
            };

            const cacheValue = testCacheManager.getServerTelemetry(
                cacheKey
            ) as ServerTelemetryEntity;
            expect(cacheValue).toEqual(failures);
        });

        it("Evicts the oldest pair without dropping or re-persisting unrecognized errors", () => {
            const count = SERVER_TELEM_MAX_CACHED_ERRORS;
            const errors = Array<string>(count).fill("unrecognized_diagnostic");
            const failedRequests = errors.flatMap((_, i) => [
                testApiCode,
                `01974ca1-6fd5-72eb-b647-${String(i).padStart(12, "0")}`,
            ]);
            testCacheManager.setServerTelemetry(cacheKey, {
                failedRequests,
                errors,
                cacheHits: 3,
            });
            new ServerTelemetryManager(
                { ...testTelemetryPayload, apiId: 9999999 },
                testCacheManager
            ).cacheFailedRequest(new Error("not a reportable pair"));
            expect(
                testCacheManager.getServerTelemetry(cacheKey)?.failedRequests
            ).toEqual(failedRequests);
            const manager = new ServerTelemetryManager(
                testTelemetryPayload,
                testCacheManager
            );
            manager.cacheFailedRequest(
                new AuthError("invalid_grant", testCorrelationId)
            );
            const persisted = testCacheManager.getServerTelemetry(cacheKey)!;
            expect(persisted.failedRequests).toEqual([
                ...failedRequests.slice(2),
                testApiCode,
                testCorrelationId,
            ]);
            expect(persisted.errors).toEqual([
                ...Array(count - 1).fill("unknown_error"),
                "invalid_grant",
            ]);
            expect(persisted.cacheHits).toBe(3);
        });

        it("Adds unknown error if error is empty or cannot be identified", () => {
            const telemetryManager = new ServerTelemetryManager(
                testTelemetryPayload,
                testCacheManager
            );
            try {
                throw "";
            } catch (e) {
                telemetryManager.cacheFailedRequest(e as AuthError);
            }

            const failures = {
                failedRequests: [testApiCode, testCorrelationId],
                errors: ["unknown_error"],
                cacheHits: 0,
            };

            const cacheValue = testCacheManager.getServerTelemetry(
                cacheKey
            ) as ServerTelemetryEntity;
            expect(cacheValue).toEqual(failures);
        });
    });

    describe("generate header values", () => {
        it("accepts supported browser, Node and historical IDs without a platform", () => {
            const ids = [
                0,
                "0",
                62,
                "061",
                "100223",
                "100083",
                9999999,
                "9999999",
                -1,
                0.5,
                Number.MAX_SAFE_INTEGER + 1,
                "",
                " 61",
                "0x3d",
                "61.5",
            ];
            testCacheManager.setServerTelemetry(cacheKey, {
                failedRequests: ids.flatMap((id) => [id, testCorrelationId]),
                errors: ids.map(() => testError),
                cacheHits: 0,
            });
            const manager = new ServerTelemetryManager(
                testTelemetryPayload,
                testCacheManager
            );
            expect(manager.getLastRequests()).toMatchObject({
                failedRequests: [
                    62,
                    testCorrelationId,
                    61,
                    testCorrelationId,
                    100223,
                    testCorrelationId,
                    100083,
                    testCorrelationId,
                ],
                errors: [testError, testError, testError, testError],
            });
        });

        it("Adds telemetry headers with current request", () => {
            const telemetryManager = new ServerTelemetryManager(
                testTelemetryPayload,
                testCacheManager
            );
            const currHeaderVal =
                telemetryManager.generateCurrentRequestHeaderValue();
            expect(currHeaderVal).toEqual(`5|${testApiCode},0,,,|,`);
        });

        it("Adds telemetry headers with current request with forceRefresh true", () => {
            const testPayload: ServerTelemetryRequest = {
                ...testTelemetryPayload,
            };
            const telemetryManager = new ServerTelemetryManager(
                testPayload,
                testCacheManager
            );
            telemetryManager.setCacheOutcome(
                CacheOutcome.FORCE_REFRESH_OR_CLAIMS
            );
            const currHeaderVal =
                telemetryManager.generateCurrentRequestHeaderValue();
            expect(currHeaderVal).toEqual(`5|${testApiCode},1,,,|,`);
        });

        it("Adds telemetry headers with last failed request", () => {
            const testCacheHits = 3;
            const failures = {
                failedRequests: [testApiCode, testCorrelationId],
                errors: [testError],
                cacheHits: testCacheHits,
            };
            testCacheManager.setServerTelemetry(cacheKey, failures);

            const telemetryManager = new ServerTelemetryManager(
                testTelemetryPayload,
                testCacheManager
            );
            const lastHeaderVal =
                telemetryManager.generateLastRequestHeaderValue();
            expect(lastHeaderVal).toBe(
                `5|${testCacheHits}|${testApiCode},${testCorrelationId}|${testError}|1,0`
            );
        });

        it("Adds telemetry headers with multiple last failed requests", () => {
            const testCacheHits = 3;
            const failures = {
                failedRequests: [
                    testApiCode,
                    testCorrelationId,
                    testApiCode,
                    testCorrelationId,
                ],
                errors: [testError, testError],
                cacheHits: testCacheHits,
            };
            testCacheManager.setServerTelemetry(cacheKey, failures);

            const telemetryManager = new ServerTelemetryManager(
                testTelemetryPayload,
                testCacheManager
            );
            const lastHeaderVal =
                telemetryManager.generateLastRequestHeaderValue();
            expect(lastHeaderVal).toBe(
                `5|${testCacheHits}|${testApiCode},${testCorrelationId},${testApiCode},${testCorrelationId}|${testError},${testError}|2,0`
            );
        });

        it("Adds partial telemetry data if max size is reached and sets overflow flag to 1", () => {
            jest.spyOn(
                ServerTelemetryManager,
                "maxErrorsToSend"
            ).mockReturnValue(1);
            const testCacheHits = 3;
            const failures = {
                failedRequests: [
                    testApiCode,
                    testCorrelationId,
                    testApiCode,
                    testCorrelationId,
                ],
                errors: [testError, testError],
                cacheHits: testCacheHits,
            };
            testCacheManager.setServerTelemetry(cacheKey, failures);

            const telemetryManager = new ServerTelemetryManager(
                testTelemetryPayload,
                testCacheManager
            );
            const lastHeaderVal =
                telemetryManager.generateLastRequestHeaderValue();
            expect(lastHeaderVal).toBe(
                `5|${testCacheHits}|${testApiCode},${testCorrelationId}|${testError}|2,1`
            );
        });

        it("Adds a broker error to platform fields", () => {
            const telemetryManager = new ServerTelemetryManager(
                testTelemetryPayload,
                testCacheManager
            );
            telemetryManager.setNativeBrokerErrorCode("platform_broker_error");
            const currHeaderVal =
                telemetryManager.generateCurrentRequestHeaderValue();
            expect(currHeaderVal).toEqual(
                `5|${testApiCode},0,,,|,,broker_error=platform_broker_error`
            );
        });

        it("Does not add broker error code to platform fields", () => {
            const telemetryManager = new ServerTelemetryManager(
                testTelemetryPayload,
                testCacheManager
            );
            const currHeaderVal =
                telemetryManager.generateCurrentRequestHeaderValue();
            expect(currHeaderVal).toEqual(`5|${testApiCode},0,,,|,`);
        });
    });

    describe("clear telemetry cache tests", () => {
        it("Removes telemetry cache entry if all errors were sent to server", () => {
            jest.spyOn(
                ServerTelemetryManager,
                "maxErrorsToSend"
            ).mockReturnValue(1);
            const failures = {
                failedRequests: [testApiCode, testCorrelationId],
                errors: [testError],
                cacheHits: 3,
            };
            testCacheManager.setServerTelemetry(cacheKey, failures);

            expect(testCacheManager.getServerTelemetry(cacheKey)).toEqual(
                failures
            );
            const telemetryManager = new ServerTelemetryManager(
                testTelemetryPayload,
                testCacheManager
            );
            telemetryManager.clearTelemetryCache();
            expect(
                testCacheManager.getServerTelemetry(cacheKey)
            ).toBeUndefined();
        });

        it("Removes partial telemetry data from cache if partial data was sent to server", () => {
            jest.spyOn(
                ServerTelemetryManager,
                "maxErrorsToSend"
            ).mockReturnValue(1);
            const failures = {
                failedRequests: [
                    testApiCode,
                    testCorrelationId,
                    testApiCode,
                    testCorrelationId,
                    testApiCode,
                    testCorrelationId,
                ],
                errors: [testError, "legacy_error_text", testError],
                cacheHits: 3,
            };
            testCacheManager.setServerTelemetry(cacheKey, failures);

            const expectedCacheEntry = {
                failedRequests: [
                    testApiCode,
                    testCorrelationId,
                    testApiCode,
                    testCorrelationId,
                ],
                errors: ["unknown_error", testError],
                cacheHits: 0,
            };

            expect(testCacheManager.getServerTelemetry(cacheKey)).toEqual(
                failures
            );
            const telemetryManager = new ServerTelemetryManager(
                testTelemetryPayload,
                testCacheManager
            );
            telemetryManager.clearTelemetryCache();
            expect(testCacheManager.getServerTelemetry(cacheKey)).toEqual(
                expectedCacheEntry
            );
        });
    });

    describe("maxErrorsToSend tests", () => {
        it("maxErrorsToSend returns a number smaller than length of error array when size limit reached", () => {
            const failures = {
                failedRequests: [] as string[],
                errors: [] as string[],
                cacheHits: 0,
            };

            let dataSize = 0;
            while (dataSize < 4000) {
                failures.failedRequests.push(
                    `${testApiCode}`,
                    testCorrelationId
                );
                failures.errors.push(`${testError}`);
                dataSize +=
                    testApiCode.toString().length +
                    testCorrelationId.toString().length +
                    testError.length;
            }
            // Add a couple more to go over max size
            failures.failedRequests.push(`${testApiCode}`, testCorrelationId);
            failures.errors.push(testError);
            failures.failedRequests.push(`${testApiCode}`, testCorrelationId);
            failures.errors.push(testError);

            expect(
                ServerTelemetryManager.maxErrorsToSend(failures)
            ).toBeLessThan(failures.errors.length);
        });

        it("maxErrorsToSend does not break on null and undefined values", () => {
            const failures = {
                failedRequests: [null, undefined, undefined, null],
                errors: [null, undefined],
                cacheHits: 0,
            };

            // @ts-ignore
            expect(ServerTelemetryManager.maxErrorsToSend(failures)).toBe(2);
        });
    });

    it.each([
        [1, 1, 2],
        [-1, 0, 1],
        [1.5, 0, 1],
        [NaN, 0, 1],
        [Infinity, 0, 1],
        [Number.MAX_SAFE_INTEGER + 1, 0, 1],
        [
            Number.MAX_SAFE_INTEGER,
            Number.MAX_SAFE_INTEGER,
            Number.MAX_SAFE_INTEGER,
        ],
    ])(
        "normalizes the cached count %p before sending or incrementing",
        (cacheHits, normalized, incremented) => {
            testCacheManager.setServerTelemetry(cacheKey, {
                failedRequests: [],
                errors: [],
                cacheHits,
            });
            const manager = new ServerTelemetryManager(
                testTelemetryPayload,
                testCacheManager
            );
            expect(manager.generateLastRequestHeaderValue()).toBe(
                `5|${normalized}|||0,0`
            );
            expect(manager.incrementCacheHits()).toBe(incremented);
            expect(
                testCacheManager.getServerTelemetry(cacheKey)?.cacheHits
            ).toBe(incremented);
        }
    );

    describe("makeExtraSkuString", () => {
        it("Creates empty string from scratch", () => {
            const skus = ServerTelemetryManager.makeExtraSkuString({});
            expect(skus).toEqual("|,|,|,|");
        });

        it("Does not modify input string", () => {
            const skus = ServerTelemetryManager.makeExtraSkuString({
                skus: "test_sku|1.0.0,|,|,|",
            });
            expect(skus).toEqual("test_sku|1.0.0,|,|,|");
        });

        it("Returns invalid input", () => {
            const skus = ServerTelemetryManager.makeExtraSkuString({
                skus: "test_sku|1.0.0,|,|",
                libraryName: "test_lib_name",
                libraryVersion: "1.2.3",
            });
            expect(skus).toEqual("test_sku|1.0.0,|,|");
        });

        it("Adds library and extension info", () => {
            const skus = ServerTelemetryManager.makeExtraSkuString({
                skus: "test_sku|1.0.0,|,test_ext_sku|2.0.0,|",
                libraryName: "test_lib_name",
                libraryVersion: "1.2.3",
                extensionName: "test_ext_name",
                extensionVersion: "5.6.7",
            });
            expect(skus).toEqual("test_lib_name|1.2.3,|,test_ext_name|5.6.7,|");
        });

        it("Updates input string with library info", () => {
            const skus = ServerTelemetryManager.makeExtraSkuString({
                skus: "test_sku|1.0.0,|,test_ext_sku|2.0.0,|",
                libraryName: "test_lib_name",
                libraryVersion: "1.2.3",
            });
            expect(skus).toEqual("test_lib_name|1.2.3,|,test_ext_sku|2.0.0,|");
        });

        it("Updates input string with extension info", () => {
            const skus = ServerTelemetryManager.makeExtraSkuString({
                skus: "test_sku|1.0.0,|,test_ext_sku|2.0.0,|",
                extensionName: "test_ext_name",
                extensionVersion: "5.6.7",
            });
            expect(skus).toEqual("test_sku|1.0.0,|,test_ext_name|5.6.7,|");
        });
    });
});
