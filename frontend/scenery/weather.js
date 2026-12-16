import {paintFog} from './fog.js'
import {polygon} from './surfaces.js'

const tau=Math.PI*2
const fraction=x=>x-Math.floor(x)
export const random=n=>fraction(Math.sin(n*78.233+37.1)*43758.545)

// Input uses only canonical values and the shared classifier's evidence.
export function atmosphere(c,scene){
  const p=c.precipitation
  const directSnow=c.snowRate>0||c.snowAmount>0
  const rain=p.detected===true||directSnow
  const snow=directSnow || (rain && p.phase==='snow possible')
  const mix=rain && p.phase==='mixed precipitation possible'
  const intensity=!rain?0:p.intensity==='heavy'?1:p.intensity==='moderate'?.6:p.rate>0 && p.rate<.5?.14:.32
  const speed=c.wind.speed??0,gust=c.wind.gust??speed
  const cross=c.wind.from==null?0:Math.sin((c.wind.from-scene.facing)*Math.PI/180)*-1
  const cloud=c.cloudCover!=null && c.cloudCover>=0 && c.cloudCover<=100?c.cloudCover/100:({cloudy:.94,'partly cloudy':.5,'mostly clear':.12}[c.sky]??0)
  const fog=c.fogPossible===true
  const storm=c.lightningCount>0
  const night=scene.light==='night'
  const shade=.12*cloud+.23*intensity+(storm?.14:0)
  return {speed,gust,cross,cloud,fog,storm,night,intensity,snow,mix,
    haze:Math.max(fog?.39:0,intensity*.38,cloud*.14),
    grade:`brightness(${1-shade}) saturate(${1-.3*cloud-.27*intensity}) contrast(${1-.09*cloud})`}
}

function glow(ctx,x,y,r,color){
  const gradient=ctx.createRadialGradient(x,y,0,x,y,r)
  gradient.addColorStop(0,color)
  gradient.addColorStop(1,color.slice(0,7)+'00')
  ctx.fillStyle=gradient
  ctx.fillRect(x-r,y-r,2*r,2*r)
}

export function skyLight(ctx,scene,c,a,t){
  if(!scene.sky)return
  ctx.save()
  const path=polygon(scene.sky)
  ctx.clip(path)
  const [w,h]=scene.grid
  if(a.night && c.illumination==='night' && a.cloud<.6 && !a.intensity && !a.fog){
    for(let i=0;i<220;i++){
      ctx.fillStyle=`rgba(232,246,255,${.52+.22*Math.sin(i+t)})`
      ctx.fillRect(random(i)*w,random(i+520)*h*.42,.63,.63)
    }
  }
  ctx.restore() // Only stars need a hard clip. Let scattered light spill over branches.
  ctx.save()
  const moon=a.night
  const alt=moon?c.lunarElevation:c.solarElevation
  const az=moon?c.lunarAzimuth:c.solarAzimuth
  if(alt>0 && az!=null && a.cloud<.65 && !a.intensity && !a.fog && (!moon||c.lunarIllumination>0)){
    const x=w*(.5+(((az-scene.facing+540)%360)-180)/112),y=scene.horizon-alt*h/70
    if([[-8,0],[8,0],[0,8],[0,-8]].every(([u,v])=>ctx.isPointInPath(path,(x+u)*ctx.canvas.width/w,(y+v)*ctx.canvas.height/h))){
      glow(ctx,x,y,moon?18:32,moon?'#b4d7ff70':'#fff3bdbb')
      ctx.fillStyle=moon?'#e1ebff':'#fffbd9'
      ctx.beginPath()
      if(moon){
        const side=c.lunarWaxing?1:-1
        const k=1-2*c.lunarIllumination/100
        for(let i=-5;i<=5;i+=.2){
          const radius=Math.sqrt(25-i*i)*side
          ctx.fillRect(x+k*radius,y+i,radius*(1-k),.3)
        }
      }else{ctx.arc(x,y,5,0,tau);ctx.fill()}
    }
  }
  ctx.restore()
}

