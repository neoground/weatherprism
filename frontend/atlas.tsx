import {render} from 'preact'
import {useEffect,useState} from 'preact/hooks'
import './atlas.css'
import {RainCalendar} from './spells'

type Sample={valid:number;count:number;crossing?:boolean;low:number;high:number;lowAt:number;highAt:number;weighted:number;sum:number}
type Day={date:string;length:number;values:Record<string,Sample>}
type Sensor={label:string;kind:string;unit:string;digits:number}
type Index={years:Record<string,string>; sensors:Record<string,Sensor>}
type Props={archive:Index; embedded?:Record<string,Day[]>; climate:boolean; temp:string;speed:string
  station:string;zone:string;demo:boolean; recent:Record<string,number>;color:(kind:string,v:number)=>string}
const months=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']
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
  const get=async()=>{
    const r=await fetch('./data/archive/'+file)
    if(!r.ok)throw Error('Archive unavailable')
    const bytes=await r.arrayBuffer()
    if(globalThis.crypto?.subtle){
      const hash=await crypto.subtle.digest('SHA-256',bytes)
      if('year-'+Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,'0')).join('')+'.json'!==file)
        throw Error('Invalid archive hash')
    }
    const rows:Day[]=JSON.parse(new TextDecoder().decode(bytes))
    if(!Array.isArray(rows)||rows.some(d=>!d.date.startsWith(y+'-')))throw Error('Wrong year')
    return rows
  }
  cache.set(file,get())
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
  const fahrenheit=sensor.unit==='°C' && p.temp==='°F',km=sensor.unit==='m/s' && p.speed==='km/h'
  const unit=fahrenheit?'°F':km?'km/h':sensor.unit
  const nf=new Intl.NumberFormat(navigator.language,{minimumFractionDigits:sensor.digits,maximumFractionDigits:sensor.digits})
  const fmt=(v:number)=>Number.isFinite(v)?nf.format(fahrenheit?v*1.8+32:km?v*3.6:v).replace('-','−'):'—'
  return {unit,fmt}
}
const stamp=(t:number,p:Props)=>t?new Date(t*1000).toLocaleString('en-GB',{timeZone:p.zone,dateStyle:'medium',timeStyle:'short'}):'No reading'
function Columns({cols,sensor,p}:{cols:Col[];sensor:Sensor;p:Props}){
  const {unit,fmt}=display(sensor,p)
  const amount=sensor.kind==='amount'
  const [focus,setFocus]=useState(-1)
  const active=cols[focus]
  const included=cols.filter(c=>c.valid)
  if(!included.length)return <p>No valid readings in this period.</p>
  const bottom=amount?0:Math.min(...included.map(c=>c.low))
  const top=Math.max(bottom+0.01,...included.map(c=>amount?c.total:c.high))
  const y=(n:number)=>100*(n-bottom)/(top-bottom)+'%'
  return <div class="rangePlot">
    <div class="axis">{[4,3,2,1,0].map(n=><span>{fmt(bottom+(top-bottom)*n/4)}</span>)}</div>
    <div class="columns">{cols.map((c,i)=>{
      const label= c.future?'Beyond archive':!c.valid?'No data':amount?fmt(c.total):[c.low,c.mean,c.high].map(fmt).join(' / ')
      return <button aria-label={c.id+' '+label+' '+unit} key={c.id}
        onFocus={()=>setFocus(i)} onClick={()=>setFocus(i)} onPointerEnter={()=>setFocus(i)}
        class={focus===i?'hotCol':''}>
        {c.future?<i class="beyond"/>:c.valid?(amount?<i class="amount" style={{height:y(c.total),background:p.color('amount',c.total/c.valid*86400)}}/>:
          <><i style={{bottom:y(c.low),height:100*(c.high-c.low)/(top-bottom)+'%',background:`linear-gradient(${p.color(sensor.kind,c.high)},${p.color(sensor.kind,c.low)})`}}/>
          <b style={{bottom:y(c.mean)}}/></>):<em>×</em>}
        {c.complete<c.expected && c.valid>0 && <u/>}
        <small>{c.name}</small>
      </button>
    })}</div>
    <div class="plotReadout">{active?<>{active.id} · {active.future?'Beyond latest observation':!active.valid?'No samples':amount?fmt(active.total)+' '+unit:
      'Low '+fmt(active.low)+' · Mean '+fmt(active.mean)+' · High '+fmt(active.high)+' '+unit} · {active.complete}/{active.expected} complete days</>:
      <>Select a column for details · {amount?'Observed sum':'Low to high · dot marks weighted mean'} · △ partial · × missing</>}</div>
  </div>
}

