import { useContext, useRef } from "react";
import { AtomRegistry } from "effect/reactivity";
import Editor, { type Monaco } from "@monaco-editor/react";
import { provide, provideService, runPromise } from "effect/Effect";
import { Play as PalyIcon, Pause as PauseIcon } from "lucide-react";
import { RegistryContext, useAtom, useAtomValue } from "@effect/atom-react";

import { Button } from "@/components/ui/button";
import { runningAtom, userCodeAtom } from "@/atoms";
import { bundleContext } from "./lib/effects/bundler";
import pipeline from "@/lib/effects/pipeline";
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

  const handleRun = async () => {
    const context = await bundleContext;
    const result = await runPromise(
      pipeline.pipe(
        provide(context),
        provideService(AtomRegistry.AtomRegistry, registry),
      ),
    );

    console.log(result);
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
    </div>
  );
}

export default App;
