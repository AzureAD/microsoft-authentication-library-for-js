# MSAL Bridge

`@azure/msal-bridge` is an unpublished release candidate at version `0.1.0`.
This is a standalone TypeScript package with no runtime dependencies. It is not
a claim of production support or registry publication.

## Build and Package

Use Node 20+ and npm. Run these commands from this directory:

```powershell
npm install --workspaces=false
npm run lint
npm run format:check
npm run build
npm run check
npm test
npm run test:coverage
npm run api:check
npm run test:consumer
npm pack
```

Build dependencies are declared locally. The parent checkout's already installed
tools can also resolve them. The package is registered in the parent npm workspace
and Beachball release scope, with major changes disallowed. Release integration
does not publish the package or change its version. `npm pack`
runs lint and formatting checks, rebuilds, and runs the type, transport, API,
and installed-package consumer checks before producing
`azure-msal-bridge-0.1.0.tgz`. Install that tarball in the consuming
project. Build the local directory before installing it directly.

| Entry                        | Artifact               | Installation             |
| ---------------------------- | ---------------------- | ------------------------ |
| Package root, ESM            | `dist/index.mjs`       | Explicit                 |
| Package root, CJS            | `dist/index.cjs`       | Explicit                 |
| `@azure/msal-bridge/auto`    | `dist/autoInstall.mjs` | Automatic                |
| `@azure/msal-bridge/browser` | `dist/msal-bridge.js`  | Automatic classic script |

**Native embedding path:** `msal-bridge/dist/msal-bridge.js`.
Inject this single compiled IIFE into the trusted document before MSAL initializes.
It exposes the global `NestedAppAuthBridge` and installs `window.nestedAppAuthBridge`.
There are no separate protocol or facade source scripts to inject.

All JavaScript outputs have source maps. ESM declarations and declaration maps are
under `types/`; `types/index.d.cts` is a standalone CommonJS declaration bundle.
The tarball includes TypeScript sources so its map references remain usable.
The auto and browser artifacts are explicitly listed as side effects.

## Explicit Installation

ESM root imports do not inspect `window` or install globals until called:

```typescript
import { installNestedAppAuthBridge } from "@azure/msal-bridge";

const bridge = installNestedAppAuthBridge();
```

CommonJS exposes the same runtime exports:

```javascript
const { installNestedAppAuthBridge } = require("@azure/msal-bridge");
const bridge = installNestedAppAuthBridge();
```

Auto installation requires a supported host already available on `window`:

```typescript
import { nestedAppAuthBridge } from "@azure/msal-bridge/auto";
```

The equivalent classic script is the compiled browser artifact. Unsupported hosts
throw; auto installation does not silently fall back to a browser protocol.

## API and Transport Contract

The [root API report](apiReview/msal-bridge.api.md) records every current
signature. The [auto API report](apiReview/msal-bridge-auto.api.md) adds
only `nestedAppAuthBridge`. [Source exports](src/index.ts) are authoritative.

Runtime root exports are `DefaultNestedAppAuthBridge`, `installNestedAppAuthBridge`,
`createNestedAppAuthTransport`, `WebView2Transport`, `WKWebViewTransport`, and
`NESTED_APP_AUTH_HANDLER_NAME` (the string `nestedAppAuth`).

Exported types are `NestedAppAuthBridge`, `NestedAppAuthBridgeOptions`,
`NestedAppAuthHost`, `NestedAppAuthMessageListener`,
`NestedAppAuthTransport`, `NestedAppAuthWindow`, `WebView2Host`,
`WebView2MessageEvent`, and `WKWebViewMessageHandler`.

`NestedAppAuthWindow` describes native messaging APIs without requiring an installed bridge.

`installNestedAppAuthBridge(options = {})` accepts exactly:

| Option                                       | Default / behavior                                            |
| -------------------------------------------- | ------------------------------------------------------------- |
| `window?: Window`                            | Current `window`                                              |
| `host?: "auto" \| "wkwebview" \| "webview2"` | `auto`; detects WKWebView before WebView2                     |
| `handlerName?: string`                       | `nestedAppAuth`, for WKWebView                                |
| `maxMessageLength?: number`                  | 1,048,576 JavaScript string characters; positive safe integer |
| `transport?: NestedAppAuthTransport`         | Injected transport takes precedence over host detection       |

The `host` option selects a built-in transport only when no transport is injected.

