import {prepareSurfaces} from './surfaces.js'
import {atmosphere,localEffects,precipitation,skyLight} from './weather.js'
import {paintCharacter,characters} from './mascot.js'

const asset=file=>document.getElementById(file)?.content||'./'+file
async function decode(file){
  const image=new Image()
  image.src=asset(file)
  await image.decode()
  return image
}

// One isolated instance per scene host. A generation token supersedes stale
// decodes. Keep the current frame visible until the new painting is ready.
export function createRenderer(host,tools){
  const stage=document.createElement('div')
  stage.className='landscape'
  const canvas=document.createElement('canvas')
  canvas.setAttribute('aria-hidden','true')
  const ctx=canvas.getContext('2d')
  stage.append(canvas)
  host.replaceChildren(stage)
  let generation=0,background,variant,input,weather,layers=[],sheet,spriteFile
  let cropBottom=315,cropLeft=0,cropRight=560
  let visible=false,frame=0,last=0,clock=0
  function draw(){
    if(!ctx||!background||!canvas.width)return
    const start=tools?performance.now():0
    const [w,h]=variant.grid
    const animate=input.mode==='animated'
    const t=animate?clock:0
    ctx.setTransform(canvas.width/w,0,0,canvas.height/h,0,0)
    ctx.clearRect(0,0,w,h)
    for(const paint of layers)if(!tools?.disabled.has(paint.kind))paint(ctx,t,weather)
    if(!tools?.disabled.has("celestial"))skyLight(ctx,variant,input.conditions,weather,t)

    if(!tools?.disabled.has("mascot") && sheet && variant.anchors?.length){
      const anchors=variant.anchors
      const first=Math.abs(input.seed)%anchors.length
      // Keep feet and the full hop path in the visible cover rectangle.
      const anchor=anchors[first]
      const safe=([x,y,size])=>y+8<cropBottom && x-size*1.35>cropLeft && x+size*1.35<cropRight
      const perch=safe(anchor)?anchor:anchors.find(safe)??anchor
      paintCharacter(ctx,characters[variant.mascot],sheet,perch,t+Math.abs(input.seed*7+6)%characters[variant.mascot].cycle,weather.night,tools?.pose)
    }
    localEffects(ctx,variant,weather,t)
    const count=tools?.disabled.has("rain")?0:precipitation(ctx,variant,weather,t,input.seed,animate)
    tools?.sample(performance.now()-start,count||0)
  }
  function resize(){
    if(!background)return
    const [w,h]=variant.grid
    const width=Math.min(1536,Math.ceil(Math.max(host.clientWidth,host.clientHeight*w/h)*Math.min(devicePixelRatio,1.5)))
    const scale=Math.max(host.clientWidth/w,host.clientHeight/h)
    if(!scale)return
    cropBottom=h-(h-host.clientHeight/scale)*.4
    cropLeft=(w-host.clientWidth/scale)*.55
    cropRight=cropLeft+host.clientWidth/scale
    if(width && width!==canvas.width){
      canvas.width=width
      canvas.height=Math.round(width*h/w)
    }
    draw()
  }
  function tick(now){
    if(!last)last=now
    if(now-last>=1000/24-1){
      clock+=Math.min(.12,(now-last)/1000)
      last=now
      draw()
    }
    frame=requestAnimationFrame(tick)
  }
  function sync(){
    const running=visible && !document.hidden && input?.mode==='animated' && ctx
    if(running && !frame)frame=requestAnimationFrame(tick)
    if(!running && frame){
      cancelAnimationFrame(frame)
      frame=last=0
    }
    host.dataset.running=String(!!running)
  }
  const visibility=new IntersectionObserver(entries=>{
    visible=entries.at(-1).isIntersecting
    sync()
  })
  const size=new ResizeObserver(resize)
  size.observe(host)
  visibility.observe(host)
  document.addEventListener('visibilitychange',sync)

  async function update(scene,next,label){
    const token=++generation
    const changed=variant?.asset!==scene.asset
    const file=characters[scene.mascot]?.asset
    if(next.mode==='static' && frame){
      cancelAnimationFrame(frame)
      frame=last=0
    }
    try{
      const [image,sprite]=await Promise.all([
        changed?decode(scene.asset):background,
        file && ctx?(spriteFile===file?sheet:decode(file).catch(()=>null)):null
      ])
      if(token!==generation)return
      if(changed){
        stage.replaceChildren(image,canvas)
        background=image
      }
      sheet=sprite
      spriteFile=sprite?file:null
      variant=scene
      input=next
      weather=atmosphere(next.conditions,scene)
      tools?.adjust(weather)
      background.alt=label
      if(background.dataset.observedAt!==String(next.timestamp))background.dataset.observedAt=String(next.timestamp)
      background.dataset.illumination=next.conditions.illumination??'unknown'
      host.hidden=false
      stage.style.filter=weather.grade
      if(next.mode==='static'||!ctx)layers=[]
      else if(changed||!layers.length)layers=prepareSurfaces(image,scene)
      resize()
      sync()
    }catch(error){
      if(token!==generation)return
      console.warn('Scenery unavailable',error)
      if(!background)host.hidden=true
    }
  }
  return {update,dispose(){
    generation++
    cancelAnimationFrame(frame)
    visibility.disconnect()
    size.disconnect()
    document.removeEventListener('visibilitychange',sync)
    canvas.width=canvas.height=0
    host.replaceChildren()
    host.hidden=true
    delete host.dataset.running
  }}
}
