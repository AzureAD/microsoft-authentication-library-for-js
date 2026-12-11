/*
 * Copyright (c) Microsoft Corporation. All rights reserved.
 * Licensed under the MIT License.
 */

class OperationManagerV2 {
    constructor() {
        this.busy = false;
        this.disabledButtons = [];
        this.versionSwitchHref = null;
    }

    begin() {
        if (this.busy) return false;
        this.busy = true;
        this.disabledButtons = Array.from(
            document.querySelectorAll(
                '#showSignInBtn, #showSignUpBtn, #showResetPasswordBtn, button[id^="cancel"]'
            ),
            (button) => {
                const disabled = button.disabled;
                button.disabled = true;
                return { button, disabled };
            }
        );
        const versionSwitch = document.getElementById("apiVersionSwitch");
        this.versionSwitchHref = versionSwitch.getAttribute("href");
        versionSwitch.removeAttribute("href");
        versionSwitch.setAttribute("aria-disabled", "true");
        return true;
    }

    end() {
        for (const { button, disabled } of this.disabledButtons) {
            button.disabled = disabled;
        }
        this.disabledButtons = [];
        const versionSwitch = document.getElementById("apiVersionSwitch");
        if (this.versionSwitchHref !== null) {
            versionSwitch.setAttribute("href", this.versionSwitchHref);
        }
        versionSwitch.removeAttribute("aria-disabled");
        this.busy = false;
    }
}

export const operationManagerV2 = new OperationManagerV2();
