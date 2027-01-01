const {
    removeChangelogAuthors,
} = require("./release-scripts/publicChangefiles");

module.exports = {
    branch: "dev",
    access: "public",
    changehint:
        "Need to run the following command before merging this PR: npm run beachball:change",
    scope: ["lib/*", "extensions/*"],
    ignorePatterns: [
        "**.md",
        "**.png",
        "**.spec.ts",
        "**/docs/**",
        "**/package-lock.json",
    ],
    changelog: {
        customRenderers: {
            renderEntry(entry, renderInfo) {
                // Beachball's built-in renderer omits attribution for this sentinel.
                return renderInfo.defaultRenderers.renderEntry(
                    { ...entry, author: "beachball" },
                    renderInfo
                );
            },
        },
    },
    hooks: {
        postbump: removeChangelogAuthors,
    },
};
