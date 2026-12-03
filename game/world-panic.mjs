import * as T from 'three';
import { randomSeed, solid } from './world-materials.mjs';

export function buildPanicReaction(scene,audio){
  const trousers=new T.Group();
  const fabric=solid(0x383d36);
  const wetCloth=solid(0x131913,{roughness:.44});
  const legs=new T.CylinderGeometry(.123,.080,.60,9,1);
  const stains=new T.SphereGeometry(1,9,5);
  for(const sign of [-1,1]){
    const leg=new T.Mesh(legs,fabric);
    leg.position.set(sign*.105,.52,-.27);
    leg.rotation.x=-.17;
    trousers.add(leg);
    const stain=new T.Mesh(stains,wetCloth);
    stain.scale.set(.090,.188,.034);
    stain.position.set(sign*.092,.573,-.367);
    stain.rotation.x=-.16;
    trousers.add(stain);
  }
  trousers.visible=false;
  scene.add(trousers);

  const poolMaterial=solid(0x292820,{
    roughness:.29,transparent:true,opacity:.78,polygonOffset:true,polygonOffsetFactor:-2,
  });
  const dirt=solid(0x362820,{roughness:.84,flatShading:true});
  const pooledGeometry=new T.CircleGeometry(1,22);
  const dirtGeometry=new T.IcosahedronGeometry(1,1);
  const rng=randomSeed(2804);
  const pooled=pooledGeometry.attributes.position;
  for(let i=1;i<pooled.count;i++) {
    const scale=.78+rng()*.22;
    pooled.setXY(i,pooled.getX(i)*scale,pooled.getY(i)*scale);
  }
  pooledGeometry.computeVertexNormals();

  return {
    react(player,forward,kind){
      const offset=kind==='soil'?.32:.20;
      const x=player.x+forward.x*offset,z=player.z+forward.z*offset;
      const y=player.surface.height(x,z);
      const mark=new T.Group();
      mark.position.set(x,y+.019,z);
      mark.rotation.z=Math.atan2(player.surface.height(x+.10,z)-player.surface.height(x-.10,z),.20);
      mark.rotation.x=-Math.atan2(player.surface.height(x,z+.10)-player.surface.height(x,z-.10),.20);
      const pool=new T.Mesh(pooledGeometry,poolMaterial);
      pool.rotation.x=-Math.PI/2;
      pool.scale.set(.31,kind==='soil'?.24:.44,1);
      mark.add(pool);
      if(kind==='soil'){
        for(const [dx,dz,h] of [[-.071,0,.044],[.013,.041,.052],[.066,.005,.049]]){
          const piece=new T.Mesh(dirtGeometry,dirt);
          piece.position.set(dx,h*.56,dz);
          piece.scale.set(.061,h,.077);
          piece.rotation.y=rng()*6;
          mark.add(piece);
        }
      }
      scene.add(mark);
      trousers.visible=true;
      audio.event(kind,{x,y:y+.12,z});
    },
    follow(player,yaw){
      if(!trousers.visible) return;
      trousers.position.set(player.x,player.y,player.z);
      trousers.rotation.y=-yaw;
    },
  };
}
