export type Sample={valid:number;count:number;crossing?:boolean;low:number;high:number;lowAt:number;highAt:number;weighted:number;sum:number}
export type Day={date:string;length:number;values:Record<string,Sample>;wind?:number[];sunValid?:number;sunSeconds?:number}
export function complete(day:Day,key:string){
  const v=day.values[key]
  return v && !v.crossing && v.valid===day.length ? v : null
}
const dayMs=86400000
function utc(iso:string){return Date.parse(iso+'T00:00:00Z')}

// A month/day window uses the same calendar bounds in each year.
// Compare complete Februarys in full, even when their lengths differ.
export function windowFor(year:string,month:number,last:Day){
  const start=Date.UTC(+year,month?month-1:0,1)
  let stop=Date.UTC(+year,month||12,1)
  const cutoff=last.date.slice(5)
  if(!month || month===Number(cutoff.slice(0,2))){
    const day=Math.min(Number(cutoff.slice(3)),new Date(Date.UTC(+year,+cutoff.slice(0,2),0)).getUTCDate())
    stop=Math.min(stop,Date.UTC(+year,+cutoff.slice(0,2)-1,day+1))
  }
  return {start,stop,expected:(stop-start)/dayMs}
}
export function period(rows:Day[],year:string,month:number,last:Day){
  const {start,stop,expected}=windowFor(year,month,last)
  const days=rows.filter(d=>utc(d.date)>=start&&utc(d.date)<stop)
  return {days,expected}
}

export function indices(days:Day[],base=18,grow=10){
  let heat=0,cool=0,growth=0,warm=0,frost=0,hot=0
  let wet=0,heavy=0,total=0,sun=0,sunnyDays=0,windDays=0
  const bins=Array<number>(17).fill(0)
  const temps=days.filter(d=>complete(d,'outTemp'))
  const rain=days.filter(d=>complete(d,'rain')&&d.values.rain.sum>=0)
  for(const d of temps){
    const s=d.values.outTemp
    const mean=s.weighted/s.valid
    heat+=Math.max(0,base-mean)
    cool+=Math.max(0,mean-base)
    growth+=Math.max(0,mean-grow)
    if(s.low<0)frost++
    if(s.low>=20)warm++
    if(s.high>=30)hot++
  }
  let wettest:Day|undefined,peak:Sample|undefined,gust:Sample|undefined
  for(const d of rain){
    const mm=d.values.rain.sum
    total+=mm
    if(mm>=1)wet++
    if(mm>=10)heavy++
    if(!wettest||mm>wettest.values.rain.sum)wettest=d
  }
  for(const d of days){
    const rate=complete(d,'rainRate'),wind=complete(d,'windGust')
    if(rate&&(!peak||peak.high<rate.high))peak=rate
    if(wind&&(!gust||gust.high<wind.high))gust=wind
    if(d.sunValid===d.length&&d.sunSeconds!=null&&d.sunSeconds>=0&&d.sunSeconds<=d.length){
      sun+=d.sunSeconds/3600
      sunnyDays++
    }
    const b=d.wind
    if(b?.length===17&&b.every(n=>n>=0)&&b.reduce((a,v)=>a+v,0)===d.length){
      b.forEach((v,i)=>bins[i]+=v)
      windDays++
    }
  }
  return {heat,cool,growth,warm,frost,hot,wet,heavy,total,sun,sunnyDays,windDays,bins,
    tempDays:temps.length,rainDays:rain.length,wettest,peak,gust}
}

// Descriptive means allow partial coverage. A missing calendar day contributes
// 24 h to the denominator only. Recorded days carry their real DST length.
export function observedMean(days:Day[],expected:number,key:string){
  let duration=0,weighted=0,span=(expected-days.length)*86400
  for(const d of days){
    span+=d.length
    const v=d.values[key]
    if(!v||v.crossing||!v.valid)continue
    weighted+=v.weighted
    duration+=v.valid
  }
  return duration && duration>=span*.75 ? weighted/duration : null
}

// Compare a selected complete window with earlier complete windows only.
export function comparison(days:Day[],expected:number,key:string,amount:boolean){
  if(!expected||days.length!==expected)return null
  let sum=0,seconds=0
  for(const d of days){
    const s=complete(d,key)
    if(!s)return null
    sum+=amount?s.sum:s.weighted
    seconds+=s.valid
  }
  return Number.isFinite(sum)?amount?sum:sum/seconds:null
}

export function annualCycle(all:Record<string,Day[]>,year:string,key:string,amount:boolean){
  const past=Object.keys(all).filter(y=>y<year)
  const standard=Array.from({length:30},(_,i)=>String(1991+i))
  const normal=year>'2020'&&standard.every(y=>past.includes(y))
  return Array.from({length:12},(_,i)=>{
    const value=(y:string)=>{
      const month=all[y].filter(d=>Number(d.date.slice(5,7))===i+1)
      return comparison(month,new Date(Date.UTC(+y,i+1,0)).getUTCDate(),key,amount)
    }
    const classic=normal?standard.map(value):[]
    const full=classic.length===30&&classic.every(n=>n!==null)
    const history=(full?classic:past.map(value)).filter((v):v is number=>v!==null)
    const mean=history.length?history.reduce((a,b)=>a+b,0)/history.length:null
    return {value:value(year),mean,count:history.length,full}
  })
}
