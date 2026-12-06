// Copyright (c) Microsoft Corporation. Licensed under the MIT License.
const { join } = require("node:path");
const { createHash } = require("node:crypto");
const { readFileSync } = require("node:fs");
const assets = {
    linux: ["libsymcrypt.so.103.13.0", "3e5f7d6ad1d7740fbce03ba884b6a3b51fc0a815f69715bf946c162619d7b849"],
    win32: ["symcrypt.dll", "55532eb177f309cc68e23e44b58b68f86e0b06cd72405cdb497b53bba09a222a"],
};
if (process.arch !== "x64" || !assets[process.platform]) {
    throw new Error("Unsupported SymCrypt validation platform");
}
const [file, digest] = assets[process.platform];
const dir = join(__dirname, "prebuild", process.platform + "-x64");
if (createHash("sha256").update(readFileSync(join(dir, file))).digest("hex") !== digest) {
    throw new Error("Packaged SymCrypt digest mismatch");
}
const addon = join(dir, "signer.node");
if (createHash("sha256").update(readFileSync(addon)).digest("hex") !== readFileSync(join(dir, "signer.sha256"), "ascii")) {
    throw new Error("Packaged Node-API addon digest mismatch");
}
module.exports = require(addon);
