import {
  catchTag,
  fail,
  provide,
  provideService,
  runPromiseExit,
} from "effect/Effect";
import { toast } from "sonner";
import { Cause, Exit } from "effect";
import { AtomRegistry } from "effect/reactivity";
import { useContext, useEffect, useRef } from "react";
import Editor, { type Monaco } from "@monaco-editor/react";
import { Play as PalyIcon, Pause as PauseIcon } from "lucide-react";
import { RegistryContext, useAtom, useAtomValue } from "@effect/atom-react";

import pipeline from "@/lib/effects/pipeline";
import { Button } from "@/components/ui/button";
import { Toaster } from "@/components/ui/sonner";
import { bundleContext } from "@/lib/effects/bundler";
import { runningAtom, userCodeAtom } from "@/lib/atoms";
import { registerEffectTypes } from "@/lib/helpers/setup-effect-types";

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
      defaultLanguage="typescript"
      beforeMount={handleOnBeforeMount}
      onChange={(v) => setUserCode(v ?? "")}
    />
  );
};

function App() {
  const running = useAtomValue(runningAtom);
  const registry = useContext(RegistryContext);

  useEffect(() => {
    const handler = (e: any) => {
      console.log({ e });
    };

    document.addEventListener("effectV4Viz", handler);

    return () => document.removeEventListener("effectV4Viz", handler);
  }, []);

  const handleRun = async () => {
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

  return (
    <div className="flex flex-col h-full">
      <div className="flex flex-1">
        <div className="flex-1">
          <EditorWrapper />
        </div>
        <div className="flex-1">viz</div>
      </div>
      <div className="h-[60px] w-full bg-slate-900 flex items-center justify-center">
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
