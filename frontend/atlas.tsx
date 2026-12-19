import {RecordBook} from './record-book'
import {grid} from './axes'
import {t as tr,num,date,months as monthLabels,measure,threshold,rainScale,isoDay,sensorLabel,exportScale} from './locale.ts'
import {render} from 'preact'
import {useEffect,useState} from 'preact/hooks'
import './atlas.css'
import {ClimateLens} from './climate-lens'
import {observedMean,standout,type Day} from './climate'
import {RainCalendar} from './spells'


type Sensor={label:string;kind:string;unit:string;digits:number}
type Index={years:Record<string,string>; sensors:Record<string,Sensor>}
type Props={archive:Index; recover:()=>Promise<boolean>; embedded?:Record<string,Day[]>; climate:boolean; temp:string;speed:string
  station:string;zone:string;demo:boolean; recent:Record<string,number>;color:(kind:string,v:number)=>string}
const pad=(n:number)=>String(n).padStart(2,'0')
const size=(year:string,m:number)=>new Date(Date.UTC(+year,m,0)).getUTCDate()
const countDays=(year:string)=>size(year,2)+337
const mm=(d:Day)=>Number(d.date.slice(5,7))
const cache=new Map<string,Promise<Day[]>>()

async function loadYear(y:string,p:Props){
  if(p.embedded?.[y]) return p.embedded[y]
  const file=p.archive.years[y]
  if(!/^year-[0-9a-f]{64}\.json$/.test(file))throw Error('Invalid archive file')
  const existing=cache.get(file)
  if(existing)return existing
  const get=async(reload=false)=>{
    const controller=new AbortController()
    const timer=setTimeout(()=>controller.abort(),20000)
    let bytes:ArrayBuffer
    try{
      const r=await fetch('./data/archive/'+file,{signal:controller.signal,cache:reload?'reload':'default'})
      if(!r.ok)throw Error('Archive unavailable')
      bytes=await r.arrayBuffer()
    }finally{clearTimeout(timer)}

    if(globalThis.crypto?.subtle){
      const hash=await crypto.subtle.digest('SHA-256',bytes)
      if('year-'+Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,'0')).join('')+'.json'!==file)
        throw Error('Invalid archive hash')
    }
    const rows:Day[]=JSON.parse(new TextDecoder().decode(bytes))
    if(!Array.isArray(rows)||rows.some(d=>!d.date.startsWith(y+'-')))throw Error('Wrong year')
    return rows
  }
  cache.set(file,get().catch(async error=>{
    if(!navigator.onLine)throw error
    await new Promise(resolve=>setTimeout(resolve,800))
    return get(true)
  }))
  try{return await cache.get(file)!}catch(e){cache.delete(file);throw e}
}

