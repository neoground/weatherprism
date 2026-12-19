import {WeatherTip} from './weather-tip'
import {geometry,inspect} from './traces'
import {t as tr,num,sensorLabel,bearing} from './locale.ts'
import {render} from 'preact'
import {analyze, type Fact, type Report, type Event} from './analysis'
import './insights.css'

type Props={
  data:Report & {sensors:Record<string,{label:string;kind:string}>; clock:(t:number)=>string; label:(t:number)=>string}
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
  return n+' '+(delta && k==='outHumidity'?tr('pp'):scale.unit)
}
const stamp=(p:Props,i:number)=>{
  const t=p.data.times[i]
  return p.data.label(t)+' · '+p.data.clock(t)
}
const capital=(s:string)=>s.charAt(0).toUpperCase()+s.slice(1)
const uvBand=(v:number)=>tr(v<3?'UV::Low':v<6?'Moderate':v<8?'UV::High':v<11?'Very high':'Extreme')

function describe(p:Props,f:Fact){
  const {conditions:c,rain,deltas}=p.analysis
  const label=sensorLabel(p.data.sensors[f.key])
  const value=display(p,f.key,f.value)
  switch(f.type){
    case 'sample':return [label,value+' · '+p.data.clock(p.data.times[f.at])]
    case 'yesterday':return [f.value>0?tr('Warmer than 24 h ago'):tr('Cooler than 24 h ago'),display(p,f.key,Math.abs(f.value),true)]
    case 'saturation':return [tr('Air near saturation'),tr('Dew point spread')+' · '+display(p,f.key,f.value,true)]
    case 'warm':return [tr('Unusually warm this month'),tr('90th percentile of daily highs')+' · '+value]
    case 'cold':return [tr('Unusually cold this month'),tr('10th percentile of daily lows')+' · '+value]
    case 'higher':case 'nearHigh':return [f.type==='higher'?tr('Above past monthly highs'):tr('Near past monthly high'),tr('Same month in prior years')+' · '+value]
    case 'lower':case 'nearLow':return [f.type==='lower'?tr('Below past monthly lows'):tr('Near past monthly low'),tr('Same month in prior years')+' · '+value]
    case 'wettest':return [tr('Wettest day in 90 days'),tr('Rain')+' · '+value]
    case 'dryDays':case 'wetDays':case 'hotDays':case 'iceDays':{
      const names={dryDays:tr('Days without rain'),wetDays:tr('Wet days'),hotDays:tr('Hot days'),iceDays:tr('Ice days')}
      return [names[f.type],tr('At least {n} consecutive days through yesterday',{n:f.value})]
    }
    case 'earlierHigh':return [tr('Earlier high above past monthly highs'),value+' · '+p.data.clock(p.data.times[f.at])]
    case 'dryBreak':return [tr('Rain after a dry spell'),tr('At least {n} consecutive days through yesterday',{n:f.value})]
    case 'windCooling':case 'humidCooling':{
      const k=f.type==='windCooling'?'windSpeed':'outHumidity'
      return [f.type==='windCooling'?tr('Cooler and windier'):tr('Cooler and more humid'),
        '−'+display(p,'outTemp',-f.value,true)+' · +'+display(p,k,deltas[k][3]!.delta,true)+' · 3 h']
    }
    case 'change':{
      const change=deltas[f.key][3]!
      const rapid=['barometer','pressure'].includes(f.key) && Math.abs(f.value)>=4
      return [rapid?(f.value>0?tr('Pressure rising rapidly'):tr('Pressure falling rapidly')):label+' '+tr(f.value>0?'increased':'fell'),
        display(p,f.key,Math.abs(f.value),true)+' · '+duration(change.seconds)]
    }
    case 'phase':return [capital(tr(c.precipitation.phase!)),label+' · '+value]
    case 'event':return [rain.events.at(-1)?.startKnown?tr("Recent precipitation"):tr("Partial precipitation event"),
      value+' · '+tr('last wet interval')+' '+p.data.clock(p.data.times[f.at])]
    case 'dry':return [tr("No measurable rain"),f.value>=172800
      ?tr('For at least {days} days',{days:Math.floor(f.value/86400)})
      :tr('For at least {hours} hours',{hours:Math.floor(f.value/3600)})]
    case 'fog':return [tr("Fog possible"),tr('Dew point spread')+' '+display(p,'dewpoint',f.value,true)+' · '+tr('light wind')]
    case 'ice':return [tr('Ice possible on wet surfaces'),value+' · '+tr('Recent precipitation')]
    case 'groundFrost':return [tr('Ground frost possible'),value+' · '+tr('Air temperature')]
    case 'frost':return [tr("Air below freezing"),value+' · '+tr('outdoor sensor')]
    case 'lightning':return [tr("Lightning detected"),f.value+' '+tr('strikes in interval')]
    case 'uv':return [tr('UV index')+' · '+uvBand(f.value),value+' · '+tr('selected reading')]
    default:return [tr("Peak gust · past hour"),value+' '+tr('at')+' '+p.data.clock(p.data.times[f.at])]
  }
}

