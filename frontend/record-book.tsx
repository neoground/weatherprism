import {useState} from 'preact/hooks'
import {complete,recordEntries,type Day,type Entry} from './climate'
import {t as tr,num,isoDay,months,measure,date,sensorLabel} from './locale'

type Props={rows:Day[];channel:string;sensor:{kind:string;label:string;unit:string;digits:number};
  month:number;zone:string;open:(year:string,m:number,key:string)=>void}

export function RecordBook({rows,channel,sensor,month,zone,open}:Props){
  const amount=sensor.kind==='amount'
  const modes=amount?{total:tr('Daily total'),week:tr('7-day total'),rolling:tr('30-day total')}:
    {high:tr('Highest reading'),low:tr('Lowest reading'),highMean:tr('Highest daily mean'),
      lowMean:tr('Lowest daily mean'),range:tr('Largest daily range')}
  const [mode,setMode]=useState(amount?'total':'high')
  const [history,setHistory]=useState(false)
  const [limit,setLimit]=useState(5)
  const [match,setMatch]=useState(rows.at(-1)!.date)
  const {ranked,progression}=recordEntries(rows,channel,mode,month)
  const list=history?progression:ranked
  const scale=measure(sensor)
  const format=(v:number,delta=false)=>scale.format(v,delta)+' '+scale.unit
  const display=(entry:Entry)=>format(entry.value,mode==='range')
  const visit=(day:string)=>open(day.slice(0,4),+day.slice(5,7),channel)
  const names=months()
  const scope=month?names[month-1]:tr('All months')
  const compare=rows.filter(d=>d.date.slice(5)===match.slice(5)).reverse()
  return <section class="atlasPanel book">
    <div class="lensHead"><h2>{tr('Record book')} · {sensorLabel(sensor)}</h2>
      <select aria-label={tr('Rank by')} value={mode} onChange={e=>{setMode(e.currentTarget.value);setLimit(5)}}>
        {Object.entries(modes).map(([key,label])=><option value={key}>{label}</option>)}
      </select>
      <button aria-pressed={history} onClick={()=>{setHistory(!history);setLimit(5)}}>{tr('Record progression')}</button>
    </div>
    <p>{scope} · {rows[0].date.slice(0,4)}–{rows.at(-1)!.date.slice(0,4)} · {num(ranked.length)} {tr('eligible periods')} · {tr('Complete days only')}</p>
    {list.length?<div class="bookBody">
      <div class="bestRecord">
        <small>{history?tr('Most recent record'):tr('Leading value')}</small>
        <strong>{display(list[0])}</strong>
        <button onClick={()=>visit(list[0].day)}>{isoDay(list[0].day)} ↗︎</button>
        {list[0].at!=null && <small>{date(list[0].at,zone,'full')}</small>}
        {list[0].start && <small>{tr('From')} {isoDay(list[0].start)}</small>}
      </div>
      <div class="ranks">
        {list.slice(0,limit).map((entry,i)=><button key={entry.day} onClick={()=>visit(entry.day)}>
          <small>{history?entry.day.slice(0,4):'#'+(i+1)}</small>
          <span>{entry.start?isoDay(entry.start)+' – ':''}{isoDay(entry.day)}
            {entry.at!=null && ' · '+date(entry.at,zone,'clock')}</span>
          <b>{display(entry)}</b>
        </button>)}
        {limit<list.length && <button class="moreRanks" onClick={()=>setLimit(limit+10)}>{tr('Show more')}</button>}
      </div>
    </div>:<p>{tr('No valid readings in this period.')}</p>}
    <details><summary>{tr('On this date')}</summary>
      <label>{tr('Calendar day')} <input type="date" min={rows[0].date} max={rows.at(-1)!.date} value={match}
        onChange={e=>{if(e.currentTarget.value)setMatch(e.currentTarget.value)}}/></label>
      <div class="scroll"><table><thead><tr><th>{tr('Day')}</th>{amount?<th>{tr('Sum')}</th>:<>
        <th>{tr('Low')}</th><th>{tr('Weighted mean')}</th><th>{tr('High')}</th></>}</tr></thead>
        <tbody>{compare.map(d=>{
          const s=complete(d,channel)
          return <tr><td><button onClick={()=>visit(d.date)}>{isoDay(d.date)}</button></td>
            {!s?<td colSpan={amount?1:3}>{tr('Incomplete')}</td>:amount?<td>{format(s.sum)}</td>:<>
              <td>{format(s.low)}</td><td>{format(s.weighted/s.valid)}</td><td>{format(s.high)}</td></>}</tr>
        })}</tbody></table></div>
        {!compare.length&&<p>{tr('No valid readings in this period.')}</p>}
    </details>
  </section>
}
