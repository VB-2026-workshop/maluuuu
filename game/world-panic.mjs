import * as T from 'three';
import { randomSeed, solid } from './world-materials.mjs';

const glanceStart=.30, glanceEnd=1.95;

export function buildPanicReaction(scene,audio,canDrop){
  const trousers=new T.Group();
  const fabric=solid(0x20251f);
  const wetCloth=solid(0x131913,{roughness:.44});
  const legs=new T.CylinderGeometry(.112,.073,.85,10);
  const stains=new T.SphereGeometry(1,9,5);
  for(const sign of [-1,1]){
    const leg=new T.Mesh(legs,fabric);
    leg.position.set(sign*.106,.49,-.25);
    leg.rotation.x=-.17;
    trousers.add(leg);
    const stain=new T.Mesh(stains,wetCloth);
    stain.scale.set(.090,.188,.034);
    stain.position.set(sign*.103,.54,-.343);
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
  const spillLight=new T.PointLight(0xd4ba90,0,2.6,2);
  scene.add(spillLight);
  const target=new T.Vector3(), original=new T.Quaternion();
  let reaction;
  const rng=randomSeed(2804);
  const pooled=pooledGeometry.attributes.position;
  for(let i=1;i<pooled.count;i++) {
    const scale=.78+rng()*.22;
    pooled.setXY(i,pooled.getX(i)*scale,pooled.getY(i)*scale);
  }
  pooledGeometry.computeVertexNormals();

  return {
    react(player,forward,kind,time){
      const soil=kind==='soil';
      const length=Math.hypot(forward.x,forward.z)||1;
      const dx=forward.x/length,dz=forward.z/length;
      const offset=[.65,.49,.33].find(distance=>canDrop(player,player.x+dx*distance,player.z+dz*distance))??.24;
      const x=player.x+dx*offset,z=player.z+dz*offset;
      const y=player.surface.height(x,z);
      const mark=new T.Group();
      mark.name=soil?'腳邊的落物':'腳邊的濕痕';
      mark.position.set(x,y+.019,z);
      mark.rotation.z=Math.atan2(player.surface.height(x+.10,z)-player.surface.height(x-.10,z),.20);
      mark.rotation.x=-Math.atan2(player.surface.height(x,z+.10)-player.surface.height(x,z-.10),.20);
      const pool=new T.Mesh(pooledGeometry,poolMaterial);
      pool.rotation.x=-Math.PI/2;
      pool.visible=false;
      mark.add(pool);
      const drops=[[-.071,0,.044],[.013,.041,.052],[.066,.005,.049]].map(([side,ahead,height],i)=>{
        const mesh=new T.Mesh(soil?dirtGeometry:stains,soil?dirt:poolMaterial);
        mesh.position.set(side,0,ahead);
        mesh.scale.set(soil?.061:.016,soil?height:.045,soil?.077:.017);
        mesh.rotation.y=rng()*6;
        mesh.visible=false;
        mark.add(mesh);
        return {mesh,landing:soil?height*.56:0,start:.50+i*.063};
      });
      scene.add(mark);
      trousers.visible=!soil;
      reaction={time,kind,mark,pool,drops,soil,landed:false};
    },
    inspecting(time){return Boolean(reaction && time-reaction.time<glanceEnd);},
    lookDown(camera,time,still){
      if(!reaction) return;
      const {mark,pool,drops,soil,kind}=reaction;
      const age=time-reaction.time;
      const open=still?Number(age>=glanceStart):T.MathUtils.smoothstep(age,glanceStart,.65);
      const close=still?Number(age<1.67):1-T.MathUtils.smoothstep(age,1.49,glanceEnd);
      const glance=open*close;
      if(glance>0){
        original.copy(camera.quaternion);
        target.copy(mark.position);
        target.y+=.055;
        camera.lookAt(target);
        camera.quaternion.slerp(original,1-glance);
        spillLight.position.lerpVectors(mark.position,camera.position,.56);
        spillLight.position.x+=.18;
      }
      spillLight.intensity=glance*2.8;
      for(const {mesh,landing,start} of drops){
        const progress=T.MathUtils.clamp((age-start)/.30,0,1);
        mesh.visible=progress>0&&(soil||progress<1);
        mesh.position.y=landing+(still?0:.47*(1-progress*progress));
      }
      const spread=T.MathUtils.smoothstep(age,.77,1.20);
      pool.visible=spread>0;
      pool.scale.set(.31*spread,(soil?.24:.44)*spread,1);
      if(!reaction.landed && age>=.80){
        reaction.landed=true;
        audio.event(kind,{x:mark.position.x,y:mark.position.y+.10,z:mark.position.z});
      }
      if(age>=glanceEnd){
        trousers.visible=false;
        reaction=null;
      }
    },
    follow(player,yaw){
      if(!trousers.visible) return;
      trousers.position.set(player.x,player.y,player.z);
      trousers.rotation.y=-yaw;
    },
  };
}