function summarize(days:Day[],key:string){
  let low=Infinity,high=-Infinity,lowAt=0,highAt=0,valid=0,total=0,weighted=0,complete=0,count=0
  for(const d of days){
    const s=d.values[key]
    if(!s)continue
    if(s.low<low){low=s.low;lowAt=s.lowAt}
    if(s.high>high){high=s.high;highAt=s.highAt}
    valid+=s.valid
    count+=s.count
    weighted+=s.weighted||0
    total+=s.sum||0
    if(!s.crossing && s.valid===d.length)complete++
  }
  return {low,high,lowAt,highAt,valid,count,complete,mean:valid?weighted/valid:NaN,total:valid?total:NaN}
}
type Summary=ReturnType<typeof summarize>
type Col=Summary & {name:string;id:string;expected:number;future:boolean}
function display(sensor:Sensor,p:Props){
  const converted=measure(sensor)
  return {unit:converted.unit,fmt:(v:number)=>converted.format(v),tick:converted.tick}
}
const stamp=(t:number,p:Props)=>t?date(t,p.zone,'full'):tr('No reading')
const periodLabel=(s:string)=>s.length===10?isoDay(s):monthLabels()[Number(s.slice(-2))-1]+' '+s.slice(0,4)
function Columns({cols,sensor,p}:{cols:Col[];sensor:Sensor;p:Props}){
  const {unit,fmt}=display(sensor,p)
  const amount=sensor.kind==='amount'
  const [focus,setFocus]=useState(-1)
  const active=cols[focus]
  const included=cols.filter(c=>c.valid)
  if(!included.length)return <p>{tr("No valid readings in this period.")}</p>
  const {bottom,top,ticks}=grid(amount?0:Math.min(...included.map(c=>c.low)),
    Math.max(...included.map(c=>amount?c.total:c.high)),measure(sensor).convert,sensor.kind)
  const y=(n:number)=>100*(n-bottom)/(top-bottom)+'%'
  return <div class="rangePlot">
    <div class="axis">{ticks.reverse().map(t=><span>{t.label}</span>)}</div>
    <div class="columns" style={{'--step':100/(ticks.length-1)+'%'}}>{cols.map((c,i)=>{
      const label= c.future?tr("Beyond archive"):!c.valid?tr("No data"):amount?fmt(c.total):[c.low,c.mean,c.high].map(fmt).join(' / ')
      return <button aria-label={periodLabel(c.id)+' '+label+' '+unit} key={c.id}
        onFocus={()=>setFocus(i)} onClick={()=>setFocus(i)} onPointerEnter={()=>setFocus(i)}
        class={focus===i?'hotCol':''}>
        {c.future?<i class="beyond"/>:c.valid?(amount?<i class="amount" style={{height:y(c.total),background:p.color('amount',c.total/c.valid*86400)}}/>:
          <><i style={{bottom:y(c.low),height:100*(c.high-c.low)/(top-bottom)+'%',background:`linear-gradient(${p.color(sensor.kind,c.high)},${p.color(sensor.kind,c.low)})`}}/>
          <b style={{bottom:y(c.mean)}}/></>):<em>×</em>}
        {c.complete<c.expected && c.valid>0 && <u/>}
        <small>{c.name}</small>
      </button>
    })}</div>
    <div class="plotReadout">{active?<>{periodLabel(active.id)} · {active.future?tr("Beyond latest observation"):!active.valid?tr("No samples"):amount?fmt(active.total)+' '+unit:
      tr("Low")+' '+fmt(active.low)+' · '+tr('Mean')+' '+fmt(active.mean)+' · '+tr("High")+' '+fmt(active.high)+' '+unit} · {active.complete}/{active.expected} {tr("complete days")}</>:
      <>{tr("Select a column for details")} · {amount?tr("Observed sum"):tr("Low to high · dot marks weighted mean")} · △ {tr("partial")} · × {tr("missing")}</>}</div>
  </div>
}

function Totals({s,expected,sensor,p}:{s:Summary;expected:number;sensor:Sensor;p:Props}){
  const {unit,fmt}=display(sensor,p)
  const entries=sensor.kind==='amount'?[[tr("Observed sum"),s.total,tr("Valid intervals only")] as const]:
    [[tr("Lowest"),s.low,stamp(s.lowAt,p)],[tr("Weighted mean"),s.mean,tr("By interval duration")],[tr("Highest"),s.high,stamp(s.highAt,p)]] as const
  return <div class={entries.length===1?"totals single":"totals"}>{entries.map(([label,value,note])=><div><span>{label}</span>
    <strong style={{color:p.color(sensor.kind,value)}}>{fmt(value)} <small>{unit}</small></strong><small>{note}</small></div>)}
    {entries.length===3 && s.high>s.low && s.mean>=s.low && s.mean<=s.high &&
      <section aria-hidden="true" class="archiveRange">
        <div class="rail" style={{background:`linear-gradient(90deg,${Array.from({length:9},(_,i)=>
          p.color(sensor.kind,s.low+(s.high-s.low)*i/8)).join(',')})`}}>
          <b style={{left:`${100*(s.mean-s.low)/(s.high-s.low)}%`}}/>
        </div>
      </section>}
    <small class="coverage">{num(s.count)} {tr("observations")} · {s.complete}/{expected} {tr("complete days")}</small>
  </div>
}

