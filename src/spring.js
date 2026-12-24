function springExplanation() {
  return `<div class="explain panelpad">
    <section><h3>Why does the ball pass the target?</h3>
    <p>In ${link('https://www.youtube.com/watch?v=_BICQhz6tkM&t=550s', 'Patai’s undamped example')}, the pull is proportional to the gap. At the first crossing the pull is zero, yet the ball is moving fastest. Compare Critical after pulling back. Damping now removes energy from the motion.</p></section>
    <section><h3>One clock, two integrations</h3>
    <p>The frame clock keeps running when the pointer stops. <code>withLatestFrom</code> samples the target and settings while retaining the elapsed seconds. Inside <code>scan</code>, two calls to <code>integralStep</code> per axis update velocity and then position. That position determines the next pull. The browser clock caps long gaps at 50 ms. Each frame is divided into steps of at most 1/480 s.</p></section>
    <section><h3>Position and distance</h3>
    <p>The plot shows horizontal position relative to the center. The view zooms out to fit the orbit. Distance counts movement in every direction. The odometer sends the speed at each frame’s end and the frame duration to <a href="#frp/integral">integral()</a>. This approximates the length of the path in pixels.</p></section>
    <section><h3>Who remembers the motion?</h3>
    <p><code>hold</code> shares the current frame with the field, graph and odometer. Pause disconnects the frame clock and keeps the state. Pull back starts from rest with your settings. Leaving the tool closes the session.</p></section>
  </div>`
}

