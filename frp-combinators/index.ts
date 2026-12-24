import {
  map, shareReplay, startWith, withLatestFrom,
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
