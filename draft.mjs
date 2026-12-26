import {validate,verify} from './engine.mjs'
export const shafts=mask=>Array.from({length:8},(_,i)=>i+1).filter(i=>mask&(1<<(i-1)))
function number(v,max){
  if(!/^[1-9]\d*$/.test(v)||Number(v)>max)throw Error('number')
  return Number(v)
}
function list(text,max){
  if(/,\s*,/.test(text))throw Error('cell')
  const values=text.trim().split(/[, \t]+/).map(x=>number(x,max))
  if(new Set(values).size!==values.length)throw Error('duplicate')
  return values
}
const mask=xs=>xs.reduce((m,i)=>m|(1<<(i-1)),0)
export function checkDraft(d){
  validate(d)
  if(!Array.isArray(d.threading)||d.threading.length<2||d.threading.length>512)throw Error('warp')
  for(const s of d.threading)if(!Number.isInteger(s)||s<1||s>d.shafts)throw Error('shaft')
  if(new Set(d.threading).size!==d.shafts)throw Error('unused')
  return d
}
export function parseDraft(n,left,right,threading,rows){
  if(/,\s*,/.test(threading))throw Error('cell')
  if(threading.length>10000||rows.length>30000)throw Error('size')
  return checkDraft({shafts:n,left,right,threading:threading.trim().split(/[,\s]+/).map(v=>number(v,n)),
    lifts:rows.trim().split(/\r?\n/).map(v=>mask(list(v,n)))})
}
export function toWif(d,plan){
  checkDraft(d);verify(d,plan)
  const pedals=[...plan.left,...plan.right]
  const out=['[WIF]','Version=1.1','Date=12/26/2026','Developers=wif@mhsoft.com','Source Program=Shedwise','Source Version=0.1.0','',
    '[CONTENTS]','WEAVING=true','WARP=true','WEFT=true','THREADING=true','TIEUP=true','TREADLING=true',
    'COLOR PALETTE=true','COLOR TABLE=true','',
    '[WEAVING]','Shafts='+d.shafts,'Treadles='+pedals.length,'Rising Shed=true','',
    '[COLOR PALETTE]','Entries=2','Range=0,255','Form=RGB','',
    '[COLOR TABLE]','1=30,73,92','2=238,181,98','',
    '[WARP]','Threads='+d.threading.length,'Color=1','Units=centimeters','',
    '[WEFT]','Threads='+d.lifts.length,'Color=2','Units=centimeters','']
  function rows(name,items){out.push('['+name+']',...items.map((v,i)=>(i+1)+'='+v),'')}
  rows('THREADING',d.threading)
  rows('TIEUP',pedals.map(shafts))
  rows('TREADLING',plan.presses.map(([a,b])=>[a,b?plan.left.length+b:0].filter(Boolean)))
  return out.join('\r\n')
}
// A structural subset only. Reject ambiguous or unsupported drafts before solving.
export function fromWif(text,left,right){
  if(typeof text!=='string'||text.length>250000)throw Error('size')
  const sections=new Map()
  let section=null
  for(const raw of text.replace(/^\uFEFF/,'').split(/\r?\n/)){
    const line=raw.trim()
    if(!line||line.startsWith(';'))continue
    if(/^\[[^\]]+\]$/.test(line)){
      const key=line.slice(1,-1).toUpperCase()
      if(sections.has(key))throw Error('section')
      section=new Map();sections.set(key,section)
    }else{
      const pos=line.indexOf('=')
      if(!section||pos<1)throw Error('line')
      const key=line.slice(0,pos).trim().toUpperCase()
      if(section.has(key))throw Error('duplicate')
      section.set(key,line.slice(pos+1).trim())
    }
  }
  const get=(s,k)=>sections.get(s)?.get(k)
  if(get('WIF','VERSION')!=='1.1'||!/^(true|1|yes|on)$/i.test(get('WEAVING','RISING SHED')))throw Error('rising')
  for(const s of ['WEAVING','WARP','WEFT','THREADING','TIEUP','TREADLING','LIFTPLAN']){
    const declared=get('CONTENTS',s)
    if(declared!==undefined&&!/^(true|false|0|1|on|off|yes|no)$/i.test(declared))throw Error('table')
    if(sections.has(s)!==/^(true|1|yes|on)$/i.test(declared))throw Error('table')
  }
  const n=number(get('WEAVING','SHAFTS'),8),w=number(get('WARP','THREADS'),512),h=number(get('WEFT','THREADS'),512)
  function read(name,len,fn){
    const table=sections.get(name)
    if(table?.size!==len||!/^(true|1|yes|on)$/i.test(get('CONTENTS',name)))throw Error('table')
    return Array.from({length:len},(_,i)=>{
      const v=table.get(String(i+1))
      if(!v||!/^\d+(?:\s*,\s*\d+)*$/.test(v))throw Error('cell')
      return fn(v)
    })
  }
  const threading=read('THREADING',w,v=>number(v,n))
  let lifts
  if(sections.has('LIFTPLAN'))lifts=read('LIFTPLAN',h,v=>mask(list(v,n)))
  if(sections.has('TIEUP')||sections.has('TREADLING')){
    const count=number(get('WEAVING','TREADLES'),64)
    const tie=read('TIEUP',count,v=>mask(list(v,n)))
    const derived=read('TREADLING',h,v=>list(v,count).reduce((m,p)=>m|tie[p-1],0))
    if(lifts&&derived.some((m,i)=>m!==lifts[i]))throw Error('conflict')
    lifts=derived
  }
  return checkDraft({shafts:n,left,right,threading,lifts})
}
export function replay(d,plan){
  const reconstructed=plan.presses.map(([a,b])=>(a?plan.left[a-1]:0)|(b?plan.right[b-1]:0))
  const wrong=[]
  let cells=0
  for(let i=0;i<d.lifts.length;i++){
    const diff=d.lifts[i]^reconstructed[i]
    if(diff)wrong.push(i)
    for(const s of d.threading)if(diff&(1<<(s-1)))cells++
  }
  return {wrong,cells,reconstructed}
}
export function sheet(d,plan,zh=false){
  checkDraft(d);verify(d,plan)
  const {warp,weft,unbound}=floats(d)
  const lines=zh?['Shedwise / 仅限独立上升开口 Jack 式织机','织造前请上机检查开口。','',
    '穿综顺序（按 WIF 经线编号）',d.threading.join(' '),'','踏板 / WIF 编号 / 综框']:
    ['Shedwise / Rising-shed jack loom only','Check the shed by hand before weaving.','',
    'Threading in WIF end order',d.threading.join(' '),'','Pedal / WIF number / shafts']
  for(const bank of ['left','right'])plan[bank].forEach((m,i)=>lines.push(
    (bank==='left'?'L':'R')+(i+1)+' / '+(i+1+(bank==='left'?0:plan.left.length))+' / '+shafts(m).join(' ')))
  lines.push('',zh?'投纬 | 左脚 | 右脚 | 提升综框':'Pick | Left | Right | Raised shafts')
  plan.presses.forEach(([a,b],i)=>lines.push([i+1,a?'L'+a:'-',b?'R'+b:'-',shafts(d.lifts[i]).join(' ')].join(' | ')))
  lines.push('',zh?'最长浮长（双面，沿投纬顺序循环）':'Longest floats (both faces, repeating picks)',
    (zh?'经浮长 ':'Warp ')+(warp??'∞')+(zh?' · 纬浮长 ':' · Weft ')+weft)
  if(unbound.length)lines.push((zh?'警告，未交织的综框 ':'Warning, unbound shafts ')+unbound.join(', '))
  return lines.join('\n')+'\n'
}

// Both faces count. Picks repeat vertically. Selvages at either side do not meet.
export function floats(d,lifts=d.lifts){
  const n=lifts.length
  let warp=0,weft=0,warpEnd=0,weftPick=0
  const unbound=[]
  for(const shaft of new Set(d.threading)){
    const bit=1<<(shaft-1)
    let tail=0,longest=0,prev
    for(const m of lifts){
      const state=m&bit
      tail=state===prev?tail+1:1
      longest=Math.max(longest,tail)
      prev=state
    }
    if(longest===n){unbound.push(shaft);continue}
    let first=1
    while(first<n&&(lifts[first]&bit)===(lifts[0]&bit))first++
    if((lifts[0]&bit)===prev)longest=Math.max(longest,first+tail)
    if(longest>warp){warp=longest;warpEnd=d.threading.indexOf(shaft)+1}
  }
  for(let i=0;i<n;i++){
    let run=0,prev
    for(const shaft of d.threading){
      const state=(lifts[i]>>(shaft-1))&1
      run=state===prev?run+1:1
      if(run>weft){weft=run;weftPick=i+1}
      prev=state
    }
  }
  return {warp:unbound.length?null:warp,warpEnd:unbound.length?null:warpEnd,weft,weftPick,unbound}
}
