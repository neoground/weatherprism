import {polygon} from './surfaces.js'

// Use the selected station date, even in replay or across a UTC date boundary.
let calendar,zone
export function festivities(input,scene){
  if(scene.light==='day')return {}
  const winter=scene.appearance==='winter'||scene.appearance==='snowy-winter'
  if(!calendar || zone!==input.timeZone){
    zone=input.timeZone
    calendar=new Intl.DateTimeFormat('en-US',{timeZone:zone,month:'numeric',day:'numeric'})
  }
  const date=calendar.format((input.observedAt??input.timestamp)*1000)
  return {
    lights:winter && (input.christmas??['12/24','12/25','12/26'].includes(date)),
    fireworks:scene.light==='night' && (input.fireworks??date==='12/31')
  }
}

const colors=['#ff5949','#ffce60','#50efac','#7ebaff','#ff86ab']
const tau=2*Math.PI
function glow(ctx,x,y,r,color){
  const halo=ctx.createRadialGradient(x,y,0,x,y,r)
  halo.addColorStop(0,color)
  halo.addColorStop(.24,color+'80')
  halo.addColorStop(1,color+'00')
  ctx.fillStyle=halo
  ctx.fillRect(x-r,y-r,2*r,2*r)
}

// Sag each short strand between painted supports.
function garlands(ctx,strands,t){
  let i=0
  for(const [x,y,u,v,sag] of strands){
    const count=Math.ceil(Math.hypot(u-x,v-y)/8)
    for(let j=0;j<count;j++,i++){
      const f=j/count,a=x+(u-x)*f,b=y+(v-y)*f+4*sag*f*(1-f)
      const color=colors[i%colors.length]
      ctx.globalAlpha=.83+.15*Math.sin(t*1.6+i*.67)
      glow(ctx,a,b,5.5,color)
      ctx.fillStyle=color
      ctx.beginPath()
      ctx.arc(a,b,1.18,0,tau)
      ctx.fill()
      ctx.fillStyle='#fff7d4'
      ctx.fillRect(a-.36,b-.55,.72,.86)
    }
  }
}

function bursts(ctx,scene,t,seed){
  ctx.clip(polygon(scene.sky))
  const cycle=Math.floor(t/14)
  const age=t%14
  const [x,y,r]=scene.burst
  for(let n=0;n<3;n++){
    const s=age-[0,1.35,3.8][n]
    if(s<0||s>2.65)continue
    const id=cycle*3+n+Math.abs(seed)
    const cx=x+Math.sin(id*4.3)*r*.82,cy=y+Math.cos(id*3.1)*r*.15
    const color=colors[id%colors.length]
    if(s<.7){
      const h=cy+70*(1-s/.7)**1.5
      ctx.globalAlpha=.9
      glow(ctx,cx,h,3,'#ffcb73')
      continue
    }
    const a=s-.7
    const radius=r*(1-Math.exp(-2.6*a))
    ctx.globalAlpha=.65*Math.exp(-4*a)
    glow(ctx,cx,cy,r*1.35,color)
    ctx.lineWidth=1.05
    for(let i=0;i<42;i++){
      const angle=tau*i/42+id
      const length=radius*(i%2?.7:1)*(.93+.07*Math.sin(i*17))
      const dx=Math.cos(angle)*length,dy=Math.sin(angle)*length
      ctx.globalAlpha=Math.max(0,1-(a/(1.65+.28*Math.sin(i*11)))**2)
      ctx.strokeStyle=i%4?color:'#fff1ab'
      ctx.beginPath()
      ctx.moveTo(cx+dx*.72,cy+dy*.72+4*a*a)
      ctx.lineTo(cx+dx,cy+dy+5*a*a)
      ctx.stroke()
      if(i%2===0)glow(ctx,cx+dx,cy+dy+5*a*a,1.8,color)
    }
  }
}

export function celebrate(ctx,scene,events,t,seed,animate){
  if(!events.lights && !events.fireworks)return
  ctx.save()
  ctx.globalCompositeOperation='lighter'
  if(events.lights && scene.garlands)garlands(ctx,scene.garlands,t)
  if(events.fireworks && scene.burst && scene.sky)bursts(ctx,scene,animate?t:1.36,seed)
  ctx.restore()
}
