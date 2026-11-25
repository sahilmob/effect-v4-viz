import { Graph } from "effect";

let graph = Graph.directed<number, string>();
const nodes = new Map<number, Graph.NodeIndex>();

export const addEdge = (p: number, c: number) => {
  graph = Graph.mutate(graph, (mutable) => {
    const nodeFor = (id: number) => {
      const existing = nodes.get(id);
      if (existing !== undefined) return existing;
      const index = Graph.addNode(mutable, id);
      nodes.set(id, index);
      return index;
    };
    const pNode = nodeFor(p);
    const cNode = nodeFor(c);

    Graph.addEdge(mutable, pNode, cNode, `${p}->${c}`);
  });
};

export const toGraphViz = () =>
  Graph.toGraphViz(graph, {
    nodeLabel: (id) => `Fiber #${id}`,
    edgeLabel: () => "",
  }).replace(
    'digraph "G" {',
    `digraph "G" {
  graph [bgcolor="transparent", pad="0.3"];
  node [shape=box, style="rounded,filled", fillcolor="#1e293b", color="#38bdf8", fontcolor="#f1f5f9", fontname="Helvetica", margin="0.2,0.12"];
  edge [color="#94a3b8", arrowsize="0.7"];`,
  );

export const resetGraph = () => {
  graph = Graph.directed<number, string>();
  nodes.clear();
};
