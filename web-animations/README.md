# Web animations

[RxJS Operator Toolbox](../README.md) · [Frame tools](frames.ts) · [Web Animations API tools](balls.ts)

Choose **Web animations** in the toolbox. The seven examples have editable timing, an easing selector, Play, Stop, Reset and TypeScript export. Playback starts on demand. The preview and its exported examples honor the device's reduced-motion preference by using a zero duration.

## Original speed

The [original five-ball example](https://github.com/hansschenker/rxjs-animation-samples/blob/main/src/main.ts) spends one second on each of three movements. The toolbox keeps its single continuous path and gives each ball the same three seconds in total. Five balls take about 15 seconds in sequence, 3 seconds together, or 6 seconds with 750 ms between starts.

The [reference slide](https://github.com/hansschenker/rxjs-for-animations#a-numeric-tween) travels 320 pixels in 1,200 ms. The preview adjusts its duration to the track width. You can enter your own duration and select **Original speed** to restore the default. The TypeScript export uses the duration shown.

## Which part of the work should RxJS do?

| Job | Tool | What flows |
| --- | --- | --- |
| Slide across a track | `tween$(0, distance, ms, curve)` | Horizontal position in pixels |
| Fade into view | `tween$(0, 1, ms, curve)` | Opacity |
| Rotate one turn | `tween$(0, 360, ms, curve)` | Angle in degrees |
| Grow to full size | `tween$(0.25, 1, ms, curve)` | Scale factor |
| Move five balls in sequence | `runBalls$(balls, 'sequence', distance, ms, curve)` | One finish per completed movement, in order |
| Move five balls together | `runBalls$(balls, 'group', distance, ms, curve)` | Finishes from concurrent movements |
| Stagger their starts | `runBalls$(balls, 'stagger', distance, ms, curve)` | Finishes after overlapping movements, scheduled a quarter-duration apart |

## Frame values

For a positive duration, subscribe to receive the initial value, then frames up to and including the target. The frame clock is private by default. Stop by unsubscribing. No target is invented when stopped early. The rendered element keeps the last value written by the subscriber. At zero duration the target is emitted immediately.

```ts
import { tween$, slideDurationMs } from './frames.js'

export const slide = (element: HTMLElement, pixels: number) => {
  const ms = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : slideDurationMs(pixels)
  return tween$(0, pixels, ms, 'ease-in-out').subscribe(x => {
    element.style.transform = `translateX(${x}px)`
  })
}

// const connection = slide(element, 320)
// connection.unsubscribe()
```

The subscriber owns the CSS write. For these examples the easing function is cubic. For the native examples the browser interprets CSS easing keywords, whose curves can differ from the cubic functions.

## Native animation

Place the five elements on separate tracks. Use a dedicated element per movement, since the example owns the element's transform. The browser interpolates keyframes. Each subscription creates fresh effects. An active movement releases its effect on unsubscribe and returns to its underlying position. A naturally finished movement keeps the target in its inline transform. Reset clears the inline transforms. A browser-side cancellation completes the individual branch without a finish value. Unsubscribing from the overall run stops the entire group, including pending timers.

```ts
import { runBalls$, ballDurationMs } from './balls.js'

const balls = Array.from(document.querySelectorAll<HTMLElement>('.ball'))
const ms = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : ballDurationMs
const connection = runBalls$(balls, 'stagger', 300, ms, 'ease-in-out')
  .subscribe({ next: () => console.log('One ball finished') })

// connection.unsubscribe()
```

## Where the examples came from

- [RxJS for Animations](https://github.com/hansschenker/rxjs-for-animations) inspired the separation between clocks, progress, easing and rendering.
- [Five-ball sample](https://github.com/hansschenker/rxjs-animation-samples/blob/main/src/main.ts) inspired the five tracks. The toolbox gives the browser effects explicit cancellation through subscription teardown.
- [Web Animations driver](https://github.com/hansschenker/rxjs-animations/blob/main/src/drivers/web-animation.ts) and [sequence and group runtime](https://github.com/hansschenker/rxjs-animations/blob/main/src/runtime/run-animation.ts) informed the native execution model.

These compact examples were written for this toolbox. They require only RxJS 7.8.2 and a browser with the relevant animation APIs. No additional animation package is required.
