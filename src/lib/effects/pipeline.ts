import { Context } from "effect";
import { Atom } from "effect/reactivity";
import { ensuring, gen, provideService, sync } from "effect/Effect";

import { runningAtom } from "@/atoms/running";
import bundler, { BundlerService, BundlerLive } from "./bundler";
class SrcService extends Context.Service<SrcService, string>()("SrcService") {}

const program = gen(function* () {
  yield* Atom.set(runningAtom, true);
  const src = yield* SrcService;
  const bundle = yield* bundler(src);

  yield* Atom.set(runningAtom, false);
  return bundle;
});

const createRunnable = (src: string) =>
  provideService(program, SrcService, src)
    .pipe(provideService(BundlerService, BundlerLive))
    .pipe(ensuring(sync(() => Atom.set(runningAtom, false))));

export default createRunnable;
