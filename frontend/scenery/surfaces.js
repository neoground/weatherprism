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

// Tileable soft light and shade give low-contrast painted skies moving
// detail. Generate once, then composite with the painted cloud ribbon.
function cloudLight(w,h){
  const tile=buffer(256,96)
  const field=tile.createImageData(256,96)
  const data=field.data
  for(let y=0;y<96;y++)for(let x=0;x<256;x++){
    const u=x*Math.PI/128
    const a=Math.sin(u*3+y*.17+Math.sin(5*u+y*.28))
    const b=Math.sin(7*u-y*.24+1.6*Math.cos(3*u+y*.21))
    const c=Math.sin(13*u+y*.54+b)+.5*Math.sin(23*u-y*.91+a)
    const value=a*.5+b*.33+c*.17
    const i=4*(y*256+x)
    data[i]=value>0?255:37
    data[i+1]=value>0?249:53
    data[i+2]=value>0?236:86
    data[i+3]=Math.abs(value)*63
  }
  tile.putImageData(field,0,0)
  const light=buffer(w*2,h)
  for(let i=0;i<2;i++)light.drawImage(tile.canvas,i*w,0,w,h)
  return light.canvas
}

function patch(image,grid,points,kind,phase){
  const xs=points.map(p=>p[0]),ys=points.map(p=>p[1])
  const x=Math.min(...xs),y=Math.min(...ys)
  const w=Math.max(...xs)-x,h=Math.max(...ys)-y
  const factor=kind==='water'?1.65:kind==='grass'?2:2.5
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
  mask.globalAlpha=kind==='sky'?.15:.27
  for(let i=1;i<=(kind==='sky'?11:9);i++){
    mask.lineWidth=i*(kind==='sky'?2:1)
    mask.stroke(path)
  }
  const {width:W,height:H}=work.canvas
  // Mirror a clean inner sky sample to form a seamless wind-driven ribbon.
  // Never scroll the edge of a painting or the surrounding tree silhouettes.
  const light=kind==='sky'?cloudLight(W,H):null
  let ribbon
  if(kind==='sky'){
    ribbon=buffer(2*W,H)
    // Use only empty sky at the original elevation. Never import a
    // foreground pixel from the bounding rectangle of a sloping mask.
    const pixels=mask.getImageData(0,0,W,H).data
    for(let i=0;i<2;i++){
      for(let row=0;row<H;row++){
        const alpha=u=>pixels[(row*W+u)*4+3]
        let left=0,right=W-1
        while(left<W && alpha(left)<42)left++
        while(right>left && alpha(right)<42)right--
        if(right-left>8)ribbon.drawImage(texture.canvas,left,row,right-left,1,0,row,W,1)
      }
      ribbon.translate(W*2,0)
      ribbon.scale(-1,1)
    }
  }
  const waves=kind==='water'?lake(texture,mask,work):null
  const paint=(ctx,t,wind)=>{
    const {speed,cross,gust}=wind
    const pulse=.5+.3*Math.sin(t*1.35+phase)+.2*Math.sin(t*2.7+phase*.31)
    // A slow ambient breeze survives calm or missing surface wind.
    const energy=speed+Math.max(0,gust-speed)*pulse
    const force=.32+.68*(1-Math.exp(-energy/4))
    work.clearRect(0,0,W,H)
    if(kind==='sky'){
      const drift=(cross<0?-1:1)*factor*(5+Math.min(14,speed)*(1+Math.abs(cross)))
      const u=((t*drift)%(2*W)+2*W)%(2*W)
      // Two speeds gradually reshape the cloud banks.
      work.drawImage(ribbon.canvas,u-2*W,0)
      work.drawImage(ribbon.canvas,u,0)
      const v=(u*2+W*.4)%(2*W)
      work.globalAlpha=.32
      work.drawImage(ribbon.canvas,v-2*W,0)
      work.drawImage(ribbon.canvas,v,0)
      work.globalAlpha=wind.night?.17:.54+.46*wind.cloud
      work.drawImage(light,u%W-W,0)
      work.globalAlpha=1
    }else if(kind==='feeder'){
      // Suspend the painted feeder at its hook. Carry a narrow skirt of
      // surrounding sky with it to cover the original silhouette.
      const angle=(.035+.067*force)*(Math.sin(t*3.1)+.24*Math.sin(t*4.3)+.36*cross)
      work.translate(W/2,4*factor)
      work.rotate(angle)
      work.drawImage(texture.canvas,-W/2,-4*factor)
      work.setTransform(1,0,0,1,0,0)
    }else if(kind==='plume'){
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
  for(const key of ['sky','water']){
    if(scene[key])layers.push(patch(image,scene.grid,scene[key],key,0))
  }
  for(const [kind,regions] of [['tree',scene.branches],['grass',scene.vegetation]])for(const [x,y,w,h] of regions||[]){
    layers.push(patch(image,scene.grid,[[x,y],[x+w,y],[x+w,y+h],[x,y+h]],kind,x))
  }
  if(scene.feeder){
    const [x,y]=scene.feeder
    layers.push(patch(image,scene.grid,[[x-7,y-4],[x+7,y-4],[x+11,y+15],[x+22,y+27],[x+24,y+61],[x-24,y+61],[x-22,y+27],[x-11,y+15]],'feeder',0))
  }
  if(scene.smoke){
    const [x,y]=scene.smoke
    layers.push(patch(image,scene.grid,[[x-28,0],[x+29,0],[x+11,y],[x-10,y]],'plume',0))
  }
  return layers
}
