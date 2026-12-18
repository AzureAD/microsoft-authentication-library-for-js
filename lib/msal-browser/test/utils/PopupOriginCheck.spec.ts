/*
 * Copyright (c) Microsoft Corporation. All rights reserved.
 * Licensed under the MIT License.
 */

import {
    allAncestorsSameOrigin,
    computePocd,
    topOpenerIsSameOriginOrAbsent,
} from "../../src/utils/PopupOriginCheck.js";
import { BrowserConfiguration } from "../../src/config/Configuration.js";

/**
 * Builds a fake window graph. Cross-origin ancestors and openers are modelled
 * the way browsers expose them: reading `location.href` throws SecurityError,
 * while `opener` itself stays readable (it is on the cross-origin allowlist).
 */
function makeWindow(options: {
    origin?: string;
    crossOriginLocation?: boolean;
}): Window {
    const win = {
        origin: options.origin ?? "https://app.example.com",
    } as unknown as Window & { opener?: unknown };

    Object.defineProperty(win, "location", {
        get() {
            if (options.crossOriginLocation) {
                const err = new Error("Blocked a frame");
                err.name = "SecurityError";
                throw err;
            }
            return { href: `${options.origin}/page` };
        },
    });

    // Default: top-level and self-parented.
    (win as { parent: Window }).parent = win;
    (win as { top: Window }).top = win;
    (win as { opener?: unknown }).opener = null;
    return win;
}

function configWith(originCheck?: boolean): BrowserConfiguration {
    return {
        auth: { originCheck },
    } as unknown as BrowserConfiguration;
}

