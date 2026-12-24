import { Subject, sample } from 'rxjs'
import { ballPosition, snapshot, type Position } from './index.js'

// A scripted mouse makes the order of reports and clicks reproducible.
const mousePosition$ = new Subject<Position>()
const mouseClick$ = new Subject<void>()
const home = { x: 50, y: 50 }
const a = { x: 20, y: 30 }
const b = { x: 78, y: 25 }

const ball$ = ballPosition(mousePosition$, mouseClick$, home)
const first = ball$.subscribe(p => console.log('First display', p))
const selections = mouseClick$.pipe(snapshot(mousePosition$))
  .subscribe(p => console.log('snapshot', p))
const samples = mousePosition$.pipe(sample(mouseClick$))
  .subscribe(p => console.log('sample', p))

mouseClick$.next()       // No position yet. The ball stays at Home.
mousePosition$.next(a)
mouseClick$.next()       // Both snapshot and sample emit A.
mouseClick$.next()       // Only snapshot emits A again.
mousePosition$.next(b)   // The ball stays at A.
const late = ball$.subscribe(p => console.log('Second display', p)) // A
mouseClick$.next()       // Both displays now receive B.

late.unsubscribe()
first.unsubscribe()
selections.unsubscribe()
samples.unsubscribe()
