import {cleanPlume} from './plume.js'
import {vegetation} from './vegetation.js'
import {cloudField} from './sky.js'
import {hangingFeeder} from './feeder.js'
import {lake} from './lake.js'
// Local texture sampling in package coordinates. Both the painted source and
// the moving destination stay inside the calibrated foreground exclusions.
export function polygon(points){
  const path=new Path2D()
  for(const [x,y] of points)path.lineTo(x,y)
  path.closePath()
  return path
}

function buffer(w,h){
  const canvas=document.createElement('canvas')
  canvas.width=w
  canvas.height=h
  return canvas.getContext('2d')
}

function patch(image,scene,points,kind,resolution){
  const {grid}=scene
  const xs=points.map(p=>p[0]),ys=points.map(p=>p[1])
  const x=Math.min(...xs),y=Math.min(...ys)
  const w=Math.max(...xs)-x,h=Math.max(...ys)-y
  const factor=kind==='water'?Math.min(2.15,resolution):resolution
  const mask=buffer(Math.ceil(w*factor),Math.ceil(h*factor))
  const texture=buffer(mask.canvas.width,mask.canvas.height)
  const work=buffer(mask.canvas.width,mask.canvas.height)
  const path=polygon(points)
  const sx=image.naturalWidth/grid[0],sy=image.naturalHeight/grid[1]
  texture.drawImage(image,x*sx,y*sy,w*sx,h*sy,0,0,texture.canvas.width,texture.canvas.height)
  // Soft inward edge. The sampled source is cropped before displacement,
  // so moving pixels cannot pull in a roof, a jetty or a tree from outside.
  mask.scale(factor,factor)
  mask.translate(-x,-y)
  mask.fill(path)
  mask.globalCompositeOperation='destination-out'
  mask.lineJoin='round'
  mask.globalAlpha=.27
  for(let i=1;i<=9;i++){
    mask.lineWidth=i*(kind==='water'?.51:1)
    mask.stroke(path)
  }
  const {width:W,height:H}=work.canvas
  if(kind==='tree'){
    // Keep an envelope around branch edges so the sky between the twigs
    // remains transparent to the independently advected cloud texture.
    const src=texture.getImageData(0,0,W,H).data
    const cut=mask.getImageData(0,0,W,H)
    const threshold=scene.light==='night'?10:29
    const radius=Math.ceil(factor*2)
    for(let j=0;j<H;j++)for(let i=0;i<W;i++){
      const k=(j*W+i)*4
      let contrast=0
      for(const d of [radius,2*radius]){
        const left=Math.max(i-d,0),right=Math.min(i+d,W-1)
        const top=Math.max(j-d,0),bottom=Math.min(j+d,H-1)
        contrast=Math.max(contrast,
          Math.abs(src[k+1]-src[(j*W+left)*4+1]),Math.abs(src[k+1]-src[(j*W+right)*4+1]),
          Math.abs(src[k+1]-src[(top*W+i)*4+1]),Math.abs(src[k+1]-src[(bottom*W+i)*4+1]))
      }
      cut.data[k+3]*=Math.min(1,contrast/threshold)
    }
    mask.putImageData(cut,0,0)
  }
  const waves=kind==='water'?lake(texture,mask,work,factor/2.15):null
  const sway=kind==='tree'||kind==='grass'
    ?vegetation(texture,work,kind==='tree',x,y,w,h,grid,scene.snowpack):null
  const paint=(ctx,t,wind)=>{
    const force=wind.pressure(x+w/2,y+h/2)
    if(!force && kind!=='smoke')return
    if(kind==='smoke'){
      work.clearRect(0,0,W,H)
      for(let row=0;row<H;row++){
        const age=1-row/H
        const shift=age*factor*(scene.smoke[2]??1)*(force*wind.cross*7+1.6*Math.sin(t*1.6-age*5)+.7*Math.sin(t*2.4-age*8))
        work.drawImage(texture.canvas,0,row,W,1,shift,row,W,1)
      }
    }else if(waves)waves(t,wind,force)
    else sway(t,wind)
    work.globalCompositeOperation='destination-in'
    work.drawImage(mask.canvas,0,0)
    work.globalCompositeOperation='source-over'
    ctx.drawImage(work.canvas,x,y,w,h)
  }
  paint.kind=kind
  return paint
}

export function prepareSurfaces(image,scene,resolution=image.naturalWidth/scene.grid[0]){
  const layers=[]
  if(scene.skyBanks)layers.push(cloudField(image,scene,resolution))
  if(scene.water)layers.push(patch(image,scene,scene.water,'water',resolution))
  for(const [kind,regions] of [['tree',scene.branches],['grass',scene.vegetation]])for(const [x,y,w,h] of regions||[]){
    layers.push(patch(image,scene,[[x,y],[x+w,y],[x+w,y+h],[x,y+h]],kind,resolution))
  }
  if(scene.feeder)layers.push(hangingFeeder(image,scene))
  if(scene.smoke && scene.cleanPlume)layers.push(cleanPlume(image,scene))
  else if(scene.smoke){
    const [x,y,size=1]=scene.smoke
    const top=Math.max(0,y-size*48)
    const plume=[[x-20*size,top],[x+32*size,top],[x+8*size,y],[x-7*size,y]]
    layers.push(patch(image,scene,plume,'smoke',resolution))
  }
  return layers
}