function Brief(p:Props){
  const {conditions:c,facts}=p.analysis
  const sky=c.sky?tr('Estimated')+' '+tr(c.sky):null
  const wet=c.precipitation
  const state=wet.detected?wet.phase?tr(wet.phase):tr('Precipitation recorded'):c.fogPossible?tr("Fog possible"):sky
  const context=[c.illumination?tr(c.illumination):null,state,c.wind.speed===0?tr('No wind detected'):c.wind.speed!==null && c.wind.speed<.5?tr('Very light breeze'):c.wind.band?tr(c.wind.band+' wind'):null].filter(Boolean).join(' · ')
  const count=facts.length+Number(Boolean(context))
  return <><div class="brief">
    {context && <a href="#evidence" onClick={e=>{
      e.preventDefault()
      const details=document.querySelector<HTMLDetailsElement>('#evidence')
      if(details){details.open=true;details.focus();details.scrollIntoView({block:'nearest'})}
    }}><small>{tr("At this observation")}</small><span>{capital(context)}&nbsp;↘︎</span></a>}
    {!count && <div><small>{tr('At this observation')}</small><span>{p.data.clock(p.data.times[p.selected])} · {tr('Unavailable')}</span></div>}
    {count<2 && <div><small>{capital(tr('intervals'))}</small><span>{num(p.selected+1)} · {p.data.label(p.data.times[0])} – {p.data.label(p.data.times[p.selected])}</span></div>}
    {facts.map(f=>{
      const [headline,detail]=describe(p,f)
      return <button key={f.key+f.type} onClick={()=>p.jump(f.key,f.type==='earlierHigh'?f.at:p.selected)}>
        <small>{capital(headline)}</small><span>{detail}</span></button>
    })}
  </div>
  {p.data.preferences?.weather_tips!==false && <WeatherTip analysis={p.analysis} sky={p.data.sky}/>}</>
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
  if(!values.length)return <p>{tr("No valid readings in 24 h")}</p>
  const bottom=bars?0:Math.min(...values)
  const range=Math.max(.01,Math.max(...values)-bottom)
  const x=(t:number)=>Math.max(0,400*(t-start)/86400)
  const y=(v:number)=>76-68*(v-bottom)/range
  const locate=(event:PointerEvent|MouseEvent)=>{
    const rect=(event.currentTarget as SVGElement).getBoundingClientRect()
    const time=start+86400*(event.clientX-rect.left)/rect.width
    return inspect(d,d.series[key],points[0],i,time,bars?6*86400/rect.width:0)
  }
  return <div class="trace">
    <output/>
    <svg viewBox="0 0 400 82" preserveAspectRatio="none" aria-hidden="true"
      onPointerMove={e=>{
        const n=locate(e)
        const out=e.currentTarget.previousElementSibling!
        out.textContent=n===undefined?tr("No interval"):stamp(p,n)+' · '+keys.map(k=>display(p,k,d.series[k][n])).join(' / ')
      }}
      onPointerLeave={e=>{e.currentTarget.previousElementSibling!.textContent=''}}
      onClick={e=>{const n=locate(e);if(n!==undefined)p.jump(key,n)}}>
      <defs><linearGradient id={'context-'+key} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="76" y2="8">
        {Array.from({length:9},(_,i)=><stop offset={i/8} stop-color={p.color(d.sensors[key].kind,bottom+range*i/8)}/>)}
      </linearGradient></defs>
      {[0,100,200,300,400].map(u=><path d={'M'+u+' 3V78'} stroke="var(--line)" stroke-dasharray="3 4"/>)}
      <path d="M0 76H400" stroke="var(--line)"/>
      {keys.map((k,j)=>{
        const shape=geometry(d,points,d.series[k],x,y,bars?'bar':'line',400)
        const ink=j?'var(--muted)':'url(#context-'+key+')'
        return <g key={k}>
          {shape.bars&&<path d={shape.bars} fill={ink}/>}
          {shape.range&&<path d={shape.range} stroke={ink} opacity=".45" stroke-width="2"/>}
          {shape.line&&<path d={shape.line} fill="none" stroke={ink} stroke-width={j?1.4:2.2} stroke-linejoin="round" stroke-linecap="round"/>}
        </g>
      })}
    </svg>
    <div><small>−24 h</small><small>−12 h</small><small>{d.clock(end)}</small></div>
  </div>
}

