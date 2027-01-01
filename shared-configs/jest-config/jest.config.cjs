/*
 * Copyright (c) Microsoft Corporation. All rights reserved.
 * Licensed under the MIT License.
 */

const path = require("path");
const { createDefaultPreset } = require("ts-jest");
const tsJestOptions = require("./ts-jest-options.cjs");

module.exports = {
    ...createDefaultPreset(tsJestOptions),
    resolver: "ts-jest-resolver",
    reporters: ['default', 'jest-junit'],
    testEnvironment: "jsdom",
    testEnvironmentOptions: {
        url: "https://localhost:8081/index.html"
    },
    collectCoverageFrom: ["src/**/*.ts"],
    collectCoverage: true,
    coverageReporters: [["lcov", { "projectRoot": path.join(__dirname, "../../") }], "json", "html"],
    setupFilesAfterEnv: [path.join(__dirname, "setupGlobals.cjs")],
};
