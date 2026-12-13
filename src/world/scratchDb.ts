import { tmpdir } from "node:os";
import { resolve, sep } from "node:path";

/**
 * The owner's workspace rules, hard rule 2: a run never writes to a real database. run-dmcp opens whatever
 * `DMCP_DB_PATH` names, and with nothing set it opens its default library. So every entry point that
 * loads a world calls this first: `:memory:`, or a file under a temp directory, and nothing else.
 */
const SCRATCH_ROOTS = ["/tmp", "/private/tmp", resolve(tmpdir())];

export function assertScratchDatabase(env: Readonly<Record<string, string | undefined>> = process.env): void {
  const path = env.DMCP_DB_PATH;
  if (path === undefined || path === "") {
    throw new Error("DMCP_DB_PATH is unset, so run-dmcp would open its default library; set it to :memory: or a file under /tmp");
  }
  if (path === ":memory:") return;
  const absolute = resolve(path);
  if (!SCRATCH_ROOTS.some((root) => absolute.startsWith(root + sep))) {
    throw new Error(`DMCP_DB_PATH '${path}' is not a scratch database (:memory: or a file under ${SCRATCH_ROOTS.join(" or ")})`);
  }
}
