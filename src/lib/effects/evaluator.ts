import { Data } from "effect";
import { ensuring, fn, sync, tryPromise } from "effect/Effect";

class EvaluationFailed extends Data.TaggedClass("EvaluationFailed")<{
  readonly cause: unknown;
}> {}

const program = fn("evaluator")(function* (src: string) {
  const url = URL.createObjectURL(new Blob([src], { type: "text/javascript" }));
  yield* tryPromise({
    try: () => import(/* @vite-ignore */ url),
    catch: (cause) => new EvaluationFailed({ cause }),
  }).pipe(ensuring(sync(() => URL.revokeObjectURL(url))));
});

export default program;
