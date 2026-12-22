# RxJS Operator Toolbox

> By increasing the number of available operators, we can reduce the complexity of individual reactive workflows.

Pick a job, try an operator, and watch values travel through a pipeline. When you find yourself doing the same job often, give the pipeline a name and keep it in your toolbox.

[Open the repository](https://github.com/hansschenker/rxjs-operator-toolbox) · [Download the standalone toolbox](https://raw.githubusercontent.com/hansschenker/rxjs-operator-toolbox/main/index.html)

Save `index.html` and open it in a modern browser. The page includes RxJS 7.8.2 and works offline. You can also clone this repository and open the same file. No build step is required to use it.

## Try the first tool

Start with **takeEvenNumbers**. For the source 1 through 8, compare two intentions.

| Intention | Construction | Values | Completion |
| --- | --- | --- | --- |
| Take the first three even numbers | `filter(isEven), take(3)` | 2, 4, 6 | 600 ms |
| Keep the even numbers among the first three | `take(3), filter(isEven)` | 2 | 300 ms |

The source offers one number every 100 ms, starting at 100 ms. Swap the stages and watch where the source subscription closes. Both pipelines use the same tools. Order changes what gets counted.

## Make a tool

1. Choose **New tool** or edit an example.
2. Choose and order the stages. Change the input, timing and parameters to check the result.
3. Save the composition under a name that describes the job. Copy or download the TypeScript to use it in your own project.

The builder uses number-to-number Observable transformations so that every available stage can be combined with every other one. Its examples run with real RxJS operators on a virtual clock. Each run starts a fresh, unshared subscription. Favorites and custom tools stay in this browser when local storage is available. Download the TypeScript for a portable copy.

## What is in the box?

| Area | Available tools |
| --- | --- |
| [Operator examples](src/tools.js) | 23 standard RxJS operators for selection, transformation, accumulation, timing and competing work |
| [Reusable TypeScript operators](src/custom-operators.ts) | `takeEvenNumbers`, `runningEvenSum` and `sumFirstNumbers` |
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

The editable interface and operator definitions are in `src/`. The build produces the standalone `index.html` with the RxJS bundle and its license notice. The checks exercise values, timing, cancellation, completion and the generated TypeScript.
