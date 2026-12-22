import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import * as rx from 'rxjs'
import ts from 'typescript'
import { createToolbox } from './src/tools.js'

const { run, presets, codeFor } = createToolbox(rx)
const sample = [1, 2, 3, 4, 5, 6, 7, 8]
const stepsFor = name => presets.find(p => p.id === name).steps
const trace = (name, input = sample) => run(stepsFor(name), input, 100)

// Each pair is [value, virtual milliseconds]. These are independent expectations.
function check(row, pairs, time, kind = 'complete') {
  assert.deepEqual(row.events, pairs.map(([value, time]) => ({ value, time })), row.name)
  assert.deepEqual(row.end, { time, kind }, row.name)
}

test('Take three even numbers closes the source after the third match', () => {
  const [source, matches, output] = trace('takeEvenNumbers')
  check(source, [[1,100],[2,200],[3,300],[4,400],[5,500],[6,600]], 600, 'cancel')
  check(matches, [[2,200],[4,400],[6,600]], 600, 'cancel')
  check(output, [[2,200],[4,400],[6,600]], 600)
})

test('Reversing the tools counts all arrivals before testing for even numbers', () => {
  const [source, prefix, output] = run(stepsFor('takeEvenNumbers').toReversed(), sample, 100)
  check(source, [[1,100],[2,200],[3,300]], 300, 'cancel')
  check(prefix, [[1,100],[2,200],[3,300]], 300)
  check(output, [[2,200]], 300)
})

test('A short source can complete naturally with fewer matches than requested', () => {
  const [source, , output] = trace('takeEvenNumbers', [-2, 0, 1])
  check(source, [[-2,100],[0,200],[1,300]], 400)
  check(output, [[-2,100],[0,200]], 400)
})

for (const [name, pairs, end] of [
  ['mergeMap', [[1,350],[2,450],[3,550],[4,650],[5,750],[6,850],[7,950],[8,1050]], 1050],
  ['concatMap', [[1,350],[2,600],[3,850],[4,1100],[5,1350],[6,1600],[7,1850],[8,2100]], 2100],
  ['switchMap', [[8,1050]], 1050],
  ['exhaustMap', [[1,350],[4,650],[7,950]], 950]
]) {
  test(name + ' handles competing 250 ms branches and waits for admitted work', () => {
    const [source, output] = trace(name)
    assert.deepEqual(source.end, {time: 900, kind: 'complete'})
    check(output, pairs, end)
  })
}

test('Completion releases a pending debounce, waits for audit, and drops a pending sample', () => {
  check(trace('debounceTime').at(-1), [[8,900]], 900)
  check(trace('auditTime').at(-1), [[3,350],[6,650],[8,950]], 950)
  check(trace('sampleTime', [1, 2, 3]).at(-1), [[2,250]], 400)
  check(trace('throttleTime').at(-1), [[1,100],[4,400],[7,700]], 900)
  check(trace('delay', [1, 2]).at(-1), [[1,350],[2,450]], 450)
})

test('A stop signal cancels upstream and completes the output immediately', () => {
  const [source, output] = trace('takeUntil')
  const pairs = [[1,100],[2,200],[3,300],[4,400]]
  check(source, pairs, 450, 'cancel')
  check(output, pairs, 450)
})

test('Adjacent duplicates and previously seen numbers have different lifetimes', () => {
  const input = [2, 2, 4, 2, 2]
  check(trace('distinctUntilChanged', input).at(-1), [[2,100],[4,300],[2,400]], 600)
  check(trace('distinct', input).at(-1), [[2,100],[4,300]], 600)
  check(trace('distinct', [2]).at(-1), [[2,100]], 200)
})

test('Tail selection buffers values until delivery is safe', () => {
  check(trace('takeLast', [1, 2, 3]).at(-1), [[2,400],[3,400]], 400)
  check(trace('skipLast', [1, 2, 3]).at(-1), [[1,300]], 400)
})

test('Prefix predicates stop testing at the first failure', () => {
  check(trace('takeWhile', [3, 5, 1]).at(-1), [[3,100]], 200)
  check(trace('skipWhile', [3, 5, 1]).at(-1), [[5,200],[1,300]], 400)
  check(trace('skip', [1, 2, 3]).at(-1), [[3,300]], 400)
  check(trace('map', [-1, 2]).at(-1), [[-2,100],[4,200]], 300)
})

test('Running totals, final totals and empty results have separate emission rules', () => {
  check(trace('runningEvenSum').at(-1), [[2,200],[6,400],[12,600],[20,800]], 900)
  check(trace('sumFirstNumbers').at(-1), [[6,300]], 300)
  const empty = next => run([['filter','even'], next], [1, 3], 100).at(-1)
  check(empty(['scan','sum']), [], 300)
  check(empty(['reduce','sum']), [[0,300]], 300)
  check(empty(['defaultIfEmpty',-1]), [[-1,300]], 300)
})

test('All generated operators compile under strict TypeScript with RxJS 7.8.2', () => {
  const root = fileURLToPath(new URL('.', import.meta.url))
  const dir = mkdtempSync(join(root, '.numeric-test-'))
  try {
    const examples = [...presets, {
      id: 'repeatedParameters',
      steps: [['take',5],['skip',1],['delay',100],['delay',150],['switchMap',15],['scan','count']]
    }]
    const files = examples.map(({id, steps}) => {
      // Built-in names are imported, so the exported custom tool needs a fresh name.
      const name = 'example' + id[0].toUpperCase() + id.slice(1)
      const path = join(dir, name + '.ts')
      writeFileSync(path, codeFor(name, steps) + '\n' + name + '()\n')
      return path
    })
    files.push(join(root, 'src', 'custom-operators.ts'))
    const program = ts.createProgram(files, {
      strict: true, noEmit: true, target: ts.ScriptTarget.ES2022,
      module: ts.ModuleKind.NodeNext, types: []
    })
    const diagnostics = ts.getPreEmitDiagnostics(program)
    assert.equal(diagnostics.length, 0, ts.formatDiagnostics(diagnostics, {
      getCanonicalFileName: f => f, getCurrentDirectory: () => root, getNewLine: () => '\n'
    }))
  } finally {
    rmSync(dir, {recursive: true, force: true})
  }
})
