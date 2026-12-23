import { before, describe, test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import ts from 'typescript'

// Each pair records [time, value]. A singleton [time] records completion.
// These expectations come from the RxJS Deep Dive classification exercises.
const expected = {
  V01: [[0, 32], [0, 50], [0, 68], [0]],
  V02: [[0, 5], [0, 6], [0, 4], [0]],
  V03: [[0, 10], [0]],
  V04: [[0, 11], [0, 9], [0, 10], [0]],
  V05: [[0, 0], [0, 1], [0, 2], [0, 3], [0]],
  V06: [[0, 160], [0, 320], [0, 640], [0]],
  V07: [[0, false], [0]],
  V08: [[0, 8], [0]],
  V09: [[0, "open"], [0, "closed"], [0, "open"], [0]],
  V10: [[0, 5], [0, 3], [0]],
  V11: [[0, ["A", 2]], [0, ["B", 1]], [0]],
  V12: [[0, [1, 2, 3]], [0, [3, 4, 5]], [0, [5]], [0]],
  V13: [[0, true], [0]],
  T01: [[5, {"value": "a", "timestamp": 2}], [8, {"value": "b", "timestamp": 5}], [8]],
  T02: [[2, 2], [3, 1], [7, 4], [9]],
  T03: [[2, 0], [6, 1], [10, 2], [10]],
  T04: [[6, "r"], [7]],
  T05: [[4, "b"], [6, "a"], [6]],
  T06: [[6, "b"], [9, "c"], [9]],
  T07: [[1, "a"], [6, "c"], [11]],
  T08: [[6, "c"], [12, "d"], [12]],
  T09: [[4, "b"], [11]],
  T10: [[4, ["a", "b"]], [8, []], [10, ["c"]], [10]],
  T11: [[4, 2], [8, 0], [10, 1], [10]],
  T12: [[2, "a"], [6, "offline"], [6]],
  T13: [[5, "c"], [7, "d"], [8]],
  T14: [[1, "a"], [3, "b"], [5, "c"], [6]],
  C01: [[3, "B"], [6, "A"], [7]],
  C02: [[4, "a"], [5, "b"], [9, "c"], [10]],
  C03: [[1, "a"], [6, "b"], [10]],
  C04: [[1, "a"], [3, "b"], [7, "B"], [8]],
  C05: [[3, "a"], [9, "c"], [10]],
  C06: [[2, "x"], [5, "y"], [8]],
  C07: [[2, "p"], [4]],
  C08: [[1, "k"], [3, "t"], [5, "k"], [8]],
  C09: [[1, "c"], [5, "y"], [7]],
  C10: [[4, ["a", "x"]], [6, ["b", "y"]], [7]],
  C11: [[3, 10], [5, 15], [6, 21], [8]],
  C12: [[5, ["q", "x"]], [8, ["r", "y"]], [9]],
  C13: [[8, ["b", "x"]], [8]],
  C14: [[1, "a"], [4, "x"], [5]],
  C15: [[1, "Ax"], [3, "Bx"], [5, "Ay"], [5, "By"], [7]],
}

const root = fileURLToPath(new URL('.', import.meta.url))
const lessons = JSON.parse(readFileSync(join(root, 'src', 'intentions.json'), 'utf8'))

// Compile first so all Node 22 releases can run the same strict TypeScript examples.
async function loadRunner() {
  const outDir = mkdtempSync(join(root, '.intention-test-'))
  try {
    const file = join(root, 'src', 'intention-examples.ts')
    const program = ts.createProgram([file], {
      strict: true, noEmitOnError: true, target: ts.ScriptTarget.ES2022,
      module: ts.ModuleKind.NodeNext, types: [], outDir
    })
    const result = program.emit()
    assert.equal(result.emitSkipped, false, ts.formatDiagnostics(result.diagnostics, {
      getCanonicalFileName: f => f, getCurrentDirectory: () => root, getNewLine: () => '\n'
    }))
    const moduleURL = pathToFileURL(join(outDir, 'intention-examples.js'))
    return (await import(moduleURL.href)).runIntention
  } finally {
    rmSync(outDir, { recursive: true, force: true })
  }
}

describe('Operator classification by intention', () => {
  let runIntention
  before(async () => { runIntention = await loadRunner() })

  test('Every course example belongs to exactly one lesson', () => {
    assert.deepEqual(lessons.map(lesson => lesson.id).sort(), Object.keys(expected).sort())
  })

  for (const [id, trace] of Object.entries(expected)) {
    test(id + ' ' + lessons.find(lesson => lesson.id === id)?.title, () => {
      const events = trace.map(([time, ...values]) => values.length
        ? { time, kind: 'next', value: values[0] }
        : { time, kind: 'complete' })
      assert.deepEqual(runIntention(id), events)
    })
  }

  test('Every run gets fresh state, buffers and a fresh virtual clock', () => {
    const first = runIntention('T10')
    first[0].value.push('unexpected')
    const second = runIntention('T10')
    assert.deepEqual(second[0], { time: 4, kind: 'next', value: ['a', 'b'] })
    assert.deepEqual(runIntention('C15'), runIntention('C15'))
  })

  test('Only lesson IDs can select an example', () => {
    for (const id of ['V00', 'toString', 'constructor', '__proto__']) {
      assert.throws(() => runIntention(id), RangeError)
    }
  })
})