export function localEffects(ctx,scene,a,t){
  const [w,h]=scene.grid
  const {night,intensity,cross,speed}=a
  if(scene.smoke){
    const [x,y]=scene.smoke
    for(let i=0;i<26;i++){
      const u=fraction(t*.34+i/26)
      ctx.globalAlpha=(1-u)*(.37+.17*Math.sin(14*u-5*t))
      glow(ctx,x+u*u*cross*Math.min(38,speed*5)+Math.sin(u*8-t*2.7)*u*8,y-u*39,2+u*12,night?'#c3d6fc':'#f3f1e7')
    }
    ctx.globalAlpha=1
  }
  if(scene.light!=='day')for(const [x,y,r] of scene.windows||[]){
    ctx.globalAlpha=.28+.035*Math.sin(t*2+x)
    glow(ctx,x,y,r,'#ffb346')
  }
  ctx.globalAlpha=1
  if(scene.drift && speed>2 && !intensity){
    ctx.fillStyle='#be843bcc'
    for(let i=0;i<6;i++){
      const x=w*fraction(random(i)+t*cross*.01*speed)
      ctx.beginPath()
      ctx.ellipse(x,190+random(i+3)*85+Math.sin(t+i)*4,1.35,.48,t+i,0,tau)
      ctx.fill()
    }
  }
  // Broad cloud shadows move more slowly across the distant land.
  // Leave the foreground and illuminated night windows undimmed.
  if(!night && a.cloud && speed && !intensity){
    const shift=t*Math.tanh(speed/6)*(.09+Math.abs(cross)*.12)*(cross<0?-1:1)
    const x=w*(.5+.78*Math.sin(shift))
    ctx.save()
    ctx.translate(x,scene.horizon+42)
    ctx.scale(1,.34)
    ctx.globalAlpha=.16*a.cloud
    glow(ctx,0,0,195,'#243553')
    ctx.restore()
  }
  if(a.haze){
    if(a.fog)paintFog(ctx,scene,a,t)
    const fog=ctx.createLinearGradient(0,0,0,h)
    const tone=night?'133,159,192':'203,216,225'
    for(const [p,f] of [[0,.22],[scene.horizon/h,1],[.8,.22],[1,.04]])
      fog.addColorStop(p,`rgba(${tone},${a.haze*f})`)
    ctx.fillStyle=fog
    ctx.fillRect(0,0,w,h)
  }
}

// Draw at a fixed scene time for stills. No particles or timers are retained.
export function precipitation(ctx,scene,a,t,seed,animate){
  const [w,h]=scene.grid
  const {intensity,cross,speed,night}=a
  if(a.storm && animate){
    // One diffuse, low-contrast pulse per 17 seconds.
    ctx.fillStyle=`rgba(220,230,255,${.24*Math.exp(-Math.pow((t%17-4)/.28,2))})`
    ctx.fillRect(0,0,w,h)
  }
  if(scene.snowpack && animate && speed>3){
    // Wind lifts fine powder along the foreground snow line.
    ctx.save()
    ctx.fillStyle=night?'#b0c5e1':'#fff'
    for(let i=0;i<80;i++){
      const u=fraction(t*.52+random(i))
      const x=w*fraction(random(i+38)+u*cross*.18)
      const y=h*(.88+.12*random(i+97))-(4+speed)*Math.sin(u*Math.PI)
      ctx.globalAlpha=Math.min(.55,(speed-3)*.06)*Math.sin(Math.PI*u)
      ctx.fillRect(x,y,1.3,.65)
    }
    ctx.restore()
  }
  if(!intensity)return
  const count=Math.floor(105+intensity*830)
  const drift=cross*Math.tanh(speed/7)
  for(let i=0;i<count;i++){
    const n=i+seed
    const depth=.35+random(n*3)*.65
    const snow=a.snow || (a.mix && i%2===0)
    const v=snow?(12+24*depth):(155+260*depth)*(.56+intensity*.52)
    const y=fraction(random(n*3+1)+t*v/(h+32))*(h+32)-16
    const vx=drift*(snow?56:v*.88)
    const x=fraction(random(n*3+2)+t*vx/(w+44))*(w+44)-22+(snow?Math.sin(t*1.3+i)*6:0)
    ctx.globalAlpha=depth*(snow?.93:night?.58:.74)
    ctx.beginPath()
    if(snow){
      ctx.fillStyle='#f6fbff'
      ctx.arc(x,y,depth*1.56,0,tau)
      ctx.fill()
    }else{
      const length=(2+intensity*15)*depth
      ctx.strokeStyle='#d9eeff'
      ctx.lineWidth=.25+depth*.55
      ctx.moveTo(x,y)
      ctx.lineTo(x+vx/v*length,y+length)
      ctx.stroke()
    }
  }
  ctx.globalAlpha=1
  if(a.snow || (scene.snowpack && !scene.water && !scene.puddle))return count
  ctx.save()
  if(scene.water)ctx.clip(polygon(scene.water))
  ctx.strokeStyle='#c9e6ff'
  ctx.lineWidth=.55
  for(let i=0;i<90*intensity;i++){
    const u=fraction(t*1.55+i*.618)
    const [x,y,rx,ry]=scene.puddle??(scene.water?[320,197,200,58]:[275,275,116,29])
    const px=x+(random(i+seed)*2-1)*rx,py=y+(random(i+81)*2-1)*ry
    ctx.globalAlpha=(1-u)*.77
    ctx.beginPath()
    ctx.ellipse(px,py,.3+5*u,.15+u,0,0,tau)
    ctx.stroke()
    ctx.fillStyle=ctx.strokeStyle
    if(u<.25)ctx.fillRect(px,py-2,.65,1.5)
  }
  ctx.restore()
  return count
}
