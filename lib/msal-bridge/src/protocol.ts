function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isNonemptyString(value: unknown): value is string {
    return typeof value === "string" && value.trim().length > 0;
}

export function isNonNaaEvent(data: unknown): boolean {
    if (
        !isRecord(data) ||
        "messageType" in data ||
        "requestId" in data ||
        "success" in data
    ) {
        return false;
    }
    if (
        !Object.prototype.hasOwnProperty.call(data, "type") ||
        typeof data.type !== "string"
    ) {
        return false;
    }
    const type = data.type.trim();
    return type.length > 0 && !type.startsWith("NestedAppAuth");
}

/** NAA envelope and mandatory token-request checks; does not authenticate a peer or validate tokens. */
export function validateOutgoing(packet: unknown): void {
    if (
        !isRecord(packet) ||
        packet.messageType !== "NestedAppAuthRequest" ||
        !isNonemptyString(packet.requestId) ||
        (packet.method !== "GetInitContext" &&
            packet.method !== "GetToken" &&
            packet.method !== "GetTokenPopup")
    ) {
        throw new TypeError("Invalid NAA request envelope.");
    }
    if (packet.method !== "GetInitContext") {
        const token = packet.tokenParams;
        if (
            !isRecord(token) ||
            !isNonemptyString(token.clientId) ||
            typeof token.scope !== "string" ||
            !isNonemptyString(token.correlationId)
        ) {
            throw new TypeError("Invalid NAA token request parameters.");
        }
    }
}

export function validateIncoming(packet: unknown): void {
    if (
        !isRecord(packet) ||
        packet.messageType !== "NestedAppAuthResponse" ||
        !isNonemptyString(packet.requestId) ||
        typeof packet.success !== "boolean" ||
        (!packet.success && !isRecord(packet.error))
    ) {
        throw new TypeError("Invalid NAA response envelope.");
    }
}
