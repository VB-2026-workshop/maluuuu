export const playerRadius=.145;
const playerHeight=1.59;

export function circleTouchesBox(x,z,left,right,near,far,radius=playerRadius){
  const dx=Math.max(left-x,x-right,0);
  const dz=Math.max(near-z,z-far,0);
  return dx*dx+dz*dz<radius*radius;
}

export function staticCollision(boxes){
  const cells=new Map();
  const cell=(coordinate)=>Math.floor(coordinate);
  const key=(x,z)=>x+z*64;
  for(const {min,max} of boxes){
    const box={left:min.x,right:max.x,bottom:min.y,top:max.y,near:min.z,far:max.z};
    for(let z=cell(box.near-playerRadius);z<=cell(box.far+playerRadius);z++){
      for(let x=cell(box.left-playerRadius);x<=cell(box.right+playerRadius);x++){
        const id=key(x,z);
        let nearby=cells.get(id);
        if(!nearby) cells.set(id,nearby=[]);
        nearby.push(box);
      }
    }
  }
  return (x,z,height)=>{
    if(x<-3.7||x>3.7||z<-6.7||z>6.7) return false;
    const nearby=cells.get(key(cell(x),cell(z)));
    if(!nearby) return false;
    for(const {left,right,bottom,top,near,far} of nearby){
      if(height+.035<top && height+playerHeight>bottom && circleTouchesBox(x,z,left,right,near,far)) return true;
    }
    return false;
  };
}
