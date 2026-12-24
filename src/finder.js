// Mounted beside the original workbench. Switching views keeps a draft in place.
function createFinder({ onVisibilityChange, useTool, draft }) {
  const root = $('intentionFinder')
  const byId = new Map(intentions.map(c => [c.id, c]))
  const groups = {
    V: ['Values', 'sliders', 'What should reach the consumer?'],
    T: ['Time', 'clock', 'When should a value pass?'],
    C: ['Concurrency', 'branch', 'What if other work is active?']
  }
  const active = () => !root.hidden
  const inline = s => esc(s).replace(/\x60([^\x60]+)\x60/g,'<code>$1</code>')
  const api = name => 'https://rxjs.dev/api/index/function/' + name
  const url = id => '#intentions/' + id
  const family = id => groups[id[0]][0]
  const groupLabel = id => `<span class="if-badge">${id}</span>${family(id)}`
  let query = '', dimension = '', lastChoice = '', scroll = 0

  // A class can recommend a different recipe from its numeric demonstration.
  // Only explicitly mapped numeric stages can enter a draft.
  const linksFor = steps => {
    const linked = intentions.filter(c => steps.some(([id]) => c.builder.includes(id)))
    return linked.length ? `<div class="if-reverse">${icon('compass')}<span>Intentions</span>
      ${linked.map(c=>`<a href="${url(c.id)}">${esc(c.title)}</a>`).join('')}</div>` : ''
  }
  const classLink = c => `<a class="if-entry" data-family="${c.id[0]}" href="${url(c.id)}">
    <span class="if-badge">${c.id}</span><span class="if-name">${esc(c.title)}</span>
    <span class="if-goal">${esc(c.goal)}</span>${icon('up')}</a>`
  const allGroups = () => Object.entries(groups).map(([id,[name,sym,question]]) => {
    const rows = intentions.filter(c => c.id[0]===id)
    return `<section class="if-column panel" data-family="${id}">
      <div class="if-caption"><h2>${icon(sym)}${name}<small>${rows.length}</small></h2>
      <p>${question}</p></div>${rows.map(classLink).join('')}</section>`
  }).join('')
  const operatorNames = c => [...new Set(c.members.flatMap(([sig]) =>
    [...sig.matchAll(/\b([a-zA-Z]+)\(/g)].map(m => m[1]).filter(n => c.refs.includes(n))))]
  const featuredNames = c => {
    const key = query.toLowerCase().split('(')[0].replace(/^rxjs\./, '').replace(/[^a-z]/g, '')
    const match = name => name.toLowerCase().startsWith(key)
    return operatorNames(c).sort((a,b) => Number(match(b))-Number(match(a))).slice(0,4)
  }
  const result = c => `<a class="if-match panel" data-family="${c.id[0]}" href="${url(c.id)}">
    <div><span class="if-family">${groupLabel(c.id)}</span>
    <h2>${esc(c.title)}</h2><p>${esc(c.goal)}</p></div>
    <div class="if-matches">${featuredNames(c).map(k=>`<code>${k}</code>`).join('')}</div>${icon('up')}</a>`
  const refresh = () => {
    const matches = findIntentions(intentions,query,dimension)
    const showAll = !query.trim() && !dimension
    $('if-count').textContent = showAll ? '42 essential computations' :
      `${matches.length} ${matches.length===1?'intention':'intentions'}${dimension?' in '+groups[dimension][0]:''}`
    $('if-reset').hidden = showAll
    root.querySelectorAll('[data-dimension]').forEach(b => b.setAttribute('aria-pressed', String(dimension===b.dataset.dimension)))
    const results = $('if-results')
    results.classList.toggle('if-columns',showAll)
    results.innerHTML = showAll ? allGroups() : matches.map(result).join('') ||
      `<div class="panel if-none"><h2>No matching intention</h2>
      <p>Try a shorter phrase, a class ID such as T06 or an operator name.</p>
      ${dimension?'<button class="light" data-dimension="">Search all three groups</button>':''}
      <button class="soft" data-reset>Show all 42</button></div>`
  }
  function browse() {
    root.innerHTML = `<section class="if-home">
      <div class="if-heading"><div class="eyebrow row">${icon('compass')}Operator finder</div>
      <h1 tabindex="-1">What do you want to do?</h1>
      <p>Start with a use case. Compare operators and try the example on a virtual clock.</p></div>
      <label class="if-input search">${icon('search')}<input type="search" id="if-query" aria-label="Find by intention, operator name or class ID" autocomplete="off" maxlength="150" placeholder="Describe a task or name an operator"><kbd>/</kbd></label>
      <div class="if-queries"><span>Try</span>${['Remove duplicates','Wait until typing stops','Save edits in order'].map(s=>`<button data-sample="${s}">${s}</button>`).join('')}</div>
      <div class="if-toolbar">
        <div class="if-filters" role="group" aria-label="Filter intentions">
        <button data-dimension="">All</button>
        ${Object.entries(groups).map(([id,[label]])=>`<button data-dimension="${id}">${label}</button>`).join('')}</div>
        <span id="if-count" role="status"></span><button id="if-reset" class="plain" data-reset>Reset</button>
      </div>
      <div id="if-results"></div>
      <p class="if-footer">RxJS Deep Dive · 7.8.2 · Searches use the built-in course vocabulary. Your query stays in this browser.</p>
    </section>`
    const input = $('if-query')
    input.value = query
    input.oninput = () => { query = input.value; refresh() }
    input.onkeydown = e => {
      const first = $('if-results').querySelector('a')
      if (!first) return
      if(e.key==='Enter' && !e.isComposing){e.preventDefault();first.click()}
      if(e.key==='ArrowDown'){e.preventDefault();first.focus()}
    }
    refresh()
    const from = root.querySelector(`a[href="${url(lastChoice)}"]`)
    if (from) { from.focus({preventScroll:true}); window.scrollTo(0,scroll) }
    else { window.scrollTo(0,0); root.querySelector('h1').focus({preventScroll:true}) }
  }
  function stageActions(c) {
    if (!c.builder.length) return ''
    const size = draft()
    const full = size===6
    const buttons = c.builder.map(name => `<button class="light" data-use="${name}" ${full?'disabled':''}>
      ${icon(size===null?'sliders':'plus')}${size===null?'Open':'Add'} ${name}</button>`)
    return `<div class="if-stages"><h3>${size===null?'Try in the numeric toolbox':`Add to your draft · ${size} of 6 stages`}</h3>
      ${full?'<p>Remove a stage in the builder to make room.</p>':''}
      <div class="if-actions">${buttons.join('')}</div>
      <p class="tiny">${c.id==='C07'?'The numeric example uses a timer as the stop signal.':c.id==='C14'?'The numeric examples create each Branch from a number and then flatten it.':'The builder uses numbers and adjustable settings. The course example below keeps its original inputs.'}</p></div>`
  }
  function detail(c) {
    const id = c.id
    const n = operatorNames(c)
    root.innerHTML = `<article class="if-detail" data-family="${id[0]}">
      <a href="#intentions" class="if-back">${icon('up')}${query.trim()||dimension?'Back to results':'All intentions'}</a>
      <div class="if-head"><span class="if-family">${groupLabel(id)}</span>
        <h1 tabindex="-1">${esc(c.title)}</h1><p>${esc(c.goal)}</p></div>
      <div class="if-layout">
        <section class="panel if-choices">
          <h2>Which operator fits?</h2><p>${inline(c.choose)}</p>
          <dl>${c.members.map(([s,desc])=>`<div><dt><code>${esc(s)}</code></dt><dd>${inline(desc)}</dd></div>`).join('')}</dl>
          ${stageActions(c)}
          ${draft()===null && ['C12','C15','T09'].includes(id) ? `<div class="if-stages"><h3>FRP Combinators</h3>
            <a href="#frp/${id==='C15'?'hold':'snapshot'}">${id==='C15'?'Connect a late display with hold':'Compare snapshot and sample'}</a> · <a href="#frp/ballPosition">Try the ball</a>
          </div>` : ''}
        </section>
        <aside class="if-notes">
          <section class="panel">
            <h3>What they share</h3><p>${inline(c.common)}</p>
            <h3>What varies</h3><p>${inline(c.varies)}</p>
            <h3>Watch for</h3><p>${inline(c.edge)}</p>
          </section>
          <section class="if-related"><h3>Compare intentions</h3>
          ${c.related.map(k=>`<a href="${url(k)}" data-family="${k[0]}"><span class="if-badge">${k}</span>${esc(byId.get(k).title)}${icon('up')}
            <span class="if-goal">${esc(byId.get(k).goal)}</span></a>`).join('')}</section>
        </aside>
        <section class="panel if-lab">
          <div class="if-case"><div class="row eyebrow">${icon('clock')}Worked example</div>
          <h2>${esc(c.caseName)}</h2><p>${inline(c.story)}</p></div>
          <pre tabindex="0" aria-label="Example code"><code>${syntax(c.code)}</code></pre>
          <div class="if-run"><button class="solid" id="if-run">${icon('play')}Run example</button>
          <button class="plain" id="if-copy">${icon('copy')}Copy TypeScript</button>
          <button class="icon plain" id="if-save" title="Download TypeScript" aria-label="Download TypeScript">${icon('download')}</button></div>
          <div id="if-answer" aria-live="polite"></div>
          <p class="if-clock tiny">One fresh subscription at 0 ms. ${/\b(?:cold|hot)\(/.test(c.code)?'Each dash is 1 ms. A bar means complete. A cold timeline starts on subscription. A hot timeline is already running. ':''}Copy includes imports and the test clock.</p>
          <details><summary>Try a change</summary><p>${inline(c.check)}</p>
            <details><summary>Check your prediction</summary><p>${inline(c.solution)}</p></details>
          </details>
        </section>
      </div>
      <div class="if-docs"><strong>RxJS API</strong> ${[...new Set([...n,...c.refs])].map(name=>link(api(name),esc(name))).join(' ')}</div>
    </article>`
    $('if-run').onclick = () => {
      const events = runIntention(id)
      const trace = events.map(({time,kind,value}) => `<li class="if-${kind}"><code>${kind==='next'?esc(JSON.stringify(value)):esc(kind)}</code><span>${time} ms</span></li>`)
      $('if-answer').innerHTML=`<ol aria-label="Output on the virtual clock">${trace.join('')}</ol><p>${inline(c.answer)}</p>`
      $('if-run').innerHTML=icon('reset')+'Run again'
      $('if-answer').scrollIntoView({block:'nearest'})
    }
    $('if-copy').onclick=async()=>{
      try { await navigator.clipboard.writeText(c.fullCode); notify('Complete TypeScript example copied') }
      catch {
        const box=document.createElement('textarea')
        box.readOnly=true;box.value=c.fullCode
        box.setAttribute('aria-label','Complete TypeScript example')
        modal('Copy TypeScript','<p>Use Ctrl+C or Cmd+C to copy the selected example.</p>')
        $('modal').append(box);box.focus();box.select()
      }
    }
    $('if-save').onclick=()=>downloadSource(c.fullCode, id+'-'+c.title.toLowerCase().replaceAll(' ','-'))
    window.scrollTo(0,0)
    root.querySelector('h1').focus({preventScroll:true})
  }
  root.addEventListener('click', e => {
    const b=e.target.closest('button,a')
    if(!b)return
    if (b.matches('#if-results a')){lastChoice=b.hash.split('/')[1];scroll=window.scrollY}
    const d=b.dataset
    if(d.use){useTool(d.use);return}
    if(d.dimension!==undefined){dimension=d.dimension;refresh()}
    if(d.reset!==undefined || d.sample){
      query=d.sample||'';dimension=''
      $('if-query').value=query
      refresh();$('if-query').focus()
    }
  })
  function route() {
    const [,id]=location.hash.match(/^#intentions(?:\/([VTC]\d\d))?$/i)||[]
    const open = /^#intentions(?:\/|$)/.test(location.hash)
    if (active()!==open) {
      root.hidden=!open
      $('toolShell').hidden=open
      onVisibilityChange(open)
    }
    if (!open) return
    const c=byId.get(id?.toUpperCase())
    if (c) detail(c)
    else browse()
  }
  function close(){
    history.pushState(null,'','#tools')
    route()
    window.scrollTo(0,0)
  }
  function shortcut(e) {
    if(e.key==='Escape'){
      if($('if-query')?.value) { $('if-reset').click(); e.preventDefault() }
      else if(root.querySelector('.if-detail'))location.hash='intentions'
      else close()
    }
    if(e.key==='/'&&!e.ctrlKey&&!e.metaKey&&$('if-query')&&e.target!==$('if-query')){
      e.preventDefault();$('if-query').focus()
    }
  }
  return {
    active, close, shortcut, linksFor,
    matches: text => findIntentions(intentions,text),
    open:text=>{
      if(text!==undefined){query=text;dimension='';lastChoice=''}
      location.hash='intentions'
    },
    start:()=>{window.addEventListener('hashchange',route);route()}
  }
}
