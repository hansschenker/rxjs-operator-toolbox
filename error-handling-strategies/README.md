# Error handling strategies

**Planned direction** · [RxJS Operator Toolbox](../README.md)

What should happen when a source or a branch fails?

Compare propagation, fallback, bounded retry and recovery inside a branch. Show how the position of `catchError` affects later requests.

## A first example to explore

Given two searches where the first fails, check which strategy allows the second search to run. Include retry timing and cancellation.

This directory reserves a place for future tools. It contains no runnable operators yet.
