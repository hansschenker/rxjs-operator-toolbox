# Error handling strategies

**First implemented strategy and planned directions** · [RxJS Operator Toolbox](../README.md)

What should happen when a source or a branch fails?

Compare propagation, fallback, bounded retry and recovery inside a branch. Show how the position of `catchError` affects later requests.

## A first example to explore

Given two searches where the first fails, check which strategy allows the second search to run. Include retry timing and cancellation.

The [Fallback operator family](../fallback/README.md) now provides runnable `defaultIf` and `defaultIfError` operators, error examples and verification. The other strategies remain proposed. The family documents how local recovery relates to the global diagnostic hooks.
