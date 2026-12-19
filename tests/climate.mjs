import assert from 'node:assert/strict'
import {recordEntries,fieldSeason,annualCycle,indices,comparison,observedMean,period,windowFor} from '../frontend/climate.ts'
const day=(date,length,mean)=>({date,length,values:{
  outTemp:{valid:length,low:mean-4,high:mean+4,weighted:length*mean},
  rain:{valid:length,sum:10},rainRate:{valid:length,high:25,highAt:2}
},sunValid:length,sunSeconds:3600,wind:[length,...Array(16).fill(0)]})
const a=day('2024-03-31',82800,2),b=day('2024-10-27',90000,26)
const gap=day('2024-04-01',86400,50)
gap.values.outTemp.crossing=true
gap.values.rain.valid--
gap.sunValid--
gap.wind[0]--
const m=indices([a,b,gap])
assert.deepEqual([m.heat,m.cool,m.growth,m.frost,m.hot,m.warm],[16,8,16,1,1,1])
assert.deepEqual([m.sun,m.windDays,m.bins[0],m.heavy,m.wet,m.total,m.peak.high],[2,2,172800,2,2,20,25])
assert.equal(comparison([a,b],2,'outTemp',false),14.5)
assert.equal(comparison([a,b],3,'rain',true),null)
assert.equal(comparison([a,gap],2,'rain',true),null)
assert.equal(windowFor('2023',2,{date:'2024-02-29'}).expected,28)
assert.equal(windowFor('2024',2,b).expected,29)
assert.equal(period([a,b], '2024',3,b).days.length,1)
assert.equal(windowFor('2024',0,a).expected,91)
const climate={}
for(let y=1991;y<=2021;y++){
  climate[y]=Array.from({length:31},(_,i)=>day(y+'-01-'+String(i+1).padStart(2,'0'),86400,10))
}
assert.deepEqual(annualCycle(climate,'2021','outTemp',false)[0],{value:10,mean:10,count:30,full:true})
climate['1993'].pop()
assert.equal(annualCycle(climate,'2021','outTemp',false)[0].full,false)
assert.equal(annualCycle(climate,'2021','outTemp',false)[0].count,29)
console.log('Complete coverage, DST weighting, wind, precipitation, degree days and leap windows passed')

const nearly=day('2025-03-04',86400,10)
nearly.values.outTemp.valid-=60
nearly.values.outTemp.weighted-=600
assert.equal(observedMean([nearly],1,'outTemp'),10)
assert.equal(observedMean([nearly],2,'outTemp'),null)
assert.equal(comparison([nearly],1,'outTemp',false),null)

const week=Array.from({length:7},(_,i)=>day('2025-01-0'+(i+1),86400,5+i))
assert.equal(recordEntries(week,'rain','week',0).ranked[0].value,70)
assert.equal(recordEntries(week,'outTemp','low',1).progression.length,1)
assert.equal(recordEntries(week,'outTemp','high',1).progression.length,7)
week.splice(3,1)
assert.equal(recordEntries(week,'rain','week',0).ranked.length,0)
assert.equal(fieldSeason(week).longest,3)
assert.equal(fieldSeason([{...a,thermalSeconds:[0,82800,0,0]}]).thermal[1],23)

import {standout} from '../frontend/climate.ts'
const wetDates=[1,8,19].map((sum,i)=>({date:'2026-01-0'+(i+1),length:86400,values:{rain:{sum,valid:i===2?1800:86400}}}))
assert.deepEqual(standout(wetDates,'rain'),{date:'2026-01-02',value:8})
assert.equal(standout(wetDates.slice(1),'rain'),null)
