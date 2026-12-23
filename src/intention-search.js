// User vocabulary that the class titles and worked examples don't always use.
const intentionHints = {
  V01: 'transform convert units project translate replace double multiply',
  V02: 'select predicate condition keep matching discard omit prefix',
  V03: 'aggregate aggregation fold sum total final summarize summary minimum maximum smallest largest',
  V04: 'running total cumulative sum live counter update state change reducer action',
  V05: 'recursive recursively recurse traverse tree descendants children pagination follow links pages feedback',
  V06: 'create produce generate numbers integers sequence seed iterate loop',
  V07: 'all any none empty exists validate boolean satisfy match',
  V08: 'locate lookup index position first last matching',
  V09: 'deduplicate dedupe remove duplicates unique adjacent consecutive distinct changes',
  V10: 'previous current adjacent neighbors successive pair difference delta',
  V11: 'group grouping key classify category split partition separate',
  V12: 'split segment batch chunk fixed size count groups sliding overlapping buffer',
  V13: 'compare equality equal identical same sequences',

  T01: 'stamp record arrival date clock time',
  T02: 'measure elapsed duration gap between events latency stopwatch',
  T03: 'periodic repeat recurring regularly interval tick poll refresh second',
  T04: 'postpone start schedule later subscribe subscription activation future',
  T05: 'postpone delivery shift defer emissions later',
  T06: 'quiet pause silence typing keystroke typeahead autocomplete idle autosave',
  T07: 'rate limit leading first cooldown immediate suppress rapid clicks',
  T08: 'trailing latest end active window redraw',
  T09: 'sample clock tick periodically regular interval second',
  T10: 'batch collect buffer array timed second minute',
  T11: 'split window chunk live timed second minute',
  T12: 'deadline timeout overdue late missing heartbeat inactivity stalled',
  T13: 'ready start gate skip initial ignore warmup',
  T14: 'stop end duration fixed timer cutoff time limit seconds minutes',

  C01: 'allow overlap parallel simultaneous concurrent independent requests',
  C02: 'bound bounded concurrency limit cap maximum most simultaneous uploads slots pool',
  C03: 'queue sequential sequentially serial serialize FIFO save edits writes order',
  C04: 'switch replace latest newest only request cancel previous stale obsolete search',
  C05: 'ignore busy block prevent double submit submission click repeated progress',
  C06: 'fastest first response wins winner compete mirrors',
  C07: 'cancel unsubscribe teardown destroy destroyed unmount leave close view route stop signal',
  C08: 'merge interleave actions events independent sources together',
  C09: 'concatenate append sequence planned stages sources order followed another play',
  C10: 'pair match position index corresponding tuple synchronize',
  C11: 'combine latest together changes any update refresh derived',
  C12: 'snapshot trigger click current state latest settings context capture',
  C13: 'join wait all finish finished complete completed final results together parallel',
  C14: 'flatten nested observables higher order inner branches',
  C15: 'share sharing multicast replay cache subscribers late consumers connection'
}

// A phrase can distinguish uses of the same word. For instance, "first 3"
// asks for a prefix, while "first matching" asks for a search.
const intentionPhrases = {
  V02: /\b(?:first|last) (?:\d+|one|two|three|four|five)\b|\bstop after (?:the )?first (?:item|event|value)\b/,
  V03: /\b(?:sum all|find (?:the )?(?:minimum|maximum|min|max|largest|smallest))\b/,
  V09: /\b(?:unique (?:items|values|events)|same (?:item|value|event) twice|only (?:on|when) (?:a )?change)\b/,
  T07: /\b(?:reduce|limit) (?:the )?(?:number|frequency|rate) of\b/,
  T09: /\b(?:once|one (?:reading|value|event)) (?:per|every) (?:second|minute|hour)\b/,
  C03: /\bone (?:\w+ )?at a time\b|\bone (?:right )?after (?:the )?other\b/,
  C04: /\b(?:last|latest|newest) (?:http )?(?:response|request|search|query)\b/,
  C05: /\b(?:ignore|block|prevent|disable)\b.*\b(?:busy|pending|in progress|finishes|completes|request|submission)\b/,
  C07: /\b(?:component|view|page)\b.*\b(?:destroyed|closed|closes|unmounts)\b/,
  C13: /\b(?:both|all)\b.*\b(?:finish|complete|finished|completed)\b/
}

const intentionFiller = new Set(('how do can could should would will i want need to for is are it ' +
  'the a an my me we you user when while and or of from in by at on with each every value ' +
  'before after wait until input output stream rxjs operator please use using').split(' '))

export function findIntentions(classes, query = '', dimension = '') {
  const group = dimension.toUpperCase()
  const pool = classes.filter(c => c.id.startsWith(group))
  if (!query.trim()) return pool
  const clean = s => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
  const compact = s => clean(s).replaceAll(' ', '')
  const key = compact(query)
  if (!key) return []
  if (/^[vtc]\d+$/.test(key)) return pool.filter(c => c.id.toLowerCase() === key)

  // Search the recommendations first. The references also include incidental helpers.
  const exact = pool.filter(c => [c.title, c.goal, c.caseName].some(s => compact(s) === key))
  if (exact.length) return exact
  const byMember = matches => {
    const index = c => c.members.findIndex(([signature]) => matches(signature))
    return pool.filter(c => index(c) >= 0).sort((a, b) => index(a) - index(b))
  }
  if (query.includes('(')) {
    const signatures = byMember(s => compact(s) === key)
    if (signatures.length) return signatures
  }
  const names = signature => [...signature.matchAll(/(?:^| \/ )(?:subscription\.)?([a-zA-Z]+)\(/g)]
    .map(m => m[1].toLowerCase())
  const op = compact(query.trim().split('(')[0].replace(/^(?:rxjs|subscription)\./i, ''))
  const direct = byMember(s => names(s).includes(op))
  if (direct.length) return direct

  const words = s => new Set(clean(s).replace(/\bone (?:\w+ )?at a time\b/g, 'sequential')
    .replace(/(ch|sh|ss|x)es\b/g, '$1').replace(/([a-z]{2}[^s\W])s\b/g, '$1').split(' '))
  const phrase = clean(query)
  const ranked = pool.map(c => ({
    record: c,
    main: words([c.title, intentionHints[c.id], ...c.members.flatMap(([s]) => names(s))].join(' ')),
    example: words([c.goal, c.caseName, c.story].join(' ')),
    score: intentionPhrases[c.id]?.test(phrase) ? 2 : 0
  }))
  // Give rare clues like "typing" more weight than shared ones like "stop".
  for (const term of words(query)) {
    if (intentionFiller.has(term) || !/[a-z]/.test(term)) continue
    const hits = ranked.filter(item => item.main.has(term))
    if (hits.length) {
      for (const item of hits) item.score += 1 / hits.length
    } else {
      for (const item of ranked) if (item.example.has(term)) item.score += 0.1
    }
  }
  ranked.sort((a, b) => b.score - a.score)
  if (ranked[0]?.score) return ranked.filter(item => item.score >= ranked[0].score * 0.6).map(item => item.record)
  return pool.filter(c => key.length >= 3 && (compact(c.title).startsWith(key) ||
    c.members.some(([s]) => names(s).some(name => name.startsWith(key)))))
}
