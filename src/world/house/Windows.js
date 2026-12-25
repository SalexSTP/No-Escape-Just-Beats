import * as T from 'three'
import { storey } from './Layout.js'

// All wall lengths are in plan coordinates. Openings are cut into the wall,
// with a full-width physical barrier at the glass.
export function perimeter(root,k,y){
  const upper=y>0
  const side=Math.PI/2
  const glass=new T.MeshStandardMaterial({color:0xbad9e4,roughness:0.23,transparent:true,opacity:0.29,depthWrite:false})
  function wall(x,z,yaw,length,openings){
    const wall=k.group(root,[x,y,z],[0,yaw,0])
    let start=-length/2
    const height=storey-0.2
    function fill(a,b,low,high){
      if(b<=a || high<=low)return
      k.solid(wall,[b-a,high-low,0.16],[(a+b)/2,(high+low)/2,0],k.plaster)
    }
    for(const [center,width,type] of openings){
      const a=center-width/2,b=center+width/2
      const sill=type?0:0.91,head=type==='passage'?2.2:2.22
      fill(start,a,0,height)
      fill(a,b,0,sill)
      fill(a,b,head,height)
      start=b
      if(type)continue
      const frame=k.group(wall,[center,(sill+head)/2,0])
      const h=head-sill
      for(const sign of [-1,1]){
        k.box(frame,[width,0.065,0.175],[0,sign*(h-0.065)/2,0],k.cream)
        k.box(frame,[0.063,h-0.13,0.17],[sign*(width-0.063)/2,0,0],k.cream)
      }
      k.box(frame,[width+0.12,0.04,0.16],[0,-h/2-0.02,0.16],k.oak,0.004)
      k.box(frame,[width-0.126,0.047,0.075],[0,0,0.023],k.cream)
      const panes=Math.round(width/0.75)
      for(let i=1;i<panes;i++) k.box(frame,[0.032,h-0.13,0.042],[width*(i/panes-0.5),0,0],k.cream)
      k.solid(frame,[width-0.126,h-0.13,0.009],[0,0,-0.022],glass)
    }
    fill(start,length/2,0,height)
  }
  wall(0,-6.42,0,16,[[-5.9,2.4],[3.75,2.7]])
  wall(-7.92,0,side,12.68,[[-3.94,1.9],[4.37,1.85]])
  wall(7.92,0,-side,12.68,[[upper?-3.73:-1.96,1.88],...(upper?[[1.04,1.08]]:[[2.89,1.14,'passage']])])
  wall(0,6.42,Math.PI,16,upper?[]:[[0,1.28,'front']])
}
