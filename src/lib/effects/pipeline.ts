import { Data, Effect } from "effect";

import bundler from "./bundler";
import evaluator from "./evaluator";

class BundlingFailed extends Data.TaggedError("BundlingFailed") {}

const pipeline = (source: string) => Effect.gen(function* () {
  const files = yield* bundler(source);
  const output = files?.[0];
  if (!output) return yield* Effect.fail(new BundlingFailed());
  yield* evaluator(output.text);
});

export default pipeline;
