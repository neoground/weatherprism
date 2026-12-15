// Use the same vector master for the header, favicon and installed app.
import {Resvg} from '@resvg/resvg-js'
import {readFileSync, writeFileSync} from 'node:fs'
import {join} from 'node:path'

const master=readFileSync(new URL('../frontend/prism.svg',import.meta.url),'utf8')
for(const [name,size] of [['icon-192',192],['icon-512',512],['maskable-512',512]]){
  // Extend the sky into the corners and keep the prism inside the mask safe area.
  const svg=name.startsWith('maskable')?master.replace('rx="26"','rx="0"')
    .replace('id="optics"', 'id="optics" transform="translate(8 8) scale(.84)"'):master
  const image=new Resvg(svg,{fitTo:{mode:'width',value:size}}).render()
  writeFileSync(join(process.argv[2],name+'.png'),image.asPng())
}
