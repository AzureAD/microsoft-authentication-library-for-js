/*
 * Copyright (c) Microsoft. All rights reserved. Licensed under the MIT license.
 * See LICENSE in the source repository root for complete license information.
 */

const assert = require("node:assert/strict");
const { spawn, execFile } = require("node:child_process");
const { createHash } = require("node:crypto");
const fs = require("node:fs/promises");
const http = require("node:http");
const os = require("node:os");
const path = require("node:path");
const { after, before, test } = require("node:test");
const { promisify } = require("node:util");
const vm = require("node:vm");
const { getPublishedVersion } = require("../published-versions");

const execFileAsync = promisify(execFile);
const sampleDirectory = path.resolve(__dirname, "..");
const downloads = new Map();
const failNextDownload = new Set();
const originalEnv = { ...process.env };
let directory;
let registry;
let sample;
let sampleUrl;
let output = "";

function listen(server) {
    return new Promise((resolve) => {
        server.listen(0, "127.0.0.1", () => {
            resolve(`http://127.0.0.1:${server.address().port}`);
        });
    });
}

async function switchVersion(body) {
    const response = await fetch(`${sampleUrl}/api/version/switch`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
    });
    return { status: response.status, body: await response.json() };
}

function deferred() {
    let resolve;
    const promise = new Promise((complete) => {
        resolve = complete;
    });
    return { promise, resolve };
}

async function versionServer({
    metadataReady = Promise.resolve(),
    bundleReady = Promise.resolve(),
    bundleStarted = () => {},
} = {}) {
    const metadata = {
        latest: "5.31.0",
        "latest-v4": "4.30.0",
        "latest-v3": "3.30.0",
    };
    const routes = new Map();
    const app = {
        engine() {},
        set() {},
        use() {},
        listen() {},
        get(route, handler) {
            routes.set(`GET ${route}`, handler);
        },
        post(route, ...handlers) {
            routes.set(`POST ${route}`, handlers.at(-1));
        },
    };
    const exec = () => {
        throw new Error("Expected promisified npm command");
    };
    exec[promisify.custom] = async (command) => {
        await metadataReady;
        const key = command.includes("@4")
            ? "latest-v4"
            : command.includes("@3")
            ? "latest-v3"
            : "latest";
        const version = metadata[key];
        return {
            stdout: key === "latest" ? version : JSON.stringify([version]),
        };
    };
    let now = Date.now();
    const source = await fs.readFile(
        path.join(sampleDirectory, "server.js"),
        "utf8"
    );
    vm.runInNewContext(source, {
        __dirname: sampleDirectory,
        require(id) {
            if (id === "express") {
                return Object.assign(() => app, {
                    static() {},
                    json() {},
                });
            }
            if (id === "child_process") return { exec };
            if (id === "dotenv") return { config() {} };
            if (id === "./published-versions") {
                return {
                    ...require("../published-versions"),
                    async getPublishedVersion(version) {
                        bundleStarted();
                        await bundleReady;
                        return Buffer.from(version);
                    },
                };
            }
            return require(id);
        },
        process: {
            env: {
                CLIENT_ID: "fixture-client",
                AUTHORITY: "https://login.microsoftonline.com/fixture",
                REDIRECT_URI: "http://localhost:3000",
                POST_LOGOUT_REDIRECT_URI: "http://localhost:3000",
            },
        },
        console: { log() {}, warn() {}, error() {} },
        Date: class extends Date {
            static now() {
                return now;
            }
        },
    });
    return {
        metadata,
        expireMetadata() {
            now += 10 * 60 * 1000;
        },
        async request(method, route, body = {}) {
            let result;
            await routes.get(`${method} ${route}`)(
                { body, query: {} },
                {
                    json(value) {
                        result = value;
                    },
                    render(view, value) {
                        result = value;
                    },
                }
            );
            return result;
        },
    };
}

