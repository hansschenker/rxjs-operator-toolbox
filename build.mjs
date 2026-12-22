import {readFileSync, writeFileSync} from 'node:fs'
import ts from 'typescript'

const read = name=>readFileSync(name,'utf8')
const rx = read('node_modules/rxjs/dist/bundles/rxjs.umd.min.js').replace(/\/\/# sourceMappingURL=.*/,'')
const frames = read('web-animations/frames.ts')
const balls = read('web-animations/balls.ts')
const compile = source=>{
 const js=ts.transpileModule(source,{ compilerOptions: { target:ts.ScriptTarget.ES2022, module:ts.ModuleKind.CommonJS }}).outputText
 return `((exports,require)=>{\n${js}\nreturn exports\n})({},()=>rxjs)`
}
const app = [
 "(() => { 'use strict'",
 read('src/tools.js').replace('export function','function'),
 `const frameSource=${JSON.stringify(frames)}, ballSource=${JSON.stringify(balls)}`,
 `const frameTools=${compile(frames)}`,
 `const ballTools=${compile(balls)}`,
 read('src/ui.js'),
 '})()'
].join('\n')
const output=read('src/template.html')
 .replace('/*STYLE*/',()=>read('src/style.css'))
 .replace('/*RXJS*/',()=>rx)
 .replace('/*APP*/',()=>app)
 .replace('<!--LICENSE-->',()=>`<!-- RxJS 7.8.2 — https://github.com/ReactiveX/rxjs\n${read('node_modules/rxjs/LICENSE.txt')}\n-->`)
writeFileSync('index.html', output)

