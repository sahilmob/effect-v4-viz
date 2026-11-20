import type { Monaco } from "@monaco-editor/react";

import effectPkgJson from "../../../node_modules/effect/package.json?raw";

const effectDtsModules = import.meta.glob(
  "../../../node_modules/effect/dist/**/*.d.ts",
  { query: "?raw", import: "default", eager: true },
) as Record<string, string>;

export function registerEffectTypes(monaco: Monaco) {
  const tsDefaults = monaco.languages.typescript.typescriptDefaults;
  const jsDefaults = monaco.languages.typescript.javascriptDefaults;

  const compilerOptions = {
    target: monaco.languages.typescript.ScriptTarget.ESNext,
    module: monaco.languages.typescript.ModuleKind.ESNext,
    moduleResolution: monaco.languages.typescript.ModuleResolutionKind.NodeJs,
    allowNonTsExtensions: true,
    strict: true,
  };

  tsDefaults.setCompilerOptions(compilerOptions);
  jsDefaults.setCompilerOptions(compilerOptions);

  tsDefaults.addExtraLib(
    effectPkgJson,
    "file:///node_modules/effect/package.json",
  );
  jsDefaults.addExtraLib(
    effectPkgJson,
    "file:///node_modules/effect/package.json",
  );

  const entryPoint = 'export * from "./dist/index.js";';
  tsDefaults.addExtraLib(entryPoint, "file:///node_modules/effect/index.d.ts");
  jsDefaults.addExtraLib(entryPoint, "file:///node_modules/effect/index.d.ts");

  for (const [relativePath, content] of Object.entries(effectDtsModules)) {
    const virtualPath = relativePath.replace(
      "../../../node_modules/effect/",
      "file:///node_modules/effect/",
    );
    tsDefaults.addExtraLib(content, virtualPath);
    jsDefaults.addExtraLib(content, virtualPath);
  }
}
