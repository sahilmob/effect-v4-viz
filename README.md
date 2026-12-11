# Effect Fiber Visualizer

An interactive playground for exploring fiber supervision in Effect v4. Write a TypeScript program, run it, and inspect its parent-child fiber graph.

![The editor and a graph showing a parent fiber with two children](docs/screenshot.png)

## Getting started

Requires Node.js and pnpm.

```bash
pnpm install
pnpm dev
```

Edit the example and press **Run**. Use **Stop** to interrupt a running program or terminate remaining fibers. For a production build, run `pnpm build` and `pnpm preview`.

## How it works

Monaco provides the editor and Effect types. A web worker bundles and runs the program with esbuild-wasm and an instrumented Effect runtime; fiber events are rendered as a Graphviz graph.

This is an experimental learning tool focused on supervision relationships, not a full execution trace or production profiler. Its instrumentation relies on Effect v4 internals.
