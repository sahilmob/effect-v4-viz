# Effect Fiber Visualizer

An interactive playground for exploring **concurrency and fiber relationships in Effect v4**.

Write an Effect program in the browser, run it, and visualize the parent-child supervision relationships between fibers as a directed graph.

Built to better understand Effect's concurrency model and experiment with runtime instrumentation.

## How it works

The application combines an interactive TypeScript editor, an instrumented Effect runtime, and a live graph visualization.

1. **Write an Effect program** using the Monaco editor, with Effect's TypeScript declarations available for editor support.
2. **Bundle the program in the browser** using `esbuild-wasm`.
3. **Instrument the Effect runtime** using custom Babel plugins that emit browser events when fibers are constructed, forked, and linked through supervision.
4. **Execute the bundled program** and collect runtime events.
5. **Build the fiber graph** using Effect's `Graph` module and render it with Graphviz.

The instrumentation happens at build time rather than through modifications to the application's Effect programs.

## Example

```ts
import { Effect, Fiber } from "effect";

const task = Effect.fn("task")(function* (id: number) {
  yield* Effect.succeed(`task ${id}`);
});

const program = Effect.gen(function* () {
  const fiber1 = yield* Effect.forkChild(
    task(1).pipe(Effect.delay("1 second")),
  );

  const fiber2 = yield* Effect.forkChild(task(2));

  yield* Fiber.join(fiber1);
  yield* Fiber.join(fiber2);
});

await Effect.runPromise(program);
```

Running this program creates two child fibers whose supervision relationships can be explored in the graph.

## Implementation

The main pieces are:

- **Runtime instrumentation:** custom Babel plugins targeting `FiberImpl` construction and `forkUnsafe` to emit fiber lifecycle and relationship events.
- **Browser execution:** `esbuild-wasm` bundles user-authored TypeScript against the instrumented Effect runtime, which is then evaluated as an ES module.
- **Graph construction:** Effect's `Graph` module maintains the directed fiber relationships and generates Graphviz DOT output.
- **Reactive UI:** React and Effect Atom manage editor content, execution state, and graph updates.

**Stack:** Effect v4, TypeScript, React, Monaco Editor, Babel, esbuild-wasm, Graphviz, Vite.

## Run locally

Requires Node.js and npm.

```bash
git clone https://github.com/sahilmob/effect-v4-viz.git
cd effect-v4-viz

npm install
npm run dev
```

The development command first builds the instrumented Effect runtime, then starts the Vite development server.

For a production build:

```bash
npm run build
npm run preview
```

## Current scope

The visualization currently focuses on **fiber supervision relationships**, rather than providing a complete execution trace or timeline.

It is an experimental learning and observability tool, not a production profiler. The runtime instrumentation depends on specific Effect v4 internals and may need updating as those internals change.

## Motivation

Effect makes it possible to express complex asynchronous and concurrent workflows declaratively. Understanding how those programs translate into fibers and runtime relationships is another challenge.

This project explores those relationships visually, while experimenting with compiler instrumentation, runtime event collection, and interactive graph rendering.

---

Built by [Sahil Mobaidin](https://github.com/sahilmob).
