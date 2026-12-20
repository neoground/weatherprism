import {lightPeriods} from '../frontend/daylight.js'
import assert from 'node:assert/strict'
import {stats,prepare,scale,nearNoon,advance} from '../frontend/weather.js'
import {rose,plot} from '../frontend/charts.js'

const data=prepare({schemaVersion:2,timeZone:'Europe/Berlin',
  times:[Date.UTC(2026,0,1,23)/1000,Date.UTC(2026,0,1,23,10)/1000],
  durations:[300,600],order:['outTemp'],sensors:{outTemp:{kind:'temperature'}},
  series:{outTemp:[0,12]}})
assert.equal(data.days.size,2)
assert.equal(stats(data,'outTemp',[0,1]).mean,8)
assert.equal(stats(data,'outTemp',[]).sum,null)
const f=scale({unit:'°C',digits:0},{temperature:'°F'})
assert.equal(f.format(0),'32')
assert.equal(f.format(10,true),'18')
const wind={durations:[300,600,300,300],series:{windSpeed:[1,8,0,null],windDir:[359,1,null,90]}}
const r=rose(wind,[0,1,2,3])
assert.deepEqual(r.bins[0],[300,0,600])
assert.equal(r.calm,300)
assert.equal(r.unknown,300)
assert.equal(r.total,1500)
data.times[1]+=60
assert.match(plot(data,'outTemp',[0,1]),/<path d="M[^"L]+M[^"L]+"/)
console.log('Weighted means, end stamps, gaps, absolute and delta units, wind bins passed')

import {availability} from '../frontend/weather.js'
const samples={times:[60,120,240,300,360],durations:[60,60,60,60,60],series:{rain:[0,0,0,0,null]}}
assert.deepEqual(availability(samples,'rain',3),{last:300,count:4,valid:240,flat:120})
assert.deepEqual(availability(samples,'rain',4),{last:300,count:4,valid:240,flat:0})
assert.equal(availability(samples,'rain',0).last,60)
assert.equal(availability({...samples,series:{rain:[null]}},'rain',0).last,null)

const minuteDay={timeZone:'Europe/Berlin',times:Array.from({length:1440},(_,i)=>Date.UTC(2026,0,2,23,i+1)/1000)}
assert.equal(nearNoon(minuteDay,minuteDay.times.map((_,i)=>i)),719)
assert.equal(advance(minuteDay.times,33,300),38)
assert.equal(advance(minuteDay.times,33,-900),18)
assert.equal(advance([0,600,1200],1,300),2)

const sun={times:[1,2,3,4,5,7,8],durations:Array(7).fill(1)}
assert.deepEqual(lightPeriods(sun,0,6),[])
sun.sky={positions:[[-7],[-6],[0],null,[3],[4],[5]]}
assert.deepEqual(lightPeriods(sun,0,6),[
  {first:0,last:0,light:'night'},{first:1,last:1,light:'twilight'},
  {first:2,last:2,light:'daylight'},{first:4,last:4,light:'daylight'},
  {first:5,last:6,light:'daylight'}
])

assert.equal(advance([0,300,600],2,-300),1)
assert.equal(advance([0,60,180,210,1200],1,300),3)
assert.equal(advance([0,60,180,210,1200],4,-300),3)
