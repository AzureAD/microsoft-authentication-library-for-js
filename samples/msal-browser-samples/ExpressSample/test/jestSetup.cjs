/*
 * Copyright (c) Microsoft. All rights reserved. Licensed under the MIT license.
 * See LICENSE in the source repository root for complete license information.
 */

const { execFileSync } = require("child_process");
const path = require("path");
const sharedSetup = require("../../../e2eTestUtils/jest-puppeteer-utils/jestSetup");

module.exports = async (globalConfig, projectConfig) => {
    execFileSync(
        process.execPath,
        ["--test", path.join(__dirname, "published-versions.test.cjs")],
        { stdio: "inherit" }
    );
    await sharedSetup(globalConfig, projectConfig);
};