before(async () => {
    directory = await fs.mkdtemp(path.join(os.tmpdir(), "msal-version-test-"));
    const fixture = path.join(directory, "fixture");
    await fs.mkdir(path.join(fixture, "package", "lib"), { recursive: true });

    const versions = [
        "5.31.0",
        "4.29.0",
        "4.30.0",
        "3.29.0",
        "3.30.0",
        "5.7.0",
        "5.7.1",
        "5.7.2",
        "5.7.3",
        "5.7.4",
        "5.8.0-beta.1",
    ];
    const packages = new Map();
    for (const version of versions) {
        await fs.writeFile(
            path.join(fixture, "package", "package.json"),
            JSON.stringify({ name: "@azure/msal-browser", version })
        );
        await fs.writeFile(
            path.join(fixture, "package", "lib", "msal-browser.min.js"),
            `globalThis.fixtureMsalVersion = "${version}";`
        );
        const archive = path.join(directory, `${version}.tgz`);
        await execFileAsync("tar", [
            "-czf",
            archive,
            "-C",
            fixture,
            version === "5.7.4" ? "package/package.json" : "package",
        ]);
        packages.set(version, await fs.readFile(archive));
    }

    let registryUrl;
    registry = http.createServer((request, response) => {
        response.setHeader("cache-control", "no-store");
        if (request.headers.authorization !== "Bearer fixture-token") {
            response.writeHead(401).end();
            return;
        }

        if (decodeURIComponent(request.url) === "/@azure/msal-browser") {
            response.setHeader("content-type", "application/json");
            response.end(
                JSON.stringify({
                    name: "@azure/msal-browser",
                    "dist-tags": { latest: "5.31.0" },
                    versions: Object.fromEntries(
                        versions.map((version) => {
                            const archive = packages.get(version);
                            return [
                                version,
                                {
                                    name: "@azure/msal-browser",
                                    version,
                                    dist: {
                                        tarball: `${registryUrl}/tarballs/${version}.tgz`,
                                        integrity: `sha512-${createHash(
                                            "sha512"
                                        )
                                            .update(archive)
                                            .digest("base64")}`,
                                    },
                                },
                            ];
                        })
                    ),
                })
            );
            return;
        }

        const version = /^\/tarballs\/(.+)\.tgz$/.exec(request.url)?.[1];
        if (version) {
            downloads.set(version, (downloads.get(version) || 0) + 1);
        }
        if (failNextDownload.delete(version) || !packages.has(version)) {
            response.writeHead(404).end();
            return;
        }
        response.end(packages.get(version));
    });
    registryUrl = await listen(registry);

    const userconfig = path.join(directory, "npmrc");
    await fs.writeFile(
        userconfig,
        `//127.0.0.1:${registry.address().port}/:_authToken=fixture-token\n`
    );
    Object.assign(process.env, {
        NPM_CONFIG_REGISTRY: "http://127.0.0.1:1",
        MSAL_NPM_INSTALL_REGISTRY: registryUrl,
        NPM_CONFIG_USERCONFIG: userconfig,
        NPM_CONFIG_CACHE: path.join(directory, "npm-cache"),
    });

    const portReservation = http.createServer();
    sampleUrl = await listen(portReservation);
    const port = portReservation.address().port;
    await new Promise((resolve) => portReservation.close(resolve));
    sample = spawn(process.execPath, ["server.js"], {
        cwd: sampleDirectory,
        env: {
            ...process.env,
            PORT: String(port),
            HTTPS: "false",
            CLIENT_ID: "fixture-client",
            AUTHORITY: "https://login.microsoftonline.com/fixture-tenant",
            REDIRECT_URI: sampleUrl,
            POST_LOGOUT_REDIRECT_URI: sampleUrl,
        },
        stdio: ["ignore", "pipe", "pipe"],
    });
    sample.stdout.on("data", (chunk) => {
        output += chunk;
    });
    sample.stderr.on("data", (chunk) => {
        output += chunk;
    });

    for (let attempt = 0; attempt < 100; attempt++) {
        if (sample.exitCode !== null) {
            throw new Error(`Sample exited unexpectedly: ${output}`);
        }
        try {
            const response = await fetch(sampleUrl);
            if (response.ok) return;
        } catch (error) {
            if (error.cause?.code !== "ECONNREFUSED") throw error;
        }
        await new Promise((resolve) => setTimeout(resolve, 100));
    }
    throw new Error(`Sample did not start: ${output}`);
});

after(async () => {
    if (sample && sample.exitCode === null) {
        const exited = new Promise((resolve) => sample.once("exit", resolve));
        sample.kill();
        await exited;
    }
    if (registry) {
        registry.closeAllConnections();
        await new Promise((resolve) => registry.close(resolve));
    }
    for (const key of Object.keys(process.env)) {
        if (!(key in originalEnv)) delete process.env[key];
    }
    Object.assign(process.env, originalEnv);
    if (directory) await fs.rm(directory, { recursive: true, force: true });
});

