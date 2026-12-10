/** Loads an explicitly installed, compatible validation companion. */
export function loadCompanion(): {
    importSeed(parameter: number, seed: Buffer): {
        publicKey: Buffer;
        sign(message: Buffer): Buffer;
    };
};
