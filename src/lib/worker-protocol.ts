import type { EffectV4VizEventDetail } from "./types";

export type WorkerRequest = { type: "run"; source: string };
export type WorkerResponse =
  | { type: "event"; detail: EffectV4VizEventDetail }
  | { type: "done" }
  | { type: "error"; message: string };
