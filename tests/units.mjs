import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import ts from 'typescript'
import {configure,measure,num,t,sensorLabel,profiles,units,languages,exportScale,date,threshold,resolveLocale,resolveUnits,regionalPreset} from '../frontend/locale.ts'
import {bearing} from '../frontend/weather.js'
import pl from '../frontend/locales/pl.ts'

const check=(actual,expected,tol=1e-8)=>assert.ok(Math.abs(actual-expected)<tol,actual+' vs '+expected)
const input=(kind,unit,digits=1)=>({kind,unit,digits})
const air=input('temperature','°C')
const pressure=input('pressure','hPa')
const speed=input('wind','m/s')
const rain=input('amount','mm',2)
for(const profile of Object.values(profiles)){
  for(const key of Object.keys(units)) assert.ok(units[key].includes(profile[key]))
}
const browser=(...languages)=>({languages,language:languages[0]})
const detect=(tags,language='auto',region='language')=>resolveLocale({language,region},browser(...tags))
assert.equal(detect(['ja-JP','de-CH','en-US']).catalog,languages.de)
assert.equal(detect(['ja-JP','de-CH','en-US']).region,'de-CH')
assert.equal(detect(['ja-JP','de-CH'],'auto','browser').territory,'JP')
assert.equal(detect(['ja-JP']).catalog,languages.en)
assert.equal(detect(['ja-JP']).region,'ja-JP')
assert.equal(detect(['not_a_locale']).region,'en-GB')
assert.equal(detect([]).territory,undefined)
assert.equal(resolveLocale({language:'auto'},{language:'de-AT'}).region,'de-AT')
assert.equal(detect(['en-US'],'de').territory,'DE')
assert.equal(detect(['de-DE'],'de','en-US').territory,'US')
for(const [territory,preset] of [['DE','european'],['US','us'],['GB','british'],['CA','metric'],[undefined,'metric']]){
  assert.equal(regionalPreset(territory),preset)
  assert.deepEqual(resolveUnits({}, {}, territory),{selected:'auto',values:profiles[preset]})
}
assert.deepEqual(resolveUnits({preset:'aviation'},{},'US'),{selected:'aviation',values:profiles.aviation})
assert.deepEqual(resolveUnits({preset:'us',pressure:'inHg'},{preset:'auto'},'DE'),{selected:'auto',values:profiles.european})
assert.deepEqual(resolveUnits({}, {...profiles.us},'DE'),{selected:'us',values:profiles.us})
assert.deepEqual(resolveUnits({}, {speed:'kn'}, 'US'),{selected:'custom',values:{...profiles.us,speed:'kn'}})
assert.equal(resolveUnits({speed:'km/h'},{},'DE').selected,'custom')
assert.equal(resolveUnits({speed:'m/s'},{speed:'kn'},'DE').values.speed,'kn')
check(measure(speed,profiles.aviation).convert(1852/3600),1)
check(measure(input('height','m'),profiles.aviation).convert(.3048),1)
check(measure(input('distance','km'),profiles.aviation).convert(1.852),1)
configure({language:'de',region:'language',clock:'24',...profiles.us})
assert.equal(num(12345.6,2),'12.345,60')
assert.equal(num(-0.004,2),'0,00')
assert.equal(num(-7.3,1),'−7,3')
assert.equal(num(NaN),'—')
assert.equal(bearing(90),'O')
assert.equal(bearing(45),'NO')
assert.equal(sensorLabel({label:'Soil temperature 2'}),'Bodentemperatur 2')
assert.equal(sensorLabel({label:'Wind speed',customLabel:true}),'Wind speed')
assert.equal(sensorLabel({label:'Custom',labels:{de:'Becken'}}),'Becken')
assert.equal(t('New entry with {n}',{n:5}),'New entry with 5')
assert.equal(measure(air).format(0),'32,0')
assert.equal(measure(air).format(10,true),'18,0')
check(measure(air).convert(-40),-40)
check(measure(air,{temperature:'K'}).convert(0),273.15)
check(measure(air,{temperature:'K'}).convert(5,true),5)
assert.equal(measure(air,{temperature:'K'}).format(-273.15),'0,00')
assert.equal(threshold('temperature',30),'86 °F')
check(measure(speed).convert(1),2.236936292)
check(measure(speed,profiles.marine).convert(1852/3600),1)
check(measure(speed,profiles.european).convert(10),36)
check(measure(pressure).convert(1013.25),29.92125,.0001)
check(measure(pressure,{pressure:'mmHg'}).convert(1013.25),760,.001)
check(measure(pressure,{pressure:'kPa'}).convert(1013.25),101.325)
check(measure(pressure,{pressure:'mbar'}).convert(1013.25),1013.25)
check(measure(input('height','m')).convert(.3048),1)
check(measure(input('distance','km')).convert(1.609344),1)
check(measure(input('distance','km'),profiles.marine).convert(1.852),1)
assert.equal(measure(rain).format(25.4),'1,000')
assert.equal(measure(rain).format(.001),'<0,001')
assert.equal(measure(rain).format(0),'0,000')
assert.equal(measure(input('rate','mm/h')).unit,'in/h')
assert.equal(measure(input('scalar','mm')).unit,'mm')
assert.equal(measure(input('temperature','°R')).unit,'°R')
assert.equal(exportScale(air).unit,'°C')
configure({language:'en',region:'de-CH',clock:'12',downloads:'display',...profiles.us})
assert.equal(exportScale(air).unit,'°F')
check(exportScale(air).convert(5),41)
assert.match(num(1234.5,1),/^1['’]234\.5$/)
assert.equal(bearing(90),'E')
assert.notEqual(date(1792888200,'Europe/Berlin','full'),date(1792891800,'Europe/Berlin','full'))
// Use the English source lookups, including quoted apostrophes, template
// literals and both branches of a conditional, as the translation contract.
const keys=new Set()
function collect(arg){
  if(ts.isStringLiteralLike(arg))keys.add(arg.text)
  else if(ts.isConditionalExpression(arg)){
    collect(arg.whenTrue)
    collect(arg.whenFalse)
  }else if(ts.isParenthesizedExpression(arg))collect(arg.expression)
}
for(const file of readdirSync('frontend',{recursive:true}).filter(f=>/\.(?:js|tsx?|jsx)$/.test(f)&&!f.startsWith('locales/'))){
  const source=ts.createSourceFile(file,readFileSync('frontend/'+file,'utf8'),ts.ScriptTarget.Latest,true)
  const aliases=new Set()
  for(const node of source.statements){
    if(!ts.isImportDeclaration(node)||!ts.isStringLiteral(node.moduleSpecifier)||!/(?:^|\/)locale(?:\.ts)?$/.test(node.moduleSpecifier.text))continue
    const bindings=node.importClause?.namedBindings
    if(bindings&&ts.isNamedImports(bindings)){
      for(const binding of bindings.elements)if((binding.propertyName??binding.name).text==='t')aliases.add(binding.name.text)
    }
  }
  function visit(node){
    if(ts.isCallExpression(node)&&ts.isIdentifier(node.expression)&&aliases.has(node.expression.text)&&node.arguments.length)
      collect(node.arguments[0])
    ts.forEachChild(node,visit)
  }
  visit(source)
}
for(const key of keys)assert.ok(Object.hasOwn(languages.de.messages,key),'Missing German translation: '+key)
const params=str=>str.match(/\{\w+\}/g)?.sort()??[]
for(const file of readdirSync('frontend/locales').filter(f=>f.endsWith('.ts'))){
  const pack=(await import('../frontend/locales/'+file)).default
  assert.equal(new Intl.Locale(pack.locale).language,file.split('.')[0])
  assert.equal(pack.directions.length,16)
  assert.deepEqual(Object.keys(pack.messages).sort(),Object.keys(languages.de.messages).sort(),file+' catalogue keys differ')
  for(const key of Object.keys(languages.de.messages)){
    assert.ok(pack.messages[key]?.trim(),file+' missing '+key)
    assert.deepEqual(params(key),params(pack.messages[key]),file+' wrong placeholders in '+key)
  }
}
console.log(keys.size+' explicit translations, unit groups, labels, deltas and locale checks passed')

import {windLabel} from '../frontend/weather.js'
const windSeries={windSpeed:[0,1,null,1],windDir:[50,360,90,359],windGust:[5],windGustDir:[45]}
assert.equal(windLabel(windSeries,'windDir',0),'')
assert.equal(windLabel(windSeries,'windGustDir',0),'NE')
assert.equal(windLabel(windSeries,'windDir',1),'N')
assert.equal(windLabel(windSeries,'windDir',2),'')
assert.equal(windLabel(windSeries,'windDir',3),'N')
assert.equal(bearing(-1),'')
assert.equal(bearing(361),'')

// Register the Polish pack the way the Vite entrypoint does in the browser.
languages.pl=pl
assert.equal(detect(['pl-PL']).catalog,pl)
assert.equal(detect(['pl-PL']).region,'pl-PL')
assert.equal(detect(['en-US'],'pl').region,'pl-PL')
assert.equal(detect(['de-DE'],'de','pl-PL').territory,'PL')
assert.equal(regionalPreset('PL'),'european')
configure({language:'pl',region:'language',clock:'24',...profiles.european})
assert.equal(t('Overview'),'Przegląd')
assert.equal(t('Air temperature'),'Temperatura powietrza')
assert.equal(t('In {days} days',{days:3}),'Za 3 dni')
assert.equal(sensorLabel({label:'Auxiliary temperature 2'}),'Temperatura dodatkowa 2')
assert.equal(sensorLabel({label:'Custom',labels:{pl:'Temperatura w ogrodzie'}}),'Temperatura w ogrodzie')
assert.equal(num(13.6,1),'13,6')
assert.equal(date(Date.UTC(2026,11,22,12,30)/1000,'Europe/Warsaw','clock'),'13:30')
assert.equal(bearing(90),'E')
console.log('Polish language, region, sensor labels, placeholders and clock checks passed')
