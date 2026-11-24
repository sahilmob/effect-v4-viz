import { Data } from "effect";
import { fn, tryPromise } from "effect/Effect";

class EvaluationFailed extends Data.TaggedClass("EvaluationFailed")<{
  readonly cause: unknown;
}> {}

const program = fn("evaluator")(function* (src: string) {
  const url = URL.createObjectURL(new Blob([src], { type: "text/javascript" }));
  yield* tryPromise({
    try: () => import(url),
    catch: (cause) => new EvaluationFailed({ cause }),
  });
});

export default program;
