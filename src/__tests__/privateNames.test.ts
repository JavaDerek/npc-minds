/**
 * Nothing in this repository names the owner's machines, private projects or private folders.
 *
 * Reports and handoffs here are written during live work, on a particular machine, beside other projects, and that
 * is exactly when a host name, a home-folder path or a neighbour's project name gets typed into one. Each is useless
 * to any other reader and some are nobody else's business. So the file says what the thing IS ("the GPU host",
 * "the card's other tenant", "`$OWN_RAW/...`" for raw material kept outside the repository; CLAUDE.md, "Data") and this
 * test fails when it is named instead.
 *
 * Two kinds of rule:
 *
 *  - SHAPES are ordinary patterns: an address, a path in someone's home folder, a secrets file. They need no list.
 *  - NAMES are kept as salted hashes, never as words, because a guard that spelt out the names would itself be the
 *    one file that names them. Every word (and every pair of adjacent words) in a file is hashed and looked up. This
 *    keeps the names out of plain text and out of search; it is not secrecy, since a short word can be guessed and
 *    checked. To add one, hash it lower-case, words separated by one space:
 *
 *      node -e 'console.log(require("crypto").createHash("sha256").update("npc-minds private-names v1:" + process.argv[1]).digest("hex"))' "two words"
 *
 * It scans tracked files and untracked ones that are not ignored, so it fires while a file is being written, before
 * `git add`. This file alone is left out, because it has to show an example of each shape. Commit messages are
 * outside its reach: keep the same rule there by hand.
 */
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const REPO_ROOT = resolve(__dirname, "..", "..");
const SALT = "npc-minds private-names v1:";

const SHAPES: Array<{ pattern: RegExp; what: string; instead: string }> = [
  {
    pattern: /\b(?!127\.0\.0\.1\b|0\.0\.0\.0\b)(?:\d{1,3}\.){3}\d{1,3}\b/,
    what: "a network address that is not loopback",
    instead: "name the role (the GPU host); the address comes from the environment at run time",
  },
  {
    pattern: /\/(?:Users|home)\/(?!someone\/)[A-Za-z0-9._-]+\//,
    what: "an absolute path in a person's home folder",
    instead: "a path relative to the repository, or `$OWN_RAW/...` for raw material kept outside it (a fixture may use /Users/someone/)",
  },
  {
    pattern: /(?<![\w)])~\/[\w.-]/,
    what: "a path in the owner's home folder",
    instead: "a path relative to the repository, or `$OWN_RAW/...` for raw material kept outside it",
  },
  {
    pattern: /-Users-[a-z]/,
    what: "a session scratch path that carries a login name",
    instead: "say where the material is kept now, or that it was not kept",
  },
  {
    pattern: /secrets\.env|\/etc\/[\w.-]+\/[\w.-]*secret/i,
    what: "the location of a secrets file",
    instead: "say only which environment variable a command needs",
  },
];

/** sha256(SALT + name) -> what the name is, said without the name. The numbers are the name's word lengths. */
const NAMES: Array<{ hash: string; lengths: number[]; what: string; instead: string }> = [
  { hash: "072f927e35cc84d0ac9df80f013ac62207a5f75b2405b73978a2db7886664eba", lengths: [5], what: "the GPU host's own name", instead: "\"the GPU host\"" },
  { hash: "49bd1df9b0ddb18800a0ea771610e0f661bed83dbf556926b288acf1afb1a5a4", lengths: [4], what: "the project that shares the card", instead: "\"the card's other tenant\"" },
  { hash: "3b8f0cc4d4b8f7daae3a3a08b4f204ad8135bd3511af8865aa3506f56618a0af", lengths: [9], what: "the VPN product in use", instead: "\"the VPN\"" },
  { hash: "6b9388315b8df629700cb07c521046d81536146fd6e91f8e7bf63085f24aee0f", lengths: [11], what: "a private project unrelated to this one", instead: "nothing: it has no place here" },
  { hash: "98310c3afa20000e32bd431ed690cd20b98608b51f0121ee63d9855b569fb63e", lengths: [13], what: "the owner's login name", instead: "a path relative to the repository" },
  { hash: "6fc303624e01bf4d26db09d9d21ef3801949ba495192f254c456f5f089ef3472", lengths: [3, 10], what: "the private raw-material folder's name", instead: "`$OWN_RAW/...`" },
  { hash: "f3f616400d8d102f744ba9e2d13cdac60e785605395dbf6febe39011c73f5756", lengths: [5, 8], what: "the private game repository's name", instead: "the game's name alone, as the public engine does" },
  { hash: "747cffb4a72cf12852b486fd7dcf20fd0cffb3235e04c15af1915f68aa1ef9de", lengths: [3, 7], what: "the local archive folder's name", instead: "\"the local archive\"" },
];