function EventRow({p,event:e}:{p:Props;event:Event}){
  const d=p.data
  const start=d.times[e.start]-d.durations[e.start]
  return <div class="eventRow">
    <button onClick={()=>p.jump('rain',e.start)}>{d.label(start)} · {d.clock(start)} ↗︎<small>{e.startKnown?tr("First wet interval"):tr("Partial start")}</small></button>
    <span>{duration(d.times[e.last]-start)}<small>{e.status==='recent'?tr("Open"):tr(capital(e.status))}</small></span>
    <span>{display(p,'rain',e.sum)}<small>{tr("Observed amount")}</small></span>
    {e.peakRate===null?<span>—<small>{tr("Rate unavailable")}</small></span>:
      <button onClick={()=>p.jump('rainRate',e.peak)}>{display(p,'rainRate',e.peakRate)} ↗︎<small>{tr("Peak rate")} · {d.clock(d.times[e.peak])}</small></button>}
    <button class="replayWet" onClick={()=>p.jump('rain',e.last)}>{tr("Replay")} ↗︎<small>{tr("Last wet")} · {d.clock(d.times[e.last])}</small></button>
  </div>
}

function Rain(p:Props){
  const {rain,rainWindows}=p.analysis
  return <section class="rainDetail">
    <h3><button onClick={()=>p.jump('rain',p.selected)}>{tr("Precipitation")} ↗︎</button></h3>
    <p>{rain.dry===null?tr("Interval amount unavailable"):rain.dry===0?tr("Wet interval"):rain.lastWet<0?tr('No rain recorded for at least {time}',{time:duration(rain.dry)}):tr('{time} since last measured rain',{time:duration(rain.dry)})}</p>
    {trace(p,'rain',undefined,true)}
    <div class="deltas">{rainWindows.map((v,i)=><span>
      <small>{[1,6,24][i]} h{v.coverage<1?' · '+Math.floor(100*v.coverage)+'%':''}</small>
      <b>{display(p,'rain',v.total)}</b>
    </span>)}</div>
    {rain.events.length>0&&<button class="openLog" onClick={()=>{
      const log=document.querySelector<HTMLDetailsElement>('.eventList')!
      log.open=true
      log.querySelector('summary')?.focus()
    }}>{rain.events.length===1?tr('Inspect one event'):tr('Inspect {n} rain events',{n:rain.events.length})} ↘︎</button>}
  </section>
}

