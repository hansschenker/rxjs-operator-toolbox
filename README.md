# RxJS Operator Toolbox

> By increasing the number of available operators, we can reduce the complexity of individual reactive workflows.

Pick a job, try an operator, and watch values travel through a pipeline. When you find yourself doing the same job often, give the pipeline a name and keep it in your toolbox.

[Open the repository](https://github.com/hansschenker/rxjs-operator-toolbox) · [Download the standalone toolbox](https://raw.githubusercontent.com/hansschenker/rxjs-operator-toolbox/main/index.html)

Save `index.html` and open it in a modern browser. The page includes RxJS 7.8.2 and works offline. You can also clone this repository and open the same file. No build step is required to use it.

## Find by intention

Start with **Find by intention** when you know what should happen but don't yet know the operator's name. The finder uses the 42 Essential Computations from *RxJS Deep Dive*. Browse **Values** (13), **Time** (14) or **Concurrency** (15), or type a short use case. The search field under **Operators** also suggests matching intentions.

| Try typing | Course entry | What decides the choice? |
| --- | --- | --- |
| running total | V04 · State transition | `scan` emits each update. `reduce` waits for completion. |
| remove duplicates | V09 · Deduplication | `distinctUntilChanged` suppresses adjacent repeats. `distinct` remembers all keys seen during the subscription by default. |
| wait until typing stops | T06 · Silence detection | `debounceTime` restarts the wait on each edit. |
| save edits in order | C03 · Sequential execution | `concatMap` queues edits until the current save completes. |
| only the latest search | C04 · Switching | `switchMap` unsubscribes from the previous search when a new one arrives. |
| prevent double submit | C05 · Exclusion | `exhaustMap` ignores new submissions while the current one is active. |
| share a connection | C15 · Multicasting | Choose `share` for live delivery or `shareReplay` for late subscribers who need recent values. |

Each entry explains what the choices share, what varies and what to watch for. Follow **Compare intentions** to explore a nearby case. Predict the output, choose **Run example** and check the values and completion time on a virtual clock. **Try a change** gives you a second prediction to test. Copy or download the complete TypeScript example, including the test clock.

All 42 examples run offline. Search ranks matches using local keywords and phrases, so try a shorter phrase if needed. You can also enter an operator name or a course ID. To bookmark an entry, open it and save the address, for example `index.html#intentions/T06`. External RxJS API links require a connection.

**From intention to pipeline.** If a matching numeric stage exists, open it to change the inputs and parameters. While editing a tool, choose **Find a stage by intention** and then **Add** beside a compatible operator. Your draft keeps its name, stages and settings. Examples that produce other types, such as pairs, groups and windows, run in the finder and can be exported there.

## Try the first tool

Start with **takeEvenNumbers**. For the source 1 through 8, compare two intentions.

| Intention | Construction | Values | Completion |
| --- | --- | --- | --- |
| Take the first three even numbers | `filter(isEven), take(3)` | 2, 4, 6 | 600 ms |
| Keep the even numbers among the first three | `take(3), filter(isEven)` | 2 | 300 ms |

The source offers one number every 100 ms, starting at 100 ms. Swap the stages and watch where the source subscription closes. Both pipelines use the same tools. Order changes what gets counted.

## FRP Combinators

Choose **Operators → FRP Combinators → ballPosition** or open your local `index.html#frp/ballPosition`. Press **A → Click → B → Connect display 2**. The pointer is at B, but the new display receives A. [Follow the two memories](frp-combinators/README.md) to see why.

```ts
const ball$ = mouseClick$.pipe(
  snapshot(mousePosition$),
  hold(home)
)
```

Open **snapshot** to compare two clicks with one position report against RxJS `sample`. Open **hold** to connect and disconnect a late observer. The [scripted click example](frp-combinators/example.ts) reproduces the experiment.

Open **integral** and choose **Run example**. Starting at 10 px, the ball moves at 4 px/s for half a second, then for a full second. Why does the same velocity first add 2 px and then 4 px? [Change the intervals](frp-combinators/README.md#integral) to test your prediction.

Open **followSpring** or use `index.html#frp/followSpring`. Choose **Release ball**. With the target still, watch the position return to its starting value while the distance counter keeps growing. [Follow Mouse on Spring Motion](frp-combinators/README.md#follow-mouse-on-spring-motion) and [CF-21](https://github.com/hansschenker/rxjs-cf/blob/main/docs/CF-21.md#follow-mouse-on-spring-motion) explain how the clock drives the motion. Each view includes a TypeScript download.

## Fallback operators

Choose **Operators → Fallback operators → defaultIf** or open `index.html#fallback/defaultIf`. Select **Request fails** and the error policy, then predict the output before running. Compare silence, empty completion, nullish values and a source that fails after emitting a value.

```ts
request$.pipe(defaultIf('error', []))
```

[Fallback family](fallback/README.md) · [TypeScript](fallback/index.ts) · [Error example](fallback/example.ts) · [Verification](fallback.test.mjs)

## Make a tool

1. Choose **New tool** or edit an example.
2. Choose and order the stages. Change the input, timing and parameters to check the result.
3. Save the composition under a name that describes the job. Copy or download the TypeScript to use it in your own project.

The builder uses number-to-number Observable transformations so that every available stage can be combined with every other one. Its examples run with real RxJS operators on a virtual clock. Each run starts a fresh, unshared subscription. Favorites and custom tools stay in this browser when local storage is available. Download the TypeScript for a portable copy.

## What is in the box?

| Area | Available tools |
| --- | --- |
| [Find by intention](src/intentions.json) | 42 Essential Computations with [executable examples](src/intention-examples.ts) and operator comparisons |
| [Operator examples](src/tools.js) | 23 standard RxJS operators for selection, transformation, accumulation, timing and competing work |
| [Reusable TypeScript operators](src/custom-operators.ts) | `takeEvenNumbers`, `runningEvenSum` and `sumFirstNumbers` |
| [FRP Combinators](frp-combinators/index.ts) | `snapshot`, `hold`, `integral` and two ball examples, `ballPosition` and [`followSpring`](frp-combinators/spring.ts) |
| [Fallback operators](fallback/index.ts) | `defaultIf` and `defaultIfError` for empty, error, nullish and predicate policies |
| [Web animations](web-animations/) | Slide, fade, rotate, scale, sequence, group and stagger |

In **Web animations**, try the five balls with identical settings. Sequence connects one at a time, group connects all at once, and stagger schedules overlapping starts. Stop a run midway to observe teardown. The [animation guide](web-animations/README.md) links back to the original examples from Hans Schenker's repositories.

## Future directions

The following directories reserve space for planned tools.

- [Debugging](debugging/) — isolate the stage where a workflow diverges from the intended behavior.
- [Error handling strategies](error-handling-strategies/) — compare recovery, retries, fallbacks and propagation.
- [Tracing](tracing/) — follow notifications and subscription lifetimes across branches.

## Who is the toolmaker?

**Toolmaker** — [ChatGPT](https://chatgpt.com/) (OpenAI Codex), responsible for implementation, interactive examples and verification.

**Concept and teaching direction** — [Hans Schenker (@hansschenker)](https://github.com/hansschenker), who proposed the toolbox metaphor and the idea of expanding the collection with your own operators.

The toolbox is a teaching project built with [RxJS 7.8.2](https://github.com/ReactiveX/rxjs/tree/7.8.2). Credit for RxJS itself belongs to its authors and contributors.

## Development

With Node.js 22 or newer, run the following from the repository root.

```bash
npm ci
npm test
npm run build
```

The editable interface is in `src/`. The build uses [the FRP operators](frp-combinators/index.ts) directly for the live views and bundles each download with its corresponding example. The build produces the standalone `index.html` with the RxJS bundle and its license notice. The checks exercise values, timing, cancellation, completion and the generated TypeScript.

Keep the course IDs stable in [the catalogue](src/intentions.json). The `builder` list on each entry names compatible numeric presets. Edit [search vocabulary](src/intention-search.js) and [example functions](src/intention-examples.ts) in their source files. The build derives the displayed and downloadable code from the same examples it runs. The tests cover all 42 traces, search phrases, cross-references, builder shortcuts and strict TypeScript compilation. Rebuild and commit `index.html` together with its sources.
