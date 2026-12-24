// Namespaced IDs keep local numeric tools named "hold" or "snapshot" available.
const frpEntries = [
  ['snapshot', 'Read on every trigger', 'Choose a position, then click twice without moving. Compare snapshot with sample.', 'withLatestFrom selection'],
  ['hold', 'Remember the latest value', 'Send a position, then connect another display. Both displays share the same remembered value.', 'startWith shareReplay late subscriber replay'],
  ['integral', 'Accumulate a rate over time', 'Start at 10 px. Keep the velocity the same and double the time. How does the change in position compare?', 'elapsed rate area velocity position time integration'],
  ['ballPosition', 'Place the ball on click', 'Move the pointer to aim. Click to place the ball. Move again and connect a second display before the next click.', 'snapshot hold mouse position click'],
  ['followSpring', 'Follow Mouse on Spring Motion', 'Release the ball. Keep the pointer still, then move or tap inside the field. Watch the distance counter as the ball returns to its starting point.', 'integral acceleration velocity position animation frame spring feedback hold damping']
].map(([name, title, why, keywords]) => ({
  id: 'frp/' + name, name, group: 'FRP Combinators', frp: true, title, why, keywords
}))

function frpHeading(t) {
  const others = frpEntries.filter(entry => entry !== t)
  $('current').innerHTML = `<div class="row eyebrow">${icon('branch')}FRP Combinators</div>
    <div class="bar titlebar frp-heading"><div class="row headname"><h1>${t.name}<em>()</em></h1>${star(t)}</div>
    <div class="settings">${others.map(entry => `<button class="light" data-select="${entry.id}">${entry.name}()</button>`).join('')}</div></div>
    <p class="desc">${t.why}</p>`
}

function frpExplanation() {
  if (selected.name === 'followSpring') return springExplanation()
  if (selected.name === 'integral') return `<div class="explain panelpad">
    <section><h3>How much changed during this interval?</h3>
    <p>Multiply velocity in pixels per second by the supplied seconds. Add that change to the previous position. A negative velocity moves the point back. A zero duration emits the same total again.</p></section>
    <section><h3>Who supplies time?</h3>
    <p>Each input carries its own <code>dt</code>. Waiting between button presses has no effect. Each subscription runs its own <code>scan</code> from 10 px. The seed produces no notification. Reset closes this subscription and starts a fresh one.</p></section>
    <section><h3>From one integral to two</h3>
    <p>In <a href="#frp/followSpring">Follow Mouse on Spring Motion</a>, acceleration changes velocity. Velocity changes position. The new position determines the next pull.</p></section>
    <p><b>HOLD remembers the latest value. INTEGRAL remembers the accumulated effect of a value over time.</b></p>
  </div>`
  return `<div class="explain panelpad">
    <section><h3>snapshot · What did the click select?</h3>
    <p><code>withLatestFrom</code> waits for a position. Each later click reads that position again, even without movement. <code>sample</code> needs a fresh report between clicks. A click before the first report selects nothing. The click source controls snapshot’s completion.</p></section>
    <section><h3>hold · What can a new display see?</h3>
    <p><code>startWith</code> gives the first display Home. <code>shareReplay</code> gives a later display the latest selection immediately. The first display stays connected until you reset or leave. Disconnecting the last display clears this live session. Successful completion would retain the last value.</p></section>
    <section><h3>Try the ball</h3><p>Choose A, click, then choose B. Connect display 2. It receives A because the pointer has moved but no click has selected B yet. A click on the field reports its location if needed before selecting it. The Click button sends just the trigger.</p></section>
    <p>Explore <a href="#intentions/C12">Snapshotting</a>, <a href="#intentions/T09">Sampling</a> and <a href="#intentions/C15">Multicasting</a>. The TypeScript download includes all three combinators and a reproducible ball example.</p>
  </div>`
}

