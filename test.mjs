import './fallback.test.mjs'
import './frp-combinators.test.mjs'
import './numeric.test.mjs'
import './intention-search.test.mjs'
import './intention-examples.test.mjs'
import './intention-catalogue.test.mjs'
import { before, test } from 'node:test'
import assert from 'node:assert/strict'
import { getEventListeners } from 'node:events'
import { mkdtempSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { Subject } from 'rxjs'
import { TestScheduler } from 'rxjs/testing'
import ts from 'typescript'

let ease, tween$, moveBall$, runBalls$, slideDurationMs, ballDurationMs

// Compile before running the demos so the checks work across all Node 22 releases.
before(async () => {
  const root = fileURLToPath(new URL('.', import.meta.url))
  const outDir = mkdtempSync(join(root, '.animation-test-'))
  try {
    const files = ['frames', 'balls'].map(name => join(root, 'web-animations', name + '.ts'))
    const program = ts.createProgram(files, {
      strict: true, noEmitOnError: true, target: ts.ScriptTarget.ES2022,
      module: ts.ModuleKind.NodeNext, types: [], outDir
    })
    const result = program.emit()
    assert.equal(result.emitSkipped, false, ts.formatDiagnostics(result.diagnostics, {
      getCanonicalFileName: f => f, getCurrentDirectory: () => root, getNewLine: () => '\n'
    }))
    const load = name => import(pathToFileURL(join(outDir, name + '.js')).href)
    ;({ ease, tween$, slideDurationMs } = await load('frames'))
    ;({ moveBall$, runBalls$, ballDurationMs } = await load('balls'))
  } finally {
    rmSync(outDir, {recursive: true, force: true})
  }
})

test('Reference slide speed stays constant across track widths', () => {
  assert.deepEqual([0, 160, 320, 640, 752].map(slideDurationMs), [0, 600, 1200, 2400, 2820])
})

for (const [mode, finishes] of [
  ['sequence', [3000, 6000, 9000, 12000, 15000]],
  ['group', [3000, 3000, 3000, 3000, 3000]],
  ['stagger', [3000, 3750, 4500, 5250, 6000]]
]) {
  test(mode + ' preserves the original three-second trip for all five balls', () => {
    const { clock, events, balls, observer } = scene(5)
    clock.run(() => runBalls$(balls, mode, 300, ballDurationMs, 'ease-in-out').subscribe(observer))
    assert.deepEqual(events, [...finishes, 'done@' + finishes.at(-1)])
  })
}

test('Easing curves preserve both endpoints and follow their intended profiles', () => {
  for (const [curve, quarter, middle, last] of [
    ['linear', 0.25, 0.5, 0.75],
    ['ease-in', 1/64, 1/8, 27/64],
    ['ease-out', 37/64, 7/8, 63/64],
    ['ease-in-out', 1/16, 0.5, 15/16]
  ]) {
    assert.deepEqual([0,0.25,0.5,0.75,1].map(p => ease(p, curve)), [0,quarter,middle,last,1])
  }
})

test('Injected frames interpolate backwards and close at the first frame past the deadline', () => {
  const clock = new Subject()
  const trace = []
  const motion = tween$(110, 10, 100, 'linear', clock)
  assert.equal(clock.observed, false)
  motion.subscribe({next: n => trace.push(n), complete: () => trace.push('done')})
  assert.deepEqual(trace, [110])
  for (const elapsed of [25, 60, 110, 150]) clock.next({elapsed})
  assert.deepEqual(trace, [110, 85, 50, 10, 'done'])
  assert.equal(clock.observed, false)
})

test('A zero-duration tween emits the target immediately and invalid durations fail', () => {
  const clock = new Subject()
  const trace = []
  const sub = tween$(0, 20, 0, 'linear', clock).subscribe(n => trace.push(n))
  assert.deepEqual(trace, [20])
  assert.equal(sub.closed, true)
  assert.equal(clock.observed, false)
  for (const bad of [-1, NaN, Infinity]) {
    assert.throws(() => tween$(0, 20, bad, 'linear', clock), RangeError)
  }
})

test('Closing one tween detaches only that subscription from the injected clock', () => {
  const clock = new Subject()
  const motion = tween$(0, 80, 100, 'ease-in', clock)
  const a = [], b = []
  const first = motion.subscribe({next: n => a.push(n), complete: () => a.push('done')})
  motion.subscribe({next: n => b.push(n), complete: () => b.push('done')})
  clock.next({elapsed: 50})
  first.unsubscribe()
  clock.next({elapsed: 100})
  assert.deepEqual(a, [0, 10])
  assert.deepEqual(b, [0, 10, 80, 'done'])
  assert.equal(clock.observed, false)
})

// TestScheduler controls both RxJS timers and our stand-in for Element.animate.
function scene(count = 3) {
  const clock = new TestScheduler(assert.deepEqual)
  const starts = [], effects = [], events = []
  const balls = Array.from({length: count}, (_, id) => ({
    style: {},
    animate(keyframes, options) {
      starts.push([id, clock.now()])
      const effect = new EventTarget()
      const finish = clock.schedule(() => effect.dispatchEvent(new Event('finish')), options.duration)
      const record = {effect, keyframes, options, cancels: 0}
      effects.push(record)
      effect.cancel = () => {
        record.cancels++
        finish.unsubscribe()
        effect.dispatchEvent(new Event('cancel'))
      }
      return effect
    }
  }))
  const observer = {
    next: () => events.push(clock.now()),
    complete: () => events.push('done@' + clock.now())
  }
  return { clock, starts, effects, events, balls, observer }
}

function checkCleanup(effects) {
  for (const {effect, cancels} of effects) {
    assert.equal(cancels, 1)
    for (const name of ['cancel', 'finish']) assert.equal(getEventListeners(effect, name).length, 0)
  }
}

test('Native motion starts on connection and releases its effect after recording the final style', () => {
  const { clock, starts, effects, events, balls, observer } = scene(1)
  const motion = moveBall$(balls[0], 300, 100, 'linear')
  assert.deepEqual(starts, [])
  clock.run(() => motion.subscribe(observer))
  assert.deepEqual(starts, [[0,0]])
  assert.deepEqual(effects[0].options, { duration: 100, easing: 'linear', fill: 'forwards' })
  assert.equal(effects[0].keyframes.at(-1).transform, 'translateX(300px)')
  assert.deepEqual(events, [100, 'done@100'])
  assert.equal(balls[0].style.transform, 'translateX(300px)')
  checkCleanup(effects)
})

test('Native cancellation completes without a finish notification or final style', () => {
  const { clock, effects, events, balls, observer } = scene(1)
  clock.run(() => {
    moveBall$(balls[0], 300, 100, 'linear').subscribe(observer)
    clock.schedule(() => effects[0].effect.dispatchEvent(new Event('cancel')), 30)
  })
  assert.deepEqual(events, ['done@30'])
  assert.equal(balls[0].style.transform, undefined)
  checkCleanup(effects)
})

for (const [mode, startsAt, expected] of [
  ['sequence', [0,100,200], [100,200,300,'done@300']],
  ['group', [0,0,0], [100,100,100,'done@100']],
  ['stagger', [0,25,50], [100,125,150,'done@150']]
]) {
  test(mode + ' starts each ball on schedule and completes after the last finish', () => {
    const { clock, starts, effects, events, balls, observer } = scene()
    clock.run(() => runBalls$(balls, mode, 300, 100, 'linear').subscribe(observer))
    assert.deepEqual(starts, startsAt.map((time, id) => [id, time]))
    assert.deepEqual(events, expected)
    assert.ok(balls.every(ball => ball.style.transform === 'translateX(300px)'))
    checkCleanup(effects)
  })

  test(mode + ' cancels active effects and prevents queued starts on unsubscribe', () => {
    const { clock, starts, effects, events, balls, observer } = scene()
    clock.run(() => {
      const sub = runBalls$(balls, mode, 300, 100, 'linear').subscribe(observer)
      clock.schedule(() => sub.unsubscribe(), 30)
    })
    assert.deepEqual(starts, startsAt.filter(t => t < 30).map((t, id) => [id, t]))
    assert.deepEqual(events, [])
    assert.ok(balls.every(ball => ball.style.transform === undefined))
    checkCleanup(effects)
  })
}
