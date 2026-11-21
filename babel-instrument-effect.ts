import type {
  NodePath,
  PluginObj,
  types as t,
  template as tpl,
} from "@babel/core";
import syntaxTypeScript from "@babel/plugin-syntax-typescript";

interface BabelAPI {
  types: typeof t;
  template: typeof tpl;
}

export default function myCustomTsPlugin({
  types,
  template,
}: BabelAPI): PluginObj {
  return {
    name: "instrument-effect",
    inherits: syntaxTypeScript,
    visitor: {
      VariableDeclarator(nodePath, pluginPass) {
        const { id, init } = nodePath.node;

        if (!types.isIdentifier(id) || !types.isArrowFunctionExpression(init))
          return;
        if (id.name !== "forkUnsafe") return;
        if (!types.isBlockStatement(init.body)) return;
        const ifNotDaemonStatementIdx = init.body.body.findIndex((n) => {
          if (
            types.isIfStatement(n) &&
            types.isUnaryExpression(n.test) &&
            n.test.operator === "!" &&
            types.isIdentifier(n.test.argument) &&
            n.test.argument.name === "daemon"
          ) {
            return true;
          }
        });

        if (ifNotDaemonStatementIdx === -1) return;
        const ifNotDaemonStatementPath: NodePath = pluginPass.get(
          `init.body.body.${ifNotDaemonStatementIdx}`,
        );

        const buildCustomEvtTemplate = template.statement(`
          const %%EVT_NAME%% = new CustomEvent("effectV4Viz", {
            detail: %%DETAIL%%,
            bubbles: true,
            cancelable: true
          });
        `);

        const buildEvtDispatchTemplate = template.statement(
          `document.dispatchEvent(%%EVT_NAME%%);`,
        );

        const fiberCreatedEvt = buildCustomEvtTemplate({
          EVT_NAME: "fiberCreated",
          DETAIL: {
            type: "fiber:created",
            id: types.memberExpression(
              types.identifier("child"),
              types.identifier("id"),
            ),
            creatorId: types.memberExpression(
              types.identifier("parent"),
              types.identifier("id"),
            ),
            timestamp: types.memberExpression(
              types.identifier("performance"),
              types.callExpression(types.identifier("now"), []),
            ),
          },
        });

        const evtDispatch = buildEvtDispatchTemplate({
          EVT_NAME: "fiberCreated",
        });

        nodePath.insertBefore(fiberCreatedEvt);
        ifNotDaemonStatementPath.insertBefore(evtDispatch);
      },
    },
  };
}
