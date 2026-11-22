import { Atom } from "effect/reactivity";

export const userCodeAtom = Atom.make(`import { Effect, Fiber } from "effect"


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
`);
