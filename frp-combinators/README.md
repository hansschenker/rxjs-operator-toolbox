# FRP Combinators

What happens when you click twice without moving the mouse? What does a second display see when it joins between clicks?

[TypeScript operators and ball workflow](index.ts) · [Runnable example](example.ts) · [Verification](../frp-combinators.test.mjs) · [CF-21](https://github.com/hansschenker/rxjs-cf/blob/main/docs/CF-21.md#snapshot-and-hold-in-rxjs)

## Place the ball

Save the [standalone Toolbox](https://github.com/hansschenker/rxjs-operator-toolbox/raw/refs/heads/main/index.html) and open it locally. Choose **Operators → FRP Combinators → ballPosition**. On a narrow screen, choose **Browse tools** first. The exercise works offline.

1. Choose **A** and press **Click**. The ball moves from Home to A.
2. Choose **B** without pressing Click. The green ring moves to B. The ball stays at A.
3. Choose **Connect display 2**. The new display immediately receives A.
4. Press **Click**. Both displays receive B. Press it again and watch both delivery counts increase.
5. Disconnect display 2. The first display keeps working. **Reset** closes the session and starts at Home with one display.

The field also accepts pointer movement and direct clicks or taps. The A, B and C buttons send position reports independently of the Click button. These separate controls let you send a click before the first report or repeat a click without moving. The field uses coordinates from 0 to 100 on each axis. A direct click supplies its location first if needed.

```ts
const ball$ = mouseClick$.pipe(
  snapshot(mousePosition$),
  hold(home)
)
```

The operator names describe two different memories. `snapshot` remembers the most recent **candidate**. `hold` remembers the most recent **selection**. Only the click makes a selection.

## Try the operators separately

| Tool | Input | What to observe |
| --- | --- | --- |
| `snapshot(value$)` | A trigger stream and a source of reports | Move to A once. Press Click twice. `snapshot` emits A twice. The comparison with `sample` shows A only on the first click. |
| `hold(initial)` | A stream of selected values | Send A and connect display 2. It gets A immediately. Send B and both displays get B. |
| `ballPosition(mousePosition$, mouseClick$, home)` | Two live inputs and the starting point | A movement changes the candidate. A click moves the ball. A new display receives the last committed selection. |

The local bookmarks are `index.html#frp/snapshot`, `index.html#frp/hold` and `index.html#frp/ballPosition`. Each view provides the same self-contained TypeScript download with both operators and a short scripted example. The numeric builder keeps its number-to-number contract.

### Snapshot

`snapshot(value$)` is a custom RxJS 7.8.2 pipeable operator. `withLatestFrom` obtains the latest report and `map` keeps its value. It has no default report. Before the first report, triggers are ignored. An explicit `undefined` report still counts as a report.

Each subscription has its own sampling state. A completed report source leaves its last report available. A report source that completes empty leaves no value to select. Completion of the trigger ends the result. An error from either active input terminates the result. Unsubscribing releases both input subscriptions.

### Hold

`hold(initial)` places `startWith(initial)` **before** `shareReplay({ bufferSize: 1, refCount: true })`. This gives the shared session one initial value. A new observer receives only the most recent value on joining an active session. Create the held Observable once and reuse it for both displays.

The first subscriber activates the workflow. When the last observer leaves an unfinished session, it releases the upstream subscription and its remembered value. The next session starts over. A successfully completed session replays the final value and completion. After an error a later subscription can start fresh.

This models a current value in a discrete session. A classical FRP Behavior can describe the value at any time in its time domain. The one-value replay cannot answer arbitrary historical queries.

## Run the example and tests

Use Node.js 22 or later from the repository root. The example uses scripted inputs and no browser globals.

```bash
npm ci
npm test
npm run build
```

To run the scripted example alone, compile it into a temporary directory inside the repository so Node can resolve RxJS.

```bash
output=$(mktemp -d .frp-example-XXXXXX)
./node_modules/.bin/tsc --strict --module NodeNext --target ES2022 --outDir "$output" frp-combinators/example.ts
node "$output/example.js"
```

The first display receives Home, A, A and B. The second receives A and B. The tests use virtual time and assert subscription lifetimes as well as output. To run just these checks, use `node --test frp-combinators.test.mjs`.

## Teaching reference

Gergely Patai’s [ball example at 06:52](https://www.youtube.com/watch?v=_BICQhz6tkM&t=412s) in *Functional Reactive Programming — A Short Primer* and the [slides](https://github.com/cobbpg/frp-intro/blob/gh-pages/index.html) inspired this example. The RxJS operators, sharing rules and experiments are our adaptation for [CF-21](https://github.com/hansschenker/rxjs-cf/blob/main/docs/CF-21.md).

> **SNAPSHOT turns what is currently true into something that happens. HOLD turns something that happened into what is currently true.**
