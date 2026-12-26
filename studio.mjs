import {examples} from './examples.mjs'
import {parseDraft,fromWif,toWif,sheet,shafts,replay,floats} from './draft.mjs'
import {draw} from './fabric.mjs'
const $=id=>document.getElementById(id)
const words={
 tag:['Weaving workshop / Jack loom','手织工坊 / 上升式织机'],
 title:['Fit the draft to your loom','让织谱适配你的织机'],
 intro:['Plan one treadle per foot and check every crossing before tying up.','每只脚最多踩一块踏板，系绳前核对所有经纬交点。'],
 sheet:['↓  Tie sheet','↓  系绳清单'],save:['↓  Save WIF','↓  保存 WIF'],pattern:['Draft','织谱'],
 left:['Left pedals','左侧踏板数'],right:['Right pedals','右侧踏板数'],upload:['Open WIF','打开 WIF'],
 edit:['Edit threading & lifts','编辑穿综与提综'],shafts:['Shaft count','综框数'],thread:['Threading · one shaft per end','穿综 · 每根经线一个综框'],
 lifts:['Raised shafts · one pick per line','提综 · 每行一次投纬'],
 hint:['Use shaft numbers separated by commas or spaces. Include every shaft in the threading. Changes take effect on Apply.','综框编号用逗号或空格分开。穿综必须包含全部综框。点击应用后生效。'],
 apply:['Apply draft','应用织谱'],reset:['Discard edits','放弃编辑'],
 distinct:['Distinct lifts','不同开口'],pedals:['Pedals used','已用踏板'],paired:['Two-foot picks','双脚投纬'],cords:['Tie cords','系绳数'],
 cloth:['Drawdown','组织图'],warp:['Warp above','经线在上'],weft:['Weft above','纬线在上'],wrong:['Mismatch','不符'],
 view:['End 1 starts at left. Pick 1 is at the top. Select a row here or use the pick slider.','经线从左至右，投纬从上至下。点选一行或拖动投纬滑块。'],
 tie:['Tie-up','踏板系绳'],restore:['Restore','复原'],
 test:['Rows are shafts. Columns are pedals. Toggle a cord to see where the fabric changes.','行表示综框，列表示踏板。点击切换系绳，查看织物变化。'],
 find:['Go to first mismatch','定位首个错误'],pick:['Pick','投纬'],footL:['Left foot','左脚'],footR:['Right foot','右脚'],
 prev:['Previous pick','上一次投纬'],next:['Next pick','下一次投纬'],rest:['Rest','松开'],
 method:['Method, WIF support & limits','方法、WIF 支持与限制'],
 rules:['The search minimises two-foot picks across this sequence, then the pedal count, then the cord count. Two pedals may share a shaft. The idealised lift is their union. Left and right are fixed banks. Numbers follow file order, with the left bank first.','按实际顺序先最小化双脚同时踩的次数，再最小化踏板数和系绳数。两块踏板可共用综框，提升的综框取并集。左右踏板分区固定，文件编号先左后右。'],
 limits:['2–8 shafts, 1–5 pedals per foot, 2–512 ends and 1–512 picks. Allow up to 90,000 states. A stopped search cannot prove optimality or impossibility. Manual changes are for comparison. Restore the plan to export.','支持 2–8 个综框，每侧 1–5 块踏板，2–512 根经线及 1–512 次投纬。最多搜索 90,000 个状态。提前停止时无法证明最优或无解。手动改绳仅用于比较，复原后可导出。'],
 format:['Open WIF 1.1 up to 250 KB with explicit rising shed, one shaft per end and complete numbered liftplan or tie-up and treadling. Only structure is kept. Colours are replaced, notes and yarn settings discarded. File processing stays in the browser.','导入 250 KB 以内、明确上升开口的 WIF 1.1。每根经线穿一个综框，须有完整编号的提综表或系绳与踏法表。仅保留结构，颜色会替换，备注和纱线设置不保留。文件在浏览器本地处理。'],
 sample:['Example liftplan · WIF','示例提综表 · WIF'],
 safety:['For independent rising-shed jack looms only. Check clearances, floats and actual sheds by hand. This model does not cover countermarch or counterbalance mechanisms.','仅用于独立上升开口的 Jack 式织机。请上机检查间距、浮长和实际开口。不适用于对向式或平衡式织机。'],
 harbor:['Harbour · 4 shafts','海港 · 四综'],eight:['Lattice · 8 shafts','格窗 · 八综'],tide:['Tide · 8 shafts','潮汐 · 八综'],triangle:['Steps · 3 shafts','阶梯 · 三综'],custom:['Your draft','自定义织谱'],
 invalid:['Draft rejected. Check the shaft numbers, counts and WIF requirements. The last applied draft is unchanged.','输入无效，请检查综框编号、数量和 WIF 要求。已应用的织谱保持不变。'],
 wait:['Checking pedal combinations…','正在检查踏板组合…'],optimal:['Optimal tie-up','最优系绳方案'],impossible:['No fit. Try more pedals.','无可行方案，请增加踏板。'],
 limit:['Search stopped. No proof of feasibility or impossibility.','搜索达到上限，无法判定是否有解。'],
 incumbent:['Verified fit. Search stopped before proving optimality.','方案通过重放验证，搜索达到上限，未证明最优。'],
 failed:['Computation unavailable. Check the local static server.','无法计算，请检查本地静态服务。'],
 edited:['Test change · restore to export','试改中 · 复原后可导出']
}
let fileSequence=0,detail=false,viewStart=0,viewLength=0,zh=0,key='harbor',draft=structuredClone(examples.harbor),custom,answer,model,audit,worker,revision=0,pick=0,issue='',edited=false
const t=k=>words[k][zh]
const ids=['left','right']
const label=(side,j)=>(side==='left'?'L':'R')+(j+1)
const options=(a,b)=>Array.from({length:b-a+1},(_,i)=>new Option(i+a,String(i+a)))
for(const id of ids)$(id).replaceChildren(...options(1,5))
$('shaftCount').replaceChildren(...options(2,8))
function locale(){
  document.documentElement.lang=zh?'zh-CN':'en'
  $('lang').textContent=zh?'English':'简体中文'
  for(const el of document.querySelectorAll('[data-k]'))el.textContent=t(el.dataset.k)
  for(const id of ['prev','next'])$(id).setAttribute('aria-label',t(id))
  $('preset').replaceChildren(...[...Object.keys(examples),...(custom?['custom']:[])].map(k=>new Option(t(k),k)))
  $('preset').value=key
}
function fill(){
  $('shaftCount').value=draft.shafts
  $('thread').value=draft.threading.join(' ')
  $('lifts').value=draft.lifts.map(m=>shafts(m).join(',')).join('\n')
}
function run(d,k){
  revision++;detail=false;$('shift').value=0
  const id=revision
  worker?.terminate();issue='';draft=structuredClone(d);key=k
  if(k==='custom')custom=structuredClone(draft)
  for(const side of ids)$(side).value=draft[side]
  answer=model=audit=null;edited=false;pick=0
  locale();fill();render()
  try{
    worker=new Worker('./worker.mjs',{type:'module'})
    worker.onmessage=({data})=>{
      if(revision!==id)return
      worker.terminate()
      if(data.error){issue='failed';render();return}
      answer=data;model=structuredClone(data.plan)
      render()
    }
    worker.onerror=()=>{if(revision===id){issue='failed';render()}}
    worker.postMessage(draft)
  }catch{issue='failed';render()}
}
function message(){
  $('error').textContent=issue?t(issue):''
  const status=$('status')
  status.dataset.type=!answer||answer.status==='optimal'&&!edited?'ok':'warn'
  if(!answer){status.textContent=issue==='failed'?'':t('wait');return}
  const cap=(draft.left+1)*(draft.right+1)-1
  const suffix=answer.distinct>cap?(zh?'需要 '+answer.distinct+' 种开口，最多只能组合出 '+cap+' 种。':
    answer.distinct+' lifts requested, at most '+cap+' combinations.'):
    (zh?answer.nodes+' 个搜索状态 · 双脚次数下界 '+answer.pairedLowerBound:
    answer.nodes+' states checked · Lower bound of '+answer.pairedLowerBound+' two-foot picks')
  status.textContent=edited?t('edited'):t(answer.status==='limit'&&model?'incumbent':answer.status)+' · '+suffix
}
function render(){
  $('work').hidden=!model
  $('sheet').disabled=$('save').disabled=!model||edited
  message()
  if(!model)return
  $('unique').textContent=answer.distinct
  $('used').textContent=model.objective[1]+' / '+(draft.left+draft.right)
  $('pair').textContent=model.objective[0]+' / '+draft.lifts.length
  $('size').textContent=draft.threading.length+' × '+draft.lifts.length
  $('step').max=draft.lifts.length
  $('magnifier').hidden=Math.max(draft.threading.length,draft.lifts.length)<=48
  $('shift').max=Math.max(0,draft.threading.length-48)
  const grid=$('matrix')
  grid.replaceChildren()
  const columns=ids.flatMap(side=>model[side].map((m,j)=>({side,j})))
  grid.style.gridTemplateColumns='24px repeat('+columns.length+', minmax(0, 46px))'
  grid.append(document.createElement('span'))
  for(const {side,j} of columns){
    const h=document.createElement('span');h.textContent=label(side,j);h.id=h.textContent;grid.append(h)
  }
  for(let i=draft.shafts;i>0;i--){
    const h=document.createElement('span');h.textContent=i;grid.append(h)
    for(const {side,j} of columns){
      const b=document.createElement('button')
      b.dataset.side=side;b.dataset.index=j;b.dataset.bit=1<<(i-1)
      b.setAttribute('aria-label',label(side,j)+(zh?' 综框 ':' shaft ')+i)
      b.textContent='●'
      b.onclick=()=>{model[side][j]^=Number(b.dataset.bit);refresh()}
      grid.append(b)
    }
  }
  refresh()
}
function refresh(){
  let cords=0
  edited=false
  for(const b of $('matrix').querySelectorAll('button')){
    const {side,index,bit}=b.dataset
    const on=!!(model[side][index]&bit)
    if(on)cords++
    const changed=!!((model[side][index]^answer.plan[side][index])&bit)
    edited||=changed
    b.dataset.edit=changed
    b.setAttribute('aria-pressed',on)
  }
  message();$('cord').textContent=cords
  $('sheet').disabled=$('save').disabled=edited
  $('restore').disabled=!edited
  audit=replay(draft,model)
  $('find').hidden=!audit.cells
  $('audit').dataset.type=audit.cells?'warn':'ok'
  const count=draft.threading.length*draft.lifts.length
  $('audit').textContent=audit.cells?(zh?audit.wrong.length+' 次投纬有误，影响 '+audit.cells+' 个交点':
    audit.cells+' mismatched crossings across '+audit.wrong.length+' picks'):(zh?'全部 '+count+' 个经纬交点一致':'All '+count+' crossings match the draft')
  const stats=floats(draft,audit.reconstructed)
  $('floats').textContent=(zh?'双面最长浮长 · 经 ':'Longest floats · Warp ')+(stats.warp??'∞')+
    (zh?' / 纬 ':' / Weft ')+stats.weft+(zh?'。沿投纬方向循环，布边不相连。':' · Both faces, repeating picks only.')
  $('unbound').textContent=stats.unbound.length?(zh?'未交织的综框，请复查织谱。编号 ':'Unbound warp. Check shafts ')+stats.unbound.join(', '):''
  select(pick)
}
function select(i){
  pick=Math.max(0,Math.min(draft.lifts.length-1,i))
  $('step').value=pick+1
  $('pick').textContent=t('pick')+' '+(pick+1)+' / '+draft.lifts.length
  $('prev').disabled=!pick;$('next').disabled=pick===draft.lifts.length-1
  const [l,r]=model.presses[pick]
  $('footL').textContent=l?'L'+l:t('rest')
  $('footR').textContent=r?'R'+r:t('rest')
  for(const h of $('matrix').querySelectorAll('span[id]'))h.dataset.on=h.id==='L'+l||h.id==='R'+r
  const actual=shafts(audit.reconstructed[pick]).join(', ')||'∅'
  $('up').textContent=(zh?'目标综框 ':'Target ')+shafts(draft.lifts[pick]).join(', ')+(zh?' · 实际提升 ':' · Raised ')+actual
  $('fabric').setAttribute('aria-label',$('pick').textContent+' · '+$('up').textContent)
  const lo=detail?Number($('shift').value):0
  const hi=detail?Math.min(lo+48,draft.threading.length):draft.threading.length
  viewStart=detail?Math.max(0,Math.min(pick-24,draft.lifts.length-48)):0
  viewLength=detail?Math.min(48,draft.lifts.length):draft.lifts.length
  $('zoom').textContent=detail?(zh?'查看全图':'Overview'):(zh?'查看局部（最多 48 × 48）':'Inspect up to 48 × 48')
  $('window').hidden=!detail
  $('shift').hidden=hi-lo===draft.threading.length
  $('ends').textContent=(zh?'经线 ':'Ends ')+(lo+1)+'–'+hi+' · '+t('pick')+' '+(viewStart+1)+'–'+(viewStart+viewLength)
  draw($('fabric'),draft,audit.reconstructed,pick,lo,hi,viewStart,viewLength)
}
$('preset').onchange=()=>{
  const k=$('preset').value
  run(k==='custom'?custom:examples[k],k)
}
for(const side of ids)$(side).onchange=()=>{
  const fields=[$('shaftCount').value,$('thread').value,$('lifts').value]
  run({...draft,[side]:Number($(side).value)},key)
  ;[$('shaftCount').value,$('thread').value,$('lifts').value]=fields
}
$('apply').onclick=()=>{
  try{
    const d=parseDraft(Number($('shaftCount').value),draft.left,draft.right,$('thread').value,$('lifts').value)
    run(d,'custom');$('editor').open=false
  }catch{issue='invalid';message()}
}
$('reset').onclick=()=>{if(issue==='invalid')issue='';fill();message()}
$('upload').onclick=()=>$('file').click()
$('file').onchange=async()=>{
  const f=$('file').files[0];$('file').value=''
  if(!f)return
  const id=revision,sequence=++fileSequence
  try{
    if(f.size>250000)throw Error()
    const text=await f.text()
    if(id===revision&&sequence===fileSequence)run(fromWif(text,draft.left,draft.right),'custom')
  }catch{if(id===revision&&sequence===fileSequence){issue='invalid';message()}}
}
$('lang').onclick=()=>{zh=1-zh;locale();render()}
$('restore').onclick=()=>{model=structuredClone(answer.plan);refresh()}
$('find').onclick=()=>select(audit.wrong[0])
$('step').oninput=()=>select(Number($('step').value)-1)
$('prev').onclick=()=>select(pick-1)
$('next').onclick=()=>select(pick+1)
$('zoom').onclick=()=>{detail=!detail;select(pick)}
$('shift').oninput=()=>select(pick)
$('fabric').onclick=e=>select(viewStart+Math.floor(e.offsetY/$('fabric').clientHeight*viewLength))
new ResizeObserver(()=>{if(model&&audit)select(pick)}).observe($('fabric'))
function download(name,data){
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([data],{type:'text/plain;charset=utf-8'}))
  a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
$('save').onclick=()=>download('shedwise.wif',toWif(draft,model))
$('sheet').onclick=()=>download('shedwise.txt',sheet(draft,model,zh))
run(draft,key)
