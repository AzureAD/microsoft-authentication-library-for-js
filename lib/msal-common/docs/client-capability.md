# Client capability in MSAL

**Client capability** is meant to inform the Microsoft identity platform *Security Token Service* (STS) what a client is capable of, so STS can decide to turn on certain features. For example, if the client is capable to handle claims challenges, STS can then issue *Continuous Access Evaluation* (CAE) enabled access tokens to resources, knowing when the resource emits a claims challenge, the client will be capable to handle it.

Global `auth.clientCapabilities` are added to every request. If an application needs
capabilities on some requests but not others, leave the global setting unset and
provide the capabilities in the request's `claims` option:

```javascript
const result = await pca.acquireTokenSilent({
    account,
    scopes: ["User.Read"],
    claims: JSON.stringify({
        access_token: { xms_cc: { values: ["CP1"] } },
    }),
});
```

MSAL Browser caches access tokens separately for different capability sets while
sharing sign-in state. For configuration details, see:

- msal-browser [configuration](../../msal-browser/docs/configuration.md#auth-config-options)
- msal-node [configuration](../../msal-node/docs/configuration.md#auth-config-options)

See also: [Handling a claims challenge with MSAL](./claims-challenge.md)
