import assert from 'node:assert/strict'
import {analyze,change,windowStats,spells,tendency} from '../frontend/analysis.ts'

function report(series,interval=600){
  const n=Object.values(series)[0].length
  return {order:Object.keys(series),series,times:Array.from({length:n},(_,i)=>i*interval+1704067200),
    durations:Array(n).fill(interval),timeZone:'UTC'}
}
const result=(d)=>analyze(d,d.times.length-1)
// These two readings straddle March at the station while UTC is still February.
for(const [hemisphere,before,after] of [['north','winter','spring'],['south','summer','autumn'],['unknown',null,null]]){
  const station=report({outTemp:[6,7]})
  station.timeZone='Europe/Berlin'
  station.preferences={hemisphere,climate_profile:'temperate'}
  station.times=[Date.UTC(2026,1,28,22,50)/1000,Date.UTC(2026,1,28,23)/1000]
  assert.equal(analyze(station,0).conditions.season,before)
  assert.equal(result(station).conditions.season,after)
  station.preferences.climate_profile='neutral'
  assert.equal(result(station).conditions.season,null)
}
const empty=result(report({outTemp:[null]}))
assert.equal(empty.conditions.precipitation.detected,null)
assert.equal(empty.conditions.wind.from,null)
assert.equal(empty.conditions.sky,null)
assert.equal(empty.rain.dry,null)
assert.equal(empty.rainWindows[0].total,null)
assert.deepEqual(empty.facts,[])

const two=report({rain:[0,1,0,2,0,0,0,0,0,0,1],rainRate:[0,4,0,3,0,0,0,0,0,0,5]})
const {rain}=result(two)
assert.equal(rain.events.length,2)
assert.equal(rain.events[0].sum,3)
assert.equal(rain.events[0].peakRate,4)
assert.equal(rain.events[0].status,'ended')
assert.equal(rain.events[0].startKnown,false)
assert.equal(rain.events[1].startKnown,true)
assert.equal(rain.dry,0)
assert.equal(analyze(two,9).rain.dry,3600)
assert.equal(analyze(two,8).rain.events[0].status,'recent')
assert.equal(result({...two,preferences:{rain_break_minutes:10}}).rain.events.length,3)
const gap=report({rain:[1,null,0,2,0]})
assert.equal(result(gap).rain.events.length,2)
assert.equal(result(gap).rain.events[0].status,'interrupted')
assert.equal(analyze(gap,2).rain.dry,600)
gap.times[4]+=600
assert.equal(result(gap).rain.lastWet,-1)
assert.equal(result(gap).rain.events[1].status,'interrupted')
assert.equal(result(report({rain:[0,0,0]},28800)).facts[0].type,'dry')
assert.equal(windowStats(report({rain:[2,1]},2400),'rain',1,1).total,1)
assert.equal(windowStats(report({radiation:[200,500]},2400),'radiation',1,1).weighted,1440000)
const irregular=report({barometer:[1001,1002,1004]})
irregular.times=[0,5400,10860]
assert.deepEqual(change(irregular,'barometer',2,3),{delta:3,previous:0,seconds:10860,approximate:true})
irregular.times[2]=11160
assert.equal(change(irregular,'barometer',2,3),null)

const wet=report({outTemp:[4],outWetbulb:[-1],rain:[.8],rainRate:[20],windSpeed:[15]})
const baro=report({barometer:[1010,1008,1009,1012]},3600)
assert.equal(tendency(baro,'barometer',3).shape,'Falling then rising')
baro.series.barometer[1]=null
assert.equal(tendency(baro,'barometer',3).shape,'Endpoints only')
assert.equal(result(wet).conditions.precipitation.phase,'snow possible')
assert.equal(result(wet).conditions.lightningCount,null)
assert.equal(result(wet).conditions.snowDepth,null)
wet.series.outWetbulb[0]=1
assert.equal(result(wet).conditions.precipitation.phase,'mixed precipitation possible')
wet.order=['outTemp','windSpeed']
assert.equal(result(wet).conditions.precipitation.detected,null)
assert.equal(result(wet).rain.events.length,0)
const fog=report({outTemp:[10],outHumidity:[97],dewpoint:[9.6],windSpeed:[1]})
assert.equal(result(fog).conditions.fogPossible,true)
fog.series.windSpeed[0]=null
assert.equal(result(fog).conditions.fogPossible,null)

