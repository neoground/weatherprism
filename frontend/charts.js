import {plotLight} from './daylight.js'
import {grid} from './axes.ts'
import {geometry} from './traces.ts'
import {t as tr,num,directions,threshold,date} from './locale.ts'
import {color, finite} from './weather.js'

const paths={
 height:'M6 18a4.5 4.5 0 0 1-1-8.9 6.5 6.5 0 0 1 12.6-.6A4.8 4.8 0 0 1 18 18Z M5 21h14',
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

export function compass(dir,trail,gust,motion=false) {
  // Bound the excursion independently on each side of the measured bearing.
  const offsets=trail.map(a=>(a-dir+540)%360-180).filter(a=>Math.abs(a)<60)
  const low=Math.max(-4,Math.min(0,...offsets)*.22)
  const high=Math.min(4,Math.max(0,...offsets)*.22)
  const moving=motion && offsets.length>=3 && high-low>=1
  const turn=a=>`transform="rotate(${a} 60 60)"`
  return `<svg class="compass" viewBox="0 0 120 120" aria-hidden="true">
    <circle cx="60" cy="60" r="44" stroke="var(--line)" fill="none"/>
    ${Array.from({length:36},(_,i)=>`<path ${turn(i*10)} d="M60 17v${i%3?3:7}" stroke="currentColor" opacity=".55"/>`).join('')}
    <text x="60" y="12">N</text><text x="60" y="118">S</text><text x="6" y="64">W</text><text x="114" y="64">${directions()[4]}</text>
    ${trail.filter(finite).map(a=>`<circle ${turn(a)} cx="60" cy="29" r="2" fill="var(--accent)" opacity=".34"/>`).join('')}
    ${finite(dir)?`<g data-bearing="${dir}" ${turn(dir)}><g class="${moving?'needleDrift':''}" style="--lo:${low}deg;--hi:${high}deg"><path d="M60 20L51 62L60 57L69 62Z" fill="var(--accent)"/><path d="M60 96L53 64L60 60L67 64Z" fill="var(--muted)" opacity=".45"/></g></g>`:''}
    ${finite(gust)?`<path data-bearing="${gust}" ${turn(gust)} d="M54 15H66L60 24Z" fill="var(--gust)" stroke="var(--panel)"/>`:''}
    <circle cx="60" cy="60" r="4" fill="var(--ink)"/></svg>`
}

const clocks=new Map()
function timeTicks(zone,start,end,width){
  if(!clocks.has(zone))clocks.set(zone,new Intl.DateTimeFormat('en-GB',{timeZone:zone,hour:'2-digit',minute:'2-digit',hourCycle:'h23'}))
  const clock=clocks.get(zone)
  const span=end-start
  const gap=span/Math.max(1,Math.floor(width/85))
  const step=[1,2,5,10,15,30,60,120,180,240,360,720,1440,2880,4320,5760,10080].find(m=>m*60>=gap && (span<=86400||m>=1440))||10080
  const stride=step>=60?900:60
  const result=[]
  for(let t=Math.ceil(start/stride)*stride;t<=end;t+=stride){
    const [hour,minute]=clock.format(t*1000).split(':').map(Number)
    if((hour*60+minute)%Math.min(step,1440))continue
    if(result.length&&t-result.at(-1)<step*60-3600*(step>=1440))continue
    result.push(t)
  }
  return result
}
let gradient=0

// Work in the visitor's displayed units when choosing grid lines.
// Same geometry for the full plot and compact traces. No interpolation over gaps.
export function plot(d,key,ids,selected,scale,width=0,compare=null) {
  const mini=!width, W=width||170,H=mini?42:218,L=mini?2:56,R=W-(mini?2:13),T=mini?4:14,B=H-(mini?4:30)
  const kind=d.sensors[key].kind, bars=kind==='amount', dots=['direction','state'].includes(kind)
  const keys=compare?[key,compare]:[key]
  const all=keys.flatMap(k=>ids.map(i=>d.series[k][i])).filter(finite)
  if(!all.length) return `<span class="empty">${tr("No samples")}</span>`
  let low=bars?Math.min(0,...all):Math.min(...all),high=Math.max(...all)
  const area=['rate','solar','uv','wind'].includes(kind) && low>=0
  if(area)low=0
  if(kind==='direction'){low=0;high=360}
  let axis
  if(!mini){
    const bounds=grid(low,high,scale.convert,kind)
    low=bounds.bottom
    high=bounds.top
    axis=bounds.ticks
  }
  if(high===low){high++;if(!bars)low--}
  const start=d.times[ids[0]]-d.durations[ids[0]],end=d.times[ids.at(-1)]
  const x=t=>L+(R-L)*(t-start)/(end-start)
  const y=v=>B-(B-T)*(v-low)/(high-low)
  let marks=mini?'':plotLight(d,ids,x,T,B)
  if(!mini){
    for(const {value:v,label} of axis)
      marks+=`<path d="M${L} ${y(v)}H${R}" stroke="var(--line)" stroke-dasharray="3 4"/><text x="${L-8}" y="${y(v)+4}" text-anchor="end">${kind==='direction'?directions()[Math.round(v/90)*4%16]:label}</text>`
    for(const t of timeTicks(d.timeZone,start,end,R-L)){
      const label=end-start>86400?date(t,d.timeZone,'short'):d.clock(t)
      marks+=`<text x="${x(t)}" y="${H-6}" text-anchor="${x(t)>R-32?'end':'middle'}">${label}</text>`
    }
  }
  if(kind==='temperature' && low<0 && high>0)
    marks+=`<path d="M${L} ${y(0)}H${R}" stroke="${color(kind,0)}" stroke-dasharray="5 3" opacity=".7"/>`
  const id='ink'+gradient++
  marks+=`<defs><linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="${B}" y2="${T}">${Array.from({length:9},(_,i)=>`<stop offset="${i/8}" stop-color="${color(kind,low+(high-low)*i/8)}"/>`).join('')}</linearGradient></defs>`
  for(const k of keys){
    const shape=geometry(d,ids,d.series[k],x,y,bars?'bar':dots?'dot':'line',R-L,k===key && (area||(!mini&&!bars&&!dots))?(area?y(0):B):undefined)
    const ink=k===key?`url(#${id})`:'var(--muted)'
    if(shape.fill){
      if(!mini)marks+=`<defs><linearGradient id="${id}Fade" x2="0" y2="${B}" gradientUnits="userSpaceOnUse" y1="${T}">
        <stop stop-color="white" stop-opacity=".26"/><stop offset="1" stop-color="white" stop-opacity=".015"/>
        </linearGradient><mask id="${id}Mask"><rect width="${W}" height="${B}" fill="url(#${id}Fade)"/></mask></defs>`
      marks+=`<path d="${shape.fill}" fill="${ink}" ${mini?'opacity=".16"':`mask="url(#${id}Mask)"`}/>`
    }
    if(shape.bars)marks+=`<path d="${shape.bars}" fill="${ink}"/>`
    if(shape.range)marks+=`<path d="${shape.range}" stroke="${ink}" stroke-width="1.8" opacity=".4"/>`
    if(shape.line||shape.dots)marks+=`<path d="${shape.line||shape.dots}" fill="none" stroke="${ink}" ${k===key?'':'stroke-dasharray="5 4"'} stroke-width="${mini?1.7:k===key?2.3:1.6}" stroke-linecap="round" stroke-linejoin="round"/>`
  }
  if(!mini && ids.includes(selected)){
    const pos=x(d.times[selected]),v=d.series[key][selected]
    marks+=`<path d="M${pos} ${T}V${B}" stroke="var(--muted)"/>`
    if(finite(v)) marks+=`<circle cx="${pos}" cy="${y(v)}" r="5" fill="${color(kind,v)}" stroke="var(--panel)" stroke-width="2"/>`
  }
  return `<svg class="${mini?'spark':'plot'}" aria-hidden="true" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" data-key-name="${key}" data-low="${low}" data-high="${high}" data-first="${ids[0]}" data-last="${ids.at(-1)}" data-start="${start}" data-end="${end}" data-width="${W}">${marks}</svg>`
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
