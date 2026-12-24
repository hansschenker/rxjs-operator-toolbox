import { before, describe, test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { BehaviorSubject, of, sample, Subject } from 'rxjs'
import { TestScheduler } from 'rxjs/testing'
import ts from 'typescript'

// Compile the public TypeScript source, then run it with the real RxJS operators.
async function loadCombinators() {
  const root = fileURLToPath(new URL('.', import.meta.url))
  const outDir = mkdtempSync(join(root, '.frp-test-'))
  try {
    const files = ['index', 'example', 'integral-example', 'spring'].map(name => join(root, 'frp-combinators', name + '.ts'))
    const program = ts.createProgram(files, {
      strict: true, noEmitOnError: true, target: ts.ScriptTarget.ES2022,
      module: ts.ModuleKind.NodeNext, types: [], outDir
    })
    const result = program.emit()
    assert.equal(result.emitSkipped, false, ts.formatDiagnostics(result.diagnostics, {
      getCanonicalFileName: f => f, getCurrentDirectory: () => root, getNewLine: () => '\n'
    }))
    const load = name => import(pathToFileURL(join(outDir, name + '.js')).href)
    return { ...await load('index'), ...await load('spring') }
  } finally {
    rmSync(outDir, { recursive: true, force: true })
  }
}

const run = scenario => new TestScheduler(assert.deepEqual).run(scenario)

describe('FRP Combinators', () => {
  let snapshot, hold, ballPosition, integral, advance, followSpring, distanceTravelled
  before(async () => {
    ;({ snapshot, hold, ballPosition, integral, advance, followSpring, distanceTravelled } = await loadCombinators())
  })

  test('snapshot waits for a report and can read it twice, even when its value is zero', () => {
    run(({ hot, expectObservable }) => {
      const values = { a: 0, b: 5 }
      const report$ = hot('--a-----b--|', values)
      const click$  = hot('-x--x-x--x-|')
      expectObservable(click$.pipe(snapshot(report$))).toBe('----a-a--b-|', values)
      expectObservable(report$.pipe(sample(click$))).toBe('----a----b-|', values)
    })
  })

  test('snapshot retains the last report after completion and finishes with the trigger', () => {
    run(({ hot, expectObservable }) => {
      const click$ = hot('---x-x-|')
      expectObservable(click$.pipe(snapshot(hot('-a|')))).toBe('---a-a-|')
      expectObservable(click$.pipe(snapshot(hot('--|')))).toBe('-------|')
    })
  })

  for (const failing of ['report', 'trigger']) {
    test('snapshot propagates a ' + failing + ' error and releases both inputs', () => {
      run(({ hot, expectObservable, expectSubscriptions }) => {
        const failure = new Error(failing)
        const values = { a: 'A', x: 'click' }
        const report$ = hot(failing === 'report'  ? '-a--#' : '-a----', values, failure)
        const click$  = hot(failing === 'trigger' ? '--x-#' : '--x---', values, failure)
        expectObservable(click$.pipe(snapshot(report$))).toBe('--a-#', values, failure)
        expectSubscriptions(report$.subscriptions).toBe('^---!')
        expectSubscriptions(click$.subscriptions).toBe('^---!')
      })
    })
  }

  test('hold shares one subscription and replays the last value after successful completion', () => {
    run(({ cold, expectObservable, expectSubscriptions }) => {
      const source$ = cold('--a-b-|')
      const held$ = source$.pipe(hold('h'))
      expectObservable(held$).toBe('h-a-b-|')
      expectObservable(held$, '---^').toBe('---ab-|')
      expectObservable(held$, '--------^').toBe('--------(b|)')
      expectSubscriptions(source$.subscriptions).toBe('^-----!')
    })
  })

  test('hold starts fresh after an error', () => {
    run(({ cold, expectObservable, expectSubscriptions }) => {
      const source$ = cold('-a-#')
      const held$ = source$.pipe(hold('h'))
      expectObservable(held$).toBe('ha-#')
      expectObservable(held$, '-----^').toBe('-----ha-#')
      expectSubscriptions(source$.subscriptions).toBe(['^--!', '-----^--!'])
    })
  })

  test('integral uses the supplied seconds and starts each subscription at its own seed', () => {
    run(({ hot, expectObservable, expectSubscriptions }) => {
      const rates$ = hot('-a-b---c-d-|', {
        a: { value: 4, dt: 0.5 }, b: { value: 4, dt: 1 },
        c: { value: -2, dt: 0.5 }, d: { value: 8, dt: 0 }
      })
      const total$ = rates$.pipe(integral(10))
      expectObservable(total$).toBe('-x-y---z-z-|', { x: 12, y: 16, z: 15 })
      expectObservable(total$, '--^-----!').toBe('---u---v', { u: 14, v: 13 })
      expectSubscriptions(rates$.subscriptions).toBe(['^----------!', '--^-----!'])
    })
  })

  test('integral emits no seed and forwards source termination', () => {
    run(({ cold, expectObservable }) => {
      expectObservable(cold('--|').pipe(integral(10))).toBe('--|')
      const rates$ = cold('-a-#', { a: { value: 3, dt: 2 } })
      expectObservable(rates$.pipe(integral())).toBe('-x-#', { x: 6 })
    })
  })

  test('integral rejects invalid seeds and disconnects on invalid input', () => {
    for (const seed of [NaN, Infinity]) assert.throws(() => integral(seed), RangeError)
    for (const [value, dt] of [[NaN, 1], [Infinity, 1], [1, NaN], [1, Infinity], [1, -1]]) {
      const source$ = new Subject()
      let failure
      source$.pipe(integral()).subscribe({ error: error => { failure = error } })
      source$.next({ value, dt })
      assert.ok(failure instanceof RangeError)
      assert.equal(source$.observed, false)
    }
  })

  const points = { h: { x: 0, y: 0 }, a: { x: 4, y: 2 }, b: { x: 8, y: 3 } }

  test('a late display receives the last clicked position while the pointer has moved on', () => {
    run(({ hot, expectObservable, expectSubscriptions }) => {
      const move$  = hot('-a---b------', points)
      const click$ = hot('---x---x---|')
      const ball$ = ballPosition(move$, click$, points.h)
      expectObservable(ball$).toBe('h--a---b---|', points)
      expectObservable(ball$, '------^').toBe('------ab---|', points)
      expectSubscriptions(move$.subscriptions).toBe('^----------!')
      expectSubscriptions(click$.subscriptions).toBe('^----------!')
    })
  })

  test('the last display leaving resets both the selection and the remembered pointer', () => {
    run(({ hot, expectObservable, expectSubscriptions }) => {
      const move$  = hot('-a-----b---a--', points)
      const click$ = hot('---x-----x--x|')
      const ball$ = ballPosition(move$, click$, points.h)
      expectObservable(ball$, '^----!').toBe('h--a', points)
      expectObservable(ball$, '----^-!').toBe('----a', points)
      // No display at 7 ms. The click at 9 ms has no current position to read.
      expectObservable(ball$, '--------^').toBe('--------h---a|', points)
      const sessions = ['^-----!', '--------^----!']
      expectSubscriptions(move$.subscriptions).toBe(sessions)
      expectSubscriptions(click$.subscriptions).toBe(sessions)
    })
  })

  const home = { x: 0, y: 0, vx: 0, vy: 0 }
  const target = { x: 100, y: 0 }
  const spring = { k: 4, damping: 0 }

  test('only the clock moves the spring, and the last display releases all three inputs', () => {
    const clock$ = new Subject()
    const target$ = new BehaviorSubject(target)
    const spring$ = new BehaviorSubject(spring)
    const ball$ = followSpring(target$, spring$, home, clock$)
    assert.equal(clock$.observed, false)
    const first = [], late = []
    const a = ball$.subscribe(frame => first.push(frame))
    target$.next({ x: 0, y: 100 })
    assert.deepEqual(first, [{ ...home, dt: 0 }])
    clock$.next(0.01)
    assert.equal(first[1].dt, 0.01)
    assert.equal(first[1].x, 0)
    assert.ok(first[1].y > 0)
    const b = ball$.subscribe(frame => late.push(frame))
    assert.equal(late[0], first[1])
    a.unsubscribe()
    clock$.next(0.02)
    assert.ok(late[1].y > late[0].y)
    b.unsubscribe()
    for (const input of [clock$, target$, spring$]) assert.equal(input.observed, false)
    const fresh = ball$.subscribe(frame => late.push(frame))
    assert.deepEqual(late.at(-1), { ...home, dt: 0 })
    fresh.unsubscribe()
  })

  test('an undamped spring crosses its target at peak speed and returns after a full cycle', () => {
    // With k = 4 the exact period is π seconds. Use four equal groups of frames.
    for (const fps of [30, 60, 144]) {
      const frames = Math.round(fps * Math.PI / 4)
      const dt = Math.PI / (4 * frames)
      let state = home
      for (let i = 1; i <= 4 * frames; i++) {
        state = advance(state, target, spring, dt)
        if (i === frames) {
          assert.ok(Math.abs(state.x - 100) < 0.22)
          assert.ok(Math.abs(state.vx - 200) < 0.01)
        }
      }
      assert.ok(Math.abs(state.x) < 0.001)
      assert.ok(Math.abs(state.vx) < 0.01)
    }
  })

  test('critical damping approaches a fixed target from rest without overshoot', () => {
    let state = home
    for (let i = 0; i < 300; i++) {
      const next = advance(state, target, { k: 16, damping: 8 }, 1 / 60)
      assert.ok(next.x >= state.x && next.x <= target.x)
      state = next
    }
    assert.ok(target.x - state.x < 0.001)
  })

  test('the odometer ignores the replayed interval and counts travel in both directions', () => {
    const frames$ = of(
      { ...home, vx: 20, dt: 0.5 },
      { ...home, vx: 3, vy: 4, dt: 0.5 },
      { ...home, vx: -3, vy: -4, dt: 1 }
    )
    const distances = []
    distanceTravelled(frames$).subscribe(d => distances.push(d))
    assert.deepEqual(distances, [0, 2.5, 7.5])
  })
})
