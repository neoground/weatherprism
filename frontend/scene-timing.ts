import {analyze,windAt,type Report} from './analysis.ts'

// Absolute boundaries keep replay deterministic through DST and reverse seeks.
// Never borrow evidence from the future or across an archive outage.
export function sceneIndex(data:Report,selected:number,minutes:number){
  const seconds=minutes*60
  const start=Math.floor(data.times[selected]/seconds)*seconds
  let i=selected
  while(i>0 && data.times[i-1]>=start && data.times[i-1]===data.times[i]-data.durations[i])i--
  return i
}

type Options={packageId:string;mode:string;motion:boolean;timeZone:string;hemisphere:string}
type Input=Options & {timestamp:number;seed:number;conditions:ReturnType<typeof analyze>['conditions']}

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
    const wind=windAt(data,selected)
    const key=timestamp+style+JSON.stringify(wind)
    if(key===committed && source===data)return
    const update=()=>{
      const conditions=analyze(data,index).conditions
      conditions.wind=wind
      const next=JSON.stringify(conditions)
      source=data
      if(key===committed && signature===next)return
      // Renderers can vary their layout every three hours without randomizing every frame.
      render(host,{...options,timestamp,seed:Math.floor(timestamp/10800),conditions})
      presentation=style
      committed=key
      signature=next
    }
    if(style!==presentation || host.hidden)update()
    else timer=setTimeout(update,140)
  }
}
