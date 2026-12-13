export const esc = value => String(value).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
export const finite = Number.isFinite
export function prepare(data) {
  const {times, durations, order, sensors, series, timeZone} = data
  if (data.schemaVersion !== 2 || !Array.isArray(times) || durations.length !== times.length ||
      times.some((t,i)=>!finite(t) || !(durations[i]>0) || (i && t-durations[i]<times[i-1])) ||
      order.some(k=>!/^[A-Za-z][A-Za-z0-9_]*$/.test(k) || !sensors[k] || series[k].length !== times.length ||
        series[k].some(v=>v!==null && !finite(v)))) throw Error('Unsupported report')
  const format = opts=>new Intl.DateTimeFormat('en-GB',{timeZone,...opts})
  const date = format({day:'numeric', month:'short',year:'numeric'})
  const clock = format({hour:'2-digit', minute:'2-digit'})
  const label = format({weekday:'short',day:'numeric',month:'short'})
  const day = t=>date.format(t*1000)
  const days = new Map()
  times.forEach((t,i)=>{
    const d=day(t-1)
    if (!days.has(d)) days.set(d,[])
    days.get(d).push(i)
  })
  return {...data,days,day,clock:t=>clock.format(t*1000),label:t=>label.format(t*1000)}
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

export function scale(sensor, prefs) {
  let factor=1, offset=0, unit=sensor.unit
  if(unit==='°C' && prefs.temperature==='°F') {factor=1.8; offset=32; unit='°F'}
  if(unit==='m/s' && prefs.speed==='km/h') {factor=3.6;unit='km/h'}
  const number=new Intl.NumberFormat(navigator.language,{
    minimumFractionDigits:sensor.digits,maximumFractionDigits:sensor.digits
  })
  return {unit:esc(unit),tick:(v,step)=>{
    const decimals=Math.max(0,Math.min(6,Math.ceil(-Math.log10(step*factor))+1))
    return (v*factor+offset).toLocaleString(navigator.language,{maximumFractionDigits:decimals,useGrouping:false}).replace('-','−')
  },format:(v,delta=false)=>{
    if(!finite(v)) return '—'
    const n=v*factor+(delta?0:offset)
    if(n>0 && n<0.5*10**-sensor.digits) return '&lt;'+number.format(10**-sensor.digits)
    return number.format(n).replace('-','−')
  }}
}

// Hue anchors are physical values. The surface theme supplies lightness.
const ramps={
  temperature:[[-25,300],[-10,264],[0,239],[10,207],[17,168],[24,80],[32,47],[40,24]],
  wind:[[0,188],[7,217],[18,284],[32,35]], amount:[[0,225],[4,270]],
  rate:[[0,225],[15,270]], solar:[[0,85],[900,48]], humidity:[[0,178],[100,231]]
}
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
  return `oklch(var(--level) .125 ${hue})`
}

export function bearing(v) {
  return finite(v)?['N','NNE','NE','ENE','E','ESE','SE','SSE','S','SSW','SW','WSW','W','WNW','NW','NNW'][Math.round(v/22.5)%16]:''
}
