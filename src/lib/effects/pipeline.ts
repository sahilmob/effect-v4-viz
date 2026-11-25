import { Data } from "effect";
import { Atom } from "effect/reactivity";
import { ensuring, fail, gen } from "effect/Effect";

import bundler from "./bundler";
import evaluator from "./evaluator";
import { runningAtom } from "@/lib/atoms/running";
import { FiberGraphService } from "@/lib/effects/fiber-graph";

class BundlingFailed extends Data.TaggedError("BundlingFailed") {}

const program = gen(function* () {
  yield* Atom.set(runningAtom, true);
  const graph = yield* FiberGraphService;
  yield* graph.start;
  const bundlerResult = yield* bundler;

  if (!bundlerResult) {
    return yield* fail(new BundlingFailed());
  }

  return yield* evaluator(bundlerResult[0].text);
}).pipe(ensuring(Atom.set(runningAtom, false)));

export { program };
export default program;
