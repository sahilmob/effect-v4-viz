import { Context, Effect } from "effect";
import { Atom, AtomRegistry } from "effect/reactivity";

import { FiberGraph } from "@/lib/fiber-graph";
import type { EffectV4VizEvent } from "@/lib/types";

const graphValueAtom = Atom.make("");
const activeGraphAtom = Atom.make<Context.Service.Shape<typeof FiberGraph> | null>(null);

const graphListenerAtom = Atom.make(
  Effect.gen(function* () {
    const registry = yield* AtomRegistry.AtomRegistry;
    yield* Effect.acquireRelease(
      Effect.sync(() => {
        const handler = (event: EffectV4VizEvent) => {
          if (event.detail.type !== "fiber:supervision-established") return;
          const graph = registry.get(activeGraphAtom);
          if (graph === null) return;
          const dot = Effect.runSync(graph.addEdge(event.detail.creatorId, event.detail.id));
          registry.set(graphValueAtom, dot);
        };
        document.addEventListener("effectV4Viz", handler);
        return handler;
      }),
      (handler) =>
        Effect.sync(() => document.removeEventListener("effectV4Viz", handler)),
    );
    return yield* Effect.never;
  }),
);

export const fiberGraphAtom = Atom.make((get) => {
  get.mount(graphListenerAtom);
  get.mount(activeGraphAtom);
  return get(graphValueAtom);
});

export const startFiberGraph = Effect.gen(function* () {
  const graph = yield* FiberGraph;
  yield* Atom.set(activeGraphAtom, graph);
  yield* Atom.set(graphValueAtom, "");
});
