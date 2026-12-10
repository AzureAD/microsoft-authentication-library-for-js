/*
 * Copyright (c) Microsoft Corporation. All rights reserved.
 * Licensed under the MIT License.
 */

import { formManager } from "../../ui/FormManager.js";
import { codeVerificationManager } from "../../ui/CodeVerificationManager.js";
import { getClaimsForAuth } from "../../configParser.js";
import { authMethodManagerV2 } from "./AuthMethodManager.js";
import { operationManagerV2 } from "./OperationManager.js";

export class ResetPasswordModuleV2 {
    constructor(msalInstance, uiManager) {
        this.msalInstance = msalInstance;
        this.uiManager = uiManager;
        this.state = null;
        this.operationId = 0;
    }

    /**
     * Binds V2 password reset to the existing email, code and new-password forms.
     * Sign-in after reset uses the SDK's returned continuation state.
     */
    initialize() {
        document
            .getElementById("resetPasswordForm")
            .addEventListener("submit", (event) => {
                event.preventDefault();
                if (operationManagerV2.busy) return;
                this.state = null;
                const username = new FormData(event.currentTarget).get("email");
                void this.#runOperation(
                    "resetPasswordBtn",
                    "Starting...",
                    () => {
                        const claims = getClaimsForAuth();
                        return this.msalInstance.resetPasswordV2({
                            username,
                            ...(claims && { claims: JSON.stringify(claims) }),
                        });
                    }
                );
            });
        document
            .getElementById("resetPasswordNewPasswordForm")
            .addEventListener("submit", (event) => {
                event.preventDefault();
                if (operationManagerV2.busy) return;
                const password = new FormData(event.currentTarget).get(
                    "password"
                );
                void this.#runOperation(
                    "submitResetPasswordNewPasswordBtn",
                    "Resetting...",
                    () => {
                        if (this.state?.stateType !== "newPasswordRequired") {
                            throw new Error(
                                "Restart password reset before continuing."
                            );
                        }
                        return this.state.submitNewPassword(password);
                    }
                );
            });
        document
            .getElementById("cancelResetPasswordNewPasswordBtn")
            .addEventListener("click", () => this.#cancel());
    }

    /**
     * Clears pending local reset state between SDK requests.
     * Already-sent requests must finish before the flow can be abandoned.
     */
    clearPendingOperation() {
        if (operationManagerV2.busy) return;
        this.operationId++;
        this.state = null;
        codeVerificationManager.removeHandlers();
        authMethodManagerV2.removeHandlers();
        formManager.clearFormInputs("codeVerificationCard");
        formManager.clearFormInputs("resetPasswordNewPasswordCard");
        this.uiManager.hideErrorBanner();
        for (const [id, label] of [
            ["resetPasswordBtn", "Reset Password"],
            ["submitResetPasswordNewPasswordBtn", "Reset Password"],
            ["submitCodeBtn", "Verify Code"],
            ["resendCodeBtn", "Resend Code"],
        ]) {
            const button = document.getElementById(id);
            button.disabled = false;
            button.textContent = label;
        }
    }

    #cancel() {
        if (operationManagerV2.busy) return;
        this.clearPendingOperation();
        formManager.showForm("resetPasswordCard", {
            clearInputs: true,
            focusInputId: "resetPasswordEmail",
        });
    }

    async #runOperation(buttonId, loadingText, action) {
        if (!operationManagerV2.begin()) return;
        const operationId = ++this.operationId;
        const button = document.getElementById(buttonId);
        const label = button.textContent;
        button.disabled = true;
        button.textContent = loadingText;
        this.uiManager.hideErrorBanner();
        try {
            const result = await action();
            await this.#handleResult(result, operationId);
        } catch {
            if (operationId === this.operationId) {
                this.uiManager.showErrorBanner(
                    "Unable to complete V2 password reset. Please restart and try again.",
                    "resetpassword"
                );
            }
        } finally {
            operationManagerV2.end();
            if (operationId === this.operationId) {
                button.disabled = false;
                button.textContent = label;
                formManager.clearFormInputs("codeVerificationCard");
                formManager.clearFormInputs("resetPasswordNewPasswordCard");
                formManager.clearFormInputs("jitChallengeCard");
                formManager.clearFormInputs("mfaChallengeCard");
            }
        }
    }

    async #handleResult(result, operationId) {
        if (operationId !== this.operationId) return;
        if (result.isFailed()) {
            const error = result.error;
            let message = "V2 password reset failed. Please try again.";
            if (error.isUserNotFound()) {
                message = "Account not found.";
            } else if (error.isInvalidCode() || error.isInvalidChallenge()) {
                message = "Invalid verification code. Please try again.";
            } else if (error.isInvalidPassword()) {
                message = "Invalid new password. Please try again.";
            } else if (
                error.isBrowserRequired() ||
                error.errorData.error === "reset_password_unsupported" ||
                error.innerErrorCode === "passwordResetNotEnabledForUser"
            ) {
                message =
                    "Password reset cannot continue natively for this account.";
            } else if (error.isInvalidInput()) {
                message = "Invalid password-reset input.";
            }
            this.uiManager.showErrorBanner(message, "resetpassword");
            return;
        }

        this.state = result.state;
        if (
            authMethodManagerV2.show(
                this.state,
                (buttonId, loadingText, action) => {
                    if (operationManagerV2.busy) return;
                    void this.#runOperation(buttonId, loadingText, action);
                },
                () => this.#cancel()
            )
        ) {
            codeVerificationManager.removeHandlers();
            return;
        }
        authMethodManagerV2.removeHandlers();
        if (result.isState("signInContinuation")) {
            await this.#handleResult(await this.state.signIn(), operationId);
        } else if (result.isState("completed")) {
            if (!result.data) {
                throw new Error(
                    "Completed password reset did not return an account."
                );
            }
            this.state = null;
            codeVerificationManager.removeHandlers();
            formManager.hideAllForms();
            document.getElementById("resetPasswordForm").reset();
            this.uiManager.updateAccountInfo(result.data);
        } else if (result.isState("newPasswordRequired")) {
            codeVerificationManager.removeHandlers();
            formManager.showForm("resetPasswordNewPasswordCard", {
                clearInputs: true,
                focusInputId: "resetPasswordNewPassword",
            });
        } else if (result.isState("codeRequired")) {
            codeVerificationManager.setupForContext(
                "resetpassword-v2",
                (event) => {
                    event.preventDefault();
                    if (operationManagerV2.busy) return;
                    const code = new FormData(event.currentTarget).get("code");
                    void this.#runOperation(
                        "submitCodeBtn",
                        "Verifying...",
                        () => {
                            if (this.state?.stateType !== "codeRequired") {
                                throw new Error(
                                    "Restart password reset before continuing."
                                );
                            }
                            return this.state.submitCode(code);
                        }
                    );
                },
                () => {
                    if (operationManagerV2.busy) return;
                    void this.#runOperation(
                        "resendCodeBtn",
                        "Sending...",
                        () => {
                            if (this.state?.stateType !== "codeRequired") {
                                throw new Error(
                                    "Restart password reset before continuing."
                                );
                            }
                            return this.state.resendCode();
                        }
                    );
                },
                () => this.#cancel()
            );
            document.getElementById("verificationCode").maxLength =
                this.state.codeLength ?? 8;
            formManager.showForm("codeVerificationCard", {
                clearInputs: true,
                focusInputId: "verificationCode",
            });
        } else {
            this.uiManager.showErrorBanner(
                "This V2 password-reset step is not implemented in the sample yet.",
                "resetpassword"
            );
        }
    }
}
