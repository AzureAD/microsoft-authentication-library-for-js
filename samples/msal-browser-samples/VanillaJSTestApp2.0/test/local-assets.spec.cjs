/*
 * Copyright (c) Microsoft Corporation. All rights reserved.
 * Licensed under the MIT License.
 */
const { spawn } = require("node:child_process");
const { createHash } = require("node:crypto");
const { once } = require("node:events");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const samples = fs
    .readdirSync(path.join(root, "app"))
    .filter((name) =>
        fs.existsSync(path.join(root, "app", name, "index.html"))
    );

describe.each(samples)("%s local UI assets", (sample) => {
    let server;
    let baseUrl;

    beforeAll(async () => {
        server = spawn(
            process.execPath,
            ["server.js", "--port", "0", "--sample", sample],
            { cwd: root, stdio: ["ignore", "pipe", "pipe"] }
        );
        let output = "";
        let timer;
        try {
            baseUrl = await new Promise((resolve, reject) => {
                timer = setTimeout(
                    () => reject(new Error(`Server did not start: ${output}`)),
                    10000
                );
                server.on("error", reject);
                server.on("exit", (code) =>
                    reject(new Error(`Server exited (${code}): ${output}`))
                );
                server.stderr.on("data", (chunk) => {
                    output += chunk;
                });
                server.stdout.on("data", (chunk) => {
                    output += chunk;
                    const match = output.match(/Listening on port (\d+)\.\.\./);
                    if (match) {
                        resolve(`http://127.0.0.1:${match[1]}`);
                    }
                });
            });
        } finally {
            clearTimeout(timer);
        }
    });

    afterAll(async () => {
        if (server && server.exitCode === null && server.signalCode === null) {
            const exited = once(server, "exit");
            server.kill();
            await exited;
        }
    });

    test("serves every UI dependency locally with its original integrity hash", async () => {
        const page = await fetch(baseUrl);
        expect(page.status).toBe(200);
        const html = await page.text();
        expect(html).not.toMatch(
            /(?:cdn\.jsdelivr\.net|code\.jquery\.com|stackpath\.bootstrapcdn\.com)/
        );
        const assets = [
            ...html.matchAll(
                /<(?:script|link)\b[^>]*(?:src|href)="(\/vendor\/[^"]+)"[^>]*>/g
            ),
        ];
        expect(assets).toHaveLength(4);
        for (const [tag, assetUrl] of assets) {
            const response = await fetch(`${baseUrl}${assetUrl}`);
            expect(response.status).toBe(200);
            expect(response.headers.get("content-type")).toMatch(
                assetUrl.endsWith(".css") ? /text\/css/ : /javascript/
            );
            const content = Buffer.from(await response.arrayBuffer());
            const integrity = tag.match(/\bintegrity="([^"]+)"/)[1];
            expect(
                `sha384-${createHash("sha384")
                    .update(content)
                    .digest("base64")}`
            ).toBe(integrity);
        }
    });

    test("does not expose other dependency files under the vendor route", async () => {
        for (const assetUrl of [
            "/vendor/jquery/package.json",
            "/vendor/bootstrap/package.json",
        ]) {
            const response = await fetch(`${baseUrl}${assetUrl}`);
            expect(response.status).toBe(404);
        }
    });
});
