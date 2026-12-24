import robin from './mascots/robin.json'
export const characters={robin}
const clamp=v=>Math.min(1,Math.max(0,v))

// Grade once per atlas, independent of CanvasRenderingContext2D.filter support.
// Alpha stays untouched, including translucent feather edges.
const graded=new WeakMap()
function litSprite(sheet,night){
  if(!graded.has(sheet))graded.set(sheet,new Map())
  const cache=graded.get(sheet)
  if(cache.has(night))return cache.get(night)
  const canvas=document.createElement('canvas')
  canvas.width=sheet.naturalWidth
  canvas.height=sheet.naturalHeight
  const g=canvas.getContext('2d')
  g.drawImage(sheet,0,0)
  const frame=g.getImageData(0,0,canvas.width,canvas.height)
  const p=frame.data
  for(let i=0;i<p.length;i+=4){
    if(!p[i+3])continue
    const gray=.213*p[i]+.715*p[i+1]+.072*p[i+2]
    for(let k=i;k<i+3;k++)p[k]=night?.43*(gray*.32+p[k]*.68):p[k]*.88
  }
  g.putImageData(frame,0,0)
  cache.set(night,canvas)
  return canvas
}

export function paintCharacter(ctx,definition,sheet,anchor,t,night,fixed){
  const {size,cycle,departure,flight,hops,pecks,poses}=definition
  const phase=fixed?6:t%cycle
  if(phase>departure+flight)return
  const [x,y,scale,cover=0]=anchor
  const width=Math.min(scale*.8,Math.max(14,(y-148)*.21))
  const sleep=night&&!fixed
  // A single facing per visit. Move through the frame, never teleport or fade.
  const side=Math.floor(t/cycle)%2 && !fixed?-1:1
  const start=phase<flight
  const airborne=start||phase>departure
  const travel=start?1-phase/flight:clamp((phase-departure)/flight)
  const steps=sleep?0:hops.reduce((s,h)=>s+clamp((phase-h)/.32),0)
  const bounce=Math.sin(Math.PI*(steps%1))
  const peck=!sleep && pecks.some(p=>phase>=p && phase<p+.38)
  const pose=fixed || (airborne?(Math.sin(phase*32)>0?'rise':'glide'):
    sleep?'sleep':bounce>.16?'hop':peck?'feed':phase>24 && phase<29?'rest':'stand')
  const resting=pose==='rest'||pose==='sleep'
  const flying=pose==='rise'||pose==='glide'
  const span=width*(flying?1.65:resting?1.08:1)
  const offset=(steps-(sleep||fixed?0:2.5))*width*.32
  const height=travel*115+Math.sin(travel*Math.PI)*29+bounce*width*.32
  ctx.save()
  ctx.translate(x+side*(offset+(start?-1:1)*travel*660),y)
  ctx.scale(side,1)
  if(height<width){
    ctx.fillStyle='rgba(20,14,9,'+(.48*(1-height/width))+')'
    ctx.beginPath()
    ctx.ellipse(0,0,width*(resting?.43:.29),width*.052,0,0,Math.PI*2)
    ctx.fill()
  }
  if(cover && !airborne){
    ctx.beginPath()
    ctx.rect(-span,-2*span,2*span,2*span-cover)
    ctx.clip()
  }
  ctx.translate(0,fixed && flying?-width*2:-height)
  if(!fixed && !airborne){
    const glance=Math.sin(phase*2.7)*Math.pow(Math.cos(phase*.94),8)
    ctx.rotate((sleep?.008:.085)*glance)
    ctx.scale(1,1+.018*Math.sin(t*4.4)-.08*bounce)
  }
  if(pose==='feed')ctx.scale(-1,1)
  // Keep the feet under the same point when switching silhouettes.
  const pivot=pose==='stand'?.61:pose==='left'?.39:.5
  ctx.drawImage(litSprite(sheet,night),0,poses[pose]*size,size,size,-span*pivot,-span,span,span)
  ctx.restore()
}
