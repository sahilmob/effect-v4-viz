import type { PluginObj } from "@babel/core";
import { template, types } from "@babel/core";

export default function instrumentFiberImplConstructor(): PluginObj {
  let instrumented = false;

  return {
    name: "instrument-FiberImpl-constructor",
    visitor: {
      Program: {
        enter() {
          instrumented = false;
        },
        exit(path) {
          if (!instrumented) {
            throw path.buildCodeFrameError(
              "Could not find the expected FiberImpl constructor implementation in Effect",
            );
          }
        },
      },
      ClassMethod(path) {
        const classPath = path.parentPath?.parentPath;
        if (!classPath?.isClassDeclaration()) return;
        if (!classPath.get("id").isIdentifier({ name: "FiberImpl" })) return;
        if (!path.get("key").isIdentifier({ name: "constructor" })) return;
        const body = path.get("body");
        if (!types.isBlockStatement(body.node)) return;
        const lastStatementIndex = body.node.body.length - 1;
        const lastStatement = body.get(`body`)?.[lastStatementIndex];

        if (!types.isExpressionStatement(lastStatement.node)) return;

        lastStatement.insertAfter(
          template.statement.ast(`
              if (typeof document !== "undefined" && typeof CustomEvent !== "undefined") {
                document.dispatchEvent(new CustomEvent("effectV4Viz", {
                  detail: {
                    type: "fiber:constructed",
                    id: this.id,
                    timestamp: typeof performance !== "undefined" ? performance.now() : Date.now()
                  }
                }));
              }
            `),
        );

        instrumented = true;
      },
    },
  };
}