function frpView() {
  stop()
  if (selected.name === 'integral') return integralView()
  if (selected.name === 'followSpring') return springView()
  const { Subject, Subscription, fromEvent, sample } = rxjs
  const { snapshot, hold, ballPosition } = frpTools
  const isSnapshot = selected.name === 'snapshot'
  const isHold = selected.name === 'hold'
  const points = { Home: {x:50,y:50}, A: {x:20,y:30}, B: {x:78,y:25}, C: {x:64,y:76} }
  const same = (a,b) => a?.x === b.x && a?.y === b.y
  const label = p => Object.keys(points).find(k => same(points[k], p)) || `(${p.x}, ${p.y})`
  const place = (el,p) => {
    el.style.left = p.x + '%'
    el.style.top = p.y + '%'
    el.hidden = false
  }
  const expression = isSnapshot ? 'click$.pipe(snapshot(position$))' :
    isHold ? 'positions$.pipe(hold(home))' : 'click$.pipe(snapshot(position$), hold(home))'
  const guidance = isSnapshot ? 'Try A → Click → Click. A dash means no emission on that click.' :
    isHold ? 'Send A, connect display 2, then send B. Count the deliveries to each display.' :
    'Try A → Click → B → Connect display 2. Which position did the new display receive?'
  $('bench').innerHTML = `<section class="panel frp-panel">
    <div class="panelpad">
      <div class="bar"><code class="frp-pipe">${expression}</code>${action('frpReset','reset','Reset','plain')}</div>
      <div class="frp-field" id="frpField" aria-label="Position field. Use the controls below or click the field.">
        ${Object.entries(points).map(([name,p])=>`<span class="frp-mark" style="left:${p.x}%;top:${p.y}%">${name}</span>`).join('')}
        <span class="frp-pointer" id="frpPointer" hidden></span>
        <span class="frp-ball" id="frpBall" aria-hidden="true" hidden></span>
      </div>
      <div class="bar frp-controls">
        <div class="settings"><span>${isHold?'Send':'Move to'}</span>
        ${['A','B','C'].map(name=>`<button class="light" id="frp${name}" aria-label="${isHold?'Send':'Move to'} ${name}">${name}</button>`).join('')}
        ${isHold?'':action('frpClick','','Click','solid')}</div>
        ${isSnapshot?'':action('frpJoin','','Connect display 2','soft','aria-pressed="false"')}
      </div>
      <p class="hint">${guidance}</p>
    </div>
    <div class="frp-stats">
      <div><span>${isHold?'Last event':'Pointer'}</span><strong id="frpAt">—</strong></div>
      <div><span>${isSnapshot?'snapshot':'Display 1'}</span><strong id="frpFirst">—</strong></div>
      <div><span>${isSnapshot?'sample':'Display 2'}</span><strong id="frpOther">${isSnapshot?'—':'Off'}</strong></div>
    </div>
    <div class="frp-foot"><span id="frpStatus" role="status"></span><span id="frpCount"></span></div>
  </section>`

  const group = connection = new Subscription()
  const position$ = new Subject()
  const click$ = new Subject()
  const output$ = isHold ? position$.pipe(hold(points.Home)) :
    isSnapshot ? click$.pipe(snapshot(position$)) : ballPosition(position$, click$, points.Home)
  let latest, chosen, other, second, count = 0, reads = 0, clicks = 0
  const status = text => { $('frpStatus').textContent = text }
  const totals = () => {
    $('frpCount').textContent = isSnapshot ? `snapshot × ${count}   ·   sample × ${reads}` :
      `Display 1 × ${count}   ·   Display 2 × ${reads}`
  }
  const on = (id, event, fn) => group.add(fromEvent($(id),event).subscribe(fn))
  group.add(output$.subscribe(p => {
    count++
    chosen = label(p)
    $('frpFirst').textContent = chosen
    const ball = $('frpBall')
    ball.textContent = Object.hasOwn(points,chosen) ? chosen : ''
    ball.classList.toggle('frp-home',chosen === 'Home')
    place(ball,p)
    totals()
  }))
  if (isSnapshot) {
    group.add(position$.pipe(sample(click$)).subscribe(p => {
      other = label(p)
      reads++
      $('frpOther').textContent = other
    }))
  } else {
    on('frpJoin','click', () => {
      if (second) {
        second.unsubscribe()
        second = undefined
        $('frpOther').textContent = 'Off'
        status('Display 2 disconnected. Display 1 is still listening.')
      } else {
        second = output$.subscribe(p => {
          $('frpOther').textContent = label(p)
          reads++
          totals()
        })
        group.add(second)
        status(`Display 2 received ${chosen} immediately. No new input was needed.`)
      }
      $('frpJoin').textContent = second ? 'Disconnect display 2' : 'Connect display 2'
      $('frpJoin').setAttribute('aria-pressed',String(!!second))
    })
  }

  const report = p => {
    latest = p
    $('frpAt').textContent = label(p)
    if (!isHold) {
      place($('frpPointer'),p)
      $('frpPointer').classList.toggle('frp-home',same(p,points.Home))
    }
    position$.next(p)
    if (isHold) status(`Sent ${chosen} to ${second?'both displays':'display 1'}.`)
  }
  const trigger = () => {
    other = undefined
    if (isSnapshot) $('frpOther').textContent = '—'
    click$.next()
    clicks++
    totals()
    if (!latest) status(`Click ${clicks} · Waiting for a first position.`)
    else if (isSnapshot) status(`Click ${clicks} · snapshot emitted ${chosen}. ${other ? 'sample also emitted ' + other + '.' : 'sample had no new report.'}`)
    else status(`Click ${clicks} · The ball was placed at ${chosen}.`)
  }
  const point = e => {
    const rect = $('frpField').getBoundingClientRect()
    const percent = n => Math.min(100,Math.max(0,Math.round(n*100)))
    const x = percent((e.clientX-rect.left)/rect.width)
    const y = percent((e.clientY-rect.top)/rect.height)
    return Object.values(points).find(p => Math.hypot((x-p.x)*rect.width/100,(y-p.y)*rect.height/100)<16) || {x,y}
  }
  if (!isHold) {
    on('frpField','pointermove',e => {
      const p = point(e)
      if (!same(latest,p)) report(p)
    })
    on('frpClick','click',trigger)
  }
  on('frpField','click',e => {
    const p = point(e)
    if (isHold || !same(latest,p)) report(p)
    if (!isHold) trigger()
  })
  for (const name of ['A','B','C']) on('frp'+name,'click',() => report(points[name]))
  on('frpReset','click',() => { frpView(); $('frpReset').focus({preventScroll:true}) })
  totals()
  status(isSnapshot ? 'Waiting for a click.' : 'Display 1 received Home.')
}

