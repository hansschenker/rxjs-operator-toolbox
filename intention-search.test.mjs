import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {findIntentions} from './src/intention-search.js'

const classes = Object.freeze(JSON.parse(readFileSync(new URL('./src/intentions.json', import.meta.url), 'utf8')))
const ids = (query, dimension) => findIntentions(classes, query, dimension).map(c => c.id)

test('empty queries preserve order and record identity within each dimension', () => {
  for (const dimension of ['', 'V', 'T', 'C']) {
    const found = findIntentions(classes, '  ', dimension)
    const expected = classes.filter(c => c.id.startsWith(dimension))
    assert.equal(found.length, expected.length)
    expected.forEach((c, i) => assert.equal(found[i], c))
  }
  assert.deepEqual(ids('V01', 'C'), [])
  assert.deepEqual(ids('switchMap', 'T'), [])
  assert.deepEqual(ids('takeUntil', 'C'), ['C07'])
  assert.deepEqual(ids('takeUntil', 'T'), ['T14'])
})

test('each class is discoverable by ID, classifier, goal and example title', () => {
  for (const c of classes) {
    for (const query of [c.id.toLowerCase(), c.title.toUpperCase(), c.goal, c.caseName]) {
      assert.deepEqual(ids(query), [c.id], query)
    }
  }
})

test('operator lookup recognizes variants and prioritizes recommendations over references', () => {
  for (const [query, id] of Object.entries({
    map: 'V01', filter: 'V02', max: 'V03', of: 'V06', 'distinct until changed': 'V09',
    bufferCount: 'V12', 'Debounce-Time': 'T06', 'sample_time': 'T09',
    mergeMap: 'C01', concatMap: 'C03', 'rxjs.switchMap(project)': 'C04',
    'subscription.unsubscribe()': 'C07', combineLatest: 'C11', COMBINELATESTWITH: 'C11',
    'with latest from': 'C12', 'forkJo': 'C13', 'ShareReplay(1)': 'C15'
  })) assert.equal(ids(query)[0], id, query)
  assert.deepEqual(ids('map'), ['V01'])
  assert.deepEqual(ids('switchMap'), ['C04'])
  assert.deepEqual(ids('mergeMap'), ['C01', 'C02', 'C03'])
  assert.deepEqual(ids('mergeMap(project, n)'), ['C02'])
  assert.deepEqual(ids('mergeMap(project, 1)'), ['C03'])
  assert.equal(ids('concatMap(project)')[0], 'C03')
})

const intentions = {
  V01: 'convert units', V02: 'keep matching values', V03: 'final total', V04: 'running sum',
  V05: 'follow links recursively', V06: 'generate a sequence of integers', V07: 'does any item match?',
  V08: 'find the first matching item', V09: 'ignore duplicates', V10: 'difference between consecutive readings',
  V11: 'group by key', V12: 'split a stream into batches', V13: 'compare two sequences',
  T01: 'record arrival times', T02: 'elapsed time between events', T03: 'poll regularly',
  T04: 'schedule a future start', T05: 'postpone delivery', T06: 'wait until the user stops typing',
  T07: 'limit the rate of clicks', T08: 'latest at the end of the window', T09: 'sample every second',
  T10: 'collect events into arrays every minute', T11: 'split into time windows',
  T12: 'missing heartbeat', T13: 'ignore input until ready', T14: 'stop after five seconds',
  C01: 'allow requests to overlap', C02: 'limit uploads to two', C03: 'save edits in order',
  C04: 'only latest request', C05: 'prevent double submit', C06: 'fastest response wins',
  C07: 'cancel when view closes', C08: 'merge independent actions', C09: 'append sources in order',
  C10: 'pair by position', C11: 'combine the latest values', C12: 'capture state on click',
  C13: 'wait for all requests to finish', C14: 'flatten nested observables', C15: 'share a connection'
}
test('plain language ranks a relevant lesson first for every class', () => {
  for (const {id} of classes) {
    const query = intentions[id]
    assert.ok(query, id)
    assert.equal(ids(query)[0], id, query)
    assert.equal(ids('How can I ' + query + '?', id[0])[0], id, query)
  }
})

test('phrases distinguish overlapping use cases', () => {
  for (const [query,id] of [
    ['first 3 values','V02'], ['first matching value','V08'], ['find the maximum','V03'],
    ['only keep unique values','V09'], ['one value per second','T09'],
    ['reduce the number of mouse events','T07'], ['one request at a time','C03'],
    ['only the latest HTTP response','C04'], ['ignore clicks until the request completes','C05'],
    ['stop when component is destroyed','C07'], ['wait until both streams have completed','C13']
  ]) assert.equal(ids(query)[0],id,query)
})

test('unknown terms, filler and punctuation yield no suggestions', () => {
  for (const q of ['V99', 'how can I', '[] .*', 'quantum teleportation', '🌍']) assert.deepEqual(ids(q), [], q)
})
