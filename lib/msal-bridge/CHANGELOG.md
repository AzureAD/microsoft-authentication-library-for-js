# Change Log - @azure/msal-bridge

<!-- This log was last generated on Thu, 17 Dec 2026 22:06:18 GMT and should not be manually modified. -->

<!-- Start content -->

## 0.2.0

Thu, 17 Dec 2026 22:06:18 GMT

### Minor changes

- Add portable MSAL Bridge package for Nested App Authentication in WKWebView and WebView2 hosts. [#8929](https://github.com/AzureAD/microsoft-authentication-library-for-js/pull/8929) (spingale@microsoft.com)
- Validate NAA messages, notify callers on disconnect or disposal, and reuse the installed bridge for the document lifetime instead of supporting replaceExisting. [#39](https://msft.ghe.com/security/msal-javascript/pull/39) (spingale@microsoft.com)
