import { TEST_URIS } from "../test_kit/StringConstants.js";
import { UrlString } from "../../src/url/UrlString.js";
import {
    ClientConfigurationError,
    ClientConfigurationErrorCodes,
    createClientConfigurationError,
} from "../../src/error/ClientConfigurationError.js";
import { IUri } from "../../src/url/IUri.js";

describe("UrlString.ts Class Unit Tests", () => {
    afterEach(() => {
        jest.restoreAllMocks();
    });

    it("Creates a valid UrlString object", () => {
        let urlObj = new UrlString(TEST_URIS.TEST_REDIR_URI.toUpperCase(), "");
        expect(urlObj.urlString).toBe(TEST_URIS.TEST_REDIR_URI + "/");
    });

    it("constructor throws error if uri is empty or null", () => {
        // @ts-ignore
        expect(() => new UrlString(null, "")).toThrowError(
            createClientConfigurationError(
                ClientConfigurationErrorCodes.urlEmptyError,
                ""
            )
        );
        // @ts-ignore
        expect(() => new UrlString(null, "")).toThrowError(
            ClientConfigurationError
        );

        expect(() => new UrlString("", "")).toThrowError(
            createClientConfigurationError(
                ClientConfigurationErrorCodes.urlEmptyError,
                ""
            )
        );
        expect(() => new UrlString("", "")).toThrowError(
            ClientConfigurationError
        );
    });

    it("validateAsUri throws error if uri components could not be extracted", () => {
        const urlComponentError = "Error getting url components";
        jest.spyOn(UrlString.prototype, "getUrlComponents").mockImplementation(
            () => {
                throw urlComponentError;
            }
        );
        let urlObj = new UrlString(TEST_URIS.TEST_REDIR_URI, "");
        expect(() => urlObj.validateAsUri()).toThrowError(
            createClientConfigurationError(
                ClientConfigurationErrorCodes.urlParseError,
                ""
            )
        );
        expect(() => urlObj.validateAsUri()).toThrowError(
            ClientConfigurationError
        );
    });

    it("validateAsUri throws error if uri is not secure", () => {
        const insecureUrlString = "http://login.microsoft.com/common";
        let urlObj = new UrlString(insecureUrlString, "");
        expect(() => urlObj.validateAsUri()).toThrowError(
            createClientConfigurationError(
                ClientConfigurationErrorCodes.authorityUriInsecure,
                ""
            )
        );
        expect(() => urlObj.validateAsUri()).toThrowError(
            ClientConfigurationError
        );
    });

    it("validateAsUri validates any valid URI", () => {
        const insecureUrlString = "https://example.com/";
        let urlObj = new UrlString(insecureUrlString, "");
        expect(() => urlObj.validateAsUri()).not.toThrow();
    });

    it("preserves UrlString construction, parsing, and validation for redirect URIs with query and fragment", () => {
        const redirectUrl =
            "https://app.contoso.com/callback?code=123#state=abc";
        const urlObj = new UrlString(redirectUrl, "test-correlation-id");
        expect(() => urlObj.validateAsUri()).not.toThrow();
        const components = urlObj.getUrlComponents();
        expect(components.HostNameAndPort).toBe("app.contoso.com");
        expect(components.QueryString).toBe("code=123");
    });

    it.each([
        "https://example.com\\.ciamlogin.com/common",
        "https://example.com\\@tenant.ciamlogin.com/common",
        "https://example.com@tenant.ciamlogin.com/common",
        "https://@tenant.ciamlogin.com/common",
        "https://example.com%5c.ciamlogin.com/common",
        "https://example.com%2f.ciamlogin.com/common",
        "https://exam\tple.ciamlogin.com/common",
        "https://exam\nple.ciamlogin.com/common",
        "https://example.com .ciamlogin.com/common",
        "https://%65xample.com/common",
        "https://[::1]@example.com/common",
        "https://[::1]\\.ciamlogin.com/common",
        "https://[not-ipv6]/common",
        "\thttps://example.com/common",
        "https://example.com\\.ciamlogin.com/common?path=c:\\docs#/intro",
    ])("rejects ambiguous authority %p before extracting its host", (url) => {
        const urlObj = new UrlString(url, "test-correlation-id");
        const error = createClientConfigurationError(
            ClientConfigurationErrorCodes.urlParseError,
            "test-correlation-id"
        );
        expect(() => urlObj.getUrlComponents()).toThrow(error);
        expect(() => urlObj.validateAsUri()).toThrow(error);
    });

    it.each([
        "https://tenant.ciamlogin.com/common",
        "https://login.microsoftonline.com:443/common",
        "https://localhost:3000/tenant",
        "https://[::1]:3000/tenant",
    ])("preserves valid authority %p", (url) => {
        expect(() => new UrlString(url, "").validateAsUri()).not.toThrow();
    });

    it.each([
        ["http://api.example:80/resource", "api.example:80"],
        ["https://api.example:443/resource", "api.example:443"],
        ["https://api.example:8443/resource", "api.example:8443"],
        ["https://[0:0:0:0:0:0:0:1]:3000/resource", "[0:0:0:0:0:0:0:1]:3000"],
        ["custom://api.example/resource", "api.example"],
    ])("preserves the original host and port in %p", (url, host) => {
        expect(new UrlString(url, "").getUrlComponents().HostNameAndPort).toBe(
            host
        );
    });

    it.each([
        {
            url: "https://api.example/resource?path=c:\\docs",
            path: "/resource",
            query: "path=c:\\docs",
        },
        {
            url: "https://api.example/resource?q=two words",
            path: "/resource",
            query: "q=two words",
        },
        {
            url: "https://api.example/resource#/docs\\intro",
            path: "/resource",
            query: undefined,
        },
        {
            url: "https://api.example/resource#/two words",
            path: "/resource",
            query: undefined,
        },
        {
            url: "https://api.example/resource\\part?query=value",
            path: "/resource\\part",
            query: "query=value",
        },
    ])("preserves non-authority content in $url", ({ url, path, query }) => {
        const urlObj = new UrlString(url, "");

        expect(urlObj.getUrlComponents()).toMatchObject({
            Protocol: "https:",
            HostNameAndPort: "api.example",
            AbsolutePath: path,
            QueryString: query,
        });
        expect(() => urlObj.validateAsUri()).not.toThrow();
    });

    describe("correlationId propagation", () => {
        const correlationId = "url-string-corr-id";

        it("constructor propagates correlationId on empty url error", () => {
            try {
                new UrlString("", correlationId);
                throw new Error("Expected UrlString constructor to throw");
            } catch (err) {
                expect(err).toBeInstanceOf(ClientConfigurationError);
                expect((err as ClientConfigurationError).correlationId).toBe(
                    correlationId
                );
            }
        });

        it("validateAsUri propagates correlationId on insecure uri error", () => {
            const urlObj = new UrlString(
                "http://login.microsoft.com/common",
                correlationId
            );
            try {
                urlObj.validateAsUri();
                throw new Error("Expected validateAsUri to throw");
            } catch (err) {
                expect(err).toBeInstanceOf(ClientConfigurationError);
                expect((err as ClientConfigurationError).correlationId).toBe(
                    correlationId
                );
            }
        });
    });

    it("appendQueryString appends the provided query string", () => {
        const baseUrl = "https://localhost/";
        const queryString = "param1=value1&param2=value2";
        expect(UrlString.appendQueryString(baseUrl, queryString)).toEqual(
            `${baseUrl}?${queryString}`
        );
        expect(
            UrlString.appendQueryString(`${baseUrl}?param3=value3`, queryString)
        ).toEqual(`${baseUrl}?param3=value3&${queryString}`);
        expect(UrlString.appendQueryString(baseUrl, "")).toEqual(baseUrl);
    });

    it("removes hash from url provided", () => {
        const baseUrl = "https://localhost/";
        const fullUrl = baseUrl + "#thisIsATestHash";
        expect(UrlString.removeHashFromUrl(fullUrl)).toBe(baseUrl);
    });

    it("removes empty query string from url provided", () => {
        const baseUrl = "https://localhost/";
        const testUrl = baseUrl + "?";
        const testUrl2 = baseUrl + "?/";
        expect(UrlString.removeHashFromUrl(testUrl)).toBe(baseUrl);
        expect(UrlString.removeHashFromUrl(testUrl2)).toBe(baseUrl);
    });

    it("replaceTenantPath correctly replaces common with tenant id", () => {
        let urlObj = new UrlString(TEST_URIS.TEST_AUTH_ENDPT, "");
        const sampleTenantId = "sample-tenant-id";
        expect(urlObj.urlString).toContain("common");
        expect(urlObj.urlString).not.toContain(sampleTenantId);
        const newUrlObj = urlObj.replaceTenantPath(sampleTenantId);
        expect(newUrlObj.urlString).not.toContain("common");
        expect(newUrlObj.urlString).toContain(sampleTenantId);
    });

    it("replaceTenantPath correctly replaces organizations with tenant id", () => {
        let urlObj = new UrlString(TEST_URIS.TEST_AUTH_ENDPT_ORGS, "");
        const sampleTenantId = "sample-tenant-id";
        expect(urlObj.urlString).toContain("organizations");
        expect(urlObj.urlString).not.toContain(sampleTenantId);
        const newUrlObj = urlObj.replaceTenantPath(sampleTenantId);
        expect(newUrlObj.urlString).not.toContain("organizations");
        expect(newUrlObj.urlString).toContain(sampleTenantId);
    });

    it("replaceTenantPath returns the same url if path does not contain common or organizations", () => {
        let urlObj = new UrlString(TEST_URIS.TEST_AUTH_ENDPT_TENANT_ID, "");
        const sampleTenantId2 = "sample-tenant-id-2";
        expect(urlObj.urlString).toContain("sample-tenantid");
        expect(urlObj.urlString).not.toContain(sampleTenantId2);
        const newUrlObj = urlObj.replaceTenantPath(sampleTenantId2);
        expect(newUrlObj.urlString).toContain("sample-tenantid");
        expect(newUrlObj.urlString).not.toContain(sampleTenantId2);
    });

    it("getUrlComponents returns all path components", () => {
        const urlObj = new UrlString(
            TEST_URIS.TEST_AUTH_ENDPT_WITH_PARAMS2,
            ""
        );
        expect(urlObj.getUrlComponents()).toEqual({
            Protocol: "https:",
            HostNameAndPort: "login.microsoftonline.com",
            AbsolutePath: "/common/oauth2/v2.0/authorize",
            PathSegments: ["common", "oauth2", "v2.0", "authorize"],
            QueryString: "param1=value1&param2=value2",
        } as IUri);
    });

    it("constructAuthorityUriFromObject creates a new UrlString object", () => {
        const urlComponents = {
            Protocol: "https:",
            HostNameAndPort: "login.microsoftonline.com",
            AbsolutePath: "/common/oauth2/v2.0/authorize",
            PathSegments: ["common", "oauth2", "v2.0", "authorize"],
        } as IUri;
        const urlObj = UrlString.constructAuthorityUriFromObject(
            urlComponents,
            ""
        );
        expect(urlObj.urlString).toBe(TEST_URIS.TEST_AUTH_ENDPT + "/");
    });

    describe("getDomainFromUrl tests", () => {
        it("tests domain is returned when provided url includes protocol", () => {
            expect(UrlString.getDomainFromUrl("https://domain.com", "")).toBe(
                "domain.com"
            );
            expect(UrlString.getDomainFromUrl("https://domain.com/", "")).toBe(
                "domain.com"
            );
            expect(UrlString.getDomainFromUrl("http://domain.com", "")).toBe(
                "domain.com"
            );
        });

        it("tests domain is returned when only domain is provided", () => {
            expect(UrlString.getDomainFromUrl("domain.com/", "")).toBe(
                "domain.com"
            );
            expect(UrlString.getDomainFromUrl("domain.com", "")).toBe(
                "domain.com"
            );
        });

        it("tests domain is returned when provided url is not homepage", () => {
            expect(UrlString.getDomainFromUrl("domain.com/page", "")).toBe(
                "domain.com"
            );
            expect(
                UrlString.getDomainFromUrl("domain.com/index.html", "")
            ).toBe("domain.com");
        });

        it("tests domain is returned when provided url includes hash", () => {
            expect(
                UrlString.getDomainFromUrl("domain.com#customHash", "")
            ).toBe("domain.com");
            expect(
                UrlString.getDomainFromUrl("domain.com/#customHash", "")
            ).toBe("domain.com");
        });

        it("tests domain is returned when provided url includes query string", () => {
            expect(
                UrlString.getDomainFromUrl("domain.com?queryString=1", "")
            ).toBe("domain.com");
            expect(
                UrlString.getDomainFromUrl("domain.com/?queryString=1", "")
            ).toBe("domain.com");
        });
    });

    describe("getAbsoluteUrl tests", () => {
        it("Returns url provided if it is already absolute", () => {
            const absoluteUrl = "https://localhost:30662";
            expect(
                UrlString.getAbsoluteUrl(
                    absoluteUrl,
                    absoluteUrl + "/testPath",
                    ""
                )
            ).toBe(absoluteUrl);
        });

        it("Returns absolute url if relativeUrl provided", () => {
            const basePath = "https://localhost:30662";
            const absoluteUrl = "https://localhost:30662/testPath";
            expect(UrlString.getAbsoluteUrl("/testPath", basePath, "")).toBe(
                absoluteUrl
            );
            expect(
                UrlString.getAbsoluteUrl("/testPath", basePath + "/", "")
            ).toBe(absoluteUrl);
        });

        it("Replaces path if relativeUrl provided and baseUrl contains different path", () => {
            const basePath = "https://localhost:30662/differentPath";
            const expectedUrl = "https://localhost:30662/testPath";
            expect(UrlString.getAbsoluteUrl("/testPath", basePath, "")).toBe(
                expectedUrl
            );
        });
    });

    describe("canonicalizeUri tests", () => {
        it("returns empty string if passed", () => {
            const url = "";

            const canonicalUrl = UrlString.canonicalizeUri(url);

            expect(canonicalUrl).toEqual(url);
        });

        it("handles ?", () => {
            let url = "https://contoso.com/?";

            const canonicalUrl = UrlString.canonicalizeUri(url);

            expect(canonicalUrl).toEqual("https://contoso.com/");
        });

        it("handles ?/", () => {
            let url = "https://contoso.com/?/";

            const canonicalUrl = UrlString.canonicalizeUri(url);

            expect(canonicalUrl).toEqual("https://contoso.com/");
        });

        it("maintains original casing of original url", () => {
            let url = "https://contoso.com/PATH";

            const canonicalUrl = UrlString.canonicalizeUri(url);

            expect(url).toEqual("https://contoso.com/PATH");
            expect(canonicalUrl).toEqual("https://contoso.com/path/");
        });
    });
});
