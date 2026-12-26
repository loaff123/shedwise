// Draw the upper thread at each crossing. Row and column zero are WIF index 1.
let cache
export function draw(canvas,d,reconstructed,row,lo,hi,start,count){
  const ctx=canvas.getContext('2d')
  const w=canvas.clientWidth,h=canvas.clientHeight,r=Math.min(3,window.devicePixelRatio||1)
  if(!w||!h)return // A ResizeObserver redraws after the panel becomes visible.
  const dx=w/(hi-lo),dy=h/count
  const key=[w,h,r,lo,hi,start,count].join(',')
  if(!cache||cache.source!==reconstructed||cache.key!==key){
    canvas.width=Math.round(w*r);canvas.height=Math.round(h*r)
    ctx.scale(r,r)
    paint()
    const buffer=document.createElement('canvas')
    buffer.width=canvas.width;buffer.height=canvas.height
    buffer.getContext('2d').drawImage(canvas,0,0)
    cache={source:reconstructed,key,buffer}
  }else ctx.drawImage(cache.buffer,0,0,w,h)
  const top=(row-start)*dy
  ctx.lineWidth=1.5;ctx.strokeStyle='white';ctx.strokeRect(1,top+1,w-2,Math.max(1,dy-2))
  ctx.strokeStyle='#172f38';ctx.lineWidth=.8;ctx.strokeRect(0,top,w,dy)
  function paint(){
    ctx.fillStyle='#132733';ctx.fillRect(0,0,w,h)
    function threads(count,step,warp,colors){
      return Array.from({length:count},(_,i)=>{
        if(step<3)return colors[1]
        const low=i*step,high=low+step
        const brush=warp?ctx.createLinearGradient(low,0,high,0):ctx.createLinearGradient(0,low,0,high)
        for(const [j,c] of colors.entries())brush.addColorStop(j/(colors.length-1),c)
        return brush
      })
    }
    const warp=threads(hi-lo,dx,true,['#142e39','#1e495c','#34677a','#204e61','#143443'])
    const weft=threads(count,dy,false,['#a0632c','#eeb562','#ffda92','#edb468','#a56a31'])
    for(let i=0;i<count;i++){
      const diff=d.lifts[i+start]^reconstructed[i+start]
      for(let j=0;j<hi-lo;j++){
        const bit=1<<(d.threading[j+lo]-1),up=reconstructed[i+start]&bit
        ctx.fillStyle=(diff&bit)?'#ca291d':up?warp[j]:weft[i]
        ctx.fillRect(j*dx,i*dy,dx+.25,dy+.25)
      }
    }
  }
}