function integralView() {
  const { Subject, Subscription, fromEvent, zip } = rxjs
  const group = connection = new Subscription()
  const on = (id, event, fn) => group.add(fromEvent($(id), event).subscribe(fn))
  $('bench').innerHTML = `<section class="panel frp-panel frp-integral">
    <div class="panelpad">
      <div class="bar"><code class="frp-pipe">velocity$.pipe(integral(10))</code>${action('frpReset','reset','Reset','plain')}</div>
      <div class="frp-rates">
        <label>Velocity <output id="velocityOut" for="velocity"></output>
          <input type="range" id="velocity" min="-8" max="8" step="1" value="4"></label>
        <label>Interval <output id="secondsOut" for="seconds"></output>
          <input type="range" id="seconds" min="0" max="2" step="0.25" value="0.5"></label>
      </div>
      <div class="bar">
        <span class="mono" id="frpPreview"></span>
        <div class="settings">${action('frpExample','','Run example','light')}${action('frpAdd','plus','Add interval','solid')}</div>
      </div>
      <p class="hint">Run the three intervals from CF-21, or choose your own. Only the supplied seconds count.</p>
    </div>
    <div class="frp-stats">
      <div><span>Elapsed</span><strong id="frpElapsed"></strong></div>
      <div><span>Position</span><strong id="frpPosition"></strong></div>
      <div><span>Emissions</span><strong id="frpEmissions"></strong></div>
    </div>
    <table aria-label="Last five intervals" class="frp-history">
      <thead><tr><th>Step</th><th>Velocity<br>px/s</th><th>Time<br>s</th><th>Change<br>px</th><th>Position<br>px</th></tr></thead>
      <tbody id="frpRows"></tbody>
    </table>
    <div class="frp-foot" id="frpResult" role="status"></div>
  </section>`

  const input$ = new Subject()
  const read = () => ({ value: +$('velocity').value, dt: +$('seconds').value })
  let observer, x, elapsed, count
  function preview() {
    const { value, dt } = read()
    $('velocityOut').value = value + ' px/s'
    $('secondsOut').value = dt + ' s'
    $('frpPreview').textContent = `Next · ${x} + (${value} × ${dt}) = ${x + value * dt} px`
  }
  function update() {
    $('frpElapsed').textContent = elapsed + ' s'
    $('frpPosition').textContent = x + ' px'
    $('frpEmissions').textContent = count
    $('frpResult').textContent = count ? `Step ${count} · Position ${x} px after ${elapsed} s.` :
      '10 px is the starting position. No interval has arrived yet.'
    preview()
  }
  function send(value, dt) {
    input$.next({ value, dt })
  }
  function reset() {
    observer?.unsubscribe()
    x = 10
    count = elapsed = 0
    $('frpRows').replaceChildren()
    // Pair every input with the single result it produces for the history table.
    observer = zip(input$, input$.pipe(frpTools.integral(x))).subscribe(([interval, next]) => {
      const change = next - x
      elapsed += interval.dt
      x = next
      const rows = $('frpRows')
      const row = rows.insertRow()
      for (const n of [++count, interval.value, interval.dt, change, x]) row.insertCell().textContent = n
      if (rows.rows.length > 5) rows.deleteRow(0)
      update()
    })
    group.add(observer)
    update()
  }
  on('velocity', 'input', preview)
  on('seconds', 'input', preview)
  on('frpAdd', 'click', () => {
    const { value, dt } = read()
    send(value, dt)
  })
  on('frpExample', 'click', () => {
    reset()
    send(4, 0.5)
    send(4, 1)
    send(-2, 0.5)
  })
  on('frpReset', 'click', () => {
    $('velocity').value = 4
    $('seconds').value = 0.5
    reset()
  })
  reset()
}