describe("PopupOriginCheck", () => {
    describe("allAncestorsSameOrigin", () => {
        it("passes for a top-level window (zero hops)", () => {
            expect(allAncestorsSameOrigin(makeWindow({}))).toBe(true);
        });

        it("passes when every ancestor is same-origin", () => {
            const top = makeWindow({});
            const child = makeWindow({});
            (child as { parent: Window }).parent = top;
            (child as { top: Window }).top = top;

            expect(allAncestorsSameOrigin(child)).toBe(true);
        });

        it("fails when an ancestor is cross-origin", () => {
            const host = makeWindow({
                origin: "https://untrusted.example",
                crossOriginLocation: true,
            });
            const child = makeWindow({});
            (child as { parent: Window }).parent = host;
            (child as { top: Window }).top = host;

            expect(allAncestorsSameOrigin(child)).toBe(false);
        });

        it("fails for an opaque origin even when the frame chain is readable", () => {
            /*
             * A sandboxed frame reports its URL origin from location.origin
             * while its real security origin is opaque. Reading window.origin
             * is what distinguishes the two.
             */
            const sandboxed = makeWindow({ origin: "null" });
            expect(allAncestorsSameOrigin(sandboxed)).toBe(false);
        });

        it("fails closed for a cyclic ancestor graph", () => {
            const first = makeWindow({});
            const second = makeWindow({});
            (first as { parent: Window }).parent = second;
            (second as { parent: Window }).parent = first;
            expect(allAncestorsSameOrigin(first)).toBe(false);
        });
    });

    describe("topOpenerIsSameOriginOrAbsent", () => {
        it("checks transitive openers, not only the first same-origin opener", () => {
            const win = makeWindow({});
            const opener = makeWindow({});
            (win as { opener: Window }).opener = opener;
            (opener as { opener: Window }).opener = makeWindow({
                crossOriginLocation: true,
            });
            expect(topOpenerIsSameOriginOrAbsent(win)).toBe(false);
        });

        it("checks the ancestors of a same-origin opener", () => {
            const win = makeWindow({});
            const opener = makeWindow({});
            const host = makeWindow({ crossOriginLocation: true });
            (win as { opener: Window }).opener = opener;
            (opener as { parent: Window }).parent = host;
            (opener as { top: Window }).top = host;
            expect(topOpenerIsSameOriginOrAbsent(win)).toBe(false);
        });

        it("passes for a safe same-origin opener chain", () => {
            const win = makeWindow({});
            const opener = makeWindow({});
            (win as { opener: Window }).opener = opener;
            (opener as { opener: Window }).opener = makeWindow({});
            expect(topOpenerIsSameOriginOrAbsent(win)).toBe(true);
        });

        it("fails closed for cyclic opener graphs and detached windows", () => {
            const win = makeWindow({});
            const opener = makeWindow({});
            (win as { opener: Window }).opener = opener;
            (opener as { opener: Window }).opener = win;
            expect(topOpenerIsSameOriginOrAbsent(win)).toBe(false);
            (win as { top: Window | null }).top = null;
            expect(topOpenerIsSameOriginOrAbsent(win)).toBe(false);
        });

        it("rejects an opaque opener even if its location is readable", () => {
            const win = makeWindow({});
            (win as { opener: Window }).opener = makeWindow({ origin: "null" });
            expect(topOpenerIsSameOriginOrAbsent(win)).toBe(false);
        });

        it("passes when there is no opener", () => {
            expect(topOpenerIsSameOriginOrAbsent(makeWindow({}))).toBe(true);
        });

        it("passes when the opener is same-origin", () => {
            const win = makeWindow({});
            (win as { opener?: unknown }).opener = makeWindow({});
            expect(topOpenerIsSameOriginOrAbsent(win)).toBe(true);
        });

        it("fails when the opener is cross-origin", () => {
            const win = makeWindow({});
            (win as { opener?: unknown }).opener = makeWindow({
                origin: "https://untrusted.example",
                crossOriginLocation: true,
            });
            expect(topOpenerIsSameOriginOrAbsent(win)).toBe(false);
        });

        it("inspects the opener of the top window, not the current frame", () => {
            /*
             * A nested browsing context always reports opener === null, so
             * checking the current window would wrongly pass while an untrusted
             * opener still holds a handle on the top-level document.
             */
            const top = makeWindow({});
            (top as { opener?: unknown }).opener = makeWindow({
                origin: "https://untrusted.example",
                crossOriginLocation: true,
            });

            const frame = makeWindow({});
            (frame as { opener?: unknown }).opener = null;
            (frame as { top: Window }).top = top;

            expect(topOpenerIsSameOriginOrAbsent(frame)).toBe(false);
        });
    });

    describe("computePocd", () => {
        const originalWindow = global.window;

        afterEach(() => {
            Object.defineProperty(global, "window", {
                value: originalWindow,
                writable: true,
                configurable: true,
            });
        });

        const setWindow = (win: Window | undefined): void => {
            Object.defineProperty(global, "window", {
                value: win,
                writable: true,
                configurable: true,
            });
        };

        it("returns 1 for a safe top-level window", () => {
            setWindow(makeWindow({}));
            expect(computePocd(configWith(undefined))).toBe(1);
        });

        it("does not assert isolation through a same-origin opener framed by another origin", () => {
            const host = makeWindow({ crossOriginLocation: true });
            const opener = makeWindow({});
            (opener as { parent: Window }).parent = host;
            (opener as { top: Window }).top = host;
            const win = makeWindow({});
            (win as { opener: Window }).opener = opener;
            expect(computePocd(configWith(true), win)).toBe(0);
            expect(computePocd(configWith(false), win)).toBe(1);
        });

        it("checks a supplied window's environment independently of the app", () => {
            setWindow(makeWindow({}));
            const parent = makeWindow({});
            (parent as { opener?: unknown }).opener = makeWindow({
                crossOriginLocation: true,
            });

            expect(computePocd(configWith(true))).toBe(1);
            expect(computePocd(configWith(true), parent)).toBe(0);
            expect(computePocd(configWith(false), parent)).toBe(1);
        });

        it("fails closed when a supplied window's origin is unreadable", () => {
            const parent = makeWindow({});
            Object.defineProperty(parent, "origin", {
                get() {
                    throw new DOMException("Blocked a frame", "SecurityError");
                },
            });
            expect(computePocd(configWith(true), parent)).toBe(0);
        });

        it("returns 0 when embedded in a cross-origin host", () => {
            const host = makeWindow({
                origin: "https://untrusted.example",
                crossOriginLocation: true,
            });
            const frame = makeWindow({});
            (frame as { parent: Window }).parent = host;
            (frame as { top: Window }).top = host;

            setWindow(frame);
            expect(computePocd(configWith(undefined))).toBe(0);
        });

        it("returns 0 when the top window has a cross-origin opener", () => {
            const win = makeWindow({});
            (win as { opener?: unknown }).opener = makeWindow({
                origin: "https://untrusted.example",
                crossOriginLocation: true,
            });

            setWindow(win);
            expect(computePocd(configWith(undefined))).toBe(0);
        });

        it("returns 1 without computing when originCheck is false", () => {
            const host = makeWindow({
                origin: "https://untrusted.example",
                crossOriginLocation: true,
            });
            const frame = makeWindow({});
            (frame as { parent: Window }).parent = host;
            (frame as { top: Window }).top = host;

            setWindow(frame);
            // Would compute 0; the app has opted out and accepted the risk.
            expect(computePocd(configWith(false))).toBe(1);
        });

        it("still computes when originCheck is explicitly true", () => {
            const host = makeWindow({
                origin: "https://untrusted.example",
                crossOriginLocation: true,
            });
            const frame = makeWindow({});
            (frame as { parent: Window }).parent = host;
            (frame as { top: Window }).top = host;

            setWindow(frame);
            expect(computePocd(configWith(true))).toBe(0);
        });

        it("returns 0 outside a browser environment", () => {
            setWindow(undefined);
            expect(computePocd(configWith(undefined))).toBe(0);
        });
    });
});
