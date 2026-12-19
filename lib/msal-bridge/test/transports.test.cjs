const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { ESLint } = require("eslint");
const api = require("../dist/index.cjs");
const init = {
    messageType: "NestedAppAuthRequest",
    requestId: "1",
    method: "GetInitContext",
};
const request = JSON.stringify(init);
const reply = {
    messageType: "NestedAppAuthResponse",
    requestId: "1",
    success: true,
};
const response = (requestId) => JSON.stringify({ ...reply, requestId });

function webviewWindow() {
    const sent = [];
    const listeners = new Set();
    const webview = {
        postMessage(message) {
            sent.push(message);
        },
        addEventListener(name, listener) {
            assert.equal(name, "message");
            listeners.add(listener);
        },
        removeEventListener(name, listener) {
            assert.equal(name, "message");
            listeners.delete(listener);
        },
    };
    return {
        window: { chrome: { webview } },
        sent,
        listeners,
        receive(data) {
            for (const listener of [...listeners]) listener({ data });
        },
    };
}

test("exact public runtime exports, no legacy API", () => {
    assert.deepEqual(
        Object.keys(api).sort(),
        [
            "DefaultNestedAppAuthBridge",
            "NESTED_APP_AUTH_HANDLER_NAME",
            "WKWebViewTransport",
            "WebView2Transport",
            "createNestedAppAuthTransport",
            "installNestedAppAuthBridge",
        ].sort()
    );
    assert.equal(api.NESTED_APP_AUTH_HANDLER_NAME, "nestedAppAuth");
});

test("public declarations retain host selection without host metadata", () => {
    const report = readFileSync(
        require.resolve("../apiReview/msal-bridge.api.md"),
        "utf8"
    );
    assert.doesNotMatch(report, /readonly host\b/);
    assert.match(report, /host\?: NestedAppAuthHost;/);
    assert.doesNotMatch(report, /NestedAppAuthMessageEvent/);
    assert.match(
        report,
        /NestedAppAuthMessageListener = \(message: string\) => void;/
    );
});

test("release-generated metadata is excluded from lint without excluding authored source", async () => {
    const eslint = new ESLint({ cwd: path.resolve(__dirname, "..") });
    const metadata = [
        "/* eslint-disable header/header */",
        'export const name = "@azure/msal-bridge";',
        'export const version = "0.1.0";',
        "",
    ].join("\n");
    const results = await eslint.lintText(metadata, {
        filePath: path.resolve(__dirname, "../src/packageMetadata.ts"),
        warnIgnored: false,
    });
    assert.deepEqual(results, []);
    assert.equal(
        await eslint.isPathIgnored(path.resolve(__dirname, "../src/index.ts")),
        false
    );
});

test("WebView2 rejects invalid envelopes but ignores unrelated typed host events", () => {
    const context = webviewWindow();
    const bridge = api.installNestedAppAuthBridge({ window: context.window });
    const received = [];
    bridge.addEventListener("message", (message) => received.push(message));
    for (const message of [
        "not-json",
        "{",
        "",
        "null",
        "[1]",
        '{"unrecognized":true}',
    ]) {
        assert.throws(() => bridge.postMessage(message));
        assert.throws(() => context.receive(message));
    }
    context.receive({ type: "resize" });
    for (const invalid of [
        null,
        { type: "resize", requestId: "1" },
        { type: "NestedAppAuthResponse" },
        { ...reply, requestId: " " },
        { ...reply, success: 0 },
        { ...reply, success: false },
    ]) {
        assert.throws(() => context.receive(invalid), /Invalid NAA/);
    }
    assert.deepEqual(received, []);
    assert.deepEqual(context.sent, []);
    const failure = {
        ...reply,
        success: false,
        error: { status: "unavailable" },
    };
    context.receive(failure);
    assert.deepEqual(received, [JSON.stringify(failure)]);
    assert.equal("host" in bridge, false);
    bridge.dispose();
    assert.equal(context.listeners.size, 0);
});

