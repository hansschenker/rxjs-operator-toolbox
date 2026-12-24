import { from } from 'rxjs'
import { integral } from './index.js'

// Velocity in px/s over intervals of unequal length. Start 10 px from the origin.
const velocity$ = from([
  { value: 4, dt: 0.5 },
  { value: 4, dt: 1 },
  { value: -2, dt: 0.5 }
])

velocity$.pipe(integral(10)).subscribe(x => console.log('Position in px', x))
// 12, 16, 15. The seed itself produces no notification.
