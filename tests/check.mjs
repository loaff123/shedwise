import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {spawnSync} from 'node:child_process'
import {solve,verify} from '../engine.mjs'
import {examples} from '../examples.mjs'
import {checkDraft,fromWif,toWif,replay,sheet,parseDraft} from '../draft.mjs'
let crossings=0
for(const d of Object.values(examples)){
  const {plan}=solve(d)
  verify(d,plan)
  const wif=toWif(d,plan)
  assert.deepEqual(fromWif('; example\r\n'+wif,d.left,d.right),d)
  assert(sheet(d,plan).includes('L1'))
  assert.equal(replay(d,plan).cells,0)
  crossings+=d.threading.length*d.lifts.length
}
const a=examples.harbor
const solved=solve(a)
assert.deepEqual(solved.plan.objective,[8,6,12])
assert.equal(solve({...a,left:2,right:2}).status,'impossible')
assert.equal(solve(a,{limit:1}).status,'limit')
assert.equal(solve({shafts:8,left:5,right:5,lifts:[127,191,223,239,247,251,253,254,126,125]}).status,'optimal')
for(const patch of [{shafts:0},{lifts:[0]},{lifts:[15]},{lifts:[1.5]},{threading:[1,2]},{threading:[0,1,2,3,4]},
  {left:0},{right:6},{lifts:Array(513).fill(1)}])assert.throws(()=>checkDraft({...a,...patch}))
assert.throws(()=>parseDraft(4,3,3,'1,,2,3,4','1,3'))
assert.throws(()=>parseDraft(4,3,3,'1,2,3,4','1,,3'))
const wif=toWif(a,solved.plan)
for(const broken of ['Rising Shed=false','THREADING=false','WEAVING=false','LIFTPLAN=true','Shafts=9','Threads=0']){
  const key=broken.split('=')[0]
  const altered=key==='LIFTPLAN'?wif.replace('WARP=true','WARP=true\r\n'+broken):wif.replace(new RegExp(key+'=[^\\r\\n]+'),broken)
  assert.throws(()=>fromWif(altered,3,3))
}
const example=readFileSync(new URL('../sampler.wif',import.meta.url),'utf8')
assert.deepEqual(fromWif(example,3,3),a)
const merged=wif.replace('[CONTENTS]','[CONTENTS]\r\nLIFTPLAN=true')+'\r\n[LIFTPLAN]\r\n'+example.split('[LIFTPLAN]')[1].trimStart()
assert.deepEqual(fromWif(merged,3,3),a)
assert.throws(()=>fromWif(merged.replace('[LIFTPLAN]\r\n1=1,3','[LIFTPLAN]\r\n1=1,4'),3,3),/conflict/)
const damaged=structuredClone(solved.plan)
damaged.right[0]^=1
assert(replay(a,damaged).cells>0)
assert.throws(()=>toWif(a,damaged),/mismatch/)
const invalid=spawnSync(process.execPath,[fileURLToPath(new URL('../cli.mjs',import.meta.url)),
  fileURLToPath(new URL('bad.wif',import.meta.url)),'3','3'])
assert.equal(invalid.status,1);assert.match(String(invalid.stderr),/rising/)
console.log({crossings,wrongAfterFault:replay(a,damaged).cells,status:'ok'})

import {floats} from '../draft.mjs'
const seam=floats({threading:[1,2],lifts:[1,1,2,2,1,1]})
assert.equal(seam.warp,4);assert.equal(seam.weft,1)
assert.deepEqual(floats({threading:[1,2,3],lifts:[1,2]}).unbound,[3])
let seed=817263
const next=n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return Math.floor(seed*n/2**32)}
function runLength(row,wrap){
  let best=0
  for(let i=0;i<row.length;i++){
    let j=i
    while(j<i+row.length&&(wrap||j<row.length)&&row[j%row.length]===row[i])j++
    best=Math.max(best,j-i)
  }
  return best
}
for(let k=0;k<300;k++){
  const threading=[1,2,3,4,...Array.from({length:next(30)},()=>next(4)+1)]
  const lifts=Array.from({length:1+next(30)},()=>next(14)+1)
  const actual=floats({threading,lifts})
  const weave=lifts.map(mask=>threading.map(i=>!!(mask&(1<<(i-1)))))
  const r=Math.max(...weave.map(row=>runLength(row,false)))
  const c=Math.max(...threading.map((_,j)=>runLength(weave.map(row=>row[j]),true)))
  assert.equal(actual.weft,r)
  assert.equal(actual.warp,c===lifts.length?null:c)
}
console.log('300 float checks and seam cases passed')