const sun=report({radiation:[360,360],maxSolarRad:[400,400]})
sun.sky={positions:[[25],[30]]}
assert.equal(result(sun).conditions.sky,'mostly clear')
sun.sky.positions[1]=[-20]
assert.equal(result(sun).conditions.sky,null)
sun.preferences={hemisphere:'south',climate_profile:'temperate'}
assert.equal(result(sun).conditions.season,'summer')
sun.preferences.climate_profile='arid'
assert.equal(result(sun).conditions.season,null)

const wind=report({windDir:[359,1],windSpeed:[5,5]},1800)
assert.equal(result(wind).wind.from,0)
wind.series.windDir=[0,180]
assert.equal(result(wind).wind.from,null)
wind.series.windSpeed=[0,0]
assert.equal(result(wind).wind.calm,3600)
assert.equal(result(wind).conditions.wind.from,null)

const day=(date,dirty=false,amount=0)=>({date,length:86400,values:{rain:{sum:amount,valid:dirty?3600:86400}}})
const history=spells([day('2024-02-28'),day('2024-02-29'),day('2024-03-01'),day('2024-03-02',true),
  day('2024-03-03'),day('2024-03-05',false,1),day('2024-03-06',false,3)])
assert.equal(history.longestDry.days,3)
assert.equal(history.longestWet.days,2)
assert.equal(history.longestWet.sum,4)
const before=analyze(two,3)
two.series.rain[4]=50
two.series.rainRate[5]=90
assert.deepEqual(analyze(two,3),before)
console.log('Passed event boundaries, coverage, weather inference, wind vectors, seasons, spells and replay isolation')

import {sceneIndex} from '../frontend/scene-timing.ts'
const minutes=report({outTemp:Array(61).fill(10)},60)
assert.deepEqual([0,1,29,30,59,60].map(i=>sceneIndex(minutes,i,30)),[0,0,0,30,30,60])
assert.equal(sceneIndex(minutes,59,60),0)
minutes.times.splice(42,1)
assert.equal(sceneIndex(minutes,52,30),42)
assert.equal(sceneIndex(minutes,41,30),30)

import {recentSnow} from '../frontend/scene-timing.ts'
const cold=report({rain:[1,0,0],outTemp:[-2,0,1]},3600)
assert.equal(recentSnow(cold,2),true)
assert.equal(recentSnow({...cold,times:[0,3600,10800]},2),false)
assert.equal(recentSnow(report({rain:[1,0,0],outTemp:[-1,2,2]},3600),2),false)
assert.equal(recentSnow(report({rain:[1],outTemp:[-1],snowDepth:[0]}),0),false)
assert.equal(recentSnow(report({outTemp:[-4,-3],rain:[0,0]}),1),false)
assert(result(report({rain:[1],outTemp:[-1]})).facts.some(f=>f.type==='ice'))
assert(result(report({outTemp:[1]})).facts.some(f=>f.type==='groundFrost'))

// One painting interval with three distinct weather states.
import {sceneTimeline} from '../frontend/scene-timing.ts'
globalThis.document={documentElement:{lang:'en'}}
const frames=[]
const update=sceneTimeline((host,frame)=>frames.push(frame))
const series=report({rain:[0,1,0],outTemp:[6,5,4],outHumidity:[50,60,99],dewpoint:[0,0,4],windSpeed:[2,2,1]},60)
for(let i=0;i<3;i++){
  update({hidden:false},series,i,30,{mode:'animated'})
  await new Promise(resolve=>setTimeout(resolve,170))
}
assert.equal(new Set(frames.map(f=>f.timestamp)).size,1)
assert.deepEqual(frames.map(f=>f.conditions.precipitation.detected),[false,true,false])
assert.deepEqual(frames.map(f=>f.conditions.fogPossible),[false,false,true])
delete globalThis.document

