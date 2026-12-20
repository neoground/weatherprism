import {SeasonProfile} from './season-profile'
import {useState} from 'preact/hooks'
import {annualCycle,matched,comparison,observedMean,indices,period,windowFor,type Day} from './climate'
import {date,directions,isoDay,measure,months,num,rainScale,sensorLabel,t as tr,threshold} from './locale'
import './climate-lens.css'

type Sensor={label:string;kind:string;unit:string;digits:number}
type Props={all:Record<string,Day[]>;years:string[];channel:string;sensor:Sensor;zone:string;
  year:string;month:number;select:(year:string,month:number)=>void
  open:(year:string,m:number,key:string)=>void}

function Rose({bins,count}:{bins:number[];count:number}){
  const total=bins.reduce((a,b)=>a+b,0)
  const peak=Math.max(...bins.slice(0,16))
  const labels=directions()
  const pct=(v:number)=>num(100*v/total,1)+'%'
  const ranked=bins.slice(0,16).map((v,i)=>({v,i})).sort((a,b)=>b.v-a.v)
  return <section class="clWind"><h3>{tr('Wind origins')}</h3>
    <svg viewBox="-110 -110 220 220" aria-label={tr('Time by source direction')} role="img">
      {[30,50,70,90].map(r=><circle r={r} fill="none" stroke="var(--line)"/>)}
      {bins.slice(0,16).map((v,i)=>{
        const r=15+75*v/(peak||1)
        const x=r*Math.sin(Math.PI/18),y=r*Math.cos(Math.PI/18)
        return v>0&&<path transform={`rotate(${i*22.5})`} fill={v===peak?'var(--accent)':'#559bbb'}
          d={`M-2.6 -14.77 L${-x} ${-y} A${r} ${r} 0 0 1 ${x} ${-y} L2.6 -14.77Z`}>
          <title>{labels[i]} {pct(v)}</title></path>
      })}
      {[0,4,8,12].map(i=><text x={101*Math.sin(i*Math.PI/8)} y={4-101*Math.cos(i*Math.PI/8)}
        text-anchor="middle" fill="currentColor" font-size="12">{labels[i]}</text>)}
    </svg>
    <div>{ranked.filter(x=>x.v).slice(0,3).map(({i,v})=><span>{labels[i]} <b>{pct(v)}</b></span>)}
      <span>{tr('Calm')} <b>{pct(bins[16])}</b></span>
      <small>{num(count)} {tr('complete days')}</small>
      <details><summary>{tr('All directions')}</summary>{labels.map((l,i)=><span>{l} {pct(bins[i])}</span>)}</details>
    </div></section>
}

