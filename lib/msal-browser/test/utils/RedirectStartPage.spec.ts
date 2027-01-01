/*
 * Copyright (c) Microsoft Corporation. All rights reserved.
 * Licensed under the MIT License.
 */

import { resolveRedirectStartPage } from "../../src/utils/RedirectStartPage.js";

describe("resolveRedirectStartPage", () => {
    it.each([
        "http://app.example.com/home",
        "https://other.example.com:8081/path?view=1#page",
        "HtTpS://app.example.com/",
    ])("preserves %s", (page) => {
        expect(resolveRedirectStartPage(page)).toBe(page);
    });

    it("resolves a root-relative path with query and fragment", () => {
        const page = "/home?view=1#page";
        expect(resolveRedirectStartPage(page)).toBe(
            window.location.origin + page
        );
    });
});
