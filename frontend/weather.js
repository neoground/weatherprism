import {measure,date,bearing} from './locale.ts'
export const esc = value => String(value).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
export const finite = Number.isFinite
export function prepare(data) {
  const {times, durations, order, sensors, series, timeZone} = data
  if (data.schemaVersion !== 2 || !Array.isArray(times) || durations.length !== times.length ||
      times.some((t,i)=>!finite(t) || !(durations[i]>0) || (i && t-durations[i]<times[i-1])) ||
      order.some(k=>!/^[A-Za-z][A-Za-z0-9_]*$/.test(k) || !sensors[k] || series[k].length !== times.length ||
        series[k].some(v=>v!==null && !finite(v)))) throw Error('Unsupported report')
  const day=t=>date(t,timeZone)
  const days=new Map()
  times.forEach((t,i)=>{
    const label=day(t-1)
    if(!days.has(label))days.set(label,[])
    days.get(label).push(i)
  })
  return {...data,days,day,clock:t=>date(t,timeZone,'clock'),label:t=>date(t,timeZone,'label')}
}
export function stats(data,key,indices) {
  const values=data.series[key]
  let lo,hi,total=0,seconds=0,weighted=0,count=0
  for(const i of indices) {
    const v=values[i]
    if(!finite(v)) continue
    if(lo===undefined || v<values[lo]) lo=i
    if(hi===undefined || v>values[hi]) hi=i
    total+=v
    seconds+=data.durations[i]
    weighted+=v*data.durations[i]
    count++
  }
  return {lo,hi,min:values[lo],max:values[hi],mean:seconds?weighted/seconds:null,
    sum:count?total:null,seconds,count}
}

export function scale(sensor,prefs){
  // Compatibility for callers with pre-registry sensor descriptors.
  const kind=sensor.kind??({'°C':'temperature','m/s':'wind'})[sensor.unit]
  const m=measure({...sensor,kind},prefs)
  return {...m,unit:esc(m.unit),format:(v,delta)=>esc(m.format(v,delta))}
}

// Hue anchors are physical values. The surface theme supplies lightness.
const ramps={
  temperature:[[-25,300],[-10,282],[0,263],[5,247],[10,211],[15,156],[20,91],[25,51],[32,30],[40,13]],
  wind:[[0,164],[3,214],[7,256],[14,310],[32,370]],
  pressure:[[970,207],[1000,237],[1013,271],[1030,308],[1050,345]],
  amount:[[0,205],[1,247],[4,275],[20,333]],
  rate:[[0,208],[3,248],[15,293],[50,345]], solar:[[0,103],[450,67],[900,32]],
  humidity:[[0,45],[35,92],[55,170],[80,220],[100,263]],
  height:[[0,269],[500,241],[2000,201],[5000,163]]
}
const legacyColor=typeof CSS!=="undefined" && !CSS.supports("color","oklch(50% .15 180)")
export function color(kind,v) {
  if(!finite(v)) return 'var(--muted)'
  let hue={pressure:281,soil:62,air:177,direction:213,technical:193}[kind] ?? 194
  if(kind==='uv') hue=v<3?149:v<6?91:v<8?53:v<11?26:311
  const stops=ramps[kind]
  if(stops){
    hue=stops[0][1]
    for(let i=1;i<stops.length;i++){
      const [a,x]=stops[i-1], [b,y]=stops[i]
      if(v>a) hue=x+(y-x)*Math.min(1,(v-a)/(b-a))
    }
  }
  if(legacyColor)return `hsl(${hue-20},64%,var(--level))`
  return `oklch(var(--level) .15 ${hue})`
}

export {bearing}

export function windLabel(series,key,i){
  const speed=key==='windDir'?'windSpeed':key==='windGustDir'?'windGust':null
  if(!speed || (series[speed] && !(series[speed][i]>0)))return ''
  return bearing(series[key]?.[i])
}

// Availability describes archived values, independent of calibration or device health.
export function availability({times,durations,series},key,end){
  const values=series[key]
  let valid=0,last=null,count=0,flat=0,continuous=true
  for(let i=end;i>=0;i--){
    if(finite(values[i])){
      last??=times[i]
      valid+=durations[i]
      count++
    }
    continuous=continuous && finite(values[i]) && values[i]===values[end] &&
      (i===end || times[i]===times[i+1]-durations[i+1])
    if(continuous)flat+=durations[i]
  }
  return {last,count,valid,flat}
}

// Station-local noon, including partial days and DST. Midnight ends the
// preceding archive day but is never preferred over a same-date reading.
export function nearNoon(data,rows){
  const clock=new Intl.DateTimeFormat('en-GB',{timeZone:data.timeZone,hourCycle:'h23',hour:'2-digit',minute:'2-digit',second:'2-digit'})
  const distance=i=>{
    const [h,m,s]=clock.format(data.times[i]*1000).split(':').map(Number)
    return Math.abs(h*3600+m*60+s-43200)
  }
  let best=rows[0],delta=distance(best)
  for(const i of rows){
    const d=distance(i)
    if(d<delta){best=i;delta=d}
    if(!delta)break
  }
  return best
}

export function advance(times,index,seconds){
  const direction=Math.sign(seconds)
  const target=times[index]+seconds
  let i=index
  while(times[i+direction]!=null && (target-times[i])*direction>0){
    i+=direction
    if(i!==index+direction && Math.abs(times[i]-target)>Math.abs(times[i-direction]-target))return i-direction
  }
  return i
}
