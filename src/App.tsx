import { useRef } from "react";
import { useAtom, useAtomValue } from "@effect/atom-react";
import Editor, { type Monaco } from "@monaco-editor/react";
import { Play as PalyIcon, Pause as PauseIcon } from "lucide-react";

import pipeline from "@/lib/effects/pipeline";
import { Button } from "@/components/ui/button";
import { runningAtom, userCodeAtom } from "@/atoms";
import { registerEffectTypes } from "@/lib/helpers/setup-effect-types";
import { runPromise } from "effect/Effect";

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
  const userCode = useAtomValue(userCodeAtom);

  const handleRun = async () => {
    const result = await runPromise(pipeline(userCode));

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
        <Button className="cursor-pointer" onClick={handleRun}>
          {running ? <PauseIcon /> : <PalyIcon />}
        </Button>
      </div>
    </div>
  );
}

export default App;
