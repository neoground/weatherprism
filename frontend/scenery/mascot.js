import robin from './mascots/robin.json'
export const characters={robin}

export function paintCharacter(ctx,definition,sheet,anchor,t,night,fixed){
  const {size,cycle,visible,activities,poses}=definition
  const phase=fixed?3:t%cycle
  if(phase>=visible)return
  const [x,y,width,cover=0]=anchor
  const jump=night?0:Math.sin(Math.PI*Math.min(1,Math.max(0,(phase-9)/.44)))
  const step=night?0:Math.min(1,Math.max(0,(phase-9)/.44))
  const pose=fixed || (night?'sleep':jump>.01?'hop':activities.findLast(([start])=>phase>=start)[1])
  ctx.save()
  ctx.translate(x-width*.46*step,y)
  ctx.globalAlpha=Math.min(1,(visible-phase)*2,phase*2)
  ctx.fillStyle='rgba(16,12,16,.42)'
  ctx.beginPath()
  ctx.ellipse(0,0,width*(.31-.09*jump),width*.048,0,0,Math.PI*2)
  ctx.fill()
  const height=width*(pose==='rest'||pose==='sleep'?.78:1)
  if(pose==='hop')ctx.scale(-1,1)
  if(cover){
    ctx.beginPath()
    ctx.rect(-width,-2*width,2*width,2*width-cover)
    ctx.clip()
  }
  ctx.filter=night?'brightness(.43) saturate(.68)':'brightness(.88)'
  ctx.drawImage(sheet,0,poses[pose]*size,size,size,-width/2,-height-width*.28*jump,width,height)
  ctx.restore()
}
