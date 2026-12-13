// Process-wide: never touch a real database, in any test (the owner's workspace rules, hard rule 2,
// this repository's CLAUDE.md). run-dmcp resolves DMCP_DB_PATH lazily on the first
// `getDatabase()` call, so setting it here, before any test imports run, is enough.
process.env.DMCP_DB_PATH = ":memory:";
