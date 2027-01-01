/*
 * Copyright (c) Microsoft Corporation. All rights reserved.
 * Licensed under the MIT License.
 */

const jestConfig = require("../../shared-configs/jest-config/jest.config.cjs");

module.exports = {
    ...jestConfig,
    setupFilesAfterEnv: [
        ...jestConfig.setupFilesAfterEnv,
        "./test/utils/BridgeSetup.ts",
    ],
};
