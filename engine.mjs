// A mask describes raised shafts. Zero denotes a resting foot, never a pedal.
const bits=Array.from({length:256},(_,i)=>i.toString(2).split('1').length-1)
const integer=(x,lo,hi)=>Number.isInteger(x)&&x>=lo&&x<=hi
export function validate(input){
  const {shafts,left,right,lifts}=input??{}
  if(!integer(shafts,2,8)||!integer(left,1,5)||!integer(right,1,5))throw Error('loom')
  if(!Array.isArray(lifts)||!integer(lifts.length,1,512))throw Error('length')
  for(const m of lifts)if(!integer(m,1,(1<<shafts)-2))throw Error('lift')
}
const size=a=>a.reduce((s,m)=>s+bits[m],0)
function first(mask,L,R){
  const i=L.indexOf(mask),j=R.indexOf(mask)
  if(i!==-1)return [i+1,0]
  if(j!==-1)return [0,j+1]
  for(let x=0;x<L.length;x++)for(let y=0;y<R.length;y++)if((L[x]|R[y])===mask)return [x+1,y+1]
  return null
}
function make(d,L,R){
  const mapping=new Map()
  for(const m of new Set(d.lifts)){
    const pick=first(m,L,R)
    if(!pick)return null
    mapping.set(m,pick)
  }
  const presses=d.lifts.map(m=>mapping.get(m).slice())
  return {left:L.slice(),right:R.slice(),presses,
    objective:[presses.filter(([a,b])=>a&&b).length,L.length+R.length,size(L)+size(R)]}
}
export function verify(d,plan){
  validate(d)
  const {left:L,right:R,presses,objective}=plan??{}
  if(![L,R,presses,objective].every(Array.isArray)||L.length>d.left||R.length>d.right||
    presses.length!==d.lifts.length||objective.length!==3)throw Error('shape')
  for(const bank of [L,R]){
    if(new Set(bank).size!==bank.length)throw Error('duplicate')
    for(const m of bank)if(!integer(m,1,(1<<d.shafts)-2))throw Error('tie')
  }
  let paired=0
  for(const [i,pick] of presses.entries()){
    if(!Array.isArray(pick)||pick.length!==2||!integer(pick[0],0,L.length)||!integer(pick[1],0,R.length))throw Error('pedal')
    const [a,b]=pick
    if(((a?L[a-1]:0)|(b?R[b-1]:0))!==d.lifts[i])throw Error('mismatch '+(i+1))
    if(a&&b)paired++
  }
  if([paired,L.length+R.length,size(L)+size(R)].some((v,i)=>v!==objective[i]))throw Error('cost')
  return true
}
function compare(a,b){
  return a[0]-b[0]||a[1]-b[1]||a[2]-b[2]
}
function frequencies(lifts){
  const f=new Map()
  for(const m of lifts)f.set(m,(f.get(m)||0)+1)
  return f
}
// Baseline: install the most frequent complete lifts first, alternating banks.
export function greedy(d){
  validate(d)
  const f=frequencies(d.lifts),L=[],R=[]
  for(const m of [...f.keys()].sort((a,b)=>f.get(b)-f.get(a)||a-b)){
    if(first(m,L,R))continue
    if(L.length===d.left&&R.length===d.right)return null
    if(R.length===d.right||(L.length<d.left&&L.length<=R.length))L.push(m)
    else R.push(m)
  }
  // Upgrade paired picks if this construction left unused treadles.
  for(const m of [...f.keys()].sort((a,b)=>f.get(b)-f.get(a)||bits[a]-bits[b]||a-b)){
    if(L.includes(m)||R.includes(m))continue
    if(L.length<d.left)L.push(m)
    else if(R.length<d.right)R.push(m)
    else break
  }
  return make(d,L,R)
}
function decompositions(m){
  const list=[[m,0],[0,m]]
  for(let a=(m-1)&m;a;a=(a-1)&m){
    // b contains everything missing from a, and may overlap a on a jack loom.
    for(let overlap=(a-1)&a;;overlap=(overlap-1)&a){
      list.push([a,(m^a)|overlap])
      if(!overlap)break
    }
  }
  return list
}
export function solve(d,{limit=90000}={}){
  validate(d)
  if(!integer(limit,1,300000))throw Error('budget')
  const f=frequencies(d.lifts)
  const targets=[...f.keys()].sort((a,b)=>bits[a]-bits[b]||f.get(b)-f.get(a)||a-b)
  const rank=[...targets].sort((a,b)=>f.get(b)-f.get(a)||bits[a]-bits[b]||a-b)
  const options=new Map(), seen=new Set()
  let plan=greedy(d),nodes=0,work=0,stop=false
  const maxWork=limit*40
  const capacity=d.left+d.right
  const floor=rank.slice(capacity).reduce((s,m)=>s+f.get(m),0)
  const report=()=>({status:stop?'limit':plan?'optimal':'impossible',plan,nodes,work,
    distinct:f.size,pairedLowerBound:floor})
  // Zero paired picks requires one dedicated pedal for every distinct lift.
  if(f.size<=capacity){
    plan=make(d,rank.slice(0,d.left),rank.slice(d.left))
    verify(d,plan)
    return report()
  }
  if(f.size>(d.left+1)*(d.right+1)-1)return report()
  function visit(L,R){
    if(++work>maxWork){stop=true;return}
    const a=L.join(','),b=R.join(',')
    const key=d.left===d.right&&a>b?b+'|'+a:a+'|'+b
    if(seen.has(key))return
    if(nodes>=limit){stop=true;return}
    nodes++;seen.add(key)
    const free=capacity-L.length-R.length
    const indirect=rank.filter(m=>!L.includes(m)&&!R.includes(m))
    // Even if every remaining pedal directly covered the most frequent lifts,
    // the others would require both feet.
    let lb=0
    for(let i=free;i<indirect.length;i++)lb+=f.get(indirect[i])
    if(plan&&lb>plan.objective[0])return
    const m=targets.find(t=>!first(t,L,R))
    if(!m){
      const left=L.slice(),right=R.slice()
      // Already feasible. Spend spare slots on the largest independent savings.
      for(const x of indirect.slice(0,free)){
        if(left.length<d.left)left.push(x)
        else right.push(x)
      }
      const next=make(d,left,right)
      if(!plan||compare(next.objective,plan.objective)<0)plan=next
      return
    }
    if(!free)return
    if(!options.has(m))options.set(m,decompositions(m))
    const moves=[]
    for(const [x,y] of options.get(m)){
      if(++work>maxWork){stop=true;return}
      const u=x&&!L.includes(x)?x:0,v=y&&!R.includes(y)?y:0
      if((u&&L.length===d.left)||(v&&R.length===d.right))continue
      moves.push([u,v,(u&&v?100:0)+bits[u]+bits[v]-(f.get(u)||0)-(f.get(v)||0)])
    }
    moves.sort((a,b)=>a[2]-b[2])
    for(const [u,v] of moves){
      visit(u?[...L,u].sort((a,b)=>a-b):L,v?[...R,v].sort((a,b)=>a-b):R)
      if(stop)return
    }
  }
  visit([],[])
  if(plan)verify(d,plan)
  return report()
}