test("token requests require mandatory fields and preserve extension data", () => {
    const context = webviewWindow();
    const bridge = api.installNestedAppAuthBridge({ window: context.window });
    const tokenParams = { clientId: "client", scope: "", correlationId: "id" };
    for (const method of ["GetToken", "GetTokenPopup"]) {
        const packet = { ...init, method, tokenParams, extension: 1 };
        for (const invalid of [
            { method: "unknown" },
            { requestId: " " },
            { messageType: "other" },
            { tokenParams: null },
            ...["clientId", "scope", "correlationId"].map((key) => ({
                tokenParams: { ...tokenParams, [key]: null },
            })),
        ]) {
            assert.throws(
                () =>
                    bridge.postMessage(
                        JSON.stringify({ ...packet, ...invalid })
                    ),
                /Invalid NAA/
            );
        }
        const serialized = JSON.stringify(packet, null, 2);
        bridge.postMessage(serialized);
        assert.equal(context.sent.shift(), serialized);
    }
    bridge.dispose();
});

test("recursive startup cleans up partial state and permits retry", () => {
    const window = {};
    let disposed = false;
    const transport = {
        start() {
            api.installNestedAppAuthBridge({ window, transport });
        },
        dispose() {
            disposed = true;
        },
        postMessage() {},
    };
    assert.throws(
        () => api.installNestedAppAuthBridge({ window, transport }),
        /in progress/
    );
    assert.equal(disposed, true);
    assert.equal(window.nestedAppAuthBridge, undefined);
    api.installNestedAppAuthBridge({
        window,
        transport: { ...transport, start() {} },
    }).dispose();
});

test("disconnect, send failure and disposal notify once and ignore retained callbacks", () => {
    for (const cause of ["disconnect", "send", "dispose"]) {
        let deliver, disconnect;
        const failure = new Error("host unavailable");
        const bridge = new api.DefaultNestedAppAuthBridge({
            start(message, closed) {
                deliver = message;
                disconnect = closed;
            },
            postMessage() {
                throw failure;
            },
            dispose() {},
        });
        const events = [];
        bridge.subscribeConnectionState(() => events.push("removed"))();
        bridge.subscribeConnectionState((event) => events.push(event));
        if (cause === "send")
            assert.throws(() => bridge.postMessage(request), failure);
        if (cause === "disconnect") disconnect(failure);
        bridge.dispose();
        disconnect(failure);
        deliver("stale");
        assert.deepEqual(events, [
            cause === "dispose"
                ? { state: "disposed", error: undefined }
                : { state: "disconnected", error: failure },
        ]);
    }
});

test("auto detection prefers WKWebView and supports custom handler names and explicit hosts", () => {
    const context = webviewWindow();
    const sent = [];
    context.window.webkit = {
        messageHandlers: {
            custom: {
                postMessage(message) {
                    sent.push(message);
                },
            },
        },
    };
    const transport = api.createNestedAppAuthTransport(
        context.window,
        "auto",
        "custom"
    );
    assert.ok(transport instanceof api.WKWebViewTransport);
    assert.equal("host" in transport, false);
    const bridge = api.installNestedAppAuthBridge({
        window: context.window,
        handlerName: "custom",
    });
    const received = [];
    bridge.addEventListener("message", (message) => received.push(message));
    bridge.postMessage(request);
    bridge.__dispatch(reply);
    assert.deepEqual(sent, [request]);
    assert.deepEqual(received, [JSON.stringify(reply)]);
    assert.ok(
        api.createNestedAppAuthTransport(context.window, "webview2") instanceof
            api.WebView2Transport
    );
    assert.throws(
        () => new api.WKWebViewTransport(context.window),
        /nestedAppAuth.*unavailable/
    );
    assert.throws(
        () => new api.WebView2Transport({}),
        /WebView2 host messaging is unavailable/
    );
    assert.throws(() => api.createNestedAppAuthTransport({}), /No supported/);
    context.window.webkit.messageHandlers.nestedAppAuth =
        context.window.webkit.messageHandlers.custom;
    assert.ok(
        api.createNestedAppAuthTransport(context.window) instanceof
            api.WKWebViewTransport
    );
    bridge.dispose();
});

