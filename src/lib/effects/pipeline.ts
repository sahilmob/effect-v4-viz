import { Atom } from "effect/reactivity";
import { ensuring, gen } from "effect/Effect";

import bundler from "./bundler";
import { runningAtom } from "@/atoms/running";

const program = gen(function* () {
  yield* Atom.set(runningAtom, true);
  return yield* bundler;
}).pipe(ensuring(Atom.set(runningAtom, false)));

export { program };
export default program;
