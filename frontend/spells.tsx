import {t as tr,months,isoDay,rainScale,threshold} from './locale.ts'
import {spells, type Spell} from './analysis'

type Day={date:string;length:number;values:{rain?:{valid:number;sum:number;crossing?:boolean}}}
type Props={years:string[]; all:Record<string,Day[]>; open:(year:string,m:number,key:string)=>void}
const pad=(n:number)=>String(n).padStart(2,'0')

function RecordLine({run,label,open}:{run?:Spell;label:string;open:Props['open']}){
  if(!run)return <div>{label} · {tr("unavailable")}</div>
  return <button onClick={()=>open(run.first.slice(0,4),Number(run.first.slice(5,7)),'rain')}>
    <span>{label} ↗︎</span>
    <strong>{run.days} <small>{run.days===1?tr("day"):tr("days")} · {rainScale().format(run.sum)} {rainScale().unit}</small></strong>
    <small>{isoDay(run.first)} – {isoDay(run.last)}</small>
  </button>
}

export function RainCalendar({years,all,open}:Props){
  const names=months()
  const {longestWet,longestDry}=spells(years.flatMap(y=>all[y]))
  const last=all[years.at(-1)!].at(-1)!.date
  return <section class="atlasPanel">
    <h2>{tr("Rainfall calendar")}</h2>
    <p>{tr("One stripe per station day. Wet days recorded at least {limit}. A missing or incomplete day breaks a spell.",{limit:threshold("amount",1)})}</p>
    <div class="spellRecords">
      <RecordLine run={longestDry} label={tr("Longest dry spell")} open={open}/>
      <RecordLine run={longestWet} label={tr("Longest wet spell")} open={open}/>
      <div class="dayKey">{[tr('Dry'),threshold('amount',1)+' – <'+threshold('amount',5),threshold('amount',5)+' – <'+threshold('amount',15),'≥'+threshold('amount',15),tr('Incomplete')].map((v,i)=>
        <span><i class={'wet'+i}/>{v}</span>)}</div>
    </div>
    <div class="scroll"><div class="rainCalendar">
      <span/>{names.map(m=><span>{m}</span>)}
      {years.map(year=>{
        const indexed=new Map(all[year].map(d=>[d.date,d]))
        return <><span>{year}</span>{names.map((m,i)=>{
          const length=new Date(Date.UTC(+year,i+1,0)).getUTCDate()
          const prefix=year+'-'+pad(i+1)
          let wet=0,complete=0,amount=0
          const marks=Array.from({length},(_,index)=>{
            const date=prefix+'-'+pad(index+1)
            const d=indexed.get(date)
            const rain=d?.values.rain
            if(date>last)return <i/>
            if(!d||!rain||rain.crossing||rain.valid!==d.length||rain.sum<0)return <i class="wet4" title={isoDay(date)+' · '+tr('Incomplete')}/>
            complete++
            amount+=rain.sum
            if(rain.sum>=1)wet++
            return <i class={rain.sum<1?'wet0':rain.sum<5?'wet1':rain.sum<15?'wet2':'wet3'}
              title={isoDay(date)+' · '+rainScale().format(rain.sum)+' '+rainScale().unit}/>
          })
          const description=tr('Rain')+' · '+m+' '+year+' · '+(complete?tr('{wet} wet days in {total} complete days · {amount} on complete days',{wet,total:complete,amount:rainScale().format(amount)+' '+rainScale().unit}):tr('No complete days'))
          return <button disabled={prefix>last.slice(0,7)} title={description} aria-label={description}
            onClick={()=>open(year,i+1,'rain')}>{marks}</button>
        })}</>
      })}
    </div></div>
  </section>
}
