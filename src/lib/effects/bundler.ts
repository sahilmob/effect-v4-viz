import {
  stop,
  build,
  initialize,
  type Plugin,
  type BuildOptions,
  type BuildResult,
} from "esbuild-wasm";
import {
  type Effect,
  addFinalizer,
  cachedWithTTL,
  gen,
  promise,
  sync,
  tryPromise,
  uninterruptible,
} from "effect/Effect";
import esbuildWasmUrl from "esbuild-wasm/esbuild.wasm?url";
import { Context, Data, Duration, Exit, Layer } from "effect";

const effectPlugin: Plugin = {
  name: "instrumented-effect",
  setup(build) {
    build.onResolve({ filter: /^effect$/ }, () => ({
      path: "effect",
      namespace: "instrumented-effect",
    }));

    build.onLoad(
      { filter: /.*/, namespace: "instrumented-effect" },
      async () => {
        const response = await fetch("/effect/effect.js");

        if (!response.ok) {
          throw new Error(`Failed to load Effect: ${response.status}`);
        }

        return {
          contents: await response.text(),
          loader: "js",
        };
      },
    );
  },
};

class InitializationFailure extends Data.TaggedError("InitializationFailure")<{
  readonly cause: unknown;
}> {}

export class BundlerService extends Context.Service<
  BundlerService,
  {
    readonly initialize: Effect<void, InitializationFailure>;
    readonly bundle: (src: string) => Effect<BuildResult<BuildOptions>>;
  }
>()("BundlerService") {}

export const BundlerLayer = Layer.effect(
  BundlerService,
  gen(function* () {
    yield* addFinalizer(() => sync(stop));
    const initializeOnce = yield* cachedWithTTL(
      uninterruptible(
        tryPromise({
          try: () => initialize({ wasmURL: esbuildWasmUrl, worker: false }),
          catch: (cause) => new InitializationFailure({ cause }),
        }),
      ),
      (exit) => (Exit.isSuccess(exit) ? Duration.infinity : 0),
    );

    return {
      initialize: initializeOnce,
      bundle: (src: string) =>
        promise(() =>
          build({
            stdin: {
              contents: src,
              sourcefile: "main.ts",
              loader: "ts",
            },
            bundle: true,
            format: "esm",
            platform: "browser",
            write: false,
            plugins: [effectPlugin],
          }),
        ),
    };
  }),
);

const program = (src: string) => gen(function* () {
  const bundlerService = yield* BundlerService;
  yield* bundlerService.initialize;

  const result = yield* bundlerService.bundle(src);
  return result.outputFiles;
});

export default program;
