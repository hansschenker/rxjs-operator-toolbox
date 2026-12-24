# Fallback operators

[Toolbox index](../README.md) · [Interactive defaultIf](../index.html#fallback/defaultIf) · [TypeScript operator](index.ts) · [Error example](example.ts) · [Verification](../fallback.test.mjs)

A fallback provides a default when a reactive computation encounters a selected condition. One strategy can cover several policies.

| Policy | Trigger | Output |
| --- | --- | --- |
| Empty | Normal completion with zero next notifications | Emit a default, then complete |
| Error | A source error | Emit a default, then complete |
| Nullish | A next value of null or undefined | Replace that occurrence |
| Predicate | A next value satisfying a user function | Replace that occurrence |

The built-in `defaultIfEmpty` implements the first policy. The custom `defaultIfError` is shorthand for `defaultIf('error', fallback)`. `defaultIf` also accepts several conditions together. Value conditions are evaluated in order, with nullish taking precedence over predicates and predicates short-circuiting on their first match. A replacement counts as an occurrence. It is never fed back into the predicates. A recovered error preserves values already emitted and ends the resulting sequence successfully.

```ts
request$.pipe(defaultIf('error', []))

request$.pipe(defaultIf(['empty', 'error', 'nullish'], []))

scores$.pipe(defaultIf(score => score < 0, 0))
```

## A failed request

The following source simulates a request that fails before delivering results.

```ts
import { throwError } from 'rxjs'
import { defaultIf } from './index.js'

const request$ = throwError(() => new Error('Timeout'))

request$.pipe(defaultIf('error', [])).subscribe({
  next: items => console.log(items), // []
  complete: () => console.log('completed')
})
```

To preserve the reason, use a lazy factory. It receives the original error for an error fallback; other policies call it with undefined.

```ts
request$.pipe(
  defaultIf('error', (error?: unknown) => ({
    items: [],
    reason: error instanceof Error ? error.message : String(error)
  }))
)
```

The factory runs only when a fallback is needed and once per selected occurrence. To emit a function as a value, return the function from a factory: `defaultIf('empty', () => handler)`. An exception from the predicate or factory is delivered as an error downstream. It is not recursively caught by the same operator.

## Specification

The implementation uses `defer` to allocate the seen-value flag for each subscription, `materialize` to make the three source notification kinds available as values, and synchronous `mergeMap` branches to emit the results. Native operator subscriptions propagate cancellation upstream, including during synchronous source production. No scheduler or sharing policy is added. An on-demand source starts only when subscribed. No fallback is emitted for silence or explicit unsubscription.

| State before notification | Notification | Decision |
| --- | --- | --- |
| Any | Next | Mark seen, pass or replace based on value policies |
| Unseen | Complete | Emit default if empty policy active, then complete |
| Seen | Complete | Complete |
| Any | Error | Emit default and complete if error policy active, otherwise propagate error |
| Any | Unsubscribe | Release owned connection |

All output values preserve notification timing. Normal completion and an error recovery can emit a fallback and complete at the same instant. One error recovery ends the connection; continuing to process subsequent requests requires applying the operator inside a branch, e.g. `queries$.pipe(switchMap(q => search(q).pipe(defaultIf('error', []))))`.

### Fallback and GlobalConfig

The operator provides application-level recovery. RxJS [GlobalConfig](https://github.com/ReactiveX/rxjs/blob/7.8.2/src/internal/config.ts) is library-level configuration.

| Need | Mechanism |
| --- | --- |
| Recover from an error delivered by an active source | `defaultIf('error', fallback)` |
| Report errors unhandled by the consuming code, including exceptions from the output observer | `config.onUnhandledError` |
| Diagnose notifications sent to a subscriber after it has closed | `config.onStoppedNotification` |
| Configure Promise interoperability or deprecated compatibility behavior | Other GlobalConfig properties |

The global hooks can report errors asynchronously; they cannot reinstate a closed connection or emit a replacement into a reactive workflow. Conversely, a local operator cannot handle exceptions thrown by its downstream observer or receive notifications after cancellation. Keep global diagnostics separate from explicit fallback policies.

### Coalescing

Value coalescing (e.g. nullish replacement) and reactive fallback are related. Sodium's event coalescing combines simultaneous occurrences within a transaction. That is a separate coordination operation and requires a defined transaction policy.

## Verification

```bash
npm ci
node --test fallback.test.mjs
npm test
```

The suite checks strict TypeScript compilation, notification traces and lifetimes on RxJS 7.8.2, including synchronous and asynchronous cancellation, lazy providers, callback errors, overlapping private connections, GlobalConfig diagnostics and 992 finite input histories across all 16 policy combinations and both kinds of termination.

## Essential Statements

> **A fallback is a policy that determines what to provide when a computation cannot provide an acceptable result.**

> **Operator families emerge when we recognize a common responsibility behind different reactive behaviors.**

Research direction by Hans Schenker. Toolmaker and verification by [ChatGPT](https://chatgpt.com/) (OpenAI).
