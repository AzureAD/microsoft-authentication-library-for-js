import { AuthenticationHeaderParser } from "../../src/request/AuthenticationHeaderParser";
import {
    TEST_AUTHENTICATION_HEADERS,
    TEST_POP_VALUES,
} from "../test_kit/StringConstants";
import { HeaderNames } from "../../src/utils/Constants";
import {
    ClientConfigurationErrorCodes,
    createClientConfigurationError,
} from "../../src";

const authenticationInfoHeaderNames = [
    HeaderNames.AuthenticationInfo,
    "authentication-info",
    "AUTHENTICATION-INFO",
    "aUtHeNtIcAtIoN-iNfO",
];
const wwwAuthenticateHeaderNames = [
    HeaderNames.WWWAuthenticate,
    "www-authenticate",
    "WWW-AUTHENTICATE",
    "wWw-AuThEnTiCaTe",
];
const authenticationHeaderPairs = authenticationInfoHeaderNames.flatMap(
    (authenticationInfo) =>
        wwwAuthenticateHeaderNames.map((wwwAuthenticate) => ({
            authenticationInfo,
            wwwAuthenticate,
        }))
);

describe("AuthenticationHeaderParser unit tests", () => {
    let headers: Record<string, string>;
    describe("getShrNonce", () => {
        beforeEach(() => {
            headers = {};
        });

        it.each(authenticationInfoHeaderNames)(
            "returns a server nonce from %s",
            (headerName) => {
                headers[headerName] =
                    TEST_AUTHENTICATION_HEADERS.authenticationInfo;
                const authenticationHeaderParser =
                    new AuthenticationHeaderParser(headers);
                expect(authenticationHeaderParser.getShrNonce()).toStrictEqual(
                    TEST_POP_VALUES.SHR_NONCE
                );
            }
        );

        it.each(wwwAuthenticateHeaderNames)(
            "returns a server nonce from %s",
            (headerName) => {
                headers[headerName] =
                    TEST_AUTHENTICATION_HEADERS.wwwAuthenticate;
                const authenticationHeaderParser =
                    new AuthenticationHeaderParser(headers);
                expect(authenticationHeaderParser.getShrNonce()).toStrictEqual(
                    TEST_POP_VALUES.SHR_NONCE
                );
            }
        );

        it.each([
            ['nextnonce="abc123"', "abc123"],
            ["nextnonce=abc123", "abc123"],
            ["nextnonce='abc123'", "'abc123'"],
            ['nextnonce="dGVzdA=="', "dGVzdA=="],
            ['nextnonce="abc123", qop="auth"', "abc123"],
            ['qop="auth", nextnonce="abc123"', "abc123"],
            ['qop="auth",nextnonce = "abc123",rspauth="test"', "abc123"],
            [' \tnextnonce \t= \t"abc123" \t, qop="auth" ', "abc123"],
            ['qop = "auth" ,\t nextnonce\t =\t"dGVzdA==" ', "dGVzdA=="],
            ['PoP nextnonce="dGVzdA==", qop="auth"', "dGVzdA=="],
            ['PoP qop="auth", nextnonce = "abc123"', "abc123"],
        ])("parses Authentication-Info parameters in %s", (value, nonce) => {
            const parser = new AuthenticationHeaderParser({
                [HeaderNames.AuthenticationInfo]: value,
            });

            expect(parser.getShrNonce()).toBe(nonce);
        });

        it.each(
            [
                [HeaderNames.AuthenticationInfo, "nextnonce", ""],
                [HeaderNames.AuthenticationInfo, "nextnonce", "PoP "],
                [HeaderNames.WWWAuthenticate, "nonce", "PoP "],
            ].flatMap(([headerName, parameter, prefix]) =>
                [
                    "dGVzdA==",
                    "raw%2C%22%27%3D%25",
                    "abc'def",
                    "first,second=third",
                    'quoted"nonce\\value',
                ].map((nonce) => ({ headerName, parameter, prefix, nonce }))
            )
        )(
            "preserves $nonce in $headerName with '$prefix$parameter'",
            ({ headerName, parameter, prefix, nonce }) => {
                const quotedNonce = nonce.replace(/["\\]/g, "\\$&");
                const parser = new AuthenticationHeaderParser({
                    [headerName]: `${prefix}${parameter}="${quotedNonce}"`,
                });

                expect(parser.getShrNonce()).toBe(nonce);
            }
        );

        it.each([
            'PoP nonce = "dGVzdA==", error="nonce_malformed"',
            'Bearer realm="test", PoP nonce="dGVzdA=="',
            'PoP realm="test", nonce="dGVzdA==", Bearer nonce="other"',
            'Bearer realm="text, nonce=\\"other\\"", PoP nonce="dGVzdA=="',
            'pOp\tnonce="dGVzdA=="',
        ])("extracts only the PoP challenge nonce from %s", (value) => {
            const parser = new AuthenticationHeaderParser({
                [HeaderNames.WWWAuthenticate]: value,
            });

            expect(parser.getShrNonce()).toBe("dGVzdA==");
        });

        it.each([
            'Bearer nonce="other"',
            'PoP realm="test", Bearer nonce="other"',
            'PoP realm="test", Basic, nonce="other"',
            'PoP realm="test", Basic dGVzdA==, nonce="other"',
            'PoP realm="text, nonce=\\"other\\""',
            'PoP nonce=""',
        ])("rejects WWW-Authenticate without a PoP nonce in %s", (value) => {
            const parser = new AuthenticationHeaderParser({
                [HeaderNames.WWWAuthenticate]: value,
            });

            expect(() => parser.getShrNonce()).toThrow(
                createClientConfigurationError(
                    ClientConfigurationErrorCodes.invalidAuthenticationHeader,
                    ""
                )
            );
        });

        it("should throw an error if neither Authentication-Info or WWW-Authenticate headers are present", () => {
            const authenticationHeaderParser = new AuthenticationHeaderParser(
                {}
            );
            expect(() => authenticationHeaderParser.getShrNonce()).toThrow(
                createClientConfigurationError(
                    ClientConfigurationErrorCodes.missingNonceAuthenticationHeader,
                    ""
                )
            );
        });

        it.each(authenticationInfoHeaderNames)(
            "throws when %s does not contain nextnonce",
            (headerName) => {
                headers[headerName] =
                    TEST_AUTHENTICATION_HEADERS.invalidAuthenticationInfo;
                const authenticationHeaderParser =
                    new AuthenticationHeaderParser(headers);
                expect(() => authenticationHeaderParser.getShrNonce()).toThrow(
                    createClientConfigurationError(
                        ClientConfigurationErrorCodes.invalidAuthenticationHeader,
                        ""
                    )
                );
            }
        );

        it.each(wwwAuthenticateHeaderNames)(
            "throws when %s does not contain nonce",
            (headerName) => {
                headers[headerName] =
                    TEST_AUTHENTICATION_HEADERS.invalidWwwAuthenticate;
                const authenticationHeaderParser =
                    new AuthenticationHeaderParser(headers);
                expect(() => authenticationHeaderParser.getShrNonce()).toThrow(
                    createClientConfigurationError(
                        ClientConfigurationErrorCodes.invalidAuthenticationHeader,
                        ""
                    )
                );
            }
        );

        it.each(authenticationHeaderPairs)(
            "prefers $authenticationInfo over $wwwAuthenticate without changing nonce casing",
            ({ authenticationInfo, wwwAuthenticate }) => {
                const responseHeaders = Object.freeze({
                    [authenticationInfo]: 'PoP nextnonce="NextNonce-AbC"',
                    [wwwAuthenticate]: 'PoP nonce="ChallengeNonce-XyZ"',
                });
                const parser = new AuthenticationHeaderParser(responseHeaders);

                expect(parser.getShrNonce()).toBe("NextNonce-AbC");
                expect(responseHeaders[authenticationInfo]).toBe(
                    'PoP nextnonce="NextNonce-AbC"'
                );
            }
        );

        it.each(authenticationHeaderPairs)(
            "ignores invalid $wwwAuthenticate when $authenticationInfo has a valid nextnonce",
            ({ authenticationInfo, wwwAuthenticate }) => {
                const parser = new AuthenticationHeaderParser({
                    [authenticationInfo]: 'PoP nextnonce="NextNonce-AbC"',
                    [wwwAuthenticate]:
                        TEST_AUTHENTICATION_HEADERS.invalidWwwAuthenticate,
                });

                expect(parser.getShrNonce()).toBe("NextNonce-AbC");
            }
        );

        it.each(authenticationHeaderPairs)(
            "rejects invalid $authenticationInfo instead of using valid $wwwAuthenticate",
            ({ authenticationInfo, wwwAuthenticate }) => {
                const parser = new AuthenticationHeaderParser({
                    [authenticationInfo]:
                        TEST_AUTHENTICATION_HEADERS.invalidAuthenticationInfo,
                    [wwwAuthenticate]: 'PoP nonce="ChallengeNonce-XyZ"',
                });

                expect(() => parser.getShrNonce()).toThrow(
                    createClientConfigurationError(
                        ClientConfigurationErrorCodes.invalidAuthenticationHeader,
                        ""
                    )
                );
            }
        );

        it.each(authenticationHeaderPairs)(
            "falls back from empty $authenticationInfo to valid $wwwAuthenticate",
            ({ authenticationInfo, wwwAuthenticate }) => {
                const parser = new AuthenticationHeaderParser({
                    [authenticationInfo]: "",
                    [wwwAuthenticate]: 'PoP nonce="ChallengeNonce-XyZ"',
                });

                expect(parser.getShrNonce()).toBe("ChallengeNonce-XyZ");
            }
        );

        it.each(authenticationHeaderPairs)(
            "rejects empty $authenticationInfo and $wwwAuthenticate as missing headers",
            ({ authenticationInfo, wwwAuthenticate }) => {
                const parser = new AuthenticationHeaderParser({
                    [authenticationInfo]: "",
                    [wwwAuthenticate]: "",
                });

                expect(() => parser.getShrNonce()).toThrow(
                    createClientConfigurationError(
                        ClientConfigurationErrorCodes.missingNonceAuthenticationHeader,
                        ""
                    )
                );
            }
        );

        it.each([
            ...authenticationInfoHeaderNames,
            ...wwwAuthenticateHeaderNames,
        ])("ignores an inherited %s header", (headerName) => {
            const responseHeaders: Record<string, string> = {};
            Object.setPrototypeOf(responseHeaders, {
                [headerName]: TEST_AUTHENTICATION_HEADERS.authenticationInfo,
            });
            const parser = new AuthenticationHeaderParser(responseHeaders);

            expect(() => parser.getShrNonce()).toThrow(
                createClientConfigurationError(
                    ClientConfigurationErrorCodes.missingNonceAuthenticationHeader,
                    ""
                )
            );
        });
    });
});
