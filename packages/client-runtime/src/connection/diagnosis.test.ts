import { describe, expect, it } from "@effect/vitest";

import { presentConnectionDiagnosis } from "./diagnosis.ts";
import {
  AVAILABLE_CONNECTION_STATE,
  ConnectionTransientError,
  type ConnectionAttemptError,
  type SupervisorConnectionState,
} from "./model.ts";

const backoff = (lastFailure: ConnectionAttemptError): SupervisorConnectionState => ({
  ...AVAILABLE_CONNECTION_STATE,
  desired: true,
  network: "online",
  phase: "backoff",
  attempt: 3,
  lastFailure,
  retryAt: Date.UTC(2026, 9, 19, 12, 0, 30),
});

const diagnose = (state: SupervisorConnectionState) =>
  presentConnectionDiagnosis({ hostLabel: "Mac mini", state });

describe("presentConnectionDiagnosis", () => {
  it("names the host when it did not answer", () => {
    const diagnosis = diagnose(
      backoff(
        new ConnectionTransientError({
          reason: "remote-unavailable",
          detail: "no answer",
          hop: "server",
          failureCause: "origin_unreachable",
        }),
      ),
    );
    expect(diagnosis?.hops.map((hop) => `${hop.hop}:${hop.result}`)).toEqual([
      "device:ok",
      "server:failed",
    ]);
  });
});