function Totals({s,expected,sensor,p}:{s:Summary;expected:number;sensor:Sensor;p:Props}){
  const {unit,fmt}=display(sensor,p)
  const entries=sensor.kind==='amount'?[['Observed sum',s.total,'Valid intervals only'] as const]:
    [['Lowest',s.low,stamp(s.lowAt,p)],['Weighted mean',s.mean,'By interval duration'],['Highest',s.high,stamp(s.highAt,p)]] as const
  return <div class="totals">{entries.map(([label,value,note])=><div><span>{label}</span>
    <strong style={{color:p.color(sensor.kind,value)}}>{fmt(value)} <small>{unit}</small></strong><small>{note}</small></div>)}
    <div><span>Complete days</span><strong>{s.complete} <small>/ {expected}</small></strong><small>{s.count.toLocaleString()} observations</small></div>
  </div>
}

function save(p:Props,cols:Col[],sensor:Sensor,key:string,period:string){
  const amount=sensor.kind==='amount'
  const rows=cols.filter(c=>!c.future).map(c=>({period:c.id,seconds:c.valid,observations:c.count,completeDays:c.complete,calendarDays:c.expected,
    ...(amount?{observedSum:c.total}:{min:c.low,max:c.high,mean:c.mean,minAt:c.lowAt||null,maxAt:c.highAt||null})}))
  const data={station:p.station,demo:p.demo,timeZone:p.zone,observation:key,unit:sensor.unit,rows}
  const link=document.createElement('a')
  link.download='weatherprism-'+period+'-'+key+'.json'
  link.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}))
  link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),30000)
}

function RainPath({years,all}:{years:string[];all:Record<string,Day[]>}){
  const compare=years.filter(y=>all[y].some(d=>d.values.rain)).slice(-3)
  if(!compare.length)return <section class="atlasPanel"><h2>Accumulated rain</h2><p>No rainfall readings in the archive.</p></section>
  const lines=compare.map(year=>{
    let total=0,complete=true
    const points:{x:number;y:number;ok:boolean;gap:boolean}[]=[]
    let gap=true
    let readings=0
    const days=new Map(all[year].map(d=>[d.date,d]))
    for(let m=1;m<=12;m++)for(let n=1;n<=size(year,m);n++){
      const d=days.get(year+'-'+pad(m)+'-'+pad(n))
      if(!d && all[year].at(-1)!.date<year+'-'+pad(m)+'-'+pad(n))break
      const rain=d?.values.rain
      if(!rain||rain.crossing||rain.valid!==d?.length)complete=false
      if(!rain){gap=true;continue}
      total+=rain.sum
      readings++
      points.push({x:m-1+n/size(year,m),y:total,ok:complete,gap})
      gap=false
    }
    return {year,points:readings?points:[],total,complete,readings}
  })
  const max=Math.max(1,...lines.map(l=>l.total))
  const inks=['#9175c4','#488eb8','var(--accent)'].slice(-lines.length)
  return <section class="atlasPanel"><h2>Accumulated rain · mm</h2>
    <p>Calendar year · dashed after the first gap, showing observed amounts only</p>
    <svg class="rainPath" viewBox="0 0 680 216" role="img" aria-label="Cumulative observed rainfall by calendar year">
      {[0,.5,1].map(f=><g><path stroke="var(--line)" d={`M52 ${184-167*f}H660`}/><text x="44" text-anchor="end" y={188-167*f}>{(max*f).toFixed(1)}</text></g>)}
      {months.map((m,i)=><text x={52+608*i/12} y="207">{m}</text>)}
      {lines.map(({points},i)=>{
        const split=points.findIndex(q=>!q.ok)
        const coords=(part:typeof points)=>part.map((q,j)=>(q.gap||!j?'M':'L')+[52+608*q.x/12,184-167*q.y/max].join(',')).join(' ')
        return <g fill="none" stroke={inks[i]} stroke-width="2.5">
          <path d={coords(split<0?points:points.slice(0,split))}/>
          {split>=0 && <path d={coords(points.slice(Math.max(0,split-1)))} stroke-dasharray="4 4"/>}
        </g>
      })}
    </svg>
    <div class="rainLegend">{lines.map((l,i)=><span style={{borderColor:inks[i]}}>{l.year} · {l.readings?l.total.toFixed(1)+' mm'+(!l.complete?'*':''):'Unavailable'}</span>)}</div>
    <small>* Incomplete coverage · lines end at the last recorded rainfall interval, including dry intervals.</small>
  </section>
}

