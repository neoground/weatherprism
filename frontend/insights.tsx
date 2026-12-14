import {render} from 'preact'
import {analyze, type Fact, type Report, type Event} from './analysis'
import './insights.css'

type Props={
  data:Report & {sensors:Record<string,{label:string}>; clock:(t:number)=>string; label:(t:number)=>string}
  selected:number; analysis:ReturnType<typeof analyze>
  scales:Record<string,{unit:string;format:(v:number,delta?:boolean)=>string}>
  color:(kind:string,n:number)=>string
  jump:(k:string,i:number)=>void
}
const duration=(s:number)=>{
  const minutes=Math.floor(s/60),h=Math.floor(minutes/60),m=minutes%60
  return h?[h+' h',m?m+' min':''].filter(Boolean).join(' '):minutes+' min'
}
const display=(p:Props,k:string,v:number|null,delta=false)=>{
  if(v===null || !Number.isFinite(v) || !p.scales[k])return '—'
  const scale=p.scales[k]
  const n=scale.format(v,delta).replace('&lt;','<')
  return n+' '+(delta && k==='outHumidity'?'pp':scale.unit)
}
const stamp=(p:Props,i:number)=>{
  const t=p.data.times[i]
  return p.data.label(t)+' · '+p.data.clock(t)
}
const capital=(s:string)=>s.charAt(0).toUpperCase()+s.slice(1)
const uvBand=(v:number)=>v<3?'Low':v<6?'Moderate':v<8?'High':v<11?'Very high':'Extreme'

function describe(p:Props,f:Fact){
  const {conditions:c,rain,deltas}=p.analysis
  const label=p.data.sensors[f.key].label
  const value=display(p,f.key,f.value)
  switch(f.type){
    case 'change':{
      const change=deltas[f.key][3]!
      return [label+(f.value>0?' rose':' fell'),display(p,f.key,Math.abs(f.value),true)+' in '+duration(change.seconds)]
    }
    case 'phase':return [capital(c.precipitation.phase!),label+' · '+value]
    case 'event':return [rain.events.at(-1)?.startKnown?'Recent precipitation':'Partial precipitation event',
      value+' · last wet interval '+p.data.clock(p.data.times[f.at])]
    case 'dry':return ['No measurable rain',duration(f.value)+(rain.lastWet<0?' or longer':'')+' of zero readings']
    case 'fog':return ['Fog possible','Dew point spread '+display(p,'dewpoint',f.value,true)+' · light wind']
    case 'frost':return ['Air below freezing',value+' · outdoor sensor']
    case 'lightning':return ['Lightning detected',f.value+' strikes in interval']
    case 'uv':return [uvBand(f.value)+' UV index',value+' · selected reading']
    default:return ['Peak gust · past hour',value+' at '+p.data.clock(p.data.times[f.at])]
  }
}

function Brief(p:Props){
  const {conditions:c,facts}=p.analysis
  const sky=c.sky?'Estimated '+c.sky:null
  const wet=c.precipitation
  const state=wet.detected?wet.phase||'Precipitation recorded':c.fogPossible?'Fog possible':sky
  const context=[c.illumination,state,c.wind.band?c.wind.band+' wind':null].filter(Boolean).join(' · ')
  if(!facts.length && !context)return null
  return <div class="brief">
    {context && <a href="#evidence" onClick={e=>{
      e.preventDefault()
      const details=document.querySelector<HTMLDetailsElement>('#evidence')
      if(details){details.open=true;details.focus();details.scrollIntoView({block:'nearest'})}
    }}><small>At this observation</small><span>{capital(context)} ↘</span></a>}
    {facts.map(f=>{
      const [headline,detail]=describe(p,f)
      return <button key={f.key+f.type} onClick={()=>p.jump(f.key,p.selected)}>
        <small>{capital(headline)}</small><span>{detail}</span></button>
    })}
  </div>
}