export function ClimateLens({all,years,channel,sensor,zone,open,year,month,select}:Props){
  const newest=years.at(-1)!
  const setMonth=(m:number)=>select(year,m)
  const [balance,setBalance]=useState(18)
  const [growth,setGrowth]=useState(10)
  function through(y:string){
    const tail=all[y].at(-1)!
    const previousDate=new Date(Date.parse(tail.date)-86400000).toISOString().slice(0,10)
    return y===newest&&previousDate.startsWith(y)&&
      !Object.values(tail.values).some(s=>s.valid===tail.length&&!s.crossing)
      ?{...tail,date:previousDate}:tail
  }
  const last=through(year)
  const finalDay=last.date
  if(month>Number(finalDay.slice(5,7)))return <p role="status">{tr("This period or observation is unavailable.")} <a href="#climate">{tr("Show latest year")}</a></p>
  const choose=(y:string)=>{
    select(y,month>Number(through(y).date.slice(5,7))?0:month)
  }
  const chart=measure(sensor),amount=sensor.kind==='amount'
  const cycle=annualCycle(all,year,channel,amount).map((r,i)=>{
    const expected=year===newest&&i+1===Number(finalDay.slice(5,7))?Number(finalDay.slice(8)):
      new Date(Date.UTC(+year,i+1,0)).getUTCDate()
    const value=amount?r.value:observedMean(all[year].filter(d=>Number(d.date.slice(5,7))===i+1&&d.date<=finalDay),
      expected,channel)
    return {...r,value,partial:r.value===null&&value!==null}
  })
  const points=cycle.flatMap(r=>[r.value,r.mean]).filter((n):n is number=>n!==null)
  const floor=Math.min(...points,amount?0:Infinity)
  const spread=Math.max(...points)-floor||1
  const height=(v:number)=>68-56*(v-floor)/spread
  const series=years.filter(y=>y<=year).map(y=>{
    const {days,expected}=period(all[y],y,month,last)
    const strict=comparison(days,expected,channel,amount)
    const value=amount?strict:observedMean(days,expected,channel)
    return {y,days,expected,value,partial:strict===null}
  })
  const focus=series.at(-1)!
  const {days,expected}=focus
  const stats=indices(days,balance,growth)
  const match=matched(series,channel,amount)
  const ref=match.prior
  const values=series.flatMap(s=>s.value===null?[]:[s.value])
  const low=Math.min(0,...values),high=Math.max(0,...values)
  const pos=(n:number)=>100*(n-low)/(high-low||1)+'%'
  const delta=ref!==null&&match.current!==null?match.current-ref:null
  const air=measure({kind:'temperature',unit:'°C',digits:1})
  const degree=(n:number)=>air.format(n,true)+' '+air.unit+'·d'
  const coverage=(n:number)=>num(n)+' / '+num(expected)+' '+tr('complete days')
  const rain=rainScale()
  const peak=(key:string,kind:string,unit:string,s:typeof stats.peak)=>{
    const m=measure({kind,unit,digits:1})
    return s&&<span>{key} <b>{m.format(s.high)} {m.unit}</b><small>{date(s.highAt,zone,'full')}</small></span>
  }
  const bases=[
    {label:tr('Heating / cooling'),current:balance,set:setBalance,options:[15,16,18,(65-32)*5/9,20]},
    {label:tr('Growing'),current:growth,set:setGrowth,options:[0,5,8,10,12]}
  ]
  return <section class="atlasPanel climateLens">
    <div class="lensHead"><h2>{tr('Climate explorer')}</h2>
      <select aria-label={tr('Report year')} value={year} onChange={e=>choose(e.currentTarget.value)}>
        {years.map(y=><option>{y}</option>)}</select>
      <select aria-label={tr('Report month')} value={month} onChange={e=>setMonth(+e.currentTarget.value)}>
        <option value="0">{tr('Year to last observation')}</option>
        {months().map((m,i)=><option value={i+1} disabled={i+1>Number(finalDay.slice(5,7))}>{m}</option>)}</select>
      <button onClick={()=>{setBalance(18);setGrowth(10);location.hash='climate'}}>{tr('Reset explorer')}</button>
      <button onClick={()=>open(year,month,channel)}>{tr('Inspect archive')} →︎</button></div>
    <p>{tr('Through')} {isoDay(new Date(windowFor(year,month,last).stop-86400000).toISOString().slice(0,10))} · {tr('Each index uses complete days only.')}</p>
    <div class="lensGrid">
    <section><h3>{sensorLabel(sensor)} · {amount?tr('Sum'):tr('Weighted mean')} ({chart.unit})</h3>
      <div class="yearBars">{[...series].reverse().map(s=><button aria-pressed={year===s.y} onClick={()=>choose(s.y)}>
        {s.y}<i>{s.value!==null&&<u style={{left:pos(Math.min(0,s.value)),width:posWidth(s.value,low,high)}}/>}
        </i>
        <b>{s.value===null?'—':chart.format(s.value)+(s.partial?'*':'')}</b></button>)}</div>
      <small>{num(match.count)} / {num(expected)} {tr('matching days')} · {num(match.years.length)} {tr('prior years')}</small>
      {ref!==null && match.current!==null && <small>{tr('Selected')} {chart.format(match.current)} · {tr('Prior mean')} {chart.format(ref)} {chart.unit}</small>}
      <strong>{delta===null?tr('Comparison unavailable'):(delta>0&&chart.format(delta,true)!==chart.format(0,true)?'+':'')+chart.format(delta,true)+' '+chart.unit}</strong>
      <small>{tr('* Partial · Compare complete matching days only.')}</small>
    </section>
    {!!stats.tempDays&&<section><h3>{tr('Thermal demand')}</h3><small>{coverage(stats.tempDays)}</small>
      <span>{tr('Heating')} <b>{degree(stats.heat)}</b></span>
      <span>{tr('Cooling')} <b>{degree(stats.cool)}</b></span>
      <span>{tr('Growing')} <b>{degree(stats.growth)}</b></span>
      <span>{tr('Frost days')} <b>{num(stats.frost)}</b></span>
      <span>{tr('Daily low')} ≥ {threshold('temperature',20)} <b>{num(stats.warm)}</b></span>
      <span>{tr('Daily high')} ≥ {threshold('temperature',30)} <b>{num(stats.hot)}</b></span>
      <details><summary>{tr('Degree day bases')}</summary>
      {bases.map(({label,current,set,options})=>
        <label>{label} <select value={current} onChange={e=>set(+e.currentTarget.value)}>
          {options.map(x=><option value={x}>{threshold('temperature',x)}</option>)}</select></label>)}
      <p>{tr('Duration-weighted daily means. Positive differences only, without an upper cap.')}</p></details>
    </section>}
    {!!(stats.rainDays||stats.sunnyDays||stats.gust||stats.peak)&&<section><h3>{tr('Rain, sun and gusts')}</h3>
      {!!stats.rainDays&&<><small>{coverage(stats.rainDays)}</small>
        <span>{tr('Observed sum')} <b>{rain.format(stats.total)} {rain.unit}</b></span>
        {[1,10].map((mm,i)=><span>{tr('Days')} ≥ {threshold('amount',mm)} <b>{num(i?stats.heavy:stats.wet)}</b></span>)}
        <span>{tr('Wettest day')} <b>{rain.format(stats.wettest!.values.rain.sum)} {rain.unit}</b><small>{isoDay(stats.wettest!.date)}</small></span></>}
      {peak(tr('Peak rain rate'),'rate','mm/h',stats.peak)}
      {peak(tr('Gust'),'wind','m/s',stats.gust)}
      {!!stats.sunnyDays&&<span>{tr('Sunshine duration')} <b>{num(stats.sun,1)} h</b><small>{coverage(stats.sunnyDays)}</small></span>}
    </section>}
    {!!stats.windDays&&<Rose bins={stats.bins} count={stats.windDays}/>}
    </div>
    <SeasonProfile all={all} year={year} month={month} days={days} through={finalDay} select={setMonth}/>
    {!!points.length&&<div class="cycle">
      <h3>{sensorLabel(sensor)} · {year} ({chart.unit})</h3>
      <small>{tr('Solid line · selected year. Dashes · earlier complete months. Select a month to compare.')}</small>
      <div class="cycleMonths">{cycle.map((r,i)=>{
        const next=cycle[i+1]?.value
        const label=months()[i]
        const value=r.value===null?'—':chart.format(r.value)+(r.partial?'*':'')
        const reference=r.mean===null?'—':chart.format(r.mean)
        return <button aria-pressed={month===i+1} disabled={i+1>Number(finalDay.slice(5,7))}
          onClick={()=>setMonth(i+1)} title={label+' · '+value+' / '+reference}>
          <svg aria-hidden="true" viewBox="0 0 100 80" preserveAspectRatio="none">
            {r.mean!==null&&<line x1="30" x2="70" y1={height(r.mean)} y2={height(r.mean)} stroke="var(--muted)" stroke-width="4"/>}
            {r.value!==null&&next!=null&&<line x1="50" x2="150" y1={height(r.value)} y2={height(next)} stroke="var(--accent)" stroke-width="2" vector-effect="non-scaling-stroke"/>}
            {r.value!==null&&<circle cx="50" cy={height(r.value)} r="4" fill="var(--accent)"/>}
          </svg>
          {label}<b>{value}</b><small>{reference}</small><small>{r.full?'1991–2020':'n='+num(r.count)}</small>
        </button>
      })}</div>
    </div>}
  </section>
}
function posWidth(v:number,low:number,high:number){return 100*Math.abs(v)/(high-low||1)+'%'}
