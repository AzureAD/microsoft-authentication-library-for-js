/*
 * Copyright (c) Microsoft. All rights reserved. Licensed under the MIT license.
 * See LICENSE in the source repository root for complete license information.
 */

const { exec, execFile } = require("child_process");
const { mkdtemp, readFile, rm } = require("fs/promises");
const os = require("os");
const path = require("path");
const { promisify } = require("util");

const execAsync = promisify(exec);
const execFileAsync = promisify(execFile);
const downloads = new Map();

// Checks whether the input is an exact version, optionally with a prerelease suffix.
function isValidVersion(version) {
    return (
        typeof version === "string" &&
        /^(\d+)\.(\d+)\.(\d+)(-[a-zA-Z0-9.-]+)?$/.test(version)
    );
}

// Downloads a published package, reads its browser bundle, and removes temporary files.
async function downloadVersion(version) {
    const directory = await mkdtemp(
        path.join(os.tmpdir(), "msal-browser-version-")
    );
    try {
        const env = { ...process.env };
        if (env.MSAL_NPM_INSTALL_REGISTRY) {
            env.NPM_CONFIG_REGISTRY = env.MSAL_NPM_INSTALL_REGISTRY;
        }

        const { stdout } = await execAsync(
            `npm pack @azure/msal-browser@${version} --ignore-scripts --workspaces=false --json --pack-destination "${directory}"`,
            { cwd: __dirname, env, timeout: 60000 }
        );
        const result = JSON.parse(stdout);
        // npm 12 keys pack output by package name; earlier versions return an array.
        const packed = Array.isArray(result)
            ? result[0]
            : result["@azure/msal-browser"];
        if (
            !packed ||
            packed.name !== "@azure/msal-browser" ||
            packed.version !== version ||
            typeof packed.filename !== "string" ||
            path.basename(packed.filename) !== packed.filename
        ) {
            throw new Error(
                `Unexpected package returned for MSAL Browser ${version}.`
            );
        }

        await execFileAsync(
            "tar",
            [
                "-xzf",
                path.join(directory, packed.filename),
                "-C",
                directory,
                "package/lib/msal-browser.min.js",
            ],
            { timeout: 10000 }
        );

        return await readFile(
            path.join(directory, "package/lib/msal-browser.min.js")
        );
    } finally {
        await rm(directory, { recursive: true, force: true });
    }
}

// Returns a cached or shared download promise for a validated exact version.
function getPublishedVersion(version) {
    if (!isValidVersion(version)) {
        return Promise.reject(
            new Error("An exact MSAL Browser version is required.")
        );
    }

    if (!downloads.has(version)) {
        // Share in-flight downloads, but allow a failed download to be retried.
        downloads.set(
            version,
            downloadVersion(version).catch((error) => {
                downloads.delete(version);
                throw error;
            })
        );
    }
    return downloads.get(version);
}

module.exports = { getPublishedVersion, isValidVersion };