function Climate({all,p,open}:{all:Record<string,Day[]>;p:Props;open:(year:string,m:number,k:string)=>void}){
  const years=Object.keys(p.archive.years).sort()
  const rows=years.flatMap(y=>all[y])
  const temp=p.archive.sensors.outTemp
  const rain=p.archive.sensors.rain
  const [channel,setChannel]=useState(temp?'outTemp':rain?'rain':Object.keys(p.archive.sensors)[0])
  const sensor=p.archive.sensors[channel]
  const {unit,fmt}=display(sensor,p)
  const amount=sensor.kind==='amount'
  const valid=rows.filter(d=>{const s=d.values[channel];return s && !s.crossing && s.valid===d.length})
  const records=summarize(valid,channel)
  const last=rows.at(-1)!
  const end=new Date(last.date+'T00:00:00Z')
  if(!last.values[channel] || last.values[channel].crossing || last.values[channel].valid!==last.length)
    end.setUTCDate(end.getUTCDate()-1)
  const cutoff=end.toISOString().slice(5,10)
  const wet=amount?[...valid].sort((a,b)=>b.values[channel].sum-a.values[channel].sum)[0]:null
  return <>
    <div class="atlasHead"><h2>Station climate · {years[0]}–{years.at(-1)}</h2>
    <select aria-label="Climate observation" value={channel} onChange={e=>setChannel(e.currentTarget.value)}>
      {Object.entries(p.archive.sensors).map(([k,s])=><option value={k}>{s.label}</option>)}</select></div>
    <p>Station history · complete days only for records and thresholds · not a climate normal</p>
    {amount?<p>Largest complete daily amount · {wet?fmt(wet.values[channel].sum)+' '+unit+' on '+wet.date:'Unavailable'}</p>:
    <Totals s={records} expected={years.reduce((a,y)=>a+countDays(y),0)} sensor={sensor} p={p}/>}
    <div class="climatePair">
    <section class="atlasPanel"><h2>{sensor.label} · {amount?'monthly sum':'monthly mean'} ({unit})</h2>
    <p>Select a month to inspect its days · incomplete months are hatched</p>
    <div class="scroll"><div class="heat" style={{'--years':years.length}}><span/>{months.map(m=><span>{m}</span>)}
    {years.map(y=><><button class="yearLabel" onClick={()=>open(y,0,channel)}>{y}</button>{months.map((m,i)=>{
      const s=summarize(all[y].filter(d=>mm(d)===i+1),channel)
      const value=amount?s.total:s.mean, ok=s.complete===size(y,i+1)
      const beyond=y+'-'+pad(i+1)>last.date.slice(0,7)
      const text=ok?fmt(value):beyond?'':'—'
      if(beyond)return <span class="beyond" aria-label="Beyond latest observation"/>
      return <button class={ok?'':'incomplete'} aria-label={m+' '+y+' '+text+' '+unit}
        onClick={()=>open(y,i+1,channel)} style={ok?{'--cell':p.color(sensor.kind,amount?value/size(y,i+1):value)}:{}}>{text}</button>
    })}</>)}</div></div></section>
    {rain && <RainPath years={years} all={all}/>}
    </div>
    {rain && <RainCalendar years={years} all={all} open={open}/>}
    {end.getUTCFullYear()===Number(years.at(-1)) && <section class="atlasPanel">
    <h2>Through {end.getUTCDate()} {months[end.getUTCMonth()]} · {sensor.label}</h2>
    <p>From 1 January to the same calendar date each year. Only complete periods are compared.</p>
    <div class="scroll"><table><thead><tr><th>Year</th><th>Complete days</th><th>{amount?'Sum':'Weighted mean'} ({unit})</th><th>{amount?'Wettest day':'Minimum'}</th><th>{amount?'Wet days ≥ 1 mm':'Maximum'}</th></tr></thead>
    <tbody>{years.map(y=>{
      const finish=y+'-'+cutoff
      const target=new Date(finish+'T00:00:00Z')
      const expected=1+(+target-Date.UTC(+y,0,1))/86400000
      const period=all[y].filter(d=>d.date<=finish)
      const s=summarize(period,channel)
      const ok=s.complete===expected && target.toISOString().slice(0,10)===finish
      return <tr><td><button onClick={()=>open(y,0,channel)}>{y}</button></td><td>{s.complete} / {expected}</td>
        <td>{ok?fmt(amount?s.total:s.mean):'—'}</td>
        <td>{ok?fmt(amount?Math.max(...period.map(d=>d.values[channel].sum)):s.low):'—'}</td>
        <td>{ok?(amount?period.filter(d=>d.values[channel].sum>=1).length:fmt(s.high)):'—'}</td></tr>
    })}</tbody></table></div></section>}
    {temp && <section class="atlasPanel"><h2>Temperature thresholds</h2><p>Counts use complete station days. Partial years are included with their denominator.</p>
    <div class="scroll"><table><thead><tr><th>Year</th><th>Complete days</th><th>Frost · min &lt; {p.temp==='°F'?'32°F':'0°C'}</th><th>Ice · max &lt; {p.temp==='°F'?'32°F':'0°C'}</th><th>Summer · max ≥ {p.temp==='°F'?'77°F':'25°C'}</th><th>Hot · max ≥ {p.temp==='°F'?'86°F':'30°C'}</th></tr></thead>
    <tbody>{years.map(y=>{
      const v=all[y].filter(d=>d.values.outTemp?.valid===d.length&&!d.values.outTemp.crossing).map(d=>d.values.outTemp)
      return <tr><td><button onClick={()=>open(y,0,'outTemp')}>{y}</button></td><td>{v.length} / {countDays(y)}</td>
      {[v.filter(s=>s.low<0),v.filter(s=>s.high<0),v.filter(s=>s.high>=25),v.filter(s=>s.high>=30)].map(a=><td>{v.length?a.length:'—'}</td>)}</tr>
    })}</tbody></table></div></section>}
  </>
}

