// The slider advances by sample, the plot by elapsed time. Keep gaps unpainted.
export function lightPeriods(d,first,last){
  const periods=[]
  if(!d.sky?.positions)return periods
  for(let i=first;i<=last;i++){
    const alt=d.sky.positions[i]?.[0]
    if(!Number.isFinite(alt))continue
    const light=alt>=0?'daylight':alt>=-6?'twilight':'night'
    const prev=periods.at(-1)
    if(prev?.light===light && prev.last===i-1 && d.times[i]-d.durations[i]<=d.times[i-1])
      prev.last=i
    else periods.push({first:i,last:i,light})
  }
  return periods
}

export function daylightRail(d){
  const n=d.times.length-1
  if(n<1)return ''
  return lightPeriods(d,0,n).map(({first,last,light})=>{
    const a=Math.max(0,first-.5), b=Math.min(n,last+.5)
    return `<i class="${light}" style="left:${100*a/n}%;width:${100*(b-a)/n}%"></i>`
  }).join('')
}

export function plotLight(d,ids,x,top,bottom){
  return lightPeriods(d,ids[0],ids.at(-1)).map(({first,last,light})=>{
    if(light==='daylight')return ''
    const a=x(d.times[first]-d.durations[first]), b=x(d.times[last])
    const moon=light==='night' && b-a>52
      ?`<path class="nightMark" transform="translate(${(a+b)/2} ${top+11})" d="M0 -5A5 5 0 1 0 5 2Q-2 3 0 -5"/>`:''
    return `<rect class="skyBand ${light}" x="${a}" y="${top}" width="${b-a}" height="${bottom-top}"/>${moon}`
  }).join('')
}
