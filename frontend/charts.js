import {t as tr,num,directions,threshold,date} from './locale.ts'
import {color, finite} from './weather.js'

const paths={
 temperature:'M9 14V5a3 3 0 0 1 6 0v9a5 5 0 1 1-6 0 M12 9v9 M18 6h3 M18 10h2',
 humidity:'M12 2Q5 11 5 15a7 7 0 0 0 14 0Q19 11 12 2Z M9 15q0 3 3 3',
 pressure:'M4 19a10 10 0 1 1 16 0H4 M12 6v2 M6 10l2 1 M12 16l5-6 M10 16h4',
 wind:'M2 8h11a3 3 0 1 0-3-3 M2 12h17a3 3 0 1 0-3-3 M4 16h9a3 3 0 1 1-3 3',
 direction:'M3 11L21 3l-8 18-2-8Z',
 amount:'M6 14a4 4 0 0 1 0-8 6 6 0 0 1 11 1 4 4 0 0 1 1 8 M9 14l-2 5 M14 14l-3 7 M18 18l-1 3',
 solar:'M7 12a5 5 0 1 0 10 0 5 5 0 1 0-10 0 M12 1v3 M12 20v3 M1 12h3 M20 12h3 M4 4l2 2 M18 18l2 2 M4 20l2-2 M18 6l2-2',
 soil:'M2 11h20 M2 16h20 M3 21h18 M12 11Q12 2 4 3q0 6 8 6Q13 2 21 3q-1 6-9 6',
 air:'M2 8h10 M5 12h12 M2 16h9 M17 6h1 M21 10h1 M16 17h1 M20 20h1',
 technical:'M3 20v-3 M9 20v-8 M15 20V7 M21 20V2',
 settings:'M2 6h7 M13 6h9 M2 18h11 M17 18h5 M9 3v6h4V3Z M13 15v6h4v-6Z'
}
paths.rate=paths.amount
paths.uv=paths.solar
export const icon=k=>`<svg class="icon" aria-hidden="true" viewBox="0 0 24 24"><path d="${paths[k]||paths.technical}"/></svg>`

export function compass(dir,trail) {
  const turn=a=>`transform="rotate(${a} 60 60)"`
  return `<svg class="compass" viewBox="0 0 120 120" aria-hidden="true">
    <circle cx="60" cy="60" r="44" stroke="var(--line)" fill="none"/>
    ${Array.from({length:36},(_,i)=>`<path ${turn(i*10)} d="M60 17v${i%3?3:7}" stroke="currentColor" opacity=".55"/>`).join('')}
    <text x="60" y="12">N</text><text x="60" y="118">S</text><text x="6" y="64">W</text><text x="114" y="64">${directions()[4]}</text>
    ${trail.filter(finite).map(a=>`<circle ${turn(a)} cx="60" cy="29" r="2" fill="var(--accent)" opacity=".34"/>`).join('')}
    ${finite(dir)?`<g ${turn(dir)}><path d="M60 20L51 62L60 57L69 62Z" fill="var(--accent)"/><path d="M60 96L53 64L60 60L67 64Z" fill="var(--muted)" opacity=".45"/></g>`:''}
    <circle cx="60" cy="60" r="4" fill="var(--ink)"/></svg>`
}

