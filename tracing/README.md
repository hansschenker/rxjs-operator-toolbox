# Tracing

**Planned direction** · [RxJS Operator Toolbox](../README.md)

Which connections opened, what flowed, and when did each connection close?

Capture a timestamped history of subscribe, next, complete, error and unsubscribe for each branch. Distinguish cancellation from normal completion.

## A first example to explore

Given two competing requests and a latest-only policy, record when the first branch is cancelled and when the second delivers its result.

This directory reserves a place for future tools. It contains no runnable operators yet.
