import { lazy, useRef } from "react";
import { useAtom } from "@effect/atom-react";
import { loader, type Monaco } from "@monaco-editor/react";

import { userCodeAtom } from "@/lib/atoms";
import { registerEffectTypes } from "@/lib/helpers/setup-effect-types";

let monacoPromise: Promise<any> | null = null;
let isLoaded = false;

const Editor = lazy(() => import("@monaco-editor/react"));

const useMonacoSuspense = () => {
  if (isLoaded) return;
  if (!monacoPromise) {
    monacoPromise = loader.init().then(() => {
      isLoaded = true;
    });
  }

  throw monacoPromise;
};

const EditorWrapper = () => {
  useMonacoSuspense();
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

export default EditorWrapper;