function save(p:Props,cols:Col[],sensor:Sensor,key:string,period:string){
  const amount=sensor.kind==='amount'
  const {convert,unit}=exportScale(sensor)
  const rows=cols.filter(c=>!c.future).map(c=>({period:c.id,seconds:c.valid,observations:c.count,completeDays:c.complete,calendarDays:c.expected,
    ...(amount?{observedSum:convert(c.total)}:{min:convert(c.low),max:convert(c.high),mean:convert(c.mean),minAt:c.lowAt||null,maxAt:c.highAt||null})}))
  const data={station:p.station,demo:p.demo,timeZone:p.zone,observation:key,unit,rows}
  const link=document.createElement('a')
  link.download='weatherprism-'+period+'-'+key+'.json'
  link.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}))
  link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),30000)
}

function RainPath({years,all}:{years:string[];all:Record<string,Day[]>}){
  const months=monthLabels()
  const compare=years.filter(y=>all[y].some(d=>d.values.rain)).slice(-3)
  if(!compare.length)return <section class="atlasPanel"><h2>{tr("Accumulated rain")}</h2><p>{tr("No rainfall readings in the archive.")}</p></section>
  const lines=compare.map(year=>{
    let total=0,missing=0,expected=0
    const points:{x:number;y:number;ok:boolean;gap:boolean}[]=[]
    let gap=true
    let readings=0
    const days=new Map(all[year].map(d=>[d.date,d]))
    for(let m=1;m<=12;m++)for(let n=1;n<=size(year,m);n++){
      const d=days.get(year+'-'+pad(m)+'-'+pad(n))
      if(!d && all[year].at(-1)!.date<year+'-'+pad(m)+'-'+pad(n))break
      const rain=d?.values.rain
      const length=d?.length??86400
      expected+=length
      missing+=length-(rain?.valid??0)
      if(!rain){gap=true;continue}
      total+=rain.sum
      readings++
      points.push({x:m-1+n/size(year,m),y:total,ok:!!d && !rain.crossing && rain.valid>=length*.95,gap})
      gap=false
    }
    return {year,points:readings?points:[],total,missing,expected,readings}
  })
  const max=Math.max(1,...lines.map(l=>l.total))
  const inks=['#9175c4','#488eb8','var(--accent)'].slice(-lines.length)
  return <section class="atlasPanel"><h2>{tr("Accumulated rain")} · {rainScale().unit}</h2>
    <p>{tr("Calendar year · observed amounts only")}</p>
    <svg class="rainPath" viewBox="0 0 680 216" role="img" aria-label={tr("Cumulative observed rainfall by calendar year")}>
      {[0,.5,1].map(f=><g><path stroke="var(--line)" d={`M52 ${184-167*f}H660`}/><text x="44" text-anchor="end" y={188-167*f}>{rainScale().format(max*f)}</text></g>)}
      {months.map((m,i)=><text x={52+608*i/12} y="207">{m}</text>)}
      {lines.map(({points},i)=>{
        const xy=(q:typeof points[number])=>[52+608*q.x/12,184-167*q.y/max].join(',')
        const path=(solid:boolean)=>points.map((q,j)=>!j||q.gap||q.ok!==solid?'':'M'+xy(points[j-1])+'L'+xy(q)).join(' ')
        return <g fill="none" stroke={inks[i]} stroke-width="2.5">
          <path d={path(true)}/><path d={path(false)} stroke-dasharray="1 2"/>
        </g>
      })}
    </svg>
    <div class="rainLegend">{lines.map((l,i)=><span style={{borderColor:inks[i]}}>{l.year} · {l.readings?rainScale().format(l.total)+' '+rainScale().unit+(l.missing?' · '+num(100*(1-l.missing/l.expected),2)+'% '+tr('coverage'):''):tr("Unavailable")}</span>)}</div>
    <small>{tr("Gaps mark missing days. Dotted segments indicate uncertain intervals or coverage below 95%.")}</small>
  </section>
}

type Selection={year:string;month:number;channel:string}
function navigate(view:'archive'|'climate',year:string,month:number,channel:string){
  const period=month?year+'-'+pad(month):year
  location.hash=view+'?'+new URLSearchParams({period,sensor:channel})
}

