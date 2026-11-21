import type { PluginObj } from "@babel/core";
import { template } from "@babel/core";

export default function instrumentEffect(): PluginObj {
  let instrumented = false;

  return {
    name: "instrument-effect",
    visitor: {
      Program: {
        enter() {
          instrumented = false;
        },
        exit(path) {
          if (!instrumented) {
            throw path.buildCodeFrameError(
              "Could not find the expected forkUnsafe implementation in Effect",
            );
          }
        },
      },
      VariableDeclarator(path) {
        if (!path.get("id").isIdentifier({ name: "forkUnsafe" })) return;
        const init = path.get("init");
        if (!init.isArrowFunctionExpression()) return;
        const body = init.get("body");
        if (!body.isBlockStatement()) return;
        const insertionPoint = body.get("body").find((statement) => {
          if (!statement.isIfStatement()) return false;
          const test = statement.get("test");
          return (
            test.isUnaryExpression({ operator: "!" }) &&
            test.get("argument").isIdentifier({ name: "daemon" })
          );
        });
        if (!insertionPoint) return;

        insertionPoint.insertBefore(
          template.statement.ast(`
            if (typeof document !== "undefined" && typeof CustomEvent !== "undefined") {
              document.dispatchEvent(new CustomEvent("effectV4Viz", {
                detail: {
                  type: "fiber:created",
                  id: child.id,
                  creatorId: parent.id,
                  daemon,
                  timestamp: typeof performance !== "undefined" ? performance.now() : Date.now()
                }
              }));
            }
          `),
        );

        const consequent = insertionPoint.get("consequent");
        if (consequent.isBlockStatement()) {
          const firstStatement = consequent.get("body")?.[0];
          if (firstStatement) {
            firstStatement.insertBefore(
              template.statement.ast(`
              if (typeof document !== "undefined" && typeof CustomEvent !== "undefined") {
                document.dispatchEvent(new CustomEvent("effectV4Viz", {
                  detail: {
                    type: "fiber:supervision-established",
                    id: child.id,
                    creatorId: parent.id,
                    timestamp: typeof performance !== "undefined" ? performance.now() : Date.now()
                  }
                }));
              }
            `),
            );
          }
        }

        instrumented = true;
      },
    },
  };
}
