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
  // This is a visual allocation, never a measured snow/water ratio.
  // A positive rain gauge alone does not establish a liquid component.
  const mix=rain && p.phase==='mixed precipitation possible'
  const snow=!mix && (directSnow || (rain && p.phase==='snow possible'))
  const fractionCold=Math.max(0,Math.min(1,1-(p.phaseTemperature??1)/2))
  const snowShare=mix?Math.max(directSnow?.5:0,.22+.56*fractionCold):snow?1:0
  const intensity=!rain?0:p.intensity==='heavy'?1:p.intensity==='moderate'?.6:p.rate>0 && p.rate<.5?.14:.32
  const speed=c.wind.speed??0,gust=c.wind.gust??speed
  const angle=(c.wind.from-scene.facing)*Math.PI/180
  const cross=c.wind.from==null?0:-Math.sin(angle)
  const along=c.wind.from==null?0:Math.cos(angle)
  const cloud=c.cloudCover!=null && c.cloudCover>=0 && c.cloudCover<=100?c.cloudCover/100:({cloudy:.94,'partly cloudy':.5,'mostly clear':.12}[c.sky]??0)
  const fog=c.fogPossible===true
  const storm=c.lightningCount>0
  const night=scene.light==='night'
  const shade=.1*cloud+(.07+(night?.07:.14)*(1-snowShare))*intensity+(storm?.11:0)
  const thermal=c.temperature==null?0:Math.tanh((c.temperature-12)/17)
  const saturation=1-.19*cloud-(night||snow?.07:.16)*intensity
  return {speed,gust,cross,along,cloud,fog,storm,night,intensity,snow,mix,snowShare,thermal,
    haze:Math.max(fog?.26:0,intensity*.38,cloud*.14),
    grade:`brightness(${1-shade}) saturate(${saturation}) contrast(${1-.09*cloud})`}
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
    for(let i=0;i<150;i++){
      ctx.fillStyle=`rgba(232,246,255,${(.5+.18*Math.sin(i+t*(.5+random(i)*1.5)))*(1-a.cloud)})`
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
      const visibility=(1-a.cloud)*(moon?Math.sqrt(c.lunarIllumination/100):1)
      ctx.globalAlpha=visibility
      glow(ctx,x,y,moon?34:73,moon?'#a6cfff33':'#ffce7540')
      glow(ctx,x,y,moon?15:27,moon?'#b4d7ff70':'#fff3bdbb')
      if(scene.water)glitter(ctx,scene,x,a,visibility)
      ctx.globalAlpha=1-a.cloud*.55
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

// Short broken trails of reflected light on facets facing the observer.
// No visible disk means no glitter. Clip against the same shoreline as rain.
function glitter(ctx,scene,x,air,visibility){
  const force=air.pressure(x,scene.horizon)
  const [w,h]=scene.grid
  const path=polygon(scene.water)
  ctx.save()
  ctx.clip(path)
  // A soft core beneath the glints keeps the luminous trail legible in
  // the small view. Let it die away before the foreground reed beds.
  ctx.save()
  ctx.translate(x,scene.horizon+47)
  ctx.scale(.12+.26*force,1)
  ctx.globalAlpha=visibility*(air.night?.26:.32)
  glow(ctx,0,0,39,air.night?'#9cc5fe':'#fff0b4')
  ctx.restore()
  ctx.fillStyle=air.night?'#cae5ff':'#fff5cf'
  for(let i=0;i<205;i++){
    const depth=random(i+58)
    const phase=i*7.33+(force?air.ripple*(2+random(i+44)*3):0)
    const crest=Math.sin(phase)*force
    const lateral=random(i+121)+random(i+913)-1
    const px=x+lateral*(.008+.105*force)*w*(.65+depth)+crest*2
    const py=scene.horizon+10+depth*h*.243+crest*.85
    const shine=(.21+.79*Math.max(0,Math.sin(phase))**3)*Math.sin(Math.PI*depth)**.6
    ctx.globalAlpha=visibility*shine*(1-Math.abs(lateral))*(air.night?.79:.94)
    ctx.fillRect(px,py,1+depth*random(i+38)*6,.4+depth*.56)
  }
  ctx.restore()
}

// Small wavelets scatter around stationary pilings. Clip to the water on
// the viewer side so the solid supports and cross-braces cannot wobble.
function contacts(ctx,scene,air){
  ctx.save()
  ctx.clip(polygon(scene.water))
  for(const [x,y,r] of scene.pilings){
    const force=air.pressure(x,y)
    for(let i=0;i<3;i++){
      const age=fraction(air.ripple*.71+x*.13+i/3)
      const reach=r+age*(5+force*8)
      const center=x+age*air.cross*force*5
      const strength=force*(1-age)**1.4*(air.night?.32:.57)
      for(const side of [0,1]){
        ctx.beginPath()
        ctx.ellipse(center,y+age*2+side*.6,reach,reach*.23,0,.14,Math.PI-.14)
        ctx.globalAlpha=strength
        ctx.strokeStyle=side?'#d5e8ff':'#162336'
        ctx.lineWidth=side?.48:.8
        ctx.stroke()
      }
    }
  }
  ctx.restore()
}

export function localEffects(ctx,scene,a,t,animate){
  const [w,h]=scene.grid
  const {night,intensity,cross,speed}=a
  if(scene.water && scene.pilings && speed)contacts(ctx,scene,a)
  if(a.thermal){
    // A restrained tint, strongest near the horizon. Keep night values dark.
    const tint=ctx.createLinearGradient(0,0,0,h)
    const rgb=a.thermal<0?'88,160,245':'255,167,68'
    const amount=Math.abs(a.thermal)*(night?.045:.085)
    for(const [y,weight] of [[0,.5],[scene.horizon/h,1],[1,.34]])
      tint.addColorStop(y,'rgba('+rgb+','+amount*weight+')')
    ctx.fillStyle=tint
    ctx.fillRect(0,0,w,h)
  }
  if(scene.smoke && (animate || !scene.cleanPlume)){
    const [x,y,size=1]=scene.smoke
    const pull=cross*a.pressure(x,y)
    for(let i=0;i<24;i++){
      const u=fraction(t*.21+i/24)
      const curl=Math.sin(u*7-t*1.6)*u*6+Math.sin(u*13-t*2.4)*u*2
      const billow=.86+.19*Math.sin(u*19-t*3.99)
      ctx.globalAlpha=(size<1?.32:.23)*Math.sin(Math.PI*u**.68)*(1-u*.58)*billow
      const drift=pull*54*u**1.55
      glow(ctx,x+(drift+curl)*size,y-size*u*(45-15*Math.abs(pull)),size*(1.6+u*13)*billow,night?'#b6c8ed':'#fff9ed')
    }
    ctx.globalAlpha=1
  }
  if(scene.drift && speed>2 && !intensity){
    ctx.fillStyle='#be843bcc'
    for(let i=0;i<6;i++){
      const x=w*fraction(random(i)+a.travel*.071)
      ctx.beginPath()
      ctx.ellipse(x,190+random(i+3)*85+Math.sin(t+i)*4,1.35,.48,t+i,0,tau)
      ctx.fill()
    }
  }
  // Broad cloud shadows move more slowly across the distant land.
  // Leave the foreground and illuminated night windows undimmed.
  if(!night && a.cloud && speed && !intensity){
    // Two passing penumbras. Project into depth for an on-axis wind.
    for(let i=0;i<2;i++){
      const offset=a.travel*(12+i*4)+i*w*.91
      const period=w+480
      const x=((offset+430)%period+period)%period-240
      ctx.save()
      ctx.translate(x,scene.horizon+34+19*Math.sin(i+a.advance*.24))
      ctx.scale(1,.26+i*.11)
      ctx.globalAlpha=.19*Math.sin(a.cloud*Math.PI)*(.85+.15*Math.sin(t*.57+i))
      glow(ctx,0,0,237,'#233556')
      ctx.restore()
    }
  }
  if(a.haze){
    if(a.fog)paintFog(ctx,scene,a,t)
    const fog=ctx.createLinearGradient(0,0,0,h)
    const tone=night?'90,124,170':scene.light==='twilight'?'159,167,196':'203,216,225'
    for(const [p,f] of [[0,.22],[scene.horizon/h,1],[.8,.3],[1,.06]])
      fog.addColorStop(p,`rgba(${tone},${a.haze*f})`)
    ctx.fillStyle=fog
    ctx.fillRect(0,0,w,h)
  }
  // Diffusion around warm lights survives cool atmospheric extinction.
  if(scene.light!=='day')for(const [x,y,r] of scene.windows||[]){
    ctx.globalAlpha=.27+.18*a.haze+.023*Math.sin(t*1.6+x)
    glow(ctx,x,y,r*(1+.5*a.haze),'#ffa640')
    if(a.haze)glow(ctx,x,y,r*.44,'#ffd181')
  }
  ctx.globalAlpha=1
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
    const snow=a.snow || (a.mix && random(n+1357)<a.snowShare)
    const fall=snow?(12+24*depth)*(a.mix?1.55:1):155+260*depth
    const distance=snow?t*fall:fall*a.rainFall
    const y=fraction(random(n*3+1)+distance/(h+32))*(h+32)-16
    const slide=snow?a.snowDrift*(20+depth*40):a.rainDrift*fall*.88
    const x=fraction(random(n*3+2)+slide/(w+44))*(w+44)-22+(snow?Math.sin(t*(.75+depth)+i)*5+Math.sin(t*.47+i*3)*3:0)
    ctx.globalAlpha=depth*(snow?.93:night?.58:.74)
    ctx.beginPath()
    if(snow){
      ctx.fillStyle='#f6fbff'
      if(depth>.94){
        ctx.globalAlpha*=.2
        ctx.arc(x,y,2.6,0,tau)
        ctx.fill()
        ctx.beginPath()
        ctx.globalAlpha*=3
      }
      ctx.arc(x,y,depth*(1.24+.32*Math.sin(i+t*2)),0,tau)
      ctx.fill()
    }else{
      const length=(2+intensity*15)*depth
      ctx.strokeStyle='#d9eeff'
      ctx.lineWidth=.25+depth*.55
      ctx.moveTo(x,y)
      ctx.lineTo(x+drift*.88*length,y+length)
      ctx.stroke()
    }
  }
  ctx.globalAlpha=1
  if(a.snow || (scene.snowpack && !scene.water && !scene.puddle))return count
  ctx.save()
  if(scene.water)ctx.clip(polygon(scene.water))
  ctx.strokeStyle='#c9e6ff'
  ctx.lineWidth=.55
  for(let i=0;i<90*intensity*(1-a.snowShare);i++){
    const u=fraction(t*(1.15+random(i)*.78)+i*.618)
    const [x,y,rx,ry]=scene.puddle??(scene.water?[320,197,200,58]:[275,275,116,29])
    const px=x+(random(i+seed)*2-1)*rx,py=y+(random(i+81)*2-1)*ry
    ctx.globalAlpha=(1-u)*.77
    ctx.beginPath()
    const radius=.45+Math.sqrt(u)*(.65+random(i+32)*.65)*(scene.water?5:3)
    ctx.ellipse(px,py,radius,radius*(.12+py/h*.14),0,0,tau)
    ctx.stroke()
    ctx.fillStyle=ctx.strokeStyle
    if(u<.25)ctx.fillRect(px,py-2,.65,1.5)
  }
  ctx.restore()
  return count
}
