const fallbackEntry = {
  id: 'fallback/defaultIf', name: 'defaultIf', group: 'Fallback operators', fallback: true,
  title: 'Provide a default when needed',
  why: 'Choose a source outcome and a fallback policy. Observe what reaches the consumer.',
  keywords: 'defaultIfEmpty defaultIfError nullish predicate missing error complete recovery coalesce default fallback'
}

function fallbackHeading(t) {
  $('current').innerHTML = `<div class="row eyebrow">${icon('branch')}Fallback operators</div>
    <div class="bar titlebar"><div class="row headname"><h1>defaultIf<em>()</em></h1>${star(t)}</div></div>
    <p class="desc">${t.why}</p>`
}

function fallbackExplanation() {
  return `<div class="explain panelpad">
    <section><h3>One strategy, four policies</h3><p>Replace null or undefined, replace a value selected by a predicate, supply a value on empty completion, or recover from a source error. Choose any combination.</p></section>
    <section><h3>Three notification kinds</h3><p><code>materialize</code> makes next, error and complete observable as values. The fallback operator decides on each notification. A recovered error emits one default and completes. Values already delivered remain delivered.</p></section>
    <section><h3>Lifetime and ownership</h3><p>Each run connects privately. Silence alone supplies no fallback. Stopping a connection supplies no fallback. A factory runs only on a selected condition, and a thrown factory or predicate error remains an error.</p></section>
    <section><h3>Global configuration</h3><p>Local recovery handles source errors on active subscriptions. Global hooks diagnose unhandled errors and notifications sent to closed subscribers. They have different responsibilities.</p></section>
    <p><b>A fallback is a policy that determines what to provide when a computation cannot provide an acceptable result.</b></p>
  </div>`
}

function fallbackView() {
  stop()
  const cases = {
    error: { label:'Request fails', source: () => rxjs.throwError(() => new Error('Timeout')) },
    partial: { label:'Value then error', source: () => rxjs.concat(rxjs.of(7), rxjs.throwError(() => new Error('Timeout'))) },
    empty: { label:'Empty completion', source: () => rxjs.EMPTY },
    values: { label:'Values 3, null, -2, 0', source: () => rxjs.of(3,null,-2,0) },
    silent: { label:'Silent source', source: () => rxjs.NEVER }
  }
  $('bench').innerHTML = `<section class="panel frp-panel"><div class="panelpad">
    <div class="bar"><label>Source outcome <select id="fallbackCase">${Object.entries(cases).map(([key,value])=>`<option value="${key}">${value.label}</option>`).join('')}</select></label>
    <label>Default value <input id="fallbackValue" type="number" value="0" style="width:90px"></label></div>
    <fieldset style="border:0;padding:0;margin:16px 0"><legend>Conditions</legend>
      <div class="row" style="flex-wrap:wrap;gap:14px">
      ${[['error','Source error'],['empty','Empty completion'],['nullish','Nullish value'],['negative','Negative value']].map(([id,label])=>`<label><input type="checkbox" data-condition="${id}" ${id==='error'?'checked':''}> ${label}</label>`).join('')}
      </div></fieldset>
    <div class="bar"><code id="fallbackExpression" class="frp-pipe"></code><div class="settings">${action('fallbackRun','play','Run example','solid')}${action('fallbackStop','stop','Stop','light','disabled')}</div></div>
    <p class="hint">Predict what the consumer receives. Run again after changing the conditions.</p></div>
    <div class="tablewrap"><table><thead><tr><th>Input notifications</th><th>Output notifications</th></tr></thead><tbody><tr><td id="fallbackInput">—</td><td id="fallbackOutput">—</td></tr></tbody></table></div>
    <div class="frp-foot"><span id="fallbackStatus" role="status">Ready</span><span>Private connection · simulated source</span></div></section>`
  const controls = () => [...$('bench').querySelectorAll('[data-condition]:checked')].map(el=>el.dataset.condition)
  const condition = name => name==='negative' ? (value => typeof value==='number' && value<0) : name
  const expression = () => {
    const args = controls().map(name=>name==='negative'?'v => v < 0':JSON.stringify(name))
    $('fallbackExpression').textContent = 'source$.pipe(defaultIf(['+args.join(', ')+'], '+Number($('fallbackValue').value)+'))'
  }
  const runCase = () => {
    stop()
    expression()
    const input=[], output=[]
    const update = () => {
      $('fallbackInput').textContent = input.join(' → ') || '—'
      $('fallbackOutput').textContent = output.join(' → ') || '—'
    }
    const value = Number($('fallbackValue').value)
    const source$ = cases[$('fallbackCase').value].source().pipe(rxjs.tap({
      next: v => {input.push('next('+JSON.stringify(v)+')');update()},
      error: e => {input.push('error('+e.message+')');update()},
      complete: () => {input.push('complete');update()}
    }))
    $('fallbackStatus').textContent='Connected'
    connection = source$.pipe(fallbackTools.defaultIf(controls().map(condition),value)).subscribe({
      next: v=>{output.push('next('+JSON.stringify(v)+')');update()},
      error: e=>{output.push('error('+e.message+')');update();$('fallbackStatus').textContent='Errored'},
      complete: ()=>{output.push('complete');update();$('fallbackStatus').textContent='Completed'}
    })
    update()
    $('fallbackStop').disabled=connection.closed
  }
  $('fallbackRun').onclick=runCase
  $('fallbackStop').onclick=()=>{stop();$('fallbackStop').disabled=true;$('fallbackStatus').textContent='Disconnected without fallback'}
  $('bench').querySelectorAll('input, select').forEach(el=>el.addEventListener('change',expression))
  runCase()
}
