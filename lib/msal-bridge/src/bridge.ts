import { validateIncoming, validateOutgoing } from "./protocol.js";
import {
    NestedAppAuthBridge,
    NestedAppAuthConnectionListener,
    NestedAppAuthMessageListener,
    NestedAppAuthTransport,
} from "./types.js";

const DEFAULT_MAX_MESSAGE_LENGTH = 1024 * 1024;

function serializeMessage(message: unknown): string {
    if (typeof message === "string") {
        return message;
    }

    const serialized = JSON.stringify(message);
    if (serialized === undefined) {
        throw new TypeError(
            "Nested App Authentication message is not serializable."
        );
    }
    return serialized;
}

/** Default transport-independent Nested App Authentication bridge. @public */
export class DefaultNestedAppAuthBridge implements NestedAppAuthBridge {
    private readonly listeners = new Set<NestedAppAuthMessageListener>();
    private readonly connectionListeners =
        new Set<NestedAppAuthConnectionListener>();
    private readonly maxMessageLength: number;
    private disposed = false;

    constructor(
        private readonly transport: NestedAppAuthTransport,
        maxMessageLength: number = DEFAULT_MAX_MESSAGE_LENGTH
    ) {
        if (!Number.isSafeInteger(maxMessageLength) || maxMessageLength <= 0) {
            throw new RangeError(
                "maxMessageLength must be a positive integer."
            );
        }
        this.maxMessageLength = maxMessageLength;
        try {
            this.transport.start(
                (message) => {
                    if (!this.disposed) this.__dispatch(message);
                },
                (error) => this.close("disconnected", error)
            );
            this.assertActive();
        } catch (error) {
            this.dispose();
            throw error;
        }
    }

    subscribeConnectionState(
        callback: NestedAppAuthConnectionListener
    ): () => void {
        this.assertActive();
        this.connectionListeners.add(callback);
        return () => this.connectionListeners.delete(callback);
    }

    postMessage(message: string): void {
        this.assertActive();
        this.assertMessageLength(message);
        validateOutgoing(JSON.parse(message));
        try {
            this.transport.postMessage(message);
        } catch (error) {
            this.close(
                "disconnected",
                error instanceof Error ? error : undefined
            );
            throw error;
        }
    }

    addEventListener(
        name: string,
        callback: NestedAppAuthMessageListener
    ): void {
        this.assertActive();
        if (name === "message" && typeof callback === "function") {
            this.listeners.add(callback);
        }
    }

    removeEventListener(
        name: string,
        callback: NestedAppAuthMessageListener
    ): void {
        if (name === "message") {
            this.listeners.delete(callback);
        }
    }

    __dispatch(message: unknown): void {
        this.assertActive();
        const serialized = serializeMessage(message);
        this.assertMessageLength(serialized);
        validateIncoming(JSON.parse(serialized));
        Array.from(this.listeners).forEach((listener) => {
            try {
                listener(serialized);
            } catch {}
        });
    }

    dispose(): void {
        this.close("disposed");
    }

    private close(state: "disconnected" | "disposed", error?: Error): void {
        if (this.disposed) {
            return;
        }
        this.disposed = true;
        this.listeners.clear();
        try {
            this.transport.dispose();
        } finally {
            const listeners = Array.from(this.connectionListeners);
            this.connectionListeners.clear();
            for (const listener of listeners) {
                try {
                    listener({ state, error });
                } catch {
                    // A host listener must not prevent other pending requests from settling.
                }
            }
        }
    }

    private assertActive(): void {
        if (this.disposed) {
            throw new Error("Nested App Authentication bridge is disposed.");
        }
    }

    private assertMessageLength(message: string): void {
        if (message.length > this.maxMessageLength) {
            throw new RangeError(
                `Nested App Authentication message exceeds ${this.maxMessageLength} characters.`
            );
        }
    }
}