function Atlas(p:Props){
  const years=Object.keys(p.archive.years).sort()
  const [year,setYear]=useState(years.at(-1)!)
  const [month,setMonth]=useState(0)
  const [key,setKey]=useState(p.archive.sensors.outTemp?'outTemp':Object.keys(p.archive.sensors)[0])
  const [all,setAll]=useState<Record<string,Day[]>>({})
  const [failure,setFailure]=useState(false)
  const [retry,setRetry]=useState(0)
  useEffect(()=>{
    let active=true
    setFailure(false)
    async function read(){
      const target=p.climate?years:[year]
      const loaded:Record<string,Day[]>={}
      for(const y of target){
        if(!active)return
        loaded[y]=await loadYear(y,p)
      }
      if(active)setAll(old=>({...old,...loaded}))
    }
    read().catch(()=>{if(active)setFailure(true)})
    return ()=>{active=false}
  },[year,p.climate,retry,JSON.stringify(p.archive.years)])
  const open=(y:string,m:number,k:string)=>{setYear(y);setMonth(m);setKey(k);location.hash='archive';window.scrollTo(0,0)}
  if(failure)return <p role="alert">Could not read the archive. <button onClick={()=>setRetry(retry+1)}>Retry</button></p>
  if(!all[year] || (p.climate && years.some(y=>!all[y])))return <p role="status">Reading station history…</p>
  if(p.climate)return <Climate all={all} p={p} open={open}/>
  const days=all[year].filter(d=>!month||mm(d)===month)
  const sensor=p.archive.sensors[key]
  const {fmt,unit}=display(sensor,p)
  const expected=month?size(year,month):countDays(year)
  const amount=sensor.kind==='amount'
  const period=month?year+'-'+pad(month):year
  const cols=Array.from({length:month?expected:12},(_,i)=>{
    const id=period+'-'+pad(i+1)
    const future=year===years.at(-1) && id>all[year].at(-1)!.date
    return {name:month?String(i+1):months[i],id,future,expected:month?1:size(year,i+1),
      ...summarize(days.filter(d=>d.date.startsWith(id)),key)}
  })
  return <>
    <div class="atlasHead"><h2>Weather archive</h2>
      <select aria-label="Year" id="year" value={year} onChange={e=>setYear(e.currentTarget.value)}>{years.map(y=><option>{y}</option>)}</select>
      <select aria-label="Month" id="month" value={month} onChange={e=>setMonth(+e.currentTarget.value)}>
        <option value="0">Full year</option>{months.map((m,i)=><option value={i+1}>{m}</option>)}</select>
      <select id="archiveKey" aria-label="Archive observation" value={key} onChange={e=>setKey(e.currentTarget.value)}>
        {Object.entries(p.archive.sensors).map(([k,s])=><option value={k}>{s.label}</option>)}</select>
      <button onClick={()=>save(p,cols,sensor,key,period)}>JSON ↓</button></div>
    <Totals s={summarize(days,key)} expected={expected} sensor={sensor} p={p}/>
    <section class="atlasPanel"><h2>{sensor.label} · {month?months[month-1]+' ':''}{year} ({unit})</h2>
      <Columns key={period+key} cols={cols} sensor={sensor} p={p}/>
      <div class="scroll"><table><thead><tr><th>{month?'Day':'Month'}</th>{amount?<th>Observed sum ({unit})</th>:<><th>Low ({unit})</th><th>Weighted mean</th><th>High</th></>}<th>Valid hours</th><th>Complete days</th></tr></thead>
      <tbody>{cols.filter(c=>!c.future).map((c,i)=><tr><td>{!month?<button onClick={()=>setMonth(i+1)}>{c.name} ›</button>:
        p.recent[c.id]!==undefined?<button data-day={p.recent[c.id]}>{c.id} · Replay</button>:c.id}</td>
        {amount?<td>{fmt(c.total)}</td>:<><td>{fmt(c.low)}</td><td style={{color:p.color(sensor.kind,c.mean)}}>{fmt(c.mean)}</td><td>{fmt(c.high)}</td></>}
        <td>{(c.valid/3600).toFixed(2)}</td><td>{c.complete} / {c.expected}</td></tr>)}</tbody></table></div>
    </section>
  </>
}

export function mountAtlas(host:HTMLElement,p:Props|null){
  if(!p){render(null,host);return}
  const identity=JSON.stringify([Object.keys(p.archive.years),p.archive.sensors])
  for(const file of cache.keys())if(!Object.values(p.archive.years).includes(file))cache.delete(file)
  render(<Atlas key={identity} {...p}/>,host)
}
