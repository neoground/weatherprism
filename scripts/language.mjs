/** Create a source catalogue. Never overwrite an existing translation. */
import {writeFileSync,existsSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {languages} from '../frontend/locale.ts'

const [input,...parts]=process.argv.slice(2)
if(!input||!parts.length)throw Error('Usage: npm run language -- fr-FR Français')
const locale=new Intl.Locale(input)
const code=locale.language
if(!/^[a-z]{2,3}$/.test(code)||Object.hasOwn(languages,code))throw Error('Choose a new two- or three-letter language')
const file=fileURLToPath(new URL('../frontend/locales/'+code+'.ts',import.meta.url))
if(existsSync(file))throw Error('Catalogue already exists: '+file)
const keys=Object.keys(languages.de.messages)
const messages=Object.fromEntries(keys.map(k=>[k,k.split('::').at(-1)]))
const pack={name:parts.join(' '),locale:locale.baseName,directions:languages.en.directions,messages}
writeFileSync(file,'export default '+JSON.stringify(pack,null,2)+'\n',{flag:'wx'})
console.log('Created '+file+'. Translate values and directions, run npm test, then rebuild.')