test("host-free transport supports installation and construction and preserves method receiver", () => {
    const transport = {
        sent: [],
        disposed: 0,
        start(callback) {
            this.receive = callback;
        },
        postMessage(message) {
            this.sent.push(message);
        },
        dispose() {
            this.disposed++;
        },
    };
    const bridge = api.installNestedAppAuthBridge({
        window: {},
        host: "wkwebview",
        transport,
    });
    assert.equal("host" in bridge, false);
    assert.equal("host" in transport, false);
    const received = [];
    bridge.addEventListener("message", (message) => received.push(message));
    bridge.postMessage(request);
    transport.receive(response("world"));
    assert.deepEqual(transport.sent, [request]);
    assert.deepEqual(received, [response("world")]);
    bridge.dispose();
    bridge.dispose();
    assert.equal(transport.disposed, 1);
    const direct = new api.DefaultNestedAppAuthBridge(transport);
    direct.addEventListener("message", (message) => received.push(message));
    direct.postMessage(request);
    transport.receive(response("direct response"));
    assert.deepEqual(transport.sent, [request, request]);
    assert.deepEqual(received, [
        response("world"),
        response("direct response"),
    ]);
    assert.equal("host" in direct, false);
    direct.dispose();
    assert.equal(transport.disposed, 2);
});

test("listeners are deduplicated, removable, snapshotted, and exception-isolated", () => {
    const context = webviewWindow();
    const bridge = api.installNestedAppAuthBridge({ window: context.window });
    const received = [];
    const listener = (message) => received.push(message);
    bridge.addEventListener("message", () => {
        throw new Error("subscriber failure");
    });
    bridge.addEventListener("message", listener);
    bridge.addEventListener("message", listener);
    const last = () => received.push("last");
    bridge.addEventListener("message", () =>
        bridge.removeEventListener("message", last)
    );
    bridge.addEventListener("message", last);
    context.receive(response("one"));
    context.receive(response("two"));
    bridge.removeEventListener("message", listener);
    context.receive(response("three"));
    assert.deepEqual(received, [response("one"), "last", response("two")]);
    bridge.dispose();
});

test("unsupported event names do not add or remove message listeners", () => {
    const context = webviewWindow();
    const bridge = api.installNestedAppAuthBridge({ window: context.window });
    const received = [];
    const listener = (message) => received.push(message);
    try {
        bridge.addEventListener("other", listener);
        context.receive(response("ignored"));
        assert.deepEqual(received, []);
        bridge.addEventListener("message", listener);
        bridge.removeEventListener("other", listener);
        context.receive(response("delivered"));
        bridge.removeEventListener("message", listener);
        context.receive(response("removed"));
        assert.deepEqual(received, [response("delivered")]);
    } finally {
        bridge.dispose();
    }
});

test("dispatch delivers the original string to each listener", () => {
    const context = webviewWindow();
    const bridge = api.installNestedAppAuthBridge({ window: context.window });
    const received = [];
    bridge.addEventListener("message", (message) => {
        received.push(message.replace("original", "changed"));
    });
    bridge.addEventListener("message", (message) => {
        received.push(message);
    });
    try {
        context.receive({ ...reply, requestId: "original" });
        assert.deepEqual(received, [
            JSON.stringify({ ...reply, requestId: "changed" }),
            JSON.stringify({ ...reply, requestId: "original" }),
        ]);
    } finally {
        bridge.dispose();
    }
});

test("disposal during dispatch preserves the current listener snapshot only", () => {
    const context = webviewWindow();
    const bridge = api.installNestedAppAuthBridge({ window: context.window });
    const received = [];
    bridge.addEventListener("message", (message) => {
        received.push(`disposing:${message}`);
        bridge.dispose();
    });
    bridge.addEventListener("message", (message) =>
        received.push(`last:${message}`)
    );
    context.receive(response("one"));
    context.receive(response("two"));
    assert.deepEqual(received, [
        "disposing:" + response("one"),
        "last:" + response("one"),
    ]);
    assert.equal(context.listeners.size, 0);
    assert.throws(() => bridge.__dispatch(response("three")), /disposed/);
    bridge.dispose();
});

