import { plans } from '../Three.js 模型/src/plans.mjs';
import { floorElevation } from '../Three.js 模型/src/section.mjs';

export const trail = [[28,61],[25,55],[20,47],[23,43],[24,38],[20,34],[12,34],[4,30],[7,24],[4,17],[1,12],[-2.35,8],[-2.35,4.4]];
export const shortcut = [[20,47],[15,46],[10,42],[7,38],[4,30]];
export const campSeats = [.15,1.35,2.93,4.42,5.42].map(angle=>({
  angle,x:24.7+Math.cos(angle)*1.97,z:52.8+Math.sin(angle)*1.88,
}));
export const playerChair = campSeats[3];
export const spawn = { x:29, z:60 };
export const camp = { x:24.7, z:52.8 };
export const campTable = { x:27.45, z:55.18 };
export const forestRescueSite = { x:5.45, z:29.80 };
export const beachCamp = { x:40.7, z:63.1 };
export const beachTrack=[[spawn.x,spawn.z],[34.55,61.38],[beachCamp.x,beachCamp.z]];
export const bounds = { left:-35, right:53, near:-32, beach:75 };
export const door = { x:-2.355, z:4.95 };
export const seaLevel = -.095;
export const shoreWaves = [[4.1,.038,-1.102],[1.48,.085,.22],[.51,.181,1.1]];

const xAt=(plan,x)=>(x-plan.origin[0])*plan.scale-3.36;
const zAt=(plan,z)=>6.3-(z-plan.origin[1])*plan.scale;
const rectangle=(plan,[x1,z1,x2,z2])=>({
  left:xAt(plan,x1),right:xAt(plan,x2),near:zAt(plan,z2),far:zAt(plan,z1),
});
export const stairs=rectangle(plans[0],plans[0].stairs[0]);
export const terraceDoor=rectangle(plans[0],plans[0].doors[1]);
export const kitchen=rectangle(plans[0],[plans[0].splitX,460,778,1049]);
const inRect=(x,z,{left,right,near,far})=>x>=left && x<=right && z>=near && z<=far;

function segmentDistance(x,z,a,b) {
  const dx=b[0]-a[0], dz=b[1]-a[1];
  const t=clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz),0,1);
  return Math.hypot(x-a[0]-t*dx,z-a[1]-t*dz);
}

export function trailDistance(x,z,path=trail) {
  let distance=200;
  for(let i=1;i<path.length;i++) distance=Math.min(distance,segmentDistance(x,z,path[i-1],path[i]));
  return distance;
}
export const forestPathDistance=(x,z)=>Math.min(trailDistance(x,z),trailDistance(x,z,shortcut));
export const beachTrackDistance=(x,z)=>trailDistance(x,z,beachTrack);

const clamp=(x,min,max)=>Math.max(min,Math.min(max,x));
const blend=(x,min,max)=>{
  const t=clamp((x-min)/(max-min),0,1);
  return t*t*(3-2*t);
};

export function shoreLine(x) {
  return shoreWaves.reduce((line,[height,frequency,phase])=>line+height*Math.sin(x*frequency+phase),70);
}

export function groundHeight(x,z) {
  const rise=2.4*Math.exp(-((((z-31)/10)**2)+((x+12)/24)**2));
  const ripple=.28*Math.sin(x*.19+z*.14)+.23*Math.cos(z*.25-x*.09);
  const hill=(rise+ripple)*blend(Math.max(Math.abs(x),Math.abs(z)),7,16);
  const beach=shoreLine(x)-z;
  if (beach<0) return seaLevel+beach*.19;
  const duneScale=.58+.18*Math.sin(x*.097)+.13*Math.cos(x*.042);
  const dune=duneScale*Math.exp(-((beach-8.6)*(beach-8.6))/23)*blend(beach,2,6);
  return hill*blend(beach,0,13)+dune+seaLevel*(1-blend(beach,0,10));
}

export function excavation(x,z) {
  return inRect(x,z,kitchen) || inRect(x,z,stairs);
}

function withinPolygon(x,z,outline){
  let inside=false;
  for(let i=0,j=outline.length-1;i<outline.length;j=i++){
    const [ax,az]=outline[i], [bx,bz]=outline[j];
    if((az>z)!==(bz>z) && x<(bx-ax)*(z-az)/(bz-az)+ax) inside=!inside;
  }
  return inside;
}

export const floors=plans.map((plan,level)=>['left','right'].map(wing=>{
  const outline=(wing==='left'?plan.outline:plan.raisedOutline).map(([x,z])=>[xAt(plan,x),zAt(plan,z)]);
  const holes=wing==='left'?(plan.holes??[]).map(coords=>rectangle(plan,coords)):[];
  const ground=level===0 && wing==='left';
  const elevation=floorElevation(level,wing);
  const region=(x,z)=>withinPolygon(x,z,outline) && !holes.some(hole=>inRect(x,z,hole));
  return {
    level,wing,elevation,outline,holes,region,flights:[],
    height:ground?groundHeight:()=>elevation,
    contains:ground?(x,z)=>!excavation(x,z):region,
  };
}));

export const groundFloor=floors[0][0];
for(const [level,plan] of plans.entries()){
  for(const [index,coords] of plan.stairs.entries()){
    const span=rectangle(plan,coords);
    const left=floors[level][0];
    const right=index===0?floors[level][1]:floors[level+1][1];
    const height=x=>left.elevation+(right.elevation-left.elevation)*clamp((x-span.left)/(span.right-span.left),0,1);
    const flight={span,left,right,height};
    left.flights.push(flight);
    right.flights.push(flight);
  }
}
export const kitchenStair=groundFloor.flights[0];
export const entryStair=groundFloor.flights[1];

export function nextSurface(surface,x,z){
  const margin=.041;
  if(surface.span){
    const {left,right,near,far}=surface.span;
    if(z<near || z>far){
      if(x<=left+.075 && surface.left.contains(x,z)) return surface.left;
      if(x>=right-.075 && surface.right.contains(x,z)) return surface.right;
      return null;
    }
    if(x<left-.019 && surface.left.contains(x,z)) return surface.left;
    if(x>right+.019 && surface.right.contains(x,z)) return surface.right;
    return x>=left-margin && x<=right+margin?surface:null;
  }
  for(const flight of surface.flights){
    const {left,right,near,far}=flight.span;
    if(z<near || z>far || x<left-.019 || x>right+.019) continue;
    if(surface===flight.left ? x<left+.16 : x>right-.16) return flight;
    if(flight===entryStair && surface===groundFloor) return null;
  }
  return surface.contains(x,z)?surface:null;
}

export function floorAt(x,surface){
  return surface.span?(surface.height(x)<(surface.left.elevation+surface.right.elevation)/2
    ? (surface.left.elevation<surface.right.elevation?surface.left:surface.right)
    : (surface.left.elevation>surface.right.elevation?surface.left:surface.right)):surface;
}

export const floorName=floor=>floor.level===-1?'B1':`${1+floor.elevation/3}F`;

export function areaAt(x,z,surface){
  const room=floorAt(x,surface);
  if(room.level===-1) return 8;
  if(room!==groundFloor) return room.level===0?4:4+room.level;
  if(groundFloor.region(x,z)) return 3;
  if(z>46) return 0;
  if(z>10) return 1;
  return 2;
}
