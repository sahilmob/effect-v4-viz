import { toast } from "sonner";
import { Context, Effect } from "effect";
import { Graphviz } from "graphviz-react";
import { Suspense, useContext, useEffect, useRef, useState } from "react";
import { Play as PlayIcon, Square as StopIcon } from "lucide-react";
import { AtomRegistry } from "effect/reactivity";
import { RegistryContext, useAtom, useAtomValue } from "@effect/atom-react";

import Editor from "@/Editor";
import { Button } from "@/components/ui/button";
import { Toaster } from "@/components/ui/sonner";
import { Spinner } from "@/components/ui/spinner";
import { FiberGraphService, graphContext } from "@/lib/effects/fiber-graph";
import { fiberGraphAtom, runningAtom, userCodeAtom } from "@/lib/atoms";
import type { WorkerRequest, WorkerResponse } from "@/lib/worker-protocol";

const graphOptions = { width: "100%", height: undefined };

function App() {
  const [running, setRunning] = useAtom(runningAtom);
  const registry = useContext(RegistryContext);
  const parentChildTree = useAtomValue(fiberGraphAtom);
  const workerRef = useRef<Worker | null>(null);
  const [hasWorker, setHasWorker] = useState(false);
  const runIdRef = useRef(0);
  const runningRef = useRef(false);

  useEffect(() => () => {
    runIdRef.current++;
    workerRef.current?.terminate();
    workerRef.current = null;
    runningRef.current = false;
    registry.set(runningAtom, false);
  }, [registry]);

  const handleRun = async () => {
    const runId = ++runIdRef.current;
    workerRef.current?.terminate();
    workerRef.current = null;
    setHasWorker(false);

    if (runningRef.current) {
      runningRef.current = false;
      setRunning(false);
      return;
    }

    runningRef.current = true;
    setRunning(true);
    const source = registry.get(userCodeAtom);
    try {
      const graph = Context.get(await graphContext, FiberGraphService);
      if (runId !== runIdRef.current) return;
      await Effect.runPromise(
        graph.start.pipe(Effect.provideService(AtomRegistry.AtomRegistry, registry)),
      );
      if (runId !== runIdRef.current) return;

      const worker = new Worker(new URL("./lib/run-worker.ts", import.meta.url), {
        type: "module",
      });
      workerRef.current = worker;
      setHasWorker(true);
      worker.onmessage = ({ data }: MessageEvent<WorkerResponse>) => {
        if (runId !== runIdRef.current) return;
        if (data.type === "event") {
          document.dispatchEvent(new CustomEvent("effectV4Viz", { detail: data.detail }));
          return;
        }
        runningRef.current = false;
        setRunning(false);
        if (data.type === "error") {
          worker.terminate();
          workerRef.current = null;
          setHasWorker(false);
          toast.error(data.message);
        }
      };
      worker.onerror = (event) => {
        if (runId !== runIdRef.current) return;
        worker.terminate();
        workerRef.current = null;
        setHasWorker(false);
        runningRef.current = false;
        setRunning(false);
        toast.error(event.message || "Worker failed");
      };
      worker.onmessageerror = () => {
        if (runId !== runIdRef.current) return;
        worker.terminate();
        workerRef.current = null;
        setHasWorker(false);
        runningRef.current = false;
        setRunning(false);
        toast.error("Could not read a message from the worker");
      };
      const request: WorkerRequest = { type: "run", source };
      worker.postMessage(request);
    } catch (error) {
      if (runId !== runIdRef.current) return;
      workerRef.current?.terminate();
      workerRef.current = null;
      setHasWorker(false);
      runningRef.current = false;
      setRunning(false);
      toast.error(error instanceof Error ? error.message : String(error));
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
            aria-label={running ? "Stop run" : "Run code"}
          >
            {running ? <StopIcon /> : <PlayIcon />}
          </Button>
          {hasWorker && !running && (
            <Button
              className="ml-2 cursor-pointer"
              aria-label="Stop remaining fibers"
              onClick={() => {
                runIdRef.current++;
                workerRef.current?.terminate();
                workerRef.current = null;
                setHasWorker(false);
              }}
            >
              <StopIcon />
            </Button>
          )}
        </div>
        <Toaster position="bottom-right" richColors />
      </div>
    </Suspense>
  );
}

export default App;