WKWebView posts to `window.webkit.messageHandlers[handlerName].postMessage(string)`;
native responses call `window.nestedAppAuthBridge.__dispatch(message)`.
WebView2 posts to `window.chrome.webview.postMessage(string)` and receives the host's
`message` events. Both deliver serialized strings directly to bridge listeners.

```typescript
bridge.addEventListener("message", (message) => {
    const response = JSON.parse(message);
});
```

Custom transports implement the transport interface, not the old event-listener transport:

```typescript
import { DefaultNestedAppAuthBridge } from "@azure/msal-bridge";
import type { NestedAppAuthTransport } from "@azure/msal-bridge";

declare const transport: NestedAppAuthTransport;
const bridge = new DefaultNestedAppAuthBridge(transport);
```

The interface has `postMessage(message: string): void`,
`start(onMessage: (message: unknown) => void, onDisconnect?: (error?: Error) => void): void`, and `dispose(): void`.
`start` connects incoming messages to the supplied callback.

## Wire and Lifecycle

The bridge checks the length and JSON envelope before sending or delivering a
message. Requests require `NestedAppAuthRequest`, a nonblank `requestId`, and
`GetInitContext`, `GetToken`, or `GetTokenPopup`. Token requests also require
nonblank `tokenParams.clientId` and `correlationId` and a string `scope`.
Responses require `NestedAppAuthResponse`, a nonblank `requestId`, boolean
`success`, and an error object on failure. Invalid messages throw. Valid strings
pass through unchanged; incoming objects use `JSON.stringify`. WebView2 ignores
unrelated typed host events, but validates ambiguous messages. The native host
still owns authentication and token processing.

`subscribeConnectionState` returns an unsubscribe function. MSAL Browser uses
this optional hook to reject pending requests on disposal or disconnect. An
injected transport can report a disconnect via the second callback to `start`.
A transport send failure also closes the bridge. Invalid responses throw without
closing the bridge or settling pending requests. The bridge does not replay requests.

The shared interface requires `postMessage`, `addEventListener("message", callback)`
and `removeEventListener("message", callback)`. Only the owner of a
`DefaultNestedAppAuthBridge` should call its `__dispatch` and `dispose` methods.
Both listener methods accept `name: string`; names other than `"message"` are ignored.
Listeners are deduplicated and delivered from a snapshot. A throwing listener does
not block later subscribers. Each listener receives the same immutable string.
Disposal during dispatch does not interrupt the current snapshot, but prevents
subsequent dispatches. Exceptions are contained without logging payloads.

The bridge owns its transport's lifetime. A reused transport must support `start`
after `dispose`.

Disposal is idempotent, clears subscribers, and detaches the WebView2 listener. It
does not delete or rewrite the global. Posting, subscribing, or dispatching after
disposal throws. Installation returns the existing global for the lifetime of
the document, including host-provided or disposed bridges. The `replaceExisting`
option has been removed. After disconnect or disposal, restore host readiness and
reload the document to install a new bridge. Injected transports must tolerate
disposal after a partial start. Recursive installation on the same window is
rejected; a failed initial installation can be retried.

There are no old `installNativeBridge`, `createProtocol`, `validateNativeRequest`,
`MsalBridge`, or `MsalBridgeFacade` compatibility exports. Consumers of those APIs
must migrate; no protocol translation is provided.

## Validation

[Transport tests](test/transports.test.cjs) use Node's test runner and compiled CJS
with fake windows. [Packed-consumer checks](scripts/consumer.cjs) install an actual
tarball and exercise ESM, CJS, auto installation, NodeNext declarations, both browser
host surfaces, payload contents, and source maps. `api:check` fails on report drift;
`api:update` regenerates reports only after deliberate API review.

The consumer also bundles side-effect-only root and `/auto` imports using Rollup
and its standard node resolver against the installed package. The root import is
removed; `/auto` is retained according to the package's `sideEffects` metadata,
and the resulting bundle is executed against both fake host surfaces.
The fixture packs with `--ignore-scripts` to avoid recursively invoking `prepack`;
generated consumers stay under `temp/` and are excluded from the tarball.

`npm run prepack` is the complete validation gate, including the consumer checks.
`npm run format:fix` formats authored source, tests, scripts, configuration, and
this README without rewriting API reports. `npm run test:coverage` reports Node's
experimental coverage for the compiled artifacts exercised by the transport tests;
it does not impose a coverage threshold or include the separate consumer process.

These checks do not perform live authentication or validate WKWebView on macOS.
Native host integration, authentication policy, and native packaging are outside
the scope of this JavaScript package.
