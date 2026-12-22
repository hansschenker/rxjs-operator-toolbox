import { animationFrames, map, of, startWith, takeWhile, type Observable } from 'rxjs'

// Match the reference tween's average speed on tracks of different widths.
export const slideDurationMs = (pixels: number) => Math.round(Math.abs(pixels) * 1200 / 320)

export type Curve = 'linear' | 'ease-in' | 'ease-out' | 'ease-in-out'

export const ease = (p: number, curve: Curve): number => {
  if (curve === 'ease-in') return p ** 3
  if (curve === 'ease-out') return 1 - (1 - p) ** 3
  if (curve === 'ease-in-out') return p < 0.5 ? 4 * p ** 3 : 1 - 4 * (1 - p) ** 3
  return p
}

// A fresh clock for each connection. Only the subscriber renders.
export const tween$ = (
  from: number, to: number, durationMs: number, curve: Curve,
  clock$: Observable<{ elapsed: number }> = animationFrames()
): Observable<number> => {
  if (!Number.isFinite(durationMs) || durationMs < 0) throw RangeError('Invalid duration')
  if (durationMs === 0) return of(to)
  return clock$.pipe(
    map(({ elapsed }) => Math.min(1, Math.max(0, elapsed / durationMs))),
    takeWhile(p => p < 1, true),
    map(p => p === 1 ? to : from + (to - from) * ease(p, curve)),
    startWith(from)
  )
}
