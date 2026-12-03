module.exports = {
    displayName: "ExpressSample",
    rootDir: __dirname,
    globals: {
        __PORT__: 3000,
        __STARTCMD__: "npm run start:e2e",
    },
    preset: "../../e2eTestUtils/jest-puppeteer-utils/jest-preset.js",
    globalSetup: "<rootDir>/test/jestSetup.cjs",
    maxWorkers: 1, // Tests share one sample server whose MSAL version can be switched at runtime.
    testTimeout: 120000, // tests involve published-version downloads + multiple sign-in flows
};
