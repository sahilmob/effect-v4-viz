import { AtomRegistry } from "effect/reactivity";
import { Context, Effect, Exit, Graph, Layer, Scope } from "effect";

import { fiberGraphAtom } from "@/lib/atoms";
import type { EffectV4VizEvent } from "@/lib/types";

export class FiberGraphService extends Context.Service<
  FiberGraphService,
  { readonly start: Effect.Effect<void, never, AtomRegistry.AtomRegistry> }
>()("FiberGraph") {}

export const FiberGraphLayer = Layer.effect(
  FiberGraphService,
  Effect.gen(function* () {
    let session: Scope.Closeable | undefined;
    yield* Effect.addFinalizer(() =>
      session ? Scope.close(session, Exit.void) : Effect.void,
    );

    const start = Effect.uninterruptible(
      Effect.gen(function* () {
        const registry = yield* AtomRegistry.AtomRegistry;
        if (session) yield* Scope.close(session, Exit.void);
        session = undefined;
        registry.set(fiberGraphAtom, "");

        const scope = yield* Scope.make();
        session = scope;
        let graph = Graph.directed<number, string>();
        const nodes = new Map<number, Graph.NodeIndex>();

        yield* Scope.provide(
          Effect.acquireRelease(
            Effect.sync(() => {
              const handler = (event: EffectV4VizEvent) => {
                if (event.detail.type !== "fiber:supervision-established")
                  return;
                const { creatorId: parent, id: child } = event.detail;
                graph = Graph.mutate(graph, (mutable) => {
                  const nodeFor = (id: number) => {
                    const existing = nodes.get(id);
                    if (existing !== undefined) return existing;
                    const index = Graph.addNode(mutable, id);
                    nodes.set(id, index);
                    return index;
                  };
                  Graph.addEdge(
                    mutable,
                    nodeFor(parent),
                    nodeFor(child),
                    `${parent}->${child}`,
                  );
                });
                const dot = Graph.toGraphViz(graph, {
                  nodeLabel: (id) => `Fiber #${id}`,
                  edgeLabel: () => "",
                }).replace(
                  'digraph "G" {',
                  `digraph "G" {
  graph [bgcolor="transparent", pad="0.3"];
  node [shape=box, style="rounded,filled", fillcolor="#1e293b", color="#38bdf8", fontcolor="#f1f5f9", fontname="Helvetica", margin="0.2,0.12"];
  edge [color="#94a3b8", arrowsize="0.7"];`,
                );
                registry.set(fiberGraphAtom, dot);
              };
              document.addEventListener("effectV4Viz", handler);
              return handler;
            }),
            (handler) =>
              Effect.sync(() =>
                document.removeEventListener("effectV4Viz", handler),
              ),
          ),
          scope,
        );
      }),
    );

    return FiberGraphService.of({ start });
  }),
);

const scope = Effect.runSync(Scope.make());
export const graphContext = Effect.runPromise(
  Layer.buildWithScope(FiberGraphLayer, scope),
);
export const disposeGraph = () =>
  Effect.runPromise(Scope.close(scope, Exit.void));

const onPageHide = (event: PageTransitionEvent) => {
  if (!event.persisted) void disposeGraph();
};

window.addEventListener("pagehide", onPageHide);
import.meta.hot?.dispose(() => {
  window.removeEventListener("pagehide", onPageHide);
  void disposeGraph();
});
