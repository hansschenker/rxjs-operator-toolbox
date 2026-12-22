export function createToolbox(rx) {
  const ops = {}
  const add = (group, id, title, why, arg, build, expression, extra = []) => {
    ops[id] = {group, id, title, why, arg, build, expression, extra}
  }
  const count = {name:'count', label:'Count', min:1, max:12, value:3}
  const ms = {name:'durationMs', label:'Duration (ms)', min:1, max:2000, value:250}
  const choice = (label, list) => ({label, list, value:Object.keys(list)[0]})
  const predicates = {
    even:['Even', n=>n%2===0, 'n => n % 2 === 0'],
    odd:['Odd', n=>n%2!==0, 'n => n % 2 !== 0'],
    positive:['Positive', n=>n>0, 'n => n > 0'],
    small:['Below 5', n=>n<5, 'n => n < 5'],
    large:['At least 5', n=>n>=5, 'n => n >= 5']
  }
  const transforms = {
    double:['Double', n=>n*2,'n => n * 2'], increment:['Add one',n=>n+1,'n => n + 1'],
    absolute:['Absolute',Math.abs,'n => Math.abs(n)'],negate:['Negate',n=>-n,'n => -n']
  }
  const reducers = {
    sum:['Sum',(a,b)=>a+b,'(a, n) => a + n, 0'],
    count:['Count',a=>a+1,'a => a + 1, 0']
  }
  add('Select values','filter','Keep matching values','Test every value. A rejected value leaves the source connected.',choice('Test',predicates),p=>rx.filter(predicates[p][1]),p=>predicates[p][2])
  for(const [id,title,why,k] of [
    ['take','Take the first N','Close upstream as soon as the requested number of values has arrived. An earlier source completion still passes through.',3],
    ['skip','Skip the first N','Discard the first N arrivals and pass all later values until the source ends.',2],
    ['takeLast','Keep the last N','Remember at most N values. Release the batch as separate values only when the source completes.',2],
    ['skipLast','Leave off the last N','Hold N values in reserve. Each new arrival releases the oldest. Discard the reserve on completion.',2]
  ]) add('Select values',id,title,why,{...count,value:k},p=>rx[id](p))
  for(const [id,title,why] of [
    ['takeWhile','Stop at the first failed test','Forward values while the condition holds. The first failure closes the connection and is excluded.'],
    ['skipWhile','Wait for the first failed test','Ignore the initial run of matching values. Forward the first failure and everything after it.']
  ]) add('Select values',id,title,why,{...choice('Test',predicates),value:'small'},p=>rx[id](predicates[p][1]),p=>predicates[p][2])
  add('Select values','distinctUntilChanged','Skip adjacent duplicates','Compare each number with the last number sent downstream. An intervening different value allows a repeat.',null,()=>rx.distinctUntilChanged())
  add('Select values','distinct','Keep each value once','Remember every different number for this subscription. A long, unbounded source can grow this set indefinitely.',null,()=>rx.distinct())
  add('Transform & remember','map','Transform every value','Apply the chosen function once per arrival. Keep the timing and number of emissions.',choice('Function',transforms),p=>rx.map(transforms[p][1]),p=>transforms[p][2])
  add('Transform & remember','scan','Maintain a running result','Start at zero. Update and emit the result on each arrival. Each subscription owns its own total.',choice('Operation',reducers),p=>rx.scan(reducers[p][1],0),p=>reducers[p][2])
  add('Transform & remember','reduce','Calculate a final result','Update the total on every arrival and emit it only on successful completion. An empty source returns the seed, zero.',choice('Operation',reducers),p=>rx.reduce(reducers[p][1],0),p=>reducers[p][2])
  add('Transform & remember','defaultIfEmpty','Supply a fallback value','Emit the fallback on completion only if no value arrived. Otherwise pass the original values.',{name:'fallback',label:'Fallback',min:-99,max:99,value:0},p=>rx.defaultIfEmpty(p))
  for (const [id,title,why] of [
    ['debounceTime','Wait for silence','Restart the silence timer on each arrival. Completion releases a pending value immediately.'],
    ['throttleTime','Let the first value through','Pass a value immediately, then ignore arrivals until its timer expires. This uses the default leading-only policy.'],
    ['auditTime','Keep the latest in a window','The first value opens a timed window. Release the latest value when the window closes. A pending window can outlive the source.'],
    ['sampleTime','Sample at regular intervals','At each tick from subscription, emit the newest arrival since the previous tick, if any. Completion discards a pending sample.'],
    ['delay','Deliver each value later','Schedule each arrival for later delivery. Wait for pending deliveries after a successful completion.'],
    ['takeUntil','Stop on a timer signal','Here the control source is a timer. Its first value completes the output and disconnects the source.']
  ]) add('Control time',id,title,why,{...ms,value:id==='takeUntil'?450:250},(p,s)=>id==='takeUntil'?rx.takeUntil(rx.timer(p,s)):rx[id](p,s),id==='takeUntil'?p=>`timer(${p})`:null,id==='takeUntil'?['timer']:[])
  for(const [id,title,why] of [
    ['mergeMap','Allow overlap','Start every branch immediately. All active branches can deliver results.'],
    ['concatMap','Queue competing work','Run one branch at a time. Queue arriving values and drain the queue after source completion.'],
    ['switchMap','Keep only the latest','Cancel the previous branch on each arrival. On source completion, wait for the last active branch.'],
    ['exhaustMap','Ignore while busy','Ignore new arrivals until the current branch finishes. On source completion, wait for any active branch.']
  ]) add('Manage competing work',id,title,why+' Each branch here returns its input once after the selected delay.',{...ms,label:'Branch delay (ms)'},(p,s)=>rx[id](n=>rx.timer(p,s).pipe(rx.map(()=>n))),p=>`n => timer(${p}).pipe(map(() => n))`,['timer','map'])
  const step = id=>[id,ops[id].arg?.value??null]
  const make = (id,title,why,steps,group='Custom tools')=>({id,title,why,steps,group})
  const presets = [
    make('takeEvenNumbers','Take the first N even numbers','Keep even numbers, then close the connection after the requested count.',[step('filter'),step('take')]),
    make('runningEvenSum','Track a running sum of evens','Keep even numbers and add each one to the running total.',[step('filter'),step('scan')]),
    make('sumFirstNumbers','Sum the first N values','Take a fixed number of values and emit their sum once.',[step('take'),step('reduce')]),
    ...Object.values(ops).map(o=>make(o.id,o.title,o.why,[step(o.id)],o.group))
  ]
  const defaultInput = id => ['distinct','distinctUntilChanged','debounceTime','auditTime','sampleTime','throttleTime'].includes(id) ? [1,1,2,2,3,1,1,4] : [1,2,3,4,5,6,7,8]
  const validSteps = steps=>Array.isArray(steps)&&steps.length>=1&&steps.length<=6&&steps.every(pair=>{
    if(!Array.isArray(pair)||pair.length!==2||!Object.hasOwn(ops,pair[0]))return false
    const a=ops[pair[0]].arg, p=pair[1]
    return !a?p===null:a.list?Object.hasOwn(a.list,p):Number.isInteger(p)&&p>=a.min&&p<=a.max
  })
  const validName = name=>typeof name==='string'&&/^[a-z][a-zA-Z0-9]{1,39}$/.test(name)&&
    !('await break case catch class const continue debugger default delete do else enum export extends false finally for function if implements import in instanceof interface let new null package private protected public return static super switch this throw true try typeof var void while with yield eval arguments undefined timer pipe source constructor async using require exports module'.split(' ').includes(name))&&!Object.hasOwn(ops,name)
  const run = (steps,input,period)=>{
    if(!validSteps(steps)||!Array.isArray(input)||!input.length||input.length>12||!input.every(n=>Number.isInteger(n)&&Math.abs(n)<=99)||!Number.isInteger(period)||period<10||period>2000)throw Error('Invalid example')
    const clock = new rx.VirtualTimeScheduler()
    const rows=['Source',...steps.map(([id])=>id)].map(name=>({name,events:[]}))
    const observe = i=>rx.tap({
      next:value=>rows[i].events.push({time:clock.frame,value}),
      complete:()=>rows[i].end={time:clock.frame,kind:'complete'},
      unsubscribe:()=>rows[i].end={time:clock.frame,kind:'cancel'}
    })
    const source = new rx.Observable(sink=>{
      input.forEach((n,i)=>sink.add(clock.schedule(()=>sink.next(n),(i+1)*period)))
      sink.add(clock.schedule(()=>sink.complete(),(input.length+1)*period))
    })
    const stages=steps.flatMap(([id,p],i)=>[ops[id].build(p,clock),observe(i+1)])
    const subscription=source.pipe(observe(0),...stages).subscribe()
    clock.flush()
    if(!subscription.closed)throw Error('Expected a finite output')
    return rows
  }
  const codeFor = (name,steps)=>{
    const imports=new Set(['pipe'])
    const args=[]
    const lines=steps.map(([id,p])=>{
      const op=ops[id]
      imports.add(id)
      op.extra.forEach(x=>imports.add(x))
      let param=p??''
      if(op.arg&&!op.arg.list){
        const base=op.arg.name
        let n=base,k=2
        while(args.some(a=>a[0]===n))n=base+(k++)
        args.push([n,p])
        param=n
      }
      return `    ${id}(${op.expression?op.expression(param):param})`
    })
    const params=args.map(([key,p])=>`${key} = ${p}`).join(', ')
    return `import { ${[...imports].join(', ')}, type MonoTypeOperatorFunction } from 'rxjs'\n\nexport const ${name} = (${params}): MonoTypeOperatorFunction<number> =>\n  pipe(\n${lines.join(',\n')}\n  )\n\n// const result$ = source$.pipe(${name}(${args.map(a=>a[1]).join(', ')}))\n`
  }
  return {ops,presets,run,codeFor,validName,validSteps,step,defaultInput}
}
