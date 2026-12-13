import assert from 'node:assert/strict'
import {stats,prepare,scale} from '../frontend/weather.js'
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
assert.doesNotMatch(plot(data,'outTemp',[0,1]),/<path/)
console.log('Weighted means, end stamps, gaps, absolute and delta units, wind bins passed')
