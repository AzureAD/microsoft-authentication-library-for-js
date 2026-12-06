/*
 * Copyright (c) Microsoft Corporation. All rights reserved.
 * Licensed under the MIT License.
 */

import java.io.BufferedReader;
import java.io.ByteArrayInputStream;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.security.Signature;
import java.security.cert.CertificateFactory;
import java.util.Base64;

// Verify locally with JDK 24+. Read input from a pipe; never log it.
class VerifyMlDsa {
    public static void main(String[] args) throws Exception {
        var lines = new BufferedReader(new InputStreamReader(System.in, StandardCharsets.US_ASCII));
        var leaf = CertificateFactory.getInstance("X.509").generateCertificate(
            new ByteArrayInputStream(Base64.getDecoder().decode(lines.readLine())));
        var jws = lines.readLine().split("\\.", -1);
        var verifier = Signature.getInstance(args[0]);
        verifier.initVerify(leaf.getPublicKey());
        verifier.update((jws[0] + "." + jws[1]).getBytes(StandardCharsets.US_ASCII));
        if (!verifier.verify(Base64.getUrlDecoder().decode(jws[2]))) {
            throw new AssertionError("Invalid ML-DSA signature");
        }
    }
}
