// Follow Mouse on Spring Motion · Gergely Patai, https://youtu.be/_BICQhz6tkM?t=550
import { animationFrames, fromEvent, merge, of, pairwise, skip } from 'rxjs'
import { map, scan, startWith, withLatestFrom, type Observable } from 'rxjs'
import { hold, integral, integralStep, type Position } from './index.js'

export type Motion = Readonly<Position & { vx: number, vy: number }>
export type Frame = Readonly<Motion & { dt: number }>
export type Spring = Readonly<{ k: number, damping: number }>

// Unit mass. The new velocity moves the ball (semi-implicit Euler).
export const step = (s: Motion, target: Position, spring: Spring, dt: number): Motion => {
  const { k, damping } = spring
  const ax = k * (target.x - s.x) - damping * s.vx
  const ay = k * (target.y - s.y) - damping * s.vy
  const vx = integralStep(s.vx, ax, dt)
  const vy = integralStep(s.vy, ay, dt)
  return { x: integralStep(s.x, vx, dt), y: integralStep(s.y, vy, dt), vx, vy }
}

// Subdivide each frame, keeping the target fixed until the next frame arrives.
export const advance = (s: Motion, target: Position, spring: Spring, dt: number): Motion => {
  if (!Number.isFinite(dt) || dt < 0) throw new RangeError('Expected nonnegative finite seconds')
  const count = Math.max(1, Math.ceil(dt * 480))
  const h = dt / count
  let next = s
  for (let i = 0; i < count; i++) next = step(next, target, spring, h)
  return next
}

// Cap catch-up after a long gap. A browser frame advances at most 50 ms.
export const frameSeconds = () => animationFrames().pipe(
  map(frame => frame.elapsed),
  pairwise(),
  map(([before, now]) => Math.min(0.05, (now - before) / 1000))
)

// Seed both inputs so the ball can move before the first pointer event.
// One scan keeps velocity and position together across feedback steps.
export const followSpring = (
  target$: Observable<Position>,
  spring$: Observable<Spring>,
  initial: Motion,
  seconds$: Observable<number> = frameSeconds()
): Observable<Frame> => {
  const home = { ...initial, dt: 0 }
  return seconds$.pipe(
    withLatestFrom(target$, spring$),
    scan((state, [dt, target, spring]) => ({
      ...advance(state, target, spring, dt), dt
    }), home),
    hold(home)
  )
}

/** Estimate distance in pixels since joining a held frame stream. */
export const distanceTravelled = (frames$: Observable<Frame>): Observable<number> =>
  frames$.pipe(
    skip(1), // The initial or replayed frame precedes this observer's first interval.
    map(({ vx, vy, dt }) => ({ value: Math.hypot(vx, vy), dt })),
    integral(),
    startWith(0)
  )

// Browser adapter. Position the field relatively and the ball absolutely at (0, 0).
// Call connectSpring(field, ball, counter) and unsubscribe when the view closes.
export const connectSpring = (field: HTMLElement, ball: HTMLElement, counter: HTMLElement) => {
  const center = { x: field.clientWidth / 2, y: field.clientHeight / 2 }
  const pointer$ = merge(
    fromEvent<PointerEvent>(field, 'pointermove'),
    fromEvent<PointerEvent>(field, 'pointerdown')
  ).pipe(
    map(event => {
      const rect = field.getBoundingClientRect()
      return { x: event.clientX - rect.left, y: event.clientY - rect.top }
    }),
    startWith(center)
  )
  const settings$ = of({ k: 16, damping: 0 }) // Try 8 for critical damping at k = 16.
  const initial = { x: center.x / 2, y: center.y, vx: 0, vy: 0 }
  const frames$ = followSpring(pointer$, settings$, initial)
  const session = frames$.subscribe(({ x, y }) => {
    ball.style.transform = 'translate(' + x + 'px, ' + y + 'px) translate(-50%, -50%)'
  })
  session.add(distanceTravelled(frames$).subscribe(px => {
    counter.textContent = px.toFixed(1) + ' px'
  }))
  return session
}
