// The Toolbox displays the body of each example through the result$ assignment.
// The same code runs under a fresh virtual clock for every visit.
import {
  auditTime, bufferCount, bufferTime, combineLatest, concat, concatMap,
  count, debounceTime, delay, delayWhen, distinctUntilChanged, every,
  exhaustMap, expand, filter, find, forkJoin, from, generate, groupBy,
  map, merge, mergeMap, of, pairwise, race, reduce, sampleTime, scan,
  sequenceEqual, shareReplay, skipUntil, switchAll, switchMap, take,
  takeUntil, throttleTime, timeInterval, timeout, timer, timestamp,
  windowTime, withLatestFrom, zip
} from 'rxjs'
import type { Observable } from 'rxjs'
import { TestScheduler } from 'rxjs/testing'
import type { RunHelpers } from 'rxjs/testing'

type Example = (helpers: RunHelpers) => Observable<unknown>
export type IntentionEvent = {
  time: number
  kind: 'next' | 'complete' | 'error'
  value?: unknown
}

const examples: Record<string, Example> = {
  // Transformation
  V01: () => {
    const result$ = of(0, 10, 20).pipe(
      map(c => c * 9 / 5 + 32)
    )
    return result$
  },

  // Selection
  V02: () => {
    const result$ = of(5, 6, 10, 4).pipe(
      filter(t => t < 8)
    )
    return result$
  },

  // Accumulation
  V03: () => {
    const result$ = of(3, -2, 1).pipe(
      reduce((bikes, change) => bikes + change, 8)
    )
    return result$
  },

  // State transition
  V04: () => {
    const result$ = of(3, -2, 1).pipe(
      scan((bikes, change) => bikes + change, 8)
    )
    return result$
  },

  // Recursion
  V05: () => {
    const children = [[1, 2], [3], [], []]
    const result$ = of(0).pipe(
      expand(id => from(children[id]), 1)
    )
    return result$
  },

  // Generation
  V06: () => {
    const result$ = generate({
      initialState: 160,
      condition: width => width <= 1000,
      iterate: width => width * 2
    })
    return result$
  },

  // Quantification
  V07: () => {
    const result$ = of(4, 7, 12, 6).pipe(
      every(kg => kg <= 10)
    )
    return result$
  },

  // Search
  V08: () => {
    const result$ = of(2, 8, 12, 6).pipe(
      find(minutes => minutes > 5)
    )
    return result$
  },

  // Deduplication
  V09: () => {
    const result$ = of('open', 'open', 'closed', 'open').pipe(
      distinctUntilChanged()
    )
    return result$
  },

  // Pairing
  V10: () => {
    const result$ = of(12, 17, 20).pipe(
      pairwise(),
      map(([before, after]) => after - before)
    )
    return result$
  },

  // Classification
  V11: () => {
    const result$ = of('A', 'B', 'A').pipe(
      groupBy(platform => platform),
      mergeMap(g => g.pipe(
        count(), map(n => [g.key, n])
      ))
    )
    return result$
  },

  // Segmentation
  V12: () => {
    const result$ = of(1, 2, 3, 4, 5).pipe(
      bufferCount(3, 2)
    )
    return result$
  },

  // Comparison
  V13: () => {
    const plan$ = of('A', 'B', 'C')
    const result$ = of('a', 'b', 'c').pipe(
      sequenceEqual(plan$, (a, b) =>
        a.toLowerCase() === b.toLowerCase())
    )
    return result$
  },

  // Timestamping
  T01: ({ cold }) => {
    const result$ = cold('--a--b-|').pipe(
      timestamp(),
      delay(3)
    )
    return result$
  },

  // Duration measurement
  T02: ({ cold }) => {
    const result$ = cold('--ab---c-|').pipe(
      timeInterval(),
      map(reading => reading.interval)
    )
    return result$
  },

  // Periodic generation
  T03: () => {
    const result$ = timer(2, 4).pipe(take(3))
    return result$
  },

  // Timed activation
  T04: ({ cold }) => {
    const request$ = cold('--r|')
    const result$ = timer(4).pipe(
      concatMap(() => request$)
    )
    return result$
  },

  // Delay
  T05: ({ cold }) => {
    const result$ = cold('-a-b-|').pipe(
      delayWhen(x => timer(x === 'a' ? 5 : 1))
    )
    return result$
  },

  // Silence detection
  T06: ({ cold }) => {
    const result$ = cold('-a-b----c|').pipe(
      debounceTime(3)
    )
    return result$
  },

  // Rate limiting
  T07: ({ cold }) => {
    const result$ = cold('-a-b--cd---|').pipe(
      throttleTime(4)
    )
    return result$
  },

  // Trailing selection
  T08: ({ cold }) => {
    const result$ = cold('--ab-c--d|').pipe(
      auditTime(4)
    )
    return result$
  },

  // Sampling
  T09: ({ cold }) => {
    const result$ = cold('-a-b------c|').pipe(
      sampleTime(4)
    )
    return result$
  },

  // Temporal batching
  T10: ({ cold }) => {
    const result$ = cold('-a-b-----c|').pipe(
      bufferTime(4)
    )
    return result$
  },

  // Temporal segmentation
  T11: ({ cold }) => {
    const result$ = cold('-a-b-----c|').pipe(
      windowTime(4),
      mergeMap(cars$ => cars$.pipe(count()))
    )
    return result$
  },

  // Deadline detection
  T12: ({ cold }) => {
    const result$ = cold('--a-----b|').pipe(
      timeout({ each: 4, with: () => of('offline') })
    )
    return result$
  },

  // Deferred admission
  T13: ({ cold }) => {
    const result$ = cold('-a-b-c-d|').pipe(
      skipUntil(timer(4))
    )
    return result$
  },

  // Time limitation
  T14: ({ cold }) => {
    const result$ = cold('-a-b-c-d|').pipe(
      takeUntil(timer(6))
    )
    return result$
  },

  // Concurrent execution
  C01: ({ cold }) => {
    const result$ = cold('a-b|').pipe(
      mergeMap(id => id === 'a' ? cold('------A|') : cold('-B|'))
    )
    return result$
  },

  // Concurrency limitation
  C02: ({ cold }) => {
    const result$ = cold('abc|').pipe(
      mergeMap(id => cold('----x|', { x: id }), 2)
    )
    return result$
  },

  // Sequential execution
  C03: ({ cold }) => {
    const result$ = cold('a-b|').pipe(
      concatMap(edit => cold('-x---|', { x: edit }))
    )
    return result$
  },

  // Switching
  C04: ({ cold }) => {
    const result$ = cold('a-b|').pipe(
      switchMap(q => cold('-p---r|', { p: q, r: q.toUpperCase() }))
    )
    return result$
  },

  // Exclusion
  C05: ({ cold }) => {
    const result$ = cold('a-b---c|').pipe(
      exhaustMap(id => cold('---x|', { x: id }))
    )
    return result$
  },

  // Competition
  C06: ({ cold }) => {
    const primary$ = cold('----a-b|')
    const backup$ = cold('--x--y--|')
    const result$ = race(primary$, backup$)
    return result$
  },

  // Cancellation
  C07: ({ cold, hot }) => {
    const leave$ = hot('----x|')
    const result$ = cold('-a------|').pipe(
      switchMap(() => cold('-p---q|')),
      takeUntil(leave$)
    )
    return result$
  },

  // Merging
  C08: ({ hot }) => {
    const keys$ = hot('-k---k--|')
    const taps$ = hot('---t---|')
    const result$ = merge(keys$, taps$)
    return result$
  },

  // Sequencing
  C09: ({ cold, hot }) => {
    const cache$ = cold('-c-|')
    const live$ = hot('--x--y-|')
    const result$ = concat(cache$, live$)
    return result$
  },

  // Positional synchronization
  C10: ({ cold }) => {
    const labels$ = cold('-abc-----|')
    const boxes$ = cold('----x-y|')
    const result$ = zip(labels$, boxes$)
    return result$
  },

  // Latest-value combination
  C11: ({ cold }) => {
    const qty$ = cold('-a---b--|', { a: 2, b: 3 })
    const price$ = cold('---x--y|', { x: 5, y: 7 })
    const result$ = combineLatest([qty$, price$]).pipe(
      map(([qty, price]) => qty * price)
    )
    return result$
  },

  // Snapshotting
  C12: ({ hot }) => {
    const print$ = hot('-p---q--r|')
    const format$ = hot('---x--y-----|')
    const result$ = print$.pipe(withLatestFrom(format$))
    return result$
  },

  // Completion synchronization
  C13: ({ cold }) => {
    const sales$ = cold('-a--b-|')
    const returns$ = cold('-----x--|')
    const result$ = forkJoin([sales$, returns$])
    return result$
  },

  // Flattening
  C14: ({ cold }) => {
    const first$ = cold('-a---b|')
    const next$ = cold('--x|')
    const choices$ = cold('p-q|', { p: first$, q: next$ })
    const result$ = choices$.pipe(switchAll())
    return result$
  },

  // Multicasting
  C15: ({ cold }) => {
    const data$ = cold('-x---y-|').pipe(
      shareReplay({ bufferSize: 1, refCount: true })
    )
    const a$ = data$.pipe(map(v => 'A' + v))
    const b$ = cold('---s|').pipe(switchMap(() => data$))
    const result$ = merge(a$, b$.pipe(map(v => 'B' + v)))
    return result$
  },
}

/** Collect one finite course example. Time starts at zero and is measured in virtual milliseconds. */
export function runIntention(id: string): IntentionEvent[] {
  if (!Object.hasOwn(examples, id)) throw new RangeError(`Unknown intention ${id}`)

  const trace: IntentionEvent[] = []
  const clock = new TestScheduler(() => {})
  clock.run(helpers => {
    examples[id](helpers).subscribe({
      next: value => trace.push({ time: clock.now(), kind: 'next', value }),
      error: value => trace.push({ time: clock.now(), kind: 'error', value }),
      complete: () => trace.push({ time: clock.now(), kind: 'complete' })
    })
  })
  return trace
}
