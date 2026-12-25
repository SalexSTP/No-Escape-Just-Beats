import * as T from 'three'
import { hall, rooms, split, storey, width } from './Layout.js'

// Rectangular walkable regions. Run boards along the inside faces only.
// End walls own the corners, side boards butt against them.
export function baseboards(root,k,y){
  const t=0.018, h=0.11
  function run(x,z,vertical,from,to,cuts){
    const piece=(a,b)=>{
      if(b-a<0.0001) return
      const mid=(a+b)/2
      k.box(root,vertical?[t,h,b-a]:[b-a,h,t],
        [vertical?x:mid,h/2,vertical?mid:z],k.cream)
    }
    for(const [a,b] of cuts){
      if(b<=from || a>=to) continue
      piece(from,a)
      from=b
    }
    piece(from,to)
  }
  const openings=x=>rooms.filter(r=>r.x===x && r.y===y)
    .map(r=>[r.z-(width+0.1)/2,r.z+(width+0.1)/2])
  const west=openings(-hall),east=openings(hall)
  const dining=y?[]:[[-5.65,-3.95]],laundry=y?[]:[[4.535,5.785]]
  const service=y?[]:[[2.32,3.46]]
  function room(x0,x1,z0,z1,left,right,north,south,returnInset=0){
    run(0,z0+t/2,false,x0,x1,north)
    run(0,z1-t/2,false,x0,x1-returnInset,south)
    run(x0+t/2,0,true,z0+t,z1-t,left)
    run(x1-t/2,0,true,z0+t,z1-t,right)
  }
  room(-7.84,-1.47,-6.34,split-0.07,[],west,[],dining)
  room(-7.84,-1.47,split+0.07,6.34,[],west,dining,[])
  room(1.47,7.84,-6.34,split-0.07,east,[],[],laundry)
  room(1.47,7.84,split+0.07,3.46,east,service,laundry,[],y?0:0.015)
  // The hall sides continue to the first tread where the end wall is open.
  const north=y?[-1.33,0.05]:[-0.05,1.33]
  const stairA=y?[5.02,6.34]:[3.6,6.34]
  run(0,(y?-2.73:-2.8)+t/2,false,...north,[])
  run(0,6.34-t/2,false,-1.33,1.4,y?[]:[[-0.64,0.64]])
  run(-1.33+t/2,0,true,y?-2.73+t:-2.8,6.34-t,west)
  if(!y) run(1.4-t/2,0,true,4.92,6.34-t,[])
  run(1.33-t/2,0,true,y?-2.8:-2.8+t,6.34-t,[...east,stairA])
}

// A single planar UV projection spans both stair openings. The slab edge
// uses plaster, so continuous stairwell walls have no horizontal oak stripe.
export function slabs(root,k){
  function rectangle(path,a,b,c,d){
    path.moveTo(a,-c)
    path.lineTo(b,-c)
    path.lineTo(b,-d)
    path.lineTo(a,-d)
    path.closePath()
    return path
  }
  for(const y of [0,storey,storey*2]){
    const shape=rectangle(new T.Shape(),-8,8,-6.5,6.5)
    if(y===storey){
      shape.holes.push(rectangle(new T.Path(),-1.33,1.33,-6.34,-2.8),
        rectangle(new T.Path(),1.4,7.84,3.6,6.34))
    }
    const deck=new T.ShapeGeometry(shape)
    deck.rotateX(-Math.PI/2)
    const {position,uv}=deck.attributes
    for(let i=0;i<position.count;i++)
      uv.setXY(i,position.getX(i)/2.7+0.5,position.getZ(i)/1.34+0.5)
    k.mesh(root,deck,k.oak,[0,y,0])
    const underside=deck.clone()
    const index=underside.index
    for(let i=0;i<index.count;i+=3){
      const a=index.getX(i)
      index.setX(i,index.getX(i+1))
      index.setX(i+1,a)
    }
    underside.computeVertexNormals()
    k.mesh(root,underside,k.cream,[0,y-0.2,0])
    for(const path of [shape,...shape.holes]){
      const points=path.getPoints()
      for(let i=1;i<points.length;i++){
        const a=points[i-1],b=points[i]
        const yaw=Math.atan2(b.y-a.y,b.x-a.x)+(path===shape?Math.PI:0)
        k.plane(root,a.distanceTo(b),0.2,[(a.x+b.x)/2,y-0.1,-(a.y+b.y)/2],k.plaster,[0,yaw,0])
      }
    }
    function solid(a,b,c,d){
      k.collider(root,[b-a,0.2,d-c],[(a+b)/2,y-0.1,(c+d)/2])
    }
    if(y!==storey) solid(-8,8,-6.5,6.5)
    else {
      solid(-8,-1.33,-6.5,6.5)
      solid(-1.33,1.33,-2.8,6.5)
      solid(1.33,1.4,-6.5,6.5)
      solid(1.4,8,-6.5,3.6)
      solid(-1.33,1.33,-6.5,-6.34)
      solid(7.84,8,3.6,6.5)
      solid(1.4,7.84,6.34,6.5)
    }
  }
}
