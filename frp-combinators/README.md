# FRP Combinators

Place a ball with a click or let a spring pull it toward the pointer. When the pointer stops moving, what keeps the ball still in one example and moving in the other?

[TypeScript operators](index.ts) · [Click example](example.ts) · [Integral](#integral) · [Follow Mouse on Spring Motion](#follow-mouse-on-spring-motion) · [Verification](../frp-combinators.test.mjs) · [CF-21](https://github.com/hansschenker/rxjs-cf/blob/main/docs/CF-21.md)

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
| `integral(initial)` | A stream of rates and durations in seconds | Double the duration. The same velocity now moves the ball twice as far. |
| `ballPosition(mousePosition$, mouseClick$, home)` | Two live inputs and the starting point | A movement changes the candidate. A click moves the ball. A new display receives the last committed selection. |
| `followSpring(target$, spring$, initial, seconds$)` | A target, spring settings, starting motion and clock | The clock keeps moving the ball even after the pointer stops. |

Append the tool name to `index.html#frp/` to bookmark a view. The TypeScript tab bundles the operators with the relevant example in one file. The numeric builder keeps its number-to-number contract.

### Snapshot

`snapshot(value$)` is a custom RxJS 7.8.2 pipeable operator. `withLatestFrom` obtains the latest report and `map` keeps its value. It has no default report. Before the first report, triggers are ignored. An explicit `undefined` report still counts as a report.

Each subscription has its own sampling state. A completed report source leaves its last report available. A report source that completes empty leaves no value to select. Completion of the trigger ends the result. An error from either active input terminates the result. Unsubscribing releases both input subscriptions.

### Hold

`hold(initial)` places `startWith(initial)` **before** `shareReplay({ bufferSize: 1, refCount: true })`. This gives the shared session one initial value. A new observer receives only the most recent value on joining an active session. Create the held Observable once and reuse it for both displays.

The first subscriber activates the workflow. When the last observer leaves an unfinished session, it releases the upstream subscription and its remembered value. The next session starts over. A successfully completed session replays the final value and completion. After an error a later subscription can start fresh.

This models a current value in a discrete session. A classical FRP Behavior can describe the value at any time in its time domain. The one-value replay cannot answer arbitrary historical queries.

### Integral

In **integral**, press **Run example**. The [three inputs](integral-example.ts) arrive immediately. Each one tells us how many seconds its velocity applies for.

| Starting position | Velocity | Interval | Change | Output |
| ---: | ---: | ---: | ---: | ---: |
| 10 px | 4 px/s | 0.5 s | +2 px | 12 px |
| 12 px | 4 px/s | 1 s | +4 px | 16 px |
| 16 px | −2 px/s | 0.5 s | −1 px | 15 px |

Try **Reset**. Adjust the sliders and press **Add interval**. Waiting between presses has no effect. The supplied `dt` is the clock for this calculation.

```ts
const position$ = velocity$.pipe(integral(10))
const displayedPosition$ = position$.pipe(hold(10))
```

`integral(initial = 0)` is a custom RxJS 7.8.2 operator on `{ value, dt }`. It uses `scan` to add `value × dt` to the previous total. This is exact for a constant rate during the interval and approximates a varying rate by a rectangle. A zero duration repeats the total. A negative rate reverses the direction.

Each subscription has a private seed and receives one result per input. An empty input completes without emitting the seed. An error ends the calculation. Unsubscribing releases the source. A nonfinite seed throws immediately. Negative or nonfinite durations, nonfinite rates and overflow signal a `RangeError` during execution.

Use the same `displayedPosition$` for all displays to publish the starting point and share the latest position. A late observer of the unshared `position$` starts its own calculation at 10.

## Follow Mouse on Spring Motion

Open **followSpring** and choose **Release ball**. Keep the target still for one cycle. At the first crossing the pull is zero and the ball is moving fastest. Its velocity carries it past the target. Now move the pointer, tap the field or focus it and use the arrow keys.

- **Patai** uses zero damping. At the default strength of 16, one cycle takes about 1.57 seconds.
- **Bouncy** adds damping. Watch each swing shrink on the position plot.
- Choose **Critical**, then **Pull back** and **Release ball**. The ball approaches the fixed target from rest without crossing it.

**Pause** disconnects the browser clock. **Step 1/60 s** advances a single interval. **Pull back** starts a fresh session with the current settings. Leaving the tool releases the clock and input listeners. The view zooms out to fit the motion. The graph uses the original coordinates.

### Two integrations in one transition

The [spring workflow](spring.ts) samples the target and settings on each frame using `withLatestFrom`. The previous position determines the next pull. In one dimension with unit mass, a small step looks like this.

```ts
const acceleration = k * (target.x - s.x) - damping * s.vx
const vx = integralStep(s.vx, acceleration, dt)
const x = integralStep(s.x, vx, dt)
```

Both updates use the scalar rule behind `integral`. One `scan` carries both axes and both velocities forward, keeping the time interval available for both calculations. Using the updated velocity to advance position is semi-implicit Euler. The browser clock derives seconds from consecutive frames and caps a long gap at 50 ms. The simulation divides each frame into steps of at most 1/480 s.

`hold` shares each frame across the field, graph and distance counter. The counter skips the frame received on joining and starts at zero. Then it uses `integral()` on the speed sampled at the end of each frame. This estimates the length of the path. On the return trip the horizontal velocity changes sign. Speed remains nonnegative, so the counter keeps increasing.

The [browser adapter](spring.ts) exports `connectSpring(field, ball, counter)`. Use a relatively positioned field and an absolutely positioned ball at the top left. Unsubscribe from the returned subscription when the view closes.

## Run the examples and tests

Use Node.js 22 or later from the repository root. The example uses scripted inputs and no browser globals.

```bash
npm ci
npm test
npm run build
```

To run the scripted examples separately, compile them into a temporary directory inside the repository so Node can resolve RxJS.

```bash
output=$(mktemp -d .frp-example-XXXXXX)
./node_modules/.bin/tsc --strict --module NodeNext --target ES2022 --outDir "$output" frp-combinators/*.ts
node "$output/example.js"
node "$output/integral-example.js"
```

The first display receives Home, A, A and B. The second receives A and B. The integral emits 12, 16 and 15. The tests check subscription lifetimes, virtual time, the distance counter and spring motion at 30, 60 and 144 frames per second. To run just these checks, use `node --test frp-combinators.test.mjs`.

## Teaching reference

Gergely Patai’s [ball example at 06:52](https://www.youtube.com/watch?v=_BICQhz6tkM&t=412s) in *Functional Reactive Programming — A Short Primer* and the [slides](https://github.com/cobbpg/frp-intro/blob/gh-pages/index.html) inspired this example. The RxJS operators, sharing rules and experiments are our adaptation for [CF-21](https://github.com/hansschenker/rxjs-cf/blob/main/docs/CF-21.md).

> **SNAPSHOT turns what is currently true into something that happens. HOLD turns something that happened into what is currently true.**

Compare Patai’s [spring at 09:10](https://www.youtube.com/watch?v=_BICQhz6tkM&t=550s) and [original diagram](https://github.com/cobbpg/frp-intro/blob/gh-pages/frp-intro/ballposition-spring.svg) with the [CF-21 analysis](https://github.com/hansschenker/rxjs-cf/blob/main/docs/CF-21.md#follow-mouse-on-spring-motion). The damping controls and distance counter are additions to his undamped example.

> **HOLD remembers the latest value. INTEGRAL remembers the accumulated effect of a value over time.**