function changes(p:Props,k:string){
  return <div class="deltas">{[1,3,24].map(h=>{
    const v=p.analysis.deltas[k]?.[h]
    return <span><small>{v?.approximate?duration(v.seconds):h+' h'}</small>
      <b>{v && v.delta>0?'+':''}{v?display(p,k,v.delta,true):'—'}</b></span>
  })}</div>
}

// Each segment uses its actual archive time. The previous 24 h end at the selected point.
function trace(p:Props,key:string,partner?:string,bars=false){
  const {data:d,selected:i}=p,end=d.times[i],start=end-86400
  const keys=partner?[key,partner]:[key]
  const points:number[]=[]
  for(let n=i;n>=0&&d.times[n]>start;n--)points.push(n)
  points.reverse()
  const values=keys.flatMap(k=>points.map(n=>d.series[k]?.[n])).filter((v):v is number=>typeof v==='number')
  if(!values.length)return <p>No valid readings in 24 h</p>
  const bottom=bars?0:Math.min(...values)
  const range=Math.max(.01,Math.max(...values)-bottom)
  const x=(t:number)=>Math.max(0,400*(t-start)/86400)
  const y=(v:number)=>76-68*(v-bottom)/range
  const locate=(event:PointerEvent|MouseEvent)=>{
    const rect=(event.currentTarget as SVGElement).getBoundingClientRect()
    const time=start+86400*(event.clientX-rect.left)/rect.width
    return points.find(n=>d.times[n]>=time && d.times[n]-d.durations[n]<=time)
  }
  return <div class="trace">
    <output/>
    <svg viewBox="0 0 400 82" preserveAspectRatio="none" aria-hidden="true"
      onPointerMove={e=>{
        const n=locate(e)
        const out=e.currentTarget.previousElementSibling!
        out.textContent=n===undefined?'No interval':stamp(p,n)+' · '+keys.map(k=>display(p,k,d.series[k][n])).join(' / ')
      }}
      onPointerLeave={e=>{e.currentTarget.previousElementSibling!.textContent=''}}
      onClick={e=>{const n=locate(e);if(n!==undefined)p.jump(key,n)}}>
      {[0,100,200,300,400].map(u=><path d={'M'+u+' 3V78'} stroke="var(--line)" stroke-dasharray="3 4"/>)}
      <path d="M0 76H400" stroke="var(--line)"/>
      {keys.map((k,j)=>points.map(n=>{
        const v=d.series[k]?.[n],t=d.times[n],a=t-d.durations[n]
        if(v==null || (bars&&a<start))return null
        if(bars)return v>0?<rect x={x(a)} y={y(v)} height={76-y(v)} width={Math.max(.7,(x(t)-x(a))*.86)} fill={p.color('amount',v)}/>:<path d={`M${x(a)} 76H${x(t)}`} stroke="var(--trace)" stroke-width="2"/>
        const prev=d.series[k][n-1]
        const ink=j?'var(--muted)':'var(--trace)'
        if(n===points[0] || a!==d.times[n-1] || prev==null)return <circle cx={x(t)} cy={y(v)} r="1.7" fill={ink}/>
        return <path d={`M${x(a)} ${y(prev)}L${x(t)} ${y(v)}`} stroke={ink} stroke-width={j?1.4:2.2} stroke-linecap="round"/>
      }))}
    </svg>
    <div><small>−24 h</small><small>−12 h</small><small>{d.clock(end)}</small></div>
  </div>
}

function EventRow({p,event:e}:{p:Props;event:Event}){
  const d=p.data
  const start=d.times[e.start]-d.durations[e.start]
  return <div class="eventRow">
    <button onClick={()=>p.jump('rain',e.start)}>{d.label(start)} · {d.clock(start)} ↗<small>{e.startKnown?'First wet interval':'Partial start'}</small></button>
    <span>{duration(d.times[e.last]-start)}<small>{e.status==='recent'?'Open':capital(e.status)}</small></span>
    <span>{display(p,'rain',e.sum)}<small>Observed amount</small></span>
    {e.peakRate===null?<span>—<small>Rate unavailable</small></span>:
      <button onClick={()=>p.jump('rainRate',e.peak)}>{display(p,'rainRate',e.peakRate)} ↗<small>Peak rate · {d.clock(d.times[e.peak])}</small></button>}
    <button class="replayWet" onClick={()=>p.jump('rain',e.last)}>Replay ↗<small>Last wet · {d.clock(d.times[e.last])}</small></button>
  </div>
}

