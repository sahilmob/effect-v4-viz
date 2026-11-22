import { useEffect, useRef } from "react";
import { useAtom, useAtomValue } from "@effect/atom-react";
import Editor, { type Monaco } from "@monaco-editor/react";
import esbuildWasmUrl from "esbuild-wasm/esbuild.wasm?url";
import { build, initialize, type Plugin } from "esbuild-wasm";
import { Play as PalyIcon, Pause as PauseIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { runningAtom, userCodeAtom } from "@/atoms";
import { registerEffectTypes } from "@/lib/helpers/setup-effect-types";

const effectPlugin: Plugin = {
  name: "instrumented-effect",
  setup(build) {
    build.onResolve({ filter: /^effect$/ }, () => ({
      path: "effect",
      namespace: "instrumented-effect",
    }));

    build.onLoad(
      { filter: /.*/, namespace: "instrumented-effect" },
      async () => {
        const response = await fetch("/effect/effect.js");

        if (!response.ok) {
          throw new Error(`Failed to load Effect: ${response.status}`);
        }

        return {
          contents: await response.text(),
          loader: "js",
        };
      },
    );
  },
};

const esbuildReady = initialize({ wasmURL: esbuildWasmUrl });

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
  const userCode = useAtomValue(userCodeAtom);
  const [running, setRunning] = useAtom(runningAtom);

  useEffect(() => {
    const listenToEffectVizEvents = (e: any) => {};

    window.addEventListener("effectV4Viz", listenToEffectVizEvents);

    return () =>
      window.removeEventListener("effectV4Viz", listenToEffectVizEvents);
  }, []);

  const handleRun = async () => {
    setRunning((v) => !v);
    await esbuildReady;
    const buildResult = await build({
      stdin: {
        contents: userCode,
        sourcefile: "main.ts",
        loader: "ts",
      },
      bundle: true,
      format: "esm",
      platform: "browser",
      write: false,
      plugins: [effectPlugin],
    });

    console.log(buildResult);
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
