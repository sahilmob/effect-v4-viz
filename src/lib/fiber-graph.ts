import { Context, Effect, Graph, Layer } from "effect";

export class FiberGraph extends Context.Service<
  FiberGraph,
  { readonly addEdge: (parent: number, child: number) => Effect.Effect<string> }
>()("FiberGraph") {}

export const FiberGraphLayer = Layer.sync(FiberGraph, () => {
  let graph = Graph.directed<number, string>();
  const nodes = new Map<number, Graph.NodeIndex>();

  return {
    addEdge: (parent, child) =>
      Effect.sync(() => {
        graph = Graph.mutate(graph, (mutable) => {
          const nodeFor = (id: number) => {
            const existing = nodes.get(id);
            if (existing !== undefined) return existing;
            const index = Graph.addNode(mutable, id);
            nodes.set(id, index);
            return index;
          };

          Graph.addEdge(mutable, nodeFor(parent), nodeFor(child), `${parent}->${child}`);
        });

        return Graph.toGraphViz(graph, {
          nodeLabel: (id) => `Fiber #${id}`,
          edgeLabel: () => "",
        }).replace(
          'digraph "G" {',
          `digraph "G" {
  graph [bgcolor="transparent", pad="0.3"];
  node [shape=box, style="rounded,filled", fillcolor="#1e293b", color="#38bdf8", fontcolor="#f1f5f9", fontname="Helvetica", margin="0.2,0.12"];
  edge [color="#94a3b8", arrowsize="0.7"];`,
        );
      }),
  };
});
