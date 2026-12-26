// Independent exhaustive oracle for 2–4 shafts. A complete bank is a subset of
// the nonempty proper shaft masks. Repeating a pedal within one bank cannot
// improve the objective, since either copy can always replace the other.
// Left and right are enumerated independently, allowing a mask on both sides.
import assert from 'node:assert/strict'
import {solve} from '../engine.mjs'

const banks = new Map()
function possibilities(shafts, capacity) {
  const key = shafts + '/' + capacity
  if (banks.has(key)) return banks.get(key)
  const all = []
  const max = 2 ** shafts - 1
  // Bit m of "direct" flags lift mask m. The largest index here is 14.
  for (let direct = 0; direct < 2 ** max; direct += 2) {
    const ties = []
    let cords = 0
    for (let mask = 1; mask < max; mask++) {
      if (direct & (1 << mask)) {
        ties.push(mask)
        for (let j = 0; j < shafts; j++) cords += (mask >> j) & 1
      }
    }
    if (ties.length <= capacity) all.push({ties, direct, cords})
  }
  banks.set(key, all)
  return all
}

let examined = 0
function exhaustive({shafts, left, right, lifts}) {
  assert(shafts >= 2 && shafts <= 4)
  const L = possibilities(shafts, left)
  const R = possibilities(shafts, right)
  const target = lifts.reduce((set, m) => set | (1 << m), 0)
  let best = null
  for (const a of L) for (const b of R) {
    examined++
    const direct = a.direct | b.direct
    let available = direct
    for (const i of a.ties) for (const j of b.ties) available |= 1 << (i | j)
    if ((available & target) !== target) continue
    // For a fixed installation each pick can be decided independently.
    let pairs = 0
    for (const lift of lifts) if (!(direct & (1 << lift))) pairs++
    const pedals = a.ties.length + b.ties.length
    const cords = a.cords + b.cords
    if (!best || pairs < best[0] ||
        (pairs === best[0] && (pedals < best[1] ||
          (pedals === best[1] && cords < best[2])))) best = [pairs,pedals,cords]
  }
  return best
}

function verify(draft, expected, result) {
  assert.equal(result.status, expected ? 'optimal' : 'impossible')
  const {plan} = result
  if (!expected) return assert.equal(plan, null)
  let cords = 0, paired = 0
  const raised = (mask, j) => Math.floor(mask / 2 ** j) % 2 === 1
  for (const side of ['left','right']) {
    assert(plan[side].length <= draft[side])
    for (const mask of plan[side]) {
      assert(Number.isInteger(mask) && mask > 0 && mask < 2 ** draft.shafts - 1)
      for (let j = 0; j < draft.shafts; j++) if (raised(mask,j)) cords++
    }
  }
  assert.equal(plan.presses.length, draft.lifts.length)
  for (const [i, lift] of draft.lifts.entries()) {
    const step = plan.presses[i]
    assert.equal(step.length, 2)
    const [a,b] = step
    assert(Number.isInteger(a) && a >= 0 && a <= plan.left.length)
    assert(Number.isInteger(b) && b >= 0 && b <= plan.right.length)
    if (a && b) paired++
    for (let j = 0; j < draft.shafts; j++) {
      const actual = raised(a ? plan.left[a-1] : 0,j) || raised(b ? plan.right[b-1] : 0,j)
      assert.equal(actual, raised(lift,j), 'pick '+(i+1)+', shaft '+(j+1))
    }
  }
  assert.deepEqual(plan.objective, [paired,plan.left.length+plan.right.length,cords])
  assert.deepEqual(plan.objective, expected)
}

const fixtures = [
  [3,1,1,[1,2,3],[1,2,2]],
  [3,1,1,[3,5,6],null],
  [3,1,2,[1,2,4,3,5,6],null],
  [3,2,2,[1,2,4,3,5,6,6,6],[2,4,5]],
  [4,1,1,[3,5,7],[1,2,4]],
  [4,3,3,[1,2,4,8,3,5,6,9,10,12],[4,6,8]],
  [4,3,3,Array(512).fill(11),[0,1,3]]
]
const control = {shafts:3,left:1,right:1,lifts:[1,2,3]}
const good = {status:'optimal',plan:{left:[1],right:[2],presses:[[1,0],[0,1],[1,1]],objective:[1,2,2]}}
verify(control, [1,2,2], good)
for (const mutate of [p=>p.left[0]=4,p=>p.presses[2]=[1,0],p=>p.objective[2]=1]) {
  const broken = structuredClone(good)
  mutate(broken.plan)
  assert.throws(()=>verify(control,[1,2,2],broken),assert.AssertionError)
}

const seed = 0xa8813d7b
let state = seed
function sample(n) {
  state = (1664525 * state + 1013904223) >>> 0
  return Math.floor(state / 4294967296 * n)
}
const counts = {optimal:0,impossible:0}
let picks = 0
function test(draft, expected, index) {
  try {
    const actual = solve(structuredClone(draft), {limit:100000})
    verify(draft, expected, actual)
    counts[actual.status]++
    if (expected) picks += draft.lifts.length
  } catch (error) {
    console.error(JSON.stringify({seed,index,draft,expected}))
    throw error
  }
}
for (const [shafts,left,right,lifts,answer] of fixtures) {
  const draft = {shafts,left,right,lifts}
  const expected = exhaustive(draft)
  assert.deepEqual(expected,answer)
  test(draft,expected,'fixture')
}
const random = 640
for (let i = 0; i < random; i++) {
  const shafts = i < 64 ? 2 : i < 320 ? 3 : 4
  const maxBank = shafts === 4 ? 3 : 4
  const left = 1+sample(maxBank), right = 1+sample(maxBank)
  const pool = Array.from({length:1+sample(2**shafts)},()=>1+sample(2**shafts-2))
  const lifts = Array.from({length:1+sample(42)},()=>pool[sample(pool.length)])
  const draft = {shafts,left,right,lifts}
  test(draft,exhaustive(draft),i)
}
assert(counts.optimal > 100 && counts.impossible > 100)
console.log(JSON.stringify({seed,random,fixtures:fixtures.length,counts,picks,examined,mutantsRejected:3}))