test("size defaults, boundaries, serialization errors, and invalid limits match baseline", () => {
    const context = webviewWindow();
    for (const limit of [
        0,
        -1,
        1.5,
        NaN,
        Infinity,
        Number.MAX_SAFE_INTEGER + 1,
    ]) {
        assert.throws(
            () =>
                new api.DefaultNestedAppAuthBridge(
                    api.createNestedAppAuthTransport(context.window),
                    limit
                ),
            /positive integer/
        );
    }
    assert.equal(context.listeners.size, 0);
    const bridge = api.installNestedAppAuthBridge({
        window: context.window,
        maxMessageLength: request.length,
    });
    bridge.postMessage(request);
    assert.throws(() => bridge.postMessage(request + " "), /exceeds/);
    assert.throws(() => bridge.__dispatch(request + " "), /exceeds/);
    for (const message of [undefined, () => {}, Symbol("x")]) {
        assert.throws(() => bridge.__dispatch(message), /not serializable/);
    }
    const cyclic = {};
    cyclic.self = cyclic;
    assert.throws(() => bridge.__dispatch(cyclic), TypeError);
    assert.throws(() => bridge.__dispatch(1n), TypeError);
    bridge.dispose();
    const defaults = api.installNestedAppAuthBridge({
        window: webviewWindow().window,
    });
    defaults.postMessage(request.padEnd(1024 * 1024));
    assert.throws(
        () => defaults.postMessage("x".repeat(1024 * 1024 + 1)),
        /exceeds 1048576 characters/
    );
    defaults.dispose();
});

test("installation preserves the same bridge and listeners for the document lifetime", () => {
    const context = webviewWindow();
    const first = api.installNestedAppAuthBridge({ window: context.window });
    const received = [];
    first.addEventListener("message", (message) => received.push(message));
    assert.equal(
        api.installNestedAppAuthBridge({
            window: context.window,
            replaceExisting: true,
            host: "wkwebview",
        }),
        first
    );
    assert.equal(context.listeners.size, 1);
    first.postMessage(request);
    context.receive(reply);
    assert.deepEqual(received, [JSON.stringify(reply)]);
    first.dispose();
    assert.equal(context.listeners.size, 0);
    assert.equal(
        api.installNestedAppAuthBridge({ window: context.window }),
        first
    );
    assert.throws(() => first.postMessage(request), /disposed/);
});

test("installation reuses a host bridge without requiring lifecycle methods", () => {
    const context = webviewWindow();
    const host = {
        postMessage() {},
        addEventListener() {},
        removeEventListener() {},
    };
    context.window.nestedAppAuthBridge = host;
    assert.equal(
        api.installNestedAppAuthBridge({ window: context.window }),
        host
    );
    assert.equal(context.listeners.size, 0);
});

test("WebView2 transport restart removes the previous subscription", () => {
    const context = webviewWindow();
    const transport = new api.WebView2Transport(context.window);
    const received = [];
    transport.start((message) => received.push(`old:${message}`));
    transport.start((message) => received.push(`new:${message}`));
    assert.equal(context.listeners.size, 1);
    context.receive("value");
    assert.deepEqual(received, ["new:value"]);
    transport.dispose();
    transport.dispose();
    assert.equal(context.listeners.size, 0);
});

test("browser IIFE exposes NestedAppAuthBridge and automatically installs for either host", () => {
    const source = readFileSync(
        require.resolve("../dist/msal-bridge.js"),
        "utf8"
    );
    for (const host of ["webview2", "wkwebview"]) {
        const context = webviewWindow();
        if (host === "wkwebview")
            context.window.webkit = {
                messageHandlers: {
                    nestedAppAuth: {
                        postMessage(message) {
                            context.sent.push(message);
                        },
                    },
                },
            };
        const sandbox = vm.createContext({ window: context.window });
        vm.runInContext(source, sandbox);
        assert.equal(
            sandbox.NestedAppAuthBridge.nestedAppAuthBridge,
            context.window.nestedAppAuthBridge
        );
        assert.equal("host" in context.window.nestedAppAuthBridge, false);
        context.window.nestedAppAuthBridge.postMessage(request);
        assert.deepEqual(context.sent, [request]);
        assert.deepEqual(
            Object.keys(sandbox.NestedAppAuthBridge).sort(),
            [...Object.keys(api), "nestedAppAuthBridge"].sort()
        );
        context.window.nestedAppAuthBridge.dispose();
    }
});
