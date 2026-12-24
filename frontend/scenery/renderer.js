import {celebrate,festivities} from './holidays.js'
import {activity,paintWildlife} from './wildlife.js'
import {windField} from './wind.js'
import {prepareSurfaces} from './surfaces.js'
import {atmosphere,localEffects,precipitation,skyLight} from './weather.js'
import {paintCharacter,characters} from './mascot.js'

async function decode(file,folder){
  const image=new Image()
  image.src=document.getElementById(file)?.content||'./scenery/'+folder+'/'+file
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
  let surfaceScale=0
  const flow=windField()
  let perch,wildlife,visitStart=0
  let visible=false,frame=0,last=0,clock=0
  let events
  function draw(){
    if(!ctx||!background||!canvas.width)return
    const start=tools?performance.now():0
    const [w,h]=variant.grid
    const animate=input.mode==='animated'
    const t=animate?clock:0
    ctx.setTransform(canvas.width/w,0,0,canvas.height/h,0,0)
    ctx.clearRect(0,0,w,h)
    const air=flow(weather,t,animate)
    for(const paint of layers)if(!tools?.disabled.has(paint.kind))paint(ctx,t,air)
    if(!tools?.disabled.has("celestial"))skyLight(ctx,variant,input.conditions,air,t)

    celebrate(ctx,variant,events,t,input.seed,animate)
    if(!tools?.disabled.has("mascot") && sheet && variant.anchors?.length){
      paintCharacter(ctx,characters[variant.mascot],sheet,perch,t+Math.abs(input.seed*7+6)%characters[variant.mascot].cycle,weather.night,tools?.pose)
    }
    if(wildlife)paintWildlife(ctx,wildlife,variant,t-visitStart,input.seed,air,t)
    localEffects(ctx,variant,air,t,animate)
    const count=tools?.disabled.has("rain")?0:precipitation(ctx,variant,air,t,input.seed,animate)
    tools?.sample(performance.now()-start,count||0)
  }
  function resize(){
    if(!background)return
    const [w,h]=variant.grid
    const width=Math.min(1536,Math.ceil(Math.max(host.clientWidth,host.clientHeight*w/h)*Math.min(devicePixelRatio,1.5)))
    const scale=Math.max(host.clientWidth/w,host.clientHeight/h)
    if(!scale)return
    // Frame the same perch in both views. object-position allocates the
    // excess image size to the left/top of the visible rectangle.
    const extraX=w-host.clientWidth/scale,extraY=h-host.clientHeight/scale
    let left=extraX*.55,top=extraY*.6
    if(perch){
      const [x,y,size]=perch
      const margin=size*1.35
      left=Math.min(extraX,Math.max(0,Math.min(x-margin,Math.max(left,x+margin-w+extraX))))
      top=Math.min(extraY,Math.max(top,y+12-h+extraY))
    }
    const position=(extraX>0?100*left/extraX:55)+'% '+(extraY>0?100*top/extraY:60)+'%'
    background.style.objectPosition=canvas.style.objectPosition=position
    if(width && width!==canvas.width){
      canvas.width=width
      canvas.height=Math.round(width*h/w)
    }
    // A compact instrument never needs a full-size displacement buffer.
    // Quantize the working resolution to avoid rebuilding on each resize.
    if(ctx && input.mode==='animated'){
      const resolution=width<=800?1.5:width<=1100?2:background.naturalWidth/w
      if(!layers.length || resolution!==surfaceScale){
        layers=prepareSurfaces(background,variant,resolution)
        surfaceScale=resolution
      }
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
        changed?decode(scene.asset,next.packageId):background,
        file && ctx?(spriteFile===file?sheet:decode(file,'mascots').catch(()=>null)):null
      ])
      if(token!==generation)return
      if(changed){
        const arrive=background && next.mode==='animated' && next.motion && !document.hidden
        stage.replaceChildren(image,canvas)
        // A single incoming surface, never blend two misaligned paintings.
        if(arrive)image.animate?.([{filter:"brightness(.94)"},{filter:"brightness(1)"}],{duration:420,easing:'ease-out'})
        background=image
      }
      sheet=sprite
      spriteFile=sprite?file:null
      variant=scene
      input=next
      events=festivities(next,scene)
      perch=scene.anchors?.length?scene.anchors[Math.abs(next.seed)%scene.anchors.length]:null
      weather=atmosphere(next.conditions,scene)
      wildlife=next.mode==='animated' && next.wildlife!==false && !tools?.disabled.has('wildlife')
        ?activity(scene,next.conditions,weather):undefined
      if(tools?.restartVisit){
        visitStart=clock
        tools.restartVisit=false
      }
      tools?.adjust(weather)
      background.alt=label
      if(background.dataset.observedAt!==String(next.timestamp))background.dataset.observedAt=String(next.timestamp)
      background.dataset.illumination=next.conditions.illumination??'unknown'
      host.hidden=false
      stage.style.filter=weather.grade
      if(next.mode==='static'||changed||!ctx)layers=[]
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
