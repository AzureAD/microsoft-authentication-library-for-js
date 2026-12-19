/*
 * Copyright (c) Microsoft Corporation. All rights reserved.
 * Licensed under the MIT License.
 */

export { SignedHttpRequest, ShrOptions } from "./crypto/SignedHttpRequest.js";
export { BrowserApiId } from "./telemetry/server/TelemetryApiId.js";
export { CustomAuthApiId } from "./telemetry/server/CustomAuthApiId.js";
export { JoseHeader } from "./crypto/JoseHeader.js";
export { ExternalTokenResponse } from "./response/ExternalTokenResponse.js";
export {
    IPerformanceClient,
    PerformanceCallbackFunction,
    InProgressPerformanceEvent,
} from "./telemetry/performance/IPerformanceClient.js";
export {
    IntFields,
    PerformanceEvent,
    PerformanceEventStatus,
    SubMeasurement,
} from "./telemetry/performance/PerformanceEvent.js";
export * as PerformanceEvents from "./telemetry/performance/PerformanceEvents.js";
export { IPerformanceMeasurement } from "./telemetry/performance/IPerformanceMeasurement.js";
export { PerformanceClient } from "./telemetry/performance/PerformanceClient.js";
export { StubPerformanceClient } from "./telemetry/performance/StubPerformanceClient.js";

export { PopTokenGenerator } from "./crypto/PopTokenGenerator.js";
export {
    DpopProofGenerator,
    normalizeDpopResourceRequestContext,
} from "./crypto/DpopProofGenerator.js";
export type { DpopResourceRequestContext } from "./crypto/DpopProofGenerator.js";
