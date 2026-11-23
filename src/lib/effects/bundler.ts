import {
  build,
  initialize,
  type Plugin,
  type BuildOptions,
  type BuildResult,
} from "esbuild-wasm";
import { type Effect, fail, gen, promise, succeed } from "effect/Effect";
import { Context } from "effect";
import { Atom } from "effect/reactivity";
import esbuildWasmUrl from "esbuild-wasm/esbuild.wasm?url";

import { userCodeAtom } from "@/atoms";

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

export class BundlerService extends Context.Service<
  BundlerService,
  {
    readonly initialize: Effect<void>;
    readonly bundle: (
      src: string,
    ) => Effect<BuildResult<BuildOptions>, Array<string>>;
  }
>()("BundlerService") {}

type BundlerLive = Context.Service.Shape<typeof BundlerService>;

export const BundlerLive: BundlerLive = {
  initialize: promise(() => initialize({ wasmURL: esbuildWasmUrl })),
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

const program = gen(function* () {
  const bundlerService = yield* BundlerService;
  const src = yield* Atom.get(userCodeAtom);
  yield* bundlerService.initialize;

  const result = yield* bundlerService.bundle(src);

  if (result.errors.length > 0) {
    return yield* fail(result.errors);
  }

  return yield* succeed(result.outputFiles);
});

export default program;