function Rain(p:Props){
  const {rain,rainWindows}=p.analysis
  return <section class="rainDetail">
    <h3><button onClick={()=>p.jump('rain',p.selected)}>Precipitation ↗</button></h3>
    <p>{rain.dry===null?'Interval amount unavailable':rain.dry===0?'Wet interval':(rain.lastWet<0?'At least ':'')+duration(rain.dry)+' without measured rain'}</p>
    {trace(p,'rain',undefined,true)}
    <div class="deltas">{rainWindows.map((v,i)=><span>
      <small>{[1,6,24][i]} h{v.coverage<1?' · '+Math.floor(100*v.coverage)+'%':''}</small>
      <b>{display(p,'rain',v.total)}</b>
    </span>)}</div>
    {rain.events.length>0&&<button class="openLog" onClick={()=>{
      const log=document.querySelector<HTMLDetailsElement>('.eventList')!
      log.open=true
      log.querySelector('summary')?.focus()
    }}>Inspect {rain.events.length} rain {rain.events.length===1?'event':'events'} ↘</button>}
  </section>
}

function Wind(p:Props){
  const {wind}=p.analysis
  const from=wind.from
  const consistency=wind.persistence
  const values=[wind.mean.mean,wind.mean.high,wind.gust.high]
  const max=Math.max(...values.map(v=>v??0),.1)
  return <section class="windDetail"><h3><button onClick={()=>p.jump('windSpeed',p.selected)}>Wind structure ↗</button></h3>
    <p>Past hour · {duration(wind.mean.seconds)} with speed readings</p>
    <div class="windBars">{values.map((v,i)=><div>
      <span>{['Mean speed','Peak speed','Peak gust'][i]}</span><b>{display(p,i===2?'windGust':'windSpeed',v)}</b>
      <i>{v!==null && <em style={{width:100*v/max+'%',background:p.color('wind',v)}}/>}</i>
    </div>)}</div>
    <p>{from!==null?'Vector mean from '+(Math.round(from)%360)+'°':wind.calm===3600?'Calm throughout':'No reliable mean direction'}
    {consistency!==null && wind.covered>=2880?' · '+Math.round(consistency*100)+'% directional persistence':''}</p></section>
}

function Solar(p:Props){
  const {sun,uv,conditions:c}=p.analysis
  const rad=p.data.order.includes('radiation')
  const reference=rad&&p.data.order.includes('maxSolarRad')
  return <section class="solarDetail"><h3><button onClick={()=>p.jump(rad?'radiation':'UV',p.selected)}>Solar exposure ↗</button></h3>
    <p>{reference?'Irradiance · grey shows the clear-sky model':rad?'Measured irradiance · past 24 h':'UV index · past 24 h'}</p>
    {trace(p,rad?'radiation':'UV',reference?'maxSolarRad':undefined)}
    {rad && <p>Observed energy · {sun.weighted===null?'—':(sun.weighted/3600000).toFixed(2)+' kWh/m² over '+duration(sun.seconds)}</p>}
    {uv!==null && <div class="uvLevel">
      <b>UV {uv.toFixed(1)} · {uvBand(uv)}</b>
      <div>{[0,3,6,8,11].map((v,i)=><span style={{background:p.color('uv',v),flex:[3,3,2,3,2][i]}}/>)}
        <i style={{left:Math.min(100,uv/13*100)+'%'}}/></div></div>}
    {c.solarRatio!==null&&<small>Recent irradiance · {Math.round(100*c.solarRatio)}% of modeled clear sky</small>}
  </section>
}

