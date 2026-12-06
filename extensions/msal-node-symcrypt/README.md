# MSAL Node SymCrypt companion (private validation only)

This package is not released. **Do not publish the package or redistribute its
prebuilds without explicit approval for these artifacts, platforms and notices.**
It is not a workspace, runtime installer, or optional registry dependency.

| Runtime | Validation target | Provider and key format |
|---|---|---|
| Node 20.19.5 and 22.23.5 x64 | Windows Server 2022 and 2025 x64, Ubuntu 24.04 x64 (glibc) | Same Node-API v8 addon; SymCrypt 103.13.0; unencrypted RFC 9881 seed-only PKCS#8 PEM |
| Node 20.0.0 x64 | Same prebuild, minimum-version smoke test | All three assertion signatures independently verified; full grant matrix runs on 20.19.5 and 22.23.5 |
| Node 24.23.0 | Native-capable Node/OpenSSL | Native signing; companion not loaded |

No claim for musl, macOS, ARM, other Node versions, encrypted, expanded or combined
fallback keys, OS keystores, FIPS certification, or acceptance by any identity provider.
The host retrieves public keys only; the addon never exports private material.
KeyUsage, leaf matching, thumbprints, chain ordering and cache lifetime remain MSAL's responsibility.

## Building and installing locally

On a trusted builder use the [Microsoft SymCrypt release v103.13.0](https://github.com/microsoft/SymCrypt/releases/tag/v103.13.0)
(commit `286762b7730e2b780678f5ab11fef2b1bad639e0`). Supply the archive yourself:

| Official release artifact | SHA-256 |
|---|---|
| `symcrypt-linux-generic-amd64-release-103.13.0-286762b.tar.gz` | `c3aa92e01a3c15e33b54ca3d5e49b62076a72d4e84b3b80e2f8f4d6877427269` |
| `symcrypt-windows-amd64-release-103.13.0-286762b7.zip` | `90ea7631331d23a43e0abc7f7af89b44bda67cfa183a70a8b76d988d9d3036b8` |

From this directory use Python 3.9+, C++17 and verified Node 20 SDK headers:

```text
python build-validation.py <release-archive> <node-include-directory>
npm pack --ignore-scripts
```

For Windows use an x64 MSVC developer prompt and append `--node-lib <node.lib>`
to the Python command. The builder checks the archive digest before extracting
headers, the exact versioned library, `LICENSE.txt` (MIT) and `NOTICE.txt`
(including third-party BSD notices). It compiles against official signatures.
The loader checks the library digest and obtains `SymCryptModuleInitEx`, key
allocate/set/get/free, and pure `SymCryptMlDsaSign` from the exact packaged path.
The loader also checks the platform build's addon digest before loading it. This
detects asset corruption; it is not a signature authenticating the package itself.
There is no ambient SymCrypt import or download.

Each hosted job builds and packs locally, then installs tarballs outside the checkout
with npm offline, lifecycle scripts disabled and an empty tool PATH. No CI artifact
is uploaded. Each image verifies native and companion ESM/CJS assertions with JDK 25,
including all four grants and rejection before POST. Native signing is exercised
again while the installed SymCrypt library deliberately has an invalid digest.
Isolated child processes enable Node FIPS mode after credential construction to
verify that first signing, cached JWT reuse, renewal and transport handoff fail
closed. These checks do not change host policy or establish FIPS certification.

Install the local tarball alongside the matching MSAL Node build in a clean application:

```text
npm install --offline --ignore-scripts ./azure-msal-node-symcrypt-0.0.0-validation.1.tgz
```

The tarball has no dependencies, build hooks or consumer compiler requirement.
Use the existing `auth.clientCertificate` settings. A missing companion reports
“not installed”; an unsupported platform, incompatible build or missing native
asset reports “incompatible”. Errors occur before the token POST.

## Patch ownership and release gate

MSAL Node maintainers own package selection, native binding, validation, dependency
monitoring and rebuilding on SymCrypt or Node security updates; upstream owns
SymCrypt fixes. Update the archive and library pins, confirm headers, exported
symbols and notices, and rerun packed grant/signature, baseline and failure tests
on each claimed platform. Obtain separate redistribution/security approval before
changing `private`, signing/distributing binaries or adding any registry dependency.
