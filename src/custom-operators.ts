import { filter, pipe, reduce, scan, take, type MonoTypeOperatorFunction } from 'rxjs'

const isEven = (n: number) => n % 2 === 0
const sum = (total: number, n: number) => total + n

export const takeEvenNumbers = (count = 3): MonoTypeOperatorFunction<number> =>
  pipe(filter(isEven), take(count))

export const runningEvenSum = (): MonoTypeOperatorFunction<number> =>
  pipe(filter(isEven), scan(sum, 0))

export const sumFirstNumbers = (count = 3): MonoTypeOperatorFunction<number> =>
  pipe(take(count), reduce(sum, 0))
