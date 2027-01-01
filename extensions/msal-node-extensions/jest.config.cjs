/*
 * Copyright (c) Microsoft Corporation. All rights reserved.
 * Licensed under the MIT License.
 */

const jestConfig = require("../../shared-configs/jest-config/jest.config.cjs");
const { createDefaultPreset } = require("ts-jest");
const tsJestOptions = require("../../shared-configs/jest-config/ts-jest-options.cjs");

module.exports = {
    ...jestConfig,
    ...createDefaultPreset({
        ...tsJestOptions,
        // Mock import.meta.url in DPAPI because Jest's ESM support is experimental.
        diagnostics: {
            ignoreCodes: [1343],
        },
        astTransformers: {
            before: [
                {
                    path: "ts-jest-mock-import-meta",
                    options: {
                        metaObjectReplacement: {
                            url: "http://localhost:3000",
                        },
                    },
                },
            ],
        },
    }),
    testEnvironment: "node",
};
