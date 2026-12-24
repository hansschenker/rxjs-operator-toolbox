import {readFileSync, writeFileSync} from 'node:fs'
import ts from 'typescript'
import { Script } from 'node:vm'
import {createCatalogue} from './src/intention-catalogue.mjs'

const read = name=>readFileSync(name,'utf8')
const rx = read('node_modules/rxjs/dist/bundles/rxjs.umd.min.js').replace(/\/\/# sourceMappingURL=.*/,'')
// Each FRP download is a single TypeScript file. Merge the named RxJS imports
// from the operator module and its example so both use the same definitions.
function combinedSource(directory, example) {
 const names = new Set()
 const source = ['index', example].map(name => read(directory+'/'+name+'.ts')
   .replace(/^import .* from '\.\/index\.js'\n/m, '')
   .replace(/^import \{([^}]+)\} from 'rxjs'\n/gm, (_, list) => {
     list.split(',').forEach(part => names.add(part.trim()))
     return ''
   }).trim()).join('\n\n')
 const imports = [...names].map((name, i) => (i % 5 ? '' : '\n  ') + name).join(', ').replaceAll(', \n', ',\n')
 return "import {"+imports+"\n} from 'rxjs'\n\n"+source+"\n"
}
const frpDownloads = {
 ballPosition: combinedSource('frp-combinators','example'),
 integral: combinedSource('frp-combinators','integral-example'),
 followSpring: combinedSource('frp-combinators','spring')
}
const fallbackDownload = combinedSource('fallback','example')
const frames = read('web-animations/frames.ts')
const balls = read('web-animations/balls.ts')
const exampleSource = read('src/intention-examples.ts')
const intentions = createCatalogue(JSON.parse(read('src/intentions.json')), exampleSource)
const compile = source=>{
 const js=ts.transpileModule(source,{ compilerOptions: { target:ts.ScriptTarget.ES2022, module:ts.ModuleKind.CommonJS }}).outputText
 return `((exports,require)=>{\n${js}\nreturn exports\n})({},id=>id==='rxjs/testing'?rxjs.testing:rxjs)`
}
const app = [
 "(() => { 'use strict'",
 read('src/tools.js').replace('export function','function'),
 `const frameSource=${JSON.stringify(frames)}, ballSource=${JSON.stringify(balls)}`,
 `const frameTools=${compile(frames)}`,
 `const ballTools=${compile(balls)}`,
 `const intentions=${JSON.stringify(intentions).replaceAll('<','\\u003c')}`,
 `const {runIntention}=${compile(exampleSource)}`,
 read('src/intention-search.js').replace('export function','function'),
 `const frpTools=${compile(frpDownloads.followSpring)}`,
 `const frpDownloads=${JSON.stringify(frpDownloads)}`,
 read('src/frp.js'),
 `const fallbackTools=${compile(read('fallback/index.ts'))}`,
 `const fallbackDownload=${JSON.stringify(fallbackDownload)}`,
 read('src/fallback.js'),
 read('src/spring.js'),
 read('src/finder.js'),
 read('src/ui.js'),
 '})()'
].join('\n')
new Script(app, {filename:'toolbox.js'}) // Parse before replacing the standalone page.
const output=read('src/template.html')
 .replace('/*STYLE*/',()=>read('src/style.css')+'\n'+read('src/finder.css')+'\n'+read('src/frp.css'))
 .replace('/*RXJS*/',()=>rx)
 .replace('/*APP*/',()=>app)
 .replace('<!--LICENSE-->',()=>`<!-- RxJS 7.8.2 — https://github.com/ReactiveX/rxjs\n${read('node_modules/rxjs/LICENSE.txt')}\n-->`)
writeFileSync('index.html', output)