function Climate({all,p,open,selection}:{selection:Selection;all:Record<string,Day[]>;p:Props;open:(year:string,m:number,k:string)=>void}){
  const [sameDate,setSameDate]=useState(false)
  const [stat,setStat]=useState('mean')
  const months=monthLabels()
  const years=Object.keys(p.archive.years).sort()
  const rows=years.flatMap(y=>all[y])
  const temp=p.archive.sensors.outTemp
  const rain=p.archive.sensors.rain
  const {channel,year,month}=selection
  const setChannel=(k:string)=>navigate('climate',year,month,k)
  const sensor=p.archive.sensors[channel]
  const {unit,fmt}=display(sensor,p)
  const amount=sensor.kind==='amount'
  const valid=rows.filter(d=>{const s=d.values[channel];return s && !s.crossing && s.valid===d.length})
  const records=summarize(rows.filter(d=>!d.values[channel]?.crossing),channel)
  const last=rows.at(-1)!
  const end=new Date(last.date+'T00:00:00Z')
  if(!last.values[channel] || last.values[channel].crossing || last.values[channel].valid!==last.length)
    end.setUTCDate(end.getUTCDate()-1)
  const cutoff=end.toISOString().slice(5,10)
  const wet=amount?[...valid].sort((a,b)=>b.values[channel].sum-a.values[channel].sum)[0]:null
  return <>
    <div class="atlasHead"><h2>{tr("Station climate")} · {years[0]}–{years.at(-1)}</h2>
    <select aria-label={tr("Climate observation")} value={channel} onChange={e=>setChannel(e.currentTarget.value)}>
      {Object.entries(p.archive.sensors).map(([k,s])=><option value={k}>{sensorLabel(s)}</option>)}</select></div>
    {amount?<div class="totals">
      <div><span>{tr('Observed sum')}</span><strong>{fmt(records.total)} <small>{unit}</small></strong><small>{tr('Valid intervals only')}</small></div>
      <div><span>{channel==='rain'?tr('Wettest day'):tr('Largest complete daily amount')}</span><strong>{wet?fmt(wet.values[channel].sum):'—'} <small>{unit}</small></strong><small>{wet && wet.values[channel].sum>0?isoDay(wet.date):'—'}</small></div>
      <div><span>{channel==='rain'?tr('Wet days'):tr('Days')}</span><strong>{valid.length?num(valid.filter(d=>d.values[channel].sum>=1).length):'—'}</strong><small>≥ {threshold('amount',1)} · {tr('Complete days only')}</small></div>
      <small class="coverage">{num(valid.length)} {tr('complete days')}</small>
    </div>:
    <Totals s={records} expected={years.reduce((a,y)=>a+countDays(y),0)} sensor={sensor} p={p}/>}
    <ClimateLens year={year} month={month} select={(y,m)=>navigate('climate',y,m,channel)} all={all} years={years} sensor={sensor} channel={channel} zone={p.zone} open={open}/>
    <RecordBook key={channel} rows={rows} sensor={sensor} channel={channel} zone={p.zone} month={month} open={open}/>
    <div class="climatePair">
    <section class="atlasPanel"><h2>{sensorLabel(sensor)} · <select aria-label={tr("Monthly statistic")} value={stat} onChange={e=>setStat(e.currentTarget.value)}>
      <option value="mean">{amount?tr("monthly sum"):tr("monthly mean")}</option>
      <option value="low">{amount?tr('Lowest daily total'):tr("Minimum")}</option>
      <option value="high">{amount?tr('Highest daily total'):tr("Maximum")}</option>
    </select> ({unit})</h2>
    <p>{amount && stat!=='mean'?tr("* Daily extremes use complete days only."):amount?tr("Select a month to inspect its days · incomplete months are hatched"):stat==='mean'?tr("* Partial mean · at least 75% coverage. The current month runs through the latest observation."):tr("* Observed extremes with partial coverage")}</p>
    <div class="scroll"><div class="heat" style={{'--years':years.length}}><span/>{months.map(m=><span>{m}</span>)}
    {[...years].reverse().map(y=><><button class="yearLabel" onClick={()=>open(y,0,channel)}>{y}</button>{months.map((m,i)=>{
      const days=all[y].filter(d=>mm(d)===i+1),expected=size(y,i+1)
      const s=summarize(days,channel),full=s.complete===expected
      const elapsed=y+'-'+pad(i+1)===last.date.slice(0,7)?Number(last.date.slice(8)):expected
      const totals=amount && stat!=='mean'?days.flatMap(day=>{
        const v=day.values[channel]
        return v && !v.crossing && v.valid===day.length?[v.sum]:[]
      }):[]
      const value=stat==='mean'?(amount?(full?s.total:NaN):observedMean(days,elapsed,channel)??NaN):
        amount?(stat==='low'?Math.min(...totals):Math.max(...totals)):
        stat==='low'?s.low:s.high
      const ok=Number.isFinite(value)
      const beyond=y+'-'+pad(i+1)>last.date.slice(0,7)
      const text=ok?fmt(value)+(full?'':'*'):beyond?'':'—'
      if(beyond)return <span class="beyond" role="img" aria-label={m+' '+y+' '+tr("Beyond latest observation")}/>
      return <button class={ok?'':'incomplete'} aria-label={m+' '+y+' '+(ok?text+' '+unit:tr('Incomplete'))}
        onClick={()=>open(y,i+1,channel)} style={ok?{'--cell':p.color(sensor.kind,amount && stat==='mean'?value/size(y,i+1):value)}:{}}>{text}</button>
    })}</>)}</div></div></section>
    {rain && <RainPath years={years} all={all}/>}
    </div>
    {rain && <RainCalendar years={years} all={all} open={open}/>}
    <section class="atlasPanel">
    <h2>{tr("Calendar years")} · {sensorLabel(sensor)}</h2>
    <label class="periodCutoff"><input type="checkbox" checked={sameDate} onChange={e=>setSameDate(e.currentTarget.checked)}/>
      {tr("Compare each year through")} {end.getUTCDate()} {months[end.getUTCMonth()]}</label>
    <p>{amount?tr("Only complete periods have totals."):tr("* Partial mean · at least 75% coverage. Extremes are observed values.")}</p>
    <div class="scroll"><table><thead><tr><th>{tr("Year")}</th><th>{amount?tr("Sum"):tr("Weighted mean")} ({unit})</th><th>{amount?tr("Wettest day"):tr("Minimum")}</th><th>{amount?tr('Wet days')+' ≥ '+threshold('amount',1):tr("Maximum")}</th><th>{tr("Complete days")}</th></tr></thead>
    <tbody>{years.map(y=>{
      const limit=sameDate||Number(y)===end.getUTCFullYear()
      const stop=limit?(cutoff==='02-29'&&size(y,2)===28?'02-28':cutoff):'12-31'
      const finish=y+'-'+stop
      const expected=1+(Date.parse(finish)-Date.UTC(+y,0,1))/86400000
      const period=all[y].filter(d=>d.date<=finish && !d.values[channel]?.crossing)
      const s=summarize(period,channel),full=s.complete===expected
      const value=amount?(full?s.total:null):observedMean(period,expected,channel)
      const amounts=period.flatMap(d=>d.values[channel]?.valid===d.length?[d.values[channel].sum]:[])
      return <tr><td><button onClick={()=>open(y,0,channel)}>{y}</button>
        {limit&&stop!=='12-31'&&<small> · {tr('Through')} {isoDay(finish)}</small>}</td>
        <td>{value===null?'—':fmt(value)+(full?'':'*')}</td>
        <td>{amount?(amounts.length?fmt(Math.max(...amounts)):'—'):s.valid?fmt(s.low):'—'}</td>
        <td>{amount?(full?amounts.filter(v=>v>=1).length:'—'):s.valid?fmt(s.high):'—'}</td>
        <td><small>{s.complete} / {expected}</small></td></tr>
    })}</tbody></table></div></section>
    {temp && <section class="atlasPanel"><h2>{tr("Temperature thresholds")}</h2><p>{tr("Counts use complete station days. Partial years are included with their denominator.")}</p>
    <div class="scroll"><table><thead><tr><th>{tr("Year")}</th><th>{tr("Complete days")}</th><th>{tr("Frost · min")} &lt; {threshold('temperature',0)}</th><th>{tr("Ice · max")} &lt; {threshold('temperature',0)}</th><th>{tr("Summer · max")} ≥ {threshold('temperature',25)}</th><th>{tr("Hot · max")} ≥ {threshold('temperature',30)}</th></tr></thead>
    <tbody>{years.map(y=>{
      const v=all[y].filter(d=>d.values.outTemp?.valid===d.length&&!d.values.outTemp.crossing).map(d=>d.values.outTemp)
      return <tr><td><button onClick={()=>open(y,0,'outTemp')}>{y}</button></td><td>{v.length} / {countDays(y)}</td>
      {[v.filter(s=>s.low<0),v.filter(s=>s.high<0),v.filter(s=>s.high>=25),v.filter(s=>s.high>=30)].map(a=><td>{v.length?a.length:'—'}</td>)}</tr>
    })}</tbody></table></div></section>}
  </>
}

