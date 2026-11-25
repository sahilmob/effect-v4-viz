import { Effect, Exit, Layer, Scope } from "effect";
import { FiberGraphLayer } from "@/lib/fiber-graph";

const scope = Effect.runSync(Scope.make());
export const graphContext = Effect.runPromise(Layer.buildWithScope(FiberGraphLayer, scope));
export const disposeGraph = () => Effect.runPromise(Scope.close(scope, Exit.void));

const onPageHide = (event: PageTransitionEvent) => {
  if (!event.persisted) void disposeGraph();
};

window.addEventListener("pagehide", onPageHide);
import.meta.hot?.dispose(() => {
  window.removeEventListener("pagehide", onPageHide);
  void disposeGraph();
});
