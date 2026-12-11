import { Cause, Effect, Exit } from "effect";

import pipeline from "./effects/pipeline";
import { BundlerLayer } from "./effects/bundler";
import type { EffectV4VizEventDetail } from "./types";
import type { WorkerRequest, WorkerResponse } from "./worker-protocol";

const worker = globalThis as unknown as {
  onmessage: ((event: MessageEvent<WorkerRequest>) => void) | null;
  postMessage: (message: WorkerResponse) => void;
  __effectV4VizEmit: (event: EffectV4VizEventDetail) => void;
};

worker.__effectV4VizEmit = (detail) => worker.postMessage({ type: "event", detail });

worker.onmessage = ({ data }) => {
  if (data.type !== "run") return;
  void Effect.runPromiseExit(pipeline(data.source).pipe(Effect.provide(BundlerLayer)))
    .then((exit) => {
      if (Exit.isFailure(exit)) {
        worker.postMessage({ type: "error", message: Cause.pretty(exit.cause) });
      } else {
        worker.postMessage({ type: "done" });
      }
    })
    .catch((error: unknown) => {
      worker.postMessage({ type: "error", message: String(error) });
    });
};
