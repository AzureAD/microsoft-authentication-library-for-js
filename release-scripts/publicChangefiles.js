const { execFileSync } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");

function withoutAttribution(entry) {
    const result = { ...entry };
    delete result.author;
    delete result.email;
    if (result.changes) {
        result.changes = result.changes.map(withoutAttribution);
    }
    return result;
}

function normalizeMarkdown(text) {
    // Legacy Markdown adds quotes and PR suffixes absent from its JSON.
    return String(text)
        .replace(/\\([!"#$%&'()*+,\-./:;<=>?@[\\\]^_`{|}~])/g, "$1")
        .replace(/"/g, "")
        .replace(/\s+/g, " ")
        .trim()
        .replace(/\s+\(#\d+\)$/, "");
}

function cleanMarkdownEntry(text, entry) {
    const expected = normalizeMarkdown(entry.comment);
    const ends = [
        text.length,
        ...[...text.matchAll(/\r?\n[ \t]*\r?\n/g)].map((match) => match.index),
    ];
    for (const end of ends) {
        const body = text.slice(0, end).trimEnd();
        if (normalizeMarkdown(body) === expected) return text;
        if (!body.endsWith(")")) continue;
        let cut = body.lastIndexOf(" (");
        while (cut >= 0) {
            const author = normalizeMarkdown(body.slice(cut + 2, -1));
            if (
                normalizeMarkdown(body.slice(0, cut)) === expected &&
                [entry.author, entry.email].some(
                    (value) =>
                        typeof value === "string" &&
                        normalizeMarkdown(value) === author
                )
            ) {
                return body.slice(0, cut) + text.slice(body.length);
            }
            cut = cut > 0 ? body.lastIndexOf(" (", cut - 1) : -1;
        }
    }
}

function removeMarkdownAuthors(markdown, changelog) {
    const versions = new Map();
    for (const version of changelog.entries) {
        if (!versions.has(version.version)) versions.set(version.version, []);
        versions.get(version.version).push(version);
    }
    const sectionTypes = {
        "major changes": "major",
        "major changes (pre-release)": "premajor",
        "minor changes": "minor",
        "minor changes (pre-release)": "preminor",
        patches: "patch",
        "patches (pre-release)": "prepatch",
        changes: "prerelease",
    };
    const unmatched = [];
    const result = markdown
        .split(/(?=^#{1,2}[ \t]+)/m)
        .map((block) => {
            const heading = /^#{1,2}[ \t]+([^\r\n]+)/.exec(block);
            const candidates = heading && versions.get(heading[1].trim());
            const date = /\r?\n[ \t]*\r?\n([^\r\n]+)/.exec(block)?.[1];
            const dateIndex = candidates?.findIndex(
                (version) => version.date === date
            );
            const version = candidates?.splice(
                dateIndex >= 0 ? dateIndex : 0,
                1
            )[0];
            if (!version) return block;
            const allEntries = Object.entries(version.comments)
                .filter(([type]) => type !== "none")
                .flatMap(([, entries]) => entries);
            const matched = new Set();
            const unmatchedAuthors = new Set();
            const authors = new Set(
                allEntries
                    .flatMap((entry) => [entry.author, entry.email])
                    .filter((author) => typeof author === "string")
                    .map(normalizeMarkdown)
            );
            const cleaned = block
                .split(/(?=^###[ \t]+)/m)
                .map((section) => {
                    const title = /^###[ \t]+([^\r\n]+)/.exec(section);
                    const entries = [
                        ...(title
                            ? version.comments[
                                  sectionTypes[title[1].trim().toLowerCase()]
                              ] ?? []
                            : []),
                        ...allEntries,
                    ];
                    return section.replace(
                        /^([-+*][ \t]+)([\s\S]*?)(?=^[-+*][ \t]+|(?![\s\S]))/gm,
                        (bullet, prefix, text) => {
                            for (const entry of entries) {
                                if (matched.has(entry)) continue;
                                const result = cleanMarkdownEntry(text, entry);
                                if (result === undefined) continue;
                                matched.add(entry);
                                return prefix + result;
                            }
                            for (const match of text.matchAll(
                                /\(([^()\r\n]*)\)(?=\r?$)/gm
                            )) {
                                const author = normalizeMarkdown(match[1]);
                                if (authors.has(author))
                                    unmatchedAuthors.add(author);
                            }
                            return bullet;
                        }
                    );
                })
                .join("");
            // Legacy Markdown can contain entries absent from JSON, and vice versa.
            if (
                Object.entries(version.comments).some(
                    ([type, entries]) =>
                        type !== "none" &&
                        entries.some(
                            (entry) =>
                                !matched.has(entry) &&
                                [entry.author, entry.email].some(
                                    (author) =>
                                        typeof author === "string" &&
                                        author !== "beachball" &&
                                        unmatchedAuthors.has(
                                            normalizeMarkdown(author)
                                        )
                                )
                        )
                )
            )
                unmatched.push(version.version);
            return cleaned;
        })
        .join("");
    if (unmatched.length) {
        throw new Error(
            `Cannot match attributed changelog entries for ${unmatched.join(
                ", "
            )}; retain JSON metadata until the Markdown is reconciled.`
        );
    }
    return result;
}

function removeChangelogAuthors(packagePath) {
    const jsonPath = path.join(packagePath, "CHANGELOG.json");
    if (!fs.existsSync(jsonPath)) return;
    const changelog = JSON.parse(fs.readFileSync(jsonPath, "utf8"));
    const markdownPath = path.join(packagePath, "CHANGELOG.md");
    const markdown = fs.existsSync(markdownPath)
        ? fs.readFileSync(markdownPath, "utf8")
        : undefined;
    const cleaned =
        markdown === undefined
            ? undefined
            : removeMarkdownAuthors(markdown, changelog);
    let changed = false;
    for (const version of changelog.entries) {
        for (const entries of Object.values(version.comments)) {
            for (const entry of entries) {
                for (const field of ["author", "email"]) {
                    if (!Object.hasOwn(entry, field)) continue;
                    delete entry[field];
                    changed = true;
                }
            }
        }
    }
    if (cleaned !== markdown) fs.writeFileSync(markdownPath, cleaned);
    if (changed) {
        fs.writeFileSync(jsonPath, JSON.stringify(changelog, null, 2) + "\n");
    }
}

function createChangefiles(root, args) {
    const changeDir = path.join(root, "change");
    const before = new Set(
        fs.existsSync(changeDir) ? fs.readdirSync(changeDir) : []
    );
    const beachballPackage = require.resolve("beachball/package.json");
    const beachballBin = require(beachballPackage).bin.beachball;
    execFileSync(
        process.execPath,
        [
            path.resolve(path.dirname(beachballPackage), beachballBin),
            "change",
            "--branch",
            "origin/dev",
            ...args,
            "--no-commit",
        ],
        { cwd: root, stdio: "inherit" }
    );
    if (!fs.existsSync(changeDir)) return;
    const files = fs
        .readdirSync(changeDir)
        .filter((file) => file.endsWith(".json") && !before.has(file))
        .map((file) => path.join("change", file));
    if (!files.length) return;
    for (const file of files) {
        const absolute = path.join(root, file);
        const entry = JSON.parse(fs.readFileSync(absolute, "utf8"));
        fs.writeFileSync(
            absolute,
            JSON.stringify(withoutAttribution(entry), null, 2) + "\n"
        );
    }
    const git = (...gitArgs) =>
        execFileSync("git", gitArgs, { cwd: root, stdio: "inherit" });
    git("add", "--", ...files);
    const noCommit = args.some(
        (arg, index) =>
            arg === "--no-commit" ||
            arg === "--commit=false" ||
            (arg === "--commit" && args[index + 1] === "false")
    );
    if (!noCommit)
        git("commit", "--only", "-m", "Change files", "--", ...files);
}

if (require.main === module) {
    createChangefiles(path.resolve(__dirname, ".."), process.argv.slice(2));
}

module.exports = {
    withoutAttribution,
    removeChangelogAuthors,
    createChangefiles,
};
