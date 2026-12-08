import { isClientHostEnvironment } from "./clientHostEnvironment";
import {
  PrimaryConnectionTarget,
  SshConnectionTarget,
} from "@t3tools/client-runtime/connection";
import { EnvironmentId } from "@t3tools/contracts";
import { Atom, AtomRegistry } from "effect/reactivity";
import { describe, expect, it } from "vite-plus/test";

import { createLocalEnvironmentIdAtom } from "./primaryEnvironment";

const PRIMARY = EnvironmentId.make("primary");
const SERVICE = EnvironmentId.make("service");
const REMOTE = EnvironmentId.make("remote");

function localEnvironmentId(input: {
  primary: EnvironmentId | null;
  host: string | null;
  catalog: ReadonlyArray<EnvironmentId>;
}) {
  const atom = createLocalEnvironmentIdAtom({
    primaryEnvironmentIdAtom: Atom.make(input.primary),
    hostEnvironmentIdAtom: Atom.make(input.host),
    catalogValueAtom: Atom.make({ entries: new Map(input.catalog.map((id) => [id, null])) }),
  });
  return AtomRegistry.make().get(atom);
}

describe("localEnvironmentIdAtom", () => {
  it("uses the connected background service sharing the app's T3 home when there is no primary", () => {
    expect(localEnvironmentId({ primary: null, host: "service", catalog: [REMOTE, SERVICE] })).toBe(
      SERVICE,
    );
  });
});
