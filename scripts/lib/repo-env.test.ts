// @effect-diagnostics nodeBuiltinImport:off - Tests exercise root env file precedence directly.
import * as NodeFS from "node:fs";
import * as NodeOS from "node:os";
import * as NodePath from "node:path";
import { afterEach, describe, expect, it } from "vite-plus/test";

import { loadRepoEnv } from "./repo-env.ts";

const temporaryDirectories: string[] = [];

afterEach(() => {
  for (const directory of temporaryDirectories.splice(0)) {
    NodeFS.rmSync(directory, { recursive: true, force: true });
  }
});

describe("loadRepoEnv", () => {
  it("applies process, root local, and root precedence in that order", () => {
    const repoRoot = makeTemporaryDirectory();
    NodeFS.writeFileSync(NodePath.join(repoRoot, ".env"), "M4CODE_PORT=1\nM4CODE_HOST=root\n");
    NodeFS.writeFileSync(NodePath.join(repoRoot, ".env.local"), "M4CODE_PORT=2\n");

    expect(loadRepoEnv({ baseEnv: {}, repoRoot })).toMatchObject({
      M4CODE_PORT: "2",
      M4CODE_HOST: "root",
    });
    expect(loadRepoEnv({ baseEnv: { M4CODE_PORT: "3" }, repoRoot })).toMatchObject({
      M4CODE_PORT: "3",
      M4CODE_HOST: "root",
    });
  });
});

function makeTemporaryDirectory() {
  const directory = NodeFS.mkdtempSync(NodePath.join(NodeOS.tmpdir(), "t3code-repo-env-"));
  temporaryDirectories.push(directory);
  return directory;
}
