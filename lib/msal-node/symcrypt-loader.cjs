// Copyright (c) Microsoft Corporation. Licensed under the MIT License.
const fs = require("node:fs");
const path = require("node:path");

exports.loadCompanion = function () {
    // Only consult the installation tree of this MSAL instance, never NODE_PATH or cwd.
    for (const root of module.paths) {
        const dir = path.join(root, "@azure", "msal-node-symcrypt");
        if (!fs.existsSync(dir)) continue;
        try {
            const pkg = JSON.parse(fs.readFileSync(path.join(dir, "package.json")));
            if (pkg.name !== "@azure/msal-node-symcrypt" || pkg.version !== "0.0.0-validation.1") {
                throw new Error("Unrecognized companion version");
            }
            const addon = require(path.join(dir, "index.cjs"));
            if (typeof addon.importSeed !== "function") throw new Error("Invalid companion ABI");
            return addon;
        } catch (cause) {
            throw new Error("Cannot load ML-DSA private key: incompatible SymCrypt companion", { cause });
        }
    }
    throw new Error("Cannot load ML-DSA private key: optional SymCrypt companion is not installed");
};
