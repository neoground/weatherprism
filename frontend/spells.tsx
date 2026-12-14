import {spells, type Spell} from './analysis'

type Day={date:string;length:number;values:{rain?:{valid:number;sum:number;crossing?:boolean}}}
type Props={years:string[]; all:Record<string,Day[]>; open:(year:string,m:number,key:string)=>void}
const pad=(n:number)=>String(n).padStart(2,'0')
const names=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']

function RecordLine({run,label,open}:{run?:Spell;label:string;open:Props['open']}){
  if(!run)return <div>{label} · unavailable</div>
  return <button onClick={()=>open(run.first.slice(0,4),Number(run.first.slice(5,7)),'rain')}>
    <span>{label} ↗</span>
    <strong>{run.days} <small>{run.days===1?'day':'days'} · {run.sum.toFixed(1)} mm</small></strong>
    <small>{run.first} – {run.last}</small>
  </button>
}

export function RainCalendar({years,all,open}:Props){
  const {longestWet,longestDry}=spells(years.flatMap(y=>all[y]))
  const last=all[years.at(-1)!].at(-1)!.date
  return <section class="atlasPanel">
    <h2>Rainfall calendar</h2>
    <p>One stripe per station day. Wet days recorded at least 1 mm. A missing or incomplete day breaks a spell.</p>
    <div class="spellRecords">
      <RecordLine run={longestDry} label="Longest dry spell" open={open}/>
      <RecordLine run={longestWet} label="Longest wet spell" open={open}/>
      <div class="dayKey">{['Dry','1–<5 mm','5–<15 mm','≥15 mm','Incomplete'].map((v,i)=>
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
            if(!d||!rain||rain.crossing||rain.valid!==d.length||rain.sum<0)return <i class="wet4" title={date+' · Incomplete'}/>
            complete++
            amount+=rain.sum
            if(rain.sum>=1)wet++
            return <i class={rain.sum<1?'wet0':rain.sum<5?'wet1':rain.sum<15?'wet2':'wet3'}
              title={date+' · '+rain.sum.toFixed(2)+' mm'}/>
          })
          const description='Rain · '+m+' '+year+' · '+(complete?wet+' wet days in '+complete+' complete days · '+amount.toFixed(2)+' mm on complete days':'No complete days')
          return <button disabled={prefix>last.slice(0,7)} title={description} aria-label={description}
            onClick={()=>open(year,i+1,'rain')}>{marks}</button>
        })}</>
      })}
    </div></div>
  </section>
}