function Atlas(p:Props){
  const months=monthLabels()
  const years=Object.keys(p.archive.years).sort()
  const params=new URLSearchParams(location.hash.split('?')[1])
  const period=params.get('period')??years.at(-1)!
  const year=period.slice(0,4)
  const month=Number(period.slice(5))
  const sensors=p.archive.sensors
  const key=params.get('sensor')??(sensors.outTemp?'outTemp':p.climate&&sensors.rain?'rain':Object.keys(sensors)[0])
  const valid=/^[0-9]{4}(-(0[1-9]|1[0-2]))?$/.test(period) && years.includes(year) && Object.hasOwn(sensors,key)
  const setYear=(y:string)=>navigate('archive',y,month,key)
  const setMonth=(m:number)=>navigate('archive',year,m,key)
  const setKey=(k:string)=>navigate('archive',year,month,k)
  const [all,setAll]=useState<Record<string,Day[]>>({})
  const [failure,setFailure]=useState(false)
  const [loadedCount,setLoadedCount]=useState(0)
  const [retry,setRetry]=useState(0)
  useEffect(()=>{
    if(!valid)return
    let active=true
    setFailure(false)
    setLoadedCount(0)
    async function read(){
      const target=p.climate?years:[year]
      const loaded:Record<string,Day[]>={}
      for(const y of target){
        if(!active)return
        loaded[y]=await loadYear(y,p)
        if(active && p.climate)setLoadedCount(Object.keys(loaded).length)
      }
      if(active)setAll(old=>({...old,...loaded}))
    }
    read().catch(async()=>{
      if(!active)return
      // Publication retires superseded year files even while replay is paused.
      if(await p.recover().catch(()=>false))return
      if(active)setFailure(true)
    })
    return ()=>{active=false}
  },[valid,p.climate?null:year,p.climate,retry,JSON.stringify(p.archive.years)])
  const open=(y:string,m:number,k:string)=>{navigate('archive',y,m,k);window.scrollTo(0,0)}
  if(!valid)return <p role="status">{tr('This period or observation is unavailable.')} <a href={p.climate?'#climate':'#archive'}>{tr('Show latest year')}</a></p>
  if(failure || !all[year] || (p.climate && years.some(y=>!all[y]))){
    const progress=p.climate && years.length>1
    return <section class="historyWait" role={failure?'alert':'status'}>
      <svg viewBox="0 0 110 64" aria-hidden="true">
        <path class="grid" d="M5 13H105M5 32H105M5 51H105"/>
        <path class="trace" pathLength="100" d="M5 45 Q17 45 26 32 T46 26 T67 33 T88 18 L104 11"/>
        {failure?<path d="M79 40L90 59H68Z M79 47V51 M79 55v.2"/>:<circle cx="104" cy="11" r="3"/>}
      </svg>
      <div><small>{tr(p.climate?'Climate':'Archive')} · {p.climate?years[0]+' – '+years.at(-1):year}</small>
        <h2>{failure?tr('Could not read the archive.'):tr('Reading station history…')}</h2>
        {failure?<button onClick={()=>{setAll({});setFailure(false);setRetry(retry+1)}}>{tr('Retry')}</button>:
          progress?<progress aria-label={tr('Reading station history…')} max={years.length} value={loadedCount}/>:null}
      </div>
    </section>
  }
  if(p.climate)return <Climate selection={{year,month,channel:key}} all={all} p={p} open={open}/>
  const days=all[year].filter(d=>!month||mm(d)===month)
  const highlight=standout(days,key)
  const sensor=p.archive.sensors[key]
  const {fmt,unit}=display(sensor,p)
  const expected=month?size(year,month):countDays(year)
  const amount=sensor.kind==='amount'
  const cols=Array.from({length:month?expected:12},(_,i)=>{
    const id=period+'-'+pad(i+1)
    const future=year===years.at(-1) && id>all[year].at(-1)!.date
    return {name:month?String(i+1):months[i],id,future,expected:month?1:size(year,i+1),
      ...summarize(days.filter(d=>d.date.startsWith(id)),key)}
  })
  return <>
    <div class="atlasHead"><h2>{tr("Weather archive")}</h2>
      <select aria-label={tr("Year")} id="year" value={year} onChange={e=>setYear(e.currentTarget.value)}>{years.map(y=><option>{y}</option>)}</select>
      <select aria-label={tr("Month")} id="month" value={month} onChange={e=>setMonth(+e.currentTarget.value)}>
        <option value="0">{tr("Full year")}</option>{months.map((m,i)=><option value={i+1}>{m}</option>)}</select>
      <select id="archiveKey" aria-label={tr("Archive observation")} value={key} onChange={e=>setKey(e.currentTarget.value)}>
        {Object.entries(p.archive.sensors).map(([k,s])=><option value={k}>{sensorLabel(s)}</option>)}</select>
      <button onClick={()=>save(p,cols,sensor,key,period)}>JSON · {exportScale(sensor).unit} ↓︎</button></div>
    <Totals s={summarize(days,key)} expected={expected} sensor={sensor} p={p}/>
    {highlight && <div class="standout">
      <span>{amount?tr('Wettest day'):tr('Largest daily temperature range')}</span>
      <strong>{measure(sensor).format(highlight.value,!amount)} {unit}</strong>
      {!month?<button onClick={()=>setMonth(+highlight.date.slice(5,7))}>{isoDay(highlight.date)} ›</button>:isoDay(highlight.date)}
      <small>{tr('Complete days only')}</small>
    </div>}
    <section class="atlasPanel"><h2>{sensorLabel(sensor)} · {month?months[month-1]+' ':''}{year} ({unit})</h2>
      <Columns key={period+key} cols={cols} sensor={sensor} p={p}/>
      <div class="scroll"><table><thead><tr><th>{month?tr("Day"):tr("Month")}</th>{amount?<th>{tr("Observed sum")} ({unit})</th>:<><th>{tr("Low")} ({unit})</th><th>{tr("Weighted mean")}</th><th>{tr("High")}</th></>}<th>{tr("Valid hours")}</th><th>{tr("Complete days")}</th></tr></thead>
      <tbody>{cols.filter(c=>!c.future).map((c,i)=><tr><td>{!month?<button onClick={()=>setMonth(i+1)}>{c.name} ›</button>:
        p.recent[c.id]!==undefined?<button data-day={p.recent[c.id]}>{isoDay(c.id)} · {tr("Replay")}</button>:isoDay(c.id)}</td>
        {amount?<td>{fmt(c.total)}</td>:<><td>{fmt(c.low)}</td><td style={{color:p.color(sensor.kind,c.mean)}}>{fmt(c.mean)}</td><td>{fmt(c.high)}</td></>}
        <td>{num(c.valid/3600,2)}</td><td>{c.complete} / {c.expected}</td></tr>)}</tbody></table></div>
    </section>
  </>
}

export function mountAtlas(host:HTMLElement,p:Props|null){
  if(!p){render(null,host);return}
  const identity=JSON.stringify([Object.keys(p.archive.years),p.archive.sensors])
  for(const file of cache.keys())if(!Object.values(p.archive.years).includes(file))cache.delete(file)
  render(<Atlas key={identity} {...p}/>,host)
}
