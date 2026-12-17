import {useState} from 'preact/hooks'
import {t as tr,num,date,months} from './locale.ts'

export type YearSky={year:number;lengths:(number|null)[];events:{kind:string;time:number}[]}
export function localDate(t:number,zone:string){
  const parts=new Intl.DateTimeFormat('en-CA',{timeZone:zone,year:'numeric',month:'numeric',day:'numeric'}).formatToParts(t*1000)
  const fields=Object.fromEntries(parts.map(p=>[p.type,+p.value]))
  return new Date(Date.UTC(fields.year,fields.month-1,fields.day))
}

function difference(seconds:number,previous:number|null){
  if(previous==null)return '—'
  const delta=seconds-previous,n=Math.abs(delta)
  return (delta<0?'−':delta>0?'+':'')+(n>=3600?Math.floor(n/3600)+' h ':'')+
    (n>=60?Math.floor(n%3600/60)+' min ':'')+n%60+' s'
}

export function DayChange({year,index,week=false}:{year:YearSky;index:number;week?:boolean}){
  const i=index+7,n=year.lengths[i]
  return n==null?null:<span class="dayChange">{week?tr('Since last week'):tr('Since yesterday')} <b>{difference(n,year.lengths[i-(week?7:1)])}</b></span>
}

export function YearWheel({year,index,zone}:{year:YearSky;index:number;zone:string}){
  const values=year.lengths.slice(7)
  const x=(i:number)=>36+648*i/values.length
  const y=(seconds:number)=>175-seconds/540
  const [picked,setPicked]=useState<number|null>(null)
  const day=picked??index
  const point=values[day]
  const label=date(Date.UTC(year.year,0,day+1)/1000,'UTC','label')
  const minutes=point==null?null:Math.round(point/60)
  const length=minutes==null?tr('Unavailable'):Math.floor(minutes/60)+' h '+minutes%60+' min'
  const labels=months()
  const monthStart=(m:number)=>(Date.UTC(year.year,m,1)-Date.UTC(year.year,0,1))/86400000
  const groups=labels.map(()=>[] as YearSky['events'])
  for(const item of year.events)groups[localDate(item.time,zone).getUTCMonth()].push(item)
  const names:Record<string,string>={new:tr('New moon'),first:tr('First quarter'),full:tr('Full moon'),last:tr('Last quarter'),
    equinox:tr('Equinox'),solstice:tr('Solstice')}
  const path=values.map((v,i)=>v===null?'':(values[i-1]==null?'M':'L')+x(i)+' '+y(v)).join(' ')
  const area=values.map((v,i)=>v===null?'':(values[i-1]==null?'M'+x(i)+' 175':'')+
    'L'+x(i)+' '+y(v)+(values[i+1]==null?'L'+x(i)+' 175Z':'')).join(' ')
  return <section class="yearLight">
    <h2>{tr('Daylight through the year')} · {year.year}</h2>
    <div class="lightChanges"><b>{label} · {length}</b><DayChange year={year} index={day}/><DayChange year={year} index={day} week/>
      <button disabled={picked==null} onClick={()=>setPicked(null)}>{tr('Selected station day')}</button></div>
    <div class="yearPlot">
    <svg viewBox="0 0 690 210" role="img" aria-label={tr('Hours of daylight by month')}>
      <defs><linearGradient id="sunYear" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="15" y2="175">
        <stop stop-color="#f8b848" stop-opacity=".55"/><stop offset="1" stop-color="#eeb447" stop-opacity=".06"/>
      </linearGradient></defs>
      {[0,6,12,18,24].map(h=><g><text text-anchor="end" x="30" y={y(h*3600)+4}>{num(h)}h</text>
        <path stroke="var(--line)" d={'M36 '+y(h*3600)+'H684'}/></g>)}
      {labels.map((m,i)=><text x={x(monthStart(i)+14)} y="197" text-anchor="middle">{m}</text>)}
      <path d={area} fill="url(#sunYear)"/>
      <path d={path} fill="none" stroke="#ce8428" stroke-width="2.5"/>
      {point!=null&&<g><path stroke="var(--muted)" stroke-dasharray="3 4" d={'M'+x(day)+' 8V175'}/>
        <circle cx={x(day)} cy={y(point)} r="5" stroke="var(--panel)" stroke-width="2" fill="var(--accent)"/></g>}
    </svg>
    <input type="range" min="0" max={values.length-1} value={day} aria-label={tr('Daylight through the year')}
      aria-valuetext={label+' · '+length} onInput={e=>setPicked(+e.currentTarget.value)}/>
    </div>
    <details><summary>{tr('Astronomical calendar')} · {year.year}</summary>
      <div class="skyMonths">{groups.map((events,m)=><section><h3>{labels[m]}</h3>
        {events.map(e=><div><span>{names[e.kind]}</span><time>{date(e.time,zone,'short')} · {date(e.time,zone,'clock')}</time></div>)}
      </section>)}</div>
    </details>
  </section>
}