const shifted=report({outTemp:Array(24).fill(10).concat(16)},3600)
assert(result(shifted).facts.some(f=>f.type==='yesterday' && f.value===6))
shifted.briefHistory=[{start:shifted.times[0],stop:shifted.times.at(-1),low:-1,high:15,cold:2,warm:12}]
assert(result(shifted).facts.some(f=>f.type==='higher'))
assert(result(report({outTemp:[8],dewpoint:[7.4]})).facts.some(f=>f.type==='saturation'))

// Mixed-phase artwork follows the classifier's wet-bulb basis even if
// air temperature is warmer. Counts are visual weights, not rainfall data.
import {atmosphere} from '../frontend/scenery/weather.js'
const phaseArt=(wet,air=8,rate=4)=>atmosphere(result(report({
  outWetbulb:[wet],outTemp:[air],rainRate:[rate]
})).conditions,{facing:180,light:'day'})
assert.equal(phaseArt(-1).snowShare,1)
assert.equal(phaseArt(3).snowShare,0)
assert.equal(phaseArt(1).snowShare,.5)
assert(phaseArt(.25).snowShare>phaseArt(1.75).snowShare)
assert.equal(phaseArt(null,1).snowShare,.5)
assert.equal(phaseArt(1,1,0).snowShare,0)
assert.equal(phaseArt(null,null).thermal,0)
assert(phaseArt(null,-8).thermal<0 && phaseArt(null,28).thermal>0)

// Decorative activity must not override weather or invent a season for
// stations using the unknown-profile winter fallback.
const {activity}=await import('../frontend/scenery/wildlife.js')
const mild={temperature:18,wind:{speed:2},season:'spring'}
const fair={speed:2,gust:3,cloud:.3}
const garden={flowers:[[40,210]],light:'day'}
assert.equal(activity(garden,mild,fair),'butterfly')
assert.equal(activity({...garden,light:'night'},mild,fair),undefined)
assert.equal(activity(garden,{...mild,temperature:null},fair),undefined)
const shore={fireflies:[[432,218]],light:'twilight'}
assert.equal(activity(shore,mild,fair),'fireflies')
const tray={visitor:[485,108],light:'day'}
assert.equal(activity(tray,mild,fair),undefined)
assert.equal(activity(tray,{...mild,season:'winter'},fair),'visitor')
for(const scene of [garden,shore,{...tray,snowpack:true}]){
  for(const stop of [{fog:true},{storm:true},{intensity:.14},{gust:12}]){
    assert.equal(activity(scene,mild,{...fair,...stop}),undefined)
  }
}

const cooling=report({outTemp:[12,11,10,8],windSpeed:[0,1,1,4],outHumidity:[50,55,60,70]},3600)
assert(result(cooling).facts.some(f=>f.type==='windCooling'))
cooling.series.windSpeed[0]=null
assert(result(cooling).facts.some(f=>f.type==='humidCooling'))
cooling.briefHistory=[{start:cooling.times[0],stop:cooling.times.at(-1),low:0,high:10,cold:2,warm:9.5}]
assert(result(cooling).facts.some(f=>f.type==='earlierHigh' && f.value===11))
const broken=report({rain:[0,0,.2]})
broken.briefHistory=[{start:broken.times[0],stop:broken.times.at(-1),dryDays:8}]
assert(!analyze(broken,1).facts.some(f=>f.type==='dryBreak'))
assert(result(broken).facts.some(f=>f.type==='dryBreak'))

import {festivities} from '../frontend/scenery/holidays.js'
const holiday=(iso,appearance='winter',light='night')=>festivities({
  timeZone:'Europe/Berlin',observedAt:Date.parse(iso)/1000,timestamp:0
},{appearance,light})
assert(!holiday('2026-12-23T22:59Z').lights)
assert(holiday('2026-12-23T23:00Z','snowy-winter','twilight').lights)
assert(holiday('2026-12-26T19:00Z').lights)
assert(!holiday('2026-12-26T23:00Z').lights)
assert(!holiday('2026-12-25T18:00Z','summer').lights)
assert(!holiday('2026-12-25T12:00Z','winter','day').lights)
assert(holiday('2026-12-31T22:59Z','summer').fireworks)
assert(!holiday('2026-12-31T23:00Z').fireworks)
