import ts from 'typescript'

// Keep the displayed code and the executed examples in sync. Read their bodies
// at build time. The offline page never parses or evaluates user input as code.
export function createCatalogue(lessons, source) {
  const file = ts.createSourceFile('intention-examples.ts', source, ts.ScriptTarget.ES2022)
  const imported = file.statements
    .filter(stmt => ts.isImportDeclaration(stmt) && stmt.moduleSpecifier.text === 'rxjs' && !stmt.importClause.isTypeOnly)
    .flatMap(stmt => stmt.importClause.namedBindings.elements.map(e => e.name.text))
  const declarations = file.statements.filter(ts.isVariableStatement)
    .flatMap(statement => [...statement.declarationList.declarations])
  const examples = declarations.find(d => d.name.getText(file) === 'examples').initializer
  const snippets = new Map(examples.properties.map(property => {
    const { statements } = property.initializer.body
    const last = statements.at(-1)
    if (!ts.isReturnStatement(last) || last.expression.getText(file) !== 'result$') {
      throw Error('Expected a result$ example for ' + property.name.getText(file))
    }
    const body = source.slice(statements[0].getStart(file), last.getStart(file))
      .trimEnd().replace(/^    /gm, '')
    return [property.name.getText(file), body]
  }))
  return lessons.map(lesson => {
    const code = snippets.get(lesson.id)
    if (!code) throw Error('Missing example for ' + lesson.id)
    const fullCode = exampleCode(lesson.id, code, imported)
    return { ...lesson, code, fullCode }
  })
}

// The learner gets a self-contained TypeScript example with the same clock
// and the same source subscriptions as the embedded trace.
function exampleCode(id, code, refs) {
  const called = name => new RegExp('\\b' + name + '\\s*\\(').test(code)
  const imports = [...new Set(refs.filter(called))].sort().join(', ')
  const helpers = ['cold','hot'].filter(called)
  const params = helpers.length ? '{ ' + helpers.join(', ') + ' }' : ''
  return `// RxJS Deep Dive · ${id} · RxJS 7.8.2
import { ${imports} } from 'rxjs'
import { TestScheduler } from 'rxjs/testing'

const clock = new TestScheduler(() => {})
clock.run((${params}) => {
${code.split('\n').map(line => '  ' + line).join('\n')}
  result$.subscribe({
    next: value => console.log(clock.now(), value),
    complete: () => console.log(clock.now(), 'complete')
  })
})
`
}
