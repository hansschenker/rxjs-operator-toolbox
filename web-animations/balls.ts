import { Observable, concat, merge, timer, concatMap } from 'rxjs'

// The source example moves, scales, then moves again for one second each.
export const ballDurationMs = 3 * 1000

export type Mode = 'sequence' | 'group' | 'stagger'

// Teardown cancels the native effect. Finished balls keep their final inline style.
export const moveBall$ = (
  ball: HTMLElement, distance: number, durationMs: number, easing: string
) => new Observable<void>(sink => {
  const target = 'translateX(' + distance + 'px)'
  const motion = ball.animate([
    { transform: 'translateX(0) scale(1)' },
    { transform: 'translateX(' + distance / 2 + 'px) scale(1.32)' },
    { transform: target }
  ], { duration: durationMs, easing, fill: 'forwards' })
  const finish = () => {
    ball.style.transform = target
    sink.next()
    sink.complete()
  }
  const cancel = () => sink.complete()
  motion.addEventListener('finish', finish)
  motion.addEventListener('cancel', cancel)
  return () => {
    motion.removeEventListener('finish', finish)
    motion.removeEventListener('cancel', cancel)
    motion.cancel()
  }
})

export const runBalls$ = (
  balls: readonly HTMLElement[], mode: Mode,
  distance: number, durationMs: number, easing: string
) => {
  const moves = balls.map(ball => moveBall$(ball, distance, durationMs, easing))
  if (mode === 'sequence') return concat(...moves)
  if (mode === 'group') return merge(...moves)
  const gap = Math.round(durationMs / 4)
  return merge(...moves.map((move$, i) =>
    timer(i * gap).pipe(concatMap(() => move$))
  ))
}
