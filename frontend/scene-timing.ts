import {analyze,type Report} from './analysis.ts'

// Absolute boundaries keep replay deterministic through DST and reverse seeks.
// Never borrow evidence from the future or across an archive outage.
export function sceneIndex(data:Report,selected:number,minutes:number){
  const seconds=minutes*60
  const start=Math.floor(data.times[selected]/seconds)*seconds
  let i=selected
  while(i>0 && data.times[i-1]>=start && data.times[i-1]===data.times[i]-data.durations[i])i--
  return i
}

// Visual memory only. Never infer measured depth or carry across outages.
export function recentSnow(d:Report,i:number){
  const read=(k:string,j:number)=>d.order.includes(k)?d.series[k][j]:null
  const depth=read('snowDepth',i)
  if(depth!=null && depth>=0)return depth>0
  let thaw=0
  for(let j=i;j>=0 && d.times[i]-d.times[j]<=86400;j--){
    if(j<i && d.times[j]!==d.times[j+1]-d.durations[j+1])break
    const temp=read('outTemp',j)
    if(temp!=null){
      thaw+=Math.max(0,temp)*d.durations[j]
      if(temp>=5 || thaw>=4*3600)break
    }else if(j<i)break
    const prior=read('snowDepth',j)
    if(prior!=null && prior>=0)return prior>0
    if((read('snow',j)??0)>0 || (read('snowRate',j)??0)>0)return true
    const phase=read('outWetbulb',j)??temp
    if(phase!=null && phase<=0 && ((read('rain',j)??0)>0 || (read('rainRate',j)??0)>0))return true
  }
  return false
}

type Options={wildlife?:boolean;packageId:string;mode:string;motion:boolean;timeZone:string;hemisphere:string}
type Input=Options & {snowCover:boolean;lighting:number|null;timestamp:number;observedAt:number;seed:number;conditions:ReturnType<typeof analyze>['conditions']}

// One retained renderer for the Overview and expanded view. Coalesce scrubbing
// before computing the scene snapshot, including when a seek reverses direction.
export function sceneTimeline(render:(host:HTMLElement,input:Input|null)=>void){
  let timer:ReturnType<typeof setTimeout>|undefined
  let committed='',signature='',presentation=''
  let source:Report|undefined
  return (host:HTMLElement,data:Report,selected:number,minutes:number,options:Options|null)=>{
    clearTimeout(timer)
    if(!options){
      if(committed)render(host,null)
      source=undefined
      committed=signature=presentation=''
      return
    }
    const index=sceneIndex(data,selected,minutes)
    const timestamp=data.times[index]
    const style=JSON.stringify([options,document.documentElement.lang])
    const key=data.times[selected]+style
    if(key===committed && source===data)return
    const update=()=>{
      const conditions=analyze(data,selected).conditions
      // Retain the painting's solar lighting while effects follow the cursor.
      const snowCover=recentSnow(data,selected)
      const lighting=data.sky?.positions[index]?.[0]??null
      const next=JSON.stringify([conditions,snowCover,lighting])
      source=data
      if(key===committed && signature===next)return
      // Renderers can vary their layout every three hours without randomizing every frame.
      render(host,{...options,snowCover,lighting,timestamp,observedAt:data.times[selected],seed:Math.floor(timestamp/10800),conditions})
      presentation=style
      committed=key
      signature=next
    }
    if(style!==presentation || host.hidden)update()
    else timer=setTimeout(update,140)
  }
}
