import {
  map, scan, shareReplay, startWith, withLatestFrom,
  type MonoTypeOperatorFunction, type Observable, type OperatorFunction
} from 'rxjs'

/** Read the latest report at each trigger. Ignore triggers until the first report. */
export const snapshot = <V>(value$: Observable<V>): OperatorFunction<unknown, V> =>
  trigger$ => trigger$.pipe(
    withLatestFrom(value$),
    map(([, value]) => value)
  )

/** Share one current value, starting over if the last observer leaves before completion. */
export const hold = <V>(initial: V): MonoTypeOperatorFunction<V> =>
  events$ => events$.pipe(
    startWith(initial),
    shareReplay({ bufferSize: 1, refCount: true })
  )

/** Use this rate for the supplied interval. dt is elapsed time in seconds. */
export type TimedValue = Readonly<{ value: number, dt: number }>

/** One rectangular integration step. Also usable inside a feedback calculation. */
export const integralStep = (previous: number, value: number, dt: number): number => {
  if (!Number.isFinite(value) || !Number.isFinite(dt) || dt < 0) {
    throw new RangeError('Expected a finite rate and nonnegative finite seconds')
  }
  const next = previous + value * dt
  if (!Number.isFinite(next)) throw new RangeError('Integral outside the finite number range')
  return next
}

/** Emit one updated total per interval. Each observer starts with its own seed. */
export const integral = (initial = 0): OperatorFunction<TimedValue, number> => {
  if (!Number.isFinite(initial)) throw new RangeError('Expected a finite initial value')
  return scan((previous, { value, dt }) => integralStep(previous, value, dt), initial)
}

export type Position = Readonly<{ x: number, y: number }>

/** The pointer supplies the position. Only a click selects it. */
export const ballPosition = (
  mousePosition$: Observable<Position>,
  mouseClick$: Observable<unknown>,
  home: Position
): Observable<Position> =>
  mouseClick$.pipe(
    snapshot(mousePosition$),
    hold(home)
  )