test("downloads an arbitrary custom version only when selected and serves it locally", async () => {
    assert.equal(downloads.size, 0);
    const result = await switchVersion({
        version: "custom",
        customVersion: "5.7.0",
    });
    assert.equal(result.status, 200, JSON.stringify(result.body));
    assert.equal(
        result.body.current.path,
        "/lib/msal-browser-versions/5.7.0/msal-browser.min.js"
    );
    const bundle = await fetch(`${sampleUrl}${result.body.current.path}`);
    assert.match(bundle.headers.get("content-type"), /javascript/);
    assert.match(await bundle.text(), /fixtureMsalVersion = "5.7.0"/);
    const page = await (await fetch(sampleUrl)).text();
    assert.match(
        page,
        /src="\/lib\/msal-browser-versions\/5\.7\.0\/msal-browser\.min\.js"/
    );
    assert.doesNotMatch(page, /cdn\.jsdelivr\.net/);
    assert.equal(downloads.get("5.7.0"), 1);
});

test("shares simultaneous downloads and reuses the cached exact version", async () => {
    const bundles = await Promise.all([
        getPublishedVersion("5.7.1"),
        getPublishedVersion("5.7.1"),
        getPublishedVersion("5.7.1"),
    ]);
    assert.match(bundles[0].toString(), /"5.7.1"/);
    assert.deepEqual(bundles[0], bundles[1]);
    await getPublishedVersion("5.7.1");
    assert.equal(downloads.get("5.7.1"), 1);
});

test("resolves latest, v4 and v3 to distinct published bundles", async () => {
    for (const [selection, version] of [
        ["latest", "5.31.0"],
        ["latest-v4", "4.30.0"],
        ["latest-v3", "3.30.0"],
    ]) {
        const result = await switchVersion({ version: selection });
        assert.equal(result.status, 200, JSON.stringify(result.body));
        assert.equal(
            result.body.current.path,
            `/lib/msal-browser-versions/${version}/msal-browser.min.js`
        );
        const bundle = await (
            await fetch(`${sampleUrl}${result.body.current.path}`)
        ).text();
        assert.match(bundle, new RegExp(`"${version.replaceAll(".", "\\.")}"`));
    }
});

test("supports a custom prerelease version", async () => {
    const result = await switchVersion({
        version: "custom",
        customVersion: "5.8.0-beta.1",
    });
    assert.equal(result.status, 200, JSON.stringify(result.body));
    const bundle = await (
        await fetch(`${sampleUrl}${result.body.current.path}`)
    ).text();
    assert.match(bundle, /"5.8.0-beta.1"/);
});

test("rejects malformed or missing versions without downloading", async () => {
    const count = downloads.size;
    for (const customVersion of [
        "latest",
        "../5.7.0",
        "5.7.0 && echo invalid",
    ]) {
        const result = await switchVersion({
            version: "custom",
            customVersion,
        });
        assert.equal(result.status, 400);
        await assert.rejects(
            getPublishedVersion(customVersion),
            /exact MSAL Browser version/
        );
    }
    assert.equal((await switchVersion({ version: "custom" })).status, 400);
    assert.equal((await switchVersion({ version: "constructor" })).status, 400);
    assert.equal(downloads.size, count);
});

test("reports a download failure, keeps the selected version and allows retry", async () => {
    const previous = await (await fetch(`${sampleUrl}/api/version`)).json();
    failNextDownload.add("5.7.2");
    const failed = await switchVersion({
        version: "custom",
        customVersion: "5.7.2",
    });
    assert.equal(failed.status, 404, JSON.stringify(failed.body));
    assert.match(failed.body.message, /configured npm registry/);
    const unchanged = await (await fetch(`${sampleUrl}/api/version`)).json();
    assert.equal(unchanged.current, previous.current);
    assert.equal(Object.hasOwn(unchanged.available, "custom-5.7.2"), false);
    const retried = await switchVersion({
        version: "custom",
        customVersion: "5.7.2",
    });
    assert.equal(retried.status, 200, JSON.stringify(retried.body));
    assert.equal(downloads.get("5.7.2"), 2);
});

test("reports bundle download failures as HTTP errors and retries on the next request", async () => {
    failNextDownload.add("5.7.3");
    const url = `${sampleUrl}/lib/msal-browser-versions/5.7.3/msal-browser.min.js`;
    const failed = await fetch(url);
    assert.equal(failed.status, 502);
    assert.match(await failed.text(), /configured npm registry/);
    const retried = await fetch(url);
    assert.equal(retried.status, 200);
    assert.match(await retried.text(), /"5.7.3"/);
    assert.equal(downloads.get("5.7.3"), 2);
});

