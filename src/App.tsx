import { Atom } from "effect/reactivity";
import { useEffect, useRef } from "react";
import { useAtom } from "@effect/atom-react";
import Editor, { type Monaco } from "@monaco-editor/react";
import { Play as PalyIcon, Pause as PauseIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { registerEffectTypes } from "@/lib/helpers/setup-effect-types";

const runningAtom = Atom.make(false);

function App() {
  const typesRegistered = useRef(false);
  const [running, setRunning] = useAtom(runningAtom);

  const handleOnBeforeMount = (editor: Monaco) => {
    if (typesRegistered.current) return;
    typesRegistered.current = true;
    registerEffectTypes(editor);
  };

  useEffect(() => {
    const listenToEffectVizEvents = (e: any) => {};

    window.addEventListener("effectV4Viz", listenToEffectVizEvents);

    return () =>
      window.removeEventListener("effectV4Viz", listenToEffectVizEvents);
  }, []);

  return (
    <div className="flex flex-col h-full">
      <div className="flex flex-1">
        <div className="flex-1">
          <Editor
            className="h-full w-full"
            defaultValue={`import { Effect, Fiber } from "effect"


const task = Effect.fn("task")(function* (id: number){
  yield* Effect.succeed("task "+ id);
});

const program = Effect.gen(function*(){
    const fiber1 = yield* Effect.forkChild(task(1).pipe(Effect.delay("1 second")));
    const fiber2 = yield* Effect.forkChild(task(2));

    yield* Fiber.join(fiber1);
    yield* Fiber.join(fiber2);
});

await Effect.runPromise(program);
        `}
            theme="vs-dark"
            path="file:///main.ts"
            defaultLanguage="typescript"
            beforeMount={handleOnBeforeMount}
          />
        </div>
        <div className="flex-1">viz</div>
      </div>
      <div className="h-[60px] w-full bg-slate-900 flex items-center justify-center">
        <Button
          className="cursor-pointer"
          onClick={() => setRunning((v) => !v)}
        >
          {running ? <PauseIcon /> : <PalyIcon />}
        </Button>
      </div>
    </div>
  );
}

export default App;
