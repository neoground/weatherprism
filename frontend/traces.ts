type Data={times:number[];durations:number[]}
type Values=(number|null)[]
const round=(v:number)=>Math.round(v*10)/10

// One stroke per trace. Dense columns show the time-weighted centre and a
// separate extrema stroke. End a run before every null or archive gap.
export function geometry(d:Data,ids:number[],values:Values,x:(t:number)=>number,y:(v:number)=>number,
                         mode:'line'|'bar'|'dot',pixels:number,baseline?:number){
  let fill='',startX=0,run=''
  function closeArea(){
    if(run)fill+=run+'V'+baseline+'H'+startX+'Z'
    run=''
  }
  let line='',range='',bars='',dots='',previous=-1
  const dense=ids.length>pixels
  let column=-1,low=0,high=0,sum=0,weight=0,right=0,left=0,move=true
  function flush(){
    if(!weight)return
    const u=round(right)
    if(mode==='bar'){
      const v=high||low
      if(v){
        const width=Math.max(2,(right-left)*.86)
        bars+='M'+round((left+right-width)/2)+' '+round(y(0))+'v'+round(y(v)-y(0))+'h'+round(width)+'V'+round(y(0))+'Z'
      }
    }else{
      const h=round(y(sum/weight))
      if(low!==high)range+='M'+u+' '+round(y(low))+'V'+round(y(high))
      if(baseline!==undefined){
        if(move)startX=u
        run+=(move?'M':'L')+u+' '+h
      }
      line+=(move?'M':'L')+u+' '+h+(move?'h0.01':'')
      move=false
    }
    weight=0
  }
  for(const i of ids){
    const v=values[i],t=d.times[i],a=t-d.durations[i]
    if(v==null || (previous!==-1 && a!==d.times[previous])){
      flush()
      closeArea()
      move=true
      if(v==null){previous=-1;continue}
    }
    const pos=x(t)
    if(mode==='dot'){
      dots+='M'+round(pos)+' '+round(y(v))+'h0.01'
      continue
    }
    const next=dense?Math.floor(pos/2):i
    if(next!==column)flush()
    if(!weight){column=next;low=high=v;sum=0;left=x(a)}
    low=Math.min(low,v)
    high=Math.max(high,v)
    sum+=v*d.durations[i]
    weight+=d.durations[i]
    right=pos
    previous=i
  }
  flush()
  closeArea()
  return {line,range,bars,dots,fill}
}

// Binary search in the original series. Give a narrow wet interval a usable
// pointer target without snapping through unobserved periods.
export function inspect(d:Data,values:Values,first:number,last:number,t:number,radius=0){
  let lo=first,hi=last
  while(lo<hi){
    const mid=(lo+hi)>>1
    if(d.times[mid]<t)lo=mid+1
    else hi=mid
  }
  const i=lo
  if(i<first || i>last || t<d.times[i]-d.durations[i] || t>d.times[i])return
  if(!radius||values[i]!==0)return i
  let best=i,dist=radius
  for(const step of [-1,1]){
    for(let n=i+step;n>=first&&n<=last;n+=step){
      const j=Math.max(n,n-step)
      if(values[n]==null||d.times[j]-d.durations[j]!==d.times[j-1])break
      const delta=Math.max(t-d.times[n],d.times[n]-d.durations[n]-t)
      if(delta>dist)break
      if((values[n]??0)>0){best=n;dist=delta;break}
    }
  }
  return best
}
