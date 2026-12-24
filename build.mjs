import {readFileSync, writeFileSync} from 'node:fs'
import ts from 'typescript'
import {createCatalogue} from './src/intention-catalogue.mjs'

const read = name=>readFileSync(name,'utf8')
const rx = read('node_modules/rxjs/dist/bundles/rxjs.umd.min.js').replace(/\/\/# sourceMappingURL=.*/,'')
const frpSource = read('frp-combinators/index.ts')
const frpExample = read('frp-combinators/example.ts').replace(/^import .* from '\.\/index\.js'\n/m, '')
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
 `const frpTools=${compile(frpSource)}`,
 `const frpDownload=${JSON.stringify(frpSource + '\n' + frpExample)}`,
 read('src/frp.js'),
 read('src/finder.js'),
 read('src/ui.js'),
 '})()'
].join('\n')
const output=read('src/template.html')
 .replace('/*STYLE*/',()=>read('src/style.css')+'\n'+read('src/finder.css')+'\n'+read('src/frp.css'))
 .replace('/*RXJS*/',()=>rx)
 .replace('/*APP*/',()=>app)
 .replace('<!--LICENSE-->',()=>`<!-- RxJS 7.8.2 — https://github.com/ReactiveX/rxjs\n${read('node_modules/rxjs/LICENSE.txt')}\n-->`)
writeFileSync('index.html', output)