function Wind(p:Props){
  const {wind}=p.analysis
  const from=wind.from
  const consistency=wind.covered>=2880?wind.persistence:null
  const peak=wind.gust.peak
  const source=wind.gust.high && peak>=0?bearing(p.data.series.windGustDir?.[peak]??NaN):''
  const values=[wind.mean.mean,wind.mean.high,wind.gust.high]
  const max=Math.max(...values.map(v=>v??0),.1)
  return <section class="windDetail"><h3><button onClick={()=>p.jump('windSpeed',p.selected)}>{tr("Wind structure")} ↗︎</button></h3>
    <p>{tr("Past hour")} · {duration(wind.mean.seconds)} {tr("with speed readings")}</p>
    <div class="windBars">{values.map((v,i)=><div>
      <span>{[tr("Mean speed"),tr("Peak speed"),tr("Peak gust")][i]}</span><b>{i===2 && source && <span class="gust">{source} · </span>}{display(p,i===2?'windGust':'windSpeed',v)}</b>
      <i>{v!==null && <em style={{width:100*v/max+'%',background:i===2?'var(--gust)':p.color('wind',v)}}/>}</i>
    </div>)}</div>
    <p>{from!==null?tr('Vector mean from')+' '+(Math.round(from)%360)+'° '+bearing(from):wind.calm===3600?tr("Calm throughout"):tr("No reliable mean direction")}
    </p>
    {consistency!==null && <div class="persistence">
      <span>{tr('Directional persistence')}</span><b>{num(consistency*100)}%</b>
      <meter min="0" max="1" value={consistency} aria-label={tr('Directional persistence')}/>
      <small>{tr('Variable')}</small><small>{tr('Steady')}</small>
    </div>}</section>
}

function Solar(p:Props){
  const {sun,uv,conditions:c}=p.analysis
  const rad=p.data.order.includes('radiation')
  const reference=rad&&p.data.order.includes('maxSolarRad')
  return <section class="solarDetail"><h3><button onClick={()=>p.jump(rad?'radiation':'UV',p.selected)}>{tr("Solar exposure")} ↗︎</button></h3>
    <p>{reference?tr("Irradiance · grey shows the clear-sky model"):rad?tr("Measured irradiance · past 24 h"):tr("UV index · past 24 h")}</p>
    {trace(p,rad?'radiation':'UV',reference?'maxSolarRad':undefined)}
    {rad && <p>{tr("Observed energy")} · {sun.weighted===null?'—':num(sun.weighted/3600000,2)+' kWh/m² '+tr('over')+' '+duration(sun.seconds)}</p>}
    {uv!==null && <div class="uvLevel">
      <b>UV {num(uv,1)} · {uvBand(uv)}</b>
      <div>{[0,3,6,8,11].map((v,i)=><span style={{background:p.color('uv',v),flex:[3,3,2,3,2][i]}}/>)}
        <i style={{left:Math.min(100,uv/13*100)+'%'}}/></div></div>}
    {c.solarRatio!==null&&<small>{tr("Recent irradiance")} · {Math.round(100*c.solarRatio)}% {tr("of modeled clear sky")}</small>}
  </section>
}

