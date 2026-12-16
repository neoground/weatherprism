// Tileable value noise. Cache one small alpha texture per lighting palette
// and reuse it across the two depth planes without per-frame pixel work.
const banks=new Map()
const smooth=x=>x*x*(3-2*x)
function noise(x,y,period){
  const i=Math.floor(x),j=Math.floor(y)
  const value=(u,v)=>{
    const a=Math.sin((u%period)*43.37+v*87.13)*3765.81
    return a-Math.floor(a)
  }
  const f=smooth(x-i),g=smooth(y-j)
  const row=v=>value(i,v)*(1-f)+value(i+1,v)*f
  return row(j)*(1-g)+row(j+1)*g
}

function bank(light){
  if(banks.has(light))return banks.get(light)
  const canvas=document.createElement('canvas')
  canvas.width=384
  canvas.height=96
  const g=canvas.getContext('2d')
  const pixels=g.createImageData(canvas.width,canvas.height)
  const tone=light==='night'?[136,160,197]:light==='twilight'?[237,219,218]:[222,233,238]
  for(let y=0;y<canvas.height;y++)for(let x=0;x<canvas.width;x++){
    const u=x/canvas.width,v=y/(canvas.height-1)
    const center=.5+.36*(noise(u*6,7,6)-.5)
    const density=.55*noise(u*6,v*3,6)+.28*noise(u*16,v*6,16)+.17*noise(u*44,v*13,44)
    const edge=Math.max(0,1-Math.abs(v-center)*2.8)
    const i=4*(y*canvas.width+x)
    pixels.data.set(tone,i)
    pixels.data[i+3]=255*smooth(edge)*Math.min(1,Math.max(0,(density-.18)*1.6))
  }
  g.putImageData(pixels,0,0)
  banks.set(light,canvas)
  return canvas
}

export function paintFog(ctx,scene,weather,t){
  const [w,h]=scene.grid
  const texture=bank(scene.light)
  const travel=t*weather.speed*weather.cross
  const draw=(y,width,height,opacity,offset)=>{
    const start=(offset%width+width)%width-width
    ctx.globalAlpha=opacity
    for(let x=start;x<w;x+=width)ctx.drawImage(texture,x,y-height/2,width,height)
  }
  ctx.save()
  const origin=scene.horizon*13
  draw(scene.horizon,w*1.6,h*.68,.66,origin+travel*2.8)
  draw(scene.horizon+(scene.water?36:55),w*1.12,h*.43,.46,origin*.47+travel*6.4)
  ctx.restore()
}
