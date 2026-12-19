import {feederAngle} from './feeder.js'

// Decorative visits use the scene clock. No timers or persistent particle pool.
const tau=2*Math.PI
const clamp=x=>Math.min(1,Math.max(0,x))
const smooth=x=>x*x*(3-2*x)
export function activity(scene,c,air){
  if(air.intensity || air.storm || air.fog || c.wind.speed==null)return
  if(scene.visitor && scene.light==='day' && (scene.snowpack || c.season==='winter'))
    return air.speed<7 && air.gust<11?'visitor':undefined
  if(air.speed>=5 || air.gust>=8 || c.temperature==null)return
  if(scene.fireflies && scene.light!=='day' && c.temperature>=15 && air.speed<3.5)return 'fireflies'
  if(scene.flowers && scene.light==='day' && c.temperature>=13 && air.cloud<.84)return 'butterfly'
}

function ellipse(g,x,y,w,h,angle,color){
  g.fillStyle=color
  g.beginPath()
  g.ellipse(x,y,w,h,angle,0,tau)
  g.fill()
}

function butterfly(g,scene,t,seed,air){
  const cycle=scene.appearance==='autumn'?86:37
  const visit=t+seed%cycle
  const phase=visit%cycle
  if(phase>15)return
  const index=Math.floor(visit/cycle)+seed
  const [x,y]=scene.flowers[index%scene.flowers.length]
  // Approach through the flowers, settle briefly, then lift over the stems.
  const travel=phase-6-3*clamp((phase-6)/3)
  const flight=smooth(clamp(Math.abs(travel)))
  const lift=Math.sin(phase*Math.PI/15)
  const side=x<280?1:-1
  g.translate(x+side*(travel*5+Math.sin(phase*1.6)*6*flight)+air.cross*air.speed*flight,
    y+8-16*lift-flight*(10+5*Math.sin(phase*2.7)+3*Math.cos(phase*1.3)))
  g.rotate(side*.27*Math.cos(phase*1.6))
  const span=.24+.76*Math.abs(Math.cos(phase*3+travel*14))
  const tone=['#ffe99c','#ff9b37','#9bd7fe'][index%3]
  g.globalAlpha=smooth(clamp(lift*3))
  for(const sign of [-1,1]){
    g.save()
    g.scale(sign*span,1)
    ellipse(g,2,-1.1,2.4,1.42,-.73,'#392a20')
    ellipse(g,1.7,-1,1.86,1.06,-.73,tone)
    ellipse(g,1.42,.96,1.5,1.17,.35,'#503325')
    ellipse(g,1.31,.84,1.21,.86,.35,tone)
    ellipse(g,3.55,-2.16,.28,.28,0,'#fffada')
    g.restore()
  }
  ellipse(g,0,0,.38,1.87,0,'#382318')
}

function fireflies(g,scene,t,seed){
  g.globalCompositeOperation='lighter'
  for(let i=0;i<scene.fireflies.length*3;i++){
    const [a,b]=scene.fireflies[i%scene.fireflies.length]
    const x=a+17*Math.sin(i*2.7),y=b+9*Math.cos(i*3.1)
    const p=t+seed*.71+i*7.3
    const pulse=Math.max(0,Math.sin(p*(1.13+i*.13)))**4
    if(pulse<.02)continue
    const u=x+10*Math.sin(p*.49)+4*Math.cos(p*1.3)
    const v=y+7*Math.cos(p*.82)+2*Math.sin(p*1.76)
    g.globalAlpha=pulse*(scene.light==='night'?.91:.73)
    const glow=g.createRadialGradient(u,v,0,u,v,8)
    glow.addColorStop(0,'#d7fc6877')
    glow.addColorStop(1,'#c7df3100')
    g.fillStyle=glow
    g.fillRect(u-8,v-8,16,16)
    ellipse(g,u,v,.86,.95,0,'#ffffb2')
  }
}

// A blue tit flies in from the tree, pecks at the tray and banks away.
function visitor(g,scene,t,seed,air,clock){
  const p=(t+seed%63)%63
  if(p>10)return
  const [x,y]=scene.visitor
  const out=p>8
  const u=clamp(out?(p-8)/2:1-p/2)
  const [px,py]=scene.feeder
  g.translate(px,py+5)
  g.rotate(feederAngle(scene.feeder,clock,air)*(1-u))
  g.translate(x-px+101*u*u,y-py-5-38*u-7*Math.sin(u*tau)-u*Math.sin(p*36))
  // Turn in a small hop before taking off.
  const turn=smooth(clamp((p-7.55)/.45))
  g.translate(0,-2*Math.sin(turn*Math.PI))
  g.scale((turn>.5?-1:1)*(.68+.32*Math.abs(1-2*turn)),1)
  g.rotate(-.16+u*(out?.52:-.24))
  ellipse(g,5,-2,4.7,.87,-.22,'#385477')
  ellipse(g,0,-2.6,4.3,2.65,.16,'#e3c363')
  ellipse(g,1,-3.6,3.9,1.68,.22,'#536857')
  g.save()
  g.translate(-2.8,-3.7)
  g.rotate(-1*Math.max(0,Math.sin(3*p))**7*(1-u))
  ellipse(g,-.9,-1,2.47,2.29,0,'#f9f5d6')
  ellipse(g,-1,-2.47,1.96,.97,0,'#3774a0')
  ellipse(g,-1.4,-1.1,2.2,.53,.13,'#192634')
  ellipse(g,-1.82,-1.16,.57,.6,0,'#10151d')
  ellipse(g,-3.65,-.9,1.19,.43,0,'#2f261c')
  g.restore()
  g.rotate(u?Math.sin(p*36)*1.26:0)
  ellipse(g,2,-3.2,u?6.2:3.26,1.5,.31,'#334d64')
  ellipse(g,1.6,-3.66,2.69,.92,.31,'#769bb0')
  ellipse(g,2,-3.29,.34,1.32,.42,'#e2e7d8')
}

const painters={butterfly,fireflies,visitor}
export function paintWildlife(ctx,kind,scene,t,seed,air,clock){
  ctx.save()
  if(kind==='butterfly' && scene.appearance==='summer'){
    ctx.save()
    butterfly(ctx,scene,t+18,Math.abs(seed)+2,air)
    ctx.restore()
    for(let i=0;i<12;i++){
      const [x,y]=scene.flowers[i%scene.flowers.length]
      const phase=t*(.42+i*.021)+i*4.2
      ellipse(ctx,x+17*Math.sin(phase),y-13+9*Math.cos(phase*1.7),.68,.46,phase,
        'rgba(255,235,159,'+(.34+.3*Math.sin(phase*2))+')')
    }
  }
  painters[kind](ctx,scene,t,Math.abs(seed),air,clock)
  ctx.restore()
}