// Same geometry for the full plot and compact traces. No interpolation over gaps.
export function plot(d,key,ids,selected,scale,width=0,compare=null) {
  const mini=!width, W=width||170,H=mini?42:218,L=mini?2:56,R=W-(mini?2:13),T=mini?4:14,B=H-(mini?4:30)
  const kind=d.sensors[key].kind, bars=kind==='amount', dots=['direction','state'].includes(kind)
  const keys=compare?[key,compare]:[key]
  const all=keys.flatMap(k=>ids.map(i=>d.series[k][i])).filter(finite)
  if(!all.length) return `<span class="empty">${tr("No samples")}</span>`
  let low=bars?Math.min(0,...all):Math.min(...all),high=Math.max(...all)
  if(kind==='direction'){low=0;high=360}
  if(high===low){high++;if(!bars)low--}
  const start=d.times[ids[0]]-d.durations[ids[0]],end=d.times[ids.at(-1)]
  const x=t=>L+(R-L)*(t-start)/(end-start)
  const y=v=>B-(B-T)*(v-low)/(high-low)
  let marks=''
  if(!mini) {
    for(let n=0;n<=4;n++){
      const v=low+(high-low)*n/4
      marks+=`<path d="M${L} ${y(v)}H${R}" stroke="var(--line)" stroke-dasharray="3 4"/><text x="${L-8}" y="${y(v)+4}" text-anchor="end">${scale.tick(v,(high-low)/4)}</text>`
    }
    const ticks=Math.max(2,Math.min(end-start>86400?Math.ceil((end-start)/86400):12,Math.floor((R-L)/92)))
    for(let n=0;n<=ticks;n++){
      const t=start+(end-start)*n/ticks
      marks+=`<text x="${x(t)}" y="${H-6}" text-anchor="${n===0?'start':n===ticks?'end':'middle'}">${end-start>86400?date(t,d.timeZone,'short'):d.clock(t)}</text>`
    }
  }
  for(const k of keys){
    let prev=null
    const values=d.series[k]
    for(const i of ids){
      const v=values[i],t=d.times[i],left=x(t-d.durations[i]),right=x(t)
      if(!finite(v)){prev=null;continue}
      const c=k===key?color(kind,v):'var(--muted)'
      if(bars){
        if(v!==0) marks+=`<rect x="${left}" y="${Math.min(y(v),y(0))}" width="${Math.max(.4,(right-left)*.84)}" height="${Math.abs(y(v)-y(0))}" fill="${c}"/>`
      } else if(dots || prev===null || t-d.durations[i]!==d.times[prev]){
        marks+=`<circle cx="${right}" cy="${y(v)}" r="${mini?1:2}" fill="${c}"/>`
      } else {
        marks+=`<path d="M${x(d.times[prev])} ${y(values[prev])}L${right} ${y(v)}" stroke="${c}" stroke-width="${mini?1.7:k===key?2.5:1.6}" stroke-linecap="round" opacity="${k===key?1:.7}"/>`
      }
      prev=i
    }
  }
  if(!mini && ids.includes(selected)){
    const pos=x(d.times[selected]),v=d.series[key][selected]
    marks+=`<path d="M${pos} ${T}V${B}" stroke="var(--muted)"/>`
    if(finite(v)) marks+=`<circle cx="${pos}" cy="${y(v)}" r="5" fill="${color(kind,v)}" stroke="var(--panel)" stroke-width="2"/>`
  }
  return `<svg class="${mini?'spark':'plot'}" aria-hidden="true" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" data-start="${start}" data-end="${end}" data-width="${W}">${marks}</svg>`
}

// Sector length represents observed duration, normalized to the largest sector.
export function rose(d,ids) {
  const bins=Array.from({length:16},()=>[0,0,0])
  let calm=0,unknown=0,total=0
  for(const i of ids){
    const speed=d.series.windSpeed[i],dir=d.series.windDir[i],seconds=d.durations[i]
    total+=seconds
    if(speed===0) calm+=seconds
    else if(!finite(speed)||speed<0||!finite(dir)||dir<0||dir>360) unknown+=seconds
    else bins[Math.round(dir/22.5)%16][speed<3?0:speed<7?1:2]+=seconds
  }
  return {bins,calm,unknown,total}
}
export function windRose(d,ids) {
  const {bins,calm,unknown,total}=rose(d,ids)
  const sum=b=>b.reduce((a,x)=>a+x,0)
  const peak=Math.max(1,...bins.map(sum))
  const percent=n=>num(100*n/total,1)+'%'
  const colors=[2,6,14].map(v=>color('wind',v))
  const labels=directions()
  const point=r=>[r*Math.sin(Math.PI/18),r*Math.cos(Math.PI/18)]
  const petals=bins.map((b,i)=>{
    let radius=9
    return `<g transform="rotate(${i*22.5})"><title>${labels[i]} · ${percent(sum(b))}</title>${b.map((n,j)=>{
      const [x,y]=point(radius)
      radius+=n*87/peak
      const [u,v]=point(radius)
      return n?`<path d="M-${x} -${y}L-${u} -${v}A${radius} ${radius} 0 0 1 ${u} -${v}L${x} -${y}Z" fill="${colors[j]}"/>`:''
    }).join('')}</g>`
  }).join('')
  return `<section class="rose"><h2>${tr('Wind origins · plotted period')}</h2><div>
    <svg viewBox="-124 -124 248 248" aria-label="${tr('Wind frequency by source direction')}" role="img">
    ${[38,67,96].map(r=>`<circle r="${r}" fill="none" stroke="var(--line)"/>`).join('')}
    ${petals}${labels.map((l,i)=>i%2?'':`<text text-anchor="middle" x="${110*Math.sin(i*Math.PI/8)}" y="${4-110*Math.cos(i*Math.PI/8)}">${l}</text>`).join('')}</svg>
    <div>${['&lt; '+threshold('wind',3),threshold('wind',3)+' – &lt; '+threshold('wind',7),'≥ '+threshold('wind',7)].map((l,i)=>`<p><i style="background:${colors[i]}"></i> ${l}</p>`).join('')}
    <p>${tr('Calm')} ${percent(calm)}<br>${tr('Unknown')} ${percent(unknown)}</p></div></div>
    <small>${tr('Outer ring')} ${percent(Math.max(...bins.map(sum)))} · ${num(total/3600,1)} ${tr('recorded hours')}</small>
    <details><summary>${tr('Directional frequencies')}</summary>${bins.map((b,i)=>labels[i]+' '+percent(sum(b))).join(' · ')}</details></section>`
}
