import { Layer } from "effect";
import { Atom, AtomRegistry } from "effect/reactivity";
import { ensuring, gen, provide, sync } from "effect/Effect";

import { runningAtom } from "@/atoms/running";
import bundler, { BundlerService, BundlerLive } from "./bundler";

const BundlerLayer = Layer.succeed(BundlerService, BundlerLive);
const AppLayer = Layer.merge(BundlerLayer, AtomRegistry.layer);

const program = gen(function* () {
  yield* Atom.set(runningAtom, true);
  const bundle = yield* bundler;

  yield* Atom.set(runningAtom, false);
  return bundle;
});

const runnable = program
  .pipe(provide(AppLayer))
  .pipe(ensuring(sync(() => Atom.set(runningAtom, false))));

export default runnable;
