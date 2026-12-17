import {useState} from 'preact/hooks'
import {indices,fieldSeason,type Day} from './climate'
import {directions,isoDay,measure,months,num,t as tr,threshold} from './locale'

type Props={all:Record<string,Day[]>;year:string;month:number;days:Day[];through:string;select:(m:number)=>void}
function MiniRose({bins,scale}:{bins:number[];scale:number}){
  const total=bins.reduce((a,b)=>a+b,0)
  return <svg viewBox="-51 -51 102 102" aria-hidden="true">
    {[20,40].map(r=><circle r={r} fill="none" stroke="var(--line)"/>)}
    <path d="M0 -46V46M-46 0H46" stroke="var(--line)"/>
    {bins.slice(0,16).map((count,i)=>{
      const r=40*Math.sqrt(count/total/scale)
      return count>0&&<path d={`M0 0L${-r*.18} ${-r*.98}A${r} ${r} 0 0 1 ${r*.18} ${-r*.98}Z`}
        fill={count===Math.max(...bins.slice(0,16))?'var(--accent)':'#6295c2'} transform={'rotate('+22.5*i+')'}/>
    })}
    <circle r={2+5*bins[16]/total} fill="var(--muted)"/>
  </svg>
}

export function SeasonProfile({all,year,month,days,through,select}:Props){
  const [history,setHistory]=useState(false)
  const rows=history?Object.keys(all).filter(y=>y<=year).flatMap(y=>all[y]):all[year]
  const calendar=Array.from({length:12},()=>[] as Day[])
  for(const d of rows)if(d.date<=through)calendar[+d.date.slice(5,7)-1].push(d)
  const stats=calendar.map(d=>indices(d))
  const wind=stats.some(s=>s.windDays),sun=stats.some(s=>s.sunnyDays)
  const maxShare=Math.max(.001,...stats.map(s=>Math.max(...s.bins.slice(0,16))/(s.bins.reduce((a,b)=>a+b,0)||1)))
  const labels=directions()
  const field=fieldSeason(days)
  const rate=measure({kind:'rate',unit:'mm/h',digits:2})
  const level=(n:number)=>rate.format(n)+' '+rate.unit
  const hours=(h:number)=>h>0&&h<.05?'<'+num(.1,1)+' h':num(h,1)+' h'
  const allWet=field.rate.slice(1).reduce((a,b)=>a+b,0)
  if(!wind&&!sun&&!field.rateDays&&!field.thermalDays)return null
  return <div class="seasonProfile">
    {(wind||sun)&&<>
      <div class="lensHead"><h3>{wind&&sun?tr('Wind and sunshine'):wind?tr('Wind origins'):tr('Sunshine duration')}</h3>
        <label><input type="checkbox" checked={history} onChange={e=>setHistory(e.currentTarget.checked)}/>
          {tr('Include earlier years')}</label></div>
      <p>{history?Object.keys(all).sort()[0]+' – ':''}{year} · {tr('Complete days only')}</p>
      <div class="monthProfile">{stats.map((s,i)=>{
        const peak=Math.max(...s.bins.slice(0,16))
        const total=s.bins.reduce((a,b)=>a+b,0)
        const avg=s.sunnyDays?s.sun/s.sunnyDays:null
        return <button aria-pressed={i+1===month} disabled={i+1>Number(through.slice(5,7))}
          onClick={()=>select(i+1)} title={months()[i]}>
          <b>{months()[i]}</b>
          {wind&&(s.windDays?<><MiniRose bins={s.bins} scale={maxShare}/>
            <span>{peak?labels[s.bins.indexOf(peak)]+' '+num(100*peak/total,0)+'%':tr('Calm')}</span>
            <small>{num(s.windDays)} {tr('days')}</small></>:<span>—</span>)}
          {sun&&<><i><u style={{width:(avg??0)/25*100+'%'}}/></i>
            <span>{avg===null?'—':hours(avg)}</span><small>{num(s.sunnyDays)} {tr('days')}</small></>}
        </button>
      })}</div>
      <p>{wind && tr('Petal area shows time share by wind origin. North is up. The centre represents calm.')+' '}
      {sun && tr('Gold bars show average daily sunshine on days with full coverage.')}</p>
    </>}
    <div class="fieldGrid">
      {!!field.thermalDays&&<section><h3>{tr('Growing conditions')} · {month?months()[month-1]+' ':''}{year}</h3>
        <small>{num(field.thermalDays)} {tr('complete days')}</small>
        <div>{tr('Frost')} &lt; {threshold('temperature',0)} <b>{hours(field.thermal[0])}</b></div>
        <div>{tr('Chill hours')} · {threshold('temperature',0)} – {threshold('temperature',7.2)} <b>{hours(field.thermal[1])}</b></div>
        <div>{tr('Heat')} ≥ {threshold('temperature',30)} <b>{hours(field.thermal[3])}</b></div>
        <div>{tr('Longest frost-free run')} <b>{num(field.longest)} {tr('days')}</b></div>
        {!!field.longest&&<small>{isoDay(field.start)} – {isoDay(field.stop)}</small>}
      </section>}
      {!!field.rateDays&&<section><h3>{tr('Rain intensity')} · {month?months()[month-1]+' ':''}{year}</h3>
        <small>{num(field.rateDays)} {tr('complete days')} · {tr('Positive rate')} {hours(allWet)}</small>
        <div class="rateStrip" aria-hidden="true">{field.rate.slice(1).map(h=><i style={{width:100*h/(allWet||1)+'%'}}/>)}</div>
        {[tr('Light')+' < '+level(2.5),tr('Moderate')+' ≥ '+level(2.5)+' / < '+level(10),tr('Heavy')+' ≥ '+level(10)].map((label,i)=>
          <div class="rateItem"><span>{label}</span><b>{hours(field.rate[i+1])}</b></div>)}
      </section>}
    </div>
  </div>
}
