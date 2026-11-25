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
import { AtomRegistry } from "effect/reactivity";
import Editor, { type Monaco } from "@monaco-editor/react";
import { useContext, useEffect, useRef, useState } from "react";
import { Play as PalyIcon, Pause as PauseIcon } from "lucide-react";
import { RegistryContext, useAtom, useAtomValue } from "@effect/atom-react";

import pipeline from "@/lib/effects/pipeline";
import { Button } from "@/components/ui/button";
import { Toaster } from "@/components/ui/sonner";
import type { EffectV4VizEvent } from "./lib/types";
import { bundleContext } from "@/lib/effects/bundler";
import { runningAtom, userCodeAtom } from "@/lib/atoms";
import { addEdge, resetGraph, toGraphViz } from "@/lib/fiber-graph";
import { registerEffectTypes } from "@/lib/helpers/setup-effect-types";

const graphOptions = { width: "100%", height: undefined };

const EditorWrapper = () => {
  const typesRegistered = useRef(false);
  const [userCode, setUserCode] = useAtom(userCodeAtom);

  const handleOnBeforeMount = (editor: Monaco) => {
    if (typesRegistered.current) return;
    typesRegistered.current = true;
    registerEffectTypes(editor);
  };

  return (
    <Editor
      className="h-full w-full"
      theme="vs-dark"
      path="file:///main.ts"
      value={userCode}
      options={{
        minimap: {
          enabled: false,
        },
      }}
      defaultLanguage="typescript"
      beforeMount={handleOnBeforeMount}
      onChange={(v) => setUserCode(v ?? "")}
    />
  );
};

function App() {
  const running = useAtomValue(runningAtom);
  const registry = useContext(RegistryContext);
  const [parentChildTree, setParentChildTree] = useState("");

  useEffect(() => {
    const handler = (e: EffectV4VizEvent) => {
      console.log(e.detail);
      if (e.detail.type === "fiber:supervision-established") {
        addEdge(e.detail.creatorId, e.detail.id);
        setParentChildTree(toGraphViz());
      }
    };

    document.addEventListener("effectV4Viz", handler);

    return () => document.removeEventListener("effectV4Viz", handler);
  }, [setParentChildTree]);

  const handleRun = async () => {
    resetGraph();
    const context = await bundleContext;
    const exit = await runPromiseExit(
      pipeline.pipe(
        provide(context),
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

  console.log({ parentChildTree });

  return (
    <div className="flex flex-col h-full">
      <div className="flex min-h-0 flex-1">
        <div className="min-w-0 flex-1">
          <EditorWrapper />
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
          {running ? <PauseIcon /> : <PalyIcon />}
        </Button>
      </div>
      <Toaster position="bottom-right" richColors />
    </div>
  );
}

export default App;
