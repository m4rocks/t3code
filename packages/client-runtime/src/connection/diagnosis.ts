import * as DateTime from "effect/DateTime";

import type {
  ConnectionAttemptError,
  ConnectionFailureCause,
  ConnectionHop,
  SupervisorConnectionState,
} from "./model.ts";
import { mFallback, msg } from "gt-i18n";
import type { M } from "gt-i18n";

export type ConnectionHopResult = "ok" | "failed" | "unchecked";

export interface ConnectionDiagnosisHop {
  readonly hop: ConnectionHop;
  readonly label: string;
  readonly result: ConnectionHopResult;
}

export interface ConnectionDiagnosis {
  /** Names the part that failed, e.g. "m4code on Mac mini did not answer". */
  readonly headline: string;
  readonly hops: ReadonlyArray<ConnectionDiagnosisHop>;
  readonly steps: ReadonlyArray<string>;
  readonly facts: ReadonlyArray<readonly [label: string, value: string]>;
}

export interface ConnectionDiagnosisInput {
  readonly hostLabel: string;
  readonly state: SupervisorConnectionState;
  readonly clientVersion?: string | undefined;
  readonly serverVersion?: string | null | undefined;
}

interface Located {
  readonly hop: ConnectionHop;
  readonly cause: ConnectionFailureCause | "offline" | "outdated" | null;
  /** The failure named no hop, so the hops before this one were never probed. */
  readonly guessed?: true;
}

function locate(input: ConnectionDiagnosisInput): Located | null {
  const failure = input.state.lastFailure;
  if (input.state.network === "offline" || input.state.phase === "offline") {
    return { hop: "device", cause: "offline" };
  }
  if (failure?._tag === "ConnectionBlockedError" && failure.serverUpdateRequired) {
    return { hop: "server", cause: "outdated" };
  }
  if (failure?.hop !== undefined) {
    return { hop: failure.hop, cause: failure.failureCause ?? null };
  }
  if (failure !== null) return { hop: "server", cause: null, guessed: true };
  return null;
}

function headline(
  host: string,
  located: Located,
  failure: ConnectionAttemptError | null,
  resolve: M,
): string {
  switch (located.cause) {
    case "offline":
      return resolve(msg("This device is offline"));
    case "approval_pending":
      return resolve(msg`${{ host }} is waiting for someone to approve this device`);
    case "outdated":
      return resolve(msg`${{ host }} runs an older m4code`);
    case "clock_skew":
      return resolve(msg("This device's clock is off"));
    case "invalid_response":
      return resolve(msg`m4code on ${{ host }} sent an unexpected answer`);
    case "timeout":
      return resolve(msg`${{ host }} did not answer in time`);
    default:
      break;
  }
  switch (located.hop) {
    case "device":
      return resolve(msg("This device could not prepare the connection"));
    default:
      return failure?.reason === "authentication" || failure?.reason === "permission"
        ? resolve(msg`m4code on ${{ host }} did not accept this device`)
        : resolve(msg`m4code on ${{ host }} did not answer`);
  }
}

function steps(
  host: string,
  located: Located,
  failure: ConnectionAttemptError | null,
  resolve: M,
): string[] {
  switch (located.cause) {
    case "offline":
      return [resolve(msg("Connect this device to the internet. m4code reconnects on its own."))];
    case "approval_pending": {
      const code =
        failure?._tag === "ConnectionTransientError" ? failure.verificationCode : undefined;
      return [
        code
          ? resolve(
              msg`On a device already connected to ${{ host }}, open Settings > Sharing & access and approve the device showing ${{ code }}.`,
            )
          : resolve(
              msg`On a device already connected to ${{ host }}, open Settings > Sharing & access and approve this device.`,
            ),
        resolve(
          msg`Or run \`t3 auth connect-device approve ${{ code: code ?? "<code>" }}\` on ${{ host }}.`,
        ),
      ];
    }
    case "outdated":
      return [resolve(msg`Update m4code on ${{ host }}.`)];
    case "clock_skew":
      return [
        resolve(
          msg`Turn on automatic date and time on this device and on ${{ host }}, then retry.`,
        ),
      ];
    case "invalid_response":
      return [resolve(msg`Open or restart m4code on ${{ host }}.`)];
    default:
      break;
  }
  switch (located.hop) {
    case "device":
      return [
        resolve(msg("Restart m4code on this device.")),
        resolve(msg`If it keeps failing, remove ${{ host }} from this device and add it again.`),
      ];
    default:
      return failure?.reason === "authentication"
        ? [
            resolve(
              msg`This device's sign-in to ${{ host }} expired or was revoked. Pair it again with a new pairing link from ${{ host }}.`,
            ),
          ]
        : [
            resolve(msg`Make sure m4code is running on ${{ host }}.`),
            resolve(msg("Retry. If it keeps failing, copy the diagnostics.")),
          ];
  }
}

const HOP_ORDER: ReadonlyArray<ConnectionHop> = ["device", "server"];

function hopLabel(hop: ConnectionHop, host: string, resolve: M): string {
  return hop === "device"
    ? resolve(msg("This device"))
    : resolve(msg`m4code on ${{ host }}`);
}

/**
 * Turns a connection state into what failed, in order, and what to try. Returns
 * null when nothing has failed. Web renders this model.
 */
export function presentConnectionDiagnosis(
  input: ConnectionDiagnosisInput,
  resolve: M = mFallback,
): ConnectionDiagnosis | null {
  const located = locate(input);
  if (located === null) return null;
  const host = input.hostLabel;
  const failure = input.state.lastFailure;
  const failedIndex = HOP_ORDER.indexOf(located.hop);
  const hops = HOP_ORDER.map((hop, index): ConnectionDiagnosisHop => ({
    hop,
    label: hopLabel(hop, host, resolve),
    result:
      index === failedIndex
        ? "failed"
        : index < failedIndex && located.guessed !== true
          ? "ok"
          : "unchecked",
  }));

  const facts: Array<readonly [string, string]> = [];
  const add = (label: string, value: string | number | null | undefined) => {
    if (value !== null && value !== undefined && value !== "") facts.push([label, String(value)]);
  };
  add(
    resolve(msg({ context: "diagnostics field label" })`Cause`),
    located.cause ?? failure?.reason,
  );
  add(resolve(msg("HTTP status")), failure?.httpStatus);
  add(
    resolve(msg({ context: "diagnostics field label" })`Attempts`),
    input.state.attempt > 0 ? input.state.attempt : null,
  );
  add(
    resolve(msg("Next retry")),
    input.state.retryAt === null
      ? null
      : DateTime.formatIso(DateTime.makeUnsafe(input.state.retryAt)),
  );
  add(resolve(msg("App version")), input.clientVersion);
  add(resolve(msg("Host version")), input.serverVersion);
  add(resolve(msg({ context: "diagnostics field label" })`Error`), failure?.detail);
  add(resolve(msg("Trace ID")), failure?.traceId);

  return {
    headline: headline(host, located, failure, resolve),
    hops,
    steps: steps(host, located, failure, resolve),
    facts,
  };
}

const HOP_MARK = { ok: "ok", failed: "FAILED", unchecked: "not checked" } as const;

/** One plain-text block for bug reports. */
export function connectionDiagnosisText(hostLabel: string, diagnosis: ConnectionDiagnosis): string {
  return [
    `m4code connection to ${hostLabel}: ${diagnosis.headline}`,
    "",
    ...diagnosis.hops.map((hop) => `${hop.label}: ${HOP_MARK[hop.result]}`),
    "",
    ...diagnosis.facts.map(([label, value]) => `${label}: ${value}`),
  ].join("\n");
}
