/*
 * Copyright (c) Microsoft Corporation. All rights reserved.
 * Licensed under the MIT License.
 */

const { createDefaultPreset } = require("ts-jest");
const tsJestOptions = require("../../shared-configs/jest-config/ts-jest-options.cjs");

module.exports = {
    ...createDefaultPreset(tsJestOptions),
    verbose: true,
    moduleFileExtensions: ["ts", "tsx", "js", "json", "jsx", "node"],
    reporters: ["default", "jest-junit"],
    testMatch: ["<rootDir>/test/**/*.spec.ts"],
    /**
     * "Not a ts-jest issue" but a jest one. Consider vitest?
     *  this morphs "./some/relative/path.js" to "./some/relative/path"
     *  https://github.com/kulshekhar/ts-jest/issues/1057
     */
    moduleNameMapper: {
        "^(\\.\\.?\\/.+)\\.js$": "$1",
    },
    coverageReporters: [["lcov", { projectRoot: "../../" }]],
};