function Instruments(p:Props){
  const {data:d,analysis:a,selected:i}=p,k=a.pressureKey,c=a.conditions
  const has=(key:string)=>d.order.includes(key)
  const pressure=a.pressure
  const temp=has('outTemp'),dew=has('dewpoint')
  const notes=[
    c.sky?tr('Sky estimate')+' · '+tr(c.sky)+' '+tr('from measured and modeled solar radiation.'):tr("Sky estimate unavailable without adequate daytime reference readings."),
    c.precipitation.detected===null?tr("No precipitation evidence available."):c.precipitation.detected?
      tr('Gauge signal')+' · '+tr(c.precipitation.phase||'type unknown')+(c.precipitation.phaseSource?' '+tr('using')+' '+sensorLabel(d.sensors[c.precipitation.phaseSource]):'')+'.':tr("No positive precipitation signal in this interval."),
    c.precipitation.rate!==null?tr('Reported rate')+' · '+display(p,'rainRate',c.precipitation.rate)+' ('+tr(c.precipitation.intensity==='light'?'light intensity':c.precipitation.intensity!)+'). '+tr('Event totals use interval amounts only.'):null,
    c.fogPossible?tr("Fog is possible given near saturation and light wind. Visibility is unmeasured."):null,
    c.wetGroundPossible?tr("Recent precipitation suggests the ground may still be wet."):null,
    c.snowDepth!==null?tr('Measured snow depth')+' · '+display(p,'snowDepth',c.snowDepth):null,
    c.lightningCount!==null?tr('Recorded lightning strikes')+' · '+c.lightningCount:null,
    c.season?tr('Station season')+' · '+tr(c.season):null
  ]
  return <div class="insights">
    <div class="sectionHead"><h2>{tr("Weather in context")}</h2><span>{stamp(p,i)} · {tr("trailing intervals")}</span></div>
    <div class="investigate">
    {has(k)&&<section class="pressureDetail">
      <h3><button onClick={()=>p.jump(k,i)}>{sensorLabel(d.sensors[k])} ↗︎</button></h3>
      <p>{pressure?tr(pressure.shape)+' '+tr('over')+' '+duration(pressure.delta.seconds):tr("Three-hour tendency unavailable")}
      {pressure?.turn!=null && ' · '+tr('turn at')+' '+d.clock(d.times[pressure.turn])}</p>
      {trace(p,k)}{changes(p,k)}
    </section>}
    {has('rain')&&<Rain {...p}/>}
    {temp&&<section class="tempDetail">
      <h3><button onClick={()=>p.jump('outTemp',i)}>{tr("Temperature & moisture")} ↗︎</button></h3>
      <p>{dew?tr("Air · grey shows dew point"):tr("Air temperature · past 24 h")}</p>
      {trace(p,'outTemp',dew?'dewpoint':undefined)}
      {changes(p,'outTemp')}
      {c.dewSpread!==null && <p>{tr('Dew point spread')} · {display(p,'outTemp',c.dewSpread,true)}</p>}
    </section>}
    {has('windSpeed')&&<Wind {...p}/>}
    {(has('radiation')||has('UV'))&&<Solar {...p}/>}
    {has('outHumidity')&&<section class="humidityDetail"><h3><button onClick={()=>p.jump('outHumidity',i)}>{tr("Relative humidity")} ↗︎</button></h3>
      <p>{tr("Change in percentage points")}</p>
      {trace(p,'outHumidity')}{changes(p,'outHumidity')}
      {has('outWetbulb')&&<p>{tr("Wet bulb")} · {display(p,'outWetbulb',d.series.outWetbulb[i])}</p>}
    </section>}
    </div>
    {has('rain')&&a.rain.events.length>0&&<details class="eventList">
      <summary>{tr("Rain event history")} · {a.rain.events.length} {tr('observed')}{a.rain.events.at(-1)?.status==='recent'?' · '+tr('one open'):''}</summary>
      <p>{tr('Events are separated by {duration} of measured zero amounts. Duration spans the first to last wet interval. Choose a start, peak or final interval to replay it.',{duration:duration(a.rain.separation)})}</p>
      {a.rain.events.slice().reverse().map(e=><EventRow key={e.start} p={p} event={e}/>)}
    </details>}
    <details id="evidence" tabIndex={-1}><summary>{tr("How to read these conditions")}</summary>
      <ul>{notes.map(note=>note&&<li>{note}</li>)}</ul>
      <p>{tr("Changes compare available endpoints. Gaps interrupt traces and dry spells. A dash means insufficient evidence. Estimates are local interpretations of station readings.")}</p>
    </details>
  </div>
}

export function showInsights(brief:HTMLElement,body:HTMLElement,p:Props|null){
  render(p?<Brief {...p}/>:null,brief)
  render(p?<Instruments {...p}/>:null,body)
}
