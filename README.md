# npc-minds

**A game-independent TypeScript project for designing and measuring NPC minds.** It explores how language models can propose actions and interpret the open world while code and a referee enforce the rules and read outcomes from persistent world state. It belongs to no particular game and builds on the published [`run-dmcp`](https://www.npmjs.com/package/run-dmcp) package, which a client brings as a peer dependency (tested here at an exact version pin).

The central implemented pattern is an open-world puzzle loop: an NPC plans in prose and commits one concrete step; a referee judges that step against the declared world; `run-dmcp` resolves it; then the next observation and goal check come from engine state. This keeps a model's interpretation at the boundary of the rules instead of letting it authoritatively change the scoreboard.

## What it contains

- **World authoring and checks.** Creates structured puzzle worlds from problem text, records authoring provenance, applies reusable authoring lessons, validates world structure, and supports human/model audits before a world is played.
- **NPC and referee loop.** Runs the NPC against authored worlds, has a referee return bounded rulings in closed keys, resolves changes through the engine, and checks goals from state. Scripted model adapters support deterministic tests; live model adapters support experiments.
- **Interactive lab.** `npm run lab` serves a local page for authoring or selecting a world, checking and auditing it, then stepping through a run. Together mode lets a person join the NPC in the same world. Lab and together sessions are exploratory, not benchmark measurements.
- **Evaluation tools.** Draws held-out problem sets, builds and scores referee sets, records run results, and audits worlds and reports. Tuning and held-out data are kept distinct so a run can be evaluated against its intended set.
- **A generic choice for client projects.** `src/index.ts` is the public entry: the mixed-world mind's choice with no world in it (a concave worth over weighted stakes, a rolled-back probe, and code choosing among candidates or holding back). A client project depends on this repository at an exact pin and imports only that entry.
- **The household: many minds on a clock.** `household` in the same entry holds the general pieces for a world that does not wait, with several minds and no opponent: the loop (whoever is free chooses, time passes to the next moment), asking again after a reply that breaks a rule, the seats' words and how replies are read by labels, talk (who a line is to, answering at once, a cap), what a mind is told of its day, and the measures a day is judged by. The world itself stays the client's. See [the household plan](docs/PLAN-2026-12-21-HOUSEHOLD.md).
- **A condition list.** `renderConditions` in the same entry says to a mind what unlocks each act, as a flat numbered list: clauses joined only by "and", the actor always named, each line marked from the reader's own side. The client builds the list from the constants its rules enforce. Not yet measured with a mind.
- **Broader mind designs.** The architecture and design notes cover open, closed, and mixed worlds; bounded improvised rulings and precedent; and the planned pattern where a referee rules candidate actions in a rolled-back probe before code chooses among them. The mixed-world rival design is not yet a completed, measured capability.

## Start here

- [Architecture](docs/ARCHITECTURE.md) — scope, findings, evaluation method, and how the mind patterns fit together.
- [Rulings](docs/RULINGS.md) — the boundary between fiction, model interpretation, and code-enforced state.
- [Open-world design](docs/DESIGN.md) — the puzzle loop, its decisions, and its measurement plan.
- [Mixed-world rival design](docs/DESIGN-2026-11-05-MIXED-RIVAL.md) — current design for candidate actions, referee probes, and code choice.
- [Working rules](CLAUDE.md) — data handling, model chairs, database safeguards, and development constraints.

## Setup and commands

Requires Node.js and npm. Install the exact dependencies from the lockfile:

```bash
npm ci
```

Common commands:

```bash
npm run lab                         # local interactive lab at 127.0.0.1:8766
npm run check-worlds                # validate every stored world set
npm run audit-worlds -- tuning      # audit worlds before a measured run
npm run author -- tuning            # author a world set (requires the configured author model)
npm run play -- tuning              # run selected worlds with the configured model chairs
npm run score -- <run-directory>    # score a run
npm run test:run                    # run the unit suite
```

The CLIs print their accepted arguments; `package.json` lists all available commands. Authoring needs an OpenAI API key. The recorded NPC chair uses Ollama, and the referee chair uses the keyless Claude CLI; provider and model settings are described in [CLAUDE.md](CLAUDE.md). The lab binds to localhost. A measured play run can load Gemma onto a shared GPU, so follow the run procedure in `CLAUDE.md` before starting one. All runs are restricted to an in-memory or temporary SQLite database. The set-drawing commands write new dataset files and refuse to overwrite an existing set; inspect their usage before running them.

## Development

```bash
npm run lint
npm run typecheck
npm run test:run
npm run build
```

The codebase is TypeScript and imports the published `run-dmcp` package. Do not link it to a neighboring checkout or replace the exact dependency pin with a workspace or local path.


## Releasing

npc-minds is published to npm by a tag, as run-dmcp is. `.github/workflows/release.yml` runs on GitHub's hosted runners
when a `v*.*.*` tag is pushed. It checks that the tag names the version in `package.json`, then runs lint, typecheck,
the tests and the build, and publishes with npm's trusted publishing (no token anywhere).

**One-time setup for a package that has never been published (0.2.0 is the first).** npm only lets you add a trusted
publisher to a package that already exists, so the first publish is by hand:

1. From a clean checkout of `main` at the commit to publish: `npm ci && npm run test:run && npm run build`.
2. `npm login` (your own account, with 2FA), then `npm publish`. The package is unscoped, so it is public. `prepare` builds `dist/`.
3. On npmjs.com, open the package, then Settings, then Trusted publisher, and add: publisher GitHub Actions, organization
   `JavaDerek`, repository `npc-minds`, workflow file `release.yml`, environment empty.
4. Push the tag for the version already published: `git tag v0.2.0 && git push origin v0.2.0`. The workflow runs, finds
   that 0.2.0 is already on the registry and fails at the publish step; that failure is expected and harmless, and it
   proves the gates pass. Skip this step if you prefer: the next release is the first one the workflow publishes.

**Every release after that:** set `version` in `package.json`, commit and push to `main`, then
`git tag vX.Y.Z && git push origin vX.Y.Z`. A client pins the exact version.

## History and licence

This repository was published on 2026-12-12 with a fresh history. The reports under `docs/reports/` were written during earlier development and cite commit ids (`code 3d81bcf`) from that history, which is not public; read them as provenance, not as links. The issues open at publication were copied across with their numbers kept. Paths written `$OWN_RAW/...` are raw run material kept outside the repository (see [CLAUDE.md](CLAUDE.md), "Data").

The code is under the [MIT licence](LICENSE). The problem text under `data/macgyver/`, and wherever it is quoted in worlds, prompts and audit pages, comes from the MacGyver dataset under the Apache License 2.0; see [data/macgyver/ATTRIBUTION.md](data/macgyver/ATTRIBUTION.md).
