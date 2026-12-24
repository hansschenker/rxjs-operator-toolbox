import { before, describe, test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { sample } from 'rxjs'
import { TestScheduler } from 'rxjs/testing'
import ts from 'typescript'

// Compile the public TypeScript source, then run it with the real RxJS operators.
async function loadCombinators() {
  const root = fileURLToPath(new URL('.', import.meta.url))
  const outDir = mkdtempSync(join(root, '.frp-test-'))
  try {
    const file = join(root, 'frp-combinators', 'index.ts')
    const program = ts.createProgram([file, join(root, 'frp-combinators', 'example.ts')], {
      strict: true, noEmitOnError: true, target: ts.ScriptTarget.ES2022,
      module: ts.ModuleKind.NodeNext, types: [], outDir
    })
    const result = program.emit()
    assert.equal(result.emitSkipped, false, ts.formatDiagnostics(result.diagnostics, {
      getCanonicalFileName: f => f, getCurrentDirectory: () => root, getNewLine: () => '\n'
    }))
    return await import(pathToFileURL(join(outDir, 'index.js')).href)
  } finally {
    rmSync(outDir, { recursive: true, force: true })
  }
}

const run = scenario => new TestScheduler(assert.deepEqual).run(scenario)

describe('FRP Combinators', () => {
  let snapshot, hold, ballPosition
  before(async () => {
    ;({ snapshot, hold, ballPosition } = await loadCombinators())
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
})
