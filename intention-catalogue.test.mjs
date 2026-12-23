import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import * as rx from 'rxjs'
import ts from 'typescript'
import { createToolbox } from './src/tools.js'
import { createCatalogue } from './src/intention-catalogue.mjs'

const root = fileURLToPath(new URL('.', import.meta.url))
const read = name => readFileSync(join(root, 'src', name), 'utf8')
const lessons = createCatalogue(JSON.parse(read('intentions.json')), read('intention-examples.ts'))

test('The finder preserves course IDs, explanations, comparisons and links to RxJS', () => {
  const ids = ['V','T','C'].flatMap((group, index) =>
    Array.from({ length: 13 + index }, (_, i) => group + String(i + 1).padStart(2, '0')))
  assert.deepEqual(lessons.map(c => c.id), ids)
  for (const c of lessons) {
    for (const key of ['title','goal','common','varies','choose','caseName','story','answer','edge','check','solution','code']) {
      assert.ok(c[key].trim(), c.id + ' needs ' + key)
    }
    assert.ok(c.members.length && c.members.every(([signature, meaning]) => signature && meaning), c.id)
    assert.ok(c.related.length && c.related.every(id => id !== c.id && ids.includes(id)), c.id)
    assert.ok(c.refs.length, c.id)
    for (const name of c.refs) assert.equal(typeof rx[name], 'function', c.id + ' links to ' + name)
  }
})

test('Every builder shortcut opens a real preset and adds a valid numeric stage', () => {
  const { ops, presets, validSteps, step } = createToolbox(rx)
  for (const { id, builder } of lessons) {
    assert.equal(new Set(builder).size, builder.length, id)
    for (const name of builder) {
      assert.ok(Object.hasOwn(ops, name), id + ' → ' + name)
      assert.deepEqual(presets.find(p => p.id === name)?.steps, [step(name)])
      assert.ok(validSteps([step('filter'), step(name)]))
    }
  }
})

test('All 42 copy and download examples compile independently with strict TypeScript', () => {
  const dir = mkdtempSync(join(root, '.finder-test-'))
  try {
    const files = lessons.map(({ id, fullCode }) => {
      const path = join(dir, id + '.ts')
      writeFileSync(path, fullCode)
      return path
    })
    const program = ts.createProgram(files, {
      strict: true, noEmit: true, target: ts.ScriptTarget.ES2022,
      module: ts.ModuleKind.NodeNext, types: []
    })
    const diagnostics = ts.getPreEmitDiagnostics(program)
    assert.equal(diagnostics.length, 0, ts.formatDiagnostics(diagnostics, {
      getCanonicalFileName: f => f, getCurrentDirectory: () => root, getNewLine: () => '\n'
    }))
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})