function Instruments(p:Props){
  const {data:d,analysis:a,selected:i}=p,k=a.pressureKey,c=a.conditions
  const has=(key:string)=>d.order.includes(key)
  const pressure=a.pressure
  const temp=has('outTemp'),dew=has('dewpoint')
  const notes=[
    c.sky?'Sky estimate · '+c.sky+' from measured and modeled solar radiation.':'Sky estimate unavailable without adequate daytime reference readings.',
    c.precipitation.detected===null?'No precipitation evidence available.':c.precipitation.detected?
      'Gauge signal · '+(c.precipitation.phase||'type unknown')+(c.precipitation.phaseSource?' using '+d.sensors[c.precipitation.phaseSource].label:'')+'.':'No positive precipitation signal in this interval.',
    c.precipitation.rate!==null?'Reported rate · '+display(p,'rainRate',c.precipitation.rate)+' ('+c.precipitation.intensity+'). Event totals use interval amounts only.':null,
    c.fogPossible?'Fog is possible given near saturation and light wind. Visibility is unmeasured.':null,
    c.wetGroundPossible?'Recent precipitation suggests the ground may still be wet.':null,
    c.snowDepth!==null?'Measured snow depth · '+display(p,'snowDepth',c.snowDepth):null,
    c.lightningCount!==null?'Recorded lightning strikes · '+c.lightningCount:null,
    c.season?'Station season · '+c.season:null
  ]
  return <div class="insights">
    <div class="sectionHead"><h2>Weather in context</h2><span>{stamp(p,i)} · trailing intervals</span></div>
    <div class="investigate">
    {has(k)&&<section class="pressureDetail">
      <h3><button onClick={()=>p.jump(k,i)}>{d.sensors[k].label} ↗</button></h3>
      <p>{pressure?pressure.shape+' over '+duration(pressure.delta.seconds):'Three-hour tendency unavailable'}
      {pressure?.turn!=null && ' · turn at '+d.clock(d.times[pressure.turn])}</p>
      {trace(p,k)}{changes(p,k)}
    </section>}
    {has('rain')&&<Rain {...p}/>}
    {temp&&<section class="tempDetail">
      <h3><button onClick={()=>p.jump('outTemp',i)}>Temperature & moisture ↗</button></h3>
      <p>{dew?'Air · grey shows dew point':'Air temperature · past 24 h'}</p>
      {trace(p,'outTemp',dew?'dewpoint':undefined)}
      {changes(p,'outTemp')}
      {c.dewSpread!==null && <p>Dew point spread · {display(p,'outTemp',c.dewSpread,true)}</p>}
    </section>}
    {has('windSpeed')&&<Wind {...p}/>}
    {(has('radiation')||has('UV'))&&<Solar {...p}/>}
    {has('outHumidity')&&<section class="humidityDetail"><h3><button onClick={()=>p.jump('outHumidity',i)}>Relative humidity ↗</button></h3>
      <p>Change in percentage points</p>
      {trace(p,'outHumidity')}{changes(p,'outHumidity')}
      {has('outWetbulb')&&<p>Wet bulb · {display(p,'outWetbulb',d.series.outWetbulb[i])}</p>}
    </section>}
    </div>
    {has('rain')&&a.rain.events.length>0&&<details class="eventList">
      <summary>Rain event history · {a.rain.events.length} observed{a.rain.events.at(-1)?.status==='recent'?' · one open':''}</summary>
      <p>Events are separated by {duration(a.rain.separation)} of measured zero amounts. Duration spans the first to last wet interval. Choose a start, peak or final interval to replay it.</p>
      {a.rain.events.slice().reverse().map(e=><EventRow key={e.start} p={p} event={e}/>)}
    </details>}
    <details id="evidence" tabIndex={-1}><summary>How to read these conditions</summary>
      {notes.map(note=>note&&<p>{note}</p>)}
      <p>Changes compare available endpoints. Gaps interrupt traces and dry spells. A dash means insufficient evidence. Estimates are local interpretations of station readings.</p>
    </details>
  </div>
}

export function showInsights(brief:HTMLElement,body:HTMLElement,p:Props|null){
  render(p?<Brief {...p}/>:null,brief)
  render(p?<Instruments {...p}/>:null,body)
}