test("switches back to local builds without fetching published packages", async () => {
    const counts = [...downloads];
    for (const version of ["local", "local-debug"]) {
        const result = await switchVersion({ version });
        assert.equal(result.status, 200);
        assert.match(result.body.current.path, /^\/lib\/msal-browser\//);
    }
    assert.deepEqual([...downloads], counts);
});

test("does not switch versions when the package lacks a browser bundle", async () => {
    const previous = await (await fetch(`${sampleUrl}/api/version`)).json();
    const result = await switchVersion({
        version: "custom",
        customVersion: "5.7.4",
    });
    assert.equal(result.status, 502, JSON.stringify(result.body));
    const selected = await (await fetch(`${sampleUrl}/api/version`)).json();
    assert.equal(selected.current, previous.current);
    assert.equal(Object.hasOwn(selected.available, "custom-5.7.4"), false);
});

test("an early latest switch keeps the resolved name and v5 redirect URI", async () => {
    const metadata = deferred();
    const bundle = deferred();
    const started = deferred();
    const server = await versionServer({
        metadataReady: metadata.promise,
        bundleReady: bundle.promise,
        bundleStarted: started.resolve,
    });
    const switching = server.request("POST", "/api/version/switch", {
        version: "latest",
    });
    metadata.resolve();
    await started.promise;
    await server.request("POST", "/api/version/refresh");
    bundle.resolve();
    const result = await switching;
    assert.equal(result.current.name, "Latest (v5.31.0)");
    assert.equal(
        result.current.path,
        "/lib/msal-browser-versions/5.31.0/msal-browser.min.js"
    );
    const page = await server.request("GET", "/");
    assert.equal(page.envConfig.REDIRECT_URI, "http://localhost:3000/redirect");
});

test("metadata refresh preserves the selected exact bundle until the next switch", async () => {
    const server = await versionServer();
    await server.request("POST", "/api/version/switch", { version: "latest" });
    server.metadata.latest = "5.32.0";
    server.metadata["latest-v4"] = "4.31.0";
    server.expireMetadata();
    const refreshed = await server.request("POST", "/api/version/refresh");
    assert.equal(refreshed.version.info.name, "Latest (v5.31.0)");
    assert.equal(
        refreshed.version.info.path,
        "/lib/msal-browser-versions/5.31.0/msal-browser.min.js"
    );
    assert.equal(
        refreshed.version.available.latest.name,
        refreshed.version.info.name
    );
    assert.equal(
        refreshed.version.available["latest-v4"].name,
        "Latest v4.x (v4.31.0)"
    );
    assert.equal(
        refreshed.version.available["latest-v4"].path,
        "/lib/msal-browser-versions/4.31.0/msal-browser.min.js"
    );
    const page = await server.request("GET", "/");
    assert.equal(page.envConfig.version.info.name, "Latest (v5.31.0)");
    const local = await server.request("POST", "/api/version/switch", {
        version: "local",
    });
    assert.equal(local.previous.name, "Latest (v5.31.0)");
    const latest = await server.request("POST", "/api/version/switch", {
        version: "latest",
    });
    assert.equal(latest.current.name, "Latest (v5.32.0)");
    assert.equal(
        latest.current.path,
        "/lib/msal-browser-versions/5.32.0/msal-browser.min.js"
    );
});

for (const fails of [false, true]) {
    test(`Jest setup ${
        fails
            ? "stops on unit-test failure"
            : "runs unit tests before shared server setup"
    }`, async () => {
        const events = [];
        const globalConfig = { rootDir: sampleDirectory };
        const projectConfig = { displayName: "ExpressSample" };
        const failure = new Error("Unit-test fixture failure");
        const setupModule = { exports: {} };
        const source = await fs.readFile(
            path.join(__dirname, "jestSetup.cjs"),
            "utf8"
        );
        vm.runInNewContext(source, {
            __dirname,
            module: setupModule,
            process,
            require(id) {
                if (id === "child_process") {
                    return {
                        execFileSync(executable, args, options) {
                            events.push("unit");
                            assert.equal(executable, process.execPath);
                            assert.equal(args[0], "--test");
                            assert.equal(
                                args[1],
                                path.join(
                                    __dirname,
                                    "published-versions.test.cjs"
                                )
                            );
                            assert.equal(options.stdio, "inherit");
                            if (fails) throw failure;
                        },
                    };
                }
                if (
                    id ===
                    "../../../e2eTestUtils/jest-puppeteer-utils/jestSetup"
                ) {
                    return async (receivedGlobal, receivedProject) => {
                        assert.equal(receivedGlobal, globalConfig);
                        assert.equal(receivedProject, projectConfig);
                        events.push("server");
                    };
                }
                return require(id);
            },
        });
        const result = setupModule.exports(globalConfig, projectConfig);
        if (fails) {
            await assert.rejects(result, (error) => error === failure);
            assert.deepEqual(events, ["unit"]);
        } else {
            await result;
            assert.deepEqual(events, ["unit", "server"]);
        }
    });
}
