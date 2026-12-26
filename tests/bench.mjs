import {solve,greedy,verify} from '../engine.mjs'
import {examples} from '../examples.mjs'
import {cpus} from 'node:os'
import assert from 'node:assert/strict'
const seed=380927
let state=seed
const rand=n=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return Math.floor(n*state/2**32)}
// Single shaft per pedal. Each shaft can be on one or both banks.
// A direct solution can never realise a three-shaft lift with two feet.
function direct(d){
  const unique=[...new Set(d.lifts)]
  if(unique.some(x=>x.toString(2).split('1').length>3))return false
  for(let L=0;L<1<<d.shafts;L++)for(let R=0;R<1<<d.shafts;R++){
    if(L.toString(2).split('1').length-1>d.left||R.toString(2).split('1').length-1>d.right)continue
    if(unique.every(m=>{
      if(!(m&(m-1)))return !!(m&(L|R))
      const a=m&-m,b=m^a
      return ((a&L)&&(b&R))||((a&R)&&(b&L))
    }))return true
  }
  return false
}
const cases=[]
function test(d){
  const a=solve(d),g=greedy(d),single=a.distinct<=d.left+d.right,oneShaft=direct(d)
  assert.notEqual(a.status,'limit')
  if(a.plan)verify(d,a.plan)
  if(g){verify(d,g);assert(a.plan.objective[0]<=g.objective[0])}
  if(single||g||oneShaft)assert(a.plan)
  cases.push({lifts:d.lifts,left:d.left,right:d.right,single,oneShaft,greedy:g?.objective??null,
    exact:a.plan?.objective??null,states:a.nodes})
}
for(let i=0;i<240;i++){
  const pool=Array.from({length:14},(_,j)=>j+1)
  const kinds=4+rand(9)
  const lifts=Array.from({length:kinds},()=>pool.splice(rand(pool.length),1)[0])
  for(let j=0;j<20;j++)lifts.push(lifts[rand(kinds)])
  test({shafts:4,left:2+rand(2),right:2+rand(2),lifts})
}
const summary={}
for(const name of ['single','oneShaft','greedy','exact'])summary[name]=cases.filter(r=>r[name]).length
summary.strictlyFewerPairedThanGreedy=cases.filter(x=>x.greedy&&x.exact[0]<x.greedy[0]).length
const records={}
for(const [name,d] of Object.entries(examples)){
  const r=solve(d)
  assert.equal(r.status,'optimal');verify(d,r.plan)
  records[name]={single:r.distinct<=d.left+d.right,direct:direct(d),greedy:greedy(d)?.objective??null,result:r}
}
function bench(d,fn){
  const times=[]
  for(let i=0;i<36;i++){
    const start=performance.now()
    fn(d)
    const elapsed=performance.now()-start
    if(i>=6)times.push(elapsed)
  }
  const sorted=times.slice().sort((a,b)=>a-b)
  return {median:(sorted[14]+sorted[15])/2,p95:sorted[28],times}
}
const timing={exact:bench(examples.harbor,solve),greedy:bench(examples.harbor,greedy),direct:bench(examples.harbor,direct)}
assert(timing.exact.p95<1000)
const long={...examples.harbor,lifts:Array.from({length:512},(_,i)=>examples.harbor.lifts[i%44])}
const r=solve(long);assert.equal(r.status,'optimal');verify(long,r.plan)
timing.long=bench(long,solve)
const hard={shafts:8,left:4,right:4,lifts:[15,23,27,29,30,45,46,54,57,58,60]}
const limited=solve(hard)
assert.equal(limited.status,'limit')
if(limited.plan)verify(hard,limited.plan)
console.error(summary,timing.exact.p95,timing.long.p95)
console.log(JSON.stringify({seed,environment:{node:process.version,cpu:cpus()[0].model,platform:process.platform},
  summary,timing,records,hard,limited,cases},null,2))

import {readFileSync} from 'node:fs'
if(process.argv.includes("--record"))process.exit(0)
const recorded=JSON.parse(readFileSync(new URL('../results.json',import.meta.url)))
assert.deepEqual({summary,records,hard,limited,cases},{summary:recorded.summary,records:recorded.records,hard:recorded.hard,limited:recorded.limited,cases:recorded.cases})
