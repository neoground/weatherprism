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

function patch(image,grid,points,kind,phase){
  const xs=points.map(p=>p[0]),ys=points.map(p=>p[1])
  const x=Math.min(...xs),y=Math.min(...ys)
  const w=Math.max(...xs)-x,h=Math.max(...ys)-y
  const factor=kind==='water'?1.9:image.naturalWidth/grid[0]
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
    mask.lineWidth=i
    mask.stroke(path)
  }
  const {width:W,height:H}=work.canvas
  const waves=kind==='water'?lake(texture,mask,work):null
  const paint=(ctx,t,wind)=>{
    const {speed,cross,gust}=wind
    const pulse=.5+.3*Math.sin(t*1.35+phase)+.2*Math.sin(t*2.7+phase*.31)
    const energy=speed+Math.max(0,gust-speed)*pulse
    const force=speed>0?1-Math.exp(-energy/4):0
    work.clearRect(0,0,W,H)
    if(!force && kind!=='smoke')return
    if(kind==='smoke'){
      for(let row=0;row<H;row++){
        const age=1-row/H
        const shift=age*factor*(force*cross*10+4*Math.sin(t*2.7-age*5)+1.4*Math.sin(t*4-age*8))
        work.drawImage(texture.canvas,0,row,W,1,shift,row,W,1)
      }
    }else if(kind==='water'){
      waves(t,wind,force)
    }else{
      const tree=kind==='tree'
      const direction=Math.abs(cross)<.25?.3:cross
      const bend=force*(tree?10:17)*(.45*direction+.55*Math.sin(t*(tree?1.2:2.1)+phase)+.29*Math.sin(t*3.1+phase))
      // Pivot around the branch base or the roots, retaining the attachment.
      if(tree){
        work.translate(W/2,H/2)
        work.rotate(bend/W)
        work.drawImage(texture.canvas,-W/2+bend*.45,-H/2+bend*.35)
        work.setTransform(1,0,0,1,0,0)
      }else{
        work.transform(1,0,-bend/H,1,bend,0)
        work.drawImage(texture.canvas,0,0)
        work.setTransform(1,0,0,1,0,0)
      }
    }
    work.globalCompositeOperation='destination-in'
    work.drawImage(mask.canvas,0,0)
    work.globalCompositeOperation='source-over'
    ctx.drawImage(work.canvas,x,y,w,h)
  }
  paint.kind=kind
  return paint
}

export function prepareSurfaces(image,scene){
  const layers=[]
  if(scene.skyBanks)layers.push(cloudField(image,scene))
  if(scene.water)layers.push(patch(image,scene.grid,scene.water,'water',0))
  for(const [kind,regions] of [['tree',scene.branches],['grass',scene.vegetation]])for(const [x,y,w,h] of regions||[]){
    layers.push(patch(image,scene.grid,[[x,y],[x+w,y],[x+w,y+h],[x,y+h]],kind,x))
  }
  if(scene.feeder)layers.push(hangingFeeder(image,scene))
  if(scene.smoke){
    const [x,y]=scene.smoke
    layers.push(patch(image,scene.grid,[[x-28,0],[x+29,0],[x+11,y],[x-10,y]],'smoke',0))
  }
  return layers
}
