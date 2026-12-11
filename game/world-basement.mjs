import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { box } from './world-coast.mjs';
import { solid, textureMaterial } from './world-materials.mjs';

const floor=-5.05;
const left=-.65, right=4.70, near=-4.0, far=5.80;
const stairStart=3.30, stairClear=.57;
export const basementArea=8;
export const hatch={x:2.04,y:-1.50,z:3.93};
export const basementLanding={x:2.04,z:5.31};
export const basementKey={x:3.55,y:floor,z:-3.34};

export const basementSurface={
  level:-1,elevation:floor,flights:[],holes:[],
  outline:[[left,near],[right,near],[right,stairStart],[basementLanding.x+stairClear,stairStart],
    [basementLanding.x+stairClear,far],[basementLanding.x-stairClear,far],
    [basementLanding.x-stairClear,stairStart],[left,stairStart]],
  contains(x,z){
    return x>left+.17&&x<right-.17&&z>near+.17&&z<far-.17
      && (z<=stairStart||Math.abs(x-basementLanding.x)<stairClear);
  },
  height(x,z){return floor+1.02*T.MathUtils.clamp((z-stairStart)/1.74,0,1);},
};

function statuePattern(original){
  const parts=new Map();
  const inverse=original.matrixWorld.clone().invert();
  original.traverse(mesh=>{
    if(!mesh.isMesh) return;
    const geometry=mesh.geometry.index?mesh.geometry.toNonIndexed():mesh.geometry.clone();
    geometry.applyMatrix4(new T.Matrix4().multiplyMatrices(inverse,mesh.matrixWorld));
    if(!parts.has(mesh.material)) parts.set(mesh.material,[]);
    parts.get(mesh.material).push(geometry);
  });
  const pattern=new T.Group();
  for(const [material,geometries] of parts){
    pattern.add(new T.Mesh(mergeGeometries(geometries),material));
    for(const geometry of geometries) geometry.dispose();
  }
  return pattern;
}

export function buildBasement(original){
  const scene=new T.Scene();
  scene.background=new T.Color(0x000000);
  const concrete=textureMaterial('concrete',0x6b685c,2.8);
  const tile=textureMaterial('tile',0x7e7764,3.4);
  const metal=solid(0x765f3d,{metalness:.50,roughness:.42});
  const mid=(left+right)/2, center=(near+far)/2;
  box(scene,tile,mid,floor-.11,center,right-left,.22,far-near);
  box(scene,concrete,mid,-1.56,center,right-left,.21,far-near);
  for(const x of [left,right]) box(scene,concrete,x,-3.30,center,.18,3.5,far-near);
  for(const z of [near,far]) box(scene,concrete,mid,-3.30,z,right-left,3.5,.18);
  for(const side of [-1,1]){
    const x=basementLanding.x+side*.72;
    box(scene,concrete,x,-3.30,4.62,.17,3.46,2.55);
  }
  for(let i=0;i<8;i++){
    const rise=(i+1)*1.02/8;
    box(scene,concrete,basementLanding.x,floor+rise/2,stairStart+(i+.5)*1.74/8,1.29,rise,1.74/8);
  }
  box(scene,concrete,basementLanding.x,floor+.51,5.42,1.29,1.02,.76);

  const pattern=statuePattern(original);
  const figures=[];
  for(const [row,z] of [-2.38,-1.04,.33,1.68].entries()){
    for(const [col,x] of [.24,1.81,3.43].entries()){
      const replica=pattern.clone();
      replica.position.set(x+(row%2)*.32,floor,z);
      replica.rotation.y=-.06;
      scene.add(replica);
      figures.push({replica,x:replica.position.x,z,nextX:[.27,2.36,3.88][col]-(row%2)*.16,nextZ:z+(.15-col*.09)});
    }
  }
  const pedestal=box(scene,concrete,basementKey.x,floor+.46,basementKey.z,.50,.92,.48);
  const key=new T.Group();
  key.position.set(basementKey.x,floor+.966,basementKey.z);
  key.rotation.y=.28;
  const ring=new T.Mesh(new T.TorusGeometry(.055,.012,8,18),metal);
  ring.rotation.x=Math.PI/2;
  ring.position.x=-.076;
  key.add(ring);
  box(key,metal,.040,0,0,.164,.023,.024);
  box(key,metal,.104,0,.026,.025,.023,.049);
  box(key,metal,.069,0,.021,.020,.023,.040);
  box(key,solid(0xb8a888),-.15,-.009,.022,.086,.015,.075);
  scene.add(key);
  const clickBox=new T.Box3().setFromObject(key).expandByScalar(.10);
  let changed=false;
  return {
    scene,clickBox,
    takeKey(){key.visible=false;},
    rearrange(player){
      if(changed) return;
      changed=true;
      for(const {replica,x,z,nextX,nextZ} of figures){
        const nearby=Math.hypot(player.x-nextX,player.z-nextZ)<.64;
        replica.position.set(nearby?x:nextX,floor,nearby?z:nextZ);
        replica.rotation.y=Math.PI+Math.sin(z*2)*.20;
      }
    },
    blocks(x,z,from){
      const blocked=(cx,cz,w,d)=>Math.abs(x-cx)<w && Math.abs(z-cz)<d &&
        (Math.abs(x-cx)+Math.abs(z-cz)<Math.abs(from.x-cx)+Math.abs(from.z-cz));
      if(blocked(pedestal.position.x,pedestal.position.z,.41,.40)) return true;
      return figures.some(({replica:{position:p}})=>blocked(p.x,p.z,.37,.34));
    },
  };
}
