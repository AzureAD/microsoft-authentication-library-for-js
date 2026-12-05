const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { ESLint } = require("eslint");
const api = require("../dist/index.cjs");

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

test("WebView2 opaque outgoing strings and serialized incoming objects", () => {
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
        bridge.postMessage(message);
        context.receive(message);
    }
    assert.deepEqual(received, context.sent);
    context.receive({ any: "object" });
    context.receive(null);
    assert.deepEqual(received.slice(-2), [
        JSON.stringify({ any: "object" }),
        "null",
    ]);
    assert.equal("host" in bridge, false);
    bridge.dispose();
    assert.equal(context.listeners.size, 0);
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
    bridge.postMessage("opaque");
    bridge.__dispatch({ response: true });
    assert.deepEqual(sent, ["opaque"]);
    assert.deepEqual(received, [JSON.stringify({ response: true })]);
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
    bridge.postMessage("hello");
    transport.receive("world");
    assert.deepEqual(transport.sent, ["hello"]);
    assert.deepEqual(received, ["world"]);
    bridge.dispose();
    bridge.dispose();
    assert.equal(transport.disposed, 1);
    const direct = new api.DefaultNestedAppAuthBridge(transport);
    direct.addEventListener("message", (message) => received.push(message));
    direct.postMessage("direct request");
    transport.receive("direct response");
    assert.deepEqual(transport.sent, ["hello", "direct request"]);
    assert.deepEqual(received, ["world", "direct response"]);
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
    context.receive("one");
    context.receive("two");
    bridge.removeEventListener("message", listener);
    context.receive("three");
    assert.deepEqual(received, ["one", "last", "two"]);
    bridge.dispose();
});

test("unsupported event names do not add or remove message listeners", () => {
    const context = webviewWindow();
    const bridge = api.installNestedAppAuthBridge({ window: context.window });
    const received = [];
    const listener = (message) => received.push(message);
    try {
        bridge.addEventListener("other", listener);
        context.receive("ignored");
        assert.deepEqual(received, []);
        bridge.addEventListener("message", listener);
        bridge.removeEventListener("other", listener);
        context.receive("delivered");
        bridge.removeEventListener("message", listener);
        context.receive("removed");
        assert.deepEqual(received, ["delivered"]);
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
        context.receive({ response: "original" });
        assert.deepEqual(received, [
            JSON.stringify({ response: "changed" }),
            JSON.stringify({ response: "original" }),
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
    context.receive("one");
    context.receive("two");
    assert.deepEqual(received, ["disposing:one", "last:one"]);
    assert.equal(context.listeners.size, 0);
    assert.throws(() => bridge.__dispatch("three"), /disposed/);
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
        maxMessageLength: 4,
    });
    bridge.postMessage("1234");
    assert.throws(() => bridge.postMessage("12345"), /exceeds 4 characters/);
    assert.throws(() => bridge.__dispatch("12345"), /exceeds 4 characters/);
    for (const message of [undefined, () => {}, Symbol("x")]) {
        assert.throws(() => bridge.__dispatch(message), /not serializable/);
    }
    const cyclic = {};
    cyclic.self = cyclic;
    assert.throws(() => bridge.__dispatch(cyclic), TypeError);
    assert.throws(() => bridge.__dispatch(1n), TypeError);
    bridge.dispose();
    const defaults = api.installNestedAppAuthBridge({ window: context.window });
    defaults.postMessage("x".repeat(1024 * 1024));
    assert.throws(
        () => defaults.postMessage("x".repeat(1024 * 1024 + 1)),
        /exceeds 1048576 characters/
    );
    defaults.dispose();
});

test("reuse, replacement prevalidation failures, successful replacement, and disposed reinstall", () => {
    const context = webviewWindow();
    const first = api.installNestedAppAuthBridge({ window: context.window });
    assert.equal(
        api.installNestedAppAuthBridge({
            window: context.window,
            host: "wkwebview",
        }),
        first
    );
    assert.throws(
        () =>
            api.installNestedAppAuthBridge({
                window: context.window,
                replaceExisting: true,
                host: "wkwebview",
            }),
        /unavailable/
    );
    assert.throws(
        () =>
            api.installNestedAppAuthBridge({
                window: context.window,
                replaceExisting: true,
                maxMessageLength: 0,
            }),
        /positive integer/
    );
    assert.equal(context.window.nestedAppAuthBridge, first);
    assert.equal(context.listeners.size, 1);
    first.postMessage("still active");
    const second = api.installNestedAppAuthBridge({
        window: context.window,
        replaceExisting: true,
    });
    assert.notEqual(second, first);
    assert.equal(context.listeners.size, 1);
    assert.throws(() => first.postMessage("x"), /disposed/);
    assert.throws(() => first.__dispatch("x"), /disposed/);
    assert.throws(
        () => first.addEventListener("message", () => {}),
        /disposed/
    );
    second.dispose();
    assert.equal(context.window.nestedAppAuthBridge, second);
    const third = api.installNestedAppAuthBridge({ window: context.window });
    assert.notEqual(third, second);
    third.postMessage("fresh");
    third.dispose();
});

test("replacement startup failure disposes the previous bridge and permits a fresh installation", () => {
    const context = webviewWindow();
    const first = api.installNestedAppAuthBridge({ window: context.window });
    assert.throws(
        () =>
            api.installNestedAppAuthBridge({
                window: context.window,
                replaceExisting: true,
                transport: {
                    start() {
                        throw new Error("start failure");
                    },
                    dispose() {},
                    postMessage() {},
                },
            }),
        /start failure/
    );
    assert.equal(context.listeners.size, 0);
    assert.throws(() => first.postMessage("request"), /disposed/);
    const replacement = api.installNestedAppAuthBridge({
        window: context.window,
    });
    replacement.postMessage("request");
    assert.deepEqual(context.sent, ["request"]);
    replacement.dispose();
});

test("replacement can reuse the same injected transport and still deliver responses", () => {
    const context = webviewWindow();
    const transport = new api.WebView2Transport(context.window);
    const first = api.installNestedAppAuthBridge({
        window: context.window,
        transport,
    });
    const second = api.installNestedAppAuthBridge({
        window: context.window,
        transport,
        replaceExisting: true,
    });
    const received = [];
    second.addEventListener("message", (message) => received.push(message));
    context.receive("response");
    second.postMessage("request");
    assert.deepEqual(received, ["response"]);
    assert.deepEqual(context.sent, ["request"]);
    assert.equal(context.listeners.size, 1);
    assert.throws(() => first.postMessage("request"), /disposed/);
    second.dispose();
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
        context.window.nestedAppAuthBridge.postMessage("request");
        assert.deepEqual(context.sent, ["request"]);
        assert.deepEqual(
            Object.keys(sandbox.NestedAppAuthBridge).sort(),
            [...Object.keys(api), "nestedAppAuthBridge"].sort()
        );
        context.window.nestedAppAuthBridge.dispose();
    }
});
