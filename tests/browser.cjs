const {chromium}=require('playwright')
const axe=require('axe-core')
const assert=require('node:assert/strict')
const {createServer}=require('node:http')
const {readFileSync,writeFileSync}=require('node:fs')
const path=require('node:path')
const root=path.resolve(__dirname,'..')
const types={html:'text/html',css:'text/css',mjs:'text/javascript',wif:'text/plain'}
const files=['index.html','style.css','studio.mjs','engine.mjs','examples.mjs','draft.mjs','fabric.mjs','worker.mjs','sampler.wif']
const server=createServer((req,res)=>{
  const key=req.url.slice('/shedwise/'.length)||'index.html'
  if(!req.url.startsWith('/shedwise/')||!files.includes(key))return res.writeHead(404).end()
  res.setHeader('Content-Type',types[key.split('.').at(-1)])
  res.end(readFileSync(path.join(root,key)))
})
async function run(browser,url,width){
  const {fromWif}=await import('../draft.mjs')
  const {examples}=await import('../examples.mjs')
  const p=await browser.newPage({viewport:{width,height:width===390?844:940},isMobile:width===390})
  p.setDefaultTimeout(7500)
  const errors=[],requests=[]
  p.on('pageerror',e=>errors.push(e.stack))
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  p.on('requestfailed',r=>errors.push([r.url(),r.failure()]))
  p.on('request',r=>requests.push([r.url(),r.method()]))
  p.on('response',r=>{if(!r.ok()&&r.status()!==304)errors.push([r.status(),r.url()])})
  const idle=()=>p.waitForFunction(()=>!document.querySelector('#save').disabled)
  const fits=async()=>assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  const shot=async tag=>{if(process.env.CAPTURE)await p.screenshot({path:path.join(process.env.CAPTURE,width+tag+'.png'),fullPage:true})}
  const download=async id=>{
    const wait=p.waitForEvent('download')
    await p.click('#'+id)
    return readFileSync(await (await wait).path(),'utf8')
  }
  const input=async text=>p.setInputFiles('#file',{name:'local.wif',mimeType:'text/plain',buffer:Buffer.from(text)})
  const text=id=>p.textContent('#'+id)
  try{
    await p.goto(url);await idle();await fits()
    assert.equal(await text('pair'),'8 / 44')
    assert.equal(await text('used'),'6 / 6')
    assert.match(await text('audit'),/2112/)
    await p.evaluate(()=>{
      const canvas=document.querySelector('#fabric')
      canvas.parentElement.hidden=true
      document.querySelector('#next').click()
      canvas.parentElement.hidden=false
      document.querySelector('#prev').click()
    })
    assert(await p.evaluate(()=>{
      const canvas=document.querySelector('#fabric')
      return canvas.width>0&&canvas.height>0&&canvas.getContext('2d').getImageData(8,8,1,1).data[3]===255
    }))
    await shot('-sample')
    await p.evaluate(axe.source)
    const audit=()=>p.evaluate(async()=>(await window.axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa']}})).violations.map(v=>[v.id,v.nodes.map(n=>n.target)]))
    const problems=await audit()
    const wif=await download('save')
    assert.deepEqual(fromWif(wif,3,3),examples.harbor)
    assert.match(await text("floats"),/Warp 5 .* Weft 5/)
    if(process.env.CAPTURE){
      writeFileSync(path.join(process.env.CAPTURE,width+'.wif'),wif)
      writeFileSync(path.join(process.env.CAPTURE,width+'.json'),JSON.stringify({draft:examples.harbor}))
    }
    assert.match(await download('sheet'),/44 \| /)
    await p.focus('#step');await p.keyboard.press('ArrowRight')
    assert.equal(await p.inputValue('#step'),'2')
    await p.focus('[aria-label="R1 shaft 1"]');await p.keyboard.press('Space')
    assert.match(await text('audit'),/64 mismatched/)
    assert(await p.isDisabled('#save'));assert(await p.isDisabled('#sheet'))
    await p.click('#find')
    assert.equal(await p.inputValue('#step'),'8')
    await p.click('#lang')
    assert.equal(await p.getAttribute('html','lang'),'zh-CN')
    assert.match(await text('audit'),/64/)
    await fits();await shot('-fault')
    problems.push(...await audit())
    await p.click('#restore');await idle()
    await p.click('#lang')
    await p.selectOption('#left','2');await p.waitForFunction(()=>!document.querySelector('#status').textContent.includes('Checking'))
    await p.selectOption('#right','2')
    await p.waitForFunction(()=>document.querySelector('#status').textContent.includes('8 combinations'))
    assert(await p.isDisabled('#save'));assert(!await p.isVisible('#work'))
    await p.selectOption("#preset","tide");await idle();await fits()
    assert.equal(await text("pair"),"12 / 42")
    assert.deepEqual(fromWif(await download("save"),5,5),examples.tide)
    await p.selectOption('#preset','eight');await idle()
    assert.equal(await text('pair'),'16 / 32');await fits()
    await p.click('#editor summary')
    await p.fill('#lifts','1,1')
    await p.click('#apply');await p.waitForSelector('#error:visible')
    assert.equal(await text('pair'),'16 / 32')
    await p.click('#reset')
    await p.fill('#lifts','1,3\n2,4\n5,7\n6,8')
    await p.click('#apply');await idle()
    assert.equal(await text('pair'),'0 / 4')
    // Hold the first file open until the next file has already failed validation.
    await p.evaluate(()=>{
      const original=File.prototype.text
      File.prototype.text=function(){
        File.prototype.text=original
        return new Promise(resolve=>{window.releaseRead=()=>resolve(original.call(this))})
      }
    })
    await input(wif)
    await input(wif.replace('Rising Shed=true','Rising Shed=false'))
    await p.waitForSelector('#error:visible')
    await p.evaluate(()=>window.releaseRead())
    await p.waitForTimeout(150)
    assert.equal(await text('pair'),'0 / 4')
    assert(await p.isVisible('#error'))
    await input(wif)
    await p.waitForFunction(()=>document.querySelector('#audit').innerText.includes('2112'))
    await idle()
    assert.equal(await text('pair'),'4 / 44')
    await p.click('#editor summary')
    await p.fill('#thread',Array(128).fill('1 2 3 4').join(' '))
    await p.fill('#lifts',Array(256).fill('1,3\n2,4').join('\n'))
    await p.click('#apply');await idle()
    assert.match(await text('audit'),/262144/)
    await p.click('#zoom')
    await p.focus('#step');await p.keyboard.press('End')
    await p.focus('#shift');await p.keyboard.press('End')
    assert.equal(await text('ends'),'Ends 465–512 · Pick 465–512')
    await fits()
    await p.reload();await idle();await fits()
    assert.equal(await text('pair'),'8 / 44')
    assert(requests.every(([name,method])=>name.startsWith(url)&&method==='GET'))
    console.log(JSON.stringify({width,requests:requests.length,problems,errors}))
    assert.deepEqual(errors,[]);assert.deepEqual(problems,[])
  }catch(e){
    console.error(errors,await text('error'),await text('status'))
    throw e
  }finally{await p.close()}
}
async function main(){
  if(!process.argv[2])await new Promise(done=>server.listen(0,'127.0.0.1',done))
  const url=process.argv[2]||'http://127.0.0.1:'+server.address().port+'/shedwise/'
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium'})
  try{for(const width of [1280,390])await run(browser,url,width)}finally{await browser.close()}
}
main().catch(err=>{console.error(err);process.exitCode=1}).finally(()=>server.close())
