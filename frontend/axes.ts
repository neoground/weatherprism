import {num} from './locale.ts'

// Choose grid lines after unit conversion, then map them back to physical values.
export function grid(low:number,high:number,convert:(n:number,delta?:boolean)=>number,kind:string){
  const factor=convert(1,true),offset=convert(0)
  let a=convert(low),b=convert(high)
  if(a===b){b+=1;if(kind!=='amount')a-=1}
  const rough=(b-a)/4,base=10**Math.floor(Math.log10(rough))
  const multiple=[1,2,2.5,5,10].find(n=>n*base>=rough)||10
  const step=kind==='direction'?90:base*multiple
  const first=Math.floor(a/step),last=Math.ceil(b/step)
  const digits=kind==='direction'?0:Math.max(0,-Math.floor(Math.log10(base))+(multiple===2.5?1:0))
  const ticks=Array.from({length:last-first+1},(_,i)=>{
    const v=(first+i)*step
    return {value:(v-offset)/factor,label:num(v,Math.min(8,digits),false)}
  })
  return {bottom:ticks[0].value,top:ticks.at(-1)!.value,ticks}
}
