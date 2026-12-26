import {readFileSync,statSync} from 'node:fs'
import {solve} from './engine.mjs'
import {examples} from './examples.mjs'
import {fromWif,toWif,sheet,checkDraft,floats} from './draft.mjs'
try{
  const [input='harbor',l,r,format='summary',...extra]=process.argv.slice(2)
  let d
  if(Object.hasOwn(examples,input))d={...examples[input]}
  else{
    if(statSync(input).size>250000)throw Error('size')
    const raw=readFileSync(input,'utf8')
    d=raw.trimStart().startsWith('{')?JSON.parse(raw):fromWif(raw,Number(l),Number(r))
  }
  d={shafts:d.shafts,left:d.left,right:d.right,lifts:d.lifts,threading:d.threading}
  if(l!==undefined)d.left=Number(l)
  if(r!==undefined)d.right=Number(r)
  if(extra.length||!['summary','wif','sheet','json'].includes(format))throw Error('format')
  const result=solve(checkDraft(d)),p=result.plan
  if(format==='json')console.log(JSON.stringify({draft:d,result},null,2))
  else if(format==='summary')console.log(JSON.stringify({status:result.status,distinct:result.distinct,
    picks:d.lifts.length,floats:floats(d),nodes:result.nodes,objective:p?.objective,left:p?.left,right:p?.right},null,2))
  else if(p)process.stdout.write(format==='wif'?toWif(d,p):sheet(d,p))
  if(result.status!=='optimal'){
    console.error(result.status,p?'verified incumbent only':'no plan')
    process.exitCode=result.status==='limit'?3:2
  }
}catch(e){console.error('Rejected:',e instanceof SyntaxError?'JSON':e.code||e.message);process.exitCode=1}
