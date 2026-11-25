import { Data } from "effect";
import { Atom } from "effect/reactivity";
import { ensuring, fail, gen, provide } from "effect/Effect";

import bundler from "./bundler";
import evaluator from "./evaluator";
import { runningAtom } from "@/lib/atoms/running";
import { startFiberGraph } from "@/lib/atoms/fiber-graph";
import { FiberGraphLayer } from "@/lib/fiber-graph";

class BundlingFailed extends Data.TaggedError("BundlingFailed") {}

const program = gen(function* () {
  yield* Atom.set(runningAtom, true);
  yield* startFiberGraph;
  const bundlerResult = yield* bundler;

  if (!bundlerResult) {
    return yield* fail(new BundlingFailed());
  }

  return yield* evaluator(bundlerResult[0].text);
}).pipe(ensuring(Atom.set(runningAtom, false)), provide(FiberGraphLayer));

export { program };
export default program;
