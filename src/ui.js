
 const $=id=>document.getElementById(id)
 const {ops,presets,run,step,defaultInput,validName,validSteps,codeFor}=createToolbox(rxjs)
 const icons={
  compass:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M16.5 7.5l-3 6-6 3 3-6z',
  wrench:'M15 6 18 9 22 5C23 12 18 14 14 13L6 21A2.1 2.1 0 0 1 3 18L11 10C10 5 13 2 19 2Z',
  info:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M12 11v6 M12 7v.2',
  plus:'M5 12h14 M12 5v14',search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6',
  star:'m12 2 3.1 6.4 7.1 1-5.1 5 1.2 7.1-6.3-3.3-6.3 3.3 1.2-7.1-5.1-5 7.1-1z',
  stack:'m12 3 10 5-10 5L2 8z M2 12l10 5 10-5 M2 16l10 5 10-5',
  film:'M4 3h16v18H4z M8 3v18 M16 3v18 M4 9h4 M4 15h4 M16 9h4 M16 15h4 M8 12h8',
  edit:'m15 5 4 4 M4 16 17 3q1-1 2 0l2 2q1 1 0 2L8 20l-5 1z',
  bin:'M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7M14 10v7',
  list:'M9 6h12M9 12h12M9 18h12M4 6h.1M4 12h.1M4 18h.1',
  filter:'M2 4h20l-8 9v6l-4 2v-8z',
  sliders:'M3 7h8 M15 7h6 M3 17h3 M10 17h11 M11 4h4v6h-4z M6 14h4v6H6z',
  clock:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M12 6v6l4 2',
  branch:'M5 4v10q0 6 7 6h8M5 4q0 6 7 6h8 M17 7l3 3-3 3 M17 17l3 3-3 3',
  play:'M6 3 21 12 6 21z',stop:'M5 5h14v14H5z',close:'M5 5l14 14M19 5 5 19',
  reset:'M3 4v6h6M3 10a9 9 0 1 1 2 9',swap:'M3 8h17l-4-4M21 16H4l4 4',
  check:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M7 12l3 3 7-7',
  download:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
  copy:'M9 9h12v12H9z M5 16H3V3h13v2',
  move:'M4 12h16m-4-4 4 4-4 4M8 8l-4 4 4 4',
  up:'M5 15l7-7 7 7',down:'M5 9l7 7 7-7',code:'M7 7l-5 5 5 5 M17 7l5 5-5 5M14 4l-4 16'
 }
 const icon=k=>`<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${icons[k]}"/></svg>`
 const esc=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
 document.querySelectorAll('[data-i]').forEach(i=>i.outerHTML=icon(i.dataset.i))
 const motions=[
  ['slide','Slide across the track','Turn elapsed time into a horizontal position in pixels.'],
  ['fade','Fade into view','Turn progress into opacity, from invisible to fully visible.'],
  ['rotate','Rotate one turn','Convert progress into degrees of rotation.'],
  ['scale','Grow to full size','Interpolate the scale from one quarter to full size.'],
  ['sequence','Move one at a time','Wait for each ball to finish before the next one starts.'],
  ['group','Move all together','Connect all five animations at once and wait for every one to finish.'],
  ['stagger','Offset each start','Start a ball every quarter of a duration. The motions overlap.']
 ].map(([id,title,why],i)=>({id,title,why,native:i>=4,group:i>=4?'Web Animations API':'Frame values',motion:true}))
 const page='https://github.com/hansschenker/'
 const repo=page+'rxjs-operator-toolbox'
 const link=(url,label)=>`<a href="${url}" rel="noopener noreferrer" target="_blank">${label}</a>`
 const reserved=id=>[...presets,...motions].some(t=>t.id===id)
 const storageKey='rxjs-toolbox.v1'
 let mine=[],stars=new Set(),stored=true
 try{
   const memory=JSON.parse(localStorage.getItem(storageKey)||'{}')
   mine=(memory.mine||[]).filter(t=>t&&validName(t.id)&&!reserved(t.id)&&validSteps(t.steps)).map(t=>({id:t.id,steps:t.steps,group:'My tools',title:'Saved composition',why:'Your saved pipeline. Change a parameter to test another case.'}))
   stars=new Set(memory.stars||[])
 }catch{stored=false}
 let mode='operators',onlyStars=false,selected=presets[0],steps,source,period,editing=false,editId=null,tab='TypeScript'
 let customDuration,curve='ease-in-out',connection=null,rows,runCode,filename,replayTimer,toastTimer
 const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches
 const notify=msg=>{clearTimeout(toastTimer);$('toast').textContent=msg;toastTimer=setTimeout(()=>$('toast').textContent='',3600)}
 const saveLocal=()=>{
  try{localStorage.setItem(storageKey,JSON.stringify({mine,stars:[...stars]}));stored=true}
  catch{stored=false;notify('Session only. Download the TypeScript to keep a copy.')}
 }
 const star=t=>`<button class="star icon ${stars.has(t.id)?'on':''}" data-star="${t.id}" title="${stars.has(t.id)?'Remove from favorites':'Add to favorites'}" aria-label="Favorite ${t.name||t.id}" aria-pressed="${stars.has(t.id)}">${icon('star')}</button>`
 const action=(id,sym,label,cls='light',extra='')=>`<button id="${id}" class="${cls}" ${extra}>${sym?icon(sym):''}${label}</button>`
 const isLab=()=>!editing && !!(selected.frp || selected.fallback)
 const items=()=>mode==='operators'?[...mine,...presets.filter(t=>t.group==='Custom tools'),...frpEntries,fallbackEntry,...presets.filter(t=>t.group!=='Custom tools')]:motions
 const groups={
   'FRP Combinators':['branch','time'],'Fallback operators':['branch','custom'],'My tools':['stack','custom'],'Custom tools':['stack','custom'],'Select values':['filter',''],
   'Transform & remember':['sliders',''],'Control time':['clock','time'],'Manage competing work':['branch','branch'],
   'Web Animations API':['film','custom'],'Frame values':['move','time']
 }
 const list=()=>{
  const q=$('search').value.toLowerCase().trim().split(/\s+/)
  $('mode').innerHTML=[['operators','stack','Operators'],['intentions','compass','Find by intention'],['motion','film','Web animations']].map(([k,i,n])=>`<button data-mode="${k}" aria-pressed="${(finder.active()?'intentions':mode)===k}">${icon(i)}${n}</button>`).join('')
  $('filters').innerHTML=`<button data-only="0" aria-pressed="${!onlyStars}">All tools (${items().length})</button><button data-only="1" aria-pressed="${onlyStars}">${icon('star')}Favorites</button>`
  let group=''
  const tools=items().filter(t=>(!onlyStars||stars.has(t.id))&&q.every(term=>[t.id,t.title,t.why,t.group,t.keywords,t.steps?.flat().join(' ')].join(' ').toLowerCase().includes(term))).map(t=>{
   const title=group!==t.group?`<div class="group">${group=t.group}</div>`:''
   const [i,type]=groups[group]
   const active=!editing&&t.id===selected.id
   return `${title}<div class="row ${active?'active':''}"><button class="item" data-select="${t.id}" ${active?'aria-current="true"':''}>
    <span class="tile ${type}">${icon(i)}</span><span><span class="name">${t.name||t.id}</span><span class="sub">${t.title}</span></span></button>${star(t)}</div>`
  }).join('')||`<div class="empty">${onlyStars&&!items().some(it=>stars.has(it.id))?'Star a tool to find it here.':'No matching tools. Try a shorter name or another task.'}<p><button data-clear="true" class="soft">Show all tools</button></p></div>`
  const matches=mode==='operators' && q[0] ? finder.matches($('search').value) : []
  const hint=matches.length ? `<button class="if-suggestion" data-find>${icon('compass')}
    <span>Find by intention<strong>${esc(matches[0].title)}${matches.length>1?' + '+(matches.length-1):''}</strong></span></button>` : ''
  $('list').innerHTML=hint+tools
 }
 const modal=(title,content)=>{
  $('modal').innerHTML=`<div class="guideTitle"><h2 id="dialogTitle">${title}</h2>${action('close','close','','icon','aria-label="Close dialog"')}</div>${content}`
  $('close').onclick=()=>$('modal').close()
  $('modal').showModal()
 }
 const guide=()=>modal('RxJS Operator Toolbox',`<p>Pick a tool by the job it does. The example runs as soon as you select it. Use the star to keep a favorite nearby.</p>
 <h3>Find by intention</h3><p>Describe a use case or browse 42 essential computations by value, time and concurrency. Compare choices, run a course example, or open a compatible stage in the numeric builder. During an edit, use Find a stage to add one to your draft.</p>
 <h3>Read the timeline</h3><p>Time runs from left to right in milliseconds. Each circle is a value. An outlined circle shows an input that the connection never received. A vertical bar marks completion. A cross marks cancellation.</p>
 <h3>Make your own operator</h3><p>Choose <b>New tool</b> or edit a pipeline. Combine up to six numeric stages, then save and export the TypeScript. ${stored?'Favorites and tools are stored locally in this browser.':'Storage is unavailable. Changes last for this session.'}</p>
 <h3>FRP Combinators</h3><p>Try snapshot and hold in ballPosition. Click twice and connect another display. Then use integral to turn velocity into position. Open followSpring and see how far the ball travels after the mouse stops.</p>
 <h3>Fallback operators</h3><p>Choose defaultIf to compare fallback policies for values, empty completion and failed requests.</p>
 <h3>Web animations</h3><p>Compare frame values with native browser animations. Each Play starts a new connection. Stop unsubscribes. Reduced motion follows your device setting.</p>
 <h3>Planned tools</h3><p>${link(repo+'/tree/main/debugging','Debugging')} · ${link(repo+'/tree/main/error-handling-strategies','Error handling strategies')} · ${link(repo+'/tree/main/tracing','Tracing')}</p>
 <h3>Who is the toolmaker?</h3><p><strong>ChatGPT (OpenAI Codex)</strong> built and tested the toolbox. ${link(page.slice(0,-1),'Hans Schenker')} proposed the idea and guided the teaching approach.</p>
 <p>${link(repo,'GitHub repository')} · ${link('https://github.com/ReactiveX/rxjs/tree/7.8.2','RxJS 7.8.2')}</p>`)
 const stop=()=>{
  clearTimeout(replayTimer)
  if(connection){connection.unsubscribe();connection=null}
 }
 const choose=(tool,scroll=true)=>{
  stop();editing=false;selected=tool;mode=tool.motion?'motion':'operators'
  $('browser').classList.remove('open')
  tab='TypeScript'
  if(tool.frp||tool.fallback){
   history.replaceState(null,'','#'+tool.id)
  }else if((location.hash.startsWith('#frp/')||location.hash.startsWith('#fallback/')))history.replaceState(null,'','#tools')
  if(tool.motion||tool.frp||tool.fallback){customDuration=undefined}
  else{steps=structuredClone(tool.steps);source=defaultInput(tool.id);period=100}
  render()
  if(scroll)window.scrollTo(0,0)
 }
 const resetSearch=()=>{$('search').value='';onlyStars=false;$('list').scrollTop=0}
 const combos=()=>JSON.stringify(steps)===JSON.stringify(selected.steps)
 const currentName=()=>{
  if(editing)return $('toolName').value.trim()
  if(ops[selected.id])return 'apply'+selected.id[0].toUpperCase()+selected.id.slice(1)
  if(combos())return selected.id
  if(steps.length===2&&steps[0][0]==='take'&&steps[1][0]==='filter'&&steps[1][1]==='even')return 'evensAmongFirst'
  if(selected.id==='takeEvenNumbers'&&steps[0][0]==='filter'&&steps[0][1]==='even')return selected.id
  return 'customPipeline'
 }
 const enterBuilder=blank=>{
  stop()
  if (isLab()) history.replaceState(null,'','#tools')
  const initialName=blank?'':currentName()
  editId=!blank&&selected.group==='My tools'?selected.id:null
  editing=true;tab='TypeScript';mode='operators'
  if(blank){steps=[step('filter')];source=defaultInput('');period=100}
  $('browser').classList.remove('open')
  resetSearch();render()
  $('toolName').value=editId||(!reserved(initialName)?initialName:'')
  drawDetails()
  $('toolName').focus()
  window.scrollTo(0,0)
 }
 const saveTool=()=>{
  const id=currentName()
  const issue=(!validName(id)||reserved(id))?'Use a new name starting with a lowercase letter. Use 2–40 letters or digits and avoid reserved names.':mine.some(t=>t.id===id&&t.id!==editId)?'A tool already uses this name. Choose a different one.':''
  if(issue){$('invalid').textContent=issue;$('toolName').focus();return}
  const tool={id,steps:structuredClone(steps),group:'My tools',title:'Saved composition',why:'Your saved pipeline. Change a parameter to test another case.'}
  if(editId&&stars.delete(editId))stars.add(id)
  mine=[tool,...mine.filter(t=>t.id!==editId)]
  saveLocal();resetSearch()
  editing=false;selected=tool;render();window.scrollTo(0,0);if(stored)notify('Saved in My tools')
 }
 const title=()=>{
  if(isLab())return selected.fallback?fallbackHeading(selected):frpHeading(selected)
  if(editing){
   $('current').innerHTML=`<div class="row eyebrow">${icon('wrench')}${editId?'Edit tool':'Create an operator'}</div><div class="bar titlebar">
    <input id="toolName" class="build-name" aria-label="Operator name" placeholder="myOperator" maxlength="40" autocomplete="off">
    <div class="settings">${action('cancelEdit','','Cancel','plain')}${action('saveTool','check','Save tool','solid')}</div></div>
    <p id="invalid" role="alert"></p><p class="desc">Choose up to six stages. Each stage receives numbers and sends numbers to the next one.</p>`
   $('toolName').oninput=()=>{$('invalid').textContent='';drawDetails()}
   $('cancelEdit').onclick=()=>choose(selected)
   $('saveTool').onclick=saveTool
   return
  }
  const t=selected
  const mineSelected=t.group==='My tools'
  const edited=!t.motion&&!combos()&&!ops[t.id]&&currentName()!==t.id
  const kind=t.motion?t.group:edited?'Modified pipeline':ops[t.id]?'Standard operator':mineSelected?'My operator':'Custom operator'
  const desc=edited?(currentName()==='evensAmongFirst'?'Take the first values, then keep only even numbers among them.':'This example uses your revised stages. Give it a name to save it.'):t.why
  $('current').innerHTML=`<div class="row eyebrow">${icon(groups[t.group][0])}${kind}</div>
    <div class="bar titlebar"><div class="row headname"><h1>${edited?currentName():t.id}${t.motion?'':'<em>()</em>'}</h1>${star(t)}</div>
    <div class="settings">${!t.motion&&!combos()?action('resetSteps','reset','Reset','plain'):''}
    ${mineSelected?action('removeTool','bin','','icon','aria-label="Delete tool" title="Delete tool"'):''}
    ${!t.motion?action('edit','edit',mineSelected?'Edit tool':'Edit pipeline'):''}</div></div><p class="desc">${desc}</p>
    ${!t.motion?finder.linksFor(steps):''}`
  if($('edit'))$('edit').onclick=()=>enterBuilder(false)
  if($('resetSteps'))$('resetSteps').onclick=()=>{steps=structuredClone(t.steps);render()}
  if($('removeTool'))$('removeTool').onclick=()=>{
   modal('Delete this tool?',`<p>Remove <code>${t.id}</code> from this browser?</p><div class="row endbar">${action('keep','','Keep','plain')}${action('deleteTool','bin','Delete','solid')}</div>`)
   $('keep').onclick=()=>$('modal').close()
   $('deleteTool').onclick=()=>{mine=mine.filter(x=>x.id!==t.id);stars.delete(t.id);saveLocal();$('modal').close();resetSearch();choose(presets[0])}
  }
 }

 const setupInput=()=>{
  modal('Edit input',`<form id="inputForm"><label>Source values<input id="values" value="${source.join(', ')}" required maxlength="90"></label>
  <p class="tiny">Use 1 to 12 whole numbers from −99 to 99, separated by commas.</p>
  <label>Time between values (ms)<input id="period" type="number" step="1" min="10" max="2000" value="${period}" required></label>
  <p class="tiny">The first number arrives after one interval. The source completes one interval after the last number.</p>
  <p role="alert" id="problem" class="error"></p>
  <div class="row endbar"><button id="example" type="button" class="light">Use 1 to 8</button><button class="solid">Apply input</button></div></form>`)
  $('example').onclick=()=>{$('values').value='1, 2, 3, 4, 5, 6, 7, 8';$('period').value=100}
  $('inputForm').onsubmit=e=>{
   e.preventDefault()
   const values=$('values').value.split(',').map(x=>x.trim())
   if(values.length>12||values.some(x=>!/^[-+]?\d{1,2}$/.test(x))){$('problem').textContent='Enter up to 12 comma-separated integers between −99 and 99.';return}
   source=values.map(Number);period=+$('period').value;$('modal').close();sync()
  }
 }
 const params=(i,op,p)=>{
  const a=op.arg
  if(!a)return ''
  const label=`aria-label="${op.id} ${a.label}" data-arg="${i}"`
  return a.list?`<select ${label}>${Object.entries(a.list).map(([k,[display]])=>`<option ${k===p?'selected':''} value="${k}">${display}</option>`).join('')}</select>`:
    `<input type="number" ${label} min="${a.min}" max="${a.max}" step="1" value="${p}" style="width:${a.max>99?84:62}px">${a.max>99?'<span class="unit">ms</span>':''}`
 }
 const stepView=([id,p],i)=>{
  const op=ops[id]
  const sw=i>0?`<button data-swap="${i}" class="swap" aria-label="Swap stages ${i} and ${i+1}" title="Swap these stages">${icon('swap')}${steps.length===2?'Swap':''}</button>`:''
  if(!editing)return sw+`<div class="block"><code>${id}</code>${params(i,op,p)}</div>`
  const chooses=Object.keys(groups).map(g=>{
   const choices=Object.values(ops).filter(obj=>obj.group===g)
   return choices.length?`<optgroup label="${g}">${choices.map(o=>`<option ${o.id===id?'selected':''} value="${o.id}">${o.id}</option>`).join('')}</optgroup>`:''
  }).join('')
  return `<div class="row editLine"><select aria-label="Stage ${i+1}" data-stage="${i}">${chooses}</select>${op.arg?`<div class="block">${params(i,op,p)}</div>`:''}
  <button data-swap="${i}" class="icon" title="Move earlier" aria-label="Move stage ${i+1} earlier" ${!i?'disabled':''}>${icon('up')}</button>
  <button data-swap="${i+1}" class="icon" title="Move later" aria-label="Move stage ${i+1} later" ${i===steps.length-1?'disabled':''}>${icon('down')}</button>
  <button data-drop="${i}" class="icon remove" title="Remove" aria-label="Remove stage ${i+1}" ${steps.length===1?'disabled':''}>${icon('bin')}</button></div>`
 }
 const sync=()=>{stop();if(!editing)title();numericView();drawDetails()}
 const numericView=()=>{
  rows=run(steps,source,period)
  $('bench').innerHTML=`<section class="panel"><div class="panelpad">
  <div class="bar"><h2>${editing?'Pipeline builder':'Live example'}</h2><div class="settings">${action('input','sliders','Edit input','plain')}${action('play','play','Replay','soft')}</div></div>
  <div class="${editing?'editor':'pipeline'}">${steps.map(stepView).join('')}${editing?action('addStage','plus','Add stage','light','style="margin-top:12px" '+(steps.length>5?'disabled':'')):`<span class="sourceSettings tiny">Every ${period} ms</span>`}</div>
  ${editing?'<a class="find-stage" href="#intentions">'+icon('compass')+'Find a stage by intention</a>':''}
  <div class="board" id="diagram" aria-label="Value timeline"></div>
  <div class="bar key"><span>${editing?`Input every ${period} ms · `:''}Time in milliseconds</span><span><b>|</b> Complete &nbsp; <b>×</b> Cancel ${rows[0].events.length<source.length?'&nbsp; ◌ Not received':''}</span></div>
  </div><div class="result" id="result" aria-live="polite"></div></section>`
  $('input').onclick=setupInput
  $('play').onclick=replay
  $('bench').querySelectorAll('[data-arg]').forEach(el=>el.onchange=()=>{
    const i=+el.dataset.arg, a=ops[steps[i][0]].arg
    if(!a.list&&(!el.value||!el.checkValidity())){el.value=steps[i][1];notify(`Use a whole number from ${a.min} to ${a.max}.`);return}
    steps[i][1]=a.list?el.value:+el.value
    stop();rows=run(steps,source,period)
    if(!editing)title()
    drawDiagram();drawDetails()
  })
  $('bench').querySelectorAll('[data-swap]').forEach(el=>el.onclick=()=>{const i=+el.dataset.swap;[steps[i],steps[i-1]]=[steps[i-1],steps[i]];sync()})
  $('bench').querySelectorAll('[data-stage]').forEach(el=>el.onchange=()=>{steps[+el.dataset.stage]=step(el.value);sync()})
  $('bench').querySelectorAll('[data-drop]').forEach(el=>el.onclick=()=>{steps.splice(+el.dataset.drop,1);sync()})
  if($('addStage'))$('addStage').onclick=()=>{steps.push(step(steps.length===1?'take':'map'));sync();$('bench').querySelectorAll('[data-stage]')[steps.length-1].focus()}
  drawDiagram()
 }
 const drawDiagram=()=>{
  const area=$('diagram')
  if(!area)return
  const label=Math.max(87,Math.min(188,Math.max(...rows.map(r=>r.name.length))*8.3+3))
  area.style.setProperty('--label',label+'px')
  const W=Math.max(100,area.clientWidth-(innerWidth<=620?48:label+65))
  const max=Math.max((source.length+1)*period,...rows.map(r=>r.end.time))
  const units=Math.max(2,Math.floor(W/56))
  const scale=100/max
  const spacing=Math.ceil(max/units/period)*period
  const ticks=Array.from({length:Math.floor(max/spacing)+1},(_,i)=>i*spacing)
  area.innerHTML=rows.map((r,i)=>{
   const color=i===0?'#345fbd':i===rows.length-1?'#be145b':'#09796f'
   const dots=[...r.events]
   if(!i)source.slice(dots.length).forEach((value,j)=>dots.push({time:(r.events.length+j+1)*period,value,ghost:true}))
   const bands=[]
   const marked=dots.map(e=>{
    const width=Math.max(30,14+String(e.value).length*9)
    const pos=e.time/max*W
    const px=Math.max(width/2-6,Math.min(W+6-width/2,pos))
    let slot=bands.findIndex(right=>right+5<=px-width/2)
    if(slot<0)slot=bands.length
    bands[slot]=px+width/2
    return {...e,slot,offset:px-pos}
   })
   const n=Math.max(1,bands.length)
   const h=22+34*n
   const overlap=dots.some(e=>Math.abs(e.time-r.end.time)*W/max<24)
   const endpos=overlap?'top:0;transform:translate(-50%,-8%);font-size:1rem;line-height:1;':''
   return `<div class="lane" style="--color:${color};--h:${h}px;--until:${scale*r.end.time}%"><div class="lane-label">${r.name}</div>
    <div class="track">${ticks.map(t=>`<span class="guide" style="left:${t*scale}%"></span>`).join('')}${marked.map(e=>{
     const desc=`${e.value} at ${e.time} ms${e.ghost?' · not received':''}`
     return `<span data-time="${e.time}" title="${desc}" aria-label="${desc}" class="dot${e.ghost?' ghost':''}" style="left:calc(${e.time*scale}% + ${e.offset}px);top:${h/2+(e.slot-(n-1)/2)*34}px">${e.value}</span>`
    }).join('')}<span class="end" data-time="${r.end.time}" title="${r.end.kind} at ${r.end.time} ms" style="left:var(--until);${endpos}">${r.end.kind==='cancel'?'×':'|'}</span></div></div>`
  }).join('')+`<div class="lane times"><div class="lane-label"></div><div class="track">${ticks.map(t=>`<span class="tick" style="left:${scale*t}%">${t}</span>`).join('')}</div></div>`
  showResult()
 }
 const showResult=(until=Infinity)=>{
  const out=rows.at(-1)
  const values=out.events.filter(e=>e.time<=until).map(e=>e.value)
  const done=until>=out.end.time
  $('result').innerHTML=`<div class="output"><strong>Output</strong><code>${values.length?values.join(', '):done?'No values':'…'}</code></div><span class="status">${icon(done?'check':'clock')}${done?'Completed at '+out.end.time+' ms':'Replaying'}</span>`
 }
 const replay=()=>{
  clearTimeout(replayTimer)
  const play=$('play')
  if(reduced()){drawDiagram();notify('Reduced motion is on. Showing the final result.');return}
  const dots=Array.from($('diagram').querySelectorAll('[data-time]'))
  const end=rows.at(-1).end.time
  const start=performance.now()
  play.innerHTML=icon('stop')+'Finish'
  play.onclick=()=>{clearTimeout(replayTimer);drawDiagram();play.innerHTML=icon('play')+'Replay';play.onclick=replay}
  const frame=()=>{
   const t=(performance.now()-start)*end/Math.max(1200,Math.min(end*2,4500))
   for(const d of dots)d.style.visibility=d.classList.contains('ghost')||+d.dataset.time<=t?'visible':'hidden'
   if(t<end){showResult(t);replayTimer=setTimeout(frame,35)}
   else{showResult();play.innerHTML=icon('play')+'Replay';play.onclick=replay}
  }
  frame()
 }

 const native=()=>mode==='motion'&&selected.native
 const motionInfo=()=>{
  const size=$('stage').querySelector('.ball').offsetWidth
  const width=$('stage').querySelector('.rail').clientWidth
  const distance=Math.max(0,width-size)
  const [from,to,prop,unit]=({slide:[0,distance,'translateX','px'],fade:[0,1,'opacity',''],rotate:[0,360,'rotate','deg'],scale:[0.25,1,'scale','']})[selected.id]||[]
  const original=native()?ballTools.ballDurationMs:selected.id==='slide'?frameTools.slideDurationMs(distance):1200
  const duration=customDuration??original
  return {distance,from,to,prop,unit,duration,ms:reduced()?0:duration}
 }
 const motionCode=()=>{
  const {distance,from,to,prop,unit,duration}=motionInfo()
  const useDuration=`const duration = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : ${duration}`
  if(native())return ballSource+`\n\n// Give each ball a separate lane in your markup.\nconst balls = Array.from(document.querySelectorAll<HTMLElement>('.ball'))\n${useDuration}\nconst connection = runBalls$(balls, '${selected.id}', ${distance}, duration, '${curve}').subscribe()\n// connection.unsubscribe()\n`
  const apply=selected.id==='fade'?'element.style.opacity = String(value)':`element.style.transform = '${prop}(' + value + '${unit})'`
  return frameSource+`\n\n// Put an element with id="target" in your page.\nconst element = document.querySelector<HTMLElement>('#target')!\n${useDuration}\nconst connection = tween$(${from}, ${to}, duration, '${curve}').subscribe(value => {\n  ${apply}\n})\n// connection.unsubscribe()\n`
 }
 const motionView=()=>{
  const t=selected,b=t.native
  const swatches=['#be145e','#315dc2','#087c75','#7444ae','#b75b08']
  const rail=(c,i)=>`<div class="rail ${b||t.id==='slide'?'':'center'}" style="--size:${b?29:60}px"><div class="ball ${b?'':'single'}" style="--fill:${c}">${b?i+1:'<svg aria-hidden="true"><use href="#toolbox"/></svg>'}</div></div>`
  $('bench').innerHTML=`<section class="panel"><div class="panelpad"><div class="bar"><h2>${b?'Five balls':'Motion preview'}</h2><div class="settings">${action('reset','reset','Reset','plain')}${action('stop','stop','Stop','light','disabled')}${action('play','play','Play','solid')}</div></div>
   <div id="stage" class="stage">${swatches.slice(0,b?5:1).map(rail).join('')}</div>
   <div class="settings" style="margin-top:17px">
   <label class="field">${b?'Per ball':'Duration'}<input id="duration" type="number" min="0" max="10000" step="1" style="width:92px">ms</label>
   <label class="field">Easing<select id="curve">${['linear','ease-in','ease-out','ease-in-out'].map(c=>`<option ${c===curve?'selected':''}>${c}</option>`).join('')}</select></label>
   ${action('originalSpeed','','Original speed','plain')}
   </div>
   <p class="hint">${reduced()?'Reduced motion is on. Play goes to the final state. ':''}${b?'Stop cancels active effects and pending starts. Finished balls keep their positions.':'Stop freezes the last rendered value. Play starts again from the beginning.'}</p></div>
   <div class="result"><div class="output"><strong>${b?'Finished':'Value'}</strong><code id="readout"></code></div><span id="motionStatus" role="status" class="status">Ready</span></div></section>`
  const balls=[...$('stage').querySelectorAll('.ball')]
  $('duration').value=motionInfo().duration
  $('originalSpeed').disabled=customDuration===undefined
  const display=n=>{
   const {prop,unit}=motionInfo()
   const text=Number(n.toFixed(3))+unit
   $('readout').textContent=text
   if(prop==='opacity')balls[0].style.opacity=text
   else balls[0].style.transform=`${prop}(${text})`
  }
  const reset=()=>{
   stop()
   balls.forEach(el=>el.style.transform='')
   if(!b)display(motionInfo().from)
   else $('readout').textContent='0 / 5'
   $('motionStatus').textContent='Ready'
   $('stop').disabled=true
  }
  reset()
  $('reset').onclick=reset
  $('curve').onchange=()=>{curve=$('curve').value;reset();drawDetails()}
  $('duration').onchange=()=>{
   const field=$('duration')
   if(!field.value||!field.checkValidity()){field.value=motionInfo().duration;notify('Use a whole duration from 0 to 10,000 ms.');return}
   customDuration=+field.value
   $('originalSpeed').disabled=false
   reset();drawDetails()
  }
  $('originalSpeed').onclick=()=>{
   customDuration=undefined
   $('duration').value=motionInfo().duration
   $('originalSpeed').disabled=true
   reset();drawDetails()
  }
  $('stop').onclick=()=>{stop();$('motionStatus').textContent='Cancelled';$('stop').disabled=true}
  $('play').onclick=()=>{
   reset()
   const {distance,from,to,ms}=motionInfo()
   $('stop').disabled=false;$('motionStatus').textContent='Running'
   let finished=0
   const run$=b?ballTools.runBalls$(balls,t.id,distance,ms,curve):frameTools.tween$(from,to,ms,curve)
   connection=run$.subscribe({
    next:n=>{if(b)$('readout').textContent=`${++finished} / 5`;else display(n)},
    complete:()=>{$('motionStatus').textContent='Completed';$('stop').disabled=true},
    error:err=>{$('motionStatus').textContent=err.message;$('stop').disabled=true}
   })
  }
 }
 const syntax=src=>src.split(/(\/\/[^\n]*|'[^'\n]*'|\b(?:import|export|new|as|type|const|let|if|else|from|return|void|throw)\b|\b[\w$]+(?=\()|\b\d+\.?\d*\b)/g).map((s,i)=>i%2?`<span class="${s.startsWith('//')?'com':s.startsWith("'")?'str':/^\d/.test(s)?'nm':/^(import|export|new|as|type|const|let|if|else|from|return|void|throw)$/.test(s)?'kw':'fn'}">${esc(s)}</span>`:esc(s)).join('')
 const download=()=>downloadSource(runCode,filename)
 const downloadSource=(content,name)=>{
  const url=URL.createObjectURL(new Blob([content],{type:'text/plain;charset=utf-8'}))
  const a=document.createElement('a');a.href=url;a.download=name+'.ts';a.click();setTimeout(()=>URL.revokeObjectURL(url),1500)
 }
 const copy=async()=>{
  try{await navigator.clipboard.writeText(runCode);notify('TypeScript copied')}
  catch{
   const range=document.createRange();range.selectNodeContents($('snippet'));window.getSelection().removeAllRanges();window.getSelection().addRange(range)
   notify('Code selected. Copy it with Ctrl+C or Cmd+C.')
  }
 }
 const explain=()=>{
  if(isLab())return selected.fallback?fallbackExplanation():frpExplanation()
  if(mode==='motion')return `<div class="explain panelpad"><section><h3>${native()?'Browser animation':'Frame values'}</h3><p>${native()?'Each subscription to moveBall$ calls element.animate(). The browser draws the intermediate frames. Each natural finish emits once, then completes. A browser cancellation completes that branch without a finish value.':'animationFrames() provides elapsed milliseconds. Normalize to progress from 0 to 1, shape that progress with the selected cubic curve or linear function, then interpolate. The subscriber writes the CSS property.'}</p></section>
  <section><h3>${native()?'Playback policy':'Ownership'}</h3><p>${native()?({sequence:'concat waits for the previous movement to complete before starting the next.',group:'merge starts every movement and waits for all of them to complete.',stagger:'Each timer delays a start by a quarter of the chosen duration relative to the previous start. merge connects those timers together.'})[selected.id]:'Each subscription gets its own frame clock. No sharing is added. An inclusive takeWhile delivers the final value before completion. Zero duration emits the target immediately.'}</p></section><p>Stop unsubscribes. Switching tools resets the preview. The TypeScript includes the ${native()?'native animation adapter':'frame calculation'} and an example subscription for your own markup.</p></div>`
  return `<div class="explain panelpad">${steps.map(([id])=>`<section><h3><code>${id}</code> · ${ops[id].title}</h3><p>${ops[id].why}</p></section>`).join('')}
  <section><h3>Time and lifetime</h3><p>This example connects once to a private source with one value every ${period} ms. Its clock is virtual. ${rows[0].end.kind==='cancel'?`The source subscription closes early at ${rows[0].end.time} ms.`:`The source completes at ${rows[0].end.time} ms.`} Output completes at ${rows.at(-1).end.time} ms. Replay redraws this trace at a readable speed.</p></section><p>The exported operator uses your source and the normal RxJS schedulers. Each subscription is independent unless you add sharing.</p></div>`
 }
 const events=()=>`<div class="tablewrap"><table><thead><tr><th>Stage</th><th>Values @ time (ms)</th><th>End (ms)</th></tr></thead><tbody>${rows.map((r,i)=>`<tr><td><code>${i?i+'. ':''}${r.name}</code></td><td><code>${r.events.map(e=>e.value+'@'+e.time).join(', ')||'—'}</code></td><td>${r.end.kind} @ ${r.end.time}</td></tr>`).join('')}</tbody></table></div>`
 const drawDetails=()=>{
  const isMotion=mode==='motion'
  const tabs=isMotion||isLab()?['TypeScript','How it works']:['TypeScript','How it works','Event log']
  if(isLab()){filename=selected.name;runCode=selected.fallback?fallbackDownload:(frpDownloads[selected.name] ?? frpDownloads.ballPosition)}
  else if(isMotion){filename=selected.id;runCode=motionCode()}
  else{
   const name=currentName()
   filename=validName(name)?name:'myOperator'
   runCode=codeFor(filename,steps)
  }
  $('details').innerHTML=`<div class="bar dhead"><div class="tabset">${tabs.map(t=>`<button data-tab="${t}" aria-pressed="${t===tab}">${t}</button>`).join('')}</div>
  ${tab==='TypeScript'?`<div class="row">${action('copy','copy','<span class="copyText">Copy</span>','plain','aria-label="Copy TypeScript" title="Copy TypeScript"')}${action('download','download','','icon plain','aria-label="Download TypeScript" title="Download TypeScript"')}</div>`:''}</div>`+
   (tab==='TypeScript'?`<pre id="snippet" tabindex="0"><code>${syntax(runCode)}</code></pre>`:tab==='How it works'?explain():events())
  if(tab==='TypeScript'){$('copy').onclick=copy;$('download').onclick=download}
  $('details').querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{tab=b.dataset.tab;drawDetails()})
  const section=selected.name==='integral'?'integral-in-rxjs':selected.name==='followSpring'?'follow-mouse-on-spring-motion':'snapshot-and-hold-in-rxjs'
  $('notes').innerHTML=selected.fallback&&!editing?`RxJS 7.8.2 · Private connection · ${link(repo+'/tree/main/fallback','Fallback operators')}`:isLab()?`RxJS 7.8.2 · Live input · ${link(repo+'/tree/main/frp-combinators','FRP Combinators')} · ${link(page+'rxjs-cf/blob/main/docs/CF-21.md#'+section,'CF-21 · Values, Events and Behaviors')}`:isMotion?`Inspired by ${native()?link(page+'rxjs-animation-samples/blob/main/src/main.ts','the five-ball example')+' and '+link(page+'rxjs-animations/blob/main/src/drivers/web-animation.ts','the Web Animations driver'):link(page+'rxjs-for-animations','RxJS for Animations')}. ${link(repo,'Toolbox source')}`:`RxJS 7.8.2 · Virtual time · Private subscription · ${link(repo,'Toolbox source')}`
 }
 const render=()=>{list();title();if(isLab()){if(selected.fallback)fallbackView();else frpView()}else if(mode==='motion')motionView();else numericView();drawDetails()}
 $('guide').onclick=$('about').onclick=guide
 $('new').onclick=()=>{
  if(finder.active()){
    finder.close()
    if(editing)return
  }
  enterBuilder(true)
 }
 $('browse').onclick=()=>{$('browser').classList.toggle('open');if($('browser').classList.contains('open'))$('search').focus()}
 $('search').oninput=list
 document.addEventListener('click',e=>{
  const t=e.target.closest('button')
  if(!$('browser').contains(e.target)&&!e.target.closest('#browse'))$('browser').classList.remove('open')
  if(!t)return
  const d=t.dataset
  if(d.find!==undefined){finder.open($('search').value);return}
  if(d.mode==='intentions'){finder.open();return}
  if(d.mode&&finder.active())finder.close()
  if(d.mode&&d.mode!==mode){resetSearch();choose(d.mode==='motion'?motions[0]:presets[0])}
  if(d.clear){resetSearch();list()}
  if(d.only){onlyStars=d.only==='1';list()}
  if(d.select)choose(items().find(it=>it.id===d.select))
  if(d.star){if(stars.has(d.star))stars.delete(d.star);else stars.add(d.star);saveLocal();list();if(!editing)title()}
 })
 document.addEventListener('keydown',e=>{
  if($('modal').open)return
  if(finder.active()){finder.shortcut(e);return}
  if(e.key==='Escape')$('browser').classList.remove('open')
  if(e.key==='/'&&!e.metaKey&&!e.ctrlKey&&!['INPUT','TEXTAREA','SELECT'].includes(document.activeElement.tagName)){
   e.preventDefault();$('browser').classList.add('open');$('search').focus()
  }
 })
 let prevWidth=innerWidth
 window.addEventListener('resize',()=>{
  if(prevWidth===innerWidth)return
  if(finder.active())return
  prevWidth=innerWidth
  if(isLab())return
  stop()
  if(mode==='operators'){numericView()}else{motionView();drawDetails()}
 })
 window.addEventListener('pagehide',stop)
 window.addEventListener('pageshow',e=>{if(e.persisted && isLab() && !finder.active())selected.fallback?fallbackView():frpView()})
 const finder=createFinder({
  onVisibilityChange:open=>{
    stop()
    $('browser').classList.remove('open')
    $('new').innerHTML=open&&editing?'Return to draft':icon('plus')+'New tool'
    list()
    if(!open){
      if(isLab()){if(selected.fallback)fallbackView();else frpView();drawDetails()}
      else if(mode==='motion'){motionView();drawDetails()}
      else numericView()
    }
  },
  draft:()=>editing?steps.length:null,
  useTool:id=>{
    if(editing){
      if(steps.length>=6){notify('Remove a stage before adding another.');return}
      steps.push(step(id))
      finder.close()
      drawDetails()
      notify(id+' added to your draft')
      $('bench').querySelector(`[data-stage="${steps.length-1}"]`)?.focus()
    }else{
      finder.close()
      resetSearch()
      choose(presets.find(t=>t.id===id))
      $('edit').focus({preventScroll:true})
    }
  }
 })
 const frpRoute=()=>[...frpEntries,fallbackEntry].find(t=>'#'+t.id===location.hash)
 choose(frpRoute()||presets[0],false)
 finder.start()
 window.addEventListener('hashchange',()=>{
  const tool=frpRoute()
  if(tool && (tool!==selected || editing)){resetSearch();choose(tool)}
 })

