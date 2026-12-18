import { DefaultNestedAppAuthBridge } from "./bridge.js";
import { createNestedAppAuthTransport } from "./transports.js";
import {
    NestedAppAuthBridge,
    NestedAppAuthBridgeOptions,
    NestedAppAuthWindow,
} from "./types.js";

const initializing = Symbol.for("@azure/msal-bridge/initializing");
type InstalledBridgeWindow = NestedAppAuthWindow & {
    [initializing]?: boolean;
    nestedAppAuthBridge?: NestedAppAuthBridge;
};

/** Installs window.nestedAppAuthBridge for a supported native webview host. @public */
export function installNestedAppAuthBridge(
    options: NestedAppAuthBridgeOptions = {}
): NestedAppAuthBridge {
    const hostWindow = (options.window ?? window) as InstalledBridgeWindow;
    if (hostWindow.nestedAppAuthBridge) {
        return hostWindow.nestedAppAuthBridge;
    }
    if (hostWindow[initializing]) {
        throw new Error(
            "Nested App Authentication bridge initialization is already in progress."
        );
    }
    hostWindow[initializing] = true;
    try {
        const transport =
            options.transport ??
            createNestedAppAuthTransport(
                hostWindow,
                options.host,
                options.handlerName
            );
        const bridge = new DefaultNestedAppAuthBridge(
            transport,
            options.maxMessageLength
        );
        hostWindow.nestedAppAuthBridge = bridge;
        return bridge;
    } finally {
        delete hostWindow[initializing];
    }
}