function springView() {
  const { BehaviorSubject, Subject, Subscription, fromEvent, merge, EMPTY, switchMap, map } = rxjs
  const owned = connection = new Subscription()
  const on = (el, event, fn) => owned.add(fromEvent(el, event).subscribe(fn))
  $('bench').innerHTML = `<section class="panel spring-panel">
    <div class="spring-lab">
      <div class="spring-motion">
        <div class="bar spring-heading"><span><b>Follow Mouse on Spring Motion</b></span><span id="runState" role="status"></span></div>
        <canvas id="field" tabindex="0" aria-label="Move the spring target with the pointer, touch or arrow keys. Dots show the recent path."></canvas>
        <div class="spring-metrics">
          <div>Acceleration<output id="accel" aria-live="off"></output><small>px/s² · x</small></div>
          <div>Velocity<output id="speed" aria-live="off"></output><small>px/s · x</small></div>
          <div>Position<output id="position" aria-live="off"></output><small>px · x</small></div>
          <div>Distance<output id="distance" aria-live="off"></output><small>px · total</small></div>
        </div>
      </div>
      <div class="spring-controls">
        <div class="settings" role="group" aria-label="Spring response">
          <button data-d="0">Patai</button><button data-d="0.2">Bouncy</button><button data-d="1">Critical</button>
        </div>
        <label>Strength <output id="strengthOut" for="strength"></output>
          <input id="strength" type="range" min="1" max="100" step="1" value="16"></label>
        <label>Damping ratio <output id="ratioOut" for="ratio"></output>
          <input id="ratio" type="range" min="0" max="1.2" step="0.01" value="0"></label>
        <p class="hint" id="policy"></p>
        <div class="spring-buttons">
          ${action('play', '', 'Release ball', 'solid')}
          ${action('restart', '', 'Pull back', 'light')}
          ${action('step', '', 'Step 1/60 s', 'plain')}
        </div>
      </div>
    </div>
    <div class="spring-chart">
      <div class="bar"><h3>Horizontal position (px)</h3><div class="row"><span>Ball</span><span>Target</span></div></div>
      <canvas id="graph" role="img" aria-label="Ball and target positions in pixels over six seconds of simulated time"></canvas>
    </div>
  </section>`

  const target$ = new BehaviorSubject({ x: 0, y: 0 })
  const tuning$ = new BehaviorSubject({ k: 16, damping: 0 })
  const play$ = new BehaviorSubject(false), steps$ = new Subject()
  // Step works while paused. Pausing only disconnects the browser clock.
  const clock$ = merge(play$.pipe(switchMap(run => run ? frpTools.frameSeconds() : EMPTY)), steps$)
  const field = $('field'), graph = $('graph')
  let w, h, gw, gh, current, history = [], trail = [], session = null, elapsed = 0, zoom = 1
  const resize = (el) => {
    const box = el.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1)
    el.width = Math.round(box.width * dpr)
    el.height = Math.round(box.height * dpr)
    el.getContext('2d').setTransform(dpr, 0, 0, dpr, 0, 0)
    return [box.width, box.height]
  }

  function measure() {
    if (owned.closed || !field.isConnected || !graph.isConnected) return
    ;[w, h] = resize(field)
    ;[gw, gh] = resize(graph)
    if (current) { render(current); plot() }
  }
  const circle = (c, x, y, r, fill, stroke, lw = 1) => {
    c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2)
    if (fill) { c.fillStyle = fill; c.fill() }
    if (stroke) { c.lineWidth = lw; c.strokeStyle = stroke; c.stroke() }
  }
  const line = (c, from, to, stroke, lw = 1) => {
    c.strokeStyle = stroke; c.lineWidth = lw; c.beginPath()
    c.moveTo(...from); c.lineTo(...to); c.stroke()
  }
  const number = x => (Math.abs(x) < .05 ? 0 : x).toFixed(1).replace('-', '−')

  function render(s) {
    current = s
    const c = field.getContext('2d'), target = target$.value, { k, damping } = tuning$.value
    const dx = s.x - target.x, dy = s.y - target.y
    // Fit the orbit predicted for the current target, without constraining the model.
    const ax = Math.abs(target.x) + Math.hypot(dx, s.vx / Math.sqrt(k))
    const ay = Math.abs(target.y) + Math.hypot(dy, s.vy / Math.sqrt(k))
    const fit = Math.min(1, (w / 2 - 29) / Math.max(ax, 1), (h / 2 - 29) / Math.max(ay, 1))
    zoom = Math.min(fit, zoom + .012)
    const xx = x => w / 2 + x * zoom, yy = y => h / 2 + y * zoom
    const x = xx(s.x), y = yy(s.y), a = xx(target.x), b = yy(target.y)
    c.clearRect(0, 0, w, h)
    const grid = Math.max(15, 34 * zoom)
    for (let i = w / 2 % grid; i < w; i += grid) for (let j = h / 2 % grid; j < h; j += grid) circle(c, i, j, 1, '#b6dcdf29')
    line(c, [w / 2, 0], [w / 2, h], '#97c4ca22')
    line(c, [0, h / 2], [w, h / 2], '#97c4ca22')
    for (const p of trail) {
      const alpha = Math.max(0, 1 - (elapsed - p.time) / .85)
      circle(c, xx(p.x), yy(p.y), 1 + alpha * 2, 'rgba(255,150,191,' + (.62 * alpha) + ')')
    }
    const dist = Math.hypot(x - a, y - b)
    c.save()
    c.translate(a, b)
    c.rotate(Math.atan2(y - b, x - a))
    const lead = Math.min(20, dist * .20)
    const coils = Math.max(8, Math.min(15, Math.round(w / 52)))
    c.lineJoin = 'round'
    c.lineCap = 'round'
    c.lineWidth = 2
    c.strokeStyle = '#abcbce'
    c.beginPath()
    c.moveTo(0, 0)
    c.lineTo(lead, 0)
    for (let i = 0; i < coils * 2; i++) {
      c.lineTo(lead + (dist - 2 * lead) * (i + .5) / (coils * 2), (i % 2 ? 1 : -1) * Math.min(8, dist * .1))
    }
    c.lineTo(dist - lead, 0)
    c.lineTo(dist, 0); c.stroke(); c.restore()
    const glow = c.createRadialGradient(x - 5, y - 7, 1, x, y, 18)
    glow.addColorStop(0, '#fff6dd'); glow.addColorStop(.36, '#ff9bbb'); glow.addColorStop(.84, '#ef4389'); glow.addColorStop(1, '#b50956')
    c.save(); c.shadowColor = '#0a1725aa'; c.shadowOffsetY = 4; c.shadowBlur = 12
    circle(c, x, y, 16, glow); c.restore()
    circle(c, a, b, 21, '#48d8c410', '#68e5c8', 1.8)
    for (let i = 0; i < 4; i++) {
      const u = Math.cos(i * Math.PI / 2), v = Math.sin(i * Math.PI / 2)
      line(c, [a + 16 * u, b + 16 * v], [a + 27 * u, b + 27 * v], '#68e5c8', 1.8)
    }
    circle(c, a, b, 3.6, '#68e5c8', '#112d3a', 1.5)
    c.fillStyle = '#b9d2d5'; c.font = '12px ui-monospace,monospace'
    c.fillText(elapsed.toFixed(2) + ' s', 20, h - 11)
    if (zoom < .99) { c.textAlign = 'right'; c.fillText('View ' + Math.round(zoom * 100) + '%', w - 20, h - 11); c.textAlign = 'left' }
    $('accel').value = number(-k * dx - damping * s.vx)
    $('speed').value = number(s.vx)
    $('position').value = number(s.x)
  }

  function record(s) {
    const p = { time: elapsed, x: s.x, y: s.y, target: target$.value.x }
    history.push(p)
    while (history.length > 1 && history[1].time < elapsed - 6) history.shift()
    if (!trail.length || elapsed - trail.at(-1).time >= .025) trail.push(p)
    while (trail.length && trail[0].time < elapsed - .85) trail.shift()
    plot()
  }

  function plot() {
    if (!history.length) return
    const c = graph.getContext('2d'), left = 52, right = gw - 22, top = 13, base = gh - 26
    if (right <= left) return
    const start = Math.max(0, elapsed - 6)
    const range = Math.ceil(history.reduce((max, p) => Math.max(max, Math.abs(p.x), Math.abs(p.target)), 50) / 50) * 50
    const xx = t => left + (right - left) * (t - start) / 6, yy = x => (top + base) / 2 - (base - top) * x / (2 * range)
    c.clearRect(0, 0, gw, gh); c.font = '12px -apple-system,Segoe UI,sans-serif'; c.fillStyle = '#51656c'; c.textAlign = 'right'
    for (const v of [-range, 0, range]) {
      line(c, [left, yy(v)], [right, yy(v)], v ? '#e3ebeb' : '#cedad9')
      c.fillText(v + '', left - 8, yy(v) + 4)
    }
    c.textAlign = 'center'
    for (let i = Math.ceil(start); i <= start + 6; i++) {
      if (gw < 430 && i % 2) continue
      line(c, [xx(i), top], [xx(i), base], '#dde8e8')
      c.fillText(i + ' s', xx(i), gh - 6)
    }
    c.save(); c.beginPath(); c.rect(left - 3, top - 5, right - left + 7, base - top + 10); c.clip()
    for (const key of ['target', 'x']) {
      const pointer = key === 'target', ink = pointer ? '#006c61' : '#bd145a'
      c.strokeStyle = ink; c.lineWidth = pointer ? 1.7 : 2.3; c.lineJoin = 'round'; c.setLineDash(pointer ? [5, 4] : [])
      c.beginPath()
      history.forEach((p, i) => {
        if (!i) c.moveTo(xx(p.time), yy(p[key]))
        else {
          if (pointer) c.lineTo(xx(p.time), yy(history[i - 1][key]))
          c.lineTo(xx(p.time), yy(p[key]))
        }
      })
      c.stroke()
      const last = history.at(-1)
      circle(c, xx(last.time), yy(last[key]), 3.2, ink)
    }
    c.restore()
  }

  function setPlaying(run) {
    play$.next(run)
    $('play').textContent = run ? 'Pause' : elapsed ? 'Resume' : 'Release ball'
    $('step').disabled = run
    $('runState').textContent = run ? 'Running' : elapsed ? 'Paused' : 'Ready'
  }

  function launch() {
    if (session) session.unsubscribe()
    elapsed = 0; zoom = 1; history = []; trail = []
    setPlaying(false)
    target$.next({ x: 0, y: 0 })
    const initial = { x: -w * .295, y: 0, vx: 0, vy: 0 }
    const ball$ = frpTools.followSpring(target$, tuning$, initial, clock$)
    session = new Subscription()
    owned.add(session)
    session.add(ball$.subscribe(frame => {
      elapsed += frame.dt
      render(frame)
    }))
    session.add(ball$.subscribe(record))
    session.add(frpTools.distanceTravelled(ball$).subscribe(px => {
      $('distance').value = number(px)
    }))
  }

  function configure() {
    const k = Number($('strength').value), ratio = Number($('ratio').value)
    tuning$.next({ k, damping: 2 * ratio * Math.sqrt(k) })
    $('strengthOut').value = k + ' s⁻²'
    $('ratioOut').value = ratio.toFixed(2)
    $('bench').querySelectorAll('[data-d]').forEach(el => el.setAttribute('aria-pressed', String(+el.dataset.d === ratio)))
    $('policy').textContent = ratio === 0 ? 'Patai’s model. With a fixed target, the ball keeps oscillating. One cycle takes about ' + (2 * Math.PI / Math.sqrt(k)).toFixed(2) + ' seconds.' :
      ratio < 1 ? 'The ball overshoots. Each swing is smaller as damping removes energy.' :
        ratio === 1 ? 'Critical damping. Released from rest, the ball returns as quickly as possible without overshooting.' :
          'Overdamping. The ball approaches the target more slowly from rest.'
    if (current) render(current)
  }
  measure(); configure(); launch()
  const watch = new ResizeObserver(measure); watch.observe(field); watch.observe(graph)
  owned.add(() => watch.disconnect())
  on($('play'), 'click', () => setPlaying(!play$.value))
  on($('restart'), 'click', launch)
  on($('step'), 'click', () => { steps$.next(1 / 60); setPlaying(false) })
  on($('strength'), 'input', configure)
  on($('ratio'), 'input', configure)
  $('bench').querySelectorAll('[data-d]').forEach(el => on(el, 'click', () => { $('ratio').value = el.dataset.d; configure() }))

  function aim(x, y) {
    target$.next({ x: Math.min(w / 2 - 25, Math.max(-w / 2 + 25, x)), y: Math.min(h / 2 - 25, Math.max(-h / 2 + 25, y)) })
    if (!play$.value) render(current)
  }
  owned.add(merge(fromEvent(field, 'pointermove'), fromEvent(field, 'pointerdown')).pipe(
    map(e => {
      const rect = field.getBoundingClientRect()
      return { x: e.clientX - rect.left - w / 2, y: e.clientY - rect.top - h / 2 }
    })
  ).subscribe(p => aim(p.x, p.y)))
  on(field, 'keydown', e => {
    if (e.altKey || e.ctrlKey || e.metaKey) return
    const delta = { ArrowLeft: [-20, 0], ArrowRight: [20, 0], ArrowUp: [0, -20], ArrowDown: [0, 20] }[e.key]
    if (delta) { e.preventDefault(); aim(target$.value.x + delta[0], target$.value.y + delta[1]) }
  })
  on(document, 'visibilitychange', () => { if (document.hidden) setPlaying(false) })
}
