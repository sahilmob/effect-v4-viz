import {
  fail,
  provide,
  catchTag,
  provideService,
  runPromiseExit,
} from "effect/Effect";
import { toast } from "sonner";
import { Cause, Exit } from "effect";
import { Graphviz } from "graphviz-react";
import { Suspense, useContext } from "react";
import { Play as PalyIcon } from "lucide-react";
import { AtomRegistry } from "effect/reactivity";
import { RegistryContext, useAtomValue } from "@effect/atom-react";

import Editor from "./Editor";
import pipeline from "@/lib/effects/pipeline";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { Toaster } from "@/components/ui/sonner";
import { bundleContext } from "@/lib/effects/bundler";
import { graphContext } from "@/lib/effects/graph-context";
import { fiberGraphAtom, runningAtom } from "@/lib/atoms";

const graphOptions = { width: "100%", height: undefined };

function App() {
  const running = useAtomValue(runningAtom);
  const registry = useContext(RegistryContext);
  const parentChildTree = useAtomValue(fiberGraphAtom);

  const handleRun = async () => {
    const [context, graph] = await Promise.all([bundleContext, graphContext]);
    const exit = await runPromiseExit(
      pipeline.pipe(
        provide(context),
        provide(graph),
        provideService(AtomRegistry.AtomRegistry, registry),
        catchTag("InitializationFailure", () => fail("Initialization Failed")),
        catchTag("BundlingFailed", () => fail("Bundling Failed")),
        catchTag("EvaluationFailed", () => fail("Evaluation Failed")),
      ),
    );

    if (Exit.isFailure(exit)) {
      toast.error(Cause.pretty(exit.cause));
    }
  };

  return (
    <Suspense
      fallback={
        <Spinner className="fixed top-0 bottom-0 left-0 right-0 m-auto size-8 text-gray-500" />
      }
    >
      <div className="flex flex-col h-full">
        <div className="flex min-h-0 flex-1">
          <div className="min-w-0 flex-1">
            <Editor />
          </div>
          <div className="min-w-0 flex-1 overflow-auto bg-[#1E1E1E]">
            {parentChildTree && (
              <Graphviz dot={parentChildTree} options={graphOptions} />
            )}
          </div>
        </div>
        <div className="h-[60px] w-full bg-[#1E1E1E] border-t-2 border-slate-700 flex items-center justify-center">
          <Button
            className="cursor-pointer"
            onClick={handleRun}
            disabled={running}
          >
            {running ? <Spinner /> : <PalyIcon />}
          </Button>
        </div>
        <Toaster position="bottom-right" richColors />
      </div>
    </Suspense>
  );
}

export default App;