const hashOf = (name: string): string => createHash("sha256").update(SALT + name).digest("hex");
const SINGLE = new Map(NAMES.filter((n) => n.lengths.length === 1).map((n) => [n.hash, n]));
const PAIR = new Map(NAMES.filter((n) => n.lengths.length === 2).map((n) => [n.hash, n]));
const SINGLE_LENGTHS = new Set([...SINGLE.values()].map((n) => n.lengths[0]));
const PAIR_LENGTHS = new Set([...PAIR.values()].map((n) => n.lengths.join("+")));

function scannedFiles(): string[] {
  const list = (args: string[]) => execFileSync("git", ["ls-files", ...args], { cwd: REPO_ROOT, encoding: "utf8" }).split("\n");
  return [...new Set([...list([]), ...list(["--others", "--exclude-standard"])])]
    .filter(Boolean)
    .filter((f) => f !== "src/__tests__/privateNames.test.ts") // its own examples of each shape, below; it holds no name
    .filter((f) => !/package-lock\.json$/.test(f))
    .filter((f) => !/\.(png|jpe?g|gif|webp|ico|woff2?|ttf|otf|zip|gz)$/i.test(f));
}

/** Every finding in one text, as "line N: what -- what to write instead". */
function findings(text: string): string[] {
  type Name = (typeof NAMES)[number];
  const out: string[] = [];
  const seen = new Map<string, Name | null>();
  const lookup = (key: string, table: Map<string, Name>): Name | null => {
    let hit = seen.get(key);
    if (hit === undefined) seen.set(key, (hit = table.get(hashOf(key)) ?? null));
    return hit;
  };
  text.split("\n").forEach((line, i) => {
    for (const s of SHAPES) if (s.pattern.test(line)) out.push(`line ${i + 1}: ${s.what} -- ${s.instead}`);
    const words = line.toLowerCase().match(/[a-z0-9]+/g) ?? [];
    words.forEach((w, j) => {
      const next = words[j + 1];
      const single = SINGLE_LENGTHS.has(w.length) ? lookup(w, SINGLE) : null;
      const pair = next && PAIR_LENGTHS.has(`${w.length}+${next.length}`) ? lookup(`${w} ${next}`, PAIR) : null;
      for (const n of [single, pair]) if (n) out.push(`line ${i + 1}: ${n.what} -- write ${n.instead}`);
    });
  });
  return out;
}

describe("the guard itself", () => {
  it("passes ordinary text, loopback addresses, a scripted host and a fixture's home folder", () => {
    expect(findings("Ollama on the GPU host; base URL from OWN_NPC_BASE_URL, e.g. http://ollama.test:11434")).toEqual([]);
    expect(findings("serves on 127.0.0.1:8766 only")).toEqual([]);
    expect(findings('assertScratchDatabase({ DMCP_DB_PATH: "/Users/someone/games/data/games.db" })')).toEqual([]);
    expect(findings("Raw replies: `$OWN_RAW/fights-2026-11-06/costProbe.json`; about ~40% of runs; run-dmcp 0.11.0")).toEqual([]);
  });

  it("finds each shape", () => {
    expect(findings("tunnel to 10.1.2.3 first")).toHaveLength(1);
    expect(findings("copied from /Users/alex/work/results.json")).toHaveLength(1);
    expect(findings("see `~/notes/brief.md`")).toHaveLength(1);
    expect(findings('"log": "/private/tmp/x/-Users-alex-work/log.jsonl"')).toHaveLength(1);
    expect(findings("the key is in /etc/app/secrets.env on that machine")).toHaveLength(1);
  });

  it("finds a hashed name as a word or a pair of words, in any case and with any separator, and nothing longer", () => {
    const name = { hash: hashOf("zzqx"), lengths: [4], what: "w", instead: "i" };
    const pair = { hash: hashOf("zzq vvvvk"), lengths: [3, 5], what: "w", instead: "i" };
    SINGLE.set(name.hash, name);
    PAIR.set(pair.hash, pair);
    SINGLE_LENGTHS.add(4);
    PAIR_LENGTHS.add("3+5");
    try {
      expect(findings("Gemma on ZZQX tonight")).toHaveLength(1);
      expect(findings("http://zzqx:11434 and zzqx-lan")).toHaveLength(2);
      expect(findings("raw in zzq-vvvvk/out and Zzq_Vvvvk")).toHaveLength(2);
      expect(findings("zzqxes and azzqx are other words")).toEqual([]);
    } finally {
      SINGLE.delete(name.hash);
      PAIR.delete(pair.hash);
    }
  });
});

describe("no private name or path in the repository", () => {
  it("every tracked or about-to-be-tracked file says what a thing is, never what the owner calls it", () => {
    const offences: string[] = [];
    for (const file of scannedFiles()) {
      let text: string;
      try {
        text = readFileSync(resolve(REPO_ROOT, file), "utf8");
      } catch {
        continue; // deleted in the working tree but still listed
      }
      for (const f of findings(text)) offences.push(`${file}: ${f}`);
    }
    expect(offences, `${offences.length} private names or paths:\n${offences.slice(0, 60).join("\n")}`).toEqual([]);
  });
});
