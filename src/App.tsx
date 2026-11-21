import { useRef } from "react";
import Editor, { type Monaco } from "@monaco-editor/react";

import { registerEffectTypes } from "./lib/helpers/setup-effect-types";

function App() {
  const typesRegistered = useRef(false);

  const handleOnBeforeMount = (editor: Monaco) => {
    if (typesRegistered.current) return;
    typesRegistered.current = true;
    registerEffectTypes(editor);
  };

  return (
    <Editor
      height="90vh"
      defaultValue={`import { Effect, Fiber } from "effect"


const task = Effect.fn("task")(function* (id: number){
  yield* Effect.succeed("task "+ id);
});

const rootEffect = Effect.gen(function*(){
    const fiber1 = yield* Effect.forkChild(task(1).pipe(Effect.delay("1 second")));
    const fiber2 = yield* Effect.forkChild(task(2));

    yield* Fiber.join(fiber1);
    yield* Fiber.join(fiber2);
});
        `}
      theme="vs-dark"
      path="file:///main.ts"
      defaultLanguage="typescript"
      beforeMount={handleOnBeforeMount}
    />
  );
}

export default App;
