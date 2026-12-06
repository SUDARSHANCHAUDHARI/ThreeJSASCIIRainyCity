// Control for sim-check.mjs: the same check on the page with the sign switch broken, so a click makes the sign stutter
// but never switches it off or on. It must fail.
import { check, pageSim } from './sim-check.mjs';

const broken = pageSim().replace('s.on = !s.on;', 's.on = s.on;');
if (broken === pageSim()) throw new Error('control could not find the sign switch to break');
check(broken);
console.log('control passed: sim-check cannot tell a sign that ignores clicks');
