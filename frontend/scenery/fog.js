// A soft-edged wisp, reused at different scales and orientations. Only
// opacity and shape evolve in still air. Translation requires measured wind.
const banks=new Map()
const smooth=x=>x*x*(3-2*x)
function noise(x,y){
  const i=Math.floor(x),j=Math.floor(y)
  const value=(u,v)=>{
    const a=Math.sin(u*43.37+v*87.13)*3765.81
    return a-Math.floor(a)
  }
  const f=smooth(x-i),g=smooth(y-j)
  const row=v=>value(i,v)*(1-f)+value(i+1,v)*f
  return row(j)*(1-g)+row(j+1)*g
}

function bank(light){
  if(banks.has(light))return banks.get(light)
  const canvas=document.createElement('canvas')
  canvas.width=320
  canvas.height=96
  const g=canvas.getContext('2d')
  const pixels=g.createImageData(canvas.width,canvas.height)
  const tone=light==='night'?[136,160,197]:light==='twilight'?[248,223,218]:[226,235,242]
  for(let y=0;y<canvas.height;y++)for(let x=0;x<canvas.width;x++){
    const u=x/(canvas.width-1),v=y/(canvas.height-1)
    const center=.5+.24*(noise(u*6,7)-.5)
    const density=.53*noise(u*6,v*3)+.29*noise(u*16,v*6)+.18*noise(u*44,v*13)
    const edge=Math.max(0,1-Math.hypot((u-.5)*2,(v-center)*2.65))
    const i=4*(y*canvas.width+x)
    pixels.data.set(tone,i)
    pixels.data[i+3]=255*smooth(edge)*Math.min(1,density*1.6)
  }
  g.putImageData(pixels,0,0)
  banks.set(light,canvas)
  return canvas
}

export function paintFog(ctx,scene,air,t){
  const [w,h]=scene.grid
  const texture=bank(scene.light)
  const [center,span]=scene.fogOpening??[w/2,w]
  ctx.save()
  const veil=ctx.createRadialGradient(center,scene.horizon,0,center,scene.horizon,span*.7)
  const tone=air.night?'153,181,212':scene.light==='day'?'228,238,244':'242,222,217'
  veil.addColorStop(0,'rgba('+tone+',.57)')
  veil.addColorStop(1,'rgba('+tone+',0)')
  ctx.translate(center,scene.horizon)
  ctx.scale(1,.34)
  ctx.translate(-center,-scene.horizon)
  ctx.fillStyle=veil
  ctx.fillRect(0,-h,w,h*3)
  ctx.restore()
  // The valley fills first. Low banks skim the lake or field faster than
  // distant mist. Wrap only once the entire wisp has cleared the painting.
  for(let plane=0;plane<3;plane++){
    const width=[.85,.61,.47][plane]*w
    const base=scene.horizon+[0,scene.water?36:39,scene.water?70:83][plane]
    const period=w+width
    for(let i=0;i<7;i++){
      const seed=i*7.31+plane*3.79
      const phase=t*(.22+.025*i)+seed
      const distance=air.travel*(4+plane*5)
      const x=((period*(i/7+plane*.13)+distance)%period+period)%period-width/2
      const y=base+Math.sin(seed)*12+Math.sin(phase*.74)*5
      const height=h*(.57-plane*.135)*(1+.17*Math.sin(phase))
      const weight=Math.exp(-Math.pow((x-center)/span,2)*2)
      ctx.save()
      ctx.globalAlpha=(.28+.17*Math.sin(phase+.4))*[1,.76,.38][plane]*weight
      ctx.translate(x,y)
      ctx.scale(i%2?-1:1,1)
      ctx.drawImage(texture,-width/2,-height/2,width,height)
      ctx.restore()
    }
  }
}
